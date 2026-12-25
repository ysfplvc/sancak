// ---------- YERLEŞKE ETKİLEŞİM PANELİ (YALNIZCA 1. SEVİYE RASTGELE ASKER TOPLAMA) ----------
let lastRenderedSettleKey = '';
const garPowShown = s => mode === 'client' ? (s.gp || 0) : garPow(s);
function requestSiege(s, j = 0, m = '') {
  if (mode === 'client') send({ t: 'siege', id: s.id, j, m });
  else beginSiege(0, s, j, m);
}
// 1.6: kuşatma yöntemi seçimi
let siegePick = null;
function openSiegeChoice(s, j = 0, noStarve = 0) {
  siegePick = { s, j }; bardNow(5); // 1.74.0
  const city = s.type === 'city', kule = s.type === 'castle' && s.id % 2 === 0;
  $('siegeTitle').textContent = `🏰 ${s.name} Kuşatması`;
  $('siegeInfo').textContent = `Garnizon ⚡${garPowShown(s)}` + (city ? ' · Şehir: iç sur ve ikinci kapı var.' : kule ? ' · Kuleli kale: kapının iki yanında okçu burçları var.' : '') + '\nNasıl alacaksın? Önce aracı yaparsın; yapım sürerken zaman akar.';
  const box = $('siegeBtns'); box.innerHTML = '';
  const opts = [['ram', '🐏 Koçbaşı (3 gün)', 'Kapıya it ve kır. Dengeli; kapı kırılınca herkes girer.'], ['lad', '🪜 Merdiven (1 gün)', 'Dört merdivenle sura tırman. Tek tek çıkarsın; surdaki nöbetçiler tırmananı yukarıda karşılar. Avluya surdaki taş merdivenlerden inilir.'], ['tow', '🗼 Kuşatma kulesi (8 gün)', 'Kuleyi yavaşça surlara it; oklara kalkan olur. Dayanınca içindeki merdivenle çıkılır, köprüden sur yoluna geçilir.']];
  opts.push(['cat', '🪨 Mancınık (8 gün)', 'Surda gedik açar; askerlerin geride bekler, gedik açılınca hücum. Yavaş ama kayıpsız başlar.']);
  if (!j && !noStarve) opts.push(['starve', '⏳ Aç bırak', 'Savaşmadan çevresini sar. Beklerken (⏳ Bekle) garnizon erir; açlık %100 olunca teslim olur. Uzaklaşırsan kuşatma kalkar.']);
  for (const [m, l, d] of opts) {
    const b = document.createElement('button'); b.className = m === 'starve' ? 'btn' : 'btn danger';
    b.innerHTML = `${l}<br><span style="font-size:11px;opacity:.85;font-weight:400">${d}</span>`;
    b.onclick = () => { const o = siegePick.s.owner, go = () => { $('siegeModal').classList.add('hidden'); if (siegePick) requestSiege(siegePick.s, siegePick.j, m); siegePick = null; }; if (o > 0 && !worldState.kw[o] && (hasAlly(o) || hasPact(o))) onay(pactWarn(o), go, { t: '⚔️ Savaş', y: 'Kuşat', d: 1 }); else go(); };
    box.appendChild(b);
  }
  const c = document.createElement('button'); c.className = 'btn'; c.textContent = 'Vazgeç'; c.onclick = () => $('siegeModal').classList.add('hidden'); box.appendChild(c);
  $('siegeModal').classList.remove('hidden');
}
// 1.31: kuşatma aracı yapım süresi (dünya saniyesi; DAY_SEC sn = 1 gün)
const BUILD_T = { lad: 6, ram: 18, tow: 48, cat: 48 };
// 1.45: kuşatma yerleşkeye aittir — her yerde tek kuşatma: s.bld = { o: kuran, m: yöntem, t: ilerleme, j: katılanlar }
// Ortak ya da müttefik ayrı kuşatma kuramaz, mevcut kuşatmaya katılır. Kuran vazgeçerse herkes çıkar; hücumda herkes birlikte savaşır.
function sgOf(slot) { for (const s of SETTLEMENTS) if (s.bld && (s.bld.o === slot || (s.bld.j || []).includes(slot))) return s; return null; }
const inSiege = (slot, s) => !!(s && s.bld && (s.bld.o === slot || (s.bld.j || []).includes(slot)));
function warOnSiege(s) {
  if (s.owner > 0 && !worldState.kw[s.owner]) { warTrust(s.owner, (worldState.truce || [])[s.owner] > 0); worldState.kw[s.owner] = 1; if (worldState.truce) worldState.truce[s.owner] = 0; wnews(`⚔️ ${KINGDOMS[s.owner].n} artık Sancak'a düşman! Lordları sizi ve kalelerinizi hedef alacak.`, 1); }
}
// Kuşatmadan çık: kuran çıkarsa kuşatma kalkar (katılanlar da çıkar), katılan çıkarsa yalnız kendisi ayrılır
function leaveSiege(slot, s, why = '') {
  if (!s || !s.bld) return;
  if (s.bld.o === slot) {
    s.bld = null;
    wnews(`🏳️ ${s.name} kuşatması kalktı${why ? ': ' + why : ''}.`, 1);
  } else if ((s.bld.j || []).includes(slot)) {
    s.bld.j = s.bld.j.filter(x => x !== slot);
    wnews(`🏳️ ${names[slot]}, ${s.name} kuşatmasından ayrıldı${why ? ': ' + why : ''}.`, 1);
  }
  lastRenderedSettleKey = '';
}
function joinSiege(slot, s) {
  const b = s.bld, p = worldState.parties[slot];
  if (!b || b.o === slot || b.j.includes(slot) || Math.hypot(p.x - s.x, p.z - s.z) > 20 || !playerCanSiege(slot, s.owner)) return;
  const prev = sgOf(slot); if (prev && prev !== s) leaveSiege(slot, prev);
  b.j.push(slot); p.stv = 0; p.tx = p.x; p.tz = p.z; p.fol = null;
  wnews(`🤝 ${names[slot]}, ${names[b.o]} ile ${s.name} kuşatmasına katıldı. Hücumda birlikte savaşacaklar.`, 1);
  lastRenderedSettleKey = '';
}
function startBuild(slot, s, meth) {
  const p = worldState.parties[slot], b = s.bld;
  if (b && b.o !== slot) { joinSiege(slot, s); return; }
  if (b && b.m === meth) return;
  const prev = sgOf(slot); if (prev && prev !== s) leaveSiege(slot, prev);
  s.bld = { o: slot, m: meth, t: 0, j: b ? b.j : [] }; p.stv = 0; p.tx = p.x; p.tz = p.z; p.fol = null;
  warOnSiege(s);
  const d = Math.round(BUILD_T[meth] / DAY_SEC);
  wnews(`🔨 ${names[slot]}, ${s.name} önünde ${METH_NAME[meth]} yapıyor (${d} gün). Zaman kendiliğinden akar.`, 1);
  lastRenderedSettleKey = '';
}
function stepBuild(dt) {
  for (const s of SETTLEMENTS) {
    const b = s.bld; if (!b) continue;
    const near = sl => { const p = worldState.parties[sl]; return !!p && PL(sl).captive <= 0 && Math.hypot(p.x - s.x, p.z - s.z) <= 20; };
    for (const sl of b.j.slice()) if (!near(sl) || !playerCanSiege(sl, s.owner)) leaveSiege(sl, s, 'uzaklaştı');
    if (s.owner === 0 || !near(b.o) || !playerCanSiege(b.o, s.owner) || besiegerOf(s)) { leaveSiege(b.o, s, near(b.o) ? '' : `${names[b.o]} uzaklaştı`); continue; }
    if (b.t >= BUILD_T[b.m]) continue;
    b.t = Math.min(BUILD_T[b.m], b.t + dt * (1 + cmpB(b.o, 'muhendis'))); // 1.48.0: mühendis yoldaş
    if (b.t >= BUILD_T[b.m]) { wnews(`✅ ${METH_NAME[b.m]} hazır: ${s.name} hücuma açık!`, 1); lastRenderedSettleKey = ''; }
  }
}
// Savaş kaybedilince (ya da çekilince) o savaştaki oyuncuların kuşatması dağılır; kazanılırsa kaldığı yüzdeden sürer
function breakSiegesOf(slots) {
  for (const sl of slots) {
    const s = sgOf(sl); if (s) leaveSiege(sl, s, 'savaş kaybedildi');
    const p = worldState.parties[sl];
    if (p && p.stv) { const st = SETTLEMENTS.find(x => x.id === p.stv - 1); p.stv = 0; if (st && !worldState.parties.some(o => o.stv === st.id + 1)) st.hun = 0; }
  }
}
// 1.6: aç bırakma — oyuncu yerleşkenin önünde bekledikçe garnizon erir, sonunda teslim olur
function startStarve(slot, s) {
  const p = worldState.parties[slot];
  const prev = sgOf(slot); if (prev) leaveSiege(slot, prev);
  if (!worldState.parties.some(o => o.stv === s.id + 1)) s.stvO = slot; // ilk saran kuşatmanın sahibi
  p.stv = s.id + 1; p.tx = p.x; p.tz = p.z; p.fol = null; s.hun = s.hun || 0;
  if (s.owner > 0 && !worldState.kw[s.owner]) { warTrust(s.owner, (worldState.truce || [])[s.owner] > 0); worldState.kw[s.owner] = 1; if (worldState.truce) worldState.truce[s.owner] = 0; wnews(`⚔️ ${KINGDOMS[s.owner].n} artık Sancak'a düşman! Lordları sizi ve kalelerinizi hedef alacak.`, 1); }
  if (s.owner > 0) addKRel(slot, s.owner, -5);
  wnews(`⏳ ${names[slot]}, ${s.name} çevresini sardı: aç bırakılıyor. Beklerken (⏳ Bekle) garnizon erir.`, 1);
}
function stepStarve(dt) {
  for (const p of worldState.parties) {
    if (!p.stv) continue;
    const s = SETTLEMENTS.find(x => x.id === p.stv - 1);
    if (!s || s.owner === 0 || PL(p.slot).captive > 0 || Math.hypot(p.x - s.x, p.z - s.z) > 20 || !playerCanSiege(p.slot, s.owner) || s.bs) {
      if (s) { s.hun = 0; wnews(`🏳️ ${s.name} kuşatması kalktı.`, 1); }
      p.stv = 0; continue;
    }
    const before = s.hun || 0;
    s.hun = Math.min(100, before + dt * 100 / (s.type === 'city' ? 150 : 100));
    if (Math.floor(s.hun / 20) > Math.floor(before / 20) && s.hun < 100) { shrinkRoster(s.gar, 0.15); wnews(`🍞 ${s.name}: erzak azalıyor, garnizondan kaçanlar var (açlık %${Math.round(s.hun)}).`, 1); }
    if (s.hun >= 100) {
      s.hun = 0; p.stv = 0;
      wnews(`🏳️ ${s.name} açlığa dayanamadı ve ${names[p.slot]} önünde teslim oldu!`, 1);
      captureSettlement(s, [p.slot], 0);
      const ps = PL(p.slot); ps.renown += 8; ps.gold += s.type === 'city' ? 180 : 120;
    }
  }
}
// 0.8.2: kuşatmadaki lord
const besiegerOf = s => s && s.bs ? worldState.lords.find(l => l.id === s.bs && !l.dead) || null : null;
// Kuşatan lordla aynı taraftayız: lord bize düşman değil ve kuşatılan yer bize düşman (ya da lordun paralı askeriyiz)
const sameSideSiege = (slot, s, L) => !!L && !isNemesis(L) && s.owner !== 0 && !hostileToPlayer(L.k, slot)
  && (PL(slot).merc === L.k || hostileToPlayer(s.owner, slot)) && playerCanSiege(slot, s.owner);
