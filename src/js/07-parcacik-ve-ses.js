// ---------- Parçacıklar & Prosedürel Ses ----------
const parts = [], pGeo = new THREE.BoxGeometry(0.08, 0.08, 0.08);
const pMat = { f: new THREE.MeshBasicMaterial({ color: 0xff7a1e }), s: new THREE.MeshBasicMaterial({ color: 0x3b3632 }), h: new THREE.MeshBasicMaterial({ color: 0x8e1c1c }), c: new THREE.MeshBasicMaterial({ color: 0xffd36b }), d: new THREE.MeshBasicMaterial({ color: 0x8a7552 }) };
function burst(type, x, y, z, n) {
  for (let i = 0; i < n; i++) {
    let p = parts.find(p => !p.alive);
    if (!p) { if (parts.length > 160) return; p = { m: new THREE.Mesh(pGeo, pMat.h), v: new THREE.Vector3() }; scene.add(p.m); parts.push(p); }
    p.alive = 1; p.life = 0.35 + Math.random() * 0.25; p.m.material = pMat[type]; p.m.visible = true; p.m.position.set(x, y, z);
    p.v.set((Math.random() - 0.5) * 4.5, Math.random() * 3.5 + 1.2, (Math.random() - 0.5) * 4.5);
  }
}
// 1.15: yerde kalan kan lekeleri (tek InstancedMesh, en eskisi yenisine yer açar) ve koşan atların tozu
const BLOOD_N = 140, DUST_N = 160, _bo = new THREE.Object3D(), _bc = new THREE.Color();
const _bUp = new THREE.Vector3(0, 1, 0), _bN = new THREE.Vector3(), _bQy = new THREE.Quaternion();
let bloodIM = null, bloodI = 0, dustIM = null; const dust = [];
function fxInit() {
  if (bloodIM) return;
  const bg = new THREE.CircleGeometry(1, 9); bg.rotateX(-Math.PI / 2);
  bloodIM = new THREE.InstancedMesh(bg, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.78, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), BLOOD_N);
  bloodIM.count = 0; bloodIM.frustumCulled = false; bloodIM.renderOrder = 1; battleEnvGroup.add(bloodIM);
  dustIM = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 5), new THREE.MeshBasicMaterial({ color: 0xd6c4a0, transparent: true, opacity: 0.17, depthWrite: false }), DUST_N); // 1.16: yumuşak, açık renkli toz
  dustIM.count = 0; dustIM.frustumCulled = false; battleEnvGroup.add(dustIM);
}
function bloodAt(x, z, size) {
  fxInit();
  const i = bloodI++ % BLOOD_N, a = Math.random() * TAU, r = Math.random() * 0.5;
  const px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r;
  const e = 0.4, nx = H(px - e, pz) - H(px + e, pz), nz = H(px, pz - e) - H(px, pz + e); // 1.20: leke yamacın eğimine yatar
  _bo.position.set(px, H(px, pz) + 0.04, pz);
  _bo.quaternion.setFromUnitVectors(_bUp, _bN.set(nx, 2 * e, nz).normalize()).multiply(_bQy.setFromAxisAngle(_bUp, Math.random() * TAU));
  const sc = size * 0.5 * (0.6 + Math.random() * 0.6); _bo.scale.set(sc, 1, sc * (0.6 + Math.random() * 0.5)); _bo.updateMatrix(); // 1.17: daha küçük
  bloodIM.setMatrixAt(i, _bo.matrix); bloodIM.setColorAt(i, _bc.setHSL(0.995, 0.85, 0.13 + Math.random() * 0.06, THREE.SRGBColorSpace)); // koyu kırmızı (pembe değil)
  bloodIM.count = Math.min(BLOOD_N, bloodI); bloodIM.instanceMatrix.needsUpdate = true; bloodIM.instanceColor.needsUpdate = true;
}
function fxReset() { if (!bloodIM) return; bloodI = 0; bloodIM.count = 0; dust.length = 0; dustIM.count = 0; }
// 1.36.8: asker ve atların ayağının altında yumuşak temas gölgesi — hepsi tek çizim (InstancedMesh).
// Yalnız kameraya yakın (70 m) birimler; merdivende tırmanan, kaçıp sahneden çıkan ve ölenlerde yok. Co-op misafirde de çalışır (ulist/hmap).
const CSHAD_MAX = 240, _cshO = new THREE.Object3D();
let cshadIM = null;
function initContactShadows() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 4, 32, 32, 30);
  gr.addColorStop(0, 'rgba(0,0,0,0.48)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.22)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const gs = new THREE.PlaneGeometry(1, 1); gs.rotateX(-Math.PI / 2);
  const ms = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -12 }); // taş yolun (-3/-8) da üstünde
  cshadIM = new THREE.InstancedMesh(gs, ms, CSHAD_MAX);
  cshadIM.frustumCulled = false; cshadIM.renderOrder = 2; cshadIM.count = 0;
  scene.add(cshadIM);
}
function updateContactShadows(ulist, hmap) {
  if (!cshadIM) initContactShadows();
  if (!ulist) { cshadIM.visible = false; return; }
  cshadIM.visible = true;
  const cx = camera.position.x, cz = camera.position.z, R2 = 70 * 70;
  let n = 0;
  const put = (x, y, z, yaw, sx, sz) => { _cshO.position.set(x, y, z); _cshO.rotation.set(0, yaw, 0); _cshO.scale.set(sx, 1, sz); _cshO.updateMatrix(); cshadIM.setMatrixAt(n++, _cshO.matrix); };
  for (const u of ulist) {
    if (n >= CSHAD_MAX) break;
    if (u.dead || u.mounted || u.fled || u.climb > 0 || (u.x - cx) ** 2 + (u.z - cz) ** 2 > R2) continue;
    put(u.x, H(u.x, u.z) + (u.yOffset || 0) + 0.035, u.z, 0, 1.05, 1.05);
  }
  for (const h of hmap.values()) {
    if (n >= CSHAD_MAX) break;
    if (h.dead || (h.x - cx) ** 2 + (h.z - cz) ** 2 > R2) continue;
    put(h.x, H(h.x, h.z) + 0.035, h.z, h.yaw || 0, 1.35, 2.35);
  }
  cshadIM.count = n; cshadIM.instanceMatrix.needsUpdate = true;
}
function dustAt(x, z) {
  fxInit(); if (dust.length >= DUST_N) return;
  dust.push({ x: x + (Math.random() - 0.5) * 0.5, y: H(x, z) + 0.15, z: z + (Math.random() - 0.5) * 0.5, t: 0, L: 0.8 + Math.random() * 0.5, s: 0.25 + Math.random() * 0.2 });
}
function updateDust(dt) {
  if (!dustIM) return;
  let n = 0;
  for (let i = dust.length - 1; i >= 0; i--) { const d = dust[i]; d.t += dt; if (d.t >= d.L) { dust[i] = dust[dust.length - 1]; dust.pop(); } }
  for (const d of dust) {
    const k = d.t / d.L, sc = d.s + k * 0.9 * (1 - k * 0.6);
    _bo.position.set(d.x, d.y + k * 0.5, d.z); _bo.rotation.set(0, 0, 0); _bo.scale.setScalar(sc * (1 - k * k)); _bo.updateMatrix();
    dustIM.setMatrixAt(n++, _bo.matrix);
  }
  dustIM.count = n; dustIM.instanceMatrix.needsUpdate = true;
}
function updateParts(dt) {
  updateDust(dt); if (typeof updateDrops === 'function') updateDrops(dt);
  for (const p of parts) if (p.alive) {
    p.v.y -= 12 * dt; p.m.position.addScaledVector(p.v, dt); p.life -= dt;
    if (p.life <= 0) { p.alive = 0; p.m.visible = false; }
  }
}

