// ---------- 1.81.0: LORD EKONOMİSİ — KESE, GELİR, ASKER TOPLAMA, GARNİZON TALİMİ ----------
// Garnizonlar hiçbir yerde kendiliğinden dolmaz: içinde yalnız bir lordun, kralın ya da oyuncunun bıraktığı asker olur.
// Lord orduyu oyuncu gibi kurar: köyden parayla acemi alır, maaş öder, talim ve savaşla terfi ettirir.
//   s.bey : yerin beyinin kimliği (-1, -2: yok, yer doğrudan krala ya da oyuncuya bağlı); 1.91.0: köyün de ayrı lordu olur (08b)
//   s.gtx : garnizonun tür başına talim deneyimi · L.g : lordun kesesi · L.xp / L.bx : talim ve savaş deneyimi
//   worldState.ktr : kralların hazinesi · L.k === -1 : bağımsız lord (12h)
KINGDOMS[-1] = { n: 'Bağımsız', c: '#c9b48a' };
const BEY_TAX = 0.2;                 // yerin gelirinden hükümdara giden pay (gerisi beyin)
const VOL_PRICE = { inf1: 20, rng1: 30, cav1: 45 };
const DRILL_XP = 1.5, DRILL_TIER = 3; // garnizonda günlük deneyim (asker başına); talimle en çok 3. seviye
const LORD_START_G = 220, LORD_GUARD = 5, LORD_RICH = 3000;
const GAR_TARGET = { city: 22, castle: 15 };
const TROOP_VAL = { inf: [0, 20, 45, 90, 165, 280], rng: [0, 30, 65, 135], cav: [0, 45, 95, 180, 310, 495] }; // alım + terfi bedeli toplamı
const troopVal = k => { const T = TROOP_TYPES[k]; return T ? (TROOP_VAL[T.branch][T.tier] || 0) : 0; };
const isSeat = s => !!s && s.type !== 'village';

function rosterWage(r) { let w = 0; for (const k in r) if (r[k] > 0 && TROOP_TYPES[k]) w += r[k] * WAGE[TROOP_TYPES[k].tier]; return w; }
const garWage = s => rosterWage(s.gar || {}) / 2; // garnizon yarım maaş alır
function lordEco(L) { if (L.g === undefined) L.g = LORD_START_G; L.xp = L.xp || 0; L.bx = L.bx || 0; return L; }

