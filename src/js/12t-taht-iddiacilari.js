// ---------- 2.1.0: TAHT İDDİACILARI — 2.2.0: ASİ DEVLET ----------
// Her krallığın tahtında hakkı olduğunu söyleyen biri vardır; başka bir krallığın sarayında, kralın salonunda yaşar.
// Onu desteklersen yanına katılır ve kralıyla savaşa girersin. O krallıktan ilk yer alınınca asi devlet (RB, altıncı krallık) kurulur; yöneticisi iddiacıdır.
// Asiler yalnız kendi krallığının yerlerini ister; alınan her üç yerden biri oyuncunundur. İddiacının birliği oyuncunun yanından ayrılmaz, asi lordlar kendi başına savaşır.
//   W.tk : { a: süren dava | 0, r: asi devlet | 0, cr: [krallık → 1 tahta çıktı], gn: [krallık → 1 artık saraylarda yok], cd: [krallık → yeniden desteklenebileceği gün], pd: kralın af mektubu | 0 }
//   dava : { k, s: destekleyen oyuncu, d: gün, cap: başkent, sl: krallığın kale ve şehirleri, own: oyuncunun kendi yerleri (payları da burada), ld: krallığın lordları, n: alınan yer,
//            hz: tahtın kazanıldığı gün, nj: sıradaki katılma günü, c: son paydan beri alınan yer, cn: sayılan yerler, sh: oyuncunun payı, tn: en erken ateşkes günü }
//   ps.tkk[k]: 1 tanıştı · 2 davasını dinledi; ps.tkb[k]: yarı yolda bırakıldı; ps.bk: başkomutanı olduğu krallık; ilişkisi ps.lr[150 + k]
const TK0 = NPC_DEFS.length, TK_REN = 70, TK_REL = 25, TK_WED = 50, TK_GIFT = 200, TK_PAY = 0.75;
const TK_SHARE = 3, TK_CD = 42, TK_ARMY = 6, RB_GAR = 14, ATS_DAYS = 21, ATS_AGAIN = 14; // toprak payı, yeniden destek, çağrılan en çok lord, asi garnizonu, ateşkes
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
WAR_GOALS.tac = ['👑 Taht', 'Kralı tahtından indirip yerine desteklediğin iddiacıyı oturtmak. Bu savaş barışla bitmez; arada ancak kısa ateşkesler olur.'];

