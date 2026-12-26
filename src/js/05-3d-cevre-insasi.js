// ---------- 3D ÇEVRE İNŞASI ----------
const battleDecorGroup = new THREE.Group();
const worldDecorGroup = new THREE.Group();
const siegeDecorGroup = new THREE.Group();
const battleEnvGroup = new THREE.Group();   // savaş alanı arazisi, ağaçları, ufuk tepeleri
const worldTerrainGroup = new THREE.Group(); // dünya haritası parçaları
scene.add(battleDecorGroup, worldDecorGroup, siegeDecorGroup, battleEnvGroup, worldTerrainGroup);
const cloudGroup = new THREE.Group();  // 1.2.1: gökyüzündeki bulutlar
const grassGroup = new THREE.Group();  // 1.2.1: meydandaki çimen ve çiçekler (kuşatmada gizli)
scene.add(cloudGroup); battleEnvGroup.add(grassGroup);

let terrainMesh = null, battleHills = null;
let terrainOrigY = null, fieldScatter = [];
const flags = [];
let siegeGateMesh = null;
let siegeRamMesh = null;
// 1.6: kuşatma araçları ve kale yapıları
let towGapMerlon = null, siegeLadders = null, siegeTower = null, siegeCat = null, breachSeg = null, breachRubble = null, innerGroup = null, innerGate = null, kuleGroup = null;
let wallSetC = null, wallSetT = null; // 1.30: kale ve şehir surları (iki boy)
const LADX = [-20, -14, 14, 20];
// 1.30: kuşatma sahnesinin ölçüleri (yerel z: saldıran eksi tarafta, ön sur WZ'de)
// WT: surun yarı kalınlığı, WH: sur yolu yüksekliği, CW: yarı genişlik, BZ: arka sur, IZ: şehirde iç sur, SB: merdiven dibi, stx: taş merdivenler, kx: kuleli kalede burçlar
const SG = { WO: 0.3, gl: [], WZ: 18, WT: 1.4, WH: 7.2, CW: 40, BZ: 54, IZ: 0, SB: 28.8, stx: [-30, -8, 8, 30], kx: 27, tw: [] };
// 1.47.12: model evin çarpışma kutusu (sabit ölçüler: model yüklenmese de aynı yerleşim, eski çizim aynı kutuya çizilir)
// Ölçüler modelin yarı genişlik/derinliği ve kutu merkezinin modelin z ekseninde kayması; 0.65: evlerin çarpışma payı (çatı taşması)
// 1.47.13: ölçüler model yüklüyse modelin kendi kutusundan alınır (Blender'da boyut değişse de çarpışma uyar)
const SG_HDIM = { House_Single: [3.9, 3.75, 0, 0.45], House_L_2Story: [5.7, 5.4, 0, 0.3], House_Row_3x: [9.1, 4.05, 0, 0.35],
  House_Stone_Leanto: [5.9, 3.8, 0, 0.1], House_Stone_Dormer: [5.2, 4, 0, 0.7], City_Stable_Large: [13.4, 6.8, 0, 1.05], City_Stable_Open: [6.9, 3.25, 0, 0], City_Training_Yard_Large: [15, 10, 0, 0], // 1.72.0
  City_Barracks: [8.3, 5.25, 0, 0.45], City_Stable: [9.8, 4.6, -1.9, 0.3], City_Training_Yard: [10, 6.5, 0, 0] }; // 1.62.0: kışla, ahır, talim alanı
function SGH(key, x, z, ry) {
  const b = MODELS[key] && modelBox(key);
  const [w, d, ox, oz] = b ? [(b.max.x - b.min.x) / 2, (b.max.z - b.min.z) / 2, (b.max.x + b.min.x) / 2, (b.max.z + b.min.z) / 2] : SG_HDIM[key], c = Math.cos(ry), sn = Math.sin(ry), sw = Math.abs(sn) > 0.5;
  return [x + ox * c + oz * sn, z - ox * sn + oz * c, (sw ? d : w) - 0.65, (sw ? w : d) - 0.65, 'h', '', key, ry, x, z];
}
const SG_OBS = {
  // kale: arkada büyük iç kule (keep), yanlarda kışla, ahır, evler, ortada kuyu
  // 1.47.15: kale evleri de yeni modeller (tam boyda; çarpışma modelin kutusundan)
  // 1.47.17: kale büyüdü (112 x 58 m): şehirdeki arena, han, demirci ve pazar kaleye de sığar. Ön avlu mekânlara, arka avlu donjon, evler ve ahıra ayrıldı.
  // 1.62.0: kale yine büyüdü (144 x 92 m): solda büyük arena, sağda pazar, han, demirci ve kışla; arka avluda donjon, ahır, talim alanı ve evler
  c: [[0, 80, 6, 4, 'keep'], SGH('House_L_2Story', -24, 82, Math.PI), SGH('House_Single', 24, 83, Math.PI), SGH('House_Single', 64, 60, -Math.PI / 2),
    SGH('City_Stable', -55, 82, Math.PI), SGH('City_Barracks', 44, 62, -Math.PI / 2), SGH('City_Training_Yard', 45, 82, Math.PI), [-8, 64, 1.1, 1.1, 'well']],
  // 1.47.12: büyütülmüş şehir (128 x 88 m, iç sur z=66). Evler mahalle mahalle dizili: [x, z, yarıX, yarıZ, 'h', '', model, dönüş, modelX, modelZ]
  // Kapıdan girene göre (yüzü +z'ye): sağ eli -x. Dış avlu: sağda (-x) arena ve arkasında, surun dibinde evler; solda (+x) han, demirci, pazar, lonca ve evler.
  // İç avlu: donjon, iki yanda konak ve sıra evler.
  // 1.62.0: şehir büyüdü (152 m genişlik, iç sur z=74): solda büyük arena, arkasında ahır ve evler; sağda han, demirci, pazar, lonca binası ve kışla
  t: [
    SGH('City_Stable', -60, 34, Math.PI / 2), SGH('House_Row_3x', -69.5, 61, Math.PI / 2), SGH('House_Single', -59, 58, Math.PI / 2), SGH('House_Single', -59, 66.5, Math.PI / 2),
    SGH('House_Row_3x', 69.5, 33, -Math.PI / 2), SGH('House_Row_3x', 69.5, 53, -Math.PI / 2), SGH('City_Barracks', 56, 50, -Math.PI / 2),
    SGH('House_Single', 56, 67, Math.PI), SGH('House_Single', 47, 68.5, Math.PI),
    SGH('House_Single', 19, 58.5, -Math.PI / 2), [10, 56, 1.1, 1.1, 'well'], // 1.47.15: eski taş ev yerine yeni ev modeli
    [0, 90, 7, 4.5, 'keep'], SGH('House_L_2Story', -30, 84, Math.PI / 2), SGH('House_L_2Story', 30, 84, -Math.PI / 2), SGH('House_L_2Story', -50, 84, Math.PI / 2), SGH('House_L_2Story', 50, 84, -Math.PI / 2),
    SGH('House_Row_3x', -33, 100, Math.PI), SGH('House_Row_3x', 33, 100, Math.PI), SGH('House_Row_3x', -52.5, 100, Math.PI), SGH('House_Row_3x', 52.5, 100, Math.PI),
    SGH('House_Single', 16, 100, Math.PI), SGH('House_Single', -16, 100, Math.PI), [-40, 91.5, 1.1, 1.1, 'well'], [40, 91.5, 1.1, 1.1, 'well']] // 1.47.15: eski kışla yerine ev
};
// 1.47.11: Blender iç kulesi varsa kulenin çarpışma kutusu modelin ayak izine uyar (köşe payı 1.5 ile 11.8 x 12.2 m); taş basamak yok, kapı yerde
const KEEP_MODEL = !!MODELS.Castle_Keep;
// 1.47.13: donjon kutusu modelden (kapısı -z'ye bakar; modelin merkez kayması KEEP_OZ ile çizimde geri eklenir)
const KEEP_OZ = KEEP_MODEL ? (modelBox('Castle_Keep').max.z + modelBox('Castle_Keep').min.z) / 2 : 0;
if (KEEP_MODEL) { const b = modelBox('Castle_Keep'); for (const L of Object.values(SG_OBS)) for (const o of L) if (o[4] === 'keep') { o[1] -= KEEP_OZ; o[2] = (b.max.x - b.min.x) / 2 - 1.5; o[3] = (b.max.z - b.min.z) / 2 - 1.5; } }
// 1.35: avlu eşyaları (görüntü ve çarpışma aynı listeden)
// 1.62.0: yeni eşyalar [x, z, tür, dönüş]: F çeşme, L fener direği, ban sancak, bra mangal, hay saman, wag ikmal arabası, arm silah sergisi, grd barikat
const SG_PROPS = {
  t: [[10, 38, 'b'], [34, 25.5, 'c'], [47, 24, 'b'], [9, 61, 'b'], [36, 92, 'b'], [-36, 92, 'c'], [-7, 30, 'F'],
    [3.3, 28, 'L'], [-3.3, 42, 'L'], [3.3, 42, 'L'], [-3.3, 56, 'L'], [3.3, 56, 'L'], [-3.3, 84, 'L'], [3.3, 84, 'L'],
    [-7.5, 71.5, 'ban'], [7.5, 71.5, 'ban'], [-58, 49.5, 'hay'], [61, 31, 'wag'], [53, 37.5, 'bra'], [47, 60.5, 'bra']],
  c: [[-16, 26, 'b'], [10, 42, 'b'], [52, 46, 'b'], [8, 67, 'c'], [-7, 26, 'grd'], [7, 26, 'grd'], [-5.5, 70, 'bra'], [5.5, 70, 'bra'], [-8, 72.5, 'ban'], [8, 72.5, 'ban'],
    [36, 60, 'arm', -Math.PI / 2], [-40, 78, 'hay'], [62, 40, 'wag'], [3.3, 30, 'L'], [-3.3, 45, 'L'], [3.3, 45, 'L'], [-3.3, 60, 'L'], [3.3, 60, 'L']]
};
// 1.62.0: model eşyaların ölçüsü (model yoksa sabit ölçü): [model, yarıX, yarıZ]
const SG_PM = { F: ['Prop_Stone_Fountain', 1.9, 1.9], L: ['Prop_Lantern_Post', 0.3, 0.3], ban: ['Prop_Banner_Standard', 0.45, 0.45], sa: ['Prop_Market_Stall_A', 1.6, 1.0], sb: ['Prop_Market_Stall_B', 1.6, 1.0], bra: ['Prop_Brazier_Stand', 0.45, 0.45],
  hit: ['Prop_Hitching_Post', 1.2, 0.3], fw: ['Prop_Firewood_Rack', 1.2, 0.5], hay: ['Prop_Hay_Bales', 1.25, 0.65], wag: ['Prop_Supply_Wagon', 1.0, 2.5], arm: ['Prop_Armory_Display', 1.95, 0.35], grd: ['Prop_Guard_Barricade', 1.5, 0.6] };
