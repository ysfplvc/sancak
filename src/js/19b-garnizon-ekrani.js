// ---------- 1.81.0: GARNİZON, BEY ATAMA VE BAĞIŞ PENCERELERİ ----------
// Tek pencere, üç kullanım: { m: 'gar', s } kendi garnizonun · { m: 'don', L } lorda asker bağışı · { m: 'bey', s } bey atama
const BR_IC = { inf: '🛡️', rng: '🏹', cav: '🐎' }, BR_N = { inf: 'Piyade', rng: 'Okçu', cav: 'Atlı' };
let gwUI = null, gwF = '', gwSig = '', gwTm = 0;
const troopShort = k => TROOP_TYPES[k].name.replace(/^\d\. Sv\. /, '');
function gwOpen(o) {
  let m = $('garModal');
  if (!m) {
    m = document.createElement('div'); m.id = 'garModal'; m.className = 'screen hidden'; m.style.zIndex = '47';
    m.innerHTML = `<div class="card wide gw"><div class="gw-h"><b id="gwT"></b><small id="gwS"></small><span id="gwF"></span><button class="btn sm" id="gwX">✕</button></div><div class="gw-t" id="gwTop"></div><div class="gw-l" id="gwL"></div></div>`;
    document.body.appendChild(m); $('gwX').onclick = gwClose;
    $('gwL').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) gwAct(b.dataset.a, b.dataset.q); });
    $('gwF').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (b) { gwF = b.dataset.f; gwSig = ''; gwRender(); } });
  }
  gwUI = o; gwF = ''; gwSig = ''; m.classList.remove('hidden'); gwRender(); clearInterval(gwTm); gwTm = setInterval(gwRender, 400);
}
function gwClose() { gwUI = null; clearInterval(gwTm); const m = $('garModal'); if (m) m.classList.add('hidden'); }
function gwAct(a, q) {
  if (!gwUI || (q && !confirm(q))) return;
  if (gwUI.m === 'don') { const { L } = gwUI; if (mode === 'client') send({ t: 'talk', kd: 'L', id: L.id, a }); else handleTalk(0, 'L', L.id, a); }
  else { sendSettleAction(gwUI.s.id, a); if (gwUI.m === 'bey') return gwClose(); }
  setTimeout(() => { gwSig = ''; gwRender(); }, mode === 'client' ? 150 : 0);
}
function gwRender() {
  if (!gwUI) return;
  const ms = mySlot(), p = worldState.parties[ms], ps = PL(ms), w = gwUI, don = w.m === 'don';
  if (don) { w.L = worldState.lords.find(l => l.id === w.L.id); if (!w.L || w.L.dead) return gwClose(); }
  if (gameState !== 'world' || worldState.pending) return gwClose();
  if (w.m === 'bey') return gwBey(w.s, ms);
  const s = w.s, L = w.L, take = !don && canTakeGar(ms, s), B = don ? L : beyOf(s);
  if (!don && !canGiveGar(ms, s)) return gwClose();
  const R = p.roster, G = don ? {} : s.gar || {}, X = don ? {} : s.gtx || {}, cap = partyCap(ms), n = partyCount(p), gn = don ? (L.count !== undefined ? L.count : partyCount(L)) : rosterTotal(G);
  const sig = JSON.stringify([R, G, X, cap, ps.gold, gwF, gn, don ? [lrel(ms, L.id), donLeft(ms, L)] : take]); if (sig === gwSig) return; gwSig = sig;
  $('gwT').textContent = don ? `${L.n} · Asker bağışı` : `${s.name} · Garnizon`;
  $('gwS').textContent = take ? '' : don ? `ilişki ${lrel(ms, L.id)} · bugün en çok +${Math.max(0, donLeft(ms, L))} kazanılır` : B ? `Bey: ${B.n} · yalnız asker bırakabilirsin` : 'Yalnız asker bırakabilirsin';
  $('gwF').innerHTML = [['', 'Hepsi'], ...Object.keys(BR_N).map(b => [b, `${BR_IC[b]} ${BR_N[b]}`])].map(([b, t]) => `<button class="btn sm${gwF === b ? ' primary' : ''}" data-f="${b}">${t}</button>`).join('');
  $('gwTop').innerHTML = `<span>👥 Birliğin <b>${n}/${cap}</b> · ⚡<b>${calcRosterPower(R, moraleOf(ms))}</b></span><span class="o">${take ? '◀ birliğe al · garnizona bırak ▶' : don ? 'bağışla ▶' : 'bırak ▶'}</span><span>${don ? `🛡️ Ordusu <b>${gn}</b> asker · ⚡<b>${L.power}</b>` : `🏰 Garnizon <b>${gn}</b> asker · ⚡<b>${garPowShown(s)}</b> · maaş <b>${garWage(s).toFixed(1)}</b>🪙/gün`}</span>`;
  const act = don ? (k, q) => `ds:${k}:${q}` : (k, q) => `gm:${k}:${q}`, off = c => c ? ' disabled' : '';
  const rows = ALL_TROOP_KEYS.filter(k => ((R[k] || 0) > 0 || (G[k] || 0) > 0) && (!gwF || TROOP_TYPES[k].branch === gwF)).sort((a, b) => TROOP_TYPES[a].branch === TROOP_TYPES[b].branch ? TROOP_TYPES[b].tier - TROOP_TYPES[a].tier : ['inf', 'rng', 'cav'].indexOf(TROOP_TYPES[a].branch) - ['inf', 'rng', 'cav'].indexOf(TROOP_TYPES[b].branch));
  $('gwL').innerHTML = rows.map(k => {
    const T = TROOP_TYPES[k], a = R[k] || 0, g = G[k] || 0, x = Math.floor(X[k] || 0), rdy = take && g > 0 && T.next && x >= T.upgXp, c = T.next ? priceOf(ms, T.upgGold) : 0;
    const up = rdy ? [[T.next, 'gu'], [T.alt, 'ga']].filter(q => q[0]).map(q => `<button class="btn xs primary" data-a="${q[1]}:${k}"${off(ps.gold < c)}>⬆️ ${troopShort(q[0])} · ${c}🪙</button>`).join('') : '';
    const inf = !don && take && g > 0 && drillable(k) && !rdy ? ` · talim ${x}/${T.upgXp}` : '';
    return `<div class="gw-r${don ? ' don' : ''}"><div class="n"><b>${T.wpn === 'spear' ? '🔱' : BR_IC[T.branch]} ${troopShort(k)}</b><small>${T.tier}. seviye${inf}</small>${up}</div><div class="c">${a}<small>birlikte</small></div>
      ${don ? '' : `<button class="btn gw-b" data-a="${act(k, -1)}"${off(!take || g < 1 || n >= cap)}>◀</button>`}<button class="btn gw-b" data-a="${act(k, 1)}"${off(a < 1 || n <= 1)}>▶</button>
      ${don ? '' : `<div class="c">${g}<small>garnizonda</small></div>`}<div class="a">${take ? `<button class="btn xs" data-a="${act(k, -99)}"${off(g < 1 || n >= cap)}>Hepsini al</button>` : ''}<button class="btn xs" data-a="${act(k, 99)}"${off(a < 1 || n <= 1)}>${don ? 'Hepsini bağışla' : 'Hepsini bırak'}</button></div></div>`;
  }).join('') || `<div class="list-row">${gwF ? 'Bu türden asker yok.' : 'Ne birliğinde ne garnizonda asker var.'}</div>`;
}
// Bey atama: krallığına katılan lordlar ve yanındaki yoldaşlar
function gwBey(s, ms) {
  const e = appointErr(ms, s), C = beyCands(ms, s), sig = JSON.stringify([e, C.lords.map(L => [L.id, L.power, lrel(ms, L.id), landsOf(L).length]), C.cmps.map(d => d.i)]); if (e) return gwClose(); if (sig === gwSig) return; gwSig = sig;
  $('gwT').textContent = `${s.name} · Bey ata`; $('gwS').textContent = ''; $('gwF').innerHTML = '';
  $('gwTop').innerHTML = `<span>Atama bedava. Yerin gelirinin <b>%80</b>'i beyin, <b>%20</b>'si senin olur; garnizonun maaşını bey öder. Garnizonuna asker bırakabilirsin ama geri alamazsın.</span>`;
  const row = (ic, n, t, a, q) => `<div class="gw-k"><i>${ic}</i><div><b>${n}</b><small>${t}</small></div><button class="btn sm primary" data-a="${a}" data-q="${q}">Ata</button></div>`;
  let h = '<div class="sec-h">Krallığına katılan lordlar</div>';
  h += C.lords.map(L => { const l = landsOf(L), r = lrel(ms, L.id); return row('🛡️', L.n, `${l.length ? l.map(x => x.name).join(', ') + ' beyi' : 'yeri yok'} · ilişki ${r > 0 ? '+' : ''}${r} · ⚡${L.power}${L.dead ? ' (toparlanıyor)' : ''}`, 'apl:' + L.id, `${L.n}, ${s.name} beyi olacak.${L.npc === undefined ? ' Yerleşik lordun toprağı sonradan elinden alınmaz; geri almak için onu krallıktan atman gerekir.' : ''} Emin misin?`); }).join('') || '<div class="list-row"><small>Krallığına katılmış lord yok. Lordlarla ilişkini yükseltip konuşarak krallığına çağırabilirsin.</small></div>';
  h += '<div class="sec-h">Yanındaki yoldaşlar</div>';
  h += C.cmps.map(d => { const [a, b] = beyFxTxt(d); return row(d.P.ic, `${d.n} <small style="display:inline">${d.P.n} ${'★'.repeat(d.lv)}</small>`, `<span class="pos">${a}</span>${b ? ` · <span class="neg">${b}</span>` : ''}`, 'apn:' + d.i, `${d.n} yanından ayrılıp ${s.name} beyi olacak; sana verdiği destek kesilir. Emin misin?`); }).join('') || '<div class="list-row"><small>Yanında yoldaş yok. Hanlardaki meslek sahiplerini yanına alabilirsin.</small></div>';
  $('gwL').innerHTML = h;
}