function beginSiege(slot, s, j, meth = '') {
  if (!s || s.type === 'village' || s.owner === 0 || gameState !== 'world' || worldState.pending || !playerCanSiege(slot, s.owner)) return;
  const L = besiegerOf(s);
  // Bir lord kuşatırken kendi başına kuşatamazsın; ancak aynı taraftaysan onun yanında katılırsın
  if (L && !(j === L.id && sameSideSiege(slot, s, L))) return;
  // 0.9: arkadaşının tımarına dokunulmaz (farklı krallara hizmet etseniz bile)
  if (s.fief && s.fief !== slot + 1) return;
  // 1.45: ortağın kuşatması sürüyorsa ayrı kuşatma kurulmaz, ona katılınır
  if (!L && s.bld && s.bld.o !== slot) { joinSiege(slot, s); return; }
  if (meth === 'starve') { if (!L) startStarve(slot, s); return; }
  if (!METH_NAME[meth]) meth = 'ram';
  // 1.31: araç önce yapılır (lordun kampına katılınca onun araçları hazırdır)
  const b = s.bld;
  if (!L && !(b && b.o === slot && b.m === meth && b.t >= BUILD_T[meth])) { startBuild(slot, s, meth); return; }
  const joined = b ? b.j.slice() : [];
  s.bld = null;
  if (L) shrinkRoster(s.gar, clamp(L.power / (L.power + garPow(s)) * 0.6, 0.15, 0.6)); // lordun ordusu surları zayıflatmış
  // Kuşatmaya katılan (ya da 20 birim yakındaki) ortak hücumda birlikte savaşır
  const allyJoined = mode !== 'solo' && PL(1 - slot).captive <= 0 && (joined.includes(1 - slot) || coDist() <= CO_NEAR);
  for (const sl of allyJoined ? [0, 1] : [slot]) if (worldState.parties[sl].stv === s.id + 1) worldState.parties[sl].stv = 0;
  const allyLords = callAllyLords(s.x, s.z, slot, s.owner);
  beginCombatEncounter('siege', s, allyJoined, { meth, allyLords, lead: slot });
  if (L) {
    worldState.activeEncounter.joinLord = L.id;
    L.t = Math.max(L.t, 5);
    showToast(`🤝 ${L.n} ile birlikte hücum! Surlar zayıfladı.`);
    answerCall(slot, L);
    if (allyJoined) answerCall(1 - slot, L);
  } else if (s.owner > 0) for (const sl of allyJoined ? [0, 1] : [slot]) addKRel(sl, s.owner, -5);
}
let cvPickCity = -1;
let bizPickSid = -1;
// 1.44: panel küçültme ve şehir ticaret sayfası (yalnız yerel arayüz)
let spPage = 'main', spMin = false, spFor = -1, spBldSeen = '', spGarOpen = false; // 1.51.0: sayfalar main / trade / cv / biz
// 1.51.0: yerleşkenin lordu (köyde bağlı olduğu kale ya da şehrin); kral oturduğu yerin lordudur
function seatLord(s) {
  const st = s && (s.type === 'village' ? vilSeat(s) : s);
  if (!st) return null;
  if (st.owner > 0 && kingSeat(st.owner) === st) return { king: st.owner, n: KINGS[st.owner].n };
  const L = beyOf(st); // 1.81.0
  if (L) return { L, n: L.n };
  if (st.owner === 0) return { n: 'sen (bey atanmadı)' };
  return KINGS[st.owner] ? { crown: st.owner, n: KINGS[st.owner].n } : null; // lordu olmayan yer doğrudan krala bağlıdır
}
const lordTag = s => { const o = seatLord(s); return !o ? '' : o.king ? ` · 👑 ${o.n}` : o.crown ? ` · 👑 ${o.n} (doğrudan krala bağlı)` : ` · 👤 Lord: ${o.n}`; };
function updateSettlementPanel(s) {
  const panel = $('settlementPanel');
  if (!s) {
    cvPickCity = -1;
    bizPickSid = -1;
    spFor = -1;
    panel.classList.add('hidden');
    lastRenderedSettleKey = '';
    return;
  }
  panel.classList.remove('hidden');
  const ms = mySlot(), ps = PL(ms);
  if (spFor !== s.id) { spFor = s.id; spPage = 'main'; spMin = false; cvPickCity = -1; bizPickSid = -1; }
  const timerTxt = s.raid > 0 ? (s.id === 7 && stBurnt() ? '🔥 Yakıldı' : `🔥 Yağmalandı (${gunTxt(s.raid)})`) : (s.stock < s.maxStock ? `yenisi ${gunTxt(s.regenCd)} içinde` : '');
  $('settleTimer').textContent = `Gönüllü ${s.stock}/${s.maxStock}` + (timerTxt ? ' · ' + timerTxt : '');
  // Kuşatma ilerlemesi başlıkta durur: panel küçültülse de yöntem, yüzde ve kalan gün görünür
  const myP = worldState.parties[ms], bd0 = inSiege(ms, s) ? s.bld : null;
  const bldNow = bd0 ? s.id + bd0.m : '';
  if (bldNow && bldNow !== spBldSeen) spMin = true; // hazırlık başlayınca panel kendiliğinden küçülür
  spBldSeen = bldNow;
  let ph = '';
  let atk = null; // 1.51.0: küçük pencerede de hücum düğmesi
  if (bd0) {
    const T = BUILD_T[bd0.m], pc = Math.round(Math.min(1, bd0.t / T) * 100);
    if (bd0.t >= T && bd0.o === ms) atk = () => requestSiege(s, 0, bd0.m);
    ph = (bd0.t >= T ? `✅ ${METH_NAME[bd0.m]} hazır · hücuma açık` : `🔨 ${METH_NAME[bd0.m]} yapılıyor · %${pc} · ${Math.ceil((T - bd0.t) / DAY_SEC)} gün`) + `<div class="sp-bar"><i style="width:${clamp(pc, 2, 100)}%"></i></div>`;
  } else if (myP.stv === s.id + 1) {
    const pc = Math.round((worldState.stvH || [0, 0])[ms] || 0);
    atk = () => openSiegeChoice(s, 0, 1);
    ph = `⏳ Aç bırakılıyor · %${pc}<div class="sp-bar"><i style="width:${clamp(pc, 2, 100)}%"></i></div>`;
  }
  if (atk && spMin) ph = `<div class="sp-prow"><div>${ph}</div><button class="btn danger sm" id="spAtk">⚔️ Hücum et</button></div>`;
  const prog = $('settleProg');
  if (prog.dataset.h !== ph) { prog.innerHTML = ph; prog.dataset.h = ph; }
  if (atk && $('spAtk')) $('spAtk').onclick = atk;

  const enterOk = canEnter(ms, s);
  const tradeOk = s.type === 'city' && enterOk && !s.bs;
  const bizOk = s.type === 'city' && enterOk && !s.bs && !(s.raid > 0);
  const mktOk = enterOk && !s.bs && !(s.raid > 0); // 1.75.0: pazar köyde ve kalede de var (ticaret malları yalnız şehirde)
  if ((spPage === 'trade' && !mktOk) || (spPage === 'cv' && !tradeOk)) spPage = 'main';
  if (spPage === 'biz' && !bizOk) spPage = 'main';
  panel.classList.toggle('min', spMin);
  panel.classList.toggle('trade', spPage !== 'main');
  $('settleMin').textContent = spMin ? '+' : '−';
  $('settleMin').title = spMin ? 'Büyüt' : 'Küçült';
  $('settleBack').classList.toggle('hidden', spPage === 'main' || spMin);
  const srel = s.rel || 0;
  const poolSig = (s.pool || []).join(',');
  const lordsIn = worldState.lords.filter(l => !l.dead && l.inS === s.id + 1);
  const myCvs = playerCaravans(ms);
  const cvSig = myCvs.map(c => `${c.id}_${c.cap}_${c.toId}_${c.cargo ? c.cargo.qty : 0}_${c.atk ? 1 : 0}_${c.wait ? 1 : 0}`).join('|');
  const bizSig = `${bizsAt(s.id).map(b => `${b.ty}${b.own}_${b.last || 0}`).join(',')}_${bizCountOf(ms)}_${worldState.day || 0}_${spGarOpen}_${Object.entries(s.gar || {}).map(e => e.join('')).join('')}_${lordTag(s)}`;
  const g0 = plGoods(ps), mSig = s.type === 'city' ? TRADE_GOODS.map(t => `${g0[t.k] || 0}:${goodShift(s.id, t.k)}`).join(',') : '';
  const key = `${JSON.stringify(foodsOf(ps))}_${JSON.stringify(spyOf(ms, s))}_${worldState.day}_${evNoteAt(s).join()}_${prisIn(s.id).map(l => l.id + ':' + prisDays(l)).join('.')}_${enterOk}_${srel}_${mSig}_${cvSig}_${bizSig}_${worldState.parties[ms].inS}_${lordsIn.map(l => l.id).join('.')}_${worldState.realm}_${worldState.lords.length}_${s.id}_${s.owner}_${s.stock}_${ps.gold}_${ps.tr.tic}_${poolSig}_${ps.merc}_${Math.ceil((ps.mercT || 0) / 30)}_${(worldState.kw || []).join('')}_${(worldState.war || []).join('')}_${ps.renown}_${s.bs}_${s.raid > 0}_${ps.sworn}_${s.fief}_${ps.task ? ps.task.tgt : 0}_${ps.food >= 20}_${Math.round(garPowShown(s) / 20)}_${partyCount(worldState.parties[ms])}_${(b => b ? b.o + b.m + Math.round(b.t) + (b.j || []).join('') : '')(s.bld)}_${worldState.parties.map(p => p.stv).join('')}_${spPage}_${spMin}`;
  if (key === lastRenderedSettleKey) return;
  lastRenderedSettleKey = key;
  requestAnimationFrame(fitPanel);

  $('settleTitle').textContent = s.name;
  if (s.owner !== 0) $('settleTitle').insertAdjacentHTML('beforeend', `<img class="sp-flag" src="${flagURL(s.owner)}" alt="">`);
  const actions = $('settleActions');
  actions.innerHTML = ''; $('spColL').innerHTML = ''; $('spColM').innerHTML = ''; $('spTrade').innerHTML = ''; $('spTrade').classList.remove('tp', 'one');
  settleShot(s);
  settleCards(s, ms);
  $('settleRecruit').innerHTML = ''; $('settleRecruit').classList.add('hidden');
  const ex = $('settleExit'), inS0 = worldState.parties[ms].inS === s.id + 1;
  ex.classList.toggle('hidden', !inS0); ex.onclick = () => sendSettleAction(s.id, 'exit');
  const addAct = (label, cost, disabled, onClick, cls = 'btn sm', box = null) => {
    const b = document.createElement('button');
    b.className = cls;
    fillBtn(b, label);
    box = box || $(colOf(label));
    b.disabled = disabled || ps.gold < cost;
    b.onclick = onClick;
    box.appendChild(b);
  };
  const kn = KINGDOMS[s.owner].n, lt = lordTag(s);
  const seat = s.type !== 'village';
  const gp = seat ? garPowShown(s) : 0;

  // 0.8.2: bir lord kuşatıyorsa kapılar kapalı. Aynı taraftaysan katıl, değilsen karışma
  const besL = seat ? besiegerOf(s) : null;
  if (besL) {
    const lkn = KINGDOMS[besL.k].n;
    const ally = sameSideSiege(ms, s, besL), foe = hostileToPlayer(besL.k, ms);
    $('settleType').textContent = `⚔️ KUŞATMADA · ${kn}${lt}`;
    $('settleSub').textContent = `${besL.n} (${lkn}) kuşatıyor: ⚡${besL.power} · garnizon ⚡${gp}. `
      + (ally ? `Aynı taraftasınız: katılırsan ${besL.n} surları zayıflatır, sen hücum edersin. Alınırsa ${lkn} hanesine geçer.`
        : s.owner === 0 ? 'Senin yerin kuşatılıyor! Lorda saldırıp kuşatmayı kırabilirsin.'
        : foe ? `${lkn} sana düşman. Lorda saldırabilir ya da uzak durabilirsin.`
        : 'Bu savaş seni ilgilendirmiyor; kuşatma bitene kadar kapılar kapalı.');
    const inside = worldState.parties[ms].inS === s.id + 1;
    if (inside && foe) addAct(`🛡️ Surlarda savun (garnizon ⚡${gp} seninle)`, 0, false, () => sendSettleAction(s.id, 'defend'), 'btn danger sm');
    if (ally) addAct(`⚔️ Kuşatmaya katıl (${besL.n} yanında)`, 0, false, () => openSiegeChoice(s, besL.id), 'btn danger sm');
    if (foe) addAct(`🛡️ ${besL.n} ordusuna saldır`, 0, false, () => walkTo(besL.x, besL.z), 'btn danger sm');
    if (!inside) addAct('🚶 Karışma', 0, false, closeSettle);
    return;
  }

  // 1.4: konaklama — içerideysen çık, dışarıdaysan (izin varsa) gir
  const inside = worldState.parties[ms].inS === s.id + 1;
  if (inside) for (const l of lordsIn) addAct(`💬 ${l.n} ile konuş`, 0, false, () => openTalk('L', l.id));
  else if (canEnter(ms, s)) addAct('🏠 Konakla', 0, false, () => sendSettleAction(s.id, 'enter'), 'btn primary sm');
  else { // 1.38.6: kapılar kapalıyken yalnız lord ya da kralla görüşme istenebilir
    for (const l of lordsIn) addAct(`💬 ${l.n} ile görüşme talep et`, 0, false, () => openTalk('L', l.id));
    const kg = seat && hostileToPlayer(s.owner, ms) ? kingAt(s) : 0; // savaşta değilse kral düğmesi zaten aşağıda
    if (kg) addAct(`👑 Kral ile görüşme talep et (${KINGS[kg].n})`, 0, false, () => openTalk('K', kg));
  }
  // 1.55.0: casusluk
  if (spyTarget(ms, s)) {
    const sp = spyOf(ms, s), dd = worldState.day || 0;
    if (!sp) addAct(`🕵️ Casus gönder (${SPY_COST}🪙): garnizon, lordlar, seferler; isyan çıkarabilir`, SPY_COST, false, () => sendSettleAction(s.id, 'spy'));
    else if (sp.a > dd) addAct(`🕵️ Casus yolda (${sp.a - dd} gün sonra rapor)`, 0, true, () => {});
    else addAct('🕵️ Casusla buluş (rapor)', 0, false, () => openTalk('S', s.id));
  }
  // 1.53.0: zindan — burada tuttuğun esir lordlar
  for (const L of prisIn(s.id)) if (L.pr.o === ms) addAct(`⛓️ Zindan: ${L.n} (${prisDays(L)} gündür esir)`, 0, false, () => openTalk('P', L.id));
  // 0.9: görev — erzak teslimi (yağmalanmış köyde de yapılır)
  const myTask = ps.task && ps.task.ty === 'food' && ps.task.tgt === s.id;
  if (myTask) addAct(`📦 20 erzak teslim et (görev: ${ps.task.gn})`, 0, ps.food < 20 || !enterOk, () => sendSettleAction(s.id, 'deliver'), 'btn primary sm');
  if (ps.task && ps.task.ty === 'msg' && ps.task.tgt === s.id) addAct(`✉️ ${ps.task.carry === 'mal' ? 'Malları' : 'Mektubu'} teslim et (görev: ${ps.task.gn})`, 0, !enterOk, () => sendSettleAction(s.id, 'deliver'), 'btn primary sm');

  // Düşman kale ya da şehir: kapılar kapalı, yalnızca kuşatma
  if (seat && s.owner !== 0 && hostileToPlayer(s.owner, ms)) {
    $('settleType').textContent = (s.type === 'city' ? 'DÜŞMAN ŞEHRİ' : 'DÜŞMAN KALESİ') + ' · ' + kn + lt;
    const partner = s.fief && s.fief !== ms + 1;
    $('settleSub').textContent = partner ? `${names[s.fief - 1]} adlı arkadaşının tımarı. Krallıklarınız savaşta olsa da birbirinize dokunmazsınız.` : `Garnizon gücü ⚡${gp}. Kapılar sana kapalı. Kuşat ya da aç bırak!`;
    // 1.6: aç bırakma sürüyorsa
    if (worldState.parties[ms].stv === s.id + 1) {
      addAct(`⏳ Aç bırakılıyor: açlık %${Math.round((worldState.stvH || [0, 0])[ms] || 0)} (⏳ Bekle ile zaman akar)`, 0, true, () => { });
      addAct('⚔️ Hücum et', 0, false, () => openSiegeChoice(s, 0, 1), 'btn danger sm');
      addAct('🏳️ Kuşatmayı kaldır', 0, false, () => sendSettleAction(s.id, 'stv_end'));
      return;
    }
    // 1.45: yerleşkede tek kuşatma — kuran yönetir, ortak katılır
    const bd = s.bld;
    if (bd) {
      const T = BUILD_T[bd.m], ok = bd.t >= T, own = bd.o === ms, joined = (bd.j || []).includes(ms);
      const who = (bd.j || []).length ? ` · katılan: ${bd.j.map(x => names[x]).join(', ')}` : '';
      addAct(ok ? `✅ ${METH_NAME[bd.m]} hazır (${names[bd.o]})${who}` : `🔨 ${METH_NAME[bd.m]} yapılıyor: %${Math.round(bd.t / T * 100)} (${Math.ceil((T - bd.t) / DAY_SEC)} gün) · kuran: ${names[bd.o]}${who}`, 0, true, () => { });
      if (own) {
        if (ok) addAct('⚔️ Hücum et (katılanlar da savaşır)', 0, false, () => requestSiege(s, 0, bd.m), 'btn danger sm');
        addAct('🔁 Başka yöntem', 0, false, () => openSiegeChoice(s, 0, 1));
        addAct('🏳️ Vazgeç (kuşatma herkes için kalkar)', 0, false, () => sendSettleAction(s.id, 'bld_end'));
      } else if (joined) {
        addAct(`🤝 Kuşatmadasın: ${names[bd.o]} hücum edince birlikte savaşırsınız`, 0, true, () => { });
        addAct('🏳️ Kuşatmadan ayrıl', 0, false, () => sendSettleAction(s.id, 'bld_end'));
      } else if (!partner && playerCanSiege(ms, s.owner)) {
        const p = worldState.parties[ms], far = Math.hypot(p.x - s.x, p.z - s.z) > 20;
        addAct(far ? `⚔️ Kuşatmaya katıl (${names[bd.o]}) · surlara 20 birim yaklaş` : `⚔️ Kuşatmaya katıl (${names[bd.o]} yanında)`, 0, far, () => sendSettleAction(s.id, 'bld_join'), 'btn danger sm');
      }
      return;
    }
    const stvO = worldState.parties.find(o => o.stv === s.id + 1);
    if (stvO && !partner && playerCanSiege(ms, s.owner)) {
      addAct(`⏳ ${names[stvO.slot]} aç bırakıyor: açlık %${Math.round((worldState.stvH || [0, 0])[stvO.slot] || 0)}`, 0, true, () => { });
      addAct('⚔️ Kuşatmaya katıl (birlikte sarın)', 0, false, () => sendSettleAction(s.id, 'stv_join'), 'btn danger sm');
      return;
    }
    if (!partner && playerCanSiege(ms, s.owner)) addAct(`🔥 ${s.type === 'city' ? 'Şehri' : 'Kaleyi'} Kuşat`, 0, false, () => openSiegeChoice(s), 'btn danger sm');
    return;
  }

  if (spPage !== 'main') { // 1.51.0: ticaret, kervan ve işletme ayrı sayfalar
    const tn = s.type === 'city' ? 'ŞEHİR' : s.type === 'castle' ? 'KALE' : 'KÖY';
    $('settleType').textContent = `${tn} · ${kn}${lt} · ${{ trade: '⚖️ PAZAR', cv: '🐫 KERVANLAR', biz: '🏭 İŞLETMELER' }[spPage]}`; $('settleSub').textContent = '';
    if (spPage === 'trade') renderMarketPage(s, ms, ps, addAct);
    else if (spPage === 'cv') renderCvPage(s, ms, myCvs, addAct);
    else renderBizPage(s, ms, addAct);
    return;
  }
  // Havuzdaki 1. seviye gönüllüler (inf1, rng1, cav1)
  const pool = s.pool || [];
  const cntInf1 = pool.filter(x => x === 'inf1').length;
  const cntRng1 = pool.filter(x => x === 'rng1').length;
  const cntCav1 = pool.filter(x => x === 'cav1').length;

  // 0.8.2: yağmalanmış köyde ne asker ne erzak ne han var
  if (!seat && s.raid > 0) {
    $('settleType').textContent = `KÖY · ${vilSeat(s) ? vilSeat(s).name + ' · ' : ''}${kn}${lt}`;
    $('settleSub').textContent = s.id === 7 && stBurnt() ? 'Köyünden geriye kül ve duman kaldı. Sağ kalanlar Kayıbalık\'a ve çevre köylere kaçtı.' : 'Köy yağmalandı: ambarlar boş, han yanmış, gönüllü yok. Köy toparlanana kadar burada yapılacak bir şey kalmadı.';
    return;
  }
  const fiefTag = s.fief ? (s.fief === ms + 1 ? ' · 🌾 TIMARIN' : ` · 🌾 ${names[s.fief - 1]} tımarı`) : '';
  if (!seat) $('settleType').textContent = `KÖY · ${vilSeat(s) ? vilSeat(s).name + ' · ' : ''}${kn}` + fiefTag + lt;
  else if (s.owner === 0) $('settleType').textContent = (s.type === 'city' ? 'SANCAK ŞEHRİ (BİZİM)' : 'SANCAK KALESİ (BİZİM)') + lt;
  else $('settleType').textContent = `${s.type === 'city' ? 'ŞEHİR' : 'KALE'} · ${kn}` + (ps.sworn === s.owner ? ' (hükümdarın)' : canEnter(ms, s) || s.bs ? ' (tarafsız)' : ' (düşmanca)') + fiefTag + lt;
  const recBlock = recruitBlock(s);
  $('settleSub').textContent = s.raid > 0 ? 'Köy yağmalandı; bir süre gönüllü çıkmayacak.'
    : '';
  if (lordsIn.length) $('settleSub').textContent += 'İçeride: ' + lordsIn.map(l => `${l.n} (⚡${l.power})`).join(', ');
  if (inside) $('settleType').textContent = '🏠 KONAKLIYORSUN · ' + $('settleType').textContent;
  else if (s.owner !== 0 && !enterOk) $('settleSub').textContent += ` · 🚫 Kapılar kapalı: ${hostileToPlayer(s.owner, ms) ? `${kn} ile savaştasın` : kFavor(ms, s.owner) <= HOSTILE_FAVOR ? `${kn} ile ilişkin ${kFavor(ms, s.owner)} (düşmanca)` : `yerleşkeyle ilişkin ${srel} (düşmanca)`}.`;
  if (enterOk && recBlock) $('settleSub').textContent += ` · 🚫 ${recBlock}.`;
  { const en = evNoteAt(s); if (en.length) $('settleSub').textContent += ($('settleSub').textContent ? ' · ' : '') + en.join(' · '); } // 1.54.0

  const pr = b => priceOf(ms, b);
  // 1.28: gönüllü düğmeleri en altta hep durur; gönüllü kalmayınca soluklaşır
  const rb = $('settleRecruit');
  if (enterOk) {
    rb.classList.remove('hidden');
    rb.insertAdjacentHTML('beforeend', `<div class="sp-rh">Gönüllüler: ${cntInf1} Piyade, ${cntRng1} Okçu, ${cntCav1} Atlı</div>`); // 1.51.0
    addAct(`🛡️ Acemi Piyade [${cntInf1}] · ${pr(20)}🪙`, pr(20), cntInf1 <= 0 || !!recBlock, () => sendSettleAction(s.id, 'rec_inf1'), 'btn sm', rb);
    addAct(`🏹 Acemi Okçu [${cntRng1}] · ${pr(30)}🪙`, pr(30), cntRng1 <= 0 || !!recBlock, () => sendSettleAction(s.id, 'rec_rng1'), 'btn sm', rb);
    addAct(`🐎 Acemi Atlı [${cntCav1}] · ${pr(45)}🪙`, pr(45), cntCav1 <= 0 || !!recBlock, () => sendSettleAction(s.id, 'rec_cav1'), 'btn sm', rb);
  }

  // 1.86.0: köyde gez (muhtar, tüccar ve gönüllülerle yüz yüze)
  if (!seat && enterOk && !hostileToPlayer(s.owner, ms)) addAct('🚶 Köyü gez', 0, false, () => koyGoFrom(s), 'btn primary sm');
  // 1.5: köy muhtarından görev
  if (!seat && !hostileToPlayer(s.owner, ms)) {
    if (!ps.task && enterOk) addAct('📜 Muhtardan görev al', 0, false, () => sendSettleAction(s.id, 'vtask'));
    else if (ps.task && ps.task.gk === 'v' && ps.task.giver === s.id) addAct('✖️ Görevi bırak', 0, false, () => sendSettleAction(s.id, 'task_drop'));
  }
  // 1.0: krallık ilan et / isyan et / bey ata
  if (seat && s.owner === 0 && !worldState.realm && !ps.sworn) {
    const ok = clanRen() >= FOUND_RENOWN;
    addAct(ok ? `👑 Krallık ilan et (${FOUND_COST}🪙)` : `👑 Krallık için ${FOUND_RENOWN} ün gerekir (klan ünü ${clanRen()})`, FOUND_COST, !ok, () => {
      onay(`${dynName()} Krallığı ilan edilecek. Krallıklar sana savaş açabilir; sen de savaş ve barış ilan edebilirsin. Emin misin?`, () => sendSettleAction(s.id, 'found'), { t: '👑 Krallık ilanı', y: 'İlan et' });
    }, 'btn primary sm');
  }
  if (seat && s.fief === ms + 1 && ps.sworn) {
    addAct(`🚩 İsyan et${worldState.realm ? ' ve krallığına katıl' : ', krallık ilan et'}`, 0, false, () => {
      onay(`${kn} hükümdarına isyan edeceksin. Tımar kale ve şehirlerin ${worldState.realm ? 'krallığına' : 'yeni krallığına'} geçer, ${kn} sana savaş açar ve lordlarıyla ilişkin 40 düşer. Emin misin?`, () => sendSettleAction(s.id, 'rebel'), { t: '🚩 İsyan', y: 'İsyan et', d: 1 });
    }, 'btn danger sm');
  }
  if (seat && s.owner === 0 && worldState.realm) {
    const bey = beyOf(s); // 1.81.0: atama bedava; yoldaş bey görevden alınır, yerleşik lord ancak krallıktan atılır
    if (!bey) addAct('👑 Bey ata', 0, !!appointErr(ms, s), () => gwOpen({ m: 'bey', s }), 'btn primary sm');
    else {
      if (bey.npc !== undefined) addAct(`🔁 ${bey.n} beylikten alınsın`, 0, !!dismissErr(bey), () => { onay(dismissQ(bey), () => sendSettleAction(s.id, 'dism'), { y: 'Görevden al' }); });
      else addAct(`🔁 ${bey.n} krallıktan atılsın`, 0, !!expelErr(bey), () => { onay(expelQ(bey), () => sendSettleAction(s.id, 'expel'), { y: 'At', d: 1 }); }, 'btn danger sm');
    }
  }
  // 1.34: gezinti — 1.38.1: girilebilen her kale ve şehirde
  if (seat && canEnter(ms, s)) addAct(s.type === 'city' ? '🚶 Şehri gez' : '🚶 Kaleyi gez', 0, false, () => sendSettleAction(s.id, 'walk'), 'btn primary sm');
  // 0.9: kendi kalende (Sancak ya da tımar) garnizonu yönet
  if (seat && (s.owner === 0 || s.fief === ms + 1)) {
    addAct(canTakeGar(ms, s) ? `🛡️ Garnizonu yönet (⚡${gp})` : `🛡️ Garnizona asker bırak (⚡${gp})`, 0, !canGiveGar(ms, s), () => gwOpen({ m: 'gar', s }), 'btn primary sm'); // 1.81.0
  } else if (seat && enterOk && canGiveGar(ms, s)) addAct(`🛡️ Garnizona asker bırak (⚡${gp})`, 0, false, () => gwOpen({ m: 'gar', s }));
  // 0.9: görevler — bu krallığın lordlarından
  if (seat && s.owner !== 0) {
    if (ps.task) addAct('✖️ Görevi bırak (ilişki −5)', 0, false, () => sendSettleAction(s.id, 'task_drop'));
    else if (enterOk) addAct(`📜 Komutandan görev al (ilişkin ${kFavor(ms, s.owner)})`, 0, false, () => sendSettleAction(s.id, 'task'));
  }
  // 0.9: yemin — krallığın bir şehrinde hükümdara
  if (seat && s.owner !== 0) {
    if (ps.sworn === s.owner) {
      addAct(`💔 Yeminden dön (tımarların krala döner)`, 0, false, () => {
        onay(`${kn} yemininden dönersen bütün tımarların krala döner ve bu krallığın lordlarıyla ilişkin 30 düşer. Emin misin?`, () => sendSettleAction(s.id, 'renounce'), { t: '💔 Yeminden dön', y: 'Dön', d: 1 });
      });
    }
    // 1.51.0: yerleşkenin sahibiyle görüşme — kralın oturduğu yerde kral, öbürlerinde yerin lordu
    const kk = kingAt(s), so = seatLord(s);
    if (kk) addAct(`👑 Kral ile görüşme talep et (${KINGS[kk].n})`, 0, false, () => openTalk('K', kk), 'btn primary sm');
    else if (so && so.crown) { const ks = kingSeat(so.crown); addAct(`👑 Kral ile görüşme talep et (${so.n} burada değil${ks ? ` · sarayı ${ks.name}` : ''})`, 0, true, () => { }); }
    else if (so && so.L && lordsIn.includes(so.L)) { if (!inside && enterOk) addAct(`💬 ${so.L.n} ile görüşme talep et`, 0, false, () => openTalk('L', so.L.id)); } // içerideyse ya da kapılar kapalıysa düğmesi yukarıda
    else if (so && so.L) addAct(`💬 ${so.L.n} ile görüşme talep et (${so.L.dead ? 'ordusu dağıldı, toparlanıyor' : 'şu an burada değil'})`, 0, true, () => { });
  }
  // Tarafsız krallık kalesi: paralı askerlik sözleşmesi ya da savaş ilanı
  if (seat && s.owner !== 0 && !ps.sworn) {
    if (ps.merc === s.owner && enterOk) {
      addAct(`📜 Sözleşmeyi yenile (${gunTxt(ps.mercT)} kaldı)`, 0, ps.mercT > 300, () => sendSettleAction(s.id, 'merc'));
      addAct('✖️ Sözleşmeyi bitir', 0, false, () => sendSettleAction(s.id, 'merc_end'));
    } else if (ps.merc === s.owner) addAct('✖️ Sözleşmeyi bitir', 0, false, () => sendSettleAction(s.id, 'merc_end'));
    else if (!ps.merc && enterOk) {
      const ok = clanRen() >= MERC_RENOWN;
      addAct(ok ? `📜 ${kn} için paralı asker ol (${mercWage(worldState.parties[ms])}🪙 / gün)` : `📜 Paralı askerlik (${MERC_RENOWN} ün gerekir · klan ünü ${clanRen()})`, 0, !ok, () => sendSettleAction(s.id, 'merc'));
    }
    if (playerCanSiege(ms, s.owner)) addAct(`⚔️ Kuşat (${kn} ile savaş!)`, 0, false, () => {
      onay(`${kn} ile savaşa girilecek. Lordları sana ve Sancak'ın yerlerine saldıracak. Emin misin?`, () => openSiegeChoice(s), { t: '⚔️ Kuşatma', y: 'Kuşat', d: 1 });
    }, 'btn danger sm');
  }
  // 1.51.0: ticaret, kervan ve işletme düğmeleri yalnız kendi sayfasını açar
  const go = pg => () => { spPage = pg; lastRenderedSettleKey = ''; };
  // 1.75.0: Pazar yiyecek ve ticaret mallarını tek ekranda toplar; Han doğrudan han içine götürür (köyde gezinti yok, ziyafet kalır)
  if (mktOk) addAct('⚖️ Pazar', 0, false, go('trade'), 'btn primary sm');
  if (enterOk && seat) addAct('🍺 Han', 0, false, () => innGoFrom(s), 'btn primary sm');
  else if (enterOk) addAct(`🍗 Köy ziyafeti: moral +20 (${pr(40)}🪙)`, pr(40), false, () => sendSettleAction(s.id, 'feast'));
  if (tradeOk) addAct(`🐫 Kervanlar (${myCvs.length}/${PCARAVAN_MAX} kervan)`, 0, false, go('cv'), 'btn primary sm');
  if (bizOk) addAct(`🏭 İşletmeler (burada ${bizsAt(s.id).filter(b => b.own === ms).length}/${bizAllow(ms, s)} hakkın)`, 0, false, go('biz'), 'btn primary sm');
}
// 1.75.0: pazar sayfası: solda yiyecekler, sağda (şehirde) ticaret malları
function renderMarketPage(s, ms, ps, addAct) {
  const tp = $('spTrade'), city = s.type === 'city', f = foodsOf(ps); tp.classList.add('tp'); tp.classList.toggle('one', !city);
  const L = tpCol(tp, `🍞 Yiyecek · Yük: ${loadUsed(ms)}/${loadCap(ms)}`);
  for (const F of FOODS) {
    const row = document.createElement('div'), btns = document.createElement('span'), info = document.createElement('span'); row.className = 'mk-row';
    info.innerHTML = `${F.ic} <b>${F.n}</b> (${f[F.k]})`;
    for (const n of [5, 20]) { const c = foodPrice(ms, s, F, n); addAct(`+${n} (${c}🪙)`, c, foodRoom(ms) < n, () => sendSettleAction(s.id, `fb_${F.k}_${n}`), 'btn xs primary', btns); }
    addAct(`−5 (+${foodSell(s, F, 5)}🪙)`, 0, f[F.k] < 5, () => sendSettleAction(s.id, `fs_${F.k}_5`), 'btn xs', btns);
    row.append(info, btns); L.appendChild(row);
  }
  tpNote(L, `Erzak: <b>${ps.food || 0}</b> · günde ${foodNeed(worldState.parties[ms])} yenir. ${foodVarTxt(ps)}.${foodRoom(ms) < 5 ? '<br><b style="color:var(--tur)">📦 Yükün dolu:</b> yeni yiyecek almak için önce biraz sat.' : ''}`);
  if (city) { const R = document.createElement('div'); R.className = 'tp-col'; tp.appendChild(R); goodsSection(s, ms, ps, addAct, R); }
}
// Mal tablosu (pazar sayfasının sağ sütunu)
function goodsSection(s, ms, ps, addAct, box) {
  const used = goodsTotal(ps), cap = goodsCap(ms), g0 = plGoods(ps);
  const hd = document.createElement('div'); hd.className = 'tp-h';
  hd.textContent = `⚖️ Mal alım-satımı · Yük: ${used}/${cap}`;
  box.appendChild(hd);
  for (const tg of TRADE_GOODS) {
    const bp = goodBuyPrice(ms, s, tg.k), sp = goodSellPrice(ms, s, tg.k), hv = g0[tg.k] || 0;
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:4px;font-size:11px';
    const info = document.createElement('span');
    info.innerHTML = `${tg.ic} <b>${tg.n}</b> (${hv}) · Al ${bp}🪙 / Sat ${sp}🪙`;
    const btns = document.createElement('span');
    btns.style.cssText = 'display:flex;gap:3px';
    addAct('+1', bp, used >= cap, () => sendSettleAction(s.id, `tb_${tg.k}_1`), 'btn xs primary', btns);
    addAct('+10', bp, used >= cap, () => sendSettleAction(s.id, `tb_${tg.k}_10`), 'btn xs primary', btns);
    addAct('−1', 0, hv <= 0, () => sendSettleAction(s.id, `ts_${tg.k}_1`), 'btn xs', btns);
    addAct('−10', 0, hv <= 0, () => sendSettleAction(s.id, `ts_${tg.k}_10`), 'btn xs', btns);
    row.appendChild(info); row.appendChild(btns); box.appendChild(row);
  }
}
// 1.51.0: kervan sayfası — solda kervanların, sağda bu şehirden yeni kervan
const tpCol = (tp, title) => { const C = document.createElement('div'); C.className = 'tp-col'; const h = document.createElement('div'); h.className = 'tp-h'; h.textContent = title; C.appendChild(h); tp.appendChild(C); return C; };
const tpNote = (box, html) => { const e = document.createElement('div'); e.className = 'tp-note'; e.innerHTML = html; box.appendChild(e); };
function renderCvPage(s, ms, myCvs, addAct) {
  const tp = $('spTrade'); tp.classList.add('tp');
  const L = tpCol(tp, `🐫 Kervanların (${myCvs.length}/${PCARAVAN_MAX})`), R = tpCol(tp, '🐫 Yeni kervan');
  if (!myCvs.length) tpNote(L, 'Henüz kervanın yok. Kurduğun kervan çevredeki şehirler arasında kendi kendine alım satım yapar.');
  for (const cv of myCvs) {
    const home = SETTLEMENTS.find(x => x.id === cv.home), to = SETTLEMENTS.find(x => x.id === cv.toId);
    const st = cv.atk ? '⚠️ saldırı altında' : cv.wait ? '⏳ bekliyor' : `→ ${to ? to.name : '?'}`;
    addAct(`🐫 ${cv.name} (${st} · ${caravanCargoText(cv)} · sermaye ${cv.cap || 0}🪙 · merkez ${home ? home.name : '?'} · dağıt)`, 0, false, () => {
      const ret = PCARAVAN_REFUND + (cv.cap || 0) + (cv.cargo ? cv.cargo.cost || 0 : 0);
      onay(`${cv.name} dağıtılacak ve ${ret}🪙 iade edilecek. Emin misin?`, () => sendSettleAction(s.id, 'cv_dis_' + cv.id), { y: 'Dağıt' });
    }, 'btn sm', L);
  }
  const ok = cvAllowed({ owner: ms }, s), ring = cvRing(s);
  tpNote(R, `Kervan <b>${s.name}</b> merkezli olur ve en yakın ${PCARAVAN_RING} şehir arasında dolaşır: her durakta en kârlı yere mal götürür, kârın %80'i hazineye gelir. Krallığı savaşta olduğu ya da sana düşman olan şehirlere gitmez.<br>Gidebileceği şehirler (${ok.filter(c => c !== s).length}/${ring.length}): ${ring.map(c => ok.includes(c) ? c.name : `<s>${c.name}</s>`).join(', ')}`);
  const full = myCvs.length >= PCARAVAN_MAX;
  addAct(full ? `🐫 Kervan kur (en çok ${PCARAVAN_MAX} kervan)` : `🐫 Kervan kur (${PCARAVAN_COST}🪙 · ${PCARAVAN_CAP}🪙 sermaye)`, PCARAVAN_COST, full, () => sendSettleAction(s.id, 'cv_new'), 'btn primary sm', R);
}
// 1.51.0: işletme sayfası — solda buradaki işletmeler, sağda kurulabilecekler
function renderBizPage(s, ms, addAct) {
  const tp = $('spTrade'); tp.classList.add('tp');
  const here = bizsAt(s.id), al = bizAllow(ms, s), mine = here.filter(b => b.own === ms).length, daysLeft = BIZ_DAYS - ((worldState.day || 0) % BIZ_DAYS);
  const L = tpCol(tp, `🏭 ${s.name} işletmeleri (${here.length}/${BIZ_SITE_MAX})`), R = tpCol(tp, '🏭 İşletme kur');
  if (!here.length) tpNote(L, 'Burada henüz işletme yok.');
  for (const b of here) {
    const bt = BIZ_TYPES[b.ty]; if (!bt) continue;
    const lastStr = (b.last || 0) >= 0 ? `+${b.last || 0}🪙` : `${b.last}🪙`;
    if (b.own === ms) {
      const val = Math.round(bt.cost * 0.5);
      addAct(`${bt.ic} ${bt.n} — Sat (geçen dönem ${lastStr} · ${daysLeft} gün · +${val}🪙)`, 0, false, () => {
        onay(`${s.name} — ${bt.n} işletmesi ${val}🪙 karşılığında satılacak. Emin misin?`, () => sendSettleAction(s.id, 'biz_x_' + b.ty), { y: 'Sat' });
      }, 'btn sm', L);
    } else addAct(`${bt.ic} ${bt.n} (${names[b.own]} · geçen dönem ${lastStr})`, 0, true, () => { }, 'btn sm', L);
  }
  const own = s.owner === 0 || s.fief === ms + 1;
  tpNote(R, own ? `Kendi yerin: ${BIZ_SITE_MAX} işletme kurabilirsin. Senin burada: ${mine}.`
    : `İşletme hakkı ilişkiyle açılır: <b>+20</b> → 1, <b>+35</b> → 2, <b>+50</b> → 3. İlişkin ${s.rel || 0} · hakkın ${al} · burada ${mine} işletmen var.`);
  const err = bizBuildBlock(ms, s);
  if (err) { addAct(`🏭 İşletme kur (${err})`, 0, true, () => { }, 'btn sm', R); return; }
  let any = 0;
  for (const bt of Object.values(BIZ_TYPES)) {
    if (!bt.where.includes(s.type) || here.some(b => b.ty === bt.k)) continue;
    const est = estimateBizNet(s, bt.k); any = 1;
    addAct(`${bt.ic} ${bt.n} (${bt.cost}🪙 · tahmini ${(est >= 0 ? '+' : '') + est}🪙 / ${BIZ_DAYS} gün)`, bt.cost, false, () => sendSettleAction(s.id, 'biz_b_' + bt.k), 'btn primary sm', R);
  }
  if (!any) tpNote(R, 'Buraya uygun bütün işletme türleri zaten kurulu.');
}

