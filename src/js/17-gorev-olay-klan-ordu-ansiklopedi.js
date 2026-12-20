// ---------- ANA GÖREV ZİNCİRİ (0.7: Köylü — Kül) ----------
const QUESTS = [
  { t: 'Gönüllü topla', d: 'Birliğini 10 askere çıkar. Köy ve kalelerden asker al.' },
  { t: 'İlk kan', d: 'Yolları kesen bir eşkıya çetesini yen.' },
  { t: 'İntikam', d: 'Köyünü yakan Kara Sancak Kaçakları\'nı bul ve yen. Haritanın kuzeyinde, Kastron ile Sideron kaleleri arasında saklanıyorlar.' },
  { t: 'Kılıç kirası', d: 'Mektubun mührü Arion Krallığı\'nın dükü Dük Palas\'a ait. Bir krallığın şehir ya da kalesine git ve paralı asker sözleşmesi imzala (10 ün gerekir). Arion\'un düşmanları seni kiralar.' },
  { t: 'İlk sefer', d: 'Sözleşmeliyken işvereninin düşmanlarına karşı 3 savaş kazan: lord orduları ya da kuşatmalar. ({cnt}/3)' },
  { t: 'Dük Palas', d: 'Arion Krallığı\'nın dükü Dük Palas\'ın ordusunu sahada yen. Haritada 🛡️ Dük Palas etiketini ara. (Arion sana düşman olmalı.)' },
  { t: 'Yemin', d: 'Ünün 40 olunca bir krallığın başkentine git, kralın huzuruna çık ve yemin et (kralın sana bakışı eksi olmamalı). Karşılığında bir köy tımarı alırsın. Kralların oturduğu yerler haritada 👑 ile işaretli.' },
  { t: 'Tımar', d: 'Kendi kaleni kazan: hükümdarının düşmanlarından bir kale ya da şehir kuşat ya da bir lordun kuşatmasına katıl. Alınan yer senin tımarın olur.' },
  { t: 'Sefer çağrısı', d: 'Hükümdarının lordları bir kuşatmaya başlayınca seni çağırır (📯). Çağrıya uy ve kuşatmaya katıl.' },
  { t: 'Taç', d: 'Kendi sancağını aç. Bağımsızken bir kalen ya da şehrin varsa orada krallık ilan et (60 ün, 500🪙) ya da tımar kalende hükümdarına isyan et.' },
  { t: 'Vasallar', d: 'Krallığının bir kale ya da şehrine vasal lord ata (600🪙). Lordların krallığının düşmanlarıyla kendi başına savaşır.' },
  { t: 'Tek sancak', d: 'Bütün kale ve şehirleri kendi krallığının sancağı altında birleştir ({own}/{tot}). 👑 Krallıklar ekranından savaş ve barış ilan edebilirsin.' },
  { t: 'Zafer', d: 'Diyar tek sancak altında. Sefer tamamlandı; dilediğin kadar oynamaya devam edebilirsin.' }
];
const STORIES = {
  q1: ['Yola çıkış', 'Etrafında artık bir avuç değil, bir birlik var. Köylüler sana "{ad} {unvan}" demeye başladı bile.\n\nŞimdi yolları kesen çetelerden birini dağıt; adın duyulsun, adamların kan görsün.'],
  q2: ['İz', 'Yendiğin eşkıyalardan biri konuştu: Kara Sancak Kaçakları kuzeyde, Kastron ile Sideron kaleleri arasında kamp kurmuş.\n\nOnlar seni beklemiyor. Bu sefer kül olan onlar olacak.'],
  q3: ['Kül soğudu', 'Kara Sancak\'ın çadırları yanıyor. Çete liderinin üstünden bir lordun mühürlü mektubu çıktı: Yeşilova\'yı yaktıran oymuş.\n\nİntikamın ilk yarısı alındı. Bir lorda karşı durmak için ise bir krallığın kılıcı olmak gerekecek.\n\nMühür, Arion Krallığı\'nın dükü Dük Palas\'a ait.\n\n(Ödül: her oyuncuya 150 dinar, 60 XP, 10 ün.)'],
  q4: ['Kılıç kirası', 'Sözleşme imzalandı. Artık bir krallığın kılıcısın: ücretini al, düşmanlarına sefer aç.\n\nBir paralı askerin adı, savaş meydanında duyulur. İşvereninin düşmanlarına karşı üç zafer kazan.'],
  q5: ['İz sürmek', 'Esir aldığınız bir subay konuştu: Kara Sancak\'ı besleyen Dük Palas, ordusuyla Arion topraklarında dolaşıyor.\n\nOnu sahada yakalayın. Ordusu güçlü; tek başına değil, hazırlıklı gidin.'],
  q6: ['Kılıcın sesi', 'Dük Palas\'ın sancağı çamura düştü; kendisi canını zor kurtarıp kaçtı. Adınız artık kralların sofrasında anılıyor.\n\nBir paralı asker için bu kadarı yeter. Ama toprak, unvan ve yemin başka bir hikaye: bir hükümdara diz çök, karşılığında toprak al.\n\n(Ödül: her oyuncuya 200 dinar, 80 XP, 15 ün ve bir Çelik Kılıç.)'],
  q7: ['Yemin', 'Taht salonunda dizini kırdın, kılıcını hükümdarın ayaklarına koydun. Artık bir vasalsın: hükümdarın düşmanları senin düşmanın, onun savaşları senin derdin.\n\nKarşılığında bir köy verdi; vergisi senin. Ama bir köy, bir lordu lord yapmaz. Kendi kaleni kazan.'],
  q8: ['Taş duvarlar', 'Surlara artık senin sancağın çekildi. Vergisi senin, garnizonu senin; düşerse utancı da senin.\n\nDüşman lordları bu kaleyi geri almak isteyecek. Garnizonu güçlü tut ve hükümdarın çağırdığında yanında ol.\n\n(Ödül: her oyuncuya 150 dinar, 10 ün.)'],
  q9: ['Lord', 'Çağrıya uydun; hükümdarının sancağı ile seninki aynı surlara yürüdü. Lordlar artık {hanedan} adını saygıyla anıyor.\n\nBir köylü olarak yola çıktın; bugün adın beylerle birlikte anılıyor. Sırada taç var: ya bir hükümdara isyan et ya da boş toprakta kendi sancağını dik.\n\n(Ödül: her oyuncuya 250 dinar, 100 XP ve bir Savaş Atı.)'],
  q10: ['Taç', 'Sancağın artık bir krallığın sancağı. Yeşilova\'nın külünden doğan {hanedan} Hanedanı, kralların masasına oturdu.\n\nAma bir kral tek başına her surda duramaz. Kale ve şehirlerine güvendiğin beyler ata; onlar da senin adına savaşsın.'],
  q11: ['Beyler', 'İlk beyin yemin etti. Artık krallığın senin olmadığın yerde de savaşıyor.\n\nDiyarda başka sancaklar da dalgalanıyor. Savaş ilan et, barış satın al, ama sonunda bütün kale ve şehirler tek sancak altında birleşmeli.\n\n(Ödül: her oyuncuya 300 dinar, 15 ün ve bir Pul Zırh.)'],
  win: ['Tek sancak', 'Bütün kale ve şehirlerde artık senin sancağın dalgalanıyor. Küllerden doğan {hanedan} Hanedanı bir ülkenin kaderini değiştirdi.\n\nYeşilova\'nın külü soğudu; yerinde bir krallık yükseldi.\n\nSefer zaferle bitti. Dilersen diyarı gezmeye ve savaşmaya devam edebilir, ☰ menüden kaydedip ana menüye dönebilirsin.'],
  lose: ['Düşen sancak', 'Diyarın bütün kale ve şehirleri artık {krallik} hükmüne girdi. {hanedan} Hanedanı\'nın yükselttiği sancak bu seferde tutunamadı ve ülke tek bir tacın altında toplandı.\n\nBu bir yenilgi, ama hikâyen burada bitmek zorunda değil. Dilersen oynamaya devam edip toprakları geri alabilir ya da ☰ menüden yeni bir sefer başlatabilirsin.']
};
// 1.26: dört sayfalık giriş; her sayfanın arkasında oyunun kendi haritası görünür
const INTRO = [
  ['Diyar', 'Yıl 1250. Diyar beş sancak arasında bölünmüş: doğuda Kayra Beyliği, güneyde Safarid Sultanlığı, batıda Arion Krallığı, kuzeyde Severia Knezliği ile Valen Krallığı.\n\nHükümdarlar birbirine kılıç çekerken yollar eşkıyaya kaldı. Köylüyü koruyan yok.'],
  ['Ocak', 'Yeşilova, Kayra toprağında küçük bir köy. {tam}, sen burada büyüdün.\n\nBabandan sana iki şey kaldı: eski bir kılıç ve ocağının adı: {hanedan}.'],
  ['Kül', 'Bir gece Kara Sancak Kaçakları köyü bastı. Ambarlar yandı, sürüler dağıldı.\n\nSabah olduğunda geride yalnız kül ve birkaç öfkeli genç kalmıştı.'],
  ['Yemin', 'Küllerin başında ant içtin: bu ocak sönmeyecek. Bir gün {hanedan} adı diyarın dört bir yanında anılacak.\n\nYanında {dost}. Yola koyul, {ad} {unvan}: köylerden gönüllü topla, on kişilik bir birlik kur.']
];
let introPage = -1, introFire = null;
function storyFill(t) {
  const fn = PL(0).ch.fn || names[0];
  return t.replace(/\{(ad|tam|unvan|hanedan|dost|krallik)\}/g, (m, k) => k === 'ad' ? fn : k === 'tam' ? names[0] : k === 'unvan' ? plTitle(0)
    : k === 'hanedan' ? dynName() : k === 'krallik' ? (KINGDOMS[worldState.lost] ? KINGDOMS[worldState.lost].n : '') : mode === 'solo' ? 'can dostun' : `can dostun ${names[1]}`);
}
// Sayfa kamerası: [x, z, uzaklık, eğim]
function introCam() {
  const v = SETTLEMENTS.find(x => x.id === 7), p = worldState.parties[0];
  const c = SETTLEMENTS.find(x => x.id === 0);
  return [[c.x, c.z, 58, 0.75], [v.x, v.z, 24, 0.7], [v.x, v.z, 27, 0.55], [p.x, p.z, 17, 0.5]][introPage];
}
function setIntroFire(on) {
  if (introFire) { worldDecorGroup.remove(introFire); introFire = null; }
  if (!on) return;
  const v = SETTLEMENTS.find(x => x.id === 7), g = new THREE.Group();
  g.position.set(v.x, HW(v.x, v.z), v.z);
  const fm = new THREE.MeshBasicMaterial({ color: 0xff8a1f }), ym = new THREE.MeshBasicMaterial({ color: 0xffd23a });
  const sm = new THREE.MeshBasicMaterial({ color: 0x2b2724, transparent: true, opacity: 0.55, depthWrite: false });
  for (const [x, z] of [[-1.6, -1.0], [1.7, -0.6], [0.1, 1.6]]) {
    for (let i = 0; i < 3; i++) { const f = mesh(CONE(0.5, 1.5, 6), i ? fm : ym, x + (i - 1) * 0.55, 2.3, z + (i % 2) * 0.4); f.userData.fire = i + x; g.add(f); }
    for (let i = 0; i < 6; i++) { const k = mesh(SPH(0.6), sm, x, 3, z); k.userData.smoke = i / 6 + x * 0.13; g.add(k); }
  }
  worldDecorGroup.add(g); introFire = g;
}
function animIntroFire(t) {
  if (!introFire) return;
  for (const o of introFire.children) {
    if (o.userData.smoke !== undefined) {
      const k = ((t * 0.16 + o.userData.smoke) % 1 + 1) % 1;
      o.position.y = 2.6 + k * 8; o.scale.setScalar(0.5 + k * 2.2);
    } else { const f = 0.8 + Math.sin(t * 11 + o.userData.fire * 4) * 0.25; o.scale.set(f, f * 1.2, f); }
  }
}
function introShow(i) {
  introPage = i;
  const last = i === INTRO.length - 1;
  $('storyTitle').textContent = INTRO[i][0];
  $('storyText').textContent = storyFill(INTRO[i][1]);
  $('storyDots').textContent = INTRO.map((x, n) => n === i ? '●' : '○').join('');
  $('storyDots').classList.remove('hidden');
  $('btnStory').textContent = last ? '⚔️ Sefere başla' : 'Devam';
  $('btnStorySkip').classList.toggle('hidden', last);
  $('storyModal').classList.add('intro'); $('storyModal').classList.remove('hidden');
  document.body.classList.add('intro');
  setIntroFire(i === 2);
}
function closeStory() {
  introPage = -1; setIntroFire(false);
  document.body.classList.remove('intro');
  $('storyModal').classList.add('hidden'); $('storyModal').classList.remove('intro');
  $('storyDots').classList.add('hidden'); $('btnStorySkip').classList.add('hidden');
}
function showStory(id) {
  if (mode === 'client') return; // 1.26: hikaye yalnız seferi kurana gösterilir
  if (id === 'intro') { introShow(0); return; }
  const st = STORIES[id]; if (!st) return;
  closeStory();
  $('storyTitle').textContent = st[0];
  $('storyText').textContent = storyFill(st[1]);
  $('btnStory').textContent = 'Devam';
  $('storyModal').classList.remove('hidden');
}
$('btnStory').onclick = () => { if (introPage >= 0 && introPage < INTRO.length - 1) introShow(introPage + 1); else closeStory(); };
$('btnStorySkip').onclick = closeStory;
// Hikaye okunurken ve seçim beklerken dünya durur; misafir bunu küçük bir bilgi penceresiyle görür
function storyUI() {
  const q = worldState.quest, host = mode !== 'client';
  if (host) q.hold = gameState === 'world' && !$('storyModal').classList.contains('hidden') ? 1 : 0;
  const show = gameState === 'world' && (host ? !!q.ask : !!(q.ask || q.hold));
  $('storyAsk').classList.toggle('hidden', !show);
  if (!show) return;
  $('saBtns').classList.toggle('hidden', !host);
  $('saTitle').textContent = host ? 'İLK GÖREV TAMAM' : '📜 HİKAYE';
  const t = host ? 'Artık bir birliğin var. Bundan sonrası senin kararın.\n\nHikayeyi geçersen ana görevler ve ödülleri kapanır; köy, kale ve lord görevleri sürer. Bu seçim geri alınamaz.'
    : `${names[0]} hikayede ilerliyor. Birazdan devam edeceksiniz…`;
  if ($('saText').textContent !== t) $('saText').textContent = t;
}
function chooseStory(skip) {
  const q = worldState.quest;
  if (mode === 'client' || !q.ask) return;
  q.ask = 0; q.skip = skip ? 1 : 0;
  $('storyAsk').classList.add('hidden');
  if (skip) showToast('🗺️ Serbest oyun: diyar senin.'); else showStory('q' + q.step);
  saveCampaign();
}
$('btnStoryGo').onclick = () => chooseStory(false);
$('btnStoryFree').onclick = () => chooseStory(true);
function checkQuest() {
  const q = worldState.quest;
  if (q.skip || q.ask) return; // 1.26: serbest oyun ya da seçim bekleniyor
  // 0.8: paralı asker sözleşmesi imzalanınca "Kılıç kirası" tamamlanır
  if (q.step === 3 && q.done && (PL(0).merc || (mode !== 'solo' && PL(1).merc))) q.step = 4;
  if (q.step === 6 && !q.done6) {
    q.done6 = 1;
    for (const s of [0, 1]) { PL(s).gold += 200; gainCmdXp(s, 80); PL(s).renown += 15; giveItem(s, 'w2'); }
  }
  // 0.9: Lord zinciri
  const coopQ = mode !== 'solo';
  // Adımlar arasında en az 8 sn: her adımın hikayesi ayrı görünsün
  if ((worldState.qcd || 0) <= 0) {
    const st0 = q.step;
    if (q.step === 6 && (PL(0).sworn || (coopQ && PL(1).sworn))) q.step = 7;
    else if (q.step === 7 && SETTLEMENTS.some(s => s.fief && s.type !== 'village')) q.step = 8;
    else if (q.step === 8 && q.called) q.step = 9;
    if (q.step !== st0) worldState.qcd = 8;
  }
  if (q.step >= 8 && !q.done8) { q.done8 = 1; for (const s of [0, 1]) { PL(s).gold += 150; PL(s).renown += 10; } }
  if (q.step >= 9 && !q.done9) { q.done9 = 1; for (const s of [0, 1]) { PL(s).gold += 250; gainCmdXp(s, 100); giveItem(s, 'h2'); } }
  // 1.0: Kral zinciri
  if ((worldState.qcd || 0) <= 0) {
    const st1 = q.step;
    if (q.step === 9 && worldState.realm) q.step = 10;
    else if (q.step === 10 && realmLords().length) q.step = 11;
    else if (q.step === 11 && worldState.won) q.step = 12;
    if (q.step !== st1) worldState.qcd = 8;
  }
  if (q.step >= 11 && !q.done11) { q.done11 = 1; for (const s of [0, 1]) { PL(s).gold += 300; PL(s).renown += 15; giveItem(s, 'a3'); } }
  if (q.step === 0) {
    const coop = mode !== 'solo';
    if (partyCount(worldState.parties[0]) >= 10 || (coop && partyCount(worldState.parties[1]) >= 10)) q.step = 1;
  }
  q.shown = q.shown || 0;
  if (q.step > q.shown) {
    q.shown = q.step;
    if (q.step === 1) q.ask = 1; else ev(['story', 'q' + q.step]); // 1.26: ilk görevden sonra oyuncu seçer
    if (q.step === 3 && !q.done) {
      q.done = 1;
      for (const s of [0, 1]) { PL(s).gold += 150; gainCmdXp(s, 60); PL(s).renown += 10; }
    }
  }
}
// 1.8: alt bar (Bannerlord düzeni)
const setTxt = (id, t) => { const el = $(id); t = String(t); if (el.textContent !== t) el.textContent = t; };
function updateStatBar(me) {
  const sl = mySlot(), p = worldState.parties[sl];
  setTxt('dateTxt', SEASON_IC[seasonIdx()] + ' ' + dateText(worldState.day) + ' ' + (isNight() ? '🌙' : '☀️')); applySeasonLook(); // 1.57.0
  setTxt('hudGold', me.test ? '∞' : me.gold);
  const net = me.net || 0, nEl = $('hudNet');
  setTxt('hudNet', (net > 0 ? '+' : '') + net);
  nEl.className = net < 0 ? 'neg' : 'pos';
  setTxt('hudRen', me.renown);
  setTxt('hudInf', Math.floor(me.inf || 0));
  setTxt('hudXp', `Sv${me.lvl}` + (me.pts ? ` (+${me.pts})` : ''));
  setTxt('hudTier', clanTier());
  if (p) {
    setTxt('hudTroops', partyCount(p) + '/' + (p.cap || partyCap(sl)));
    setTxt('hudPow', calcRosterPower(p.roster, moraleOf(sl)) + armyPow(sl));
    const days = Math.floor(me.food / foodNeed(p));
    setTxt('hudFood', me.test ? '∞' : (me.food || 0)); setTxt('hudFoodD', '(' + days + 'g)'); // 1.58.0: erzak sayısı artık güncellenir
    $('hudFoodD').className = days <= 3 ? 'neg' : '';
    setTxt('hudSpd', mapSpeed(p).toFixed(1)); $('hudSpd').parentElement.title = `Harita hızı (${spdName(partyBaseSpd(p))}${overLoad(sl) ? ' · aşırı yük −%25' : ''})`; $('hudSpd').className = overLoad(sl) ? 'neg' : '';
  }
  setTxt('hudMorale', me.morale);
  // zaman düğmeleri: hangisi etkin
  const flow = !!worldState.flow, fast = flow && timeScale > 1;
  $('btnPause').classList.toggle('on', !flow);
  $('btnPlay').classList.toggle('on', flow && !fast);
  $('btnFast').classList.toggle('on', fast);
  setTxt('tsTxt', timeScale > 1 ? timeScale + '×' : '');
  // ordu simgesi
  const a = me.army, ab = $('btnArmy');
  ab.classList.toggle('on', !!a);
  ab.classList.toggle('dim', !armyOk(sl));
  ab.title = a ? `Ordu: ${a.l.length} lord · birlik %${Math.round(a.coh)}` : (armyOk(sl) ? 'Ordu kur (nüfuzla lord çağır)' : 'Ordu kurmak için bir krallığa bağlı olmalısın');
  if (clock - modalT > 0.6) {
    modalT = clock;
    if (!$('armyModal').classList.contains('hidden')) renderArmy();
    if (!$('clanModal').classList.contains('hidden')) renderClan();
    if (!$('questModal').classList.contains('hidden')) renderQuests();
  }
}
let modalT = 0;
// Görevler: rozet etkin görev sayısını gösterir, yeni bir şey olunca kırmızı yanıp söner
let questSeenKey = '', questKey = '';
function questItems() {
  const q = worldState.quest || { step: 0 };
  const Q = QUESTS[Math.min(q.step, QUESTS.length - 1)];
  const ps = PL(mySlot());
  const items = [];
  const seats = SETTLEMENTS.filter(s => s.type !== 'village');
  if (!worldState.won && !q.skip) items.push(['m' + q.step, `📜 Ana görev: ${Q.t}`, Q.d.replace('{cnt}', q.cnt || 0).replace('{own}', seats.filter(s => s.owner === 0).length).replace('{tot}', seats.length)]);
  if (ps.call) {
    const L = lordById(ps.call.lid), s = SETTLEMENTS.find(x => x.id === ps.call.sid);
    items.push(['c' + ps.call.lid + '.' + ps.call.sid, '📯 Çağrı', `${L ? L.n : ''} seni ${s ? s.name : ''} kuşatmasına çağırıyor. Kalan: ${Math.ceil(ps.call.t)} sn`]);
  }
  if (ps.task) items.push(['t' + ps.task.gn + taskText(ps.task).length, `📜 Görev (${ps.task.gn})`, `${taskText(ps.task)} Kalan: ${Math.ceil(ps.task.t)} sn`]);
  if (ps.merc && KINGDOMS[ps.merc]) items.push(['p' + ps.merc, '🗡️ Paralı askerlik', `${KINGDOMS[ps.merc].n} için savaşıyorsun. Kalan: ${Math.ceil(ps.mercT)} sn · Ücret ${mercWage(worldState.parties[mySlot()])}🪙 / gün`]);
  return items;
}
function renderQuestLine() {
  const items = questItems();
  questKey = items.map(i => i[0]).join('|');
  if (!$('questModal').classList.contains('hidden')) questSeenKey = questKey;
  const b = $('questBadge');
  setTxt('questBadge', items.length);
  b.classList.toggle('hidden', !items.length);
  b.classList.toggle('new', questKey !== questSeenKey);
}
function renderQuests() {
  const q = worldState.quest || { step: 0 }, ps = PL(mySlot());
  const items = questItems();
  let h = '<div class="sec-h">Etkin görevler</div>';
  h += items.length ? items.map(i => `<div class="list-row"><b class="g">${i[1]}</b><div style="margin-top:3px;opacity:.9">${i[2]}</div></div>`).join('') : '<div class="list-row" style="opacity:.7">Etkin görev yok.</div>';
  const done = QUESTS.slice(0, Math.min(q.step, QUESTS.length)).map(Q => '✅ Ana görev: ' + Q.t);
  if (worldState.won && q.step >= QUESTS.length - 1) done.push('✅ Ana görev: ' + QUESTS[QUESTS.length - 1].t);
  const log = (ps.ql || []).slice().reverse().map(t => '✅ ' + t);
  h += '<div class="sec-h">Tamamlananlar</div>';
  h += (log.length || done.length) ? log.concat(done.reverse()).map(t => `<div class="list-row" style="opacity:.85">${t}</div>`).join('') : '<div class="list-row" style="opacity:.7">Henüz tamamlanan görev yok.</div>';
  $('questBody').innerHTML = h;
}
const openModal = id => { $(id).classList.remove('hidden'); };
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => $(b.dataset.close).classList.add('hidden'));
$('btnQuest').onclick = () => { renderQuests(); openModal('questModal'); questSeenKey = questKey; };
$('btnChar').onclick = () => { renderPartyModal(); showPartyTab('tabCmd'); openModal('partyModal'); };
$('btnInv').onclick = () => { renderPartyModal(); showPartyTab('tabEq'); openModal('partyModal'); };
$('btnClan').onclick = () => { renderClan(); openModal('clanModal'); };
$('btnEncy').onclick = () => { renderEncy(); openModal('encyModal'); };
$('btnArmy').onclick = () => { renderArmy(); openModal('armyModal'); };
// ☰ menü: ansiklopedi, olaylar, kayıt, bot, ayarlar ve çıkış
$('btnHam').onclick = () => $('hamMenu').classList.toggle('hidden');
const hamClose = () => $('hamMenu').classList.add('hidden');
$('btnHamEncy').onclick = () => { hamClose(); $('btnEncy').click(); };
$('btnHamEvents').onclick = () => { hamClose(); renderEvents(); openModal('eventsModal'); };
$('btnHamSave').onclick = () => {
  hamClose();
  if (mode === 'client') { showToast('Seferi ev sahibi kaydeder; ondan iste ya da aşağıdan yuvaya kaydettir.'); }
  openSlots('save');
};

