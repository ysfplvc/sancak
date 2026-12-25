// ---------- 1.50.0: HAN İÇİ — kapıdan girilir, içeride yürünür, oturulur, insanlarla yanlarına gidip konuşulur ----------
// Han içi ayrı bir sahne değil: aynı gezintinin içinde, han binasının tam altında (INN_Y metre aşağıda) durur. Birim içerideyse yOffset'i
// INN_Y'dir; bu değer zaten ağdan gittiği için misafir de kimin içeride olduğunu bilir. İçeriden dışarısı, dışarıdan içerisi çizilmez.
// Model (assets/Tavern_Interior.glb, kaynağı blender/han-ici.py) açılışta değil, hana yaklaşınca yüklenir.
// Ölçüler modelden alındı: orta nokta (0,0), kapı +z duvarında, x ±7.4, z ±5.3.
const INN_Y = -30;
const innIn = u => !!u && (u.yOffset || 0) < -10;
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
const innVenue = () => walkVenues.find(v => v.id === 'tavern');
const innPos = (x, z) => { const v = innVenue(); return v ? [v.x + x, (v.z + z) * siegeState.sw] : [0, 0]; };
const innLoc = u => { const v = innVenue(); return v ? [u.x - v.x, u.z * siegeState.sw - v.z] : [0, 0]; };

