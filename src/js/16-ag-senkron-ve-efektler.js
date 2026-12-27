// ---------- AĞ SENKRONİZASYONU (SNAPSHOT) ----------
let netEv = [], snapCounter = 0, farCounter = 0;
// Yalnızca oyunculara yakın ordular her mesajda gider; uzaktakiler 8 mesajda bir (Firebase kotası)
const nearAnyPlayer = (x, z) => { const P = worldState.parties; return Math.min(Math.hypot(P[0].x - x, P[0].z - z), Math.hypot(P[1].x - x, P[1].z - z)) < 230; };
function worldSnap() {
  const full = (farCounter++ % 8) === 0;
  const W = worldState;
  return {
    pl: full ? W.pl : W.pl.map(p => ({ ...p, kn: 0, gl: 0 })), nm: full ? names : 0, // 1.87.0: ad oyun içinde değişebilir
    q: W.quest, yo: W.yo || 0, zr: W.zor || 'n',
    won: W.won,
    lost: W.lost || 0,
    pend: W.pending || null,
    reinforce: W.allyReinforced,
    ts: timeScale,
    dy: W.day || 0, ft: Math.round((W.foodTick || 0) * 10) / 10, // 1.58.0: gece-gündüz
    wev: [W.wev || [], W.tour || 0, W.law || 0], // 1.54.0: olaylar ve turnuva; 1.55.0: yasalar
    kd: [W.war, W.kw, W.realm || 0, W.wars || 0, W.truce || 0, W.offer || 0, W.dipCd || 0, W.trust || kArr(50), W.pact || kArr(), W.ally || kArr(), W.mkt || {}],
    st: SETTLEMENTS.map(x => [x.id, x.owner, x.stock, Math.ceil(x.regenCd), x.pool, x.type === 'village' ? 0 : garPow(x), Math.ceil(x.raid || 0), x.bs || 0, x.fief || 0, x.rel || 0, bizSnap(x.id), x.bld ? [x.bld.o, x.bld.m, Math.round(x.bld.t), x.bld.j || []] : 0, x.type !== 'village' && (Math.hypot(W.parties[1].x - x.x, W.parties[1].z - x.z) < 60 || spyReady(1, x)) ? x.gar || {} : 0, x.bey ?? -1, x.owner === 0 || x.fief ? x.gtx || 0 : 0, x.yp || x.yi ? [x.yp || 0, x.yi || 0] : 0, x.sb || 0]), // 1.96.0: yapılar, subaşı · 1.81.0: bey, garnizon talimi // 1.55.0: casus raporu // 1.51.0: misafire yanındaki garnizonun dökümü
    p: W.parties.map(p => [p.slot, r2(p.x), r2(p.z), r2(p.tx), r2(p.tz), r2(p.yaw), p.roster, p.cap, p.txp || {}, p.inS || 0, p.stv || 0]),
    fl: [W.flow || 0, W.wait || 0].concat(W.parties.map(p => { const s = p.stv && SETTLEMENTS.find(x => x.id === p.stv - 1); return s ? Math.round(s.hun || 0) : 0; })),
    b: W.bandits.filter(b => full || b.tmp || nearAnyPlayer(b.x, b.z)).map(b => [b.id, b.name, r2(b.x), r2(b.z), b.power, b.aiState, b.dead, partyCount(b), b.hid ? 1 : 0, b.hunt ? 1 : 0, kompSnap(b.roster)]), // 1.98.0: izciye birliğin dökümü
    L: W.lords.filter(l => full || l.pr || l.cu || nearAnyPlayer(l.x, l.z)).map(l => [l.id, l.k, l.n, r2(l.x), r2(l.z), l.power, l.st, l.dead, partyCount(l), r2(l.yaw || 0), l.tgt, l.inS || 0, l.home ?? -1, l.pr ? [l.pr.o, l.pr.s, l.pr.d, l.pr.v] : 0, l.npc ?? -1, l.cu ? [l.cu, l.co, Math.floor(l.g || 0), l.roster] : 0, l.k > 0 ? Math.round(lordKr(l)) : 0, kompSnap(l.roster), l.taz || 0]), // 1.91.0: krala bağlılık · 1.84.0: yoldaş birliği
    li: W.lords.map(l => l.id), // 1.81.0: görevden alınan bey misafirde de silinir
    // 1.37: kervanlar ve haydut sığınakları (oyuncu kervanları her zaman gider)
    cv: (W.caravans || []).filter(c => c.owner >= 0 || full || nearAnyPlayer(c.x, c.z)).map(c => [c.id, c.name, c.k, r2(c.x), r2(c.z), r2(c.yaw || 0), c.power, c.dead ? 1 : 0, partyCount(c), c.toId, c.goods || 0, c.food || 0, c.owner >= 0 ? c.owner : -1, c.cap || 0, c.cargo || 0, c.atk ? 1 : 0, c.wait ? 1 : 0]),
    zy: full ? zyInit(W) : 0, // 2.0.0: ziyafetler
    tk: full ? tkInit(W) : 0, // 2.1.0: taht davası
    dn: full ? dvnSnap() : 0, // 1.99.0: divan
    sf: full ? sefSnap() : 0, // 1.94.0: savaş sebepleri, yorgunluk, kral seferleri
    ho: (W.hideouts || []).map(h => [h.id, h.regId, h.name, h.x, h.z, h.power, h.cleared ? 1 : 0, partyCount(h), h.discovered ? 1 : 0]) // 1.38: 5 küçük kayıt, her mesajda
  };
}
function snapshot() {
  const s = {
    t: 's', st: gameState, res: result, isSiege: isSiegeMode, bf: [BF.k, BF.sd, BF.w, BF.se, BF.koy || 0], wv: waveInfo, jc: jointCmd, dp: deployT > 0 ? r2(deployT) : 0, mo: teamMor, ep: ePlan, bn: bossName, myId1: units.find(u => u.player === 1)?.id || 0, ak: inputs[1].seq || 0,
    // 1.44: savaşa / gezintiye kimin katıldığı ve türü (katılmayan misafir ya bekler ya izler)
    sl: gameState !== 'world' && worldState.activeEncounter ? (worldState.activeEncounter.slots || [0, 1]) : 0, ek: gameState !== 'world' && worldState.activeEncounter ? worldState.activeEncounter.kind : '',
    sg: siegeState.active ? [Math.round(siegeState.gateHp), siegeState.gateMax, siegeState.gateBroken ? 1 : 0, r2(siegeState.ramZ), siegeState.def, siegeState.meth, r2(siegeState.towZ), siegeState.towOn, Math.round(siegeState.brHp), siegeState.brOpen, siegeState.inner, Math.round(siegeState.igHp), siegeState.igOpen, siegeState.kule, siegeState.walk || 0, siegeState.bal ? [...siegeState.bal.flatMap(b => [r2(b.yaw), r2(b.pitch), r2(b.cd)]), r2(siegeState.oil.cd), r2(siegeState.oil.pour), r2(siegeState.oil.burn), ...(siegeState.stones ? siegeState.stones.flatMap(t => [t.n, r2(t.cd)]) : [])] : 0, siegeState.arena ? (/^tour|^coopTeam/.test(siegeState.arena.sub) ? 2 : 1) : 0, siegeState.grx || 0, siegeState.koy || 0] : null, // 1.86.0: sg[18] köy gezintisi (köyün kimliği + 1)
    // Savaşta harita verisi saniyede 1 kez yeter (mobil veride bant genişliği tasarrufu)
    w: (gameState === 'battle' && (snapCounter++ % 20) !== 0) ? null : worldSnap(),
    u: gameState === 'world' ? [] : units.map(u => [
      u.id, u.team, r2(u.x), r2(u.z), r2(u.yaw), r2(u.aim), Math.round(u.hp), u.max,
      (u.mounted ? 1 : 0) | (u.dead ? 2 : 0) | (u.block ? 4 : 0) | (u.rangedMode ? 8 : 0) | (u.rout ? 16 : 0) | (u.fled ? 32 : 0) | (u.boss ? 64 : 0) | (u.inWall ? 128 : 0) | (u.kdT > 0 ? 256 : 0) | (u.brace ? 512 : 0) | (u.climb || u.tl ? 1024 : 0) | (u.ramOn ? 2048 : 0) | (u.onBal ? 4096 : 0) | (u.arena ? 8192 : 0) | (u.carry ? 16384 : 0) | (u.sit ? 32768 : 0) | ((u.block ? u.bd | 0 : 0) << 16) | (u.shOff ? 524288 : 0),
      u.atk, r2(u.atkT), r2(Math.max(0, u.stagger)), u.player, u.horse, u.owner, u.troopKey, r2(u.yOffset || 0),
      u.player >= 0 ? Math.round(u.sta) : 0, u.player >= 0 ? u.ammo : 0, r2(u.ap || 0), r2(u.drw || 0), u.cmp || 0
    ]),
    h: gameState === 'world' ? [] : horses.map(h => [h.id, r2(h.x), r2(h.z), r2(h.yaw), r2(h.speed), h.rider, h.ci, h.team, h.owner, h.tier || 1, h.dead ? 1 : 0]),
    ar: gameState === 'world' ? [] : arrows.map(a => [a.id, r2(a.x), r2(a.y), r2(a.z), r2(a.vx), r2(a.vy), r2(a.vz), a.stuck, a.bolt ? 1 : 0]),
    e: netEv
  };
  netEv = [];
  return s;
}

