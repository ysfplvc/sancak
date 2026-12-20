// ---------- 0.8.1: KARAR PENCERESİ, MENÜ VE KRALLIKLAR EKRANI ----------
let encKey = '', encResult = null, kingT = 0;
const L_TAUNT = ['Kesene bak, canına bakma! Ya altın ya kan!', 'Yolun sonu burası, yabancı.', 'Bu yoldan geçen bedelini öder.'];
function chooseEnc(c) {
  if (mode === 'client') send({ t: 'enc', c });
  else resolveEncounter(c);
  encKey = '';
  $('encModal').classList.add('hidden');
}
function renderEncounter() {
  const modal = $('encModal');
  capPrompt(); // 1.53.0: bekleyen esir kararı
  evPrompt(); // 1.54.0: bekleyen olay sorusu
  if (encResult && gameState === 'world') {
    if (encKey === 'res') return;
    encKey = 'res';
    $('encPic').classList.add('hidden');
    $('encTitle').textContent = 'SONUÇ';
    $('encText').textContent = encResult;
    $('encBtns').innerHTML = '';
    const b = document.createElement('button'); b.className = 'btn primary'; b.textContent = 'Tamam';
    b.onclick = () => { encResult = null; encKey = ''; modal.classList.add('hidden'); };
    $('encBtns').appendChild(b);
    modal.classList.remove('hidden');
    return;
  }
  const pd = worldState.pending;
  if (!pd || gameState !== 'world') { if (encKey) { encKey = ''; modal.classList.add('hidden'); } return; }
  const ms = mySlot();
  const key = [pd.kind, pd.id, pd.dec, ms, pd.chance, pd.leave, pd.neg, pd.bribe, pd.say, PL(ms).gold].join('_');
  if (key === encKey) return;
  encKey = key;
  const slots = encSlots(pd);
  $('encTitle').textContent = pd.att ? '⚔️ SALDIRI FIRSATI' : '⚠️ SALDIRIYA UĞRADIN';
  { // 1.52.0: karşıdakinin portresi — lord kendi zırhıyla, kervanbaşı, haydut başı
    const L = pd.kind === 'lord' && worldState.lords.find(l => l.id === pd.id), cv = pd.kind === 'caravan';
    $('encPic').classList.remove('hidden');
    $('encFace').textContent = L ? '🛡️' : cv ? '🐫' : '💀'; $('encWho').textContent = pd.name;
    $('encRole').textContent = L ? `Lord · ${KINGDOMS[L.k].n}` : cv ? 'Kervanbaşı' : pd.kind === 'hideout' ? 'Sığınak reisi' : 'Haydut başı';
    modal.classList.remove('hidden');
    talkPortrait('encPic', L ? lordSpec(L) : cv ? { k: 'cvx', t: 'civ', seed: 7 } : { k: 'b' + (pd.id % 6), t: pd.ePow > 400 ? 'inf3' : 'inf2', team: 1, seed: pd.id * 3 + 1 });
  }
  let txt = `“${pd.kind === 'lord' ? (pd.att ? 'Pusu mu bu?! Mızrakları kaldırın!' : 'Sonunda yakaladık seni!') : pd.kind === 'caravan' ? 'Muhafızlar, kervanı koruyun!' : pd.att ? 'Kim var orada?!' : L_TAUNT[(pd.id || 0) % L_TAUNT.length]}”\n${pd.eCount} asker · ⚡${pd.ePow}  —  sizin gücünüz ⚡${pd.myPow}\n`
    + (pd.att ? 'Seni henüz fark etmediler ya da kaçıyorlar.' : 'Seni kovalıyorlar ve yetiştiler.');
  { // 1.60.0: karşılaşma sohbeti
    const L = pd.kind === 'lord' && worldState.lords.find(l => l.id === pd.id);
    if (banditScared(pd)) txt += `\n\n💀 Haydut başı ordunu görünce yutkundu: "Dur, dur! Kan dökmeyelim. Al şu keseyi, yolumuza gidelim."`;
    else if (L) txt += `\n\n🛡️ ${L.n} (${perTag(L)}): "${perOf(L) === 'onurlu' ? 'Sancağını tanıyorum. Konuşacak mıyız, yoksa kılıçlar mı konuşacak?' : perOf(L) === 'acgozlu' ? 'Savaşın bedeli ağırdır. Belki başka bir yolu vardır…' : 'Karşımda durmaya cesaretin var demek.'}"`;
    if (pd.say) txt += '\n\n' + pd.say;
  }
  const dcv = (worldState.caravans || []).find(c => c.owner === ms && c.atk && (c.atk === 1 || (c.atk.kind === pd.kind && c.atk.id === pd.id)));
  if (dcv) txt += `\n🐫 ${dcv.name} saldırı altında! Vazgeçer ya da kaçarsan kervan soyulur.`; // 1.41
  const box = $('encBtns'); box.innerHTML = '';
  if (pd.dec !== ms) {
    txt += `\n\n⏳ ${names[pd.dec]} karar veriyor…`;
  } else {
    const add = (label, c, cls = 'btn', dis = false) => {
      const b = document.createElement('button'); b.className = cls; b.textContent = label; b.disabled = dis;
      b.onclick = () => chooseEnc(c); box.appendChild(b);
    };
    const canBattle = slots.includes(0);
    if (canBattle) add(pd.att ? '⚔️ Saldır' : '⚔️ Savaş', 'battle', 'btn primary');
    add('🎲 Askerlerini gönder (otomatik savaş)', 'auto', canBattle ? 'btn' : 'btn primary');
    { // 1.60.0: haraç ve müzakere
      const g = PL(ms).gold;
      if (banditScared(pd)) add(`🪙 Haracı al (+${tribTake(pd)}🪙), bırak gitsinler`, 'trib_take', 'btn info');
      else if (pd.kind === 'field') { const C = tribPay(pd); add(`💰 "Al bunu, yolumuzdan çekilin." Haraç öde (${C}🪙)`, 'trib_pay', 'btn', g < C); }
      if (pd.kind === 'lord') {
        add(pd.neg ? '🗣️ Müzakere reddedildi' : `🗣️ "Bugün kan dökmek zorunda değiliz." Müzakere et (şans %${negChance(pd)})`, 'neg', 'btn info', !!pd.neg);
        const C = lordBribe(pd); add(pd.bribe ? '💰 Altın reddedildi' : `💰 Savaşmamak için ${C}🪙 teklif et`, 'bribe', 'btn', !!pd.bribe || g < C);
      }
    }
    if (pd.att) add('↩️ Vazgeç', 'retreat');
    else {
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
$('btnTest').onclick = () => {
  if (mode === 'client') send({ t: 'partyAct', act: 'test' }); else handlePartyManage(0, 'test');
  if (mode === 'client') setTimeout(testLabel, 400); else testLabel();
};
$('bKillAll').onclick = () => { if (mode === 'client') send({ t: 'partyAct', act: 'killall' }); else handlePartyManage(0, 'killall'); };
$('btnGmResume').onclick = () => $('gameMenu').classList.add('hidden');
$('btnGmExit').onclick = () => { $('btnGmExit').disabled = true; exitToMenu(); };

function renderKingdoms() {
  const W = worldState, ms = mySlot(), ps = PL(ms);
  const sOf = o => SETTLEMENTS.filter(s => s.owner === o);
  const sum = o => { const a = sOf(o); return `${a.filter(s => s.type === 'city').length} şehir · ${a.filter(s => s.type === 'castle').length} kale · ${a.filter(s => s.type === 'village').length} köy`; };
  const seatList = o => sOf(o).filter(s => s.type !== 'village').map(s => (s.type === 'city' ? '🏛️ ' : '🏰 ') + s.name + (s.bs ? ' <span style="color:#fc8181">(kuşatmada)</span>' : '')).join(', ') || '<span style="opacity:.6">yok</span>';
  const ST = { siege: '🔥 kuşatıyor', raid: '🔥 yağmalıyor', march: '➡️ sefere çıktı', flee: '🏃 çekiliyor', home: '🏠 evine dönüyor', idle: '🏠 evinde, asker topluyor', chase: '⚔️ birini kovalıyor' };
  const row = (title, col, body) => `<div class="troop-row" style="display:block;border-left:4px solid ${col}"><div style="font-family:Cinzel,serif;font-weight:800;color:${col};font-size:15px">${title}</div>${body}</div>`;
  const inc = sOf(0).filter(s => s.type === 'city').length * SEAT_INC.city + sOf(0).filter(s => s.type === 'castle').length * SEAT_INC.castle;
  const mercTxt = s => {
    const p = PL(s);
    if (p.sworn) { const f = fiefsOf(s).map(x => x.name).join(', '); return `👑 ${KINGDOMS[p.sworn].n} vasalı · 🌾 tımar: ${f || 'yok'}`; }
    return p.merc ? `📜 ${KINGDOMS[p.merc].n} paralı askeri (${Math.ceil(p.mercT)} sn)` : 'bağımsız';
  };
  const myLords = W.lords.filter(l => l.k === 0).map(l => `<div style="font-size:12px">🛡️ <b>${l.n}</b>: ${l.dead ? 'ordusu dağıldı, toparlanıyor' : `${l.count !== undefined ? l.count : partyCount(l)} asker · ⚡${l.power} · ${ST[l.st] || ''}`}</div>`).join('');
  const canDip = W.realm && !ps.sworn;
  // 1.36.6: kendi hanen de kiminle savaşta olduğunu yazar (krallık ilan etmemiş olsan da): hanene savaş açanlar ve hükümdarının/işvereninin düşmanları
  const myWars = AI_KS.filter(k => W.kw[k] || hostileToPlayer(k, ms)), myPeace = AI_KS.filter(k => !myWars.includes(k));
  const myWarTxt = k => KINGDOMS[k].n + (W.kw[k] ? '' : ' <span style="opacity:.7">(' + (ps.sworn ? 'hükümdarının' : 'işvereninin') + ' savaşı)</span>');
  let h = row(`${flagImg(0)}${KINGDOMS[0].n} (siz)`, ownerCol(0),
    `<div style="font-size:12px">${sum(0)} · gelir ${inc}🪙 / gün</div>`
    + `<div style="font-size:12px;margin-top:3px">⚔️ Savaşta: ${myWars.length ? `<span style="color:#fc8181">${myWars.map(myWarTxt).join(', ')}</span>` : 'kimseyle'} · 🕊️ Barış: ${myPeace.map(k => KINGDOMS[k].n).join(', ') || '—'}</div>`
    + `<div style="font-size:12px;margin-top:3px">${seatList(0)}</div>`
    + `<div style="font-size:12px;margin-top:3px">${names[0]}: ${mercTxt(0)}${mode !== 'solo' ? ` · ${names[1]}: ${mercTxt(1)}` : ''}</div>`
    + (W.realm ? `<div style="margin-top:4px">${myLords || '<div style="font-size:12px;opacity:.7">Henüz vasal lordun yok. Kale ve şehirlerinden atayabilirsin.</div>'}</div>`
      : '<div style="font-size:12px;opacity:.75;margin-top:3px">Henüz krallık değil: bağımsızken bir kalende krallık ilan et ya da tımar kalende isyan et.</div>'));
  for (const k of AI_KS) {
    const fav = kFavor(ms, k);
    const rel = (ps.sworn === k ? '<span style="color:#68d391">👑 Hükümdarın</span>' : ps.merc === k ? '<span style="color:#68d391">📜 İşverenin</span>' : (hostileToPlayer(k, ms) ? '<span style="color:#fc8181">⚔️ Sana düşman</span>' : '<span style="opacity:.85">🤝 Tarafsız</span>'))
      + ` · itibarın <b style="color:${fav > 0 ? '#68d391' : (fav < 0 ? '#fc8181' : 'inherit')}">${fav > 0 ? '+' : ''}${fav}</b>`;
    const others = AI_KS.filter(o => o !== k);
    const wars = others.filter(o => atWar(k, o)).map(o => KINGDOMS[o].n);
    const peace = others.filter(o => !atWar(k, o)).map(o => KINGDOMS[o].n);
    const lords = W.lords.filter(l => l.k === k).map(l => {
      if (l.dead) return `<div style="font-size:12px;opacity:.6">🛡️ ${l.n}: ordusu dağıldı, toparlanıyor</div>`;
      const t = SETTLEMENTS.find(s => s.id === l.tgt);
      const st = (l.st === 'siege' || l.st === 'raid' || l.st === 'march') && t ? `${ST[l.st]} → ${t.name}` : (ST[l.st] || '');
      const r = lrel(ms, l.id);
      return `<div style="font-size:12px">🛡️ <b>${l.n}</b>: ${l.count !== undefined ? l.count : partyCount(l)} asker · ⚡${l.power} · ${st} · <span style="color:${r > 0 ? '#68d391' : (r < 0 ? '#fc8181' : 'inherit')}">❤️ ${r > 0 ? '+' : ''}${r}</span>${r >= 30 && hostileToPlayer(l.k, ms) ? ' (seni kovalamaz)' : ''}</div>`;
    }).join('');
    const fallen = !sOf(k).some(s => s.type !== 'village') && W.lords.filter(l => l.k === k).every(l => l.dead);
    const truce = (W.truce || [])[k] > 0 ? ` · 🕊️ ateşkes ${Math.ceil(W.truce[k])} sn` : '';
    const wsc = W.kw[k] ? warScore(k) : 0;
    const dip = !canDip || fallen ? '' : `<div style="display:flex;gap:6px;margin-top:6px;align-items:center;flex-wrap:wrap"><button class="btn xs" data-dipk="${k}">🤝 Diplomasi</button>`
      + (W.kw[k] ? `<span style="font-size:12px">Savaş durumu: <b style="color:${wsc > 0 ? '#68d391' : wsc < 0 ? '#fc8181' : 'inherit'}">${wsc > 0 ? '+' : ''}${wsc}</b>${(W.offer || [])[k] ? ' · ✉️ <b style="color:#f6e05e">barış teklifi var</b>' : ''}</span>` : '') + '</div>';
    h += row(flagImg(k) + KINGDOMS[k].n + (fallen ? ' (yıkıldı)' : ''), ownerCol(k),
      `<div style="font-size:12px">${rel} · ${sum(k)}${W.kw[k] ? ` · <span style="color:#fc8181">${KINGDOMS[0].n} ile savaşta</span>` : ''}${truce}</div>` + dip
      + `<div style="font-size:12px;margin-top:3px">👑 ${KINGS[k].n}${KING_PERS[KINGS[k].p] ? ` (${KING_PERS[KINGS[k].p].n}: ${KING_PERS[KINGS[k].p].d})` : ''} · ${kingSeat(k) ? kingSeat(k).name : 'tahtı yok'} · sana bakışı ${kingOpinion(ms, k)} · 🤝 güven ${(W.trust && W.trust[k] !== undefined) ? W.trust[k] : 50}/100${hasAlly(k) ? ' · 🤝 ittifak' : ''}${hasPact(k) ? ` · 📜 pakt ${Math.ceil(W.pact[k] - (W.day || 0))} gün` : ''}</div>`
      + `<div style="font-size:12px;margin-top:3px">⚔️ Savaşta: ${wars.join(', ') || 'kimseyle'} · 🕊️ Barış: ${peace.join(', ') || '—'}</div>`
      + `<div style="font-size:12px;margin-top:3px">${seatList(k)}</div><div style="margin-top:4px">${lords}</div>`);
  }
  $('kingBody').innerHTML = h;
}
$('btnKingdoms').onclick = () => { renderKingdoms(); kingT = clock; $('kingModal').classList.remove('hidden'); };
$('kingBody').addEventListener('click', e => {
  const b = e.target.closest('[data-dipk]'); if (!b) return;
  openDip(+b.dataset.dipk);
});
// 1.34: DİPLOMASİ EKRANI
let dipK = 0, dipT = 0, dipGoal = '';
function openDip(k) { dipK = k; dipGoal = ''; renderDip(); dipT = clock; $('dipModal').classList.remove('hidden'); }
$('btnCloseDip').onclick = () => { $('dipModal').classList.add('hidden'); dipK = 0; renderKingdoms(); };
function renderDip() {
  const W = worldState, k = dipK, ms = mySlot(), ps = PL(ms);
  if (!k) return;
  const bar = (v, lo, hi, txtL, txtR) => { const p = (v - lo) / (hi - lo) * 100; return `<div style="position:relative;height:12px;border-radius:6px;background:linear-gradient(90deg,#c53030,#4a4a4a 50%,#2f855a);margin:4px 0 2px"><div style="position:absolute;left:calc(${clamp(p, 0, 100)}% - 3px);top:-3px;width:6px;height:18px;border-radius:3px;background:#f6e05e;box-shadow:0 0 4px #000"></div></div><div style="display:flex;justify-content:space-between;font-size:10px;opacity:.7"><span>${txtL}</span><span>${txtR}</span></div>`; };
  const mp = Math.round(realmPower()), kp = Math.round(kingdomPower(k));
  const fav = kFavor(ms, k), op = kingOpinion(ms, k), tr = (W.trust && W.trust[k] !== undefined) ? W.trust[k] : 50;
  const kpInfo = KING_PERS[KINGS[k].p];
  const pactLeft = Math.max(0, Math.ceil(((W.pact || [])[k] || 0) - (W.day || 0)));
  const isAlly = hasAlly(k);
  $('dipTitle').innerHTML = `${flagImg(k)} ${KINGDOMS[k].n}`;
  let h = `<div style="font-size:12px">👑 ${KINGS[k].n}${kpInfo ? ` · <b>${kpInfo.n}</b> <span style="opacity:.75">(${kpInfo.d})</span>` : ''} · sana bakışı <b>${op}</b> · lordların itibarın <b>${fav > 0 ? '+' : ''}${fav}</b>${(W.truce || [])[k] > 0 ? ` · 🕊️ ateşkes ${Math.ceil(W.truce[k])} sn` : ''}${pactLeft > 0 ? ` · 📜 pakt ${pactLeft} gün` : ''}${isAlly ? ' · 🤝 ittifak' : ''}</div>`;
  h += `<div style="font-size:12px;margin-top:6px">🤝 Güven: <b>${tr}/100</b></div>` + bar(tr, 0, 100, 'güvensiz', 'güvenilir');
  h += `<div style="font-size:12px;margin-top:6px">⚖️ Güç dengesi: ${KINGDOMS[0].n} ⚡${mp} · ${KINGDOMS[k].n} ⚡${kp}</div>` + bar(mp / Math.max(1, mp + kp) * 2 - 1, -1, 1, 'onlar güçlü', 'biz güçlüyüz');
  const canDip = W.realm && !ps.sworn;
  if (!canDip) h += '<div style="font-size:12px;margin-top:8px;opacity:.8">Diplomasiyi yalnız kendi krallığının hükümdarı yürütebilir.</div>';
  const w = warRec(k);
  if (w) {
    const sc = warScore(k), T = Math.floor(w.t / 60);
    const tg = w.tg ? SETTLEMENTS.find(q => q.id === w.tg) : null;
    h += `<div class="troop-row" style="display:block;border-left:4px solid #fc8181;margin-top:8px"><div style="font-family:Cinzel,serif;font-weight:800;color:#fc8181">⚔️ SAVAŞTAYIZ · ${T} dk</div>`
      + `<div style="font-size:12px">Hedef: <b>${WAR_GOALS[w.g][0]}</b>${tg ? ` — ${tg.name} (${tg.owner === 0 ? '<span style="color:#68d391">alındı ✔</span>' : 'henüz onlarda'})` : ''} · <span style="opacity:.75">${WAR_GOALS[w.g][1]}</span></div>`
      + `<div style="font-size:12px;margin-top:4px">Savaş durumu: <b style="color:${sc > 0 ? '#68d391' : sc < 0 ? '#fc8181' : 'inherit'}">${sc > 0 ? '+' : ''}${sc}</b></div>` + bar(sc, -100, 100, 'kaybediyoruz', 'kazanıyoruz')
      + `<div style="font-size:12px;margin-top:4px">🗡️ Kazanılan meydan savaşı ${w.won} · kaybedilen ${w.lost} · 🏰 alınan yer puanı ${w.tk} · kaybedilen ${w.ls} · 🔥 yağmalanan köyümüz ${w.rr}</div></div>`;
    const o = (W.offer || [])[k];
    if (canDip && o) h += `<div class="troop-row" style="display:block;border-left:4px solid #f6e05e;margin-top:6px"><div style="font-size:13px">✉️ Elçileri bekliyor: <b>${o.g}🪙</b> haraç ödeyip barış istiyorlar (${Math.ceil(o.t)} sn).</div><button class="btn xs" style="margin-top:4px" data-dipa="offer">✔ Teklifi kabul et</button></div>`;
    if (canDip) {
      h += '<div style="font-family:Cinzel,serif;font-weight:800;margin-top:8px">🕊️ BARIŞ ŞARTLARI</div><div style="display:flex;flex-direction:column;gap:5px;margin-top:4px">';
      for (const t of peaceTerms(k)) h += `<button class="btn xs" style="text-align:left;${t.ok ? '' : 'opacity:.6'}" data-dipa="peace" data-dipx="${t.id}">${t.txt} · ${t.ok ? '<span style="color:#68d391">kabul ederler</span>' : '<span style="color:#fc8181">reddederler</span>'}</button>`;
      h += '</div>';
      if (W.dipCd[k] > 0) h += `<div style="font-size:11px;opacity:.7;margin-top:3px">Elçin yeni döndü: ${Math.ceil(W.dipCd[k])} sn sonra yeniden teklif edebilirsin.</div>`;
    }
  } else {
    h += `<div style="font-size:12px;margin-top:8px">🕊️ Barıştayız.${isAlly ? ' <span style="color:#68d391">🤝 İttifak</span>' : ''}${pactLeft > 0 ? ` <span style="color:#68d391">📜 Saldırmazlık paktı (${pactLeft} gün kaldı)</span>` : ''}</div>`;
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
        h += '<div style="font-family:Cinzel,serif;font-weight:800;margin-top:10px">📜 SALDIRMAZLIK PAKTI</div><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">';
        for (const [d, c] of [[30, 200], [60, 350], [90, 500]]) {
          const lowT = tr < 40, lowG = ps.gold < c, dis = lowT || lowG;
          const why = lowT ? 'güven < 40' : lowG ? 'yetersiz altın' : '';
          h += `<button class="btn xs" style="${dis ? 'opacity:.55' : ''}" ${dis ? 'disabled' : ''} data-dipa="pact" data-dipx="${d}">📜 ${d} gün (${c}🪙)${why ? ` · ${why}` : ''}</button>`;
        }
        h += '</div>';
      }
      h += '<div style="font-family:Cinzel,serif;font-weight:800;margin-top:10px">⚔️ SAVAŞ İLAN ET: HEDEF SEÇ</div><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">';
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
        if (isAlly) h += '<div style="font-size:11px;color:#fc8181;margin-top:3px">⚠️ İttifak sürüyor: bozarsan bu krallıkta güven −60, diğerlerinde −15 düşer.</div>';
        else if (pactLeft > 0) h += '<div style="font-size:11px;color:#fc8181;margin-top:3px">⚠️ Saldırmazlık paktı sürüyor: bozarsan bu krallıkta güven −40, diğerlerinde −10 düşer.</div>';
        else if ((W.truce || [])[k] > 0) h += '<div style="font-size:11px;color:#fc8181;margin-top:3px">⚠️ Ateşkes sürüyor: bozarsan bütün krallıklarda itibarın düşer.</div>';
      }
    }
  }
  $('dipBody').innerHTML = h;
}
$('dipBody').addEventListener('click', e => {
  const g = e.target.closest('[data-dipg]');
  if (g) { dipGoal = g.dataset.dipg; renderDip(); return; }
  const b = e.target.closest('[data-dipa]'); if (!b) return;
  const a = b.dataset.dipa, x = b.dataset.dipx;
  if (a === 'war') {
    const msg = (hasAlly(dipK) || hasPact(dipK))
      ? pactWarn(dipK)
      : `${KINGDOMS[dipK].n} krallığına savaş ilan edilecek. Emin misin?`;
    if (!confirm(msg)) return;
  }
  if (a === 'ally_end' && !confirm(`${KINGDOMS[dipK].n} ile ittifak sonlandırılacak (güven −15). Emin misin?`)) return;
  sendDip(a, dipK, x);
  setTimeout(() => { renderDip(); dipT = clock; }, 150);
});

