// ---------- EKRAN GEÇİŞLERİ & ARAYÜZ AKIŞI ----------
// 1.2.1: üst ve alt çubukların yüksekliği CSS'e aktarılır (mini harita ve alt kutular çakışmasın)
{
  const sync = () => {
    const rs = document.documentElement.style;
    rs.setProperty('--thh', Math.ceil($('topHud').getBoundingClientRect().height || 40) + 'px');
    rs.setProperty('--sbh', Math.ceil($('statBar').getBoundingClientRect().height || 48) + 'px');
  };
  if (window.ResizeObserver) { const ro = new ResizeObserver(sync); ro.observe($('topHud')); ro.observe($('statBar')); }
  addEventListener('resize', sync); sync();
}
// 1.2.1: savaş evresine göre arayüz: 'deploy' (diziliş: emirler üstte, harita büyük), 'fight' (emirler altta), '' (savaş dışı)
let battlePhase = '';
function setBattlePhase(ph) {
  if (ph === battlePhase) return;
  battlePhase = ph;
  document.body.classList.toggle('ph-deploy', ph === 'deploy');
  document.body.classList.toggle('ph-fight', ph === 'fight');
}
// 1.44: misafir, kurucu şehirde tek başına gezerken dünya haritasında bekler (harita donuk)
function setCoopHold(h) {
  const b = $('coopHold');
  b.textContent = h ? `🚶 ${names[0]} şehirde geziyor. Harita o dönene kadar duruyor; sen burada bekliyorsun.` : '';
  b.classList.toggle('hidden', !h);
  if (h) closeSettle();
}
function enterWorldUI() {
  document.body.classList.remove('spec');
  isSiegeMode = false; bfKey = '';
  if (BF.koy) { BF.koy = 0; koyClear(); } // 1.97.0
  innSetView(false); innFade(false); // 1.50.0: gezinti handayken bitebilir
  updateTerrainGeometry();
  clearViews();
  if (document.pointerLockElement) document.exitPointerLock();
  for (const id of ['menu', 'coopScreen', 'lobby', 'banner', 'hud', 'touch', 'crosshair', 'siegeBar']) $(id).classList.add('hidden');
  $('topHud').classList.add('hidden');
  $('statBar').classList.remove('hidden');
  $('worldUI').classList.remove('hidden');
  setBattlePhase('');
}

function enterBattleUI() {
  for (const id of ['menu', 'coopScreen', 'lobby', 'banner', 'worldUI', 'cmdModal', 'partyModal', 'esrModal', 'clanModal', 'realmModal', 'dipModal', 'divModal', 'encModal', 'kingModal', 'talkModal', 'siegeModal', 'gameMenu', 'setScreen', 'statBar']) $(id).classList.add('hidden');
  talkUI = null; dvnUI = null; talkWant = 0;
  $('topHud').classList.remove('hidden');
  $('hud').classList.remove('hidden');
  $('crosshair').classList.remove('hidden');
  $('siegeBar').classList.toggle('hidden', !siegeState.active); sgKey = ''; // 1.36.1: her kuşatmada duyuru yeniden görünür
  if (isTouch) $('touch').classList.remove('hidden');
  else $('help').classList.remove('hidden');
  camYaw = 0; camPitch = 0.16; resultShown = false; GSLOT = {}; fxReset();
  resetMyOrders();
  $('btnDeployGo').disabled = false; $('btnDeployGo').textContent = '⚔️ SALDIR';
}

function startCampaign(save, prep) { // prep: yeni seferin dünyasını hazırlayan işlev (1.79.0)
  audio();
  names[0] = myName();
  const pr = charProfile();
  if (save) {
    applySave(save);
    // Eski kayıtta karakter yoksa: ev sahibininki profilinden, misafirinki odaya girerken gönderdiğinden
    if (!PL(0).ch.fn) PL(0).ch = { g: pr.g, fn: pr.fn || cleanName(save.names && save.names[0]) || 'Komutan', ln: pr.ln };
    // 1.36.7: kayıtta karakteri olan misafir (aynı Firebase hesabı) kendi karakteriyle sürer; kayıtta olmayan yeni bir hesap kendi oluşturduğu karakterle girer
    const newGuest = mode === 'host' && guestUid && campUids[1] && campUids[1] !== guestUid;
    if (mode === 'host' && guestCh && (!PL(1).ch.fn || newGuest)) PL(1).ch = { ...guestCh };
    if (newGuest) campUids[1] = guestUid;
    showToast('📜 Sefer kaldığı yerden sürüyor.');
  } else {
    resetWorldCampaign();
    PL(0).ch = { g: pr.g, fn: pr.fn || 'Komutan', ln: pr.ln, ap: cleanAp(pr.ap) };
    if (mode === 'host' && guestCh) PL(1).ch = { ...guestCh };
    worldState.dyn = { n: pr.dyn || pr.ln || 'Sancak', c: pr.c, p: pr.p };
    worldState.zor = zorKey(pr.zor); // 2.3.0
    campId = newCampId();
    campUids = [fbUser ? fbUser.uid : '', ''];
    if (mode === 'solo') PL(0).cmp = [{ i: STORY_CMP, d: 0 }]; // 1.68.0: Kutay
    if (prep) prep();
  }
  for (const sl of [0, 1]) if (PL(sl).ch.fn) names[sl] = fullName(PL(sl).ch);
  if (mode === 'solo') names[1] = npcDef(STORY_CMP).n;
  if (!PL(0).ch.ap) PL(0).ch.ap = cleanAp(pr.ap);
  if (mode === 'host' && guestCh && !PL(1).ch.ap) PL(1).ch.ap = cleanAp(guestCh.ap);
  plG = [PL(0).ch.g || 'm', PL(1).ch.g || 'm'];
  plA = [cleanAp(PL(0).ch.ap), cleanAp(PL(1).ch.ap)];
  applyDyn();
  gameState = 'world';
  enterWorldUI();
  send({ t: 'startWorld', names, ...chInfo() });
  sendCampInfo();
  saveCampaign();
}