// dünyadaki çarpışma kutusu [ortaX, ortaZ, yarıX, yarıZ] (dönüş 90 derecenin katları)
function sgPmBox(x, z, ty, ry = 0) {
  const P = SG_PM[ty], b = MODELS[P[0]] && modelBox(P[0]);
  const [hx, hz, ox, oz] = b ? [(b.max.x - b.min.x) / 2, (b.max.z - b.min.z) / 2, (b.max.x + b.min.x) / 2, (b.max.z + b.min.z) / 2] : [P[1], P[2], 0, 0];
  const c = Math.cos(ry), s = Math.sin(ry), sw = Math.abs(s) > 0.5;
  return [x + ox * c + oz * s, z - ox * s + oz * c, Math.max(0.25, (sw ? hz : hx) - 0.1), Math.max(0.25, (sw ? hx : hz) - 0.1)];
}
const sgPropBox = (x, z, ty, ry) => { if (ty === 'ta' || ty === 'tc') return [x, z, 0.4, 0.4]; if (SG_PM[ty]) return sgPmBox(x, z, ty, ry); const [ox, oz, hx, hz] = ty === 'b' ? [0, 0, 0.95, 0.95] : ty === 'c' ? [0.42, 0.1, 0.9, 0.65] : ty === 'h' ? [1.15, 0, 1.75, 0.6] : [0, 0, 1.25, 1.35], c = Math.cos(ry || 0), s = Math.sin(ry || 0), sw = Math.abs(s) > 0.5; return [x + ox * c + oz * s, z - ox * s + oz * c, sw ? hz : hx, sw ? hx : hz]; }; // 1.64.0: eski eşyalar da döner
function sgPropBoxes(city) { return (SG.propL || SG_PROPS[city ? 't' : 'c']).map(([x, z, ty, ry]) => sgPropBox(x, z, ty, ry)); }
// 1.63.0: avlu düzeni (avlu düzenleyicisinden). AVLU.t / AVLU.c: { d: sur ölçüleri, o: yapılar [anahtar, x, z, dönüş], v: mekân yerleri { id: [x, z] }, p: eşyalar }
// Önce koddaki varsayılan (DEFAULT_AVLU, 02y), üstüne bu bilgisayarda kaydedilen düzen. Düzen yoksa koddaki elle yapılmış yerleşim kullanılır.
const AVLU_KEY = 'sancak_avlu';
function avluLoad() {
  const o = DEFAULT_AVLU ? JSON.parse(JSON.stringify(DEFAULT_AVLU)) : { v: 1 };
  try { const s = JSON.parse(localStorage.getItem(AVLU_KEY) || 'null'); if (s && s.v === 1) for (const k of ['t', 'c']) if (s[k]) o[k] = s[k]; } catch (e) { }
  return o;
}
let AVLU = avluLoad();
const SG_DEF_D = { t: { CW: 76, BZ: 106, IZ: 74, st: 58, sl: 8.4, kx: 60 }, c: { CW: 72, BZ: 92, IZ: 0, st: 24.6, sl: 7.4, kx: 52 } };
// 1.65.0: sur verisi tamamen serbest. d: { CW: ön surun yarı boyu, IZ: iç sur (şehir), ws: ayrı ayrı sur duvarları [[x0, z0, x1, z1]] (açık uçlu, istenen yerde),
// tw: kuleler [x, z, en, boy, tür ('t' kule, 'b' ön burç: surun önünde, yalnız x'i değişir), yükseklik], st: ön sur merdivenleri [[dip x, tepe x]], ist: iç sur merdivenleri }
// Ön sur (kapısı ortada, düz) ve iki ucundaki köşe kuleleri sabittir: kuşatma onlara göre işler.
function sgWallD(city) {
  const ck = city ? 't' : 'c', L = AVLU[ck], o = (L && L.d) || SG_DEF_D[ck];
  if (o.ws) return sgInnerUp(o, city);
  if (o.pts) { // 1.64.0 biçimi: köşe zinciri -> duvar parçaları
    const ch = [[o.CW, SG.WZ], ...o.pts, [-o.CW, SG.WZ]], d = { CW: o.CW, IZ: o.IZ || 0, ws: [], tw: o.tw, st: o.st, ist: o.ist || [] };
    for (let i = 0; i < ch.length - 1; i++) d.ws.push([ch[i][0], ch[i][1], ch[i + 1][0], ch[i + 1][1]]);
    if (L && L.d) L.d = d;
    return sgInnerUp(d, city);
  }
  const { CW, BZ, IZ, st, sl, kx } = o, H = SG.WH; // eski biçim (1.63.0) ya da varsayılan ölçüler
  const tw = [[-CW, BZ, 7, 7, 't', H + 3.2], [CW, BZ, 7, 7, 't', H + 3.2], [-kx, 0, 5.8, 3.8, 'b'], [kx, 0, 5.8, 3.8, 'b']];
  if (city) tw.push([0, BZ, 8, 6, 't', H + 3.6]);
  const d = { CW, IZ: IZ || 0, ws: [[CW, SG.WZ, CW, BZ], [CW, BZ, -CW, BZ], [-CW, BZ, -CW, SG.WZ]], tw, st: [[-st, -(st + sl)], [-13.2, -4.8], [13.2, 4.8], [st, st + sl]], ist: city ? [[-16, -10], [16, 10]] : [] };
  if (L && L.d) L.d = d; // kayıtlı eski düzen yeni biçime geçer
  return sgInnerUp(d, city);
}
// 1.69.0: iç sur da serbest parçalardan oluşur (yalnız şehir). d: { iw: iç sur duvarları [[x0, z0, x1, z1]], ig: iç kapı [x, z] ya da null (yok; yüzü hep ön sura bakar),
// itw: iç sur kuleleri [[x, z]], ist: iç sur merdivenleri [dip x, tepe x, yaslandığı surun z'si] }
// Eski düzende iç sur tek çizgiydi (IZ): iki yan sur arasında, ortası kapılı iki duvara çevrilir.
function sgInnerUp(d, city) {
  if (!city && !d.iw) return d; // 1.92.0: kalede de düzende iç sur varsa
  if (!d.iw) {
    const z = d.IZ, xs = [];
    for (const q of d.ws) if (q[1] !== q[3] && (q[1] - z) * (q[3] - z) <= 0) xs.push(q[0] + (q[2] - q[0]) * (z - q[1]) / (q[3] - q[1]));
    const a = xs.length > 1 ? Math.min(...xs) : -d.CW, b = xs.length > 1 ? Math.max(...xs) : d.CW;
    d.iw = [[a, z, -4.2, z], [4.2, z, b, z]]; d.ig = [0, z]; d.itw = [];
  }
  d.itw = d.itw || []; d.ist = (d.ist || []).map(q => q.length > 2 ? q : [q[0], q[1], d.IZ]);
  if (d.ig) d.IZ = d.ig[1];
  return d;
}
const sgD = sgWallD;
// 1.65.0: avlu alanı (poly) surların, yapıların ve ön surun dışbükey zarfıdır; sur duvarları (segs) bu alanın içinde serbest durur.
// segs: 0 ön sur, sonra d.ws sırasıyla (a: başlangıç, d: yön, L: boy, n: avlunun ortasına bakan dik). hsegs: zarfın kenarları (içe bakan dik)
function sgPolyBuild(D, city) {
  const W = SG, Z = W.WZ, hp = [[-D.CW, Z], [D.CW, Z], [-D.CW, Z + 24], [D.CW, Z + 24]];
  for (const q of D.ws.concat(D.iw || [])) hp.push([q[0], q[1]], [q[2], q[3]]);
  for (const o of SG_OBS[city ? 't' : 'c'] || []) hp.push([o[0] - o[2], o[1] - o[3]], [o[0] + o[2], o[1] + o[3]], [o[0] - o[2], o[1] + o[3]], [o[0] + o[2], o[1] - o[3]]);
  const P = W.poly = sgHull(hp), n = P.length; let A = 0;
  for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; A += a[0] * b[1] - b[0] * a[1]; }
  const sg = A >= 0 ? 1 : -1;
  W.hsegs = P.map((a, i) => { const b = P[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6, d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; return { a, b, L, d, n: [-d[1] * sg, d[0] * sg], f: Math.abs(a[1] - Z) < 0.01 && Math.abs(b[1] - Z) < 0.01 }; });
  W.pc = [P.reduce((s, p) => s + p[0], 0) / n, P.reduce((s, p) => s + p[1], 0) / n];
  W.segs = [[-D.CW, Z, D.CW, Z], ...D.ws].map((q, i) => {
    const a = [q[0], q[1]], b = [q[2], q[3]], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6, d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    let nn = [-d[1], d[0]]; if (nn[0] * (W.pc[0] - (a[0] + b[0]) / 2) + nn[1] * (W.pc[1] - (a[1] + b[1]) / 2) < 0) nn = [d[1], -d[0]];
    return { i, a, b, L, d, n: nn };
  });
}
function sgPolyIn(x, z) {
  const P = SG.poly; let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; }
  return c;
}
// avlunun içinde ve surların iç yüzünden en az m uzakta mı (ön sur dahil)
function sgInside(x, z, m) {
  if (!sgPolyIn(x, z)) return false;
  for (const s of SG.segs) { const rx = x - s.a[0], rz = z - s.a[1], t = rx * s.d[0] + rz * s.d[1], q = rx * s.n[0] + rz * s.n[1]; if (t > -m && t < s.L + m && q < m && q > -m) return false; }
  return true;
}
// yerdeki birimi avlu alanında tutar, sur duvarlarının içinden geçirmez (hangi yanındaysa o yana itilir). Ön sur hariç: onu kapı/gedik kuralı tutar
function sgKeepIn(x, z, m) {
  const W = SG, IM = 1.3;
  const push = s => {
    const rx = x - s.a[0], rz = z - s.a[1], t = rx * s.d[0] + rz * s.d[1], q = rx * s.n[0] + rz * s.n[1];
    if (t >= 0 && t <= s.L) { if (Math.abs(q) >= IM - 1e-6) return false; const p = (q >= 0 ? IM : -IM) - q; x += s.n[0] * p; z += s.n[1] * p; return true; }
    const e = t < 0 ? s.a : s.b, dx = x - e[0], dz = z - e[1], d = Math.hypot(dx, dz); if (d >= IM - 1e-6 || d < 1e-6) return false;
    x = e[0] + dx / d * IM; z = e[1] + dz / d * IM; return true;
  };
  for (let it = 0; it < 4; it++) {
    let mv = false;
    for (const s of W.segs) {
      if (!s.i) continue;
      const rx = x - s.a[0], rz = z - s.a[1], t = rx * s.d[0] + rz * s.d[1]; if (t < -m || t > s.L + m) continue;
      const q = rx * s.n[0] + rz * s.n[1]; if (Math.abs(q) < m) { const p = (q >= 0 ? m : -m) - q; x += s.n[0] * p; z += s.n[1] * p; mv = true; }
    }
    for (const s of W.isegs) if (push(s)) mv = true; // 1.69.0: iç sur parçaları ve kapalı iç kapı
    if (W.igs && !siegeState.igOpen && push(W.igs)) mv = true;
    for (const s of W.hsegs) {
      if (s.f) continue;
      const q = (x - s.a[0]) * s.n[0] + (z - s.a[1]) * s.n[1], k = 0.6; if (q < k) { x += s.n[0] * (k - q); z += s.n[1] * (k - q); mv = true; }
    }
    if (!mv) break;
  }
  return [x, z];
}
// --- 1.69.0: serbest iç sur ---
// isegs: iç sur duvarları (n: iç avluya bakan dik), igs: kapalı iç kapının çizgisi, inet: iç surun üstünde yürünen parçalar, iposts: okçu yerleri,
// isep: iç surlar ve kapı, kapının arkasını gerçekten kapatıyor mu (kuşatmada iç kapı ancak o zaman kırılması gereken engeldir)
const sgMkSeg = (q, i) => { const a = [q[0], q[1]], b = [q[2], q[3]], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6, d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; return { i, a, b, L, d, n: [-d[1], d[0]] }; };
// A'dan B'ye düz çizgi duvarı (iki ucundan e kadar uzatılmış) kesiyor mu
function sgCross(ax, az, bx, bz, s, e) {
  const r0 = ax - s.a[0], r1 = az - s.a[1], u0 = bx - s.a[0], u1 = bz - s.a[1], q0 = r0 * s.n[0] + r1 * s.n[1], q1 = u0 * s.n[0] + u1 * s.n[1];
  if (q0 * q1 > 0 || q0 === q1) return false;
  const t0 = r0 * s.d[0] + r1 * s.d[1], t1 = u0 * s.d[0] + u1 * s.d[1], t = t0 + (t1 - t0) * q0 / (q0 - q1);
  return t > -e && t < s.L + e;
}
function sgInnerBuild(D, city) {
  const W = SG, O = 0.05, I = 0.82; // 1.72.0: mazgalın iç yüzü 0,65'te; karakterin omzu taşa girmesin
  W.isegs = []; W.igs = null; W.ig = null; W.itw = []; W.inet = []; W.iposts = []; W.istx = []; W.istOk = [];
  if (!D.iw) { W.isep = false; W.iG = null; W.ikey = ''; W.ibar = W.segs.filter(s => s.i); W.iN = null; return; }
  W.ig = D.ig ? D.ig.slice() : null; W.itw = D.itw.map(t => t.slice()); W.istx = D.ist.map(q => q.slice());
  const rx = W.ig ? W.ig[0] : 0, rz = (W.ig ? W.ig[1] : W.IZ) + 15; // iç avluda bir nokta: mazgallar bunun ters yanına bakar
  W.isegs = D.iw.map((q, i) => { const s = sgMkSeg(q, i); if (s.n[0] * (rx - (q[0] + q[2]) / 2) + s.n[1] * (rz - (q[1] + q[3]) / 2) < 0) s.n = [-s.n[0], -s.n[1]]; return s; });
  if (W.ig) W.igs = sgMkSeg([W.ig[0] - 3, W.ig[1], W.ig[0] + 3, W.ig[1]], -1);
  // üstünde yürünen parçalar: kapı kuleleri, iç kuleler, büyük kuleler ve dış surun gövdesi çıkarılır
  const cut = W.itw.map(t => ({ x: t[0], z: t[1], w: 3.9, d: 4.4 })).concat((W.tt || []).filter(T => !T.kule).map(T => ({ x: T.x, z: T.z, E: twE(T).map(e => [e[0], e[1], e[2] + 0.5]) })));
  if (W.ig) cut.push({ x: W.ig[0], z: W.ig[1], w: 12, d: 5 });
  const nearOut = p => W.segs.some(s => { const x = p[0] - s.a[0], z = p[1] - s.a[1], t = clamp(x * s.d[0] + z * s.d[1], 0, s.L); return Math.hypot(x - s.d[0] * t, z - s.d[1] * t) < 1.7; });
  const joint = (p, me) => W.isegs.some(s => s !== me && (Math.hypot(s.a[0] - p[0], s.a[1] - p[1]) < 1 || Math.hypot(s.b[0] - p[0], s.b[1] - p[1]) < 1));
  for (const s of W.isegs) {
    const e0 = nearOut(s.a) ? 3 : joint(s.a, s) ? 0 : 0.5, e1 = nearOut(s.b) ? 3 : joint(s.b, s) ? 0 : 0.5;
    for (let [t0, t1] of sgSegFree(s, cut)) {
      t0 = Math.max(t0, e0); t1 = Math.min(t1, s.L - e1); if (t1 - t0 < 0.6) continue;
      const c = [t0, t1].flatMap(t => { const x = s.a[0] + s.d[0] * t, z = s.a[1] + s.d[1] * t; return [[x - s.n[0] * O, z - s.n[1] * O], [x + s.n[0] * I, z + s.n[1] * I]]; });
      if (Math.abs(s.d[0]) < 1e-6 || Math.abs(s.d[1]) < 1e-6) W.inet.push([Math.min(...c.map(p => p[0])), Math.max(...c.map(p => p[0])), Math.min(...c.map(p => p[1])), Math.max(...c.map(p => p[1]))]);
      else W.inet.push({ p: [c[0], c[2], c[3], c[1]] });
      for (let t = t0 + 0.5; t <= t1 - 0.5; t += 0.5) W.iposts.push([s.a[0] + s.d[0] * t, s.a[1] + s.d[1] * t, s.i]);
    }
  }
  W.ivj = []; // iki iç sur duvarının birleştiği köşeler
  for (let a = 0; a < W.isegs.length; a++) for (let b = a + 1; b < W.isegs.length; b++) for (const v of [W.isegs[a].a, W.isegs[a].b]) for (const w of [W.isegs[b].a, W.isegs[b].b]) {
    if (Math.hypot(v[0] - w[0], v[1] - w[1]) > 1) continue;
    const m = W.isegs[a].n, n = W.isegs[b].n; W.ivj.push(v);
    if (!cut.some(T => twIn(T, v[0], v[1]))) W.inet.push({ p: sgHull([m, n].flatMap(k => [[v[0] - k[0] * O, v[1] - k[1] * O], [v[0] + k[0] * I, v[1] + k[1] * I]]).concat([v])) });
  }
  // okçu yerleri: kapıdan en az 13,5 m uzakta, birbirinden 9 m arayla en yakın dört nokta
  { const P = W.iposts.map(p => [...p, Math.hypot(p[0] - rx, p[1] - (rz - 15))]).filter(p => p[3] >= 13.5).sort((a, b) => a[3] - b[3]), out = [];
    for (const p of P) if (out.length < 4 && !out.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 9)) out.push(p);
    W.iposts = out; }
  W.istOk = W.istx.map(([, xt, z]) => W.inet.some(r => wnIn(r, xt, z + 0.6))); // merdivenin tepesi bir iç sura değiyor mu
  // engel çizgileri (yol bulma için): dış surun arkasındaki duvarlar, iç sur, kapı kuleleri
  W.ibar = W.segs.filter(s => s.i).concat(W.isegs);
  if (W.ig) W.ibar.push(sgMkSeg([W.ig[0] - 5.8, W.ig[1], W.ig[0] - 2.6, W.ig[1]], -2), sgMkSeg([W.ig[0] + 2.6, W.ig[1], W.ig[0] + 5.8, W.ig[1]], -2));
  // iç avlu haritası (1,5 m kareler): dış kapıdan iç kapı kapalıyken ulaşılan yerler 1, iç kapının arkası 2, ulaşılamayan yerler 3
  const key = JSON.stringify([D.iw, D.ig, D.itw, D.ws, D.tw, D.CW, W.poly]); if (W.ikey === key) return;
  W.ikey = key; W.iN = null;
  const C = 1.5, x0 = Math.min(...W.poly.map(p => p[0])) + 0.137, z0 = W.WZ + W.WT + 0.713, nx = Math.ceil((Math.max(...W.poly.map(p => p[0])) - x0) / C), nz = Math.ceil((Math.max(...W.poly.map(p => p[1])) - z0) / C);
  const G = W.iG = { x0, z0, nx, nz, C, c: new Uint8Array(nx * nz) }, bars = W.igs ? W.ibar.concat([W.igs]) : W.ibar, bx = W.itw.map(t => [t[0], t[1], 1.75, 2]), bt = (W.tt || []).filter(T => !T.kule);
  const ok = new Uint8Array(nx * nz); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = x0 + i * C, z = z0 + j * C; if (sgPolyIn(x, z) && !bx.some(b => Math.abs(x - b[0]) < b[2] && Math.abs(z - b[1]) < b[3]) && !bt.some(T => twIn(T, x, z, 0.3))) ok[j * nx + i] = 1; }
  const at = (x, z) => { const i = Math.round((x - x0) / C), j = Math.round((z - z0) / C); return i < 0 || j < 0 || i >= nx || j >= nz ? -1 : j * nx + i; };
  const flood = (st, v) => {
    if (st < 0 || !ok[st] || G.c[st]) return; G.c[st] = v; const q = [st];
    for (let h = 0; h < q.length; h++) {
      const i = q[h] % nx, j = (q[h] - i) / nx, x = x0 + i * C, z = z0 + j * C;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const a = i + di, b = j + dj, k = b * nx + a; if (a < 0 || b < 0 || a >= nx || b >= nz || !ok[k] || G.c[k]) continue;
        if (bars.some(s => sgCross(x, z, x0 + a * C, z0 + b * C, s, 1.3))) continue;
        G.c[k] = v; q.push(k);
      }
    }
  };
  flood(at(0, W.WZ + 4.5), 1);
  if (W.ig) flood(at(W.ig[0], W.ig[1] + 3), 2);
  W.isep = !!(W.ig && G.c[at(W.ig[0], W.ig[1] + 3)] === 2 && G.c[at(W.ig[0], W.ig[1] - 3)] === 1);
  let pock = 0; // iç surun dibinde olup hiçbir yerden ulaşılamayan alan (kapısız kapalı avlu), m2
  for (let k = 0; k < ok.length; k++) if (ok[k] && !G.c[k]) {
    G.c[k] = 3; const x = x0 + (k % nx) * C, z = z0 + Math.floor(k / nx) * C;
    if (W.isegs.some(s => { const a = x - s.a[0], b = z - s.a[1], t = a * s.d[0] + b * s.d[1]; return t > 0 && t < s.L && Math.abs(a * s.n[0] + b * s.n[1]) < 2.6; })) pock += C * C;
  }
  W.ipock = pock;
}
// iç kapının arkasında mı (iç avlu)
function sgIn2(x, z) {
  const W = SG, G = W.iG; if (!W.isep || !G) return false;
  const i = Math.round((x - G.x0) / G.C), j = Math.round((z - G.z0) / G.C); let b = 0, bd = 1e9;
  for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
    const a = i + di, c = j + dj; if (a < 0 || c < 0 || a >= G.nx || c >= G.nz) continue;
    const v = G.c[c * G.nx + a]; if (!v) continue;
    const d = Math.hypot(x - G.x0 - a * G.C, z - G.z0 - c * G.C); if (d < bd) { bd = d; b = v; }
  }
  return b ? b === 2 : z > W.IZ;
}
// nokta iç surun (ya da kapalı iç kapının, iç kulelerin) gövdesinde mi
function sgIHit(x, z, m) {
  const W = SG, h = s => { const a = x - s.a[0], b = z - s.a[1], t = a * s.d[0] + b * s.d[1]; return t > 0 && t < s.L && Math.abs(a * s.n[0] + b * s.n[1]) < m; };
  return W.isegs.some(h) || !!(W.igs && !siegeState.igOpen && h(W.igs)) || W.itw.some(t => Math.abs(x - t[0]) < 1.45 && Math.abs(z - t[1]) < 1.7) || !!(W.ig && Math.abs(z - W.ig[1]) < 1.7 && Math.abs(Math.abs(x - W.ig[0]) - 4.2) < 1.45);
}
// iç surun üstündeki birinin yere ineceği yer (iç avlu yanında, surdan 3,7 m)
function sgIDrop(x, z) {
  let b = null, bd = 1e9; for (const s of SG.isegs) { const p = x - s.a[0], r = z - s.a[1], t = clamp(p * s.d[0] + r * s.d[1], 0, s.L), d = Math.hypot(p - s.d[0] * t, r - s.d[1] * t); if (d < bd) { bd = d; b = s; } }
  return b ? [x + b.n[0] * 3.7, z + b.n[1] * 3.7] : [x, z];
}
const sgSep = () => !!(siegeState.inner && SG.isep);
const sgIBars = () => SG.igs && !siegeState.igOpen ? SG.ibar.concat([SG.igs]) : SG.ibar;
const sgSee = (ax, az, bx, bz, B, e = 0.6) => !B.some(s => sgCross(ax, az, bx, bz, s, e));
// duvarların çevresinden dolaşma ağı: her duvar ucunun çevresinde ve iç kapının iki yanında duraklar
function sgINet(open) {
  const W = SG; if (!W.iN) W.iN = {};
  const k = open ? 'o' : 'k'; if (W.iN[k]) return W.iN[k];
  const B = open || !W.igs ? W.ibar : W.ibar.concat([W.igs]), P = [], bx = W.itw.map(t => [t[0], t[1], 2, 2.3]), bt = (W.tt || []).filter(T => !T.kule);
  const far = (x, z) => B.every(s => { const a = x - s.a[0], b = z - s.a[1], t = clamp(a * s.d[0] + b * s.d[1], 0, s.L); return Math.hypot(a - s.d[0] * t, b - s.d[1] * t) > (s.i > 0 && W.segs[s.i] === s ? 2.1 : 1.5); });
  const add = (x, z) => { if (z > W.WZ + W.WT + 0.6 && sgPolyIn(x, z) && far(x, z) && !bx.some(b => Math.abs(x - b[0]) < b[2] && Math.abs(z - b[1]) < b[3]) && !bt.some(T => twIn(T, x, z, 0.6))) P.push([x, z]); };
  for (const s of W.ibar) if (s.i !== -2) for (const [e, g] of [[s.a, -1], [s.b, 1]]) for (const m of [-1, 0, 1]) for (const r of [2.6, 4.5]) add(e[0] + (s.d[0] * g + s.n[0] * m) * r, e[1] + (s.d[1] * g + s.n[1] * m) * r);
  for (const t of W.itw) for (const a of [-3, 3]) for (const b of [-3.2, 3.2]) add(t[0] + a, t[1] + b);
  if (W.ig) for (const g of [-1, 1]) add(W.ig[0], W.ig[1] + g * 3);
  const A = P.map(() => []);
  for (let a = 0; a < P.length; a++) for (let b = a + 1; b < P.length; b++) if (sgSee(P[a][0], P[a][1], P[b][0], P[b][1], B)) { const d = Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]); A[a].push([b, d]); A[b].push([a, d]); }
  return W.iN[k] = { P, A, B };
}
// birimin (gx, gz) noktasına giderken önce uğrayacağı durak; yol düzse ya da hiç yol yoksa null
function sgIRoute(u, gx, gz) {
  const S = siegeState, W = SG; if (!W.ibar || !W.ibar.length) return null;
  const lz = u.z * S.sw, N0 = sgINet(!!S.igOpen); if (sgSee(u.x, lz, gx, gz, N0.B, 0)) { u.irt = null; return null; }
  const now = performance.now(), R = u.irt;
  if (R && now < R.t && R.N === N0 && Math.hypot(R.gx - gx, R.gz - gz) < 3 && (!R.p || Math.hypot(R.p[0] - u.x, R.p[1] - lz) > 0.9)) return R.p;
  const { P, A, B } = N0, D = new Float64Array(P.length).fill(1e9), nx = new Int32Array(P.length).fill(-1), done = new Uint8Array(P.length);
  P.forEach((p, i) => { if (sgSee(p[0], p[1], gx, gz, B, 0)) D[i] = Math.hypot(p[0] - gx, p[1] - gz); });
  for (;;) { let b = -1; for (let i = 0; i < P.length; i++) if (!done[i] && D[i] < 1e9 && (b < 0 || D[i] < D[b])) b = i; if (b < 0) break; done[b] = 1; for (const [j, w] of A[b]) if (D[b] + w < D[j]) { D[j] = D[b] + w; nx[j] = b; } }
  let best = -1, bd = 1e9;
  P.forEach((p, i) => { if (D[i] >= 1e9) return; const d = Math.hypot(p[0] - u.x, p[1] - lz); if (d + D[i] < bd && sgSee(u.x, lz, p[0], p[1], B, 0)) { bd = d + D[i]; best = i; } });
  let p = best < 0 ? null : P[best]; if (p && Math.hypot(p[0] - u.x, p[1] - lz) < 0.9) p = nx[best] >= 0 ? P[nx[best]] : null;
  u.irt = { t: now + 700 + Math.random() * 300, N: N0, gx, gz, p };
  return p;
}
// 1.72.0: kulenin ayak izi dışbükey çokgen: E = [[nx, nz, c]] yarım düzlemleri (n·(p - T) < c). Kare kulede dört kenar (x+, z+, x-, z-).
const SG_FN = ['x+', 'z+', 'x-', 'z-'];
const twE = T => T.E || (T.E = [[1, 0, T.w / 2], [0, 1, T.d / 2], [-1, 0, T.w / 2], [0, -1, T.d / 2]]);
// nokta kulenin m kadar büyütülmüş (eksi: küçültülmüş) ayak izinde mi
function twIn(T, x, z, m = 0) { const dx = x - T.x, dz = z - T.z; for (const e of twE(T)) if (dx * e[0] + dz * e[1] >= e[2] + m) return false; return true; }
// içerideyse en yakın kenardan dışarı iter
function twPush(T, x, z, m) {
  if (!twIn(T, x, z, m)) return null;
  const dx = x - T.x, dz = z - T.z; let b = null, bd = 1e9; for (const e of twE(T)) { const q = e[2] + m - dx * e[0] - dz * e[1]; if (q < bd) { bd = q; b = e; } }
  return [x + b[0] * bd, z + b[1] * bd];
}
// kulenin içinde, duvarlardan en az m uzakta tutar
function twClamp(T, x, z, m) {
  for (let i = 0; i < 4; i++) { let ok = true; for (const e of twE(T)) { const q = (x - T.x) * e[0] + (z - T.z) * e[1] - e[2] + m; if (q > 1e-6) { x -= e[0] * q; z -= e[1] * q; ok = false; } } if (ok) break; }
  return [x, z];
}
function twPoly(T, m = 0) { // çokgenin köşeleri (dünya ekseninde)
  const E = twE(T); return E.map((b, i) => { const a = E[(i + E.length - 1) % E.length], d = a[0] * b[1] - a[1] * b[0], p = a[2] + m, q = b[2] + m; return [T.x + (p * b[1] - q * a[1]) / d, T.z + (a[0] * q - b[0] * p) / d]; });
}
// kenarın orta çizgisinin bir kuleden geçtiği aralık (yoksa null); fn, ff: girdiği ve çıktığı yüz
function sgSegTw(s, T) {
  let tn = -1e9, tf = 1e9, fn = -1, ff = -1; const ax = s.a[0] - T.x, az = s.a[1] - T.z;
  twE(T).forEach((e, i) => {
    const v = s.d[0] * e[0] + s.d[1] * e[1], q = e[2] - ax * e[0] - az * e[1];
    if (Math.abs(v) < 1e-9) { if (q <= 0) tf = -1e9; return; }
    if (v < 0) { if (q / v > tn) { tn = q / v; fn = i; } } else if (q / v < tf) { tf = q / v; ff = i; }
  });
  return tn >= tf || tf <= 0 || tn >= s.L ? null : { tn, tf, fn, ff };
}
// 1.72.0: Blender burçları (blender/burclar.py ile aynı ölçüler; dış yüz +z). b: iki surun arasındaki dönüş (derece), E: ayak izi, doors: kapılı kenarlar, lad: merdiven, ln: merdivenden odaya
const sgBurcE = (b, a, c, o) => { const h = b * Math.PI / 360, s = Math.sin(h), k = Math.cos(h); return [[k, -s, a], [s, k, o], ...(b ? [[-s, k, o]] : []), [-k, -s, a], [0, -1, c]]; };
const SG_BURC = {
  Castle_Burc_Duz: { b: 0, E: sgBurcE(0, 3.5, 3.5, 3.5), doors: [0, 2], lad: [0, -2.1], ln: [0, 1] },
  Castle_Burc_150: { b: 30, E: sgBurcE(30, 3.5, 3.5, 3.4), doors: [0, 3], lad: [0, -2.1], ln: [0, 1] },
  Castle_Burc_120: { b: 60, E: sgBurcE(60, 3.5, 3.5, 3.4), doors: [0, 3], lad: [0, -2.1], ln: [0, 1] },
  Castle_Burc_90: { b: 90, E: sgBurcE(90, 3.5, 3.5, 3.4), doors: [0, 3], lad: [0, -2.1], ln: [0, 1] },
  Castle_Burc_On: { E: [[1, 0, 2.9], [0, 1, 1.9], [-1, 0, 2.9], [0, -1, 1.9]], doors: [3], lad: [1.4, 0.95], ln: [0, -1] }
};
function sgBurcSet(T, key, ra, k, U) { // U: [[yön x, yön z, sur no]] kapıların baktığı surlar
  const B = SG_BURC[key], c = Math.cos(ra), s = Math.sin(ra), R = (x, z) => [x * c + z * s, -x * s + z * c];
  T.mk = key; T.ra = ra; T.k = k; T.cs = c; T.sn = s; T.w = T.d = 7 * k;
  T.E = B.E.map(([x, z, q]) => [...R(x, z), q * k]);
  T.dl = B.doors.map(i => { const e = T.E[i]; let si = 0, bd = -2; for (const u of U) { const q = u[0] * e[0] + u[1] * e[1]; if (q > bd) { bd = q; si = u[2]; } } return { n: [e[0], e[1]], p: [T.x + e[0] * e[2], T.z + e[1] * e[2]], si }; });
  T.lad = R(B.lad[0] * k, B.lad[1] * k); T.ln = R(...B.ln); T.ll = [B.lad[0] * k, B.lad[1] * k]; T.lnl = B.ln;
}
// kuleye iki sur giriyorsa aralarındaki açıya uyan burç seçilir ve sura göre döner; uymayan (çok sivri köşe, üç sur, kenarda kalmış) kule eski kalıpla kurulur
function sgBurcFit(T) {
  const W = SG, U = []; let far = 0;
  for (const s of W.segs) {
    const h = sgSegTw(s, T); if (!h) continue;
    const x = T.x - s.a[0], z = T.z - s.a[1], t = x * s.d[0] + z * s.d[1], q = x * s.n[0] + z * s.n[1]; if (Math.abs(q) > 1.2) far = 1;
    if (t > 4.2) U.push([-s.d[0], -s.d[1], s.i, s, q]);
    if (s.L - t > 4.2) U.push([s.d[0], s.d[1], s.i, s, q]);
  }
  if (far || U.length !== 2) return false;
  const [u, v] = U, dt = clamp(u[0] * v[0] + u[1] * v[1], -1, 1), bend = 180 - Math.acos(dt) * 180 / Math.PI;
  const key = bend < 15 ? 'Castle_Burc_Duz' : bend < 45 ? 'Castle_Burc_150' : bend < 75 ? 'Castle_Burc_120' : bend < 105 ? 'Castle_Burc_90' : null; if (!key || !MODELS[key]) return false;
  let ox = -(u[0] + v[0]), oz = -(u[1] + v[1]);
  if (bend < 15) { ox = -u[1]; oz = u[0]; if (ox * (W.pc[0] - T.x) + oz * (W.pc[1] - T.z) > 0) { ox = -ox; oz = -oz; } } // düz burcun önü dışarı bakar
  // kulenin ortası surların orta çizgisine (köşede kesişimlerine) oturur
  if (u[3] === v[3] || bend < 3) { T.x -= u[3].n[0] * u[4]; T.z -= u[3].n[1] * u[4]; }
  else { const a = u[3], b = v[3], D = a.d[0] * b.d[1] - a.d[1] * b.d[0], t = ((b.a[0] - a.a[0]) * b.d[1] - (b.a[1] - a.a[1]) * b.d[0]) / D; T.x = a.a[0] + a.d[0] * t; T.z = a.a[1] + a.d[1] * t; }
  sgBurcSet(T, key, Math.atan2(ox, oz), T.fix ? 1 : clamp((T.w + T.d) / 14, 0.85, 1.4), U);
  return true;
}
// kenarın kulelerin dışında kalan parçaları
function sgSegFree(s, tt) {
  const cut = [];
  for (const T of tt) { if (T.kule) continue; const h = sgSegTw(s, T); if (h) cut.push([Math.max(0, h.tn), Math.min(s.L, h.tf), T]); }
  cut.sort((a, b) => a[0] - b[0]);
  const out = []; let t = 0, T0 = null;
  for (const [a, b, T] of cut) { if (a - t > 0.3) out.push([t, a, T0, T]); if (b > t) { t = b; T0 = T; } }
  if (s.L - t > 0.3) out.push([t, s.L, T0, null]);
  return out; // [t0, t1, başındaki kule, sonundaki kule]
}
// kulenin kapıları: surun orta çizgisinin kule kutusunu kestiği yüzler (kayık kapılar dof'ta), merdiven kapısız ve dışa bakan yüzde
function sgTowerDoors(T) {
  const W = SG, doors = [], dof = {}, dsg = {};
  const add = (f, p, si) => {
    if (f in dof || doors.length >= 3) return;
    const along = f[0] === 'x' ? p[1] - T.z : p[0] - T.x, lim = Math.max(0, (f[0] === 'x' ? T.d : T.w) / 2 - 1.7);
    doors.push(f); dof[f] = clamp(along, -lim, lim); dsg[f] = si;
  };
  for (const s of W.segs) {
    const h = sgSegTw(s, T); if (!h) continue;
    if (h.tn > 0.05) add(SG_FN[h.fn], [s.a[0] + s.d[0] * h.tn, s.a[1] + s.d[1] * h.tn], s.i);
    if (h.tf < s.L - 0.05) add(SG_FN[h.ff], [s.a[0] + s.d[0] * h.tf, s.a[1] + s.d[1] * h.tf], s.i);
  }
  const N = { 'x-': [-1, 0], 'x+': [1, 0], 'z-': [0, -1], 'z+': [0, 1] }, ox = T.x - W.pc[0], oz = T.z - W.pc[1];
  const out = f => N[f][0] * ox + N[f][1] * oz, free = Object.keys(N).filter(f => !doors.includes(f)).sort((a, b) => out(b) - out(a));
  const f = free[0], sg = f[1] === '+' ? 1 : -1;
  if (f[0] === 'x') { const zf = free.find(q => q[0] === 'z'); T.lad = [sg * (T.w / 2 - 0.95), (zf && zf[1] === '+' ? 1 : -1) * Math.max(0, T.d / 2 - 2), 'x']; }
  else { const xf = free.find(q => q[0] === 'x'); T.lad = [(xf && xf[1] === '-' ? -1 : 1) * Math.max(0, T.w / 2 - 1.5), sg * (T.d / 2 - 1.05), 'z']; }
  T.doors = doors; T.dof = dof; T.dsg = dsg;
}
// sur yolu ağı parçası içinde mi ([x0, x1, z0, z1] dikdörtgen ya da { p: dışbükey çokgen })
function sgConvIn(P, x, z) {
  let s = 0;
  for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], c = (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]); if (Math.abs(c) < 1e-9) continue; const g = c > 0 ? 1 : -1; if (!s) s = g; else if (g !== s) return false; }
  return true;
}
const wnIn = (r, x, z) => r.p ? sgConvIn(r.p, x, z) : x > r[0] && x < r[1] && z > r[2] && z < r[3];
function wnNear(r, x, z) {
  if (!r.p) return [clamp(x, r[0] + 0.02, r[1] - 0.02), clamp(z, r[2] + 0.02, r[3] - 0.02)];
  if (sgConvIn(r.p, x, z)) return [x, z];
  let bx = x, bz = z, bd = 1e9; const P = r.p, cx = P.reduce((s, p) => s + p[0], 0) / P.length, cz = P.reduce((s, p) => s + p[1], 0) / P.length;
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], ex = b[0] - a[0], ez = b[1] - a[1], l2 = ex * ex + ez * ez || 1, t = clamp(((x - a[0]) * ex + (z - a[1]) * ez) / l2, 0, 1), px = a[0] + ex * t, pz = a[1] + ez * t, d = Math.hypot(px - x, pz - z);
    if (d < bd) { bd = d; bx = px; bz = pz; }
  }
  const k = 0.04 / (Math.hypot(cx - bx, cz - bz) || 1); return [bx + (cx - bx) * k, bz + (cz - bz) * k];
}
function sgHull(pts) {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
  for (const q of p) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (const q of p.reverse()) { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
// 1.72.0: şehrin iç hisarı ayrı ve büyük model (kalelerde eski donjon kalır)
const sgKeepKey = city => MODELS.Castle_Keep_Grand // 1.92.0: kalede de büyük iç kale
   ? 'Castle_Keep_Grand' : 'Castle_Keep';
// 1.72.0: içine girilen büyük talim alanının katı parçaları (çitler, direkler, hedefler): [x, z, yarıX, yarıZ] modelin ekseninde (blender/ic-avlu.py yazar)
const SG_YARD = [
  [-12.75, 8.25, 1.75, 0.2], [-7.25, 8.25, 1.75, 0.2], [-12.75, -1.25, 1.75, 0.2], [-7.25, -1.25, 1.75, 0.2], [-14.25, 3.5, 0.2, 4.75], [-5.75, 3.5, 0.2, 4.75], // kılıç yeri çiti
  [-13, 4, 0.5, 1.5], [-12, 1.25, 1.1, 0.4], [-8, 1.5, 0.5, 0.6], [-7, 7, 0.4, 0.4], [-9.6, 5.3, 0.9, 0.3], // içindekiler
  [10.25, -7.6, 4.75, 1.4], [10.2, 7.5, 4.4, 0.4], [5.75, -0.8, 0.2, 6.6], // hedefler, atış çizgisi, yan çit
  [-13.3, -6.5, 0.8, 0.4], [-10.8, -6.5, 0.8, 0.4], [-8.3, -6.5, 0.8, 0.4], [-5.8, -6.5, 0.8, 0.4], [-1.9, -8.7, 1.3, 0.5], [2.2, -8.7, 1.3, 0.5], [0, 7.6, 0.6, 0.3], // direkler, silah askıları, binici hedefi
  [3.3, 0, 0.25, 2.1], [-3.9, 0, 0.25, 2.1], [-0.3, -3.6, 2, 0.25], [2.4, -2.7, 0.6, 0.6], [-3, -2.7, 0.6, 0.6], [2.4, 2.6, 0.6, 0.6], [-3, 2.6, 0.6, 0.6] // güreş halkası (önü açık)
];
function sgObsBuild(list, city) {
  const X = [], rot = (x, z, r, a, b, ha, hb) => { const c = Math.cos(r), s = Math.sin(r); X.push([x + a * c + b * s, z - a * s + b * c, Math.abs(ha * c) + Math.abs(hb * s), Math.abs(ha * s) + Math.abs(hb * c), 'ks']); };
  const out = list.map(([k, x, z, r]) => {
    r = r || 0; const q = Math.round(r / (Math.PI / 2)) & 1; // 1.64.0: donjon ve kuyu da döner (dörtte bir tur)
    if (k === 'keep') {
      const o = [x, z, city ? 7 : 6, city ? 4.5 : 4, 'keep', '', '', r, x, z];
      if (KEEP_MODEL && sgKeepKey(city) === 'Castle_Keep_Grand') { // gövde (köşe kuleleriyle) ve önündeki merdiven ayrı kutular; model yarım tur dönük durur
        const c = Math.cos(r), s = Math.sin(r), z0 = -13.3, z1 = 12.3, m = (z0 + z1) / 2; o[0] += m * s; o[1] += m * c; o[2] = 13.4 - 1.5; o[3] = (z1 - z0) / 2 - 1.5; rot(x, z, r, 0, -14.8, 3.0, 1.6);
      } else if (KEEP_MODEL) { const b = modelBox('Castle_Keep'); o[0] -= KEEP_OZ * Math.sin(r); o[1] -= KEEP_OZ * Math.cos(r); o[2] = (b.max.x - b.min.x) / 2 - 1.5; o[3] = (b.max.z - b.min.z) / 2 - 1.5; }
      if (q) [o[2], o[3]] = [o[3], o[2]];
      return o;
    }
    if (k === 'well') return [x, z, 1.1, 1.1, 'well', '', '', r, x, z];
    const h = SGH(k, x, z, r || 0);
    if (k === 'City_Training_Yard_Large') { h[4] = 'yd'; for (const [a, b, ha, hb] of SG_YARD) rot(x, z, r, a, b, ha, hb); }
    return h;
  });
  return out.concat(X); // ek kutular sonda: düzenleyici ilk sıradakileri yapı listesiyle eşler
}
// tersi: yerleşim listesinden düzenleyici listesine
const sgObsList = L => L.map(o => o[8] !== undefined ? [o[6] || o[4], o[8], o[9], o[7] || 0] : o[4] === 'keep' ? ['keep', o[0], o[1] + KEEP_OZ, 0] : o[4] === 'well' ? ['well', o[0], o[1], 0] : null).filter(Boolean);
const SG_OBS_BASE = { t: SG_OBS.t, c: SG_OBS.c }, SG_PROPS_BASE = { t: SG_PROPS.t, c: SG_PROPS.c };
function sgLayoutApply(ck) { const L = AVLU[ck]; SG_OBS[ck] = L ? sgObsBuild(L.o, ck === 't') : SG_OBS_BASE[ck]; SG_PROPS[ck] = L ? L.p : SG_PROPS_BASE[ck]; }
sgLayoutApply('t'); sgLayoutApply('c');
// düzenleyici surları yeniden kurar (yalnız bir tür)
function sgRebuildWalls(city) {
  const old = city ? wallSetT : wallSetC; if (old) siegeDecorGroup.remove(old);
  sgDims(city); const g = buildWallSet(SG.CW, SG.BZ, city); sgTowGap(g);
  if (city) { wallSetT = g; innerGroup = g; } else wallSetC = g;
  innerGate = g.userData.ig;
  siegeDecorGroup.add(g); return g;
}
function sgDims(city) {
  const D = sgWallD(city), W = SG; // 1.64.0: sur çokgeni, kuleler ve merdivenler düzenden (varsayılan: SG_DEF_D)
  // 1.62.0: büyük arena sığsın diye şehir 64 -> 76 / iç sur 66 -> 74, kale 56 -> 72 / 76 -> 92 // 1.47.12: şehir büyüdü; 1.47.14: kale 36 -> 40
  W.city = city; W.CW = D.CW; W.IZ = D.iw ? D.IZ : 0; W.wver = (W.wver || 0) + 1;
  sgPolyBuild(D, city);
  W.BZ = Math.max(...W.poly.map(p => p[1]));
  W.bnd = Math.max(BATTLE_BOUND, W.BZ + 6, ...W.poly.map(p => Math.abs(p[0]) + 6)); // 1.70.0
  // 1.36.5: taş merdivenler surun iç yüzüne yaslı (sura paralel). stb: dip x, stx: tepe x (sur yoluna bağlanan uç, yanında sahanlık).
  W.stb = D.st.map(q => q[0]); W.stx = D.st.map(q => q[1]);
  W.obs = SG_OBS[city ? 't' : 'c'];
  const bur = D.tw.filter(t => t[4] === 'b'); W.kxs = bur.map(t => t[0]); W.kx = bur.length ? Math.abs(bur[0][0]) : 0;
  W.IH = 4.4; // 1.36.4: iç sura çıkan taş merdivenler istx: [dip x, tepe x, surun z'si]; z bandı z+1..z+3 (sgInnerBuild)
  W.wrt = null; // sur yolu yol ağı yeniden kurulur
  // 1.33: surun önüne taşan kare kuleler ve kapı kuleleri (dışarıdaki askerler içinden geçemez): [x, z, yarıX, yarıZ]
  const C = W.CW, WH = W.WH, tt = [];
  W.tw = [...bur.map(t => [t[0], W.WZ - W.WT - 1.8, t[2] / 2, t[3] / 2]), [-4.7, W.WZ - W.WT - 1.9, 1.75, 2.0], [4.7, W.WZ - W.WT - 1.9, 1.75, 2.0], [-C, W.WZ, 3.5, 3.5], [C, W.WZ, 3.5, 3.5]];
  // 1.36.2: içi boş burçlar — sur yolu içlerinden geçer, içteki merdivenle tepeye çıkılır. 1.64.0: kapılar surların geçtiği yüzlerde (sgTowerDoors)
  for (const sx of [-1, 1]) tt.push({ x: sx * C, z: W.WZ, w: 7, d: 7, h: WH + 4.2, fix: 1 });
  for (const t of D.tw) {
    if (t[4] === 'b') tt.push({ x: t[0], z: W.WZ - W.WT - 1.8, w: t[2], d: t[3], h: WH + 3.0, doors: ['z+'], dof: {}, lad: [(Math.sign(t[0]) || 1) * Math.min(1.4, t[2] / 2 - 1.5), -(t[3] / 2 - 0.95), 'z'], kule: 1 }); // 1.36.4: oda 3 m (kamera sığar)
    else tt.push({ x: t[0], z: t[1], w: t[2], d: t[3], h: t[5] || WH + 3.2 });
  }
  // 1.72.0: kapılar dl listesinde: n dışa bakan yön, p kapının dış yüzdeki orta noktası, si açıldığı sur. hb ve lbx kulenin kendi ekseninde (sgAvoidT)
  for (const T of tt) {
    if (T.kule) { if (MODELS.Castle_Burc_On && Math.abs(T.w - 5.8) < 0.3 && Math.abs(T.d - 3.8) < 0.3) { sgBurcSet(T, 'Castle_Burc_On', Math.PI, 1, [[0, 1, 0]]); T.w = 5.8; T.d = 3.8; } }
    else if (!sgBurcFit(T)) sgTowerDoors(T);
    T.iron = !!(T.fix || T.kule || (D.iw && D.iw.some(q => twIn(T, q[0], q[1], 1) || twIn(T, q[2], q[3], 1)))); // demir parmaklıklı burçlar: ön surdakiler ve iç surun dış sura bağlandığı yerdekiler
    T.ry = T.h + 0.43; // ry: tepe yüzeyi
    if (!T.mk) {
      T.dl = T.doors.map(d => { const g = d[1] === '+' ? 1 : -1, o = (T.dof && T.dof[d]) || 0, si = T.dsg ? T.dsg[d] : 0; return d[0] === 'x' ? { n: [g, 0], p: [T.x + g * T.w / 2, T.z + o], si } : { n: [0, g], p: [T.x + o, T.z + g * T.d / 2], si }; });
      const [lx, lz, ax] = T.lad; T.ln = ax === 'x' ? [-Math.sign(lx), 0] : [0, -Math.sign(lz)]; T.ll = [lx, lz]; T.lnl = T.ln;
    }
    const [lx, lz] = T.lad, [nx, nz] = T.ln, iw = T.w / 2 - 0.7, id = T.d / 2 - 0.7, [px, pz] = T.ll, [qx, qz] = T.lnl; // ln: merdivenden odaya doğru
    T.lb = [T.x + lx + nx * 0.45, T.z + lz + nz * 0.45]; // tırmanan buradadır (merdivenin 0.45 m önü)
    T.le = [T.x + lx + nx * 1.3, T.z + lz + nz * 1.3];   // tepede boşluğun yanındaki iniş yeri
    const r = 0.65 * (T.k || 1);
    T.hb = [clamp(px - r, -iw, iw) - 0.3, clamp(px + r, -iw, iw) + 0.3, clamp(pz - r, -id, id) - 0.3, clamp(pz + r, -id, id) + 0.3]; // boşluğa yürünmez
    T.lbx = qx ? [Math.min(px - qx * 0.2, px + qx * 0.25), Math.max(px - qx * 0.2, px + qx * 0.25), pz - 0.45, pz + 0.45] // 1.36.5: odadaki tahta merdivenin gövdesi (içine girilmez)
      : [px - 0.45, px + 0.45, Math.min(pz - qz * 0.2, pz + qz * 0.25), Math.max(pz - qz * 0.2, pz + qz * 0.25)];
  }
  W.tt = tt;
  W.gl = tt.flatMap(T => T.iron && T.mk && MODELS.Castle_Iron_Grille ? T.dl.map(d => ({ n: d.n, p: d.p, T })) : []);
  for (const t of W.tw) { const T = tt.find(q => q.fix && q.mk && Math.abs(q.x - t[0]) < 0.1 && t[1] === W.WZ); if (T) t[4] = T; } // köşe burcunun dış yüzü çokgen
  W.sst = (D.sst || []).map(q => sgSstFit(q)); // 1.72.0: yan, eğik ve arka surların merdivenleri
  sgInnerBuild(D, city); // 1.69.0
  // 1.36.4: sur yolu ağı. Dış yüzde mazgal taşlarına gövde payı bırakılır; koridorlar burç duvarlarında biter, burçlara yalnız kapı aralığından girilir.
  // 1.64.0: her sur kenarı için (eğik kenarlarda dışbükey dörtgen), kulesiz köşelerde birleşme parçası
  const O = W.WO, I = 0.95, R = []; // 1.72.0: WO 0,55 -> 0,3 (mazgalın iç yüzü 0,91'de)
  for (const s of W.segs) for (const [t0, t1] of sgSegFree(s, tt)) {
    const P = [t0, t1].flatMap(t => { const x = s.a[0] + s.d[0] * t, z = s.a[1] + s.d[1] * t; return [[x - s.n[0] * O, z - s.n[1] * O], [x + s.n[0] * I, z + s.n[1] * I]]; });
    if (Math.abs(s.d[0]) < 1e-6 || Math.abs(s.d[1]) < 1e-6) R.push([Math.min(...P.map(p => p[0])), Math.max(...P.map(p => p[0])), Math.min(...P.map(p => p[1])), Math.max(...P.map(p => p[1]))]);
    else R.push({ p: [P[0], P[2], P[3], P[1]] });
  }
  W.vj = []; // kulesiz birleşme yerleri (iki duvarın ucu üst üste): [x, z, bir kenar, öbür kenar]
  const E = []; for (const s of W.segs) if (s.i) E.push([s.a, s], [s.b, s]);
  for (let a = 0; a < E.length; a++) for (let b = a + 1; b < E.length; b++) {
    const [v, sa] = E[a], [w, sb] = E[b];
    if (sa === sb || Math.hypot(v[0] - w[0], v[1] - w[1]) > 1.0) continue;
    if (tt.some(T => !T.kule && twIn(T, v[0], v[1]))) continue;
    R.push({ p: sgHull([v, [v[0] - sa.n[0] * O, v[1] - sa.n[1] * O], [v[0] + sa.n[0] * I, v[1] + sa.n[1] * I], [v[0] - sb.n[0] * O, v[1] - sb.n[1] * O], [v[0] + sb.n[0] * I, v[1] + sb.n[1] * I]]) });
    W.vj.push([v[0], v[1], sa.i, sb.i]);
  }
  for (const T of tt) {
    R.push({ p: twPoly(T, -1.2) }); // burç odası
    for (const { n: [nx, nz], p } of T.dl) { // kapı aralığı: odadan duvarın dışına
      const a = -1.6, b = T.kule ? W.WZ - p[1] : 0.7, h = 0.42, q = (o, y) => [p[0] + nx * o - nz * y, p[1] + nz * o + nx * y];
      R.push({ p: [q(a, -h), q(b, -h), q(b, h), q(a, h)] });
    }
  }
  W.wnet = R;
  SG.propL = sgPropList(city); SG.props = sgPropBoxes(city);
}
// 1.36.6: gedik moloz rampası: basamak yüksekliği ve her basamağın sura göre yarı derinliği (en alttan üste)
const SG_RUBS = 0.4, SG_RUB = [4.2, 3.1, 2.0, 0.9];
function sgRubH(x, lz) {
  const S = siegeState; if (!S.brOpen || Math.abs(x - (S.brX ?? 21)) > 2.9) return 0;
  const d = Math.abs(lz - SG.WZ); let lv = 0;
  for (let i = 0; i < SG_RUB.length; i++) if (d < SG_RUB[i]) lv = i + 1;
  return lv * SG_RUBS;
}
// 1.36.5: i. taş merdivenin ölçüleri (z0: surun iç yüzü, z1: merdivenin avlu kenarı)
const sgSt = i => { const W = SG, xb = W.stb[i], xt = W.stx[i], z0 = W.WZ + W.WT; return { xb, xt, dir: Math.sign(xt - xb), L: Math.abs(xt - xb), z0, z1: z0 + 2.0, zc: z0 + 1.0 }; };
// 1.72.0: ön sur dışındaki surlara yaslı taş merdiven. Veri: [dip x, dip z, tepe x, tepe z]; en yakın sura oturur, sur kayarsa ya da dönerse onunla gider.
// Dönen: a: dibin surun orta çizgisindeki yeri, d: çıkış yönü, n: avluya bakan dik, L: boy, i: sur, ok: tepesi sur yoluna açılıyor mu (kuleye denk gelmiyor)
function sgSstFit(q) {
  const W = SG, mx = (q[0] + q[2]) / 2, mz = (q[1] + q[3]) / 2, L = Math.max(4, Math.hypot(q[2] - q[0], q[3] - q[1])); let b = null, bd = 1e9;
  for (const s of W.segs) if (s.i) { const x = mx - s.a[0], z = mz - s.a[1], t = clamp(x * s.d[0] + z * s.d[1], 0, s.L), d = Math.hypot(x - s.d[0] * t, z - s.d[1] * t); if (d < bd) { bd = d; b = [s, t]; } }
  if (!b) return null;
  const [s, t0] = b, g = (q[2] - q[0]) * s.d[0] + (q[3] - q[1]) * s.d[1] < 0 ? -1 : 1, t = clamp(t0, Math.min(L / 2, s.L / 2), Math.max(s.L - L / 2, s.L / 2)), ta = t - g * L / 2;
  const S = { a: [s.a[0] + s.d[0] * ta, s.a[1] + s.d[1] * ta], d: [s.d[0] * g, s.d[1] * g], n: s.n, L, i: s.i };
  const at = (k, r) => [S.a[0] + S.d[0] * k + S.n[0] * r, S.a[1] + S.d[1] * k + S.n[1] * r]; S.at = at;
  S.loc = (x, z) => { x -= S.a[0]; z -= S.a[1]; return [x * S.d[0] + z * S.d[1], x * S.n[0] + z * S.n[1]]; }; // [boyunca, surdan uzaklık]
  S.ok = !W.tt.some(T => !T.kule && (twIn(T, ...at(L - 0.4, 0), 0.6) || twIn(T, ...at(L + 0.8, W.WT + 1), 0) || twIn(T, ...at(0, W.WT + 1), 0.4)));
  return S;
}
// dönük merdivenin gövdesine göre itme: kutu merdivenin kendi ekseninde
function sgAvoidL(u, lz, plz, pwx, S, b) {
  const [k, r] = S.loc(u.x, lz), [pk, pr] = S.loc(pwx, plz), v = { x: k }, r2 = sgAvoid(v, r, pr, pk, b);
  if (r2 === r && v.x === k) return lz;
  const p = S.at(v.x, r2); u.x = p[0]; return p[1];
}
// kulenin kendi ekseninde kutudan uzak durma (merdiven boşluğu, tahta merdiven)
function sgAvoidT(u, lz, plz, pwx, T, b) {
  const c = T.cs ?? 1, s = T.sn ?? 0, F = (x, z) => { x -= T.x; z -= T.z; return [x * c - z * s, x * s + z * c]; };
  const [x, z] = F(u.x, lz), [px, pz] = F(pwx, plz), v = { x }, z2 = sgAvoid(v, z, pz, px, b);
  if (z2 === z && v.x === x) return lz;
  u.x = T.x + v.x * c + z2 * s; return T.z - v.x * s + z2 * c;
}
// 1.36.5: avlu eşyaları duvarlara, burçlara, merdivenlere ve yapılara girmez: çakışan eşya en kısa yönden dışarı itilir (0.6 m pay)
function sgPropList(city) {
  if (AVLU[city ? 't' : 'c']) return SG_PROPS[city ? 't' : 'c'].map(([x, z, ty, ry]) => [x, z, ty, ry || 0]); // 1.63.0: düzenlenmiş avluda eşyalar elle konduğu yerde kalır
  const W = SG, C = W.CW, R = [[-C - 2, C + 2, W.WZ - W.WT, W.WZ + W.WT], [-C - W.WT, -C + W.WT, W.WZ, W.BZ], [C - W.WT, C + W.WT, W.WZ, W.BZ], [-C, C, W.BZ - W.WT, W.BZ + W.WT]];
  if (city) R.push([-C, -3, W.IZ - 1, W.IZ + 1], [3, C, W.IZ - 1, W.IZ + 1], [-5.6, 5.6, W.IZ - 1.7, W.IZ + 1.7]);
  // 1.36.6: merdivenin dibinde (çıkış yönünde 4 m) ve önünde (2.2 m) asker geçecek boşluk kalır; gedik yıkıntısının önü de boş
  for (let i = 0; i < W.stx.length; i++) { const q = sgSt(i), e = q.xt + q.dir * 0.9, b = q.xb - q.dir * 4; R.push([Math.min(b, e), Math.max(b, e), q.z0, q.z1 + 2.2]); }
  for (const [xb, xt] of W.istx) { const dir = Math.sign(xt - xb), b = xb - dir * 4, e = xt + dir * 0.9; R.push([Math.min(b, e), Math.max(b, e), W.IZ + 1, W.IZ + 5.2]); }
  R.push([17.5, 24.5, W.WZ, W.WZ + 5]);
  for (const T of W.tt || []) R.push([T.x - T.w / 2, T.x + T.w / 2, T.z - T.d / 2, T.z + T.d / 2]);
  for (const [bx, bz, hx, hz] of SG_OBS[city ? 't' : 'c']) R.push([bx - hx, bx + hx, bz - hz, bz + hz]);
  const half = (ty, ry) => SG_PM[ty] ? sgPmBox(0, 0, ty, ry).slice(2) : ty === 'b' ? [0.95, 0.95] : ty === 'c' ? [1.35, 0.9] : ty === 'h' ? [2.95, 0.6] : [1.3, 1.4];
  return SG_PROPS[city ? 't' : 'c'].map(([x, z, ty, ry]) => {
    const [hx, hz] = half(ty, ry), m = SG_PM[ty] ? 0.4 : 1.0; // 1.36.6: pay 0.6 → 1.0 (iki eşya/duvar arasından asker sığar)
    for (let it = 0; it < 6; it++) {
      let hit = false;
      for (const r of R) {
        const a = r[0] - hx - m, b = r[1] + hx + m, c = r[2] - hz - m, d = r[3] + hz + m;
        if (x > a && x < b && z > c && z < d) { const q = [x - a, b - x, z - c, d - z], k = Math.min(...q); if (k === q[0]) x = a; else if (k === q[1]) x = b; else if (k === q[2]) z = c; else z = d; hit = true; }
      }
      if (!hit) break;
    }
    return [x, z, ty, ry || 0];
  });
}
const catStones = [];
let worldTargetRing = null;

let terrainOrigC = null;
function updateTerrainGeometry() {
  if (!terrainMesh) return; const cay = isSiegeMode || !!BF.koy; // 1.97.0: köy savaşında da kuşatmadaki doğal çayır
  if (battleHills) battleHills.scale.set(cay ? DG_DAG : 1, 1, cay ? DG_DAG : 1); // 1.70.0: büyük şehrin arkası ufuk tepelerine girmesin
  const p = terrainMesh.geometry.attributes.position, col = terrainMesh.geometry.attributes.color;
  DOGA_U.det.value = cay ? 1 : 0; if (dogaHalka) dogaHalka.visible = cay; // 1.73.0
  if (!terrainOrigC) terrainOrigC = Float32Array.from(col.array);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    p.setY(i, H(x, z));
    let r = terrainOrigC[i * 3], g = terrainOrigC[i * 3 + 1], b = terrainOrigC[i * 3 + 2];
    if (cay) { const c = dogaZemin(x, z, !koyZemin && sgPolyIn(x, z * (siegeState.sw || 1))); r = c.r; g = c.g; b = c.b; } // 1.73.0: kuşatma ve gezintide doğal çayır (1.86.0: köyde avlu toprağı yok)
    else {
      // 1.7: dere yatağı kum/çakıl, orman zemini koyu
      let w = 0, tr = 0, tg = 0, tb = 0;
      if (BF.k === 'dere') { w = 0.85 * (1 - clamp((Math.abs(z - streamZ(x)) - 3) / 4, 0, 1)); tr = 0.55; tg = 0.49; tb = 0.34; }
      else if (BF.k === 'orman') { w = 0.6 * bfBlend(x, z) * clamp((fieldForestN(x, z) - 0.1) / 0.4, 0, 1); tr = 0.2; tg = 0.3; tb = 0.12; }
      if (w > 0) { r += (tr - r) * w; g += (tg - g) * w; b += (tb - b) * w; }
      // 1.60.0: yamaç gölgesi ve yükseklik tonu: tepeler uzaktan ve yatık kameradan seçilir
      const e = 1.6, gx = (H(x + e, z) - H(x - e, z)) / (2 * e), gz = (H(x, z + e) - H(x, z - e)) / (2 * e);
      const sh = clamp(1 + (-gx * 0.6 + gz * 0.45) * 2.2, 0.66, 1.28), ht = clamp(bfRelief(x, z) / 7, -1, 1) * bfBlend(x, z);
      r *= sh * (1 + 0.1 * ht); g *= sh * (1 + 0.07 * ht); b *= sh * (1 - 0.05 * ht);
    }
    col.setXYZ(i, r, g, b);
  }
  p.needsUpdate = true; col.needsUpdate = true;
  terrainMesh.geometry.computeVertexNormals();
  grassGroup.visible = !cay && (BF.k === 'ova' || BF.k === 'orman') && SEASON_U.snow.value < 0.5; // 1.57.0: karda çimen yok
  if (grassGroup.visible) for (const m of grassGroup.children) { // 1.56: çimen ve çiçekler yeni arazinin yüzüne oturur
    if (m.userData.off === undefined) continue;
    const a = m.instanceMatrix.array;
    for (let i = 0; i < m.count; i++) a[i * 16 + 13] = H(a[i * 16 + 12], a[i * 16 + 14]) + m.userData.off;
    m.instanceMatrix.needsUpdate = true;
  }
  rebuildBfDecor();
}
// 1.7: meydanın kendi süsü — dere suyu ve orman ağaçları (savaş başında yeniden dizilir)
let bfWaterMesh = null, bfPine = null, bfRound = null, bfTrunk = null;
// 1.11: kamera ile komutan arasına giren ağacın yaprakları gizlenir, yerine yarı saydam kopyası çizilir
let bfTrees = [], bfFaded = new Set(), bfGhosts = null;
const _tm0 = new THREE.Matrix4().makeScale(0, 0, 0);
function fadeTrees(cx, cy, cz, tx, ty, tz) {
  const on = BF.k === 'orman' && !isSiegeMode && bfTrees.length;
  if (!bfGhosts) {
    const gm = c => new THREE.MeshStandardMaterial({ color: c, roughness: 1, flatShading: true, transparent: true, opacity: 0.22, depthWrite: false });
    bfGhosts = { p: [], r: [], t: [], mp: gm(0x3f6b3a), mr: gm(0x5b8a3c), mt: gm(0x6b4a2b) };
  }
  const want = new Set();
  if (on) {
    const dx = tx - cx, dy = ty - cy, dz = tz - cz, len = Math.hypot(dx, dz) + 2;
    for (let i = 0; i < bfTrees.length && want.size < 10; i++) {
      const t = bfTrees[i];
      if (Math.hypot(t.x - cx, t.z - cz) > len + t.r) continue;
      for (let k = 0; k <= 12; k++) {
        const f = k / 12, px = cx + dx * f, py = cy + dy * f, pz = cz + dz * f;
        const h = Math.hypot(px - t.x, pz - t.z);
        if (py < t.y1 && (py > t.y0 ? h < t.r : h < t.tr)) { want.add(i); break; }
      }
    }
  }
  let changed = false;
  for (const i of bfFaded) if (!want.has(i)) { const t = bfTrees[i]; (t.pine ? bfPine : bfRound).setMatrixAt(t.idx, t.m); bfTrunk.setMatrixAt(t.ti, t.tm); changed = true; }
  for (const i of want) if (!bfFaded.has(i)) { const t = bfTrees[i]; (t.pine ? bfPine : bfRound).setMatrixAt(t.idx, _tm0); bfTrunk.setMatrixAt(t.ti, _tm0); changed = true; }
  if (changed) { bfPine.instanceMatrix.needsUpdate = true; bfRound.instanceMatrix.needsUpdate = true; bfTrunk.instanceMatrix.needsUpdate = true; }
  bfFaded = want;
  let np = 0, nr = 0;
  for (const i of want) {
    const t = bfTrees[i], L = t.pine ? bfGhosts.p : bfGhosts.r, n = t.pine ? np++ : nr++;
    if (!L[n]) { const g = new THREE.Mesh(t.pine ? PINE_G : ROUND_G, t.pine ? bfGhosts.mp : bfGhosts.mr); g.matrixAutoUpdate = false; g.renderOrder = 5; battleEnvGroup.add(g); L[n] = g; }
    L[n].matrix.copy(t.m); L[n].visible = true;
    const T = bfGhosts.t, nt = np + nr - 1;
    if (!T[nt]) { const g = new THREE.Mesh(bfTrunk.geometry, bfGhosts.mt); g.matrixAutoUpdate = false; g.renderOrder = 5; battleEnvGroup.add(g); T[nt] = g; }
    T[nt].matrix.copy(t.tm); T[nt].visible = true;
  }
  for (let i = np + nr; i < bfGhosts.t.length; i++) bfGhosts.t[i].visible = false;
  for (let i = np; i < bfGhosts.p.length; i++) bfGhosts.p[i].visible = false;
  for (let i = nr; i < bfGhosts.r.length; i++) bfGhosts.r[i].visible = false;
}
function rebuildBfDecor() {
  if (!bfWaterMesh) {
    const wg = new THREE.PlaneGeometry(520, 9.6, 260, 1); wg.rotateX(-Math.PI / 2);
    const wp = wg.attributes.position;
    for (let i = 0; i < wp.count; i++) wp.setZ(i, wp.getZ(i) + streamZ(wp.getX(i)));
    bfWaterMesh = new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ color: 0x4f86a8, roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.85 }));
    bfWaterMesh.position.y = -0.9; bfWaterMesh.receiveShadow = true;
    bfPine = new THREE.InstancedMesh(PINE_G, M(0x3f6b3a), 160);
    bfRound = new THREE.InstancedMesh(ROUND_G, M(0x5b8a3c), 160);
    bfTrunk = new THREE.InstancedMesh(CYL(0.17, 0.27, 2.3, 6), mat.wood, 320);
    for (const m of [bfPine, bfRound, bfTrunk]) { m.castShadow = true; m.receiveShadow = true; }
    seasonMat(bfPine.material, 'p'); seasonMat(bfRound.material, 'r'); // 1.57.0
    battleEnvGroup.add(bfWaterMesh, bfPine, bfRound, bfTrunk);
  }
  bfWaterMesh.visible = BF.k === 'dere' && !isSiegeMode;
  for (const m of fieldScatter) { // 1.90.0: meydanın çevresindeki ağaç ve kayalar dere vadisine oturur; suyun içindekiler gizlenir
    const O = m.userData.orj, a = m.instanceMatrix.array; if (!O) continue;
    a.set(O);
    if (BF.k === 'dere' && !isSiegeMode) for (let i = 0; i < m.count; i++) {
      const x = O[i * 16 + 12], z = O[i * 16 + 14], d = Math.abs(z - streamZ(x)); if (d > 90) continue;
      if (d < 7.5) for (let j = 0; j < 11; j++) a[i * 16 + j] = 0; else a[i * 16 + 13] = O[i * 16 + 13] - m.userData.yer[i] + H(x, z);
    }
    m.instanceMatrix.needsUpdate = true;
  }
  let ip = 0, ir = 0, it = 0;
  bfTrees = []; bfFaded = new Set();
  if (BF.k === 'orman' && !isSiegeMode) {
    const r = rng(BF.se * 977), o = new THREE.Object3D(), tc = new THREE.Color();
    for (let gx = -70; gx <= 70; gx += 5.2) for (let gz = -70; gz <= 70; gz += 5.2) {
      const x = gx + (r() - 0.5) * 4, z = gz + (r() - 0.5) * 4;
      if (!bfForest(x, z) || r() < 0.5) continue; // 1.56: ağaç sıklığı yarıya indi
      if (Math.abs(x) < 30 && Math.abs(Math.abs(z) - 45) < 11) continue; // 1.56: iki ordunun diziliş yeri açık kalır
      const isPine = r() < 0.55;
      if (isPine ? ip >= 160 : ir >= 160) continue;
      const y = H(x, z), s = 0.8 + r() * 0.6;
      o.position.set(x, y + 1.0 * s, z); o.rotation.set(0, r() * TAU, 0); o.scale.setScalar(s); o.updateMatrix(); bfTrunk.setMatrixAt(it++, o.matrix); const tm = o.matrix.clone(), ti = it - 1;
      o.position.y = y + (isPine ? 3.7 : 3.3) * s; o.updateMatrix();
      tc.setHSL(isPine ? 0.32 : 0.26 + r() * 0.04, 0.4, 0.26 + r() * 0.1);
      bfTrees.push({ x, z, pine: isPine, idx: isPine ? ip : ir, m: o.matrix.clone(), tm, ti, tr: 0.45 * s, r: 1.85 * s, y0: y + (isPine ? 1.4 : 1.5) * s, y1: y + (isPine ? 6.1 : 5.2) * s });
      if (isPine) { bfPine.setMatrixAt(ip, o.matrix); bfPine.setColorAt(ip++, tc); } else { bfRound.setMatrixAt(ir, o.matrix); bfRound.setColorAt(ir++, tc); }
    }
  }
  bfPine.count = ip; bfRound.count = ir; bfTrunk.count = it;
  for (const m of [bfPine, bfRound, bfTrunk]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
}
// Karşılaşmanın haritadaki yerine göre meydan ve rastgele hava
function pickBattlefield(kind, tg, isSiege) {
  const P = worldState.parties[0];
  const x = tg.x ?? P.x, z = tg.z ?? P.z, mx = (x + P.x) / 2, mz = (z + P.z) / 2;
  let k = 'ova';
  if (!isSiege) {
    const ridge = Math.max(0, Math.sin(mx * 0.0062 + 1.3) * Math.cos(mz * 0.0071 - 0.4));
    if (nearRiver(mx, mz, 24) || nearRiver(x, z, 24)) k = 'dere';
    else if (inForest(mx, mz) || inForest(x, z)) k = 'orman';
    else if (ridge > 0.45 || HW(mx, mz) > 7) k = 'tepe';
  }
  // Tepe, saldırıyı karşılayan tarafındadır: düşman peşimizdeyse yükseklik bizde
  const chasing = kind === 'lord' ? tg.st === 'chase' : tg.aiState === 'CHASE';
  const r = Math.random();
  const w = r < 0.55 ? 'acik' : r < 0.73 ? 'yagmur' : r < 0.87 ? 'sis' : 'gece';
  BF = { k, sd: chasing ? -1 : 1, w, se: 1 + Math.floor(Math.random() * 9) };
}
// Arazi hızı: orman ve dere yavaşlatır, yokuş yukarı ağır gidilir
function terrainSlow(u, px, pz) {
  const dx = u.x - px, dz = u.z - pz, d2 = dx * dx + dz * dz;
  if (d2 < 1e-8) return;
  let f = 1;
  if (bfForest(u.x, u.z)) f *= u.mounted ? 0.6 : 0.8;
  if (bfWater(u.x, u.z)) f *= bfFord(u.x) ? 0.9 : (u.mounted ? 0.55 : 0.6);
  const slope = (H(u.x, u.z) - H(px, pz)) / Math.sqrt(d2);
  if (slope > 0.15) f *= clamp(1 - (slope - 0.15) * 0.9, 0.7, 1);
  if (f < 1) { u.x = px + dx * f; u.z = pz + dz * f; }
}

