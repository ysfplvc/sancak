// ---------- 0.8.1: KARAR PENCERESİ, MENÜ VE KRALLIKLAR EKRANI ----------
let encIk = 0; // 1.95.0: müzakerede söz seçiliyor
let encKey = '', encResult = null, kingT = 0;
function chooseEnc(c) {
  if (mode === 'client') send({ t: 'enc', c });
  else resolveEncounter(c);
  if (c.startsWith('bt_')) return; // 1.77.0: konuşma sürüyor, pencere açık kalır
  encKey = ''; encIk = 0;
  $('encModal').classList.add('hidden');
}
function renderEncounter() {
  const modal = $('encModal');
  capPrompt(); // 1.53.0: bekleyen esir kararı
  yhPrompt(); evPrompt(); // 1.54.0: bekleyen olay sorusu
  spyPrompt(); // 1.89.0: yeni casus raporu
  if (encResult && gameState === 'world') {
    if (encKey === 'res') return;
    encKey = 'res';
    $('encPic').classList.add('hidden');
    $('encTitle').textContent = 'SONUÇ';
    $('encText').textContent = encResult;
    $('encBtns').innerHTML = '';
    const b = document.createElement('button'); b.className = 'btn primary'; b.textContent = 'Tamam';
    b.onclick = () => { encResult = null; encKey = ''; modal.classList.add('hidden'); }; b.dataset.geri = 1; xGoster('encModal', 1);
    $('encBtns').appendChild(b);
    modal.classList.remove('hidden');
    return;
  }
  const pd = worldState.pending;
  if (!pd || gameState !== 'world') { if (encKey) { encKey = ''; modal.classList.add('hidden'); } encIk = 0; return; }
  const ms = mySlot();
  const key = [pd.kind, pd.id, pd.dec, ms, pd.chance, pd.leave, pd.neg, pd.bribe, pd.say, pd.ph, pd.q, pd.C, PL(ms).gold, encIk].join('_');
  if (key === encKey) return;
  encKey = key;
  const slots = encSlots(pd);
  $('encTitle').textContent = pd.att ? '⚔️ SALDIRI FIRSATI' : '⚠️ SALDIRIYA UĞRADIN';
  { // 1.52.0: karşıdakinin portresi — lord kendi zırhıyla, kervanbaşı, haydut başı
    const L = pd.kind === 'lord' && worldState.lords.find(l => l.id === pd.id), cv = pd.kind === 'caravan';
    $('encPic').classList.remove('hidden');
    $('encFace').textContent = L ? '🛡️' : cv ? '🐫' : '💀'; $('encWho').textContent = pd.name;
    $('encRole').textContent = L ? L.k < 0 ? 'Bağımsız lord' : `Lord · ${KINGDOMS[L.k].n}` : cv ? 'Kervanbaşı' : pd.kind === 'hideout' ? 'Sığınak reisi' : pd.hunt ? 'Avcı başı' : pd.ka ? 'Kara Sancak reisi' : 'Haydut başı';
    modal.classList.remove('hidden');
    talkPortrait('encPic', L ? lordSpec(L) : cv ? { k: 'cvx', t: 'civ', seed: 7 } : pd.ka ? { k: 'ksb', t: 'inf4', team: 1, seed: 17, dk: 1 } : { k: 'b' + (pd.id % 6), t: pd.ePow > 400 ? 'inf3' : 'inf2', team: 1, seed: pd.id * 3 + 1 });
  }
  const bv = pd.kind === 'field' && pd.ph ? banditView(pd, PL(ms).gold) : null; // 1.77.0: haydutla konuşma
  let txt = bv ? bv[0] : `“${pd.kind === 'lord' ? (pd.att ? 'Pusu mu bu?! Mızrakları kaldırın!' : 'Sonunda yakaladık seni!') : pd.kind === 'caravan' ? 'Muhafızlar, kervanı koruyun!' : 'Kim var orada?!'}”\n${pd.eCount} asker · ⚡${pd.ePow}  —  sizin gücünüz ⚡${pd.myPow}` + (pd.att ? '' : '\nSeni kovalıyorlar ve yetiştiler.');
  { // 1.60.0: karşılaşma sohbeti
    const L = pd.kind === 'lord' && worldState.lords.find(l => l.id === pd.id);
    if (L) txt += `\n\n🛡️ ${L.n}${knLvl(ms, L.id) >= 3 ? ` (${perTag(L)})` : ''}: ${encIk ? ikText(ms, L.id, 'neg', 0.15 + 0.45 * (encRatio(pd) - 0.8) + lrel(ms, L.id) / 100 + 0.2) : `“${knLvl(ms, L.id) < 2 ? 'Yolumu kesen sen misin? Söyle, ne istiyorsun?' : perOf(L) === 'onurlu' ? 'Sancağını tanıyorum. Konuşacak mıyız, yoksa kılıçlar mı konuşacak?' : perOf(L) === 'acgozlu' ? 'Savaşın bedeli ağırdır. Belki başka bir yolu vardır…' : 'Karşımda durmaya cesaretin var demek.'}”`}`;
    if (pd.say && !bv) txt += '\n\n' + pd.say;
  }
  const dcv = (worldState.caravans || []).find(c => c.owner === ms && c.atk && (c.atk === 1 || (c.atk.kind === pd.kind && c.atk.id === pd.id)));
  if (dcv) txt += `\n🐫 ${dcv.name} saldırı altında! Vazgeçer ya da kaçarsan kervan soyulur.`; // 1.41
  const box = $('encBtns'); box.innerHTML = ''; xGoster('encModal', 0); // X yalnız vazgeçilebilen karşılaşmada
  if (pd.dec !== ms) {
    txt += `\n\n⏳ ${names[pd.dec]} karar veriyor…`;
  } else {
    const add = (label, c, cls = 'btn', dis = false) => {
      const b = document.createElement('button'); b.className = cls; b.textContent = label; b.disabled = dis;
      b.onclick = () => chooseEnc(c); if (c === 'retreat') { b.dataset.geri = 1; xGoster('encModal', 1); } box.appendChild(b);
    };
    if (encIk && pd.kind === 'lord' && !pd.neg) { // 1.95.0: üç ikna yolu
      for (const w in WAYS) add(WAYS[w].join(' '), 'neg:' + w, 'btn info');
      add('↩️ Geri', 'geri'); box.lastChild.onclick = () => { encIk = 0; encKey = ''; renderEncounter(); };
      $('encText').textContent = txt; return;
    }
    const canBattle = slots.includes(0), talk = bv && pd.ph !== 'fight'; // haraç işi bağlanmadan savaş seçenekleri açılmaz
    if (talk) for (const [l, c, cls, dis] of bv[1]) add(l, c, cls, dis);
    if (canBattle && !talk) add(pd.att ? '⚔️ Saldır' : '⚔️ Savaş', 'battle', 'btn primary');
    if (!talk) add('🎲 Askerlerini gönder (otomatik savaş)', 'auto', canBattle ? 'btn' : 'btn primary');
    { // 1.60.0: haraç ve müzakere
      const g = PL(ms).gold;
      if (pd.kind === 'lord') {
        add(pd.neg ? '🗣️ Müzakere reddedildi' : '🗣️ “Bugün kan dökmek zorunda değiliz.”', 'neg', 'btn info', !!pd.neg); if (!pd.neg) box.lastChild.onclick = () => { encIk = 1; encKey = ''; renderEncounter(); };
        const C = lordBribe(pd); add(pd.bribe ? '💰 Altın reddedildi' : '💰 Altın teklif et', 'bribe', 'btn', !!pd.bribe);
        if (!pd.bribe) box.lastChild.onclick = () => g < C ? onay(`${pd.name}: “${C} dinardan aşağısına kılıcımı indirmem.” Kesende o kadar yok.`, () => { }, { t: '💰 Teklif', y: 'Tamam', tek: 1 }) : onay(`${pd.name}: “${C} dinar ver, belki birbirimizi hiç görmemiş oluruz.”`, () => chooseEnc('bribe'), { t: '💰 Teklif', y: 'Teklif et' });
      }
    }
    if (pd.att) { if (!talk || pd.ph === 'open') add('↩️ Vazgeç', 'retreat'); }
    else if (!talk) {
      add(`🏃 Kaç (şans %${pd.chance})`, 'flee');
      add(pd.leave ? `🩸 Geride asker bırak (−${pd.leave} asker, kesin kaçış)` : '🩸 Geride bırakacak asker yok', 'leave', 'btn', !pd.leave);
    }
    if (!canBattle) txt += '\n\n(Ev sahibinden uzaktasın: bu savaşa ancak askerlerini göndererek girebilirsin.)';
  }
  $('encText').textContent = txt;
  modal.classList.remove('hidden');
}

