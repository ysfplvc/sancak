// ---------- SAVAŞ & KALE KUŞATMASI SİMÜLASYONU ----------
// 1.9: vuruşlar daha ağır — kılıç kalkar, iner, toparlanır (eski 0.35/0.45/0.76)
const ATK_WIND = 0.5, ATK_STRIKE = 0.62, ATK_END = 1.05;
const DMG_K = 0.68; // 1.9: tüm hasarlar — savaşlar daha uzun sürer
// 1.22: savaş temposu — askerin kaç darbede düştüğü. Ortak oyunda ev sahibinin ayarı geçerlidir.
const TEMPO = { h: ['⚡ Hızlı', 1.0, 'askerler birkaç darbede düşer'], n: ['⚔️ Normal', 0.62, 'askerler yaklaşık 1,6 kat dayanıklı'], u: ['🛡️ Uzun', 0.45, 'askerler yaklaşık 2,2 kat dayanıklı'] };
let tempo = 'n';
try { const t = localStorage.getItem('sancak-tempo'); if (TEMPO[t]) tempo = t; } catch (e) { }
const tempoMul = () => TEMPO[tempo][1];
const GRAVITY = 9.8; // 1.36.2: gerçek yerçekimi (oklar hızlı ve düz gider, uzakta düşer)
let units = [], horses = [], arrows = [], nextId = 1, atkCounter = 1, evQueue = [];
let names = ['Ev Sahibi', 'Müttefik'];
let gameState = 'menu';
let result = '';
let siegeState = { active: false, sw: 1, at: 0, gateHp: 1500, gateMax: 1500, gateBroken: false, ramZ: -6, ramHitCd: 0 };
// 1.6: kuşatma durumu. def = oyuncu surları savunuyor (geometri aynalanır: sw = -1, saldıran takım at = 1)
// meth: ram (koçbaşı), lad (merdiven), tow (kuşatma kulesi), cat (mancınık, yalnız şehir)
const METH_NAME = { ram: '🐏 Koçbaşı', lad: '🪜 Merdiven', tow: '🗼 Kuşatma kulesi', cat: '🪨 Mancınık' };
function newSiegeState(active, opt, s) {
  const def = opt.def ? 1 : 0, city = !!(s && s.type === 'city');
  let meth = opt.meth || '';
  if (!meth) { const m = ['ram', 'lad', 'tow', 'cat']; meth = def ? m[Math.floor(Math.random() * m.length)] : 'ram'; }
  sgDims(city); const sm = s ? surMul(s) : 1, gh = Math.round(1500 * sm), bh = Math.round(420 * sm), ih = Math.round(900 * sm); // 1.96.0: sağlam sur
  return {
    active, def, sw: def ? -1 : 1, at: def ? 1 : 0, meth, gateHp: gh, gateMax: gh, gateBroken: false, ramZ: -4, ramHitCd: 0,
    lb: [0, 0, 0, 0], towX: -14, towZ: -8, towOn: 0, brX: 21, brHp: bh, brMax: bh, brOpen: 0, catCd: 6,
    inner: city ? 1 : SG.isegs.length ? 2 : 0, // 1.92.0: 1 şehir, 2 iç surlu kale (iki aşamalı kuşatma)
    igHp: ih, igMax: ih, igOpen: 0, kule: s && s.type === 'castle' && s.id % 2 === 0 ? 1 : 0, dmT: 0,
    bal: [{ yaw: Math.PI, pitch: -0.1, cd: 2, user: 0, crew: 0 }, { yaw: Math.PI, pitch: -0.1, cd: 3.5, user: 0, crew: 0 }], oil: { cd: 4, pour: 0, burn: 0, tick: 0 }, stones: [{ n: 5, cd: 0 }, { n: 5, cd: 0 }, { n: 5, cd: 0 }] // 1.36.9
  };
}
// Okçuları burçlara dizer: kuleli kalede iki burç, şehirde iç sur, kalanı dış sur
function placeWallArchers(team) {
  const S = siegeState;
  // 1.31: kale halkından gönüllü okçular surlara çıkar (orduya sayılmaz, ganimet/esir değildir)
  if (team === 1 && S.at === 0) for (let k = 0; k < (S.inner ? 6 : 4); k++) { const m = newUnit(1, 0, 30, { owner: 2, troopKey: 'rng1', role: 'rng', formIdx: 90 + k }); m.mil = 1; }
  const arch = units.filter(u => u.team === team && u.role === 'rng' && u.player < 0 && !u.dead && !u.boss);
  let i = 0;
  const W = SG, put = (u, x, wz, y) => { u.x = x; u.wz = wz; u.z = wz * S.sw; u.plz = wz; u.yOffset = y; u.onWall = 1; u.yaw = u.aim = S.sw > 0 ? Math.PI : 0; }; // 1.36.2: nöbette yüzü dışarıya
  if (S.kule) for (const x of W.kxs) if (i < arch.length) { put(arch[i], x, W.WZ - W.WT - 1.8, W.WH + 3.43); arch[i++].kuleT = 1; }
  const innerN = S.inner ? Math.min(W.iposts.length, Math.floor((arch.length - i) / 3)) : 0;
  for (let k = 0; k < innerN; k++) { const u = arch[i++], [x, z] = W.iposts[k]; put(u, x, W.IZ, 4.4); u.z = z * S.sw; u.plz = z; } // 1.69.0: iç sur parçalarının üstü (wz = IZ yalnız "iç surda" işaretidir)
  // 1.30: ön surun boyunca eşit aralık (kapı üstündeki geçit de sur yoludur)
  const cat = S.meth === 'cat' && !S.walk, hole = cat ? 10.8 : 0; // 1.36.10: mancınıkta gedik bölgesi (brX ± 5.4) boş bırakılır
  const rest = arch.length - i, span = (W.CW - 4) * 2 - hole, gap = Math.min(5, span / Math.max(1, rest));
  for (let k = 0; i < arch.length; k++) { let x = (k - (rest - 1) / 2) * gap; if (cat) { x -= hole / 2; if (x > S.brX - 5.4) x += hole; } put(arch[i++], x, W.WZ + 0.2, W.WH); }
  // Savunan piyadenin bir bölüğü sur yolunda nöbet tutar (tırmananı yukarıda karşılar)
  if (team === S.at || team === 0) return;
  const inf = units.filter(u => u.team === team && u.role === 'inf' && u.player < 0 && !u.dead && !u.boss);
  const share = S.meth === 'lad' || S.meth === 'tow' ? 0.45 : 0, n = Math.round(inf.length * share);
  const spots = S.meth === 'lad' ? LADX : S.meth === 'tow' ? [S.towX] : [-14, -5, 5, 14];
  for (let k = 0; k < n; k++) { const u = inf[k], x = spots[k % spots.length] + (Math.floor(k / spots.length) % 3 - 1) * 1.4; put(u, x, W.WZ, W.WH); u.post = x; }
}

