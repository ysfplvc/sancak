// ---------- 1.4 KONAK: YERLEŞKEDE KALMAK, BEKLEMEK, BİRLİĞE KİLİTLENMEK ----------
// Giriş izni: kendi yerin, tımarın ve düşman olmayan krallıklar açık. Savaş olmasa da ilişki -20 ve altıysa düşmanca sayılır, kapılar kapalı
const HOSTILE_FAVOR = -20;
function canEnter(slot, s) {
  const ps = PL(slot);
  if (ps.captive > 0 || s.bs) return false;
  if (s.owner === 0 || s.fief === slot + 1 || rbAl(s.owner)) return true; // kendi yerin: ilişki ne olursa olsun açık
  if (hostileToPlayer(s.owner, slot) || (s.rel || 0) <= HOSTILE_FAVOR) return false;
  return ps.sworn === s.owner || ps.merc === s.owner || kFavor(slot, s.owner) > HOSTILE_FAVOR;
}
function tryEnterSettlement(p) {
  const s = SETTLEMENTS.find(x => Math.hypot(x.x - p.tx, x.z - p.tz) < 6 && Math.hypot(x.x - p.x, x.z - p.z) < 6.5);
  if (!s || p.noEnter === s.id + 1) return;
  if (p.slot === 1 && !(mode !== 'solo' && isCoopConnected())) return; // yapay zekâ müttefik girmez
  if (!canEnter(p.slot, s)) { p.noEnter = s.id + 1; ev(['k', `🚫 ${names[p.slot]}: ${s.name} kapılarını sana kapattı.`]); return; }
  p.inS = s.id + 1; p.fol = null;
  ev(['k', `🏠 ${names[p.slot]} ${s.name} içinde konakladı. Çıkmak için 🚪 Çık ya da Esc.`]);
}
function exitSettlement(slot) {
  const p = worldState.parties[slot], s = p && SETTLEMENTS.find(x => x.id === p.inS - 1);
  if (!s) return;
  p.inS = 0; p.noEnter = s.id + 1;
  [p.x, p.z] = entryPoint(s); p.tx = p.x; p.tz = p.z;
}
function setWait(slot, v) { worldState.wait = v ? 1 : 0; }
function setFollow(slot, k, id) {
  const p = worldState.parties[slot]; if (!p) return;
  if (p.inS) exitSettlement(slot);
  p.fol = { k, id }; worldState.wait = 0;
}
// Kuşatılan yerden garnizonla birlikte kapı önünde savunma savaşı
function beginDefense(slot, s) {
  const L = besiegerOf(s), p = worldState.parties[slot];
  if (!L || p.inS !== s.id + 1 || gameState !== 'world' || worldState.pending || !hostileLord(L, slot)) return;
  const P = worldState.parties, allyJoined = P[1 - slot].inS === s.id + 1 || coDist() <= CO_NEAR;
  // 1.6: surlarda savunma — sahne aynalanır, okçuların burçlarda, lord seçtiği yöntemle saldırır
  const allyLords = callAllyLords(s.x, s.z, slot, L.k);
  beginCombatEncounter('lord', L, allyJoined, { def: s, allyLords, lead: slot });
  const gs = capRoster(s.gar || {}, 18);
  const before = units.length;
  spawnRosterUnits(gs, 0, slot, 10, -24, true);
  for (let i = before; i < units.length; i++) { const u = units[i]; u.gar = 1; pkGar(u, slot); u.mor = u.mor0 = 75 + u.tier * 3; u.rout = 0; teamStart[0]++; }
  placeWallArchers(0);
  assignGroupSlots();
  Object.assign(worldState.activeEncounter, { defend: s.id + 1, garOrig: { ...(s.gar || {}) }, garSpawn: gs });
  showToast(`🛡️ ${s.name} surlarında savunma! ${L.n} ${METH_NAME[siegeState.meth]} ile geliyor.`);
}