// ---------- İSTEMCİ (CLIENT) DURUM GÜNCELLEME ----------
const cUnits = new Map(), cHorses = new Map(), cArrows = new Map();
let netSlots = 0, coopHold = ''; // 1.44: misafir tarafında: bu savaşın katılımcıları ve haritada bekleme durumu
function applySnapshot(s) {
  if (mode === 'client' && s.st !== 'world') myId = s.myId1 || 0;
  netSlots = s.st !== 'world' ? s.sl : 0;
  // Kurucu tek başına şehirde geziyorsa misafir dünya haritasında kalır; harita o dönene kadar durur
  const hold = mode === 'client' && s.st !== 'world' && Array.isArray(s.sl) && !s.sl.includes(1) && s.ek === 'walk' ? 'walk' : '';
  if (hold !== coopHold) { coopHold = hold; setCoopHold(hold); }
  const st = hold ? 'world' : s.st;
  deployT = s.dp || 0;
  if (s.mo) teamMor = s.mo;
  ePlan = s.ep || ''; bossName = s.bn || '';
  if (s.wv) waveInfo = s.wv;
  if (s.jc !== undefined && s.jc !== jointCmd) { jointCmd = s.jc; refreshCmdUI(); }
  if (s.bf && st !== 'world' && s.bf.join() !== bfKey) {
    bfKey = s.bf.join();
    BF = { k: s.bf[0], sd: s.bf[1], w: s.bf[2], se: s.bf[3], koy: s.bf[4] || 0 }; if (BF.koy) koyZemin = true;
    isSiegeMode = !!s.isSiege;
    updateTerrainGeometry();
    applyWeatherLook(false);
  }
  if (!hold && typeof s.isSiege === 'boolean' && s.isSiege !== isSiegeMode) {
    isSiegeMode = s.isSiege;
    updateTerrainGeometry();
  }
  if (s.sg && !hold) sgDims(s.sg[10] === 1);
  siegeState = s.sg && !hold ? {
    active: true, gateHp: s.sg[0], gateMax: s.sg[1], gateBroken: !!s.sg[2], ramZ: s.sg[3], def: s.sg[4] || 0, sw: s.sg[4] ? -1 : 1, at: s.sg[4] ? 1 : 0,
    meth: s.sg[5] || 'ram', towX: -14, towZ: s.sg[6] || 0, towOn: s.sg[7] || 0, brX: 21, brHp: s.sg[8] || 0, brMax: Math.round(420 * s.sg[1] / 1500), brOpen: s.sg[9] || 0,
    inner: s.sg[10] || 0, igHp: s.sg[11] || 0, igMax: Math.round(900 * s.sg[1] / 1500), igOpen: s.sg[12] || 0, kule: s.sg[13] || 0, walk: s.sg[14] || 0, grx: s.sg[17] || 0, koy: s.sg[18] || 0, lb: [0, 0, 0, 0]
  } : { active: false, sw: 1, at: 0 };
  if (s.sg && !hold && s.sg[15]) { const q = s.sg[15]; siegeState.bal = [0, 1].map(i => ({ yaw: q[i * 3], pitch: q[i * 3 + 1], cd: q[i * 3 + 2] })); siegeState.oil = { cd: q[6], pour: q[7], burn: q[8] }; if (q.length >= 15) siegeState.stones = [0, 1, 2].map(i => ({ n: q[9 + i * 2], cd: q[10 + i * 2] })); } // 1.36.9
  if (s.sg && !hold) siegeState.arena = s.sg[16] || null; // 1.73.0: 2 = turnuva (büyük kalabalık) // 1.36.10

  if (s.w) {
    if (s.w.pl) { s.w.pl.forEach((p, i) => { if (p.kn === 0) p.kn = (worldState.pl[i] || {}).kn || {}; if (p.gl === 0) p.gl = (worldState.pl[i] || {}).gl; }); if (s.w.zr) worldState.zor = s.w.zr; worldState.pl = s.w.pl; } // 1.95.0: tanınanlar seyrek gelir
    if (Array.isArray(s.w.nm)) names = s.w.nm.map((x, i) => cleanName(x) || names[i]);
    if (s.w.q) worldState.quest = s.w.q; if (s.w.yo !== undefined) worldState.yo = s.w.yo;
    worldState.won = s.w.won || 0;
    worldState.lost = s.w.lost || 0;
    worldState.allyReinforced = s.w.reinforce;
    if (s.w.kd) { worldState.war = s.w.kd[0]; worldState.kw = s.w.kd[1]; worldState.realm = s.w.kd[2] || 0; if (s.w.kd[3]) { worldState.wars = s.w.kd[3]; worldState.truce = s.w.kd[4]; worldState.offer = s.w.kd[5]; worldState.dipCd = s.w.kd[6]; } if (s.w.kd[7]) worldState.trust = s.w.kd[7]; if (s.w.kd[8]) worldState.pact = s.w.kd[8]; if (s.w.kd[9]) worldState.ally = s.w.kd[9]; if (s.w.kd[10]) worldState.mkt = s.w.kd[10]; syncRealmName(); }
    sefApply(s.w.sf); dvnApplySnap(s.w.dn); if (s.w.zy) worldState.zy = s.w.zy; if (s.w.tk) { worldState.tk = s.w.tk; syncKings(); syncRealmName(); }
    worldState.pending = s.w.pend || null;
    if (s.w.ts) timeScale = s.w.ts;
    if (s.w.dy !== undefined) worldState.day = s.w.dy;
    if (s.w.ft !== undefined) worldState.foodTick = s.w.ft;
    if (s.w.wev) { worldState.wev = s.w.wev[0]; worldState.tour = s.w.wev[1]; worldState.law = s.w.wev[2] || null; }
    if (s.w.st) {
      let ownerChanged = false;
      for (const sa of s.w.st) {
        const st = SETTLEMENTS.find(x => x.id === sa[0]);
        if (st) {
          if (st.owner !== sa[1]) ownerChanged = true;
          st.owner = sa[1]; st.stock = sa[2]; st.regenCd = sa[3]; st.pool = sa[4] || [];
          st.gp = sa[5] || 0; st.raid = sa[6] || 0; st.bs = sa[7] || 0; st.fief = sa[8] || 0; st.rel = sa[9] || 0; syncBizSnap(st.id, sa[10]);
          st.bld = sa[11] ? { o: sa[11][0], m: sa[11][1], t: sa[11][2], j: sa[11][3] || [] } : null;
          if (sa[12]) { st.gar = sa[12]; st.garT = performance.now(); }
          st.bey = sa[13] ?? -1; st.gtx = sa[14] || {}; ypLoad(st, sa[15], sa[16]); // 1.81.0
        }
      }
      if (ownerChanged) updateCastleColors();
    }
    if (s.w.li) worldState.lords = worldState.lords.filter(l => s.w.li.includes(l.id));
    for (const la of (s.w.L || [])) {
      let l = worldState.lords.find(x => x.id === la[0]);
      if (!l) { l = { id: la[0], x: la[3], z: la[4], roster: {} }; worldState.lords.push(l); }
      Object.assign(l, { k: la[1], n: la[2], tx: la[3], tz: la[4], power: la[5], st: la[6], dead: la[7], count: la[8], yaw: la[9], tgt: la[10], inS: la[11] || 0 }); if (la[12] !== undefined && la[12] >= 0) l.home = la[12];
      l.kr = la[16] || 0; l.kmp = la[17] || 0; l.taz = la[18] || 0;
      { const c = la[15]; l.cu = c ? c[0] : 0; if (c) { l.co = c[1]; l.g = c[2]; l.roster = { ...createEmptyRoster(), ...c[3] }; } } // 1.84.0
      l.npc = la[14] >= 0 ? la[14] : undefined; l.pr = la[13] ? { o: la[13][0], s: la[13][1], d: la[13][2], v: la[13][3] } : null; // 1.53.0: esir
    }
    for (const pa of s.w.p) {
      const p = worldState.parties[pa[0]];
      if (p) Object.assign(p, { tx: pa[1], tz: pa[2], goalX: pa[3], goalZ: pa[4], yaw: pa[5], roster: pa[6], cap: pa[7], txp: pa[8] || {}, inS: pa[9] || 0, stv: pa[10] || 0 });
    }
    if (s.w.fl) { worldState.flow = s.w.fl[0]; worldState.wait = s.w.fl[1]; worldState.stvH = [s.w.fl[2] || 0, s.w.fl[3] || 0]; }
    if (s.w.b) { const v = new Set(s.w.b.map(b => b[0])); worldState.bandits = worldState.bandits.filter(b => !isTmpB(b) || v.has(b.id)); } // 1.97.0: biten görevin çetesi
    for (const ba of (s.w.b || [])) {
      let b = worldState.bandits.find(x => x.id === ba[0]);
      if (!b) { b = { id: ba[0], x: ba[2], z: ba[3], roster: createEmptyRoster() }; worldState.bandits.push(b); }
      Object.assign(b, { name: ba[1], tx: ba[2], tz: ba[3], power: ba[4], aiState: ba[5], dead: ba[6], count: ba[7], hid: ba[8] || 0, hunt: ba[9] || 0, kmp: ba[10] || 0 });
    }
    worldState.caravans = worldState.caravans || [];
    const seenPlCv = new Set();
    for (const ca of (s.w.cv || [])) {
      let c = worldState.caravans.find(x => x.id === ca[0]);
      if (!c) { c = { id: ca[0], x: ca[3], z: ca[4], roster: {} }; worldState.caravans.push(c); }
      const ow = ca[12] !== undefined && ca[12] >= 0 ? ca[12] : undefined;
      if (ow !== undefined) seenPlCv.add(ca[0]);
      Object.assign(c, { name: ca[1], k: ca[2], tx: ca[3], tz: ca[4], yaw: ca[5], power: ca[6], dead: ca[7], count: ca[8], toId: ca[9], goods: ca[10], food: ca[11], owner: ow, cap: ca[13] || 0, cargo: ca[14] || null, atk: ca[15] ? 1 : 0, wait: ca[16] ? 1 : 0 });
    }
    worldState.caravans = worldState.caravans.filter(c => !(c.owner >= 0) || seenPlCv.has(c.id));
    if (s.w.ho) worldState.hideouts = s.w.ho.map(a => ({ id: a[0], regId: a[1], name: a[2], x: a[3], z: a[4], power: a[5], cleared: a[6], count: a[7], discovered: !!a[8], roster: {} }));
  }

  const seen = new Set();
  for (const a of s.u) {
    let u = cUnits.get(a[0]);
    if (!u) { u = { id: a[0], x: a[2], z: a[3], yaw: a[4], deadT: 0 }; cUnits.set(a[0], u); }
    seen.add(a[0]);
    const wasDead = u.dead;
    Object.assign(u, {
      team: a[1], tx: a[2], tz: a[3], tyaw: a[4], aim: a[5], hp: a[6], max: a[7],
      mounted: a[8] & 1, dead: (a[8] & 2) >> 1, block: (a[8] & 4) >> 2, rangedMode: (a[8] & 8) >> 3,
      rout: (a[8] & 16) ? 1 : 0, fled: (a[8] & 32) ? 1 : 0, boss: (a[8] & 64) ? 1 : 0, inWall: (a[8] & 128) ? 1 : 0, kd: (a[8] & 256) ? 1 : 0, brace: (a[8] & 512) ? 1 : 0, clb: (a[8] & 1024) ? 1 : 0, ramOn: (a[8] & 2048) ? 1 : 0, onBal: (a[8] & 4096) ? 1 : 0, arena: (a[8] & 8192) ? 1 : 0, carry: (a[8] & 16384) ? 1 : 0, sit: (a[8] & 32768) ? 1 : 0, bd: (a[8] >> 16) & 7, shOff: (a[8] & 524288) ? 1 : 0,
      atk: a[9], atkT: a[10], stagger: a[11], player: a[12], horse: a[13], owner: a[14], troopKey: a[15], yOffset: a[16],
      sta: a[17] ?? 100, ammo: a[18] ?? 0, ap: a[19] || 0, drw: a[20] || 0, cmp: a[21] || 0
    });
    if (u.dead && !wasDead) u.deadT = 0;
    if (Math.hypot(u.tx - u.x, u.tz - u.z) > 6) { u.x = u.tx; u.z = u.tz; }
  }
  for (const id of [...cUnits.keys()]) if (!seen.has(id)) cUnits.delete(id);

  const hs = new Set();
  for (const a of s.h) {
    let h = cHorses.get(a[0]);
    if (!h) { h = { id: a[0], x: a[1], z: a[2], yaw: a[3] }; cHorses.set(a[0], h); }
    hs.add(a[0]);
    Object.assign(h, { tx: a[1], tz: a[2], tyaw: a[3], speed: a[4], rider: a[5], ci: a[6], team: a[7], owner: a[8], tier: a[9], dead: a[10] || 0 });
  }
  for (const id of [...cHorses.keys()]) if (!hs.has(id)) cHorses.delete(id);

  const ars = new Set();
  for (const a of (s.ar || [])) {
    let ar = cArrows.get(a[0]);
    if (!ar) { ar = { id: a[0], x: a[1], y: a[2], z: a[3] }; cArrows.set(a[0], ar); }
    ars.add(a[0]);
    Object.assign(ar, { tx: a[1], ty: a[2], tz: a[3], vx: a[4], vy: a[5], vz: a[6], stuck: a[7], bolt: a[8] || 0 });
  }
  for (const id of [...cArrows.keys()]) if (!ars.has(id)) cArrows.delete(id);

  for (const e of s.e) fx(e);

  if (st !== gameState) {
    const was = gameState;
    gameState = st;
    result = s.res;
    if (gameState === 'world') enterWorldUI();
    else if (gameState === 'battle') {
      clearViews(); enterBattleUI();
      if (was === 'world' && !myId) showToast(`👁️ ${names[0]} savaşa girdi. 20 birimden uzakta olduğun için katılamadın; savaş bitene kadar yukarıdan izliyorsun.`);
    }
    else if (gameState === 'end') showResult();
  }
}