// ---------- 1.0: İLK OYUN İPUÇLARI ----------
const TIPS = {
  w1: '🗺️ Haritaya <b>dokun</b>: birliğin oraya yürür. <b>Sürükle</b>: kamera döner. <b>İki parmak</b>: yakınlaşır. Alttaki 📜 satır sıradaki görevini gösterir.',
  w2: '🏡 Yerleşkenin yanındasın. Alttaki düğmelerle <b>gönüllü asker</b> topla. İlk hedef 10 asker. <b>Erzak</b> almayı unutma: erzak biterse moral düşer.',
  w3: '🌳 <b>Komutan & Birlik</b> düğmesinden askerlerini terfi ettirebilirsin. Savaştan sağ çıkan askerler deneyim toplar.',
  w4: '⚔️ Bir orduyla karşılaştın. <b>Saldır / Savaş</b>: savaşa kendin girersin. <b>Askerlerini gönder</b>: savaş kendiliğinden çözülür. <b>Kaç / Vazgeç</b>: savaştan kaçınırsın.',
  w5: '⭐ Seviye atladın! <b>Komutan & Birlik</b> ekranındaki komutan bölümünden puanını dağıt.',
  b1: '🕹️ <b>Savaş!</b> Sol üstteki ✌️/☝️ kontrolü değiştirir. <b>İki parmak:</b> sol çubuk yürütür, ekranın sağını kaydırınca bakarsın; saldırı düğmeleri sağ üstte. <b>Tek parmak:</b> sol çubuk hem yürütür hem döndürür, bakış hep önünde. 🎥 kamerayı yakın/uzak yapar. <b>SALDIR</b>: basılı tut, silah kalkar / yay gerilir; parmağını kaydırarak nişan al, bırakınca vur. İlk kaydırdığın yön vuruş yönünü seçer. Bilgisayarda: WASD, fare, V kamera.',
  b2: '📣 Savaştan önce 15 saniyelik kuş bakışı <b>diziliş</b> var: ekranı sürükleyerek gez, üstten grup seç (Piyade, Okçu, Atlı), araziye ya da haritaya dokun, grup oraya dizilir. Savaşta da her grubun kendi emri olur: <b>HÜCUM</b>, <b>TAKİP</b>, <b>TUT</b>, <b>DUVAR</b>, <b>KANAT</b>, <b>GERİ</b>. İlk savaşta HÜCUM yeterli.'
};
let tipsSeen = {};
try { tipsSeen = JSON.parse(localStorage.getItem('sancak-tips') || '{}'); } catch (e) { }
const tipQueue = [];
function tip(id) {
  if (!tutOn() || tipsSeen[id] || tipQueue.includes(id) || !TIPS[id]) return; // 1.57.0: öğretici kapalıysa ipucu da yok
  tipQueue.push(id);
  if (tipQueue.length === 1) showTip();
}
function showTip() {
  const id = tipQueue[0];
  if (!id) { $('tipBox').classList.add('hidden'); return; }
  $('tipText').innerHTML = TIPS[id];
  $('tipBox').classList.remove('hidden');
}
$('btnTipOk').onclick = () => {
  const id = tipQueue.shift();
  if (id) { tipsSeen[id] = 1; try { localStorage.setItem('sancak-tips', JSON.stringify(tipsSeen)); } catch (e) { } }
  showTip();
};
$('btnTutToggle').textContent = '📖 Öğretici: ' + (tutOn() ? 'Açık' : 'Kapalı');
$('btnTutToggle').onclick = () => { setTutPref(!tutOn()); showToast(tutOn() ? '📖 Öğretici ve ipuçları açık.' : '📖 Öğretici ve ipuçları kapalı.'); };
$('btnTipsReset').onclick = () => {
  tipsSeen = {}; try { localStorage.removeItem('sancak-tips'); } catch (e) { }
  showToast('🎓 İpuçları yeniden gösterilecek.');
};
function tutorialTick() {
  // Ekrana uymayan ipuçları sıradan çıkar (görülmüş sayılmaz, sonra yeniden gelir)
  const pre = gameState === 'battle' ? 'b' : 'w';
  if (tipQueue.length && tipQueue[0][0] !== pre) { const keep = tipQueue.filter(x => x[0] === pre); tipQueue.length = 0; tipQueue.push(...keep); showTip(); }
  if (gameState === 'world') {
    tip('w1');
    if (!$('settlementPanel').classList.contains('hidden')) tip('w2');
    const me = PL(mySlot()), p = worldState.parties[mySlot()];
    if (p && partyCount(p) >= 5) tip('w3');
    if (!$('encModal').classList.contains('hidden')) tip('w4');
    if (me && me.pts > 0) tip('w5');
  } else if (gameState === 'battle') { tip('b1'); tip('b2'); }
}

