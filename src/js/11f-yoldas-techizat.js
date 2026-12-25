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
function cmpStats(i, foot, e = cmpEq(i)) { // e: denenen teçhizat (1.85.0: takmadan önce karşılaştırma)
  const d = npcDef(i), v = (s, f) => (ITEMS[e[s]] || {})[f] || 0, F = i === STORY_CMP ? [1.5, 1.3] : CMP_FIT[d.pr] || [1, 1];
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
// ---- Teçhizat penceresi (1.85.0 yeni düzen): solda çanta kareleri, ortada yoldaş ve yuvaları, sağda değerleri ----
// Dokununca eşya seçilir ve ne değiştireceği yazılır; "ver" / "geri al" düğmesi işi yapar.
let cgUI = null, cgSig = '', cgTm = 0;
const CG_IC = { w: '⚔️', k: '🛡️', a: '🥋', h: '🐎', b: '🏹' }, CG_N = { w: 'Silah', k: 'Kalkan', a: 'Zırh', h: 'At', b: 'Yay' };
const itemPic = id => `<i class="es" style="background-position:${id[1] * 25}% ${'wkahb'.indexOf(id[0]) * 25}%"></i>`; // assets/ui/esya.webp: satır tür, sütun numara
function cgOpen(i) {
  let m = $('cgModal');
  if (!m) {
    m = document.createElement('div'); m.id = 'cgModal'; m.className = 'screen hidden'; m.style.zIndex = '49';
    m.innerHTML = `<div class="card wide gw cg"><div class="gw-h"><b>Yoldaş teçhizatı</b><span class="cg-tabs" id="cgTabs"></span><button class="btn sm" id="cgX">✕</button></div>
      <div class="cg-b"><div class="cg-l"><div class="cg-h" id="cgBagH"></div><div class="cg-g" id="cgBag"></div><div class="cg-d" id="cgDet"></div></div>
      <div class="cg-y" id="cgL"></div><div class="npc-pic" id="cgPic"></div><div class="cg-y" id="cgR"></div>
      <div class="cg-s" id="cgSt"></div></div></div>`;
    document.body.appendChild(m); $('cgX').onclick = cgClose;
    m.addEventListener('click', e => {
      const t = e.target.closest('[data-c]'); if (t) { cgUI = { i: +t.dataset.c }; cgSig = ''; return cgRender(); }
      const s = e.target.closest('[data-s]'); if (s && cgUI) { cgUI.sel = s.dataset.s; cgSig = ''; return cgRender(); }
      const o = e.target.closest('[data-o]'); if (o && cgUI) { const i = cgUI.i; cgClose(); return o.dataset.o === 'cu' ? cuOpen(i) : npcTalk(i); }
      const b = e.target.closest('[data-g]'); if (!b || b.disabled || !cgUI) return;
      const act = 'cg_' + b.dataset.g; if (mode === 'client') send({ t: 'partyAct', act }); else handlePartyManage(0, act);
      cgUI.sel = ''; cgSig = ''; setTimeout(cgRender, mode === 'client' ? 250 : 0);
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
  const inv = (ps.inv || []).filter(id => ITEMS[id]), g = cmpGiven(ms, i), e = cmpEq(i, ms), ok = cmpReach(ms, i), room = invRoom(ms), S = cmpStats(i), ad = d.n.split(' ')[0];
  const sig = JSON.stringify([i, inv, g, ok, room, cgUI.sel, all.map(c => [c.i, c.u])]); if (sig === cgSig) return; cgSig = sig;
  // sel: 'b' + çantadaki sıra, 'y' + yuva harfi
  let sel = cgUI.sel || ''; if ((sel[0] === 'b' && !inv[+sel.slice(1)]) || !sel) sel = inv.length ? 'b0' : 'y' + (EQ_SLOTS.find(s => e[s]) || 'w');
  $('cgTabs').innerHTML = all.map(c => { const q = npcDef(c.i); return `<button class="btn sm${c.i === i ? ' primary' : ''}" data-c="${c.i}">${q.P.ic} ${q.n}</button>`; }).join('');
  $('cgBagH').innerHTML = `🎒 <b>Çantan</b> <small>${inv.length} eşya</small>`;
  const kare = (id, k, bos) => `<button class="es-k${sel === k ? ' sec' : ''}${id ? '' : ' bos'}" data-s="${k}" title="${id ? ITEMS[id].n : ''}"${!id && bos === undefined ? ' disabled' : ''}>${id ? itemPic(id) : bos || ''}</button>`;
  $('cgBag').innerHTML = Array.from({ length: Math.max(8, Math.ceil(inv.length / 4) * 4) }, (_, n) => kare(inv[n], 'b' + n)).join('');
  const yuva = s => `<div>${kare(e[s], 'y' + s, CG_IC[s])}<small>${CG_N[s]}</small></div>`;
  $('cgL').innerHTML = ['w', 'k', 'b'].map(yuva).join(''); $('cgR').innerHTML = ['a', 'h'].map(yuva).join('');
  const far = `<p class="neg">${ad} uzakta. Eşya alıp vermek için yanına git.</p>`; let h = '';
  if (sel[0] === 'b') {
    const id = inv[+sel.slice(1)], it = ITEMS[id], N = cmpStats(i, 0, { ...e, [it.s]: id }), old = ITEMS[e[it.s]];
    const f = (ic, n, x, y) => x === y ? '' : `<span>${ic} ${n} ${x} ➡️ <b class="${y > x ? 'pos' : 'neg'}">${y}</b></span>`;
    h = `<b>${it.n}</b><p>${itemDesc(it)}</p><p class="cg-f">${f('❤️', 'Can', S.hp, N.hp)}${f('⚔️', 'Hasar', S.dmg, N.dmg)}${f('🛡️', 'Zırh', S.armor, N.armor)}${S.st !== N.st ? `<span>${CMP_ST[N.st]}</span>` : ''}</p>${old ? `<p class="o">Yerine geçer: ${old.n}</p>` : ''}${ok ? `<button class="btn primary" data-g="g:${i}:${id}">➡️ ${ad} kuşansın</button>` : far}`;
  } else {
    const s = sel[1], it = ITEMS[e[s]], mine = !!g[s];
    h = `<b>${it ? it.n : EQ_BASE[s] && s !== 'h' ? EQ_BASE[s] : CG_N[s] + ' yok'}</b>` + (it ? `<p>${itemDesc(it)}</p>` : `<p>${CG_N[s]} yuvası boş. ${inv.length ? 'Çantandan bir eşya seç.' : 'Eşya savaşlardan düşer; demirciden de alınır. Kendi üstündekini çıkarıp da verebilirsin.'}</p>`)
      + (it && !mine ? `<p class="o">${ad} kendi malını kullanıyor.</p>` : '') + (mine ? ok ? room ? `<button class="btn" data-g="u:${i}:${s}">⬅️ Geri al</button>` : '<p class="neg">Çantanda yer yok.</p>' : far : '');
  }
  $('cgDet').innerHTML = h;
  const bar = (ic, n, v, mx, c) => `<div class="cg-v">${ic}<span>${n}</span><em><i style="width:${Math.min(100, Math.round(v / mx * 100))}%;background:${c}"></i></em><b>${v}</b></div>`, U = cmpUnit(i);
  $('cgSt').innerHTML = `<b class="cg-ad">${d.n}</b><small>${d.P.n} ${'★'.repeat(d.lv)}</small><div class="cg-k">${bar('❤️', 'Can', S.hp, 300, '#b8382a')}${bar('⚔️', 'Hasar', S.dmg, 75, '#c99b48')}${bar('🛡️', 'Zırh', S.armor, 18, '#1f979c')}<p>${CMP_ST[S.st]}</p>${e.h && e.b ? '<p class="o">At üstünde yay kullanmaz; kuşatmada attan inip ok atar.</p>' : ''}</div>`
    + (U && !U.dead ? '<button class="btn" data-o="cu">👥 Birliğini yönet</button>' : '') + `<button class="btn" data-o="ko">💬 ${ad} ile konuş</button>`;
  talkPortrait('cgPic', cmpSpec(i, 1));
}
// Portre: üstündekilerle; full: boydan ve silahlı
const cmpSpec = (i, full) => { const e = cmpEq(i); return { k: 'q' + i + (full ? 'F' : '') + EQ_SLOTS.map(s => e[s]).join('.'), cmp: i, seed: cmpSeed(i), full }; };