$('btnGameMenu').onclick = () => {
  const battle = inBattle() && gameState === 'battle';
  $('gmSub').textContent = (mode === 'solo' ? 'Sefer bu cihaza kaydedilir.'
    : (mode === 'host' ? 'Sefer buluta kaydedilir. Arkadaşın da ana menüye döner.' : 'Seferi ev sahibi kaydeder. Sen ayrılınca oyun durur ve sefer kaydedilir.'))
    + (battle ? ' Savaşın ortasındasın: çıkarsan bu savaş kaydedilmez, son kayıttan devam edilir.' : '');
  $('btnGmExit').textContent = mode === 'client' ? '🚪 Ana menüye dön' : '💾 Kaydet ve ana menüye dön';
  $('btnGmExit').disabled = false;
  testLabel();
  $('gameMenu').classList.remove('hidden');
};
// 1.10: test modu — sınırsız para ve erzak, savaşta ölümsüz komutan (oyuncu başına)
const testLabel = () => { $('btnTest').textContent = '🧪 Test modu: ' + (PL(mySlot()).test ? 'Açık (∞ para, ölümsüz)' : 'Kapalı'); $('btnTest').classList.toggle('primary', !!PL(mySlot()).test); };
$('btnTest').classList.toggle('hidden', !DEV); // 1.63.0: test modu yalnız geliştiriciye
$('btnTest').onclick = () => {
  if (!DEV) return;
  if (mode === 'client') send({ t: 'partyAct', act: 'test' }); else handlePartyManage(0, 'test');
  if (mode === 'client') setTimeout(testLabel, 400); else testLabel();
};
$('bKillAll').onclick = () => { if (mode === 'client') send({ t: 'partyAct', act: 'killall' }); else handlePartyManage(0, 'killall'); };
$('btnGmResume').onclick = () => $('gameMenu').classList.add('hidden');
$('btnGmExit').onclick = () => { $('btnGmExit').disabled = true; exitToMenu(); };

