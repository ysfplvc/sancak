// ---------- 1.63.0: AVLU DÜZENLEYİCİ (yalnız geliştirici, masaüstü) ----------
// Şehir ya da kale gezintisinde "🛠️ Avlu düzenle" düğmesi (ya da F9): kuş bakışı kamera; yapıları, mekânları ve eşyaları
// sürükle, döndür, sil, ekle; sur ölçülerini değiştir. "Kaydet" düzeni bu bilgisayarda saklar (AVLU_KEY).
// "Dışa aktar" dosyası (sancak-avlu.json) koda işlenince (02y DEFAULT_AVLU) düzen herkes için varsayılan olur.
// Düzenlenmiş avluda kasabalıların yürüyüş ağı kendiliğinden kurulur (sgAutoGraph).

// Geliştirici kilidi: gizli bağlantı (?gelistirici=...) bir kez açılınca bu tarayıcı hatırlar; ?gelistirici=kapat kilidi kapatır
(async () => {
  const q = new URLSearchParams(location.search).get('gelistirici'); if (q === null) return;
  history.replaceState(null, '', location.pathname);
  try {
    if (q === 'kapat') { localStorage.removeItem('sancak_dev'); if (DEV) location.reload(); return; }
    const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(q)))].map(b => b.toString(16).padStart(2, '0')).join('');
    if (h === DEV_HASH) { localStorage.setItem('sancak_dev', DEV_HASH); if (!DEV) location.reload(); else showToast('🛠️ Geliştirici modu zaten açık.'); }
  } catch (e) { }
})();

// --- Kendiliğinden kurulan yürüyüş ağı ---
// Avlu 6 m'lik bir ızgaraya bölünür; engellere 1 m'den yakın olmayan noktalar düğüm, aralarındaki engelsiz düz yollar kenar olur.
// Kapı önleri ve mekân girişleri de düğümdür. Dış kapıdan ulaşılamayan parçalar atılır.
function sgAutoGraph(city) {
  const W = SG, ck = city ? 't' : 'c', B = [];
  const add = (x, z, hx, hz) => B.push([x - hx, x + hx, z - hz, z + hz]);
  for (const o of W.obs) { if (o[4] === 'yd') continue; const e = o[4] === 'keep' ? 1.5 : o[4] === 'ks' ? 0.3 : 0.65; add(o[0], o[1], o[2] + e, o[3] + e); }
  for (const o of W.props) add(o[0], o[1], o[2], o[3]);
  for (const v of VENUES[ck]) add(v.x, v.z, v.hx + (v.id === 'arena' ? 0.3 : 0), v.hz + (v.id === 'arena' ? 0.3 : 0));
  for (let i = 0; i < W.stx.length; i++) { const q = sgSt(i); B.push([Math.min(q.xb, q.xt) - 0.5, Math.max(q.xb, q.xt) + 1.4, q.z0 - 0.5, q.z1]); }
  for (const [xb, xt, z] of W.istx) B.push([Math.min(xb, xt) - 0.5, Math.max(xb, xt) + 1.4, z + 1, z + 3]);
  for (const t of W.itw) add(t[0], t[1], 1.75, 2);
  if (W.ig) for (const g of [-4.35, 4.35]) add(W.ig[0] + g, W.ig[1], 1.65, 2);
  const free = (x, z, c) => {
    if (z < W.WZ + W.WT + c || !sgInside(x, z, W.WT + c)) return false; // 1.64.0: sur çokgeninin içinde
    for (const s of W.isegs) { const rx = x - s.a[0], rz = z - s.a[1], t = rx * s.d[0] + rz * s.d[1]; if (t > -c && t < s.L + c && Math.abs(rx * s.n[0] + rz * s.n[1]) < 1.7 + c) return false; } // iç sur
    for (const T of W.tt || []) if (twIn(T, x, z, c)) return false;
    for (const s of W.sst || []) if (s) { const [k, r] = s.loc(x, z); if (k > -0.5 - c && k < s.L + 1.4 + c && r > 0 && r < W.WT + 2.3 + c) return false; } // 1.72.0
    for (const b of B) if (x > b[0] - c && x < b[1] + c && z > b[2] - c && z < b[3] + c) return false;
    return true;
  };
  const segFree = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 0.5)); for (let i = 1; i < n; i++) { const t = i / n; if (!free(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0.6)) return false; } return true; };
  const S = 6, xs = W.poly.map(p => p[0]), z0 = W.WZ + W.WT + 3, n = [];
  for (let x = Math.ceil(Math.min(...xs) / S) * S; x <= Math.max(...xs); x += S) for (let z = z0; z < W.BZ - 2; z += S) if (free(x, z, 1.0)) n.push([x, z]);
  const extra = [[0, z0]]; if (W.ig) extra.push([W.ig[0], W.ig[1] - 3.4], [W.ig[0], W.ig[1]], [W.ig[0], W.ig[1] + 3.4]);
  for (const v of VENUES[ck]) extra.push([v.ex, v.ez]);
  const rd = sgWallD(city).rd; // 1.70.0: çizilmiş yollar da yürüyüş ağına girer (dar sokaklar ızgaraya denk gelmeyebilir)
  if (rd) for (const q of [...(rd.c || []), ...(rd.m || [])]) { const P = sgRoadLine(q).P; for (let i = 0; i < P.length - 1; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], k = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / S)); for (let j = 0; j < k; j++) extra.push([ax + (bx - ax) * j / k, az + (bz - az) * j / k]); } extra.push(P[P.length - 1]); }
  for (const p of extra) if (free(p[0], p[1], 0.6) && !n.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 2.4)) n.push(p);
  const e = [], adj = n.map(() => []);
  for (let a = 0; a < n.length; a++) for (let b = a + 1; b < n.length; b++) {
    const d = Math.hypot(n[a][0] - n[b][0], n[a][1] - n[b][1]); if (d > S * 1.45 || !segFree(n[a], n[b])) continue;
    e.push([a, b]); adj[a].push(b); adj[b].push(a);
  }
  let st = 0, bd = 1e9; n.forEach((p, i) => { const d = Math.hypot(p[0], p[1] - z0); if (d < bd) { bd = d; st = i; } });
  const keep = new Int32Array(n.length).fill(-1), q = [st]; keep[st] = 0;
  for (let h = 0; h < q.length; h++) for (const j of adj[q[h]]) if (keep[j] < 0) { keep[j] = 0; q.push(j); }
  const map = new Int32Array(n.length).fill(-1), N = []; n.forEach((p, i) => { if (keep[i] === 0) { map[i] = N.length; N.push(p); } });
  return { n: N, e: e.filter(([a, b]) => map[a] >= 0 && map[b] >= 0).map(([a, b]) => [map[a], map[b]]), auto: 1 };
}
// a'dan b'ye en kısa düğüm dizisi (a hariç)
function sgPath(G, a, b) {
  if (a === b || !G.n[b]) return [];
  const prev = new Int32Array(G.n.length).fill(-1), q = [a]; prev[a] = a;
  for (let h = 0; h < q.length && prev[b] < 0; h++) for (const j of G.adj[q[h]]) if (prev[j] < 0) { prev[j] = q[h]; q.push(j); }
  if (prev[b] < 0) return [];
  const p = []; for (let k = b; k !== a; k = prev[k]) p.push(k); return p.reverse();
}