// ---------- SEFER KAYDI (tek kayıt; kim açarsa en son durumdan devam eder) ----------
let campId = '', campUids = ['', ''], guestUid = '', saveAcc = 0;
const newCampId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const campTitle = () => mode === 'solo' ? names[0] + ' (tek)' : names[0] + ' & ' + names[1];
function buildSave() {
  const W = worldState;
  if (mode === 'host' && guestUid) campUids[1] = guestUid;
  return JSON.parse(JSON.stringify({
    v: VERSION, wv: 3, kv: 3, hk: 1, id: campId, title: campTitle(), names: [...names], uids: [...campUids], updated: Date.now(),
    w: {
      pl: W.pl, quest: W.quest, yo: W.yo || 0, zor: W.zor || 'n', won: W.won, lost: W.lost || 0, day: W.day || 0, dyn: W.dyn || { n: 'Sancak', c: 'mavi' },
      parties: W.parties.map(p => ({ slot: p.slot, x: r2(p.x), z: r2(p.z), yaw: r2(p.yaw), roster: p.roster, txp: p.txp || {} })),
      bandits: W.bandits.map(b => ({ id: b.id, tplIdx: b.tplIdx, x: r2(b.x), z: r2(b.z), ox: b.ox, oz: b.oz, roster: b.roster, dead: b.dead, respawn: r2(b.respawn || 0), ...(b.tmp ? { t: { ...b, nv: undefined } } : {}) })), // 1.97.0: görev çeteleri olduğu gibi
      lords: W.lords.map(l => ({ id: l.id, x: r2(l.x), z: r2(l.z), roster: l.roster, bor: l.bor || 0, dead: l.dead, respawn: r2(l.respawn || 0), home: l.home, k: l.k, pr: l.pr || 0, g: Math.round(l.g || 0), xp: Math.round(l.xp || 0), bx: Math.round(l.bx || 0), npc: l.npc, ex: l.ex, fr: l.fr, wrn: l.wrn || 0, kr: l.kr, mr: l.mr || undefined, taz: l.taz || undefined, tzx: l.tzx || undefined, tzw: l.tzw || undefined, tzs: l.tzs || undefined, inv: l.inv || undefined, zy: l.zy || undefined, cu: l.cu || undefined, co: l.cu ? l.co : undefined, hx: l.cu ? l.hx : undefined, hz: l.cu ? l.hz : undefined })), // 1.81.0: kese, deneyim, yoldaş, bağımsızlık // 1.49.0; 1.53.0: pr (esir): k (krallık değiştiren lord)
      war: W.war, kw: W.kw, sf: sefSave(W), dvn: dvnInit(W), zy: zyInit(W), tk: tkInit(W), realm: W.realm || 0, truce: W.truce || kArr(), wars: W.wars || kArr(), trust: W.trust || kArr(50), pact: W.pact || kArr(), ally: W.ally || kArr(), mkt: W.mkt || {},
      vl: W.lords.filter(l => l.id >= 100).map(l => ({ id: l.id, k: l.k, n: l.n })),
      // 1.37: sığınaklar (yeri, temizlendi mi, kalan çete); NPC kervanları kaydedilmez, oyuncu kervanları kaydedilir
      ho: (W.hideouts || []).map(h => ({ id: h.id, regId: h.regId, x: h.x, z: h.z, disc: h.discovered ? 1 : 0, cleared: h.cleared || 0, respawn: r2(h.respawn || 0), roster: h.roster })),
      pcv: (W.caravans || []).filter(c => !c.dead && c.owner >= 0).map(c => ({ id: c.id, owner: c.owner, home: c.home, fromId: c.fromId, toId: c.toId, x: r2(c.x), z: r2(c.z), cap: c.cap || 0, cargo: c.cargo || { gk: '', qty: 0, cost: 0 }, roster: c.roster, wait: c.wait ? 1 : 0 })),
      wev: W.wev || [], nextEv: W.nextEv ?? 10, nextTour: W.nextTour ?? 20, tour: W.tour || 0, evN: W.evN || 0, law: W.law || 0, ktr: W.ktr || 0, est: 1, cb: W.cb || {}, // 1.91.0: köylerin de lordu var; 1.54.0; 1.55.0: law
      biz: (W.biz || []).map(b => ({ sid: b.sid, ty: b.ty, own: b.own, last: b.last || 0, loss: b.loss || 0 }))
    },
    st: SETTLEMENTS.map(s => [s.id, s.owner, s.stock, Math.ceil(s.regenCd), s.pool, s.gar || {}, Math.ceil(s.raid || 0), s.fief || 0, s.rel || 0, s.bld ? [s.bld.o, s.bld.m, r2(s.bld.t), s.bld.j || []] : 0, s.bey ?? -1, s.gtx || 0, s.ced || 0, s.yp || s.yi ? [s.yp || 0, s.yi || 0] : 0, s.sb || 0]) // 1.96.0: yapılar, subaşı · 1.81.0: bey, garnizon talimi
  }));
}
function applySave(sv) {
  resetWorldCampaign();
  const W = sv.w;
  campId = sv.base || sv.id; campUids = [...(sv.uids || ['', ''])]; // 1.33: elle kayıttan açılsa da otomatik kayıt kendi yerine yazılır
  let pl = W.pl.map(x => ({ ...newPlayerState(), ...eqMigrate({ ...x }), goods: { tahil: 0, demir: 0, kumas: 0, ...(x.goods || {}) } }));
  let parties = W.parties.map(p => ({ ...p }));
  let nm = [...(sv.names || names)];
  // Kaydı diğer oyuncu açıyorsa (ev sahibi önceki seferin misafiriyse) taraflar yer değiştirir
  const me = fbUser ? fbUser.uid : '';
  const swapped = !!(me && campUids[1] === me && campUids[0] !== me);
  if (swapped) {
    pl.reverse(); parties.reverse(); nm.reverse(); campUids.reverse();
  }
  parties.forEach((p, i) => { p.slot = i; });
  // 0.7 kaydı: harita 2 kat büyüdü; konumlar ölçeklenir, krallıklar ve çeteler yeni haritadan gelir
  const old = !W.lords;
  const ws = sv.wv >= 2 ? 1 : 1.5; // 1.21: harita büyüdü
  const kv2 = (sv.kv || 1) >= 2; // 1.24: yeni krallıklar — eski kayıtta oyuncunun yerleri ve tımarları korunur, gerisi yeni sahibine döner
  const sc = (old ? 2 : 1) * ws;
  // 1.38: dünya yeniden çizildi (wv 3). Eski kayıtta oyuncu, ordusu, görevleri, diplomasi ve elindeki kale/şehirler korunur;
  // konumlar, lordlar, çeteler ve köyler yeni dünyadan gelir, birlik Yeşilova'nın yanından başlar
  const relayout = (sv.wv || 1) < 3, freshParties = worldState.parties;
  worldState.pl = pl;
  pl.forEach(p => { if (!p.kn) knLoad(p, worldState.lords.concat(W.vl || [])); }); // 1.95.0: tanınan karakterler
  for (const p of pl) p.call = null; // sefer çağrıları kayıtla taşınmaz (lordlar evinde başlar)
  worldState.parties = parties.map((p, i) => { const [x, z] = relayout ? [freshParties[i].x, freshParties[i].z] : dryPt(p.x * sc, p.z * sc); return { ...p, x, z, tx: x, tz: z, cap: 30, txp: p.txp || {} }; });
  worldState.quest = { ...newQuest(), ...(W.quest || {}), hold: 0 };
  if (W.quest && W.quest.tr === undefined && W.quest.step >= 4) worldState.quest.tr = 1; // 1.76.0: çeteye çoktan çıkmış eski kayıt talime geri dönmez
  worldState.won = W.won || 0;
  worldState.lost = W.lost || 0; worldState.yo = W.yo || 0; // 1.97.0
  if (!old && !relayout) {
    const fresh0 = worldState.bandits;
    worldState.bandits = W.bandits.map(b => {
      if (b.t) return swapped && b.t.gv !== 'yo' ? { ...b.t, sl: 1 - b.t.sl, id: GV_ID[b.t.gv] + 1 - b.t.sl } : { ...b.t };
      const fresh = spawnBanditGroup(b.id, b.ox * ws, b.oz * ws, b.tplIdx);
      const [bx, bz] = dryPt(b.x * ws, b.z * ws);
      return Object.assign(fresh, { x: bx, z: bz, roster: b.roster || fresh.roster, dead: b.dead || 0, respawn: b.respawn || 0 });
    });
    for (const f of fresh0) if (!worldState.bandits.some(b => b.id === f.id)) worldState.bandits.push(f); // eski kayıtta olmayan kelle avcıları
    // 1.38: kayıttaki haydut kampları (bölgesi, yeri, keşfedildi mi)
    for (const o of W.ho || []) {
      const h = worldState.hideouts.find(x => x.id === o.id);
      if (!h || o.regId === undefined) continue;
      Object.assign(h, { x: o.x, z: o.z, discovered: !!o.disc, cleared: o.cleared || 0, respawn: o.respawn || 0 });
      if (o.roster) { h.roster = { ...createEmptyRoster(), ...o.roster }; h.power = calcRosterPower(h.roster, 70); }
    }
  }
  if (!old) {
    worldState.war = W.war || worldState.war;
    worldState.kw = W.kw || worldState.kw;
    worldState.wars = W.wars || kArr();
  }
  for (const a of sv.st || []) {
    const s = SETTLEMENTS.find(x => x.id === a[0]);
    if (!s) continue;
    s.bld = null;
    if (relayout && (s.type === 'village' || !(a[1] === 0 || a[7]))) continue; // 1.38: eski kayıtta yalnız oyuncunun kale/şehirleri taşınır
    // 0.7'de yalnızca "bizim / düşman" vardı: bizim olanlar Sancak'ta kalır, düşmanlar krallıklara döner
    const keep = !old && (kv2 || a[1] === 0 || a[7]);
    s.owner = old ? (a[1] === 0 ? 0 : s.k) : keep ? a[1] : s.k;
    ypLoad(s, keep && !relayout ? a[13] : 0, keep && !relayout ? a[14] : 0, swapped); // 1.96.0
    s.stock = Math.min(a[2], s.maxStock); s.regenCd = a[3]; s.pool = a[4] || [];
    s.gar = old || !keep ? { ...gdefOf(s) } : (a[5] || { ...gdefOf(s) });
    s.bey = !old && keep && !relayout && (W.est || s.type !== 'village') ? a[10] : undefined; s.gtx = { ...(a[11] || {}) }; // 1.81.0: eski kayıtta beyler lordların evlerinden kurulur
    s.raid = old ? 0 : (a[6] || 0);
    s.ced = !old && keep && !relayout ? a[12] || 0 : 0; // 1.94.0: barışta verilen köy
    s.fief = old ? 0 : (a[7] || 0);
    s.rel = old ? 0 : (a[8] || 0);
    { const b = a[9]; if (b && !old && keep && s.owner !== 0 && BUILD_T[b[1]]) s.bld = { o: swapped ? 1 - b[0] : b[0], m: b[1], t: Math.min(BUILD_T[b[1]], +b[2] || 0), j: (b[3] || []).map(x => swapped ? 1 - x : x) }; } // 1.45: kuşatma hazırlığı (kuran, yöntem, ilerleme, katılanlar) kayıttan sürer
  }
  linkVillages();
  updateCastleColors();
  worldState.dyn = W.dyn ? { n: cleanName(W.dyn.n, 14) || 'Sancak', c: DYN_COL[W.dyn.c] ? W.dyn.c : 'mavi' } : { n: 'Sancak', c: 'mavi' };
  worldState.realm = W.realm || 0; worldState.truce = W.truce || kArr(); worldState.trust = W.trust || kArr(50); worldState.pact = W.pact || kArr(); worldState.ally = W.ally || kArr(); worldState.mkt = W.mkt || {};
  worldState.biz = (W.biz || []).filter(b => BIZ_TYPES[b.ty] && SETTLEMENTS.some(x => x.id === b.sid)).map(b => ({ sid: b.sid, ty: b.ty, own: swapped ? 1 - b.own : b.own, last: b.last || 0, loss: b.loss || 0 }));
  worldState.cvVis = {};
  padKingdomArrays(worldState); // 1.37: 3 krallıklı eski kayıtta Severia ve Valen için eksik diziler tamamlanır
  tkLoad(W.tk, swapped); /* 2.1.0 */ syncRealmName();
  worldState.day = W.day || 0; worldState.zor = zorKey(W.zor); for (const sl of [0, 1]) gunOf(sl); // 2.3.0
  Object.assign(worldState, { wev: W.wev || [], nextEv: W.nextEv, nextTour: W.nextTour, tour: W.tour || 0, evN: W.evN || 0, law: W.law || null }); // 1.54.0; 1.55.0: law
  // 1.0: atanmış vasal lordları yeniden kur
  for (const d of W.vl || []) if (!worldState.lords.some(x => x.id === d.id)) worldState.lords.push(spawnLord(d, 10));
  if (!old && !relayout) {
    for (const l of W.lords) {
      const L = worldState.lords.find(x => x.id === l.id);
      if (L) Object.assign(L, { x: l.x * ws, z: l.z * ws, roster: l.roster || L.roster, dead: l.dead || 0, respawn: l.respawn || 0, home: l.home ?? L.home, k: l.k ?? L.k, st: 'idle', pr: l.pr || null, zy: l.zy || 0, inv: l.inv ? { ...l.inv, o: swapped ? 1 - l.inv.o : l.inv.o } : 0 }, l.g === undefined ? {} : { g: l.g, xp: l.xp || 0, bx: l.bx || 0, npc: l.npc, ex: l.ex, fr: l.fr, wrn: l.wrn || 0, kr: l.kr, mr: l.mr || 0, taz: l.taz || 0, tzx: l.tzx || 0, tzw: l.tzw || 0, tzs: l.tzs || 0 }, l.cu ? { cu: swapped ? 3 - l.cu : l.cu, co: CU_ORD[l.co] ? l.co : 'with', hx: l.hx, hz: l.hz, st: 'cu', inS: 0 } : {});
    }
    for (const L of worldState.lords) [L.x, L.z] = dryPt(L.x, L.z);
    if (!kv2) for (const L of worldState.lords) { const h = SETTLEMENTS.find(x => x.id === L.home); if (L.k > 0 && (!h || h.owner !== L.k)) { const n = nearestSeat(L.k, L.x, L.z); if (n) L.home = n.id; } }
    for (const sl of [0, 1]) { const a = worldState.pl[sl] && worldState.pl[sl].army; if (a) for (const id of a.l) { const L = lordById(id); if (L) { L.army = sl + 1; L.st = 'army'; } } }
  } else if (old) {
    worldState.lords = LORD_DEFS.map(d => spawnLord(d, 14 + Math.floor(Math.random() * 5)));
  } else for (const sl of [0, 1]) { const a = worldState.pl[sl] && worldState.pl[sl].army; if (a) for (const id of a.l) { const L = lordById(id); if (L) { L.army = sl + 1; L.st = 'army'; } } }
  worldState.cb = W.cb || {}; sefLoad(old || relayout ? null : W.sf, swapped); dvnLoad(old || relayout ? null : W.dvn, swapped); zyLoad(old || relayout ? null : W.zy, swapped); // 1.94.0; 1.99.0
  for (const l of W.lords || []) if (l.bor) { const L = lordById(l.id); if (L) L.bor = l.bor; }
  if (!old && !relayout && !W.est) { // 1.91.0: eski kayda 5'er yeni lord katılır; kimsenin yerini almazlar, köy bekleyen lord olarak başlarlar
    const fresh = L => L.id >= LORD_NEW && L.id < 100 && !W.lords.some(l => l.id === L.id);
    for (const sl of [0, 1]) { const ps = worldState.pl[sl]; if (ps && ps.lr) for (const k of AI_KS) { const o = worldState.lords.filter(l => l.k === k && !fresh(l)), m = o.length ? Math.round(o.reduce((a, l) => a + (ps.lr[l.id] || 0), 0) / o.length) : 0; if (m) for (const l of worldState.lords) if (l.k === k && fresh(l)) ps.lr[l.id] = m; } }
    worldState.lords = worldState.lords.filter(L => !fresh(L) || kingdomSeats(L.k).length);
    for (const L of worldState.lords) if (fresh(L)) { const h = SETTLEMENTS.find(x => x.id === L.home && x.owner === L.k) || nearestSeat(L.k, L.x, L.z); Object.assign(L, { dead: 0, respawn: 0, home: h.id, roster: makeLordRoster(L.k, 9), kr: undefined, mr: 0 }); [L.x, L.z] = dryPt(h.x + 6, h.z + 6); }
  }
  worldState.ktr = Array.isArray(W.ktr) ? W.ktr : kArr(400); padKingdomArrays(worldState); initBeys(); tkConv(); // 1.81.0; 2.2.0: süren dava yeni düzene geçer
  names[1] = nm[1] || names[1];
  for (const c of W.pcv || []) {
    const owner = swapped ? 1 - c.owner : c.owner;
    const from = SETTLEMENTS.find(s => s.id === c.fromId), to = SETTLEMENTS.find(s => s.id === c.toId);
    const home = SETTLEMENTS.find(s => s.id === (c.home ?? c.cityA)); // 1.51.0 öncesi kayıtta kervanın evi A şehridir
    if (!from || !to || !home) continue;
    const n = c.id >= 200 ? c.id % 10 : cvFreeNo(owner); // eski kayıtta tek kervan
    if (n < 0 || n >= PCARAVAN_MAX || worldState.caravans.some(x => x.id === 200 + owner * 10 + n)) continue;
    const roster = c.roster ? { ...createEmptyRoster(), ...c.roster } : caravanRoster();
    const o = relayout ? {} : { x: c.x, z: c.z };
    worldState.caravans.push(makePlayerCaravan(owner, n, home, { ...o, fromId: c.fromId, toId: c.toId, roster, cap: c.cap || 0, cargo: c.cargo, wait: c.wait }));
  }
}
async function saveCampaign() {
  if (readyOn === 2 || mode === 'client' || !campId || (gameState !== 'world' && gameState !== 'end')) return;
  const sv = buildSave();
  if (mode === 'solo') { try { localStorage.setItem(soloKey(0), JSON.stringify(sv)); } catch (e) { } return; }
  if (!fb || !fbUser) return;
  try {
    const members = {}; for (const u of campUids) if (u) members[u] = true;
    await fb.set('saves/' + campId, { ...sv, members });
    await fb.set('users/' + fbUser.uid + '/campaigns/' + campId, { title: sv.title, updated: sv.updated, hk: 1 });
  } catch (e) { console.warn('kayıt hatası', e); }
}
// 1.33: yuvalar — 0 otomatik, 1 ve 2 elle. Tek kişilikte bu cihazda, co-op'ta bulutta (seferin kimliğine bağlı)
const SLOT_N = ['🔄 Otomatik kayıt', '💾 Kayıt 1', '💾 Kayıt 2'];
const READY_KEY = 'sancak-save-hazir'; let readyOn = 0; // 1.79.0: test kaydı açıkken otomatik kayıt ayrı yere gider (22a)
const soloKey = n => n ? 'sancak-save-solo-' + n : readyOn ? READY_KEY : 'sancak-save-solo';
const slotInfo = sv => sv ? `${sv.title || ''} · ${dateText(sv.w && sv.w.day || 0)} · ${new Date(sv.updated || 0).toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}` : 'Boş';
function soloSlot(n) { try { return JSON.parse(localStorage.getItem(soloKey(n)) || 'null'); } catch (e) { return null; } }
for (const n of [0, 1, 2]) { const s = soloSlot(n); if (s && !s.hk) localStorage.removeItem(soloKey(n)); } // 1.68.0: yeni hikâyeden önceki kayıtlar silinir (hk: hikâye kaydı)
async function saveSlot(n) {
  if (mode === 'client') { send({ t: 'msave', n }); showToast('💾 Ev sahibine kaydetmesi iletildi.'); return; }
  if (!campId || (gameState !== 'world' && gameState !== 'end')) { showToast('Savaşın ortasında kaydedilmez.'); return; }
  const sv = buildSave(); sv.base = campId; sv.slot = n; sv.title = campTitle() + ' · ' + SLOT_N[n].replace(/^\S+ /, '');
  if (mode === 'solo') { try { localStorage.setItem(soloKey(n), JSON.stringify(sv)); } catch (e) { showToast('Kayıt yazılamadı.'); return; } }
  else {
    if (!fb || !fbUser) { showToast('Bulut kaydı için giriş gerekli.'); return; }
    try {
      const id = campId + '_m' + n, members = {}; for (const u of campUids) if (u) members[u] = true;
      sv.id = id;
      await fb.set('saves/' + id, { ...sv, members });
      await fb.set('users/' + fbUser.uid + '/campaigns/' + id, { title: sv.title, updated: sv.updated, hk: 1 });
    } catch (e) { showToast('Kayıt yazılamadı.'); return; }
  }
  showToast(`💾 ${SLOT_N[n]} yuvasına kaydedildi.`);
  if (!$('slotModal').classList.contains('hidden')) openSlots('save');
}
// Kayıt penceresi: 'save' (oyunda) ya da 'load' (ana menüde, tek kişilik)
async function openSlots(kind) {
  const box = $('slotList'); box.innerHTML = '';
  $('slotTitle').textContent = kind === 'save' ? '💾 KAYDET' : '📜 KAYITLI SEFERLER';
  $('slotSub').textContent = kind === 'save'
    ? (mode === 'solo' ? 'Otomatik kayıt 15 saniyede bir kendiliğinden yapılır. İki elle kayıt yuvan var; istediğin an kaydet.' : 'Co-op kaydı buluttadır; ikiniz de sonra bu yuvalardan oda kurup açabilirsiniz.')
    : 'Hangi kayıttan sürdürmek istersin?';
  for (let n = 0; n < 3; n++) {
    let sv = null;
    if (mode === 'solo' || kind === 'load') sv = soloSlot(n);
    else if (fb && fbUser && campId) { try { sv = await fb.get('users/' + fbUser.uid + '/campaigns/' + (n ? campId + '_m' + n : campId)); if (sv) sv = { title: sv.title, updated: sv.updated, w: { day: 0 } }; } catch (e) { } }
    const row = document.createElement('div'); row.className = 'list-row'; row.style.cssText = 'display:flex;align-items:center;gap:8px;text-align:left';
    const txt = document.createElement('div'); txt.style.flex = '1';
    txt.innerHTML = `<b>${SLOT_N[n]}</b><div style="font-size:11.5px;opacity:.75">${kind === 'save' && mode !== 'solo' && sv ? new Date(sv.updated || 0).toLocaleString('tr-TR') : slotInfo(sv)}</div>`;
    row.appendChild(txt);
    const b = document.createElement('button'); b.className = 'btn sm' + (kind === 'load' ? ' primary' : ''); b.style.cssText = 'margin:0;width:auto;padding:8px 14px';
    if (kind === 'load') { b.textContent = '▶ Aç'; b.disabled = !sv; b.onclick = () => { $('slotModal').classList.add('hidden'); mode = 'solo'; startCampaign(sv); }; }
    else if (n === 0) { b.textContent = '💾 Şimdi'; b.onclick = () => { saveCampaign(); showToast('💾 Otomatik kayıt yenilendi.'); setTimeout(() => openSlots('save'), 300); }; }
    else { b.textContent = sv ? '💾 Üstüne yaz' : '💾 Kaydet'; b.onclick = () => { if (sv) onay(`${SLOT_N[n]} yuvasındaki kaydın üstüne yazılsın mı?`, () => saveSlot(n), { t: 'Üstüne yaz', y: 'Yaz' }); else saveSlot(n); }; }
    row.appendChild(b);
    box.appendChild(row);
  }
  if (kind === 'load') { readyRow(box); ktRow(box); } // 1.79.0 · 2.5.0
  $('slotModal').classList.remove('hidden');
}
function sendCampInfo() { if (mode === 'host' && campId) send({ t: 'camp', id: campId, title: campTitle() }); }
async function listCloudCampaigns() {
  const box = $('campList');
  box.innerHTML = '';
  if (!fb || !fbUser) return;
  try {
    const idx = (await fb.get('users/' + fbUser.uid + '/campaigns')) || {};
    const items = Object.entries(idx).filter(([, c]) => c && c.hk).sort((a, b) => (b[1].updated || 0) - (a[1].updated || 0)).slice(0, 9);
    for (const [id, c] of items) {
      const b = document.createElement('button');
      b.className = 'btn';
      b.style.margin = '0';
      b.textContent = '📜 ' + (c.title || id) + ' · ' + new Date(c.updated || 0).toLocaleDateString('tr-TR') + ' için oda kur';
      b.onclick = () => { audio(); keepAwake(); coopSave = { id, title: c.title || id }; hostRoom(); };
      box.appendChild(b);
    }
  } catch (e) { box.textContent = 'Kayıtlar okunamadı (Firebase kurallarını güncelle).'; }
}
// 1.23: co-op seferi yalnız ikiyken başlar ve oynanır
let coopSave = null, coopStarting = false, netUp = true, coopLost = 0, coopSaved = false, coopLeft = false;
async function startCoop() {
  if (mode !== 'host' || coopStarting || gameState !== 'menu') return;
  if (!guestOnline) { showToast('Arkadaşın odaya girmeden sefer başlamaz.'); return; }
  coopStarting = true; $('btnStart').disabled = true;
  let sv = null;
  if (coopSave) {
    try { sv = await fb.get('saves/' + coopSave.id); } catch (e) { }
    if (!sv) { showToast('Kayıt açılamadı.'); coopStarting = false; $('btnStart').disabled = false; return; }
  }
  startCampaign(sv);
}
async function exitToMenu() {
  if (KT.on === 1) return ktBit(); // 2.5.0: menüden çıkınca da ölçüm sonucu görünür
  if (mode !== 'client') { try { await saveCampaign(); } catch (e) { } }
  if (mode === 'host' || mode === 'client') { send({ t: 'bye' }); await new Promise(r => setTimeout(r, 500)); }
  location.href = location.pathname;
}
// Biri düşünce oyun ikisi için de durur; 15 sn sonra kaydedilir ve çıkılabilir. Dönen olursa oyun sürer.
function coopPaused() {
  const box = $('netPause');
  if ((mode !== 'host' && mode !== 'client') || gameState === 'menu' || gameState === 'lobby') { if (coopLost) { coopLost = 0; box.classList.add('hidden'); } return false; }
  const other = mode === 'host' ? guestOnline : hostOnline;
  if (netUp && other && !coopLeft) {
    if (coopLost) { coopLost = 0; coopSaved = false; box.classList.add('hidden'); showToast('✅ Bağlantı geri geldi, oyun sürüyor.'); }
    return false;
  }
  const now = performance.now();
  if (!coopLost) coopLost = now - (coopLeft ? 15000 : 0);
  const left = Math.max(0, Math.ceil(15 - (now - coopLost) / 1000));
  const friend = mode === 'host' ? names[1] : names[0];
  if (!left && !coopSaved) { coopSaved = true; if (mode === 'host' && netUp && gameState === 'world') saveCampaign(); }
  const bat = inBattle() ? '\n\nSavaşın ortası kaydedilmez; sefer bu savaştan önceki kayıttan açılır.' : '';
  let t;
  if (!netUp) t = left ? `📡 İnternet bağlantın koptu. Oyun ikiniz için de durdu.\n\nBağlantı bekleniyor… ${left} sn` : '📡 Bağlantı gelmedi. Sefer son otomatik kayıttan açılabilir; oyundan çıkabilirsin.' + bat;
  else if (mode === 'host') t = coopLeft ? `🚪 ${friend} oyundan ayrıldı. Sefer kaydedildi; oyundan çıkabilirsin.` + bat
    : left ? `📡 ${friend} oyundan düştü. Oyun durdu.\n\nGeri dönmesi bekleniyor… ${left} sn` : `💾 Sefer kaydedildi. ${friend} dönmedi; oyundan çıkabilirsin.\n\nGeri dönerse oyun kaldığı yerden sürer.` + bat;
  else t = left ? `📡 Ev sahibi (${friend}) oyundan düştü. Oyun durdu.\n\nGeri dönmesi bekleniyor… ${left} sn` : `💾 Ev sahibi dönmedi. Sefer son otomatik kayıttan açılabilir; oyundan çıkabilirsin.\n\nGeri dönerse oyun kaldığı yerden sürer.` + bat;
  if ($('netPauseTxt').textContent !== t) $('netPauseTxt').textContent = t;
  box.classList.remove('hidden');
  return true;
}
$('btnNetExit').onclick = () => { $('btnNetExit').disabled = true; exitToMenu(); };
$('btnCoop').onclick = () => { $('menu').classList.add('hidden'); $('coopScreen').classList.remove('hidden'); if (fbUser) listCloudCampaigns(); };
$('btnCoopBack').onclick = () => { $('coopScreen').classList.add('hidden'); $('menu').classList.remove('hidden'); setStatus(''); };
$('btnLobBack').onclick = () => exitToMenu();
function localSave() { try { return JSON.parse(localStorage.getItem('sancak-save-solo') || 'null'); } catch (e) { return null; } }
document.addEventListener('visibilitychange', () => { if (document.hidden) saveCampaign(); });

