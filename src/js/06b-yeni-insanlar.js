
// ---------- 1.80.0: YENİ İNSANLAR (blender/kisi.py + blender/kafa.py → assets/Kisi.bin; kafa ağı: Blender Studio Human Base Meshes, CC0) ----------
// Yüz, kulak, saç, sakal, başlık ve kıyafet ayrı parçalardır; asGeo hepsini tek geometride birleştirir (kişi başına 1 çizim).
// Hareketler (poseSoldier) eski modelle ortaktır. Dosya yüklenmezse eski kodla çizilen model kullanılır.
// Yeni yüz ya da kıyafet eklemek için: parçayı Blender betiğinde üret, aşağıdaki asLook içinde adını seçilenlere ekle.
const AS = { ok: 0, kara: 0, part: {}, mats: [], geo: new Map(), mat: null };
// eklemler: modelin kollar açık çizildiği hâlindeki yerleri (E, sol yan) ve oyundaki dik duruş kemikleri (BP: x, y, z, üst kemik)
const AS_E = { kalca: [0.095, 0.935, 0.010], diz: [0.140, 0.505, -0.012], ayak: [0.183, 0.110, -0.056], bel: [0, 1.06, 0], bas: [0, 1.60, 0], omuz: [0.190, 1.475, -0.012], dirsek: [0.300, 1.185, -0.007], yumruk: [0.402, 0.862, 0.098] };
const AS_LEN = { uyluk: 0.433, kol: 0.310, onkol: 0.352, sx: 0.19 };
const AS_BP = [[0, 0, 0, -1], [0.095, 0.943, 0.01, 0], [0, -AS_LEN.uyluk, 0, 1], [-0.095, 0.943, 0.01, 0], [0, -AS_LEN.uyluk, 0, 3], [0, 1.068, 0, 0], [0, 0.54, 0, 5],
  [-AS_LEN.sx, 0.415, -0.012, 5], [0, -AS_LEN.kol, 0, 7], [0, -AS_LEN.onkol, 0, 8], [AS_LEN.sx, 0.415, -0.012, 5], [0, -AS_LEN.kol, 0, 10], [0, -AS_LEN.onkol, 0, 11]];