function stepLords(dt) {
  const W = worldState;
  for (const L of W.lords) {
    if (L.dead) {
      if (L.pr) continue; // 1.53.0: esir lord yeni ordu kuramaz
      L.respawn -= dt;
      if (L.cu) { if (L.respawn <= 0) cuBack(L, `🧭 ${L.n} toparlandı, yeniden yanında.`); continue; } // 1.83.0
      if (L.respawn <= 0) {
        if (L.k < 0) { // 1.81.0: bağımsız lord bir köyde yeniden toparlanır
          const v = SETTLEMENTS.filter(s => s.type === 'village')[(L.id * 13 + (W.day || 0)) % SETTLEMENTS.filter(s => s.type === 'village').length];
          const [x, z] = dryPt(v.x + 7, v.z + 7); Object.assign(L, { dead: 0, respawn: 0, x, z, st: 'idle', tgt: -1, roster: makeLordRoster(1, LORD_GUARD) }); continue;
        }
        if (!kingdomSeats(L.k).length && !(L.id === KARA_BEY && worldState.quest.step === 12)) { L.respawn = 60; continue; } // krallığın kalesi kalmadı
        const own = homeOf(L); // 1.81.0: 5 muhafızla döner, gerisini kesesiyle kurar (hikâyedeki Dük Palas hazır orduyla)
        Object.assign(L, spawnLord(lordDef(L), L.id === KARA_BEY ? 14 : LORD_GUARD));
        if (own && !L.dead) Object.assign(L, { home: own.id, x: own.x + 6, z: own.z + 6 });
        if (L.dead) { const s = SETTLEMENTS.find(x => x.id === 5); Object.assign(L, { dead: 0, respawn: 0, home: s.id, x: s.x + 8, z: s.z + 8 }); } // 1.68.0: Arion yıkılsa da Palas hikâyede sahaya çıkar
        if (L.id === KARA_BEY) wnews(`🛡️ ${L.n} (${KINGDOMS[L.k].n}) yeni bir orduyla sahaya döndü.`);
      }
      continue;
    }
    if (L.cu) { stepCu(L, dt); continue; } // 1.83.0: yoldaş birliği
    if (L.inv && stepInv(L, dt)) continue; // 1.95.0: davete geliyor
    if (L.zy && stepZy(L, dt)) continue; // 2.0.0: ziyafete gidiyor
    if (L.sfr) { L.power = calcRosterPower(L.roster, 75); L.calm = Math.max(0, (L.calm || 0) - dt); stepCampLord(L, dt); continue; } // 1.94.0: kral seferi
    if (L.k < 0) { stepIndep(L, dt); continue; } // 1.81.0: bağımsız lord
    let home = SETTLEMENTS.find(s => s.id === L.home && s.owner === L.k);
    if (!home) { home = homeOf(L) || nearestSeat(L.k, L.x, L.z); L.home = home ? home.id : -1; }
    // 1.81.0: asker toplama — bulunduğu yerin gönüllülerini kesesinden parayla alır
    L.rt -= dt;
    if (L.rt <= 0) {
      L.rt = 1.5;
      const at = L.army ? null : L.st === 'rec' ? SETTLEMENTS.find(s => s.id === L.tgt) : L.inS ? home : null;
      if (at && Math.hypot(L.x - at.x, L.z - at.z) < 6 && !lordHire(L, at) && L.st === 'rec') { L.st = 'idle'; L.think = 0.3; }
    }
    L.power = calcRosterPower(L.roster, 75);
    L.cd = Math.max(0, (L.cd || 0) - dt);
    L.calm = Math.max(0, (L.calm || 0) - dt);
    // 1.8: ordudaki lord komutanının ardından yürür, kendi başına karar vermez
    if (L.army) {
      const sl = L.army - 1, a = PL(sl).army, p = W.parties[sl];
      if (!a || !a.l.includes(L.id)) { L.army = 0; L.st = 'idle'; }
      else {
        L.st = 'army'; L.inS = 0;
        const i = a.l.indexOf(L.id), n = a.l.length;
        const ang = (p.yaw || 0) + Math.PI + (i - (n - 1) / 2) * 0.75, rr = 4.5 + 0.6 * i;
        const gx = p.x + Math.sin(ang) * rr, gz = p.z + Math.cos(ang) * rr;
        const dx = gx - L.x, dz = gz - L.z, d = Math.hypot(dx, dz);
        if (d > 0.3) {
          const sp = 13 * (d > 20 ? 1.8 : 1) * terrainSpeed(L.x, L.z, 0.9);
          const [wx, wz] = navTarget(L, gx, gz, dt);
          navStep(L, wx, wz, sp * dt);
          if (d > 1) L.yaw = Math.atan2(wx - L.x, wz - L.z);
        }
        continue;
      }
    }
    L.think -= dt;
    if (L.think <= 0) { L.think = 1.5; lordDecide(L, home); }

    // Hareket
    let gx = L.x, gz = L.z;
    if (L.st === 'chase') {
      const tp = L.tgtL ? W.lords.find(o => o.id === L.tgt && !o.dead && !o.inS) : W.parties[L.tgt];
      if (tp) { gx = tp.x; gz = tp.z; } else L.st = 'idle';
    } else if (L.st === 'march' || L.st === 'home' || L.st === 'flee' || L.st === 'rec') {
      const s = SETTLEMENTS.find(x => x.id === L.tgt);
      if (s) { gx = s.x; gz = s.z; } else L.st = 'idle';
    } else if (L.st === 'idle' && home) {
      // 1.4: boştaki lord kendi kalesinde konaklar
      gx = home.x; gz = home.z;
      if (Math.hypot(home.x - L.x, home.z - L.z) < 1.5) L.inS = home.id + 1;
    }
    if (L.st !== 'idle' || !home) L.inS = 0;
    const dx = gx - L.x, dz = gz - L.z, d = Math.hypot(dx, dz);
    if (d > 0.4 && L.st !== 'siege' && L.st !== 'raid') {
      const sp = (L.st === 'idle' ? 3.5 : 9.6) * terrainSpeed(L.x, L.z, 0.9);
      const [wx, wz] = navTarget(L, gx, gz, dt);
      navStep(L, wx, wz, sp * dt);
      L.yaw = Math.atan2(wx - L.x, wz - L.z);
    }
    // Varış: köye yağma, kale ve şehre kuşatma
    if (L.st === 'march' && d < 5) {
      const s = SETTLEMENTS.find(x => x.id === L.tgt);
      if (s && mayAtk(L, s) && !(s.type === 'village' && s.raid > 0) && !(s.bs && s.bs !== L.id) && !(s.type !== 'village' && playerBesieging(s))) {
        if (s.type === 'village') { L.st = 'raid'; L.t = 12; }
        else {
          L.st = 'siege'; L.t = 40 + 10 * yapiLv(s, 'ambar'); s.bs = L.id;
          // 1.4: içeride konaklayan oyuncu savunmaya çıkabilsin diye kuşatma uzar
          for (const p of W.parties) if (p.inS === s.id + 1) { L.t = Math.max(L.t, 60); wnews(`⚠️ ${names[p.slot]}: kaldığın ${s.name} kuşatılıyor! Garnizonla kapı önünde savunmaya çıkabilirsin.`, 1); }
          wnews(`⚔️ ${s.name} kuşatılıyor: ${L.n} (${KINGDOMS[L.k].n})`, s.owner === 0 || s.fief ? 1 : 0);
          if (s.fief) wnews(`⚠️ ${names[s.fief - 1]}: tımarın ${s.name} kuşatılıyor! Yetiş ya da kaybet.`, 1);
          summonVassals(L, s);
        }
      } else L.st = 'idle';
    }
    if ((L.st === 'home' || L.st === 'flee') && d < 6) L.st = 'idle';
    if (L.st === 'siege' || L.st === 'raid') {
      L.t -= dt;
      const s = SETTLEMENTS.find(x => x.id === L.tgt);
      if (!s || !mayAtk(L, s)) { L.st = 'idle'; if (s && s.bs === L.id) s.bs = 0; }
      else if (L.t <= 0) finishLordAction(L, s);
    }
  }
  // Savaştaki iki krallığın lordları karşılaşınca haritada otomatik savaş
  for (let i = 0; i < W.lords.length; i++) {
    const A = W.lords[i]; if (A.dead) continue;
    for (let j = i + 1; j < W.lords.length; j++) {
      const B = W.lords[j];
      if (B.dead || !lordFoe(A, B) || A.inS || B.inS || A.army || B.army || cuShield(A) || cuShield(B)) continue;
      if (Math.hypot(A.x - B.x, A.z - B.z) < 4) lordBattle(A, B);
    }
  }
}
// 1.33: oyuncu bu yerin önünde araç yapıyor ya da aç bırakıyorsa yer kuşatmada sayılır
const playerBesieging = s => !!s.bld || worldState.parties.some(p => p.stv === s.id + 1);
function lordDecide(L, home) {
  const W = worldState, P = W.parties;
  // 1) Yakındaki düşman oyuncu birlikleri: güçlüyse kovala, zayıfsa çekil
  const near = L.calm > 0 ? [] : activeSlots().filter(sl => PL(sl).captive <= 0 && !P[sl].inS && hostileLord(L, sl) && (isNemesis(L) || lrel(sl, L.id) < 30) && Math.hypot(P[sl].x - L.x, P[sl].z - L.z) < 38);
  if (near.length) {
    near.sort((a, b) => Math.hypot(P[a].x - L.x, P[a].z - L.z) - Math.hypot(P[b].x - L.x, P[b].z - L.z));
    const sl = near[0];
    const together = PL(0).captive <= 0 && PL(1).captive <= 0 && coDist() <= CO_NEAR;
    const pp = (together ? calcRosterPower(P[0].roster, moraleOf(0)) + calcRosterPower(P[1].roster, moraleOf(1)) + armyPow(0) + armyPow(1) : calcRosterPower(P[sl].roster, moraleOf(sl)) + armyPow(sl));
    if (L.power > pp * 1.15 * zorOf().ces) {
      if (L.st === 'siege') { const s = SETTLEMENTS.find(x => x.id === L.tgt); if (s && s.bs === L.id) s.bs = 0; }
      L.st = 'chase'; L.tgt = sl; L.tgtL = 0; return;
    }
    if (L.power < pp * 0.8 && home) {
      if (L.st === 'siege') { const s = SETTLEMENTS.find(x => x.id === L.tgt); if (s && s.bs === L.id) s.bs = 0; }
      L.st = 'flee'; L.tgt = home.id; return;
    }
  } else if (L.st === 'chase' && !L.tgtL) L.st = 'idle';
  if (L.st === 'siege' || L.st === 'raid' || L.st === 'march' || L.st === 'flee' || L.st === 'rec') return;
  // 2) Yakındaki zayıf düşman lordunu avla
  for (const o of W.lords) {
    if (o.dead || o.army || o.inS || !lordFoe(L, o) || cuShield(o)) continue;
    if (Math.hypot(o.x - L.x, o.z - L.z) < 40 && L.power > campPow(o) * 1.25) { L.st = 'chase'; L.tgt = o.id; L.tgtL = 1; return; }
  }
  if (L.st === 'chase') L.st = 'idle';
  L.akn = 0;
  // 1.81.0: ordusu eksikse ve parası varsa köylere gidip gönüllü toplar
  if (wantRec(L) && (partyCount(L) < 26 || Math.random() < 0.15)) { const r = recTarget(L); if (r) { L.st = 'rec'; L.tgt = r.id; return; } }
  // 3) Hedef seçimi: güç hesabı yetmiyorsa saldırmaz, evinde takviye bekler
  if (partyCount(L) < 12) { if (home && !L.inS) { L.st = 'home'; L.tgt = home.id; } return; }
  if (L.cd > 0 || Math.random() > 0.2) return;
  const allies = W.lords.filter(o => !o.dead && o.k === L.k && o !== L && Math.hypot(o.x - L.x, o.z - L.z) < 60);
  const groupPow = L.power + allies.reduce((a, o) => a + o.power * 0.4, 0); // 1.91.0: lord sayısı arttı, yardım payı 0.6 → 0.4
  let best = null, bs = 1e9;
  for (const s of SETTLEMENTS) {
    if (!lordCanAttack(L.k, s)) continue;
    if (s.type !== 'village' && (L.k === 0 || playerBesieging(s))) continue; // 1.33: hükümdarın emri olmadan kale kuşatılmaz
    const d = Math.hypot(s.x - L.x, s.z - L.z);
    if (s.type === 'village') {
      if (s.raid > 0 || L.power < 150 || d > 330) continue;
      if (d + 180 < bs) { bs = d + 180; best = s; }
    } else {
      if (s.bs || groupPow < garPow(s) * (L.k === RB ? 1.9 : 2.6)) continue; // 1.94.0: büyük yerler kral seferine kalır; 2.2.0: asilerin kral seferi yoktur, lordları daha atılgandır
      if (d < bs) { bs = d; best = s; }
    }
  }
  if (best && bs < 780) { L.st = 'march'; L.tgt = best.id; return; }
  if (home && partyCount(L) < 26) { L.st = 'home'; L.tgt = home.id; }
}
function finishLordAction(L, s) {
  if (L.st === 'raid') {
    s.raid = raidT(s, 120); s.stock = 0; s.pool = []; L.mr = (L.mr || 0) + 3;
    if (s.owner === 0 || s.fief) addSRel(s, -50);
    if (atWar(L.k, s.owner)) { if (s.owner === 0) warNote(L.k, 'rr'); else warWear(s.owner, L.k, 4); } // 1.94.0
    if (L.akn === s.id) akinDone(L, s);
    lordEco(L).g += 90 + Math.round(Math.random() * 60); // 1.81.0: yağma ganimeti lordun kesesine
    if (s.owner === 0 || nearAnyPlayer(s.x, s.z)) wnews(`🔥 ${s.name} yağmalandı (${L.n}, ${KINGDOMS[L.k].n}).`, s.owner === 0 ? 1 : 0);
    L.st = 'idle'; L.cd = 90;
    return;
  }
  L.cd = 180; L.ord = 0; // kuşatmadan sonra evinde toparlanır
  // 1.4: içeride konaklayan lordlar da savunmaya katılır
  const inPow = worldState.lords.reduce((a, o) => a + (o.inS === s.id + 1 && !o.dead ? o.power : 0), 0);
  const allyPow = s.owner === 0 ? callAllyLords(s.x, s.z, 0, L.k).reduce((a, o) => a + (o.power || 0), 0) : 0;
  const res = autoResolve(L.power, garPow(s) * 1.2 + inPow + allyPow);
  s.bs = 0;
  if (res.aWins) {
    stormFall(s); // içerideki oyuncu ve lordlar çıkar (12l)
    const gN = rosterTotal(s.gar || {}); lordEco(L);
    shrinkRoster(L.roster, beyLoss(L, res.winLoss));
    const prev = setOwner(s, L.k); ypHasar(s);
    L.g += s.type === 'city' ? 360 : 240; L.bx += 12 * gN + 4 * partyCount(L);
    leaveGar(L, s); awardSeat(s, L); // 1.81.0: garnizon yalnız fethedenin bıraktığı askerlerdir
    const rt = L.k === 0 ? tkRoute(s, prev) : 0; // 2.2.0: davalı krallıktan alınan yer asilere ya da paya gider
    if (rt) tkYerHaber(s, prev, rt); else wnews(`🏰 ${s.name} el değiştirdi: ${KINGDOMS[prev].n} kaybetti, ${KINGDOMS[L.k].n} aldı (${L.n}).`, prev === 0 || L.k === 0 || rbAl(L.k) || rbAl(prev) ? 1 : 0);
    if (tkA()) tkReady(); if (L.k === 0) checkVictory();
  } else {
    { const n0 = partyCount(L); shrinkRoster(L.roster, beyLoss(L, res.loseLoss * 0.7)); warWear(L.k, s.owner, 4 + (n0 - partyCount(L)) * 0.25); }
    shrinkRoster(s.gar, beyLoss(beyOf(s), res.winLoss));
    wnews(`🛡️ ${s.name} kuşatmayı püskürttü (${L.n}).`, s.owner === 0 ? 1 : 0);
  }
  L.st = 'idle';
  L.power = calcRosterPower(L.roster, 75);
  if (partyCount(L) < 3) killLord(L);
}
function lordBattle(A, B) {
  const res = autoResolve(campPow(A), campPow(B)); // 1.94.0: seferdeki lordlar birlikte savaşır
  const [w, l] = res.aWins ? [A, B] : [B, A];
  if (w.k === 0) warNote(l.k, 'won'); else if (l.k === 0) warNote(w.k, 'lost');
  if (w.k === 0 || w.k === RB) tkZafer(l.k); // 2.2.0
  const nw = partyCount(w), nl = partyCount(l);
  for (const o of campMates(w)) { shrinkRoster(o.roster, beyLoss(o, res.winLoss)); o.power = calcRosterPower(o.roster, 75); }
  for (const o of campMates(l)) { shrinkRoster(o.roster, beyLoss(o, res.loseLoss * (o === l ? 1 : 0.6))); o.power = calcRosterPower(o.roster, 75); }
  warWear(l.k, w.k, 3 + (nl - partyCount(l)) * 0.2); warWear(w.k, l.k, 1 + (nw - partyCount(w)) * 0.2);
  w.mr = (w.mr || 0) + 6; lordSpoils(w, l, nl - partyCount(l), nw - partyCount(w)); // 1.81.0: ganimet ve deneyim
  if (nearAnyPlayer(w.x, w.z) || w.cu || l.cu) wnews(`⚔️ ${w.n} (${KINGDOMS[w.k].n}) sahada ${l.n} (${KINGDOMS[l.k].n}) ordusunu bozguna uğrattı.`);
  if (l.sfr && campOf(l)) { const o = l.k; campEnd(o, 'back'); wnews(`⚔️ ${KINGDOMS[w.k].n}, ${KINGDOMS[o].n} seferini yolda bozguna uğrattı.`); }
  if (partyCount(l) < 4 || l.cu) killLord(l);
  else { const h = nearestSeat(l.k, l.x, l.z); if (h) { l.st = 'flee'; l.tgt = h.id; } }
  w.st = 'idle';
}
// Oyuncunun krallığıyla barış, ateşkes ve elçiler (1.94.0: krallıkların kendi savaş ve barışı günde bir, 12l'de)
function stepDiplomacy(dt) {
  const W = worldState;
  W.truce = W.truce || kArr(); W.dipCd = W.dipCd || kArr(); W.trust = W.trust || kArr(50); W.pact = W.pact || kArr(); W.ally = W.ally || kArr();
  // 1.38.7: her 30 sefer gününde savaşta olmadığın krallıkların güveni +5
  const tStep = Math.floor((W.day || 0) / 30);
  if (W.trustStep === undefined) W.trustStep = tStep;
  else if (tStep > W.trustStep) {
    const diff = tStep - W.trustStep;
    W.trustStep = tStep;
    for (const k of AI_KS) if (!W.kw[k]) addTrust(k, 5 * diff);
  }
  for (const k of KS6) {
    W.truce[k] = Math.max(0, (W.truce[k] || 0) - dt); W.dipCd[k] = Math.max(0, (W.dipCd[k] || 0) - dt);
    if (W.pact[k] > 0 && W.pact[k] <= (W.day || 0)) { W.pact[k] = 0; wnews(`📜 ${KINGDOMS[0].n} ile ${KINGDOMS[k].n} arasındaki saldırmazlık paktı sona erdi.`, 1); }
  }
  W.offer = W.offer || kArr();
  for (const k of ksLive()) {
    const w = warRec(k);
    if (!w) { W.offer[k] = 0; continue; }
    w.t += dt;
    if (W.offer[k]) { W.offer[k].t -= dt; if (W.offer[k].t <= 0) W.offer[k] = 0; }
    // Yenilen krallık elçi gönderir (en çok 90 sn'de bir değerlendirir)
    w.oc = (w.oc || 0) + dt;
    if (w.oc > 90 && !W.offer[k] && !tkOn(k)) {
      w.oc = 0;
      const sc = warScore(k);
      if ((sc >= 45 && Math.random() < 0.5) || ((w.y || 0) >= WORN && sc > -30 && Math.random() < 0.4)) { // 1.94.0: çok yorulan da ister
        const g = Math.max(0, Math.round((sc * 6) / 50) * 50);
        W.offer[k] = { g, t: 120 };
        wnews(`✉️ ${KINGDOMS[k].n} elçi gönderdi: ${g ? g + '🪙 haraç karşılığında' : 'savaştan yoruldu,'} barış istiyor. (👑 Krallıklar → Diplomasi)`, 1);
      }
    }
  }
}

