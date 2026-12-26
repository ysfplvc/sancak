// ---------- 1.93.0: ESİR ASKERLER ----------
// Kazanılan savaşta düşen düşmanların yaklaşık beşte biri esir alınır. ps.esr = [[krallık (0: haydut), asker türü, sayı], ...]
// Üç yol: serbest bırak (o krallığın lordları seni daha iyi anar), handa sat, saflarına kat (moral düşer, ilk 5 gün kaçabilirler).
// Esirler erzak yer (iki esir bir asker kadar) ve orduyu yavaşlatır. En çok birliğinin yarısı kadar esir taşırsın.
const ESR_ORAN = 0.2, ESR_FIYAT = [0, 2, 4, 6, 9, 12], ESR_GUN = 5, ESR_KAC = 0.07, ESR_REL = 5; // ESR_REL: kaç serbest bırakma +1 ilişki eder
const esrN = ps => (ps.esr || []).reduce((a, e) => a + e[2], 0);
const esrCap = slot => Math.floor(partyCount(worldState.parties[slot]) / 2);
const esrTier = k => clamp((TROOP_TYPES[k] || {}).tier || 1, 1, 5);
const esrFiyat = k => ESR_FIYAT[esrTier(k)];
const esrYer = k => k > 0 && KINGDOMS[k] ? KINGDOMS[k].n : 'Haydut';
const esrSpd = slot => { const n = esrN(PL(slot)), p = worldState.parties[slot]; return n && p ? 1 - Math.min(0.1, 0.2 * n / Math.max(1, partyCount(p))) : 1; };
const esrMouth = ps => esrN(ps) * 0.5;
function esrAdd(ps, k, key, n) { const L = ps.esr || (ps.esr = []), e = L.find(x => x[0] === k && x[1] === key); if (e) e[2] += n; else L.push([k, key, n]); }
// Handa satış: gezintide ya da kapısı sana açık bir şehrin / kalenin girişinde
function esrInn(slot) {
  if (siegeState.walk) return !siegeState.koy;
  const p = worldState.parties[slot]; if (gameState !== 'world' || !p) return false;
  return SETTLEMENTS.some(s => s.type !== 'village' && canEnter(slot, s) && (p.inS === s.id + 1 || nearEntrance(p, s)));
}
// Savaş biterken, düşman birliği dağılmadan önce çağrılır: düşenler ve kimin askeri oldukları
function esrFallen(enc) {
  if (!enc || !enc.orig) return null;
  const surv = encSurvivors(enc) || {}, r = [];
  for (const k of ALL_TROOP_KEYS) for (let i = Math.max(0, (enc.orig[k] || 0) - (surv[k] || 0)); i > 0; i--) r.push(k);
  if (!r.length) return null;
  const t = enc.kind === 'siege' ? (SETTLEMENTS.find(s => s.id === enc.targetId) || {}).owner : enc.kind === 'lord' ? (worldState.lords.find(l => l.id === enc.targetId) || {}).k : enc.kind === 'caravan' ? (encTarget('caravan', enc.targetId) || {}).k : 0;
  return { k: t > 0 ? t : 0, r };
}
// Esirleri savaşa katılanlara bölüştürür; [oyuncu] = [alınan, yer olmadığı için bırakılan]
function esrTake(F, slots) {
  const out = {}; for (const s of slots) out[s] = [0, 0];
  if (!F || !slots.length) return out;
  let n = Math.floor(F.r.length * ESR_ORAN + Math.random());
  for (let i = 0; i < n; i++) {
    const key = F.r.splice(Math.floor(Math.random() * F.r.length), 1)[0], s = slots[i % slots.length], ps = PL(s);
    if (esrN(ps) < esrCap(s)) { esrAdd(ps, F.k, key, 1); out[s][0]++; } else out[s][1]++;
  }
  return out;
}
const esrLost = slot => { const ps = PL(slot), n = esrN(ps); ps.esr = []; return n; };
// Her gün: birliğin yarısını aşan esirlerin bir kısmı kaçar; yeni katılanlar ilk günlerde kaçabilir
function esrDay() {
  for (const p of worldState.parties) {
    const s = p.slot, ps = PL(s);
    if (ps.captive > 0 || (mode === 'solo' && s === 1)) continue;
    let over = Math.ceil(Math.max(0, esrN(ps) - esrCap(s)) / 2), gone = 0;
    while (over-- > 0 && ps.esr.length) { const e = ps.esr[Math.floor(Math.random() * ps.esr.length)]; e[2]--; gone++; ps.esr = ps.esr.filter(x => x[2] > 0); }
    if (gone) ev(['k', `⛓️ ${names[s]}: başlarında yeterli asker yok, ${gone} esir kaçtı.`]);
    let fled = 0;
    for (const e of ps.esf || []) { // [tür, sayı, kalan gün]
      for (let i = e[1]; i > 0; i--) if (Math.random() < ESR_KAC) { e[1]--; if ((p.roster[e[0]] || 0) > 0 && partyCount(p) > 1) { p.roster[e[0]]--; fled++; } }
      e[2]--;
    }
    ps.esf = (ps.esf || []).filter(e => e[1] > 0 && e[2] > 0);
    if (fled) { pruneTxp(p); ev(['k', `🏃 ${names[s]}: saflarına kattığın eski esirlerden ${fled} asker gece kaçtı.`]); }
  }
}
// Pencereden gelen istek (handlePartyManage 'es_'): b serbest, s sat, k kat · arg: krallık:tür:sayı ya da 'hep'
function esrAct(slot, a) {
  if (gameState !== 'world' && !siegeState.walk) return;
  const [op, arg] = [a[0], a.slice(2)], ps = PL(slot), p = worldState.parties[slot]; if (!p || ps.captive > 0) return;
  const [k0, key, n0] = arg.split(':'), L = (ps.esr || []).filter(e => arg === 'hep' || (e[0] === +k0 && e[1] === key)), lim = arg === 'hep' ? 1e9 : Math.max(1, Math.floor(+n0) || 1);
  const note = t => ev(['k', t]); let n = 0, g = 0;
  if (!L.length || !'bsk'.includes(op)) return;
  if (op === 's' && !esrInn(slot)) return note('🍺 Esirler şehir ya da kaledeki handa satılır.');
  for (const e of L) {
    let m = Math.min(e[2], lim); if (op === 'k') m = Math.min(m, partyCap(slot) - partyCount(p)); if (m <= 0) continue;
    e[2] -= m; n += m;
    if (op === 's') g += m * esrFiyat(e[1]);
    else if (op === 'k') { p.roster[e[1]] = (p.roster[e[1]] || 0) + m; (ps.esf || (ps.esf = [])).push([e[1], m, ESR_GUN]); }
    else if (e[0] > 0) { const c = ps.esg || (ps.esg = {}); c[e[0]] = (c[e[0]] || 0) + m; const up = Math.floor(c[e[0]] / ESR_REL); if (up) { c[e[0]] -= up * ESR_REL; addKRel(slot, e[0], up); note(`🤝 ${KINGDOMS[e[0]].n}: serbest bıraktığın askerler evlerine döndü. İlişki +${up}.`); } }
  }
  ps.esr = ps.esr.filter(e => e[2] > 0);
  if (!n) return note('👥 Birliğinde yer yok.');
  if (op === 's') { ps.gold += g; note(`⛓️ ${names[slot]}: ${n} esir satıldı, +${g}🪙.`); cmpMood(slot, 'esr'); }
  else if (op === 'k') { const d = -pkMor(slot, -Math.min(12, n)); ps.morale = Math.max(10, ps.morale - d); note(`⛓️ ${names[slot]}: ${n} esir saflarına katıldı. Moral −${d}.`); }
  else note(`🕊️ ${names[slot]}: ${n} esir serbest bırakıldı.`);
  if (op === 'b' && n >= 3) cmpMood(slot, 'zay'); // 1.98.0
}
function renderEsr() {
  const sl = mySlot(), ps = PL(sl), p = worldState.parties[sl], n = esrN(ps), inn = mode === 'client' ? true : esrInn(sl), room = partyCap(sl) - partyCount(p); // misafirde yer denetimini ev sahibi yapar
  $('esrSub').textContent = `Esir: ${n} / ${esrCap(sl)} · Birlik: ${partyCount(p)} / ${partyCap(sl)}`;
  const b = (op, arg, t, c = '', off = false) => `<button class="btn xs ${c}" data-es="${op}_${arg}"${off ? ' disabled' : ''}>${t}</button>`;
  const top = (ps.esr || []).reduce((a, e) => a + e[2] * esrFiyat(e[1]), 0);
  let h = '';
  for (const [k, key, c] of (ps.esr || []).slice().sort((a, b) => esrTier(b[1]) - esrTier(a[1]))) {
    const T = TROOP_TYPES[key]; if (!T) continue; const a = `${k}:${key}:`;
    h += `<div class="list-row esr-r"><div class="rh"><span><b>${T.name}</b> <span class="g">x${c}</span><br><small>${esrYer(k)} · satış ${esrFiyat(key)}🪙</small></span></div><div class="esr-b">${b('b', a + 1, 'Serbest bırak')}${b('s', a + 1, 'Sat', '', !inn)}${b('k', a + 1, 'Saflarına kat', 'primary', room < 1)}</div></div>`;
  }
  if (n > 1) h += `<div class="list-row esr-r"><div class="rh"><b>Hepsi (${n})</b></div><div class="esr-b">${b('b', 'hep', 'Serbest bırak')}${b('s', 'hep', `Sat (${top}🪙)`, '', !inn)}${b('k', 'hep', 'Saflarına kat', 'primary', room < 1)}</div></div>`;
  $('esrList').innerHTML = h || '<p class="sub">Şu an esirin yok. Kazandığın savaşlarda düşenlerin bir kısmı esir alınır.</p>';
  $('esrNote').textContent = (inn ? '' : 'Satmak için bir şehir ya da kalenin hanına git. ') + `Esirler erzak yer ve orduyu yavaşlatır. Saflarına kattıkların morali düşürür, ilk ${ESR_GUN} gün kaçabilirler.`;
}
function openEsr() { renderEsr(); openModal('esrModal'); }
window.openEsr = openEsr;
xKoy('esrModal');
$('esrList').addEventListener('click', e => {
  const b = e.target.closest('[data-es]'); if (!b || b.disabled) return; const a = b.dataset.es, act = 'es_' + a;
  const go = () => { if (mode === 'client') send({ t: 'partyAct', act }); else handlePartyManage(0, act); const r = () => { renderEsr(); if (!$('partyModal').classList.contains('hidden')) renderPartyModal(); if (venueOpen) renderVenue(); }; if (mode === 'client') setTimeout(r, 350); else r(); };
  if (!a.endsWith('hep')) return go();
  onay(a[0] === 's' ? 'Bütün esirler satılsın mı?' : a[0] === 'k' ? 'Bütün esirler saflarına katılsın mı? Moral düşer.' : 'Bütün esirler serbest bırakılsın mı?', go, { t: 'Esirler', y: a[0] === 's' ? 'Sat' : a[0] === 'k' ? 'Kat' : 'Bırak' });
});