// ---------- MÜZİK (WebAudio ile üretilir) ----------
// 1.47.14: yeni müzik. Rastgele dolaşan ezgi yerine 4 akorluk düzen (Re minör: i - VII - VI - V) ve elle yazılmış ezgi kalıpları;
// ud benzeri telli (iki sesli, parlaklığı sönen), yumuşak akor dokusu, bas ve def (düm-tek). Gezintide/haritada sakin, savaşta hızlı ve davullu.
const MUS = { on: localStorage.getItem('sancak-music') !== '0', gain: null, t: 0, step: 0, bar: 0, timer: 0, noise: null };
const MSC = [0, 2, 3, 5, 7, 8, 10]; // Re doğal minör
const MPROG = [0, 6, 5, 4]; // akor kökleri (dizi derecesi): Re, Do, Si bemol, La
const MMOT = [ // [derece (akor köküne göre), vuruş]
  [[4, 1], [3, 0.5], [2, 0.5], [3, 1], [4, 1]], [[2, 0.5], [3, 0.5], [4, 1], [6, 1], [4, 1]], [[7, 1.5], [6, 0.5], [4, 1], [2, 1]],
  [[4, 0.5], [3, 0.5], [2, 1], [1, 1], [0, 1]], [[0, 1], [2, 1], [4, 0.5], [3, 0.5], [2, 1]], [[4, 2], [2, 1], [3, 1]],
  [[2, 1], [4, 0.5], [5, 0.5], [4, 1], [2, 1]], [[0, 1.5], [1, 0.5], [2, 1], [0, 1]]];
