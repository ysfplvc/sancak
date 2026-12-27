// ---------- 1.86.0: KÖY GEZİNTİSİ ----------
// Köye girince o kültürün Blender köyü (assets/Koy_<Kültür>.glb) ve köyün işi (assets/Koy_Is.glb) yalnız o an indirilir.
// Sahne şehir gezintisinin altyapısıyla kurulur (yürüme, kamera, Eylem, co-op); sur, kapı ve nöbetçi yoktur (şehir sahnesi gizlenir).
// Bütün köy parçaları malzemeye göre tek ağda birleşir: köy başına ~60 çizim çağrısı. Yerleşim 02x-koy-duzenleri.js'te (Blender'dan aktarılır).
// Muhtar, köy tüccarı ve gönüllüler şehirdeki esnaf gibi "konuşulan kişi"dir (walkVenues): yanına gelince Eylem düğmesi çıkar.

// var: başka dosyalardaki işlevler (zemin rengi) bu dosya okunmadan önce çağrılsa da hata vermez
var KOY = null, koyGroup = null, koyZemin = false;
const koyKultur = s => WORLD_KINGDOM_NAMES[s && s.k] || 'Arion';
const koyIs = s => { const m = /^Village_(Fishing|GrainMill|Lumber|Mining|Livestock)$/.exec(worldVillageKey(s)); return m ? m[1] : ''; };
// İş alanı köyün arkasında (giriş +z'den gelir). a: çapa, r: dönüş, p: [parça, x, z, dönüş, yükseklik], k: işçiler [x, z, baktığı x, z], l: toprak lekeleri [x, z, yarıçap], w: nehir [x0, x1, z0, z1]
// Konumlar Blender önizlemesindeki (is-alanlari.py) dizilişten, çapaya göre (oyun ekseninde).
const KOY_IS = {
  Fishing: { a: [-4, -40], r: Math.PI, p: [['Iskele', 0, 0, 0], ['Kayik', 2.6, 7.1, 0.12, -0.2], ['Balik_Sergi', -2.5, -8.5, 0]], k: [[1.4, -5.3, -2.5, -8.5]], l: [[0, -5, 7], [-3, -9.5, 5]], w: [-170, 170, 3, 27] },
  GrainMill: { a: [10, -36], r: 0, p: [['Degirmen', 0, 0, 0]], k: [[2.7, 3.6, 0, 2.4]], l: [[0, 3, 6.5]] },
  Lumber: { a: [6, -37], r: 0, p: [['Kereste', 0, 0, 0]], k: [[2.2, 1.9, 2.2, 0.1], [2.2, 0.1, 2.2, 1.9], [-0.6, 4.6, 0, 3]], l: [[0, 1, 7.5]] },
  Mining: { a: [0, -46], r: 0, p: [['Maden', 0, 0, 0]], k: [[1.1, 5.2, 3.3, 5.5], [-3.4, 6.4, -4, 5]], l: [[0, 4, 7.5]] }
};
const KOY_TOPRAK = { Kayra: 0.95, Safarid: 1.28, Arion: 1.14, Severia: 0.88, Valen: 1.0 }; // zemin toprağının açıklığı (Blender'daki toprak renkleri)
const KOY_AGAC = { Safarid: ['Agac_Cali', 'Agac_Meyve'], Kayra: ['Agac_Kavak', 'Agac_Mese', 'Agac_Cam'] }; // çevre ağaçları (yoksa köyün kendi ağaç türleri)

// --- Tembel yükleme: yalnız girilen köyün kültürü ve işi ---
const koyYuk = {};
function koyLoad(key) {
  if (MODELS[key]) return Promise.resolve();
  return koyYuk[key] || (koyYuk[key] = loadModel(key, 'assets/' + key + '.glb').then(() => { if (MODELS[key]) for (const o of MODELS[key].children.slice()) MODELS[o.name] = o; }).finally(() => { delete koyYuk[key]; }));
}
const koyNeedIs = s => { const j = koyIs(s); return j && j !== 'Livestock'; };
const koyReady = s => !!MODELS['Koy_' + koyKultur(s)] && (!koyNeedIs(s) || !!MODELS.Koy_Is);
function koyLoadFor(s) { return Promise.all([koyLoad('Koy_' + koyKultur(s)), koyNeedIs(s) ? koyLoad('Koy_Is') : null]); }