function interpClient(dt) {
  const k = Math.min(1, dt * 14);
  for (const p of worldState.parties) if (p.tx !== undefined) { p.x = lerp(p.x, p.tx, k); p.z = lerp(p.z, p.tz, k); }
  for (const b of worldState.bandits) if (b.tx !== undefined) { b.x = lerp(b.x, b.tx, k); b.z = lerp(b.z, b.tz, k); }
  for (const l of worldState.lords) if (l.tx !== undefined) { l.x = lerp(l.x, l.tx, k); l.z = lerp(l.z, l.tz, k); }
  for (const c of worldState.caravans || []) if (c.tx !== undefined) { c.x = lerp(c.x, c.tx, k); c.z = lerp(c.z, c.tz, k); }
  for (const u of cUnits.values()) {
    u.x = lerp(u.x, u.tx, k); u.z = lerp(u.z, u.tz, k);
    u.yaw = turnTo(u.yaw, u.tyaw, TAU * k);
    if (u.atk) u.atkT += dt;
    if (u.dead) u.deadT += dt;
  }
  for (const h of cHorses.values()) { h.x = lerp(h.x, h.tx, k); h.z = lerp(h.z, h.tz, k); h.yaw = turnTo(h.yaw, h.tyaw, TAU * k); }
  for (const ar of cArrows.values()) { ar.x = lerp(ar.x, ar.tx, 0.5); ar.y = lerp(ar.y, ar.ty, 0.5); ar.z = lerp(ar.z, ar.tz, 0.5); }
}

