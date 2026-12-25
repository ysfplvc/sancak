// ---------- 1.81.0: GARNİZON, BEY ATAMA VE BAĞIŞ PENCERELERİ ----------
// Tek pencere, üç kullanım: { m: 'gar', s } kendi garnizonun · { m: 'don', L } lorda asker bağışı · { m: 'bey', s } bey atama
const BR_IC = { inf: '🛡️', rng: '🏹', cav: '🐎' }, BR_N = { inf: 'Piyade', rng: 'Okçu', cav: 'Atlı' };
let gwUI = null, gwF = '', gwSig = '', gwTm = 0;
const troopShort = k => TROOP_TYPES[k].name.replace(/^\d\. Sv\. /, '');
function gwOpen(o) {
  let m = $('garModal');
  if (!m) {
    m = document.createElement('div'); m.id = 'garModal'; m.className = 'screen hidden'; m.style.zIndex = '47';
    m.innerHTML = `<div class="card wide gw"><div class="gw-h"><b id="gwT"></b><small id="gwS"></small><span id="gwF"></span><button class="btn xbtn" id="gwX">✕</button></div><div class="gw-t" id="gwTop"></div><div class="gw-l" id="gwL"></div></div>`;
    document.body.appendChild(m); $('gwX').onclick = () => { const L = gwUI && gwUI.m === 'don' && gwUI.L; gwClose(); if (L) { openTalk('L', L.id); } };
    m.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) gwAct(b.dataset.a, b.dataset.q); });
    $('gwF').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (b) { gwF = b.dataset.f; gwSig = ''; gwRender(); } });
  }
  if (o.m === 'don') o.sel = {}; // bağış için seçilen askerler
  gwUI = o; gwF = ''; gwSig = ''; m.classList.remove('hidden'); gwRender(); clearInterval(gwTm); gwTm = setInterval(gwRender, 400);
}
function gwClose() { gwUI = null; clearInterval(gwTm); const m = $('garModal'); if (m) m.classList.add('hidden'); }
function gwAct(a, q) {
  if (!gwUI) return;
  if (q) return onay(q, () => gwAct(a));
  if (gwUI.m === 'don') { // seçim yalnız ekranda tutulur; "Bağışla" deyince hepsi birden gider
    const { L, sel } = gwUI, R = worldState.parties[mySlot()].roster, [m, k, x] = a.split(':');
    if (m === 'give') { const l = Object.keys(sel).filter(q => sel[q] > 0).map(q => q + '=' + sel[q]).join(); if (!l) return; gwClose(); openTalk('L', L.id); return sendTalk('ds:' + l); }
    const n = parseInt(x) | 0, room = partyCount(worldState.parties[mySlot()]) - 1 - rosterTotal(sel);
    sel[k] = clamp((sel[k] || 0) + Math.min(n, room), 0, R[k] || 0); gwSig = ''; return gwRender();
  }
  sendSettleAction(gwUI.s.id, a); if (gwUI.m === 'bey') return gwClose();
  setTimeout(() => { gwSig = ''; gwRender(); }, mode === 'client' ? 150 : 0);
}
function gwRender() {
  if (!gwUI) return;
  const ms = mySlot(), p = worldState.parties[ms], ps = PL(ms), w = gwUI, don = w.m === 'don';
  if (don) { w.L = worldState.lords.find(l => l.id === w.L.id); if (!w.L || w.L.dead) return gwClose(); }
  if (gameState !== 'world' || worldState.pending) return gwClose();
  if (w.m === 'bey') return gwBey(w.s, ms);
  const s = w.s, L = w.L, take = don || canTakeGar(ms, s), B = don ? L : beyOf(s);
  if (!don && !canGiveGar(ms, s)) return gwClose();
  if (don) { if (donTroopLeft(ms, L) <= 0) return gwClose(); for (const k in w.sel) w.sel[k] = Math.min(w.sel[k], p.roster[k] || 0); }
  const G = don ? w.sel : s.gar || {}, X = don ? {} : s.gtx || {}, sn = don ? rosterTotal(G) : 0, R = don ? Object.fromEntries(ALL_TROOP_KEYS.map(k => [k, (p.roster[k] || 0) - (G[k] || 0)])) : p.roster, cap = don ? 1e9 : partyCap(ms), n = partyCount(p) - sn, gn = don ? (L.count !== undefined ? L.count : partyCount(L)) : rosterTotal(G);
  const sig = JSON.stringify([R, G, X, cap, ps.gold, gwF, gn, don ? [lrel(ms, L.id), donTroopLeft(ms, L), L.power] : take]); if (sig === gwSig) return; gwSig = sig;
  $('gwT').textContent = don ? `${L.n} · Asker bağışı` : `${s.name} · Garnizon`;
  $('gwS').textContent = don ? `bugün ${donTroopLeft(ms, L)} hak · 3+ asker +1, 6+ +2, 10+ +3` : take ? '' : B ? `Bey: ${B.n} · yalnız asker bırakabilirsin` : 'Yalnız asker bırakabilirsin';
  $('gwF').innerHTML = [['', 'Hepsi'], ...Object.keys(BR_N).map(b => [b, `${BR_IC[b]} ${BR_N[b]}`])].map(([b, t]) => `<button class="btn sm${gwF === b ? ' primary' : ''}" data-f="${b}">${t}</button>`).join('');
  $('gwTop').innerHTML = `<span>👥 Birliğin <b>${n}/${partyCap(ms)}</b> · ⚡<b>${calcRosterPower(R, moraleOf(ms))}</b></span>${don ? `<button class="btn sm primary gw-give" data-a="give"${sn ? '' : ' disabled'}>${sn ? `🎁 ${sn} asker bağışla · ilişki +${donTroopRel(sn)}` : 'Asker seç ▶'}</button>` : `<span class="o">${take ? '◀ birliğe al · garnizona bırak ▶' : 'bırak ▶'}</span>`}<span>${don ? `🛡️ Ordusu <b>${gn}</b> asker · ⚡<b>${L.power}</b>` : `🏰 Garnizon <b>${gn}</b> asker · ⚡<b>${garPowShown(s)}</b> · maaş <b>${garWage(s).toFixed(1)}</b>🪙/gün`}</span>`;
  const act = (k, q) => `gm:${k}:${q}`, off = c => c ? ' disabled' : '';
  const rows = ALL_TROOP_KEYS.filter(k => ((R[k] || 0) > 0 || (G[k] || 0) > 0) && (!gwF || TROOP_TYPES[k].branch === gwF)).sort((a, b) => TROOP_TYPES[a].branch === TROOP_TYPES[b].branch ? TROOP_TYPES[b].tier - TROOP_TYPES[a].tier : ['inf', 'rng', 'cav'].indexOf(TROOP_TYPES[a].branch) - ['inf', 'rng', 'cav'].indexOf(TROOP_TYPES[b].branch));
  $('gwL').innerHTML = rows.map(k => {
    const T = TROOP_TYPES[k], a = R[k] || 0, g = G[k] || 0, x = Math.floor(X[k] || 0), rdy = take && g > 0 && T.next && x >= T.upgXp, c = T.next ? priceOf(ms, T.upgGold) : 0;
    const up = rdy ? [[T.next, 'gu'], [T.alt, 'ga']].filter(q => q[0]).map(q => `<button class="btn xs primary" data-a="${q[1]}:${k}"${off(ps.gold < c)}>⬆️ ${troopShort(q[0])} · ${c}🪙</button>`).join('') : '';
    const inf = !don && take && g > 0 && drillable(k) && !rdy ? ` · talim ${x}/${T.upgXp}` : '';
    return `<div class="gw-r"><div class="n"><b>${T.wpn === 'spear' ? '🔱' : BR_IC[T.branch]} ${troopShort(k)}</b><small>${T.tier}. seviye${inf}</small>${up}</div><div class="c">${a}<small>birlikte</small></div>
      <button class="btn gw-b" data-a="${act(k, -1)}"${off(!take || g < 1 || n >= cap)}>◀</button><button class="btn gw-b" data-a="${act(k, 1)}"${off(a < 1 || n <= 1)}>▶</button>
      <div class="c">${g}<small>${don ? 'bağışta' : 'garnizonda'}</small></div><div class="a">${take ? `<button class="btn xs" data-a="${act(k, -99)}"${off(g < 1 || n >= cap)}>${don ? 'Geri al' : 'Hepsini al'}</button>` : ''}<button class="btn xs" data-a="${act(k, 99)}"${off(a < 1 || n <= 1)}>${don ? 'Hepsini seç' : 'Hepsini bırak'}</button></div></div>`;
  }).join('') || `<div class="list-row">${gwF ? 'Bu türden asker yok.' : 'Ne birliğinde ne garnizonda asker var.'}</div>`;
}
// Bey atama: krallığına katılan lordlar ve yanındaki yoldaşlar
function gwBey(s, ms) {
  const vil = !isSeat(s), e = vil ? vilGiveErr(ms, s) : appointErr(ms, s), C = beyCands(ms, s), sig = JSON.stringify([e, C.lords.map(L => [L.id, L.power, lrel(ms, L.id), estOf(L).length]), C.cmps.map(d => d.i)]); if (e) return gwClose(); if (sig === gwSig) return; gwSig = sig;
  C.lords.sort((a, b) => estVal(a) - estVal(b)); // toprağı az olan üstte
  $('gwT').textContent = `${s.name} · ${vil ? 'Köyü bağışla' : 'Bey ata'}`; $('gwS').textContent = ''; $('gwF').innerHTML = '';
  $('gwTop').innerHTML = vil ? `<span>Köyün gelirinin <b>%80</b>'i lordun, <b>%20</b>'si senin olur. Toprağı olan lorda verirsen hiç toprağı olmayan lordların gücenir (ilişki −4).</span>` : `<span>Atama bedava; köyleri sende kalır, istersen ayrıca verirsin. Yerin gelirinin <b>%80</b>'i beyin, <b>%20</b>'si senin olur; garnizonun maaşını bey öder. Garnizonuna asker bırakabilirsin ama geri alamazsın.</span>`;
  const row = (ic, n, t, a, q) => `<div class="gw-k"><i>${ic}</i><div><b>${n}</b><small>${t}</small></div><button class="btn sm primary" data-a="${a}" data-q="${q}">${vil ? 'Ver' : 'Ata'}</button></div>`;
  let h = '<div class="sec-h">Krallığına katılan lordlar</div>';
  h += C.lords.map(L => { const r = lrel(ms, L.id); return row('🛡️', L.n, `${estTxt(L) || 'toprağı yok'} · ilişki ${r > 0 ? '+' : ''}${r} · ⚡${L.power}${L.dead ? ' (toparlanıyor)' : ''}`, 'apl:' + L.id, `${vil ? `${s.name}, ${L.n} adlı lordun olacak.` : `${L.n}, ${s.name} beyi olacak.`}${L.npc === undefined ? ' Yerleşik lordun toprağı sonradan elinden alınmaz; geri almak için onu krallıktan atman gerekir.' : ''} Emin misin?`); }).join('') || '<div class="list-row"><small>Krallığına katılmış lord yok. Lordlarla ilişkini yükseltip konuşarak krallığına çağırabilirsin.</small></div>';
  if (!vil) h += '<div class="sec-h">Yanındaki yoldaşlar</div>';
  if (!vil) h += C.cmps.map(d => { const [a, b] = beyFxTxt(d); return row(d.P.ic, `${d.n} <small style="display:inline">${d.P.n} ${'★'.repeat(d.lv)}</small>`, `<span class="pos">${a}</span>${b ? ` · <span class="neg">${b}</span>` : ''}`, 'apn:' + d.i, `${d.n} yanından ayrılıp ${s.name} beyi olacak; sana verdiği destek kesilir. Emin misin?`); }).join('') || '<div class="list-row"><small>Yanında yoldaş yok. Hanlardaki meslek sahiplerini yanına alabilirsin.</small></div>';
  $('gwL').innerHTML = h;
}
