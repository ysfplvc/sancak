// ---------- 2.1.0: TAHT İDDİACILARI ----------
// Her krallığın tahtında hakkı olduğunu söyleyen biri vardır; başka bir krallığın sarayında, kralın salonunda yaşar.
// Onu desteklersen yanına yoldaş olarak katılır ve kralıyla savaşa girersin. Kralını sevmeyen lordlar size geçer.
//   W.tk : { a: süren dava | 0, cr: [krallık → 1 tahta çıktı], gn: [krallık → 1 artık saraylarda yok], pd: kralın af mektubu | 0 }
//   dava : { k, s: destekleyen oyuncu, d: gün, rl: önceden kurulu krallık var mıydı, cap: başkent, sl: krallığın kale ve şehirleri, vl: köyleri,
//            own: oyuncunun önceki yerleri, ld: krallığın lordları, rb: size geçen lordlar, n: alınan yer, hz: taht hazır, nj: sıradaki katılma günü }
//   ps.tkk[k]: 1 tanıştı · 2 davasını dinledi; ps.tkb[k]: yarı yolda bırakıldı; ps.bk: başkomutanı olduğu krallık; ilişkisi ps.lr[150 + k]
const TK0 = NPC_DEFS.length, TK_REN = 70, TK_REL = 25, TK_WED = 50, TK_GIFT = 200, TK_PAY = 0.6;
const TK_ID = k => 150 + k;
const TK = [null,
  { n: 'Selcen Hatun', un: 'Ece Selcen', g: 'f', h: 4, p: 'savasci',
    hi: 'Otağımın yerinde şimdi Turak oturuyor. Sen de ona selam götürenlerden misin?', dost: 'Gel, otur. Bu soğuk sarayda yüzü gülen tek kişi sensin.',
    dava: 'Kayra’nın önceki hanı babamdı. O göçtüğü gece Turak, amcam olduğunu unuttu; otağı kuşattı, sancağı eline aldı. Beni bozkıra sürdüler. Bozkır beni öldürmedi, büyüttü. Babamın oturduğu yere oturacağım.',
    ok: 'Atım eyerli, kılıcım belimde. Bozkır bu haberi rüzgârdan çabuk duyar. Hadi, evime dönelim.',
    ic: ['Severia’nın kışı uzun olur. İnsan burada ancak ne istediğini düşünür.', 'Turak iyi savaşır, kötü yönetir. Beylerinin yarısı adını dişinin arasından söyler.', 'Babam derdi ki: yayı geren kol yorulur, bekleyen göz yorulmaz.'],
    yol: ['Bozkır kokusu… Yaklaştıkça çocukluğum geri geliyor.', 'Bugün iki atlı daha gelip bana selam verdi. Unutmamışlar.', 'Taht dediğin tahtadır. Asıl olan, önünde eğilenlerin neden eğildiğidir.'],
    tac: 'Bugün babamın yerine oturuyorum. Yanımda duran sendin; bunu Kayra’nın çocukları bile bilecek.', evet: 'Bozkırda söz bir kez verilir. Yan yana sürelim öyleyse; atlarımız da, hayatımız da.', git: 'Demek buraya kadarmış. Yolun ortasında bırakılmayı ben senden önce de öğrendim. Bir daha karşıma çıkma.' },
  { n: 'Şehzade Kasım', un: 'Sultan Kasım', g: 'm', h: 1, p: 'tuccar',
    hi: 'Hoş geldin. Burada bana şehzade derler ama kimse ayağa kalkmaz.', dost: 'Dostum geldi! Şerbet soğumadan otur.',
    dava: 'Sultan Kalav ağabeyimdir. Babamız tahtı ikimize bıraktı; o ise beni bir gemiye bindirip “hava değişimi” dedi. On yıldır hava değiştiriyorum. Ağabeyim hazineyi süse harcıyor, kuyular kuruyor. Bunu düzeltebilirim.',
    ok: 'On yıl bekledim, bir gün daha bekleyemem. Hazırım. Ağabeyime selamı surların önünde veririz.',
    ic: ['Burada ata binmeyi öğrendim. Ama rüyamda hâlâ deniz görüyorum.', 'Ağabeyim emirlerine toprak değil, övgü dağıtır. Övgüyle ordu doymaz.', 'Bir ülkeyi yönetmek kuyu kazmak gibidir: önce sabır, sonra su.'],
    yol: ['Çöl geceleri serin olur, bir örtü al yanına.', 'Emirlerden biri gizlice mektup yazmış. Rüzgâr dönüyor.', 'Ağabeyime kızgın değilim. Yalnız artık kalkma vakti geldi.'],
    tac: 'İlk buyruğum kuyulara, ikincisi sana. Safarid bugünü seninle hatırlayacak.', evet: 'Bana on yıl kimse “kal” demedi. Sen dersen kalırım. Tahtım da evim de senindir.', git: 'Beni gemiye bindiren ağabeyim de böyle bakmıştı yüzüme. Git. Ama adını unutacağımı sanma.' },
  { n: 'Prenses Eudokia', un: 'Kraliçe Eudokia', g: 'f', h: 2, p: 'temkinli',
    hi: 'Bir komutan daha. Sizi satranç tahtasının hangi köşesine koyacağıma henüz karar vermedim.', dost: 'Tam zamanında. Yeni bir hamle düşünüyordum.',
    dava: 'Arion’un tacı annemden bana geçecekti. Andron, saray defterlerini yaktırıp kendini en yakın akraba yazdırdı. Yaktığı defterlerin bir kopyası bende. Kâğıt bir taç getirmez, biliyorum; onun için bir de ordu gerek.',
    ok: 'Defterim, haritam ve üç yıllık bir planım var. Eksik olan yalnız sendin. Gidelim.',
    ic: ['Safarid’de satranç oynamayı bilen çok, kaybetmeyi bilen az.', 'Andron geceleri kapısına üç kilit vurdurur. Suçlu insan iyi uyuyamaz.', 'Düklerin kime borçlu olduğunu ezbere bilirim. En çok da krala kırgın olanları.'],
    yol: ['Bir sonraki hamleyi sen yap, ben ondan sonrakini düşünüyorum.', 'Düklerden ikisi bugün kapılarını kilitlemeyi unutmuş. Ne tuhaf.', 'Annem “acele eden taç giyer, ama taşıyamaz” derdi.'],
    tac: 'Oyun bitti ve bu kez hile yapan kaybetti. En iyi hamlem, sana güvenmek oldu.', evet: 'Her hamleyi hesaplamıştım, bunu değil. Yine de cevabım evet.', git: 'Bu hamleyi görmeliydim. Git. Kaybettiğim taşları sayarken senin adını en başa yazacağım.' },
  { n: 'Prens Miroslav', un: 'Knez Miroslav', g: 'm', h: 5, p: 'savasci',
    hi: 'Yüksek sesle konuş, sol kulağım savaşta kaldı. Kimsin?', dost: 'Hah, sen geldin! Şu Valen şarabı su gibi ama yine de dolduralım.',
    dava: 'Severia’da knezi boyarlar seçer. Beni seçtiler. Yaropolk o gece sofraya oturdu, sabah beni zindana attı. Kaçarken buzun altında yüzdüm, kulağım orada kaldı. Boyarların sözü çiğnendi. O sözü geri istiyorum.',
    ok: 'Sonunda! Sofrada oturmaktan sırtım tutulmuştu. Kuzeye, dostum. Buzun üstünden bu sefer.',
    ic: ['Valen’de herkes eğilip selam verir. Bizde omuza vurulur. Omuzum özledi.', 'Yaropolk iyi bir savaşçıdır, inkâr etmem. Ama sofrasında zehir olan adam yalnız yer.', 'Kaç boyar bana hâlâ haber yollar bilsen şaşarsın.'],
    yol: ['Kar kokusu alıyorum. Ev yakın.', 'Boyarlardan biri gelip omzuma vurdu. Neredeyse düşüyordum, ne güzel!', 'Taht rahat bir yer değildir. İyi ki sırtım zaten ağrıyor.'],
    tac: 'Boyarların sözü yerini buldu. Bu gece bütün kapılar açık, bütün fıçılar açık. Baş köşe senin!', evet: 'Sağır kulağıma söyledin, ama duydum! Evet. Bin kere evet!', git: 'Sol kulağım duymadı say. Sağ kulağım duydu ama. Git, yoksa kılıcım da duyacak.' },
  { n: 'Leydi Isolde', un: 'Kraliçe Isolde', g: 'f', h: 3, p: 'tuccar',
    hi: 'Burada misafirim. Nazik bir kelime; “gitmesine izin verilmeyen” demek.', dost: 'Yüzünü görmek iyi geldi. Dışarıda bahar gelmiş mi?',
    dava: 'Kral Lothar’ın ağabeyiyle evliydim. Kocam ava çıktı, dönmedi. Lothar yas tutmadan tacı taktı, beni de Arion’a “misafir” yolladı. Valen halkı kışın aç kalırken ambarları kilitli tutuyor. O kilidi açacağım.',
    ok: 'Yıllardır ilk kez kapıdan kendi isteğimle çıkıyorum. Teşekkür ederim. Yolu ben gösteririm.',
    ic: ['Arion’da güller çok güzel. Dikenlerini saymaya vaktim oldu.', 'Kontların yarısı ambarların neden kilitli olduğunu soruyor. Lothar soranları sevmez.', 'Halk kimin tacı taktığına değil, kimin ekmek verdiğine bakar.'],
    yol: ['Bugün bir köylü bana elma verdi. Valen elması. Ağlamamak için gülümsedim.', 'Kontlardan biri ambarının anahtarını yollamış. Sessiz bir “evet” bu.', 'Yorgunsan duralım. Taht bekler, insan beklemez.'],
    tac: 'Ambarlar açıldı, kapılar açıldı. Valen artık kışı da seni de unutmayacak.', evet: 'Bir daha kimseye bağlanmam sanmıştım. Yanılmışım, ne iyi.', git: 'Kapılar yüzüme çok kapandı. Seninkini de tanıyacağım artık. Güle güle.' }
];
TK.forEach((T, k) => { if (T) { T.i = TK0 + k - 1; NPC_DEFS.push([T.n, 'soylu', 3, T.g, T.hi, T.dava, T.ok]); } });
const isTk = i => i >= TK0, tkK = i => i - TK0 + 1; // yoldaş listesindeki sırası ↔ krallığı
WAR_GOALS.tac = ['👑 Taht', 'Kralı tahtından indirip yerine desteklediğin iddiacıyı oturtmak. Bu savaş barışla bitmez.'];

