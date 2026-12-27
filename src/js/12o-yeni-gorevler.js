// ---------- 1.97.0: YENİ GÖREV TÜRLERİ ----------
// sav: köyü baskından koru · kes: kervana eşlik et · ver: vergi topla · cas: şehirdeki casusu bul · kur: kaçırılanı kurtar
// Görevin bütün durumu ps.task içindedir (kayda ve misafire kendiliğinden gider).
// Göreve bağlı "geçici çete"ler worldState.bandits içindedir: tmp 1, gv görev türü, sl görevin sahibi. Olağan çete yapay zekâsı onlara karışmaz (09: tmpStep).
const GV_AD = { sav: '🛡️ Köyü savun', kes: '🐫 Kervana eşlik et', ver: '🪙 Vergi topla', cas: '🕵️ Casusu bul', kur: '⛓️ Kaçırılanı kurtar' };
const isGv = t => !!t && !!GV_AD[t.ty];
const GV_ID = { yo: 940, sav: 950, kes: 952, kur: 954, yh: 956 }; // geçici çete kimlikleri (+ oyuncu sırası)
const isTmpB = b => b.id >= 940 && b.id < 960;
const GV_EGIT = 3;      // köylü en çok kaç gün eğitilir
const KES_R = 42;       // kervan, yanında (bu uzaklıkta) biri varken yürür
const KES_SPD = 6.2;
const GV_BEKLE = 2;     // baskıncılar boş köyün önünde kaç gün oyalanır
const day0 = () => worldState.day || 0;

// ---- Çeteler ----
function gvRoster(pow) { // istenen güce ulaşana kadar asker ekler
  const r = createEmptyRoster(), mix = pow < 350 ? ['inf1', 'inf1', 'rng1', 'inf2'] : pow < 800 ? ['inf2', 'inf1', 'rng2', 'inf2', 'cav2'] : ['inf3', 'inf2', 'rng2', 'inf3', 'cav3'];
  for (let i = 0; i < 46 && calcRosterPower(r, 70) < pow; i++) r[mix[i % mix.length]]++;
  return r;
}
const gvPow = (slot, k, lo, hi) => clamp(Math.round(calcRosterPower(worldState.parties[slot].roster, moraleOf(slot)) * k), lo, hi);
function tmpBand(gv, slot, name, x, z, pow, o = {}) {
  const W = worldState, id = GV_ID[gv] + (gv === 'yo' ? 0 : slot), roster = gvRoster(pow);
  const b = { id, name, tplIdx: 0, hunt: 0, x, z, ox: x, oz: z, ax: x, az: z, roster, power: calcRosterPower(roster, 70), aiState: 'RAID', ang: 0, dead: 0, respawn: 0, fear: 0, hid: 0, heal: 0, raidCd: 1e9, tgt: -1, calm: 0, tmp: 1, gv, sl: slot, ...o };
  W.bandits = W.bandits.filter(q => q.id !== id).concat(b);
  return b;
}
function tmpDrop(b) {
  worldState.bandits = worldState.bandits.filter(q => q !== b);
  for (const p of worldState.parties) if (p.fol && p.fol.k === 'b' && p.fol.id === b.id) p.fol = null;
}
const tmpOf = (gv, sl) => worldState.bandits.find(b => b.id === GV_ID[gv] + (gv === 'yo' ? 0 : sl));
function gvSpot(x, z, r0, r1) { // çevrede geçerli bir kara noktası
  for (let i = 0; i < 60; i++) { const a = Math.random() * TAU, r = r0 + Math.random() * (r1 - r0), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (banditCampOk(px, pz)) return [px, pz]; }
  return banditCamp(x + r0, z);
}

