// ---------- 1.95.0: TANIŞMA — TANINAN KARAKTERLER, İKNA YOLLARI, GÖRÜNÜŞ, HABERCİ ----------
// Lordun ve kralın kişiliği başta gizlidir. Tanıdıkça açılır: 1 tanıştın · 2 tanıyorsun (ipucu) · 3 iyi tanıyorsun (kişilik ve ikna yolu).
//   PL(slot).kn  : { kimlik: [puan, son görüldüğü gün, son görüldüğü yer] }; kimlik: lord id, kral 100+k, yoldaş 'c'+sıra
//   PL(slot).bl  : üstündeki kanın kuruyacağı gün · PL(slot).hb : yoldaki haberciler · PL(slot).hbm : son cevaplar
//   L.inv        : davet edilen lord { o: davet eden, t: kalan sn, a: vardı }
// Kurallar ev sahibinde işler; misafir istek yollar.
const KN_2 = 4, KN_3 = 10, HB_MAX = 3, HB_GIFT = 100, HB_KGIFT = 200, WASH_COST = 5, BLOOD_DAYS = 2;
const KN_AD = ['tanışmadın', 'tanıştın', 'tanıyorsun', 'iyi tanıyorsun'];
const isKingId = id => id > 100 && id <= 100 + K_MAX;
// İkna yolları ve huyların onlara tepkisi: ev = etkili yol, no = ters tepen yol
const WAYS = { o: ['⚜️', 'Onuruna seslen'], c: ['💰', 'Çıkarını göster'], g: ['✊', 'Gözdağı ver'] };
const HUY = {
  onurlu: { ev: 'o', no: 'c', ip: 'Sözüne sadık biri diye anılır.', ok: 'Sözlerin yüreğime dokundu. Doğru olan bu.', ko: 'Onurumu altınla mı tartıyorsun? Yazık!' },
  hirsli: { ev: 'g', no: 'o', ip: 'Güçlülerin yanında durmayı sever.', ok: 'Gücünü gördüm. Akıllı adam rüzgâra karşı durmaz.', ko: 'Onur, güçsüzlerin avuntusudur. Bana güçten söz et!' },
  acgozlu: { ev: 'c', no: 'o', ip: 'Kesesinin ağzını kolay açmaz.', ok: 'İşte şimdi aynı dili konuşuyoruz.', ko: 'Onur karın doyurmaz, komutan.' },
  savasci: { ev: 'o', no: 'c', ip: 'Meydan savaşı hikâyelerini dinlemeyi sever.', ok: 'Yiğitçe konuştun. Böylesini severim.', ko: 'Ben tüccar değilim! Altının sende kalsın.' },
  tuccar: { ev: 'c', no: 'g', ip: 'Kervanların hesabını kendi tutar.', ok: 'Hesabın doğru. İkimiz de kazanırız.', ko: 'Tehditle ticaret olmaz. Sesini alçalt!' },
  temkinli: { ev: 'g', no: 'o', ip: 'Karar vermeden önce uzun uzun düşünür.', ok: 'Olacakları görüyorum. Bu riski almam.', ko: 'Şan uğruna halkımı ateşe atmam.' }
};
const huyOf = id => HUY[isKingId(id) ? (KINGS[id - 100] || {}).p : perOf(lordById(id))] || HUY.onurlu;
const huyAd = id => isKingId(id) ? (KING_PERS[(KINGS[id - 100] || {}).p] || {}).n || '' : perTag(lordById(id));
const huyTxt = id => isKingId(id) ? (KING_PERS[(KINGS[id - 100] || {}).p] || {}).d || '' : (PERS[perOf(lordById(id))] || {}).d || '';
const whoAd = id => isKingId(id) ? (KINGS[id - 100] || {}).n || '' : (lordById(id) || {}).n || '';

