// ---------- 1.50.0: HAN İÇİ — kapıdan girilir, içeride yürünür, oturulur, insanlarla yanlarına gidip konuşulur ----------
// Han içi ayrı bir sahne değil: aynı gezintinin içinde, han binasının tam altında (INN_Y metre aşağıda) durur. Birim içerideyse yOffset'i
// INN_Y'dir; bu değer zaten ağdan gittiği için misafir de kimin içeride olduğunu bilir. İçeriden dışarısı, dışarıdan içerisi çizilmez.
// Model (assets/Tavern_Interior.glb, kaynağı blender/han-ici.py) açılışta değil, hana yaklaşınca yüklenir.
// Ölçüler modelden alındı: orta nokta (0,0), kapı +z duvarında, x ±7.4, z ±5.3.
const INN_Y = -30;
const innIn = u => !!u && (u.yOffset || 0) < -10; // herhangi bir iç mekânda (han ya da 2.0.0: salon)
const INN_ROOM = [7.05, 4.95]; // yürünebilen alanın yarı ölçüleri
// oturulacak yerler: [x, z, yön, masa]
const INN_SEATS = [
  [-5.05, 0.35, Math.PI, 1], [-3.85, 0.35, Math.PI, 1], [-5.05, -1.25, 0, 1], [-3.85, -1.25, 0, 1],
  [4.3, 2.9, Math.PI, 2], [5.5, 2.9, Math.PI, 2], [4.3, 1.3, 0, 2], [5.5, 1.3, 0, 2],
  [-3.28, 2.59, -0.69, 3], [-4.59, 2.66, 0.79, 3], [-4.66, 3.97, 2.26, 3], [-3.21, 4.04, -2.36, 3],
  [3.55, -0.52, Math.PI, 4], [4.8, -0.52, Math.PI, 4], [6.05, -0.52, Math.PI, 4]
];
const INN_NPC_SEATS = [0, 6, 9, 3, 5, 11, 12]; // meslekli NPC'lerin oturma sırası (masalara dağılır)
// eşyalar: [x0, x1, z0, z1, kamerayı kesen yükseklik (0 = kesmez)]
const INN_OBS = [
  [-5.75, -3.15, -1.45, 0.55, 0], [3.55, 6.25, 1.1, 3.1, 0], [-4.6, -3.2, 2.65, 4.0, 0], // masalar ve sıraları
  [-4.8, -4.38, 2.45, 2.87, 0], [-3.47, -3.09, 2.41, 2.78, 0], [-4.86, -4.46, 3.77, 4.17, 0], [-3.42, -3.0, 3.83, 4.25, 0], // yuvarlak masanın tabureleri
  [3.34, 3.76, -0.73, -0.31, 0], [4.6, 5.0, -0.73, -0.31, 0], [5.86, 6.24, -0.73, -0.31, 0], // tezgâh tabureleri
  [2.15, 7.5, -1.8, -0.95, 1.1], [2.15, 2.85, -3.2, -1.7, 1.1], [3.05, 6.85, -5.3, -4.1, 2.5], // tezgâh ve arkasındaki raf
  [-6.58, -2.63, -5.3, -3.55, 3.5], [-7.4, -6.44, -5.3, -4.1, 0.8], [-1.6, 0.4, -5.3, -4.55, 2.5], // ocak, odun, et askısı
  [-2.7, -2.2, 1.75, 2.25, 3.5], [2.2, 2.7, 1.75, 2.25, 3.5], [-2.7, -2.2, -1.65, -1.15, 3.5], [2.2, 2.7, -1.65, -1.15, 3.5], // direkler
  [-7.4, -6.05, 0.95, 5.3, 3.5], [-5.95, -5.25, 4.5, 5.3, 1], [5.0, 7.4, 4.4, 5.3, 1], [6.45, 7.4, 2.8, 4.4, 1] // merdiven, köşe eşyaları
];
// 2.0.0: iç mekân tarifi: hanın tarifi burada, salonunki 11h'de. Birimin derinliği hangisinde olduğunu söyler; aşağıdaki işler ikisinde de aynıdır.
//   id: gezinti mekânı · y: derinlik · room: yürünen alan · cam: kameranın sınırı · seats / obs: oturma yerleri ve eşyalar · at: girişte durulan yer · door: çıkış kapısı · fl: zemin yüksekliği
const IN_H = { id: 'tavern', y: INN_Y, room: INN_ROOM, cam: [7.2, 5.1, 3.0], seats: INN_SEATS, obs: INN_OBS, at: [0, 2.6], door: [0, 4.95], mdl: 'Tavern_Interior', fl: () => 0 };
const inDef = u => salIn(u) ? IN_S : IN_H;
const innVenue = (D = IN_H) => walkVenues.find(v => v.id === D.id);
const innPos = (x, z, D = IN_H) => { const v = innVenue(D); return v ? [v.x + x, (v.z + z) * siegeState.sw] : [0, 0]; };
const innLoc = u => { const v = innVenue(inDef(u)); return v ? [u.x - v.x, u.z * siegeState.sw - v.z] : [0, 0]; };

