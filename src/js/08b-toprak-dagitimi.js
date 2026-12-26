// ---------- 1.91.0: TOPRAK DAĞITIMI — ŞEHİR, KALE VE KÖYLER TEK TEK BAĞIŞLANIR ----------
// Köy, bağlı olduğu kale ya da şehirle birlikte verilmez: her yerin sahibini kral ayrıca seçer, isterse kendinde tutar.
//   s.bey  : yerin lordu (kimlik) · -1 henüz kimseye verilmedi · -2 kral bilerek kendinde tutuyor
//   L.kr   : lordun kralına bağlılığı (-100..100) · L.mr : lordun son savaşlardaki emeği
//   W.cb   : fethedilen yerler { yer: [fetheden (lord kimliği ya da 1000 + oyuncu), gün] }; köyler kale ya da şehrinin kaydına bakar
const KING_KEEP = { savasci: 1, temkinli: 2, tuccar: 3 }; // kralın kendine ayırdığı köy sayısı
const KING_W = { savasci: { f: 1, m: 1.6, r: 0.3 }, temkinli: { f: 1.35, m: 1, r: 0.35 }, tuccar: { f: 1, m: 0.8, r: 0.6 } }; // adalet, emek, ilişki
const CAP_BONUS = 32, CAP_DAYS = 25, SULK_KR = -20;
const plcVal = s => isSeat(s) ? SEAT_INC[s.type] : FIEF_INC.village;
function vilBey(v) { // köyün lordu
  if (!v || isSeat(v) || v.fief || !(v.bey >= 0)) return null;
  const L = worldState.lords.find(l => l.id === v.bey); return L && L.k === v.owner ? L : null;
}
const plcLord = s => isSeat(s) ? beyOf(s) : vilBey(s);
const estOf = L => SETTLEMENTS.filter(s => s.bey === L.id && s.owner === L.k && !s.fief); // bütün toprakları
const vilLands = L => estOf(L).filter(s => !isSeat(s));
const estVal = L => estOf(L).reduce((a, s) => a + plcVal(s), 0);
const estTxt = L => { const a = landsOf(L).map(yerAd), v = vilLands(L).map(yerAd); return [...a, ...v].join(', '); };
const lordKr = L => { if (L.kr === undefined) L.kr = (L.id * 37) % 41 - 8; return L.kr; };
const addKr = (L, d) => { L.kr = clamp(Math.round((lordKr(L) + d) * 10) / 10, -100, 100); };
const krTxt = r => r >= 40 ? 'çok bağlı' : r >= 10 ? 'bağlı' : r > SULK_KR ? 'mesafeli' : r > -50 ? 'küskün' : 'çok küskün';
const estShort = L => { const a = landsOf(L).map(s => s.name), v = vilLands(L).length; if (v) a.push(v + ' köy'); return a.join(', ') || 'toprağı yok'; };
const homeOf = L => landsOf(L)[0] || (v => v && vilSeat(v))(vilLands(L)[0]) || null; // köyü olan lord, köyün bağlı olduğu kalede oturur
// Ordu büyüklüğü toprağa bağlıdır (yoldaş beyler, bağımsızlar ve hikâyedeki Dük Palas eskisi gibi)
function lordCap(L) {
  if (L.cu || L.k < 0 || L.npc !== undefined || L.id === KARA_BEY) return LORD_MAX;
  const e = estOf(L), v = e.filter(s => !isSeat(s)).length;
  return e.some(s => s.type === 'city') ? LORD_MAX : e.length > v ? 28 : v ? Math.min(23, 11 + 4 * v) : 10;
}
const capRec = s => { const S = isSeat(s) ? s : vilSeat(s), r = S && (worldState.cb || {})[S.id]; return r && (worldState.day || 0) - r[1] <= CAP_DAYS ? r[0] : -1; };
// Kralın gözünde adaylar: toprağı az olan, yeri fetheden, savaşta emek veren ve krala bağlı olan öne geçer
function kingRank(k, s, quiet) {
  const W = KING_W[(KINGS[k] || {}).p] || KING_W.temkinli, who = capRec(s), seat = isSeat(s), out = [];
  for (const L of worldState.lords) {
    if (L.k !== k || L.pr || L.cu) continue;
    const h = homeOf(L), d = h ? Math.hypot(h.x - s.x, h.z - s.z) : 150;
    out.push({ L, v: -estVal(L) * W.f + (who === L.id ? CAP_BONUS : 0) + Math.min(30, L.mr || 0) * W.m + lordKr(L) * W.r - Math.min(10, d / 60) + Math.random() * 10 });
  }
  if (!quiet) for (const sl of activeSlots()) { // krala yeminli oyuncu da adaydır; kale ve şehir için ün ve kralın iyi bakışı gerekir
    const ps = PL(sl), op = kingOpinion(sl, k); if (ps.sworn !== k || ps.captive > 0 || op < 0 || (seat && (clanRen() < FIEF_RENOWN || op < 15))) continue;
    out.push({ sl, v: -fiefsOf(sl).reduce((a, f) => a + plcVal(f), 0) * W.f + (who === 1000 + sl ? CAP_BONUS : 0) + Math.min(30, ps.vm || 0) * W.m + op * W.r + Math.random() * 10 });
  }
  return out.sort((a, b) => b.v - a.v);
}
const keptVils = k => SETTLEMENTS.filter(s => s.owner === k && s.bey === -2 && !isSeat(s) && !s.fief);
const landlessIn = k => worldState.lords.filter(l => l.k === k && !l.pr && !l.cu && !estOf(l).length);
// Kral bir yerin kaderine karar verir. quiet: sefer kurulurken haber ve küskünlük yok
function kingGrant(k, s, quiet) {
  if (s.owner !== k || s.fief || (isSeat(s) && kingSeat(k) === s)) return 0;
  const R = kingRank(k, s, quiet), T = R[0], keep = KING_KEEP[(KINGS[k] || {}).p] || 2, who = capRec(s);
  if (!T) { s.bey = -1; return 0; }
  const poor = R.some(r => r.L ? !estOf(r.L).length : !fiefsOf(r.sl).length);
  const near = !quiet && activeSlots().some(sl => PL(sl).sworn === k || PL(sl).merc === k);
  // kendinde tutar: köy payı dolmadıysa (tahtına bağlı köyler önce) ya da herkes zaten zenginse
  if (!poor && (isSeat(s) ? T.v < -95 : (keptVils(k).length < keep && (vilSeat(s) === kingSeat(k) || Math.random() < 0.4)) || T.v < -110)) { s.bey = -2; if (near) wnews(`👑 ${KINGS[k].n}, ${yerAd(s)} toprağını kendinde tuttu.`); return 1; }
  if (T.sl !== undefined) {
    s.fief = T.sl + 1; s.bey = -1; PL(T.sl).vm = r2((PL(T.sl).vm || 0) / 2);
    wnews(`👑 ${KINGS[k].n}, ${yerAd(s)} toprağını ${names[T.sl]} adlı lorduna bağışladı!`, 1);
  } else {
    const L = T.L; s.bey = L.id; const h = homeOf(L); if (h && (isSeat(s) || !SETTLEMENTS.some(x => x.id === L.home && x.owner === k))) L.home = h.id;
    if (!quiet) { addKr(L, isSeat(s) ? 14 : 8); L.mr = r2((L.mr || 0) / 2); if (near) wnews(`👑 ${KINGS[k].n}, ${yerAd(s)} toprağını ${L.n} adlı lorda bağışladı.`); }
  }
  if (quiet) return 1;
  for (const r of R) { // hakkı yenen küser: yeri kendi alan lord çok, topraksız kalan biraz
    if (r === T || !r.L) continue;
    if (who === r.L.id && isSeat(s)) { addKr(r.L, -16); if (near || realmMet(r.L)) wnews(`😠 ${r.L.n}, kendi aldığı ${yerAd(s)} başkasına verilince kralına küstü.`); }
    else if (!estOf(r.L).length) addKr(r.L, -3);
  }
  return 1;
}
const openPlaces = k => SETTLEMENTS.filter(s => s.owner === k && !s.fief && !s.bs && s.bey !== -2 && !plcLord(s) && kingSeat(k) !== s).sort((a, b) => plcVal(b) - plcVal(a));
// Bütün boş yerler bir kerede (yeni sefer, eski kayıt, test kaydı): önce kaleler ve şehirler, sonra köyler
function settleAll(k) {
  const cs = kingSeat(k), keep = KING_KEEP[(KINGS[k] || {}).p] || 2;
  for (const s of openPlaces(k).filter(isSeat)) kingGrant(k, s, 1);
  const vs = openPlaces(k).sort((a, b) => (vilSeat(b) === cs) - (vilSeat(a) === cs));
  for (const v of vs) if (keptVils(k).length < keep && vilSeat(v) === cs) v.bey = -2; else kingGrant(k, v, 1);
}
// Her gün en çok bir yer bağışlanır; topraksız lordu olan kral, kendi köylerinden de verebilir
function landDay(k) {
  const W = worldState, cb = W.cb || (W.cb = {}), d = W.day || 0;
  for (const id in cb) if (d - cb[id][1] > CAP_DAYS) delete cb[id];
  const o = openPlaces(k).filter(s => { if (dvnHold(k, s)) return false; /* 1.99.0: divan karar verir */ const r = cb[(isSeat(s) ? s : vilSeat(s) || s).id]; return !r || r[1] < d; })[0];
  if (o) kingGrant(k, o);
  else if (Math.random() < 0.2 && landlessIn(k).some(L => lordKr(L) > -60)) {
    const kv = keptVils(k).filter(s => !dvnHold(k, s)), min = (KINGS[k] || {}).p === 'tuccar' ? 1 : 0, ks = SETTLEMENTS.find(s => s.owner === k && isSeat(s) && s.bey === -2 && !s.fief && s !== kingSeat(k)), g = ks || (kv.length > min ? kv[0] : null);
    if (g) kingGrant(k, g);
  }
  for (const L of W.lords) if (L.k === k && !L.cu) { // bağlılık yavaşça toprağına göre değişir, emek unutulur
    const v = estVal(L), to = v ? Math.min(35, 5 + v / 3) : L.taz ? lordKr(L) : -45; lordKr(L); addKr(L, Math.sign(to - L.kr) * Math.min(Math.abs(to - L.kr), v ? 0.4 : 0.7)); L.mr = r2((L.mr || 0) * 0.97);
  }
}
// Krallık değiştiren ya da ayrılan lordun toprağı boşa çıkar
function dropEst(L) { for (const s of SETTLEMENTS) if (s.bey === L.id) s.bey = -1; }
// ---- Oyuncunun krallığında köy bağışı ----
function vilGiveErr(slot, v) {
  if (!v || isSeat(v) || v.owner !== 0 || v.fief) return 'Burası senin köyün değil.';
  if (!worldState.realm) return 'Köy bağışlamak için önce krallığını kurmalısın.';
  if (PL(slot).sworn) return 'Bir krala yeminlisin.';
  return vilBey(v) ? 'Bu köyün zaten bir lordu var.' : '';
}
// Yer verilince: alan sevinir; toprağı hiç olmayan öteki lordlar, zaten toprağı olana verildiyse gücenir
function grantRel(slot, s, L, had) {
  addRel(slot, L.id, isSeat(s) ? (had ? 10 : 20) : had ? 6 : 12); if (!had) return '';
  const u = realmLords().filter(o => o !== L && !o.pr && !o.taz && !estOf(o).length); for (const o of u) for (const sl of activeSlots()) addRel(sl, o.id, -4);
  return u.length ? ` Toprağı olmayan ${u.length > 1 ? u.length + ' lordun' : u[0].n} buna gücendi.` : '';
}
function giveVil(slot, v, L) {
  const e = vilGiveErr(slot, v); if (e) return e; if (!L || L.k !== 0 || L.pr || L.cu) return 'Bu lorda verilemez.';
  const had = estOf(L).length > 0; v.bey = L.id; if (!landsOf(L).length) { const h = homeOf(L); if (h) L.home = h.id; }
  const t = grantRel(slot, v, L, had); wnews(`👑 ${yerAd(v)} artık ${L.n} adlı lordun.${t}`, 1); lastRenderedSettleKey = ''; return '';
}
function takeVil(slot, v) { // yalnız yoldaş beyden; yerleşik lordun toprağı elinden alınmaz
  const L = vilBey(v); if (!L || v.owner !== 0 || PL(slot).sworn) return 'Burası senin köyün değil.';
  if (L.npc === undefined) return 'Yerleşik lordun toprağı elinden alınmaz; onu krallıktan atman gerekir.';
  v.bey = -1; wnews(`🏘️ ${yerAd(v)} yeniden senin.`, 1); lastRenderedSettleKey = ''; return '';
}
