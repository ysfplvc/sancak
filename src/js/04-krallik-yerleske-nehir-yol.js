// ---------- 0.8 / 1.37: KRALLIKLAR VE 77 YERLEŞKE (20 ŞEHİR, 25 KALE, 32 KÖY) ----------
// Sahip: 0 = oyuncuların Sancak'ı, 1-5 = krallıklar
const KINGDOMS = [
  { n: 'Sancak', c: '#6d9ae6' },
  { n: 'Kayra Beyliği', c: '#2ec4b6' },
  { n: 'Safarid Sultanlığı', c: '#f2a93b' },
  { n: 'Arion Krallığı', c: '#d04a5c' },
  { n: 'Severia Knezliği', c: '#4a86c8' }, // 1.37: 4 — Slav / Step (kuzey-kuzeydoğu)
  { n: 'Valen Krallığı', c: '#38a169' }    // 1.37: 5 — Roma / Galya (güneybatı)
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
const SETTLEMENTS = [
  // Şehirler (her krallığın bir başkenti ve bir şehri)
  mkS(0, 'city', 'Kayıbalık', 1, -84, 96, { inf3: 8, rng3: 7, cav3: 5 }),
  mkS(16, 'city', 'Otağkent', 1, -340, 320, { inf2: 8, rng2: 7, cav3: 5 }),
  mkS(1, 'city', 'Kızılkale', 2, 236, -192, { inf4: 10, rng3: 6, cav4: 4 }),
  mkS(15, 'city', 'Ribatkent', 2, 310, 330, { inf3: 10, rng2: 6, cav3: 4 }),
  mkS(2, 'city', 'Arkadya', 3, -256, -224, { inf4: 12, rng3: 6, cav3: 3 }),
  mkS(21, 'city', 'Monemva', 3, -120, -390, { inf3: 11, rng3: 6, cav2: 3 }),
  // Kaleler (her krallığa üç)
  mkS(3, 'castle', 'Akhisar', 1, 76, 124, { inf2: 8, rng2: 4 }),
  mkS(18, 'castle', 'Kurtkale', 1, -30, 360, { inf2: 7, rng2: 5, cav2: 2 }),
  mkS(20, 'castle', 'Taşlıbel', 1, -380, -40, { inf2: 8, rng2: 5, cav2: 2 }),
  mkS(4, 'castle', 'Burçkale', 2, 96, -72, { inf3: 9, rng2: 5 }),
  mkS(19, 'castle', 'Sancakburç', 2, 380, 40, { inf3: 9, rng2: 5 }),
  mkS(17, 'castle', 'Kumhisar', 2, 330, -370, { inf3: 9, rng3: 5, cav2: 2 }),
  mkS(5, 'castle', 'Kastron', 3, -112, -96, { inf2: 9, rng2: 5 }),
  mkS(6, 'castle', 'Sideron', 3, 28, -268, { inf4: 10, rng3: 6 }),
  mkS(30, 'castle', 'Mermerhisar', 3, -330, -170, { inf3: 9, rng2: 5 }),
  // Köyler (sahibi en yakın kale ya da şehirdir)
  mkS(7, 'village', 'Yeşilova Köyü', 1, -144, 48),
  mkS(8, 'village', 'Pınarbaşı Köyü', 1, -12, 68),
  mkS(9, 'village', 'Taşlıca Köyü', 1, 152, 56),
  mkS(10, 'village', 'Gümüşdere Köyü', 1, -168, 172),
  mkS(11, 'village', 'Çamlıbel Köyü', 1, 176, 184),
  mkS(12, 'village', 'Nahle Köyü', 2, 4, -44),
  mkS(13, 'village', 'Elaion Köyü', 3, -192, -152),
  mkS(14, 'village', 'Zeytuniye Köyü', 2, 188, -116),
  mkS(22, 'village', 'Rabiye Köyü', 2, 240, 400),
  mkS(23, 'village', 'Ilıca Köyü', 1, 90, 300),
  mkS(24, 'village', 'Karaağaç Köyü', 1, -250, 380),
  mkS(25, 'village', 'Hurmalık Köyü', 2, 320, -40),
  mkS(26, 'village', 'Kervanbaşı Köyü', 2, 200, -330),
  mkS(27, 'village', 'Kumluk Köyü', 1, -330, 120),
  mkS(28, 'village', 'Petrion Köyü', 3, -300, -300),
  mkS(29, 'village', 'Kalavrya Köyü', 3, -10, -400),
  // ---------- 1.37 (Aşama 4): her krallık 4 şehir + 5 kale; iki yeni krallık ve bağlı köyler ----------
  // 1: Kayra Beyliği ekleri (+2 şehir, +2 kale)
  mkS(31, 'city', 'Akşehir', 1, -210, 440, { inf3: 8, rng3: 7, cav3: 5 }),
  mkS(32, 'city', 'Tonyuk', 1, -500, 180, { inf3: 8, rng3: 7, cav4: 5 }),
  mkS(33, 'castle', 'Karataş', 1, -460, 440, { inf2: 8, rng2: 5, cav2: 2 }),
  mkS(34, 'castle', 'Bozhisar', 1, -110, 520, { inf3: 8, rng2: 5, cav2: 2 }),
  // 2: Safarid Sultanlığı ekleri (+2 şehir, +2 kale)
  mkS(35, 'city', 'Akbelde', 2, 510, 160, { inf4: 9, rng3: 6, cav4: 5 }),
  mkS(36, 'city', 'Kumkent', 2, 480, -210, { inf3: 9, rng3: 6, cav4: 5 }),
  mkS(37, 'castle', 'Kızılburç', 2, 540, -30, { inf3: 9, rng2: 5, cav2: 2 }),
  mkS(38, 'castle', 'Kalavun', 2, 460, 430, { inf3: 9, rng3: 5, cav2: 2 }),
  // 3: Arion Krallığı ekleri (+2 şehir, +2 kale)
  mkS(39, 'city', 'Vespera', 3, -440, -420, { inf4: 11, rng3: 6, cav3: 3 }),
  mkS(58, 'city', 'Aetolya', 3, 120, -490, { inf4: 11, rng3: 6, cav3: 3 }),
  mkS(59, 'castle', 'Heliopol', 3, -240, -520, { inf3: 10, rng3: 5 }),
  mkS(60, 'castle', 'Korint', 3, -520, -250, { inf3: 10, rng2: 6 }),
  // 4: Severia Knezliği (4 şehir, 5 kale — kuzey / kuzeydoğu step ve orman hattı)
  mkS(40, 'city', 'Severgrad', 4, 240, -540, { inf4: 10, rng3: 5, cav4: 6 }),
  mkS(41, 'city', 'Ladograd', 4, 520, -490, { inf3: 10, rng2: 6, cav3: 5 }),
  mkS(42, 'city', 'Tver', 4, 410, -570, { inf3: 9, rng3: 5, cav3: 5 }),
  mkS(43, 'city', 'Belozersk', 4, 580, -350, { inf3: 9, rng3: 5, cav3: 5 }),
  mkS(44, 'castle', 'Akorman', 4, 150, -570, { inf3: 9, rng2: 5, cav2: 3 }),
  mkS(45, 'castle', 'Ayazkale', 4, 340, -460, { inf3: 8, rng2: 5, cav2: 3 }),
  mkS(46, 'castle', 'Çamhisar', 4, 560, -560, { inf3: 8, rng2: 5, cav2: 3 }),
  mkS(47, 'castle', 'Buzkale', 4, 480, -390, { inf3: 9, rng2: 5, cav2: 2 }),
  mkS(48, 'castle', 'Kurtburcu', 4, 590, -220, { inf3: 9, rng2: 5, cav2: 3 }),
  // 5: Valen Krallığı (4 şehir, 5 kale — güneybatı / güney orta hat)
  mkS(49, 'city', 'Valenburg', 5, -540, 390, { inf4: 11, hxb: 6, cav4: 4 }),
  mkS(50, 'city', 'Eisenstad', 5, -570, 50, { inf4: 10, hxb: 6, cav3: 4 }),
  mkS(51, 'city', 'Ostarad', 5, -350, 540, { inf3: 10, hxb: 5, cav3: 4 }),
  mkS(52, 'city', 'Kronstan', 5, 60, 540, { inf3: 10, hxb: 5, cav3: 4 }),
  mkS(53, 'castle', 'Demirhisar', 5, -580, 240, { inf3: 9, hxb: 5, cav2: 2 }),
  mkS(54, 'castle', 'Aslanburcu', 5, -560, -110, { inf3: 9, hxb: 5, cav2: 2 }),
  mkS(55, 'castle', 'Taşköprü', 5, -450, 560, { inf3: 9, hxb: 4, cav2: 2 }),
  mkS(56, 'castle', 'Şahinkaya', 5, -180, 570, { inf3: 9, hxb: 5, cav2: 2 }),
  mkS(57, 'castle', 'Kızılsancak', 5, 190, 550, { inf3: 9, hxb: 5, cav2: 2 }),
  // Yeni bölgelere bağlı 16 köy (linkVillages() en yakın kale/şehre bağlar)
  mkS(61, 'village', 'Bozkırköy', 1, -430, 250),
  mkS(62, 'village', 'Söğütlü', 1, -180, 370),
  mkS(63, 'village', 'Vahaköy', 2, 460, 70),
  mkS(64, 'village', 'Tuzluköy', 2, 420, -150),
  mkS(65, 'village', 'Zeytinlik', 3, -380, -470),
  mkS(66, 'village', 'Kayaaltı', 3, 50, -520),
  mkS(67, 'village', 'Kuzeyova', 4, 290, -560),
  mkS(68, 'village', 'Kavakdere', 4, 470, -530),
  mkS(69, 'village', 'Karlıbel', 4, 540, -420),
  mkS(70, 'village', 'Gölbaşı', 4, 520, -290),
  mkS(71, 'village', 'Meşelik', 5, -520, 300),
  mkS(72, 'village', 'Demirözü', 5, -540, 120),
  mkS(73, 'village', 'Aladağ Köyü', 5, -400, 490),
  mkS(74, 'village', 'Yeşilvadi', 5, -70, 550),
  mkS(75, 'village', 'Kızılpınar', 5, 130, 520),
  mkS(76, 'village', 'Akçaköy', 2, 400, 380)
];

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
    seen.add(key); ROADS.push([a.x, a.z, b.x, b.z]); link(a, b); link(b, a);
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
// Yolda hızlı, ormanda yavaş
const terrainSpeed = (x, z, forestMul = 0.85) => distRoad(x, z) < 4 ? 1.45 : atFord(x, z) ? 0.55 : (inForest(x, z) ? forestMul : 1);

// ---------- 1.21: IRMAKLAR — dağdan doğar, kıvrılarak ovaya iner; yalnız köprüden ve sığ geçitten geçilir ----------
// Kontrol noktaları kabaca çizilir; arası yumuşak eğriyle doldurulur, üstüne menderes (kıvrım) eklenir.
const RIVER_DEF = [
  // 1.37: üç ırmağın uçları ±1020'ye (yeni kenar dağlarına) uzadı; kuzeyde Severia ile Arion arasından Buzçay iner
  { n: 'Ulu Irmak', w0: 9, w1: 22, fords: [0.22, 0.5, 0.8], pts: [[1020, -430], [880, -400], [730, -370], [610, -330], [505, -385], [420, -405], [320, -385], [230, -358], [125, -300], [40, -235], [-60, -255], [-150, -300], [-255, -335], [-330, -405], [-420, -505], [-525, -560], [-620, -588], [-735, -630], [-870, -690], [-1020, -730]] },
  { n: 'Gümüşdere', w0: 6, w1: 12, join: 0, fords: [0.3, 0.62], pts: [[-1020, 230], [-880, 245], [-735, 255], [-640, 278], [-560, 300], [-480, 306], [-400, 290], [-305, 212], [-292, 110], [-300, 0], [-276, -100], [-232, -180], [-208, -255], [-196, -318]] },
  { n: 'Akçay', w0: 7, w1: 15, fords: [0.2, 0.45, 0.85], pts: [[380, 1020], [345, 880], [300, 735], [312, 640], [330, 560], [250, 420], [190, 320], [168, 230], [172, 150], [178, 62], [228, -18], [300, -38], [420, -12], [520, 88], [612, 130], [735, 160], [880, 185], [1020, 205]] },
  { n: 'Buzçay', w0: 5, w1: 10, join: 0, fords: [0.35, 0.7], pts: [[300, -1020], [292, -930], [300, -850], [286, -760], [272, -660], [258, -560], [244, -460], [233, -374]] }
];
const RV_CELL = 6, RV_MIN = -1080, RV_N = 360; // 1.37: -1080 .. +1080
var RV = { segs: [], cell: null, cross: [], ready: false }; // var: HW erken çağrılırsa hata vermesin
const RQ = { d: 0, w: 0, y: 0, ri: 0 };
function rivQ(x, z) {
  if (!RV || !RV.ready) return null;
  const cx = Math.floor((x - RV_MIN) / RV_CELL), cz = Math.floor((z - RV_MIN) / RV_CELL);
  if (cx < 0 || cz < 0 || cx >= RV_N || cz >= RV_N) return null;
  const s0 = RV.cell[cz * RV_N + cx];
  if (s0 < 0) return null;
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
  RQ.d = bd; RQ.w = bs.wa + (bs.wb - bs.wa) * bt; RQ.y = bs.ya + (bs.yb - bs.ya) * bt; RQ.ri = r;
  return RQ;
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
// Suya girilebilir mi? (köprü ve geçitte su engel değildir)
function wet(x, z, pad = 0) {
  const q = rivQ(x, z);
  return !!q && q.d < q.w / 2 + 1 + pad && !crossAt(x, z);
}
const nearRiver = (x, z, m) => { const q = rivQ(x, z); return !!q && q.d < q.w / 2 + m; };
const atFord = (x, z) => { const c = crossAt(x, z); return !!c && c.ford && nearRiver(x, z, 1); };
// Köprü üstündeki birlik güvertenin yüksekliğinde yürür
function HWs(x, z) {
  const h = HW(x, z), c = crossAt(x, z);
  if (!c || c.ford) return h;
  const al = Math.abs((x - c.x) * c.dx + (z - c.z) * c.dz);
  return Math.max(h, c.y - Math.max(0, al - (c.hl - 5)) * 0.35);
}
function dryPt(x, z) {
  if (!wet(x, z, 2)) return [x, z];
  for (let r = 3; r < 90; r += 3) for (let a = 0; a < 16; a++) {
    const px = x + Math.cos(a * TAU / 16) * r, pz = z + Math.sin(a * TAU / 16) * r;
    if (!wet(px, pz, 2)) return [px, pz];
  }
  return [x, z];
}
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
  // Kol ırmak ana ırmağa aynı seviyede katılır
  for (const { R, pts } of RL) {
    if (R.join === undefined) continue;
    const M = RL[R.join].pts, e = pts[pts.length - 1];
    let ty = 0, bd = 1e9;
    for (const p of M) { const d = Math.hypot(p.x - e.x, p.z - e.z); if (d < bd) { bd = d; ty = p.y; } }
    const Lt = pts[pts.length - 1].s;
    for (const p of pts) { const k = clamp(1 - (Lt - p.s) / 90, 0, 1); p.y = p.y + (Math.max(ty, Math.min(p.y, ty + 0.4)) - p.y) * k; }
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
      if (d < M && d < best[k]) { best[k] = d; cell[k] = i; }
    }
  });
  RV.cell = cell; RV.ready = true;
  // 1.37: hiçbir yerleşke ırmağın içine ya da dibine düşmez (şehir surları daha geniş); yollar ondan sonra çizilir
  for (const s of SETTLEMENTS) {
    const pad = s.type === 'city' ? 18 : 12;
    if (!wet(s.x, s.z, pad)) continue;
    let done = false;
    for (let r = 4; r < 160 && !done; r += 4) for (let a = 0; a < 24; a++) {
      const px = Math.round(s.x + Math.cos(a * TAU / 24) * r), pz = Math.round(s.z + Math.sin(a * TAU / 24) * r);
      if (wet(px, pz, pad) || Math.max(Math.abs(px), Math.abs(pz)) > WORLD_HALF - 70) continue;
      if (SETTLEMENTS.some(o => o !== s && Math.hypot(o.x - px, o.z - pz) < 40)) continue;
      s.moved = [s.x, s.z]; s.x = px; s.z = pz; done = true; break;
    }
  }
  buildRoads();
  // Köprüler: yolun ırmağı kestiği her yer
  const cross = [];
  for (const [ax, az, bx, bz] of ROADS) {
    const rdx = bx - ax, rdz = bz - az, rl = Math.hypot(rdx, rdz);
    for (const s of segs) {
      const sdx = s.bx - s.ax, sdz = s.bz - s.az, den = rdx * sdz - rdz * sdx;
      if (Math.abs(den) < 1e-6) continue;
      const t = ((s.ax - ax) * sdz - (s.az - az) * sdx) / den, u = ((s.ax - ax) * rdz - (s.az - az) * rdx) / den;
      if (t < 0 || t > 1 || u < 0 || u > 1) continue;
      const x = ax + rdx * t, z = az + rdz * t;
      if (cross.some(c => Math.hypot(c.x - x, c.z - z) < 14)) continue;
      const q = rivQ(x, z), dx = rdx / rl, dz = rdz / rl;
      const sl = Math.hypot(sdx, sdz), sin = Math.abs(dx * sdz / sl - dz * sdx / sl);
      cross.push({ x, z, dx, dz, w: q.w, y: q.y + 1.5, hl: Math.min(44, (q.w / 2 + 7) / Math.max(sin, 0.4)), hw: 4.5, ford: 0 });
    }
  }
  // Sığ geçitler: köprüden uzak, ırmağın belli yerlerinde
  RL.forEach(({ R, pts, L }) => {
    for (const f of R.fords || []) {
      let i = pts.findIndex(p => p.s >= f * L);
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
const NV_C = 8, NV_MIN = -1024, NV_N = 256; // 1.37: -1024 .. +1024 (8 m hücre: büyük haritada mobilde hızlı A*)
let NVblk = null, NV = null, NVg = null, NVfrom = null, NVst = null, NVcl = null, NVgen = 0, navBudget = 3;
function buildNav() {
  NV = new Uint8Array(NV_N * NV_N);
  NVg = new Float32Array(NV_N * NV_N); NVcl = new Uint32Array(NV_N * NV_N);
  NVfrom = new Int32Array(NV_N * NV_N); NVst = new Uint32Array(NV_N * NV_N);
  for (let cz = 0; cz < NV_N; cz++) for (let cx = 0; cx < NV_N; cx++) {
    const x = NV_MIN + (cx + 0.5) * NV_C, z = NV_MIN + (cz + 0.5) * NV_C;
    const q = rivQ(x, z);
    if ((q && q.d < q.w / 2 + 3 && !crossAt(x, z)) || Math.max(Math.abs(x), Math.abs(z)) > WORLD_HALF) NV[cz * NV_N + cx] = 1;
  }
  // 1.27: iki açık hücrenin arasından ince bir su dili geçiyorsa o geçiş kapalıdır
  NVblk = new Uint16Array(NV_N * NV_N);
  for (let cz = 1; cz < NV_N - 1; cz++) for (let cx = 1; cx < NV_N - 1; cx++) {
    const k = cz * NV_N + cx, x = NV_MIN + (cx + 0.5) * NV_C, z = NV_MIN + (cz + 0.5) * NV_C, q = rivQ(x, z);
    if (NV[k] || !q || q.d > q.w / 2 + 14) continue;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      if ((!dx && !dz) || NV[k + dz * NV_N + dx]) continue;
      for (let t = 0.125; t < 1; t += 0.125) if (wet(x + dx * NV_C * t, z + dz * NV_C * t)) { NVblk[k] |= 1 << ((dz + 1) * 3 + dx + 1); break; }
    }
  }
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
  const P = cells.map(k => ({ x: NV_MIN + (k % NV_N + 0.5) * NV_C, z: NV_MIN + (((k / NV_N) | 0) + 0.5) * NV_C }));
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

