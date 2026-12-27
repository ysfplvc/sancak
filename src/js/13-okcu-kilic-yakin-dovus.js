// ---------- OKÇU / ARBALETÇİ FİZİĞİ ----------
// ---------- 1.1 "KILIÇ": SİLAH SINIFLARI, KALKAN, YAN/ARKA VURUŞ, AT CANI, DAYANIKLILIK ----------
const SARS_K = 14; // 1.98.0: bunun altındaki darbe Sarsılmaz komutanı sendeletmez
const ARROWS_AI = 20, ARROWS_PLAYER = 30;
const horseHp = tier => 90 + tier * 25;
const SIDE_MUL = 1.3, BACK_MUL = 1.6, SPEAR_VS_CAV = 1.6;
const STA_ATK = 10, STA_BASH = 18, STA_REGEN = 22;
// Hedefe hangi yönden vuruluyor: 0 ön, 1 yan, 2 arka
function hitSide(t, fromX, fromZ) {
  const rel = Math.abs(angDiff(Math.atan2(fromX - t.x, fromZ - t.z), t.mounted ? t.yaw : t.aim));
  return rel > 2.3 ? 2 : (rel > 1.25 ? 1 : 0);
}
function rosterShare(r, f) {
  let n = 0, m = 0;
  for (const k of ALL_TROOP_KEYS) { const c = r[k] || 0; n += c; if (f(TROOP_TYPES[k])) m += c; }
  return n ? m / n : 0;
}
// a ordusunun b ordusuna karşı birlik üstünlüğü çarpanı (otomatik savaş için)
function counterMul(a, b) {
  const spr = t => t.wpn === 'spear', cav = t => t.branch === 'cav', rng = t => t.branch === 'rng';
  return 1 + 0.6 * rosterShare(a, spr) * rosterShare(b, cav) + 0.35 * rosterShare(a, cav) * rosterShare(b, rng) + 0.25 * rosterShare(a, rng) * rosterShare(b, spr);
}
function killHorse(h, by) {
  if (!h || h.dead) return;
  h.dead = 1; h.hp = 0; h.speed = 0;
  const r = h.rider ? units.find(x => x.id === h.rider) : null;
  h.rider = 0;
  ev(['neigh', r2(h.x), r2(h.z)]);
  if (r && !r.dead) {
    r.mounted = 0; r.horse = 0; r.stagger = Math.max(r.stagger, 1.0); r.atk = 0;
    r.moveSpd = Math.min(r.moveSpd || 3.6, 3.6);
    r.x += Math.cos(h.yaw) * 0.9; r.z -= Math.sin(h.yaw) * 0.9;
    damage(r, by, 8, 1.0);
    if (r.player >= 0) ev(['k', `🐎 ${names[r.player]} atından düştü!`]);
  }
}
function damageHorse(h, by, dmg) {
  if (!h || h.dead) return;
  if (h.rider) { const r = units.find(u => u.id === h.rider); if (r && r.player >= 0 && pk(r.player, 'zirhli')) dmg *= 0.5; } // 1.98.0
  h.hp = (h.hp ?? horseHp(h.tier || 1)) - dmg * tempoMul();
  if (h.hp <= 0) killHorse(h, by);
  else ev(['hh', h.id, by ? r2(Math.atan2(by.x - h.x, by.z - h.z)) : 0]); // 1.16: at irkilir
}
// Kalkanla itme: önündeki düşmanı sendeletir, bloğunu kırar
function shieldBash(u) {
  let best = null, bd = 1e9;
  for (const t of units) {
    if (t.dead || t.team === u.team || t.mounted) continue;
    if (Math.abs((t.yOffset || 0) - (u.yOffset || 0)) > 2.2) continue;
    const dx = t.x - u.x, dz = t.z - u.z, d = Math.hypot(dx, dz);
    if (d > 1.9 || Math.abs(angDiff(Math.atan2(dx, dz), u.aim)) > 1.0) continue;
    if (d < bd) { bd = d; best = t; }
  }
  if (!best) return;
  const t = best, d = bd || 1;
  t.block = 0; t.blockT = -0.6; t.atk = 0; t.stagger = Math.max(t.stagger, 1.1);
  t.x += (t.x - u.x) / d * 1.2; t.z += (t.z - u.z) / d * 1.2;
  if (t.player >= 0) t.sta = Math.max(0, (t.sta ?? 100) - 25);
  ev(['bash', r2(t.x), r2(t.z)]);
  damage(t, u, 5, 1.1);
}
function fireProjectile(shooter, yaw, pitchAngle, isCrossbow, power = 1) {
  if (!shooter.onWall) shooter.ammo = Math.max(0, (shooter.ammo || 0) - 1);
  const hx = shooter.troopKey === 'hxb' || plXb(shooter); // 1.36.9: ağır arbalet: daha hızlı ok, zırh ve kalkan deler
  if (hx) isCrossbow = true;
  const speed = (isCrossbow ? (hx ? 74 : 65) : 55) * (0.4 + 0.6 * power); // 1.36.2: gerçekçi ok hızı; az gerilen yay kısa atar
  const startY = H(shooter.x, shooter.z) + (shooter.yOffset || 0) + (shooter.mounted ? 2.4 : 1.55);
  const startX = shooter.x + Math.sin(yaw) * 0.55;
  const startZ = shooter.z + Math.cos(yaw) * 0.55;
  const cosP = Math.cos(pitchAngle);
  arrows.push({
    id: nextId++,
    team: shooter.team,
    ownerId: shooter.id, w: shooter.onWall ? 1 : 0, // 1.31: surdan atılan ok kendi surunun dişlerine takılmaz
    x: startX, y: startY, z: startZ,
    vx: Math.sin(yaw) * speed * cosP,
    vy: Math.sin(pitchAngle) * speed,
    vz: Math.cos(yaw) * speed * cosP,
    dmg: (shooter.baseDmg || (isCrossbow ? 40 : 24)) * (0.35 + 0.65 * power),
    xb: isCrossbow ? 1 : 0, hxb: hx ? 1 : 0,
    stuck: 0,
    life: 5.0
  });
  ev(['b', r2(shooter.x), r2(shooter.z)]);
}

