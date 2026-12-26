// ---------- 1.38: KRALLIKLAR VE 85 YERLEŞKE (5 krallık × 3 şehir + 5 kale + 9 köy) ----------
// Sahip: 0 = oyuncuların Sancak'ı, 1-5 = krallıklar
// Coğrafya: Kayra doğu, Safarid güney, Arion batı, Severia kuzeydoğu, Valen kuzeybatı
const KINGDOMS = [
  { n: 'Sancak', c: '#6d9ae6' },
  { n: 'Kayra Beyliği', c: '#2ec4b6' },       // doğu bozkırı
  { n: 'Safarid Sultanlığı', c: '#f2a93b' },  // güney
  { n: 'Arion Krallığı', c: '#d04a5c' },      // batı
  { n: 'Severia Knezliği', c: '#4a86c8' },    // kuzeydoğu — Slav / step
  { n: 'Valen Krallığı', c: '#38a169' },      // kuzeybatı — Roma / Galya
  { n: 'Asiler', c: '#a86cd6' }               // 2.2.0: desteklenen taht iddiacısının devleti (12t adını yazar)
];
const ownerCol = o => (KINGDOMS[o] || KINGDOMS[0]).c;
// 1.36.9: garnizonlardaki arbaletçilerin ~%45'i ağır arbaletçi (savunan orduda da görünsün)
const splitXb = g => { if (!g || !g.rng3) return g; const h = Math.round(g.rng3 * 0.45); return { ...g, rng3: g.rng3 - h, hxb: h }; };
const mkS = (id, type, name, k, x, z, garrison0, garrison = splitXb(garrison0)) => ({
  id, type, name, k, owner: k, x: Math.round(x * WS), z: Math.round(z * WS),
  stock: type === 'city' ? 10 : (type === 'castle' ? 8 : 6), maxStock: type === 'city' ? 10 : (type === 'castle' ? 8 : 6),
  regenCd: 0, regenTime: type === 'city' ? 35 : (type === 'castle' ? 30 : 22), pool: [],
  garrison, gar: garrison ? { ...garrison } : {}, raid: 0, bs: 0, mesh: null
});
// 1.38.1: şehir ve kale konumları dünya metresidir (kullanıcının çizdiği sınırlara göre); mkS × WS yaptığı için burada bölünür
const mkCity = (id, name, k, x, z, gar) => mkS(id, 'city', name, k, x / WS, z / WS, gar);
const mkCast = (id, name, k, x, z, gar) => mkS(id, 'castle', name, k, x / WS, z / WS, gar);
// Bölgeler: Valen kuzeybatı (x < -115, z < -400) · Severia kuzeydoğu (x > -115, z < -500…-700) · Arion batı-orta (z -400…806, Doğu ve Güney Çayı'nın batısı)
// Kayra doğu (çayın doğusu, güneydoğu köşesi dahil) · Safarid güney (z > 806, x < 950)
const CORE_SETTLEMENTS = [
  // 1: KAYRA BEYLİĞİ — DOĞU
  mkCity(0, 'Kayıbalık', 1, 750, 250, { inf3: 9, rng3: 7, cav4: 6 }),
  mkCity(31, 'Akşehir', 1, 1100, -50, { inf3: 8, rng3: 7, cav3: 5 }),
  mkCity(32, 'Tonyuk', 1, 900, 700, { inf3: 8, rng3: 7, cav4: 5 }),
  mkCast(3, 'Akhisar', 1, 500, 0, { inf2: 8, rng2: 5, cav2: 2 }),
  mkCast(18, 'Kurtkale', 1, 850, -480, { inf2: 8, rng2: 5, cav2: 2 }),
  mkCast(20, 'Taşlıbel', 1, 1200, 400, { inf2: 8, rng2: 5, cav2: 2 }),
  mkCast(33, 'Karataş', 1, 600, 550, { inf2: 8, rng2: 5, cav2: 2 }),
  mkCast(34, 'Bozhisar', 1, 1150, 1100, { inf3: 8, rng2: 5, cav2: 2 }),
  // 2: SAFARİD SULTANLIĞI — GÜNEY
  mkCity(1, 'Kızılkale', 2, -100, 1050, { inf4: 10, rng3: 6, cav4: 5 }),
  mkCity(35, 'Akbelde', 2, 650, 1050, { inf4: 9, rng3: 6, cav4: 5 }),
  mkCity(36, 'Kumkent', 2, -850, 1100, { inf3: 9, rng3: 6, cav4: 5 }),
  mkCast(4, 'Burçkale', 2, -480, 950, { inf3: 9, rng2: 5, cav2: 2 }),
  mkCast(19, 'Sancakburç', 2, -1220, 1000, { inf3: 9, rng2: 5, cav2: 2 }),
  mkCast(17, 'Kumhisar', 2, 450, 950, { inf3: 9, rng3: 5, cav2: 2 }),
  mkCast(37, 'Kızılburç', 2, 100, 1230, { inf3: 9, rng2: 5, cav2: 2 }),
  mkCast(38, 'Kalavun', 2, -500, 1230, { inf3: 9, rng3: 5, cav2: 2 }),
  // 3: ARİON KRALLIĞI — BATI
  mkCity(2, 'Arkadya', 3, -800, 150, { inf4: 12, rng3: 6, cav3: 3 }),
  mkCity(39, 'Vespera', 3, -1150, -150, { inf4: 11, rng3: 6, cav3: 3 }),
  mkCity(58, 'Aetolya', 3, -200, 450, { inf4: 11, rng3: 6, cav3: 3 }),
  mkCast(5, 'Kastron', 3, -650, -250, { inf3: 9, rng2: 5 }),
  mkCast(6, 'Sideron', 3, -50, -150, { inf4: 10, rng3: 6 }),
  mkCast(30, 'Mermerhisar', 3, -1200, 450, { inf3: 9, rng2: 5 }),
  mkCast(59, 'Heliopol', 3, -700, 400, { inf3: 10, rng3: 5 }),
  mkCast(60, 'Korint', 3, 100, 550, { inf3: 10, rng2: 6 }),
  // 4: SEVERİA KNEZLİĞİ — KUZEYDOĞU
  mkCity(40, 'Severgrad', 4, 650, -950, { inf4: 10, rng3: 5, cav4: 6 }),
  mkCity(41, 'Ladograd', 4, 1100, -1100, { inf3: 10, rng2: 6, cav3: 5 }),
  mkCity(42, 'Tver', 4, 420, -760, { inf3: 9, rng3: 5, cav3: 5 }),
  mkCast(44, 'Akorman', 4, 900, -760, { inf3: 9, rng2: 5, cav2: 3 }),
  mkCast(45, 'Ayazkale', 4, 1230, -830, { inf3: 8, rng2: 5, cav2: 3 }),
  mkCast(46, 'Çamhisar', 4, 850, -1240, { inf3: 8, rng2: 5, cav2: 3 }),
  mkCast(47, 'Buzkale', 4, 420, -1200, { inf3: 9, rng2: 5, cav2: 2 }),
  mkCast(48, 'Kurtburcu', 4, 0, -1000, { inf3: 9, rng2: 5, cav2: 3 }),
  // 5: VALEN KRALLIĞI — KUZEYBATI
  mkCity(49, 'Valenburg', 5, -700, -950, { inf4: 11, hxb: 6, cav4: 4 }),
  mkCity(50, 'Eisenstad', 5, -1150, -1150, { inf4: 10, hxb: 6, cav3: 4 }),
  mkCity(51, 'Ostarad', 5, -350, -700, { inf3: 10, hxb: 5, cav3: 4 }),
  mkCast(53, 'Demirhisar', 5, -1000, -600, { inf3: 9, hxb: 5, cav2: 2 }),
  mkCast(54, 'Aslanburcu', 5, -450, -1150, { inf3: 9, hxb: 5, cav2: 2 }),
  mkCast(55, 'Taşköprü', 5, -900, -1220, { inf3: 9, hxb: 4, cav2: 2 }),
  mkCast(56, 'Şahinkaya', 5, -250, -950, { inf3: 9, hxb: 5, cav2: 2 }),
  mkCast(57, 'Kızılsancak', 5, -1250, -700, { inf3: 9, hxb: 5, cav2: 2 })
];
// Her krallığa 9 köy (toplam 45): başkente 2, diğer iki şehre 1'er, beş kaleye 1'er köy
const VILLAGE_NAMES_BY_K = {
  1: ['Yeşilova', 'Pınarbaşı', 'Taşlıca', 'Gümüşdere', 'Çamlıbel', 'Bozkırköy', 'Söğütlü', 'Kızılpınar', 'Akçaköy'],
  2: ['Nahle', 'Zeytuniye', 'Rabiye', 'Hurmalık', 'Kervanbaşı', 'Vahaköy', 'Tuzluköy', 'Kumluk', 'Ilıca'],
  3: ['Elaion', 'Petrion', 'Kalavrya', 'Zeytinlik', 'Kayaaltı', 'Mermerköy', 'Defneova', 'Limanköy', 'Koruköy'],
  4: ['Kuzeyova', 'Kavakdere', 'Karlıbel', 'Gölbaşı', 'Ayazköy', 'Buzdere', 'Çamlıköy', 'Kuzeyburç', 'Kışlaköy'],
  5: ['Meşelik', 'Demirözü', 'Aladağ', 'Yeşilvadi', 'Taşlıköy', 'Aslanova', 'Kızılkoru', 'Vadibaşı', 'Sancakköy']
};
// ---------- 1.43: YERLEŞİM ARAZİYE GÖRE — şehir vadide, kale tepede, köy ova ve etekte ----------
const RIVER_PTS = [[[-1420, -974], [-1151, -845], [-861, -652], [-587, -507], [-330, -394], [-282, -233], [-266, -105], [-314, 56], [-394, 249], [-523, 426], [-716, 571], [-990, 668], [-1231, 764], [-1420, 845]], [[330, -1420], [314, -1151], [249, -877], [153, -684], [-24, -555], [-169, -459], [-316, -346]], [[1420, -354], [1022, -298], [620, -169], [298, -56], [105, 105], [153, 298], [233, 539], [298, 780], [330, 1022], [426, 1420]]];
function rivNear0(x, z) { // ırmak orta hattına uzaklık ve hangi yakada olduğu
  let bd = 1e9, side = [0, 0, 0];
  RIVER_PTS.forEach((P, ri) => {
    let rb = 1e9;
    for (let i = 0; i < P.length - 1; i++) {
      const [ax, az] = P[i], [bx, bz] = P[i + 1], dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1;
      const t = clamp(((x - ax) * dx + (z - az) * dz) / L, 0, 1), d = Math.hypot(x - ax - dx * t, z - az - dz * t);
      if (d < rb) { rb = d; side[ri] = (dx * (z - az) - dz * (x - ax)) >= 0 ? 1 : -1; }
    }
    if (rb > 420) side[ri] = 0; // uzak ırmağın yakası önemsiz
    if (rb < bd) bd = rb;
  });
  return { d: bd, side };
}
// İzohips haritasındaki yerler: ortadaki Şehir vadisi ve Kale tepesi
const SETTLE_PIN = { Aetolya: [-175, -85], Kastron: [-548, -60] };
const VILLAGE_PIN = [[264, -951], [288, 70], [291, 1057], [-1045, -591]]; // Dere Köy, Yamaç Köy, Ova Köy, Köy
function fitSettle(s, placed) {
  const pin = SETTLE_PIN[s.name];
  const vil = s.type === 'village', R = pin ? 70 : s.pin ? 50 : vil ? 110 : s.type === 'city' ? 260 : 170, ox = pin ? pin[0] : s.x, oz = pin ? pin[1] : s.z;
  const side0 = rivNear0(s.x, s.z).side, minRiv = s.type === 'city' ? 72 : vil ? 40 : 52;
  let best = null, bs = 1e9;
  for (let dx = -R; dx <= R; dx += 10) for (let dz = -R; dz <= R; dz += 10) {
    const d = Math.hypot(dx, dz); if (d > R) continue;
    const x = ox + dx, z = oz + dz;
    if (Math.max(Math.abs(x), Math.abs(z)) > 1260) continue;
    if (izoM(x, z) > PEAK_M - 160) continue; // zirveye yerleşke kurulmaz
    const rv = rivNear0(x, z);
    if (rv.d < minRiv) continue;
    if (!pin && rv.side.some((sd, i) => sd && side0[i] && sd !== side0[i])) continue; // ırmağın öbür yakasına geçmez
    if (placed.some(o => Math.hypot(o.x - x, o.z - z) < (vil && o.type === 'village' ? 52 : vil || o.type === 'village' ? 72 : 125))) continue;
    const m = izoM(x, z), sl = izoSlope(x, z);
    let sc;
    if (s.type === 'city') sc = m * 1.4 + sl * 420 + d * 0.45 - (rv.d < 200 ? 60 : 0);
    else if (vil) sc = Math.max(0, m - 120) * 0.6 + sl * 500 + d * 0.9 - (rv.d < 150 ? 25 : 0);
    else sc = -Math.min(m, 700) * 0.7 + sl * 260 + d * 0.8;
    if (sc < bs) { bs = sc; best = [x, z]; }
  }
  if (best) { s.x = Math.round(best[0]); s.z = Math.round(best[1]); }
  placed.push(s);
}
// 1.47: Yerleşim düzenleyicinin kaydı (localStorage). Varsa yerleşkeler otomatik yerleştirme yerine buradan kurulur.
const SETTLE_LAYOUT_KEY = 'sancak_yerlesim';
function loadSettleLayout() {
  try {
    const o = savedLayoutOk(JSON.parse(localStorage.getItem(SETTLE_LAYOUT_KEY) || 'null')) || (DEFAULT_SETTLE_LAYOUT && { v: 1, list: DEFAULT_SETTLE_LAYOUT });
    if (!o || o.v !== 1 || !Array.isArray(o.list)) return null;
    const ok = o.list.filter(e => e && ['city', 'castle', 'village'].includes(e.type) && e.k >= 1 && e.k <= 5 && Number.isFinite(e.x) && Number.isFinite(e.z) && Number.isFinite(e.id));
    return ok.some(e => e.id === 7) ? ok : null; // hikâyenin köyü (Yeşilova) olmadan oyun kurulamaz
  } catch (err) { return null; }
}
const DEFAULT_GARRISON = { city: { inf3: 9, rng3: 6, cav3: 4 }, castle: { inf2: 8, rng2: 5, cav2: 2 } };
const SETTLEMENTS = (() => {
  const lay = loadSettleLayout();
  if (lay) {
    const out = lay.map(e => {
      const c = CORE_SETTLEMENTS.find(c => c.id === e.id);
      const gar = e.type === 'village' ? undefined : (c && c.type === e.type && c.garrison ? { ...c.garrison } : { ...DEFAULT_GARRISON[e.type] });
      const s = mkS(e.id, e.type, e.name || 'Yerleşke', e.k, e.x / WS, e.z / WS, null, gar);
      if (e.st) s.style = e.st.replace(/_Sloped$/, '_Flat'); // 1.60.0: eğimli (doğal zemin) görünüm kaldırıldı; her yerleşkenin zemini düzlenir
      if (Number.isFinite(e.r)) s.yaw = e.r;
      if (e.type === 'village') s.parentId = e.pid;
      return s;
    });
    for (const v of out) if (v.type === 'village' && !out.some(o => o.id === v.parentId)) {
      const n = out.filter(o => o.type !== 'village' && o.k === v.k).sort((a, b) => Math.hypot(a.x - v.x, a.z - v.z) - Math.hypot(b.x - v.x, b.z - v.z))[0];
      v.parentId = n ? n.id : undefined;
    }
    return out;
  }
  const placed = [];
  for (const t of ['city', 'castle']) for (const s of CORE_SETTLEMENTS) if (s.type === t) fitSettle(s, placed);
  const all = [...CORE_SETTLEMENTS];
  let vid = 100;
  for (let k = 1; k <= K_MAX; k++) {
    const seats = CORE_SETTLEMENTS.filter(s => s.k === k); // ilk 3'ü şehir, sonraki 5'i kale
    const parents = [seats[0], seats[0], seats[1], seats[2], seats[3], seats[4], seats[5], seats[6], seats[7]];
    parents.forEach((par, idx) => {
      const dist = par.type === 'city' ? 58 : 48, px = par.x / WS, pz = par.z / WS;
      // Komşu yerleşkelere en az 34 birim (dünyada ~46 m) kalacak açıyı ara
      let vx = 0, vz = 0;
      for (let tr = 0; tr < 24; tr++) {
        const ang = idx * 2.35 + k * 0.7 + tr * 0.27;
        vx = Math.round(clamp(px + Math.cos(ang) * dist, -960, 960)); vz = Math.round(clamp(pz + Math.sin(ang) * dist, -960, 960));
        if (all.every(o => Math.hypot(o.x / WS - vx, o.z / WS - vz) >= 34)) break;
      }
      // Hikâyenin köyü Yeşilova 7 numarasını korur (giriş sahnesi ve görevler ona bakar)
      const id = k === 1 && idx === 0 ? 7 : vid++;
      const v = mkS(id, 'village', VILLAGE_NAMES_BY_K[k][idx] + ' Köyü', k, vx, vz);
      v.parentId = par.id;
      all.push(v);
    });
  }
  // İzohips haritasındaki dört köy yerine en yakın köy taşınır; sonra bütün köyler araziye oturur
  const vils = all.filter(v => v.type === 'village');
  for (const [px, pz] of VILLAGE_PIN) {
    const v = vils.filter(v => v.id !== 7 && !v.pin).sort((a, b) => Math.hypot(a.x - px, a.z - pz) - Math.hypot(b.x - px, b.z - pz))[0];
    if (v && Math.hypot(v.x - px, v.z - pz) < 320) { v.x = px; v.z = pz; v.pin = 1; }
  }
  for (const v of vils) fitSettle(v, placed);
  return all;
})();