// --- Yerleşim: parçalar, engeller, konuşulan kişilerin yerleri (ev sahibi ve misafirde aynı) ---
function koyPlan(s) {
  const kul = koyKultur(s), D = KOY_DUZEN[kul] || KOY_DUZEN.Arion, job = koyIs(s), J = KOY_IS[job];
  const K = { id: s.id, kul, job, items: [], obs: [], circ: [], leke: [], spots: {}, z0: -34, pv: null, water: null };
  const local = (o, lx, lz) => { const c = Math.cos(o.r), sn = Math.sin(o.r); return [o.x + lx * c + lz * sn, o.z - lx * sn + lz * c]; };
  const box = (it, cut) => { // engel: modelin yerel kutusu, parçanın dönüşüyle (cut: kutunun ön sınırı, ör. madenin ağzı)
    const b = modelBox(it.k); if (!b) return;
    const s2 = it.s, sh = 0.08;
    K.obs.push([it.x, it.z, Math.cos(it.r), Math.sin(it.r), b.min.x * s2 + sh, b.max.x * s2 - sh, b.min.z * s2 + sh, (cut ?? b.max.z) * s2 - sh, b.max.y * s2 + (it.y || 0)]);
  };
  const put = (k, x, z, r, sc = 1, y = 0, o = {}) => { const it = { k, x, z, r, s: sc, y, ...o }; if (MODELS[k]) { K.items.push(it); if (!o.free) box(it, o.cut); } return it; };
  const P = {};
  for (const [n, x, z, r, sc] of D.p) { const it = put(kul + '_' + n, x, z, r, sc || 1); (P[n] = P[n] || []).push(it); if (n === 'Agil') K.leke.push([x, z, 5.2]); }
  for (const [n, x, z, r, sc] of D.t) K.circ.push([x, z, 0.45 * (sc || 1)]);
  // iş alanı
  if (J && job !== 'Livestock') {
    const A = { x: J.a[0], z: J.a[1], r: J.r }, rel = (x, z) => local(A, x, z);
    for (const [n, x, z, r, y] of J.p) { const [wx, wz] = rel(x, z); put('Is_' + n, wx, wz, J.r + r, 1, y || 0, n === 'Maden' ? { cut: 1.3 } : {}); }
    if (job === 'GrainMill') { const [wx, wz] = rel(0, 2.95); K.pv = { x: wx, z: wz, y: 6.4, r: J.r }; }
    for (const [x, z, r] of J.l) { const [wx, wz] = rel(x, z); K.leke.push([wx, wz, r]); }
    if (J.w) { const a = rel(J.w[0], J.w[2]), b = rel(J.w[1], J.w[3]); K.water = [Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[1], b[1])]; K.obs.push([0, 0, 1, 0, K.water[0], K.water[1], K.water[2], K.water[3], 0]); }
    K.workers = J.k.map(([x, z, tx, tz]) => { const [wx, wz] = rel(x, z), [ax, az] = rel(tx, tz); return [wx, wz, Math.atan2(ax - wx, az - wz)]; });
    K.z0 = Math.min(K.z0, J.a[1] - 18);
  } else K.workers = [];
  yoHarap(K, yoLv(s)); // 1.97.0: Yeşilova'nın yıkıntıları
  if (job === 'Livestock' && P.Agil) { const a = P.Agil[0], [x, z] = local(a, 1.6, 6.2); K.workers.push([x, z, Math.atan2(a.x - x, a.z - z)]); } // çoban ağılın önünde
  // konuşulan kişiler ve oturanlar (Blender'daki koy_halki ile aynı yerler)
  const bank = (P.Bank || []).slice().sort((a, b) => a.x - b.x);
  const tz = P.Tezgah ? [P.Tezgah[0], (P.Tezgah_Esnaf || [])[0]] : (P.Tente || []).slice().sort((a, b) => b.z - a.z);
  const fl = (P.Sancak || P.Tug || [{ x: 4.6, z: 2.5 }])[0];
  const sp = K.spots;
  if (bank[0]) { const [x, z] = local(bank[0], 0, 0.04), [ex, ez] = local(bank[0], 0, 1.1); sp.muhtar = [x, z, bank[0].r, ex, ez]; }
  if (bank[1]) { const [x, z] = local(bank[1], -0.45, 0.04); sp.oturan = [x, z, bank[1].r]; }
  if (tz[0]) { const [x, z] = local(tz[0], 0, -0.42), [ex, ez] = local(tz[0], 0, 1.55); sp.tuccar = [x, z, tz[0].r, ex, ez]; }
  if (tz[1]) { const [x, z] = local(tz[1], 0.3, 1.6); sp.musteri = [x, z, tz[1].r + Math.PI]; }
  { const x = fl.x + 1.0, z = fl.z + 0.9, a = Math.atan2(-x, -z); sp.gonullu = [x, z, a, x + Math.sin(a) * 0.9, z + Math.cos(a) * 0.9]; }
  // yürüyenlerin dolaştığı noktalar: meydanın çevresinde, engelsiz yerler
  K.ring = [];
  for (let i = 0; i < 16; i++) for (const R of [8.5, 11.5]) { const a = i / 16 * TAU, x = Math.sin(a) * R, z = Math.cos(a) * R - 1; if (koyFree(K, x, z, 0.9)) { K.ring.push([x, z, a]); break; } }
  return K;
}
// x, z boş mu (engel ve ağaçlardan m kadar uzak)
function koyFree(K, x, z, m) {
  for (const o of K.obs) { const dx = x - o[0], dz = z - o[1], lx = dx * o[2] - dz * o[3], lz = dx * o[3] + dz * o[2]; if (lx > o[4] - m && lx < o[5] + m && lz > o[6] - m && lz < o[7] + m) return false; }
  for (const c of K.circ) if (Math.hypot(x - c[0], z - c[1]) < c[2] + m) return false;
  return true;
}
// konuşulan kişiler şehirdeki esnaf gibi listeye girer (Eylem, 📍 düğmesi, pencere hep aynı yoldan)
function koyVenues(K) {
  const L = [], sp = K.spots, v = (id, n, ic, q) => q && L.push({ id, n, ic, x: q[0], z: q[1], hx: 0.6, hz: 0.6, ex: q[3], ez: q[4], koy: 1 });
  v('kmuhtar', 'Köy Muhtarı', '👴', sp.muhtar); v('ktuccar', 'Köy Tüccarı', '⚖️', sp.tuccar); v('kgonullu', 'Köyün Gönüllüleri', '🛡️', sp.gonullu);
  return L;
}

