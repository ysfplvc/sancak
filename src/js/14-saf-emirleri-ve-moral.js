// ---------- 1.2 SAF: GRUPLAR, DİZİLİŞ VE EMİRLER ----------
const DEPLOY_SEC = 15; // 1.56: kuş bakışı diziliş için 15 sn
const groupOf = u => u.role === 'rng' ? 'rng' : u.role === 'cav' ? 'cav' : 'inf';
// Her oyuncunun her grubundaki askerlere saf içinde bir sıra numarası ver (ölenlerin yeri kapanır)
let slotT = 0;
// 1.14: saftaki yerler sabittir. Ön sıradan biri düşünce arkasındaki asker öne geçer; kimse yana kaymaz.
// Grubun dizilişteki asker sayısı (gN) dizilişi kurarken sabitlenir, sütun sayısı değişmez.
let GSLOT = {};
const slotCols = (n, wall) => wall ? Math.max(5, Math.ceil(n / 2)) : Math.max(4, Math.ceil(Math.sqrt(n * 2.5)));
function grpOrder(u) {
  if (u.team === 0) { const I = inputs[cmdSlot(u)]; return I && I.ord && I.ord[groupOf(u)]; }
  return eOrd && eOrd[groupOf(u)];
}
function assignGroupSlots() {
  // 1.3: düşman da (plan emirleri için) saf sırası alır; kaçanlar ve komutanlar saf dışı
  const key = u => u.team + '_' + (u.team === 0 ? cmdSlot(u) : u.owner) + groupOf(u), ok = u => !u.dead && !u.rout && u.player < 0 && !u.boss && !u.cmp; // 1.57.0: yoldaş safa girmez
  const mem = {};
  for (const u of units) if (ok(u)) (mem[key(u)] || (mem[key(u)] = [])).push(u);
  for (const k in GSLOT) if (!mem[k]) delete GSLOT[k];
  for (const k in mem) {
    const list = mem[k], alive = new Set(list.map(u => u.id));
    let G = GSLOT[k];
    if (!G || list.some(u => !G.ids.includes(u.id))) G = GSLOT[k] = { ids: list.map(u => u.id), n0: list.length }; // yeni grup ya da takviye: baştan diz
    else {
      const o = grpOrder(list[0]), cols = slotCols(G.n0, o && o.c === 'wall'), ids = G.ids.map(id => alive.has(id) ? id : 0);
      // önce aynı sütunda arkadaki öne geçer, sonra kalan ön boşlukları en arkadakiler doldurur
      for (let i = 0; i < ids.length; i++) if (!ids[i]) for (let j = i + cols; j < ids.length; j += cols) if (ids[j]) { ids[i] = ids[j]; ids[j] = 0; break; }
      for (let i = 0; i < ids.length; i++) if (!ids[i]) { let j = ids.length - 1; while (j > i && !ids[j]) j--; if (j > i && Math.floor(j / cols) > Math.floor(i / cols)) { ids[i] = ids[j]; ids[j] = 0; } }
      while (ids.length && !ids[ids.length - 1]) ids.pop();
      G.ids = ids;
    }
    const at = new Map(G.ids.map((id, i) => [id, i]));
    for (const u of list) { u.gIdx = at.get(u.id); u.gN = G.n0; }
  }
}
// Emirdeki noktaya göre askerin saftaki yeri: cephe f yönüne bakar, sıralar arkaya dizilir
function slotPos(u, o) {
  const n = u.gN || 1, wall = o.c === 'wall';
  const cols = slotCols(n, wall);
  let sp = wall ? 1.05 : (o.l ? 2.8 : 1.55);
  if (u.mounted) sp *= 1.8;
  const col = u.gIdx % cols, row = Math.floor(u.gIdx / cols);
  const inRow = Math.min(cols, n - row * cols);
  const lat = (col - (inRow - 1) / 2) * sp, back = row * sp * 1.1;
  const f = o.f || 0, rx = Math.cos(f), rz = -Math.sin(f), fx = Math.sin(f), fz = Math.cos(f);
  const B = bfB() - 4;
  return { x: clamp(o.p.x + rx * lat - fx * back, -B, B), z: clamp(o.p.z + rz * lat - fz * back, -B, B) };
}
// Her adımda bir kez hesaplanan ordu merkezleri (kanattan dolanma için)
let teamCtr = [null, null];
let grpCtr = {};
function calcTeamCenters() {
  const s = [[0, 0, 0], [0, 0, 0]], g = {};
  for (const u of units) {
    u._eng = 0;
    if (u.dead || u.onWall) continue;
    const a = s[u.team]; a[0] += u.x; a[1] += u.z; a[2]++;
    if (u.player < 0 && !u.rout && !u.boss && !u.cmp) { const k = u.team + groupOf(u), q = g[k] || (g[k] = [0, 0, 0]); q[0] += u.x; q[1] += u.z; q[2]++; }
  }
  teamCtr = s.map(a => a[2] ? { x: a[0] / a[2], z: a[1] / a[2] } : null);
  grpCtr = {}; for (const k in g) grpCtr[k] = { x: g[k][0] / g[k][2], z: g[k][1] / g[k][2] };
  // 1.56: bir düşmanın dibinde kaç kişi dövüşüyor (hedef dağıtımı ve okçunun dost vurmaması için)
  for (const u of units) { const t = u.tgt; if (!u.dead && t && !t.dead && !u.rangedMode && Math.abs(t.x - u.x) + Math.abs(t.z - u.z) < 4.5) t._eng = (t._eng || 0) + 1; }
}
// 1.56: akıllı hedef seçimi (açık arazi): sarılmış düşmanı bırakıp boştakine yönelir; atlı mızrak duvarından kaçar, okçuya ve kaçana dalar
function smartTarget(u) {
  if (siegeState.active || siegeState.arena) return nearestEnemy(u);
  let best = null, bd = 1e9;
  for (const t of units) {
    if (t.dead || t.team === u.team || t.onWall || t.aOut) continue;
    let d = Math.hypot(t.x - u.x, t.z - u.z);
    if (d > bd + 20) continue;
    d += Math.random() * 2.5;
    if (d < 14) d += Math.max(0, (t._eng || 0) - (u.tgt === t ? 2 : 1)) * 2.4;
    if (u.mounted) { if (t.spear && !t.mounted && !t.rout) d += 9; if (t.role === 'rng') d -= 7; if (t.rout) d -= 4; }
    else if (t.mounted) d += u.spear ? -8 : speedOf(t) * 1.5;
    if (d < bd) { bd = d; best = t; }
  }
  return best;
}
// 1.56: okçu hedefi: menzildeki, dostlarla boğuşmayan düşmanı seçer; atlıyı ve okçuyu öne alır
function archerTarget(u, vis) {
  let best = null, bd = 1e9;
  for (const t of units) {
    if (t.dead || t.team === u.team) continue;
    let d = Math.hypot(t.x - u.x, t.z - u.z) + Math.random() * 4;
    if (siegeState.active) { if (d < bd) { bd = d; best = t; } continue; }
    if (d > vis) d += 15;
    if ((t._eng || 0) > 0) d += 10;
    if (t.role === 'rng') d -= 4; else if (t.mounted) d -= 3;
    if (t.rout) d += 8;
    if (d < bd) { bd = d; best = t; }
  }
  return best;
}
// Kanattan dolanma: önce geniş bir yay çiz, sonra düşmanın yanına/arkasına geç
function flankGoal(u, o) {
  const A = teamCtr[u.team], C = teamCtr[1 - u.team];
  if (!A || !C) return null;
  let dx = C.x - A.x, dz = C.z - A.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
  const sd = o.sd || 1, px = dz * sd, pz = -dx * sd, B = bfB() - 6;
  const wide = u.mounted ? 24 : 18;
  if (!u.flkStage) {
    const w = { x: clamp(A.x + dx * L * 0.55 + px * wide, -B, B), z: clamp(A.z + dz * L * 0.55 + pz * wide, -B, B) };
    if (Math.hypot(w.x - u.x, w.z - u.z) < (u.mounted ? 7 : 4) || L < 14) u.flkStage = 1; else return w;
  }
  const w2 = { x: clamp(C.x + px * (wide * 0.6) + dx * 5, -B, B), z: clamp(C.z + pz * (wide * 0.6) + dz * 5, -B, B) };
  if (Math.hypot(w2.x - u.x, w2.z - u.z) < (u.mounted ? 7 : 4)) { flankArrive(u); return null; }
  return w2;
}
// Kanada varan birlik önce arkadaki okçulara dalar
function flankArrive(u) {
  u.flanked = 1;
  let best = null, bd = 32;
  for (const e of units) {
    if (e.dead || e.team === u.team || e.role !== 'rng' || e.onWall) continue;
    const d = Math.hypot(e.x - u.x, e.z - u.z);
    if (d < bd) { bd = d; best = e; }
  }
  if (best) { u.tgt = best; u.think = 5; }
}
// Geri çekilme noktası: kendi tarafımızın gerisi
const retreatPos = u => ({ x: clamp(u.x * 0.7, -40, 40), z: (siegeState.active ? 38 : 72) * (u.team ? 1 : -1) });
// Diziliş evresi: savaş donuk, "tut" emri verilen gruplar anında yerine geçer
function stepDeploy(dt) { // 1.60.0: süre yok; savaş yalnız SALDIR ile başlar (deployT > 0 "dizilişteyiz" demek)
  trackOrders();
  assignGroupSlots();
  for (const u of units) {
    if (u.dead || u.team !== 0 || u.player >= 0 || u.cmp) continue;
    const o = inputs[cmdSlot(u)]?.ord?.[groupOf(u)];
    if (!o || !o.p) continue; // 1.56: yerleştirilen grup, sonra HÜCUM/KANAT seçilse de dizildiği yerden başlar
    const sl = slotPos(u, o);
    u.x = sl.x; u.z = sl.z; u.vx = u.vz = 0; u.yaw = u.aim = o.f || 0;
    if (u.mounted) { const h = hb(u.horse); if (h) { h.x = u.x; h.z = u.z; h.yaw = u.yaw; h.speed = 0; } }
  }
  const players = units.filter(u => u.player >= 0).map(u => u.player);
  for (const p of players) Object.assign(inputs[p], { atkReq: 0, mountReq: false, wpnReq: false, shReq: false, actReq: false });
  // Tek kişilikte (ya da müttefik bağlı değilken) yalnız ev sahibinin "hazır"ı yeter
  const humans = players.filter(p => p === 0 || (mode === 'host' && isCoopConnected()));
  if (humans.length && humans.every(p => inputs[p].rdy)) deployT = 0;
  if (deployT <= 0) {
    deployT = 0; ev(['k', '⚔️ Diziliş bitti, savaş başladı!']);
    if (PLAN_TXT[ePlan]) ev(['k', '🔭 ' + PLAN_TXT[ePlan]]);
  }
}