// 1.2.1: meydana çimen tutamları ve kır çiçekleri, gökyüzüne bulutlar
function buildGrassAndClouds(r) {
  const o = new THREE.Object3D(), c = new THREE.Color();
  const tuft = mergeGeos([[new THREE.ConeGeometry(0.09, 0.55, 3), 0, 0.27, 0], [new THREE.ConeGeometry(0.08, 0.45, 3), 0.12, 0.22, 0.05], [new THREE.ConeGeometry(0.08, 0.4, 3), -0.1, 0.2, -0.06]]);
  const NG = isTouch ? 2400 : 4800;
  const grass = new THREE.InstancedMesh(tuft, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true }), NG);
  let n = 0;
  for (let k = 0; k < NG * 3 && n < NG; k++) {
    const x = (r() - 0.5) * 190, z = (r() - 0.5) * 190;
    if (Math.abs(z - roadZ(x)) < 3.4 || Math.abs(x - 10 * Math.sin(z * 0.025)) < 3) continue;
    const s = 0.55 + r() * 0.65;
    o.position.set(x, H(x, z) - 0.05, z); o.rotation.set((r() - 0.5) * 0.3, r() * TAU, (r() - 0.5) * 0.3); o.scale.set(s, s * (0.8 + r() * 0.6), s); o.updateMatrix();
    grass.setMatrixAt(n, o.matrix);
    c.setHSL(0.2 + r() * 0.07, 0.45 + r() * 0.15, 0.3 + r() * 0.14); grass.setColorAt(n++, c);
  }
  grass.count = n; grass.userData.off = -0.05; grassGroup.add(grass);
  const NF = isTouch ? 220 : 420, FC = [0xf7fafc, 0xf6e05e, 0xb794f4, 0xfc8181, 0xfbd38d];
  const flow = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.11, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, flatShading: true }), NF);
  n = 0;
  for (let k = 0; k < NF * 3 && n < NF; k++) {
    const x = (r() - 0.5) * 180, z = (r() - 0.5) * 180;
    if (Math.abs(z - roadZ(x)) < 3.6) continue;
    o.position.set(x, H(x, z) + 0.32, z); o.rotation.set(0, 0, 0); o.scale.setScalar(0.8 + r() * 0.7); o.updateMatrix();
    flow.setMatrixAt(n, o.matrix); c.setHex(FC[Math.floor(r() * FC.length)]); flow.setColorAt(n++, c);
  }
  flow.count = n; flow.userData.off = 0.32; grassGroup.add(flow);

  // Bulutlar: yassı, yumuşak topaklar; sis etkilemez
  const cm = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x8a96a8, flatShading: true, fog: false });
  const cg = new THREE.IcosahedronGeometry(1, 1);
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * TAU + r() * 0.3, R = 170 + r() * 260, cl = new THREE.Group();
    const puffs = 3 + Math.floor(r() * 4);
    for (let j = 0; j < puffs; j++) {
      const m = new THREE.Mesh(cg, cm), s = 9 + r() * 10;
      m.position.set((j - puffs / 2) * 11 + r() * 5, r() * 4, (r() - 0.5) * 9);
      m.scale.set(s * 1.3, s * 0.55, s); cl.add(m);
    }
    cl.position.set(Math.sin(a) * (R + 90), 100 + r() * 50, Math.cos(a) * (R + 90)); cl.rotation.y = r() * TAU;
    cloudGroup.add(cl);
  }
}

function buildEnvironment() {
  // Gökyüzü Kubbesi
  const sg = new THREE.SphereGeometry(750, 24, 12);
  const sc = [], top = new THREE.Color(0x4a82c4), hor = new THREE.Color(0xe2ecef), mid = new THREE.Color(0x8db6dc), c = new THREE.Color();
  for (let i = 0; i < sg.attributes.position.count; i++) {
    const y = sg.attributes.position.getY(i) / 750;
    // 1.2.1: ufuktan tepeye üç tonlu gökyüzü
    if (y < 0.25) c.copy(hor).lerp(mid, clamp(y / 0.25, 0, 1)); else c.copy(mid).lerp(top, clamp((y - 0.25) / 0.5, 0, 1));
    sc.push(c.r, c.g, c.b);
  }
  sg.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3));
  skyDome = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  scene.add(skyDome);

  // Geniş 520x520 Arazi Zemini
  const S = 520, N = 180;
  const tg = new THREE.PlaneGeometry(S, S, N, N); tg.rotateX(-Math.PI / 2);
  const p = tg.attributes.position, cols = [], r = rng(19);
  terrainOrigY = new Float32Array(p.count);
  const g1 = new THREE.Color(0x67863a), g2 = new THREE.Color(0x8ea24c), dirt = new THREE.Color(0x9c8458), rockC = new THREE.Color(0x7d7a6c);
  const dry = new THREE.Color(0xb3a95c), lush = new THREE.Color(0x4f7330);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = H(x, z);
    p.setY(i, y);
    terrainOrigY[i] = y;
    c.copy(g1).lerp(g2, clamp(0.5 + 0.4 * Math.sin(x * 0.06) * Math.cos(z * 0.07) + (r() - 0.5) * 0.35, 0, 1));
    // 1.2.1: geniş çayır lekeleri (sararmış ve koyu yeşil alanlar)
    const patch = Math.sin(x * 0.021 + 1.7) * Math.cos(z * 0.018 - 0.6) + 0.5 * Math.sin((x + z) * 0.043);
    if (patch > 0.55) c.lerp(dry, clamp((patch - 0.55) * 1.4, 0, 0.55));
    else if (patch < -0.6) c.lerp(lush, clamp((-patch - 0.6) * 1.4, 0, 0.5));
    const rd = Math.abs(z - roadZ(x));
    const rd2 = Math.abs(x - 10 * Math.sin(z * 0.025));
    if (rd < 3.6 || rd2 < 3.2) c.lerp(dirt, 0.72);
    if (y > 8) c.lerp(rockC, clamp((y - 8) / 6, 0, 0.75));
    cols.push(c.r, c.g, c.b);
  }
  tg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  tg.computeVertexNormals();
  terrainMesh = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 }));
  terrainMesh.receiveShadow = true; seasonMat(terrainMesh.material, 'g'); dogaTerrMat(terrainMesh.material); // 1.57.0, 1.73.0
  terrainMesh.name = 'TERRAIN';
  battleEnvGroup.add(terrainMesh);
  buildGrassAndClouds(rng(77));

  // Ağaçlar & Kayalar (Geniş haritaya dağıtılmış)
  const pine = new THREE.InstancedMesh(PINE_G, M(0x3f6b3a), 320);
  const round = new THREE.InstancedMesh(ROUND_G, M(0x5b8a3c), 240);
  const trunk = new THREE.InstancedMesh(CYL(0.17, 0.27, 2.3, 6), mat.wood, 560);
  const rocks = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), M(0x8b877a), 120);
  for (const m of [pine, round, trunk, rocks]) { m.castShadow = true; m.receiveShadow = true; battleEnvGroup.add(m); }
  seasonMat(pine.material, 'p'); seasonMat(round.material, 'r'); // 1.57.0
  fieldScatter = [pine, round, trunk, rocks]; // 1.36.1: kuşatmada gizlenir (arazi düzleşince havada kalıyordu)
  const o = new THREE.Object3D(); const tc = new THREE.Color();
  let ip = 0, ir = 0, it = 0, ik = 0;

  const farFromSettle = (x, z) => {
    if (Math.hypot(x, z) < 92) return false; // 1.56: meydanın içinde dağınık ağaç yok (görüşü kapatıyordu)
    return Math.abs(z - roadZ(x)) > 4.5;
  };

  for (let n = 0; n < 4500 && (ip < 320 || ir < 240); n++) {
    const x = (r() - 0.5) * 470, z = (r() - 0.5) * 470;
    if (!farFromSettle(x, z)) continue;
    const y = H(x, z), s = 0.8 + r() * 0.7, isPine = r() < 0.55;
    if (isPine ? ip >= 320 : ir >= 240) continue;
    o.position.set(x, y + 1.0 * s, z); o.rotation.set(0, r() * TAU, 0); o.scale.setScalar(s); o.updateMatrix(); trunk.setMatrixAt(it++, o.matrix);
    o.position.y = y + (isPine ? 3.7 : 3.3) * s; o.updateMatrix();
    tc.setHSL(isPine ? 0.32 : 0.26 + r() * 0.04, 0.4, 0.28 + r() * 0.1);
    if (isPine) { pine.setMatrixAt(ip, o.matrix); pine.setColorAt(ip++, tc); } else { round.setMatrixAt(ir, o.matrix); round.setColorAt(ir++, tc); }
  }
  pine.count = ip; round.count = ir; trunk.count = it;

  for (let n = 0; n < 900 && ik < 120; n++) {
    const x = (r() - 0.5) * 460, z = (r() - 0.5) * 460;
    if (!farFromSettle(x, z)) continue;
    const s = 0.5 + r() * r() * 2.5;
    o.position.set(x, H(x, z) + s * 0.25, z); o.rotation.set(r() * 3, r() * 3, r() * 3);
    o.scale.set(s * (0.8 + r() * 0.5), s * 0.7, s); o.updateMatrix();
    rocks.setMatrixAt(ik++, o.matrix);
  }
  rocks.count = ik;
  for (const m of fieldScatter) { // 1.90.0: ilk yerleri ve ilk zemin yükseklikleri (dereli meydanda yeniden oturtmak için)
    const O = m.userData.orj = Float32Array.from(m.instanceMatrix.array); m.userData.yer = Float32Array.from({ length: m.count }, (_, i) => H(O[i * 16 + 12], O[i * 16 + 14]));
  }

  // Ufuk Dağları Halkası
  const hill = new THREE.InstancedMesh(CONE(1, 1, 6), M(0x6d7f62), 48);
  for (let i = 0; i < 48; i++) {
    const a = i / 48 * TAU + r() * 0.1, R = 320 + r() * 60, s = 55 + r() * 55;
    o.position.set(Math.sin(a) * R, s * 0.3 - 8, Math.cos(a) * R);
    o.rotation.set(0, r() * 3, 0); o.scale.set(s * 1.4, s * 0.85, s * 1.4); o.updateMatrix();
    hill.setMatrixAt(i, o.matrix);
  }
  battleEnvGroup.add(hill); battleHills = hill;

  // Meydan Savaşı Sancakları
  for (const team of [0, 1]) {
    const z = team ? 80 : -80, x = 0, y = H(x, z); // 1.56: meydanın dışında (arazi değişse de yere oturur)
    battleDecorGroup.add(mesh(CYL(0.07, 0.09, 6, 6), mat.wood, x, y + 3, z));
    battleDecorGroup.add(mesh(CONE(0.14, 0.3, 6), mat.gold, x, y + 6.15, z));
    const cg = new THREE.PlaneGeometry(2.2, 1.4, 10, 2);
    cg.translate(1.1, 0, 0);
    const cloth = new THREE.Mesh(cg, team ? new THREE.MeshStandardMaterial({ color: 0xa83232, side: THREE.DoubleSide, roughness: 0.9 }) : flagMat(0)); // 1.25: bizim tarafta hanedan sancağı
    cloth.position.set(x + 0.08, y + 5.2, z); cloth.castShadow = true; battleDecorGroup.add(cloth);
    cloth.userData.base = Float32Array.from(cg.attributes.position.array);
    flags.push(cloth);
  }

  // Dünya Haritası Yerleşkeleri (Şehirler, Kaleler, Köyler)
  for (const s of SETTLEMENTS) {
    const rMat = mat.roofK[s.owner] || mat.roofRed;
    let model = makeWorldSettlementModel(s); // 1.46: Blender modeli (sancak ve renk şeridi modelin içinde)
    if (!model) {
      if (s.type === 'city') model = makeCityMesh(rMat, s);
      else if (s.type === 'castle') model = makeCastleMesh(rMat, s);
      else model = makeVillageMeshS(s);
      if (s.type !== 'village') addSettleFlag(s, model);
    }
    model.position.set(s.x + (model.userData.dx || 0), model.userData.y0 ?? HW(s.x, s.z), s.z + (model.userData.dz || 0));
    worldDecorGroup.add(model);
    s.mesh = model;
  }
  buildWorldTerrain();

  const ringGeo = new THREE.RingGeometry(1.1, 1.65, 22);
  ringGeo.rotateX(-Math.PI / 2);
  worldTargetRing = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide }));
  worldDecorGroup.add(worldTargetRing);

  buildSiegeStructures();
}

