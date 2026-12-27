// ---------- DÜNYA HARİTASI, GÜÇ DENGELİ HAYDUT YAPAY ZEKÂSI & SEFER SİSTEMİ ----------
let timeScale = 1; // 0.8: harita zamanını hızlandırma (1x / 2x / 4x)
let worldZoom = 1.0;
var editMode = false; // 1.47: yerleşim düzenleme modu (kuş bakışı, savaş sisi yok)

const BANDIT_TEMPLATES = [
  { name: 'Çapulcu Çetesi', roster: { inf1: 5, rng1: 2 } },
  { name: 'Orman Haydutları', roster: { inf1: 4, rng1: 4, rng2: 2 }, amb: 1 },
  { name: 'Bozkır Akıncıları', roster: { inf2: 5, rng1: 3, cav1: 3, cav2: 1 } },
  { name: 'Kara Sancak Kaçakları', roster: { inf3: 6, rng2: 4, cav3: 3 } },
  { name: 'Demir Pençe Savaşçıları', roster: { inf4: 6, inf3: 4, rng3: 4, cav4: 3 } },
  // 1.24: kelle avcıları — krallıksız, haydut avlar; oyuncu üstüne gitmedikçe dokunmaz
  { name: 'Ak Kurtlar', roster: { inf3: 5, rng3: 4, cav3: 5 }, hunt: 1 },
  { name: 'Ak Şahinler', roster: { rng3: 6, cav3: 4, cav4: 2 }, hunt: 1 },
  { name: 'Ak Yeminliler', roster: { inf4: 6, rng2: 4, cav3: 3 }, hunt: 1 }
];

// ---------- OYUNCU BAŞINA DURUM (0.7: kişisel dinar, erzak, moral, XP, özellikler) ----------
const TRAITS = [
  { k: 'guc', name: 'Güç', desc: 'Yakın dövüş hasarı +%5' },
  { k: 'bin', name: 'Binicilik', desc: 'At hızı +%3, çarpma hasarı +%8' },
  { k: 'ok', name: 'Okçuluk', desc: 'Ok hasarı +%7' },
  { k: 'lid', name: 'Liderlik', desc: 'Birlik kapasitesi +2' },
  { k: 'tic', name: 'Ticaret', desc: 'Alım ve terfi fiyatları -%3' },
  { k: 'tak', name: 'Taktik', desc: 'Yenilgide kaçma şansı +%6' }
];
const TRAIT_MAX = 10;
// ---------- 1.10: SİLAH YETENEKLERİ ----------
// Kullandıkça artar (0-100). Her puan saldırı hızını %0,4 (okçulukta %0,6), hasarı %0,2 artırır.
const WSK = [
  { k: 't1', n: 'Tek elli kılıç', ic: '🗡️', base: 1.35, d: 'Kalkanla dengeli ve korumalı; kalkanı indirince iki elle %20 daha ağır vurur.' },
  { k: 't2', n: 'Çift elli kılıç', ic: '⚔️', base: 1.1, d: 'Kalkansız ve yavaş ama %35 daha ağır vurur.' },
  { k: 'mz', n: 'Mızrak', ic: '🔱', base: 1.2, d: 'Yayayken uzun menzil; atlıya karşı çok güçlü. İki elle biraz daha uzağa ve %15 daha ağır.' },
  { k: 'kg', n: 'Kargı', ic: '🏇', base: 1.2, d: 'Atlıyken mızrak: daha uzun menzil, hıza göre ağır hücum darbesi.' },
  { k: 'ok', n: 'Okçuluk', ic: '🏹', base: 0.8, d: 'Yay çekme ve atış hızı, ok hasarı.' }
];
const WSEL = { w1: 'Kılıç', w2: 'Çift elli kılıç (kalkansız)', sp: 'Mızrak / kargı' };
// 1.76.0: çift elli kılıç ve mızrak başta yoktur, demirciden bir kez alınır
const WBUY = { w2: { n: 'Çift Elli Kılıç', d: 'Kalkansız ve yavaş ama %35 daha ağır vurur.', p: 220 }, sp: { n: 'Mızrak / Kargı', d: 'Uzun menzil; atlıya karşı ve at üstünde hücumda çok güçlü.', p: 140 } };
const wselOf = slot => { const ps = PL(slot); return WSEL[ps.wsel] && (ps.wsel === 'w1' || (ps.own || {})[ps.wsel]) ? ps.wsel : 'w1'; };
const wsOf = slot => { const p = PL(slot); return p.ws || (p.ws = { t1: 0, t2: 0, mz: 0, kg: 0, ok: 0 }); };
const wsKind = u => u.rangedMode ? 'ok' : u.wk === 'w2' ? 't2' : u.wk === 'sp' ? (u.mounted ? 'kg' : 'mz') : 't1';
const wsSpd = (k, v) => WSK.find(x => x.k === k).base * (1 + v * (k === 'ok' ? 0.006 : 0.004));
// 1.10.1: yapay zekâ askerinin hızı seviyesine bağlı (acemi %86, muhafız %102); lordlar ve komutanlar %100
const atkSpd = u => u.player >= 0 ? wsSpd(wsKind(u), wsOf(u.player)[wsKind(u)] || 0) * (u.wk === 'w1' && ikiEl(u) ? IKI_HIZ : 1) * (u.cvT > 0 ? 1.5 : 1) : (u.boss ? 1 : 0.82 + (u.tier || 1) * 0.04);
// 1.80.0: kalkan modu. eqSh: elde kalkan olabilir (kuşanılmış ve silah tek elle tutulabiliyor), shOff: oyuncu kalkanı sırtına astı.
// Yaya ve kalkansız komutan kılıcı ya da mızrağı iki elle tutar: daha ağır vurur ama korumasızdır.
const shSync = u => { u.shield = u.eqSh && !u.shOff ? 1 : 0; };
const ikiEl = u => u.player >= 0 && !u.shield && !u.mounted && !u.rangedMode && u.wk !== 'w2';
const IKI_HASAR = { w1: 1.2, sp: 1.15 }, IKI_HIZ = 0.93, IKI_MENZIL = 0.2; // hasar çarpanı, kılıcın hız çarpanı, mızrağın ek menzili
function shToggle(u) {
  const say = t => { if (u.player === 0 && mode !== 'client') showToast(t); };
  if (u.wk === 'w2') return say('⚔️ Çift elli kılıçla kalkan taşınmaz. Silahını Teçhizat ekranından değiştirebilirsin.');
  if (!u.eqSh) return say('🛡️ Kalkanın yok: demirciden al ya da yağmada bul');
  if (siegeState.arena && siegeState.arena.sub === 'talim') return say('🛡️ Bu ders kalkanla yapılır');
  if (u.rangedMode) { u.rangedMode = 0; u.drawing = 0; u.drw = 0; u.shOff = 0; } else u.shOff = u.shOff ? 0 : 1; // yaydan doğrudan kalkana geçilir
  u.block = 0; shSync(u);
  const sp = u.wk === 'sp';
  say(u.shield ? (sp ? '🛡️ Mızrak ve kalkan' : '🛡️ Kılıç ve kalkan') : u.mounted ? '🛡️ Kalkan sırtta' : sp ? '🔱 Mızrak iki elde: daha ağır, korumasız' : '⚔️ Kılıç iki elde: daha ağır, korumasız');
}
const wsDmg = u => 1 + (wsOf(u.player)[wsKind(u)] || 0) * 0.002;
function gainWs(u, dmg) {
  const ws = wsOf(u.player), k = wsKind(u), old = ws[k] || 0;
  ws[k] = Math.min(100, old + dmg * 0.06 * (1 - old / 140));
  if (Math.floor(ws[k] / 10) > Math.floor(old / 10)) ev(['k', `📈 ${names[u.player]}: ${WSK.find(x => x.k === k).n} ${Math.floor(ws[k])}`]);
}
const CAPTIVE_SHORT = 45, CAPTIVE_LONG = 150; // sn: bağımsız / krallığa bağlı
const newPlayerState = () => ({
  pk: {}, // 1.98.0: seçilen yetenek dalları
  esr: [], esf: [], esg: {}, // 1.93.0: esir askerler · saflara katılanlar · serbest bırakma sayacı
  ch: { g: 'm', fn: '', ln: '' }, // 1.25: karakter (cinsiyet, ad, soyad)
  gold: 260, food: 45, morale: 75,
  xp: 0, lvl: 1, pts: 0, tr: { guc: 0, bin: 0, ok: 0, lid: 0, tic: 0, tak: 0 },
  test: 0, ws: { t1: 0, t2: 0, mz: 0, kg: 0, ok: 0 }, wsel: 'w1', // 1.10: test modu, silah yetenekleri, seçili silah
  sworn: 0, captive: 0, renown: 0, hpf: 1, // 1.87.0: komutanın sağlığı (0-1)
  merc: 0, mercT: 0, // 0.8: paralı askerlik (krallık no, kalan sn)
  eq: { w: '', k: '', a: '', h: '', b: '' }, own: {}, inv: [], // 0.8: ganimet teçhizatı; 1.76.0: k kalkan, own alınan silah türleri (başta basit kılıç, düz kıyafet, standart at)
  last: { loot: 0, xp: 0, mor: 0, out: '' },
  inf: 0, wacc: 0, net: 0, army: null, ql: [], // 1.8: nüfuz, maaş birikimi, günlük net, ordu, biten görevler
  goods: { tahil: 0, demir: 0, kumas: 0 },
  cmp: [] // 1.48.0: yoldaşlar (meslekli NPC'ler): [{ i: NPC_DEFS sırası, d: katıldığı gün }]
});