function computeBallisticPitch(dx, dy, dz, speed) {
  const horiz = Math.max(0.5, Math.hypot(dx, dz));
  const flightT = horiz / speed;
  const vy = (dy + 0.5 * GRAVITY * flightT * flightT) / flightT;
  return clamp(Math.atan2(vy, speed), -0.45, 0.75);
}

function stepProjectiles(dt) {
  for (let i = arrows.length - 1; i >= 0; i--) {
    const a = arrows[i];
    a.life -= dt;
    if (a.life <= 0) { arrows.splice(i, 1); continue; }
    if (a.stuck) continue;
    // 1.36.2: hızlı ok askerin içinden atlamasın diye adım adım ilerler (her adım ~0.4 m)
    const nS = Math.max(1, Math.ceil(Math.hypot(a.vx, a.vy, a.vz) * dt / 0.4)), h = dt / nS;
    let gone = false;
    for (let ss = 0; ss < nS && !gone; ss++) {
    a.vy -= GRAVITY * h;
    a.x += a.vx * h; a.y += a.vy * h; a.z += a.vz * h;

    const groundY = H(a.x, a.z);
    if (a.y <= groundY + 0.05) {
      a.y = groundY + 0.05; a.stuck = 1; a.life = 2.5;
      break;
    }
    if (a.bolt && siegeState.active && boltVehicleHit(a)) { a.stuck = 1; a.life = 2.5; break; } // 1.36.9: cırit koçbaşına/kuleye saplanır, kıymıklar iticileri yaralar
    if (siegeState.active ? siegeArrowBlock(a) : BF.koy && koyCamIn(a.x, a.y, a.z)) {
      a.stuck = 1; a.life = 2.5;
      ev(['c', r2(a.x), r2(a.z), r2(a.y)]);
      break;
    }

    for (const u of units) {
      if (u.dead || u.team === a.team) continue;
      const uy = H(u.x, u.z) + (u.yOffset || 0);
      const uTop = uy + (u.mounted ? 2.7 : 1.95);
      if (a.y < uy || a.y > uTop) continue;
      const d = Math.hypot(a.x - u.x, a.z - u.z);
      if (d < (u.mounted ? 0.85 : 0.55)) {
        if (bfForest(u.x, u.z) && Math.random() < 0.4) { // 1.7: ormanda dallar okların bir kısmını tutar
          ev(['c', r2(u.x), r2(u.z), r2(a.y)]); arrows.splice(i, 1); gone = true; break;
        }
        const toShooter = Math.atan2(-a.vx, -a.vz);
        const front = Math.abs(angDiff(toShooter, u.mounted ? u.yaw : u.aim));
        // 1.1: kalkanlı piyade önden gelen okların çoğunu blok yapmadan da tutar
        // 1.2: kalkan duvarındaki asker (yan yana kalkanlar) önden gelen okların neredeyse hepsini tutar
        // 1.36.9: ağır arbalet oku kalkanı çoğu kez deler; balista cıriti kalkanı parçalar (hasarın %75'i geçer, asker savrulur)
        let shB = (u.block && (u.shield || u.player < 0) && front < (u.inWall ? 1.5 : 1.2) && !(a.hxb && Math.random() < 0.4)) || (u.shield && !u.rangedMode && !u.mounted && !u.atk && front < (u.inWall ? 1.4 : 1.0) && Math.random() < (u.inWall ? 0.95 : 0.7) * (a.hxb ? 0.45 : 1));
        if (shB && a.bolt) { shB = false; a.shP = 1; ev(['c', r2(u.x), r2(u.z), r2(a.y)]); }
        if (shB) {
          ev(['c', r2(u.x), r2(u.z), r2(a.y)]);
          ev(['as', u.id, r2(a.y - uy), r2(Math.atan2(a.vx, a.vz)), 1]); // 1.13: ok kalkana saplanır
          arrows.splice(i, 1); gone = true;
          break;
        }
        const attacker = units.find(x => x.id === a.ownerId);
        u.arT = 3; // 1.56: ok yiyen asker birkaç saniye kalkanını kaldırarak ilerler
        // 1.1: arbalet zırhı deler, yay zırha takılır
        const zn = arrowZone(u, a.y - uy), ap = attacker && attacker.player >= 0 ? attacker.player : -1, arm = (u.armor || 0) * zoneArm(u, zn) * (pk(ap, 'delen') ? 0.5 : 1); // 1.93.0
        let dmg = Math.max(8, a.dmg - arm * (a.bolt ? 0.1 : a.hxb ? 0.12 : a.xb ? 0.25 : 0.9)) * (a.xb ? 1 : 1 - Math.min(0.35, arm * 0.03)) * (attacker && attacker.team === 0 ? moraleDmg(moraleOf(attacker.owner)) : 1.0);
        if (attacker && attacker.player >= 0) dmg *= (1 + 0.07 * PL(attacker.player).tr.ok) * (1 + eqv(attacker.player, 'b', 'v')) * (1 + (wsOf(attacker.player).ok || 0) * 0.002) * (attacker.mounted && pk(ap, 'atok') ? 1.2 : 1) * (zn === 1 && pk(ap, 'usta') ? 1.4 : 1);
        if (front > 2.3) dmg *= 1.25;
        // Atlıya atılan okların bir kısmı ata saplanır
        if (u.mounted && Math.random() < 0.4) { ev(['ash', u.horse, r2(Math.atan2(a.vx, a.vz))]); damageHorse(hb(u.horse), attacker, dmg); arrows.splice(i, 1); gone = true; break; } // 1.16: ok ata saplanır
        dmg *= zoneMul(u, zn);
        if (a.shP) dmg *= 0.75;
        damage(u, attacker, dmg, a.bolt ? 0.8 : 0.22, zn);
        if (a.bolt && !u.dead && u.player < 0 && !u.boss && !u.climb && !u.onWall) u.kdT = 1.0; // cırit askeri yere serer
        ev(['as', u.id, r2(a.y - uy), r2(Math.atan2(a.vx, a.vz)), 0]); // 1.13: ok gövdeye saplanır
        arrows.splice(i, 1); gone = true;
        break;
      }
    }
    }
  }
}