// --- Görüntü: birleşik köy, zemin, göl, ağaçlar ---
// Bütün parçalar malzemeye göre tek ağa: dönüş, ölçek ve konum köşelere işlenir
function koyMerge(items, accent) {
  const B = new Map(), M4 = new THREE.Matrix4(), N3 = new THREE.Matrix3(), v = new THREE.Vector3(), sv = new THREE.Vector3();
  for (const it of items) {
    const parts = bakeWorldModel(it.k); if (!parts) continue;
    M4.makeRotationY(it.r).scale(sv.setScalar(it.s)).setPosition(it.x, it.y || 0, it.z); N3.getNormalMatrix(M4);
    for (const p of parts) {
      const m = p.accent ? accent : p.mat; let b = B.get(m.uuid);
      if (!b) B.set(m.uuid, b = { m, P: [], N: [], U: [], I: [], n: 0 });
      const g = p.geo, pa = g.attributes.position, na = g.attributes.normal, n = pa.count, ix = g.index.array, P = new Float32Array(n * 3), Nn = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        v.fromBufferAttribute(pa, i).applyMatrix4(M4); P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z;
        v.fromBufferAttribute(na, i).applyMatrix3(N3).normalize(); Nn[i * 3] = v.x; Nn[i * 3 + 1] = v.y; Nn[i * 3 + 2] = v.z;
      }
      b.P.push(P); b.N.push(Nn); b.U.push(g.attributes.uv.array);
      for (let i = 0; i < ix.length; i++) b.I.push(ix[i] + b.n);
      b.n += n;
    }
  }
  const cat = (arrs, len) => { const out = new Float32Array(len); let o = 0; for (const a of arrs) { out.set(a, o); o += a.length; } return out; };
  const g = new THREE.Group(); let tris = 0;
  for (const b of B.values()) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(cat(b.P, b.n * 3), 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(cat(b.N, b.n * 3), 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(cat(b.U, b.n * 2), 2));
    geo.setIndex(new THREE.BufferAttribute(b.n > 65535 ? Uint32Array.from(b.I) : Uint16Array.from(b.I), 1));
    geo.computeBoundingSphere();
    const m = new THREE.Mesh(geo, b.m); m.castShadow = true; m.receiveShadow = true; m.userData.koyGeo = 1; g.add(m); tris += b.I.length / 3;
  }
  g.userData.tris = tris;
  return g;
}
// Zemin: meydan, giriş yolu, ağıl önleri ve iş alanında toprak; kenarları çimene yumuşakça karışır (Blender'daki zemin maskesiyle aynı kural)
const KOY_ZEM = 160, KOY_ZPX = 320;
const koySS = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function koyMaske(K, x, z) {
  const w = sgNoise(x / 40 + 3, z / 40 + 1) * 0.6 + sgNoise(x / 20 + 11, z / 20 + 5) * 0.4 - 0.5, w2 = sgNoise(x / 9 + 7, z / 9 + 2) * 0.65 + sgNoise(x / 4.5 + 1, z / 4.5 + 9) * 0.35 - 0.5;
  let m = 1 - koySS(0.82, 1.14, Math.hypot(x / 19, (z + 2) / 17) + w * 0.3 + w2 * 0.06);
  if (z > -2) { const hw = 2.3 + 0.7 * clamp((64 - z) / 48, 0, 1); m = Math.max(m, 1 - koySS(hw - 1, hw + 0.9, Math.abs(x) + w * 1.6 + w2 * 0.5)); }
  for (const [lx, lz, r] of K.leke) m = Math.max(m, 0.9 * (1 - koySS(0.55, 1.05, Math.hypot(x - lx, z - lz) / r + w * 0.5 + w2 * 0.15)));
  m *= 0.92 + 0.16 * (sgNoise(x / 5 + 4, z / 5 + 8) - 0.5) * 2;
  return clamp(m, 0, 1) * (1 - koySS(KOY_ZEM / 2 - 12, KOY_ZEM / 2 - 1, Math.max(Math.abs(x), Math.abs(z))));
}
function koyZeminMesh(K) {
  const S = KOY_ZPX, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'), im = g.createImageData(S, S), d = im.data;
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const v = koyMaske(K, -KOY_ZEM / 2 + (i + 0.5) / S * KOY_ZEM, -KOY_ZEM / 2 + (j + 0.5) / S * KOY_ZEM) * 255 | 0, q = (j * S + i) * 4;
    d[q] = d[q + 1] = d[q + 2] = v; d[q + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const am = new THREE.CanvasTexture(c); am.colorSpace = THREE.NoColorSpace;
  const mp = mat.mud.map.clone(); mp.needsUpdate = true; mp.repeat.set(KOY_ZEM / 8, KOY_ZEM / 8);
  const m = mat.mud.clone(); Object.assign(m, { map: mp, bumpMap: mp, alphaMap: am, transparent: true, depthWrite: false }); m.color.setHex(0xd8c9ae).multiplyScalar(KOY_TOPRAK[K.kul] || 1); seasonMat(m, 'y');
  const geo = new THREE.PlaneGeometry(KOY_ZEM, KOY_ZEM); geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, m); mesh.position.y = 0.03; mesh.receiveShadow = true; mesh.renderOrder = -4; mesh.userData.koyOwn = 1;
  return mesh;
}
// Nehir (balıkçı köyü): köyün arkasından boydan boya geçer, kıyısı dalgalı (1.90.0; önceden küçük bir göldü)
function koyGolMesh(W) {
  const [x0, x1, z0, z1] = W, nx = 170, nz = 16, pos = [], col = [], ix = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = x0 + (x1 - x0) * i / nx, z = z0 + (z1 - z0) * j / nz, e = Math.min(x - x0, x1 - x, z - z0, z1 - z) - (sgNoise(x / 6, z / 6) - 0.5) * 4;
    pos.push(x, 0, z); col.push(1, 1, 1, koySS(0, 3.2, e) * 0.94);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; ix.push(a, c, b, b, c, d); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); G.setIndex(ix); G.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ color: 0x2e4a52, roughness: 0.1, metalness: 0.25, vertexColors: true, transparent: true, depthWrite: false });
  const mesh = new THREE.Mesh(G, m); mesh.position.y = 0.05; mesh.renderOrder = -3; mesh.userData.koyOwn = 1;
  return mesh;
}
// Köyün ağaçları (Blender'daki yerler) ve dışarıda ufka doğru seyrelen ağaçlar, çalılar
function koyAgaclar(K) {
  const D = DOGA(200), T = (KOY_DUZEN[K.kul] || {}).t || [], r = rng(K.id * 131 + 7);
  for (const [n, x, z, ry, sc] of T) D.agac(n, x, z, ry, sc || 1, 0.92 + dgHash(x, z) * 0.16);
  const own = KOY_AGAC[K.kul] || [...new Set(T.map(t => t[0]))].filter(k => !/Cali/.test(k)), uz = k => MODELS[k + '_Uzak'] ? k + '_Uzak' : k;
  const bos = (x, z) => !(Math.abs(x) < 8 && z > 14) && Math.hypot(x, z + 2) > 40 && (!K.water || x < K.water[0] - 3 || x > K.water[1] + 3 || z < K.water[2] - 3 || z > K.water[3] + 3)
    && !(K.job && KOY_IS[K.job] && Math.hypot(x - KOY_IS[K.job].a[0], z - KOY_IS[K.job].a[1]) < 17);
  for (let i = 0, n = 0; i < 260 && n < 85; i++) {
    const a = r() * TAU, R = 42 + Math.pow(r(), 0.7) * 95, x = Math.sin(a) * R, z = Math.cos(a) * R; if (!bos(x, z)) continue;
    const k = own.length ? own[r() * own.length | 0] : 'Agac_Mese'; D.agac(R > 70 ? uz(k) : k, x, z, r() * TAU, 0.85 + r() * 0.45, 0.88 + r() * 0.24); n++;
  }
  for (let i = 0, n = 0; i < 120 && n < 36; i++) { const a = r() * TAU, R = 30 + r() * 50, x = Math.sin(a) * R, z = Math.cos(a) * R; if (!bos(x, z)) continue; D.agac('Agac_Cali', x, z, r() * TAU, 0.7 + r() * 0.7, 0.85 + r() * 0.3); n++; }
  const g = D.build(); g.traverse(o => { if (o.isMesh) o.userData.koyGeo = 1; }); return g;
}
let koyPv = null;
function koyBuild() {
  const K = KOY; if (!K || koyGroup) return;
  const own = SETTLEMENTS.find(x => x.id === K.id), kc = own && KINGDOMS[own.owner] ? KINGDOMS[own.owner].c : '#9c3b2e';
  const accent = new THREE.MeshStandardMaterial({ color: kc, roughness: 0.85, side: THREE.DoubleSide }); accent.userData.koyOwn = 1;
  const g = new THREE.Group();
  const ru = K.items.filter(i => i.ru); if (ru.length) g.add(yoYikik(ru));
  g.add(koyMerge(ru.length ? K.items.filter(i => !i.ru) : K.items, accent), koyZeminMesh(K), koyAgaclar(K));
  if (K.water) g.add(koyGolMesh(K.water));
  koyPv = null;
  if (K.pv && MODELS.Is_Degirmen_Pervane) { koyPv = worldModelInstance('Is_Degirmen_Pervane', accent); koyPv.position.set(K.pv.x, K.pv.y, K.pv.z); koyPv.rotation.set(0, K.pv.r, 0, 'YXZ'); g.add(koyPv); }
  g.userData.accent = accent;
  koyGroup = g; battleEnvGroup.add(g);
  walkVenues = BF.koy ? [] : koyVenues(K);
}
// köyü sahneden kaldırır; yalnız köye ait geometri ve dokular silinir (paylaşılan model parçaları önbellekte kalır)
function koyDrop() {
  if (koyGroup) {
    battleEnvGroup.remove(koyGroup);
    koyGroup.traverse(o => {
      if (!o.isMesh) return;
      if (o.userData.koyGeo || o.userData.koyOwn) o.geometry.dispose();
      if (o.userData.koyMat) o.material.dispose();
      if (o.userData.koyOwn) { if (o.material.map) o.material.map.dispose(); if (o.material.alphaMap) o.material.alphaMap.dispose(); o.material.dispose(); }
    });
    koyGroup.userData.accent.dispose();
  }
  koyGroup = null; koyPv = null;
  if (KOY) { walkVenues = []; if (venueOpen) closeVenue(); }
  KOY = null;
}
function koyClear() {
  koyDrop();
  if (koyZemin) { koyZemin = false; if ((isSiegeMode || BF.koy) && gameState === 'battle') updateTerrainGeometry(); }
}
// renderBattlefield'den her karede (kuşatma ve gezinti dalında): köydeysek şehir sahnesi gizlenir, köy kurulur
let koyCam = 0;
function koySync(dt) {
  const S = siegeState, id = S.active ? (S.koy ? S.koy - 1 : -1) : BF.koy ? BF.koy - 1 : -1;
  if (id < 0) { if (koyGroup || KOY || koyZemin) koyClear(); return; }
  siegeDecorGroup.visible = false;
  if (!koyZemin) { koyZemin = true; updateTerrainGeometry(); }
  if (!KOY || KOY.id !== id) { // misafir: köy verisi ilk karede kurulur (modeller inince)
    const s = SETTLEMENTS.find(x => x.id === id); if (!s) return;
    if (!koyReady(s)) { koyLoadFor(s); return; }
    koyDrop(); KOY = koyPlan(s);
  }
  if (!koyGroup) { koyBuild(); koyCam = 1; }
  if (BF.koy) koyCam = 0; // savaşta kamera ve ipucu değişmez
  if (koyCam) { koyCam = 0; camYaw = Math.PI; camPitch = 0.16; innFade(false); showToast('🏡 Muhtar, köy tüccarı ve gönüllülerin yanına gidip Eylem\'e bas. 📍 düğmesi yerlerini gösterir. Çıkış: 🏃 ÇEKİL.', 6000); }
  if (koyPv) koyPv.rotation.z -= dt * 0.55; // değirmenin kanatları döner
}

