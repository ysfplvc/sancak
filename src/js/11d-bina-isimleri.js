// ---------- 1.75.0: GEZİNTİDE BİNA İSİMLERİ VE "YAPILARI GÖSTER" DÜĞMESİ ----------
// Binaya yaklaşıp bakınca adı görünür. 📍 düğmesi (klavyede H) girilebilen yapıların adını ve uzaklığını ekranda, yerini küçük haritada gösterir.
const WT_FAR = 16;            // bakılan binanın adı en çok bu uzaklıktan görünür (m)
let walkShow = false;
const wtEls = new Map();
const WT_N = [[/^keep/, '🏯 İç hisar'], [/^well/, '🪣 Kuyu'], [/Barracks/, '🛡️ Kışla'], [/Stable/, '🐎 Ahır'], [/Training/, '🎯 Talim alanı'], [/L_2Story/, '🏘️ Konak'], [/^House/, '🏠 Ev']];
const wtName = o => (WT_N.find(q => q[0].test(o[6] || o[4] || '')) || [])[1] || '';
function wtLook(me) { // kameranın baktığı yönde ilk bina: [ad, x, z]
  const S = siegeState, d = camera.getWorldDirection(wtLook.v || (wtLook.v = new THREE.Vector3())), l = Math.hypot(d.x, d.z) || 1, dx = d.x / l, dz = d.z / l;
  for (let t = 1; t <= WT_FAR; t += 0.5) {
    const x = me.x + dx * t, z = (me.z + dz * t) * S.sw, hit = (a, b, c, e) => Math.abs(x - a) < c + 0.3 && Math.abs(z - b) < e + 0.3;
    const v = walkVenues.find(q => hit(q.x, q.z, q.hx, q.hz) || q.id === 'salon' && Math.hypot(x - q.ex, z - q.ez) < 3); if (v) return [`${v.ic} ${v.n}`, x, z * S.sw, v.id];
    const o = !S.koy && SG.obs.find(q => q[4] !== 'ks' && hit(q[0], q[1], q[2], q[3]) && wtName(q)); if (o) return [wtName(o), x, z * S.sw, ''];
  }
  return null;
}
let wtMap = [0, 0, 0], wtMapT = 0; // küçük harita ve düğmesinin kapladığı yer: [sol, sağ, alt]
let wtBox = []; // bu karede yerleşen etiketler: üst üste binen yukarı kayar
function wtPut(k, html, x, y, z, big) {
  let el = wtEls.get(k);
  if (!el) { el = document.createElement('div'); el.className = 'wlabel wt'; $('walkTags').appendChild(el); wtEls.set(k, el); }
  if (el._h !== html) { el._h = html; el.innerHTML = html; el._w = 0; }
  el.classList.toggle('big', !!big);
  const p = (wtPut.v || (wtPut.v = new THREE.Vector3())).set(x, y, z).project(camera), on = p.z < 1 && Math.abs(p.x) < 1.05;
  el.style.display = on ? 'block' : 'none'; el._on = 1; if (!on) return;
  if (!el._w) { el._w = el.offsetWidth; el._t = el.offsetHeight; }
  const w = el._w / 2 + 4, h = el._t + 3, X0 = (p.x * 0.5 + 0.5) * innerWidth; let Y = clamp((-p.y * 0.5 + 0.5) * innerHeight, h + 34, innerHeight - 90);
  const B = wtMap, by = Y - h < B[2], X = clamp(X0, by && B[0] < innerWidth / 2 ? B[1] + w : w, by && B[0] > innerWidth / 2 ? B[0] - w : innerWidth - w); // küçük haritanın altına girmez
  for (let n = 0; n < 6; n++) { const q = wtBox.find(b => Math.abs(b[0] - X) < b[2] + w && Y > b[1] - b[3] && Y - h < b[1]); if (!q) break; Y = q[1] - q[3]; }
  if (Y < h) Y = wtBox.reduce((m, b) => Math.max(m, b[1]), 0) + h; // yukarıda yer kalmadı: en alta
  wtBox.push([X, Y, w, h]); el.style.left = `${X}px`; el.style.top = `${Y}px`;
}
const walkTagsOn = () => gameState === 'battle' && siegeState.active && siegeState.walk && !siegeState.arena && !innView && !innGo;
function walkTags() { // her karede, kamera yerleştikten sonra
  for (const el of wtEls.values()) el._on = 0;
  wtBox = [];
  if (walkTagsOn() && performance.now() - wtMapT > 1000) { wtMapT = performance.now(); const a = $('bmap').getBoundingClientRect(), b = $('bYer').getBoundingClientRect(); wtMap = [Math.min(a.left, b.left), Math.max(a.right, b.right), Math.max(a.bottom, b.bottom)]; }
  const me = walkTagsOn() ? myUnitNow() : null;
  if (me && !me.dead) {
    const S = siegeState, L = me.onWall ? null : wtLook(me);
    if (L) wtPut('look', L[0], L[1], 3.4, L[2], 1); // bakılan binanın adı önce yerleşir
    if (walkShow) for (const v of walkVenues) if (!L || L[3] !== v.id) wtPut(v.id, `${v.ic} ${v.n}<br><small>${Math.round(Math.hypot(me.x - v.ex, me.z * S.sw - v.ez))} m</small>`, v.ex, 4.2, v.ez * S.sw);
  }
  for (const el of wtEls.values()) if (!el._on) el.style.display = 'none';
}
function setWalkShow(on) { walkShow = on; $('bYer').classList.toggle('on', on); }
$('bYer').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); setWalkShow(!walkShow); });
