// ---------- 3D RENDERING & MİNİ HARİTA ----------
const views = new Map();
const labelEls = new Map();
// 1.11: eklemli poz — saldırı tüm vücutla yapılır (bel dönüşü, öne adım, dirsek ve bilek),
// darbe gelen yöne sendeleme, kalkanın geri tepmesi, darbe yönüne göre farklı ölümler.
// Kare: [omuzX, omuzY, dirsek, bilek, belY, belX, adım]
const SWK = {
  1: [[-2.7, 0.2, -1.45, 0.25, -0.35, -0.12, -0.04], [-0.6, -0.05, -0.12, -0.3, 0.3, 0.32, 0.3]],   // tepeden
  2: [[-1.45, -1.3, -1.0, 0.3, -0.7, 0, -0.04], [-1.3, 1.05, -0.2, 0, 0.6, 0.16, 0.28]],             // sağdan yatay
  3: [[-1.7, 1.1, -1.5, -0.3, 0.6, 0, -0.04], [-1.35, -1.05, -0.2, 0, -0.55, 0.14, 0.28]],           // soldan ters
  4: [[0.25, -0.12, -1.85, 0, -0.45, -0.05, -0.08], [-1.5, 0.06, -0.06, 0, 0.3, 0.25, 0.42]],        // saplama
  l: [[-0.95, 0.1, -0.55, 0, -0.25, 0, 0], [-1.45, 0.05, -0.12, 0, 0.25, 0.12, 0]],                  // atlı kargı
  7: [[-2.55, 0.6, -1.75, -0.1, 0.85, -0.12, 0], [-0.75, 0.3, -0.35, -0.3, 1.0, 0.36, 0]],              // atlı: sol yandan yukarıdan aşağı
  8: [[-2.6, -0.4, -1.3, 0.2, -0.55, -0.12, 0], [-0.55, -0.3, -0.25, -0.3, -0.65, 0.36, 0]]          // atlı: sağ yandan yukarıdan aşağı
};
const SWZ = { 7: [1.0, 0.55], 8: [-0.65, -0.75] }; // 1.22: atlı yan vuruşta kol yana açılır (+ sola, - sağa)

