// ---------- KONTROLLER ----------
let mode = 'solo';
let myId = 0, camYaw = 0, camPitch = 0.32, blockHeld = false;
// 1.9: mobil kontrol şeması (dual: iki parmak, follow: tek parmak) ve savaş kamerası (yakın/uzak)
let ctlMode = localStorage.getItem('sancak-ctl') === 'follow' ? 'follow' : 'dual';
let camFar = localStorage.getItem('sancak-cam') === '1', meMounted = false, giT = 0;
let lookK = clamp(+localStorage.getItem('sancak-look') || 1, 0.4, 2); // 1.23: bakış hassasiyeti
let myOrd = blankOrders(), myGroup = 'all', myHoldFire = false, ordSeq = 1;
const keys = new Set(); let joy = { x: 0, y: 0 }; let rdx = 0, rdy = 0;
const input = { mx: 0, mz: 0, aim: 0, block: false };

// 1.4: nişangâhın gösterdiği nokta. Ok, atıcıdan bu noktaya düşecek açıyla atılır (yön + yay açısı)
let aimYaw = 0, aimPitch = 0.1, myDrw = 0, fullT = 0, trY = 0, trP = 0, trT = 0, camDistS = 9, sgKey = '', sgShowT = 0;
// 1.36.1: kuşatma sahnesinde kameranın önündeki katı yapılara (sur, kule, ev, donjon, merdiven) kadar olan mesafe
// 1.36.4: oyuncu bir burcun odasında mı (ya da merdivende, başı tavana varmadan)?
function sgRoomAt(x, lz, y) {
  const W = SG;
  for (const T of W.tt || []) if (twIn(T, x, lz, -0.6) && y > W.WH - 0.3 && y < T.ry - 1.3) return { T };
  return null;
}
const sgOnTowerTop = u => { const W = SG, lz = u.z * siegeState.sw, y = u.yOffset || 0; return (W.tt || []).some(T => Math.abs(y - T.ry) < 0.4 && twIn(T, u.x, lz)); };
function siegeCamIn(x, y, z) {
  if (BF.koy && !siegeState.active) return koyCamIn(x, y, z); // 1.97.0
  const S = siegeState, W = SG, lz = z * S.sw;
  if (S.koy) return koyCamIn(x, y, z); // 1.86.0
  const inB = (cx, cz, hx, hz, h) => y < h && Math.abs(x - cx) < hx && Math.abs(lz - cz) < hz;
  const wallH = W.WH + 1.3;
  for (const T of W.tt || []) if (twIn(T, x, lz, 0.25) && y < T.ry + 1.0) { // 1.36.2: içi boş burç
    if (y > W.WH && y < T.h - 0.15 && twIn(T, x, lz, -0.75)) return false;
    if (y > T.ry + 0.1 && twIn(T, x, lz, -0.3)) return false;
    const dr = T.dl.some(({ n, p }) => Math.abs((lz - p[1]) * n[0] - (x - p[0]) * n[1]) < 0.9); // 1.64.0: kayık kapı
    if (dr && y > W.WH && y < W.WH + 2.4) return false; // kapı aralığı
    return true;
  }
  if (Math.abs(lz - W.WZ) < W.WT + 0.25 && Math.abs(x) < W.CW + 0.3 && y < wallH) {
    const open = (Math.abs(x) < 2.6 && S.gateBroken && y < 4.2) || (S.brOpen && Math.abs(x - S.brX) < 2.4);
    if (!open) return true;
  }
  if (y < wallH) for (const s of W.segs) if (s.i) { const rx = x - s.a[0], rz = lz - s.a[1], t = rx * s.d[0] + rz * s.d[1]; if (t > -W.WT && t < s.L + W.WT && Math.abs(rx * s.n[0] + rz * s.n[1]) < W.WT + 0.25) return true; } // 1.64.0: bütün sur kenarları
  if (S.inner && y < W.WH && (sgIHit(x, lz, 1.0) || (y > 4.2 && W.ig && Math.abs(x - W.ig[0]) < 3 && Math.abs(lz - W.ig[1]) < 1.0))) return true;
  for (const t of W.tw || []) if (t[4] ? y < W.WH + 4 && twIn(t[4], x, lz) : inB(t[0], t[1], t[2], t[3], W.WH + 4)) return true;
  for (let i = 0; i < (W.stx || []).length; i++) { const q = sgSt(i), k = (x - q.xb) * q.dir / q.L; if (k > -0.02 && k < 1 + 0.9 / q.L && lz > q.z0 && lz < q.z1 && y < W.WH * clamp(k, 0, 1)) return true; } // 1.36.5
  for (const q of W.sst || []) if (q) { const [k, r] = q.loc(x, lz); if (k > 0 && k < q.L + 0.9 && r > W.WT && r < W.WT + 2 && y < W.WH * clamp(k / q.L, 0, 1)) return true; } // 1.72.0
  for (const o of W.obs || []) if (o[4] !== 'yd' && o[4] !== 'ks' && inB(o[0], o[1], o[2] + 0.3, o[3] + 0.3, o[4] === 'keep' ? (o[3] > 9 ? 20 : 18) : 8)) return true;
  if (S.walk) for (const o of W.vob || []) if (o[4] === 'b' && inB(o[0], o[1], o[2] + 0.2, o[3] + 0.2, 7)) return true; // 1.36.10
  return false;
}
function siegeCamDist(tx, ty, tz, px, py, pz, dx, dy, dz, dist) {
  if (siegeCamIn(px, py, pz)) { px = tx; py = ty; pz = tz; } // omuz noktası duvara gömülüyse oyuncunun başından ölç
  const N = 16;
  for (let i = 1; i <= N; i++) {
    const d = dist * i / N;
    if (siegeCamIn(px + dx * d, py + dy * d, pz + dz * d)) return Math.max(0.6, d - dist / N - 0.25);
  }
  return dist;
}
function updateAimPoint(me, cx, cy, cz, dx, dy, dz, dist, ulist) {
  let best = 150;
  for (let t = dist + 0.8; t < 150; t += 0.7) {
    const x = cx + dx * t, y = cy + dy * t, z = cz + dz * t;
    if (y <= H(x, z)) { best = t; break; }
  }
  for (const u of ulist) {
    if (u.dead || u.team === me.team) continue;
    const uy = H(u.x, u.z) + (u.yOffset || 0) + (u.mounted ? 2.2 : 1.25);
    const vx = u.x - cx, vy = uy - cy, vz = u.z - cz, pr = vx * dx + vy * dy + vz * dz;
    if (pr < dist || pr >= best) continue;
    const ox = vx - dx * pr, oy = vy - dy * pr, oz = vz - dz * pr;
    if (ox * ox + oy * oy + oz * oz < 0.85) best = pr;
  }
  best = Math.min(best, 110); // 1.17: göğe bakınca nişan sonsuza kaçmaz
  const px = cx + dx * best, py = cy + dy * best, pz = cz + dz * best;
  const sx = me.x, sz = me.z, sy = H(sx, sz) + (me.yOffset || 0) + (me.mounted ? 2.4 : 1.55);
  aimYaw = Math.atan2(px - sx, pz - sz);
  // 1.36.1: ok nişangâhın gösterdiği yöne çıkar (otomatik balistik düzeltme yok: düşüşü oyuncu kestirir)
  aimPitch = lerp(aimPitch, clamp(Math.atan2(py - sy, Math.max(0.5, Math.hypot(px - sx, pz - sz))), -0.6, 1.1), 0.4);
}
function gatherInput() {
  const now = performance.now(), gdt = giT ? Math.min(0.05, (now - giT) / 1000) : 0; giT = now;
  let jx = 0, jy = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) jy += 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) jy -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) jx += 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) jx -= 1;
  const m = Math.hypot(jx, jy); if (m > 1) { jx /= m; jy /= m; }
  if (joy.x || joy.y) {
    jx = joy.x; jy = joy.y;
    if (ctlMode === 'follow') {
      // 1.9: tek parmak — çubuğun yanı askeri (ve kamerayı) döndürür, ileri-geri yürütür; bakış hep önüne
      const dz = v => Math.sign(v) * Math.max(0, Math.abs(v) - 0.14) / 0.86;
      const tx = dz(jx), ty = dz(jy);
      if (deployT <= 0) camYaw -= tx * (meMounted ? 1.7 : 2.2) * gdt;
      camPitch = lerp(camPitch, 0.16, Math.min(1, gdt * 1.5));
      jx = meMounted ? 0 : tx * 0.3; jy = meMounted ? Math.max(0, ty) : ty;
    }
  }
  const fx = Math.sin(camYaw), fz = Math.cos(camYaw), rx = -Math.cos(camYaw), rz = Math.sin(camYaw);
  input.mx = fx * jy + rx * jx; input.mz = fz * jy + rz * jx; input.aim = camYaw; input.block = blockHeld || keys.has('KeyQ'); blkMouse(); input.bd = input.block ? blkDir : 0;
  input.ay = aimYaw + trY; input.ap = aimPitch + trP; input.hold = atkHeld; // 1.36.1: yorulan kolun titremesi nişana biner
  if (deployT > 0) { input.mx = input.mz = 0; input.block = false; input.hold = false; } // 1.2: dizilişte herkes yerinde
}

let atkHeld = false; // 1.17: saldırı tuşu basılı mı (kılıç havada bekler, yay gerilir)
function doAttack(dir) { audio(); if (mode === 'client') send({ t: 'a', d: dir, h: atkHeld ? 1 : 0 }); else { inputs[0].atkReq = dir; inputs[0].hold = atkHeld; } }
function doMount() { if (mode === 'client') send({ t: 'm' }); else inputs[0].mountReq = true; }
function doAct() { audio(); if (innDoAct()) return; const wv = walkVenueAt(myUnitNow()); if (wv) { openVenue(wv.id); return; } if (mode === 'client') send({ t: 'x' }); else inputs[0].actReq = true; } // 1.36.4: Eylem (merdiven, kule, koçbaşı)
function doToggleShield() {
  if (mode === 'client') { if (wselOf(mySlot()) !== 'w2' && !(PL(mySlot()).eq || {}).k && !siegeState.arena) showToast('🛡️ Kalkanın yok: demirciden al ya da yağmada bul'); send({ t: 'kal' }); }
  else inputs[0].shReq = true; } // 1.80.0
function doToggleWeapon() { if (mode === 'client') send({ t: 'w' }); else inputs[0].wpnReq = true; }

function syncOrdersToNet() {
  if (mode === 'client') send({ t: 'ord', o: myOrd, hf: myHoldFire });
  else Object.assign(inputs[0], { ord: JSON.parse(JSON.stringify(myOrd)), holdFire: myHoldFire });
}