const TRADE_GOODS = [
  { k: 'tahil', n: 'Tahıl Çuvalı', ic: '🌾', base: 12 },
  { k: 'demir', n: 'Demir', ic: '⛏️', base: 50 },
  { k: 'kumas', n: 'Kumaş', ic: '🧵', base: 120 }
];
const REGION_TRADE = {
  1: { demir: 0.7, kumas: 1.35 },
  2: { kumas: 0.7, tahil: 1.35 },
  3: { tahil: 0.7, demir: 1.35 },
  4: { demir: 0.7, tahil: 1.35 },
  5: { kumas: 0.7, demir: 1.35 }
};
function plGoods(ps) {
  if (!ps.goods) ps.goods = { tahil: 0, demir: 0, kumas: 0 };
  return ps.goods;
}
function goodsTotal(ps) {
  const g = plGoods(ps);
  return (g.tahil || 0) + (g.demir || 0) + (g.kumas || 0);
}
function goodsCap(slot) { // 1.58.0: mallar ortak yük sınırını paylaşır (erzak ve eşyayla)
  return Math.max(0, goodsTotal(PL(slot)) + loadFree(slot));
}
function goodShift(cityId, gk) {
  const m = worldState.mkt && worldState.mkt[cityId];
  return m && m[gk] ? m[gk] : 0;
}
// 1.48.0: tüccar yoldaş alışı ucuzlatır, satışı kazançlı yapar
function goodBuyPrice(slot, s, gk) { return Math.max(1, Math.round(goodRawPrice(s, gk) * (1 - cmpB(slot, 'tuccar')))); }
function goodRawPrice(s, gk) {
  const gi = TRADE_GOODS.findIndex(x => x.k === gk);
  if (gi < 0) return 1;
  const base = TRADE_GOODS[gi].base;
  const regMul = (REGION_TRADE[s.k] && REGION_TRADE[s.k][gk]) || 1.0;
  const varOff = (((s.id * 7 + gi * 3) % 17) / 16 - 0.5) * 0.16;
  const shift = clamp(goodShift(s.id, gk), -0.4, 0.4);
  return Math.max(1, Math.round(base * (regMul + varOff) * (1 + shift)));
}
function goodSellPrice(slot, s, gk) {
  const p = Math.round(goodRawPrice(s, gk) * 0.85 * (1 + cmpB(slot, 'tuccar')) * sellMul(slot));
  return Math.max(1, Math.min(p, Math.floor(goodBuyPrice(slot, s, gk) * 0.98))); // 1.98.0: aynı pazarda alıp hemen satmak kâr getirmez
}
function tradeGood(slot, s, gk, qty, isBuy, notify) {
  if (!s || s.type !== 'city') return;
  if (!canEnter(slot, s) || s.bs) return notify && notify('🚫 Kapılar sana kapalı.');
  const ps = PL(slot), g = plGoods(ps);
  if (!TRADE_GOODS.some(x => x.k === gk) || !(qty > 0)) return;
  worldState.mkt = worldState.mkt || {};
  const m = worldState.mkt[s.id] || (worldState.mkt[s.id] = { tahil: 0, demir: 0, kumas: 0 });
  if (isBuy) {
    const free = goodsCap(slot) - goodsTotal(ps);
    if (free <= 0) return notify && notify('⚠️ Yük sınırı dolu.');
    const n = Math.min(qty, free);
    let bought = 0, spent = 0;
    for (let i = 0; i < n; i++) {
      const p = goodBuyPrice(slot, s, gk);
      if (ps.gold < p) break;
      ps.gold -= p; spent += p; g[gk] = (g[gk] || 0) + 1; bought++;
      m[gk] = clamp(Math.round(((m[gk] || 0) + 0.01) * 1000) / 1000, -0.4, 0.4);
    }
    if (!bought) return notify && notify('🪙 Yetersiz Dinar!');
    notify && notify(`📦 +${bought} ${TRADE_GOODS.find(x => x.k === gk).n} alındı (−${spent}🪙).`);
  } else {
    const have = g[gk] || 0;
    if (have <= 0) return notify && notify('Elinde bu maldan yok.');
    const n = Math.min(qty, have);
    let gained = 0;
    for (let i = 0; i < n; i++) {
      const p = goodSellPrice(slot, s, gk);
      ps.gold += p; gained += p; g[gk]--;
      m[gk] = clamp(Math.round(((m[gk] || 0) - 0.01) * 1000) / 1000, -0.4, 0.4);
    }
    notify && notify(`💰 ${n} ${TRADE_GOODS.find(x => x.k === gk).n} satıldı (+${gained}🪙).`);
  }
  lastRenderedSettleKey = '';
}
const BIZ_SITE_MAX = 3; // 1.51.0: bir yerleşkede en çok 3 işletme (ilişki +20 / +35 / +50 ile 1 / 2 / 3; kendi yerinde 3)
const BIZ_TYPES = {
  mill:  { k: 'mill',  n: 'Değirmen',        ic: '🌾', cost: 500, gk: 'tahil', qty: 12, upkeep: 40, where: ['city'] },
  smith: { k: 'smith', n: 'Demirhane',       ic: '⚒️', cost: 900, gk: 'demir', qty: 4,  upkeep: 60, where: ['city'] },
  loom:  { k: 'loom',  n: 'Dokuma atölyesi', ic: '🧵', cost: 900, gk: 'kumas', qty: 2,  upkeep: 70, where: ['city'] },
  inn:   { k: 'inn',   n: 'Han',             ic: '🍺', cost: 700, gk: '',      qty: 0,  upkeep: 50, where: ['city'] } // 1.59.0: işletmeler yalnız şehirlerde
};
const bizList = () => (worldState.biz = worldState.biz || []);
const bizsAt = sid => bizList().filter(b => b.sid === sid);
const bizCountOf = slot => bizList().filter(b => b.own === slot).length;
const bizSnap = sid => { const a = bizsAt(sid); return a.length ? a.map(b => [b.ty, b.own, b.last || 0, b.loss || 0]) : 0; };
function syncBizSnap(sid, d) {
  worldState.biz = bizList().filter(b => b.sid !== sid);
  if (!d) return;
  for (const r of (Array.isArray(d[0]) ? d : [d])) worldState.biz.push({ sid, ty: r[0], own: r[1], last: r[2] || 0, loss: r[3] || 0 });
}
// Bu oyuncu bu yerleşkede kaç işletme kurabilir (ilişki basamakları; kendi yerinde ve tımarında basamak yok)
function bizAllow(slot, s) {
  if (s.owner === 0 || s.fief === slot + 1) return BIZ_SITE_MAX;
  const r = s.rel || 0;
  return r >= 50 ? 3 : r >= 35 ? 2 : r >= 20 ? 1 : 0;
}
function nearestCityOf(s) {
  if (!s) return null;
  if (s.type === 'city') return s;
  let best = null, bd = 1e9;
  for (const c of SETTLEMENTS) {
    if (c.type !== 'city') continue;
    const d = Math.hypot(c.x - s.x, c.z - s.z);
    if (d < bd) { bd = d; best = c; }
  }
  return best;
}
const zanMul = s => 1 + 0.15 * yapiLv(s, 'zanaat'); // 1.96.0
function estimateBizNet(s, ty) {
  const esnaf = pk(mySlot(), 'esnaf') ? 1.15 : 1;
  const bt = BIZ_TYPES[ty];
  if (!bt || !s) return 0;
  if (ty === 'inn') {
    const relB = Math.max(0, s.rel || 0);
    const cvB = Math.min(10, (worldState.cvVis && worldState.cvVis[s.id]) || 0) * 8;
    return Math.round((40 + relB + cvB) * zanMul(s) * esnaf) - bt.upkeep;
  }
  const city = nearestCityOf(s);
  if (!city) return -bt.upkeep;
  const gi = TRADE_GOODS.findIndex(x => x.k === bt.gk);
  if (gi < 0) return -bt.upkeep;
  const base = TRADE_GOODS[gi].base;
  const regMul = (REGION_TRADE[city.k] && REGION_TRADE[city.k][bt.gk]) || 1.0;
  const varOff = (((city.id * 7 + gi * 3) % 17) / 16 - 0.5) * 0.16;
  let sh = clamp(goodShift(city.id, bt.gk), -0.4, 0.4), rev = 0;
  for (let i = 0; i < bt.qty; i++) {
    const bp = Math.max(1, Math.round(base * (regMul + varOff) * (1 + sh)));
    rev += Math.max(1, Math.round(bp * 0.85));
    sh = clamp(Math.round((sh - 0.01) * 1000) / 1000, -0.4, 0.4);
  }
  return Math.round(rev * esnaf) - bt.upkeep;
}
function bizBuildBlock(slot, s) {
  if (mode === 'solo' && slot === 1) return 'Yapay zekâ müttefik işletme kuramaz';
  if (!canEnter(slot, s) || s.bs) return 'Kapılar kapalı';
  if (s.raid > 0) return 'Yerleşke yağmalanmış';
  if (s.type !== 'city') return 'İşletme yalnız şehirlerde kurulur';
  const here = bizsAt(s.id);
  if (here.length >= BIZ_SITE_MAX) return `Burada ${BIZ_SITE_MAX} işletme dolu`;
  const al = bizAllow(slot, s), mine = here.filter(b => b.own === slot).length;
  if (!al) return 'İlişki en az +20 olmalı (veya kendi yerleşken)';
  if (mine >= al) return al < 3 ? `${al} işletme hakkın doldu · ${al === 1 ? '+35' : '+50'} ilişkiyle bir tane daha` : 'İşletme hakkın doldu';
  return '';
}
function bizTick() {
  const list = bizList();
  if (!list.length) { worldState.cvVis = {}; return; }
  const sum = [0, 0], cnt = [0, 0];
  for (let i = list.length - 1; i >= 0; i--) {
    const b = list[i], bt = BIZ_TYPES[b.ty], s = SETTLEMENTS.find(x => x.id === b.sid);
    if (!bt || !s) { list.splice(i, 1); continue; }
    if (s.type !== 'city') { // 1.59.0: köy ve kaledeki eski işletmeler kurulum bedeliyle geri alınır
      list.splice(i, 1); PL(b.own).gold += bt.cost;
      if (!(mode === 'solo' && b.own === 1)) wnews(`🏭 ${s.name} — ${bt.n} kapandı (işletmeler artık yalnız şehirlerde); +${bt.cost}🪙 geri ödendi.`, 1);
      continue;
    }
    let rev = 0;
    if (!(s.raid > 0)) {
      if (b.ty === 'inn') {
        const relB = Math.max(0, s.rel || 0);
        const cvB = Math.min(10, (worldState.cvVis && worldState.cvVis[s.id]) || 0) * 8;
        rev = 40 + relB + cvB;
      } else {
        const city = nearestCityOf(s);
        if (city) {
          worldState.mkt = worldState.mkt || {};
          const m = worldState.mkt[city.id] || (worldState.mkt[city.id] = { tahil: 0, demir: 0, kumas: 0 });
          for (let q = 0; q < bt.qty; q++) {
            rev += goodSellPrice(b.own, city, bt.gk);
            m[bt.gk] = clamp(Math.round(((m[bt.gk] || 0) - 0.01) * 1000) / 1000, -0.4, 0.4);
          }
        }
      }
    }
    const net = Math.round(rev * zanMul(s) * (pk(b.own, 'esnaf') ? 1.15 : 1)) - bt.upkeep;
    const ps = PL(b.own);
    ps.gold = Math.max(0, ps.gold + net);
    b.last = net;
    sum[b.own] += net;
    cnt[b.own]++;
    if (net < 0) {
      b.loss = (b.loss || 0) + 1;
      if (b.loss >= 3) {
        list.splice(i, 1);
        wnews(`🏭 ${s.name} — ${bt.n} üst üste 3 dönem zarar ettiği için kapandı.`, 1);
      }
    } else {
      b.loss = 0;
    }
  }
  worldState.cvVis = {};
  for (const sl of [0, 1]) {
    if (cnt[sl] > 0 && !(mode === 'solo' && sl === 1)) {
      const sign = sum[sl] >= 0 ? '+' : '';
      wnews(`🏭 İşletmeler (${names[sl]}): ${sign}${sum[sl]}🪙 (${cnt[sl]} işletme)`, 1);
    }
  }
  lastRenderedSettleKey = '';
}
const MERC_RENOWN = 10, MERC_TIME = 600; // 1.8: klan kademesi 1
const mercWage = p => Math.round((3 + partyCount(p) * 0.3) * 2); // 1.58.0: pasif gelir ×2
// ---------- 1.8: KLAN, MAAŞ, TAKVİM ----------
// İki oyuncu tek klanı paylaşır; klanın ünü en ünlü üyesinin ünüdür. Kademe kapasite verir ve kapıları açar.
const TIER_REN = [0, 10, 40, 70, 120, 200];
const TIER_N = ['Serseri bölük', 'Bölük', 'Hane', 'Soylu hane', 'Büyük hane', 'Hanedan'];
const TIER_UNLOCK = ['', 'Paralı askerlik', 'Yemin ve köy tımarı · 1 yoldaş birliği', 'Kale tımarı ve krallık ilanı · 2 yoldaş birliği', '3 yoldaş birliği', '4 yoldaş birliği'];
const clanRen = () => mode === 'solo' ? PL(0).renown : Math.max(PL(0).renown, PL(1).renown);
const clanTier = () => { const r = clanRen(); let t = 0; while (t < 5 && r >= TIER_REN[t + 1]) t++; return t; };
const clanName = () => dynName() + (realmReal() ? ' Hanedanı' : ' Hanesi');
// Asker başına günlük maaş (seviyeye göre). Bir sefer günü DAY_SEC (15) sn.
const WAGE = [0, 0.25, 0.4, 0.6, 0.9, 1.3];
function wageOf(p) { let w = 0; for (const k of ALL_TROOP_KEYS) w += (p.roster[k] || 0) * WAGE[TROOP_TYPES[k].tier]; return (pk(p.slot, 'comert') ? w * 0.9 : w) * zorOf().mas; }
const SEASONS = ['İlkbahar', 'Yaz', 'Sonbahar', 'Kış'], SEASON_DAYS = 21, START_YEAR = 1250;
function dateText(d) { d = d || 0; return `${SEASONS[Math.floor(d / SEASON_DAYS) % 4]} ${d % SEASON_DAYS + 1}, ${START_YEAR + Math.floor(d / (SEASON_DAYS * 4))}`; }
const foodNeed = p => Math.max(1, Math.ceil((partyCount(p) + esrMouth(PL(p.slot))) / 7)); // 1.93.0: esirler de yer
const mapSpeed = p => partyBaseSpd(p) * loadSpdMul(p.slot) * moraleSpdOf(moraleOf(p.slot)) * yolMul(p);
// ---------- 1.8: NÜFUZ VE ORDU ----------
// Yemin etmiş ya da krallık kurmuş oyuncu, nüfuz harcayarak krallığının lordlarını ordusuna çağırır
const armyK = slot => PL(slot).sworn || (worldState.realm ? 0 : -1);
const armyOk = slot => (armyK(slot) >= 0 || rbCmd(slot)) && !(mode === 'solo' && slot === 1); // 2.2.0: davayı yürüten oyuncu asi lordlara da seslenir
function armyLords(slot) { const a = PL(slot).army; return a ? a.l.map(id => lordById(id)).filter(L => L && !L.dead) : []; }
const armyPow = slot => fieldLords(slot).reduce((t, L) => t + (L.power || 0), 0);
const inAnyArmy = id => [0, 1].some(sl => PL(sl).army && PL(sl).army.l.includes(id));
function callCost(slot, L) { if (L.k === RB) return 0; /* 2.2.0: asi lord nüfuz istemez */ const p = worldState.parties[slot]; return Math.round((4 + (L.power || 0) / 50 + Math.hypot(L.x - p.x, L.z - p.z) / 60) * (pk(slot, 'sefer') ? 0.6 : 1)); }
function callableLords(slot) {
  const k = armyK(slot), p = worldState.parties[slot], asi = rbCmd(slot);
  if (k < 0 && !asi) return [];
  return worldState.lords.filter(L => !L.dead && !L.pr && (k >= 0 && L.k === k || asi && L.k === RB) && !L.cu && !isNemesis(L) && !inAnyArmy(L.id) && !L.sfr && L.st !== 'siege' && L.st !== 'raid' && Math.hypot(L.x - p.x, L.z - p.z) < (L.k === RB ? 1000 : 630))
    .sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
}
const COH_COST = 10, COH_GAIN = 25;
const armyNote = (slot, m) => { if (slot === mySlot()) showToast(m); else ev(['k', m]); };
function disbandArmy(slot, why) {
  const ps = PL(slot), a = ps.army; if (!a) return;
  for (const id of a.l) { const L = lordById(id); if (L && L.army === slot + 1) { L.army = 0; L.st = 'idle'; L.think = 2; } }
  ps.army = null;
  if (why) wnews(`🚩 ${names[slot]}: ordu dağıldı (${why}).`, 1);
}
function armyAction(slot, a, id) {
  const ps = PL(slot);
  if (gameState !== 'world' || !armyOk(slot) || ps.captive > 0) return;
  if (a === 'call') {
    const L = callableLords(slot).find(x => x.id === id); if (!L) return;
    const c = callCost(slot, L);
    if (ps.inf < c) return armyNote(slot, `🔷 Nüfuz yetmiyor (${c} gerekir).`);
    ps.inf -= c;
    ps.army = ps.army || { l: [], coh: 100 };
    ps.army.l.push(L.id);
    if (L.st === 'siege' || L.st === 'raid') { const S = SETTLEMENTS.find(x => x.id === L.tgt); if (S && S.bs === L.id) S.bs = 0; }
    L.army = slot + 1; L.st = 'army'; L.inS = 0;
    wnews(`🚩 ${L.n}, ${names[slot]} ordusuna katılmak için yola çıktı.`, 1);
  } else if (a === 'coh') {
    if (!ps.army || ps.army.coh >= 100) return;
    if (ps.inf < COH_COST) return armyNote(slot, `🔷 Nüfuz yetmiyor (${COH_COST} gerekir).`);
    ps.inf -= COH_COST; ps.army.coh = Math.min(100, ps.army.coh + COH_GAIN);
  } else if (a === 'kick') {
    if (!ps.army) return;
    const L = lordById(id); if (L && L.army === slot + 1) { L.army = 0; L.st = 'idle'; }
    ps.army.l = ps.army.l.filter(x => x !== id);
    if (!ps.army.l.length) ps.army = null;
  } else if (a === 'end') disbandArmy(slot, 'komutan dağıttı');
}
function sendArmy(a, id = 0) { if (mode === 'client') send({ t: 'army', a, id }); else armyAction(0, a, id); setTimeout(renderArmy, 150); }