// ---- Teklifler (taskOptions, 12) ----
const KUR_KIM = [['muhtarın oğlu Aytek', 'oğlumu'], ['değirmencinin kızı Selcen', 'değirmencinin kızını'], ['köyün hekimi Sarp', 'hekimimizi'], ['genç çoban Yalın', 'çobanımızı'], ['ebe Umay Ana', 'ebemizi']];
const KUR_KIM_L = [['elçi Tibor', 'elçimi'], ['vergi kâtibi Nikola', 'kâtibimi'], ['yeğeni Alara', 'yeğenimi'], ['mimar Sinaneddin', 'mimarımı'], ['ulak Timurçin', 'ulağımı']];
function gvOptions(slot, k, at, gk) {
  const out = [], dist = o => Math.hypot(o.x - at.x, o.z - at.z); if (stCalm()) return out;
  const p0 = [r2(at.x), r2(at.z)], K = gk === 'K' ? 1.5 : 1, kim = q => Math.floor(Math.random() * q.length);
  if (gk === 'v' && !(at.id === YO_ID && worldState.yo && worldState.yo.s === 3)) out.push({ ty: 'sav', tgt: at.id, nm: at.name, gold: 170 });
  if (gk === 'v') { const i = kim(KUR_KIM); out.push({ ty: 'kur', tgt: 0, km: i, nm: KUR_KIM[i][0], gold: 160, p0 }); }
  if (gk === 'L' || gk === 'K') { const i = kim(KUR_KIM_L); out.push({ ty: 'kur', tgt: 0, km: i, l: 1, nm: KUR_KIM_L[i][0], gold: Math.round(200 * K), p0 }); }
  if (gk === 's' && at.type === 'city') {
    const D = SETTLEMENTS.filter(x => x.type === 'city' && x !== at && !hostileToPlayer(x.owner, slot) && !atWar(k, x.owner)).sort((a, b) => dist(a) - dist(b)), d = D[Math.min(D.length - 1, kim([0, 1]))];
    if (d) out.push({ ty: 'kes', tgt: d.id, fr: at.id, nm: d.name, gold: Math.round(110 + dist(d) * 0.3) });
    out.push(casOpt(at, 150));
  }
  if ((gk === 'L' || gk === 'K') && k) {
    const V = SETTLEMENTS.filter(x => x.type === 'village' && x.owner === k && !(x.raid > 0)).sort((a, b) => dist(a) - dist(b)).slice(0, 4), v = V[kim(V)];
    if (v) out.push({ ty: 'ver', tgt: v.id, nm: v.name, gold: Math.round(100 * K), v: 80 + 10 * Math.floor(Math.random() * 8), yk: kim(VER_YK) });
    const C = SETTLEMENTS.filter(x => x.type === 'city' && x.owner === k && !x.bs).sort((a, b) => dist(a) - dist(b))[0];
    if (C) out.push(casOpt(C, Math.round(150 * K)));
  }
  return out;
}
const gvLive = t => { const s = setlOf(t.tgt); return t.ty === 'kur' ? true : !!s && !(t.ty === 'sav' && s.raid > 0) && !(t.ty === 'ver' && (s.raid > 0 || s.owner !== t.k)); };
function gvOffer(t) { // görevi verenin sözü
  const s = setlOf(t.tgt), y = s ? yerAd(s) : '';
  if (t.ty === 'sav') return 'Haydutlar haber saldı: birkaç güne kalmaz köyü basacaklar. Gençlerimiz kılıç tutmayı bilmez. Onları eğit, baskın günü de başımızda dur.';
  if (t.ty === 'kes') return `Yüklü bir kervan ${yerE(s)} gidecek; yolda pusu kuranlar var. Yanından ayrılma, sağ salim ulaştır.`;
  if (t.ty === 'ver') return `${y} bu yılın vergisini göndermedi: ${t.v} dinar. Git, topla, işin bitince bana haber ver.`;
  if (t.ty === 'cas') return `${y} içinde bir casus var, kapıların saatini düşmana yazıyor. Üç kişiden şüpheleniyoruz. Konuş onlarla; yalan söyleyeni bul.`;
  const kim = (t.l ? KUR_KIM_L : KUR_KIM)[t.km]; return `Haydutlar ${kim ? kim[1] : 'bir adamımı'} kaçırdı. Kamplarını bas ya da fidyesini öde; yeter ki sağ dönsün.`;
}

// ---- Görev alınınca (answerTask) ----
function gvStart(slot, t) {
  if (t.ty === 'sav') { t.d0 = day0() + 3 + Math.floor(Math.random() * 2); t.e = 0; t.ed = -1; }
  else if (t.ty === 'kes') {
    const s = setlOf(t.fr), d = setlOf(t.tgt), [x, z] = dryPt(s.x + 6, s.z + 6);
    Object.assign(t, { x: r2(x), z: r2(z), yw: 0, ri: 0, yl: 0, L: Math.round(kesLen(t)), pn: 0, pu: [r2(0.25 + Math.random() * 0.2), ...(Math.random() < 0.5 && Math.hypot(s.x - d.x, s.z - d.z) > 350 ? [r2(0.62 + Math.random() * 0.15)] : [])] });
  } else if (t.ty === 'kur') {
    const [x, z] = gvSpot(t.p0[0], t.p0[1], 90, 160), b = tmpBand('kur', slot, 'Adam Kaçıranlar', x, z, gvPow(slot, 0.7, 110, 850), { aiState: 'KAMP', nm: t.nm });
    t.x = r2(x); t.z = r2(z); t.fd = Math.round(70 + b.power * 0.22); b.fd = t.fd;
  } else if (t.ty === 'cas') { t.h = 0; }
}

