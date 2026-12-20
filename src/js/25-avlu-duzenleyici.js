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
  for (const o of W.obs) { const e = o[4] === 'keep' ? 1.5 : 0.65; add(o[0], o[1], o[2] + e, o[3] + e); }
  for (const o of W.props) add(o[0], o[1], o[2], o[3]);
  for (const v of VENUES[ck]) add(v.x, v.z, v.hx + (v.id === 'arena' ? 0.3 : 0), v.hz + (v.id === 'arena' ? 0.3 : 0));
  for (let i = 0; i < W.stx.length; i++) { const q = sgSt(i); B.push([Math.min(q.xb, q.xt) - 0.5, Math.max(q.xb, q.xt) + 1.4, q.z0 - 0.5, q.z1]); }
  for (const [xb, xt] of W.istx) B.push([Math.min(xb, xt) - 0.5, Math.max(xb, xt) + 1.4, W.IZ + 1, W.IZ + 3]);
  for (const T of W.tt || []) B.push([T.x - T.w / 2, T.x + T.w / 2, T.z - T.d / 2, T.z + T.d / 2]);
  const free = (x, z, c) => {
    if (Math.abs(x) > W.CW - W.WT - c || z < W.WZ + W.WT + c || z > W.BZ - W.WT - c) return false;
    if (city && Math.abs(z - W.IZ) < 1.7 + c && Math.abs(x) > 2.7 - c) return false; // iç sur (kapı aralığı açık)
    for (const b of B) if (x > b[0] - c && x < b[1] + c && z > b[2] - c && z < b[3] + c) return false;
    return true;
  };
  const segFree = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 0.5)); for (let i = 1; i < n; i++) { const t = i / n; if (!free(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0.6)) return false; } return true; };
  const S = 6, nx = Math.floor((W.CW - 2) / S), z0 = W.WZ + W.WT + 3, n = [];
  for (let i = -nx; i <= nx; i++) for (let z = z0; z < W.BZ - 2; z += S) if (free(i * S, z, 1.0)) n.push([i * S, z]);
  const extra = [[0, z0]]; if (city) extra.push([0, W.IZ - 3.4], [0, W.IZ + 3.4]);
  for (const v of VENUES[ck]) extra.push([v.ex, v.ez]);
  for (const p of extra) if (free(p[0], p[1], 0.6) && !n.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1.5)) n.push(p);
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
const AED_OBS_TR = { House_Single: '🏠 Ev', House_L_2Story: '🏘️ Konak (L)', House_Row_3x: '🏘️ Sıra ev', City_Barracks: '🛡️ Kışla', City_Stable: '🐎 Ahır', City_Training_Yard: '🎯 Talim alanı', keep: '🏯 Donjon', well: '🪣 Kuyu' };
const AED_PROP_TR = { b: '🛢️ Fıçılar', c: '📦 Sandıklar', cart: '🛒 Araba', h: '🌾 Saman (eski)', F: '⛲ Çeşme', L: '🏮 Fener direği', ban: '🚩 Sancak', bra: '🔥 Mangal', hay: '🌾 Saman balyası', wag: '🚚 İkmal arabası', arm: '⚔️ Silah sergisi', grd: '🚧 Barikat' };
const AED_ROT = { F: 1, L: 1, ban: 1, bra: 1, hay: 1, wag: 1, arm: 1, grd: 1 }; // dönebilen eşyalar
const aedRC = new THREE.Raycaster(), aedNdc = new THREE.Vector2(), aedPl = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), aedHit = new THREE.Vector3();
const aedSnap = v => Math.round(v * 2) / 2;
function aedGround(cx, cy) {
  aedNdc.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1); aedRC.setFromCamera(aedNdc, camera);
  if (!aedRC.ray.intersectPlane(aedPl, aedHit)) return null;
  return { x: aedHit.x, z: aedHit.z * (siegeState.sw || 1) };
}
function aedCamera() {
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
  AED.d = { ...sgD(city) };
  AED.o = sgObsList(SG_OBS[ck]).map(a => a.slice());
  AED.v = {}; for (const v of VENUES[ck]) AED.v[v.id] = [v.x, v.z];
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
  Object.assign(AED, { on: true, sel: null, drag: null, pan: null, rot: null, dirty: false });
  AED.cam = { x: 0, z: (SG.WZ + SG.BZ) / 2, d: Math.max(SG.CW * 2, SG.BZ) * 0.95, yaw: 0, pit: 1.15 };
  aedBuildUI(); aedApply();
  showToast('🛠️ Avlu düzenleyici: sol tık seç ve sürükle · R döndür · Del sil · sağ tık sürükle kamerayı döndürür', 5000);
}
// düzenleyicideki listeyi sahneye uygular: yerleşim, surlar, mekânlar, yürüyüş ağı
function aedApply() {
  const ck = AED.ck, city = AED.city;
  AVLU[ck] = { d: AED.d, o: AED.o, v: AED.v, p: AED.p };
  sgLayoutApply(ck); sgVenuesApply(ck);
  sgRebuildWalls(city); buildWalkVenues(city);
  const G = sgAutoGraph(city); G.adj = G.n.map(() => []); for (const [a, b] of G.e) { G.adj[a].push(b); G.adj[b].push(a); }
  AED.graph = G;
  for (const u of units) if (u.gph) {
    let bi = 0, bd = 1e9; G.n.forEach(([x, z], i) => { const d = Math.hypot(x - u.x, z - u.z); if (d < bd) { bd = d; bi = i; } });
    Object.assign(u, { gph: G, gt: bi, gp: -1, path: null });
  }
  aedLines(); aedInfo();
}
// seçilebilen öğeler ve kutuları [ortaX, ortaZ, yarıX, yarıZ]
function aedItems() {
  const out = [];
  SG.obs.forEach((o, i) => out.push({ k: 'o', i, b: [o[0], o[1], o[2], o[3]] }));
  VENUES[AED.ck].forEach(v => out.push({ k: 'v', id: v.id, b: [v.x, v.z, v.hx, v.hz] }));
  SG.props.forEach((b, i) => out.push({ k: 'p', i, b: b.slice(0, 4) }));
  return out;
}
const aedSame = (a, b) => a && b && a.k === b.k && (a.k === 'v' ? a.id === b.id : a.i === b.i);
function aedName(it) {
  if (it.k === 'o') { const k = AED.o[it.i][0]; return AED_OBS_TR[k] || k; }
  if (it.k === 'v') { const v = VENUES[AED.ck].find(q => q.id === it.id); return '🏛️ ' + (v ? v.n : it.id); }
  return AED_PROP_TR[AED.p[it.i][2]] || AED.p[it.i][2];
}
const aedPos = it => it.k === 'o' ? [AED.o[it.i][1], AED.o[it.i][2], AED.o[it.i][3]] : it.k === 'v' ? [AED.v[it.id][0], AED.v[it.id][1], 0] : [AED.p[it.i][0], AED.p[it.i][1], AED.p[it.i][3]];
function aedSetPos(it, x, z, r) {
  if (it.k === 'o') { const a = AED.o[it.i]; a[1] = x; a[2] = z; a[3] = r; }
  else if (it.k === 'v') AED.v[it.id] = [x, z];
  else { const a = AED.p[it.i]; a[0] = x; a[1] = z; a[3] = r; }
}
function aedBox(it, x, z, r) {
  if (it.k === 'o') { const o = sgObsBuild([[AED.o[it.i][0], x, z, r]], AED.city)[0]; return [o[0], o[1], o[2], o[3]]; }
  if (it.k === 'v') { const v = VENUES_BASE[AED.ck].find(q => q.id === it.id); return [x, z, v.hx, v.hz]; }
  return sgPropBox(x, z, AED.p[it.i][2], r).slice(0, 4);
}
// surlar, merdivenler, burçlar ve kapı önleri: üstlerine bir şey konmaz
function aedStatic() {
  const W = SG, R = [];
  for (let i = 0; i < W.stx.length; i++) { const q = sgSt(i); R.push([Math.min(q.xb, q.xt) - 0.5, Math.max(q.xb, q.xt) + 0.9, q.z0 - 0.5, q.z1 + 0.8, 'merdiven']); }
  for (const [xb, xt] of W.istx) R.push([Math.min(xb, xt) - 0.5, Math.max(xb, xt) + 1.4, W.IZ + 1, W.IZ + 4.5, 'iç sur merdiveni']);
  for (const T of W.tt || []) R.push([T.x - T.w / 2, T.x + T.w / 2, T.z - T.d / 2, T.z + T.d / 2, 'burç']);
  R.push([-3.5, 3.5, W.WZ, W.WZ + W.WT + 5, 'kapının önü']);
  if (W.city) R.push([-W.CW, W.CW, W.IZ - 1.7, W.IZ + 1.7, 'iç sur'], [-3.5, 3.5, W.IZ - 5, W.IZ + 5, 'iç kapının önü']);
  return R;
}
// '' = konabilir; yoksa neden
function aedCheck(it, b, others = true) {
  const W = SG, [x, z, hx, hz] = b, x0 = x - hx, x1 = x + hx, z0 = z - hz, z1 = z + hz;
  if (x0 < -W.CW + W.WT || x1 > W.CW - W.WT || z0 < W.WZ + W.WT || z1 > W.BZ - W.WT) return 'surların dışına taşıyor';
  for (const r of aedStatic()) if (x1 > r[0] && x0 < r[1] && z1 > r[2] && z0 < r[3]) return r[4] + ' ile çakışıyor';
  if (others) for (const q of aedItems()) {
    if (aedSame(q, it)) continue;
    const [qx, qz, qhx, qhz] = q.b;
    if (x1 > qx - qhx && x0 < qx + qhx && z1 > qz - qhz && z0 < qz + qhz) return aedName(q) + ' ile çakışıyor';
  }
  return '';
}
// --- Çizgiler: bütün kutular (yapı beyaz, mekân yeşil, eşya mavi), seçili sarı, sürüklenen (uygunsa sarı, değilse kırmızı) ---
function aedRect(P, C, b, col, y = 0.2) {
  const sw = siegeState.sw || 1, [x, z, hx, hz] = b, c = [[x - hx, z - hz], [x + hx, z - hz], [x + hx, z + hz], [x - hx, z + hz]];
  for (let i = 0; i < 4; i++) { const a = c[i], d = c[(i + 1) % 4]; P.push(a[0], y, a[1] * sw, d[0], y, d[1] * sw); C.push(...col, ...col); }
}
function aedLineMesh(P, C) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, depthTest: false, transparent: true })); m.renderOrder = 999; return m;
}
function aedLines() {
  if (AED.lines) { scene.remove(AED.lines); AED.lines.geometry.dispose(); }
  const P = [], C = [];
  for (const it of aedItems()) aedRect(P, C, it.b, aedSame(it, AED.sel) ? [1, 0.85, 0.2] : it.k === 'o' ? [0.95, 0.95, 0.95] : it.k === 'v' ? [0.3, 1, 0.4] : [0.4, 0.7, 1]);
  for (const r of aedStatic()) aedRect(P, C, [(r[0] + r[1]) / 2, (r[2] + r[3]) / 2, (r[1] - r[0]) / 2, (r[3] - r[2]) / 2], [0.55, 0.45, 0.35], 0.12);
  AED.lines = aedLineMesh(P, C); scene.add(AED.lines);
}
function aedGhost(b, ok) {
  if (AED.ghost) { scene.remove(AED.ghost); AED.ghost.geometry.dispose(); AED.ghost = null; }
  if (!b) return;
  const P = [], C = []; aedRect(P, C, b, ok ? [1, 0.85, 0.2] : [1, 0.2, 0.2], 0.35); aedRect(P, C, [b[0], b[1], b[2] + 0.15, b[3] + 0.15], ok ? [1, 0.85, 0.2] : [1, 0.2, 0.2], 0.35);
  AED.ghost = aedLineMesh(P, C); scene.add(AED.ghost);
}
// --- Arayüz ---
function aedBuildUI() {
  if (!document.getElementById('aedCss')) {
    const st = document.createElement('style'); st.id = 'aedCss';
    st.textContent = `#aedOv{position:fixed;inset:0;z-index:35;cursor:crosshair}
#aedUI{position:fixed;top:10px;right:10px;width:290px;max-height:calc(100vh - 20px);overflow-y:auto;z-index:38;background:rgba(20,16,12,.94);border:1px solid #8a6a3a;border-radius:10px;padding:10px 12px;color:#eee;font-size:13px}
#aedUI .t{font-weight:700;font-size:15px;color:#f6d365;margin-bottom:6px}#aedUI .h{margin:10px 0 4px;color:#f6d365;font-weight:600}
#aedUI .r{display:flex;gap:6px;margin:4px 0}#aedUI .r>*{flex:1}#aedUI button{padding:6px 4px;font-size:12px}
#aedUI select,#aedUI input{width:100%;background:#2a2219;color:#eee;border:1px solid #6b5432;border-radius:6px;padding:4px}
#aedUI label{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:3px 0}#aedUI label input{width:80px}
#aedUI .sel{background:#2a2219;border-radius:6px;padding:6px;min-height:34px}#aedUI .help{color:#bbb;font-size:11px;margin-top:8px;line-height:1.4}`;
    document.head.appendChild(st);
  }
  const ov = document.createElement('div'); ov.id = 'aedOv'; document.body.appendChild(ov); AED.ov = ov;
  const ui = document.createElement('div'); ui.id = 'aedUI'; AED.ui = ui;
  const opts = Object.entries(AED_OBS_TR).map(([k, n]) => `<option value="o:${k}">${n}</option>`).join('') + '<option disabled>──────────</option>' + Object.entries(AED_PROP_TR).map(([k, n]) => `<option value="p:${k}">${n}</option>`).join('');
  const d = AED.d, num = (id, lab, v, mn, mx) => `<label>${lab}<input type="number" id="${id}" value="${v}" min="${mn}" max="${mx}" step="1"></label>`;
  ui.innerHTML = `<div class="t">🛠️ Avlu düzenleyici · ${AED.city ? 'Şehir' : 'Kale'}</div>
<div class="sel" id="aedSel"></div>
<div class="r"><button class="btn" id="aedRot">↻ Döndür (R)</button><button class="btn" id="aedDel">🗑️ Sil (Del)</button></div>
<div class="h">Ekle</div><select id="aedAdd">${opts}</select><div class="r"><button class="btn" id="aedAddB">➕ Görünen yerin ortasına ekle</button></div>
<div class="h">Surlar (metre)</div>
${num('aedW', 'Genişlik', Math.round(d.CW * 2), 100, 160)}${num('aedD', 'Derinlik', Math.round(d.BZ - SG.WZ), 40, 88)}
${AED.city ? num('aedI', 'İç sur (kapıdan)', Math.round(d.IZ - SG.WZ), 30, 70) : ''}
${num('aedS', 'Yan merdivenler (ortadan)', Math.round(d.st), 18, 70)}${num('aedK', 'Ön burçlar (ortadan)', Math.round(d.kx), 30, 70)}
<div class="r"><button class="btn" id="aedWallB">🧱 Surları uygula</button></div>
<div class="h">Düzen</div>
<div class="r"><button class="btn primary" id="aedSave">💾 Kaydet</button><button class="btn" id="aedExp">📤 Dışa aktar</button></div>
<div class="r"><button class="btn" id="aedReset">↺ Varsayılana dön</button><button class="btn" id="aedExit">✖ Çık (F9)</button></div>
<div class="help">Sol tık: seç · sürükle: taşı (0,5 m adım) · boş yerde sürükle: kaydır · sağ tık sürükle: kamerayı döndür / yatır · tekerlek: yakınlaş · WASD / oklar: kaydır · Q / E: döndür · Esc: seçimi bırak.<br>Kaydet bu bilgisayarda saklar. Herkes için varsayılan yapmak için Dışa aktar dosyasını Claude'a gönder.</div>`;
  document.body.appendChild(ui);
  $('aedRot').onclick = aedRotate; $('aedDel').onclick = aedDelete; $('aedAddB').onclick = aedAdd; $('aedWallB').onclick = aedWalls;
  $('aedSave').onclick = aedSave; $('aedExp').onclick = aedExport; $('aedReset').onclick = aedReset; $('aedExit').onclick = aedClose;
  ov.addEventListener('contextmenu', e => e.preventDefault());
  ov.addEventListener('pointerdown', aedDown); ov.addEventListener('pointermove', aedMove); ov.addEventListener('pointerup', aedUp); ov.addEventListener('pointercancel', aedUp);
  ov.addEventListener('wheel', e => { e.preventDefault(); AED.cam.d = clamp(AED.cam.d * (e.deltaY > 0 ? 1.12 : 1 / 1.12), 12, 320); }, { passive: false });
}
function aedInfo() {
  const el = $('aedSel'); if (!el) return;
  const it = AED.sel; if (!it) { el.innerHTML = '<i>Seçili bir şey yok. Bir yapıya, mekâna ya da eşyaya tıkla.</i>'; return; }
  const [x, z, r] = aedPos(it);
  el.innerHTML = `<b>${aedName(it)}</b><br>x ${x.toFixed(1)} · z ${z.toFixed(1)}${it.k === 'v' ? '' : ' · ' + Math.round(((r * 180 / Math.PI) % 360 + 360) % 360) + '°'}`;
}
// --- Fare ---
function aedPick(p) {
  let best = null, ba = 1e9;
  for (const it of aedItems()) { const [x, z, hx, hz] = it.b, pad = it.k === 'p' ? 0.6 : 0; if (Math.abs(p.x - x) <= hx + pad && Math.abs(p.z - z) <= hz + pad && hx * hz < ba) { ba = hx * hz; best = it; } }
  return best;
}
function aedDown(e) {
  e.preventDefault(); AED.ov.setPointerCapture(e.pointerId);
  if (e.button === 2 || e.button === 1) { AED.rot = { x: e.clientX, y: e.clientY }; return; }
  const p = aedGround(e.clientX, e.clientY); if (!p) return;
  const it = aedPick(p);
  if (it) { AED.sel = it; const [x, z, r] = aedPos(it); AED.drag = { it, ox: x - p.x, oz: z - p.z, x, z, r, moved: false }; aedLines(); aedInfo(); }
  else { AED.pan = { x: e.clientX, y: e.clientY }; }
}
function aedMove(e) {
  if (AED.rot) { const dx = e.clientX - AED.rot.x, dy = e.clientY - AED.rot.y; AED.rot = { x: e.clientX, y: e.clientY }; AED.cam.yaw += dx * 0.006; AED.cam.pit = clamp(AED.cam.pit + dy * 0.004, 0.35, 1.5); return; }
  if (AED.pan) {
    const a = aedGround(AED.pan.x, AED.pan.y), b = aedGround(e.clientX, e.clientY); AED.pan = { x: e.clientX, y: e.clientY };
    if (a && b) { AED.cam.x = clamp(AED.cam.x - (b.x - a.x), -140, 140); AED.cam.z = clamp(AED.cam.z - (b.z - a.z), -40, 150); }
    return;
  }
  const D = AED.drag; if (!D) return;
  const p = aedGround(e.clientX, e.clientY); if (!p) return;
  D.x = aedSnap(p.x + D.ox); D.z = aedSnap(p.z + D.oz); D.moved = true;
  const b = aedBox(D.it, D.x, D.z, D.r); aedGhost(b, !aedCheck(D.it, b));
}
function aedUp() {
  AED.rot = null; AED.pan = null;
  const D = AED.drag; AED.drag = null; aedGhost(null);
  if (!D || !D.moved) return;
  const why = aedCheck(D.it, aedBox(D.it, D.x, D.z, D.r));
  if (why) return showToast('⚠️ Buraya konmaz: ' + why + '.');
  aedSetPos(D.it, D.x, D.z, D.r); AED.dirty = true; aedApply();
}
// --- Düğmeler ---
function aedRotate() {
  const it = AED.sel; if (!it) return showToast('Önce bir şey seç.');
  if (it.k === 'v') return showToast('Mekânlar (han, demirci, pazar, lonca, arena) döndürülemez; yalnız taşınır.');
  if (it.k === 'o' && (AED.o[it.i][0] === 'keep' || AED.o[it.i][0] === 'well')) return showToast('Donjon ve kuyu döndürülmez.');
  if (it.k === 'p' && !AED_ROT[AED.p[it.i][2]]) return showToast('Bu eşya döndürülmez.');
  const [x, z, r] = aedPos(it), nr = ((r + Math.PI / 2) % TAU + TAU) % TAU, why = aedCheck(it, aedBox(it, x, z, nr));
  if (why) return showToast('⚠️ Dönünce ' + why + '.');
  aedSetPos(it, x, z, Math.round(nr / (Math.PI / 2)) * Math.PI / 2); AED.dirty = true; aedApply();
}
function aedDelete() {
  const it = AED.sel; if (!it) return showToast('Önce bir şey seç.');
  if (it.k === 'v') return showToast('Mekânlar silinemez (oyunda gerekiyorlar); başka yere taşıyabilirsin.');
  const n = aedName(it);
  if (it.k === 'o') AED.o.splice(it.i, 1); else AED.p.splice(it.i, 1);
  AED.sel = null; AED.dirty = true; aedApply(); showToast('🗑️ ' + n + ' silindi.');
}
function aedAdd() {
  const [k, key] = $('aedAdd').value.split(':'); if (!key) return;
  const it = k === 'o' ? { k, i: AED.o.length } : { k, i: AED.p.length };
  if (k === 'o') AED.o.push([key, 0, 0, 0]); else AED.p.push([0, 0, key, 0]);
  const cx = aedSnap(AED.cam.x), cz = aedSnap(AED.cam.z);
  for (let rad = 0; rad <= 60; rad += 2) for (let a = 0; a < (rad ? 16 : 1); a++) {
    const x = aedSnap(cx + Math.sin(a / 16 * TAU) * rad), z = aedSnap(cz + Math.cos(a / 16 * TAU) * rad);
    if (aedCheck(it, aedBox(it, x, z, 0))) continue;
    aedSetPos(it, x, z, 0); AED.sel = it; AED.dirty = true; aedApply(); return;
  }
  if (k === 'o') AED.o.pop(); else AED.p.pop();
  showToast('⚠️ Görünen yerin yakınında boş yer bulunamadı.');
}
function aedWalls() {
  const W = SG, v = id => { const el = $(id); return el ? +el.value : NaN; };
  const old = AED.d, d = { ...old };
  d.CW = clamp(Math.round(v('aedW')) / 2, 50, 80); d.BZ = clamp(W.WZ + Math.round(v('aedD')), W.WZ + 40, 106);
  if (AED.city) d.IZ = clamp(W.WZ + Math.round(v('aedI')), W.WZ + 30, d.BZ - 20);
  d.st = clamp(Math.round(v('aedS')), 18, d.CW - d.sl - 6); d.kx = clamp(Math.round(v('aedK')), 30, d.CW - 10);
  if (Object.values(d).some(x => !Number.isFinite(x))) return showToast('⚠️ Sayıları kontrol et.');
  const fails = () => aedItems().filter(it => aedCheck(it, it.b, false)), was = new Set(fails().map(it => it.k + (it.k === 'v' ? it.id : it.i))); // önceden de çakışanlar sayılmaz
  AED.d = d; AVLU[AED.ck] = { d, o: AED.o, v: AED.v, p: AED.p }; sgDims(AED.city);
  const bad = fails().filter(it => !was.has(it.k + (it.k === 'v' ? it.id : it.i)));
  if (bad.length) {
    AED.d = old; AVLU[AED.ck].d = old; sgDims(AED.city);
    return showToast(`⚠️ ${bad.length} şey yeni surlara sığmıyor (ör. ${aedName(bad[0])}: ${aedCheck(bad[0], bad[0].b, false)}). Önce onları taşı.`, 6000);
  }
  AED.dirty = true; aedApply(); aedSyncInputs(); showToast('🧱 Surlar güncellendi.');
}
function aedSyncInputs() {
  const d = AED.d, s = (id, x) => { const el = $(id); if (el) el.value = Math.round(x); };
  s('aedW', d.CW * 2); s('aedD', d.BZ - SG.WZ); s('aedI', d.IZ - SG.WZ); s('aedS', d.st); s('aedK', d.kx);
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
  if (!confirm(`Bu bilgisayarda kayıtlı ${AED.city ? 'şehir' : 'kale'} düzeni silinsin ve oyundaki varsayılana dönülsün mü?`)) return;
  const s = aedStored(); delete s[AED.ck]; localStorage.setItem(AVLU_KEY, JSON.stringify(s));
  AVLU = avluLoad(); sgLayoutApply(AED.ck); sgVenuesApply(AED.ck);
  aedFromCurrent(); AED.sel = null; AED.dirty = false; aedApply(); aedSyncInputs();
  showToast('↺ Varsayılan düzene dönüldü.');
}
function aedClose() {
  if (!AED.on) return;
  if (AED.dirty && !confirm('Kaydedilmemiş değişiklikler var. Kaydetmeden çıkılsın mı?')) return;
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
  if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) { if (e.key === 'Enter' && e.target.type === 'number') aedWalls(); return; }
  const k = e.key.toLowerCase(), c = AED.cam, fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), st = Math.max(2, c.d * 0.04);
  if (k === 'r') aedRotate(); else if (k === 'delete' || k === 'backspace') aedDelete();
  else if (k === 'escape') { AED.sel = null; aedLines(); aedInfo(); }
  else if (k === 'q') c.yaw -= 0.15; else if (k === 'e') c.yaw += 0.15; else if (k === 'f9') aedClose();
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
