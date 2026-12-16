// ---------- 1.37 (Aşama 4): ŞEHİRLER ARASI TİCARET KERVANLARI ----------
// Kervan yalnızca şehirden şehre, yol ağı üzerinden yürür; atlı ağırlıklı muhafızı vardır.
// Düşman lordlar ve güçlü çeteler yağmalayabilir; oyuncu dost/tarafsız kervandan erzak alır ya da pusu kurup yağmalar.
const CARAVAN_N = 10;
// Kilitlenilen hedef: L lord, b çete, cv kervan, ho sığınak
function followTarget(f) {
  const W = worldState;
  if (f.k === 'L') return W.lords.find(l => l.id === f.id);
  if (f.k === 'cv') return (W.caravans || []).find(c => c.id === f.id);
  if (f.k === 'ho') return (W.hideouts || []).find(h => h.id === f.id);
  return W.bandits.find(b => b.id === f.id);
}
// Karşılaşmanın hedefi (karar penceresi ve savaş sonu için)
function encTarget(kind, id) {
  const W = worldState;
  if (kind === 'lord') return W.lords.find(l => l.id === id);
  if (kind === 'caravan') return (W.caravans || []).find(c => c.id === id);
  if (kind === 'hideout') return (W.hideouts || []).find(h => h.id === id);
  return W.bandits.find(b => b.id === id);
}
// Oyuncu birliği ortağıyla birlikte mi? (ikisi de serbest ve 28 m içinde)
function encTogether() {
  const P = worldState.parties;
  return mode !== 'solo' && PL(0).captive <= 0 && PL(1).captive <= 0 && !P[0].inS && !P[1].inS && Math.hypot(P[0].x - P[1].x, P[0].z - P[1].z) < 28;
}
const caravanCities = () => SETTLEMENTS.filter(s => s.type === 'city');
function pickCaravanDest(from) {
  const cities = caravanCities().filter(c => c !== from);
  const ok = cities.filter(c => !atWar(from.owner, c.owner));
  const pool = ok.length ? ok : cities;
  // yakın şehirler daha sık seçilir (uzun yolculuklar seyrek)
  pool.sort((a, b) => Math.hypot(a.x - from.x, a.z - from.z) - Math.hypot(b.x - from.x, b.z - from.z));
  return pool[Math.min(pool.length - 1, Math.floor(Math.random() * Math.random() * pool.length))];
}
function caravanRoster() {
  // Özellikle atlı kervan muhafızlarından oluşan güçlü refakatçi birliği
  const r = createEmptyRoster();
  r.cav2 = 4; r.cav3 = 3; r.inf2 = 3; r.rng2 = 2;
  return r;
}
function spawnCaravan(id) {
  const cities = caravanCities();
  const from = cities[Math.floor(Math.random() * cities.length)];
  const to = pickCaravanDest(from);
  const roster = caravanRoster();
  const [x, z] = dryPt(from.x + 6, from.z + 6);
  return {
    id, name: `${from.name} Kervanı`, k: from.owner,
    fromId: from.id, toId: to.id, route: roadRoute(from.id, to.id), ri: 0,
    x, z, yaw: 0, nv: null,
    roster, power: calcRosterPower(roster, 75),
    goods: 140 + Math.floor(Math.random() * 140), // yağmalanabilir ticaret malı değeri
    food: 25,
    dead: 0, respawn: 0, calm: 0
  };
}
// Haritadaki görünüş: önde atlı muhafız, arkada tenteli yük arabası
function makeCaravanPawn(k) {
  const g = new THREE.Group();
  const guard = makeMapPawn(mat.roofK[k] || mat.roofBlue, flagMat(k));
  guard.scale.setScalar(0.82);
  guard.position.set(0, 0, 1.3);
  const cart = new THREE.Group();
  cart.add(
    mesh(BOX(1.3, 0.55, 2.0), mat.wood, 0, 0.75, -1.0),
    mesh(BOX(1.36, 0.85, 1.85), mat.canvas, 0, 1.4, -1.0),
    mesh(CYL(0.45, 0.45, 0.14, 10), mat.dark, -0.72, 0.45, -1.0),
    mesh(CYL(0.45, 0.45, 0.14, 10), mat.dark, 0.72, 0.45, -1.0)
  );
  cart.children[2].rotation.z = cart.children[3].rotation.z = Math.PI / 2;
  g.add(guard, cart);
  return g;
}
// Dünya adımı: true dönerse bir karar penceresi açıldı (dünya o kare durur)
function stepCaravans(dt) {
  const W = worldState;
  W.caravans = W.caravans || [];
  while (W.caravans.length < CARAVAN_N) W.caravans.push(spawnCaravan(W.caravans.length + 1));
  for (const cv of W.caravans) {
    if (cv.dead) {
      cv.respawn -= dt;
      if (cv.respawn <= 0) Object.assign(cv, spawnCaravan(cv.id));
      continue;
    }
    cv.calm = Math.max(0, (cv.calm || 0) - dt);
    const dest = SETTLEMENTS.find(s => s.id === cv.toId);
    if (!dest) { cv.dead = 1; cv.respawn = 10; continue; }
    if (!cv.route || !cv.route.length) { cv.route = roadRoute(cv.fromId, cv.toId); cv.ri = 0; }
    // Yol ağında sıradaki yerleşkeye doğru (ırmağı köprüden geçer)
    let wp = SETTLEMENTS.find(s => s.id === cv.route[Math.min(cv.ri, cv.route.length - 1)]) || dest;
    if (wp !== dest && Math.hypot(wp.x - cv.x, wp.z - cv.z) < 6) { cv.ri++; cv.nv = null; wp = SETTLEMENTS.find(s => s.id === cv.route[cv.ri]) || dest; }
    const sp = 7.4 * terrainSpeed(cv.x, cv.z, 0.85);
    const [wx, wz] = navTarget(cv, wp.x, wp.z, dt);
    const ox = cv.x, oz = cv.z;
    navStep(cv, wx, wz, sp * dt);
    if (Math.hypot(cv.x - ox, cv.z - oz) > 1e-3) cv.yaw = turnTo(cv.yaw || 0, Math.atan2(cv.x - ox, cv.z - oz), 7 * dt);
    // Hedef şehre ulaştı: mallarını sattı, yeni bir dost/tarafsız şehir seçer
    if (Math.hypot(dest.x - cv.x, dest.z - cv.z) < 7) {
      cv.fromId = dest.id; cv.k = dest.owner; cv.name = `${dest.name} Kervanı`;
      const nx = pickCaravanDest(dest);
      cv.toId = nx.id; cv.route = roadRoute(dest.id, nx.id); cv.ri = 0;
      cv.goods = 140 + Math.floor(Math.random() * 140); cv.food = 25; cv.nv = null;
      // Yol boyunca eriyen muhafız şehirde tamamlanır
      const full = caravanRoster();
      for (const k in full) cv.roster[k] = Math.max(cv.roster[k] || 0, full[k]);
      cv.power = calcRosterPower(cv.roster, 75);
      continue;
    }
    // Düşman lordlar kervana saldırabilir
    for (const L of W.lords) {
      if (L.dead || L.inS || L.army || !atWar(L.k, cv.k)) continue;
      if (Math.hypot(L.x - cv.x, L.z - cv.z) < 4.2) {
        const res = autoResolve(L.power, cv.power);
        if (res.aWins) {
          shrinkRoster(L.roster, res.winLoss * 0.6); L.power = calcRosterPower(L.roster, 75);
          cv.dead = 1; cv.respawn = 90;
          if (nearAnyPlayer(cv.x, cv.z) || cv.k === 0) wnews(`💰 ${L.n} (${KINGDOMS[L.k].n}), ${cv.name} mallarını yağmaladı!`, cv.k === 0 ? 1 : 0);
        } else {
          shrinkRoster(cv.roster, res.winLoss); cv.power = calcRosterPower(cv.roster, 75);
          shrinkRoster(L.roster, res.loseLoss * 0.5); L.power = calcRosterPower(L.roster, 75);
          L.calm = 20; L.st = 'idle';
          if (partyCount(L) < 4) killLord(L);
        }
        break;
      }
    }
    if (cv.dead) continue;
    // Güçlü haydut çeteleri kervana saldırabilir
    for (const b of W.bandits) {
      if (b.dead || b.hunt || b.hid) continue;
      if (Math.hypot(b.x - cv.x, b.z - cv.z) < 4.2 && b.power >= cv.power * 0.85) {
        const res = autoResolve(b.power, cv.power);
        if (res.aWins) {
          shrinkRoster(b.roster, res.winLoss * 0.7); b.power = calcRosterPower(b.roster, 70);
          cv.dead = 1; cv.respawn = 95;
          if (nearAnyPlayer(cv.x, cv.z) || cv.k === 0) wnews(`💀 ${b.name}, ${cv.name} kervanını yağmaladı!`, cv.k === 0 ? 1 : 0);
        } else {
          shrinkRoster(cv.roster, res.winLoss); cv.power = calcRosterPower(cv.roster, 75);
          b.dead = 1; b.respawn = 45;
          if (nearAnyPlayer(cv.x, cv.z)) wnews(`🛡️ ${cv.name} muhafızları ${b.name} çetesini püskürttü.`);
        }
        break;
      }
    }
    if (cv.dead || cv.calm > 0) continue;
    // Düşman kervana kilitlenip yetişen oyuncu: saldırı kararı (dost kervanda konuşma penceresi oyuncunun ekranında açılır)
    for (const sl of mode === 'solo' ? [0] : [0, 1]) {
      const p = W.parties[sl];
      if (PL(sl).captive > 0 || p.inS) continue;
      const followed = p.fol && p.fol.k === 'cv' && p.fol.id === cv.id;
      if (followed && hostileToPlayer(cv.k, sl) && Math.hypot(p.x - cv.x, p.z - cv.z) < 4.2) {
        p.fol = null;
        startCaravanFight(sl, cv);
        return true;
      }
    }
  }
  return false;
}
function startCaravanFight(slot, cv) {
  const P = worldState.parties, d = Math.hypot(P[slot].x - cv.x, P[slot].z - cv.z);
  offerEncounter('caravan', cv, encTogether(), slot === 0 ? d : 1e9, slot === 1 ? d : 1e9);
}
// Konuşma penceresi (kervanbaşı): ticaret ya da pusu
function talkCaravan(slot, id, a, say) {
  const ps = PL(slot), p = worldState.parties[slot];
  const cv = (worldState.caravans || []).find(c => c.id === id);
  if (!cv || cv.dead) return say('Kervan artık yolda değil.');
  if (Math.hypot(p.x - cv.x, p.z - cv.z) > 16) return say(`${cv.name} çok uzakta; yanına git.`);
  const hostile = hostileToPlayer(cv.k, slot);
  if (a === 'buy') {
    if (hostile) return say('Kervanbaşı: "Düşmana mal satmam!"');
    if (cv.food < 5) return say('Kervanbaşı: "Erzağımız tükendi, bir sonraki şehirde yükleyeceğiz."');
    const cost = priceOf(slot, 28);
    if (ps.gold < cost) return say(`Erzak için ${cost}🪙 gerekir.`);
    const n = Math.min(15, cv.food);
    ps.gold -= cost; ps.food += n; cv.food -= n;
    return say(`Kervanbaşı ${n} erzak sattı (−${cost}🪙). Yolun açık olsun!`);
  }
  if (a === 'attack') {
    if (cv.k === 0) return say('Kendi sancağının kervanını yağmalayamazsın.');
    if (ps.sworn === cv.k || ps.merc === cv.k) return say('Bağlı olduğun krallığın kervanına saldıramazsın.');
    if (!hostile) {
      warTrust(cv.k, (worldState.truce || [])[cv.k] > 0);
      worldState.kw[cv.k] = 1; if (worldState.truce) worldState.truce[cv.k] = 0;
      addKRel(slot, cv.k, -20);
      wnews(`⚔️ ${names[slot]}, ${cv.name} kervanına pusu kurdu: ${KINGDOMS[cv.k].n} artık Sancak'a düşman!`, 1);
    }
    return startCaravanFight(slot, cv);
  }
}