// ---------- 0.8: GANİMET TEÇHİZATI ----------
const ITEMS = {
  w1: { s: 'w', n: 'Demir Kılıç', v: 0.08, p: 120 }, w2: { s: 'w', n: 'Çelik Kılıç', v: 0.16, p: 260 }, w3: { s: 'w', n: 'Usta İşi Kılıç', v: 0.26, p: 480 },
  a1: { s: 'a', n: 'Gambeson', ar: 2, hp: 10, p: 100 }, a2: { s: 'a', n: 'Zincir Zırh', ar: 5, hp: 20, p: 240 }, a3: { s: 'a', n: 'Pul Zırh', ar: 9, hp: 30, p: 450 },
  h1: { s: 'h', n: 'Bozkır Atı', sp: 0.05, ch: 0.05, p: 110 }, h2: { s: 'h', n: 'Savaş Atı', sp: 0.09, ch: 0.1, p: 260 }, h3: { s: 'h', n: 'Asil Küheylan', sp: 0.14, ch: 0.18, p: 480 },
  k1: { s: 'k', n: 'Tahta Kalkan', bl: 0.05, p: 70 }, k2: { s: 'k', n: 'Demir Çemberli Kalkan', bl: 0.15, p: 190 }, k3: { s: 'k', n: 'Armalı Kalkan', bl: 0.28, p: 420 }, // 1.76.0
  b0: { s: 'b', n: 'Av Yayı', v: 0, p: 60 },
  b1: { s: 'b', n: 'Kompozit Yay', v: 0.1, p: 140 }, b2: { s: 'b', n: 'Uzun Yay', v: 0.2, p: 280 }, b3: { s: 'b', n: 'Hanedan Yayı', v: 0.3, p: 500 },
  b4: { s: 'b', n: 'Ağır Arbalet', v: 0.48, xb: 1, hxb: 1, p: 620 } // 1.36.9: germe yok, tek basışta atar; 1,9 sn kurulur; zırh ve kalkan deler
};
const XB_RELOAD = 1.9;
const isXbK = k => k === 'rng3' || k === 'hxb';
const plXb = u => u.player >= 0 && !!eqv(u.player, 'b', 'hxb'); // oyuncu ağır arbalet kuşanmış mı
const SLOT_NAMES = { w: '⚔️ Silah', k: '🛡️ Kalkan', a: '🥋 Zırh', h: '🐎 At', b: '🏹 Yay' };
const EQ_SLOTS = ['w', 'k', 'a', 'h', 'b'];
const EQ_BASE = { w: 'Basit Kılıç', a: 'Düz kıyafet', h: 'Standart at' }; // 1.76.0: yuva boşken kullanılan; kalkan ve yay boşsa yoktur
// 1.76.0: komutanın görünüşü kuşandığına göre: silah, kalkan, zırh, yay ve seçili silah türü
const plLook = slot => { try { const e = PL(slot).eq || {}; return { w: e.w || '', k: e.k || '', a: e.a || '', b: e.b || '', wk: wselOf(slot) }; } catch (x) { return { w: '', k: '', a: '', b: '', wk: 'w1' }; } };
const lookSig = slot => { const L = plLook(slot); return [L.w, L.k, L.a, L.b, L.wk].join('.'); };
const HORSE_EQ = { h1: [2, 165], h2: [4, 190], h3: [5, 215] }; // atın görünüşü (4+ zırhlı) ve canı; eşyasız: zırhsız at
// 1.76.0'dan eski kayıt: kalkanı ve yayı zaten vardı, öyle kalır
function eqMigrate(x) {
  if (!x.eq || x.eq.k === undefined) x.eq = { w: '', a: '', h: '', ...(x.eq || {}), k: 'k1', b: (x.eq || {}).b || 'b0' };
  if (!x.own) x.own = { w2: 1, sp: 1 };
  return x;
}
const itemDesc = it => it.s === 'w' ? `Yakın dövüş hasarı +%${Math.round(it.v * 100)}`
  : it.s === 'k' ? `Okları ve vuruşları tutar · blokta dayanıklılık kaybı −%${Math.round(it.bl * 100)}`
  : it.s === 'b' && !it.v ? 'Basit yay: ek hasarı yok'
  : it.s === 'a' ? `Zırh +${it.ar}, can +${it.hp}`
  : it.s === 'h' ? `At hızı +%${Math.round(it.sp * 100)}, çarpma +%${Math.round(it.ch * 100)}`
  : `Ok hasarı +%${Math.round(it.v * 100)}` + (it.hxb ? ` · zırh ve kalkan deler · kurma ${XB_RELOAD} sn` : '');
