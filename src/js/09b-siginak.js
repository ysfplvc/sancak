// ---------- 1.37 (Aşama 4): HAYDUT SIĞINAKLARI ----------
// Ormanlık ve dağlık yerlerde kazıklı çit, çadırlar ve kamp ateşi. İçeride kalabalık bir çete bekler;
// temizlenince ölçülü ganimet ve %55 olasılıkla 2–5 esir askerin kurtarılması. 6 dakika sonra başka bir yerde yeniden kurulur.
const HIDEOUT_N = 7;
// İlk 7 yer başlangıçta doludur; diğerleri yeniden kurulma yerleri (dünya konumu, ölçeklenmez)
const HIDEOUT_SPOTS = [
  { id: 1, name: 'Karaorman Sığınağı', x: -390, z: -210 },
  { id: 2, name: 'Kurtboğazı İni', x: 320, z: -280 },
  { id: 3, name: 'Bozkır Çukuru', x: -240, z: 360 },
  { id: 4, name: 'Kızılvadi Sığınağı', x: 460, z: 220 },
  { id: 5, name: 'Ayaztepe Kampı', x: 580, z: -610 },
  { id: 6, name: 'Gölgepınar İni', x: -640, z: 420 },
  { id: 7, name: 'Taşlıgeçit Sığınağı', x: 110, z: 680 },
  { id: 8, name: 'Sisliorman İni', x: -560, z: -700 },
  { id: 9, name: 'Kartalkaya Kampı', x: 800, z: 720 },
  { id: 10, name: 'Yılanlıdere Sığınağı', x: -820, z: -300 },
  { id: 11, name: 'Kuzgunyuva', x: 40, z: -860 }
];
const HO_ROSTER = { inf1: 8, inf2: 7, rng1: 5, rng2: 4, cav1: 2 }; // 26 haydut
// Sığınak yeri: çete kampı kuralları + şehir/kaleden en az 70 m, köyden 40 m uzak; ormanlık ve yüksek yer yeğlenir
const hoSpotCache = {};
function hideoutSpot(def) {
  if (hoSpotCache[def.id]) return hoSpotCache[def.id];
  const ok = (x, z) => banditCampOk(x, z) && SETTLEMENTS.every(s => Math.hypot(s.x - x, s.z - z) >= (s.type === 'village' ? 40 : 70));
  let best = null, bs = -1e9;
  for (let r = 0; r < 140; r += 6) for (let a = 0; a < (r ? 16 : 1); a++) {
    const x = def.x + Math.cos(a * TAU / 16) * r, z = def.z + Math.sin(a * TAU / 16) * r;
    if (!ok(x, z)) continue;
    const sc = forestN(x, z) * 3 + HW(x, z) * 0.08 - r * 0.02;
    if (sc > bs) { bs = sc; best = [Math.round(x), Math.round(z)]; }
  }
  return (hoSpotCache[def.id] = best || banditCamp(def.x, def.z));
}
// Ağaçlar sığınak alanının (çit halkası) içine dikilmez — tüm olası yerler için
function nearHideout(x, z, r) {
  for (const d of HIDEOUT_SPOTS) { const [hx, hz] = hideoutSpot(d); if (Math.abs(hx - x) < r && Math.abs(hz - z) < r && Math.hypot(hx - x, hz - z) < r) return true; }
  return false;
}
function createHideout(def) {
  const [x, z] = hideoutSpot(def);
  const roster = createEmptyRoster();
  for (const k in HO_ROSTER) roster[k] = HO_ROSTER[k];
  return { id: def.id, spot: def.id, name: def.name, x, z, roster, power: calcRosterPower(roster, 70), cleared: 0, respawn: 0, heal: 0 };
}
// Sığınağı başka (boş) bir yerde yeniden kurar
function relocateHideout(h) {
  const used = new Set(worldState.hideouts.filter(o => o !== h && !o.cleared).map(o => o.spot));
  const free = HIDEOUT_SPOTS.filter(d => d.id !== h.spot && !used.has(d.id));
  const def = free.length ? free[Math.floor(Math.random() * free.length)] : HIDEOUT_SPOTS.find(d => d.id === h.spot);
  const fresh = createHideout(def);
  Object.assign(h, fresh, { id: h.id });
}
function stepHideouts(dt) {
  const W = worldState;
  if (!W.hideouts) W.hideouts = HIDEOUT_SPOTS.slice(0, HIDEOUT_N).map(d => createHideout(d));
  for (const h of W.hideouts) {
    if (h.cleared) {
      h.respawn -= dt;
      if (h.respawn <= 0) {
        relocateHideout(h);
        if (nearAnyPlayer(h.x, h.z)) wnews(`💀 Yakınlarda yeni bir haydut sığınağı kuruldu: ${h.name}.`);
      }
      continue;
    }
    // Kayıp veren sığınak zamanla eski kalabalığına döner
    h.heal = (h.heal || 0) + dt;
    if (h.heal > 20) {
      h.heal = 0;
      for (const k in HO_ROSTER) if ((h.roster[k] || 0) < HO_ROSTER[k]) { h.roster[k] = (h.roster[k] || 0) + 1; break; }
      h.power = calcRosterPower(h.roster, 70);
    }
    // Sığınağa kilitlenip yetişen oyuncu: baskın kararı
    for (const sl of mode === 'solo' ? [0] : [0, 1]) {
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