// ---------- 1.2: GRUP EMİRLERİ ----------
const GROUPS = ['inf', 'rng', 'cav'];
const GRP_N = { all: 'Herkes', inf: 'Piyade', rng: 'Okçular', cav: 'Atlılar' };
const CMD_ICON = { charge: '⚔️', follow: '🚩', line: '🛡️', hold: '📍', wall: '🧱', flank: '↪️', retreat: '🏳️' };
const CMD_TXT = { charge: 'hücuma geçin!', follow: 'beni takip edin!', line: 'önümde hat kurun!', hold: 'bu noktayı tutun!', wall: 'kalkan duvarı!', flank: 'kanattan dolanın!', retreat: 'geri çekilin!' };
const selGroups = () => myGroup === 'all' ? GROUPS : [myGroup];
function resetMyOrders() { myOrd = blankOrders(); myGroup = 'all'; myHoldFire = false; refreshCmdUI(); }
function myBattleUnits() { return mode === 'client' ? [...cUnits.values()] : units; }
const branchOf = u => u.role || (u.mounted ? 'cav' : (TROOP_TYPES[u.troopKey]?.branch || 'inf'));
// Bir gruba "şu noktayı tut" emri: f yönüne bakarak (verilmezse düşmana dönük)
function enemyFacing(x, z) {
  let sx = 0, sz = 0, n = 0;
  for (const u of myBattleUnits()) if (!u.dead && u.team === 1) { sx += u.x; sz += u.z; n++; }
  return n ? Math.atan2(sx / n - x, sz / n - z) : 0;
}
function orderHoldAt(x, z, f) {
  if (f === undefined) f = enemyFacing(x, z);
  const rx = Math.cos(f), rz = -Math.sin(f), fx = Math.sin(f), fz = Math.cos(f);
  const gs = selGroups();
  for (const g of gs) {
    const o = myOrd[g];
    let px = x, pz = z;
    // TÜMÜ seçiliyse: piyade cephede, okçu arkada, atlı kanatta
    if (gs.length > 1 && g === 'rng') { px -= fx * 6; pz -= fz * 6; }
    if (gs.length > 1 && g === 'cav') { px += rx * 14 - fx * 2; pz += rz * 14 - fz * 2; }
    const B = bfB() - 4;
    o.p = { x: r2(clamp(px, -B, B)), z: r2(clamp(pz, -B, B)) }; o.f = r2(f);
    if (o.c !== 'wall' || g !== 'inf') o.c = 'hold';
    o.s = ordSeq++;
  }
  refreshCmdUI(); syncOrdersToNet();
  showToast(`📍 ${GRP_N[myGroup]}: bu noktayı tutun!`);
}

function setSquadGroup(grp) {
  myGroup = grp;
  refreshCmdUI();
}

const cmdLbl = (n, ic, t) => (n !== '' ? '<i class="kn">' + n + '</i>' : '') + '<i class="ic">' + ic + '</i>' + t;
function refreshCmdUI() {
  document.querySelectorAll('.grp-btn').forEach(b => {
    const g = b.dataset.grp;
    b.classList.toggle('active', g === myGroup);
    b.innerHTML = GRP_N[g].toLocaleUpperCase('tr-TR') + (g === 'all' ? '' : ' <i class="ic">' + (CMD_ICON[myOrd[g].c] || '') + '</i>');
  });
  const gs = selGroups();
  document.querySelectorAll('.cmd-btn').forEach(b => {
    const c = b.dataset.cmd;
    if (c === 'holdfire') { b.innerHTML = cmdLbl(9, myHoldFire ? '🚫' : '🏹', myHoldFire ? 'ATEŞ KES' : 'ATEŞ'); b.classList.toggle('active', myHoldFire); return; }
    if (c === 'joint') { b.style.display = mode === 'solo' ? 'none' : ''; b.innerHTML = cmdLbl('', jointCmd ? '🤝' : '🧭', jointCmd ? 'ORTAK' : 'AYRI'); b.classList.toggle('active', !!jointCmd); return; }
    if (c === 'loose') { const l = gs.every(g => myOrd[g].l); b.innerHTML = cmdLbl(8, '↔️', l ? 'GEVŞEK' : 'SIK'); b.classList.toggle('active', l); return; }
    b.classList.toggle('active', gs.every(g => myOrd[g].c === c));
  });
}

// 1.3: savaştan çekilme iki basışla onaylanır
let wdAsk = 0;
function requestWithdraw() {
  if (deployT > 0 || gameState !== 'battle') return;
  if (innView) { innLeave(); return; } // 1.50.0: handayken ÇEKİL yalnız handan çıkarır
  if (siegeState.kt) { ktBit(); return; } // 2.5.0
  if (siegeState.walk) { if (mode === 'client') send({ t: 'wd' }); else startWithdraw(); return; }
  if (performance.now() - wdAsk > 3000) { wdAsk = performance.now(); showToast('🏃 Savaştan çekilmek için 3 sn içinde tekrar bas. (Moral −5, askerlerin kaçarken vurulabilir)'); return; }
  wdAsk = 0;
  if (mode === 'client') send({ t: 'wd' }); else startWithdraw();
}
function setSquadCommand(cmd) {
  if (cmd === 'withdraw') return requestWithdraw();
  if (cmd === 'joint') return toggleJoint();
  if (cmd === 'holdfire') {
    myHoldFire = !myHoldFire;
    showToast(myHoldFire ? '🚫 Okçular ateşi kesti!' : '🏹 Okçular ateş serbest!');
    refreshCmdUI(); syncOrdersToNet();
    return;
  }
  const gs = selGroups();
  if (cmd === 'loose') {
    const l = !gs.every(g => myOrd[g].l);
    for (const g of gs) myOrd[g].l = l ? 1 : 0;
    showToast(l ? '↔️ Gevşek düzen: aralar açıldı, oklar daha çok ıskalar.' : '↔️ Sık düzen: saflar sıklaştı.');
    refreshCmdUI(); syncOrdersToNet();
    return;
  }
  const me = myBattleUnits().find(u => u.id === myId);
  if (cmd === 'hold' || cmd === 'wall') {
    if (cmd === 'wall' && !gs.includes('inf')) { showToast('🧱 Kalkan duvarını yalnız piyade kurar.'); return; }
    if (gs.includes('inf')) myOrd.inf.c = cmd;
    // Piyade zaten bir noktayı tutuyorsa kalkan duvarını orada kurar
    if (cmd === 'wall' && myOrd.inf.p && gs.length === 1) {
      myOrd.inf.s = ordSeq++; refreshCmdUI(); syncOrdersToNet();
      showToast('🧱 Piyade: kalkan duvarı!'); return;
    }
    // Komutanın 3 m önü, baktığı yöne dönük
    if (me && !me.dead) { const f = me.aim ?? me.yaw ?? 0; orderHoldAt(me.x + Math.sin(f) * 3, me.z + Math.cos(f) * 3, f); }
    else { showToast('📍 Sağ üstteki haritaya dokunarak yer seç.'); return; }
    if (cmd === 'wall') showToast(`🧱 Piyade: kalkan duvarı!`);
    return;
  }
  // Kanattan dolanırken atlılar bir yandan, piyade öbür yandan gider
  const side = Math.random() < 0.5 ? 1 : -1;
  for (const g of gs) {
    const o = myOrd[g];
    o.c = cmd; o.s = ordSeq++;
    if (cmd === 'flank') o.sd = g === 'cav' ? side : -side;
  }
  showToast(`${CMD_ICON[cmd]} ${GRP_N[myGroup]}: ${CMD_TXT[cmd]}`);
  refreshCmdUI(); syncOrdersToNet();
}