// ---------- YAKIN DÖVÜŞ & KOÇBAŞI ----------
// 1.22: vuruş türünü düşmanın yeri seçer — yerdeki ya da diz çökmüş düşmana tepeden, yandakine o yandan yatay,
// öndeki ve biraz uzaktakine saplama; atlı hangi yana bakıyor ya da düşman hangi yandaysa o yandan yukarıdan aşağı vurur.
function smartDir(u) {
  const reach = u.mounted ? 3.7 : 2.9;
  let t = null, bd = 1e9;
  for (const o of units) {
    if (o.dead || o.team === u.team) continue;
    const dx = o.x - u.x, dz = o.z - u.z, d = Math.hypot(dx, dz);
    if (d > reach + (o.mounted ? 0.6 : 0) || Math.abs(angDiff(Math.atan2(dx, dz), u.aim)) > 1.45) continue;
    if (d < bd) { bd = d; t = o; }
  }
  if (u.player < 0) u.ap = t && (t.kdT > 0 || t.brace) && !u.mounted ? -0.4 : 0; // yerdekine bakarak vurur
  if (u.mounted) {
    const sd = t ? angDiff(Math.atan2(t.x - u.x, t.z - u.z), u.yaw) : angDiff(u.aim, u.yaw);
    if (t && t.mounted && Math.abs(sd) < 0.4) return sd > 0 ? 2 : 3; // karşıdan gelen atlıya yatay
    return sd > 0.15 ? 7 : 8; // solundaysa sol yandan, değilse sağ yandan yukarıdan aşağı
  }
  const ap = u.ap || 0;
  if (!t) return ap > 0.3 || ap < -0.3 ? 1 : (u.alt = u.alt === 2 ? 3 : 2);
  const rel = angDiff(Math.atan2(t.x - u.x, t.z - u.z), u.aim);
  if (t.kdT > 0 || t.brace || ap < -0.3) return 1;
  if (rel > 0.35) return 2; // solda: sağdan sola yatay
  if (rel < -0.35) return 3; // sağda: soldan sağa ters
  if (t.mounted || ap > 0.35) return 1;
  if (bd > 1.6 && !t.block) return 4; // önde ve biraz uzakta: saplama
  return (u.alt = u.alt === 2 ? 1 : u.alt === 1 ? 3 : 2); // dip dibe: sağ, tepe, sol sırayla
}
function startAtk(u, dir) {
  if (u.atk || u.stagger > 0 || u.dead) return;
  if (dir === 6) {
    // 1.1: kalkanla itme (yalnız yaya ve kalkanlı)
    if (!u.shield || u.mounted || u.rangedMode) return;
    if (u.player >= 0) { if (u.sta < STA_BASH) return; u.sta -= STA_BASH; }
    u.atk = 6; u.atkT = 0; u.hitDone = 0; u.swung = 0; u.atkId = atkCounter++; u.block = 0; u.blockT = 0;
    return;
  }
  if (u.rangedMode) {
    if (u.ammo <= 0 && !u.onWall) {
      u.rangedMode = 0;
      if (u.player >= 0) ev(['k', `🏹 ${names[u.player]}: oklar bitti, kılıç kuşanıldı`]);
      return;
    }
    // 1.17: komutan yayı basılı tutarak gerer, bırakınca atar (arbalet anında atar)
    if (plXb(u)) { // 1.36.9: oyuncunun ağır arbaleti — germe yok; atınca kurulana dek bekler
      if (u.xbR > 0) { if (u.player === 0 && mode !== 'client' && !u.xbTip) { u.xbTip = 1; showToast('⏳ Arbalet kuruluyor…'); } return; }
      const pi = inputs[u.player];
      fireProjectile(u, pi.ay ?? u.aim, pi.ap ?? 0.08, true);
      u.xbR = XB_RELOAD * (pk(u.player, 'hizliel') ? 0.67 : 1) * (u.mounted && pk(u.player, 'atok') ? 0.75 : 1); u.xbTip = 0; u.atk = 4; u.atkT = ATK_STRIKE; u.hitDone = 1; u.swung = 1;
      return;
    }
    if (u.player >= 0 && !isXbK(u.troopKey)) { if (!u.drawing) { u.drawing = 1; u.drw = 0; u.drwFull = 0; } return; }
    // 1.4: oyuncu kendi nişangâhına atar (misafir de kendi açısını yollar)
    const pi = u.player >= 0 ? inputs[u.player] : null;
    const pitch = pi && pi.ap !== undefined ? pi.ap : 0.08;
    fireProjectile(u, pi && pi.ay !== undefined ? pi.ay : u.aim, pitch, isXbK(u.troopKey));
    u.atk = 4; u.atkT = ATK_STRIKE; u.hitDone = 1; u.swung = 1;
    return;
  }
  u.atk = dir; u.atkT = 0; u.hitDone = 0; u.swung = 0; u.atkId = atkCounter++; u.block = 0; u.blockT = 0; u.holdT = 0; u.atkA = 0; u.atkM = 0;
  // Yorgun komutan daha zayıf vurur
  if (u.player >= 0) { u.tired = u.sta < STA_ATK ? 1 : 0; u.sta = Math.max(0, u.sta - STA_ATK); }
}

