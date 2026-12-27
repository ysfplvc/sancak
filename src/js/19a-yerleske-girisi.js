// ---------- 1.40: YERLEŞKEYE DOKUN, GİRİŞİNE YÜRÜ ----------
// Kale ve şehre güneydeki kapıdan, köye her yönden girilir. Pencere girişe varınca açılır.

// Sur yarı ölçüleri: mapCastleGB ile aynı rastgele sıra kullanılır
function castleDims(s) {
  const city = s.type === 'city', r = rng(s.id * 7919 + (city ? 31 : 17));
  const Rx = (city ? 11 : 7.2) * (0.92 + r() * 0.22);
  return { Rx, Rz: Rx * (0.78 + r() * 0.34) };
}
// 1.47.11: Blender modeli olan kale/şehirde ölçü modelin kutusundan, kapı yönü modelin dönüşünden gelir (kapı modelin +z yüzünde).
// Rx: yan yarı genişlik, Rz: kapı tarafı, Rb: arka taraf, c/sn: dönüş. Modeli olmayan (eski çizim) yerleşkede kapı hep güneyde.
function seatDims(s) {
  const key = s.mesh && s.mesh.userData.worldModel;
  if (key && MODELS[key]) {
    const b = modelBox(key);
    const yaw = s.mesh.rotation.y;
    return { Rx: Math.max(-b.min.x, b.max.x), Rz: b.max.z, Rb: -b.min.z, c: Math.cos(yaw), sn: Math.sin(yaw) };
  }
  const d = castleDims(s); return { Rx: d.Rx, Rz: d.Rz, Rb: d.Rz, c: 1, sn: 0 };
}
// yerleşkenin yerel ekseninden (lx: yan, lz: kapıya doğru) dünyaya
const seatW = (s, D, lx, lz) => [s.x + lx * D.c + lz * D.sn, s.z - lx * D.sn + lz * D.c];
const VILLAGE_STOP = 6.8;
// Girişin yeri: kale/şehirde kapının önü, köyde geldiğin yön
function entryPoint(s, from) {
  if (s.type !== 'village') { const D = seatDims(s); return seatW(s, D, 0, D.Rz + 1.8); }
  let a = from ? Math.atan2(from.x - s.x, from.z - s.z) : 0;
  if (s.kiyi) { const k = s.kiyi.yaw + Math.PI, d = from ? angDiff(a, k) : 0; a = k + clamp(d, -1.2, 1.2); if (!wet(s.x + Math.sin(a) * VILLAGE_STOP, s.z + Math.cos(a) * VILLAGE_STOP)) return [s.x + Math.sin(a) * VILLAGE_STOP, s.z + Math.cos(a) * VILLAGE_STOP]; } // kıyı köyüne kara tarafından girilir
  for (const off of [0, 0.8, -0.8, 1.6, -1.6, Math.PI]) {
    const x = s.x + Math.sin(a + off) * VILLAGE_STOP, z = s.z + Math.cos(a + off) * VILLAGE_STOP;
    if (!wet(x, z)) return [x, z];
  }
  return [s.x, s.z + VILLAGE_STOP];
}
function nearEntrance(p, s) {
  if (p.inS === s.id + 1) return true;
  const d = Math.hypot(p.x - s.x, p.z - s.z);
  if (s.type === 'village') return d < 8.5;
  const [gx, gz] = entryPoint(s);
  return Math.hypot(p.x - gx, p.z - gz) < 5 || d < 6;
}
// Surların içinden geçmemek için köşelerden dolanan yol
function entryRoute(p, s) {
  if (s.type === 'village') return [entryPoint(s, p)];
  const D = seatDims(s), { Rx, Rz, Rb } = D, gate = entryPoint(s);
  // birliğin yeri yerleşkenin yerel ekseninde (dz > 0: kapı tarafı)
  const wx = p.x - s.x, wz = p.z - s.z, dx = wx * D.c - wz * D.sn, dz = wx * D.sn + wz * D.c, side = (dx >= 0 ? 1 : -1) * (Rx + 4), pts = [];
  if (dz < Rz + 0.5) {
    if (dz < -Rb && Math.abs(dx) < Rx + 2) pts.push(seatW(s, D, side, -Rb - 4));
    if (Math.abs(dx) >= Rx + 2 || dz < -Rb) pts.push(seatW(s, D, side, Rz + 3));
  }
  pts.push(gate);
  return pts;
}