// ---------- 1.2: SAVAŞ HARİTASI (dokun: seçili grup oraya gidip tutar) ----------
// 1.70.0: gezintide harita bütün yerleşkeyi gösterir; kuşatmada oyuncu avlunun içine ilerledikçe harita onunla kayar
const bmapWalk = () => siegeState.active && siegeState.walk && !siegeState.arena && !siegeState.koy && SG.poly; // 1.86.0: köyde şehrin haritası çizilmez
const BMAP_R = () => bmapWalk() ? Math.max(SG.BZ + 16, ...SG.poly.map(p => Math.abs(p[0]) * 2)) / 2 + 6 : siegeState.active ? 44 : BF.koy ? 62 : 76; // 1.56: meydan büyüdü
function BMAP_C() {
  if (bmapWalk()) return [0, (SG.BZ - 16) / 2 * (siegeState.sw || 1)];
  const u = siegeState.active && !siegeState.arena && myUnitNow(); if (!u) return [0, 0];
  const f = v => Math.sign(v) * Math.max(0, Math.abs(v) - 24); return [f(u.x), f(u.z)];
}
const DEP_Z = -14; // 1.56: dizilişte kendi yarımızın sınırı
function bmapToWorld(px, py, W) {
  const R = BMAP_R(), C = BMAP_C();
  // Harita kendi tarafımız altta olacak biçimde çizilir: yukarı = +z (düşman)
  return { x: C[0] - ((px / W) * 2 - 1) * R, z: C[1] - ((py / W) * 2 - 1) * R };
}
// 1.56: savaş haritasının arka planı: arazinin yüksekliği (her meydan için bir kez çizilir)
let bmapRel = null, bmapRelK = '';
function bmapRelief(W) {
  const k = BF.k + BF.se + (BF.koy || '') + '_' + BF.sd + '_' + W;
  if (bmapRelK === k && bmapRel) return bmapRel;
  const N = 40, c = document.createElement('canvas'); c.width = c.height = N;
  const x2 = c.getContext('2d'), hs = []; let lo = 1e9, hi = -1e9;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const w = bmapToWorld((i + 0.5) / N * W, (j + 0.5) / N * W, W), h = H(w.x, w.z), wet = bfWater(w.x, w.z), fo = bfForest(w.x, w.z);
    hs.push([h, wet, fo]); lo = Math.min(lo, h); hi = Math.max(hi, h);
  }
  hi = Math.max(hi, lo + 3);
  hs.forEach(([h, wet, fo], n) => {
    const f = (h - lo) / (hi - lo);
    x2.fillStyle = wet ? 'rgba(79,134,168,.8)' : fo ? 'rgba(34,70,30,.75)' : `rgba(${60 + f * 130 | 0},${85 + f * 95 | 0},${40 + f * 45 | 0},${(0.35 + f * 0.5).toFixed(2)})`;
    x2.fillRect(n % N, Math.floor(n / N), 1, 1);
  });
  bmapRel = c; bmapRelK = k; return c;
}
function renderBattleMap() {
  const c = $('bmap'); if (!c) return;
  const ctx = c.getContext('2d'), W = c.width, R = BMAP_R(), C = BMAP_C();
  const toM = (x, z) => [(-(x - C[0]) / R * 0.5 + 0.5) * W, (-(z - C[1]) / R * 0.5 + 0.5) * W];
  ctx.clearRect(0, 0, W, W);
  // Diziliş alanı (kendi yarımız)
  if (!siegeState.active) ctx.drawImage(bmapRelief(W), 0, 0, W, W); // 1.56: tepeler açık, çukurlar koyu
  if (deployT > 0) { ctx.fillStyle = 'rgba(99,179,237,.12)'; const [, y0] = toM(0, DEP_Z); ctx.fillRect(0, y0, W, W - y0); }
  if (siegeState.koy || BF.koy && !siegeState.active) { if (KOY) for (const o of KOY.obs) { // 1.86.0: köyün yapıları (döndürülmüş kutular), göl mavi
    ctx.fillStyle = o[8] ? 'rgba(203,170,120,.32)' : 'rgba(79,134,168,.55)'; ctx.beginPath();
    [[o[4], o[6]], [o[5], o[6]], [o[5], o[7]], [o[4], o[7]]].forEach(([a, b], i) => { const p = toM(o[0] + a * o[2] + b * o[3], o[1] - a * o[3] + b * o[2]); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); });
    ctx.fill();
  } }
  else if (siegeState.active && !siegeState.arena) { // 1.70.0: ön sur, yan ve iç surlar, yapılar
    const sw = siegeState.sw || 1, D = sgWallD(SG.city), ln = (a, b, e, f) => { const p = toM(a, b * sw), q = toM(e, f * sw); ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); };
    ctx.fillStyle = 'rgba(203,170,120,.28)';
    for (const o of [...SG.obs.filter(o => o[4] !== 'yd'), ...VENUES[SG.city ? 't' : 'c'].map(v => [v.x, v.z, v.hx, v.hz])]) { const p = toM(o[0] + o[2], o[1] * sw + o[3]), k = W / R; ctx.fillRect(p[0], p[1], o[2] * k, o[3] * k); }
    ctx.strokeStyle = 'rgba(216,178,90,.6)'; ctx.lineWidth = 3; ln(-SG.CW, SG.WZ, SG.CW, SG.WZ); for (const q of D.ws) ln(...q);
    ctx.lineWidth = 2; if (D.iw) for (const q of D.iw) ln(...q);
  } else if (siegeState.active) { ctx.strokeStyle = 'rgba(216,178,90,.6)'; ctx.lineWidth = 3; const [, y] = toM(0, 18 * (siegeState.sw || 1)); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  if (walkShow && walkTagsOn()) for (const v of walkVenues) { // 1.75.0: girilebilen yapılar
    const [mx, my] = toM(v.ex, v.ez * (siegeState.sw || 1)); mmMark(ctx, mx, my);
    ctx.font = '22px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const p = toM(v.x, v.z * (siegeState.sw || 1)); ctx.fillStyle = '#fff'; ctx.fillText(v.ic, p[0], p[1]);
  }
  const ms = mySlot();
  const COL = { inf: '#63b3ed', rng: '#68d391', cav: '#f6e05e' };
  for (const u of myBattleUnits()) {
    if (u.dead || (u.player < 0 && !innSeen(u))) continue;
    const [mx, my] = toM(u.x, u.z);
    if (u.boss) { ctx.fillStyle = '#fc8181'; ctx.strokeStyle = '#f6e05e'; ctx.lineWidth = 2; ctx.fillRect(mx - 4, my - 4, 8, 8); ctx.strokeRect(mx - 4, my - 4, 8, 8); continue; }
    if (u.rout) ctx.fillStyle = 'rgba(203,213,224,.45)'; // 1.3: kaçanlar soluk
    else if (u.team === 1) ctx.fillStyle = '#fc8181';
    else if (u.player >= 0) ctx.fillStyle = '#fff';
    else if (u.owner !== ms) ctx.fillStyle = 'rgba(160,174,192,.9)';
    else ctx.fillStyle = COL[branchOf(u) === 'rng' ? 'rng' : branchOf(u) === 'cav' ? 'cav' : 'inf'];
    const s = u.player >= 0 ? 7 : (u.mounted ? 5 : 4);
    ctx.fillRect(mx - s / 2, my - s / 2, s, s);
  }
  // Tutulan noktalar
  for (const g of GROUPS) {
    const o = myOrd[g];
    if (!o.p || (o.c !== 'hold' && o.c !== 'wall')) continue;
    const [mx, my] = toM(o.p.x, o.p.z);
    ctx.strokeStyle = COL[g]; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(mx, my, 7, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx - Math.sin(o.f) * 12, my - Math.cos(o.f) * 12); ctx.stroke();
  }
}
$('bmap').addEventListener('pointerdown', e => {
  e.preventDefault(); e.stopPropagation();
  if (!inBattle() || gameState === 'end') return;
  const r = e.currentTarget.getBoundingClientRect();
  const W = r.width;
  const p = bmapToWorld(e.clientX - r.left, e.clientY - r.top, W);
  // Dizilişte yalnız kendi yarımıza yerleşilir
  if (deployT > 0) p.z = Math.min(p.z, DEP_Z);
  orderHoldAt(p.x, p.z);
});
// 1.60.0: savaş planı kutusu açılır kapanır (seçim cihazda saklanır)
$('deployBox').classList.toggle('min', localStorage.getItem('sancak_dpmin') === '1');
$('btnDeployTog').onclick = () => { const m = $('deployBox').classList.toggle('min'); try { localStorage.setItem('sancak_dpmin', m ? '1' : '0'); } catch (e) { } };
$('btnDeployGo').onclick = () => {
  if (mode === 'client') send({ t: 'rdy' }); else inputs[0].rdy = true;
  $('btnDeployGo').disabled = true; $('btnDeployGo').textContent = '⏳ Müttefik bekleniyor…';
};

const inBattle = () => gameState === 'battle' || gameState === 'end';

addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
  keys.add(e.code);
  if (e.code === 'Escape' && escKapat()) return;
  if (gameState === 'world') {
    const PANELS = { KeyC: 'cmdModal', KeyI: 'cgModal', KeyP: 'partyModal', KeyL: 'clanModal', KeyK: 'kingModal', KeyJ: 'questModal', KeyN: 'encyModal' };
    const m = PANELS[e.code] && $(PANELS[e.code]); if (m && !m.classList.contains('hidden')) return pencereKapat(m.id);
  }
  if (gameState === 'world' && !document.querySelector('.screen:not(.hidden)')) {
    if (e.code === 'Space') { e.preventDefault(); toggleWait(); }
    if (e.code === 'KeyM') setMiniMap(document.body.classList.contains('mm-off'));
    // 1.8: Bannerlord kısayolları
    const HK = { KeyC: 'btnChar', KeyI: 'btnInv', KeyP: 'btnOpenParty', KeyL: 'btnClan', KeyK: 'btnKingdoms', KeyJ: 'btnQuest', KeyN: 'btnEncy' };
    if (HK[e.code]) $(HK[e.code]).click();
    if (e.code === 'Digit1') requestTime(0);
    if (e.code === 'Digit2') requestTime(1);
    if (e.code === 'Digit3') requestTime(2);
    if (e.code === 'Escape' && worldState.parties[mySlot()]?.inS) sendSettleAction(worldState.parties[mySlot()].inS - 1, 'exit');
  }
  if (inBattle()) {
    if (e.code === 'KeyF') { if (innView) doSit(); else doMount(); } // 1.50.0: handa F = otur / kalk
    if (e.code === 'KeyE' || e.code === 'KeyC') doAct(); // 1.47.14: Eylem masaüstünde E (C de çalışır)
    if (e.code === 'KeyZ') doToggleShield(); // 1.80.0: kalkanlı / iki elle
    if (e.code === 'KeyX') doToggleWeapon(); // 1.47.14: yay / yakın silah X'e geçti
    if (e.code === 'KeyR') doAttack(6);
    if (e.code === 'KeyV') setCamFar(!camFar);
    if (e.code === 'KeyH' && walkTagsOn()) setWalkShow(!walkShow); // 1.75.0
    const CMDK = { Digit1: 'charge', Digit2: 'follow', Digit3: 'line', Digit4: 'hold', Digit5: 'wall', Digit6: 'flank', Digit7: 'retreat', Digit8: 'loose', Digit9: 'holdfire', Digit0: 'withdraw' };
    if (CMDK[e.code]) setSquadCommand(CMDK[e.code]);
    if (e.code === 'KeyG') setSquadGroup({ all: 'inf', inf: 'rng', rng: 'cav', cav: 'all' }[myGroup]);
    if (e.code === 'Enter' && deployT > 0) $('btnDeployGo').click();
  }
});
addEventListener('keyup', e => keys.delete(e.code));

const cvs = renderer.domElement;
const raycaster = new THREE.Raycaster();
const ptrVec = new THREE.Vector2();

cvs.addEventListener('wheel', e => {
  if (gameState === 'world') {
    worldZoom = editMode ? clamp(worldZoom * (e.deltaY > 0 ? 1.15 : 1 / 1.15), zMin(), zMax()) : clamp(worldZoom + (e.deltaY > 0 ? 0.14 : -0.14), 0.7, 2.2);
  }
}, { passive: true });

const nextTs = t => t === 1 ? 2 : (t === 2 ? 4 : 1);
$('btnPause').onclick = () => requestTime(0);
$('btnPlay').onclick = () => requestTime(1);
$('btnFast').onclick = () => requestTime(2);