// ---- Durum ----
function tkInit(W = worldState) { if (!W.tk || !Array.isArray(W.tk.cr)) W.tk = { a: 0, cr: kArr(), gn: kArr(), pd: 0 }; return W.tk; }
const tkA = () => (worldState.tk || {}).a || 0; // süren dava
const tkOn = k => k > 0 && !!tkA() && tkA().k === k;
const tkTemp = () => !!tkA() && !tkA().rl; // krallığın yokken açılan dava: krallık özellikleri çalışır ama taç senin değildir
const realmReal = () => !!worldState.realm && !tkTemp();
const tkCr = k => !!((worldState.tk || {}).cr || [])[k];
const tkRel = (slot, k) => lrel(slot, TK_ID(k));
const tkSet = (slot, k, v) => { const ps = PL(slot); ps.lr = ps.lr || {}; ps.lr[TK_ID(k)] = clamp(Math.round(v), -100, 100); };
const tkKn = (slot, k, v) => { const ps = PL(slot); ps.tkk = { ...(ps.tkk || {}), [k]: Math.max(v, (ps.tkk || {})[k] || 0) }; };
const tkMine = (slot, k) => !!TK[k] && cmpAll(slot).some(c => c.i === TK[k].i);
const tkEs = (slot, k) => tkMine(slot, k) && !tkOn(k); // davası bitip seninle evlenen
const bkOf = slot => { const ps = PL(slot); return ps.sworn && ps.bk === ps.sworn ? ps.bk : 0; }; // başkomutanı olduğu krallık
const KING0 = KINGS.map(K => K && { n: K.n, p: K.p });
function syncKings() { for (const k of AI_KS) Object.assign(KINGS[k], tkCr(k) ? { n: TK[k].un, p: TK[k].p } : KING0[k]); }
function tkLoad(v, swapped) {
  const T = v && Array.isArray(v.cr) ? { a: v.a || 0, cr: v.cr, gn: v.gn || kArr(), pd: v.pd || 0 } : null; worldState.tk = T;
  if (T && swapped) { if (T.a) T.a.s = 1 - T.a.s; if (T.pd) T.pd.s = 1 - T.pd.s; }
  syncKings();
}
// İddiacının kaldığı saray: yazılı ev sahibi yıkıldıysa başka bir kralın yanına, o da yoksa oyuncunun şehrine sığınır
function tkSeat(k) {
  const T = worldState.tk || {}; if (!TK[k] || tkOn(k) || tkCr(k) || (T.gn || [])[k]) return null;
  for (const o of [TK[k].h, ...AI_KS]) if (o !== k) { const s = kingSeat(o); if (s) return s; }
  return SETTLEMENTS.find(s => s.owner === 0 && s.type === 'city') || SETTLEMENTS.find(s => s.owner === 0 && isSeat(s)) || null;
}
const tksAt = s => s ? AI_KS.filter(k => tkSeat(k) === s) : [];
// Davanın ilerlemesi: üçüncü bir krallığın eline geçen yerler hesaba girmez
function tkProg(a = tkA()) {
  const live = a.sl.map(setlOf).filter(s => s && (s.owner === 0 || s.owner === a.k)), n = live.filter(s => s.owner === 0).length, cap = setlOf(a.cap), need = Math.max(1, Math.ceil(live.length * TK_PAY));
  return { n, tot: live.length, need, cap: cap.owner === 0, capO: cap.owner, ok: n > 0 && (!kingdomSeats(a.k).length || n >= need && cap.owner === 0) };
}
function tkSupErr(slot, k) { // iddiacının ağzından; '' = kabul eder
  const ps = PL(slot), q = PL(1 - slot);
  if ((ps.tkb || {})[k]) return 'Bir kez güvendim. Bir daha asla.';
  if (tkA()) return tkA().s === slot ? 'Sen zaten bir tahtın peşindesin. İki davaya birden baş koyulmaz.' : 'Arkadaşın zaten bir tahtın peşinde. Önce o iş bitsin.';
  if (!kAlive(k)) return 'Geri alacağım bir taht kalmadı. Ülkem parçalandı.';
  if (ps.captive > 0) return 'Önce kendi zincirini kır.';
  if (ps.sworn && ps.sworn !== k) return `${KINGS[ps.sworn].n} adına yemin etmişsin. O yemin üstündeyken yanımda duramazsın.`;
  if (ps.merc) return 'Kılıcını kiraya vermişsin. Önce sözleşmeni bitir, sonra gel.';
  if (mode !== 'solo' && (q.sworn === k || q.merc === k)) return `${names[1 - slot]} tahtımdaki adama hizmet ediyor. Arkadaşınla karşı karşıya gelmeni isteyemem.`;
  if (clanRen() < TK_REN) return `Niyetin iyi, ama adını kim biliyor? Lordların seni ciddiye alması için ünün en az ${TK_REN} olmalı.`;
  if (tkRel(slot, k) < TK_REL) return 'Seni henüz tanımıyorum. Hayatımı bir yabancının eline bırakamam. Yine gel, konuşalım.';
  return '';
}

