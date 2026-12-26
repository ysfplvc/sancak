// ---------- 1.99.0: DİVAN — TALEPLER, OYLAMA VE TOPRAKSIZ LORDA MAAŞ ----------
// Her krallığın kralı ilkbaharda ve sonbaharda birer kez lordlarını toplar (1.99.1); gündemde en çok üç madde olur, her maddede iki ya da üç seçenek vardır.
//   W.dvn : { n: [krallık → sonraki divan günü], s: [krallık → açık divan], sk: oyuncunun üst üste atladığı divan,
//             tx: [krallık → vergi 0 düşük / 1 olağan / 2 ağır], tg: [krallık → divanın seçtiği sefer hedefi], lg: { krallık: [son kararlar] } }
//   açık divan { k, d, end, ph: 'sec' (kral oyuncu gündemi seçiyor) | 'oy' | 'son', rq: [talepler], it: [maddeler] }
//   madde { ty: sav|bar|ver|top|sef|taz, o|v|sid|c|L, by: isteyen (lord kimliği, 1000 + oyuncu, -1 kral), vt: [[lord, seçenek, ağırlık]], pv: [oyuncu → [seçenek, ek oy]], kp: kralın gönlü, r: { d, w, ov, tx } }
//   ps.dvT : krala iletilen talep { a: kod, d: varış günü, st: 0 yolda | 1 gündemde | 2 geri çevrildi, m }
//   L.taz : topraksız lordun maaşı (0 yok · 1 / 2 ödeyen oyuncu · 9 kendi kralı), L.tzx: ödenemeyen gün
const DVN_WARN = 8, DVN_OPEN = 8, DVN_MAX = 3, DVN_HOLD = 12;
const DVN_INF = [[0, 0], [10, 2], [25, 4], [50, 7]]; // harcanan nüfuz → ek oy
const TAZ_DAY = 3, TAZ_CUT = 12;
const FIEF_TAX = [1.15, 1, 0.85], KING_TAX = [0.1, BEY_TAX, 0.3];
// Sıradaki divan günü: d gününden sonraki ilk ilkbahar ya da sonbahar; her krallık mevsimin başka gününde toplanır
const dvnNext = (k, d) => { const P = SEASON_DAYS * 2, o = 3 + k * 2; return o + P * Math.max(0, Math.floor((d - o) / P) + 1); };
const dvnLater = (k, d) => seasonIdx(d + 5) % 2 ? dvnNext(k, d) : d + 5; // bugün toplanamadı: mevsim bitmeden yeniden dene
const dvnSea = d => ['ilkbahar', 'yaz', 'sonbahar', 'kış'][seasonIdx(d)];
function dvnInit(W = worldState) {
  if (!W.dvn || !Array.isArray(W.dvn.n)) W.dvn = { v: 2, n: kArr(0), s: kArr(0), sk: 0, tx: kArr(1), tg: kArr(-1), lg: {} };
  return W.dvn;
}
const kingTax = k => k > 0 ? KING_TAX[dvnInit().tx[k]] ?? BEY_TAX : BEY_TAX; // lordların krala verdiği pay
const fiefTax = s => s.owner > 0 ? FIEF_TAX[dvnInit().tx[s.owner]] ?? 1 : 1;
// ---- Kimler var ----
const dvnKing = k => k ? -1 : realmReal() ? activeSlots().find(sl => !PL(sl).sworn) ?? -1 : -1; // kral olan oyuncu
const dvnMem = k => activeSlots().filter(sl => !(PL(sl).captive > 0) && (k ? PL(sl).sworn === k : realmReal() && !PL(sl).sworn && sl !== dvnKing(k))); // oy kullanan oyuncular
const dvnLords = k => (k ? worldState.lords.filter(L => L.k === k && !L.cu && L.id !== KARA_BEY) : realmLords()).filter(L => !L.pr);
const dvnW = L => 1 + (estOf(L).length ? 1 : 0) + (landsOf(L).length ? 1 : 0); // toprağı olanın sözü ağırdır
const dvnPW = (k, sl) => { const f = fiefsOf(sl); return k ? 1 + (f.length ? 1 : 0) + (f.some(isSeat) ? 1 : 0) : 3; };
const dvnLoyal = (k, L) => k ? lordKr(L) : Math.max(...activeSlots().map(sl => lrel(sl, L.id)));
const dvnGone = (k, L, d) => { if (k) addKr(L, d); else for (const sl of activeSlots()) if (!PL(sl).sworn) addRel(sl, L.id, d); };
const dvnAd = id => id >= 1000 ? names[id - 1000] : (lordById(id) || { n: '?' }).n;
const dvnHold = (k, s) => { if (k === RB) return false; const D = dvnInit(), g = D.n[k] - (worldState.day || 0), S = D.s[k]; if (S && S.it.some(it => it.ty === 'top' && it.sid === s.id && !it.r) || dvnMem(k).some(sl => { const T = PL(sl).dvT; return T && T.st === 1 && String(T.a).startsWith(`top:${s.id}:`); })) return true; return isSeat(s) && g >= 0 && g <= DVN_HOLD && dvnMem(k).length > 0; }; // yeni alınan kale divanı bekler
// ---- Maddeler ----
const dvnFronts = k => k ? frontsOf(k) : AI_KS.filter(o => worldState.kw[o]).length;
const dvnTen = (k, o) => tenOf(k, o);
const dvnWarOk = (k, o) => o > 0 && o !== k && kAlive(o) && !(k ? atWar(k, o) || truceLeft(k, o) > 0 : worldState.kw[o] || worldState.truce[o] > 0 || hasPact(o) || hasAlly(o) || activeSlots().some(sl => tenSide(sl) === o));
const dvnPeaceT = o => (worldState.offer || [])[o] ? 'offer' : (peaceTerms(o).find(t => t.ok && t.id !== 'trib') || {}).id || '';
const dvnPeaceOk = (k, o) => k ? atWar(k, o) && !(storyWar(k) && AI_KS.filter(q => atWar(k, q)).length < 2) && !(storyWar(o) && AI_KS.filter(q => atWar(o, q)).length < 2) : !!worldState.kw[o] && !!dvnPeaceT(o);
const dvnPlaces = k => k ? [...openPlaces(k), ...keptVils(k)] : SETTLEMENTS.filter(s => s.owner === 0 && !isSeat(s) && !s.fief && !s.bs && !plcLord(s) && s.id !== 7);
const dvnTargets = k => campTargets(k).slice(0, 3).map(o => o.s.id);
const dvnTazOk = (k, L) => !!L && L.k === k && !L.cu && !L.pr && L.npc === undefined && L.id !== KARA_BEY && !L.taz && !estOf(L).length;
function dvnLive(k, it) { // madde hâlâ geçerli mi
  if (it.ty === 'sav') return dvnWarOk(k, it.o);
  if (it.ty === 'bar') return dvnPeaceOk(k, it.o);
  if (it.ty === 'ver') return (k ? dvnInit().tx[k] : law().tax) !== it.v;
  if (it.ty === 'top') { const s = setlOf(it.sid); return !!s && s.owner === k && !s.fief && !plcLord(s) && it.c.some(id => id < 0 ? 0 : id >= 1000 ? k ? PL(id - 1000).sworn === k : 0 : (lordById(id) || {}).k === k); }
  if (it.ty === 'sef') return !(k && worldState.cmp[k]) && it.c.some(id => { const s = setlOf(id); return s && lordCanAttack(k, s); });
  return dvnTazOk(k, lordById(it.L));
}
const dvnOps = it => it.ty === 'top' || it.ty === 'sef' ? it.c.length : 2;
// Lordun bir maddedeki seçeneklere verdiği değer (en yükseği oyudur)
function dvnScore(k, L, it) {
  const W = worldState, p = perOf(L), h = homeOf(L), poor = !estOf(L).length, loyal = dvnLoyal(k, L), sl = it.by >= 1000 ? it.by - 1000 : -1, fr = sl >= 0 ? lrel(sl, L.id) * 0.35 : it.by >= 0 && zyPair(L.id, it.by) ? -14 : 0; // 2.0.0: küs olduğu lordun isteğine karşı çıkar
  const P = a => a[p] || 0, near = o => h && kingdomSeats(o).some(s => Math.hypot(s.x - h.x, s.z - h.z) < 260) ? 1 : 0;
  if (it.ty === 'sav') {
    const T = dvnTen(k, it.o), w = tenWhy(T), pk0 = k ? kingdomPower(k) : realmPower(), po = Math.max(1, kingdomPower(it.o));
    const y = (T.v - 62) * 0.5 + P({ hirsli: 16, onurlu: w && w[1] === k ? 10 : -12, acgozlu: -5 }) + clamp((pk0 / po - 1) * 25, -25, 20) - 20 * dvnFronts(k) + (poor ? 8 : 0) - near(it.o) * 6 + fr; return [y, -y];
  }
  if (it.ty === 'bar') {
    const R = k ? wrOf(k, it.o) : null, tired = R ? R.y[k] : 45 - warScore(it.o) * 0.3, pk0 = k ? kingdomPower(k) : realmPower(), po = kingdomPower(it.o);
    const y = (tired - (k ? 38 : 45)) * 0.6 + P({ hirsli: -14, onurlu: 2, acgozlu: 7 }) + 14 * (dvnFronts(k) - 1) + clamp((po / Math.max(1, pk0) - 1) * 20, -15, 20) + near(it.o) * 6 - (poor ? 6 : 0) + fr; return [y, -y];
  }
  if (it.ty === 'ver') {
    const cur = k ? dvnInit().tx[k] : law().tax, n = estOf(L).length; let y = Math.min(24, n * 8) - 10 + P({ acgozlu: 12, onurlu: 3 }) - loyal * 0.2 - (poor ? 4 : 0);
    if (it.v > cur) y = -y + (dvnFronts(k) ? 10 : 0) + loyal * 0.2; y += fr; return [y, -y];
  }
  if (it.ty === 'top') {
    const s = setlOf(it.sid), who = capRec(s);
    return it.c.map(id => {
      if (id < 0) return loyal * 0.3 - (poor ? 18 : 4);
      if (id === L.id) return 70;
      if (id >= 1000) { const a = id - 1000; return lrel(a, L.id) * 0.8 - 6 + (fiefsOf(a).length ? 0 : 8) + (who === id ? P({ onurlu: 26, hirsli: 14, acgozlu: 8 }) : 0) + Math.min(20, PL(a).vm || 0) * 0.5; }
      const O = lordById(id); if (!O) return -99;
      return (zyPair(L.id, id) ? -24 : 0) + (estOf(O).length ? -4 : P({ onurlu: 16, hirsli: 2, acgozlu: 5 })) + (who === id ? P({ onurlu: 26, hirsli: 14, acgozlu: 8 }) : 0) + (p === 'hirsli' ? (O.power || 0) / 22 : p === 'acgozlu' ? Math.min(14, (O.g || 0) / 70) : 0) + Math.min(12, (O.mr || 0)) + (it.by >= 1000 && it.c[0] === id ? fr : 0);
    });
  }
  if (it.ty === 'sef') return it.c.map((id, i) => { const s = setlOf(id), def = seatDef(s), d = h ? Math.hypot(h.x - s.x, h.z - s.z) : 300; return (s.type === 'city' ? P({ hirsli: 16, acgozlu: 13, onurlu: 2 }) : 0) - def / (p === 'onurlu' ? 45 : 75) - d / 60 + (i === 0 ? fr : 0); });
  if (it.L === L.id) return [80, -80];
  const O = lordById(it.L), y = 3 + P({ onurlu: 15, hirsli: -4, acgozlu: -11 }) + (poor ? 12 : 0) + (k ? 0 : loyal * 0.1) + fr + ((O && O.mr) || 0) * 0.5; return [y, -y];
}
// Kralın kendi gönlü (yalnız bilgisayarın krallarında)
function dvnKingP(k, it) {
  const W = worldState, p = kPers(k), P = (a, b, c) => p === 'savasci' ? a : p === 'tuccar' ? b : c, g = W.ktr[k] || 0;
  if (it.ty === 'sav') { const y = (dvnTen(k, it.o).v - 50) * 0.4 + P(18, -18, kingdomPower(k) < kingdomPower(it.o) ? -16 : 2) - 20 * dvnFronts(k); return [y, -y]; }
  if (it.ty === 'bar') { const R = wrOf(k, it.o), y = ((R ? R.y[k] : 40) - 50) * 0.6 + P(-14, 14, 0) + 14 * (dvnFronts(k) - 1); return [y, -y]; }
  if (it.ty === 'ver') { const y = clamp((g - 900) / 60, -20, 20) * (it.v > dvnInit().tx[k] ? -1 : 1); return [y, -y]; }
  if (it.ty === 'top') return it.c.map(id => id < 0 ? P(-14, 6, -2) : id >= 1000 ? kingOpinion(id - 1000, k) * 0.45 : lordKr(lordById(id) || {}) * 0.3 + Math.min(16, (lordById(id) || {}).mr || 0) + (estOf(lordById(id) || {}).length ? 0 : 6));
  if (it.ty === 'sef') return it.c.map((id, i) => 8 - i * 6);
  const y = (g > 600 ? 12 : g > 250 ? 2 : -14) + P(-4, 0, 3); return [y, -y];
}
const argMax = a => a.reduce((b, v, i) => v > a[b] ? i : b, 0);
// Lordların istekleri: her olası maddeyi en çok isteyen lord getirir
function dvnWishes(k, max) {
  const Ls = dvnLords(k), W = worldState, D = dvnInit(), out = []; if (Ls.length < 2) return out;
  const best = (it, f) => { let b = null, bv = -1e9; for (const L of Ls) { const v = f(dvnScore(k, L, it), L) + Math.random() * 8; if (v > bv) { bv = v; b = L; } } return [b, bv]; };
  const add = (it, v) => out.push([it, v]);
  for (const o of AI_KS) {
    if (dvnWarOk(k, o) && dvnTen(k, o).v >= (k ? 58 : 25) && bordOf(k, o).near > 0 && dvnFronts(k) < (k ? 1 : 2)) { const it = { ty: 'sav', o }, [L, v] = best(it, s => s[0]); if (v > 0) add({ ...it, by: L.id }, v); }
    if (o !== k && dvnPeaceOk(k, o) && !(k && (W.day || 0) - wrOf(k, o).d < 12)) { const it = { ty: 'bar', o }, [L, v] = best(it, s => s[0]); if (v > 0) add({ ...it, by: L.id }, v + 6); }
  }
  const cur = k ? D.tx[k] : law().tax;
  if (cur > 0 && !(k && cur === 1 && Math.random() < 0.5)) { const it = { ty: 'ver', v: cur - 1 }, [L, v] = best(it, s => s[0]); if (v > 4) add({ ...it, by: L.id }, v * 0.7); }
  if (k && ((cur < 2 && (W.ktr[k] || 0) < 300) || (!cur && Math.random() < 0.6))) add({ ty: 'ver', v: cur + 1, up: 1, by: -1 }, 24);
  const poor = Ls.filter(L => !estOf(L).length).sort((a, b) => (b.mr || 0) - (a.mr || 0) || a.id - b.id), used = [];
  const pls = dvnPlaces(k);
  for (const s of pls.slice(0, 2)) { // toprak: isteyen lord ve en güçlü rakibi
    const seat = isSeat(s); if (!poor.length && !seat && k) continue;
    const c = (poor.length && !seat ? poor : Ls.slice().sort((a, b) => ((capRec(s) === b.id) - (capRec(s) === a.id)) || (b.mr || 0) - (a.mr || 0) || estVal(a) - estVal(b))).filter(L => !used.includes(L.id) && L.npc === undefined).slice(0, 2); if (!c.length) continue;
    used.push(c[0].id); add({ ty: 'top', sid: s.id, c: [...c.map(L => L.id), -1], by: c[0].id }, seat ? 60 : 30 + (c[0].mr || 0) * 0.5);
  }
  const tg = k && (W.cmp[k] || !AI_KS.some(o => atWar(k, o))) ? [] : dvnTargets(k);
  if (tg.length > 1) { const it = { ty: 'sef', c: tg }, [L] = best(it, s => Math.max(...s)); add({ ...it, by: L.id }, 22); }
  for (const L of poor) if (dvnTazOk(k, L) && !used.includes(L.id)) { add({ ty: 'taz', L: L.id, by: L.id }, 14 + Math.random() * 12); if (out.filter(o => o[0].ty === 'taz').length > (k ? 0 : 1)) break; }
  out.sort((a, b) => b[1] - a[1]); const res = [], n = {};
  for (const [it] of out) { const lim = k ? 1 : it.ty === 'top' || it.ty === 'taz' ? 2 : 1; if (res.length >= max || (n[it.ty] || 0) >= lim) continue; n[it.ty] = (n[it.ty] || 0) + 1; res.push(it); }
  return res;
}
// Lordlar oyunu verir, kralın gönlü belirlenir
function dvnVotes(k, it) {
  it.vt = dvnLords(k).map(L => [L.id, argMax(dvnScore(k, L, it).map(v => v + (Math.random() - 0.5) * 12)), dvnW(L)]); it.pv = [0, 0]; it.r = 0;
  if (k) it.kp = argMax(dvnKingP(k, it));
  return it;
}
function dvnTally(k, it) {
  const t = Array(dvnOps(it)).fill(0); for (const [, o, w] of it.vt || []) t[o] += w;
  (it.pv || []).forEach((v, sl) => { if (v) t[v[0]] += dvnPW(k, sl) + v[1]; }); return t;
}
// ---- Kararın uygulanması: sonucu anlatan cümleyi döndürür ----
function dvnApply(k, it, i, ks) {
  const W = worldState, D = dvnInit(), d = W.day || 0, note = m => ev(['k', m]);
  if (it.ty === 'sav') {
    if (i) return 'Barış sürüyor.';
    if (k) startWar(k, it.o, (tenWhy(dvnTen(k, it.o)) || ['divanda alınan karar'])[0]); else handleDip(ks, 'war', it.o, 'brk');
    return `${KINGDOMS[it.o].n} ile savaş başladı.`;
  }
  if (it.ty === 'bar') {
    if (i) return 'Savaş sürüyor.';
    if (!k) { const x = dvnPeaceT(it.o); W.dipCd[it.o] = 0; handleDip(ks, x === 'offer' ? 'offer' : 'peace', it.o, x); return W.kw[it.o] ? 'Elçi eli boş döndü.' : `${KINGDOMS[it.o].n} ile barış yapıldı.`; }
    const R = wrOf(k, it.o), p = 0.3 + (R.y[it.o] || 0) / 120 + (kingdomPower(k) > kingdomPower(it.o) ? 0.15 : 0) - (kPers(it.o) === 'savasci' ? 0.12 : 0);
    if (Math.random() < p) { makePeace(k, it.o, null); return `${KINGDOMS[it.o].n} ile barış yapıldı.`; }
    if ((W.ktr[k] || 0) >= 400 && Math.random() < 0.6) { makePeace(k, it.o, { g: 250 }); return `${KINGDOMS[it.o].n} ile barış yapıldı; hazineden 250🪙 ödendi.`; }
    return `Elçi gitti ama ${KINGDOMS[it.o].n} barışı kabul etmedi.`;
  }
  if (it.ty === 'ver') {
    if (i) return 'Vergi olduğu gibi kaldı.';
    const up = it.v > (k ? D.tx[k] : law().tax);
    if (k) { D.tx[k] = it.v; for (const L of dvnLords(k)) if (estOf(L).length) addKr(L, up ? -5 : 5); }
    else { W.law = { ...law(), tax: it.v, cd: d + LAW_CD }; wnews(`📜 ${KINGDOMS[0].n} divanda yeni vergiyi kabul etti: ${LAWS.tax.o[it.v][0]} (${LAWS.tax.o[it.v][1]}).`, 1); }
    return `${LAWS.tax.o[it.v][0]} kabul edildi.`;
  }
  if (it.ty === 'top') {
    const s = setlOf(it.sid), id = it.c[i]; if (id < 0) { if (k) s.bey = -2; return k ? `${yerAd(s)} kralda kaldı.` : `${yerAd(s)} kimseye verilmedi.`; }
    if (id >= 1000) { const sl = id - 1000; s.fief = sl + 1; s.bey = -1; PL(sl).vm = r2((PL(sl).vm || 0) / 2); wnews(`👑 Divan kararıyla ${yerAd(s)}, ${names[sl]} adlı lordun oldu!`, 1); }
    else {
      const L = lordById(id); if (!L || L.k !== k) return 'Toprağı isteyen lord artık burada değil.';
      if (!k) { const e = giveVil(ks, s, L); if (e) return e; }
      else { s.bey = L.id; const h = homeOf(L); if (h && (isSeat(s) || !SETTLEMENTS.some(x => x.id === L.home && x.owner === k))) L.home = h.id; addKr(L, isSeat(s) ? 14 : 8); L.mr = r2((L.mr || 0) / 2); }
      const riv = it.c.find((q, j) => j !== i && q >= 0 && q < 1000 && it.vt.some(v => v[0] === q)); if (riv !== undefined && Math.random() < 0.4) zyKus(riv, id, `${yerAd(s)} yüzünden`); // 2.0.0: toprağı kaptıran küser
      if (it.by >= 1000) addRel(it.by - 1000, L.id, 10); // toprağı ona sen istedin
    }
    return `${yerAd(s)} ${dvnAd(id)} adlı lorda verildi.`;
  }
  if (it.ty === 'sef') {
    const s = setlOf(it.c[i]); if (k) { D.tg[k] = s.id; W.cmpN[k] = Math.min(W.cmpN[k] || 1e9, d + 2 + Math.floor(Math.random() * 3)); return `Yeni seferin hedefi ${yerAd(s)}.`; }
    const n = dvnArmy(ks, it, i, s); return n ? `Hedef ${yerAd(s)}. ${n} lord nüfuz istemeden ordunla yürüyecek.` : `Hedef ${yerAd(s)}. Şu an yola çıkabilecek lord yok.`;
  }
  const L = lordById(it.L); if (i) return `${L.n} için maaş bağlanmadı.`;
  L.taz = k ? 9 : ks + 1; L.tzx = 0; if (it.by >= 1000) addRel(it.by - 1000, L.id, 8);
  return `${L.n} artık mevsimde ${TAZ_DAY * SEASON_DAYS}🪙 maaş alacak.`;
}
// Kral oyuncu: seferi destekleyen lordlar bedelsiz orduya katılır
function dvnArmy(ks, it, i, s) {
  const p = worldState.parties[ks], ps = PL(ks); if (!armyOk(ks) || ps.captive > 0) return 0;
  const ls = it.vt.filter(v => v[1] === i).map(v => lordById(v[0])).filter(L => L && campFree(L) && !inAnyArmy(L.id)).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)).slice(0, 4);
  if (!ls.length) return 0; ps.army = ps.army || { l: [], coh: 100 }; ps.army.coh = 100;
  for (const L of ls) { ps.army.l.push(L.id); L.army = ks + 1; L.st = 'army'; L.inS = 0; }
  wnews(`🚩 Divanın kararıyla ${ls.length} lord ${names[ks]} ordusuna katılıyor. Hedef: ${yerAd(s)}.`, 1); return ls.length;
}
// Maddeyi karara bağlar. ch: kral oyuncunun seçimi (bilgisayarın kralı kendi karar verir)
function dvnDecide(S, it, ch) {
  const k = S.k, ks = dvnKing(k), D = dvnInit(), t = dvnTally(k, it), tot = t.reduce((a, v) => a + v, 0) || 1, mem = dvnMem(k);
  if (!dvnLive(k, it)) { it.r = { d: -1, w: -1, ov: 0, tx: 'Bu mesele divandan önce kapandı.' }; return; }
  let w = argMax(t); if (t.filter(v => v === t[w]).length > 1) { const pr = ch ?? it.kp; if (t[pr] === t[w]) w = pr; } // eşitlikte kralın sözü geçer
  let d = w;
  if (ch !== undefined) d = ch;
  else if (it.kp !== w && ((t[w] - t[it.kp]) / tot < 0.12 || Math.random() < (kPers(k) === 'savasci' ? 0.35 : 0.18) * ((t[w] - t[it.kp]) / tot > 0.6 ? 0.5 : 1))) d = it.kp;
  const ov = d !== w ? 1 : 0, ang = []; let tx = dvnApply(k, it, d, ks);
  if (ov) for (const [id, o] of it.vt) if (o === w) { const L = lordById(id), p = perOf(L); if (!L) continue; ang.push(L.n); dvnGone(k, L, p === 'hirsli' ? -8 : p === 'onurlu' ? -5 : -6); }
  const own = it.by >= 0 && it.by < 1000 ? lordById(it.by) : null, sup = o => it.ty === 'top' ? it.c[o] === it.by : it.ty === 'sef' ? (it.vt.find(v => v[0] === it.by) || [])[1] === o : o === 0;
  if (own && ks >= 0 && sup(d) && it.ty !== 'top') dvnGone(k, own, 4); // talebi olan sevinir
  for (const sl of mem) { // oyuncunun oyu: talep sahibi seni yanında ya da karşısında görür
    const v = it.pv[sl]; if (!v) continue; if (own) addRel(sl, own.id, sup(v[0]) ? 3 : -2); if (k && v[0] === it.kp) addRel(sl, KING_ID(k), 1);
  }
  it.r = { d, w, ov, tx, an: ang.length };
  (D.lg[k] || (D.lg[k] = [])).push(`${dvnQ(k, it)} ${tx}`); D.lg[k] = D.lg[k].slice(-3);
  if (ov && ang.length && (ks >= 0 || mem.length)) wnews(`😠 ${k ? KINGS[k].n : names[ks]} divanda çoğunluğu dinlemedi; ${ang.length > 1 ? ang.length + ' lord' : ang[0]} buna küstü.`, 1);
}
// ---- Divanın toplanması ----
function dvnOpen(k) {
  const W = worldState, D = dvnInit(), d = W.day || 0, ks = dvnKing(k), mem = dvnMem(k); D.n[k] = dvnNext(k, d);
  if (!k) {
    if (PL(ks).captive > 0) { D.n[0] = dvnLater(0, d); return 0; }
    const rq = dvnWishes(0, 6); if (!rq.length) { D.n[0] = dvnLater(0, d); return 0; }
    D.s[0] = { k: 0, d, end: d + DVN_OPEN, ph: 'sec', rq, it: [] };
    dvnCall(ks, D.s[0]); return 1;
  }
  const it = []; // önce kralın kabul ettiği talepler
  for (const sl of mem) { const T = PL(sl).dvT; if (T && T.st === 1) { const q = dvnParse(k, sl, T.a); if (q && dvnLive(k, q)) it.push(q); } if (T) PL(sl).dvT = 0; }
  for (const q of dvnWishes(k, DVN_MAX + 1)) if (it.length < DVN_MAX && !it.some(o => o.ty === q.ty && (o.ty !== 'taz' || o.L === q.L))) it.push(q);
  if (!it.length) return 0;
  const S = { k, d, end: d + DVN_OPEN, ph: 'oy', rq: [], it: it.map(q => dvnVotes(k, q)) };
  if (!mem.length) { for (const q of S.it) dvnDecide(S, q); return 1; } // oyuncusuz krallık: sessizce karara bağlanır
  D.s[k] = S; for (const sl of mem) { dvnCall(sl, S); for (const q of S.it) if (q.by >= 0 && q.by < 1000) knAdd(sl, q.by, 1); } return 1;
}
function dvnCall(sl, S) { const o = { ty: 'dvn', k: S.k }; offerEv(sl, o); o.exp = S.end; }
function dvnEnd(S) { S.ph = 'son'; S.end = Math.min(S.end, (worldState.day || 0) + 5); for (const sl of activeSlots()) { const ps = PL(sl); ps.evQ = (ps.evQ || []).filter(o => !(o.ty === 'dvn' && o.k === S.k)); } }
function dvnStep(S) { // bekleyen oy kalmayan maddeyi karara bağlar
  if (S.ph !== 'oy') return; const mem = dvnMem(S.k);
  if (S.k) for (const it of S.it) if (!it.r && mem.every(sl => it.pv[sl])) dvnDecide(S, it);
  if (S.it.every(it => it.r)) dvnEnd(S);
}
function dvnSkip(S) { // kral divanı toplamadı
  const D = dvnInit(), ks = dvnKing(0); D.s[0] = 0; D.sk = (D.sk || 0) + 1; for (const sl of activeSlots()) { const ps = PL(sl); ps.evQ = (ps.evQ || []).filter(o => o.ty !== 'dvn'); }
  const ids = [...new Set((S.ph === 'sec' ? S.rq : []).map(q => q.by).filter(id => id >= 0 && id < 1000))];
  if (D.sk < 2 || !ids.length) { wnews(`🏛️ ${names[ks] || ''} bu sefer divanı toplamadı.${ids.length ? ' Lordlar bir kez bekler; yeniden atlarsan küserler.' : ''}`, 1); return; }
  for (const id of ids) { const L = lordById(id); if (L) dvnGone(0, L, -4); }
  wnews(`😠 ${names[ks] || ''} divanı yine toplamadı. Talebi bekleyen ${ids.length} lord buna gücendi (ilişki −4).`, 1);
}
function dvnDay() { // her gün (ev sahibinde)
  const W = worldState, D = dvnInit(), d = W.day || 0; sefInit(); tazDay();
  if (D.v !== 2) { D.v = 2; for (const k of [0, ...AI_KS]) if (D.n[k]) D.n[k] = dvnNext(k, d + DVN_WARN); } // 1.99.0 kaydı: 60 günlük takvimden mevsimlere
  for (const sl of activeSlots()) { const ps = PL(sl), T = ps.dvT; if (T && !ps.sworn) ps.dvT = 0; else if (T && !T.st && d >= T.d) dvnAnswer(sl, T); }
  for (const k of [0, ...AI_KS]) {
    const S = D.s[k], live = k ? kAlive(k) : dvnKing(0) >= 0;
    if (!live) { D.s[k] = 0; if (!k) D.n[0] = 0; continue; }
    if (!D.n[k]) { D.n[k] = dvnNext(k, d + DVN_WARN); continue; }
    if (S) {
      if (S.ph === 'oy') dvnStep(S);
      if (d >= S.end) {
        if (S.ph === 'sec') dvnSkip(S);
        else { if (S.ph === 'oy' && k) for (const it of S.it) if (!it.r) dvnDecide(S, it); if (S.ph === 'oy' && !k) wnews('🏛️ Karara bağlanmayan maddeler gelecek divana kaldı.', 1); dvnEnd(S); D.s[k] = 0; }
      }
      continue;
    }
    if (k && D.n[k] - d === DVN_WARN) for (const sl of dvnMem(k)) if (!PL(sl).dvT) ev(['k', `🏛️ ${names[sl]}: ${KINGS[k].n} ${DVN_WARN} gün sonra ${dvnSea(D.n[k])} divanını toplayacak. O güne dek krala bir talep iletebilirsin.`]);
    if (d >= D.n[k]) dvnOpen(k);
  }
}
// ---- Vasalın krala talebi: 'sav:3' · 'bar:2' · 'ver:0' · 'top:12:me' ya da 'top:12:<lord>' · 'sef:33' · 'taz:<lord>' ----
function dvnParse(k, sl, a) {
  const [ty, x, y] = String(a || '').split(':'), by = 1000 + sl, n = +x;
  if (ty === 'sav' || ty === 'bar') return AI_KS.includes(n) ? { ty, o: n, by } : null;
  if (ty === 'ver') return n >= 0 && n <= 2 ? { ty, v: n, up: n > dvnInit().tx[k] ? 1 : 0, by } : null;
  if (ty === 'taz') return lordById(n) ? { ty, L: n, by } : null;
  if (ty === 'sef') { const s = setlOf(n); if (!s || isNaN(n)) return null; return { ty, c: [n, ...dvnTargets(k).filter(id => id !== n)].slice(0, 3), by }; }
  if (ty !== 'top') return null; const s = setlOf(n), id = y === 'me' ? by : +y; if (!s || (id !== by && !lordById(id))) return null;
  const riv = kingRank(k, s, 1).map(r => r.L.id).filter(q => q !== id && q !== KARA_BEY)[0]; return { ty, sid: n, c: [id, ...(riv === undefined ? [] : [riv]), -1], by };
}
// Kral talebi gündeme alır mı? '' = alır; yoksa sebebi
function dvnRefuse(sl, k, it) {
  const W = worldState, op = kingOpinion(sl, k), p = kPers(k), ps = PL(sl), T = it.ty === 'sav' ? dvnTen(k, it.o) : null;
  if (op < 0) return 'Önce güvenimi kazan, sonra divanda söz iste.';
  if (!dvnLive(k, it)) return 'Bu mesele zaten kapandı.';
  if (it.ty === 'sav') {
    if (dvnFronts(k) >= (p === 'savasci' ? 2 : 1)) return 'Bir savaş bitmeden ötekini açmam.';
    if (T.v < (p === 'savasci' ? 12 : p === 'tuccar' ? 45 : 28)) return 'Ortada kılıç çekecek bir sebep görmüyorum.';
    if (p === 'temkinli' && kingdomPower(k) < kingdomPower(it.o) * 0.8) return 'Onlar bizden güçlü. Bunu divana taşımam.';
  }
  if (it.ty === 'bar' && p === 'savasci' && (wrOf(k, it.o) || { y: {} }).y[k] < 22) return 'Ordum dinç, düşman karşımda. Şimdi barış konuşulmaz.';
  if (it.ty === 'ver' && it.v < dvnInit().tx[k] && (W.ktr[k] || 0) < 250) return 'Hazine boş. Vergiyi şimdi düşüremem.';
  if (it.ty === 'top' && it.c[0] >= 1000) {
    const s = setlOf(it.sid), v = fiefsOf(sl).reduce((a, f) => a + plcVal(f), 0);
    if (isSeat(s) && (clanRen() < FIEF_RENOWN || op < 15)) return `Bir ${s.type === 'city' ? 'şehir' : 'kale'} için daha çok hizmet görmeliyim.`;
    if (v > 95) return 'Zaten geniş toprağın var. Biraz da ötekiler doysun.';
  }
  if (it.ty === 'taz' && (W.ktr[k] || 0) < 150) return 'Hazinede maaş bağlayacak altın yok.';
  return '';
}
function dvnAnswer(sl, T) {
  const k = PL(sl).sworn, it = dvnParse(k, sl, T.a), e = it ? dvnRefuse(sl, k, it) : 'Ne istediğini anlayamadım.'; T.st = e ? 2 : 1; T.d = worldState.day || 0; T.m = e;
  const m = e ? `“${e}”` : '“Peki. Bunu divanda konuşacağız.”'; if (T.hb) ev(['k', `✉️ ${names[sl]}: habercin döndü. ${KINGS[k].n}: ${m}`]); return m;
}
const DVN_AGAIN = 8; // geri çevrilen talepten sonra beklenecek gün
function dvnAskErr(sl) {
  const ps = PL(sl), k = ps.sworn, D = dvnInit(), d = worldState.day || 0, T = ps.dvT;
  if (!k) return 'Önce bir krala yemin etmelisin.'; if (ps.captive > 0) return 'Esirken talep iletemezsin.';
  if (!kingSeat(k)) return 'Kralının tahtı düştü.';
  if (D.s[k] && D.s[k].ph !== 'son') return 'Divan şu an toplanmış durumda.';
  if (T && T.st === 0) return 'Habercin yolda; kralın cevabını bekle.'; if (T && T.st === 1) return 'Kral talebini gündeme aldı. Divan başına bir talep iletebilirsin.';
  if (T && T.st === 2 && d - T.d < DVN_AGAIN) return `Kral son talebini geri çevirdi. ${DVN_AGAIN - (d - T.d)} gün sonra yeniden dene.`;
  return '';
}
const dvnNear = sl => { const s = kingSeat(PL(sl).sworn), p = worldState.parties[sl]; return !!s && (Math.hypot(p.x - s.x, p.z - s.z) <= 20 || p.inS === s.id + 1); };
function dvnAsk(sl, a) { // ev sahibinde
  const ps = PL(sl), k = ps.sworn, e = dvnAskErr(sl); if (e) return ev(['k', '🏛️ ' + e]); if (!dvnParse(k, sl, a)) return;
  if (dvnNear(sl)) { ps.dvT = { a, d: worldState.day || 0, st: 0 }; dvnAnswer(sl, ps.dvT); return; }
  const w = hbWay(sl, KING_ID(k)); if (ps.gold < w.c) return ev(['k', `✉️ Haberci için ${w.c}🪙 gerekir.`]);
  ps.gold -= w.c; ps.dvT = { a, d: (worldState.day || 0) + w.d, st: 0, hb: 1 };
}
// Picker listesi: [kod, yazı]
function dvnAskList(sl) {
  const k = PL(sl).sworn, D = dvnInit(), G = [], add = (h, L) => { if (L.length) G.push([h, L]); };
  add('⚔️ Savaş', AI_KS.filter(o => dvnWarOk(k, o)).map(o => ['sav:' + o, `${KINGDOMS[o].n} ile savaşalım`, dvnTen(k, o).v >= TEN_SHOW ? 'arada gerginlik var' : 'arada gerginlik yok']));
  add('🕊️ Barış', AI_KS.filter(o => dvnPeaceOk(k, o)).map(o => ['bar:' + o, `${KINGDOMS[o].n} ile barışalım`, tireTxt((wrOf(k, o) || { y: {} }).y[k] || 0) === 'dinç' ? 'ordumuz dinç' : `ordumuz ${tireTxt(wrOf(k, o).y[k])}`]));
  const c = D.tx[k]; add('💰 Vergi', [...(c > 0 ? [['ver:' + (c - 1), 'Vergi düşsün', 'tımarların daha çok gelir verir']] : []), ...(c < 2 ? [['ver:' + (c + 1), 'Vergi artsın', 'kralın hazinesi dolar, tımar gelirin azalır']] : [])]);
  const fr = dvnLords(k).filter(L => !estOf(L).length).sort((a, b) => lrel(sl, b.id) - lrel(sl, a.id))[0], ps = dvnPlaces(k).slice(0, 4);
  add('🏘️ Toprak', ps.flatMap(s => [['top:' + s.id + ':me', `${yerAd(s)} bana verilsin`, isSeat(s) ? 'boş duruyor' : s.bey === -2 ? 'şimdi kralın elinde' : 'boş duruyor']]).concat(fr && ps[0] ? [['top:' + ps[0].id + ':' + fr.id, `${yerAd(ps[0])} ${fr.n} adlı lorda verilsin`, 'toprağı yok; sana minnettar kalır']] : []));
  if (!worldState.cmp[k] && AI_KS.some(o => atWar(k, o))) add('📯 Sefer hedefi', dvnTargets(k).map(id => ['sef:' + id, yerAd(setlOf(id)), defTxt(setlOf(id))]));
  const tz = dvnLords(k).filter(L => dvnTazOk(k, L)).sort((a, b) => lrel(sl, b.id) - lrel(sl, a.id)).slice(0, 2); add('🪙 Topraksız lorda maaş', tz.map(L => ['taz:' + L.id, `${L.n} için maaş`, 'toprağı yok; sana minnettar kalır']));
  return G;
}
// ---- Oyuncunun hamleleri ('dn_' iletileri) ----
function dvnAct(slot, act) {
  const D = dvnInit(), [a, ...x] = act.split('_'), ps = PL(slot);
  if (a === 'a') return dvnAsk(slot, x.join('_'));
  if (a === 'z') { const L = lordById(+x[0]); return tazSet(slot, L, +x[1]); }
  const k = +x[0], S = D.s[k]; if (!S) return;
  if (a === 'o') { // üyenin oyu: madde, seçenek, nüfuz basamağı
    const it = S.it[+x[1]], o = +x[2], I = DVN_INF[+x[3]] || DVN_INF[0]; if (S.ph !== 'oy' || !it || it.r || it.pv[slot] || !dvnMem(k).includes(slot) || !(o >= 0 && o < dvnOps(it))) return;
    if ((ps.inf || 0) < I[0]) return ev(['k', `🔷 Nüfuz yetmiyor (${I[0]} gerekir).`]);
    ps.inf = r2((ps.inf || 0) - I[0]); it.pv[slot] = [o, I[1] + (dvnHere(slot, k) ? 1 : 0)]; return dvnStep(S);
  }
  if (k || slot !== dvnKing(0)) return;
  if (a === 't' && S.ph === 'sec') { // kral gündemi seçti
    const ix = [...new Set((x[1] || '').split('.').filter(q => q !== '').map(Number))].filter(i => S.rq[i]).slice(0, DVN_MAX), it = ix.map(i => S.rq[i]).filter(q => dvnLive(0, q)); if (!it.length) return;
    S.it = it.map(q => dvnVotes(0, q)); S.ph = 'oy'; S.end = Math.max(S.end, (worldState.day || 0) + 8); D.sk = 0; S.rq = [];
    for (const sl of dvnMem(0)) dvnCall(sl, S);
    for (const q of S.it) knAdd(slot, q.by, 1);
  } else if (a === 'x' && S.ph === 'sec') dvnSkip(S);
  else if (a === 'k' && S.ph === 'oy') { const it = S.it[+x[1]], o = +x[2]; if (!it || it.r || !(o >= 0 && o < dvnOps(it))) return; dvnDecide(S, it, o); dvnStep(S); }
}
const dvnDo = act => { if (mode === 'client') send({ t: 'partyAct', act: 'dn_' + act }); else handlePartyManage(0, 'dn_' + act); };

