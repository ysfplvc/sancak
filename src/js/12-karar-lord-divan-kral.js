// ---------- 0.8.1: SAVAŞ ÖNCESİ KARAR (Saldır / Vazgeç / Kaç / Geride asker bırak / Askerlerini gönder) ----------
function encSlots(pd) { return pd.together ? [0, 1] : [pd.dec]; }
// 1.60.0: KARŞILAŞMA SOHBETİ — düşman lordla müzakere ya da savaşmama bedeli (haydutla konuşma: 12g)
const encRatio = pd => (pd.myPow || 1) / Math.max(1, pd.ePow || 1);
function lordBribe(pd) { const L = worldState.lords.find(l => l.id === pd.id); return Math.round((60 + (pd.ePow || 0) * 0.6) * (L ? perCostMul(L) : 1)); }
function negChance(pd, way) {
  const L = worldState.lords.find(l => l.id === pd.id); if (!L) return 0;
  const r = encRatio(pd), p = 0.15 + 0.45 * (r - 0.8) + lrel(pd.dec, L.id) / 100 + 0.04 * PL(pd.dec).tr.tak + wayScore(pd.dec, L.id, way) + (pd.att ? 0.1 : 0); // 1.95.0: seçilen söz
  return Math.round(clamp(p, 0.05, 0.9) * 100);
}
function fleeChance(slots, target) {
  let n = 0, cav = 0;
  for (const s of slots) {
    const r = worldState.parties[s].roster;
    for (const k of ALL_TROOP_KEYS) { n += r[k] || 0; if (TROOP_TYPES[k].branch === 'cav') cav += r[k] || 0; }
  }
  const eN = Math.max(1, partyCount(target));
  // Taktik, atlı oranı ve küçük birlik kaçmayı kolaylaştırır
  return clamp(0.25 + 0.05 * PL(slots[0]).tr.tak + 0.25 * (n ? cav / n : 0) + 0.2 * clamp((eN - n) / eN, -0.5, 1), 0.1, 0.9);
}
function offerEncounter(kind, target, together, d0, d1) {
  if (kind === 'lord') campJoin(target); // 1.94.0: seferdeki lordlar birlikte savaşır
  if (kind === 'lord') for (const s of together ? [0, 1] : [mode === 'solo' || d0 <= d1 ? 0 : 1]) knAdd(s, target.id, 0); // 1.95.0: tanışma
  const W = worldState;
  const dec = mode === 'solo' ? 0 : (d1 < d0 ? 1 : 0);
  const chasing = kind === 'lord' ? (target.st === 'chase' && !target.tgtL) : target.aiState === 'CHASE';
  const pd = { kind, id: target.id, name: kind === 'lord' ? `${target.n} (${KINGDOMS[target.k].n})` : target.name, att: chasing ? 0 : 1, dec, together: together ? 1 : 0, t: 0 };
  const slots = encSlots(pd);
  pd.myPow = slots.reduce((a, s) => a + calcRosterPower(W.parties[s].roster, moraleOf(s)) + armyPow(s), 0);
  pd.ePow = target.power || calcRosterPower(target.roster, 70);
  pd.eCount = partyCount(target);
  pd.chance = Math.round(fleeChance(slots, target) * 100);
  // Her birlik kendi askerlerinin %30'unu bırakır (en az 1, en az 1 asker kalır)
  pd.leave = slots.reduce((a, s) => { const n = partyCount(W.parties[s]); return a + (n >= 2 ? Math.max(1, Math.ceil(n * (pk(s, 'cekilis') ? 0.12 : 0.3))) : 0); }, 0);
  if (kind === 'field') banditOpen(pd, target); // 1.77.0: haydutla konuşma
  W.pending = pd;
  for (const p of W.parties) { p.tx = p.x; p.tz = p.z; }
}
function pruneTxp(p) { p.txp = p.txp || {}; for (const k of Object.keys(p.txp)) if (!p.roster[k]) delete p.txp[k]; }
// 1.68.0: dost ödül avcıları · 1.97.0: köylüler, kervan muhafızları
function aidBattle(pd, target, lead, kac) {
  const aid = kac && !target.tmp ? null : hunterAid(pd.kind, target, lead);
  if (aid) ev(['k', `${aid.gv ? '🤝' : '🎯'} ${aid.name} ${aid.gv ? 'yanında dövüşüyor' : 'yardıma geldi'}!`]);
  beginCombatEncounter(pd.kind, target, pd.together === 1, { lead, allyLords: aid ? [{ id: 900 + aid.id, n: aid.name, roster: { ...aid.roster } }] : undefined });
}
function resolveEncounter(choice) {
  const W = worldState, pd = W.pending;
  if (!pd) return;
  W.pending = null;
  const target = encTarget(pd.kind, pd.id); // 1.37: lord, çete, kervan ya da sığınak
  if (!target || target.dead || target.cleared) return;
  const slots = encSlots(pd);
  const who = slots.map(s => names[s]).join(' ve ');
  const calm = sec => {
    target.calm = sec;
    if (pd.kind === 'lord') { target.st = 'idle'; target.think = Math.max(target.think || 0, sec); } else if (pd.kind === 'field') target.aiState = 'HOME';
  };
  const pushAway = () => {
    for (const s of slots) {
      const p = W.parties[s], dx = p.x - target.x, dz = p.z - target.z, d = Math.hypot(dx, dz) || 1;
      [p.x, p.z] = dryPt(clamp(p.x + dx / d * 14, -WORLD_HALF, WORLD_HALF), clamp(p.z + dz / d * 14, -WORLD_HALF, WORLD_HALF));
      p.tx = p.x; p.tz = p.z; p.nv = null;
    }
  };
  // 1.44: ortak tek başına saldırıya uğradıysa savaşı o yapar (kurucunun cihazında yürür, kurucu izler)
  const lead = slots.includes(0) ? 0 : 1, canBattle = lead === 0 || (mode === 'host' && isCoopConnected());
  if (choice === 'battle' && canBattle) {
    const cry = ['"Sancak için! Saldırın!"', '"Kılıçlar çekilsin! Hücuma!"', '"Bugün geri dönmek yok! İleri!"'];
    ev(['k', `⚔️ ${names[lead]}: ${cry[Math.floor(Math.random() * cry.length)]}`]); // 1.60.0: saldırı narası
    aidBattle(pd, target, lead); return;
  }
  // 1.60.0: haraç ve müzakere
  const goAway = (sec, txt) => { calm(sec); pushAway(); ev(['encres', txt, slots]); };
  if (pd.kind === 'field' && String(choice).startsWith('bt_')) return banditTalk(pd, target, choice, slots, goAway); // 1.77.0
  if (String(choice).startsWith('neg:') && pd.kind === 'lord' && !pd.neg) { // 1.95.0: üç yoldan biriyle
    const L = target, way = choice.slice(4); if (!wayOk(way)) return (W.pending = pd);
    const ok = Math.random() * 100 < negChance(pd, way), r = waySay(pd.dec, L.id, way, ok);
    if (ok) {
      goAway(40, `🤝 ${L.n}: "${r}"\nMüzakere başarılı, ordular ayrıldı.`);
      return;
    }
    pd.neg = 1; pd.say = `🗣️ ${L.n}: "${r} Ya savaş ya teslim ol!"`;
    W.pending = pd; return;
  }
  if (choice === 'bribe' && pd.kind === 'lord' && !pd.bribe) {
    const L = target, C = lordBribe(pd), ps = PL(pd.dec); if (ps.gold < C) return (W.pending = pd);
    knAdd(pd.dec, L.id, 2);
    if (perOf(L) === 'onurlu') { pd.bribe = 1; pd.say = `🗣️ ${L.n}: "Onurumu altınla mı satın alacaksın? Utan!"`; W.pending = pd; return; }
    ps.gold -= C;
    goAway(40, `💰 ${L.n} keseyi tarttı: "${perOf(L) === 'acgozlu' ? 'Hah! İşte anlaştık.' : 'Peki. Bu altın seni bugün kurtardı.'}"\nSavaşmama bedeli: −${C}🪙. Ordular ayrıldı.`);
    return;
  }
  if (choice === 'auto' || (choice === 'battle' && !canBattle)) { autoBattle(pd, target, slots); return; }
  const dropAtkCv = () => {
    const cv = (W.caravans || []).find(c => c.owner >= 0 && c.atk && c.atk.kind === pd.kind && c.atk.id === pd.id);
    if (cv) robPlayerCaravan(cv, target.n || target.name);
  };
  if (choice === 'retreat') {
    calm(10); dropAtkCv();
    ev(['k', `↩️ ${who}, ${pd.name} ile savaşmaktan vazgeçti.`]);
    return;
  }
  if (choice === 'flee') {
    if (Math.random() < pd.chance / 100) {
      calm(12); pushAway(); dropAtkCv(); for (const s of slots) cmpMood(s, 'cek');
      ev(['encres', `🏃 Kaçış başarılı! ${pd.name} geride kaldı.`, slots]);
      return;
    }
    for (const s of slots) PL(s).morale = Math.max(10, PL(s).morale + pkMor(s, -10));
    ev(['k', `❌ ${who} kaçamadı! ${pd.name} yetişti. Moral −10.`]);
    if (canBattle) aidBattle(pd, target, lead, 1);
    else autoBattle(pd, target, slots);
    return;
  }
  if (choice === 'leave') {
    let lost = 0;
    for (const s of slots) {
      const p = W.parties[s], n = partyCount(p);
      if (n < 2) continue;
      const lose = Math.max(1, Math.ceil(n * (pk(s, 'cekilis') ? 0.12 : 0.3)));
      shrinkRoster(p.roster, lose / n); pruneTxp(p); lost += n - partyCount(p);
    }
    calm(18); pushAway(); dropAtkCv(); for (const s of slots) cmpMood(s, 'cek');
    ev(['encres', `🩸 ${lost} askerin geride kalıp ${pd.name} ordusunu oyaladı; birliğin kurtuldu.`, slots]);
  }
}
// Askerlerini gönder: savaş sahneye girmeden, güç hesabıyla çözülür (komutan sahada olmadığı için güç %10 düşük)
function autoBattle(pd, target, slots) {
  const W = worldState;
  const eR = { ...target.roster };
  W.activeEncounter = { kind: pd.kind, targetId: target.id, name: pd.name, pre: W.parties.map(p => ({ ...p.roster })), orig: eR, spawn: eR, epow: target.power || 100, auto: 1, slots };
  W.allyReinforced = slots.length === 2;
  bxp = { cmd: [0, 0], kills: [0, 0], troop: [{}, {}], tk: [{}, {}] };
  // 1.1: otomatik savaşta da birlik üstünlükleri sayılır (mızrak > atlı > okçu)
  const myR = createEmptyRoster();
  for (const s of slots) for (const k of ALL_TROOP_KEYS) myR[k] += W.parties[s].roster[k] || 0;
  const CU = slots.flatMap(s => cuNear(s)); // 1.83.0: yakındaki yoldaş birlikleri de gider
  const aid = hunterAid(pd.kind, target, slots[0]); // 1.68.0: dost avcılar otomatik savaşta güçlerinin yarısıyla katılır
  const myPow = slots.reduce((a, s) => a + calcRosterPower(W.parties[s].roster, moraleOf(s)), 0) * 0.9 * counterMul(myR, eR) + (aid ? aid.power * 0.5 : 0) + CU.reduce((a, L) => a + L.power * 0.9, 0);
  const res = autoResolve(myPow, (target.power || calcRosterPower(eR, 70)) * counterMul(eR, myR));
  const win = res.aWins;
  const before = {};
  for (const s of slots) {
    const p = W.parties[s];
    before[s] = partyCount(p);
    shrinkRoster(p.roster, win ? res.winLoss : res.loseLoss);
    pruneTxp(p);
  }
  for (const L of CU) { shrinkRoster(L.roster, beyLoss(L, win ? res.winLoss : res.loseLoss)); L.power = cuPow(L); if (!win && partyCount(L) < 3) killLord(L); }
  const surv = { ...eR };
  shrinkRoster(surv, win ? res.loseLoss : res.winLoss);
  W.activeEncounter.autoSurv = surv;
  const mid = {};
  for (const s of slots) mid[s] = partyCount(W.parties[s]);
  finalizeBattleRewards(win);
  const OUTS = { escape: 'kaçtın', lost: 'birliğin dağıldı', captive: 'esir düştün' };
  const lines = slots.map(s => {
    const L = PL(s).last || {}, lost = before[s] - mid[s];
    const gain = win ? `+${L.loot || 0}🪙 +${L.xp || 0} XP` : (OUTS[L.out] || '');
    return `${names[s]}: ${gain}${lost ? `, ${lost} asker kaybı` : ''}${L.item && ITEMS[L.item] ? `, 🎁 ${ITEMS[L.item].n}` : ''}${L.es && L.es[0] ? `, ⛓️ ${L.es[0]} esir` : ''}`;
  });
  ev(['encres', (win ? `🏆 Askerlerin ${pd.name} ordusunu yendi!\n` : `💀 Askerlerin ${pd.name} karşısında bozguna uğradı.\n`) + lines.join('\n'), slots]);
  W.activeEncounter = null;
}