// Test modu: savaştaki bütün düşman askerlerini bir anda indirir (yalnız test modu açık oyuncu kullanabilir)
function testKillAll(slot) {
  if (!PL(slot).test || gameState !== 'battle' || siegeState.walk) return;
  const me = units.find(u => u.player === slot), team = me ? me.team : 0;
  let n = 0; for (const u of units) if (!u.dead && u.team !== team) { kill(u, null); n++; }
  deployT = 0; ev(['k', `🧪 Test modu: ${n} düşman askeri indirildi`]);
}
function kill(t, by) {
  if (t.arena && siegeState.arena) { // 1.36.10: arenada ölüm yok — canı biten yenilir, yere düşer, dövüşten çıkar
    Object.assign(t, { hp: 1, aOut: 1, atk: 0, block: 0, kdT: 3.4, stagger: 1, vx: 0, vz: 0, qAtk: 0, rangedMode: 0, drawing: 0 }); // bayılır: ~3,4 sn yerde yatar (stepArenaOut kalkıp çıkışa yürütür)
    ev(['k', t.player >= 0 ? `🏳️ ${names[t.player]} arenada yenildi` : '🏳️ Bir arena dövüşçüsü yenildi']);
    return;
  }
  t.dead = 1; t.deadT = 0; t.atk = 0; t.block = 0; t.hp = 0;
  if (t.mounted) { const h = hb(t.horse); if (h) { h.rider = 0; h.speed *= 0.5; } t.mounted = 0; t.horse = 0; }
  if (by && by.player >= 0) ev(['k', `⚔ ${names[by.player]} bir düşmanı indirdi`]);
  if (t.player >= 0) ev(['k', `☠ ${names[t.player]} yaralandı`]);
  if (t.cmp) { ev(['k', `🩹 ${cmpTag(t)} yaralanıp düştü (savaştan sonra yine yanında)`]); (bxp.cf || (bxp.cf = {}))[t.cmp] = 1; } // 1.57.0 · 1.60.0: rapor
  moraleOnDeath(t);
}

// 0.9: komutanlık — sağ komutanın 14 m yakınındaki askerler daha sert vurur
const cmdAuraPct = slot => Math.min(0.3, 0.025 * PL(slot).lvl);
function cmdAura(u) {
  const c = units.find(x => x.player === u.owner && !x.dead && x.hp > 0);
  return c && Math.hypot(c.x - u.x, c.z - u.z) < 14 ? 1 + cmdAuraPct(u.owner) : 1;
}
function damage(t, by, dmg, stagger, zn = 0) {
  if (by && by.team === 0 && !(by.player >= 0) && (by.owner === 0 || by.owner === 1)) dmg *= cmdAura(by);
  if (by && !isSiegeMode) dmg *= 1 + clamp((H(by.x, by.z) - H(t.x, t.z)) * 0.07, -0.2, 0.3); // 1.7: yukarıdan vuran güçlü vurur
  dmg *= DMG_K * tempoMul(); if (by) dmg *= zorDmg(t); // 2.3.0: zorluk
  if (siegeState.active) { // 1.31: kale savunanı korur; tırmanan ve merdivendeki savunmasızdır
    const S = siegeState;
    if (t.team !== S.at) dmg *= t.onWall ? 0.65 : 0.72;
    if (t.climb) dmg *= 1.5;
    if (by && by.team !== S.at && by.onWall && !by.rangedMode && t.team === S.at) dmg *= 1.25; // yukarıdan vuran
  }
  if (t.player >= 0 && PL(t.player).test) dmg = 0; // 1.10: test modu — komutan ölümsüz
  if (t.snT > 0) dmg = 0; // 1.98.0: son nefes
  if (!t.dead) creditHit(by, Math.min(dmg, Math.max(0, t.hp)), t.hp - dmg <= 0);
  if (dmg < SARS_K && t.player >= 0 && pk(t.player, 'sars')) stagger = 0; // 1.98.0
  if (t.hp - dmg <= 0 && sonNefes(t)) return;
  if (t.player >= 0) stagger *= 0.5; // 1.10.1: komutan darbelere daha dayanıklı
  t.hp -= dmg; t.stagger = Math.max(t.stagger, stagger);
  if (t.atk && t.atkT < ATK_STRIKE && !t.les && (t.player < 0 || stagger >= 0.25)) t.atk = 0;
  if (zn === 2 && !t.mounted) t.legT = LEG_T; // 1.93.0
  ev(['h', r2(t.x), r2(t.z), (t.yOffset || 0) + (t.mounted ? 2.3 : 1.4), t.id, by ? by.id : 0, dmg >= 26 ? 1 : 0, Math.round(dmg), t.hp <= 0 && !t.dead ? 1 : 0, zn]);
  if (t.hp <= 0) kill(t, by);
}