// [kimlik, x, z, şablon] — dünya metresi. 0: acemi, 1-2: orta, 3-4: güçlü, 5-7: kelle avcıları
const BANDIT_LAYOUT = [
  [1, 700, 160, 0], [2, 880, -60, 0], [10, 980, 220, 0], [20, 640, -20, 0],
  [3, 480, 60, 1], [8, 1150, 350, 1], [9, 560, 520, 1], [21, 1020, -160, 1], [22, 420, 300, 1], [32, 860, 720, 1], [34, 300, 1250, 1],
  [5, -293, -240, 3], // Kara Sancak Kaçakları (ana görev): Arion'da, Kastron ile Sideron arasında (1.68.0)
  [4, 300, -300, 2], [7, 380, -120, 2], [11, -200, 600, 2], [14, 700, 1100, 2], [23, 100, 200, 2], [24, -700, 0, 2], [26, 1200, 700, 2], [29, 1200, -600, 2], [30, -900, 800, 2], [35, -100, -700, 2],
  [12, 900, -1000, 3], [13, -1000, -300, 3], [28, 600, -650, 3], [31, -500, 1150, 3],
  [6, 200, -900, 4], [15, -1100, 200, 4], [16, 0, -1150, 4], [25, -300, -1000, 4], [27, -1150, -1100, 4], [33, -700, -750, 4],
  [17, 200, 400, 5], [18, -200, -400, 6], [19, -500, 600, 7]
];
// 1.38.5: yerleşkenin oyuncuya karşı ilişkisi (-100..+100, iki oyuncu için ortak)
// Gönüllü kademeleri: <=-10 hiç, -9..-1 havuz doluyken 1 kişi, 0..29 havuzun yarısı, 30+ tamamı
function recruitBlock(s) {
  const r = s.rel || 0, n = (s.pool || []).length;
  if (r <= -10) return 'İlişki −10 ve altında (şüpheci): gönüllü gelmiyor';
  if (r < 0) return n < s.maxStock ? 'İlişki 0 altında: yalnız 1 gönüllü gelir' : '';
  return r < 30 && n <= Math.floor(s.maxStock / 2) ? 'İlişki 30 altında: yalnız yarısı verilir' : '';
}
function addSRel(s, d) { if (s) s.rel = clamp((s.rel || 0) + d, -100, 100); }
function resetWorldCampaign() {
  Object.assign(worldState, { zor: 'n', yo: 0, dvn: null, wev: [], nextEv: undefined, nextTour: undefined, tour: 0, evN: 0, law: null }); // 1.54.0; 1.55.0: law
  KINGDOMS[0].n = 'Sancak Hanesi';
  for (const s of SETTLEMENTS) {
    s.owner = s.k; s.bld = null; s.stvO = undefined; ypLoad(s);
    s.stock = s.maxStock;
    s.regenCd = 0;
    s.pool = [];
    s.raid = 0; s.bs = 0; s.rel = 0; s.fief = 0; // 1.91.0: önceki seferin tımarı yeni sefere kalmaz
    s.gar = { ...(s.garrison || {}) }; s.gtx = {}; s.bey = undefined; // 1.81.0
    refillSettlementPool(s);
  }
  { const v = SETTLEMENTS.find(x => x.id === 7); v.raid = 60; v.stock = 0; v.pool = []; } // 1.74.0: Yeşilova yandı
  linkVillages();
  updateCastleColors(); worldState.tk = null; // 2.1.0: yeni seferde eski krallar yerinde

  // 1.68.0: hikâye iki gençle başlar; ilk askerler handaki yaralılar ve köylerdeki gönüllülerdir
  const r0 = createEmptyRoster();
  const r1 = createEmptyRoster();
  // 1.38: başlangıç Yeşilova Köyü'nün (Kayra, doğu) hemen yanında
  const home = SETTLEMENTS.find(x => x.id === 7), [sx0, sz0] = dryPt(home.x + 22, home.z + 14), [sx1, sz1] = dryPt(home.x + 34, home.z + 20);

  worldState = {
    pl: [newPlayerState(), newPlayerState()],
    foodTick: 0,
    parties: [
      { slot: 0, x: sx0, z: sz0, tx: sx0, tz: sz0, yaw: 0, roster: r0, cap: 30, txp: {} },
      { slot: 1, x: sx1, z: sz1, tx: sx1, tz: sz1, yaw: 0, roster: r1, cap: 30, txp: {} }
    ],
    // 1.38: başlangıç bölgesinde (doğu, Kayra) zayıf; uzaklaştıkça güçlü çeteler
    bandits: BANDIT_LAYOUT.map(([id, x, z, t]) => spawnBanditGroup(id, x, z, t)),
    activeEncounter: null,
    allyReinforced: false,
    quest: newQuest(), zor: 'n',
    won: 0,
    lost: 0,
    lords: LORD_DEFS.map(d => spawnLord(d, 14 + Math.floor(Math.random() * 5))), // 1.81.0: beyler initBeys ile
    war: initWarMatrix(), // 1.38: komşular savaşta — Kayra↔Safarid, Safarid↔Arion, Severia↔Valen, Arion↔Valen
    kw: kArr(), // krallıkların oyunculara düşmanlığı
    cb: {}, truce: kArr(), dipCd: kArr(), offer: kArr(), wars: kArr(), trust: kArr(50), pact: kArr(), ally: kArr(), mkt: {},
    warT: 0, ktr: kArr(400),
    caravans: [], // 1.37: stepCaravans ilk adımda 10 kervanı kurar
    hideouts: CAMP_REGIONS.map(createRegionalCamp) // 1.38: 5 bölgesel haydut kampı (başta gizli)
  };
  initBeys(); // 1.81.0: her kalenin beyi, lordların kesesi
  for (const L of worldState.lords) if (partyCount(L) > lordCap(L)) { L.roster = makeLordRoster(L.k, Math.min(12, lordCap(L)) - Math.floor(Math.random() * 4)); L.power = calcRosterPower(L.roster, 75); } // 1.91.0: yalnız köyü olan lordun ordusu küçük
}

