// ---------- 1.73.0: ARENA SEYİRCİSİ ----------
// Dövüş başlayınca tribünler ve çit boyları dolar (turnuvada çok daha kalabalık). Yalnız görüntü: çarpışma ve yapay zekâ yok, her cihaz kendi çizer.
// Her vücut parçası tek InstancedMesh (aynı parçanın yüzlerce kopyası tek çizimde): bütün kalabalık 7 parça (gövde oturan/ayakta, baş, saç, kol, el, sandık).
let seyG = null, seyL = [], seyKey = '', seyCos = 0, seyBit = 0, seyT = 0;
const SEY_N = isTouch ? { 1: 14, 2: 38 } : { 1: 26, 2: 68 }; // 1: talim ve düello, 2: turnuva
const SEY_RENK = [0x7a3b2e, 0x3f5a78, 0x5d6b3a, 0x8a6a3c, 0x5b3f66, 0x9a8a68, 0x2f4a40, 0x8f4a52, 0x4a4238, 0xa57a34], SEY_SAC = [0x1f1712, 0x3b2616, 0x6b4a24, 0x8d8478, 0x2b2522, 0xa9813f], SEY_TEN = [0xd9a57c, 0xc98f66, 0xe3b48f, 0xb67c55];
function seyKur() {
  const at = (g, x, y, z, rx = 0) => { if (rx) g.rotateX(rx); g.translate(x, y, z); return g; }, C = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n), Bx = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const cat = L => mergeGeos(L.map(g => [g, 0, 0, 0]));
  const govde = () => at(C(0.21, 0.255, 0.62).scale(1, 1, 0.74), 0, 0.31, 0);
  const otur = cat([govde(), at(C(0.27, 0.25, 0.16).scale(1, 1, 0.85), 0, 0.06, 0.02), at(Bx(0.17, 0.17, 0.46), -0.12, 0.09, 0.26), at(Bx(0.17, 0.17, 0.46), 0.12, 0.09, 0.26), at(Bx(0.14, 0.5, 0.15), -0.12, -0.24, 0.45), at(Bx(0.14, 0.5, 0.15), 0.12, -0.24, 0.45)]);
  const dur = cat([govde(), at(C(0.25, 0.33, 0.42).scale(1, 1, 0.8), 0, -0.14, 0), at(C(0.085, 0.075, 0.62, 6), -0.12, -0.55, 0), at(C(0.085, 0.075, 0.62, 6), 0.12, -0.55, 0), at(Bx(0.15, 0.1, 0.26), -0.12, -0.83, 0.05), at(Bx(0.15, 0.1, 0.26), 0.12, -0.83, 0.05)]);
  const bas = cat([at(new THREE.IcosahedronGeometry(0.165, 1), 0, 0.17, 0), at(C(0.07, 0.08, 0.12, 6), 0, 0.0, 0), at(Bx(0.05, 0.06, 0.06), 0, 0.16, 0.17)]);
  const sac = cat([at(new THREE.SphereGeometry(0.185, 8, 5, 0, TAU, 0, 1.75), 0, 0.185, -0.022, -0.35)]);
  const kol = cat([at(C(0.075, 0.06, 0.5, 6), 0, -0.24, 0)]), el = cat([at(new THREE.IcosahedronGeometry(0.065, 0), 0, -0.54, 0)]);
  const N = SEY_N[2], M0 = () => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true });
  const im = (g, n, sh) => { const m = new THREE.InstancedMesh(g, M0(), n); m.frustumCulled = false; m.castShadow = !!sh; m.receiveShadow = true; m.count = 0; return m; };
  seyG = new THREE.Group(); seyG.userData = { otur: im(otur, N, 1), dur: im(dur, N, 1), kutu: im(at(Bx(0.62, 0.42, 0.5), 0, -1.08, 0), N, 1), bas: im(bas, N), sac: im(sac, N), kol: im(kol, N * 2), el: im(el, N * 2) };
  for (const m of Object.values(seyG.userData)) seyG.add(m);
  siegeDecorGroup.add(seyG);
}
function seyDiz(v, tip) { // yerler: tribün basamakları (üç sıra, iki uç) ve çitin dışında ayakta duranlar
  const r = rng(seyT * 7 + 13 & 0xffff), S = [], F = [];
  const ON = [-9.95, -6.75, -4.8, -1.55, 0.4, 3.55, 5.35, 8.5]; // ön sıra: kırmızı örtülerin ve direklerin arasında
  for (const q of [-1, 1]) for (let k = 0; k < 3; k++) for (let i = 0; i < (k ? 14 : ON.length); i++) S.push({ x: v.x + (k ? -9.7 + i * 1.4 + (r() - 0.5) * 0.3 : ON[i]), y: 1.6 + k * 0.6, z: v.z + q * (19.3 + k), yaw: q > 0 ? Math.PI : 0, sit: 1, o: r() + k * 0.35 });
  for (const q of [-1, 1]) for (const e of [-1, 1]) for (let i = 0; i < 6; i++) F.push({ x: v.x + (q > 0 ? 17.55 : -18.75), y: 1.29, z: v.z + e * (4.6 + i * 1.75 + r() * 0.5), yaw: -q * Math.PI / 2, sit: 0, o: r() });
  const N = SEY_N[tip], nf = Math.round(N * 0.2); S.sort((a, b) => a.o - b.o); F.sort((a, b) => a.o - b.o);
  seyL = [...S.slice(0, N - nf), ...F.slice(0, nf)].map(p => Object.assign(p, { ph: r() * TAU, thr: 0.12 + r() * 0.55, sp: 7 + r() * 4, up: 0, s: 0.93 + r() * 0.13, yaw: p.yaw + (r() - 0.5) * 0.24, c: SEY_RENK[r() * SEY_RENK.length | 0], h: SEY_SAC[r() * SEY_SAC.length | 0], t: SEY_TEN[r() * SEY_TEN.length | 0], git: r() }));
  const U = seyG.userData, c = new THREE.Color(); let a = 0, b = 0;
  seyL.forEach((p, i) => { p.i = p.sit ? a++ : b++; (p.sit ? U.otur : U.dur).setColorAt(p.i, c.setHex(p.c)); if (!p.sit) U.kutu.setColorAt(p.i, c.setHex(0x7a5a38)); U.sac.setColorAt(i, c.setHex(p.h)); U.bas.setColorAt(i, c.setHex(p.t)); for (const q of [0, 1]) { U.kol.setColorAt(i * 2 + q, _seyC.setHex(p.c).multiplyScalar(0.82)); U.el.setColorAt(i * 2 + q, c.setHex(p.t)); } });
  U.otur.count = a; U.dur.count = U.kutu.count = b; U.bas.count = U.sac.count = seyL.length; U.kol.count = U.el.count = seyL.length * 2;
  for (const m of Object.values(U)) if (m.instanceColor) m.instanceColor.needsUpdate = true;
}
function seyCosku(k) { seyCos = Math.min(1.25, seyCos + k); } // vuruşta küçük, maç sonunda büyük coşku
const _seyC = new THREE.Color(), _seyO = new THREE.Object3D(), _seyM = new THREE.Matrix4(), _seyB = new THREE.Matrix4(), _seyK = new THREE.Object3D();
function animSeyirci(dt, ulist) {
  const S = siegeState, v = S.walk && walkVenues.find(q => q.id === 'arena'), tip = v && S.arena ? (S.arena === 2 || /^tour|^coopTeam/.test(S.arena.sub || '') ? 2 : 1) : 0;
  if (tip && MODELS.City_Arena_4x) {
    const k = tip + '|' + v.x + '|' + v.z; if (!seyG) seyKur();
    if (seyKey !== k || seyBit) { seyKey = k; seyBit = 0; seyCos = 0.5; seyT = seyT + 1 | 0; seyDiz(v, tip); }
  } else if (seyKey) { if (!v) { seyKey = ''; seyBit = 0; } else if ((seyBit += dt) > 9) { seyKey = ''; seyBit = 0; } } // maç bitince kalabalık yavaş yavaş dağılır
  if (!seyG) return; seyG.visible = !!seyKey; if (!seyKey) return;
  seyCos = Math.max(0, seyCos - dt * (seyCos > 0.8 ? 0.22 : 0.4));
  const now = performance.now() / 1000, U = seyG.userData, O = _seyO, K = _seyK, sw = S.sw || 1; let fx = v.x, fz = v.z, n = 0, sx = 0, sz = 0;
  for (const u of ulist) if (u.arena && !u.dead && !u.aOut) { sx += u.x; sz += u.z * sw; n++; } if (n) { fx = sx / n; fz = sz / n; }
  seyL.forEach((p, i) => {
    const gitti = seyBit > 1 + p.git * 8, on = seyCos > p.thr; p.up += ((on ? 1 : 0) - p.up) * Math.min(1, dt * (on ? 9 : 4));
    const w = now * p.sp + p.ph, hop = p.up * Math.abs(Math.sin(w * 0.5)) * (p.sit ? 0.14 : 0.2), sc = gitti ? 0 : p.s;
    O.position.set(p.x, p.y + hop, p.z); O.rotation.set(p.sit ? 0.06 - p.up * 0.1 : 0, p.yaw + Math.sin(now * 0.4 + p.ph) * 0.05, Math.sin(now * 0.7 + p.ph) * 0.02, 'YXZ'); O.scale.setScalar(sc); O.updateMatrix();
    (p.sit ? U.otur : U.dur).setMatrixAt(p.i, O.matrix);
    let ty = Math.atan2(fx - p.x, fz - p.z) - p.yaw; ty = clamp(Math.atan2(Math.sin(ty), Math.cos(ty)), -1, 1); p.hy = (p.hy || 0) + (ty - (p.hy || 0)) * Math.min(1, dt * 3);
    if (!p.sit) { K.position.set(p.x, p.y, p.z); K.rotation.set(0, p.yaw, 0); K.scale.setScalar(gitti ? 0 : 1); K.updateMatrix(); U.kutu.setMatrixAt(p.i, K.matrix); }
    K.position.set(0, 0.66, 0); K.rotation.set(p.up * -0.12, p.hy, 0); K.scale.setScalar(1); K.updateMatrix(); _seyM.multiplyMatrices(O.matrix, K.matrix); U.bas.setMatrixAt(i, _seyM); U.sac.setMatrixAt(i, _seyM);
    for (const q of [0, 1]) { // kollar: dizde / yanda; coşunca havada sallanır
      const e = q ? 1 : -1, rest = p.sit ? -0.85 : -0.08 - Math.sin(now * 0.8 + p.ph) * 0.05, a = rest + (-2.75 + Math.sin(w + q * 1.3) * 0.32 - rest) * p.up;
      K.position.set(e * 0.255, 0.55, 0); K.rotation.set(a, 0, e * (0.1 + p.up * 0.16)); K.updateMatrix(); _seyB.multiplyMatrices(O.matrix, K.matrix); U.kol.setMatrixAt(i * 2 + q, _seyB); U.el.setMatrixAt(i * 2 + q, _seyB);
    }
  });
  for (const m of Object.values(U)) m.instanceMatrix.needsUpdate = true;
}