// bağlanma dönüşümleri: model açık kollu ve hafif açık bacaklı çizildi, oyunda kemik sıfır açıdayken kol ve bacak dik iner
const asInv = (() => {
  let R = null; const dn = new THREE.Vector3(0, -1, 0);
  const B = (a, b, s) => { const p = new THREE.Vector3(a[0] * s, a[1], a[2]), q = new THREE.Quaternion(); if (b) q.setFromUnitVectors(dn, new THREE.Vector3(b[0] * s, b[1], b[2]).sub(p).normalize()); return { q, p, m: new THREE.Matrix4().compose(p, q, new THREE.Vector3(1, 1, 1)).invert() }; };
  return () => {
    if (R) return R; const E = AS_E, L = [B([0, 0, 0], 0, 1)];
    for (const s of [1, -1]) L.push(B(E.kalca, E.diz, s), B(E.diz, E.ayak, s));
    L.push(B(E.bel, 0, 1), B(E.bas, 0, 1));
    for (const s of [-1, 1]) { const el = B(E.yumruk, 0, s), on = B(E.dirsek, E.yumruk, s); el.q.copy(on.q); el.m.compose(el.p, el.q, new THREE.Vector3(1, 1, 1)).invert(); L.push(B(E.omuz, E.dirsek, s), on, el); }
    return (R = L);
  };
})();
const asSkel = bones => new THREE.Skeleton(bones, asInv().map(b => b.m.clone()));
// dosya düzeni: başlık (JSON: malzeme adları, [parça, köşe, dizin sayısı]) + parça başına 20 baytlık köşeler ve 16 bit dizinler. "ad~" uzak hâldir.
const AS_VB = 20;
(function asParse(buf) {
  if (!buf) return;
  try {
    const n = new DataView(buf).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))); let o = 4 + n;
    for (const [ad, nv, ni] of H.parca) { const b = nv * AS_VB, e = b + ni * 2; AS.part[ad] = { nv, dv: new DataView(buf, o, b), idx: new Uint16Array(buf.slice(o + b, o + e)) }; o += e + (4 - e % 4) % 4; }
    AS.mats = H.mat;
    AS.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0, side: THREE.DoubleSide });
    AS.mat.onBeforeCompile = s => { // aMt: 0 kumaş ve ten, 1 çelik, 2 zincir (hafif halka deseni, uzakta silinir)
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aMt; varying float vMt; varying vec3 vRp; varying vec3 vRn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMt = aMt; vRp = position; vRn = normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vMt; varying vec3 vRp; varying vec3 vRn;')
        .replace('#include <color_fragment>', `#include <color_fragment>
if (vMt > 1.5) {
  vec2 q = vec2(abs(vRn.z) > abs(vRn.x) ? vRp.x : vRp.z, vRp.y) / vec2(0.024, 0.017);
  float fw = max(fwidth(q.x), fwidth(q.y)); q.x += 0.5 * mod(floor(q.y), 2.0);
  float d = length(fract(q) - 0.5), h = smoothstep(0.16, 0.30, d) * (1.0 - smoothstep(0.40, 0.54, d));
  diffuseColor.rgb *= mix(mix(0.72, 1.22, h), 1.0, smoothstep(0.25, 0.70, fw));
}`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = vMt > 1.5 ? 0.6 : mix(roughnessFactor, 0.42, vMt);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = vMt > 1.5 ? 0.4 : 0.6 * vMt;');
    };
    AS.ok = 1;
  } catch (e) { console.warn('insan modelleri okunamadı', e); }
})(KISI_BIN);
const AS_MT = { Celik: 1, Koyu: 1, Altin: 1, Zincir: 2 };
const AS_HEX = { Ten: 0xd9a77c, Sac: 0x4a3020, Ak: 0xe6e0d6, Goz: 0x1c130d, Isik: 0xffffff, Bag: 0x6b1a12, Tm: 0x2b5fb0, Td: 0x1b3a70, Kumas: 0xb39a72, Keten: 0xd9ccb0, Pantolon: 0x57493a, Deri: 0x7a5232, Kosele: 0x4a3322, Eldiven: 0x6a4a2e, Zincir: 0x959ca4, Celik: 0xc2c7ce, Koyu: 0x6d7580, Altin: 0xd9a944, Hasir: 0xc9a75a, Tuy: 0xe9e4d8 };
const AS_RENK = {}; for (const k in AS_HEX) AS_RENK[k] = new THREE.Color(AS_HEX[k]);
const asC = L => L.map(h => new THREE.Color(h));
// yüzlerin kendi ten renkleri (0-8 erkek, 9-11 kadın), saç renkleri: kahve, sarı, siyah, kızıl, kır
const AS_TEN = asC([0xdb9e73, 0xf0b88c, 0xd69975, 0xb3754d, 0xe3a880, 0xe6ad82, 0xf2ba91, 0xcc8f63, 0xdea37d, 0xf0bd98, 0xe0a87f, 0xc98f66]), AS_SAC = asC([0x5c3720, 0x946130, 0x2f2621, 0x80421f, 0x9e9991]);
const AS_KOMUTAN = [1, 7, 8, 6, 4], AS_KSAC = ['kisa', 'geri', 'dagin', 'kisa', 'uzun']; // komutan yaratmadaki 5 yüz → yeni yüz ve saç
const asSacAd = (yuz, sac) => 'H' + (yuz > 8 ? 'K' : yuz > 5 ? 'ABCD'[yuz - 5] : 'A') + '_' + sac;
// kimin nasıl göründüğü: parça adları ve renkler. T: { key, seed, tier, civ, fem, hat, ap, quiver, noble, smith, bare, tm, td }
function asLook(T) {
  const pl = !!T.ap, h = T.seed >= 9000 ? T.seed - 9000 : Math.abs(Math.imul((T.seed | 0) + 1, 2654435761) >>> 0) % (isTouch ? 14 : 30), rn = k => Math.abs(Math.imul(h * 31 + k * 977 + 7, 2246822519) >>> 8) / 16777216, pick = (L, k) => L[Math.min(L.length - 1, Math.floor(rn(k) * L.length))]; // telefonda daha az çeşit: bellek; 2.1.0: 9000 üstü seçilmiş yüz, her cihazda aynı
  const rng = !pl && T.key.startsWith('rng') || T.key === 'hxb', N = [];
  let yuz = pl ? (T.fem ? 9 + T.ap.f % 3 : AS_KOMUTAN[T.ap.f]) : T.fem ? 9 + Math.floor(rn(1) * 3) : Math.floor(rn(1) * 9), sac = '', kulak = 'k', sakal = '', sc;
  if (pl) { sc = HAIR3[T.ap.h].color; sac = T.fem ? (T.ap.b ? 'uzun' : 'geri') : AS_KSAC[T.ap.f]; sakal = !T.fem && T.ap.b ? (T.ap.f === 2 ? 'orta' : 'kisa') : ''; }
  else { sc = AS_SAC[Math.floor(rn(2) * (T.fem ? 4 : 5))]; sac = pick(T.fem ? ['geri', 'uzun', 'orgu'] : ['dagin', 'kisa', 'kisa', 'geri', 'uzun', 'kel'], 3); sakal = T.fem ? '' : pick(['', '', 'kisa', 'kisa', 'orta', 'biyik', 'uzun'], 4); if (sc === AS_SAC[4] && sakal === '' && !T.fem) sakal = 'orta'; }
  if (T.key === 'civm') { sc = AS_SAC[4]; sac = 'geri'; sakal = 'uzun'; } // 1.86.0: köyün muhtarı: ak saçlı, uzun sakallı yaşlı
  const nine = T.key === 'civf' && T.seed >= 9900; if (nine) { sc = AS_SAC[4]; sac = 'geri'; } // 2.3.0: ak saçlı yaşlı kadın
  // başlık: altında kalan saç sadeleşir ya da kalkar
  let bas = T.bare ? '' : T.civ ? (T.hat ? 'BH' : T.fem && !T.noble && !nine && rn(5) < 0.45 ? 'BY' : '') : pl || T.npc ? ['', '', 'B1', 'B3', 'B4', 'B5'][T.tier] : rng && T.tier <= 2 ? 'BK' : 'B' + T.tier;
  if (bas === 'B1' || bas === 'B2' || bas === 'BH') sac = T.fem ? 'orgu' : 'kel';
  else if (bas === 'BY') sac = '';
  else if (bas) { sac = ''; kulak = 'g'; if (sakal === 'uzun' || sakal === 'orta') sakal = 'kisa'; }
  if (sac === 'dagin' || sac === 'uzun') kulak = 'g';
  N.push('Y' + yuz, 'Y' + yuz + kulak); if (sac) N.push(asSacAd(yuz, sac)); if (sakal) N.push('S' + yuz + '_' + sakal); if (bas) N.push(bas);
  if (T.civ) N.push(T.fem ? 'GK' : 'GV', T.smith ? 'EY' : 'EA'); else N.push('G' + T.tier); // EA: gevşek boş el, EY: yumruk
  if (T.smith) N.push('Onluk'); if (T.quiver) N.push('Sadak');
  if (T.noble || (!T.civ && T.tier >= 5)) N.push('Pelerin');
  const C = { Sac: sc, Ten: pl ? SKIN5[FACES[T.ap.f].sk].color : AS_TEN[yuz], Tm: T.tm, Td: T.td };
  if (T.civ) C.Pantolon = T.td.clone().lerp(AS_RENK.Pantolon, 0.5);
  if (T.noble) { C.Keten = AS_RENK.Tuy; C.Pantolon = T.td; }
  return { N, C, narin: T.fem && !T.civ };
}
// bacak dikleşince tabanın yere düz basması için ayak bileğinden ters yönde çevrilir
function asAyak(P, N, n) {
  const I = asInv(), Q = [I[2].q, I[4].q], q = new THREE.Quaternion(), A = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const y = P[i * 3 + 1]; if (y > 0.24) continue; const s = P[i * 3] > 0 ? 0 : 1;
    q.identity().slerp(Q[s], 1 - smooth(clamp((y - 0.10) / 0.14, 0, 1))); A.set(AS_E.ayak[0] * (s ? -1 : 1), AS_E.ayak[1], AS_E.ayak[2]);
    v.fromArray(P, i * 3).sub(A).applyQuaternion(q).add(A).toArray(P, i * 3); v.set(N[i * 4], N[i * 4 + 1], N[i * 4 + 2]).applyQuaternion(q); N[i * 4] = v.x; N[i * 4 + 1] = v.y; N[i * 4 + 2] = v.z;
  }
}
// parçaları tek geometride birleştirir; renk = malzeme rengi × köşe tonu
function asGeo(L, far) {
  const list = L.N.map(k => [AS.part[k + (far ? '~' : '')], k]).filter(p => p[0]); let n = 0, ni = 0; for (const [p] of list) { n += p.nv; ni += p.idx.length; }
  const P = new Float32Array(n * 3), N = new Int8Array(n * 4), C = new Uint16Array(n * 4), J = new Uint8Array(n * 4), W = new Uint8Array(n * 4), M = new Uint8Array(n * 4), I = n > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), col = AS.mats.map(k => L.C[k] || AS_RENK[k]), mt = AS.mats.map(k => AS_MT[k] || 0); let o = 0, q = 0;
  for (const [p, ad] of list) {
    const d = p.dv, ince = L.narin && ad[0] === 'G';
    for (let i = 0; i < p.nv; i++) {
      const b = i * AS_VB, j = (o + i) * 3, k = (o + i) * 4, m = d.getUint8(b + 6), c = col[m], w = d.getUint8(b + 7), bn = d.getUint8(b + 11);
      P[j] = d.getInt16(b, true) / 8192; P[j + 1] = d.getInt16(b + 2, true) / 8192; P[j + 2] = d.getInt16(b + 4, true) / 8192;
      if (ince && Math.abs(P[j]) < 0.235 && P[j + 1] > 0.9) { const y = P[j + 1], g = (a, s) => Math.exp(-(((y - a) / s) ** 2)); P[j] *= 1 - 0.13 * g(1.10, 0.10); P[j + 2] = P[j + 2] * (1 - 0.14 * g(1.08, 0.09)) + (P[j + 2] > 0 ? 0.022 * g(1.30, 0.06) : 0); } // kadın komutan: ince bel
      for (let t = 0; t < 3; t++) { N[k + t] = d.getInt8(b + 8 + t); C[k + t] = Math.min(65535, (t ? t > 1 ? c.b : c.g : c.r) * d.getUint8(b + 12 + t) / 170 * 65535); }
      C[k + 3] = 65535; J[k] = bn & 15; J[k + 1] = bn >> 4; W[k] = 255 - w; W[k + 1] = w; M[k] = mt[m];
    }
    for (const x of p.idx) I[q++] = x + o; o += p.nv;
  }
  asAyak(P, N, n);
  const g = new THREE.BufferGeometry(), A = (k, a, s, z) => g.setAttribute(k, new THREE.BufferAttribute(a, s, z));
  A('position', P, 3); A('normal', N, 4, true); A('color', C, 4, true); A('aMt', M, 4); A('skinIndex', J, 4); A('skinWeight', W, 4, true); g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
}
function asGet(key, f) {
  let g = AS.geo.get(key); if (g) return g;
  if (AS.geo.size > (isTouch ? 130 : 260)) { for (const x of AS.geo.values()) x.dispose(); AS.geo.clear(); } // sahnede duranlar kendiliğinden yeniden yüklenir, kullanılmayanlar bellekten çıkar
  AS.geo.set(key, g = f()); return g;
}
// gövde: [yakın, uzak] iki SkinnedMesh; geometri ilk göründüğünde kurulur
function asBody(root, skel, L) {
  const key = L.N.join() + (L.narin ? 'n' : '') + Object.keys(L.C).map(k => k + L.C[k].getHexString()).join();
  return [0, 1].map(far => {
    const m = new THREE.SkinnedMesh(asBos, AS.mat); m.userData.kur = () => { m.geometry = asGet(key + far, () => asGeo(L, far)); m.userData.kur = null; };
    m.castShadow = true; m.receiveShadow = true; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2.6); m.visible = !far; root.add(m); m.bind(skel, new THREE.Matrix4()); // dönüşüm verilir: yoksa three.js bağlanma dönüşümlerini kemiklerden yeniden hesaplar
    return m;
  });
}
const asBos = new THREE.BufferGeometry(); asBos.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
function asShow(v, far) { v.lodF = far; v.lod[0].visible = !far; v.lod[1].visible = far; const u = v.lod[far ? 1 : 0].userData; if (u.kur) u.kur(); }
// uzaktaki kişi sade hâliyle çizilir (telefonda 10 m, bilgisayarda 16 m)
function asLod(v) {
  const e = v.lod[0].matrixWorld.elements, c = camera.position, far = (e[12] - c.x) ** 2 + (e[13] - c.y) ** 2 + (e[14] - c.z) ** 2 > (isTouch ? 100 : 256);
  if (v.lodF !== far) asShow(v, far);
}