let settleGo = null, uiSettle = 0, uiShutIn = 0; // yalnız yerel arayüz: kayda ve ağa girmez
function closeSettle() {
  const p = worldState.parties[mySlot()];
  uiSettle = 0; uiShutIn = (p && p.inS) || 0;
  lastRenderedSettleKey = '';
  $('settlementPanel').classList.add('hidden');
}
function legTo(pt) {
  const [x, z] = walkTo(clamp(pt[0], -WORLD_HALF, WORLD_HALF), clamp(pt[1], -WORLD_HALF, WORLD_HALF), true);
  settleGo.wp = [x, z];
}
function goSettle(s) {
  const p = worldState.parties[mySlot()];
  if (!p || PL(mySlot()).captive > 0) return;
  settleGo = null; uiShutIn = 0; lastRenderedSettleKey = '';
  if (nearEntrance(p, s)) { uiSettle = s.id + 1; return; }
  uiSettle = 0;
  settleGo = { id: s.id, pts: entryRoute(p, s), i: 0, wp: null };
  legTo(settleGo.pts[0]);
  showToast(s.type === 'village' ? `🚶 ${s.name} yolundasın.` : `🚶 ${s.name} kapısına gidiyorsun.`);
}
// Her karede: yol adımlarını ilerletir, açılacak yerleşkeyi döndürür
function panelSettle() {
  const p = worldState.parties[mySlot()];
  if (!p || PL(mySlot()).captive > 0) { settleGo = null; uiSettle = 0; return null; }
  if (settleGo) {
    const tx = mode === 'client' ? p.goalX : p.tx, tz = mode === 'client' ? p.goalZ : p.tz;
    const s = SETTLEMENTS.find(x => x.id === settleGo.id), [wx, wz] = settleGo.wp;
    // başka bir emir (yürüme, takip, savaş, esaret) hedefi değiştirdiyse vazgeç
    if (!s || p.fol || Math.abs(tx - wx) + Math.abs(tz - wz) > 0.6) settleGo = null;
    else if (Math.hypot(p.x - wx, p.z - wz) < 1.3) {
      if (++settleGo.i < settleGo.pts.length) legTo(settleGo.pts[settleGo.i]);
      else { uiSettle = s.id + 1; settleGo = null; lastRenderedSettleKey = ''; }
    }
  }
  if (p.inS && p.inS !== uiShutIn) uiSettle = p.inS;
  if (!p.inS) uiShutIn = 0;
  if (!uiSettle) return null;
  const s = SETTLEMENTS.find(x => x.id === uiSettle - 1);
  if (!s || !nearEntrance(p, s)) { uiSettle = 0; return null; }
  return s;
}

// Dokunulan yerleşke: modelin kendisi, yerdeki alanı ya da ekranda görünen adı (1.47.11)
// Eskiden ekrandaki izdüşüme bakılıyordu: alçak açıda ufuktaki uzak bir yerleşke, boş yere yapılan dokunuşu "kendine" çekiyordu.
function pickSettlement(cx, cy, hit) {
  const groundD = hit ? hit.distanceTo(raycaster.ray.origin) : Infinity;
  const meshes = []; for (const s of SETTLEMENTS) if (s.mesh && s.mesh.visible) meshes.push(s.mesh);
  const mh = raycaster.intersectObjects(meshes, true);
  if (mh.length && mh[0].distance < groundD + 0.5) {
    for (let o = mh[0].object; o; o = o.parent) { const s = SETTLEMENTS.find(x => x.mesh === o); if (s) return s; }
  }
  if (hit) for (const s of SETTLEMENTS) {
    const R = s.type !== 'village' ? Math.max(seatDims(s).Rx, seatDims(s).Rz) + 1 : 9;
    if (Math.hypot(hit.x - s.x, hit.z - s.z) < R) return s;
  }
  let best = null, bd = 1e9;
  for (const s of SETTLEMENTS) { // yalnız ekranda gerçekten görünen ad etiketi
    const el = labelEls.get('settle' + s.id); if (!el || el.style.display === 'none') continue;
    const r = el.getBoundingClientRect(); if (!r.width) continue;
    if (cx < r.left - 6 || cx > r.right + 6 || cy < r.top - 6 || cy > r.bottom + 6) continue;
    const d = Math.hypot(cx - (r.left + r.right) / 2, cy - (r.top + r.bottom) / 2);
    if (d < bd) { bd = d; best = s; }
  }
  return best;
}