// 1.2: her grubun kendi emri var (c: emir, p: tutulacak nokta, f: yüz yönü, l: gevşek düzen, sd: kanat yönü, s: emir sırası)
const blankOrders = () => ({ inf: { c: 'charge', s: 0 }, rng: { c: 'charge', s: 0 }, cav: { c: 'charge', s: 0 } });
const blankInput = () => ({ mx: 0, mz: 0, aim: 0, block: false, hold: false, atkReq: 0, mountReq: false, wpnReq: false, shReq: false, actReq: false, bd: 0, ord: blankOrders(), holdFire: false, rdy: false });
let deployT = 0; // 1.2: savaş öncesi diziliş süresi (sn)
// 1.3: düşman planı ve emirleri, savaş süresi, moral sayaçları, geri çekilme, sahadaki düşman komutanı
let eOrd = null, ePlan = '', fightT = 0, morT = 0, teamStart = [0, 0], teamMor = [0, 0], wdT = 0, bossName = '';
const inputs = [blankInput(), blankInput()];
const hb = id => horses.find(h => h.id === id);
const ev = e => evQueue.push(e);

function newUnit(team, x, z, o = {}) {
  const yaw = team ? Math.PI : 0;
  const troopKey = o.troopKey || 'inf1';
  const tInfo = TROOP_TYPES[troopKey] || TROOP_TYPES.inf1;
  const role = o.role || tInfo.branch;
  const isSpear = tInfo.wpn === 'spear' && !(o.player >= 0);
  const u = {
    id: nextId++, team, owner: o.owner ?? 0, troopKey, role, tier: o.tier || tInfo.tier,
    // 1.1: silah sınıfı, kalkan, ok sayısı ve dayanıklılık
    spear: isSpear ? 1 : 0, shield: role === 'inf' ? 1 : 0, // 1.80.0: mızrakçı da kalkanlı
    ammo: role === 'rng' ? ARROWS_AI : 0, sta: 100,
    x, z, yOffset: o.yOffset || 0, yaw, aim: yaw, vx: 0, vz: 0,
    hp: o.hp || tInfo.hp, max: o.hp || tInfo.hp, baseDmg: o.dmg || tInfo.dmg, armor: o.armor ?? tInfo.armor, moveSpd: tInfo.speed * 0.84,
    mounted: 0, horse: 0, dead: 0, deadT: 0,
    atk: 0, atkT: 0, atkId: 0, hitDone: 0, swung: 0, block: 0, blockT: 0,
    rangedMode: (role === 'rng') ? 1 : 0,
    shootCd: 2.0 + Math.random() * 2.2,
    cd: 0.5 + Math.random(), stagger: 0, player: o.player ?? -1,
    think: 0, tgt: null, react: {}, bumpCd: 0, alt: 2, strafe: (Math.random() - 0.5) * 1.4,
    formIdx: o.formIdx ?? 0, onWall: o.onWall || 0
  };
  units.push(u);
  return u;
}