// Sözleşmeli oyuncu, işvereninin düşmanına karşı kazandı
function mercWin(k, slots) {
  for (const s of slots) {
    const m = PL(s).merc;
    if (PL(s).sworn && atWar(PL(s).sworn, k)) warWear(k, PL(s).sworn, 6); // 1.94.0
    if (!m || !atWar(m, k)) continue;
    warWear(k, m, 6);
    PL(s).renown += 2;
  }
}
// ---------- 0.9: LORD — yemin, tımar, lord ilişkileri, sefer çağrısı, görevler ----------
const VASSAL_RENOWN = 40, TASK_TIME = 420, CALL_TIME = 200;
const FIEF_INC = { village: 20, castle: 28, city: 48 }; // 1.58.0: pasif gelir ×2; 1.81.0: köy 10 → 20
const SEAT_INC = { castle: 24, city: 44 }, BIZ_DAYS = 21, WAGE_GRACE = 3;
const liegeOf = slot => PL(slot).sworn || 0;
const lordById = id => worldState.lords.find(l => l.id === id);
const lrel = (slot, id) => ((PL(slot).lr || {})[id]) || 0;
function addRel(slot, id, d) { const ps = PL(slot); if (d > 0) d = Math.round(d * (1 + cmpB(slot, 'soylu'))); // 1.48.0: soylu yoldaş
  ps.lr = ps.lr || {}; ps.lr[id] = clamp(Math.round((ps.lr[id] || 0) + d), -100, 100); }
