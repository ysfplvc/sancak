// ---------- SEVİYEYE GÖRE GÖRSEL OLARAK GELİŞEN 3D ASKER & AT MODELLERİ ----------
// 1.32: komutan yüzleri (ten, kafa ölçüsü, burun, göz aralığı, kaş, çene) ve saç renkleri
const SKIN5 = [M(0xf0c8a4), M(0xd9a77c), M(0xc08a5c), M(0x9a6a44), M(0xe4b48a)];
const HAIR3 = [M(0x16110d), M(0x5a3620), M(0xc49a52)];
const HAIR_N = ['Siyah', 'Kahverengi', 'Sarı'], HAIR_C = ['#16110d', '#5a3620', '#c49a52'];
const FACES = [
  { sk: 0, hs: [0.95, 1.1, 1], nose: [0.045, 0.075, 0.06], ex: 0.056, by: 0, brow: 0.12, jaw: 0.95 },
  { sk: 1, hs: [1.02, 1.04, 1.02], nose: [0.055, 0.085, 0.075], ex: 0.06, by: 0.006, brow: -0.05, jaw: 1.15 },
  { sk: 2, hs: [0.92, 1.14, 0.98], nose: [0.04, 0.08, 0.065], ex: 0.052, by: -0.004, brow: 0.22, jaw: 0.85 },
  { sk: 3, hs: [1.0, 1.06, 1.0], nose: [0.058, 0.07, 0.07], ex: 0.059, by: 0.004, brow: 0.0, jaw: 1.05 },
  { sk: 4, hs: [0.97, 1.12, 1.0], nose: [0.042, 0.095, 0.08], ex: 0.054, by: -0.002, brow: 0.16, jaw: 0.9 }
];
// 1.38.1: yabancı yerleşkede gezinirken nöbetçiler o krallığın rengini giyer (walkKingdom; 0 = bizim yer)
var walkKingdom = 0;
const kingdomCloth = [];
function clothOf(k) {
  if (kingdomCloth[k]) return kingdomCloth[k];
  const a = mat.team[1].clone(), b = mat.teamDark[1].clone();
  a.color.set(FLAG_BG[k]); b.color.set(FLAG_BG[k]).multiplyScalar(0.6);
  return (kingdomCloth[k] = [a, b]);
}
// 1.76.0: kalkanın yüzündeki sancak: bayrak resmi kalkan biçiminde kesilir (r: yuvarlak kalkanın yarıçapı, 0: üçgen kalkan)
const flagFace = r => geo('shFlag' + r, () => {
  let g;
  if (r) g = new THREE.CircleGeometry(r * 0.93, 24);
  else {
    const s = new THREE.Shape(), k = 0.97;
    s.moveTo(-0.29 * k, 0.31); s.lineTo(0.29 * k, 0.31); s.lineTo(0.29 * k, 0.02);
    s.quadraticCurveTo(0.27 * k, -0.35, 0, -0.505); s.quadraticCurveTo(-0.27 * k, -0.35, -0.29 * k, 0.02); s.closePath();
    g = new THREE.ShapeGeometry(s, 8); g.scale(1.08, 1.08, 1);
  }
  const p = g.attributes.position, uv = g.attributes.uv, h = r ? r * 2 : 0.74, y0 = r ? 0 : -0.01;
  for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / (h * 1.6), 0.5 + (p.getY(i) - y0) / h);
  return g;
});
function makeSoldier(team, isPlayer, ownerSlot = 0, troopKey = 'inf1', seed = 0, wk = 'w1', kc = 0, look = null) {
  // 1.9: yuvarlak hatlı gövde, yüz (göz, burun, sakal), seviyeye göre zırh: keten → gambeson → zincir → plaka;
  // miğferler: keçe başlık / burunluklu / konik + zincir başlık / kapalı miğfer. Parçalar malzemeye göre birleşir.
  const tInfo = TROOP_TYPES[troopKey] || TROOP_TYPES.inf1;
  // 1.76.0: komutanın üstünde yalnız kuşandığı görünür (zırh, silah, kalkan, sadak)
  const LK = isPlayer ? look || (portraitBare ? { w: '', k: '', a: '', b: '' } : plLook(ownerSlot)) : null;
  const tier = isPlayer ? { a1: 2, a2: 3, a3: 5 }[LK.a] || 1 : tInfo.tier;
  const wt = isPlayer ? { w1: 2, w2: 3, w3: 5 }[LK.w] || 1 : tier, stt = isPlayer ? { k2: 3, k3: 5 }[LK.k] || 2 : tier; // silah ve kalkan seviyesi
  const wtrim = wt >= 4 ? 'gold' : 'metal';
  const branch = isPlayer ? 'inf' : tInfo.branch;
  const isSpear = isPlayer ? wk === 'sp' : tInfo.wpn === 'spear';
  const civ = !isPlayer && troopKey.startsWith('civ'); // 1.36: vatandaş (silahsız, zırhsız, renkli giysi)
  const hasSh = civ ? false : isPlayer ? !!LK.k && wk !== 'w2' && wk !== 'sp' : (branch === 'inf' && !isSpear);
  const two = isPlayer && wk === 'w2';
  const fem = isPlayer ? plG[ownerSlot] === 'f' : troopKey === 'civf' || (troopKey.startsWith('civn') && npcDef(+troopKey.slice(4))?.g === 'f'); // 1.25: kadın komutan: sakal ve bıyık yok, örgülü saç
  const ap = isPlayer ? plA[ownerSlot] || cleanAp() : null, FC = ap ? FACES[ap.f] : null;
  const fv = seed % 4, beard = fem ? 0 : ap ? (ap.b ? 2 : 0) : Math.floor(seed / 4) % 3, hat = civ && !fem && seed % 3 === 0;
  const VK = isPlayer ? 'P' + (fem ? 'f' : 'm') + ap.f + ap.h + ap.b + 't' + tier + (LK.b ? 'q' : '') + (portraitBare ? 'x' : '') : troopKey + '_' + fv + beard + (hat ? 'h' : '');
  const tm = civ ? CIV_TM[seed % CIV_TM.length] : kc ? clothOf(kc)[0] : team === 0 ? (ownerSlot === 1 ? mat.ally2 : mat.team[0]) : mat.team[1];
  const td = civ ? CIV_TD[(seed >> 2) % CIV_TD.length] : kc ? clothOf(kc)[1] : team === 0 ? (ownerSlot === 1 ? mat.ally2Dark : mat.teamDark[0]) : mat.teamDark[1];
  const R = k => k === 'tm' ? tm : k === 'td' ? td : k === 'hair' ? (ap ? HAIR3[ap.h] : mat.hair[fv]) : k === 'skin' && FC ? SKIN5[FC.sk] : mat[k];
  const heavy = tier >= 4, mailT = tier >= 3;
  const hm = tier >= 5 ? 'gold' : tier >= 2 ? 'metal' : 'leather';
  const trim = tier >= 4 ? 'gold' : 'metal';

  const root = new THREE.Group();
  // 1.11: iskelet — kalça, diz, bel, boyun, omuz, dirsek ve bilek kemikleri. Parçalar kemiğe bağlanır,
  // malzeme başına tek SkinnedMesh çizilir (eklem arttı ama çizim sayısı azaldı).
  const BP = [[0, 0, 0, -1], [0.12, 0.86, 0, 0], [0, -0.47, 0, 1], [-0.12, 0.86, 0, 0], [0, -0.47, 0, 3], [0, 0.98, 0, 0], [0, 0.65, 0, 5],
    [-0.36, 0.54, 0, 5], [0, -0.32, 0, 7], [0, -0.32, 0, 8], [0.36, 0.54, 0, 5], [0, -0.32, 0, 10], [0, -0.32, 0, 11]];
  const bones = BP.map(() => new THREE.Bone());
  BP.forEach(([x, y, z, p], i) => { bones[i].position.set(x, y, z); if (p >= 0) bones[p].add(bones[i]); });
  const [body, legL, shinL, legR, shinR, upper, head, armR, foreR, wristR, armL, foreL, wristL] = bones;
  root.add(body);
  const S = {}; // malzeme → [[kemik, geo, x, y, z, ...]] (kök uzayında)
  const sAdd = (b, ox, oy, oz) => (mk, g, x = 0, y = 0, z = 0, ...r) => (S[mk] || (S[mk] = [])).push([b, g, x + ox, y + oy, z + oz, ...r]);

  // Bacaklar: uyluk kalçadan, baldır dizden döner; 3+ dizlik, 4+ bacak zırhı
  {
    const lm = heavy ? 'steelDark' : 'dark';
    for (const [sx, bt, bs] of [[1, 1, 2], [-1, 3, 4]]) {
      const T = sAdd(bt, 0.12 * sx, 0.86, 0), Q = sAdd(bs, 0.12 * sx, 0.86, 0);
      T(lm, CYL(0.105, 0.085, 0.5, 8), 0, -0.25, 0);
      Q(lm, SPH(0.082), 0, -0.47, 0);
      Q(lm, CYL(0.082, 0.07, 0.34, 8), 0, -0.6, 0);
      Q('leather', CYL(0.086, 0.092, 0.27, 8), 0, -0.68, 0);
      Q('leather', BOX(0.15, 0.09, 0.27), 0, -0.815, 0.05);
      if (tier >= 3) Q(trim, SPH(0.07), 0, -0.47, 0.06, 0, 0, 0, 1, 1, 0.7);
    }
  }

  // Gövde
  {
    const P = { add: sAdd(5, 0, 0, 0) }, B0 = sAdd(0, 0, 0, 0);
    B0('td', CYL(0.27, 0.39, 0.46, 12), 0, 0.77, 0, 0, 0, 0, 1, 1, 0.85);                    // etek
    P.add(mailT ? 'mail' : tier === 2 ? 'cloth' : 'tm', CYL(0.235, 0.29, 0.66, 12), 0, 1.27, 0, 0, 0, 0, 1, 1, 0.8); // gövde
    if (tier >= 2) { P.add('tm', BOX(0.38, 0.52, 0.03), 0, 1.2, 0.235); P.add('tm', BOX(0.38, 0.52, 0.03), 0, 1.2, -0.235); } // armalı cüppe
    if (heavy) P.add('metal', CYL(0.25, 0.3, 0.4, 12), 0, 1.37, 0.012, 0, 0, 0, 1, 1, 0.82);  // göğüs plakası
    B0('leather', CYL(0.302, 0.302, 0.08, 12), 0, 0.98, 0, 0, 0, 0, 1, 1, 0.85);               // kemer
    B0(trim, BOX(0.08, 0.07, 0.03), 0, 0.98, 0.262);                                           // toka
    if (troopKey === 'civs' || troopKey === 'civb') { B0('leather', BOX(0.44, 0.55, 0.03), 0, 0.72, 0.305, -0.21, 0, 0); P.add('leather', BOX(0.3, 0.4, 0.03), 0, 1.2, 0.235, -0.07, 0, 0); } // 1.36.10: demirci önlüğü
    // 1.36.8: kemer kesesi, etek ucunda şerit; ağır zırhlıda göğüs plakası sırtı, kalça plakaları ve omuzluk perçinleri
    if (!civ) B0('leather', BOX(0.11, 0.12, 0.07), -0.3, 0.9, 0.1, 0, 0.35, 0);                 // yan kese
    if (tier >= 2 && !civ) B0(trim, CYL(0.394, 0.394, 0.035, 12), 0, 0.555, 0, 0, 0, 0, 1, 1, 0.86); // etek ucu şeridi
    if (heavy) {
      P.add(trim, BOX(0.045, 0.36, 0.035), 0, 1.37, 0.262);                                    // göğüs plakası orta sırtı
      for (const sx of [-1, 1]) {
        B0('steelDark', BOX(0.16, 0.22, 0.035), 0.15 * sx, 0.8, 0.3, -0.2, 0, 0.08 * sx);        // kalça plakası (tasset)
        P.add(trim, SPH(0.03), 0.33 * sx, 1.635, 0.07);                                         // omuzluk perçini
      }
    }
    P.add('skin', CYL(0.075, 0.085, 0.14, 8), 0, 1.63, 0);                                     // boyun
    for (const sx of [1, -1]) {
      if (tier >= 3) P.add(hm === 'leather' ? 'metal' : hm, SPH(0.14), 0.33 * sx, 1.55, 0, 0, 0, -0.3 * sx, 1.1, 0.75, 1.05); // omuzluk
      else P.add('td', SPH(0.11), 0.3 * sx, 1.53, 0, 0, 0, 0, 1, 0.8, 1);
    }
    if (tier >= 5 || (isPlayer && tier >= 3) || (troopKey.startsWith('civn') && npcDef(+troopKey.slice(4))?.pr === 'soylu')) { // 1.50.0: handaki soylular pelerinli
      P.add('td', BOX(0.54, 1.02, 0.035), 0, 1.07, -0.3, 0.12, 0, 0);                           // pelerin
      P.add('gold', SPH(0.045), 0.18, 1.57, -0.2); P.add('gold', SPH(0.045), -0.18, 1.57, -0.2);
    }
    if (branch === 'rng' || (isPlayer && LK.b)) {
      P.add('leather', CYL(0.075, 0.06, 0.62, 8), 0.14, 1.35, -0.26, -0.15, 0, -0.35);         // sadak
      P.add('feather', BOX(0.11, 0.1, 0.09), 0.25, 1.67, -0.31, -0.15, 0, -0.35);
    }
    // Baş ve yüz (boyun kemiğine bağlı)
    P.add = sAdd(6, 0, 0, 0);
    if (FC) { // 1.32: komutanın seçilen yüzü: kafa biçimi, burun, göz aralığı, kaş, çene
      const [hx, hy, hz] = FC.hs, fs = fem ? 0.86 : 1, [nw, nh, nd] = FC.nose.map(v => v * fs), ex = FC.ex, eb = FC.brow, bh = fem ? 0.011 : 0.017;
      P.add('skin', SPH(0.165), 0, 1.79, 0.01, 0, 0, 0, hx * (fem ? 0.97 : FC.jaw > 1 ? 1.03 : 1), hy, hz);
      P.add('skin', BOX(nw, nh, nd), 0, 1.775, 0.17);
      P.add('skin', SPH(0.03), 0.158 * hx, 1.79, 0.0); P.add('skin', SPH(0.03), -0.158 * hx, 1.79, 0.0); // kulaklar
      P.add('feather', BOX(0.042, 0.03, 0.012), ex, 1.82, 0.148); P.add('feather', BOX(0.042, 0.03, 0.012), -ex, 1.82, 0.148); // göz akı
      P.add('eye', BOX(0.022, 0.024, 0.02), ex, 1.82, 0.153); P.add('eye', BOX(0.022, 0.024, 0.02), -ex, 1.82, 0.153);
      P.add('hair', BOX(0.055, bh, 0.02), ex, 1.85 + FC.by, 0.155, 0, 0, -eb); P.add('hair', BOX(0.055, bh, 0.02), -ex, 1.85 + FC.by, 0.155, 0, 0, eb); // kaşlar
    } else {
      P.add('skin', SPH(0.165), 0, 1.79, 0.01, 0, 0, 0, 0.95, 1.1, 1);
      P.add('skin', BOX(0.045, 0.075, 0.06), 0, 1.775, 0.17);
      P.add('eye', BOX(0.036, 0.026, 0.02), 0.056, 1.82, 0.152); P.add('eye', BOX(0.036, 0.026, 0.02), -0.056, 1.82, 0.152);
      P.add('hair', BOX(0.05, 0.016, 0.02), 0.056, 1.848, 0.155, 0, 0, -0.12); P.add('hair', BOX(0.05, 0.016, 0.02), -0.056, 1.848, 0.155, 0, 0, 0.12); // kaşlar
    }
    if (beard) P.add('hair', SPH(0.12), 0, 1.7, 0.075, 0, 0, 0, 1.05, beard === 2 ? 1.0 : 0.62, 0.75);
    if (!fem && (!ap || ap.b)) P.add('hair', BOX(0.11, 0.026, 0.03), 0, 1.742, 0.158);       // bıyık
    if (ap) { // 1.32: saç başın üstüne oturan bir başlık gibi; yüzü örtmez
      P.add('hair', HEMI(0.178), 0, 1.8, -0.012, -0.32, 0, 0, 0.98, 1.12, 1.04);
      P.add('hair', SPH(0.15), 0, 1.75, -0.07, 0, 0, 0, 1.0, 0.95, 0.75);
    }
    if (fem) {
      P.add('lip', BOX(0.07, 0.018, 0.02), 0, 1.735, 0.16);                                     // dudak
      if (!ap || ap.b) {
        P.add('hair', CYL(0.055, 0.035, 0.5, 6), 0, 1.5, -0.19, 0.22, 0, 0);                    // arkada örgü
        P.add('hair', SPH(0.05), 0, 1.24, -0.25);
        for (const sx of [1, -1]) { P.add('hair', CYL(0.05, 0.035, 0.36, 6), 0.2 * sx, 1.5, 0.1, 0, 0, 0.08 * sx); P.add('hair', SPH(0.045), 0.21 * sx, 1.31, 0.1); } // yanlarda örgü
        if (ap) P.add('hair', BOX(0.3, 0.5, 0.08), 0, 1.58, -0.14, 0.1, 0, 0);                  // sırta dökülen saç
      } else {
        for (const sx of [1, -1]) P.add('hair', BOX(0.05, 0.17, 0.2), 0.158 * sx, 1.74, -0.03, 0, 0, 0.06 * sx); // kısa saç: çene hizasında kesik
        P.add('hair', BOX(0.3, 0.2, 0.08), 0, 1.72, -0.13);
      }
      if (!ap) P.add('hair', SPH(0.17), 0, 1.79, -0.05, 0, 0, 0, 1.04, 1.02, 1);                // saç
    }
    // Başlık / miğfer
    const nasal = m => P.add(m, BOX(0.035, 0.13, 0.025), 0, 1.79, 0.19);
    if (civ) { // vatandaş: açık baş, kimi hasır şapkalı; kadınlarda başörtüsü
      if (fem) { P.add('td', SPH(0.185), 0, 1.81, -0.03, 0, 0, 0, 1.02, 1.0, 1.02); P.add('td', BOX(0.3, 0.32, 0.06), 0, 1.6, -0.15, 0.15, 0, 0); }
      else P.add('hair', SPH(0.165), 0, 1.81, -0.035, 0, 0, 0, 1.02, 0.98, 0.98);
      if (hat) { P.add('thatch', CYL(0.32, 0.32, 0.025, 14), 0, 1.92, 0); P.add('thatch', CYL(0.12, 0.16, 0.14, 10), 0, 1.99, 0); }
    } else if (!isPlayer && branch === 'rng' && tier <= 2) {
      P.add('td', SPH(0.2), 0, 1.84, -0.06, 0, 0, 0, 1, 1.03, 1);                              // kukuleta
      P.add('td', CONE(0.07, 0.2, 6), 0, 1.9, -0.25, -1.1, 0, 0);
      P.add('td', CYL(0.21, 0.33, 0.16, 12), 0, 1.57, 0, 0, 0, 0, 1, 1, 0.85);                  // omuz pelerini
    } else if (!isPlayer && tier === 1) {
      P.add('leather', HEMI(0.18), 0, 1.84, 0, 0, 0, 0, 1.02, 0.85, 1.05);                      // keçe başlık
      P.add('leather', CYL(0.185, 0.185, 0.05, 12), 0, 1.845, 0);
      P.add('hair', SPH(0.16), 0, 1.79, -0.04, 0, 0, 0, 1, 1, 0.95);
    } else if (!isPlayer && tier === 2) {
      P.add(hm, HEMI(0.185), 0, 1.84, 0, 0, 0, 0, 1.04, 0.95, 1.06);                            // yuvarlak miğfer
      P.add(hm, CYL(0.195, 0.195, 0.04, 12), 0, 1.845, 0, 0, 0, 0, 1, 1, 1.03);
      nasal(hm);
      P.add('hair', SPH(0.16), 0, 1.79, -0.04, 0, 0, 0, 1, 1, 0.95);
    } else if (!isPlayer && tier === 3) {
      P.add(hm, HEMI(0.19), 0, 1.84, 0);                                                        // konik miğfer
      P.add(hm, CONE(0.14, 0.2, 10), 0, 2.0, 0);
      P.add(hm, CYL(0.2, 0.2, 0.04, 12), 0, 1.845, 0);
      nasal(hm);
      P.add('mail', HCYL(0.19, 0.24, 0.24), 0, 1.72, -0.01);                                   // zincir başlık (arka)
    } else if (!isPlayer) {
      P.add(hm, CYL(0.192, 0.2, 0.3, 12), 0, 1.83, 0);                                          // kapalı miğfer
      P.add(hm, HEMI(0.192), 0, 1.98, 0, 0, 0, 0, 1, 0.45, 1);
      P.add('eye', BOX(0.27, 0.026, 0.02), 0, 1.845, 0.196);
      P.add(trim, BOX(0.03, 0.22, 0.02), 0, 1.8, 0.2);
      if (tier >= 5) P.add('tm', BOX(0.04, 0.16, 0.32), 0, 2.1, -0.02);                         // tüy
    } else if (portraitBare || tier === 1) { // başı açık
    } else if (tier === 2) { // gambeson: deri başlık
      P.add('leather', HEMI(0.198), 0, 1.825, -0.005, -0.12, 0, 0, 1.0, 1.0, 1.05);
      P.add('leather', CYL(0.202, 0.202, 0.045, 12), 0, 1.84, -0.005, -0.12, 0, 0, 1, 1, 1.05);
    } else if (tier === 3) { // zincir zırh: demir konik miğfer
      P.add('metal', HEMI(0.19), 0, 1.84, 0);
      P.add('metal', CONE(0.145, 0.22, 10), 0, 2.01, 0);
      P.add('metal', CYL(0.2, 0.2, 0.045, 12), 0, 1.845, 0);
      nasal('metal');
      P.add('mail', HCYL(0.19, 0.24, 0.24), 0, 1.72, -0.01);
    } else {
      // Pul zırhlı komutan: yaldızlı konik miğfer, burunluk, tüy ve pelerin
      P.add('gold', HEMI(0.19), 0, 1.84, 0);
      P.add('gold', CONE(0.15, 0.24, 10), 0, 2.02, 0);
      P.add('gold', CYL(0.2, 0.2, 0.045, 12), 0, 1.845, 0);
      nasal('gold');
      P.add('mail', HCYL(0.19, 0.24, 0.24), 0, 1.72, -0.01);
      P.add('tm', CONE(0.05, 0.36, 6), 0, 2.18, -0.1, -0.5, 0, 0);
    }
  }

  // Kol: omuz, pazı, ön kol (3+ kolluk), eldiven
  const armPart = (bU, bF, bW, sx) => {
    const U = sAdd(bU, 0.36 * sx, 1.52, 0), Fo = sAdd(bF, 0.36 * sx, 1.52, 0), W = sAdd(bW, 0.36 * sx, 1.52, 0);
    U(mailT ? 'mail' : 'td', CYL(0.078, 0.068, 0.36, 8), 0, -0.16, 0);
    Fo(mailT ? 'mail' : 'td', SPH(0.07), 0, -0.32, 0);
    Fo(tier >= 3 ? 'metal' : tier === 2 ? 'cloth' : 'td', CYL(0.068, 0.056, 0.3, 8), 0, -0.48, 0);
    W(tier >= 2 ? 'leather' : 'skin', SPH(0.066), 0, -0.64, 0, 0, 0, 0, 1, 1.1, 1);
  };

  // Sağ Kol & Kılıç / Mızrak
  armR.rotation.order = 'YXZ';
  armPart(7, 8, 9, -1);
  const swordGroup = new THREE.Group();
  {
    const P = partList();
    if (isSpear) {
      P.add('wood', CYL(0.026, 0.026, 2.7, 6), 0, -1.2, 0);
      P.add('metal', CYL(0.032, 0.03, 0.12, 6), 0, -2.55, 0);
      P.add('metal', CONE(0.065, 0.36, 4), 0, -2.79, 0, Math.PI, 0, 0, 1, 1, 0.35);
    } else {
      const bl = two ? 1.32 : 0.86 + wt * 0.03; // 1.10: çift elli kılıç uzun namlu, uzun kabza
      P.add('leather', CYL(0.026, 0.026, two ? 0.32 : 0.2, 6), 0, two ? -0.62 : -0.66, 0);
      P.add(wtrim, SPH(0.042), 0, two ? -0.45 : -0.55, 0);
      P.add(wtrim, BOX(two ? 0.4 : 0.28, 0.04, 0.06), 0, -0.78, 0);
      P.add('metal', BOX(0.066, bl, 0.018), 0, -0.8 - bl / 2, 0);
      P.add('metal', CONE(0.033, 0.13, 4), 0, -0.8 - bl - 0.065, 0, Math.PI, 0, 0, 1, 1, 0.3);
    }
    delete P.add;
    addParts(swordGroup, 'wpn' + (isSpear ? 's' : two ? '2' : 'w') + wt, P, R);
  }
  // 1.36.11: arena talim silahı — silahla aynı boyda ve duruşta tahta kılıç / sopa; yalnız arenada görünür (gerçek silah arenada gizlenir)
  const trainG = new THREE.Group(); trainG.visible = false;
  if (isSpear) trainG.add(mesh(CYL(0.032, 0.032, 2.7, 6), mat.plank, 0, -1.2, 0));
  else {
    const tbl = two ? 1.32 : 0.86 + wt * 0.03;
    trainG.add(mesh(CYL(0.026, 0.026, two ? 0.32 : 0.2, 6), mat.leather, 0, two ? -0.62 : -0.66, 0), mesh(BOX(two ? 0.34 : 0.22, 0.04, 0.06), mat.wood, 0, -0.78, 0), mesh(BOX(0.085, tbl, 0.034), mat.plank, 0, -0.8 - tbl / 2, 0));
  }
  swordGroup.add(trainG);
  swordGroup.position.y = 0.64; wristR.add(swordGroup);
  let hammer = null;
  if (troopKey === 'civs') { // 1.36.10: demirci çekici (sap + baş)
    hammer = new THREE.Group();
    hammer.add(mesh(CYL(0.024, 0.03, 0.46, 6), mat.wood, 0, -0.66, 0), mesh(BOX(0.1, 0.1, 0.24), mat.steelDark, 0, -0.9, 0.03), mesh(BOX(0.115, 0.115, 0.04), mat.metal, 0, -0.9, 0.16));
    hammer.position.y = 0.64; wristR.add(hammer);
  }

  // Sol Kol & Kalkan + Yay/Arbalet
  armL.rotation.order = 'YXZ';
  armPart(10, 11, 12, 1);
  const sh = new THREE.Group(); sh.position.set(0.05, -0.1, 0.17);
  {
    const P = partList(), fk = isPlayer || (team === 0 && !kc) ? 0 : kc || -1; // 1.76.0: senin, yoldaşlarının ve askerlerinin (gezintide nöbetçinin krallığının) sancağı
    let fr = 0;
    if (stt >= 4) {
      // 4+: armalı üçgen (heater) kalkan
      P.add('tm', HEATER(), 0, -0.02, 0, 0, 0, 0, 1.08, 1.08, 1);
      if (fk < 0) {
        P.add('td', BOX(0.13, 0.62, 0.012), 0, 0.0, 0.032);
        P.add('td', BOX(0.58, 0.11, 0.012), 0, 0.17, 0.033);
        P.add('gold', SPH(0.06), 0, 0.03, 0.04, 0, 0, 0, 1, 1, 0.6);
      }
    } else {
      const r = 0.38 + stt * 0.025; fr = r;
      P.add('tm', CYL(r, r, 0.05, 16), 0, 0, 0, Math.PI / 2);
      P.add('wood', CYL(r + 0.02, r + 0.02, 0.03, 16), 0, 0, -0.02, Math.PI / 2); // 1.36.9: arkası ahşap
      if (stt >= 3) P.add('metal', geo(`rim${r}`, () => new THREE.CylinderGeometry(r + 0.035, r + 0.035, 0.075, 16, 1, true)), 0, 0, -0.005, Math.PI / 2); // demir kenar şeridi
      if (stt >= 2 && fk < 0) { P.add('td', BOX(r * 1.8, 0.08, 0.012), 0, 0, 0.031); P.add('td', BOX(0.08, r * 1.8, 0.012), 0, 0, 0.032); }
      if (fk < 0) P.add('metal', SPH(0.08), 0, 0, 0.04, 0, 0, 0, 1, 1, 0.6);
    }
    delete P.add;
    addParts(sh, 'sh' + Math.min(stt, 4) + (stt >= 4 ? '' : stt) + (fk < 0 ? '' : 'f'), P, R);
    if (fk >= 0) { const ff = new THREE.Mesh(flagFace(fr), flagMat(fk)); ff.position.set(0, fr ? 0 : -0.02, fr ? 0.032 : 0.033); sh.add(ff); }
  }
  const trainSh = new THREE.Group(); trainSh.visible = false; // 1.36.11: tahta talim kalkanı
  { const d = mesh(CYL(0.4, 0.4, 0.06, 14), mat.plank); d.rotation.x = Math.PI / 2; const bs = mesh(SPH(0.075), mat.wood, 0, 0, 0.05); bs.scale.z = 0.6; const bar = mesh(BOX(0.7, 0.07, 0.02), mat.wood, 0, 0, 0.035); trainSh.add(d, bs, bar); }
  sh.add(trainSh);
  foreL.add(sh);

  const xbM = isXbK(troopKey) || (isPlayer && !!eqv(ownerSlot, 'b', 'hxb')); // 1.45: ağır arbalet kuşanan komutanın elinde de arbalet görünür
  const bowGroup = new THREE.Group(); bowGroup.position.set(0, -0.32, 0); // 1.17: yay elin içinde; yönü her karede ayarlanır
  {
    const P = partList();
    if (xbM) { // 1.36.8: ağır arbalet — dipçikli kundak, çelik yay kolu, kurma üzengisi, takılı ok ve tetik
      P.add('wood', BOX(0.09, 0.1, 0.96), 0, 0, 0.08);                                         // kundak
      P.add('wood', BOX(0.07, 0.15, 0.28), 0, -0.04, -0.44, 0.18, 0, 0);                       // omuz dipçiği
      P.add('steelDark', BOX(0.98, 0.055, 0.065), 0, 0.025, 0.46);                             // çelik yay kolu
      P.add('metal', BOX(0.18, 0.03, 0.16), 0, 0.025, 0.62);                                   // kurma üzengisi
      P.add('feather', BOX(0.94, 0.014, 0.014), 0, 0.035, 0.26);                               // gerili kiriş
      P.add('metal', BOX(0.03, 0.03, 0.44), 0, 0.065, 0.34);                                   // takılı ok
      P.add('gold', CYL(0.035, 0.035, 0.09, 6), 0, -0.02, 0.14, 0, 0, Math.PI / 2);            // tetik mandalı
    } else {
      P.add('wood', CYL(0.026, 0.02, 0.68, 6), 0, 0.31, -0.04, -0.28, 0, 0);
      P.add('wood', CYL(0.02, 0.026, 0.68, 6), 0, -0.31, -0.04, 0.28, 0, 0);
      P.add('leather', CYL(0.034, 0.034, 0.14, 6), 0, 0, 0.03);
    }
    delete P.add;
    addParts(bowGroup, 'bow' + (xbM ? 'x' : 'b'), P, R);
    if (!xbM) {
      // 1.17: kiriş iki parça — gerilince V olur; yayın üstünde takılı ok
      if (!SGEO.bstr) { SGEO.bstr = new THREE.BoxGeometry(0.01, 1, 0.01).translate(0, 0.5, 0); SGEO.narr = bakeGeo([[CYL(0.016, 0.016, 0.82, 5), 0, 0, 0.41, Math.PI / 2], [CONE(0.03, 0.09, 4), 0, 0, 0.86, Math.PI / 2], [BOX(0.1, 0.012, 0.13), 0, 0, 0.1]]); }
      const strU = new THREE.Mesh(SGEO.bstr, R('feather')), strL = new THREE.Mesh(SGEO.bstr, R('feather')), nArr = new THREE.Mesh(SGEO.narr, mat.arrow);
      bowGroup.add(strU, strL, nArr); bowGroup.userData = { strU, strL, nArr };
    }
  }
  foreL.add(bowGroup);

  root.updateMatrixWorld(true);
  const skel = new THREE.Skeleton(bones);
  for (const mk in S) {
    const gk = 'sk' + VK + '|' + mk;
    const m = new THREE.SkinnedMesh(SGEO[gk] || (SGEO[gk] = skinGeo(S[mk])), R(mk));
    m.castShadow = true; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2.6);
    root.add(m); m.bind(skel);
  }

  const bTip = isSpear ? -2.9 : -0.8 - (two ? 1.32 : 0.86 + wt * 0.03) - 0.1, bMid = isSpear ? -2.2 : -0.95;
  root.userData = { body, upper, head, legL, legR, shinL, shinR, armR, armL, foreR, foreL, wristR, wristL, swordGroup, sh, trainG, trainSh, bowGroup, hasSh, civ, smith: troopKey === 'civs', hammer, spear: isSpear, two, skel, bTip, bMid, walk: 0, spd: 0, lx: null, lz: 0 };
  return root;
}