function addPlayer(slot, isSiege) {
  const startZ = isSiege ? -26 : BF.koy ? 15 : -51; // 1.56: meydan büyüdü
  const tr = PL(slot).tr;
  // 0.9: komutanın seviyesi savaşta fark edilir (can, hasar, zırh)
  const lv = PL(slot).lvl - 1;
  const u = newUnit(0, (slot ? 4.5 : -4.5) * (BF.koy ? 0.4 : 1), startZ, {
    hp: 170 + lv * 10 + eqv(slot, 'a', 'hp'),
    dmg: Math.round(34 * (1 + 0.05 * tr.guc) * (1 + 0.03 * lv) * (1 + eqv(slot, 'w', 'v'))),
    armor: 6 + Math.floor(lv / 2) + eqv(slot, 'a', 'ar'), player: slot, owner: slot, troopKey: 'inf5', role: 'inf', tier: 5
  });
  const eq = PL(slot).eq || {};
  u.ammo = eq.b ? ARROWS_PLAYER + (pk(slot, 'sadak') ? 10 : 0) : 0; u.sta = staMax(u); // 1.76.0: yay yoksa ok da yok
  // 1.10: seçilen yakın dövüş silahı
  const wsel = wselOf(slot);
  u.wk = wsel; u.eqSh = wsel !== 'w2' && eq.k ? 1 : 0; u.shOff = 0; shSync(u); u.spear = wsel === 'sp' ? 1 : 0; // 1.80.0: savaş her zaman kalkanla başlar
  if (wsel === 'w2') u.baseDmg = Math.round(u.baseDmg * 1.35);
  if (!isSiege) {
    const [ht, hhp] = HORSE_EQ[eq.h] || [1, 140];
    const h = { id: nextId++, x: u.x, z: u.z, yaw: 0, speed: 0, rider: u.id, ci: slot ? 2 : 0, team: 0, owner: slot, tier: ht, hp: hhp, dead: 0 };
    horses.push(h); u.mounted = 1; u.horse = h.id; u.myH = h.id;
  }
  return u;
}

function spawnRosterUnits(roster, team, ownerSlot, baseX, baseZ, isSiege) {
  let idx = 0;
  for (const k of ALL_TROOP_KEYS) {
    const count = roster[k] || 0;
    const tInfo = TROOP_TYPES[k];
    for (let i = 0; i < count; i++) {
      const col = idx % 6;
      const row = Math.floor(idx / 6);
      const dir = team === 0 ? -1 : 1;
      const zOff = tInfo.branch === 'rng' ? 3.5 * dir : 0;
      const u = newUnit(team, baseX + (col - 2.5) * 1.8, baseZ + row * 1.8 * dir + zOff, {
        owner: ownerSlot,
        troopKey: k,
        role: isSiege && tInfo.branch === 'cav' ? 'inf' : tInfo.branch,
        formIdx: idx++
      });
      if (tInfo.branch === 'cav' && !isSiege) {
        const h = { id: nextId++, x: u.x, z: u.z, yaw: team ? Math.PI : 0, speed: 0, rider: u.id, ci: (ownerSlot + tInfo.tier) % 5, team, owner: ownerSlot, tier: tInfo.tier, hp: horseHp(tInfo.tier), dead: 0 };
        horses.push(h); u.mounted = 1; u.horse = h.id;
      }
    }
  }
}

