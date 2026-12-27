// ---------- 1.55.0: YENİ PLAN AŞAMA 3 — KRALLIK VE HANEDAN ----------
// Lord kişilikleri (onurlu / hırslı / açgözlü), krallık yasaları (vergi, asker toplama), evlilik ve casusluk.
// Kişilik lordun kimliğinden hesaplanır (kayıt gerekmez). Yasalar worldState.law'da; eş PL(slot).spouse'ta; casuslar PL(slot).spies'ta.

// ---- Lord kişilikleri ----
const PERS = {
  onurlu: { ic: '⚖️', n: 'Onurlu', d: 'İyiliği unutmaz: verdiği görevler ve serbest bırakılması ilişkiyi 1.5 kat artırır. Hediyeye pek değer vermez.' },
  hirsli: { ic: '🔥', n: 'Hırslı', d: 'Güce bakar: senin krallığın onunkinden güçlüyse ikna eşiği 10 düşer. Hediyeyi orta karşılar.' },
  acgozlu: { ic: '💰', n: 'Açgözlü', d: 'Altını sever: hediye ilişkiyi çok artırır, ikna bedeli %25 ucuz, eşiği 5 düşük.' }
};
const PER_KEYS = ['onurlu', 'hirsli', 'acgozlu'];
const perOf = L => L && L.id === KARA_BEY ? 'hirsli' : L ? PER_KEYS[(L.id * 7 + 3) % 3] : '';
const perTag = L => { const P = PERS[perOf(L)]; return P ? `${P.ic} ${P.n}` : ''; };
const perNeed = (slot, L) => perOf(L) === 'acgozlu' ? -5 : perOf(L) === 'hirsli' && worldState.realm && realmPower() > kingdomPower(L.k) ? -10 : 0;
const perCostMul = L => perOf(L) === 'acgozlu' ? 0.75 : 1;
const perGood = L => perOf(L) === 'onurlu' ? 1.5 : 1; // iyilik çarpanı
// ---- Krallık yasaları ----
const LAWS = {
  tax: { n: '💰 Vergi', o: [['Düşük vergi', 'krallık geliri %70; lordların ve halkın gönlü olur'], ['Olağan vergi', 'krallık geliri %100'], ['Ağır vergi', 'krallık geliri %135; lordlar ve halk küser']] },
  rec: { n: '🛡️ Asker toplama', o: [['Olağan toplama', 'değişiklik yok'], ['Halk milisi', 'yerleşkelerinde gönüllüler %40 hızlı gelir; lordlar biraz küser'], ['Feodal hizmet', 'lordların köylerdeki bütün gönüllüleri %40 ucuza alır, lordlar memnun; gönüllüler %30 yavaş']] }
};
const LAW_INF = 25, LAW_CD = 20;
const law = () => worldState.law || { tax: 1, rec: 0, cd: 0 };
const taxMul = () => worldState.realm ? [0.7, 1, 1.35][law().tax] : 1;
const regenMul = s => (s.owner === 0 && worldState.realm ? [1, 0.6, 1.3][law().rec] : 1) * (1 - 0.12 * yapiLv(s, 'okul')) * (yoTamam(s) ? 0.6 : 1); // 1.96.0: okul
function setLaw(slot, kind, v) {
  const W = worldState, ps = PL(slot), d = W.day || 0, cur = law();
  if (!W.realm || ps.sworn || !LAWS[kind] || !LAWS[kind].o[v] || cur[kind] === v) return;
  const say = m => ev(['k', m]);
  if (d < cur.cd) return say(`📜 Yasalar ${cur.cd - d} gün daha değiştirilemez.`);
  if ((ps.inf || 0) < LAW_INF) return say(`📜 Yasa değiştirmek için ${LAW_INF}🔷 nüfuz gerekir.`);
  ps.inf = r2((ps.inf || 0) - LAW_INF);
  W.law = { ...cur, [kind]: v, cd: d + LAW_CD };
  wnews(`📜 ${KINGDOMS[0].n} yeni yasa çıkardı: ${LAWS[kind].o[v][0]} (${LAWS[kind].o[v][1]}).`, 1);
}
const lawDo = act => { if (mode === 'client') send({ t: 'partyAct', act }); else handlePartyManage(0, act); };
// Krallığım penceresinde yasa bölümü (1.88.0: klandan taşındı)
function lawHtml(ms) {
  if (!worldState.realm) return '';
  const cur = law(), d = worldState.day || 0, ps = PL(ms), lock = d < cur.cd ? ` · ${cur.cd - d} gün sonra değişebilir` : '';
  let h = `<div class="sec-h">📜 Krallık yasaları</div><div class="list-row"><small style="opacity:.85">Değiştirme bedeli ${LAW_INF}🔷 nüfuz${lock}</small></div>`;
  for (const kind in LAWS) {
    h += `<div class="list-row"><b>${LAWS[kind].n}</b> <small style="opacity:.85">· ${LAWS[kind].o[cur[kind]][1]}</small><div class="yasa">`;
    LAWS[kind].o.forEach(([n], i) => {
      const on = cur[kind] === i, dis = on || !!lock || ps.sworn || (ps.inf || 0) < LAW_INF;
      h += `<button class="btn xs${on ? ' primary' : ''}" data-law="law_${kind}_${i}" ${dis ? 'disabled' : ''} >${on ? '✔ ' : ''}${n}</button>`;
    });
    h += '</div></div>';
  }
  return h;
}

