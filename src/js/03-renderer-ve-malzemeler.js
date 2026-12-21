// ---------- Three.js Renderer ----------
// 1.45: ısı ve güç ayarları. Kalite (çözünürlük + gölge), kare sınırı ve "yüksek performans" tercihi hatırlanır.
// pr: [telefon, bilgisayar] çözünürlük çarpanı üst sınırı · sh: gölge haritası (0 = gölge yok; [telefon, bilgisayar]) · soft: yumuşak gölge · ev: gölge kaç karede bir yenilenir
const QUALITY = {
  d: { n: 'Düşük', pr: [1, 1.25], sh: 0, soft: 0, ev: 1 },
  o: { n: 'Orta', pr: [1, 1.5], sh: [1024, 1024], soft: 0, ev: 2 },
  y: { n: 'Yüksek', pr: [1.25, 2], sh: [1024, 2048], soft: 0, ev: 2 },
  u: { n: 'Ultra', pr: [1.5, 2], sh: [1024, 2048], soft: 1, ev: 1 }
};
const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } };
let qual = QUALITY[lsGet('sancak-q')] ? lsGet('sancak-q') : (isTouch ? 'y' : 'u'); // telefonda varsayılan Yüksek (daha az ısınır), bilgisayarda Ultra
let fpsCap = { '30': 30, '60': 60, '0': 0 }[lsGet('sancak-fps')] ?? 60; // 0 = sınırsız
const hpPref = (lsGet('sancak-hp') ?? (isTouch ? '0' : '1')) === '1'; // yalnız oyun açılırken uygulanabilir
const renderer = new THREE.WebGLRenderer({ antialias: !isTouch || devicePixelRatio < 2, powerPreference: hpPref ? 'high-performance' : 'default' });
renderer.setPixelRatio(Math.min(devicePixelRatio, QUALITY[qual].pr[isTouch ? 0 : 1]));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = QUALITY[qual].soft ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
$('game').appendChild(renderer.domElement);

const scene = new THREE.Scene();
const FOG = 0xd4e2e8;
scene.background = new THREE.Color(FOG);
scene.fog = new THREE.Fog(FOG, 110, 460);
const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 800);
camera.position.set(0, 34, 34);

// 1.2.1: daha sıcak güneş, toprağa yakın gölgelerde hafif yeşil yansıma
const hemi = new THREE.HemisphereLight(0xdbe8ff, 0x55602f, 0.85);
scene.add(hemi);
// 1.36.5: güneşin karşısından gölgesiz, hafif dolgu ışığı: gölgede kalan duvar yüzleri ve avlular kararmaz
const fillL = new THREE.DirectionalLight(0xdfe7f2, 0.5);
scene.add(fillL, fillL.target);
const sun = new THREE.DirectionalLight(0xffe6c4, 2.5);
sun.castShadow = true;
const SC = sun.shadow.camera;
SC.left = -56; SC.right = 56; SC.top = 56; SC.bottom = -56; SC.near = 1; SC.far = 260; SC.updateProjectionMatrix();
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
// 1.45: kalite ayarını uygular (açılışta ve ayarlardan değişince). Gölge türü değişince malzemeler yeniden derlenir.
let shEvery = 1, shN = 0;
function applyQuality(q, live) {
  const Q = QUALITY[q] || QUALITY.y; qual = q;
  renderer.setPixelRatio(Math.min(devicePixelRatio, Q.pr[isTouch ? 0 : 1]));
  renderer.setSize(innerWidth, innerHeight);
  const sz = Q.sh ? Q.sh[isTouch ? 0 : 1] : 1024;
  if (sun.shadow.mapSize.x !== sz) { sun.shadow.mapSize.set(sz, sz); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  sun.castShadow = !!Q.sh;
  const type = Q.soft ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
  const typeChanged = renderer.shadowMap.type !== type;
  renderer.shadowMap.type = type;
  shEvery = Q.sh ? Q.ev : 1; shN = 0;
  renderer.shadowMap.autoUpdate = shEvery <= 1; renderer.shadowMap.needsUpdate = true;
  if (live && typeChanged) scene.traverse(o => { const m = o.material; if (m) for (const x of Array.isArray(m) ? m : [m]) x.needsUpdate = true; });
}
applyQuality(qual, false);
// 1.7: hava durumu — ışık, sis ve yağmur çizgileri
let skyDome = null;
// 1.36.5: gc: yer (sekme) ışığı rengi, fi: dolgu ışığı, ex: pozlama. Gölgeler ve sisli günler artık boğuk/karanlık değil
const WX_LOOK = {
  acik: { bg: 0xd4e2e8, hc: 0xe2ecfa, gc: 0x8a8068, hi: 1.05, sc: 0xffe6c4, si: 2.35, fi: 0.5, ex: 1.12, ev: 0.6, dome: 0xffffff, n: 110, f: 460 },
  yagmur: { bg: 0x9aa5ad, hc: 0xc4ced8, gc: 0x77746a, hi: 1.0, sc: 0xd0d8e0, si: 1.2, fi: 0.45, ex: 1.2, ev: 0.4, dome: 0x8e99a2, n: 30, f: 230 },
  sis: { bg: 0xc9d0d2, hc: 0xe4eaee, gc: 0x8c8a80, hi: 1.25, sc: 0xf2f2ee, si: 1.25, fi: 0.5, ex: 1.2, ev: 0.45, dome: 0xc9d0d2, n: 12, f: 100 },
  gece: { bg: 0x1b2336, hc: 0x7083b4, gc: 0x3a3a46, hi: 0.85, sc: 0xa8b9ff, si: 0.9, fi: 0.3, ex: 1.15, ev: 0.18, dome: 0x1c2540, n: 18, f: 150 }
};
const RAIN_N = isTouch ? 500 : 900;
const rainGeo = new THREE.BufferGeometry(), rainPos = new Float32Array(RAIN_N * 6), rainSeed = [];
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
const rainLines = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0xb4c4d4, transparent: true, opacity: 0.45 }));
rainLines.frustumCulled = false; rainLines.visible = false; scene.add(rainLines);
for (let i = 0; i < RAIN_N; i++) rainSeed.push([Math.random() * 60 - 30, Math.random() * 30, Math.random() * 60 - 30]);
function stepRain(dt) {
  if (!rainLines.visible) return;
  const cx = camera.position.x, cy = camera.position.y - 8, cz = camera.position.z;
  for (let i = 0; i < RAIN_N; i++) {
    const s = rainSeed[i];
    s[1] -= 32 * dt;
    if (s[1] < -4) { s[1] += 30; s[0] = Math.random() * 60 - 30; s[2] = Math.random() * 60 - 30; }
    const x = cx + s[0], y = cy + s[1], z = cz + s[2], j = i * 6;
    rainPos[j] = x; rainPos[j + 1] = y; rainPos[j + 2] = z; rainPos[j + 3] = x + 0.12; rainPos[j + 4] = y - 0.9; rainPos[j + 5] = z;
  }
  rainGeo.attributes.position.needsUpdate = true;
}
function applyWeatherLook(world) {
  const L = WX_LOOK[world ? 'acik' : BF.w] || WX_LOOK.acik;
  scene.background.setHex(L.bg); scene.fog.color.setHex(L.bg);
  hemi.color.setHex(L.hc); hemi.groundColor.setHex(L.gc); hemi.intensity = L.hi; sun.color.setHex(L.sc); sun.intensity = L.si;
  fillL.intensity = L.fi; renderer.toneMappingExposure = L.ex;
  for (const m of METALS) m.envMapIntensity = L.ev; // 1.36.8: gece/yağmurda metal daha az parlar
  if (skyDome) skyDome.material.color.setHex(L.dome);
  if (!world) { scene.fog.near = L.n; scene.fog.far = L.f; }
  rainLines.visible = !world && BF.w === 'yagmur';
  if (typeof cloudGroup !== 'undefined') cloudGroup.visible = !(world && editMode) && (world || BF.w === 'acik' || BF.w === 'yagmur'); // 1.47.2: düzenlemede bulut yok
}

addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
});

// ---------- Materyaller & Geometriler ----------
const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: o.r ?? 0.85, metalness: o.m ?? 0, flatShading: true });
const mat = {
  skin: M(0xd9a77c), dark: M(0x3b3128), leather: M(0x6b4a2e), metal: M(0xb9bdc4, { r: 0.35, m: 0.75 }),
  steelDark: M(0x718096, { r: 0.3, m: 0.85 }), wood: M(0x7a5634),
  team: [M(0x2f5fa8), M(0xa83232)], teamDark: [M(0x1d3a6b), M(0x6a1e1e)],
  ally2: M(0x6b46c1), ally2Dark: M(0x43307a), // 1.24: yol arkadaşı mor (turkuaz artık Kayra'nın)
  gold: M(0xd6a844, { r: 0.35, m: 0.7 }),
  horse: [M(0x6b4a33), M(0x3a2c22), M(0xcfc4b2), M(0x8a6a48), M(0x222226)], mane: M(0x221a14),
  stone: M(0x88847c), stoneDark: M(0x5e5b54), roofBlue: M(0x2f5fa8), roofRed: M(0xa83232), roofVillage: M(0xb7791f),
  arrow: M(0xd6b370), feather: M(0xf7fafc),
  // 1.9: asker modelleri için
  mail: M(0x7f868f, { r: 0.55, m: 0.6 }), cloth: M(0x9a8763), eye: M(0x18120d), lip: M(0xa86b55),
  hair: [M(0x2a1d14), M(0x4a3020), M(0x15110e), M(0x7a5a33)], hoof: M(0x2b2420)
};
// 1.36.8: metal parlaması — küçük bir gökyüzü/ufuk yansıma haritası yalnız metal malzemelere verilir
// (sahnenin tamamına değil: toprak, duvar ve çatıların ışığı değişmez). Hava ve geceye göre yansıma kısılır.
const METALS = [mat.metal, mat.steelDark, mat.gold, mat.mail];
(function initMetalEnv() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 128);
  gr.addColorStop(0, '#4b7ec2'); gr.addColorStop(0.45, '#d8e6f2'); gr.addColorStop(0.52, '#a89f86'); gr.addColorStop(1, '#4a4632');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
  const sg = g.createRadialGradient(180, 32, 2, 180, 32, 30);
  sg.addColorStop(0, 'rgba(255,244,214,0.95)'); sg.addColorStop(1, 'rgba(255,244,214,0)');
  g.fillStyle = sg; g.fillRect(140, 0, 80, 70);
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping; tex.colorSpace = THREE.SRGBColorSpace;
  const pm = new THREE.PMREMGenerator(renderer), env = pm.fromEquirectangular(tex).texture;
  tex.dispose(); pm.dispose();
  for (const m of METALS) { m.envMap = env; m.envMapIntensity = 0.6; m.needsUpdate = true; }
})();
// Sahibine göre çatı rengi: 0 Sancak (oyuncular), 1 Kayra (turkuaz), 2 Safarid (sarı-turuncu), 3 Arion (koyu kırmızı)
const CIV_TM = [M(0x8a6d4a), M(0x6b7a4a), M(0x8a4a3a), M(0x5a6a7a), M(0xa08a60), M(0x7a5a7a)], CIV_TD = [M(0x4a3a2a), M(0x3a4a3a), M(0x5a3a30), M(0x3a3f4a)];
mat.roofK = [mat.roofBlue, M(0x1fa99a), M(0xe0901a), M(0x8a1c2c), M(0x2b5a8e), M(0x277a4b)]; // 1.37: 4 Severia (lacivert), 5 Valen (zümrüt)
mat.bandit = M(0x1c1c1f); mat.hunter = M(0xeeeee8); // 1.24: haydutlar siyaha yakın, kelle avcıları beyaz
const gcache = {};
const geo = (k, fn) => gcache[k] || (gcache[k] = fn());
const BOX = (w, h, d) => geo(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d));
const CYL = (a, b, h, s = 8) => geo(`c${a},${b},${h},${s}`, () => new THREE.CylinderGeometry(a, b, h, s));
const SPH = r => geo(`s${r}`, () => new THREE.SphereGeometry(r, 10, 8));
const ICO = r => geo(`i${r}`, () => new THREE.IcosahedronGeometry(r, 0)); // 1.36.6: kırık taş
const CONE = (r, h, s = 10) => geo(`k${r},${h},${s}`, () => new THREE.ConeGeometry(r, h, s));
// 1.9: yarım küre (miğfer), açık yarım silindir (zincir başlık), kalkan profili
const HEMI = r => geo(`hm${r}`, () => new THREE.SphereGeometry(r, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2));
const HCYL = (a, b, h) => geo(`hc${a},${b},${h}`, () => new THREE.CylinderGeometry(a, b, h, 10, 1, true, Math.PI / 2, Math.PI));
const HEATER = () => geo('heater', () => {
  const sh = new THREE.Shape();
  sh.moveTo(-0.29, 0.32); sh.lineTo(0.29, 0.32); sh.lineTo(0.29, 0.02);
  sh.quadraticCurveTo(0.27, -0.36, 0, -0.52); sh.quadraticCurveTo(-0.27, -0.36, -0.29, 0.02); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false, curveSegments: 6 }); g.translate(0, 0, -0.025); return g;
});
// 1.9: parçaları dönüş/ölçekle tek geometride birleştir (asker başına az çizim çağrısı)
const _bm = new THREE.Matrix4(), _bq = new THREE.Quaternion(), _be = new THREE.Euler(), _bv = new THREE.Vector3(), _bs = new THREE.Vector3();
function bakeGeo(list) {
  const pos = [], nor = [];
  for (const [g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1] of list) {
    const n = g.index ? g.toNonIndexed() : g.clone();
    for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k);
    n.applyMatrix4(_bm.compose(_bv.set(x, y, z), _bq.setFromEuler(_be.set(rx, ry, rz)), _bs.set(sx, sy, sz)));
    n.computeVertexNormals();
    pos.push(...n.attributes.position.array); nor.push(...n.attributes.normal.array);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.computeBoundingSphere();
  return out;
}
const SGEO = {};
// 1.11: kemiğe bağlı parçaları tek geometride birleştir (her köşe tek kemiğe bağlı: skinIndex/skinWeight)
function skinGeo(list) {
  const byB = new Map();
  for (const [b, ...a] of list) { if (!byB.has(b)) byB.set(b, []); byB.get(b).push(a); }
  const pos = [], nor = [], si = [], sw = [];
  for (const [b, l] of byB) {
    const g = bakeGeo(l), p = g.attributes.position.array, n = g.attributes.normal.array;
    for (let i = 0; i < p.length; i++) { pos.push(p[i]); nor.push(n[i]); }
    for (let i = 0; i < p.length / 3; i++) { si.push(b, 0, 0, 0); sw.push(1, 0, 0, 0); }
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  out.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  out.computeBoundingSphere();
  return out;
}
// P: { malzemeAnahtarı: [[geo, x,y,z, rx,ry,rz, sx,sy,sz], ...] } — her malzeme tek mesh olur, geometri önbellekte
function addParts(group, key, P, R) {
  for (const mk in P) {
    const gk = key + '|' + mk, o = new THREE.Mesh(SGEO[gk] || (SGEO[gk] = bakeGeo(P[mk])), R(mk));
    o.castShadow = true; group.add(o);
  }
}
const partList = () => { const P = {}; P.add = (mk, ...a) => (P[mk] || (P[mk] = [])).push(a); return P; };
// 1.2.1: birkaç geometriyi tek parçada birleştir (ağaçlar daha dolgun görünsün, çizim sayısı artmasın)
function mergeGeos(list) {
  const pos = [], nor = [];
  for (const [g, x, y, z, sx = 1, sy = 1, sz = 1] of list) {
    const n = g.index ? g.toNonIndexed() : g.clone();
    n.scale(sx, sy, sz); n.translate(x, y, z); n.computeVertexNormals();
    pos.push(...n.attributes.position.array); nor.push(...n.attributes.normal.array);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return out;
}
// Üç katlı çam ve iki topaklı yapraklı ağaç (eski tek koni / tek top yerine)
const PINE_G = mergeGeos([[new THREE.ConeGeometry(1.75, 2.6, 7), 0, -0.95, 0], [new THREE.ConeGeometry(1.35, 2.2, 7), 0, 0.35, 0], [new THREE.ConeGeometry(0.9, 1.8, 7), 0, 1.45, 0]]);
const ROUND_G = mergeGeos([[new THREE.IcosahedronGeometry(1.7, 0), 0, 0, 0], [new THREE.IcosahedronGeometry(1.15, 0), 0.75, 0.85, 0.3], [new THREE.IcosahedronGeometry(1.0, 0), -0.7, 0.55, -0.45]]);
function mesh(g, m, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; return o; }
// 1.33: yontma taş blok dokusu (çizimle üretilir) — 1 karo = 3 m
function stoneTex(base, seed) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  let r = seed; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  g.fillStyle = '#4a463f'; g.fillRect(0, 0, 256, 256);
  const [br, bg, bb] = base;
  for (let y = 0; y < 256; y += 32) {
    let x = (y / 32) % 2 ? -rnd() * 40 : 0;
    while (x < 256) {
      const w = 38 + rnd() * 46, v = (rnd() - 0.5) * 34;
      g.fillStyle = `rgb(${br + v | 0},${bg + v | 0},${bb + v * 0.9 | 0})`;
      g.fillRect(x + 2, y + 2, w - 3, 29);
      g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(x + 2, y + 2, w - 3, 4);
      g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x + 2, y + 26, w - 3, 5);
      x += w;
    }
  }
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '255,255,255'},${rnd() * 0.09})`; g.fillRect(rnd() * 256, rnd() * 256, 2, 2); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
// 1.36.8: taş dokuları kabartmalı (bumpMap: dokunun kendisi) — derz ve taş yüzleri ışıkta derinlik kazanır
const _stMap1 = stoneTex([150, 143, 128], 7), _stMap2 = stoneTex([118, 112, 100], 11);
mat.stoneT = new THREE.MeshStandardMaterial({ map: _stMap1, bumpMap: _stMap1, bumpScale: 0.045, roughness: 0.92 });
mat.stoneTD = new THREE.MeshStandardMaterial({ map: _stMap2, bumpMap: _stMap2, bumpScale: 0.045, roughness: 0.94 });
// 1.35: çizimle üretilen dokular — sıva, kiremit, saman, tahta, arnavut kaldırımı, sıkışmış toprak
function canvasTex(size, draw, rx = 1, ry = 1, seed = 3) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d');
  let r = seed; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  draw(g, rnd, size);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.repeat.set(rx, ry);
  return t;
}
const speck = (g, rnd, S, n, a, w = 2) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '255,255,255'},${rnd() * a})`; g.fillRect(rnd() * S, rnd() * S, w, w); } };
const plasterTex = (base, seed) => canvasTex(128, (g, rnd, S) => {
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 40; i++) { const x = rnd() * S, y = rnd() * S, rr = 6 + rnd() * 18; g.fillStyle = `rgba(${rnd() < 0.6 ? '90,70,40' : '255,255,240'},${0.04 + rnd() * 0.05})`; g.beginPath(); g.ellipse(x, y, rr, rr * 0.6, rnd() * 3, 0, 7); g.fill(); }
  speck(g, rnd, S, 900, 0.08);
}, 1, 1, seed);
const tileTex = () => canvasTex(128, (g, rnd, S) => { // kiremit: sıralar u yönünde (çatı eğimi boyunca)
  g.fillStyle = '#5a1f17'; g.fillRect(0, 0, S, S);
  const cw = S / 3;
  for (let i = 0; i < 3; i++) for (let j = 0, y = (i % 2) * -10; y < S; j++, y += 21) {
    const v = (rnd() - 0.5) * 40; g.fillStyle = `rgb(${190 + v | 0},${88 + v * 0.6 | 0},${62 + v * 0.4 | 0})`;
    g.fillRect(i * cw + 2, y + 1, cw - 4, 19);
    g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(i * cw + cw - 8, y + 1, 6, 19);
    g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(i * cw + 3, y + 2, 5, 17);
  }
  speck(g, rnd, S, 500, 0.1);
}, 9, 3, 21);
const thatchTex = () => canvasTex(128, (g, rnd, S) => {
  g.fillStyle = '#7d5f33'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 1400; i++) { const x = rnd() * S, y = rnd() * S, v = (rnd() - 0.5) * 60; g.strokeStyle = `rgba(${170 + v | 0},${135 + v | 0},${75 + v * 0.5 | 0},.8)`; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 3, y + 6 + rnd() * 8); g.stroke(); }
}, 6, 3, 33);
const plankTex = () => canvasTex(128, (g, rnd, S) => {
  for (let x = 0; x < S; x += 16) { const v = (rnd() - 0.5) * 30; g.fillStyle = `rgb(${122 + v | 0},${86 + v | 0},${52 + v * 0.6 | 0})`; g.fillRect(x, 0, 16, S); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, 0, 1.5, S); }
  for (let i = 0; i < 120; i++) { g.strokeStyle = `rgba(40,25,10,${rnd() * 0.25})`; const x = rnd() * S; g.beginPath(); g.moveTo(x, rnd() * S); g.lineTo(x + (rnd() - 0.5) * 2, rnd() * S); g.stroke(); }
}, 1, 1, 41);
const cobbleTex = (seed, base = [128, 122, 110]) => canvasTex(256, (g, rnd, S) => {
  g.fillStyle = '#4b453b'; g.fillRect(0, 0, S, S);
  for (let y = 0; y < S + 16; y += 15) for (let x = ((y / 15) % 2) * 9; x < S + 16; x += 18) {
    const v = (rnd() - 0.5) * 46, px = x + (rnd() - 0.5) * 5, py = y + (rnd() - 0.5) * 4, w = 7 + rnd() * 2.5, h = 5.5 + rnd() * 2;
    g.fillStyle = `rgb(${base[0] + v | 0},${base[1] + v | 0},${base[2] + v * 0.9 | 0})`;
    for (const [ox, oy] of [[0, 0], [-S, 0], [0, -S], [-S, -S]]) { g.beginPath(); g.ellipse(px + ox, py + oy, w, h, rnd() * 0.6, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,.08)'; g.beginPath(); g.ellipse(px - 1.5, py - 1.5, w * 0.6, h * 0.5, 0, 0, 7); g.fill();
  }
  speck(g, rnd, S, 1200, 0.1);
}, 1, 1, seed);
const dirtTex = (seed, base = [124, 102, 70]) => canvasTex(256, (g, rnd, S) => {
  g.fillStyle = `rgb(${base[0]},${base[1]},${base[2]})`; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 70; i++) { const x = rnd() * S, y = rnd() * S, rr = 10 + rnd() * 34, v = rnd() < 0.5; g.fillStyle = `rgba(${v ? '60,45,25' : '170,150,110'},${0.06 + rnd() * 0.08})`; g.beginPath(); g.ellipse(x, y, rr, rr * 0.7, rnd() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 260; i++) { const v = (rnd() - 0.5) * 60; g.fillStyle = `rgb(${130 + v | 0},${122 + v | 0},${108 + v | 0})`; g.beginPath(); g.ellipse(rnd() * S, rnd() * S, 1 + rnd() * 2.2, 1 + rnd() * 1.6, 0, 0, 7); g.fill(); } // çakıl
  for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(80,110,40,.5)'; const x = rnd() * S, y = rnd() * S; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 3, y - 4 - rnd() * 4); g.stroke(); } // ot
  speck(g, rnd, S, 1500, 0.09);
}, 1, 1, seed);
const TM = (map, o = {}) => new THREE.MeshStandardMaterial({ map, bumpMap: o.b ? map : null, bumpScale: o.b || 0, roughness: o.r ?? 0.95, color: o.c ?? 0xffffff, polygonOffset: !!o.po, polygonOffsetFactor: o.po ? -2 : 0, polygonOffsetUnits: o.po ? -2 : 0 });
mat.plaster = TM(plasterTex('#ddd3bc', 5), { b: 0.015 }); mat.plasterB = TM(plasterTex('#e6dcc2', 9), { b: 0.015 }); mat.plasterC = TM(plasterTex('#cdb48c', 13), { b: 0.015 }); // 1.36.8: o.b = kabartma
mat.beam = M(0x4a3524); // 1.36.10: koyu ahşap kiriş (1.36.8'de açıklamanın içinde kalmıştı, kirişler beyaz görünüyordu)
mat.roofH = TM(tileTex(), { r: 0.82, b: 0.045 }); mat.thatchH = TM(thatchTex(), { b: 0.035 }); mat.plank = TM(plankTex(), { b: 0.03 });
mat.cobble = TM(cobbleTex(51), { po: 1, b: 0.04 }); mat.yard = TM(dirtTex(61), { po: 1, b: 0.025 }); mat.mud = TM(dirtTex(71, [96, 78, 54]), { po: 1, b: 0.025 });
mat.cobble.polygonOffsetUnits = -8; mat.cobble.polygonOffsetFactor = -3; mat.thatch = M(0x8a6a3a); mat.win = M(0x221c17); mat.fieldA = M(0xc8b04e); mat.fieldB = M(0x6f9a3a); mat.fieldC = M(0x7c5c3c); mat.fieldR = M(0x8f7a34); // 1.36.6: taş yol toprağın hep üstünde (telefonun düşük derinlik hassasiyetinde de titremez)
// Doku ölçüsü korunarak kutu / silindir (UV'ler boyuta göre)
// 1.35: yere serilen düzlem; doku her 'tile' metrede bir tekrar eder
const GPLANE = (w, d, tile) => geo(`gp${w},${d},${tile}`, () => {
  const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / tile, uv.getY(i) * d / tile);
  return g;
});
const SBOX = (w, h, d) => geo(`sb${w},${h},${d}`, () => {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * dims[f][0] / 3, uv.getY(k) * dims[f][1] / 3); }
  return g;
});
const SCYL = (r, h, n = 12) => geo(`sc${r},${h},${n}`, () => {
  const g = new THREE.CylinderGeometry(r, r * 1.04, h, n), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * TAU * r / 3, uv.getY(i) * h / 3);
  return g;
});
// Parçaları malzemeye göre tek geometride birleştirir (doku koordinatları korunur) — az çizim, telefonda hızlı
function bakeUV(list) {
  const pos = [], nor = [], uvs = [];
  for (const [g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1] of list) {
    const n = g.index ? g.toNonIndexed() : g.clone();
    n.applyMatrix4(_bm.compose(_bv.set(x, y, z), _bq.setFromEuler(_be.set(rx, ry, rz)), _bs.set(sx, sy, sz)));
    n.computeVertexNormals();
    pos.push(...n.attributes.position.array); nor.push(...n.attributes.normal.array);
    if (n.attributes.uv) uvs.push(...n.attributes.uv.array); else for (let i = 0; i < n.attributes.position.count; i++) uvs.push(0, 0);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  out.computeBoundingSphere();
  return out;
}
// 1.64.0: önbellekteki birleşik geometriyi atar (yeniden kurulan surlar ve mekânlar eskisini kullanmasın)
function gbFresh(key) { const p = 'gb' + key + '|'; for (const k of Object.keys(SGEO)) if (k.startsWith(p)) { SGEO[k].dispose(); delete SGEO[k]; } }
function GB() {
  const P = {};
  return {
    _P: P,
    add(mk, g, ...a) { (P[mk] || (P[mk] = [])).push([g, ...a]); },
    build(key, R = k => mat[k]) {
      const grp = new THREE.Group();
      for (const mk in P) { const gk = 'gb' + key + '|' + mk; const m = new THREE.Mesh(SGEO[gk] || (SGEO[gk] = bakeUV(P[mk])), R(mk)); m.castShadow = true; m.receiveShadow = true; grp.add(m); }
      return grp;
    }
  };
}
// Ortak parçalar: mazgallı kare kule, mazgal sırası, ahşap çatkılı ev
function gbMerlons(B, mk, x0, x1, y, z, dz = 0.5, step = 2.2, w = 1.1, h = 1.1, sk = null) { for (let x = x0 + w / 2; x <= x1 - w / 2 + 0.01; x += step) if (!sk || !sk(x, z)) B.add(mk, SBOX(w, h, dz), x, y + h / 2, z); }
function gbMerlonsZ(B, mk, z0, z1, y, x, dx = 0.5, step = 2.2, w = 1.1, h = 1.1, sk = null) { for (let z = z0 + w / 2; z <= z1 - w / 2 + 0.01; z += step) if (!sk || !sk(x, z)) B.add(mk, SBOX(dx, h, w), x, y + h / 2, z); }
function gbTower(B, x, z, w, d, h, roof) {
  B.add('stoneTD', SBOX(w + 0.6, 1.2, d + 0.6), x, 0.4, z);                        // taban
  B.add('stoneT', SBOX(w, h, d), x, h / 2, z);
  B.add('stoneTD', SBOX(w + 0.5, 0.45, d + 0.5), x, h + 0.2, z);                   // çıkıntılı korniş
  const hw = (w + 0.5) / 2, hd = (d + 0.5) / 2, mw = Math.min(1.1, w / 4);
  gbMerlons(B, 'stoneT', x - hw, x + hw, h + 0.42, z - hd + 0.22, 0.44, mw * 2, mw, 1.1);
  gbMerlons(B, 'stoneT', x - hw, x + hw, h + 0.42, z + hd - 0.22, 0.44, mw * 2, mw, 1.1);
  gbMerlonsZ(B, 'stoneT', z - hd + mw, z + hd - mw, h + 0.42, x - hw + 0.22, 0.44, mw * 2, mw, 1.1);
  gbMerlonsZ(B, 'stoneT', z - hd + mw, z + hd - mw, h + 0.42, x + hw - 0.22, 0.44, mw * 2, mw, 1.1);
  for (const yy of [h * 0.45, h * 0.75]) B.add('dark', BOX(0.3, 0.9, 0.06), x, yy, z - d / 2 - 0.02); // mazgal pencereleri
  if (roof) { const r = CONE(Math.max(w, d) * 0.62, Math.max(w, d) * 0.9, 4); B.add('roof', r, x, h + 1.0 + Math.max(w, d) * 0.45, z, 0, Math.PI / 4, 0); }
}
// 1.36.2: içi boş burç — sur yolu hizasında oda (fy), kapılar ('x-','x+','z-','z+'), içte tepeye çıkan tahta merdiven ve tavanda kapak
// 1.47.16: shell=false: yalnız oda içi (tahta taban, kapaklı tepe, merdiven, korkuluk); dış gövde Blender modelinden gelir
function gbHollowTower(B, x, z, w, d, h, fy, doors, lad, shell = true, dof = {}) { // 1.64.0: dof: kapının yüz ortasından kayması
  const t = 0.7, iw = w / 2 - t, id = d / 2 - t, wh = h - fy, dw = 1.8, dh = 2.5;
  if (shell) {
  B.add('stoneTD', SBOX(w + 0.6, 1.2, d + 0.6), x, 0.4, z);
  B.add('stoneT', SBOX(w, fy, d), x, fy / 2, z);
  }
  if (shell) for (const s of [-1, 1]) { // yan duvarlar (x yüzleri)
    const fx = x + s * (w / 2 - t / 2);
    if (!doors.includes(s < 0 ? 'x-' : 'x+')) B.add('stoneT', SBOX(t, wh, d), fx, fy + wh / 2, z);
    else { const o = dof[s < 0 ? 'x-' : 'x+'] || 0; for (const q of [-1, 1]) { const L = d / 2 - q * o - dw / 2; if (L > 0.02) B.add('stoneT', SBOX(t, wh, L), fx, fy + wh / 2, z + o + q * (dw / 2 + L / 2)); } B.add('stoneT', SBOX(t, wh - dh, dw), fx, fy + dh + (wh - dh) / 2, z + o); }
  }
  if (shell) for (const s of [-1, 1]) { // ön ve arka duvarlar (z yüzleri)
    const fz = z + s * (d / 2 - t / 2), W2 = w - 2 * t;
    if (!doors.includes(s < 0 ? 'z-' : 'z+')) B.add('stoneT', SBOX(W2, wh, t), x, fy + wh / 2, fz);
    else { const o = dof[s < 0 ? 'z-' : 'z+'] || 0; for (const q of [-1, 1]) { const L = W2 / 2 - q * o - dw / 2; if (L > 0.02) B.add('stoneT', SBOX(L, wh, t), x + o + q * (dw / 2 + L / 2), fy + wh / 2, fz); } B.add('stoneT', SBOX(dw, wh - dh, t), x + o, fy + dh + (wh - dh) / 2, fz); }
  }
  // 1.36.4: tepe yüzeyi h+0.43'te; merdiven boşluğu açık kalır (korniş artık üstünü örtmez), üç yanında tahta korkuluk
  const [lx, lz, ax] = lad, hx0 = clamp(lx - 0.65, -iw, iw), hx1 = clamp(lx + 0.65, -iw, iw), hz0 = clamp(lz - 0.65, -id, id), hz1 = clamp(lz + 0.65, -id, id), ry = h + 0.175, top = h + 0.43;
  const slab = (x0, x1, z0, z1) => { if (x1 - x0 > 0.05 && z1 - z0 > 0.05) B.add('stoneTD', SBOX(x1 - x0, 0.5, z1 - z0), x + (x0 + x1) / 2, ry, z + (z0 + z1) / 2); };
  slab(-iw, hx0, -id, id); slab(hx1, iw, -id, id); slab(hx0, hx1, -id, hz0); slab(hx0, hx1, hz1, id);
  B.add('plank', BOX(w - 2 * t, 0.06, d - 2 * t), x, fy + 0.03, z); // oda tabanı tahta
  for (const [a0, a1, b0, b1] of [[hx0, hx1, hz0, hz0], [hx0, hx1, hz1, hz1], [hx0, hx0, hz0, hz1], [hx1, hx1, hz0, hz1]]) // boşluğun tahta çerçevesi
    B.add('beam', BOX(Math.max(0.16, a1 - a0 + 0.16), 0.1, Math.max(0.16, b1 - b0 + 0.16)), x + (a0 + a1) / 2, top + 0.05, z + (b0 + b1) / 2);
  const nx = ax === 'x' ? -Math.sign(lx) : 0, nz = ax === 'z' ? -Math.sign(lz) : 0; // merdivenden odanın ortasına doğru: çıkış yanı
  const rail = (a0, a1, b0, b1) => { B.add('beam', BOX(Math.max(0.08, a1 - a0 + 0.08), 0.07, Math.max(0.08, b1 - b0 + 0.08)), x + (a0 + a1) / 2, top + 0.95, z + (b0 + b1) / 2); B.add('beam', BOX(Math.max(0.06, a1 - a0 + 0.06), 0.05, Math.max(0.06, b1 - b0 + 0.06)), x + (a0 + a1) / 2, top + 0.5, z + (b0 + b1) / 2); };
  if (nx >= 0) rail(hx0, hx0, hz0, hz1); if (nx <= 0) rail(hx1, hx1, hz0, hz1); if (nz >= 0) rail(hx0, hx1, hz0, hz0); if (nz <= 0) rail(hx0, hx1, hz1, hz1);
  for (const [px, pz] of [[hx0, hz0], [hx1, hz0], [hx0, hz1], [hx1, hz1]]) B.add('beam', BOX(0.11, 1.0, 0.11), x + px, top + 0.5, z + pz);
  const L = top + 0.95 - fy; // tahta merdiven (ucu boşluktan taşar, tutunulur)
  for (const q of [-0.32, 0.32]) B.add('beam', BOX(0.09, L, 0.09), x + lx + (ax === 'z' ? q : 0), fy + L / 2, z + lz + (ax === 'x' ? q : 0));
  for (let yy = fy + 0.3; yy < top + 0.1; yy += 0.36) B.add('beam', BOX(ax === 'z' ? 0.64 : 0.06, 0.06, ax === 'x' ? 0.64 : 0.06), x + lx, yy, z + lz);
  if (!shell) return;
  { const ow = w + 0.5, od = d + 0.5, iw2 = w - 2 * t, id2 = d - 2 * t, bz = (od - id2) / 2, bx = (ow - iw2) / 2; // korniş halkası (içi açık)
    for (const q of [-1, 1]) { B.add('stoneTD', SBOX(ow, 0.45, bz), x, h + 0.2, z + q * (id2 / 2 + bz / 2)); B.add('stoneTD', SBOX(bx, 0.45, id2), x + q * (iw2 / 2 + bx / 2), h + 0.2, z); } }
  const hw = (w + 0.5) / 2, hd = (d + 0.5) / 2, mw = Math.min(1.1, w / 4);
  gbMerlons(B, 'stoneT', x - hw, x + hw, h + 0.42, z - hd + 0.22, 0.44, mw * 2, mw, 1.1);
  gbMerlons(B, 'stoneT', x - hw, x + hw, h + 0.42, z + hd - 0.22, 0.44, mw * 2, mw, 1.1);
  gbMerlonsZ(B, 'stoneT', z - hd + mw, z + hd - mw, h + 0.42, x - hw + 0.22, 0.44, mw * 2, mw, 1.1);
  gbMerlonsZ(B, 'stoneT', z - hd + mw, z + hd - mw, h + 0.42, x + hw - 0.22, 0.44, mw * 2, mw, 1.1);
  if (!doors.includes('z-')) for (const yy of [fy * 0.5, fy + wh * 0.55]) B.add('dark', BOX(0.3, 0.9, 0.06), x, yy, z - d / 2 - 0.02);
}
// Üçgen prizma (beşik çatı): sırt z boyunca, tepe yukarıda; taban genişliği 1.732, boy 1.5
const PRISM = () => geo('prism', () => { const g = new THREE.CylinderGeometry(1, 1, 1, 3, 1); g.rotateX(-Math.PI / 2); return g; });
// 1.34: ayrıntılı ev. o: { two: iki kat, ch: baca, st: taş alt kat, roof: çatı malzemesi }
function gbHouse(B, x, z, w, d, h, ry = 0, o = {}) {
  const c = Math.cos(ry), sn = Math.sin(ry), P = (lx, lz) => [x + lx * c + lz * sn, z - lx * sn + lz * c];
  const add = (mk, g, lx, y, lz, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) => { const [px, pz] = P(lx, lz); B.add(mk, g, px, y, pz, rx, ry, rz, sx, sy, sz); };
  const two = o.two, h1 = two ? h * 0.52 : h, h2 = h - h1, ov = two ? Math.min(0.35, w * 0.08) : 0, rf = o.roof || 'roof';
  const fine = h > 2.4; // haritada küçük evlerde ince ayrıntı yok
  const pc = o.pc || ['plaster', 'plasterB', 'plasterC'][Math.abs(Math.round(x * 3.1 + z * 1.7)) % 3]; // 1.35: sıva rengi evden eve değişir
  add('stoneTD', SBOX(w + 0.12, 0.45, d + 0.12), 0, 0.17, 0);
  add(o.st ? 'stoneT' : pc, SBOX(w, h1, d), 0, h1 / 2, 0);
  if (two) add(pc, SBOX(w + ov * 2, h2, d + ov * 2), 0, h1 + h2 / 2, 0);
  const W2 = w + ov * 2, D2 = d + ov * 2;
  // çatkı: köşe dikmeleri, kat kirişleri
  const beams = (ww, dd, y0, hh) => {
    for (const lx of [-ww / 2, ww / 2]) for (const lz of [-dd / 2, dd / 2]) add('beam', BOX(0.16, hh, 0.16), lx, y0 + hh / 2, lz);
    for (const lz of [-dd / 2 - 0.03, dd / 2 + 0.03]) { add('beam', BOX(ww, 0.14, 0.07), 0, y0 + hh - 0.07, lz); if (fine) add('beam', BOX(0.12, hh, 0.07), 0, y0 + hh / 2, lz); }
    for (const lx of [-ww / 2 - 0.03, ww / 2 + 0.03]) add('beam', BOX(0.07, 0.14, dd), lx, y0 + hh - 0.07, 0);
    if (fine) for (const sg of [-1, 1]) for (const lz of [-dd / 2 - 0.04, dd / 2 + 0.04]) { // çapraz payanda
      const L = Math.hypot(ww / 2, hh) * 0.92, an = Math.atan2(ww / 2, hh);
      add('beam', BOX(0.1, L, 0.06), sg * ww / 4, y0 + hh / 2, lz, 0, sg * an);
    }
  };
  if (!o.st) beams(w, d, 0, h1);
  if (two) beams(W2, D2, h1, h2);
  // pencereler (uzun yüzlerde) ve kepenkler
  if (fine) {
    const nW = Math.max(1, Math.floor(d / 1.7));
    for (let i = 0; i < nW; i++) {
      const lz = -d / 2 + (i + 0.5) * d / nW;
      for (const sg of [-1, 1]) {
        for (const [yy, ww] of two ? [[h1 * 0.6, w], [h1 + h2 * 0.5, W2]] : [[h1 * 0.6, w]]) {
          add('win', BOX(0.06, 0.6, 0.5), sg * (ww / 2 + 0.02), yy, lz);
          add('beam', BOX(0.1, 0.1, 0.72), sg * (ww / 2 + 0.05), yy - 0.34, lz); // denizlik
          add('beam', BOX(0.08, 0.08, 0.6), sg * (ww / 2 + 0.05), yy + 0.33, lz); // üst kasa
          add('beam', BOX(0.05, 0.6, 0.05), sg * (ww / 2 + 0.05), yy, lz); add('beam', BOX(0.05, 0.05, 0.5), sg * (ww / 2 + 0.05), yy + 0.05, lz); // kayıtlar
          add('plank', BOX(0.05, 0.62, 0.26), sg * (ww / 2 + 0.06), yy, lz - 0.4);
          add('plank', BOX(0.05, 0.62, 0.26), sg * (ww / 2 + 0.06), yy, lz + 0.4);
        }
      }
    }
    // kapı (ön alın yüzünde), üstünde küçük saçak
    add('plank', BOX(0.95, 1.7, 0.08), 0, 0.85 + 0.3, -d / 2 - 0.04);
    for (const yy of [0.6, 1.6]) add('metal', BOX(0.8, 0.06, 0.03), 0, yy, -d / 2 - 0.09); // menteşe demirleri
    for (const sx of [-0.55, 0.55]) add('beam', BOX(0.12, 1.85, 0.1), sx, 1.1, -d / 2 - 0.06); // kapı kasası
    add('beam', BOX(1.25, 0.14, 0.12), 0, 2.05, -d / 2 - 0.06);
    add('stoneTD', SBOX(1.3, 0.22, 0.6), 0, 0.11, -d / 2 - 0.32); // eşik taşı
    add('beam', BOX(1.5, 0.08, 0.7), 0, 2.45, -d / 2 - 0.35, -0.35); // kapı saçağı
    for (const sx of [-0.65, 0.65]) add('beam', BOX(0.06, 0.55, 0.06), sx, 2.2, -d / 2 - 0.22, 0.6);
    if (two) add('win', BOX(0.5, 0.55, 0.06), 0, h1 + h2 * 0.5, -D2 / 2 - 0.02);
  } else add('beam', BOX(Math.min(0.9, w * 0.3), Math.min(1.6, h1 * 0.8), 0.08), 0, Math.min(0.8, h1 * 0.4), -d / 2 - 0.05);
  // çatı + mahya
  // 1.36.5: çatı ~30° eğimli (eskiden ~45°), geniş saçaklı; saçak ve mahya tahtaları
  const rw = W2 + (fine ? 0.9 : 0.5), rl = D2 + (fine ? 0.7 : 0.5), rise = Math.min(rw * 0.29, 2.4), rh = rise / 1.5;
  add(rf, PRISM(), 0, h + 0.5 * rh, 0, 0, 0, rw / 1.732, rh, rl);
  if (fine) {
    add('beam', BOX(0.16, 0.16, rl + 0.1), 0, h + rise, 0); // mahya
    for (const sg of [-1, 1]) add('beam', BOX(0.12, 0.14, rl), sg * (rw / 2 - 0.05), h + 0.03, 0); // saçak tahtası
    for (const lz of [-rl / 2, rl / 2]) for (const sg of [-1, 1]) { // alın tahtaları (çatı kenarı)
      const L = Math.hypot(rw / 2, rise), an = Math.atan2(rise, rw / 2);
      add('beam', BOX(L, 0.16, 0.08), sg * rw / 4, h + rise / 2, lz, 0, -sg * an);
    }
  }
  if (o.ch) { add('stoneT', SBOX(0.6, rise + 0.9, 0.6), W2 * 0.22, h + (rise + 0.9) / 2, D2 * 0.28); if (fine) add('stoneTD', SBOX(0.78, 0.16, 0.78), W2 * 0.22, h + rise + 0.95, D2 * 0.28); }
}
// Avlu eşyaları: fıçı, sandık, saman balyası, araba, çit
function gbBarrel(B, x, z, n = 3) { for (let i = 0; i < n; i++) { const a = i * 2.1; B.add('wood', CYL(0.32, 0.36, 0.85, 8), x + Math.cos(a) * 0.5 * (i > 0), 0.43, z + Math.sin(a) * 0.5 * (i > 0)); B.add('metal', CYL(0.34, 0.34, 0.06, 8), x + Math.cos(a) * 0.5 * (i > 0), 0.62, z + Math.sin(a) * 0.5 * (i > 0)); } }
function gbCrates(B, x, z) { B.add('wood', BOX(0.8, 0.8, 0.8), x, 0.4, z, 0, 0.3, 0); B.add('wood', BOX(0.7, 0.7, 0.7), x + 0.9, 0.35, z + 0.2, 0, -0.2, 0); B.add('wood', BOX(0.6, 0.6, 0.6), x + 0.3, 1.1, z + 0.1, 0, 0.6, 0); }
function gbHay(B, x, z, n = 3) { for (let i = 0; i < n; i++) B.add('thatch', CYL(0.5, 0.5, 1.1, 10), x + i * 1.15, 0.5, z, 0, 0, Math.PI / 2); }
function gbCart(B, x, z, ry = 0) {
  const c = Math.cos(ry), sn = Math.sin(ry), P = (lx, lz) => [x + lx * c + lz * sn, z - lx * sn + lz * c];
  let [px, pz] = P(0, 0); B.add('wood', BOX(1.4, 0.5, 2.2), px, 0.9, pz, 0, ry, 0);
  for (const sg of [-1, 1]) { [px, pz] = P(sg * 0.8, 0.2); B.add('dark', CYL(0.55, 0.55, 0.12, 12), px, 0.55, pz, 0, ry, Math.PI / 2); }
  for (const sg of [-1, 1]) { [px, pz] = P(sg * 0.4, -1.9); B.add('beam', BOX(0.1, 0.1, 1.8), px, 0.75, pz, 0.15, ry, 0); }
  [px, pz] = P(0, 0.3); B.add('thatch', BOX(1.2, 0.4, 1.6), px, 1.35, pz, 0, ry, 0);
}
function gbFence(B, x0, z0, x1, z1) {
  const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.round(L / 1.6)), ry = Math.atan2(x1 - x0, z1 - z0);
  for (let i = 0; i <= n; i++) B.add('beam', BOX(0.12, 0.9, 0.12), x0 + (x1 - x0) * i / n, 0.45, z0 + (z1 - z0) * i / n);
  for (const y of [0.4, 0.75]) B.add('beam', BOX(0.06, 0.08, L), (x0 + x1) / 2, y, (z0 + z1) / 2, 0, ry, 0);
}
function gbStable(B, x, z, w, d, rk = 'roof') {
  B.add('stoneT', SBOX(w, 2.6, 0.4), x, 1.3, z + d / 2 - 0.2);
  for (const sx of [-w / 2, w / 2]) B.add('stoneT', SBOX(0.4, 2.6, d), x + sx, 1.3, z);
  for (let i = 0; i <= 3; i++) B.add('beam', BOX(0.2, 2.6, 0.2), x - w / 2 + i * w / 3, 1.3, z - d / 2 + 0.1);
  B.add('beam', BOX(w, 0.2, 0.2), x, 2.6, z - d / 2 + 0.1);
  for (let i = 1; i < 3; i++) B.add('beam', BOX(0.1, 1.2, d * 0.8), x - w / 2 + i * w / 3, 0.6, z + 0.2); // bölmeler
  B.add('wood', BOX(w * 0.85, 0.35, 0.4), x, 0.4, z + d / 2 - 0.6); // yemlik
  B.add('thatch', BOX(w * 0.8, 0.15, d * 0.7), x, 0.08, z + 0.3);
  const rh = d * 0.45 / 1.5;
  B.add(rk, PRISM(), x, 2.6 + 0.5 * rh, z, 0, Math.PI / 2, 0, (d + 0.6) / 1.732, rh, w + 0.6);
}
