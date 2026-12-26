// ---------- 1.37 (Aşama 4): ŞEHİRLER ARASI TİCARET KERVANLARI ----------
// Kervan yalnızca şehirden şehre, yol ağı üzerinden yürür; atlı ağırlıklı muhafızı vardır.
// Düşman lordlar ve güçlü çeteler yağmalayabilir; oyuncu dost/tarafsız kervandan erzak alır ya da pusu kurup yağmalar.
const CARAVAN_N = 10;
const PCARAVAN_COST = 800, PCARAVAN_CAP = 200, PCARAVAN_REFUND = 300, PCARAVAN_MAX_QTY = 30;
// 1.51.0: oyuncu başına en çok 4 kervan; her biri kurulduğu şehre en yakın 10 şehir arasında kendi başına ticaret yapar
const PCARAVAN_MAX = 4, PCARAVAN_RING = 10;
const playerCaravans = slot => (worldState.caravans || []).filter(c => !c.dead && c.owner === slot);
const cvRing = home => caravanCities().filter(c => c.id !== home.id).sort((a, b) => Math.hypot(a.x - home.x, a.z - home.z) - Math.hypot(b.x - home.x, b.z - home.z)).slice(0, PCARAVAN_RING);
// Kervanın gidebileceği şehirler: halkadaki, sahibine düşman olmayan ve kurulduğu şehrin krallığıyla savaşta olmayan şehirler
function cvAllowed(cv, home) {
  home = home || SETTLEMENTS.find(s => s.id === cv.home);
  if (!home) return [];
  return cvRing(home).concat([home]).filter(c => !hostileToPlayer(c.owner, cv.owner) && !(home.owner !== c.owner && atWar(home.owner, c.owner)));
}
// Sıradaki durak: kâr / yol uzunluğu en iyi olan şehir; hiçbirinde kâr yoksa rastgele bir şehre boş gider
function cvNextDest(cv, cur) {
  const ok = cvAllowed(cv).filter(c => c.id !== cur.id);
  if (!ok.length) return null;
  let best = null, bs = 0;
  for (const c of ok) {
    const same = playerCaravans(cv.owner).some(o => o !== cv && o.toId === c.id); // kardeş kervan zaten oraya gidiyorsa daha az çekici
    const est = estimateCaravanTrade(cur, c, cv.cap || 0), sc = est.profit / (Math.hypot(c.x - cur.x, c.z - cur.z) + 40) * (same ? 0.5 : 1);
    if (est.profit > 0 && sc > bs) { bs = sc; best = c; }
  }
  return best || ok[Math.floor(Math.random() * ok.length)];
}
function cvSetOff(cv, cur) {
  const nxt = cvNextDest(cv, cur);
  if (!nxt) return false;
  cv.wait = 0; cv.fromId = cur.id; cv.toId = nxt.id; cv.route = roadRoute(cur.id, nxt.id); cv.ri = 0; cv.nv = null;
  loadPlayerCaravan(cv, cur, nxt);
  return true;
}
function simGoodPrice(s, gk, shift) {
  const gi = TRADE_GOODS.findIndex(x => x.k === gk);
  if (gi < 0) return 1;
  const regMul = (REGION_TRADE[s.k] && REGION_TRADE[s.k][gk]) || 1.0;
  const varOff = (((s.id * 7 + gi * 3) % 17) / 16 - 0.5) * 0.16;
  return Math.max(1, Math.round(TRADE_GOODS[gi].base * (regMul + varOff) * (1 + clamp(shift, -0.4, 0.4))));
}
function estimateCaravanTrade(from, to, cap) {
  let best = { gk: '', qty: 0, cost: 0, profit: 0 };
  for (const tg of TRADE_GOODS) {
    let shB = goodShift(from.id, tg.k), shS = goodShift(to.id, tg.k);
    let spent = 0, rev = 0, qty = 0;
    for (let i = 0; i < PCARAVAN_MAX_QTY; i++) {
      const bp = simGoodPrice(from, tg.k, shB);
      const sp = Math.max(1, Math.round(simGoodPrice(to, tg.k, shS) * 0.85));
      if (spent + bp > cap || sp <= bp) break;
      spent += bp; rev += sp; qty++;
      shB = clamp(Math.round((shB + 0.01) * 1000) / 1000, -0.4, 0.4);
      shS = clamp(Math.round((shS - 0.01) * 1000) / 1000, -0.4, 0.4);
    }
    const profit = rev - spent;
    if (qty > 0 && profit > best.profit) best = { gk: tg.k, qty, cost: spent, profit };
  }
  return best;
}
function loadPlayerCaravan(cv, from, to) {
  const est = estimateCaravanTrade(from, to, cv.cap || 0);
  cv.cargo = { gk: '', qty: 0, cost: 0 };
  if (!est.gk) return;
  worldState.mkt = worldState.mkt || {};
  const m = worldState.mkt[from.id] || (worldState.mkt[from.id] = { tahil: 0, demir: 0, kumas: 0 });
  let shS = goodShift(to.id, est.gk), qty = 0, spent = 0;
  for (let i = 0; i < PCARAVAN_MAX_QTY; i++) {
    const bp = goodBuyPrice(cv.owner, from, est.gk);
    const sp = Math.max(1, Math.round(simGoodPrice(to, est.gk, shS) * 0.85));
    if (cv.cap < bp || sp <= bp) break;
    cv.cap -= bp; spent += bp; qty++;
    m[est.gk] = clamp(Math.round(((m[est.gk] || 0) + 0.01) * 1000) / 1000, -0.4, 0.4);
    shS = clamp(Math.round((shS - 0.01) * 1000) / 1000, -0.4, 0.4);
  }
  if (qty > 0) cv.cargo = { gk: est.gk, qty, cost: spent };
}
function sellPlayerCaravan(cv, dest) {
  const c = cv.cargo;
  if (!c || !c.gk || c.qty <= 0) {
    wnews(`🐫 ${cv.name}, ${dest.name} şehrine boş ulaştı · sermaye ${cv.cap}🪙.`, 1);
    return;
  }
  worldState.mkt = worldState.mkt || {};
  const m = worldState.mkt[dest.id] || (worldState.mkt[dest.id] = { tahil: 0, demir: 0, kumas: 0 });
  let rev = 0;
  for (let i = 0; i < c.qty; i++) {
    rev += goodSellPrice(cv.owner, dest, c.gk);
    m[c.gk] = clamp(Math.round(((m[c.gk] || 0) - 0.01) * 1000) / 1000, -0.4, 0.4);
  }
  const prof = rev - c.cost;
  const gName = (TRADE_GOODS.find(x => x.k === c.gk) || {}).n || c.gk;
  if (prof > 0) {
    const ownerShare = Math.round(prof * 0.8);
    PL(cv.owner).gold += ownerShare;
    cv.cap += rev - ownerShare;
    wnews(`🐫 ${cv.name} (${dest.name}): ${c.qty} ${gName} sattı · +${prof}🪙 kâr (sana +${ownerShare}🪙) · sermaye ${cv.cap}🪙.`, 1);
  } else {
    cv.cap += rev;
    wnews(`🐫 ${cv.name} (${dest.name}): ${c.qty} ${gName} sattı · ${prof}🪙 zarar · sermaye ${cv.cap}🪙.`, 1);
  }
  cv.cargo = { gk: '', qty: 0, cost: 0 };
}
// Oyuncu kervan kimliği: 200 + 10·slot + sıra (NPC kervanları 1–10)
const cvFreeNo = slot => { for (let n = 0; n < PCARAVAN_MAX; n++) if (!(worldState.caravans || []).some(c => c.id === 200 + slot * 10 + n)) return n; return -1; };
function makePlayerCaravan(slot, n, home, o = {}) {
  const roster = o.roster || caravanRoster();
  const [x, z] = o.x !== undefined ? dryPt(o.x, o.z) : dryPt(home.x + 6, home.z + 6);
  return {
    id: 200 + slot * 10 + n, owner: slot, name: `${names[slot]} Kervanı ${n + 1}`, k: 0, home: home.id,
    fromId: o.fromId ?? home.id, toId: o.toId ?? home.id,
    route: roadRoute(o.fromId ?? home.id, o.toId ?? home.id), ri: 0, x, z, yaw: 0, nv: null,
    roster, power: calcRosterPower(roster, 75),
    cap: o.cap ?? PCARAVAN_CAP, cargo: o.cargo || { gk: '', qty: 0, cost: 0 },
    goods: 0, food: 25, dead: 0, respawn: 0, calm: 0, atk: null, wait: o.wait ? 1 : 0
  };
}
function createPlayerCaravan(slot, home) {
  const n = cvFreeNo(slot);
  if (n < 0) return null;
  const cv = makePlayerCaravan(slot, n, home);
  worldState.caravans = worldState.caravans || [];
  worldState.caravans.push(cv);
  if (!cvSetOff(cv, home)) cv.wait = 1;
  return cv;
}
function disbandPlayerCaravan(slot, reason = '', id = 0) {
  const cv = playerCaravans(slot).find(c => !id || c.id === id);
  if (!cv) return 0;
  const back = PCARAVAN_REFUND + (cv.cap || 0) + (cv.cargo ? cv.cargo.cost || 0 : 0);
  PL(slot).gold += back;
  worldState.caravans = worldState.caravans.filter(c => c !== cv);
  wnews(`🐫 ${cv.name} dağıtıldı${reason ? ` (${reason})` : ''}: +${back}🪙 iade edildi.`, 1);
  lastRenderedSettleKey = '';
  return back;
}
function robPlayerCaravan(cv, byName = '') {
  if (!cv) return;
  worldState.caravans = (worldState.caravans || []).filter(c => c !== cv);
  wnews(`💀 ${cv.name}${byName ? ` (${byName} tarafından)` : ''} soyuldu! Mal ve sermaye kaybedildi.`, 1);
  lastRenderedSettleKey = '';
}
function caravanCargoText(cv) {
  if (!cv || !cv.cargo || !cv.cargo.qty) return 'boş';
  const g = TRADE_GOODS.find(x => x.k === cv.cargo.gk);
  return `${cv.cargo.qty} ${g ? g.n : cv.cargo.gk}`;
}
// Kilitlenilen hedef: L lord, b çete, cv kervan, ho sığınak
function followTarget(f) {
  const W = worldState;
  if (f.k === 'L') return W.lords.find(l => l.id === f.id);
  if (f.k === 'ke') return kesFollow(f.id); // 1.97.0: eşlik edilen kervan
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
  return mode !== 'solo' && PL(0).captive <= 0 && PL(1).captive <= 0 && !P[0].inS && !P[1].inS && coDist() <= CO_NEAR;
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
  g.add(guard, cart); g.userData.gp = guard; g.userData.skel = guard.userData.skel; // 1.59.0: muhafızın atı adım atar
  return g;
}
// Dünya adımı: true dönerse bir karar penceresi açıldı (dünya o kare durur)
function stepCaravans(dt) {
  const W = worldState;
  W.caravans = W.caravans || [];
  let npcCount = W.caravans.filter(c => !(c.owner >= 0)).length;
  for (let id = 1; npcCount < CARAVAN_N; id++) {
    if (!W.caravans.some(c => c.id === id)) { W.caravans.push(spawnCaravan(id)); npcCount++; }
  }
  for (const cv of [...W.caravans]) {
    const isPl = cv.owner >= 0;
    if (cv.dead) {
      if (isPl) continue;
      cv.respawn -= dt;
      if (cv.respawn <= 0) Object.assign(cv, spawnCaravan(cv.id));
      continue;
    }
    cv.calm = Math.max(0, (cv.calm || 0) - dt);
    if (isPl) {
      if (cv.atk) {
        const att = encTarget(cv.atk.kind, cv.atk.id);
        if (!att || att.dead) { cv.atk = null; cv.calm = 12; continue; }
        const op = W.parties[cv.owner];
        if (op && PL(cv.owner).captive <= 0 && !op.inS && (Math.hypot(op.x - cv.x, op.z - cv.z) < 30 || Math.hypot(op.x - att.x, op.z - att.z) < 30)) {
          const d0 = Math.hypot(W.parties[0].x - att.x, W.parties[0].z - att.z);
          const d1 = Math.hypot(W.parties[1].x - att.x, W.parties[1].z - att.z);
          offerEncounter(cv.atk.kind, att, encTogether(), cv.owner === 0 ? d0 : 1e9, cv.owner === 1 ? d1 : 1e9);
          return true;
        }
        // saldırgan kervanın başında kalır
        att.x = cv.x + 2; att.z = cv.z + 2;
        cv.atk.t -= dt;
        if (cv.atk.t <= 0) {
          const res = autoResolve(att.power, cv.power), lordAtk = cv.atk.kind === 'lord';
          cv.atk = null;
          if (res.aWins) {
            shrinkRoster(att.roster, res.winLoss * 0.65); att.power = calcRosterPower(att.roster, 72);
            robPlayerCaravan(cv, att.n || att.name);
          } else {
            shrinkRoster(cv.roster, res.winLoss); cv.power = calcRosterPower(cv.roster, 75);
            if (lordAtk) { shrinkRoster(att.roster, res.loseLoss * 0.5); att.power = calcRosterPower(att.roster, 75); att.calm = 20; att.st = 'idle'; if (partyCount(att) < 4) killLord(att); }
            else { att.dead = 1; att.respawn = 45; }
            cv.calm = 15;
            wnews(`🛡️ ${cv.name} muhafızları ${att.n || att.name} saldırısını püskürttü!`, 1);
          }
        }
        continue;
      }
      if (cv.wait) { // gidecek şehir yoksa bekler; ara ara yeniden bakar
        cv.wt = (cv.wt || 0) - dt;
        if (cv.wt > 0) continue;
        cv.wt = 6;
        const cur = SETTLEMENTS.find(s => s.id === cv.fromId);
        if (!cur || !cvSetOff(cv, cur)) continue;
        lastRenderedSettleKey = '';
      }
    }
    const dest = SETTLEMENTS.find(s => s.id === cv.toId);
    if (!dest) { if (isPl) disbandPlayerCaravan(cv.owner); else { cv.dead = 1; cv.respawn = 10; } continue; }
    if (!cv.route || !cv.route.length) { cv.route = roadRoute(cv.fromId, cv.toId); cv.ri = 0; }
    // Yol ağında sıradaki yerleşkeye doğru (ırmağı köprüden geçer)
    let wp = SETTLEMENTS.find(s => s.id === cv.route[Math.min(cv.ri, cv.route.length - 1)]) || dest;
    if (wp !== dest && Math.hypot(wp.x - cv.x, wp.z - cv.z) < 6) { cv.ri++; cv.nv = null; wp = SETTLEMENTS.find(s => s.id === cv.route[cv.ri]) || dest; }
    const sp = 7.4 * terrainSpeed(cv.x, cv.z, 0.85);
    const [wx, wz] = navTarget(cv, wp.x, wp.z, dt);
    const ox = cv.x, oz = cv.z;
    navStep(cv, wx, wz, sp * dt);
    if (Math.hypot(cv.x - ox, cv.z - oz) > 1e-3) cv.yaw = turnTo(cv.yaw || 0, Math.atan2(cv.x - ox, cv.z - oz), 7 * dt);
    // Hedef şehre ulaştı: mallarını sattı, yeni yöne döner
    if (Math.hypot(dest.x - cv.x, dest.z - cv.z) < 7) {
      worldState.cvVis = worldState.cvVis || {};
      worldState.cvVis[dest.id] = Math.min(10, (worldState.cvVis[dest.id] || 0) + 1);
      const full = caravanRoster();
      for (const k in full) cv.roster[k] = Math.max(cv.roster[k] || 0, full[k]);
      cv.power = calcRosterPower(cv.roster, 75);
      cv.nv = null;
      if (isPl) {
        if (!hostileToPlayer(dest.owner, cv.owner)) sellPlayerCaravan(cv, dest);
        cv.fromId = dest.id;
        if (!cvSetOff(cv, dest)) {
          cv.wait = 1; cv.wt = 6;
          wnews(`⏳ ${cv.name}: gidilebilecek şehir kalmadı (savaş ya da düşmanlık), ${dest.name} yakınında bekliyor.`, 1);
        }
        lastRenderedSettleKey = '';
      } else {
        cv.fromId = dest.id; cv.k = dest.owner; cv.name = `${dest.name} Kervanı`;
        const nx = pickCaravanDest(dest);
        cv.toId = nx.id; cv.route = roadRoute(dest.id, nx.id); cv.ri = 0;
        cv.goods = 140 + Math.floor(Math.random() * 140); cv.food = 25;
      }
      continue;
    }
    // Düşman lordlar kervana saldırabilir
    for (const L of W.lords) {
      if (L.dead || L.inS || L.army || L.cu || (isPl ? !hostileToPlayer(L.k, cv.owner) : !atWar(L.k, cv.k))) continue;
      if (Math.hypot(L.x - cv.x, L.z - cv.z) < 4.2 && cv.calm <= 0) {
        if (isPl && pk(cv.owner, 'yoldostu') && Math.random() < 0.6) { cv.calm = 20; ev(['k', `🐫 ${cv.name}: gözcüler ${L.n} birliğini erken gördü, kervan yan yola saptı.`]); break; } // 1.98.0
        if (isPl) {
          cv.atk = { kind: 'lord', id: L.id, t: 20 };
          wnews(`⚠️ ${cv.name} saldırı altında! ${L.n} (${KINGDOMS[L.k].n}) yolunu kesti — 1 gün içinde yetiş!`, 1);
          break;
        }
        const res = autoResolve(L.power, cv.power);
        if (res.aWins) {
          shrinkRoster(L.roster, res.winLoss * 0.6); L.power = calcRosterPower(L.roster, 75);
          cv.dead = 1; cv.respawn = 90; warWear(cv.k, L.k, 2);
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
    if (cv.dead || cv.atk) continue;
    // Güçlü haydut çeteleri kervana saldırabilir
    for (const b of W.bandits) {
      if (b.dead || b.hunt || b.hid || b.tmp) continue;
      if (Math.hypot(b.x - cv.x, b.z - cv.z) < 4.2 && b.power >= cv.power * 0.85 && cv.calm <= 0) {
        if (isPl && pk(cv.owner, 'yoldostu') && Math.random() < 0.6) { cv.calm = 20; ev(['k', `🐫 ${cv.name}: gözcüler ${b.name} çetesini erken gördü, kervan yan yola saptı.`]); break; } // 1.98.0
        if (isPl) {
          cv.atk = { kind: 'field', id: b.id, t: 20 };
          wnews(`⚠️ ${cv.name} saldırı altında! ${b.name} yolunu kesti — 1 gün içinde yetiş!`, 1);
          break;
        }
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
    if (cv.dead || cv.atk || cv.calm > 0 || isPl) continue;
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
    const cost = cvFoodP(slot);
    if (ps.gold < cost) return say(`Erzak için ${cost}🪙 gerekir.`);
    const n = Math.min(15, cv.food, foodRoom(slot));
    if (n <= 0) return say('📦 Yükün dolu, erzağa yer yok.');
    ps.gold -= cost; addFood(slot, n, 'th'); cv.food -= n;
    return say(`Kervanbaşı ${n} tahıl sattı (−${cost}🪙). Yolun açık olsun!`);
  }
  if (a === 'attack') {
    if (cv.k === 0) return say('Kendi sancağının kervanını yağmalayamazsın.');
    if (ps.sworn === cv.k || ps.merc === cv.k) return say('Bağlı olduğun krallığın kervanına saldıramazsın.');
    if (!hostile) { // 1.94.0: hemen savaş çıkmaz; bağlı olduğun krallıkla (yoksa hanenle) aralarında gerginlik büyür
      addTenPl(slot, cv.k, 45, 'krv', 'yağmalanan ticaret kervanı'); addKRel(slot, cv.k, -15);
      if (!tenSide(slot)) warTrust(cv.k, (worldState.truce || [])[cv.k] > 0);
      wnews(`💰 ${names[slot]}, ${cv.name}'na pusu kurdu: ${KINGDOMS[cv.k].n} ile gerginlik arttı.`, 1);
    }
    return startCaravanFight(slot, cv);
  }
}
