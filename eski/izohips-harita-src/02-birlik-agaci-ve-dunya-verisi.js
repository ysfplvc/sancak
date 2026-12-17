// ---------- BİRLİK AĞACI TANIMLARI (PİYADE 5 SV, OKÇU 3 SV, ATLI 5 SV) ----------
const TROOP_TYPES = {
  // Piyade Ağacı (5 Seviye)
  inf1: { branch: 'inf', tier: 1, name: '1. Sv. Acemi Piyade', hp: 65, dmg: 20, armor: 0, speed: 4.1, power: 10, next: 'inf2', upgGold: 25, upgXp: 20 },
  inf2: { branch: 'inf', tier: 2, name: '2. Sv. Yaya Er', hp: 82, dmg: 25, armor: 2, speed: 4.2, power: 16, next: 'inf3', alt: 'spr3', upgGold: 45, upgXp: 40 },
  inf3: { branch: 'inf', tier: 3, name: '3. Sv. Kıdemli Piyade', hp: 102, dmg: 30, armor: 4, speed: 4.3, power: 24, next: 'inf4', upgGold: 75, upgXp: 70 },
  inf4: { branch: 'inf', tier: 4, name: '4. Sv. Ağır Zırhlı Piyade', hp: 126, dmg: 36, armor: 7, speed: 4.1, power: 34, next: 'inf5', upgGold: 115, upgXp: 110 },
  inf5: { branch: 'inf', tier: 5, name: '5. Sv. Kraliyet Muhafızı', hp: 155, dmg: 44, armor: 10, speed: 4.2, power: 48, next: null, upgGold: 0, upgXp: 0 },
  // 1.1: Mızrak dalı (2. Sv. Yaya Er'den ayrılır). Kalkansız ama uzun menzilli; atlıya karşı çok güçlü
  spr3: { branch: 'inf', wpn: 'spear', tier: 3, name: '3. Sv. Mızrakçı', hp: 96, dmg: 28, armor: 3, speed: 4.2, power: 24, next: 'spr4', upgGold: 75, upgXp: 70 },
  spr4: { branch: 'inf', wpn: 'spear', tier: 4, name: '4. Sv. Ağır Mızrakçı', hp: 118, dmg: 34, armor: 6, speed: 4.0, power: 34, next: 'spr5', upgGold: 115, upgXp: 110 },
  spr5: { branch: 'inf', wpn: 'spear', tier: 5, name: '5. Sv. Kraliyet Teberdarı', hp: 145, dmg: 41, armor: 9, speed: 4.0, power: 48, next: null, upgGold: 0, upgXp: 0 },

  // Okçu Ağacı (3 Seviye)
  rng1: { branch: 'rng', tier: 1, name: '1. Sv. Acemi Okçu', hp: 58, dmg: 22, armor: 0, speed: 4.2, power: 12, next: 'rng2', upgGold: 35, upgXp: 30 },
  rng2: { branch: 'rng', tier: 2, name: '2. Sv. Kıdemli Okçu', hp: 74, dmg: 29, armor: 2, speed: 4.3, power: 22, next: 'rng3', alt: 'hxb', upgGold: 70, upgXp: 65 },
  rng3: { branch: 'rng', tier: 3, name: '3. Sv. Usta Arbaletçi', hp: 92, dmg: 40, armor: 5, speed: 4.0, power: 36, next: null, upgGold: 0, upgXp: 0 },
  // 1.36.9: Ağır Arbaletçi dalı (Kıdemli Okçu'dan ayrılır): kurması uzun, oku hızlı; zırh ve kalkan deler
  hxb: { branch: 'rng', tier: 3, name: '3. Sv. Ağır Arbaletçi', hp: 98, dmg: 52, armor: 6, speed: 3.8, power: 40, next: null, upgGold: 0, upgXp: 0, hxb: 1 },

  // Atlı Ağacı (5 Seviye)
  cav1: { branch: 'cav', tier: 1, name: '1. Sv. Acemi Atlı', hp: 78, dmg: 24, armor: 1, speed: 8.6, power: 18, next: 'cav2', upgGold: 50, upgXp: 35 },
  cav2: { branch: 'cav', tier: 2, name: '2. Sv. Hafif Süvari', hp: 96, dmg: 29, armor: 3, speed: 9.4, power: 28, next: 'cav3', upgGold: 85, upgXp: 65 },
  cav3: { branch: 'cav', tier: 3, name: '3. Sv. Zırhlı Süvari', hp: 118, dmg: 35, armor: 6, speed: 9.6, power: 40, next: 'cav4', upgGold: 130, upgXp: 105 },
  cav4: { branch: 'cav', tier: 4, name: '4. Sv. Ağır Şövalye', hp: 145, dmg: 42, armor: 9, speed: 9.8, power: 55, next: 'cav5', upgGold: 185, upgXp: 160 },
  cav5: { branch: 'cav', tier: 5, name: '5. Sv. Sancak Şövalyesi', hp: 175, dmg: 50, armor: 12, speed: 10.2, power: 74, next: null, upgGold: 0, upgXp: 0 }
};