function sendSettleAction(settleId, action) {
  if (mode === 'client') send({ t: 'settleAct', settleId, action });
  else handleSettlementAction(0, settleId, action);
}

// 1.87.0: gezmek ya da hana gitmek için konaklamak gerekmez; konaklamıyorsan gezinti bitince kapının önüne, eski yerine dönersin
function visitWalk(slot, party, s) {
  party.wlk = null;
  if (party.inS !== s.id + 1) {
    if (!nearEntrance(party, s)) return;
    const w = { x: party.x, z: party.z };
    handleSettlementAction(slot, s.id, 'enter'); if (party.inS !== s.id + 1) return;
    party.wlk = w;
  }
  beginWalk(s, slot);
}
function handleSettlementAction(slot, settleId, action) {
  const s = SETTLEMENTS.find(x => x.id === settleId);
  const party = worldState.parties[slot];
  if (!s || !party) return;

  const isLocal = (slot === 0 && mode !== 'client') || (slot === 1 && mode === 'client');
  const notify = msg => { if (isLocal) showToast(msg); };
  const ps = PL(slot);
  if (ps.captive > 0) return;
  // 0.9: görev teslimi ve bırakma
  // 1.4: gir, çık, kapı önünde savun
  if (action === 'enter') { if (canEnter(slot, s) && nearEntrance(party, s)) { party.inS = s.id + 1; party.fol = null; party.tx = party.x = s.x; party.tz = party.z = s.z; } else notify('🚫 Kapılar sana kapalı.'); lastRenderedSettleKey = ''; return; }
  if (action === 'exit') { exitSettlement(slot); lastRenderedSettleKey = ''; return; }
  if (action === 'defend') { beginDefense(slot, s); return; }
  if (action === 'spy') return spyAct(slot, s, action, notify); // 1.55.0
  if (action === 'inn') { // 1.75.0: yerleşke ekranından doğrudan hana
    if (s.type === 'village' || !canEnter(slot, s)) return notify('🚫 Kapılar sana kapalı.');
    return visitWalk(slot, party, s);
  }
  if (action === 'walk') {
    if (s.type === 'village') { if (canEnter(slot, s) && !hostileToPlayer(s.owner, slot) && !(s.raid > 0) && nearEntrance(party, s)) koyWalkReq(s, slot); } // 1.86.0: köy gezintisi
    else if (canEnter(slot, s)) visitWalk(slot, party, s);
    return;
  }
  // 1.45: kuran vazgeçerse kuşatma herkes için kalkar; katılan yalnız kendisi ayrılır
  if (action === 'bld_end') { if (inSiege(slot, s)) leaveSiege(slot, s); lastRenderedSettleKey = ''; return; }
  if (action === 'bld_join') { if (s.bld) joinSiege(slot, s); return; }
  if (action === 'stv_join') { if (!s.bld && worldState.parties.some(o => o.stv === s.id + 1) && playerCanSiege(slot, s.owner) && Math.hypot(party.x - s.x, party.z - s.z) <= 20) startStarve(slot, s); lastRenderedSettleKey = ''; return; }
  if (action === 'stv_end') {
    if (party.stv === s.id + 1) {
      const all = (s.stvO ?? slot) === slot;
      for (const p of worldState.parties) if (p.stv === s.id + 1 && (all || p === party)) p.stv = 0;
      if (!worldState.parties.some(p => p.stv === s.id + 1)) { s.hun = 0; wnews(`🏳️ ${s.name} kuşatması kalktı.`, 1); } else wnews(`🏳️ ${names[slot]}, ${s.name} kuşatmasından ayrıldı.`, 1);
    }
    lastRenderedSettleKey = ''; return;
  }
  if (action === 'deliver') {
    if (!canEnter(slot, s)) return notify('🚫 Kapılar sana kapalı.');
    const t = ps.task;
    if (!t || t.tgt !== s.id || (t.ty !== 'food' && t.ty !== 'msg')) return;
    if (t.ty === 'food') {
      if (ps.food < 20) return notify('🍖 20 erzak gerekir.');
      ps.food -= 20; s.raid = Math.min(s.raid || 0, 10);
    }
    completeTask(slot); lastRenderedSettleKey = '';
    return;
  }
  // 1.38.2: kapılar kapalıyken alışveriş, asker toplama ve görev yok
  if (['vtask', 'task', 'merc', 'feast', 'donate', 'rec_inf1', 'rec_rng1', 'rec_cav1'].includes(action) && !canEnter(slot, s) || /^f[bs]_/.test(action) && !canEnter(slot, s)) return notify('🚫 Kapılar sana kapalı.');
  // 1.5: köy muhtarından görev
  if (action === 'vtask') {
    if (s.type !== 'village' || hostileToPlayer(s.owner, slot)) return;
    const err = giveTask(slot, 'v', s.id, `${s.name} muhtarı`, s.owner, s); if (err) notify(err);
    lastRenderedSettleKey = '';
    return;
  }
  if (action === 'task_drop') {
    if (ps.task) { taskRel(slot, ps.task, -5); ps.task = null; notify('Görev bırakıldı.'); }
    lastRenderedSettleKey = '';
    return;
  }
  if (s.type !== 'village' && s.owner !== 0 && hostileToPlayer(s.owner, slot)) return;
  if (action === 'renounce') { if (ps.sworn === s.owner) renounceOath(slot); lastRenderedSettleKey = ''; return; }
  if (action === 'rebel') { if (s.type !== 'village' && s.fief === slot + 1 && ps.sworn) rebel(slot); lastRenderedSettleKey = ''; return; }
  if (action === 'found') {
    if (s.type === 'village' || s.owner !== 0 || worldState.realm || ps.sworn) return;
    if (clanRen() < FOUND_RENOWN) return notify(`${FOUND_RENOWN} ün gerekir.`);
    if (ps.gold < FOUND_COST) return notify('🪙 Yetersiz Dinar!');
    ps.gold -= FOUND_COST; foundRealm(slot, 'found'); lastRenderedSettleKey = '';
    return;
  }
  if (/^ap[ln]:/.test(action)) { const i = parseInt(action.slice(4)) | 0, e = action[2] === 'n' ? appointCmp(slot, s, i) : appointBey(slot, s, lordById(i)); if (e) notify('🚫 ' + e); return; } // 1.81.0
  if (action === 'dism' || action === 'expel') { const B = beyOf(s); if (!B || s.owner !== 0 || ps.sworn) return; const e = action === 'dism' ? dismissBey(B) : expelLord(slot, B); if (e) notify('🚫 ' + e); return; }
  if (s.raid > 0) return notify('🔥 Köy yağmalandı, burada bir şey yapılamaz.');
  if (s.bs && action !== 'merc_end') return notify('⚔️ Kuşatma sürerken kapılar kapalı.');
  if (action === 'swear') {
    if (!s.owner || kingAt(s) !== s.owner || ps.sworn) return;
    if (clanRen() < VASSAL_RENOWN || kFavor(slot, s.owner) < 0) return notify(`Yemin için ${VASSAL_RENOWN} ün ve eksi olmayan ilişki gerekir.`);
    swearOath(slot, s.owner, s); lastRenderedSettleKey = '';
    return;
  }
  if (action === 'task') {
    if (s.type === 'village' || !s.owner) return;
    const err = takeTask(slot, s); if (err) notify(err);
    lastRenderedSettleKey = '';
    return;
  }
  if (/^g[mua]:/.test(action)) return garAct(slot, s, action, notify); // 1.81.0: garnizon ekranı
  if (action === 'merc' && ps.sworn) return;

  if (action === 'merc') {
    if (s.type === 'village' || s.owner === 0) return;
    if (ps.merc && ps.merc !== s.owner) return;
    if (clanRen() < MERC_RENOWN) return notify(`Ünün yetmiyor (${MERC_RENOWN} gerekir).`);
    const renew = ps.merc === s.owner;
    ps.merc = s.owner; ps.mercT = MERC_TIME;
    worldState.kw[s.owner] = 0;
    wnews(renew ? `📜 ${names[slot]}, ${KINGDOMS[s.owner].n} ile sözleşmesini yeniledi.` : `📜 ${names[slot]} artık ${KINGDOMS[s.owner].n} için paralı asker!`, 1);
    lastRenderedSettleKey = '';
    return;
  }
  if (action === 'merc_end') {
    if (ps.merc) { wnews(`📜 ${names[slot]}, ${KINGDOMS[ps.merc].n} ile sözleşmesini bitirdi.`, 1); ps.merc = 0; ps.mercT = 0; }
    lastRenderedSettleKey = '';
    return;
  }

  if (/^f[bs]_/.test(action)) { const [m, k, n] = action.split('_'); tradeFood(slot, s, k, +n, m === 'fb', notify); return; } // 1.75.0
  if (action === 'feast') {
    const fc = priceOf(slot, 40);
    if (ps.gold < fc) return notify('🪙 Yetersiz Dinar!');
    ps.gold -= fc;
    ps.morale = Math.min(100, ps.morale + 20);
    ev(['k', `🍺 ${names[slot]} handa ziyafet verdi! Moral +20`]);
    return;
  }

  if (action.startsWith('cv_dis_')) {
    if (!disbandPlayerCaravan(slot, '', +action.slice(7))) return notify('Böyle bir kervanın yok.');
    return;
  }
  if (action === 'cv_new') { // 1.51.0: varış seçilmez, kervan kendi dolaşır
    if (s.type !== 'city' || !canEnter(slot, s) || s.bs) return notify('🚫 Burada kervan kurulamaz.');
    if (playerCaravans(slot).length >= PCARAVAN_MAX) return notify(`En çok ${PCARAVAN_MAX} kervan kurulabilir.`);
    if (ps.gold < PCARAVAN_COST) return notify(`🪙 Kervan kurmak için ${PCARAVAN_COST}🪙 gerekir.`);
    ps.gold -= PCARAVAN_COST;
    const cv = createPlayerCaravan(slot, s);
    if (!cv) { ps.gold += PCARAVAN_COST; return notify('Kervan kurulamadı.'); }
    const to = SETTLEMENTS.find(c => c.id === cv.toId);
    wnews(`🐫 ${cv.name} kuruldu (${s.name} merkezli): ${cv.wait ? 'gidecek şehir bekliyor' : `ilk durak ${to ? to.name : '?'}`} · ${caravanCargoText(cv)} · sermaye ${cv.cap}🪙.`, 1);
    lastRenderedSettleKey = '';
    return;
  }
  if (action.startsWith('biz_x_')) {
    const b = bizsAt(s.id).find(x => x.own === slot && x.ty === action.slice(6));
    if (!b || b.own !== slot) return notify('Burada sana ait bir işletme yok.');
    const bt = BIZ_TYPES[b.ty], val = Math.round(bt.cost * 0.5);
    ps.gold += val;
    worldState.biz = bizList().filter(x => x !== b);
    wnews(`🏭 ${names[slot]}, ${s.name} — ${bt.n} işletmesini ${val}🪙 karşılığında sattı.`, 1);
    lastRenderedSettleKey = '';
    return;
  }
  if (action.startsWith('biz_b_')) {
    const ty = action.slice(6), bt = BIZ_TYPES[ty];
    if (!bt || !bt.where.includes(s.type)) return notify('Bu işletme burada kurulamaz.');
    const err = bizBuildBlock(slot, s);
    if (err) return notify(`🚫 ${err}.`);
    if (bizsAt(s.id).some(b => b.ty === ty)) return notify(`Burada zaten bir ${bt.n} var.`);
    if (ps.gold < bt.cost) return notify(`🪙 ${bt.n} için ${bt.cost}🪙 gerekir.`);
    ps.gold -= bt.cost;
    bizList().push({ sid: s.id, ty, own: slot, last: 0, loss: 0 });
    wnews(`🏭 ${names[slot]}, ${s.name} yerleşkesinde ${bt.n} kurdu (−${bt.cost}🪙).`, 1);
    lastRenderedSettleKey = '';
    return;
  }
  if (action.startsWith('tb_') || action.startsWith('ts_')) {
    const [, gk, q] = action.split('_');
    tradeGood(slot, s, gk, +q || 1, action.startsWith('tb_'), notify);
    return;
  }

  // Yalnızca 1. Seviye Asker Alımı
  const rblock = recruitBlock(s);
  if (rblock) return notify(`🚫 ${rblock}.`);
  const unitKey = action.replace('rec_', ''); // 'inf1' | 'rng1' | 'cav1'
  const idxInPool = (s.pool || []).indexOf(unitKey);
  if (idxInPool === -1 || s.stock <= 0) return notify('⏳ Bu 1. seviye asker tükendi, yenilenmesini bekle!');
  const cap = partyCap(slot);
  if (partyCount(party) >= cap) return notify(`⚠️ Birlik kapasitesi dolu (${cap}/${cap})!`);

  const prices = { inf1: 20, rng1: 30, cav1: 45 };
  const cost = priceOf(slot, prices[unitKey] || 20);
  if (ps.gold < cost) return notify('🪙 Yetersiz Dinar!');

  ps.gold -= cost;
  s.pool.splice(idxInPool, 1);
  s.stock = s.pool.length;
  if (s.regenCd <= 0) s.regenCd = s.regenTime;
  party.roster[unitKey] = (party.roster[unitKey] || 0) + 1;

  ev(['k', `⚔️ ${names[slot]} birliğine ${TROOP_TYPES[unitKey].name} kattı!`]);
  lastRenderedSettleKey = '';
}

