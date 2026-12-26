// ---------- 2.0.0: SALON — ŞEHRİN VE KALENİN İÇ HİSARINDAKİ BÜYÜK ODA ----------
// Hanla aynı iç mekân kodunu kullanır (11b); buradaki IN_S yalnız salonun tarifidir. Yeri iç hisarın 60 m altındadır (han 30 m).
// Model: assets/Salon_Ici.glb (kaynağı blender/salon-ici.py). Orta nokta (0,0), kapı +z, taht −z duvarında; x ±6, z ±10.
// İçeride: tahtta kral ya da yerin beyi, o an orada kalan lordlar, kâhya, saray halkı. Divan toplanınca lordlar tahtın önünde durur.
const SAL_SEATS = [];
for (const s of [-1, 1]) for (const q of [-1, 1]) for (let k = 0; k < 5; k++) SAL_SEATS.push([s * 3.2 + q * 0.8, 1 - (k - 2) * 1.2, q < 0 ? Math.PI / 2 : -Math.PI / 2, s < 0 ? 1 : 2]);
SAL_SEATS.push([0, -8.62, 0, 3, 1.05], [-1.8, -8.72, 0, 3, 0.9], [1.8, -8.72, 0, 3, 0.9]); // taht ve yanındaki iki koltuk (son sayı: kalkınca kaç metre öne çıkar)
const SAL_TAHT = 20;
const SAL_ORD = SAL_SEATS.map((_, k) => k).slice(0, 20).sort((a, b) => SAL_SEATS[a][1] - SAL_SEATS[b][1] || Math.abs(SAL_SEATS[b][0]) - Math.abs(SAL_SEATS[a][0]) || a - b); // tahta yakın yerler önce dolar
const SAL_OBS = [
  [-4.16, -2.24, -2.23, 4.23, 0], [2.24, 4.16, -2.23, 4.23, 0],                         // masalar ve sıraları
  [5.05, 6.05, -5.63, -2.77, 6], [-4.98, -4.41, -7.59, -7.01, 1.1], [4.41, 4.98, -7.59, -7.01, 1.1], // ocak, mangallar
  [-0.65, 0.65, -9.17, -8.15, 2.6], [-2.2, -1.4, -9.15, -8.38, 1.7], [1.4, 2.2, -9.15, -8.38, 1.7],  // taht, koltuklar
  [-5.94, -5.26, 6.57, 9.03, 1.3], [5.21, 5.95, 7.78, 9.34, 1.4], [-3.08, -2.26, 9.13, 9.77, 1.9], [2.33, 3.16, 9.13, 9.77, 1.9], // büfe, fıçılar, zırhlar
  ...[-6, -2, 2, 6].flatMap(z => [[-6, -5.56, z - 0.48, z + 0.48, 6], [5.56, 6, z - 0.48, z + 0.48, 6]]) // duvar payandaları
];
const IN_S = {
  id: 'salon', y: -60, room: [5.65, 9.62], cam: [5.8, 9.8, 3.35], seats: SAL_SEATS, obs: SAL_OBS, at: [0, 6.8], door: [0, 9.62], mdl: 'Salon_Ici',
  fl: (x, z) => Math.abs(x) < 3.8 && z < -6.4 ? z < -6.8 ? 0.36 : 0.18 : 0, // tahtın kürsüsü ve basamağı
  walk: [[0, 5.2], [1.3, 2.4], [1.3, -1.6], [0, -3.2], [-1.3, -1], [-1.3, 3.2]]
};
const salIn = u => !!u && (u.yOffset || 0) < -45;
const SAL_VEN = { kahya: { id: 'kahya', ic: '🗝️', n: 'Salon' }, ziyafet: { id: 'ziyafet', ic: '🍷', n: 'Ziyafet' } }; // salonda konuşulan kâhya ve ziyafet hazırlığı (ekranı 17d)