// Dünya haritası 8 x 8 parçaya bölünür; yalnızca kameraya yakın parçalar çizilir
const worldChunks = [];
function buildWorldTerrain() {
  const CS = 192, NCH = 16, SEG = 32; // 1.38: -1536 .. +1536 arası 16 x 16 parça
  // 1.41 Adım 3: Dikişsiz tekrar eden FBM piksel zemin detay dokusu (flatShading: true açıkken gösterim)
  const gTex = (() => {
    const S = 256, c2 = document.createElement('canvas'); c2.width = c2.height = S;
    const g = c2.getContext('2d'), img = g.createImageData(S, S), d = img.data;
    const pNoise = (u, v, per, seed) => {
      const x = u * per, y = v * per;
      const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
      const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
      const x0 = ((ix % per) + per) % per, x1 = (x0 + 1) % per;
      const y0 = ((iy % per) + per) % per, y1 = (y0 + 1) % per;
      const a = _h2(x0 + seed, y0 + seed * 3), b = _h2(x1 + seed, y0 + seed * 3);
      const c = _h2(x0 + seed, y1 + seed * 3), e = _h2(x1 + seed, y1 + seed * 3);
      return a + (b - a) * ux + (c - a) * uy + (a - b - c + e) * ux * uy;
    };
    for (let py = 0; py < S; py++) for (let px = 0; px < S; px++) {
      const u = px / S, v = py / S;
      const n = pNoise(u, v, 8, 11) * 0.42 + pNoise(u, v, 16, 37) * 0.28 + pNoise(u, v, 32, 73) * 0.18 + pNoise(u, v, 64, 131) * 0.12;
      const grain = (_h2(px + 911, py + 419) - 0.5) * 0.08;
      const lum = clamp(216 + (n - 0.5) * 44 + grain * 40, 185, 252) | 0;
      const k = (py * S + px) * 4;
      d[k] = lum; d[k + 1] = lum; d[k + 2] = Math.max(0, lum - 3); d[k + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c2);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.repeat.set(6, 6);
    return t;
  })();
  const tMat = new THREE.MeshStandardMaterial({
    vertexColors: true, map: gTex, bumpMap: gTex, bumpScale: 0.14, flatShading: false, roughness: 0.98
  });
  // 1.41 Adım 2: Biyoma göre ağaç & kaya malzemeleri ve düşük poligonlu tür geometrileri
  const pineM = M(0xffffff), roundM = M(0xffffff), cypM = M(0xffffff), palmM = M(0xffffff), rockBiomeM = M(0xffffff);
  const snowPineM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true });
  seasonMat(tMat, 'g'); seasonMat(pineM, 'p'); seasonMat(roundM, 'r'); seasonMat(cypM, 'p'); seasonMat(palmM, 'p'); // 1.57.0: mevsim rengi
  const pineG = PINE_G, roundG = ROUND_G, trunkG = CYL(0.17, 0.27, 2.3, 6), rockG = new THREE.IcosahedronGeometry(1, 0);
  // Karlı çam (alt dallar koyu ladin, üst/uç kısımlar karlı)
  const snowPineG = (() => {
    const g = PINE_G.clone(), p = g.attributes.position, n = g.attributes.normal, col = [];
    const dark = new THREE.Color(0x2d4a3a), snow = new THREE.Color(0xe4edf2), tmp = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), ny = n.getY(i);
      const k = clamp((y + 0.6) / 2.6, 0, 1) * 0.65 + clamp(ny, 0, 1) * 0.55;
      tmp.copy(dark).lerp(snow, _sstep(0.45, 0.85, k));
      col.push(tmp.r, tmp.g, tmp.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return g;
  })();
  // Akdeniz selvisi (Arion): ince uzun koyu yeşil silüet
  const cypressG = mergeGeos([
    [new THREE.ConeGeometry(0.85, 3.6, 6), 0, 0.4, 0],
    [new THREE.ConeGeometry(0.62, 2.8, 6), 0, 1.9, 0]
  ]);
  // Çöl palmiyesi (Safarid): 6 yana açılan düşük poligonlu yaprak
  const palmG = (() => {
    const parts = [];
    for (let k = 0; k < 6; k++) {
      const a = k * TAU / 6, f = new THREE.ConeGeometry(0.42, 2.3, 4);
      f.rotateZ(-1.18); f.translate(0.95, 0.12, 0); f.rotateY(a);
      parts.push([f, 0, 0, 0]);
    }
    return mergeGeos(parts);
  })();
  // 1.41 Adım 1: 5 krallık biyom paleti [Kayra, Safarid, Arion, Severia, Valen]
  const BM_A = [new THREE.Color(0x918d47), new THREE.Color(0xd2b16e), new THREE.Color(0x70853b), new THREE.Color(0x9ca9a4), new THREE.Color(0x557630)];
  const BM_B = [new THREE.Color(0xb6a357), new THREE.Color(0xbe9350), new THREE.Color(0x949e50), new THREE.Color(0xdbe4ea), new THREE.Color(0x6e8f3e)];
  const BM_F = [new THREE.Color(0x59622e), new THREE.Color(0x6b7f3a), new THREE.Color(0x466128), new THREE.Color(0x4a6050), new THREE.Color(0x365221)];
  const BM_R = [new THREE.Color(0x827762), new THREE.Color(0x9e7b52), new THREE.Color(0xa89f8c), new THREE.Color(0x5d6670), new THREE.Color(0x757268)];
  const BM_D = [new THREE.Color(0x9e8455), new THREE.Color(0xb48e58), new THREE.Color(0xa68e62), new THREE.Color(0x7c786e), new THREE.Color(0x8c7550)];
  // 1.43: izohips renk basamakları (metre, renk)
  const ELEV_COL = [[0, 0x5f8f3c], [150, 0x7d9d47], [280, 0x98a356], [420, 0xaca463], [560, 0xb09468], [720, 0x9a7d5c], [900, 0x86725f], [1100, 0x7a6d63]].map(([m, h]) => [m, new THREE.Color(h)]);
  const hillRockC = new THREE.Color(0x857d74);
  const tVarK = (a, b) => clamp(a * 0.72 + b * 0.28, 0, 1);
  const elevCol = (out, m) => {
    if (m <= ELEV_COL[0][0]) return out.copy(ELEV_COL[0][1]);
    for (let i = 0; i < ELEV_COL.length - 1; i++) if (m < ELEV_COL[i + 1][0]) return out.copy(ELEV_COL[i][1]).lerp(ELEV_COL[i + 1][1], (m - ELEV_COL[i][0]) / (ELEV_COL[i + 1][0] - ELEV_COL[i][0]));
    return out.copy(ELEV_COL[ELEV_COL.length - 1][1]);
  };
  const snowC = new THREE.Color(0xdce5ec), bedC = new THREE.Color(0x9e9068), lushC = new THREE.Color(0x487d32), oasisC = new THREE.Color(0x4f8a36);
  const c = new THREE.Color(), rkC = new THREE.Color(), flC = new THREE.Color(), drC = new THREE.Color(), tc = new THREE.Color(), o = new THREE.Object3D();
  const mix5 = (out, arr, w) => out.setRGB(
    arr[0].r * w[0] + arr[1].r * w[1] + arr[2].r * w[2] + arr[3].r * w[3] + arr[4].r * w[4],
    arr[0].g * w[0] + arr[1].g * w[1] + arr[2].g * w[2] + arr[3].g * w[3] + arr[4].g * w[4],
    arr[0].b * w[0] + arr[1].b * w[1] + arr[2].b * w[2] + arr[3].b * w[3] + arr[4].b * w[4]
  );
  const nearSettle = (x, z, r) => SETTLEMENTS.some(s => Math.hypot(x - s.x, z - s.z) < r + (s.type === 'city' ? 16 : s.type === 'castle' ? 6 : 6));
  for (let cx = 0; cx < NCH; cx++) for (let cz = 0; cz < NCH; cz++) {
    const ox = -1536 + CS / 2 + cx * CS, oz = -1536 + CS / 2 + cz * CS;
    const tg = new THREE.PlaneGeometry(CS, CS, SEG, SEG); tg.rotateX(-Math.PI / 2); tg.translate(ox, 0, oz);
    const p = tg.attributes.position, cols = [], r = rng(500 + cx * 13 + cz);
    for (let i = 0; i < p.count; i++) p.setY(i, HW(p.getX(i), p.getZ(i)));
    tg.computeVertexNormals();
    const nor = tg.attributes.normal;
    // 1.41.2: Parça sınırlarında dikiş izi kalmasın diye kesintisiz yükseklik eğimi normalleri
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const gx = HW(x - 3, z) - HW(x + 3, z), gz = HW(x, z - 3) - HW(x, z + 3), gy = 6;
      const gl = Math.hypot(gx, gy, gz) || 1;
      nor.setXYZ(i, gx / gl, gy / gl, gz / gl);
    }
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = p.getY(i);
      const w = worldBiome(x, z), m = izoM(x, z);
      const n1 = fbm2(x * 0.0085 + 7.3, z * 0.0085 - 4.1, 3);
      const n2 = fbm2(x * 0.028 - 2.1, z * 0.028 + 5.7, 2);
      // 1.43: zemin rengi izohips yüksekliğine göre (vadi yeşil → kuru ot → toprak → kaya), krallık tonu hafif
      const mm = m + (n1 - 0.5) * 110 + (n2 - 0.5) * 40;
      elevCol(c, mm);
      // Krallık kimliği: Valen gür yeşil, Arion zeytin, Kayra bozkır, Safarid kum, Severia ayaz — ova ve tepelerde belirgin
      mix5(tc, BM_A, w); mix5(drC, BM_B, w); tc.lerp(drC, tVarK(n1, n2));
      c.lerp(tc, (0.55 + (r() - 0.5) * 0.04) * (1 - _sstep(650, 950, m)));
      // Orman altı koyulaştırma
      const fnV = forestN(x, z), fnY = _sstep(-0.03, 0.06, fnV - 0.05 * w[4] - ormanEsik(m)); // 1.90.0: koyu zemin tam ağaçların olduğu yerde
      if (fnY > 0 && w[1] < 0.55) {
        mix5(flC, BM_F, w);
        c.lerp(flC, fnY * 0.62 * (1 - w[1] * 0.7));
      }
      // Nehir yatağı ve kıyı yeşilliği
      const rq = rivQ(x, z);
      if (rq) {
        const e = rq.d - rq.w / 2;
        if (e < 2.6) c.lerp(bedC, 0.78);
        else if (e < 18) c.lerp(w[1] > 0.35 ? oasisC : lushC, (1 - (e - 2.6) / 15.4) * 0.45);
      }
      // Dik yamaçta çıplak kaya
      const ny = clamp(nor.getY(i), 0, 1), slope = Math.sqrt(Math.max(0, 1 - ny * ny));
      // Dağ başları çıplak, katmanlı kaya
      const rockK = Math.max(_sstep(0.28, 0.58, slope) * 0.75, _sstep(760, 960, mm));
      if (rockK > 0.01) { mix5(rkC, BM_R, w); rkC.lerp(hillRockC, 0.5); tc.copy(rkC).multiplyScalar(0.8 + 0.34 * fbm2(x * 0.035 + y * 0.06, z * 0.035 - y * 0.05, 2)); c.lerp(tc, rockK); }
      // Kuzeydoğu (Severia) karlı: ovada ince kar, yükseklerde kalın; dik kaya yüzü açık kalır
      if (w[3] > 0.02) c.lerp(snowC, w[3] * clamp(0.32 + 0.68 * _sstep(420, 820, mm), 0, 1) * (1 - _sstep(0.5, 0.8, slope) * 0.55) * 0.92);
      cols.push(c.r, c.g, c.b);
    }
    tg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    const tm = new THREE.Mesh(tg, tMat); tm.receiveShadow = true; tm.name = 'WTERRAIN';
    const grp = new THREE.Group(); grp.add(tm);
    const pines = [], snowPines = [], rounds = [], cypresses = [], palms = [], rocksL = [];
    for (let n = 0; n < 470; n++) {
      const x = ox + (r() - 0.5) * CS, z = oz + (r() - 0.5) * CS;
      if (Math.max(Math.abs(x), Math.abs(z)) > 1340 || nearSettle(x, z, 13) || nearRiver(x, z, 4) || inMountain(x, z, 4)) continue;
      const w = worldBiome(x, z), nearRiv = nearRiver(x, z, 36);
      // Safarid çölü: açık kumda ağaç yok, yalnız ırmak/vaha kenarında palmiye
      if (w[1] > 0.45) {
        const oasisOk = nearRiv ? (r() < 0.2) : false;
        if (!oasisOk) continue;
        palms.push([x, z, 0.85 + r() * 0.65, r() * TAU, r(), w[1]]);
        continue;
      }
      // 1.90.0: ağaç yalnız ormanlıkta (inForest): dışarısı açık ova/bozkır, tek tük ağaç da yok
      // 1.43: tepe yamaçları (300–800 m) çam ve meşeyle kaplı; dağlar kel kalmaz
      const ok = ormanK(x, z); if (ok <= 0) continue;
      if (r() > clamp(0.6 + ok * 8, 0, 0.97)) continue; // kenarda seyrek, içeride sık
      // Kayra bozkırı: orman koruları biraz daha havadar
      if (w[0] > 0.45 && !nearRiv && r() < 0.2) continue;
      const sc = 0.8 + r() * 0.7, rot = r() * TAU, rr = r();
      if (w[3] > 0.42) {
        // Severia kuzeyi: çoğunlukla karlı çam
        (r() < 0.78 ? snowPines : pines).push([x, z, sc * 1.08, rot, rr, 3]);
      } else if (w[2] > 0.42) {
        // Arion Akdeniz: selvi + zeytin/geniş yapraklı
        const roll = r();
        if (roll < 0.46) cypresses.push([x, z, sc * 1.05, rot, rr, 2]);
        else if (roll < 0.88) rounds.push([x, z, sc * 0.95, rot, rr, 2]);
        else pines.push([x, z, sc, rot, rr, 2]);
      } else if (w[0] > 0.42) {
        // Kayra bozkırı: sıcak zeytin-sarımsı step ağaçları
        (r() < 0.65 ? rounds : pines).push([x, z, sc * 0.92, rot, rr, 0]);
      } else {
        // Valen (Orta Avrupa): gür çam + meşe karma ormanı
        (r() < 0.52 ? pines : rounds).push([x, z, sc * 1.04, rot, rr, 4]);
      }
    }
    for (let n = 0; n < 26; n++) {
      const x = ox + (r() - 0.5) * CS, z = oz + (r() - 0.5) * CS;
      if (nearSettle(x, z, 12) || nearRiver(x, z, 3)) continue;
      const w = worldBiome(x, z), mqR = mtnQuery(x, z);
      const onMtnFoot = mqR.foot > 0.14 || izoM(x, z) > 640; // 1.43: dağ yamacında ve başında büyük kayalar
      // Dağ eteklerinde ve geçit kenarlarında daha sık büyük kayalıklar
      if (n >= 12 && !onMtnFoot) continue;
      if (n >= 10 && n < 12 && w[1] < 0.35 && w[3] < 0.35 && !onMtnFoot) continue;
      const sc = onMtnFoot ? (0.9 + r() * r() * 3.4) : (0.55 + r() * r() * 2.5);
      rocksL.push([x, z, sc, r() * 3, r() * 3, w[0], w[1], w[2], w[3], w[4]]);
    }
    const trees = pines.length + snowPines.length + rounds.length + cypresses.length + palms.length, treeRefs = []; // 1.38: kamp kurulunca ağaç kaldırmak için
    if (trees) {
      const trunk = new THREE.InstancedMesh(trunkG, mat.wood, trees);
      let ti = 0;
      const species = [
        [pines, pineG, pineM, 3.7, 1.0, 'pine'],
        [snowPines, snowPineG, snowPineM, 3.7, 1.0, 'snow'],
        [rounds, roundG, roundM, 3.3, 1.0, 'round'],
        [cypresses, cypressG, cypM, 2.2, 0.75, 'cypress'],
        [palms, palmG, palmM, 3.6, 1.65, 'palm']
      ];
      for (const [list, g, mt, crownH, trunkSy, kind] of species) {
        if (!list.length) continue;
        const im = new THREE.InstancedMesh(g, mt, list.length);
        list.forEach(([x, z, s, rot, rr, bk], i) => {
          const y = HW(x, z);
          const tsx = kind === 'palm' ? s * 0.72 : (kind === 'cypress' ? s * 0.75 : s);
          o.position.set(x, y + 1.0 * s * trunkSy, z); o.rotation.set(0, rot, 0); o.scale.set(tsx, s * trunkSy, tsx); o.updateMatrix();
          treeRefs.push([x, z, trunk, ti, im, i]); trunk.setMatrixAt(ti++, o.matrix);
          o.position.y = y + crownH * s; o.scale.setScalar(s); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
          if (kind !== 'snow') {
            if (kind === 'pine') tc.setHSL(bk === 3 ? 0.42 + rr * 0.04 : 0.32 + rr * 0.03, bk === 3 ? 0.28 : 0.38, 0.22 + rr * 0.09);
            else if (kind === 'cypress') tc.setHSL(0.31 + rr * 0.04, 0.36, 0.19 + rr * 0.07);
            else if (kind === 'palm') tc.setHSL(0.25 + rr * 0.05, 0.44, 0.28 + rr * 0.1);
            else if (bk === 0) tc.setHSL(0.17 + rr * 0.07, 0.35, 0.28 + rr * 0.1); // Kayra step
            else if (bk === 2) tc.setHSL(0.22 + rr * 0.05, 0.34, 0.28 + rr * 0.09); // Arion zeytin
            else tc.setHSL(0.26 + rr * 0.04, 0.42, 0.25 + rr * 0.1); // Valen meşe
            im.setColorAt(i, tc);
          }
        });
        im.castShadow = true; grp.add(im);
      }
      trunk.castShadow = true; grp.add(trunk);
    }
    if (rocksL.length) {
      const rk = new THREE.InstancedMesh(rockG, rockBiomeM, rocksL.length);
      rocksL.forEach(([x, z, s, a, b2, w0, w1, w2, w3, w4], i) => {
        const flat = w1 > 0.45 ? 0.52 : 0.7; // çölde daha yassı kumtaşı blokları
        o.position.set(x, HW(x, z) + s * 0.22, z); o.rotation.set(a, b2, a); o.scale.set(s * (w1 > 0.45 ? 1.25 : 1), s * flat, s); o.updateMatrix();
        rk.setMatrixAt(i, o.matrix);
        tc.setRGB(
          BM_R[0].r * w0 + BM_R[1].r * w1 + BM_R[2].r * w2 + BM_R[3].r * w3 + BM_R[4].r * w4,
          BM_R[0].g * w0 + BM_R[1].g * w1 + BM_R[2].g * w2 + BM_R[3].g * w3 + BM_R[4].g * w4,
          BM_R[0].b * w0 + BM_R[1].b * w1 + BM_R[2].b * w2 + BM_R[3].b * w3 + BM_R[4].b * w4
        );
        const shade = 0.88 + ((i * 37) % 10) * 0.025;
        tc.multiplyScalar(shade);
        rk.setColorAt(i, tc);
      });
      rk.castShadow = true; grp.add(rk);
    }
    worldTerrainGroup.add(grp);
    worldChunks.push({ g: grp, t: tm, x: ox, z: oz, trees: treeRefs });
  }
  buildRiverMeshes(rockG, mat.rock);
  worldTerrainGroup.visible = false;
}
// 1.38: bir noktanın çevresindeki dünya ağaçlarını kaldırır (haydut kampı kurulan açıklık)
const ZERO_M = new THREE.Matrix4().makeScale(0, 0, 0);
function clearTreesAt(x, z, r) {
  for (const ch of worldChunks) {
    if (Math.abs(ch.x - x) > 96 + r || Math.abs(ch.z - z) > 96 + r || !ch.trees) continue;
    const dirty = new Set();
    for (const t of ch.trees) {
      if (t[6] || Math.hypot(t[0] - x, t[1] - z) > r) continue;
      t[2].setMatrixAt(t[3], ZERO_M); t[4].setMatrixAt(t[5], ZERO_M); t[6] = 1; dirty.add(t[2]); dirty.add(t[4]);
    }
    for (const m of dirty) m.instanceMatrix.needsUpdate = true;
  }
}
// 1.21: ırmak suyu (geçitlerde açık renkli sığlık), taş köprüler ve geçit taşları
let riverMat = null;
function buildRiverMeshes(rockG, rockM) {
  const wc = new THREE.Color(0x3d7ca3), dc = new THREE.Color(0x2f6a90), fc = new THREE.Color(0x86bfc4), tmp = new THREE.Color();
  const fords = RV.cross.filter(c => c.ford);
  // 1.44: su opak — kolun ağzı ana ırmağın üstüne bindiğinde çift renk ve dikiş çizgisi kalmasın
  riverMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.15, metalness: 0.2, side: THREE.DoubleSide });
  const tribMat = riverMat.clone(); tribMat.polygonOffset = true; tribMat.polygonOffsetFactor = 2; tribMat.polygonOffsetUnits = 4;
  for (const { R, pts, L } of RV.lines) {
    const pos = [], col = [], idx = [];
    // kol: ağza yaklaştıkça rengi ana ırmağın rengine geçer, ucu ana suyun biraz altında kalır (ana su hep üstte çizilir)
    let mw = 0;
    if (R && R.join !== undefined) { const e = pts[pts.length - 1]; let bd = 1e9; for (const m of RV.lines[R.join].pts) { const d = Math.hypot(m.x - e.x, m.z - e.z); if (d < bd) { bd = d; mw = m.w; } } }
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      let tx = b.x - a.x, tz = b.z - a.z;
      const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      const hw = p.w / 2 + 1.8;
      let fk = 0;
      for (const f of fords) fk = Math.max(fk, clamp(1 - Math.hypot(f.x - p.x, f.z - p.z) / 16, 0, 1));
      const mk = mw ? clamp(1 - (L - p.s) / 45, 0, 1) : 0, cw = p.w + (mw - p.w) * mk;
      tmp.copy(wc).lerp(dc, clamp((cw - 9) / 12, 0, 1)).lerp(fc, fk * 0.85);
      const y = p.y - (mw && i === pts.length - 1 ? 0.3 : 0);
      pos.push(p.x - tz * hw, y, p.z + tx * hw, p.x + tz * hw, y, p.z - tx * hw);
      col.push(tmp.r, tmp.g, tmp.b, tmp.r, tmp.g, tmp.b);
      if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mw ? tribMat : riverMat); m.receiveShadow = true;
    worldTerrainGroup.add(m);
  }
  // 1.44: Köprüler — kısa, kemerli taş köprü: suyun üstünde 1-3 kemer, aralarda su kesen ayaklar,
  // kambur kaldırım güverte, iki yanda taş korkuluk, kıyıda toprağa oturan taş ayak (dayanak)
  const BS = { a: [], u: [] }, BD = { a: [], u: [] }, BC = { a: [], u: [] };
  for (const c of RV.cross) {
    if (c.ford) continue;
    const lx = c.dz, lz = -c.dx, W = 2.3, PW = 0.45, PH = 0.85, OW = W + PW;
    const wy = c.y - 1.45, bed = wy - 2.6, A = c.w / 2 + 0.8, n = Math.max(1, Math.round(2 * A / 10)), sp = 2 * A / n, half = sp / 2 - 0.6;
    const Pend = Math.min(c.S + 1.2, c.hl - 0.3);
    const P = (al, lat, y) => [c.x + c.dx * al + lx * lat, y, c.z + c.dz * al + lz * lat];
    const top = al => bridgeTop(c, al);
    const gH = (al, lat) => { const p = P(al, lat, 0); return HW(p[0], p[2]); };
    const ground = al => Math.min(gH(al, OW), gH(al, -OW), gH(al, 0));
    const under = al => {
      const a = Math.abs(al);
      if (a > A) return Math.min(ground(al), wy) - 1.2;
      const k = clamp(Math.floor((al + A) / sp), 0, n - 1), ak = -A + sp * (k + 0.5), t = (al - ak) / half;
      if (Math.abs(t) > 1) return bed;
      const sprY = wy - 0.3, crown = top(ak) - 0.7;
      return sprY + (crown - sprY) * Math.sqrt(1 - t * t);
    };
    const quad = (G, p0, p1, p2, p3, u0, u1, u2, u3) => { G.a.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3); G.u.push(...u0, ...u1, ...u2, ...u0, ...u2, ...u3); };
    // istasyonlar: her 0,5 m + kemer ve korkuluk kırılma noktaları (dik yüzler keskin kalsın)
    const stn = [];
    for (let al = -c.hl; al <= c.hl + 1e-6; al += 0.5) stn.push(al);
    for (let k = 0; k < n; k++) { const ak = -A + sp * (k + 0.5); for (const e of [-1, 1]) stn.push(ak + e * half, ak + e * (half + 0.01)); }
    for (const e of [-1, 1]) stn.push(e * A, e * (A + 0.01), e * Pend, e * (Pend + 0.01));
    const S = [...new Set(stn.filter(a => a >= -c.hl && a <= c.hl).map(a => Math.round(a * 1000) / 1000))].sort((a, b) => a - b);
    const ptop = al => Math.abs(al) <= Pend ? top(al) + PH : top(al);
    for (let i = 0; i < S.length - 1; i++) {
      const a0 = S[i], a1 = S[i + 1], t0 = top(a0), t1 = top(a1), b0 = under(a0), b1 = under(a1);
      // kaldırım güverte (tam genişlik)
      quad(BC, P(a0, -OW, t0 + 0.03), P(a0, OW, t0 + 0.03), P(a1, OW, t1 + 0.03), P(a1, -OW, t1 + 0.03), [a0 / 3, -OW / 3], [a0 / 3, OW / 3], [a1 / 3, OW / 3], [a1 / 3, -OW / 3]);
      // dış yüzler: kemer altından korkuluk tepesine
      for (const sd of [-1, 1]) {
        const q0 = ptop(a0), q1 = ptop(a1);
        quad(BS, P(a0, sd * OW, b0), P(a1, sd * OW, b1), P(a1, sd * OW, q1), P(a0, sd * OW, q0), [a0 / 3, b0 / 3], [a1 / 3, b1 / 3], [a1 / 3, q1 / 3], [a0 / 3, q0 / 3]);
        if (Math.abs(a0) < Pend && Math.abs(a1) <= Pend + 1e-6) {
          // korkuluğun iç yüzü ve üst taşı
          quad(BS, P(a0, sd * W, t0), P(a1, sd * W, t1), P(a1, sd * W, t1 + PH), P(a0, sd * W, t0 + PH), [a0 / 3, t0 / 3], [a1 / 3, t1 / 3], [a1 / 3, (t1 + PH) / 3], [a0 / 3, (t0 + PH) / 3]);
          quad(BD, P(a0, sd * (W - 0.05), t0 + PH), P(a1, sd * (W - 0.05), t1 + PH), P(a1, sd * (OW + 0.05), t1 + PH + 0.08), P(a0, sd * (OW + 0.05), t0 + PH + 0.08), [a0 / 3, 0], [a1 / 3, 0], [a1 / 3, 0.17], [a0 / 3, 0.17]);
        }
      }
      // kemer altı (alt yüz)
      quad(BS, P(a0, -OW, b0), P(a1, -OW, b1), P(a1, OW, b1), P(a0, OW, b0), [a0 / 3, -OW / 3], [a1 / 3, -OW / 3], [a1 / 3, OW / 3], [a0 / 3, OW / 3]);
    }
    // uç yüzler ve korkuluk başları (kare taş baş)
    for (const e of [-1, 1]) {
      const al = e * c.hl, t = top(al), b = under(al);
      quad(BS, P(al, -OW, b), P(al, OW, b), P(al, OW, t), P(al, -OW, t), [-OW / 3, b / 3], [OW / 3, b / 3], [OW / 3, t / 3], [-OW / 3, t / 3]);
      const pa = e * Pend, pt = top(pa);
      for (const sd of [-1, 1]) {
        const x0 = pa - 0.4, x1 = pa + 0.4, i0 = sd * (W - 0.1), o0 = sd * (OW + 0.15), y0 = pt - 0.2, y1 = pt + PH + 0.35;
        quad(BD, P(x0, i0, y0), P(x0, o0, y0), P(x0, o0, y1), P(x0, i0, y1), [0, 0], [0.3, 0], [0.3, 0.45], [0, 0.45]);
        quad(BD, P(x1, i0, y0), P(x1, o0, y0), P(x1, o0, y1), P(x1, i0, y1), [0, 0], [0.3, 0], [0.3, 0.45], [0, 0.45]);
        quad(BD, P(x0, i0, y0), P(x1, i0, y0), P(x1, i0, y1), P(x0, i0, y1), [0, 0], [0.3, 0], [0.3, 0.45], [0, 0.45]);
        quad(BD, P(x0, o0, y0), P(x1, o0, y0), P(x1, o0, y1), P(x0, o0, y1), [0, 0], [0.3, 0], [0.3, 0.45], [0, 0.45]);
        quad(BD, P(x0, i0, y1), P(x1, i0, y1), P(x1, o0, y1), P(x0, o0, y1), [0, 0], [0.3, 0], [0.3, 0.3], [0, 0.3]);
      }
    }
    // kemerlerin arasındaki ayakların iki yanında akıntıyı yaran sivri taş burunlar
    for (let k = 1; k < n; k++) {
      const pa = -A + sp * k, yt = wy + 0.9;
      for (const sd of [-1, 1]) {
        const tip = P(pa, sd * (OW + 1.3), 0), l0 = P(pa - 0.6, sd * OW, 0), l1 = P(pa + 0.6, sd * OW, 0);
        const v = (p, y) => [p[0], y, p[2]];
        quad(BD, v(l0, bed), v(tip, bed), v(tip, yt), v(l0, yt), [0, bed / 3], [0.45, bed / 3], [0.45, yt / 3], [0, yt / 3]);
        quad(BD, v(tip, bed), v(l1, bed), v(l1, yt), v(tip, yt), [0, bed / 3], [0.45, bed / 3], [0.45, yt / 3], [0, yt / 3]);
        BD.a.push(...v(l0, yt), ...v(tip, yt + 0.35), ...v(l1, yt)); BD.u.push(0, 0, 0.2, 0.4, 0.4, 0);
      }
    }
  }
  const bMesh = (G, m) => {
    if (!G.a.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(G.a, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(G.u, 2));
    g.computeVertexNormals();
    const mm = m.clone(); mm.side = THREE.DoubleSide; mm.polygonOffset = false;
    const o = new THREE.Mesh(g, mm); o.castShadow = o.receiveShadow = true;
    worldTerrainGroup.add(o);
  };
  bMesh(BS, mat.stoneT); bMesh(BD, mat.stoneTD); bMesh(BC, mat.cobble);
  // Sığ geçit: suyun içinden geçen yolun iki yanında yassı taşlar
  const rk = [];
  for (const f of fords) for (let al = -f.hl + 2; al <= f.hl - 2; al += 3.2) for (const sd of [-1, 1]) {
    const lx = f.dz, lz = -f.dx, x = f.x + f.dx * al + lx * (f.hw + 0.6) * sd, z = f.z + f.dz * al + lz * (f.hw + 0.6) * sd;
    rk.push([x, z, 0.55 + ((al * 7 + sd) % 3 + 3) % 3 * 0.15]);
  }
  if (rk.length) {
    const im = new THREE.InstancedMesh(rockG, rockM, rk.length), o = new THREE.Object3D();
    rk.forEach(([x, z, sc], i) => { o.position.set(x, Math.max(HW(x, z), (rivQ(x, z) || { y: HW(x, z) }).y) + 0.05, z); o.rotation.set(0, i, 0); o.scale.set(sc * 1.3, sc * 0.45, sc); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    im.castShadow = true;
    worldTerrainGroup.add(im);
  }
}
function updateWorldChunks(cx, cz) {
  const R = 230 + 60 * worldZoom;
  for (const ch of worldChunks) ch.g.visible = Math.hypot(ch.x - cx, ch.z - cz) < R;
}
function setWorldView(on) {
  worldTerrainGroup.visible = on;
  battleEnvGroup.visible = !on;
  const lo = on ? Math.max(0, 0.8 - worldTilt) * 420 : 0; // 1.33: ufka bakınca uzaklar sise gömülmesin
  scene.fog.near = on ? 90 + lo * 0.5 : 110;
  scene.fog.far = on ? 280 + lo : 460;
  if (on && editMode) { scene.fog.near = 20000; scene.fog.far = 40000; } // 1.47: düzenleme modunda sis yok
  applyWeatherLook(on); dayLightReset(); // 1.58.0
}

// 1.47.13: Blender sur takımı (düz sur, kapı binası, kapı kanatları, merdiven). Parçalar ölçeklenip tek geometride birleştirilir.
// Modellerde sur yolu y=4'te: altı yLo ile (sur yolu oyundaki WH'ye oturur), üstü (korkuluk, mazgal) yHi ile ölçeklenir. Dış yüz modelin +z'si.
const KIT_WALL = !!MODELS.Castle_Wall_Straight, KIT_GATE = !!MODELS.Castle_Gatehouse, KIT_DOOR = !!MODELS.Castle_Gate_Doors, KIT_STAIR = !!MODELS.Castle_Stairs_Wall_V2; // 1.62.0: merdivenin yeni sürümü
// 1.47.14: sx < 0 aynalar (üçgen sırası çevrilir); düz surda iç kenardaki alçak taş şerit sur yoluna indirilir (merdiven çıkışları açık kalır)
// 1.70.0: malzemenin kimliği (ad + renk + dokunun küçük özeti): farklı modellerdeki aynı malzeme birleşir, adı aynı dokusu farklı olan birleşmez
const MAT_SIG = new Map();
function matSig(m) {
  let k = MAT_SIG.get(m); if (k) return k;
  k = (m.name || m.uuid) + '|' + (m.color ? m.color.getHexString() : '');
  const im = m.map && m.map.image;
  if (im) try { const c = document.createElement('canvas'); c.width = c.height = 6; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, 6, 6); k += '|' + im.width + '|' + Array.from(x.getImageData(0, 0, 6, 6).data, v => v >> 3).join(''); } catch (e) { k += m.uuid; }
  MAT_SIG.set(m, k); return k;
}
function kitPut(A, key, x, z, ry, sx, sz, yLo, yHi, y0 = 0) {
  const parts = bakeWorldModel(key); if (!parts) return;
  const flat = key === 'Castle_Wall_Straight', mir = sx * sz < 0;
  const c = Math.cos(ry), s = Math.sin(ry), sy = y => y <= 4 ? y * yLo : 4 * yLo + (y - 4) * yHi;
  for (const p of parts) {
    const fl = /Floor/.test(p.mat.name || '') ? 0.025 : 0; // 1.47.15: sur yolu döşemesi gövdenin üst yüzüyle aynı yükseklikteydi (titreme): 2,5 cm yukarıda
    const P = p.geo.attributes.position.array, N = p.geo.attributes.normal.array, n = P.length / 3, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const lx = P[i * 3] * sx, ly = sy(flat && P[i * 3 + 2] < -1.12 && P[i * 3 + 1] > 4 ? 4 : P[i * 3 + 1]), lz = P[i * 3 + 2] * sz;
      pos[i * 3] = x + lx * c + lz * s; pos[i * 3 + 1] = y0 + ly + fl; pos[i * 3 + 2] = z - lx * s + lz * c;
      let nx = N[i * 3] / sx, ny = N[i * 3 + 1] / (P[i * 3 + 1] <= 4 ? yLo : yHi), nz = N[i * 3 + 2] / sz; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      nor[i * 3] = nx * c + nz * s; nor[i * 3 + 1] = ny; nor[i * 3 + 2] = -nx * s + nz * c;
    }
    const k = A.sig ? matSig(p.mat) : p.mat.name || p.mat.uuid; let q = A.get(k); if (!q) A.set(k, q = { mat: p.mat, L: [] });
    let ix = p.geo.index.array; if (mir) { ix = ix.slice(); for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } }
    q.L.push([pos, nor, p.geo.attributes.uv.array, ix]);
  }
}
function kitBuild(A, name, raw) { // raw: malzeme olduğu gibi (sur payı eklenmez)
  const g = new THREE.Group(); g.name = name;
  for (const { mat: m, L } of A.values()) {
    let nv = 0, ni = 0; for (const [p, , , ix] of L) { nv += p.length / 3; ni += ix.length; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let ov = 0, oi = 0;
    for (const [p, n, u, ix] of L) { pos.set(p, ov * 3); nor.set(n, ov * 3); uv.set(u, ov * 2); for (let i = 0; i < ix.length; i++) idx[oi + i] = ix[i] + ov; ov += p.length / 3; oi += ix.length; }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeBoundingSphere();
    const me = new THREE.Mesh(geo, raw ? m : kitMat(m)); me.castShadow = me.receiveShadow = true; g.add(me);
  }
  return g;
}
// 1.47.15: modelde gövde ile aynı düzlemde duran ince parçalar (döşeme, süs taşı, kapak taşları) derinlikte öne çekilir: kamera yürürken parıldamaz
const KIT_MAT = {};
function kitMat(m) {
  const k = m.name || m.uuid; if (KIT_MAT[k]) return KIT_MAT[k];
  const pull = /Floor/.test(k) ? -2 : /Trim/.test(k) ? -1 : 0;
  if (!pull) return (KIT_MAT[k] = m);
  const c = m.clone(); c.polygonOffset = true; c.polygonOffsetFactor = pull; c.polygonOffsetUnits = pull * 2; return (KIT_MAT[k] = c);
}
// x0..x1 arası düz sur (z'de), out: dış yüzün yönü (-1: -z, +1: +z). Parça boyu ~14 m, ölçek aralığı doldurur.
function kitWallX(A, x0, x1, z, out, yLo = SG.WH / 4, sz = SG.WT / 1.4) {
  const n = Math.max(1, Math.round((x1 - x0) / 14.4)), w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) kitPut(A, 'Castle_Wall_Straight', x0 + (i + 0.5) * w, z, out > 0 ? 0 : Math.PI, w / 8, sz, yLo, 0.8);
}
// 1.72.0: modelin taşıyla düz kutu ya da silindir (eski "stoneT" çiziminin yerine): doku yoğunluğu sur modelindeki gibi (~0,42/m)
function kitStone(A, g, mn = 'Mat_Stone_Wall') {
  const src = (bakeWorldModel('Castle_Wall_Straight') || []).find(p => p.mat.name === mn); if (!src) return false;
  const P = g.attributes.position.array, N = g.attributes.normal.array, U = new Float32Array(P.length / 3 * 2), D = 0.42, cyl = g.type === 'CylinderGeometry', q0 = g.attributes.uv.array, R = cyl ? g.parameters.radiusTop : 0;
  for (let i = 0; i < U.length / 2; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], up = Math.abs(N[i * 3 + 1]) > 0.7, sx = Math.abs(N[i * 3]) > 0.7;
    U[i * 2] = (cyl && !up ? q0[i * 2] * TAU * R : up ? x : sx ? z : x) * D; U[i * 2 + 1] = (up ? z : y) * D;
  }
  let q = A.get(mn); if (!q) A.set(mn, q = { mat: src.mat, L: [] }); q.L.push([P, N, U, g.index.array]); return true;
}
const kitBox = (A, x0, x1, y0, y1, z0, z1, mn) => kitStone(A, new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), mn);
const kitCyl = (A, r, y0, y1, x, z, mn) => kitStone(A, new THREE.CylinderGeometry(r, r, y1 - y0, 16).translate(x, (y0 + y1) / 2, z), mn);
// 1.72.0: Blender burcu: taş, tahta ve merdiven hep modelden. Yükseklik: sur yoluna kadar aynı, oda kulenin boyuna göre uzar, korkuluk ölçeklenmez
function kitBurc(A, T) {
  const parts = bakeWorldModel(T.iron && MODELS[T.mk + '_Demir'] ? T.mk + '_Demir' : T.mk); if (!parts) return false;
  const c = T.cs, s = T.sn, k = T.k, m = (T.ry - 7.2) / 4.03, fy = y => y <= 7.2 ? y : y <= 11.23 ? 7.2 + (y - 7.2) * m : T.ry + y - 11.23;
  T.ym = m;
  for (const p of parts) {
    const P = p.geo.attributes.position.array, N = p.geo.attributes.normal.array, n = P.length / 3, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const x = P[i * 3] * k, y = P[i * 3 + 1], z = P[i * 3 + 2] * k; let nx = N[i * 3] / k, ny = N[i * 3 + 1] / (y > 7.2 && y <= 11.23 ? m : 1), nz = N[i * 3 + 2] / k; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      pos[i * 3] = T.x + x * c + z * s; pos[i * 3 + 1] = fy(y); pos[i * 3 + 2] = T.z - x * s + z * c;
      nor[i * 3] = nx * c + nz * s; nor[i * 3 + 1] = ny; nor[i * 3 + 2] = -nx * s + nz * c;
    }
    const key = p.mat.name || p.mat.uuid; let q = A.get(key); if (!q) A.set(key, q = { mat: p.mat, L: [] });
    q.L.push([pos, nor, p.geo.attributes.uv.array, p.geo.index.array]);
  }
  return true;
}
// 1.72.0: ön surdaki burçların kapılarına üstten inen demir parmaklık; biri yaklaşınca kalkar, uzaklaşınca iner (yalnız görüntü, yol kesmez)
function sgGrilles(g) {
  const L = []; if (!MODELS.Castle_Iron_Grille) return;
  const clip = {}; // yukarı kayan parmaklığın lentonun üstünde kalan kısmı çizilmez (duvarın içindeki yuvası)
  for (const { n, p, T } of SG.gl) {
    const k = T.k || 1, m = T.ym || 1, y = SG.WH + 2.5 * m, o = worldModelInstance('Castle_Iron_Grille', mat.metal);
    o.position.set(p[0] - n[0] * 0.16, y - 0.02, p[1] - n[1] * 0.16); o.rotation.y = Math.atan2(n[0], n[1]); o.scale.set(k, m, 1);
    o.traverse(c => { if (c.isMesh) { const key = c.material.uuid + m; c.material = clip[key] || (clip[key] = Object.assign(c.material.clone(), { clippingPlanes: [new THREE.Plane(new THREE.Vector3(0, -1, 0), y + 0.12)] })); } });
    g.add(o); L.push({ o, x: p[0], z: p[1], y: y - 0.02, h: 2.1 * m, v: 1, on: 1 });
  }
  g.userData.gr = L; g.userData.gt = 0; renderer.localClippingEnabled = true;
}
function animGrilles(dt) {
  const g = SG.city ? wallSetT : wallSetC, L = g && g.visible && g.userData.gr; if (!L || !siegeState.active) return;
  // gezintide hep açık (yalnız uçları görünür); kuşatmada kapalı, savunan yaklaşınca kalkar, kırılan açık kalır
  const S = siegeState, near = (q, own, r) => units.some(u => !u.dead && (u.team !== S.at) === own && (u.yOffset || 0) > SG.WH - 0.6 && (u.yOffset || 0) < SG.WH + 1.5 && Math.abs(u.x - q.x) < r && Math.abs(u.z * S.sw - q.z) < r);
  if ((g.userData.gt -= dt) <= 0) { g.userData.gt = 0.15; L.forEach((q, k) => { q.on = S.walk || !grShut(k) || (near(q, true, 2.4) && !near(q, false, 3.2)) ? 1 : 0; }); }
  const first = g.userData.gs !== S.walk + ':' + S.def; g.userData.gs = S.walk + ':' + S.def; // sahne yeni açıldı: hareketsiz başlar
  if (first) L.forEach((q, k) => { q.on = S.walk ? 1 : 0; });
  for (const q of L) if (first || q.v !== q.on) { q.v = first ? q.on : q.on ? Math.min(1, q.v + dt * 1.5) : Math.max(0, q.v - dt * 1.9); q.o.position.y = q.y + q.h * q.v; }
}
// 1.47.14: düz sur, kulelerin olduğu yerde kesilir. Kule surun bütün kalınlığını örtüyorsa sur kule duvarının 0,3 m içinde biter
// (mazgal ve korkuluk kule odasına girmez); örtmüyorsa (öne taşan burç) arada mazgalsız düz sur gövdesi kalır: sur yolu burcun kapısına açılır.
function kitRun(A, B, a0, a1, at, axZ, out) {
  const W = SG, holes = [];
  for (const T of W.tt || []) {
    if (T.mk && !T.kule) { // 1.72.0: dönük burç: surun orta çizgisinin burçtan geçtiği aralık
      const h = sgSegTw(axZ ? { a: [at, a0], d: [0, 1], L: a1 - a0 } : { a: [a0, at], d: [1, 0], L: a1 - a0 }, T); if (h) holes.push([a0 + h.tn + 0.3, a0 + h.tf - 0.3, true]); continue;
    }
    const [c, hw, o, hd] = axZ ? [T.z, T.d / 2, T.x, T.w / 2] : [T.x, T.w / 2, T.z, T.d / 2];
    if (o + hd <= at - W.WT || o - hd >= at + W.WT || c + hw <= a0 || c - hw >= a1) continue;
    const cover = o - hd <= at - W.WT + 0.05 && o + hd >= at + W.WT - 0.05, ins = cover ? 0.3 : 0;
    holes.push([c - hw + ins, c + hw - ins, cover]);
  }
  holes.sort((p, q) => p[0] - q[0]);
  let s = a0;
  const seg = (u0, u1) => { if (u1 - u0 > 0.4) axZ ? kitWallZ(A, u0, u1, at, out) : kitWallX(A, u0, u1, at, out); };
  for (const [h0, h1, cover] of holes) {
    seg(s, Math.max(s, h0));
    if (!cover) { const u0 = Math.max(a0, h0), u1 = Math.min(a1, h1), L = u1 - u0; if (L > 0.05) { const [x0, x1, z0, z1] = axZ ? [at - W.WT, at + W.WT, u0, u1] : [u0, u1, at - W.WT, at + W.WT]; kitBox(A, x0, x1, 0, W.WH, z0, z1); kitBox(A, x0, x1, W.WH - 0.05, W.WH + 0.025, z0, z1, 'Mat_Stone_Floor'); } }
    s = Math.max(s, h1);
  }
  seg(s, a1);
}
function kitWallZ(A, z0, z1, x, out) { // yan sur (x'te), out: dış yüz +x ya da -x
  const n = Math.max(1, Math.round((z1 - z0) / 14.4)), w = (z1 - z0) / n;
  for (let i = 0; i < n; i++) kitPut(A, 'Castle_Wall_Straight', x, z0 + (i + 0.5) * w, out * Math.PI / 2, w / 8, SG.WT / 1.4, SG.WH / 4, 0.8);
}
// 1.47.16: Blender kuleleri. Dış gövde modelden, oda içi (tahta taban, kapaklı tepe, merdiven, korkuluk) gbHollowTower(shell=false) ile.
// Model her eksende parça parça doğrusal eşlenir: [dış, iç, iç, dış] yüzler oyundaki kuleye oturur, duvar 0,7 m kalır, oda eski ölçüsünde
// (askerlerin yolu, merdiven ve tepe kapağı değişmez). Modelin tavan döşemesi, ahşap tabanı ve korniş levhası (tepeyi kapatır) alınmaz;
// korniş yalnız dışa taşan halka olarak kurulur. Modelde fazla kapı varsa (burç tek kapılı) taşla örülür.
const KIT_TW = {
  Castle_Tower_Corner: { x: [-2.5, -1.6, 1.8, 2.5], z: [-2.5, -1.8, 1.6, 2.5], top: 7.3, doors: ['x+', 'z-'], dz: [-1.4, 0.6], dt: 6.77 },
  Castle_Tower_Straight: { x: [-2.4, -1.7, 1.7, 2.4], z: [-1.85, -1.15, 2.05, 2.95], top: 7.1, doors: ['x+', 'x-'], dz: [-0.7, 1.3], dt: 6.72 }
};
const KIT_TOWER = !!(MODELS.Castle_Tower_Corner && MODELS.Castle_Tower_Straight);
function kitAxis(b, W) { // model ekseni -> oyun ekseni (dış yüzün ötesi, korniş ve taban, ölçeklenmez)
  const h = W / 2, w = [-h, -h + 0.7, h - 0.7, h];
  return u => { if (u <= b[0]) return w[0] + u - b[0]; if (u >= b[3]) return w[3] + u - b[3]; const k = u < b[1] ? 0 : u < b[2] ? 1 : 2; return w[k] + (u - b[k]) * (w[k + 1] - w[k]) / (b[k + 1] - b[k]); };
}
function kitTower(A, T) {
  if (T.dof && Object.values(T.dof).some(o => Math.abs(o) > 0.05)) return false; // 1.64.0: kayık kapılı kule modelle kurulmaz
  if (T.doors.length !== 2) return false;
  const corner = T.doors.length === 2 && T.doors[0][0] !== T.doors[1][0], key = corner ? 'Castle_Tower_Corner' : 'Castle_Tower_Straight', D = KIT_TW[key];
  const parts = bakeWorldModel(key); if (!parts) return false;
  const dv = { 'x+': [1, 0], 'x-': [-1, 0], 'z+': [0, 1], 'z-': [0, -1] }, nm = (c, s, [a, b]) => { const X = Math.round(a * c + b * s), Z = Math.round(-a * s + b * c); return X ? (X > 0 ? 'x+' : 'x-') : (Z > 0 ? 'z+' : 'z-'); };
  let ry = null;
  for (const r of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { const c = Math.round(Math.cos(r)), s = Math.round(Math.sin(r)); if (T.doors.every(d => D.doors.some(m => nm(c, s, dv[m]) === d))) { ry = r; break; } }
  if (ry === null) return false;
  const c = Math.round(Math.cos(ry)), s = Math.round(Math.sin(ry)), odd = s !== 0;
  const fx = kitAxis(D.x, odd ? T.d : T.w), fz = kitAxis(D.z, odd ? T.w : T.d), fy = SG.WH, yM = (T.ry - fy) / (D.top - 4);
  const fyy = y => y <= 4 ? y * fy / 4 : y <= D.top ? fy + (y - 4) * yM : T.ry + y - D.top;
  const der = (f, u) => (f(u + 1e-3) - f(u - 1e-3)) / 2e-3;
  const put = (m, P, N, U, ix) => {
    const n = P.length / 3, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const mx = P[i * 3], my = P[i * 3 + 1], mz = P[i * 3 + 2], lx = fx(mx), lz = fz(mz);
      pos[i * 3] = T.x + lx * c + lz * s; pos[i * 3 + 1] = fyy(my); pos[i * 3 + 2] = T.z - lx * s + lz * c;
      let nx = N[i * 3] / der(fx, mx), ny = N[i * 3 + 1] / der(fyy, my), nz = N[i * 3 + 2] / der(fz, mz); const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      nor[i * 3] = nx * c + nz * s; nor[i * 3 + 1] = ny; nor[i * 3 + 2] = -nx * s + nz * c;
    }
    const k = m.name || m.uuid; let q = A.get(k); if (!q) A.set(k, q = { mat: m, L: [] });
    q.L.push([pos, nor, U, ix]);
  };
  const box = (m, x0, x1, y0, y1, z0, z1) => { // modelin ekseninde kutu (doku yoğunluğu modelinki gibi, ~0,42/m)
    const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), u = g.attributes.uv.array.slice(), L = Math.max(x1 - x0, y1 - y0, z1 - z0) * 0.42;
    for (let i = 0; i < u.length; i++) u[i] *= L;
    put(m, g.attributes.position.array, g.attributes.normal.array, u, g.index.array); g.dispose();
  };
  const [ox0, , , ox1] = D.x, [oz0, , , oz1] = D.z;
  let trim = null, wall = null, cor = null;
  for (const p of parts) {
    const mn = p.mat.name || ''; if (/Floor|Wood/.test(mn)) continue; // tavan döşemesi ve ahşap taban: yerine oda içi kodla kurulur
    if (/Trim/.test(mn)) trim = p.mat; if (/Stone_Wall/.test(mn)) wall = p.mat;
    const P = p.geo.attributes.position.array, ix = p.geo.index.array, keep = [];
    for (let i = 0; i < ix.length; i += 3) {
      const a = ix[i] * 3, b = ix[i + 1] * 3, e = ix[i + 2] * 3;
      const flat = Math.abs(P[a + 1] - P[b + 1]) < 1e-3 && Math.abs(P[a + 1] - P[e + 1]) < 1e-3, X0 = Math.min(P[a], P[b], P[e]), X1 = Math.max(P[a], P[b], P[e]), Z0 = Math.min(P[a + 2], P[b + 2], P[e + 2]), Z1 = Math.max(P[a + 2], P[b + 2], P[e + 2]);
      if (flat && P[a + 1] > 5 && X0 < ox0 && X1 > ox1 && Z0 < oz0 && Z1 > oz1) { // korniş levhasının alt/üst yüzü bütün kuleyi örter: atılır
        if (!cor) cor = [X0, X1, Z0, Z1, P[a + 1], P[a + 1]]; else { cor[4] = Math.min(cor[4], P[a + 1]); cor[5] = Math.max(cor[5], P[a + 1]); } continue;
      }
      keep.push(ix[i], ix[i + 1], ix[i + 2]);
    }
    put(p.mat, P, p.geo.attributes.normal.array, p.geo.attributes.uv.array, Uint32Array.from(keep));
  }
  if (cor && trim) { // korniş: yalnız duvarların dışına taşan halka (köşeler üst üste binmez)
    const [X0, X1, Z0, Z1, y0, y1] = cor, e = 0.05;
    box(trim, X0, ox0 + e, y0, y1, Z0, Z1); box(trim, ox1 - e, X1, y0, y1, Z0, Z1);
    box(trim, ox0 + e, ox1 - e, y0, y1, Z0, oz0 + e); box(trim, ox0 + e, ox1 - e, y0, y1, oz1 - e, Z1);
  }
  if (wall) for (const md of D.doors) if (!T.doors.includes(nm(c, s, dv[md]))) { // fazla kapı taşla örülür (0,1 m içeride, dışta söve kalır)
    const [a, b] = dv[md], [p0, p1] = D.dz;
    if (a) { const o = a > 0 ? [D.x[2] - 0.05, D.x[3] - 0.1] : [D.x[0] + 0.1, D.x[1] + 0.05]; box(wall, o[0], o[1], 3.98, D.dt, p0 - 0.05, p1 + 0.05); }
    else { const o = b > 0 ? [D.z[2] - 0.05, D.z[3] - 0.1] : [D.z[0] + 0.1, D.z[1] + 0.05]; box(wall, p0 - 0.05, p1 + 0.05, 3.98, D.dt, o[0], o[1]); }
  }
  return true;
}
// 1.64.0: ön sur dışındaki bir sur kenarı: eksene paralelse eski yol (kulelerde kesilir), eğikse döndürülmüş parçalar
function sgWallSeg(K, B, s) {
  const W = SG, WH = W.WH, out = [-s.n[0], -s.n[1]];
  if (KIT_WALL && Math.abs(s.d[1]) < 1e-6) return kitRun(K, B, Math.min(s.a[0], s.b[0]), Math.max(s.a[0], s.b[0]), s.a[1], 0, Math.sign(out[1]));
  if (KIT_WALL && Math.abs(s.d[0]) < 1e-6) return kitRun(K, B, Math.min(s.a[1], s.b[1]), Math.max(s.a[1], s.b[1]), s.a[0], 1, Math.sign(out[0]));
  const ryW = Math.atan2(out[0], out[1]), ryB = Math.atan2(-s.d[1], s.d[0]);
  for (let [t0, t1, inA, inB] of sgSegFree(s, W.tt)) {
    if (inA) t0 -= inA.mk ? 0.3 : 0.7; if (inB) t1 += inB.mk ? 0.3 : 0.7; // kulenin duvarına gömülür (eğik birleşimde açıklık kalmaz)
    const L = t1 - t0, at = t => [s.a[0] + s.d[0] * t, s.a[1] + s.d[1] * t];
    if (KIT_WALL) { const n = Math.max(1, Math.round(L / 14.4)), w = L / n; for (let i = 0; i < n; i++) { const [x, z] = at(t0 + (i + 0.5) * w); kitPut(K, 'Castle_Wall_Straight', x, z, ryW, w / 8, W.WT / 1.4, WH / 4, 0.8); } continue; }
    const [cx, cz] = at((t0 + t1) / 2); B.add('stoneT', SBOX(L, WH, W.WT * 2), cx, WH / 2, cz, 0, ryB, 0);
    for (let t = t0 + 1.2; t < t1 - 0.6; t += 2.4) { const [x, z] = at(t); B.add('stoneT', SBOX(1.2, 1.1, 0.5), x + out[0] * (W.WT - 0.25), WH + 0.55, z + out[1] * (W.WT - 0.25), 0, ryB, 0); }
  }
}
// avlunun zemini: sur çokgeni (doku her 'tile' metrede bir)
function sgPolyGeo(tile) {
  const sh = new THREE.Shape(SG.poly.map(([x, z]) => new THREE.Vector2(x, -z))), g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / tile, uv.getY(i) / tile);
  return g;
}
// 1.70.0: düzenin zemini. rd: { c: taş yollar, m: toprak yollar, p: taş meydanlar [x, z, yarıçap], y: toprak avlular [x, z, yarıX, yarıZ] }; kalan yer çimendir.
// 1.71.0: yol [en, [x, z], [x, z], ...] (noktalardan geçen yumuşak eğri); eski biçim [x0, z0, x1, z1, en] de okunur.
// Zemin saydamlık haritasıyla çizilir: kenarlar düzensizdir, toprak çimene karışır, patikanın ortasında ot kalır.
function sgRoadLine(q) {
  if (!Array.isArray(q[1])) return { w: q[4], P: [[q[0], q[1]], [q[2], q[3]]] };
  const K = q.slice(1), n = K.length, P = [];
  for (let i = 0; i < n - 1; i++) {
    const a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], d = K[Math.min(n - 1, i + 2)], m = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 3));
    for (let k = 0; k < m; k++) { const t = k / m, f = h => 0.5 * (2 * b[h] + (c[h] - a[h]) * t + (2 * a[h] - 5 * b[h] + 4 * c[h] - d[h]) * t * t + (3 * b[h] - a[h] - 3 * c[h] + d[h]) * t * t * t); P.push([f(0), f(1)]); }
  }
  P.push(K[n - 1]); return { w: q[0], P };
}
function sgNoise(x, z) { // yumuşak rastgele örüntü, 0..1
  const X = Math.floor(x), Z = Math.floor(z), h = (a, b) => { let v = Math.imul(a, 374761393) + Math.imul(b, 668265263) | 0; v = Math.imul(v ^ v >>> 13, 1274126177); return ((v ^ v >>> 16) >>> 0) / 4294967295; };
  let u = x - X, w = z - Z; u = u * u * (3 - 2 * u); w = w * w * (3 - 2 * w);
  return (h(X, Z) * (1 - u) + h(X + 1, Z) * u) * (1 - w) + (h(X, Z + 1) * (1 - u) + h(X + 1, Z + 1) * u) * w;
}
let sgGroundC = null; // { key, g }: yalnız yol verisi değişince yeniden hesaplanır
function sgGround(rd, CW) {
  const key = JSON.stringify([rd, CW]); if (sgGroundC && sgGroundC.key === key) return sgGroundC.g;
  if (sgGroundC) for (const m of sgGroundC.g.children) { m.geometry.dispose(); m.material.alphaMap.dispose(); m.material.dispose(); }
  const zf = SG.WZ - SG.WT - 4, mud = [...(rd.m || []), [7, [0, -60], [1, -35], [-0.6, -12], [0, zf + 4]], [7, [-CW - 2, zf], [-CW / 2, zf - 0.6], [0, zf], [CW / 2, zf - 0.6], [CW + 2, zf]]].map(sgRoadLine), cob = (rd.c || []).map(sgRoadLine);
  const xs = [], zs = []; for (const r of [...mud, ...cob]) for (const p of r.P) { xs.push(p[0] - r.w, p[0] + r.w); zs.push(p[1] - r.w, p[1] + r.w); }
  for (const [x, z, a, b] of [...(rd.p || []).map(q => [q[0], q[1], q[2], q[2]]), ...(rd.y || [])]) { xs.push(x - a - 4, x + a + 4); zs.push(z - b - 4, z + b + 4); }
  const x0 = Math.min(...xs), z0 = Math.min(...zs), LX = Math.max(...xs) - x0, LZ = Math.max(...zs) - z0, st = Math.max(0.25, LX / 1024, LZ / 1024), nx = Math.ceil(LX / st), nz = Math.ceil(LZ / st);
  const fd = new Float32Array(nx * nz).fill(9), fc = new Float32Array(nx * nz).fill(9), dm = new Float32Array(nx * nz).fill(9);
  const stamp = (F, x, z, hx, hz, fn) => {
    const a = Math.max(0, Math.floor((x - hx - x0) / st)), b = Math.min(nx - 1, Math.ceil((x + hx - x0) / st)), c = Math.max(0, Math.floor((z - hz - z0) / st)), d = Math.min(nz - 1, Math.ceil((z + hz - z0) / st));
    for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) { const v = fn(x0 + (i + 0.5) * st - x, z0 + (j + 0.5) * st - z), k = j * nx + i; if (v < F[k]) F[k] = v; }
  };
  const road = (F, r, dirt) => {
    let s = 0; for (let i = 0; i < r.P.length - 1; i++) {
      const [ax, az] = r.P[i], [bx, bz] = r.P[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L)), ux = (bx - ax) / (L || 1), uz = (bz - az) / (L || 1);
      for (let k = 0; k <= n; k++) {
        const t = k / n, o = dirt ? (sgNoise(s * 0.11 + ax * 0.01, 7.3) - 0.5) * 1.5 : 0, x = ax + (bx - ax) * t - uz * o, z = az + (bz - az) * t + ux * o;
        const w = r.w / 2 * (dirt ? 0.78 + 0.44 * sgNoise(s * 0.16, 31.7 + r.w) : 1), R = w + 2.4; s += L / n;
        stamp(F, x, z, R, R, (dx, dz) => Math.hypot(dx, dz) - w); if (dirt && r.w < 5) stamp(dm, x, z, 0.8, 0.8, (dx, dz) => Math.hypot(dx, dz));
      }
    }
  };
  for (const r of mud) road(fd, r, 1); for (const r of cob) road(fc, r, 0);
  for (const [x, z, r] of rd.p || []) stamp(fc, x, z, r + 2.4, r + 2.4, (dx, dz) => Math.hypot(dx, dz) - r);
  for (const [x, z, hx, hz] of rd.y || []) { const e = Math.min(hx, hz) * 0.6; stamp(fd, x, z, hx + 2.4, hz + 2.4, (dx, dz) => { const a = Math.abs(dx) - hx + e, b = Math.abs(dz) - hz + e; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - e; }); }
  const ss = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, D = new Uint8Array(nx * nz * 4), C = new Uint8Array(nx * nz * 4);
  for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) {
    const d = Math.min(fd[k], fc[k] - 0.5); if (d > 2.3) continue; // taş yolun kenarında da biraz ezilmiş toprak
    const x = x0 + i * st, z = z0 + j * st, n1 = sgNoise(x * 0.33, z * 0.33) - 0.5, n2 = sgNoise(x * 1.15 + 40, z * 1.15) - 0.5, n3 = sgNoise(x * 2.7, z * 2.7 + 90);
    let a = ss(1.0, -1.1, d + n1 * 2.4 + n2 * 1.3 + (n3 - 0.5) * 0.7);
    a *= 1 - 0.75 * ss(0.55, 0.8, n3) * ss(-2.2, -0.2, d);                                       // kenarda ot öbekleri
    if (dm[k] < 0.8) a *= 1 - 0.65 * ss(0.75, 0.15, dm[k]) * ss(-0.05, 0.2, n1 + n2 * 0.6);      // iki teker izi arasında ot
    D[k * 4 + 1] = a * 245;
    if (fc[k] < 1.2) C[k * 4 + 1] = ss(0.25, -0.25, fc[k] + n1 * 0.7 + n2 * 0.9 + (n3 - 0.5) * 0.6) * 255;
  }
  const g = new THREE.Group(), cell = Math.max(1, Math.round(4 / st));
  const layer = (A, base, tile, y, ro) => {
    const pos = [], uv = [], u1 = [], nor = [], ix = [];
    for (let j = 0; j < nz; j += cell) for (let i = 0; i < nx; i += cell) { // yalnız dolu kareler çizilir
      const ie = Math.min(nx, i + cell), je = Math.min(nz, j + cell); let on = 0;
      for (let b = Math.max(0, j - 1); b < Math.min(nz, je + 1) && !on; b++) for (let a = Math.max(0, i - 1); a < Math.min(nx, ie + 1); a++) if (A[(b * nx + a) * 4 + 1] > 6) { on = 1; break; }
      if (!on) continue; const v = pos.length / 3;
      for (const [a, b] of [[i, j], [ie, j], [ie, je], [i, je]]) { const x = x0 + a * st, z = z0 + b * st; pos.push(x, y, z); nor.push(0, 1, 0); if (base === mat.yard) uv.push((x * 0.83 + z * 0.56) / tile, (x * 0.56 - z * 0.83) / tile); else uv.push(x / tile, -z / tile); u1.push(a / nx, b / nz); }
      ix.push(v, v + 2, v + 1, v, v + 3, v + 2);
    }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); G.setAttribute('uv1', new THREE.Float32BufferAttribute(u1, 2)); G.setIndex(ix);
    const T = new THREE.DataTexture(A, nx, nz); T.channel = 1; T.magFilter = THREE.LinearFilter; T.minFilter = THREE.LinearMipmapLinearFilter; T.generateMipmaps = true; T.needsUpdate = true;
    const m = base.clone(); m.alphaMap = T; if (base === mat.yard) { if (!mat.yardM) { mat.yardM = base.map.clone(); mat.yardM.wrapS = mat.yardM.wrapT = THREE.MirroredRepeatWrapping; mat.yardM.needsUpdate = true; } m.map = mat.yardM; if (m.bumpMap) m.bumpMap = mat.yardM; } /* karo ek yeri görünmesin */ m.transparent = true; seasonMat(m, 'y'); m.depthWrite = false;
    const me = new THREE.Mesh(G, m); me.receiveShadow = true; me.renderOrder = ro; g.add(me);
  };
  layer(D, mat.yard, 9, 0.03, -3); layer(C, mat.cobble, 4, 0.07, -2);
  sgGroundC = { key, g }; return g;
}
function buildWallSet(CW, BZ, city) {
  // 1.33: Warband tarzı: yontma taş surlar, mazgallar, kare köşe ve burç kuleleri, kapı kulesi, yüksek donjon, ahşap çatkılı evler
  const W = SG, WH = W.WH, T2 = W.WT * 2, B = GB(), kx = W.kx;
  const inTw = (x, z) => (W.tt || []).some(T => twIn(T, x, z, 0.5)); // 1.36.5: mazgal taşı burcun içine düşmez
  const piece = (x0, x1) => B.add('stoneT', SBOX(x1 - x0, WH, T2), (x0 + x1) / 2, WH / 2, W.WZ);
  const K = new Map(); // 1.47.13: model sur parçaları
  if (KIT_WALL) { kitRun(K, B, -CW, -3, W.WZ, 0, -1); kitRun(K, B, 3, 18, W.WZ, 0, -1); kitRun(K, B, 24, CW, W.WZ, 0, -1); }
  else { piece(-CW, -3); piece(3, 18); piece(24, CW); } // 18..24 gedik parçası ayrı (breachSeg); 1.36.5: kapı yanındaki merdivenin arkası boş kalsın diye dışa alındı
  if (KIT_WALL) { kitBox(K, -3, 3, 4.6, WH, W.WZ - W.WT, W.WZ + W.WT); kitBox(K, -3, 3, WH - 0.05, WH + 0.025, W.WZ - W.WT, W.WZ + W.WT, 'Mat_Stone_Floor'); } // 1.72.0
  else B.add('stoneT', SBOX(6, WH - 4.6, T2), 0, (4.6 + WH) / 2, W.WZ);                 // kapı üstü geçit
  // sur eteği (şev); 1.36.2: kapı geçidinde yok; 1.36.6: gedik parçasında da yok (o parça breachSeg'in, yıkılınca etek de gider)
  if (!KIT_WALL) for (const [a, b] of [[-CW, -3], [3, 18], [24, CW]]) B.add('stoneTD', SBOX(b - a, 0.9, T2 + 0.9), (a + b) / 2, 0.45, W.WZ);
  // Dış mazgallar (gedik yerinde yok), içte alçak korkuluk yok: taş merdivenler açık kalır
  if (!KIT_WALL) for (let x = 0.6 - Math.floor((CW - 1) / 2.4) * 2.4; x < CW - 1; x += 2.4) if (!(x > 18 && x < 24) && !W.kxs.some(k => Math.abs(x - k) < 1.5) && Math.abs(x + 13.8) > 0.1 && !inTw(x, W.WZ - W.WT + 0.25)) B.add('stoneT', SBOX(1.2, 1.1, 0.5), x, WH + 0.55, W.WZ - W.WT + 0.25);
  if (!KIT_WALL) for (const [a, b] of [[-CW, 18], [24, CW]]) B.add('stoneTD', SBOX(b - a, 0.3, 0.3), (a + b) / 2, WH - 0.15, W.WZ - W.WT - 0.1); // korniş; 1.36.6: gedikte havada kalmasın diye bölündü
  // Kapı kulesi: iki kare kule, aralarında kemerli kapı
  // 1.35: kuleler surun önünde durur; sur yolu içlerinden geçmez
  if (KIT_GATE) kitPut(K, 'Castle_Gatehouse', 0, W.WZ - W.WT - 1.9, Math.PI, 1.62, 0.9, WH / 4, 1.0); // 1.47.13: kapı binası (geçidi 6 m, kuleleri eski kapı kulelerinin yerinde)
  else {
  for (const sx of [-4.7, 4.7]) gbTower(B, sx, W.WZ - W.WT - 1.9, 3.5, 3.8, WH + 3.4, false);
  B.add('stoneT', SBOX(6, 1.4, 2.4), 0, WH + 1.2, W.WZ - W.WT - 1.2);                 // kapının üstünde çıkma (zift deliği)
  for (let k = -2; k <= 2; k++) B.add('stoneTD', SBOX(0.3, 0.9, 0.4), k * 1.25, WH + 0.05, W.WZ - W.WT - 2.2); // çıkmanın taş destekleri
  gbMerlons(B, 'stoneT', -3, 3, WH + 1.9, W.WZ - W.WT - 2.2, 0.44, 2.0, 1.0, 1.0);
  }
  // Köşe kuleleri ve burçlar
  for (const sx of [-1, 1]) {
  }
  for (const T of W.tt) { if (T.mk && kitBurc(K, T)) continue; const md = KIT_TOWER && kitTower(K, T); gbHollowTower(B, T.x, T.z, T.w, T.d, T.h, WH, T.doors, T.lad, !md, T.dof); } // 1.36.2: köşe kuleleri ve burçlar içi boş; 1.47.16: dış gövde model
  // Yan ve arka surlar (mazgallı). 1.64.0: ön surun dışındaki bütün sur kenarları (eğik olabilir), kulesiz köşelerde taş payanda
  for (const s of W.segs) if (s.i) sgWallSeg(K, B, s);
  W.vj.forEach((v, k) => { if (!W.vj.slice(0, k).some(j => Math.hypot(j[0] - v[0], j[1] - v[1]) < 1)) { if (KIT_WALL) { kitCyl(K, W.WT + 0.12, 0, WH + 0.02, v[0], v[1]); return; } B.add('stoneT', SCYL(W.WT + 0.15, WH + 0.5, 12), v[0], (WH + 0.5) / 2, v[1]); B.add('stoneTD', SCYL(W.WT + 0.4, 0.35, 12), v[0], WH + 0.55, v[1]); } });
  // Sur yolundan avluya inen taş merdivenler
  // 1.36.5: surun iç yüzüne yaslı (sura paralel) taş merdivenler; basamaklar yerden yükselir, tepedeki sahanlık sur yoluyla aynı yükseklikte
  for (let i = 0; i < W.stx.length; i++) {
    const { xb, xt, dir, L, zc } = sgSt(i), n = 14;
    // 1.47.13: model merdiven (dibi xb, sahanlığı xt). 1.47.14: korkuluğu hep avlu tarafında (sağa çıkanlar aynalanır); arka yüzü
    // surun 0,1 m içine gömülür, sur yüzüyle aynı düzlemde durup titremez (z-fighting)
    if (KIT_STAIR) { kitPut(K, 'Castle_Stairs_Wall_V2', xb + dir * (3.33 * L / 6.33), zc - 0.1, Math.PI, -dir * L / 6.33, 1.0, WH / 4, 0.8); continue; }
    for (let k = 0; k < n; k++) { const h = WH * (k + 1) / n; B.add('stoneTD', SBOX(L / n + 0.02, h, 2.0), xb + dir * (k + 0.5) * L / n, h / 2, zc); }
    B.add('stoneTD', SBOX(0.92, WH, 2.0), xt + dir * 0.45, WH / 2, zc); // sahanlık
    B.add('stoneT', SBOX(L + 0.9, 0.2, 0.24), xb + dir * (L + 0.9) / 2, 0.1, zc + 1.0); // dipte taş etek
  }
  if (KIT_STAIR) for (const q of W.sst) if (q) { // 1.72.0: öbür surların merdivenleri (aynı model, sura göre döner)
    const [x, z] = q.at(3.33 * q.L / 6.33, W.WT + 0.9), ry = Math.atan2(-q.n[0], -q.n[1]), g = Math.sign(q.d[0] * Math.cos(ry) - q.d[1] * Math.sin(ry)); kitPut(K, 'Castle_Stairs_Wall_V2', x, z, ry, g * q.L / 6.33, 1.0, WH / 4, 0.8);
  }
  // Avlu yapıları
  const trees = [], mods = []; // 1.47.11: Blender modelleri (kapıları sur kapısına, -z'ye bakar); yapı bitince eklenir
  for (const [bx, bz, hx, hz, ty, mf, mk, mry, mx, mz] of SG_OBS[city ? 't' : 'c']) {
    if (ty === 'ks') continue; // 1.72.0: yalnız çarpışma kutusu
    if (mk && MODELS[mk]) { mods.push([mk, mx, mz, mry, 1]); continue; } // 1.47.12: mahalle evi (modelin kendi ölçüsünde)
    if (mf === 'm' && MODELS.tasev) continue; // 1.36.12: bu yuvaya Blender evi konur (model yoksa eski ev çizilir)
    if (ty === 'keep' && KEEP_MODEL) { mods.push(mx !== undefined ? [sgKeepKey(city), mx, mz, Math.PI + mry, 1] : ['Castle_Keep', bx, bz + KEEP_OZ, Math.PI, 1]); continue; } // 1.64.0: döndürülmüş donjon
    if (ty === 'well' && MODELS.Prop_Well) { mods.push(['Prop_Well', mx ?? bx, mz ?? bz, mry || 0, 1]); continue; }
    if (ty === 'h' && MODELS.House_Single) { const b = modelBox('House_Single'); mods.push(['House_Single', bx, bz, Math.PI, Math.min(1, (hx * 2 + 1.3) / (b.max.x - b.min.x), (hz * 2 + 1.3) / (b.max.z - b.min.z))]); continue; }
    if (ty === 'well') {
      B.add('stoneT', SCYL(1.0, 1.0), bx, 0.5, bz); B.add('beam', BOX(0.15, 2.2, 0.15), bx - 0.8, 1.1, bz); B.add('beam', BOX(0.15, 2.2, 0.15), bx + 0.8, 1.1, bz);
      B.add('plank', PRISM(), bx, 2.2 + 0.5 * 0.35, bz, 0, 0, 0, 2.3 / 1.732, 0.35, 2.0); // 1.36.5: alçak beşik çatı (eskiden sivri piramit)
      B.add('beam', BOX(0.12, 0.12, 2.1), bx, 2.2 + 0.52, bz); B.add('beam', BOX(1.9, 0.1, 0.1), bx, 2.15, bz); // mahya ve çatı kirişi
      continue;
    }
    if (ty === 'keep') { // donjon: yüksek kare kule, köşe kulecikleri, kapı merdiveni
      const h = city ? 13 : 11.5;
      gbTower(B, bx, bz, hx * 2, hz * 2, h, false);
      for (const ox of [-hx, hx]) for (const oz of [-hz, hz]) { // 1.36.5: köşe kuleleri taş mazgallı (sivri kırmızı koni yok)
        const cx = bx + ox, cz = bz + oz;
        B.add('stoneT', SCYL(1.2, h + 3, 10), cx, (h + 3) / 2, cz);
        B.add('stoneTD', SCYL(1.45, 0.45, 10), cx, h + 3.0, cz); // taş çıkma (konsol)
        for (let a = 0; a < 6; a++) { const an = a * TAU / 6; B.add('stoneT', SBOX(0.62, 0.75, 0.34), cx + Math.cos(an) * 1.24, h + 3.6, cz + Math.sin(an) * 1.24, 0, -an - Math.PI / 2, 0); }
      }
      B.add('beam', BOX(2.0, 3.0, 0.3), bx, 2.2, bz - hz - 0.12);
      for (let k = 0; k < 4; k++) B.add('stoneTD', SBOX(2.6, 0.4 * (k + 1), 0.7), bx, 0.2 * (k + 1), bz - hz - 0.5 - (3 - k) * 0.7);
      continue;
    }
    if (ty === 'bar') { gbHouse(B, bx, bz, hz * 2, hx * 2, 5.2, Math.PI / 2 * Math.sign(bx || 1), { two: 1, st: 1, ch: 1, roof: 'roofH' }); continue; }
    if (ty === 'st') { gbStable(B, bx, bz, hx * 2, hz * 2, 'thatchH'); gbHay(B, bx - hx + 0.6, bz - hz - 1.4, 2); continue; }
    const big = hx * hz > 7;
    gbHouse(B, bx, bz, hx * 2, hz * 2, big ? 4.6 : 3.4, bx > 0 ? -0.0 : 0, { two: big, ch: (bx * 7 + bz) % 3 < 1.5, roof: 'roofH' });
  }
  // Eşyalar: fıçılar, sandıklar, arabalar, saman, çitler
  for (const [px, pz, ty, pry] of SG.propL || SG_PROPS[city ? 't' : 'c']) {
    if ((ty === 'ta' || ty === 'tc') && MODELS.Agac_Mese) { trees.push([px, pz, ty]); continue; } // 1.73.0: yeni ağaçlar toplu çizilir
    if (ty === 'ta' || ty === 'tc') { const s = 0.85 + Math.abs((px * 7 + pz * 3) % 1) * 0.1 + Math.abs((px * 13 + pz * 5) % 7) * 0.05, r = (px + pz) % TAU, pn = ty === 'tc'; B.add('wood', CYL(0.17, 0.27, 2.3, 6), px, 1.0 * s, pz, 0, r, 0, s, s, s); B.add(pn ? 'leafP' : 'leafR', pn ? PINE_G : ROUND_G, px, (pn ? 3.7 : 3.3) * s, pz, 0, r, 0, s, s, s); continue; } // 1.70.0: ağaçlar
    if (SG_PM[ty]) { if (MODELS[SG_PM[ty][0]]) mods.push([SG_PM[ty][0], px, pz, pry || 0, 1]); continue; } // 1.62.0: yeni eşyalar (model yoksa çizilmez)
    const pm = { b: 'Prop_Barrel_Cluster', c: 'Prop_Crate_Cluster', cart: 'Prop_Cart' }[ty]; // 1.47.11: Blender eşyaları (saman eski çizim)
    if (pm && MODELS[pm]) { const r = pry || 0, c = Math.cos(r), s = Math.sin(r); mods.push([pm, ty === 'c' ? px + 0.42 * c + 0.1 * s : px, ty === 'c' ? pz - 0.42 * s + 0.1 * c : pz, (ty === 'b' ? (px * 7 + pz) % TAU : ty === 'c' ? Math.PI : 0) + r, 1]); continue; }
    if (ty === 'b') gbBarrel(B, px, pz); else if (ty === 'c') gbCrates(B, px, pz); else if (ty === 'h') gbHay(B, px, pz); else gbCart(B, px, pz, 0.6);
  }
  // 1.35: avlu zemini — şehirde arnavut kaldırımı, kalede sıkışmış toprak ve kapıdan iç kuleye taş yol; dışarıda kapıya giden çamurlu yol
  const z0 = W.WZ + W.WT, z1 = BZ - W.WT, ww = 2 * (CW - W.WT);
  // 1.36.6: zemin katmanları üst üste binmez (aynı malzemeden iki düzlem çakışınca titrer); katmanlar arası yükseklik ve derinlik kaydırması belirgin
  const rect = W.poly.length === 4 && W.segs.every(s => Math.abs(s.d[0]) < 1e-6 || Math.abs(s.d[1]) < 1e-6) && Math.abs(W.poly[2][0] - CW) < 1e-6 && Math.abs(W.poly[3][0] + CW) < 1e-6; // 1.64.0: dikdörtgen değilse zemin çokgen
  const RD = sgWallD(city).rd;
  if (RD) { /* zemin sgGround ile aşağıda eklenir */ }
  else if (city) { if (rect) B.add('cobble', GPLANE(ww, z1 - z0, 4), 0, 0.04, (z0 + z1) / 2); else B.add('cobble', sgPolyGeo(4), 0, 0.04, 0); }
  else {
    if (rect) B.add('yard', GPLANE(ww, z1 - z0, 9), 0, 0.03, (z0 + z1) / 2); else B.add('yard', sgPolyGeo(9), 0, 0.03, 0);
    B.add('cobble', GPLANE(5, 72 - z0, 4), 0, 0.07, (z0 + 72) / 2);                    // kapıdan iç kuleye taş yol
    B.add('cobble', GPLANE(17.3, 4, 4), -11.15, 0.07, 47); B.add('cobble', GPLANE(28.5, 4, 4), 16.75, 0.07, 36); // 1.62.0: ona dik caddeler (solda arena kapısına, sağda pazar ve han önüne)
  }
  const az = W.WZ - W.WT - 8; // kapı önündeki çamur alanının dış kenarı: yol orada biter
  if (!RD) { B.add('mud', GPLANE(7, 60 + az, 8), 0, 0.03, (-60 + az) / 2); B.add('mud', GPLANE(2 * CW + 6, 8, 8), 0, 0.03, W.WZ - W.WT - 4); }
  gbFresh(city ? 'wallT' : 'wallC'); gbFresh('inner'); // 1.64.0: düzenleyici surları yeniden kurar
  const g = B.build(city ? 'wallT' : 'wallC', k => k === 'roof' ? mat.roofRed : mat[k]);
  if (mods.length > 40) { // 1.70.0: kalabalık şehirde yapılar bölge bölge tek ağda birleşir (çok daha az çizim çağrısı; görünmeyen bölge çizilmez)
    const cells = new Map();
    for (const [k, x, z, ry, s] of mods) {
      const parts = bakeWorldModel(k); if (!parts) continue;
      if (parts.some(p => p.accent)) { walkModel(g, k, x, z, ry, s); continue; }
      const c = Math.floor(x / 60) + ',' + Math.floor(z / 60); let A = cells.get(c); if (!A) { cells.set(c, A = new Map()); A.sig = 1; } kitPut(A, k, x, z, ry, s, s, s, s);
    }
    for (const [c, A] of cells) g.add(kitBuild(A, 'evler' + c, 1));
  } else for (const [k, x, z, ry, s] of mods) walkModel(g, k, x, z, ry, s);
  if (K.size) g.add(kitBuild(K, 'wallKit'));
  sgGrilles(g); // 1.72.0: demir parmaklıklar
  if (MODELS.City_Stable_Open) for (const [k, x, z, ry] of mods) if (k === 'City_Stable_Open') [-1.6, 1.6].forEach((o, i) => { // açık ahırda iki süs atı, yüzleri dışarı
    const h = makeHorse(i * 2 + 1, 0), c = Math.cos(ry), s = Math.sin(ry); h.position.set(x + o * c + 0.3 * s, 0.1, z - o * s + 0.3 * c); h.rotation.y = ry + (i ? -0.12 : 0.1); g.add(h);
  });
  if (trees.length) g.add(sgAgaclar(trees, city));
  g.add(sgNature(city)); // 1.64.0: ağaç ve kayalar her sur takımında ayrı (surların içinde kalanlar çizilmez)
  if (RD) g.add(sgGround(RD, CW)); // 1.71.0
  for (const m of g.children) if (m.material === mat.cobble || m.material === mat.yard || m.material === mat.mud) m.castShadow = false;
  g.add(sgDisCevre(city)); // 1.73.0: kapıdan ovaya giden yol, köyler, tarlalar, ağaçlar
  kuleGroup = kuleGroup || new THREE.Group(); g.userData.ig = null;
  if (W.isegs.length) { // 1.92.0: iç sur kalede de olabilir
    // İç sur ve ikinci kapı
    const I = GB(), KI = new Map();
    for (const s of W.isegs) { // 1.69.0: iç sur ayrı duvar parçalarından (eğik olabilir); mazgallar iç avlunun ters yanında
      const out = [-s.n[0], -s.n[1]], at = t => [s.a[0] + s.d[0] * t, s.a[1] + s.d[1] * t];
      if (KIT_WALL) { const n = Math.max(1, Math.round(s.L / 14.4)), w = s.L / n; for (let i = 0; i < n; i++) { const [x, z] = at((i + 0.5) * w); kitPut(KI, 'Castle_Wall_Straight', x, z, Math.atan2(out[0], out[1]), w / 8, 1 / 1.4, W.IH / 4, 0.8); } continue; }
      const [cx, cz] = at(s.L / 2), ry = Math.atan2(-s.d[1], s.d[0]); I.add('stoneT', SBOX(s.L, W.IH, 2.0), cx, W.IH / 2, cz, 0, ry, 0);
      for (let t = 1; t < s.L - 0.6; t += 2.4) { const [x, z] = at(t); if (W.ig && Math.abs(x - W.ig[0]) < 6.2 && Math.abs(z - W.ig[1]) < 2) continue; I.add('stoneT', SBOX(1.2, 0.9, 0.45), x + out[0] * 0.9, W.IH + 0.45, z + out[1] * 0.9, 0, ry, 0); }
    }
    W.ivj.forEach((v, k) => { if (!W.ivj.slice(0, k).some(j => Math.hypot(j[0] - v[0], j[1] - v[1]) < 1) && !(KIT_WALL && kitCyl(KI, 1.12, 0, W.IH + 0.02, v[0], v[1]))) I.add('stoneT', SCYL(1.12, W.IH + 0.02, 12), v[0], (W.IH + 0.02) / 2, v[1]); });
    for (const [x, z] of W.itw) { if (MODELS.Castle_Tower_Short) kitPut(KI, 'Castle_Tower_Short', x, z, Math.PI, 2.9 / 5, 3.4 / 5.1, 1, 1); else gbTower(I, x, z, 2.6, 3.2, 6.4, false); }
    for (const [xb, xt, IZ] of W.istx) { // 1.36.4: iç sura çıkan taş merdiven — surun iç yüzüne yaslı, iç avluda (savunma hattının arkasında)
      const n = 10, L = Math.abs(xt - xb), dir = Math.sign(xt - xb);
      if (KIT_STAIR) { kitPut(KI, 'Castle_Stairs_Wall_V2', xb + dir * (3.33 * L / 6.33), IZ + 1.82, Math.PI, -dir * L / 6.33, 1.0, W.IH / 4, 0.8); continue; } // 1.62.0: iç surda da model merdiven
      for (let k = 0; k < n; k++) { const h = W.IH * (k + 1) / n; I.add('stoneTD', SBOX(L / n + 0.02, h, 2.0), xb + dir * (k + 0.5) * L / n, h / 2, IZ + 1.92); } // 1.47.14: arka yüzü surun içinde (titremez)
      I.add('stoneTD', SBOX(0.92, W.IH, 2.0), xt + dir * 0.45, W.IH / 2, IZ + 1.92); // 1.36.5: tepedeki sahanlık yerden yükselir, son basamak ve sur yoluyla bitişik
    }
    const [GX, IZ] = W.ig || [0, W.IZ];
    if (!W.ig) { } else if (MODELS.Castle_Tower_Short) { // 1.62.0: iç kapının iki kısa kulesi ve üstlerini bağlayan kemer
      for (const tx of [-4.2, 4.2]) kitPut(KI, 'Castle_Tower_Short', GX + tx, IZ, Math.PI, 2.9 / 5, 3.4 / 5.1, 1, 1);
      if (MODELS.Castle_Gate_Bridge) kitPut(KI, 'Castle_Gate_Bridge', GX, IZ, Math.PI, 5.6 / 5.2, 0.5, 0.9, 0.9, 1.85);
    } else for (const tx of [-4.2, 4.2]) gbTower(I, GX + tx, IZ, 2.6, 3.2, 6.4, false);
    g.add(I.build('inner')); if (KI.size) g.add(kitBuild(KI, 'innerKit'));
    innerGate = null;
    if (W.ig) {
    innerGate = new THREE.Group();
    innerGate.add(mesh(BOX(5.4, 4.0, 0.6), mat.wood, 0, 2.0, 0), mesh(BOX(5.5, 0.3, 0.7), mat.metal, 0, 1.2, 0), mesh(BOX(5.5, 0.3, 0.7), mat.metal, 0, 2.9, 0));
    innerGate.position.set(GX, 0, IZ);
    g.add(innerGate); g.userData.ig = innerGate; // her sur takımının kendi iç kapısı
    }
  }
  return g;
}
// 1.35: kuşatma çevresi. Saldıranın yapıları (siper hendekleri, kalkan duvarları, sepet siperler, ordugâh) gezintide gizlenir;
// ağaçlar ve kayalar hep durur. Kutular [x, z, yarıX, yarıZ] çarpışma içindir.
const SG_ENV = {
  W: [[24, -1, 1.75, 0.8], [-24, -1, 1.75, 0.8], [31, -6, 1.75, 0.8], [-31, -6, 1.75, 0.8], // ilk dördü kalkan duvarları (okçular arkasına geçer)
    [9, -45, 1.0, 1.0], [-26, -32, 1.75, 1.0], [9, -53, 2.5, 2.5], [-8.5, -51, 2.0, 2.4], [-15.5, -52.5, 2.0, 2.4], [-23, -48.5, 1.9, 2.0], [18, -51, 2.1, 2.4], [25, -47.5, 1.9, 2.0], [-12, -44.5, 1.0, 1.0], [15.8, -20.5, 1.45, 1.1]],
  P: [['Prop_Supply_Wagon', 28, -41, 1.9], ['Prop_Barrel_Cluster', 13.6, -53.5, 0.4], ['Prop_Crate_Cluster', -12, -54, -0.5], ['Prop_Hay_Bales', 20.5, -42.5, 0.3], ['Prop_Armory_Display', -18.5, -45, 0.35], ['Prop_Cart', -29, -42, -0.7], ['Prop_Banner_Standard', 5.6, -49.6, 0], ['Prop_Banner_Standard', 12.4, -49.6, 0]],
  T: [[-54, -30, 'p', 1.1], [-58, -10, 'r', 1.0], [-55, 12, 'p', 1.2], [-60, 34, 'p', 1.0], [-56, 58, 'r', 1.1], [55, -36, 'r', 1.0], [58, -14, 'p', 1.2], [54, 8, 'p', 0.9], [60, 30, 'r', 1.1], [56, 52, 'p', 1.0], [-44, -46, 'p', 1.0], [40, -48, 'r', 1.1], [-36, -57, 'p', 0.9], [30, -58, 'p', 1.0], [-49, -22, 'r', 0.9], [49, -26, 'p', 0.9]],
  R: [[-40, -14, 1.3], [42, -22, 1.6], [-46, 4, 1.1], [36, -40, 1.0], [-31, -44, 1.2], [47, 20, 1.4], [-50, 30, 1.2], [8, -58, 0.9]]
};
// 1.47.12: büyüyen şehrin surlarının içinde kalan ağaç ve kayalar dışarı alınır
for (const L of [SG_ENV.T, SG_ENV.R]) for (const e of L) if (e[1] > 10 && Math.abs(e[0]) < 80) e[0] = Math.sign(e[0]) * (Math.abs(e[0]) + 36); // 1.62.0: surlar genişledi (24 -> 36)
for (const [k, x, z, ry] of SG_ENV.P) { const b = MODELS[k] && MODELS.Siege_Tower && modelBox(k); if (!b) continue; const w = (b.max.x - b.min.x) / 2, d = (b.max.z - b.min.z) / 2, c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry)); SG_ENV.W.push([x, z, (w * c + d * s) * 0.85, (w * s + d * c) * 0.85]); } // 1.78.0
SG.envW = SG_ENV.W;
// 1.36.6: siper hendekleri (çukur + kazıklar + önündeki toprak set) katıdır: [x, z, yarıX, yarıZ]; uçlarından dolaşılır
// (mancınığın önündeki sepet siperler sağdaki ortanca hendeğin ucuna bitişik: ikisi tek engel sayılır, arada sıkışılacak cep kalmaz)
SG.envT = [[-36, -22.5], [-11.5, -3.5], [3.5, 14.15], [22.5, 36]].map(([a, b]) => [(a + b) / 2, -12.4, (b - a) / 2 + 0.25, 1.85]);
SG.envN = SG_ENV.T.map(([x, z, , s]) => [x, z, 0.45 * s, 0.45 * s]).concat(SG_ENV.R.map(([x, z, s]) => [x, z, s * 0.9, s * 0.9]));
mat.leafP = M(0x3f6b3a); mat.leafR = M(0x5b8a3c); mat.rock = M(0x8b877a); mat.earth = M(0x6e5a3e);
mat.earthT = new THREE.MeshStandardMaterial({ map: dirtTex(93, [138, 112, 78]), roughness: 1 }); mat.pit = TM(dirtTex(97, [40, 31, 22]), { po: 1 }); mat.pit.polygonOffsetUnits = -6; mat.pit.polygonOffsetFactor = -3; mat.canvas = M(0xd8ccb0); mat.mudD = TM(dirtTex(81, [70, 56, 38]), { po: 1 });
let siegeWorks = null;
// 1.78.0: Blender kuşatma seti (blender/kusatma.py). sgAcc: saldıran tarafın rengi (flama, sancak, çadır etekleri)
mat.sgAcc = mat.team[0].clone(); mat.sgAcc.side = THREE.DoubleSide;
const SG_KIT = !!MODELS.Siege_Tower, sgKit = k => worldModelInstance(k, mat.sgAcc);
function sgKitBuild(K, name) { const g = kitBuild(K, name); for (const m of g.children) if (m.material.name === 'Mat_Faction_Accent') m.material = mat.sgAcc; return g; }
function buildSiegeEnvKit() {
  const K = new Map(), put = (k, x, z, ry = 0, s = 1) => kitPut(K, k, x, z, ry, s, s, s, s), E = SG_ENV.W;
  K.sig = 1;
  for (const x of [-29.25, 29.25]) put('Siege_Trench_L', x, -12.4);
  for (const x of [-7.5, 7.5]) put('Siege_Trench_S', x, -12.4);
  for (let i = 0; i < 4; i++) put('Siege_Mantlet', E[i][0], E[i][1]);
  for (const [x, z, ry] of [[12.15, -11.6, 0], [13.35, -11.75, 1], [12.2, -12.85, 2], [13.4, -12.95, 3]]) put('Siege_Gabion', x, z, ry);
  put('Siege_Campfire', 9, -45); put('Siege_Campfire', -12, -44.5, 1.1); put('Siege_Timber', -26, -32); put('Siege_Stones', 15.8, -20.5);
  for (const [x, z, ry] of [[6.9, -44.6, 1.5], [11.1, -44.8, 1.75], [9.2, -47.2, 0.1], [-14, -44.9, 1.4], [-11.4, -42.5, 0.2]]) put('Siege_Log_Seat', x, z, ry);
  put('Siege_Tent_Lord', 9, -53);
  for (const [k, x, z, ry] of [['A', -8.5, -51, -0.25], ['A', -15.5, -52.5, 0.15], ['B', -23, -48.5, 0.7], ['A', 18, -51, -0.45], ['B', 25, -47.5, -0.8]]) put('Siege_Tent_' + k, x, z, ry);
  for (const [k, x, z, ry] of SG_ENV.P) if (MODELS[k]) put(k, x, z, ry);
  siegeWorks = sgKitBuild(K, 'sgWorksKit'); siegeDecorGroup.add(siegeWorks);
}
function buildSiegeEnv() {
  if (SG_KIT) return buildSiegeEnvKit();
  const B = GB();
  // Siper hendekleri: karanlık hendek, önünde toprak set, setin üstünde çalı demetleri (alçak: üstünden geçilir)
  // 1.36: gerçekçi siper: kazılmış çukur (içi koyu, kenarları tahta destekli), önünde düzensiz atılmış toprak yığını, üstünde hasır perde
  const tr = rng(77), lumps = [];
  for (const [x0, x1] of [[-36, -22.5], [-11.5, -3.5], [3.5, 11.5], [22.5, 36]]) {
    const L = x1 - x0, cx = (x0 + x1) / 2;
    B.add('mudD', GPLANE(L, 1.7, 3), cx, 0.03, -13.25);                                  // çukurun ağzı
    B.add('pit', GPLANE(L - 0.3, 1.1, 3), cx, 0.045, -13.25);                            // dibi (gölgeli)
    for (const ez of [-14.05, -12.45]) B.add('plank', BOX(L - 0.2, 0.35, 0.07), cx, 0.12, ez, ez < -13 ? 0.35 : -0.35); // kenar tahtaları
    for (let x = x0 + 0.5; x < x1; x += 1.9) for (const ez of [-14.1, -12.4]) B.add('beam', BOX(0.09, 0.5, 0.09), x, 0.18, ez); // kazıklar
    for (let x = x0 + 0.4; x < x1 - 0.3; x += 0.75 + tr() * 0.4) {                         // toprak yığını: yumuşak, birbirine karışan alçak tümsekler
      const s = 0.6 + tr() * 0.3;
      lumps.push([x, -11.7 + (tr() - 0.5) * 0.4, tr() * 3, s * (1.5 + tr() * 0.6), s * 0.42, s * (1.0 + tr() * 0.3)]);
    }
    for (let x = x0 + 0.8; x < x1 - 1; x += 2.4 + tr() * 0.8) B.add('thatchH', CYL(0.17, 0.17, 1.6, 7), x + 0.8, 0.42, -11.1, 0, (tr() - 0.5) * 0.3, Math.PI / 2); // yığına bastırılmış çalı demetleri
    for (let k = 0; k < 2; k++) B.add('wood', CYL(0.06, 0.06, 1.5, 5), x0 + 1 + tr() * (L - 2), 0.12, -13.6 + tr() * 0.6, 0, tr() * 3, Math.PI / 2); // atılmış kürek sapları
  }
  // Kalkan duvarları (tekerlekli tahta siper): okçular arkasına saklanır
  for (const [x, z] of [[24, -1], [-24, -1], [31, -6], [-31, -6]]) {
    B.add('plank', BOX(3.3, 2.1, 0.14), x, 1.15, z, -0.22, 0, 0);
    B.add('beam', BOX(3.4, 0.14, 0.18), x, 0.25, z + 0.05); B.add('beam', BOX(3.4, 0.14, 0.18), x, 1.9, z - 0.4, -0.22);
    for (const sx of [-1.2, 1.2]) { B.add('beam', BOX(0.12, 2.0, 0.12), x + sx, 0.95, z - 0.75, 0.55); B.add('dark', CYL(0.3, 0.3, 0.1, 10), x + sx * 1.45, 0.3, z, 0, 0, Math.PI / 2); }
    for (let k = -1; k <= 1; k++) B.add('dark', BOX(0.25, 0.12, 0.05), x + k * 0.9, 1.45, z + 0.12, -0.22); // mazgal delikleri
  }
  // Sepet siperler (içi toprak dolu hasır sepetler) mancınığın önünde
  for (let i = 0; i < 4; i++) { const x = 10.4 + i * 1.05; B.add('thatch', CYL(0.52, 0.5, 1.15, 10), x, 0.57, -13.6); B.add('earth', CYL(0.46, 0.46, 0.08, 10), x, 1.15, -13.6); }
  // Ordugâh: çadırlar, ateş, kütük yığını
  for (const [x, z] of [[-22, -50], [-11, -53], [11, -52], [22, -49]]) {
    B.add('canvas', PRISM(), x, 1.1, z, 0, 0, 0, 3.4 / 1.732, 2.2 / 1.5, 4.0);
    for (const oz of [-2.05, 2.05]) B.add('beam', BOX(0.12, 2.9, 0.12), x, 1.45, z + oz);
    B.add('dark', BOX(0.9, 1.4, 0.05), x, 0.7, z + 2.02);
  }
  for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; B.add('stoneTD', SBOX(0.4, 0.3, 0.4), Math.cos(a) * 0.7, 0.15, -46 + Math.sin(a) * 0.7); }
  for (let i = 0; i < 3; i++) B.add('wood', CYL(0.09, 0.09, 1.2, 6), 0, 0.2, -46, 0.3, i * 1.05, Math.PI / 2 - 0.3);
  for (let i = 0; i < 6; i++) B.add('wood', CYL(0.22, 0.22, 3.2, 8), -26 + (i % 3 - 1) * 0.45 + (i > 2 ? 0.22 : 0), 0.22 + (i > 2 ? 0.38 : 0), -32, 0, 0, Math.PI / 2);
  siegeWorks = B.build('sgWorks');
  { // toprak yığınları: yumuşak gölgeli yarım küreler, tek çizimde
    const im = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 7, 0, TAU, 0, Math.PI / 2), mat.earthT, lumps.length), o = new THREE.Object3D();
    lumps.forEach(([x, z, ry, sx, sy, sz], i) => { o.position.set(x, 0, z); o.rotation.set(0, ry, 0); o.scale.set(sx, sy, sz); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    im.castShadow = im.receiveShadow = true; siegeWorks.add(im);
  }
  for (const m of siegeWorks.children) if (m.material === mat.mudD || m.material === mat.pit) m.castShadow = false;
  siegeDecorGroup.add(siegeWorks);
}
// Ağaçlar ve kayalar (şu anki surların içinde ya da 4 m yakınında kalanlar çizilmez)
const SG_ROCK_G = new THREE.IcosahedronGeometry(1, 0);
function sgNature(city) {
  gbFresh('sgNature' + (city ? 'T' : 'C'));
  const A = MODELS.Agac_Mese ? DOGA(60) : null, N = GB(), r = rng(404), out = (x, z) => !(sgPolyIn(x, z) || SG.segs.some(s => { const rx = x - s.a[0], rz = z - s.a[1], t = rx * s.d[0] + rz * s.d[1]; return t > -4 && t < s.L + 4 && Math.abs(rx * s.n[0] + rz * s.n[1]) < 4; }));
  for (const [x, z, t, s] of SG_ENV.T) {
    const ry = r() * TAU; if (!out(x, z)) continue;
    if (A) { A.agac(t === 'p' ? 'Agac_Cam' : dgHash(x, z) < 0.5 ? 'Agac_Mese' : 'Agac_Mese2', x, z, ry, s, 0.92 + dgHash(z, x) * 0.16); continue; } // 1.73.0
    N.add('wood', CYL(0.17, 0.27, 2.3, 6), x, 1.0 * s, z, 0, ry, 0, s, s, s);
    N.add(t === 'p' ? 'leafP' : 'leafR', t === 'p' ? PINE_G : ROUND_G, x, (t === 'p' ? 3.7 : 3.3) * s, z, 0, ry, 0, s, s, s);
  }
  for (const [x, z, s] of SG_ENV.R) { const q = [r(), r(), r(), r(), r(), r()]; if (!out(x, z)) continue; N.add('rock', SG_ROCK_G, x, 0.35 * s, z, q[0], q[1] * TAU, q[2], s * 1.25, s * 0.75, s); N.add('rock', SG_ROCK_G, x + s * 1.1, 0.2 * s, z + s * 0.5, q[3], q[4], q[5], s * 0.5, s * 0.4, s * 0.5); }
  const g = N.build('sgNature' + (city ? 'T' : 'C')); if (A) g.add(A.build()); return g;
}
// 1.78.0: kulenin köprüsünün indiği yerdeki mazgal ve korkuluk surdan ayrılır (üçgenler kutunun sınırından bölünür): kule kuşatmasında kırık durur, öbürlerinde sağlam
const SG_GAPS = [], SG_GAPX = [-15.35, -12.65];
function sgTowGap(set) {
  const planes = [[0, 1, SG_GAPX[0]], [0, -1, -SG_GAPX[1]], [1, 1, SG.WH + 0.06], [2, -1, -(SG.WZ - SG.WT + 0.72)]]; // [eksen, yön, sınır]: yön*p >= sınır ise içeride
  for (const m of set.children.flatMap(c => c.isMesh ? [c] : c.children).filter(c => c.isMesh && c.geometry.index && !c.isInstancedMesh)) {
    const g = m.geometry, P = g.attributes.position.array, N = g.attributes.normal.array, U = g.attributes.uv && g.attributes.uv.array, ix = g.index.array, keep = [], cut = [], extra = [];
    if (!U) continue;
    const vert = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2], N[i * 3], N[i * 3 + 1], N[i * 3 + 2], U[i * 2], U[i * 2 + 1]];
    for (let t = 0; t < ix.length; t += 3) {
      const a = ix[t], b = ix[t + 1], c = ix[t + 2];
      if (planes.some(([ax, s, d]) => s * P[a * 3 + ax] < d + 1e-4 && s * P[b * 3 + ax] < d + 1e-4 && s * P[c * 3 + ax] < d + 1e-4) || Math.max(P[a * 3 + 2], P[b * 3 + 2], P[c * 3 + 2]) < SG.WZ - SG.WT - 0.8) { keep.push(a, b, c); continue; }
      let poly = [vert(a), vert(b), vert(c)];
      for (const [ax, s, d] of planes) {
        const IN = [], OUT = [];
        for (let i = 0; i < poly.length; i++) {
          const p = poly[i], q = poly[(i + 1) % poly.length], dp = s * p[ax] - d, dq = s * q[ax] - d;
          (dp >= 0 ? IN : OUT).push(p);
          if ((dp >= 0) !== (dq >= 0)) { const k = dp / (dp - dq), r = p.map((v, j) => v + (q[j] - v) * k); IN.push(r); OUT.push(r); }
        }
        for (let i = 2; i < OUT.length; i++) extra.push(OUT[0], OUT[i - 1], OUT[i]);
        poly = IN; if (poly.length < 3) break;
      }
      for (let i = 2; i < poly.length; i++) cut.push(poly[0], poly[i - 1], poly[i]);
    }
    if (!cut.length) continue;
    const make = (L, n0, i0) => { // L: yeni köşeler, n0: başa eklenecek eski köşe sayısı
      const n = n0 + L.length, p = new Float32Array(n * 3), no = new Float32Array(n * 3), u = new Float32Array(n * 2), G = new THREE.BufferGeometry();
      if (n0) { p.set(P); no.set(N); u.set(U); }
      L.forEach((v, i) => { i += n0; p.set(v.slice(0, 3), i * 3); no.set(v.slice(3, 6), i * 3); u.set(v.slice(6, 8), i * 2); });
      const idx = i0.concat(L.map((_, i) => i + n0));
      G.setAttribute('position', new THREE.BufferAttribute(p, 3)); G.setAttribute('normal', new THREE.BufferAttribute(no, 3)); G.setAttribute('uv', new THREE.BufferAttribute(u, 2));
      G.setIndex(new THREE.BufferAttribute(n > 65535 ? Uint32Array.from(idx) : Uint16Array.from(idx), 1)); G.computeBoundingSphere(); return G;
    };
    m.geometry = make(extra, P.length / 3, keep);
    const w = new THREE.Mesh(make(cut, 0, []), m.material); w.castShadow = w.receiveShadow = true; m.parent.add(w); SG_GAPS.push(w);
  }
}
let towBreak = null; // köprünün iki yanında kırık mazgal uçları
function buildSiegeStructures() {
  dogaMevsim(); dogaHalkaKur(); // 1.73.0
  const W = SG;
  sgDims(false); wallSetC = buildWallSet(SG.CW, SG.BZ, false); sgDims(true); wallSetT = buildWallSet(SG.CW, SG.BZ, true); sgDims(false); // 1.36.2: burç listesi ölçüye bağlı
  SG_GAPS.length = 0; sgTowGap(wallSetC); sgTowGap(wallSetT); // 1.78.0
  { const B = GB(), r = rng(78), z = W.WZ - W.WT + 0.32;
    for (const [q, x] of [[-1, SG_GAPX[0]], [1, SG_GAPX[1]]]) for (let k = 0; k < 6; k++) { const s = 0.27 + r() * 0.15; B.add('stoneT', SBOX(s * 1.6, s * 1.25, s * 1.7), x + q * (0.04 + r() * 0.12 + k * 0.03), W.WH + 0.12 + k * 0.13, z + (r() - 0.5) * 0.42, (r() - 0.5) * 0.7, r() * 3, (r() - 0.5) * 0.7); }
    for (let k = 0; k < 7; k++) { const s = 0.12 + r() * 0.16; B.add('stoneT', SBOX(s * 1.5, s, s * 1.3), -14 + (r() - 0.5) * 3.6, W.WH + 0.05 + s * 0.3, W.WZ + 0.95 + (r() - 0.5) * 0.5, r(), r() * 3, r()); }
    towBreak = B.build('towBreak'); const sw = KIT_WALL && (bakeWorldModel('Castle_Wall_Straight') || []).find(p => p.mat.name === 'Mat_Stone_Wall'); if (sw) for (const m of towBreak.children) m.material = sw.mat; siegeDecorGroup.add(towBreak); }
  siegeDecorGroup.add(wallSetC, wallSetT);
  buildSiegeEnv();
  innerGroup = wallSetT; // eski adla: şehir surları
  // Mancınığın gedik açtığı parça (x 18..24) ve yıkıntısı
  // 1.36.6: sağlam hâli surun geri kalanıyla aynı: gövde, mazgallar, korniş ve etek (yıkılınca hepsi birlikte gider)
  breachSeg = new THREE.Group();
  if (KIT_WALL) { const K = new Map(); kitWallX(K, 18, 24, W.WZ, -1); breachSeg.add(kitBuild(K, 'breachKit')); } // 1.47.13: model sur parçası
  else {
  breachSeg.add(mesh(SBOX(6, W.WH, W.WT * 2), mat.stoneT, 21, W.WH / 2, W.WZ));
  for (let x = 19.2; x < 24; x += 2.4) breachSeg.add(mesh(SBOX(1.2, 1.1, 0.5), mat.stoneT, x, W.WH + 0.55, W.WZ - W.WT + 0.25));
  breachSeg.add(mesh(SBOX(6, 0.3, 0.3), mat.stoneTD, 21, W.WH - 0.15, W.WZ - W.WT - 0.1), mesh(SBOX(6, 0.9, W.WT * 2 + 0.9), mat.stoneTD, 21, 0.45, W.WZ));
  }
  siegeDecorGroup.add(breachSeg);
  // 1.36.6: yıkıntı — dört basamaklı moloz rampası (sgRubH ile aynı ölçüler: üstünde yürünür), kırık sur uçları ve dağınık taşlar
  breachRubble = new THREE.Group();
  { const B = GB(), r = rng(2121), cx = 21, z = W.WZ;
    for (let lv = 1; lv <= SG_RUB.length; lv++) {
      const hd = SG_RUB[lv - 1], top = lv * SG_RUBS, xw = 5.8 - (lv - 1) * 0.3;
      for (let x = cx - xw / 2; x < cx + xw / 2 - 0.05;) { // basamak, enine dizilmiş kaba taş bloklardan
        const w = Math.min(0.55 + r() * 0.75, cx + xw / 2 - x), h = SG_RUBS + (r() - 0.5) * 0.07, dz = (r() - 0.5) * 0.25;
        B.add(lv % 2 ? 'stoneTD' : 'stoneT', SBOX(w - 0.03, h, 2 * hd + dz), x + w / 2, top - SG_RUBS + h / 2, z + dz / 2, 0, (r() - 0.5) * 0.05, 0);
        x += w;
      }
      for (let k = 0; k < 7; k++) { // basamak kenarlarında yarı gömülü kırık taşlar
        const sd = r() < 0.5 ? -1 : 1, sc = 0.18 + r() * 0.22;
        B.add('stoneDark', ICO(1), cx + (r() - 0.5) * (xw - 0.6), top + sc * 0.15, z + sd * (hd - 0.1 - r() * 0.3), r() * 3, r() * 3, r() * 3, sc * 1.3, sc * 0.7, sc);
      }
    }
    for (const sd of [-1, 1]) { // kırık sur uçları: kesik yüzde dişli, farklı yükseklikte taş kümeleri
      const xe = cx + sd * 3;
      for (let k = 0; k < 3; k++) {
        const zc = z + (k - 1) * 0.93, ht = 2.2 + r() * (W.WH - 3.4), w = 0.35 + r() * 0.2;
        B.add('stoneT', SBOX(w, ht, 0.95), xe - sd * w / 2, ht / 2, zc);
        B.add('stoneTD', SBOX(w * 0.7, 0.45, 0.8), xe - sd * w * 0.35, ht + 0.2, zc + (r() - 0.5) * 0.2, 0, 0, sd * (0.2 + r() * 0.3)); // yamuk duran kırık taş
      }
    }
    for (let k = 0; k < 16; k++) { // dışarıya ve avluya saçılmış taşlar
      const sd = k % 2 ? -1 : 1, sc = 0.15 + r() * 0.3;
      B.add('stoneDark', ICO(1), cx + (r() - 0.5) * 8, sc * 0.35, z + sd * (4.4 + r() * 2.2), r() * 3, r() * 3, r() * 3, sc * 1.2, sc * 0.75, sc);
    }
    breachRubble.add(B.build('rubble'));
  }
  breachRubble.visible = false;
  siegeDecorGroup.add(breachRubble);

  siegeGateMesh = new THREE.Group();
  if (KIT_DOOR) { const d = worldModelInstance('Castle_Gate_Doors', mat.roofRed); d.scale.set(5.9 / 3.52, 4.6 / 3.5, 1.6); d.rotation.y = Math.PI; siegeGateMesh.add(d); } // 1.47.13: model kapı kanatları
  else siegeGateMesh.add(
    mesh(BOX(5.8, 4.6, 0.7), mat.wood, 0, 2.3, 0),
    mesh(BOX(5.9, 0.35, 0.8), mat.metal, 0, 1.3, 0),
    mesh(BOX(5.9, 0.35, 0.8), mat.metal, 0, 3.3, 0)
  );
  siegeGateMesh.position.set(0, 0, W.WZ);
  siegeDecorGroup.add(siegeGateMesh);

  siegeRamMesh = buildSiegeRam();
  siegeDecorGroup.add(siegeRamMesh);

  // Merdivenler: dibi surdan 1.5 açıkta, ucu mazgalların üstüne yaslı
  siegeLadders = new THREE.Group();
  for (const lx of LADX) {
    if (SG_KIT) { const l = sgKit('Siege_Ladder'); l.position.set(lx, 0, W.WZ - W.WT - 1.95); l.rotation.x = 0.26; siegeLadders.add(l); continue; } // 1.78.0
    const l = new THREE.Group();
    const LL = (W.WH + 0.7) / Math.cos(0.26);
    l.add(mesh(BOX(0.12, LL, 0.12), mat.wood, -0.45, LL / 2, 0), mesh(BOX(0.12, LL, 0.12), mat.wood, 0.45, LL / 2, 0));
    for (let y = 0.4; y < LL - 0.1; y += 0.45) l.add(mesh(BOX(0.9, 0.08, 0.08), mat.wood, 0, y, 0));
    l.position.set(lx, 0, W.WZ - W.WT - 1.95); l.rotation.x = 0.26;
    siegeLadders.add(l);
  }
  siegeDecorGroup.add(siegeLadders);
  // 1.36.4: kuşatma kulesi — tekerlekli şasi, dört katlı çatkı, çapraz destekler, tahta kaplama, önü ham deri,
  // arkasında katları geçen merdiven, köprü katında surun yoluna inen asma köprü, tepede mazgallı siper
  siegeTower = new THREE.Group();
  if (SG_KIT) siegeTower.add(sgKit('Siege_Tower')); // 1.78.0: iki merdivenli kule
  else { const B = GB(), TH = W.WH + 2.4, F = [1.0, 3.7, W.WH + 0.05, TH], hw = 1.9;
    for (const sx of [-1.75, 1.75]) B.add('beam', BOX(0.4, 0.4, 4.8), sx, 0.75, 0);            // şasi kirişleri
    for (const z of [-2.2, 0, 2.2]) B.add('beam', BOX(4.0, 0.34, 0.34), 0, 0.75, z);
    for (const z of [-1.6, 0, 1.6]) { B.add('metal', BOX(4.7, 0.14, 0.14), 0, 0.62, z);          // dingiller ve tekerlekler
      for (const sx of [-2.2, 2.2]) { B.add('dark', CYL(0.62, 0.62, 0.3, 14), sx, 0.62, z, 0, 0, Math.PI / 2); B.add('metal', CYL(0.17, 0.17, 0.4, 8), sx, 0.62, z, 0, 0, Math.PI / 2);
        for (let k = 0; k < 4; k++) B.add('beam', BOX(0.08, 1.1, 0.1), sx, 0.62, z, k * Math.PI / 4, 0, 0); } }
    for (const [ox, oz] of [[-hw, -hw], [hw, -hw], [-hw, hw], [hw, hw]]) B.add('beam', BOX(0.34, TH + 0.4, 0.34), ox, 0.8 + (TH + 0.4) / 2, oz); // köşe dikmeleri
    for (const ox of [-hw, hw]) B.add('beam', BOX(0.24, TH - 0.2, 0.24), ox, 0.8 + (TH - 0.2) / 2, 0);
    for (let i = 0; i < F.length; i++) { // katlar: tahta döşeme (arkada merdiven boşluğu), kenar kirişleri
      const y = F[i], hole = i < 3;
      if (hole) { B.add('plank', BOX(3.8, 0.14, 2.5), 0, y, 0.65); for (const q of [-1.7, 1.7]) B.add('plank', BOX(0.4, 0.14, 1.3), q, y, -1.25); }
      else B.add('plank', BOX(3.8, 0.14, 3.8), 0, y, 0);
      for (const q of [-1, 1]) { B.add('beam', BOX(4.0, 0.22, 0.22), 0, y - 0.12, q * 1.95); B.add('beam', BOX(0.22, 0.22, 4.0), q * 1.95, y - 0.12, 0); }
    }
    for (let i = 0; i < F.length - 1; i++) { // yanlarda çapraz destekler (X)
      const y0 = F[i], y1 = F[i + 1], hs = y1 - y0, L = Math.hypot(hs, 3.6), an = Math.atan2(hs, 3.6);
      for (const sx of [-2.0, 2.0]) for (const q of [-1, 1]) B.add('beam', BOX(0.1, 0.16, L), sx, (y0 + y1) / 2, 0, q * an, 0, 0);
    }
    for (let y = 1.25; y < TH - 0.1; y += 0.47) for (const sx of [-1.92, 1.92]) B.add('plank', BOX(0.07, 0.42, 3.7), sx, y, 0); // yan kaplama tahtaları
    for (let y = 1.25; y < W.WH - 0.2; y += 0.47) B.add('leather', BOX(3.7, 0.44, 0.08), 0, y, 1.93); // önde ıslak ham deri (ateşe karşı)
    for (const sx of [-1.25, 1.25]) B.add('beam', BOX(0.2, 2.3, 0.2), sx, W.WH + 1.2, 1.95);  // köprü kapısının çerçevesi
    B.add('beam', BOX(2.7, 0.22, 0.22), 0, W.WH + 2.3, 1.95);
    for (let y = W.WH + 0.6; y < TH - 0.1; y += 0.47) B.add('plank', BOX(3.7, 0.42, 0.07), 0, y, -1.93); // arka üst kat kaplaması (alt katlar açık: merdiven görünür)
    for (const lx of [-0.82, 0.82]) { // 1.78.0: yan yana iki merdiven
      for (const q of [-0.32, 0.32]) B.add('beam', BOX(0.09, W.WH + 1.0, 0.09), lx + q, (W.WH + 1.0) / 2 + 0.05, -0.72);
      for (let y = 0.36; y < W.WH; y += 0.36) B.add('beam', BOX(0.64, 0.06, 0.06), lx, y, -0.72);
    }
    for (const [px, pz, w, d] of [[0, 1.98, 3.9, 0.12], [-1.98, 0, 0.12, 3.9], [1.98, 0, 0.12, 3.9]]) { // tepede siper ve mazgal delikleri
      B.add('plank', BOX(w, 1.05, d), px, TH + 0.6, pz);
      for (const q of [-0.9, 0.9]) B.add('dark', BOX(w > 1 ? 0.14 : 0.14, 0.5, w > 1 ? 0.14 : 0.14), px + (w > 1 ? q : 0), TH + 0.7, pz + (w > 1 ? 0 : q));
    }
    B.add('leather', BOX(1.6, 0.9, 0.06), 0, W.WH - 0.6, 1.99); // asılı deri perde
    siegeTower.add(B.build('stow3'));
  }
  const br = new THREE.Group(); br.position.set(0, W.WH + 0.15, 1.9);
  if (SG_KIT) br.add(sgKit('Siege_Bridge')); else {
  br.add(mesh(BOX(2.4, 0.16, 2.7), mat.wood, 0, 0, 1.35));
  for (let z = 0.25; z < 2.7; z += 0.45) br.add(mesh(BOX(2.3, 0.05, 0.09), mat.dark, 0, 0.1, z)); // kaymaz çıtalar
  for (const sx of [-1.15, 1.15]) br.add(mesh(BOX(0.1, 0.45, 2.7), mat.wood, sx, 0.28, 1.35)); } // yan tahtalar
  br.rotation.x = -Math.PI / 2;
  siegeTower.add(br); siegeTower.userData.br = br;
  // Köprünün indiği yerde mazgal yok: o tek mazgal taşı yalnız kule yöntemi dışında görünür
  towGapMerlon = KIT_WALL ? new THREE.Group() : mesh(SBOX(1.2, 1.1, 0.5), mat.stoneT, // 1.72.0: model surun kendi mazgalı var
    -13.8, W.WH + 0.55, W.WZ - W.WT + 0.25);
  siegeDecorGroup.add(towGapMerlon);
  siegeDecorGroup.add(siegeTower);
  // Mancınık (kale ve şehirde)
  siegeCat = buildSiegeCat();
  siegeCat.position.set(SG_CAT[0], 0, SG_CAT[1]); siegeCat.rotation.y = Math.atan2(21 - SG_CAT[0], SG.WZ - SG_CAT[1]); // gediğe döner
  siegeDecorGroup.add(siegeCat);
}
// 1.36.6: koçbaşı — tekerlekli ahşap gövde, ıslak ham deri kaplı beşik çatı, iki kirişten zincirle asılı demir başlıklı tomruk.
// Tomruk sarkaç gibi salınır (zincirler paralel: tomruk dönmeden yay çizer); tekerlekler ilerledikçe döner.
const RAM_PH = 2.75, RAM_L = 1.4, RAM_HZ = [-1.6, 1.4]; // asma kirişinin yüksekliği, zincir boyu, asma kirişlerinin z'si
function buildSiegeRam() {
  if (SG_KIT) { // 1.78.0
    const g = new THREE.Group(), wheels = [], chains = [], log = sgKit('Siege_Ram_Log');
    g.add(sgKit('Siege_Ram'), log);
    for (const sx of [-1, 1]) {
      for (const z of [-2.1, 0, 2.1]) { const w = sgKit('Siege_Wheel'); w.position.set(sx * 1.25, 0.57, z); g.add(w); wheels.push(w); }
      for (const z of RAM_HZ) { const c = sgKit('Siege_Chain'); c.position.set(sx * 0.2, RAM_PH, z); g.add(c); chains.push(c); }
    }
    g.userData = { log, wheels, chains, ph: 0 }; ramPose(g, 0); return g;
  }
  const g = new THREE.Group(), B = GB();
  for (const sx of [-1, 1]) {
    B.add('beam', BOX(0.3, 0.3, 6.2), sx * 1.0, 0.78, 0);                              // alt kirişler
    B.add('beam', BOX(0.26, 0.26, 6.2), sx * 1.05, 2.82, 0);                           // saçak kirişleri
    for (const z of [-2.8, -0.9, 0.9, 2.8]) B.add('beam', BOX(0.24, 2.0, 0.24), sx * 1.05, 1.8, z); // dikmeler
    for (const [za, zb] of [[-2.8, -0.9], [0.9, 2.8]]) { const dz = zb - za, l = Math.hypot(dz, 1.7); B.add('beam', BOX(0.1, 0.16, l), sx * 1.13, 1.78, (za + zb) / 2, (za < 0 ? 1 : -1) * Math.atan2(1.7, dz), 0, 0); } // çapraz destekler
    for (const z of [-2.0, 0.6]) B.add('wood', BOX(0.55, 0.12, 0.12), sx * 1.38, 1.15, z);  // itme kolları (askerler buradan iter)
    B.add('leather', BOX(0.05, 0.7, 6.1), sx * 1.31, 2.5, 0);                           // saçaktan sarkan deri
    // beşik çatı: tahta, üstünde ıslak ham deri ve çıtalar
    const an = Math.atan2(0.8, 1.25), cxp = sx * -0.625;
    B.add('plank', BOX(1.6, 0.1, 6.4), -cxp, 3.35, 0, 0, 0, -sx * an);
    B.add('leather', BOX(1.62, 0.05, 6.1), -cxp + sx * 0.045, 3.42, 0, 0, 0, -sx * an);
    for (let z = -2.4; z <= 2.41; z += 1.2) B.add('beam', BOX(1.62, 0.06, 0.1), -cxp + sx * 0.07, 3.46, z, 0, 0, -sx * an);
  }
  for (const z of [-2.8, -0.9, 0.9, 2.8]) B.add('beam', BOX(2.3, 0.25, 0.25), 0, 0.78, z);   // alt traversler
  for (const z of RAM_HZ) B.add('beam', BOX(2.3, 0.26, 0.26), 0, RAM_PH, z);               // tomruğun asıldığı kirişler
  B.add('beam', BOX(0.22, 0.22, 6.5), 0, 3.78, 0);                                          // mahya
  for (const z of [-2.1, 0, 2.1]) B.add('metal', CYL(0.08, 0.08, 2.7, 6), 0, 0.55, z, 0, 0, Math.PI / 2); // dingiller
  g.add(B.build('sram'));
  const wheels = [];
  for (const sx of [-1, 1]) for (const z of [-2.1, 0, 2.1]) {
    const W = GB();
    W.add('plank', CYL(0.55, 0.55, 0.18, 14), 0, 0, 0, 0, 0, Math.PI / 2);
    W.add('metal', CYL(0.57, 0.57, 0.1, 14), 0, 0, 0, 0, 0, Math.PI / 2);
    W.add('dark', CYL(0.14, 0.14, 0.3, 8), 0, 0, 0, 0, 0, Math.PI / 2);
    for (let k = 0; k < 2; k++) W.add('beam', BOX(0.06, 0.95, 0.12), sx * 0.1, 0, 0, k * Math.PI / 2, 0, 0); // dış yüzde çapraz takviye (dönüşü gösterir)
    const w = W.build('sramW' + sx); w.position.set(sx * 1.25, 0.55, z); g.add(w); wheels.push(w);
  }
  const log = new THREE.Group(), L = GB();
  L.add('wood', CYL(0.3, 0.33, 5.8, 10), 0, 0, -0.5, Math.PI / 2, 0, 0);
  for (const z of [-3.0, RAM_HZ[0], RAM_HZ[1], 2.15]) L.add('metal', CYL(0.355, 0.355, 0.14, 10), 0, 0, z, Math.PI / 2, 0, 0); // demir kuşaklar
  L.add('metal', CYL(0.24, 0.36, 0.5, 10), 0, 0, 2.62, Math.PI / 2, 0, 0);                // demir başlık
  L.add('metal', CYL(0.26, 0.26, 0.12, 10), 0, 0, 2.9, Math.PI / 2, 0, 0);
  for (let k = 0; k < 4; k++) L.add('metal', BOX(0.06, 0.06, 0.55), Math.cos(k * Math.PI / 2) * 0.3, Math.sin(k * Math.PI / 2) * 0.3, 2.3); // başlık perçin çubukları
  L.add('leather', CYL(0.31, 0.31, 0.1, 10), 0, 0, -3.42, Math.PI / 2, 0, 0);
  log.add(L.build('sramLog')); g.add(log);
  const chains = [];
  for (const z of RAM_HZ) for (const sx of [-1, 1]) { // zincirler: halkalar sırayla dik
    const c = new THREE.Group(), C = GB(), n = 7;
    for (let k = 0; k < n; k++) C.add('dark', k % 2 ? BOX(0.12, RAM_L / n + 0.06, 0.04) : BOX(0.04, RAM_L / n + 0.06, 0.12), 0, -(k + 0.5) * RAM_L / n, 0);
    c.add(C.build('sramCh')); c.position.set(sx * 0.2, RAM_PH, z); g.add(c); chains.push(c);
  }
  g.userData = { log, wheels, chains, ph: 0 };
  ramPose(g, 0);
  return g;
}
function ramPose(g, ph) {
  const R = g.userData; R.ph = ph;
  R.log.position.set(0, RAM_PH - RAM_L * Math.cos(ph), RAM_L * Math.sin(ph));
  for (const c of R.chains) c.rotation.x = -ph;
}
// Vuruş döngüsü (2 sn): vuruş anı t=0 (tomruk önde), geri teper, durulur, tayfa geri çeker, ileri savrulur → t=2 yeni vuruş
const RAM_FWD = 0.3, RAM_BACK = -0.62;
function ramSwing(t) {
  const sm = k => k * k * (3 - 2 * k);
  if (t < 0.15) return lerp(RAM_FWD, -0.16, 1 - (1 - t / 0.15) ** 2);
  if (t < 0.55) return lerp(-0.16, 0.06, sm((t - 0.15) / 0.4));
  if (t < 0.9) return lerp(0.06, 0, sm((t - 0.55) / 0.35));
  if (t < 1.65) return lerp(0, RAM_BACK, sm((t - 0.9) / 0.75));
  if (t < 2.0) return lerp(RAM_BACK, RAM_FWD, ((t - 1.65) / 0.35) ** 2);
  if (t < 2.3) return lerp(RAM_FWD, -0.1, sm((t - 2.0) / 0.3)); // beklenen vuruş gelmedi: yavaşça durulur
  if (t < 2.9) return lerp(-0.1, 0, sm((t - 2.3) / 0.6));
  return 0;
}
function animSiegeRam(dt) {
  const g = siegeRamMesh, S = siegeState; if (!g || !g.visible) return;
  const R = g.userData;
  if (R.lz === undefined) R.lz = S.ramZ;
  const dz = S.ramZ - R.lz; R.lz = S.ramZ;
  if (Math.abs(dz) < 3) for (const w of R.wheels) w.rotation.x += dz / 0.55;
  if (R.t !== undefined) { R.t += dt; if (R.t > 2.9) R.t = undefined; }
  ramPose(g, R.t === undefined ? 0 : ramSwing(R.t));
  if (siegeGateMesh && siegeGateMesh.visible) { // kapı darbede sarsılır
    const k = R.t !== undefined && R.t < 0.3 ? Math.sin(R.t * 60) * (0.3 - R.t) * 0.12 : 0;
    siegeGateMesh.position.z = SG.WZ + k; siegeGateMesh.rotation.x = k * 0.15;
  }
}
// 1.36.6: mancınık (karşı ağırlıklı) — tekerlekli şasi, iki yanda A çatkı, demir mil, uzun kol ve sapan, menteşeli karşı ağırlık sandığı,
// arkada kolu geri çeken vinç ve halat. Atış: ağırlık düşer, kol savrulur, sapan dolanıp taşı bırakır; kol salınıp durulur, vinçle yeniden kurulur.
const SG_CAT = [12, -19], CAT_PH = 3.3, CAT_LA = 3.8, CAT_SA = 1.3, CAT_SL = 1.7, CAT_T0 = -0.65, CAT_T1 = 2.3, CAT_REL = 0.47;
function buildSiegeCat() {
  const g = new THREE.Group(), B = GB(), kit = SG_KIT; // 1.78.0
  if (kit) { const K = new Map(); kitPut(K, 'Siege_Cat', 0, 0, 0, 1, 1, 1, 1); for (const sx of [-1, 1]) for (const z of [-1.9, 1.9]) kitPut(K, 'Siege_Wheel', sx * 1.5, z, 0, 1, 1, 1, 1, 0.57); g.add(sgKitBuild(K, 'scatKit')); }
  else {
  for (const sx of [-1, 1]) {
    B.add('beam', BOX(0.32, 0.32, 5.6), sx * 1.15, 0.72, 0);                            // şasi kirişleri
    const x = sx * 0.95, h = CAT_PH - 0.85, an = Math.atan2(1.7, h), len = Math.hypot(h, 1.7);
    B.add('beam', BOX(0.26, len, 0.26), x, (0.85 + CAT_PH) / 2, -0.85, an, 0, 0);       // A çatkı: arka ayak
    B.add('beam', BOX(0.26, len, 0.26), x, (0.85 + CAT_PH) / 2, 0.85, -an, 0, 0);       // ön ayak
    B.add('beam', BOX(0.22, h, 0.22), x, (0.85 + CAT_PH) / 2, 0);                       // orta direk
    B.add('beam', BOX(0.18, 0.18, 2.6), x, 1.75, 0);                                    // yatay kuşak
    B.add('metal', BOX(0.32, 0.3, 0.42), x, CAT_PH, 0);                                 // mil yatağı
    for (const z of [-1.9, 1.9]) B.add('metal', CYL(0.08, 0.08, 2.9, 6), 0, 0.5, z, 0, 0, Math.PI / 2); // dingiller
    B.add('beam', BOX(0.18, 0.75, 0.18), sx * 0.85, 0.95, -2.35);                        // vinç ayakları
  }
  for (const z of [-2.6, -0.9, 0.9, 2.6]) B.add('beam', BOX(2.62, 0.28, 0.28), 0, 0.72, z); // traversler
  for (const z of [-1.25, 1.25]) B.add('beam', BOX(1.9, 0.16, 0.16), 0, 1.2, z);         // A çatkılar arası bağ
  B.add('metal', CYL(0.12, 0.12, 2.25, 8), 0, CAT_PH, 0, 0, 0, Math.PI / 2);               // mil
  B.add('plank', BOX(0.7, 0.06, 2.3), 0, 0.89, -1.9);                                      // sapanın yattığı oluk
  B.add('wood', CYL(0.2, 0.2, 1.55, 10), 0, 1.0, -2.35, 0, 0, Math.PI / 2);               // vinç tamburu
  for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) B.add('wood', BOX(0.07, 1.0, 0.07), sx * 0.82, 1.0, -2.35, k * Math.PI / 4, 0, 0); // vinç kolları
  g.add(B.build('scat'));
  for (const sx of [-1, 1]) for (const z of [-1.9, 1.9]) {
    const W = GB();
    W.add('plank', CYL(0.5, 0.5, 0.18, 14), 0, 0, 0, 0, 0, Math.PI / 2);
    W.add('metal', CYL(0.52, 0.52, 0.1, 14), 0, 0, 0, 0, 0, Math.PI / 2);
    W.add('dark', CYL(0.12, 0.12, 0.28, 8), 0, 0, 0, 0, 0, Math.PI / 2);
    for (let k = 0; k < 2; k++) W.add('beam', BOX(0.06, 0.88, 0.1), sx * 0.1, 0, 0, k * Math.PI / 2, 0, 0);
    const w = W.build('scatW' + sx); w.position.set(sx * 1.45, 0.5, z); g.add(w);
  } }
  // Kol (mil çevresinde döner): uzun uç arkada (-z), kısa uç önde (+z)
  const piv = new THREE.Group(); piv.position.set(0, CAT_PH, 0);
  if (kit) piv.add(sgKit('Siege_Cat_Arm'));
  else { const A = GB();
    A.add('wood', BOX(0.3, 0.34, CAT_LA + CAT_SA), 0, 0, (CAT_SA - CAT_LA) / 2);
    A.add('wood', BOX(0.22, 0.24, CAT_LA * 0.55), 0, 0.2, -CAT_LA * 0.45);             // uzun kolu güçlendiren üst kiriş
    for (const z of [-CAT_LA + 0.3, -1.6, -0.35, 0.35, CAT_SA - 0.2]) A.add('metal', BOX(0.34, 0.38, 0.1), 0, 0, z); // demir kuşaklar
    A.add('metal', BOX(0.06, 0.06, 0.35), 0, 0, -CAT_LA - 0.1);                         // sapan kancası
    piv.add(A.build('scatArm')); }
  const cw = new THREE.Group(); cw.position.set(0, 0, CAT_SA);
  if (kit) cw.add(sgKit('Siege_Cat_Box'));
  else { const C = GB();
    for (const sx of [-1, 1]) C.add('metal', BOX(0.06, 0.55, 0.06), sx * 0.42, -0.28, 0);  // asma demirleri
    C.add('plank', BOX(1.1, 0.9, 1.0), 0, -1.0, 0);                                       // taş dolu sandık
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) C.add('beam', BOX(0.1, 0.94, 0.1), sx * 0.52, -1.0, sz * 0.47);
    C.add('beam', BOX(1.16, 0.1, 1.06), 0, -0.56, 0); C.add('beam', BOX(1.16, 0.1, 1.06), 0, -1.44, 0);
    for (let k = 0; k < 5; k++) C.add('stoneDark', ICO(1), (k % 3 - 1) * 0.3, -0.52, (k < 3 ? -0.2 : 0.22), k, k * 2, 0, 0.2, 0.15, 0.18); // üstten taşan taşlar
    cw.add(C.build('scatCw')); }
  piv.add(cw);
  const sling = new THREE.Group(); sling.position.set(0, 0, -CAT_LA - 0.2);
  for (const sx of [-1, 1]) { const r = mesh(BOX(0.03, 0.03, CAT_SL), mat.leather, sx * 0.09, 0, CAT_SL / 2); r.castShadow = false; sling.add(r); }
  const pouch = mesh(BOX(0.42, 0.12, 0.42), mat.leather, 0, 0, CAT_SL); sling.add(pouch);
  const stone = mesh(SPH(0.3), mat.stoneDark, 0, 0.2, CAT_SL); sling.add(stone);
  piv.add(sling); g.add(piv);
  const rope = mesh(BOX(0.05, 1, 0.05), mat.leather); rope.castShadow = false; g.add(rope); // vinçten kola halat
  g.userData = { piv, cw, sling, stone, rope };
  catPose(g, CAT_T0, 0.03, 1);
  return g;
}
const _cq = new THREE.Vector3(), _cr = new THREE.Vector3(0, 1, 0);
function catPose(g, th, psi, ropeOn) {
  const C = g.userData;
  C.piv.rotation.x = th; C.cw.rotation.x = -th;             // sandık hep dik asılı kalır
  C.sling.rotation.x = -(psi + th);                         // psi: sapanın dünyadaki açısı (+z'den +y'ye)
  C.rope.visible = !!ropeOn;
  if (ropeOn) { // vinç tamburunun üstünden uzun kolun ucuna
    const ty = CAT_PH + (CAT_LA + 0.1) * Math.sin(th), tz = -(CAT_LA + 0.1) * Math.cos(th), ay = 1.2, az = -2.35;
    _cq.set(0, ty - ay, tz - az); const L = _cq.length();
    C.rope.position.set(0, (ty + ay) / 2, (tz + az) / 2); C.rope.scale.set(1, L, 1);
    C.rope.quaternion.setFromUnitVectors(_cr, _cq.normalize());
  }
}
// Atış döngüsü (5 sn, host'un mancınık süresiyle aynı): t=0 tetik çekilir
function catAnim(t) {
  const sm = k => k * k * (3 - 2 * k), w0 = Math.PI / 2;
  if (t < 0.5) { const k = t / 0.5; return [lerp(CAT_T0, CAT_T1, k * k), lerp(0.03, (Math.PI - CAT_T1) - TAU, k ** 3), 0]; }
  if (t < 2.2) { const u = t - 0.5, th = w0 + (CAT_T1 - w0) * Math.cos(5 * u) * Math.exp(-2.2 * u); return [th, lerp((Math.PI - CAT_T1) - TAU, -Math.PI / 2 - TAU, sm(Math.min(1, u / 0.8))), 0]; }
  const th2 = w0 + (CAT_T1 - w0) * Math.cos(5 * 1.7) * Math.exp(-2.2 * 1.7);
  if (t < 4.4) { const k = sm((t - 2.2) / 2.2); return [lerp(th2, CAT_T0, k), t < 3.6 ? -Math.PI / 2 : lerp(-Math.PI / 2, 0.03, sm((t - 3.6) / 0.8)), 1]; }
  return [CAT_T0, 0.03, 1];
}
function animSiegeCat(dt) {
  const g = siegeCat; if (!g || !g.visible) return;
  const C = g.userData;
  if (C.t === undefined) { catPose(g, CAT_T0, 0.03, 1); C.stone.visible = true; return; }
  C.t += dt;
  const [th, psi, ro] = catAnim(C.t); catPose(g, th, psi, ro);
  if (C.pend && C.t >= CAT_REL) { // taş sapandan çıkar: uçuşu sapanın ucundan başlar
    C.stone.getWorldPosition(_cq);
    const m = mesh(SPH(0.32), mat.stoneDark); m.position.copy(_cq); scene.add(m);
    catStones.push({ m, t: 0, x0: _cq.x, y0: _cq.y, z0: _cq.z, x1: C.pend[0], z1: C.pend[1] });
    C.pend = null; C.stone.visible = false;
  }
  if (C.t > 4.4) C.stone.visible = true;                    // yeni taş yüklendi
  if (C.t > 5.5) C.t = undefined;
}