// 1.88.0: Krallıklar penceresi öbür krallıkları, Krallığım penceresi kendi haneni, bağlı olduğun krallığı ve yasaları gösterir
function kgHtml() { // { me: kendi satırın, k: { krallık: satırı } }
  const W = worldState, ms = mySlot(), ps = PL(ms);
  const sOf = o => SETTLEMENTS.filter(s => s.owner === o);
  const sum = o => { const a = sOf(o); return `${a.filter(s => s.type === 'city').length} şehir · ${a.filter(s => s.type === 'castle').length} kale · ${a.filter(s => s.type === 'village').length} köy`; };
  const seatList = o => sOf(o).filter(s => s.type !== 'village').map(s => (s.type === 'city' ? '🏛️ ' : '🏰 ') + s.name + (s.bs ? ' <span style="color:var(--kir)">(kuşatmada)</span>' : '')).join(', ') || '<span style="opacity:.6">yok</span>';
  const ST = { siege: '🔥 kuşatıyor', raid: '🔥 yağmalıyor', march: '➡️ sefere çıktı', flee: '🏃 çekiliyor', home: '🏠 evine dönüyor', idle: '🏠 evinde, asker topluyor', chase: '⚔️ birini kovalıyor', inv: '🐎 davete gidiyor' };
  const row = (title, col, body) => `<div class="troop-row" style="display:block;border-left:4px solid ${col}"><div style="font-family:var(--hf);font-weight:800;color:${txCol(col)};font-size:15px">${title}</div>${body}</div>`;
  const inc = Math.round(SETTLEMENTS.filter(s => s.owner === 0 && !s.fief).reduce((a, s) => a + plcGross(s) * (plcLord(s) ? BEY_TAX : 1), 0)); // 1.81.0
  const mercTxt = s => {
    const p = PL(s);
    if (p.sworn) { const f = fiefsOf(s).map(x => x.name).join(', '); return `👑 ${KINGDOMS[p.sworn].n} vasalı · 🌾 tımar: ${f || 'yok'}`; }
    return p.merc ? `📜 ${KINGDOMS[p.merc].n} paralı askeri (${gunTxt(p.mercT)})` : 'bağımsız';
  };
  const myLords = realmLords().map(l => `<div style="font-size:12px">🛡️ <b>${l.n}</b> <span style="opacity:.75">(${estShort(l)})</span>: ${l.dead ? 'ordusu dağıldı, toparlanıyor' : `${l.count !== undefined ? l.count : partyCount(l)} asker · ⚡${l.power} · ${ST[l.st] || ''}`}</div>`).join('');
  const canDip = W.realm && !ps.sworn;
  // 1.36.6: kendi hanen de kiminle savaşta olduğunu yazar (krallık ilan etmemiş olsan da): hanene savaş açanlar ve hükümdarının/işvereninin düşmanları
  const myWars = ksLive().filter(k => W.kw[k] || hostileToPlayer(k, ms)), myPeace = ksLive().filter(k => !myWars.includes(k));
  const myWarTxt = k => KINGDOMS[k].n + (W.kw[k] ? '' : ' <span style="opacity:.7">(' + (ps.sworn ? 'hükümdarının' : 'işvereninin') + ' savaşı)</span>');
  const O = { k: {} };
  O.me = row(flagImg(0) + (W.realm ? KINGDOMS[0].n : clanName()), ownerCol(0),
    `<div style="font-size:12px">${sum(0)} · gelir ${inc}🪙 / gün</div>`
    + `<div style="font-size:12px;margin-top:3px">⚔️ Savaşta: ${myWars.length ? `<span style="color:var(--kir)">${myWars.map(myWarTxt).join(', ')}</span>` : 'kimseyle'} · 🕊️ Barış: ${myPeace.map(k => KINGDOMS[k].n).join(', ') || '—'}</div>`
    + `<div style="font-size:12px;margin-top:3px">${seatList(0)}</div>`
    + `<div style="font-size:12px;margin-top:3px">${names[0]}: ${mercTxt(0)}${mode !== 'solo' ? ` · ${names[1]}: ${mercTxt(1)}` : ''}</div>`
    + (W.realm ? `<div style="margin-top:4px">${myLords || '<div style="font-size:12px;opacity:.7">Henüz lordun yok. Kale ve şehirlerine bey atayabilirsin.</div>'}</div>`
      : ''));
  for (const k of ksLive()) {
    const fav = kFavor(ms, k), asi = rbAl(k), r0 = k === RB ? rbS() : 0;
    const rel = (asi ? '<span style="color:var(--green)">🚩 Desteklediğin devlet</span>' : ps.sworn === k ? '<span style="color:var(--green)">👑 Hükümdarın</span>' : ps.merc === k ? '<span style="color:var(--green)">📜 İşverenin</span>' : (hostileToPlayer(k, ms) ? '<span style="color:var(--kir)">⚔️ Sana düşman</span>' : '<span style="opacity:.85">🤝 Tarafsız</span>'))
      + ` · ilişkin <b style="color:${fav > 0 ? 'var(--green)' : (fav < 0 ? 'var(--kir)' : 'inherit')}">${fav > 0 ? '+' : ''}${fav}</b>`;
    const others = AI_KS.filter(o => o !== k);
    const lords = W.lords.filter(l => l.k === k && !l.cu).map(l => {
      if (l.dead) return `<div style="font-size:12px;opacity:.6">🛡️ ${l.n} (${estShort(l)}): ordusu dağıldı, toparlanıyor</div>`;
      const t = SETTLEMENTS.find(s => s.id === l.tgt);
      const cp = campOf(l), st = cp && l.st === 'army' ? '🚩 kral seferinde' : (l.st === 'siege' || l.st === 'raid' || l.st === 'march') && t ? `${ST[l.st]} → ${t.name}` : (ST[l.st] || '');
      const r = lrel(ms, l.id);
      return `<div style="font-size:12px">🛡️ <b>${l.n}</b> <span style="opacity:.75">(${estShort(l)})</span>: ${l.count !== undefined ? l.count : partyCount(l)} asker · ⚡${l.power} · ${st} · <span style="color:${r > 0 ? 'var(--green)' : (r < 0 ? 'var(--kir)' : 'inherit')}">❤️ ${r > 0 ? '+' : ''}${r}</span>${r >= 30 && hostileToPlayer(l.k, ms) ? ' (seni kovalamaz)' : ''}</div>`;
    }).join('');
    const fallen = !sOf(k).some(s => s.type !== 'village') && W.lords.filter(l => l.k === k).every(l => l.dead);
    const truce = (W.truce || [])[k] > 0 ? ` · 🕊️ ateşkes ${gunTxt(W.truce[k])}` : '';
    const wsc = W.kw[k] ? warScore(k) : 0;
    const dip = !canDip || fallen || asi ? '' : `<div style="display:flex;gap:6px;margin-top:6px;align-items:center;flex-wrap:wrap"><button class="btn xs" data-dipk="${k}">🤝 Diplomasi</button>`
      + (W.kw[k] ? `<span style="font-size:12px">Savaş durumu: <b style="color:${wsc > 0 ? 'var(--green)' : wsc < 0 ? 'var(--kir)' : 'inherit'}">${wsc > 0 ? '+' : ''}${wsc}</b>${(W.offer || [])[k] ? ' · ✉️ <b style="color:var(--sari)">barış teklifi var</b>' : ''}</span>` : '') + '</div>';
    O.k[k] = row(flagImg(k) + KINGDOMS[k].n + (fallen ? ' (yıkıldı)' : r0 ? r0.rc ? ' (tanındı)' : ' (tanınmadı)' : ''), ownerCol(k),
      `<div style="font-size:12px">${rel} · ${sum(k)}${W.kw[k] ? ` · <span style="color:var(--kir)">${KINGDOMS[0].n} ile savaşta</span>` : ''}${truce}</div>` + dip
      + `<div style="font-size:12px;margin-top:3px">👑 ${KINGS[k].n}${knLvl(ms, KING_ID(k)) >= 3 && KING_PERS[KINGS[k].p] ? ` (${KING_PERS[KINGS[k].p].n}: ${KING_PERS[KINGS[k].p].d})` : ''} · ${asi ? `merkezi ${kingSeat(k) ? kingSeat(k).name : 'yok'}</div>` : `${kingSeat(k) ? kingSeat(k).name : 'tahtı yok'} · sana bakışı ${kingOpinion(ms, k)} · 🤝 güven ${(W.trust && W.trust[k] !== undefined) ? W.trust[k] : 50}/100${hasAlly(k) ? ' · 🤝 ittifak' : ''}${hasPact(k) ? ` · 📜 pakt ${Math.ceil(W.pact[k] - (W.day || 0))} gün` : ''}</div>`}`
      + (fallen ? '' : dipLines(k)) // 1.94.0: sebep, yorgunluk, ateşkes, gerginlik
      + `<div style="font-size:12px;margin-top:3px">${seatList(k)}</div><div style="margin-top:4px">${lords}</div>`);
  }
  return O;
}
function renderKingdoms() { const O = kgHtml(); $('kingBody').innerHTML = ksLive().slice().reverse().sort((a, b) => (b === RB) - (a === RB) || a - b).map(k => O.k[k]).join(''); }
function renderRealm() {
  const W = worldState, ms = mySlot(), ps = PL(ms), O = kgHtml(); let h = tkHtml(ms) + O.me;
  h += dvnHtml(ms); // 1.99.0: divan ve topraksız lordlar
  if (W.realm) h += lawHtml(ms);
  else {
    const own = SETTLEMENTS.some(x => x.type !== 'village' && (ps.sworn ? x.fief === ms + 1 : x.owner === 0)), m = (ok, t) => `<div class="sart${ok ? ' var' : ''}"><i>${ok ? '✅' : ''}</i>${t}</div>`;
    h += `<div class="sec-h">Krallığını kurmak için</div><div class="list-row">${ps.sworn ? m(own, 'Kralın sana verdiği bir kale ya da şehir (orada isyan edersin)') : m(clanRen() >= FOUND_RENOWN, `${FOUND_RENOWN} ün (şimdi ${clanRen()})`) + m(ps.gold >= FOUND_COST, FOUND_COST + '🪙') + m(own, 'Bir kale ya da şehir')}</div>`;
    const b = ps.sworn || ps.merc; if (b) h += `<div class="sec-h">${ps.sworn ? 'Bağlı olduğun krallık' : 'İşverenin'}</div>` + O.k[b];
  }
  $('realmBody').innerHTML = h;
  $('realmBody').querySelectorAll('[data-law]').forEach(b => b.onclick = () => { lawDo(b.dataset.law); setTimeout(renderRealm, 300); });
}
$('btnRealm').onclick = () => { renderRealm(); kingT = clock; $('realmModal').classList.remove('hidden'); };
$('btnKingdoms').onclick = () => { renderKingdoms(); kingT = clock; $('kingModal').classList.remove('hidden'); };
$('kingBody').addEventListener('click', e => {
  const b = e.target.closest('[data-dipk]'); if (!b) return;
  openDip(+b.dataset.dipk);
});
// 1.34: DİPLOMASİ EKRANI
let dipK = 0, dipT = 0, dipGoal = '';
function openDip(k) { dipK = k; dipGoal = ''; renderDip(); dipT = clock; $('dipModal').classList.remove('hidden'); }
function renderDip() {
  const W = worldState, k = dipK, ms = mySlot(), ps = PL(ms);
  if (!k) return;
  const bar = (v, lo, hi, txtL, txtR) => { const p = (v - lo) / (hi - lo) * 100; return `<div style="position:relative;height:12px;border-radius:6px;background:linear-gradient(90deg,#c53030,#4a4a4a 50%,#2f855a);margin:4px 0 2px"><div style="position:absolute;left:calc(${clamp(p, 0, 100)}% - 3px);top:-3px;width:6px;height:18px;border-radius:3px;background:#f6e05e;box-shadow:0 0 4px #000"></div></div><div style="display:flex;justify-content:space-between;font-size:10px;opacity:.7"><span>${txtL}</span><span>${txtR}</span></div>`; };
  const mp = Math.round(realmPower()), kp = Math.round(kingdomPower(k));
  const fav = kFavor(ms, k), op = kingOpinion(ms, k), tr = (W.trust && W.trust[k] !== undefined) ? W.trust[k] : 50;
  const kpInfo = knLvl(ms, KING_ID(k)) >= 3 && KING_PERS[KINGS[k].p]; // 1.95.0: kişilik tanıdıkça görünür
  const pactLeft = Math.max(0, Math.ceil(((W.pact || [])[k] || 0) - (W.day || 0)));
  const isAlly = hasAlly(k);
  $('dipTitle').innerHTML = `${flagImg(k)} ${KINGDOMS[k].n}`;
  let h = `<div style="font-size:12px">👑 ${KINGS[k].n}${kpInfo ? ` · <b>${kpInfo.n}</b> <span style="opacity:.75">(${kpInfo.d})</span>` : ''} · sana bakışı <b>${op}</b> · lordlarıyla ilişkin <b>${fav > 0 ? '+' : ''}${fav}</b>${(W.truce || [])[k] > 0 ? ` · 🕊️ ateşkes ${gunTxt(W.truce[k])}` : ''}${pactLeft > 0 ? ` · 📜 pakt ${pactLeft} gün` : ''}${isAlly ? ' · 🤝 ittifak' : ''}</div>`;
  h += `<div style="font-size:12px;margin-top:6px">🤝 Güven: <b>${tr}/100</b></div>` + bar(tr, 0, 100, 'güvensiz', 'güvenilir');
  h += `<div style="font-size:12px;margin-top:6px">⚖️ Güç dengesi: ${KINGDOMS[0].n} ⚡${mp} · ${KINGDOMS[k].n} ⚡${kp}</div>` + bar(mp / Math.max(1, mp + kp) * 2 - 1, -1, 1, 'onlar güçlü', 'biz güçlüyüz');
  const canDip = W.realm && !ps.sworn;
  if (!canDip) h += '<div style="font-size:12px;margin-top:8px;opacity:.8">Diplomasiyi yalnız kendi krallığının hükümdarı yürütebilir.</div>';
  const w = warRec(k);
  if (w) {
    const sc = warScore(k), T = Math.floor(w.t / 60);
    const tg = w.tg ? SETTLEMENTS.find(q => q.id === w.tg) : null;
    h += `<div class="troop-row" style="display:block;border-left:4px solid var(--kir);margin-top:8px"><div style="font-family:var(--hf);font-weight:800;color:var(--kir)">⚔️ SAVAŞTAYIZ · ${T} dk</div>`
      + `<div style="font-size:12px">Hedef: <b>${WAR_GOALS[w.g][0]}</b>${tg ? ` — ${tg.name} (${tg.owner === 0 ? '<span style="color:var(--green)">alındı ✔</span>' : 'henüz onlarda'})` : ''} · <span style="opacity:.75">${WAR_GOALS[w.g][1]}</span></div>`
      + (w.why ? dLine(`Sebep: ${w.why}`) : '') + dLine(`Düşmanın yorgunluğu: ${tBar(w.y || 0, tireCol(w.y || 0))} ${tireTxt(w.y || 0)}`)
      + `<div style="font-size:12px;margin-top:4px">Savaş durumu: <b style="color:${sc > 0 ? 'var(--green)' : sc < 0 ? 'var(--kir)' : 'inherit'}">${sc > 0 ? '+' : ''}${sc}</b></div>` + bar(sc, -100, 100, 'kaybediyoruz', 'kazanıyoruz')
      + `<div style="font-size:12px;margin-top:4px">🗡️ Kazanılan meydan savaşı ${w.won} · kaybedilen ${w.lost} · 🏰 alınan yer puanı ${w.tk} · kaybedilen ${w.ls} · 🔥 yağmalanan köyümüz ${w.rr}</div></div>`;
    const o = (W.offer || [])[k];
    if (canDip && o) h += `<div class="troop-row" style="display:block;border-left:4px solid var(--sari);margin-top:6px"><div style="font-size:13px">✉️ Elçileri bekliyor: ${o.g ? `<b>${o.g}🪙</b> haraç ödeyip` : 'savaştan yoruldular,'} barış istiyorlar (${Math.ceil(o.t)} sn).</div><button class="btn xs" style="margin-top:4px" data-dipa="offer">✔ Teklifi kabul et</button></div>`;
    if (tkOn(k)) h += dLine('👑 Taht davası sürerken barış konuşulmaz; arada yalnız ateşkes olur.');
    else if (canDip) {
      h += '<div style="font-family:var(--hf);font-weight:800;margin-top:8px">🕊️ BARIŞ ŞARTLARI</div><div style="display:flex;flex-direction:column;gap:5px;margin-top:4px">';
      for (const t of peaceTerms(k)) h += `<button class="btn xs" style="text-align:left;${t.ok ? '' : 'opacity:.78'}" data-dipa="peace" data-dipx="${t.id}">${t.txt} · ${t.ok ? '<span style="color:var(--green)">kabul ederler</span>' : '<span style="color:var(--kir)">reddederler</span>'}</button>`;
      h += '</div>';
      if (W.dipCd[k] > 0) h += `<div style="font-size:11px;opacity:.7;margin-top:3px">Elçin yeni döndü: ${gunTxt(W.dipCd[k])} sonra yeniden teklif edebilirsin.</div>`;
    }
  } else {
    { const T = (W.ten || {})[pkOf(0, k)], y = tenWhy(T); if (T && T.v >= TEN_SHOW) h += dLine(`😠 Gerginlik ${tBar(T.v, T.v >= 70 ? 'var(--kir)' : 'var(--sari)')}${y ? ' · ' + y[0] : ''}`); } // 1.94.0
    h += `<div style="font-size:12px;margin-top:8px">🕊️ Barıştayız.${isAlly ? ' <span style="color:var(--green)">🤝 İttifak</span>' : ''}${pactLeft > 0 ? ` <span style="color:var(--green)">📜 Saldırmazlık paktı (${pactLeft} gün kaldı)</span>` : ''}</div>`;
    if (canDip) {
      h += `<div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap"><button class="btn xs" data-dipa="gift">🎁 Hediye gönder (200🪙)</button>`;
      if (isAlly) h += `<button class="btn xs danger" data-dipa="ally_end">💔 İttifakı bitir (güven −15)</button>`;
      else {
        const lowT = tr < 70, noP = pactLeft <= 0, dis = lowT || noP;
        const why = lowT && noP ? 'güven < 70 ve pakt yok' : lowT ? 'güven < 70' : noP ? 'pakt gerekli' : '';
        h += `<button class="btn xs primary" style="${dis ? 'opacity:.55' : ''}" ${dis ? 'disabled' : ''} data-dipa="ally">🤝 İttifak teklif et${why ? ` · ${why}` : ''}</button>`;
      }
      h += `</div>`;
      if (pactLeft <= 0) {
        h += '<div style="font-family:var(--hf);font-weight:800;margin-top:10px">📜 SALDIRMAZLIK PAKTI</div><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">';
        for (const [d, c] of [[30, 200], [60, 350], [90, 500]]) {
          const lowT = tr < 40, lowG = ps.gold < c, dis = lowT || lowG;
          const why = lowT ? 'güven < 40' : lowG ? 'yetersiz altın' : '';
          h += `<button class="btn xs" style="${dis ? 'opacity:.55' : ''}" ${dis ? 'disabled' : ''} data-dipa="pact" data-dipx="${d}">📜 ${d} gün (${c}🪙)${why ? ` · ${why}` : ''}</button>`;
        }
        h += '</div>';
      }
      h += '<div style="font-family:var(--hf);font-weight:800;margin-top:10px">⚔️ SAVAŞ İLAN ET: HEDEF SEÇ</div><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">';
      for (const g of ['land', 'gold', 'brk']) h += `<button class="btn xs${dipGoal === g ? ' primary' : ''}" data-dipg="${g}">${WAR_GOALS[g][0]}</button>`;
      h += '</div>';
      if (dipGoal) {
        h += `<div style="font-size:12px;opacity:.8;margin-top:4px">${WAR_GOALS[dipGoal][1]}</div>`;
        if (dipGoal === 'land') {
          const mine = SETTLEMENTS.filter(q => q.owner === 0);
          const dd = q => Math.min(...mine.map(m => Math.hypot(m.x - q.x, m.z - q.z)), 1e9);
          const ts = kingdomSeats(k).sort((a, b) => dd(a) - dd(b)).slice(0, 5);
          h += '<div style="display:flex;flex-direction:column;gap:5px;margin-top:4px">' + ts.map(q => `<button class="btn xs danger" style="text-align:left" data-dipa="war" data-dipx="land:${q.id}">⚔️ Savaş ilan et — hedef ${q.type === 'city' ? '🏛️' : '🏰'} ${q.name} (garnizon ⚡${garPow(q)})</button>`).join('') + '</div>';
        } else h += `<button class="btn xs danger" style="margin-top:6px" data-dipa="war" data-dipx="${dipGoal}">⚔️ Savaş ilan et — ${WAR_GOALS[dipGoal][0]}</button>`;
        if (isAlly) h += '<div style="font-size:11px;color:var(--kir);margin-top:3px">⚠️ İttifak sürüyor: bozarsan bu krallıkta güven −60, diğerlerinde −15 düşer.</div>';
        else if (pactLeft > 0) h += '<div style="font-size:11px;color:var(--kir);margin-top:3px">⚠️ Saldırmazlık paktı sürüyor: bozarsan bu krallıkta güven −40, diğerlerinde −10 düşer.</div>';
        else if ((W.truce || [])[k] > 0) h += '<div style="font-size:11px;color:var(--kir);margin-top:3px">⚠️ Ateşkes sürüyor: bozarsan bütün krallıklarla ilişkin bozulur.</div>';
      }
    }
  }
  $('dipBody').innerHTML = h;
}
$('dipBody').addEventListener('click', e => {
  const g = e.target.closest('[data-dipg]');
  if (g) { dipGoal = g.dataset.dipg; renderDip(); return; }
  const b = e.target.closest('[data-dipa]'); if (!b) return;
  const a = b.dataset.dipa, x = b.dataset.dipx, k = dipK;
  const go = () => { sendDip(a, k, x); setTimeout(() => { renderDip(); dipT = clock; }, 150); };
  if (a === 'war') {
    const msg = (hasAlly(dipK) || hasPact(dipK))
      ? pactWarn(dipK)
      : `${KINGDOMS[dipK].n} ile savaşa girilecek. Emin misin?`;
    return onay(msg, go, { t: '⚔️ Savaş ilanı', y: 'Savaş ilan et', d: 1 });
  }
  if (a === 'ally_end') return onay(`${KINGDOMS[dipK].n} ile ittifak sonlandırılacak (güven −15).`, go, { y: 'Bitir', d: 1 });
  go();
});