const ALL_TROOP_KEYS = Object.keys(TROOP_TYPES);

function createEmptyRoster() {
  const r = {};
  for (const k of ALL_TROOP_KEYS) r[k] = 0;
  return r;
}

function partyCount(p) {
  let sum = 0;
  for (const k of ALL_TROOP_KEYS) sum += (p.roster[k] || 0);
  return sum;
}

function calcRosterPower(roster, morale = 75) {
  let raw = 25; // Komutanın temel gücü
  for (const k of ALL_TROOP_KEYS) {
    raw += (roster[k] || 0) * TROOP_TYPES[k].power;
  }
  const mFactor = morale >= 75 ? 1.12 : (morale < 30 ? 0.85 : 1.0);
  return Math.round(raw * mFactor);
}

// ---------- 1.37: 1920 x 1920 DÜNYA HARİTASI (yüzey alanı 1.36'nın ~2 katı; savaş alanı ayrı) ----------
const K_MAX = 5; // 1.37: 5 yapay zekâ krallığı (1..5), 0 = oyuncuların hanedanı
const AI_KS = Array.from({ length: K_MAX }, (_, i) => i + 1);
const kArr = (v = 0) => Array(K_MAX + 1).fill(v);
// 1.42: Dünya haritası 2000 x 2000 m (X: -1000..+1000, Z: -1000..+1000), izohips topografyası
const WS = 1.35;
const MAP_SCALE = 2000 / 2880;
const WORLD_HALF = 1000;
const ELEV_SCALE = 105 / 1140; // 1140 m güneydoğu zirvesi -> ~105 m oynanabilir 3B yükseklik
const BATTLE_BOUND = 110;
let isSiegeMode = false;

function H(x, z) {
  if (isSiegeMode) return 0;
  const d = Math.hypot(x, z);
  const f = clamp((d - 30) / 80, 0, 1);
  const base = Math.sin(x * 0.022) * 2.4 + Math.cos(z * 0.021) * 2.2 + Math.sin((x + z) * 0.045) * 0.9 + Math.cos((x - z) * 0.036) * 1.3;
  const h0 = base * (0.28 + 0.72 * f) + f * f * 8.5 * (0.6 + 0.4 * Math.sin(x * 0.015 + 1) * Math.cos(z * 0.014));
  return BF.k === 'tepe' || BF.k === 'dere' ? bfShape(x, z, h0) : h0;
}
// 1.7: MEYDAN — savaş alanı karşılaşmanın yerinden şekillenir (ova, tepe, orman, dere) ve hava değişir
let BF = { k: 'ova', sd: 1, w: 'acik', se: 1 }, bfKey = '';
const BF_N = { ova: '🌾 Düz ova', tepe: '⛰️ Tepelik', orman: '🌲 Ormanlık', dere: '🏞️ Dere kenarı' };
const WX_N = { acik: '☀️ Açık', yagmur: '🌧️ Yağmur', sis: '☁️ Sis', gece: '🌙 Gece' };
const WX_VIS = { acik: 44, yagmur: 40, sis: 24, gece: 28 };
const bfVis = () => WX_VIS[BF.w] || 44;
const streamZ = x => 4 * Math.sin(x * 0.05);
const bfBlend = (x, z) => clamp((50 - Math.hypot(x, z)) / 14, 0, 1);
const bfFord = x => Math.min(Math.abs(x - 18), Math.abs(x + 18)) < 3.5;
function bfShape(x, z, h0) {
  const w = bfBlend(x, z);
  if (!w) return h0;
  // Tepe: bir ordunun tarafında yükselen sırt
  if (BF.k === 'tepe') return h0 + w * 7.5 * Math.exp(-((x / 34) ** 2) - ((z - 22 * BF.sd) / 18) ** 2);
  // Dere: iki ordunun arasından kıvrılarak akar; iki sığ geçit var
  const d = Math.abs(z - streamZ(x)), band = 1 - clamp((d - 3) / 3.5, 0, 1);
  const t = band * (bfFord(x) ? -1.15 : -2.1) + (1 - band) * Math.max(h0, 0.15);
  return h0 + (t - h0) * w;
}
const bfWater = (x, z) => BF.k === 'dere' && !isSiegeMode && bfBlend(x, z) > 0.5 && Math.abs(z - streamZ(x)) < 4.2;
const fieldForestN = (x, z) => Math.sin(x * 0.09 + BF.se) * Math.cos(z * 0.08 + BF.se * 1.3) + 0.5 * Math.sin((x - z) * 0.05 + BF.se * 0.7);
const bfForest = (x, z) => BF.k === 'orman' && !isSiegeMode && fieldForestN(x, z) > 0.35 && Math.hypot(x, z) < 52;
const roadZ = x => 14 * Math.sin(x * 0.022) - 4;