// --- Ev sahibi: giriş, çıkış, oturma ve han halkı ---
let innT = 0;
function innPut(u, x, z, yaw) {
  const [wx, wz] = innPos(x, z);
  Object.assign(u, { x: wx, z: wz, plz: wz * siegeState.sw, pgx: wx, yOffset: INN_Y, vx: 0, vz: 0, onWall: 0, stair: 0, istair: 0, atk: 0, block: 0, rangedMode: 0 });
  u.yaw = u.aim = yaw;
}
function innAct(slot, arg) {
  const S = siegeState, v = innVenue(), u = units.find(q => q.player === slot && !q.dead);
  if (!v || !u || u.arena) return;
  if (arg === 'in' || arg === 'go') { // go: yerleşke ekranından (gezintinin başında, uzaklık aranmaz)
    if (innIn(u) || u.mounted || (arg === 'in' ? Math.hypot(u.x - v.ex, u.z * S.sw - v.ez) > 4 : S.innGo && S.innGo[slot])) return;
    if (arg === 'go') (S.innGo = S.innGo || {})[slot] = 1;
    innPut(u, slot ? 0.8 : 0, 2.6, Math.PI); u.sit = 0; innFill(); return;
  }
  if (!innIn(u)) return;
  if (arg === 'out') {
    const a = Math.atan2(v.ex - v.x, v.ez - v.z), z = v.ez + Math.cos(a) * 1.7; // kapının birkaç adım önü: kamera duvara sıkışmaz
    u.x = v.ex + Math.sin(a) * 1.7; u.z = z * S.sw; u.plz = z; u.pgx = u.x; u.yOffset = 0; u.sit = 0; u.vx = u.vz = 0;
    u.yaw = u.aim = Math.atan2(v.ex - v.x, (v.ez - v.z) * S.sw);
  } else if (arg === 'up') innStand(u);
  else if (arg.startsWith('sit:')) {
    const k = +arg.slice(4), s = INN_SEATS[k], [x, z] = innLoc(u);
    if (!s || u.sit || Math.hypot(x - s[0], z - s[1]) > 2 || innTaken(units, k)) return;
    innPut(u, s[0], s[1], s[2]); u.sit = k + 1; u.standT = 0;
  }
}
function innStand(u) {
  const s = INN_SEATS[u.sit - 1]; u.sit = 0; if (!s) return;
  innPut(u, s[0] - Math.sin(s[2]) * 0.62, s[1] - Math.cos(s[2]) * 0.62, s[2]); // sıranın arkasına kalkar
}
// koltukta biri oturuyor mu (misafirde de çalışsın diye konumdan bakılır)
function innTaken(list, k) {
  const [x, z] = innPos(INN_SEATS[k][0], INN_SEATS[k][1]);
  return list.some(u => innIn(u) && u.sit && !u.dead && Math.hypot(u.x - x, u.z - z) < 0.3);
}
function innSpawn(key, x, z, yaw, o = {}) {
  const u = newUnit(0, 0, 0, { owner: 0, troopKey: key, role: 'inf', formIdx: 190 });
  innPut(u, x, z, yaw); Object.assign(u, { walkG: 1, civ: key.startsWith('civ') ? 1 : 0, shield: 0, inn: 1, wy: yaw }, o);
  u.px0 = u.x; u.pz0 = u.z; return u;
}
function innFill() {
  if (units.some(u => u.inn)) return;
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
  if (units.some(u => u.player >= 0 && innIn(u))) innSyncNpcs();
  else units = units.filter(u => !u.inn); // içeride oyuncu kalmadı: han halkı hesaplanmaz
}
// garsonun ayaküstü dolaştığı noktalar (aralarında engel yok)
const INN_WALK = [[1.3, 1.2], [0.2, -0.2], [-1.5, -2.6], [0.2, -0.2], [1.2, 3.1], [-1.4, 3.0], [-1.2, 0.6]];
function innNpcStep(u, dt) {
  u.tgt = null; u.atk = 0; u.block = 0;
  if (u.iw === undefined) { u.vx = u.vz = 0; u.yaw = u.aim = u.sit ? u.wy : turnTo(u.yaw, u.wy + Math.sin(performance.now() * 0.0006 + u.id * 1.7) * 0.35, 1.2 * dt); return; }
  const [x, z] = innLoc(u), g = INN_WALK[u.iw], d = Math.hypot(g[0] - x, g[1] - z);
  if (d < 0.35 || (u.iwT = (u.iwT || 0) + dt) > 9) { u.vx = u.vz = 0; u.iwP = (u.iwP || 0) + dt; if (u.iwP > 2.5 + u.iw % 3) { u.iwP = 0; u.iwT = 0; u.iw = (u.iw + 1) % INN_WALK.length; } return; }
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
  const S = siegeState, R = 0.28; u.yOffset = INN_Y;
  if (u.sit) { const s = INN_SEATS[u.sit - 1]; if (s) { [u.x, u.z] = innPos(s[0], s[1]); u.yaw = s[2]; } }
  else if (u.inn && u.iw === undefined) { u.x = u.px0; u.z = u.pz0; } // yerinde duran itilmez
  else {
    let [x, z] = innLoc(u);
    for (const o of INN_OBS) {
      const cx = (o[0] + o[1]) / 2, cz = (o[2] + o[3]) / 2, hx = (o[1] - o[0]) / 2 + R, hz = (o[3] - o[2]) / 2 + R, dx = x - cx, dz = z - cz;
      if (Math.abs(dx) >= hx || Math.abs(dz) >= hz) continue;
      if (hx - Math.abs(dx) < hz - Math.abs(dz)) x = cx + (dx < 0 ? -hx : hx); else z = cz + (dz < 0 ? -hz : hz);
    }
    [u.x, u.z] = innPos(clamp(x, -INN_ROOM[0], INN_ROOM[0]), clamp(z, -INN_ROOM[1], INN_ROOM[1]));
  }
  u.plz = u.z * S.sw; u.pgx = u.x;
}