// --- Düzenleyici ---
var AED = { on: false };
const AED_OBS_TR = { House_Single: '🏠 Ev', House_L_2Story: '🏘️ Konak (L)', House_Row_3x: '🏘️ Sıra ev', House_Stone_Leanto: '🏡 Sundurmalı taş ev', House_Stone_Dormer: '🏡 Çatı pencereli taş ev', City_Barracks: '🛡️ Kışla', City_Stable: '🐎 Ahır', City_Stable_Large: '🐎 Büyük ahır', City_Stable_Open: '🐴 Açık ahır', City_Training_Yard: '🎯 Talim alanı', City_Training_Yard_Large: '🎯 Büyük talim alanı', keep: '🏯 Donjon / iç hisar', well: '🪣 Kuyu' };
const AED_PROP_TR = { b: '🛢️ Fıçılar', c: '📦 Sandıklar', cart: '🛒 Araba', h: '🌾 Saman (eski)', F: '⛲ Çeşme', L: '🏮 Fener direği', ban: '🚩 Sancak', bra: '🔥 Mangal', hay: '🌾 Saman balyası', wag: '🚚 İkmal arabası', arm: '⚔️ Silah sergisi', grd: '🚧 Barikat', hit: '🐴 At bağlama direği', fw: '🪵 Odun rafı', ta: '🌳 Ağaç', tc: '🌲 Çam' };
const AED_WALL_TR = { t: '🏰 Kule', ts: '🏰 Küçük kule', b: '🗼 Ön burç', s: '🪜 Ön sur merdiveni', w: '🪜 Yan / arka sur merdiveni', i: '🪜 İç sur merdiveni', g: '🧱 Sur duvarı', e: '📍 Duvar ucu', h: '🧱 İç sur duvarı', f: '📍 İç sur ucu', q: '🚪 İç kapı', u: '🏰 İç sur kulesi' };
// duvar türleri: g/e dış sur duvarı ve ucu, h/f iç sur duvarı ve ucu
const aedWL = k => k === 'g' || k === 'e' ? AED.d.ws : AED.d.iw;
const aedIsBody = k => k === 'g' || k === 'h', aedIsEnd = k => k === 'e' || k === 'f';
const aedFixZ = it => it.k === 's' || (it.k === 't' && AED.d.tw[it.i][4] === 'b'); // yalnız ön sur boyunca kayanlar
const aedRC = new THREE.Raycaster(), aedNdc = new THREE.Vector2(), aedPl = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), aedHit = new THREE.Vector3();
const aedSnap = v => Math.round(v * 2) / 2;
function aedGround(cx, cy) {
  aedNdc.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1); aedRC.setFromCamera(aedNdc, camera);
  if (!aedRC.ray.intersectPlane(aedPl, aedHit)) return null;
  return { x: aedHit.x, z: aedHit.z * (siegeState.sw || 1) };
}
function aedCamera() {
  scene.fog.near = 5000; scene.fog.far = 9000; // 1.71.0: düzenlerken sis yok (kapanınca gezinti baştan kurulur, hava geri gelir)
  const c = AED.cam, sw = siegeState.sw || 1, cp = Math.cos(c.pit), fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
  camera.position.set(c.x - fx * cp * c.d, Math.sin(c.pit) * c.d, (c.z - fz * cp * c.d) * sw);
  camera.lookAt(c.x, 0, c.z * sw);
  if (Math.abs(camera.fov - 50) > 0.05) { camera.fov = 50; camera.updateProjectionMatrix(); }
  return { tx: c.x, ty: 0, tz: c.z * sw };
}
// düzenleyicideki listeyi şu anki yerleşimden doldurur
function aedFromCurrent() {
  const ck = AED.ck, city = AED.city;
  sgDims(city);
  AED.d = JSON.parse(JSON.stringify(sgWallD(city))); AED.d.sst = AED.d.sst || [];
  AED.o = sgObsList(SG_OBS[ck]).map(a => a.slice());
  const V = AVLU[ck] && AVLU[ck].v; AED.v = {};
  for (const v of VENUES[ck]) AED.v[v.id] = [v.x, v.z, (V && V[v.id] && V[v.id][2]) || 0];
  AED.p = (SG.propL || SG_PROPS[ck]).map(([x, z, ty, ry]) => [x, z, ty, ry || 0]);
}
function aedOpen() {
  const S = siegeState;
  if (!DEV || !DESKTOP || AED.on) return;
  if (mode !== 'solo' || gameState !== 'battle' || !S.walk || S.arena) return showToast('Avlu düzenleyici yalnız tek kişilik şehir ya da kale gezintisinde açılır.');
  if (document.pointerLockElement) document.exitPointerLock();
  AED.city = !!SG.city; AED.ck = AED.city ? 't' : 'c';
  AED.sid = worldState.activeEncounter && worldState.activeEncounter.targetId;
  aedFromCurrent();
  Object.assign(AED, { on: true, sel: null, drag: null, pan: null, rot: null, dirty: false, hist: [], redo: [], last: null });
  const xs = SG.poly.map(p => p[0]), zs = SG.poly.map(p => p[1]), w = Math.max(...xs) - Math.min(...xs), h = Math.max(...zs) - Math.min(...zs);
  AED.cam = { x: (Math.max(...xs) + Math.min(...xs)) / 2, z: (Math.max(...zs) + Math.min(...zs)) / 2, d: Math.max(w, h * 1.3) * 0.95, yaw: 0, pit: 1.15 };
  aedBuildUI(); aedApply();
  showToast('🛠️ Avlu düzenleyici: sol tık seç ve sürükle · R döndür · Del sil · sağ tık sürükle kamerayı döndürür', 5000);
}
// düzenleyicideki listeyi sahneye uygular: yerleşim, surlar, mekânlar, yürüyüş ağı; çakışmalar hesaplanır
function aedApply() {
  const ck = AED.ck, city = AED.city;
  AVLU[ck] = { d: AED.d, o: AED.o, v: AED.v, p: AED.p };
  aedRecord();
  sgLayoutApply(ck); sgVenuesApply(ck);
  sgRebuildWalls(city); buildWalkVenues(city);
  const G = sgAutoGraph(city); G.adj = G.n.map(() => []); for (const [a, b] of G.e) { G.adj[a].push(b); G.adj[b].push(a); }
  AED.graph = G;
  for (const u of units) if (u.gph) {
    let bi = 0, bd = 1e9; G.n.forEach(([x, z], i) => { const d = Math.hypot(x - u.x, z - u.z); if (d < bd) { bd = d; bi = i; } });
    Object.assign(u, { gph: G, gt: bi, gp: -1, path: null });
  }
  AED.conf = aedConflicts();
  aedLines(); aedInfo();
}
// 1.66: geri al / yinele. Her değişiklikten önceki düzen bir yığında saklanır (en çok 100 adım)
const aedSnapState = () => JSON.stringify({ d: AED.d, o: AED.o, v: AED.v, p: AED.p });
function aedRecord() {
  const cur = aedSnapState();
  if (AED.last && cur !== AED.last) { AED.hist.push(AED.last); if (AED.hist.length > 100) AED.hist.shift(); AED.redo = []; }
  AED.last = cur; aedUndoBtns();
}
function aedUndoBtns() { const u = $('aedUndo'), r = $('aedRedo'); if (u) u.disabled = !AED.hist.length; if (r) r.disabled = !AED.redo.length; }
function aedRestore(from, to, msg) {
  if (AED.drag) return;
  if (!from.length) return showToast(msg[1]);
  to.push(AED.last); const st = JSON.parse(from.pop());
  Object.assign(AED, { d: st.d, o: st.o, v: st.v, p: st.p, sel: null, dirty: true });
  AED.last = aedSnapState(); // aedApply yeni adım saymasın
  aedApply(); aedSyncInputs(); showToast(msg[0]);
}
const aedUndo = () => aedRestore(AED.hist, AED.redo, ['↶ Geri alındı.', 'Geri alınacak bir şey yok.']);
const aedRedo = () => aedRestore(AED.redo, AED.hist, ['↷ Yinelendi.', 'Yinelenecek bir şey yok.']);
// --- Öğeler: o yapı, v mekân, p eşya, t kule/burç, s ön sur merdiveni, i iç sur merdiveni, g/e sur duvarı/ucu, h/f iç sur duvarı/ucu, q iç kapı, u iç sur kulesi. Kutular [ortaX, ortaZ, yarıX, yarıZ] ---
const aedTwBox = (x, z, t) => t[4] === 'b' ? [x, SG.WZ - SG.WT - 1.8, t[2] / 2, t[3] / 2] : [x, z, t[2] / 2, t[3] / 2];
function aedStBox(xb, xt, inner) {
  const dir = Math.sign(xt - xb) || 1, e = xt + dir * 0.9, x0 = Math.min(xb, e), x1 = Math.max(xb, e), z0 = inner !== undefined ? inner + 1 : SG.WZ + SG.WT;
  return [(x0 + x1) / 2, z0 + 1, (x1 - x0) / 2, 1];
}
function aedSstBox(q) { // öbür sur merdiveni: sura oturmuş hâlinin kutusu
  const S = sgSstFit(q); if (!S) return [q[0], q[1], 1, 1]; const P = [S.at(0, SG.WT), S.at(S.L + 0.9, SG.WT), S.at(0, SG.WT + 2), S.at(S.L + 0.9, SG.WT + 2)], X = P.map(p => p[0]), Z = P.map(p => p[1]);
  const x0 = Math.min(...X), x1 = Math.max(...X), z0 = Math.min(...Z), z1 = Math.max(...Z); return [(x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2];
}
function aedItems() {
  const out = [], d = AED.d;
  SG.obs.forEach((o, i) => o[4] !== 'ks' && out.push({ k: 'o', i, b: [o[0], o[1], o[2], o[3]] }));
  VENUES[AED.ck].forEach(v => out.push({ k: 'v', id: v.id, b: [v.x, v.z, v.hx, v.hz] }));
  SG.props.forEach((b, i) => out.push({ k: 'p', i, b: b.slice(0, 4) }));
  d.tw.forEach((t, i) => out.push({ k: 't', i, b: aedTwBox(t[0], t[1], t) }));
  d.st.forEach((q, i) => out.push({ k: 's', i, b: aedStBox(q[0], q[1]) }));
  (d.sst || []).forEach((q, i) => out.push({ k: 'w', i, b: aedSstBox(q) })); // 1.72.0
  if (AED.city) {
    d.ist.forEach((q, i) => out.push({ k: 'i', i, b: aedStBox(q[0], q[1], q[2]) }));
    d.itw.forEach((t, i) => out.push({ k: 'u', i, b: [t[0], t[1], 1.45, 1.7] }));
    if (d.ig) out.push({ k: 'q', i: 0, b: [d.ig[0], d.ig[1], 5.65, 1.7] });
  }
  for (const [g, e, m] of AED.city ? [['h', 'f', 1], ['g', 'e', SG.WT]] : [['g', 'e', SG.WT]]) {
    const L = aedWL(g);
    L.forEach((q, i) => out.push({ k: e, i: i * 2, b: [q[0], q[1], 1.3, 1.3] }, { k: e, i: i * 2 + 1, b: [q[2], q[3], 1.3, 1.3] }));
    L.forEach((q, i) => out.push({ k: g, i, b: [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2, Math.abs(q[2] - q[0]) / 2 + m, Math.abs(q[3] - q[1]) / 2 + m] }));
  }
  return out;
}
const aedSame = (a, b) => a && b && a.k === b.k && (a.k === 'v' ? a.id === b.id : a.i === b.i);
function aedName(it) {
  if (it.k === 'o') { const k = AED.o[it.i][0]; return AED_OBS_TR[k] || k; }
  if (it.k === 'v') { const v = VENUES[AED.ck].find(q => q.id === it.id); return '🏛️ ' + (v ? v.n : it.id); }
  if (it.k === 'p') return AED_PROP_TR[AED.p[it.i][2]] || AED.p[it.i][2];
  if (it.k === 't') return AED.d.tw[it.i][4] === 'b' ? AED_WALL_TR.b : AED_WALL_TR.t;
  return AED_WALL_TR[it.k];
}
function aedPos(it) {
  const d = AED.d;
  if (it.k === 'o') return [AED.o[it.i][1], AED.o[it.i][2], AED.o[it.i][3]];
  if (it.k === 'v') return [AED.v[it.id][0], AED.v[it.id][1], (AED.v[it.id][2] || 0) * Math.PI / 2];
  if (it.k === 'p') return [AED.p[it.i][0], AED.p[it.i][1], AED.p[it.i][3]];
  if (it.k === 't') { const t = d.tw[it.i]; return [t[0], t[4] === 'b' ? SG.WZ - SG.WT - 1.8 : t[1], 0]; }
  if (it.k === 's') return [d.st[it.i][0], SG.WZ + SG.WT + 1, 0];
  if (it.k === 'i') return [d.ist[it.i][0], d.ist[it.i][2] + 2, 0];
  if (it.k === 'w') { const q = d.sst[it.i]; return [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2, 0]; }
  if (it.k === 'q') return [d.ig[0], d.ig[1], 0];
  if (it.k === 'u') return [d.itw[it.i][0], d.itw[it.i][1], 0];
  if (aedIsEnd(it.k)) { const q = aedWL(it.k)[it.i >> 1], o = (it.i & 1) * 2; return [q[o], q[o + 1], 0]; }
  const q = aedWL(it.k)[it.i]; return [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2, Math.atan2(q[3] - q[1], q[2] - q[0])];
}
// sürüklenen duvar ucu yakındaki başka bir duvar ucuna ya da ön surun köşesine yapışır (2 m)
function aedSnapEnd(it, x, z) {
  const d = AED.d, own = it.i >> 1, L = aedWL(it.k), C = it.k === 'e' ? [[-d.CW, SG.WZ], [d.CW, SG.WZ]] : d.ig ? [[d.ig[0] - 4.2, d.ig[1]], [d.ig[0] + 4.2, d.ig[1]]] : []; // iç sur ucu iç kapının kulelerine de yapışır
  const me = L[own].slice((it.i & 1) * 2, (it.i & 1) * 2 + 2);
  L.forEach((q, i) => { if (i !== own) for (const k of [0, 2]) if (Math.hypot(q[k] - me[0], q[k + 1] - me[1]) > 0.05) C.push([q[k], q[k + 1]]); });
  let b = null, bd = 2; for (const c of C) { const dd = Math.hypot(c[0] - x, c[1] - z); if (dd < bd) { bd = dd; b = c; } }
  return b ? [b[0], b[1]] : [x, z];
}
// iç sur merdiveni, 2 m yakınındaki yatay iç sur duvarına yaslanır
function aedStSnap(z) { let b = z, bd = 2; for (const q of AED.d.iw) if (Math.abs(q[1] - q[3]) < 0.05 && Math.abs(q[1] - z) < bd) { bd = Math.abs(q[1] - z); b = q[1]; } return b; }
function aedSetPos(it, x, z, r) {
  const d = AED.d;
  if (it.k === 'o') { const a = AED.o[it.i]; a[1] = x; a[2] = z; a[3] = r; }
  else if (it.k === 'v') AED.v[it.id] = [x, z, ((Math.round(r / (Math.PI / 2)) % 4) + 4) % 4];
  else if (it.k === 'p') { const a = AED.p[it.i]; a[0] = x; a[1] = z; a[3] = r; }
  else if (it.k === 't') { const t = d.tw[it.i]; t[0] = x; if (t[4] !== 'b') t[1] = z; }
  else if (it.k === 's') { const q = d.st[it.i]; d.st[it.i] = [x, q[1] + x - q[0]]; }
  else if (it.k === 'w') { const q = d.sst[it.i], mx = x - (q[0] + q[2]) / 2, mz = z - (q[1] + q[3]) / 2, S = sgSstFit([q[0] + mx, q[1] + mz, q[2] + mx, q[3] + mz]), e = S && S.at(S.L, 0); if (S) d.sst[it.i] = [...S.a, ...e].map(v => +v.toFixed(2)); }
  else if (it.k === 'i') { const q = d.ist[it.i]; d.ist[it.i] = [x, q[1] + x - q[0], aedStSnap(z - 2)]; }
  else if (it.k === 'q') { d.ig = [x, Math.max(z, SG.WZ + 8)]; d.IZ = d.ig[1]; }
  else if (it.k === 'u') d.itw[it.i] = [x, z];
  else if (aedIsEnd(it.k)) { // birleşik uçlar (aynı noktadaki öbür duvar uçları) birlikte gider
    const L = aedWL(it.k), q = L[it.i >> 1], o = (it.i & 1) * 2, p = aedSnapEnd(it, x, z), ox = q[o], oz = q[o + 1];
    for (const w of L) for (const k of [0, 2]) if (w !== q && Math.hypot(w[k] - ox, w[k + 1] - oz) < 0.05) { w[k] = p[0]; w[k + 1] = p[1]; }
    q[o] = p[0]; q[o + 1] = p[1];
  }
  else { const q = aedWL(it.k)[it.i], dx = x - (q[0] + q[2]) / 2, dz = z - (q[1] + q[3]) / 2; q[0] += dx; q[2] += dx; q[1] += dz; q[3] += dz; }
}
function aedBox(it, x, z, r) {
  const d = AED.d;
  if (it.k === 'o') { const o = sgObsBuild([[AED.o[it.i][0], x, z, r]], AED.city)[0]; return [o[0], o[1], o[2], o[3]]; }
  if (it.k === 'v') { const v = VENUES_BASE[AED.ck].find(q => q.id === it.id), odd = Math.round(r / (Math.PI / 2)) & 1; return [x, z, odd ? v.hz : v.hx, odd ? v.hx : v.hz]; }
  if (it.k === 'p') return sgPropBox(x, z, AED.p[it.i][2], r).slice(0, 4);
  if (it.k === 't') return aedTwBox(x, z, d.tw[it.i]);
  if (it.k === 's') { const q = d.st[it.i]; return aedStBox(x, q[1] + x - q[0]); }
  if (it.k === 'w') { const q = d.sst[it.i], mx = x - (q[0] + q[2]) / 2, mz = z - (q[1] + q[3]) / 2; return aedSstBox([q[0] + mx, q[1] + mz, q[2] + mx, q[3] + mz]); }
  if (it.k === 'i') { const q = d.ist[it.i]; return aedStBox(x, q[1] + x - q[0], aedStSnap(z - 2)); }
  if (it.k === 'q') return [x, z, 5.65, 1.7];
  if (it.k === 'u') return [x, z, 1.45, 1.7];
  if (aedIsEnd(it.k)) { const p = aedSnapEnd(it, x, z); return [p[0], p[1], 1.3, 1.3]; }
  const q = aedWL(it.k)[it.i], m = it.k === 'h' ? 1 : SG.WT; return [x, z, Math.abs(q[2] - q[0]) / 2 + m, Math.abs(q[3] - q[1]) / 2 + m];
}
// kapı önleri ve iç sur: üstlerine bir şey konunca uyarılır
function aedStatic() {
  const W = SG, R = [[-3.5, 3.5, W.WZ, W.WZ + W.WT + 5, 'kapının önü']];
  if (W.ig) R.push([W.ig[0] - 3.5, W.ig[0] + 3.5, W.ig[1] - 5, W.ig[1] + 5, 'iç kapının önü']);
  return R;
}
// kutu bir sur kenarının gövdesine değiyor mu (ayrık eksenler)
function aedBandHit(b, s, w = SG.WT) {
  const [x, z, hx, hz] = b, cx = s.a[0] + s.d[0] * s.L / 2, cz = s.a[1] + s.d[1] * s.L / 2;
  for (const [ux, uz] of [[1, 0], [0, 1], s.d, s.n]) {
    const ra = hx * Math.abs(ux) + hz * Math.abs(uz), rb = s.L / 2 * Math.abs(s.d[0] * ux + s.d[1] * uz) + w * Math.abs(s.n[0] * ux + s.n[1] * uz);
    if (Math.abs((x - cx) * ux + (z - cz) * uz) >= ra + rb - 0.02) return false;
  }
  return true;
}
const aedOver = (a, b) => Math.abs(a[0] - b[0]) < a[2] + b[2] - 0.02 && Math.abs(a[1] - b[1]) < a[3] + b[3] - 0.02;
// '' = sorun yok; yoksa çakışmanın kısa açıklaması (uyarıdır, engel değil)
function aedConf(it, b, list) {
  if (aedIsEnd(it.k) || aedIsBody(it.k)) return '';
  const wallish = 'tsiquw'.includes(it.k);
  if (!wallish && !sgPolyIn(b[0], b[1])) return 'surların dışında';
  if (!wallish) for (const s of SG.segs) if (aedBandHit(b, s)) return 'surla çakışıyor';
  if (!wallish) for (const s of SG.isegs) if (aedBandHit(b, s, 1)) return 'iç surla çakışıyor';
  if (it.k === 'w' && !AED.drag && !(SG.sst[it.i] && SG.sst[it.i].ok)) return 'tepesi bir kuleye denk geliyor, sur yoluna çıkmaz';
  if (it.k === 'i' && !AED.drag && SG.istOk[it.i] === false) return 'tepesi bir iç sur duvarına değmiyor';
  for (const r of aedStatic()) if (it.k !== 'q' && aedOver(b, [(r[0] + r[1]) / 2, (r[2] + r[3]) / 2, (r[1] - r[0]) / 2, (r[3] - r[2]) / 2])) return r[4] + ' ile çakışıyor';
  for (const q of list || aedItems()) if (!aedIsEnd(q.k) && !aedIsBody(q.k) && !aedSame(q, it) && aedOver(b, q.b)) return aedName(q) + ' ile çakışıyor';
  return '';
}
function aedConflicts() {
  const L = aedItems(), out = [];
  for (const it of L) { const why = aedConf(it, it.b, L); if (why) out.push({ it, why }); }
  if (AED.city && SG.ipock > 40) out.push({ it: { k: 'h', i: -1 }, why: 'kapısı olmayan kapalı bir alan var, oraya girilemez' });
  return out;
}
// --- Çizgiler: yapı beyaz, mekân yeşil, eşya mavi, kule/merdiven turuncu, sur köşesi pembe; seçili sarı, çakışan kırmızı ---
function aedRect(P, C, b, col, y = 0.2) {
  const sw = siegeState.sw || 1, [x, z, hx, hz] = b, c = [[x - hx, z - hz], [x + hx, z - hz], [x + hx, z + hz], [x - hx, z + hz]];
  for (let i = 0; i < 4; i++) { const a = c[i], d = c[(i + 1) % 4]; P.push(a[0], y, a[1] * sw, d[0], y, d[1] * sw); C.push(...col, ...col); }
}
function aedSeg(P, C, a, b, col, y) { const sw = siegeState.sw || 1; P.push(a[0], y, a[1] * sw, b[0], y, b[1] * sw); C.push(...col, ...col); }
function aedLineMesh(P, C) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, depthTest: false, transparent: true })); m.renderOrder = 999; return m;
}
const AED_COL = { o: [0.95, 0.95, 0.95], v: [0.3, 1, 0.4], p: [0.4, 0.7, 1], t: [1, 0.6, 0.2], s: [1, 0.6, 0.2], w: [1, 0.6, 0.2], i: [1, 0.6, 0.2], e: [1, 0.4, 0.9], f: [0.7, 0.5, 1], q: [1, 0.6, 0.2], u: [1, 0.6, 0.2] };
function aedLines() {
  if (AED.lines) { scene.remove(AED.lines); AED.lines.geometry.dispose(); }
  const P = [], C = [], bad = AED.conf || [];
  for (const it of aedItems()) if (!aedIsBody(it.k)) aedRect(P, C, it.b, aedSame(it, AED.sel) ? [1, 0.85, 0.2] : bad.some(c => aedSame(c.it, it)) ? [1, 0.15, 0.15] : AED_COL[it.k]);
  for (const r of aedStatic()) aedRect(P, C, [(r[0] + r[1]) / 2, (r[2] + r[3]) / 2, (r[1] - r[0]) / 2, (r[3] - r[2]) / 2], [0.55, 0.45, 0.35], 0.12);
  for (const s of SG.segs) { // surun orta çizgisi ve iki yüzü
    const on = AED.sel && AED.sel.k === 'g' && AED.sel.i === s.i - 1;
    aedSeg(P, C, s.a, s.b, on ? [1, 0.85, 0.2] : s.i ? [1, 0.4, 0.9] : [0.7, 0.5, 0.3], on ? 0.4 : 0.3);
    if (on) aedSeg(P, C, s.a, s.b, [1, 0.85, 0.2], 0.45);
    for (const k of [-1, 1]) aedSeg(P, C, [s.a[0] + s.n[0] * SG.WT * k, s.a[1] + s.n[1] * SG.WT * k], [s.b[0] + s.n[0] * SG.WT * k, s.b[1] + s.n[1] * SG.WT * k], [0.6, 0.45, 0.4], 0.25);
  }
  for (const s of SG.isegs) { // iç sur: mor
    const on = AED.sel && AED.sel.k === 'h' && AED.sel.i === s.i;
    aedSeg(P, C, s.a, s.b, on ? [1, 0.85, 0.2] : [0.7, 0.5, 1], on ? 0.4 : 0.3); if (on) aedSeg(P, C, s.a, s.b, [1, 0.85, 0.2], 0.45);
    for (const k of [-1, 1]) aedSeg(P, C, [s.a[0] + s.n[0] * k, s.a[1] + s.n[1] * k], [s.b[0] + s.n[0] * k, s.b[1] + s.n[1] * k], [0.45, 0.35, 0.65], 0.25);
  }
  AED.lines = aedLineMesh(P, C); scene.add(AED.lines);
}
function aedGhost(b, ok) {
  if (AED.ghost) { scene.remove(AED.ghost); AED.ghost.geometry.dispose(); AED.ghost = null; }
  if (!b) return;
  const col = ok ? [1, 0.85, 0.2] : [1, 0.2, 0.2], P = [], C = []; aedRect(P, C, b, col, 0.35); aedRect(P, C, [b[0], b[1], b[2] + 0.15, b[3] + 0.15], col, 0.35);
  AED.ghost = aedLineMesh(P, C); scene.add(AED.ghost);
}
// --- Arayüz ---
function aedBuildUI() {
  if (!document.getElementById('aedCss')) {
    const st = document.createElement('style'); st.id = 'aedCss';
    st.textContent = `#aedOv{position:fixed;inset:0;z-index:35;cursor:crosshair}
#aedUI{position:fixed;top:10px;right:10px;width:300px;max-height:calc(100vh - 20px);overflow-y:auto;z-index:38;background:rgba(20,16,12,.94);border:1px solid #8a6a3a;border-radius:10px;padding:10px 12px;color:#eee;font-size:13px}
#aedUI .t{font-weight:700;font-size:15px;color:#f6d365;margin-bottom:6px}#aedUI .h{margin:10px 0 4px;color:#f6d365;font-weight:600}
#aedUI .r{display:flex;gap:6px;margin:4px 0}#aedUI .r>*{flex:1}#aedUI button{padding:6px 4px;font-size:12px}
#aedUI select,#aedUI input{width:100%;background:#2a2219;color:#eee;border:1px solid #6b5432;border-radius:6px;padding:4px}
#aedUI label{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:3px 0}#aedUI label input{width:80px}
#aedUI .sel{background:#2a2219;border-radius:6px;padding:6px;min-height:34px}#aedUI .help{color:#bbb;font-size:11px;margin-top:8px;line-height:1.4}
#aedUI .cf{background:#3a1616;border:1px solid #8a3030;border-radius:6px;padding:6px;margin-top:6px;font-size:12px;line-height:1.4}#aedUI .cf.ok{background:#16301a;border-color:#307a3a}`;
    document.head.appendChild(st);
  }
  const ov = document.createElement('div'); ov.id = 'aedOv'; document.body.appendChild(ov); AED.ov = ov;
  const ui = document.createElement('div'); ui.id = 'aedUI'; AED.ui = ui;
  const sep = '<option disabled>──────────</option>';
  const opts = Object.entries(AED_OBS_TR).map(([k, n]) => `<option value="o:${k}">${n}</option>`).join('') + sep + Object.entries(AED_PROP_TR).map(([k, n]) => `<option value="p:${k}">${n}</option>`).join('') + sep
    + ['g', 't', 'ts', 'b', 's', 'w'].concat(AED.city ? ['h', 'q', 'u', 'i'] : []).map(k => `<option value="w:${k}">${AED_WALL_TR[k]}</option>`).join('');
  const d = AED.d, num = (id, lab, v, mn, mx) => `<label>${lab}<input type="number" id="${id}" value="${v}" min="${mn}" max="${mx}" step="1"></label>`;
  ui.innerHTML = `<div class="t">🛠️ Avlu düzenleyici · ${AED.city ? 'Şehir' : 'Kale'}</div>
<div class="sel" id="aedSel"></div>
<div class="r"><button class="btn" id="aedUndo">↶ Geri al (Ctrl+Z)</button><button class="btn" id="aedRedo">↷ Yinele (Ctrl+Y)</button></div>
<div class="r"><button class="btn" id="aedRot">↻ Döndür (R)</button><button class="btn" id="aedDel">🗑️ Sil (Del)</button></div>
<div id="aedConf" class="cf"></div>
<div class="h">Ekle</div><select id="aedAdd">${opts}</select><div class="r"><button class="btn" id="aedAddB">➕ Görünen yerin ortasına ekle</button></div>
<div class="h">Surlar</div>
<div class="r"><button class="btn" id="aedWallAdd">🧱 Duvar ekle</button><button class="btn" id="aedVtx">✂️ Duvarı böl</button></div>
${num('aedW', 'Ön sur boyu (m)', Math.round(d.CW * 2), 60, 300)}
<div class="r"><button class="btn" id="aedWallB">🧱 Ölçüyü uygula</button></div>
${AED.city ? `<div class="h">İç sur</div>
<div class="r"><button class="btn" id="aedIAdd">🧱 Duvar ekle</button><button class="btn" id="aedIVtx">✂️ Duvarı böl</button></div>
<div class="r"><button class="btn" id="aedIGate">🚪 Kapı ekle</button><button class="btn" id="aedITow">🏰 Kule ekle</button><button class="btn" id="aedISt">🪜 Merdiven ekle</button></div>` : ''}
<div class="h">Düzen</div>
<div class="r"><button class="btn primary" id="aedSave">💾 Kaydet</button><button class="btn" id="aedExp">📤 Dışa aktar</button></div>
<div class="r"><button class="btn" id="aedReset">↺ Varsayılana dön</button><button class="btn" id="aedExit">✖ Çık (F9)</button></div>
<div class="help">Sol tık: seç · sürükle: taşı (0,5 m adım) · boş yerde sürükle: kaydır · sağ tık sürükle: kamerayı döndür / yatır · tekerlek: yakınlaş · WASD (seçim yokken oklar da): kamerayı kaydır · seçiliyken oklar: parçayı 0,5 m kaydır (Shift ile 5 m) · seçilenin x / z / yön kutularına sayı yazıp Enter: o konuma koyar · Q / E: döndür · Esc: seçimi bırak · Ctrl+Z: geri al · Ctrl+Y (ya da Ctrl+Shift+Z): yinele.<br>
Surlar ayrı ayrı duvarlardır. Duvarın ortasından tutup sürükle: bütün duvar kayar. Uçlarındaki pembe kareyi sürükle: duvar uzar, kısalır, yön değiştirir; uç başka bir duvarın ucuna 2 m yaklaşınca yapışır. R duvarı 15° döndürür. "Duvar ekle" yeni duvar koyar, "Duvarı böl" seçili duvarı ortasından ikiye ayırır (köşe yapmak için). Duvar seçiliyken kule eklersen kule duvarın ortasına konur. Ön sur düz kalır, kapısı ortadadır; iki ucundaki kuleler sabittir. Ön burçlar ve ön sur merdivenleri ön sur boyunca kayar.<br>
${AED.city ? 'İç sur da (mor çizgiler) ayrı parçalardır ve dış surdan bağımsızdır: duvarını, kapısını, kulesini, merdivenini tek tek ekle, sil, böl, döndür, taşı. Duvar ucu iç kapının kulesine ve öbür iç sur uçlarına yapışır. İç kapı bir tanedir, yüzü hep ön sura bakar. İç merdiven yalnız sağa-sola uzanan iç sur duvarına yaslanır.<br>' : ''}
Kırmızı çerçeve çakışma demektir (engel değil, uyarı). Kaydet bu bilgisayarda saklar; herkes için varsayılan yapmak için Dışa aktar dosyasını Claude'a gönder.</div>`;
  document.body.appendChild(ui);
  $('aedUndo').onclick = aedUndo; $('aedRedo').onclick = aedRedo; aedUndoBtns();
  $('aedRot').onclick = aedRotate; $('aedDel').onclick = aedDelete; $('aedAddB').onclick = aedAdd; $('aedWallB').onclick = aedWalls; $('aedVtx').onclick = aedAddVertex; $('aedWallAdd').onclick = () => { $('aedAdd').value = 'w:g'; aedAdd(); };
  for (const [id, k] of [['aedIAdd', 'h'], ['aedIGate', 'q'], ['aedITow', 'u'], ['aedISt', 'i']]) if ($(id)) $(id).onclick = () => { $('aedAdd').value = 'w:' + k; aedAdd(); };
  if ($('aedIVtx')) $('aedIVtx').onclick = aedAddVertex;
  $('aedSave').onclick = aedSave; $('aedExp').onclick = aedExport; $('aedReset').onclick = aedReset; $('aedExit').onclick = aedClose;
  ov.addEventListener('contextmenu', e => e.preventDefault());
  ov.addEventListener('pointerdown', aedDown); ov.addEventListener('pointermove', aedMove); ov.addEventListener('pointerup', aedUp); ov.addEventListener('pointercancel', aedUp);
  ov.addEventListener('wheel', e => { e.preventDefault(); AED.cam.d = clamp(AED.cam.d * (e.deltaY > 0 ? 1.12 : 1 / 1.12), 12, 420); }, { passive: false });
}
function aedInfo() {
  const el = $('aedSel'), cf = $('aedConf'); if (!el) return;
  const C = AED.conf || [];
  cf.className = 'cf' + (C.length ? '' : ' ok');
  cf.innerHTML = C.length ? `⚠️ <b>${C.length} çakışma</b><br>` + C.slice(0, 8).map(c => `${aedName(c.it)}: ${c.why}`).join('<br>') + (C.length > 8 ? '<br>…' : '') : '✅ Çakışma yok';
  const it = AED.sel; if (!it) { el.innerHTML = '<i>Seçili bir şey yok. Bir yapıya, mekâna, eşyaya, kuleye, merdivene, sur duvarına ya da duvar ucundaki kareye tıkla.</i>'; return; }
  const [x, z, r] = aedPos(it), why = (C.find(c => aedSame(c.it, it)) || {}).why;
  // 1.67: seçilenin konumu kutulara yazılır; değiştirip Enter ya da "Konuma taşı" ile yerleştirilir
  const n = (id, lab, v, st, dis) => `<label>${lab}<input type="number" id="${id}" value="${+(+v).toFixed(2)}" step="${st}"${dis ? ' disabled' : ''}></label>`;
  const q = aedIsBody(it.k) && aedWL(it.k)[it.i], deg = Math.round(((r * 180 / Math.PI) % 360 + 360) % 360);
  const fixZ = aedFixZ(it);
  el.innerHTML = `<b>${aedName(it)}</b>${q ? ' · boy ' + Math.hypot(q[2] - q[0], q[3] - q[1]).toFixed(1) + ' m' : ''}`
    + (q ? `<div class="r">${n('aedP1', '1. uç x', q[0], 0.5)}${n('aedP2', 'z', q[1], 0.5)}</div><div class="r">${n('aedP3', '2. uç x', q[2], 0.5)}${n('aedP4', 'z', q[3], 0.5)}</div>`
      : `<div class="r">${n('aedPx', 'x', x, 0.5)}${n('aedPz', 'z', z, 0.5, fixZ)}</div>` + ('ovp'.includes(it.k) ? `<div class="r">${n('aedPr', 'Yön (°)', deg, it.k === 'v' && (it.id === 'market' || it.id === 'arena') ? 180 : 90)}</div>` : ''))
    + `<div class="r"><button class="btn" id="aedPGo">📍 Konuma taşı (Enter)</button></div>`
    + (why ? `<span style="color:#ff8080">⚠️ ${why}</span>` : '');
  $('aedPGo').onclick = aedPosInput;
}
// 1.67: kutulara yazılan konuma taşır
function aedPosInput() {
  const it = AED.sel; if (!it) return;
  const g = id => { const el = $(id); return el ? +el.value : NaN; };
  if (aedIsBody(it.k)) {
    const v = ['aedP1', 'aedP2', 'aedP3', 'aedP4'].map(g); if (v.some(a => !Number.isFinite(a))) return showToast('Geçerli bir sayı yaz.');
    aedWL(it.k)[it.i] = v.map(aedSnap);
  } else {
    const [x0, z0, r0] = aedPos(it), x = g('aedPx'), z = g('aedPz'), dg = g('aedPr');
    if (!Number.isFinite(x) || !Number.isFinite(z)) return showToast('Geçerli bir sayı yaz.');
    let r = r0;
    if ('ovp'.includes(it.k) && Number.isFinite(dg)) { const st = it.k === 'v' && (it.id === 'market' || it.id === 'arena') ? Math.PI : Math.PI / 2; r = ((Math.round(dg * Math.PI / 180 / st) * st) % TAU + TAU) % TAU; }
    aedSetPos(it, aedSnap(x), aedSnap(z), r);
  }
  AED.dirty = true; aedApply();
  const c = (AED.conf || []).find(q => aedSame(q.it, it)); showToast(c ? '⚠️ ' + aedName(it) + ': ' + c.why + '.' : '📍 ' + aedName(it) + ' yerleştirildi.');
}
// 1.67: ok tuşları seçileni ekrana göre kaydırır (0,5 m; Shift ile 5 m)
function aedNudge(sx, sy, big) {
  const it = AED.sel; if (!it || AED.drag) return;
  const c = AED.cam, fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), vx = -fz * sx + fx * sy, vz = fx * sx + fz * sy, st = big ? 5 : 0.5;
  const ax = Math.abs(vx) >= Math.abs(vz), dx = ax ? Math.sign(vx) * st : 0, dz = ax ? 0 : Math.sign(vz) * st;
  const fixZ = aedFixZ(it);
  if (fixZ && !dx) return showToast('Bu parça yalnız ön sur boyunca (sağa-sola) kayar.');
  const [x, z, r] = aedPos(it);
  aedSetPos(it, aedSnap(x + dx), fixZ ? z : aedSnap(z + dz), r); AED.dirty = true; aedApply();
}
// --- Fare ---
function aedPick(p) {
  let best = null, ba = 1e9; const L = aedItems();
  for (const it of L) if (aedIsEnd(it.k) && Math.abs(p.x - it.b[0]) <= 2 && Math.abs(p.z - it.b[1]) <= 2) return it; // önce duvar uçları
  for (const it of L) { if (aedIsBody(it.k)) continue; const [x, z, hx, hz] = it.b, pad = it.k === 'p' ? 0.6 : 0; if (Math.abs(p.x - x) <= hx + pad && Math.abs(p.z - z) <= hz + pad && hx * hz < ba) { ba = hx * hz; best = it; } }
  if (best) return best;
  let bd = SG.WT + 1.2; // sonra duvarın gövdesi
  for (const s of SG.segs) { if (!s.i) continue; const rx = p.x - s.a[0], rz = p.z - s.a[1], t = rx * s.d[0] + rz * s.d[1], q = Math.abs(rx * s.n[0] + rz * s.n[1]); if (t > 0 && t < s.L && q < bd) { bd = q; best = { k: 'g', i: s.i - 1 }; } }
  for (const s of SG.isegs) { const rx = p.x - s.a[0], rz = p.z - s.a[1], t = rx * s.d[0] + rz * s.d[1], q = Math.abs(rx * s.n[0] + rz * s.n[1]); if (t > 0 && t < s.L && q < Math.min(bd, 2.2)) { bd = q; best = { k: 'h', i: s.i }; } }
  return best;
}
function aedDown(e) {
  e.preventDefault(); AED.ov.setPointerCapture(e.pointerId);
  if (e.button === 2 || e.button === 1) { AED.rot = { x: e.clientX, y: e.clientY }; return; }
  const p = aedGround(e.clientX, e.clientY); if (!p) return;
  const it = aedPick(p);
  if (it) { AED.sel = it; const [x, z, r] = aedPos(it); AED.drag = { it, ox: x - p.x, oz: z - p.z, x, z, r, z0: z, moved: false }; aedLines(); aedInfo(); }
  else { AED.pan = { x: e.clientX, y: e.clientY }; }
}
function aedMove(e) {
  if (AED.rot) { const dx = e.clientX - AED.rot.x, dy = e.clientY - AED.rot.y; AED.rot = { x: e.clientX, y: e.clientY }; AED.cam.yaw += dx * 0.006; AED.cam.pit = clamp(AED.cam.pit + dy * 0.004, 0.35, 1.5); return; }
  if (AED.pan) {
    const a = aedGround(AED.pan.x, AED.pan.y), b = aedGround(e.clientX, e.clientY); AED.pan = { x: e.clientX, y: e.clientY };
    if (a && b) { AED.cam.x = clamp(AED.cam.x - (b.x - a.x), -250, 250); AED.cam.z = clamp(AED.cam.z - (b.z - a.z), -60, 300); }
    return;
  }
  const D = AED.drag; if (!D) return;
  const p = aedGround(e.clientX, e.clientY); if (!p) return;
  const fixZ = aedFixZ(D.it);
  D.x = aedSnap(p.x + D.ox); D.z = fixZ ? D.z0 : aedSnap(p.z + D.oz); D.moved = true;
  const b = aedBox(D.it, D.x, D.z, D.r); aedGhost(b, !aedConf(D.it, b));
}
function aedUp() {
  AED.rot = null; AED.pan = null;
  const D = AED.drag; AED.drag = null; aedGhost(null);
  if (!D || !D.moved) return;
  aedSetPos(D.it, D.x, D.z, D.r); AED.dirty = true; aedApply();
  const c = (AED.conf || []).find(q => aedSame(q.it, D.it)); if (c) showToast('⚠️ ' + aedName(D.it) + ': ' + c.why + '.');
}
// --- Düğmeler ---
function aedRotate() {
  const it = AED.sel; if (!it) return showToast('Önce bir şey seç.');
  const d = AED.d;
  if (it.k === 'q' || it.k === 'u') return showToast(it.k === 'q' ? 'İç kapının yüzü hep ön sura bakar; döndürülmez.' : 'İç sur kulesi dönmez; sürükleyerek taşı.');
  if (aedIsEnd(it.k)) return showToast('Duvar ucu döndürülmez; sürükleyerek taşı ya da duvarı seçip döndür.');
  if (aedIsBody(it.k)) { const q = aedWL(it.k)[it.i], cx = (q[0] + q[2]) / 2, cz = (q[1] + q[3]) / 2, c = Math.cos(Math.PI / 12), s = Math.sin(Math.PI / 12), r = (x, z) => [aedSnap(cx + (x - cx) * c - (z - cz) * s), aedSnap(cz + (x - cx) * s + (z - cz) * c)]; aedWL(it.k)[it.i] = [...r(q[0], q[1]), ...r(q[2], q[3])]; AED.dirty = true; return aedApply(); }
  if (it.k === 't') { const t = d.tw[it.i]; if (t[4] === 'b') return showToast('Ön burçlar dönmez.'); [t[2], t[3]] = [t[3], t[2]]; }
  else if (it.k === 'w') { const q = d.sst[it.i]; d.sst[it.i] = [q[2], q[3], q[0], q[1]]; }
  else if (it.k === 's' || it.k === 'i') { const L = it.k === 's' ? d.st : d.ist, q = L[it.i]; L[it.i] = [q[1], q[0], ...q.slice(2)]; } // merdivenin yönü çevrilir
  else { const [x, z, r] = aedPos(it), step = it.k === 'v' && (it.id === 'market' || it.id === 'arena') ? Math.PI : Math.PI / 2; aedSetPos(it, x, z, Math.round((((r + step) % TAU + TAU) % TAU) / (Math.PI / 2)) * Math.PI / 2); }
  AED.dirty = true; aedApply();
}
function aedDelete() {
  const it = AED.sel; if (!it) return showToast('Önce bir şey seç.');
  if (it.k === 'v') return showToast('Mekânlar silinemez (oyunda gerekiyorlar); başka yere taşıyabilirsin.');
  const d = AED.d, n = aedName(it);
  if (aedIsEnd(it.k)) aedWL(it.k).splice(it.i >> 1, 1); // uç seçiliyse duvarı siler
  else if (it.k === 'q') d.ig = null;
  else ({ o: AED.o, p: AED.p, t: d.tw, s: d.st, w: d.sst, i: d.ist, g: d.ws, h: d.iw, u: d.itw })[it.k].splice(it.i, 1);
  AED.sel = null; AED.dirty = true; aedApply(); showToast('🗑️ ' + n + ' silindi.');
}
function aedAdd() {
  const [k, key] = $('aedAdd').value.split(':'); if (!key) return;
  const d = AED.d, cx = aedSnap(AED.cam.x), cz = aedSnap(AED.cam.z), H = SG.WH;
  let it;
  if (k === 'o') { it = { k, i: AED.o.length }; AED.o.push([key, cx, cz, 0]); }
  else if (k === 'p') { it = { k, i: AED.p.length }; AED.p.push([cx, cz, key, 0]); }
  else if (key === 'g') { it = { k: 'g', i: d.ws.length }; d.ws.push([cx - 15, cz, cx + 15, cz]); }
  else if (key === 'h') { it = { k: 'h', i: d.iw.length }; d.iw.push([cx - 10, cz, cx + 10, cz]); }
  else if (key === 'q') {
    if (d.ig) { AED.sel = { k: 'q', i: 0 }; aedLines(); aedInfo(); return showToast('Zaten bir iç kapı var (seçildi); sürükleyerek taşıyabilirsin.'); }
    it = { k: 'q', i: 0 }; d.ig = [cx, Math.max(cz, SG.WZ + 8)]; d.IZ = d.ig[1];
  }
  else if (key === 'u') {
    const S = AED.sel && (AED.sel.k === 'h' ? aedPos(AED.sel) : AED.sel.k === 'f' ? aedPos(AED.sel) : null); // seçili iç sur duvarının ortasına ya da ucuna
    it = { k: 'u', i: d.itw.length }; d.itw.push(S ? [S[0], S[1]] : [cx, cz]);
  }
  else if (key === 'i') { // seçili (yoksa görünen yere en yakın) yatay iç sur duvarına yaslanır
    const flat = q => Math.abs(q[1] - q[3]) < 0.05 && Math.abs(q[2] - q[0]) > 9, sq = AED.sel && AED.sel.k === 'h' && d.iw[AED.sel.i];
    if (sq && !flat(sq)) return showToast('İç merdiven yalnız sağa-sola uzanan (en az 9 m) iç sur duvarına yaslanır.');
    const gap = q => Math.hypot(clamp(cx, Math.min(q[0], q[2]), Math.max(q[0], q[2])) - cx, q[1] - cz), q = sq || d.iw.filter(flat).sort((a, b) => gap(a) - gap(b))[0];
    if (!q) return showToast('Önce sağa-sola uzanan bir iç sur duvarı ekle.');
    const x0 = Math.min(q[0], q[2]), x1 = Math.max(q[0], q[2]), x = aedSnap(sq ? (x0 + x1) / 2 - 3 : clamp(cx, x0 + 1, x1 - 8));
    it = { k: 'i', i: d.ist.length }; d.ist.push([x, x + 6, q[1]]);
  }
  else if (key === 't' || key === 'ts') {
    const S = AED.sel && AED.sel.k === 'g' && d.ws[AED.sel.i], x = S ? aedSnap((S[0] + S[2]) / 2) : cx, z = S ? aedSnap((S[1] + S[3]) / 2) : cz; // seçili duvarın ortasına
    it = { k: 't', i: d.tw.length, on: !!S }; d.tw.push(key === 't' ? [x, z, 7, 7, 't', H + 3.2] : [x, z, 5, 5, 't', H + 2.6]);
  }
  else if (key === 'w') { it = { k: 'w', i: d.sst.length }; d.sst.push([cx - 4.2, cz, cx + 4.2, cz]); aedSetPos(it, cx, cz, 0); } // 1.72.0: en yakın (ön sur dışındaki) sura yaslanır
  else if (key === 'b') { it = { k: 't', i: d.tw.length }; d.tw.push([clamp(cx, -d.CW + 8, d.CW - 8), 0, 5.8, 3.8, 'b']); }
  else { const x = clamp(cx, -d.CW + 6, d.CW - 6), L = 8.4; it = { k: 's', i: d.st.length }; d.st.push([x, x + (x < 0 ? -L : L)]); }
  if ('op'.includes(it.k) || (it.k === 't' && key !== 'b' && !it.on)) { // görünen yerin yakınında boş yer (bulunamazsa ortaya konur, çakışma uyarısı çıkar)
    AVLU[AED.ck] = { d, o: AED.o, v: AED.v, p: AED.p }; sgLayoutApply(AED.ck); sgDims(AED.city);
    search: for (let rad = 0; rad <= 60; rad += 2) for (let a = 0; a < (rad ? 16 : 1); a++) {
      const x = aedSnap(cx + Math.sin(a / 16 * TAU) * rad), z = aedSnap(cz + Math.cos(a / 16 * TAU) * rad);
      if (aedConf(it, aedBox(it, x, z, 0))) continue;
      aedSetPos(it, x, z, 0); break search;
    }
  }
  AED.sel = it; AED.dirty = true; aedApply();
  showToast('➕ ' + aedName(it) + ' eklendi.');
}
// seçili duvarı ortasından ikiye böler; ortadaki ortak uç seçilir (sürükleyince köşe olur)
function aedAddVertex() {
  const d = AED.d, it = AED.sel;
  if (!it || !(aedIsBody(it.k) || aedIsEnd(it.k))) return showToast('Önce bölünecek duvarı seç.');
  const L = aedWL(it.k), i = aedIsBody(it.k) ? it.i : it.i >> 1, q = L[i], m = [aedSnap((q[0] + q[2]) / 2), aedSnap((q[1] + q[3]) / 2)];
  L.splice(i, 1, [q[0], q[1], m[0], m[1]], [m[0], m[1], q[2], q[3]]);
  AED.sel = { k: L === d.ws ? 'e' : 'f', i: i * 2 + 1 }; AED.dirty = true; aedApply();
  showToast('✂️ Duvar ikiye bölündü; ortadaki ucu sürükleyerek köşe yap.');
}
function aedWalls() {
  const W = SG, v = id => { const el = $(id); return el ? +el.value : NaN; }, d = AED.d;
  const w = v('aedW'); if (Number.isFinite(w)) { const o = d.CW; d.CW = clamp(Math.round(w) / 2, 30, 150); // ön sur köşesine bağlı duvar uçları da kayar
    for (const q of d.ws) for (const k of [0, 2]) if (Math.abs(q[k + 1] - W.WZ) < 1 && Math.abs(Math.abs(q[k]) - o) < 1) q[k] = Math.sign(q[k]) * d.CW; }
  AED.dirty = true; aedApply(); aedSyncInputs(); showToast('🧱 Sur ölçüleri güncellendi.');
}
function aedSyncInputs() {
  const d = AED.d, s = (id, x) => { const el = $(id); if (el) el.value = Math.round(x); };
  s('aedW', d.CW * 2);
}
function aedStored() { try { const s = JSON.parse(localStorage.getItem(AVLU_KEY) || 'null'); return s && s.v === 1 ? s : { v: 1 }; } catch (e) { return { v: 1 }; } }
function aedSave() {
  const s = aedStored(); s[AED.ck] = JSON.parse(JSON.stringify({ d: AED.d, o: AED.o, v: AED.v, p: AED.p }));
  localStorage.setItem(AVLU_KEY, JSON.stringify(s)); AED.dirty = false;
  showToast(`💾 ${AED.city ? 'Şehir' : 'Kale'} düzeni bu bilgisayarda kaydedildi. Bütün ${AED.city ? 'şehirler' : 'kaleler'} bu düzeni kullanır.`, 4500);
}
function aedExport() {
  const s = aedStored(); s[AED.ck] = JSON.parse(JSON.stringify({ d: AED.d, o: AED.o, v: AED.v, p: AED.p }));
  const txt = JSON.stringify(s);
  try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'application/json' })); a.download = 'sancak-avlu.json'; document.body.appendChild(a); a.click(); a.remove(); } catch (err) { }
  showToast('📤 sancak-avlu.json indirildi (ekrandaki düzen dahil). Herkes için varsayılan yapmak için dosyayı Claude\'a gönder.', 6000);
}
function aedReset() {
  onay(`Bu bilgisayarda kayıtlı ${AED.city ? 'şehir' : 'kale'} düzeni silinsin ve oyundaki varsayılana dönülsün mü?`, () => {
  const s = aedStored(); delete s[AED.ck]; localStorage.setItem(AVLU_KEY, JSON.stringify(s));
  AVLU = avluLoad(); sgLayoutApply(AED.ck); sgVenuesApply(AED.ck);
  aedFromCurrent(); AED.sel = null; AED.dirty = false; aedApply(); aedSyncInputs();
  showToast('↺ Varsayılan düzene dönüldü.'); }, { y: 'Sıfırla', d: 1 });
}
function aedClose(zorla) {
  if (!AED.on) return;
  if (AED.dirty && zorla !== 1) return onay('Kaydedilmemiş değişiklikler var. Kaydetmeden çıkılsın mı?', () => aedClose(1), { y: 'Çık', d: 1 });
  AED.on = false; AED.drag = AED.pan = AED.rot = null;
  if (AED.ui) AED.ui.remove(); if (AED.ov) AED.ov.remove(); AED.ui = AED.ov = null;
  if (AED.lines) { scene.remove(AED.lines); AED.lines = null; } aedGhost(null);
  // kaydedilen düzen yeniden yüklenir; gezinti baştan kurulur (kasabalılar, nöbetçiler, yol ağı)
  AVLU = avluLoad(); for (const ck of ['t', 'c']) { sgLayoutApply(ck); sgVenuesApply(ck); }
  sgRebuildWalls(false); sgRebuildWalls(true);
  const s = SETTLEMENTS.find(x => x.id === AED.sid);
  endWalk(); if (s) beginWalk(s, 0);
}
// klavye: düzenleyici açıkken tuşlar oyuna gitmez
addEventListener('keydown', e => {
  if (!AED.on) { if (e.key === 'F9' && DEV && DESKTOP) { e.preventDefault(); aedOpen(); } return; }
  e.stopPropagation();
  if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) { if (e.key === 'Enter' && e.target.type === 'number') { if (/^aedP/.test(e.target.id)) aedPosInput(); else aedWalls(); } return; }
  const k = e.key.toLowerCase(), c = AED.cam;
  if (e.ctrlKey || e.metaKey) { if (k === 'z' && !e.shiftKey) aedUndo(); else if (k === 'y' || (k === 'z' && e.shiftKey)) aedRedo(); else return; e.preventDefault(); return; }
  const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), st = Math.max(2, c.d * 0.04);
  if (k === 'r') aedRotate(); else if (k === 'delete' || k === 'backspace') aedDelete();
  else if (k === 'escape') { AED.sel = null; aedLines(); aedInfo(); }
  else if (k === 'q') c.yaw -= 0.15; else if (k === 'e') c.yaw += 0.15; else if (k === 'f9') aedClose();
  else if (k.startsWith('arrow') && AED.sel) aedNudge(k === 'arrowright' ? 1 : k === 'arrowleft' ? -1 : 0, k === 'arrowup' ? 1 : k === 'arrowdown' ? -1 : 0, e.shiftKey);
  else if (k === 'w' || k === 'arrowup') { c.x += fx * st; c.z += fz * st; } else if (k === 's' || k === 'arrowdown') { c.x -= fx * st; c.z -= fz * st; }
  else if (k === 'd' || k === 'arrowright') { c.x -= fz * st; c.z += fx * st; } else if (k === 'a' || k === 'arrowleft') { c.x += fz * st; c.z -= fx * st; }
  else return;
  e.preventDefault();
}, true);
addEventListener('keyup', e => { if (AED.on) e.stopPropagation(); }, true);
// gezintide görünen giriş düğmesi
const aedBtn = document.createElement('button');
aedBtn.className = 'btn sm'; aedBtn.textContent = '🛠️ Avlu düzenle (F9)'; aedBtn.style.cssText = 'position:fixed;left:10px;top:52px;z-index:30;display:none';
aedBtn.onclick = aedOpen; document.body.appendChild(aedBtn);
setInterval(() => { aedBtn.style.display = DEV && DESKTOP && !AED.on && mode === 'solo' && gameState === 'battle' && siegeState.walk && !siegeState.arena ? '' : 'none'; }, 400);