// ---------- 1.42: İZOHİPS HARİTASI TOPOGRAFYASI (2000 x 2000 m, K=-Z, G=+Z, B=-X, D=+X) ----------
// Ekteki izohips haritasındaki zirve/sırt kütleleri: [x, z, yarıçapX, yarıçapZ, açı(rad), yükseklik(harita m), keskinlik]
const CONTOUR_PEAKS = [
  // Kuzeybatı dağ kütlesi (~830 m yuvarlak sırt)
  [-410, -910, 390, 220, -0.10, 830, 1.55],
  [-690, -930, 290, 190, 0.15, 650, 1.50],
  [-170, -840, 210, 190, -0.25, 480, 1.45],
  // Kuzeydoğu yüksek sırt (~810-900 m)
  [540, -920, 340, 210, 0.08, 900, 1.55],
  [850, -840, 290, 240, -0.18, 760, 1.50],
  // Doğu-orta iki tepeli kütle (~880 m batı, ~720 m doğu + GB kuyruğu)
  [420, -470, 260, 175, -0.58, 880, 1.65],
  [740, -490, 265, 165, 0.12, 720, 1.55],
  [210, -290, 190, 115, -0.62, 460, 1.50],
  // Batı-merkez izole kale tepesi (~640 m) ve batı kenar sırtı (~490 m)
  [-405, -20, 165, 225, -0.12, 640, 1.65],
  [-930, 30, 210, 330, 0.12, 510, 1.45],
  // Güneybatı ikili tepe (~730 m & ~590 m)
  [-860, 395, 230, 175, -0.18, 730, 1.60],
  [-615, 345, 215, 165, -0.35, 590, 1.55],
  // Güney-orta alçak tepe (~510 m) ve en güneybatı sırtı (~590 m)
  [-245, 610, 195, 265, 0.42, 510, 1.55],
  [-620, 815, 280, 185, -0.22, 590, 1.50],
  [-890, 865, 220, 170, 0.10, 480, 1.45],
  // Güneydoğu ana dağ silsilesi (~1020 m kuzey, ~1140 m ana zirve, ~940 m güney sırt)
  [460, 270, 235, 255, -0.18, 1020, 1.68],
  [565, 555, 275, 285, -0.26, 1140, 1.72],
  [665, 815, 255, 225, -0.20, 940, 1.62],
  [880, 560, 240, 320, -0.15, 760, 1.50]
];
// İzohips haritasındaki 2 ana akarsu vadisi (yeşil düşük taban kuşağı)
const VALLEY_LINES = [
  [[-1040, -760], [-650, -560], [-280, -360], [-195, -180], [-185, 60], [-360, 340], [-670, 540], [-1040, 640]],
  [[230, -1040], [175, -660], [-40, -450], [-280, -360]],
  [[1040, -240], [620, -160], [260, -85], [135, 130], [190, 480], [255, 800], [285, 1040]]
];
const _CP_SIN = CONTOUR_PEAKS.map(p => Math.sin(p[4]));
const _CP_COS = CONTOUR_PEAKS.map(p => Math.cos(p[4]));
const inMountain = () => false; // 1.42: eski yapay duvarlar kaldırıldı