const eqv = (slot, s, f) => eqvId(slot, ((PL(slot) || {}).eq || {})[s], f);
const eqvId = (slot, id, f) => { // 1.36.10: demirci geliştirmesi (+1..+3) eşyanın değerine eklenir
  const ps = PL(slot) || {}, it = ITEMS[id]; if (!it) return 0;
  const b = it[f] || 0, lv = (ps.upg || {})[id] || 0;
  return !lv || it[f] === undefined || f === 'xb' || f === 'hxb' || f === 'p' ? b : f === 'ar' ? b + lv : f === 'hp' ? b + 5 * lv : +(b + 0.04 * lv).toFixed(3);
};
function rollLoot(kind, pow) {
  if (kind === 'field') { // 1.58.0: çeteden bazen düşük seviyeli silah ya da zırh
    if (Math.random() > 0.4) return ''; // 1.76.0: kalkan ve yay da çıkar
    const t2 = pow >= 300 && Math.random() < 0.2, s = 'wakb'[Math.floor(Math.random() * 4)];
    return s + (t2 ? 2 : s === 'b' && Math.random() < 0.6 ? 0 : 1);
  }
  const ch = kind === 'siege' ? 1 : (kind === 'lord' ? 0.75 : Math.min(0.7, 0.3 + pow / 800));
  if (Math.random() > ch) return '';
  const r = Math.random();
  const tier = pow < 220 ? 1 : (pow < 450 ? (r < 0.6 ? 1 : 2) : (r < 0.55 ? 2 : 3));
  const id = 'wahbk'[Math.floor(Math.random() * 5)] + tier;
  return id === 'b3' && Math.random() < 0.35 ? 'b4' : id; // 1.36.9: en iyi ganimetlerde ağır arbalet
}
function giveItem(slot, id) {
  const ps = PL(slot); ps.inv = ps.inv || [];
  if (!ITEMS[id]) return false;
  if (!invRoom(slot)) { ps.gold += Math.round(ITEMS[id].p / 2 * sellMul(slot)); return false; }
  ps.inv.push(id);
  return true;
}
const xpNeed = lvl => 60 + lvl * 40;
const PL = slot => worldState.pl[slot] || worldState.pl[0];
const mySlot = () => mode === 'client' ? 1 : 0;
// 1.44: co-op'ta iki birlik en çok 20 birim arayla 'birlikte' sayılır (savaşa, kuşatmaya ve karşılaşmaya ikisi de girer)
const CO_NEAR = 20;
const coDist = () => { const P = worldState.parties; return Math.hypot(P[0].x - P[1].x, P[0].z - P[1].z); };
const moraleOf = slot => PL(slot).morale;
const moraleDmg = m => m >= 75 ? 1.15 : (m < 30 ? 0.8 : 1.0);
const moraleSpdOf = m => m >= 75 ? 1.12 : (m < 30 ? 0.85 : 1.0);
const priceMul = slot => 1 - 0.03 * PL(slot).tr.tic - cmpB(slot, 'tuccar'); // 1.48.0: tüccar yoldaş
const priceOf = (slot, base) => Math.max(1, Math.round(base * priceMul(slot)));
const partyCap = slot => 30 + 2 * PL(slot).tr.lid + 5 * clanTier() + (pk(slot, 'sofra') ? 8 : 0); // 1.8: her klan kademesi +5
const escapeChance = slot => Math.min(0.95, 0.35 + 0.06 * PL(slot).tr.tak);
const wnews = (text, imp = 0) => ev(['wk', text, imp]);
function gainCmdXp(slot, amt) {
  const ps = PL(slot); amt = Math.round(amt); if (amt <= 0) return 0;
  ps.xp += amt;
  while (ps.xp >= xpNeed(ps.lvl)) {
    ps.xp -= xpNeed(ps.lvl); ps.lvl++; ps.pts++;
    ev(['k', `🎖️ ${names[slot]} seviye atladı! (Sv ${ps.lvl}) Özellik puanı kazandı.`]);
  }
  return amt;
}