function speedOf(u) { if (u.mounted) { const h = hb(u.horse); return h ? h.speed : 0; } return Math.hypot(u.vx, u.vz); }

function strike(u) {
  if (u.atk === 6) return shieldBash(u);
  const reach = u.mounted ? (u.spear ? 3.7 : 3.0) : (u.spear ? 2.75 + (ikiEl(u) ? IKI_MENZIL : 0) : 2.35), cone = u.atk === 4 || u.spear ? 0.7 : 1.18;
  const moraleDmgMul = u.team === 0 ? moraleDmg(moraleOf(u.owner)) : 1.0;

  const S = siegeState, kapiM = u.player >= 0 && pk(u.player, 'kapi') ? 2 : 1;
  if (S.active && u.team === S.at && !u.climb && !u.onWall && !u.stair) {
    const lz = u.z * S.sw;
    if (!S.gateBroken && Math.abs(u.x) < 3.4 && Math.abs(lz - 16.5) < 2.2) {
      S.gateHp = Math.max(0, S.gateHp - 9 * moraleDmgMul * kapiM); // 1.31: kılıçla kapı zor kırılır
      if (u.player >= 0) bxp.cmd[u.player] += 4;
      ev(['ram', 0, 18 * S.sw]);
      if (S.gateHp <= 0) { S.gateBroken = true; ev(['k', '💥 Sur kapısı kırıldı! Avluya hücum!']); }
      return;
    }
    // 1.6: şehrin iç kapısı
    if (S.inner && SG.ig && !S.igOpen && Math.abs(u.x - SG.ig[0]) < 3.4 && Math.abs(lz - (SG.IZ - 1.5)) < 2.2) {
      S.igHp = Math.max(0, S.igHp - 14 * moraleDmgMul * kapiM);
      if (u.player >= 0) bxp.cmd[u.player] += 4;
      ev(['ram', SG.ig[0], SG.IZ * S.sw]);
      if (S.igHp <= 0) { S.igOpen = 1; ev(['k', '💥 İç kapı kırıldı! İç avluya girin!']); }
      return;
    }
  }

  let best = null, bd = 1e9;
  for (const t of units) {
    if (t.dead || t.team === u.team) continue;
    if (siegeState.arena && (!t.arena !== !u.arena || t.aOut)) continue; // 1.36.10: arenada yalnız arena dövüşçüleri
    if (Math.abs((t.yOffset || 0) - (u.yOffset || 0)) > 2.2) continue;
    const dx = t.x - u.x, dz = t.z - u.z, d = Math.hypot(dx, dz);
    if (d > reach + (t.mounted ? 0.6 : 0)) continue;
    if (Math.abs(angDiff(Math.atan2(dx, dz), u.aim)) > cone) continue;
    if (d < bd) { bd = d; best = t; }
  }
  if (!best) { grHit(u, moraleDmgMul * kapiM); return; }
  const t = best;
  const toAtt = Math.atan2(u.x - t.x, u.z - t.z);
  const side = hitSide(t, u.x, u.z);
  let guardBroken = false, blk = 0;
  // Blok yalnız önden gelen vuruşu tutar; yandan ya da arkadan gelen geçer
  if (t.block && !t.atk && side === 0 && Math.abs(angDiff(toAtt, t.aim)) < 1.25) {
    if (t.player >= 0) {
      // 1.1: her tutulan vuruş dayanıklılık yer; biterse savunma çöker
      // 1.76.0: doğru yöndeki blok yarı yarıya az, ters yöndeki yarı yarıya fazla yorar; kalkansız (kılıçla) blok daha ağırdır, iyi kalkan hafifletir
      blk = blkOk(u.atk, t.bd | 0);
      t.sta = (t.sta ?? 100) - (12 + (u.baseDmg || 24) * 0.3) * BLK_K[blk] * (t.shield ? 1 - (t.arena ? 0 : eqv(t.player, 'k', 'bl')) : 1.35);
      ev(['bk', t.player, blk]);
      if (t.sta <= 0) {
        t.sta = 0; t.block = 0; t.stagger = Math.max(t.stagger, 0.9); guardBroken = true;
        ev(['brk', r2(t.x), r2(t.z)]);
        ev(['k', `🛡️ ${names[t.player]}: savunma çöktü!`]);
      } else if (pk(t.player, 'cevik')) t.cvT = 1.5; // 1.98.0
    } else if (u.player >= 0 && pk(u.player, 'agir') && (t.gy = (t.gy || 0) + 1) >= 2) { // 1.98.0: ağır kol ikinci vuruşta savunmayı açar
      t.gy = 0; t.block = 0; t.blockT = -0.6; t.stagger = Math.max(t.stagger, 0.9); guardBroken = true; ev(['brk', r2(t.x), r2(t.z)]);
    }
    if (!guardBroken) {
      ev(['c', r2(t.x), r2(t.z), (t.yOffset || 0) + (t.mounted ? 2.3 : 1.5), u.id, u.atk]); // 1.19: saldıranın kılıcı seker
      u.stagger = u.player >= 0 ? 0.22 : 0.45; if (t.arena) lesBlock(u, t, blk); u.atk = 0; return;
    }
  }
  if (!guardBroken && kbOk(u, t)) return kbDo(u, t); // 1.93.0: karşı blok
  if (u.arena) lesHit(u, t);
  const zn = meleeZone(u, t), dirMul = zn ? 1 : u.atk === 4 ? 0.95 : 1.0; // 1.93.0: yönün gücü artık bölgeden gelir
  let dmg = Math.max(8, (u.baseDmg || 24) * dirMul - (t.armor || 0) * zoneArm(t, zn) * 0.65) * (0.88 + Math.random() * 0.24) * moraleDmgMul;
  const krg = u.player >= 0 && pk(u.player, 'kargi') ? 1.4 : 1; // 1.98.0
  if (u.mounted) dmg += speedOf(u) * krg * (u.player >= 0 ? 2.2 * (1 + 0.08 * PL(u.player).tr.bin) * (1 + eqv(u.player, 'h', 'ch')) : 1.1);
  if (u.player >= 0) {
    dmg *= (u.tired ? 0.6 : 1.15) * wsDmg(u) * (ikiEl(u) ? IKI_HASAR[u.wk] || 1 : 1);
    dmg *= 1 + Math.min(0.35, (u.holdT || 0) * 0.5); // 1.17: basılı tutularak güçlendirilmiş vuruş
    if (!u.mounted) { // 1.19: hız bonusu — hedefe doğru koşarak vurmak güçlendirir; çok dipten vurulan kılıç zayıf iner
      const dx = t.x - u.x, dz = t.z - u.z, d = Math.hypot(dx, dz) || 1, cl = ((u.vx || 0) * dx + (u.vz || 0) * dz) / d;
      dmg *= 1 + clamp(cl * 0.06, -0.12, 0.22);
      if (d < 0.85 && !u.spear) dmg *= 0.75;
    }
    if (u.mounted && u.spear) dmg += speedOf(u) * 1.4 * krg; // 1.10: kargı hücumu
  }
  dmg *= zoneMul(t, zn);
  if (guardBroken) dmg *= 0.5;
  if (u.mounted && !t.shield) dmg *= 1.3; // kalkansız yaya (okçu) atlı darbesine açık
  dmg *= side === 2 ? BACK_MUL : (side === 1 ? SIDE_MUL : 1);
  if (u.spear && t.mounted) {
    dmg *= SPEAR_VS_CAV;
    damageHorse(hb(t.horse), u, dmg * 0.7);
    if (t.dead) return;
  } else if (u.spear) dmg *= u.player >= 0 ? 0.9 : 0.75; // yakın dövüşte mızrak kılıçtan hantal
  // 1.3: arkadan ya da yandan yenen darbe morali sarsar
  if (side) morHit(t, side === 2 ? 7 : 2.5);
  damage(t, u, dmg, side === 2 ? 0.5 : 0.3, zn);
  if (u.player >= 0) u.hsT = dmg >= 26 ? 0.07 : 0.045; // 1.19: kılıç ete gömülür gibi bir an takılır — yalnız vuranın kolu
}