// Pencerenin arka planı: yerleşkenin o anki gerçek görüntüsü
let shotKey = '';
function settleShot(s) {
  const key = `${s.id}_${s.owner}_${s.raid > 0}_${!!s.bs}`;
  if (key === shotKey) return;
  shotKey = key;
  const cam = camera.clone(), y = HW(s.x, s.z);
  const D = s.type === 'village' ? 19 : s.type === 'castle' ? 27 : 36;
  cam.position.set(s.x + D * 0.25, y + D * 0.62, s.z + D);
  cam.lookAt(s.x, y + 1, s.z);
  cam.updateMatrixWorld();
  renderer.render(scene, cam);
  const src = renderer.domElement, c = document.createElement('canvas');
  c.width = 900; c.height = 420;
  const k = Math.max(c.width / src.width, c.height / src.height), sw = c.width / k, sh = c.height / k;
  c.getContext('2d').drawImage(src, (src.width - sw) / 2, (src.height - sh) / 2, sw, sh, 0, 0, c.width, c.height);
  renderer.render(scene, camera); // ekranı eski görüntüye döndür
  $('settlementPanel').style.setProperty('--shot', `url(${c.toDataURL('image/jpeg', 0.82)})`);
}

// Düğmeyi simge + başlık + alt yazı olarak çizer
function fillBtn(b, label) {
  const m = label.match(/^(\S+)\s+([\s\S]*)$/);
  if (!m || /^[+−]/.test(m[1])) { b.textContent = label; return; }
  let title = m[2], sub = '';
  const p = title.indexOf(' ('), q = title.indexOf(' · ');
  if (p > 0 && title.endsWith(')')) { sub = title.slice(p + 2, -1); title = title.slice(0, p); }
  else if (q > 0) { sub = title.slice(q + 3); title = title.slice(0, q); }
  const cnt = title.match(/^(.*) (\[\d+\]|\+\d+ Moral)$/); // adet ve moral alt satıra
  if (cnt) { title = cnt[1]; sub = sub ? `${cnt[2]} · ${sub}` : cnt[2]; }
  const mk = (cls, t) => { const e = document.createElement('span'); e.className = cls; e.textContent = t; return e; };
  const tx = mk('sp-tx', ''); tx.appendChild(mk('sp-t', title)); if (sub) tx.appendChild(mk('sp-s', sub));
  b.classList.add('sp-btn');
  b.appendChild(mk('sp-ic', m[1])); b.appendChild(tx);
}
const colOf = label => /^(💰|📜|✖️ Görevi|✖️ Sözleşmeyi|👑|💔|💬|📦|✉️|⛓️|🕵️|🧱|🏰|🍷)/.test(label) ? 'spColL' // 1.51.0: paralı askerlik de solda; 2.5.0: yapılar, salon ve ziyafet de
  : /^(🔥|⚔️|🛡️|🏳️|⏳|🔨|✅|🔁|⬆️|🚩)/.test(label) ? 'spColM' : 'settleActions';