function addKRel(slot, k, d) { for (const l of worldState.lords) if (l.k === k) addRel(slot, l.id, d); }
// 1.91.0: krallığın bakışını seninle en çok işi olmuş 6 lord belirler (lord sayısı artınca tek bir lordla dostluk eskisi kadar sayılsın)
const kFavor = (slot, k) => { const r = []; for (const l of worldState.lords) if (l.k === k) r.push(lrel(slot, l.id)); if (r.length > 6) { r.sort((a, b) => Math.abs(b) - Math.abs(a)); r.length = 6; } return r.length ? Math.round(r.reduce((a, v) => a + v, 0) / r.length) : 0; };
const fiefsOf = slot => SETTLEMENTS.filter(s => s.fief === slot + 1);
function swearOath(slot, k, at) {
  const ps = PL(slot);
  ps.sworn = k; ps.merc = 0; ps.mercT = 0; ps.vm = 0; ps.bk = 0; gunYaz(slot, '🤝', `${KINGDOMS[k].n} tahtına bağlılık yemini ettin.`);
  worldState.kw[k] = 0;
  addKRel(slot, k, 10);
  // Tımar: yemin edilen şehre en yakın, kimseye verilmemiş köy
  const v = SETTLEMENTS.filter(x => x.type === 'village' && x.owner === k && !x.fief)
    .sort((a, b) => (vilBey(a) ? 1e4 : 0) - (vilBey(b) ? 1e4 : 0) + Math.hypot(a.x - at.x, a.z - at.z) - Math.hypot(b.x - at.x, b.z - at.z))[0]; // 1.91.0: önce kralın elindeki
  if (v) { const B = vilBey(v); if (B) addKr(B, -10); v.fief = slot + 1; v.bey = -1; }
  wnews(`👑 ${names[slot]}, ${KINGDOMS[k].n} hükümdarına yemin etti${v ? `; ${v.name} köyü tımarı oldu` : ''}!`, 1);
}
function renounceOath(slot) {
  const ps = PL(slot), k = ps.sworn; if (!k) return;
  for (const s of fiefsOf(slot)) s.fief = 0;
  ps.sworn = 0; ps.call = null; ps.bk = 0;
  addKRel(slot, k, -30);
  wnews(`💔 ${names[slot]}, ${KINGDOMS[k].n} yeminini bozdu. Tımarları krala döndü; lordlar bunu unutmayacak.`, 1);
}
function fiefTick() {
  const inc = [0, 0];
  for (const s of SETTLEMENTS) {
    if (!s.fief) continue;
    const sl = s.fief - 1;
    if (s.owner !== liegeOf(sl)) { s.fief = 0; wnews(`🏚️ ${names[sl]} tımarını kaybetti: ${s.name}.`, 1); continue; }
    if (s.type === 'village' && s.raid > 0) continue; // yağmalanmış köy vergi vermez
    inc[sl] += fiefInc(s);
  }
  for (const sl of [0, 1]) if (inc[sl] && !(mode === 'solo' && sl === 1)) PL(sl).gold += Math.round(inc[sl] * (pk(sl, 'multezim') ? 1.1 : 1));
}
// Hükümdarın bir lordu kuşatmaya başlayınca yakındaki vasallarını çağırır ve onları bekler
function summonVassals(L, s) {
  for (const sl of [0, 1]) {
    const ps = PL(sl);
    if (ps.sworn !== L.k || isNemesis(L) || ps.captive > 0 || ps.call || (mode === 'solo' && sl === 1)) continue;
    const p = worldState.parties[sl];
    if (Math.hypot(p.x - s.x, p.z - s.z) > 570) continue;
    ps.call = { lid: L.id, sid: s.id, t: CALL_TIME };
    L.t = Math.max(L.t, 110);
    wnews(`📯 ${L.n}, ${names[sl]} adlı vasalı ${s.name} kuşatmasına çağırıyor!`, 1);
  }
}
function answerCall(slot, L) {
  const ps = PL(slot);
  if (!ps.call || ps.call.lid !== L.id) return;
  ps.call = null;
  ps.gold += 120; ps.renown += 6; addRel(slot, L.id, 10);
  ps.ql = (ps.ql || []).concat([`${dateText(worldState.day)} · Çağrı: ${L.n} yanında kuşatma`]).slice(-25);
  worldState.quest.called = 1;
  wnews(`📯 ${names[slot]} çağrıya uydu ve ${L.n} yanında hücuma kalktı (+120🪙, +6 ün).`, 1);
}
// 1.87.0: yerin türü yazılır ("Korint Kalesi'ne malları götür"); bag açıkken yer adı dokunulabilir
const taskText = (t, bag) => {
  if (t.dn) return `iş bitti (${t.gn}). Ödülü almak için yanına git veya haberci gönder`; // 1.96.0
  if (isGv(t)) return gvText(t, bag); // 1.97.0
  if (t.ty === 'bandit') return `eşkıyaları dağıt: ${t.nm}`;
  if (t.ty === 'lord') return `${t.nm} ordusunu sahada yen`;
  const s = SETTLEMENTS.find(x => x.id === t.tgt), y = s ? (bag ? yerBag(s, yerE(s)) : yerE(s)) : t.nm;
  return `${y} ${t.ty === 'msg' ? (t.carry === 'mal' ? 'malları' : 'mektubu') : '20 erzak'} götür`;
};
// 1.5: kale ve şehir görevlerini oranın komutanı verir
function takeTask(slot, s) {
  const k = s.owner;
  if (PL(slot).task || !k) return '';
  if (kFavor(slot, k) < -20) return 'Bu krallık sana görev vermiyor.';
  return offerTask(slot, 's', s.id, `${s.name} komutanı`, k, s);
}
function completeTask(slot, rep) {
  const ps = PL(slot), t = ps.task; if (!t || t.dn && !rep) return;
  if (!rep && tRep(t) && tRepOk(slot, t)) { t.dn = 1; ev(['k', `✅ ${names[slot]}: ${t.gn} için işi bitirdin. Ödülü almak için yanına git veya haberci gönder.`]); return; } // 1.95.0
  if (t.gk === 'L' || t.gk === 'K') knAdd(slot, tGiver(t), rep ? 0 : 3);
  ps.task = null;
  ps.gold += t.gold; ps.renown += 4; gainCmdXp(slot, 40); taskRel(slot, t, 12);
  if (t.gk === 'v') cmpMood(slot, 'zay');
  gunSay(slot, 'g'); // 2.3.0
  if (t.gk === 'v') addSRel(SETTLEMENTS.find(x => x.id === t.giver), 12);
  ps.ql = (ps.ql || []).concat([`${dateText(worldState.day)} · Görev (${t.gn}): ${taskText({ ...t, dn: 0 })}`]).slice(-25);
  wnews(`✅ ${names[slot]}, ${t.gn} için görevi tamamladı: +${t.gold}🪙, +4 ün, ilişki +12.`, 1);
}
function stepVassal(dt) {
  if (worldState.qcd > 0) worldState.qcd -= dt;
  stepTalkCd(dt);
  for (const sl of [0, 1]) {
    const ps = PL(sl);
    if (ps.call) {
      ps.call.t -= dt;
      const L = lordById(ps.call.lid);
      const live = L && !L.dead && L.st === 'siege' && L.tgt === ps.call.sid;
      if ((!live || ps.call.t <= 0) && ps.call.c) ps.call = null; // 1.94.0: kral seferinin hesabı sefer bitince görülür (12l)
      else if (!live || ps.call.t <= 0) {
        addRel(sl, ps.call.lid, -8); ps.renown = Math.max(0, ps.renown - 2);
        wnews(`📯 ${names[sl]} çağrıya uymadı; ${L ? L.n : 'lord'} bunu unutmayacak (ilişki −8).`, 1);
        ps.call = null;
      }
    }
    if (ps.task && ps.task.dn) { if (!tRepOk(sl, ps.task)) completeTask(sl, 1); } // 1.95.0: haber verilecek kişi kalmadıysa iş kapanır
    else if (ps.task) {
      ps.task.t -= dt;
      if (ps.task.t <= 0) {
        taskRel(sl, ps.task, -5);
        wnews(`⌛ ${names[sl]}: ${ps.task.gn} için görevin süresi doldu (ilişki −5).`, 1);
        ps.task = null;
      }
    }
  }
}
// ---------- 1.5 DİVAN: KRALLAR, LORDLARLA KONUŞMA, KÖY / KALE / LORD / KRAL GÖREVLERİ ----------
// Her krallığın bir kralı var; başkentinde oturur (başkent düşerse krallığın başka bir şehrine/kalesine geçer)
// 1.38.7: kral kişilikleri (sabit, kayda gerek yok)
const KING_PERS = {
  savasci: { n: 'Savaşçı', d: 'savaşa meyilli, barışa zor ikna olur' },
  tuccar: { n: 'Tüccar', d: 'savaştan kaçınır, hediyeye ve barışa açık' },
  temkinli: { n: 'Temkinli', d: 'kendinden güçlüye savaş açmaz' }
};
const KINGS = [
  null,
  { n: 'Turak Han', cap: 0, p: 'savasci' },       // 1: Kayra (Kayıbalık)
  { n: 'Sultan Kalav', cap: 1, p: 'tuccar' },     // 2: Safarid (Kızılkale)
  { n: 'Kral Andron', cap: 2, p: 'temkinli' },    // 3: Arion (Arkadya)
  { n: 'Knez Yaropolk', cap: 40, p: 'savasci' },  // 4: Severia (Severgrad) — 1.37
  { n: 'Kral Lothar', cap: 49, p: 'temkinli' },   // 5: Valen (Valenburg) — 1.37
  { n: 'Asi lider', cap: -1, p: 'temkinli' }      // 6: asiler — 2.2.0 (12t yazar)
];
const KING_ID = k => 100 + k; // kralın ilişki kaydındaki (lr) kimliği
const FIEF_RENOWN = 70; // 1.8: klan kademesi 3
function kingSeat(k) {
  if (!KINGS[k]) return null;
  const c = SETTLEMENTS.find(s => s.id === KINGS[k].cap);
  if (c && c.owner === k) return c;
  const seats = kingdomSeats(k);
  return seats.find(s => s.type === 'city') || seats[0] || null;
}
function kingAt(s) { for (const k of AI_KS) if (!tkHz(k) && kingSeat(k) === s) return k; return 0; } // 2.2.0: yeni hükümdar henüz senin yanındaysa taht boştur
const kingOpinion = (slot, k) => clamp(lrel(slot, KING_ID(k)) + kFavor(slot, k), -100, 100);
const talkCd = (slot, key) => ((PL(slot).tc || {})[key]) || 0;
function setTalkCd(slot, key, t) { const ps = PL(slot); ps.tc = ps.tc || {}; ps.tc[key] = t; }
function stepTalkCd(dt) { for (const sl of [0, 1]) { const tc = PL(sl).tc; if (tc) for (const k in tc) { tc[k] -= dt; if (tc[k] <= 0) delete tc[k]; } } }
// Görevi veren: L = lord, K = kral, v = köy muhtarı, s = kale/şehir komutanı
function taskRel(slot, t, d) {
  if (!t.gk || t.gk === 'L') addRel(slot, t.giver, Math.round(d * perGood(lordById(t.giver)))); // 1.55.0: onurlu lord
  else if (t.gk === 'K') { addRel(slot, KING_ID(t.k), d); addKRel(slot, t.k, Math.round(d / 4)); }
  else if (t.k) addKRel(slot, t.k, Math.round(d / 3));
}
function taskOptions(slot, k, at, gk) {
  const dist = o => Math.hypot(o.x - at.x, o.z - at.z), opts = [];
  const bs = worldState.bandits.filter(x => !x.dead && !x.hunt && !x.tmp).sort((a, c) => dist(a) - dist(c));
  const b = gk === 'K' ? bs.slice(0, 4).sort((a, c) => c.tplIdx - a.tplIdx)[0] : bs[0];
  if (b) opts.push({ ty: 'bandit', tgt: b.id, nm: b.name, gold: gk === 'v' ? 110 : gk === 'K' ? 240 : 150 });
  if (gk !== 'v' && k) {
    const f = worldState.lords.filter(l => !l.dead && atWar(k, l.k) && hostileToPlayer(l.k, slot)).sort((a, c) => dist(a) - dist(c))[0];
    if (f) opts.push({ ty: 'lord', tgt: f.id, nm: f.n, gold: gk === 'K' ? 420 : 260 });
  }
  if (gk === 's' || gk === 'L') {
    const v = SETTLEMENTS.filter(x => x.type === 'village' && x.owner === k).sort((a, c) => ((c.raid > 0) - (a.raid > 0)) || dist(a) - dist(c))[0];
    if (v) opts.push({ ty: 'food', tgt: v.id, nm: v.name, gold: 110 });
  }
  // Mektup ya da mal götürme: köy en yakın pazara mal yollar, lord/kral/komutan krallığın başka bir yerine mektup
  const dests = SETTLEMENTS.filter(x => x.type !== 'village' && x !== at && (gk === 'v' ? !hostileToPlayer(x.owner, slot) : x.owner === k)).sort((a, c) => dist(a) - dist(c));
  const d = gk === 'v' ? dests[0] : dests[Math.min(dests.length - 1, 1 + Math.floor(Math.random() * 2))];
  if (d) opts.push({ ty: 'msg', tgt: d.id, nm: d.name, gold: Math.round(60 + dist(d) * 0.35), carry: gk === 'v' ? 'mal' : 'mektup' });
  return opts.concat(gvOptions(slot, k, at, gk)); // 1.97.0
}
// 1.89.0: görev önce anlatılır (ps.tOf), oyuncu kabul ederse ps.task olur. Aynı kişi aynı gün aynı işi anlatır.
const openOffer = (ps, gk, giver) => !ps.task && !!ps.tOf && !!ps.tOf.o && ps.tOf.gk === gk && ps.tOf.giver === giver;
function offerTask(slot, gk, giver, gn, k, at) {
  const ps = PL(slot), d = worldState.day || 0, T = ps.tOf;
  if (ps.task) return 'Elinde zaten bir görev var.';
  if (T && T.gk === gk && T.giver === giver && T.d === d && T.k === k && offerLive(T)) { T.o = 1; T.gn = gn; return ''; }
  const opts = taskOptions(slot, k, at, gk);
  if (!opts.length) return 'Şu an verilecek görev yok.';
  ps.tOf = { ...opts[Math.floor(Math.random() * opts.length)], gk, giver, gn, k, d, o: 1 };
  return '';
}
const offerLive = t => isGv(t) ? gvLive(t) : t.ty === 'bandit' ? worldState.bandits.some(b => b.id === t.tgt && !b.dead) : t.ty === 'lord' ? worldState.lords.some(l => l.id === t.tgt && !l.dead) : true;
function offerText(t) {
  const s = SETTLEMENTS.find(x => x.id === t.tgt), y = s ? yerAd(s) : t.nm;
  const a = isGv(t) ? gvOffer(t) : t.ty === 'bandit' ? `${t.nm} yolları kesiyor, kimse rahat yürüyemiyor. Dağıt onları.` : t.ty === 'lord' ? `${t.nm} topraklarımızı tehdit ediyor. Ordusunu sahada yen.`
    : t.ty === 'food' ? `${y} halkı aç. Oraya 20 erzak götür.` : t.carry === 'mal' ? `Mallarımız satılmayı bekliyor. ${yerE(s)} götür.` : `Bu mektup ${yerE(s)} ulaşmalı; başkasına güvenemem.`;
  return `“${a} Karşılığında ${t.gold} dinar alırsın; ${gunTxt(TASK_TIME)} süren var.”`;
}
function answerTask(slot, yes) {
  const ps = PL(slot), t = ps.tOf; if (!t || !t.o) return '';
  if (!yes) { t.o = 0; return ''; }
  if (ps.task) return 'Elinde zaten bir görev var.';
  ps.tOf = null; if (!offerLive(t)) return 'Bu iş sen gelmeden görüldü.';
  const { d, o, ...r } = t; ps.task = { ...r, t: TASK_TIME };
  if (isGv(r)) { gvStart(slot, ps.task); if (r.ty === 'kes' && gameState === 'world') setFollow(slot, 'ke', slot); } // 1.97.0
  ev(['k', `📜 ${t.gn} görev verdi (${names[slot]}): ${taskText(ps.task)}.`]);
  return '';
}
// Konuşma sonucu, konuşan oyuncunun penceresinde görünür (pl ile istemciye de gider)
function talkSay(slot, kd, id, m) { const ps = PL(slot); ps.tmsg = { key: kd + id, m, n: ((ps.tmsg && ps.tmsg.n) || 0) + 1 }; }
function startLordFight(slot, L) {
  const P = worldState.parties, o = 1 - slot;
  const oFree = mode !== 'solo' && PL(o).captive <= 0 && !P[o].inS;
  const together = oFree && coDist() <= CO_NEAR;
  const d = Math.hypot(P[slot].x - L.x, P[slot].z - L.z);
  offerEncounter('lord', L, together, slot === 0 ? d : 1e9, slot === 1 ? d : 1e9);
}
function handleTalk(slot, kd, id, a) {
  const ps = PL(slot), p = worldState.parties[slot];
  if (!p || ps.captive > 0 || worldState.pending || gameState !== 'world' && !salTalkOk(slot, kd, a) && !(kd === 'Y' && yhGez(slot))) return; // 2.0.0: salonda da konuşulur
  const say = m => talkSay(slot, kd, id, m);
  if (kd === 'B') return hbSend(slot, id, a, m => slot === mySlot() ? showToast(m) : ev(['k', m])); // 1.95.0: haberci
  if (kd === 'Y') return yhTalk(slot, a, say); // 2.3.0: yan hikâye
  if (kd === 'T') return tkTalk(slot, id, a, say); // 2.1.0: taht iddiacısı
  if (a === 'hi') { // 1.95.0: konuşma açıldı: tanışılır
    const T = kd === 'K' ? kingSeat(id) : lordById(id); if (T && (Math.hypot(p.x - T.x, p.z - T.z) < 45 || kd === 'P')) knAdd(slot, kd === 'K' ? KING_ID(id) : id, 0); return;
  }
  if (zyTalk(slot, kd, id, a, say)) return; // 2.0.0: ziyafet
  if (a === 'marry' && (kd === 'L' || kd === 'K')) return doMarry(slot, kd, id, say); // 1.55.0: evlilik
  if (a === 'story') return stTalk(slot, kd, id, say); // 1.68.0: hikâye konuşması
  if (a === 'tok' || a === 'tno') { const had = ps.tOf && ps.tOf.o, e = answerTask(slot, a === 'tok'); return had && say(e || (a === 'tok' ? '“Sana güveniyorum. Yolun açık olsun.”' : '“Sen bilirsin. Kararını değiştirirsen buradayım.”')); } // 1.89.0
  if (a === 'tdrop') { if (!ps.task || ps.task.dn) return; taskRel(slot, ps.task, -5); ps.task = null; return say('“Öyle olsun. Verdiğin sözden döndüğün unutulmaz.” (ilişki −5)'); }
  if (kd === 'M') return talkElder(slot, id, a, say); // muhtar ya da garnizon komutanı (12j)
  if (kd === 'H') return talkHunter(slot, id, a, say);
  if (kd === 'K') return talkKing(slot, id, a, say);
  if (kd === 'C') return talkCaravan(slot, id, a, say); // 1.37: kervanbaşı
  if (kd === 'P') return talkPrisoner(slot, id, a, say); // 1.53.0: esir lord
  if (kd === 'E') return talkEvent(slot, id, a, say); // 1.54.0: olay ulağı
  if (kd === 'S') return talkSpy(slot, id, a, say); // 1.55.0: casus
  const L = lordById(id);
  if (!L || L.dead || L.cu) return; // 1.83.0: yoldaş birliğinin emirleri 12i'de
  if (Math.hypot(p.x - L.x, p.z - L.z) > (L.inS ? 30 : 16)) return say(`${L.n} çok uzakta; yanına git.`);
  const hostile = hostileLord(L, slot), own = L.k === 0, liege = !isNemesis(L) && L.k > 0 && (ps.sworn === L.k || ps.merc === L.k || rbAl(L.k));
  const myPow = calcRosterPower(p.roster, moraleOf(slot));
  if (String(a).startsWith('ik:')) return ikLord(slot, L, a, say); // 1.95.0: ikna
  if (a === 'trep') return tReport(slot, L.id, say);
  if (a === 'dg' && !hostile) return donateGold(slot, L, say); // 1.81.0: bağış
  if (String(a).startsWith('ds:') && !hostile) return donateTroops(slot, L, a.slice(3), say);
  if (a === 'dism' && own) { const e = dismissBey(L); if (e) say(e); return; }
  if ((a === 'tz1' || a === 'tz0') && own) return tazSet(slot, L, a === 'tz1', say); // 1.99.0: topraksız lorda maaş
  if (a === 'expel' && own) { const e = expelLord(slot, L); if (e) say(e); return; }
  if (a === 'chat') {
    if (talkCd(slot, 'L' + L.id) > 0) return say(`${L.n}: "Az önce konuştuk; yolum uzun."`);
    setTalkCd(slot, 'L' + L.id, 120);
    if (hostile) return say(isNemesis(L) ? `${L.n}: "Yeşilova'nın külünden çıkan fare! O gece seni de bitirmeliydim."` : `${L.n}: "Düşmanla laf mı olur?"`);
    const kan = bloody(slot) && !own, d = kan ? 1 : own || liege ? 4 : 3; // 1.95.0: kanlı gelene soğuk davranır
    addRel(slot, L.id, d); knAdd(slot, L.id, 2);
    const t = SETTLEMENTS.find(s => s.id === L.tgt);
    const cp = campOf(L), doing = L.zy && L.st === 'zy' ? (L.inS ? 'Bugün savaş konuşmayalım; sofra güzel.' : 'Ziyafete gidiyorum.') : cp ? (cp.c === L.id ? `Kral seferine komuta ediyorum; hedefimiz ${setlOf(cp.sid).name}.` : 'Kral seferindeyim, komutanın ardından yürüyoruz.') : L.st === 'siege' && t ? `${t.name} kuşatmasındayım.` : L.st === 'march' && t ? `${t.name} üstüne yürüyorum.` : L.st === 'raid' && t ? `${t.name} köyüne akın edeceğim.` : L.st === 'chase' ? 'Bir düşmanın peşindeyim.' : L.st === 'rec' ? 'Köylerden orduma gönüllü topluyorum.' : L.k < 0 ? 'Kimsenin adamı değilim; kesem dolana kadar dolaşıyorum.' : L.army ? 'Ordunda, emrindeyim.' : 'Topraklarımı dolaşıyorum.';
    // 1.33: kendi lordun kendi krallığının (senin) savaşlarını bilir
    const wars = ksLive().filter(o => atWar(L.k, o)).map(o => KINGDOMS[o].n);
    let news = '';
    if (own) {
      const bs = SETTLEMENTS.filter(x => x.owner === 0 && x.bs).map(x => x.name);
      if (bs.length) news += ` ${bs.join(', ')} kuşatma altında!`;
      news += wars.length ? ' Emrin olursa bir kaleyi kuşatırım.' : '';
    }
    return say(`${L.n}: "${kan ? 'Üstün başın kan içinde; kısa keseyim. ' : ''}${doing} ${L.k < 0 ? '' : wars.length ? (own ? 'Hükümdarım, ' : 'Krallığımız ') + wars.join(' ve ') + ' ile savaştayız.' : 'Şimdilik barış var.'}${news}" (ilişki +${d})`);
  }
  if (a === 'task') {
    if (hostile || own || L.k < 0) return;
    if (lrel(slot, L.id) < -20) return say(`${L.n}: "Sana iş vermem."`);
    const err = offerTask(slot, 'L', L.id, L.n, L.k, L); if (err) say(err); return;
  }
  if (a === 'troops') {
    if (hostile || !(own || liege)) return;
    if (talkCd(slot, 'T' + L.id) > 0) return say(`${L.n}: "Az önce asker verdim; biraz bekle."`);
    if (!own && lrel(slot, L.id) < 20) return say(`${L.n}: "Seni daha iyi tanımam gerek." (ilişki 20 gerekir)`);
    const room = partyCap(slot) - partyCount(p), spare = partyCount(L) - 8, n = Math.min(4, room, spare);
    if (n <= 0) return say(room <= 0 ? 'Birliğinde yer yok.' : `${L.n}: "Ordum zaten az."`);
    const keys = Object.keys(L.roster).filter(k => L.roster[k] > 0).sort((x, y) => (+x.slice(3) || 0) - (+y.slice(3) || 0));
    let got = 0;
    for (const k of keys) while (got < n && L.roster[k] > 0) { L.roster[k]--; p.roster[k] = (p.roster[k] || 0) + 1; got++; }
    L.power = calcRosterPower(L.roster, 75);
    if (!own) addRel(slot, L.id, -8);
    setTalkCd(slot, 'T' + L.id, 300);
    return say(`${L.n} sana ${got} asker verdi.${own ? '' : ' (ilişki −8)'}`);
  }
  if ((own || L.k === RB && rbCmd(slot)) && typeof a === 'string' && a.startsWith('sg:')) { // 1.33: hükümdarın emriyle kuşatma
    const s = SETTLEMENTS.find(x => x.id === (parseInt(a.slice(3)) | 0));
    if (!s || s.type === 'village' || !lordCanAttack(L.k, s) || L.army) return;
    if (s.bs && s.bs !== L.id) return say(`${L.n}: "${s.name} zaten kuşatmada."`);
    if (L.st === 'siege') { const o = SETTLEMENTS.find(x => x.id === L.tgt); if (o && o.bs === L.id) o.bs = 0; }
    L.st = 'march'; L.tgt = s.id; L.cd = 0; L.ord = 1; L.inS = 0;
    wnews(`🏰 ${L.n}, ${own ? 'hükümdarının' : 'senin'} emrinle ${s.name} kuşatmasına yürüyor.`, 1);
    return say(`${L.n}: "Baş üstüne! ${s.name} üstüne yürüyorum."`);
  }
  if (a === 'march') {
    if (hostile) return; if (!(own || liege || lrel(slot, L.id) >= 30)) return say('“Seni yanıma alacak kadar tanımıyorum.” (ilişki 30 gerekir)');
    setFollow(slot, 'L', L.id);
    wnews(`🐎 ${names[slot]}, ${L.n} ile birlikte sefere çıktı.`, 1);
    return say(`${L.n}: "Yanımda yürü. Bir kaleyi kuşatırsam surların önünde buluşuruz."`);
  }
  if (a === 'attack') {
    if (L.inS && p.inS !== L.inS) return say(`${L.n} surların ardında; buradan saldıramazsın.`);
    if (own || liege) return say('Kendi sancağının lorduna saldıramazsın.');
    if (!hostile && L.k < 0) { addRel(slot, L.id, -40); wnews(`⚔️ ${names[slot]}, bağımsız ${L.n} ordusuna saldırdı.`, 1); }
    else if (!hostile) {
      warTrust(L.k, (worldState.truce || [])[L.k] > 0);
      worldState.kw[L.k] = 1; if (worldState.truce) worldState.truce[L.k] = 0;
      addKRel(slot, L.k, -20);
      wnews(`⚔️ ${names[slot]}, ${L.n} ordusuna saldırdı: ${KINGDOMS[L.k].n} artık Sancak'a düşman!`, 1);
    }
    return startLordFight(slot, L);
  }
  if (a === 'tribute') {
    if (!hostile || L.inS && p.inS !== L.inS) return;
    if (talkCd(slot, 'H' + L.id) > 0) return say(`${L.n}: "Sana zaten ödedim!"`);
    if (myPow >= L.power * 1.4) {
      const g = Math.min(400, Math.round(40 + L.power * 0.5));
      ps.gold += g; ps.renown += 2; addRel(slot, L.id, -10); setTalkCd(slot, 'H' + L.id, 400);
      L.calm = 45; L.st = 'idle'; L.tgtL = 0; L.think = 4;
      wnews(`💰 ${L.n}, ${names[slot]} karşısında geri adım attı ve ${g}🪙 haraç ödedi.`, 1);
      return say(`${L.n} dişlerini sıktı ve ${g}🪙 ödedi. (+2 ün, ilişki −10)`);
    }
    say(`${L.n} güldü: "Benden haraç mı? Önce kılıcına bak!"`);
    return startLordFight(slot, L);
  }
  if (a === 'threat') {
    if (!hostile || L.inS && p.inS !== L.inS) return; // surların ardındaki lorda “yoldan çekil” denmez
    if (myPow >= L.power * 1.15) {
      L.calm = 40; L.st = 'idle'; L.tgtL = 0; L.think = 4; ps.renown += 1; addRel(slot, L.id, -4);
      return say(`${L.n} ordunu tarttı ve yolundan çekildi. (+1 ün)`);
    }
    say(`${L.n}: "Tehditlerin beni korkutmaz!"`);
    return startLordFight(slot, L);
  }
}
// 1.68.0: ödül avcılarıyla konuşma
function talkHunter(slot, id, a, say) {
  const b = worldState.bandits.find(x => x.id === id && x.hunt), p = worldState.parties[slot]; if (!b || b.dead) return;
  if (Math.hypot(p.x - b.x, p.z - b.z) > 18) return say(`${b.name} uzaklaştı; yanlarına git.`);
  if (a === 'chat') {
    const T = worldState.bandits.filter(o => !o.dead && !o.hunt && !o.hid && !o.tmp).sort((x, y) => Math.hypot(x.x - p.x, x.z - p.z) - Math.hypot(y.x - p.x, y.z - p.z))[0];
    const s = T && SETTLEMENTS.slice().sort((x, y) => Math.hypot(x.x - T.x, x.z - T.z) - Math.hypot(y.x - T.x, y.z - T.z))[0];
    return say(`Avcı Başı: "${T ? `En yakın iz ${T.name}: ${s.name} yakınında, güçleri ${T.power}.` : 'Bugünlerde yollar sakin.'}${PL(slot).relHunters > 0 ? ' Yakınımızda bir çeteye dalarsan kılıcımız senindir.' : ''}"`);
  }
  if (a === 'attack') { b.calm = 0; setFollow(slot, 'b', id); }
}
function talkKing(slot, k, a, say, ikna) { // ikna: söz gönül açığını kapattı (12m)
  const ps = PL(slot), p = worldState.parties[slot], seat = kingSeat(k), K = KINGS[k];
  if (!seat || !K) return;
  if (Math.hypot(p.x - seat.x, p.z - seat.z) > 20 && p.inS !== seat.id + 1) return say(`Kralın huzuruna çıkmak için ${seat.name} yerine gitmelisin.`);
  if (hostileToPlayer(k, slot)) return say(`${K.n} seni kabul etmiyor: krallığı seninle savaşta.`);
  const op = kingOpinion(slot, k);
  if (String(a).startsWith('ik:')) return ikKing(slot, k, a, say);
  if (a === 'trep') return tReport(slot, KING_ID(k), say);
  if (a === 'chat') {
    if (talkCd(slot, 'K' + k) > 0) return say(`${K.n}: "Bugünlük yeter."`);
    const kan = bloody(slot); setTalkCd(slot, 'K' + k, 180); addRel(slot, KING_ID(k), kan ? 1 : 3); knAdd(slot, KING_ID(k), 2);
    const wk = ksLive().filter(o => atWar(k, o)), wars = wk.map(o => KINGDOMS[o].n), tk = AI_KS.filter(o => o !== k && !atWar(k, o)).map(o => [o, tenOf(k, o)]).sort((x, y) => y[1].v - x[1].v)[0], tw = tk && tk[1].v >= 45 && tenWhy(tk[1]); // 1.94.0
    return say(`${K.n}: "${kan ? 'Huzuruma kan içinde mi gelinir? Önce yıkan. ' : ''}${wars.length ? `${wars.join(' ve ')} ile savaştayız; sebebi ${wrOf(k, wk[0]).why}. ${wrOf(k, wk[0]).y[k] >= TIRED ? 'Askerim de halkım da yoruldu.' : 'Kılıç tutan herkese ihtiyacım var.'}` : tw ? `Barıştayız, ama ${tw[0]} yüzünden ${KINGDOMS[tk[0]].n} ile aramız gergin.` : 'Diyar şimdilik sakin.'} ${clanRen() >= VASSAL_RENOWN ? 'Adını duydum.' : 'Adını henüz duymadım.'}" (bakış +${kan ? 1 : 3})`);
  }
  if (a === 'swear') {
    if (ps.sworn) return; if (tkA()) return say(`${K.n}: "Bir taht davasının peşindesin. Önce onu bitir, sonra diz çök."`); // 2.1.0
    if (clanRen() < VASSAL_RENOWN || op < 0 && !ikna) return say(`${K.n}: "Önce adını duyur (ün ${VASSAL_RENOWN}), sonra gel."`);
    swearOath(slot, k, seat); addRel(slot, KING_ID(k), 10);
    return say(`${K.n} kılıcını omzuna dokundurdu: artık ${KINGDOMS[k].n} lordusun!`);
  }
  if (a === 'fief') {
    if (ps.sworn !== k) return;
    if (fiefsOf(slot).some(f => f.type !== 'village')) return say(`${K.n}: "Sana zaten bir kale verdim."`);
    if (clanRen() < FIEF_RENOWN || op < 15 && !ikna) return say(`${K.n}: "Bir kale için daha çok hizmet görmeliyim." (ün ${FIEF_RENOWN}, bakış +15)`);
    const c = SETTLEMENTS.filter(s => s.type === 'castle' && s.owner === k && !s.fief && !s.bs).sort((x, y) => (beyOf(x) ? 1e4 : 0) - (beyOf(y) ? 1e4 : 0) + Math.hypot(x.x - seat.x, x.z - seat.z) - Math.hypot(y.x - seat.x, y.z - seat.z))[0]; // 1.81.0: önce beyi olmayan
    if (!c) return say(`${K.n}: "Verecek boş kalem yok."`);
    { const B = beyOf(c); if (B) { addKr(B, -25); addRel(slot, B.id, -10); } } // 1.91.0: yeri elinden alınan lord küser
    c.fief = slot + 1; c.bey = -1; c.gar = capRoster(c.gar || {}, 5); /* 1.81.0: kral garnizonunu çeker, birkaç nöbetçi kalır */ addRel(slot, KING_ID(k), -15);
    wnews(`🏰 ${K.n}, ${c.name} kalesini ${names[slot]} adlı lorduna tımar verdi!`, 1);
    return say(`${K.n}: "${c.name} artık senin. Onu iyi koru." (bakış −15)`);
  }
  if (a === 'task') {
    if (op < -20 && ps.sworn !== k) return say(`${K.n}: "Sana iş vermem."`);
    const err = offerTask(slot, 'K', k, K.n, k, seat); if (err) say(err); return;
  }
  if (a === 'renounce') {
    if (ps.sworn !== k) return;
    renounceOath(slot); addRel(slot, KING_ID(k), -30);
    return say(`${K.n}: "Git öyleyse. Bunu unutmayacağım."`);
  }
}