// ---------- MÜZİK ----------
// 1.61.0: üç gerçek parça sırayla çalar ve başa döner (assets/muzik/). Menüde, haritada, gezintide ve her yerde çalar;
// savaşta ve kuşatmada susar (yumuşakça söner), dünyaya dönünce kaldığı yerden devam eder.
const MUS = { on: localStorage.getItem('sancak-music') !== '0', el: null, i: 0, vol: 0, fade: 0, lvl: Math.max(0, Math.min(100, +(localStorage.getItem('sancak-musvol') ?? 40)) || 0) }; // lvl: ayardaki ses % (varsayılan 40)
const MUS_LIST = ['assets/muzik/castle-breeze.mp3', 'assets/muzik/medieval-theme.mp3', 'assets/muzik/medieval-echoes.mp3'], MUS_VOL = () => MUS.lvl / 100 * 0.5; // %40 → 0,2 (1.61.0'daki 0,4 çok yüksekti); %100 → 0,5
const musicWanted = () => MUS.on && !(inBattle() && !siegeState.walk); // gezinti (arena dahil) savaş sahnesi değil: müzik sürer
function musicNext() {
  MUS.i = (MUS.i + 1) % MUS_LIST.length;
  if (MUS.el) { MUS.el.src = MUS_LIST[MUS.i]; MUS.el.play().catch(() => { }); }
}
function musicStart() { // ilk dokunuşta (tarayıcı sesi bundan önce açtırmaz) ya da müzik açılınca çağrılır
  if (!MUS.on) return;
  if (!MUS.el) {
    const el = new Audio(MUS_LIST[MUS.i]); el.preload = 'auto'; el.volume = 0; el.loop = false;
    el.addEventListener('ended', musicNext);
    el.addEventListener('error', () => { setTimeout(musicNext, 1500); }); // dosya gelmediyse sıradakine geç
    MUS.el = el;
  }
  if (!MUS.fade) MUS.fade = setInterval(musicTick, 100);
  musicTick();
}
function musicTick() {
  const el = MUS.el; if (!el) return;
  const want = musicWanted() && !document.hidden;
  const target = want ? MUS_VOL() : 0, step = 0.025; // ~1,6 sn'de tam ses
  MUS.vol += Math.max(-step, Math.min(step, target - MUS.vol));
  if (MUS.vol > target && want) MUS.vol = target; // ses ayarı kısılınca hemen uygulanır
  el.volume = Math.max(0, Math.min(1, MUS.vol));
  if (want && el.paused) el.play().catch(() => { });
  else if (!want && !el.paused && MUS.vol <= 0.001) el.pause();
}
function musicStop() { if (MUS.el) { MUS.el.pause(); MUS.vol = 0; } }
document.addEventListener('visibilitychange', () => { if (MUS.el && document.hidden) MUS.el.pause(); else musicTick(); });
addEventListener('pointerdown', () => musicStart(), { once: true }); // ses ilk dokunuşta başlar
function setMusic(on) {
  MUS.on = on;
  try { localStorage.setItem('sancak-music', on ? '1' : '0'); } catch (e) { }
  if (on) { audio(); musicStart(); } else musicStop();
  $('btnMusic').textContent = `🎵 Müzik: ${on ? 'Açık' : 'Kapalı'}`;
}
$('btnMusic').textContent = `🎵 Müzik: ${MUS.on ? 'Açık' : 'Kapalı'}`;
$('btnMusic').onclick = () => setMusic(!MUS.on);
// 1.61.1: müzik ses şiddeti ayarı
$('musVol').value = MUS.lvl; $('musVolVal').textContent = '%' + MUS.lvl;
$('musVol').oninput = () => {
  MUS.lvl = +$('musVol').value; $('musVolVal').textContent = '%' + MUS.lvl;
  try { localStorage.setItem('sancak-musvol', MUS.lvl); } catch (e) { }
  if (MUS.lvl > 0 && !MUS.on) setMusic(true); else if (MUS.on) { audio(); musicStart(); musicTick(); }
};