let worldState = {
  pl: [newPlayerState(), newPlayerState()],
  foodTick: 0,
  parties: [
    { slot: 0, x: -51, z: 69, tx: -51, tz: 69, yaw: 0, roster: createEmptyRoster(), cap: 30, txp: {} },
    { slot: 1, x: -42, z: 75, tx: -42, tz: 75, yaw: 0, roster: createEmptyRoster(), cap: 30, txp: {} }
  ],
  bandits: [],
  activeEncounter: null,
  allyReinforced: false,
  quest: { step: 0, cnt: 0, tones: {}, bard: {}, dl: null },
  won: 0,
  lost: 0,
  lords: [], war: initWarMatrix(), kw: kArr(), warT: 0, garT: 0, caravans: [], hideouts: []
};
// 1.37: 6 x 6 savaş tablosu — başlangıçta Kayra↔Safarid, Safarid↔Arion, Severia↔Arion ve Valen↔Kayra savaşta
function initWarMatrix() {
  const w = Array.from({ length: K_MAX + 2 }, () => kArr());
  for (const [a, b] of [[1, 2], [4, 5]]) w[a][b] = w[b][a] = 1;
  return w;
}
// 1.37: eski kayıtlarda (3 krallık) eksik dizileri güvenli varsayılanlarla tamamla
function padKingdomArrays(W) {
  const fit = (a, v) => { a = Array.isArray(a) ? a.slice(0, K_MAX + 2) : []; while (a.length < K_MAX + 2) a.push(v); return a; };
  const fresh = initWarMatrix();
  const w = Array.isArray(W.war) ? W.war : [];
  W.war = fresh.map((row, a) => row.map((v, b) => (w[a] && w[a][b] !== undefined) ? (w[a][b] ? 1 : 0) : v));
  W.kw = fit(W.kw, 0); W.wars = fit(W.wars, 0); W.truce = fit(W.truce, 0); W.dipCd = fit(W.dipCd, 0); W.offer = fit(W.offer, 0); W.trust = fit(W.trust, 50); W.pact = fit(W.pact, 0); W.ally = fit(W.ally, 0); if (Array.isArray(W.ktr)) W.ktr = fit(W.ktr, 0);
}
const hasPact = k => ((worldState.pact || [])[k] || 0) > (worldState.day || 0);
const hasAlly = k => !!(worldState.ally && worldState.ally[k]);
// 1.38.7: YZ krallıklarının Sancak'a güveni (0..100, başlangıç 50)
function addTrust(k, d) {
  const W = worldState;
  W.trust = W.trust || kArr(50);
  W.trust[k] = clamp((W.trust[k] ?? 50) + d, 0, 100);
  if (W.ally && W.ally[k] && W.trust[k] < 40) {
    W.ally[k] = 0;
    wnews(`💔 ${KINGDOMS[k].n} ile ittifak güven 40'ın altına düştüğü için sona erdi.`, 1);
  }
}
// Sancak savaş başlatınca: ateşkes bozulduysa o krallıkta −20 ve diğerlerinde −5, yoksa yalnız o krallıkta −10
const pactWarn = k => hasAlly(k)
  ? `${KINGDOMS[k].n} ile ittifakın bozulacak (güven −60, diğer krallıklarda −15) ve savaş başlayacak. Emin misin?`
  : `${KINGDOMS[k].n} ile saldırmazlık paktın bozulacak (güven −40, diğer krallıklarda −10) ve savaş başlayacak. Emin misin?`;
