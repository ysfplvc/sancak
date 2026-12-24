// ---------- 1.82.0: YOLDAŞ TEÇHİZATI ----------
// Her yoldaşın beş yuvası vardır (silah, kalkan, zırh, at, yay). İki kat eşya düşünülür:
//   CMP_BASE : yoldaşın kendi malı (ustalığına göre); alınamaz, satılamaz, üstüne eşya verilince saklanır
//   ps.ceq[i]: oyuncunun verdikleri { w, k, a, h, b }; geri alınabilir. Yoldaş birlik kurunca ya da bey olunca da onunla kalır.
// Handaki yoldaşın yeri: PL(slot).cmp = [{ i, d, u }]  (u: 1.83.0 kendi birliğinin lord kimliği)
const CMP_BASE = {
  asker: [{ w: 'w1', k: 'k1', a: 'a1' }, { w: 'w1', k: 'k1', a: 'a2' }, { w: 'w2', k: 'k2', a: 'a2' }],
  tuccar: [{}, { a: 'a1' }, { w: 'w1', a: 'a1' }],
  hekim: [{}, { a: 'a1' }, { w: 'w1', a: 'a1' }],
  muhendis: [{ a: 'a1' }, { w: 'w1', k: 'k1', a: 'a1' }, { w: 'w1', k: 'k1', a: 'a2' }],
  soylu: [{ w: 'w1', k: 'k1', a: 'a1' }, { w: 'w1', k: 'k1', a: 'a2' }, { w: 'w2', k: 'k2', a: 'a2', h: 'h1' }]
};
const CMP_NEAR = 22; // teçhizat, asker ve altın alışverişi bu uzaklıkta yapılır
const cmpAll = slot => { const ps = PL(slot); return (ps && Array.isArray(ps.cmp)) ? ps.cmp : []; };
const cmpBase = d => d.i === STORY_CMP ? {} : d.pr === 'asker' && d.g === 'f' ? { w: 'w1', a: 'a1', b: 'b1' } : CMP_BASE[d.pr][d.lv - 1];
const cmpOwner = i => [0, 1].find(sl => cmpAll(sl).some(c => c.i === i) || ((PL(sl) || {}).cmpL || []).includes(i));
const cmpGiven = (slot, i) => ((PL(slot) || {}).ceq || {})[i] || {};
function cmpEq(i, slot = cmpOwner(i)) { // üstündekiler: verilen eşya varsa o, yoksa kendi malı
  const d = npcDef(i), b = d ? cmpBase(d) : {}, g = slot === undefined ? {} : cmpGiven(slot, i), o = {};
  for (const s of EQ_SLOTS) o[s] = g[s] || b[s] || '';
  return o;
}
const cmpLook = i => { const e = cmpEq(i); return { w: e.w, k: e.k, a: e.a, b: e.b, wk: 'w1', npc: i }; };
const cmpSeed = i => i * 7 + 3; // yüzü handaki yüzüyle aynı kalsın
// Savaş değerleri: kişinin kendi gücü (ustalık, meslek) + üstündekiler. foot: kuşatma (at yok)
const CMP_FIT = { asker: [1.3, 1.15], soylu: [1.1, 1.05] };
function cmpStats(i, foot) {
  const d = npcDef(i), e = cmpEq(i), v = (s, f) => (ITEMS[e[s]] || {})[f] || 0, F = i === STORY_CMP ? [1.5, 1.3] : CMP_FIT[d.pr] || [1, 1];
  const st = e.h && !foot ? 'cav' : e.b ? 'rng' : 'inf'; // at varken yay kullanılmaz; kuşatmada attan iner
  return {
    st, e, hp: Math.round((95 + 25 * d.lv) * F[0]) + v('a', 'hp'),
    dmg: Math.round((26 + 3 * d.lv) * F[1] * (1 + v(st === 'rng' ? 'b' : 'w', 'v'))),
    armor: d.lv + (d.pr === 'asker' ? d.lv : 0) + v('a', 'ar'), tk: st === 'cav' ? 'cav3' : st === 'rng' ? (v('b', 'hxb') ? 'hxb' : 'rng2') : 'inf3'
  };
}
const CMP_ST = { inf: '⚔️ Yaya dövüşür', cav: '🐎 Atlı dövüşür', rng: '🏹 Uzaktan ok atar' };
function spawnCmp(slot, me, i, k, foot) {
  const S = cmpStats(i, foot), side = (k % 2 ? 1 : -1) * (1.7 + 1.7 * Math.floor(k / 2));
  const u = newUnit(0, me.x + side, me.z - 2.2, { owner: slot, troopKey: S.tk, hp: S.hp, dmg: S.dmg, armor: S.armor, tier: 2 + npcDef(i).lv, formIdx: 90 + k });
  u.cmp = i + 1; u.shield = S.e.k ? 1 : 0;
  if (S.st === 'cav') {
    const [ht, hhp] = HORSE_EQ[S.e.h] || [1, 140], h = { id: nextId++, x: u.x, z: u.z, yaw: u.yaw, speed: 0, rider: u.id, ci: (i * 3 + 1) % 5, team: 0, owner: slot, tier: ht, hp: hhp, dead: 0 };
    horses.push(h); u.mounted = 1; u.horse = h.id; u.moveSpd *= 1 + ((ITEMS[S.e.h] || {}).sp || 0);
  }
  (bxp.cs || (bxp.cs = {}))[u.cmp] = slot;
  return u;
}
// ---- Eşya aktarımı (ev sahibinde) ----
const cmpUnit = i => worldState.lords.find(L => L.cu && L.npc === i);
function cmpReach(slot, i) { // yanında mı (birliği varsa yakında mı)
  const c = cmpAll(slot).find(x => x.i === i); if (!c) return false;
  const L = cmpUnit(i), p = worldState.parties[slot];
  return !L || (!L.dead && ((p.inS && L.inS === p.inS) || Math.hypot(L.x - p.x, L.z - p.z) < CMP_NEAR));
}
function cmpGear(slot, act) { // g:yoldaş:eşya (ver) · u:yoldaş:yuva (geri al)
  const [m, a, x] = act.split(':'), i = parseInt(a) | 0, ps = PL(slot); if (gameState !== 'world' || !cmpReach(slot, i)) return;
  ps.inv = ps.inv || []; const all = ps.ceq || (ps.ceq = {}), g = all[i] || (all[i] = {});
  if (m === 'g') {
    const q = ps.inv.indexOf(x), it = ITEMS[x]; if (q < 0 || !it) return;
    ps.inv.splice(q, 1); if (g[it.s]) ps.inv.push(g[it.s]); g[it.s] = x;
  } else if (m === 'u' && EQ_SLOTS.includes(x) && g[x] && invRoom(slot)) { ps.inv.push(g[x]); delete g[x]; }
}
function cmpReturnGear(slot, i) { // yoldaş ayrılırken verilenler çantaya döner
  const ps = PL(slot), g = (ps.ceq || {})[i]; if (!g) return 0;
  const l = EQ_SLOTS.map(s => g[s]).filter(Boolean); ps.inv = [...(ps.inv || []), ...l]; delete ps.ceq[i]; return l.length;
}
// ---- Teçhizat penceresi: solda çanta, sağda yoldaş ----
let cgUI = null, cgSig = '', cgTm = 0;
const CG_IC = { w: '⚔️', k: '🛡️', a: '🥋', h: '🐎', b: '🏹' };
function cgOpen(i) {
  let m = $('cgModal');
  if (!m) {
    m = document.createElement('div'); m.id = 'cgModal'; m.className = 'screen hidden'; m.style.zIndex = '49';
    m.innerHTML = `<div class="card wide gw cg"><div class="gw-h"><b>Yoldaş teçhizatı</b><small id="cgN"></small><button class="btn sm" id="cgX">✕</button></div><div class="cg-tabs" id="cgTabs"></div>
      <div class="cg-b"><div class="cg-l"><div class="cg-h" id="cgBagH"></div><div class="gw-l" id="cgBag"></div></div>
      <div class="cg-r"><div class="npc-pic" id="cgPic"></div><div class="cg-s"><div class="cg-h" id="cgSt"></div><div class="gw-l" id="cgOn"></div></div></div></div></div>`;
    document.body.appendChild(m); $('cgX').onclick = cgClose;
    m.addEventListener('click', e => {
      const t = e.target.closest('[data-c]'); if (t) { cgUI = { i: +t.dataset.c }; cgSig = ''; return cgRender(); }
      const b = e.target.closest('[data-g]'); if (!b || b.disabled || !cgUI) return;
      const act = 'cg_' + b.dataset.g; if (mode === 'client') send({ t: 'partyAct', act }); else handlePartyManage(0, act);
      cgSig = ''; setTimeout(cgRender, mode === 'client' ? 250 : 0);
    });
  }
  const all = cmpAll(mySlot()); if (!all.length) return showToast('Yanında yoldaş yok.');
  cgUI = { i: all.some(c => c.i === i) ? i : all[0].i }; cgSig = ''; m.classList.remove('hidden'); cgRender(); clearInterval(cgTm); cgTm = setInterval(cgRender, 400);
}
window.cgOpen = cgOpen;
function cgClose() {
  cgUI = null; clearInterval(cgTm); const m = $('cgModal'); if (m) m.classList.add('hidden');
  if (npcOpenI >= 0 && $('npcModal') && !$('npcModal').classList.contains('hidden')) npcPortrait(npcOpenI);
  if (!$('partyModal').classList.contains('hidden')) renderPartyModal();
  if (typeof cuUI !== 'undefined' && cuUI) cuSig = '';
}
function cgRender() {
  if (!cgUI) return; const ms = mySlot(), ps = PL(ms), all = cmpAll(ms), i = cgUI.i, d = npcDef(i);
  if (gameState !== 'world' || worldState.pending || !all.some(c => c.i === i)) return cgClose();
  const inv = ps.inv || [], g = cmpGiven(ms, i), e = cmpEq(i, ms), ok = cmpReach(ms, i), room = invRoom(ms), S = cmpStats(i);
  const sig = JSON.stringify([i, inv, g, ok, room, all.map(c => [c.i, c.u])]); if (sig === cgSig) return; cgSig = sig;
  $('cgN').textContent = `${d.n} · ${d.P.n}${ok ? '' : ' · uzakta, eşya vermek için yanına git'}`;
  $('cgTabs').innerHTML = all.map(c => { const q = npcDef(c.i); return `<button class="btn sm${c.i === i ? ' primary' : ''}" data-c="${c.i}">${q.P.ic} ${q.n}</button>`; }).join('');
  $('cgBagH').textContent = `🎒 Çantan (${inv.length}) · dokun, ${d.n.split(' ')[0]} kuşansın`;
  $('cgBag').innerHTML = inv.map(id => { const it = ITEMS[id]; return it ? `<button class="cg-i" data-g="g:${i}:${id}"${ok ? '' : ' disabled'}><i>${CG_IC[it.s]}</i><span><b>${it.n}</b><small>${itemDesc(it)}</small></span><em>▶</em></button>` : ''; }).join('')
    || '<div class="list-row">Çantan boş. Eşya savaşlardan düşer; demirciden de alınır. Kendi üstündekini de önce çıkarıp buradan verebilirsin.</div>';
  $('cgSt').innerHTML = `<span>❤️ <b>${S.hp}</b></span><span>⚔️ <b>${S.dmg}</b></span><span>🛡️ <b>${S.armor}</b></span><small>${CMP_ST[S.st]}</small>`;
  $('cgOn').innerHTML = EQ_SLOTS.map(s => {
    const it = ITEMS[e[s]], mine = !!g[s];
    return `<button class="cg-i${it ? '' : ' bos'}" data-g="u:${i}:${s}"${mine && ok && room ? '' : ' disabled'}><i>${CG_IC[s]}</i><span><b>${it ? it.n : EQ_BASE[s] && s !== 'h' ? EQ_BASE[s] : 'yok'}</b><small>${mine ? room ? 'dokun, çantana dönsün' : 'çantanda yer yok' : it ? 'kendi malı' : SLOT_NAMES[s].replace(/^\S+ /, '') + ' yuvası boş'}</small></span>${mine ? '<em>◀</em>' : ''}</button>`;
  }).join('') + (e.h && e.b ? '<div class="cg-n">At üstündeyken yay kullanmaz; kuşatmada attan inip ok atar.</div>' : '');
  talkPortrait('cgPic', cmpSpec(i, 1));
}
// Portre: üstündekilerle; full: boydan ve silahlı
const cmpSpec = (i, full) => { const e = cmpEq(i); return { k: 'q' + i + (full ? 'F' : '') + EQ_SLOTS.map(s => e[s]).join('.'), cmp: i, seed: cmpSeed(i), full }; };