// ---- Tanıma basamağı ----
const knOf = (slot, id) => (PL(slot).kn || {})[id];
function knLvl(slot, id) {
  const L = isKingId(id) ? null : lordById(id); if (L && L.npc !== undefined) return 3; // yoldaşlıktan gelen bey
  const q = knOf(slot, id); return !q ? 0 : q[0] >= KN_3 ? 3 : q[0] >= KN_2 ? 2 : 1;
}
const nearPlace = (x, z) => SETTLEMENTS.reduce((b, s) => { const d = Math.hypot(s.x - x, s.z - z); return d < b[1] ? [s.id, d] : b; }, [-1, 1e9])[0];
function knAdd(slot, id, n) { // n: tanıma puanı; ilk karşılaşmada en az 1
  const ps = PL(slot), L = isKingId(id) ? null : lordById(id); if (mode === 'solo' && slot === 1 || !isKingId(id) && (!L || L.cu)) return;
  const o = knLvl(slot, id), q = (ps.kn = ps.kn || {})[id] || [0, 0, -1], S = isKingId(id) ? kingSeat(id - 100) : null;
  ps.kn[id] = [Math.min(99, Math.max(1, q[0] + n)), worldState.day || 0, S ? S.id : L ? L.inS ? L.inS - 1 : nearPlace(L.x, L.z) : q[2]];
  const v = knLvl(slot, id); if (v <= o || v < 2) return;
  ev(['k', v === 2 ? `🤝 ${names[slot]}, ${whoAd(id)} adlı kişiyi artık tanıyor: ${huyOf(id).ip}` : `🤝 ${names[slot]}, ${whoAd(id)} adlı kişiyi iyi tanıyor: ${huyAd(id)}.`]);
}
// Lord ve kral sayfalarında kişilik satırı; tanımıyorsan söylenmez
const huyLine = (ms, id) => { const v = knLvl(ms, id); return v >= 3 ? `${huyAd(id)} — ${huyTxt(id)}` : v === 2 ? `${huyOf(id).ip} <span class="g">(daha iyi tanıman gerek)</span>` : '<span class="g">bilmiyorsun; tanıştıkça öğrenirsin</span>'; };
let knT = 0;
function stepTani(dt) { // görüş alanındaki tanıdıkların yeri tazelenir
  if ((knT -= dt) > 0) return; knT = 2; const W = worldState;
  for (const sl of activeSlots()) {
    const kn = PL(sl).kn, p = W.parties[sl]; if (!kn || !p) continue;
    for (const L of W.lords) { const q = kn[L.id]; if (q && !L.dead && Math.hypot(L.x - p.x, L.z - p.z) < VIS_R * (pk(p.slot, 'izci') ? 1.5 : 1)) { q[1] = W.day || 0; q[2] = L.inS ? L.inS - 1 : nearPlace(L.x, L.z); } }
  }
}
function knLoad(ps, lords) { // eski kayıt: ilişkin sıfırdan farklı olan herkesle tanışılmış sayılır
  ps.kn = {}; for (const id in ps.lr || {}) { const r = Math.abs(ps.lr[id]); if (r && (isKingId(+id) || lords.some(l => l.id === +id))) ps.kn[id] = [r >= 60 ? KN_3 : r >= 30 ? KN_2 : 1, 0, -1]; }
}

// ---- Görünüş: teçhizat ve kan ----
const lookOf = slot => { const e = PL(slot).eq || {}, t = k => Math.min(3, +String(e[k] || '').slice(1) || 0) / 3; return t('a') * 0.4 + t('h') * 0.2 + t('w') * 0.2 + t('k') * 0.1 + t('b') * 0.1; };
const lookTxt = slot => { const v = lookOf(slot); return v >= 0.8 ? 'Soylu gibi' : v >= 0.5 ? 'Gösterişli' : v >= 0.2 ? 'Derli toplu' : 'Sade'; };
const bloody = slot => (PL(slot).bl || 0) > (worldState.day || 0);
const washRow = (sl, row, bt) => bloody(sl) ? row('⛲ Yıkan, üstünü temizle', 'Üstün başın kan içinde: soylular soğuk davranır, haydutlar çekinir.', bt(`Yıkan (${WASH_COST}🪙)`, 'wash', 1, 'btn xs primary')) : '';

