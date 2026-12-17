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
// 1.38: yerleşke tablosu 'krallık birimi' ile yazılır, dünyaya WS ile çarpılarak yerleşir.
// 1,35: tablonun en uçtaki kalesi (±950) dünyada ±1283'e düşer; kenar dağları ±1350'de başlar.
const WS = 1.35;
const WORLD_HALF = 1440; // 1.38: kenar %50 uzadı (2880 x 2880)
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

// ---------- 1.41.2: GEÇİLMEZ SIRADAĞLAR VE DAĞ GEÇİTLERİ (Versiyon 1 — Doğal Etekli & Vadili) ----------
const MOUNTAIN_DEF = [
  { n: 'Buzul Sıradağları', snow: 1, w: 68, h: 42, pts: [[-130, -1380], [-140, -1160], [-115, -940], [-140, -760]], pass: [-125, -940, 58] },
  { n: 'Kuzey Zirveleri', snow: 1, w: 72, h: 44, pts: [[-1380, -1360], [-950, -1370], [-560, -1340], [160, -1360], [620, -1380], [1340, -1340]] },
  { n: 'Kurtbeli Dağları', snow: 1, w: 60, h: 38, pts: [[480, -610], [720, -630], [1030, -610], [1340, -560]], pass: [910, -618, 58] },
  { n: 'Orta Yayla Dağları', snow: 0, w: 56, h: 34, pts: [[-480, -160], [-450, 40], [-510, 210]] },
  { n: 'Batı Mermer Dağları', snow: 0, w: 64, h: 36, pts: [[-1360, 60], [-1160, 130], [-980, 240]], pass: [-1140, 140, 58] },
  { n: 'Kızılçöl Sırtı', snow: 0, w: 62, h: 35, pts: [[760, 860], [820, 1080], [870, 1310]], pass: [815, 1060, 58] },
  { n: 'Güney Kumul Dağları', snow: 0, w: 65, h: 36, pts: [[-1360, 1290], [-940, 1340], [-680, 1360]] }
];
// Hızlı sınır kutusu (geniş etek payıyla)
for (const m of MOUNTAIN_DEF) {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const [px, pz] of m.pts) { if (px < x0) x0 = px; if (px > x1) x1 = px; if (pz < z0) z0 = pz; if (pz > z1) z1 = pz; }
  m.x0 = x0; m.x1 = x1; m.z0 = z0; m.z1 = z1;
  m.e0 = Math.max(Math.abs(m.pts[0][0]), Math.abs(m.pts[0][1])) < 1260;
  const lp = m.pts[m.pts.length - 1];
  m.e1 = Math.max(Math.abs(lp[0]), Math.abs(lp[1])) < 1260;
}
function mtnQuery(x, z, pad = 0) {
  // Organik kıvrımlı koordinatlar: düz şerit yerine doğal sırt ve etek uzantıları
  const wx = x + (fbm2(x * 0.0042 + 2.3, z * 0.0042 - 1.9, 2) - 0.5) * 78;
  const wz = z + (fbm2(x * 0.0042 - 4.1, z * 0.0042 + 3.7, 2) - 0.5) * 78;
  let bestCore = 0, bestFoot = 0, bestH = 0, bestSnow = 0, blocked = false;
  for (let mi = 0; mi < MOUNTAIN_DEF.length; mi++) {
    const m = MOUNTAIN_DEF[mi], rFoot = m.w * 0.5 + 118 + pad;
    if (wx < m.x0 - rFoot || wx > m.x1 + rFoot || wz < m.z0 - rFoot || wz > m.z1 + rFoot) continue;
    let bd = 1e9;
    const P = m.pts;
    for (let i = 0; i < P.length - 1; i++) {
      const ax = P[i][0], az = P[i][1], bx = P[i + 1][0], bz = P[i + 1][1];
      const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1;
      const t = clamp(((wx - ax) * dx + (wz - az) * dz) / L, 0, 1);
      const d = Math.hypot(wx - ax - dx * t, wz - az - dz * t);
      if (d < bd) bd = d;
    }
    // İç uçlarda ani yarım daire yerine yumuşak alçalan sırt ucu
    let endMul = 1;
    if (m.e0) endMul = Math.min(endMul, 0.25 + 0.75 * _sstep(0, 110, Math.hypot(wx - P[0][0], wz - P[0][1])));
    if (m.e1) { const lp = P[P.length - 1]; endMul = Math.min(endMul, 0.25 + 0.75 * _sstep(0, 110, Math.hypot(wx - lp[0], wz - lp[1]))); }
    // Geçit: keskin oyuk yerine iki yandan kademeli inen geniş doğal vadi boğazı
    let passCore = 1, passFoot = 1, dPass = 1e9;
    if (m.pass) {
      dPass = Math.hypot(wx - m.pass[0], wz - m.pass[1]);
      passCore = _sstep(m.pass[2] * 0.45, m.pass[2] * 1.95, dPass);
      passFoot = 0.18 + 0.82 * _sstep(m.pass[2] * 0.35, m.pass[2] * 1.65, dPass);
    }
    const rF = m.w * 0.5 + 112;
    if (bd < rF) {
      const uF = _sstep(rF, 0, bd);
      const foot = uF * uF * passFoot * endMul;
      const uC = _sstep(m.w * 0.92, 0, bd);
      const core = Math.pow(uC, 1.55) * passCore * endMul;
      if (foot > bestFoot) bestFoot = foot;
      if (core > bestCore) { bestCore = core; bestH = m.h * core; bestSnow = m.snow; }
    }
    // Geçilmez çekirdek: yalnız geçit boğazının dışındaki gerçek yüksek sırt kapalıdır
    if (bd < m.w * 0.42 + pad && (!m.pass || dPass > m.pass[2] * 0.72)) blocked = true;
  }
  return { k: bestCore, foot: bestFoot, h: bestH, snow: bestSnow, blocked };
}
const inMountain = (x, z, pad = 0) => mtnQuery(x, z, pad).blocked;