function warTrust(k, broke) {
  if (hasAlly(k)) {
    worldState.ally[k] = 0;
    if (worldState.pact) worldState.pact[k] = 0;
    addTrust(k, -60);
    for (const o of AI_KS) if (o !== k) addTrust(o, -15);
    return;
  }
  if (hasPact(k)) {
    worldState.pact[k] = 0;
    addTrust(k, -40);
    for (const o of AI_KS) if (o !== k) addTrust(o, -10);
    return;
  }
  addTrust(k, broke ? -20 : -10);
  if (broke) for (const o of AI_KS) if (o !== k) addTrust(o, -5);
}

function callAllyLords(x, z, slot = 0, excludeK = 0) {
  const W = worldState;
  if ((!W.realm || !W.ally) && !rbAl()) return [];
  const cand = W.lords.filter(L => !L.dead && L.k > 0 && L.k !== excludeK && (rbAl(L.k) || W.realm && hasAlly(L.k)) && !L.army && !L.sfr && L.st !== 'siege' && L.st !== 'raid' && Math.hypot(L.x - x, L.z - z) <= 300)
    .sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
  const joined = [], declined = [];
  for (const L of cand) {
    if (joined.length >= 2) break;
    let prob = L.k === RB ? 0.8 : 0.5; // 2.2.0: asi lord davasının komutanını yalnız bırakmaz
    if (((W.trust || [])[L.k] ?? 50) > 85) prob += 0.2;
    if (lrel(slot, L.id) > 20) prob += 0.15;
    const p = KINGS[L.k] && KINGS[L.k].p;
    if (p === 'savasci') prob += 0.15;
    else if (p === 'temkinli') prob -= 0.2;
    if (Math.random() < prob) joined.push(L);
    else declined.push(L);
  }
  if (joined.length) wnews(`🤝 Müttefik desteği: ${joined.map(L => `${L.n} (⚡${L.power})`).join(', ')} yardıma geldi!`, 1);
  if (declined.length) wnews(`✉️ ${declined.map(L => L.n).join(', ')} çağrına rağmen yardıma gelmedi.`, 1);
  return joined;
}

// 1.36.7: çete kampı nehre/suya, yerleşke surlarına ya da harita kenarına düşmez; en yakın geçerli kara noktası seçilir
function banditCampOk(x, z) {
  const lim = WORLD_HALF - 30;
  if (Math.abs(x) > lim || Math.abs(z) > lim || wet(x, z, 4)) return false;
  for (const s of SETTLEMENTS) if (Math.hypot(s.x - x, s.z - z) < (s.type === 'village' ? 22 : 34)) return false;
  return true;
}
function banditCamp(x, z) {
  if (banditCampOk(x, z)) return [x, z];
  for (let r = 4; r < 120; r += 4) for (let a = 0; a < 16; a++) {
    const px = x + Math.cos(a * TAU / 16 + r * 0.1) * r, pz = z + Math.sin(a * TAU / 16 + r * 0.1) * r;
    if (banditCampOk(px, pz)) return [px, pz];
  }
  return dryPt(x, z);
}
function spawnBanditGroup(id, ox, oz, tplIdx) {
  const tpl = BANDIT_TEMPLATES[tplIdx % BANDIT_TEMPLATES.length];
  const roster = createEmptyRoster();
  for (const [k, v] of Object.entries(tpl.roster)) roster[k] = v;
  [ox, oz] = banditCamp(ox, oz);
  // Pusu noktası: kampa yakın, yol kenarında, mümkünse ormanlık bir yer
  let ax = ox, az = oz;
  if (tpl.amb) {
    let bs = -1e9;
    for (let i = 0; i < 48; i++) {
      const a = i * 2.4, r = 6 + (i % 8) * 6;
      const x = ox + Math.cos(a) * r, z = oz + Math.sin(a) * r, dr = distRoad(x, z);
      const sc = (dr > 4 && dr < 10 ? 10 : -dr) + forestN(x, z) * 4 - (wet(x, z, 4) ? 100 : 0);
      if (sc > bs) { bs = sc; ax = x; az = z; }
    }
  }
  return {
    id,
    name: tpl.name,
    tplIdx, hunt: tpl.hunt ? 1 : 0,
    x: ox, z: oz, ox, oz, ax, az,
    roster,
    power: calcRosterPower(roster, 70),
    aiState: 'PATROL', // PATROL | CHASE | FLEE | RAID | HOME | AMBUSH
    ang: Math.random() * TAU,
    dead: 0,
    respawn: 0,
    fear: 0, hid: 0, heal: 0, raidCd: 60 + Math.random() * 90, tgt: -1
  };
}