// Yollar: her yerleşke en yakın iki komşusuna (ve en yakın kale/şehre) bağlanır
// 1.37: yerleşkeler ırmaktan uzaklaştırıldıktan sonra kurulur (buildRivers içinde); ROAD_ADJ kervanların yol ağıdır
const ROADS = [], ROAD_ADJ = new Map();
function buildRoads() {
  ROADS.length = 0; ROAD_ADJ.clear();
  const seen = new Set();
  const link = (a, b) => { if (!ROAD_ADJ.has(a.id)) ROAD_ADJ.set(a.id, []); ROAD_ADJ.get(a.id).push(b.id); };
  const add = (a, b) => {
    if (!b) return;
    const key = a.id < b.id ? a.id + '_' + b.id : b.id + '_' + a.id;
    if (seen.has(key)) return;
    // 1.43: yol yürünemez zirveden geçmez
    const L = Math.hypot(b.x - a.x, b.z - a.z);
    for (let t = 12; t < L - 12; t += 12) if (inMountain(a.x + (b.x - a.x) * t / L, a.z + (b.z - a.z) * t / L, 4)) return;
    seen.add(key); ROADS.push([a.x, a.z, b.x, b.z, a.type !== 'village' && b.type !== 'village' ? 1 : 0]); link(a, b); link(b, a);
  };
  for (const s of SETTLEMENTS) {
    const near = SETTLEMENTS.filter(o => o !== s).sort((a, b) => Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z));
    add(s, near[0]); add(s, near[1]);
    if (s.type !== 'village') add(s, near.find(o => o.type !== 'village'));
  }
  // Ağ kopuksa (uzak bir krallık kümesi) her parçayı en yakın başka parçaya bağla
  for (let guard = 0; guard < 20; guard++) {
    const comp = new Map(); let n = 0;
    for (const s of SETTLEMENTS) {
      if (comp.has(s.id)) continue;
      const st = [s.id]; comp.set(s.id, n);
      while (st.length) { const i = st.pop(); for (const j of ROAD_ADJ.get(i) || []) if (!comp.has(j)) { comp.set(j, n); st.push(j); } }
      n++;
    }
    if (n <= 1) break;
    let best = null, bd = 1e9;
    for (const a of SETTLEMENTS) if (comp.get(a.id) === 0) for (const b of SETTLEMENTS) if (comp.get(b.id) !== 0) { const d = Math.hypot(a.x - b.x, a.z - b.z); if (d < bd) { bd = d; best = [a, b]; } }
    if (!best) break;
    add(best[0], best[1]);
  }
}
// 1.37: yol ağında iki yerleşke arası en kısa güzergâh (yerleşke kimlikleri)
function roadRoute(fromId, toId) {
  const pos = id => SETTLEMENTS.find(s => s.id === id);
  const dist = new Map([[fromId, 0]]), prev = new Map(), open = [fromId], done = new Set();
  while (open.length) {
    let bi = 0; for (let i = 1; i < open.length; i++) if (dist.get(open[i]) < dist.get(open[bi])) bi = i;
    const u = open.splice(bi, 1)[0];
    if (u === toId) break;
    if (done.has(u)) continue; done.add(u);
    const a = pos(u);
    for (const v of ROAD_ADJ.get(u) || []) {
      const b = pos(v), nd = dist.get(u) + Math.hypot(a.x - b.x, a.z - b.z);
      if (nd < (dist.get(v) ?? 1e12)) { dist.set(v, nd); prev.set(v, u); open.push(v); }
    }
  }
  if (!dist.has(toId)) return [toId];
  const out = [];
  for (let c = toId; c !== undefined && c !== fromId; c = prev.get(c)) out.push(c);
  return out.reverse();
}
function distRoad(x, z) {
  let best = 1e9;
  for (const [ax, az, bx, bz] of ROADS) {
    const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / L, 0, 1);
    const d = Math.hypot(x - ax - dx * t, z - az - dz * t);
    if (d < best) best = d;
  }
  return best;
}
// 1.41 Adım 4: Sığ geçitte ve ormanlık alanlarda (1.90.0: ağaçlı yamaçlarda da) seyahat hızı belirgin düşer
const terrainSpeed = (x, z, forestMul = 0.65) => (atFord(x, z) ? 0.55 : (inForest(x, z) ? Math.min(forestMul, 0.72) : 1)) * seasonSpd(); // 1.57.0: kışın kar yavaşlatır