// ---- Evlilik ----
const SPOUSE_NAMES = { 0: ['Gülbahar Hatun', 'Nilüfer Hatun'], 1: ['Ayşe Hatun', 'Elçin Hatun', 'Tomris Hatun', 'Aybike Hatun'], 2: ['Gevher Hatun', 'Zübeyde Hatun', 'Şirin Hatun', 'Mahperi Hatun'], 3: ['Theodora', 'Irene', 'Zoe', 'Anna'], 4: ['Olga', 'Milena', 'Vera', 'Yelena'], 5: ['Adelheid', 'Mathilde', 'Gisela', 'Agnes'] };
const MARRY_REN = 120;
function marryErr(slot, kd, id) {
  const ps = PL(slot);
  if (ps.spouse) return 'Zaten evlisin'; const zk = zyOn(slot) ? 10 : 0; // 2.0.0: ziyafette söz kolay kesilir
  if (clanRen() < MARRY_REN) return `ünün en az ${MARRY_REN} olmalı`;
  if (kd === 'L') { const L = lordById(id); if (!L || L.dead || hostileLord(L, slot) || L.k < 0 || L.npc !== undefined) return 'şu an olmaz'; if (lrel(slot, L.id) < 40 - zk) return `ilişki en az +${40 - zk} olmalı`; }
  else if (kd === 'K') { if (hostileToPlayer(id, slot)) return 'savaştasınız'; if (kingOpinion(slot, id) < 30 - zk) return `kralın bakışı en az +${30 - zk} olmalı`; }
  return '';
}
function marryLab(slot, kd, id) {
  const e = marryErr(slot, kd, id);
  const ally = kd === 'K' && worldState.realm && !PL(slot).sworn;
  return [kd === 'K' ? '💍 Hanedanından biriyle evlen' : '💍 Ailesinden biriyle evlen', 'marry', false, 'btn info', e ? { no: `“Bu iş için erken: ${e}.”` } : { q: `“Kızımızı sana veririz; çeyizi ${kd === 'K' ? 600 : 300} dinar.${ally ? ' Krallıklarımız da müttefik olur.' : ''} Bu söz ömürlüktür, iyi düşün.”`, y: '💍 Evlen' }];
}
function doMarry(slot, kd, id, say) {
  const e = marryErr(slot, kd, id); if (e) return say(`Evlilik olmadı: ${e}.`);
  const ps = PL(slot), W = worldState, p = W.parties[slot], d = W.day || 0;
  knAdd(slot, kd === 'K' ? KING_ID(id) : id, KN_3); // 1.95.0: aileden biri iyi tanınır
  if (kd === 'L') {
    const L = lordById(id); if (Math.hypot(p.x - L.x, p.z - L.z) > 16) return say(`${L.n} çok uzakta.`);
    const S = SPOUSE_NAMES[kul(L.k)], n = S[(L.id + d) % S.length];
    ps.spouse = { n, k: kul(L.k), from: L.n, d }; ps.gold += 300;
    addRel(slot, L.id, 15); addRel(slot, KING_ID(L.k), 5); addKRel(slot, L.k, 2);
    gunYaz(slot, '💍', `${n} ile evlendin (${L.n} ailesinden).`);
    wnews(`💍 ${names[slot]}, ${L.n} ailesinden ${n} ile evlendi! (çeyiz 300🪙)`, 1);
    return say(`${L.n}: "Artık akrabayız! ${n} senin evine, kılıcım senin yanına." (+300🪙, ilişki +15)`);
  }
  const k = id, seat = kingSeat(k); if (!seat || (Math.hypot(p.x - seat.x, p.z - seat.z) > 20 && p.inS !== seat.id + 1)) return say('Kralın huzurunda olmalısın.');
  const n = SPOUSE_NAMES[k][(k + d) % SPOUSE_NAMES[k].length]; gunYaz(slot, '💍', `${n} ile evlendin (${KINGS[k].n} hanedanından).`);
  ps.spouse = { n, k, from: KINGS[k].n, d }; ps.gold += 600;
  addRel(slot, KING_ID(k), 15); addKRel(slot, k, 4);
  if (W.realm && !ps.sworn && !W.kw[k]) {
    padKingdomArrays(W);
    W.pact[k] = Math.max(W.pact[k] || 0, d + 90); W.ally[k] = 1; W.trust[k] = Math.max(W.trust[k] ?? 50, 70);
    wnews(`💍 ${names[slot]}, ${KINGS[k].n} hanedanından ${n} ile evlendi. ${KINGDOMS[0].n} ile ${KINGDOMS[k].n} artık müttefik!`, 1);
  } else wnews(`💍 ${names[slot]}, ${KINGS[k].n} hanedanından ${n} ile evlendi! (çeyiz 600🪙)`, 1);
  say(`${KINGS[k].n}: "Kanımız birleşti. ${n} artık senin hanendendir." (+600🪙)`);
}

