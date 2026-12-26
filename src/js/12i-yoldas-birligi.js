// ---------- 1.83.0: YOLDAŞ BİRLİKLERİ (1.84.0: co-op) ----------
// Klan 2. kademeye ulaşınca 1 yoldaş, sonraki her kademede 1 yoldaş daha kendi birliğini kurar (sınır her oyuncu için ayrı).
// Birlik, haritadaki lord ordularıyla aynı türden kayıttır (savaşa katılma, ağ ve çizim ortak): k = 0, npc = yoldaş,
// 2.2.0: taht iddiacısının birliği de böyle bir kayıttır (12t tkUnit kurar): yalnız yanında gelir ya da asker toplar, parasını asi devletin hazinesi öder.
//   L.cu : sahibi oyuncu + 1 · L.co : emir (with yanımda gel, rec asker topla, hunt haydut avla, wait burada bekle) · L.g : kesesi
const CU_MAX = [0, 0, 1, 2, 3, 4], CU_CAP = [0, 0, 15, 20, 25, 30], CU_REST_D = 3;
const CU_ORD = { with: ['🐎', 'Yanımda gel', 'yanında ilerliyor'], rec: ['🌾', 'Asker topla', 'köylerden asker topluyor'], hunt: ['💀', 'Haydut avla', 'haydut avında'], wait: ['⛺', 'Burada bekle', 'bekliyor'] };
const cuMax = () => CU_MAX[clanTier()], cuCap = L => L && isTk(L.npc) ? tkCap() : Math.max(15, CU_CAP[clanTier()]);
const cuKeys = i => isTk(i) ? ['with', 'rec'] : Object.keys(CU_ORD);
const cuOf = slot => worldState.lords.filter(L => L.cu === slot + 1);
const cuClose = (L, p) => !L.dead && ((p.inS && L.inS === p.inS) || (!p.inS && !L.inS && Math.hypot(L.x - p.x, L.z - p.z) < CMP_NEAR));
const cuCnt = slot => cuOf(slot).filter(L => !isTk(L.npc)).length; // iddiacının birliği sınıra sayılmaz
const cuNear = slot => cuOf(slot).filter(L => cuClose(L, worldState.parties[slot]));
const fieldLords = slot => [...armyLords(slot), ...cuNear(slot)]; // savaşa birlikte girecekler
const cuShield = L => !!L.cu && L.co === 'with' && cuClose(L, worldState.parties[L.cu - 1]); // komutanının yanında: tek başına saldırıya uğramaz
// Haritada iki ordu birbirine düşman mı (yoldaş birliği, oyuncusunun düşmanlarına düşmandır)
const lordFoe = (A, B) => A.cu ? !B.cu && B.k !== 0 && hostileLord(B, A.cu - 1) : B.cu ? A.k !== 0 && hostileLord(A, B.cu - 1) : atWar(A.k, B.k);
// Meslek kendi birliğinde işler
const CU_TRADE = [0, 6, 10, 15];
const cuFx = (d, f) => d.pr === f ? CMP_PROF[f].v[d.lv - 1] : 0;
const cuPow = L => Math.round((calcRosterPower(L.roster, 75) + cmpStats(L.npc).hp / 7) * (1 + cuFx(npcDef(L.npc), 'muhendis') * 0.35));
function cuFxTxt(d) {
  const v = d.P.v[d.lv - 1], pc = x => '%' + Math.round(x * 100);
  return d.pr === 'asker' ? `askerleri ${pc(v)} hızlı yetişir` : d.pr === 'tuccar' ? `ticaretle günde +${CU_TRADE[d.lv]}🪙 kazanır, ${pc(v)} ucuza asker alır` : d.pr === 'hekim' ? `kayıplarının ${pc(v)} kadarını kurtarır`
    : d.pr === 'muhendis' ? `birliği ${pc(v * 0.35)} daha güçlü dövüşür` : `yendiği her çete sana +${d.lv > 1 ? 2 : 1} ün kazandırır`;
}
const cuSay = (L, t, imp = 1) => wnews(`${npcDef(L.npc).P.ic} ${L.n}: ${t}`, imp);
function cuFormErr(slot, i) {
  const c = cmpAll(slot).find(x => x.i === i); if (!c) return 'Bu yoldaş yanında değil.'; if (isTk(i)) return 'Asi devlet kurulunca birliğini kendi kurar.'; // 2.2.0
  if (c.u) return 'Bu yoldaşın zaten birliği var.'; if (c.s) return 'Subaşı olarak çalışıyor.';
  if (clanTier() < 2) return `Yoldaşına birlik vermek için klanın 2. kademeye (${TIER_N[2]}, ün ${TIER_REN[2]}) ulaşmalı.`;
  if (cuCnt(slot) >= cuMax()) return clanTier() < 5 ? `Bu kademede en çok ${cuMax()} yoldaş birlik kurar. Klan kademen yükselince bir yoldaş daha kurabilir.` : `En çok ${cuMax()} yoldaş birlik kurabilir.`;
  return PL(slot).captive > 0 ? 'Esirken birlik kurulamaz.' : '';
}
function cuForm(slot, i) {
  const e = cuFormErr(slot, i); if (e) return e;
  const L = cuMake(slot, i); wnews(`🚩 ${L.n} kendi birliğini kurdu.`, 1); return '';
}
function cuMake(slot, i, ros) {
  let id = 110; while (worldState.lords.some(l => l.id === id)) id++;
  const p = worldState.parties[slot], d = npcDef(i), L = spawnLord({ id, k: 0, n: d.n }, 0), [x, z] = dryPt(p.x + 6, p.z + 5);
  Object.assign(L, { home: -1, x, z, dead: 0, respawn: 0, npc: i, own: slot, cu: slot + 1, co: 'with', g: 0, xp: 0, bx: 0, roster: ros || createEmptyRoster(), st: 'cu', inS: p.inS || 0, tgt: -1 });
  L.power = cuPow(L); worldState.lords.push(L); cmpAll(slot).find(c => c.i === i).u = id;
  lastRenderedSettleKey = ''; return L;
}
function cuBack(L, why) { // birlik kapanır, yoldaş yanına döner
  const sl = L.cu - 1, ps = PL(sl), c = cmpAll(sl).find(x => x.i === L.npc);
  if (c) delete c.u; ps.gold += Math.max(0, Math.floor(L.g || 0)); if (ps.lr) delete ps.lr[L.id];
  for (const p of worldState.parties) if (p.fol && p.fol.k === 'L' && p.fol.id === L.id) p.fol = null;
  worldState.lords = worldState.lords.filter(o => o !== L); lastRenderedSettleKey = '';
  if (why) wnews(why, 1);
}
function cuDown(L) { // yenildi: askerleri dağılır, 3 gün sonra yanına döner (teçhizatı üstünde kalır)
  Object.assign(L, { dead: 1, respawn: CU_REST_D * DAY_SEC, roster: createEmptyRoster(), st: 'cu', inS: 0, power: 0, xp: 0, bx: 0 });
  cuSay(L, `birliği dağıldı. ${CU_REST_D} gün sonra yanına dönecek.`);
}
// ---- Haritadaki davranış (ev sahibinde, stepLords içinden) ----
function cuGo(L, gx, gz, sp, dt, stop = 1.2, far = 1) { // varınca durur
  const d = Math.hypot(gx - L.x, gz - L.z); if (d <= stop) return true;
  const [wx, wz] = navTarget(L, gx, gz, dt), ox = L.x, oz = L.z; navStep(L, wx, wz, Math.min(d, sp * (d > 20 ? far : 1) * terrainSpeed(L.x, L.z, 0.9) * dt));
  if (Math.hypot(L.x - ox, L.z - oz) > 1e-3) L.yaw = Math.atan2(L.x - ox, L.z - oz);
  return false;
}
function cuVillage(L) { // en yakın, gönüllüsü olan, düşman olmayan köy
  const sl = L.cu - 1; let best = null, bd = 480;
  for (const s of SETTLEMENTS) {
    if (s.type !== 'village' || (s.rel || 0) <= -10 || hostileToPlayer(s.owner, sl) || spareVol(s, L) < 1 || worldState.lords.some(o => o !== L && o.cu && o.co === 'rec' && o.tgt === s.id)) continue;
    const d = Math.hypot(s.x - L.x, s.z - L.z); if (d < bd) { bd = d; best = s; }
  }
  return best;
}
const cuPrice = (L, k) => Math.round((VOL_PRICE[k] || 20) * (1 - cuFx(npcDef(L.npc), 'tuccar')));
function cuPrey(L) { // yenebileceği en yakın çete; hikâye ve görev çetelerine dokunmaz
  const p = worldState.parties[L.cu - 1], task = [0, 1].map(s => (PL(s).task || {}).tgt); let best = null, bd = 300;
  for (const b of worldState.bandits) {
    if (b.dead || b.hid || b.hunt || b.tmp || b.tplIdx === 3 || isKara(b) || stMark('b', b) || task.includes(b.id) || b.power > L.power * 0.8 || Math.hypot(b.x - p.x, b.z - p.z) > 450) continue;
    const d = Math.hypot(b.x - L.x, b.z - L.z); if (d < bd) { bd = d; best = b; }
  }
  return best;
}
function cuFight(L, b) {
  const n0 = partyCount(L), bn = partyCount(b), r = autoResolve(L.power, b.power), d = npcDef(L.npc), heal = 1 - cuFx(d, 'hekim');
  if (r.aWins) {
    shrinkRoster(L.roster, r.winLoss * heal); const g = 25 + Math.round(b.power * 0.4);
    L.g += g; L.bx += 6 * bn + 4 * n0; b.dead = 1; b.respawn = 120;
    if (d.pr === 'soylu') PL(L.cu - 1).renown += d.lv > 1 ? 2 : 1;
    cuSay(L, `${b.name} çetesini dağıttı (+${g}🪙${n0 - partyCount(L) ? `, ${n0 - partyCount(L)} asker kaybı` : ''}).`, 0);
  } else {
    shrinkRoster(L.roster, r.loseLoss * heal); shrinkRoster(b.roster, r.winLoss); b.power = calcRosterPower(b.roster, 70);
    if (partyCount(L) < 3) return killLord(L);
    cuSay(L, `${b.name} karşısında geri çekildi; yanına dönüyor.`); L.co = 'with';
  }
  L.power = cuPow(L); L.rest = 12; L.tgt = -1;
}
function stepCu(L, dt) {
  const sl = L.cu - 1, p = worldState.parties[sl], out = t => { L.co = 'with'; cuSay(L, t); };
  if (!cmpAll(sl).some(c => c.i === L.npc)) { worldState.lords = worldState.lords.filter(o => o !== L); return; }
  L.st = 'cu'; L.power = cuPow(L); L.calm = Math.max(0, (L.calm || 0) - dt); L.rt = (L.rt || 0) - dt; L.rest = Math.max(0, (L.rest || 0) - dt);
  if (L.co !== 'with') {
    // Güçlü düşman ordusu yaklaşınca kaçar
    L.inS = 0; L.think = (L.think || 0) - dt;
    if (L.think <= 0) { L.think = 0.6; const e = worldState.lords.find(o => !o.dead && !o.inS && !o.pr && o !== L && lordFoe(L, o) && o.power > L.power * 0.9 && Math.hypot(o.x - L.x, o.z - L.z) < (L.thr ? 55 : 42)); L.thr = e ? e.id : 0; }
    const e = L.thr && worldState.lords.find(o => o.id === L.thr && !o.dead);
    if (e) {
      const a = Math.atan2(L.x - e.x, L.z - e.z); let ba = a, bs = -1e9;
      for (let i = -4; i <= 4; i++) { const s = fleeScore(L, a + i * 0.4, a, e); if (s > bs) { bs = s; ba = a + i * 0.4; } }
      navStep(L, L.x + Math.sin(ba) * 10, L.z + Math.cos(ba) * 10, 11 * terrainSpeed(L.x, L.z, 0.9) * dt); L.yaw = ba; L.nv = null; return;
    }
  }
  if (L.co === 'with') {
    if (p.inS) { const s = SETTLEMENTS.find(x => x.id === p.inS - 1); if (L.inS === p.inS) { L.x = s.x; L.z = s.z; } else { L.inS = 0; if (cuGo(L, s.x, s.z, 13, dt, 6, 1.8)) L.inS = p.inS; } return; }
    if (L.inS) { L.inS = 0; [L.x, L.z] = dryPt(p.x + 5, p.z + 5); }
    // peşinden gelir ama dibine girmez: 8 birim geride durur, sen durunca o da durur
    const l = cuOf(sl).filter(o => !o.dead && o.co === 'with'), i = l.indexOf(L), d = Math.hypot(p.x - L.x, p.z - L.z);
    if (d > 11) L.mv = 1; else if (d < 8) L.mv = 0;
    if (L.mv) { const a = (p.yaw || 0) + Math.PI + (i - (l.length - 1) / 2) * 0.8; if (cuGo(L, p.x + Math.sin(a) * 7.5, p.z + Math.cos(a) * 7.5, 13, dt, 1, 1.8)) L.mv = 0; }
    return;
  }
  if (L.co === 'rec') {
    if (partyCount(L) >= cuCap(L)) return out('birliğim doldu, yanına dönüyorum.');
    if (isTk(L.npc) && L.g < 60 && worldState.ktr && worldState.ktr[RB] >= 60) { worldState.ktr[RB] -= 60; L.g += 60; } // 2.2.0: asi hazinesi
    if (L.g < cuPrice(L, 'inf1') + 10) return out('kesemde asker alacak para kalmadı, yanına dönüyorum.');
    let s = SETTLEMENTS.find(x => x.id === L.tgt);
    if (!s || spareVol(s, L) < 1 || hostileToPlayer(s.owner, sl)) { s = L.rt <= 0 ? cuVillage(L) : null; L.tgt = s ? s.id : -1; if (!s) { if (L.rt <= 0) { L.rt = 4; L.wt = (L.wt || 0) + 1; if (L.wt > 12) { L.wt = 0; out('yakındaki köylerde gönüllü kalmadı, yanına dönüyorum.'); } } return; } }
    if (cuGo(L, s.x + 4, s.z + 4, 9.6, dt, 2) && L.rt <= 0) {
      L.rt = 1.5; L.wt = 0; const q = Math.floor(Math.random() * s.pool.length), k = s.pool[q], c = cuPrice(L, k);
      if (L.g < c) { if (k !== 'inf1' && s.pool.includes('inf1')) return; L.tgt = -1; L.rt = 4; return; }
      s.pool.splice(q, 1); s.stock = s.pool.length; if (s.regenCd <= 0) s.regenCd = s.regenTime; L.g -= c; L.roster[k] = (L.roster[k] || 0) + 1; L.power = cuPow(L);
    }
    return;
  }
  if (L.co === 'hunt') {
    if (partyCount(L) < 4) return out('haydut avı için askerim çok az, yanına dönüyorum.');
    if (L.rest > 0) return;
    let b = worldState.bandits.find(o => o.id === L.tgt && !o.dead && !o.hid);
    if (!b) { if (L.rt > 0) return; L.rt = 3; b = cuPrey(L); L.tgt = b ? b.id : -1; if (!b) { L.wt = (L.wt || 0) + 1; if (L.wt > 15) { L.wt = 0; out('buralarda gücümün yettiği çete kalmadı, yanına dönüyorum.'); } return; } L.wt = 0; }
    if (cuGo(L, b.x, b.z, 9.6, dt, 3.4)) cuFight(L, b);
    return;
  }
  if (L.hx !== undefined) cuGo(L, L.hx, L.hz, 9.6, dt, 1.5); // burada bekle: kaçtıysa yerine döner
}
function cuDay(L) { // gün sonu: ticaret, maaş (kese yetmezse sahibi öder), talim ve terfi
  const d = npcDef(L.npc), ps = PL(L.cu - 1), own = L.npc === STORY_CMP || isTk(L.npc) ? 0 : CMP_WAGE[d.lv]; lordEco(L);
  if (isTk(L.npc) && worldState.ktr) { const t = Math.min(Math.max(0, worldState.ktr[RB] || 0), Math.max(0, Math.ceil(rosterWage(L.roster) + 60 - L.g))); worldState.ktr[RB] -= t; L.g += t; } // 2.2.0
  if (d.pr === 'tuccar') L.g += CU_TRADE[d.lv];
  const need = own + rosterWage(L.roster), miss = Math.ceil(need - L.g);
  if (miss > 0) { const pay = Math.min(Math.max(0, Math.floor(ps.gold)), miss); ps.gold -= pay; L.g += pay; if (pay && !L.wrn) { L.wrn = 1; cuSay(L, 'kesem boşaldı; askerlerimin maaşı artık senin kesenden çıkıyor.'); } } else L.wrn = 0;
  L.g -= own; lordDay(L); L.power = cuPow(L);
}
// ---- Emirler ve alışveriş: cu_form:i · cu_ord:i:emir · cu_tr:i:tür:n · cu_g:i:n · cu_end:i ----
function cuAct(slot, act) {
  const [m, a, x, y] = act.split(':'), i = parseInt(a) | 0, say = t => ev(['k', t]), ps = PL(slot), p = worldState.parties[slot]; if (gameState !== 'world') return;
  if (m === 'call') { if (rbCmd(slot)) { const l = tkCall(slot); say(l.length ? `🚩 Çağrıya uyan asi lordlar: ${tkAdlar(l.map(L => L.n))}.` : '🚩 Çağrılabilecek asi lord yok.'); } return; } // 2.2.0
  if (m === 'form') { const e = cuForm(slot, i); if (e) say(e); return; }
  const L = worldState.lords.find(o => o.cu === slot + 1 && o.npc === i); if (!L || L.dead) return;
  if (m === 'ord') { if (!CU_ORD[x] || !cuKeys(i).includes(x)) return; Object.assign(L, { co: x, tgt: -1, wt: 0, rt: 0, hx: L.x, hz: L.z, thr: 0, nv: null }); if (x !== 'with' && L.inS) { L.inS = 0; const s = SETTLEMENTS.find(q => q.id === p.inS - 1); if (s) { [L.x, L.z] = entryPoint(s); L.hx = L.x; L.hz = L.z; } } return; }
  if (!cmpReach(slot, i)) return say(`${L.n} uzakta. Önce yanına çağır.`);
  p.txp = p.txp || {};
  if (m === 'tr' && Object.hasOwn(TROOP_TYPES, x)) {
    let n = parseInt(y) | 0;
    if (n > 0) { n = Math.min(n, partyCount(p) - 1, cuCap(L) - partyCount(L)); if (n > 0) moveTroop(p.roster, p.txp, L.roster, {}, x, n); }
    else if (n < 0) { n = Math.min(-n, partyCap(slot) - partyCount(p)); if (n > 0) moveTroop(L.roster, {}, p.roster, p.txp, x, n); }
  } else if (m === 'g') {
    let n = parseInt(x) | 0; n = n > 0 ? Math.min(n, Math.floor(ps.gold)) : -Math.min(-n, Math.floor(L.g)); if (!n) return; ps.gold -= n; L.g += n; L.wrn = 0;
  } else if (m === 'end') {
    if (isTk(i)) return;
    const n = partyCount(L), room = partyCap(slot) - partyCount(p); if (n > room) return say(`Birliğinde ${Math.max(0, room)} kişilik yer var, ${L.n} ise ${n} asker getiriyor. Önce yer aç.`);
    for (const k in L.roster) if (L.roster[k] > 0) p.roster[k] = (p.roster[k] || 0) + L.roster[k];
    return cuBack(L, `🧭 ${L.n} birliğini dağıttı ve yanına döndü${n ? ` (+${n} asker)` : ''}.`);
  }
  L.power = cuPow(L);
}
const cuSend = a => { if (mode === 'client') send({ t: 'partyAct', act: 'cu_' + a }); else handlePartyManage(0, 'cu_' + a); };
// ---- Birlik penceresi ----
let cuUI = null, cuSig = '', cuTm = 0;
function cuOpen(i) {
  let m = $('cuModal');
  if (!m) {
    m = document.createElement('div'); m.id = 'cuModal'; m.className = 'screen hidden'; m.style.zIndex = '47';
    m.innerHTML = `<div class="card wide gw"><div class="gw-h"><b id="cuT"></b><small id="cuS"></small><button class="btn sm" data-u="@gear">🎒 Teçhizat</button><button class="btn sm danger" id="cuE">Dağıt</button><button class="btn xbtn" id="cuX">✕</button></div><div class="cu-o" id="cuO"></div><div class="gw-t" id="cuG"></div><div class="gw-l" id="cuL"></div></div>`;
    document.body.appendChild(m); $('cuX').onclick = cuShut;
    m.addEventListener('click', e => {
      const b = e.target.closest('[data-u]'); if (!b || b.disabled || !cuUI) return; const a = b.dataset.u;
      if (a === '@gear') return cgOpen(cuUI.i);
      cuSend(a); cuSig = ''; setTimeout(cuRender, mode === 'client' ? 250 : 0);
    });
    $('cuE').onclick = () => { if (cuUI) onay('Birlik dağılacak; askerleri ve altını sana gelecek, yoldaşın yanına dönecek.', () => { if (!cuUI) return; cuSend('end:' + cuUI.i); setTimeout(cuRender, mode === 'client' ? 250 : 0); }, { t: 'Birliği dağıt', y: 'Dağıt', d: 1 }); };
  }
  cuUI = { i, t: performance.now() }; cuSig = ''; m.classList.remove('hidden'); cuRender(); clearInterval(cuTm); cuTm = setInterval(cuRender, 400);
}
window.cuOpen = cuOpen;
window.cuNew = i => { const e = cuFormErr(mySlot(), i); if (e) return showToast(e); cuSend('form:' + i); cuOpen(i); if (npcOpenI >= 0) npcClose(); };
function cuShut() { cuUI = null; clearInterval(cuTm); const m = $('cuModal'); if (m) m.classList.add('hidden'); if (!$('clanModal').classList.contains('hidden')) renderClan(); }
function cuRender() {
  if (!cuUI) return; const ms = mySlot(), i = cuUI.i, p = worldState.parties[ms], ps = PL(ms), L = worldState.lords.find(o => o.cu === ms + 1 && o.npc === i);
  if (gameState !== 'world' || worldState.pending) return cuShut();
  if (!L) { if (performance.now() - cuUI.t > 2500) cuShut(); return; } // misafirde kayıt birkaç an sonra gelir
  if (L.dead) return cuShut();
  cuUI.t = 0; const near = cmpReach(ms, i), R = p.roster, G = L.roster || {}, n = partyCount(p), gn = rosterTotal(G), cap = partyCap(ms), gc = cuCap(L), g = Math.floor(L.g || 0), w = rosterWage(G) + (i === STORY_CMP || isTk(i) ? 0 : CMP_WAGE[npcDef(i).lv]);
  const sig = JSON.stringify([R, G, near, cap, gc, g, Math.floor(ps.gold), L.co, L.power]); if (sig === cuSig) return; cuSig = sig; const off = c => c ? ' disabled' : '';
  $('cuT').textContent = L.n + ' · Birlik'; $('cuS').textContent = `${CU_ORD[L.co] ? CU_ORD[L.co][2] : ''}${near ? '' : ' · uzakta: asker ve altın vermek için yanına çağır'}`; $('cuE').disabled = !near; $('cuE').style.display = isTk(i) ? 'none' : '';
  $('cuO').innerHTML = cuKeys(i).map(k => `<button class="btn sm${L.co === k ? ' primary' : ''}" data-u="ord:${i}:${k}">${CU_ORD[k][0]} ${CU_ORD[k][1]}</button>`).join('') + (isTk(i) && rbCmd(ms) ? `<button class="btn sm info" data-u="call:${i}">📯 Asi lordları çağır</button>` : '');
  $('cuG').innerHTML = `<span>👥 <b>${gn}/${gc}</b> · ⚡<b>${L.power}</b> · günlük maaş <b>${w.toFixed(1)}🪙</b><br><small class="o">${isTk(i) ? 'Maaşlarını asi devletin hazinesi öder. Asiler yer aldıkça birliği büyür.' : `Kendi birliğinde ${cuFxTxt(npcDef(i))}.`}</small></span>
    <span class="cu-g">💰 Kesesi <b>${g}🪙</b> <button class="btn xs" data-u="g:${i}:-9999"${off(!near || g < 1)}>Geri al</button><button class="btn xs primary" data-u="g:${i}:50"${off(!near || ps.gold < 50)}>+50</button><button class="btn xs primary" data-u="g:${i}:200"${off(!near || ps.gold < 200)}>+200</button></span>`;
  const ks = ALL_TROOP_KEYS.filter(k => R[k] > 0 || G[k] > 0).sort((a, b) => ['inf', 'rng', 'cav'].indexOf(TROOP_TYPES[a].branch) - ['inf', 'rng', 'cav'].indexOf(TROOP_TYPES[b].branch) || TROOP_TYPES[b].tier - TROOP_TYPES[a].tier);
  $('cuL').innerHTML = ks.map(k => {
    const T = TROOP_TYPES[k], a = R[k] || 0, q = G[k] || 0, no = !near || a < 1 || n <= 1 || gn >= gc, ni = !near || q < 1 || n >= cap, A = v => `tr:${i}:${k}:${v}`;
    return `<div class="gw-r"><div class="n"><b>${T.wpn === 'spear' ? '🔱' : BR_IC[T.branch]} ${troopShort(k)}</b><small>${T.tier}. seviye</small></div><div class="c">${a}<small>birliğinde</small></div>
      <button class="btn gw-b" data-u="${A(-1)}"${off(ni)}>◀</button><button class="btn gw-b" data-u="${A(1)}"${off(no)}>▶</button>
      <div class="c">${q}<small>onda</small></div><div class="a"><button class="btn xs" data-u="${A(-99)}"${off(ni)}>Hepsini al</button><button class="btn xs" data-u="${A(99)}"${off(no)}>Hepsini ver</button></div></div>`;
  }).join('') || '<div class="list-row">Ne sende ne onda asker var.</div>';
}
// Haritada birliğe dokununca açılan konuşma
function cuTalkView(ms, L) {
  const d = npcDef(L.npc), mine = L.cu === ms + 1, o = CU_ORD[L.co] || CU_ORD.with, T = isTk(L.npc);
  return {
    title: `${T ? '👑' : d.P.ic} ${L.n}`, role: T ? `${KINGDOMS[RB].n} lideri · ${mine ? o[2] : `${names[L.cu - 1]} yanında`}` : mine ? `Yoldaşın · ${d.P.n} · ${o[2]}` : `${names[L.cu - 1]} yoldaşı · ${d.P.n}`,
    info: [['Asker', `${L.count !== undefined ? L.count : partyCount(L)}/${cuCap(L)}`], ['Güç', '⚡' + L.power], ['Kese', Math.floor(L.g || 0) + '🪙'], ['Emir', o[1]]],
    text: '“' + (!mine ? `Komutanım ${names[L.cu - 1]}. Yolun açık olsun!` : T ? 'Adamlarım da ben de hazırız. Ne yapalım?' : d.i === STORY_CMP ? 'Buradayım dostum. Adamlarım hazır, ne yapalım?' : 'Birliğim emrinde, komutan. Ne buyurursun?') + '”',
    btn: mine ? [...(T ? [['💬 Konuşalım', '@ctk', false, 'btn primary cu-2'], ['📯 Asi lordları çağır', '@ccl', false, 'btn info cu-2']] : []), ...cuKeys(L.npc).filter(k => k !== L.co).map(k => [`${CU_ORD[k][0]} ${CU_ORD[k][1]}`, '@co:' + k, false, 'btn cu-h']), ['👥 Birliği yönet', '@cu', false, 'btn primary cu-2'], ['🎒 Teçhizatını ver', '@cg', false, 'btn info cu-2']] : []
  };
}
const CU_YES = { with: 'Peşindeyim!', rec: 'Köyleri dolaşırım; keseme göre asker toplarım.', hunt: 'Haydutlar korksun bizden!', wait: 'Buradayız, seni bekleriz.' };
function cuTalkDo(a) { // yalnız pencerede: '@co:emir', '@cu', '@cg'
  const L = lordById(talkUI.id); if (!L) return closeTalk();
  if (a.startsWith('@co:')) { const k = a.slice(4); cuSend(`ord:${L.npc}:${k}`); showToast(`${L.n}: “${CU_YES[k]}”`); return closeTalk(); }
  closeTalk(); if (a === '@ctk') return tkOpen(tkK(L.npc)); if (a === '@ccl') return cuSend('call:' + L.npc);
  if (a === '@cu') cuOpen(L.npc); else cgOpen(L.npc);
}
// Klan ekranı: yoldaş satırları
function cmpClanHtml(ms) {
  const l = cmpAll(ms), B = (f, tx, c = '') => `<button class="btn xs${c}" onclick="${f}">${tx}</button>`;
  let h = `<div class="sec-h">🧭 Yoldaşlar (${cmpCnt(ms)}/${CMP_MAX}) · birlikler ${cuCnt(ms)}/${cuMax()}</div>`;
  if (!l.length) return h + '<div class="list-row"><small style="opacity:.85">Yanında yoldaş yok. Hanlarda bulabilirsin.</small></div>';
  for (const c of l) {
    const d = npcDef(c.i); if (!d) continue; const sS = c.s && SETTLEMENTS.find(x => x.id === c.s - 1), L = cmpUnit(c.i), e = cuFormErr(ms, c.i);
    const st = L ? L.dead ? '⚕️ birliği dağıldı, yanına dönüyor' : `🚩 ${partyCount(L) || L.count || 0} asker · ⚡${L.power} · ${CU_ORD[L.co] ? CU_ORD[L.co][2] : ''}` : sS ? `🎖️ ${yerAd(sS)} subaşısı · maaşı günde ${SB_WAGE[d.lv]}🪙` : `${cmpEffTxt(d)} ${c.i === STORY_CMP ? 'Çocukluk arkadaşın: ücret istemez.' : isTk(c.i) ? `${tkEs(ms, tkK(c.i)) ? 'Eşin' : 'Taht iddiacısı'}: ücret istemez.` : `Günlük ücret ${CMP_WAGE[d.lv]}🪙.`}`;
    h += `<div class="list-row"><div class="rh"><b>${d.P.ic} ${d.n} <small style="font-weight:400">· ${d.P.n} ${'★'.repeat(d.lv)}</small></b><span class="cu-b">${B(`npcTalk(${c.i})`, '💬 Konuş')}${B(`cgOpen(${c.i})`, '🎒 Teçhizat')}${L ? L.dead ? '' : B(`cuOpen(${c.i})`, '🚩 Birliği', ' primary') : isTk(c.i) ? '' : B(`cuNew(${c.i})`, '🚩 Birlik kur', e ? '" style="opacity:.55' : ' primary')}</span></div><small style="opacity:.85">${st}${!L && !sS && huyHal(c) ? `<br>${huyHal(c)}` : ''}</small></div>`;
  }
  return h;
}