// Gezintideki kapısı: iç hisarın merdiveninin önü
function salVenue(city) {
  const o = (SG.obs || []).find(q => q[4] === 'keep'); if (!o) return null;
  const r = o[7] || 0, big = KEEP_MODEL && sgKeepKey(city) === 'Castle_Keep_Grand' && o[8] !== undefined, x = big ? o[8] : o[0], z = big ? o[9] : o[1], d = big ? 17.4 : (r % Math.PI ? o[2] : o[3]) + 3.4;
  return { id: 'salon', n: 'İç Hisar · Salon', ic: '🏰', x: o[0], z: o[1], hx: o[2], hz: o[3], ex: x - Math.sin(r) * d, ez: z - Math.cos(r) * d };
}
// Oyuncunun içinde bulunduğu yer ve salonda olup olmadığı (misafirde de çalışır)
const salS = slot => { const p = worldState.parties[slot]; return p && p.inS ? setlOf(p.inS - 1) : setlOf((worldState.activeEncounter || {}).targetId); };
const salHas = slot => gameState === 'battle' && !!siegeState.walk && (mode === 'client' ? slot === mySlot() && salIn(myUnitNow()) : units.some(u => u.player === slot && !u.dead && salIn(u)));
const SAL_NO = /^(attack|march|tribute|threat|@don)$/; // salonda kılıç çekilmez, ordu işi konuşulmaz
const salTalkOk = (slot, kd, a) => (kd === 'K' || kd === 'L' || kd === 'E' || kd === 'T') && !SAL_NO.test(a) && salHas(slot);
const salSeatOk = (slot, k) => k < SAL_TAHT || (s => !!s && ownPlace(slot, s))(salS(slot)); // tahta yalnız yerin sahibi oturur

// ---- Divan burada toplanır ----
const salDvnK = s => !s || !isSeat(s) ? -1 : s.owner > 0 ? s.owner <= K_MAX && kingSeat(s.owner) === s ? s.owner : -1 : realmReal() ? 0 : -1; // -1: burada divan olmaz
const salDvn = s => { const k = salDvnK(s), S = k >= 0 && worldState.dvn && worldState.dvn.s ? worldState.dvn.s[k] : 0; return S && S.ph !== 'son' ? S : 0; };
const dvnHere = (slot, k) => salHas(slot) && salDvnK(salS(slot)) === k; // oyunu salonda kullanan bir oy fazla sayılır