// ---------- BİRLİK YÖNETİMİ & BİRLİK AĞACI MODALI ----------
function renderPartyModal() {
  const slot = mode === 'client' ? 1 : 0;
  const p = worldState.parties[slot];
  const total = partyCount(p);
  const ps = PL(slot);
  const pow = calcRosterPower(p.roster, ps.morale);
  $('partySummary').textContent = `Birlik: ${total} / ${partyCap(slot)} Asker · ⚡ Güç Puanı: ${pow} · 🪙 ${ps.gold} Dinar`;
  renderCommander(slot);
  renderEquip(slot);

  // 1. Sekme: Mevcut Birlik ve Terfi Listesi
  const list = $('troopList');
  list.innerHTML = '';

  for (const k of ALL_TROOP_KEYS) {
    const count = p.roster[k] || 0;
    if (count <= 0) continue;
    const t = TROOP_TYPES[k];
    const div = document.createElement('div');
    div.className = 'troop-row';
    const txp = Math.round((p.txp || {})[k] || 0);
    div.innerHTML = `<div><b>${t.name}</b> <span class="g">x${count}</span><div style="opacity:.78;font-size:11px">Can: ${t.hp} · Hasar: ${t.dmg} · Zırh: ${t.armor} · Güç: +${t.power}</div><div style="font-size:11px;color:var(--purple)">Asker deneyimi: ${txp} XP</div></div>`;

    const btnBox = document.createElement('div');
    btnBox.style.display = 'flex'; btnBox.style.gap = '6px';

    // 1.1: Yaya Er iki dala ayrılır (kılıç-kalkan ya da mızrak)
    for (const [nk, pre] of [[t.next, 'upg_'], [t.alt, 'upga_']]) {
      if (!nk) continue;
      const nextT = TROOP_TYPES[nk];
      const uBtn = document.createElement('button');
      uBtn.className = 'btn xs primary';
      const ug = priceOf(slot, t.upgGold);
      uBtn.textContent = `⬆️ ${nextT.wpn === 'spear' ? '🔱' : ''}Terfi: ${nextT.name.replace(/^\d\. Sv\. /, '')} (${ug}🪙 + ${t.upgXp} asker XP)`;
      uBtn.disabled = ps.gold < ug || txp < t.upgXp;
      uBtn.onclick = () => {
        if (mode === 'client') send({ t: 'partyAct', act: pre + k });
        else handlePartyManage(0, pre + k);
        setTimeout(renderPartyModal, 80);
      };
      btnBox.appendChild(uBtn);
    }

    const dBtn = document.createElement('button');
    dBtn.className = 'btn xs';
    dBtn.textContent = 'Terhis Et';
    dBtn.disabled = total <= 2;
    dBtn.onclick = () => {
      if (mode === 'client') send({ t: 'partyAct', act: 'dis_' + k });
      else handlePartyManage(0, 'dis_' + k);
      setTimeout(renderPartyModal, 80);
    };
    btnBox.appendChild(dBtn);
    div.appendChild(btnBox);
    list.appendChild(div);
  }

  // 2. Sekme: Görsel Birlik Ağacı (Piyade 5 Sv, Okçu 3 Sv, Atlı 5 Sv)
  const treeGrid = $('treeGrid');
  treeGrid.innerHTML = '';
  const branches = [
    { title: '🛡️ PİYADE AĞACI (5 Seviye)', keys: ['inf1', 'inf2', 'inf3', 'inf4', 'inf5'] },
    { title: '🔱 MIZRAK DALI (Yaya Er\'den)', keys: ['spr3', 'spr4', 'spr5'], note: 'Damla kalkan, uzun menzil. Atlıya karşı ×1.6 vurur, hücum eden atı durdurur.' },
    { title: '🏹 OKÇU AĞACI (3 Seviye)', keys: ['rng1', 'rng2', 'rng3'] },
    { title: '🎯 AĞIR ARBALET DALI (Kıdemli Okçu\'dan)', keys: ['hxb'], note: 'Kurması uzun, oku çok hızlı. Ağır zırhı ve kalkanı deler.' },
    { title: '🐎 ATLI AĞACI (5 Seviye)', keys: ['cav1', 'cav2', 'cav3', 'cav4', 'cav5'] }
  ];

  for (const br of branches) {
    const col = document.createElement('div');
    col.className = 'tree-col';
    col.innerHTML = `<h3>${br.title}</h3>` + (br.note ? `<div style="font-size:10px;opacity:.75;margin:-4px 0 6px;text-align:center">${br.note}</div>` : '');
    for (const k of br.keys) {
      const t = TROOP_TYPES[k];
      const cnt = p.roster[k] || 0;
      const node = document.createElement('div');
      node.className = 'tree-node' + (cnt > 0 ? ' owned' : '');
      const costStr = t.next ? `Sonraki: ${priceOf(slot, t.upgGold)}🪙 + ${t.upgXp} asker XP` : '⭐ Maksimum Seviye';
      node.innerHTML = `
        <div style="display:flex;justify-content:space-between"><b>${t.name}</b><span class="gr">${cnt > 0 ? 'Mevcut: ' + cnt : ''}</span></div>
        <div style="opacity:.75;font-size:10px;margin-top:2px">Can ${t.hp} · Hasar ${t.dmg} · Zırh ${t.armor} · ⚡${t.power}</div>
        <div style="color:var(--gold);font-size:10px;margin-top:2px">${costStr}</div>
      `;
      col.appendChild(node);
    }
    treeGrid.appendChild(col);
  }
}