function beginCombatEncounter(kind, targetObj, allyJoined, opt = {}) {
  const isAtk = kind === 'siege', isSiege = isAtk || !!opt.def; // 1.6: surlarda savunma da kuşatma sahnesidir
  pickBattlefield(kind, targetObj, isSiege);
  { const s = targetObj.tmp && targetObj.kb && setlOf(targetObj.s); if (s && koyReady(s)) { BF.k = 'ova'; BF.sd = 1; BF.koy = s.id + 1; koyDrop(); KOY = koyPlan(s); koyZemin = true; } } // 1.97.0: savaş köyün içinde
  isSiegeMode = isSiege;
  updateTerrainGeometry();
  applyWeatherLook(false);

  // 1.44: savaşı 'lider' birlik yapar (ortak tek başına saldırıya uğrarsa lider odur; kurucu seyirci olur)
  const lead = opt.lead === 1 && mode === 'host' ? 1 : 0, other = 1 - lead;
  if (allyJoined && (mode === 'solo' || PL(other).captive > 0)) allyJoined = false;
  const isLord = kind === 'lord';
  const encName = isLord ? targetObj.n : targetObj.name;
  const eRoster = isAtk ? (rosterTotal(targetObj.gar || {}) > 0 ? targetObj.gar : { inf1: 3 }) : targetObj.roster;
  const spawnR = capRoster(eRoster, 36); // telefonda performans için sahada en çok 36 düşman
  worldState.activeEncounter = {
    kind, targetId: targetObj.id, name: encName,
    pre: worldState.parties.map(p => ({ ...p.roster })),
    orig: { ...eRoster }, spawn: { ...eRoster }, epow: isAtk ? garPow(targetObj) : (targetObj.power || 100),
    slots: allyJoined ? [0, 1] : [lead]
  };
  // Bir krallığın kalesine saldırmak o krallıkla savaş demektir
  // 1.45: savaş başlayınca kuşatma durur (dünya zamanı akmaz); kazanılırsa kaldığı yerden sürer, kaybedilirse dağılır (finalizeBattleRewards)
  if (isAtk && targetObj.owner > 0 && !worldState.kw[targetObj.owner]) {
    warTrust(targetObj.owner, (worldState.truce || [])[targetObj.owner] > 0);
    worldState.kw[targetObj.owner] = 1; if (worldState.truce) worldState.truce[targetObj.owner] = 0;
    wnews(`⚔️ ${KINGDOMS[targetObj.owner].n} artık Sancak'a düşman! Lordları sizi ve kalelerinizi hedef alacak.`, 1);
  }
  worldState.allyReinforced = allyJoined;
  bxp = { cmd: [0, 0], kills: [0, 0], troop: [{}, {}], tk: [{}, {}] };

  units = []; horses = []; arrows = []; nextId = 1; evQueue = [];
  inputs[0] = blankInput(); inputs[1] = blankInput();
  ordS = [{}, {}]; ordT = [{}, {}]; jointLive = false;
  siegeState = newSiegeState(isSiege, opt, isAtk ? targetObj : opt.def);

  addPlayer(lead, isSiege);
  if (allyJoined) addPlayer(other, isSiege);
  woundIn(); // 1.87.0: savaşa o anki sağlığıyla girer
  for (const sl of allyJoined ? [0, 1] : [lead]) spawnCompanions(sl); // 1.57.0: yoldaşlar komutanın yanında

  const z0 = opt.def ? -30 : (isSiege ? -20 : BF.koy ? 9 : -45); // 1.56: açık arazide ordular 90 m arayla başlar // savunmada (aynalı) avlunun içi
  // 1.7: her ordudan sahaya en çok 36 asker çıkar; kalanlar yedekte bekler, dalga dalga gelir
  waves = [];
  const restOf = (r, s) => { const o = {}; for (const k in r) { const n = (r[k] || 0) - (s[k] || 0); if (n > 0) o[k] = n; } return o; };
  const capW = (r, owner) => { const s = capRoster(r, 36); waves.push({ team: 0, owner, r: restOf(r, s), cd: 0 }); return s; };
  waves.push({ team: 1, owner: 2, r: restOf(eRoster, spawnR), cd: 0 });
  for (const sl of allyJoined ? [0, 1] : [lead]) spawnRosterUnits(capW(worldState.parties[sl].roster, sl), 0, sl, sl ? 6 : -6, z0, isSiege);
  // 1.8: ordudaki lordlar: her biri sahaya birkaç asker çıkarır, kalanı yedekte bekler
  {
    const als = [];
    for (const sl of allyJoined ? [0, 1] : [lead]) for (const L of fieldLords(sl)) als.push([sl, L]);
    if (opt.allyLords) for (const L of opt.allyLords) if (!als.some(([, o]) => o.id === L.id)) als.push([lead, L]);
    const per = als.length ? Math.max(6, Math.floor(24 / als.length)) : 0;
    als.forEach(([sl, L], i) => {
      const sp = capRoster(L.roster, per), before = units.length;
      waves.push({ team: 0, owner: sl, r: restOf(L.roster, sp), cd: 0, al: L.id });
      spawnRosterUnits(sp, 0, sl, (i % 2 ? 1 : -1) * ((BF.koy ? 7 : 16) + 6 * Math.floor(i / 2)), z0 - 3, isSiege);
      for (let j = before; j < units.length; j++) units[j].al = L.id;
    });
    worldState.activeEncounter.al = als.map(([, L]) => L.id);
  }
  waveInfo = [waveLeft(0), waveLeft(1)];

  if (isAtk) {
    spawnRosterUnits(spawnR, 1, 2, 0, 30, true);
    placeWallArchers(1); // kuşatmada düşman okçuları burçlarda
  } else if (opt.def) {
    placeWallArchers(0); // 1.30: kendi okçuların surlarda
    spawnRosterUnits(spawnR, 1, 2, 0, 24, true); // saldıran lord ordusu surların dışında
    spawnBoss(kind, encName, eRoster);
  } else {
    spawnRosterUnits(spawnR, 1, 2, 0, BF.koy ? 47 : 45, false);
    spawnBoss(kind, encName, eRoster); // 1.3: lord ya da çete reisi de sahada
  }

  if (gameState === 'world') saveCampaign(); // 1.23: savaştan hemen önce kayıt (savaşın ortası kaydedilmez)
  gameState = 'battle';
  result = '';
  deployT = isSiege || BF.koy ? 0 : DEPLOY_SEC;
  initBattleMorale(kind);
  pickEnemyPlan(kind);
  assignGroupSlots();
  myId = (units.find(u => u.player === 0) || {}).id || 0; // 0: kurucu bu savaşta seyirci
  enterBattleUI();
  sendStartBattle();

  if (!myId) showToast(`👁️ ${names[lead]} savaşıyor (${encName}). Uzakta olduğun için yukarıdan izliyorsun.`);
  else if (deployT > 0) showToast(`⚑ Savaş planı: grubunu seç, haritaya dokunup yerleştir. Hazır olunca ⚔️ SALDIR.`);
  else if (isSiege) showToast(`🏰 ${encName} Kuşatması Başladı!`);
  else if (BF.koy) showToast(`🏡 ${encName} köyün girişinden geliyor! Köylüler yanında.`);
  else if (allyJoined) showToast(`🤝 ${names[1]} takviye olarak savaşa katıldı!`);
  else showToast(`⚔️ ${encName} ile savaş başladı!`);
}