// ---- İkna ----
// Sözün ağırlığı: huyuna uyan yol, teçhizat, ün, üstündeki kan
function wayScore(slot, id, way) {
  const H = huyOf(id), g = way === 'g';
  return (way === H.ev ? 0.3 : way === H.no ? -0.25 : -0.05) + (lookOf(slot) - 0.3) * 0.2 + (bloody(slot) ? g ? 0.1 : -0.1 : 0) + Math.min(0.08, clanRen() / 2000);
}
const wayOk = w => Object.hasOwn(WAYS, w);
function wayRoll(slot, id, way, base) { const ok = Math.random() < clamp(base + wayScore(slot, id, way), 0.05, 0.95); return [ok, waySay(slot, id, way, ok)]; }
function waySay(slot, id, way, ok) { // karşı tarafın tepkisi huyunu ele verir
  const H = huyOf(id); knAdd(slot, id, 2);
  return ok ? way === H.ev ? H.ok : 'Peki. Bu seferlik sözünü dinleyeceğim.' : way === H.no ? H.ko : 'Güzel konuştun, ama beni ikna etmedin.';
}
const winBase = (slot, L) => 0.5 + clamp((lrel(slot, L.id) - winNeed(slot, L)) / 150, 0, 0.2) + (L.k < 0 ? 0.15 : 0);
const ikBase = (slot, id, what) => { const L = lordById(id); return what === 'join' ? joinChance(slot, L) + 0.1 : what === 'win1' || what === 'win2' ? winBase(slot, L) : what === 'yield' ? 0.45 : what === 'kus' ? 0.5 + clamp(lrel(slot, id) / 200, -0.1, 0.2) : 0.5 + kingOpinion(slot, id - 100) / 200; };
const ikWait = (slot, id) => talkCd(slot, 'I' + id) > 0;
const IK_ASK = {
  win1: 'Kralımı bırakmak kolay iş değil. Beni neden yanında istiyorsun?', win2: 'Toprağımı sancağının altına koymam için bir sebep söyle.', join: 'Yeminimi bozmam için iyi bir sebebin olmalı.',
  kus: 'Onunla neden barışayım? Bana bir sebep söyle.', // 2.0.0
  yield: 'Kapıları açmam için bir sebep söyle.', fief: 'Bir kale istiyorsun, ama hizmetin az. Neden vereyim?', swear: 'Bana karşı kusurun var. Yeminine neden inanayım?', neg: 'Konuş bakalım. Kılıcımı neden indireyim?'
};
// Karşı tarafın sorusu: şans yazmaz, sözünün ağırlığı cevabından sezilir
function ikText(ms, id, what, base) {
  const v = knLvl(ms, id), b = base + (lookOf(ms) - 0.3) * 0.2 - (bloody(ms) ? 0.1 : 0), L = lordById(id);
  const q = L && L.k < 0 && what === 'win1' ? 'Kimsenin adamı değilim. Neden senin adamın olayım?' : IK_ASK[what];
  return `“${bloody(ms) ? 'Üstün başın kan içinde… ' : ''}${q} ${b >= 0.62 ? 'Sözünün bende ağırlığı var.' : b >= 0.4 ? 'Dinliyorum, ama kolay ikna olmam.' : 'Kısa kes; pek umudum yok.'}”`
    + (v >= 3 ? `\n🤝 Onu iyi tanıyorsun: ${huyAd(id)}. Etkili yol: ${WAYS[huyOf(id).ev][1].toLocaleLowerCase('tr')}.` : v === 2 ? `\n🤝 Onun için derler ki: ${huyOf(id).ip}` : '\n🤝 Onu henüz iyi tanımıyorsun; doğru yolu sezmen gerek.');
}
const ikBtns = what => Object.keys(WAYS).map(w => [`${WAYS[w][0]} ${WAYS[w][1]}`, `ik:${what}:${w}`, false]);
const ikFail = (slot, id, r, say) => { setTalkCd(slot, 'I' + id, DAY_SEC * 4); addRel(slot, id, -2); say(`${whoAd(id)}: “${r}”\n(ikna olmadı, ilişki −2; 4 gün sonra yine deneyebilirsin)`); };
// ev sahibinde: 'ik:iş:yol' (lord konuşması)
function ikLord(slot, L, a, say) {
  const [, what, way] = a.split(':'); if (!wayOk(way)) return;
  if (what === 'kus') return zyBaris(slot, L, way, say); // 2.0.0
  if (what === 'yield') return hostileLord(L, slot) && askYield(slot, L, say, way);
  if ((what !== 'win1' && what !== 'win2') || hostileLord(L, slot) && L.k >= 0 && !worldState.realm) return;
  const land = what === 'win2', e = winErr(slot, L, land); if (e) return say(`${L.n}: “${dnr(e)}”`);
  if (ikWait(slot, L.id)) return say(`${L.n}: “Cevabımı verdim. Birkaç gün sonra yine konuşuruz.”`);
  const [ok, r] = wayRoll(slot, L.id, way, winBase(slot, L)); if (!ok) return ikFail(slot, L.id, r, say);
  lordWin(slot, L, land, m => say(`“${r}”\n${m}`));
}
function ikKing(slot, k, a, say) {
  const [, what, way] = a.split(':'), ps = PL(slot), op = kingOpinion(slot, k), id = KING_ID(k); if (!wayOk(way)) return;
  if (ikWait(slot, id)) return say(`${KINGS[k].n}: “Bugün bu konuyu kapattık.”`);
  if (!(what === 'fief' ? fiefSoft(slot, k) : what === 'swear' && !ps.sworn && swearSoft(slot, k))) return;
  const [ok, r] = wayRoll(slot, id, way, 0.5 + op / 200); if (!ok) return ikFail(slot, id, r, say);
  talkKing(slot, k, what, m => say(`“${r}”\n${m}`), 1);
}
// Kralın gönlü biraz eksikse söz açığı kapatır
const fiefSoft = (slot, k) => { const op = kingOpinion(slot, k); return PL(slot).sworn === k && op >= 0 && op < 15 && clanRen() >= FIEF_RENOWN && !fiefsOf(slot).some(f => f.type !== 'village'); };
const swearSoft = (slot, k) => { const op = kingOpinion(slot, k); return op < 0 && op >= -25 && clanRen() >= VASSAL_RENOWN; };