function handlePartyManage(slot, act) {
  const p = worldState.parties[slot];
  if (!p) return;
  const ps = PL(slot);
  p.txp = p.txp || {};
  if (act === 'killall') return testKillAll(slot); // test modu: savaşı hızlı geçmek için
  if (act === 'test') { if (!DEV) return; // 1.63.0: yalnız geliştirici
 ps.test = ps.test ? 0 : 1; ev(['k', `🧪 ${names[slot]}: test modu ${ps.test ? 'açık (sınırsız para, ölümsüz komutan)' : 'kapalı'}`]); return; }
  if (act.startsWith('ad_')) { // 1.87.0: komutanın adı
    const [fn, ln] = act.slice(3).split('|').map(x => cleanName(x, 12)); if (!fn) return;
    ps.ch = { ...ps.ch, fn, ln: ln || '' }; names[slot] = fullName(ps.ch); return;
  }
  if (act.startsWith('cg_')) return cmpGear(slot, act.slice(3)); // 1.82.0: yoldaş teçhizatı
  if (act.startsWith('cu_')) return cuAct(slot, act.slice(3)); // 1.83.0: yoldaş birliği
  if (act.startsWith('cf_')) { if (gameState === 'world' || siegeState.walk) cmpAct(slot, 'fire', act.slice(3), t => ev(['k', t])); return; }
  if (act.startsWith('law_')) { const [, k, v] = act.split('_'); return setLaw(slot, k, +v); } // 1.55.0
  if (act.startsWith('wsel_')) { const k = act.slice(5); if (WSEL[k] && (k === 'w1' || (ps.own || {})[k])) ps.wsel = k; return; }
  if (act.startsWith('tr_')) {
    const k = act.slice(3);
    if (ps.pts > 0 && ps.tr[k] !== undefined && ps.tr[k] < TRAIT_MAX) { ps.tr[k]++; ps.pts--; p.cap = partyCap(slot); }
  } else if (act.startsWith('upg_')) {
    const k = act.slice(4);
    const t = TROOP_TYPES[k];
    const cost = t ? priceOf(slot, t.upgGold) : 0;
    if (t && t.next && (p.roster[k] || 0) > 0 && ps.gold >= cost && (p.txp[k] || 0) >= t.upgXp) {
      ps.gold -= cost;
      p.txp[k] -= t.upgXp;
      p.roster[k]--;
      p.roster[t.next] = (p.roster[t.next] || 0) + 1;
      if (!p.roster[k]) delete p.txp[k];
    }
  } else if (act.startsWith('upga_')) {
    // 1.1: ikinci dal terfisi (Yaya Er → Mızrakçı)
    const k = act.slice(5);
    const t = TROOP_TYPES[k];
    const cost = t ? priceOf(slot, t.upgGold) : 0;
    if (t && t.alt && (p.roster[k] || 0) > 0 && ps.gold >= cost && (p.txp[k] || 0) >= t.upgXp) {
      ps.gold -= cost;
      p.txp[k] -= t.upgXp;
      p.roster[k]--;
      p.roster[t.alt] = (p.roster[t.alt] || 0) + 1;
      if (!p.roster[k]) delete p.txp[k];
    }
  } else if (act.startsWith('eq_')) {
    ps.inv = ps.inv || []; ps.eq = ps.eq || { w: '', k: '', a: '', h: '', b: '' };
    const i = +act.slice(3), id = ps.inv[i], it = ITEMS[id];
    if (it) { const old = ps.eq[it.s]; ps.eq[it.s] = id; ps.inv.splice(i, 1); if (old) ps.inv.push(old); }
  } else if (act.startsWith('sell_')) {
    ps.inv = ps.inv || [];
    const i = +act.slice(5), it = ITEMS[ps.inv[i]];
    if (it) { ps.gold += Math.round(it.p / 2); ps.inv.splice(i, 1); }
  } else if (act.startsWith('uneq_')) {
    ps.inv = ps.inv || []; ps.eq = ps.eq || {};
    const s = act.slice(5);
    if (ps.eq[s] && invRoom(slot)) { ps.inv.push(ps.eq[s]); ps.eq[s] = ''; }
  } else if (act.startsWith('dis_') && partyCount(p) > 2) {
    const k = act.slice(4);
    if ((p.roster[k] || 0) > 0) {
      // Terhis edilen asker kendi payına düşen deneyimi de götürür
      p.txp[k] = Math.round((p.txp[k] || 0) * (p.roster[k] - 1) / p.roster[k]);
      p.roster[k]--;
    }
  }
}