// --- Ev sahibi: gezintiyi kur ---
function beginKoyWalk(s, lead = 0) {
  if (gameState !== 'world' || mode === 'client' || (lead === 1 && mode !== 'host') || !koyReady(s)) return;
  const P = worldState.parties, other = 1 - lead, ally = mode !== 'solo' && nearEntrance(P[other], s) && PL(other).captive <= 0 && !P[other].inS;
  const slots = ally ? [0, 1] : [lead];
  pickBattlefield('siege', s, true);
  BF.w = isNight() ? 'gece' : (BF.w === 'gece' ? 'acik' : BF.w);
  isSiegeMode = true; koyZemin = true;
  updateTerrainGeometry();
  applyWeatherLook(false);
  worldState.activeEncounter = { kind: 'walk', targetId: s.id, name: s.name, pre: P.map(p => ({ ...p.roster })), orig: {}, spawn: {}, epow: 0, slots };
  worldState.allyReinforced = ally;
  bxp = { cmd: [0, 0], kills: [0, 0], troop: [{}, {}], tk: [{}, {}] };
  units = []; horses = []; arrows = []; nextId = 1; evQueue = []; waves = [];
  inputs[0] = blankInput(); inputs[1] = blankInput();
  ordS = [{}, {}]; ordT = [{}, {}]; jointLive = false;
  walkKingdom = s.owner > 0 && !(s.fief && slots.includes(s.fief - 1)) ? s.owner : 0;
  siegeState = newSiegeState(true, { meth: 'none' }, s);
  Object.assign(siegeState, { walk: 1, koy: s.id + 1, gateBroken: true, gateHp: 0, igOpen: 1, igHp: 0, inner: 0, kule: 0 });
  koyDrop(); KOY = koyPlan(s); walkVenues = koyVenues(KOY);
  for (const sl of slots) { const u = addPlayer(sl, true); u.x = sl ? 1.2 : -1.2; u.z = u.plz = 30; u.yaw = u.aim = Math.PI; }
  koySpawn(s);
  gameState = 'battle'; result = ''; deployT = 0;
  initBattleMorale('siege');
  assignGroupSlots();
  myId = (units.find(u => u.player === 0) || {}).id || 0;
  enterBattleUI();
  sendStartBattle();
  if (!myId) showToast(`👁️ ${names[lead]} ${s.name} köyünde geziyor. Dönene kadar yukarıdan izliyorsun.`);
}
// Yerleşke ekranındaki "Köyde gez": ekran kararır, köy modeli iner, gezinti kurulur (misafir ev sahibine sorar)
let koyGo = 0;
function koyGoFrom(s) {
  if (koyGo) return;
  koyGo = 1; innFade(true, '🏡 Köye giriliyor…');
  koyLoadFor(s).then(() => {
    if (!koyReady(s)) { innFade(false); showToast('🏡 Köy yüklenemedi; bağlantıyı kontrol edip yeniden dene.'); return; }
    sendSettleAction(s.id, 'walk');
    setTimeout(() => innFade(false), 5000); // köy kurulamadıysa perde yine kalkar
  }).finally(() => { koyGo = 0; });
}
// Ev sahibinde: misafirin isteğiyle de çağrılır; modeller inmemişse önce indirilir
function koyWalkReq(s, slot) {
  if (koyReady(s)) return beginKoyWalk(s, slot);
  koyLoadFor(s).then(() => { const p = worldState.parties[slot]; if (p && nearEntrance(p, s)) beginKoyWalk(s, slot); });
}