// --- Ev sahibi: giriş, çıkış, oturma ve han halkı ---
let innT = 0;
function innPut(u, x, z, yaw, D = inDef(u)) {
  const [wx, wz] = innPos(x, z, D);
  Object.assign(u, { x: wx, z: wz, plz: wz * siegeState.sw, pgx: wx, yOffset: D.y + D.fl(x, z), vx: 0, vz: 0, onWall: 0, stair: 0, istair: 0, atk: 0, block: 0, rangedMode: 0 });
  u.yaw = u.aim = yaw;
}
function innAct(slot, arg, T = IN_H) { // T: girilecek yer; çıkış ve oturma içinde bulunulan yere göre
  const S = siegeState, u = units.find(q => q.player === slot && !q.dead), D = innIn(u) ? inDef(u) : T, v = innVenue(D);
  if (!v || !u || u.arena) return;
  if (arg === 'in' || arg === 'go') { // go: yerleşke ekranından (gezintinin başında, uzaklık aranmaz)
    if (innIn(u) || u.mounted || (arg === 'in' ? Math.hypot(u.x - v.ex, u.z * S.sw - v.ez) > 4 : S.innGo && S.innGo[slot])) return;
    if (arg === 'go') (S.innGo = S.innGo || {})[slot] = 1;
    innPut(u, D.at[0] + (slot ? 0.8 : 0), D.at[1], Math.PI, D); u.sit = 0; if (D === IN_S) salEnter(slot); else innFill(); return;
  }
  if (!innIn(u)) return;
  if (arg === 'out') {
    const a = Math.atan2(v.ex - v.x, v.ez - v.z), z = v.ez + Math.cos(a) * 1.7; // kapının birkaç adım önü: kamera duvara sıkışmaz
    u.x = v.ex + Math.sin(a) * 1.7; u.z = z * S.sw; u.plz = z; u.pgx = u.x; u.yOffset = 0; u.sit = 0; u.vx = u.vz = 0;
    u.yaw = u.aim = Math.atan2(v.ex - v.x, (v.ez - v.z) * S.sw);
  } else if (arg === 'up') innStand(u);
  else if (arg.startsWith('sit:')) {
    const k = +arg.slice(4), s = D.seats[k], [x, z] = innLoc(u);
    if (!s || u.sit || Math.hypot(x - s[0], z - s[1]) > 2 || innTaken(units, k, D) || D === IN_S && !salSeatOk(slot, k)) return;
    innPut(u, s[0], s[1], s[2]); u.sit = k + 1; u.standT = 0;
  }
}
function innStand(u) {
  const s = inDef(u).seats[u.sit - 1]; u.sit = 0; if (!s) return;
  if (s[4]) return innPut(u, s[0] + Math.sin(s[2]) * s[4], s[1] + Math.cos(s[2]) * s[4], s[2]); // taht ve koltuk: önüne kalkar
  innPut(u, s[0] - Math.sin(s[2]) * 0.62, s[1] - Math.cos(s[2]) * 0.62, s[2]); // sıranın arkasına kalkar
}
// koltukta biri oturuyor mu (misafirde de çalışsın diye konumdan bakılır)
function innTaken(list, k, D = IN_H) {
  const [x, z] = innPos(D.seats[k][0], D.seats[k][1], D);
  return list.some(u => innIn(u) && inDef(u) === D && u.sit && !u.dead && Math.hypot(u.x - x, u.z - z) < 0.3);
}
function innSpawn(key, x, z, yaw, o = {}, D = IN_H) {
  const u = newUnit(0, 0, 0, { owner: 0, troopKey: key, role: 'inf', formIdx: 190 });
  innPut(u, x, z, yaw, D); Object.assign(u, { walkG: 1, civ: key.startsWith('civ') ? 1 : 0, shield: 0, inn: 1, wy: yaw }, o);
  u.px0 = u.x; u.pz0 = u.z; return u;
}
function innFill() {
  if (units.some(u => u.inn && !salIn(u))) return;
  innSpawn('civb', 4.6, -2.55, 0);                         // hancı (önlüklü)
  innSpawn('civf', -3.7, -3.1, -2.7);                      // ocak başındaki aşçı
  innSpawn('civ', 1.3, 1.2, 1.28, { iw: 0 });              // masalar arasında gezen garson
  innSpawn('inf3', -6.6, -0.9, 1.29); innSpawn('inf3', 1.5, -3.1, -0.45); // kiralık askerler
  innSyncNpcs();
  // birkaç müşteri; her masada en az bir boş yer kalır
  const r = rng(((worldState.day || 0) * 31 + ((worldState.activeEncounter || {}).targetId || 0) * 7 + 5) | 0);
  const left = INN_SEATS.map((_, k) => k).filter(k => !INN_NPC_SEATS.includes(k)), full = [0, 0, 0, 0, 0];
  for (let n = 0; n < 4 && left.length; n++) {
    const k = left.splice(Math.floor(r() * left.length), 1)[0], s = INN_SEATS[k];
    if (full[s[3]]++ || innTaken(units, k)) continue;
    innSpawn(r() < 0.35 ? 'civf' : 'civ', s[0], s[1], s[2], { sit: k + 1 });
  }
}
function innSyncNpcs() { // handaki NPC listesi değişince (kiralandı, başka hana gitti) masalar güncellenir
  const here = npcsAt((worldState.activeEncounter || {}).targetId ?? -1).slice(0, INN_NPC_SEATS.length);
  if (units.some(u => u.npc !== undefined && !here.includes(u.npc))) units = units.filter(u => u.npc === undefined || here.includes(u.npc));
  for (const i of here) {
    if (units.some(u => u.npc === i)) continue;
    const k = INN_NPC_SEATS.find(q => !innTaken(units, q)); if (k === undefined) return;
    const s = INN_SEATS[k]; innSpawn('civn' + i, s[0], s[1], s[2], { npc: i, sit: k + 1 });
  }
}
function stepInn(dt) {
  if (!siegeState.walk || (innT -= dt) > 0) return;
  innT = 1;
  if (!units.some(u => u.inn)) return;
  for (const D of [IN_H, IN_S]) { // içeride oyuncu kalmadı: oranın halkı hesaplanmaz
    if (units.some(u => u.player >= 0 && innIn(u) && inDef(u) === D)) { if (D === IN_S) salSync(); else innSyncNpcs(); }
    else if (units.some(u => u.inn && inDef(u) === D)) units = units.filter(u => !(u.inn && inDef(u) === D));
  }
}
// garsonun ayaküstü dolaştığı noktalar (aralarında engel yok)
const INN_WALK = [[1.3, 1.2], [0.2, -0.2], [-1.5, -2.6], [0.2, -0.2], [1.2, 3.1], [-1.4, 3.0], [-1.2, 0.6]];
function innNpcStep(u, dt) {
  u.tgt = null; u.atk = 0; u.block = 0;
  if (u.iw === undefined) { u.vx = u.vz = 0; u.yaw = u.aim = u.sit ? u.wy : turnTo(u.yaw, u.wy + Math.sin(performance.now() * 0.0006 + u.id * 1.7) * 0.35, 1.2 * dt); return; }
  const [x, z] = innLoc(u), W = inDef(u).walk || INN_WALK, g = W[u.iw], d = Math.hypot(g[0] - x, g[1] - z);
  if (d < 0.35 || (u.iwT = (u.iwT || 0) + dt) > 9) { u.vx = u.vz = 0; u.iwP = (u.iwP || 0) + dt; if (u.iwP > 2.5 + u.iw % 3) { u.iwP = 0; u.iwT = 0; u.iw = (u.iw + 1) % W.length; } return; }
  const a = Math.atan2(g[0] - x, (g[1] - z) * siegeState.sw);
  u.yaw = u.aim = turnTo(u.yaw, a, 5 * dt); u.vx = Math.sin(a) * 1.15; u.vz = Math.cos(a) * 1.15; u.x += u.vx * dt; u.z += u.vz * dt;
}
// oturan oyuncu: yürümeye başlayınca kalkar
function innSitStep(u, inp, dt) {
  inp.atkReq = 0; inp.mountReq = inp.actReq = inp.wpnReq = inp.shReq = false; u.block = 0; u.atk = 0; u.vx = u.vz = 0;
  u.standT = Math.hypot(inp.mx, inp.mz) > 0.45 ? (u.standT || 0) + dt : 0;
  if (u.standT > 0.12) innStand(u);
}
// içerideki çarpışma: oda duvarları ve eşyalar (kenarından kayar)
function innCollide(u) {
  const S = siegeState, R = 0.28, D = inDef(u); let q;
  if (u.sit) { const s = D.seats[u.sit - 1]; if (s) { [u.x, u.z] = innPos(s[0], s[1], D); u.yaw = s[2]; } }
  else if (u.inn && u.iw === undefined) { u.x = u.px0; u.z = u.pz0; } // yerinde duran itilmez
  else {
    let [x, z] = innLoc(u);
    for (const o of D.obs) {
      const cx = (o[0] + o[1]) / 2, cz = (o[2] + o[3]) / 2, hx = (o[1] - o[0]) / 2 + R, hz = (o[3] - o[2]) / 2 + R, dx = x - cx, dz = z - cz;
      if (Math.abs(dx) >= hx || Math.abs(dz) >= hz) continue;
      if (hx - Math.abs(dx) < hz - Math.abs(dz)) x = cx + (dx < 0 ? -hx : hx); else z = cz + (dz < 0 ? -hz : hz);
    }
    [u.x, u.z] = innPos(clamp(x, -D.room[0], D.room[0]), clamp(z, -D.room[1], D.room[1]), D);
  }
  q = innLoc(u); u.yOffset = D.y + D.fl(q[0], q[1]);
  u.plz = u.z * S.sw; u.pgx = u.x;
}