let resultShown = false;
function showResult() {
  if (resultShown) return;
  resultShown = true;
  if (document.pointerLockElement) document.exitPointerLock();
  const win = result === 'win';
  $('banTitle').textContent = win ? 'ZAFER' : 'BOZGUN';
  $('banSub').textContent = win
    ? (siegeState.active ? 'Kale surları aşıldı ve yerleşke fethedildi!' : 'Düşman birliği dağıtıldı.')
    : 'Birliğin ağır kayıp verdi ve geri çekildi.';
  const L = PL(mySlot()).last || {};
  const OUT = { escape: '🏃 Kaçtın; dağılan askerlerin bir kısmı geri toplandı.', lost: '💔 Birliğin dağıldı. En yakın dost yerleşkeden yeniden başlıyorsun.', captive: `⛓️ Esir düştün. ${gunTxt(PL(mySlot()).captive)} sonra serbest kalacaksın.` };
  if (!win && OUT[L.out]) $('banSub').textContent = OUT[L.out];
  if (result === 'retreat') { $('banTitle').textContent = 'GERİ ÇEKİLDİN'; $('banSub').textContent = '🏃 Birliğin savaş alanından çekildi; kurtulan askerler seninle.'; }
  if (win && worldState.won) { $('banTitle').textContent = 'SEFER KAZANILDI'; $('banSub').textContent = 'Bütün kale ve şehirler sancağının altında!'; }
  $('resGold').textContent = `+${L.loot || 0} 🪙` + (L.food ? ` · +${L.food} 🍖` : '') + (L.foodLost ? ` (yük dolu, ${L.foodLost} 🍖 bırakıldı)` : '') + (L.item && ITEMS[L.item] ? ` · 🎁 ${ITEMS[L.item].n}${L.sold ? ' (satıldı)' : ''}` : '');
  $('resXp').textContent = `+${L.xp || 0} XP`;
  // 1.28: birlikteki her asker türü için kazanılan XP, öldürülen, ölen, yaralı ve kalan
  const rp = L.rp || [], tot = [0, 0, 0, 0, 0];
  let rows = `<tr class="me"><td>👤 ${cleanName(names[mySlot()]) || 'Komutan'}</td><td>+${L.xp || 0}</td><td>${L.kills || 0}</td><td>—</td><td>—</td><td>—</td></tr>`;
  for (const [i, kl, wd] of L.cp || []) { const d = npcDef(i); if (d) rows += `<tr class="me"><td>${d.P.ic} ${d.n}</td><td>—</td><td>${kl}</td><td>—</td><td>${wd ? '<span style="color:var(--sari)">1</span>' : 0}</td><td>1</td></tr>`; } // 1.60.0: yoldaşlar
  for (const [k, xp, kl, dd, wd, lf] of rp) {
    const T = TROOP_TYPES[k]; if (!T) continue;
    tot[0] += xp; tot[1] += kl; tot[2] += dd; tot[3] += wd; tot[4] += lf;
    rows += `<tr><td>${T.name}</td><td>+${xp}</td><td>${kl}</td><td>${dd ? '<span style="color:var(--kir)">' + dd + '</span>' : 0}</td><td>${wd ? '<span style="color:var(--sari)">' + wd + '</span>' : 0}</td><td>${lf}</td></tr>`;
  }
  if (rp.length > 1) rows += `<tr style="font-weight:700"><td>Toplam</td><td>+${tot[0]}</td><td>${tot[1]}</td><td>${tot[2]}</td><td>${tot[3]}</td><td>${tot[4]}</td></tr>`;
  // 1.36.7: müttefik birlikleri (co-op arkadaşın, ordundaki lordlar, kale garnizonu) ayrı grupta; müttefik yoksa görünmez
  {
    const red = n => n ? '<span style="color:var(--kir)">' + n + '</span>' : 0, yel = n => n ? '<span style="color:var(--sari)">' + n + '</span>' : 0;
    const at = [0, 0, 0, 0, 0]; let ar = '', nRow = 0, anyXp = 0;
    const o = 1 - mySlot(), OL = L.co ? (PL(o).last || null) : null;
    if (OL) {
      ar += `<tr class="ally-h"><td colspan="6">👤 ${cleanName(names[o]) || 'Müttefik'}</td></tr>`;
      ar += `<tr class="me ally"><td>Komutan</td><td>+${OL.xp || 0}</td><td>${OL.kills || 0}</td><td>—</td><td>—</td><td>—</td></tr>`;
      at[1] += OL.kills || 0; anyXp = 1;
      for (const [k, xp, kl, dd, wd, lf] of OL.rp || []) { const T = TROOP_TYPES[k]; if (!T) continue; at[0] += xp; at[1] += kl; at[2] += dd; at[3] += wd; at[4] += lf; nRow++; ar += `<tr class="ally"><td>${T.name}</td><td>+${xp}</td><td>${kl}</td><td>${red(dd)}</td><td>${yel(wd)}</td><td>${lf}</td></tr>`; }
    }
    for (const g of L.ag || []) {
      ar += `<tr class="ally-h"><td colspan="6">${g.n}</td></tr>`;
      for (const [k, kl, dd, lf] of g.rows) { const T = TROOP_TYPES[k]; if (!T) continue; at[1] += kl; at[2] += dd; at[4] += lf; nRow++; ar += `<tr class="ally"><td>${T.name}</td><td>—</td><td>${kl}</td><td>${red(dd)}</td><td>—</td><td>${lf}</td></tr>`; }
    }
    if (ar) {
      rows += `<tr class="ally-sec"><td colspan="6">🤝 Müttefik Birlikler</td></tr>` + ar;
      if (nRow > 1) rows += `<tr class="ally" style="font-weight:700"><td>Müttefik toplamı</td><td>${anyXp ? '+' + at[0] : '—'}</td><td>${at[1]}</td><td>${at[2]}</td><td>${anyXp ? at[3] : '—'}</td><td>${at[4]}</td></tr>`;
    }
  }
  $('resTable').innerHTML = `<table><tr><th>Asker</th><th>XP</th><th>⚔ Öldürdü</th><th>☠ Öldü</th><th>🤕 Yaralı</th><th>Kalan</th></tr>${rows}</table>`;
  { const h = Math.round(hpfOf(mySlot()) * 100); // 1.87.0
    $('resAllySurv').textContent = [h < 100 ? `❤️ Sağlığın %${h}. Her gün iyileşirsin, yerleşkede daha hızlı.` : '', tot[3] ? '🤕 Yaralılar dinlenince birliğe döner (yerleşkede daha hızlı).' : ''].filter(Boolean).join(' '); }
  { const [a = 0, b = 0, c = 0] = L.es || [], t = a ? `⛓️ ${a} esir aldın.${b ? ` ${b} kişiye yer kalmadı.` : ''} Birlik ekranındaki Esirler'den karar ver.` : b ? `⛓️ Daha çok esir taşıyamazsın; ${b} kişi bırakıldı.` : c ? `⛓️ ${c} esirin kargaşada kaçtı.` : ''; $('resEsr').textContent = t; $('resEsr').classList.toggle('hidden', !t); } // 1.93.0
  $('resMoralChange').textContent = ((L.mor || 0) >= 0 ? '+' : '') + (L.mor || 0) + ' Moral';
  // 1.44: seyirci (bu savaşta birliği yoktu): ortağın sonucu, kendi hanesine bir şey yazılmaz
  if (!myId && mode !== 'solo') {
    const o = names[1 - mySlot()] || 'Ortağın';
    $('banSub').textContent = `👁️ ${o} ${result === 'win' ? 'savaşı kazandı' : result === 'retreat' ? 'savaştan çekildi' : 'savaşı kaybetti'}. Sen bu savaşa katılmadın, izledin.`;
    $('resGold').textContent = '—'; $('resXp').textContent = '—'; $('resMoralChange').textContent = '—';
    $('resTable').innerHTML = ''; $('resAllySurv').textContent = ''; $('resEsr').classList.add('hidden');
  }
  // Savaşı misafir yaptıysa (kurucu izlediyse) haritaya dönüşü misafir de başlatabilir
  $('btnReturnMap').classList.toggle('hidden', mode === 'client' && !(Array.isArray(netSlots) && !netSlots.includes(0)));
  setTimeout(() => $('banner').classList.remove('hidden'), 900);
}