// 1.34: GEZİNTİ — kendi kalende ya da şehrinde yürü. Savaş yok; garnizon nöbette. Yerleşkedeki ortak da katılır.
// 1.44: gezintiyi iki oyuncudan biri başlatır (lead). Öbürü de aynı şehirde konaklıyorsa ikisi de tam kontrolle gezer;
// değilse öbürü dünya haritasında bekler (misafir) ya da yukarıdan izler (kurucu: sahne onun cihazında yürür)
function beginWalk(s, lead = 0) {
  if (gameState !== 'world' || mode === 'client') return;
  if (lead === 1 && mode !== 'host') return;
  const P = worldState.parties, other = 1 - lead, ally = mode !== 'solo' && P[other].inS === s.id + 1 && PL(other).captive <= 0;
  const slots = ally ? [0, 1] : [lead];
  pickBattlefield('siege', s, true);
  BF.w = isNight() ? 'gece' : (BF.w === 'gece' ? 'acik' : BF.w); // 1.58.0: gezinti dünyadaki saate göre gece ya da gündüz
  isSiegeMode = true;
  updateTerrainGeometry();
  applyWeatherLook(false);
  worldState.activeEncounter = { kind: 'walk', targetId: s.id, name: s.name, pre: P.map(p => ({ ...p.roster })), orig: {}, spawn: {}, epow: 0, slots };
  worldState.allyReinforced = ally;
  bxp = { cmd: [0, 0], kills: [0, 0], troop: [{}, {}], tk: [{}, {}] };
  units = []; horses = []; arrows = []; nextId = 1; evQueue = []; waves = [];
  inputs[0] = blankInput(); inputs[1] = blankInput();
  ordS = [{}, {}]; ordT = [{}, {}]; jointLive = false;
  walkKingdom = s.owner > 0 && !(s.fief && slots.includes(s.fief - 1)) ? s.owner : 0;
  siegeState = newSiegeState(true, { meth: 'none' }, s);
  Object.assign(siegeState, { walk: 1, gateBroken: true, gateHp: 0, igOpen: 1, igHp: 0 });
  const W = SG;
  for (const sl of slots) { const u = addPlayer(sl, true); u.x = sl ? 2 : -2; u.z = u.plz = W.WZ + W.WT + 4; }
  // Garnizon: okçular surlarda nöbette, piyadenin yarısı avluda devriye, yarısı kapıda
  const gr = capRoster(rosterTotal(s.gar || {}) > 0 ? s.gar : { inf1: 6, rng1: 4 }, 24), before = units.length;
  spawnRosterUnits(gr, 0, 0, 0, W.WZ + 10, true);
  const gu = units.slice(before);
  for (const u of gu) { u.gar = 1; u.walkG = 1; }
  placeWallArchers(0);
  const city = s.type === 'city';
  // 1.36.1: avlunun açık yolları (düğümler ve aralarındaki engelsiz kenarlar)
  const AUTO = !!AVLU[city ? 't' : 'c']; // 1.63.0: düzenlenmiş avluda yol ağı kendiliğinden kurulur
  const GN = AUTO ? sgAutoGraph(city) : city
    ? { // 1.47.12: büyütülmüş şehrin sokakları: ana cadde, solda han-demirci-pazar sokakları, sağda arena önü ve mahalle aralığı, iç avluda konak araları
        // 1.62.0: şehir büyüdü: arena önü sokağı, arenanın arkasından ahıra ve sur dibinden kapıya dönen yol
        n: [[0, 23], [0, 34], [0, 50], [0, 64], [0, 77.5], [0, 80.5], [9, 31], [9, 46], [12, 40.5], [36, 40.5], [50, 39], [50.5, 26], [-8, 40], [-8, 56], [-12, 71], [-52, 71],
          [-52.5, 46], [-52.5, 22.8], [16, 80], [16, 91], [32, 91.5], [-16, 80], [-16, 91], [-32, 91.5]],
        e: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [1, 6], [6, 8], [8, 7], [7, 2], [8, 9], [9, 10], [10, 11], [1, 12], [12, 13], [2, 13], [13, 14], [3, 14], [14, 15], [15, 16], [16, 17], [17, 0],
          [4, 18], [18, 19], [19, 20], [4, 21], [21, 22], [22, 23], [5, 18], [5, 21]] }
    : { // 1.47.17: büyütülmüş kale: ana yol, pazar ve arena önü, han ve demirci önü, arka avluda donjon, evler ve ahır arası
        // 1.62.0: kale büyüdü: arena önü, arka avlu (ahır, donjon, talim alanı), sağda pazar-han önü ve kışla arası
        n: [[0, 23], [0, 34], [0, 48], [0, 66], [-14, 47], [-14, 72], [-38, 72], [-62, 72], [-62, 24], [12, 36], [28, 36], [14, 46], [14, 58], [30, 72], [56, 50], [56, 26], [12, 72], [31, 49.5], [62, 72]],
        e: [[0, 1], [1, 2], [2, 3], [1, 4], [2, 4], [4, 5], [3, 5], [5, 6], [6, 7], [7, 8], [8, 0], [1, 9], [9, 10], [9, 11], [11, 12], [12, 16], [16, 3], [16, 13], [10, 17], [17, 14], [14, 15], [13, 18], [18, 14]] };
  GN.adj = GN.n.map(() => []);
  for (const [a, b] of GN.e) { GN.adj[a].push(b); GN.adj[b].push(a); }
  const onGraph = (u, k, r) => { u.gph = GN; u.gt = k; u.gp = -1; u.x = GN.n[k][0] + (r() - 0.5) * 0.8; u.z = GN.n[k][1] + (r() - 0.5) * 0.8; };
  // 1.36: kapı nöbetçileri — dış kapının önünde, içinde ve şehirde iç kapıda; kalanlar devriye
  const posts = [[-2.3, W.WZ - W.WT - 4.4, Math.PI], [2.3, W.WZ - W.WT - 4.4, Math.PI], [-2.2, W.WZ + W.WT + 2.4, 0], [2.2, W.WZ + W.WT + 2.4, 0]];
  if (W.ig) posts.push([W.ig[0] - 3.4, W.ig[1] - 2.6, Math.PI], [W.ig[0] + 3.4, W.ig[1] - 2.6, Math.PI]);
  const foot = gu.filter(u => !u.onWall);
  while (foot.length < posts.length + 2) { const u = newUnit(0, 0, W.WZ + 6, { owner: 0, troopKey: 'inf2', role: 'inf', formIdx: 70 + foot.length }); u.gar = 1; u.walkG = 1; foot.push(u); }
  foot.forEach((u, k) => {
    if (k < posts.length) { const [x, z, y] = posts[k]; u.x = x; u.z = z; u.yaw = u.aim = y; u.post2 = 1; }
    else onGraph(u, (k * 5 + 1) % GN.n.length, Math.random);
    u.plz = u.z;
  });
  // 1.36: vatandaşlar — kimi gezer, kimi kapı önünde ya da kuyu başında durup sohbet eder
  const idle = AUTO ? [] : city ? [[9, 37, 0], [-9, 37, 0], [-4, 48, 1.6], [4, 48, -1.6], [36, 36, 0], [1, 64, -0.3], [-1, 64, 2.8]]
    : [[6, 40, 0], [8, 46, 0], [-6, 55, -1.6], [-9, 55, 1.6], [-2, 27, 0.4], [-0.5, 28.2, 3.4]];
  const nR = (city ? 10 : 6) + (AUTO ? (city ? 7 : 6) : 0) + (W.bnd > 150 ? 9 : 0), cr = rng(s.id * 31 + 7);
  for (let i = 0; i < nR + idle.length; i++) {
    const u = newUnit(0, 0, W.WZ + 8, { owner: 0, troopKey: cr() < 0.4 ? 'civf' : 'civ', role: 'inf', formIdx: 100 + i });
    u.walkG = 1; u.civ = 1; u.shield = 0;
    if (i < nR) onGraph(u, Math.floor(cr() * GN.n.length), cr); // yol ağında dolaşır
    else { const [x, z, y] = idle[i - nR]; u.x = x; u.z = z; u.yaw = u.aim = y; }
    u.plz = u.z;
  }
  buildWalkVenues(city); spawnVenueLife(city); // 1.36.10: mekânlar ve esnaf
  gameState = 'battle'; result = ''; deployT = 0;
  initBattleMorale('siege');
  assignGroupSlots();
  myId = (units.find(u => u.player === 0) || {}).id || 0;
  enterBattleUI();
  sendStartBattle();
  if (!myId) showToast(`👁️ ${names[lead]} ${s.name} içinde geziyor. Dönene kadar yukarıdan izliyorsun.`);
}