// ---------- 1.0: KRAL — krallık kurma, vasal lord atama, barış ve savaş ----------
const FOUND_RENOWN = 70, FOUND_COST = 500, TRIBUTE = 400;
// 1.25: oyuncuların hanedanı: adı ve sancak rengi (ev sahibinin seçtiği)
const dynName = () => (worldState.dyn && worldState.dyn.n) || 'Sancak';
function syncRealmName() { KINGDOMS[0].n = dynName() + (worldState.realm ? ' Krallığı' : ' Hanesi'); }
const realmLords = () => worldState.lords.filter(l => l.k === 0 && !l.cu); // 1.83.0: yoldaş birliği lord sayılmaz
function foundRealm(slot, how, k) {
  worldState.realm = 1; syncRealmName(); gunHepsi('👑', `${KINGDOMS[0].n} ilan edildi.`);
  wnews(how === 'rebel'
    ? `🚩 ${names[slot]}, ${KINGDOMS[k].n} hükümdarına isyan etti! ${KINGDOMS[0].n} ilan edildi.`
    : `👑 ${names[slot]} taç giydi: ${KINGDOMS[0].n} ilan edildi!`, 1);
}
function rebel(slot) {
  const ps = PL(slot), k = ps.sworn;
  if (!k) return;
  for (const s of fiefsOf(slot)) {
    s.fief = 0;
    if (s.type === 'village') continue;
    const gar = { ...(s.gar || {}) };
    setOwner(s, 0); s.gar = gar; // garnizon isyana katılır
  }
  ps.sworn = 0; ps.call = null; ps.bk = 0;
  worldState.kw[k] = 1; { const w = warRec(k); if (w) w.why = 'isyanın'; }
  addKRel(slot, k, -40);
  if (!worldState.realm) foundRealm(slot, 'rebel', k);
  else wnews(`🚩 ${names[slot]}, ${KINGDOMS[k].n} hükümdarına isyan etti; toprakları artık ${KINGDOMS[0].n} sancağı altında!`, 1);
  checkVictory();
}
const kingdomPower = k => worldState.lords.filter(l => l.k === k && !l.dead).reduce((a, l) => a + (l.power || 0), 0)
  + SETTLEMENTS.filter(s => s.owner === k && s.type !== 'village').reduce((a, s) => a + garPow(s), 0);
