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

// ---------- 0.8: BÜYÜK DÜNYA HARİTASI ARAZİSİ (parçalı, yollu, ormanlı) ----------
function HW0(x, z) {
  const b = Math.sin(x * 0.011) * 2.4 + Math.cos(z * 0.0105) * 2.2 + Math.sin((x + z) * 0.0225) * 0.9 + Math.cos((x - z) * 0.018) * 1.3;
  const ridge = Math.max(0, Math.sin(x * 0.0062 + 1.3) * Math.cos(z * 0.0071 - 0.4));
  const e = clamp((Math.max(Math.abs(x), Math.abs(z)) - 1350) / 90, 0, 1);
  return b * 0.8 + ridge * ridge * 13 + e * e * 34;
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
const forestN = (x, z) => 0.5 + 0.5 * Math.sin(x * 0.013 + Math.cos(z * 0.011) * 2) * Math.cos(z * 0.012 - Math.sin(x * 0.009) * 1.5);
const inForest = (x, z) => forestN(x, z) > 0.66;