// ---------- Efektler ----------
function feed(text) {
  const d = document.createElement('div'); d.textContent = text;
  $('feed').prepend(d); setTimeout(() => d.remove(), 5000);
  while ($('feed').children.length > 5) $('feed').lastChild.remove();
}
let hurtT = 0, shakeT = 0, hitStop = 0;
let myLegT = 0; // 1.93.0: misafirin kendi hareket tahmini için
// 1.19: yönlü kamera itmesi (hızla söner) ve nişangâh isabet işareti
let kickY = 0, kickP = 0, hmT = 0;
function camKick(y, p) { kickY = clamp(kickY + y, -0.06, 0.06); kickP = clamp(kickP + p, -0.06, 0.06); }
const ZN_TXT = ['', ' Baş', ' Bacak']; // 1.93.0: isabet eden bölge
function hitMark(kind, dmg, zn = 0) {
  const m = $('hitMk'); if (!m) return;
  m.className = ''; void m.offsetWidth; m.className = kind;
  const n = $('hitNum');
  if (dmg !== undefined) { n.textContent = dmg + ZN_TXT[zn]; n.className = ''; void n.offsetWidth; n.className = (kind === 'kill' ? 'show kill' : 'show') + (zn === 1 ? ' bas' : ''); }
}
function fx(e) {
  const [type] = e;
  // 1.7: yedek dalgası ve ortak komuta bildirimleri
  if (type === 'wv') { showToast(e[1] === 0 ? `📯 Yedekler sahaya girdi: ${e[3]} asker (${names[e[2]] || ''})` : `⚠️ Düşmana takviye geldi: ${e[3]} asker!`); return; }
  if (type === 'jc') { showToast(e[1] ? '🤝 Ortak komuta: bir grubun son emri iki birliğe de geçer.' : '🧭 Ayrı komuta: herkes kendi askerine emir verir.'); refreshCmdUI(); return; }
  if (type === 'h') {
    const y = H(e[1], e[2]) + e[3], heavy = !!e[6];
    const au = e[4] && unitById(e[4]), arn = !!(au && au.arena); // 1.36.11: arenada tahta silahla vurulur: toz ve tahta sesi, kan ve zırh şıngırtısı yok
    if (arn) { seyCosku(heavy ? 0.5 : 0.3); burst('d', e[1], y, e[2], heavy ? 10 : 6); sfx('thw', e[1], e[2], 1.4); }
    else { burst('h', e[1], y, e[2], heavy ? 18 : 10); sfx(heavy ? 'hv' : 'h', e[1], e[2]); }
    if (e[4]) {
      hitReact(e[4], e[5], e[1], e[2], heavy); // 1.11
      // 1.15: zırha göre ses ve ara sıra inilti; vurulanın dibine kan damlar
      const tu = arn ? null : unitById(e[4]);
      if (tu) {
        const tier = tu.player >= 0 ? 5 : (TROOP_TYPES[tu.troopKey] || {}).tier || 1;
        if (tier >= 4) sfx('hp', e[1], e[2]); else if (tier === 3) sfx('hm', e[1], e[2]);
        if (tu.hp > 0 && Math.random() < 0.35) sfx('gr', e[1], e[2], 0.8);
        bloodAt(e[1], e[2], heavy ? 0.75 : 0.5);
      }
    }
    // 1.19: vuruş hissi akıcı — oyun yavaşlamaz; kamera vuruş yönünde hafifçe itilir, nişangâhta isabet işareti ve hasar çıkar
    if (e[4] === myId) { hurtT = 0.5; camKick(0, -0.022 - (heavy ? 0.02 : 0)); if (e[9] === 2 && !(unitById(myId) || {}).mounted) { myLegT = LEG_T; cueNote('Bacağından vuruldun, yavaşladın', 'no', 1.3); } }
    if (e[5] && e[5] === myId) {
      const me = unitById(myId), d = me && me.atk;
      const k = heavy ? 1.6 : 1;
      camKick(d === 2 ? 0.02 * k : d === 3 ? -0.02 * k : 0, d === 1 ? 0.022 * k : d === 4 ? 0.01 * k : 0.008 * k);
      hitMark(e[8] ? 'kill' : 'hit', e[7], e[9] | 0);
    }
  }
  else if (type === 'hh') { const hv = views.get('h' + e[1]); if (hv) { const d = hv.userData; d.fl = 0.001; d.flS = angDiff(e[2], hv.rotation.y) > 0 ? 1 : -1; } }
  else if (type === 'ash') stickHorseArrow(e[1], e[2]);
  else if (type === 'as') { stickArrow(e[1], e[2], e[3], e[4]); const tu = unitById(e[1]); if (tu) { sfx(e[4] ? 'thw' : 'thk', tu.x, tu.z); if (!e[4]) bloodAt(tu.x, tu.z, 0.4); } }
  else if (type === 'bash') { burst('d', e[1], H(e[1], e[2]) + 1.3, e[2], 8); sfx('bash', e[1], e[2]); }
  else if (type === 'brk') { burst('c', e[1], H(e[1], e[2]) + 1.5, e[2], 16); sfx('brk', e[1], e[2]); }
  else if (type === 'neigh') { burst('d', e[1], H(e[1], e[2]) + 1, e[2], 14); sfx('neigh', e[1], e[2]); }
  else if (type === 'c') {
    const y = H(e[1], e[2]) + e[3]; burst('c', e[1], y, e[2], 12); sfx('c', e[1], e[2]);
    // 1.11: kalkanı tutan askerin kalkanı geri teper
    for (const [k, vw] of views) if (k[0] === 'u' && Math.abs(vw.position.x - e[1]) < 0.3 && Math.abs(vw.position.z - e[2]) < 0.3) { vw.userData.recT = 0; break; }
    // 1.19: saldıranın kılıcı kalkandan geri seker
    if (e[4]) { const av = views.get('u' + e[4]); if (av) { av.userData.bncT = 0; av.userData.bncD = e[5] || 1; } }
    if (e[4] && e[4] === myId) { camKick(e[5] === 2 ? -0.015 : e[5] === 3 ? 0.015 : 0, -0.012); hitMark('blk'); }
  }
  else if (type === 'bal') { sfx('hv', e[1], e[2]); sfx('b', e[1], e[2]); burst('d', e[1], e[3], e[2], 6); } // 1.36.9: balista atışı
  else if (type === 'oil') { sfx('hv', e[1], e[2], 0.7); burst('f', e[1], 1.2, e[2], 14); burst('s', e[1], 2.2, e[2], 10); } // 1.36.9: kızgın yağ
  else if (type === 'stone') { sfx('hv', e[1], e[2], 0.5); spawnStoneFx(e[1], e[2]); } // 1.38.4: surdan taş
  else if (type === 'w') sfx('w', e[1], e[2]);
  else if (type === 'b') sfx('b', e[1], e[2]);
  else if (type === 'ram') { burst('d', e[1], 1.8, e[2], 18); sfx('ram', e[1], e[2]); if (e[3] && siegeRamMesh) siegeRamMesh.userData.t = 0; } // 1.36.6: koçbaşı vuruşu tomruğu salındırır
  else if (type === 'cat') { // 1.36.6: mancınık kolu savrulur, taş sapandan çıkınca uçar
    if (siegeCat && siegeCat.visible) { const C = siegeCat.userData; if (C.pend) { const m = mesh(SPH(0.32), mat.stoneDark); scene.add(m); catStones.push({ m, t: 0, x0: e[3], y0: 2.5, z0: e[4], x1: C.pend[0], z1: C.pend[1] }); } C.t = 0; C.pend = [e[1], e[2]]; }
    else { const m = mesh(SPH(0.32), mat.stoneDark); scene.add(m); catStones.push({ m, t: 0, x0: e[3], y0: 2.5, z0: e[4], x1: e[1], z1: e[2] }); }
  }
  else if (type === 'bk') blkNote(e[1], e[2]);
  else if (type === 'kb') kbFx(e[1], e[2], e[3], e[4]); // 1.93.0
  else if (type === 'les') lesShow(e[1], e[2], e[3]);
  else if (type === 'ab') seyCosku(1.25), arenaBanner(e[1][mySlot()]);
  else if (type === 'k') { feed(e[1]); if (gameState === 'world') showToast(e[1]); }
  else if (type === 'story') showStory(e[1]);
  else if (type === 'wk') { pushNews(e[1]); if (e[2] && gameState === 'world') showToast(e[1]); }
  else if (type === 'encres') { if ((e[2] || []).includes(mySlot())) { encResult = e[1]; encKey = ''; } else feed(e[1].split('\n')[0]); }
}
// 1.36.6: olay kutusu, alttaki yerleşke paneli (ya da ipucu kutusu) açıkken onun üstüne çıkar; kapanınca yerine iner
function layoutNews() {
  const box = $('newsBox'), wb = $('worldBottom'); if (!box || !wb) return;
  const r = wb.getBoundingClientRect(), b = box.getBoundingClientRect();
  const over = r.height > 2 && b.width > 0 && r.left < b.left + b.width && r.right > b.left;
  box.style.bottom = over ? Math.round(innerHeight - r.top + 6) + 'px' : '';
}
if (window.ResizeObserver && $('worldBottom')) new ResizeObserver(layoutNews).observe($('worldBottom'));
addEventListener('resize', () => setTimeout(layoutNews, 50));
// Harita olayları kutusu: dünya oyuncular olmadan da değişir
function pushNews(text) {
  const box = $('newsBox'); if (!box) return;
  const d = document.createElement('div'); d.textContent = text;
  box.prepend(d);
  while (box.children.length > 4) box.lastChild.remove();
  newsLog.push([dateText(worldState.day), text]); if (newsLog.length > 120) newsLog.shift();
  box.classList.remove('hidden'); layoutNews();
}

