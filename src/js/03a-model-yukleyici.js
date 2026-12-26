// ---------- 1.36.12: BLENDER MODELLERİ (GLB) ----------
// Modeller assets/ klasöründen yüklenir. Yüklenemezse (ağ yok, dosya yok) oyun kodla çizilen eski yapılarla çalışmaya devam eder.
// Üst düzey await: oyun, modeller hazır olunca (yavaş ağda beklenir; ağ LD_STALL kadar susarsa vazgeçilir) başlar; sahne kurucular modeli eşzamanlı kullanabilsin diye.
const MODELS = {};
// 1.60.1: yükleme ekranındaki ilerleme çubuğu
let ldN = 0, ldTot = 1;
function ldStep() {
  ldN++;
  const t = document.getElementById('ldTxt'), b = document.getElementById('ldBar');
  if (t && !document.getElementById('loading').classList.contains('done')) { t.textContent = `Modeller yükleniyor… ${Math.min(ldN, ldTot)} / ${ldTot}`; if (b) b.style.width = Math.min(96, 8 + 88 * ldN / ldTot) + '%'; }
}
// 1.85.2: sabit süre sınırı yok. Yavaş ama akan indirme beklenir; hiçbir dosyadan LD_STALL boyunca veri gelmezse o dosya bir kez daha denenir.
// (Eskiden 12 sn'de inmeyen dosya bırakılıyor, yeni insanların yerine eski modeller çıkıyordu.)
const LD_STALL = 15000, LD_MAX = 180000;
let ldByte = performance.now();
async function getBin(url, left = 1) {
  const ac = new AbortController(), t0 = performance.now(); ldByte = Math.max(ldByte, t0);
  const iv = setInterval(() => { const n = performance.now(); if (n - ldByte > LD_STALL || n - t0 > LD_MAX) ac.abort(); }, 1000);
  try {
    const r = await fetch(url, { signal: ac.signal }); if (!r.ok) throw Object.assign(new Error(r.status), { yok: 1 });
    ldByte = performance.now(); if (!r.body) return await r.arrayBuffer();
    const rd = r.body.getReader(), L = []; let n = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break; ldByte = performance.now(); L.push(value); n += value.length; }
    const o = new Uint8Array(n); n = 0; for (const v of L) { o.set(v, n); n += v.length; } return o.buffer;
  } catch (e) {
    clearInterval(iv); if (left > 0 && !e.yok && performance.now() - t0 < LD_MAX) { ldByte = performance.now(); return getBin(url, left - 1); } throw e;
  } finally { clearInterval(iv); }
}
async function loadModel(key, url) {
  try {
    const gltf = await new GLTFLoader().parseAsync(await getBin(url), 'assets/');
    gltf.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    MODELS[key] = gltf.scene;
  } catch (e) { console.warn('model yüklenemedi:', key, e); }
  ldStep();
}
// 1.80.0: insan parçaları (06b okur)
let KISI_BIN = null;
async function loadKisi() {
  try { KISI_BIN = await getBin('assets/Kisi.bin'); } catch (e) { console.warn('insan modelleri yüklenemedi', e); }
  ldStep();
}
// 1.46.1: şehirlerin "_Sloped" (eğimli zemin) modelleri yüklenmez: haritada her yerleşkenin zemini düz. Gerekirse WORLD_MODEL_KEYS'e eklenir.
// 1.46: dünya haritası yerleşke modelleri (5 krallık stilinde köy, şehir, kale + 5 meslek köyü). Hepsi aynı anda yüklenir.
const WORLD_KINGDOM_NAMES = { 1: 'Kayra', 2: 'Safarid', 3: 'Arion', 4: 'Severia', 5: 'Valen' };
const WORLD_VILLAGE_JOBS = ['Fishing', 'GrainMill', 'Livestock', 'Lumber', 'Mining'];
const WORLD_MODEL_KEYS = [
  ...Object.values(WORLD_KINGDOM_NAMES).flatMap(k => ['Village_' + k, 'City_' + k + '_Flat', 'Castle_' + k]),
  ...WORLD_VILLAGE_JOBS.map(j => 'Village_' + j)
];
// 1.47.11: haydut sığınakları (bölgeye göre mağara, orman kampı ya da kazıklı çit)
const HIDEOUT_MODEL_KEYS = ['Bandit_Hideout_Cave', 'Bandit_Hideout_Forest', 'Bandit_Hideout_Palisade'];
// 1.47.11: şehir/kale gezintisinin yapıları ve eşyaları (avlu evleri, iç kule, demirci, han, arena, pazar tezgâhları, kuyu, fıçı, sandık, araba)
const WALK_MODEL_KEYS = ['Castle_Keep', 'Castle_Burclar', 'Castle_Keep_Grand', 'City_Stable_Large', 'City_Stable_Open', 'City_Training_Yard_Large', 'House_Stone_Leanto', 'House_Stone_Dormer', 'Prop_Agaclar', 'Siege_Kit', // 1.72.0, 1.73.0, 1.78.0
  'City_Arena_4x', 'City_Barracks', 'City_Guildhall', 'City_Stable', 'City_Training_Yard', 'City_Blacksmith', 'City_Tavern', 'House_Single', 'House_L_2Story', 'House_Row_3x',
  'Prop_Barrel_Cluster', 'Prop_Bench_Table', 'Prop_Cart', 'Prop_Crate_Cluster', 'Prop_Firewood_Rack', 'Prop_Hitching_Post', 'Prop_Market_Stall_A', 'Prop_Market_Stall_B',
  'Prop_Market_Stall_C', 'Prop_Market_Stall_D', 'Prop_Notice_Board', 'Prop_Torch_Stand', 'Prop_Well', 'Weapon_Defense_Ballista', 'Weapon_Oil_Cauldron',
  'Castle_Wall_Straight', 'Castle_Tower_Corner', 'Castle_Tower_Straight', 'Castle_Gatehouse', 'Castle_Gate_Doors', 'Castle_Stairs_Wall_V2', 'Castle_Tower_Short', 'Castle_Gate_Bridge',
  // 1.62.0: yeni avlu eşyaları (çeşme, fener direği, sancak, mangal, saman, ikmal arabası, silah sergisi, barikat)
  'Prop_Stone_Fountain', 'Prop_Lantern_Post', 'Prop_Banner_Standard', 'Prop_Brazier_Stand', 'Prop_Hay_Bales', 'Prop_Supply_Wagon', 'Prop_Armory_Display', 'Prop_Guard_Barricade'];
