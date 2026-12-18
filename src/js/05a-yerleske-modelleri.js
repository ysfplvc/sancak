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
// Yerleşkenin modelini döndürür (yoksa null: eski çizim kullanılır)
function makeWorldSettlementModel(s) {
  const key = worldModelKey(s);
  if (!MODELS[key]) return null;
  for (const m of mat.roofK) m.side = THREE.DoubleSide; // sahibin rengiyle boyanan sancak/şerit iki yüzden görünür
  const g = worldModelInstance(key, mat.roofK[s.owner] || mat.roofRed);
  if (!g) return null;
  g.rotation.y = worldModelYaw(s);
  g.userData.worldModel = key;
  return g;
}