// ---- Görevin kısa anlatımı (taskText) ----
function gvText(t, bag) {
  const s = setlOf(t.tgt), y = s ? (bag ? yerBag(s) : yerAd(s)) : t.nm;
  if (t.ty === 'sav') return `köyü baskından koru: ${y}`;
  if (t.ty === 'kes') return `kervana eşlik et: ${bag ? yerBag(s, yerE(s)) : yerE(s)} kadar`;
  if (t.ty === 'ver') return `${bag ? yerBag(s, yerE(s)) : yerE(s)} git, ${t.v} dinar vergiyi topla`;
  if (t.ty === 'cas') return `casusu bul: ${y}`;
  return `kaçırılanı kurtar: ${t.nm}`;
}
// Görevler ekranındaki ayrıntı ve haritadaki yeri
function gvNote(ms, t) {
  const s = setlOf(t.tgt), d = day0();
  if (t.ty === 'sav') { const b = tmpOf('sav', ms); return `${b ? `<b style="color:var(--kir)">🔥 Baskıncılar yolda!</b> Köyde bekle ya da yolda karşıla.` : `Baskına yaklaşık ${Math.max(1, t.d0 - d + 1)} gün var.`}<br>Köylü eğitimi: ${t.e}/${GV_EGIT}. Köye gidip günde bir kez <b>Köylüleri eğit</b>.<br>Baskın günü köydeysen savaş köyün içinde olur, köylüler yanında dövüşür.`; }
  if (t.ty === 'kes') return `Yolun %${Math.min(99, Math.round(t.yl / Math.max(1, t.L) * 100))}'i bitti. Kervan yalnız sen yakınındayken yürür.${t.w ? ' <b style="color:var(--sari)">⏳ Seni bekliyor.</b>' : ''}<br>Haritada kervana dokun: birliğin peşinden gider.`;
  if (t.ty === 'ver') return 'Köyde seçersin: verginin tamamını toplarsın ya da köylünün hâline acıyıp farkı kendi kesenden ödersin. Köy bunu unutmaz.';
  if (t.ty === 'cas') { const C = casOf(t); return `Şehirde gez; şüpheliler ${CAS_V.map(v => v[1]).join(', ')}.<br>${C.map((c, i) => t.h & (1 << i) ? `• <b>${c.n}:</b> “${c.s}”` : `• <b>${c.n}</b> (${CAS_V[i][2]}): daha konuşmadın`).join('<br>')}${t.h === 7 ? '<br><b>Birinin sözü öbür ikisini tutmuyor.</b> Yanına git ve suçla.' : ''}`; }
  return `Haydut kampını haritada işaretledik. Reisle konuşup fidyeyi öğrenir, pazarlık eder ya da kampı basarsın.`;
}
function gvYer(ms, t) { // haritada göster
  if (t.ty === 'sav') { const b = tmpOf('sav', ms); if (b && !b.dead) return b; }
  if (t.ty === 'kes' || t.ty === 'kur') return { x: t.x, z: t.z };
  return setlOf(t.tgt);
}
const gvQuest = (ms, t) => ['t' + t.gn + t.ty + t.tgt, `${GV_AD[t.ty]} (${t.gn})`, `${cap1(taskText(t, 1))}. Kalan süre: ${gunTxt(t.t)} · Ödül: ${t.gold}🪙<div style="margin-top:4px">${gvNote(ms, t)}</div><button class="btn xs primary" style="margin-top:6px" data-gvmap="t">🗺️ Haritada göster</button>`];

// ---- Başarısızlık ----
function gvFail(slot, msg) {
  const ps = PL(slot), t = ps.task; if (!t) return;
  taskRel(slot, t, -8); if (t.gk === 'v') addSRel(setlOf(t.giver), -8);
  ps.task = null; lastRenderedSettleKey = '';
  wnews(`❌ ${names[slot]}: ${msg} Görev başarısız (ilişki −8).`, 1);
}

// ---- Yerleşkede yapılan işler: yerleşke ekranı, muhtarla konuşma ve köy gezintisi aynı listeyi kullanır ----
const VER_YK = ['Bu yıl dolu vurdu, ambarın yarısı boş.', 'Haydutlar geçen ay sürümüzü götürdü.', 'Gençlerin çoğu savaşa gitti, tarlaya bakacak el kalmadı.', 'Kışlık tohumu bile sattık; gerisini sen düşün.'];
// [yazı, iş, kapalı, not]
function gvActs(slot, s) {
  const ps = PL(slot), t = ps.task, out = [];
  if (t && !t.dn && t.tgt === s.id) {
    if (t.ty === 'sav') out.push([t.e >= GV_EGIT ? '🗡️ Köylüler hazır (3/3)' : t.ed === day0() ? `🗡️ Bugünkü talim bitti (${t.e}/${GV_EGIT})` : `🗡️ Köylüleri eğit (${t.e}/${GV_EGIT})`, 'gv:egit', t.e >= GV_EGIT || t.ed === day0(), 'Günde bir kez. Eğitilen köylü baskında daha iyi dövüşür.']);
    if (t.ty === 'ver') { const h = Math.round(t.v / 2);
      out.push([`🪙 Verginin tamamını topla (${t.v})`, 'gv:v2', false, `Muhtar: “${VER_YK[t.yk]} Bizi ezme.” Köyle ilişkin düşer.`],
        [`🤝 Yarısını al, kalanını öde (${h}🪙)`, 'gv:v1', ps.gold < h, 'Farkı kendi kesenden tamamlarsın.'], [`❤ Köylüye dokunma, hepsini öde (${t.v}🪙)`, 'gv:v0', ps.gold < t.v, 'Köy bu iyiliği unutmaz.']); }
  }
  out.push(...yoActs(slot, s), ...yhActs(slot, s)); // 2.3.0
  return out;
}
function gvAct(slot, s, a, say) { // ev sahibinde; yerleşke işlemlerinin başında çağrılır. true: iş buradaydı
  if (!/^(gv|yo|yh):/.test(a)) return false;
  lastRenderedSettleKey = '';
  if (!canEnter(slot, s)) { say('🚫 Kapılar sana kapalı.'); return true; }
  const p = worldState.parties[slot]; if (p.inS !== s.id + 1 && Math.hypot(p.x - s.x, p.z - s.z) > 45) return true;
  if (!gvActs(slot, s).some(q => q[1] === a && !q[2])) return true;
  if (a === 'yh:') return true; // konuşma penceresini isteyen açar
  if (a.startsWith('yo:')) { yoAct(slot, s, a.slice(3), say); return true; }
  const ps = PL(slot), t = ps.task;
  if (a === 'gv:egit') {
    t.e++; t.ed = day0(); gainCmdXp(slot, 15);
    say(['Gençler kalkanı nasıl tutacağını öğrendi.', 'Artık yan yana durmayı biliyorlar; birkaçı yay da çekiyor.', 'Bu gençler artık köylü değil, asker. Gelsin bakalım haydutlar!'][t.e - 1] + ` (Eğitim ${t.e}/${GV_EGIT})`);
  } else if (/^gv:v[012]$/.test(a)) {
    const n = +a[4], pay = n === 2 ? 0 : n === 1 ? Math.round(t.v / 2) : t.v, r = [14, 5, -14][n];
    if (ps.gold < pay) return true;
    ps.gold -= pay; addSRel(s, r); if (n === 0) ps.morale = clamp(ps.morale + 3, 10, 100);
    say(['“Allah senden razı olsun! Çocuklarımız bu kış aç kalmayacak.”', '“Yarısını sen mi verdin? Bunu herkese anlatacağım.”', '“Aldınız, alacağınızı. Kış uzun olacak…”'][n] + ` (${s.name} ile ilişki ${r > 0 ? '+' : ''}${r})`);
    completeTask(slot);
  }
  return true;
}
// Köydeki gençler: eğitim arttıkça iyi asker olur
const MILIS = [{ inf1: 7, rng1: 1 }, { inf1: 7, rng1: 4 }, { inf2: 7, rng1: 5 }, { inf2: 8, inf3: 2, rng2: 5 }];