function updateCastleColors() {
  const roofs = new Set(mat.roofK);
  for (const s of SETTLEMENTS) {
    if (!s.mesh || (s.type === 'village' && !s.mesh.userData.worldModel)) continue; // 1.46: model köylerinin renk şeridi de sahibine göre boyanır
    const targetMat = mat.roofK[s.owner] || mat.roofRed;
    if (s.flag) s.flag.material = flagMat(s.owner);
    s.mesh.traverse(obj => {
      if (obj.isMesh && roofs.has(obj.material)) obj.material = targetMat;
    });
  }
}

function stepWorld(dt) {
  if (worldState.quest.dl || worldState.quest.hold) return; // 1.26: hikaye penceresi açıkken dünya durur
  // 1.10: test modu — para ve erzak hiç bitmez
  for (const sl of [0, 1]) { const ps = PL(sl); if (ps.test && !DEV) ps.test = 0; /* 1.63.0 */ if (ps.test) { if (ps.gold < 50000) ps.gold = 99999; if (ps.food < 40) ps.food = 99; } }
  // Karar penceresi açıkken dünya durur
  if (worldState.pending) {
    const pd = worldState.pending;
    if (pd.dec === 1 && !isCoopConnected()) pd.dec = 0;
    pd.t = (pd.t || 0) + dt;
    if (pd.t > 45) resolveEncounter(pd.ph === 'give' ? 'bt_take' : pd.att ? 'retreat' : (pd.together || pd.dec === 0 ? 'battle' : 'auto'));
    return;
  }
  // 1.28: yaralılar iyileşip birliğe döner (yerleşkede iki kat hızlı)
  for (const sl of [0, 1]) {
    healDay(sl, dt); // 1.87.0
    const ps = PL(sl), w = ps.wnd;
    if (!w) continue;
    const ks = ALL_TROOP_KEYS.filter(k => w[k] > 0);
    if (!ks.length) continue;
    ps.wndT = (ps.wndT || 0) + dt * (worldState.parties[sl].inS ? 2 : 1) * inHeal(sl);
    if (ps.wndT >= 8) { ps.wndT = 0; const k = ks[0]; w[k]--; worldState.parties[sl].roster[k] = (worldState.parties[sl].roster[k] || 0) + 1; }
  }
  const p0 = worldState.parties[0];
  const p1 = worldState.parties[1];
  // 1.4: kilitlenilen birliğin peşinden git
  for (const p of worldState.parties) if (p.fol) {
    const T = followTarget(p.fol);
    if (!T || T.dead || T.hid || T.inS || T.cleared) p.fol = null; else { p.tx = T.x; p.tz = T.z; }
  }
  // 1.4: zaman yalnız oyuncu birliği yürürken (ya da Bekle açıkken) akar
  const humans = mode !== 'solo' && isCoopConnected() ? [0, 1] : [0];
  const moving = humans.some(sl => PL(sl).captive <= 0 && Math.hypot(worldState.parties[sl].tx - worldState.parties[sl].x, worldState.parties[sl].tz - worldState.parties[sl].z) > 0.35);
  const building = humans.some(sl => { const s = sgOf(sl); return s && s.bld.t < BUILD_T[s.bld.m]; }); // 1.31: yapım sürerken zaman akar
  worldState.flow = moving || building || worldState.parties.some(p => p.fol && p.fol.k === 'ke') || worldState.wait || humans.every(sl => PL(sl).captive > 0) ? 1 : 0;
  // Varış anında zaman durmuş olsa da yerleşkeye girilir
  for (const p of worldState.parties) if (!p.inS && !p.fol && PL(p.slot).captive <= 0 && Math.hypot(p.tx - p.x, p.tz - p.z) <= 0.35) tryEnterSettlement(p);
  if (!worldState.flow) return;
  stepStarve(dt); stepBuild(dt); stepGozcu(dt);

  // Yerleşkelerin 1. seviye asker havuzu yenilenmesi ve yağma (1.81.0: garnizonlar kendiliğinden dolmaz)
  for (const s of SETTLEMENTS) {
    if (s.id === 7 && stBurnt()) s.raid = 60; // 1.74.0: Yeşilova hikâyenin başında yanık
    if (s.raid > 0) {
      s.raid -= dt; s.stock = 0; s.pool = [];
      if (s.raid <= 0) { s.raid = 0; s.regenCd = s.regenTime * regenMul(s) * seasonRegenT(); }
      continue;
    }
    if (s.stock < s.maxStock) {
      s.regenCd -= dt;
      if (s.regenCd <= 0) {
        s.stock++;
        s.pool.push(rollTier1Unit(s.type));
        s.regenCd = s.stock < s.maxStock ? s.regenTime * regenMul(s) * seasonRegenT() : 0; // 1.55.0: asker toplama yasası
      }
    }
  }

  // Erzak tüketimi, moral ve vergi geliri (DAY_SEC saniyede bir sefer günü; 1.58.0: 15 sn)
  worldState.foodTick += dt;
  if (worldState.foodTick >= DAY_SEC) {
    worldState.foodTick = 0;
    const soloBot = mode === 'solo';
    worldState.day = (worldState.day || 0) + 1; // 1.8: takvim
    prisonDay(); // 1.53.0: zindandan kaçış
    esrDay(); // 1.93.0
    cmpHuyDay(); // 1.98.0
    worldEventsDay(); // 1.54.0: rastgele olaylar ve turnuva
    warsDay(); // 1.94.0: gerginlik, savaş yorgunluğu, kral seferleri (12l)
    realmDay(); // 1.55.0: yasalar, eş, casuslar
    seasonDay(); applySeasonLook(); achCheck(); // 1.57.0: mevsim haberi ve görünümü, başarımlar
    if (worldState.day % 10 === 0 && worldState.mkt) {
      for (const id in worldState.mkt) {
        const m = worldState.mkt[id];
        for (const k in m) m[k] = Math.abs(m[k]) < 0.005 ? 0 : Math.round(m[k] * 500) / 1000;
      }
    }
    const gold0 = [PL(0).gold, PL(1).gold];
    for (const p of worldState.parties) {
      const ps = PL(p.slot);
      if (ps.captive > 0) continue;
      if (soloBot && p.slot === 1) { ps.morale = 75; continue; } // yapay zekâ müttefikin erzağı kendiliğinden
      if (ps.merc) ps.gold += mercWage(p); // paralı asker ücreti
      const needed = foodNeed(p);
      if (ps.food >= needed) {
        ps.food -= needed;
        const V = foodVar(ps), cap = FOOD_CAP[V]; if (ps.morale < cap) ps.morale = Math.min(cap, ps.morale + (V >= 4 ? 2 : 1)); // 1.75.0: yemek çeşidi morali yükseltir
      } else {
        ps.food = 0;
        ps.morale = Math.max(10, ps.morale + pkMor(p.slot, -6));
        ev(['k', `⚠️ ${names[p.slot]}: erzak bitti! Askerlerin morali düşüyor!`]);
      }
    }
    // Yerleşke geliri ortak: iki oyuncuya eşit bölünür (tek kişilik seferde hepsi oyuncuya)
    economyDay(); indepDay(); // 1.81.0: yerlerin geliri, beylerin payı, lord keseleri, garnizon talimi (08a, 12h)
    fiefTick();
    if (worldState.day % BIZ_DAYS === 0) bizTick(); // 1.59.0: 21 günde bir
    // 1.8: asker maaşı, nüfuz ve ordu birliği
    const seats0 = SETTLEMENTS.filter(x => x.type !== 'village' && x.owner === 0).length;
    for (const p of worldState.parties) {
      const ps = PL(p.slot);
      if (soloBot && p.slot === 1) continue;
      if (ps.captive <= 0) {
        ps.wacc = (ps.wacc || 0) + wageOf(p) + cmpWage(p.slot) + (ps.led ? ps.led.gar : 0) + sbWage(p.slot); // 1.81.0: garnizonların yarım maaşı
        // 1.48.0: yoldaş ücreti
        const pay = Math.floor(ps.wacc) + (ps.debt || 0); ps.wacc -= Math.floor(ps.wacc);
        if (ps.gold >= pay) { ps.gold -= pay; if (ps.owe) ev(['k', `💰 ${names[p.slot]}: birikmiş maaşlar ödendi.`]); ps.debt = 0; ps.owe = 0; }
        else if ((ps.owe || 0) < WAGE_GRACE) { // 1.58.0: 3 gün tolerans — borç birikir, asker henüz kaçmaz
          ps.debt = pay - ps.gold; ps.gold = 0; ps.owe = (ps.owe || 0) + 1; ps.morale = Math.max(10, ps.morale + pkMor(p.slot, -1)); cmpMood(p.slot, 'maas');
          ev(['k', `💸 ${names[p.slot]}: maaş ödenemedi (borç ${ps.debt}🪙). ${WAGE_GRACE - ps.owe + 1} gün içinde ödenmezse askerler kaçmaya başlar!`]);
        } else {
          ps.debt = Math.min(pay - ps.gold, 9999); ps.gold = 0; ps.owe++; ps.morale = Math.max(10, ps.morale + pkMor(p.slot, -4)); cmpMood(p.slot, 'maas');
          const ks = ALL_TROOP_KEYS.filter(k => p.roster[k] > 0);
          if (ks.length && Math.random() < 0.5) { const k = ks[Math.floor(Math.random() * ks.length)]; p.roster[k]--; ev(['k', `💸 ${names[p.slot]}: maaş ödenemedi, bir ${TROOP_TYPES[k].name} birliği terk etti!`]); }
          else ev(['k', `💸 ${names[p.slot]}: askerlerin maaşı ödenemiyor! Moral düşüyor.`]);
        }
      }
      const fiefs = SETTLEMENTS.filter(x => x.fief === p.slot + 1).length;
      ps.inf = r2((ps.inf || 0) + (ps.sworn ? 0.3 + 0.4 * fiefs : 0) + (worldState.realm ? 0.3 + 0.3 * seats0 : 0));
      const a = ps.army;
      if (a) {
        a.l = a.l.filter(id => { const L = lordById(id); return L && !L.dead && L.army === p.slot + 1; });
        const cn = a.l.filter(id => lordById(id).k !== RB).length; a.coh = r2(a.coh - (1 + 0.5 * cn)); // 2.2.0: asi lordlar davaları için gelir
        if (!a.l.length) { ps.army = null; }
        else if (ps.captive > 0) disbandArmy(p.slot, 'komutan esir düştü');
        else if (!armyOk(p.slot)) disbandArmy(p.slot, 'artık bir krallığa bağlı değilsin');
        else if (a.coh <= 0) disbandArmy(p.slot, 'ordunun birliği tükendi');
        else if (a.coh <= 20 && a.coh + 1 + 0.5 * cn > 20) ev(['k', `🚩 ${names[p.slot]}: ordunun birliği azalıyor. Nüfuzla tazelemezsen dağılacak.`]);
      }
      ps.net = ps.gold - gold0[p.slot];
    }
  }

  // Esirlik: süre dolunca kendiliğinden biter, en yakın dost yerleşkede serbest kalır
  for (const p of worldState.parties) {
    const ps = PL(p.slot);
    if (ps.merc) {
      ps.mercT -= dt;
      if (ps.mercT <= 0) {
        wnews(`📜 ${names[p.slot]}: ${KINGDOMS[ps.merc].n} ile paralı askerlik sözleşmesi sona erdi.`, 1);
        ps.merc = 0; ps.mercT = 0;
      }
    }
    if (ps.captive > 0) {
      ps.captive -= dt;
      if (ps.captive <= 0) {
        ps.captive = 0;
        placeAtFriendly(p);
        ev(['k', `🔓 ${names[p.slot]} esaretten kurtuldu ve dost topraklara döndü.`]);
      }
    }
  }
  stepVassal(dt); stepGv(dt); stepTani(dt); // 1.95.0

  // 1.82.0: tek kişilikte ikinci birlik yoktur (Kutay birliğinin içinde); kaydı oyuncunun yerinde durur
  if (mode === 'solo') Object.assign(p1, { x: p0.x, z: p0.z, tx: p0.x, tz: p0.z, inS: 0 });

  navBudget = 3; // 1.21: kare başına en çok üç yol hesabı
  for (const p of worldState.parties) {
    if (PL(p.slot).captive > 0) { p.tx = p.x; p.tz = p.z; p.inS = 0; continue; }
    p.cap = partyCap(p.slot);
    p.boost = Math.max(0, (p.boost || 0) - dt);
    if (p.inS) { const S = SETTLEMENTS.find(x => x.id === p.inS - 1); if (S) { p.x = p.tx = S.x; p.z = p.tz = S.z; } continue; }
    const dx = p.tx - p.x, dz = p.tz - p.z, d = Math.hypot(dx, dz);
    if (p.noEnter) { const S = SETTLEMENTS.find(x => x.id === p.noEnter - 1); if (!S || Math.hypot(S.x - p.x, S.z - p.z) > 9) p.noEnter = 0; }
    if (d <= 0.35 && !p.fol) tryEnterSettlement(p);
    if (d > 0.35) {
      // 1.4: yenilgiden/çekilmeden sonra kısa süre iki kat hızlı kaçış
      const sp = partyBaseSpd(p) * loadSpdMul(p.slot) * moraleSpdOf(moraleOf(p.slot)) * yolMul(p) * (p.boost > 0 ? 2 : 1); // 1.58.0: en yavaş askere göre
      // 1.21: ırmağın karşısına köprüden ya da sığ geçitten dolaşarak gider
      const [wx, wz] = navTarget(p, p.tx, p.tz, dt), ox = p.x, oz = p.z;
      navStep(p, wx, wz, sp * dt);
      if (Math.hypot(p.x - ox, p.z - oz) > 1e-3) p.yaw = turnTo(p.yaw, Math.atan2(p.x - ox, p.z - oz), 9 * dt);
    }
  }

  const pow0 = calcRosterPower(p0.roster, moraleOf(0));
  const pow1 = calcRosterPower(p1.roster, moraleOf(1));
  // 1.4: yerleşkede konaklayan birlik haritada saldırıya açık değildir
  const cap0 = PL(0).captive > 0 || !!p0.inS, cap1 = mode === 'solo' || PL(1).captive > 0 || !!p1.inS;
  const playersTogether = !cap0 && !cap1 && coDist() <= CO_NEAR;

  // Krallıklar ve lord orduları
  stepDiplomacy(dt); tkWatch(); // 2.2.0: asilerin ateşkesi
  stepCamps(dt); // 1.94.0
  stepLords(dt);
  // 1.37: ticaret kervanları ve haydut sığınakları (oyuncu bir kervana/sığınağa varınca pencere açılır)
  if (stepCaravans(dt) || stepHideouts(dt)) return;
  for (const L of worldState.lords) {
    if (L.dead || L.calm > 0 || L.inS) continue;
    const d0 = (!cap0 && hostileLord(L, 0)) ? Math.hypot(p0.x - L.x, p0.z - L.z) : 1e9;
    const d1 = (mode !== 'solo' && !cap1 && hostileLord(L, 1)) ? Math.hypot(p1.x - L.x, p1.z - L.z) : 1e9;
    if (d0 < 3.6 || d1 < 3.6) {
      offerEncounter('lord', L, playersTogether, d0, d1);
      return;
    }
  }

  // Güç dengesi gözeten, köy yağmalayan, pusu kuran ve birleşen haydut yapay zekâsı
  for (const b of worldState.bandits) {
    if (b.tmp) { if (tmpStep(b, dt, [cap0, cap1], playersTogether)) return; continue; } // 1.97.0: görev çeteleri
    if (b.dead) {
      b.respawn -= dt;
      if (b.respawn <= 0) {
        const fresh = spawnBanditGroup(b.id, b.ox, b.oz, b.tplIdx);
        const nw = b.fresh; Object.assign(b, fresh, { fresh: 0, trP: 0, trN: 0 });
        b.fear = 90; // yenildikleri oyunculardan bir süre uzak dururlar
        ev(['k', b.hunt ? `🎯 ${b.name} yeniden yola çıktı.` : nw ? `💀 Diyarda yeni bir çete türedi: ${b.name}.` : `💀 ${b.name} bölgede yeniden görüldü!`]);
      }
      continue;
    }
    const tpl = BANDIT_TEMPLATES[b.tplIdx % BANDIT_TEMPLATES.length];
    b.fear = Math.max(0, (b.fear || 0) - dt);
    b.calm = Math.max(0, (b.calm || 0) - dt); // vazgeçilen/kaçılan çete kısa süre peşe düşmez
    b.raidCd = (b.raidCd ?? 90) - dt;
    // Kampında toparlanma: zamanla eksik askerlerini tamamlar
    b.heal = (b.heal || 0) + dt;
    if (b.heal > 12) {
      b.heal = 0;
      if (b.aiState !== 'CHASE') for (const [k, v] of Object.entries(tpl.roster)) if ((b.roster[k] || 0) < v) { b.roster[k]++; break; }
    }
    b.power = calcRosterPower(b.roster, 70);
    const calm0 = stCalm() && !tpl.hunt, tgt = p => p.fol && p.fol.k === 'b' && p.fol.id === b.id; // 1.68.0: birlik kurulana dek çete ancak üstüne gidilirse savaşır
    const d0 = cap0 || (calm0 && !tgt(p0)) ? 1e9 : Math.hypot(p0.x - b.x, p0.z - b.z);
    const d1 = cap1 || (calm0 && !tgt(p1)) ? 1e9 : Math.hypot(p1.x - b.x, p1.z - b.z);
    if (tpl.hunt) {
      stepHunter(b, dt);
      // Oyuncuya ancak oyuncu üstüne giderse (kilitlenirse) çatışma açılır
      const f0 = p0.fol && p0.fol.k === 'b' && p0.fol.id === b.id, f1 = mode !== 'solo' && p1.fol && p1.fol.k === 'b' && p1.fol.id === b.id;
      if (!(b.calm > 0) && ((f0 && d0 < 3.4) || (f1 && d1 < 3.4))) { offerEncounter('field', b, playersTogether, f0 ? d0 : 1e9, f1 ? d1 : 1e9); return; }
      continue;
    }
    const nearestP = d0 <= d1 ? p0 : p1;
    const minDist = Math.min(d0, d1);
    const sense = b.aiState === 'AMBUSH' ? 18 : 34;
    const eff = playersTogether ? (pow0 + pow1) : (d0 <= d1 ? pow0 : pow1);

    b.fleeT = Math.max(0, (b.fleeT || 0) - dt);
    if (b.aiState === 'FLEE' && !(b.calm > 0) && (b.fleeT > 0 || minDist < sense + 16) && b.power < eff * 0.95) {
      // 1.36.7: kaçış kararı sınırda gidip gelmez — en az 2,5 sn ve algı sınırının 16 m dışına çıkana dek sürer
    } else if (minDist < sense && !(b.calm > 0)) {
      const brave = (b.fear > 0 ? 1.5 : 0.95) * zorOf().ces; // 2.3.0
      if (b.power >= eff * brave) b.aiState = 'CHASE';
      else if (b.power < eff * 0.85 || b.fear > 0) {
        // Birleş: yakındaki bir çeteyle birlikte yetecek güce ulaşıyorsa güç birliği yapar
        const mate = !b.fear && !isKara(b) && worldState.bandits.find(o => o !== b && !o.dead && !o.hunt && !o.tmp && !isKara(o) && Math.hypot(o.x - b.x, o.z - b.z) < 30 && b.power + o.power >= eff * 0.95);
        if (mate) {
          for (const k of ALL_TROOP_KEYS) b.roster[k] = (b.roster[k] || 0) + (mate.roster[k] || 0);
          mate.dead = 1; mate.respawn = 45;
          b.name = 'Birleşik Çeteler';
          b.power = calcRosterPower(b.roster, 70);
          b.aiState = 'CHASE';
          ev(['k', '💀 İki çete güçlerini birleştirdi ve saldırıya geçti!']);
        } else if (b.aiState !== 'FLEE') { b.aiState = 'FLEE'; b.fleeT = 2.5; b.fA = undefined; }
      } else if (b.aiState !== 'RAID') b.aiState = 'PATROL';
      if (b.aiState === 'CHASE' && Math.hypot(b.x - b.ox, b.z - b.oz) > 90) b.aiState = 'HOME'; // kampından çok uzaklaşmaz
    } else if (b.aiState === 'CHASE' || b.aiState === 'FLEE') {
      if (b.aiState === 'FLEE') b.pant = 6; // kaçtıktan sonra bir süre olduğu yerde soluklanır, hemen kampına (oyuncuya doğru) dönmez
      b.aiState = 'HOME';
    }

    // Boştayken: korumasız köyleri hedef alır ya da yol kenarında pusu kurar
    if (b.aiState === 'PATROL' || b.aiState === 'HOME' || b.aiState === 'AMBUSH') {
      if (!tpl.amb && b.raidCd <= 0) {
        let best = null, bd = 130;
        for (const s of SETTLEMENTS) {
          if (s.type !== 'village' || s.raid > 0) continue;
          const d = Math.hypot(s.x - b.ox, s.z - b.oz);
          if (d < bd) { bd = d; best = s; }
        }
        if (best) { b.aiState = 'RAID'; b.tgt = best.id; }
        b.raidCd = 150 + Math.random() * 120;
      } else if (tpl.amb && b.aiState === 'PATROL') b.aiState = 'HOME';
    }

    let sp = 0, gx = b.x, gz = b.z;
    b.pant = Math.max(0, (b.pant || 0) - dt);
    if (b.aiState === 'FLEE') {
      // 1.36.7: araziyi kullanarak kaçar; yön yarım saniyede bir seçilir, belirgin biçimde daha iyisi yoksa korunur ve yavaşça döner
      b.fT = (b.fT || 0) - dt;
      if (b.fA === undefined || b.fT <= 0) {
        b.fT = 0.5;
        const away = Math.atan2(b.x - nearestP.x, b.z - nearestP.z);
        const cur = b.fA === undefined ? -1e9 : fleeScore(b, b.fA, away, nearestP);
        let bestA = b.fA ?? away, bsc = -1e9;
        for (let i = 0; i < 16; i++) { const a = away + (i < 8 ? i : i - 16) * TAU / 16, sc = fleeScore(b, a, away, nearestP); if (sc > bsc) { bsc = sc; bestA = a; } }
        if (b.fA === undefined || bsc > cur + 0.6 || cur < -50) b.fA = bestA;
        if (b.fH === undefined || b.fA !== bestA && cur < -50) b.fH = b.fA;
      }
      b.fH = turnTo(b.fH ?? b.fA, b.fA, 2.4 * dt);
      gx = b.x + Math.sin(b.fH) * 10; gz = b.z + Math.cos(b.fH) * 10; sp = 6.8;
    } else if (b.pant > 0 && b.aiState === 'HOME') {
      sp = 0;
    } else if (b.aiState === 'CHASE') {
      gx = nearestP.x; gz = nearestP.z; sp = 6.4;
    } else if (b.aiState === 'RAID') {
      const s = SETTLEMENTS.find(x => x.id === b.tgt);
      if (!s || s.raid > 0) b.aiState = 'HOME';
      else {
        gx = s.x; gz = s.z; sp = 5.2;
        if (Math.hypot(s.x - b.x, s.z - b.z) < 4) {
          s.raid = raidT(s, 60); s.stock = 0; s.pool = [];
          if (s.owner === 0 || s.fief) addSRel(s, -50);
          if (s.owner === 0 || nearAnyPlayer(s.x, s.z)) wnews(`🔥 ${s.name} yağmalandı (${b.name}).`);
          b.aiState = 'HOME';
        }
      }
    } else if (b.aiState === 'HOME') {
      gx = tpl.amb ? b.ax : b.ox; gz = tpl.amb ? b.az : b.oz; sp = 4.5;
      // 1.36.7: kampı güçlü bir birliğin dibindeyse dönmez, güvenli uzaklıkta bekler (kaç-dön-kaç döngüsü olmaz)
      if (b.power < eff * 0.95 && minDist < sense + 40 && Math.hypot(gx - nearestP.x, gz - nearestP.z) < sense + 18) sp = 0;
      if (Math.hypot(gx - b.x, gz - b.z) < 3) b.aiState = tpl.amb ? 'AMBUSH' : 'PATROL';
    } else if (b.aiState === 'AMBUSH') {
      gx = b.ax; gz = b.az; sp = 2;
    } else {
      b.ang += dt * 0.38;
      gx = b.ox + Math.cos(b.ang) * 9.0; gz = b.oz + Math.sin(b.ang) * 9.0; sp = 3.4;
    }
    const dx = gx - b.x, dz = gz - b.z, d = Math.hypot(dx, dz);
    if (d > 0.1 && sp > 0) {
      const m = inForest(b.x, b.z) ? 1 : (distRoad(b.x, b.z) < 4 ? 1.2 : 1); // ormanı iyi bilirler
      const [wx, wz] = b.aiState === 'FLEE' ? [gx, gz] : navTarget(b, gx, gz, dt);
      if (b.aiState === 'FLEE') b.nv = null;
      navStep(b, wx, wz, sp * m * dt);
      b.x = clamp(b.x, -WORLD_HALF, WORLD_HALF); b.z = clamp(b.z, -WORLD_HALF, WORLD_HALF);
      if (b.aiState !== 'PATROL') b.ang = b.aiState === 'FLEE' ? b.fH : Math.atan2(dx, dz);
    }
    b.hid = b.aiState === 'AMBUSH' && minDist > 16 ? 1 : 0;

    // Çatışma teması: önce karar penceresi
    const c1 = mode === 'solo' ? 1e9 : d1;
    if (!(b.calm > 0) && (d0 < 3.4 || c1 < 3.4)) {
      offerEncounter('field', b, playersTogether, d0, c1);
      return;
    }
  }
}