// ---- Yer ve lord el değiştirmesi ----
function tkPlc(s, o, bey = s.bey) { // garnizonuyla birlikte geçer
  const { gar, gtx } = s; if (s.owner === o) { s.bey = bey; return; } s.fief = 0; setOwner(s, o); Object.assign(s, { gar, gtx, bey });
}
function tkFresh(L, k, o) { // lordun yeni krallığındaki başlangıcı
  if (L.sfr) { const C = (worldState.cmp || [])[L.sfr]; if (C) C.l = C.l.filter(id => id !== L.id); L.sfr = 0; }
  Object.assign(L, { k, ex: undefined, fr: undefined, kr: undefined, mr: 0, wrn: 0, taz: undefined, inv: 0, think: 2, cd: 40 }, o || {});
}
const tkHome = L => { const h = homeOf(L) || nearestSeat(L.k, L.x, L.z); L.home = h ? h.id : -1; };
function tkScore(slot, k, L, p) { // yüksekse kralını bırakmaya hazır
  return -lordKr(L) * 0.7 + lrel(slot, L.id) * 0.6 + (estOf(L).length ? 0 : 14) + ({ hirsli: 8, onurlu: -8 }[perOf(L)] || 0) + p * 45;
}
const tkCands = (slot, k, p) => worldState.lords.filter(L => L.k === k && !L.dead && !L.pr && !L.cu && L.id !== KARA_BEY && L.npc === undefined).map(L => [tkScore(slot, k, L, p), L]).sort((a, b) => b[0] - a[0]);
function tkJoin(L) { // lord kralını bırakır; toprağı ve garnizonu da gelir (kralın oturduğu yer hariç)
  const a = tkA(), old = L.k, seat = kingSeat(old), lands = estOf(L).filter(s => s !== seat);
  lordDetach(L); tkFresh(L, 0);
  for (const s of lands) {
    tkPlc(s, 0);
    if (isSeat(s)) for (const o of worldState.lords) if (o !== L && o.k === old && o.home === s.id) { const n = nearestSeat(old, o.x, o.z); o.home = n ? n.id : -1; }
  }
  tkHome(L); if (!a.rb.includes(L.id)) a.rb.push(L.id); addRel(a.s, L.id, 10); lastRenderedSettleKey = '';
  return lands;
}
const tkRb = (k, L) => { if (!tkOn(k)) return 0; const a = tkA(); if (!a.rb.includes(L.id)) a.rb.push(L.id); return 1; }; // ikna edilen lord da davaya katılmış sayılır
function tkBack(L, k, kr) { // lord eski krallığına döner; oyuncunun önceki yerlerini götüremez
  const a = tkA(), lands = estOf(L); lordDetach(L); tkFresh(L, k, { kr });
  for (const s of lands) if (a.own.includes(s.id)) s.bey = -1; else tkPlc(s, k);
  tkHome(L);
}
function tkBeyler() { // krallık geçiciydi: yoldaş beyler yanına döner
  for (const L of realmLords().filter(q => q.npc !== undefined)) { if (L.pr) freeLord(L, 0); for (const s of landsOf(L)) s.bs = 0; dismissBey(L); }
}
function warStop(k) { // savaş hâlini sessizce kapatır (12m endWarPl de bunu kullanır)
  const W = worldState; padKingdomArrays(W); W.kw[k] = 0; W.wars[k] = 0; W.offer[k] = 0; { const T = tenOf(0, k); T.v = 0; T.c = {}; T.q = 0; }
  for (const L of W.lords) if (L.k === k && (L.st === 'siege' || L.st === 'march')) { const t = setlOf(L.tgt); if (t && t.owner === 0) { L.st = 'idle'; L.cd = 30; } }
  for (const q of SETTLEMENTS) if (q.owner === 0 && q.bs && (lordById(q.bs) || {}).k === k) q.bs = 0;
}
const tkLog = (slot, t) => { const ps = PL(slot); ps.ql = (ps.ql || []).concat([`${dateText(worldState.day)} · Taht davası: ${t}`]).slice(-25); };
const tkAdlar = l => l.length > 3 ? `${l.slice(0, 3).join(', ')} ve ${l.length - 3} lord daha` : l.join(', ');