const MPHR = [[0, 1, 2, 3], [0, 4, 5, 7], [6, 1, 2, 3], [4, 6, 5, 7]]; // 4 ölçülük cümleler, sırayla döner
const mFreq = (d, oct = 0) => 146.83 * Math.pow(2, (MSC[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7)) / 12 + oct);
function musicStart() {
  if (!MUS.on || !actx || MUS.gain) return;
  const now = actx.currentTime;
  MUS.gain = actx.createGain(); MUS.gain.gain.setValueAtTime(0, now); MUS.gain.gain.linearRampToValueAtTime(0.085, now + 3);
  MUS.gain.connect(actx.destination);
  if (!MUS.noise) { const n = actx.sampleRate * 0.3, bf = actx.createBuffer(1, n, actx.sampleRate), d = bf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; MUS.noise = bf; }
  MUS.t = now + 0.4; MUS.step = 0; MUS.bar = 0;
  MUS.timer = setInterval(musicSched, 200);
}
function musicStop() {
  if (!MUS.gain || !actx) return;
  clearInterval(MUS.timer);
  const g = MUS.gain, now = actx.currentTime;
  MUS.gain = null;
  g.gain.cancelScheduledValues(now); g.gain.setValueAtTime(g.gain.value, now); g.gain.linearRampToValueAtTime(0, now + 0.6);
  setTimeout(() => g.disconnect(), 3000);
}
function musPluck(t, f, dur, v) { // ud benzeri: parlak vuruş, hızla yumuşar
  const g = actx.createGain(), lp = actx.createBiquadFilter(), end = t + Math.min(1.6, dur * 1.3 + 0.25);
  lp.type = 'lowpass'; lp.frequency.setValueAtTime(3200, t); lp.frequency.exponentialRampToValueAtTime(700, t + 0.35); lp.Q.value = 1.5;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0008, end);
  for (const [type, det, k] of [['sawtooth', 0, 0.55], ['triangle', 5, 0.8]]) { const o = actx.createOscillator(), og = actx.createGain(); o.type = type; o.frequency.value = f; o.detune.value = det; og.gain.value = k; o.connect(og); og.connect(lp); o.start(t); o.stop(end + 0.05); }
  lp.connect(g); g.connect(MUS.gain);
}
function musPad(t, len, root, v) { // akor dokusu: yavaş girer, yavaş söner
  const g = actx.createGain(), lp = actx.createBiquadFilter(), end = t + len;
  lp.type = 'lowpass'; lp.frequency.value = 900;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + Math.min(1.2, len * 0.4)); g.gain.setValueAtTime(v, end - Math.min(0.8, len * 0.25)); g.gain.linearRampToValueAtTime(0.0001, end);
  for (const d of [root, root + 2, root + 4]) { const o = actx.createOscillator(); o.type = 'triangle'; o.frequency.value = mFreq(d, -1); o.connect(lp); o.start(t); o.stop(end + 0.05); }
  lp.connect(g); g.connect(MUS.gain);
}
function musBass(t, f, v, dur) {
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = 'sine'; o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(MUS.gain); o.start(t); o.stop(t + dur + 0.05);
}
function musDef(t, low, v) { // def: "düm" (pes, tok) ya da "tek" (kenar, kuru)
  if (low) {
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(105, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.25);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
    o.connect(g); g.connect(MUS.gain); o.start(t); o.stop(t + 0.4);
  }
  const n = actx.createBufferSource(), bp = actx.createBiquadFilter(), g = actx.createGain();
  n.buffer = MUS.noise; bp.type = 'bandpass'; bp.frequency.value = low ? 900 : 2300; bp.Q.value = 1.2;
  g.gain.setValueAtTime(v * (low ? 0.25 : 0.55), t); g.gain.exponentialRampToValueAtTime(0.001, t + (low ? 0.12 : 0.07));
  n.connect(bp); bp.connect(g); g.connect(MUS.gain); n.start(t); n.stop(t + 0.15);
}
function musicSched() {
  if (!MUS.gain || !actx) return;
  const battle = gameState === 'battle' && !siegeState.walk, beat = battle ? 0.5 : 0.75, e8 = beat / 2;
  if (MUS.t < actx.currentTime) MUS.t = actx.currentTime + 0.05;
  while (MUS.t < actx.currentTime + 0.7) {
    const t = MUS.t, k = MUS.step % 8; // ölçü: 4 vuruş = 8 sekizlik
    if (k === 0) { // yeni ölçü: akor, bas ve ezgi kalıbı bütünüyle zamanlanır
      const b = MUS.bar++, root = MPROG[b % 4], mot = MMOT[MPHR[Math.floor(b / 4) % MPHR.length][b % 4]];
      musPad(t, beat * 4 + 0.3, root, battle ? 0.035 : 0.055);
      let tt = t; for (const [d, len] of mot) { musPluck(tt, mFreq(root + d, 0), len * beat, battle ? 0.34 : 0.28); tt += len * beat; }
    }
    if (battle) { // savaş: düm . tek tek düm . tek . ; bas sekizliklerle
      if (k === 0 || k === 4) musDef(t, 1, 0.9); if (k === 2 || k === 3 || k === 6) musDef(t, 0, 0.6);
      if (k % 2 === 0) musBass(t, mFreq(MPROG[(MUS.bar - 1) % 4] + (k === 4 ? 4 : 0), -2), 0.5, e8 * 1.6);
    } else { // sakin: ölçü başında düm, üçüncü vuruşta hafif tek; bas vuruş 1 ve 3
      if (k === 0) musDef(t, 1, 0.55); if (k === 5) musDef(t, 0, 0.3);
      if (k === 0 || k === 4) musBass(t, mFreq(MPROG[(MUS.bar - 1) % 4] + (k === 4 ? 4 : 0), -2), 0.38, beat * 1.6);
    }
    MUS.step++; MUS.t += e8;
  }
}
function setMusic(on) {
  MUS.on = on;
  try { localStorage.setItem('sancak-music', on ? '1' : '0'); } catch (e) { }
  if (on) { audio(); musicStart(); } else musicStop();
  $('btnMusic').textContent = `🎵 Müzik: ${on ? 'Açık' : 'Kapalı'}`;
}
$('btnMusic').textContent = `🎵 Müzik: ${MUS.on ? 'Açık' : 'Kapalı'}`;
$('btnMusic').onclick = () => setMusic(!MUS.on);