// ---- Savaşta yanımızda dövüşenler (hunterAid, 17a) ----
function gvAid(b) {
  if (!b || !b.tmp) return null; let n = '', r = null, id = 0;
  if ((b.gv === 'sav' || b.gv === 'yo') && b.kb) { const e = b.gv === 'yo' ? (worldState.yo || {}).e || 0 : (PL(b.sl).task || {}).e || 0; n = 'Köylüler'; r = MILIS[clamp(e, 0, 3)]; id = 90; }
  if (b.gv === 'kes') { n = 'Kervan muhafızları'; r = { cav2: 2, inf2: 4, rng2: 2 }; id = 91; }
  if (!r) return null; const roster = { ...createEmptyRoster(), ...r };
  return { id, name: n, roster, power: calcRosterPower(roster, 75), gv: 1 };
}
const aidAd = id => id === 990 ? '🏡 Köylüler' : id === 991 ? '🐫 Kervan muhafızları' : '🛡️ ' + (id >= 900 ? 'Ödül avcıları' : 'Müttefik lord');

// ---- Geçici çetelerin adımı (stepWorld'deki haydut döngüsünden). true: karşılaşma açıldı ----
function tmpStep(b, dt, cap, tog) {
  if (b.dead) return false; // sonucu stepGv görür
  const P = worldState.parties, dd = [0, 1].map(i => cap[i] ? 1e9 : Math.hypot(P[i].x - b.x, P[i].z - b.z)), near = Math.min(...dd) < 3.4;
  b.calm = Math.max(0, (b.calm || 0) - dt); b.power = calcRosterPower(b.roster, 70);
  if (b.gv === 'kur' || b.gv === 'yh') { b.aiState = 'KAMP'; if (near && !(b.calm > 0)) { offerEncounter('field', b, tog, ...dd); return true; } return false; }
  return b.gv === 'kes' ? pusuStep(b, dt, cap, tog, dd, near) : raidStep(b, dt, cap, tog, dd, near);
}
function tmpWalk(b, x, z, sp, dt) { const [wx, wz] = navTarget(b, x, z, dt); b.ang = Math.atan2(x - b.x, z - b.z); navStep(b, wx, wz, sp * dt); }
function raidStep(b, dt, cap, tog, dd, near) { // köye yürür; köyde biri varsa savaş köyün içinde olur
  const s = setlOf(b.s), P = worldState.parties, ds = Math.hypot(s.x - b.x, s.z - b.z); b.aiState = 'RAID';
  if (ds < 120 && !b.yk && !koyReady(s)) { b.yk = 1; koyLoadFor(s).catch(() => 0); } // köy sahnesi baskından önce iner
  if (near && ds > 9 && !b.kb && !(b.calm > 0)) { offerEncounter('field', b, tog, ...dd); return true; }
  if (ds > 5) { tmpWalk(b, s.x, s.z, 5.4, dt); return false; }
  const df = (mode === 'solo' ? [0] : [0, 1]).filter(i => PL(i).captive <= 0 && (i === 0 || isCoopConnected()) && (P[i].inS === s.id + 1 || !P[i].inS && Math.hypot(P[i].x - s.x, P[i].z - s.z) < 28));
  if (df.length && !b.kb) {
    for (const i of df) if (P[i].inS) exitSettlement(i);
    b.kb = 1; b.aiState = 'CHASE'; offerEncounter('field', b, df.length === 2, df.includes(0) ? 0 : 1e9, df.includes(1) ? 0 : 1e9); return true;
  }
  if (!b.kb) {
    if (b.bk === undefined) { b.bk = GV_BEKLE * DAY_SEC; wnews(`🔥 ${b.name} ${yerE(s)} dayandı! Köylüler ${GV_BEKLE} gün dayanabilir, çabuk yetiş.`, 1); }
    b.bk -= dt; if (b.bk > 0) return false;
  }
  // savaşılmadı ya da kaybedildi: köy yağmalanır
  s.raid = raidT(s, 60); s.stock = 0; s.pool = []; addSRel(s, -10); ypHasar(s); tmpDrop(b);
  if (b.gv === 'yo') yoLost(s); else gvFail(b.sl, `${b.name} ${yerAd(s)} içine girdi ve yağmaladı.`);
  return false;
}
function pusuStep(b, dt, cap, tog, dd, near) { // kervana koşar
  const t = PL(b.sl).task, P = worldState.parties; if (!t || t.ty !== 'kes') return false;
  const dc = Math.hypot(t.x - b.x, t.z - b.z); b.aiState = 'CHASE';
  if (!(b.calm > 0) && (near || dc < 4)) {
    const nr = [0, 1].filter(i => !cap[i] && Math.hypot(P[i].x - t.x, P[i].z - t.z) < 60), ist = P.some((p, i) => !cap[i] && p.fol && p.fol.k === 'b' && p.fol.id === b.id && dd[i] < 3.4);
    if (nr.length && (!b.sor || ist)) { b.sor = 1; offerEncounter('field', b, nr.length === 2 && tog, nr.includes(0) ? dd[0] : 1e9, nr.includes(1) ? dd[1] : 1e9); return true; }
    if (dc < 4) { tmpDrop(b); gvFail(b.sl, `kervan ${b.name} tarafından soyuldu.`); return false; }
  }
  if (dc >= 3) tmpWalk(b, t.x, t.z, 7, dt);
  return false;
}