// 1.33: haritada Warband tarzı kale ve şehir (taş surlar, kare kuleler, donjon, evler); geometri bir kez kurulur, hepsi paylaşır
// 1.34: her yerleşke kendi tohumundan (id) üretilir: biçim, kuleler, donjon, ev dizilişi farklı
function gbRoundTower(B, x, z, r, h, roof) {
  B.add('stoneTD', SCYL(r + 0.3, 1.0, 12), x, 0.3, z);
  B.add('stoneT', SCYL(r, h, 12), x, h / 2, z);
  B.add('stoneTD', SCYL(r + 0.25, 0.4, 12), x, h + 0.2, z);
  const n = Math.max(6, Math.round(r * 5));
  for (let i = 0; i < n; i++) { const a = i / n * TAU; if (i % 2) continue; B.add('stoneT', SBOX(0.55, 0.9, 0.4), x + Math.cos(a) * (r + 0.05), h + 0.85, z + Math.sin(a) * (r + 0.05), 0, -a + Math.PI / 2, 0); }
  if (roof) B.add('roof', CONE(r + 0.35, r * 1.6 + 0.6, 12), x, h + 0.8 + r * 0.8 + 0.3, z);
}
function gbWindmill(B, x, z, hY) {
  const y = hY(x, z);
  B.add('stoneT', SCYL(1.0, 4.2, 10), x, y + 2.1, z);
  B.add('roof', CONE(1.25, 1.4, 10), x, y + 4.9, z);
  for (let i = 0; i < 2; i++) B.add('wood', BOX(0.22, 4.6, 0.08), x, y + 4.0, z + 1.15, 0, 0, 0.4 + i * Math.PI / 2);
  for (let i = 0; i < 4; i++) { const a = 0.4 + i * Math.PI / 2; B.add('plaster', BOX(0.7, 1.7, 0.04), x - Math.sin(a) * 1.3 + Math.cos(a) * 0.38, y + 4.0 + Math.cos(a) * 1.3 + Math.sin(a) * 0.38, z + 1.2, 0, 0, a); }
}
// Bir alt yapıyı (ev, çit) verilen noktaya ve yüksekliğe taşıyarak ekler
function gbAt(B, x, y, z, fn) { const Q = GB(); fn(Q); for (const mk in Q._P) for (const it of Q._P[mk]) { const [g, px = 0, py = 0, pz = 0, ...rest] = it; B.add(mk, g, px + x, py + y, pz + z, ...rest); } }
function mapCastleGB(s, city) {
  const r = rng(s.id * 7919 + (city ? 31 : 17)), B = GB();
  const base = HW(s.x, s.z), hY = (x, z) => HW(s.x + x, s.z + z) - base;
  const Rx = (city ? 11 : 7.2) * (0.92 + r() * 0.22), Rz = Rx * (0.78 + r() * 0.34), WH = (city ? 3.4 : 3.0) + r() * 0.6, T = 0.9;
  const round = r() < 0.5, twH = WH + 2.0 + r() * 0.8;
  B.add('stoneTD', SBOX(2 * Rx + 3, 2.4, 2 * Rz + 3), 0, -0.9, 0);
  for (const [x0, z0, x1, z1] of [[-Rx, -Rz, Rx, -Rz], [-Rx, Rz, Rx, Rz], [-Rx, -Rz, -Rx, Rz], [Rx, -Rz, Rx, Rz]]) {
    const L = Math.hypot(x1 - x0, z1 - z0), along = x0 === x1;
    B.add('stoneT', along ? SBOX(T, WH, L) : SBOX(L, WH, T), (x0 + x1) / 2, WH / 2, (z0 + z1) / 2);
    if (along) gbMerlonsZ(B, 'stoneT', z0 + 1.4, z1 - 1.4, WH, x0 + Math.sign(x0) * 0.3, 0.35, 1.5, 0.7, 0.7);
    else gbMerlons(B, 'stoneT', x0 + 1.4, x1 - 1.4, WH, z0 + Math.sign(z0) * 0.3, 0.35, 1.5, 0.7, 0.7);
  }
  // 1.36.2: her yapı kapladığı daireyi bırakır; evler bunlara ve birbirine değmeden yerleşir
  const occ = [], free = (x, z, rr) => !occ.some(o => Math.hypot(o[0] - x, o[1] - z) < o[2] + rr);
  const tower = (x, z, w, h) => { occ.push([x, z, w * 0.75 + 0.4]); return round ? gbRoundTower(B, x, z, w * 0.55, h, true) : gbTower(B, x, z, w, w, h, true); };
  for (const sx of [-Rx, Rx]) for (const sz of [-Rz, Rz]) tower(sx, sz, 2.8, twH);
  const mids = city ? [[0, -Rz], [-Rx, 0], [Rx, 0]] : (r() < 0.5 ? [[-Rx, 0], [Rx, 0]] : []);
  for (const [x, z] of mids) tower(x, z, 2.5, twH - 0.4);
  if (city) for (const sx of [-Rx * 0.5, Rx * 0.5]) tower(sx, Rz, 2.4, twH - 0.4);
  // kapı kulesi (güney)
  for (const sx of [-1.6, 1.6]) gbTower(B, sx, Rz + 0.2, 1.6, 2.4, WH + 1.6, false);
  B.add('dark', BOX(1.6, 2.2, 0.2), 0, 1.1, Rz + 0.5);
  // donjon: yeri ve biçimi değişir; sancak tepesinde
  const kh = city ? 9.5 : 7.6, kw = (city ? 5.0 : 4.0) + r() * 0.8;
  const kx = (r() - 0.5) * Rx * 0.6, kz = -Rz * (0.15 + r() * 0.3);
  occ.push([kx, kz, kw * 0.75 + 1.0], [0, Rz + 0.2, 2.6]);
  if (r() < 0.35) { gbRoundTower(B, kx, kz, kw * 0.55, kh, false); }
  else {
    gbTower(B, kx, kz, kw, kw * (0.85 + r() * 0.3), kh, false);
    if (r() < 0.6) { B.add('stoneT', SCYL(0.85, kh + 2.2, 10), kx + kw / 2, (kh + 2.2) / 2, kz - kw / 2); B.add('roof', CONE(1.2, 2.0, 10), kx + kw / 2, kh + 3.2, kz - kw / 2); }
  }
  if (city) { // büyük salon (çan kuleli) evlerden önce yer alır
    const hx = -kx * 0.8, hz = Rz * 0.35;
    if (free(hx, hz, 3.1) && free(hx, hz + 3.2, 1.3)) { occ.push([hx, hz, 3.1], [hx, hz + 3.2, 1.3]); gbHouse(B, hx, hz, 3.2, 5.5, 3.0, 0); B.add('stoneT', SBOX(1.6, 6.2, 1.6), hx, 3.1, hz + 3.2); B.add('roof', CONE(1.4, 2.4, 4), hx, 7.4, hz + 3.2, 0, Math.PI / 4, 0); }
  }
  // evler: donjondan, kulelerden, surdan ve kapı yolundan uzakta, birbirine girmeden (evin çapraz yarı boyu + 0.35 m pay)
  const want = city ? 10 + Math.floor(r() * 5) : 4 + Math.floor(r() * 3);
  for (let i = 0, n = 0; i < 200 && n < want; i++) {
    const w = 1.9 + r() * 0.9, d = 1.7 + r() * 0.6, h = city && r() < 0.5 ? 2.5 : 1.8, ry = Math.round(r() * 3) * Math.PI / 2 + (r() - 0.5) * 0.3, rr = Math.hypot(w, d) / 2 + 0.35;
    const x = (r() * 2 - 1) * (Rx - T - rr), z = (r() * 2 - 1) * (Rz - T - rr); // sura değmesin
    if (Math.abs(x) < 1.8 + rr && z > 0) continue; // kapı yolu
    if (!free(x, z, rr)) continue;
    occ.push([x, z, rr]); gbHouse(B, x, z, w, d, h, ry); n++;
  }
  if (city) { // surun dışında mahalle ve değirmen
    const sub = 5 + Math.floor(r() * 4);
    for (let i = 0, n = 0; i < 90 && n < sub; i++) {
      const a = (r() - 0.5) * 2.4, dist = Math.max(Rx, Rz) + 4 + r() * 6, x = Math.sin(a) * dist, z = Math.cos(a) * dist;
      const w = 2 + r() * 0.8, dd = 1.8 + r() * 0.5, ry = r() * TAU, rr = Math.hypot(w, dd) / 2 + 0.4;
      if (Math.abs(x) < 2.2 + rr || nearRiver(s.x + x, s.z + z, 2) || distRoad(s.x + x, s.z + z) < rr + 1.5) continue;
      if (Math.abs(x) < Rx + 1.5 + rr && Math.abs(z) < Rz + 1.5 + rr) continue; // surun içine/üstüne düşmesin
      if (!free(x, z, rr)) continue;
      occ.push([x, z, rr]); gbAt(B, x, hY(x, z), z, Q => gbHouse(Q, 0, 0, w, dd, 1.7, ry)); n++;
    }
    for (let k = 0; k < 8; k++) {
      const ma = r() * TAU, md = Math.max(Rx, Rz) + 9, mx = Math.cos(ma) * md, mz = Math.sin(ma) * md;
      if (nearRiver(s.x + mx, s.z + mz, 3) || distRoad(s.x + mx, s.z + mz) < 4 || !free(mx, mz, 2.6)) continue;
      occ.push([mx, mz, 2.6]); gbWindmill(B, mx, mz, hY); break;
    }
  }
  B.flag = [kx, kh + 0.5, kz];
  return B;
}
const mapCastleB = {};
function makeCityMesh(roofMat, s) {
  const B = mapCastleB[s.id] || (mapCastleB[s.id] = mapCastleGB(s, true));
  const g = B.build('mapS' + s.id, k => k === 'roof' ? roofMat : mat[k]); g.userData.flag = B.flag; return g;
}
function makeCastleMesh(roofMat, s) {
  const B = mapCastleB[s.id] || (mapCastleB[s.id] = mapCastleGB(s, false));
  const g = B.build('mapS' + s.id, k => k === 'roof' ? roofMat : mat[k]); g.userData.flag = B.flag; return g;
}
// Köy: evler, tarlalar (araziye oturur), çitli ağıl, kuyu, saman yığınları, bazen değirmen ya da ambar
function makeVillageMeshS(s) {
  const r = rng(s.id * 4099 + 5), B = GB();
  const base = HW(s.x, s.z), hY = (x, z) => HW(s.x + x, s.z + z) - base;
  const bad = (x, z, m) => nearRiver(s.x + x, s.z + z, m) || distRoad(s.x + x, s.z + z) < m;
  // 1.36.2: evler kendi boyutuna göre aralıklı (çapraz yarı boy + pay), kuyuya da değmez
  const hs = [[0, 0, 1.3]], want = 5 + Math.floor(r() * 4);
  for (let i = 0; i < 160 && hs.length - 1 < want; i++) {
    const a = r() * TAU, dd = 2.0 + r() * 6.5, x = Math.cos(a) * dd, z = Math.sin(a) * dd;
    const w = 2 + r() * 0.9, d = 1.7 + r() * 0.6, rr = Math.hypot(w, d) / 2 + 0.3;
    if (hs.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + rr) || bad(x, z, rr + 0.6)) continue;
    hs.push([x, z, rr, w, d]);
  }
  for (const [x, z, , w, d] of hs.slice(1)) {
    const y = hY(x, z);
    const B2 = GB(); gbHouse(B2, 0, 0, w, d, 1.6 + r() * 0.3, r() * TAU);
    // yüksekliğe oturt: parçaları kaydırarak ekle
    for (const mk in B2._P) for (const it of B2._P[mk]) { const [g, px = 0, py = 0, pz = 0, ...rest] = it; B.add(mk, g, px + x, py + y, pz + z, ...rest); }
  }
  // kuyu ve saman yığınları
  B.add('stoneT', SCYL(0.7, 0.8, 10), 0, hY(0, 0) + 0.4, 0); B.add('roof', CONE(1.0, 0.7, 4), 0, hY(0, 0) + 1.9, 0, 0, Math.PI / 4, 0);
  for (const sx of [-0.55, 0.55]) B.add('beam', BOX(0.1, 1.5, 0.1), sx, hY(0, 0) + 0.9, 0);
  for (let i = 0; i < 3; i++) { const a = r() * TAU, d = 7 + r() * 2, x = Math.cos(a) * d, z = Math.sin(a) * d; if (!bad(x, z, 1) && !hs.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + 1.0)) B.add('thatch', CONE(0.9, 1.5, 8), x, hY(x, z) + 0.7, z); }
  // tarlalar
  const FC = ['fieldA', 'fieldB', 'fieldC'];
  for (let i = 0, n = 0, want2 = 3 + Math.floor(r() * 3); i < 40 && n < want2; i++) {
    const a = r() * TAU, d = 11 + r() * 6, x = Math.cos(a) * d, z = Math.sin(a) * d, fw = 4 + r() * 3, fd = 5 + r() * 4, ry = a + (r() - 0.5) * 0.4;
    if (bad(x, z, Math.max(fw, fd) / 2 + 1) || hs.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + Math.hypot(fw, fd) / 2)) continue; // 1.36.2: tarla evin üstüne düşmez
    const y = hY(x, z), c = FC[Math.floor(r() * 3)];
    B.add(c, BOX(fw, 0.7, fd), x, y - 0.25, z, 0, ry, 0);
    if (c !== 'fieldC') for (let k = 0; k < 5; k++) { const o = (k - 2) * fw / 5.5, ox = Math.cos(ry) * o, oz = -Math.sin(ry) * o; B.add('fieldR', BOX(0.25, 0.75, fd - 0.4), x + ox, y - 0.2, z + oz, 0, ry, 0); }
    n++;
  }
  // çitli ağıl
  { const a = r() * TAU, x = Math.cos(a) * 9, z = Math.sin(a) * 9; if (!bad(x, z, 3) && !hs.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + 2.6)) { const y = hY(x, z), P = [[-2, -1.6], [2, -1.6], [2, 1.6], [-2, 1.6]]; for (let i = 0; i < 4; i++) { const [a0, b0] = P[i], [a1, b1] = P[(i + 1) % 4]; const B3 = GB(); gbFence(B3, a0, b0, a1, b1); for (const mk in B3._P) for (const it of B3._P[mk]) { const [g, px = 0, py = 0, pz = 0, ...rest] = it; B.add(mk, g, px + x, py + y, pz + z, ...rest); } } } }
  // bazen yel değirmeni ya da büyük ambar
  const ex = r();
  const clr = (x, z, rr) => !hs.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + rr);
  if (ex < 0.35) { const a = r() * TAU, x = Math.cos(a) * 10, z = Math.sin(a) * 10; if (!bad(x, z, 2) && clr(x, z, 2.4)) gbWindmill(B, x, z, hY); }
  else if (ex < 0.7) { const a = r() * TAU, x = Math.cos(a) * 8.5, z = Math.sin(a) * 8.5; if (!bad(x, z, 2.5) && clr(x, z, 3.0)) { const B2 = GB(); gbHouse(B2, 0, 0, 3.4, 4.6, 2.2, a); for (const mk in B2._P) for (const it of B2._P[mk]) { const [g, px = 0, py = 0, pz = 0, ...rest] = it; B.add(mk, g, px + x, py + hY(x, z), pz + z, ...rest); } } }
  const roofK = r() < 0.6 ? 'thatch' : 'roofVillage';
  return B.build('vil' + s.id, k => k === 'roof' ? mat[roofK] : mat[k]);
}
function makeCityMeshOld(roofMat) {
  const g = new THREE.Group();
  // Dış sur halkası ve büyük baş kule
  g.add(mesh(CYL(4.6, 5.0, 2.2, 8), mat.stoneDark, 0, 1.1, 0));
  const keep = mesh(BOX(4.8, 5.2, 4.8), mat.stone, 0, 2.6, 0); keep.receiveShadow = true; g.add(keep);
  const roof = mesh(CONE(3.8, 3.0, 4), roofMat, 0, 6.7, 0); roof.rotation.y = Math.PI / 4; g.add(roof);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    const tx = Math.cos(a) * 4.5, tz = Math.sin(a) * 4.5;
    g.add(mesh(CYL(0.75, 0.9, 4.5, 6), mat.stone, tx, 2.25, tz));
    g.add(mesh(CONE(1.05, 1.6, 6), roofMat, tx, 5.2, tz));
  }
  return g;
}