const realmPower = () => kingdomPower(0) + [0, 1].filter(s => PL(s).captive <= 0).reduce((a, s) => a + calcRosterPower(worldState.parties[s].roster, moraleOf(s)), 0);
function sendDip(a, k, x) { if (mode === 'client') send({ t: 'dip', a, k, x }); else handleDip(0, a, k, x); }
function handleDip(slot, a, k, x) {
  const W = worldState, ps = PL(slot);
  const isLocal = (slot === 0 && mode !== 'client') || (slot === 1 && mode === 'client');
  const notify = m => { if (isLocal) showToast(m); else ev(['k', m]); };
  if (!W.realm || ps.sworn || !(k >= 1 && k <= K_MAX || k === RB && rbS() && !rbAl())) return;
  padKingdomArrays(W);
  const endWar = txt => endWarPl(k, txt); // 1.95.0: haberciyle ortak (12m)
  if (a === 'war') {
    if (W.kw[k]) return;
    if ([0, 1].some(s => PL(s).merc === k || PL(s).sworn === k)) return notify('Paralı askeri ya da vasalı olduğunuz krallığa savaş açamazsınız.');
    const [g, tg] = String(x || 'brk').split(':');
    if (!WAR_GOALS[g] || g === 'def' || g === 'tac') return;
    const t = g === 'land' ? SETTLEMENTS.find(q => q.id === +tg && q.owner === k && q.type !== 'village') : null;
    if (g === 'land' && !t) return notify('Hedef seçilmedi.');
    const broke = W.truce[k] > 0, brokePact = hasPact(k), brokeAlly = hasAlly(k);
    W.kw[k] = 1; W.truce[k] = 0; W.offer[k] = 0; W.wars[k] = 0;
    const w = warRec(k), cw = tenWhy(tenOf(0, k)); w.why = cw && cw[1] === 0 ? cw[0] : 'senin savaş ilanın'; w.g = g; w.tg = t ? t.id : 0;
    addKRel(slot, k, broke || brokePact || brokeAlly ? -30 : -10); warTrust(k, broke);
    if (broke || brokePact || brokeAlly) for (const o of AI_KS) if (o !== k) addKRel(slot, o, -5); // ateşkesi, paktı ya da ittifakı bozmak herkesin gözünde ayıp
    wnews(`⚔️ ${KINGDOMS[0].n}, ${KINGDOMS[k].n} krallığına savaş ilan etti! Hedef: ${WAR_GOALS[g][0]}${t ? ' — ' + t.name : ''}${brokeAlly ? ' (ittifak bozuldu!)' : brokePact ? ' (saldırmazlık paktı bozuldu!)' : broke ? ' (ateşkes bozuldu!)' : ''}`, 1);
  } else if (a === 'ally') {
    if (W.kw[k] || hasAlly(k)) return;
    if ((W.trust[k] ?? 50) < 70 || !hasPact(k)) return notify('İttifak için en az 70 güven ve geçerli saldırmazlık paktı gerekir.');
    W.ally[k] = 1;
    wnews(`🤝 ${KINGDOMS[0].n} ile ${KINGDOMS[k].n} arasında ittifak kuruldu!`, 1);
  } else if (a === 'ally_end') {
    if (!hasAlly(k)) return;
    W.ally[k] = 0;
    addTrust(k, -15);
    wnews(`💔 ${KINGDOMS[0].n}, ${KINGDOMS[k].n} ile ittifakı sonlandırdı (güven −15).`, 1);
  } else if (a === 'pact') {
    if (W.kw[k]) return;
    if (hasPact(k)) return notify('Bu krallıkla zaten saldırmazlık paktın var.');
    const cost = { 30: 200, 60: 350, 90: 500 }[+x];
    if (!cost) return;
    if ((W.trust[k] ?? 50) < 40) return notify('Saldırmazlık paktı için güven en az 40 olmalı.');
    if (ps.gold < cost) return notify(`Pakt için ${cost}🪙 gerekir.`);
    ps.gold -= cost; W.pact[k] = (W.day || 0) + (+x);
    wnews(`📜 ${KINGDOMS[0].n} ile ${KINGDOMS[k].n} arasında ${+x} günlük saldırmazlık paktı imzalandı.`, 1);
  } else if (a === 'gift') {
    if (ps.gold < 200) return notify('Hediye için 200🪙 gerekir.');
    if (W.dipCd[k] > 0) return notify(`Elçin yeni döndü; ${gunTxt(W.dipCd[k])} bekle.`);
    const mult = KINGS[k] && KINGS[k].p === 'tuccar' ? 2 : 1; // tüccar kral hediyeye iki kat sevinir
    ps.gold -= 200; addKRel(slot, k, 6 * mult); addRel(slot, KING_ID(k), 8 * mult); addTrust(k, 3 * mult); W.dipCd[k] = 30;
    notify(`🎁 ${KINGS[k].n} hediyeni kabul etti. İlişki ve güven arttı.`);
  } else if (a === 'offer') { // düşmanın teklifini kabul et
    const o = W.offer[k]; if (!W.kw[k] || !o) return;
    ps.gold += o.g; endWar(o.g ? `${KINGDOMS[k].n} ${o.g}🪙 haraç ödedi` : 'savaştan yorulan taraf onlardı');
  } else if (a === 'peace') {
    if (!W.kw[k]) return;
    if (W.dipCd[k] > 0) return notify(`${KINGDOMS[k].n} elçini yeni geri çevirdi; ${gunTxt(W.dipCd[k])} bekle.`);
    const term = peaceTerms(k).find(q => q.id === x);
    if (!term) return;
    if (!term.ok) { W.dipCd[k] = 45; return wnews(`✉️ ${KINGDOMS[k].n} barışı reddetti. ${term.why || ''}`, 1); }
    if (term.id === 'trib') {
      if (ps.gold < -term.g) return notify(`Haraç için ${-term.g}🪙 gerekir.`);
      ps.gold += term.g; endWar(`${-term.g}🪙 haraç ödendi`);
    } else if (term.id === 'pay') { ps.gold += term.g; addKRel(slot, k, -5); endWar(`${KINGDOMS[k].n} ${term.g}🪙 haraç ödedi`); }
    else if (term.id === 'cede') {
      const t = SETTLEMENTS.find(q => q.id === warRec(k).tg);
      if (!t || t.owner !== k) return;
      setOwner(t, 0); addKRel(slot, k, -10);
      endWar(`${t.name} ${KINGDOMS[0].n} sancağına geçti`);
      checkVictory();
    } else endWar('beyaz barış');
  }
}
// 1.6: yerleşkenin ele geçirilmesi (kuşatma zaferi ya da aç bırakılıp teslim alma)
function captureSettlement(settle, slots, joinLord) {
  // 0.8.2: bir lordun kuşatmasına katıldıysan yer o lordun krallığına geçer
  const JL = joinLord ? worldState.lords.find(l => l.id === joinLord && !l.dead) : null;
  const icer = settle ? worldState.lords.filter(l => l.inS === settle.id + 1 && !l.dead) : []; // 1.89.0: içerideki lordlar en yakın yerlerine çekilir
  // 0.9: vasal kendi başına bir yer alırsa yer hükümdarına geçer ve vasalın tımarı olur
  const vs = settle ? slots.find(x => liegeOf(x) && atWar(liegeOf(x), settle.owner)) : undefined;
  if (settle && JL && settle.owner !== JL.k && lordCanAttack(JL.k, settle)) {
    const prev = setOwner(settle, JL.k); ypHasar(settle);
    JL.st = 'idle'; JL.cd = 180; leaveGar(JL, settle); awardSeat(settle, JL); // 1.81.0
    wnews(`🏰 ${settle.name} düştü: ${KINGDOMS[JL.k].n} aldı (${JL.n}, Sancak'ın yardımıyla). ${KINGDOMS[prev].n} kaybetti.`, 1);
    mercWin(prev, slots);
    for (const s of slots) addRel(s, JL.id, 15);
    gunAl(slots, settle, ` (${JL.n} ile, ${KINGDOMS[JL.k].n} adına)`); // 2.3.0
    // Kuşatmaya katılan vasal, hükümdarı adına alınan yeri tımar olarak alır (yoksa)
    const fv = slots.find(x => liegeOf(x) === JL.k);
    if (fv !== undefined && !fiefsOf(fv).some(f => f.type !== 'village')) { settle.fief = fv + 1; wnews(`👑 ${KINGDOMS[JL.k].n} hükümdarı ${settle.name} yerini ${names[fv]} adlı vasalına tımar verdi.`, 1); }
  } else if (settle && vs !== undefined) {
    const lg = liegeOf(vs);
    const prev = setOwner(settle, lg); ypHasar(settle);
    settle.fief = vs + 1; worldState.cb[settle.id] = [1000 + vs, worldState.day || 0]; PL(vs).vm = r2((PL(vs).vm || 0) + 10); // 1.91.0: köylerini kral ayrıca dağıtır
    settle.stock = settle.maxStock; settle.pool = []; refillSettlementPool(settle);
    wnews(`🏰 ${settle.name} düştü! ${names[vs]}, ${KINGDOMS[lg].n} adına aldı; artık onun tımarı. (${KINGDOMS[prev].n} kaybetti)`, 1);
    mercWin(prev, slots); gunAl(slots, settle, ` (${KINGDOMS[lg].n} adına)`);
    addKRel(vs, lg, 8);
  } else if (settle) {
    const prev = setOwner(settle, 0); ypHasar(settle);
    settle.stock = settle.maxStock; settle.pool = []; refillSettlementPool(settle);
    tkYerHaber(settle, prev, tkRoute(settle, prev)); // 2.2.0: davalı krallığın yeri asilere geçer, her üçüncüsü oyuncunundur
    mercWin(prev, slots); gunAl(slots, settle);
  }
  if (tkA()) tkReady(); // 2.1.0
  for (const o of icer) if (o.k !== settle.owner) { o.inS = 0; const h = nearestSeat(o.k, o.x, o.z); o.st = h ? 'flee' : 'idle'; o.tgt = h ? h.id : -1; }
}
// 1.36.7: savaşa katılan müttefik grupları (ordudaki lordlar, kale garnizonu): tür başına öldürdü / öldü / kalan
function allyReport(enc) {
  const out = [], ak = bxp.ak || {};
  const grp = (n, key, isU, wv) => {
    const tot = {}, left = {};
    for (const u of units) if (u.team === 0 && u.player < 0 && isU(u) && u.troopKey && TROOP_TYPES[u.troopKey]) { tot[u.troopKey] = (tot[u.troopKey] || 0) + 1; if (!u.dead || u.fled) left[u.troopKey] = (left[u.troopKey] || 0) + 1; }
    for (const w of waves) if (wv(w)) for (const k in w.r) if (TROOP_TYPES[k] && w.r[k] > 0) { tot[k] = (tot[k] || 0) + w.r[k]; left[k] = (left[k] || 0) + w.r[k]; }
    const rows = Object.keys(tot).map(k => [k, (ak[key] || {})[k] || 0, tot[k] - (left[k] || 0), left[k] || 0]);
    if (rows.length) out.push({ n, rows });
  };
  if (enc && enc.al) for (const id of enc.al) { const L = lordById(id); grp(L ? '🛡️ ' + L.n : aidAd(id), 'L' + id, u => u.al === id, w => w.team === 0 && w.al === id); }
  if (units.some(u => u.gar && u.team === 0 && !u.walkG)) { const S = enc && enc.defend ? SETTLEMENTS.find(x => x.id === enc.defend - 1) : null; grp('🏰 ' + (S ? S.name + ' garnizonu' : 'Garnizon'), 'G', u => u.gar && !u.walkG, () => false); }
  return out;
}
function finalizeBattleRewards(win, retreat) {
  const enc = worldState.activeEncounter;
  const slots = (enc && enc.slots) || (worldState.allyReinforced ? [0, 1] : [0]);
  const ag = (enc && enc.auto) ? [] : allyReport(enc);
  if (win && !retreat) for (const s of slots) { const ps = PL(s); ps.bw = (ps.bw || 0) + 1; if (enc && enc.kind === 'siege') ps.sw = (ps.sw || 0) + 1; } // 1.57.0: başarım sayaçları
  const esF = win && !retreat ? esrFallen(enc) : null; // 1.93.0: düşman dağılmadan önce sayılır
  if (!win) breakSiegesOf(slots); // 1.45: yenilen ya da çekilen kuşatanın kuşatması dağılır
  if (!(enc && enc.auto)) for (const s of slots) { syncSurvivingRoster(worldState.parties[s], s); woundOut(s); }
  // 1.8: ordudaki lordların sağ kalan askerleri kendi birliklerine döner
  if (enc && enc.al && !enc.auto) for (const id of enc.al) {
    const L = lordById(id); if (!L) continue;
    const r = createEmptyRoster();
    for (const u of units) if (u.al === id && (!u.dead || u.fled) && r[u.troopKey] !== undefined) r[u.troopKey]++;
    for (const w of waves) if (w.al === id) for (const k in w.r) if (r[k] !== undefined) r[k] += w.r[k];
    if (L.cu) { // 1.83.0: yoldaş birliği
      if (cuFx(npcDef(L.npc), 'hekim')) for (const k in L.roster) if (r[k] !== undefined && L.roster[k] > r[k]) for (let q = L.roster[k] - r[k]; q > 0; q--) if (Math.random() < cuFx(npcDef(L.npc), 'hekim')) r[k]++;
      const kk = (bxp.ak || {})['L' + id] || {}; L.bx = (L.bx || 0) + 10 * Object.values(kk).reduce((a, q) => a + q, 0);
      L.roster = r; L.power = cuPow(L); if (!win && partyCount(L) < 3) killLord(L); continue;
    }
    L.roster = r; L.power = calcRosterPower(r, 75);
    if (win) for (const s of slots) { addRel(s, id, 3); knAdd(s, id, 3); }
    if (!L.army && partyCount(L) < 3) killLord(L);
  }
  // 1.4: kapı önü savunması — sağ kalan garnizon kaleye döner
  if (enc && enc.defend) {
    const S = SETTLEMENTS.find(x => x.id === enc.defend - 1);
    if (S) {
      const surv = {};
      for (const u of units) if (u.gar && (!u.dead || u.fled)) surv[u.troopKey] = (surv[u.troopKey] || 0) + 1;
      const g = createEmptyRoster();
      for (const k in enc.garOrig) g[k] = enc.garSpawn[k] ? Math.round(enc.garOrig[k] * (surv[k] || 0) / enc.garSpawn[k]) : enc.garOrig[k];
      S.gar = g;
    }
  }

  stBattle(win && !retreat, enc, slots); // 1.68.0: hikâye
  if (enc && !enc.auto) for (const s of slots) PL(s).bl = (worldState.day || 0) + BLOOD_DAYS; // 1.95.0: savaştan kanlı çıkılır
  let loot = 0, xpGain = 0, moralDelta = 0, renown = 3, lootFood = 0;
  if (enc && enc.kind === 'siege') {
    const settle = SETTLEMENTS.find(s => s.id === enc.targetId);
    if (win) {
      captureSettlement(settle, slots, enc.joinLord);
      loot = settle?.type === 'city' ? 360 : 240;
      xpGain = settle?.type === 'city' ? 220 : 150;
      moralDelta = 15; renown = 12;
    } else if (settle) {
      settle.gar = encSurvivors(enc);
      if (enc.joinLord) for (const s of slots) { addRel(s, enc.joinLord, 5); knAdd(s, enc.joinLord, 3); }
    }
  } else if (enc && enc.kind === 'lord') {
    const L = worldState.lords.find(x => x.id === enc.targetId);
    if (win) {
      if (L) {
        { const kese = Math.min(400, Math.round((L.g || 0) * 0.3)); L.g = Math.max(0, (L.g || 0) - kese); loot = 120 + Math.round(L.power * 0.4) + kese; } // 1.81.0: lordun kesesinden pay
        xpGain = 60 + Math.round(L.power * 0.3);
        wnews(`⚔️ ${L.n} (${KINGDOMS[L.k].n}) ordusu Sancak'a yenildi!`, 1);
        if (hostileToPlayer(L.k, slots[0])) warNote(L.k, 'won', 2);
        tkZafer(L.k); const pow0 = L.power; // 2.2.0
        killLord(L);
        tryCapture(L, slots[0], pow0); // 1.53.0: yenilen lord esir düşebilir
        mercWin(L.k, slots);
        for (const s of slots) {
          addRel(s, L.id, -15);
          for (const o of worldState.lords) if (atWar(o.k, L.k) && !hostileToPlayer(o.k, s)) addRel(s, o.id, 3);
          if (PL(s).task && PL(s).task.ty === 'lord' && PL(s).task.tgt === L.id) completeTask(s);
        }
      }
      moralDelta = 12; renown = 6;
    } else if (L) {
      if (hostileToPlayer(L.k, slots[0])) warNote(L.k, 'lost', 2);
      L.roster = encSurvivors(enc); L.st = 'idle'; L.think = 8;
      if (enc.defend) { L.st = 'siege'; L.tgt = enc.defend - 1; L.t = 4; } // savunma kırıldı: kuşatma sürer
    }
  } else if (enc && enc.kind === 'caravan') { // 1.37: kervan yağması
    const cv = (worldState.caravans || []).find(x => x.id === enc.targetId);
    if (win) {
      if (cv) {
        loot = cv.goods + Math.round(cv.power * 0.15);
        xpGain = 50 + Math.round(cv.power * 0.3);
        wnews(`💰 ${cv.name} yağmalandı! Muhafızlar dağıldı, mallar ganimet oldu.`, 1);
        if (cv.k > 0) warNote(cv.k, 'won');
        cv.dead = 1; cv.respawn = 120;
      }
      moralDelta = 8; renown = 2;
    } else if (cv) { cv.roster = encSurvivors(enc); cv.power = calcRosterPower(cv.roster, 75); }
  } else if (enc && enc.kind === 'hideout') { // 1.37: haydut sığınağı baskını
    const h = (worldState.hideouts || []).find(x => x.id === enc.targetId);
    if (win) {
      if (h) {
        loot = rewardHideoutCleared(slots, h);
        xpGain = 90 + Math.round(h.power * 0.3);
      }
      moralDelta = 10;
    } else if (h) { h.roster = encSurvivors(enc); h.power = calcRosterPower(h.roster, 70); }
  } else if (enc) {
    const b = worldState.bandits.find(x => x.id === enc.targetId);
    if (win) {
      if (b) {
        loot = 75 + Math.round(b.power * 0.45);
        lootFood = 5 + Math.round(b.power * 0.04 + Math.random() * 6); // 1.58.0: çeteden erzak
        xpGain = 45 + Math.round(b.power * 0.35);
        b.dead = 1;
        b.respawn = b.hunt ? 180 : 22;
        for (const s of slots) if (PL(s).task && PL(s).task.ty === 'bandit' && PL(s).task.tgt === b.id) completeTask(s);
        srelAround(slots, 150, 8);
        if (b.tmp) { tmpDrop(b); gvDone(b); } // 1.97.0: görev çetesi dağıldı
      }
      moralDelta = 8;
    } else if (b) { b.roster = encSurvivors(enc); b.aiState = 'HOME'; }
  }
  if (enc) {
    const atkCv = (worldState.caravans || []).find(c => c.owner >= 0 && c.atk && c.atk.kind === enc.kind && c.atk.id === enc.targetId);
    if (atkCv) {
      if (win) { atkCv.atk = null; atkCv.calm = 15; wnews(`🛡️ ${atkCv.name} kurtarıldı!`, 1); }
      else robPlayerCaravan(atkCv, enc.name);
    }
  }
  if (!win) moralDelta = retreat ? -5 : -12;
  if (!win && !retreat) srelAround(slots, 150, -10); // 1.38.5: yakında kaybedilen savaş
  // 1.4: yenilen ya da çekilen birlik kısa süre iki kat hızlı kaçar; düşman hemen yeniden saldırmaz
  if (!win && enc) {
    const L = enc.kind === 'lord' ? worldState.lords.find(x => x.id === enc.targetId) : null;
    const b = enc.kind === 'field' ? worldState.bandits.find(x => x.id === enc.targetId) : null;
    if (L) L.calm = 30;
    if (b) b.calm = 30;
    if (enc.kind === 'caravan') { const cv = encTarget('caravan', enc.targetId); if (cv) cv.calm = 30; }
    for (const s of slots) { const p = worldState.parties[s]; p.boost = 20; p.inS = 0; p.fol = null; }
  }

  // Ganimet katılanlara eşit bölünür; savaş sonucu XP'si her katılana tam verilir
  // Tek kişilik seferde yapay zekâ müttefik ganimet almaz
  const lootSlots = mode === 'solo' ? [0] : slots;
  loot = Math.round(loot * zorOf().gan); // 2.3.0
  const share = Math.floor(loot / lootSlots.length), esG = esrTake(esF, lootSlots.filter(s => slots.includes(s))); // 1.93.0
  for (const s of slots) {
    const ps = PL(s);
    const act = gainCmdXp(s, bxp.cmd[s]);
    let res = 0, out = win ? 'win' : '', item = '', sold = false, food = 0, foodLost = 0;
    if (win) {
      if (lootSlots.includes(s)) {
        ps.gold += share;
        if (lootFood) { const want = Math.floor(lootFood / lootSlots.length); food = addFood(s, want, FOODS[Math.floor(Math.random() * FOODS.length)].k); foodLost = want - food; }
        item = rollLoot(enc ? enc.kind : 'field', enc ? enc.epow : 100);
        if (item) sold = !giveItem(s, item);
      }
      res = gainCmdXp(s, xpGain);
      ps.renown += Math.round(renown * (1 + cmpB(s, 'soylu'))); // 1.48.0: soylu yoldaş
      // 1.8: krallığa bağlıysan zafer nüfuz getirir
      if (ps.sworn) ps.vm = Math.min(60, (ps.vm || 0) + (enc && enc.kind === 'siege' ? 15 : enc && enc.kind === 'lord' ? 8 : 1)); // 1.91.0: kralın gördüğü emek
      if (ps.sworn || worldState.realm) ps.inf = r2((ps.inf || 0) + (enc && enc.kind === 'siege' ? 5 : enc && enc.kind === 'lord' ? 3 : 1));
      // Sağ kalan askerlere zafer deneyimi
      const p = worldState.parties[s];
      for (const k of ALL_TROOP_KEYS) if (p.roster[k]) p.txp[k] = (p.txp[k] || 0) + p.roster[k] * 4;
    } else if (retreat) {
      // 1.3: düzenli geri çekilme — sağ kalanlar birlikte kalır, esir düşülmez
      out = 'retreat'; stepBackParty(worldState.parties[s]);
    } else {
      out = resolveDefeat(s, (enc && enc.pre && enc.pre[s]) || {});
    }
    const esL = !win && !retreat ? esrLost(s) : 0; // 1.93.0: bozgunda esirler kaçar
    ps.morale = clamp(ps.morale + pkMor(s, moralDelta), 10, 100);
    if (out === 'retreat') cmpMood(s, 'cek'); else if (win && lootSlots.includes(s) && share >= 180) cmpMood(s, 'gan'); // 1.98.0
    // 1.28: asker türü başına rapor; düşenlerin bir kısmı yaralı olarak kurtulur, zamanla birliğe döner
    const rp = [], pre = (enc && enc.pre && enc.pre[s]) || {}, post = worldState.parties[s].roster, earned = bxp.troop[s] || {}, tk = (bxp.tk && bxp.tk[s]) || {};
    const keep = out === 'win' || out === 'retreat' || out === 'escape';
    ps.wnd = keep ? (ps.wnd || {}) : {};
    for (const k of ALL_TROOP_KEYS) {
      const a = pre[k] || 0, b = post[k] || 0;
      if (!a && !b) continue;
      const fell = Math.max(0, a - b);
      let wd = 0;
      if (keep) for (let i = 0; i < fell; i++) if (Math.random() < (win ? 0.4 : out === 'retreat' && pk(s, 'cekilis') ? 0.65 : 0.25) + zorOf().yar) wd++;
      if (wd) ps.wnd[k] = (ps.wnd[k] || 0) + wd;
      rp.push([k, Math.round((earned[k] || 0) + (win ? b * 4 : 0)), tk[k] || 0, fell - wd, wd, b]);
    }
    gunSavas(s, enc, out, rp.reduce((a, r) => a + r[3], 0)); // 2.3.0
    const cp = Object.keys(bxp.cs || {}).filter(c => bxp.cs[c] === s).map(c => [+c - 1, (bxp.ck && bxp.ck[c]) || 0, bxp.cf && bxp.cf[c] ? 1 : 0]); // 1.60.0: yoldaşlar [npc, indirdi, yaralandı]
    ps.last = { es: (esG[s] || [0, 0]).concat(esL), cp, food, foodLost, loot: win && lootSlots.includes(s) ? share : 0, xp: act + res, mor: moralDelta, out, kills: bxp.kills[s], item, sold, rp, ag, co: slots.length > 1 ? 1 : 0 };
  }
  if (win && enc && enc.kind === 'siege') checkVictory();
}

