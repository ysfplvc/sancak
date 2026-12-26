// ---------- 1.94.0: BÜYÜK SEFERLER — SAVAŞ SEBEBİ, SAVAŞ YORGUNLUĞU, KRAL SEFERİ ----------
// Krallıklar arasında gerginlik birikir; dolunca kral kişiliğine göre savaş açar ya da özür parası ister.
// Süren savaş iki tarafı da yorar; yorulan kral barış ister, çok yorulan para ya da köy verir. Barıştan sonra 40 gün ateşkes olur.
// Savaştaki kral 30–40 günde bir sefer açar: 3–6 lord toplanır, komutanın ardından tek hedefe yürür.
//   W.ten  : gerginlik    { 'a-b': { v: 0..100, c: { sebep: [puan, metin, kırgın krallık] } } }  (a < b; 0 oyuncunun hanesi)
//   W.wr   : süren savaş  { 'a-b': { by, why, d: başladığı gün, y: { krallık: yorgunluk } } }   (oyuncunun savaşları W.wars'ta: w.why, w.y)
//   W.tr2  : ateşkes      { 'a-b': bittiği gün }
//   W.cmp  : kral seferi  [krallık → { k, c: komutan (lord kimliği ya da 1000 + oyuncu), l: [lordlar], sid, gs, ph, t, pl, ok }]
//   v.ced  : barışta verilen köy { k: yeni sahibi, p: bağlı olduğu kalenin o günkü sahibi }
const TRUCE_DAYS = 40, TEN_SHOW = 25, TIRED = 60, WORN = 85;
const CAMP_MIN = 3, CAMP_MAX = 6, CAMP_REN = 100, CAMP_OP = 30;
const pkOf = (a, b) => a < b ? a + '-' + b : b + '-' + a;
const setlOf = id => SETTLEMENTS.find(s => s.id === id);
const kAlive = k => kingdomSeats(k).length > 0;
const kPers = k => (KINGS[k] || {}).p || 'temkinli';
function sefInit(W = worldState) {
  W.ten = W.ten || {}; W.wr = W.wr || {}; W.tr2 = W.tr2 || {};
  if (!Array.isArray(W.cmp)) W.cmp = kArr(0); if (!Array.isArray(W.cmpN)) W.cmpN = kArr(0); if (!Array.isArray(W.cmpA)) W.cmpA = kArr(0);
  return W;
}
// ---- Gerginlik ----
function tenOf(a, b) { const T = sefInit().ten, k = pkOf(a, b); return T[k] || (T[k] = { v: 0, c: {} }); }
const truceLeft = (a, b) => Math.max(0, ((worldState.tr2 || {})[pkOf(a, b)] || 0) - (worldState.day || 0));
function addTen(a, b, n, code, txt, by) { // by: kırgın taraf
  if (a === b || !(a >= 0) || !(b >= 0) || atWar(a, b)) return;
  const T = tenOf(a, b); if (truceLeft(a, b) > 0) n *= 0.4;
  T.v = clamp(T.v + n, 0, 100);
  const o = T.c[code]; T.c[code] = [(o ? o[0] : 0) + n, txt, by];
}
const tenWhy = T => { if (!T) return null; if (T.w) return T.w; const c = Object.values(T.c || {}).sort((x, y) => y[0] - x[0])[0]; return c ? [c[1], c[2]] : null; };
// Oyuncunun yaptıkları: yeminli ya da paralı askerse krallığının, değilse kendi hanesinin hesabına yazılır
const tenSide = slot => PL(slot).sworn || PL(slot).merc || 0;
const addTenPl = (slot, k, n, code, txt) => addTen(tenSide(slot), k, n, code, txt, k);
const whyKoy = s => `${s.name.replace(/ Köyü$/, '')} köyüne yapılan yağma`;
// İki krallığın birbirine en yakın yerleri (günde bir kez hesaplanır)
let bordDay = -1, bordC = {};
function bordOf(a, b) {
  if (bordDay !== worldState.day) { bordDay = worldState.day; bordC = {}; }
  const key = pkOf(a, b); if (bordC[key]) return bordC[key];
  let bd = 1e9, A = null, B = null;
  for (const x of SETTLEMENTS) if (x.owner === a) for (const y of SETTLEMENTS) if (y.owner === b) { const d = Math.hypot(x.x - y.x, x.z - y.z); if (d < bd) { bd = d; A = x; B = y; } }
  return bordC[key] = { d: bd, A, B, near: A ? clamp((520 - bd) / 260, 0, 1) : 0 };
}
// Barışta akın: hırslı ya da kralını dinlemeyen bir lord komşunun köyünü yağmalar (haritada gerçekten gider)
const mayAtk = (L, s) => lordCanAttack(L.k, s) || (L.akn === s.id && s.type === 'village' && s.owner !== L.k);
function sendAkin(k, o) {
  let best = null, bd = 1e9;
  for (const L of worldState.lords) {
    if (L.k !== k || L.dead || L.pr || L.cu || L.sfr || L.army || L.id === KARA_BEY || L.st !== 'idle' || partyCount(L) < 10) continue;
    for (const v of SETTLEMENTS) {
      if (v.type !== 'village' || v.owner !== o || v.raid > 0 || v.id === 7) continue;
      const d = Math.hypot(v.x - L.x, v.z - L.z) - (perOf(L) === 'hirsli' ? 80 : perOf(L) === 'onurlu' ? -120 : 0) + lordKr(L);
      if (d < bd && d < 420) { bd = d; best = [L, v]; }
    }
  }
  if (!best) return 0;
  const [L, v] = best; L.st = 'march'; L.tgt = v.id; L.akn = v.id; L.inS = 0; return 1;
}
function akinDone(L, s) {
  L.akn = 0; if (atWar(L.k, s.owner)) return;
  addTen(L.k, s.owner, 24 + Math.random() * 10, 'koy', whyKoy(s), s.owner);
  if (tenNews(L.k, s.owner)) wnews(`🔥 ${L.n}, barışa aldırmadan ${yerAd(s)} üstüne akın etti. ${KINGDOMS[s.owner].n} çok öfkeli.`, s.owner === 0 ? 1 : 0);
}
// Haberler yalnız ilgini çekecek olayları yazar: bağlı olduğun krallık, kendi hanen ya da yakınındaki yerler
const tenNews = (a, b) => activeSlots().some(sl => { const m = PL(sl).sworn || PL(sl).merc; return !a || !b || m === a || m === b || (worldState.quest && worldState.quest.step === 9); });
function tenDay() {
  const W = sefInit(), pw = AI_KS.map(k => 0); for (const k of AI_KS) pw[k] = kingdomPower(k);
  for (const a of AI_KS) for (const b of AI_KS) {
    if (a >= b) continue;
    const T = tenOf(a, b);
    if (!kAlive(a) || !kAlive(b)) { T.v = 0; T.c = {}; continue; }
    if (atWar(a, b)) continue;
    const B = bordOf(a, b), n = B.near;
    if (Math.random() < 0.11 * n) {
      const v = B.A.type === 'village' ? B.A : B.B, by = v.owner; addTen(a, b, 8 + Math.random() * 10, 'sin', `${v.name.replace(/ (Köyü|Kalesi|Şehri)$/, '')} sınırındaki anlaşmazlık`, by);
      if (tenNews(a, b)) wnews(`😠 ${KINGDOMS[a].n} ile ${KINGDOMS[b].n} arasında ${yerAd(v)} çevresinde sınır anlaşmazlığı çıktı.`);
    }
    if (Math.random() < 0.028 * n && !(truceLeft(a, b) > 10)) Math.random() < 0.5 ? sendAkin(a, b) : sendAkin(b, a);
    if (Math.random() < 0.03 * Math.max(0.4, n) && !(truceLeft(a, b) > 10)) {
      const [x, y] = Math.random() < 0.5 ? [a, b] : [b, a], cv = (W.caravans || []).find(c => !c.dead && !(c.owner >= 0) && c.k === y && !(c.calm > 0));
      if (cv) {
        const L = W.lords.filter(l => l.k === x && !l.dead && !l.pr && !l.cu && l.id !== KARA_BEY)[0]; if (L) lordEco(L).g += Math.round((cv.goods || 150) * 0.6);
        cv.dead = 1; cv.respawn = 90; addTen(a, b, 12 + Math.random() * 8, 'krv', 'yağmalanan ticaret kervanı', y);
        if (tenNews(a, b)) wnews(`💰 ${KINGDOMS[x].n} adamları ${cv.name} mallarına el koydu.`);
      }
    }
    if (n > 0) { if (pw[a] > pw[b] * 1.7) addTen(a, b, 0.6 * n, 'guc', 'komşusunun büyüyen gücü', b); else if (pw[b] > pw[a] * 1.7) addTen(a, b, 0.6 * n, 'guc', 'komşusunun büyüyen gücü', a); }
    if (T.v < 100) { T.v = Math.max(0, T.v - 0.3); if (T.v < 1) T.c = {}; }
    else kingDecide(a, b, T, pw);
  }
}
const frontsOf = k => ksLive().filter(o => o !== k && atWar(k, o)).length + (worldState.kw && worldState.kw[k] && !(rbAl() && atWar(k, RB)) ? 1 : 0); // 2.2.0: oyuncu ile asiler tek cephedir
function kingDecide(a, b, T, pw) {
  const W = worldState; if (truceLeft(a, b) > 0) { T.v = 95; return; }
  const w = tenWhy(T) || ['eski bir sınır anlaşmazlığı', a], x = w[1] === b ? b : a, y = x === a ? b : a, p = kPers(x);
  if (frontsOf(x) >= 2 || (p !== 'savasci' && frontsOf(x) >= 1)) { T.v = 92; return; } // başka cephede: bekler
  const weak = pw[x] < pw[y] * 0.9;
  if (Math.random() < (p === 'savasci' ? 0.1 : p === 'tuccar' ? 0.75 : weak ? 1 : 0.45)) { // özür parası ister
    const c = 200 + Math.round(Math.random() * 6) * 50;
    if ((W.ktr[y] || 0) >= c && Math.random() < (kPers(y) === 'savasci' && pw[y] > pw[x] * 0.8 ? 0.35 : 0.75)) {
      W.ktr[y] -= c; W.ktr[x] += c; T.v = 25; T.c = {};
      wnews(`🪙 ${KINGDOMS[x].n}, ${w[0]} için özür parası istedi; ${KINGDOMS[y].n} ${c}🪙 ödedi. Savaşın eşiğinden dönüldü.`); return;
    }
    if (p === 'temkinli' && weak) { T.v = 80; return; }
  }
  startWar(x, y, w[0]);
}
// ---- Savaş ----
function startWar(x, y, why) {
  const W = sefInit(), d = W.day || 0, T = tenOf(x, y);
  W.war[x][y] = W.war[y][x] = 1; delete W.tr2[pkOf(x, y)]; T.v = 0; T.c = {};
  W.wr[pkOf(x, y)] = { by: x, why, d, y: { [x]: 0, [y]: 0 } };
  W.cmpN[x] = d + 3 + Math.floor(Math.random() * 6); if (!((W.cmpN[y] || 0) > d + 8)) W.cmpN[y] = d + 8 + Math.floor(Math.random() * 9);
  wnews(`📯 ${KINGDOMS[x].n}, ${why} yüzünden savaş açtı! Hedef: ${KINGDOMS[y].n}.`, 1);
}
function wrOf(a, b) { // süren savaşın kaydı; eski kayıtlarda yoksa kurulur
  if (!a || !b || !atWar(a, b)) return null;
  const W = sefInit(), k = pkOf(a, b);
  return W.wr[k] || (W.wr[k] = { by: Math.min(a, b), why: 'eski bir sınır anlaşmazlığı', d: (W.day || 0) - 10, y: { [a]: 10 + Math.round(Math.random() * 25), [b]: 10 + Math.round(Math.random() * 25) } });
}
// k krallığının o ile savaşındaki yorgunluğu artar (oyuncunun hanesiyle savaşta yalnız karşı tarafın yorgunluğu tutulur)
function warWear(k, o, n) {
  if (!k) return;
  const mul = kPers(k) === 'savasci' ? 0.75 : kPers(k) === 'tuccar' ? 1.25 : 1; if (n > 0) n *= mul;
  if (!o) { const w = warRec(k); if (w) w.y = clamp((w.y || 0) + n, 0, 100); return; }
  const R = wrOf(k, o); if (R) R.y[k] = clamp(r2((R.y[k] || 0) + n), 0, 100);
}
const warTired = k => { const w = warRec(k); return w ? w.y || 0 : 0; };
const storyWar = k => { const q = worldState.quest || {}; return !q.skip && (q.step === 9 || q.step === 15) && !worldState.realm && activeSlots().some(sl => tenSide(sl) === k); };
function wearDay() {
  const W = sefInit(), d = W.day || 0;
  for (const k of ksLive()) if (W.kw[k]) warWear(k, 0, 0.8);
  for (const a of AI_KS) for (const b of AI_KS) {
    if (a >= b || !atWar(a, b)) continue;
    if (!kAlive(a) || !kAlive(b)) { W.war[a][b] = W.war[b][a] = 0; delete W.wr[pkOf(a, b)]; continue; }
    const R = wrOf(a, b); warWear(a, b, 0.7); warWear(b, a, 0.7);
    if (d - R.d < 15 || [a, b].some(k => storyWar(k) && AI_KS.filter(o => atWar(k, o)).length < 2)) continue; // hikâyede işverenin savaşı bitmez
    const lo = R.y[a] >= R.y[b] ? a : b, hi = lo === a ? b : a, yl = R.y[lo], yh = R.y[hi], lim = kPers(lo) === 'savasci' ? TIRED + 12 : kPers(lo) === 'tuccar' ? TIRED - 10 : TIRED;
    if (yl < lim) continue;
    if (yh >= 40 && Math.random() < 0.3) { makePeace(lo, hi, null); continue; } // iki taraf da yorgun
    if (yl < WORN || Math.random() > 0.35) continue;
    const v = cedeVil(lo, hi), g = Math.min(900, Math.round((W.ktr[lo] || 0) * 0.5 / 50) * 50);
    if (v && (g < 250 || (yh < 25 && Math.random() < 0.5))) makePeace(lo, hi, { v });
    else if (g >= 100) makePeace(lo, hi, { g });
    else if (yl >= 98) makePeace(lo, hi, null);
  }
}
// Verilecek köy: kazananın yerlerine en yakın olanı (kaybedene en az üç köy kalır, oyuncunun tımarına dokunulmaz)
function cedeVil(lo, hi) {
  const vs = SETTLEMENTS.filter(v => v.type === 'village' && v.owner === lo && !v.fief && v.id !== 7); if (vs.length < 4) return null;
  const hs = kingdomSeats(hi), dd = v => Math.min(...hs.map(s => Math.hypot(s.x - v.x, s.z - v.z)));
  return vs.sort((a, b) => dd(a) - dd(b))[0];
}
function makePeace(lo, hi, o) { // lo: barışı isteyen
  const W = sefInit(), d = W.day || 0, key = pkOf(lo, hi), T = tenOf(lo, hi);
  W.war[lo][hi] = W.war[hi][lo] = 0; delete W.wr[key]; W.tr2[key] = d + TRUCE_DAYS; T.v = 8; T.c = {};
  let txt = `${KINGDOMS[lo].n} savaştan yoruldu, ${KINGDOMS[hi].n} ile barış imzaladı`;
  if (o && o.g) { W.ktr[lo] = Math.max(0, (W.ktr[lo] || 0) - o.g); W.ktr[hi] = (W.ktr[hi] || 0) + o.g; txt += ` ve ${o.g}🪙 ödedi`; }
  if (o && o.v) { const p = vilSeat(o.v); o.v.owner = hi; o.v.bey = -1; o.v.ced = { k: hi, p: p ? p.owner : lo }; txt += ` ve ${yerAd(o.v)} toprağını bıraktı`; updateCastleColors(); }
  wnews(`🕊️ ${txt}. ${TRUCE_DAYS} gün ateşkes var.`, 1);
  for (const L of W.lords) {
    if ((L.st !== 'siege' && L.st !== 'march' && L.st !== 'raid') || L.sfr) continue;
    const s = setlOf(L.tgt); if (s && s.owner !== L.k && !mayAtk(L, s)) { if (s.bs === L.id) s.bs = 0; L.st = 'idle'; }
  }
}
// ---- Oyuncunun hanesiyle gerginlik ----
function tenPlDay() {
  const W = sefInit(), d = W.day || 0;
  for (const L of W.lords) if (L.pr && L.k > 0) { const m = tenSide(L.pr.o); if (m || !(hasPact(L.k) || hasAlly(L.k))) addTen(m, L.k, 1.4, 'esr', `esir tutulan ${L.n}`, L.k); } // zindandaki lord
  for (const k of AI_KS) {
    const T = tenOf(0, k), free = !W.kw[k] && kAlive(k) && !activeSlots().some(sl => tenSide(sl) === k);
    if (!free || W.truce[k] > 0 || hasPact(k) || hasAlly(k)) { if (W.kw[k]) { T.v = 0; T.c = {}; } else T.v = Math.max(0, T.v - 1); T.q = 0; continue; }
    const p = kPers(k), kn = KINGDOMS[k].n;
    if (W.realm && kingdomSeats(0).length) {
      const B = bordOf(0, k), fav = kFavor(0, k), rp = realmPower(), kp = kingdomPower(k);
      if (fav < 10) addTen(0, k, (p === 'savasci' ? 1.5 : p === 'tuccar' ? 0.5 : 0.8) + ((W.trust[k] ?? 50) < 30 ? 0.5 : 0), 'esk', 'aranızdaki soğukluk', k);
      if (rp > kp * 1.2 && B.near) addTen(0, k, 0.5, 'guc', 'krallığının büyüyen gücü', k);
      if (B.near && Math.random() < 0.05 * B.near) {
        const v = B.B.type === 'village' ? B.B : B.A, by = v.owner; addTen(0, k, 8 + Math.random() * 8, 'sin', `${v.name.replace(/ (Köyü|Kalesi|Şehri)$/, '')} sınırındaki anlaşmazlık`, by);
        wnews(`😠 ${kn} ile ${yerAd(v)} çevresinde sınır anlaşmazlığı çıktı.`, 1);
      }
      if (B.near && fav < 25 && Math.random() < 0.012 * B.near) sendAkin(k, 0);
    }
    if (T.v < 100) { if (!T.q) { T.v = Math.max(0, T.v - (W.realm ? 0.3 : 0.6)); if (T.v < 1) T.c = {}; } }
    if (T.q) { if (d >= T.q) { T.q = 0; warOnPl(k, T); } continue; }
    if (T.v < 100) continue;
    if (p === 'temkinli' && realmPower() > kingdomPower(k)) { T.v = 80; continue; } // kendinden güçlüye savaş açmaz
    if (frontsOf(k) >= 2) { T.v = 92; continue; }
    if (p === 'savasci' && Math.random() < 0.5) { warOnPl(k, T); continue; }
    T.q = d + 8; offerEv(0, { ty: 'ozur', k, g: Math.round(priceOf(0, W.realm ? 350 : 220) / 10) * 10, why: (tenWhy(T) || ['eski bir anlaşmazlık'])[0] });
  }
}
function warOnPl(k, T) {
  const W = worldState, why = (tenWhy(T) || ['eski bir anlaşmazlık'])[0]; W.kw[k] = 1; W.wars[k] = 0;
  const w = warRec(k); if (w) { w.g = 'def'; w.why = why; } T.v = 0; T.c = {}; T.q = 0;
  W.cmpN[k] = (W.day || 0) + 8 + Math.floor(Math.random() * 8);
  wnews(`📯 ${KINGDOMS[k].n}, ${why} yüzünden sana savaş açtı!`, 1);
}
// Hikâye: işvereninin (9. adım) ya da kralının (15. adım) mutlaka süren bir savaşı olur
function storyWarDay() {
  const W = worldState, d = W.day || 0;
  for (const sl of activeSlots()) {
    const m = tenSide(sl); if (!m || !storyWar(m) || !kAlive(m)) continue;
    if (!AI_KS.some(o => atWar(m, o) && kAlive(o))) {
      const o = AI_KS.filter(x => x !== m && kAlive(x)).sort((x, y) => (tenOf(m, y).v + bordOf(m, y).near * 60 - truceLeft(m, y)) - (tenOf(m, x).v + bordOf(m, x).near * 60 - truceLeft(m, x)))[0];
      if (o) { const B = bordOf(m, o); startWar(o, m, (tenWhy(tenOf(m, o)) || [`${(B.A || { name: 'ortak' }).name.replace(/ (Köyü|Kalesi|Şehri)$/, '')} sınırındaki anlaşmazlık`])[0]); }
    }
    if (W.quest.step === 15 && !W.cmp[m] && !W.cmpA[m] && (W.cmpN[m] || 0) > d + 2) W.cmpN[m] = d + 2;
  }
}
function warsDay() { sefInit(); storyWarDay(); tenDay(); tenPlDay(); wearDay(); for (const k of AI_KS) campDay(k); }