// ---- Yerin beyi ----
function beyOf(s) {
  if (!isSeat(s) || s.fief || !(s.bey >= 0)) return null;
  const L = worldState.lords.find(l => l.id === s.bey);
  return L && L.k === s.owner ? L : null;
}
const landsOf = L => SETTLEMENTS.filter(s => isSeat(s) && s.bey === L.id && s.owner === L.k && !s.fief);
// Yeni sefer ve eski kayıt: beyler lordların evlerinden kurulur
function initBeys() {
  for (const s of SETTLEMENTS) if (isSeat(s) && s.bey === undefined) {
    s.bey = -1;
    if (s.fief || (s.owner > 0 && kingSeat(s.owner) === s)) continue;
    const L = worldState.lords.find(l => l.k === s.owner && l.home === s.id && !SETTLEMENTS.some(o => o !== s && o.bey === l.id));
    if (L) s.bey = L.id;
  }
  syncKings(); // 2.1.0
  for (const L of worldState.lords) {
    lordEco(L);
    if (L.npc === undefined && L.k === 0 && L.id >= 100) { const i = NPC_DEFS.findIndex((d, q) => d[0] === L.n && cmpIsLord(q)); if (i >= 0) L.npc = i; } // eski kayıttaki yoldaş beyler
  }
  for (const v of SETTLEMENTS) if (!isSeat(v) && v.bey === undefined) { v.bey = -1; const B = v.owner === 0 && !v.fief && beyOf(vilSeat(v)); if (B) v.bey = B.id; } // eski kayıtta kendi beylerin köylerini korur
  for (const k of AI_KS) settleAll(k); // 1.91.0: kalan yerler ve köyler tek tek (08b)
}
// ---- Yoldaş beylerin meslek etkileri (yerleşik lordda etki yok) ----
const BEY_FX = {
  soylu: { inc: [0.1, 0.2, 0.3], rel: [5, 4, 3] },
  tuccar: { inc: [0.1, 0.15, 0.25], xp: [0.6, 0.7, 0.8] },
  hekim: { inc: [-0.2, -0.15, -0.1], rel: [4, 3, 2], heal: [0.2, 0.3, 0.4] },
  asker: { xp: [1.5, 1.75, 2], rel: [-4, -6, -8] },
  muhendis: { inc: [-0.2, -0.15, -0.1], def: [0.2, 0.3, 0.4] }
};
const FX0 = { inc: 0, rel: 0, xp: 1, heal: 0, def: 0 };
function beyFx(L) {
  if (L && L.cu) { const d = npcDef(L.npc); return { ...FX0, xp: 1 + cuFx(d, 'asker'), heal: cuFx(d, 'hekim') }; } // 1.83.0: yoldaş birliği
  const d = L && L.npc !== undefined ? npcDef(L.npc) : null, F = d && BEY_FX[d.pr]; if (!F) return FX0;
  const v = (k, z) => F[k] ? F[k][d.lv - 1] : z;
  return { inc: v('inc', 0), rel: v('rel', 0), xp: v('xp', 1), heal: v('heal', 0), def: v('def', 0) };
}
function beyFxTxt(d) { // [artı, eksi]
  const F = BEY_FX[d.pr], i = d.lv - 1, pc = v => '%' + Math.round(Math.abs(v) * 100); if (!F) return ['', ''];
  if (d.pr === 'soylu') return [`gelir +${pc(F.inc[i])}, halkla ilişki yavaşça artar`, ''];
  if (d.pr === 'tuccar') return [`gelir +${pc(F.inc[i])}`, `askerler ${pc(1 - F.xp[i])} yavaş yetişir`];
  if (d.pr === 'hekim') return [`halkla ilişki artar, kayıpların ${pc(F.heal[i])} kadarı kurtulur`, `gelir −${pc(F.inc[i])}`];
  if (d.pr === 'asker') return [`askerler ${pc(F.xp[i] - 1)} hızlı yetişir`, 'halkla ilişki yavaşça düşer'];
  return [`garnizon kuşatmada ${pc(F.def[i])} daha dayanıklı`, `gelir −${pc(F.inc[i])}`];
}
// ---- Gelir ----
const vilsOf = s => s._vils || (s._vils = SETTLEMENTS.filter(v => v.type === 'village' && vilSeat(v) === s));
// 1.91.0: her yerin geliri ayrıdır; köyünki kaleye değil köyün kendi lorduna (yoksa hükümdara) gider
const plcGross = s => s.raid > 0 && !isSeat(s) ? 0 : plcVal(s) * incMul(s) * (1 + beyFx(plcLord(s)).inc) * (s.owner === 0 ? taxMul() : 1);
// Oyuncunun günlük hesabı: beyi olmayan yerlerin geliri ve garnizon maaşı, beylerden gelen pay, tımarlar
function playerLedger(slot) {
  const o = { seat: 0, vil: 0, tax: 0, fief: 0, gar: 0, gn: 0 }, sh = mode === 'solo' ? (slot ? 0 : 1) : 0.5;
  for (const s of SETTLEMENTS) {
    if (s.fief === slot + 1) { if (!(s.type === 'village' && s.raid > 0)) o.fief += fiefInc(s); if (isSeat(s)) { o.gar += garWage(s); o.gn += rosterTotal(s.gar || {}); } continue; }
    if (s.owner !== 0) continue;
    if (plcLord(s)) { o.tax += plcGross(s) * BEY_TAX * sh; continue; }
    if (!isSeat(s)) { o.vil += plcGross(s) * sh; continue; }
    o.seat += plcGross(s) * sh; o.gar += garWage(s) * sh; o.gn += rosterTotal(s.gar || {});
  }
  if (pk(slot, 'multezim')) for (const k of ['seat', 'vil', 'tax', 'fief']) o[k] *= 1.1; // 1.98.0
  o.taz = worldState.realm ? tazCost(slot) : 0; // 1.99.0: topraksız lordların maaşı
  for (const k in o) o[k] = r2(o[k]);
  return o;
}
// ---- Terfi ----
const drillable = k => { const T = TROOP_TYPES[k]; return !!(T && T.next && TROOP_TYPES[T.next].tier <= DRILL_TIER); };
function promoTo(k, kd) {
  const T = TROOP_TYPES[k]; if (!T.alt) return T.next;
  return Math.random() < (k === 'rng2' ? 0.45 : SPEAR_SHARE[kul(kd)] || 0.35) ? T.alt : T.next;
}
// ---- Gönüllü toplama: köydeki gönüllülerin yarısı hep kalır ("Feodal hizmet" yasasında oyuncunun lordları hepsini alır) ----
const feudal = L => L.k === 0 && worldState.realm && law().rec === 2;
const spareVol = (s, L) => s.raid > 0 || s.bs || !s.pool ? 0 : s.pool.length - (feudal(L) ? 0 : Math.ceil(s.maxStock / 2));
const wantRec = L => partyCount(L) < lordCap(L) && (L.g || 0) >= 80;
function lordHire(L, s) {
  if (!wantRec(L) || spareVol(s, L) <= 0) return false;
  const i = Math.floor(Math.random() * s.pool.length), k = s.pool[i], c = Math.round((VOL_PRICE[k] || 20) * (feudal(L) ? 0.6 : 1));
  if (L.g < c) return false;
  s.pool.splice(i, 1); s.stock = s.pool.length; if (s.regenCd <= 0) s.regenCd = s.regenTime;
  L.g -= c; L.roster[k] = (L.roster[k] || 0) + 1; return true;
}
function recTarget(L) {
  let best = null, bd = 520;
  for (const s of SETTLEMENTS) {
    if (L.k < 0 ? hostileSeatFor(L, s) : s.owner !== L.k) continue;
    if (s.fief || spareVol(s, L) < 2 || worldState.lords.some(o => o !== L && o.st === 'rec' && o.tgt === s.id)) continue;
    const d = Math.hypot(s.x - L.x, s.z - L.z); if (d < bd) { bd = d; best = s; }
  }
  return best;
}
const hostileSeatFor = (L, s) => L.k < 0 && s.owner === L.ex;
// ---- Savaşta kazanç: ganimet ve deneyim ----
function lordSpoils(w, l, lostL, lostW) {
  lordEco(w); lordEco(l);
  const take = Math.round(l.g * 0.3); l.g -= take; w.g += take + 40 + Math.round((l.power || 0) * 0.25);
  w.bx += 12 * lostL + 4 * partyCount(w); l.bx += 12 * lostW;
}
const beyLoss = (L, frac) => frac * (1 - beyFx(L).heal); // hekim bey yaralıları kurtarır
// Fethedilen yere asker bırakma: ordunun üçte biri (en az 3, en çok 12), önce düşük seviyeliler
function leaveGar(L, s, n = clamp(Math.round(partyCount(L) / 3), 3, 12)) {
  s.gar = s.gar || {};
  for (const k of ALL_TROOP_KEYS.slice().sort((a, b) => TROOP_TYPES[a].tier - TROOP_TYPES[b].tier)) while (n > 0 && L.roster[k] > 0 && partyCount(L) > LORD_GUARD) { L.roster[k]--; s.gar[k] = (s.gar[k] || 0) + 1; n--; }
  L.power = calcRosterPower(L.roster, 75);
}
// 1.91.0: fethedilen yerin ve köylerinin sahibini kral sonraki günlerde seçer; alan lordun hakkı kayda geçer (08b)
function awardSeat(s, L) {
  if (L.k <= 0) return;
  (worldState.cb || (worldState.cb = {}))[s.id] = [L.id, worldState.day || 0]; L.mr = (L.mr || 0) + 8;
}
// ---- Gün sonu (ev sahibinde, 09'daki günlük döngüden) ----
const drop1 = r => { const k = ALL_TROOP_KEYS.filter(q => r[q] > 0).sort((a, b) => TROOP_TYPES[a].tier - TROOP_TYPES[b].tier)[0]; if (k) r[k]--; };
function drillGar(s, B) {
  const g = s.gar || (s.gar = {}), T = s.gtx || (s.gtx = {}), mul = beyFx(B).xp * (1 + 0.4 * yapiLv(s, 'talim')) * sbMul(s); // 1.96.0: talim alanı ve subaşı
  for (const k of Object.keys(T)) if (!g[k] || !drillable(k)) delete T[k];
  for (const k in g) if (g[k] > 0 && drillable(k)) T[k] = r2(Math.min(TROOP_TYPES[k].upgXp * g[k], (T[k] || 0) + g[k] * DRILL_XP * mul));
  const W = worldState, get = () => B ? B.g : W.ktr[s.owner], pay = c => { if (B) B.g -= c; else W.ktr[s.owner] -= c; };
  if (!B && (s.owner <= 0 || s.fief)) return; // oyuncunun kendi garnizonu: terfiyi garnizon ekranından kendisi verir
  for (let i = 0; i < 2; i++) {
    const k = Object.keys(T).find(q => T[q] >= TROOP_TYPES[q].upgXp && g[q] > 0 && get() > TROOP_TYPES[q].upgGold + 150); if (!k) break;
    const to = promoTo(k, s.owner); T[k] -= TROOP_TYPES[k].upgXp; pay(TROOP_TYPES[k].upgGold); g[k]--; g[to] = (g[to] || 0) + 1;
  }
}
function lordDay(L) {
  lordEco(L); const r = L.roster, fx = beyFx(L), home = SETTLEMENTS.find(s => s.id === L.home);
  L.g -= rosterWage(r);
  if (L.g < 0) { L.g = 0; if (partyCount(L) > LORD_GUARD) drop1(r); } // maaş çıkmadı: asker ayrılır
  // talim (evinde tam, yolda yarıdan az) ve terfi
  let n = 0; for (const k in r) if (r[k] > 0 && drillable(k)) n += r[k];
  L.xp = Math.min(600, L.xp + n * (L.inS ? DRILL_XP : 0.6) * fx.xp); L.bx = Math.min(1500, L.bx);
  for (let i = 0; i < 3; i++) {
    const k = ALL_TROOP_KEYS.filter(q => r[q] > 0 && drillable(q)).sort((a, b) => TROOP_TYPES[a].tier - TROOP_TYPES[b].tier)[0], T = k && TROOP_TYPES[k];
    if (!T || L.xp < T.upgXp || L.g < T.upgGold + 60) break;
    const to = promoTo(k, L.k); L.xp -= T.upgXp; L.g -= T.upgGold; r[k]--; r[to] = (r[to] || 0) + 1;
  }
  for (let i = 0; i < 3; i++) { // savaş deneyimi: her seviyeye açık
    const k = ALL_TROOP_KEYS.filter(q => r[q] > 0 && TROOP_TYPES[q].next && L.bx >= TROOP_TYPES[q].upgXp && L.g > TROOP_TYPES[q].upgGold + 120).sort((a, b) => TROOP_TYPES[b].tier - TROOP_TYPES[a].tier)[0]; if (!k) break;
    const T = TROOP_TYPES[k], to = promoTo(k, L.k); L.bx -= T.upgXp; L.g -= T.upgGold; r[k]--; r[to] = (r[to] || 0) + 1;
  }
  // evindeyken garnizonunu besler
  if (home && beyOf(home) === L && L.inS === home.id + 1 && partyCount(L) > 22 && !home.bs) {
    if (rosterTotal(home.gar || {}) < GAR_TARGET[home.type] * (L.g > 1500 ? 1.5 : 1)) leaveGar(L, home, 2);
  }
  if (L.k > 0 && L.g > LORD_RICH) { const x = (L.g - LORD_RICH) / 2; L.g -= x; worldState.ktr[L.k] += x; }
  L.g = Math.round(L.g * 10) / 10; L.power = calcRosterPower(r, 75);
}
// Kral hazinesi: beyi olmayan yerlerin garnizonunu parayla doldurur, darda kalan lorduna yardım eder
function crownDay(k) {
  const W = worldState;
  for (const s of kingdomSeats(k)) {
    if (s.fief || beyOf(s) || s.bs) continue;
    for (let i = 0; i < 2 && W.ktr[k] > 200 && rosterTotal(s.gar || {}) < GAR_TARGET[s.type] * (W.ktr[k] > 1500 ? 1.4 : 1); i++) {
      const q = [s, ...vilsOf(s)].find(v => v.owner === k && !v.fief && !(v.raid > 0) && (v.pool || []).length > Math.ceil(v.maxStock / 2)); if (!q) break;
      const t = q.pool.shift(); q.stock = q.pool.length; if (q.regenCd <= 0) q.regenCd = q.regenTime;
      W.ktr[k] -= VOL_PRICE[t] || 20; s.gar[t] = (s.gar[t] || 0) + 1;
    }
  }
  if (W.ktr[k] > 700) { const L = W.lords.filter(l => l.k === k && !l.pr && l.g < (W.ktr[k] > 2000 ? 900 : 200)).sort((a, b) => a.g - b.g)[0]; if (L) { W.ktr[k] -= 150; L.g += 150; } }
  W.ktr[k] = Math.min(6000, Math.round(W.ktr[k])); landDay(k);
}
function economyDay() {
  const W = worldState; if (!Array.isArray(W.ktr)) W.ktr = kArr(400);
  for (const L of W.lords) lordEco(L);
  for (const s of SETTLEMENTS) {
    const B = plcLord(s), g = plcGross(s);
    if (!isSeat(s)) { // 1.91.0: köy geliri (oyuncunun kendi köyleri aşağıda, tımar köyler fiefTick'te)
      if (B) { const kt = kingTax(s.owner); B.g += g * (1 - kt); if (s.owner > 0) W.ktr[s.owner] += g * kt; const fr = beyFx(B).rel; if (fr && W.day % Math.abs(fr) === 0) addSRel(s, Math.sign(fr)); }
      else if (s.owner > 0 && !s.fief) W.ktr[s.owner] += g;
      continue;
    }
    if (B) {
      const kt = kingTax(s.owner); B.g += g * (1 - kt) - garWage(s); if (s.owner > 0) W.ktr[s.owner] += g * kt;
      if (B.g < -40 && rosterTotal(s.gar) > 0) drop1(s.gar);
      const fr = beyFx(B).rel; if (fr && W.day % Math.abs(fr) === 0) addSRel(s, Math.sign(fr));
    } else if (s.owner > 0 && !s.fief) { W.ktr[s.owner] += g - garWage(s); if (W.ktr[s.owner] < 0) { W.ktr[s.owner] = 0; if (rosterTotal(s.gar) > 6) drop1(s.gar); } }
    drillGar(s, B);
  }
  for (const L of W.lords) if (!L.dead && !L.pr) (L.cu ? cuDay : lordDay)(L);
  for (const k of ksLive()) crownDay(k);
  yapiDay(); sbDay(); // 1.96.0
  for (const sl of [0, 1]) {
    const ps = PL(sl); if (mode === 'solo' && sl) continue;
    const o = ps.led = playerLedger(sl); // tımar geliri fiefTick'te, garnizon maaşı maaş hesabında ödenir
    ps.iacc = (ps.iacc || 0) + o.seat + o.vil + o.tax; ps.gold += Math.floor(ps.iacc); ps.iacc = r2(ps.iacc - Math.floor(ps.iacc));
  }
}
