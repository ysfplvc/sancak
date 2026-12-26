// ---------- 1.53.0: YENİ PLAN AŞAMA 1 — ESİR LORD, FİDYE VE ZİNDAN ----------
// Sahada ordusu yenilen lord çoğu zaman esir düşer (Kara Bey her zaman kaçar).
// Esir önce galip oyuncunun yanındadır; oyuncu karar verir: fidye iste, serbest bırak ya da kendi kale/şehrinin zindanına at.
// Zindandaki lord: krallığı onu kaybeder (yeniden doğmaz), fidyesi her gün biraz artar; ziyaret edilip konuşulur,
// fidyeyle bırakılır, serbest bırakılır ya da kendi krallığına katılmaya ikna edilir. Zindan el değiştirirse ya da şansı yaver giderse kaçar.
// Kayıt: lordun L.pr alanı { o: sahibi (yuva), s: zindan yerleşke id'si (-1 = ordunun yanında), d: esir düştüğü gün, v: ilk fidye }.
const CAPTURE_CHANCE = 0.65;
const PRIS_ESCAPE = 0.012; // günlük kaçma olasılığı (zindanda)
const isPris = L => !!(L && L.pr);
const prisOf = slot => worldState.lords.filter(L => L.pr && L.pr.o === slot);
const prisIn = sid => worldState.lords.filter(L => L.pr && L.pr.s === sid);
// zindan kurulabilecek yerler: oyuncunun tımarı ya da kendi krallığının (sahibi 0) kale ve şehirleri
const dungeonOk = (slot, s) => !!s && s.type !== 'village' && (s.fief === slot + 1 || s.owner === 0);
function nearestDungeon(slot) {
  const p = worldState.parties[slot]; if (!p) return null;
  let best = null, bd = 1e9;
  for (const s of SETTLEMENTS) if (dungeonOk(slot, s)) { const d = Math.hypot(s.x - p.x, s.z - p.z); if (d < bd) { bd = d; best = s; } }
  return best;
}
// fidye: ilk değer lordun yenilmeden önceki gücünden; zindanda her gün %2 artar (en çok 1.6 kat)
const ransomOf = L => !L.pr ? 0 : Math.round(L.pr.v * (L.pr.s >= 0 ? Math.min(1.6, 1 + 0.02 * Math.max(0, (worldState.day || 0) - L.pr.d)) : 1) / 10) * 10;
const prisDays = L => L.pr ? Math.max(0, (worldState.day || 0) - L.pr.d) : 0;

