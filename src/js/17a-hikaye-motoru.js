// ---------- 1.68.0: HİKÂYE MOTORU ----------
// Kayıt: worldState.quest = { step: son biten adım (0-19), cnt: sayaç, tones: {s4:'onurlu'…}, bard: {b1:1…}, hint, dl: açık konuşma, rdy: açılmayı bekleyen konuşma, … }
// Bir adımın konuşması (dl) bitince o adımın hedefi başlar; hedef tamamlanınca sıradaki adımın konuşması açılır.
// Hepsi ev sahibinde yürür; misafir aynı konuşmayı görür ve Yoldaş'ın satırlarını kendisi ilerletir.
const newQuest = () => ({ step: 0, cnt: 0, in: 0, tr: 0, tones: {}, bard: {}, hint: '', dl: null, rdy: null, hold: 0, skip: 0 });
const stepOf = n => STORY_STEPS[n - 1];
const stSlots = () => mode === 'solo' ? [0] : [0, 1];
const stFriend = () => names[1]; // tek kişilikte Kutay, iki kişilikte misafir oyuncu
const stMen = () => stSlots().reduce((a, s) => a + partyCount(worldState.parties[s]), 0);
const stCalm = () => { const q = worldState.quest; return !q.skip && (q.step < 4 || (q.step === 4 && !q.tr)); }; // birlik kurulana dek çeteler peşine düşmez
const isNemesis = L => !!L && L.id === KARA_BEY && !!worldState.quest && worldState.quest.step >= 12; // Dük Palas: krallığından bağımsız kişisel husumet
const hostileLord = (L, slot) => isNemesis(L) || hostileToPlayer(L.k, slot);
// 1.74.0: hikâye konuşmasında simge yok (altın simgesi yazıya döner)
const noIc = t => String(t || '').replace(/ ?🪙/gu, ' altın').replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').replace(/ {2,}/g, ' ').replace(/^ +| +$/gm, '');
const storyFill = t => String(t || '').replaceAll('{hanedan}', dynName()).replaceAll('{unvan}', plTitle(0));
// --- Giriş (4 sayfa) ve sonlar ---
let introPage = -1, introFire = null, introSeen = 0;
function introCam() { // sayfa kamerası: [x, z, uzaklık, eğim]
  const v = SETTLEMENTS.find(x => x.id === 7), p = worldState.parties[0], c = SETTLEMENTS.find(x => x.id === 0);
  return [[c.x, c.z, 58, 0.75], [v.x, v.z, 24, 0.7], [v.x, v.z, 40, 0.5], [p.x, p.z, 17, 0.5]][introPage];
}
function setIntroFire(on) {
  if (introFire && on) return;
  if (introFire) { worldDecorGroup.remove(introFire); introFire = null; }
  if (!on) return;
  const v = SETTLEMENTS.find(x => x.id === 7), g = new THREE.Group();
  g.position.set(v.x, HW(v.x, v.z), v.z);
  const fm = new THREE.MeshBasicMaterial({ color: 0xff8a1f }), ym = new THREE.MeshBasicMaterial({ color: 0xffd23a });
  const sm = new THREE.MeshBasicMaterial({ color: 0x2b2724, transparent: true, opacity: 0.55, depthWrite: false });
  for (const [x, z] of [[-1.6, -1.0], [1.7, -0.6], [0.1, 1.6]]) {
    for (let i = 0; i < 3; i++) { const f = mesh(CONE(0.5, 1.5, 6), i ? fm : ym, x + (i - 1) * 0.55, 2.3, z + (i % 2) * 0.4); f.userData.fire = i + x; g.add(f); }
    for (let i = 0; i < 6; i++) { const k = mesh(SPH(0.6), sm, x, 3, z); k.userData.smoke = i / 6 + x * 0.13; k.userData.sx = x; g.add(k); }
  }
  worldDecorGroup.add(g); introFire = g;
}
// 1.74.0: Yeşilova, Kara Sancak kampı basılana dek (8. adım) yanık kalır: gönüllü yok, üstünde duman tüter
const stBurnt = () => { const q = worldState.quest; return !!q && !q.skip && q.step < 8; };
function animIntroFire(t) {
  if (!introFire) return;
  for (const o of introFire.children) if (o.userData.fire !== undefined) o.visible = introPage >= 0;
  for (const o of introFire.children) {
    if (o.userData.smoke !== undefined) {
      const k = ((t * 0.16 + o.userData.smoke) % 1 + 1) % 1;
      const w = introPage < 0; // haritada duman köy etiketinin üstüne çıkar, uzaktan görünür
      o.position.y = 2.6 + k * (w ? 26 : 8); o.scale.setScalar(0.5 + k * (w ? 4 : 2.2)); if (w) o.position.x = o.userData.sx + k * 5;
    } else { const f = 0.8 + Math.sin(t * 11 + o.userData.fire * 4) * 0.25; o.scale.set(f, f * 1.2, f); }
  }
}
function introShow(i) {
  introPage = i;
  const last = i === STORY_INTRO.length - 1;
  $('storyTitle').textContent = STORY_INTRO[i].title;
  $('storyText').textContent = storyFill(STORY_INTRO[i].text);
  $('storyDots').textContent = STORY_INTRO.map((x, n) => n === i ? '●' : '○').join('');
  $('storyDots').classList.remove('hidden');
  $('btnStory').textContent = last ? '⚔️ Yola çık' : 'Devam';
  $('btnStorySkip').classList.toggle('hidden', last);
  $('storyModal').classList.add('intro'); $('storyModal').classList.remove('hidden');
  document.body.classList.add('intro');
  setIntroFire(i > 0); // köy 2. sayfadan sonra yanar
}
function closeStory() {
  if (introPage >= 0) { introSeen = 1; if (mode !== 'client') worldState.quest.in = 1; }
  introPage = -1;
  document.body.classList.remove('intro');
  $('storyModal').classList.add('hidden'); $('storyModal').classList.remove('intro');
  $('storyDots').classList.add('hidden'); $('btnStorySkip').classList.add('hidden');
}
$('btnStory').onclick = () => { if (introPage >= 0 && introPage < STORY_INTRO.length - 1) introShow(introPage + 1); else closeStory(); };
$('btnStorySkip').onclick = closeStory;
// ev(['story', …]) ile iki tarafa da gelir: 'win' / 'lose' = son, 'b3' = Ozan Korkut'un 3. bölümü
function showStory(id) {
  if (/^b\d$/.test(id)) return bardShow(+id.slice(1));
  const st = STORY_ENDINGS[id]; if (!st) return;
  closeStory();
  $('storyTitle').textContent = st.title;
  $('storyText').textContent = storyFill(st.text) + '\n\nDilersen oynamaya devam edebilir ya da ☰ menüden ana menüye dönebilirsin.';
  $('btnStory').textContent = 'Devam';
  $('storyModal').classList.remove('hidden');
}
// --- Ozan Korkut: 8 bölüm; oyuncu o konuya ilk geldiğinde bir kez çıkar, sonra Rehber'den okunur ---
function bardShow(id) {
  const c = BARD_TUTORIAL.find(x => x.id === id), m = $('tutModal'); if (!c) return;
  $('tutTitle').textContent = `${c.topic}`; $('tutText').textContent = `“${c.title}”\n\n${c.text}`;
  m.classList.remove('hidden');
  talkPortrait('tutPic', { k: 'ozan', t: 'civ', seed: 77 });
}
const bardClose = () => $('tutModal').classList.add('hidden');
$('btnBardOk').onclick = bardClose;
$('btnBardGuide').onclick = () => { bardClose(); openGuide(); };
const ownSeat = () => SETTLEMENTS.some(s => s.type !== 'village' && (s.fief || s.owner === 0));
const BARD_WHEN = {
  1: q => q.step >= 1 || q.skip,
  // 1.74.0: 2 (ilk yerleşke), 3 (ilk karşılaşma), 6 (ilk gezinti), 4 (ilk demirci), 5 (ilk kuşatma), 7 (ilk lord, kral ya da casus) eylemden hemen önce bardNow ile açılır
  5: () => ownSeat(),
  8: q => q.step >= 16 || realmReal()
};
let bardT = 6;
function bardNow(id) { // eylemin hemen öncesinde; misafir ev sahibinden ister
  const q = worldState.quest; if (!q || editMode || (q.bard || {})['b' + id]) return;
  if (mode === 'client') return send({ t: 'bard', k: id });
  (q.bard = q.bard || {})['b' + id] = 1; bardT = Math.max(bardT, 10); ev(['story', 'b' + id]);
}
function bardTick(dt) {
  const q = worldState.quest;
  if (q.in && !q.dl && $('tutModal').classList.contains('hidden')) {
    if (worldState.pending) return bardNow(3);
    if (worldState.parties.some(p => p.inS) && (q.step >= 2 || q.skip || stMen() > 0)) bardNow(2); // asker toplamadan önce
    if (gameState === 'battle' && siegeState.walk && !innView && !innGo && !innBusy) bardNow(6); // gezintiye girer girmez
  }
  if (q.dl || q.rdy || !q.in || document.querySelector('.screen:not(.hidden)') || !$('settlementPanel').classList.contains('hidden')) { bardT = Math.max(bardT, 3); return; }
  if ((bardT -= dt) > 0) return;
  bardT = 1; q.bard = q.bard || {};
  for (const c of BARD_TUTORIAL) if (!q.bard['b' + c.id] && BARD_WHEN[c.id] && BARD_WHEN[c.id](q)) { q.bard['b' + c.id] = 1; bardT = 30; ev(['story', 'b' + c.id]); return; }
}
// --- Konuşmanın açılması ---
function stReady(n, x) {
  const q = worldState.quest;
  if (mode === 'client' || q.skip || q.dl || q.rdy || q.step !== n - 1) return false;
  q.rdy = { s: n, x: x || {} }; return true;
}
const stCanOpen = () => !worldState.pending && $('storyModal').classList.contains('hidden') && $('tutModal').classList.contains('hidden')
  && (gameState === 'world' || (gameState === 'battle' && siegeState.walk && !siegeState.arena));