// ---------- 1.3 MORAL: ASKER MORALİ, BOZGUN, SAHADAKİ KOMUTAN, DÜŞMAN PLANLARI ----------
const ROUT_RALLY = 35;
const PLAN_TXT = {
  hat: 'Düşman doğrudan üstüne yürüyor!',
  savunma: 'Düşman savunma kurdu: piyade hattı bekliyor, okçular arkada.',
  kanat: 'Düşman atlıları kanattan dolanmaya hazırlanıyor!'
};
const isMorUnit = u => !u.dead && u.player < 0 && !u.boss && u.mor !== undefined;
function morHit(u, v) { if (isMorUnit(u)) u.mor = clamp(u.mor - (u.team === 0 && pk(u.owner, 'duzen') ? v * 0.6 : v), 0, 100); }
// 1.7: YEDEK DALGALARI — sahadaki asker 22'nin altına inince yedekten 12'ye kadar asker kendi kenarından girer
let waves = [], waveInfo = [0, 0];
const waveLeft = team => waves.reduce((a, w) => a + (w.team === team ? Object.values(w.r).reduce((x, y) => x + y, 0) : 0), 0);
function stepWaves(dt) {
  for (const w of waves) {
    let left = 0; for (const k in w.r) left += w.r[k];
    if (!left || (w.team === 0 && wdT !== 0)) continue; // çekilirken yedek gelmez
    w.cd -= dt;
    let alive = 0;
    for (const u of units) if (!u.dead && !u.rout && u.team === w.team && u.owner === w.owner && u.player < 0 && !u.boss && !u.gar) alive++;
    if (alive >= 22 || (alive > 0 && w.cd > 0)) continue;
    const n = Math.min(12, 36 - alive, left), part = {}, keys = ALL_TROOP_KEYS.filter(k => w.r[k] > 0);
    let got = 0;
    while (got < n) for (const k of keys) { if (got >= n) break; if (w.r[k] > 0) { w.r[k]--; part[k] = (part[k] || 0) + 1; got++; } }
    const before = units.length;
    const z = siegeState.active ? (w.team === siegeState.at ? -40 : 31) * siegeState.sw : BF.koy ? (w.team === 0 ? 4 : 50) : (w.team === 0 ? -46 : 46);
    spawnRosterUnits(part, w.team, w.owner, w.team === 0 ? (w.owner === 1 ? 6 : -6) : 0, z, isSiegeMode);
    if (w.al) for (let i = before; i < units.length; i++) units[i].al = w.al;
    const kind = worldState.activeEncounter && worldState.activeEncounter.kind;
    const base1 = (kind === 'siege' ? 80 : kind === 'lord' ? 68 : 55) - (pkSaha('pusucu') ? 15 : 0); pkField();
    for (let i = before; i < units.length; i++) {
      const u = units[i];
      u.mor = u.team === 0 ? clamp(40 + PL(u.owner).morale * 0.5 + u.tier * 3, 30, 100) : clamp(base1 + u.tier * 4 + Math.random() * 8, 30, 100);
      u.mor0 = u.mor; u.rout = 0; teamStart[u.team]++;
    }
    w.cd = 8;
    assignGroupSlots();
    ev(['wv', w.team, w.owner, got]);
  }
  waveInfo = [waveLeft(0), waveLeft(1)];
}
// 1.7: ORTAK KOMUTA — açıkken bir grubun en son emrini hangi komutan verdiyse iki birlik de ona uyar
let jointCmd = 1, ordS = [{}, {}], ordT = [{}, {}], jointLive = false;
function trackOrders() {
  for (const s of [0, 1]) {
    const ord = inputs[s] && inputs[s].ord;
    if (!ord) continue;
    for (const g of ['inf', 'rng', 'cav']) {
      const o = ord[g];
      if (!o) continue;
      if (ordS[s][g] === undefined) { ordS[s][g] = o.s; ordT[s][g] = 0; }
      else if (o.s !== ordS[s][g]) { ordS[s][g] = o.s; ordT[s][g] = performance.now(); }
    }
  }
  jointLive = !!jointCmd && units.some(c => c.player === 0 && !c.dead) && units.some(c => c.player === 1 && !c.dead);
}
function cmdSlot(u) {
  if (!jointLive || u.owner > 1) return u.owner;
  const g = groupOf(u), os = 1 - u.owner;
  return (ordT[os][g] || 0) > (ordT[u.owner][g] || 0) ? os : u.owner;
}
function toggleJoint() {
  if (mode === 'client') send({ t: 'joint' });
  else { jointCmd = jointCmd ? 0 : 1; ev(['jc', jointCmd]); }
}
function initBattleMorale(kind) {
  const base1 = (kind === 'siege' ? 80 : kind === 'lord' ? 68 : 55) - (pkSaha('pusucu') ? 15 : 0); // 1.98.0
  teamStart = [0, 0];
  for (const u of units) {
    if (u.player >= 0 || u.boss || u.cmp) continue; // 1.57.0: yoldaşın morali sarsılmaz
    // Bizimkiler birliğin moraline ve kıdemine, düşman ordunun türüne göre başlar
    u.mor = u.team === 0 ? clamp(40 + PL(u.owner).morale * 0.5 + u.tier * 3, 30, 100) : clamp(base1 + u.tier * 4 + Math.random() * 8, 30, 100);
    u.mor0 = u.mor; u.rout = 0;
    teamStart[u.team]++;
  }
  morT = 0; fightT = 0; wdT = 0; teamMor = [0, 0]; pkField(); // 1.98.0
}
// Sahada düşmanın başı: lord atlı, çete reisi yaya. Ölürse ordusu sarsılır.
function spawnBoss(kind, name, roster) {
  const lord = kind === 'lord';
  let o;
  if (lord) o = { troopKey: 'cav5', role: 'cav', hp: 240, dmg: 40, armor: 9 };
  else {
    const k = ['inf4', 'inf3', 'inf2'].find(x => roster[x]) || 'inf2', t = TROOP_TYPES[k];
    o = { troopKey: k, role: 'inf', hp: Math.round(t.hp * 1.6), dmg: Math.round(t.dmg * 1.15), armor: t.armor + 1 };
  }
  const u = newUnit(1, 0, isSiegeMode ? 42 : 57, { ...o, owner: 2 });
  u.boss = 1; u.bossName = lord ? name : kind === 'caravan' ? 'Kervanbaşı' : kind === 'hideout' ? 'Sığınak Reisi' : 'Çete Reisi';
  if (lord) {
    const h = { id: nextId++, x: u.x, z: u.z, yaw: Math.PI, speed: 0, rider: u.id, ci: 4, team: 1, owner: 2, tier: 5, hp: horseHp(5), dead: 0 };
    horses.push(h); u.mounted = 1; u.horse = h.id;
  }
  bossName = u.bossName;
}
// Komutan geride bekler; düşman yaklaşınca ya da ordusu erirse savaşa girer
function bossHold(u, t) {
  const C = teamCtr[1];
  if (!C || fightT > 75) return null;
  if (t && Math.hypot(t.x - u.x, t.z - u.z) < 15) return null;
  let alive = 0; for (const x of units) if (x.team === 1 && !x.dead && !x.boss && !x.rout) alive++;
  if (alive < teamStart[1] * 0.45) return null;
  return { x: clamp(C.x, -30, 30), z: Math.min(C.z + 9, bfB() - 6) };
}
// Düşmanın savaş planı (yalnız açık arazide): ordunun yapısına göre seçilir
function pickEnemyPlan(kind) {
  eOrd = null; ePlan = '';
  if (siegeState.active) return;
  if (BF.koy) { ePlan = 'hat'; eOrd = { inf: { c: 'charge', s: 1 }, rng: { c: 'charge', s: 1 }, cav: { c: 'charge', s: 1 } }; return; } // 1.97.0: köyü basan çete dosdoğru girer
  const c = { inf: 0, rng: 0, cav: 0 }; let n = 0;
  for (const u of units) if (u.team === 1 && !u.boss) { c[groupOf(u)]++; n++; }
  if (!n) return;
  const r = Math.random(), rngS = c.rng / n, cavS = c.cav / n;
  if (kind === 'lord') ePlan = rngS >= 0.25 && r < 0.6 ? 'savunma' : cavS >= 0.2 && r < 0.85 ? 'kanat' : 'hat';
  else ePlan = rngS >= 0.3 && r < 0.45 ? 'savunma' : cavS >= 0.25 && r < 0.55 ? 'kanat' : 'hat';
  if (BF.k === 'tepe' && BF.sd === 1) ePlan = 'savunma'; // 1.7: tepeyi tutan düşman yerinden kımıldamaz
  // 1.56: düşman kendi yarısındaki en yüksek yeri bulur; yükseklik onun lehineyse oradan beklemeyi seçer
  let hx = 0, hz = 38, hh = -1e9;
  for (let x = -36; x <= 36; x += 6) for (let z = 28; z <= 50; z += 4) { const h = H(x, z) - Math.abs(x) * 0.03; if (h > hh) { hh = h; hx = x; hz = z; } }
  let mine = -1e9; for (let x = -36; x <= 36; x += 12) for (let z = -50; z <= -28; z += 11) mine = Math.max(mine, H(x, z));
  if (hh - mine > 2.2 && ePlan === 'hat' && r < 0.75) ePlan = 'savunma';
  eOrd = { inf: { c: 'charge', s: 1 }, rng: { c: 'charge', s: 1 }, cav: { c: 'charge', s: 1 } };
  if (ePlan === 'savunma') {
    // 1.56: piyade tepenin önünde, okçular tepede, atlı kanatta
    eOrd.inf = { c: 'hold', s: 1, p: { x: hx, z: hz - 5 }, f: Math.PI };
    eOrd.rng = { c: 'hold', s: 1, p: { x: hx, z: hz + 2 }, f: Math.PI };
    eOrd.cav = { c: 'hold', s: 1, p: { x: clamp(hx + (r < 0.5 ? -1 : 1) * 18, -50, 50), z: hz }, f: Math.PI };
  } else if (ePlan === 'kanat') {
    eOrd.cav = { c: 'flank', s: 1, sd: Math.random() < 0.5 ? 1 : -1 };
  }
}
// Savunan düşman bekledikçe sabrı tükenir: süre, kayıp ya da biten oklar onu hücuma kaldırır
function stepEnemyPlan(alive1) {
  if (ePlan !== 'savunma' || !eOrd) return;
  let ammo = 0, archers = 0;
  for (const u of units) if (u.team === 1 && !u.dead && u.role === 'rng') { archers++; ammo += u.ammo; }
  const lost = teamStart[1] ? 1 - alive1 / teamStart[1] : 0;
  if (fightT > 45 || lost > 0.3 || (archers && ammo / archers < ARROWS_AI * 0.25)) {
    ePlan = 'hat';
    eOrd = { inf: { c: 'charge', s: 2 }, rng: { c: 'charge', s: 2 }, cav: { c: 'charge', s: 2 } };
    ev(['k', '⚔️ Düşman hattını bıraktı, hücuma geçti!']);
  }
}
// Bir asker düşünce yakınındakiler sarsılır, düşmanları cesaret bulur
function moraleOnDeath(t) {
  if (t.boss) {
    for (const u of units) if (u.team === t.team) morHit(u, 30);
    ev(['k', `☠ ${t.bossName} düştü! Düşman saflarında panik var.`]);
    return;
  }
  if (t.player >= 0) {
    for (const u of units) if (u.team === t.team) morHit(u, u.owner === t.player ? 20 : 8);
    return;
  }
  for (const u of units) {
    if (!isMorUnit(u)) continue;
    const d = Math.hypot(u.x - t.x, u.z - t.z);
    if (d > 10) continue;
    if (u.team === t.team) morHit(u, d < 4 ? 9 : 5); else u.mor = Math.min(100, u.mor + 1.5);
  }
}
function startRout(u) {
  u.rout = 1; u.routT = 0; u.tgt = null; u.atk = 0; u.block = 0; u.blockT = 0; u.inWall = 0;
  // Bozgun bulaşıcıdır: yanındakilerin de yüreği ağzına gelir
  for (const a of units) if (a !== u && a.team === u.team && isMorUnit(a) && !a.rout && Math.hypot(a.x - u.x, a.z - u.z) < 8) a.mor = Math.max(0, a.mor - 6);
}
// Yarım saniyede bir: kuşatılma, ordunun erimesi, komutanın yakınlığı ve sükûnet morali değiştirir
function stepMorale(dt) {
  morT -= dt; if (morT > 0) return; morT = 0.5;
  const alive = [0, 0];
  for (const u of units) if (!u.dead && !u.rout && u.player < 0 && !u.boss) alive[u.team]++;
  const leaders = units.filter(u => !u.dead && !u.rout && (u.player >= 0 || u.boss));
  const routs = [0, 0], rallies = [0, 0], sum = [0, 0], cnt = [0, 0];
  for (const u of units) {
    if (!isMorUnit(u)) continue;
    let en = 0, al = 0, nearE = 99;
    for (const o of units) {
      if (o.dead || o === u) continue;
      const d = Math.abs(o.x - u.x) + Math.abs(o.z - u.z) < 20 ? Math.hypot(o.x - u.x, o.z - u.z) : 99;
      if (o.team !== u.team) { if (d < nearE) nearE = d; if (d < 5 && !o.rout) en++; }
      else if (d < 5 && !o.rout) al++;
    }
    const lead = leaders.some(l => l.team === u.team && (u.team === 1 || l.player === u.owner) && Math.hypot(l.x - u.x, l.z - u.z) < 12);
    let dm = 0;
    if (en >= 2 && en > al + 1) dm -= en >= 4 ? 3.5 : 2; // etrafı sarıldı
    const lost = teamStart[u.team] ? 1 - alive[u.team] / teamStart[u.team] : 0;
    if (lost > 0.7) dm -= 4; else if (lost > 0.5) dm -= 2.5; else if (lost > 0.3) dm -= 1;
    // Sayıca ezilen taraf yılar
    const ratio = alive[1 - u.team] / Math.max(1, alive[u.team]);
    if (ratio > 2) dm -= 2; else if (ratio > 1.4) dm -= 1;
    if (nearE > 15) dm += u.rout ? 2 : 1.5;
    if (lead) dm += u.rout ? 3 : 1;
    if (dm < 0 && u.team === 0 && pk(u.owner, 'duzen')) dm *= 0.6; // 1.98.0
    u.mor = clamp(u.mor + dm, 0, Math.max(u.mor0 || 70, 50) + 10);
    if (siegeState.active && u.team !== siegeState.at) u.mor = Math.max(u.mor, 5); // kuşatılan kalede kaçacak yer yok
    if (!u.rout && lead && u.team === 0 && u.mor < 5 && pk(u.owner, 'ruh')) u.mor = 5; // 1.98.0: komutanının yanındaki kaçmaz
    if (!u.rout && u.mor <= 0 && !u.onWall) { startRout(u); routs[u.team]++; }
    else if (u.rout && !u.wd && u.mor >= ROUT_RALLY && nearE > 8) { u.rout = 0; rallies[u.team]++; }
    sum[u.team] += u.rout ? 0 : u.mor; cnt[u.team]++;
  }
  teamMor = [0, 1].map(i => cnt[i] ? Math.round(sum[i] / cnt[i]) : 0);
  // Ordusu dağılan komutan da kaçar
  const boss = units.find(u => u.boss && !u.dead && !u.rout);
  if (boss && teamStart[1] && !alive[1] && (units.some(u => u.team === 1 && u.rout) || boss.hp < boss.max * 0.6)) {
    boss.rout = 1; boss.routT = 0; boss.tgt = null;
    ev(['k', `🏳️ ${boss.bossName} ordusu dağılınca kaçıyor!`]);
  }
  stepEnemyPlan(alive[1]);
  if (routs[0]) ev(['k', `🏳️ ${routs[0]} askerin bozguna uğradı, kaçıyor!`]);
  if (routs[1]) ev(['k', `🏳️ ${routs[1]} düşman askeri kaçıyor!`]);
  if (rallies[0]) ev(['k', `🚩 ${rallies[0]} askerin toparlandı.`]);
  if (rallies[1]) ev(['k', `⚠ ${rallies[1]} düşman askeri toparlandı.`]);
}
// Bozguna uğrayan asker dövüşmez; kendi gerisine, düşmandan uzağa koşar
function routUpdate(u, dt) {
  u.routT = (u.routT || 0) + dt; u.block = 0; u.blockT = 0; u.atk = 0;
  if (siegeState.active && u.brg) { // 1.36.4: kuşatma kulesinin tepesinde bozulan asker merdiven ağzına gidip iner (arka kenara sıkışmaz)
    const S = siegeState, hz = S.towZ - 0.4;
    if (Math.hypot(u.x - S.towX, u.z * S.sw - hz) > 1.0) siegeMove(u, S.towX, hz, dt, 3.4); // birkaç kişi aynı anda ağza yığılsa da iner
    else { const l = towLad(u, -1); if (l) { u.brg = 0; u.lad = l; u.climb = 0.999; u.cdir = -1; } }
    return;
  }
  const sgn = u.team === 0 ? -1 : 1, edge = siegeState.active ? 40.5 : BF.koy ? (u.team ? 57 : 28) : BATTLE_BOUND - 3;
  let nearE = 99, ex = 0, ez = 0;
  for (const e of units) {
    if (e.dead || e.team === u.team) continue;
    const d = Math.hypot(e.x - u.x, e.z - u.z);
    if (d < nearE) { nearE = d; ex = e.x; ez = e.z; }
  }
  if (u.z * sgn >= edge || (nearE > 30 && u.routT > 6)) return fleeField(u);
  // 1.36: avluda bozulan saldıran binalara takılmasın: önce kırık kapıya / gediğe koşar
  const S = siegeState;
  if (S.active && u.team === S.at && !u.onWall && !u.stair && !u.mounted && (S.gateBroken || S.brOpen)) {
    const lz = u.z * S.sw, ex = S.gateBroken ? 0 : S.brX;
    if (lz > SG.WZ - SG.WT - 0.5) {
      if (sgSep() && S.igOpen && sgIn2(u.x, lz)) { siegeMove(u, SG.ig[0], Math.abs(u.x - SG.ig[0]) > 1.5 ? SG.IZ + 2 : SG.IZ - 3, dt, 4.3); return; }
      siegeMove(u, ex, Math.abs(u.x - ex) > 1.4 && lz > SG.WZ + SG.WT ? SG.WZ + SG.WT + 2.5 : SG.WZ - SG.WT - 4, dt, 4.3); return;
    }
  }
  let mx = 0, mz = sgn;
  if (nearE < 8) { const d = nearE || 1; mx += (u.x - ex) / d * 0.8; mz += (u.z - ez) / d * 0.8; }
  const L = Math.hypot(mx, mz) || 1; mx /= L; mz /= L;
  if (u.mounted) { const h = hb(u.horse); if (h) rideHorse(u, h, mx, mz, (u.moveSpd || 9.4) * 1.05, dt); return; }
  const sp = (u.moveSpd || 4.1) * (u.wd && pk(u.owner, 'cekilis') ? 1.3 : 1.05) * (u.stagger > 0 ? 0.3 : 1), k = Math.min(1, 8 * dt);
  u.vx = lerp(u.vx, mx * sp, k); u.vz = lerp(u.vz, mz * sp, k);
  u.x += u.vx * dt; u.z += u.vz * dt;
  u.yaw = turnTo(u.yaw, Math.atan2(mx, mz), 8 * dt); u.aim = u.yaw;
}
// Savaş alanından kurtulan asker sahadan çıkar ama ölmez (birliğe döner)
function fleeField(u) {
  u.fled = 1; u.dead = 1; u.deadT = 0; u.rout = 0;
  if (u.mounted) { const h = hb(u.horse); if (h) horses = horses.filter(x => x !== h); u.mounted = 0; u.horse = 0; }
}
// 1.3: oyuncu savaştan çekilir — askerler geri kaçar, birkaç saniye sonra savaş biter
function startWithdraw() {
  if (gameState === 'battle' && siegeState.walk) { if (siegeState.arena) return endArenaMatch(-2); return endWalk(); } // 1.36.11: arenada ÇEKİL yalnız maçı bitirir; oyuncu arena önünde gezintiye döner
  if (gameState !== 'battle' || deployT > 0 || wdT > 0) return;
  wdT = 6;
  for (const u of units) if (u.team === 0 && u.player < 0 && !u.dead) { u.rout = 1; u.wd = 1; u.routT = 0; u.tgt = null; }
  ev(['k', '🏃 Geri çekilme borusu çaldı! Birlik savaş alanından çekiliyor…']);
}

