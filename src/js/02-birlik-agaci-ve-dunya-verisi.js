// ---------- BİRLİK AĞACI TANIMLARI (PİYADE 5 SV, OKÇU 3 SV, ATLI 5 SV) ----------
const TROOP_TYPES = {
  // Piyade Ağacı (5 Seviye)
  inf1: { branch: 'inf', tier: 1, name: '1. Sv. Acemi Piyade', hp: 65, dmg: 20, armor: 0, speed: 4.1, power: 10, next: 'inf2', upgGold: 25, upgXp: 20 },
  inf2: { branch: 'inf', tier: 2, name: '2. Sv. Yaya Er', hp: 82, dmg: 25, armor: 2, speed: 4.2, power: 16, next: 'inf3', alt: 'spr3', upgGold: 45, upgXp: 40 },
  inf3: { branch: 'inf', tier: 3, name: '3. Sv. Kıdemli Piyade', hp: 102, dmg: 30, armor: 4, speed: 4.3, power: 24, next: 'inf4', upgGold: 75, upgXp: 70 },
  inf4: { branch: 'inf', tier: 4, name: '4. Sv. Ağır Zırhlı Piyade', hp: 126, dmg: 36, armor: 7, speed: 4.1, power: 34, next: 'inf5', upgGold: 115, upgXp: 110 },
  inf5: { branch: 'inf', tier: 5, name: '5. Sv. Kraliyet Muhafızı', hp: 155, dmg: 44, armor: 10, speed: 4.2, power: 48, next: null, upgGold: 0, upgXp: 0 },
  // 1.1: Mızrak dalı (2. Sv. Yaya Er'den ayrılır). Uzun menzilli (1.80.0: damla kalkanlı); atlıya karşı çok güçlü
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
const RB = K_MAX + 1, KS6 = [...AI_KS, RB]; // 2.2.0: altıncı devlet, asiler (12t); yalnız bir taht davası sürerken vardır
const kArr = (v = 0) => Array(K_MAX + 2).fill(v);
// 1.38: yerleşke tablosu 'krallık birimi' ile yazılır, dünyaya WS ile çarpılarak yerleşir.
// 1,35: tablonun en uçtaki kalesi (±950) dünyada ±1283'e düşer; kenar dağları ±1350'de başlar.
const WS = 1.35;
const WORLD_HALF = 1440; // 1.38: kenar %50 uzadı (2880 x 2880)
const BATTLE_BOUND = 110;
const bfB = () => siegeState.active && SG.bnd || (BF.koy ? 62 : BATTLE_BOUND); // 1.70.0: büyük şehirde savaş alanı surların arkasına kadar uzanır
let isSiegeMode = false;

function H(x, z) {
  if (isSiegeMode || BF.koy) return 0; // BF.koy (1.97.0): köyün içinde savaş, düz zemin
  const d = Math.hypot(x, z);
  const f = clamp((d - 30) / 80, 0, 1);
  const base = Math.sin(x * 0.022) * 2.4 + Math.cos(z * 0.021) * 2.2 + Math.sin((x + z) * 0.045) * 0.9 + Math.cos((x - z) * 0.036) * 1.3;
  const h0 = base * (0.28 + 0.72 * f) + f * f * 8.5 * (0.6 + 0.4 * Math.sin(x * 0.015 + 1) * Math.cos(z * 0.014));
  const h1 = h0 + bfRelief(x, z); // 1.56: her meydan eğimli: rastgele tepecikler, çukurlar ve hafif yatıklık
  return BF.k === 'tepe' || BF.k === 'dere' ? bfShape(x, z, h1) : h1;
}
// 1.56: meydanın tohumundan (BF.se) üretilen yumuşak tepeler; istemci de aynı tohumdan aynı araziyi kurar
let bfHillK = '', bfHills = [], bfTilt = [0, 0];
function bfRelief(x, z) {
  const w = bfBlend(x, z); if (!w) return 0;
  const k = BF.se + BF.k;
  if (bfHillK !== k) {
    const r = rng(BF.se * 131 + 7); bfHillK = k; bfHills = [];
    const n = BF.k === 'ova' ? 4 : 3, amp = BF.k === 'dere' ? 0.6 : 1;
    for (let i = 0; i < n; i++) bfHills.push([(r() - 0.5) * 120, (r() - 0.5) * 100, 15 + r() * 17, (r() < 0.72 ? 1 : -0.55) * (3.2 + r() * 4.6) * amp]); // 1.60.0: tepeler belirgin
    bfTilt = [(r() - 0.5) * 0.05 * amp, (r() - 0.5) * 0.05 * amp];
  }
  let h = x * bfTilt[0] + z * bfTilt[1];
  for (const [hx, hz, R, A] of bfHills) { const q = ((x - hx) ** 2 + (z - hz) ** 2) / (R * R); if (q < 9) h += A * Math.exp(-q); }
  return h * w;
}
// 1.7: MEYDAN — savaş alanı karşılaşmanın yerinden şekillenir (ova, tepe, orman, dere) ve hava değişir
let BF = { k: 'ova', sd: 1, w: 'acik', se: 1 }, bfKey = '';
const BF_N = { ova: '🌾 Düz ova', tepe: '⛰️ Tepelik', orman: '🌲 Ormanlık', dere: '🏞️ Dere kenarı' };
const WX_N = { acik: '☀️ Açık', yagmur: '🌧️ Yağmur', sis: '☁️ Sis', gece: '🌙 Gece' };
const WX_VIS = { acik: 44, yagmur: 40, sis: 24, gece: 28 };
const bfVis = () => WX_VIS[BF.w] || 44;
const streamZ = x => 4 * Math.sin(x * 0.05);
const bfBlend = (x, z) => clamp((74 - Math.hypot(x, z)) / 18, 0, 1); // 1.56: meydan büyüdü (50 → 74)
const bfFord = x => Math.min(Math.abs(Math.abs(x) - 18), Math.abs(Math.abs(x) - 66)) < 3.5; // 1.90.0: kanatlarda da birer sığ geçit
function bfShape(x, z, h0) {
  const w = bfBlend(x, z);
  if (!w && BF.k !== 'dere') return h0;
  // Tepe: bir ordunun tarafında yükselen sırt
  if (BF.k === 'tepe') return h0 + w * 10 * Math.exp(-((x / 40) ** 2) - ((z - 34 * BF.sd) / 20) ** 2);
  // Dere: iki ordunun arasından kıvrılarak akar; sığ geçitleri var. 1.90.0: haritanın bir ucundan öbür ucuna akar (önceden meydanın kenarında göl gibi bitiyordu)
  const d = Math.abs(z - streamZ(x)); if (d > 90) return h0 + (Math.max(h0, 0.15) - h0) * w;
  const band = 1 - clamp((d - 3) / 3.5, 0, 1);
  let h = h0 + (Math.max(h0, 0.15) - h0) * w;
  if (w < 1) { // meydanın dışında dere bir vadinin dibinden geçer: yamaçlar kıyıya yumuşak iner
    const lo = Math.max(h, 0.15), v = Math.min(lo, 0.3 + Math.max(0, d - 6) * 0.22), k = clamp((d - 14) / 12, 0, 1);
    h += (v + (Math.min(h, v) - v) * k - h) * (1 - w);
  }
  return h + ((bfFord(x) ? -1.15 : -1.75) - h) * band;
}
const bfWater = (x, z) => BF.k === 'dere' && !isSiegeMode && Math.abs(z - streamZ(x)) < 4.2;
const fieldForestN = (x, z) => Math.sin(x * 0.09 + BF.se) * Math.cos(z * 0.08 + BF.se * 1.3) + 0.5 * Math.sin((x - z) * 0.05 + BF.se * 0.7);
const bfForest = (x, z) => BF.k === 'orman' && !isSiegeMode && fieldForestN(x, z) > 0.55 && Math.hypot(x, z) < 74; // 1.56: daha seyrek orman
const roadZ = x => 14 * Math.sin(x * 0.022) - 4;

// ---------- 1.43: İZOHİPS ARAZİSİ — kullanıcının gri tonlu yükseklik haritasından okunan 128 x 128 yükseklik ızgarası ----------
// Harita çerçevesi dünyada -IZO_HALF..+IZO_HALF'e oturur (kuzey -Z, doğu +X). Değer 0..255 = 0..1200 m.
const IZO_N = 128, IZO_HALF = 1400, IZO_M = 1200 / 255;
const IZO = (() => { const t = atob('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PTo1LyooKCgmIRoRCwwQFBEODxYfJSouMzk9PkBDSE1SWWJvfY2essPP0cvAs6aZjIB4dXV2dnZ2dnZ2dnZ2djo6Ojs7Ozw8P0ZPVVdXV1ZWVldYWFlZWl5kbXJ0cW1nZGNjYFxZWFhYWFhYWFhYWFhYV1ZVVFBNSUhJTE1MSEQ/PDcxLCkoKCcjHBIMDREVEQ4NExwkKSwxNjo8PUBESU5UXWl3h5ervs7T0ce6rJyPg3x4d3Z2dnZ2dnZ2dnZ2Ojo6Ozs7PDw/Rk9VV1dXVlZWV1hYWVpcYWhvc3RzcW5tbGplXlpYWFhYWFhYWFhYWVlaW1xbWVZSUVJUVVRQSkQ+OTQuKigoJyMbEgwNERUSDgwRGSIoKy4yNjk8PkFFS1BYY3KBkqW5ydHQyLutnpKJg357eHd2dnZ2dnZ2dnY6Ojo7Ozs8PD9GT1VXV1dWVlZXWFhaXGFnbXJ0dXR0c3JxbWZfWlhYWFhXV1ZXV1hZWlxgY2RiX1xaWllZWFVPR0E7NS8rKCgmIRgPCw4SFhIODBAYIScqLC8yNjk7PkFHTVVgcH6On7PDzM3FuamclJCMiIJ8eHZ2dnZ2dnZ2djo6Ojs7Ozw8P0ZPVVdXV1ZWVldYWVxhZ21ydHV1dXV1dHBrY11aWFhYV1VTUVJUV1haX2Zsb21pZmNgXVpZV1JJQjw2MCsoKCUfFQ4KDhIVEg4LDxYfJikqLC4xNTg7P0RLVGBvfIuZq7rFyMK1ppuVlJOQiYF6d3Z2dnZ2dnZ2Ojo6Ozs7PDw/Rk9VV1dXVlZWV1lcYWdtcnR1dXV1dXRxa2VeW1lYWFZTT0tJS09UV1pfaHF1dXJuamVfW1lWUEdBOzcwKykoJR8VDQoNERUSDwwOFB0kKCkqKy0xNTk+Q0tVYG57h5Ohr7vCvrSkmpaWlpSOhX14dnZ2dnZ2dnY6Ojo7Ozs8PD9GT1VXV1dWVlZYW2BnbXJ0dXV1dXV1c21mX1tZWVhWUk1IREJESVBVWV1lbnR1c25pZF5bWFRNRT87NzIsKSglIBcPCgwQFBMPDA0SGSInKSkqLC80OT5ETFVfanaBi5eksry9taacl5aXlpGJf3l2dnZ2dnZ2djo6Ojs7Ozw8P0ZPVVdXV1ZWV1pgZ21ydHV1dXV1dXRxamJcWVlZV1ROR0I/PkBETFJXWl9la21rZ2NfXFpWUUhBPTw5My0pKCYiGhELCg4SFBEODA8XICYpKSosMDU5PkRMVFxlb3qDjpuquLy3q5+YlpWTj4h/eXZ2dnZ2dnZ2Ojo6Ozs7PDw/Rk9VV1dXVldaX2ZtcnR1dnZ2dnZ2dG9mX1pZWVlXUkpDPj08PkFHTVNWWl5hYmBcWVdXVlJMRD88PDk1LiooJyMcEgwKDBAUEw8MDhUfJikpKi0yNzo+Q0pRV19oc36IlaW1vbquoZmVko6Jg3x4dnZ2dnZ2dnY6Ojo7Ozs8PD9GT1VXV1dXWl9mbXJ0dXV1dXV1dXVzbWRdWVhYWFdTS0Q/PTw9PkJHTFFUV1lYVlJQT1BPS0ZAPTw8OjUuKicnJB4UDQoLDxMUEQ0OFB4lKSkqLTI4Oz1ARk1TWmRveoWSorO7uK2gmZOOhoB8eXd2dnZ2dnZ2djo6Ojs7Ozw8P0ZPVVdXWFpfZWxxdHV1dXV1dXV1dXNtY1xZWFhYWFVPSEI+PTw9PkFFSU1QUVBNSUdGRkZEQT48PDw6NS4qJyclHxUOCwsOEhURDg0THCQoKSksMTc7PD5CSFBYYm55g5CfrrWyqJ2Yk42FfXh3dnZ2dnZ2dnZ2Ojo6Ozs7PDw/Rk9VWFhaX2VscXR1dXV1dXV1dXV1c25lXllYWFhYV1ROSEI/PT09PkBCRUhJSEVCQUBAPz89PTw8PDo1LiknJyUgGBAMCg4SFhIODBEZIicpKSsvNTk8PD9GTldibniCjJmlq6ihmpeUkImBe3d2dnZ2dnd3d3Y6Ojo7Ozs8PD9GT1VZW2BmbHF0dXV1dXV1dXV1dXV0cGlhW1hYWFhYV1NPSURAPj09PT5AQUJBQD49PT09PDw8PDw8OjUuKScnJiIbEg0LDhIWEg8MDxYgJikoKi0zODs8P0VOV2JueICHkZqfn5yZmJeVkIqDfHh3dnd3d3d3dzo6Ojs7Ozw8P0ZPVltgZm1ydHV2dnZ2dnZ2dnZ2dnVzbWVdWVhYWFlYV1RQSkM/PT09PT0+Pj49PT09PTw8PDw8PDw6NS4pJycnIx0UDgsOEhYSDwsPFR8mKSgpLDE3Ojw/RU5XYW13fYKJkJeZmpmZmJiXkouCe3d3d3d3d3d3Ojo6Ozs7PDw/Rk9YX2ZtcnV2dnZ2dnZ2dnZ2dnZ2dnVxaWBaWFhYWFhYWFRORUA9PT09PT09PT09PT09PDw8PDw8PDo1LiknJyckHhQOCw4SFhMPCw8VHyUoKCgrLzY6PD9FTlZfanR7foKIkJaZmZmZmpqXkIZ9eHd3d3d3d3c6Ojo7Ozs8PD9GUFlja3F1dnZ2dnZ2dnZ2dnZ2dnZ2dnJrYVtYWFhYWFlZVlBGQD09PT09PT09PT09PTw8PDw8PDw8OjUuKSYmJyQdFA4LDxIWEw8LDhUfJSgoKCovNTo8P0VNVV5oc3l8f4SNlZmZmZqam5iRh314d3d3d3d3dw=='); const a = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); return a; })();
// Haritadaki yükseklik (metre), yumuşak ara değerli
function izoM(x, z) {
  const fx = clamp((x + IZO_HALF) / (IZO_HALF * 2) * IZO_N - 0.5, 0, IZO_N - 1.001), fz = clamp((z + IZO_HALF) / (IZO_HALF * 2) * IZO_N - 0.5, 0, IZO_N - 1.001);
  const ix = fx | 0, iz = fz | 0;
  let tx = fx - ix, tz = fz - iz; tx = tx * tx * (3 - 2 * tx); tz = tz * tz * (3 - 2 * tz);
  const k = iz * IZO_N + ix, a = IZO[k], b = IZO[k + 1], c = IZO[k + IZO_N], d = IZO[k + IZO_N + 1];
  return (a + (b - a) * tx + (c - a) * tz + (a - b - c + d) * tx * tz) * IZO_M;
}
// Metreden oyun yüksekliğine: ova ve tepeler yumuşak; 560 m üstünde dağ sertçe yükselir (1200 m zirve ~100 birim)
const ELEV = 0.026;
const izoH = (x, z) => { const m = izoM(x, z); return Math.max(0, m - 60) * ELEV + Math.pow(Math.max(0, m - 560), 1.6) * 0.0022; };
// 1.43: yalnız zirveler (1000 m üstü) yürünemez; aradaki boyunlar ve geçitler açık
const PEAK_M = 1000;
// Eğim (metre / dünya metresi)
const izoSlope = (x, z) => Math.hypot(izoM(x + 20, z) - izoM(x - 20, z), izoM(x, z + 20) - izoM(x, z - 20)) / 40;
// 1.43: eski çizgisel sıradağ listesi boş; geçilmezlik izohips zirvelerinden gelir (inMountain)
const MOUNTAIN_DEF = [];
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
const inMountain = (x, z, pad = 0) => izoM(x, z) > PEAK_M - pad * 5;