const GUARD = [-0.45, -0.2, -1.05, -0.5, 0, 0.06, 0], GUARD_S = [-0.2, -0.1, -1.35, 0, 0, 0.06, 0], GUARD_L = [-1.25, 0.1, -0.3, 0, 0, 0.05, 0];
const lerpA = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const easeOut = t => 1 - (1 - clamp(t, 0, 1)) ** 3, easeIn = t => clamp(t, 0, 1) ** 2;
const unitById = id => mode !== 'client' ? units.find(u => u.id === id) : cUnits.get(id);
// Vuruş olayı: hedefin görüntüsüne saldırganın yönünü yaz (sunucu ve istemcide aynı çalışır)
function hitReact(tid, aid, x, z, heavy) {
  const t = unitById(tid), v = views.get('u' + tid)?.userData; if (!t || !v) return;
  const a = aid ? unitById(aid) : null;
  const wa = a ? Math.atan2(a.x - t.x, a.z - t.z) : Math.atan2(x - t.x, z - t.z);
  const yaw = views.get('u' + tid).rotation.y;
  v.hitA = angDiff(wa, yaw); v.hitT = 0; v.hitK = heavy ? 1.7 : 1;
}
// 1.17: iki kemikli kol IK'sı — omuz S'den el hedefi T'ye (üst gövde uzayında); dirsek 'pole' yönüne bükülür
const _ik = [0, 1, 2, 3, 4, 5, 6, 7].map(() => new THREE.Vector3()), _iq = new THREE.Quaternion(), _iq2 = new THREE.Quaternion(), _DN = new THREE.Vector3(0, -1, 0), _im = new THREE.Matrix4();
function ikArm(arm, fore, S, T, pole, L1 = 0.32, L2 = 0.32) {
  const d = _ik[0].subVectors(T, S); const D = clamp(d.length(), 0.08, L1 + L2 - 0.002); d.normalize();
  const a = (L1 * L1 - L2 * L2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  const n = _ik[1].copy(pole).addScaledVector(d, -pole.dot(d)).normalize();
  const E = _ik[2].copy(d).multiplyScalar(a).addScaledVector(n, h);
  arm.quaternion.setFromUnitVectors(_DN, _ik[3].copy(E).normalize());
  const Fw = _ik[4].copy(d).multiplyScalar(D).sub(E).normalize().applyQuaternion(_iq.copy(arm.quaternion).invert());
  fore.quaternion.setFromUnitVectors(_DN, Fw);
}
const BOW_SL = new THREE.Vector3(0.36, 0.54, 0), BOW_SR = new THREE.Vector3(-0.36, 0.54, 0);
const POLE_L = new THREE.Vector3(0.2, -1, -0.3), _w = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(() => new THREE.Vector3()), _wq = [0, 1, 2, 3, 4, 5].map(() => new THREE.Quaternion()), _ZP = new THREE.Vector3(0, 0, 1);
// omuzların üst gövdedeki yeri (yeni ve eski insan modelinde farklı)
function shoulders(v) { const y = v.shY ?? 0.54, z = v.shZ || 0; BOW_SL.set(v.shX || 0.36, y, z); BOW_SR.set(-BOW_SL.x, y, z); return y; }
// hedefe uzanan el: P'den d yönünde en çok 'max' ilerler ama omuzdan kol boyunu aşmaz
function reachAlong(P, d, S, R, max) { const x = P.x - S.x, y = P.y - S.y, z = P.z - S.z, b = x * d.x + y * d.y + z * d.z, q = b * b - (x * x + y * y + z * z - R * R); return q > 0 ? Math.min(max, -b + Math.sqrt(q)) : max * 0.8; }
// 1.80.0: yay ve arbalet. Okçu yayı önünde, ok kirişte bekler; gererken yan döner, sol kol yayı iter, sağ el kirişi çenenin köşesine çeker.
// Bırakınca sağ el geri açılır, omuzdaki sadaktan yeni ok alır ve kirişe takar (v.nk 0 → 1). rdy: 0 yay aşağıda, 1 nişanda.
function bowArms(v, u, dt, rdy, bYb, p, xb) {
  const y0 = shoulders(v), drw = clamp(u.drw || 0, 0, 1), ds = v.ds || 0, cp = Math.cos(p * 0.55);
  if ((v.pdrw || 0) > 0.3 && drw < 0.05) { v.rel = 0; v.nk = 0; }
  v.pdrw = drw;
  let vib = 0;
  if (v.rel !== undefined) { v.rel += dt; vib = Math.sin(v.rel * 70) * Math.exp(-v.rel * 14); if (v.rel > 0.6) v.rel = undefined; }
  if (v.nk === undefined) v.nk = 1;
  if (v.nk < 1) v.nk = Math.min(1, v.nk + dt / (drw > 0.02 ? 0.35 : xb ? 1.7 : 1.25));
  const nk = v.nk, dL = _w[0].set(Math.sin(-bYb) * cp, Math.sin(p * 0.55) + 0.02, Math.cos(-bYb) * cp).normalize(), rt = _w[1].set(-dL.z, 0, dL.x).normalize();
  const G = _w[2], Z = _w[3], Y = _w[4], A = _w[5], Rt = _w[6], pole = _w[7], L = (v.L1 || 0.32) + (v.L2 || 0.32), t1 = _w[8], t2 = _w[9];
  let nz = -0.14, d = 0.7;
  if (xb) { // dipçik sağ omuzda, sol el kundağın altında; kurarken arbalet aşağı döner, sağ el kirişi çeker
    const kur = nk < 1 ? smooth(nk / 0.18) * (1 - smooth((nk - 0.8) / 0.2)) : 0;
    A.set(-0.10, y0 + 0.10, 0.07); G.copy(A).addScaledVector(dL, reachAlong(A, dL, BOW_SL, L * 0.97, 0.47));
    G.lerp(t1.set(0.17, y0 - 0.36, 0.30), 1 - rdy).lerp(t1.set(0.10, y0 - 0.44, 0.30), kur);
    Z.copy(dL).lerp(t1.set(0.55, -0.35, 0.75).normalize(), 1 - rdy).lerp(t1.set(0.05, -0.95, 0.30).normalize(), kur).normalize();
    Y.set(0, 1, 0).lerp(t1.set(0, 1, 0.3), 1 - rdy).lerp(t1.set(0, 0.3, 1), kur);
    Rt.copy(G).addScaledVector(Z, -0.22);
    if (kur > 0) { const c = smooth((nk - 0.22) / 0.4); Rt.lerp(t1.copy(G).addScaledVector(Z, lerp(0.20, -0.16, c)).add(t2.set(-0.03, 0, 0.05)), kur); }
    pole.set(-0.7, -0.6, -0.3);
  } else {
    A.set(0, y0 + 0.185, 0.02).addScaledVector(dL, 0.05).addScaledVector(rt, 0.085); // çenenin sağ köşesi
    d = reachAlong(A, dL, BOW_SL, L * 0.975, 0.76);
    G.copy(A).addScaledVector(dL, lerp(0.44, d, smooth(ds * 1.5))); G.y -= 0.10 * (1 - smooth(ds * 1.5));
    G.lerp(t1.set(0.22, y0 - 0.40, 0.30), 1 - rdy);
    Z.copy(dL).lerp(t1.set(0.42, -0.42, 0.80).normalize(), 1 - rdy).normalize(); Y.set(0, 1, 0).lerp(t1.set(-0.55, 0.75, 0.35), 1 - rdy);
    nz = lerp(-0.14, -d, drw) + vib * 0.03;
  }
  Y.addScaledVector(Z, -Y.dot(Z)).normalize();
  ikArm(v.armL, v.foreL, BOW_SL, G, POLE_L, v.L1, v.L2); v.wristL.rotation.set(0, 0, 0);
  // yayın yönü: Z = atış yönü, Y = yukarı (üst gövde uzayında) → ön kol uzayına çevir
  const bq = _wq[0].setFromRotationMatrix(_im.makeBasis(t1.crossVectors(Y, Z), Y, Z));
  v.bowGroup.quaternion.copy(_wq[1].copy(v.armL.quaternion).multiply(v.foreL.quaternion).invert()).multiply(bq);
  const B = v.bowGroup.userData;
  if (B.strU) {
    for (const [m, ty] of [[B.strU, 0.64], [B.strL, -0.64]]) {
      const dz = -0.134 - nz, h = Math.hypot(ty, dz);
      m.position.set(0, 0, nz); m.scale.set(1, h, 1); m.quaternion.setFromUnitVectors(t1.set(0, 1, 0), t2.set(0, ty / h, dz / h));
    }
    const a = smooth((nk - 0.14) / 0.30), b = smooth((nk - 0.55) / 0.37), rs = t1.copy(G).addScaledVector(Z, nz);
    if (nk < 1) {
      Rt.copy(A).addScaledVector(dL, -0.12 * easeOut(nk / 0.12)).addScaledVector(rt, 0.05); // bırakınca el geri açılır
      Rt.lerp(t2.set(-0.19, y0 + 0.21, -0.17), a); Rt.add(t2.set(-0.15, 0.05, 0.12).multiplyScalar(Math.sin(a * Math.PI)));
      Rt.lerp(rs, b); Rt.add(t2.set(-0.24, 0.02, 0.14).multiplyScalar(Math.sin(b * Math.PI)));
    } else Rt.copy(rs);
    const N = B.nArr; N.visible = nk > 0.46 && (u.player < 0 || u.ammo !== 0);
    // elde taşınan ok: sadaktaki eğimden yayın yönüne döner
    _wq[2].copy(bq).invert(); N.position.copy(Rt).sub(G).applyQuaternion(_wq[2]);
    if (b < 1 && nk < 1) N.quaternion.copy(_wq[2]).multiply(_wq[3].setFromUnitVectors(_ZP, t2.set(0.34, -0.94, 0.05).lerp(Z, b).normalize())); else N.quaternion.identity();
    pole.set(-0.8, -0.45, -0.5).lerp(t2.copy(dL).multiplyScalar(-1).add(_w[10].set(0, 0.12, 0)), smooth(ds * 1.6) * rdy);
    if (nk < 1) pole.lerp(t2.set(-0.7, 0.7, 0.1), Math.sin(clamp(nk / 0.9, 0, 1) * Math.PI));
  }
  ikArm(v.armR, v.foreR, BOW_SR, Rt, pole, v.L1, v.L2); v.wristR.rotation.set(0, 0, 0);
}
// 1.90.0: yaya mızrak baştan yapıldı. Kare: [el x, omuza göre el y, el z, mızrağın yönü x y z, bel dönüşü, bel eğimi, adım, sol elin sağ ele uzaklığı, hamle (diz)].
// Saldırı kareleri: 0 yüklenme (ağırlık arka ayakta), 1 saplama (öne hamle), 2 geri çekiş. SPK: kalkanlı tek el, SPK2: iki el (sap sol avuçta kayar).
const SPK = {
  g: [-0.27, -0.33, 0.04, 0.07, 0.17, 1, -0.45, 0.10, 0, 0.5, 0.22],                                                          // hazır: yan duruş, uç göğüs hizasında
  r: [-0.27, -0.30, 0.10, 0.06, 0.62, 1, -0.20, 0.10, 0, 0.5, 0],                                                             // koşarken uç yukarıda
  1: [[-0.40, 0.16, -0.18, 0.12, -0.02, 1, -0.85, -0.12, -0.12, 0.5, -0.35], [-0.21, 0.12, 0.53, 0.07, -0.13, 1, 0.62, 0.30, 0.38, 0.5, 0.72], [-0.31, 0.08, -0.02, 0.10, 0.03, 1, -0.55, 0.02, 0.06, 0.5, 0.35]],   // omuz üstünden
  2: [[-0.30, -0.31, -0.24, 0.10, 0.07, 1, -0.90, 0.02, -0.12, 0.5, -0.35], [-0.12, -0.13, 0.55, 0.03, 0.02, 1, 0.60, 0.26, 0.40, 0.5, 0.75], [-0.29, -0.32, -0.08, 0.08, 0.10, 1, -0.60, 0.08, 0.06, 0.5, 0.35]], // kalçadan
  w: [-0.27, 0.19, 0.02, 0.07, -0.08, 1, -0.28, 0.20, 0, 0.5, 0],                                                             // kalkan duvarı: kalkanın üstünden
  b: [-0.22, -0.16, 0.30, 0.80, 0.45, 0.30, -0.1, 0.05, 0, 0.5, 0.2],                                                         // kalkansız blok: sapla karşılar
  n: [-0.25, -0.60, 0.20, 0, 1, 0.03, 0, 0.02, 0, 0.5, 0]                                                                     // nöbet: mızrak dik
};
const SPK2 = { ...SPK,
  g: [-0.24, -0.38, -0.02, 0.22, 0.20, 1, -0.60, 0.12, 0, 0.62, 0.30],
  r: [-0.20, -0.34, 0.08, 0.34, 0.62, 1, -0.25, 0.10, 0, 0.42, 0],
  1: [[-0.32, 0.12, -0.22, 0.24, 0.0, 1, -0.95, -0.10, -0.12, 0.66, -0.35], [-0.06, 0.04, 0.46, 0.06, -0.13, 1, 0.42, 0.30, 0.40, 0.13, 0.75], [-0.28, 0.02, -0.06, 0.20, 0.05, 1, -0.65, 0.04, 0.06, 0.58, 0.40]],
  2: [[-0.30, -0.34, -0.24, 0.24, 0.08, 1, -0.98, 0.04, -0.12, 0.68, -0.35], [-0.05, -0.16, 0.46, 0.06, 0.03, 1, 0.40, 0.26, 0.42, 0.13, 0.8], [-0.27, -0.36, -0.10, 0.22, 0.12, 1, -0.70, 0.10, 0.06, 0.60, 0.40]]
};
// at üstünde kargı: sap koltuk altında, uç atın boynunun solundan hedefe
const SPKM = { ...SPK,
  g: [-0.31, -0.27, 0.05, 0.13, 0.03, 1, -0.28, 0.06, 0, 0.5, 0],
  1: [[-0.40, 0.18, -0.18, 0.13, -0.10, 1, -0.70, -0.10, 0, 0.5, 0], [-0.22, 0.05, 0.52, 0.06, -0.30, 1, 0.45, 0.30, 0, 0.5, 0], [-0.33, 0.02, 0, 0.12, -0.05, 1, -0.45, 0.04, 0, 0.5, 0]],
  2: [[-0.33, -0.23, -0.24, 0.13, 0, 1, -0.75, 0, 0, 0.5, 0], [-0.18, -0.08, 0.55, 0.06, -0.14, 1, 0.45, 0.28, 0, 0.5, 0], [-0.32, -0.24, -0.04, 0.13, 0, 1, -0.45, 0.06, 0, 0.5, 0]]
};
function spearPose(v, u, dt, K, md, S = SPK) {
  const T = S[md], n = T.length, q = v.spP && v.spP.length === n ? v.spP : (v.spP = [...T]);
  if (!K) { const k = Math.min(1, dt * 11); for (let i = 0; i < n; i++) q[i] += (T[i] - q[i]) * k; return q; }
  const t = u.atkT || 0, S2 = ATK_STRIKE + 0.06;
  if (S === IKI) { const F = S[u.atk] || S[1]; return t < ATK_WIND ? lerpA(q, F[0], smooth(t / ATK_WIND)) : t < S2 ? pozAra(F, easeOut((t - ATK_WIND) / (S2 - ATK_WIND))) : lerpA(F[1], q, smooth((t - S2) / (ATK_END - S2))); }
  const F = S[u.atk <= 2 ? 1 : 2], w = ATK_WIND - 0.09, a = ATK_WIND - 0.02, r1 = ATK_STRIKE + 0.05, r2 = r1 + 0.17;
  if (t < w) return lerpA(q, F[0], smooth(t / w));
  if (t < a) return lerpA(F[0], F[1], -0.06 * Math.sin((t - w) / (a - w) * Math.PI / 2)); // fırlamadan önce bir an daha gerilir
  if (t < ATK_STRIKE) { const k = (t - a) / (ATK_STRIKE - a); return lerpA(F[0], F[1], -0.06 + 1.06 * (1 - (1 - k) ** 2.2)); }
  if (t < r1) return F[1];
  return t < r2 ? lerpA(F[1], F[2], smooth((t - r1) / (r2 - r1))) : lerpA(F[2], q, smooth((t - r2) / (ATK_END - r2)));
}
// iki kare arası; üçüncü kare varsa savuruş onun üstünden geçer (yatay vuruşlar gövdenin önünden dolanır)
const pozAra = (F, k) => !F[2] ? lerpA(F[0], F[1], k) : k < 0.5 ? lerpA(F[0], F[2], k * 2) : lerpA(F[2], F[1], k * 2 - 1);
// 1.80.0: iki elle kılıç (sayılar SPK düzeninde; yön kılıcın ucunu gösterir). b1–b4: bloğun yönü
const IKI = {
  g: [-0.06, -0.40, 0.34, 0.12, 0.80, 0.62, -0.18, 0.06, 0],
  1: [[-0.04, 0.38, 0.08, 0.08, 0.55, -0.84, -0.15, -0.12, -0.06], [-0.02, -0.24, 0.48, 0.02, -0.42, 0.90, 0.10, 0.34, 0.32], [-0.03, 0.18, 0.44, 0.05, 0.75, 0.66, 0, 0.12, 0.14]],
  2: [[-0.26, 0.06, 0.06, -0.55, 0.60, -0.55, -0.62, 0, -0.05], [0.16, -0.18, 0.40, 0.80, -0.18, 0.55, 0.55, 0.18, 0.30], [-0.06, -0.04, 0.48, -0.35, 0.16, 0.92, -0.05, 0.10, 0.16]],
  3: [[0.20, 0.06, 0.12, 0.60, 0.58, -0.55, 0.60, 0, -0.05], [-0.26, -0.18, 0.36, -0.80, -0.18, 0.55, -0.50, 0.16, 0.30], [0.04, -0.04, 0.48, 0.35, 0.16, 0.92, 0.05, 0.10, 0.16]],
  4: [[-0.16, -0.22, 0.10, 0.12, 0.12, 1, -0.50, -0.04, -0.06], [-0.02, -0.04, 0.54, 0.02, -0.03, 1, 0.32, 0.24, 0.42]],
  b0: [-0.12, -0.14, 0.36, 0.55, 0.80, 0.15, -0.10, 0.06, 0], b1: [-0.16, 0.24, 0.32, 0.95, 0.22, 0.20, -0.05, 0, 0], b2: [-0.26, -0.20, 0.34, -0.12, 1, 0.18, -0.10, 0.06, 0],
  b3: [0.16, -0.20, 0.34, 0.12, 1, 0.18, 0.05, 0.06, 0], b4: [-0.14, -0.40, 0.36, 0.80, -0.40, 0.42, -0.05, 0.12, 0]
};
// sağ el kabzada, sol el topuz yanında; namlunun ağzı savuruş yönüne bakar (e: 0 dikey, 1 yatay)
function swordArms(v, P, ap, e, bn) {
  const y0 = shoulders(v), py = lerp(-0.7, 0.1, clamp((P[1] - 0.1) / 0.2, 0, 1)), H = _w[0].set(P[0], y0 + P[1] + 0.06 * bn, P[2] - 0.12 * bn), D = _w[1].set(P[3], P[4] + ap + 0.7 * bn, P[5]).normalize().applyQuaternion(_wq[0].copy(v.upper.quaternion).invert());
  ikArm(v.armR, v.foreR, BOW_SR, H, _w[2].set(-0.8, py, -0.3), v.L1, v.L2);
  const X = _w[3].set(e, 1 - e, 0.001).applyQuaternion(_wq[0]); X.addScaledVector(D, -X.dot(D));
  if (X.lengthSq() < 0.02) { X.set(1, 0, 0).applyQuaternion(_wq[0]); X.addScaledVector(D, -X.dot(D)); }
  X.normalize(); const Y = _w[4].copy(D).negate(), Z = _w[5].crossVectors(X, Y);
  _wq[2].setFromRotationMatrix(_im.makeBasis(X, Y, Z));
  v.wristR.quaternion.copy(_wq[1].copy(v.armR.quaternion).multiply(v.foreR.quaternion).invert()).multiply(_wq[2]);
  ikArm(v.armL, v.foreL, BOW_SL, _w[6].copy(H).addScaledVector(D, v.two ? -0.13 : -0.095), _w[7].set(0.8, py, -0.2), v.L1, v.L2);
}
const _YU = new THREE.Vector3(0, 1, 0);
function spearArms(v, P, ap, sal, two) {
  const y0 = shoulders(v), H = _w[0].set(P[0], y0 + P[1], P[2] + sal), D = _w[1].set(P[3], P[4] + ap, P[5]).normalize().applyAxisAngle(_YU, v.spY || 0).applyQuaternion(_wq[0].copy(v.upper.quaternion).invert()); // spY: kalçanın dönüşü ve atta nişan
  ikArm(v.armR, v.foreR, BOW_SR, H, _w[2].set(-0.75, P[1] > 0 ? 0.1 : -0.35, -0.65), v.L1, v.L2);
  v.wristR.quaternion.setFromUnitVectors(_DN, _w[3].copy(D).applyQuaternion(_wq[1].copy(v.armR.quaternion).multiply(v.foreR.quaternion).invert()));
  if (two) ikArm(v.armL, v.foreL, BOW_SL, _w[4].copy(H).addScaledVector(D, reachAlong(H, D, BOW_SL, ((v.L1 || 0.32) + (v.L2 || 0.32)) * 0.96, P[9] ?? 0.46)), POLE_BL, v.L1, v.L2); // sap sol avuçta kayar
}
// 1.20: diz çöken mızrakçı — sağ el kalçada, mızrak ileri-yukarı (dibi yerde); kalkansızsa sol el mızrağı önden tutar
const BR_D = new THREE.Vector3(0.05, 0.85, 0.6).normalize(), BR_R = new THREE.Vector3(-0.2, 0.02, 0.2), POLE_BR = new THREE.Vector3(-1, -0.2, -0.4), POLE_BL = new THREE.Vector3(0.6, -1, 0);
const _brq = [0, 1, 2, 3, 4, 5].map(() => new THREE.Quaternion());
function braceArms(v, k, two) {
  shoulders(v);
  _brq[0].copy(v.armR.quaternion); _brq[1].copy(v.foreR.quaternion); _brq[2].copy(v.wristR.quaternion); _brq[3].copy(v.armL.quaternion); _brq[4].copy(v.foreL.quaternion);
  ikArm(v.armR, v.foreR, BOW_SR, BR_R, POLE_BR, v.L1, v.L2);
  // bilek: mızrak (bilek -Y yönü) BR_D'ye baksın
  _iq.copy(v.armR.quaternion).multiply(v.foreR.quaternion).invert();
  v.wristR.quaternion.setFromUnitVectors(_DN, _ik[5].copy(BR_D).applyQuaternion(_iq));
  if (two) ikArm(v.armL, v.foreL, BOW_SL, _ik[6].copy(BR_R).addScaledVector(BR_D, 0.5).add(_ik[7].set(0.06, 0, 0)), POLE_BL, v.L1, v.L2);
  if (k < 0.99) {
    v.armR.quaternion.slerpQuaternions(_brq[0], v.armR.quaternion, k); v.foreR.quaternion.slerpQuaternions(_brq[1], v.foreR.quaternion, k);
    v.wristR.quaternion.slerpQuaternions(_brq[2], v.wristR.quaternion, k);
    if (two) { v.armL.quaternion.slerpQuaternions(_brq[3], v.armL.quaternion, k); v.foreL.quaternion.slerpQuaternions(_brq[4], v.foreL.quaternion, k); }
  }
}
// kaçan askerin attığı kalkan yere düşer ve bir süre orada kalır
const drops = [];
function dropShield(v) {
  v.shDrop = 1;
  v.sh.updateWorldMatrix(true, false);
  const c = v.sh.clone(); v.sh.matrixWorld.decompose(c.position, c.quaternion, c.scale);
  c.visible = true; scene.add(c);
  const q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 + (Math.random() - 0.5) * 0.3, Math.random() * TAU, 0, 'YXZ'));
  drops.push({ m: c, t: 0, y0: c.position.y, g: H(c.position.x, c.position.z) + 0.05, q0: c.quaternion.clone(), q1 });
  if (drops.length > 30) scene.remove(drops.shift().m);
}
function updateDrops(dt) {
  for (const d of drops) if (d.t < 1) {
    d.t = Math.min(1, d.t + dt / 0.45); const k = d.t * d.t;
    d.m.position.y = lerp(d.y0, d.g, k); d.m.quaternion.slerpQuaternions(d.q0, d.q1, Math.min(1, d.t * 1.3));
  }
}
// 1.30: merdiven tırmanışı — kollar sırayla basamağa uzanır, bacaklar sırayla basar
function climbPose(v, u) {
  const ph = (u.yOffset || 0) * 8.73, sn = Math.sin(ph), a = Math.max(0, sn), b = Math.max(0, -sn); // 1.36.4: iki basamakta bir tam el-ayak döngüsü
  v.armR.rotation.set(-2.55 + 0.45 * sn, 0, 0); v.foreR.rotation.set(-0.25 - 0.5 * b, 0, 0); v.wristR.rotation.set(0, 0, 0);
  v.armL.rotation.set(-2.55 - 0.45 * sn, 0, 0); v.foreL.rotation.set(-0.25 - 0.5 * a, 0, 0); v.wristL.rotation.set(0, 0, 0);
  v.upper.rotation.set(0.15, 0, 0); v.head.rotation.set(-0.4, 0, 0);
  v.legL.rotation.set(-0.15 - 1.0 * a, 0, 0); v.shinL.rotation.x = 0.25 + 1.4 * a;
  v.legR.rotation.set(-0.15 - 1.0 * b, 0, 0); v.shinR.rotation.x = 0.25 + 1.4 * b;
  v.body.rotation.set(0, 0, 0); v.body.position.set(0, 0, 0.1);
}
// 1.36.6: ekipman yuvaları (kın) — kılıç sol kalçada, kalkan sırtta, yay/arbalet sırtta; çift elli kılıç ve mızrak sırta çapraz.
// Merdivende (kuşatma, kule, burç), gezintide ve yay kuşanınca eldeki silah buraya alınır; iş bitince ele döner.
function gearSlot(v, key, parent, p, r) {
  if (!v[key]) { const g = new THREE.Group(); g.position.set(p[0], p[1], p[2]); g.rotation.set(r[0], r[1], r[2]); parent.add(g); v[key] = g; }
  return v[key];
}
function stowGear(v, swS, shS, bwS) {
  if (!!v.stSw !== swS) {
    v.stSw = swS; const G = v.swordGroup;
    if (swS) {
      const h = v.spear ? gearSlot(v, 'hkB', v.upper, [0.05, 0.45, -0.34], [0, 0, Math.PI - 0.4])
        : v.two ? gearSlot(v, 'hkB', v.upper, [0, 0.25, -0.34], [0, 0, 0.6])
        : gearSlot(v, 'hkH', v.body, v.yn ? [0.205, 1.03, 0.0] : [0.3, 1.1, 0.08], [0.5, 0, 0.14]);
      h.add(G); G.position.set(0, v.spear ? 1.3 : v.two ? 0.92 : 0.66, 0); G.rotation.set(0, 0, 0);
    } else { v.wristR.add(G); G.position.set(0, 0.64, 0); G.rotation.set(0, 0, 0); }
  }
  if (!!v.stSh !== shS) {
    v.stSh = shS; const G = v.sh;
    if (shS) { gearSlot(v, 'hkS', v.upper, v.yn ? [0, v.spear ? 0.22 : 0.20, -0.25] : [0, 0.28, -0.31], [0.08, Math.PI, 0]).add(G); G.position.set(0, 0, 0); G.rotation.set(0, 0, 0); }
    else { v.foreL.add(G); G.position.set(0.05, -0.1, 0.17); }
  }
  if (!!v.stBw !== bwS) {
    v.stBw = bwS; const G = v.bowGroup, xb = !G.userData.strU;
    if (bwS) { gearSlot(v, 'hkW', v.upper, [-0.02, 0.22, -0.37], xb ? [Math.PI / 2, 0, 0.35] : [0, 0, -0.55]).add(G); G.position.set(0, 0, 0); G.quaternion.identity(); if (G.userData.nArr) G.userData.nArr.visible = false; }
    else { v.foreL.add(G); G.position.set(0, -0.32, 0); G.quaternion.identity(); }
  }
}
function poseSoldier(v, u, dt, yaw) {
  v.tm = (v.tm || 0) + dt;
  const B = v.body, U = v.upper, Hd = v.head;
  const rngOn = !!u.rangedMode;
  // 1.36: vatandaş silahsız; 1.36.6: dik merdivendeyken ve gezintideki komutanda silahlar kında/sırtta, yay kuşanınca kılıç belde ve kalkan sırtta
  const climbing = !!(u.climb || u.clb || u.tl) && !u.mounted && !u.dead;
  const stowAll = climbing || v.sal || (u.player >= 0 && siegeState.walk && !u.dead && !u.arena), bare = v.civ || stowAll; // bare: eller boş (kollar serbest sallanır)
  if (!u.dead) stowGear(v, stowAll || rngOn, stowAll || rngOn || !!u.shOff, stowAll || !rngOn); // ölünce silah olduğu yerde kalır
  v.bowGroup.visible = !v.civ && (rngOn || u.role === 'rng');
  v.swordGroup.visible = !v.civ;
  v.sh.visible = v.hasSh && !v.shDrop && !v.civ;
  { const tr = !!u.arena && !v.civ; // 1.36.11: arenada gerçek silah/kalkan gizlenir, tahta talim silahı ve kalkanı görünür
    if (!!v.tr !== tr) { v.tr = tr; for (const c of v.swordGroup.children) c.visible = c === v.trainG ? tr : !tr; for (const c of v.sh.children) c.visible = c === v.trainSh ? tr : !tr; } }
  if (u.rout && !u.dead && v.hasSh && !v.shDrop && !rngOn) dropShield(v); // 1.20: kaçan asker kalkanını atar

  if (u.dead) { poseDeath(v, u, dt); return; }
  if (v.dv !== undefined) { v.dv = undefined; B.rotation.set(0, 0, 0); v.swordGroup.rotation.set(0, 0, 0); }
  if ((u.climb || u.clb || u.tl) && !u.mounted) { climbPose(v, u); return; } // 1.30
  if (u.sit) { innSitPose(v, u, yaw); return; } // 1.50.0
  if (v.mug) v.mug.visible = false;
  const mounted = !!u.mounted;
  if (v.wasM && !mounted) v.fallH = 0.97; // 1.13: attan iner ya da at ölünce düşer
  v.wasM = mounted;
  let fallY = 0;
  if (v.fallH > 0) { v.fallV = (v.fallV || 0) + 14 * dt; v.fallH = Math.max(0, v.fallH - v.fallV * dt); fallY = v.fallH; if (!v.fallH) v.fallV = 0; }
  const run = mounted ? 0 : Math.min(1, v.spd / 4.5), still = (mounted ? 0 : 1 - Math.min(1, v.spd / 1.6)) * (v.civ || v.sal ? 0.3 : 1), /* 2.0.0: sivil ve salondaki lord dövüş duruşunda beklemez */ gait = mounted ? 0 : Math.min(1, v.spd / 3);

  // Sağ kol ve gövde: hazır duruştan saldırı karelerine
  const lance = v.spear && mounted, shOn = v.hasSh && !v.shDrop && !v.stSh, spr = v.spear && !u.rout && !rngOn && !v.stSw,
    iki = u.player >= 0 && !v.spear && !mounted && !rngOn && !v.stSw && !v.civ && !shOn; // spr: 1.80.0 yaya mızrakçı (spearPose), iki: komutanın iki elle kılıcı
  let pose = lance ? GUARD_L : v.spear ? GUARD_S : GUARD;
  const K = !rngOn && u.atk && u.atk !== 6 ? (lance ? SWK.l : SWK[v.spear ? 4 : u.atk]) : null;
  if (K) {
    const t = u.atkT || 0, S2 = ATK_STRIKE + 0.06;
    if (t < ATK_WIND) pose = lerpA(pose, K[0], smooth(t / ATK_WIND));
    else if (t < S2) pose = lerpA(K[0], K[1], easeOut((t - ATK_WIND) / (S2 - ATK_WIND)));
    else pose = lerpA(K[1], pose, smooth((t - S2) / (ATK_END - S2)));
  }
  let [sx, sy, el, wr, bY, bX, st] = pose, sz = 0;
  if (mounted) { bY *= u.atk >= 7 ? 0.85 : 0.6; st = 0; }
  if (K && SWZ[u.atk] && !v.spear) {
    const z = SWZ[u.atk], t = u.atkT || 0, S2 = ATK_STRIKE + 0.06;
    sz = t < ATK_WIND ? z[0] * smooth(t / ATK_WIND) : t < S2 ? lerp(z[0], z[1], easeOut((t - ATK_WIND) / (S2 - ATK_WIND))) : z[1] * (1 - smooth((t - S2) / (ATK_END - S2)));
  }
  if (K && (!lance || spr)) { // 1.22: kılıç bakılan yüksekliğe iner — yukarı bakınca yüksekten, aşağı bakınca alçaktan
    const ap = clamp(u.id === myId && u.player >= 0 ? aimPitch : (u.ap || 0), -0.55, 0.6), t = u.atkT || 0;
    const k = t < ATK_WIND ? smooth(t / ATK_WIND) * 0.5 : t < ATK_STRIKE + 0.06 ? 1 : 1 - smooth((t - ATK_STRIKE - 0.06) / (ATK_END - ATK_STRIKE - 0.06));
    sx -= ap * 0.75 * k; bX -= ap * (mounted ? 0.3 : 0.35) * k; el -= Math.max(0, -ap) * 0.25 * k;
  }
  if (!K && !mounted) sx += Math.sin(v.walk) * 0.22 * run;
  if (v.bncT !== undefined && v.bncT < 0.4) { // 1.19: kalkana çarpan kılıç geri ve yukarı seker, gövde geri itilir
    v.bncT += dt; const t = v.bncT, k = t < 0.05 ? t / 0.05 : Math.exp(-(t - 0.05) * 9), sd = v.bncD === 2 ? 1 : v.bncD === 3 ? -1 : 0;
    sx -= 0.55 * k; el -= 0.5 * k; wr -= 0.4 * k; sy += 0.45 * sd * k; bY += 0.3 * sd * k; bX -= 0.12 * k;
  }

  // Sol kol: kalkan önde; çift elli kılıçta iki el kabzada
  let lx = -0.45, ly = v.hasSh ? 0 : 0.15, le = -0.75;
  if (v.two) { lx = sx + 0.05; ly = sy - 0.42; le = el - 0.25; }
  const wallUp = u.inWall && !K && u.atk !== 6 && !rngOn;
  let sp = null; // 1.80.0
  if (iki && u.atk !== 6) { sp = spearPose(v, u, dt, K, u.block ? 'b' + (u.bd || 0) : 'g', IKI); bY = sp[6]; bX = sp[7]; st = sp[8]; }
  if (spr) {
    const wg = !K && !u.block && !wallUp && u.atk !== 6 && siegeState.walk && u.walkG && !u.arena;
    sp = spearPose(v, u, dt, K, wg ? 'n' : wallUp ? 'w' : u.block && !shOn ? 'b' : run > 0.75 && !u.block ? 'r' : 'g', mounted ? SPKM : shOn ? SPK : SPK2); bY = sp[6]; bX = sp[7]; st = sp[8];
    const ln = Math.max(0, sp[10]); if (!mounted) { lx = -0.52 + 0.14 * ln; ly = -0.08 - bY * 0.72; le = -0.92 + 0.12 * ln; } // kalkan yüklenirken önde, saplarken hafif açılır
  }
  if (wallUp) { lx = -1.2; ly = -0.22; le = -0.5; if (!sp) bX += 0.2; sx = -1.0; sy = -0.35; el = -0.9; wr = -0.2; } // 1.14: kalkan duvarı — kalkan omuz hizasında, kılıç kalkanın üstünden
  else if (u.block) {
    lx = -1.0; ly = -0.6; le = -0.9; bX += 0.1; sx = -0.15; el = -1.3;
    // 1.76.0: bloğun yönü kalkanın (kalkansızsa kılıcın) duruşunda görünür; yumuşak geçer
    const t = { 1: [-1.75, -0.35, -0.75], 2: [-1.05, -1.05, -0.9], 3: [-1.05, 0.05, -0.8], 4: [-0.5, -0.45, -0.75] }[u.bd] || [-1.0, -0.6, -0.9], q = v.blP || (v.blP = [...t]), k = Math.min(1, dt * 14);
    for (let i = 0; i < 3; i++) q[i] += (t[i] - q[i]) * k;
    if (shOn || u.player < 0) { lx = q[0]; ly = q[1]; le = q[2]; }
    else if (!v.two && !v.spear) { sx = q[0] - 0.15; sy = -0.75 - q[1]; el = -1.15; wr = 0.95; lx = -0.5; ly = 0.1; le = -0.9; } // kılıçla karşılama
  }
  if (u.atk === 6) {
    const t = u.atkT || 0, k = t < ATK_STRIKE ? smooth(t / ATK_STRIKE) : 1 - smooth((t - ATK_STRIKE) / (ATK_END - ATK_STRIKE));
    lx = lerp(-0.6, -1.5, k); ly = lerp(0.1, -0.3, k); le = lerp(-1.2, 0, k); bY = -0.35 * k; bX = 0.2 * k; st = 0.45 * k;
  }
  // Tutulan darbe: kalkan geri teper
  if (v.recT !== undefined && v.recT < 0.4) { v.recT += dt; const k = Math.exp(-v.recT * 9); lx += 0.45 * k; le -= 0.3 * k; bX -= 0.12 * k; }

  let bYb = 0, bP = 0, xb = v.bowGroup.userData.strU ? 0 : 1;
  // 1.20: diz çökme (mızrak) yumuşak geçiş
  v.brS = (v.brS || 0) + ((u.brace && v.spear && !mounted ? 1 : 0) - (v.brS || 0)) * Math.min(1, dt * 7);
  if (v.brS > 0.01) { bX += 0.22 * v.brS; bY *= 1 - v.brS; }
  if (u.rout && !mounted && !K) { // kaçan asker kollarını sallayarak koşar, silahı kaldırmaz
    const sw0 = Math.sin(v.walk) * run;
    sx = -0.25 + 0.75 * sw0; sy = 0; el = -1.25; wr = 0; lx = -0.25 - 0.75 * sw0; ly = 0.1; le = -1.2; bX += 0.12;
  }
  if (rngOn) {
    // 1.17: komutan yay elindeyken hep nişanda; okçu yalnız gererken / atarken nişan alır, arada yayı indirir
    const ap = u.id === myId && u.player >= 0 ? aimPitch : (u.player >= 0 ? (u.ap || 0) : 0.1);
    const want = u.player >= 0 || (u.drw || 0) > 0.02 || (v.ds || 0) > 0.25 || u.atk ? 1 : 0;
    v.rdy = (v.rdy ?? want) + (want - (v.rdy ?? want)) * Math.min(1, dt * 7);
    bP = clamp(ap, -0.4, 0.95) * v.rdy;
    v.ds = Math.max(u.drw || 0, (v.ds || 0) - dt * 2); // bıraktıktan sonra yay kolu bir an uzanık kalır
    bYb = lerp(-0.1, xb ? -0.45 : lerp(-1.0, -1.42, smooth(v.ds * 1.5)), v.rdy);
    bY = bYb; bX = 0.03 - 0.45 * bP;
  }

  // Darbe tepkisi: vurulan taraf saldırgandan uzağa savrulur
  let hb = 0, hs = 0;
  if (v.hitT !== undefined && v.hitT < 0.7) {
    v.hitT += dt; const t = v.hitT, k = t < 0.06 ? t / 0.06 : Math.exp(-(t - 0.06) * 6.5);
    hb = Math.cos(v.hitA) * k * (v.hitK || 1); hs = Math.sin(v.hitA) * k * (v.hitK || 1);
  }
  const stg = clamp(u.stagger || 0, 0, 0.6);
  bX -= stg * 0.55 + hb * 0.38;

  // 1.36.1: gezintide rahat duruş — vatandaş ve komutanın kolları yanda sallanır; nöbetçi silahını indirip bekler
  if (!K && !u.rout && !rngOn && !u.block && !wallUp && u.atk !== 6 && !mounted && (v.civ || (siegeState.walk && (u.walkG || (u.player >= 0 && !u.arena))))) {
    const sw1 = Math.sin(v.walk) * 0.38 * gait;
    if (bare) { sx = 0.04 + sw1; sy = 0; sz = 0; el = -0.18 - 0.2 * gait; wr = 0; lx = 0.04 - sw1; ly = 0.06; le = -0.18 - 0.2 * gait; }
    else if (v.spear) { sx = -0.12 + sw1 * 0.4; sy = 0.12; sz = 0; el = -1.2; wr = 0.12; lx = 0.05 - sw1; ly = 0.1; le = -0.2; } // mızrak dik, dipçik yerde
    else { sx = 0.06 + sw1 * 0.6; sy = 0; sz = 0; el = -0.32; wr = 0.75; lx = -0.05 - sw1 * 0.5; ly = 0.12; le = -0.35; } // kılıç aşağıda, kalkan yanda
    bY = 0; bX = 0.02; st = 0;
  }
  if (v.smith && !mounted) { // 1.36.10: demirci çekici yavaşça kaldırır, örse hızla indirir
    const ph = smithPhase(u), up = ph < 0.6 ? smooth(ph / 0.6) : ph < 0.7 ? 1 - easeOut((ph - 0.6) / 0.1) : 0;
    sx = -0.55 - 1.75 * up; sy = 0; sz = 0.05; el = -0.35 - 0.75 * up; wr = -0.55 * up;
    lx = -0.55; ly = 0.12; le = -0.55; bX = 0.06 + 0.05 * (1 - up); bY = 0; st = 0;
  }
  // 1.20: tam sıfırlama — yay/diz çökme duruşundan çıkınca ön kol ve bilek yamuk kalmasın
  const ab = v.abd || 0; // 1.80.0: gerçek ölçülü gövdede kollar kalçaya girmesin diye hafif açık durur
  v.armR.rotation.set(sx, sy, sz - ab); v.foreR.rotation.set(el, 0, ab * 0.7); v.wristR.rotation.set(wr, 0, 0);
  v.armL.rotation.set(lx, ly, ab); v.foreL.rotation.set(le, 0, -ab * 0.7); v.wristL.rotation.set(0, 0, 0);
  if (v.brS > 0.01 && shOn) { v.armL.rotation.set(lerp(lx, -0.95, v.brS), lerp(ly, 0, v.brS), ab); v.foreL.rotation.x = le = lerp(le, -0.55, v.brS); lx = lerp(lx, -0.95, v.brS); }
  if (!v.stSh) { // kalkan yüzü hep öne bakar, ön kolun ortasında durur; 1.80.0: yumruk ve dirsek hep arkasında kalır
    const f = -(wallUp ? 0.3 : 0.16) - lx - le, sn = Math.sin(f), cs = Math.cos(f), t0 = 0.23, s = Math.max((0.40 - t0) * sn, -t0 * sn) + 0.035;
    v.sh.rotation.x = f; v.sh.position.set(0.02, -t0 - sn * s, cs * s);
  }
  const breath = Math.sin(v.tm * 1.9 + u.id) * 0.018;
  let lean = 0;
  if (mounted && K) {
    const side = u.atk === 7 ? 1 : u.atk === 8 ? -1 : angDiff(u.aim, yaw), t = u.atkT || 0;
    const k = t < ATK_WIND ? smooth(t / ATK_WIND) * 0.4 : t < ATK_STRIKE + 0.06 ? 1 : 1 - smooth((t - ATK_STRIKE - 0.06) / (ATK_END - ATK_STRIKE - 0.06));
    lean = -Math.sign(side) * Math.min(1, Math.abs(side) * 1.5) * (u.atk >= 7 ? 0.5 : 0.38) * k; bX += 0.15 * k; // 1.13: hedefin tarafına eğilir
  }
  // 1.17: atlıda gövdenin nişana dönüşü yumuşak (arkaya bakınca bir anda öbür yana atlamaz)
  const aoT = mounted ? clamp(angDiff(u.aim, yaw), rngOn ? -2.2 : -1.3, rngOn ? 2.2 : 1.3) : 0;
  v.aOff = (v.aOff || 0) + (aoT - (v.aOff || 0)) * Math.min(1, dt * 9);
  const kal = rngOn && !mounted ? (xb ? 0.15 : 0.65) * v.rdy * (1 - gait) : sp && !iki && !mounted ? clamp(-bY * 0.55, -0.12, 0.45) * (1 - gait) : 0; // 1.90.0: mızrakçının kalçası da yan durur, saplarken döner
  v.spY = kal + (mounted ? v.aOff : 0);
  const lng = sp && !iki ? sp[10] * (1 - gait) : 0; // 1.80.0: nişan alan okçunun kalçası da yan döner, bel burulmaz
  U.rotation.set(bX + breath, bY + v.aOff + kal, hs * 0.32 + lean);
  Hd.rotation.set(-bX * 0.45 - hb * 0.35, rngOn ? -bYb * 0.95 : -bY * 0.4, hs * 0.2);
  if (rngOn) bowArms(v, u, dt, v.rdy, bYb, bP, xb);
  if (sp) { // mızrak omuz üstündeyken ve saplarken bakılan yüksekliğe döner
    const ap = clamp(u.id === myId && u.player >= 0 ? aimPitch : (u.ap || 0), -0.5, 0.5), bn = v.bncT !== undefined && v.bncT < 0.4 ? Math.exp(-v.bncT * 9) : 0;
    if (iki) { const t = u.atkT || 0; v.agz = (v.agz || 0) + ((K && (u.atk === 2 || u.atk === 3) && t > 0.2 && t < 0.9 ? 1 : 0) - (v.agz || 0)) * Math.min(1, dt * 14); swordArms(v, sp, K ? ap * 0.6 : 0, v.agz, bn); }
    else spearArms(v, sp, K ? ap * 0.6 : 0, (K ? 0 : Math.sin(v.walk) * 0.05 * run) - 0.22 * bn, !shOn && !mounted && u.atk !== 6);
  }
  if (v.brS > 0.01 && !rngOn) braceArms(v, v.brS, !shOn);
  if (u.rout && !mounted) { // 1.20: kaçarken arkasına bakar
    const lb = Math.max(0, Math.sin(v.tm * 1.4 + u.id) - 0.55) / 0.45;
    v.lkb = (v.lkb || 0) + (lb - (v.lkb || 0)) * Math.min(1, dt * 6);
    Hd.rotation.y += (u.id % 2 ? 1 : -1) * 1.5 * v.lkb;
  }

  // Bacaklar: yürüyüşte diz bükülür; dururken yarım adım açık savaş duruşu; vuruşta öndeki ayak ileri
  if (mounted) {
    v.legL.rotation.set(-1.0, 0, 0.55); v.legR.rotation.set(-1.0, 0, -0.55);
    v.shinL.rotation.x = 1.25; v.shinR.rotation.x = 1.25;
    B.position.set(0, -(v.hipD || 0), 0);
    return;
  }
  // 1.12: adımlar hareket yönüne göre — ileri, geri ya da yana (yan adımda bacaklar açılıp kapanır)
  const w = v.walk, A = 0.55 * gait, sw = Math.sin(w), mvA = v.mvA || 0, fc = Math.cos(mvA), sc = Math.sin(mvA), dirS = fc < 0 ? -1 : 1;
  const kick = st / 0.45;
  let tL = sw * A * fc - 0.26 * still - 0.38 * kick, tR = -sw * A * fc + 0.2 * still + 0.32 * kick;
  let kL = (0.12 + Math.max(0, -Math.cos(w) * dirS) * 0.95) * gait + 0.28 * still + 0.3 * kick;
  let kR = (0.12 + Math.max(0, Math.cos(w) * dirS) * 0.95) * gait + 0.24 * still + 0.18 * kick;
  if (lng) { const q = Math.max(0, lng), g = Math.max(0, -lng); tL -= 0.42 * q - 0.14 * g; kL += 0.52 * q - 0.12 * g; tR += 0.12 * q - 0.30 * g; kR += 0.42 * g - 0.10 * q; } // öne hamle: ön diz kırılır, arka bacak gerilir; yüklenirken tersi
  if (u.block) { kL += 0.15; kR += 0.15; }
  if (wallUp) { tL -= 0.25; tR += 0.25; kL += 0.35; kR += 0.4; }
  if (v.kdS > 0) { const q = v.kdS; tL -= 0.6 * q; tR -= 0.3 * q; kL += 0.9 * q; kR += 0.5 * q; } // 1.16: yerdeyken dizler kalkık
  // 1.20: yaralı (canı %35'in altında) sağ bacağını bükemez, o bacağa basınca gövde çöker
  const wnd = u.hp / (u.max || 1) < 0.35 && !u.rout ? Math.min(1, gait * 1.5) : 0;
  let limpY = 0, limpZ = 0;
  if (wnd) { kR *= 1 - 0.65 * wnd; tR *= 0.7; const p = Math.max(0, Math.sin(w)); limpY = 0.06 * p * wnd; limpZ = -0.09 * Math.sin(w) * wnd; }
  if (v.brS > 0.01) { const q = v.brS; tL = lerp(tL, v.yn ? -1.45 : -1.3, q); kL = lerp(kL, v.yn ? 1.5 : 1.4, q); tR = lerp(tR, v.yn ? 0.05 : 0.25, q); kR = lerp(kR, v.yn ? 1.65 : 1.75, q); }
  const zs = 0.62 * gait * sc;
  const bowSt = rngOn && v.rdy ? 0.17 * v.rdy * (1 - gait) : 0; // 1.20: nişan alan okçu ayaklarını açar
  v.legL.rotation.set(tL, 0, 0.05 * still + zs * Math.max(0, sw) + bowSt); v.legR.rotation.set(tR, 0, -0.05 * still + zs * Math.max(0, -sw) - bowSt);
  v.shinL.rotation.x = kL; v.shinR.rotation.x = kR;
  let crouch = 0.045 * still + 0.05 * kick + (u.block ? 0.05 : 0) + (wallUp ? 0.1 : 0) + Math.max(0, Math.abs(hb) - 1) * 0.25;
  if (Math.abs(hb) > 1) { const q = Math.abs(hb) - 1; kL += q * 1.2; kR += q * 0.9; }
  B.rotation.set(run * 0.08 + (u.rout ? 0.12 * run : 0), -kal, limpZ);
  if (v.yn) { // 1.80.0: duran kişinin kalçası, basan ayağı (diz çökerken dizi) tam yere değecek kadar alçalır
    const U1 = AS_LEN.uyluk, bs = (t, k) => U1 * Math.cos(t) + Math.max(0.06, 0.44 * Math.cos(t + k) + 0.07);
    crouch = lerp(crouch, 0.943 - Math.max(bs(tL, kL), bs(tR, kR)), still);
  } else crouch += 0.4 * (v.brS || 0);
  B.position.set(0, Math.abs(Math.cos(w)) * 0.05 * run - crouch - limpY + fallY, st * 0.55 - hb * 0.12);
}
// 1.12: kılıç izi — vuruş anında namlunun ucu arkasında solan bir şerit bırakır (yalnız kameraya yakın askerler)
const TRN = 9, trails = [], _tp = new THREE.Vector3();
const trMat = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false });
function trailMesh() {
  const g = new THREE.BufferGeometry(), idx = [];
  for (let i = 0; i < TRN - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  g.setIndex(idx);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRN * 6), 3));
  const col = new Float32Array(TRN * 8);
  for (let i = 0; i < TRN; i++) { const f = 1 - i / (TRN - 1); col.set([0.92, 0.95, 1, 0.12 * f, 0.92, 0.95, 1, 0.55 * f], i * 8); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 4));
  const m = new THREE.Mesh(g, trMat); m.frustumCulled = false; m.renderOrder = 6; scene.add(m);
  return m;
}
function trailWrite(tr) {
  const p = tr.m.geometry.attributes.position, n = tr.pts.length;
  for (let i = 0; i < TRN; i++) { const [a, b] = tr.pts[Math.min(i, n - 1)]; p.setXYZ(i * 2, a.x, a.y, a.z); p.setXYZ(i * 2 + 1, b.x, b.y, b.z); }
  p.needsUpdate = true; tr.m.visible = true;
}
function swordTrail(v, u, root) {
  const t = u.atkT || 0;
  if (!(t > ATK_WIND - 0.04 && t < ATK_STRIKE + 0.11) || root.position.distanceToSquared(camera.position) > 900) return;
  let tr = v.trail;
  if (!tr) {
    tr = trails.find(q => !q.owner);
    if (!tr) { if (trails.length >= 16) return; tr = { m: trailMesh(), pts: [] }; trails.push(tr); }
    tr.owner = v; tr.pts.length = 0; v.trail = tr;
  }
  v.swordGroup.updateWorldMatrix(true, false);
  tr.pts.unshift([v.swordGroup.localToWorld(_tp.set(0, v.bMid, 0)).clone(), v.swordGroup.localToWorld(_tp.set(0, v.bTip, 0)).clone()]);
  if (tr.pts.length > TRN) tr.pts.pop();
  tr.used = 1; trailWrite(tr);
}
function trailsFade() {
  for (const tr of trails) {
    if (!tr.owner) continue;
    if (tr.used) { tr.used = 0; continue; }
    tr.pts.pop();
    if (tr.pts.length < 2) { tr.owner.trail = null; tr.owner = null; tr.m.visible = false; }
    else trailWrite(tr);
  }
}
// 1.13: isabet eden ok gövdeye ya da kalkana saplı kalır (asker başına en çok 4, sahada en çok 90)
const STUCK = [];
let stuckGeo = null;
function stickHorseArrow(id, dirA) {
  const root = views.get('h' + id), d = root?.userData; if (!d) return;
  if (!stuckGeo) stuckGeo = bakeGeo([[CYL(0.018, 0.018, 0.62, 5), 0, 0, 0.0, Math.PI / 2], [BOX(0.1, 0.015, 0.14), 0, 0, -0.27]]);
  d.nArr = (d.nArr || 0) + 1; if (d.nArr > 4) return;
  const m = new THREE.Mesh(stuckGeo, mat.arrow), jit = () => (Math.random() - 0.5);
  const toS = angDiff(dirA + Math.PI, root.rotation.y);
  m.position.set(Math.sin(toS) * 0.68, 1.38 + jit() * 0.3, clamp(Math.cos(toS) * 1.2, -0.95, 0.95));
  m.rotation.set(jit() * 0.5, toS + Math.PI + jit() * 0.5, 0);
  root.add(m); STUCK.push(m);
  if (STUCK.length > 90) { const o = STUCK.shift(); o.parent?.remove(o); }
}
function stickArrow(id, relY, dirA, onShield) {
  const root = views.get('u' + id), v = root?.userData; if (!v) return;
  if (!stuckGeo) stuckGeo = bakeGeo([[CYL(0.018, 0.018, 0.62, 5), 0, 0, 0.0, Math.PI / 2], [BOX(0.1, 0.015, 0.14), 0, 0, -0.27]]);
  v.nArr = (v.nArr || 0) + 1; if (v.nArr > 4) return;
  const m = new THREE.Mesh(stuckGeo, mat.arrow);
  const jit = () => (Math.random() - 0.5);
  if (onShield && v.sh.visible) {
    m.position.set(jit() * 0.24, jit() * 0.3, 0.32); m.rotation.set(jit() * 0.4, Math.PI + jit() * 0.4, 0);
    v.sh.add(m);
  } else {
    const toS = angDiff(dirA + Math.PI, root.rotation.y), r = 0.27;
    const ly = clamp(relY - 0.98 - (root.position.y - H(root.position.x, root.position.z) > 0.5 ? 0.97 : 0), 0.05, 0.62);
    m.position.set(Math.sin(toS) * (r + 0.2), ly, Math.cos(toS) * (r + 0.2));
    m.rotation.set(jit() * 0.5, toS + Math.PI + jit() * 0.5, 0);
    v.upper.add(m);
  }
  STUCK.push(m);
  if (STUCK.length > 90) { const o = STUCK.shift(); o.parent?.remove(o); }
}
function poseDeath(v, u, dt) {
  const B = v.body, U = v.upper, Hd = v.head;
  if (v.dv === undefined) {
    // Darbe yönüne göre: önden vurulan geri, arkadan vurulan öne, yandan vurulan yana düşer; bazıları önce dize çöker
    const a = v.hitA ?? (((u.id * 1.7) % TAU) - Math.PI);
    v.dv = Math.abs(a) < 0.95 ? 0 : Math.abs(a) > 2.2 ? 1 : (a > 0 ? 2 : 3);
    v.dk = !v.wasM && u.id % 3 === 0 && v.dv < 2;
    if (v.dk) v.dv = 1;
    v.dh = v.wasM ? 1.0 : 0;
    v.dr = ((u.id * 7) % 5 - 2) * 0.12;
    if ((u.deadT || 0) < 0.3 && !u.fled) { const r = views.get('u' + u.id); if (r) { sfx('die', r.position.x, r.position.z, 0.9); bloodAt(r.position.x, r.position.z, 0.9); } } // 1.15
  }
  const t = u.deadT || 0, t1 = v.dk ? 0.55 : v.dh ? 0.05 : 0.2;
  const k1 = smooth(t / t1), f = easeIn((t - t1 * 0.75) / 0.48);
  const tb = t - t1 * 0.75 - 0.48, bounce = tb > 0 && tb < 0.22 ? Math.sin(tb / 0.22 * Math.PI) * 0.07 : 0;
  const ang = Math.PI / 2 * f - bounce;
  const up = 1 - f;
  B.rotation.set(v.dv === 0 ? -ang : v.dv === 1 ? ang : 0, v.dr * f, v.dv === 2 ? ang : v.dv === 3 ? -ang : 0);
  const drop = v.dh ? v.dh * (1 - easeIn(t / 0.45)) : 0;
  B.position.set(0, -(v.dk ? 0.46 : 0.13) * k1 * up + 0.2 * f + drop, 0);
  const th = -(v.dk ? 0.9 : 0.35) * k1 * up, kn = (v.dk ? 2.4 : 0.7) * k1 * up + 0.12;
  v.legL.rotation.set(th, 0, 0.08 * f); v.legR.rotation.set(th * (v.dk ? 0.7 : 1.2), 0, -0.1 * f);
  v.shinL.rotation.x = kn; v.shinR.rotation.x = kn * 0.8;
  U.rotation.set((v.dk ? 0.4 : 0.25) * k1 * up + (v.dv === 1 ? -0.1 : 0.1) * f, 0, 0);
  Hd.rotation.set(0.35 * k1 * up - (v.dv === 0 ? 0.3 : 0) * f, 0.4 * f * Math.sign(v.dr || 1), 0);
  const ax = v.dv === 0 ? -2.5 : v.dv === 1 ? -0.15 : -1.2;
  v.armR.rotation.set(lerp(-0.4, ax, f), -0.2 * f, 0); v.foreR.rotation.x = -0.35 * up - 0.2; v.wristR.rotation.x = 0.6 * f;
  v.armL.rotation.set(lerp(-0.3, ax + 0.3, f), 0.25 * f, 0); v.foreL.rotation.x = -0.4 * up - 0.15;
  // Kılıç elden düşer (kındaysa yerinde kalır)
  if (!v.stSw) v.swordGroup.rotation.set(0, 0, 1.2 * f);
}