function renderCommander(slot) {
  const ps = PL(slot);
  const box = $('cmdView');
  const need = xpNeed(ps.lvl);
  let h = `<div class="troop-row" style="display:block"><b>${names[slot]}</b> <button class="btn xs" id="cmdAd">✏️ Adını değiştir</button> · Seviye ${ps.lvl} · Ün ${ps.renown}
    <div style="height:8px;background:var(--cukur);border:1px solid var(--line);border-radius:3px;margin:6px 0;overflow:hidden"><div style="height:100%;width:${Math.round(ps.xp / need * 100)}%;background:var(--purple)"></div></div>
    <div style="font-size:11px;opacity:.8">XP ${ps.xp} / ${need} · Dağıtılacak puan: <b class="g">${ps.pts}</b> · Kaçma şansı %${Math.round(escapeChance(slot) * 100)}</div>
    <div style="font-size:11px;opacity:.8;margin-top:3px">⚔️ Komutanlık: sağlık %${Math.round(hpfOf(slot) * 100)}, savaşta can ${170 + (ps.lvl - 1) * 10}, hasar +%${(ps.lvl - 1) * 3}; yanındaki (14 m) askerlerin hasarı +%${Math.round(cmdAuraPct(slot) * 100)}</div></div>`;
  for (const t of TRAITS) {
    const v = ps.tr[t.k];
    h += `<div class="troop-row"><div><b>${t.name}</b> <span class="g">${v}/${TRAIT_MAX}</span><div style="opacity:.78;font-size:11px">${t.desc} (puan başına)</div></div><button class="btn xs primary" data-tr="${t.k}" ${ps.pts > 0 && v < TRAIT_MAX ? '' : 'disabled'}>+1</button></div>`;
  }
  h += stPathHtml(slot); // 1.68.0
  // 1.10: silah yetenekleri ve yakın dövüş silahı seçimi
  const ws = wsOf(slot), sel = wselOf(slot), own = k => k === 'w1' || !!(ps.own || {})[k];
  h += `<div class="troop-row" style="display:block"><b>⚔️ Silah yetenekleri</b><div style="font-size:11px;opacity:.78">Kullandıkça artar (en çok 100). Her puan saldırı hızını %0,4 (okçulukta %0,6), hasarı %0,2 artırır. Karşılaştırma: acemi düşman %86, kıdemli %94, muhafız %102.</div>`;
  for (const w of WSK) {
    const v = Math.floor(ws[w.k] || 0);
    h += `<div style="margin-top:7px;font-size:12px">${w.ic} <b>${w.n}</b> <span class="g">${v}</span> <span style="opacity:.7">· saldırı hızı %${Math.round(wsSpd(w.k, v) * 100)}</span>
      <div style="height:5px;background:rgba(0,0,0,.5);border-radius:3px;margin-top:3px;overflow:hidden"><div style="height:100%;width:${v}%;background:#d8b25a"></div></div>
      <div style="opacity:.7;font-size:10.5px">${w.d}</div></div>`;
  }
  h += `<div style="margin-top:9px;font-size:12px"><b>Yakın dövüş silahın</b> <span style="opacity:.7">(sonraki savaşta geçerli)</span></div><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:5px">`
    + Object.entries(WSEL).map(([k, n]) => `<button class="btn xs ${k === sel ? 'primary' : ''}" data-wsel="${k}" ${own(k) ? '' : 'disabled'}>${n}${own(k) ? '' : ' 🔒'}</button>`).join('') + `</div>${own('w2') && own('sp') ? '' : '<div style="font-size:11px;opacity:.75;margin-top:4px">Kilitli silah türlerini demirciden satın alırsın.</div>'}</div>`;
  box.innerHTML = h;
  $('cmdAd').onclick = () => { // 1.87.0
    const ch = ps.ch || {}, r = document.createElement('div'); r.className = 'ad-row';
    r.innerHTML = '<input id="adF" maxlength="12" placeholder="Ad"><input id="adL" maxlength="12" placeholder="Soyad"><button class="btn xs primary" id="adOk">Kaydet</button>';
    $('cmdAd').replaceWith(r); $('adF').value = ch.fn === 'Komutan' ? '' : ch.fn || ''; $('adL').value = ch.ln || ''; $('adF').focus();
    $('adOk').onclick = () => {
      const fn = cleanName($('adF').value, 12), ln = cleanName($('adL').value, 12); if (!fn) return showToast('Önce adını yaz.');
      try { localStorage.setItem('sancak-char', JSON.stringify({ ...JSON.parse(localStorage.getItem('sancak-char') || '{}'), fn, ln })); } catch (e) { }
      const act = 'ad_' + fn + '|' + ln; if (mode === 'client') send({ t: 'partyAct', act }); else { handlePartyManage(0, act); saveCampaign(); }
      setTimeout(renderPartyModal, mode === 'client' ? 700 : 60);
    };
  };
  box.querySelectorAll('[data-wsel]').forEach(b => b.onclick = () => {
    const act = 'wsel_' + b.dataset.wsel;
    if (mode === 'client') send({ t: 'partyAct', act }); else handlePartyManage(0, act);
    setTimeout(renderPartyModal, mode === 'client' ? 400 : 60);
  });
  box.querySelectorAll('[data-tr]').forEach(b => b.onclick = () => {
    const act = 'tr_' + b.dataset.tr;
    if (mode === 'client') send({ t: 'partyAct', act });
    else handlePartyManage(0, act);
    setTimeout(renderPartyModal, 120);
  });
}

