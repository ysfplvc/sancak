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
  if (s.kiyi) return s.kiyi.yaw; // 1.90.0: balıkçı köyünün iskelesi suya bakar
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
// 1.47.9: bütün yerleşkeler zeminden biraz yüksekte durur (WORLD_LIFT): zemin yüzeyi modelin tabanını yutmasın. Modelin temeli 0.5 m aşağı uzanır, bu yüzden alt kenar yine zeminin altında kalır.
const WORLD_LIFT = 0.3;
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
  pts.forEach(([lx, lz]) => { const [wx, wz] = W(lx, lz); pos.push(lx, top, lz, lx, Math.min(HW(wx, wz) - y0 - 0.4 - WORLD_LIFT, bb.min.y), lz); });
  const n = pts.length;
  for (let i = 0; i < n; i++) { const a = i * 2, b = ((i + 1) % n) * 2; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const m = base.mat.clone(); m.side = THREE.DoubleSide;
  const sk = new THREE.Mesh(geo, m); sk.castShadow = true; sk.receiveShadow = true; g.add(sk);
  g.userData.y0 = y0;
}
// 1.47.6: ZEMİNE UYUM (şehir ve kale, doğal zeminde). Sur, burç ve kapı kulesi araziyi izler; meydan, evler ve avlu tek seviyede (set üstü platform) kalır.
// Sur ve üstündeki mazgallar köşe köşe araziye göre kayar; burç ve kapı kulesi bütün olarak bulundukları yerin arazisine yükselir ya da alçalır; sancak direği üstünde durduğu kuleyi izler.
// Alt kenarlar 1 m aşağı uzatılır (temel): arazi inip çıksa da altta boşluk kalmaz.
const WORLD_PERIM_RE = /(Walls|Towers|Gatehouse|Banner_Poles|Banner_Main)/;
const WORLD_CONF_SRC = {};
function worldConformSource(key) {
  if (WORLD_CONF_SRC[key]) return WORLD_CONF_SRC[key];
  const src = MODELS[key], comps = []; if (!src) return (WORLD_CONF_SRC[key] = comps);
  src.updateMatrixWorld(true);
  src.traverse(o => {
    if (!o.isMesh || !o.geometry.attributes.position || !WORLD_PERIM_RE.test(worldObjPath(o))) return;
    const g = o.geometry.clone().applyMatrix4(o.matrixWorld), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, n = P.count;
    const ix = g.index ? g.index.array : Uint32Array.from({ length: n }, (_, i) => i);
    const par = new Int32Array(n).map((_, i) => i), find = a => { while (par[a] !== a) { par[a] = par[par[a]]; a = par[a]; } return a; };
    const seen = new Map();
    for (let i = 0; i < n; i++) { const k = Math.round(P.getX(i) * 500) + '_' + Math.round(P.getY(i) * 500) + '_' + Math.round(P.getZ(i) * 500); if (seen.has(k)) par[find(i)] = find(seen.get(k)); else seen.set(k, i); }
    for (let i = 0; i < ix.length; i += 3) { par[find(ix[i + 1])] = find(ix[i]); par[find(ix[i + 2])] = find(ix[i]); }
    const byRoot = new Map();
    for (let i = 0; i < ix.length; i += 3) { const r = find(ix[i]); if (!byRoot.has(r)) byRoot.set(r, []); byRoot.get(r).push(ix[i], ix[i + 1], ix[i + 2]); }
    for (const tri of byRoot.values()) {
      const map = new Map(), pos = [], nor = [], uv = [], idx = [];
      let mnx = 1e9, mxx = -1e9, mnz = 1e9, mxz = -1e9, mny = 1e9;
      for (const v of tri) {
        let nv = map.get(v);
        if (nv === undefined) {
          nv = pos.length / 3; map.set(v, nv);
          const x = P.getX(v), y = P.getY(v), z = P.getZ(v); pos.push(x, y, z);
          nor.push(N ? N.getX(v) : 0, N ? N.getY(v) : 1, N ? N.getZ(v) : 0); uv.push(U ? U.getX(v) : 0, U ? U.getY(v) : 0);
          mnx = Math.min(mnx, x); mxx = Math.max(mxx, x); mnz = Math.min(mnz, z); mxz = Math.max(mxz, z); mny = Math.min(mny, y);
        }
        idx.push(nv);
      }
      comps.push({ mat: o.material, banner: /Banner/.test(worldObjPath(o)), pos, nor, uv, idx, mnx, mxx, mnz, mxz, mny, long: !(Math.min(mxx - mnx, mxz - mnz) > 2.5 && Math.max(mxx - mnx, mxz - mnz) <= 7) }); // long: köşe köşe uyar (sur, mazgal, süs); değilse bütün olarak (burç, kapı kulesi)
    }
  });
  return (WORLD_CONF_SRC[key] = comps);
}
function addWorldConform(s, g, key, yaw, y0, accentMat) {
  const comps = worldConformSource(key); if (!comps.length) return;
  const c = Math.cos(yaw), sn = Math.sin(yaw), off = (lx, lz) => clamp(HW(s.x + lx * c + lz * sn, s.z - lx * sn + lz * c) - y0, -40, 40);
  const solid = comps.filter(k => !k.banner).map(k => ({ k, o: off((k.mnx + k.mxx) / 2, (k.mnz + k.mxz) / 2) }));
  const rigidOff = k => { // sancak: üstünde durduğu burç ya da kapı kulesinin kayması
    const cx = (k.mnx + k.mxx) / 2, cz = (k.mnz + k.mxz) / 2; let best = 0, bd = 1e9;
    for (const q of solid) { const dx = Math.max(q.k.mnx - cx, 0, cx - q.k.mxx), dz = Math.max(q.k.mnz - cz, 0, cz - q.k.mxz), d = Math.hypot(dx, dz); if (d < bd) { bd = d; best = q.o; } }
    return best;
  };
  const byMat = new Map();
  for (const k of comps) {
    const rig = k.banner ? rigidOff(k) : k.long ? 0 : off((k.mnx + k.mxx) / 2, (k.mnz + k.mxz) / 2);
    const mn = k.mny + 0.3, nv = k.pos.length / 3, pos = new Float32Array(k.pos);
    for (let i = 0; i < nv; i++) {
      const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
      pos[i * 3 + 1] = y + (k.long ? off(x, z) : rig) - (!k.banner && y < mn ? 1.0 : 0);
    }
    const nm = k.mat.name || k.mat.uuid;
    let b = byMat.get(nm); if (!b) byMat.set(nm, b = { mat: k.mat, pos: [], nor: [], uv: [], idx: [], n: 0 });
    for (const v of pos) b.pos.push(v); for (const v of k.nor) b.nor.push(v); for (const v of k.uv) b.uv.push(v);
    for (const i of k.idx) b.idx.push(i + b.n); b.n += nv;
  }
  for (const b of byMat.values()) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
    geo.setIndex(b.n > 65535 ? new THREE.Uint32BufferAttribute(b.idx, 1) : new THREE.Uint16BufferAttribute(b.idx, 1));
    geo.computeVertexNormals(); geo.computeBoundingSphere();
    const m = new THREE.Mesh(geo, b.mat.name === 'Mat_Faction_Accent' ? accentMat : b.mat); m.castShadow = true; m.receiveShadow = true; m.userData.own = true; g.add(m);
  }
}
// Yerleşkenin modelini döndürür (yoksa null: eski çizim kullanılır)
function makeWorldSettlementModel(s) {
  const key = worldModelKey(s);
  if (!MODELS[key]) return null;
  for (const m of mat.roofK) m.side = THREE.DoubleSide; // sahibin rengiyle boyanan sancak/şerit iki yüzden görünür
  const natural = s.nf || (s.style && s.style.endsWith('_Sloped')), conf = natural && s.type !== 'village', accent = mat.roofK[s.owner] || mat.roofRed;
  const g = worldModelInstance(key, accent, conf ? WORLD_PERIM_RE : null);
  if (!g) return null;
  g.rotation.y = worldModelYaw(s);
  if (natural) addWorldSkirt(s, g, key, g.rotation.y); // düz zeminde etek yok: modelin kendi 0.5 m temeli zaten yeterince derinde
  if (conf && g.userData.y0 !== undefined) addWorldConform(s, g, key, g.rotation.y, g.userData.y0, accent);
  g.userData.y0 = (g.userData.y0 ?? HW(s.x, s.z)) + WORLD_LIFT;
  if (s.kiyi) { g.userData.y0 = s.kiyi.y + 0.28; g.userData.dx = Math.sin(s.kiyi.yaw) * KIYI_M; g.userData.dz = Math.cos(s.kiyi.yaw) * KIYI_M; }
  g.userData.worldModel = key;
  return g;
}