// ---- Görevlerin adımı (stepVassal'dan hemen sonra) ----
const kesNav = [{}, {}]; // yol hesabı; kaydedilmez
const kesRoute = (sl, t) => { const e = kesNav[sl], k = t.fr + '>' + t.tgt; if (e.k !== k) { e.k = k; e.nv = null; e.rt = roadRoute(t.fr, t.tgt); } return e; };
function kesLen(t) { let L = 0, a = setlOf(t.fr); for (const id of roadRoute(t.fr, t.tgt)) { const b = setlOf(id); L += Math.hypot(a.x - b.x, a.z - b.z); a = b; } return L; }
function kesStep(sl, t, dt) {
  const W = worldState, dest = setlOf(t.tgt), e = kesRoute(sl, t), pu = tmpOf('kes', sl);
  if (hostileToPlayer(dest.owner, sl)) { ev(['k', `🐫 ${names[sl]}: ${yerAd(dest)} artık düşman. Kervan geri döndü, görev düştü.`]); PL(sl).task = null; return; }
  if (pu && !pu.dead) return; // pusu dağılana kadar durur
  const yk = (mode === 'solo' ? [0] : [0, 1]).some(i => PL(i).captive <= 0 && !W.parties[i].inS && Math.hypot(W.parties[i].x - t.x, W.parties[i].z - t.z) < KES_R);
  t.w = yk ? 0 : 1; if (!yk) return;
  let wp = setlOf(e.rt[Math.min(t.ri, e.rt.length - 1)]) || dest;
  if (wp !== dest && Math.hypot(wp.x - t.x, wp.z - t.z) < 6) { t.ri++; e.nv = null; wp = setlOf(e.rt[t.ri]) || dest; }
  e.x = t.x; e.z = t.z; const [wx, wz] = navTarget(e, wp.x, wp.z, dt); navStep(e, wx, wz, KES_SPD * terrainSpeed(e.x, e.z, 0.85) * dt);
  const st = Math.hypot(e.x - t.x, e.z - t.z); if (st > 1e-3) t.yw = r2(turnTo(t.yw || 0, Math.atan2(e.x - t.x, e.z - t.z), 7 * dt));
  t.x = e.x; t.z = e.z; t.yl += st;
  if (Math.hypot(dest.x - t.x, dest.z - t.z) < 7) { wnews(`🐫 Kervan ${yerE(dest)} sağ salim ulaştı.`, 1); completeTask(sl); return; }
  if (t.pn < t.pu.length && t.yl >= t.pu[t.pn] * t.L) {
    t.pn++; let x = t.x, z = t.z;
    for (let i = 0; i < 12; i++) { const a = t.yw + (i % 2 ? 1 : -1) * (0.5 + i * 0.22), px = t.x + Math.sin(a) * 26, pz = t.z + Math.cos(a) * 26; if (!wet(px, pz, 3)) { x = px; z = pz; break; } }
    tmpBand('kes', sl, 'Yol Kesenler', x, z, gvPow(sl, t.pn > 1 ? 0.85 : 0.7, 100, 900), { aiState: 'CHASE' });
    wnews(`⚠️ Pusu! Yol Kesenler kervana koşuyor. ${names[sl]}, araya gir!`, 1);
  }
}
function gvDone(b) { // geçici çete dağıldı (savaş, otomatik savaş, yoldaş birliği ya da fidye)
  const sl = b.sl, t = PL(sl).task, ok = t && !t.dn && t.ty === b.gv;
  if (b.gv === 'yo') return yoWin(sl);
  if (b.gv === 'yh') return yhWin(sl); // 2.3.0
  if (!ok) return;
  if (b.gv === 'sav') { const s = setlOf(t.tgt); addSRel(s, 8); wnews(`🛡️ ${yerAd(s)} baskından kurtuldu!`, 1); completeTask(sl); }
  else if (b.gv === 'kes') wnews('🐫 Pusu dağıtıldı, kervan yoluna devam ediyor.', 1);
  else { wnews(`⛓️ ${cap1(t.nm)} kurtarıldı${b.od ? ' (fidye ödendi)' : ''}.`, 1); completeTask(sl); }
}
function stepGv(dt) {
  const W = worldState;
  for (const b of W.bandits.filter(isTmpB)) {
    if (b.dead) { tmpDrop(b); gvDone(b); continue; }
    const t = PL(b.sl).task; // görevi bırakılan ya da süresi dolan çete haritadan kalkar
    if (b.gv === 'yo' ? !W.yo || W.yo.s !== 3 : b.gv === 'yh' ? !yhCeteVar(b.sl) : !t || t.dn || t.ty !== b.gv) tmpDrop(b);
  }
  yhStep(); // 2.3.0
  for (const sl of activeSlots()) {
    const t = PL(sl).task; if (!t || t.dn) continue;
    if (t.ty === 'kes') kesStep(sl, t, dt);
    else if (t.ty === 'sav') {
      const s = setlOf(t.tgt), b = tmpOf('sav', sl);
      if (s.raid > 0) { ev(['k', `🔥 ${names[sl]}: ${yerAd(s)} başkalarınca yağmalandı; korunacak bir şey kalmadı. Görev düştü.`]); PL(sl).task = null; if (b) tmpDrop(b); }
      else if (!b && day0() >= t.d0) baskinCik(sl, s, 'sav', gvPow(sl, 0.8, 120, 1000));
    } else if (t.ty === 'kur' && !tmpOf('kur', sl)) tmpBand('kur', sl, 'Adam Kaçıranlar', t.x, t.z, gvPow(sl, 0.7, 110, 850), { aiState: 'KAMP', nm: t.nm, fd: t.fd }); // eski kayıtta kaybolduysa
    else if (t.ty === 'ver' && setlOf(t.tgt).owner !== t.k) { ev(['k', `🪙 ${names[sl]}: ${yerAd(setlOf(t.tgt))} el değiştirdi. Vergi görevi düştü.`]); PL(sl).task = null; }
  }
}
function baskinCik(sl, s, gv, pow) {
  const [x, z] = gvSpot(s.x, s.z, 130, 165);
  tmpBand(gv, sl, gv === 'yo' ? 'Kara Sancak Artıkları' : 'Köy Basanlar', x, z, pow, { s: s.id });
  wnews(`🔥 Baskıncılar göründü! ${yerE(s)} doğru yürüyorlar; yaklaşık 2 güne orada olurlar.`, 1);
}