// İlişki ve askeri güç kartları
function settleCards(s, ms) {
  const srel = s.rel || 0, seat = s.type !== 'village', pool = s.pool || [];
  const mood = srel <= -20 ? 'Düşmanca' : srel <= -10 ? 'Şüpheci' : srel < 0 ? 'Soğuk' : srel < 30 ? 'Tarafsız' : 'Dost';
  const bar = (p, cls) => `<div class="sp-bar ${cls}"><i style="width:${clamp(p, 2, 100)}%"></i></div>`;
  $('spRel').innerHTML = `<div class="sp-big">🤝 İlişki: ${srel > 0 ? '+' : ''}${srel} <small>(${mood})</small></div>${bar((srel + 100) / 2, 'rel')}`
    + (s.owner !== 0 ? `<div class="sp-row">Krallıkla ilişki: ${kFavor(ms, s.owner)}</div>` : '') + (ypTxt(s) ? `<div class="sp-row">🧱 ${ypTxt(s)}</div>` : ''); // 1.96.0
  const gp = seat ? garPowShown(s) : 0;
  if (!seat) { $('spMil').innerHTML = `<div class="sp-big">🌾 Köy halkı</div>`; return; }
  // 1.51.0: garnizonun piyade / okçu / atlı sayısı ve "Detay" ile birlik birlik dökümü (misafirde yalnız yakındaysa bilinir)
  const gar = mode === 'client' && !(s.garT && performance.now() - s.garT < 6000) ? null : s.gar || {};
  let h = `<div class="sp-big">🏰 Garnizon: ⚡${gp}${gar ? `<button class="btn xs sp-det" id="spGarDet">${spGarOpen ? 'Gizle' : 'Detay'}</button>` : ''}</div>${bar(gp / 12, 'gar')}`;
  if (gar) {
    const br = { inf: 0, rng: 0, cav: 0 }, keys = Object.keys(gar).filter(k => gar[k] > 0 && TROOP_TYPES[k]);
    for (const k of keys) br[TROOP_TYPES[k].branch] += gar[k];
    h += `<div class="sp-row">🛡️ ${br.inf} Piyade · 🏹 ${br.rng} Okçu · 🐎 ${br.cav} Atlı</div>`;
    if (spGarOpen) h += `<div class="sp-garl">${keys.sort((a, b) => TROOP_TYPES[a].branch.localeCompare(TROOP_TYPES[b].branch) || TROOP_TYPES[a].tier - TROOP_TYPES[b].tier)
      .map(k => `<div><span>${TROOP_TYPES[k].name}</span><b>${gar[k]}</b></div>`).join('') || '<div>Garnizon boş.</div>'}</div>`;
  } else h += `<div class="sp-row">Birlik dökümü için yaklaş.</div>`;
  $('spMil').innerHTML = h;
  if ($('spGarDet')) $('spGarDet').onclick = () => { spGarOpen = !spGarOpen; lastRenderedSettleKey = ''; };
}
// Pencere kaydırmasız sığsın diye küçülür; 2.5.0: en çok %10, yazılar okunur kalsın (gerisi kaydırılır)
function fitPanel() {
  const p = $('settlementPanel'), st = p.style;
  if (p.classList.contains('hidden')) return;
  if (innerWidth <= 560) { st.width = st.maxHeight = st.transform = ''; return; }
  const bar = $('statBar').getBoundingClientRect().height || 48, avail = innerHeight - bar - 14, maxW = innerWidth - 12;
  st.maxHeight = 'none';
  st.width = Math.min(960, maxW) + 'px';
  const fit = () => Math.max(0.9, Math.min(1, avail / (p.scrollHeight + p.offsetHeight - p.clientHeight)));
  let z = fit();
  if (z < 1) { st.width = Math.min(1100, maxW / z) + 'px'; z = Math.min(fit(), maxW / parseFloat(st.width)); }
  st.maxHeight = avail / z + 'px';
  st.transform = `translateX(-50%) scale(${z})`;
}
addEventListener('resize', () => requestAnimationFrame(fitPanel));
$('settleClose').onclick = closeSettle;
// 1.44: küçült / büyüt ve ticaret sayfasından geri
$('settleMin').onclick = () => { spMin = !spMin; lastRenderedSettleKey = ''; };
$('settleBack').onclick = () => { spPage = 'main'; cvPickCity = -1; bizPickSid = -1; lastRenderedSettleKey = ''; };
