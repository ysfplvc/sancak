// ---------- 1.54.0: YENİ PLAN AŞAMA 2 — CANLI DÜNYA: RASTGELE OLAYLAR VE TURNUVALAR ----------
// Olaylar (ev sahibinde, 30–45 günde bir): kıtlık, salgın, hasat bayramı, göçmenler, haydut ayaklanması.
// Süren olaylar worldState.wev'de durur ({ id, ty, k | sid, end }); oyuncuya seçim soranlar PL(slot).evQ'ya düşer
// ve konuşma penceresinde (kd 'E') ulakla açılır. Kayıt ve co-op eşlemesi: wev, nextEv, tour.
// Turnuva: 30–45 günde bir dost bir şehirde duyurulur, 15 gün sürer. O şehrin arenasında (şehirde gez → Arena) 3 tur:
// giriş ücreti, her tur zorlaşır; finali kazanan altın, ün ve o krallığın lordlarıyla ilişki alır. Turnuva seyrek olduğu için ödül kasılmaz.
const EV_NAMES = { kit: '🌾 Kıtlık', sal: '🤒 Salgın', has: '🎉 Hasat bayramı', goc: '🧳 Göçmenler', hay: '🗡️ Haydut ayaklanması' };
const TOUR_FEE = 60, TOUR_PRIZE = 450, TOUR_REN = 10, TOUR_DAYS = 15;
const TOUR_ROUNDS = [['tour1', 'Kılıç ustası', 'inf3', 1.1], ['tour2', 'Yeniçeri şampiyonu', 'inf4', 1.25], ['tour3', 'Turnuva şampiyonu', 'inf5', 1.35]];
const wevOn = () => (worldState.wev || []).filter(e => e.end > (worldState.day || 0));
const evId = () => (worldState.evN = (worldState.evN || 0) + 1);
// erzak fiyat çarpanı (kıtlık pahalı, hasat ucuz)
function foodMulAt(s) {
  let m = 1;
  for (const e of wevOn()) if (s && e.k === s.owner) m *= e.ty === 'kit' ? 1.6 : e.ty === 'has' ? 0.7 : 1;
  return m * seasonFood(); // 1.57.0: kışın pahalı, hasatta ucuz
}
const plagueAt = s => !!s && wevOn().some(e => e.ty === 'sal' && e.sid === s.id);
// yerleşke panelinin başında olay notu
function evNoteAt(s) {
  const out = [], d = worldState.day || 0;
  for (const e of wevOn()) {
    if (e.ty === 'kit' && e.k === s.owner) out.push(`🌾 Kıtlık (${e.end - d} gün): erzak pahalı`);
    if (e.ty === 'has' && e.k === s.owner) out.push(`🎉 Hasat bayramı (${e.end - d} gün): erzak ucuz`);
    if (e.ty === 'sal' && e.sid === s.id) out.push(`🤒 Salgın (${e.end - d} gün): yakınında kalan askerlerin hastalanır`);
    if (e.ty === 'hay' && e.sid === s.id) out.push(`🗡️ Çevrede haydutlar ayaklandı (${e.end - d} gün)`);
  }
  const T = worldState.tour;
  if (T && T.sid === s.id && T.end > d) out.push(`🏆 Turnuva sürüyor (${T.end - d} gün): şehirde gez → Arena`);
  out.push(...zyNote(s), ...tkNote(s)); // 2.0.0, 2.1.0
  return out;
}
const kingdomsAlive = () => KINGDOMS.map((_, k) => k).filter(k => SETTLEMENTS.some(s => s.owner === k && s.type !== 'village') && (k > 0 || worldState.realm));
const evPick = a => a[Math.floor(Math.random() * a.length)];
function offerEv(slot, o) { const ps = PL(slot); o.id = evId(); o.exp = (worldState.day || 0) + 10; ps.evQ = [...(ps.evQ || []), o].slice(-3); }
const activeSlots = () => mode === 'solo' ? [0] : [0, 1];