// --- Eylem: en yakındaki kişi, boş yer ya da kapı ---
function innCtx(u) {
  if (!innIn(u) || u.dead) return null;
  const D = inDef(u), sal = D === IN_S, list = myBattleUnits(), [x, z] = innLoc(u); let best = null, bs = 9;
  // en yakındaki seçilir; arkada kalanlar geri plana düşer (baktığın kişiyle konuşursun)
  const put = (dx, dz, r, c, pri = 0) => { const d = Math.hypot(dx, dz); if (d >= r) return; const f = d > 0.3 ? (dx * Math.sin(u.yaw) + dz * Math.cos(u.yaw)) / d : 1, q = d / r + (1 - f) * 0.4 - pri; if (q < bs) { bs = q; best = c; } };
  for (const q of list) {
    if (q.dead || q.player >= 0 || !innIn(q) || inDef(q) !== D) continue;
    const k = q.troopKey || '', dx = q.x - u.x, dz = q.z - u.z;
    if (sal) { const c = salTalkC(k); if (c) put(dx, dz, c.r || (u.sit ? 2.9 : 1.9), c, 0.2); }
    else if (k === 'civb') put(dx, dz, 2.9, { k: 'host', lab: '💬 Hancı ile konuş' }, 0.2);
    else if (k === 'inf3') put(dx, dz, 1.9, { k: 'merc', lab: '💬 Paralı asker ile konuş' }, 0.2);
    else if (k.startsWith('civn')) { const i = +k.slice(4), n = npcDef(i); if (n) put(dx, dz, u.sit ? 2.6 : 1.9, { k: 'npc', i, lab: `💬 ${n.n} ile konuş` }, 0.2); }
  }
  if (sal) { const c = salDvnC(u, x, z); if (c) put(c.dx, c.dz * siegeState.sw, c.r, c, 0.1); }
  if (u.sit) return best;
  put(D.door[0] - x, (D.door[1] - z) * siegeState.sw, 1.35, { k: 'act', a: 'out', lab: '🚪 Dışarı çık' });
  return best;
}
// Otur / Kalk: Eylem'den ayrı düğme (#bSit, bilgisayarda F); böylece masadakiyle konuşmak ve oturmak karışmaz
function innSitCtx(u) {
  if (!innIn(u) || u.dead) return null;
  if (u.sit) return { a: 'up', lab: '🧍 Kalk' };
  const D = inDef(u), list = myBattleUnits(), [x, z] = innLoc(u); let best = null, bd = 1.15;
  D.seats.forEach((s, k) => { const d = Math.hypot(x - s[0], z - s[1]); if (d < bd && !innTaken(list, k, D) && (D !== IN_S || salSeatOk(mySlot(), k))) { bd = d; best = { a: 'sit:' + k, lab: s[4] > 1 ? '👑 Tahta otur' : '🪑 Otur' }; } });
  return best;
}
function doSit() { audio(); const c = siegeState.active && siegeState.walk ? innSitCtx(myUnitNow()) : null; if (c) venueDo('inn', c.a); }
$('bSit').addEventListener('pointerdown', e => { e.stopPropagation(); doSit(); });
// Eylem düğmesine basılınca: han ile ilgiliyse true döner
function innDoAct() {
  const u = myUnitNow(); if (!siegeState.active || !siegeState.walk || !u) return false;
  if (innIn(u)) {
    const c = innCtx(u); if (!c) return true;
    if (salDo(c)) return true; if (c.k === 'host') openVenue('tavern'); else if (c.k === 'merc') openVenue('innmerc'); else if (c.k === 'npc') npcTalk(c.i); else if (c.a === 'out') innLeave(); else venueDo('inn', c.a);
    return true;
  }
  const v = walkVenueAt(u), D = v && [IN_H, IN_S].find(q => q.id === v.id); if (!D) return false;
  innEnter('in', D); return true;
}
// 1.75.0: yerleşke ekranındaki Han düğmesi: ekran kararır, gezinti kurulur, oyuncu doğrudan han içine geçer
let innGo = 0, innGoD = IN_H;
function innGoFrom(s, D = IN_H) {
  if (innGo || innBusy) return;
  innGo = performance.now(); innGoD = D; innFade(true, D === IN_S ? '🏰 Salona gidiliyor…' : '🍺 Hana gidiliyor…');
  setTimeout(() => sendSettleAction(s.id, 'inn'), 300);
  setTimeout(() => { if (innGo) { innGo = 0; if (!innBusy) innFade(false); } }, 6000); // kapı açılmadıysa perde kalkar
}
let innBusy = 0;
function innLoad(D = IN_H) {
  if (MODELS[D.mdl]) return Promise.resolve();
  return D.ld || (D.ld = loadModel(D.mdl, `assets/${D.mdl}.glb`).finally(() => { D.ld = null; }));
}
function innFade(on, txt = '') {
  let el = $('innFade');
  if (!el) { el = document.createElement('div'); el.id = 'innFade'; document.body.appendChild(el); }
  if (on) el.textContent = txt;
  el.classList.toggle('on', on);
}
async function innEnter(how = 'in', D = IN_H) {
  if (innBusy) return; innBusy = 1;
  innFade(true, D === IN_S ? '🏰 Salona giriliyor…' : '🍺 Hana giriliyor…');
  await Promise.all([innLoad(D), new Promise(r => setTimeout(r, 260))]);
  if (!siegeState.walk || gameState !== 'battle') { innFade(false); innBusy = 0; return; }
  if (!MODELS[D.mdl] && D === IN_S) { innFade(false); innBusy = 0; return showToast('🏰 Salon yüklenemedi. Bağlantını denetleyip kapıya yeniden gel.'); }
  if (!MODELS[D.mdl]) { innFade(false); innBusy = 0; showToast('🍺 Han içi yüklenemedi; hancı seni kapıda karşıladı.'); openVenue('tavern'); return; } // çevrim dışı: eski pencere
  venueDo(D === IN_S ? 'sal' : 'inn', how); // 1.74.0: hikâye konuşması girişte değil, hancıyla konuşunca açılır (openVenue)
  setTimeout(() => { innBusy = 0; innFade(false); }, 4000); // giriş gerçekleşmezse perde yine de açılır (gerçekleşince innSync açar)
}