// ---- Olaylar (haber geçmişi) ----
const newsLog = [];
function renderEvents() {
  $('eventsBody').innerHTML = newsLog.length ? newsLog.slice().reverse().map(n => `<div class="list-row"><span style="opacity:.6;font-size:11px">${n[0]}</span><div>${n[1]}</div></div>`).join('') : '<div class="list-row" style="opacity:.7">Henüz bir olay yok.</div>';
}

// ---- Klan ----
function renderClan() {
  const ms = mySlot(), t = clanTier(), r = clanRen();
  const next = t < 5 ? TIER_REN[t + 1] : 0, prev = TIER_REN[t];
  const pct = t < 5 ? Math.round((r - prev) / (next - prev) * 100) : 100;
  let h = `<div class="list-row"><div class="rh"><b class="g" style="font-size:15px">${flagImg(0)}${clanName()}</b><span style="font-size:12px">👤 ${names[0]} ${plTitle(0)}${mode !== 'solo' ? ` · ${names[1]} ${plTitle(1)}` : ''}</span></div><div class="rh"><span>Kademe ${t} · ${TIER_N[t]}</span></div>
    <div class="pbar"><i style="width:${pct}%"></i></div>
    <div style="font-size:11.5px;opacity:.85">Klan ünü ${r}${t < 5 ? ` / ${next} (sonraki kademe: ${TIER_N[t + 1]})` : ' · en yüksek kademe'}. Klanın ünü en ünlü üyesinin ünüdür.</div></div>`;
  h += '<div class="sec-h">Kademeler</div>';
  for (let i = 0; i <= 5; i++) h += `<div class="list-row" style="${i === t ? 'border-color:var(--gold)' : i > t ? 'opacity:.6' : ''}"><div class="rh"><b>${i}. ${TIER_N[i]}</b><span style="font-size:11px">ün ${TIER_REN[i]}</span></div><div style="font-size:11.5px;opacity:.85">Birlik kapasitesi +${i * 5}${TIER_UNLOCK[i] ? ' · ' + TIER_UNLOCK[i] : ''}</div></div>`;
  // Üyeler
  h += '<div class="sec-h">Üyeler</div>';
  const slots = mode === 'solo' ? [0] : [0, 1];
  for (const sl of slots) {
    const ps = PL(sl), p = worldState.parties[sl];
    h += `<div class="list-row"><div class="rh"><b>${names[sl]}</b><span>Sv${ps.lvl} · ün ${ps.renown} · 🔷${Math.floor(ps.inf || 0)}</span></div><div style="font-size:11.5px;opacity:.85">👥 ${partyCount(p)}/${p.cap || partyCap(sl)} asker · ⚡${calcRosterPower(p.roster, moraleOf(sl))}${ps.sworn ? ' · ' + KINGDOMS[ps.sworn].n + ' vasalı' : ''}${ps.merc ? ' · ' + KINGDOMS[ps.merc].n + ' paralı askeri' : ''}${ps.captive > 0 ? ' · ⛓️ esir' : ''}</div></div>`;
  }
  { const sp = PL(ms).spouse; if (sp) h += `<div class="list-row"><div class="rh"><b>💍 ${sp.n}</b><span>eşin · ${sp.from} ailesinden</span></div><div style="font-size:11.5px;opacity:.85">Hanene itibar katar: günde +0.2🔷 nüfuz.</div></div>`; } // 1.55.0
  for (const L of realmLords()) h += `<div class="list-row"><div class="rh"><b>🛡️ ${L.n}</b><span>vasal lord · ⚡${L.power}</span></div></div>`;
  // Tımarlar ve yerler
  h += '<div class="sec-h">Tımarlar ve yerler</div>';
  const own = SETTLEMENTS.filter(x => x.fief || (x.owner === 0 && x.type !== 'village'));
  h += own.length ? own.map(x => `<div class="list-row"><div class="rh"><b>${x.type === 'city' ? '🏙️' : x.type === 'castle' ? '🏰' : '🏘️'} ${x.name}</b><span style="font-size:11px">${x.fief ? names[x.fief - 1] + ' tımarı' : 'Sancak'} · ${x.fief ? FIEF_INC[x.type] : SEAT_INC[x.type]}🪙/gün${x.raid > 0 ? ' · 🔥 yağmalı' : ''}</span></div></div>`).join('') : '<div class="list-row" style="opacity:.7">Henüz tımarın ya da yerin yok. Yemin edince köy tımarı alırsın.</div>';
  // Gelir-gider (senin birliğin)
  const ps = PL(ms), p = worldState.parties[ms];
  const fiefInc = SETTLEMENTS.filter(x => x.fief === ms + 1 && !(x.type === 'village' && x.raid > 0)).reduce((a, x) => a + FIEF_INC[x.type], 0);
  const seatInc = Math.round((SETTLEMENTS.filter(x => x.owner === 0 && x.type === 'city').length * SEAT_INC.city + SETTLEMENTS.filter(x => x.owner === 0 && x.type === 'castle').length * SEAT_INC.castle) * taxMul());
  const seatShare = mode === 'solo' ? seatInc : Math.floor(seatInc / 2);
  const merc = ps.merc ? mercWage(p) : 0, wage = wageOf(p), cw = cmpWage(ms);
  const fiefs = SETTLEMENTS.filter(x => x.fief === ms + 1).length, seats0 = SETTLEMENTS.filter(x => x.type !== 'village' && x.owner === 0).length;
  const infDay = (ps.sworn ? 0.3 + 0.4 * fiefs : 0) + (worldState.realm ? 0.3 + 0.3 * seats0 : 0);
  h += '<div class="sec-h">Günlük gelir-gider (senin birliğin)</div><div class="list-row"><div class="kv">';
  h += `<span>🏘️ Tımar geliri</span><b class="pos">+${fiefInc}</b><span>🏰 Krallık yerlerinden pay</span><b class="pos">+${seatShare}</b><span>🗡️ Paralı asker ücreti</span><b class="pos">+${merc}</b><span>👥 Asker maaşı (${partyCount(p)} asker)</span><b class="neg">-${wage.toFixed(1)}</b><span>🧭 Yoldaş ücreti (${cmpList(ms).length} kişi)</span><b class="neg">-${cw}</b><span>🍖 Erzak tüketimi</span><b>${foodNeed(p)} erzak</b>` + (ps.debt ? `<span>💸 Maaş borcu (${ps.owe} gün)</span><b class="neg">-${ps.debt}</b>` : '');
  const est = fiefInc + seatShare + merc - wage - cw;
  h += `<span><b>Tahmini net</b></span><b class="${est < 0 ? 'neg' : 'pos'}">${est >= 0 ? '+' : ''}${est.toFixed(1)}</b><span>Son gün gerçekleşen</span><b>${(ps.net || 0) >= 0 ? '+' : ''}${ps.net || 0}</b>`;
  h += `<span>🔷 Nüfuz</span><b>${(ps.inf || 0).toFixed(1)} (+${infDay.toFixed(1)}/gün)</b></div>
    <div style="font-size:11px;opacity:.7;margin-top:6px">Bir sefer günü 15 saniyedir. Altın yetmezse maaş borcu birikir; 3 gün içinde ödenmezse moral düşer ve askerler birlikten ayrılır. Nüfuz yemin etmişken ya da krallık kurmuşken zaferlerden ve tımarlardan gelir.</div></div>`;
  // 1.48.0: yoldaşlar
  h += `<div class="sec-h">🧭 Yoldaşlar (${cmpList(ms).length}/${CMP_MAX})</div>`;
  h += cmpList(ms).length ? cmpList(ms).map(c => { const d = npcDef(c.i); return d ? `<div class="list-row"><b>${d.P.ic} ${d.n}</b> <small>· ${d.P.n} ${'★'.repeat(d.lv)}</small><br><small style="opacity:.85">${cmpEffTxt(d)} Günlük ücret ${CMP_WAGE[d.lv]}🪙.</small></div>` : ''; }).join('')
    : '<div class="list-row"><small style="opacity:.85">Yanında yoldaş yok. Şehir ve kale hanlarında iş arayan askerler, tüccarlar, hekimler, mühendisler ve soylular bulunur.</small></div>';
  h += lawHtml(ms); // 1.55.0: krallık yasaları
  h += `<div class="list-row"><span>${SEASON_IC[seasonIdx()]} Mevsim</span><small>${SEASON_FX[seasonIdx()]}</small></div>`; // 1.57.0
  h += achHtml(ms); // 1.57.0: başarımlar
  $('clanBody').innerHTML = h;
  $('clanBody').querySelectorAll('[data-law]').forEach(b => b.onclick = () => { lawDo(b.dataset.law); setTimeout(renderClan, 300); });
}