// ---- Durum ----
function tkInit(W = worldState) { if (!W.tk || !Array.isArray(W.tk.cr)) W.tk = { a: 0, r: 0, cr: kArr(), gn: kArr(), cd: kArr(), pd: 0 }; if (!Array.isArray(W.tk.cd)) W.tk.cd = kArr(); return W.tk; }
const tkA = () => (worldState.tk || {}).a || 0; // süren dava
const tkOn = k => k > 0 && !!tkA() && tkA().k === k;
const tkHz = k => tkOn(k) && !!tkA().hz; // taht kazanıldı, oyuncunun kararı bekleniyor
const rbS = () => (worldState.tk || {}).r || 0; // asi devlet
const realmReal = () => !!worldState.realm;
const rbAl = (k = RB) => k === RB && !!rbS() && !!tkA(); // asiler oyuncunun yanında
const rbCmd = slot => rbAl() && tkA().s === slot; // asi lordlara seslenebilen oyuncu
const ksLive = () => rbS() ? KS6 : AI_KS;
function kul(k) { return k === RB && rbS() ? rbS().k : k; } // asilerin askeri ve âdeti kendi krallığınınki gibidir
const tkCr = k => !!((worldState.tk || {}).cr || [])[k];
const tkRel = (slot, k) => lrel(slot, TK_ID(k));
const tkSet = (slot, k, v) => { const ps = PL(slot); ps.lr = ps.lr || {}; ps.lr[TK_ID(k)] = clamp(Math.round(v), -100, 100); };
const tkKn = (slot, k, v) => { const ps = PL(slot); ps.tkk = { ...(ps.tkk || {}), [k]: Math.max(v, (ps.tkk || {})[k] || 0) }; };
const tkMine = (slot, k) => !!TK[k] && cmpAll(slot).some(c => c.i === TK[k].i);
const tkEs = (slot, k) => tkMine(slot, k) && !tkOn(k); // davası bitip seninle evlenen
const bkOf = slot => { const ps = PL(slot); return ps.sworn && ps.bk === ps.sworn ? ps.bk : 0; }; // başkomutanı olduğu krallık
const KING0 = KINGS.map(K => K && { n: K.n, p: K.p });
const kKisa = k => KINGDOMS[k].n.split(' ')[0];
function syncKings() {
  for (const k of AI_KS) Object.assign(KINGS[k], tkCr(k) ? { n: TK[k].un, p: TK[k].p } : KING0[k]);
  const r = rbS(); KINGDOMS[RB].n = r ? `${kKisa(r.k)} Asileri` : 'Asiler'; Object.assign(KINGS[RB], r ? { n: TK[r.k].n, p: TK[r.k].p, cap: r.cap } : { n: 'Asi lider', p: 'temkinli', cap: -1 });
}
function tkLoad(v, swapped) {
  const T = v && Array.isArray(v.cr) ? { a: v.a || 0, r: v.r, cr: v.cr, gn: v.gn || kArr(), cd: v.cd || kArr(), pd: v.pd || 0 } : null; worldState.tk = T; // r yazılı değilse 2.1.0 kaydıdır (tkConv)
  if (T && swapped) { if (T.a) T.a.s = 1 - T.a.s; if (T.pd) T.pd.s = 1 - T.pd.s; }
  syncKings();
}
// İddiacının kaldığı saray: yazılı ev sahibi yıkıldıysa başka bir kralın yanına, o da yoksa oyuncunun şehrine sığınır. Terk edilen asi lider kendi yerinde oturur
function tkSeat(k) {
  const T = worldState.tk || {}; if (!TK[k] || tkOn(k) || tkCr(k) || (T.gn || [])[k]) return null;
  if (T.r && T.r.k === k) return kingSeat(RB);
  for (const o of [TK[k].h, ...AI_KS]) if (o !== k) { const s = kingSeat(o); if (s) return s; }
  return SETTLEMENTS.find(s => s.owner === 0 && s.type === 'city') || SETTLEMENTS.find(s => s.owner === 0 && isSeat(s)) || null;
}
const tksAt = s => s ? AI_KS.filter(k => tkSeat(k) === s) : [];
// Davanın ilerlemesi: üçüncü bir krallığın eline geçen yerler hesaba girmez. Başkent + yerlerin %75'i ya da lordların %75'i yeter
function tkProg(a = tkA()) {
  const biz = s => s.owner === 0 || s.owner === RB, live = a.sl.map(setlOf).filter(s => s && (biz(s) || s.owner === a.k)), n = live.filter(biz).length, cap = setlOf(a.cap), need = Math.max(1, Math.ceil(live.length * TK_PAY));
  const ld = a.ld.map(lordById).filter(Boolean), ln = ld.filter(L => L.k === RB).length, lneed = Math.max(2, Math.ceil(ld.length * TK_PAY));
  return { n, tot: live.length, need, cap: biz(cap), capO: cap.owner, ln, ltot: ld.length, lneed, ok: !!rbS() && (!kAlive(a.k) || biz(cap) && n >= need || ln >= lneed) };
}
function tkSupErr(slot, k) { // iddiacının ağzından; '' = kabul eder
  const ps = PL(slot), q = PL(1 - slot), T = worldState.tk || {}, bek = ((T.cd || [])[k] || 0) - (worldState.day || 0);
  if ((ps.tkb || {})[k]) return 'Bir kez güvendim. Bir daha asla.';
  if (tkA()) return tkA().s === slot ? 'Sen zaten bir tahtın peşindesin. İki davaya birden baş koyulmaz.' : 'Arkadaşın zaten bir tahtın peşinde. Önce o iş bitsin.';
  if (T.r) return `${KINGDOMS[RB].n} hâlâ savaşıyor. Bu topraklar ikinci bir ayaklanmayı kaldırmaz; önce o iş bitsin.`;
  if (bek > 0) return `Son yenilginin yarası taze. Adamlarımı toplamam için ${bek} gün daha gerek.`;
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
function tkMove(L, k, kr) { // lord toprağı ve garnizonuyla başka devlete geçer (kralın oturduğu yer hariç)
  const old = L.k, seat = kingSeat(old), lands = estOf(L).filter(s => s !== seat);
  lordDetach(L); tkFresh(L, k, kr === undefined ? {} : { kr });
  for (const s of lands) {
    tkPlc(s, k);
    if (isSeat(s)) for (const o of worldState.lords) if (o !== L && o.k === old && o.home === s.id) { const n = nearestSeat(old, o.x, o.z); o.home = n ? n.id : -1; }
  }
  tkHome(L); lastRenderedSettleKey = ''; return lands;
}
function tkJoin(L) { const l = tkMove(L, RB, 25); addRel(tkA().s, L.id, 10); return l; } // kralını bırakıp asilere katılır
const tkRb = k => tkOn(k) ? 1 : 0; // davada yanınıza geçen lordun yerine kral yeni lord atayamaz
function warStop(k) { // savaş hâlini sessizce kapatır (12m endWarPl de bunu kullanır)
  const W = worldState; padKingdomArrays(W); W.kw[k] = 0; W.wars[k] = 0; W.offer[k] = 0; { const T = tenOf(0, k); T.v = 0; T.c = {}; T.q = 0; }
  for (const L of W.lords) if (L.k === k && (L.st === 'siege' || L.st === 'march')) { const t = setlOf(L.tgt); if (t && t.owner === 0) { L.st = 'idle'; L.cd = 30; } }
  for (const q of SETTLEMENTS) if (q.owner === 0 && q.bs && (lordById(q.bs) || {}).k === k) q.bs = 0;
}
const tkLog = (slot, t) => { const ps = PL(slot); ps.ql = (ps.ql || []).concat([`${dateText(worldState.day)} · Taht davası: ${t}`]).slice(-25); };
const tkAdlar = l => l.length > 3 ? `${l.slice(0, 3).join(', ')} ve ${l.length - 3} lord daha` : l.join(', ');
const tkMsg = (slot, t) => { if (slot === mySlot()) showToast(t); else ev(['k', t]); };

// ---- Desteklemek: iddiacı yanına katılır; asi devlet ilk yer alınınca kurulur ----
function tkSupport(slot, k, say) {
  const e = tkSupErr(slot, k); if (e) return say(`“${e}”`);
  const W = worldState, T = tkInit(), ps = PL(slot), C = TK[k], d = W.day || 0; padKingdomArrays(W);
  const a = { k, s: slot, d, cap: kingSeat(k).id, sl: kingdomSeats(k).map(s => s.id), own: SETTLEMENTS.filter(s => s.owner === 0).map(s => s.id),
    ld: W.lords.filter(L => L.k === k && !L.cu && L.id !== KARA_BEY).map(L => L.id), n: 0, hz: 0, nj: d + 3, c: 0, cn: [], sh: [], tn: 0 };
  if (W.cmp && W.cmp[k]) campEnd(k, 'off'); if (W.cmpA) W.cmpA[k] = 0; dvnInit().s[k] = 0;
  if (ps.army) disbandArmy(slot);
  if (ps.sworn === k) { // bu kralın lordu: tımar kale ve şehirleri seninle isyan eder, köyler krala kalır
    for (const s of fiefsOf(slot)) { s.fief = 0; if (isSeat(s)) { tkPlc(s, 0, -1); a.own.push(s.id); a.sl = a.sl.filter(id => id !== s.id); } }
    ps.sworn = 0; ps.bk = 0; ps.call = null; ps.dvT = 0;
  }
  warTrust(k, W.truce[k] > 0); W.kw[k] = 1; W.truce[k] = 0; W.pact[k] = 0; W.offer[k] = 0; W.wars[k] = 0; tkGoal(k);
  addKRel(slot, k, -15); addRel(slot, KING_ID(k), -60);
  T.a = a; T.pd = 0; ps.cmp = [...cmpAll(slot), { i: C.i, d }]; tkKn(slot, k, 2); syncRealmName();
  a.n = tkProg(a).n; gainCmdXp(slot, 40);
  wnews(`👑 ${names[slot]}, ${KINGDOMS[k].n} tahtı için ${C.n} adına ayaklandı! ${KINGS[k].n} savaş ilan etti.`, 1);
  tkLog(slot, `${C.n} desteklendi`); lastRenderedSettleKey = '';
  say(`“${C.ok}”\n(${C.n} yanına katıldı. ${KINGDOMS[k].n} ile savaştasın. Bu krallıktan ilk kale ya da şehri alınca ${kKisa(k)} Asileri devleti kurulacak.)`);
}
const tkGoal = k => { const w = warRec(k); w.g = 'tac'; w.why = `${TK[k].n} tahtta hak istiyor`; };

// ---- Asi devlet ----
//   W.tk.r : { k: hak istediği krallık, d: kuruluş, cap: merkezi, rc: 1 tanındı, tr: ateşkesin biteceği gün | 0, (terk edilince) sl, ck, ld: kazanma hesabı }
function rbClean() { // savaş, ateşkes ve gerginlik defterlerinden altıncı devleti siler
  const W = sefInit(); padKingdomArrays(W);
  for (const o of KS6) W.war[RB][o] = W.war[o][RB] = 0;
  for (const q of ['kw', 'truce', 'wars', 'offer', 'pact', 'ally', 'dipCd']) W[q][RB] = 0;
  for (const m of [W.wr, W.tr2, W.ten]) for (const key in m) if (key.split('-').includes(String(RB))) delete m[key];
  for (const sl of [0, 1]) { const ps = PL(sl); if (ps && ps.lr) delete ps.lr[KING_ID(RB)]; }
}
function rbFound(k, cap) {
  const W = worldState, T = tkInit(), d = W.day || 0; rbClean();
  T.r = { k, d, cap, rc: 0, tr: 0 }; W.trust[RB] = 80; W.ktr[RB] = 500; dvnInit().tx[RB] = 1; rbFight(k, 0); syncKings();
}
function rbFight(k, y) { const W = sefInit(); W.war[RB][k] = W.war[k][RB] = 1; delete W.tr2[pkOf(k, RB)]; W.wr[pkOf(k, RB)] = { by: RB, why: `${TK[k].n} tahtta hak istiyor`, d: W.day || 0, y: { [k]: y, [RB]: y } }; }
function rbStart(a) { // kuruluş günü: ilk lordlar gelir, iddiacı birliğini kurar
  const d = worldState.day || 0, all = tkCands(a.s, a.k, 0.1), max = Math.max(2, Math.floor(all.length * 0.3)), pick = all.filter(([v], i) => i < max && (i < 2 || v >= 14)).map(q => q[1]);
  const land = L => estOf(L).some(s => isSeat(s) && s.id !== a.cap), L1 = !pick.some(land) && (all.find(q => land(q[1])) || [])[1]; if (L1) pick.splice(-1, 1, L1);
  for (const L of pick) tkJoin(L); a.nj = d + 4; a.tn = d + 10; tkUnit(a);
  wnews(`🚩 ${KINGDOMS[RB].n} devleti kuruldu! Başında ${TK[a.k].n} var; henüz hiçbir krallık onu tanımıyor.`, 1);
  if (pick.length) wnews(`🤝 Kralını bırakıp asilere katılan lordlar: ${pick.map(L => L.n).join(', ')}.`, 1);
  tkLog(a.s, `${KINGDOMS[RB].n} kuruldu`); tkMsg(a.s, `🚩 ${KINGDOMS[RB].n} kuruldu! ${TK[a.k].n} kendi birliğiyle yanında yürüyecek.`);
}
// Oyuncunun (ya da lordlarının) davalı krallıktan aldığı yer: 0 oyuncunun · 1 asilere geçti · 2 her üç yerden biri, oyuncunun payı · 3 ilk yer: devlet kuruldu, haberi verildi
function tkRoute(s, prev) {
  const T = tkInit(), a = T.a; if (!a || a.hz || prev !== a.k || s.owner !== 0 || !isSeat(s) || a.own.includes(s.id)) return 0;
  if (!a.cn.includes(s.id)) { a.cn.push(s.id); a.c++; }
  if (T.r && a.c >= TK_SHARE && s.id !== a.cap) { // sıra başkente geldiyse pay bir sonraki yere kalır
    a.c -= TK_SHARE; a.own.push(s.id); a.sh.push(s.id); tkLog(a.s, `${yerAd(s)} senin payın`); return 2;
  }
  const ilk = !T.r; if (ilk) rbFound(a.k, s.id); else if (s.id === a.cap) { T.r.cap = s.id; syncKings(); }
  tkPlc(s, RB, -1); s.gar = capRoster({ ...gdefOf(s) }, RB_GAR); s.gtx = {}; a.nj = Math.min(a.nj, (worldState.day || 0) + 1);
  if (ilk) { tkYerHaber(s, prev, 1); rbStart(a); return 3; } return 1; // alınan her yer yeni lordları cesaretlendirir
}
// Yerin alındığını bildiren haber
function tkYerHaber(s, prev, r) {
  if (r === 3) return;
  wnews(r === 1 ? `🏰 ${s.name} alındı ve ${KINGDOMS[RB].n} sancağına geçti. (${KINGDOMS[prev].n} kaybetti)` : r === 2 ? `🎁 ${TK[tkA().k].n} sözünü tuttu: ${s.name} senin payın! (${KINGDOMS[prev].n} kaybetti)` : `🏰 ${s.name} artık Sancak'ın! (${KINGDOMS[prev].n} kaybetti)`, 1);
}
// Asilerin kazandığı her meydan savaşı da kararsız lordları etkiler
function tkZafer(k) { const a = tkA(); if (!tkOn(k) || !rbS() || a.hz) return; for (const L of worldState.lords) if (L.k === k && !L.cu) addKr(L, -3); a.nj = Math.min(a.nj, (worldState.day || 0) + 1); }
// ---- İddiacının birliği (12i): oyuncunun yanından ayrılmaz ----
const tkCap = () => Math.min(60, 20 + 3 * kingdomSeats(RB).length);
function tkUnit(a) {
  const i = TK[a.k].i, c = cmpAll(a.s).find(q => q.i === i); if (!rbAl() || a.hz || !c || c.u || !kAlive(RB)) return;
  delete c.s; const L = cuMake(a.s, i, makeLordRoster(a.k, Math.min(tkCap(), 10 + 2 * kingdomSeats(RB).length))); L.g = 80;
}
function tkUnitOff(a, s) { // birlik kapanır; askerleri verilen yerin garnizonuna geçer
  const U = cmpUnit(TK[a.k].i); if (!U) return;
  if (s && !U.dead) { s.gar = s.gar || {}; for (const t in U.roster) if (U.roster[t] > 0) s.gar[t] = (s.gar[t] || 0) + U.roster[t]; } U.g = 0; cuBack(U, '');
}
function tkCall(slot) { // sefere çağır: yakındaki asi lordların hepsi orduya katılır
  const l = callableLords(slot).filter(L => L.k === RB).slice(0, Math.max(0, TK_ARMY - armyLords(slot).length)); for (const L of l) armyAction(slot, 'call', L.id); return l;
}

// ---- Her gün (ev sahibinde) ----
function tkDay() {
  const T = tkInit(), W = worldState, d = W.day || 0; if (T.pd) tkPardonDay(T.pd, d); if (T.r) rbDay(T, d);
  const a = T.a; if (!a) return; const ps = PL(a.s), C = TK[a.k];
  if (!tkMine(a.s, a.k)) ps.cmp = [...cmpAll(a.s), { i: C.i, d }];
  if (a.hz) { if (d > a.hz && (d - a.hz) % 7 === 0) tkMsg(a.s, `👑 ${C.n} kararını bekliyor. Görevler ekranından onunla konuş.`); return; }
  if (d % 3 === 0) tkSet(a.s, a.k, tkRel(a.s, a.k) + 1); // birlikte geçen günler
  tkReady(); if (T.a !== a || a.hz || !T.r) return;
  tkUnit(a); if (T.r.tr) return;
  if (d >= a.nj) {
    const P = tkProg(a), q = tkCands(a.s, a.k, P.n / Math.max(1, P.tot))[0]; a.nj = d + 3;
    if (q && q[0] >= 14 && Math.random() < 0.5) { const l = tkJoin(q[1]); a.nj = d + 4; wnews(`🤝 ${q[1].n}, ${KINGS[a.k].n} yanından ayrılıp ${KINGDOMS[RB].n} safına geçti${l.length ? `. Getirdiği toprak: ${l.map(yerAd).slice(0, 2).join(', ')}` : ''}.`, 1); tkReady(); if (T.a !== a || a.hz) return; }
  }
  atsDay(a, d);
}
function tkReady() { // yer alınınca ve her gün: taht kazanıldı mı, dava çöktü mü
  const a = tkA(); if (!a || a.hz) return; const P = tkProg(a);
  if (P.n > a.n) { tkSet(a.s, a.k, tkRel(a.s, a.k) + 3 * (P.n - a.n)); for (const L of worldState.lords) if (L.k === a.k && !L.cu) addKr(L, -2 * (P.n - a.n)); }
  a.n = P.n;
  if (rbS() ? !kAlive(RB) : !kAlive(a.k)) return rbS() ? tkLose() : tkFail();
  if (P.ok || a.hh && rbS()) tkWin(); // hh: 2.1.0 kaydında taht zaten hazırdı
}
function tkWatch() { // her adımda: ateşkes bozuldu mu
  const T = worldState.tk, a = T && T.a, W = worldState; if (!a) return;
  if (a.hz) { if (W.kw[a.k]) tkIhanet(); return; }
  if (T.r && T.r.tr) { if (W.kw[a.k] || !(W.truce[a.k] > 0)) rbWarOn(); }
  else if (!W.kw[a.k]) { W.kw[a.k] = 1; W.truce[a.k] = 0; tkGoal(a.k); }
}
// ---- Ateşkes ve tanınma ----
function atsDay(a, d) { // eski krallık yorulunca ya da yer kaybedince ateşkes ister; iddiacı kararı oyuncuya sorar
  const ps = PL(a.s); if (d < a.tn || ps.captive > 0 || !kAlive(a.k) || (ps.evQ || []).some(o => o.ty === 'ats')) return;
  const P = tkProg(a), lost = P.n / Math.max(1, P.tot), y = Math.max(((wrOf(a.k, RB) || { y: {} }).y || {})[a.k] || 0, warTired(a.k)); if (lost < 0.2 && y < TIRED) return;
  if (Math.random() > (0.15 + lost * 0.5 + (y >= WORN ? 0.3 : y >= TIRED ? 0.15 : 0)) * ({ savasci: 0.7, tuccar: 1.3 }[kPers(a.k)] || 1)) return;
  a.tn = d + ATS_AGAIN; offerEv(a.s, { ty: 'ats', k: a.k }); wnews(`🕊️ ${KINGS[a.k].n}, ${KINGDOMS[RB].n} devletinden ateşkes istedi.`, 1);
}
function atsView(ms, o) {
  const C = TK[o.k], rc = (rbS() || {}).rc;
  return { title: `👑 ${C.n}`, role: 'Ateşkes teklifi', text: `“${KINGS[o.k].n} elçi yollamış: ${ATS_DAYS} gün kılıçlar kınında kalsın diyor.${rc ? '' : ' Kabul edersek bizi devlet saydığını da ilan edecek; öteki krallar da onu izler.'} Biz yaralarımızı sararız, ama o da sarar. Ordunun başında sen varsın. Ne dersin?”`,
    btn: [['🕊️ Ateşkesi kabul edelim', 'yes', false, 'btn primary'], ['⚔️ Savaşa devam', 'no', false]] };
}
const atsK = id => { const o = (PL(mySlot()).evQ || []).find(q => q.id === id); return o && o.ty === 'ats' ? o.k : 0; };
function atsTalk(slot, o, x, say) {
  const T = tkInit(), a = T.a, C = TK[o.k]; if (!a || a.k !== o.k || !T.r || T.r.tr || a.hz || !worldState.kw[o.k]) return say(`${C.n}: “Elçi çoktan döndü. Artık önemi yok.”`);
  if (x !== 'yes') { a.tn = (worldState.day || 0) + ATS_AGAIN; return say(`${C.n}: “Öyleyse soluk aldırmayalım. İleri!”`); }
  const ilk = rbTruce(); say(`${C.n}: “Akıllıca. Adamlarımız dinlensin, surlar onarılsın. ${ATS_DAYS} gün sonra kaldığımız yerden süreriz.”${ilk ? `\n(Bütün krallıklar ${KINGDOMS[RB].n} devletini tanıdı. Ün +10)` : ''}`);
}
function rbTruce() {
  const W = sefInit(), T = tkInit(), r = T.r, a = T.a, k = r.k, d = W.day || 0, ilk = !r.rc;
  warStop(k); W.war[RB][k] = W.war[k][RB] = 0; delete W.wr[pkOf(k, RB)]; W.truce[k] = ATS_DAYS * DAY_SEC; r.tr = d + ATS_DAYS; W.tr2[pkOf(k, RB)] = r.tr; if (W.cmp[k]) campEnd(k, 'off');
  for (const L of W.lords) if (['siege', 'march', 'raid', 'chase'].includes(L.st) && !L.cu && (L.k === RB || L.k === k)) { const s = setlOf(L.tgt); if (L.st === 'chase' || s && !mayAtk(L, s)) { if (s && s.bs === L.id) s.bs = 0; L.st = 'idle'; } }
  for (const s of kingdomSeats(k)) { if (s.bld) leaveSiege(s.bld.o, s, 'ateşkes'); for (const p of W.parties) if (p.stv === s.id + 1) { p.stv = 0; s.hun = 0; } }
  wnews(`🕊️ ${KINGDOMS[k].n} ile ${KINGDOMS[RB].n} arasında ${ATS_DAYS} günlük ateşkes başladı.`, 1);
  if (ilk) { r.rc = 1; W.ktr[RB] = (W.ktr[RB] || 0) + 400; for (const o of AI_KS) if (o !== k) addTrust(o, 3); const ps = PL(a.s); ps.renown = (ps.renown || 0) + 10; tkSet(a.s, k, tkRel(a.s, k) + 5); wnews(`📜 Bütün krallıklar ${KINGDOMS[RB].n} devletini tanıdı!`, 1); tkLog(a.s, `${KINGDOMS[RB].n} tanındı`); }
  lastRenderedSettleKey = ''; return ilk;
}
function rbWarOn() { // ateşkes bitti ya da bozuldu
  const W = worldState, T = tkInit(), r = T.r, a = T.a, k = r.k; if (!r.tr) return; r.tr = 0; rbFight(k, 15);
  if (a) { W.kw[k] = 1; W.truce[k] = 0; tkGoal(k); a.tn = (W.day || 0) + ATS_AGAIN; }
  wnews(`⚔️ Ateşkes bitti! ${KINGDOMS[RB].n} ile ${KINGDOMS[k].n} arasındaki savaş yeniden başladı.`, 1);
}
// ---- Taht kazanıldı ----
function rbMerge(k, ld) { // asi devlet krallığın kendisi olur: kalan yerler ve lordlar yeni hükümdara bağlanır
  const W = sefInit(), T = tkInit(), r = T.r; for (const sl of [0, 1]) if (PL(sl)) disbandArmy(sl); if (W.cmp[k]) campEnd(k, 'off'); dvnInit().s[k] = 0;
  warStop(k); W.truce[k] = 0; const cap = setlOf(r.cap), hz = W.ktr[RB] || 0; T.cr[k] = 1;
  for (const L of W.lords.slice()) {
    if (L.cu || L.npc !== undefined || L.id === KARA_BEY) continue;
    if (L.k === RB) { const l = estOf(L); lordDetach(L); tkFresh(L, k, { kr: 45 }); for (const s of l) tkPlc(s, k); }
    else if (L.k === -1 && L.ex === k && ld.includes(L.id)) tkFresh(L, k, { kr: 10 });
    else if (L.k === k) { if (L.pr) freeLord(L, 20); L.kr = Math.max(5, lordKr(L)); }
  }
  for (const s of SETTLEMENTS) if (s.owner === RB) tkPlc(s, k, -1);
  rbClean(); T.r = 0; W.ktr[k] = (W.ktr[k] || 0) + hz; W.ktr[RB] = 0; syncKings(); if (!kingSeat(k) && cap) tkPlc(cap, k, -1);
  for (const L of W.lords) if (L.k === k && !L.cu) tkHome(L);
  const cs = kingSeat(k); if (cs) cs.bey = -1; lastRenderedSettleKey = '';
}
function tkWin() {
  const W = worldState, a = tkA(), k = a.k, C = TK[k], old = KINGS[k].n, asi = KINGDOMS[RB].n; a.git = W.lords.filter(L => L.k === k && !L.cu && lordKr(L) >= 30 && lrel(a.s, L.id) <= -20).map(L => L.id);
  for (const L of W.lords) if (L.k === RB) addRel(a.s, L.id, 10);
  tkUnitOff(a, kingSeat(RB)); a.hz = W.day || 1; const ps = PL(a.s); ps.evQ = (ps.evQ || []).filter(o => o.ty !== 'ats'); rbMerge(k, a.ld);
  ps.renown = (ps.renown || 0) + 40; ps.inf = r2((ps.inf || 0) + 50);
  wnews(`👑 ${old} tahtından indirildi! ${asi} artık ${KINGDOMS[k].n}; kalan bütün yerler ve lordlar ${C.n} önünde eğildi.`, 1); tkLog(a.s, `${KINGDOMS[k].n} tahtı kazanıldı`);
  tkMsg(a.s, `👑 Taht kazanıldı! ${C.n} seninle konuşmak istiyor. (ün +40, nüfuz +50)`);
}
// ---- Davanın kapanışı ----
function tkClose(slot, keep) { // keep: evlenince yanında kalır
  const T = tkInit(), a = T.a, i = TK[a.k].i; tkUnitOff(a); T.a = 0;
  if (!keep) { const ps = PL(slot); cmpReturnGear(slot, i); ps.cmp = cmpAll(slot).filter(c => c.i !== i); }
  syncKings(); syncRealmName(); lastRenderedSettleKey = '';
}
function tkFail() { // krallık üçüncü bir gücün eline geçti
  const T = tkInit(), a = T.a, C = TK[a.k]; warStop(a.k);
  T.gn[a.k] = 1; wnews(`💔 ${KINGDOMS[a.k].n} parçalandı; ${C.n} için alınacak bir taht kalmadı. Davanız sona erdi.`, 1); tkLog(a.s, `${KINGDOMS[a.k].n} yıkıldı`); tkClose(a.s); checkDefeat();
}
function rbDissolve(k) { // asi devlet dağılır: toprağı olan lord krala döner, topraksızların bir bölümü bağımsız kalır
  const W = worldState, T = tkInit(); for (const sl of [0, 1]) if (PL(sl)) disbandArmy(sl);
  for (const L of W.lords.slice()) if (L.k === RB && !L.cu) { if (kAlive(k) && (estOf(L).length || L.id % 2)) { const l = estOf(L); lordDetach(L); tkFresh(L, k, { kr: -10 }); for (const s of l) tkPlc(s, k); } else goIndep(L, 'git'); }
  for (const s of SETTLEMENTS) if (s.owner === RB) tkPlc(s, k, -1);
  rbClean(); T.r = 0; W.ktr[RB] = 0; syncKings(); for (const L of W.lords) if (L.k === k && !L.cu) tkHome(L);
}
function tkLose() { // asilerin hiç yeri kalmadı
  const T = tkInit(), W = worldState, a = T.a, k = a.k, C = TK[k], d = W.day || 0, asi = KINGDOMS[RB].n, ps = PL(a.s);
  rbDissolve(k); T.cd[k] = d + TK_CD; tkSet(a.s, k, tkRel(a.s, k) - 10); ps.evQ = (ps.evQ || []).filter(o => o.ty !== 'ats'); if (W.kw[k]) T.pd = { k, s: a.s, d: d + 3, t: 0, sl: [] }; tkClose(a.s); if (W.kw[k]) { const w = warRec(k); w.g = 'def'; w.why = 'yarım kalan taht davası'; }
  wnews(`💔 ${asi} son yerini de kaybetti ve dağıldı. ${C.n} yeniden saraya sığındı; adamlarını toplaması ${TK_CD} gün sürer.`, 1); tkLog(a.s, `${asi} yıkıldı`); checkDefeat();
}
const tkEndErr = slot => { const a = tkA(); return !a || a.s !== slot ? 'Süren bir dava yok.' : gameState !== 'world' || worldState.pending ? 'Bunu burada konuşamayız. Dışarı çıkalım.' : PL(slot).captive > 0 ? 'Önce kendi zincirini kır.' : ''; };
const tkCrownErr = slot => { const e = tkEndErr(slot); return e || (tkA().hz ? '' : 'Daha erken. Önce tahtı kazanalım.'); };
function tkWedErr(slot) {
  const e = tkCrownErr(slot); if (e) return e; const a = tkA(), ps = PL(slot), C = TK[a.k];
  if (ps.sworn) return 'Bir krala yeminliyken olmaz.';
  if (((ps.ch || {}).g || 'm') === C.g) return 'Biz iyi dostuz; bunu böyle sevelim.';
  return ps.spouse ? 'Sen evlisin. Bunu duymamış olayım.' : tkRel(slot, a.k) < TK_WED ? 'Sana güveniyorum, ama kalbim henüz o kadar emin değil. Biraz daha zaman geçirelim.' : '';
}
const tkPay = a => a.sh.map(setlOf).filter(s => s && s.owner === 0); // oyuncunun elindeki pay yerleri
function tkReward(a) { // hiç pay alamadıysa: başkent dışındaki en iyi yer (önce şehir, önce sahipsiz)
  return tkPay(a).length ? null : a.sl.filter(id => id !== a.cap).map(setlOf).filter(q => q && q.owner === a.k && q !== kingSeat(a.k)).sort((x, y) => (y.type === 'city') - (x.type === 'city') || !!plcLord(x) - !!plcLord(y))[0] || null;
}
function tkTahta(slot, r) { // iddiacı tahtına gider
  const a = tkA(), k = a.k; for (const sl of activeSlots()) { const q = PL(sl); q.lr = q.lr || {}; q.lr[KING_ID(k)] = sl === slot ? r : Math.max(20, q.lr[KING_ID(k)] || 0); knAdd(sl, KING_ID(k), sl === slot ? KN_3 : 1); }
  for (const L of worldState.lords) if (L.k === k && lrel(slot, L.id) < 0) { const ps = PL(slot); ps.lr = ps.lr || {}; ps.lr[L.id] = 0; }
}
// 1) Taht iddiacının: oyuncu başkomutan olur; kendi krallığı varsa iki hükümdar müttefik olur. Payı olan yerler her durumda oyuncunundur
function tkCrown(slot, say) {
  const e = tkCrownErr(slot); if (e) return say(`“${e}”`);
  const W = worldState, a = tkA(), k = a.k, C = TK[k], ps = PL(slot), s = tkReward(a), kr = !!W.realm, pay = tkPay(a); tkTahta(slot, 80); tkClose(slot);
  if (s) { const B = plcLord(s); if (B) addRel(slot, B.id, -5); if (kr) tkPlc(s, 0, -1); else { s.fief = slot + 1; s.bey = -1; } }
  if (kr) {
    W.ally[k] = 1; W.pact[k] = (W.day || 0) + 90; W.trust[k] = 90; W.truce[k] = 0; wnews(`👑 ${C.un}, ${KINGDOMS[k].n} tahtına oturdu. İki krallık artık müttefik.`, 1);
  } else {
    ps.merc = 0; ps.mercT = 0; ps.sworn = k; ps.bk = k; ps.vm = 20; gunYaz(slot, '👑', `${C.un} tahta oturdu; onun başkomutanı oldun.`); wnews(`👑 ${C.un}, ${KINGDOMS[k].n} tahtına oturdu. ${names[slot]} onun başkomutanı oldu.`, 1);
  }
  tkLog(slot, `${C.un} tahta çıktı`); checkDefeat();
  say(`“${C.tac}”\n(${kr ? 'Krallıklarınız müttefik oldu.' : 'Ona yemin ettin; seferlerini sen yöneteceksin.'}${s ? ` Sana verilen toprak: ${yerAd(s)}.` : pay.length ? ` Payın olan yerler sende kaldı: ${pay.map(yerAd).join(', ')}.` : ''})`);
}
// 2) Evlilik: krallık oyuncunun hanedanına katılır
function tkWed(slot, say) {
  const e = tkWedErr(slot); if (e) return say(`“${e}”`);
  const W = worldState, T = tkInit(), a = T.a, k = a.k, C = TK[k], ps = PL(slot), d = W.day || 0, git = []; if (W.cmp && W.cmp[k]) campEnd(k, 'off'); dvnInit().s[k] = 0; warStop(k);
  for (const L of W.lords.slice()) {
    if (L.cu || L.npc !== undefined || L.id === KARA_BEY || L.k !== k) continue;
    if ((a.git || []).includes(L.id)) { goIndep(L, 'git'); git.push(L.n); continue; } // eski krala çok bağlı olan taç tanımaz
    const lands = estOf(L); if (L.pr) freeLord(L, 20); lordDetach(L); tkFresh(L, 0); for (const s of lands) tkPlc(s, 0);
    ps.lr = ps.lr || {}; ps.lr[L.id] = Math.max(5, (ps.lr[L.id] || 0) + 10);
  }
  for (const s of SETTLEMENTS) if (s.owner === k) tkPlc(s, 0, plcLord(s) ? s.bey : -1);
  for (const L of realmLords()) tkHome(L);
  ps.spouse = { n: C.n, k, from: `${KINGDOMS[k].n} hanedanı`, d, tk: 1 }; T.cr[k] = 0; T.gn[k] = 1; tkSet(slot, k, Math.max(80, tkRel(slot, k))); W.realm = 1; tkClose(slot, 1);
  gunYaz(slot, '💍', `${C.n} ile evlendin; ${KINGDOMS[k].n} toprakları seninle birleşti.`);
  wnews(`💍 ${names[slot]} ile ${C.n} evlendi; ${KINGDOMS[k].n} toprakları ${KINGDOMS[0].n} oldu.`, 1);
  if (git.length) wnews(`🕊️ ${tkAdlar(git)} yeni tacı tanımadı ve bağımsız kaldı.`, 1);
  tkLog(slot, `${C.n} ile evlendin`); checkVictory();
  say(`“${C.evet}”\n(Artık evlisiniz ve tahtı paylaşıyorsunuz. ${KINGDOMS[k].n} lordları ve toprakları senin yönetiminde.)`);
}
// 3) Dost kalmak: yemin de evlilik de yok
function tkDost(slot, say) {
  const e = tkCrownErr(slot); if (e) return say(`“${e}”`); const W = worldState, a = tkA(), k = a.k, C = TK[k], s = tkReward(a), d = W.day || 0; tkTahta(slot, 60); tkClose(slot); if (s) tkPlc(s, 0, -1);
  W.pact[k] = d + 90; W.trust[k] = Math.max(75, W.trust[k] || 0); W.truce[k] = 0; wnews(`👑 ${C.un}, ${KINGDOMS[k].n} tahtına oturdu. ${names[slot]} ile dost kaldılar.`, 1); tkLog(slot, `${C.un} tahta çıktı, dost kaldınız`); checkDefeat();
  say(`“${C.tac} Yolun hep açık olsun, dostum.”\n(90 gün saldırmazlık sözü verildi.${s ? ` Sana verilen toprak: ${yerAd(s)}.` : ' Payın olan yerler sende kaldı.'})`);
}
function tkIhanet() { // taht kazanıldıktan sonra kendi hükümdarına saldırdın
  const a = tkA(), slot = a.s, k = a.k, C = TK[k], ps = PL(slot); ps.tkb = { ...(ps.tkb || {}), [k]: 1 }; ps.renown = Math.max(0, (ps.renown || 0) - 30); tkClose(slot);
  ps.lr = ps.lr || {}; ps.lr[KING_ID(k)] = -80; wnews(`💔 ${C.un}, ${names[slot]} tarafından sırtından vuruldu. ${KINGDOMS[k].n} artık düşman.`, 1); tkLog(slot, `${C.un} sana düşman oldu`);
}
// 4) Yarı yolda bırakmak: tanınmış devlet ayakta kalır ve düşman olur, tanınmamış devlet dağılır. Payı olan yerler iki durumda da oyuncunundur
function tkLeave(slot, say) {
  const e = tkEndErr(slot) || (tkA().hz ? 'Taht kazanıldı. Şimdi yalnız kararını söyle.' : ''); if (e) return say(`“${e}”`);
  const W = worldState, T = tkInit(), a = T.a, k = a.k, C = TK[k], ps = PL(slot), r = T.r, asi = KINGDOMS[RB].n, kal = r && r.rc, d = W.day || 0;
  for (const sl of activeSlots()) { disbandArmy(sl); const p = W.parties[sl], s = p.inS && setlOf(p.inS - 1); if (s && s.owner === RB) exitSettlement(sl); }
  for (const L of W.lords) if (!L.cu) { if (L.k === RB) addRel(slot, L.id, -25); else if (L.k === k || L.k === 0 && L.npc === undefined) addRel(slot, L.id, -5); }
  tkUnitOff(a, kal ? kingSeat(RB) : null); tkSet(slot, k, -80); ps.tkb = { ...(ps.tkb || {}), [k]: 1 }; ps.renown = Math.max(0, (ps.renown || 0) - 30); ps.evQ = (ps.evQ || []).filter(o => o.ty !== 'ats'); for (const o of AI_KS) if (o !== k) addTrust(o, -5);
  if (kal) { r.sl = a.sl; r.ck = a.cap; r.ld = a.ld; } else if (r) rbDissolve(k);
  tkClose(slot);
  if (kal) { padKingdomArrays(W); W.kw[RB] = 1; W.wars[RB] = 0; W.trust[RB] = 10; const w = warRec(RB); w.g = 'def'; w.why = 'yarı yolda bırakılan dava'; ps.lr[KING_ID(RB)] = -60; }
  if (W.kw[k] && kAlive(k)) { const w = warRec(k); w.g = 'def'; w.why = 'yarım kalan taht davası'; T.pd = { k, s: slot, d: d + 3, t: 0, sl: [] }; }
  wnews(`💔 ${names[slot]}, ${C.n} davasını yarı yolda bıraktı. ${kal ? `${asi} artık ona düşman.` : r ? `${asi} dağıldı.` : ''}`, 1); tkLog(slot, `${C.n} yarı yolda bırakıldı`);
  say(`“${C.git}”\n(Ün −30, lordlarla ilişkin düştü.${kal ? ` ${asi} tanınmış bir devlet olduğu için ayakta; artık düşmanın.` : ''})`);
}
// ---- Asi devletin günü; oyuncu davayı bıraktıysa kendi başına kazanır ya da yıkılır ----
function rbDay(T, d) {
  const r = T.r, k = r.k; if (r.tr && d >= r.tr) rbWarOn(); if (atWar(k, RB)) { warWear(k, RB, 0.8); warWear(RB, k, 0.4); } if (T.a) return;
  if (!kAlive(RB)) {
    const n = KINGDOMS[RB].n; for (const L of worldState.lords.slice()) if (L.k === RB) goIndep(L, 'yok'); rbClean(); T.r = 0; T.gn[k] = 1; syncKings(); wnews(`🏚️ ${n} yıkıldı. ${TK[k].n} kayıplara karıştı.`, 1); return;
  }
  const P = tkProg({ k, sl: r.sl || [], cap: r.ck ?? r.cap, ld: r.ld || [] }); if (!P.ok) return;
  const n = KINGDOMS[RB].n, old = KINGS[k].n, dus = worldState.kw[RB]; rbMerge(k, r.ld || []); if (dus) { worldState.kw[k] = 1; const w = warRec(k); w.g = 'def'; w.why = 'yarı yolda bırakılan dava'; }
  for (const sl of activeSlots()) { const ps = PL(sl); if ((ps.tkb || {})[k]) { ps.lr = ps.lr || {}; ps.lr[KING_ID(k)] = -60; } }
  wnews(`👑 ${old} tahtından indirildi! ${n} artık ${KINGDOMS[k].n}; tahtta ${TK[k].un} var.`, 1); checkDefeat();
}
// ---- 2.1.0 kaydında süren dava yeni düzene çevrilir (22: lordlar ve beyler yüklendikten sonra) ----
function tkConv() {
  const T = worldState.tk, a = T && T.a, W = worldState; if (!T || T.r !== undefined) return; T.r = 0; if (!a) return syncKings();
  const rb = a.rb || [], rl = a.rl; Object.assign(a, { hh: a.hz ? 1 : 0, hz: 0, c: 0, cn: [], sh: [], tn: 0 }); delete a.rb; delete a.rl; delete a.vl; W.realm = rl ? 1 : 0;
  for (const sl of [0, 1]) if (PL(sl)) disbandArmy(sl);
  if (!rl) for (const L of realmLords().filter(q => q.npc !== undefined)) { if (L.pr) freeLord(L, 0); for (const s of landsOf(L)) s.bs = 0; dismissBey(L); } // krallık geçiciydi: yoldaş beyler yanına döner
  const al = a.sl.map(setlOf).filter(s => s && s.owner === 0 && !a.own.includes(s.id)).sort((x, y) => (y.id === a.cap) - (x.id === a.cap) || !!plcLord(y) - !!plcLord(x)), n = Math.min(Math.floor(al.length / TK_SHARE), Math.max(0, al.length - 1));
  a.cn = al.map(s => s.id); a.c = al.length - n * TK_SHARE; for (const s of n ? al.slice(-n) : []) { if (s.id === a.cap) continue; s.bey = -1; a.own.push(s.id); a.sh.push(s.id); }
  if (al.length) {
    const R = al.filter(s => s.owner === 0 && !a.sh.includes(s.id)); rbFound(a.k, R[0].id); const lk = W.lords.filter(L => L.k === 0 && !L.cu && L.npc === undefined && (!rl || rb.includes(L.id))), est = lk.map(L => estOf(L).filter(s => !a.own.includes(s.id)));
    for (const s of R) tkPlc(s, RB, -1); lk.forEach((L, i) => { tkFresh(L, RB, { kr: 25 }); for (const s of est[i]) if (s.owner === RB) s.bey = L.id; });
    for (const L of lk) tkHome(L); for (const s of R) if (rosterTotal(s.gar || {}) < 6) s.gar = capRoster({ ...gdefOf(s) }, RB_GAR); a.nj = (W.day || 0) + 3; a.tn = (W.day || 0) + 5;
  }
  W.kw[a.k] = 1; tkGoal(a.k); a.n = tkProg(a).n; syncKings(); syncRealmName();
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
  if (a === 'dost') return tkDost(slot, say);
  if (a === 'call') { if (!rbCmd(slot)) return; const l = tkCall(slot); return say(l.length ? `“Haber saldım. ${tkAdlar(l.map(L => L.n))} yola çıktı; ordunun başında sen varsın.”` : armyLords(slot).some(L => L.k === RB) ? '“Gelebilecek herkes zaten yanımızda.”' : '“Şu an çağırabileceğimiz kimse yok. Ya uzaktalar ya da kuşatmadalar.”'); }
  if (a === 'with' || a === 'rec') { cuAct(slot, `ord:${C.i}:${a}`); return say(a === 'rec' ? '“Köyleri dolaşıp asker toplayacağım. Fazla uzaklaşmam.”' : '“Yanındayım. Nereye gidersen oraya.”'); }
  if (a === 'leave') return tkLeave(slot, say);
}