// ---- Casusluk ----
const SPY_COST = 150, RIOT_COST = 400, SPY_DAYS = 30;
const spyOf = (slot, s) => { const sp = s && (PL(slot).spies || {})[s.id], d = worldState.day || 0; return sp && sp.u > d ? sp : null; };
const spyReady = (slot, s) => { const sp = spyOf(slot, s); return !!sp && sp.a <= (worldState.day || 0); };
const spyTarget = (slot, s) => s && s.type !== 'village' && s.owner !== 0 && s.fief !== slot + 1;
const riotChance = s => clamp(0.6 - garPow(s) / 2200, 0.15, 0.6);
// ev sahibinde: yerleşke panelinden "casus gönder"
function spyAct(slot, s, action, notify) {
  const ps = PL(slot), d = worldState.day || 0;
  if (action !== 'spy' || !spyTarget(slot, s) || spyOf(slot, s)) return;
  if (ps.gold < SPY_COST) return notify(`🕵️ Casus için ${SPY_COST}🪙 gerekir.`);
  ps.gold -= SPY_COST; ps.spies = { ...(ps.spies || {}), [s.id]: { a: d + 2, u: d + SPY_DAYS } };
  notify(`🕵️ Casus ${s.name} yolunda; raporu 2 gün sonra sana gelir.`); lastRenderedSettleKey = '';
}
// casus raporu (konuşma penceresi, kd 'S')
function spyTalkView(ms, s) {
  const W = worldState, kn = KINGDOMS[s.owner].n, d = W.day || 0, sp = spyOf(ms, s);
  const gar = s.gar || {}, br = { inf: 0, rng: 0, cav: 0 };
  for (const k in gar) if (TROOP_TYPES[k]) br[TROOP_TYPES[k].branch] += gar[k];
  const lin = W.lords.filter(l => !l.dead && l.inS === s.id + 1).map(l => l.n);
  const plans = W.lords.filter(l => !l.dead && l.k === s.owner && (l.st === 'siege' || l.st === 'march' || l.st === 'raid')).map(l => { const t = SETTLEMENTS.find(x => x.id === l.tgt); return t ? `${l.n} → ${t.name}` : ''; }).filter(Boolean).slice(0, 4);
  const text = `“Kulağım kapılarda, gözüm surlarda, efendim.”\n🏰 Garnizon: ⚡${Math.round(garPowShown(s))} · 🛡️ ${br.inf} piyade · 🏹 ${br.rng} okçu · 🐎 ${br.cav} atlı\n` +
    `👥 İçerideki lordlar: ${lin.join(', ') || 'yok'}\n🗺️ ${kn} seferleri: ${plans.join(' · ') || 'şu an sefer yok'}\n⏳ ${sp ? sp.u - d : 0} gün daha buradayım; ${SPY_EVERY} günde bir haber yollarım.`;
  const c = riotChance(s), btn = [['✊ İsyan çıkar', 'riot', false, 'btn danger', { q: `“Kapıları açtırmak için ${RIOT_COST} dinar dağıtmam gerek. ${c >= 0.45 ? 'Halk öfkeli, nöbetçi az: işimiz kolay görünüyor.' : c >= 0.3 ? 'Başarabilirim, ama söz veremem.' : 'Garnizon çok kalabalık; bu iş tehlikeli.'} Yakalanırsam ${kn} bunun hesabını senden sorar.”`, y: '✊ Emri ver' }]];
  return { title: `🕵️ Casus · ${s.name}`, role: `${kn} içinde`, text, btn };
}
function talkSpy(slot, sid, a, say) {
  const s = SETTLEMENTS.find(x => x.id === sid), ps = PL(slot);
  if (a === 'seen') { const sp = spyOf(slot, s); if (sp) sp.s = sp.r || 0; return; } // 1.89.0: rapor okundu
  if (!s || !spyReady(slot, s) || a !== 'riot') return;
  if (ps.gold < RIOT_COST) return say(`“${RIOT_COST} dinar olmadan kimseyi ayağa kaldıramam.”`);
  ps.gold -= RIOT_COST; delete ps.spies[s.id];
  if (Math.random() < riotChance(s)) {
    if (s.gar) for (const k in s.gar) s.gar[k] = Math.floor(s.gar[k] * 0.55);
    s.stock = 0; ps.riotN = (ps.riotN || 0) + 1; // 1.57.0: başarım sayacı
    wnews(`✊ ${s.name} sokaklarında isyan çıktı! Garnizonun neredeyse yarısı dağıldı.`, 1);
    return say(`Casus: "İş tamam. Halk ayaklandı, garnizon dağıldı. Şimdi vurmanın tam zamanı!"`);
  }
  addKRel(slot, s.owner, -15); addRel(slot, KING_ID(s.owner), -10);
  wnews(`🕵️ ${s.name} muhafızları bir casus yakaladı; ${names[slot]} adına çalıştığını itiraf etti!`, 1);
  say(`Casusun yakalandı. ${KINGDOMS[s.owner].n} sana öfkeli (lordlarıyla ilişki −15).`);
}

// ---- Günlük (ev sahibinde) ----
function realmDay() {
  const W = worldState, d = W.day || 0;
  for (const sl of [0, 1]) {
    const ps = PL(sl); if (!ps) continue;
    if (ps.spouse) ps.inf = r2((ps.inf || 0) + 0.2); // eş hanedana nüfuz kazandırır
    spyDay(sl); // 1.89.0: casus raporları (12j)
  }
  tkDay(); /* 2.1.0 */ zyDay(); dvnDay(); hbDay(); davaDay(); yoDay(); yhDay(); // 1.95.0: haberciler (12m); 1.96.0: köy davaları (12n)
  if (W.realm && d % 10 === 0) { // yasaların lordlara ve halka etkisi
    const L0 = law(), dl = [2, 0, -2][L0.tax] + [0, -1, 1][L0.rec], ds = [1, 0, -1][L0.tax];
    for (const sl of activeSlots()) if (!PL(sl).sworn && dl) for (const L of realmLords()) addRel(sl, L.id, dl);
    if (ds) for (const s of SETTLEMENTS) if (s.owner === 0) s.rel = clamp((s.rel || 0) + ds, -100, 100);
  }
}