// --- Eylem: en yakındaki kişi, boş yer ya da kapı ---
function innCtx(u) {
  if (!innIn(u) || u.dead) return null;
  const list = myBattleUnits(), [x, z] = innLoc(u); let best = null, bs = 9;
  // en yakındaki seçilir; arkada kalanlar geri plana düşer (baktığın kişiyle konuşursun)
  const put = (dx, dz, r, c, pri = 0) => { const d = Math.hypot(dx, dz); if (d >= r) return; const f = d > 0.3 ? (dx * Math.sin(u.yaw) + dz * Math.cos(u.yaw)) / d : 1, q = d / r + (1 - f) * 0.4 - pri; if (q < bs) { bs = q; best = c; } };
  for (const q of list) {
    if (q.dead || q.player >= 0 || !innIn(q)) continue;
    const k = q.troopKey || '', dx = q.x - u.x, dz = q.z - u.z;
    if (k === 'civb') put(dx, dz, 2.9, { k: 'host', lab: '💬 Hancı ile konuş' }, 0.2);
    else if (k === 'inf3') put(dx, dz, 1.9, { k: 'merc', lab: '💬 Paralı asker ile konuş' }, 0.2);
    else if (k.startsWith('civn')) { const i = +k.slice(4), n = npcDef(i); if (n) put(dx, dz, u.sit ? 2.6 : 1.9, { k: 'npc', i, lab: `💬 ${n.n} ile konuş` }, 0.2); }
  }
  if (u.sit) return best;
  put(-x, (4.95 - z) * siegeState.sw, 1.35, { k: 'act', a: 'out', lab: '🚪 Dışarı çık' });
  return best;
}
// Otur / Kalk: Eylem'den ayrı düğme (#bSit, bilgisayarda F); böylece masadakiyle konuşmak ve oturmak karışmaz
function innSitCtx(u) {
  if (!innIn(u) || u.dead) return null;
  if (u.sit) return { a: 'up', lab: '🧍 Kalk' };
  const list = myBattleUnits(), [x, z] = innLoc(u); let best = null, bd = 1.15;
  INN_SEATS.forEach((s, k) => { const d = Math.hypot(x - s[0], z - s[1]); if (d < bd && !innTaken(list, k)) { bd = d; best = { a: 'sit:' + k, lab: '🪑 Otur' }; } });
  return best;
}
function doSit() { audio(); const c = siegeState.active && siegeState.walk ? innSitCtx(myUnitNow()) : null; if (c) venueDo('inn', c.a); }
$('bSit').addEventListener('pointerdown', e => { e.stopPropagation(); doSit(); });
// Eylem düğmesine basılınca: han ile ilgiliyse true döner
function innDoAct() {
  const u = myUnitNow(); if (!siegeState.active || !siegeState.walk || !u) return false;
  if (innIn(u)) {
    const c = innCtx(u); if (!c) return true;
    if (c.k === 'host') openVenue('tavern'); else if (c.k === 'merc') openVenue('innmerc'); else if (c.k === 'npc') npcTalk(c.i); else if (c.a === 'out') innLeave(); else venueDo('inn', c.a);
    return true;
  }
  const v = walkVenueAt(u); if (!v || v.id !== 'tavern') return false;
  innEnter(); return true;
}
// 1.75.0: yerleşke ekranındaki Han düğmesi: ekran kararır, gezinti kurulur, oyuncu doğrudan han içine geçer
let innGo = 0;
function innGoFrom(s) {
  if (innGo || innBusy) return;
  innGo = performance.now(); innFade(true, '🍺 Hana gidiliyor…');
  setTimeout(() => sendSettleAction(s.id, 'inn'), 300);
  setTimeout(() => { if (innGo) { innGo = 0; if (!innBusy) innFade(false); } }, 6000); // kapı açılmadıysa perde kalkar
}
let innBusy = 0, innLoading = null;
function innLoad() {
  if (MODELS.Tavern_Interior) return Promise.resolve();
  return innLoading || (innLoading = loadModel('Tavern_Interior', 'assets/Tavern_Interior.glb').finally(() => { innLoading = null; }));
}
function innFade(on, txt = '') {
  let el = $('innFade');
  if (!el) { el = document.createElement('div'); el.id = 'innFade'; document.body.appendChild(el); }
  if (on) el.textContent = txt;
  el.classList.toggle('on', on);
}
async function innEnter(how = 'in') {
  if (innBusy) return; innBusy = 1;
  innFade(true, '🍺 Hana giriliyor…');
  await Promise.all([innLoad(), new Promise(r => setTimeout(r, 260))]);
  if (!siegeState.walk || gameState !== 'battle') { innFade(false); innBusy = 0; return; }
  if (!MODELS.Tavern_Interior) { innFade(false); innBusy = 0; showToast('🍺 Han içi yüklenemedi; hancı seni kapıda karşıladı.'); openVenue('tavern'); return; } // çevrim dışı: eski pencere
  venueDo('inn', how); // 1.74.0: hikâye konuşması girişte değil, hancıyla konuşunca açılır (openVenue)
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
let innGroup = null, innView = false, innSnap = 0, innLights = [], innFlames = [];
function innBuild() {
  if (innGroup || !MODELS.Tavern_Interior) return;
  innGroup = worldModelInstance('Tavern_Interior', mat.roofRed);
  innGroup.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = false; if (/Flame|Ember/.test(o.material.name)) innFlames.push([o.material, o.material.emissiveIntensity]); } });
  // az sayıda ışık: telefonda her ışık bütün duvarların hesabını ağırlaştırır
  const low = qual === 'd' || qual === 'o';
  const L = [[-4.6, 1.0, -3.6, 24, 1, 0xffb070], [0, 2.3, 0.3, 17, 0.3], [5.0, 2.3, -1.9, 10, 0.3]];
  if (!low) L.push([-6.5, 2.4, -1.5, 6, 1], [6.5, 2.4, 3.0, 8, 1], [0, 2.4, 4.4, 7, 1]);
  innLights = L.map(([x, y, z, p, f, c = 0xffe3c4]) => { const l = new THREE.PointLight(c, p, 12, 1.7); l.position.set(x, y, z); l.userData = { p, f }; innGroup.add(l); return l; });
  innGroup.visible = false; scene.add(innGroup);
}
function innSetView(on) {
  if (on === innView) return;
  innView = on; innSnap = 1; if (venueOpen || npcOpenI >= 0) closeVenue();
  if (innGroup) innGroup.visible = on;
  sun.visible = fillL.visible = !on; if (skyDome) skyDome.visible = !on;
  document.body.classList.toggle('inn', on);
  if (!on) applyWeatherLook(false);
}
// renderBattlefield'den her karede: yerel oyuncu içerideyse dışarıyı gizler, han içini ve ışıklarını gösterir
function innSync() {
  const S = siegeState, me = S.active && S.walk ? myUnitNow() : null, v = innVenue();
  if (me && v && !innView && !MODELS.Tavern_Interior && !innLoading && Math.hypot(me.x - v.ex, me.z * S.sw - v.ez) < 14) innLoad(); // yaklaşınca önden yükle
  if (innGo && me && v) { innGo = 0; innEnter('go'); } // 1.75.0
  const on = innIn(me) && !!v && !!MODELS.Tavern_Interior;
  if (innIn(me) && !MODELS.Tavern_Interior && !innLoading) innLoad();
  if (on) innBuild();
  if (on !== innView) {
    innSetView(on);
    if (on) { camYaw = Math.PI; camPitch = 0.14; innFade(false); innBusy = 0; showToast('🍺 Hancıya, askerlere ya da masadakilere yaklaşıp Eylem\'e bas. Boş yerin yanında Otur düğmesi çıkar. Çıkış: kapı.', 5500); }
    else { if (me && v) camYaw = Math.atan2(v.ex - v.x, (v.ez - v.z) * S.sw); setTimeout(() => { innBusy = 0; innFade(false); }, 320); }
  }
  if (!on) return;
  siegeDecorGroup.visible = battleEnvGroup.visible = cloudGroup.visible = rainLines.visible = false;
  innGroup.position.set(v.x, INN_Y, v.z * S.sw);
  scene.background.setHex(0x0b0806); scene.fog.color.setHex(0x0b0806); scene.fog.near = 60; scene.fog.far = 200;
  hemi.color.setHex(0xf0ebe2); hemi.groundColor.setHex(0x6e675d); hemi.intensity = 0.95; renderer.toneMappingExposure = 1.12;
  const t = performance.now() * 0.001;
  innLights.forEach((l, i) => { l.intensity = l.userData.p * (1 + l.userData.f * (Math.sin(t * 9 + i * 2.1) * 0.07 + Math.sin(t * 21 + i) * 0.04)); });
  for (const [m, k] of innFlames) m.emissiveIntensity = k * (1 + Math.sin(t * 13) * 0.1 + Math.sin(t * 29) * 0.06);
}
// içerideki kamera: omuz arkası; duvara, direğe, tezgâha ve ocağa girmez
function innCamIn(x, y, z) {
  if (Math.abs(x) > 7.2 || Math.abs(z) > 5.1 || y < 0.25 || y > 3.0) return true;
  return INN_OBS.some(o => y < o[4] && x > o[0] - 0.12 && x < o[1] + 0.12 && z > o[2] - 0.12 && z < o[3] + 0.12);
}
function innCam(me, dirX, dirY, dirZ) {
  const v = innVenue(), sw = siegeState.sw, ty = me.sit ? 1.35 : 1.75, SH = 0.45, N = 18;
  const inside = (x, y, z) => innCamIn(x - v.x, y - INN_Y, z * sw - v.z);
  let px = me.x + Math.cos(camYaw) * SH, pz = me.z - Math.sin(camYaw) * SH; const py = INN_Y + ty;
  if (inside(px, py, pz)) { px = me.x; pz = me.z; }
  const D = camFar ? 3.6 : 2.6; let d = D;
  for (let i = 1; i <= N; i++) { const q = D * i / N; if (inside(px - dirX * q, py - dirY * q, pz - dirZ * q)) { d = Math.max(0.5, q - D / N - 0.08); break; } }
  camDistS = innSnap || d < camDistS ? d : Math.min(d, camDistS + 0.06);
  return [px - dirX * camDistS, py - dirY * camDistS, pz - dirZ * camDistS];
}
// oturma duruşu: dizler bükük, kollar masada; arada kupasından içer, yanına gelene başını çevirir
function innSitPose(v, u, yaw) {
  const ins = innIn(u), t = v.tm + u.id * 2.3, ph = (t / 9) % 1, dr = ins && ph > 0.72 ? Math.sin((ph - 0.72) / 0.28 * Math.PI) : 0, br = Math.sin(v.tm * 1.9 + u.id) * 0.018; // 1.86.0: köyde bankta oturan: kupa yok, eller dizlerde
  if (!v.mug) { v.mug = mesh(CYL(0.05, 0.045, 0.12, 8), mat.wood, 0, -0.07, 0.07); v.mug.rotation.x = Math.PI / 2; v.wristR.add(v.mug); }
  v.mug.visible = ins; v.sh.visible = v.swordGroup.visible = v.bowGroup.visible = false; // silahlar kenara bırakılır
  v.body.position.set(0, -0.32 - (v.hipD || 0), 0); v.body.rotation.set(0, 0, 0);
  v.legL.rotation.set(-1.48, 0, 0.1); v.legR.rotation.set(-1.48, 0, -0.1); v.shinL.rotation.x = 1.42; v.shinR.rotation.x = 1.5;
  v.upper.rotation.set(0.1 - 0.1 * dr + br, 0, 0);
  v.armR.rotation.set(-0.6 - 0.45 * dr, -0.25 * dr, 0); v.foreR.rotation.set(-0.95 - 1.05 * dr, 0, 0); v.wristR.rotation.set(0.1 + 0.2 * dr, 0, 0);
  v.armL.rotation.set(-0.55, 0.15, 0); v.foreL.rotation.set(-1.0, 0.35, 0); v.wristL.rotation.set(0, 0, 0);
  if (!ins) { v.armR.rotation.set(-0.28, 0, 0.12); v.foreR.rotation.set(-0.75, 0, 0); v.armL.rotation.set(-0.28, 0, -0.12); v.foreL.rotation.set(-0.75, 0, 0); }
  const me = myUnitNow(); let look = Math.sin(t * 0.5) * 0.25;
  if (me && me !== u && innIn(me) === ins) { const dx = me.x - u.x, dz = me.z - u.z; if (dx * dx + dz * dz < 9) look = clamp(angDiff(Math.atan2(dx, dz), yaw), -1.1, 1.1); }
  v.hLook = (v.hLook || 0) + (look - (v.hLook || 0)) * 0.08;
  v.head.rotation.set(-0.08 - 0.18 * dr, v.hLook, 0);
}
const innTag = u => {
  if (u.player >= 0) return '';
  if (!innIn(u)) return koyTag(u); // 1.86.0: köyde muhtar, tüccar, gönüllü
  const k = u.troopKey || '';
  if (k === 'civb') return '🍺 Hancı'; if (k === 'inf3') return '🗡️ Paralı asker';
  if (k.startsWith('civn')) { const d = npcDef(+k.slice(4)); return d ? `${d.P.ic} ${d.n}` : ''; }
  return '';
};