function makeCastleMeshV33(roofMat) {
  const B = mapCastleB.c || (mapCastleB.c = mapCastleGB(false));
  return B.build('mapC', k => k === 'roof' ? roofMat : mat[k]);
}
function makeCastleMeshOld(roofMat) {
  const g = new THREE.Group();
  const keep = mesh(BOX(4.0, 3.4, 4.0), mat.stone, 0, 1.7, 0); keep.receiveShadow = true; g.add(keep);
  const roof = mesh(CONE(3.2, 2.2, 4), roofMat, 0, 4.5, 0); roof.rotation.y = Math.PI / 4; g.add(roof);
  for (const [ox, oz] of [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]]) {
    g.add(mesh(CYL(0.65, 0.8, 3.9, 6), mat.stone, ox, 1.95, oz));
    g.add(mesh(CONE(0.95, 1.4, 6), roofMat, ox, 4.6, oz));
  }
  return g;
}

function makeVillageMesh() {
  const g = new THREE.Group();
  for (const [hx, hz, s] of [[-1.6, -1.0, 1.0], [1.7, -0.6, 0.85], [0.1, 1.6, 0.95]]) {
    g.add(mesh(BOX(1.8 * s, 1.3 * s, 1.6 * s), mat.wood, hx, 0.65 * s, hz));
    const r = mesh(CONE(1.5 * s, 1.2 * s, 4), mat.roofVillage, hx, 1.85 * s, hz);
    r.rotation.y = Math.PI / 4;
    g.add(r);
  }
  return g;
}