// ---------- 1.0: ANA EKRANA EKLE (PWA) ----------
let installEvt = null;
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (!standalone) $('btnInstall').classList.remove('hidden'); });
if (isIOS && !standalone) $('btnInstall').classList.remove('hidden');
$('btnInstall').onclick = async () => {
  if (installEvt) { installEvt.prompt(); try { await installEvt.userChoice; } catch (e) { } installEvt = null; $('btnInstall').classList.add('hidden'); }
  else alert('iPhone / iPad: Safari\'de alttaki Paylaş (□↑) düğmesine dokun, ardından "Ana Ekrana Ekle"yi seç.');
};
window.addEventListener('appinstalled', () => $('btnInstall').classList.add('hidden'));
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
$('btnCloseKing').onclick = () => $('kingModal').classList.add('hidden');

function updateTopHud() {
  if (gameState === 'menu' || gameState === 'lobby') return;
  tutorialTick(); tutTick(0.5);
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
      if (af) showToast('🤺 Arena: tahta talim silahıyla dövüş, kimse ölmez. Çıkmak için 🏃 ÇEKİL (arena önüne döner)', 4500);
    }
  }
  if (bfOn) {
    const t = `${isSiegeMode ? (siegeState.walk ? (arenaUI ? '🤺 Arena Dövüşü' : '🚶 Gezinti') : '🏰 Kuşatma') : BF_N[BF.k]} · ${WX_N[BF.w]}` + (waveInfo[0] || waveInfo[1] ? ` · Yedek 🟦${waveInfo[0]} 🟥${waveInfo[1]}` : '');
    if (bfEl.textContent !== t) bfEl.textContent = t;
  }
  const me = PL(mySlot());
  if (gameState === 'world') updateStatBar(me);
  renderQuestLine();
  renderEncounter();
  if (!$('kingModal').classList.contains('hidden') && $('dipModal').classList.contains('hidden') && clock - kingT > 1) { kingT = clock; renderKingdoms(); }
  if (!$('dipModal').classList.contains('hidden') && clock - dipT > 1) { dipT = clock; renderDip(); }
  if (talkUI) { if (worldState.pending) closeTalk(); else if (clock - talkT > 0.4) { talkT = clock; renderTalk(); } }
  $('btnCamFocus').classList.toggle('primary', !!camAt);
  $('compassIco').style.transform = `rotate(${(worldYaw * 180 / Math.PI).toFixed(1)}deg)`;
  const cap = me.captive > 0;
  $('captiveBox').classList.toggle('hidden', !cap || gameState !== 'world');
  if (cap) $('captiveTime').textContent = Math.ceil(me.captive);
}