// 1.74.0: çıkışta ekran kararır, kamera dışarıya yerleşince açılır (titreme görünmez)
function innLeave() {
  if (innBusy) return; innBusy = 1;
  innFade(true, '🚪 Dışarı çıkılıyor…');
  setTimeout(() => venueDo('inn', 'out'), 270);
  setTimeout(() => { if (innBusy) { innBusy = 0; innFade(false); } }, 3000);
}

// --- Görüntü ---
let innView = false, innD = IN_H, innSnap = 0; // innD: şu an görünen iç mekân
const innSeen = u => innIn(u) === innView && (!innView || inDef(u) === innD); // birim, oyuncunun bulunduğu yerde mi
function innFlame(D, g) { g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = false; if (/Flame|Ember/.test(o.material.name) && !D.fire.some(q => q[0] === o.material)) D.fire.push([o.material, o.material.emissiveIntensity]); } }); }
function innBuild(D) {
  if (D.grp || !MODELS[D.mdl]) return;
  D.fire = []; D.grp = D === IN_S ? salModel() : worldModelInstance(D.mdl, mat.roofRed); innFlame(D, D.grp);
  // az sayıda ışık: telefonda her ışık bütün duvarların hesabını ağırlaştırır
  const low = qual === 'd' || qual === 'o';
  const L = D === IN_S ? salLights(low) : [[-4.6, 1.0, -3.6, 24, 1, 0xffb070], [0, 2.3, 0.3, 17, 0.3], [5.0, 2.3, -1.9, 10, 0.3]];
  if (!low && D === IN_H) L.push([-6.5, 2.4, -1.5, 6, 1], [6.5, 2.4, 3.0, 8, 1], [0, 2.4, 4.4, 7, 1]);
  D.lights = L.map(([x, y, z, p, f, c = 0xffe3c4]) => { const l = new THREE.PointLight(c, p, D === IN_S ? 14 : 12, 1.7); l.position.set(x, y, z); l.userData = { p, f }; D.grp.add(l); return l; });
  D.grp.visible = false; scene.add(D.grp);
}
function innSetView(on, D = innD) {
  if (on === innView && D === innD) return;
  if (innD.grp) innD.grp.visible = false;
  innView = on; innD = D; innSnap = 1; if (venueOpen || npcOpenI >= 0) closeVenue();
  if (D.grp) D.grp.visible = on;
  sun.visible = fillL.visible = !on; if (skyDome) skyDome.visible = !on;
  document.body.classList.toggle('inn', on); if (!on && talkUI) closeTalk();
  if (!on) applyWeatherLook(false);
}
// renderBattlefield'den her karede: yerel oyuncu içerideyse dışarıyı gizler, han içini ve ışıklarını gösterir
function innSync() {
  const S = siegeState, me = S.active && S.walk ? myUnitNow() : null, D = innIn(me) ? inDef(me) : innView ? innD : IN_H, v = innVenue(D);
  if (me && !innView) for (const q of [IN_H, IN_S]) { const w = innVenue(q); if (w && !MODELS[q.mdl] && !q.ld && Math.hypot(me.x - w.ex, me.z * S.sw - w.ez) < 14) innLoad(q); } // yaklaşınca önden yükle
  if (innGo && me && innVenue(innGoD)) { innGo = 0; innEnter('go', innGoD); } // 1.75.0
  const on = innIn(me) && !!v && !!MODELS[D.mdl];
  if (innIn(me) && !MODELS[D.mdl] && !D.ld) innLoad(D);
  if (on) innBuild(D);
  if (on !== innView) {
    innSetView(on, D);
    if (on) { camYaw = Math.PI; camPitch = 0.14; innFade(false); innBusy = 0; showToast(D === IN_S ? salHint() : '🍺 Hancıya, askerlere ya da masadakilere yaklaşıp Eylem\'e bas. Boş yerin yanında Otur düğmesi çıkar. Çıkış: kapı.', 5500); }
    else { if (me && v) camYaw = Math.atan2(v.ex - v.x, (v.ez - v.z) * S.sw); setTimeout(() => { innBusy = 0; innFade(false); }, 320); }
  }
  if (!on) return;
  siegeDecorGroup.visible = battleEnvGroup.visible = cloudGroup.visible = rainLines.visible = false;
  D.grp.position.set(v.x, D.y, v.z * S.sw); if (D === IN_S) salLook(D);
  scene.background.setHex(0x0b0806); scene.fog.color.setHex(0x0b0806); scene.fog.near = 60; scene.fog.far = 200;
  hemi.color.setHex(0xf0ebe2); hemi.groundColor.setHex(0x6e675d); hemi.intensity = 0.95; renderer.toneMappingExposure = 1.12;
  const t = performance.now() * 0.001;
  D.lights.forEach((l, i) => { l.intensity = l.userData.p * (1 + l.userData.f * (Math.sin(t * 9 + i * 2.1) * 0.07 + Math.sin(t * 21 + i) * 0.04)); });
  for (const [m, k] of D.fire) m.emissiveIntensity = k * (1 + Math.sin(t * 13) * 0.1 + Math.sin(t * 29) * 0.06);
}
// içerideki kamera: omuz arkası; duvara, direğe, tezgâha ve ocağa girmez
function innCamIn(x, y, z, D = IN_H) {
  if (Math.abs(x) > D.cam[0] || Math.abs(z) > D.cam[1] || y < 0.25 + D.fl(x, z) || y > D.cam[2]) return true;
  return D.obs.some(o => y < o[4] && o !== D.sitO && x > o[0] - 0.12 && x < o[1] + 0.12 && z > o[2] - 0.12 && z < o[3] + 0.12);
}
function innCam(me, dirX, dirY, dirZ) {
  const D0 = inDef(me), v = innVenue(D0), sw = siegeState.sw, l = innLoc(me), ty = (me.sit ? 1.35 : 1.75) + D0.fl(l[0], l[1]), SH = 0.45, N = 18;
  D0.sitO = me.sit > 20 ? D0.obs.find(o => l[0] > o[0] && l[0] < o[1] && l[1] > o[2] && l[1] < o[3]) : 0; // 2.0.0: tahtta ve koltukta oturanın kendi koltuğu kamerayı itmez
  const inside = (x, y, z) => innCamIn(x - v.x, y - D0.y, z * sw - v.z, D0);
  let px = me.x + Math.cos(camYaw) * SH, pz = me.z - Math.sin(camYaw) * SH; const py = D0.y + ty;
  if (inside(px, py, pz)) { px = me.x; pz = me.z; }
  const D = camFar ? 3.6 : 2.6; let d = D;
  for (let i = 1; i <= N; i++) { const q = D * i / N; if (inside(px - dirX * q, py - dirY * q, pz - dirZ * q)) { d = Math.max(0.5, q - D / N - 0.08); break; } }
  camDistS = innSnap || d < camDistS ? d : Math.min(d, camDistS + 0.06);
  return [px - dirX * camDistS, py - dirY * camDistS, pz - dirZ * camDistS];
}
// oturma duruşu: dizler bükük, kollar masada; arada kupasından içer, yanına gelene başını çevirir
function innSitPose(v, u, yaw) {
  const ins = innIn(u) && (!salIn(u) || salMug(u)), t = v.tm + u.id * 2.3, ph = (t / 9) % 1, dr = ins && ph > 0.72 ? Math.sin((ph - 0.72) / 0.28 * Math.PI) : 0, br = Math.sin(v.tm * 1.9 + u.id) * 0.018; // 1.86.0: köyde bankta oturan: kupa yok, eller dizlerde
  if (!v.mug) { v.mug = mesh(CYL(0.05, 0.045, 0.12, 8), mat.wood, 0, -0.07, 0.07); v.mug.rotation.x = Math.PI / 2; v.wristR.add(v.mug); }
  v.mug.visible = ins; v.sh.visible = v.swordGroup.visible = v.bowGroup.visible = false; // silahlar kenara bırakılır
  v.body.position.set(0, -0.32 - (v.hipD || 0), 0); v.body.rotation.set(0, 0, 0);
  v.legL.rotation.set(-1.48, 0, 0.1); v.legR.rotation.set(-1.48, 0, -0.1); v.shinL.rotation.x = 1.42; v.shinR.rotation.x = 1.5;
  v.upper.rotation.set(0.1 - 0.1 * dr + br, 0, 0);
  v.armR.rotation.set(-0.6 - 0.45 * dr, -0.25 * dr, 0); v.foreR.rotation.set(-0.95 - 1.05 * dr, 0, 0); v.wristR.rotation.set(0.1 + 0.2 * dr, 0, 0);
  v.armL.rotation.set(-0.55, 0.15, 0); v.foreL.rotation.set(-1.0, 0.35, 0); v.wristL.rotation.set(0, 0, 0);
  if (!ins) { v.armR.rotation.set(-0.28, 0, 0.12); v.foreR.rotation.set(-0.75, 0, 0); v.armL.rotation.set(-0.28, 0, -0.12); v.foreL.rotation.set(-0.75, 0, 0); }
  const me = myUnitNow(); let look = Math.sin(t * 0.5) * 0.25;
  if (me && me !== u && innIn(me) === innIn(u)) { const dx = me.x - u.x, dz = me.z - u.z; if (dx * dx + dz * dz < 9) look = clamp(angDiff(Math.atan2(dx, dz), yaw), -1.1, 1.1); }
  v.hLook = (v.hLook || 0) + (look - (v.hLook || 0)) * 0.08;
  v.head.rotation.set(-0.08 - 0.18 * dr, v.hLook, 0);
}
const innTag = u => {
  if (u.player >= 0) return '';
  if (!innIn(u)) return koyTag(u); // 1.86.0: köyde muhtar, tüccar, gönüllü
  if (salIn(u)) return salTag(u); // 2.0.0
  const k = u.troopKey || '';
  if (k === 'civb') return '🍺 Hancı'; if (k === 'inf3') return '🗡️ Paralı asker';
  if (k.startsWith('civn')) { const d = npcDef(+k.slice(4)); return d ? `${d.P.ic} ${d.n}` : ''; }
  return '';
};