// ---- Biten görevi bildirme (lord ve kral görevleri): yüz yüze ya da haberciyle ----
const tRep = t => (t.gk === 'L' || t.gk === 'K') && ['bandit', 'lord', 'ver', 'cas', 'kur'].includes(t.ty);
const tRepOk = (slot, t) => { if (t.gk === 'K') return !!kingSeat(t.giver) && !hostileToPlayer(t.giver, slot); const L = lordById(t.giver); return !!L && !L.pr && !hostileLord(L, slot); };
const tGiver = t => t.gk === 'K' ? KING_ID(t.giver) : t.giver;
function tReport(slot, id, say, hb) {
  const t = PL(slot).task; if (!t || !t.dn || tGiver(t) !== id) return;
  const g = t.gold; completeTask(slot, 1); knAdd(slot, id, 3); say(`${whoAd(id)}: “${hb ? 'Haberin bana ulaştı.' : 'Haberi senden duymak güzel.'} İyi iş çıkardın; bu senin hakkın.”\n(+${g}🪙, +4 ün, ilişki +12)`);
}

// Görevler ekranında biten görev: ödülün nasıl alınacağı ve haberci düğmesi (1.96.0)
function tdQuest(ms, t) {
  const id = tGiver(t), h = (PL(ms).hb || []).find(q => q.to === id), q = knOf(ms, id), S = q && SETTLEMENTS.find(s => s.id === q[2]), e = h ? '' : hbErr(ms, id, 'gor'), w = hbWay(ms, id);
  return ['td' + id + (h ? 'h' : ''), `✅ Görev bitti (${t.gn})`, `<b>Ödülü almak için yanına git veya haberci gönder.</b><br>${cap1(taskText({ ...t, dn: 0 }, 1))}: tamamlandı. Ödül: ${t.gold}🪙${S ? `<br>Son görüldüğü yer: ${yerBag(S)}` : ''}<br>`
    + (h ? `✉️ Habercin yolda (${Math.max(1, h.d - (worldState.day || 0))} gün)` : `<button class="btn xs primary" style="margin-top:6px" data-tdhb="${id}"${e ? ` data-no="${e}"` : ''}>✉️ Haberci gönder (${w.c}🪙 · ${w.d} gün)</button>`)];
}

