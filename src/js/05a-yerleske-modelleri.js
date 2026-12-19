// ---------- 1.46: DÜNYA HARİTASI YERLEŞKE MODELLERİ (Blender) ----------
// Köy, şehir ve kaleler Blender modelleriyle çizilir; model yüklenemezse eski kodla çizilen yapılar kullanılır.
// Kültür (krallık stili) yerleşkenin ilk krallığından gelir (s.k); ele geçirilince bina aynı kalır, sancak/renk şeridi sahibine göre boyanır.
const villageJobCache = {};
// Köy mesleği arazisinden: yüksek yer madenci, nehir kenarı balıkçı, gür orman oduncu; ovada değirmen / hayvancılık / krallık köyü sırayla
function worldVillageKey(s) {
  if (villageJobCache[s.id]) return villageJobCache[s.id];
  // nehir 70 m içinden geçiyor mu (merkez + 3 halka)
  let river = false;
  for (const R of [0, 25, 50, 70]) for (let i = 0; i < (R ? 8 : 1) && !river; i++) { const a = i / 8 * TAU, q = rivQ(s.x + Math.cos(a) * R, s.z + Math.sin(a) * R); if (q && q.d < q.w / 2 + 2) river = true; }
  let job;
  if (izoM(s.x, s.z) > 450) job = 'Mining';
  else if (river) job = 'Fishing';
  else if (forestN(s.x, s.z) > 0.68) job = 'Lumber';
  if (!job) {
    // ova köyü: aynı krallıktaki ova köyleri arasında sıra numarasına göre dağıt
    const mates = SETTLEMENTS.filter(x => x.type === 'village' && x.k === s.k).map(x => x.id).sort((a, b) => a - b), i = Math.max(0, mates.indexOf(s.id));
    job = ['GrainMill', 'Livestock', 'Home'][i % 3];
  }
  const key = 'Village_' + (job === 'Home' ? WORLD_KINGDOM_NAMES[s.k] || 'Arion' : job);
  return (villageJobCache[s.id] = MODELS[key] ? key : 'Village_' + (WORLD_KINGDOM_NAMES[s.k] || 'Arion'));
}
function worldModelKey(s) {
  if (s.style && MODELS[s.style]) return s.style; // 1.47: düzenleyiciden seçilen görünüm
  if (s.type === 'village') return worldVillageKey(s);
  const kn = WORLD_KINGDOM_NAMES[s.k] || 'Arion';
  if (s.type === 'castle') return 'Castle_' + kn;
  // 1.46.1: şehrin altındaki zemin eğimliyse "Sloped" (basamaklı temel), düzse "Flat" modeli
  let lo = 1e9, hi = -1e9;
  for (const [dx, dz] of [[0, 0], [12, 0], [-12, 0], [0, 12], [0, -12], [9, 9], [-9, 9], [9, -9], [-9, -9]]) { const h = HW(s.x + dx, s.z + dz); lo = Math.min(lo, h); hi = Math.max(hi, h); }
  const sl = 'City_' + kn + '_Sloped';
  return hi - lo > 1.2 && MODELS[sl] ? sl : 'City_' + kn + '_Flat';
}
// Ön yüz (kapı) yola baksın: yerleşkeye bağlanan yolun karşı ucuna döner. Yol yoksa s.id'ye göre sabit bir yön.
function worldModelYaw(s) {
  if (Number.isFinite(s.yaw)) return s.yaw; // 1.47.3: düzenleyiciden elle seçilen yön
  let best = null, bd = 0;
  for (const [ax, az, bx, bz] of ROADS) {
    let dx, dz;
    if (Math.hypot(ax - s.x, az - s.z) < 2) { dx = bx - ax; dz = bz - az; }
    else if (Math.hypot(bx - s.x, bz - s.z) < 2) { dx = ax - bx; dz = az - bz; }
    else continue;
    const d = Math.hypot(dx, dz);
    if (d > bd) { bd = d; best = [dx, dz]; }
  }
  return best ? Math.atan2(best[0], best[1]) : ((s.id * 2.399) % TAU);
}
// 1.47.4: doğal zeminde (düzlenmemiş) duran yerleşkenin tabanı yamacın alçak yanında havada kalmasın diye taban eteği: taban plakasının çevresinden araziye kadar inen dikey duvar.
// Model, ayak izinin en alçak ve en yüksek arazisinin ortasına oturur (g.userData.y0).
function addWorldSkirt(s, g, key, yaw) {
  const parts = bakeWorldModel(key); let base = null;
  for (const p of parts) if (!base || p.geo.boundingBox.min.y < base.geo.boundingBox.min.y) base = p;
  if (!base) return;
  const bb = base.geo.boundingBox, c = Math.cos(yaw), sn = Math.sin(yaw), W = (lx, lz) => [s.x + lx * c + lz * sn, s.z - lx * sn + lz * c];
  const x0 = bb.min.x + 0.05, x1 = bb.max.x - 0.05, z0 = bb.min.z + 0.05, z1 = bb.max.z - 0.05;
  let lo = 1e9, hi = -1e9;
  for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) { const [wx, wz] = W(x0 + (x1 - x0) * i / 6, z0 + (z1 - z0) * j / 6), h = HW(wx, wz); lo = Math.min(lo, h); hi = Math.max(hi, h); }
  const y0 = (lo + hi) / 2, top = bb.min.y + 0.25, pts = [];
  const edge = (ax, az, bx, bz) => { const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 1.5)); for (let i = 0; i < n; i++) pts.push([ax + (bx - ax) * i / n, az + (bz - az) * i / n]); };
  edge(x0, z0, x1, z0); edge(x1, z0, x1, z1); edge(x1, z1, x0, z1); edge(x0, z1, x0, z0);
  const pos = [], idx = [];
  pts.forEach(([lx, lz]) => { const [wx, wz] = W(lx, lz); pos.push(lx, top, lz, lx, Math.min(HW(wx, wz) - y0 - 0.4, bb.min.y), lz); });
  const n = pts.length;
  for (let i = 0; i < n; i++) { const a = i * 2, b = ((i + 1) % n) * 2; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const m = base.mat.clone(); m.side = THREE.DoubleSide;
  const sk = new THREE.Mesh(geo, m); sk.castShadow = true; sk.receiveShadow = true; g.add(sk);
  g.userData.y0 = y0;
}
// Yerleşkenin modelini döndürür (yoksa null: eski çizim kullanılır)
function makeWorldSettlementModel(s) {
  const key = worldModelKey(s);
  if (!MODELS[key]) return null;
  for (const m of mat.roofK) m.side = THREE.DoubleSide; // sahibin rengiyle boyanan sancak/şerit iki yüzden görünür
  const g = worldModelInstance(key, mat.roofK[s.owner] || mat.roofRed);
  if (!g) return null;
  g.rotation.y = worldModelYaw(s);
  if (s.nf || (s.style && s.style.endsWith('_Sloped'))) addWorldSkirt(s, g, key, g.rotation.y);
  g.userData.worldModel = key;
  return g;
}
