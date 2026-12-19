// ---------- 1.38: 5 BÖLGESEL HAYDUT KAMPI (KEŞİF VE BÖLGE İÇİ YENİDEN KURULMA) ----------
// Her kamp bir ormana / tematik bölgeye bağlıdır. Başta gizlidir (mini haritada yok); oyuncu 180 m'ye yaklaşınca keşfedilir.
// Temizlenince ölçülü ganimet ve %55 olasılıkla 2–5 esir askerin kurtarılması; 6 dakika sonra aynı bölgede başka bir yerde, yine gizli kurulur.
const CAMP_REGIONS = [
  { id: 1, name: 'Batı Karaorman Kampı', rx: -980, rz: -160, rad: 260, tpl: 1 },   // Arion ormanları
  { id: 2, name: 'Kuzeybatı Meşe İni', rx: -860, rz: -960, rad: 260, tpl: 1 },     // Valen ormanları
  { id: 3, name: 'Kuzeydoğu Çamlık Kampı', rx: 880, rz: -940, rad: 260, tpl: 3 },  // Severia taygası
  { id: 4, name: 'Doğu Bozkır Sığınağı', rx: 980, rz: 120, rad: 260, tpl: 2 },     // Kayra bozkırı
  { id: 5, name: 'Güney Kaya Geçidi İni', rx: -120, rz: 980, rad: 260, tpl: 4 }    // Safarid kayalıkları
];
const HO_ROSTER = { inf1: 7, inf2: 6, rng1: 5, rng2: 4, cav1: 2 }; // 24 haydut + Sığınak Reisi
const CAMP_DISCOVER_R = 180;
// Bölge içinde rastgele geçerli nokta: kuru, yoldan uzak, yerleşkelerden uzak; birkaç aday içinden en ormanlık olanı
function pickRegionCampPos(reg) {
  let best = null, bs = -1e9, found = 0;
  for (let i = 0; i < 80 && found < 10; i++) {
    const a = Math.random() * TAU, r = 40 + Math.random() * (reg.rad - 40);
    const px = Math.round(clamp(reg.rx + Math.cos(a) * r, -WORLD_HALF + 110, WORLD_HALF - 110));
    const pz = Math.round(clamp(reg.rz + Math.sin(a) * r, -WORLD_HALF + 110, WORLD_HALF - 110));
    if (wet(px, pz, 12) || distRoad(px, pz) <= 14 || SETTLEMENTS.some(s => Math.hypot(s.x - px, s.z - pz) < (s.type === 'village' ? 42 : 60))) continue;
    if (worldState && (worldState.hideouts || []).some(o => o.regId !== reg.id && Math.hypot(o.x - px, o.z - pz) < 80)) continue;
    found++;
    const sc = forestN(px, pz) + Math.random() * 0.3;
    if (sc > bs) { bs = sc; best = [px, pz]; }
  }
  return best || banditCamp(reg.rx, reg.rz).map(Math.round);
}
function createRegionalCamp(reg) {
  const [x, z] = pickRegionCampPos(reg);
  const roster = createEmptyRoster();
  for (const k in HO_ROSTER) roster[k] = HO_ROSTER[k];
  return { id: reg.id, regId: reg.id, name: reg.name, x, z, roster, power: calcRosterPower(roster, 70), discovered: false, cleared: 0, respawn: 0, heal: 0 };
}
function stepHideouts(dt) {
  const W = worldState;
  if (!W.hideouts || !W.hideouts.length) W.hideouts = CAMP_REGIONS.map(createRegionalCamp);
  const slots = mode === 'solo' ? [0] : [0, 1];
  for (const h of W.hideouts) {
    if (h.cleared) {
      h.respawn -= dt;
      if (h.respawn <= 0) Object.assign(h, createRegionalCamp(CAMP_REGIONS.find(r => r.id === h.regId) || CAMP_REGIONS[0])); // aynı bölgede, yeniden gizli
      continue;
    }
    // Keşif: oyuncu birliği 180 m'ye girince kamp haritaya işlenir
    if (!h.discovered) {
      for (const sl of slots) {
        const p = W.parties[sl];
        if (PL(sl).captive > 0 || Math.hypot(p.x - h.x, p.z - h.z) > CAMP_DISCOVER_R) continue;
        h.discovered = true;
        wnews(`🏕️ Haydut kampı keşfedildi: ${h.name}!`, 1);
        break;
      }
    }
    // Kayıp veren kamp zamanla eski kalabalığına döner
    h.heal = (h.heal || 0) + dt;
    if (h.heal > 20) {
      h.heal = 0;
      for (const k in HO_ROSTER) if ((h.roster[k] || 0) < HO_ROSTER[k]) { h.roster[k] = (h.roster[k] || 0) + 1; break; }
      h.power = calcRosterPower(h.roster, 70);
    }
    // Kampa kilitlenip yetişen oyuncu: baskın kararı
    for (const sl of slots) {
      const p = W.parties[sl];
      if (PL(sl).captive > 0 || p.inS || !(p.fol && p.fol.k === 'ho' && p.fol.id === h.id)) continue;
      const d = Math.hypot(p.x - h.x, p.z - h.z);
      if (d < 6.5) {
        p.fol = null;
        offerEncounter('hideout', h, encTogether(), sl === 0 ? d : 1e9, sl === 1 ? d : 1e9);
        return true;
      }
    }
  }
  return false;
}
// Kazıklı ahşap çit halkası, 3 koyu çadır ve ortada kamp ateşi
// 1.47.11: Blender sığınak modeli. Bölgeye göre: ormanlar orman kampı, "in"ler mağara, bozkır kazıklı çit.
// Doğal zemine oturur: ayak izinin en alçak ve en yüksek arazisinin ortasına (userData.y0). Model yoksa eski çizim.
const HIDEOUT_STYLE = { 1: 'Forest', 2: 'Cave', 3: 'Forest', 4: 'Palisade', 5: 'Cave' };
function makeHideoutView(h) {
  const key = 'Bandit_Hideout_' + (HIDEOUT_STYLE[h.regId] || 'Palisade');
  const g = MODELS[key] && worldModelInstance(key, mat.roofRed);
  if (!g) { clearTreesAt(h.x, h.z, 14); return makeHideoutMesh(); }
  const b = modelBox(key);
  const yaw = ((h.x * 0.37 + h.z * 0.11) % TAU + TAU) % TAU, c = Math.cos(yaw), sn = Math.sin(yaw);
  let lo = 1e9, hi = -1e9;
  for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) {
    const lx = b.min.x + (b.max.x - b.min.x) * i / 4, lz = b.min.z + (b.max.z - b.min.z) * j / 4, y = HW(h.x + lx * c + lz * sn, h.z - lx * sn + lz * c);
    lo = Math.min(lo, y); hi = Math.max(hi, y);
  }
  g.rotation.y = yaw; g.userData.y0 = (lo + hi) / 2;
  clearTreesAt(h.x, h.z, Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2 + 5); // kamp açıklığındaki ağaçlar kalkar
  return g;
}
function makeHideoutMesh() {
  const g = new THREE.Group(), B = GB();
  for (let i = 0; i < 18; i++) {
    if (i === 0 || i === 1) continue; // giriş açıklığı
    const a = (i + 0.5) / 18 * TAU, h = 1.7 + (i % 3) * 0.2;
    B.add('beam', CYL(0.12, 0.15, h, 5), Math.sin(a) * 4.4, h / 2, Math.cos(a) * 4.4);
    B.add('beam', CONE(0.13, 0.35, 5), Math.sin(a) * 4.4, h + 0.17, Math.cos(a) * 4.4); // sivri uç
  }
  for (const [tx, tz, ry] of [[-1.7, -1.2, 0.4], [1.8, -1.0, -0.5], [0, -2.5, 0]]) {
    B.add('dark', PRISM(), tx, 0.62, tz, 0, ry, 0, 2.2 / 1.732, 1.8 / 1.5, 2.6);
  }
  B.add('stoneTD', CYL(0.7, 0.8, 0.25, 8), 0, 0.12, 1.2); // ateş çukuru
  for (const [x, z, r] of [[-2.3, 2.2, 0.3], [2.4, 2.0, -0.4]]) B.add('wood', CYL(0.22, 0.22, 1.4, 6), x, 0.22, z, 0, r, Math.PI / 2); // oturma kütükleri
  g.add(B.build('hideout'));
  const fire = new THREE.Mesh(CONE(0.38, 0.8, 6), HO_FIRE_M);
  fire.position.set(0, 0.6, 1.2); g.add(fire); g.userData.fire = fire;
  const pole = mesh(CYL(0.06, 0.08, 3.6, 6), mat.wood, 1.2, 1.8, 3.6); g.add(pole); // haydut sancağı
  const cloth = new THREE.Mesh(HO_FLAG_G, flagMat('b')); cloth.position.set(1.25, 3.0, 3.6); g.add(cloth);
  return g;
}
const HO_FIRE_M = new THREE.MeshBasicMaterial({ color: 0xff6a1a });
const HO_FLAG_G = new THREE.PlaneGeometry(1.6, 1.0).translate(0.8, 0, 0);
// 1.38.5: dünya haritasında kuşatma ordugâhı (4 çadır ve kamp ateşi)
function makeSiegeCampMesh() {
  const g = new THREE.Group(), B = GB();
  for (const [tx, tz, ry] of [[-2.1, -1.3, 0.35], [2.1, -1.2, -0.4], [-1.5, 1.8, 2.4], [1.7, 1.6, -2.3]]) B.add('dark', PRISM(), tx, 0.62, tz, 0, ry, 0, 2.1 / 1.732, 1.7 / 1.5, 2.4);
  B.add('stoneTD', CYL(0.65, 0.75, 0.22, 8), 0, 0.11, 0);
  g.add(B.build('siegeCamp'));
  const fire = new THREE.Mesh(CONE(0.35, 0.75, 6), HO_FIRE_M);
  fire.position.set(0, 0.55, 0); g.add(fire); g.userData.fire = fire;
  return g;
}
// Sığınak temizlendiğinde (finalizeBattleRewards → enc.kind === 'hideout'): ganimet değeri döner, esir kurtarma burada
function rewardHideoutCleared(slots, hideout) {
  hideout.cleared = 1;
  hideout.respawn = 360; // 6 dakika sonra başka bölgede yeniden kurulur
  const loot = 95 + Math.floor(Math.random() * 65); // ölçülü ganimet
  for (const sl of slots) {
    const ps = PL(sl), p = worldState.parties[sl];
    ps.renown += 5;
    // Esir asker kurtarma ihtimali (%55: 2–5 arası orta seviye asker)
    if (Math.random() < 0.55) {
      const room = partyCap(sl) - partyCount(p);
      const rescued = Math.min(room, 2 + Math.floor(Math.random() * 4));
      if (rescued > 0) {
        const pool = ['inf2', 'inf3', 'rng2', 'cav2'];
        for (let i = 0; i < rescued; i++) {
          const k = pool[Math.floor(Math.random() * pool.length)];
          p.roster[k] = (p.roster[k] || 0) + 1;
        }
        wnews(`🔓 ${names[sl]}, ${hideout.name} baskınında ${rescued} esir askeri kurtarıp birliğine kattı!`, 1);
      } else if (room <= 0) wnews(`⛓️ ${names[sl]}: ${hideout.name} içinde esirler vardı ama birliğinde yer yoktu; yollarına gittiler.`, 1);
    }
  }
  wnews(`🔥 ${hideout.name} temizlendi! (+${loot}🪙 ganimet)`, 1);
  return loot;
}