// ---- Geçici çetelerle konuşma (12g'den) ----
function gvOpen(pd, b) {
  Object.assign(pd, { hunt: 0, ka: b.gv === 'yo' ? 1 : 0, tpl: 0, q: 0, me: '', gv: b.gv, kb: b.kb ? 1 : 0, ph: 'fight' });
  if (b.gv === 'yh') { const c = yhCur(b.sl); pd.say = (c && yhSt(c).say) || 'Çekin kılıçları!'; }
  else if (b.gv === 'kes') pd.say = 'Arabaları bırakın, canınızı alın gidin!';
  else if (b.gv !== 'kur') pd.say = b.kb ? 'Ambarları boşaltın! Karşı duranı kesin!' : 'Çekil yolumuzdan! O köyün ambarı bizim.';
  else {
    const r = encRatio(pd), sc = scareAt(pd.dec || 0);
    pd.ph = 'open'; pd.C = b.fd || 120; pd.hc = Math.round(clamp(0.3 + 0.35 * (r - 0.6) + 0.08 * PL(pd.dec).tr.tak, 0.1, 0.9) * 100); pd.dc = Math.round(clamp((r - 1) / (sc - 0.7), 0, 0.85) * 100);
    pd.say = `Dur orada! ${cap1(b.nm || 'Adamınız')} elimizde. ${pd.C} altın bırak, al götür. Kılıç çekersen önce onu düşün.`;
  }
}
const GV_ME = { pay: 'Al altını, bırak onu.', hag: 'Bu kadar etmez. İn biraz.', dem: 'Onu hemen bırakın, yoksa hiçbiriniz sabahı görmez!', cut: 'Altın yok. Çekin kılıçları!' };
function gvBTalk(pd, b, c, slots) {
  const W = worldState, ps = PL(pd.dec), go = (me, say, ph) => { pd.me = me; pd.say = say; if (ph) pd.ph = ph; pd.t = 0; W.pending = pd; };
  const birak = m => { b.dead = 1; b.od = c === 'bt_pay' ? 1 : 0; ev(['encres', m, slots]); tmpDrop(b); gvDone(b); };
  if (pd.gv === 'kur' && pd.ph === 'open') {
    if (c === 'bt_pay' && ps.gold >= pd.C) { ps.gold -= pd.C; return birak(`💰 Fidye ödendi (−${pd.C}🪙).\n${cap1(b.nm)} artık serbest. Haydutlar kampı toplayıp gitti.`); }
    if (c === 'bt_hag' && !(pd.q & 4)) { const ok = Math.random() * 100 < pd.hc; pd.q |= 4; pd.C = b.fd = Math.round(pd.C * (ok ? 0.65 : 1.15)); return go(GV_ME.hag, ok ? `Hmm… Doyurması da dert zaten. ${pd.C} altın, al götür.` : `Can pazarlığı mı olur be? Şimdi ${pd.C} altın!`); }
    if (c === 'bt_dem' && !(pd.q & 8)) { pd.q |= 8; if (Math.random() * 100 < pd.dc) { ps.fear = (ps.fear || 0) + 1; return birak(`😨 Reis ordunu bir daha saydı: “Tamam, tamam! Alın gidin, bizi görmediniz.”\n${cap1(b.nm)} serbest (+1 korku).`); } return go(GV_ME.dem, 'Tehdit mi? Çocuklar, misafire yol gösterin!', 'fight'); }
    if (c === 'bt_cut') return go(GV_ME.cut, 'Demek öyle… Saldırın!', 'fight');
  }
  W.pending = pd;
}
function gvBView(pd, gold) {
  const t = (pd.me ? `Sen: “${pd.me}”\n\n` : '') + `“${pd.say}”\n\n${pd.eCount} asker · ⚡${pd.ePow}  —  sizin gücünüz ⚡${pd.myPow}` + (pd.kb ? '\n🏡 Savaş köyün içinde olacak; köylüler yanında dövüşecek. Kaçarsan köy yağmalanır.' : pd.gv === 'kes' ? '\n🐫 Kervan muhafızları yanında dövüşecek. Kaçarsan kervan soyulur.' : ''), b = [];
  if (pd.gv === 'kur' && pd.ph === 'open') {
    b.push([`💰 “${GV_ME.pay}” (${pd.C}🪙)`, 'bt_pay', 'btn primary', gold < pd.C]);
    if (!(pd.q & 4)) b.push([`🤝 “${GV_ME.hag}”`, 'bt_hag', 'btn']);
    if (!(pd.q & 8)) b.push([`😠 “${GV_ME.dem}”`, 'bt_dem', 'btn']);
    b.push([`⚔️ “${GV_ME.cut}”`, 'bt_cut', 'btn']);
  }
  return [t, b];
}