// 1.24: krallık sancakları: 0 Sancak (altın yıldız), 1 Kayra (Göktürk kurdu), 2 Safarid (Memlük hilali),
// 3 Arion (çift başlı kartal), 4 Severia (çift ağızlı balta), 5 Valen (taçlı kalkan), b haydut (kemikler), h kelle avcısı (hedef)
let flagPat = null; // 1.32: önizlemede geçici desen
const curPat = () => { try { return worldState.dyn.p | 0; } catch (e) { return 0; } };
const FLAG_BG = { '-1': '#8a7350', 0: '#2f5fa8', 1: '#1fa99a', 2: '#e9a02c', 3: '#7e1626', 4: '#234973', 5: '#1f6f43', 6: '#5b2f8c', b: '#17171a', h: '#f1efe8' };
function drawFlag(k, c) {
  const g = c.getContext('2d'), W = c.width, H = c.height;
  g.fillStyle = FLAG_BG[k] || '#555'; g.fillRect(0, 0, W, H);
  g.save(); g.translate(W / 2, H / 2); g.scale(W / 128, H / 80);
  const poly = (pts, col, mx = 1) => { g.fillStyle = col; g.beginPath(); g.moveTo(pts[0] * mx, pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i] * mx, pts[i + 1]); g.closePath(); g.fill(); };
  const dot = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  const k1 = String(k);
  if (k1 === '1') {
    const gold = '#f2c94c';
    poly([-28, 2, -12, -6, -2, -12, 0, -14, 4, -32, 10, -16, 16, -30, 20, -12, 26, -2, 28, 26, 6, 26, -2, 14, -14, 10, -26, 8], gold);
    dot(2, -4, 2.4, '#0f5f57');
    g.strokeStyle = '#0f5f57'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-26, 6); g.lineTo(-13, 6); g.stroke();
  } else if (k1 === '2') {
    dot(0, 0, 21, '#fbf6e8'); dot(8, -4, 18, FLAG_BG[2]);
    poly([-64, 30, 64, 30, 64, 36, -64, 36], '#9a2a1a'); poly([-64, -36, 64, -36, 64, -30, -64, -30], '#9a2a1a');
  } else if (k1 === '3') {
    const gold = '#e8c25a';
    for (const m of [1, -1]) {
      poly([-5, -2, -30, -22, -35, -9, -30, -4, -34, 4, -26, 6, -28, 14, -14, 10, -6, 10], gold, m);
      poly([-3, -4, -12, -14, -8, -19, 2, -6], gold, m);
      poly([-15, -17, -22, -15, -15, -13], gold, m);
      poly([-14, -24, -8, -24, -8, -21, -14, -21], gold, m);
    }
    dot(-11, -16, 5, gold); dot(11, -16, 5, gold);
    g.fillStyle = gold; g.beginPath(); g.ellipse(0, 4, 7, 12, 0, 0, TAU); g.fill();
    poly([-6, 14, 6, 14, 10, 30, 0, 25, -10, 30], gold);
  } else if (k1 === '4') {
    // 1.37 Severia Knezliği: buz mavisi/lacivert zemin üstüne gümüş çift ağızlı balta
    const ice = '#e2eef8', gold = '#d8b25a';
    poly([-3, -32, 3, -32, 3, 32, -3, 32], gold); // balta sapı
    for (const m of [1, -1]) poly([3, -18, 24, -26, 28, -8, 22, 8, 3, 2], ice, m); // çift ağız
    dot(0, -10, 4.5, FLAG_BG[4]);
  } else if (k1 === '5') {
    // 1.37 Valen Krallığı: zümrüt zemin üstüne altın kalkan ve taç
    const gold = '#f2c94c', cream = '#fbf6e8';
    poly([-18, -10, 18, -10, 16, 12, 0, 28, -16, 12], gold);
    poly([-12, -5, 12, -5, 10, 9, 0, 21, -10, 9], FLAG_BG[5]);
    poly([-14, -14, -10, -28, -3, -18, 0, -30, 3, -18, 10, -28, 14, -14], cream); // taç
    dot(0, 6, 4, gold);
  } else if (k1 === '6') {
    // 2.2.0 Asiler: mor zemin üstüne havaya kalkmış kılıç ve onu taşıyan taç
    const gold = '#f2c94c', cream = '#fbf6e8';
    poly([-3.5, 14, -3.5, -24, 0, -33, 3.5, -24, 3.5, 14], cream); poly([-13, 8, 13, 8, 13, 13, -13, 13], gold);
    poly([-20, 32, -24, 4, -12, 18, 0, 10, 12, 18, 24, 4, 20, 32], gold); dot(-24, 3, 3.4, cream); dot(24, 3, 3.4, cream);
  } else if (k1 === '0') {
    drawPattern(g, (flagPat ?? curPat()) | 0, flagFg(FLAG_BG[0]), FLAG_BG[0]);
  } else if (k1 === 'b') {
    g.strokeStyle = '#8d8d8d'; g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-22, -18); g.lineTo(22, 22); g.moveTo(22, -18); g.lineTo(-22, 22); g.stroke();
    dot(0, -4, 11, '#c9c9c9'); dot(-4, -5, 2.6, '#17171a'); dot(4, -5, 2.6, '#17171a');
  } else if (k1 === 'h') {
    g.strokeStyle = '#26221c'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 20, 0, TAU); g.stroke();
    g.beginPath(); g.arc(0, 0, 10, 0, TAU); g.stroke(); dot(0, 0, 3.5, '#a3271f');
  }
  g.restore();
}
const flagMats = {}, flagUrls = {};
function flagMat(k) {
  if (flagMats[k]) return flagMats[k];
  const c = document.createElement('canvas'); c.width = 128; c.height = 80; drawFlag(k, c);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.85 }); m.userData.cv = c;
  return (flagMats[k] = m);
}
function flagURL(k) {
  if (flagUrls[k]) return flagUrls[k];
  const c = document.createElement('canvas'); c.width = 64; c.height = 40; drawFlag(k, c);
  return (flagUrls[k] = c.toDataURL());
}
const flagImg = k => `<img src="${flagURL(k)}" alt="" style="height:15px;width:24px;vertical-align:-2px;border-radius:2px;margin-right:6px;box-shadow:0 0 0 1px rgba(0,0,0,.5)">`;
// Kale ve şehirlerin tepesinde sahibinin sancağı dalgalanır
function addSettleFlag(s, model) {
  const [fx, top, fz] = model.userData.flag || [0, s.type === 'city' ? 10.1 : 8.1, 0], L = 3.6; // 1.34: sancak donjonun tepesinde (yeri yerleşkeye göre)
  model.add(mesh(CYL(0.07, 0.09, L, 6), mat.wood, fx, top + L / 2, fz));
  model.add(mesh(CONE(0.14, 0.3, 6), mat.gold, fx, top + L + 0.15, fz));
  const cg = new THREE.PlaneGeometry(2.6, 1.6, 10, 2); cg.translate(1.3, 0, 0);
  const cloth = new THREE.Mesh(cg, flagMat(s.owner)); cloth.position.set(fx + 0.08, top + L - 0.85, fz); cloth.castShadow = true;
  cloth.userData.base = Float32Array.from(cg.attributes.position.array);
  model.add(cloth); flags.push(cloth); s.flag = cloth;
}