// ---- Ordu ----
function renderArmy() {
  const ms = mySlot(), ps = PL(ms), a = ps.army;
  let h = `<div class="list-row"><div class="rh"><span>🔷 Nüfuz: <b>${(ps.inf || 0).toFixed(1)}</b></span><span>${armyK(ms) >= 0 ? KINGDOMS[armyK(ms)].n + ' adına' : ''}</span></div></div>`;
  if (!armyOk(ms)) {
    h += '<div class="list-row" style="opacity:.85">Ordu kurmak için bir krallığa yemin etmiş ya da kendi krallığını kurmuş olmalısın. Krallığının lordlarını nüfuz harcayarak ordunu çağırırsın; seni haritada izler ve savaşlarına askerleriyle katılırlar.</div>';
    $('armyBody').innerHTML = h; return;
  }
  if (a) {
    h += `<div class="sec-h">Ordun · birlik %${Math.round(a.coh)}</div><div class="pbar"><i style="width:${clamp(a.coh, 0, 100)}%"></i></div>
      <div style="font-size:11px;opacity:.75;margin-bottom:6px">Birlik her gün ${(1 + 0.5 * a.l.length).toFixed(1)} azalır. Sıfırlanınca ordu dağılır.</div>`;
    for (const L of armyLords(ms)) {
      const d = Math.hypot(L.x - worldState.parties[ms].x, L.z - worldState.parties[ms].z);
      h += `<div class="list-row"><div class="rh"><b>🛡️ ${L.n}</b><span>👥 ${partyCount(L)} · ⚡${L.power}${d > 15 ? ' · yolda' : ''} <button class="btn xs" data-kick="${L.id}">Gönder</button></span></div></div>`;
    }
    h += `<div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn sm primary" id="armCoh" ${ps.inf < COH_COST || a.coh >= 100 ? 'disabled' : ''}>🔷 Birliği tazele (${COH_COST} nüfuz, +${COH_GAIN})</button><button class="btn sm danger" id="armEnd">Orduyu dağıt</button></div>`;
  }
  h += '<div class="sec-h">Çağrılabilecek lordlar</div>';
  const cl = callableLords(ms);
  if (!cl.length) h += '<div class="list-row" style="opacity:.7">Yakında çağrılabilecek lord yok. Kuşatma ya da yağmadaki lordlar çağrıya uymaz.</div>';
  for (const L of cl) {
    const c = callCost(ms, L), d = Math.round(Math.hypot(L.x - worldState.parties[ms].x, L.z - worldState.parties[ms].z));
    h += `<div class="list-row"><div class="rh"><b>🛡️ ${L.n}</b><span>👥 ${partyCount(L)} · ⚡${L.power} · ${d} uzakta <button class="btn xs primary" data-call="${L.id}" ${ps.inf < c ? 'disabled' : ''}>Çağır (🔷${c})</button></span></div></div>`;
  }
  $('armyBody').innerHTML = h;
  $('armyBody').querySelectorAll('[data-call]').forEach(b => b.onclick = () => sendArmy('call', +b.dataset.call));
  $('armyBody').querySelectorAll('[data-kick]').forEach(b => b.onclick = () => sendArmy('kick', +b.dataset.kick));
  if ($('armCoh')) $('armCoh').onclick = () => sendArmy('coh');
  if ($('armEnd')) $('armEnd').onclick = () => sendArmy('end');
}