// her gün (ev sahibinde)
function worldEventsDay() {
  const W = worldState, d = W.day || 0;
  W.wev = (W.wev || []).filter(e => e.end > d);
  for (const sl of [0, 1]) { const ps = PL(sl); if (ps && ps.evQ) { for (const o of ps.evQ) if (o.ty === 'dav' && o.exp <= d) davaKus(sl, o); ps.evQ = ps.evQ.filter(o => o.exp > d); } }
  // salgın: yakınında kalan oyuncunun askerleri hastalanır
  for (const e of W.wev) if (e.ty === 'sal') {
    const s = SETTLEMENTS.find(x => x.id === e.sid); if (!s) continue;
    for (const sl of activeSlots()) {
      const p = W.parties[sl]; if (!p || PL(sl).captive > 0 || Math.hypot(p.x - s.x, p.z - s.z) > 50) continue;
      const n = partyCount(p); if (n < 2) continue;
      const lose = Math.max(1, Math.round(n * 0.04 * (1 - 0.25 * yapiLv(s, 'hamam')))); shrinkRoster(p.roster, lose / n);
      ev(['k', `🤒 ${names[sl]}: ${s.name} salgınında ${lose} asker hastalandı ve öldü. Uzaklaş!`]);
    }
  }
  if (W.nextEv === undefined) W.nextEv = d + 20;
  if (d >= W.nextEv) { W.nextEv = d + 30 + Math.floor(Math.random() * 16); startWorldEvent(); }
  if (W.nextTour === undefined) W.nextTour = d + 20;
  if (W.tour && W.tour.end <= d) { const S = SETTLEMENTS.find(x => x.id === W.tour.sid); if (!W.tour.won) wnews(`🏆 ${S ? S.name : ''} turnuvası sona erdi; şampiyonluğu yerel bir şövalye aldı.`); W.tour = 0; }
  if (!W.tour && d >= W.nextTour) startTournament();
}
function startWorldEvent(force) {
  const W = worldState, d = W.day || 0, ty = force || evPick(['kit', 'sal', 'has', 'goc', 'hay']); W.wev = W.wev || [];
  if (ty === 'kit' || ty === 'has') {
    const k = evPick(kingdomsAlive()); if (k === undefined) return;
    W.wev.push({ ty, k, end: d + (ty === 'kit' ? 25 : 15) });
    for (const s of SETTLEMENTS) if (s.owner === k) s.stock = ty === 'kit' ? Math.floor(s.stock / 2) : s.maxStock;
    if (ty === 'kit') {
      wnews(`🌾 ${KINGDOMS[k].n} topraklarında kıtlık! Erzak 25 gün boyunca pahalı, gönüllüler azaldı.`, 1);
      if (k === 0) for (const sl of activeSlots()) offerEv(sl, { ty: 'kit', k });
    } else {
      wnews(`🎉 ${KINGDOMS[k].n} topraklarında bereketli hasat! 15 gün erzak ucuz, köyler gönüllü dolu.`, 1);
      for (const sl of activeSlots()) if (!hostileToPlayer(k, sl)) offerEv(sl, { ty: 'has', k });
    }
  } else if (ty === 'sal') {
    const s = evPick(SETTLEMENTS.filter(x => x.type === 'city' && Math.random() >= 0.25 * yapiLv(x, 'hamam'))); if (!s) return; // 1.96.0: hamam salgını önler
    W.wev.push({ ty, sid: s.id, end: d + 20 });
    s.stock = 0; if (s.gar) for (const t in s.gar) s.gar[t] = Math.floor(s.gar[t] * (0.75 + 0.06 * yapiLv(s, 'hamam')));
    wnews(`🤒 ${s.name} şehrinde salgın! Garnizon eridi; 20 gün yakınında kalan ordular hastalanır.`, 1);
  } else if (ty === 'goc') {
    for (const sl of activeSlots()) offerEv(sl, { ty: 'goc', n: 5 + Math.floor(Math.random() * 4) });
  } else if (ty === 'hay') {
    const v = evPick(SETTLEMENTS.filter(x => x.type === 'village')); if (!v) return;
    W.wev.push({ ty, sid: v.id, end: d + 20 });
    let n = 0;
    for (const b of W.bandits) if (!b.tmp && Math.hypot(b.x - v.x, b.z - v.z) < 320) {
      n++; if (b.dead) b.respawn = Math.min(b.respawn || 0, 1);
      for (const t in b.roster) b.roster[t] = Math.ceil(b.roster[t] * 1.6);
    }
    v.raid = Math.max(v.raid || 0, 40);
    wnews(`🗡️ ${v.name} çevresinde haydutlar ayaklandı! ${n} çete büyüdü, köy yağmalandı.`, 1);
  }
}
// ulak penceresi (renderTalk'tan): seçim soran olaylar
function evTalkView(ms, o) {
  if (o.ty === 'sef' || o.ty === 'sefk' || o.ty === 'ozur') return sefTalkView(ms, o); // 1.94.0
  if (o.ty === 'brs') return brsView(ms, o); // 1.95.0: haberciyle barış
  if (o.ty === 'dav') return davaView(ms, o); // 1.96.0
  if (o.ty === 'zy') return zyView(ms, o); // 2.0.0: ziyafet daveti
  if (o.ty === 'aff') return affView(ms, o); // 2.1.0: kralın affı
  if (o.ty === 'ats') return atsView(ms, o); // 2.2.0: asilere ateşkes teklifi
  if (o.ty === 'dvn') return dvnView(ms, o); // 1.99.0: divan çağrısı
  const ps = PL(ms), btn = [], YOK = { no: '“Hazinende o kadar altın yok, efendim.”' };
  let text = '', title = '📜 Ulak', role = EV_NAMES[o.ty] || 'Haber';
  if (o.ty === 'kit') {
    text = `“Hükümdarım, topraklarımızda kıtlık var! Halk ekmek bulamıyor. Ambarları açmak ${priceOf(ms, 200)} dinar tutar; kıtlık biter, halk seni sever.”`;
    btn.push(['🌾 Ambarları aç', 'yes', false, 'btn primary', ps.gold < priceOf(ms, 200) ? YOK : null]);
    btn.push(['✖️ Karışma', 'no', false]);
  } else if (o.ty === 'has') {
    text = `“${KINGDOMS[o.k].n} topraklarında hasat bayramı kuruldu! Beyler, şehirliler meydanda. 100 dinarlık bir bağış adını bütün diyara duyurur.”`;
    btn.push(['🎉 Bağış yap', 'yes', false, 'btn primary', ps.gold < 100 ? YOK : null]);
    btn.push(['✖️ Yoluna devam et', 'no', false]);
  } else if (o.ty === 'goc') {
    const p = worldState.parties[ms], room = Math.max(0, (p.cap || partyCap(ms)) - partyCount(p)), n = Math.min(o.n, room);
    const vil = SETTLEMENTS.filter(s => s.type === 'village' && (s.fief === ms + 1 || s.owner === 0));
    text = `“Savaştan kaçan ${o.n} köylü ailesi sancağına sığınmak istiyor. Erkekleri kılıç tutmayı bilir; karınlarını doyurmak ${o.n * 10} dinar tutar.${vil.length ? ` İstersen ${yerAd(vil[0])} de onları alır.` : ''}”`;
    btn.push(['🛡️ Askerliğe al', 'yes', false, 'btn primary', n <= 0 ? { no: '“Ordunda yer yok, efendim.”' } : ps.gold < o.n * 10 ? YOK : null]);
    btn.push(['🏘️ Köyüne yerleştir', 'vil', false, '', vil.length ? null : { no: '“Onları yerleştirecek bir köyün yok, efendim.”' }]);
    btn.push(['✖️ Geri çevir', 'no', false]);
  }
  return { title, role, text, btn };
}
// ev sahibinde: olay seçimi
function talkEvent(slot, id, a, say) {
  const ps = PL(slot), o = (ps.evQ || []).find(x => x.id === id); if (!o) return;
  if (o.ty === 'dav' && davaTalk(slot, o, a, say)) return; // 1.96.0: dava sırada kalır
  ps.evQ = ps.evQ.filter(x => x !== o); if (o.ty === 'dav') return;
  if (o.ty === 'sef' || o.ty === 'sefk' || o.ty === 'ozur') return sefTalk(slot, o, a, say); // 1.94.0
  if (o.ty === 'dvt' || o.ty === 'dvn') return; if (o.ty === 'brs') return brsTalk(slot, o, a, say); // 1.95.0
  if (o.ty === 'zy') return zyEv(slot, o, a, say); // 2.0.0
  if (o.ty === 'aff') return affTalk(slot, o, a, say); // 2.1.0
  if (o.ty === 'ats') return atsTalk(slot, o, a, say); // 2.2.0
  if (a === 'no') return say('Ulak eğilip ayrıldı.');
  if (o.ty === 'kit' && a === 'yes') {
    const c = priceOf(slot, 200); if (ps.gold < c) return say('Hazinede yeterli altın yok.');
    ps.gold -= c; worldState.wev = (worldState.wev || []).filter(e => !(e.ty === 'kit' && e.k === o.k));
    for (const s of SETTLEMENTS) if (s.owner === 0) s.rel = Math.min(100, (s.rel || 0) + 5);
    wnews(`🌾 ${names[slot]} ambarları açtı; kıtlık sona erdi.`, 1);
    return say('Ulak: "Halk adını dualarla anıyor, hükümdarım!" (kıtlık bitti, ilişki +5)');
  }
  if (o.ty === 'has' && a === 'yes') {
    if (ps.gold < 100) return say('Hazinede yeterli altın yok.');
    ps.gold -= 100; ps.renown += 4; addKRel(slot, o.k, 3);
    return say('Ulak: "Bağışın meydanda okundu; herkes adını konuşuyor." (ün +4, ilişki +3)');
  }
  if (o.ty === 'goc') {
    if (a === 'yes') {
      const p = worldState.parties[slot], room = Math.max(0, (p.cap || partyCap(slot)) - partyCount(p)), n = Math.min(o.n, room);
      if (n <= 0 || ps.gold < o.n * 10) return say('Bunu şu an yapamazsın.');
      ps.gold -= o.n * 10; p.roster.inf1 = (p.roster.inf1 || 0) + n;
      return say(`Göçmenlerin önderi: "Allah razı olsun! Kılıçlarımız senin için." (+${n} acemi asker)`);
    }
    if (a === 'vil') {
      const v = SETTLEMENTS.find(s => s.type === 'village' && (s.fief === slot + 1 || s.owner === 0)); if (!v) return;
      v.stock = v.maxStock; v.rel = Math.min(100, (v.rel || 0) + 5); ps.renown += 2;
      return say(`Göçmenler ${v.name} köyüne yerleşti; köyün gönüllüleri doldu. (ün +2)`);
    }
  }
}
// bekleyen olay sorusunu açar (her istemci kendi yuvası için)
const evLater = {}; // 1.96.0: "sonra karar ver" denen davalar
function evPrompt() {
  const ps = PL(mySlot()), q = ps && (ps.evQ || []).filter(o => !(Math.max(o.hd || 0, evLater[o.id] || 0) > (worldState.day || 0)));
  if (!q || !q.length || talkUI || dvnUI || gameState !== 'world' || worldState.pending || encResult) return;
  if (q[0].ty === 'dvt') return dvtPrompt(q[0]); // 1.95.0: davet edilen lord geldi
  openTalk('E', q[0].id);
}