// savaş sesleri ayarı
$('sesVol').value = SES.lvl; $('sesVolVal').textContent = '%' + SES.lvl;
$('sesVol').oninput = () => {
  SES.lvl = +$('sesVol').value; $('sesVolVal').textContent = '%' + SES.lvl;
  try { localStorage.setItem('sancak-sesvol', SES.lvl); } catch (e) { }
  audio(); if (actx) { sesCikis().gain.value = SES.lvl / 80; sesCal('c', 1); }
};

// ---------- 1.0: ANA EKRANA EKLE (PWA) ----------
let installEvt = null;
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (!standalone) $('btnInstall').classList.remove('hidden'); });
if (isIOS && !standalone) $('btnInstall').classList.remove('hidden');
$('btnInstall').onclick = async () => {
  if (installEvt) { installEvt.prompt(); try { await installEvt.userChoice; } catch (e) { } installEvt = null; $('btnInstall').classList.add('hidden'); }
  else onay('iPhone / iPad: Safari\'de alttaki Paylaş (□↑) düğmesine dokun, ardından "Ana Ekrana Ekle"yi seç.', null, { t: '📲 Ana ekrana ekle', tek: 1 });
};
window.addEventListener('appinstalled', () => $('btnInstall').classList.add('hidden'));
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });

function updateTopHud() {
  if (gameState === 'menu' || gameState === 'lobby') return;
  storyUI();
  const p0 = worldState.parties[0];
  const p1 = worldState.parties[1];
  // 1.7: meydan, hava ve yedekler (yalnız savaşta, sol üstte)
  const bfOn = inBattle(), bfEl = $('hudBf');
  $('topHud').classList.toggle('hidden', !bfOn);
  $('bKillAll').classList.toggle('hidden', !(bfOn && gameState === 'battle' && PL(mySlot()).test && !siegeState.walk)); // test modu butonu
  const walkOn = bfOn && isSiegeMode && !!siegeState.walk; // 1.36: gezinti arayüzü
  if (walkOn !== walkUI) {
    walkUI = walkOn; $('hud').classList.toggle('walkMode', walkOn); $('touch').classList.toggle('walkMode', walkOn);
    if (walkOn) showToast('🚶 Çıkmak için 🏃 ÇEKİL butonuna basınız', 5000);
  }
  { // 1.36.11: arena dövüşünde can kutusu ve dövüş düğmeleri açılır, durum "Arena Dövüşü" olur
    const mu = walkOn && siegeState.arena ? myUnitNow() : null, af = !!(mu && mu.arena);
    if (af !== arenaUI) {
      arenaUI = af; $('hud').classList.toggle('arena', af); $('touch').classList.toggle('arena', af);
      if (af) { const v = walkVenues.find(q => q.id === 'arena'); if (v) { camYaw = Math.atan2(v.x - mu.x, v.z * siegeState.sw - mu.z); camPitch = 0.12; } } // 1.76.0: kamera rakibe dönük başlar
      if (af && !($('lesBox') && $('lesBox').classList.contains('show'))) showToast('🤺 Arena: tahta talim silahıyla dövüş, kimse ölmez. Çıkmak için 🏃 ÇEKİL (arena önüne döner)', 4500);
    }
  }
  if (bfOn) {
    const t = `${isSiegeMode ? (siegeState.walk ? (arenaUI ? '🤺 Arena Dövüşü' : siegeState.koy ? '🏡 Köy' : '🚶 Gezinti') : '🏰 Kuşatma') : BF.koy ? '🏡 Köy savunması' : BF_N[BF.k]} · ${WX_N[BF.w]}` + (waveInfo[0] || waveInfo[1] ? ` · Yedek 🟦${waveInfo[0]} 🟥${waveInfo[1]}` : '');
    if (bfEl.textContent !== t) bfEl.textContent = t;
  }
  const me = PL(mySlot());
  if (gameState === 'world') updateStatBar(me);
  renderQuestLine();
  renderEncounter();
  if (!$('kingModal').classList.contains('hidden') && $('dipModal').classList.contains('hidden') && clock - kingT > 1) { kingT = clock; if ($('realmModal').classList.contains('hidden')) renderKingdoms(); else renderRealm(); }
  if (!$('dipModal').classList.contains('hidden') && clock - dipT > 1) { dipT = clock; renderDip(); }
  if (dvnUI) { if (worldState.pending) closeDivan(); else if (clock - dvnT > 0.5) { dvnT = clock; renderDivan(); } }
  if (talkUI) { if (worldState.pending) closeTalk(); else if (clock - talkT > 0.4) { talkT = clock; renderTalk(); } }
  $('btnCamFocus').classList.toggle('primary', !!camAt);
  $('compassIco').style.transform = `rotate(${(worldYaw * 180 / Math.PI).toFixed(1)}deg)`;
  const cap = me.captive > 0;
  $('captiveBox').classList.toggle('hidden', !cap || gameState !== 'world');
  if (cap) $('captiveTime').textContent = gunTxt(me.captive);
}