// ---- Salondakiler ----
// Yer değiştirmez liste: { sk: kişi, key: birim türü, p: [x, z, yön], sit: oturduğu yer + 1, iw: gezen }. key: krl<krallık>, lrd<lord>, vkl<lord> (vekil), idd<krallık> (taht iddiacısı), slk (kâhya)
function salWho(s) {
  const W = worldState, out = [], F = zyAt(s), feast = F && F.ph === 'var', S = salDvn(s), bos = SAL_ORD.slice(), r = rng(s.id * 13 + (W.day || 0) * 7 + 3);
  const at = (sk, key, x, z, yaw, o = {}) => out.push({ sk, key, p: [x, z, yaw], ...o });
  const otur = (sk, key, k = bos.shift()) => { if (k === undefined) return false; const q = SAL_SEATS[k]; at(sk, key, q[0], q[1], q[2], { sit: k + 1 }); return true; };
  at('m1', 'inf4', -3.3, -5.9, 0); at('m2', 'inf4', 3.3, -5.9, 0); at('kah', 'slk', 1.9, 6.2, -2.2);
  const k = kingAt(s), B = k ? null : plcLord(s), here = W.lords.filter(L => L.inS === s.id + 1 && !L.dead && !L.pr && !L.cu && !isNemesis(L)).sort((a, b) => a.id - b.id);
  if (k) otur('krl' + k, 'krl' + k, SAL_TAHT);
  else if (B && here.includes(B)) { otur('lrd' + B.id, 'lrd' + B.id, SAL_TAHT); here.splice(here.indexOf(B), 1); }
  for (const q of tksAt(s)) otur('idd' + q, 'idd' + q); // 2.1.0: taht iddiacısı tahta yakın masada oturur
  if (S) { // divan: krallığın lordları iki sıra durur; uzaktaki lordun yerine vekili gelir
    const L = dvnLords(S.k).filter(q => q !== B || !here.includes(q)).sort((a, b) => dvnW(b) - dvnW(a) || a.id - b.id).filter(q => !out.some(o => o.sk === 'lrd' + q.id)).slice(0, 10);
    L.forEach((q, i) => { const sg = i % 2 ? 1 : -1, z = -5.65 + Math.floor(i / 2) * 0.7, in_ = here.includes(q); if (in_) here.splice(here.indexOf(q), 1); at((in_ ? 'lrd' : 'vkl') + q.id, (in_ ? 'lrd' : 'vkl') + q.id, sg * 2.2, z, -sg * Math.PI / 2); });
  }
  here.forEach((L, i) => { if (i < 13) otur('lrd' + L.id, 'lrd' + L.id); else { const n = i - 13, sg = n % 2 ? 1 : -1; at('lrd' + L.id, 'lrd' + L.id, sg * 1.6, -5.2 + Math.floor(n / 2) * 0.9, -sg * Math.PI / 2); } });
  const n = Math.min(feast ? 5 : 3, Math.max(0, bos.length - 5)); // saray halkı; masalarda hep boş yer kalır
  for (let i = 0; i < n; i++) otur('hlk' + i, r() < 0.5 ? 'civf' : 'civ', bos.splice(Math.floor(r() * bos.length), 1)[0]);
  if (feast) { at('sv1', 'civ', 0, 5.2, 0, { iw: 0 }); at('sv2', 'civf', 0, -3.2, 0, { iw: 3 }); } // sofraya yemek taşıyanlar
  return out;
}
function salSync() { // her saniye: gelen gideni salona yansıtır
  const s = salS(units.some(u => u.player === 0 && salIn(u)) ? 0 : 1); if (!s) return;
  const W = salWho(s), want = new Set(W.map(q => q.sk));
  if (units.some(u => u.inn && salIn(u) && !want.has(u.sk))) units = units.filter(u => !(u.inn && salIn(u) && !want.has(u.sk)));
  for (const q of W) {
    if (units.some(u => u.sk === q.sk && salIn(u)) || q.sit && innTaken(units, q.sit - 1, IN_S)) continue;
    innSpawn(q.key, q.p[0], q.p[1], q.p[2], { sk: q.sk, ...(q.sit ? { sit: q.sit } : {}), ...(q.iw === undefined ? {} : { iw: q.iw }) }, IN_S);
  }
}
function salEnter(slot) { salSync(); const F = zyAt(salS(slot)); if (F) zyJoin(slot, F); }

// ---- Görünüş: kral, lord, kâhya ve vekil ----
const salLordOf = k => k.startsWith('lrd') || k.startsWith('vkl') ? lordById(+k.slice(3)) : null;
function salSpec(u) { // makeSoldier'a verilecek görünüş; başka birimde null
  const k = u.troopKey || '';
  if (k.startsWith('krl')) return kingSpec(+k.slice(3));
  if (k.startsWith('idd')) return tkSpec(+k.slice(3));
  if (k === 'slk') return { t: 'civ', seed: 17 };
  const L = salLordOf(k); return !L ? null : k.startsWith('vkl') ? { t: 'civ', seed: L.id * 3 + 1 } : lordSpec(L);
}
function salSoldier(sp) {
  AS.kara = sp.mrc ? 2 : 0;
  const r = sp.cmp !== undefined ? makeSoldier(0, true, 0, cmpStats(sp.cmp).tk, sp.seed, 'w1', 0, cmpLook(sp.cmp)) : makeSoldier(sp.team || 0, false, 0, sp.t, sp.seed || 0, '', sp.kc || 0);
  AS.kara = 0; const v = r.userData; if (sp.t !== 'civ') { v.sal = 1; v.hasSh = false; } // kılıç belde, kalkan kapıda
  if (sp.crown) tacTak(v); return r;
}
const salTag = u => { const k = u.troopKey || '', L = salLordOf(k); return k === 'slk' ? '🗝️ Kâhya' : k.startsWith('idd') ? `👑 ${TK[+k.slice(3)].n}` : k.startsWith('krl') ? `👑 ${(KINGS[+k.slice(3)] || {}).n || ''}` : L ? k.startsWith('vkl') ? `${L.n} vekili` : `🛡️ ${L.n}` : ''; };
const salTagOn = u => { const k = u.troopKey || '', m = myUnitNow(); return k.startsWith('krl') || !!m && Math.hypot(u.x - m.x, u.z - m.z) < (k.startsWith('vkl') ? 2.35 : 6); };
const salMug = u => { const F = zyAt(salS(mySlot())), [, z] = innLoc(u); return !!F && F.ph === 'var' && z > -6.4; }; // kupalar yalnız ziyafette, masada