// 1.36.7: kaçış yönü puanı — oyuncudan uzaklaşma, orman/yükselti; önü (6–24 m) suya, köprüsüz nehre ya da harita kenarına çıkan yön elenir
function fleeScore(b, a, away, P) {
  const sx = Math.sin(a), cz = Math.cos(a), lim = WORLD_HALF - 20;
  let sc = Math.cos(angDiff(a, away)) * 2.2;
  for (const r of [6, 12, 18, 24]) {
    const tx = b.x + sx * r, tz = b.z + cz * r;
    if (wet(tx, tz, 2) || Math.abs(tx) > lim || Math.abs(tz) > lim) return r <= 6 ? -100 : -60 + r;
  }
  const tx = b.x + sx * 16, tz = b.z + cz * 16;
  return sc + forestN(tx, tz) * 0.9 + HW(tx, tz) * 0.02 + (Math.hypot(tx - P.x, tz - P.z) - Math.hypot(b.x - P.x, b.z - P.z)) * 0.03;
}
// 1.24: kelle avcısı: kampının çevresinde dolaşır, gücünün yettiği çeteleri kovalar, yakalayınca haritada çarpışır
function stepHunter(b, dt) {
  const B = worldState.bandits, prey = o => !o.dead && !o.hunt && !o.hid && !o.tmp && o.tplIdx !== 3; // hikaye çetesine dokunmazlar
  let T = b.tgt >= 0 ? B.find(o => o.id === b.tgt && prey(o)) : null;
  if (T && Math.hypot(T.x - b.ox, T.z - b.oz) > 200) T = null;
  b.think = (b.think || 0) - dt;
  b.rest = Math.max(0, (b.rest || 0) - dt); // çatışmadan sonra kampında dinlenir
  if (!T && b.think <= 0 && !b.rest) {
    b.think = 4;
    let bd = 160;
    for (const o of B) {
      if (!prey(o) || o.power > b.power * 1.15) continue;
      const d = Math.hypot(o.x - b.x, o.z - b.z);
      if (d < bd && Math.hypot(o.x - b.ox, o.z - b.oz) < 180) { bd = d; T = o; }
    }
  }
  b.tgt = T ? T.id : -1;
  let gx, gz, sp;
  if (T) { gx = T.x; gz = T.z; sp = 6.6; b.aiState = 'HUNT'; }
  else if (Math.hypot(b.x - b.ox, b.z - b.oz) > 24) { gx = b.ox; gz = b.oz; sp = 4.6; b.aiState = 'HOME'; }
  else { b.ang += dt * 0.3; gx = b.ox + Math.cos(b.ang) * 16; gz = b.oz + Math.sin(b.ang) * 16; sp = 3.4; b.aiState = 'PATROL'; }
  const dx = gx - b.x, dz = gz - b.z;
  if (Math.hypot(dx, dz) > 0.1) {
    const [wx, wz] = navTarget(b, gx, gz, dt);
    navStep(b, wx, wz, sp * dt);
    b.x = clamp(b.x, -WORLD_HALF, WORLD_HALF); b.z = clamp(b.z, -WORLD_HALF, WORLD_HALF);
    if (b.aiState !== 'PATROL') b.ang = Math.atan2(dx, dz);
  }
  b.hid = 0;
  if (T && Math.hypot(T.x - b.x, T.z - b.z) < 3.5) {
    const r = autoResolve(b.power, T.power), seen = nearAnyPlayer(b.x, b.z);
    if (r.aWins) { shrinkRoster(b.roster, r.winLoss); T.dead = 1; T.respawn = 60; if (seen) wnews(`🎯 ${b.name}, ${T.name} çetesini dağıttı.`); }
    else { shrinkRoster(T.roster, r.winLoss); b.dead = 1; b.respawn = 180; if (seen) wnews(`💀 ${T.name}, ${b.name} ödül avcılarını dağıttı.`); }
    b.tgt = -1; b.rest = 90; b.power = calcRosterPower(b.roster, 70); T.power = calcRosterPower(T.roster, 70);
  }
}