// 0.8.1: Harita kamerası döndürülebilir. Dokun = yürü, sürükle = döndür/eğ, iki parmak = yakınlaştır
let worldYaw = 0, worldTilt = 1.05;
const TILT_MIN = 0.16; // 1.33: ufka kadar eğilebilir
// 1.47: düzenleme modunda eğim = bakış açısı (radyan, 1.5 = tam kuş bakışı) ve yakınlaşma sınırları çok geniş
const zMin = () => editMode ? 0.25 : 0.7, zMax = () => editMode ? 70 : 2.2, tMin = () => editMode ? 0.15 : TILT_MIN, tMax = () => editMode ? 1.5 : 1.8;
const VIS_R = 105; // 1.29: savaş sisi — birliğinin görebildiği yarıçap (1.36.7: 70 → 105, %50 geniş)
const seesMap = (x, z) => { if (editMode) return true; const p = worldState.parties[mySlot()]; return !p || Math.hypot(x - p.x, z - p.z) < visR(); };
// 1.33: harita kaydırılınca kamera haritanın o noktasında durur (birlik yürüse de kaymaz): { x, z } dünya konumu
let camAt = null, camT = null;
function lookAtMap(x, z) { camAt = { x: clamp(x, -WORLD_HALF, WORLD_HALF), z: clamp(z, -WORLD_HALF, WORLD_HALF) }; }
const camGoal = () => { const p = worldState.parties[mySlot()]; return camAt || (p ? { x: p.x, z: p.z } : { x: 0, z: 0 }); };
const wPtr = new Map();
let wPinch = 0, wTwist = 0, wMidY = 0;
// 1.29: haritayı parmakla kaydır; görüntü parmağın altında kayar
function panMap(dx, dy) {
  const me = worldState.parties[mySlot()]; if (!me) return;
  const k = editMode ? 42 * worldZoom * 1.2 / innerHeight : 42 * worldZoom * 1.9 / innerHeight * (worldTilt < 0.6 ? 1.6 : 1);
  if (editMode) dy /= Math.max(0.35, Math.sin(worldTilt));
  const sy = Math.sin(worldYaw), cy = Math.cos(worldYaw);
  const o = { ...camGoal() };
  o.x += (-cy * dx - sy * dy) * k;
  o.z += (sy * dx - cy * dy) * k;
  lookAtMap(o.x, o.z);
  if (camT) { camT.x = camAt.x; camT.z = camAt.z; } // parmağın altında anında kayar
}
function worldTap(cx, cy) {
  if (editMode) return edTap(cx, cy);
  ptrVec.x = (cx / innerWidth) * 2 - 1;
  ptrVec.y = -(cy / innerHeight) * 2 + 1;
  raycaster.setFromCamera(ptrVec, camera);
  const pk = pickWorldParty(cx, cy);
  // 1.5: lorda dokununca yakınsa konuşma açılır, uzaksa birliğin yanına gider ve varınca açılır
  talkWant = 0; talkWantC = 0; talkWantH = 0;
  if (pk && pk.k === 'L') {
    const L = worldState.lords.find(l => l.id === pk.id), me = worldState.parties[mySlot()];
    if (L && me && (L.cu === mySlot() + 1 || Math.hypot(L.x - me.x, L.z - me.z) < 14)) return openTalk('L', L.id); // 1.83.0: kendi yoldaşına uzaktan da emir verilir
    talkWant = pk.id;
  }
  // 1.37: kervana dokununca yakınsa kervanbaşıyla konuşma açılır, uzaksa peşinden gider
  if (pk && pk.k === 'cv') {
    const cv = (worldState.caravans || []).find(c => c.id === pk.id), me = worldState.parties[mySlot()];
    if (cv && cv.owner === mySlot()) {
      const dest = SETTLEMENTS.find(s => s.id === cv.toId);
      const st = cv.atk ? '⚠️ Saldırı altında!' : cv.wait ? '⏳ Düşman yüzünden bekliyor' : `➡️ ${dest ? dest.name : ''} yönüne gidiyor`;
      showToast(`🐫 ${cv.name}: ${st} · ${caravanCargoText(cv)} · sermaye ${cv.cap || 0}🪙`);
      return;
    }
    if (cv && me && Math.hypot(cv.x - me.x, cv.z - me.z) < 14) return openTalk('C', cv.id);
    talkWantC = pk.id;
  }
  if (pk && pk.k === 'b') { // 1.68.0: ödül avcılarıyla konuşulur
    const b = worldState.bandits.find(x => x.id === pk.id), me = worldState.parties[mySlot()];
    if (b && b.hunt) { if (me && Math.hypot(b.x - me.x, b.z - me.z) < 14) return openTalk('H', b.id); talkWantH = b.id; }
  }
  if (pk) return requestFollow(pk.k, pk.id, pk.name);
  const hits = raycaster.intersectObjects(worldChunks.filter(c => c.g.visible).map(c => c.t), false);
  const st = pickSettlement(cx, cy, hits.length ? hits[0].point : null); // 1.40: yerleşkeye dokununca girişine yürür
  if (st) return goSettle(st);
  if (!hits.length) return;
  walkTo(clamp(hits[0].point.x, -WORLD_HALF, WORLD_HALF), clamp(hits[0].point.z, -WORLD_HALF, WORLD_HALF));
}
function walkTo(gx, gz, leg) {
  if (coopHold) { showToast('⏳ Ortağın gezintiden dönene kadar harita duruyor.'); return [worldState.parties[1].x, worldState.parties[1].z]; }
  if (!leg) { settleGo = null; if (uiSettle) closeSettle(); }
  [gx, gz] = dryPt(gx, gz); // 1.21: ırmağa tıklanırsa en yakın kıyıya gider
  if (mode === 'client') {
    worldState.parties[1].goalX = gx;
    worldState.parties[1].goalZ = gz;
    send({ t: 'move', x: r2(gx), z: r2(gz) });
  } else {
    const P0 = worldState.parties[0];
    if (P0.inS) exitSettlement(0);
    P0.fol = null; worldState.wait = 0;
    P0.tx = gx;
    P0.tz = gz;
  }
  return [mode === 'client' ? r2(gx) : gx, mode === 'client' ? r2(gz) : gz];
}
// 1.4: Bekle (boşluk tuşu) ve birliğe kilitlenme
function toggleWait() {
  if (gameState !== 'world') return;
  requestTime(worldState.flow ? 0 : 1);
}
// 1.8: Bannerlord gibi üç düğme: 0 durdur (birlik de durur), 1 normal, 2 hızlı (2×/4×)
function setTimeMode(slot, m) {
  const p = worldState.parties[slot];
  if (m === 0) { worldState.wait = 0; timeScale = 1; if (p && !p.inS) { p.tx = p.x; p.tz = p.z; p.fol = null; } }
  else if (m === 1) { worldState.wait = 1; timeScale = 1; }
  else { worldState.wait = 1; timeScale = timeScale === 2 ? 4 : 2; }
}
function requestTime(m) {
  if (gameState !== 'world') return;
  if (mode === 'client') send({ t: 'tm', m }); else setTimeMode(0, m);
}
function requestFollow(k, id, name) {
  settleGo = null; if (uiSettle) closeSettle();
  if (mode === 'client') send({ t: 'fol', k, id }); else setFollow(0, k, id);
  showToast(k === 'ho' ? `🔥 ${name}: sığınağa gidiyorsun. Varınca baskın kararı açılır.`
    : `🎯 ${name} hedeflendi: peşinden gidiyorsun.${k === 'L' ? ' Yanına varınca konuşursun.' : k === 'cv' ? ' Yanına varınca kervanbaşıyla konuşursun.' : talkWantH && k === 'b' ? ' Yanlarına varınca konuşursun.' : ''}`);
}
// ---------- 1.5: KONUŞMA PENCERESİ (lord / kral) ----------
let talkUI = null, talkWant = 0, talkWantC = 0, talkWantH = 0, talkSeen = 0, talkT = 0, talkSig = '';
function openTalk(kd, id) {
  talkUI = { kd, id }; talkSig = ''; if (kd === 'L' || kd === 'K' || kd === 'S') bardNow(7); // 1.74.0
  const tm = PL(mySlot()).tmsg; talkSeen = tm ? tm.n : 0;
  renderTalk();
  if (!talkUI) return;
  $('talkModal').classList.remove('hidden');
  if (kd === 'K' || kd === 'P' || kd === 'T' || kd === 'L' && !(lordById(id) || {}).cu) talkSend(kd, id, 'hi'); // 1.95.0: tanışma
  // 1.52.0: konuşulan kişinin portresi
  const L = (kd === 'L' || kd === 'P') && worldState.lords.find(l => l.id === id), cv = kd === 'C' && (worldState.caravans || []).find(c => c.id === id);
  talkPortrait('talkPic', kd === 'Y' ? yhPort(mySlot()) : kd === 'E' && atsK(id) ? tkSpec(atsK(id)) : kd === 'T' ? tkCr(id) ? kingSpec(id) : tkSpec(id) : kd === 'H' ? { k: 'st9', t: 'inf4', team: 1, seed: 5 } : kd === 'S' ? { k: 'casus', t: 'civ', seed: 23 } : kd === 'M' ? (SETTLEMENTS.find(s => s.id === id) || {}).type === 'village' ? { k: 'muhtar', t: 'civm', seed: 21 } : { k: 'gkom', t: 'inf4', seed: 9 } : kd === 'E' && ((PL(mySlot()).evQ || []).find(x => x.id === id) || {}).ty === 'dav' ? { k: 'muhtar', t: 'civm', seed: 21 } : kd === 'E' ? { k: 'ulak', t: 'civ', seed: 11 } : L ? lordSpec(L) : cv ? { k: 'cv' + (cv.k || 0), t: 'civ', seed: 7 + (cv.k || 0) * 4 } : kingSpec(id));
}
function closeTalk() { talkUI = null; $('talkModal').classList.add('hidden'); }
function sendTalk(a) {
  if (!talkUI) return;
  const { kd, id } = talkUI; talkUI.no = '';
  if (mode === 'client') send({ t: 'talk', kd, id, a }); else handleTalk(0, kd, id, a);
  setTimeout(renderTalk, 80);
}
function renderTalk() {
  if (!talkUI) return;
  const ms = mySlot(), ps = PL(ms), p = worldState.parties[ms];
  let tm = talkUI.no || (ps.tmsg && ps.tmsg.n > talkSeen && ps.tmsg.key === talkUI.kd + talkUI.id ? ps.tmsg.m : ''); // no: şart tutmayınca karşı tarafın cevabı
  const btn = [];
  let title, text, info = null, role = '', noBye = false;
  if (talkUI.kd === 'Y') { // 2.3.0: yan hikâye
    const v = yhView(ms); if (!v && !tm) return closeTalk();
    if (tm) [title, role] = talkUI.yt || ['📖 Yan hikâye', '']; else ({ title, role } = v);
    talkUI.yt = [title, role]; text = tm ? '' : v.text;
    if (v && (!tm || !v.son && title === v.title)) btn.push(...v.btn);
    noBye = !!v && v.son && !tm;
  } else if (talkUI.kd === 'T') { // 2.1.0: taht iddiacısı
    const v = tkView(ms, talkUI.id); if (!v && !tm) return closeTalk();
    ({ title, role, text, info } = v || { title: `👑 ${TK[talkUI.id].n}`, role: '', text: '', info: null }); btn.push(...(v ? v.btn : []));
    if (v && v.son && !talkUI.tac) { talkUI.tac = 1; talkPortrait('talkPic', kingSpec(talkUI.id)); } // tahta çıktı: portresinde taç
    if (v && v.son && !tm) return closeTalk();
  } else if (talkUI.kd === 'S') { // 1.55.0: casus raporu
    const s = SETTLEMENTS.find(x => x.id === talkUI.id);
    if (!s || !spyReady(ms, s)) { if (!tm) return closeTalk(); title = '🕵️ Casus'; role = ''; text = ''; }
    else { const v = spyTalkView(ms, s); ({ title, role, text } = v); btn.push(...v.btn); }
  } else if (talkUI.kd === 'M') { // 1.89.0: köy muhtarı ya da garnizon komutanı
    const s = SETTLEMENTS.find(x => x.id === talkUI.id); if (!elderOk(ms, s)) return closeTalk();
    const v = elderView(ms, s); ({ title, role, text, info } = v); btn.push(...v.btn);
  } else if (talkUI.kd === 'E') { // 1.54.0: olay ulağı
    const o = (ps.evQ || []).find(x => x.id === talkUI.id);
    if (!o) { if (!tm) return closeTalk(); [title, role] = talkUI.dv || ['📜 Ulak', 'Haber']; text = ''; }
    else { const v = evTalkView(ms, o); ({ title, role, text } = v); btn.push(...v.btn); noBye = true; if (o.ty === 'dav') talkUI.dv = [title, role]; }
  } else if (talkUI.kd === 'P') { // 1.53.0: esir lord
    const L = worldState.lords.find(l => l.id === talkUI.id);
    if (!L) return closeTalk();
    if (!L.pr || L.pr.o !== ms) { if (!tm) return closeTalk(); title = `⛓️ ${L.n}`; role = 'Eski esir'; text = ''; }
    else { const v = prisTalkView(ms, L); ({ title, role, text, info } = v); btn.push(...v.btn); noBye = L.pr.s < 0; }
  } else if (talkUI.kd === 'H') { // 1.68.0: ödül avcıları
    const b = worldState.bandits.find(x => x.id === talkUI.id);
    if (!b || b.dead) return closeTalk();
    title = `🎯 ${b.name}`; role = 'Ödül avcıları · tarafsız';
    info = [['Asker', b.count !== undefined ? b.count : partyCount(b)], ['Dostluk', ps.relHunters || 0]];
    text = `“${ps.relHunters > 0 ? 'Yeşilovalı dostumuz! Yolun açık olsun.' : 'Biz haydut avlarız, seninle işimiz yok. Ne istiyorsun?'}”`;
    btn.push(['💬 Yakında çete var mı?', 'chat', false], ['⚔️ Saldır', 'attack', false, 'btn danger']);
  } else if (talkUI.kd === 'L') {
    const L = worldState.lords.find(l => l.id === talkUI.id);
    if (!L || L.dead) return closeTalk();
    if (L.cu) { const v = cuTalkView(ms, L); ({ title, role, text, info } = v); btn.push(...v.btn); } else {
    const hostile = hostileLord(L, ms), own = L.k === 0, liege = !isNemesis(L) && L.k > 0 && (ps.sworn === L.k || ps.merc === L.k || rbAl(L.k)), emir = own || L.k === RB && rbCmd(ms); // 2.2.0: asi lord emrini dinler
    const r = lrel(ms, L.id), sur = L.inS && p.inS !== L.inS ? SETTLEMENTS.find(x => x.id === L.inS - 1) : null; // sur: lord surların ardında, sen dışarıdasın
    title = `🛡️ ${L.n}`; { const ld = landsOf(L).map(s => s.name).join(', '), vl = vilLands(L).length; role = `${L.k < 0 ? 'Bağımsız lord' : `Lord · ${KINGDOMS[L.k].n}`}${ld ? ` · ${ld} beyi` : ''}${vl ? ` · ${vl} köyü var` : ld || L.k < 0 ? '' : ' · toprağı yok'}${L.k > 0 && lordKr(L) <= SULK_KR ? ' · 😠 kralına küskün' : ''}${knLvl(ms, L.id) >= 3 ? ' · ' + perTag(L) : ''}`; }
    info = [['Krallık', `<span style="color:${txCol(ownerCol(L.k))}">${KINGDOMS[L.k].n}</span>`], ['Asker', L.count !== undefined ? L.count : partyCount(L)], ...(L.k === 0 ? [['Güç', '⚡' + L.power]] : []),
      ['İlişki', `<span style="color:${r < 0 ? 'var(--kir)' : r > 0 ? 'var(--green)' : 'inherit'}">${r > 0 ? '+' : ''}${r}</span>`], ...(bloody(ms) ? [['Görünüşün', '🩸 Kanlı']] : [])];
    text = '“' + (zyOn(ms) && !hostile ? r >= 0 ? 'Ziyafete hoş geldin! Gel, otur yanıma.' : 'Bu sofrada kılıç konuşmaz. Dinliyorum.' : isNemesis(L) ? 'Demek Yeşilova\'dan bir kişi sağ çıkmış. Bu hatayı bugün düzeltirim!' : hostile ? sur ? 'Surlarımın ardındayım. Ne diyeceksen oradan söyle!' : 'Yolumdan çekil, yoksa kılıçlarımız konuşur!' : bloody(ms) && !own ? 'Üstün başın kan içinde… Kısa keselim, ne istiyorsun?' : r >= 30 ? 'Hoş geldin dostum. Ne var ne yok?' : r < 0 ? 'Seni pek sevmem ama dinliyorum. Söyle.' : 'Selam komutan. Ne istiyorsun?') + '”';
    const gl = donGoldLeft(ms, L), tl = donTroopLeft(ms, L); // 1.81.0: bağış
    if (!hostile && talkUI.don) {
      btn.push(['🪙 Altın bağışla', 'dg', false, '', gl <= 0 ? { no: '“Bugün yeterince cömert davrandın. Yarın yine konuşuruz.”' } : ps.gold < DON_GOLD ? { no: `“${DON_GOLD} dinardan azı askerlerime yetmez; kesen de hafif görünüyor.”` } : { q: `“${DON_GOLD} dinar askerlerimin karnını doyurur. Bunu unutmam.”`, y: '🪙 Ver' }]);
      btn.push(['👥 Asker bağışla', '@don', false, '', tl <= 0 ? { no: '“Bugün verdiğin askerler yeter. Yarın yine konuşuruz.”' } : partyCount(p) <= 1 ? { no: '“Senin yanında asker mi kalmış ki?”' } : null]);
      btn.push(['↩️ Geri', '@back', false]);
    } else if (!hostile) {
      btn.push(['💬 Sohbet et', 'chat', false]);
      btn.push(['🎁 Bağış yap', '@bag', false]);
      if (!ps.spouse && L.k >= 0 && L.npc === undefined) btn.push(marryLab(ms, 'L', L.id));
      if (!own && L.k > 0) btn.push(...taskBtns(ms, 'L', L.id, '📜 Görev iste'));
      if (own || liege) btn.push(['🛡️ Asker iste', 'troops', false, '', own || r < 20 || talkCd(ms, 'T' + L.id) > 0 ? null : { q: '“Birkaç adam verebilirim. Ama her isteyişin dostluğumuzdan bir parça götürür.”', y: '🛡️ Askerleri al' }]);
      if (L.k >= 0) btn.push(['🐎 Birlikte sefere çık', 'march', false, '', own || liege || r >= 30 ? null : { no: '“Seni yanıma alacak kadar tanımıyorum. Önce dostluğunu görelim.”' }]);
      if (emir && !L.army) { // 1.33: lorduna kuşatma emri ver (en yakın 3 düşman kalesi/şehri)
        const tg = SETTLEMENTS.filter(x => x.type !== 'village' && lordCanAttack(L.k, x)).sort((a, b) => Math.hypot(a.x - L.x, a.z - L.z) - Math.hypot(b.x - L.x, b.z - L.z)).slice(0, 3);
        for (const x of tg) btn.push([`🏰 Kuşat: ${x.name}`, 'sg:' + x.id, false, '', L.st === 'siege' && L.tgt === x.id ? { no: own ? '“Zaten orayı kuşatıyorum, hükümdarım.”' : '“Zaten orayı kuşatıyorum, komutan.”' } : null]);
      }
      if (own && L.taz) btn.push(['🪙 Maaşını kes', 'tz0', false, '', { q: '“Verdiğin sözü geri mi alıyorsun? Bunu unutmam.”', y: '🪙 Maaşı kes' }]); // 1.99.0
      else if (tazOk(ms, L)) btn.push(['🪙 Maaş bağla', 'tz1', false, '', { q: `“Toprağım yok, hükümdarım. Mevsimde ${TAZ_DAY * SEASON_DAYS} dinar verirsen beklerim. Ama unutma: maaş toprağın yerini tutmaz.”`, y: '🪙 Kabul et' }]);
      if (own && worldState.realm && !ps.sworn) btn.push(L.npc !== undefined ? ['🔁 Beylikten al', 'dism', false, '', dismissErr(L) ? { no: dismissErr(L) } : null] : ['🚪 Krallıktan at', 'expel', false, 'btn danger', expelErr(L) ? { no: expelErr(L) } : null]); // 1.81.0
      if (!own && !liege) btn.push(['⚔️ Saldır', 'attack', false, 'btn danger']);
    } else if (sur) { // 1.89.0: surların ardındaki lorddan ancak teslim istenir
      if (sur.type !== 'village' && sur.owner === L.k && !sur.fief && playerCanSiege(ms, sur.owner)) btn.push([sur.type === 'city' ? '🏳️ Şehri teslim et' : '🏳️ Kaleyi teslim et', '@ik:yield', false, 'btn primary']);
    } else {
      btn.push(['💰 Haraç iste', 'tribute', false]);
      btn.push(['😠 Tehdit et', 'threat', false]);
      btn.push(['⚔️ Saldır', 'attack', false, 'btn danger']);
    }
    btn.push(...(talkUI.don ? [] : winBtns(ms, L))); // 1.49.0: lordu krallığına çek
    }
  } else if (talkUI.kd === 'C') { // 1.37: kervanbaşı — ticaret ya da pusu
    const cv = (worldState.caravans || []).find(c => c.id === talkUI.id);
    if (!cv || cv.dead) return closeTalk();
    const hostile = hostileToPlayer(cv.k, ms), own = cv.k === 0, liege = cv.k > 0 && (ps.sworn === cv.k || ps.merc === cv.k || rbAl(cv.k));
    const dest = SETTLEMENTS.find(s => s.id === cv.toId);
    title = `🐫 ${cv.name}`; role = 'Kervanbaşı';
    info = [['Krallık', `<span style="color:${txCol(ownerCol(cv.k))}">${KINGDOMS[cv.k].n}</span>`], ['Muhafız', cv.count !== undefined ? cv.count : partyCount(cv)], ['Mal', '💰' + (cv.goods || 0)]];
    text = `“${dest ? dest.name + ' yolundayız.' : 'Yoldayız.'} ${hostile ? 'Senin gibilerle alışverişimiz yok!' : 'Erzak satarız; yolumuzu kesme.'}”`;
    if (!hostile) {
      const cn = Math.min(15, cv.food || 0), cp = cvFoodP(ms);
      btn.push(['🍖 Erzak al', 'buy', false, '', cn < 5 ? { no: '“Satacak erzağımız kalmadı.”' } : ps.gold < cp ? { no: `“${cn} erzak ${cp} dinar eder; kesende o kadar yok.”` } : { q: `“${cn} erzak verebilirim, ${cp} dinara.”`, y: '🍖 Satın al' }]);
      if (!own && !liege) btn.push(['⚔️ Kervana pusu kur', 'attack', false, 'btn danger']);
    } else btn.push(['⚔️ Kervana saldır', 'attack', false, 'btn danger']);
  } else {
    const k = talkUI.id, seat = kingSeat(k);
    if (!seat || !KINGS[k]) return closeTalk();
    const op = kingOpinion(ms, k);
    title = `👑 ${KINGS[k].n}`; role = `${KINGDOMS[k].n} hükümdarı`;
    text = `“${op >= 20 ? 'Huzuruma hoş geldin. Seni dinliyorum.' : op < 0 ? 'Ne cüretle huzuruma çıkarsın? Çabuk söyle.' : 'Konuş, yabancı. Vaktim kısa.'}”`;
    info = [['Saray', seat.name], ['İlişki', (op > 0 ? '+' : '') + op], ...(knLvl(ms, KING_ID(k)) >= 3 ? [['Kişilik', huyAd(KING_ID(k))]] : []), ...(bloody(ms) ? [['Görünüşün', '🩸 Kanlı']] : [])];
    btn.push(['🙇 Saygılarını sun', 'chat', false]);
    if (!ps.spouse) btn.push(marryLab(ms, 'K', k)); // 1.55.0
    if (ps.sworn === k) {
      text += bkOf(ms) === k ? '\n⚔️ Onun başkomutanısın.' : '\n👑 Onun lordusun.';
      const hasSeat = fiefsOf(ms).some(f => f.type !== 'village');
      btn.push(['🏰 Kale tımarı iste', fiefSoft(ms, k) && !ikWait(ms, KING_ID(k)) ? '@ik:fief' : 'fief', false, '', hasSeat || clanRen() < FIEF_RENOWN || op < 15 ? null : { q: '“Bir kale az şey değil. Veririm, ama bu lütfumdan sonra uzun süre sadakatini görmek isterim.”', y: '🏰 Kabul et' }]);
      btn.push(['🏛️ Divana talep götür', '@ask', false]); // 1.99.0
      btn.push(...taskBtns(ms, 'K', k, '📜 Görev iste'));
      btn.push(['💔 Yeminden dön', 'renounce', false, 'btn danger']);
    } else if (ps.sworn) {
      text += `\nSen ${KINGDOMS[ps.sworn].n} lordusun; burada yalnızca misafirsin.`;
    } else {
      const ok = clanRen() >= VASSAL_RENOWN && op >= 0;
      if (!stTalkLab('K', k, ms)) btn.push(['👑 Diz çök ve yemin et', !ok && swearSoft(ms, k) ? '@ik:swear' : 'swear', false, 'btn primary', !ok && swearSoft(ms, k) && !ikWait(ms, KING_ID(k)) && !tkA() ? null : ok && !tkA() ? { q: `“Yemin edersen sana bir köy tımarı veririm. Paralı askerliğin biter, düşmanlarım senin de düşmanın olur.”`, y: '👑 Yemin et' } : tkA() ? { no: '“Bir taht davasının peşindesin. Önce onu bitir.”' } : { no: op < 0 ? '“Bana karşı kusurun varken mi? Önce gönlümü al.”' : `“Adını duymadım bile. ${VASSAL_RENOWN} ün topla, sonra huzuruma gel.”` }]);
      btn.push(...taskBtns(ms, 'K', k, '📜 Görev iste'));
    }
  }
  if (talkUI.kd === 'L') { const L = worldState.lords.find(l => l.id === talkUI.id); if (L && L.inS && p.inS !== L.inS) for (let i = btn.length - 1; i >= 0; i--) if (btn[i][1] === 'attack') btn.splice(i, 1); }
  { const sl = stTalkLab(talkUI.kd, talkUI.id, ms); if (sl && !talkUI.don) btn.unshift([sl, 'story', false, 'btn primary']); } // 1.68.0: hikâye
  if ((talkUI.kd === 'L' || talkUI.kd === 'K') && salHas(ms)) { // 2.0.0: salonda kılıç çekilmez; ziyafette kadeh ve barıştırma
    for (let i = btn.length - 1; i >= 0; i--) if (SAL_NO.test(btn[i][1])) btn.splice(i, 1);
    if (!talkUI.don) { btn.splice(1, 0, ...zyBtns(ms, talkUI.kd, talkUI.id)); if (talkUI.kd === 'L') text += zyFoeTxt(ms, talkUI.id); }
  }
  { // 1.89.0: açık görev teklifi ve bedelini karşı tarafın söylediği seçimler
    const gk = { L: 'L', K: 'K' }[talkUI.kd] || (talkUI.kd === 'M' ? (SETTLEMENTS.find(s => s.id === talkUI.id) || {}).type === 'village' ? 'v' : 's' : ''), D = talkUI.of;
    const ikId = talkUI.kd === 'K' ? KING_ID(talkUI.id) : talkUI.id;
    if (talkUI.yl && tm && !(lordById(talkUI.id) || {}).inS) { text = ''; btn.length = 0; } // kale teslim alındı
    else if (D) { text = D.q; btn.length = 0; btn.push([D.y || '✔️ Kabul et', '@yap', false, 'btn primary'], ['↩️ Vazgeç', '@vaz', false]); }
    else if (talkUI.ik) { text = ikText(ms, ikId, talkUI.ik, ikBase(ms, ikId, talkUI.ik)); tm = ''; btn.length = 0; noBye = false; btn.push(...ikBtns(talkUI.ik), ['↩️ Vazgeç', '@ikb', false]); } // 1.95.0: ikna yolları
    else if (gk && openOffer(ps, gk, talkUI.id)) { text = offerText(ps.tOf); tm = ''; btn.length = 0; btn.push(['✔️ Görevi kabul et', 'tok', false, 'btn primary'], ['✖️ Reddet', 'tno', false]); }
  }
  const full = text + (tm ? (text ? '\n\n' : '') + tm : '');
  const sig = title + full + JSON.stringify(btn) + JSON.stringify(info);
  if (sig === talkSig) return;
  talkSig = sig;
  const tt = title.match(/^(\S+)\s+(.*)$/) || ['', '', title]; // simge portrenin köşesine, ad altına
  $('talkFace').textContent = tt[1]; $('talkTitle').textContent = tt[2]; $('talkRole').textContent = role; $('talkWho').textContent = tt[2] + ':';
  $('talkText').textContent = full;
  $('talkInfo').innerHTML = info ? info.map(([a, b]) => `<div class="ti">${a}<b>${b}</b></div>`).join('') : '';
  const box = $('talkBtns'); box.innerHTML = '';
  const ask = { attack: 'Kılıçlar çekilecek; bundan dönüş yok.', renounce: 'Yeminden dönersen bütün tımarların krala döner ve bu krallıkla ilişkin düşer. Emin misin?' };
  const eski = () => { const t = PL(mySlot()).tmsg; talkSeen = t ? t.n : 0; }; // önceki cevap ekrandan kalkar
  for (const [l, a0, dis, cls, ek] of btn) {
    const b = document.createElement('button'); b.className = cls || 'btn'; b.textContent = l; b.disabled = !!dis;
    b.onclick = () => {
      let a = a0; const onayli = a === '@yap'; if (a === 'yh:') return openTalk('Y', 0); // 2.3.0
      if (a === '@vaz') { talkUI.of = null; eski(); return renderTalk(); }
      if (ek && ek.no) { talkUI.no = ek.no; return renderTalk(); }
      if (ek && ek.q) { talkUI.of = { q: ek.q, y: ek.y, a }; talkUI.no = ''; eski(); return renderTalk(); }
      if (onayli) { a = talkUI.of.a; talkUI.of = null; }
      if (a.startsWith('@ik:')) { talkUI.ik = a.slice(4); talkUI.no = ''; eski(); return renderTalk(); } // 1.95.0
      if (a === '@ikb') { talkUI.ik = ''; return renderTalk(); }
      if (a.startsWith('ik:')) talkUI.ik = '';
      if (a.startsWith('ik:yield')) talkUI.yl = 1;
      const tk = a !== 'attack' || isNemesis(lordById(talkUI.kd === 'L' ? talkUI.id : -1)) ? 0 : talkUI.kd === 'L' ? (worldState.lords.find(l => l.id === talkUI.id) || {}).k : talkUI.kd === 'C' ? ((worldState.caravans || []).find(c => c.id === talkUI.id) || {}).k : 0;
      if (a === 'later' && talkUI.kd === 'E') { evLater[talkUI.id] = (worldState.day || 0) + 3; sendTalk(a); closeTalk(); return showToast('⚖️ Görevler ekranından davaya dönebilirsin.'); } // 1.96.0
      if (a === '@ask') return openDivan(talkUI.id, 1); // 1.99.0: divan
      if (a === '@dvn') { const o = (PL(mySlot()).evQ || []).find(x => x.id === talkUI.id), k = o ? o.k : dvnMyK(mySlot()); sendTalk('no'); return openDivan(k); }
      if (a === '@tku') { const i = TK[talkUI.id].i; closeTalk(); return cuOpen(i); } // 2.2.0
      if (a === '@tkg') { const i = TK[talkUI.id].i; closeTalk(); return cgOpen(i); } // 2.1.0
      if (a === '@cu' || a === '@cg' || a === '@ctk' || a === '@ccl' || a.startsWith('@co:')) return cuTalkDo(a); // 1.83.0
      if (a === '@bag' || a === '@back') { talkUI.don = a === '@bag'; talkUI.no = ''; eski(); return renderTalk(); }
      if (a === 'dg') talkUI.don = false; // teşekkürü ana menüde okunur
      if (a === '@don') { const L = lordById(talkUI.id); closeTalk(); return gwOpen({ m: 'don', L }); } // 1.81.0
      const TL = a === 'dism' || a === 'expel' ? lordById(talkUI.id) : null;
      const q = TL ? (a === 'dism' ? dismissQ(TL) : expelQ(TL)) : tk > 0 && (hasAlly(tk) || hasPact(tk)) ? pactWarn(tk) : tk > 0 && !worldState.kw[tk] && !hostileToPlayer(tk, mySlot()) ? `Bu saldırı ${KINGDOMS[tk].n} ile savaş demek. Emin misin?` : onayli ? '' : ask[a];
      const go = () => { if (!talkUI) return; sendTalk(a); if (a === 'attack' || a === 'march' || a === 'dism' || a === 'expel') closeTalk(); };
      if (q) onay(q, go, a === 'attack' ? { t: '⚔️ Saldırı', y: 'Saldır', d: 1 } : {}); else go(); };
    box.appendChild(b);
  }
  xGoster('talkModal', !noBye);
  if (noBye) return; // esir kararı verilmeden pencere kapanmaz
  const bye = document.createElement('button'); bye.className = 'btn'; bye.textContent = (talkUI.kd === 'P' || talkUI.kd === 'E') && !btn.length ? 'Tamam' : '🚶 Ayrıl'; bye.onclick = closeTalk; box.appendChild(bye);
}
const _pv = new THREE.Vector3();
function pickWorldParty(cx, cy) {
  let best = null, bd = 34;
  const test = (x, z, k, id, name) => {
    _pv.set(x, HW(x, z) + 1.5, z).project(camera);
    if (_pv.z > 1) return;
    const sx = (_pv.x + 1) / 2 * innerWidth, sy = (1 - _pv.y) / 2 * innerHeight, d = Math.hypot(sx - cx, sy - cy);
    if (d < bd) { bd = d; best = { k, id, name }; }
  };
  for (const L of worldState.lords) if (!L.dead && !L.inS && seesMap(L.x, L.z)) test(L.x, L.z, 'L', L.id, L.n);
  for (const b of worldState.bandits) if (!b.dead && !b.hid && (seesMap(b.x, b.z) || stMark('b', b))) test(b.x, b.z, 'b', b.id, b.name);
  for (const c of worldState.caravans || []) if (!c.dead && (seesMap(c.x, c.z) || stMark('cv', c))) test(c.x, c.z, 'cv', c.id, c.name); // 1.37
  for (const [sl, t] of kesList()) test(t.x, t.z, 'ke', sl, 'Eşlik ettiğin kervan'); // 1.97.0
  for (const h of worldState.hideouts || []) if (h.discovered && !h.cleared) test(h.x, h.z, 'ho', h.id, h.name); // 1.38: yalnız keşfedilmiş kamp
  return best;
}
cvs.addEventListener('pointerdown', e => {
  if (gameState === 'world') {
    audio();
    wPtr.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false, btn: e.button });
    try { cvs.setPointerCapture(e.pointerId); } catch (err) { }
    if (wPtr.size === 2) {
      const [a, b] = [...wPtr.values()];
      wPinch = Math.hypot(a.x - b.x, a.y - b.y); wTwist = Math.atan2(b.y - a.y, b.x - a.x); wMidY = (a.y + b.y) / 2;
      for (const p of wPtr.values()) p.moved = true;
    }
    return;
  }
  if (birdDeploy()) { // 1.56: kuş bakışı diziliş: sürükle = kaydır, dokun = seçili grubu oraya diz · 1.60.0: iki parmak / sağ tuş döndürür, yatırır, yakınlaştırır
    dPtrs.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, mv: false, btn: e.button });
    try { cvs.setPointerCapture(e.pointerId); } catch (err) { }
    if (dPtrs.size === 2) { const [a, b] = [...dPtrs.values()]; dPinch = Math.hypot(a.x - b.x, a.y - b.y); dTwist = Math.atan2(b.y - a.y, b.x - a.x); dMidY = (a.y + b.y) / 2; for (const q of dPtrs.values()) q.mv = true; }
    return;
  }
  if (!isTouch && gameState === 'battle' && document.pointerLockElement !== cvs) {
    cvs.requestPointerLock?.();
  }
});
cvs.addEventListener('pointermove', e => {
  const p = wPtr.get(e.pointerId);
  if (!p || gameState !== 'world') return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y;
  p.x = e.clientX; p.y = e.clientY;
  if (wPtr.size >= 2) {
    const [a, b] = [...wPtr.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (wPinch > 0 && d > 0) worldZoom = clamp(worldZoom * wPinch / d, zMin(), zMax());
    wPinch = d;
    const tw = Math.atan2(b.y - a.y, b.x - a.x);
    let da = tw - wTwist; if (da > Math.PI) da -= TAU; if (da < -Math.PI) da += TAU;
    worldYaw += da; wTwist = tw; // 1.33: harita parmaklarla aynı yöne döner
    const my = (a.y + b.y) / 2; worldTilt = clamp(worldTilt + (my - wMidY) * 0.006, tMin(), tMax()); wMidY = my; // iki parmak yukarı = ufka bak
    return;
  }
  if (!p.moved && Math.hypot(e.clientX - p.sx, e.clientY - p.sy) > 10) p.moved = true;
  if (p.moved) {
    if (p.btn === 2 || p.btn === 1) { // fare: sağ ya da orta tuş döndürür ve eğer
      worldYaw -= dx * 0.008;
      worldTilt = clamp(worldTilt + dy * 0.004, tMin(), tMax());
    } else panMap(dx, dy);
  }
});
const wPtrUp = e => {
  const p = wPtr.get(e.pointerId);
  if (!p) return;
  wPtr.delete(e.pointerId);
  if (wPtr.size < 2) wPinch = 0;
  if (gameState === 'world' && e.type === 'pointerup' && !p.moved && p.btn === 0) worldTap(e.clientX, e.clientY);
};
cvs.addEventListener('pointerup', wPtrUp);
// 1.56: KUŞ BAKIŞI DİZİLİŞ — kamera ordunun üstünde; ekranı sürükleyerek kaydır, araziye dokunarak grubu yerleştir
// 1.60.0: kamera serbest: hedef nokta (x, z) çevresinde döner (yaw), yatar (pit) ve uzaklaşır (d)
let depCam = { x: 0, z: -22, yaw: 0, pit: 0.6, d: 72 }, depOn = 0;
const dPtrs = new Map(); let dPinch = 0, dTwist = 0, dMidY = 0;
const depClamp = () => { depCam.x = clamp(depCam.x, -75, 75); depCam.z = clamp(depCam.z, -75, 75); depCam.d = clamp(depCam.d, 28, 120); depCam.pit = clamp(depCam.pit, 0.3, 1.25); };
const birdDeploy = () => gameState === 'battle' && deployT > 0 && !siegeState.active && !(typeof innView !== 'undefined' && innView);
cvs.addEventListener('pointermove', e => {
  const p = dPtrs.get(e.pointerId);
  if (!p || !birdDeploy()) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y;
  p.x = e.clientX; p.y = e.clientY;
  if (dPtrs.size >= 2) { // iki parmak: kıstır = yakınlaş, çevir = döndür, birlikte yukarı-aşağı = yatır
    const [a, b] = [...dPtrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
    if (dPinch > 0 && d > 0) depCam.d *= dPinch / d;
    dPinch = d;
    const tw = Math.atan2(b.y - a.y, b.x - a.x); let da = tw - dTwist; if (da > Math.PI) da -= TAU; if (da < -Math.PI) da += TAU;
    depCam.yaw += da; dTwist = tw;
    const my = (a.y + b.y) / 2; depCam.pit += (my - dMidY) * 0.005; dMidY = my;
    depClamp(); return;
  }
  if (!p.mv && Math.hypot(e.clientX - p.sx, e.clientY - p.sy) > 9) p.mv = true;
  if (!p.mv) return;
  if (p.btn === 2 || p.btn === 1) { depCam.yaw -= dx * 0.008; depCam.pit += dy * 0.004; depClamp(); return; } // fare: sağ / orta tuş döndürür ve yatırır
  const k = depCam.d * 1.5 / Math.max(320, innerHeight), fx = Math.sin(depCam.yaw), fz = Math.cos(depCam.yaw); // sürükle: meydanı kaydır (kameranın baktığı yöne göre)
  depCam.x += (dx * fz + dy * fx) * k; depCam.z += (-dx * fx + dy * fz) * k; depClamp();
});
cvs.addEventListener('wheel', e => { if (!birdDeploy()) return; depCam.d *= 1 + Math.sign(e.deltaY) * 0.1; depClamp(); }, { passive: true });
function depUp(e) {
  const p = dPtrs.get(e.pointerId); if (!p) return;
  dPtrs.delete(e.pointerId); if (dPtrs.size < 2) dPinch = 0;
  if (p.mv || p.btn !== 0 || dPtrs.size || !birdDeploy() || !terrainMesh) return;
  const r = cvs.getBoundingClientRect(), rc = new THREE.Raycaster();
  rc.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
  const hit = rc.intersectObject(terrainMesh, false)[0];
  if (!hit) return;
  orderHoldAt(hit.point.x, Math.min(hit.point.z, DEP_Z));
}
cvs.addEventListener('pointerup', depUp);
cvs.addEventListener('pointercancel', e => { dPtrs.delete(e.pointerId); if (dPtrs.size < 2) dPinch = 0; });
cvs.addEventListener('pointercancel', wPtrUp);
cvs.addEventListener('contextmenu', e => { if (gameState === 'world' || birdDeploy()) e.preventDefault(); });
document.body.classList.toggle('is-touch', !!isTouch);
$('btnCamFocus').onclick = () => { worldYaw = 0; worldTilt = 1.05; worldZoom = 1; camAt = null; }; // 1.8: kamerayı birliğine odakla

// 1.78.0: fare oyuna kilitliyken bir pencere açılırsa imleç geri gelir (Esc'ye gerek kalmaz); pencereler kapanınca yeniden gizlenir
let lockBack = false;
function stepCursor() {
  if (isTouch) return;
  const lk = document.pointerLockElement === cvs;
  if (!lk && !lockBack) return;
  const open = !!document.querySelector('.screen:not(.hidden)');
  if (lk && open) { lockBack = true; atkHeld = false; blockHeld = false; document.exitPointerLock(); }
  else if (!lk && !open) {
    lockBack = false;
    if (gameState === 'battle' && !birdDeploy() && document.hasFocus()) try { const p = cvs.requestPointerLock?.(); if (p && p.catch) p.catch(() => { }); } catch (e) { } // olmazsa sahneye bir tık yeter
  } else if (lk) lockBack = false;
}
addEventListener('mousemove', e => {
  if (document.pointerLockElement !== cvs) return;
  camYaw -= e.movementX * 0.0025 * lookK;
  camPitch = clamp(camPitch + e.movementY * 0.002 * lookK, -0.95, 1.1);
  rdx += e.movementX; rdy += e.movementY;
});
addEventListener('mousedown', e => {
  if (document.pointerLockElement !== cvs || gameState !== 'battle') return;
  if (e.button === 0) {
    let dir = 5;
    if (Math.hypot(rdx, rdy) > 4) dir = Math.abs(rdy) > Math.abs(rdx) ? (rdy < 0 ? 1 : 4) : (rdx > 0 ? 2 : 3);
    atkHeld = true; doAttack(dir);
  } else if (e.button === 2) blockHeld = true;
});
addEventListener('mouseup', e => { if (e.button === 2) blockHeld = false; if (e.button === 0) atkHeld = false; });
addEventListener('contextmenu', e => e.preventDefault());

// Dokunmatik Kontroller
const jz = $('joyZone'), jEl = $('joy'), knob = $('knob');
let joyPid = null, jox = 0, joy0 = 0;
jz.addEventListener('pointerdown', e => {
  audio(); joyPid = e.pointerId; jz.setPointerCapture(e.pointerId);
  jox = e.clientX; joy0 = e.clientY;
  jEl.style.display = 'block'; jEl.style.left = jox + 'px'; jEl.style.top = joy0 + 'px'; knob.style.transform = '';
});
jz.addEventListener('pointermove', e => {
  if (e.pointerId !== joyPid) return;
  let dx = e.clientX - jox, dy = e.clientY - joy0;
  const m = Math.hypot(dx, dy), R = 46;
  if (m > R) { dx *= R / m; dy *= R / m; }
  knob.style.transform = `translate(${dx}px,${dy}px)`; joy.x = dx / R; joy.y = -dy / R;
});
const joyEnd = e => { if (e.pointerId !== joyPid) return; joyPid = null; joy.x = joy.y = 0; jEl.style.display = 'none'; };
jz.addEventListener('pointerup', joyEnd); jz.addEventListener('pointercancel', joyEnd);

// 1.9: kontrol şeması ve kamera seçimi (hatırlanır)
function setCtlMode(m) {
  ctlMode = m; localStorage.setItem('sancak-ctl', m);
  document.body.classList.toggle('ctl-dual', isTouch && m === 'dual');
  document.body.classList.toggle('ctl-follow', isTouch && m === 'follow');
  $('bCtl').textContent = m === 'dual' ? '✌️' : '☝️';
  $('btnCtl').textContent = '🎮 Mobil kontrol: ' + (m === 'dual' ? 'İki parmak' : 'Tek parmak');
}
function setCamFar(on) {
  camFar = !!on; localStorage.setItem('sancak-cam', camFar ? '1' : '0');
  $('bCam').textContent = camFar ? '🔭' : '🎥';
  $('btnCamMode').textContent = '🎥 Savaş kamerası: ' + (camFar ? 'Uzak' : 'Yakın');
}
function setTempo(t) {
  tempo = t; try { localStorage.setItem('sancak-tempo', t); } catch (e) { }
  $('btnTempo').textContent = 'Savaş temposu: ' + TEMPO[t][0];
}
function setLook(k) {
  lookK = clamp(k, 0.4, 2); try { localStorage.setItem('sancak-look', String(lookK)); } catch (e) { }
  $('lookSens').value = Math.round(lookK * 100); $('lookVal').textContent = '%' + Math.round(lookK * 100);
}
$('lookSens').oninput = () => setLook(+$('lookSens').value / 100);
// 1.45: ısı ayarları — kalite, kare sınırı, yüksek performans tercihi (hatırlanır)
const QKEYS = ['d', 'o', 'y', 'u'], QNOTE = { d: 'gölgesiz, düşük çözünürlük', o: 'sade gölge, düşük çözünürlük', y: 'sade gölge, orta çözünürlük', u: 'yumuşak gölge, en keskin görüntü (en çok ısınır)' };
function perfLabels() {
  $('btnQual').textContent = '✨ Kalite: ' + QUALITY[qual].n;
  $('btnFps').textContent = '🔋 Güç tasarrufu: ' + (fpsCap ? fpsCap + ' FPS' : 'Sınırsız');
  $('btnHp').textContent = '⚡ Yüksek performans modu: ' + (hpPref ? 'Açık' : 'Kapalı') + (hpWant !== hpPref ? ' (yeniden açınca)' : '');
  $('perfNote').textContent = QNOTE[qual] + '. Telefon çok ısınıyorsa kaliteyi ve kare sınırını düşür.';
}
let hpWant = hpPref;
function setQuality(q) { lsSet('sancak-q', q); applyQuality(q, true); perfLabels(); }
function setFpsCap(c) { fpsCap = c; lsSet('sancak-fps', String(c)); perfLabels(); }
$('btnQual').onclick = () => { setQuality(QKEYS[(QKEYS.indexOf(qual) + 1) % 4]); showToast('✨ Kalite: ' + QUALITY[qual].n); };
$('btnTema').onclick = () => setTema(!TEMA.a); setTema(TEMA.a); // 1.85.0
$('btnFps').onclick = () => { setFpsCap({ 60: 30, 30: 0, 0: 60 }[fpsCap]); showToast('🔋 ' + (fpsCap ? fpsCap + ' FPS sınırı' : 'Kare sınırı yok (ısınabilir)')); };
$('btnHp').onclick = () => { hpWant = !hpWant; lsSet('sancak-hp', hpWant ? '1' : '0'); perfLabels(); showToast(hpWant === hpPref ? '⚡ Değişmedi' : '⚡ Oyunu kapatıp yeniden açınca geçerli olur'); };
setCtlMode(ctlMode); setCamFar(camFar); setTempo(tempo); setLook(lookK); perfLabels();
// 1.23: ayarlar ekranı — açılış ekranından ve oyun menüsünden açılır
const openSettings = () => { zorRender(); $('setScreen').classList.remove('hidden'); };
$('zorBtns').querySelectorAll('button').forEach(b => { b.onclick = () => { zorSet(b.dataset.z); zorRender(); }; }); // 2.3.0
$('btnSettings').onclick = openSettings;
$('btnGmSettings').onclick = openSettings;
$('btnTempo').onclick = () => {
  const n = { n: 'u', u: 'h', h: 'n' }[tempo]; setTempo(n);
  showToast(TEMPO[n][0] + ': ' + TEMPO[n][2] + (mode === 'client' ? ' (ortak oyunda ev sahibinin ayarı geçerli)' : ''));
};
$('btnCtl').classList.toggle('hidden', !isTouch);
$('btnCtl').onclick = () => setCtlMode(ctlMode === 'dual' ? 'follow' : 'dual');
$('btnCamMode').onclick = () => setCamFar(!camFar);
$('bCam').addEventListener('pointerdown', e => { e.stopPropagation(); setCamFar(!camFar); showToast(camFar ? '🔭 Uzak kamera' : '🎥 Yakın kamera'); });
$('bCtl').addEventListener('pointerdown', e => {
  e.stopPropagation(); setCtlMode(ctlMode === 'dual' ? 'follow' : 'dual');
  showToast(ctlMode === 'dual' ? '✌️ İki parmak: sol çubuk yürür, sağı kaydır bak' : '☝️ Tek parmak: sol çubuk yürütür ve döndürür');
});

const lz = $('lookZone'); let lookPid = null, lx0 = 0, ly0 = 0;
lz.addEventListener('pointerdown', e => { lookPid = e.pointerId; lz.setPointerCapture(e.pointerId); lx0 = e.clientX; ly0 = e.clientY; });
lz.addEventListener('pointermove', e => {
  if (e.pointerId !== lookPid) return;
  camYaw -= (e.clientX - lx0) * 0.006 * lookK;
  camPitch = clamp(camPitch + (e.clientY - ly0) * 0.004 * lookK, -0.95, 1.1);
  lx0 = e.clientX; ly0 = e.clientY;
});
const lookEnd = e => { if (e.pointerId === lookPid) lookPid = null; };
lz.addEventListener('pointerup', lookEnd); lz.addEventListener('pointercancel', lookEnd);

const bAtk = $('bAtk'); let ax0 = 0, ay0 = 0;
// 1.17: basılı tut — kılıç havada bekler, yay gerilir; bırakınca vurur / atar
// 1.18: saldırı düğmesi aynı zamanda bakış alanıdır — parmağı kaydırmak kamerayı (nişanı) döndürür.
// Vuruş yönü, basıştan sonraki ilk kaydırmadan seçilir (masaüstünde farenin son hareketi gibi); kaydırma yoksa sırayla.
let atkStarted = false, atkTmr = 0, apx = 0, apy = 0, atkPid = null;
const swipeDir = (dx, dy) => Math.hypot(dx, dy) > 12 ? (Math.abs(dy) > Math.abs(dx) ? (dy < 0 ? 1 : 4) : (dx > 0 ? 2 : 3)) : 5;
bAtk.addEventListener('pointerdown', e => {
  e.stopPropagation(); bAtk.setPointerCapture(e.pointerId); atkPid = e.pointerId;
  ax0 = apx = e.clientX; ay0 = apy = e.clientY; bAtk.classList.add('on');
  atkHeld = true; atkStarted = false; clearTimeout(atkTmr);
  const me = myBattleUnits().find(u => u.id === myId);
  if (me && me.rangedMode) { atkStarted = true; doAttack(5); }
  else atkTmr = setTimeout(() => { if (atkHeld && !atkStarted) { atkStarted = true; doAttack(swipeDir(apx - ax0, apy - ay0)); } }, 130);
});
bAtk.addEventListener('pointermove', e => {
  if (e.pointerId !== atkPid || !atkHeld) return;
  camYaw -= (e.clientX - apx) * 0.006 * lookK;
  camPitch = clamp(camPitch + (e.clientY - apy) * 0.004 * lookK, -0.95, 1.1);
  apx = e.clientX; apy = e.clientY;
});
const atkUp = e => {
  if (e.pointerId !== atkPid) return;
  bAtk.classList.remove('on'); clearTimeout(atkTmr); atkHeld = false; atkPid = null;
  if (!atkStarted && e.type === 'pointerup') doAttack(swipeDir(e.clientX - ax0, e.clientY - ay0));
  atkStarted = false;
};
bAtk.addEventListener('pointerup', atkUp);
bAtk.addEventListener('pointercancel', atkUp);

// Blok tuşu: 20a-yonlu-blok.js
$('bMnt').addEventListener('pointerdown', e => { e.stopPropagation(); doMount(); });
$('bWpn').addEventListener('pointerdown', e => { e.stopPropagation(); doToggleWeapon(); });
$('bSh').addEventListener('pointerdown', e => { e.stopPropagation(); doToggleShield(); });
$('bBash').addEventListener('pointerdown', e => { e.stopPropagation(); doAttack(6); });
$('bAct').addEventListener('pointerdown', e => { e.stopPropagation(); doAct(); });

document.querySelectorAll('.grp-btn').forEach(btn => btn.addEventListener('click', () => setSquadGroup(btn.dataset.grp)));
document.querySelectorAll('.cmd-btn').forEach(btn => btn.addEventListener('click', () => setSquadCommand(btn.dataset.cmd)));