function aiUpdate(u, dt) {
  const sgA = siegeState.active && !siegeState.kt; // 2.5.0: kuşatma testinde herkes surun dışında, düz meydan dövüşü
  if (u.walkG) return walkGuard(u, dt);
  if (u.les) return lesTrainer(u, dt); // 1.76.0: talim dersi
  if (u.aOut) { u.vx *= 0.8; u.vz *= 0.8; u.atk = 0; u.block = 0; u.tgt = null; return; } // 1.36.10: arenada yenilen kenarda kalır
  if (u.rout) return routUpdate(u, dt);
  if (u.bal) { u.vx = u.vz = 0; u.atk = 0; u.block = 0; u.rangedMode = 0; return; } // 1.36.9: balista nişancısı yerinden ayrılmaz (balistayı stepSiegeWeapons kullanır)
  u.think -= dt;
  if (u.think <= 0 || !u.tgt || u.tgt.dead) {
    u.think = 0.5 + Math.random() * 0.4;
    if (u.role === 'rng') {
      u.tgt = archerTarget(u, bfVis());
    } else {
      u.tgt = sgA && u.team === 0 && u.team !== siegeState.at && !u.mounted ? sgDefTarget(u) : smartTarget(u); // 1.36.4: savunan, ulaşabileceği tehdidi seçer
    }
  }
  let t = u.tgt;

  if (!u.rangedMode) {
    for (const e of units) {
      if (e.dead || e.team === u.team || !e.atk || e.atkT > ATK_STRIKE || u.react[e.id] === e.atkId) continue;
      if (Math.hypot(e.x - u.x, e.z - u.z) > 3.5) continue;
      u.react[e.id] = e.atkId;
      if (!u.atk && Math.random() < (0.3 + u.tier * 0.05 + (u.hp < (u.max || 1) * 0.35 ? 0.2 : 0))) { u.blockT = 0.65; u.aim = u.yaw = Math.atan2(e.x - u.x, e.z - u.z); } // 1.56: yaralı asker daha çok savunur
    }
  }
  u.blockT -= dt;
  u.block = u.blockT > 0 && !u.rangedMode && !u.atk && u.stagger <= 0 ? 1 : 0;

  let holdFire = false, commander = null, o = null;
  if (u.team === 0) {
    const cs = cmdSlot(u); // 1.7: ortak komutada grubun son emrini veren komutan
    commander = units.find(c => c.player === cs && !c.dead);
    const ownerInp = inputs[cs];
    if (ownerInp) { holdFire = ownerInp.holdFire; o = ownerInp.ord && ownerInp.ord[groupOf(u)]; }
  } else if (eOrd && !u.boss) o = eOrd[groupOf(u)]; // 1.3: düşman planının emri
  if (u.cmp) { commander = units.find(c => c.player === u.owner && !c.dead); o = cmpOrder(u, commander); } // 1.57.0: yoldaş kendi komutanının yanında
  const activeCmd = o ? o.c : 'charge';
  if (o && u.ordS !== o.s) { u.ordS = o.s; u.flanked = 0; u.flkStage = 0; }
  u.inWall = 0;
  // 1.2: "tut" ve "kalkan duvarı"nda askerin saftaki yeri
  const slot = o && o.p && (activeCmd === 'hold' || activeCmd === 'wall') && u.gN ? slotPos(u, o) : null;
  // Geri çekilen asker dövüşmez
  if (activeCmd === 'retreat') t = null;
  // 1.20: yaya mızrakçı hızla yaklaşan atlıyı görünce diz çöker, mızrağın dibini yere dayar ve ucunu ata çevirir
  u.brace = 0;
  if (u.spear && !u.mounted && !u.rangedMode && activeCmd !== 'retreat' && !u.atk && u.stagger <= 0) {
    let cav = null, cd = 10;
    for (const e of units) {
      if (e.dead || e.team === u.team || !e.mounted) continue;
      const dx = e.x - u.x, dz = e.z - u.z, d = Math.hypot(dx, dz);
      if (d >= cd || d < 2.6) continue; // dibine giren atlıyla diz çökmeden dövüşür
      const h = hb(e.horse); if (!h || h.speed < 6) continue;
      if ((Math.sin(h.yaw) * -dx + Math.cos(h.yaw) * -dz) / d < 0.5) continue; // at bize doğru gelmiyor
      cd = d; cav = e;
    }
    if (cav) {
      u.brace = 1; u.yaw = turnTo(u.yaw, Math.atan2(cav.x - u.x, cav.z - u.z), 7 * dt); u.aim = u.yaw;
      u.vx *= 0.5; u.vz *= 0.5; u.block = 0; u.blockT = 0;
      return;
    }
  }

  // Kalkanlı asker blok yapan rakibe kalkanla dalar
  if (activeCmd !== 'retreat' && u.shield && !u.mounted && t && t.block && u.cd <= 0 && !u.atk && u.stagger <= 0 && Math.hypot(t.x - u.x, t.z - u.z) < 1.9 && Math.random() < 0.3) {
    startAtk(u, 6); u.cd = 2.4 + Math.random() * 1.3;
  }

  // Okçu / Arbaletçi Yapay Zekâsı (1.1: oku biten okçu kılıçla dövüşür)
  if (u.role === 'rng' && (u.ammo > 0 || u.onWall)) {
    const distToEnemy = t ? Math.hypot(t.x - u.x, t.z - u.z) : 999;
    u.drw = 0;
    if (!u.onWall && distToEnemy < 4.5) {
      u.rangedMode = 0;
    } else {
      u.rangedMode = 1;
      const isXbow = isXbK(u.troopKey);
      const reloadBase = u.troopKey === 'rng2' ? 2.8 : u.troopKey === 'hxb' ? 5.6 : (isXbow ? 4.6 : 3.4); // 1.36.9: ağır arbalet en uzun kurulur // 1.9: gerçekçi dolum
      const spread = (u.tier >= 2 ? 0.045 : 0.09) * (BF.w === 'yagmur' ? 1.8 : 1) * (u.team === 0 && !u.al && pk(u.owner, 'okcubasi') ? 0.45 : 1); // 1.7: yağmurda isabet düşer, sis ve gecede görüş kısalır
      const vis = bfVis() + (isSiegeMode || !t ? 0 : clamp((H(u.x, u.z) - H(t.x, t.z)) * 1.3, 0, 10)); // 1.56: yüksekteki okçu daha uzağa atar

      if (u.onWall) {
        u.vx = 0; u.vz = 0;
        if (t && distToEnemy < vis + 4) {
          const want = Math.atan2(t.x - u.x, t.z - u.z);
          u.yaw = turnTo(u.yaw, want, 6 * dt); u.aim = u.yaw;
          u.shootCd -= dt; u.drw = clamp(1 - u.shootCd / 0.9, 0, 1);
          if (u.shootCd <= 0) {
            const pitch = computeBallisticPitch(t.x - u.x, (t.yOffset || 0) - u.yOffset, t.z - u.z, u.troopKey === 'hxb' ? 74 : isXbow ? 65 : 55);
            fireProjectile(u, u.aim + (Math.random() - 0.5) * spread, pitch, isXbow);
            u.shootCd = reloadBase;
          }
        }
        return;
      }

      let moveTarget = null;
      const sgIn = siegeArcherGoal(u, t, activeCmd);
      // 1.56: yakına gelen piyadeden okçu birkaç adım geri çekilip atmayı sürdürür (sınırlı süre; sonra kılıca sarılır)
      const kite = !sgA && !slot && activeCmd !== 'retreat' && t && !t.rangedMode && t.role !== 'rng' && distToEnemy < 9 && distToEnemy > 4.5 && (u.kiteT || 0) < 5;
      if (kite) u.kiteT = (u.kiteT || 0) + dt; else if (distToEnemy > 16) u.kiteT = 0;
      if (kite) {
        const ax = u.x - t.x, az = u.z - t.z, ad = Math.hypot(ax, az) || 1, B = bfB() - 6;
        moveTarget = { x: clamp(u.x + ax / ad * 6, -B, B), z: clamp(u.z + az / ad * 6, -B, B) };
      } else if (sgIn) {
        moveTarget = sgIn;
      } else if (slot) {
        moveTarget = slot;
      } else if (activeCmd === 'retreat') {
        moveTarget = retreatPos(u);
      } else if (activeCmd === 'flank' && !u.flanked && (moveTarget = flankGoal(u, o))) {
        // kanada doğru yürüyor
      } else if (commander && activeCmd === 'follow') {
        const ang = (u.formIdx * 1.1) + commander.yaw;
        moveTarget = { x: commander.x - Math.sin(ang) * 4.5, z: commander.z - Math.cos(ang) * 4.5 };
      } else if (commander && activeCmd === 'line') {
        const rightX = Math.cos(commander.yaw), rightZ = -Math.sin(commander.yaw);
        const fwdX = Math.sin(commander.yaw), fwdZ = Math.cos(commander.yaw);
        const offset = (((u.gIdx ?? u.formIdx) % 7) - 3) * (o && o.l ? 2.8 : 1.6);
        moveTarget = { x: commander.x + rightX * offset - fwdX * 2.5, z: commander.z + rightZ * offset - fwdZ * 2.5 };
      } else if (t && distToEnemy > Math.min(25, vis - 4)) {
        moveTarget = { x: t.x, z: t.z };
      }

      if (moveTarget && Math.hypot(moveTarget.x - u.x, moveTarget.z - u.z) > 1.2) {
        const dx = moveTarget.x - u.x, dz = moveTarget.z - u.z, d = Math.hypot(dx, dz);
        u.yaw = turnTo(u.yaw, Math.atan2(dx, dz), 7 * dt); u.aim = u.yaw;
        u.vx = lerp(u.vx, (dx / d) * (u.moveSpd || 4.0), 8 * dt);
        u.vz = lerp(u.vz, (dz / d) * (u.moveSpd || 4.0), 8 * dt);
        u.x += u.vx * dt; u.z += u.vz * dt;
      } else {
        u.vx *= 0.8; u.vz *= 0.8;
        if (slot && (!t || distToEnemy > vis)) { u.yaw = turnTo(u.yaw, o.f || 0, 5 * dt); u.aim = u.yaw; }
        if (t && !holdFire && distToEnemy < vis) {
          const want = Math.atan2(t.x - u.x, t.z - u.z);
          u.yaw = turnTo(u.yaw, want, 7 * dt); u.aim = u.yaw;
          u.shootCd -= dt; u.drw = clamp(1 - u.shootCd / 0.9, 0, 1);
          if (u.shootCd <= 0) {
            const pitch = computeBallisticPitch(t.x - u.x, H(t.x, t.z) + (t.yOffset || 0) - H(u.x, u.z) - (u.yOffset || 0), t.z - u.z, isXbow ? 65 : 55);
            fireProjectile(u, u.aim + (Math.random() - 0.5) * spread, pitch, isXbow);
            u.shootCd = reloadBase;
          }
        }
      }
      return;
    }
  }

  if (sgA && u.brg) { // 1.36.4: kule köprüsünden sura yürür; köprü ucunu tutan düşmanla dövüşür
    const near = t && Math.hypot(t.x - u.x, t.z - u.z) < 2.6 && Math.abs((t.yOffset || 0) - (u.yOffset || 0)) < 1.5;
    if (!near) { siegeMove(u, siegeState.towX + ((u.id % 3) - 1) * 0.5, SG.WZ - 0.1, dt, 3.4); return; }
  }
  const defA = sgA && u.team === 0 && u.team !== siegeState.at; // 1.36.4: savunan müttefik
  if (defA && siegeDefendAI(u, t, slot, activeCmd, dt)) return;
  // 1.6: kuşatmada saldıran piyade seçilen yönteme göre koçbaşını/kuleyi iter, merdivene koşar ya da gediği bekler
  if (sgA && u.team === siegeState.at && !u.boss && (u.team === 1 || activeCmd === 'charge') && siegeAttackAI(u, t, dt)) return;
  if (sgA && !defA && !u.mounted && (u.team === 1 || activeCmd === 'charge' || u.onWall || u.stair || u.istair) && siegeLevelAI(u, t, dt)) return;

  let orderGoal = null, faceYaw = null;
  if (slot) {
    // Tut / kalkan duvarı: saftaki yerini koru, yalnız yakına gelen düşmanla dövüş
    const wall = activeCmd === 'wall';
    const leash = wall ? 2.4 : (u.mounted ? 9 : 5.5);
    const near = t && Math.hypot(t.x - slot.x, t.z - slot.z) < leash;
    if (wall && !u.mounted) {
      u.inWall = u.shield;
      const dx = slot.x - u.x, dz = slot.z - u.z, d = Math.hypot(dx, dz);
      const k = Math.min(1, 8 * dt);
      const sp = d > 0.25 ? Math.min(d * 3, (u.moveSpd || 4.1) * (near ? 0.4 : 0.9)) : 0;
      u.vx = lerp(u.vx, d > 0.01 ? dx / d * sp : 0, k); u.vz = lerp(u.vz, d > 0.01 ? dz / d * sp : 0, k);
      u.x += u.vx * dt; u.z += u.vz * dt;
      const want = near ? Math.atan2(t.x - u.x, t.z - u.z) : (o.f || 0);
      u.yaw = turnTo(u.yaw, want, 7 * dt); u.aim = u.yaw;
      const td = near ? Math.hypot(t.x - u.x, t.z - u.z) : 99;
      const reach = (t && t.mounted ? 2.4 : 1.9) + (u.spear ? 0.4 : 0);
      if (td < reach + 0.4 && u.cd <= 0 && u.stagger <= 0 && !u.atk) { startAtk(u, Math.random() < 0.75 ? smartDir(u) : 1 + Math.floor(Math.random() * 4)); u.cd = 1.9 + Math.random() * 1.7; u.blockT = 0; }
      else if (u.shield && !u.atk && u.stagger <= 0) { u.block = 1; u.blockT = Math.max(u.blockT, 0.2); }
      return;
    }
    if (!near) { orderGoal = slot; faceYaw = o.f || 0; }
  } else if (activeCmd === 'retreat') {
    orderGoal = retreatPos(u); faceYaw = u.team ? Math.PI : 0;
  } else if (u.boss) {
    const back = bossHold(u, t);
    if (back && Math.hypot(back.x - u.x, back.z - u.z) > 2.5) { orderGoal = back; faceYaw = Math.PI; }
    else if (back) { u.vx *= 0.8; u.vz *= 0.8; if (u.mounted) { const h = hb(u.horse); if (h) rideHorse(u, h, 0, 0, 9, dt); } return; }
  } else if (activeCmd === 'flank' && !u.flanked) {
    const w = flankGoal(u, o);
    if (w && !(t && Math.hypot(t.x - u.x, t.z - u.z) < 3)) orderGoal = w;
    else if (w) flankArrive(u);
  } else if (u.team === 0 && commander) {
    if (activeCmd === 'follow') {
      const ang = (u.formIdx * 1.1) + commander.yaw;
      const rad = 2.4 + (u.formIdx % 3) * 1.1;
      orderGoal = { x: commander.x - Math.sin(ang) * rad, z: commander.z - Math.cos(ang) * rad };
      if (t && Math.hypot(t.x - u.x, t.z - u.z) < 3.6) orderGoal = null;
    } else if (activeCmd === 'line') {
      const rightX = Math.cos(commander.yaw), rightZ = -Math.sin(commander.yaw);
      const fwdX = Math.sin(commander.yaw), fwdZ = Math.cos(commander.yaw);
      const fi = u.gIdx ?? u.formIdx, gap = o && o.l ? 2.6 : 1.45;
      const offset = ((fi % 7) - 3) * gap;
      const row = Math.floor(fi / 7) * gap * 1.1;
      orderGoal = { x: commander.x + rightX * offset + fwdX * (2.2 - row), z: commander.z + rightZ * offset + fwdZ * (2.2 - row) };
      if (t && Math.hypot(t.x - u.x, t.z - u.z) < 3.2) orderGoal = null;
    }
  }

  if (orderGoal && sgA && u.team === 0 && !u.mounted) { // 1.36.4: emirdeki yer başka kattaysa (sur, avlu, iç avlu) merdiven/kapıdan yol bul
    const glz = orderGoal.z * siegeState.sw;
    if (siegeNav(u, orderGoal.x, glz, sgPointLevel(orderGoal.x, glz), dt)) return;
  }
  if (orderGoal) {
    const dx = orderGoal.x - u.x, dz = orderGoal.z - u.z, d = Math.hypot(dx, dz);
    if (u.mounted) {
      const h = hb(u.horse);
      if (h) rideHorse(u, h, d > 1 ? dx / d : 0, d > 1 ? dz / d : 0, u.moveSpd || 9.0, dt);
      return;
    }
    if (d > 0.7) {
      const want = Math.atan2(dx, dz);
      u.yaw = turnTo(u.yaw, want, 8 * dt); u.aim = u.yaw;
      u.vx = lerp(u.vx, (dx / d) * (u.moveSpd || 4.2), 8 * dt);
      u.vz = lerp(u.vz, (dz / d) * (u.moveSpd || 4.2), 8 * dt);
      u.x += u.vx * dt; u.z += u.vz * dt;
    } else {
      u.vx *= 0.8; u.vz *= 0.8;
      const fy = faceYaw ?? (commander ? commander.aim : null);
      if (fy !== null) { u.yaw = turnTo(u.yaw, fy, 6 * dt); u.aim = u.yaw; }
    }
    return;
  }

  if (!t) {
    u.vx *= 0.9; u.vz *= 0.9;
    if (u.mounted) { const h = hb(u.horse); if (h) rideHorse(u, h, 0, 0, u.moveSpd || 9, dt); }
    return;
  }

  const dx = t.x - u.x, dz = t.z - u.z, d = Math.hypot(dx, dz), want = Math.atan2(dx, dz);
  if (u.mounted) {
    const h = hb(u.horse); if (!h) return;
    u.aim = want;
    // 1.1: atlı hücumu — vur, içinden geç, açılıp yeniden hücum et (kalabalıkta saplanmaz)
    const lead = 3.0 + h.speed * 0.4;
    if (d < lead && u.cd <= 0) { startAtk(u, smartDir(u)); u.cd = 1.7 + Math.random() * 0.9; } // 1.22: hedefin tarafından yukarıdan aşağı
    if (u.wheel) {
      const wx = u.wheel.x - u.x, wz = u.wheel.z - u.z, wd = Math.hypot(wx, wz);
      u.wheelT -= dt;
      if (wd > 3 && u.wheelT > 0) { rideHorse(u, h, wx / wd, wz / wd, u.moveSpd || 9.4, dt); return; }
      u.wheel = null;
    }
    rideHorse(u, h, dx / d, dz / d, u.moveSpd || 9.4, dt);
    if (d < 2.2 || (d < 5 && h.speed < 3)) {
      const B = bfB() - 6, side = (Math.random() - 0.5) * 10;
      u.wheel = { x: clamp(u.x + Math.sin(h.yaw) * 16 + Math.cos(h.yaw) * side, -B, B), z: clamp(u.z + Math.cos(h.yaw) * 16 - Math.sin(h.yaw) * side, -B, B) };
      u.wheelT = 3.5;
    }
    return;
  }
  if (!u.blockT || u.blockT <= 0) { u.yaw = turnTo(u.yaw, want, 7 * dt); u.aim = u.yaw; }
  const range = (t.mounted ? 2.4 : 1.9) + (u.spear ? 0.4 : 0);
  const moraleSpd = u.team === 0 ? moraleSpdOf(moraleOf(u.owner)) : 1.0;
  // 1.12: yakın dövüş — vuruşa hazır değilken mesafe korur ve rakibin etrafında döner;
  // hazır olunca öne atılıp vurur, vurduktan sonra geri adım atar. Kendi askerlerine yapışmaz.
  const walkSp = (u.moveSpd || 3.5) * moraleSpd;
  let sp = 0, side = 0, sepX = 0, sepZ = 0;
  if (d > 4.5) {
    sp = (u.block ? 2.0 : walkSp) * (d > 20 && !u.boss ? 0.6 : 1);
    if (!u.boss && u.player < 0 && !sgA && d > 12) {
      // 1.56: saf bütünlüğü — grubunun önüne fırlayan yavaşlar, geride kalan hızlanır
      const C = grpCtr[u.team + groupOf(u)];
      if (C) { const ah = ((u.x - C.x) * dx + (u.z - C.z) * dz) / d; if (ah > 5) sp *= 0.45; else if (ah < -6) sp *= 1.2; }
      // 1.56: ok yiyen kalkanlı piyade kalkanını kaldırarak ilerler
      if (u.shield && (u.arT || 0) > 0 && u.cd <= 0.2 && !u.atk) { u.block = 1; u.blockT = Math.max(u.blockT, 0.15); sp = Math.min(sp, 2.4); }
    }
  } else {
    u.circT = (u.circT || 0) - dt;
    if (u.circT <= 0) { u.circT = 1.2 + Math.random() * 2.2; u.strafe = Math.random() < 0.2 ? 0 : (Math.random() < 0.5 ? -1 : 1) * (0.7 + Math.random() * 0.7); }
    const pd = range + 0.75;
    if (u.atk) sp = d > range - 0.25 ? 1.3 : 0;                                    // vuruş sürerken geri kaçmaz
    else if (u.backT > 0) { u.backT -= dt; sp = -1.5; side = u.strafe * 0.5; }      // vurdu, geri çekiliyor
    else if (u.cd <= 0.15 && u.stagger <= 0) { sp = d > range - 0.15 ? walkSp * 0.9 : 0; side = u.strafe * 0.3; } // hamle
    else { sp = clamp((d - pd) * 2.2, -1.6, 2.2); side = u.strafe; }                 // kollama
    if (d < 1.0) sp = Math.min(sp, -1.2);
    for (const a of units) {
      if (a === u || a.dead || a.team !== u.team || a.mounted) continue;
      const ox = u.x - a.x, oz = u.z - a.z, q2 = ox * ox + oz * oz;
      if (q2 < 1.6 && q2 > 1e-4) { const q = Math.sqrt(q2), f = (1.27 - q) / q; sepX += ox * f; sepZ += oz * f; }
    }
  }
  if (u.stagger > 0) { sp *= 0.3; side *= 0.3; }
  const fx = Math.sin(want), fz = Math.cos(want);
  const k = Math.min(1, 8 * dt);
  u.vx = lerp(u.vx, fx * sp - fz * side + sepX * 2.2, k); u.vz = lerp(u.vz, fz * sp + fx * side + sepZ * 2.2, k);
  u.x += u.vx * dt; u.z += u.vz * dt;
  if (d < range + 0.5 && u.cd <= 0 && u.stagger <= 0 && !u.block) {
    startAtk(u, Math.random() < 0.75 ? smartDir(u) : 1 + Math.floor(Math.random() * 4));
    u.cd = 1.6 + Math.random() * 1.8; // 1.9: durmadan sallamaz; bekler, kollar, sonra vurur
    u.backT = Math.random() < 0.7 ? 0.45 + Math.random() * 0.5 : 0;
  }
}