// ---------- 1.21: IRMAKLAR — dağdan doğar, kıvrılarak ovaya iner; yalnız köprüden ve sığ geçitten geçilir ----------
// Kontrol noktaları kabaca çizilir; arası yumuşak eğriyle doldurulur, üstüne menderes (kıvrım) eklenir.
const RIVER_DEF = [
  // 1.43: üç ana hat izohips haritasındaki vadilerden geçer. Koordinatlar doğrudan dünya metresi.
  // 0: Kuzeybatıdan (Valen) doğar, merkeze iner, güneybatıya (Arion/Safarid sınırı) kıvrılır
  { n: 'Batı Ulu Irmak', w0: 11, w1: 24, fords: [0.35, 0.78], pts: RIVER_PTS[0] },
  // 1: Kuzeydoğudan (Severia) doğar, merkezde Batı Ulu Irmak'a katılır
  { n: 'Kuzey Buzçay', w0: 9, w1: 15, join: 0, fords: [0.45], pts: RIVER_PTS[1] },
  // 2: Doğudan (Kayra) gelip merkezden güneye (Safarid) iner
  { n: 'Doğu ve Güney Çayı', w0: 10, w1: 20, fords: [0.28, 0.72], pts: RIVER_PTS[2] }
];
const RV_CELL = 8, RV_MIN = -1560, RV_N = 390; // 1.38: -1560 .. +1560
var RV = { segs: [], cell: null, cross: [], ready: false }; // var: HW erken çağrılırsa hata vermesin
const RQ = { d: 0, w: 0, y: 0, ri: 0 }, RQ2 = { d: 0, w: 0, y: 0, ri: 0 };
var RQother = null; // var: HW erken çağrılabilir. 1.38: aynı noktaya yakın ikinci ırmak (kol ile ana ırmağın buluştuğu yer)
function rivQ(x, z) {
  RQother = null;
  if (!RV || !RV.ready) return null;
  const cx = Math.floor((x - RV_MIN) / RV_CELL), cz = Math.floor((z - RV_MIN) / RV_CELL);
  if (cx < 0 || cz < 0 || cx >= RV_N || cz >= RV_N) return null;
  const k = cz * RV_N + cx, s0 = RV.cell[k];
  if (s0 < 0) return null;
  const a = rivSeg(s0, x, z, RQ), s1 = RV.cell2[k];
  if (s1 < 0) return a;
  const b = rivSeg(s1, x, z, RQ2);
  if (b.d - b.w / 2 < a.d - a.w / 2) { RQother = a; return b; }
  RQother = b; return a;
}
function rivSeg(s0, x, z, out) {
  const S = RV.segs, r = S[s0].r;
  let bd = 1e9, bs = null, bt = 0;
  for (let i = s0 - 4; i <= s0 + 4; i++) {
    const s = S[i];
    if (!s || s.r !== r) continue;
    const dx = s.bx - s.ax, dz = s.bz - s.az, L = dx * dx + dz * dz || 1;
    const t = clamp(((x - s.ax) * dx + (z - s.az) * dz) / L, 0, 1);
    const d = Math.hypot(x - s.ax - dx * t, z - s.az - dz * t);
    if (d < bd) { bd = d; bs = s; bt = t; }
  }
  out.d = bd; out.w = bs.wa + (bs.wb - bs.wa) * bt; out.y = bs.ya + (bs.yb - bs.ya) * bt; out.ri = r;
  return out;
}
// Köprü ya da sığ geçit: geçiş ekseni boyunca bir kapsül
function crossAt(x, z) {
  for (const c of RV.cross) {
    const ex = x - c.x, ez = z - c.z, al = ex * c.dx + ez * c.dz;
    if (al > c.hl || al < -c.hl) continue;
    if (Math.abs(ez * c.dx - ex * c.dz) < c.hw) return c;
  }
  return null;
}
// Suya veya geçilmez dağa girilebilir mi? (köprü, sığ geçit ve dağ geçidi açıktır)
function wet(x, z, pad = 0) {
  const q = rivQ(x, z);
  return (!!q && q.d < q.w / 2 + 1 + pad && !crossAt(x, z)) || inMountain(x, z, pad);
}
const nearRiver = (x, z, m) => { const q = rivQ(x, z); return !!q && q.d < q.w / 2 + m; };
const atFord = (x, z) => { const c = crossAt(x, z); return !!c && c.ford && nearRiver(x, z, 1); };
// Köprü üstündeki birlik güvertenin yüksekliğinde yürür
function HWs(x, z) {
  const h = HW(x, z), c = crossAt(x, z);
  if (!c || c.ford) return h;
  return Math.max(h, bridgeTop(c, (x - c.x) * c.dx + (z - c.z) * c.dz));
}
// 1.44: taş kemer köprünün güvertesi — su üstünde hafif kambur, kıyıda yokuşla toprağa iner
function bridgeTop(c, al) {
  const a = Math.abs(al);
  return a <= c.S ? c.y + c.hm * (1 - (a / c.S) ** 2) : c.y - (a - c.S) * 0.45;
}
function dryPt(x, z) {
  if (!wet(x, z, 2)) return [x, z];
  for (let r = 3; r < 90; r += 3) for (let a = 0; a < 16; a++) {
    const px = x + Math.cos(a * TAU / 16) * r, pz = z + Math.sin(a * TAU / 16) * r;
    if (!wet(px, pz, 2)) return [px, pz];
  }
  return [x, z];
}
// 1.90.0: BALIKÇI KÖYLERİ KIYIDA — nehre 70 m'den yakın ova köyü en yakın uygun kıyıya oturur; evler toprakta, iskele ve kayıklar suda.
// Köyün noktası (s.x, s.z) kıyıdan KIYI_D içeridedir (birlikler buraya gelir); model KIYI_M kadar suya doğru kayar. s.kiyi: { yaw: suya bakan yön, y: su seviyesi }
const KIYI_D = 9, KIYI_M = 7;
const balikciMi = s => {
  if (s.type !== 'village' || (s.style && s.style !== 'Village_Fishing') || izoM(s.x, s.z) > 450) return false;
  for (const R of [0, 25, 50, 70]) for (let i = 0; i < (R ? 8 : 1); i++) { const a = i / 8 * TAU, q = rivQ(s.x + Math.cos(a) * R, s.z + Math.sin(a) * R); if (q && q.d < q.w / 2 + 2) return true; }
  return false;
};
// (x, z) çevresindeki en uygun kıyı yeri; others: uzak durulacak yerleşkeler
function kiyiBul(x, z, others) {
  let best = null, bs = 1e9;
  const water = (px, pz) => { const q = rivQ(px, pz); return q ? q.w / 2 - q.d : -99; }; // + suyun içinde
  for (const g of RV.segs) {
    const mx = (g.ax + g.bx) / 2, mz = (g.az + g.bz) / 2; if (Math.abs(mx - x) > 120 || Math.abs(mz - z) > 120) continue;
    const L = Math.hypot(g.bx - g.ax, g.bz - g.az) || 1; let nx = -(g.bz - g.az) / L, nz = (g.bx - g.ax) / L;
    if ((x - mx) * nx + (z - mz) * nz < 0) { nx = -nx; nz = -nz; } // köyün kendi yakası
    const hw = (g.wa + g.wb) / 4, cx = mx + nx * (hw + KIYI_D), cz = mz + nz * (hw + KIYI_D), d = Math.hypot(cx - x, cz - z);
    if (d > 110 || d > bs) continue;
    const RD = RIVER_DEF[g.r], RL = RV.lines[g.r];
    if ((RD.fords || []).some(f => Math.abs(g.s - f * RL.L) < 45) || g.s < 40 || g.s > RL.L - 40) continue; // sığ geçit, kaynak ve ağız
    if (wet(cx, cz, 4) || inMountain(cx, cz, 14) || others.some(o => Math.hypot(o.x - cx, o.z - cz) < (o.type === 'village' ? 48 : o.type === 'city' ? 85 : 66))) continue;
    const W = (lx, lz) => water(cx - nx * (lz + KIYI_M) - nz * lx, cz - nz * (lz + KIYI_M) + nx * lx); // modelin yerel noktası (+z suya)
    if (W(-9, -3) > -1.5 || W(9, -3) > -1.5 || W(-9, 0) > 0.5 || W(9, 0) > 0.5) continue; // evler kuru
    if (W(0, 7.4) < 1 || W(-3.4, 5) < 0.5 || W(3.6, 4.6) < 0.5) continue; // iskelenin ucu ve kayıklar suda
    const sc = d + Math.abs(izoH(cx, cz) - g.ya) * 4 + (rivQ(cx, cz) && RQother ? 60 : 0);
    if (sc < bs) { bs = sc; best = { x: Math.round(cx * 10) / 10, z: Math.round(cz * 10) / 10, yaw: Math.atan2(-nx, -nz), y: (g.ya + g.yb) / 2 }; }
  }
  return best;
}
function balikciKoyleri() {
  for (const s of SETTLEMENTS) {
    if (!balikciMi(s)) continue;
    const k = kiyiBul(s.x, s.z, SETTLEMENTS.filter(o => o !== s)); if (!k) continue;
    s.x = k.x; s.z = k.z; s._h = k.y + 0.2; s.kiyi = { yaw: k.yaw, y: k.y };
  }
}
const segD = (ax, az, bx, bz, x, z) => { const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
function buildRivers() {
  const segs = [];
  const RL = [];
  RIVER_DEF.forEach((R, ri) => {
    const P = R.pts, raw = [];
    for (let i = 0; i < P.length - 1; i++) {
      const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
      const n = Math.max(1, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 4));
      for (let k = 0; k < n; k++) {
        const t = k / n, t2 = t * t, t3 = t2 * t;
        const cr = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
        raw.push([cr(p0[0], p1[0], p2[0], p3[0]), cr(p0[1], p1[1], p2[1], p3[1])]);
      }
    }
    raw.push([P[P.length - 1][0], P[P.length - 1][1]]);
    let s = 0;
    const pts = [];
    for (let i = 0; i < raw.length; i++) {
      if (i) s += Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]);
      const a = raw[Math.max(0, i - 1)], b = raw[Math.min(raw.length - 1, i + 1)];
      let tx = b[0] - a[0], tz = b[1] - a[1];
      const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      const fade = clamp(i / 12, 0, 1) * clamp((raw.length - 1 - i) / 12, 0, 1);
      const m = (8 * Math.sin(s * 0.023 + ri * 2.1) + 3.5 * Math.sin(s * 0.061 + ri)) * fade;
      pts.push({ x: raw[i][0] - tz * m, z: raw[i][1] + tx * m, s });
    }
    const L = s;
    for (const p of pts) p.h = HW0(p.x, p.z);
    // Su seviyesi: arazinin yumuşatılmışı, akış yönünde hep iner
    let run = 1e9;
    pts.forEach((p, i) => {
      let a = 0, n = 0;
      for (let j = i - 5; j <= i + 5; j++) if (pts[j]) { a += pts[j].h; n++; }
      run = Math.min(run, a / n);
      p.y = run - 1.1;
      p.w = (R.w0 + (R.w1 - R.w0) * Math.pow(p.s / L, 0.8)) * (1 + 0.12 * Math.sin(p.s * 0.04 + ri));
    });
    RL.push({ R, pts, L });
  });
  // 1.38: kol ırmak ana ırmağın tam orta çizgisinde biter; suyu son 160 m'de ana ırmağın seviyesine iner, taşmaz
  for (const L of RL) {
    const { R, pts } = L;
    if (R.join === undefined) continue;
    const M = RL[R.join].pts;
    const nearM = p => { let bd = 1e9, bp = M[0]; for (const m of M) { const d = Math.hypot(m.x - p.x, m.z - p.z); if (d < bd) { bd = d; bp = m; } } return [bd, bp]; };
    // ana ırmağın suyuna ilk girdiği nokta (yoksa en yakın nokta): sonrası kırpılır
    let cut = -1, bestI = pts.length - 1, bestD = 1e9;
    for (let i = 0; i < pts.length; i++) {
      const [d, m] = nearM(pts[i]);
      if (d < bestD) { bestD = d; bestI = i; }
      if (d < m.w * 0.5) { cut = i; break; }
    }
    if (cut < 0) cut = bestI;
    pts.length = cut + 1;
    const [, mp] = nearM(pts[cut]);
    const e = pts[cut]; e.x = mp.x; e.z = mp.z;
    // son birkaç noktayı birleşim noktasına doğru yumuşakça çek (kıvrım kırığı kalmasın)
    for (let j = 1; j <= 6 && cut - j > 0; j++) { const p = pts[cut - j], k = (7 - j) / 7 * 0.5; p.x += (mp.x - p.x) * k * 0.25; p.z += (mp.z - p.z) * k * 0.25; }
    let s0 = 0; pts.forEach((p, i) => { if (i) s0 += Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z); p.s = s0; });
    L.L = s0;
    const ty = mp.y, Lt = s0;
    for (const p of pts) {
      const k = smooth(clamp(1 - (Lt - p.s) / 160, 0, 1));
      p.y = p.y + (ty - p.y) * k;
      if (Lt - p.s < 35) p.w = Math.min(p.w, mp.w); // kolun ağzı ana ırmaktan geniş olmaz
    }
  }
  RL.forEach(({ pts }, ri) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      segs.push({ ax: a.x, az: a.z, bx: b.x, bz: b.z, wa: a.w, wb: b.w, ya: a.y, yb: b.y, r: ri, s: a.s });
    }
  });
  RV.segs = segs; RV.lines = RL;
  // Izgara: her hücre en yakın ırmak parçasını bilir (vadi kenarına kadar)
  const N = RV_N, best = new Float32Array(N * N).fill(1e9), cell = new Int32Array(N * N).fill(-1);
  const best2 = new Float32Array(N * N).fill(1e9), cell2 = new Int32Array(N * N).fill(-1); // 1.38: başka ırmağın en yakın parçası
  segs.forEach((s, i) => {
    const M = Math.max(s.wa, s.wb) / 2 + 48;
    const x0 = Math.max(0, Math.floor((Math.min(s.ax, s.bx) - M - RV_MIN) / RV_CELL)), x1 = Math.min(N - 1, Math.floor((Math.max(s.ax, s.bx) + M - RV_MIN) / RV_CELL));
    const z0 = Math.max(0, Math.floor((Math.min(s.az, s.bz) - M - RV_MIN) / RV_CELL)), z1 = Math.min(N - 1, Math.floor((Math.max(s.az, s.bz) + M - RV_MIN) / RV_CELL));
    const dx = s.bx - s.ax, dz = s.bz - s.az, L = dx * dx + dz * dz || 1;
    for (let cz = z0; cz <= z1; cz++) for (let cx = x0; cx <= x1; cx++) {
      const x = RV_MIN + (cx + 0.5) * RV_CELL, z = RV_MIN + (cz + 0.5) * RV_CELL;
      const t = clamp(((x - s.ax) * dx + (z - s.az) * dz) / L, 0, 1);
      const d = Math.hypot(x - s.ax - dx * t, z - s.az - dz * t);
      const k = cz * N + cx;
      if (d >= M) continue;
      if (d < best[k]) {
        if (cell[k] >= 0 && segs[cell[k]].r !== s.r) { best2[k] = best[k]; cell2[k] = cell[k]; }
        best[k] = d; cell[k] = i;
      } else if (segs[cell[k]].r !== s.r && d < best2[k]) { best2[k] = d; cell2[k] = i; }
    }
  });
  RV.cell = cell; RV.cell2 = cell2; RV.ready = true;
  // 1.37: hiçbir yerleşke ırmağın içine ya da dibine düşmez (şehir surları daha geniş); yollar ondan sonra çizilir
  for (const s of SETTLEMENTS) {
    const pad = s.type === 'city' ? 18 : 12;
    if (!wet(s.x, s.z, pad)) continue;
    let done = false;
    for (let r = 4; r < 160 && !done; r += 4) for (let a = 0; a < 24; a++) {
      const px = Math.round(s.x + Math.cos(a * TAU / 24) * r), pz = Math.round(s.z + Math.sin(a * TAU / 24) * r);
      if (wet(px, pz, pad) || Math.max(Math.abs(px), Math.abs(pz)) > WORLD_HALF - 70) continue;
      if (SETTLEMENTS.some(o => o !== s && Math.hypot(o.x - px, o.z - pz) < 40)) continue;
      s.moved = [s.x, s.z]; s.x = px; s.z = pz; s._h = undefined; done = true; break;
    }
  }
  balikciKoyleri();
  buildRoads();
  // 1.38: köprüler kıyıya tam dik ve kısa; aynı ırmakta 120 m içinde tek köprü — yol o köprüye yönlenir
  const cross = [], routed = [];
  const hitsOf = (ax, az, bx, bz) => {
    const rdx = bx - ax, rdz = bz - az, out = [];
    for (const s of segs) {
      const sdx = s.bx - s.ax, sdz = s.bz - s.az, den = rdx * sdz - rdz * sdx;
      if (Math.abs(den) < 1e-6) continue;
      const t = ((s.ax - ax) * sdz - (s.az - az) * sdx) / den, u = ((s.ax - ax) * rdz - (s.az - az) * rdx) / den;
      if (t < 0 || t > 1 || u < 0 || u > 1) continue;
      out.push({ t, u, s, x: ax + rdx * t, z: az + rdz * t });
    }
    return out.sort((p, q) => p.t - q.t);
  };
  const route = (ax, az, bx, bz, depth, main = 0) => {
    if (Math.hypot(bx - ax, bz - az) < 0.5) return; // sıfır uzunluklu parça olmasın
    const H = hitsOf(ax, az, bx, bz);
    if (!H.length || depth > 5) {
      // Irmağı kesmeden suyun içinden (kıyıya paralel) geçen yol kıyının dışına itilir
      if (depth <= 5) {
        const L = Math.hypot(bx - ax, bz - az); let worst = null, wv = 0;
        for (let t = 3; t < L - 3; t += 3) {
          const x = ax + (bx - ax) * t / L, z = az + (bz - az) * t / L, q = rivQ(x, z);
          if (q && q.d - q.w / 2 - 3 < wv) { wv = q.d - q.w / 2 - 3; worst = [x, z, q.w]; }
        }
        if (worst) {
          let bs = null, bd = 1e9, bt = 0;
          for (const sg of segs) { const dx = sg.bx - sg.ax, dz = sg.bz - sg.az, LL = dx * dx + dz * dz || 1, t = clamp(((worst[0] - sg.ax) * dx + (worst[1] - sg.az) * dz) / LL, 0, 1), d = Math.hypot(worst[0] - sg.ax - dx * t, worst[1] - sg.az - dz * t); if (d < bd) { bd = d; bs = sg; bt = t; } }
          const cx = bs.ax + (bs.bx - bs.ax) * bt, cz = bs.az + (bs.bz - bs.az) * bt;
          let nx = worst[0] - cx, nz = worst[1] - cz, nl = Math.hypot(nx, nz);
          if (nl < 0.5) { nx = -(bz - az); nz = bx - ax; nl = Math.hypot(nx, nz); }
          const off = worst[2] / 2 + 12, qx = cx + nx / nl * off, qz = cz + nz / nl * off;
          route(ax, az, qx, qz, depth + 1, main); route(qx, qz, bx, bz, depth + 1, main); return;
        }
      }
      routed.push([ax, az, bx, bz, main]); return;
    }
    const h = H[0], s = h.s;
    // Yol ırmağın bir kıvrımını kesip az sonra geri dönüyorsa köprü kurulmaz: yol kıvrımın dışından dolaşır
    const h2 = H.find(o => o !== h && o.s.r === s.r && Math.hypot(o.x - h.x, o.z - h.z) < 260);
    if (h2) {
      const P = RL[s.r].pts, s0 = Math.min(h.s.s, h2.s.s), s1 = Math.max(h.s.s, h2.s.s) + 6;
      const L = Math.hypot(bx - ax, bz - az) || 1, px = -(bz - az) / L, pz = (bx - ax) / L;
      let ap = null, ad = 0;
      for (const p of P) { if (p.s < s0 || p.s > s1) continue; const sd = (p.x - ax) * px + (p.z - az) * pz; if (Math.abs(sd) > Math.abs(ad)) { ad = sd; ap = p; } }
      if (ap) {
        const sg = Math.sign(ad) || 1, off = ap.w / 2 + 16;
        const qx = ap.x + px * sg * off, qz = ap.z + pz * sg * off;
        route(ax, az, qx, qz, depth + 1, main); route(qx, qz, bx, bz, depth + 1, main); return;
      }
    }
    let c = cross.find(o => o.r === s.r && Math.hypot(o.x - h.x, o.z - h.z) < 120);
    // Yakındaki köprünün iki ağzından birine ırmağı kesmeden varılabilmeli; yoksa burada yeni köprü gerekir
    const clean = (x1, z1) => !hitsOf(ax, az, x1, z1).some(o => o.s.r === s.r);
    let flip = 0;
    if (c) {
      const sa0 = (ax - c.x) * c.dx + (az - c.z) * c.dz >= 0 ? 1 : -1;
      if (!clean(c.x + c.dx * c.hl * sa0, c.z + c.dz * c.hl * sa0)) { if (clean(c.x - c.dx * c.hl * sa0, c.z - c.dz * c.hl * sa0)) flip = 1; else c = null; }
    }
    if (!c) {
      const sdx = s.bx - s.ax, sdz = s.bz - s.az, sl = Math.hypot(sdx, sdz) || 1;
      const w = s.wa + (s.wb - s.wa) * h.u, y = s.ya + (s.yb - s.ya) * h.u;
      c = { x: h.x, z: h.z, dx: -sdz / sl, dz: sdx / sl, w, y: y + 1.45, hl: w / 2 + 5.8, hw: 4.5, ford: 0, r: s.r, S: w / 2 + 2.5, hm: clamp(0.5 + w * 0.04, 0.6, 1.3) };
      cross.push(c);
    }
    // Yol, köprünün kendi yakasındaki ağzına gider, köprüden geçer, öbür ağızdan yoluna devam eder
    const sa = ((ax - c.x) * c.dx + (az - c.z) * c.dz >= 0 ? 1 : -1) * (flip ? -1 : 1);
    const eAx = c.x + c.dx * c.hl * sa, eAz = c.z + c.dz * c.hl * sa, eBx = c.x - c.dx * c.hl * sa, eBz = c.z - c.dz * c.hl * sa;
    route(ax, az, eAx, eAz, depth + 1, main);
    routed.push([eAx, eAz, eBx, eBz, main]);
    route(eBx, eBz, bx, bz, depth + 1, main);
  };
  // 1.90.0: kıyı köyüne yol karadan bağlanır; öbür yakaya giden yol iskelenin üstünden değil, köyün yanındaki köprüden geçer
  const kiyiS = (x, z) => SETTLEMENTS.find(s => s.kiyi && Math.abs(s.x - x) + Math.abs(s.z - z) < 1);
  const kiyiUc = (s, ox, oz) => { // köyden (ox, oz)'a giden yolun başı: kapı, gerekirse yandaki ara nokta
    const ux = -Math.sin(s.kiyi.yaw), uz = -Math.cos(s.kiyi.yaw), g = [s.x + ux * 7, s.z + uz * 7], near = (x, z) => hitsOf(x, z, ox, oz).some(o => Math.hypot(o.x - s.x, o.z - s.z) < 60) || segD(x, z, ox, oz, s.x - ux * 7, s.z - uz * 7) < 17;
    if (!near(g[0], g[1])) return [g];
    let best = null, bd = 1e9;
    for (const lat of [55, -55, 75, -75, 100, -100]) for (const ic of [16, 34]) {
      const x = s.x + ux * ic - uz * lat, z = s.z + uz * ic + ux * lat;
      if (wet(x, z, 6) || hitsOf(g[0], g[1], x, z).length || near(x, z)) continue;
      const d = Math.hypot(x - g[0], z - g[1]) + Math.hypot(ox - x, oz - z); if (d < bd) { bd = d; best = [x, z]; }
    }
    return best ? [g, best] : [g];
  };
  for (const [ax, az, bx, bz, main] of ROADS) {
    const A = kiyiS(ax, az), B = kiyiS(bx, bz), P = [...(A ? kiyiUc(A, bx, bz) : [[ax, az]]), ...(B ? kiyiUc(B, ax, az).reverse() : [[bx, bz]])];
    for (let i = 0; i < P.length - 1; i++) route(P[i][0], P[i][1], P[i + 1][0], P[i + 1][1], 0, main || 0);
  }
  ROADS.length = 0; ROADS.push(...routed);
  // Sığ geçitler: köprüden uzak, ırmağın belli yerlerinde
  RL.forEach(({ R, pts, L }) => {
    for (const f of R.fords || []) {
      let i = Math.max(1, Math.min(pts.length - 2, pts.findIndex(p => p.s >= f * L)));
      for (let tries = 0; tries < 40 && cross.some(c => Math.hypot(c.x - pts[i].x, c.z - pts[i].z) < 70); tries++) i = Math.min(pts.length - 2, i + 6);
      const p = pts[i], a = pts[i - 1], b = pts[i + 1];
      let tx = b.x - a.x, tz = b.z - a.z; const tl = Math.hypot(tx, tz); tx /= tl; tz /= tl;
      cross.push({ x: p.x, z: p.z, dx: -tz, dz: tx, w: p.w, y: p.y, hl: p.w / 2 + 9, hw: 6.5, ford: 1 });
    }
  });
  RV.cross = cross;
  buildNav();
}