$('btnSolo').onclick = () => {
  const sv = localSave();
  if (sv) onay('Yeni sefer başlarsa otomatik kayıt bu seferle değişir (elle kayıtların durur). Başlasın mı?', () => openChar('solo', 'menu'), { t: 'Yeni sefer', y: 'Başla' }); else openChar('solo', 'menu');
};
$('btnSoloCont').onclick = () => { mode = 'solo'; openSlots('load'); };
{ const any = [0, 1, 2].some(n => soloSlot(n)); $('btnSoloCont').classList.toggle('hidden', !any); }
$('btnHost').onclick = () => { if (!fbUser) { setStatus('Önce Google ile giriş yap.'); return; } openChar('host', 'coopScreen'); };
$('btnJoin').onclick = async () => {
  if (!fbUser) { setStatus('Önce Google ile giriş yap.'); return; }
  const code = $('code').value.trim().toUpperCase();
  if (code.length !== 5) { setStatus('5 harfli oda kodunu yaz.'); return; }
  // 1.36.7: bu hesabın odadaki kayıtlı seferde karakteri varsa karakter ekranı açılmaz, kayıttaki karakterle girilir
  setStatus('Oda kontrol ediliyor…');
  let meta = null;
  try { meta = await fb.get('rooms/' + code + '/meta'); } catch (e) { }
  setStatus('');
  if (meta && meta.host !== fbUser.uid && Object.values(meta.cu || {}).includes(fbUser.uid)) {
    audio(); keepAwake();
    showToast('📜 Bu seferde karakterin var; onunla katılıyorsun.');
    joinRoom();
    return;
  }
  openChar('join', 'coopScreen');
};
$('btnStart').onclick = () => startCoop();
$('btnReturnMap').onclick = () => {
  if (mode === 'client') { send({ t: 'ret' }); return; }
  gameState = 'world';
  enterWorldUI();
  send({ t: 'startWorld', names, ...chInfo() });
  saveCampaign();
};
$('btnMenu').onclick = () => location.reload();