// 1.6: kuşatma araçları — koçbaşı, kuşatma kulesi, mancınık; merdiven doluluğu; burçtaki okçuların inmesi
const pushersAt = (x, lz, r) => { const S = siegeState; let n = 0; for (const u of units) if (!u.dead && u.team === S.at && !u.onWall && !u.stair && !u.climb && Math.hypot(u.x - x, u.z * S.sw - lz) < r) n++; return n; };
function stepSiegeRam(dt) {
  const S = siegeState;
  if (!S.active) return;
  // 1.36.9: kapı üstündeki görünmez yağ, görünen kızgın yağ kazanına dönüştü (stepSiegeWeapons)
  if (S.meth === 'ram' && S.gateBroken && S.ramZ > 1) S.ramZ = Math.max(1, S.ramZ - 2.2 * dt); // 1.35: kapı kırılınca koçbaşı geri çekilir, kapıyı tıkamaz
  if (S.meth === 'ram' && !S.gateBroken) {
    const pushers = pushersAt(0, S.ramZ, 3.6);
    if (pushers > 0 && S.ramZ < 14.3) S.ramZ = Math.min(14.3, S.ramZ + Math.min(2.7, 0.55 + pushers * 0.35) * dt);
    if (S.ramZ >= 14.2 && pushers > 0) {
      S.ramHitCd -= dt;
      if (S.ramHitCd <= 0) {
        S.ramHitCd = 2.0;
        S.gateHp = Math.max(0, S.gateHp - (48 + pushers * 12));
        ev(['ram', 0, 18 * S.sw, 1]);
        if (S.gateHp <= 0) { S.gateBroken = true; ev(['k', '💥 Koçbaşı sur kapısını parçaladı! Avluya girin!']); }
      }
    }
  }
  if (S.meth === 'tow' && !S.towOn) {
    const pushers = pushersAt(S.towX, S.towZ, 3.9);
    if (pushers > 0) S.towZ = Math.min(14.6, S.towZ + Math.min(1.5, 0.3 + pushers * 0.2) * dt);
    if (S.towZ >= 14.6) { S.towOn = 1; ev(['k', '🗼 Kuşatma kulesi surlara dayandı! Kulenin arkasından girip içindeki merdivenle çıkın, köprüden sura geçin!']); }
  }
  if (S.meth === 'cat' && !S.brOpen) {
    S.catCd -= dt;
    if (S.catCd <= 0) {
      S.catCd = 5;
      S.brHp = Math.max(0, S.brHp - 75);
      ev(['cat', S.brX, 18 * S.sw, SG_CAT[0], SG_CAT[1] * S.sw]);
      if (S.brHp <= 0) {
        S.brOpen = 1;
        ev(['k', '💥 Mancınık surda gedik açtı! Gedikten hücum!']);
        for (const w of units) if (!w.dead && w.onWall && Math.abs((w.wz || SG.WZ) - SG.WZ) < 1 && !w.kuleT && Math.abs(w.x - S.brX) < 3.6) { w.onWall = 0; w.yOffset = 0; w.post = undefined; w.z = (SG.WZ + SG.WT + 0.8) * S.sw; w.plz = SG.WZ + SG.WT + 0.8; }
      }
    }
  }
  breachEvac(S, dt); // 1.36.10
  for (let i = 0; i < S.lb.length; i++) if (S.lb[i]) { const c = units.find(u => u.id === S.lb[i]); if (!c || c.dead || !c.climb) S.lb[i] = 0; }
  // İçeride savunan piyade kalmadıysa burçtaki okçular avluya iner (yoksa yakın dövüşle alınamazlar)
  S.dmT -= dt;
  if (S.dmT <= 0) {
    S.dmT = 1;
    const D = 1 - S.at;
    const ground = units.some(u => !u.dead && u.team === D && !u.onWall && u.player < 0 && !u.rout);
    const inside = units.some(u => !u.dead && u.team === S.at && u.z * S.sw > SG.WZ + SG.WT && !u.onWall);
    if (!ground && inside) for (const w of units) if (!w.dead && w.onWall && w.team === D && !(sgSep() && !S.igOpen && w.wz === SG.IZ)) { const iw = !((w.wz || SG.WZ) === SG.WZ || w.kuleT), g = iw ? sgIDrop(w.x, w.z * S.sw) : null, z = iw ? g[1] : SG.WZ + SG.WT + 2.9; if (g) w.x = g[0]; w.onWall = 0; w.kuleT = 0; w.post = undefined; w.yOffset = 0; w.wz = undefined; w.roof = 0; w.tl = null; w.z = z * S.sw; w.plz = z; } // 1.36.2: sur bilgisi de silinir
  }
}
// 1.36.10: mancınık sura vurmaya başlayınca gedik bölgesindeki askerler sur boyunca sağlam bölüme kaçar;
// gedik açıldıktan sonra boşluğun üstünde kalan olursa en yakın sağlam sur ucuna alınır (havada asker kalmaz)
function breachEvac(S, dt) {
  if (S.meth !== 'cat' || S.walk) return;
  const fire = S.brOpen || S.brHp < S.brMax; if (!fire) return;
  for (const u of units) {
    if (u.dead || !u.onWall || u.kuleT || u.climb || Math.abs((u.wz || SG.WZ) - SG.WZ) > 1) continue;
    const dx = u.x - S.brX, side = dx < 0 ? -1 : 1;
    if (S.brOpen) { if (Math.abs(dx) < 3.4) { u.x = S.brX + side * 3.5; u.vx = 0; } continue; }
    if (u.player >= 0 || Math.abs(dx) >= 4.8) continue;
    const safe = S.brX + side * 5.4; u.x += Math.sign(safe - u.x) * Math.min(3.4 * dt, Math.abs(safe - u.x));
    u.vx = u.vz = 0; u.atk = 0; u.drawing = 0; u.yaw = u.aim = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    if (u.post !== undefined) u.post = safe;
  }
}
// Sur ve iç surda ok tutulur; kapı/gedik açıksa geçer; kule gövdesi de oku durdurur
function siegeArrowBlock(a) {
  const S = siegeState, W = SG, lz = a.z * S.sw;
  const brk = S.brOpen && Math.abs(a.x - S.brX) < 3;
  if (!a.w && Math.abs(lz - W.WZ) < W.WT && a.y < W.WH) {
    const gap = (Math.abs(a.x) < 3.0 && S.gateBroken && a.y < 4.6) || brk;
    if (!gap) return true;
  }
  // Mazgal dişleri sur yolundakileri dışarıdan gelen oka karşı korur
  if (!brk && !a.w && a.y >= W.WH && a.y < W.WH + 1.0 && Math.abs(lz - (W.WZ - W.WT + 0.25)) < 0.3 && ((a.x + 60) % 2.4) < 1.2) return true;
  if (S.inner && a.y < 4.4 && sgIHit(a.x, lz, 1.0)) return true;
  if (S.meth === 'tow' && Math.abs(a.x - S.towX) < 2 && Math.abs(lz - S.towZ) < 2 && a.y < W.WH + 2.4) return true;
  if (lz > W.WZ) for (const o of W.obs || []) if (o[4] !== 'yd' && o[4] !== 'ks' && Math.abs(a.x - o[0]) < o[2] && Math.abs(lz - o[1]) < o[3] && a.y < (o[4] === 'keep' ? 13 : 4.2)) return true;
  if (!a.w) for (const t of W.tw) if (a.y < W.WH + 3.4 && (t[4] ? twIn(t[4], a.x, lz) : Math.abs(a.x - t[0]) < t[2] && Math.abs(lz - t[1]) < t[3])) return true;
  return false;
}