function makeHorse(ci, team, ownerSlot = 0, tier = 1) {
  if (AT.ok) return makeHorse2(ci, team === 0 ? (ownerSlot === 1 ? mat.ally2 : mat.team[0]) : mat.team[1], tier); // 1.79.0
  // 1.9: yuvarlak gövde, kas hatları, kulaklar, toynaklar; parçalar malzemeye göre birleşir (yeni model yüklenmezse)
  const root = new THREE.Group(), hm = mat.horse[ci % mat.horse.length];
  const clothMat = team === 0 ? (ownerSlot === 1 ? mat.ally2 : mat.team[0]) : mat.team[1];
  const R = k => k === 'hide' ? hm : k === 'cloth' ? clothMat : mat[k];
  const P = partList();
  P.add('hide', CYL(0.38, 0.36, 1.3, 12), 0, 1.4, -0.02, Math.PI / 2, 0, 0, 0.92, 1, 1.05);
  P.add('hide', SPH(0.4), 0, 1.42, 0.62, 0, 0, 0, 0.9, 1, 0.9);                       // göğüs
  P.add('hide', SPH(0.41), 0, 1.44, -0.66, 0, 0, 0, 0.92, 0.98, 0.9);                 // sağrı
  P.add('hide', CYL(0.17, 0.27, 0.95, 10), 0, 1.92, 0.88, 0.6, 0, 0, 0.85, 1, 1);      // boyun
  P.add('hide', BOX(0.26, 0.3, 0.42), 0, 2.28, 1.2, 0.35, 0, 0);                      // baş
  P.add('hide', CYL(0.11, 0.14, 0.34, 8), 0, 2.19, 1.47, 1.95, 0, 0, 0.9, 1, 1);       // burun
  P.add('mane', CONE(0.045, 0.15, 4), 0.08, 2.47, 1.08, -0.2); P.add('mane', CONE(0.045, 0.15, 4), -0.08, 2.47, 1.08, -0.2); // kulaklar
  P.add('mane', BOX(0.07, 0.95, 0.15), 0, 2.03, 0.72, 0.6, 0, 0);                     // yele
  P.add('mane', CYL(0.05, 0.12, 0.85, 6), 0, 1.25, -1.08, 0.35, 0, 0);                // kuyruk
  P.add('eye', BOX(0.27, 0.04, 0.04), 0, 2.33, 1.26, 0.35, 0, 0);                     // gözler
  P.add('leather', BOX(0.06, 0.3, 0.05), 0, 2.2, 1.35, 0.35, 0, 0);                   // yular
  P.add('leather', BOX(0.56, 0.1, 0.62), 0, 1.79, -0.08);                             // eyer
  P.add('leather', BOX(0.32, 0.16, 0.08), 0, 1.88, 0.24); P.add('leather', BOX(0.4, 0.2, 0.08), 0, 1.89, -0.38); // eyer kaşı ve arkalığı
  P.add('cloth', BOX(0.84, 0.52, 0.9), 0, 1.47, -0.08);                               // eyer örtüsü
  if (tier >= 3) P.add(tier >= 5 ? 'gold' : 'metal', SPH(0.44), 0, 1.4, 0.7, 0, 0, 0, 0.98, 0.85, 0.72); // göğüs zırhı (peytral)
  if (tier >= 3) P.add(tier >= 5 ? 'gold' : 'metal', BOX(0.2, 0.05, 0.36), 0, 2.43, 1.24, 0.35, 0, 0);              // alın zırhı
  delete P.add;
  addParts(root, 'horse' + Math.min(tier, 5), P, R);
  const legs = [];
  // 1.13: bacak dizden bükülür (üst bacak + diz altı)
  const LP = partList(), LQ = partList();
  LP.add('hide', CYL(0.11, 0.075, 0.58, 8), 0, -0.28, 0);
  LQ.add('hide', SPH(0.07), 0, 0, 0);
  LQ.add('hide', CYL(0.058, 0.06, 0.42, 6), 0, -0.2, 0);
  LQ.add('hoof', CYL(0.075, 0.09, 0.11, 8), 0, -0.47, 0.01);
  delete LP.add; delete LQ.add;
  const knees = [];
  for (const [x, z] of [[0.24, 0.66], [-0.24, 0.66], [0.24, -0.7], [-0.24, -0.7]]) {
    const l = new THREE.Group(); l.position.set(x, 1.06, z);
    addParts(l, 'hleg', LP, R);
    const k = new THREE.Group(); k.position.y = -0.53; addParts(k, 'hknee', LQ, R); l.add(k);
    root.add(l); legs.push(l); knees.push(k);
  }
  root.userData = { legs, knees, ph: 0 };
  return root;
}

function makeArrowMesh() {
  const g = new THREE.Group();
  const shaft = mesh(CYL(0.02, 0.02, 0.95, 5), mat.arrow, 0, 0, 0); shaft.rotation.x = Math.PI / 2;
  const tip = mesh(CONE(0.045, 0.16, 5), mat.metal, 0, 0, 0.52); tip.rotation.x = Math.PI / 2;
  const fletch = mesh(BOX(0.12, 0.02, 0.18), mat.feather, 0, 0, -0.4);
  g.add(shaft, tip, fletch);
  return g;
}

function nameSprite(text) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const g = c.getContext('2d'), F = '700 28px Inter, sans-serif'; g.font = F;
  const w = Math.max(256, Math.ceil(g.measureText(text).width) + 20); c.width = w; g.font = F; // 1.50.0: uzun adlar kesilmez
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,.75)'; g.strokeText(text, w / 2, 32); g.fillStyle = '#f3ead7'; g.fillText(text, w / 2, 32);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  s.scale.set(1.7 * w / 256, 0.42, 1); s.position.y = 2.65; s.renderOrder = 10; return s;
}