// ---------- 0.8: KRALLIKLAR VE HARİTADA DOLAŞAN LORD ORDULARI ----------
// 1.37: 5 krallık × 6 lord; 1.91.0: krallık başına 5 lord daha (31 ve sonrası) = 55 lord
const LORD_NEW = 31;
const LORD_DEFS = [
  // 1: Kayra Beyliği
  { id: 1, k: 1, n: 'Batur Bey' }, { id: 2, k: 1, n: 'Mengü Bey' }, { id: 3, k: 1, n: 'Konur Bey' },
  { id: 10, k: 1, n: 'Alpagut Bey' }, { id: 11, k: 1, n: 'Togan Bey' }, { id: 12, k: 1, n: 'Sungur Bey' },
  { id: 31, k: 1, n: 'Kılıç Bey' }, { id: 32, k: 1, n: 'Boran Bey' }, { id: 33, k: 1, n: 'Yamtar Bey' },
  { id: 34, k: 1, n: 'Çağrı Bey' }, { id: 35, k: 1, n: 'Tolun Bey' },
  // 2: Safarid Sultanlığı
  { id: 4, k: 2, n: 'Emir Sungur' }, { id: 5, k: 2, n: 'Emir Aybek' }, { id: 6, k: 2, n: 'Emir Kutuz' },
  { id: 13, k: 2, n: 'Emir Taybars' }, { id: 14, k: 2, n: 'Emir Kalavun' }, { id: 15, k: 2, n: 'Emir Baybars' },
  { id: 36, k: 2, n: 'Emir Salih' }, { id: 37, k: 2, n: 'Emir Zengi' }, { id: 38, k: 2, n: 'Emir Şirkuh' },
  { id: 39, k: 2, n: 'Emir Nasır' }, { id: 40, k: 2, n: 'Emir Davud' },
  // 3: Arion Krallığı
  { id: 7, k: 3, n: 'Dük Niketas' }, { id: 8, k: 3, n: 'Dük Laskaris' }, { id: 9, k: 3, n: 'Dük Palas' },
  { id: 16, k: 3, n: 'Dük Leon' }, { id: 17, k: 3, n: 'Dük Theodor' }, { id: 18, k: 3, n: 'Dük Andras' },
  { id: 41, k: 3, n: 'Dük Fokas' }, { id: 42, k: 3, n: 'Dük Varda' }, { id: 43, k: 3, n: 'Dük Komnen' },
  { id: 44, k: 3, n: 'Dük Kantakuz' }, { id: 45, k: 3, n: 'Dük Mihail' },
  // 4: Severia Knezliği
  { id: 19, k: 4, n: 'Boyar Oleg' }, { id: 20, k: 4, n: 'Boyar Vseslav' }, { id: 21, k: 4, n: 'Boyar Radomir' },
  { id: 22, k: 4, n: 'Boyar Igor' }, { id: 23, k: 4, n: 'Boyar Bogdan' }, { id: 24, k: 4, n: 'Boyar Todar' },
  { id: 46, k: 4, n: 'Boyar Svyat' }, { id: 47, k: 4, n: 'Boyar Miloş' }, { id: 48, k: 4, n: 'Boyar Drago' },
  { id: 49, k: 4, n: 'Boyar Stanko' }, { id: 50, k: 4, n: 'Boyar Volk' },
  // 5: Valen Krallığı
  { id: 25, k: 5, n: 'Kont Alaric' }, { id: 26, k: 5, n: 'Kont Godfrey' }, { id: 27, k: 5, n: 'Kont Ulrich' },
  { id: 28, k: 5, n: 'Kont Gerhard' }, { id: 29, k: 5, n: 'Kont Konrad' }, { id: 30, k: 5, n: 'Kont Bertrah' },
  { id: 51, k: 5, n: 'Kont Dietrich' }, { id: 52, k: 5, n: 'Kont Sigmund' }, { id: 53, k: 5, n: 'Kont Rolf' },
  { id: 54, k: 5, n: 'Kont Eberhard' }, { id: 55, k: 5, n: 'Kont Walter' }
];
const KARA_BEY = 9; // 1.24: hikayenin kötüsü artık Arion'un dükü Dük Palas
// 1.0: oyuncuların atadığı vasal lordların tanımı kayıttan gelir
const lordDef = L => { const d = LORD_DEFS.find(d => d.id === L.id); return d ? { ...d, k: L.k ?? d.k } : { id: L.id, k: L.k, n: L.n }; }; // 1.49.0: krallık değiştiren lord yeni krallığında doğar
const LORD_MAX = 36;
// [piyade, okçu] oranı; kalanı atlı (Kayra atlı okçu, Safarid ağır atlı, Arion piyade, Severia ağır piyade + step atlısı, Valen lejyoner + ağır arbaletçi + şövalye)
const LORD_MIX = { 1: [0.3, 0.35], 2: [0.4, 0.25], 3: [0.55, 0.25], 4: [0.44, 0.22], 5: [0.48, 0.3] };
const BRANCH_MAX = { inf: 5, rng: 3, cav: 5 };
const SPEAR_SHARE = { 1: 0.3, 2: 0.35, 3: 0.55, 4: 0.35, 5: 0.5 }; // 1.1: 3. seviye ve üstü piyadenin mızrakçı payı
function lordTroop(k) {
  k = kul(k); const m = LORD_MIX[k] || LORD_MIX[1], r = Math.random();
  const br = r < m[0] ? 'inf' : (r < m[0] + m[1] ? 'rng' : 'cav');
  const tier = Math.min(BRANCH_MAX[br], 2 + Math.floor(Math.random() * 2.4));
  if (br === 'inf' && tier >= 3 && Math.random() < (SPEAR_SHARE[k] || 0.35)) return 'spr' + tier;
  if (br === 'rng' && tier === 3 && Math.random() < (k === 5 ? 0.65 : 0.45)) return 'hxb'; // 1.36.9: ağır arbaletçi (1.37: Valen'de %65)
  return br + tier;
}
function makeLordRoster(k, n) { const r = createEmptyRoster(); for (let i = 0; i < n; i++) r[lordTroop(k)]++; return r; }
const kingdomSeats = k => SETTLEMENTS.filter(s => s.type !== 'village' && s.owner === k);
function nearestSeat(k, x, z) {
  let best = null, bd = 1e9;
  for (const s of kingdomSeats(k)) { const d = Math.hypot(s.x - x, s.z - z); if (d < bd) { bd = d; best = s; } }
  return best;
}
function spawnLord(def, n = 16) {
  const seats = kingdomSeats(def.k);
  const home = seats.length ? seats[(def.id * 7) % seats.length] : null;
  const roster = makeLordRoster(def.k, n);
  return {
    id: def.id, k: def.k, n: def.n, x: home ? home.x + 6 : 0, z: home ? home.z + 6 : 0, home: home ? home.id : -1,
    roster, power: calcRosterPower(roster, 75), st: 'idle', tgt: -1, tgtL: 0, t: 0, think: Math.random() * 2, rt: 6,
    dead: home ? 0 : 1, respawn: home ? 0 : 60, ang: 0
  };
}
const rosterTotal = r => { let n = 0; for (const k in r) n += r[k] || 0; return n; };
const garPow = s => Math.round((pkYer(s, 'kalebeyi') ? 1.2 : 1) * calcRosterPower(s.gar || {}, 70) * (1 + beyFx(beyOf(s)).def) * (1 + 0.1 * yapiLv(s, 'sur'))); // 1.96.0: sağlam sur · 1.81.0: mühendis bey surları sağlamlaştırır
function gdefOf(s) {
  if (s.owner === 0) return s.type === 'city' ? { inf3: 8, rng2: 6, cav2: 3 } : { inf2: 6, rng2: 4, inf3: 2 };
  return s.garrison || { inf2: 8, rng2: 4 };
}
function shrinkRoster(r, frac) {
  let lose = Math.round(rosterTotal(r) * clamp(frac, 0, 1));
  const keys = Object.keys(r).filter(k => r[k] > 0);
  while (lose > 0 && keys.length) {
    const i = Math.floor(Math.random() * keys.length), k = keys[i];
    r[k]--; lose--;
    if (r[k] <= 0) keys.splice(i, 1);
  }
  return r;
}
function capRoster(r, max) {
  const n = rosterTotal(r);
  if (n <= max) return { ...r };
  const out = {};
  for (const k in r) out[k] = Math.floor((r[k] || 0) * max / n);
  return out;
}
// Haritada otomatik savaş: güçlerin 1.5. kuvvetine göre olasılık; kazanan da kayıp verir
function autoResolve(powA, powB) {
  const a = Math.pow(Math.max(1, powA), 1.5), b = Math.pow(Math.max(1, powB), 1.5);
  const aWins = Math.random() < a / (a + b);
  const ratio = aWins ? powB / Math.max(1, powA) : powA / Math.max(1, powB);
  return { aWins, winLoss: clamp(ratio * 0.45, 0.05, 0.7), loseLoss: 0.6 + Math.random() * 0.4 };
}
// 1.0: Sancak (0) da bir krallık: krallıklarla savaşı kw ile tutulur
const atWar = (a, b) => a !== b && (a === 0 ? b > 0 && !!worldState.kw[b]
  : b === 0 ? a > 0 && !!worldState.kw[a]
  : a > 0 && b > 0 && !!(worldState.war[a] && worldState.war[a][b]));