// ---------- KRAL SEFERİ ----------
const campOf = L => { const C = L && L.k > 0 && (worldState.cmp || [])[L.k]; return C && C.l.includes(L.id) ? C : null; };
const campCmd = C => C.c >= 1000 ? { n: names[C.c - 1000], pl: C.c - 1000 } : lordById(C.c);
const campMates = (L, r = 40) => { const C = campOf(L); return !C || C.c >= 1000 ? [L] : C.l.map(lordById).filter(o => o && !o.dead && Math.hypot(o.x - L.x, o.z - L.z) < r); };
const campPow = L => L.sfr ? campMates(L).reduce((a, o) => a + (o.power || 0), 0) : L.power;
const seatDef = s => garPow(s) * 1.2 + worldState.lords.reduce((a, o) => a + (o.inS === s.id + 1 && !o.dead ? o.power : 0), 0);
const campFree = L => !L.dead && !L.pr && !L.cu && !L.army && !L.sfr && !L.inv && !L.zy && !L.akn && L.id !== KARA_BEY && !['siege', 'raid', 'flee', 'chase'].includes(L.st) && partyCount(L) >= 9;
// Hedef adayları: yakın, zayıf savunulan ve değerli yerler öne geçer
function campTargets(k) {
  const own = kingdomSeats(k), tg = (dvnInit().tg || [])[k]; if (!own.length) return [];
  return SETTLEMENTS.filter(s => s.type !== 'village' && lordCanAttack(k, s) && !s.bs && !playerBesieging(s)).map(s => {
    const gs = own.reduce((a, o) => Math.hypot(o.x - s.x, o.z - s.z) < Math.hypot(a.x - s.x, a.z - s.z) ? o : a), d = Math.hypot(gs.x - s.x, gs.z - s.z), def = seatDef(s);
    return { s, gs, d, def, v: d + def * 0.35 - (s.type === 'city' ? 70 : 0) };
  }).filter(o => o.d < 900).sort((a, b) => a.v - b.v).slice(0, 6).sort((a, b) => (b.s.id === tg) - (a.s.id === tg)); // 1.99.0: divanın seçtiği hedef öne geçer
}
function campPick(k, o, want = CAMP_MIN + Math.floor(Math.random() * 3)) { // hedef için yeterli lord: önce toplanma yerine yakın ve güçlü olanlar
  const c = worldState.lords.filter(L => L.k === k && campFree(L)).sort((a, b) => (Math.hypot(a.x - o.gs.x, a.z - o.gs.z) - a.power * 0.8) - (Math.hypot(b.x - o.gs.x, b.z - o.gs.z) - b.power * 0.8)), out = []; let p = 0;
  for (const L of c) { if (out.length >= CAMP_MAX || (out.length >= want && p >= o.def * 1.7)) break; out.push(L); p += L.power; }
  return { l: out, p };
}
const campSworn = k => activeSlots().filter(sl => PL(sl).sworn === k && !(PL(sl).captive > 0));
function campDay(k) {
  const W = worldState, d = W.day || 0;
  if (W.cmp[k] || !kAlive(k) || !SETTLEMENTS.some(s => s.type !== 'village' && lordCanAttack(k, s))) { W.cmpA[k] = 0; return; }
  if (!W.cmpN[k]) W.cmpN[k] = d + 5 + Math.floor(Math.random() * 12);
  if (W.cmpA[k]) { if (d >= W.cmpA[k]) { W.cmpA[k] = 0; campLaunch(k); } return; } // komutanlık teklifine cevap bekleniyor
  if (d < W.cmpN[k]) return;
  const ts = campTargets(k);
  for (const sl of campSworn(k)) if (ts.length && (bkOf(sl) === k || clanRen() >= CAMP_REN && kingOpinion(sl, k) >= CAMP_OP) && !PL(sl).army) {
    W.cmpA[k] = d + 5; offerEv(sl, { ty: 'sefk', k, ts: ts.slice(0, 3).map(o => o.s.id) }); return;
  }
  campLaunch(k);
}
function campLaunch(k) {
  const W = worldState, d = W.day || 0; let best = null;
  for (const o of campTargets(k)) { const c = campPick(k, o); if (c.l.length >= CAMP_MIN && c.p >= o.def * 1.35) { best = { o, c }; break; } }
  if (!best) { W.cmpN[k] = d + 5; return 0; } // yeterli lord yok: birkaç gün sonra yeniden dener
  dvnInit().tg[k] = -1;
  const { o, c } = best, B = c.l.slice().sort((a, b) => (b.power + lordKr(b) * 1.5 + (b.mr || 0) * 3) - (a.power + lordKr(a) * 1.5 + (a.mr || 0) * 3))[0];
  const C = W.cmp[k] = { k, c: B.id, l: c.l.map(L => L.id), sid: o.s.id, gs: o.gs.id, ph: 'g', t: 0, d, pl: [0, 0], ok: [0, 0] };
  for (const L of c.l) { L.sfr = k; L.st = 'army'; L.inS = 0; L.tgt = o.s.id; L.tgtL = 0; }
  for (const sl of campSworn(k)) { C.pl[sl] = 1; offerEv(sl, { ty: 'sef', k, sid: o.s.id, gs: o.gs.id, cn: B.n, n: c.l.length }); }
  const own = campSworn(k).length, hit = o.s.owner === 0 || o.s.fief;
  if (own || hit || tenNews(k, o.s.owner)) wnews(hit ? `⚠️ ${KINGDOMS[k].n} büyük bir sefer topluyor: ${c.l.length} lord ${yerAd(o.gs)} önünde buluşuyor. Hedefleri ${yerAd(o.s)} olabilir!` : `📯 ${KINGS[k].n} sefer açtı: ${c.l.length} lord ${B.n} komutasında toplanıyor.`, own || hit ? 1 : 0);
  return 1;
}
// Komutan oyuncu: lordlar bedelsiz onun ordusuna katılır, hedefi o seçer
function campLead(slot, k, sid) {
  const W = worldState, d = W.day || 0, s = setlOf(sid), p = W.parties[slot], ps = PL(slot);
  if (ps.sworn !== k || ps.captive > 0 || W.cmp[k] || !s || !lordCanAttack(k, s) || !armyOk(slot)) return 0;
  const ls = W.lords.filter(L => L.k === k && campFree(L)).sort((a, b) => (Math.hypot(a.x - p.x, a.z - p.z) - a.power) - (Math.hypot(b.x - p.x, b.z - p.z) - b.power)).slice(0, 5);
  if (ls.length < 2) return 0;
  ps.army = ps.army || { l: [], coh: 100 }; ps.army.coh = 100; ps.army.ks = 1; dvnInit().tg[k] = -1;
  for (const L of ls) { ps.army.l.push(L.id); L.army = slot + 1; L.st = 'army'; L.inS = 0; }
  W.cmp[k] = { k, c: 1000 + slot, l: ls.map(L => L.id), sid, gs: -1, ph: 'p', t: 0, d, end: d + 25, pl: [0, 0], ok: [0, 0] }; W.cmpA[k] = 0;
  wnews(`📯 ${KINGS[k].n}, sefer komutanlığını ${names[slot]} adlı lorduna verdi! ${ls.length} lord ordusuna katılıyor. Hedef: ${yerAd(s)}.`, 1);
  return ls.length;
}
// res: 'win' | 'lose' | 'back' (gücü yetmedi) | 'off' (barış ya da hedef kalmadı) | 'fail' (oyuncu başaramadı)
function campEnd(k, res) {
  const W = worldState, C = W.cmp[k]; if (!C) return;
  const s = setlOf(C.sid), d = W.day || 0, K = KINGS[k]; W.cmp[k] = 0; W.cmpN[k] = d + (res === 'off' || res === 'back' ? 10 : 30) + Math.floor(Math.random() * 11);
  if (s && C.l.includes(s.bs)) s.bs = 0;
  for (const id of C.l) { const L = lordById(id); if (!L || L.sfr !== k) continue; L.sfr = 0; L.st = 'idle'; L.think = 1 + Math.random() * 2; L.cd = Math.max(L.cd || 0, 90); if (res === 'win') L.mr = (L.mr || 0) + 4; }
  if (C.c >= 1000) {
    const sl = C.c - 1000, ps = PL(sl);
    if (ps.army && ps.army.ks) disbandArmy(sl, res === 'win' ? 'sefer zaferle bitti' : 'kral seferi bitti');
    if (res === 'win') { ps.inf = r2((ps.inf || 0) + 30); ps.renown += 10; addRel(sl, KING_ID(k), 12); for (const id of C.l) addRel(sl, id, 4); worldState.quest.called = 1; campLog(sl, `Kral seferi: ${yerAd(s)} alındı (komutan sendin)`); wnews(`👑 ${K.n}: “${names[sl]} seferi zaferle bitirdi!” (+30 nüfuz, +10 ün, kralın bakışı +12)`, 1); }
    else if (res === 'fail') { ps.inf = Math.max(0, r2((ps.inf || 0) - 10)); addRel(sl, KING_ID(k), -10); wnews(`👑 ${K.n}: “Sana ordu verdim, eli boş döndün.” (−10 nüfuz, kralın bakışı −10)`, 1); }
    return;
  }
  const fought = res === 'win' || res === 'lose';
  for (const sl of [0, 1]) {
    const st = C.pl[sl], ps = PL(sl); if (!st || ps.sworn !== k) continue; ps.evQ = (ps.evQ || []).filter(o => !(o.ty === 'sef' && o.k === k));
    if (!fought) { if (st === 2) wnews(`📯 ${yerAd(s)} seferi hücumdan önce dağıldı; kimse sana kırılmadı.`, 1); continue; }
    if (C.ok[sl]) {
      const w = res === 'win'; ps.inf = r2((ps.inf || 0) + (w ? 15 : 8)); ps.renown += w ? 6 : 3; ps.gold += w ? 150 : 60; addRel(sl, KING_ID(k), w ? 10 : 5); for (const id of C.l) { addRel(sl, id, 3); knAdd(sl, id, 3); } W.quest.called = 1;
      campLog(sl, `Kral seferi: ${yerAd(s)} ${w ? 'alındı' : 'alınamadı'}`);
      wnews(`👑 ${K.n} seferdeki hizmetini gördü (+${w ? 15 : 8} nüfuz, +${w ? 150 : 60}🪙, kralın bakışı +${w ? 10 : 5}).`, 1);
    } else if (st === 2) { addRel(sl, KING_ID(k), -12); ps.inf = Math.max(0, r2((ps.inf || 0) - 5)); wnews(`👑 ${K.n}: “Geleceğim dedin, gelmedin.” (kralın bakışı −12, −5 nüfuz)`, 1); }
    else if (st === 1) { addRel(sl, KING_ID(k), -8); wnews(`👑 ${K.n} çağrısına cevap vermedin diye sana küstü (kralın bakışı −8).`, 1); }
  }
}
const campLog = (sl, t) => { const ps = PL(sl); ps.ql = (ps.ql || []).concat([`${dateText(worldState.day)} · ${t}`]).slice(-25); };
function stepCamps(dt) {
  const W = sefInit();
  for (const L of W.lords) if (L.bor) campSplit(L);
  for (const k of AI_KS) {
    const C = W.cmp[k]; if (!C) continue;
    const S = setlOf(C.sid); C.t += dt;
    if (C.c >= 1000) {
      const sl = C.c - 1000, ps = PL(sl);
      if (S.owner === k) campEnd(k, 'win');
      else if (ps.sworn !== k) { if (ps.army && ps.army.ks) disbandArmy(sl, ''); W.cmp[k] = 0; W.cmpN[k] = (W.day || 0) + 15; }
      else if (!ps.army || ps.captive > 0 || (W.day || 0) >= C.end) campEnd(k, 'fail');
      else if (!lordCanAttack(k, S)) campEnd(k, 'off');
      continue;
    }
    for (const id of C.l.slice()) { const L = lordById(id); if (!L || L.dead || L.pr || L.k !== k || L.sfr !== k) { C.l = C.l.filter(x => x !== id); if (L && L.sfr === k) L.sfr = 0; } }
    if (S.owner === k) { campEnd(k, 'win'); continue; }
    if (C.l.length < 2) { const f = C.ph !== 'g'; if (f && tenNews(k, S.owner)) wnews(`📯 ${KINGDOMS[k].n} seferi bozguna uğrayıp dağıldı.`); campEnd(k, C.ph === 's' ? 'lose' : 'back'); continue; }
    if (!C.l.includes(C.c)) C.c = C.l.map(lordById).sort((a, b) => b.power - a.power)[0].id;
    if (!lordCanAttack(k, S) || !kAlive(k)) { // barış oldu ya da yer el değiştirdi: yakında başka hedef varsa oraya döner
      const o = campTargets(k)[0], p = C.l.reduce((a, id) => a + lordById(id).power, 0); if (S.bs && C.l.includes(S.bs)) S.bs = 0;
      if (o && o.d < 450 && p >= o.def * 1.3) { C.sid = o.s.id; if (C.ph === 's') C.ph = 'm'; C.t = 0; for (const id of C.l) lordById(id).tgt = o.s.id; } else campEnd(k, 'off');
      continue;
    }
    const B = lordById(C.c), G = setlOf(C.gs), here = C.l.map(lordById).filter(L => Math.hypot(L.x - (C.ph === 'g' ? G.x : B.x), L.z - (C.ph === 'g' ? G.z : B.z)) < 16), pow = here.reduce((a, L) => a + L.power, 0);
    if (C.ph === 'g') {
      if (here.length < C.l.length && C.t < 135) continue;
      if (here.length < 2 || pow < seatDef(S) * 1.15) { if (C.t >= 135) campEnd(k, 'back'); continue; }
      for (const id of C.l) { const L = lordById(id); if (!here.includes(L)) { L.sfr = 0; L.st = 'idle'; } } C.l = here.map(L => L.id); if (!C.l.includes(C.c)) C.c = C.l[0];
      C.ph = 'm'; C.t = 0;
      for (const sl of [0, 1]) if (C.pl[sl] === 2 && PL(sl).sworn === k) wnews(`📯 Sefer ordusu yola çıktı: hedef ${yerAd(S)}. Oraya yetiş!`, 1);
    } else if (C.ph === 'm') {
      if (C.t > 420) { campEnd(k, 'back'); continue; }
      if (Math.hypot(B.x - S.x, B.z - S.z) > 5.5) continue;
      if ((S.bs && !C.l.includes(S.bs)) || playerBesieging(S)) continue; // sırasını bekler
      if (pow < seatDef(S) * 1.05) { if (tenNews(k, S.owner)) wnews(`📯 ${B.n}, ${yerAd(S)} surlarını güçlü bulup seferi geri çevirdi.`); campEnd(k, 'back'); continue; }
      C.ph = 's'; C.t = 0; C.end = 60; S.bs = B.id;
      for (const p of W.parties) if (p.inS === S.id + 1) wnews(`⚠️ ${names[p.slot]}: kaldığın ${S.name} kuşatılıyor! Garnizonla kapı önünde savunmaya çıkabilirsin.`, 1);
      wnews(`⚔️ ${S.name} kuşatılıyor: ${here.length} lord, ${B.n} komutasında (${KINGDOMS[k].n}).`, S.owner === 0 || S.fief ? 1 : 0);
      if (S.fief) wnews(`⚠️ ${names[S.fief - 1]}: tımarın ${S.name} kuşatılıyor! Yetiş ya da kaybet.`, 1);
      for (const sl of [0, 1]) if (C.pl[sl] && C.pl[sl] !== 3 && PL(sl).sworn === k && !(PL(sl).captive > 0)) { C.end = 130; PL(sl).call = { lid: B.id, sid: S.id, t: CALL_TIME, c: 1 }; }
    } else {
      if (S.bs !== C.c) S.bs = C.c;
      B.t = Math.max(0.5, C.end - C.t);
      for (const sl of [0, 1]) { const p = W.parties[sl]; if (C.pl[sl] && C.pl[sl] !== 3 && PL(sl).sworn === k && !(PL(sl).captive > 0) && Math.hypot(p.x - S.x, p.z - S.z) < 24) { if (!C.ok[sl]) { C.ok[sl] = 1; wnews(`📯 ${names[sl]} sefere yetişti. Kuşatmaya kendin de katılabilirsin; beklersen askerlerin ordunla birlikte hücum eder.`, 1); } } }
      if (C.t >= C.end) campStorm(k, C, B, S, here);
    }
  }
}
// Hücum: bütün lordların (ve yanlarında duran yeminli oyuncunun) gücü birlikte hesaplanır
function campStorm(k, C, B, s, here) {
  const W = worldState, pls = [0, 1].filter(sl => C.ok[sl] && PL(sl).sworn === k && Math.hypot(W.parties[sl].x - s.x, W.parties[sl].z - s.z) < 24 && !(PL(sl).captive > 0));
  const pw = here.reduce((a, L) => a + L.power, 0) + pls.reduce((a, sl) => a + calcRosterPower(W.parties[sl].roster, moraleOf(sl)), 0);
  const allyPow = s.owner === 0 ? callAllyLords(s.x, s.z, 0, k).reduce((a, o) => a + (o.power || 0), 0) : 0, res = autoResolve(pw, seatDef(s) + allyPow), prev = s.owner;
  s.bs = 0;
  if (res.aWins) {
    stormFall(s); const gN = rosterTotal(s.gar || {});
    for (const L of here) { const n = partyCount(L); shrinkRoster(L.roster, beyLoss(L, res.winLoss)); warWear(k, prev, (n - partyCount(L)) * 0.2); lordEco(L).g += L === B ? 200 : 90; L.bx += 8 * gN / here.length + 4 * partyCount(L); }
    for (const sl of pls) shrinkRoster(W.parties[sl].roster, res.winLoss * 0.6);
    setOwner(s, k); ypHasar(s); for (const L of here) leaveGar(L, s, L === B ? 6 : 4); awardSeat(s, B);
    wnews(`🏰 ${s.name} kral seferiyle düştü: ${KINGDOMS[prev].n} kaybetti, ${KINGDOMS[k].n} aldı (${B.n} komutasında ${here.length} lord).`, prev === 0 || pls.length ? 1 : 0);
  } else {
    for (const L of here) { const n = partyCount(L); shrinkRoster(L.roster, beyLoss(L, res.loseLoss * 0.6)); warWear(k, prev, 2 + (n - partyCount(L)) * 0.25); }
    for (const sl of pls) shrinkRoster(W.parties[sl].roster, res.loseLoss * 0.3);
    shrinkRoster(s.gar, beyLoss(beyOf(s), res.winLoss));
    wnews(`🛡️ ${s.name}, ${B.n} komutasındaki kral seferini püskürttü.`, s.owner === 0 || pls.length ? 1 : 0);
  }
  campEnd(k, res.aWins ? 'win' : 'lose');
  for (const L of here) { L.power = calcRosterPower(L.roster, 75); if (partyCount(L) < 3) killLord(L); }
}
// Yer düşerken içerideki oyuncu ve lordlar dışarı çıkar (09'daki tek lord kuşatması da kullanır)
function stormFall(s) {
  for (const p of worldState.parties) if (p.inS === s.id + 1) {
    p.inS = 0; p.noEnter = s.id + 1; [p.x, p.z] = entryPoint(s); p.tx = p.x; p.tz = p.z; p.boost = 15; shrinkRoster(p.roster, 0.4);
    wnews(`🏚️ ${names[p.slot]}: ${s.name} düştü, birliğin kayıp vererek surlardan çıktı.`, 1);
  }
  for (const o of worldState.lords) if (o.inS === s.id + 1) { o.inS = 0; o.st = 'flee'; const h = nearestSeat(o.k, o.x, o.z); o.tgt = h ? h.id : -1; if (!h) o.st = 'idle'; }
}
// Seferdeki lordun yürüyüşü: toplanma yerine gider, sonra komutanın ardından gelir
function stepCampLord(L, dt) {
  const C = campOf(L); if (!C || C.c >= 1000) { L.sfr = 0; L.st = 'idle'; return; }
  const S = setlOf(C.sid), G = setlOf(C.gs), B = lordById(C.c), i = C.l.indexOf(L.id), lead = L.id === C.c; let gx, gz, sp = 9.6;
  L.inS = 0; L.tgt = C.sid; L.tgtL = 0; L.st = lead && C.ph === 's' ? 'siege' : lead && C.ph === 'm' ? 'march' : 'army';
  if (C.ph === 'g' || !B) { const a = i / C.l.length * TAU; gx = G.x + Math.sin(a) * 7; gz = G.z + Math.cos(a) * 7; }
  else if (lead) { gx = S.x; gz = S.z; sp = 8.6; }
  else { const a = C.ph === 's' ? Math.atan2(B.x - S.x, B.z - S.z) + (i - C.l.length / 2) * 0.5 : (B.yaw || 0) + Math.PI + (i - C.l.length / 2) * 0.6, R = C.ph === 's' ? S : B, rr = C.ph === 's' ? 8 : 5 + 0.7 * i; gx = R.x + Math.sin(a) * rr; gz = R.z + Math.cos(a) * rr; sp = 11.5; }
  const d = Math.hypot(gx - L.x, gz - L.z); if (d < (lead && C.ph !== 'g' ? 4.5 : 0.8)) return;
  const [wx, wz] = navTarget(L, gx, gz, dt); navStep(L, wx, wz, sp * terrainSpeed(L.x, L.z, 0.9) * dt); if (d > 1) L.yaw = Math.atan2(wx - L.x, wz - L.z);
}
// Oyuncu seferdeki bir lordla karşılaşırsa yanındakiler de savaşa girer: askerler geçici olarak tek orduda birleşir, savaştan sonra paylaşılır
function campJoin(L) {
  if (!L || !L.sfr || L.bor) return;
  const ms = campMates(L, 18); if (ms.length < 2) return;
  L.bor = {}; const all = createEmptyRoster();
  for (const o of ms) { L.bor[o.id] = { ...o.roster }; for (const t in o.roster) all[t] = (all[t] || 0) + (o.roster[t] || 0); if (o !== L) { o.roster = createEmptyRoster(); o.power = 0; } }
  L.roster = all; L.power = calcRosterPower(all, 75);
}
function campSplit(L) {
  const b = L.bor; L.bor = 0; const ids = Object.keys(b).map(Number), tot = {}, left = { ...L.roster };
  for (const id of ids) for (const t in b[id]) tot[t] = (tot[t] || 0) + (b[id][t] || 0);
  for (const id of ids) {
    const o = lordById(id); if (!o) continue;
    if (L.dead) { if (o !== L && !o.dead) { o.roster = createEmptyRoster(); killLord(o); } continue; } // ordu dağıldı
    const r = createEmptyRoster(); for (const t in b[id]) r[t] = Math.min(b[id][t] || 0, Math.round((left[t] || 0) * (b[id][t] || 0) / Math.max(1, tot[t])));
    o.roster = r; o.power = calcRosterPower(r, 75); if (partyCount(o) < 3) killLord(o);
  }
}
// ---- Oyuncunun köy yağması ----
const YAG_DAYS = 5, YAG_MIN = 10;
function yagErr(slot, s) {
  const ps = PL(slot), d = worldState.day || 0;
  if (!s || s.type !== 'village' || s.owner === 0 || s.fief || s.id === 7) return 'Bu köy yağmalanamaz.';
  if (rbAl(s.owner)) return 'Asilerin köyüne dokunamazsın.'; // 2.2.0
  if (tenSide(slot) === s.owner) return 'Bağlı olduğun krallığın köyüne dokunamazsın.';
  if (s.raid > 0) return 'Köyde alınacak bir şey kalmamış.';
  if (partyCount(worldState.parties[slot]) < YAG_MIN) return `En az ${YAG_MIN} asker gerekir.`;
  return (ps.yag || 0) > d ? `Askerlerin yorgun; ${ps.yag - d} gün bekle.` : '';
}
const yagAsk = s => `Köyün parası ve erzağı senin olur. Buna karşılık köy ve ${KINGDOMS[s.owner].n} lordları sana kızar, ünün 3 düşer. ${hostileToPlayer(s.owner, mySlot()) ? 'Düşmanın savaştan biraz daha yorulur.' : 'İki taraf arasında gerginlik artar; bu yüzden savaş çıkabilir.'} Emin misin?`;
function doYagma(slot, s, notify) {
  const e = yagErr(slot, s); if (e) return notify('🚫 ' + e);
  const ps = PL(slot), p = worldState.parties[slot], k = s.owner, hos = hostileToPlayer(k, slot), n0 = partyCount(p), g = 70 + Math.round(Math.random() * 60), B = plcLord(s);
  s.raid = raidT(s, 100); s.stock = 0; s.pool = []; ps.yag = (worldState.day || 0) + YAG_DAYS;
  shrinkRoster(p.roster, Math.random() * 0.06); pruneTxp(p);
  ps.gold += g; const f = addFood(slot, 15, 'th'); ps.renown = Math.max(0, ps.renown - 3);
  addSRel(s, -60); addKRel(slot, k, hos ? -3 : -8); addRel(slot, KING_ID(k), hos ? -2 : -10); if (B) addRel(slot, B.id, -12);
  if (hos) { warWear(k, worldState.kw[k] ? 0 : tenSide(slot), 4); if (worldState.kw[k]) warNote(k, 'won', 0.5); } else addTenPl(slot, k, 40, 'koy', whyKoy(s));
  cmpMood(slot, 'yag');
  const n = n0 - partyCount(p); wnews(`🔥 ${names[slot]}, ${yerAd(s)} köyünü yağmaladı: +${g}🪙${f ? `, +${f} erzak` : ''}${n ? `, ${n} asker öldü` : ''}.${hos ? '' : ` ${KINGDOMS[k].n} ile gerginlik arttı.`}`.replace('Köyü köyünü', 'Köyü\'nü'), 1);
  lastRenderedSettleKey = '';
}
// ---- Ulak pencereleri: sefer çağrısı, komutanlık, özür parası ----
const defTxt = s => { const p = garPow(s); return p < 260 ? 'savunması zayıf' : p < 520 ? 'savunması orta' : 'savunması güçlü'; };
function sefTalkView(ms, o) {
  const ps = PL(ms), btn = [], K = KINGS[o.k]; let text = '', role = 'Kral seferi', title = '📯 Kralın ulağı';
  if (o.ty === 'sef') {
    const s = setlOf(o.sid), g = setlOf(o.gs);
    text = `“${K.n} sefer açtı! ${o.cn} komutasında ${o.n} lord ${yerAd(g)} önünde toplanıyor; hedef ${yerAd(s)}. Hükümdarın seni de bekliyor. Kuşatma başlayınca surların önünde olmalısın.”`;
    btn.push(['⚔️ Katılacağım', 'yes', false, 'btn primary'], ['🙇 Gelemem', 'no', false, '', { q: '“Kral buna gücenir, efendim. Yine de gelmeyecek misin?”' }]);
  } else if (o.ty === 'sefk') {
    text = `“${K.n} yeni bir sefer açıyor ve komutayı sana veriyor! Lordlar senin sancağının altında yürüyecek. Yirmi beş günün var. Hangi surlara gidelim?”`;
    for (const id of o.ts) { const s = setlOf(id); if (s && lordCanAttack(o.k, s)) btn.push([`${s.type === 'city' ? '🏛️' : '🏰'} ${yerAd(s)} (${defTxt(s)})`, 't' + id, false, 'btn primary']); }
    btn.push(['✖️ Başkası komuta etsin', 'no', false]);
  } else {
    title = `✉️ ${KINGDOMS[o.k].n} elçisi`; role = 'Özür parası';
    text = `“${K.n} adına geldim. ${cap1(o.why)} yüzünden sabrımız tükendi. ${o.g} dinar özür parası öde, bu işi unutalım. Yoksa kılıçlar konuşur.”`;
    btn.push([`🪙 Öde (${o.g})`, 'yes', false, 'btn primary', ps.gold < o.g ? { no: '“Kesende o kadar altın yok.”' } : null], ['✊ Ödemem', 'no', false, 'btn danger', { q: '“Bu, savaş demektir. Son sözün bu mu?”' }]);
  }
  return { title, role, text, btn };
}
function sefTalk(slot, o, a, say) {
  const W = sefInit(), ps = PL(slot), C = W.cmp[o.k], K = KINGS[o.k];
  if (o.ty === 'sef') {
    if (!C || C.sid !== o.sid || ps.sworn !== o.k) return say('Ulak: “Haber geç ulaşmış; o sefer artık yok.”');
    if (a === 'yes') { C.pl[slot] = 2; return say(`Ulak: “Seni aralarında görmek orduyu sevindirecek.” (${yerAd(setlOf(C.gs))} önünde buluş ya da doğrudan ${yerAd(setlOf(C.sid))} önüne git)`); }
    C.pl[slot] = 3; addRel(slot, KING_ID(o.k), -6); return say(`Ulak: “Kralıma iletirim.” (kralın bakışı −6)`);
  }
  if (o.ty === 'sefk') {
    W.cmpA[o.k] = 0; const id = a[0] === 't' ? +a.slice(1) : -1;
    if (id >= 0 && o.ts.includes(id)) { const n = campLead(slot, o.k, id); if (n) return say(`Ulak: “Emrin olur, komutan! ${n} lord yola çıktı, ${yerAd(setlOf(id))} için seni bulacaklar.”`); campLaunch(o.k); return say('Ulak: “Lordlar şu an toplanamıyor; kral başka bir yol bulacak.”'); }
    campLaunch(o.k); return say(`Ulak: “${K.n} başka bir komutan seçecek.”`);
  }
  const T = tenOf(0, o.k); T.q = 0;
  if (W.kw[o.k]) return say('Elçi: “Artık çok geç; savaş başladı.”');
  if (a === 'yes') { if (ps.gold < o.g) { T.q = (W.day || 0) + 2; return say('Elçi: “Kesen boş. İki gün daha beklerim.”'); } ps.gold -= o.g; T.v = 20; T.c = {}; addRel(slot, KING_ID(o.k), 4); return say('Elçi: “Mesele kapanmıştır.” (gerginlik düştü)'); }
  warOnPl(o.k, T); return say('Elçi atını çevirip uzaklaştı: “O hâlde savaş meydanında görüşürüz!”');
}
// ---- Ekran metinleri ----
const tireTxt = v => v >= WORN ? 'bitkin' : v >= TIRED ? 'yorgun' : v >= 30 ? 'yoruluyor' : 'dinç';
const tireCol = v => v >= TIRED ? 'var(--kir)' : v >= 30 ? 'var(--sari)' : 'var(--green)';
const dLine = t => `<div style="font-size:12px;margin-top:3px">${t}</div>`;
const tBar = (v, c) => `<span class="tbar"><i style="width:${Math.round(v)}%;background:${c}"></i></span>`;
// Krallık sayfası: süren savaşlar (sebep, gün, yorgunluk), ateşkesler, gerginlikler ve sefer
function dipLines(k) {
  const W = sefInit(), d = W.day || 0, ms = mySlot(), out = [];
  for (const o of ksLive()) if (o !== k && atWar(k, o)) {
    const R = wrOf(k, o); out.push(dLine(`⚔️ <b>${KINGDOMS[o].n}</b> ile savaşta (${Math.max(1, d - R.d)} gündür). Sebep: ${R.why}.<br>Yorgunluk: ${tBar(R.y[k], tireCol(R.y[k]))} <span style="color:${tireCol(R.y[k])}">${tireTxt(R.y[k])}</span> · karşı taraf ${tBar(R.y[o], tireCol(R.y[o]))} <span style="color:${tireCol(R.y[o])}">${tireTxt(R.y[o])}</span>`));
  }
  if (!out.length) out.push(dLine('🕊️ Şu an başka bir krallıkla savaşta değil.'));
  const tr = ksLive().filter(o => o !== k && !atWar(k, o) && truceLeft(k, o) > 0).map(o => `${KINGDOMS[o].n} (${truceLeft(k, o)} gün)`); if (tr.length) out.push(dLine('🤝 Ateşkes: ' + tr.join(', ')));
  for (const o of [0, ...AI_KS]) { const T = o !== k && !atWar(k, o) && W.ten[pkOf(k, o)]; if (!T || T.v < TEN_SHOW) continue; const w = tenWhy(T); out.push(dLine(`😠 <b>${KINGDOMS[o].n}</b> ile gerginlik ${tBar(T.v, T.v >= 70 ? 'var(--kir)' : 'var(--sari)')}${T.v >= 70 ? ' <span style="color:var(--kir)">savaşın eşiğinde</span>' : ''}${w ? ` · ${w[0]}` : ''}`)); }
  const C = W.cmp[k]; if (C && PL(ms).sworn === k) { const B = campCmd(C), s = setlOf(C.sid); out.push(dLine(`📯 Kral seferi: komutan <b>${B ? B.n : '?'}</b>, ${C.l.length} lord, hedef ${yerBag(s)} (${campPh(C)})`)); }
  return out.join('');
}
const campPh = C => C.ph === 'g' ? 'toplanıyor' : C.ph === 'm' ? 'yolda' : C.ph === 's' ? 'kuşatıyor' : `${Math.max(0, C.end - (worldState.day || 0))} gün kaldı`;
// Görev listesi satırı
function campQuest(ms) {
  const k = PL(ms).sworn, C = k && (worldState.cmp || [])[k]; if (!C) return null; const s = setlOf(C.sid);
  if (C.c === 1000 + ms) return ['z' + C.d, '📯 Sefer komutanı sensin', `${yerBag(s)} alınmalı. ${C.l.length} lord ordunla yürüyor. Kalan süre: ${Math.max(0, C.end - (worldState.day || 0))} gün`];
  if (C.c >= 1000 || C.pl[ms] !== 2) return null;
  const B = campCmd(C), g = setlOf(C.gs); return ['z' + C.d + C.ph, '📯 Kral seferi', C.ph === 'g' ? `${B ? B.n : 'Komutan'} orduyu ${yerBag(g)} önünde topluyor. Hedef: ${yerBag(s)}` : C.ph === 'm' ? `Ordu ${yerBag(s)} üstüne yürüyor. Kuşatmaya yetiş.` : `${yerBag(s)} kuşatmada! Surların önünde ol ya da hücuma katıl.${C.ok[ms] ? ' ✅ Yetiştin.' : ''}`];
}
// Hancının ağzından: süren savaşlar, sebepleri ve kopmak üzere olanlar
function rumorTxt() {
  const W = sefInit(), a = [], t = [];
  for (const x of AI_KS) for (const y of ksLive()) if (x < y) { if (atWar(x, y)) { const R = wrOf(x, y); a.push(`${KINGDOMS[x].n} ile ${KINGDOMS[y].n} savaşıyor; sebebi ${R.why}${Math.max(R.y[x], R.y[y]) >= TIRED ? '. İkisi de savaştan bıkmış' : ''}`.replace('İkisi de savaştan', Math.min(R.y[x], R.y[y]) >= TIRED - 20 ? 'İkisi de savaştan' : `${KINGDOMS[R.y[x] > R.y[y] ? x : y].n} savaştan`)); } else { const T = W.ten[pkOf(x, y)], w = tenWhy(T); if (T && T.v >= 60 && w) t.push(`${KINGDOMS[x].n} ile ${KINGDOMS[y].n} arasında kılıçlar çekilmek üzere: ${w[0]}`); } }
  return [...(a.length ? a : ['Krallıklar arasında şimdilik barış var']), ...t].map(q => `“${q}.”`).join('<br>');
}
// ---- Misafire giden özet ve kayıt ----
function sefSnap() {
  const W = sefInit(), t = {}, w = {};
  for (const k in W.ten) if (W.ten[k].v >= TEN_SHOW) t[k] = { v: Math.round(W.ten[k].v), w: tenWhy(W.ten[k]) };
  for (const k in W.wr) { const R = W.wr[k], y = {}; for (const q in R.y) y[q] = Math.round(R.y[q]); w[k] = { ...R, y }; }
  return { t, w, r: W.tr2, c: W.cmp.map(C => C ? { ...C, t: Math.round(C.t) } : 0) };
}
function sefApply(q) { if (q) Object.assign(worldState, { ten: q.t, wr: q.w, tr2: q.r, cmp: q.c }); }
const sefSave = W => { sefInit(W); return { ten: W.ten, wr: W.wr, tr2: W.tr2, cmp: W.cmp, cmpN: W.cmpN, cmpA: W.cmpA }; };
function sefLoad(q, swapped) {
  const W = worldState; q = q || {}; Object.assign(W, { ten: q.ten || {}, wr: q.wr || {}, tr2: q.tr2 || {}, cmp: q.cmp || 0, cmpN: q.cmpN || 0, cmpA: q.cmpA || 0 }); sefInit(W);
  for (const L of W.lords) L.sfr = 0;
  for (const k of AI_KS) {
    const C = W.cmp[k]; if (!C) continue; if (swapped) { C.pl.reverse(); C.ok.reverse(); if (C.c >= 1000) C.c = 2001 - C.c; }
    C.l = C.l.filter(id => { const L = lordById(id); return L && L.k === k; }); if (!setlOf(C.sid)) { W.cmp[k] = 0; continue; }
    if (C.c < 1000) { if (C.ph === 's') { C.ph = 'm'; C.t = 0; } for (const id of C.l) lordById(id).sfr = k; }
  }
}