// ---- Casusu bul: şehir gezintisinde üç kişi; ikisinin sözü birbirini tutar, casusunki tutmaz ----
const CAS_V = [['tavern', 'handa', 'handa oturuyor'], ['market', 'pazarda', 'pazarda tezgâh açmış'], ['smithy', 'demircide', 'demircinin kapısında bekliyor']];
const CAS_AD = [['Kumaşçı Merve', 'Baharatçı Yusuf', 'At cambazı Toma'], ['Ozan Deniz', 'Çömlekçi Petra', 'Seyis Bora'], ['Hacı Lukas', 'Balıkçı Zeyno', 'Nalbant Ivan'], ['Kâtip Rıza', 'Terzi Elena', 'Avcı Kaan']];
// [doğru söz, doğru söz, casusun sözü]
const CAS_SOZ = [
  ['Dün gece kapı gün batarken kapandı; ben içeri son girendim.', 'Kapı erken kapanınca sabaha kadar dışarıda kaldım, surun dibinde üşüdüm.', 'Gece yarısı geldim şehre. Kapı ardına kadar açıktı, kimse bir şey sormadı.'],
  ['Pazar bu hafta kurulmadı, yağmurdan her yer çamurdu.', 'Üç gündür yağmur yağıyor; tezgâhım evde duruyor.', 'Dün pazarda çok iş vardı; güneşin altında akşama kadar satış yaptım.'],
  ['Komutanı gördüm, kolu sargılıydı. Attan düşmüş diyorlar.', 'Komutanın atı ürkmüş. Adam iki gündür konaktan çıkmıyor.', 'Komutanla dün sabah talim alanında konuştum; kılıç sallıyordu, turp gibiydi.'],
  ['Kuzey yolundaki köprü yıkılmış. Mallarım karşıda kaldı.', 'Köprü yıkılalı beri güneyden dolanıyoruz, yol iki gün uzadı.', 'Kuzeyden geldim, köprüden geçtim. Yol rahattı.'],
  ['Handa dün gece müzik yoktu; hancının annesi ölmüş, yas tutuyorlar.', 'Hancı yasta. Dün akşam erkenden ışıkları söndürdü.', 'Dün gece handaydım; ozan çaldı, hancı masaların üstünde oynadı.'],
  ['Garnizona yeni asker geldi; kışlada yatacak yer kalmamış.', 'Kışla dolup taşıyor. Benim ahırda bile altı asker yatıyor.', 'Garnizon mu? Kışla bomboş. Saydım, on kişi bile yok. Yani… öyle duydum.'],
  ['Kuyunun suyu acıdı, herkes çeşmeden içiyor.', 'Kuyuya bir hayvan düşmüş diyorlar; üç gündür çeşmenin başında sıra var.', 'Sabah kuyudan su çektim, buz gibiydi. Çeşme de nerede ki?'],
  ['Dün tellal çıkmadı; sesi kısılmış zavallının.', 'Haberleri çocuklardan duyduk, tellal hasta yatıyor.', 'Tellalı dün meydanda dinledim, sesi surlardan duyuluyordu.']
];
const casOpt = (s, gold) => ({ ty: 'cas', tgt: s.id, nm: s.name, gold, sq: Math.floor(Math.random() * CAS_SOZ.length), sp: Math.floor(Math.random() * 3), sr: Math.floor(Math.random() * CAS_AD.length) });
function casOf(t) { const L = CAS_SOZ[t.sq] || CAS_SOZ[0], N = CAS_AD[t.sr] || CAS_AD[0]; let j = 0; return N.map((n, i) => ({ n, s: i === t.sp ? L[2] : L[j++] })); }
function casRow(vid, sl, row, bt) { // mekân penceresinde (11 renderVenue)
  const t = PL(sl).task, i = CAS_V.findIndex(v => v[0] === vid); if (!t || t.dn || t.ty !== 'cas' || i < 0 || t.tgt !== (worldState.activeEncounter || {}).targetId) return '';
  const c = casOf(t)[i], h = t.h & (1 << i), n = [0, 1, 2].filter(q => t.h & (1 << q)).length;
  return row(`🕵️ Şüpheli: ${c.n}`, h ? `“${c.s}”${t.h === 7 ? '' : `<br>Dinlediğin: ${n}/3. Öbürleriyle de konuş.`}` : `Bir köşede ${vid === 'market' ? 'tezgâhının başında' : 'tek başına'} duruyor. Şehirde son günlerde ne gördüğünü sor.`,
    !h ? bt('Konuştur', 'gvc', 'd' + i) : t.h === 7 ? `<button class="btn xs danger" onclick="casSucla(${i})">Suçla</button>` : bt('Dinledin', '', '', '', true));
}
function casSucla(i) {
  const t = PL(mySlot()).task; if (!t || t.ty !== 'cas') return; const C = casOf(t);
  onay(`Üçünün sözü:\n${C.map(c => `• ${c.n}: “${c.s}”`).join('\n')}\n\nCasusun ${C[i].n} olduğunu söylüyorsun. Yanılırsan gerçek casus kaçar.`, () => venueDo('gvc', 'x' + i), { t: '🕵️ Casus bu mu?', y: 'Suçla', d: 1 });
}
window.casSucla = casSucla;
function casAct(slot, s, arg, say) { // ev sahibinde (venueAct)
  const t = PL(slot).task, i = +String(arg)[1]; if (!t || t.dn || t.ty !== 'cas' || t.tgt !== s.id || !(i >= 0 && i < 3)) return;
  if (arg[0] === 'd') { t.h |= 1 << i; if (t.h === 7) say('🕵️ Üç kişiyi de dinledin. Birinin sözü öbür ikisini tutmuyor: kim olduğunu bul ve suçla.'); return; }
  if (arg[0] !== 'x' || t.h !== 7) return; const C = casOf(t);
  if (i === t.sp) { wnews(`🕵️ ${C[i].n} casus çıktı! Çizmesinin içinden mektup bulundu; ${yerAd(s)} rahat bir nefes aldı.`, 1); addSRel(s, 4); completeTask(slot); }
  else { gvFail(slot, `${C[i].n} suçsuzdu; gerçek casus ${C[t.sp].n} kargaşada kaçtı.`); say(`🕵️ Yanıldın: casus ${C[t.sp].n} imiş. Kaçtı.`); }
}

