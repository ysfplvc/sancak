// ---------- 1.73.0: DOĞA VE ŞEHİR DIŞI ----------
// Yeni ağaçlar (assets/Prop_Agaclar.glb, blender/agaclar.py), doğal zemin rengi, surların dışındaki köy evleri, tarlalar, çitler ve yollar.
// Renkler dokuda değil köşelerde: aynı türden her şey bölge bölge tek ağda birleşir (az çizim çağrısı). Şehir dışı yalnız görüntüdür, oraya gidilmez.
// Malzeme türleri: r yaprak, p çam, c çatı, f ekin, n mevsimden etkilenmeyen
const DOGA_M = {};
function dogaMat(k) {
  if (!DOGA_M[k]) { DOGA_M[k] = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 }); if (k !== 'n') seasonMat(DOGA_M[k], k); }
  return DOGA_M[k];
}
const DOGA_P = {};
function agacParts(key) { // modelin üçgenleri: [{ k: malzeme türü, P: konumlar, C: renkler }]
  if (DOGA_P[key]) return DOGA_P[key];
  const src = MODELS[key]; if (!src) return null;
  const out = [];
  src.updateMatrixWorld(true);
  const inv = src.matrixWorld.clone().invert();
  src.traverse(o => {
    if (!o.isMesh || !o.geometry.attributes.color) return;
    const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(inv.clone().multiply(o.matrixWorld)), a = g.attributes.position, c = g.attributes.color, n = a.count, P = new Float32Array(n * 3), C = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { P[i * 3] = a.getX(i); P[i * 3 + 1] = a.getY(i); P[i * 3 + 2] = a.getZ(i); C[i * 3] = c.getX(i); C[i * 3 + 1] = c.getY(i); C[i * 3 + 2] = c.getZ(i); }
    out.push({ k: /Bark/.test(o.material.name) ? 'n' : /Cam/.test(key) ? 'p' : 'r', P, C });
  });
  return (DOGA_P[key] = out.length ? out : null);
}
const _dgC = new THREE.Color(), dgRenk = h => { _dgC.setHex(h); return [_dgC.r, _dgC.g, _dgC.b]; };
// Toplayıcı: at(x,z) bölgeyi seçer; tri/quad/box/agac ekler; build ağları kurar
function DOGA(cell, shadow = true) {
  const M = new Map(); let ck = '0,0', ox = 0, oz = 0, c = 1, s = 0;
  const bag = k => { const q = ck + '|' + k; let b = M.get(q); if (!b) M.set(q, b = { k, p: [], c: [] }); return b; };
  const D = {
    at(x, z, ry = 0) { ck = Math.floor(x / cell) + ',' + Math.floor(z / cell); ox = x; oz = z; c = Math.cos(ry); s = Math.sin(ry); return D; },
    tri(k, a, b, d, col, m = 1) { const B = bag(k); for (const v of [a, b, d]) { B.p.push(ox + v[0] * c + v[2] * s, v[1], oz - v[0] * s + v[2] * c); B.c.push(col[0] * m, col[1] * m, col[2] * m); } },
    quad(k, a, b, d, e, col, m) { D.tri(k, a, b, d, col, m); D.tri(k, a, d, e, col, m); },
    box(k, x, y, z, w, h, l, col, bot = 0, m = 1) { // x,z orta; y taban
      const x0 = x - w / 2, x1 = x + w / 2, z0 = z - l / 2, z1 = z + l / 2, y1 = y + h;
      D.quad(k, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], col, m);
      D.quad(k, [x0, y, z1], [x1, y, z1], [x1, y1, z1], [x0, y1, z1], col, m); D.quad(k, [x1, y, z0], [x0, y, z0], [x0, y1, z0], [x1, y1, z0], col, m);
      D.quad(k, [x1, y, z1], [x1, y, z0], [x1, y1, z0], [x1, y1, z1], col, m); D.quad(k, [x0, y, z0], [x0, y, z1], [x0, y1, z1], [x0, y1, z0], col, m);
      if (bot) D.quad(k, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], col, m);
    },
    agac(key, x, z, ry, sc, t = 1) { // t: bu ağacın renk payı
      const A = agacParts(key); if (!A) return false; D.at(x, z, ry);
      for (const { k, P, C } of A) { const B = bag(k), w = k === 'n' ? 1 : t; for (let i = 0; i < P.length; i += 3) { const a = P[i] * sc, d = P[i + 2] * sc; B.p.push(x + a * c + d * s, P[i + 1] * sc, z - a * s + d * c); B.c.push(C[i] * (2 * w - 1 > 1 ? 2 * w - 1 : w), C[i + 1] * w, C[i + 2] * w); } }
      return true;
    },
    build() {
      const g = new THREE.Group();
      for (const { k, p, c } of M.values()) {
        const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); G.computeVertexNormals(); G.computeBoundingSphere();
        const m = new THREE.Mesh(G, dogaMat(k)); m.castShadow = shadow; m.receiveShadow = true; g.add(m);
      }
      return g;
    }
  };
  return D;
}
const dgHash = (x, z) => { const v = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return v - Math.floor(v); };
// Avludaki ağaçlar (eşya listesindeki ta: yapraklı, tc: çam); dar yerde ince uzun türler seçilir
function sgAgaclar(list, city) {
  const D = DOGA(90), O = SG_OBS[city ? 't' : 'c'];
  for (const [x, z, ty] of list) {
    const h = dgHash(x, z), h2 = dgHash(z, x); let d = 9;
    for (const o of O) if (o[4] !== 'yd') d = Math.min(d, Math.hypot(Math.max(0, Math.abs(x - o[0]) - o[2]), Math.max(0, Math.abs(z - o[1]) - o[3])));
    const key = ty === 'tc' ? 'Agac_Cam' : d < 3.2 ? 'Agac_Kayin' : h < 0.34 ? 'Agac_Mese' : h < 0.6 ? 'Agac_Mese2' : h < 0.8 ? 'Agac_Kayin' : 'Agac_Meyve';
    D.agac(key, x, z, h2 * TAU, (ty === 'tc' ? 0.82 : d < 3.2 ? 0.82 : 0.92) + h2 * 0.25, 0.92 + h * 0.16);
  }
  return D.build();
}
// ---------- Zemin rengi: soluk zeytin yeşili, kuru ot ve seyrek toprak lekeleri ----------
const DG_Z = [0x666f4a, 0x56603c, 0x94875d, 0x7c6a4e, 0x747b54].map(h => new THREE.Color(h)), _dgZ = new THREE.Color();
function dogaZemin(x, z, ic) {
  const c = _dgZ.copy(DG_Z[0]), a = sgNoise(x * 0.055 + 7, z * 0.055), b = sgNoise(x * 0.021 + 50, z * 0.021 + 9), d = sgNoise(x * 0.13, z * 0.13 + 33), e = sgNoise(x * 0.4 + 3, z * 0.4);
  c.lerp(DG_Z[1], clamp((a - 0.35) * 1.5, 0, 0.8)); c.lerp(DG_Z[4], clamp((0.45 - a) * 1.6, 0, 0.7));
  c.lerp(DG_Z[2], clamp((b * 0.65 + d * 0.35 - 0.5) * 2.4, 0, 0.72));
  c.lerp(DG_Z[3], clamp((d * 0.6 + e * 0.4 - 0.7) * 3.2, 0, 0.6));
  if (ic) c.lerp(DG_Z[3], 0.12 + 0.5 * clamp((sgNoise(x * 0.09 + 80, z * 0.09) * 0.6 + e * 0.4 - 0.38) * 2, 0, 1)); // avlu: çok yürünen, yer yer çıplak toprak
  return c.multiplyScalar(0.93 + e * 0.14);
}
// Yakından bakınca düz renk görünmesin: dünya konumuna göre ince ot dokusu (yalnız kuşatma ve gezintide; meydan savaşı eskisi gibi)
const DOGA_U = { det: { value: 0 }, tex: { value: null } };
function dogaTerrMat(m) {
  if (!DOGA_U.tex.value) {
    DOGA_U.tex.value = canvasTex(256, (g, rnd, S) => {
      g.fillStyle = '#808080'; g.fillRect(0, 0, S, S);
      const w = (x, y, f) => { for (const a of [0, S, -S]) for (const b of [0, S, -S]) if (x + a > -40 && x + a < S + 40 && y + b > -40 && y + b < S + 40) f(x + a, y + b); };
      for (let i = 0; i < 90; i++) { const r = 8 + rnd() * 26, k = rnd() < 0.5, al = 0.05 + rnd() * 0.07, q = 0.4 + rnd() * 0.6; w(rnd() * S, rnd() * S, (x, y) => { g.fillStyle = `rgba(${k ? '0,0,0' : '255,255,255'},${al})`; g.beginPath(); g.ellipse(x, y, r, r * q, r, 0, 7); g.fill(); }); }
      for (let i = 0; i < 5200; i++) { const v = 70 + rnd() * 130 | 0, a = (rnd() - 0.5) * 1.1, L = 3 + rnd() * 6, al = 0.3 + rnd() * 0.4; w(rnd() * S, rnd() * S, (x, y) => { g.strokeStyle = `rgba(${v},${v},${v},${al})`; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(a) * L, y - Math.cos(a) * L); g.stroke(); }); }
    }, 1, 1, 77);
    DOGA_U.tex.value.colorSpace = THREE.NoColorSpace; DOGA_U.tex.value.needsUpdate = true;
  }
  const f = m.onBeforeCompile;
  m.onBeforeCompile = sh => {
    f(sh); sh.uniforms.uDet = DOGA_U.det; sh.uniforms.uGr = DOGA_U.tex;
    sh.vertexShader = 'varying vec2 vDgP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvDgP = (modelMatrix * vec4(transformed, 1.0)).xz;');
    sh.fragmentShader = 'varying vec2 vDgP;\nuniform float uDet;\nuniform sampler2D uGr;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nif (uDet > 0.0) { float dg = texture2D(uGr, vDgP * 0.21).r * 0.55 + texture2D(uGr, vDgP.yx * 0.047).r * 0.45; diffuseColor.rgb *= 1.0 + (dg - 0.5) * 1.5 * uDet; }');
  };
  m.customProgramCacheKey = () => 'season_g_doga';
}
// Arazi 520 m'de biter; kuşatmada çevresine ufka kadar düz bir halka eklenir
const DG_DAG = 1.6; // kuşatmada ufuk dağları bu oranda uzaklaşır
let dogaHalka = null;
function dogaHalkaKur() {
  const S = 1100, N = 78, st = S / N, pos = [], col = [], ix = [], id = new Map();
  const v = (i, j) => { const k = j * (N + 1) + i; if (!id.has(k)) { const x = -S / 2 + i * st, z = -S / 2 + j * st, c = dogaZemin(x, z); id.set(k, pos.length / 3); pos.push(x, 0, z); col.push(c.r, c.g, c.b); } return id.get(k); };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = -S / 2 + (i + 0.5) * st, z = -S / 2 + (j + 0.5) * st; if (Math.max(Math.abs(x), Math.abs(z)) < 252 - st / 2) continue; const a = v(i, j), b = v(i + 1, j), c = v(i + 1, j + 1), d = v(i, j + 1); ix.push(a, d, b, b, d, c); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); G.setIndex(ix); G.computeVertexNormals();
  dogaHalka = new THREE.Mesh(G, terrainMesh.material); dogaHalka.position.y = -0.25; dogaHalka.visible = false; battleEnvGroup.add(dogaHalka);
}
// ---------- Yollar: kenarları çimene karışan toprak şerit ----------
function dogaYol(P, w, fade0, fade1) { // P: [[x,z],...] eğri noktaları
  const cv = new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(p[0], 0, p[1]))), n = Math.max(4, Math.ceil(cv.getLength() / 5)), pos = [], uv = [], col = [], ix = [], pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = cv.getPointAt(t), d = cv.getTangentAt(t), W = w / 2 * (0.85 + 0.3 * sgNoise(i * 0.7, w * 9)), a = Math.min(1, fade0 ? t * n / 5 : 1, fade1 ? (1 - t) * n / 5 : 1); pts.push([p.x, p.z]);
    [[-1.35, 0], [-0.75, 1], [0.75, 1], [1.35, 0]].forEach(([q, al]) => { const x = p.x + d.z * W * q, z = p.z - d.x * W * q; pos.push(x, 0, z); uv.push(x / 8, -z / 8); col.push(1, 1, 1, al * a * 0.9); });
    if (i) for (let k = 0; k < 3; k++) { const b = i * 4 + k, e = b - 4; ix.push(e, b, e + 1, e + 1, b, b + 1); }
  }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); G.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); G.setIndex(ix);
  if (!mat.dgYol) { mat.dgYol = mat.mud.clone(); Object.assign(mat.dgYol, { vertexColors: true, transparent: true, depthWrite: false }); mat.dgYol.color.setHex(0xd8c9ae); seasonMat(mat.dgYol, 'y'); }
  const m = new THREE.Mesh(G, mat.dgYol); m.position.y = 0.04; m.receiveShadow = true; m.renderOrder = -4;
  return [m, pts];
}
// ---------- Surların dışı: köy evleri, tarlalar, çitler, saman, ağaç kümeleri ----------
const DG_R = { sv: [0xd9ccb0, 0xcdb891, 0xe0d6bf, 0x9a9283].map(dgRenk), ct: [0x9c4a34, 0x8a5a3a, 0x7a4630, 0x9a7b46].map(dgRenk), ah: dgRenk(0x5b412b), ko: dgRenk(0x2b231c), ts: dgRenk(0x8d877a), ci: dgRenk(0x7b6245), sm: dgRenk(0xc7a552), bg: dgRenk(0xc9ab52), ys: dgRenk(0x7f9440), tp: dgRenk(0x6f5439) };
function dgEv(D, r, x, z, ry, w, l, h) { // sırt z yönünde beşik çatılı ev
  D.at(x, z, ry); const sv = DG_R.sv[r() * 4 | 0], ct = DG_R.ct[r() * 4 | 0], e = 0.45, rs = w * 0.42, A = DG_R.ah, X = w / 2, Z = l / 2;
  D.box('n', 0, 0, 0, w + 0.2, 0.5, l + 0.2, DG_R.ts); D.box('n', 0, 0.5, 0, w, h - 0.5, l, sv);
  for (const q of [-1, 1]) {
    const a = [-X, h, q * Z], b = [X, h, q * Z], t = [0, h + rs, q * Z]; q > 0 ? D.tri('n', a, b, t, sv, 0.93) : D.tri('n', b, a, t, sv, 0.93);
    for (const u of [-1, 1]) D.box('n', u * X, 0, q * Z, 0.24, h, 0.24, A); D.box('n', 0, h - 0.12, q * (Z + 0.03), w, 0.22, 0.14, A);
    const E = [q * (X + e), h - e * 0.84, 0], y1 = h + rs + 0.16, y0 = E[1] + 0.16, zz = Z + e; // çatı yüzü (kalınlıklı)
    const p = [[q * (X + e), y0, zz], [q * (X + e), y0, -zz], [0, y1, -zz], [0, y1, zz]]; q > 0 ? D.quad('c', ...p, ct) : D.quad('c', p[3], p[2], p[1], p[0], ct, 0.94);
    const k = p.map(v => [v[0], v[1] - 0.2, v[2]]); q > 0 ? D.quad('n', k[3], k[2], k[1], k[0], A) : D.quad('n', ...k, A);
    q > 0 ? D.quad('n', k[0], k[1], p[1], p[0], A) : D.quad('n', p[0], p[1], k[1], k[0], A); q > 0 ? (D.quad('n', k[3], k[0], p[0], p[3], A), D.quad('n', k[1], k[2], p[2], p[1], A)) : (D.quad('n', k[0], k[3], p[3], p[0], A), D.quad('n', k[2], k[1], p[1], p[2], A));
    for (let i = 0, n = Math.max(1, Math.round(l / 3.4)); i < n; i++) D.box('n', q * (X + 0.02), h * 0.45, (i + 0.5) * l / n - Z, 0.1, 0.85, 0.7, DG_R.ko);
  }
  D.box('n', 0, 0, -Z - 0.03, 1.1, 2.0, 0.1, A); D.box('n', w * 0.24, h, l * 0.24, 0.7, rs + 0.7, 0.7, DG_R.ts);
}
function dgTarla(D, r, x, z, ry, w, l, ty) { // sıra sıra ekin; ty 0 buğday, 1 yeşil, 2 sürülmüş
  D.at(x, z, ry); const n = Math.round(w / 1.7), H = [0.62, 0.36, 0.13][ty], C = [DG_R.bg, DG_R.ys, DG_R.tp][ty];
  D.quad('n', [-w / 2 - 0.6, 0.07, l / 2 + 0.6], [w / 2 + 0.6, 0.07, l / 2 + 0.6], [w / 2 + 0.6, 0.07, -l / 2 - 0.6], [-w / 2 - 0.6, 0.07, -l / 2 - 0.6], DG_R.tp, 0.95);
  for (let i = 0; i < n; i++) { const u = r(), L = l * (0.96 + u * 0.04); D.box(ty === 2 ? 'n' : 'f', -w / 2 + (i + 0.5) * w / n, 0.05, 0, w / n * (ty ? 0.62 : 0.86), H * (0.85 + u * 0.3), L, C, 0, 0.84 + r() * 0.3); }
}
function dgCit(D, x, z, ry, w, l) {
  D.at(x, z, ry); const C = DG_R.ci;
  for (const [ax, L, q] of [['x', w, -l / 2], ['x', w, l / 2], ['z', l, -w / 2], ['z', l, w / 2]]) {
    const n = Math.max(2, Math.round(L / 3.2)); for (let i = 0; i <= n; i++) { const t = (i / n - 0.5) * L; ax === 'x' ? D.box('n', t, 0, q, 0.16, 1.15, 0.16, C) : D.box('n', q, 0, t, 0.16, 1.15, 0.16, C); }
    for (const y of [0.45, 0.88]) ax === 'x' ? D.box('n', 0, y, q, L, 0.12, 0.08, C, 1) : D.box('n', q, y, 0, 0.08, 0.12, L, C, 1);
  }
}
function dgYigin(D, x, z, R, H) { // saman yığını
  D.at(x, z, x); const n = 8, p = (i, q, y) => [Math.cos(i / n * TAU) * q, y, -Math.sin(i / n * TAU) * q];
  for (let i = 0; i < n; i++) { D.quad('n', p(i, R, 0), p(i + 1, R, 0), p(i + 1, R * 0.82, H * 0.6), p(i, R * 0.82, H * 0.6), DG_R.sm, 0.85 + (i % 2) * 0.12); D.tri('n', p(i, R * 0.82, H * 0.6), p(i + 1, R * 0.82, H * 0.6), [0, H, 0], DG_R.sm, 1 + (i % 2) * 0.08); }
}
function dgDegirmen(D, x, z, ry) {
  D.at(x, z, ry); const n = 8, p = (i, q, y) => [Math.cos(i / n * TAU) * q, y, -Math.sin(i / n * TAU) * q], T = (r0, r1, y0, y1, k, col) => { for (let i = 0; i < n; i++) D.quad(k, p(i, r0, y0), p(i + 1, r0, y0), p(i + 1, r1, y1), p(i, r1, y1), col, 0.9 + (i % 2) * 0.12); };
  T(3.2, 2.9, 0, 1.6, 'n', DG_R.ts); T(2.8, 1.9, 1.6, 9, 'n', DG_R.sv[0]); T(2.3, 0.02, 9, 11.6, 'c', DG_R.ct[1]); D.box('n', 0, 0, 3.0, 1.2, 2.1, 0.4, DG_R.ah); D.box('n', 0, 8.3, 2.3, 0.35, 0.35, 1.8, DG_R.ah);
  for (let k = 0; k < 4; k++) { // kanatlar
    const a = k * TAU / 4 + 0.4, ca = Math.cos(a), sa = Math.sin(a), q = (u, v, f) => [ca * u - sa * v, 8.5 + sa * u + ca * v, f];
    for (const f of [3.22, 3.1]) { const A = [q(0.3, -0.1, f), q(6.4, -0.1, f), q(6.4, 0.1, f), q(0.3, 0.1, f)], B = [q(1.4, 0.1, f), q(6.2, 0.1, f), q(6.2, 1.25, f), q(1.4, 1.25, f)]; if (f > 3.2) { D.quad('n', ...A, DG_R.ah); D.quad('n', ...B, DG_R.sv[2]); } else { D.quad('n', ...A.reverse(), DG_R.ah); D.quad('n', ...B.reverse(), DG_R.sv[2]); } }
  }
}
const DG_C = {}; // surlar değişmedikçe yeniden kurulmaz (düzenleyicide her değişiklikte sur takımı baştan kuruluyor)
function sgDisCevre(city) {
  const ck = city ? 't' : 'c', key = JSON.stringify(SG.poly); if (DG_C[ck] && DG_C[ck].key === key) return DG_C[ck].g;
  if (DG_C[ck]) DG_C[ck].g.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
  const r = rng(city ? 8111 : 8112), g = new THREE.Group(), D = DOGA(210, false), occ = [], az = isTouch ? 0.55 : 1;
  const wd = (x, z) => { let m = 1e9; for (const s of SG.segs) { const rx = x - s.a[0], rz = z - s.a[1], t = clamp(rx * s.d[0] + rz * s.d[1], 0, s.L); m = Math.min(m, Math.hypot(rx - s.d[0] * t, rz - s.d[1] * t)); } return sgPolyIn(x, z) ? -m : m; };
  const meydan = (x, z, p) => z < 12 + p && z > -128 - p && Math.abs(x) < SG.CW + 26 + p; // surun önü: savaş alanı boş kalır
  const dag = []; { const a = battleHills.instanceMatrix.array; for (let i = 0; i < battleHills.count; i++) { const b = i * 16; dag.push([a[b + 12] * DG_DAG, a[b + 14] * DG_DAG, Math.hypot(a[b], a[b + 2]) * DG_DAG * 0.92]); } } // ufuk dağlarının etekleri
  const bos = (x, z, q, w = 14) => !dag.some(o => Math.hypot(o[0] - x, o[1] - z) < o[2] + q) && Math.max(Math.abs(x), Math.abs(z)) < 390 && wd(x, z) > q + w && !meydan(x, z, q) && !occ.some(o => Math.hypot(o[0] - x, o[1] - z) < o[2] + q);
  // yollar: kapıdan ovaya, iki yana köylere
  const BX = Math.max(...SG.poly.map(p => Math.abs(p[0]))), BZ = Math.max(...SG.poly.map(p => p[1])), X = BX + 62, yol = [
    [7, [[0, -58], [0, -92], [5, -135], [-6, -190], [14, -260], [4, -390]], 0], [4.6, [[4, -140], [-60, -146], [-X + 10, -112], [-X - 6, -20], [-X, BZ * 0.5], [-X - 14, BZ + 10], [-X - 60, BZ + 110]], 1],
    [4.6, [[5, -140], [70, -150], [X - 6, -118], [X + 8, -24], [X, BZ * 0.55], [X + 18, BZ + 20], [X + 70, BZ + 100]], 1]];
  for (const [w, P, f] of yol) { const [m, pts] = dogaYol(P, w, f, 0); g.add(m); for (const p of pts) occ.push([p[0], p[1], w * 0.75]); }
  // köyler: yol kıyısında birkaç ev, yanlarında tarlalar
  const koy = [[-X - 26, -52], [X + 30, -60], [-X - 28, BZ * 0.35], [X + 26, BZ * 0.3], [-X + 4, BZ + 50], [X + 44, BZ + 40], [-52, -178], [58, -190], [10, BZ + 74], [-X - 100, -10], [X + 104, 20], [-70, BZ + 120], [90, BZ + 128], [-X - 90, -150], [X + 90, -160], [-38, -290], [70, -300], [-X - 120, BZ + 20], [X + 130, BZ + 10]];
  koy.forEach(([kx, kz], i) => {
    const an = r() * TAU, n = 2 + (r() * 3 | 0);
    if (i === 3 || i === 7) { const x = kx + 6, z = kz + 4; if (bos(x, z, 6)) { dgDegirmen(D, x, z, Math.atan2(-x, -z)); occ.push([x, z, 8]); } }
    for (let k = 0, t = 0; k < n && t < 30; t++) { const a = an + k * 1.7 + r(), d = 5 + r() * 14, x = kx + Math.cos(a) * d, z = kz + Math.sin(a) * d, w = 5 + r() * 1.6, l = 6.4 + r() * 4.5; if (!bos(x, z, l * 0.62)) continue; dgEv(D, r, x, z, an + (r() < 0.5 ? 0 : Math.PI / 2) + (r() - 0.5) * 0.25, w, l, 2.9 + r() * 0.9); occ.push([x, z, l * 0.62]); k++; if (r() < 0.5 && bos(x + l, z + 2, 1.6)) { dgYigin(D, x + l, z + 2, 1.5, 2.3); occ.push([x + l, z + 2, 1.7]); } }
    for (let k = 0, t = 0; k < (i < 9 ? 4 : 3) && t < 40; t++) { // tarlalar evlerin çevresinde, köyün yönüne hizalı
      const a = an + (t % 4) * Math.PI / 2 + (r() - 0.5) * 0.5, d = 24 + r() * 26, x = kx + Math.cos(a) * d, z = kz + Math.sin(a) * d, w = 20 + r() * 16, l = 16 + r() * 14, q = Math.hypot(w, l) * 0.43; if (!bos(x, z, q, 8)) continue;
      const ty = (k + i) % 4; if (ty === 3) { dgCit(D, x, z, -an, w * 0.7, l * 0.8); dgYigin(D, x + 2, z - 2, 1.4, 2.0); } else { dgTarla(D, r, x, z, -an, w, l, ty); if (ty === 0 && r() < 0.6) dgCit(D, x, z, -an, w + 2.4, l + 2.4); }
      occ.push([x, z, q]); k++;
    }
  });
  // ağaç kümeleri: yakında seyrek, uzakta koruluk
  const K = ['Agac_Mese_Uzak', 'Agac_Kavak_Uzak', 'Agac_Cam_Uzak', 'Agac_Kayin_Uzak'];
  for (let i = 0, N = Math.round(95 * az); i < N; i++) {
    const a = r() * TAU, R = 120 + Math.sqrt(r()) * 260, cx = Math.cos(a) * R, cz = Math.sin(a) * R + BZ * 0.4, uz = R > 230, n = (uz ? 5 : 2) + r() * (uz ? 7 : 4), tip = r() * 4 | 0;
    for (let k = 0; k < n; k++) { const x = cx + (r() - 0.5) * (uz ? 34 : 18), z = cz + (r() - 0.5) * (uz ? 34 : 18), s = 0.85 + r() * 0.6, h = r(), t = 0.88 + r() * 0.24; if (!bos(x, z, 1.6, 9)) continue; D.agac(r() < 0.7 ? K[tip] : K[r() * 4 | 0], x, z, h * TAU, s, t); occ.push([x, z, 1.5]); }
  }
  // çalılar: sur dibinde ve yol kıyılarında
  for (let i = 0, N = Math.round(110 * az); i < N; i++) { const a = r() * TAU, R = 30 + r() * 230, x = Math.cos(a) * R, z = Math.sin(a) * R + BZ * 0.4, s = 0.7 + r() * 0.9, h = r(), t = 0.85 + r() * 0.3; if (bos(x, z, 1, 5)) D.agac('Agac_Cali', x, z, h * TAU, s, t); }
  g.add(D.build()); DG_C[ck] = { key, g }; return g;
}
// 1.57.0'ın mevsim sistemi şehirde: çatılar ve yollar karla örtülür
function dogaMevsim() {
  for (const k of WALK_MODEL_KEYS) if (MODELS[k]) MODELS[k].traverse(o => { if (o.isMesh && /Roof/.test(o.material.name) && !o.material.userData.dg) { o.material.userData.dg = 1; seasonMat(o.material, 'c'); } });
  for (const k of ['roofH', 'thatchH']) seasonMat(mat[k], 'c'); // roofRed aynı zamanda sancak rengi: ona kar yağmaz
  seasonMat(battleHills.material, 'g');
  for (const k of ['yard', 'mud', 'cobble']) seasonMat(mat[k], 'y');
}