// ---- Desteklemek ----
function tkSupport(slot, k, say) {
  const e = tkSupErr(slot, k); if (e) return say(`“${e}”`);
  const W = worldState, T = tkInit(), ps = PL(slot), C = TK[k], d = W.day || 0; padKingdomArrays(W);
  const a = { k, s: slot, d, rl: W.realm ? 1 : 0, cap: kingSeat(k).id, sl: kingdomSeats(k).map(s => s.id), vl: SETTLEMENTS.filter(s => !isSeat(s) && s.owner === k).map(s => s.id), own: SETTLEMENTS.filter(s => s.owner === 0).map(s => s.id),
    ld: W.lords.filter(L => L.k === k && !L.cu && L.id !== KARA_BEY).map(L => L.id), rb: [], n: 0, hz: 0, nj: d + 3 };
  if (W.cmp && W.cmp[k]) campEnd(k, 'off'); if (W.cmpA) W.cmpA[k] = 0; dvnInit().s[k] = 0;
  if (ps.army) disbandArmy(slot);
  if (ps.sworn === k) { // bu kralın lordu: tımar kale ve şehirleri seninle isyan eder, köyler krala kalır
    for (const s of fiefsOf(slot)) { s.fief = 0; if (isSeat(s)) { tkPlc(s, 0, -1); a.own.push(s.id); } }
    ps.sworn = 0; ps.bk = 0; ps.call = null; ps.dvT = 0;
  }
  warTrust(k, W.truce[k] > 0); W.kw[k] = 1; W.truce[k] = 0; W.pact[k] = 0; W.offer[k] = 0; W.wars[k] = 0; { const w = warRec(k); w.g = 'tac'; w.why = `${C.n} tahtta hak istiyor`; }
  addKRel(slot, k, -15); addRel(slot, KING_ID(k), -60);
  T.a = a; T.pd = 0; W.realm = 1; ps.cmp = [...cmpAll(slot), { i: C.i, d }]; tkKn(slot, k, 2); syncRealmName();
  // İlk katılanlar: en az iki lord, en çok beşte ikisi; biri mutlaka toprağıyla gelir
  const all = tkCands(slot, k, 0), max = Math.max(2, Math.floor(all.length * 0.4)), pick = all.filter(([v], i) => i < max && (i < 2 || v >= 12)).map(q => q[1]);
  const land = L => estOf(L).some(s => isSeat(s) && s.id !== a.cap), L1 = !pick.some(land) && (all.find(q => land(q[1])) || [])[1]; if (L1) pick.splice(-1, 1, L1);
  for (const L of pick) tkJoin(L);
  a.n = tkProg(a).n; gainCmdXp(slot, 40);
  wnews(`👑 ${names[slot]}, ${KINGDOMS[k].n} tahtı için ${C.n} adına ayaklandı! ${KINGS[k].n} savaş ilan etti.`, 1);
  if (pick.length) wnews(`🤝 Kralını bırakıp size geçen lordlar: ${pick.map(L => L.n).join(', ')}.`, 1);
  tkLog(slot, `${C.n} desteklendi`); lastRenderedSettleKey = '';
  say(`“${C.ok}”\n(${C.n} yanına katıldı. ${KINGDOMS[k].n} ile savaştasın. Size geçen lordlar: ${tkAdlar(pick.map(L => L.n)) || 'yok'}.)`);
}