// --- Köy halkı ---
function koySpawn(s) {
  const K = KOY, sp = K.spots, r = rng(s.id * 53 + (worldState.day || 0) * 7 + 3);
  const mk = (key, x, z, yaw, o = {}) => {
    const u = newUnit(0, x, z, { owner: 0, troopKey: key, role: 'inf', formIdx: 150 + units.length % 40 });
    Object.assign(u, { walkG: 1, civ: key.startsWith('civ') ? 1 : 0, shield: 0, koy: 1, wy: yaw, plz: z, pgx: x }, o); u.yaw = u.aim = yaw; u.px0 = x; u.pz0 = z; return u;
  };
  if (sp.muhtar) mk('civm', sp.muhtar[0], sp.muhtar[1], sp.muhtar[2], { sit: 1 });                // köyün yaşlısı, bankta
  if (sp.oturan) mk(r() < 0.5 ? 'civf' : 'civ', sp.oturan[0], sp.oturan[1], sp.oturan[2], { sit: 1 }); // bankta oturan köylü
  if (sp.tuccar) mk('civt', sp.tuccar[0], sp.tuccar[1], sp.tuccar[2]);                             // tezgâhın arkasında tüccar
  if (sp.musteri) mk('civf', sp.musteri[0], sp.musteri[1], sp.musteri[2]);                         // öbür tezgâhta alışveriş eden
  if (sp.gonullu) mk('inf1', sp.gonullu[0], sp.gonullu[1], sp.gonullu[2]);                         // gönüllüleri temsilen delikanlı
  for (const [x, z, a] of K.workers) mk(r() < 0.25 ? 'civf' : 'civ', x, z, a);                    // iş başındakiler
  // meydanda dolaşanlar: halkanın bir kesitinde gidip gelir
  const R = K.ring, n = Math.min(4, Math.floor(R.length / 3));
  for (let i = 0; i < n; i++) {
    const st = Math.floor(i * R.length / n + r() * 2) % R.length, kw = [];
    for (let k = 0; k < 4; k++) kw.push(R[(st + k) % R.length].slice(0, 2));
    if (i === 0) kw.push([0.6, 12], [0.4, 20]); // biri köy girişine kadar yürür
    const u = mk(i % 2 ? 'civf' : 'civ', kw[0][0], kw[0][1], 0, { kw, ki: 1 }); u.px0 = u.pz0 = undefined;
  }
}
// Köylünün adımı (walkGuard'dan): oturan ve iş başındaki yerinde kıpırdar, yürüyen noktadan noktaya gider
function koyNpcStep(u, dt) {
  u.tgt = null; u.atk = 0; u.block = 0;
  if (!u.kw) { u.vx = u.vz = 0; u.yaw = u.aim = u.sit ? u.wy : turnTo(u.yaw, u.wy + Math.sin(performance.now() * 0.0006 + u.id * 1.7) * 0.35, 1.2 * dt); return; }
  const g = u.kw[u.ki], d = Math.hypot(g[0] - u.x, g[1] - u.z);
  if (d < 0.5 || (u.kT = (u.kT || 0) + dt) > 14) {
    u.vx = u.vz = 0; u.kP = (u.kP || 0) + dt;
    if (u.kP > 2 + u.id % 4) { u.kP = 0; u.kT = 0; u.ki = (u.ki + 1) % u.kw.length; }
    return;
  }
  if ((u.kcT = (u.kcT || 0) + dt) > 1.5) { // bir yapıya takıldıysa (1,5 sn'de 35 cm'den az yol) sıradaki noktaya döner
    const st = u.kcx !== undefined && Math.hypot(u.x - u.kcx, u.z - u.kcz) < 0.35; u.kcT = 0; u.kcx = u.x; u.kcz = u.z;
    if (st) { u.ki = (u.ki + 1) % u.kw.length; u.kT = 0; return; }
  }
  const a = Math.atan2(g[0] - u.x, g[1] - u.z);
  u.yaw = u.aim = turnTo(u.yaw, a, 5 * dt); u.vx = Math.sin(a) * 1.1; u.vz = Math.cos(a) * 1.1; u.x += u.vx * dt; u.z += u.vz * dt;
}
// Çarpışma (enforceSiegeCollision'dan): yapıların döndürülmüş kutuları, ağaç gövdeleri, göl ve köyün sınırı
function koyCollide(u, dt = 0) {
  const K = KOY; u.yOffset = 0; u.onWall = 0; u.stair = 0;
  if (!K) return;
  if (u.koy && !u.kw && u.px0 !== undefined) { u.x = u.px0; u.z = u.pz0; }
  else {
    let x = u.x, z = u.z; const R = u.mounted ? 0.75 : 0.3;
    for (const o of K.obs) {
      const dx = x - o[0], dz = z - o[1]; let lx = dx * o[2] - dz * o[3], lz = dx * o[3] + dz * o[2];
      const a = lx - (o[4] - R), b = (o[5] + R) - lx, c = lz - (o[6] - R), e = (o[7] + R) - lz;
      if (a <= 0 || b <= 0 || c <= 0 || e <= 0) continue;
      const m = Math.min(a, b, c, e);
      if (m === a) lx -= a; else if (m === b) lx += b; else if (m === c) lz -= c; else lz += e;
      if (dt && BF.koy && !(u.player >= 0)) { // 1.97.0: savaşan asker evin önünde takılmaz, yakın köşesinden dolanır
        const yan = m === c || m === e, now = performance.now(); if (!(u.kyT > now)) { u.kyT = now + 1800; u.kyS = yan ? (lx > (o[4] + o[5]) / 2 ? 1 : -1) : (lz > (o[6] + o[7]) / 2 ? 1 : -1); }
        if (yan) lx += u.kyS * 3.2 * dt; else lz += u.kyS * 3.2 * dt;
      }
      x = o[0] + lx * o[2] + lz * o[3]; z = o[1] - lx * o[3] + lz * o[2];
    }
    for (const t of K.circ) { const dx = x - t[0], dz = z - t[1], d = Math.hypot(dx, dz), mn = t[2] + R; if (d < mn && d > 1e-4) { x = t[0] + dx / d * mn; z = t[1] + dz / d * mn; } }
    u.x = clamp(x, -60, 60); u.z = clamp(z, K.z0, 62);
  }
  u.plz = u.z; u.pgx = u.x;
}
// Kamera yapıların içine girmez (siegeCamIn'den)
function koyCamIn(x, y, z) {
  const K = KOY; if (!K) return false;
  if (y < 0.25) return true;
  for (const o of K.obs) {
    if (y > o[8]) continue;
    const dx = x - o[0], dz = z - o[1], lx = dx * o[2] - dz * o[3], lz = dx * o[3] + dz * o[2];
    if (lx > o[4] - 0.15 && lx < o[5] + 0.15 && lz > o[6] - 0.15 && lz < o[7] + 0.15) return true;
  }
  return false;
}
// Ad etiketi (han içindeki gibi): yalnız konuşulan kişilerin
function koyTag(u) {
  if (!siegeState.koy) return '';
  const k = u.troopKey || '';
  return k === 'civm' ? '👴 Muhtar' : k === 'civt' ? '⚖️ Köy tüccarı' : k === 'inf1' ? '🛡️ Gönüllüler' : '';
}