function nearestEnemy(u) {
  let best = null, bd = 1e9;
  for (const t of units) {
    if (t.dead || t.team === u.team) continue;
    if (siegeState.arena && (!t.arena !== !u.arena || t.aOut)) continue;
    if (!u.rangedMode && t.onWall && !(siegeState.active && !u.mounted)) continue;
    // Mızrakçı atlıyı arar, diğer yayalar hızlı atlıyı kovalamaz
    const fast = !u.mounted && t.mounted ? (u.spear ? -8 : speedOf(t) * 1.5) : 0;
    const lvl = siegeState.active && !u.rangedMode && Math.abs((t.yOffset || 0) - (u.yOffset || 0)) > 2.2 ? 9 : 0; // 1.30: başka kattaki düşman daha uzak sayılır
    const d = Math.hypot(t.x - u.x, t.z - u.z) + Math.random() * 2.5 + fast + lvl + (siegeState.active && !u.rangedMode && u.team === siegeState.at && grBehind(t) ? 400 : 0); // 1.72.0
    if (d < bd) { bd = d; best = t; }
  }
  return best;
}

function rideHorse(u, h, mx, mz, maxSpd, dt) {
  const mag = Math.min(1, Math.hypot(mx, mz)); let ts = 0;
  if (mag > 0.15) {
    const want = Math.atan2(mx, mz), diff = Math.abs(angDiff(want, h.yaw));
    h.yaw = turnTo(h.yaw, want, (1.5 + (1 - Math.min(1, h.speed / maxSpd)) * 1.8) * dt);
    ts = mag * maxSpd * (diff > 1.6 ? 0.35 : 1);
  }
  h.speed += clamp(ts - h.speed, -9 * dt, 5 * dt);
  h.x += Math.sin(h.yaw) * h.speed * dt; h.z += Math.cos(h.yaw) * h.speed * dt;
  u.x = h.x; u.z = h.z; u.yaw = h.yaw;
  if (h.speed > 7) for (const t of units) {
    if (t.dead || t.team === u.team || t.mounted || t.bumpCd > 0) continue;
    const dx = t.x - u.x, dz = t.z - u.z, d = Math.hypot(dx, dz);
    // 1.1: yüzü ata dönük mızrakçı hücumu karşılar: at yaralanır ve durur
    if (t.spear && t.stagger <= 0 && t.cd <= 0 && d < 2.6 && Math.abs(angDiff(Math.atan2(-dx, -dz), t.aim)) < 1.0) {
      t.bumpCd = 1.5; t.cd = 1.2;
      ev(['c', r2(t.x), r2(t.z), 1.8]);
      damageHorse(h, t, 25 + h.speed * 4);
      if (!h.dead) { h.speed *= 0.2; u.stagger = Math.max(u.stagger, 0.7); damage(u, t, 8 + (t.baseDmg || 28) * 0.25, 0.7); }
      return;
    }
    // 1.2: kalkan duvarı atı göğüsler: at durur, kalkanlı sendelemeden yerinde kalır
    if (t.inWall && t.stagger <= 0 && d < 1.9 && Math.abs(angDiff(Math.atan2(-dx, -dz), t.aim)) < 1.1) {
      t.bumpCd = 1.2;
      ev(['c', r2(t.x), r2(t.z), 1.4]);
      damageHorse(h, t, 6 + h.speed * 1.5);
      h.speed *= 0.25; u.stagger = Math.max(u.stagger, 0.5);
      return;
    }
    if (d < 1.5 && (dx * Math.sin(h.yaw) + dz * Math.cos(h.yaw)) / (d || 1) > 0.3) {
      const fast = h.speed > 9; // 1.16: dörtnala çarpılan asker (komutan ve bey hariç) sırtüstü yıkılır, sonra kalkar
      t.bumpCd = 2; t.x += dx / (d || 1) * (fast ? 1.6 : 1.1); t.z += dz / (d || 1) * (fast ? 1.6 : 1.1); h.speed *= 0.7;
      if (fast && t.player < 0 && !t.boss && !t.block) { t.kdT = 1.7; t.yaw = t.aim = Math.atan2(-dx, -dz); t.atk = 0; }
      damage(t, u, (4 + h.speed * (u.player >= 0 ? 1.0 : 0.65)) * (u.player >= 0 && pk(u.player, 'kargi') ? 1.4 : 1), 0.4);
    }
  }
}