function _valleyFactor(x, z) {
  let bd = 1e9;
  for (let vi = 0; vi < VALLEY_LINES.length; vi++) {
    const P = VALLEY_LINES[vi];
    for (let i = 0; i < P.length - 1; i++) {
      const ax = P[i][0], az = P[i][1], bx = P[i + 1][0], bz = P[i + 1][1];
      const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1;
      const t = clamp(((x - ax) * dx + (z - az) * dz) / L, 0, 1);
      const d = Math.hypot(x - ax - dx * t, z - az - dz * t);
      if (d < bd) bd = d;
    }
  }
  // Vadi tabanı 0..95 m arası düz yeşil vadi, 95..250 m arası yamaçlara yumuşak geçiş
  return _sstep(68, 235, bd);
}

function _rawContourMeters(x, z) {
  // Hafif organik eş yükselti kıvrımı (haritadaki el çizimi izohips karakteri)
  const wx = x + (fbm2(x * 0.0038 + 2.1, z * 0.0038 - 1.7, 2) - 0.5) * 68;
  const wz = z + (fbm2(x * 0.0038 - 3.4, z * 0.0038 + 2.9, 2) - 0.5) * 68;
  let h = 42 + (fbm2(wx * 0.0028 + 6.2, wz * 0.0028 - 4.1, 3) - 0.5) * 55;
  for (let i = 0; i < CONTOUR_PEAKS.length; i++) {
    const p = CONTOUR_PEAKS[i], dx = wx - p[0], dz = wz - p[1];
    const rx = dx * _CP_COS[i] + dz * _CP_SIN[i];
    const rz = -dx * _CP_SIN[i] + dz * _CP_COS[i];
    const d2 = (rx * rx) / (p[2] * p[2]) + (rz * rz) / (p[3] * p[3]);
    if (d2 >= 4.2) continue;
    const g = Math.exp(-Math.pow(d2, p[6] * 0.55) * 1.35) * p[5];
    // Yumuşak maksimum (sıradağ birleşimlerinde doğal sırt oluşturur, aşırı üst üste binmez)
    const diff = Math.abs(h - g), sm = Math.max(0, 140 - diff) / 140;
    h = Math.max(h, g) + sm * sm * 35;
  }
  // Akarsu vadilerini yumuşakça oyarak yeşil taban oluştur
  const vf = _valleyFactor(wx, wz);
  const valleyBase = 24 + (fbm2(x * 0.007, z * 0.007, 2) - 0.5) * 18;
  h = valleyBase + (h - valleyBase) * vf;
  // İnce mikro kabartma
  h += (valNoise2(x * 0.016 + 1.3, z * 0.016 - 2.1) - 0.5) * 14 * vf;
  return Math.max(8, h);
}

// Şehir taban yüksekliği önbelleği (yalnızca Şehirler için plato düzleştirmesi; kaleler/köyler doğal eğimde kalır)
let _cityBaseH = null;
function _ensureCityPlateaus() {
  if (_cityBaseH || typeof SETTLEMENTS === 'undefined') return;
  _cityBaseH = [];
  for (let i = 0; i < SETTLEMENTS.length; i++) {
    const s = SETTLEMENTS[i];
    if (s.type === 'city') _cityBaseH.push({ x: s.x, z: s.z, h: _rawContourMeters(s.x, s.z) * ELEV_SCALE });
  }
}

