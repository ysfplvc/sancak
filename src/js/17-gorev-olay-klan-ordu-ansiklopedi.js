// 1.8: alt bar (Bannerlord düzeni)
const setTxt = (id, t) => { const el = $(id); t = String(t); if (el.textContent !== t) el.textContent = t; };
function updateStatBar(me) {
  const sl = mySlot(), p = worldState.parties[sl];
  setTxt('dateTxt', SEASON_IC[seasonIdx()] + ' ' + dateText(worldState.day) + ' ' + (isNight() ? '🌙' : '☀️')); applySeasonLook(); // 1.57.0
  setTxt('hudGold', me.test ? '∞' : Math.floor(me.gold).toLocaleString('tr-TR'));
  const net = me.net || 0, nEl = $('hudNet');
  setTxt('hudNet', net ? (net > 0 ? '+' : '') + net : '');
  nEl.className = net < 0 ? 'neg' : 'pos';
  setTxt('hudRen', me.renown);
  setTxt('hudInf', Math.floor(me.inf || 0));
  { const h = Math.round(hpfOf(sl) * 100); setTxt('hudHp', h); $('hudHp').parentElement.className = h < 40 ? 'neg' : ''; } // 1.87.0: kalıcı yaralar
  setTxt('charBadge', '+' + me.pts); $('charBadge').classList.toggle('hidden', !me.pts); // dağıtılmamış komutan puanı
  if (p) {
    setTxt('hudTroops', partyCount(p) + '/' + (p.cap || partyCap(sl)));
    { const n = promoN(sl); setTxt('partyBadge', n); $('partyBadge').classList.toggle('hidden', !n); } // 1.74.0
    setTxt('hudPow', calcRosterPower(p.roster, moraleOf(sl)) + armyPow(sl));
    const days = Math.floor(me.food / foodNeed(p));
    setTxt('hudFood', me.test ? '∞' : (me.food || 0)); setTxt('hudFoodD', '(' + days + 'g)'); // 1.58.0: erzak sayısı artık güncellenir
    $('hudFoodD').className = days <= 3 ? 'neg' : '';
    setTxt('hudSpd', mapSpeed(p).toFixed(1)); $('hudSpd').closest('span').title = `Harita hızı (${spdName(partyBaseSpd(p))}${overLoad(sl) ? ' · aşırı yük −%25' : ''})`; $('hudSpd').className = overLoad(sl) ? 'neg' : '';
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
  ab.classList.toggle('on', !!a); setTxt('armyTxt', a ? 'Ordun' : 'Ordu kur');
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
// 1.74.0: şimdi terfi ettirilebilecek asker sayısı (tecrübesi ve altını yeten)
function promoN(sl) {
  const p = worldState.parties[sl], ps = PL(sl); let g = ps.gold, n = 0;
  const L = ALL_TROOP_KEYS.filter(k => (p.roster[k] || 0) > 0 && TROOP_TYPES[k].upgXp > 0 && (TROOP_TYPES[k].next || TROOP_TYPES[k].alt)).map(k => [k, priceOf(sl, TROOP_TYPES[k].upgGold)]).sort((a, b) => a[1] - b[1]);
  for (const [k, c] of L) { const m = Math.min(p.roster[k], Math.floor(((p.txp || {})[k] || 0) / TROOP_TYPES[k].upgXp), c > 0 ? Math.floor(g / c) : 99); n += m; g -= m * c; }
  return n;
}
// Görevler: rozet etkin görev sayısını gösterir, yeni bir şey olunca kırmızı yanıp söner
let questSeenKey = '', questKey = '';
const cap1 = t => t.replace(/^(<[^>]*>)?(.)/, (m, a, c) => (a || '') + c.toLocaleUpperCase('tr'));
function questItems() {
  const q = worldState.quest || { step: 0 };
  const ps = PL(mySlot());
  const items = [];
  const ob = stObjective();
  if (ob) items.push(['m' + q.step, `📜 Hikâye: ${storyFill(stepOf(q.step).title)}`, storyFill(ob) + (q.hint ? `<br>💡 ${q.hint}` : '') + (stTarget() ? '<br><button class="btn xs primary" style="margin-top:6px" data-stmap>🗺️ Haritada göster</button>' : '')]);
  if (ps.call) {
    const L = lordById(ps.call.lid), s = SETTLEMENTS.find(x => x.id === ps.call.sid);
    items.push(['c' + ps.call.lid + '.' + ps.call.sid, '📯 Çağrı', `${L ? L.n : ''} seni ${s ? yerBag(s) : ''} kuşatmasına çağırıyor. Kalan süre: ${gunTxt(ps.call.t)}`]);
  }
  if (ps.task) items.push(['t' + ps.task.gn + taskText(ps.task).length, `📜 Görev (${ps.task.gn})`, `${cap1(taskText(ps.task, 1))}. Kalan süre: ${gunTxt(ps.task.t)}`]);
  if (ps.merc && KINGDOMS[ps.merc]) items.push(['p' + ps.merc, '🗡️ Paralı askerlik', `${KINGDOMS[ps.merc].n} için savaşıyorsun. Kalan süre: ${gunTxt(ps.mercT)} · Ücret ${mercWage(worldState.parties[mySlot()])}🪙 / gün`]);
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
  const done = STORY_STEPS.slice(0, Math.max(0, worldState.won ? q.step : q.step - 1)).map(S => '✅ Hikâye: ' + storyFill(S.title));
  const log = (ps.ql || []).slice().reverse().map(t => '✅ ' + t);
  h += '<div class="sec-h">Tamamlananlar</div>';
  h += (log.length || done.length) ? log.concat(done.reverse()).map(t => `<div class="list-row" style="opacity:.85">${t}</div>`).join('') : '<div class="list-row" style="opacity:.7">Henüz tamamlanan görev yok.</div>';
  if (mode !== 'client' && !q.skip && q.step > 0 && !worldState.won) h += '<button class="btn xs" style="margin-top:10px" id="btnStQuit">🗺️ Hikâyeyi bırak (serbest oyun)</button>';
  $('questBody').innerHTML = h;
  if ($('btnStQuit')) $('btnStQuit').onclick = stQuit;
  const mb = $('questBody').querySelector('[data-stmap]'); if (mb) mb.onclick = () => { const t = stTarget(); if (t) { lookAtMap(t.x, t.z); $('questModal').classList.add('hidden'); } };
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
  $('eventsBody').innerHTML = newsLog.length ? newsLog.slice().reverse().map(n => `<div class="list-row"><span style="opacity:.8;font-size:11px">${n[0]}</span><div>${n[1]}</div></div>`).join('') : '<div class="list-row" style="opacity:.7">Henüz bir olay yok.</div>';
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
  for (let i = 0; i <= 5; i++) h += `<div class="list-row" style="${i === t ? 'border-color:var(--gold)' : i > t ? 'opacity:.8' : ''}"><div class="rh"><b>${i}. ${TIER_N[i]}</b><span style="font-size:11px">ün ${TIER_REN[i]}</span></div><div style="font-size:11.5px;opacity:.85">Birlik kapasitesi +${i * 5}${TIER_UNLOCK[i] ? ' · ' + TIER_UNLOCK[i] : ''}</div></div>`;
  // Üyeler
  h += '<div class="sec-h">Üyeler</div>';
  const slots = mode === 'solo' ? [0] : [0, 1];
  for (const sl of slots) {
    const ps = PL(sl), p = worldState.parties[sl];
    h += `<div class="list-row"><div class="rh"><b>${names[sl]}</b><span>Sv${ps.lvl} · ün ${ps.renown} · 🔷${Math.floor(ps.inf || 0)}</span></div><div style="font-size:11.5px;opacity:.85">👥 ${partyCount(p)}/${p.cap || partyCap(sl)} asker · ⚡${calcRosterPower(p.roster, moraleOf(sl))}${ps.sworn ? ' · ' + KINGDOMS[ps.sworn].n + ' vasalı' : ''}${ps.merc ? ' · ' + KINGDOMS[ps.merc].n + ' paralı askeri' : ''}${ps.captive > 0 ? ' · ⛓️ esir' : ''}</div></div>`;
  }
  { const sp = PL(ms).spouse; if (sp) h += `<div class="list-row"><div class="rh"><b>💍 ${sp.n}</b><span>eşin · ${sp.from} ailesinden</span></div><div style="font-size:11.5px;opacity:.85">Hanene nüfuz katar: günde +0.2🔷.</div></div>`; } // 1.55.0
  for (const L of realmLords()) h += `<div class="list-row"><div class="rh"><b>🛡️ ${L.n}</b><span>${landsOf(L).map(s => s.name).join(', ') + (landsOf(L).length ? ' beyi' : 'toprağı yok')} · ⚡${L.power}</span></div></div>`;
  // Tımarlar ve yerler
  h += '<div class="sec-h">Tımarlar ve yerler</div>';
  const own = SETTLEMENTS.filter(x => x.fief || (x.owner === 0 && x.type !== 'village'));
  h += own.length ? own.map(x => `<div class="list-row"><div class="rh"><b>${x.type === 'city' ? '🏙️' : x.type === 'castle' ? '🏰' : '🏘️'} ${x.name}</b><span style="font-size:11px">${x.fief ? names[x.fief - 1] + ' tımarı' : beyOf(x) ? '👑 ' + beyOf(x).n : 'beyi yok'} · ${x.fief ? FIEF_INC[x.type] : Math.round(seatGross(x))}🪙/gün${beyOf(x) ? ` (sana ${Math.round(seatGross(x) * BEY_TAX)})` : ''}${x.raid > 0 ? ' · 🔥 yağmalı' : ''}</span></div></div>`).join('') : '<div class="list-row" style="opacity:.7">Henüz tımarın ya da yerin yok. Yemin edince köy tımarı alırsın.</div>';
  // Gelir-gider (senin birliğin)
  const ps = PL(ms), p = worldState.parties[ms];
  const led = mode === 'client' && ps.led ? ps.led : playerLedger(ms); // 1.81.0: gelir ve gider kalem kalem
  const merc = ps.merc ? mercWage(p) : 0, wage = wageOf(p), cw = cmpWage(ms);
  const fiefs = SETTLEMENTS.filter(x => x.fief === ms + 1).length, seats0 = SETTLEMENTS.filter(x => x.type !== 'village' && x.owner === 0).length;
  const infDay = (ps.sworn ? 0.3 + 0.4 * fiefs : 0) + (worldState.realm ? 0.3 + 0.3 * seats0 : 0);
  h += '<div class="sec-h">Günlük gelir-gider (senin birliğin)</div><div class="list-row"><div class="kv">';
  h += `${led.fief ? `<span>🏘️ Tımar geliri</span><b class="pos">+${led.fief}</b>` : ''}<span>🏰 Kale ve şehirlerin</span><b class="pos">+${led.seat}</b><span>🌾 Bağlı köyler</span><b class="pos">+${led.vil}</b><span>👑 Beylerden gelen pay (%${BEY_TAX * 100})</span><b class="pos">+${led.tax}</b><span>🗡️ Paralı asker ücreti</span><b class="pos">+${merc}</b><span>👥 Asker maaşı (${partyCount(p)} asker)</span><b class="neg">-${wage.toFixed(1)}</b><span>🛡️ Garnizon maaşı, yarım (${led.gn} asker)</span><b class="neg">-${led.gar.toFixed(1)}</b><span>🧭 Yoldaş ücreti (${cmpCnt(ms)} kişi)</span><b class="neg">-${cw}</b><span>🍖 Erzak tüketimi</span><b>${foodNeed(p)} erzak</b>` + (ps.debt ? `<span>💸 Maaş borcu (${ps.owe} gün)</span><b class="neg">-${ps.debt}</b>` : '');
  const est = led.fief + led.seat + led.vil + led.tax + merc - wage - led.gar - cw;
  h += `<span><b>Tahmini net</b></span><b class="${est < 0 ? 'neg' : 'pos'}">${est >= 0 ? '+' : ''}${est.toFixed(1)}</b><span>Son gün gerçekleşen</span><b>${(ps.net || 0) >= 0 ? '+' : ''}${ps.net || 0}</b>`;
  h += `<span>🔷 Nüfuz</span><b>${(ps.inf || 0).toFixed(1)} (+${infDay.toFixed(1)}/gün)</b></div>
    <div style="font-size:11px;opacity:.7;margin-top:6px">Bir sefer günü 15 saniyedir. Altın yetmezse maaş borcu birikir; 3 gün içinde ödenmezse moral düşer ve askerler birlikten ayrılır. Nüfuz yemin etmişken ya da krallık kurmuşken zaferlerden ve tımarlardan gelir.</div></div>`;
  // 1.48.0: yoldaşlar
  h += cmpClanHtml(ms); // 1.83.0: konuş, teçhizat, birlik (12i)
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
let encyTab = 'R'; // 1.52.0: sıra Krallıklar, Lordlar, Yerleşkeler, Karakterler, Birlikler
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
  if (encyTab === 'R') h = guideHtml(row); // 1.68.0: rehber
  else if (encyTab === 'L') {
    const ls = W.lords.filter(l => !l.cu).sort((a, b) => a.k - b.k || a.n.localeCompare(b.n, 'tr'));
    for (const L of ls) {
      const kin = KINGDOMS[L.k] ? KINGDOMS[L.k].n : '';
      const home = SETTLEMENTS.find(x => x.id === L.home), inS = L.inS && SETTLEMENTS.find(x => x.id === L.inS - 1);
      const prS = L.pr && L.pr.s >= 0 && SETTLEMENTS.find(x => x.id === L.pr.s);
      const where = L.pr ? (prS ? `⛓️ ${prS.name} zindanında esir (${names[L.pr.o]})` : `⛓️ ${names[L.pr.o]} elinde esir`) : L.dead ? 'Yenik düştü, yeni ordu topluyor' : inS ? inS.name + ' içinde' : L.army ? names[L.army - 1] + ' ordusunda' : ({ army: 'Bir orduda', siege: 'Kuşatıyor', raid: 'Yağmalıyor', march: 'Seferde', flee: 'Çekiliyor', home: 'Evine dönüyor', chase: 'Takipte', rec: 'Köylerden asker topluyor' }[L.st] || 'Haritada');
      const rel = lrel(ms, L.id);
      h += row(`<span style="color:${txCol(ownerCol(L.k))}">🛡️ ${L.n}</span>`, `${kin} · ⚡${L.dead ? 0 : L.power}`,
        `Krallık: ${kin}${L.k === 0 ? ' (senin lordun)' : ''}<br>Kişilik: ${perTag(L)} — ${PERS[perOf(L)].d}<br>Durum: ${where}<br>Asker: ${L.dead ? 0 : partyCount(L)} · Güç ⚡${L.dead ? 0 : L.power}<br>${landsOf(L).length ? 'Beyi olduğu yer: ' + landsOf(L).map(s => s.name).join(', ') : L.k < 0 ? 'Bağımsız: ilişkin iyiyse krallığına çağırabilirsin' : 'Toprağı yok' + (home ? `; ${home.name} yerinde kalır` : '')}<br>Sana bakışı: <b class="${rel < 0 ? 'neg' : 'pos'}">${rel > 0 ? '+' : ''}${rel}</b>${hostileToPlayer(L.k, ms) ? ' · <span class="neg">düşman</span>' : ''}`);
    }
  } else if (encyTab === 'S') {
    for (const type of ['city', 'castle', 'village']) {
      h += `<div class="sec-h">${S_ICON[type]}ler</div>`;
      for (const x of SETTLEMENTS.filter(y => y.type === type)) {
        const kin = KINGDOMS[x.owner] ? KINGDOMS[x.owner].n : '';
        const lin = W.lords.filter(l => !l.dead && l.inS === x.id + 1).map(l => l.n);
        h += row(`<span style="color:${txCol(ownerCol(x.owner))}" data-go="${x.id}">🗺️ ${x.name}</span>`, `${kin}${x.bs ? ' · 🔥 kuşatmada' : ''}${x.raid > 0 ? ' · 🔥 yağmalı' : ''}`,
          `Sahibi: ${kin}${x.fief ? ' · ' + names[x.fief - 1] + ' tımarı' : ''}<br>${type !== 'village' ? `Garnizon gücü: ⚡${Math.round(typeof garPowShown === 'function' ? garPowShown(x) : garPow(x))}<br>` : ''}Gönüllü: ${x.stock}/${x.maxStock}${lin.length ? '<br>İçeride: ' + lin.join(', ') : ''}`);
      }
    }
  } else if (encyTab === 'C') { // 1.52.0: hanlarda dolaşan meslekli karakterler
    for (const pr of Object.keys(CMP_PROF)) {
      const P = CMP_PROF[pr];
      h += `<div class="sec-h">${P.ic} ${P.n}</div>`;
      NPC_DEFS.forEach((_, i) => {
        const d = npcDef(i); if (!d || d.pr !== pr || (i === STORY_CMP && mode !== 'solo')) return;
        const by = cmpHiredBy(i), lord = cmpIsLord(i), inn = SETTLEMENTS.find(x => x.id === npcTavernOf(i));
        const where = lord ? 'Lord oldu (Sancak beyi)' : by !== undefined ? `${names[by]} yoldaşı${cmpUnit(i) ? ', kendi birliğinin başında' : ''}` : inn ? `${inn.name} hanında` : 'Yolda';
        h += row(`${P.ic} ${d.n}`, `${'★'.repeat(d.lv)}${'☆'.repeat(3 - d.lv)} · ${where}`,
          `Meslek: ${P.n} · ustalık ${d.lv}/3<br>${cmpEffTxt(d)}<br>Nerede: ${where}${by === undefined && !lord ? ' (10 günde bir başka hana geçer)' : ''}<br>Ücret: ${i === STORY_CMP ? 'istemez' : CMP_WAGE[d.lv] + '🪙/gün'}<br><i>“${d.bio}”</i>`);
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
      const lords = W.lords.filter(l => l.k === k && !l.dead && !l.cu);
      const pow = lords.reduce((a, l) => a + l.power, 0);
      const wars = KINGDOMS.map((o, j) => j !== k && atWar(k, j) ? o.n : '').filter(Boolean);
      const fav = k ? kFavor(ms, k) : 0;
      h += row(`<span style="color:${txCol(K.c)}">👑 ${K.n}</span>`, `${seats.length} kale/şehir · ⚡${pow}`,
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
// 1.87.1: bilgi şeridinin ikinci satırı düğmeyle açılır, seçim hatırlanır
function setResBar(on) { document.body.classList.toggle('res-ac', on); localStorage.setItem('sancak-res', on ? '1' : '0'); $('btnRes').setAttribute('aria-expanded', on); }
setResBar(hudPref('res', false));
$('btnRes').onclick = () => setResBar(!document.body.classList.contains('res-ac'));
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