// 1.25: hanedan rengi — oyuncu askerleri, çatılar ve sancak bu renge boyanır; yol arkadaşı farklı renkte kalır
const DYN_COL = { mavi: ['#6d9ae6', 0x2f5fa8, 0x1d3a6b, 'Mavi'], mor: ['#b794f4', 0x6b46c1, 0x43307a, 'Mor'], yesil: ['#68d391', 0x2f8f46, 0x1d5a2c, 'Yeşil'], lacivert: ['#8ea2ff', 0x24358a, 0x141f52, 'Lacivert'],
  kahve: ['#d0a070', 0x7a4a24, 0x4a2c14, 'Kahverengi'], siyah: ['#b8b8c0', 0x2a2a2e, 0x151517, 'Siyah'], gumus: ['#d6dde4', 0x8d98a3, 0x58616b, 'Gümüş'], pembe: ['#f49ac1', 0xc2477f, 0x7a2550, 'Pembe'],
  zeytin: ['#c2cf6e', 0x6b7a2a, 0x414b17, 'Zeytin'], beyaz: ['#f4f1ea', 0xe2ded2, 0x9c968a, 'Beyaz'] };
// 1.32: sancak desenleri
const FLAG_P = ['Yıldız', 'Hilal', 'Üç hilal', 'Haç', 'Çapraz şerit', 'Üç nokta', 'Kule', 'Kılıç', 'Güneş', 'Ok başı'];
function drawPattern(g, p, fg, bg) {
  const poly = pts => { g.fillStyle = fg; g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fill(); };
  const dot = (x, y, r, c = fg) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  if (p === 1) { dot(-3, 0, 22); dot(5, -3, 18.5, bg); }
  else if (p === 2) for (const [x, y] of [[-26, -14], [26, -14], [0, 16]]) { dot(x - 2, y, 11); dot(x + 2.5, y - 1.5, 9.2, bg); }
  else if (p === 3) { poly([-64, -7, 64, -7, 64, 7, -64, 7]); poly([-18, -40, -4, -40, -4, 40, -18, 40]); }
  else if (p === 4) { poly([-64, -40, -40, -40, 64, 24, 64, 40, 40, 40, -64, -24]); }
  else if (p === 5) { dot(-22, -12, 9); dot(22, -12, 9); dot(0, 16, 9); }
  else if (p === 6) { poly([-16, 30, -16, -12, 16, -12, 16, 30]); for (const x of [-16, -3, 10]) poly([x, -12, x, -22, x + 6, -22, x + 6, -12]); g.fillStyle = bg; g.fillRect(-5, 12, 10, 18); }
  else if (p === 7) { poly([-3, -34, 3, -34, 3, 16, 0, 22, -3, 16]); poly([-16, 14, 16, 14, 16, 19, -16, 19]); poly([-3, 19, 3, 19, 3, 31, -3, 31]); dot(0, 34, 4); }
  else if (p === 8) { dot(0, 0, 13); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, c = Math.cos(a), s = Math.sin(a); poly([c * 16 - s * 4, s * 16 + c * 4, c * 29, s * 29, c * 16 + s * 4, s * 16 - c * 4]); } }
  else if (p === 9) { poly([-30, -6, 0, -30, 30, -6, 30, 6, 0, -18, -30, 6]); poly([-30, 16, 0, -8, 30, 16, 30, 28, 0, 4, -30, 28]); }
  else { poly([-14, -14, 14, -14, 14, 14, -14, 14]); g.rotate(Math.PI / 4); poly([-14, -14, 14, -14, 14, 14, -14, 14]); }
}
// Açık zemin üstünde koyu, koyu zemin üstünde altın desen
const flagFg = hex => { const n = parseInt(hex.slice(1), 16), l = ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) / 255; return l > 0.62 ? '#2a2620' : '#f2c94c'; };
// 1.32: komutanın görünüşü: f yüz (0-4), h saç rengi (0-2), b erkekte sakal / kadında uzun saç
const cleanAp = a => ({ f: Math.max(0, Math.min(4, (a && a.f) | 0)), h: Math.max(0, Math.min(2, (a && a.h) | 0)), b: a && a.b === 0 ? 0 : 1 });
let allyCol = '#b794f4', plG = ['m', 'm'], plA = [cleanAp(), cleanAp()], portraitBare = 0;
function applyDyn() {
  if (!worldState.dyn) worldState.dyn = { n: 'Sancak', c: 'mavi', p: 0 };
  const C = DYN_COL[worldState.dyn.c] || DYN_COL.mavi, A = worldState.dyn.c === 'mor' ? DYN_COL.mavi : DYN_COL.mor;
  KINGDOMS[0].c = C[0]; allyCol = A[0];
  mat.team[0].color.setHex(C[1]); mat.teamDark[0].color.setHex(C[2]); mat.roofBlue.color.setHex(C[1]);
  mat.ally2.color.setHex(A[1]); mat.ally2Dark.color.setHex(A[2]);
  FLAG_BG[0] = '#' + C[1].toString(16).padStart(6, '0');
  const fm = flagMat(0); drawFlag(0, fm.userData.cv); fm.map.needsUpdate = true; delete flagUrls[0];
  syncRealmName();
}
const plTitle = sl => (PL(sl).ch && PL(sl).ch.g === 'f') ? 'Hatun' : 'Bey';
const fullName = c => ((c.fn || '') + (c.ln ? ' ' + c.ln : '')).trim();
// Ad kutularına yalnız harf, boşluk ve tire girer (başka oyuncunun ekranında kod çalışmasın)
const cleanName = (v, n = 24) => String(v || '').replace(/[^\p{L}\p{M} \-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, n);
const chInfo = () => ({ dy: worldState.dyn, gn: [PL(0).ch.g || 'm', PL(1).ch.g || 'm'], ap: [cleanAp(PL(0).ch.ap), cleanAp(PL(1).ch.ap)] });
function netCh(d) {
  names = (d.names || names).map((x, i) => cleanName(x) || (i ? 'Müttefik' : 'Ev Sahibi'));
  if (d.dy) worldState.dyn = { n: cleanName(d.dy.n, 14) || 'Sancak', c: DYN_COL[d.dy.c] ? d.dy.c : 'mavi', p: Math.max(0, Math.min(9, d.dy.p | 0)) };
  if (d.gn) plG = [d.gn[0] === 'f' ? 'f' : 'm', d.gn[1] === 'f' ? 'f' : 'm'];
  if (d.ap) plA = [cleanAp(d.ap[0]), cleanAp(d.ap[1])];
  applyDyn();
}

// 1.59.0: haritadaki birlik — gerçek oranlı at (gövde, boyun, baş, yele, kuyruk, eyer, örtü) ve üstünde zırhlı süvari
// (miğfer, pelerin, dizginleri tutan kollar, üzengideki bacaklar), elinde sancak. Gövde malzeme başına tek parça;
// dört bacak ayrı döner (yürürken adım atar, dururken durur). ci: at donu.
function makeMapPawn(bannerMat, fMat, ci = 0, arm = 1) { // arm 0 (1.76.0): zırhsız süvari: düz kıyafet, başı açık
  const g = new THREE.Group(), hm = mat.horse[Math.abs(ci | 0) % mat.horse.length];
  const R = k => k === 'hide' ? hm : k === 'cloth' ? bannerMat : mat[k];
  const P = partList();
  const at = AT.ok ? makeHorse2(ci, bannerMat) : null; // 1.79.0: yeni at (haritada zırhsız)
  if (!at) { // eski at
  P.add('hide', CYL(0.38, 0.36, 1.3, 12), 0, 1.4, -0.02, Math.PI / 2, 0, 0, 0.92, 1, 1.05);
  P.add('hide', SPH(0.4), 0, 1.42, 0.62, 0, 0, 0, 0.9, 1, 0.9);
  P.add('hide', SPH(0.41), 0, 1.44, -0.66, 0, 0, 0, 0.92, 0.98, 0.9);
  P.add('hide', CYL(0.17, 0.27, 0.95, 10), 0, 1.92, 0.88, 0.6, 0, 0, 0.85, 1, 1);
  P.add('hide', BOX(0.26, 0.3, 0.42), 0, 2.28, 1.2, 0.35, 0, 0);
  P.add('hide', CYL(0.11, 0.14, 0.34, 8), 0, 2.19, 1.47, 1.95, 0, 0, 0.9, 1, 1);
  P.add('mane', CONE(0.045, 0.15, 4), 0.08, 2.47, 1.08, -0.2); P.add('mane', CONE(0.045, 0.15, 4), -0.08, 2.47, 1.08, -0.2);
  P.add('mane', BOX(0.07, 0.95, 0.15), 0, 2.03, 0.72, 0.6, 0, 0);
  P.add('mane', CYL(0.05, 0.12, 0.85, 6), 0, 1.25, -1.08, 0.35, 0, 0);
  P.add('mane', BOX(0.27, 0.04, 0.04), 0, 2.33, 1.26, 0.35, 0, 0);
  P.add('leather', BOX(0.06, 0.3, 0.05), 0, 2.2, 1.35, 0.35, 0, 0);
  P.add('leather', BOX(0.56, 0.1, 0.62), 0, 1.79, -0.08);
  P.add('leather', BOX(0.4, 0.2, 0.08), 0, 1.89, -0.38);
  P.add('cloth', BOX(0.84, 0.52, 0.9), 0, 1.47, -0.08);
  }
  // Süvari
  for (const sx of [1, -1]) {
    P.add('cloth', CYL(0.1, 0.085, 0.46, 8), 0.22 * sx, 1.98, 0.1, 1.25, 0, 0);          // uyluk
    P.add('dark', CYL(0.08, 0.065, 0.5, 8), 0.33 * sx, 1.7, 0.3, 0.12, 0, 0);            // baldır
    P.add('mane', BOX(0.13, 0.12, 0.24), 0.33 * sx, 1.42, 0.36);                          // çizme
    P.add('cloth', CYL(0.075, 0.06, 0.42, 8), 0.33 * sx, 2.36, 0.12, 0.55, 0, 0.12 * sx); // kol
    P.add('skin', SPH(0.065), 0.25 * sx, 2.19, 0.32);                                     // el
    P.add(arm ? 'metal' : 'cloth', SPH(0.11), 0.3 * sx, 2.55, -0.04, 0, 0, 0, 1, 0.7, 1); // omuzluk
  }
  if (!at) P.add('leather', BOX(0.5, 0.04, 0.04), 0, 2.19, 0.6, 0.25, 0, 0);                     // dizgin
  P.add('cloth', CYL(0.23, 0.3, 0.64, 10), 0, 2.28, -0.05);                               // gövde (kaftan)
  if (arm) P.add('metal', CYL(0.235, 0.26, 0.36, 10), 0, 2.41, -0.05);                    // zincir zırh
  P.add('leather', CYL(0.31, 0.31, 0.07, 10), 0, 2.06, -0.05);                            // kemer
  if (arm) P.add('cloth', BOX(0.52, 0.72, 0.05), 0, 2.22, -0.33, -0.22, 0, 0);                     // pelerin
  P.add('skin', CYL(0.075, 0.085, 0.14, 8), 0, 2.66, -0.04);                              // boyun
  P.add('skin', SPH(0.15), 0, 2.82, -0.02, 0, 0, 0, 0.95, 1.05, 1);                      // baş
  P.add('mane', BOX(0.2, 0.1, 0.06), 0, 2.71, 0.1);                                       // sakal
  if (!arm) P.add('mane', SPH(0.155), 0, 2.86, -0.055, 0, 0, 0, 1.02, 0.98, 1);           // saç
  else {
  P.add('metal', CONE(0.175, 0.3, 10), 0, 3.03, -0.02);                                   // sivri miğfer
  P.add('metal', CYL(0.17, 0.17, 0.08, 10), 0, 2.9, -0.02);
  P.add('metal', BOX(0.03, 0.14, 0.03), 0, 2.82, 0.15);                                   // burunluk
  }
  // Sancak direği sol elde
  P.add('wood', CYL(0.04, 0.045, 3.1, 5), -0.3, 2.85, 0.3);
  P.add('metal', CONE(0.06, 0.2, 5), -0.3, 4.5, 0.3);
  delete P.add;
  addParts(g, (arm ? 'mpawn' : 'mpawn0') + (at ? 'y' : ''), P, R);
  let flag;
  if (fMat) { flag = new THREE.Mesh(geo('pawnFlag', () => new THREE.PlaneGeometry(1.4, 0.9)), fMat); flag.position.set(-0.3, 3.92, -0.42); flag.rotation.y = Math.PI / 2; }
  else flag = mesh(BOX(0.08, 0.95, 1.2), bannerMat, -0.3, 3.85, -0.42);
  g.add(flag);
  if (at) { const d = at.userData; g.add(at); Object.assign(g.userData, { at: d, skel: d.skel, legs: d.legs, ph: 0, amt: 0 }); return g; }
  const LG = partList();
  LG.add('hide', CYL(0.11, 0.075, 0.58, 8), 0, -0.29, 0);
  LG.add('hide', SPH(0.07), 0, -0.56, 0);
  LG.add('hide', CYL(0.058, 0.062, 0.42, 6), 0, -0.78, 0);
  LG.add('hide', CYL(0.075, 0.09, 0.11, 8), 0, -1.0, 0.01);
  delete LG.add;
  const legs = [];
  for (const [x, z] of [[0.24, 0.66], [-0.24, 0.66], [0.24, -0.7], [-0.24, -0.7]]) {
    const l = new THREE.Group(); l.position.set(x, 1.06, z);
    addParts(l, 'mpleg', LG, R); g.add(l); legs.push(l);
  }
  g.userData.legs = legs; g.userData.ph = 0; g.userData.amt = 0;
  return g;
}
// Haritadaki birliğin yürüyüşü: konum değiştikçe bacaklar adım atar (dörtnala değil, tırıs), dururken yavaşça durur.
// Döndürdüğü değer gövdenin hafif inip kalkması (metre).
function pawnGait(g, x, z) {
  const u = g.userData.gp ? g.userData.gp.userData : g.userData;
  if (!u.legs) return 0;
  const now = performance.now() / 1000, dt = Math.min(0.1, u.t ? now - u.t : 0);
  const d = u.lx === undefined ? 0 : Math.hypot(x - u.lx, z - u.lz);
  u.t = now; u.lx = x; u.lz = z;
  const sp = dt > 0 ? d / dt : 0, mv = sp > 0.6 && sp < 80 ? 1 : 0;
  u.amt += (mv - u.amt) * Math.min(1, dt * 6);
  u.ph += dt * (4 + Math.min(sp, 20) * 0.45) * (mv ? 1 : u.amt);
  const A = 0.55 * u.amt, ph = u.ph;
  u.legs[0].rotation.x = Math.sin(ph) * A; u.legs[3].rotation.x = Math.sin(ph) * A;
  u.legs[1].rotation.x = Math.sin(ph + Math.PI) * A; u.legs[2].rotation.x = Math.sin(ph + Math.PI) * A;
  if (u.at) { u.at.ph = ph; u.at.knees.forEach((k, i) => k.rotation.x = (i < 2 ? 1 : -0.7) * Math.max(0, Math.cos(ph + (i === 1 || i === 2 ? Math.PI : 0))) * A * 1.5); at2Anim(u.at, null, dt, u.amt * 4, 0); }
  return Math.abs(Math.sin(ph)) * 0.09 * u.amt;
}

function animateFlags(t) {
  for (const f of flags) {
    const p = f.geometry.attributes.position, b = f.userData.base;
    for (let i = 0; i < p.count; i++) {
      const x = b[i * 3];
      p.setZ(i, Math.sin(x * 2.2 - t * 4) * 0.22 * x / 2.2);
      p.setY(i, b[i * 3 + 1] - x * 0.06);
    }
    p.needsUpdate = true; f.geometry.computeVertexNormals();
  }
  cloudGroup.rotation.y = t * 0.004; // 1.2.1: bulutlar yavaşça süzülür, kamerayla birlikte gelir
  cloudGroup.position.set(camera.position.x, 0, camera.position.z);
  if (skyDome) skyDome.position.set(camera.position.x, 0, camera.position.z); // 1.33: gök kubbesi kamerayla gelir (ufukta delik kalmaz)
}