function getView(key, make, sig) { // sig (1.76.0): kuşanılan değişince model yeniden kurulur
  let v = views.get(key);
  if (v && sig !== undefined && v.userData.sig !== sig) { scene.remove(v); v.userData.skel?.dispose(); for (const tr of trails) if (tr.owner === v.userData) { tr.owner = null; tr.m.visible = false; } views.delete(key); v = null; }
  if (!v) { v = make(); v.userData.sig = sig; scene.add(v); views.set(key, v); }
  return v;
}
function clearViews() {
  for (const v of views.values()) { scene.remove(v); v.userData.skel?.dispose(); }
  for (const d of drops) scene.remove(d.m); drops.length = 0; // 1.20
  views.clear();
  for (const tr of trails) { tr.owner = null; tr.m.visible = false; } cUnits.clear(); cHorses.clear(); cArrows.clear();
  $('worldLabels').innerHTML = '';
  labelEls.clear();
}

function projectWorldLabel(key, wx, wy, wz, html, borderCol, cls = '') {
  let el = labelEls.get(key);
  if (editMode && worldZoom > 9 && !key.startsWith('ed')) { if (el) el.style.display = 'none'; return; } // 1.47: uzaktan bakışta yalnız yerleşke adları
  if (!el) {
    el = document.createElement('div');
    el.className = 'wlabel';
    $('worldLabels').appendChild(el);
    labelEls.set(key, el);
  }
  if ((el._cl || '') !== cls) { el._cl = cls; el.className = 'wlabel ' + cls; }
  if (borderCol && el._bc !== borderCol) { el._bc = borderCol; el.style.setProperty('--bc', borderCol); } // 1.74.0: işaret kalkınca renk de döner
  if (el._h !== html) { el._h = html; el.innerHTML = html; } // 1.85.0: yalnız değişince yazılır; konum transform ile verilir (daha az iş)
  const v = new THREE.Vector3(wx, wy, wz).project(camera);
  if (v.z > 1) { el.style.display = 'none'; return; }
  el.style.display = 'block';
  el.style.transform = `translate(${((v.x * 0.5 + 0.5) * innerWidth).toFixed(1)}px,${((-v.y * 0.5 + 0.5) * innerHeight).toFixed(1)}px) translate(-50%,-100%)`;
}