// ---- Turnuva ----
function startTournament() {
  const W = worldState, d = W.day || 0;
  const c = SETTLEMENTS.filter(s => s.type === 'city' && !s.bs && !plagueAt(s) && !hostileToPlayer(s.owner, 0));
  const s = evPick(c.length ? c : SETTLEMENTS.filter(x => x.type === 'city'));
  W.nextTour = d + 30 + Math.floor(Math.random() * 16);
  if (!s) return;
  W.tour = { id: d + 1, sid: s.id, end: d + TOUR_DAYS, won: '' };
  wnews(`🏆 ${s.name} şehrinde büyük turnuva! ${TOUR_DAYS} gün sürecek. Giriş ${TOUR_FEE}🪙, şampiyona ${TOUR_PRIZE}🪙 ve ün. (Şehirde gez → Arena)`, 1);
}
const tourHere = () => { const T = worldState.tour, e = worldState.activeEncounter; return !!(T && e && e.kind === 'walk' && e.targetId === T.sid && T.end > (worldState.day || 0)); };
const tourSt = slot => { const T = worldState.tour, t = PL(slot).tour; return t && T && t.id === T.id ? t : { id: T ? T.id : 0, r: 0, out: 0 }; };
// arena penceresindeki turnuva satırı
function tourRow(slot, row, bt) {
  const T = worldState.tour;
  if (!T) return '';
  const S = SETTLEMENTS.find(x => x.id === T.sid), d = worldState.day || 0;
  if (!tourHere()) return row(`🏆 Turnuva: ${S ? S.name : ''} (${Math.max(0, T.end - d)} gün)`, 'Turnuva bu şehirde değil; o şehrin arenasına git.', '');
  const st = tourSt(slot);
  if (T.won) return row('🏆 Turnuva bitti', `Şampiyon: ${T.won}`, '');
  if (st.out) return row('🏆 Turnuva', 'Elendin. Bir sonraki turnuvada şansını yine dene.', '');
  const R = TOUR_ROUNDS[st.r];
  return row(`🏆 Turnuva · ${st.r + 1}. tur: ${R[1]}`, `${st.r === 0 ? `Giriş ${TOUR_FEE}🪙 · ` : ''}3 turu kazanana ${TOUR_PRIZE}🪙 + ${TOUR_REN} ün + krallığın lordlarıyla ilişki · ${T.end - d} gün kaldı`,
    bt(st.r === 0 ? `Katıl (${TOUR_FEE}🪙)` : 'Dövüş', 'arena', R[0], 'btn xs primary', st.r === 0 && PL(slot).gold < TOUR_FEE));
}
// ev sahibinde: tura başlamadan önce kontrol (true = başlayabilir)
function tourGate(slot, sub) {
  if (!sub.startsWith('tour')) return true;
  const T = worldState.tour, st = tourSt(slot), ps = PL(slot);
  if (!tourHere() || T.won || st.out || TOUR_ROUNDS[st.r][0] !== sub) return false;
  if (st.r === 0) { if (ps.gold < TOUR_FEE) return false; ps.gold -= TOUR_FEE; }
  ps.tour = st; return true;
}
const tourFoe = sub => TOUR_ROUNDS.find(r => r[0] === sub);
// arena maçı bittiğinde (ev sahibinde)
function tourResult(slot, won) {
  const T = worldState.tour, ps = PL(slot), st = tourSt(slot); if (!T) return;
  if (!won) { st.out = 1; ps.tour = st; ev(['k', `🏆 ${names[slot]} turnuvada ${st.r + 1}. turda elendi.`]); return; }
  st.r++; ps.tour = st;
  if (st.r < TOUR_ROUNDS.length) { ev(['k', `🏆 ${names[slot]} ${st.r}. turu kazandı! Sıradaki: ${TOUR_ROUNDS[st.r][1]}.`]); return; }
  const S = SETTLEMENTS.find(x => x.id === T.sid);
  ps.gold += TOUR_PRIZE; ps.renown += TOUR_REN; if (S && S.owner > 0) addKRel(slot, S.owner, 5);
  gunYaz(slot, '🏆', `${S ? S.name : ''} turnuvasının şampiyonu oldun.`); T.won = names[slot]; ps.twN = (ps.twN || 0) + 1; // 1.57.0: başarım sayacı
  wnews(`🏆 ${names[slot]}, ${S ? S.name : ''} turnuvasının şampiyonu oldu! (+${TOUR_PRIZE}🪙, +${TOUR_REN} ün)`, 1);
}