// 1.36.7: kare hızı sayacı ve sol üst gösterge yerleşimi (yarım saniyede bir)
let fpsN = 0, fpsT0 = 0;
function perfTick(now) {
  fpsN++;
  if (now - fpsT0 < 500) return;
  const f = fpsT0 ? Math.round(fpsN * 1000 / (now - fpsT0)) : 0;
  fpsN = 0; fpsT0 = now;
  const t = $('fpsTxt');
  if (f) { t.textContent = f + ' FPS'; t.style.color = f >= 50 ? 'var(--green)' : f >= 30 ? 'var(--sari)' : 'var(--kir)'; }
  if (OLC.on) olcTick();
  layoutPerf();
}
// Yer: dünya haritasında sol üst köşe; savaşta/gezintide arazi kutusunun sağı, sığmazsa sol üstteki düğmelerin altı
function layoutPerf() {
  const el = $('perfHud'), on = gameState !== 'menu' && gameState !== 'lobby';
  el.classList.toggle('hidden', !on);
  if (!on) return;
  const rect = id => { const e = $(id); if (!e) return null; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 ? r : null; };
  const bf = rect('hudBfWrap');
  el.classList.toggle('cmp', !!bf); // savaşta yer dar: "Firebase ·" yazısı gizlenir, ms ve FPS kalır
  if (!bf) { el.style.left = el.style.top = ''; return; } // dünya haritası: sol üst köşe (CSS)
  const w = el.offsetWidth, h = el.offsetHeight, m = 6;
  const obs = ['topbar', 'siegeBar', 'minimapWrap', 'bCam', 'bCtl', 'bmap', 'bYer'].map(rect).filter(Boolean);
  const hit = (x, y) => x + w > innerWidth - 4 || obs.some(r => x < r.right + 4 && x + w > r.left - 4 && y < r.bottom + 2 && y + h > r.top - 2);
  const row = ['bCam', 'bCtl'].map(rect).filter(Boolean), mp = rect('bmap');
  const cand = [[bf.right + m, bf.top + (bf.height - h) / 2]]; // 1) arazi kutusunun sağı
  if (row.length) cand.push([Math.max(...row.map(r => r.right)) + m, row[0].top + (row[0].height - h) / 2]); // 2) kamera/kontrol düğmelerinin sağı
  const low = Math.max(bf.bottom, ...row.map(r => r.bottom), mp && mp.left < bf.right ? mp.bottom : 0);
  cand.push([bf.left, low + m]); // 3) sol sütunun en altı
  const p = cand.find(([x, y]) => !hit(x, y)) || cand[cand.length - 1];
  el.style.left = Math.round(p[0]) + 'px'; el.style.top = Math.round(p[1]) + 'px';
}
// 1.45: kare sınırı. Hiçbir şey olmayan anlarda (ana menü, ortak oyun duraklaması, telefon dikeyken tek kişilik duraklama) çok daha seyrek çizilir.
let lastDraw = 0;
function effCap() {
  const idle = gameState === 'menu' || gameState === 'lobby' ? 24
    : (mode === 'solo' && portraitMQ.matches) || !$('netPause').classList.contains('hidden') ? 8 : 0;
  return idle ? (fpsCap ? Math.min(fpsCap, idle) : idle) : fpsCap;
}
function frame(now) {
  requestAnimationFrame(frame);
  const cap = effCap();
  if (cap && now - lastDraw < 1000 / cap - 4) return; // 4 ms: ekran yenileme titreşimi payı
  lastDraw = now; if (OLC.on) olcBas(now, cap); // ölçüm (23z)
  lastFrameAt = performance.now();
  perfTick(now);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  clock += dt;
  rdx *= Math.exp(-dt * 12);
  rdy *= Math.exp(-dt * 12);

  stepCursor(); // 1.78.0
  gatherInput();
  runTick();
  if (mode === 'client') { interpClient(dt); applyPrediction(dt); }

  updateParts(dt);
  animateFlags(clock);
  updateTopHud();

  if (gameState === 'world') {
    renderWorldMap(clock);
    const myP = worldState.parties[mode === 'client' ? 1 : 0];
    const ic = introPage >= 0 ? introCam() : null; // 1.26: hikaye sayfasının manzarası
    const g0 = camAt || (myP ? { x: myP.x, z: myP.z } : { x: 0, z: 0 });
    const gx = clamp(ic ? ic[0] : g0.x, -WORLD_HALF, WORLD_HALF), gz = clamp(ic ? ic[1] : g0.z, -WORLD_HALF, WORLD_HALF);
    if (!camT || Math.hypot(camT.x - gx, camT.z - gz) > 120) camT = { x: gx, z: gz, y: HWs(gx, gz) };
    const kf = 1 - Math.exp(-dt * (ic ? 2.5 : 9));
    camT.x += (gx - camT.x) * kf; camT.z += (gz - camT.z) * kf;
    camT.y += (Math.max(0, HWs(camT.x, camT.z)) - camT.y) * (1 - Math.exp(-dt * 2.5)); // yükseklik yavaş değişir: tepelerde zıplamaz
    const tx = camT.x, tz = camT.z, ty = camT.y;
    const dist = ic ? ic[2] : 42 * worldZoom;
    updateWorldChunks(tx, tz);
    animIntroFire(clock);
    if (!ic && !editMode && !document.querySelector('.screen:not(.hidden)') && !document.querySelector('.modal:not(.hidden)')) { // 1.47.14: WASD / oklarla harita kaydırma (bakış yönüne göre)
      const f = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0), r = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
      if (f || r) { const g = camAt || g0, sp = 70 * Math.max(0.6, worldZoom) * dt, s = Math.sin(worldYaw), c = Math.cos(worldYaw); lookAtMap(g.x + (-s * f + c * r) * sp, g.z + (-c * f - s * r) * sp); }
    }
    if (keys.has('KeyQ')) worldYaw += dt * 1.6;
    if (keys.has('KeyE')) worldYaw -= dt * 1.6;
    if (keys.has('KeyR')) worldTilt = clamp(worldTilt - dt * 0.8, tMin(), tMax());
    if (keys.has('KeyF')) worldTilt = clamp(worldTilt + dt * 0.8, tMin(), tMax());
    const yaw = ic ? clock * 0.06 : worldYaw, tilt = ic ? ic[3] : worldTilt;
    if (editMode) { // 1.47: düzenleme kamerası: tilt = bakış açısı (radyan); yükseklik ve uzaklık serbest, kuş bakışına kadar
      const pit = clamp(tilt, 0.15, 1.5), cx = tx + Math.sin(yaw) * dist * Math.cos(pit), cz = tz + Math.cos(yaw) * dist * Math.cos(pit);
      camera.position.set(cx, Math.max(ty + dist * Math.sin(pit), HWs(cx, cz) + 3), cz);
      camera.lookAt(tx, ty, tz);
      edTick();
    } else { // 1.33: kamera hedefe tam bağlı; alçak eğimde bakış ufka kalkar, kamera yere gömülmez
      const cx = tx + Math.sin(yaw) * dist * 0.85, cz = tz + Math.cos(yaw) * dist * 0.85;
      // 1.43: kamera ile birlik arasındaki dağ yamacına da gömülmez
      camera.position.set(cx, Math.max(ty + dist * tilt, HWs(cx, cz) + 2.5, HW((cx + tx) / 2, (cz + tz) / 2) + 4), cz);
      const lift = ic ? -dist * 0.2 : Math.max(0, 0.62 - tilt) * dist * 0.75;
      camera.lookAt(tx, ty + lift, tz); // hikayede manzara kartın üstünde kalsın
    }
    sun.position.set(tx + 35, ty + 65, tz + 22); if (cshadIM) cshadIM.visible = false;
    sun.target.position.set(tx, ty, tz); fillL.position.set(tx - 35, ty + 40, tz - 22); fillL.target.position.set(tx, ty, tz);
    dayLight(dt, !!ic || editMode || gameState !== 'world'); // 1.58.0: gece-gündüz
  } else if (inBattle()) {
    const ulist = mode !== 'client' ? units : [...cUnits.values()];
    const hmap = mode !== 'client' ? new Map(horses.map(h => [h.id, h])) : cHorses;
    const arlist = mode !== 'client' ? arrows : [...cArrows.values()];
    renderBattlefield(ulist, hmap, arlist, dt);
    updateContactShadows(ulist, hmap); // 1.36.8

    let me = ulist.find(u => u.id === myId);
    const spec = !myId || (mode !== 'client' && !me); // 1.44: bu savaşta birliğin yok (uzaktaydın ya da savaşı ortağın yapıyor)
    document.body.classList.toggle('spec', spec);
    let tx = 0, tz = -32, ty = 2;
    if (me && me.dead && me.deadT > 2) me = ulist.find(u => !u.dead && u.team === 0) || me;
    if (me) {
      tx = me.x; tz = me.z;
      if (me.mounted) {
        const h = hmap.get(me.horse);
        if (h) { tx = h.x; tz = h.z; }
      }
      ty = H(tx, tz) + (me.yOffset || 0) + (me.mounted ? 2.9 : 1.9);
    }
    // 1.4: sol omuz üstünden çapraz kamera; ekranın ortası (nişangâh) bakış yönünü gösterir
    // 1.9: iki kamera — yakın çekim (omuz üstü) ve biraz uzak çekim (askeri ve çevresini birlikte gösterir)
    if (birdDeploy()) { // 1.56: diziliş kuş bakışı: ordunun arkasından ve yukarıdan meydanı gösterir
      meMounted = false;
      if (!depOn) { depOn = 1; depCam = { x: 0, z: -22, yaw: 0, pit: 0.6, d: 72 }; }
      // 1.60.0: yatık, dönebilen kamera: tepeler yandan görünür
      const by = H(depCam.x, depCam.z), cpt = Math.cos(depCam.pit), fx = Math.sin(depCam.yaw), fz = Math.cos(depCam.yaw);
      const cv = new THREE.Vector3(depCam.x - fx * cpt * depCam.d, by + Math.sin(depCam.pit) * depCam.d, depCam.z - fz * cpt * depCam.d);
      cv.y = Math.max(cv.y, H(cv.x, cv.z) + 5);
      if (camera.position.distanceTo(cv) > 60) camera.position.copy(cv); else camera.position.lerp(cv, Math.min(1, dt * 10));
      camera.lookAt(depCam.x, by, depCam.z);
      if (Math.abs(camera.fov - 60) > 0.05) { camera.fov = 60; camera.updateProjectionMatrix(); }
    } else if (!spec) {
    depOn = 0;
    meMounted = !!(me && me.mounted && !me.dead);
    let dist = (me && me.mounted ? 6.2 : 4.2) * (camFar ? 1.85 : 1);
    const cp = Math.cos(camPitch), dirX = Math.sin(camYaw) * cp, dirY = -Math.sin(camPitch), dirZ = Math.cos(camYaw) * cp;
    const SH = camFar ? 1.25 : 0.95, pvx = tx + Math.cos(camYaw) * SH, pvz = tz - Math.sin(camYaw) * SH, pvy = ty + (camFar ? 0.7 : 0.2);
    const room = siegeState.active && me && !me.mounted && !me.dead ? sgRoomAt(me.x, me.z * siegeState.sw, me.yOffset || 0) : null;
    let cx, cy, cz;
    if (innView && me) { [cx, cy, cz] = innCam(me, dirX, dirY, dirZ); dist = camDistS; } // 1.50.0
    else if (room) { // 1.36.4: burcun içinde (büyük ya da küçük) kamera yakına gelir, odanın içinde kalır: oyuncu ve merdiven görünür
      const fy = H(tx, tz) + SG.WH, T = room.T, sw = siegeState.sw, m = 0.6;
      const pvy2 = (me.yOffset || 0) + H(tx, tz) + 1.45, d0 = camFar ? 2.8 : 2.2;
      let px = tx - dirX * d0, py = pvy2 - dirY * d0, pz = tz - dirZ * d0;
      const lc = twClamp(T, px, pz * sw, 0.7 + m * 0.2); px = lc[0]; pz = lc[1] * sw;
      py = clamp(py, fy + 0.5, H(tx, tz) + T.h - 0.3);
      cx = px; cy = py; cz = pz; dist = Math.hypot(cx - tx, cz - tz); camDistS = Math.max(0.6, dist);
    } else {
      if (siegeState.active || BF.koy) { // 1.36.1: kamera sur, kule ya da evin içine girmez; önüne yaklaşır
        const d2 = siegeCamDist(tx, ty, tz, pvx, pvy, pvz, -dirX, -dirY, -dirZ, dist);
        camDistS = d2 < camDistS ? d2 : Math.min(d2, camDistS + dt * 6); dist = Math.max(0.6, camDistS);
      }
      cx = pvx - dirX * dist; cz = pvz - dirZ * dist;
      cy = Math.max(pvy - dirY * dist, H(cx, cz) + 0.5);
    }
    camera.position.lerp(new THREE.Vector3(cx, cy, cz), innSnap ? 1 : Math.min(1, dt * 18)); innSnap = 0;
    camera.lookAt(camera.position.x + dirX * 20, camera.position.y + dirY * 20, camera.position.z + dirZ * 20);
    if (kickY || kickP) { // 1.19
      camera.rotateY(kickY); camera.rotateX(-kickP);
      const f = Math.exp(-dt * 16); kickY *= f; kickP *= f; if (Math.abs(kickY) + Math.abs(kickP) < 1e-4) kickY = kickP = 0;
    }
    if (me && !me.dead) updateAimPoint(me, cx, cy, cz, dirX, dirY, dirZ, dist, ulist);
    { // 1.17: yay gerildikçe kamera yakınlaşır, nişangâh daralır; ok çıkınca hafif sarsıntı
      const dr = me && !me.dead && me.rangedMode ? (me.drw || 0) : 0;
      if (myDrw > 0.45 && dr < 0.05 && me && me.rangedMode) shakeT = Math.max(shakeT, 0.05);
      myDrw = dr;
      const fv = 60 - (dr && pk(mySlot(), 'keskin') ? 28 : 10) * dr * dr; // 1.98.0: keskin göz
      if (Math.abs(camera.fov - fv) > 0.05) { camera.fov = lerp(camera.fov, fv, Math.min(1, dt * (dr ? 5 : 12))); camera.updateProjectionMatrix(); }
      // 1.36.1: tam gerili yay uzun tutulursa kol yorulur: nişan titrer, titreme giderek büyür
      fullT = dr >= 1 && !(me.mounted && pk(mySlot(), 'atok')) ? fullT + dt : 0; trT += dt;
      const amp = clamp((fullT - 1.5) / 3, 0, 1) * 0.06;
      trY = amp * (Math.sin(trT * 7.3) * 0.7 + Math.sin(trT * 13.1) * 0.3); trP = amp * (Math.sin(trT * 5.9 + 1) * 0.6 + Math.sin(trT * 11.7) * 0.4);
      const kpx = innerHeight / (camera.fov * Math.PI / 180);
      const ch = $('crosshair'); ch.style.transform = dr ? `translate(${(-trY * kpx).toFixed(1)}px,${(-trP * kpx).toFixed(1)}px) scale(${(1.5 - 0.75 * dr).toFixed(2)})` : ''; ch.classList.toggle('full', dr >= 1 && amp < 0.02);
    }
    } else { // 1.44: seyirci — savaşan oyuncuyu yukarıdan, geniş açıyla izler (sürükleyerek çevrilir)
      meMounted = false;
      const fo = ulist.find(u => u.player >= 0 && !u.dead) || ulist.find(u => !u.dead && u.team === 0);
      if (fo) { tx = fo.x; tz = fo.z; ty = H(tx, tz) + 1.5; }
      const SP = 0.82, D = camFar ? 48 : 34, cpS = Math.cos(SP);
      const sx = tx - Math.sin(camYaw) * cpS * D, sz = tz - Math.cos(camYaw) * cpS * D, sy = Math.max(ty + Math.sin(SP) * D, H(sx, sz) + 4);
      const sv = new THREE.Vector3(sx, sy, sz);
      if (camera.position.distanceTo(sv) > 60) camera.position.copy(sv); else camera.position.lerp(sv, Math.min(1, dt * 4));
      camera.lookAt(tx, ty, tz);
      if (Math.abs(camera.fov - 60) > 0.05) { camera.fov = 60; camera.updateProjectionMatrix(); }
    }
    if (AED.on) ({ tx, ty, tz } = aedCamera()); // 1.63.0: avlu düzenleyicisinin kamerası
    fadeTrees(camera.position.x, camera.position.y, camera.position.z, tx, ty - 0.6, tz); // 1.11
    if (shakeT > 0) {
      const s = shakeT * 0.35;
      camera.position.x += (Math.random() - 0.5) * s; camera.position.y += (Math.random() - 0.5) * s;
      shakeT = Math.max(0, shakeT - dt);
    }
    sun.position.set(tx + 30, ty + 55, tz + 18);
    sun.target.position.set(tx, ty, tz); fillL.position.set(tx - 30, ty + 35, tz - 18); fillL.target.position.set(tx, ty, tz);

    // Savaş HUD Güncellemesi
    let a = 0, e = 0;
    for (const u of ulist) if (!u.dead && !u.rout) u.team ? e++ : a++;
    // 1.3: iki tarafın ortalama morali
    const morTxt = m => m ? ` · ${m >= 60 ? '💪' : m >= 30 ? '😐' : '😨'}${m}` : '';
    $('cntA').textContent = 'Müttefik ' + a + morTxt(teamMor[0]);
    $('cntE').textContent = 'Düşman ' + e + morTxt(teamMor[1]);

    if (siegeState.active) {
      const S = siegeState, P = (a, b) => Math.max(0, Math.round(a / b * 100)), mine0 = ulist.find(u => u.id === myId);
      let pct = P(S.gateHp, S.gateMax), txt;
      const over = S.gateBroken || S.brOpen;
      if (S.koy) { pct = 100; txt = `🏡 ${(worldState.activeEncounter || {}).name || 'Köy'}: köy gezintisi · muhtar, tüccar ve gönüllülerle konuş · 🏃 ÇEKİL ile çık`; } // 1.86.0
      else if (S.walk) { pct = 100; txt = `🚶 ${(worldState.activeEncounter || {}).name || 'Kale'}: gezinti · surlara taş merdivenlerden çık · 🏃 ÇEKİL ile çık`; }
      else if (S.def) {
        if (over) txt = '💥 Düşman avluya girdi! Onları geri püskürt!';
        else if (S.meth === 'lad') txt = '🪜 Düşman merdivenlerle surlara tırmanıyor! Merdiven diplerini tut.';
        else if (S.meth === 'tow') { txt = S.towOn ? '🗼 Kule surlara dayandı! Köprünün ucunu tut!' : '🗼 Kuşatma kulesi yaklaşıyor — okçular, iticileri vurun!'; pct = P(14.6 - S.towZ, 22.6); }
        else if (S.meth === 'cat') { pct = P(S.brHp, S.brMax); txt = `🪨 Mancınık suru dövüyor — sur sağlığı %${pct}`; }
        else txt = `🐏 Koçbaşı kapıda — kapı sağlığı %${pct}`;
      } else if (over || ulist.some(u => !u.dead && u.team === 0 && u.z > SG.WZ + SG.WT && !u.onWall && !u.stair)) {
        if (sgSep() && !S.igOpen) { pct = P(S.igHp, S.igMax); txt = `🚪 Surlar aşıldı! İç kapı sağlığı %${pct} — iç surdaki okçulara dikkat`; }
        else { pct = 0; txt = '💥 Surlar aşıldı! Kaledeki düşmanları temizle!'; }
      } else if (S.meth === 'lad') txt = (mine0 && (mine0.onWall || mine0.stair)) ? '🧱 Sur yolundasın: avluya inmek için taş merdivenin başından içeri yürü.' : '🪜 Merdivenlere koş: merdivenin dibinde sura doğru yürüyünce tırmanırsın. Avluya surdaki taş merdivenlerden inilir.';
      else if (S.meth === 'tow') { pct = P(S.towZ + 8, 22.6); txt = S.towOn ? '🗼 Kule surlarda: arkasından gir, merdivenle çık, köprüden sura geç! Avluya taş merdivenden in.' : `🗼 Kuleyi surlara it — ${Math.max(0, Math.round(14.6 - S.towZ))} m kaldı`; }
      else if (S.meth === 'cat') { pct = P(S.brHp, S.brMax); txt = `🪨 Mancınık gedik açıyor — sur sağlığı %${pct}`; }
      else txt = `🐏 Koçbaşı Sur Kapısında — Kapı Sağlığı: %${pct}`;
      // 1.36.1: ince tek satır; 4 sn sonra yazı kaybolur (ince çubuk kalır), durum değişince yeniden görünür
      const key = txt.replace(/[\d%]+/g, '');
      if (key !== sgKey) { sgShowT = performance.now() + (sgKey ? 4000 : 7000); sgKey = key; } // ilk açılışta "Kuşatma başladı" bildirimi üstünü örttüğü için biraz daha uzun
      $('siegeBar').classList.toggle('quiet', performance.now() > sgShowT);
      $('siegeText').textContent = txt;
      $('gateHpFill').style.width = pct + '%';
    }

    const mine = ulist.find(u => u.id === myId);
    blkCueUI(ulist, mine, dt);
    if (mine) {
      $('hpfill').style.width = Math.max(0, mine.hp / mine.max * 100) + '%';
      const wsl = mine.arena && siegeState.arena && siegeState.arena.sub === 'talim' ? 'w1' : wselOf(mySlot()), myEq = PL(mySlot()).eq || {}, shHas = wsl !== 'w2' && !!(myEq.k || mine.arena), shUp = shHas && !mine.shOff, wpnTxt = mine.arena ? (wsl === 'sp' ? '🪵 Talim sopası' : '🪵 Talim kılıcı') : mine.onBal ? '🎯 Balista' : mine.rangedMode ? (((PL(mySlot()).eq || {}).b === 'b4') ? '🎯 Ağır Arbalet' : '🏹 Yay') : (wsl === 'w2' ? '⚔️ Çift elli kılıç' : (wsl === 'sp' ? (mine.mounted ? '🏇 Kargı' : '🔱 Mızrak') : '🗡️ Kılıç') + (shUp ? ' ve kalkan' : mine.mounted ? '' : ' (iki elle)')); // 1.10
      const sta = mine.sta ?? 100;
      $('stafill').style.width = Math.max(0, sta / staMax(mine) * 100) + '%';
      $('stafill').classList.toggle('low', sta < STA_ATK);
      $('meinfo').textContent = mine.dead
        ? 'Yaralandın, savaşı izliyorsun'
        : mine.arena ? `${wpnTxt} · ${mine.kd || mine.kdT > 0 ? 'Bayıldın!' : 'Hasar bayıltır, ölüm yok'}`
        : `${wpnTxt} · ${mine.mounted ? 'Atlı' : 'Yaya'}` + (myEq.b ? ` · 🏹 ${mine.ammo ?? 0} ok` : '');
      $('bMnt').textContent = mine.mounted ? 'İN' : 'AT';
      $('bWpn').textContent = mine.rangedMode ? (wsl === 'sp' ? 'MIZRAK' : 'KILIÇ') : 'YAY';
      { const b = $('bSh'), l = shUp && !mine.rangedMode ? 'İKİ EL' : 'KALKAN'; if (b.textContent !== l) b.textContent = l; b.style.opacity = shHas && !(mine.arena && siegeState.arena && siegeState.arena.sub === 'talim') ? 1 : 0.35; } // 1.80.0: basınca geçilecek duruşu yazar
      $('bWpn').style.opacity = !mine.rangedMode && !(mine.ammo > 0) ? 0.4 : 1;
      $('bBash').style.opacity = mine.mounted || mine.rangedMode || !shUp ? 0.35 : 1; // 1.76.0: kalkansız itilmez
    }
    { // 1.36.4: Eylem düğmesi, masaüstü ipucu, burç tepesi yerleşimi
      const ac = mine && !mine.dead && siegeState.active ? siegeActCtx(mine) : null, ba = $('bAct'), ah = $('actHint');
      ba.classList.toggle('show', !!ac); ah.classList.toggle('show', !!ac);
      const lab = ac ? ac.lab : '';
      if (ba.dataset.l !== lab) { ba.dataset.l = lab; ba.textContent = lab; ah.textContent = lab ? 'E · ' + lab : ''; }
      const sc = innView && mine ? innSitCtx(mine) : null, sl = sc ? sc.lab : '', bs = $('bSit'), sh = $('sitHint'); // 1.50.0: handa ayrı Otur / Kalk düğmesi
      bs.classList.toggle('show', !!sc); sh.classList.toggle('show', !!sc);
      if (bs.dataset.l !== sl) { bs.dataset.l = sl; bs.textContent = sl; sh.textContent = sl ? 'F · ' + sl : ''; }
      document.body.classList.toggle('ontw', !!(mine && !mine.dead && siegeState.active && sgOnTowerTop(mine)));
    }
    hurtT = Math.max(0, hurtT - dt);
    $('hurt').style.opacity = hurtT * 1.6;
    // 1.2: savaş haritası ve diziliş penceresi
    const dep = deployT > 0 && gameState === 'battle';
    $('deployBox').classList.toggle('hidden', !dep);
    setBattlePhase(dep ? 'deploy' : 'fight');
    if (dep) {
      $('deployPlan').textContent = PLAN_TXT[ePlan] ? '🔭 Keşif: ' + PLAN_TXT[ePlan] : '';
    }
    renderBattleMap(); walkTags();
    stepRain(dt);
  } else {
    // Menü arka plan kamerası
    const a = clock * 0.08;
    const tx = Math.sin(a) * 45, tz = Math.cos(a) * 45, ty = H(tx, tz) + 26;
    if (cshadIM) cshadIM.visible = false;
    camera.position.set(tx, ty, tz);
    camera.lookAt(0, 2, 0);
  }

  if (shEvery > 1) renderer.shadowMap.needsUpdate = ++shN % shEvery === 0; // 1.45: gölge her karede değil, birkaç karede bir yenilenir
  if (OLC.on) olcCiz(); else renderer.render(scene, camera);
}

requestAnimationFrame(frame);