// 1.74.0: görev birliğinin turkuaz işareti: mini haritada halka, haritada ayağının altında halka
function mmMark(ctx, x, y) { ctx.strokeStyle = ST_COL; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 5.8, 0, TAU); ctx.stroke(); ctx.lineWidth = 1; }
let mkMat = null;
function pawnMark(g, on) {
  let r = g.userData.mkR; if (!on) { if (r) r.visible = false; return; }
  if (!r) { mkMat = mkMat || new THREE.MeshBasicMaterial({ color: ST_COL, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthTest: false }); r = g.userData.mkR = new THREE.Mesh(geo('mkRing', () => new THREE.RingGeometry(1.9, 2.5, 36).rotateX(-Math.PI / 2)), mkMat); r.position.y = 0.3; r.renderOrder = 2; g.add(r); }
  r.visible = true;
}
// 1.74.0: çetenin yüzü gerçekten yürüdüğü yöne döner (devriyede yan yan kaymaz; misafirde de çalışır). pawnGait'ten önce çağrılır
function pawnFace(g, x, z, def) {
  const u = g.userData.gp ? g.userData.gp.userData : g.userData;
  if (u.lx === undefined) return u.fy = u.ty = def;
  const dx = x - u.lx, dz = z - u.lz; if (Math.hypot(dx, dz) > 0.004) u.ty = Math.atan2(dx, dz);
  return u.fy += angDiff(u.ty, u.fy) * 0.18;
}
let mmRelief = null;
function renderMinimap() {
  const cvsM = $('minimap');
  if (!cvsM || document.body.classList.contains('mm-off')) return;
  const ctx = cvsM.getContext('2d');
  const W = cvsM.width, Hc = cvsM.height;
  ctx.clearRect(0, 0, W, Hc);
  const toM = (wx, wz) => [((wx + WORLD_HALF) / (WORLD_HALF * 2)) * W, ((wz + WORLD_HALF) / (WORLD_HALF * 2)) * Hc];

  // 1.38: sade mini harita — ırmaklar (mavi), köprüler (beyaz nokta), sığ geçitler (açık mavi nokta)
  // 1.43: izohips kabartması (bir kez çizilir): vadiler yeşil, tepeler kahverengi
  if (!mmRelief) {
    const N = 160; mmRelief = document.createElement('canvas'); mmRelief.width = mmRelief.height = N;
    const g = mmRelief.getContext('2d'), im = g.createImageData(N, N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = (i + 0.5) / N * WORLD_HALF * 2 - WORLD_HALF, z = (j + 0.5) / N * WORLD_HALF * 2 - WORLD_HALF, m = izoM(x, z), t = clamp((m - 120) / 900, 0, 1), k = (j * N + i) * 4;
      const band = Math.abs(((m / 100) % 1) - 0.5) > 0.45 && m > 150 ? 0.75 : 1; // eş yükselti çizgisi
      let R = (70 + t * 90) * band, G = (105 + t * 20) * band, B = (60 + t * 15) * band, A = 110 + t * 90;
      if (m > PEAK_M) { R = 150; G = 146; B = 140; A = 235; } // yürünemez zirve
      const sv = worldBiome(x, z)[3];
      if (sv > 0.05) { const sk = sv * (0.35 + 0.65 * clamp((m - 420) / 400, 0, 1)) * 0.8; R += (225 - R) * sk; G += (232 - G) * sk; B += (238 - B) * sk; A += (220 - A) * sk; }
      im.data[k] = R; im.data[k + 1] = G; im.data[k + 2] = B; im.data[k + 3] = A;
    }
    g.putImageData(im, 0, 0);
  }
  ctx.imageSmoothingEnabled = true; ctx.drawImage(mmRelief, 0, 0, W, Hc);
  ctx.strokeStyle = 'rgba(86,146,206,.95)'; ctx.lineCap = 'round';
  const msc = W / (WORLD_HALF * 2);
  for (const { pts } of RV.lines) for (let i = 0; i < pts.length - 1; i += 5) {
    const a = pts[i], b = pts[Math.min(i + 5, pts.length - 1)], [x1, y1] = toM(a.x, a.z), [x2, y2] = toM(b.x, b.z);
    ctx.lineWidth = Math.max(1.3, a.w * msc * 1.6); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  for (const c of RV.cross) { const [mx, my] = toM(c.x, c.z); ctx.fillStyle = c.ford ? '#9fd3e0' : '#ffffff'; ctx.beginPath(); ctx.arc(mx, my, c.ford ? 1.5 : 2.1, 0, TAU); ctx.fill(); }
  // Şehir ve kaleler (sahibinin renginde)
  for (const s of SETTLEMENTS) {
    if (s.type === 'village') continue;
    const [mx, my] = toM(s.x, s.z);
    ctx.fillStyle = s.type === 'village' ? (s.raid > 0 ? '#7a4a2a' : '#d8b25a') : ownerCol(s.owner);
    const sz = s.type === 'city' ? 6 : (s.type === 'castle' ? 4.5 : 2.5);
    ctx.fillRect(mx - sz / 2, my - sz / 2, sz, sz);
    if (s.bs) { ctx.strokeStyle = '#fff'; ctx.strokeRect(mx - sz / 2 - 1, my - sz / 2 - 1, sz + 2, sz + 2); }
  }
  // 1.5: kralların oturduğu yerler (altın çerçeve)
  ctx.strokeStyle = '#f6e05e'; ctx.lineWidth = 1.2;
  for (const k of AI_KS) { const s = kingSeat(k); if (!s) continue; const [mx, my] = toM(s.x, s.z); ctx.strokeRect(mx - 5, my - 5, 10, 10); }
  // 1.38: yalnız keşfedilmiş haydut kampları (turuncu çarpı) ve görüş alanındaki kervanlar (sahibinin renginde baklava)
  ctx.lineWidth = 1.6;
  for (const h of worldState.hideouts || []) {
    if (!h.discovered || h.cleared) continue;
    const [mx, my] = toM(h.x, h.z);
    ctx.strokeStyle = '#e07b39'; ctx.beginPath(); ctx.moveTo(mx - 3, my - 3); ctx.lineTo(mx + 3, my + 3); ctx.moveTo(mx + 3, my - 3); ctx.lineTo(mx - 3, my + 3); ctx.stroke();
  }
  ctx.lineWidth = 1;
  for (const c of worldState.caravans || []) {
    const isPl = c.owner >= 0;
    const mk = stMark('cv', c); if (c.dead || (!isPl && !seesMap(c.x, c.z) && !mk)) continue;
    const [mx, my] = toM(c.x, c.z);
    if (mk) mmMark(ctx, mx, my);
    const r = isPl ? 4 : 3;
    ctx.fillStyle = ownerCol(c.k); ctx.strokeStyle = isPl ? '#f6e05e' : '#fff';
    ctx.beginPath(); ctx.moveTo(mx, my - r); ctx.lineTo(mx + r, my); ctx.lineTo(mx, my + r); ctx.lineTo(mx - r, my); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  for (const [, t] of kesList()) { const [mx, my] = toM(t.x, t.z); mmMark(ctx, mx, my); ctx.fillStyle = '#40e0d0'; ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.moveTo(mx, my - 4); ctx.lineTo(mx + 4, my); ctx.lineTo(mx, my + 4); ctx.lineTo(mx - 4, my); ctx.closePath(); ctx.fill(); ctx.stroke(); } // 1.97.0
  // Lord orduları (üçgen)
  for (const L of worldState.lords) {
    if (L.dead || L.inS || !seesMap(L.x, L.z)) continue;
    const [mx, my] = toM(L.x, L.z);
    ctx.fillStyle = ownerCol(L.k);
    ctx.beginPath(); ctx.moveTo(mx, my - 3.5); ctx.lineTo(mx + 3, my + 2.5); ctx.lineTo(mx - 3, my + 2.5); ctx.closePath(); ctx.fill();
  }
  // Haydutlar (pusudakiler görünmez)
  for (const b of worldState.bandits) {
    const mk = stMark('b', b); if (b.dead || b.hid || !(seesMap(b.x, b.z) || mk)) continue;
    const [mx, my] = toM(b.x, b.z);
    if (mk) mmMark(ctx, mx, my);
    ctx.fillStyle = b.hunt ? '#f4f4f0' : '#17171a';
    ctx.strokeStyle = b.hunt ? '#111' : (b.aiState === 'CHASE' ? '#ff4d4d' : (b.aiState === 'FLEE' ? '#f6e05e' : '#cfcfcf')); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(mx, my, 2.3, 0, TAU); ctx.fill(); ctx.stroke();
  }
  // 1.29: görüş alanı ve kameranın baktığı yer
  { const me = worldState.parties[mySlot()];
    if (me) { const [mx, my] = toM(me.x, me.z); ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(mx, my, visR() * msc, 0, TAU); ctx.stroke();
      if (camAt) { const [vx, vy] = toM(camAt.x, camAt.z); ctx.strokeStyle = '#f6e05e'; ctx.strokeRect(vx - 4, vy - 4, 8, 8); }
      // 1.33: pusula — kameranın baktığı yön (ok) ve kuzey (K)
      const c = camT || me, [ax, ay] = toM(c.x, c.z), dx = -Math.sin(worldYaw), dy = -Math.cos(worldYaw), L = 16;
      ctx.strokeStyle = '#f6e05e'; ctx.fillStyle = '#f6e05e'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax + dx * L, ay + dy * L); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ax + dx * (L + 6), ay + dy * (L + 6)); ctx.lineTo(ax + dx * L - dy * 4, ay + dy * L + dx * 4); ctx.lineTo(ax + dx * L + dy * 4, ay + dy * L - dx * 4); ctx.closePath(); ctx.fill(); } }
  { // Kuzey işareti
    ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.beginPath(); ctx.arc(W - 11, 11, 9, 0, TAU); ctx.fill();
    ctx.fillStyle = '#e53e3e'; ctx.beginPath(); ctx.moveTo(W - 11, 3); ctx.lineTo(W - 7, 11); ctx.lineTo(W - 15, 11); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 8px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('K', W - 11, 18); ctx.textAlign = 'left'; }
  // Oyuncular
  for (const p of worldState.parties) {
    const [mx, my] = toM(p.x, p.z);
    ctx.fillStyle = p.slot === 0 ? KINGDOMS[0].c : allyCol;
    ctx.beginPath(); ctx.arc(mx, my, 3.4, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.stroke();
  }
}

function renderWorldMap(elapsed) {
  if (amb) battleAmb(0); // 1.15
  if (humA) walkHum(0); // 1.36.11
  battleDecorGroup.visible = false;
  siegeDecorGroup.visible = false;
  worldDecorGroup.visible = true;
  setWorldView(true);
  const seen = new Set();
  const ms = mySlot();
  const myParty = worldState.parties[ms];
  const cg = camAt || myParty || { x: 0, z: 0 }, cx = cg.x, cz = cg.z;
  const LR = 150 * Math.max(1, worldZoom); // etiketler yalnızca yakındakiler için
  // 1.5: dokunulan lordun yanına varınca konuşma açılır
  if (talkWant && myParty) {
    const L = worldState.lords.find(l => l.id === talkWant);
    if (!L || L.dead || L.inS) talkWant = 0;
    else if (Math.hypot(L.x - myParty.x, L.z - myParty.z) < 9 && !worldState.pending) { talkWant = 0; walkTo(myParty.x, myParty.z); openTalk('L', L.id); }
  }
  // 1.37: kervana varınca kervanbaşıyla konuşma açılır
  if (talkWantC && myParty) {
    const cv = (worldState.caravans || []).find(c => c.id === talkWantC);
    if (!cv || cv.dead) talkWantC = 0;
    else if (Math.hypot(cv.x - myParty.x, cv.z - myParty.z) < 9 && !worldState.pending) { talkWantC = 0; walkTo(myParty.x, myParty.z); openTalk('C', cv.id); }
  }
  // 1.68.0: ödül avcısına varınca konuşma açılır
  if (talkWantH && myParty) {
    const b = worldState.bandits.find(x => x.id === talkWantH);
    if (!b || b.dead) talkWantH = 0;
    else if (Math.hypot(b.x - myParty.x, b.z - myParty.z) < 9 && !worldState.pending) { talkWantH = 0; walkTo(myParty.x, myParty.z); openTalk('H', b.id); }
  }
  const near = (x, z) => Math.hypot(x - cx, z - cz) < LR;

  if (editMode) edLabels(seen); // 1.47: düzenleme modunda etiketleri düzenleyici çizer
  else for (const s of SETTLEMENTS) {
    if (!near(s.x, s.z)) continue;
    const k = 'settle' + s.id;
    seen.add(k);
    const icon = s.type === 'city' ? '🏛️' : (s.type === 'castle' ? '🏰' : '🏡');
    const col = ownerCol(s.owner); // 1.87.0: köyler de ülkesinin renginde; savaşta olunan yer kırmızı zeminli
    const hos = s.owner !== 0 && hostileToPlayer(s.owner, ms) ? 1 : 0, war = '<span style="color:var(--kir)">⚔️ Savaşta</span>';
    let sub;
    if (s.type === 'village') {
      const st = vilSeat(s);
      sub = (hos ? war + ' · ' : '') + (s.raid > 0 ? '<span style="color:var(--kir)">🔥 Yağmalandı</span>' : `${s.stock}/${s.maxStock} gönüllü`) + (s.fief ? ` · 🌾 ${names[s.fief - 1]}` : '')
        + (st ? `<br><span>${st.type === 'city' ? '🏛️' : '🏰'} ${st.name} · ${KINGDOMS[s.owner].n}</span>` : '');
    }
    else {
      sub = `${KINGDOMS[s.owner].n}` + (s.fief ? ` · 🌾 ${names[s.fief - 1]}` : '') + (s.bs ? ' <span style="color:var(--kir)">⚔️ Kuşatmada</span>' : (hos ? ' · ' + war : ''));
    }
    const hOff = s.type === 'city' ? 15.0 : (s.type === 'castle' ? 13.0 : 3.6); // 1.24: etiket sancağın üstünde
    const ins = worldState.parties.filter(p => p.inS === s.id + 1).map(p => names[p.slot]).concat(worldState.lords.filter(l => !l.dead && l.inS === s.id + 1).map(l => l.n));
    if (ins.length) sub += `<br>🏠 ${ins.join(', ')}`;
    const kk = s.type !== 'village' ? kingAt(s) : 0;
    if (kk) sub += `<br><span style="color:var(--sari)">👑 ${KINGS[kk].n}</span>`;
    projectWorldLabel(k, s.x, HW(s.x, s.z) + hOff, s.z, `<b class="wn${hos ? ' wd' : ''}"${hos ? '' : ` style="color:${txCol(col)}"`}>${icon} ${s.name}</b><br><small>${sub}</small>`, col, hos ? 'wst whos' : 'wst');
  }

  for (const p of worldState.parties) {
    if (p.slot === 1 && mode === 'solo') continue; // 1.82.0: tek kişilikte ikinci birlik yok
    if (p.inS) continue; // 1.4: yerleşkede konaklayan birlik haritada görünmez
    const k = 'wp' + p.slot;
    seen.add(k);
    const arm = /^a[23]$/.test((PL(p.slot).eq || {}).a) ? 1 : 0;
    const pawn = getView(k, () => makeMapPawn(p.slot === 0 ? mat.team[0] : mat.ally2, flagMat(0), p.slot ? 3 : 1, arm), arm);
    const y = HWs(p.x, p.z);
    pawn.position.set(p.x, y + pawnGait(pawn, p.x, p.z), p.z);
    pawn.rotation.y = p.yaw;
    const total = partyCount(p);
    const pow = calcRosterPower(p.roster, moraleOf(p.slot));
    const captive = PL(p.slot).captive > 0;
    pawn.visible = !captive;
    const merc = PL(p.slot).merc ? ` <small>📜</small>` : '';
    const title = (p.slot === 0 ? names[0] : names[1]) + merc; // 1.87.0: yalnız ad
    const col = p.slot === 0 ? KINGDOMS[0].c : allyCol;
    projectWorldLabel(k, p.x, y + 4.2, p.z, captive ? `<b class="wn">${title}</b><br><small style="color:var(--kir)">⛓️ Esir · ${gunTxt(PL(p.slot).captive)}</small>` : `<b class="wn">${title}</b> <span class="wi">👥 ${total} ⚡ ${pow}</span>`, col);
  }

  const LST = { army: '🚩 Orduda', siege: '🔥 Kuşatıyor', raid: '🔥 Yağmalıyor', march: '➡️ Seferde', flee: '🏃 Çekiliyor', home: '🏠 Dönüyor' };
  for (const L of worldState.lords) {
    if (L.dead || L.inS || !seesMap(L.x, L.z)) continue;
    const k = 'wl' + L.id;
    seen.add(k);
    const asi = L.cu && isTk(L.npc) && rbAl(), pawn = getView(k, () => { const g = asi ? makeMapPawn(mat.roofK[RB], flagMat(RB), L.id) : L.cu ? makeMapPawn(L.cu === 2 ? mat.ally2 : mat.team[0], flagMat(0), L.id) : makeMapPawn(mat.roofK[L.k] || mat.roofRed, flagMat(L.k), L.id); g.scale.setScalar(L.cu ? 1 : 1.25); return g; }, 'k' + L.k + (L.cu ? 'c' + L.cu : '') + (asi ? 't' : '')); // 1.81.0: krallık değiştirince rengi de değişir
    const y = HWs(L.x, L.z);
    pawn.position.set(L.x, y + pawnGait(pawn, L.x, L.z), L.z);
    pawn.rotation.y = L.yaw || 0;
    if (!near(L.x, L.z)) continue;
    const hostile = hostileLord(L, ms);
    const st = L.st === 'chase' ? (hostile ? '<span style="color:var(--kir)">⚔️ Kovalıyor</span>' : '⚔️ Takipte') : (L.st === 'army' && campOf(L) ? '🚩 Kral seferinde' : LST[L.st] || '');
    const cnt = L.count !== undefined ? L.count : partyCount(L);
    seen.add(k + 'L');
    if (L.cu) { projectWorldLabel(k + 'L', L.x, y + 4.2, L.z, `<b class="wn">${asi ? '👑' : npcDef(L.npc).P.ic} ${L.n}</b> <span class="wi">👥 ${cnt} ⚡ ${L.power}</span>${mode === 'solo' && L.co === 'with' ? '' : `<br><small>${mode === 'solo' ? '' : names[L.cu - 1] + ' yoldaşı · '}${CU_ORD[L.co] ? CU_ORD[L.co][0] + ' ' + CU_ORD[L.co][2] : ''}</small>`}`, asi ? ownerCol(RB) : L.cu === 2 ? allyCol : KINGDOMS[0].c); continue; } // 1.83.0
    projectWorldLabel(k + 'L', L.x, y + 5.2, L.z,
      `<b class="wn${hostile ? ' wd' : ''}">🛡️ ${L.n}</b> <span class="wi">👥 ${cnt} ⚡ ${L.power}</span>${izciTxt(L)}<br><small>${KINGDOMS[L.k].n}${hostile ? ' · <span style="color:var(--kir)">Düşman</span>' : ''}${st ? ' · ' + st : ''}</small>`,
      hostile ? '#fc8181' : ownerCol(L.k));
  }

  for (const b of worldState.bandits) {
    const mk = stMark('b', b); if (b.dead || b.hid || !(seesMap(b.x, b.z) || mk)) continue;
    const k = 'wb' + b.id;
    seen.add(k);
    const pawn = getView(k, () => makeMapPawn(b.hunt ? mat.hunter : mat.bandit, flagMat(b.hunt ? 'h' : 'b'), b.id + 2));
    const y = HWs(b.x, b.z);
    pawn.rotation.y = pawnFace(pawn, b.x, b.z, b.ang || 0); pawnMark(pawn, mk);
    pawn.position.set(b.x, y + pawnGait(pawn, b.x, b.z), b.z);
    if (!near(b.x, b.z)) continue;
    const total = b.count !== undefined ? b.count : partyCount(b);
    const stateTag = b.aiState === 'HUNT' ? '<span style="color:var(--sari)">🎯 Çete avında</span>' : b.aiState === 'CHASE'
      ? '<span style="color:var(--kir)">⚔️ KOVALIYOR!</span>'
      : (b.aiState === 'FLEE' ? '<span style="color:var(--sari)">🏃 KAÇIYOR!</span>' : (b.aiState === 'RAID' ? '<span style="color:var(--tur)">🔥 Köy basacak</span>' : b.aiState === 'KAMP' ? '<span style="color:var(--cyan)">' + (b.id >= GV_ID.yh ? '📖 Yan hikâye' : '⛓️ Kaçırılan burada') + '</span>' : ''));
    seen.add(k + 'L');
    projectWorldLabel(
      k + 'L', b.x, y + 4.3, b.z,
      `<b class="wn${b.hunt ? '' : ' wd'}"${mk ? ' style="color:var(--cyan)"' : ''}>${b.hunt ? '🎯' : '💀'} ${b.name}</b> <span class="wi">👥 ${total} ⚡ ${b.power}</span>${izciTxt(b)}${b.hunt ? '<br><small>Ödül avcıları · tarafsız</small>' : ''}${stateTag ? '<br>' + stateTag : ''}`,
      mk ? ST_COL : b.hunt ? '#f1efe8' : b.aiState === 'CHASE' ? '#fc8181' : (b.aiState === 'FLEE' ? '#f6e05e' : '#9a9a9a')
    );
  }
  kesRender(seen, near); // 1.97.0: eşlik edilen kervan
  // 1.37: ticaret kervanları (yük arabası + atlı muhafız)
  for (const cv of worldState.caravans || []) {
    const isPl = cv.owner >= 0;
    const mk = stMark('cv', cv); if (cv.dead || (!isPl && !seesMap(cv.x, cv.z) && !mk)) continue;
    const k = 'wc' + cv.id + '_' + cv.k; // sahibi değişince sancağı da değişir
    seen.add(k);
    const pawn = getView(k, () => makeCaravanPawn(cv.k));
    const y = HWs(cv.x, cv.z);
    pawn.position.set(cv.x, y + pawnGait(pawn, cv.x, cv.z) * 0.5, cv.z);
    pawn.rotation.y = cv.yaw || 0; pawnMark(pawn, mk);
    if (!near(cv.x, cv.z)) continue;
    const hostile = !isPl && hostileToPlayer(cv.k, ms), dest = SETTLEMENTS.find(s => s.id === cv.toId);
    const cnt = cv.count !== undefined ? cv.count : partyCount(cv);
    seen.add(k + 'L');
    const sub = isPl
      ? `${cv.atk ? '<span style="color:var(--kir)">⚠️ Saldırı altında!</span>' : cv.wait ? '⏳ Bekliyor' : (dest ? '➡️ ' + dest.name : '')} · ${caravanCargoText(cv)} · 💰${cv.cap || 0}`
      : `${KINGDOMS[cv.k].n}${hostile ? ' · <span style="color:var(--kir)">Düşman</span>' : ''}${dest ? ' · ➡️ ' + dest.name : ''} · 💰${cv.goods || 0}`;
    projectWorldLabel(k + 'L', cv.x, y + 4.0, cv.z,
      `<b class="wn${hostile ? ' wd' : ''}"${mk ? ' style="color:var(--cyan)"' : ''}>🐫 ${cv.name}</b> <span class="wi">👥 ${cnt} ⚡ ${cv.power}</span><br><small>${sub}</small>`,
      hostile || cv.atk ? '#fc8181' : mk ? ST_COL : ownerCol(cv.k));
  }
  // 1.37: haydut sığınakları (kazıklı çit, çadır, kamp ateşi) — yer olduğu için sis altında da görünür
  for (const h of worldState.hideouts || []) {
    if (!h.discovered || h.cleared || Math.hypot(h.x - cx, h.z - cz) > 420) continue;
    const k = 'ho' + h.id + '_' + Math.round(h.x) + '_' + Math.round(h.z); // kamp yer değiştirince yeni görünüm
    seen.add(k);
    const g = getView(k, () => makeHideoutView(h)); // 1.47.11: Blender modeli (yoksa eski çizim)
    g.position.set(h.x, g.userData.y0 ?? HW(h.x, h.z), h.z);
    if (g.userData.fire) g.userData.fire.scale.set(1, 0.8 + 0.35 * Math.abs(Math.sin(elapsed * 9 + h.id)), 1);
    if (!near(h.x, h.z)) continue;
    const cnt = h.count !== undefined ? h.count : partyCount(h);
    seen.add(k + 'L');
    projectWorldLabel(k + 'L', h.x, HW(h.x, h.z) + 4.6, h.z,
      `<b class="wn wd">🔥 ${h.name}</b> <span class="wi">👥 ${cnt} ⚡ ${h.power}</span><br><small>Haydut kampı · dokun: baskın</small>`, '#c0753e');
  }

  // 1.38.5: kuşatılan kale ve şehirlerin yanında ordugâh (yalnız görünüm)
  for (const s of SETTLEMENTS) {
    if (s.type === 'village' || Math.hypot(s.x - cx, s.z - cz) > 420) continue;
    if (!(s.bs || s.bld || worldState.parties.some(p => p.stv === s.id + 1))) continue;
    let px = s.x, pz = s.z + 14;
    for (const [dx, dz] of [[0, 14], [14, 0], [-14, 0], [0, -14]]) if (!wet(s.x + dx, s.z + dz)) { px = s.x + dx; pz = s.z + dz; break; }
    const k = 'sc' + s.id;
    seen.add(k);
    const g = getView(k, () => { clearTreesAt(px, pz, 8); return makeSiegeCampMesh(); });
    g.position.set(px, HW(px, pz), pz);
    if (g.userData.fire) g.userData.fire.scale.set(1, 0.8 + 0.35 * Math.abs(Math.sin(elapsed * 9 + s.id)), 1);
  }

  for (const [k, v] of views) if (!seen.has(k)) { scene.remove(v); v.userData.skel?.dispose(); if (v.userData.trail) { v.userData.trail.owner = null; v.userData.trail.m.visible = false; } views.delete(k); }
  for (const [k, el] of labelEls) if (!seen.has(k)) { el.remove(); labelEls.delete(k); }

  if (myParty) {
    const gx = mode === 'client' ? (myParty.goalX ?? myParty.x) : myParty.tx;
    const gz = mode === 'client' ? (myParty.goalZ ?? myParty.z) : myParty.tz;
    worldTargetRing.position.set(gx, HW(gx, gz) + 0.18, gz);
    worldTargetRing.rotation.z = elapsed * 1.6;
  }

  const nearSettle = panelSettle(); // 1.40: yalnız girişine varılan (ya da içinde konaklanan) yerleşke
  updateSettlementPanel(nearSettle);
  renderMinimap();
}

function renderBattlefield(ulist, hmap, arlist, dt) {
  setWorldView(false);
  battleDecorGroup.visible = !siegeState.active && !BF.koy;
  siegeDecorGroup.visible = siegeState.active;
  for (const m of fieldScatter) m.visible = !siegeState.active && !BF.koy;
  if (!siegeState.active && (BF.koy || koyGroup)) koySync(dt); // 1.97.0: köyün içinde savaş
  worldDecorGroup.visible = false;
  $('worldLabels').innerHTML = '';
  labelEls.clear();

  if (siegeState.active) {
    const S = siegeState;
    siegeDecorGroup.scale.z = S.sw || 1; // savunmada sahne aynalanır
    mat.sgAcc.color.copy(mat.team[S.at ? 1 : 0].color); // 1.78.0
    if (siegeGateMesh) siegeGateMesh.visible = !S.gateBroken;
    if (siegeRamMesh) { siegeRamMesh.visible = S.meth === 'ram'; siegeRamMesh.position.set(0, 0, S.ramZ); }
    if (siegeLadders) siegeLadders.visible = S.meth === 'lad';
    if (siegeTower) {
      siegeTower.visible = S.meth === 'tow'; if (towGapMerlon) towGapMerlon.visible = S.meth !== 'tow'; siegeTower.position.set(S.towX ?? -14, 0, S.towZ || 0);
      { const tw = S.meth === 'tow'; for (const m of SG_GAPS) m.visible = !tw || !S.towOn; if (towBreak) towBreak.visible = tw && !!S.towOn; } // 1.78.0: köprü inerken mazgalı kırar
      const br = siegeTower.userData.br, want = S.towOn ? 0 : -Math.PI / 2; br.rotation.x += (want - br.rotation.x) * Math.min(1, dt * 3);
    }
    if (siegeCat) siegeCat.visible = S.meth === 'cat';
    animSiegeRam(dt); animSiegeCat(dt); animGrilles(dt); // 1.36.6
    animSiegeWeapons(dt); // 1.36.9
    syncWalkVenues(dt, ulist); // 1.36.10: gezinti mekânları, meşale, duman
    animSeyirci(dt, ulist); // 1.73.0: arena seyircisi
    innSync(); // 1.50.0: han içi
    koySync(dt); // 1.86.0: köy gezintisi (şehir sahnesi gizlenir, köy kurulur)
    if (breachSeg) { breachSeg.visible = !S.brOpen; breachRubble.visible = !!S.brOpen; }
    if (wallSetC) { const c = S.inner === 1; wallSetC.visible = !c; wallSetT.visible = c; const ig = (c ? wallSetT : wallSetC).userData.ig; if (ig) ig.visible = !S.igOpen; }
    if (kuleGroup) kuleGroup.visible = !!S.kule;
    if (siegeWorks) siegeWorks.visible = !S.walk;
  }
  // 1.6: mancınık taşları (görsel)
  for (let i = catStones.length - 1; i >= 0; i--) {
    const c = catStones[i]; c.t += dt / 1.3;
    const k = Math.min(1, c.t);
    c.m.position.set(lerp(c.x0, c.x1, k), lerp(c.y0 ?? 2.5, 3.5, k) + Math.sin(k * Math.PI) * 14, lerp(c.z0, c.z1, k));
    c.m.rotation.x += dt * 6; c.m.rotation.z += dt * 4;
    if (c.t >= 1) { burst('d', c.x1, 3.5, c.z1, 24); sfx('ram', c.x1, c.z1); shakeT = Math.max(shakeT, 0.15); scene.remove(c.m); catStones.splice(i, 1); }
  }

  const seen = new Set();
  for (const h of hmap.values()) {
    const key = 'h' + h.id; seen.add(key);
    const root = getView(key, () => makeHorse(h.ci, h.team, h.owner, h.tier || 1));
    root.position.set(h.x, H(h.x, h.z), h.z); root.rotation.order = 'YXZ'; root.rotation.y = h.yaw;
    const d = root.userData, sp = Math.abs(h.speed || 0);
    if (h.dead) {
      // 1.1: ölen at yan yatar
      if (d.at2) at2Lod(d);
      d.fall = Math.min(1, (d.fall || 0) + dt * 2.2);
      root.rotation.z = smooth(d.fall) * Math.PI / 2; root.position.y -= smooth(d.fall) * 0.5;
      d.legs.forEach(l => l.rotation.x = 0.3);
      continue;
    }
    if (d.fall) { d.fall = 0; root.rotation.z = 0; }
    // 1.13: yürüyüşte çapraz adım, hızlanınca dörtnala (ön ve arka bacak çiftleri, gövde öne arkaya sallanır);
    // bacak öne giderken diz bükülür. Ani duruşta (mızrak duvarı) at şaha kalkar.
    const gal = clamp((sp - 5) / 3, 0, 1);
    d.ph += dt * (2 + sp * (1.1 - gal * 0.25)); const amp = Math.min(0.75, sp * 0.09) * (1 + gal * 0.2);
    const offW = [0, Math.PI, Math.PI, 0], offG = [0, 0.5, Math.PI + 0.2, Math.PI + 0.75];
    // 1.15: her toynak yere vurduğunda ses; hızlı giden atın arkasından toz kalkar
    const near = root.position.distanceToSquared(camera.position) < 1600;
    d.legs.forEach((l, i) => {
      const o = lerp(offW[i], offG[i], gal), a = d.ph + o;
      const sa = Math.sin(a), pv = d.ps?.[i] ?? sa;
      if (near && sp > 1 && pv < 0 && sa >= 0) { sfx('hoof', h.x, h.z, 0.35 + gal * 0.4); if (sp > 5 && i >= 2 && BF.w !== 'yagmur' && !bfWater(h.x, h.z)) dustAt(h.x - Math.sin(h.yaw) * 0.8, h.z - Math.cos(h.yaw) * 0.8); }
      (d.ps || (d.ps = []))[i] = sa;
      l.rotation.x = Math.sin(a) * amp;
      d.knees[i].rotation.x = (i < 2 ? 1 : -0.7) * Math.max(0, Math.cos(a)) * Math.min(1.1, amp * 1.8);
    });
    if (d.at2) at2Anim(d, h, dt, sp, gal);
    if (d.lsp !== undefined && d.lsp - sp > 3.5 && !d.rear) d.rear = 0.001;
    d.lsp = sp;
    let pitch = Math.sin(d.ph * 1) * 0.055 * gal, lift = Math.abs(Math.sin(d.ph)) * Math.min(0.12, sp * 0.012);
    if (d.rear) {
      d.rear += dt; const k = Math.sin(Math.min(1, d.rear / 1.1) * Math.PI), th = -0.72 * k;
      pitch = th; lift = 0; // arka toynakların üstünde döner
      root.position.x += Math.sin(h.yaw) * (-0.7 + 0.7 * Math.cos(th)); root.position.z += Math.cos(h.yaw) * (-0.7 + 0.7 * Math.cos(th));
      root.position.y += -0.7 * Math.sin(th);
      d.legs[0].rotation.x = d.legs[1].rotation.x = -0.9 * k; d.knees[0].rotation.x = d.knees[1].rotation.x = 1.2 * k;
      if (d.rear > 1.1) d.rear = 0;
    }
    let roll = 0;
    if (d.fl) { // 1.16: vurulan at yana savrulur, başını kaldırır
      d.fl += dt; const k = Math.sin(Math.min(1, d.fl / 0.45) * Math.PI);
      if (!d.rear) pitch -= 0.13 * k; roll = 0.12 * k * d.flS; lift += 0.06 * k;
      if (d.fl > 0.45) d.fl = 0;
    }
    root.rotation.x = pitch; root.rotation.z = roll;
    root.position.y += lift;
    root.updateMatrixWorld();
  }

  for (const u of ulist) {
    if (u.fled) continue; // 1.3: savaş alanından kaçan asker sahneden çıkar
    const key = 'u' + u.id; seen.add(key);
    const pLk = u.player >= 0 ? plLook(u.player) : u.cmp ? cmpLook(u.cmp - 1) : null; // 1.82.0: yoldaş üstündekilerle görünür
    if (pLk && u.arena) { if (siegeState.arena && siegeState.arena.sub === 'talim') pLk.wk = 'w1'; pLk.k = pLk.k || 'k1'; } // 1.76.0: arena tahta kalkanı ödünç verir
    const root = getView(key, () => {
      AS.kara = u.inn && u.troopKey === 'inf3' ? 2 : 0; // 1.81.0: handaki paralı asker koyu deri giyer
      const sp = salSpec(u), r = sp ? salSoldier(sp) : makeSoldier(u.team, !!pLk, u.owner, u.troopKey, u.cmp ? cmpSeed(u.cmp - 1) : u.id, pLk ? pLk.wk : '', !pLk && u.team === 0 ? walkKingdom : 0, pLk); AS.kara = 0;
      if (u.player >= 0 && u.id !== myId) r.add(nameSprite(names[u.player] || 'Müttefik'));
      else if (u.boss) { r.add(nameSprite('👑 ' + (u.bossName || bossName || 'Komutan'))); r.scale.setScalar(1.08); }
      else if (u.cmp) r.add(nameSprite(cmpTag(u))); // 1.57.0: yoldaşın adı başının üstünde
      const tg = innTag(u); if (tg) { const s = nameSprite(tg); s.position.y = u.sit ? 1.95 : 2.25; s.scale.multiplyScalar(0.75); r.add(s); r.userData.nt = s; } // 1.50.0
      return r;
    }, pLk ? pLk.w + pLk.k + pLk.a + pLk.b + pLk.wk : undefined);
    if (siegeState.walk) { root.visible = innSeen(u) && !(innView && u.id !== myId && Math.hypot(u.x - camera.position.x, u.z - camera.position.z) < 0.8); if (!root.visible) continue; } // 1.50.0: içerisi ve dışarısı birbirini görmez
    const v = root.userData;
    if (v.nt && innView && innD === IN_S) v.nt.visible = salTagOn(u); // kalabalık salonda uzaktaki adlar gizlenir
    if (u.carry && !v.sack) { v.sack = mesh(SPH(0.3), mat.thatch, 0, 1.52, -0.3); v.sack.scale.set(1.15, 0.8, 1.35); if (v.yn) { v.sack.scale.set(0.8, 0.95, 0.62); v.sack.position.set(0, 1.3, -0.26); } root.add(v.sack); } // 1.36.10: hamalın sırtındaki çuval
    let x = u.x, z = u.z, y = H(x, z) + (u.yOffset || 0), yaw = u.yaw;
    if (u.mounted) {
      const h = hmap.get(u.horse);
      if (h) {
        x = h.x; z = h.z; yaw = h.yaw;
        y = H(x, z) + 0.97 + Math.abs(Math.sin(views.get('h' + h.id)?.userData.ph || 0)) * Math.min(0.12, (h.speed || 0) * 0.012);
        const hv = views.get('h' + h.id);
        if (hv) { _tp.set(0, 0.97, 0); hv.localToWorld(_tp); x = _tp.x; y = _tp.y; z = _tp.z; v.hPitch = hv.rotation.x; } // 1.13
      }
    }
    // 1.16: yere yıkılma — hızla sırtüstü düşer, ağır ağır kalkar
    const kdOn = !u.dead && !u.mounted && (u.kd || u.kdT > 0);
    v.kdS = kdOn ? Math.min(1, (v.kdS || 0) + dt * 6) : Math.max(0, (v.kdS || 0) - dt * 1.8);
    root.position.set(x, y, z); root.rotation.order = 'YXZ'; root.rotation.set(u.mounted && !u.dead ? (v.hPitch || 0) : -1.38 * Math.sin(v.kdS * Math.PI / 2), yaw, 0);
    if (v.lx !== null) {
      const mx = x - v.lx, mz = z - v.lz, s = Math.hypot(mx, mz) / Math.max(dt, 1e-3); v.spd = lerp(v.spd, s, Math.min(1, dt * 8));
      if (s > 0.3) { const a = angDiff(Math.atan2(mx, mz), yaw); v.mvA = v.mvA === undefined ? a : v.mvA + angDiff(a, v.mvA) * Math.min(1, dt * 10); } // 1.12: hareket yönü
    }
    v.lx = x; v.lz = z; v.walk += dt * (v.spd * 2.0 + Math.min(1, v.spd * 2) * 2.4);
    if (v.lod) asLod(v);
    poseSoldier(v, u, dt, yaw); // 1.11: eklemli poz (atta yay her yöne döner)
    if (u.atk && u.atk !== 6 && !u.rangedMode && !u.dead) swordTrail(v, u, root);
  }

  trailsFade();
  { let n = 0; for (const u of ulist) if (!u.dead && (u.atk || u.block) && Math.abs(u.x - camera.position.x) + Math.abs(u.z - camera.position.z) < 40) n++; battleAmb(n); sesBoru(); } // 1.15
  { // 1.36.11: gezintide hafif insan uğultusu (yakındaki halk sayısına göre biraz artar); gezinti dışında kapanır
    let hv = 0;
    if (false && siegeState.walk && siegeState.active) { // 1.47.14: şehir uğultusu kaldırıldı (gürültü gibi duyuluyordu)
      const mu = ulist.find(u => u.id === myId); let c = 0;
      for (const u of ulist) if (!u.dead && (u.troopKey || '').startsWith('civ') && (!mu || Math.abs(u.x - mu.x) + Math.abs(u.z - mu.z) < 24)) c++;
      hv = (SG.city ? 0.032 : 0.02) + Math.min(0.026, c * 0.004);
    }
    if (hv || humA) walkHum(hv);
  }
  for (const ar of arlist) {
    const key = 'ar' + ar.id; seen.add(key);
    const m = getView(key, () => { const g = makeArrowMesh(); if (ar.bolt) g.scale.set(2.6, 2.6, 2.1); return g; }); // 1.36.9: balista cıriti
    m.position.set(ar.x, ar.y, ar.z);
    if (!ar.stuck && Math.hypot(ar.vx, ar.vy, ar.vz) > 0.1) m.lookAt(ar.x + ar.vx, ar.y + ar.vy, ar.z + ar.vz);
  }

  for (const [k, v] of views) if (!seen.has(k)) { scene.remove(v); v.userData.skel?.dispose(); if (v.userData.trail) { v.userData.trail.owner = null; v.userData.trail.m.visible = false; } views.delete(k); }
}