// ---------- 0.8 + 1.41 Adım 4: BÜYÜK DÜNYA HARİTASI ARAZİSİ (domain-warped FBM, sıradağlar, ormanlık alanlar) ----------
function HW0(x, z) {
  let h = izoH(x, z);
  // Tepelerde hafif doğal pürüz (vadide düz kalır); dağ başlarında keskin kayalık sırtlar
  const hill = _sstep(1, 9, h), crag = _sstep(14, 40, h);
  h += (fbm2(x * 0.011 + 3.1, z * 0.011 - 2.2, 3) - 0.5) * (0.9 + 2.6 * hill) + (valNoise2(x * 0.03 + 1.7, z * 0.03 - 4.4) - 0.5) * 0.5;
  if (crag > 0) h += (1 - Math.abs(fbm2(x * 0.016 - 5.3, z * 0.016 + 2.9, 3) * 2 - 1)) * 9 * crag;
  // Şehir, kale ve köyler kendi yüksekliklerinde düz bir zemine oturur
  if (typeof SETTLEMENTS !== 'undefined') {
    for (let i = 0; i < SETTLEMENTS.length; i++) {
      const st = SETTLEMENTS[i]; if (st.nf || (st.style && st.style.endsWith('_Sloped'))) continue; /* 1.47.2/4: doğal zeminde duran yerleşke (düzlenmez) */ const vil = st.type === 'village', rad = vil ? 40 : st.type === 'city' ? 82 : 62, dx = x - st.x, dz = z - st.z;
      if (dx > -rad && dx < rad && dz > -rad && dz < rad) {
        const d = Math.hypot(dx, dz);
        if (d < rad) {
          if (st._h === undefined) st._h = izoH(st.x, st.z);
          const k = 1 - _sstep(vil ? 14 : st.type === 'city' ? 46 : 32, rad, d);
          h += (st._h - h) * k;
        }
      }
    }
  }
  // Harita kenarı: doğal alçak tepe halkası
  const edgeD = Math.max(Math.abs(x), Math.abs(z)) + (fbm2(x * 0.0035 - 6.1, z * 0.0035 + 2.7, 2) - 0.5) * 110;
  const e = _sstep(1330, 1480, edgeD);
  return h + e * e * (12 + 8 * fbm2(x * 0.006, z * 0.006, 2));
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
// 1.90.0: ORMANLIK — ağaçların dikildiği, birliğin yavaşladığı ve savaşın "ormanlık" sayıldığı yer aynı kuraldır.
// Ormanlar belirgin ve sık bölgelerdir; tepe yamaçlarında (300-820 m) biraz daha yaygın; çölde ve kayalık dağ başında yok.
const ormanEsik = hm => 0.62 - 0.05 * _sstep(260, 340, hm) * (1 - _sstep(780, 860, hm));
// 0'ın üstü ormanın içi (büyüdükçe orman derinleşir), altı açık arazi
function ormanK(x, z) {
  const fn = forestN(x, z); if (fn < 0.56) return -1;
  const hm = izoM(x, z); if (hm > 880) return -1;
  const w = worldBiome(x, z);
  return w[1] > 0.45 ? -1 : fn - 0.05 * w[4] - ormanEsik(hm);
}
const inForest = (x, z) => ormanK(x, z) > 0;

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

