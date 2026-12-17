// ---------- 1.40: YERLEŞKEYE DOKUN, GİRİŞİNE YÜRÜ ----------
// Kale ve şehre güneydeki kapıdan, köye her yönden girilir. Pencere girişe varınca açılır.

// Sur yarı ölçüleri: mapCastleGB ile aynı rastgele sıra kullanılır
function castleDims(s) {
  const city = s.type === 'city', r = rng(s.id * 7919 + (city ? 31 : 17));
  const Rx = (city ? 11 : 7.2) * (0.92 + r() * 0.22);
  return { Rx, Rz: Rx * (0.78 + r() * 0.34) };
}
const VILLAGE_STOP = 6.8;
// Girişin yeri: kale/şehirde kapının önü, köyde geldiğin yön
function entryPoint(s, from) {
  if (s.type !== 'village') return [s.x, s.z + castleDims(s).Rz + 1.8];
  const a = from ? Math.atan2(from.x - s.x, from.z - s.z) : 0;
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
  const { Rx, Rz } = castleDims(s), gate = entryPoint(s);
  const dx = p.x - s.x, dz = p.z - s.z, side = (dx >= 0 ? 1 : -1) * (Rx + 4), pts = [];
  if (dz < Rz + 0.5) {
    if (dz < -Rz && Math.abs(dx) < Rx + 2) pts.push([s.x + side, s.z - Rz - 4]);
    if (Math.abs(dx) >= Rx + 2 || dz < -Rz) pts.push([s.x + side, s.z + Rz + 3]);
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

// Dokunulan yerleşke: ekrandaki gövdesi, adı ya da yerdeki alanı
const _sv = new THREE.Vector3();
function pickSettlement(cx, cy, hit) {
  let best = null, bd = 1e9;
  const scr = (x, y, z) => {
    _sv.set(x, y, z).project(camera);
    return _sv.z > 1 ? null : [(_sv.x + 1) / 2 * innerWidth, (1 - _sv.y) / 2 * innerHeight];
  };
  for (const s of SETTLEMENTS) {
    const seat = s.type !== 'village', R = seat ? castleDims(s).Rx + 1 : 9, y = HW(s.x, s.z);
    if (hit && Math.hypot(hit.x - s.x, hit.z - s.z) < R) return s;
    const c = scr(s.x, y + 2, s.z); if (!c) continue;
    const e = scr(s.x + R, y + 2, s.z), top = scr(s.x, y + (seat ? 12 : 6), s.z);
    const rpx = Math.max(26, e ? Math.hypot(e[0] - c[0], e[1] - c[1]) * 0.85 : 0);
    const d = Math.hypot(c[0] - cx, c[1] - cy), dt = top ? Math.hypot(top[0] - cx, top[1] - cy) : 1e9;
    const m = d < rpx ? d : (dt < 40 ? dt : 1e9);
    if (m < bd) { bd = m; best = s; }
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
const colOf = label => /^(💰|📜 Muhtardan|📜 Komutandan|✖️ Görevi|👑|💔|💬|📦|✉️)/.test(label) ? 'spColL'
  : /^(🔥|⚔️|🛡️|🏳️|⏳|🔨|✅|🔁|⬆️|🚩)/.test(label) ? 'spColM' : 'settleActions';

// İlişki ve askeri güç kartları
function settleCards(s, ms) {
  const srel = s.rel || 0, seat = s.type !== 'village', pool = s.pool || [];
  const mood = srel <= -20 ? 'Düşmanca' : srel <= -10 ? 'Şüpheci' : srel < 0 ? 'Soğuk' : srel < 30 ? 'Tarafsız' : 'Dost';
  const bar = (p, cls) => `<div class="sp-bar ${cls}"><i style="width:${clamp(p, 2, 100)}%"></i></div>`;
  $('spRel').innerHTML = `<div class="sp-big">🤝 İlişki: ${srel > 0 ? '+' : ''}${srel} <small>(${mood})</small></div>${bar((srel + 100) / 2, 'rel')}`
    + (s.owner !== 0 ? `<div class="sp-row">İtibar: ${kFavor(ms, s.owner)}</div>` : '');
  const n = k => pool.filter(x => x === k).length;
  const gp = seat ? garPowShown(s) : 0;
  $('spMil').innerHTML = (seat ? `<div class="sp-big">🏰 Garnizon: ⚡${gp}</div>${bar(gp / 12, 'gar')}` : `<div class="sp-big">🌾 Köy halkı</div>`)
    + `<div class="sp-row">Gönüllüler: ${n('inf1')} Piyade, ${n('rng1')} Okçu, ${n('cav1')} Atlı</div>`;
}
// Pencere kaydırmasız sığsın: büyük ekranda olduğu gibi, küçükte oranı korunarak küçülür
function fitPanel() {
  const p = $('settlementPanel'), st = p.style;
  if (p.classList.contains('hidden')) return;
  if (innerWidth <= 560) { st.width = st.maxHeight = st.transform = ''; return; }
  const bar = $('statBar').getBoundingClientRect().height || 48, avail = innerHeight - bar - 14, maxW = innerWidth - 12;
  st.maxHeight = 'none';
  st.width = Math.min(960, maxW) + 'px';
  const fit = () => Math.max(0.55, Math.min(1, avail / (p.scrollHeight + 4)));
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