let actx = null, noiseBuf = null;
function audio() {
  try {
    if (!actx) {
      actx = new (window.AudioContext || window.webkitAudioContext)();
      const len = actx.sampleRate * 0.3; noiseBuf = actx.createBuffer(1, len, actx.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (KT.on) { actx.suspend(); return; } // 2.5.0: kuşatma testi sessizdir (Unity denemesi gibi)
    if (actx.state === 'suspended') actx.resume();
    if (typeof musicStart === 'function') musicStart();
    sesYukle();
  } catch (e) { }
}
let sfxWin = 0, sfxN = 0;
// 1.15: savaş uğultusu — kalabalığın uzak bağırışı ve demir sesi; yakında ne kadar çok asker dövüşürse o kadar yüksek
let amb = null;
function battleAmb(n) {
  const a = actx; if (!a) return;
  if (!amb) {
    if (!n) return;
    const kal = SES.b && SES.b.kal[0]; let b = kal; // gerçek kalabalık kaydı varsa o
    if (!b) { const len = a.sampleRate * 2; b = a.createBuffer(1, len, a.sampleRate); const d = b.getChannelData(0); let last = 0; for (let i = 0; i < len; i++) { last = last * 0.96 + (Math.random() * 2 - 1) * 0.04; d[i] = last * 6 + (Math.random() * 2 - 1) * 0.15; } }
    const src = a.createBufferSource(); src.buffer = b; src.loop = true; if (kal) { src.loopStart = 0.15; src.loopEnd = 10.15; }
    const f = a.createBiquadFilter(); if (kal) { f.type = 'highpass'; f.frequency.value = 180; } else { f.type = 'bandpass'; f.frequency.value = 520; f.Q.value = 0.8; }
    const g = a.createGain(); g.gain.value = 0;
    const lfo = a.createOscillator(), lg = a.createGain(); lfo.frequency.value = 0.31; lg.gain.value = 0.25; lfo.connect(lg); lg.connect(g.gain); lfo.start();
    src.connect(f); f.connect(g); g.connect(sesCikis()); src.start();
    amb = { g, lg, src, kal: !!kal };
  }
  const v = amb.kal ? Math.min(0.3, n * 0.02) : Math.min(0.11, n * 0.007);
  amb.g.gain.setTargetAtTime(v, a.currentTime, 0.6); amb.lg.gain.setTargetAtTime(v * 0.3, a.currentTime, 0.6);
}
// 1.36.11: yerleşke uğultusu — uzaktan gelen kalabalık mırıltısı (gürültü + iki ses süzgeci + yavaş dalgalanma); gezintide açılır, çıkınca yumuşakça kapanır
let humA = null;
function walkHum(v) {
  const a = actx; if (!a) return;
  if (!humA) {
    if (!v) return;
    const len = a.sampleRate * 3, b = a.createBuffer(1, len, a.sampleRate), d = b.getChannelData(0);
    let l1 = 0, l2 = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; l1 = l1 * 0.97 + w * 0.03; l2 = l2 * 0.82 + w * 0.18; d[i] = l1 * 5 + l2 * 0.7; }
    const src = a.createBufferSource(); src.buffer = b; src.loop = true;
    const f1 = a.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 330; f1.Q.value = 1.1;
    const f2 = a.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 820; f2.Q.value = 1.7; const g2 = a.createGain(); g2.gain.value = 0.45;
    const g = a.createGain(); g.gain.value = 0;
    const l1o = a.createOscillator(), l1g = a.createGain(), l2o = a.createOscillator(), l2g = a.createGain();
    l1o.frequency.value = 0.23; l1o.connect(l1g); l1g.connect(g.gain); l2o.frequency.value = 3.1; l2o.connect(l2g); l2g.connect(g.gain); l1o.start(); l2o.start();
    src.connect(f1); f1.connect(g); src.connect(f2); f2.connect(g2); g2.connect(g); g.connect(a.destination); src.start();
    humA = { g, l1g, l2g };
  }
  humA.g.gain.setTargetAtTime(v, a.currentTime, 0.5); humA.l1g.gain.setTargetAtTime(v * 0.35, a.currentTime, 0.5); humA.l2g.gain.setTargetAtTime(v * 0.12, a.currentTime, 0.5);
}
function sfx(type, x, z, vm = 1) {
  const a = actx; if (!a) return;
  const vol = clamp(1 - Math.hypot(camera.position.x - x, camera.position.z - z) / 60, 0, 1) * vm; if (vol < 0.03) return;
  const t = a.currentTime, out = sesCikis();
  // 1.15: kalabalıkta ses yığılmasın — 0,1 sn içinde en çok 22 ses
  if (t - sfxWin > 0.1) { sfxWin = t; sfxN = 0; } if (++sfxN > 22) return;
  if (sesCal(type, vol) && type !== 'ram') return; // gerçek kayıt; koçbaşında üretilmiş derin gümleme de altında çalar
  const env = (node, v, dur, attack = 0) => {
    const g = a.createGain();
    if (attack) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + attack); }
    else g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur); node.connect(g); g.connect(out);
  };
  if (type === 'hv') {
    // 1.1: ağır vuruş — derin gümleme + çatırtı
    const s = a.createBufferSource(); s.buffer = noiseBuf; const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1400; s.connect(f); env(f, 0.7 * vol, 0.24); s.start(t); s.stop(t + 0.26);
    const o = a.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.2); env(o, 0.6 * vol, 0.22); o.start(t); o.stop(t + 0.23);
  } else if (type === 'bash') {
    const o = a.createOscillator(); o.type = 'square'; o.frequency.setValueAtTime(180, t); o.frequency.exponentialRampToValueAtTime(60, t + 0.1); env(o, 0.25 * vol, 0.12); o.start(t); o.stop(t + 0.13);
    const s = a.createBufferSource(); s.buffer = noiseBuf; const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500; s.connect(f); env(f, 0.55 * vol, 0.14); s.start(t); s.stop(t + 0.15);
  } else if (type === 'brk') {
    for (const fr of [620, 410]) { const o = a.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(fr, t); o.frequency.exponentialRampToValueAtTime(fr * 0.4, t + 0.3); env(o, 0.12 * vol, 0.32); o.start(t); o.stop(t + 0.33); }
  } else if (type === 'neigh') {
    const o = a.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(520, t); o.frequency.linearRampToValueAtTime(880, t + 0.12); o.frequency.exponentialRampToValueAtTime(260, t + 0.55);
    const lf = a.createOscillator(), lg = a.createGain(); lf.frequency.value = 22; lg.gain.value = 60; lf.connect(lg); lg.connect(o.frequency); lf.start(t); lf.stop(t + 0.6);
    env(o, 0.16 * vol, 0.58, 0.03); o.start(t); o.stop(t + 0.6);
  } else if (type === 'h') {
    const s = a.createBufferSource(); s.buffer = noiseBuf; const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 750; s.connect(f); env(f, 0.5 * vol, 0.18); s.start(t); s.stop(t + 0.2);
    const o = a.createOscillator(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(55, t + 0.12); env(o, 0.35 * vol, 0.15); o.start(t); o.stop(t + 0.16);
  } else if (type === 'c') {
    for (const [fr, ty, v] of [[1250, 'triangle', 0.14], [1870, 'square', 0.04], [2630, 'sine', 0.1]]) {
      const o = a.createOscillator(); o.type = ty; o.frequency.value = fr * (0.96 + Math.random() * 0.08);
      env(o, v * vol, 0.4); o.start(t); o.stop(t + 0.41);
    }
  } else if (type === 'w') {
    const s = a.createBufferSource(); s.buffer = noiseBuf; const f = a.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.3;
    f.frequency.setValueAtTime(350, t); f.frequency.exponentialRampToValueAtTime(2300, t + 0.14); s.connect(f); env(f, 0.13 * vol, 0.17, 0.05); s.start(t); s.stop(t + 0.18);
  } else if (type === 'b') {
    const o = a.createOscillator(); o.type = 'triangle';
    o.frequency.setValueAtTime(340, t); o.frequency.exponentialRampToValueAtTime(110, t + 0.14);
    env(o, 0.22 * vol, 0.15); o.start(t); o.stop(t + 0.16);
  } else if (type === 'hm') {
    // 1.15: zincir zırh — şıngırtı
    const s = a.createBufferSource(); s.buffer = noiseBuf; const f = a.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 3200; s.connect(f); env(f, 0.22 * vol, 0.16); s.start(t); s.stop(t + 0.18);
    for (const fr of [3400, 4700]) { const o = a.createOscillator(); o.type = 'square'; o.frequency.value = fr * (0.9 + Math.random() * 0.2); env(o, 0.025 * vol, 0.09); o.start(t + 0.02); o.stop(t + 0.12); }
  } else if (type === 'hp') {
    // 1.15: plaka zırh — tok metal çınlaması
    for (const [fr, v] of [[620, 0.13], [1430, 0.07], [2210, 0.04]]) { const o = a.createOscillator(); o.type = 'triangle'; o.frequency.value = fr * (0.95 + Math.random() * 0.1); env(o, v * vol, 0.32); o.start(t); o.stop(t + 0.33); }
  } else if (type === 'gr' || type === 'die') {
    // 1.15: inilti / ölüm çığlığı — sesli harf süzgeci ile alçalan ses
    const die = type === 'die', d = die ? 0.6 : 0.22, p = (die ? 150 : 130) * (0.8 + Math.random() * 0.45);
    const o = a.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(p * (die ? 1.25 : 1.1), t); o.frequency.exponentialRampToValueAtTime(p * 0.65, t + d);
    const f1 = a.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = die ? 700 : 560; f1.Q.value = 4; o.connect(f1);
    const f2 = a.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 1150; f2.Q.value = 5; o.connect(f2);
    env(f1, (die ? 0.5 : 0.3) * vol, d, 0.02); env(f2, (die ? 0.25 : 0.14) * vol, d, 0.02); o.start(t); o.stop(t + d + 0.02);
  } else if (type === 'hoof') {
    const o = a.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(140 + Math.random() * 40, t); o.frequency.exponentialRampToValueAtTime(60, t + 0.06); env(o, 0.22 * vol, 0.08); o.start(t); o.stop(t + 0.09);
    const s = a.createBufferSource(); s.buffer = noiseBuf; const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; s.connect(f); env(f, 0.12 * vol, 0.05); s.start(t); s.stop(t + 0.06);
  } else if (type === 'thk' || type === 'thw') {
    // ok saplanması: kalkanda tahta "tak", gövdede boğuk
    const o = a.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(type === 'thw' ? 520 : 190, t); o.frequency.exponentialRampToValueAtTime(type === 'thw' ? 260 : 80, t + 0.07); env(o, 0.3 * vol, 0.1); o.start(t); o.stop(t + 0.11);
  } else if (type === 'ram') {
    const o = a.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(28, t + 0.35);
    env(o, 0.65 * vol, 0.38); o.start(t); o.stop(t + 0.4);
  }
}