// ---------- 0.8 + 1.41 Adım 4: BÜYÜK DÜNYA HARİTASI ARAZİSİ (domain-warped FBM, sıradağlar, ormanlık alanlar) ----------
function HW0(x, z) {
  const w = worldBiome(x, z);
  // Domain warping: tepeler ve vadiler X/Z eksenine paralel değil, organik kıvrımlı olur
  const wqx = x + (fbm2(x * 0.0017 + 1.9, z * 0.0017 - 2.4, 2) - 0.5) * 110;
  const wqz = z + (fbm2(x * 0.0017 - 3.6, z * 0.0017 + 4.1, 2) - 0.5) * 110;
  // Geniş doğal ovalar ve yumuşak tepeler
  const baseN = fbm2(wqx * 0.0031 + 8.3, wqz * 0.0031 - 5.1, 3) - 0.44;
  const micro = (valNoise2(x * 0.017 + 2.1, z * 0.017 - 1.3) - 0.5) * 1.1;
  // Sırt/dağ zincirleri (ridged noise), biyoma göre yükseklik karakteri
  const rn = 1 - Math.abs(fbm2(wqx * 0.0019 + 5.2, wqz * 0.0019 - 3.7, 3) * 2 - 1);
  let ridge = Math.pow(_sstep(0.50, 0.98, rn), 1.9) * 16.5;
  const bioMul = w[0] * 0.68 + w[1] * 0.42 + w[2] * 1.08 + w[3] * 1.22 + w[4] * 0.92;
  ridge *= bioMul;
  // Safarid çölünde rüzgârla şekillenmiş yumuşak kumul dalgaları
  const dune = w[1] > 0.05 ? Math.sin(x * 0.022 + z * 0.011 + baseN * 4.2) * 1.05 * w[1] : 0;
  // Geçilmez sıradağlar: önce geniş etekler yavaşça yükselir, ortada çoklu kayalık zirveler yükselir
  const mq = mtnQuery(x, z);
  let mtnH = 0;
  if (mq.foot > 0.001) {
    const peakN = 1 - Math.abs(fbm2(wqx * 0.0085 + 1.4, wqz * 0.0085 - 2.8, 3) * 2 - 1);
    const spurN = fbm2(wqx * 0.014 - 7.1, wqz * 0.014 + 5.3, 2);
    const footH = mq.foot * (5.2 + 5.6 * spurN);
    const coreH = mq.h * (0.58 + 0.62 * peakN + 0.22 * rn);
    mtnH = footH + coreH;
  }
  // Şehir, kale ve köylerin altı yumuşak vadiye/eteğe oturur
  let settleDamp = 1;
  if ((ridge > 0.3 || mtnH > 0.5) && typeof SETTLEMENTS !== 'undefined') {
    for (let i = 0; i < SETTLEMENTS.length; i++) {
      const s = SETTLEMENTS[i], rad = s.type === 'village' ? 72 : 135, dx = x - s.x, dz = z - s.z;
      if (dx > -rad && dx < rad && dz > -rad && dz < rad) {
        const d = Math.hypot(dx, dz);
        if (d < rad) settleDamp = Math.min(settleDamp, 0.14 + 0.86 * _sstep(s.type === 'village' ? 16 : 28, rad, d));
      }
    }
  }
  ridge *= settleDamp;
  mtnH *= settleDamp;
  // Doğal kıta sınırı sıradağları (yapay kare duvar yerine girintili çıkıntılı dağ halkası)
  const edgeNoise = (fbm2(x * 0.0035 - 6.1, z * 0.0035 + 2.7, 2) - 0.5) * 110;
  const edgeD = Math.max(Math.abs(x), Math.abs(z)) + edgeNoise;
  const e = _sstep(1300, 1475, edgeD);
  const borderPeak = e * e * (26 + 22 * (0.4 + 0.6 * rn));
  return baseN * (6.8 * (0.65 + 0.35 * bioMul)) + micro + ridge + dune + mtnH + borderPeak;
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
  const hw = q.w / 2;
  if (q.d < hw) {
    const c = crossAt(x, z), dep = c && c.ford ? 0.8 : 2.4;
    return q.y + 0.25 - dep * (1 - (q.d / hw) ** 2);
  }
  const bank = 8 + clamp(h - q.y, 0, 22) * 1.6, k = (q.d - hw) / bank;
  if (k >= 1) return h;
  return q.y + 0.25 + (h - q.y - 0.25) * k * k * (3 - 2 * k);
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