// ---- Haberci ----
const hbPos = id => { if (isKingId(id)) return kingSeat(id - 100); const L = lordById(id); return L && !L.dead && !L.pr ? L : null; };
function hbWay(slot, id) { const t = hbPos(id), p = worldState.parties[slot], d = t && p ? Math.hypot(t.x - p.x, t.z - p.z) : 0; return { d: clamp(Math.ceil(d / 500), 1, 4), c: clamp(Math.round((8 + d / 55) / 5) * 5, 10, 40) }; }
function hbErr(slot, id, a) { // '' = yollanabilir
  const ps = PL(slot), k = isKingId(id) ? id - 100 : 0, L = k ? null : lordById(id), out = ps.hb || [];
  if (!knLvl(slot, id)) return 'Önce onunla tanışmalısın.';
  if (!k && (!L || isNemesis(L))) return 'Ona haberci gönderilmez.';
  if (!hbPos(id)) return L && L.pr ? 'Esir düşmüş; haberci ona ulaşamaz.' : L ? 'Ordusu dağılmış; nerede olduğu bilinmiyor.' : 'Tahtı düşmüş; haberci onu bulamaz.';
  if (out.some(h => h.to === id)) return 'Ona giden bir habercin zaten yolda.';
  if (out.length >= HB_MAX) return `Aynı anda en çok ${HB_MAX} habercin yolda olabilir.`;
  const { c } = hbWay(slot, id), g = c + (a === 'hed' ? k ? HB_KGIFT : HB_GIFT : 0); if (ps.gold < g) return `${g}🪙 gerekir.`;
  if ((a === 'sel' || a === 'hed') && talkCd(slot, 'G' + id) > 0) return `Az önce haber yolladın; ${gunTxt(talkCd(slot, 'G' + id))} bekle.`;
  if (a === 'dav' && (k || L.inv)) return 'Zaten çağrıldı.';
  if (a === 'gor') return ps.task && ps.task.dn && tGiver(ps.task) === id ? '' : 'Bildirecek biten görevin yok.';
  if (a === 'bar') return !k || !worldState.kw[k] ? 'Savaşta değilsiniz.' : ps.sworn ? 'Bir krala yeminlisin; barışa o karar verir.' : '';
  return '';
}
function hbActs(ms, id) { // Tanınan Karakterler sayfasındaki düğmeler
  const ps = PL(ms), k = isKingId(id) ? id - 100 : 0, L = lordById(id), out = [];
  if (ps.task && ps.task.dn && tGiver(ps.task) === id) out.push(['✅ Görevin bittiğini bildir', 'gor', 'btn xs primary']);
  if (k && worldState.kw[k] && !ps.sworn) out.push(['🕊️ Barış teklif et', 'bar', 'btn xs primary']);
  out.push(['👋 Selam yolla', 'sel', 'btn xs'], [`🎁 Hediye yolla (+${k ? HB_KGIFT : HB_GIFT}🪙)`, 'hed', 'btn xs']);
  if (!k && L && !hostileLord(L, ms)) out.push(['🐎 Yanına çağır', 'dav', 'btn xs']);
  return out;
}
function hbSend(slot, id, a, note) {
  if (!['sel', 'hed', 'dav', 'gor', 'bar'].includes(a)) return;
  const e = hbErr(slot, id, a); if (e) return note(`✉️ ${e}`);
  const ps = PL(slot), { d, c } = hbWay(slot, id); ps.gold -= c + (a === 'hed' ? isKingId(id) ? HB_KGIFT : HB_GIFT : 0);
  if (a === 'sel' || a === 'hed') setTalkCd(slot, 'G' + id, DAY_SEC * 5);
  ps.hb = [...(ps.hb || []), { to: id, a, d: (worldState.day || 0) + d }];
  note(`✉️ Habercin yola çıktı. ${d} gün sonra ${whoAd(id)} haberini alacak.`);
}
function hbDay() { // her gün: varan haberciler
  const d = worldState.day || 0;
  for (const sl of activeSlots()) {
    const ps = PL(sl), hb = ps.hb || []; if (!hb.length) continue;
    ps.hb = hb.filter(h => h.d > d); for (const h of hb) if (h.d <= d) hbArrive(sl, h);
  }
}
function hbArrive(slot, h) {
  const ps = PL(slot), W = worldState, id = h.to, k = isKingId(id) ? id - 100 : 0, L = k ? null : lordById(id), ad = whoAd(id);
  const rep = m => { const o = { ...(ps.hbm || {}) }; delete o[id]; const ks = Object.keys(o); if (ks.length > 7) delete o[ks[0]]; ps.hbm = { ...o, [id]: m }; ev(['k', `✉️ ${names[slot]}: habercin döndü. ${ad || 'Alıcı'}: ${m}`]); };
  if (!hbPos(id)) { // yoldayken dağıldı ya da esir düştü
    if (h.a === 'hed') ps.gold += k ? HB_KGIFT : HB_GIFT; return rep('haberci onu bulamadan geri geldi.');
  }
  const S = hbPos(id), yer = SETTLEMENTS.find(s => s.id === (L ? L.inS ? L.inS - 1 : nearPlace(L.x, L.z) : S.id)), kiz = lrel(slot, id) < -20;
  knAdd(slot, id, h.a === 'hed' ? 1 : 0);
  if (h.a === 'sel') { if (kiz) return rep('“Selamı sende kalsın.”'); addRel(slot, id, 1); return rep(`“Selamını aldım. ${k ? 'Sarayımın kapısını bilirsin.' : `Şimdi ${yerAd(yer)} ${L.inS ? 'içindeyim' : 'yakınındayım'}.`}” (ilişki +1)`); }
  if (h.a === 'hed') {
    if (k) { addRel(slot, id, 4); if (W.ktr) W.ktr[k] = (W.ktr[k] || 0) + HB_KGIFT; if (W.realm) addTrust(k, 2); return rep('“Armağanın hazineme ulaştı. Bunu unutmam.” (ilişki +4)'); }
    lordEco(L).g += HB_GIFT; addRel(slot, id, 2); return rep('“Hediyeni aldım. Sağ olasın.” (ilişki +2)');
  }
  if (h.a === 'gor') { const t = ps.task; return t && t.dn && tGiver(t) === id ? tReport(slot, id, m => rep(m.slice(m.indexOf('“')).replace('\n', ' ')), 1) : rep('“Hangi iş? Bu mesele kapandı.”'); }
  if (h.a === 'dav') {
    if (hostileLord(L, slot) || lrel(slot, id) < 0 && L.k !== 0) return rep('“Seninle görüşecek bir işim yok.”');
    if (L.sfr || L.army || ['siege', 'raid', 'march', 'flee', 'chase'].includes(L.st)) return rep('“Şu an seferdeyim. Dönünce konuşuruz.”');
    L.inv = { o: slot, t: DAY_SEC * 8 }; return rep('“Atımı hazırlatıyorum; yanına geliyorum.”');
  }
  if (h.a === 'bar') {
    if (!W.kw[k]) return rep('“Zaten savaşta değiliz.”');
    if (ps.sworn) return rep('“Bir krala yeminlisin; ben hükümdarınla konuşurum.”');
    if (W.realm) {
      const T = peaceTerms(k).filter(t => t.ok), t = T.find(q => q.id !== 'trib'); W.dipCd[k] = 0;
      if (t) { rep('“Kılıçları indirelim.”'); return handleDip(slot, 'peace', k, t.id); }
      if (T[0]) { offerEv(slot, { ty: 'brs', k, g: -T[0].g }); return rep(`“Barış istiyorsan ${-T[0].g} dinar öde.”`); }
      return rep('“Barış yok!”');
    }
    const g = Math.round(clamp(200 - Math.min(0, kingOpinion(slot, k)) * 6, 200, 600) * (kPers(k) === 'savasci' ? 1.25 : kPers(k) === 'tuccar' ? 0.8 : 1) / 10) * 10;
    offerEv(slot, { ty: 'brs', k, g }); return rep(`“${g} dinar öde, geçmişi unutayım.”`);
  }
}
// Oyuncuyla bir krallık arasındaki savaşı bitirir (diplomasi ekranı ve haberci)
function endWarPl(k, txt) {
  const W = worldState; padKingdomArrays(W);
  W.kw[k] = 0; W.wars[k] = 0; W.offer[k] = 0; W.truce[k] = TRUCE_DAYS * DAY_SEC; { const T = tenOf(0, k); T.v = 0; T.c = {}; T.q = 0; }
  for (const L of W.lords) if (L.k === k && (L.st === 'siege' || L.st === 'march')) { const t = SETTLEMENTS.find(q => q.id === L.tgt); if (t && t.owner === 0) { L.st = 'idle'; L.cd = 30; } }
  for (const q of SETTLEMENTS) if (q.owner === 0 && q.bs && (lordById(q.bs) || {}).k === k) q.bs = 0;
  wnews(`🕊️ ${KINGDOMS[0].n} ile ${KINGDOMS[k].n} barış imzaladı: ${txt}. ${TRUCE_DAYS} gün ateşkes var.`, 1);
}
function brsView(ms, o) {
  return { title: '✉️ Habercin', role: `${KINGDOMS[o.k].n} · barış`, text: `“${KINGS[o.k].n} seni dinledi, efendim. ${o.g} dinar ödersen savaş biter; ${TRUCE_DAYS} gün kimse kimseye saldırmaz.”`,
    btn: [[`🕊️ Öde (${o.g})`, 'yes', false, 'btn primary', PL(ms).gold < o.g ? { no: '“Kesende o kadar altın yok, efendim.”' } : null], ['✖️ Kabul etme', 'no', false]] };
}
function brsTalk(slot, o, a, say) {
  const ps = PL(slot); if (a !== 'yes') return say('Haberci: “Öyleyse savaş sürüyor.”');
  if (!worldState.kw[o.k]) return say('Haberci: “Savaş zaten bitmiş.”');
  if (ps.sworn) return say('Haberci: “Artık bir krala yeminlisin; barışa o karar verir.”'); if (ps.gold < o.g) return say('Haberci: “Kesen yetmiyor.”');
  ps.gold -= o.g; if (worldState.ktr) worldState.ktr[o.k] = (worldState.ktr[o.k] || 0) + o.g;
  endWarPl(o.k, `${o.g}🪙 ödendi`); say('Haberci: “Barış sağlandı. Yollar artık daha güvenli.”');
}
// ---- Davet edilen lord yanına gelir ----
function stepInv(L, dt) {
  const I = L.inv, sl = I.o, p = worldState.parties[sl]; I.t -= dt;
  if (I.t <= 0 || L.army || L.sfr || L.pr || !p || hostileLord(L, sl) || PL(sl).captive > 0) { L.inv = 0; if (L.st === 'inv') { L.st = 'idle'; L.think = 0.5; } return false; }
  L.st = 'inv'; L.inS = 0; L.tgt = -1; L.tgtL = 0; L.calm = Math.max(L.calm || 0, 2); L.power = calcRosterPower(L.roster, 75);
  const dx = p.x - L.x, dz = p.z - L.z, d = Math.hypot(dx, dz);
  if (d > (I.a ? 9 : 5)) { const [wx, wz] = navTarget(L, p.x, p.z, dt); navStep(L, wx, wz, 13 * terrainSpeed(L.x, L.z, 0.9) * dt); if (d > 1) L.yaw = Math.atan2(wx - L.x, wz - L.z); }
  else if (!I.a) { I.a = 1; I.t = DAY_SEC * 1.5; offerEv(sl, { ty: 'dvt', lid: L.id }); ev(['k', `🐎 ${L.n}, ${names[sl]} çağırınca geldi.`]); }
  return true;
}
let dvtShown = -1;
function dvtPrompt(o) { // gelen lordla konuşma kendiliğinden açılır
  if (dvtShown === o.id || document.querySelector('.screen:not(.hidden)')) return;
  dvtShown = o.id; const L = lordById(o.lid); talkSend('E', o.id, 'seen'); if (L && !L.dead) openTalk('L', L.id);
}
const talkSend = (kd, id, a) => { if (mode === 'client') send({ t: 'talk', kd, id, a }); else handleTalk(0, kd, id, a); };