function HW0(x, z) {
  let h = _rawContourMeters(x, z) * ELEV_SCALE;
  _ensureCityPlateaus();
  if (_cityBaseH) {
    for (let i = 0; i < _cityBaseH.length; i++) {
      const c = _cityBaseH[i], dx = x - c.x, dz = z - c.z;
      if (dx > -52 && dx < 52 && dz > -52 && dz < 52) {
        const d = Math.hypot(dx, dz);
        if (d < 52) {
          const k = 1 - _sstep(22, 52, d);
          h += (c.h - h) * k;
        }
      }
    }
  }
  return h;
}
// 1.21: ırmak yatağı araziye oyulur; kıyılar yamaçla yumuşakça iner
function HW(x, z) {
  const h = HW0(x, z), q = rivQ(x, z);
  if (!q) return h;
  const o = RQother; // 1.38: kolun ana ırmağa katıldığı yerde iki yatak birlikte oyulur (arada set kalmaz)
  const v = rivCarve(h, q, x, z);
  return o ? Math.min(v, rivCarve(h, o, x, z)) : v;
}
function rivCarve(h, q, x, z) {
  // 1.42: 12.5 m zemin ızgarasında nehir üstünden yeşil üçgen taşmasın diye yatak 5.5 m geniş oyulur
  const hw = q.w / 2 + 5.5;
  if (q.d < hw) {
    const c = crossAt(x, z), dep = c && c.ford ? 0.75 : 2.3;
    return q.y - 0.35 - dep * (1 - (q.d / hw) ** 2);
  }
  const bank = 10 + clamp(h - q.y, 0, 22) * 1.5, k = (q.d - hw) / bank;
  if (k >= 1) return h;
  return q.y - 0.35 + (h - q.y + 0.35) * k * k * (3 - 2 * k);
}
// 1.41 Adım 4: Belirgin bölgesel ormanlık alanlar (çölde orman yok, Valen/Severia'da geniş ormanlar, Kayra'da seyrek korular)
function forestN(x, z) {
  const w = worldBiome(x, z);
  if (w[1] > 0.55) return 0.15; // Safarid açık çölünde ormanlık alan yok
  const fx = x + (fbm2(x * 0.0022 + 9.1, z * 0.0022 - 3.4, 2) - 0.5) * 140;
  const fz = z + (fbm2(x * 0.0022 - 5.2, z * 0.0022 + 7.8, 2) - 0.5) * 140;
  const n = fbm2(fx * 0.0038 + 2.7, fz * 0.0038 - 6.3, 3);
  // Biyom orman eğilimi: Valen/Severia gür, Arion orta, Kayra seyrek, Safarid yok
  const bias = w[4] * 0.07 + w[3] * 0.06 + w[2] * 0.01 - w[0] * 0.07 - w[1] * 0.35;
  return clamp(n + bias, 0, 1);
}
const inForest = (x, z) => forestN(x, z) > 0.58;

// ---------- 1.41: Hızlı 2D gürültü ve 5 krallık biyom haritası ----------
function _h2(ix, iz) {
  let n = Math.imul(ix, 374761393) + Math.imul(iz, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}
function valNoise2(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  const a = _h2(ix, iz), b = _h2(ix + 1, iz), c = _h2(ix, iz + 1), d = _h2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}
function fbm2(x, z, oct = 3) {
  let v = 0, amp = 0.5, freq = 1, norm = 0;
  for (let i = 0; i < oct; i++) {
    v += valNoise2(x * freq, z * freq) * amp;
    norm += amp; amp *= 0.5; freq *= 2.03;
  }
  return v / norm;
}
function _sstep(e0, e1, v) {
  const t = clamp((v - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}
// 5 krallık biyom ağırlıkları: [kayra, safarid, arion, severia, valen] (toplamı 1)
// Coğrafya: Valen KB (x<-115, z<-400), Severia KD (x>-115, z<-550), Arion B-Orta, Kayra Doğu, Safarid Güney (z>780, x<920)
const _BM_OUT = [0, 0, 0, 0, 0];
function worldBiome(x, z) {
  const wx = x + (fbm2(x * 0.0014 + 3.1, z * 0.0014 - 1.7, 2) - 0.5) * 260;
  const wz = z + (fbm2(x * 0.0014 - 4.3, z * 0.0014 + 2.9, 2) - 0.5) * 260;
  const north = _sstep(-380, -680, wz);
  const eastN = _sstep(-220, 60, wx);
  const wSeveria = north * eastN;
  const wValen = north * (1 - eastN);
  const south = _sstep(680, 920, wz) * (1 - _sstep(760, 1020, wx));
  const wSafarid = south * (1 - north);
  const rem = Math.max(0, 1 - wSeveria - wValen - wSafarid);
  const eastSplit = _sstep(180, 480, wx - wz * 0.12);
  const wKayra = rem * eastSplit;
  const wArion = rem * (1 - eastSplit);
  const sum = wKayra + wSafarid + wArion + wSeveria + wValen || 1;
  _BM_OUT[0] = wKayra / sum;
  _BM_OUT[1] = wSafarid / sum;
  _BM_OUT[2] = wArion / sum;
  _BM_OUT[3] = wSeveria / sum;
  _BM_OUT[4] = wValen / sum;
  return _BM_OUT;
}