// ---- Her gün (ev sahibinde) ----
function tkDay() {
  const T = tkInit(), W = worldState, d = W.day || 0; if (T.pd) tkPardonDay(T.pd, d);
  const a = T.a; if (!a) return; const ps = PL(a.s), C = TK[a.k];
  if (!tkMine(a.s, a.k)) ps.cmp = [...cmpAll(a.s), { i: C.i, d }];
  if (d % 3 === 0) tkSet(a.s, a.k, tkRel(a.s, a.k) + 1); // birlikte geçen günler
  tkReady(); if (!T.a) return;
  if (d >= a.nj) {
    const P = tkProg(a), q = tkCands(a.s, a.k, P.n / Math.max(1, P.tot))[0]; a.nj = d + 3;
    if (q && q[0] >= 14 && Math.random() < 0.6) { const l = tkJoin(q[1]); a.nj = d + 5; wnews(`🤝 ${q[1].n}, ${KINGS[a.k].n} yanından ayrılıp ${C.n} safına geçti${l.length ? `; ${l.map(yerAd).slice(0, 2).join(' ve ')} da onunla geldi` : ''}.`, 1); tkReady(); }
  }
}
function tkReady() { // yer alınınca ve her gün: taht hazır mı, dava çöktü mü
  const a = tkA(); if (!a) return; const P = tkProg(a), C = TK[a.k];
  if (P.n > a.n) { tkSet(a.s, a.k, tkRel(a.s, a.k) + 3 * (P.n - a.n)); for (const L of worldState.lords) if (L.k === a.k && !L.cu) addKr(L, -2 * (P.n - a.n)); }
  a.n = P.n;
  if (!P.n && !kingdomSeats(a.k).length) return tkFail();
  if (P.ok && !a.hz) { a.hz = 1; wnews(`👑 ${KINGDOMS[a.k].n} tahtı boş kaldı! ${C.n} ile konuş ve kararını ver.`, 1); if (a.s === mySlot()) showToast(`👑 ${C.n} seninle konuşmak istiyor: taht hazır!`); }
  else if (!P.ok) a.hz = 0;
}
// ---- Davanın kapanışı ----
function tkClose(slot, keep) { // keep: evlenince yanında kalır
  const T = tkInit(), a = T.a, i = TK[a.k].i; T.a = 0; worldState.realm = keep || a.rl ? 1 : 0;
  if (!keep) { const ps = PL(slot); cmpReturnGear(slot, i); ps.cmp = cmpAll(slot).filter(c => c.i !== i); }
  syncKings(); syncRealmName(); lastRenderedSettleKey = '';
}
function tkFail() { // krallık üçüncü bir gücün eline geçti
  const T = tkInit(), a = T.a, C = TK[a.k]; warStop(a.k);
  if (!a.rl) { for (const sl of activeSlots()) disbandArmy(sl); tkBeyler(); for (const L of realmLords()) goIndep(L, 'git'); }
  T.gn[a.k] = 1; wnews(`💔 ${KINGDOMS[a.k].n} parçalandı; ${C.n} için alınacak bir taht kalmadı. Davanız sona erdi.`, 1); tkLog(a.s, `${KINGDOMS[a.k].n} yıkıldı`); tkClose(a.s);
}
const tkEndErr = slot => { const a = tkA(); return !a || a.s !== slot ? 'Süren bir dava yok.' : gameState !== 'world' || worldState.pending ? 'Bunu burada konuşamayız. Dışarı çıkalım.' : PL(slot).captive > 0 ? 'Önce kendi zincirini kır.' : ''; };
const tkCrownErr = slot => { const e = tkEndErr(slot); if (e) return e; const P = tkProg(); return P.ok ? '' : `Daha erken. ${P.cap ? `Ülkenin çoğu bizim olmalı: ${P.need - P.n} kale ya da şehir daha gerekiyor.` : `Önce ${yerAd(setlOf(tkA().cap))} alınmalı; taht orada.`}`; };
function tkWedErr(slot) {
  const e = tkCrownErr(slot); if (e) return e; const a = tkA(), ps = PL(slot), C = TK[a.k];
  if (ps.sworn) return 'Bir krala yeminliyken olmaz.';
  if (((ps.ch || {}).g || 'm') === C.g) return 'Biz iyi dostuz; bunu böyle sevelim.';
  return ps.spouse ? 'Sen evlisin. Bunu duymamış olayım.' : tkRel(slot, a.k) < TK_WED ? 'Sana güveniyorum, ama kalbim henüz o kadar emin değil. Biraz daha zaman geçirelim.' : '';
}
// Ödül: başkent dışındaki en iyi yer ve köyleri (önce şehir, önce sahipsiz)
function tkReward(a) {
  const s = a.sl.filter(id => id !== a.cap && !a.own.includes(id)).map(setlOf).filter(q => q && (q.owner === 0 || q.owner === a.k)).sort((x, y) => (y.type === 'city') - (x.type === 'city') || (y.owner === 0) - (x.owner === 0) || !!plcLord(x) - !!plcLord(y))[0];
  return s ? [s, ...vilsOf(s).filter(v => a.vl.includes(v.id) && (v.owner === 0 || v.owner === a.k)).slice(0, 3)] : [];
}
// 1) Taht iddiacının: oyuncu başkomutan olur; kendi krallığı varsa iki hükümdar müttefik olur
function tkCrown(slot, say) {
  const e = tkCrownErr(slot); if (e) return say(`“${e}”`);
  const W = worldState, T = tkInit(), a = T.a, k = a.k, C = TK[k], ps = PL(slot), rw = tkReward(a), old = KINGS[k].n;
  for (const sl of activeSlots()) disbandArmy(sl); warStop(k); if (!a.rl) tkBeyler();
  for (const s of rw) { const B = plcLord(s); s.bey = -1; if (B && a.rb.includes(B.id)) addRel(slot, B.id, -5); }
  T.cr[k] = 1; syncKings();
  for (const L of W.lords.slice()) {
    if (L.cu || L.npc !== undefined) continue;
    if (L.k === 0 && (a.rb.includes(L.id) || !a.rl)) { tkBack(L, k, 45); addRel(slot, L.id, 10); }
    else if (L.k === -1 && L.ex === k && a.ld.includes(L.id)) { tkFresh(L, k, { kr: 10 }); tkHome(L); }
    else if (L.k === k) { L.kr = Math.max(5, lordKr(L)); if (lrel(slot, L.id) < 0) { ps.lr = ps.lr || {}; ps.lr[L.id] = 0; } }
  }
  for (const s of SETTLEMENTS) if (s.owner === 0 && !a.own.includes(s.id) && !(a.rl && rw.includes(s)) && (!a.rl || a.sl.includes(s.id) || a.vl.includes(s.id))) {
    tkPlc(s, k, plcLord(s) ? s.bey : -1); if (isSeat(s) && rosterTotal(s.gar || {}) < 12) s.gar = capRoster({ ...gdefOf(s) }, 12); // yeni kralın nöbetçileri
  }
  for (const s of rw) if (a.rl) { if (s.owner !== 0) tkPlc(s, 0, -1); } else { if (s.owner !== k) tkPlc(s, k, -1); s.fief = slot + 1; s.bey = -1; }
  for (const L of W.lords) if (L.k === k && !L.cu) tkHome(L);
  const cs = kingSeat(k); if (cs) cs.bey = -1;
  for (const sl of activeSlots()) { const q = PL(sl); q.lr = q.lr || {}; q.lr[KING_ID(k)] = sl === slot ? 80 : Math.max(20, q.lr[KING_ID(k)] || 0); knAdd(sl, KING_ID(k), sl === slot ? KN_3 : 1); }
  tkClose(slot); ps.renown = (ps.renown || 0) + 40; ps.inf = r2((ps.inf || 0) + 50);
  const yer = rw.map(yerAd).join(', ');
  if (a.rl) {
    W.ally[k] = 1; W.pact[k] = (W.day || 0) + 90; W.trust[k] = 90; W.truce[k] = 0;
    wnews(`👑 ${old} tahtından indirildi! ${C.un}, ${KINGDOMS[k].n} tahtına çıktı. İki krallık artık müttefik.`, 1);
  } else {
    ps.merc = 0; ps.mercT = 0; ps.sworn = k; ps.bk = k; ps.vm = 20;
    wnews(`👑 ${old} tahtından indirildi! ${C.un}, ${KINGDOMS[k].n} tahtına çıktı. ${names[slot]} onun başkomutanı oldu.`, 1);
  }
  tkLog(slot, `${C.un} tahta çıktı`); checkDefeat();
  say(`“${C.tac}”\n(${a.rl ? 'Krallıklarınız müttefik oldu.' : 'Ona yemin ettin; seferlerini sen yöneteceksin.'} ${yer ? `${a.rl ? 'Sende kalan' : 'Sana verilen'} topraklar: ${yer}. ` : ''}Ün +40, nüfuz +50.)`);
}
// 2) Evlilik: krallık oyuncunun hanedanına katılır
function tkWed(slot, say) {
  const e = tkWedErr(slot); if (e) return say(`“${e}”`);
  const W = worldState, T = tkInit(), a = T.a, k = a.k, C = TK[k], ps = PL(slot), d = W.day || 0, old = KINGS[k].n, git = [];
  warStop(k); if (W.cmp && W.cmp[k]) campEnd(k, 'off'); dvnInit().s[k] = 0;
  for (const L of W.lords.slice()) {
    if (L.cu || L.npc !== undefined || L.id === KARA_BEY || !(L.k === k || L.k === -1 && L.ex === k && a.ld.includes(L.id))) continue;
    if (L.k === k && lordKr(L) >= 30 && lrel(slot, L.id) <= -20) { goIndep(L, 'git'); git.push(L.n); continue; } // eski krala çok bağlı olan taç tanımaz
    const lands = estOf(L); if (L.pr) freeLord(L, 20); lordDetach(L); tkFresh(L, 0); for (const s of lands) tkPlc(s, 0);
    ps.lr = ps.lr || {}; ps.lr[L.id] = Math.max(5, (ps.lr[L.id] || 0) + 10);
  }
  for (const s of SETTLEMENTS) if (s.owner === k) tkPlc(s, 0, plcLord(s) ? s.bey : -1);
  for (const L of realmLords()) tkHome(L);
  ps.spouse = { n: C.n, k, from: `${KINGDOMS[k].n} hanedanı`, d, tk: 1 }; T.gn[k] = 1; tkSet(slot, k, Math.max(80, tkRel(slot, k)));
  tkClose(slot, 1); ps.renown = (ps.renown || 0) + 40; ps.inf = r2((ps.inf || 0) + 50);
  wnews(`💍 ${old} tahtından indirildi! ${names[slot]} ile ${C.n} evlendi; ${KINGDOMS[k].n} toprakları ${KINGDOMS[0].n} oldu.`, 1);
  if (git.length) wnews(`🕊️ ${tkAdlar(git)} yeni tacı tanımadı ve bağımsız kaldı.`, 1);
  tkLog(slot, `${C.n} ile evlendin`); checkVictory();
  say(`“${C.evet}”\n(Artık evlisiniz ve tahtı paylaşıyorsunuz. ${KINGDOMS[k].n} lordları ve toprakları senin yönetiminde. Ün +40, nüfuz +50.)`);
}
// 3) Yarı yolda bırakmak: iddiacı düşman olur, lordların güveni düşer, savaş sürer
function tkLeave(slot, say) {
  const e = tkEndErr(slot); if (e) return say(`“${e}”`);
  const W = worldState, T = tkInit(), a = T.a, k = a.k, C = TK[k], ps = PL(slot), live = kAlive(k);
  for (const sl of activeSlots()) disbandArmy(sl); if (!a.rl) tkBeyler();
  for (const L of W.lords.slice()) {
    if (L.k !== 0 || L.cu || L.npc !== undefined) { if (L.k === k && !L.cu) addRel(slot, L.id, -5); continue; }
    const rb = a.rb.includes(L.id); addRel(slot, L.id, rb ? -20 : -5); if (!rb && a.rl) continue;
    if (rb && live && estOf(L).length) tkBack(L, k, -10); else goIndep(L, 'git');
  }
  tkSet(slot, k, -80); ps.tkb = { ...(ps.tkb || {}), [k]: 1 }; for (const o of AI_KS) if (o !== k) addTrust(o, -5);
  tkClose(slot);
  if (live) { W.kw[k] = 1; const w = warRec(k); w.g = 'def'; w.why = 'yarım kalan taht davası'; T.pd = { k, s: slot, d: (W.day || 0) + 3, t: 0, sl: a.sl.concat(a.vl).filter(id => !a.own.includes(id)) }; } else warStop(k);
  wnews(`💔 ${names[slot]}, ${C.n} davasını yarı yolda bıraktı. Ona inanan lordlar dağıldı${live ? `; ${KINGS[k].n} ile savaş sürüyor` : ''}.`, 1); tkLog(slot, `${C.n} yarı yolda bırakıldı`);
  say(`“${C.git}”`);
}
// ---- Kralın affı: birkaç gün sonra mektup gelebilir ----
const AF_P = { savasci: [0.45, 550], temkinli: [0.7, 400], tuccar: [0.85, 300] };
function tkPardonDay(P, d) {
  const T = tkInit(), W = worldState, ps = PL(P.s); if (!W.kw[P.k] || !kAlive(P.k) || ps.sworn) { T.pd = 0; return; }
  if (d < P.d) return; P.d = d + 8; P.t++; const q = AF_P[kPers(P.k)] || AF_P.temkinli;
  if (Math.random() < q[0]) { T.pd = 0; offerEv(P.s, { ty: 'aff', k: P.k, g: q[1], sl: P.sl }); } else if (P.t >= 3) T.pd = 0;
}
const affYer = o => (o.sl || []).map(setlOf).filter(s => s && s.owner === 0);
function affView(ms, o) {
  const y = affYer(o), st = y.filter(isSeat), n = y.length - st.length, t = [...st.map(yerAd), ...(n ? [`${n} köy`] : [])].join(', ');
  return { title: '📜 Kralın ulağı', role: `${KINGDOMS[o.k].n} · af mektubu`, text: `“${KINGS[o.k].n} yazdırdı: O sözde varisi bıraktığını duydum. ${t ? `Benden aldığın yerleri geri ver (${t}), üstüne` : 'Bana'} ${o.g} dinar öde; bu iş burada kapansın.”`,
    btn: [['🕊️ Affı kabul et', 'yes', false, 'btn primary', PL(ms).gold < o.g ? { no: `“${o.g} dinarın yok ki.”` } : null], ['✖️ Reddet', 'no', false]] };
}
function affTalk(slot, o, a, say) {
  const ps = PL(slot), W = worldState; if (a !== 'yes') return say('Ulak: “Kralıma cevabını iletirim. Savaş sürüyor.”');
  if (!W.kw[o.k]) return say('Ulak: “Savaş zaten bitmiş.”'); if (ps.gold < o.g) return say('Ulak: “Kesen yetmiyor.”');
  ps.gold -= o.g; endWarPl(o.k, `${KINGS[o.k].n}, ${names[slot]} adlı kişiyi bağışladı`);
  for (const s of affYer(o)) { const B = plcLord(s); if (B && B.npc === undefined) continue; tkPlc(s, o.k, -1); }
  ps.lr = ps.lr || {}; ps.lr[KING_ID(o.k)] = Math.max(-15, lrel(slot, KING_ID(o.k)));
  say(`Ulak: “${KINGS[o.k].n} seni bağışladı. Bir daha bu konu açılmayacak.”`);
}