// --- Konuşma pencereleri (şehir esnafının penceresi: openVenue / renderVenue) ---
Object.assign(VENUE_PPL, {
  kmuhtar: { n: 'Köy Muhtarı', t: 'civm', seed: 21, say: ['Hoş geldin evlat. Köyümüz küçüktür ama kapımız herkese açıktır.', 'Bu yıl ekin iyi, ama yollar eşkıyadan geçilmiyor. Bir el uzatsan iyi olur.', 'Otur biraz; yaşlı adamın sözünü dinleyen kaybetmez.'] },
  ktuccar: { n: 'Köy Tüccarı', t: 'civt', seed: 8, say: ['Taze ekmek, peynir, kurutulmuş et! Şehirden ucuz, komutan.', 'Ne lazımsa söyle; ambarımız bugün dolu.'] },
  kgonullu: { n: 'Gönüllü Delikanlı', t: 'inf1', seed: 4, say: ['Köyün gençleri hazır komutan. Sancağının altında yürümek isteyen çok.', 'Tarlayı bırakıp kılıç kuşanmaya razıyız; yeter ki karnımız doysun.'] }
});
function koyHal(s) {
  const k = KINGDOMS[s.owner], n = (s.pool || []).length, job = { Fishing: 'balıkçılıkla', GrainMill: 'değirmeniyle', Lumber: 'keresteciliğiyle', Mining: 'madeniyle', Livestock: 'hayvancılıkla' }[koyIs(s)] || 'tarlalarıyla';
  return `${s.name}, ${job} geçinen bir ${k ? k.n : ''} köyü. Köyde ${n ? n + ' gönüllü sancak altına girmeyi bekliyor' : 'şimdilik gönüllü kalmadı'}.${s.raid > 0 ? ' Yağmanın izleri hâlâ taze.' : ''}`;
}
function koyVenueHtml(id, sl, ps, row, bt) {
  const s = SETTLEMENTS.find(x => x.id === (worldState.activeEncounter || {}).targetId); if (!s) return ['', ''];
  const p = worldState.parties[sl], ok = canEnter(sl, s), kb = (a, lab, off, cls = 'btn xs primary') => bt(lab, 'kv', a, cls, off);
  let sub = `Hazine: ${ps.gold}🪙`, h = '';
  if (id === 'kmuhtar') {
    sub += ` · ${s.name} ile ilişkin: ${s.rel || 0}`;
    const t = ps.task;
    if (t && t.tgt === s.id && (t.ty === 'food' || t.ty === 'msg')) h += row(t.ty === 'food' ? '🍖 Erzağı teslim et' : '✉️ Mektubu teslim et', taskText(t), kb('deliver', 'Teslim et', t.ty === 'food' && ps.food < 20));
    h += yhRow('kmuhtar', sl, row); // 2.3.0
    for (const [l, a, off, n] of gvActs(sl, s)) if (a !== 'yh:') h += row(a.startsWith('yo') ? '🏚 Yeşilova\'yı kurmak' : GV_AD[t.ty], n || '', kb(a, l, off || !ok)); // 1.97.0
    if (!t && openOffer(ps, 'v', s.id)) h += row('📜 Muhtarın isteği', offerText(ps.tOf), kb('tok', 'Kabul et', !ok) + kb('tno', 'Reddet', false, 'btn xs'));
    else if (!t) h += row('📜 Köyün derdini sor', 'Yapılacak bir iş varsa muhtar anlatır; sonra kararını verirsin.', kb('vtask', 'Görev var mı?', !ok || hostileToPlayer(s.owner, sl)));
    else if (t.gk === 'v' && t.giver === s.id) h += row('📜 Elindeki görev', taskText(t), kb('task_drop', 'Görevi bırak', false, 'btn xs'));
    else if (!(t.tgt === s.id && (t.ty === 'food' || t.ty === 'msg'))) h += row('📜 Görev', 'Elinde başka bir görev var: ' + taskText(t), bt('—', '', '', '', true));
    h += `<div class="list-row"><b>🗣️ Köyün hâli</b><div style="font-size:11.5px;margin-top:4px;opacity:.9">${koyHal(s)}</div></div>`;
  } else if (id === 'ktuccar') {
    const f = foodsOf(ps), rm = foodRoom(sl);
    sub += ` · Erzak: ${ps.food} · Yük: ${loadUsed(sl)}/${loadCap(sl)}`;
    h += `<div class="sec-h">Yiyecek</div><div class="tp-note" style="margin:0 0 4px">${foodVarTxt(ps)}.</div>`;
    for (const F of FOODS) h += row(`${F.ic} ${F.n} (${f[F.k]})`, '', `<span style="display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end">`
      + [5, 20].map(n => { const c = foodPrice(sl, s, F, n); return bt(`+${n} (${c}🪙)`, 'fb', `${F.k}:${n}`, 'btn xs primary', !ok || rm < n || ps.gold < c); }).join('')
      + bt(`−5 (+${foodSell(s, F, 5, mySlot())}🪙)`, 'fs', `${F.k}:5`, 'btn xs', f[F.k] < 5) + '</span>');
  } else if (id === 'kgonullu') {
    const pool = s.pool || [], cnt = k => pool.filter(x => x === k).length, rb = recruitBlock(s), cap = partyCap(sl), full = partyCount(p) >= cap;
    sub += ` · Birlik: ${partyCount(p)}/${cap}` + (rb ? ` · 🚫 ${rb}` : '');
    for (const [k, ic, c, note] of [['inf1', '🛡️', 20, 'Kalkanlı, kılıçlı köy delikanlısı.'], ['rng1', '🏹', 30, 'Avcılıktan gelme, yayı iyi kullanır.'], ['cav1', '🐎', 45, 'Kendi atıyla gelen gönüllü.']]) {
      const pr = volP(sl, s, c), q = cnt(k);
      h += row(`${ic} ${TROOP_TYPES[k].name} [${q}]`, note, kb('rec_' + k, q > 0 ? `Kat (${pr}🪙)` : 'Kalmadı', !ok || !!rb || q <= 0 || ps.gold < pr || full));
    }
    if (full) h += `<div class="tp-note">👥 Birliğin dolu (${partyCount(p)}/${cap}).</div>`;
  }
  return [sub, h];
}
// Ev sahibinde (venueAct'tan): yerleşke ekranındaki işlemlerin aynısı
const KOY_ACTS = ['vtask', 'tok', 'tno', 'task_drop', 'deliver', 'rec_inf1', 'rec_rng1', 'rec_cav1'];
function koyVenueAct(slot, arg) {
  const s = SETTLEMENTS.find(x => x.id === (worldState.activeEncounter || {}).targetId);
  if (!s || s.type !== 'village' || !(KOY_ACTS.includes(arg) || /^(gv|yo):/.test(arg))) return;
  handleSettlementAction(slot, s.id, arg);
}