$('btnOpenParty').onclick = () => {
  $('partyModal').classList.remove('hidden');
  renderPartyModal();
};

// ---------- ANA OYUN DÖNGÜSÜ ----------
buildEnvironment();
resetWorldCampaign();

let last = performance.now(), sendAcc = 0, clock = 0, simLast = performance.now(), lastFrameAt = performance.now();

function tick(dt) {
  if (mode !== 'client') {
    if (gameState === 'world') {
      for (let i = 0; i < timeScale && gameState === 'world'; i++) stepWorld(dt);
      saveAcc += dt;
      if (saveAcc > 15) { saveAcc = 0; saveCampaign(); } // 1.23: 15 sn'de bir otomatik kayıt
      for (const e of evQueue) { fx(e); if (mode === 'host') netEv.push(e); }
      evQueue = [];
    } else if (inBattle()) {
      Object.assign(inputs[0], { mx: input.mx, mz: input.mz, aim: input.aim, block: input.block, bd: input.bd, ay: input.ay, ap: input.ap, hold: atkHeld && deployT <= 0 }); // 1.17: tuşun o anki durumu
      if (deployT > 0) stepDeploy(dt); else stepBattle(dt);
      for (const e of evQueue) { fx(e); if (mode === 'host') netEv.push(e); }
      evQueue = [];
      if (gameState === 'end') showResult();
    }
    sendAcc += dt;
    if (mode === 'host' && isCoopConnected() && sendAcc > 0.05 && gameState !== 'menu' && gameState !== 'lobby') {
      sendAcc = 0;
      send(snapshot());
    }
  } else {
    recordPrediction(dt);
    sendAcc += dt;
    if (sendAcc > 0.033 && inBattle()) {
      sendAcc = 0;
      send({ t: 'i', mx: r2(input.mx), mz: r2(input.mz), aim: r2(input.aim), b: input.block, bd: input.bd || 0, h: atkHeld && deployT <= 0 ? 1 : 0, ay: r2(input.ay), ap: r2(input.ap), q: ++inputSeq });
    }
  }
}

function runTick() {
  const now = performance.now();
  let dt = (now - simLast) / 1000;
  simLast = now;
  if (mode === 'solo' && portraitMQ.matches) return; // 1.7.1: tek başına oyunda telefon dikeyken oyun durur
  if (coopPaused()) return; // 1.23: co-op'ta biri düşünce oyun durur
  if (hitStop > 0) { hitStop -= dt; dt *= 0.2; } // 1.1: sert vuruşta kısa yavaşlama (yalnız tek kişilik)
  while (dt > 0.001) {
    const s = Math.min(0.05, dt);
    tick(s);
    dt -= s;
    if (dt > 1) dt = 1;
  }
}

setInterval(() => {
  if (document.hidden || performance.now() - lastFrameAt > 150) runTick();
}, 50);

