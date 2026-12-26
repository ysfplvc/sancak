// ---------- 1.98.0: YETENEK DALLARI ----------
// Altı özelliğin her birinde 4., 7. ve 10. puanda iki daldan biri seçilir; seçim değişmez. Kayıtta: ps.pk = { guc4: 1 ya da 2, ... }
// Etkiler oyunun ilgili yerinde pk(slot, 'anahtar') ile sorulur. Yapay zekâ ortağının (tek kişilikte 2. sıra) dalı olmaz.
const PK_LV = [4, 7, 10];
const PERKS = { // özellik: [4. puan, 7. puan, 10. puan], her biri iki seçenek: [anahtar, ad, açıklama]
  guc: [
    [['agir', 'Ağır kol', 'Vuruşunu bloklayan düşmanın savunması ikinci vuruşta kırılır.'], ['cevik', 'Çevik bilek', 'Bir vuruşu blokladıktan sonra 1,5 saniye boyunca %50 hızlı vurursun.']],
    [['nefes', 'Geniş nefes', 'Dayanıklılığın 100 yerine 120 olur.'], ['sars', 'Sarsılmaz', 'Hafif darbeler seni sendeletmez, vuruşunu da kesmez.']],
    [['kapi', 'Kapı kıran', 'Kale kapılarına ve demir parmaklıklara iki kat hasar verirsin.'], ['son', 'Son nefes', 'Her savaşta bir kez, seni düşürecek darbeden canının dörtte biriyle kurtulursun.']]],
  bin: [
    [['islik', 'Islık', 'Yayayken AT düğmesine basınca atın uzaktan yanına koşar.'], ['uzunyol', 'Uzun yol', 'Birliğin haritada hızlanır: hepsi atlıysa %20, yarısı atlıysa %10.']],
    [['kargi', 'Kargı ustası', 'At üstünde tam hızla vurduğun darbe %20, atının çarpması %40 ağırlaşır.'], ['atok', 'At okçusu', 'At üstünde yayı çabuk gerersin, kolun titremez, okun %20 ağır vurur.']],
    [['zirhli', 'Zırhlı binek', 'Atın savaşta yarı hasar alır.'], ['akinci', 'Akıncı beyi', 'Atlı askerlerin savaşta %15 hızlı koşar.']]],
  ok: [
    [['sadak', 'Dolu sadak', 'Savaşa 10 ok fazlayla girersin.'], ['keskin', 'Keskin göz', 'Yayı gerince uzağı çok daha yakından görürsün.']],
    [['delen', 'Zırh delen', 'Oklarına karşı düşman zırhının yalnız yarısı sayılır.'], ['hizliel', 'Hızlı el', 'Yayını ve arbaletini üçte bir daha çabuk kurarsın.']],
    [['usta', 'Usta nişancı', 'Okla yaptığın baş vuruşları %40 ağırlaşır.'], ['okcubasi', 'Okçubaşı', 'Okçu askerlerinin okları yarı yarıya az şaşar.']]],
  lid: [
    [['sofra', 'Kalabalık sofra', 'Birliğine 8 asker fazla sığar.'], ['duzen', 'Sıkı düzen', 'Morali düşüren olaylar yarı etki eder; askerlerin savaşta daha geç bozulur.']],
    [['talim', 'Talimci', 'Askerlerin savaşlarda %40 fazla deneyim kazanır.'], ['comert', 'Cömert bey', 'Birliğinin maaşı %10 azalır.']],
    [['sefer', 'Sefer beyi', 'Orduna lord çağırmak %40 az nüfuz ister.'], ['ruh', 'Sancak ruhu', 'Savaşta 12 adım yakınındaki askerlerin kaçmaz.']]],
  tic: [
    [['pazar', 'Pazarlıkçı', 'Sattığın mal, yiyecek ve eşya %15 fazla para getirir.'], ['yoldostu', 'Yol dostu', 'Kervanına kurulan her beş pusudan üçü boşa çıkar.']],
    [['ambar', 'Dolu ambar', 'Birliğinin yük sınırı %25 artar.'], ['esnaf', 'Esnaf başı', 'İşletmelerinin geliri %15 artar.']],
    [['multezim', 'Mültezim', 'Tımarlarının, kalelerinin ve köylerinin geliri %10 artar.'], ['yapi', 'Yapı ustası', 'Yerleşkelerindeki yapılar %20 ucuza çıkar.']]],
  tak: [
    [['izci', 'İzci', 'Haritada %50 uzağı görürsün; orduların kaç piyade, okçu ve atlısı olduğu yazılır.'], ['orman', 'Orman yolu', 'Ormanda birliğin yavaşlamaz.']],
    [['pusucu', 'Pusucu', 'Düşman savaşa daha düşük moralle girer.'], ['cekilis', 'Düzenli çekiliş', 'Çekilirken ve asker bırakıp kaçarken çok daha az kayıp verirsin.']],
    [['kusatmaci', 'Kuşatmacı', 'Kuşatma araçların %50 daha hızlı yapılır.'], ['kalebeyi', 'Kale beyi', 'Savunduğun yerin ve kendi kalelerinin garnizonu %20 güçlenir.']]]
};
const PK_AT = {}; // anahtar -> [yuva, seçenek]
for (const t in PERKS) PERKS[t].forEach((c, i) => c.forEach((o, j) => { PK_AT[o[0]] = [t + PK_LV[i], j + 1]; }));
function pk(slot, key) {
  if ((slot !== 0 && slot !== 1) || (slot === 1 && mode === 'solo')) return false;
  const p = worldState.pl[slot], q = PK_AT[key]; return !!(p && p.pk && p.pk[q[0]] === q[1]);
}
// Yerin garnizonunu etkileyen dal: tımarda sahibinin, Sancak yerinde iki oyuncudan birinin
const pkYer = (s, key) => s.fief ? pk(s.fief - 1, key) : s.owner === 0 && (pk(0, key) || pk(1, key));
const pkSaha = key => units.some(u => u.player >= 0 && pk(u.player, key)); // savaştaki komutanlardan birinde var mı
// Bekleyen seçimler (eski kayıtta yüksek özellikler de burada çıkar)
function pkWait(slot) {
  const ps = worldState.pl[slot], L = []; if (!ps || !ps.tr || (slot === 1 && mode === 'solo')) return L;
  for (const t of TRAITS) PK_LV.forEach((l, i) => { if (ps.tr[t.k] >= l && !(ps.pk || {})[t.k + l]) L.push([t.k, i]); });
  return L;
}
function pkAct(slot, a) { // 'guc4_1'
  const [y, n] = a.split('_'), m = /^([a-z]+)(4|7|10)$/.exec(y), ps = PL(slot); if (!m || !PERKS[m[1]] || !(+n === 1 || +n === 2)) return;
  if (ps.tr[m[1]] < +m[2] || (ps.pk || {})[y]) return;
  ps.pk = { ...(ps.pk || {}), [y]: +n }; const p = worldState.parties[slot]; if (p) p.cap = partyCap(slot);
  ev(['k', `⭐ ${names[slot]}: ${PERKS[m[1]][PK_LV.indexOf(+m[2])][+n - 1][1]} yeteneğini seçti.`]);
}
// ---- Etki yardımcıları ----
const staMax = u => u.player >= 0 && pk(u.player, 'nefes') ? 120 : 100;
const pkMor = (slot, d) => d < 0 && pk(slot, 'duzen') ? -Math.floor(-d / 2 + Math.random()) : d; // birliğin moral kaybı
const visR = () => VIS_R * (pk(mySlot(), 'izci') ? 1.5 : 1);
const sellMul = slot => pk(slot, 'pazar') ? 1.15 : 1;
const kompOf = r => { const n = [0, 0, 0]; for (const k in r) if (r[k] > 0 && TROOP_TYPES[k]) n[TROOP_TYPES[k].branch === 'cav' ? 2 : TROOP_TYPES[k].branch === 'rng' ? 1 : 0] += r[k]; return n; };
const kompSnap = r => mode === 'host' && pk(1, 'izci') ? kompOf(r || {}) : 0; // misafire yalnız izciyse gider
function izciTxt(o) { // harita etiketine eklenen satır
  if (!pk(mySlot(), 'izci')) return ''; const n = mode === 'client' ? o.kmp : kompOf(o.roster || {}); if (!n || !(n[0] + n[1] + n[2])) return '';
  return `<br><small>${[['🛡️', n[0]], ['🏹', n[1]], ['🐎', n[2]]].filter(q => q[1]).map(q => q[0] + ' ' + q[1]).join(' · ')}</small>`;
}
// Haritada birliğin yolu: orman ve atlı oranı
function yolMul(p) {
  let m = pk(p.slot, 'orman') && inForest(p.x, p.z) && !atFord(p.x, p.z) ? seasonSpd() : terrainSpeed(p.x, p.z);
  if (pk(p.slot, 'uzunyol')) { let n = 0, c = 0; for (const k of ALL_TROOP_KEYS) { const q = p.roster[k] || 0; n += q; if (TROOP_TYPES[k].branch === 'cav') c += q; } m *= 1 + 0.2 * (n ? c / n : 1); }
  return m;
}
// Savaş başında ve yedek geldiğinde: birliğin askerlerine işleyen dallar
function pkField() {
  for (const u of units) if (u.team === 0 && u.player < 0 && !u.al && !u.gar && !u.cmp && !u.pkd && u.mounted && pk(u.owner, 'akinci')) { u.pkd = 1; u.moveSpd = (u.moveSpd || 9.4) * 1.15; }
}
function pkGar(u, slot) { if (pk(slot, 'kalebeyi')) { u.hp = u.max = Math.round(u.max * 1.2); u.baseDmg = Math.round(u.baseDmg * 1.2); } }
// Islık: atı komutanın yanına koşturur
function islikCal(u) {
  const say = t => { if (u.player === 0 && mode !== 'client') showToast(t); else ev(['k', t]); };
  const L = horses.filter(h => !h.dead && !h.rider && h.team === u.team); if (!L.length) return say('🐎 Islığına gelecek at kalmadı.');
  const uz = h => Math.hypot(h.x - u.x, h.z - u.z), h = L.find(q => q.id === u.myH) || L.sort((a, b) => uz(a) - uz(b))[0];
  u.isl = h.id; say('🐎 Islık çaldın, atın geliyor!');
}
function islikStep(u, dt) {
  const h = hb(u.isl); if (!h || h.dead || h.rider || u.mounted) { if (h && !h.rider) h.speed = 0; u.isl = 0; return; }
  const dx = u.x - h.x, dz = u.z - h.z, d = Math.hypot(dx, dz); if (d < 2.2) { h.speed = 0; u.isl = 0; return; }
  h.yaw = turnTo(h.yaw, Math.atan2(dx, dz), 6 * dt); h.speed = Math.min(11, (h.speed || 0) + 9 * dt); const st = Math.min(d - 2, h.speed * dt); h.x += dx / d * st; h.z += dz / d * st;
}
// Son nefes: öldürücü darbe bir kez geri çevrilir, bir an dokunulmaz kalır
function sonNefes(t) {
  if (!(t.player >= 0) || t.arena || t.snU || t.dead || !pk(t.player, 'son')) return false;
  t.snU = 1; t.snT = 1.5; t.hp = Math.round(t.max * 0.25); ev(['k', `🔥 ${names[t.player]} son nefesiyle ayakta kaldı!`]); return true;
}