// 1.36.7: kare hızı sayacı ve sol üst gösterge yerleşimi (yarım saniyede bir)
let fpsN = 0, fpsT0 = 0;
function perfTick(now) {
  fpsN++;
  if (now - fpsT0 < 500) return;
  const f = fpsT0 ? Math.round(fpsN * 1000 / (now - fpsT0)) : 0;
  fpsN = 0; fpsT0 = now;
  const t = $('fpsTxt');
  if (f) { t.textContent = f + ' FPS'; t.style.color = f >= 50 ? '#9ae6b4' : f >= 30 ? '#f6e05e' : '#fc8181'; }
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
  const obs = ['topbar', 'siegeBar', 'minimapWrap', 'bCam', 'bCtl', 'bmap'].map(rect).filter(Boolean);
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
  lastDraw = now;
  lastFrameAt = performance.now();
  perfTick(now);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  clock += dt;
  rdx *= Math.exp(-dt * 12);
  rdy *= Math.exp(-dt * 12);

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
      px = clamp(px, T.x - T.w / 2 + 0.7 + m * 0.2, T.x + T.w / 2 - 0.7 - m * 0.2);
      const lzc = clamp(pz * sw, T.z - T.d / 2 + 0.7 + m * 0.2, T.z + T.d / 2 - 0.7 - m * 0.2); pz = lzc * sw;
      py = clamp(py, fy + 0.5, H(tx, tz) + T.h - 0.3);
      cx = px; cy = py; cz = pz; dist = Math.hypot(cx - tx, cz - tz); camDistS = Math.max(0.6, dist);
    } else {
      if (siegeState.active) { // 1.36.1: kamera sur, kule ya da evin içine girmez; önüne yaklaşır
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
      const fv = 60 - 10 * dr * dr;
      if (Math.abs(camera.fov - fv) > 0.05) { camera.fov = lerp(camera.fov, fv, Math.min(1, dt * (dr ? 5 : 12))); camera.updateProjectionMatrix(); }
      // 1.36.1: tam gerili yay uzun tutulursa kol yorulur: nişan titrer, titreme giderek büyür
      fullT = dr >= 1 ? fullT + dt : 0; trT += dt;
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
      if (S.walk) { pct = 100; txt = `🚶 ${(worldState.activeEncounter || {}).name || 'Kale'}: gezinti · surlara taş merdivenlerden çık · 🏃 ÇEKİL ile çık`; }
      else if (S.def) {
        if (over) txt = '💥 Düşman avluya girdi! Onları geri püskürt!';
        else if (S.meth === 'lad') txt = '🪜 Düşman merdivenlerle surlara tırmanıyor! Merdiven diplerini tut.';
        else if (S.meth === 'tow') { txt = S.towOn ? '🗼 Kule surlara dayandı! Köprünün ucunu tut!' : '🗼 Kuşatma kulesi yaklaşıyor — okçular, iticileri vurun!'; pct = P(14.6 - S.towZ, 22.6); }
        else if (S.meth === 'cat') { pct = P(S.brHp, S.brMax); txt = `🪨 Mancınık suru dövüyor — sur sağlığı %${pct}`; }
        else txt = `🐏 Koçbaşı kapıda — kapı sağlığı %${pct}`;
      } else if (over || ulist.some(u => !u.dead && u.team === 0 && u.z > SG.WZ + SG.WT && !u.onWall && !u.stair)) {
        if (S.inner && !S.igOpen) { pct = P(S.igHp, S.igMax); txt = `🚪 Surlar aşıldı! İç kapı sağlığı %${pct} — iç surdaki okçulara dikkat`; }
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
    if (mine) {
      $('hpfill').style.width = Math.max(0, mine.hp / mine.max * 100) + '%';
      const wsl = PL(mySlot()).wsel, wpnTxt = mine.arena ? (wsl === 'sp' ? '🪵 Talim sopası' : '🪵 Talim kılıcı') : mine.onBal ? '🎯 Balista' : mine.rangedMode ? (((PL(mySlot()).eq || {}).b === 'b4') ? '🎯 Ağır Arbalet' : '🏹 Yay') : wsl === 'w2' ? '⚔️ Çift elli kılıç' : wsl === 'sp' ? (mine.mounted ? '🏇 Kargı' : '🔱 Mızrak') : '🗡️ Kılıç'; // 1.10
      const sta = mine.sta ?? 100;
      $('stafill').style.width = Math.max(0, sta) + '%';
      $('stafill').classList.toggle('low', sta < STA_ATK);
      $('meinfo').textContent = mine.dead
        ? 'Yaralandın, savaşı izliyorsun'
        : mine.arena ? `${wpnTxt} · ${mine.kd || mine.kdT > 0 ? 'Bayıldın!' : 'Hasar bayıltır, ölüm yok'}`
        : `${wpnTxt} · ${mine.mounted ? 'Atlı' : 'Yaya'} · 🏹 ${mine.ammo ?? 0} ok`;
      $('bMnt').textContent = mine.mounted ? 'İN' : 'AT';
      $('bWpn').textContent = mine.rangedMode ? 'KILIÇ' : 'YAY';
      $('bWpn').style.opacity = !mine.rangedMode && !(mine.ammo > 0) ? 0.4 : 1;
      $('bBash').style.opacity = mine.mounted || mine.rangedMode ? 0.35 : 1;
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
    renderBattleMap();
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
  renderer.render(scene, camera);
}

requestAnimationFrame(frame);
