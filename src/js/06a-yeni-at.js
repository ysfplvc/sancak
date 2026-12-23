
// ---------- 1.79.0: YENİ AT (blender/at.py → assets/At.glb) ----------
// Tek parça, kemikli gövde: eski at 18 parça çiziyordu, bu 1 parça. Uzakta sade hâli (…_Uzak) çizilir.
// Zırh kademeye göre eklenir: 3 alın ve göğüs, 4 boyun ve sağrı da, 5 altın pervaz ve tuylu sorguç.
// Model yüklenemezse makeHorse (06) eski atı çizer.
const AT = { ok: 0, part: {}, bones: [], geo: new Map(), mat: null };
const AT_DON = [0x8f5530, 0x3e2b20, 0xcfc4b2, 0xa8723f, 0x26262b]; // sıcak tonlar: doru, yağız, kır, kula, siyah
const AT_MANE = [0x17100c, 0x0c0908, 0x8f8676, 0x2a1a10, 0x0b0b0d]; // doru, yağız, kır, kula, siyah (mat.horse sırasıyla)
const AT_PERVAZ = { 3: 0x718096, 4: 0x9a7440, 5: 0xd6a844 }; // zırh kenarı: çelik, tunç, altın
const AT_GIZLI = { Percem: 3, Gogus: 3, Yele: 4 }; // bu kademeden sonra zırhın altında kalan parçalar çizilmez
if (MODELS.At) try {
  for (const k of ['At', 'At_Zirh3', 'At_Zirh4', 'At_Zirh5']) AT.part[k] = [], AT.part[k + '_Uzak'] = [];
  MODELS.At.updateMatrixWorld(true);
  MODELS.At.traverse(o => { if (o.isSkinnedMesh) { let p = o; while (p && !AT.part[p.name]) p = p.parent; if (p) AT.part[p.name].push(o); } });
  const sk = AT.part.At[0].skeleton; // bütün parçalar aynı iskeleti kullanır
  AT.bones = sk.bones.map(b => ({ n: b.name, p: b.getWorldPosition(new THREE.Vector3()), par: sk.bones.indexOf(b.parent) }));
  AT.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0 });
  AT.mat.onBeforeCompile = s => { // zırh parlaması köşe değeriyle (aMt): tek malzeme, tek çizim
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aMt; varying float vMt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMt = aMt;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vMt;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.36, vMt);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = 0.7 * vMt;');
  };
  AT.ok = 1;
} catch (e) { console.warn('yeni at kurulamadı', e); }
// parçaları tek geometride birleştirir; renkler köşelere yazılır (donu, yelesi, takım rengi)
function atGeo(far, ci, cloth, tier) {
  const list = ['At', 'At_Zirh3', 'At_Zirh4', 'At_Zirh5'].slice(0, Math.max(1, tier - 1)).flatMap(k => AT.part[k + (far ? '_Uzak' : '')]).filter(m => !(AT_GIZLI[m.material.name] <= tier));
  const col = { Post: new THREE.Color(AT_DON[ci]), Yele: new THREE.Color(AT_MANE[ci]), Zirh: new THREE.Color(0xb9bdc4), ZirhK: new THREE.Color(AT_PERVAZ[tier] || 0), Tuy: cloth, Toynak: new THREE.Color(0x3b3028), Goz: new THREE.Color(0x0c0908), Deri: new THREE.Color(0x4f2f1b), Bez: cloth, Bez2: new THREE.Color(0xd9b45a), Demir: new THREE.Color(0xaab0b8), Isik: new THREE.Color(0xf4f6fa) };
  col.Percem = col.Kuyruk = col.Yele; col.Gogus = col.Deri;
  const n = list.reduce((a, m) => a + m.geometry.attributes.position.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), J = new Uint8Array(n * 4), W = new Float32Array(n * 4), M = new Float32Array(n), I = []; let o = 0;
  for (const m of list) {
    const a = m.geometry.attributes, c = col[m.material.name] || col.Deri, mt = /^Zirh|^Demir/.test(m.material.name) ? 1 : 0, map = m.skeleton.bones.map(b => AT.bones.findIndex(x => x.n === b.name));
    for (let i = 0; i < a.position.count; i++) {
      const j = (o + i) * 3, k = (o + i) * 4, s = a.color ? a.color.getX(i) : 1; M[o + i] = mt;
      P[j] = a.position.getX(i); P[j + 1] = a.position.getY(i); P[j + 2] = a.position.getZ(i); N[j] = a.normal.getX(i); N[j + 1] = a.normal.getY(i); N[j + 2] = a.normal.getZ(i);
      C[j] = c.r * s; C[j + 1] = c.g * s; C[j + 2] = c.b * s;
      for (let q = 0; q < 4; q++) { J[k + q] = Math.max(0, map[a.skinIndex.getComponent(i, q)]); W[k + q] = a.skinWeight.getComponent(i, q); }
    }
    for (const x of m.geometry.index.array) I.push(x + o); o += a.position.count;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('aMt', new THREE.BufferAttribute(M, 1)); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(J, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4)); g.setIndex(I);
  return g;
}
function atGeos(ci, clothM, tier) { // [yakın, uzak]; aynı don, renk ve kademedeki atlar geometriyi paylaşır
  const key = ci + '|' + clothM.color.getHexString() + '|' + tier;
  if (!AT.geo.has(key)) AT.geo.set(key, [atGeo(0, ci, clothM.color, tier), atGeo(1, ci, clothM.color, tier)]);
  return AT.geo.get(key);
}
function makeHorse2(ci, clothM, tier = 1) {
  ci = Math.abs(ci | 0) % AT_DON.length; tier = tier < 3 ? 1 : Math.min(5, tier); const root = new THREE.Group(), G = atGeos(ci, clothM, tier);
  const B = AT.bones.map(b => { const x = new THREE.Bone(); x.name = b.n; return x; }), by = {};
  AT.bones.forEach((b, i) => { by[b.n] = B[i]; if (b.par >= 0) { B[i].position.copy(b.p).sub(AT.bones[b.par].p); B[b.par].add(B[i]); } else { B[i].position.copy(b.p); root.add(B[i]); } });
  root.updateMatrixWorld(true); const skel = new THREE.Skeleton(B);
  const lod = G.map((g, i) => { const m = new THREE.SkinnedMesh(g, AT.mat); m.castShadow = true; m.receiveShadow = true; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.2, 0), 2.4); m.visible = !i; root.add(m); m.bind(skel); return m; });
  root.userData = { at2: 1, skel, ci, tier, clothM, hex: clothM.color.getHex(), legs: [by.OnS, by.OnG, by.ArS, by.ArG], knees: [by.OnBilekS, by.OnBilekG, by.ArBilekS, by.ArBilekG], ph: Math.random() * 6, lod, boyun: by.Boyun, bas: by.Bas, kuyruk: by.Kuyruk, t: Math.random() * 20 };
  return root;
}
// uzaktaki at sade hâliyle çizilir; sancak rengi değişirse örtü de yeni renge döner
function at2Lod(d) {
  const e = d.lod[0].matrixWorld.elements, c = camera.position, far = (e[12] - c.x) ** 2 + (e[13] - c.y) ** 2 + (e[14] - c.z) ** 2 > (isTouch ? 324 : 900); // telefonda 18 m, bilgisayarda 30 m
  d.lod[0].visible = !far; d.lod[1].visible = far;
  if (d.clothM.color.getHex() !== d.hex) { d.hex = d.clothM.color.getHex(); atGeos(d.ci, d.clothM, d.tier).forEach((g, i) => d.lod[i].geometry = g); }
}
// boyun, baş ve kuyruk: yürürken adıma uyar, dörtnalda öne uzanır, dururken başını sallar ve otlar gibi eğilir
function at2Anim(d, h, dt, sp, gal) {
  at2Lod(d); d.t += dt; const wk = clamp(sp / 3, 0, 1), id = 1 - wk, s = Math.sin(d.ph), t = d.t;
  const eg = id * smooth(clamp(Math.sin(t * 0.21 + d.lod[0].id) * 3 - 1.9, 0, 1)); // ara sıra başını indirir
  const nx = 0.02 + Math.sin(d.ph * 2) * 0.05 * wk * (1 - gal) + gal * (0.30 + s * 0.13) + id * Math.sin(t * 0.9) * 0.025 + eg * 0.55 - (d.rear ? 0.35 : 0);
  d.boyun.rotation.x += (nx - d.boyun.rotation.x) * Math.min(1, dt * 9); d.boyun.rotation.y = id * Math.sin(t * 0.37 + 1) * 0.12;
  d.bas.rotation.x = -d.boyun.rotation.x * 0.55 + id * Math.sin(t * 1.3) * 0.04 + eg * 0.3; d.bas.rotation.y = id * Math.sin(t * 0.53) * 0.16;
  d.kuyruk.rotation.x = 0.08 * wk + gal * (0.75 + s * 0.14); d.kuyruk.rotation.z = Math.sin(t * (1.6 + wk * 2)) * (0.13 - gal * 0.05);
}
