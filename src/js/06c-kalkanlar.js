// ---------- 1.80.0: KALKANLAR (hafif bombeli üç biçim) ----------
// Kod çizer, dosya yüklenmez. Boyları gerçeğe göre: yuvarlak 60 cm, üçgen 46×62 cm, damla (mızrakçı) 46×92 cm.
// Ölçü değiştirmek için: SHB içindeki w (yarı en), ust ve alt (merkezden yukarı ve aşağı boy).
const SHB = {
  y: { w: 0.30, ust: 0.30, alt: 0.30, d: 0.05, bh: 0.60, by: 0 },    // yuvarlak
  u: { w: 0.23, ust: 0.26, alt: 0.36, d: 0.055, bh: 0.52, by: 0.02 }, // üçgen
  d: { w: 0.23, ust: 0.30, alt: 0.62, d: 0.065, bh: 0.50, by: 0.07 }  // damla
};
// dış çizgi: merkezden (0, 0) saat yönünün tersine 28 nokta
function shOut(k) {
  const b = SHB[k], L = [], n = 28;
  if (k === 'y') { for (let i = 0; i < n; i++) { const a = i / n * TAU; L.push([Math.cos(a) * b.w, Math.sin(a) * b.w]); } return L; }
  const R = []; // sağ yan: alttaki uçtan üst ortaya
  if (k === 'u') { for (let i = 0; i < 9; i++) { const t = i / 8; R.push([b.w * Math.sin(t * Math.PI / 2) ** 0.8, -b.alt + (b.alt + 0.04) * t ** 1.35]); } R.push([b.w, 0.13], [b.w, b.ust], [b.w * 0.66, b.ust + 0.008], [b.w * 0.33, b.ust + 0.012]); }
  else { for (let i = 0; i < 8; i++) { const t = i / 7; R.push([b.w * Math.sin(t * Math.PI / 2) ** 0.95, -b.alt + (b.alt + 0.08) * t ** 1.12]); } for (let i = 1; i < 6; i++) { const a = i / 6 * Math.PI / 2; R.push([b.w * Math.cos(a), 0.08 + (b.ust - 0.08) * Math.sin(a)]); } }
  R.push([0, b.ust + (k === 'u' ? 0.013 : 0)]);
  for (const p of R) L.push(p);
  for (let i = R.length - 2; i > 0; i--) L.push([-R[i][0], R[i][1]]);
  return L;
}
const shZ = (k, x, y) => { const b = SHB[k]; return b.d * (1 - (k === 'y' ? (x * x + y * y) : x * x) / (b.w * b.w)); };
// halkalardan yüzey: [dış çizgiye oran, öne kayma] listesi; ilk oran 0 ise orta nokta
function shGeo(k, ad, rings, ters) {
  return geo('kal' + k + ad, () => {
    const O = shOut(k), n = O.length, P = [], I = [], uv = [], b = SHB[k];
    for (const [s, dz] of rings) for (const [x, y] of O) { const X = x * s, Y = y * s; P.push(X, Y, shZ(k, Math.min(1, s) * x, Math.min(1, s) * y) + dz); uv.push(0.5 + X / (b.bh * 1.6), 0.5 + (Y - b.by) / b.bh); }
    for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < n; i++) { const a = r * n + i, c = r * n + (i + 1) % n, d = a + n, e = c + n; if (ters) I.push(a, e, d, a, c, e); else I.push(a, d, e, a, e, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
  });
}
const shYuz = k => shGeo(k, 'on', [[0.001, 0], [0.5, 0], [0.96, 0]]), shBayrak = k => shGeo(k, 'by', [[0.001, 0.004], [0.5, 0.004], [0.94, 0.004]]);
const shArka = k => shGeo(k, 'ar', [[0.001, -0.022], [0.5, -0.022], [0.97, -0.022]], 1), shKenar = k => shGeo(k, 'ke', [[0.92, 0.002], [0.93, 0.012], [1.0, 0.010], [1.015, -0.010], [1.0, -0.028], [0.93, -0.026]]);
// yüzeye oturan düz şerit (haydut ve düşman kalkanlarının haçı)
const shSerit = (k, dik, e) => geo('kalS' + k + dik, () => {
  const b = SHB[k], P = [], I = [], n = 8, a0 = dik ? -b.alt * 0.86 : -b.w * 0.93, a1 = dik ? b.ust * 0.92 : b.w * 0.93, y0 = k === 'y' ? 0 : 0.09;
  for (let i = 0; i <= n; i++) { const t = a0 + (a1 - a0) * i / n; for (const s of [-1, 1]) { const w = dik ? Math.min(e, shEn(k, t) * 0.93) : e, x = dik ? s * w : t, y = dik ? t : y0 + s * e; P.push(x, y, shZ(k, x, y) + (dik ? 0.006 : 0.005)); } }
  for (let i = 0; i < n; i++) { const a = i * 2; if (dik) I.push(a, a + 1, a + 3, a, a + 3, a + 2); else I.push(a, a + 2, a + 3, a, a + 3, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); return g;
});
// verilen yükseklikte kalkanın yarı eni
function shEn(k, y) { let m = 0; const O = shOut(k); for (let i = 0; i < O.length; i++) { const [x0, a] = O[i], [x1, c] = O[(i + 1) % O.length]; if ((a - y) * (c - y) <= 0 && a !== c) m = Math.max(m, x0 + (x1 - x0) * (y - a) / (c - a)); } return m; }
// k: biçim, sv: seviye, fk: sancak (eksi ise düz haç)
function makeShield(sh, k, sv, fk, R) {
  const P = partList(), kn = sv >= 5 ? 'gold' : sv >= 3 ? 'metal' : 'leather';
  P.add('tm', shYuz(k)); P.add('wood', shArka(k)); P.add('wood', BOX(0.30, 0.035, 0.02), 0, 0, SHB[k].d - 0.036); P.add(kn, shKenar(k));
  if (fk < 0) { P.add('td', shSerit(k, 1, 0.042)); P.add('td', shSerit(k, 0, 0.042)); P.add(kn === 'leather' ? 'metal' : kn, SPH(0.058), 0, k === 'y' ? 0 : 0.09, SHB[k].d + 0.012, 0, 0, 0, 1, 1, 0.5); }
  delete P.add; addParts(sh, 'kal' + k + kn + (fk < 0 ? '' : 'f'), P, R);
  if (fk >= 0) sh.add(new THREE.Mesh(shBayrak(k), flagMat(fk)));
}