// Krallık k, oyuncu slot'una düşman mı? (oyuncular ona saldırdıysa ya da oyuncu düşmanının paralı askeriyse)
function hostileToPlayer(k, slot) {
  if (!k) return false;
  if (worldState.kw[k]) return true;
  const m = PL(slot).sworn || PL(slot).merc; // 0.9: vasal, hükümdarının düşmanlarına düşmandır
  return !!(m && m !== k && atWar(m, k));
}
// Lord k, yerleşke s'ye saldırabilir mi? (oyuncuların yerlerine ancak oyuncular ona saldırdıysa)
const lordCanAttack = (k, s) => s.owner !== k && (s.owner === 0 ? !!worldState.kw[k] : atWar(k, s.owner));
// Oyuncu, krallık k'nin kalesini kuşatabilir mi? (sözleşmeliyse yalnızca işvereninin düşmanlarını)
function playerCanSiege(slot, k) {
  if (!k || rbAl(k)) return false; // 2.2.0: asilerin yerleri dosttur
  const m = PL(slot).sworn || PL(slot).merc;
  return !m || (m !== k && atWar(m, k));
}
// 1.38: her köy kendi parentId kale/şehrinin sahibini alır (krallıklar arası köy sayısı bozulmaz)
function linkVillages() {
  for (const v of SETTLEMENTS) {
    if (v.type !== 'village') continue;
    const par = vilSeat(v);
    if (v.ced) { if (par && par.owner === v.ced.p && kingdomSeats(v.ced.k).length) { v.owner = v.ced.k; continue; } v.ced = 0; } // 1.94.0: barışta verilen köy, bağlı olduğu kale el değiştirene dek yeni sahibinde kalır
    if (par && v.owner !== par.owner) { v.owner = par.owner; if (v.bey !== undefined) v.bey = -1; } // 1.91.0: yeni kral köyün lordunu yeniden seçer
  }
}
// 1.35: köyün bağlı olduğu kale ya da şehir (1.38: parentId; yoksa en yakın yerleşke)
function vilSeat(v) {
  if (v._seat === undefined) {
    let best = v.parentId !== undefined ? SETTLEMENTS.find(s => s.id === v.parentId) : null, bd = 1e9;
    if (!best) for (const s of SETTLEMENTS) if (s.type !== 'village') { const d = Math.hypot(s.x - v.x, s.z - v.z); if (d < bd) { bd = d; best = s; } }
    v._seat = best;
  }
  return v._seat;
}
function setOwner(s, owner) {
  const prev = s.owner; gunKayip(s, prev, owner, s.fief); // 2.3.0
  const wv = s.type === 'city' ? 30 : s.type === 'castle' ? 20 : 4;
  if (owner === 0 && prev > 0) warNote(prev, 'tk', wv);
  if (prev === 0 && owner > 0) warNote(owner, 'ls', wv);
  s.owner = owner; s.ced = 0;
  if (prev > 0 && owner !== prev) warWear(prev, owner, s.type === 'city' ? 22 : 15); // 1.94.0: savaş yorgunluğu
  if (owner > 0 && prev > 0) warWear(owner, prev, -6);
  if (worldState.cb) delete worldState.cb[s.id];
  s.gar = {}; s.gtx = {}; s.bey = -1; // 1.81.0: ele geçirilen yer boş gelir; garnizonu alan kurar
  s.bs = 0; s.bld = null; // 1.45: el değiştiren yerde kuşatma biter
  if (s.fief) { wnews(`🏚️ ${names[s.fief - 1]}: tımarın ${s.name} düştü!`, 1); s.fief = 0; }
  for (const b of bizsAt(s.id)) if (owner > 0 && hostileToPlayer(owner, b.own)) {
    const bt = BIZ_TYPES[b.ty];
    worldState.biz = bizList().filter(x => x !== b);
    wnews(`🏭 ${s.name} düşman eline geçti: ${names[b.own]} işletmesi (${bt ? bt.n : 'işletme'}) kapandı.`, 1);
  }
  linkVillages();
  updateCastleColors();
  checkDefeat();
  return prev;
}
// 1.34: savaş takibi — her düşman krallık için hedef, başlangıç ve olaylar (kazanılan/kaybedilen savaş, alınan/kaybedilen yer, yağma)
const WAR_GOALS = {
  land: ['🏰 Toprak', 'Bir kale ya da şehrini almak. Hedef alınınca barışta onlardan haraç da istenebilir.'],
  gold: ['💰 Haraç', 'Onları yenip haraca bağlamak. Kazandıkça ödeyecekleri haraç büyür.'],
  brk: ['⚔️ Gücünü kır', 'Ordularını sahada dağıtmak. Kazanılan her meydan savaşı iki kat sayılır.'],
  def: ['🛡️ Savunma', 'Onlar saldırdı: topraklarını korumak.']
};
function warRec(k) {
  const W = worldState; W.wars = W.wars || kArr();
  if (!(k >= 1 && k <= RB)) return null;
  if (!W.kw[k]) { W.wars[k] = 0; return null; }
  if (!W.wars[k]) W.wars[k] = { g: 'brk', tg: 0, d0: W.day || 0, t: 0, won: 0, lost: 0, tk: 0, ls: 0, rr: 0 };
  return W.wars[k];
}
function warNote(k, f, n = 1) { const w = warRec(k); if (w) w[f] += n; }
// Savaş durumu: -100 (yeniliyoruz) .. +100 (kazanıyoruz)
function warScore(k) {
  const w = warRec(k); if (!w) return 0;
  let v = w.won * (w.g === 'brk' ? 12 : 7) - w.lost * 7 + w.tk - w.ls - w.rr * 3;
  v += (w.y || 0) * 0.15; // 1.94.0: yorulan düşman geri adım atar
  if (w.g === 'land' && w.tg) { const t = SETTLEMENTS.find(x => x.id === w.tg); if (t && t.owner === 0) v += 25; }
  const r = realmPower() / Math.max(1, kingdomPower(k));
  v += clamp((r - 1) * 18, -25, 25);
  return Math.round(clamp(v, -100, 100));
}
const warAge = k => { const w = warRec(k); return w ? w.t : 0; };
// Barış şartları: savaşın gidişatına ve hedefe göre
function peaceTerms(k) {
  const sc = warScore(k), w = warRec(k), age = warAge(k), out = [];
  if (!w || tkOn(k)) return out; // 2.1.0: taht davasında barış yok
  const p = KINGS[k] && KINGS[k].p;
  const thr = (p === 'savasci' ? 15 : p === 'tuccar' ? -10 : 0) - ((w.y || 0) >= WORN ? 30 : (w.y || 0) >= TIRED ? 15 : 0); // 1.38.7: kişilik barış eşiklerini kaydırır
  const tg = w.g === 'land' && w.tg ? SETTLEMENTS.find(x => x.id === w.tg) : null;
  if (tg && tg.owner === k && sc >= 55 + thr) out.push({ id: 'cede', txt: `🏰 Zafer barışı: ${tg.name} bize bırakılır`, ok: true });
  const pay = Math.round((sc - 15) * (w.g === 'gold' ? 14 : 8) / 50) * 50;
  if (sc >= 30 + thr && pay > 0) out.push({ id: 'pay', txt: `💰 Zafer barışı: onlar ${pay}🪙 haraç öder`, ok: true, g: pay });
  const wOk = sc >= 10 + thr || (sc >= -10 + thr && age > 300);
  out.push({ id: 'white', txt: '🕊️ Beyaz barış: kimse bir şey vermez', ok: wOk, why: wOk ? '' : (sc >= -10 + thr ? 'Savaş daha yeni; biraz daha sürmeli.' : 'Savaşta gerideyiz; bunu kabul etmezler.') });
  if (sc < 10 + thr) {
    const cost = Math.max(100, Math.round((150 + Math.max(0, -sc) * 9) / 50) * 50);
    out.push({ id: 'trib', txt: `💰 Haraçla barış: biz ${cost}🪙 öderiz`, ok: true, g: -cost });
  }
  return out;
}
function killLord(L) { if (L.cu) return cuDown(L); /* 1.83.0 */ L.dead = 1; L.xp = L.bx = 0; L.respawn = 120; L.st = 'idle'; L.inS = 0; for (const s of SETTLEMENTS) if (s.bs === L.id) s.bs = 0; }

