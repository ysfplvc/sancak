// ---------- 1.81.0: BEY ATAMA, GÖREVDEN ALMA, KRALLIKTAN ATMA, BAĞIMSIZ LORDLAR, BAĞIŞ ----------
// Atama bedavadır. Bey adayı: krallığına katılmış lordlar ve yanındaki yoldaşlar.
// Yoldaş bey görevden alınır (yanına döner; soyluysa ilişki −10). Yerleşik lordun elinden toprak alınmaz: toprak için krallıktan atmak gerekir.
const NOBLE_DROP = 10, EXPEL_REL = 50, EXPEL_REST = 5, LEAVE_REL = -40, INDEP_MIN = 15, KING_LORDS = 13;
const cmpRel = (slot, i) => { const r = (PL(slot).cr || {})[i]; return r === undefined ? 60 : r; }; // yoldaşın sana bağlılığı (atanınca lord ilişkisi olur)
// aday listesi: [{ L }] katılmış lordlar, [{ c, d }] yoldaşlar
const beyCands = (slot, s) => ({ lords: realmLords().filter(L => !L.pr && beyOf(s) !== L), cmps: cmpAll(slot).filter(c => !c.s && !isTk(c.i) && (!c.u || cmpReach(slot, c.i))).map(c => npcDef(c.i)).filter(Boolean) });
function appointErr(slot, s) {
  if (!isSeat(s) || s.owner !== 0 || s.fief) return 'Burası senin yerin değil.';
  if (!worldState.realm) return 'Bey atamak için önce krallığını kurmalısın.';
  if (PL(slot).sworn) return 'Bir krala yeminlisin.';
  if (beyOf(s)) return 'Bu yerin zaten bir beyi var.';
  return s.bs ? 'Kuşatma sürerken bey atanmaz.' : '';
}
function appointBey(slot, s, L) { // krallığına katılmış lorda yer ver
  const e = appointErr(slot, s); if (e) return e; if (!L || L.k !== 0 || L.pr) return 'Bu lord atanamaz.';
  const had = estOf(L).length > 0; if (!landsOf(L).length) L.home = s.id; s.bey = L.id;
  const t = grantRel(slot, s, L, had); wnews(`👑 ${L.n}, ${s.name} yerinin beyi oldu.${t}`, 1); lastRenderedSettleKey = ''; return '';
}
function appointCmp(slot, s, i) { // yoldaşı bey yap
  const e = appointErr(slot, s), d = npcDef(i); if (e) return e; const U = cmpUnit(i); if (!d || isTk(i) || !cmpAll(slot).some(c => c.i === i && !c.s) || (U && U.dead)) return 'Bu yoldaş yanında değil.';
  let id = 110; while (worldState.lords.some(l => l.id === id)) id++; // 101-105 kral kimlikleri
  if (U) worldState.lords = worldState.lords.filter(o => o !== U); // 1.83.0: kendi birliğiyle gider
  const L = spawnLord({ id, k: 0, n: d.n }, LORD_GUARD), ps = PL(slot);
  Object.assign(L, { home: s.id, x: s.x + 6, z: s.z + 6, dead: 0, respawn: 0, npc: i, own: slot, g: U ? U.g || 0 : 0, xp: 0, bx: 0 }, U ? { roster: U.roster } : {});
  [L.x, L.z] = dryPt(L.x, L.z); worldState.lords.push(L); s.bey = id;
  ps.cmp = cmpAll(slot).filter(c => c.i !== i); ps.cmpL = [...(ps.cmpL || []).filter(x => x !== i), i];
  ps.lr = ps.lr || {}; ps.lr[id] = cmpRel(slot, i); if (mode !== 'solo') { const q = PL(1 - slot); q.lr = q.lr || {}; q.lr[id] = 40; }
  wnews(`👑 Yoldaşın ${d.n}, ${s.name} yerinin beyi oldu. Kendi ordusunu yerin geliriyle kuracak.`, 1); lastRenderedSettleKey = ''; return '';
}
// Lordu bulunduğu işten çıkar: ordu, kuşatma, kovalama
function lordDetach(L) {
  for (const s of SETTLEMENTS) if (s.bs === L.id) s.bs = 0;
  if (L.army) { const a = PL(L.army - 1).army; if (a) { a.l = a.l.filter(x => x !== L.id); if (!a.l.length) PL(L.army - 1).army = null; } L.army = 0; }
  for (const p of worldState.parties) if (p.fol && p.fol.k === 'L' && p.fol.id === L.id) p.fol = null;
  Object.assign(L, { st: 'idle', tgt: -1, tgtL: 0, inS: 0, ord: 0, calm: 0, cd: 60 });
}
function dismissErr(L) { return !L || L.k !== 0 || L.npc === undefined ? 'Yalnız yoldaş beyler görevden alınır.' : L.pr ? 'Bu bey şu an esir.' : landsOf(L).some(s => s.bs) ? 'Yeri kuşatma altında; şimdi olmaz.' : ''; }
function dismissBey(L) { // yoldaş bey görevden alınır: ordusu yere kalır, kendisi yanına döner
  const e = dismissErr(L); if (e) return e;
  const sl = [0, 1].find(q => (PL(q).cmpL || []).includes(L.npc)) ?? 0, ps = PL(sl), d = npcDef(L.npc), lands = landsOf(L), S = lands[0] || nearestSeat(0, L.x, L.z);
  if (S && !L.dead) { S.gar = S.gar || {}; for (let i = 0; i < LORD_GUARD; i++) drop1(L.roster); for (const k in L.roster) if (L.roster[k] > 0) S.gar[k] = (S.gar[k] || 0) + L.roster[k]; } // kendi muhafızları onunla gider
  lordDetach(L); dropEst(L);
  ps.gold += Math.max(0, Math.floor(L.g || 0));
  const noble = d.pr === 'soylu', r = clamp(lrel(sl, L.id) - (noble ? NOBLE_DROP : 0), -100, 100);
  ps.cr = { ...(ps.cr || {}), [L.npc]: r }; if (ps.lr) delete ps.lr[L.id];
  ps.cmpL = ps.cmpL.filter(x => x !== L.npc); const room = L.npc === STORY_CMP || cmpCnt(sl) < CMP_MAX;
  if (!room) cmpReturnGear(sl, L.npc); // 1.82.0: verilenler geri döner
  if (room) ps.cmp = [...cmpAll(sl), { i: L.npc, d: worldState.day || 0 }];
  worldState.lords = worldState.lords.filter(o => o !== L);
  wnews(`🧭 ${d.n} beylikten alındı${noble ? ` ve buna gücendi (ilişki −${NOBLE_DROP})` : ''}. ${room ? 'Yeniden yanında.' : 'Yanında yer olmadığı için handa bekliyor.'}${S ? ` Ordusu ${S.name} garnizonuna kaldı.` : ''}`, 1);
  lastRenderedSettleKey = ''; return '';
}
const dismissQ = L => { const d = npcDef(L.npc); return `${L.n} görevden alınıp yanına dönecek. Ordusu, garnizonu ve bütün yerleri sende kalır.${d.pr === 'soylu' ? ` Soylu olduğu için gücenir: ilişki −${NOBLE_DROP}.` : ''} Emin misin?`; };
const expelQ = L => { const l = landsOf(L).map(s => s.name), v = vilLands(L).map(s => s.name); return `${L.n} krallığından atılacak ve bağımsız kalacak. Ordusunu, garnizonunu ve parasını götürür.${l.length ? ` ${l.join(', ')} sana BOŞ kalır; hemen asker bırakmalısın.` : ''}${v.length ? ` Köyleri de sana döner: ${v.join(', ')}.` : ''} Onunla ilişkin −${EXPEL_REL}, öteki lordlarınla −${EXPEL_REST} düşer. Emin misin?`; };
// Lord bağımsız kalır. how: 'at' atıldı (garnizonunu da götürür), 'git' küsüp gitti, 'yok' krallığı yıkıldı
function goIndep(L, how) {
  const old = L.k, lands = landsOf(L); lordDetach(L); lordEco(L);
  for (const s of lands) {
    if (how === 'at') { for (const k in s.gar || {}) L.roster[k] = (L.roster[k] || 0) + s.gar[k]; s.gar = {}; s.gtx = {}; }
  }
  dropEst(L); // 1.91.0: köyleri de kalır
  if (how === 'at' && L.dead && rosterTotal(L.roster) > 0) { L.dead = 0; L.respawn = 0; const S = lands[0]; if (S) [L.x, L.z] = dryPt(S.x + 8, S.z + 8); }
  Object.assign(L, { kr: undefined, mr: 0, k: -1, ex: old, fr: worldState.day || 0, home: -1, power: calcRosterPower(L.roster, 75) });
}
function expelErr(L) { return !L || L.k !== 0 || L.npc !== undefined ? 'Yoldaş bey krallıktan atılmaz, görevden alınır.' : L.pr ? 'Bu lord şu an esir.' : landsOf(L).some(s => s.bs) ? 'Yeri kuşatma altında; şimdi olmaz.' : ''; }
function expelLord(slot, L) {
  const e = expelErr(L); if (e) return e;
  const lands = landsOf(L).map(s => s.name); goIndep(L, 'at');
  for (const sl of activeSlots()) { addRel(sl, L.id, -EXPEL_REL); for (const o of realmLords()) addRel(sl, o.id, -EXPEL_REST); }
  wnews(`🚪 ${L.n} krallıktan atıldı ve bağımsız kaldı.${lands.length ? ` ${lands.join(', ')} sana kaldı, ama garnizonu lordla birlikte gitti!` : ''}`, 1);
  lastRenderedSettleKey = ''; return '';
}
// ---- Bağımsız lord: köyler arasında dolaşır, birikimiyle geçinir, haydut kovalar; bir süre sonra bir krallığa katılır ----
function stepIndep(L, dt) {
  L.power = calcRosterPower(L.roster, 75); L.calm = Math.max(0, (L.calm || 0) - dt); L.rt -= dt;
  let t = SETTLEMENTS.find(s => s.id === L.tgt);
  if (!t || (L.t = (L.t || 0) - dt) <= 0) {
    const r = wantRec(L) && recTarget(L), near = SETTLEMENTS.filter(s => s.type === 'village' && s.id !== L.tgt).sort((a, b) => Math.hypot(a.x - L.x, a.z - L.z) - Math.hypot(b.x - L.x, b.z - L.z)).slice(0, 5);
    t = r || near[Math.floor(Math.random() * near.length)]; L.tgt = t.id; L.t = 45 + Math.random() * 30; L.st = 'idle'; L.inS = 0;
  }
  const gx = t.x + 7, gz = t.z + 7, d = Math.hypot(gx - L.x, gz - L.z);
  if (d > 1.5) { const [wx, wz] = navTarget(L, gx, gz, dt); navStep(L, wx, wz, 8 * terrainSpeed(L.x, L.z, 0.9) * dt); L.yaw = Math.atan2(wx - L.x, wz - L.z); }
  else if (L.rt <= 0) { L.rt = 1.5; if (!lordHire(L, t) && L.t > 12) L.t = 12; }
}
const joinW = (L, k) => (k === L.ex ? 0 : 1) * (kingdomSeats(k).length ? 1 : 0) * Math.max(0, KING_LORDS - worldState.lords.filter(o => o.k === k).length);
function indepDay() {
  const W = worldState, d = W.day || 0;
  for (const L of W.lords) {
    if (L.pr || L.id === KARA_BEY) continue;
    if (L.k > 0) { // krallığının hiç yeri kalmadı: bağımsız
      if (!kingdomSeats(L.k).length) { if (L.k === RB || tkOn(L.k)) continue; /* 2.2.0: davayı 12t bitirir */ const o = L.k; goIndep(L, 'yok'); if (L.dead) L.respawn = Math.min(L.respawn, 60); wnews(`🕊️ ${KINGDOMS[o].n} dağıldı; ${L.n} artık bağımsız.`); }
      continue;
    }
    if (L.k === 0) { // sana küsen lord: önce uyarır, sonra gider (toprağı sende kalır)
      if (L.npc !== undefined || L.army) continue;
      const r = Math.max(...activeSlots().map(sl => lrel(sl, L.id)));
      if (r > LEAVE_REL + 15) { L.wrn = 0; continue; }
      if (!L.wrn) { L.wrn = 1; wnews(`😠 ${L.n} senden hoşnut değil. İlişkiniz daha da düşerse krallığını bırakabilir.`, 1); }
      else if (r <= LEAVE_REL && Math.random() < 0.08) { goIndep(L, 'git'); wnews(`💔 ${L.n} krallığını bırakıp bağımsız kaldı. Toprağı sende kaldı, ordusu onunla gitti.`, 1); }
      continue;
    }
    if (L.dead) continue;
    if (Math.random() < 0.3) L.g += 20 + Math.round(Math.random() * 35); // haydutlardan ganimet
    if (d - (L.fr || 0) < INDEP_MIN || Math.random() > 0.08) continue;
    const ks = AI_KS.map(k => [k, joinW(L, k)]).filter(q => q[1] > 0), tot = ks.reduce((a, q) => a + q[1], 0); if (!tot) continue;
    let x = Math.random() * tot, k = ks[0][0]; for (const q of ks) { if ((x -= q[1]) <= 0) { k = q[0]; break; } }
    Object.assign(L, { k, ex: undefined, st: 'idle', tgt: -1, t: 0 }); const h = nearestSeat(k, L.x, L.z); L.home = h ? h.id : -1;
    wnews(`🤝 Bağımsız ${L.n}, ${KINGDOMS[k].n} hükümdarına yemin etti.`, realmMet(L) ? 1 : 0);
  }
  // seyrek: topraksız ya da kralına çok küsen lord krallığından ayrılır (1.91.0)
  if (W.lords.filter(l => l.k < 0).length < 3 && Math.random() < 0.02) {
    const c = W.lords.filter(l => l.k > 0 && l.k !== RB && !tkOn(l.k) && l.id !== KARA_BEY && !l.pr && !l.dead && !l.army && l.st === 'idle' && (!estOf(l).length ? lordKr(l) < -10 : lordKr(l) < -45)), L = c[Math.floor(Math.random() * c.length)];
    if (L) { const o = L.k, u = estOf(L).length; goIndep(L, 'git'); wnews(`🕊️ ${u ? 'Kralına küsen' : 'Topraksız kalan'} ${L.n}, ${KINGDOMS[o].n} hizmetinden ayrıldı. Artık bağımsız; krallığına çağırabilirsin.`); }
  }
}
const realmMet = L => activeSlots().some(sl => (PL(sl).lr || {})[L.id] !== undefined);
// ---- Bağış: altın ya da asker gerçekten lordun kesesine ve ordusuna girer ----
// Her lorda günde: 1 kez altın (100🪙, ilişki +2) ve 2 kez asker (sayısına göre ilişki +0…+3)
const DON_GOLD = 100, DON_GOLD_REL = 2, DON_TROOP_MAX = 2;
const donTroopRel = n => n >= 10 ? 3 : n >= 6 ? 2 : n >= 3 ? 1 : 0;
const donDay = (slot, L) => { const q = (PL(slot).dn || {})[L.id]; return q && q.d === (worldState.day || 0) ? q : { d: worldState.day || 0, g: 0, t: 0 }; };
const donGoldLeft = (slot, L) => 1 - (donDay(slot, L).g || 0), donTroopLeft = (slot, L) => DON_TROOP_MAX - (donDay(slot, L).t || 0);
function donMark(slot, L, key, up) { // günlük sayaç ve ilişki (rakamlar kesindir; yoldaş çarpanı işlemez)
  const ps = PL(slot), q = donDay(slot, L), all = { ...(ps.dn || {}) }; for (const id in all) if (all[id].d !== q.d) delete all[id];
  all[L.id] = { ...q, [key]: (q[key] || 0) + 1 }; ps.dn = all;
  ps.lr = ps.lr || {}; ps.lr[L.id] = clamp(lrel(slot, L.id) + up, -100, 100); knAdd(slot, L.id, 1);
}
// Lordun teşekkürü: kişiliğine göre
const THX_GOLD = {
  onurlu: ['Bu altın askerlerimin hakkı; son kuruşuna kadar onlara gidecek. Sağ ol, bu iyiliğini unutmam.', 'Zor günümde el uzattın. Şerefim üzerine, sana borçlu kaldım.', 'Cömertliğin kılıcın kadar keskin. Teşekkür ederim, dostum.'],
  hirsli: ['Bu altınla orduma yeni kılıçlar katacağım. Teşekkür ederim; doğru kişiye yatırım yaptın.', 'Büyük işler altın ister. Sağ ol, bu desteğin karşılığını göreceksin.', 'Sancağım büyüdükçe seni de hatırlayacağım. Teşekkürler.'],
  acgozlu: ['Ooo, ne güzel şıkırdıyor! Çok teşekkür ederim, sen gerçek bir dostsun!', 'Kesem ağırlaştı, yüzüm güldü. Sağ ol; kapım sana hep açık.', 'Altının rengini de seni de pek severim. Teşekkürler, yine beklerim!']
};
const THX_TROOP = {
  onurlu: ['Bu yiğitlere kendi askerim gibi bakacağım. Teşekkür ederim, güvenini boşa çıkarmam.', 'Askerini emanet etmek büyük iştir. Sağ ol, dostum; onları şerefle yöneteceğim.'],
  hirsli: ['İşte buna destek derim! Teşekkürler; bu askerlerle düşmanlarım iki kez düşünecek.', 'Saflarım sıklaştı. Sağ ol, bu yardımını zaferlerimde anacağım.'],
  acgozlu: ['Hem de bedavaya asker! Teşekkür ederim, cömert dostum.', 'Asker toplama masrafından kurtardın beni. Sağ ol, sağ ol!']
};
const THX_FEW = ['Az da olsa her kılıç değerlidir. Sağ ol.', 'Küçük bir yardım, ama düşünmen yeter. Teşekkür ederim.'];
const pickThx = a => a[Math.floor(Math.random() * a.length)], relTxt = up => up ? `ilişki +${up}` : 'ilişki değişmedi';
function donateGold(slot, L, say) {
  const ps = PL(slot);
  if (donGoldLeft(slot, L) <= 0) return say(`${L.n}: "Bugün yeterince verdin; daha fazlasını kabul edemem."`);
  if (ps.gold < DON_GOLD) return say('Hazinede yeterli altın yok.');
  ps.gold -= DON_GOLD; lordEco(L).g += DON_GOLD; donMark(slot, L, 'g', DON_GOLD_REL);
  say(`${L.n}: "${pickThx(THX_GOLD[knLvl(slot, L.id) >= 2 ? perOf(L) : 'onurlu'])}"\n(${DON_GOLD}🪙 kesesine girdi, ${relTxt(DON_GOLD_REL)})`);
}
function moveTroop(a, ax, b, bx, k, n) { // n asker a'dan b'ye; talim deneyiminden payını da götürür
  const have = a[k] || 0; n = Math.min(n, have); if (n <= 0) return 0;
  const m = Math.round((ax[k] || 0) * n / have); a[k] = have - n; b[k] = (b[k] || 0) + n; ax[k] = (ax[k] || 0) - m; if (m) bx[k] = (bx[k] || 0) + m;
  if (!a[k]) delete ax[k]; return n;
}
function donateTroops(slot, L, list, say) { // list: 'inf1=3,rng2=1'
  const p = worldState.parties[slot]; p.txp = p.txp || {};
  if (donTroopLeft(slot, L) <= 0) return say(`${L.n}: "Bugün bana yeterince asker verdin; kendi birliğini de düşün."`);
  let sum = 0;
  for (const x of String(list).split(',')) {
    const [k, v] = x.split('='), n = Math.min(parseInt(v) | 0, partyCount(p) - 1); // yanında en az bir asker kalır
    if (Object.hasOwn(TROOP_TYPES, k) && n > 0) sum += moveTroop(p.roster, p.txp, L.roster, {}, k, n);
  }
  if (!sum) return;
  const up = donTroopRel(sum); L.power = calcRosterPower(L.roster, 75); donMark(slot, L, 't', up);
  say(`${L.n}: "${pickThx(up ? THX_TROOP[knLvl(slot, L.id) >= 2 ? perOf(L) : 'onurlu'] : THX_FEW)}"\n(${sum} asker ordusuna katıldı, ${relTxt(up)})`);
}
// ---- Garnizon ekranının işlemleri (ev sahibinde) ----
const nearSeat = (slot, s) => { const p = worldState.parties[slot]; return !!p && (p.inS === s.id + 1 || Math.hypot(p.x - s.x, p.z - s.z) < 14); };
const canTakeGar = (slot, s) => isSeat(s) && !s.bs && (s.fief ? s.fief === slot + 1 : s.owner === 0 && !beyOf(s));
const canGiveGar = (slot, s) => isSeat(s) && !s.bs && (canTakeGar(slot, s) || canEnter(slot, s));
function garAct(slot, s, action, notify) { // gm:tür:n (n>0 garnizona, n<0 birliğe) · gu:tür · ga:tür (terfi)
  const [m, k, x] = action.split(':'), p = worldState.parties[slot], ps = PL(slot), T = TROOP_TYPES[k]; if (!T) return;
  if (!nearSeat(slot, s)) return notify('Garnizonu yönetmek için yerleşkenin yanında olmalısın.');
  s.gar = s.gar || {}; s.gtx = s.gtx || {}; p.txp = p.txp || {};
  if (m === 'gm') {
    let n = parseInt(x) | 0;
    if (n > 0) {
      if (!canGiveGar(slot, s)) return; n = Math.min(n, partyCount(p) - 1); if (n <= 0) return notify('Yanında en az bir asker kalmalı.');
      moveTroop(p.roster, p.txp, s.gar, s.gtx, k, n);
    } else if (n < 0) {
      if (!canTakeGar(slot, s)) return notify('Bu garnizondan asker alamazsın.');
      n = Math.min(-n, partyCap(slot) - partyCount(p)); if (n <= 0) return notify('Birliğin dolu.'); moveTroop(s.gar, s.gtx, p.roster, p.txp, k, n);
    }
  } else {
    const to = m === 'ga' ? T.alt : T.next, c = priceOf(slot, T.upgGold); if (!to || !canTakeGar(slot, s) || !(s.gar[k] > 0) || (s.gtx[k] || 0) < T.upgXp) return;
    if (ps.gold < c) return notify('🪙 Yetersiz Dinar!');
    ps.gold -= c; s.gtx[k] -= T.upgXp; s.gar[k]--; s.gar[to] = (s.gar[to] || 0) + 1; if (!s.gar[k]) delete s.gtx[k];
  }
  lastRenderedSettleKey = '';
}
