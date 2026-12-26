// ---------- 2.0.0: ZİYAFET — DAVET, SOFRA, KADEH, BARIŞTIRMA ----------
// Barıştaki bir krallıkta kral ya da şehir sahibi bir lord ziyafet verir. Lordlar 6–10 gün içinde o şehirde toplanır, ziyafet 5 gün sürer, şehirde turnuva olur.
// Oyuncu davet alır ya da kendi şehrinde ziyafet verir. Ziyafet sürerken savaş çıkarsa dağılır. Yüz yüze işler salonda yapılır (11h).
//   W.zy : { n: { krallık: sonraki ziyafet günü }, s: [ziyafetler], ks: [küs lordlar { a, b, w: sebep, ok: [a ikna, b ikna], d }], id, last: [oyuncu → son verdiği gün] }
//   ziyafet { id, k, sid, h: ev sahibi (lord kimliği · 100 + krallık: kral · 1000 + oyuncu), d, st: başlama günü, end, ph: 'cag' toplanıyor | 'var' sürüyor, fd: [yemekler], g: [çağrılan lordlar], iv: [davetli oyuncular], ok: [geleceğim dedi], at: [geldi] }
//   L.zy : yolda ya da ziyafette olduğu ziyafetin kimliği · ps.zy : { id, d: gün, n: o gün kalkan kadeh, c: [sohbet edilenler], k: [kadeh kaldırılanlar] }
const ZY_STAY = 5, ZY_COST = 200, ZY_FOOD = 6, ZY_AGAIN = 42, ZY_KAD = 3, ZY_SPD = 115;
const ZY_AD = ['', 'Sade', 'Zengin', 'Görkemli'], ZY_REL = [0, 1, 3, 6], ZY_REN = [0, 3, 6, 10];
const ZY_KUS = ['sınırdaki otlak yüzünden', 'ödenmemiş bir borç yüzünden', 'bozulan bir nişan yüzünden', 'av ormanı yüzünden', 'eski bir turnuvadaki hile sözü yüzünden', 'köylülerinin su kavgası yüzünden'];
function zyInit(W = worldState) { if (!W.zy || !Array.isArray(W.zy.s)) W.zy = { n: {}, s: [], ks: [], id: 0, last: [-99, -99] }; return W.zy; }
const zyList = () => (worldState.zy && worldState.zy.s) || [];
const zyById = id => zyList().find(F => F.id === id), zyAt = s => s ? zyList().find(F => F.sid === s.id) || 0 : 0;
const zyLv = F => F.fd.length >= 5 ? 3 : F.fd.length >= 3 ? 2 : 1; // yemek çeşidi sofranın düzeyini belirler
const zyAd = F => F.h >= 1000 ? names[F.h - 1000] : whoAd(F.h);
const zyIn = (F, sl) => F.h === 1000 + sl || F.iv.includes(sl);
const zyHere = F => F.g.map(lordById).filter(L => L && !L.dead && !L.pr && L.inS === F.sid + 1);
const zyPeace = k => k ? !worldState.kw[k] && !AI_KS.some(o => atWar(k, o)) : !AI_KS.some(o => worldState.kw[o]);
const zyFree = L => !L.dead && !L.pr && !L.cu && !L.army && !L.sfr && !L.inv && !L.akn && !L.zy && L.id !== KARA_BEY && !['siege', 'raid', 'flee', 'chase'].includes(L.st);
const zyWay = (L, s) => Math.ceil(Math.hypot(L.x - s.x, L.z - s.z) / ZY_SPD);
const zyCity = s => !!s && s.type === 'city' && !s.bs && !(s.raid > 0) && !plagueAt(s);
// Kimler gelebilir: krallığın boştaki lordları; oyuncunun sofrasına başka krallıklardaki dostları da
function zyCand(k, s, sl = -1) {
  const own = dvnLords(k), dost = sl < 0 ? [] : worldState.lords.filter(L => L.k !== k && L.k > 0 && !hostileLord(L, sl) && lrel(sl, L.id) >= 20);
  return [...own, ...dost].filter(L => zyFree(L) && zyWay(L, s) <= 9).sort((a, b) => zyWay(a, s) - zyWay(b, s) || a.id - b.id).slice(0, 13);
}
// ---- Küs lordlar ----
const zyPair = (a, b) => ((worldState.zy && worldState.zy.ks) || []).find(q => q.a === a && q.b === b || q.a === b && q.b === a);
function zyKus(a, b, w) { const Z = zyInit(); if (a === b || zyPair(a, b) || !lordById(a) || !lordById(b)) return; Z.ks.push({ a, b, w, ok: [0, 0], d: worldState.day || 0 }); Z.ks = Z.ks.slice(-10); }
const zyFoe = (F, id) => { const here = zyHere(F).map(L => L.id); for (const q of (worldState.zy || {}).ks || []) { const o = q.a === id ? q.b : q.b === id ? q.a : -1; if (o >= 0 && here.includes(o)) return [q, o, q.a === id ? 0 : 1]; } return null; };
// ---- Ziyafetin kurulması ----
function zyMake(k, h, s, fd, sl = -1) {
  const Z = zyInit(), d = worldState.day || 0, G = zyCand(k, s, sl); if (G.length < 2) return null;
  const F = { id: ++Z.id, k, sid: s.id, h, d, st: d + clamp(Math.max(...G.map(L => zyWay(L, s))) + 1, 6, 10), end: 0, ph: 'cag', fd, g: G.map(L => L.id), iv: [], ok: [0, 0], at: [0, 0] };
  F.end = F.st + ZY_STAY; Z.s.push(F); for (const L of G) L.zy = F.id;
  const O = G.filter(L => L.id !== h).map(L => L.id); // konuklar arasında küs iki lord bulunur
  if (O.length > 1 && !O.some(a => O.some(b => a !== b && zyPair(a, b)))) { const i = Math.floor(Math.random() * O.length), j = (i + 1 + Math.floor(Math.random() * (O.length - 1))) % O.length; zyKus(O[i], O[j], evPick(ZY_KUS)); }
  for (const q of activeSlots()) if (q !== sl && zyWant(F, q)) { F.iv.push(q); const o = { ty: 'zy', f: F.id }; offerEv(q, o); o.exp = F.end; }
  wnews(`🍷 ${zyAd(F)}, ${yerAd(s)} için ziyafet çağrısı yaptı. ${F.st - d} gün sonra başlayacak.`, sl >= 0 || F.iv.length ? 1 : 0);
  return F;
}
function zyWant(F, sl) { // oyuncu davet edilir mi
  const ps = PL(sl), L = F.h < 1000 ? isKingId(F.h) ? null : lordById(F.h) : null; if (ps.captive > 0 || hostileToPlayer(F.k, sl) && F.k) return false;
  if (F.h >= 1000) return true; if (F.k && (ps.sworn === F.k || ps.merc === F.k)) return true;
  return (L ? lrel(sl, L.id) : kingOpinion(sl, F.k)) >= 5 || clanRen() >= 60;
}
function zyTry(k) { // bilgisayarın krallığı ziyafet verir
  const W = worldState, seat = kingSeat(k), L = W.lords.filter(q => q.k === k && zyFree(q) && landsOf(q).some(zyCity)), kr = zyCity(seat) && (!L.length || Math.random() < 0.6);
  if (!kr && !L.length) return null; const B = kr ? null : evPick(L), s = kr ? seat : landsOf(B).find(zyCity), g = kr ? (W.ktr || [])[k] || 0 : (B.g || 0) * 2;
  const n = clamp(2 + Math.floor(g / 450) + Math.floor(Math.random() * 2), 1, 5), fd = FOODS.map(f => f.k).sort(() => Math.random() - 0.5).slice(0, n), F = zyMake(k, kr ? KING_ID(k) : B.id, s, fd);
  if (F) { if (kr && W.ktr) W.ktr[k] = Math.max(0, (W.ktr[k] || 0) - 120); else if (B) B.g = Math.max(0, (B.g || 0) - 80); } return F;
}
function zyFin(F) { // herkes evine döner
  const Z = zyInit(); Z.s = Z.s.filter(q => q !== F); for (const L of worldState.lords) if (L.zy === F.id) { L.zy = 0; if (L.st === 'zy') { L.st = 'idle'; L.think = Math.random() * 2; } }
  for (const q of Z.ks) q.ok = [0, 0]; const T = worldState.tour; if (T && T.zy === F.id) worldState.tour = 0;
  for (const sl of activeSlots()) { const ps = PL(sl); ps.evQ = (ps.evQ || []).filter(o => !(o.ty === 'zy' && o.f === F.id)); }
}
function zyStart(F) {
  const W = worldState, d = W.day || 0, s = setlOf(F.sid), T = W.tour, busy = T && T.end > d && activeSlots().some(sl => { const t = PL(sl).tour; return t && t.id === T.id && t.r > 0 && !t.out; });
  F.ph = 'var'; F.end = d + ZY_STAY; if (!busy) { W.tour = { id: d + 1, sid: F.sid, end: F.end, won: '', zy: F.id }; W.nextTour = Math.max(W.nextTour || 0, d + 30); }
  wnews(`🍷 ${yerAd(s)} ziyafeti başladı: ${zyHere(F).length} lord sofrada.${busy ? '' : ' Şehirde turnuva da var.'} ${ZY_STAY} gün sürecek.`, F.iv.length || F.h >= 1000 ? 1 : 0);
}
function zyEnd(F) { // ziyafet olağan biçimde bitti
  const s = setlOf(F.sid), v = zyLv(F), H = zyHere(F), sl = F.h - 1000;
  if (sl >= 0) {
    const r = F.at[sl] ? ZY_REL[v] + 2 : Math.floor(ZY_REL[v] / 2), n = F.at[sl] ? ZY_REN[v] : Math.floor(ZY_REN[v] / 2);
    for (const L of H) { addRel(sl, L.id, r); if (L.k) addKr(L, 2); } PL(sl).renown = (PL(sl).renown || 0) + n; addSRel(s, v + 1);
    wnews(`🍷 ${names[sl]} ziyafeti bitti: ${ZY_AD[v].toLocaleLowerCase('tr')} sofra, ${H.length} konuk. Konuklarla ilişki +${r}, ün +${n}.${F.at[sl] ? '' : ' Ev sahibi salona hiç gelmediği için kazanç yarıya indi.'}`, 1);
  } else {
    for (const L of H) if (L.id !== F.h) addKr(L, ZY_REL[v]); const B = isKingId(F.h) ? null : lordById(F.h); if (B) B.mr = r2((B.mr || 0) + 1);
    for (const q of activeSlots()) if (F.ok[q] && !F.at[q]) { addRel(q, F.h, -3); ev(['k', `🍷 ${names[q]}: ${zyAd(F)} seni ziyafette bekledi, gelmedin (ilişki −3).`]); }
    wnews(`🍷 ${yerAd(s)} ziyafeti bitti; lordlar topraklarına dönüyor.`, 0);
  }
  zyFin(F);
}
function zyDay() { // her gün (ev sahibinde)
  const W = worldState, Z = zyInit(), d = W.day || 0; Z.ks = Z.ks.filter(q => d - q.d < 150 && [q.a, q.b].every(id => { const L = lordById(id); return L && L.id !== KARA_BEY; }));
  for (const F of Z.s.slice()) {
    const s = setlOf(F.sid), war = !zyPeace(F.k), alive = !!s && s.owner === F.k && !s.bs && (F.h < 1000 || PL(F.h - 1000).sworn === F.k);
    if (war || !alive) { wnews(`⚔️ ${war ? 'Savaş çıktı' : 'Şehir el değiştirdi ya da kuşatıldı'}: ${s ? yerAd(s) : ''} ziyafeti dağıldı.`, F.iv.length || F.h >= 1000 ? 1 : 0); zyFin(F); continue; }
    if (F.ph === 'cag' && d >= F.st) { if (!F.g.some(id => (lordById(id) || {}).zy === F.id)) zyFin(F); else zyStart(F); } else if (F.ph === 'var' && d >= F.end) zyEnd(F);
  }
  for (const k of AI_KS) {
    if (!Z.n[k]) { Z.n[k] = d + 10 + k * 8 + Math.floor(Math.random() * 14); continue; } if (d < Z.n[k] || !kAlive(k) || Z.s.some(F => F.k === k)) continue;
    const S = dvnInit().s[k]; Z.n[k] = zyPeace(k) && !(S && S.ph !== 'son') && !(W.cmp || [])[k] && zyTry(k) ? d + 60 + Math.floor(Math.random() * 30) : d + 4;
  }
}
// Lord ziyafet şehrine gider ve bitene dek orada kalır (09'daki lord adımından); false: ziyafetle işi kalmadı
function stepZy(L, dt) {
  const F = zyById(L.zy), s = F && setlOf(F.sid);
  if (!F || !s || L.army || L.sfr || L.pr || L.k > 0 && L.k !== F.k && F.h < 1000) { L.zy = 0; if (L.st === 'zy') { L.st = 'idle'; L.think = 0.5; } return false; }
  L.st = 'zy'; L.tgt = -1; L.tgtL = 0; L.calm = Math.max(L.calm || 0, 2); L.power = calcRosterPower(L.roster, 75);
  const d = Math.hypot(s.x - L.x, s.z - L.z); if (d < 1.5) { L.inS = s.id + 1; return true; }
  L.inS = 0; const [wx, wz] = navTarget(L, s.x, s.z, dt); navStep(L, wx, wz, 9.6 * terrainSpeed(L.x, L.z, 0.9) * dt); if (d > 1) L.yaw = Math.atan2(wx - L.x, wz - L.z); return true;
}
// ---- Oyuncunun verdiği ziyafet ----
const zyMine = (sl, s) => !!s && s.type === 'city' && (ownPlace(sl, s) || s.owner === 0 && !PL(sl).sworn);
function zyHostErr(sl, s) { // '' = verilebilir
  const ps = PL(sl), Z = worldState.zy, p = worldState.parties[sl], d = worldState.day || 0, l = Z && Z.last ? Z.last[sl] : -99;
  if (!zyMine(sl, s)) return 'Ziyafet yalnız kendi şehrinde verilir.'; if (ps.captive > 0 || !(p.inS === s.id + 1 || Math.hypot(p.x - s.x, p.z - s.z) <= 20)) return 'Hazırlık için şehirde olmalısın.';
  if (zyAt(s)) return 'Bu şehirde zaten ziyafet var.'; if (s.bs || s.raid > 0) return 'Şehir tehlikedeyken ziyafet verilmez.'; if (plagueAt(s)) return 'Şehirde salgın varken konuk çağrılmaz.';
  if (!zyPeace(s.owner)) return 'Savaş sürerken ziyafet verilmez; önce barış gerek.'; if (d - l < ZY_AGAIN) return `Son ziyafetin yeni bitti. ${ZY_AGAIN - (d - l)} gün sonra yeniden verebilirsin.`;
  return zyCand(s.owner, s, sl).length < 2 ? 'Şu an gelebilecek en az iki lord yok.' : '';
}
function zyTake(sl, k) { const ps = PL(sl), f = foodsOf(ps); if (!FOODS.some(F => F.k === k) || f[k] < ZY_FOOD) return false; f[k] -= ZY_FOOD; ps.food -= ZY_FOOD; return true; }
function zyAct(slot, arg) { // 'ver:şehir:yemek.yemek' · 'ek:ziyafet:yemek'
  const [a, x, y] = arg.split(':'), ps = PL(slot), no = m => slot === mySlot() ? showToast(m) : ev(['k', m]);
  if (a === 'ver') {
    const s = setlOf(+x), e = zyHostErr(slot, s), fd = [...new Set((y || '').split('.'))].filter(k => FOODS.some(F => F.k === k) && foodsOf(ps)[k] >= ZY_FOOD); if (e) return no('🍷 ' + e);
    if (!fd.length) return no('🍷 Sofraya en az bir çeşit yemek koy.'); const c = priceOf(slot, ZY_COST); if (ps.gold < c) return no(`🍷 Ziyafet için ${c}🪙 gerekir.`);
    const F = zyMake(s.owner, 1000 + slot, s, fd, slot); if (!F) return no('🍷 Şu an gelebilecek lord yok.'); ps.gold -= c; for (const k of fd) zyTake(slot, k); zyInit().last[slot] = worldState.day || 0; lastRenderedSettleKey = ''; return;
  }
  const F = zyById(+x); if (a !== 'ek' || !F || F.h !== 1000 + slot || F.fd.includes(y)) return; const s = setlOf(F.sid), p = worldState.parties[slot];
  if (!(p.inS === s.id + 1 || Math.hypot(p.x - s.x, p.z - s.z) <= 20)) return no('🍷 Yemeği şehre götürmelisin.'); if (zyTake(slot, y)) F.fd.push(y); else no(`🍷 Bu yemekten en az ${ZY_FOOD} tane gerekir.`);
}
// ---- Salonda ----
const zyOn = slot => { if (!worldState.zy || !salHas(slot)) return 0; const F = zyAt(salS(slot)); return F && F.ph === 'var' && zyIn(F, slot) ? F : 0; };
const zyPs = (slot, F) => { const q = PL(slot).zy, d = worldState.day || 0; return !q || q.id !== F.id ? { id: F.id, d, n: 0, c: [], k: [] } : q.d === d ? q : { ...q, d, n: 0 }; };
function zyJoin(slot, F) { // salona ilk giriş
  if (F.ph !== 'var') return; if (!zyIn(F, slot)) return ev(['k', `🍷 ${names[slot]} bu ziyafete davetli değil; kadeh kaldıramaz, ama lordlarla konuşabilir.`]);
  if (F.at[slot]) return; F.at[slot] = 1; const own = F.h === 1000 + slot;
  if (own) for (const L of zyHere(F)) addRel(slot, L.id, 1); else if (F.h < 1000) { addRel(slot, F.h, 3); PL(slot).renown = (PL(slot).renown || 0) + 2; }
  ev(['k', own ? `🍷 Konuklar ${names[slot]} adlı ev sahibini ayakta karşıladı (ilişki +1).` : `🍷 ${zyAd(F)}, ${names[slot]} geldiği için memnun (ilişki +3, ün +2).`]);
}
const ZY_SAG = { onurlu: ['Bu kadehi verdiğimiz sözlere kaldırıyorum!', 'Sofrada ve savaşta yanımda böyle insanlar isterim.'], hirsli: ['Güce ve zafere! Seni gözüm tuttu.', 'Büyük işler böyle sofralarda başlar.'], acgozlu: ['Şarap güzel, hele bedavaysa! Şerefe!', 'Kesen de kadehin gibi hep dolu olsun.'] };
function zyTalk(slot, kd, id, a, say) { // ziyafetteki işler; true: burada bitti
  const F = kd === 'K' || kd === 'L' ? zyOn(slot) : 0; if (!F) return false; const key = kd === 'K' ? KING_ID(id) : id, L = kd === 'L' ? lordById(id) : null, q = zyPs(slot, F);
  if (kd === 'L' && (!L || L.inS !== F.sid + 1) || kd === 'K' && kingSeat(id) !== setlOf(F.sid)) return false;
  if (a === 'chat') { if (q.c.includes(key)) return false; setTalkCd(slot, kd + id, 0); PL(slot).zy = { ...q, c: [...q.c, key] }; knAdd(slot, key, 4); return false; } // ziyafette sohbet: bir basamak tanıtır, sonra olağan sohbet
  if (a !== 'kad') return false; const ad = whoAd(key);
  if (q.k.includes(key)) return say(`${ad}: “Şerefime zaten içtik. Bir kadeh de ötekilere kaldır.”`), true;
  if (q.n >= ZY_KAD) return say(`Başın dönüyor. Bugünlük ${ZY_KAD} kadeh yeter; yarın yine gel.`), true;
  PL(slot).zy = { ...q, n: q.n + 1, k: [...q.k, key] }; const r = F.h === key ? 4 : 3; addRel(slot, key, r); knAdd(slot, key, 2);
  say(`${ad}: “${L ? ZY_SAG[perOf(L)][(L.id + (worldState.day || 0)) % 2] : 'Sarayımda böyle konuklar görmek isterim. Şerefe!'}” (ilişki +${r})`); return true;
}
function zyBaris(slot, L, way, say) { // iki küs lordu barıştırma: ikisi de ayrı ayrı ikna edilir
  const F = zyOn(slot), P = F && zyFoe(F, L.id); if (!P) return say(`${L.n}: “Kimseyle küs değilim.”`); const [q, oid, i] = P, O = lordById(oid);
  if (q.ok[i]) return say(`${L.n}: “Ben elimi uzattım. Şimdi ${O.n} ile konuş.”`); if (talkCd(slot, 'Z' + L.id) > 0) return say(`${L.n}: “Bugün bu konuyu açma. Yarın konuşuruz.”`);
  const [ok, r] = wayRoll(slot, L.id, way, ikBase(slot, L.id, 'kus')); if (!ok) { setTalkCd(slot, 'Z' + L.id, DAY_SEC); addRel(slot, L.id, -1); return say(`${L.n}: “${r}”\n(ikna olmadı, ilişki −1; yarın yine deneyebilirsin)`); }
  q.ok[i] = 1; if (!q.ok[1 - i]) return say(`${L.n}: “${r} O da elini uzatırsa barışırım.”\n(Şimdi ${O.n} ile konuş.)`);
  const Z = zyInit(); Z.ks = Z.ks.filter(x => x !== q); for (const X of [L, O]) { addRel(slot, X.id, 8); addKr(X, 3); } PL(slot).renown = (PL(slot).renown || 0) + 4; if (F.h < 1000) addRel(slot, F.h, 3);
  wnews(`🤝 ${names[slot]}, ${L.n} ile ${O.n} adlı lordları barıştırdı.`, 1); say(`${L.n}: “${r}”\n${L.n} ile ${O.n} el sıkıştı. (ikisiyle ilişki +8, ün +4${F.h < 1000 ? ', ev sahibiyle ilişki +3' : ''})`);
}
// Konuşma penceresine eklenen ziyafet düğmeleri
function zyBtns(ms, kd, id) {
  const F = zyOn(ms), key = kd === 'K' ? KING_ID(id) : id; if (!F) return []; const q = zyPs(ms, F), L = kd === 'L' ? lordById(id) : null, out = [];
  if (kd === 'L' && (!L || L.inS !== F.sid + 1)) return [];
  out.push(['🍷 Kadeh kaldır', 'kad', false, '', q.k.includes(key) ? { no: '“Şerefime zaten içtik. Bir kadeh de ötekilere kaldır.”' } : q.n >= ZY_KAD ? { no: `Başın dönüyor. Bugünlük ${ZY_KAD} kadeh yeter; yarın yine gel.` } : null]);
  const P = kd === 'L' && zyFoe(F, id); if (P) { const O = lordById(P[1]); out.push([`🤝 ${O.n} ile barıştır`, '@ik:kus', false, '', P[0].ok[P[2]] ? { no: `“Ben elimi uzattım. Şimdi ${O.n} ile konuş.”` } : talkCd(ms, 'Z' + id) > 0 ? { no: '“Bugün bu konuyu açma. Yarın konuşuruz.”' } : null]); }
  return out;
}
const zyFoeTxt = (ms, id) => { const F = zyOn(ms), P = F && zyFoe(F, id); return P ? `\n😠 ${lordById(P[1]).n} ile küs: ${P[0].w}.` : ''; };
// ---- Kayıt ----
function zyLoad(q, swapped) {
  const W = worldState; W.zy = q && Array.isArray(q.s) ? q : null; const Z = zyInit(); if (!swapped) return;
  Z.last.reverse(); for (const F of Z.s) { if (F.h >= 1000) F.h = 2001 - F.h; F.iv = F.iv.map(x => 1 - x); F.ok.reverse(); F.at.reverse(); }
}
