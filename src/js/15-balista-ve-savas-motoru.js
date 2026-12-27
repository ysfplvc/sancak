// ---------- 1.36.9: SAVUNMA BALİSTASI VE KIZGIN YAĞ KAZANI (oyuncu + yapay zekâ) ----------
// Balistalar ön köşe burçlarının tepesinde (burç merdiveninden Eylem ile çıkılır); kazan kapı üstündeki sur yolunda,
// kapının önüne bakan mazgal boşluğunda. Konumlar yerel (sur) koordinatında: lz = z * sw; savunmada sahne aynalanır.
const BAL_V = 82, BAL_CD = 6.5, OIL_CD = 12, OIL_BURN = 3;
const OIL = { x: -0.6, lz: () => SG.WZ - 0.3, dz: () => SG.WZ - SG.WT - 2.4 }; // kazan yeri ve yağın düştüğü yer (kapı önü)
const STONE_X = [-17, 4, 17], STONE_CD = 2.5, STONE_AI_CD = 8; // 1.38.4: surdaki taş yığınları
// Ön köşe burçları: balista burcun içe bakan yarısında, nişancı balistanın arkasında durur
function balSpots() {
  const out = [];
  for (const [ti, T] of (SG.tt || []).entries()) if (T.fix) {
    const x = T.x - Math.sign(T.x) * (T.mk ? 0.7 : 1.4), lz = SG.WZ - 1.2;
    out.push({ ti, T, x, lz, y: T.ry, sx: x, slz: lz + 1.15 });
  }
  return out.sort((a, b) => a.x - b.x);
}
const balWorldYaw = ly => Math.atan2(Math.sin(ly), Math.cos(ly) * siegeState.sw);
const balLocalYaw = wy => Math.atan2(Math.sin(wy), Math.cos(wy) * siegeState.sw);
const balClampYaw = ly => Math.PI + clamp(angDiff(ly, Math.PI), -1.25, 1.25); // dışarıya ±72°
function fireBallista(i, shooter) {
  const S = siegeState, B = S.bal[i], P = balSpots()[i]; if (!B || !P) return;
  const pj = shooter.player >= 0 ? 0 : (Math.random() - 0.5) * 0.06; // yapay zekâ nişancısı kusursuz değil
  const ly = B.yaw + (shooter.player >= 0 ? 0 : (Math.random() - 0.5) * 0.12), wy = balWorldYaw(ly), cp = Math.cos(B.pitch);
  const x = P.x + Math.sin(wy) * 1.5, z = P.lz * S.sw + Math.cos(wy) * 1.5, y = H(P.x, P.lz * S.sw) + P.y + 1.3;
  arrows.push({ id: nextId++, team: shooter.team, ownerId: shooter.id, w: 1, bolt: 1, xb: 1, x, y, z, vx: Math.sin(wy) * BAL_V * cp, vy: Math.sin(B.pitch + pj) * BAL_V, vz: Math.cos(wy) * BAL_V * cp, dmg: 95, stuck: 0, life: 4 });
  B.cd = shooter.player >= 0 ? BAL_CD - 1 : BAL_CD + 3.5; // yapay zekâ nişancısı daha yavaş kurar (denge)
  ev(['bal', r2(x), r2(z), r2(y)]);
}
function pourOil(by) {
  const S = siegeState, O = S.oil;
  if (!O || O.cd > 0 || S.gateBroken) return false;
  O.cd = OIL_CD; O.pour = 1.2; O.burn = OIL_BURN; O.tick = 0.6; O.by = by ? by.id : 0;
  const dz = OIL.dz();
  ev(['oil', 0, r2(dz * S.sw)]);
  ev(['k', by && by.player >= 0 ? `🔥 ${names[by.player]} kapının üstünden kızgın yağ döktü!` : '🔥 Kapının üstünden kızgın yağ döküldü!']);
  for (const t of units) {
    if (t.dead || t.team !== S.at || t.onWall || t.climb || (t.yOffset || 0) > 1) continue;
    const lz = t.z * S.sw; if (Math.abs(t.x) > 3.8 || lz < dz - 3.2 || lz > SG.WZ - SG.WT + 0.3) continue;
    const d = Math.hypot(t.x, lz - dz);
    damage(t, by, lerp(70, 35, clamp(d / 4.5, 0, 1)), 0.75);
    if (!t.dead && t.player < 0 && !t.boss && Math.random() < 0.35) t.kdT = 1.1; // yanan asker yere düşer
  }
  return true;
}
// 1.38.4: surdan taş atma. Hedef: yığının iki yanında 5 m içinde, surun dışındaki en yakın saldıran
// 1.78.0: kuşatma kulesinin kapalı gövdesindekiler taştan korunur; kule, arkasındakilere de siper olur (taş gövdenin içinden geçemez)
const inTower = u => { const S = siegeState; return S.meth === 'tow' && Math.abs(u.x - S.towX) < 2.2 && Math.abs(u.z * S.sw - S.towZ) < 2.2; };
const towerCovers = (px, x, lz) => { const S = siegeState, sd = Math.sign(px - S.towX); return S.meth === 'tow' && Math.abs(px - S.towX) < 7 && lz < S.towZ + 2.2 && (x - S.towX) * sd < 2.2; };
function findStoneTarget(px) {
  const S = siegeState, dz = SG.WZ - SG.WT - 2.3;
  let best = null, bd = 1e9;
  for (const t of units) {
    if (t.dead || t.team !== S.at || t.onWall || t.brg || t.fled) continue;
    const lz = t.z * S.sw;
    if (lz >= SG.WZ - 0.2 || lz < SG.WZ - SG.WT - 9 || Math.abs(t.x - px) > 5 || inTower(t) || towerCovers(px, t.x, lz)) continue;
    const d = Math.hypot(t.x - px, lz - dz);
    if (d < bd) { bd = d; best = t; }
  }
  return best;
}
function throwStone(i, by) {
  const S = siegeState, st = S.stones && S.stones[i];
  if (!st || st.n <= 0 || st.cd > 0 || S.walk) return false;
  const tgt = findStoneTarget(STONE_X[i]);
  const tx = tgt ? tgt.x : STONE_X[i];
  const tz = tgt ? tgt.z : (SG.WZ - SG.WT - 2.3) * S.sw;
  st.n--; st.cd = STONE_CD;
  ev(['stone', r2(tx), r2(tz)]);
  for (const t of units) {
    if (t.dead || t.team !== S.at || t.onWall || t.brg || t.fled || inTower(t)) continue;
    if (Math.hypot(t.x - tx, t.z - tz) > 1.8) continue;
    damage(t, by, 60, 0.8);
    if (!t.dead && t.climb) {
      if (t.lad >= 0) S.lb[t.lad] = 0;
      t.climb = 0; t.cdir = undefined; t.yOffset = 0; t.lad = undefined;
    }
    if (!t.dead && t.player < 0 && !t.boss) t.kdT = 1.2;
  }
  return true;
}
// Soğuma ve yapay zekâ savunucunun 8 sn'de bir atışı (yağdan bağımsız çalışır)
function stepStones(dt, D) {
  const S = siegeState; if (!S.stones) return;
  for (let i = 0; i < STONE_X.length; i++) {
    const st = S.stones[i]; if (!st) continue;
    st.cd = Math.max(0, st.cd - dt);
    st.aiCd = Math.max(0, (st.aiCd ?? STONE_AI_CD * 0.5) - dt);
    if (S.walk || st.n <= 0 || st.cd > 0 || st.aiCd > 0) continue;
    const px = STONE_X[i];
    const w = units.find(u => !u.dead && u.team === D && u.player < 0 && u.onWall && !u.kuleT && Math.abs((u.wz || SG.WZ) - SG.WZ) < 1 && Math.abs(u.x - px) < 4);
    if (w && findStoneTarget(px)) { st.aiCd = STONE_AI_CD; throwStone(i, w); }
  }
}
// Nişancısı olmayan balistaya sur yolundaki en yakın savunan okçu (yoksa piyade) geçer
function crewBallista(i, team) {
  const P = balSpots()[i], S = siegeState; if (!P) return null;
  let best = null, bd = 1e9;
  for (const u of units) {
    if (u.dead || u.team !== team || u.player >= 0 || u.boss || u.bal || u.rout || u.mil || !u.onWall || u.kuleT || Math.abs((u.wz || SG.WZ) - SG.WZ) > 1) continue;
    const d = Math.abs(u.x - P.x) + (u.role === 'rng' ? 0 : 30);
    if (d < bd) { bd = d; best = u; }
  }
  if (!best) return null;
  Object.assign(best, { x: P.sx, z: P.slz * S.sw, plz: P.slz, wz: SG.WZ, yOffset: P.y, onWall: 1, kuleT: 1, bal: i + 1, post: undefined, vx: 0, vz: 0, rangedMode: 0 });
  best.yaw = best.aim = S.sw > 0 ? Math.PI : 0;
  return best;
}
function stepSiegeWeapons(dt) {
  const S = siegeState; if (!S.active || !S.bal) return;
  const D = 1 - S.at, spots = balSpots();
  for (let i = 0; i < S.bal.length; i++) {
    const B = S.bal[i], P = spots[i]; if (!P) continue;
    B.cd = Math.max(0, B.cd - dt);
    // kullanan oyuncu ya da nişancı yerinde mi
    if (B.user) { const u = units.find(o => o.id === B.user); if (!u || u.dead || u.onBal !== i + 1) { if (u) u.onBal = 0; B.user = 0; } }
    let c = B.crew ? units.find(o => o.id === B.crew) : null;
    if (c && (c.dead || c.bal !== i + 1 || c.rout || Math.hypot(c.x - P.sx, c.z * S.sw - P.slz) > 2.5 || Math.abs((c.yOffset || 0) - P.y) > 0.5)) { if (c.bal === i + 1) c.bal = 0; c = null; B.crew = 0; }
    if (!c && !S.walk && (B.recrew = (B.recrew ?? 0) - dt) <= 0) { B.recrew = 8; c = crewBallista(i, D); B.crew = c ? c.id : 0; }
    if (B.user || !c || S.walk) continue;
    c.x = P.sx; c.z = P.slz * S.sw; c.vx = c.vz = 0; c.yaw = c.aim = balWorldYaw(B.yaw);
    // hedef: önce koçbaşını/kuleyi iten, sonra en yakın saldıran (8–80 m, dışarıya ±72°)
    if ((B.think = (B.think || 0) - dt) <= 0) {
      B.think = 0.5; B.tgt = 0;
      let best = null, bs = 1e9; const vis = Math.min(80, bfVis() + 12);
      for (const t of units) {
        if (t.dead || t.team !== S.at || t.onWall || t.fled) continue;
        const dx = t.x - P.x, dlz = t.z * S.sw - P.lz, d = Math.hypot(dx, dlz);
        if (d < 8 || d > vis || Math.abs(angDiff(Math.atan2(dx, dlz), Math.PI)) > 1.25) continue;
        const sc = d - (t.ramOn || t.climb ? 25 : 0) - (t.mounted ? 6 : 0) - (t.player >= 0 ? 4 : 0);
        if (sc < bs) { bs = sc; best = t; }
      }
      if (best) B.tgt = best.id;
    }
    const t = B.tgt ? units.find(o => o.id === B.tgt && !o.dead) : null; if (!t) continue;
    const dx = t.x - P.x, dlz = t.z * S.sw - P.lz, want = Math.atan2(dx, dlz);
    B.yaw = turnTo(B.yaw, want, 1.3 * dt);
    const ty = H(t.x, t.z) + (t.yOffset || 0) + (t.mounted ? 1.8 : 1.15), my = H(P.x, P.lz * S.sw) + P.y + 1.3;
    B.pitch = lerp(B.pitch, computeBallisticPitch(dx, ty - my, dlz, BAL_V), Math.min(1, dt * 3));
    if (B.cd <= 0 && Math.abs(angDiff(B.yaw, want)) < 0.04) fireBallista(i, c);
  }
  stepStones(dt, D); // 1.38.4
  // Kızgın yağ: soğuma, yanan zemin, savunanın kendiliğinden dökmesi
  const O = S.oil; if (!O) return;
  O.cd = Math.max(0, O.cd - dt); O.pour = Math.max(0, O.pour - dt);
  if (O.burn > 0) {
    O.burn -= dt; O.tick -= dt;
    if (O.tick <= 0) {
      O.tick = 0.5; const dz = OIL.dz(), by = units.find(o => o.id === O.by);
      for (const t of units) if (!t.dead && t.team === S.at && !t.onWall && !t.climb && (t.yOffset || 0) < 1 && Math.abs(t.x) < 3.2 && Math.abs(t.z * S.sw - dz) < 2.6) damage(t, by, 6, 0.1);
    }
  }
  if (O.cd > 0 || S.gateBroken || S.walk) return;
  const dz = OIL.dz(); let n = 0;
  for (const t of units) if (!t.dead && t.team === S.at && !t.onWall && !t.climb && Math.abs(t.x) < 3.6 && Math.abs(t.z * S.sw - dz) < 3) n++;
  const ram = S.meth === 'ram' && S.ramZ > 12.5 && n > 0;
  if (n < 3 && !ram) return;
  // kazanın başında (yakınında) bir savunan asker olmalı; oyuncu savunuyorsa o da Eylem ile dökebilir
  const def = units.find(w => !w.dead && w.team === D && w.player < 0 && w.onWall && !w.kuleT && Math.abs((w.wz || SG.WZ) - SG.WZ) < 1 && Math.abs(w.x - OIL.x) < 9);
  if (def) pourOil(def);
}
// Balista cıriti koçbaşına ya da kuşatma kulesine saplanır: kıymıklar çevresindeki saldıranları yaralar
function boltVehicleHit(a) {
  const S = siegeState, lz = a.z * S.sw, gy = H(a.x, a.z);
  const ram = S.meth === 'ram' && Math.abs(a.x) < 1.4 && Math.abs(lz - (S.ramZ + 0.4)) < 3.3 && a.y < gy + 2.6;
  const tow = S.meth === 'tow' && Math.abs(a.x - S.towX) < 2.1 && Math.abs(lz - S.towZ) < 2.1 && a.y < gy + SG.WH + 2.4;
  if (!ram && !tow) return false;
  const by = units.find(u => u.id === a.ownerId);
  ev(['c', r2(a.x), r2(a.z), r2(a.y - gy)]); ev(['ram', r2(a.x), r2(a.z)]);
  let n = 0;
  for (const t of units) if (n < 3 && !t.dead && t.team !== a.team && !t.onWall && (t.yOffset || 0) < 1 && Math.hypot(t.x - a.x, t.z - a.z) < 2.2) { damage(t, by, 14, 0.5); n++; }
  return true;
}
// Oyuncu balistada: yerinde durur, nişangâhla döndürür, saldırı tuşuyla atar
function balOperate(u, inp, dt) {
  const S = siegeState, i = u.onBal - 1, B = S.bal && S.bal[i], P = balSpots()[i];
  if (!B || !P || B.user !== u.id) { u.onBal = 0; return false; }
  u.x = P.sx; u.z = P.slz * S.sw; u.vx = u.vz = 0; u.yOffset = P.y; u.block = 0; u.drawing = 0; u.drw = 0; u.rangedMode = 0; u.qAtk = 0;
  inp.wpnReq = inp.shReq = false;
  B.yaw = turnTo(B.yaw, balClampYaw(balLocalYaw(inp.ay ?? inp.aim)), 6 * dt);
  B.pitch = clamp(inp.ap ?? 0, -0.55, 0.45);
  u.aim = u.yaw = balWorldYaw(B.yaw);
  if (inp.atkReq) { inp.atkReq = 0; if (B.cd <= 0) fireBallista(i, u); else if (u.player === 0 && mode !== 'client') showToast(`⏳ Balista kuruluyor (${Math.ceil(B.cd)} sn)`); }
  return true;
}
// Balista gövdesi ve kazan katıdır: burç tepesinde ve sur yolunda içinden geçilmez
function sgWeaponPush(u) {
  const S = siegeState; if (!S.active || u.dead || u.climb) return;
  const lz0 = u.z * S.sw; let lz = lz0;
  if (u.onWall && !u.kuleT && Math.abs((u.wz || SG.WZ) - SG.WZ) < 1 && Math.abs((u.yOffset || 0) - SG.WH) < 0.3) {
    const z1 = OIL.lz() - 0.5, z2 = OIL.lz() + 0.5;
    if (Math.abs(u.x - OIL.x) < 0.6 && lz > z1 && lz < z2) lz = z2;
  }
  if (!u.onBal && !u.bal) for (const P of balSpots()) {
    if (Math.abs((u.yOffset || 0) - P.y) > 0.4) continue;
    const b = [P.x - 0.85, P.x + 0.85, P.lz - 1.7, P.lz + 0.75];
    if (u.x > b[0] && u.x < b[1] && lz > b[2] && lz < b[3]) {
      const d = [u.x - b[0], b[1] - u.x, lz - b[2], b[3] - lz], m = Math.min(...d);
      if (m === d[0]) u.x = b[0]; else if (m === d[1]) u.x = b[1]; else if (m === d[2]) lz = b[2]; else lz = b[3];
    }
  }
  if (lz !== lz0) { u.z = lz * S.sw; u.plz = lz; }
}
// --- görünüm ---
let balMeshes = [], oilMesh = null, oilFx = null, stoneMesh = null;
const stoneDummy = new THREE.Object3D(), stoneFx = [];
const STONE_OFF = [[-0.28, 0.2, 0.14], [0.26, 0.2, 0.14], [0, 0.2, -0.22], [-0.14, 0.52, -0.02], [0.16, 0.52, 0.02]];
function spawnStoneFx(wx, wz) {
  let sx = STONE_X[0];
  for (const x of STONE_X) if (Math.abs(x - wx) < Math.abs(sx - wx)) sx = x;
  if (stoneFx.length >= 6) stoneFx.shift();
  stoneFx.push({ sx, wx, wz, t: 0 });
}
// Yığınlar (3 x 5) ve düşen taşlar (6) tek InstancedMesh
function animStones(dt) {
  if (!stoneMesh) return;
  const S = siegeState, sts = S.stones || [];
  let idx = 0;
  const put = () => { stoneDummy.updateMatrix(); stoneMesh.setMatrixAt(idx++, stoneDummy.matrix); };
  for (let i = 0; i < STONE_X.length; i++) for (let k = 0; k < 5; k++) {
    const o = STONE_OFF[k];
    stoneDummy.position.set(STONE_X[i] + o[0], SG.WH + o[1], SG.WZ - 0.35 + o[2]);
    stoneDummy.rotation.set(k * 0.9, i * 1.3 + k, 0);
    stoneDummy.scale.setScalar(!S.walk && sts[i] && k < sts[i].n ? 1 : 0);
    put();
  }
  for (let i = stoneFx.length - 1; i >= 0; i--) {
    const f = stoneFx[i];
    f.t += dt;
    if (f.t >= 0.6) { burst('s', f.wx, 0.5, f.wz, 10); sfx('hv', f.wx, f.wz, 0.55); stoneFx.splice(i, 1); }
  }
  for (let i = 0; i < 6; i++) {
    const f = stoneFx[i];
    if (f) {
      const k = clamp(f.t / 0.6, 0, 1);
      stoneDummy.position.set(lerp(f.sx, f.wx, k), lerp(SG.WH + 0.6, 0.25, k * k), lerp(SG.WZ - 0.4, f.wz * S.sw, k));
      stoneDummy.rotation.set(f.t * 9, f.t * 6, 0);
      stoneDummy.scale.setScalar(1.15);
    } else stoneDummy.scale.setScalar(0);
    put();
  }
  stoneMesh.instanceMatrix.needsUpdate = true;
}
// 1.47.16: Blender balistası. Ballista_Yaw sağa sola döner, Ballista_Pitch eğilir, Ballista_Bolt (ok) ayrı. Modelde dolum kolu yok: kodla eklenir.
function buildBallistaModel() {
  const src = MODELS.Weapon_Defense_Ballista; if (!src) return null;
  const g = src.clone(true), yaw = g.getObjectByName('Ballista_Yaw'), pitch = g.getObjectByName('Ballista_Pitch'), bolt = g.getObjectByName('Ballista_Bolt');
  if (!yaw || !pitch || !bolt) return null;
  const crank = new THREE.Group(); crank.position.set(0, 0.08, -0.82); // kızağın arka ucunda dolum kolu
  crank.add(mesh(CYL(0.06, 0.06, 0.7, 6), mat.wood, 0, 0, 0)); crank.children[0].rotation.z = Math.PI / 2;
  crank.add(mesh(BOX(0.05, 0.34, 0.05), mat.wood, 0.36, 0, 0), mesh(BOX(0.05, 0.34, 0.05), mat.wood, -0.36, 0, 0));
  pitch.add(crank);
  g.userData = { yaw, head: pitch, bolt, crank, model: 1 };
  return g;
}
function buildBallistaMesh() {
  const mg = buildBallistaModel(); if (mg) return mg;
  const g = new THREE.Group(), B = GB();
  B.add('beam', BOX(1.3, 0.16, 1.3), 0, 0.08, 0);                     // ahşap kaide
  B.add('beam', CYL(0.14, 0.2, 1.1, 8), 0, 0.62, 0);                   // dönen direk
  for (const s of [-1, 1]) { B.add('wood', BOX(0.1, 0.9, 0.1), s * 0.42, 0.45, 0, 0, 0, s * 0.42); B.add('wood', BOX(0.1, 0.9, 0.1), 0, 0.45, s * 0.42, -s * 0.42, 0, 0); } // payandalar
  g.add(B.build('balBase'));
  const head = new THREE.Group(); head.position.y = 1.22; head.rotation.order = 'YXZ';
  const Hd = GB();
  Hd.add('wood', BOX(0.26, 0.2, 2.3), 0, 0, 0.12);                     // kızak
  Hd.add('metal', BOX(0.12, 0.06, 2.1), 0, 0.12, 0.14);                // ok oluğu
  Hd.add('steelDark', BOX(2.3, 0.1, 0.14), 0, 0.05, 0.9);              // çelik yay kolu
  for (const s of [-1, 1]) { Hd.add('beam', CYL(0.15, 0.15, 0.36, 8), s * 0.62, 0.05, 0.86); Hd.add('leather', BOX(0.06, 0.04, 0.95), s * 0.62, 0.1, 0.44, 0, s * 0.95, 0); } // burgu tamburları ve gerili kiriş
  Hd.add('wood', BOX(0.7, 0.14, 0.14), 0, -0.02, -0.95);               // arka tutamak
  g.add(head);
  head.add(Hd.build('balHead'));
  const crank = new THREE.Group(); crank.position.set(0, -0.04, -0.72);
  crank.add(mesh(CYL(0.07, 0.07, 0.62, 6), mat.wood, 0, 0, 0)); crank.children[0].rotation.z = Math.PI / 2;
  crank.add(mesh(BOX(0.05, 0.36, 0.05), mat.wood, 0.33, 0, 0), mesh(BOX(0.05, 0.36, 0.05), mat.wood, -0.33, 0, 0));
  head.add(crank);
  const bolt = new THREE.Group();
  bolt.add(mesh(CYL(0.045, 0.045, 1.9, 6), mat.wood, 0, 0.19, 0.4), mesh(CONE(0.09, 0.32, 4), mat.metal, 0, 0.19, 1.5), mesh(BOX(0.22, 0.02, 0.26), mat.feather, 0, 0.19, -0.4));
  bolt.children[0].rotation.x = bolt.children[1].rotation.x = Math.PI / 2;
  head.add(bolt);
  g.userData = { head, bolt, crank };
  return g;
}
// 1.47.16: Blender yağ kazanı. OilCauldron_Pot_Pivot eğilir, OilCauldron_Liquid kızgın yağ. Döküm ağzı modelin +z'sinde: model çevrilir, ağız surun dışına (-z) bakar.
function buildOilModel() {
  const src = MODELS.Weapon_Oil_Cauldron; if (!src) return null;
  const g = new THREE.Group(), m = src.clone(true), pot = m.getObjectByName('OilCauldron_Pot_Pivot'), glow = m.getObjectByName('OilCauldron_Liquid');
  if (!pot || !glow) return null;
  m.rotation.y = Math.PI; g.add(m);
  const fire = new THREE.Mesh(CONE(0.17, 0.34, 6), new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0.8 })); fire.position.y = 0.42; g.add(fire);
  g.userData = { pot, glow, fire, tilt: 1 }; // tilt: modelde eğilme yönü eski çizimin tersi (model çevrik)
  return g;
}
function buildOilMesh() {
  const mg = buildOilModel(); if (mg) return mg;
  const g = new THREE.Group(), B = GB();
  for (const s of [-1, 1]) B.add('beam', BOX(0.1, 1.25, 0.1), s * 0.55, 0.62, 0);  // askı dikmeleri
  B.add('metal', CYL(0.045, 0.045, 1.25, 6), 0, 1.15, 0, 0, 0, Math.PI / 2);         // mil
  B.add('stoneTD', CYL(0.42, 0.46, 0.22, 8), 0, 0.11, 0);                              // ocak taşları
  B.add('dark', BOX(0.5, 0.07, 0.09), 0, 0.25, 0.08, 0, 0.6, 0); B.add('dark', BOX(0.5, 0.07, 0.09), 0, 0.25, -0.08, 0, -0.6, 0); // odunlar
  B.add('metal', BOX(0.22, 0.06, 1.3), 0, 1.0, -0.75, 0.32, 0, 0);                     // dökme oluğu (mazgaldan dışarı)
  g.add(B.build('oilFrame'));
  const pot = new THREE.Group(); pot.position.y = 1.15;
  const P = GB();
  P.add('steelDark', CYL(0.38, 0.3, 0.55, 12), 0, -0.3, 0);
  P.add('steelDark', BOX(0.12, 0.1, 0.2), 0, -0.05, -0.4);                             // ağız
  pot.add(P.build('oilPot'));
  const glow = new THREE.Mesh(CYL(0.34, 0.34, 0.03, 10), new THREE.MeshBasicMaterial({ color: 0xff7a1e })); glow.position.y = -0.03; pot.add(glow);
  g.add(pot);
  const fire = new THREE.Mesh(CONE(0.22, 0.42, 6), new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0.85 })); fire.position.y = 0.42; g.add(fire);
  g.userData = { pot, glow, fire };
  return g;
}
function buildOilFx() {
  const g = new THREE.Group(), fm = new THREE.MeshBasicMaterial({ color: 0xff6a1a, transparent: true, opacity: 0.9, depthWrite: false });
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.3, 1, 8, 1, true).translate(0, -0.5, 0), new THREE.MeshBasicMaterial({ color: 0x3a2410, transparent: true, opacity: 0.85 }));
  const flames = [];
  for (let k = 0; k < 9; k++) { const f = new THREE.Mesh(CONE(0.35, 1.1, 6), fm); f.userData.o = [(k % 3 - 1) * 1.3 + (Math.random() - 0.5) * 0.6, Math.floor(k / 3) - 1 + (Math.random() - 0.5) * 0.5, Math.random() * 6]; g.add(f); flames.push(f); }
  const pool = new THREE.Mesh(new THREE.CircleGeometry(2.6, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x1a120a, transparent: true, opacity: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -12 }));
  const sm = new THREE.MeshBasicMaterial({ color: 0x4a4540, transparent: true, opacity: 0.4, depthWrite: false }), puffs = [];
  for (let k = 0; k < 10; k++) { const q = new THREE.Mesh(SPH(1), sm); q.userData.o = [(Math.random() - 0.5) * 3.5, (Math.random() - 0.5) * 2.5, k * 0.25]; g.add(q); puffs.push(q); } // kalkan duman: surun üstünden de görünür
  g.add(stream, pool);
  return { g, stream, flames, pool, puffs };
}
function animSiegeWeapons(dt) {
  const S = siegeState;
  if (!balMeshes.length) {
    for (let i = 0; i < 2; i++) { const m = buildBallistaMesh(); siegeDecorGroup.add(m); balMeshes.push(m); }
    oilMesh = buildOilMesh(); siegeDecorGroup.add(oilMesh);
    oilFx = buildOilFx(); siegeDecorGroup.add(oilFx.g);
    stoneMesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.31, 0), new THREE.MeshStandardMaterial({ color: 0x5b4a3a, roughness: 0.9, flatShading: true }), 21); // surdan ayrılsın diye koyu
    stoneMesh.frustumCulled = false; siegeDecorGroup.add(stoneMesh);
  }
  const spots = balSpots();
  balMeshes.forEach((m, i) => {
    const P = spots[i], B = S.bal && S.bal[i]; m.visible = !!P; if (!P) return;
    m.position.set(P.x, P.y, P.lz);
    const d = m.userData, yaw = B ? B.yaw : Math.PI, pitch = B ? B.pitch : 0, cd = B ? B.cd : 0;
    if (d.model) { d.yaw.rotation.y = yaw; d.head.rotation.x = -pitch; } else { d.head.rotation.y = yaw; d.head.rotation.x = -pitch; }
    d.bolt.visible = cd < 0.6;
    if (cd > 0.6) d.crank.rotation.x += dt * 5;
  });
  animStones(dt); // 1.38.4
  const O = S.oil || { cd: 0, pour: 0, burn: 0 };
  oilMesh.position.set(OIL.x, SG.WH, OIL.lz());
  const od = oilMesh.userData, k = O.pour > 0 ? Math.sin((1 - O.pour / 1.2) * Math.PI) : 0;
  od.pot.rotation.x = (od.tilt ? 1.4 : -1.4) * k; od.glow.visible = O.cd < 1;
  od.fire.scale.set(1, 0.8 + Math.sin(performance.now() * 0.02) * 0.25, 1);
  const dz = OIL.dz(), gy = 0.05;
  oilFx.g.visible = O.pour > 0 || O.burn > 0;
  if (oilFx.g.visible) {
    const sy = SG.WH + 0.6, on = O.pour > 0.15 && O.pour < 1.0;
    oilFx.stream.visible = on; oilFx.stream.position.set(0, sy, dz + 0.4); oilFx.stream.scale.set(1, sy - gy, 1);
    oilFx.pool.position.set(0, gy + 0.02, dz);
    const fk = clamp(O.burn / 0.6, 0, 1) * clamp((OIL_BURN - O.burn) / 0.25, 0, 1), t = performance.now() * 0.001;
    for (const f of oilFx.flames) { const [ox, oz, ph] = f.userData.o, s = fk * (0.7 + 0.35 * Math.sin(t * 9 + ph)); f.visible = s > 0.05; f.position.set(ox, gy + 0.5 * s, dz + oz); f.scale.set(s, s * (1.1 + 0.3 * Math.sin(t * 13 + ph)), s); }
    for (const q of oilFx.puffs) { const [ox, oz, ph] = q.userData.o, a = ((t + ph) % 2.5) / 2.5, on = O.burn > 0.3 || a * 2.5 < O.burn; q.visible = on && fk > 0.05; q.position.set(ox * (1 + a * 0.6), gy + 0.8 + a * 11, dz + oz - a * 1.5); q.scale.setScalar(0.5 + a * 1.8); }
    if (O.burn > 0 && Math.random() < dt * 14) burst(Math.random() < 0.5 ? 'f' : 's', (Math.random() - 0.5) * 4, gy + 0.6, (dz + (Math.random() - 0.5) * 3) * S.sw, 1);
  }
}
// 1.78.0: kulede yan yana iki merdiven (lad: -1 sol, -2 sağ). Önce yakındaki, doluysa öbürü; ikisinin de ağzı doluysa 0
const TOW_LX = 0.82, LAD_GAP = 2.05, towLadX = l => siegeState.towX + (l === -2 ? TOW_LX : -TOW_LX);
function towLad(u, d) {
  const top = SG.WH + 0.15, near = u.x > siegeState.towX ? -2 : -1;
  for (const l of [near, near === -1 ? -2 : -1]) {
    const L = units.filter(o => o !== u && !o.dead && o.climb && o.lad === l);
    if (L.length < 2 && !L.some(o => (d > 0 ? o.climb : 1 - o.climb) * top < LAD_GAP)) return l;
  }
  return 0;
}
// merdivende aynı yöne giden öndekine yaklaşınca beklenir (iç içe girilmez)
const ladHold = (u, top) => units.some(o => { if (o === u || o.dead || !o.climb || o.lad !== u.lad || (o.cdir || 1) !== (u.cdir || 1)) return false; const g = (o.climb - u.climb) * (u.cdir || 1) * top; return g > 0 && g < LAD_GAP; });
const TOW_BUSY = '🪜 İki merdiven de dolu; öndeki biraz ilerlesin.';
function tryClimb(u) {
  const S = siegeState;
  if (S.meth === 'lad') {
    for (let i = 0; i < LADX.length; i++) if (Math.abs(u.x - LADX[i]) < 1.0 && !S.lb[i]) { S.lb[i] = u.id; u.climb = 0.001; u.cdir = 1; u.lad = i; return true; }
  } else if (S.meth === 'tow' && S.towOn && Math.abs(u.x - S.towX) < 1.7) {
    const l = towLad(u, 1); if (l) { u.climb = 0.001; u.cdir = 1; u.lad = l; return true; }
  }
  return false;
}
// 1.36.4: kuşatma merdiveni ve kule merdiveni — basamak basamak, merdivenin önünde (içine girmeden), merdivene dönük.
// Oyuncu çubuğu ileri itince çıkar, geri çekince iner; asker hep çıkar. Merdivenin ucunda sura, kulede köprü katına geçilir.
function stepClimb(u, dt) {
  const S = siegeState, W = SG, lad = u.lad >= 0, pl = u.player >= 0;
  if (pl) { const I = inputs[u.player]; if (I) { I.actReq = false; I.atkReq = 0; } const f = sgJoyY(u); if (f > 0.35) u.cdir = 1; else if (f < -0.35) u.cdir = -1; }
  else if (u.rout) u.cdir = -1; // 1.36.4: bozulan asker tırmanmayı bırakır, geri iner
  const top = lad ? W.WH : W.WH + 0.15, y0 = top * clamp(u.climb, 0, 1);
  if (lad || !ladHold(u, top)) u.climb += (u.cdir || 1) * (lad ? 1.45 : 1.6) * sgRungPulse(y0) * dt / top;
  u.vx = 0; u.vz = 0; u.atk = 0; u.block = 0;
  u.yaw = S.sw > 0 ? 0 : Math.PI; // 1.78.0: kulede de yüzü sura dönük tırmanır
  const k = clamp(u.climb, 0, 1);
  if (lad) { const y = W.WH * k; u.x = LADX[u.lad]; u.yOffset = y; u.z = (W.WZ - W.WT - 2.3 + 0.266 * y) * S.sw; }
  else { u.x = towLadX(u.lad); u.yOffset = top * k; u.z = (S.towZ - 1.12) * S.sw; }
  u.plz = u.z * S.sw;
  if (u.climb >= 1) {
    u.climb = 0; u.cdir = undefined;
    if (lad) { u.onWall = 1; u.wz = W.WZ; u.yOffset = W.WH; u.z = (W.WZ - 0.4) * S.sw; u.plz = W.WZ - 0.4; S.lb[u.lad] = 0; }
    else { u.brg = 1; u.yOffset = top; u.z = (S.towZ - 0.15) * S.sw; u.plz = S.towZ - 0.15; } // kulenin köprü katı: oradan köprüye yürünür
    u.lad = undefined; u.pwx = undefined;
  } else if (u.climb <= 0) {
    u.climb = 0; u.cdir = undefined; u.yOffset = 0;
    const z = lad ? W.WZ - W.WT - 2.7 : S.towZ - 2.6; u.z = z * S.sw; u.plz = z;
    if (lad) S.lb[u.lad] = 0;
    u.lad = undefined;
  }
}
// 1.36.4: Eylem düğmesinin bağlamı (sunucu ve istemci aynı hesaplar): burç merdiveni, burç tepesinden iniş, kuşatma merdiveni, kule, koçbaşı
function siegeActCtx(u) {
  const S = siegeState, W = SG;
  if (!S.active || !u || u.dead || u.mounted || u.climb || u.clb || u.tl || !W.tt) return null;
  const lz = u.z * S.sw, y = u.yOffset || 0, att = u.team === S.at;
  if (S.walk && innIn(u)) return innCtx(u); // 1.50.0: han içi
  const wv = walkVenueAt(u); if (wv) return { k: 'ven', id: wv.id, lab: wv.id === 'tavern' ? `${wv.ic} Hana gir` : wv.id === 'salon' ? `${wv.ic} Salona gir` : VENUE_PPL[wv.id] ? `💬 ${VENUE_PPL[wv.id].n} ile konuş` : `${wv.ic} ${wv.n}` }; // 1.52.0 // 1.36.10: gezinti mekânı
  // 1.36.9: savunan balistaya geçer / bırakır; kapı üstündeki kazandan yağ döker
  if (u.onBal) return { k: 'bl', lab: 'Balistayı bırak' };
  if (!att && !S.walk) {
    for (const [i, P] of balSpots().entries()) if (Math.abs(y - P.y) < 0.35 && Math.hypot(u.x - P.sx, lz - P.slz) < 1.7) return { k: 'bu', i, lab: 'Balistayı kullan' };
    if (!S.gateBroken && Math.abs(y - W.WH) < 0.3 && Math.abs(u.x - OIL.x) < 2.4 && Math.abs(lz - OIL.lz()) < 1.6) return { k: 'oil', lab: S.oil && S.oil.cd > 0 ? `Yağ kaynıyor (${Math.ceil(S.oil.cd)})` : 'Kızgın yağı dök' };
    if (S.stones && Math.abs(y - W.WH) < 0.3 && Math.abs(lz - W.WZ) < 1.8) for (let i = 0; i < STONE_X.length; i++) {
      const st = S.stones[i];
      if (st && st.n > 0 && Math.abs(u.x - STONE_X[i]) < 2.2) return { k: 'st', i, lab: st.cd > 0 ? `Taş at (kalan ${st.n} · ${Math.ceil(st.cd)})` : `Taş at (kalan ${st.n})` };
    }
  }
  for (let i = 0; i < W.tt.length; i++) {
    const T = W.tt[i];
    if (Math.abs(y - W.WH) < 0.3 && twIn(T, u.x, lz, -0.8) && Math.hypot(u.x - T.lb[0], lz - T.lb[1]) < 1.3) return { k: 'tu', i, lab: 'Merdiveni kullan' };
    if (Math.abs(y - T.ry) < 0.3 && twIn(T, u.x, lz) && Math.hypot(u.x - T.le[0], lz - T.le[1]) < 1.5) return { k: 'td', i, lab: 'İn' };
  }
  if (S.meth === 'lad' && att) for (let i = 0; i < LADX.length; i++) {
    if (Math.abs(u.x - LADX[i]) > 1.3) continue;
    if (y < 0.5 && lz > W.WZ - W.WT - 3.6 && lz < W.WZ - W.WT + 0.1) return { k: 'lu', i, lab: 'Merdiveni kullan' };
    if (Math.abs(y - W.WH) < 0.3 && Math.abs(lz - W.WZ) < 1.2) return { k: 'ld', i, lab: 'Merdivenden in' };
  }
  if (S.meth === 'tow' && att) {
    if (S.towOn && y < 0.5 && Math.abs(u.x - S.towX) < 1.9 && lz > S.towZ - 3.6 && lz < S.towZ - 1.4) return { k: 'wu', lab: 'Kuleye tırman' };
    if (S.towOn && Math.abs(y - W.WH - 0.15) < 0.3 && Math.abs(u.x - S.towX) < 1.6 && Math.abs(lz - (S.towZ - 0.15)) < 0.95) return { k: 'wd', lab: 'İn' };
    if (!S.towOn && y < 0.5 && Math.abs(u.x - S.towX) < 3.2 && lz > S.towZ - 4.2 && lz < S.towZ + 0.5) return { k: 'ro', lab: u.ramOn ? 'Bırak' : 'Kuleyi it' };
  }
  if (S.meth === 'ram' && att && !S.gateBroken && y < 0.5 && Math.abs(u.x) < 3.4 && Math.abs(lz - S.ramZ) < 3.8) return { k: 'ro', lab: u.ramOn ? 'Bırak' : 'Koçbaşını it' };
  return null;
}
function siegeAct(u) {
  const S = siegeState, W = SG, c = siegeActCtx(u);
  if (!c) return;
  u.atk = 0; u.block = 0; u.drawing = 0; u.drw = 0;
  if (c.k === 'tu') { u.tl = { i: c.i, d: 1 }; u.yOffset = W.WH; u.vx = 0; u.vz = 0; }
  else if (c.k === 'td') { u.tl = { i: c.i, d: -1 }; u.yOffset = W.tt[c.i].ry; u.vx = 0; u.vz = 0; }
  else if (c.k === 'lu' || c.k === 'ld') {
    if (S.lb[c.i] && S.lb[c.i] !== u.id) { if (u.player === 0 && mode !== 'client') showToast('🪜 Merdivende biri var, biraz bekle'); return; }
    S.lb[c.i] = u.id; u.lad = c.i;
    if (c.k === 'lu') { u.climb = 0.001; u.cdir = 1; } else { u.onWall = 0; u.wz = undefined; u.pwx = undefined; u.climb = 0.999; u.cdir = -1; }
  }
  else if (c.k === 'wu' || c.k === 'wd') { // 1.78.0: boş merdiven
    const d = c.k === 'wu' ? 1 : -1, l = towLad(u, d);
    if (!l) { if (u.player === 0 && mode !== 'client') showToast(TOW_BUSY); return; }
    if (d > 0) u.ramOn = 0; else u.brg = 0;
    u.lad = l; u.climb = d > 0 ? 0.001 : 0.999; u.cdir = d;
  }
  else if (c.k === 'ro') u.ramOn = u.ramOn ? 0 : (u.x < (S.meth === 'ram' ? 0 : S.towX) ? 1 : 2);
  else if (c.k === 'bu') { // 1.36.9
    const B = S.bal[c.i]; if (!B) return;
    if (B.user && B.user !== u.id) { if (u.player === 0 && mode !== 'client') showToast('🎯 Balistayı başkası kullanıyor'); return; }
    B.user = u.id; u.onBal = c.i + 1; u.rangedMode = 0;
    if (u.player === 0 && mode !== 'client') showToast('🎯 Balista: nişangâhla döndür, saldırı tuşuyla at · Eylem ile bırak');
  }
  else if (c.k === 'bl') { const B = S.bal && S.bal[u.onBal - 1]; if (B && B.user === u.id) B.user = 0; u.onBal = 0; }
  else if (c.k === 'oil') { if (!pourOil(u) && u.player === 0 && mode !== 'client') showToast('⏳ Yağ henüz kaynamadı'); }
  else if (c.k === 'st') { if (!throwStone(c.i, u) && u.player === 0 && mode !== 'client') showToast('⏳ Taş henüz hazır değil'); }
}
const stairAt = x => { for (let i = 0; i < SG.stx.length; i++) { const q = sgSt(i), d = (x - q.xt) * q.dir; if (d > -1.3 && d < 0.6) return i; } return -1; }; // 1.36.5: merdivenin tepe ucu ve sahanlığı
// 1.36.5: sura paralel taş merdivende yol: dibine gel, boyunca çık; ya da sur yolundan tepe ucuna gelip in
function stairNav(u, i, up, dt) {
  const q = sgSt(i), lz = u.z * siegeState.sw;
  if (u.stair) {
    const k = (u.x - q.xb) * q.dir / q.L;
    if (up) { if (k < 0.9) siegeMove(u, q.xt, q.zc, dt, 3.4); else siegeMove(u, q.xt - q.dir * 0.2, q.z0 - 0.8, dt, 3.4); }
    else siegeMove(u, q.xb - q.dir * 1.8, q.zc, dt, 3.4);
    return;
  }
  if (u.onWall) { if (Math.abs(u.x - (q.xt - q.dir * 0.5)) > 0.6) siegeMove(u, q.xt - q.dir * 0.5, SG.WZ, dt, 3.4); else siegeMove(u, q.xt - q.dir * 0.5, q.z0 + 0.6, dt, 3.4); return; }
  const bx = q.xb - q.dir * 1.0, fi = u.formIdx || 0, al = (u.x - q.xb) * q.dir, band = lz > q.z0 + 0.3 && lz < q.z1 - 0.3;
  if (al < -0.2) { if (Math.hypot(u.x - bx, lz - q.zc) > 0.9) siegeMove(u, bx, q.zc + (fi % 3 - 1) * 0.3, dt); else siegeMove(u, q.xb + q.dir * 2.0, q.zc, dt); }
  else if (al < 0.6 && band) siegeMove(u, q.xb + q.dir * 2.0, q.zc, dt); // dipte: boyunca çık
  // 1.36.6: gövdenin yanında ya da tepe ucunun ötesinde (sahanlık ile kapı arası): önce avlu tarafına çık, merdivenin önünden dibine dolaş
  else if (lz < q.z1 + 0.6) siegeMove(u, u.x, q.z1 + 1.2, dt);
  else siegeMove(u, bx - q.dir * 0.3, q.z1 + 1.0, dt);
}
function nearestStair(x, onWall) {
  let bi = -1, bd = 1e9;
  for (let i = 0; i < SG.stx.length; i++) {
    const sx = SG.stx[i];
    if (onWall && siegeState.brOpen && (x - siegeState.brX) * (sx - siegeState.brX) < 0) continue; // gedik sur yolunu böler
    const d = Math.abs(x - sx); if (d < bd) { bd = d; bi = i; }
  }
  return bi;
}
// 1.36.2: sur yolu ağında yol bulma. Düğümler: burç kapıları (sur koridorları üstünde), oda ortası, merdiven dibi, merdiven ağzı (tepede), tepe ortası.
// Bölge anahtarları: 'F' ön, 'S-'/'S+' yan, 'B' arka sur koridoru; 'c<i>' burç odası, 'r<i>' burç tepesi.
function wallZone(x, lz, y) {
  const W = SG, T0 = W.tt || [];
  for (let i = 0; i < T0.length; i++) { const T = T0[i]; if (twIn(T, x, lz)) return (y > W.WH + 1.5 ? 'r' : 'c') + i; }
  if (Math.abs(lz - W.WZ) < 1.4) return 'F';
  for (const s of W.segs) { // 1.64.0: her sur kenarı ayrı bölge ('g' + kenar)
    if (!s.i) continue; const rx = x - s.a[0], rz = lz - s.a[1], t = rx * s.d[0] + rz * s.d[1];
    if (t > -1.4 && t < s.L + 1.4 && Math.abs(rx * s.n[0] + rz * s.n[1]) < 1.4) return 'g' + s.i;
  }
  return null;
}
const corAlong = (k, x, z) => { if (k === 'F') return x; const s = SG.segs[+k.slice(1)]; return s ? (x - s.a[0]) * s.d[0] + (z - s.a[1]) * s.d[1] : 0; };
function wallGraph() {
  const W = SG, S = siegeState, key = W.wver + ':' + (S.brOpen ? S.brX : 'n');
  if (W.wrt && W.wrt.key === key) return W.wrt;
  const N = [], E = [], add = (x, z, zone) => { N.push({ x, z, zone }); E.push([]); return N.length - 1; }, link = (a, b, w) => { w ??= Math.hypot(N[a].x - N[b].x, N[a].z - N[b].z); E[a].push([b, w]); E[b].push([a, w]); };
  (W.tt || []).forEach((T, i) => {
    const C = add(T.x, T.z, 'c' + i), L = add(T.lb[0], T.lb[1], 'c' + i), R = add(T.le[0], T.le[1], 'r' + i), RC = add(T.x, T.z, 'r' + i);
    N[L].lad = [i, 1]; N[R].lad = [i, -1]; // merdivenin dibi ve tepedeki iniş yeri
    link(C, L); link(L, R, T.ry - W.WH + 1); link(R, RC);
    for (const { n, p, si } of T.dl) {
      const x = p[0] + n[0] * 0.6, z = p[1] + n[1] * 0.6, zn = si ? 'g' + si : 'F';
      link(add(x, z, zn), C);
    }
  });
  for (const [x, z, a, b] of W.vj || []) link(add(x, z, a ? 'g' + a : 'F'), add(x, z, b ? 'g' + b : 'F'), 0.01); // 1.64.0: kulesiz köşede iki kenar birleşir
  for (const k of [...new Set(N.map(n => n.zone).filter(z => z[0] !== 'c' && z[0] !== 'r'))]) { // koridor üstündeki düğümleri sırayla bağla (gedik açıksa ön sur bölünür)
    const ids = N.map((n, i) => i).filter(i => N[i].zone === k).sort((a, b) => corAlong(k, N[a].x, N[a].z) - corAlong(k, N[b].x, N[b].z));
    for (let j = 1; j < ids.length; j++) { const a = N[ids[j - 1]], b = N[ids[j]]; if (k === 'F' && S.brOpen && (a.x - S.brX) * (b.x - S.brX) < 0) continue; link(ids[j - 1], ids[j]); }
  }
  return (W.wrt = { key, N, E });
}
// Sur ağında (x,z) yerelden hedefe giden yolun ilk durağı. null: aynı bölgede (doğrudan yürü); undefined: yol yok.
function wallRoute(x, lz, y, tx, tlz, ty) {
  const zs = wallZone(x, lz, y), zt = wallZone(tx, tlz, ty);
  if (!zs || !zt) return undefined;
  if (zs === zt) return null;
  const G = wallGraph(), S = siegeState, n = G.N.length, dist = new Array(n + 2).fill(1e9), prev = new Array(n + 2).fill(-1), done = new Array(n + 2).fill(false);
  const cor = k => k[0] !== 'c' && k[0] !== 'r';
  const reach = (zone, px, pz) => G.N.map((m, i) => [i, m]).filter(([, m]) => m.zone === zone && !(zone === 'F' && S.brOpen && (m.x - S.brX) * (px - S.brX) < 0)).map(([i, m]) => [i, cor(zone) ? Math.abs(corAlong(zone, m.x, m.z) - corAlong(zone, px, pz)) : Math.hypot(m.x - px, m.z - pz)]);
  const st = reach(zs, x, lz), en = reach(zt, tx, tlz);
  if (!st.length || !en.length) return undefined;
  for (const [i, w] of st) { dist[i] = w; prev[i] = n; }
  const goal = n + 1, endW = new Map(en);
  for (;;) {
    let b = -1, bd = 1e9; for (let i = 0; i < n; i++) if (!done[i] && dist[i] < bd) { bd = dist[i]; b = i; }
    if (b < 0) break; done[b] = true;
    if (endW.has(b) && bd + endW.get(b) < dist[goal]) { dist[goal] = bd + endW.get(b); prev[goal] = b; }
    for (const [j, w] of G.E[b]) if (bd + w < dist[j]) { dist[j] = bd + w; prev[j] = b; }
  }
  if (prev[goal] < 0) return undefined;
  const path = []; for (let c = prev[goal]; c !== n && c >= 0; c = prev[c]) path.unshift(c);
  // Düz yürüyerek (sur ağı dikdörtgenlerinden çıkmadan) varılabilen en uzak durağa git; merdiven durağında dur (oraya basınca tırmanış başlar)
  const W = SG, roof = zs[0] === 'r';
  const inNet = (px, pz) => W.wnet.some(r => wnIn(r, px, pz));
  const see = m => { if ((m.zone[0] === 'r') !== roof) return false; if (roof) return m.zone === zs; const L = Math.hypot(m.x - x, m.z - lz), n = Math.ceil(L / 0.3); for (let k = 1; k < n; k++) if (!inNet(x + (m.x - x) * k / n, lz + (m.z - lz) * k / n)) return false; return true; };
  let best = null, lad = null;
  for (let k = 0; k < path.length; k++) {
    const m = G.N[path[k]], nx = G.N[path[k + 1]], isL = nx && m.lad && nx.lad && m.lad[0] === nx.lad[0];
    if (!see(m)) break;
    best = m; if (isL) { lad = { i: m.lad[0], d: m.lad[1] }; break; }
  }
  const m = best || G.N[path[0]];
  return { x: m.x, z: m.z, lad: best ? lad : null };
}
// 1.30: sur yolu ile avlu arasında yol bulma — hedef başka kattaysa en yakın taş merdivene gider
function siegeLevelAI(u, t, dt) {
  const S = siegeState, W = SG, lz = u.z * S.sw;
  if (u.istair) { iStairNav(u, u.istair - 1, !!(t && t.onWall && t.wz === W.IZ), dt); return true; } // iç sur merdiveninde
  if (u.wz && u.wz !== W.WZ || u.kuleT) return false;
  const same = t && Math.abs((t.yOffset || 0) - (u.yOffset || 0)) < 2.2;
  if (u.stair) {
    if (t && same && Math.hypot(t.x - u.x, t.z - u.z) < 2.2) return false;
    const up = t ? (t.onWall || (t.stair && (t.yOffset || 0) > (u.yOffset || 0))) : false;
    stairNav(u, u.stair - 1, up, dt);
    return true;
  }
  if (u.onWall) {
    if (u.tl) return true; // burç merdiveninde (konumu wallNet yürütür)
    const uy = u.yOffset || 0;
    // 1.36.2: hedef de sur ağındaysa (yan/arka sur, burç odası, burç tepesi) burç kapıları ve merdivenlerden geçerek ona gider
    if (t && t.onWall && (Math.abs((t.wz || W.WZ) - W.WZ) < 1 || t.kuleT) && !t.tl && (u.post === undefined || Math.hypot(t.x - u.x, t.z - u.z) < 7)) {
      const g = wallRoute(u.x, lz, uy, t.x, t.z * S.sw, t.yOffset || 0);
      if (g) { if (!grBash(u, g, dt)) wallStep(u, g, dt); return true; }
      if (g === null) return false; // aynı bölgede: doğrudan dövüş
    }
    if (t && same && Math.hypot(t.x - u.x, t.z - u.z) < (u.post !== undefined ? 7 : 40) && wallZone(u.x, lz, uy) === wallZone(t.x, t.z * S.sw, t.yOffset || 0)) return false; // surda dövüş
    if (u.post !== undefined) {
      if (Math.abs(u.x - u.post) > 0.6) siegeMove(u, u.post, W.WZ, dt);
      else { u.vx *= 0.8; u.vz *= 0.8; u.yaw = turnTo(u.yaw, S.sw > 0 ? Math.PI : 0, 6 * dt); u.aim = u.yaw; }
      return true;
    }
    const i = nearestStair(u.x, true);
    if (i < 0) return false;
    { const g = wallRoute(u.x, lz, uy, W.stx[i], W.WZ, W.WH); if (g) { wallStep(u, g, dt); return true; } } // burç ya da yan surdan önce ön sura
    stairNav(u, i, false, dt);
    return true;
  }
  if (!t || same || lz < W.WZ) return false;
  if (!(t.onWall || t.stair) || (t.wz && Math.abs(t.wz - W.WZ) > 1 && !t.kuleT)) return false; // 1.36.2: burç tepesindeki okçuya da merdivenden çıkılır
  stairNav(u, nearestStair(t.x, false), true, dt);
  return true;
}
// 1.36.4: kuşatmada kat bilgisi ve katlar arası yol bulma (dış, avlu, sur yolu, iç avlu, iç sur)
function sgLevel(u) {
  const S = siegeState, W = SG;
  if (u.climb || u.brg) return 'tow';
  if (u.stair) return 'stair';
  if (u.istair) return 'istair';
  if (u.onWall || u.kuleT) return S.inner && u.wz && Math.abs(u.wz - W.IZ) < 0.5 ? 'iwall' : 'wall';
  const lz = u.z * S.sw;
  return lz < W.WZ ? 'out' : sgSep() && sgIn2(u.x, lz) ? 'in2' : 'in';
}
function sgPointLevel(x, lz) {
  const W = SG, S = siegeState;
  for (const T of W.tt || []) if (twIn(T, x, lz)) return 'wall';
  if (Math.abs(lz - W.WZ) < W.WT && Math.abs(x) < W.CW) return 'wall';
  for (const s of W.segs) if (s.i) { const rx = x - s.a[0], rz = lz - s.a[1], t = rx * s.d[0] + rz * s.d[1]; if (t > -W.WT && t < s.L + W.WT && Math.abs(rx * s.n[0] + rz * s.n[1]) < W.WT) return 'wall'; } // 1.64.0
  if (S.inner && W.isegs.some(s => { const rx = x - s.a[0], rz = lz - s.a[1], t = rx * s.d[0] + rz * s.d[1]; return t > 0 && t < s.L && Math.abs(rx * s.n[0] + rz * s.n[1]) < 1.0; })) return 'iwall';
  return lz < W.WZ ? 'out' : sgSep() && sgIn2(x, lz) ? 'in2' : 'in';
}
// Birimi gl katındaki (gx, glz) noktasına bir adım götürür. false: aynı yerdeyiz (doğrudan yürü / dövüş)
function siegeNav(u, gx, glz, gl, dt) {
  const S = siegeState, W = SG, lz = u.z * S.sw, cl = sgLevel(u), uy = u.yOffset || 0, fi = u.formIdx || 0;
  if (cl === 'tow' || u.tl) return cl !== 'tow';
  const passX = S.gateBroken ? 0 : S.brOpen ? S.brX : null;
  if (gl === 'out' && cl !== 'out' && passX === null) { gl = 'wall'; glz = W.WZ - 0.35; gx = clamp(gx, -W.CW + 4, W.CW - 4); } // dışarıya yol yok: surun üstünden karşıla
  if (gl === 'tow') { gl = 'wall'; glz = W.WZ - 0.35; }
  const thru = (px, zA, zB) => { const m = (zA + zB) / 2, onA = (lz - m) * (zA - m) > 0; siegeMove(u, px, onA && Math.abs(u.x - px) > 1.1 ? zA : zB, dt); };
  const near = (xs, x) => { let b = xs[0]; for (const q of xs) if (Math.abs(q - x) < Math.abs(b - x)) b = q; return b; };
  if (cl === 'stair') { stairNav(u, u.stair - 1, gl === 'wall', dt); return true; }
  if (cl === 'istair') { iStairNav(u, u.istair - 1, gl === 'iwall', dt); return true; }
  if (cl === gl) {
    if (cl !== 'wall') return false;
    const g = wallRoute(u.x, lz, uy, gx, glz, W.WH);
    if (g) { wallStep(u, g, dt); return true; }
    return false;
  }
  if (cl === 'wall') { // önce taş merdivenden avluya
    const i = nearestStair(gl === 'out' || gl === 'in' ? gx : u.x, true);
    if (i < 0) return false;
    const g = wallRoute(u.x, lz, uy, W.stx[i], W.WZ, W.WH);
    if (g) { wallStep(u, g, dt); return true; }
    stairNav(u, i, false, dt); return true;
  }
  if (cl === 'iwall') { const k = nearIS(u.x, lz); if (k < 0) return false; iStairNav(u, k, false, dt); return true; }
  if (gl === 'iwall') { // 1.69.0: iç sur merdiveni bu yandaysa doğrudan ona; değilse önce iç kapıdan geçilir
    const k = nearIS(gx, glz, cl), any = k >= 0 ? k : nearIS(gx, glz); if (any < 0) return false;
    if (k >= 0) { iStairNav(u, k, true, dt); return true; }
  }
  if (cl === 'in') {
    if (gl === 'wall') { stairNav(u, nearestStair(gx, false), true, dt); return true; }
    if (gl === 'out') { thru(passX, W.WZ + W.WT + 1.3, W.WZ - W.WT - 1.6); return true; }
    if (!W.isep) return false;
    if (!S.igOpen) { siegeMove(u, W.ig[0] + (fi % 5 - 2) * 1.2, W.IZ - 2.6, dt); return true; } // iç kapı kapalı: önünde bekle
    thru(W.ig[0], W.IZ - 2.2, W.IZ + 2.4); return true;
  }
  if (cl === 'in2') {
    if (!S.igOpen) return false;
    thru(W.ig[0], W.IZ + 2.4, W.IZ - 2.2); return true;
  }
  if (cl === 'out') { if (passX === null) return false; thru(passX, W.WZ - W.WT - 1.6, W.WZ + W.WT + 1.3); return true; }
  return false;
}
// 1.36.4: iç sur merdiveni (sura paralel): dibine gel, basamaklardan çık; ya da surdan merdivenin tepesine gelip in
// 1.69.0: (x, z) noktasına en yakın, tepesi bir iç sura değen merdiven (lv verilirse yalnız dibi o avluda olanlar); yoksa -1
const nearIS = (x, z, lv) => {
  let b = -1, bd = 1e9;
  SG.istx.forEach((q, i) => { if (!SG.istOk[i] || (lv && (sgSep() && sgIn2(q[0], q[2] + 2) ? 'in2' : 'in') !== lv)) return; const d = Math.hypot(q[1] - x, q[2] - z); if (d < bd) { bd = d; b = i; } });
  return b;
};
function iStairNav(u, i, up, dt) {
  const W = SG, S = siegeState; if (!W.istx[i]) return;
  const [xb, xt, IZ] = W.istx[i], dir = Math.sign(xt - xb), lz = u.z * S.sw, zc = IZ + 2.0;
  if (u.istair) { if (up) siegeMove(u, xt + dir * 0.3, IZ + 0.2, dt, 3.4); else siegeMove(u, xb - dir * 1.6, zc, dt, 3.4); return; }
  if (u.onWall) { siegeMove(u, xt - dir * 0.3, IZ + 1.0, dt, 3.4); return; }
  const bx = xb - dir * 1.0, al = (u.x - xb) * dir, z1 = IZ + 3.35;
  if (al < -0.2) { if (Math.hypot(u.x - bx, lz - zc) > 0.8) siegeMove(u, bx, zc, dt); else siegeMove(u, xb + dir * 2.0, zc, dt); }
  else if (al < 0.6 && lz > IZ + 1.3 && lz < z1 - 0.3) siegeMove(u, xb + dir * 2.0, zc, dt);
  else if (lz < z1 + 0.6) siegeMove(u, u.x, z1 + 1.2, dt); // 1.36.6: yanındaysa önce öne çık, merdivenin önünden dibine dolaş
  else siegeMove(u, bx - dir * 0.3, z1 + 1.0, dt);
}
// Savunanın hedefi: aynı kattaki ve ulaşılabilir düşman öne alınır; dışarıdaki (yolu olmayan) en sona
function sgDefTarget(u) {
  const S = siegeState, cl = sgLevel(u), pass = S.gateBroken || S.brOpen;
  let best = null, bd = 1e9;
  for (const e of units) {
    if (e.dead || e.team === u.team || e.fled) continue;
    const el = sgLevel(e);
    let d = Math.hypot(e.x - u.x, e.z - u.z) + Math.random() * 2;
    if (el !== cl) d += 6;
    if (el === 'out' && !pass) d += 25;
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}
// 1.36.4: savunan müttefik piyade. Emirdeki yer ya da hedef başka kattaysa merdiven/sur/iç avludan oraya gider;
// dışarıdaki düşmana yol yoksa onun tırmanacağı yerin üstünde sur yolunda durur, kalkanı kaldırır, tırmananı vurur.
function siegeDefendAI(u, t, slot, cmd, dt) {
  const S = siegeState, W = SG;
  if (u.player >= 0 || u.mounted || u.boss || u.rangedMode || u.role === 'rng' || u.kuleT || u.post !== undefined) return false;
  if (cmd === 'retreat' || cmd === 'flank') return false;
  const cl = sgLevel(u);
  if (cl === 'tow' || u.tl) return cl !== 'tow';
  const lz = u.z * S.sw, lev = e => { const l = sgLevel(e); return l === 'tow' ? 'wall' : l; };
  if (slot) { // tut / kalkan duvarı: yerini korur; yakına gelen tehdide (başka kattaysa yolunu bularak) karşılık verir
    const leash = cmd === 'wall' ? 2.4 : 5.5, slz = slot.z * S.sw, sl = sgPointLevel(slot.x, slz), tl = t ? lev(t) : null;
    const near = t && tl === sl && Math.hypot(t.x - slot.x, t.z - slot.z) < leash;
    if (near && tl !== cl) return siegeNav(u, t.x, t.z * S.sw, tl, dt);
    if (!near && sl !== cl) return siegeNav(u, slot.x, slz, sl, dt);
    if (!near && cl === 'wall') { const g = wallRoute(u.x, lz, u.yOffset || 0, slot.x, slz, W.WH); if (g) { wallStep(u, g, dt); return true; } }
    return false;
  }
  if (!t) return (cl === 'stair' || cl === 'istair') ? siegeNav(u, u.x, cl === 'stair' ? W.WZ + W.WT + 4 : W.IZ + 6, cl === 'stair' ? 'in' : 'in2', dt) : false;
  if (cmd === 'follow' || cmd === 'line') { // komutana bağlı kalır; yalnız yakındaki tehdit için kat değiştirir
    if (Math.hypot(t.x - u.x, t.z - u.z) < 7 && lev(t) !== cl) return siegeNav(u, t.x, t.z * S.sw, lev(t), dt);
    return false;
  }
  let tl = lev(t), gx = t.x, glz = t.z * S.sw;
  if (tl === 'out' && !(S.gateBroken || S.brOpen)) {
    tl = 'wall'; glz = W.WZ - 0.35;
    const fi = u.formIdx || 0;
    if (S.meth === 'lad') { let bx = LADX[0]; for (const x of LADX) if (Math.abs(x - t.x) < Math.abs(bx - t.x)) bx = x; gx = bx + (fi % 3 - 1) * 0.9; }
    else if (S.meth === 'tow') gx = S.towX + (fi % 5 - 2) * 0.8;
    else if (S.meth === 'ram') gx = clamp(t.x, -5, 5) + (fi % 5 - 2) * 0.9;
    else gx = clamp(t.x, -W.CW + 5, W.CW - 5);
    if (cl === 'wall' && Math.abs(u.x - gx) < 1.2 && Math.abs(lz - glz) < 0.9) { // yerinde: dışa dön, tırmananı karşıla
      u.vx *= 0.7; u.vz *= 0.7;
      const c = units.find(e => !e.dead && e.team !== u.team && (e.climb || e.brg || e.onWall) && Math.abs(e.x - u.x) < 2.4 && Math.abs(e.z * S.sw - lz) < 2.6 && (e.yOffset || 0) > W.WH - 2.5);
      const want = c ? Math.atan2(c.x - u.x, c.z - u.z) : (S.sw > 0 ? Math.PI : 0);
      u.yaw = turnTo(u.yaw, want, 7 * dt); u.aim = u.yaw;
      if (c && u.cd <= 0 && !u.atk && u.stagger <= 0) { u.tgt = c; startAtk(u, smartDir(u)); u.cd = 1.4 + Math.random(); u.blockT = 0; }
      else if (u.shield && !u.atk) { u.block = 1; u.blockT = Math.max(u.blockT, 0.25); }
      return true;
    }
    if (siegeNav(u, gx, glz, 'wall', dt)) return true;
    siegeMove(u, gx, glz, dt, 3.8); return true;
  }
  if (tl === cl && (cl === 'in' || cl === 'in2') && sgIRoute(u, gx, glz)) { siegeMove(u, gx, glz, dt); return true; } // 1.69.0
  if (tl === cl && cl !== 'wall') return false;
  return siegeNav(u, gx, glz, tl, dt);
}
function siegeMove(u, gx, glz, dt, spd = 4.1) {
  const S = siegeState;
  if (glz > SG.WZ + SG.WT && u.z * S.sw > SG.WZ + SG.WT && !u.onWall && !u.stair && !u.istair && !u.climb && !u.brg) { const r = sgIRoute(u, gx, glz); if (r) [gx, glz] = r; } // 1.69.0: araya giren duvarın çevresinden dolaşır
  const gz = glz * S.sw, dx = gx - u.x, dz = gz - u.z, d = Math.hypot(dx, dz);
  if (d > 0.6) {
    u.yaw = turnTo(u.yaw, Math.atan2(dx, dz), 8 * dt); u.aim = u.yaw;
    u.vx = lerp(u.vx, (dx / d) * spd, 8 * dt); u.vz = lerp(u.vz, (dz / d) * spd, 8 * dt);
    u.x += u.vx * dt; u.z += u.vz * dt;
  } else { u.vx *= 0.8; u.vz *= 0.8; }
}
function siegeEntryGoal(u) {
  const S = siegeState, i = u.formIdx || 0;
  if (S.gateBroken) return Math.abs(u.x) < 2.0 ? { x: 0, z: 21.5 } : { x: (i % 3 - 1) * 0.6, z: 15.4 };
  if (S.brOpen) return Math.abs(u.x - S.brX) < 2.2 ? { x: S.brX, z: 21.5 } : { x: S.brX + (i % 3 - 1) * 0.7, z: 15.4 };
  if (S.meth === 'ram') return { x: i % 2 ? 1.8 : -1.8, z: S.ramZ - 0.5 };
  if (S.meth === 'tow') return S.towOn ? { x: towLadX(i % 2 ? -2 : -1), z: S.towZ - 2.3 } : { x: S.towX + (i % 2 ? 1.5 : -1.5), z: S.towZ - 2.7 };
  if (S.meth === 'lad') { const lx = LADX[i % LADX.length]; return Math.abs(u.x - lx) < 0.9 ? { x: lx, z: 19 } : { x: lx, z: 15.4 }; }
  if (S.meth === 'cat') return { x: S.brX + (i % 5 - 2) * 1.4, z: -6 }; // gedik açılana dek geride bekler
  return null;
}
function siegeArcherGoal(u, t, cmd = 'charge') {
  const S = siegeState;
  if (!S.active || u.team !== S.at || u.onWall || u.stair || !t) return null;
  const lz = u.z * S.sw;
  if (lz > SG.WZ) return null;
  const wallArch = units.some(o => !o.dead && o.team !== S.at && o.onWall && o.role === 'rng');
  const tIn = t.z * S.sw > SG.WZ + SG.WT && !t.onWall && !t.stair;
  // 1.36: surdaki okçularla düellodaki okçular kalkan duvarlarının arkasına geçer (her duvara üç okçu)
  const cover = () => { if (S.walk || bfVis() < 36 || !(u.team === 1 || cmd === 'charge')) return null; const i = (u.formIdx || 0) % 12, m = SG.envW[i % 4]; return { x: m[0] + (Math.floor(i / 4) - 1) * 1.1, z: (m[1] - 1.4) * S.sw }; };
  if (!tIn && wallArch) return cover();
  const open = S.gateBroken || S.brOpen || S.meth === 'lad' || (S.meth === 'tow' && S.towOn);
  if (!open) return cover();
  const g = siegeEntryGoal(u);
  return g && { x: g.x, z: g.z * S.sw }; // yerel z → dünya z (savunmada sahne aynalı)
}
function siegeAttackAI(u, t, dt) {
  const S = siegeState, lz = u.z * S.sw, tlz = t ? t.z * S.sw : 99;
  if (u.istair) { iStairNav(u, u.istair - 1, !!(t && t.onWall && t.wz === SG.IZ), dt); return true; } // iç sur merdiveninde
  if (u.onWall || u.stair || u.brg) return false;
  if (lz < SG.WZ - 0.8) {
    if (t && tlz < SG.WZ - 0.8 && !t.onWall && !t.climb && Math.hypot(t.x - u.x, t.z - u.z) < 6) return false; // dışarıdaki düşmanla dövüş
    const g = siegeEntryGoal(u);
    if (!g) return false;
    siegeMove(u, g.x, g.z, dt);
    return true;
  }
  // 1.36.4: iç sur merdivenleri iç avludadır: hedef iç surun üstündeyse ancak iç kapı açılıp içeri girilince merdivenden çıkılır
  if (S.inner && t && t.onWall && t.wz === SG.IZ && (S.igOpen || !SG.isep)) {
    const k = nearIS(t.x, tlz, sgLevel(u)); if (k >= 0) { iStairNav(u, k, true, dt); return true; }
    if (SG.isep && nearIS(t.x, tlz) >= 0) return siegeNav(u, t.x, tlz, 'iwall', dt);
  }
  // İçeride: hedef iç surun ardındaysa iç kapıya yüklen
  if (sgSep() && !S.igOpen && t && !sgIn2(u.x, lz) && ((t.onWall && t.wz === SG.IZ) || (!t.onWall && sgIn2(t.x, tlz)))) {
    const gx = SG.ig[0] + ((u.formIdx || 0) % 3 - 1) * 1.2;
    if (Math.hypot(gx - u.x, SG.IZ - 1.7 - lz) > 1.0) siegeMove(u, gx, SG.IZ - 1.7, dt);
    else { u.vx *= 0.8; u.vz *= 0.8; u.yaw = turnTo(u.yaw, S.sw > 0 ? 0 : Math.PI, 8 * dt); u.aim = u.yaw; if (u.cd <= 0 && !u.atk) { startAtk(u, 1); u.cd = 1.7 + Math.random() * 0.8; } }
    return true;
  }
  if (t && !t.onWall && !t.stair && !t.istair && !t.climb && tlz > SG.WZ + SG.WT && sgIRoute(u, t.x, tlz)) { siegeMove(u, t.x, tlz, dt); return true; } // 1.69.0: hedefle arada duvar var: dolaş
  return false;
}
// 1.36.2: komutanın sur yolu ağında yürümesi: ön/yan/arka surlar, burç odaları, içteki merdivenle burç tepesi
// 1.36.4: dikdörtgenlerin birleşiminde kal — önce eksen eksen kay, olmazsa en yakın dikdörtgene çekil (dışarıda takılı kalmaz)
function sgFit(u, lz, plz, pwx, rs) {
  const ok = (x, z) => rs.some(r => wnIn(r, x, z)); // 1.64.0: eğik sur parçaları çokgen
  if (ok(u.x, lz)) return lz;
  if (ok(u.x, plz)) return plz;
  if (ok(pwx, lz)) { u.x = pwx; return lz; }
  if (ok(pwx, plz)) { u.x = pwx; return plz; }
  let bx = u.x, bz = lz, bd = 1e9;
  for (const r of rs) { const [cx, cz] = wnNear(r, u.x, lz), d = Math.hypot(cx - u.x, cz - lz); if (d < bd) { bd = d; bx = cx; bz = cz; } }
  u.x = bx; return bz;
}
// Kutunun (merdiven boşluğu) içine girilmez; kenarından kayarak dolaşılır
// 1.36.6: uzun engelde (siper hendeği, mancınık) asker takılı kalmaz: çarpınca gitmek istediği yandaki ucu seçer (yoksa yakın ucu),
// seçimini engelden uzaklaşana dek korur ve yüz boyunca o uca yürür. b: [x0, x1, z0, z1] (yerel z)
function sgDetour(u, lz, plz, b, i, dt) {
  if (!(u.x > b[0] && u.x < b[1] && lz > b[2] && lz < b[3])) {
    if (u.tdI === i && (lz < b[2] - 1.5 || lz > b[3] + 1.5 || u.x < b[0] - 1 || u.x > b[1] + 1)) u.tdI = undefined;
    return lz;
  }
  const dl = u.x - b[0], dr = b[1] - u.x;
  if (Math.min(dl, dr) < Math.min(lz - b[2], b[3] - lz)) { u.x = dl < dr ? b[0] : b[1]; return lz; } // uçtan yana çıkar
  lz = plz < (b[2] + b[3]) / 2 ? b[2] : b[3];
  if (u.tdI !== i) {
    u.tdI = i; u.tdS = Math.abs(u.vx) > 0.6 ? Math.sign(u.vx) : (dl < dr ? -1 : 1);
    const lim = SG.CW - SG.WT - 0.5; // alanın kenarına dayanan uçtan dolaşılamaz: öbür uca gidilir
    if (b[0] < -lim + 0.6) u.tdS = 1; else if (b[1] > lim - 0.6) u.tdS = -1;
  }
  u.x = clamp(u.x + u.tdS * 3.6 * dt, b[0] - 0.05, b[1] + 0.05);
  return lz;
}
function sgAvoid(u, lz, plz, pwx, b) {
  const ins = (x, z) => x > b[0] && x < b[1] && z > b[2] && z < b[3];
  if (!ins(u.x, lz)) return lz;
  if (!ins(u.x, plz)) return plz;
  if (!ins(pwx, lz)) { u.x = pwx; return lz; }
  if (!ins(pwx, plz)) { u.x = pwx; return plz; }
  const d = [u.x - b[0], b[1] - u.x, lz - b[2], b[3] - lz], m = Math.min(...d);
  if (m === d[0]) u.x = b[0]; else if (m === d[1]) u.x = b[1]; else if (m === d[2]) lz = b[2]; else lz = b[3];
  return lz;
}
const sgJoyY = u => { const I = u.player >= 0 ? inputs[u.player] : null; return I ? I.mx * Math.sin(I.aim) + I.mz * Math.cos(I.aim) : 0; }; // çubuğun ileri/geri payı (kameraya göre)
const sgRungPulse = y => 0.35 + 0.65 * Math.sin(Math.PI * y / 0.36) ** 2; // her basamakta itiş: hızlanır, tutunurken yavaşlar
// Sur yolu ağı: burç merdiveni (oyuncu Eylem ile başlar, çubukla yön verir; asker yol bulmayla), burç tepesi, taş merdivene ve kule köprüsüne geçiş
function wallNet(u, lz, plz, dt, set) {
  const W = SG, S = siegeState, T0 = W.tt || [], pl = u.player >= 0;
  const pwx = u.pwx ?? u.x, done = () => { u.pwx = u.x; set(lz); return true; };
  if (u.tl) {
    const T = T0[u.tl.i];
    u.x = T.lb[0]; lz = T.lb[1]; u.vx = 0; u.vz = 0; u.atk = 0; u.block = 0;
    u.yaw = Math.atan2(-T.ln[0], -T.ln[1] * S.sw); // merdivene dönük
    if (pl) { const f = sgJoyY(u); if (f > 0.35) u.tl.d = 1; else if (f < -0.35) u.tl.d = -1; }
    u.yOffset += u.tl.d * 1.5 * sgRungPulse(u.yOffset - W.WH) * dt;
    if (u.tl.d > 0 && u.yOffset >= T.ry) { u.yOffset = T.ry; u.roof = u.tl.i + 1; u.tl = null; u.x = T.le[0]; lz = T.le[1]; }
    else if (u.tl.d < 0 && u.yOffset <= W.WH) { u.yOffset = W.WH; u.roof = 0; u.tl = null; }
    return done();
  }
  if (u.roof) { // burcun tepesi: kenarda siper, merdiven boşluğuna yürünmez
    const T = T0[u.roof - 1];
    if (!T) { u.roof = 0; return false; }
    lz = sgFit(u, lz, plz, pwx, [{ p: twPoly(T, -0.75) }]);
    lz = sgAvoidT(u, lz, plz, pwx, T, T.hb);
    u.yOffset = T.ry;
    return done();
  }
  if (lz > W.WZ + W.WT - 0.45 && lz < W.WZ + W.WT + 1.0 && Math.abs(u.x) < W.CW - 3 && u.post === undefined) { // ön sur yolundan taş merdivene (yalnız ön surda)
    const i = stairAt(u.x);
    if (i >= 0) { const q = sgSt(i); u.onWall = 0; u.stair = i + 1; u.yOffset = W.WH * clamp((u.x - q.xb) * q.dir / q.L, 0, 1); u.pwx = undefined; set(q.z0 + 0.12); return true; }
  }
  if (pl) for (const [i, q] of (W.sst || []).entries()) if (q && q.ok) { // 1.72.0: yan, eğik ve arka surların merdivenleri (oyuncu)
    const [k, r] = q.loc(u.x, lz); if (r <= W.WT - 0.45 || r >= W.WT + 1 || k - q.L < -1.3 || k - q.L > 0.6) continue;
    const p = q.at(k, W.WT + 0.12); u.x = p[0]; u.onWall = 0; u.stair = 101 + i; u.yOffset = W.WH * clamp(k / q.L, 0, 1); u.pwx = undefined; set(p[1]); return true;
  }
  // kuşatma kulesinin asma köprüsüne yürüyerek geçilir (oyuncu)
  if (pl && S.meth === 'tow' && S.towOn && Math.abs(u.x - S.towX) < 0.95 && lz < W.WZ - W.WO + 0.02 && Math.abs(lz - W.WZ) < 1.6) { u.onWall = 0; u.wz = undefined; u.brg = 1; u.pwx = u.x; set(Math.min(lz, W.WZ - 0.6)); return true; }
  lz = grBlock(u, sgFit(u, lz, plz, pwx, W.wnet), pwx, plz); // 1.72.0: kapalı demir parmaklık saldıranı durdurur
  for (const T of T0) if (twIn(T, u.x, lz)) lz = sgAvoidT(u, lz, plz, pwx, T, T.lbx); // 1.36.5
  if (S.brOpen && Math.abs(u.x - S.brX) < 3.3 && Math.abs(lz - W.WZ) < W.WT) u.x = S.brX + (u.x < S.brX ? -3.3 : 3.3);
  u.yOffset = W.WH;
  return done();
}
// 1.72.0: burç kapılarındaki demir parmaklıklar (W.gl). Gezintide açık; kuşatmada kapalı: saldıran geçemez, savunan geçerken kalkar.
// Saldıranın başka hedefi kalmadıysa (ya da oyuncu vurursa) parmaklık kırılabilir: S.gr = { sıra: can }, S.grx = kırılanların bit listesi (ağdan gider)
const GR_HP = 320;
const grShut = k => siegeState.active && !siegeState.walk && !((siegeState.grx || 0) >> k & 1);
const grAt = (q, x, lz) => { const dx = x - q.p[0], dz = lz - q.p[1]; return [dx * q.n[0] + dz * q.n[1], Math.abs(dz * q.n[0] - dx * q.n[1])]; }; // [kapıdan dışarı uzaklık, yana kayıklık]
function grBlock(u, lz, pwx, plz) {
  if (siegeState.walk || u.team !== siegeState.at) return lz;
  for (let k = 0; k < SG.gl.length; k++) {
    const q = SG.gl[k], [s, t] = grAt(q, u.x, lz); if (t > 1.3 || s >= 0.35 || s < -1.4 || !grShut(k) || grAt(q, pwx, plz)[0] < -0.1) continue;
    u.x += q.n[0] * (0.35 - s); lz += q.n[1] * (0.35 - s);
  }
  return lz;
}
function grNear(u, r) { // önünde durduğu kapalı parmaklık (yoksa -1)
  if (!siegeState.active || siegeState.walk || u.team !== siegeState.at || !u.onWall || Math.abs((u.yOffset || 0) - SG.WH) > 1) return -1;
  return SG.gl.findIndex((q, k) => { if (!grShut(k)) return false; const [s, t] = grAt(q, u.x, u.z * siegeState.sw); return s > 0 && s < r && t < 1.1; });
}
function grHit(u, mul) { // vuruş boşa gittiyse önündeki parmaklığa iner
  const k = grNear(u, 1.7); if (k < 0) return false;
  const S = siegeState, q = SG.gl[k]; if (Math.abs(angDiff(Math.atan2(-q.n[0], -q.n[1] * S.sw), u.aim)) > 1) return false;
  S.gr = S.gr || {}; S.gr[k] = (S.gr[k] ?? GR_HP) - 16 * mul; ev(['c', r2(q.p[0]), r2(q.p[1] * S.sw), 1.4]);
  if (S.gr[k] <= 0) { S.grx = (S.grx || 0) | 1 << k; ev(['k', '💥 Burcun demir parmaklığı kırıldı!']); }
  return true;
}
function grBash(u, g, dt) { // yolu kapalı parmaklıktan geçen saldıran: önünde durur, vurur
  const k = grNear(u, 0.95); if (k < 0) return false;
  const S = siegeState, q = SG.gl[k]; if ((g.x - u.x) * q.n[0] + (g.z - u.z * S.sw) * q.n[1] > 0.1) return false;
  u.vx *= 0.7; u.vz *= 0.7; u.yaw = turnTo(u.yaw, Math.atan2(-q.n[0], -q.n[1] * S.sw), 8 * dt); u.aim = u.yaw;
  if (u.cd <= 0 && !u.atk && u.stagger <= 0) { startAtk(u, 1); u.cd = 1.6 + Math.random() * 0.8; }
  return true;
}
// parmaklıkların ardındaki (burçlardaki, yan ve arka surlardaki) savunan: saldıranın son hedefi olur
const grBehind = t => { if (!SG.gl.length || !t.onWall || siegeState.walk || (t.wz && Math.abs(t.wz - SG.WZ) > 1 && !t.kuleT)) return false; const lz = t.z * siegeState.sw; return !!t.kuleT || Math.abs(lz - SG.WZ) > 1.45 || Math.abs(t.x) > SG.CW - 3.4; };
// Asker sur ağında bir sonraki durağa yürür; durak merdivense tırmanmaya (ya da inmeye) başlar
function wallStep(u, g, dt) {
  const S = siegeState, lz = u.z * S.sw;
  if (g.lad && Math.hypot(g.x - u.x, g.z - lz) < 0.85) { u.tl = { i: g.lad.i, d: g.lad.d }; u.yOffset = g.lad.d > 0 ? SG.WH : SG.tt[g.lad.i].ry; u.vx = 0; u.vz = 0; return; }
  siegeMove(u, g.x, g.z, dt, 3.6);
}
function enforceSiegeCollision(u, dt = 0.05) {
  const S = siegeState, W = SG;
  if (!S.active && BF.koy) return koyCollide(u, dt); // 1.97.0: köyün içinde savaş
  if (!S.active || u.climb) return;
  if (S.koy) return koyCollide(u); // 1.86.0: köy gezintisi (sur yok)
  if (S.walk && innIn(u)) return innCollide(u); // 1.50.0: han içi
  let lz = u.z * S.sw;
  const plz = u.plz ?? lz, set = z => { u.z = z * S.sw; u.plz = z; };
  if (u.brg) { // 1.36.4: kuşatma kulesinin köprü katı ve asma köprü: yürünür; surun yoluna basınca sura geçilir
    if (S.meth !== 'tow' || !S.towOn) { u.brg = 0; u.yOffset = 0; set(S.towZ - 2.6); return; }
    const pwx = u.pwx ?? u.x, tz = S.towZ, tx = S.towX;
    lz = sgFit(u, lz, plz, pwx, [[tx - 1.5, tx + 1.5, tz - 0.3, tz + 1.6], [tx - 0.95, tx + 0.95, tz + 1.0, W.WZ - 0.2]]);
    if (lz > W.WZ - 0.55) { u.brg = 0; u.onWall = 1; u.wz = W.WZ; u.yOffset = W.WH; u.pwx = u.x; set(Math.max(lz, W.WZ - W.WO + 0.05)); return; }
    const bz = tz + 1.9; u.yOffset = W.WH + 0.15 * (lz < bz ? 1 : clamp((W.WZ - 0.55 - lz) / (W.WZ - 0.55 - bz), 0, 1));
    u.pwx = u.x; set(lz); return;
  }
  if (u.stair > 100) { // 1.72.0: öbür surların merdiveni: aynı kural, merdivenin kendi ekseninde (k boyunca, r surdan uzaklık)
    const q = W.sst[u.stair - 101]; if (!q) { u.stair = 0; u.yOffset = 0; return; }
    let [k, r] = q.loc(u.x, lz); const T = W.WT, go = (a, b) => { const p = q.at(a, b); u.x = p[0]; set(p[1]); };
    if (k < -0.03 * q.L) { u.stair = 0; u.yOffset = 0; go(k, clamp(r, T + 0.35, T + 1.65)); u.pgx = u.x; return; }
    k = Math.min(k, q.L + 0.75);
    if (k > 0.85 * q.L && r < T + 0.02) { u.stair = 0; u.onWall = 1; u.wz = W.WZ; u.yOffset = W.WH; go(Math.min(k, q.L + 0.4), T - 0.5); u.pwx = u.x; return; }
    u.yOffset = W.WH * clamp(k / q.L, 0, 1); go(k, clamp(r, k > 0.85 * q.L ? T - 0.2 : T + 0.35, T + 1.65)); return;
  }
  if (u.stair) { // 1.36.5: sura paralel taş merdiven: boyunca (x) çıkılır; tepe ucunda ya da sahanlıkta yana (sur yoluna) adım atılır
    const { xb, dir, L, z0, z1 } = sgSt(u.stair - 1);
    let k = (u.x - xb) * dir / L;
    if (k < -0.03) { u.stair = 0; u.yOffset = 0; u.pgx = u.x; set(clamp(lz, z0 + 0.35, z1 - 0.35)); return; } // dibinden avluya
    const km = 1 + 0.75 / L; if (k > km) { k = km; u.x = xb + dir * k * L; }
    if (k > 0.85 && lz < z0 + 0.02) { u.stair = 0; u.onWall = 1; u.wz = W.WZ; u.yOffset = W.WH; u.pwx = u.x; set(z0 - 0.5); return; }
    u.yOffset = W.WH * clamp(k, 0, 1); set(clamp(lz, k > 0.85 ? z0 - 0.2 : z0 + 0.35, z1 - 0.35)); return;
  }
  if (u.istair) { // 1.36.4: iç sur merdiveni — surun iç yüzüne yaslı; boyunca (x) çıkılır, tepede yana (sura) adım atılır
    const [xb, xt, IZ] = W.istx[u.istair - 1], dir = Math.sign(xt - xb), L = Math.abs(xt - xb), top = W.istOk[u.istair - 1];
    let k = (u.x - xb) * dir / L;
    if (k < -0.03) { u.istair = 0; u.yOffset = 0; u.pgx = u.x; set(clamp(lz, IZ + 1.35, IZ + 2.65)); return; } // dibinden avluya
    const km = 1 + 0.75 / L; if (k > km) { k = km; u.x = xb + dir * k * L; }
    if (top && k > 0.85 && lz < IZ + 1.15) { u.istair = 0; u.onWall = 1; u.wz = W.IZ; u.yOffset = W.IH; u.pwx = u.x; set(IZ + 0.7); return; } // tepede sur yoluna
    u.yOffset = W.IH * clamp(k, 0, 1); set(clamp(lz, top && k > 0.85 ? IZ + 1.1 : IZ + 1.35, IZ + 2.65)); return;
  }
  if (u.onWall) {
    const wz = u.wz || W.WZ;
    if (u.kuleT) return;
    if (wz !== W.WZ) {
      if (S.inner && u.post === undefined && (u.player >= 0 || u.role !== 'rng')) { // 1.36.4: sur yolundan merdivenin tepesine (yana) adım
        const i = W.istx.findIndex(([xb, xt, z], n) => { if (!W.istOk[n] || lz <= z + 0.75 || lz > z + 1.6) return false; const dir = Math.sign(xt - xb); return (u.x - xt) * dir > -1.1 && (u.x - xt) * dir < 0.6; });
        if (i >= 0) { const [xb, xt, z] = W.istx[i]; u.onWall = 0; u.wz = undefined; u.istair = i + 1; u.yOffset = W.IH * clamp(Math.abs(u.x - xb) / Math.abs(xt - xb), 0, 1); set(z + 1.4); return; }
      }
      if (W.inet.length) lz = sgFit(u, lz, plz, u.pwx ?? u.x, W.inet); // 1.69.0: iç surun üstünde kalır (kapı kuleleri, boşluk ve mazgallar sur yolu değildir)
      u.pwx = u.x; u.yOffset = W.IH; set(lz); return;
    }
    if (W.wnet && wallNet(u, lz, plz, dt, set)) return; // 1.36.2: askerler de burçlardan ve yan surlardan geçer
    const lim = W.CW - 3.9; u.x = clamp(u.x, -lim, lim);
    if (S.brOpen && Math.abs(u.x - S.brX) < 3.3) u.x = S.brX + (u.x < S.brX ? -3.3 : 3.3);
    if (lz > W.WZ + W.WT - 0.45 && u.post === undefined) { // sur yolundan taş merdivene
      const i = stairAt(u.x);
      if (i >= 0) { const q = sgSt(i); u.onWall = 0; u.stair = i + 1; u.yOffset = W.WH * clamp((u.x - q.xb) * q.dir / q.L, 0, 1); set(q.z0 + 0.12); return; }
    }
    u.yOffset = W.WH; set(clamp(lz, W.WZ - W.WO, W.WZ + W.WT - 0.45)); return; // 1.36.4: mazgal taşlarına girilmez
  }
  const lim = W.CW - W.WT - 0.5;
  u.pwx = undefined; u.roof = 0; u.tl = null; u.brg = 0;
  const pgx = u.pgx ?? u.x; // yerdeki bir önceki x (iç sur merdiveni için)
  if (u.ramOn) { // 1.36.4: koçbaşına / kuleye geçen oyuncu itme yerinde durur, araçla birlikte ilerler
    const okR = S.meth === 'ram' && !S.gateBroken, okT = S.meth === 'tow' && !S.towOn;
    if (!(okR || okT) || u.mounted) u.ramOn = 0;
    else { const sd = u.ramOn === 1 ? -1 : 1; u.x = okR ? sd * 1.6 : S.towX + sd * 1.4; u.vx = 0; u.vz = 0; u.yaw = S.sw > 0 ? 0 : Math.PI; u.yOffset = 0; set(okR ? S.ramZ - 0.7 : S.towZ - 2.55); return; }
  }
  if (lz < W.WZ) u.x = clamp(u.x, -lim, lim); // 1.64.0: avlunun içini sur çokgeni tutar (sgKeepIn)
  const fz = W.WZ - W.WT - 0.35, bz = W.WZ + W.WT + 0.35;
  if (lz > fz && lz < bz || (plz <= fz && lz >= bz) || (plz >= bz && lz <= fz)) {
    const open = (Math.abs(u.x) < 2.8 && S.gateBroken) || (S.brOpen && Math.abs(u.x - S.brX) < 2.4); // 1.36.6: kırık sur uçları gediğe taşar
    if (!open) {
      if (plz < W.WZ) { if (u.player < 0 && !u.rout && u.team === S.at && !u.mounted && tryClimb(u)) return; lz = fz; } // 1.36.4: oyuncu merdivene Eylem ile çıkar
      else lz = bz;
    }
  }
  const box = (cx, cz, hx, hz) => {
    const dx = u.x - cx, dz = lz - cz;
    if (Math.abs(dx) >= hx || Math.abs(dz) >= hz) return;
    if (hx - Math.abs(dx) < hz - Math.abs(dz)) u.x = cx + (dx < 0 ? -hx : hx); else lz = cz + (dz < 0 ? -hz : hz);
  };
  // 1.36.5: taş merdivenin gövdesi (sura paralel): yalnız dibinden, boyuna çıkılır; yanından ve sahanlık tarafından girilmez
  for (let i = 0; i < W.stx.length; i++) {
    const { xb, xt, dir, L, z0, z1 } = sgSt(i), e = xt + dir * 0.9, lo = Math.min(xb, e) - 0.3, hi = Math.max(xb, e) + 0.3;
    if (u.x > lo && u.x < hi && lz > z0 - 0.3 && lz < z1 + 0.3) {
      const k = (u.x - xb) * dir;
      if (!u.mounted && (pgx - xb) * dir <= 0.05 && k < 0.6 && lz > z0 + 0.3 && lz < z1 - 0.3) { u.stair = i + 1; u.yOffset = W.WH * clamp(k / L, 0, 1); set(lz); return; }
      lz = sgAvoid(u, lz, plz, pgx, [lo, hi, z0 - 0.3, z1 + 0.3]);
    }
  }
  for (const [i, q] of (W.sst || []).entries()) if (q) { // 1.72.0
    const [k, r] = q.loc(u.x, lz), T = W.WT; if (k < -0.3 || k > q.L + 1.2 || r < T - 0.3 || r > T + 2.3) continue;
    if (u.player >= 0 && !u.mounted && q.ok && q.loc(pgx, plz)[0] <= 0.05 && k < 0.6 && r > T + 0.3 && r < T + 1.7) { u.stair = 101 + i; u.yOffset = W.WH * clamp(k / q.L, 0, 1); set(lz); return; }
    lz = sgAvoidL(u, lz, plz, pgx, q, [-0.3, q.L + 1.2, T - 0.3, T + 2.3]);
  }
  // 1.69.0: iç sur duvarları ve kapalı iç kapı sgKeepIn'de tutulur (1.34: kapalı iç kapıdan savunan da geçemez)
  if (S.inner && W.ig) { for (const tx of [-4.2, 4.2]) box(W.ig[0] + tx, W.ig[1], 1.75, 2.0); }
  if (S.inner) for (const t of W.itw) box(t[0], t[1], 1.75, 2.0);
  if (S.inner) for (let i = 0; i < W.istx.length; i++) { // 1.36.4: iç sur merdiveninin gövdesi: yalnız dibinden (boyuna) çıkılır
    const [xb, xt, IZ] = W.istx[i], dir = Math.sign(xt - xb), e = xt + dir * 0.9, lo = Math.min(xb, e) - 0.3, hi = Math.max(xb, e) + 0.3, z0 = IZ + 1.0, z1 = IZ + 3.35;
    if (u.x > lo && u.x < hi && lz > z0 && lz < z1) {
      const k = (u.x - xb) * dir;
      if (!u.mounted && (pgx - xb) * dir <= 0.05 && k < 0.6 && lz > z0 + 0.3 && lz < z1 - 0.65) { u.istair = i + 1; u.yOffset = W.IH * clamp(k / Math.abs(xt - xb), 0, 1); set(lz); return; }
      lz = sgAvoid(u, lz, plz, pgx, [lo, hi, z0, z1]);
    }
  }
  // Kuşatma araçları katıdır: içinden geçilmez (box yukarıda tanımlı)
  if (S.meth === 'ram') box(0, S.ramZ + 0.4, 1.35, 3.3); // 1.35: kapı kırılınca da koçbaşı yerinde durur ve katıdır
  if (lz < W.WZ - 3) { // 1.35: siperler, çadırlar, kayalar, ağaçlar (kenarından kayarak dolaşılır)
    const boxN = (cx, cz, hx, hz) => {
      const dx = u.x - cx, dz = lz - cz;
      if (Math.abs(dx) >= hx || Math.abs(dz) >= hz) return;
      if (hx - Math.abs(dx) < hz - Math.abs(dz)) { u.x = cx + (dx < 0 ? -hx : hx); if (u.player < 0) lz += plz < lz ? 0.06 : -0.06; }
      else { lz = cz + (dz < 0 ? -hz : hz); if (u.player < 0) u.x += dx < 0 ? -0.08 : 0.08; }
    };
    for (const o of W.envN) boxN(o[0], o[1], o[2], o[3]);
    if (!S.walk) for (const o of W.envW) boxN(o[0], o[1], o[2], o[3]);
    if (!S.walk) for (let i = 0; i < W.envT.length; i++) { // 1.36.6: oyuncu siperin kenarı boyunca kayar; asker bir uç seçip oradan dolaşır
      const o = W.envT[i], b = [o[0] - o[2], o[0] + o[2], o[1] - o[3], o[1] + o[3]];
      lz = u.player >= 0 ? sgAvoid(u, lz, plz, pgx, b) : sgDetour(u, lz, plz, b, i, dt);
    }
    if (S.meth === 'cat') { const b = [SG_CAT[0] - 2.1, SG_CAT[0] + 2.1, SG_CAT[1] - 3.2, SG_CAT[1] + 3.2]; lz = u.player >= 0 ? sgAvoid(u, lz, plz, pgx, b) : sgDetour(u, lz, plz, b, 9, dt); }
  }
  if (S.meth === 'tow') {
    if (S.towOn && u.player < 0 && !u.rout && u.team === S.at && !u.mounted && Math.abs(u.x - S.towX) < 1.5 && lz < S.towZ - 1.3 && lz > S.towZ - 3.0 && tryClimb(u)) return;
    box(S.towX, S.towZ, 2.3, 2.3); // gövde ve tekerlekler
  }
  const boxT = (T, m) => { const p = twPush(T, u.x, lz, m); if (p) { u.x = p[0]; lz = p[1]; } };
  if (lz < W.WZ) for (const t of W.tw) t[4] ? boxT(t[4], 0.4) : box(t[0], t[1], t[2] + 0.4, t[3] + 0.4);
  if (lz > W.WZ) for (const T of W.tt || []) if (!T.kule) boxT(T, 0.3); // 1.64.0: avluya konan kuleler de katı
  // 1.35: araba, fıçı, sandık, saman, çit; 1.36.6: asker eşyaya takılıp kalmaz, kenarından kayarak dolaşır (oyuncu yalnız durdurulur)
  if (lz > W.WZ) for (const o of W.props || []) {
    const cx = o[0], cz = o[1], hx = o[2] + 0.15, hz = o[3] + 0.15, dx = u.x - cx, dz = lz - cz;
    if (Math.abs(dx) >= hx || Math.abs(dz) >= hz) continue;
    const ai = u.player < 0;
    if (hx - Math.abs(dx) < hz - Math.abs(dz)) { u.x = cx + (dx < 0 ? -hx : hx); if (ai) lz += (dz < 0 ? -0.08 : 0.08); }
    else { lz = cz + (dz < 0 ? -hz : hz); if (ai) u.x += (dx < 0 ? -0.08 : 0.08); }
  }
  if (lz > W.WZ) for (const o of W.obs || []) {
    if (o[4] === 'yd') continue; // 1.72.0: büyük talim alanına girilir (içindeki çit ve direkler 'ks' kutuları)
    const ex = o[4] === 'ks' ? 0.3 : o[4] === 'keep' ? 1.5 : o[4] === 'h' || o[4] === 'bar' ? 0.65 : 0.45; // donjonun köşe kuleleri, evlerin taşan üst katı
    const door = !KEEP_MODEL && o[4] === 'keep' && Math.abs(u.x - o[0]) < 1.25 && lz < o[1]; // 1.36.2: donjon kapısının basamaklarına çıkılır
    const cx = o[0], cz = o[1], hx = o[2] + ex, hz = o[3] + (door ? 0.15 : ex), dx = u.x - cx, dz = lz - cz;
    if (Math.abs(dx) >= hx || Math.abs(dz) >= hz) continue;
    const ai = u.player < 0; // 1.72.0: yana itme yalnız askerler için (takılmasınlar); oyuncu binaya çarpınca kaymaz, durur
    if (hx - Math.abs(dx) < hz - Math.abs(dz)) { u.x = cx + (dx < 0 ? -hx : hx); if (ai) lz += (dz < 0 ? -0.07 : 0.07); }
    else { lz = cz + (dz < 0 ? -hz : hz); if (ai) u.x += (dx < 0 ? -0.07 : 0.07); }
  }
  if (lz > W.WZ && S.walk && W.vob && !u.vw) for (const o of W.vob) { // 1.36.10: gezinti mekânları
    const inA = u.arena && u.aOut < 3; // arenanın içindekiler (kapıdan çıkıp dışarı varan yenikler dışarıdan sayılır)
    if (o[4] === 'A' ? !(S.arena && !inA) : (o[4] === 'f' && S.arena && inA)) continue;
    const cx = o[0], cz = o[1], hx = o[2] + 0.3, hz = o[3] + 0.3, dx = u.x - cx, dz = lz - cz;
    if (Math.abs(dx) >= hx || Math.abs(dz) >= hz) continue;
    if (hx - Math.abs(dx) < hz - Math.abs(dz)) { u.x = cx + (dx < 0 ? -hx : hx); if (u.player < 0) lz += (dz < 0 ? -0.07 : 0.07); }
    else { lz = cz + (dz < 0 ? -hz : hz); if (u.player < 0) u.x += (dx < 0 ? -0.07 : 0.07); }
  }
  if (lz > W.WZ + 0.5) { const p = sgKeepIn(u.x, lz, W.WT + 0.55); u.x = p[0]; lz = p[1]; } else lz = Math.max(lz, -60); // 1.64.0: sur çokgeninin içinde
  // 1.36.2: donjon kapısındaki taş basamaklar: üstlerine çıkılır, içlerine girilmez
  let sy = 0;
  if (lz > W.WZ && !KEEP_MODEL) for (const o of W.obs || []) if (o[4] === 'keep' && Math.abs(u.x - o[0]) < 1.3) {
    const z0 = o[1] - o[3] - 2.95;
    if (lz > z0 && lz < o[1]) sy = 0.4 * (Math.min(3, Math.floor((lz - z0) / 0.7)) + 1);
  }
  if (!u.mounted) sy = Math.max(sy, sgRubH(u.x, lz)); // 1.36.6: gedikteki moloz rampası basamak basamak çıkılır (atlı at üstünde kalır)
  if (!u.stair && !u.istair) u.yOffset = sy;
  u.pgx = u.x; set(lz);
}

function stepBattle(dt) {
  calcTeamCenters();
  trackOrders();
  slotT -= dt; if (slotT <= 0) { slotT = 1; assignGroupSlots(); }
  stepSiegeRam(dt);
  stepSiegeWeapons(dt); // 1.36.9: balista ve kızgın yağ
  stepArena(dt); // 1.36.10
  stepInn(dt); // 1.50.0
  stepProjectiles(dt);

  for (const u of units) {
    if (u.dead) { u.deadT += dt; continue; }
    u.stagger -= dt; u.cd -= dt; u.bumpCd -= dt; if (u.arT > 0) u.arT -= dt;
    if (u.kdT > 0) { u.kdT -= dt; u.atk = 0; u.block = 0; u.stagger = Math.max(u.stagger, 0.3); continue; } // 1.16: yerde yatan asker bir şey yapamaz
    if (u.aOut) { stepArenaOut(u, dt); if (u.aOut < 3 || u.player < 0) continue; } // 1.36.11: yenilen arenadan yürüyerek çıkar; dışarı varınca oyuncu kontrolü geri alır
    if (u.atk) {
      u.atkA = (u.atkA || 0) + dt;
      const pin = u.player >= 0 ? inputs[u.player] : null;
      if (pin && pin.hold && (u.atk <= 4 || u.atk >= 7) && !u.rangedMode && !u.swung && u.atkT >= ATK_WIND * 0.9 && (u.holdT || 0) < 3) {
        // 1.17: silah havada bekler; uzun bekleyen vuruş daha sert iner. Bloğa basmak vuruştan vazgeçirir.
        u.atkT = ATK_WIND * 0.9; u.holdT = (u.holdT || 0) + dt; if (!PL(u.player).test) u.sta = Math.max(0, u.sta - 5 * dt);
        if (pin.block) { u.atk = 0; u.holdT = 0; }
      } else if (u.hsT > 0) u.hsT -= dt; else
      u.atkT += dt * atkSpd(u); // 1.10: silah yeteneği saldırı hızını belirler
      if (!u.swung && u.atkT >= ATK_WIND) { u.swung = 1; ev(['w', r2(u.x), r2(u.z)]); }
      if (!u.hitDone && u.atkT >= ATK_STRIKE) { u.hitDone = 1; strike(u); }
      if (u.atkT >= ATK_END) u.atk = 0;
    }
    if (u.climb) { stepClimb(u, dt); continue; } // 1.6: merdivende / kule köprüsünde
    const px = u.x, pz = u.z;
    if (u.player >= 0) playerUpdate(u, inputs[u.player], dt);
    else aiUpdate(u, dt);
    if (!isSiegeMode) terrainSlow(u, px, pz); // 1.7
    if (u.legT > 0) legSlow(u, px, pz, dt); // 1.93.0
  }

  const n = units.length;
  for (let i = 0; i < n; i++) {
    const a = units[i]; if (a.dead) continue; const ra = a.mounted ? 0.9 : 0.38;
    for (let j = i + 1; j < n; j++) {
      const b = units[j]; if (b.dead || a.onWall !== b.onWall || Math.abs((a.yOffset || 0) - (b.yOffset || 0)) > 1.5) continue;
      const rb = b.mounted ? 0.9 : 0.38;
      const dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz, min = ra + rb;
      if (d2 >= min * min || d2 < 1e-6) continue;
      const d = Math.sqrt(d2), push = (min - d) / d;
      const wa = a.mounted && !b.mounted ? 0.1 : !a.mounted && b.mounted ? 0.9 : 0.5;
      a.x -= dx * push * wa; a.z -= dz * push * wa; b.x += dx * push * (1 - wa); b.z += dz * push * (1 - wa);
    }
  }

  const bB = bfB();
  for (const u of units) {
    u.x = clamp(u.x, -bB, bB); u.z = clamp(u.z, -bB, bB);
    enforceSiegeCollision(u, dt);
    sgWeaponPush(u); // 1.36.9
    arenaClamp(u); // 1.36.10
    if (u.mounted) { const h = hb(u.horse); if (h) { h.x = u.x; h.z = u.z; } }
  }
  for (const h of horses) if (!h.rider && h.speed > 0) {
    h.speed = Math.max(0, h.speed - 6 * dt);
    h.x += Math.sin(h.yaw) * h.speed * dt; h.z += Math.cos(h.yaw) * h.speed * dt;
  }

  if (siegeState.kt) ktStep(); // 2.5.0: kuşatma testi (22b)
  else if (gameState === 'battle') {
    fightT += dt;
    stepMorale(dt);
    stepWaves(dt);
    const a = units.some(u => !u.dead && u.team === 0);
    const e = units.some(u => !u.dead && u.team === 1);
    if (wdT > 0) { wdT -= dt; if (wdT <= 0) wdT = -1; }
    if (siegeState.walk) { /* gezinti: kazanma/kaybetme yok */ }
    else if (!e) { gameState = 'end'; result = 'win'; finalizeBattleRewards(true); }
    else if (wdT < 0 || (wdT > 0 && !a)) { wdT = 0; gameState = 'end'; result = 'retreat'; finalizeBattleRewards(false, true); }
    else if (!a) { gameState = 'end'; result = 'lose'; finalizeBattleRewards(false); }
  }
}