function toggleMount(u) {
  if (u.mounted) {
    const h = hb(u.horse); u.mounted = 0; u.horse = 0;
    if (h) { h.rider = 0; h.speed = 0; u.x = h.x + Math.cos(h.yaw) * 1.2; u.z = h.z - Math.sin(h.yaw) * 1.2; }
  } else {
    let best = null, bd = 3.2;
    for (const h of horses) { if (h.rider || h.dead || h.team !== u.team) continue; const d = Math.hypot(h.x - u.x, h.z - u.z); if (d < bd) { bd = d; best = h; } }
    if (best) { u.mounted = 1; u.horse = best.id; best.rider = u.id; u.x = best.x; u.z = best.z; u.atk = 0; }
    else if (u.player >= 0 && pk(u.player, 'islik') && !isSiegeMode) islikCal(u); // 1.98.0
  }
}

let bowTipShown = 0;
function playerUpdate(u, inp, dt) {
  if (u.sit) return innSitStep(u, inp, dt); // 1.50.0: handa oturuyor
  u.aim = u.rangedMode && inp.ay !== undefined ? inp.ay : inp.aim; u.ap = inp.ap || 0;
  if (u.cvT > 0) u.cvT -= dt; if (u.snT > 0) u.snT -= dt; if (u.isl) islikStep(u, dt); // 1.98.0
  if (u.xbR > 0) u.xbR = Math.max(0, u.xbR - dt); // 1.36.9: ağır arbaletin kurulması
  if (inp.mountReq) { inp.mountReq = false; if (!u.onBal && !u.arena) toggleMount(u); }
  if (inp.actReq) { inp.actReq = false; if (siegeState.active) siegeAct(u); } // 1.36.4: Eylem
  if (u.onBal && balOperate(u, inp, dt)) return; // 1.36.9: balistadaki oyuncu
  if (siegeState.walk && (!u.arena || u.aOut)) { inp.wpnReq = inp.shReq = false; inp.atkReq = 0; u.qAtk = 0; u.rangedMode = 0; u.drawing = 0; } // 1.36: gezintide silah yok (1.36.10: arenada var)
  if (u.arena) { inp.wpnReq = false; u.rangedMode = 0; u.drawing = 0; } // arenada yalnız yakın dövüş
  if (inp.wpnReq) {
    inp.wpnReq = false;
    if (!u.rangedMode && !(PL(u.player).eq || {}).b) { if (u.player === 0 && mode !== 'client') showToast('🏹 Yayın yok: demirciden al ya da yağmada bul'); }
    else if (!u.rangedMode && u.ammo <= 0) { if (u.player === 0 && mode !== 'client') showToast('🏹 Okun kalmadı'); }
    else {
      u.rangedMode = u.rangedMode ? 0 : 1;
      if (u.player === 0 && mode !== 'client') showToast(u.rangedMode ? '🏹 Yay Kuşanıldı' : (u.spear ? '🔱 Mızrak' : '⚔️ Kılıç') + (u.shield ? ' ve kalkan kuşanıldı' : ' kuşanıldı'));
    }
  }
  if (inp.shReq && !u.atk) { inp.shReq = false; if (!u.dead && !u.climb) shToggle(u); } // 1.80.0: kalkan modu; vuruş bitince değişir
  if (inp.atkReq) { u.qAtk = inp.atkReq; u.qT = 0.45; inp.atkReq = 0; } // 1.10.1: saldırı tamponu
  if (u.qAtk) {
    u.qT -= dt;
    if (u.qT <= 0) u.qAtk = 0;
    else if (!u.atk && u.stagger <= 0) {
      let d = u.qAtk; u.qAtk = 0;
      // Blok tutarken saldırı = kalkanla itme
      if (inp.block && u.shield && !u.rangedMode && !u.mounted && d !== 6) d = 6; // 1.80.0: kalkansızken blok bırakılmadan da vurulur
      const man = d !== 5; if (d === 5) d = smartDir(u); // 1.22: dokununca vuruş türü düşmana ve bakışa göre seçilir
      startAtk(u, d); if (u.atk) u.atkM = man ? 1 : 0; // 1.93.0: yalnız yönü seçilen vuruş karşı blok olur
    }
  }
  // 1.17: yay germe — basılı tuttukça gerilir; bırakınca gerildiği kadar güçlü ok çıkar; çok uzun tutunca nişan titrer
  if (u.drawing) {
    if (!u.rangedMode || u.stagger > 0.25) { u.drawing = 0; u.drw = 0; }
    else if (inp.hold) {
      const T = 0.8 / (1 + (wsOf(u.player).ok || 0) * 0.006) * (pk(u.player, 'hizliel') ? 0.67 : 1) * (u.mounted && pk(u.player, 'atok') ? 0.75 : 1);
      if (u.drw < 1) u.drw = Math.min(1, u.drw + dt / T); else u.drwFull += dt;
    } else {
      const p = u.drw, wob = u.drwFull > 1.5 && !(u.mounted && pk(u.player, 'atok')) ? Math.min(1, (u.drwFull - 1.5) / 3) * 0.05 : 0; // 1.36.1: titremeye ek, yorgun kolun bırakış sapması
      fireProjectile(u, (inp.ay ?? u.aim) + (Math.random() - 0.5) * wob, (inp.ap ?? 0.08) + (Math.random() - 0.5) * wob, false, p);
      u.atk = 4; u.atkT = ATK_STRIKE; u.hitDone = 1; u.swung = 1;
      u.drawing = 0; u.drw = 0; u.drwFull = 0;
      if (p < 0.35 && u.player === 0 && mode !== 'client' && !bowTipShown) { bowTipShown = 1; showToast('🏹 Yayı germek için saldırıyı basılı tut, sonra bırak.'); }
    }
  }
  // 1.1: dayanıklılık — dinlenirken hızlı, blokta yavaş dolar
  u.sta = Math.min(staMax(u), (u.sta ?? 100) + (u.atk ? 0 : (inp.block ? 6 : STA_REGEN)) * dt);
  if (PL(u.player).test) u.sta = staMax(u);
  u.block = inp.block && !u.rangedMode && !u.atk && u.stagger <= 0 && u.sta > 0 && (!siegeState.walk || (u.arena && !u.aOut)) ? 1 : 0;
  u.bd = u.block ? inp.bd | 0 : 0;
  if (u.mounted) { const h = hb(u.horse); if (h) rideHorse(u, h, inp.mx, inp.mz, 9.8 * (1 + 0.03 * PL(u.player).tr.bin) * (1 + eqv(u.player, 'h', 'sp')), dt); return; }
  const moraleSpd = moraleSpdOf(moraleOf(u.owner));
  const sp = (u.stagger > 0 ? 1.1 : u.block ? 2.0 : u.atk ? 3.3 : 4.2) * moraleSpd; // 1.19: vururken yavaşlayıp takılmaz
  const k = Math.min(1, 12 * dt);
  u.vx = lerp(u.vx, inp.mx * sp, k); u.vz = lerp(u.vz, inp.mz * sp, k);
  u.x += u.vx * dt; u.z += u.vz * dt; u.yaw = turnTo(u.yaw, u.aim, 10 * dt);
}