// 1.38.5: savaş yerine yakın yerleşkelerin ilişkisi değişir
function srelAround(slots, r, d) {
  const p = worldState.parties[slots[0] ?? 0]; if (!p) return;
  for (const s of SETTLEMENTS) if (Math.hypot(s.x - p.x, s.z - p.z) < r) addSRel(s, d);
}
function checkVictory() {
  if (worldState.won || gameState === 'menu' || tkA()) return; // 2.1.0: taht davası bitmeden sefer kazanılmaz
  if (SETTLEMENTS.every(s => s.type === 'village' || s.owner === 0)) {
    worldState.won = 1; gunHepsi('👑', 'Bütün kaleler ve şehirler senin sancağının altında. Sefer kazanıldı.');
    ev(['story', 'win']);
  }
}

// 1.38.3: bütün kale ve şehirler tek bir yapay zekâ krallığının olursa sefer kaybedilir (köyler sayılmaz)
function checkDefeat() {
  if (worldState.lost || worldState.won || gameState === 'menu' || tkA()) return;
  const first = SETTLEMENTS.find(s => s.type !== 'village');
  if (first && first.owner > 0 && first.owner !== RB && SETTLEMENTS.every(s => s.type === 'village' || s.owner === first.owner)) {
    if (activeSlots().some(sl => bkOf(sl) === first.owner)) { worldState.won = 1; ev(['story', 'win']); return; } // 2.1.0: tahta çıkardığın hükümdarın krallığı bütün haritayı aldı
    worldState.lost = first.owner;
    ev(['story', 'lose']);
  }
}