// ---------- TOPRAKSIZ LORDA MAAŞ (TAZMİNAT) ----------
// Maaş alan lordun küskünlüğü durur ama geçmez. Kesilirse eskisinden çok kızar.
const tazWho = sl => worldState.lords.filter(L => L.taz === sl + 1);
const tazCost = sl => tazWho(sl).length * TAZ_DAY;
const tazOk = (sl, L) => !!L && !!worldState.realm && !PL(sl).sworn && dvnTazOk(0, L);
function tazSet(slot, L, on, say = m => ev(['k', m])) {
  if (!L || L.k !== 0 || PL(slot).sworn) return;
  if (on) { if (!tazOk(slot, L)) return; if (PL(slot).gold < TAZ_DAY * 5) return say(`${L.n}: “Kesen boşken verilen söze güvenemem.”`); L.taz = slot + 1; L.tzx = 0; return say(`${L.n}: “Bu bana yeter, şimdilik. Ama gözüm hep toprakta olacak.” (mevsimde ${TAZ_DAY * SEASON_DAYS}🪙)`); }
  if (!L.taz) return; tazCut(L); say(`${L.n}: “Demek sözün buraya kadarmış!” (ilişki −${TAZ_CUT})`);
}
function tazCut(L) { L.taz = 0; L.tzx = 0; dvnGone(0, L, -TAZ_CUT); }
function tazDay() {
  const W = worldState, d = W.day || 0;
  for (const L of W.lords) {
    if (L.taz && (L.cu || (L.taz === 9 ? !(L.k > 0) : L.k !== 0) || L.npc !== undefined || estOf(L).length)) { if (L.taz < 9 && estOf(L).length) ev(['k', `🪙 ${L.n} toprak sahibi oldu; maaşı sona erdi.`]); L.taz = 0; L.tzx = 0; }
    if (L.taz === 9) { if ((W.ktr[L.k] || 0) >= TAZ_DAY) { W.ktr[L.k] -= TAZ_DAY; L.g = (L.g || 0) + TAZ_DAY; L.tzx = 0; } else if (++L.tzx >= 3) { L.taz = 0; L.tzx = 0; addKr(L, -15); } continue; }
    if (L.taz) {
      const ps = PL(L.taz - 1);
      if (ps.gold >= TAZ_DAY && !ps.sworn) { ps.gold -= TAZ_DAY; L.g = (L.g || 0) + TAZ_DAY; L.tzx = 0; }
      else if (++L.tzx >= 3) { tazCut(L); wnews(`😠 ${L.n} maaşını alamadı ve çok kızdı (ilişki −${TAZ_CUT}).`, 1); }
      continue;
    }
    if (L.k === 0 && W.realm && !L.cu && !L.pr && L.npc === undefined && !estOf(L).length) { // topraksız ve maaşsız: yavaşça küser
      if (L.tzw === undefined || !L.tzw) { L.tzw = d + 10; continue; }
      if (d >= L.tzw) { L.tzw = d + 10; if (dvnLoyal(0, L) > -45) dvnGone(0, L, -1); if (!L.tzs) { L.tzs = 1; wnews(`🛡️ ${L.n} toprağı olmadığı için huzursuz. Ona bir yer ver ya da maaş bağla.`, 1); } }
    } else if (L.tzw || L.tzs) { L.tzw = 0; L.tzs = 0; }
  }
}
// ---- Misafire giden özet ve kayıt ----
const dvnSnap = () => { const D = dvnInit(); return { ...D, tg: 0, s: D.s.map((S, k) => S && dvnMem(k).length + (k ? 0 : 1) ? S : 0) }; };
function dvnApplySnap(q) { if (q) worldState.dvn = { ...q, tg: kArr(-1) }; }
function dvnLoad(q, swapped) {
  const W = worldState; W.dvn = q && Array.isArray(q.n) && q.n.length > K_MAX ? q : null; const D = dvnInit(); for (const [a, v] of [[D.n, 0], [D.s, 0], [D.tx, 1], [D.tg, -1]]) while (Array.isArray(a) && a.length < K_MAX + 2) a.push(v); // 2.2.0: altıncı devlet
  D.lg = D.lg || {}; if (!Array.isArray(D.tg)) D.tg = kArr(-1);
  const f = id => id >= 1000 ? 2001 - id : id;
  if (swapped) { for (const S of D.s) if (S) for (const it of [...(S.rq || []), ...S.it]) { it.by = f(it.by); if (it.ty === 'top') it.c = it.c.map(f); if (it.pv) it.pv.reverse(); } for (const L of W.lords) if (L.taz === 1 || L.taz === 2) L.taz = 3 - L.taz; }
}