// ---- Konuşma (kd 'T'; id: krallık) ----
function tkTalk(slot, k, a, say0) {
  const C = TK[k], ps = PL(slot), p = worldState.parties[slot]; if (!C) return; const say = m => { say0(m); };
  const mine = tkMine(slot, k), s = tkSeat(k);
  if (!mine && !(s && (p.inS === s.id + 1 && gameState === 'world' || salHas(slot) && salS(slot) === s))) return;
  tkKn(slot, k, 1); if (a === 'hi') return;
  if (a === 'chat') {
    if ((ps.tkb || {})[k]) return say('“Seninle konuşacak bir şeyim yok.”');
    if (talkCd(slot, 'I' + k) > 0) return say('“Az önce konuştuk. Biraz düşüneyim.”');
    setTalkCd(slot, 'I' + k, 30); tkSet(slot, k, tkRel(slot, k) + 4); const l = mine ? C.yol : C.ic, n = ps.tkc = ((ps.tkc || 0) + 1) % 60; return say(`“${l[n % l.length]}” (ilişki +4)`);
  }
  if (a === 'dava') { const ilk = ((ps.tkk || {})[k] || 0) < 2; if (ilk) { tkKn(slot, k, 2); if (!(ps.tkb || {})[k]) tkSet(slot, k, tkRel(slot, k) + 6); } return say(`“${C.dava}”${ilk ? ' (dinlediğin için ilişki +6)' : ''}`); }
  if (a === 'gift') {
    if ((ps.tkb || {})[k]) return say('“Altının sende kalsın.”'); if (talkCd(slot, 'J' + TK_ID(k)) > 0) return say('“Daha yeni verdin. Her gün hediye almak insanı borçlu hissettirir.”'); if (ps.gold < TK_GIFT) return say(`“${TK_GIFT} dinarın yok, ama düşünmen yeter.”`);
    ps.gold -= TK_GIFT; setTalkCd(slot, 'J' + TK_ID(k), 7 * DAY_SEC); tkSet(slot, k, tkRel(slot, k) + 8); return say('“Bunu bana değil, davama verdin say. Teşekkür ederim.” (ilişki +8)');
  }
  if (a === 'sup') return mine ? undefined : tkSupport(slot, k, say);
  if (!mine || !tkOn(k)) return;
  if (a === 'crown') return tkCrown(slot, say);
  if (a === 'wed') return tkWed(slot, say);
  if (a === 'leave') return tkLeave(slot, say);
}