// ---------- 1.21: YOL BULMA — ırmağı köprüden ya da geçitten aşacak yolu bulur ----------
const NV_C = 10, NV_MIN = -1536, NV_N = 308; // 1.38: -1536 .. +1544 (10 m hücre: büyük haritada mobilde hızlı A*)
let NVblk = null, NV = null, NVg = null, NVfrom = null, NVst = null, NVcl = null, NVgen = 0, navBudget = 3;
function buildNav() {
  NV = new Uint8Array(NV_N * NV_N);
  NVg = new Float32Array(NV_N * NV_N); NVcl = new Uint32Array(NV_N * NV_N);
  NVfrom = new Int32Array(NV_N * NV_N); NVst = new Uint32Array(NV_N * NV_N);
  for (let cz = 0; cz < NV_N; cz++) for (let cx = 0; cx < NV_N; cx++) {
    const x = NV_MIN + (cx + 0.5) * NV_C, z = NV_MIN + (cz + 0.5) * NV_C;
    const q = rivQ(x, z);
    if ((q && q.d < q.w / 2 + 3 && !navCross(x, z)) || inMountain(x, z, 2) || Math.max(Math.abs(x), Math.abs(z)) > WORLD_HALF) NV[cz * NV_N + cx] = 1;
  }
  // 1.27: iki açık hücrenin arasından ince bir su veya dağ engeli geçiyorsa o geçiş kapalıdır
  NVblk = new Uint16Array(NV_N * NV_N);
  for (let cz = 1; cz < NV_N - 1; cz++) for (let cx = 1; cx < NV_N - 1; cx++) {
    const k = cz * NV_N + cx, x = NV_MIN + (cx + 0.5) * NV_C, z = NV_MIN + (cz + 0.5) * NV_C, q = rivQ(x, z);
    if (NV[k] || ((!q || q.d > q.w / 2 + 14) && !inMountain(x, z, 16))) continue;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      if ((!dx && !dz) || NV[k + dz * NV_N + dx]) continue;
      const nc = navCross(x, z); if (nc && nc === navCross(x + dx * NV_C, z + dz * NV_C)) continue; // köprü boyunca açık
      for (let t = 0.125; t < 1; t += 0.125) if (wet(x + dx * NV_C * t, z + dz * NV_C * t)) { NVblk[k] |= 1 << ((dz + 1) * 3 + dx + 1); break; }
    }
  }
}
// 1.38: 10 m hücreli ızgarada dar (9 m) ve dik köprünün hücreleri kaçmasın diye köprü yol bulucuya biraz geniş görünür
function navCross(x, z) {
  for (const c of RV.cross) {
    const ex = x - c.x, ez = z - c.z, al = ex * c.dx + ez * c.dz;
    if (al > c.hl + 2 || al < -c.hl - 2) continue;
    if (Math.abs(ez * c.dx - ex * c.dz) < c.hw + NV_C * 0.75) return c;
  }
  return null;
}
const nvCell = (x, z) => clamp(Math.floor((z - NV_MIN) / NV_C), 0, NV_N - 1) * NV_N + clamp(Math.floor((x - NV_MIN) / NV_C), 0, NV_N - 1);
function nvOpenNear(k) {
  if (!NV[k]) return k;
  const cx = k % NV_N, cz = (k / NV_N) | 0;
  for (let r = 1; r < 14; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
    const x = cx + dx, z = cz + dz;
    if (x < 0 || z < 0 || x >= NV_N || z >= NV_N) continue;
    if (!NV[z * NV_N + x]) return z * NV_N + x;
  }
  return k;
}
// 1.27: kıyıdaki birlik için başlangıç hücresi, düz yürüyerek ulaşılabilen en yakın açık hücredir
function nvStart(x, z) {
  const k = nvCell(x, z);
  if (!NV[k] && lineDry(x, z, NV_MIN + (k % NV_N + 0.5) * NV_C, NV_MIN + (((k / NV_N) | 0) + 0.5) * NV_C)) return k;
  let best = -1, bd = 1e9;
  for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
    const cx = k % NV_N + dx, cz = ((k / NV_N) | 0) + dz, n = cz * NV_N + cx;
    if (cx < 0 || cz < 0 || cx >= NV_N || cz >= NV_N || NV[n]) continue;
    const px = NV_MIN + (cx + 0.5) * NV_C, pz = NV_MIN + (cz + 0.5) * NV_C, d = Math.hypot(px - x, pz - z);
    if (d < bd && lineDry(x, z, px, pz)) { bd = d; best = n; }
  }
  return best >= 0 ? best : nvOpenNear(k);
}
function lineDry(ax, az, bx, bz) {
  const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 2.5);
  // 1.27: ilk birkaç adım sık taranır, yoksa kıyıdaki ince su dili atlanıp birlik ona takılıyordu
  for (let s = 0.4; s < Math.min(d, 6); s += 0.4) if (wet(ax + (bx - ax) * s / d, az + (bz - az) * s / d)) return false;
  for (let i = 1; i <= n; i++) { const t = i / n; if (wet(ax + (bx - ax) * t, az + (bz - az) * t)) return false; }
  return true;
}
function findPath(sx, sz, gx, gz) {
  const s = nvStart(sx, sz), g = nvOpenNear(nvCell(gx, gz));
  const gcx = g % NV_N, gcz = (g / NV_N) | 0;
  const gen = ++NVgen, hk = [], hf2 = [];
  const hf = k => { const dx = Math.abs(k % NV_N - gcx), dz = Math.abs(((k / NV_N) | 0) - gcz); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); };
  const push = (k, f) => { hk.push(k); hf2.push(f); let i = hk.length - 1; while (i) { const p = (i - 1) >> 1; if (hf2[p] <= f) break; hk[i] = hk[p]; hf2[i] = hf2[p]; i = p; } hk[i] = k; hf2[i] = f; };
  const pop = () => { const top = hk[0], lk = hk.pop(), lf = hf2.pop(); if (hk.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= hk.length) break; if (c + 1 < hk.length && hf2[c + 1] < hf2[c]) c++; if (hf2[c] >= lf) break; hk[i] = hk[c]; hf2[i] = hf2[c]; i = c; } hk[i] = lk; hf2[i] = lf; } return top; };
  NVst[s] = gen; NVg[s] = 0; NVfrom[s] = -1; push(s, hf(s));
  let found = false, it = 0;
  while (hk.length && it++ < 70000) {
    const k = pop();
    if (NVcl[k] === gen) continue;
    NVcl[k] = gen;
    if (k === g) { found = true; break; }
    const cx = k % NV_N, cz = (k / NV_N) | 0;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dz) continue;
      const x = cx + dx, z = cz + dz;
      if (x < 0 || z < 0 || x >= NV_N || z >= NV_N) continue;
      const n = z * NV_N + x;
      if (NV[n] || NVblk[k] >> ((dz + 1) * 3 + dx + 1) & 1) continue;
      if (dx && dz && (NV[cz * NV_N + x] || NV[z * NV_N + cx])) continue;
      const ng = NVg[k] + (dx && dz ? 1.414 : 1);
      if (NVst[n] === gen && ng >= NVg[n]) continue;
      NVst[n] = gen; NVg[n] = ng; NVfrom[n] = k;
      push(n, ng + hf(n));
    }
  }
  if (!found) return null;
  const cells = [];
  for (let k = g; k !== -1; k = NVfrom[k]) cells.push(k);
  cells.reverse();
  const P = cells.map(k => {
    let x = NV_MIN + (k % NV_N + 0.5) * NV_C, z = NV_MIN + (((k / NV_N) | 0) + 0.5) * NV_C;
    const c = navCross(x, z); // köprü hücresi: noktayı köprünün orta çizgisine oturt (suya basmasın)
    if (c) { const al = clamp((x - c.x) * c.dx + (z - c.z) * c.dz, -c.hl, c.hl); x = c.x + c.dx * al; z = c.z + c.dz * al; }
    return { x, z };
  });
  const [ex, ez] = dryPt(gx, gz);
  P.push({ x: ex, z: ez });
  // İpi gerer gibi: görebildiği en uzak noktaya doğrudan gider
  const out = [];
  let cx = sx, cz = sz, i = -1;
  while (i < P.length - 1) {
    let j = P.length - 1;
    while (j > i + 1 && !lineDry(cx, cz, P[j].x, P[j].z)) j--;
    out.push(P[j]); cx = P[j].x; cz = P[j].z; i = j;
  }
  if (!out.length) out.push(P[P.length - 1]);
  return out;
}
// Hedefe giden yolda sıradaki ara nokta (gerekmedikçe dümdüz)
function navTarget(e, gx, gz, dt) {
  let n = e.nv;
  if (!n || Math.abs(n.gx - gx) + Math.abs(n.gz - gz) > 10 || (n.t -= dt) <= 0) {
    if (n && n.pts && navBudget <= 0) { n.t = 0.2; }
    else {
      n = e.nv = { gx, gz, pts: null, i: 0, t: 2.5 };
      if (!lineDry(e.x, e.z, gx, gz) && navBudget-- > 0) { n.pts = findPath(e.x, e.z, gx, gz); n.t = 6; }
    }
  }
  if (!n.pts) return [gx, gz];
  // Ara noktayı, sıradakine düz yol açıksa (ya da tam üstüne varınca) geçer
  while (n.i < n.pts.length - 1) {
    const d = Math.hypot(n.pts[n.i].x - e.x, n.pts[n.i].z - e.z), q = n.pts[n.i + 1];
    if (d >= 2.2 || (d >= 0.3 && !lineDry(e.x, e.z, q.x, q.z))) break;
    n.i++;
  }
  const p = n.pts[n.i];
  return [p.x, p.z];
}
// Bir adım at; suya giremez, kıyı boyunca kayar
function navStep(e, tx, tz, step) {
  const dx = tx - e.x, dz = tz - e.z, d = Math.hypot(dx, dz);
  if (d < 1e-4) return false;
  const k = Math.min(d, step) / d, nx = e.x + dx * k, nz = e.z + dz * k;
  if (!wet(nx, nz) || wet(e.x, e.z)) { e.x = nx; e.z = nz; return true; }
  // Kıyıya dayandı: yönü azar azar çevirerek kıyı boyunca kayar (geçidin ağzını bulur)
  const st = Math.min(d, step), a0 = Math.atan2(dx, dz);
  for (const da of [0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.57, -1.57]) {
    const px = e.x + Math.sin(a0 + da) * st, pz = e.z + Math.cos(a0 + da) * st;
    if (!wet(px, pz)) { e.x = px; e.z = pz; return true; }
  }
  return false;
}

buildRivers();


// Köyler ve yerleşkeler için rastgele 1. Seviye gönüllü havuzu üretici
function rollTier1Unit(settleType) {
  const r = Math.random();
  if (settleType === 'village') {
    // Köylerden rastgele 1. seviye piyade, okçu veya atlı çıkar
    if (r < 0.45) return 'inf1';
    if (r < 0.78) return 'rng1';
    return 'cav1';
  }
  if (r < 0.40) return 'inf1';
  if (r < 0.72) return 'rng1';
  return 'cav1';
}

function refillSettlementPool(s) {
  while (s.pool.length < s.stock) {
    s.pool.push(rollTier1Unit(s.type));
  }
  if (s.pool.length > s.stock) s.pool.length = s.stock;
}