// savaş sonrası (ev sahibinde): yenilen lord esir düşer mi
function tryCapture(L, slot, pow) {
  if (!L || L.id === KARA_BEY || L.k === 0 || Math.random() > CAPTURE_CHANCE) return false;
  L.pr = { o: slot, s: -1, d: worldState.day || 0, v: Math.max(150, Math.round((150 + pow * 0.9) / 50) * 50) };
  L.respawn = 999999; // esirken yeni ordu kuramaz
  const ps = PL(slot); ps.capQ = [...(ps.capQ || []).filter(id => id !== L.id), L.id]; ps.capN = (ps.capN || 0) + 1; knAdd(slot, L.id, 1);
  wnews(`⛓️ ${L.n} (${KINGDOMS[L.k].n}) ${names[slot]} tarafından esir alındı!`, 1);
  return true;
}
function freeLord(L, respawn) {
  if (!L) return;
  for (const sl of [0, 1]) { const ps = PL(sl); if (ps && ps.capQ) ps.capQ = ps.capQ.filter(id => id !== L.id); }
  L.pr = null; L.dead = 1; L.respawn = respawn; lastRenderedSettleKey = '';
}
// ev sahibinde: konuşma penceresinden gelen esir kararları (kd 'P')
function talkPrisoner(slot, id, a, say) {
  const L = lordById(id), ps = PL(slot);
  if (!L || !L.pr || L.pr.o !== slot) return;
  const k = L.k, kn = k < 0 ? 'Ailesi' : KINGDOMS[k] ? KINGDOMS[k].n : '';
  const inDun = L.pr.s >= 0, S = inDun ? SETTLEMENTS.find(x => x.id === L.pr.s) : null;
  if (inDun) { // zindandayken yalnız oradayken konuşulur
    const p = worldState.parties[slot];
    if (!S || !p || Math.hypot(p.x - S.x, p.z - S.z) > 40) return say(`${L.n} ${S ? S.name : 'uzak bir'} zindanında; konuşmak için oraya git.`);
  }
  if (a === 'ransom') {
    const g = ransomOf(L);
    ps.gold += g; addRel(slot, L.id, -5);
    wnews(`💰 ${kn}, ${L.n} için ${g}🪙 fidye ödedi; lord serbest.`, 1);
    freeLord(L, 90);
    return say(`${L.n}: "Altınını aldın. Bir dahaki karşılaşmamızda bu kadar şanslı olmayacaksın."\n(+${g}🪙)`);
  }
  if (a === 'free') {
    addRel(slot, L.id, Math.round((inDun ? 10 : 12) * perGood(L))); addRel(slot, KING_ID(k), 2);
    wnews(`🕊️ ${names[slot]}, esir aldığı ${L.n} adlı lordu karşılıksız serbest bıraktı.`, 1);
    freeLord(L, 60);
    return say(`${L.n}: "Bu cömertliği unutmayacağım. Borcumu bir gün öderim."\n(ilişki artar)`);
  }
  if (a === 'jail') {
    if (inDun) return;
    const D = nearestDungeon(slot);
    if (!D) return say('Zindanı olan bir kalen ya da şehrin yok.');
    L.pr.s = D.id; L.pr.d = worldState.day || 0;
    ps.capQ = (ps.capQ || []).filter(x => x !== L.id);
    addRel(slot, L.id, -15); addRel(slot, KING_ID(k), -10);
    wnews(`⛓️ ${L.n}, ${D.name} zindanına atıldı. ${kn} hükümdarı öfkeli.`, 1);
    lastRenderedSettleKey = '';
    return say(`${L.n}: "Zindanın beni yıldıramaz! Hükümdarım beni unutmaz."\n(${D.name} zindanına götürüldü)`);
  }
  if (a === 'chat' && inDun) {
    if (talkCd(slot, 'P' + L.id) > 0) return say(`${L.n} sırtını dönmüş, konuşmak istemiyor.`);
    setTalkCd(slot, 'P' + L.id, 120);
    addRel(slot, L.id, 2); knAdd(slot, L.id, 2);
    const t = ['"Taş duvarlar soğuk, ekmek kuru. Ama kılıcımı unutmadım."', '"Hükümdarım fidyemi er geç öder; sen yalnız fiyatı söyle."', '"Seni tanıdıkça düşman olmaktan sıkılıyorum, itiraf edeyim."', '"Bir gün bu kapı açılacak. O gün nerede duracağını iyi seç."'];
    return say(`${L.n}: ${t[(prisDays(L) + L.id) % t.length]} (ilişki +2)`);
  }
  if (String(a).startsWith('ik:join:') && inDun) { // kendi krallığına katılmaya ikna; 1.95.0: üç yoldan biriyle
    const e = joinErr(slot, L); if (e) return say(`${L.n}: "${e}"`);
    const way = a.slice(8); if (!wayOk(way)) return;
    const [ok, r] = wayRoll(slot, L.id, way, joinChance(slot, L) + 0.1);
    if (!ok) {
      setTalkCd(slot, 'J' + L.id, 300); addRel(slot, L.id, -3);
      return say(`${L.n}: "${r} Yeminimi bozmam!" (ilişki −3; bir süre sonra yine sorabilirsin)`);
    }
    const old = L.k, yn = tkOn(old) && rbS() ? RB : 0; L.ex = undefined; L.wrn = 0;
    freeLord(L, 0); L.dead = 0;
    Object.assign(L, spawnLord({ ...lordDef(L), k: yn }, LORD_GUARD), { k: yn, kr: yn ? 25 : undefined, home: yn ? (nearestSeat(yn, S.x, S.z) || S).id : S.id, x: S.x + 3, z: S.z + 3, dead: 0, respawn: 0, st: 'idle', pr: null });
    addRel(slot, L.id, 20); if (old > 0) { addRel(slot, KING_ID(old), -15); addKRel(slot, old, -5); if (!tkRb(old, L)) spawnRepl(old); }
    wnews(`🤝 ${L.n}, ${S.name} zindanından çıkıp ${KINGDOMS[yn].n} sancağına yemin etti!`, 1); if (yn) tkReady();
    return say(`${L.n}: "${r} Zincirlerim çözüldü, kılıcım ${yn ? 'davanızındır' : 'senindir hükümdarım'}."`);
  }
}
const joinChance = (slot, L) => Math.max(0.05, Math.min(0.9, 0.15 + prisDays(L) * 0.02 + lrel(slot, L.id) * 0.01 + cmpB(slot, 'soylu')));
function joinErr(slot, L) {
  if (tkOn(L.k) && !tkHz(L.k)) { if (!rbS()) return 'Arkanızda bir karış toprak yok. Önce sancağınızı dikecek bir kale alın.'; }
  else if (!worldState.realm) return 'Önce kendi krallığını kur; boş bir sancağa yemin edilmez.';
  if (PL(slot).sworn) return 'Sen de bir krala yeminlisin; kime katılayım?';
  if (talkCd(slot, 'J' + L.id) > 0) return 'Cevabımı verdim. Biraz bekle.';
  return '';
}
// konuşma penceresinin içeriği (renderTalk'tan çağrılır)
function prisTalkView(ms, L) {
  const inDun = L.pr.s >= 0, S = inDun ? SETTLEMENTS.find(x => x.id === L.pr.s) : null, g = ransomOf(L), kn = L.k < 0 ? 'Ailesi' : KINGDOMS[L.k].n;
  const btn = [], r = lrel(ms, L.id);
  const info = [['Krallık', `<span style="color:${txCol(ownerCol(L.k))}">${kn}</span>`], ['Esir', inDun ? prisDays(L) + ' gün' : 'yeni'],
    ['İlişki', `<span style="color:${r < 0 ? 'var(--kir)' : r > 0 ? 'var(--green)' : 'inherit'}">${r > 0 ? '+' : ''}${r}</span>`]];
  let text;
  if (!inDun) {
    text = `“Yenildim… Kılıcım senin. Ne yapacaksan yap. ${kn} canım için ${g} dinar öder.”\nOrdusu dağıldı; ${L.n} artık senin esirin. Kararını ver:`;
    const D = nearestDungeon(ms);
    btn.push(['💰 Fidye iste', 'ransom', false, 'btn primary']);
    btn.push(['🕊️ Serbest bırak', 'free', false]);
    btn.push(['⛓️ Zindana at', 'jail', false, '', D ? { q: `“${yerAd(D)} zindanı mı? Kralım bunu duyarsa öfkelenir… ve ben de unutmam.”`, y: '⛓️ Zindana at' } : { no: '“Hangi zindana? Senin zindanı olan bir kalen bile yok.”' }]);
  } else {
    text = `“${prisDays(L) < 3 ? 'Ne istiyorsun? Beni burada çürütmeye mi geldin?' : prisDays(L) < 15 ? 'Yine sen… Hükümdarım hâlâ fidyemi ödemedi mi?' : 'Bu zindanda aylar geçti. Artık her teklife kulağım açık.'} Fidyem ${g} dinar.”\n${S ? S.name : ''} zindanında, ${prisDays(L)} gündür esir.`;
    btn.push(['💬 Konuş', 'chat', false]);
    btn.push(['💰 Fidyeyle bırak', 'ransom', false, 'btn primary']);
    btn.push(['🕊️ Serbest bırak', 'free', false]);
    const je = joinErr(ms, L);
    btn.push(['🤝 Krallığıma katıl', je ? 'join' : '@ik:join', false, 'btn info', je ? { no: `“${je}”` } : null]);
  }
  return { title: `⛓️ ${L.n}`, role: `Esir lord · ${kn}`, text, info, btn };
}
// her gün (ev sahibinde): zindandan kaçış; zindan el değiştirdiyse esirler kurtulur
function prisonDay() {
  for (const L of worldState.lords) {
    if (!L.pr || L.pr.s < 0) continue;
    const S = SETTLEMENTS.find(x => x.id === L.pr.s);
    if (!S || !dungeonOk(L.pr.o, S)) { wnews(`🔓 ${S ? S.name : 'Zindan'} el değiştirdi; esir ${L.n} kurtuldu.`, 1); freeLord(L, 30); continue; }
    if (Math.random() < PRIS_ESCAPE) { wnews(`🏃 ${L.n}, ${S.name} zindanından kaçtı!`, 1); addRel(L.pr.o, L.id, -5); freeLord(L, 40); }
  }
}
// savaştan sonra dünyaya dönünce bekleyen esir kararını açar (her istemcide kendi yuvası için)
function capPrompt() {
  const ps = PL(mySlot()), q = ps && ps.capQ;
  if (!q || !q.length || talkUI || gameState !== 'world' || worldState.pending || encResult) return;
  const L = lordById(q[0]);
  if (!L || !L.pr) return;
  openTalk('P', L.id);
}