// ---- Eylem ----
function salTalkC(k) {
  if (k === 'slk') return { k, lab: '💬 Kâhya ile konuş', r: 2.1 };
  if (k.startsWith('krl')) { const i = +k.slice(3); return KINGS[i] ? { k: 'krl', i, lab: `👑 ${KINGS[i].n} ile görüş`, r: 3.8 } : null; }
  if (k.startsWith('idd')) { const i = +k.slice(3); return { k: 'idd', i, r: 2.6, lab: `💬 ${TK[i].n} ile konuş` }; }
  const L = k.startsWith('lrd') ? salLordOf(k) : null; return L ? { k: 'lrd', i: L.id, lab: `💬 ${L.n} ile konuş` } : null;
}
function salDvnC(u, x, z) { // lordların arasında (kral oyuncu tahttan da) divan açılır
  const s = salS(mySlot()), S = salDvn(s), ms = mySlot(); if (!S || !(dvnKing(S.k) === ms || dvnMem(S.k).includes(ms))) return null;
  const th = Math.hypot(x, z + 8.62) < 0.4; return { k: 'dvn', i: S.k, dx: -x, dz: th ? 0 : -4.2 - z, r: 2, lab: dvnKing(S.k) === ms ? '🏛️ Divanı başlat' : '🏛️ Divana katıl' };
}
function salDo(c) {
  if (c.k === 'krl') openTalk('K', c.i); else if (c.k === 'lrd') openTalk('L', c.i); else if (c.k === 'idd') openTalk('T', c.i); else if (c.k === 'slk') openVenue('kahya'); else if (c.k === 'dvn') openDivan(c.i); else return false;
  return true;
}
function salHint() {
  const s = salS(mySlot()), F = zyAt(s), S = salDvn(s);
  return S ? '🏛️ Divan toplandı. Lordların arasına gir ve Eylem\'e bas.' : F && F.ph === 'var' ? '🍷 Ziyafet sürüyor. Konukların yanına gidip Eylem\'e bas; masada yer bulup oturabilirsin.' : '🏰 Konuşmak istediğin kişinin yanına git ve Eylem\'e bas. Kâhya kimin nerede olduğunu bilir. Çıkış: kapı.';
}

// ---- Model ve ışık ----
const salAcc = new THREE.MeshStandardMaterial({ color: 0x2f5fa8, roughness: 0.95, side: THREE.DoubleSide }); // sancaklar ve örtüler: yerin sahibinin rengi
function salModel() { return worldModelInstance('Salon_Ici', salAcc, /Ziyafet_/); }
const salLights = low => [[4.6, 1.1, -4.2, 22, 1, 0xffb070], [0, 3.1, 1.2, 22, 0.3], [0, 3.1, -4.6, 22, 0.3], ...(low ? [] : [[-4.6, 2, -7.2, 9, 1, 0xffb070], [4.6, 2, -7.2, 9, 1, 0xffb070], [0, 3.2, 7.8, 10, 1, 0xffb070]])];
function salLook(D) { // sahibinin rengi ve ziyafet sofrası
  const s = salS(mySlot()), F = zyAt(s), n = F && F.ph === 'var' ? zyLv(F) : 0, ok = s && s.owner > 0 && s.fief !== mySlot() + 1 ? s.owner : 0;
  if (D.own !== ok) { D.own = ok; salAcc.color.copy((ok ? clothOf(ok)[0] : mat.team[0]).color); }
  D.sof = D.sof || [];
  for (let i = 1; i <= 3; i++) {
    if (i <= n && !D.sof[i]) { D.sof[i] = worldModelInstance('Salon_Ici', salAcc, new RegExp(`^(?!.*Ziyafet_${i})`)); innFlame(D, D.sof[i]); D.grp.add(D.sof[i]); }
    if (D.sof[i]) D.sof[i].visible = i <= n;
  }
}