// 1.47.10: kayıtlı düzen nihai haritadan eskiyse (rev) yok sayılır
function savedLayoutOk(o) { return o && (o.rev || 0) >= DEFAULT_SETTLE_REV ? o : null; }
// 1.47.2: düzende (kayıtlı ya da varsayılan) seçilmiş özel görünümler de açılışta yüklenir (ör. eğimli şehir modelleri)
const LAYOUT_MODEL_KEYS = (() => {
  try {
    const o = savedLayoutOk(JSON.parse(localStorage.getItem('sancak_yerlesim') || 'null')) || (DEFAULT_SETTLE_LAYOUT && { list: DEFAULT_SETTLE_LAYOUT });
    return [...new Set(((o && o.list) || []).map(e => e.st).filter(k => typeof k === 'string' && /^(City|Castle|Village)_[A-Za-z_]+$/.test(k) && !WORLD_MODEL_KEYS.includes(k)))];
  } catch (err) { return []; }
})();
ldTot = 3 + WORLD_MODEL_KEYS.length + HIDEOUT_MODEL_KEYS.length + WALK_MODEL_KEYS.length + LAYOUT_MODEL_KEYS.length;
await Promise.all([loadKisi(), loadModel('tasev', 'assets/tasev.glb'), loadModel('At', 'assets/At.glb'), ...[...WORLD_MODEL_KEYS, ...HIDEOUT_MODEL_KEYS, ...WALK_MODEL_KEYS, ...LAYOUT_MODEL_KEYS].map(k => loadModel(k, 'assets/' + k + '.glb'))]);
// 1.72.0: burçlar ve demir parmaklık tek dosyada (dokular bir kez iner); her nesne kendi adıyla ayrı model olur
if (MODELS.Castle_Burclar) for (const o of MODELS.Castle_Burclar.children.slice()) MODELS[o.name] = o;
if (MODELS.Prop_Agaclar) for (const o of MODELS.Prop_Agaclar.children.slice()) MODELS[o.name] = o; // 1.73.0: ağaç türleri
if (MODELS.Siege_Kit) for (const o of MODELS.Siege_Kit.children.slice()) MODELS[o.name] = o; // 1.78.0: kuşatma araçları, siperler ve ordugâh
// modelden kopya: geometri ve malzeme paylaşılır (ek GPU belleği yok)
function modelClone(key, x, y, z, ry = 0, s = 1) {
  const m = MODELS[key]; if (!m) return null;
  const c = m.clone(true); c.position.set(x, y, z); c.rotation.y = ry; c.scale.setScalar(s); return c;
}
// 1.46: modeli malzemeye göre BİRLEŞTİRİR. Bir köy 40-50 küçük parçadan oluşur; birleşince 7-18 çizim çağrısına iner (telefonda ısı ve hız için).
// Dönen: [{ geo, mat, accent }]; geo bütün örnekler arasında paylaşılır. accent: "Mat_Faction_Accent" (sahibin rengine boyanan parçalar).
const WORLD_BAKED = {};
// nesnenin ve üst düğümlerinin adları (çok parçalı mesh'ler grup adı altında gelir)
function worldObjPath(o) { let s = ''; for (; o; o = o.parent) s += '/' + o.name; return s; }
function bakeWorldModel(key, skip) { // skip: adı bu düzenli ifadeye uyan parçalar birleşikten çıkarılır (zemine uyan sur/burç ayrı kurulur)
  const ck = skip ? key + '#' + skip.source : key;
  if (WORLD_BAKED[ck]) return WORLD_BAKED[ck];
  const src = MODELS[key]; if (!src) return null;
  src.updateMatrixWorld(true);
  const parts = new Map();
  src.traverse(o => {
    if (!o.isMesh || !o.geometry.attributes.position) return;
    if (skip && skip.test(worldObjPath(o))) return;
    const g = o.geometry.clone().applyMatrix4(o.matrixWorld), m = o.material;
    let p = parts.get(m.name || m.uuid);
    if (!p) parts.set(m.name || m.uuid, p = { mat: m, pos: [], nor: [], uv: [], idx: [], n: 0 });
    const pa = g.attributes.position.array, na = g.attributes.normal ? g.attributes.normal.array : null, ua = g.attributes.uv ? g.attributes.uv.array : null, cnt = g.attributes.position.count;
    p.pos.push(pa); p.nor.push(na || new Float32Array(cnt * 3)); p.uv.push(ua || new Float32Array(cnt * 2));
    const ix = g.index ? g.index.array : null;
    if (ix) for (let i = 0; i < ix.length; i++) p.idx.push(ix[i] + p.n); else for (let i = 0; i < cnt; i++) p.idx.push(i + p.n);
    p.n += cnt;
  });
  const cat = (arrs, len) => { const out = new Float32Array(len); let o = 0; for (const a of arrs) { out.set(a, o); o += a.length; } return out; };
  const out = [];
  for (const p of parts.values()) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(cat(p.pos, p.n * 3), 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(cat(p.nor, p.n * 3), 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(cat(p.uv, p.n * 2), 2));
    geo.setIndex(new THREE.BufferAttribute(p.n > 65535 ? Uint32Array.from(p.idx) : Uint16Array.from(p.idx), 1));
    geo.computeBoundingSphere(); geo.computeBoundingBox();
    const m = p.mat, nm = m.name || '';
    // tek yüzlü çizim daha hızlı; yalnız ince yüzeylerde (kumaş, yaprak, saman, ekin) iki yüz kalır
    m.side = /Fabric|Awning|Foliage|Palm|Pine|Cypress|Hay|Crop|Felt|Linen|Banner|Faction/i.test(nm) ? THREE.DoubleSide : THREE.FrontSide;
    out.push({ geo, mat: m, accent: nm === 'Mat_Faction_Accent' });
  }
  return (WORLD_BAKED[ck] = out);
}
// 1.47.11: modelin kutusu (yerel eksende; birleşik parçalardan, önbellekli)
const MODEL_BOX = {};
function modelBox(key) {
  if (MODEL_BOX[key]) return MODEL_BOX[key];
  const parts = bakeWorldModel(key); if (!parts) return null;
  const b = new THREE.Box3(); for (const p of parts) b.union(p.geo.boundingBox);
  return (MODEL_BOX[key] = b);
}
// 1.47.11: gezinti sahnesine model koyar (birleşik, gölgeli). Model yoksa false döner (çağıran eski çizimi kullanır).
function walkModel(g, key, x, z, ry = 0, s = 1, y = 0) {
  const m = MODELS[key] && worldModelInstance(key, mat.roofRed); if (!m) return false;
  m.position.set(x, y, z); m.rotation.y = ry; m.scale.setScalar(s); g.add(m); return true;
}
// Birleşik modelden bir örnek: sahibin rengi accentMat ile gelir. Dönen grup bütün örneklerle geometri paylaşır.
function worldModelInstance(key, accentMat, skip) {
  const parts = bakeWorldModel(key, skip); if (!parts) return null;
  const g = new THREE.Group();
  for (const p of parts) { const m = new THREE.Mesh(p.geo, p.accent ? accentMat : p.mat); m.castShadow = true; m.receiveShadow = true; g.add(m); }
  return g;
}
