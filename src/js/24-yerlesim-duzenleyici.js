// ---------- 1.47: YERLEŞİM DÜZENLEME MODU ----------
// Menüden (☰ → 🛠️ Yerleşim düzenle) açılır. Kuş bakışı kamera, savaş sisi yok, yerleşke ekle / sil / taşı / görünüm seç.
// Oyun bu sırada durur ve gerçek yerleşkelere dokunulmaz: değişiklikler ED.list üzerinde yapılır, "Kaydet ve uygula" deyince
// düzen localStorage'a yazılır ve oyun yeniden açılır (yollar, ağaç temizliği, zemin düzlemesi yeni yerlere göre kurulur).
const ED = { list: [], sel: null, tool: 'sel', newK: 1, mesh: new Map(), ring: null, prev: null, ui: null, nextId: 200 };
const ED_TYPE_TR = { city: 'Şehir', castle: 'Kale', village: 'Köy' };
const ED_ICON = { city: '🏛️', castle: '🏰', village: '🏡' };
const ED_JOB_TR = { Fishing: 'Balıkçı', GrainMill: 'Değirmen', Livestock: 'Hayvancılık', Lumber: 'Oduncu', Mining: 'Madenci' };
const ED_R = { city: 34, castle: 28, village: 20 };

function edStyleOptions(type) {
  const opts = [['', 'Otomatik']];
  for (const k of [1, 2, 3, 4, 5]) {
    const kn = WORLD_KINGDOM_NAMES[k], key = type === 'city' ? 'City_' + kn + '_Flat' : type === 'castle' ? 'Castle_' + kn : 'Village_' + kn;
    const kl = KINGDOMS[k].n.split(' ')[0] + ' tarzı';
    if (MODELS[key]) opts.push([key, (type === 'village' ? 'Köy · ' : '') + kl + (type === 'city' ? ' · düz' : '')]);
    if (type === 'city' && MODELS['City_' + kn + '_Sloped']) opts.push(['City_' + kn + '_Sloped', kl + ' · eğimli']);
  }
  if (type === 'village') for (const j of WORLD_VILLAGE_JOBS) if (MODELS['Village_' + j]) opts.push(['Village_' + j, ED_JOB_TR[j] + ' köyü']);
  return opts;
}
// balıkçı köyü düzenleyicide de kıyıya oturur (1.90.0)
function edKiyi(e) { const s = edFake(e); if (!balikciMi(s)) return null; const k = kiyiBul(e.x, e.z, ED.list.filter(o => o !== e)); return k && { x: k.x, z: k.z, kiyi: { yaw: k.yaw, y: k.y } }; }
function edFake(e) { return { kiyi: e.kiyi, id: e.id, type: e.type, k: e.k, owner: e.k, x: e.x, z: e.z, name: e.name, style: e.st || undefined, yaw: e.r, nf: e.nf }; }
const edYaw = e => Number.isFinite(e.r) ? e.r : worldModelYaw(edFake(e));
const edDeg = e => Math.round((((edYaw(e) % TAU) + TAU) % TAU) * 180 / Math.PI) % 360;
const edDegText = e => edDeg(e) + '°' + (Number.isFinite(e.r) ? '' : ' (otomatik)');
function edBuild(e) {
  const old = ED.mesh.get(e); if (old) { worldDecorGroup.remove(old); old.traverse(o => { if (o.userData.own) o.geometry.dispose(); }); }
  delete villageJobCache[e.id];
  if (e.type === 'village') { const k = e.kiyi && e.kx === e.x && e.kz === e.z ? null : edKiyi(e); if (k) { Object.assign(e, k); e.kx = e.x; e.kz = e.z; } else if (!(e.kx === e.x && e.kz === e.z)) e.kiyi = undefined; }
  let m = makeWorldSettlementModel(edFake(e));
  if (!m) { // model yoksa basit bir kutu
    m = new THREE.Mesh(new THREE.BoxGeometry(16, 8, 16), new THREE.MeshStandardMaterial({ color: ownerCol(e.k) })); m.position.y = 4;
    const g = new THREE.Group(); g.add(m); m = g;
  }
  m.position.set(e.x + (m.userData.dx || 0), m.userData.y0 ?? HW(e.x, e.z), e.z + (m.userData.dz || 0));
  worldDecorGroup.add(m); ED.mesh.set(e, m);
}
function edCounts() { const c = { city: 0, castle: 0, village: 0 }; for (const e of ED.list) c[e.type]++; return c; }
function edCanPlace(x, z, self) {
  if (Math.max(Math.abs(x), Math.abs(z)) > 1260) return 'Haritanın kenarına yerleşke kurulmaz.';
  if (rivNear0(x, z).d < (self && self.type === 'village' ? 16 : 36)) return 'Nehire çok yakın.';
  if (inMountain(x, z, 4)) return 'Geçilemez dağ zirvesi.';
  for (const o of ED.list) if (o !== self && Math.hypot(o.x - x, o.z - z) < (o.type === 'village' || (self && self.type === 'village') ? 30 : 60)) return 'Başka bir yerleşkeye çok yakın.';
  return '';
}
function edSelect(e) { ED.sel = e; edUI(); }
function edNearest(x, z, mpp) {
  let best = null, bd = 1e9;
  for (const e of ED.list) { const d = Math.hypot(e.x - x, e.z - z); if (d < Math.max(ED_R[e.type], 22 * mpp) && d < bd) { bd = d; best = e; } }
  return best;
}
function edTap(cx, cy) {
  ptrVec.x = (cx / innerWidth) * 2 - 1; ptrVec.y = -(cy / innerHeight) * 2 + 1;
  raycaster.setFromCamera(ptrVec, camera);
  const hits = raycaster.intersectObjects(worldChunks.filter(c => c.g.visible).map(c => c.t), false);
  if (!hits.length) return;
  const p = hits[0].point, mpp = 2 * hits[0].distance * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / innerHeight;
  const near = edNearest(p.x, p.z, mpp), t = ED.tool;
  if (t === 'sel') return edSelect(near);
  if (t === 'del') {
    if (!near) return;
    if (near.id === 7) return showToast('🏡 Yeşilova hikâyenin köyü: silinemez.');
    ED.list.splice(ED.list.indexOf(near), 1);
    const m = ED.mesh.get(near); if (m) worldDecorGroup.remove(m); ED.mesh.delete(near);
    if (ED.sel === near) ED.sel = null;
    showToast('🗑️ ' + near.name + ' silindi.'); return edUI();
  }
  if (t === 'move') {
    if (near && near !== ED.sel) return edSelect(near);
    if (!ED.sel) return showToast('Önce taşınacak yerleşkeye dokun.');
    const why = edCanPlace(p.x, p.z, ED.sel); if (why) return showToast('⚠️ ' + why);
    ED.sel.x = Math.round(p.x); ED.sel.z = Math.round(p.z); edBuild(ED.sel); return edUI();
  }
  // ekleme araçları: city / castle / village
  const why = edCanPlace(p.x, p.z, { type: t }); if (why) return showToast('⚠️ ' + why);
  const n = ED.list.filter(e => e.type === t).length + 1;
  const e = { id: ED.nextId++, type: t, k: ED.newK, x: Math.round(p.x), z: Math.round(p.z), name: 'Yeni ' + ED_TYPE_TR[t] + ' ' + n, st: null, pid: undefined };
  if (t === 'village') { const pr = ED.list.filter(o => o.type !== 'village' && o.k === e.k).sort((a, b) => Math.hypot(a.x - e.x, a.z - e.z) - Math.hypot(b.x - e.x, b.z - e.z))[0]; e.pid = pr && pr.id; }
  ED.list.push(e); edBuild(e); ED.tool = 'sel'; edSelect(e);
}
// çerçeve başına: oyunu durdur, seçim halkası
function edTick() {
  if (worldState.wait) setTimeMode(0, 0);
  if (!ED.ring) {
    const g = new THREE.RingGeometry(0.92, 1, 40); g.rotateX(-Math.PI / 2);
    ED.ring = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffd23c, depthTest: false, transparent: true })); ED.ring.renderOrder = 999;
    worldDecorGroup.add(ED.ring);
  }
  const e = ED.sel; ED.ring.visible = !!e;
  if (e) {
    const y = HW(e.x, e.z) + 1.5; ED.ring.position.set(e.x, y, e.z);
    const mpp = 2 * camera.position.distanceTo(ED.ring.position) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / innerHeight;
    ED.ring.scale.setScalar(Math.max(ED_R[e.type] * 0.8, mpp * 20));
  }
}
function edLabels(seen) {
  for (const e of ED.list) {
    const k = 'ed' + e.id; seen.add(k);
    const sel = e === ED.sel, col = ownerCol(e.k), hOff = e.type === 'city' ? 15 : e.type === 'castle' ? 13 : 3.6;
    projectWorldLabel(k, e.x, HW(e.x, e.z) + hOff, e.z, `${ED_ICON[e.type]} ${e.name}${sel ? ' ◀' : ''}`, sel ? '#ffd23c' : col);
  }
}
// ---------- izohips (yükseklik eğrileri) ----------
// Bütün haritanın yüksekliği 2 m'lik ızgarada örneklenir; her 2,5 birimde ince, her 10 birimde kalın çizgi + yükseklik renk tonu.
// Arazinin üstüne oturan, yüksekliğe göre kıvrılan şeffaf bir levha olarak çizilir.
function edBuildIso() {
  const N = 1440, C = 2 * WORLD_HALF / N, hs = new Float32Array(N * N);
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) hs[r * N + c] = HW(-WORLD_HALF + c * C, -WORLD_HALF + r * C);
  const cv = document.createElement('canvas'); cv.width = cv.height = N;
  const g = cv.getContext('2d'), img = g.createImageData(N, N), d = img.data;
  const lv = (r, c) => Math.floor(hs[Math.min(N - 1, r) * N + Math.min(N - 1, c)] / 2.5);
  const put = (r, c, R, G, B, A) => { if (r >= N || c >= N) return; const i = (r * N + c) * 4; if (A >= d[i + 3]) { d[i] = R; d[i + 1] = G; d[i + 2] = B; d[i + 3] = A; } };
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const h = hs[r * N + c], t = Math.min(1, Math.max(0, h / 90));
    put(r, c, 40 + 215 * t, 150 - 40 * t + 70 * t * t, 60 + 150 * t * t, 52); // alçak: yeşil, yüksek: kahve → beyaz
  }
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const L = lv(r, c), lr = lv(r, c + 1), ld = lv(r + 1, c);
    for (const o of [lr, ld]) if (o !== L) {
      const major = Math.max(L, o) % 4 === 0, a = major ? [60, 30, 10, 235] : [90, 55, 25, 150];
      put(r, c, ...a); put(r + 1, c, ...a); put(r, c + 1, ...a); if (major) { put(r + 1, c + 1, ...a); put(r + 2, c, ...a); put(r, c + 2, ...a); }
    }
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv); tex.anisotropy = 4; tex.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.PlaneGeometry(2 * WORLD_HALF, 2 * WORLD_HALF, 480, 480); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, HW(p.getX(i), p.getZ(i)) + 0.8);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  m.renderOrder = 5; m.frustumCulled = false; worldDecorGroup.add(m); ED.isoMesh = m;
}
function edToggleIso() {
  ED.iso = !ED.iso;
  if (ED.iso && !ED.isoMesh) { showToast('🗻 İzohips hazırlanıyor…', 4000); setTimeout(() => { edBuildIso(); if (ED.isoMesh) ED.isoMesh.visible = ED.iso; edUI(); }, 60); }
  else if (ED.isoMesh) ED.isoMesh.visible = ED.iso;
  edUI();
}
// ---------- arayüz ----------
function edUI() {
  if (!ED.ui) {
    const st = document.createElement('style');
    st.textContent = '#edPanel{position:fixed;left:8px;top:54px;z-index:60;width:212px;max-height:calc(100vh - 130px);overflow:auto;background:rgba(22,18,12,.93);border:1px solid #d8b25a;border-radius:10px;padding:7px;color:#e9e4d8;font:12px system-ui,sans-serif}'
      + '#edPanel button,#edPanel select{font:12px system-ui,sans-serif;background:#2c2418;color:#f0e6c8;border:1px solid #6b5a33;border-radius:6px;padding:5px 4px;cursor:pointer}'
      + '#edPanel button.on{background:#a8802c;color:#fff;border-color:#ffd23c}#edPanel .g{display:grid;grid-template-columns:1fr 1fr;gap:4px;margin:4px 0}'
      + '#edPanel select{width:100%;margin:2px 0}#edPanel .t{font-weight:700;color:#d8b25a;margin:2px 0}#edPanel small{opacity:.8;display:block;margin:3px 0}';
    document.head.appendChild(st);
    const d = document.createElement('div'); d.id = 'edPanel'; document.body.appendChild(d); ED.ui = d;
    d.addEventListener('pointerdown', e => e.stopPropagation());
  }
  const d = ED.ui, c = edCounts(), e = ED.sel;
  const tb = (id, label) => `<button data-t="${id}" class="${ED.tool === id ? 'on' : ''}">${label}</button>`;
  const kOpts = [1, 2, 3, 4, 5].map(k => `<option value="${k}" ${(e ? e.k : ED.newK) === k ? 'selected' : ''}>${KINGDOMS[k].n}</option>`).join('');
  const sOpts = e ? edStyleOptions(e.type).map(([v, l]) => `<option value="${v}" ${(e.st || '') === v ? 'selected' : ''}>${l}</option>`).join('') : '';
  d.innerHTML = `<div class="t">🛠️ Yerleşim düzenleme</div>
  <div class="g">${tb('sel', '👆 Seç')}${tb('move', '↔️ Taşı')}${tb('city', '➕ Şehir')}${tb('castle', '➕ Kale')}${tb('village', '➕ Köy')}${tb('del', '🗑️ Sil')}</div>
  <div class="t">Krallık ${e ? '(seçili yerleşke)' : '(yeni eklenenler)'}</div><select id="edK">${kOpts}</select>
  ${e ? `<div class="t">Görünüm</div><select id="edS">${sOpts}</select><button id="edName" style="width:100%">✏️ Adı değiştir</button>
  <label style="display:flex;gap:5px;align-items:center;margin:4px 0"><input type="checkbox" id="edNF" ${e.nf || (e.st || '').endsWith('_Sloped') ? 'checked' : ''} ${(e.st || '').endsWith('_Sloped') ? 'disabled' : ''}> ⛰️ Zemini düzleme (doğal arazi, taban eteği)</label>
  <div class="t">Yön: <span id="edDeg">${edDegText(e)}</span></div><input id="edRot" type="range" min="0" max="359" value="${edDeg(e)}" style="width:100%"><div class="g"><button id="edRL">↺ −15°</button><button id="edRR">↻ +15°</button></div><button id="edRA" style="width:100%">🧭 Otomatik (yola baksın)</button>` : ''}
  <small>${e ? `Seçili: ${ED_ICON[e.type]} <b>${e.name}</b> (${ED_TYPE_TR[e.type]})` : 'Hiçbir şey seçili değil.'}<br>Toplam: ${c.city} şehir · ${c.castle} kale · ${c.village} köy</small>
  <div class="g"><button id="edTop">🦅 Kuş bakışı</button><button id="edAll">🗺️ Tüm harita</button></div>
  <button id="edIso" class="${ED.iso ? 'on' : ''}" style="width:100%">🗻 İzohips ${ED.iso ? '(açık)' : ''}</button>
  <button id="edExp" style="width:100%;margin-bottom:4px">📤 Haritayı dışa aktar (dosya)</button>
  <button id="edSave" style="width:100%;background:#2f6b34">💾 Kaydet ve uygula</button>
  <div class="g"><button id="edReset">♻️ Varsayılan</button><button id="edExit">✖ Çık</button></div>
  <small>Dokun: seç / yerleştir. Sürükle: kaydır. İki parmak ya da fare tekerleği: yakınlaş, eğ, döndür. Uygulayınca oyun yeniden açılır, yollar yeni yerlere göre kurulur.</small>`;
  d.querySelectorAll('button[data-t]').forEach(b => b.onclick = () => { ED.tool = b.dataset.t; edUI(); });
  $('edK').onchange = ev => { const k = +ev.target.value; if (e) { e.k = k; e.st = null; edBuild(e); } else ED.newK = k; ED.newK = k; edUI(); };
  if (e) {
    $('edS').onchange = ev => { e.st = ev.target.value || null; edBuild(e); edUI(); };
    const setR = r => { r = ((r % TAU) + TAU) % TAU; e.r = r; const m = ED.mesh.get(e); if (m) m.rotation.y = r; $('edRot').value = edDeg(e); $('edDeg').textContent = edDegText(e); };
    $('edNF').onchange = ev => { e.nf = ev.target.checked ? 1 : undefined; edBuild(e); edUI(); if (e.nf) showToast('⛰️ Zemin, kaydedip uygulayınca düzlenmeden kurulur; önizlemede arazi henüz eski.', 4500); };
    $('edRot').oninput = ev => setR(+ev.target.value * Math.PI / 180);
    $('edRL').onclick = () => setR(edYaw(e) - Math.PI / 12);
    $('edRR').onclick = () => setR(edYaw(e) + Math.PI / 12);
    $('edRA').onclick = () => { e.r = undefined; edBuild(e); edUI(); };
    $('edName').onclick = () => { const n = prompt('Yerleşkenin adı:', e.name); if (n && n.trim()) { e.name = n.trim().slice(0, 28); edUI(); } };
  }
  $('edTop').onclick = () => { worldTilt = 1.5; };
  $('edAll').onclick = () => { camAt = { x: 0, z: 0 }; worldYaw = 0; worldTilt = 1.5; worldZoom = 64; };
  $('edExp').onclick = edExport;
  $('edIso').onclick = edToggleIso;
  $('edSave').onclick = edSave;
  $('edReset').onclick = () => onay('Düzenlemeler silinsin ve yerleşkeler varsayılan yerlerine dönsün? Oyun yeniden açılır.', () => { localStorage.removeItem(SETTLE_LAYOUT_KEY); edReload(); }, { y: 'Sıfırla', d: 1 });
  $('edExit').onclick = () => edExit();
}
// Düzeni bir JSON dosyası olarak indirir ve panoya da kopyalar (nihai haritaya çevirmek için)
function edExport() {
  const txt = JSON.stringify({ v: 1, rev: DEFAULT_SETTLE_REV, list: ED.list.map(e => ({ id: e.id, type: e.type, k: e.k, x: e.x, z: e.z, name: e.name, st: e.st || undefined, r: e.r, nf: e.nf ? 1 : undefined, pid: e.pid })) }, null, 1);
  try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'application/json' })); a.download = 'sancak-yerlesim.json'; document.body.appendChild(a); a.click(); a.remove(); } catch (err) { }
  try { navigator.clipboard.writeText(txt); } catch (err) { }
  showToast('📤 sancak-yerlesim.json indirildi (ve panoya kopyalandı). Dosyayı bana ver, nihai harita yaparım.');
}
async function edReload() { try { if (typeof saveCampaign === 'function') await saveCampaign(); } catch (e) { } location.reload(); }
function edSave() {
  const c = edCounts();
  if (!ED.list.some(e => e.id === 7)) return showToast('Yeşilova silinmiş olamaz.');
  onay(`Düzen kaydedilsin mi? (${c.city} şehir, ${c.castle} kale, ${c.village} köy)\nOyun otomatik kaydedilip yeniden açılacak; "Devam" ile kaldığın yerden sürdürebilirsin.`, () => {
  localStorage.setItem(SETTLE_LAYOUT_KEY, JSON.stringify({ v: 1, rev: DEFAULT_SETTLE_REV, list: ED.list.map(e => ({ id: e.id, type: e.type, k: e.k, x: e.x, z: e.z, name: e.name, st: e.st || undefined, r: e.r, nf: e.nf ? 1 : undefined, pid: e.pid })) }));
  edReload(); }, { t: 'Düzeni kaydet', y: 'Kaydet' });
}
async function edLoadSloped() {
  const miss = Object.values(WORLD_KINGDOM_NAMES).map(k => 'City_' + k + '_Sloped').filter(k => !MODELS[k]);
  if (!miss.length) return;
  showToast('⏳ Eğimli şehir modelleri yükleniyor…', 4000);
  await Promise.all(miss.map(k => loadModel(k, 'assets/' + k + '.glb')));
}
async function edEnter() {
  if (editMode || !DEV || !DESKTOP) return; // 1.63.0: yalnız geliştirici, masaüstü
  if (gameState !== 'world') return showToast('Düzenleme modu yalnız dünya haritasında açılır.');
  if (mode !== 'solo') return showToast('Yerleşim düzenleme yalnız tek kişilik oyunda açılır.');
  if (typeof closeSettle === 'function' && uiSettle) closeSettle();
  $('hamMenu').classList.add('hidden');
  await edLoadSloped();
  if (editMode || gameState !== 'world') return;
  ED.list = SETTLEMENTS.map(s => ({ id: s.id, type: s.type, k: s.k, x: s.x, z: s.z, name: s.name, st: s.style || null, r: Number.isFinite(s.yaw) ? s.yaw : undefined, nf: s.nf ? 1 : undefined, pid: s.parentId, kiyi: s.kiyi, kx: s.kiyi && s.x, kz: s.kiyi && s.z }));
  ED.nextId = Math.max(200, ...ED.list.map(e => e.id + 1)); ED.sel = null; ED.tool = 'sel'; ED.newK = 1;
  for (const s of SETTLEMENTS) if (s.mesh) s.mesh.visible = false;
  ED.mesh.clear(); for (const e of ED.list) edBuild(e);
  ED.prev = { zoom: worldZoom, tilt: worldTilt, yaw: worldYaw, camAt };
  editMode = true;
  camera.near = 1; camera.far = 9000; camera.updateProjectionMatrix();
  worldZoom = 6; worldTilt = 1.1; setTimeMode(0, 0);
  edUI(); ED.ui.style.display = 'block';
  showToast('🛠️ Düzenleme modu: oyun durdu, sis kalktı. Kamera serbest.');
}
function edExit() {
  if (!editMode) return;
  editMode = false;
  for (const m of ED.mesh.values()) worldDecorGroup.remove(m);
  ED.mesh.clear(); if (ED.ring) ED.ring.visible = false;
  for (const s of SETTLEMENTS) if (s.mesh) s.mesh.visible = true;
  camera.near = 0.1; camera.far = 800; camera.updateProjectionMatrix();
  if (ED.prev) { worldZoom = ED.prev.zoom; worldTilt = ED.prev.tilt; worldYaw = ED.prev.yaw; camAt = ED.prev.camAt; }
  if (ED.isoMesh) ED.isoMesh.visible = false; ED.iso = false;
  if (ED.ui) ED.ui.style.display = 'none';
}
$('btnHamEdit').onclick = edEnter;
$('btnHamEdit').classList.toggle('hidden', !(DEV && DESKTOP)); // 1.63.0
