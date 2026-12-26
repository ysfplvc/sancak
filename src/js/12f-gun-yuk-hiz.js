// ---------- 1.58.0: HARİTA HIZI, YÜK (TAŞIMA SINIRI), GECE-GÜNDÜZ ----------
// Gün uzunluğu DAY_SEC (01-ayarlar). Ordu haritada en yavaş askerinin hızıyla yürür.
const SPD_FOOT = 12, SPD_HEAVY = 10.8, SPD_CAV = 16;
const troopMapSpd = k => { const T = TROOP_TYPES[k]; return T.branch === 'cav' ? SPD_CAV : T.armor >= 6 ? SPD_HEAVY : SPD_FOOT; };
function partyBaseSpd(p) {
  let s = SPD_CAV; // asker yoksa komutan atıyla tek başına
  if (p && p.roster) for (const k of ALL_TROOP_KEYS) if ((p.roster[k] || 0) > 0) s = Math.min(s, troopMapSpd(k));
  return s;
}
const spdName = s => s >= SPD_CAV ? 'atlı ordu' : s >= SPD_FOOT ? 'yaya' : 'ağır zırhlı piyade';

// Yük: erzak (2 erzak = 1 yük) ve ticaret malı (1 = 1 yük). 1.89.0: teçhizat yükten sayılmaz; kendi çantasında durur (20 eşya, her seviyede +1).
// Taşıma sınırı: komutan ve yük hayvanları 30, her yaya +2, her atlı +4. Aşılırsa ordu %25 yavaşlar.
const LOAD_BASE = 30, LOAD_FOOT = 2, LOAD_CAV = 4, FOOD_PER_LOAD = 2, INV_BASE = 20, INV_TOP = 60;
const invCap = slot => Math.min(INV_TOP, INV_BASE + Math.max(1, PL(slot).lvl || 1) - 1);
function loadCap(slot) {
  const p = worldState.parties[slot]; let c = LOAD_BASE;
  if (p && p.roster) for (const k of ALL_TROOP_KEYS) c += (p.roster[k] || 0) * (TROOP_TYPES[k].branch === 'cav' ? LOAD_CAV : LOAD_FOOT);
  return pk(slot, 'ambar') ? Math.round(c * 1.25) : c;
}
const foodLoad = ps => Math.ceil((ps.food || 0) / FOOD_PER_LOAD);
const loadUsed = slot => { const ps = PL(slot); return foodLoad(ps) + goodsTotal(ps); };
const loadFree = slot => loadCap(slot) - loadUsed(slot);
const overLoad = slot => !PL(slot).test && loadFree(slot) < 0;
const loadSpdMul = slot => (overLoad(slot) ? 0.75 : 1) * esrSpd(slot);
const foodRoom = slot => PL(slot).test ? 999 : Math.max(0, loadFree(slot) * FOOD_PER_LOAD + ((PL(slot).food || 0) % 2));
const invRoom = slot => (PL(slot).inv || []).length < invCap(slot);
// 1.75.0: beş yiyecek. ps.food toplam erzak, ps.fd dökümü. Yalnız toplamı değiştiren yerler de doğru kalır:
// foodsOf farkı kapatır (fazlası ekmek olur, eksiği en çok olandan düşer; eski kayıtların erzağı da böylece ekmeğe döner).
// p: birim fiyat, v / t: köyde ve şehirde fiyat çarpanı
const FOODS = [
  { k: 'ek', n: 'Ekmek', ic: '🍞', p: 2, v: 1.1, t: 0.9 },
  { k: 'sb', n: 'Sebze', ic: '🥕', p: 2, v: 0.8, t: 1.1 },
  { k: 'et', n: 'Et', ic: '🥩', p: 3.5, v: 0.9, t: 1.1 },
  { k: 'th', n: 'Tahıl', ic: '🌾', p: 1.6, v: 0.8, t: 1.1 },
  { k: 'br', n: 'Bira', ic: '🍺', p: 2.6, v: 1.2, t: 0.9 }
];
const FOOD_CAP = [80, 80, 85, 90, 95, 100]; // çeşit sayısına göre moralin kendiliğinden çıkabileceği sınır
function foodsOf(ps) {
  const f = ps.fd || (ps.fd = {}); let d = ps.food || 0;
  for (const F of FOODS) d -= f[F.k] = Math.max(0, f[F.k] || 0);
  if (d > 0) f.ek += d;
  for (; d < 0; d++) f[FOODS.reduce((a, b) => f[b.k] > f[a.k] ? b : a).k]--;
  return f;
}
const foodVar = ps => { const f = foodsOf(ps); return FOODS.filter(F => f[F.k] > 0).length; };
const foodCapOf = ps => FOOD_CAP[foodVar(ps)];
const foodPrice = (slot, s, F, n) => priceOf(slot, F.p * n * foodMulAt(s) * (s.type === 'village' ? F.v : F.t) * (1 - 0.08 * yapiLv(s, 'degirmen'))); // 1.96.0: değirmen
const foodSell = (s, F, n, sl) => Math.max(1, Math.floor(F.p * n * foodMulAt(s) * (s.type === 'village' ? F.v : F.t) * 0.5 * sellMul(sl)));
// Pazardan yiyecek al ya da sat (yerleşke ekranı ve gezintideki pazar ortak)
function tradeFood(slot, s, k, n, buy, say) {
  const ps = PL(slot), F = FOODS.find(x => x.k === k); n = Math.min(100, Math.floor(n)); if (!F || !(n > 0)) return;
  const f = foodsOf(ps);
  if (buy) {
    const c = foodPrice(slot, s, F, n);
    if (foodRoom(slot) < n) return say('📦 Yük dolu: yiyeceğe yer yok. Daha çok asker ya da atlı yük taşır.');
    if (ps.gold < c) return say('🪙 Altın yetmiyor.');
    ps.gold -= c; ps.food = (ps.food || 0) + n; f[k] += n; say(`${F.ic} +${n} ${F.n} alındı (−${c}🪙).`);
  } else {
    if (f[k] < n) return say(`${F.ic} Elinde o kadar ${F.n.toLowerCase()} yok.`);
    const c = foodSell(s, F, n, slot); ps.gold += c; ps.food -= n; f[k] -= n; say(`${F.ic} ${n} ${F.n} satıldı (+${c}🪙).`);
  }
  lastRenderedSettleKey = '';
}
const foodVarTxt = () => 'Yiyecek çeşitliliği morali artırır'; // 1.87.0
// Erzak ekler; yer yoksa sığanı alır. Kaç erzak alındığını döndürür. kd: yiyecek türü
function addFood(slot, n, kd = 'ek') { const ps = PL(slot), f = foodsOf(ps), k = Math.max(0, Math.min(n, foodRoom(slot))); ps.food = (ps.food || 0) + k; f[kd] += k; return k; }
// Gece-gündüz: gün 06:00'da başlar ve DAY_SEC saniyede 24 saat geçer. Geceler hafif karanlık.
const dayFrac = () => clamp((worldState.foodTick || 0) / DAY_SEC, 0, 1);
const dayHour = () => (6 + dayFrac() * 24) % 24;
function nightK(h = dayHour()) { // 0 gündüz, 1 gece; 19-21 akşam, 4-6 şafak
  if (h >= 21 || h < 4) return 1;
  if (h >= 19) return (h - 19) / 2;
  if (h < 6) return 1 - (h - 4) / 2;
  return 0;
}
const isNight = () => nightK() >= 0.5;
const NIGHT_W = { bg: 0x5a6683, hc: 0x95a5d2, gc: 0x4c4b55, hi: 0.74, sc: 0xaab9f2, si: 1.0, fi: 0.34, ex: 1.02, dome: 0x5a6683 };
let nightNow = -1;
const _dlA = new THREE.Color(), _dlB = new THREE.Color();
const dlMix = (c, a, b, k) => c.copy(_dlA.setHex(a)).lerp(_dlB.setHex(b), k);
function dayLight(dt, off) {
  const want = off ? 0 : nightK();
  const prev = nightNow;
  nightNow = prev < 0 ? want : prev + (want - prev) * Math.min(1, dt * 4);
  if (prev >= 0 && Math.abs(nightNow - prev) < 0.002 && Math.abs(want - nightNow) < 0.002) return;
  const A = WX_LOOK.acik, N = NIGHT_W, k = nightNow;
  dlMix(scene.background, A.bg, N.bg, k); scene.fog.color.copy(scene.background);
  dlMix(hemi.color, A.hc, N.hc, k); dlMix(hemi.groundColor, A.gc, N.gc, k); hemi.intensity = A.hi + (N.hi - A.hi) * k;
  dlMix(sun.color, A.sc, N.sc, k); sun.intensity = A.si + (N.si - A.si) * k;
  fillL.intensity = A.fi + (N.fi - A.fi) * k; renderer.toneMappingExposure = A.ex + (N.ex - A.ex) * k;
  if (skyDome) dlMix(skyDome.material.color, A.dome, N.dome, k);
}
// Dünya görünümüne dönülünce ışık yeniden hesaplansın
const dayLightReset = () => { nightNow = -1; };