// ---- Haritadaki kervan (ps.task içinde): görünüş, dokunma, peşinden gitme ----
const kesList = () => [0, 1].map(sl => [sl, (PL(sl) || {}).task]).filter(([, t]) => t && t.ty === 'kes' && !t.dn && t.x !== undefined);
const kesFollow = id => { const t = (PL(id) || {}).task; return t && t.ty === 'kes' && !t.dn ? { x: t.x - Math.sin(t.yw || 0) * 3, z: t.z - Math.cos(t.yw || 0) * 3 } : null; };
function kesRender(seen, near) { // renderWorldMap'ten
  for (const [sl, t] of kesList()) {
    const k = 'gk' + sl, g = getView(k, () => makeCaravanPawn(0)), u = g.userData; seen.add(k);
    if (u.vx === undefined || Math.hypot(u.vx - t.x, u.vz - t.z) > 12) { u.vx = t.x; u.vz = t.z; } // misafirde adımlar yumuşatılır
    const f = mode === 'client' ? 0.12 : 1; u.vx = lerp(u.vx, t.x, f); u.vz = lerp(u.vz, t.z, f);
    const y = HWs(u.vx, u.vz); g.position.set(u.vx, y + pawnGait(g, u.vx, u.vz) * 0.5, u.vz); g.rotation.y = t.yw || 0; pawnMark(g, sl === mySlot());
    if (!near(u.vx, u.vz)) continue;
    seen.add(k + 'L'); const d = setlOf(t.tgt), pu = tmpOf('kes', sl);
    projectWorldLabel(k + 'L', u.vx, y + 4, u.vz, `<b class="wn" style="color:var(--cyan)">🐫 Eşlik ettiğin kervan</b><br><small>➡️ ${d ? d.name : ''} · ${pu && !pu.dead ? '<span style="color:var(--kir)">⚠️ Pusu!</span>' : t.w ? '<span style="color:var(--sari)">⏳ Seni bekliyor</span>' : 'yürüyor'}</small>`, ST_COL);
  }
}