// ---- Ansiklopedi: Tanınan Karakterler ----
let knOpen = '';
function knHtml(ms) {
  const ps = PL(ms), W = worldState, d = W.day || 0, kn = ps.kn || {}, rc = r => `<b class="${r < 0 ? 'neg' : 'pos'}">${r > 0 ? '+' : ''}${r}</b>`;
  const row = (id, head, right, det) => `<div class="list-row kn-r${String(id) === knOpen ? ' open' : ''}" data-kn="${id}"><div class="rh"><b>${head}</b><span style="font-size:11.5px">${right}</span></div><div class="det">${det}</div></div>`;
  const seen = q => { const s = q && SETTLEMENTS.find(x => x.id === q[2]); return s ? `${yerBag(s)} ${q[1] >= d ? '(bugün)' : `(${d - q[1]} gün önce)`}` : 'bilinmiyor'; };
  const HB = { sel: 'selam', hed: 'hediye', dav: 'davet', gor: 'görev haberi', bar: 'barış teklifi' };
  const det = id => {
    const way = hbWay(ms, id), e0 = hbErr(ms, id, 'x'), m = (ps.hbm || {})[id], v = knLvl(ms, id);
    let h = `Kişilik: ${huyLine(ms, id)}${v >= 3 ? `<br>Etkili ikna yolu: <b>${WAYS[huyOf(id).ev].join(' ')}</b>` : ''}<br>Son görüldüğü yer: ${isKingId(id) ? (kingSeat(id - 100) ? yerBag(kingSeat(id - 100)) + ' (sarayı)' : 'bilinmiyor') : seen(kn[id])}`;
    if (m) h += `<br>Son cevabı: ${m}`;
    const onWay = (ps.hb || []).find(q => q.to === id);
    if (onWay) return h + `<div class="kn-h">✉️ Habercin yolda: ${HB[onWay.a]} (${Math.max(1, onWay.d - d)} gün)</div>`;
    if (e0) return h + `<div class="kn-h g">✉️ ${e0}</div>`;
    return h + `<div class="kn-h">✉️ Haberci ${way.d} günde varır, ücreti ${way.c}🪙</div><div class="kn-b">` + hbActs(ms, id).map(([l, a, c]) => { const e = hbErr(ms, id, a); return `<button class="${c}" data-hb="${id}:${a}"${e ? ` data-no="${e}"` : ''}>${l}</button>`; }).join('') + '</div>';
  };
  const lv = id => { const v = knLvl(ms, id); return `${'●'.repeat(v)}${'○'.repeat(3 - v)} ${KN_AD[v]}`; };
  let h = '<div class="tp-note" style="margin:0 0 6px">Konuştukça, birlikte savaştıkça ve görevini yaptıkça onları daha iyi tanırsın. Görev alma, evlilik, yemin ve taraf değiştirme yalnız yüz yüze yapılır.</div>';
  const ks = AI_KS.filter(k => kn[KING_ID(k)]);
  if (ks.length) h += '<div class="sec-h">👑 Krallar</div>' + ks.map(k => row(KING_ID(k), `<span style="color:${txCol(ownerCol(k))}">👑 ${KINGS[k].n}</span>`, `${lv(KING_ID(k))} · ${rc(kingOpinion(ms, k))}`, `${KINGDOMS[k].n} hükümdarı${hostileToPlayer(k, ms) ? ' · <span class="neg">düşman</span>' : ''}<br>` + det(KING_ID(k)))).join('');
  const ls = W.lords.filter(L => !L.cu && knLvl(ms, L.id)).sort((a, b) => knLvl(ms, b.id) - knLvl(ms, a.id) || Math.abs(lrel(ms, b.id)) - Math.abs(lrel(ms, a.id)) || a.n.localeCompare(b.n, 'tr'));
  h += `<div class="sec-h">🛡️ Lordlar (${ls.length})</div>`;
  h += ls.length ? ls.map(L => row(L.id, `<span style="color:${txCol(ownerCol(L.k))}">🛡️ ${L.n}</span>`, `${lv(L.id)} · ${rc(lrel(ms, L.id))}`, `${L.k < 0 ? 'Bağımsız lord' : KINGDOMS[L.k].n}${hostileLord(L, ms) ? ' · <span class="neg">düşman</span>' : ''}<br>` + det(L.id))).join('') : '<div class="list-row" style="opacity:.75">Henüz hiçbir lordla tanışmadın. Haritada bir lorda dokun ya da içinde lord olan bir kaleye git ve konuş.</div>';
  const mine = cmpAll(ms).map(c => c.i), cs = NPC_DEFS.map((_, i) => i).filter(i => mine.includes(i) || kn['c' + i]);
  if (cs.length) h += '<div class="sec-h">🧭 Yoldaşlar</div>' + cs.map(i => {
    const D = npcDef(i), my = mine.includes(i), S = SETTLEMENTS.find(x => x.id === (kn['c' + i] || [])[2]);
    return row('c' + i, `${D.P.ic} ${D.n}`, `${D.P.n} · ${my ? 'yanında' : cmpIsLord(i) ? 'lord oldu' : 'tanıştın'}`, `${cmpEffTxt(D)}${huyKisa(i) ? '<br>' + huyKisa(i) : ''}<br><i>“${D.bio}”</i>${my || cmpIsLord(i) ? '' : `<br>Son görüldüğü yer: ${S ? yerBag(S) + ' hanı' : 'bilinmiyor'}`}`);
  }).join('');
  return h;
}
function knBind(box) {
  box.querySelectorAll('.kn-r').forEach(r => r.querySelector('.rh').onclick = () => { const o = r.classList.toggle('open'); knOpen = o ? r.dataset.kn : ''; });
  box.querySelectorAll('[data-hb]').forEach(b => b.onclick = () => {
    if (b.dataset.no) return showToast('✉️ ' + b.dataset.no);
    const [id, a] = b.dataset.hb.split(':'); talkSend('B', +id, a); setTimeout(() => { if (encyTab === 'A' && !$('encyModal').classList.contains('hidden')) renderEncy(); }, mode === 'client' ? 900 : 80);
  });
}