// ---- Seçim penceresi ----
let pkUI = null, pkKey = '';
function pkOpen(t, i) {
  let m = $('pkModal');
  if (!m) { m = document.createElement('div'); m.id = 'pkModal'; m.className = 'screen hidden'; m.style.zIndex = '49'; m.innerHTML = `<div class="card wide">${X_HTML}<h2 id="pkT"></h2><p class="sub" id="pkS"></p><div class="pk-2" id="pkB"></div></div>`; document.body.appendChild(m); X_DO.pkModal = pkKapat; }
  pkUI = [t, i]; pkRender(); m.classList.remove('hidden');
}
function pkKapat() { pkUI = null; const m = $('pkModal'); if (m) m.classList.add('hidden'); }
function pkRender() {
  if (!pkUI) return; const [t, i] = pkUI, sl = mySlot(), ps = PL(sl), T = TRAITS.find(x => x.k === t), l = PK_LV[i], sec = (ps.pk || {})[t + l] || 0, ac = ps.tr[t] >= l, w = pkWait(sl).length;
  $('pkT').textContent = `${T.name} ${l}. puan`;
  $('pkS').textContent = sec ? 'Bu yeteneği seçtin.' : ac ? `Birini seç. Seçimin sonradan değişmez.${w > 1 ? ` Bekleyen seçim: ${w}` : ''}` : `${T.name} ${l} olunca ikisinden birini seçeceksin (şimdi ${ps.tr[t]}).`;
  $('pkB').innerHTML = PERKS[t][i].map((o, j) => `<div class="list-row pk-k${sec === j + 1 ? ' sec' : sec ? ' yok' : ''}"><b>${o[1]}</b><p>${o[2]}</p>${sec ? (sec === j + 1 ? '<span class="pk-v">✔ Seçildi</span>' : '') : `<button class="btn primary" data-pk="${t + l}_${j + 1}"${ac ? '' : ' disabled'}>${o[1]} seç</button>`}</div>`).join('');
}
function pkSec(a) {
  const act = 'pk_' + a, sl = mySlot(); if (mode === 'client') send({ t: 'partyAct', act }); else { handlePartyManage(0, act); saveCampaign(); }
  if (mode === 'client') PL(1).pk = { ...(PL(1).pk || {}), [a.split('_')[0]]: +a.split('_')[1] }; // ev sahibinin cevabı gelene dek
  const w = pkWait(sl); if (w.length) { pkUI = w[0]; pkRender(); } else pkKapat();
  if (!$('cmdModal').classList.contains('hidden')) renderCommander(sl);
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-pk],[data-pkac]'); if (!b || b.disabled) return; if (b.dataset.pk) pkSec(b.dataset.pk); else { const [t, i] = b.dataset.pkac.split(':'); pkOpen(t, +i); } });
// Haritadayken yeni bir seçim hakkı doğduysa (ya da eski kayıt açıldıysa) pencere bir kez kendiliğinden açılır
function pkTick(sl) {
  const w = pkWait(sl), k = w.join('|'); if (!k) { pkKey = ''; return 0; }
  if (k !== pkKey && gameState === 'world' && !worldState.pending && !editMode && !document.querySelector('.screen:not(.hidden)')) { pkKey = k; pkOpen(...w[0]); }
  return w.length;
}
// Komutan ekranında özelliğin altındaki üç basamak
const pkChips = (ps, t) => '<div class="pk-c">' + PK_LV.map((l, i) => { const s = (ps.pk || {})[t + l], ac = ps.tr[t] >= l; return `<button class="btn xs${s ? ' pk-s' : ac ? ' primary' : ' pk-x'}" data-pkac="${t}:${i}">${l} · ${s ? PERKS[t][i][s - 1][1] : ac ? 'Seç!' : 'Kilitli'}</button>`; }).join('') + '</div>';