function renderEquip(slot) {
  const ps = PL(slot), eq = ps.eq || {}, inv = ps.inv || [];
  const box = $('eqView');
  let h = '<div class="troop-row" style="display:block"><b>Kuşanılanlar</b>';
  for (const s of EQ_SLOTS) {
    const it = ITEMS[eq[s]];
    h += `<div style="font-size:12px;margin-top:4px">${SLOT_NAMES[s]}: ` + (it
      ? `<b class="g">${it.n}</b> <span style="opacity:.75">(${itemDesc(it)})</span> <button class="btn xs" data-uneq="${s}">Çıkar</button>`
      : EQ_BASE[s] ? `<b>${EQ_BASE[s]}</b>` : '<span style="opacity:.6">yok</span>') + '</div>';
  }
  h += `</div>` + (cmpAll(slot).length ? `<button class="btn sm info" onclick="cgOpen()" style="margin:6px 0">👥 Yoldaşlarının teçhizatı (${cmpAll(slot).map(c => npcDef(c.i).n.split(' ')[0]).join(', ')})</button>` : '') + loadHtml(slot) + `<div style="font-size:11px;opacity:.75;margin:4px 2px"><b>🎁 Ganimet ve eşya (${inv.length})</b> · Yük doluyken düşen ganimet yarı fiyatına satılır.</div>`;
  if (!inv.length) h += '<div class="troop-row" style="opacity:.75">Çanta boş. Savaşlardan ganimet olarak silah, kalkan, zırh, at ve yay düşer; demirci de satar.</div>';
  inv.forEach((id, i) => {
    const it = ITEMS[id]; if (!it) return;
    h += `<div class="troop-row"><div><b>${it.n}</b> <span style="opacity:.75">${SLOT_NAMES[it.s]}</span><div style="opacity:.78;font-size:11px">${itemDesc(it)}</div></div><div style="display:flex;gap:6px"><button class="btn xs primary" data-eq="${i}">Kuşan</button><button class="btn xs" data-sell="${i}">Sat (${Math.round(it.p / 2)}🪙)</button></div></div>`;
  });
  box.innerHTML = h;
  const act = a => { if (mode === 'client') send({ t: 'partyAct', act: a }); else handlePartyManage(0, a); setTimeout(renderPartyModal, 120); };
  box.querySelectorAll('[data-eq]').forEach(b => b.onclick = () => act('eq_' + b.dataset.eq));
  box.querySelectorAll('[data-sell]').forEach(b => b.onclick = () => act('sell_' + b.dataset.sell));
  box.querySelectorAll('[data-uneq]').forEach(b => b.onclick = () => act('uneq_' + b.dataset.uneq));
}

function showPartyTab(which) {
  for (const [tab, view] of [['tabRoster', 'rosterView'], ['tabTree', 'treeView'], ['tabCmd', 'cmdView'], ['tabEq', 'eqView']]) {
    $(tab).classList.toggle('active', tab === which);
    $(view).classList.toggle('hidden', tab !== which);
  }
}
$('tabRoster').onclick = () => showPartyTab('tabRoster');
$('tabTree').onclick = () => showPartyTab('tabTree');
$('tabCmd').onclick = () => showPartyTab('tabCmd');
$('tabEq').onclick = () => showPartyTab('tabEq');