const lordGone = L => !L || !!L.pr || L.k === 0 || !kingdomSeats(L.k).length; // hikâye lordu artık bulunamıyorsa handaki ulak devreye girer
let stLast = 0;
function stTick() {
  const q = worldState.quest, W = worldState, dt = Math.min(0.5, Math.max(0, clock - stLast)); stLast = clock;
  if (gameState !== 'world' && !(gameState === 'battle' && siegeState.walk)) return;
  bardTick(dt); if (gameState === 'world') stepKaraEnd(); // 1.77.0
  if (q.skip || q.dl) return;
  if (!q.in) { if (introPage < 0 && gameState === 'world' && $('storyModal').classList.contains('hidden')) introShow(0); return; }
  if (q.rdy) {
    if (!stCanOpen()) return;
    const r = q.rdy; q.rdy = null;
    q.dn = (q.dn || 0) + 1; q.dl = { s: r.s, x: r.x || {}, n: q.dn, ph: stepOf(r.s).dialog ? 't' : 'w', i: 0 };
    return;
  }
  if (W.won && q.step === 18) { q.step = 19; return; }
  if (q.step === 0) stReady(1);
  else if (q.step === 2 && gameState === 'world' && (stMen() > (q.m0 || 0) || stMen() >= 10)) stReady(3);
  else if (q.step === 9 && q.cnt >= 3) stReady(10);
  else if (q.step === 11 && !q.spy) {
    const ar = SETTLEMENTS.filter(s => s.type !== 'village' && (s.k === 3 || s.owner === 3));
    if (!kingdomSeats(3).length || ar.some(s => stSlots().some(sl => { const a = (PL(sl).spies || {})[s.id]; return a && a.a <= (W.day || 0); }))) {
      q.spy = 1; wnews('🕵️ Casusun Arion\'dan döndü: Dük Palas\'ın mührünü taşıyan ikinci mektup elinde. Şimdi Dük Niketas\'ı bul.', 1);
    }
  }
  else if (q.step === 13 && realmReal()) q.step = 14; // kendi tacını önce giyen oyuncu yemini ve sefer çağrısını atlar
  else if (q.step === 14 && ownSeat()) stReady(15);
  else if (q.step === 15 && realmReal()) q.step = 16;
  else if (q.step === 15 && q.called && gameState === 'world') stReady(16);
  else if (q.step === 16 && realmReal()) stReady(17);
  else if (q.step === 17 && realmReal() && realmLords().length) { const L = realmLords().slice(-1)[0]; stReady(18, { lid: L.id, nm: mode === 'solo' ? L.n : stFriend() }); }
}
// Kayıbalık düşman eline geçerse ya da kapıları sana kapanırsa 2, 4 ve 6. adımlar başka bir şehirde de sürer
const stShut = () => { const k = SETTLEMENTS.find(s => s.id === 0); return !k.bs && stSlots().every(s => !(PL(s).captive > 0) && !canEnter(s, k)); };
const stTown = sid => sid === 0 || (stShut() && (SETTLEMENTS.find(s => s.id === sid) || {}).type === 'city');
// Mekâna girince (han, demirci, lonca). btn: han penceresindeki hikâye düğmesi
function stVenue(slot, id, btn) {
  const q = worldState.quest, sid = (worldState.activeEncounter || {}).targetId;
  if (id === 'smithy') bardNow(4);
  if (id === 'tavern' && stTown(sid) && q.step === 1) stReady(2);
  else if (id === 'tavern' && stTown(sid) && q.step === 3 && stMen() >= 10) stReady(4);
  else if (id === 'smithy' && stTown(sid) && q.step === 5) stReady(6);
  else if ((id === 'tavern' || id === 'guild') && q.step === 10) stReady(11);
  else if (btn && id === 'tavern' && q.step === 8) stReady(9);
  else if (btn && id === 'tavern' && q.step === 11 && q.spy && lordGone(lordById(7))) stReady(12, { k: 3, lid: 7 });
}
// Han penceresinde takılıp kalmamak için çıkan düğmeler
function stTavernRow(row, bt) {
  const q = worldState.quest; if (q.skip) return '';
  if (q.step === 8) return row('🎯 Köşede oturan avcı başı', 'Ak Yeminliler\'den bir ödül avcısı. Mektuptaki armayı ona sorabilirsin.', bt('Konuş', 'story', 'tavern!'));
  if (q.step === 11 && q.spy && lordGone(lordById(7))) return row('🕯️ Dük Niketas bekliyor', 'Kılık değiştirmiş, arka odada seni bekliyor.', bt('Konuş', 'story', 'tavern!'));
  return '';
}
// Haritadaki konuşma penceresine eklenen hikâye düğmesi (kervanbaşı, avcı, Dük Niketas, kral)
function stTalkLab(kd, id, slot) {
  const q = worldState.quest; if (!q || q.skip || q.dl || q.rdy) return '';
  if (kd === 'C' && q.step === 6) return 'Kara sancaklıları sor';
  if (kd === 'H' && q.step === 8) return 'Mektuptaki armayı sor';
  if (kd === 'L' && id === 7 && q.step === 11 && q.spy) return 'Mektupları göster';
  if (kd === 'K' && q.step === 13 && !worldState.realm && !hostileToPlayer(id, slot)) {
    const s = PL(slot).sworn;
    if (s ? s === id : clanRen() >= VASSAL_RENOWN && kingOpinion(slot, id) >= 0) return s ? 'Krala bağlılığını anlat' : 'Diz çök ve yemin et';
  }
  return '';
}
function stTalk(slot, kd, id, say) {
  if (!stTalkLab(kd, id, slot)) return;
  const p = worldState.parties[slot];
  const near = (o, r) => o && Math.hypot(p.x - o.x, p.z - o.z) <= r;
  if (kd === 'C') {
    const cv = (worldState.caravans || []).find(c => c.id === id); if (!near(cv, 16)) return say('Kervan uzaklaştı; yanına git.');
    const s = SETTLEMENTS.slice().sort((a, b) => Math.hypot(a.x - cv.x, a.z - cv.z) - Math.hypot(b.x - cv.x, b.z - cv.z))[0];
    stReady(7, { k: cv.k, sid: s.id });
  } else if (kd === 'H') { if (!near(worldState.bandits.find(b => b.id === id), 18)) return say('Avcılar uzaklaştı; yanlarına git.'); stReady(9); }
  else if (kd === 'L') { const L = lordById(id); if (!near(L, 16)) return say(`${L ? L.n : 'Lord'} çok uzakta; yanına git.`); stReady(12, { k: L.k, lid: id }); }
  else if (kd === 'K') { const s = kingSeat(id); if (!s || !(near(s, 20) || p.inS === s.id + 1)) return say('Kralın huzuruna çıkmak için sarayına gitmelisin.'); stReady(14, { k: id, slot }); }
}
// --- Savaş sonuçları ---
function stBattle(win, enc, slots) {
  const q = worldState.quest; if (!win || !enc || q.skip) return;
  if (enc.kind === 'field') {
    const b = worldState.bandits.find(x => x.id === enc.targetId); if (!b || b.hunt) return;
    if (q.step === 4) stReady(5);
    else if (q.step === 7 && b.id === 5) stReady(8);
  } else if (enc.kind === 'lord' && enc.targetId === KARA_BEY && q.step === 12) stReady(13);
  else if ((enc.kind === 'lord' || enc.kind === 'siege') && q.step === 9 && (worldState.realm || slots.some(s => PL(s).merc || PL(s).sworn))) q.cnt = (q.cnt || 0) + 1;
}
// --- Seçimlerin etkileri ve ödüller ---
const TONES = { onurlu: ['⚜️', 'Onurlu'], sert: ['🔥', 'Sert'], kurnaz: ['🦊', 'Kurnaz'] };
// 1.74.0: yalnız birinin verdiği işin ödülü var (13 Dük Niketas, 16 kral); gerisinde kazanç savaş ganimetidir
const ST_REW = { 13: { g: 200, x: 80, r: 15, it: 'w2' }, 16: { g: 250, x: 100, it: 'h2' } };
const stRewTxt = n => { const w = ST_REW[n]; return w ? `🎁 Ödül: ${w.g}🪙${w.x ? ` · ${w.x} XP` : ''}${w.r ? ` · ${w.r} ün` : ''}${w.it ? ` · ${ITEMS[w.it].n}` : ''}` : ''; };
function stEffTxt(e, x) {
  const o = [], S = id => (SETTLEMENTS.find(s => s.id === id) || {}).n || (SETTLEMENTS.find(s => s.id === id) || {}).name || 'yerleşke', K = KINGDOMS[x.k] ? KINGDOMS[x.k].n : 'krallık', sg = v => (v > 0 ? '+' : '−') + Math.abs(v);
  const N = { gold: v => sg(v) + '🪙', renown: v => sg(v) + ' ün', morale: v => sg(v) + ' moral', food: v => sg(v) + ' erzak', relSettlement: v => `${S(x.sid ?? 0)} ile ilişki ${sg(v)}`, relKingdom: v => `${K} lordlarıyla ilişki ${sg(v)}`,
    relLord: v => `Dük Niketas ile ilişki ${sg(v)}`, relKing: v => `kralın bakışı ${sg(v)}`, relVassal: v => `bey ile ilişki ${sg(v)}`, trust: v => `krallık güveni ${sg(v)}`, fear: v => `korku ${sg(v)}`,
    relCaravan: v => `kervan dostluğu ${sg(v)}`, relHunters: v => `avcı dostluğu ${sg(v)}`, smithDiscount: v => `sıradaki demirci geliştirmesi %${Math.round(v * 100)} ucuz`, garrisonBonus: v => `kaleye +${v} asker` };
  for (const k in e) if (N[k]) o.push(N[k](e[k]));
  return o.join(' · ');
}
function stEffect(e, x) {
  const SL = stSlots();
  for (const s of SL) {
    const ps = PL(s);
    if (e.renown) ps.renown = (ps.renown || 0) + e.renown;
    if (e.morale) ps.morale = clamp(ps.morale + e.morale, 10, 100);
    if (e.food) addFood(s, e.food);
    for (const k of ['fear', 'relCaravan', 'relHunters']) if (e[k]) ps[k] = (ps[k] || 0) + e[k];
    if (e.smithDiscount) ps.smithDisc = e.smithDiscount;
    if (e.relKingdom && x.k > 0) addKRel(s, x.k, e.relKingdom);
    if (e.relLord) addRel(s, 7, e.relLord);
    if (e.relKing && x.k > 0) addRel(s, KING_ID(x.k), e.relKing);
    if (e.relVassal && x.lid) addRel(s, x.lid, e.relVassal);
  }
  if (e.gold < 0) PL(0).gold += e.gold; else if (e.gold) for (const s of SL) PL(s).gold += Math.floor(e.gold / SL.length);
  if (e.relSettlement) addSRel(SETTLEMENTS.find(s => s.id === (x.sid ?? 0)), e.relSettlement);
  if (e.trust && x.k > 0) addTrust(x.k, e.trust);
  if (e.garrisonBonus) { const L = lordById(x.lid), s = L && (landsOf(L)[0] || SETTLEMENTS.find(q => q.id === L.home)); if (s) { s.gar = s.gar || {}; s.gar.inf3 = (s.gar.inf3 || 0) + e.garrisonBonus; } }
  worldState.quest.hint = e.questHint || '';
}
function stFinish() {
  const q = worldState.quest, dl = q.dl, n = dl.s, x = dl.x || {}; q.dl = null; q.step = n;
  if (n > 1) gunHepsi('📜', `Hikâye: ${storyFill(stepOf(n - 1).title)} tamamlandı.`); // 2.3.0
  if (!(stepOf(n).choices || []).length) q.hint = '';
  if (stepOf(n).onAccept === 'addWoundedVillagers') {
    const add = Math.max(0, Math.min(3, partyCap(0) - partyCount(worldState.parties[0]))), r = worldState.parties[0].roster; r.inf1 = (r.inf1 || 0) + add;
    if (add) ev(['k', `🩹 ${add} Yeşilovalı birliğine katıldı.`]);
    q.m0 = stMen();
  }
  if (n === 9) q.cnt = 0;
  if (n === 14 && x.k && !PL(x.slot || 0).sworn && !worldState.realm) { const seat = kingSeat(x.k); if (seat) { swearOath(x.slot || 0, x.k, seat); addRel(x.slot || 0, KING_ID(x.k), 10); } }
  const w = ST_REW[n];
  if (w) for (const s of stSlots()) { PL(s).gold += w.g; if (w.x) gainCmdXp(s, w.x); if (w.r) PL(s).renown += w.r; if (w.it) giveItem(s, w.it); }
  lastRenderedSettleKey = ''; saveCampaign();
}
// --- İlerletme (yalnız ev sahibinde). Sıra: t konuşma → w anlatı → c seçim → r karşılık → o hedef ---
const dlKey = dl => dl ? dl.n + dl.ph + dl.i : '';
function stAdv(skip) {
  const dl = worldState.quest.dl; if (!dl) return; const S = stepOf(dl.s);
  if (dl.ph === 't' && !skip && dl.i + 1 < S.dialog.length) { dl.i++; return; }
  if (dl.ph === 't' && S.windowText) { dl.ph = 'w'; return; }
  if (dl.ph === 't' && S.choices) { dl.ph = 'c'; return; }
  if (dl.ph === 'c') return;
  if (dl.ph !== 'o' && S.questOffer) { dl.ph = 'o'; return; }
  stFinish();
}
function stChoose(i) {
  const q = worldState.quest, dl = q.dl; if (!dl || dl.ph !== 'c') return;
  const c = stepOf(dl.s).choices[i]; if (!c || (c.reqGold && PL(0).gold < c.reqGold)) return;
  dl.ph = 'r'; dl.i = i; (q.tones = q.tones || {})['s' + dl.s] = c.tone; stEffect(c.effect, dl.x || {});
}
function stGuest(k) { // misafir yalnız Yoldaş'ın satırını ilerletir
  const dl = worldState.quest.dl; if (dl && dl.ph === 't' && k === dlKey(dl) && stFriendLine(dl)) stAdv();
}
const stFriendLine = dl => { const l = (stepOf(dl.s).dialog || [])[dl.i]; return !!l && l.who === 'npc' && /^Yoldaş/.test(l.name) && mode !== 'solo'; };
// --- Konuşma penceresi (iki tarafta da aynı) ---
function stNpc(dl) { // [ad, portre]
  const S = stepOf(dl.s), x = dl.x || {}, pl = s => ({ k: 'pl' + s + lookSig(s) + JSON.stringify(plA[s]) + plG[s], pl: s + 1 });
  const L = x.lid !== undefined && lordById(x.lid);
  switch (dl.s) {
    case 1: return [stFriend(), mode === 'solo' ? { k: 'n' + STORY_CMP, t: 'civn' + STORY_CMP, seed: STORY_CMP * 7 + 3 } : pl(1)];
    case 2: return [S.npc, { k: 'st2', t: 'civ', seed: 4 }];
    case 3: return [S.npc, { k: 'st3', t: 'civ', seed: 8 }];
    case 4: return [S.npc, { k: 'v_tavern', t: 'civb', seed: 2 }];
    case 6: return [S.npc, { k: 'v_smithy', t: 'civs', seed: 9 }];
    case 7: return [S.npc, { k: 'cv' + (x.k || 0), t: 'civ', seed: 7 + (x.k || 0) * 4 }];
    case 9: return [S.npc, { k: 'st9', t: 'inf4', team: 1, seed: 5 }];
    case 11: return [S.npc, { k: 'v_guild', t: 'civ', seed: 13 }];
    case 12: return [L ? L.n : S.npc, L ? lordSpec(L) : { k: 'st12', t: 'cav3', team: 1, seed: 36 }];
    case 14: return [KINGS[x.k] ? KINGS[x.k].n : S.npc, kingSpec(x.k || 1)];
    case 16: return [S.npc, { k: 'st16', t: 'cav3', kc: PL(0).sworn || 0, team: 1, seed: 21 }];
    case 18: return [x.nm || S.npc, mode !== 'solo' ? pl(1) : L && L.n === names[1] ? { k: 'n' + STORY_CMP, t: 'civn' + STORY_CMP, seed: STORY_CMP * 7 + 3 } : L ? lordSpec(L) : { k: 'st18', t: 'cav3', seed: 3 }];
  }
  return ['', null];
}
let dlSig = '';
function dlgRender() {
  const q = worldState.quest, m = $('dlgModal'), dl = q && q.dl;
  const show = !!dl && introPage < 0 && (gameState === 'world' || (gameState === 'battle' && !!siegeState.walk));
  if (!show) { if (dlSig) { dlSig = ''; m.classList.add('hidden'); } return; }
  const host = mode !== 'client', sig = dlKey(dl) + (dl.ph === 'c' ? PL(0).gold : '');
  if (sig === dlSig) return;
  if (!dlSig) { if (document.pointerLockElement) document.exitPointerLock(); if (venueOpen) closeVenue(); closeTalk(); if (uiSettle) closeSettle(); }
  dlSig = sig;
  const S = stepOf(dl.s), [nn, np] = stNpc(dl), line = dl.ph === 't' ? S.dialog[dl.i] : null, me = !!line && line.who === 'player';
  let who = '', txt = '', sub = '', pic = np;
  if (line) {
    who = me ? names[0] : nn; txt = line.text;
    // Beyliği Kutay'dan başkasına verdiysen çocukluk arkadaşlığı satırı ona uymaz
    if (dl.s === 18 && me && mode === 'solo' && nn !== names[1]) txt = txt.replace('Yıllar önce iki gençken yalnız biz kalmıştık; şimdi', 'Yanan bir köyden yola çıktık; şimdi');
    if (me) pic = { k: 'pl0' + lookSig(0) + JSON.stringify(plA[0]) + plG[0], pl: 1 };
  } else if (dl.ph === 'w') { txt = S.windowText; pic = null; sub = stRewTxt(dl.s); }
  else if (dl.ph === 'c') { who = names[0]; txt = host ? 'Ne cevap vereceksin?' : `${names[0]} ne cevap vereceğini düşünüyor…`; pic = { k: 'pl0' + lookSig(0) + JSON.stringify(plA[0]) + plG[0], pl: 1 }; }
  else if (dl.ph === 'r') { const c = S.choices[dl.i]; who = nn; txt = c.reply; sub = `${TONES[c.tone][0]} ${TONES[c.tone][1]}: ${stEffTxt(c.effect, dl.x || {})}`; if (c.effect.questHint) sub += `\n💡 ${c.effect.questHint}`; }
  else { who = nn; txt = '🎯 ' + S.questOffer; sub = stRewTxt(dl.s); }
  m.classList.remove('hidden');
  $('dlgCard').className = 'card wide npc-dlg dlg-card' + (me || dl.ph === 'c' ? ' dlg-me' : '') + (pic ? '' : ' dlg-win');
  $('dlgTitle').textContent = storyFill(S.title); $('dlgWho').textContent = who; $('dlgName').textContent = who;
  $('dlgText').textContent = noIc(storyFill(txt)); $('dlgSub').textContent = noIc(sub);
  if (pic) talkPortrait('dlgPic', pic);
  const box = $('dlgBtns'); box.innerHTML = '';
  const add = (lab, fn, cls = 'btn', dis = false) => { const b = document.createElement('button'); b.className = cls; b.textContent = noIc(lab); b.disabled = dis; b.onclick = () => { fn(); dlgRender(); }; box.appendChild(b); };
  if (!host) {
    if (dl.ph === 't' && stFriendLine(dl)) add('Devam', () => { const k = dlKey(worldState.quest.dl); send({ t: 'sdl', k }); }, 'btn primary');
    else { const d = document.createElement('div'); d.className = 'dlg-wait'; d.textContent = `⏳ Konuşmayı ${names[0]} sürdürüyor…`; box.appendChild(d); }
    return;
  }
  if (dl.ph === 'c') {
    S.choices.forEach((c, i) => { const no = c.reqGold && PL(0).gold < c.reqGold; add(`${TONES[c.tone][0]} ${TONES[c.tone][1]} · ${storyFill(c.label)}${no ? ` (${c.reqGold}🪙 gerekir)` : ''}`, () => stChoose(i), 'btn tone-' + c.tone, !!no); });
    if (dl.s === 14 && !PL((dl.x || {}).slot || 0).sworn) add('Şimdilik vazgeç', () => { worldState.quest.dl = null; });
  } else if (dl.ph === 'o') add(S.acceptText, () => stAdv(), 'btn primary');
  else {
    add('Devam', () => stAdv(), 'btn primary');
    if (dl.ph === 't' && dl.i + 1 < S.dialog.length) add('Konuşmayı geç ⏭️', () => stAdv(true));
  }
}
// Her karede (updateTopHud): adımlar, pencere, dünyayı durdurma ve hedef şeridi
function storyUI() {
  const q = worldState.quest; if (!q) return;
  if (mode !== 'client') {
    stTick();
    q.hold = gameState === 'world' && (!$('storyModal').classList.contains('hidden') || !$('tutModal').classList.contains('hidden')) ? 1 : 0;
  } else if (!q.in && !q.step && !introSeen && introPage < 0 && gameState === 'world') introShow(0); // misafir de girişi kendi hızında okur
  if (introPage < 0) setIntroFire(gameState === 'world' && stBurnt());
  dlgRender();
  const el = $('storyGoal'), t = q.skip || gameState !== 'world' || q.dl || introPage >= 0 ? '' : mode === 'client' && q.hold ? `⏳ ${names[0]} okuyor, dünya durdu…` : stObjective();
  el.classList.toggle('hidden', !t); if (t) setTxt('storyGoal', (t[0] === '⏳' ? '' : '🎯 ') + t);
}
// --- Hedef metni ---
function lordWhere(L) {
  if (!L) return ''; if (L.dead) return 'yeni ordu topluyor';
  const s = L.inS ? SETTLEMENTS.find(q => q.id === L.inS - 1) : SETTLEMENTS.slice().sort((a, b) => Math.hypot(a.x - L.x, a.z - L.z) - Math.hypot(b.x - L.x, b.z - L.z))[0];
  return s ? (L.inS ? `${s.name} içinde` : `${s.name} yakınında`) : '';
}
function stObjective() {
  const q = worldState.quest, n = q.step; if (!n || q.skip || worldState.won) return '';
  const o = stepOf(n).objective + ([1, 3, 5].includes(n) && stShut() ? ' (Kayıbalık sana kapalı: başka bir şehir de olur.)' : ''), seats = SETTLEMENTS.filter(s => s.type !== 'village');
  if (n === 2 || n === 3) return `${o} (${stMen()}/10)`;
  if (n === 4 && !q.tr) return (stShut() ? 'Bir şehrin ya da kalenin arenasına git' : 'Kayıbalık şehrine gir, yerleşkeyi gez ve arenaya git') + ': Arena Ustası’ndan kılıç ve kalkan dersi al.';
  if (n === 4) { const b = stNear(); return b ? `Kayıbalık yakınındaki bir çapulcu çetesini yen. En yakını ${stWhere(b)}.` : o; }
  if (n === 6) { const c = stNear(); return c ? `Bir ticaret kervanına yetiş, kervanbaşıyla konuş. En yakını ${stWhere(c)}.` : o; }
  if (n === 7) { const b = stNear(); return b ? `Kara Sancak kampını bas: ${stWhere(b)}.` : o; }
  if (n === 8) { // 1.73.1: en yakın avcıların yeri; han seçeneği de yazılı
    const b = stNear(); if (!b) return 'Bir hana gir, hancıyla konuş ve köşede oturan avcı başına mektuptaki armayı sor.';
    return `En yakın ödül avcıları ${b.name}: ${stWhere(b)}. Mektuptaki armayı onlara sor ya da bir handa hancıyla konuş.`;
  }
  if (n === 9) return `${o} (${Math.min(3, q.cnt || 0)}/3)` + (clanRen() < MERC_RENOWN && !stSlots().some(s => PL(s).merc || PL(s).sworn) ? ` Önce ${MERC_RENOWN} ün gerekir (şimdi ${clanRen()}): haydut yenerek kazan.` : '');
  if (n === 11 && q.spy) { const L = lordById(7); return lordGone(L) ? 'Dük Niketas gizleniyor: herhangi bir handa onu sor.' : `Dük Niketas ile konuş ve mektupları göster. Son haber: ${lordWhere(L)}.`; }
  if (n === 12) return `${o} Son haber: ${lordWhere(lordById(KARA_BEY))}.`;
  if (n === 13) return `${o} (ün ${clanRen()}/${VASSAL_RENOWN}, kralın bakışı eksi olmamalı)`;
  if (n === 14) return `Kendi kaleni ya da şehrini kazan: kraldan kale tımarı iste (ün ${FIEF_RENOWN}, bakış +15) ya da düşman kalesi al.`;
  if (n === 16) return `${o} (bağımsızken bir kalen, ${FOUND_RENOWN} ün ve ${FOUND_COST}🪙 ya da tımar kalende isyan)`;
  if (n === 18) return `${stepOf(19).objective} (${seats.filter(s => s.owner === 0).length}/${seats.length})`;
  return o;
}
// 1.74.0: görev birlikleri (çapulcu, kervan, Kara Sancak kampı, ödül avcıları, haydut kontratı) görüş dışındayken de haritada görünür, turkuaz işaretlidir
const ST_COL = '#40e0d0', ST_B4 = [1, 2, 10, 20]; // Kayıbalık çevresindeki çapulcu çeteleri (BANDIT_LAYOUT)
const stDist = o => { const p = worldState.parties[mySlot()]; return Math.hypot(o.x - p.x, o.z - p.z); };
let stCvT = -9, stCvL = []; // en yakın üç dost kervan (saniyede bir yenilenir)
function stCvs() {
  if (Math.abs(clock - stCvT) > 1) {
    stCvT = clock;
    stCvL = (worldState.caravans || []).filter(c => !c.dead && !(c.owner >= 0) && !hostileToPlayer(c.k, mySlot())).sort((a, b) => stDist(a) - stDist(b)).slice(0, 3).map(c => c.id);
  }
  return stCvL;
}
function stMark(kind, o) {
  const q = worldState.quest, n = q && !q.skip ? q.step : 0;
  if (kind === 'cv') return n === 6 && !(o.owner >= 0) && stCvs().includes(o.id);
  const t = (PL(mySlot()) || {}).task; if (isTmpB(o)) return o.id < 950 || o.id % 2 === mySlot(); // 1.97.0
  return (n === 4 && q.tr && ST_B4.includes(o.id)) || (n === 7 && o.id === 5) || (n === 8 && !!o.hunt) || (!!t && !t.dn && t.ty === 'bandit' && t.tgt === o.id);
}
function stNear() { // hikâye hedefi olan en yakın birlik
  const n = worldState.quest.step, L = n === 6 ? (worldState.caravans || []).filter(c => !c.dead && stMark('cv', c))
    : worldState.bandits.filter(b => !b.dead && (n === 4 ? ST_B4.includes(b.id) : n === 7 ? b.id === 5 : n === 8 && b.hunt));
  return L.sort((a, b) => stDist(a) - stDist(b))[0] || null;
}
function stWhere(o) { // "Kayıbalık yakınında, 200 m doğunda"
  const p = worldState.parties[mySlot()], d = stDist(o), y = ['kuzeyinde', 'kuzeydoğunda', 'doğunda', 'güneydoğunda', 'güneyinde', 'güneybatında', 'batında', 'kuzeybatında'][Math.round(Math.atan2(o.x - p.x, p.z - o.z) / (Math.PI / 4) + 8) % 8];
  return `${lordWhere(o)}, ${d < 30 ? 'hemen yanında' : `${Math.round(d / 10) * 10} m ${y}`}`;
}
function stTarget() { // görev ekranındaki "haritada göster"
  const q = worldState.quest, n = q.step, S = id => SETTLEMENTS.find(s => s.id === id), L = id => { const l = lordById(id); return l && !l.dead ? l : null; };
  if (q.skip) return null;
  if ([1, 3, 5].includes(n) || (n === 4 && !q.tr)) return S(0);
  if (n === 7) { const b = worldState.bandits.find(x => x.id === 5), f = BANDIT_LAYOUT.find(a => a[0] === 5); return b && !b.dead ? b : { x: f[1], z: f[2] }; }
  if ([4, 6, 8].includes(n)) return stNear();
  if (n === 11 && q.spy) return L(7);
  if (n === 12) return L(KARA_BEY);
  return null;
}
// --- Komutan sayfası: seçilen yol ---
function stPathHtml(slot) {
  const q = worldState.quest || {}, T = Object.values(q.tones || {}).filter(Boolean), ps = PL(slot), Y = ps.yol || {}, c = t => T.filter(x => x === t).length + (Y[t] || 0), top0 = Object.keys(TONES).some(c);
  const top = Object.keys(TONES).sort((a, b) => c(b) - c(a))[0];
  const fear = ps.fear || 0, cv = ps.relCaravan || 0, hu = ps.relHunters || 0;
  return `<div class="troop-row" style="display:block"><b>📜 Yolun: ${top0 ? TONES[top][0] + ' ' + TONES[top][1] : 'henüz seçim yapmadın'}</b>
    <div style="font-size:12px;margin-top:4px">${Object.keys(TONES).map(t => `${TONES[t][0]} ${TONES[t][1]} ${c(t)}`).join(' · ')}</div>
    <div style="font-size:11px;opacity:.8;margin-top:4px">😨 Korku ${fear}${fear ? `: çeteler, gücün onlarınkinin ${scareAt(slot).toFixed(1).replace('.', ',')} katıyken haraç verir (normali 2)` : ''}<br>🐫 Kervan dostluğu ${cv}${cv ? `: kervandan erzak %${Math.round(cvDisc(slot) * 100)} ucuz` : ''}<br>🎯 Avcı dostluğu ${hu}${hu ? ': yakındaki ödül avcıları çetelere karşı yanında savaşır' : ''}</div></div>`;
}
const scareAt = slot => Math.max(1.2, 2 - 0.08 * (PL(slot).fear || 0));
const cvDisc = slot => Math.min(0.3, 0.03 * (PL(slot).relCaravan || 0));
const cvFoodP = slot => Math.max(1, Math.round(priceOf(slot, 28) * (1 - cvDisc(slot))));
// Dost ödül avcıları: çeteye karşı meydan savaşında 220 birim içindeyse yardıma gelir
function hunterAid(kind, target, slot) {
  if (kind === 'field' && target && target.tmp) return gvAid(target); // 1.97.0
  if (kind !== 'field' || !target || target.hunt || !(PL(slot).relHunters > 0)) return null;
  return worldState.bandits.filter(b => b.hunt && !b.dead && Math.hypot(b.x - target.x, b.z - target.z) < 220)
    .sort((a, b) => Math.hypot(a.x - target.x, a.z - target.z) - Math.hypot(b.x - target.x, b.z - target.z))[0] || null;
}
// --- Hikâyeyi bırakma (görev ekranından) ---
function stQuit() {
  if (mode === 'client') return;
  onay('Hikâyeyi bırakırsan ana görevler ve ödülleri kapanır; bu geri alınamaz. Serbest oyuna geçilsin mi?', () => { const q = worldState.quest; q.skip = 1; q.dl = q.rdy = null; showToast('🗺️ Serbest oyun: diyar senin.'); renderQuests(); saveCampaign(); }, { t: 'Hikâyeyi bırak', y: 'Bırak', d: 1 });
}