// ---- Ansiklopedi ----
let encyTab = 'K'; // 1.52.0: sıra Krallıklar, Lordlar, Yerleşkeler, Karakterler, Birlikler
document.querySelectorAll('[data-ency]').forEach(b => b.onclick = () => {
  encyTab = b.dataset.ency;
  document.querySelectorAll('[data-ency]').forEach(x => x.classList.toggle('active', x === b));
  renderEncy();
});
const S_ICON = { city: '🏙️ Şehir', castle: '🏰 Kale', village: '🏘️ Köy' };
function renderEncy() {
  const ms = mySlot(), W = worldState;
  const row = (head, right, det) => `<div class="list-row click"><div class="rh"><b>${head}</b><span style="font-size:11.5px">${right}</span></div><div class="det">${det}</div></div>`;
  let h = '';
  if (encyTab === 'L') {
    const ls = W.lords.slice().sort((a, b) => a.k - b.k || a.n.localeCompare(b.n, 'tr'));
    for (const L of ls) {
      const kin = KINGDOMS[L.k] ? KINGDOMS[L.k].n : '';
      const home = SETTLEMENTS.find(x => x.id === L.home), inS = L.inS && SETTLEMENTS.find(x => x.id === L.inS - 1);
      const prS = L.pr && L.pr.s >= 0 && SETTLEMENTS.find(x => x.id === L.pr.s);
      const where = L.pr ? (prS ? `⛓️ ${prS.name} zindanında esir (${names[L.pr.o]})` : `⛓️ ${names[L.pr.o]} elinde esir`) : L.dead ? 'Yenik düştü, yeni ordu topluyor' : inS ? inS.name + ' içinde' : L.army ? names[L.army - 1] + ' ordusunda' : ({ army: 'Bir orduda', siege: 'Kuşatıyor', raid: 'Yağmalıyor', march: 'Seferde', flee: 'Çekiliyor', home: 'Evine dönüyor', chase: 'Takipte' }[L.st] || 'Haritada');
      const rel = lrel(ms, L.id);
      h += row(`<span style="color:${ownerCol(L.k)}">🛡️ ${L.n}</span>`, `${kin} · ⚡${L.dead ? 0 : L.power}`,
        `Krallık: ${kin}${L.id >= 100 ? ' (senin vasalın)' : ''}<br>Kişilik: ${perTag(L)} — ${PERS[perOf(L)].d}<br>Durum: ${where}<br>Asker: ${L.dead ? 0 : partyCount(L)} · Güç ⚡${L.dead ? 0 : L.power}<br>Yurdu: ${home ? home.name : '—'}<br>Sana bakışı: <b class="${rel < 0 ? 'neg' : 'pos'}">${rel > 0 ? '+' : ''}${rel}</b>${hostileToPlayer(L.k, ms) ? ' · <span class="neg">düşman</span>' : ''}`);
    }
  } else if (encyTab === 'S') {
    for (const type of ['city', 'castle', 'village']) {
      h += `<div class="sec-h">${S_ICON[type]}ler</div>`;
      for (const x of SETTLEMENTS.filter(y => y.type === type)) {
        const kin = KINGDOMS[x.owner] ? KINGDOMS[x.owner].n : '';
        const lin = W.lords.filter(l => !l.dead && l.inS === x.id + 1).map(l => l.n);
        h += row(`<span style="color:${ownerCol(x.owner)}" data-go="${x.id}">🗺️ ${x.name}</span>`, `${kin}${x.bs ? ' · 🔥 kuşatmada' : ''}${x.raid > 0 ? ' · 🔥 yağmalı' : ''}`,
          `Sahibi: ${kin}${x.fief ? ' · ' + names[x.fief - 1] + ' tımarı' : ''}<br>${type !== 'village' ? `Garnizon gücü: ⚡${Math.round(typeof garPowShown === 'function' ? garPowShown(x) : garPow(x))}<br>` : ''}Gönüllü: ${x.stock}/${x.maxStock}${lin.length ? '<br>İçeride: ' + lin.join(', ') : ''}`);
      }
    }
  } else if (encyTab === 'C') { // 1.52.0: hanlarda dolaşan meslekli karakterler
    for (const pr of Object.keys(CMP_PROF)) {
      const P = CMP_PROF[pr];
      h += `<div class="sec-h">${P.ic} ${P.n}</div>`;
      NPC_DEFS.forEach((_, i) => {
        const d = npcDef(i); if (!d || d.pr !== pr) return;
        const by = cmpHiredBy(i), lord = cmpIsLord(i), inn = SETTLEMENTS.find(x => x.id === npcTavernOf(i));
        const where = lord ? 'Lord oldu (Sancak beyi)' : by !== undefined ? `${names[by]} yoldaşı` : inn ? `${inn.name} hanında` : 'Yolda';
        h += row(`${P.ic} ${d.n}`, `${'★'.repeat(d.lv)}${'☆'.repeat(3 - d.lv)} · ${where}`,
          `Meslek: ${P.n} · ustalık ${d.lv}/3<br>${cmpEffTxt(d)}<br>Nerede: ${where}${by === undefined && !lord ? ' (10 günde bir başka hana geçer)' : ''}<br>Ücret: ${CMP_WAGE[d.lv]}🪙/gün<br><i>“${d.bio}”</i>`);
      });
    }
  } else if (encyTab === 'T') {
    const BR = { inf: '🛡️ Piyade', rng: '🏹 Okçu', cav: '🐎 Atlı' };
    for (const br of ['inf', 'rng', 'cav']) {
      h += `<div class="sec-h">${BR[br]}</div>`;
      for (const k of ALL_TROOP_KEYS.filter(q => TROOP_TYPES[q].branch === br)) {
        const T = TROOP_TYPES[k];
        h += row(T.name, `⚡${T.power} · maaş ${WAGE[T.tier]}/gün`,
          `Can ${T.hp} · Hasar ${T.dmg} · Zırh ${T.armor} · Hız ${T.speed}${T.wpn === 'spear' ? ' · Mızrak: atlıya karşı güçlü' : ''}<br>${T.next ? `Terfi: ${TROOP_TYPES[T.next].name}${T.alt ? ' ya da ' + TROOP_TYPES[T.alt].name : ''} (${T.upgGold}🪙, ${T.upgXp} XP)` : 'En üst seviye'}`);
      }
    }
  } else {
    for (let k = 0; k < KINGDOMS.length; k++) {
      const K = KINGDOMS[k];
      const seats = SETTLEMENTS.filter(x => x.type !== 'village' && x.owner === k), vil = SETTLEMENTS.filter(x => x.type === 'village' && x.owner === k);
      const lords = W.lords.filter(l => l.k === k && !l.dead);
      const pow = lords.reduce((a, l) => a + l.power, 0);
      const wars = KINGDOMS.map((o, j) => j !== k && atWar(k, j) ? o.n : '').filter(Boolean);
      const fav = k ? kFavor(ms, k) : 0;
      h += row(`<span style="color:${K.c}">👑 ${K.n}</span>`, `${seats.length} kale/şehir · ⚡${pow}`,
        `Kale ve şehirler: ${seats.map(x => x.name).join(', ') || '—'}<br>Köyler: ${vil.length}<br>Lordlar: ${lords.map(l => l.n).join(', ') || '—'}<br>Savaşta: ${wars.join(', ') || 'kimseyle'}${k ? `<br>Sana bakışı: <b class="${fav < 0 ? 'neg' : 'pos'}">${fav > 0 ? '+' : ''}${fav}</b>` : ''}`);
    }
  }
  $('encyBody').innerHTML = h;
  $('encyBody').querySelectorAll('.list-row.click').forEach(r => {
    const go = r.querySelector('[data-go]');
    r.onclick = go ? () => { const S = SETTLEMENTS.find(q => q.id === +go.dataset.go); if (S) { lookAtMap(S.x, S.z); $('encyModal').classList.add('hidden'); } } : () => r.classList.toggle('open');
  });
}
// 1.7.1: mini harita ve alt bar açılır-kapanır; seçim hatırlanır (telefonda ilk açılışta kapalı)
function hudPref(k, def) { const v = localStorage.getItem('sancak-' + k); return v === null ? def : v === '1'; }
function setMiniMap(on) { document.body.classList.toggle('mm-off', !on); localStorage.setItem('sancak-mm', on ? '1' : '0'); $('btnMap').classList.toggle('primary', on); }
function setStatBar(on) { document.body.classList.toggle('sb-min', !on); localStorage.setItem('sancak-sb', on ? '1' : '0'); $('btnSbToggle').textContent = on ? '▾' : '▴'; }
setMiniMap(hudPref('mm', !isTouch));
setStatBar(hudPref('sb', !isTouch));
$('btnMap').onclick = () => setMiniMap(document.body.classList.contains('mm-off'));
$('btnSbToggle').onclick = () => setStatBar(document.body.classList.contains('sb-min'));
// 1.7.1: telefonda ilk dokunuşta tam ekran + yatay kilit denenir (destekleyen tarayıcılarda)
function tryLandscape() {
  if (!isTouch) return;
  const lock = () => { try { screen.orientation?.lock?.('landscape')?.catch(() => { }); } catch (e) { } };
  const el = document.documentElement;
  if (!document.fullscreenElement && el.requestFullscreen) el.requestFullscreen({ navigationUI: 'hide' }).then(lock).catch(lock);
  else lock();
}
addEventListener('pointerup', function fsOnce() { if (isTouch) { tryLandscape(); removeEventListener('pointerup', fsOnce); } });
const portraitMQ = matchMedia('(orientation:portrait) and (pointer:coarse) and (max-width:1024px)');

