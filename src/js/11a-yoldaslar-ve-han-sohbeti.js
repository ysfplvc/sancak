// ---------- 1.48.0: AŞAMA 6 — YOLDAŞLAR (MESLEKLİ NPC'LER) VE HANDA SOHBET ----------
// Diyarda 30 meslekli NPC dolaşır: asker, tüccar, hekim, mühendis, soylu (1.98.0: her meslekten 6 kişi, ustalıkları 1-3; huyları 12q'da).
// Kiralanmamış NPC'ler şehir ve kale hanlarında oturur; 10 günde bir başka hana geçerler. Yer, günden ve NPC'nin sırasından
// hesaplanır (ev sahibi ve misafirde aynı sonuç, ağdan ayrıca bir şey gönderilmez). Kiralananlar oyuncunun kaydında durur: PL(slot).cmp
// 1.50.0: NPC'ler han içinde masalarda oturur (11b-han-ici.js); konuşma penceresi yanlarına gidip Eylem'e basınca açılır.
const CMP_MAX = 3; // bir komutanın yanında en çok 3 yoldaş
const STORY_CMP = 15; // 1.68.0: Kutay, köyden birlikte kaçtığın dost (yalnız tek kişilikte). Ücretsizdir, sınıra girmez, hanlarda görünmez
const CMP_PROF = {
  asker: { n: 'Kıdemli Asker', ic: '⚔️', v: [0.2, 0.35, 0.5], d: p => `Askerlerinin savaşta kazandığı deneyim %${p} artar.` },
  tuccar: { n: 'Tüccar', ic: '⚖️', v: [0.04, 0.07, 0.1], d: p => `Pazarda, demircide ve handa fiyatlar %${p} ucuzlar; mal satışın %${p} kazançlı olur.` },
  hekim: { n: 'Hekim', ic: '⚕️', v: [0.15, 0.25, 0.35], d: p => `Savaşta düşen askerlerinin %${p} kadarı yaralı olarak kurtulur ve birliğe döner.` },
  muhendis: { n: 'Mühendis', ic: '🛠️', v: [0.25, 0.4, 0.6], d: p => `Kuşatma araçları (merdiven, koçbaşı, kule, mancınık) %${p} daha hızlı yapılır.` },
  soylu: { n: 'Soylu', ic: '👑', v: [0.15, 0.25, 0.4], d: p => `Zaferlerden kazanılan ün ve lordlarla iyi ilişki kazancı %${p} artar.` }
};
const CMP_SAV = { ...CMP_PROF.asker, n: 'Savaşçı' }; // 1.82.0: Kutay — öteki yoldaşlardan dayanıklı ve sert vurur
const CMP_HIRE = [0, 180, 360, 600], CMP_WAGE = [0, 2, 3, 5];
// [ad, meslek, ustalık, cinsiyet, selam, geçmişi, katılınca]
const NPC_DEFS = [
  ['Bozkurt Tegin', 'asker', 3, 'm', 'Kılıcım yirmi kış gördü, hâlâ körelmedi. Bir komutan mı arıyorsun, yoksa yalnız bir kadeh mi?', 'Kayra sınırında akıncı beyinin yanında yetiştim. Beyim öldü, sancağı yere düştü; ben düşmedim.', 'Askerlerine kalkan tutmayı ben öğreteyim. Sen yalnız yolu göster.'],
  ['Alp Turhan', 'asker', 2, 'm', 'Selam, komutan. Şu masada çok oturdum; ayaklarım yeniden yola özlem duyuyor.', 'Arion ordusunda on yıl mızrak taşıdım. Paramı alamayınca kendi yoluma çıktım.', 'Acemilerini bana bırak, bir ayda adam ederim onları.'],
  ['Nilüfer Hatun', 'asker', 1, 'f', 'Ne bakıyorsun? Kadın asker görmedin mi hiç?', 'Köyümü haydutlar yaktığında yayı elime ben aldım. O gün bugün bırakmadım.', 'Senin sancağın altında öğrendiklerimi başkalarına da öğretirim.'],
  ['Hoca Kemaleddin', 'tuccar', 3, 'm', 'Hoş geldin! Oturan kazanmaz derler, ben ise oturarak kazanırım. Ne dersin, bir hesap görelim mi?', 'Safarid çarşısında üç dükkânım vardı. Savaş yolları kesti, ben de yollara düştüm.', 'Pazarda kimse seni kazıklayamaz artık. Hesabını ben tutarım.'],
  ['Yasemin Bezzaz', 'tuccar', 2, 'f', 'Kumaşa bakar gibi bakma bana, beyim. Ben pazarlık bilirim.', 'Babamın dokuma tezgâhını büyüttüm, sonra kervanla Severia\'ya kadar gittim.', 'Kervan yolunu da pazarın dilini de bilirim. Kesen bende kalsın, sen savaşla uğraş.'],
  ['Ozan Simsar', 'tuccar', 1, 'm', 'Her şeyin bir fiyatı var. Senin fiyatın ne, komutan?', 'Liman şehirlerinde aracılık yaptım. Henüz büyük bir servetim yok ama kulağım deliktir.', 'Ucuzu pahalıdan ayırmayı bilirim. Bana bir şans ver.'],
  ['Hekim Lokman', 'hekim', 3, 'm', 'Yaralın varsa getir. Yoksa da bir gün olacak; o gün beni hatırla.', 'Valen\'in medresesinde okudum, sonra yirmi yıl savaş meydanlarında yara sardım.', 'Ölümü her zaman yenemem ama çoğu zaman geciktiririm.'],
  ['Şifa Ana', 'hekim', 2, 'f', 'Otlarımı kokladın mı? Kekik, sarıkantaron, biraz da sabır.', 'Dağ köylerinde ebelik yaptım. Kırık sardım, ateş düşürdüm, can kurtardım.', 'Askerlerin benim elimde emanettir.'],
  ['Cerrah Yusuf', 'hekim', 1, 'm', 'Kan görünce bayılmam, merak etme. Yalnız bıçağımı biraz bileylemem gerek.', 'Bir berberin yanında çıraktım. Diş çektim, çıban deştim, sonra işi büyüttüm.', 'Öğrenecek çok şeyim var ama ellerim çabuk.'],
  ['Mimar Sinaneddin', 'muhendis', 3, 'm', 'Şu hanın tavanına bak: kiriş yanlış konmuş. Kusura bakma, huyum böyle.', 'Kale surları ve köprüler yaptım. Yıkmayı da bilirim; ikisi aynı ilimdir.', 'Bana kereste ve iki elin adamı ver, sura kule dayayayım.'],
  ['Demirci Ece', 'muhendis', 2, 'f', 'Mancınığın karşı ağırlığını hesaplayan kadın sen olsan sen de içerdin.', 'Babam kuşatma ustasıydı. Bütün bildiğini bana bıraktı, bir de borçlarını.', 'Koçbaşın daha çabuk biter, merdivenlerin daha sağlam olur.'],
  ['Usta Kerem', 'muhendis', 1, 'm', 'Marangozum ama büyük işler yapmak istiyorum. Mesela bir kuşatma kulesi!', 'Köyde ambar ve değirmen kurdum. Kuşatma aracını henüz yalnız uzaktan gördüm.', 'Çabuk öğrenirim, söz.'],
  ['Bey Atabek', 'soylu', 3, 'm', 'Adımı duymuşsundur. Duymadıysan da yakında duyarsın; yanımda olursan seninkini de duyarlar.', 'Ailem üç kuşak boyunca Kayra divanında oturdu. Bir saray oyununda her şeyimi kaybettim.', 'Lordların dilini bilirim. Kapılar sana benimle daha kolay açılır.'],
  ['Hanzade Gülbahar', 'soylu', 2, 'f', 'Bir hanımefendi hanlarda ne arar, diye düşünüyorsun. Ben de aynısını düşünüyorum.', 'Severia\'nın bir prensiyle nişanlıydım. Nişan bozuldu, ben de kendi yolumu seçtim.', 'Sarayların kapısında bekletilmezsin artık.'],
  ['Genç Bey Orhan', 'soylu', 1, 'm', 'Babam bana ad bıraktı, para bırakmadı. Ad da bir şeydir, değil mi?', 'Küçük bir beyliğin varisiyim. Topraklarımız komşu lordların eline geçti.', 'Adımı senin zaferlerinle yeniden duyuracağım.'],
  ['Kutay', 'asker', 1, 'm', 'Buradayım. O geceden beri nereye gidersen oradayım.', 'Yeşilova\'da birlikte büyüdük. O gece köyden yalnız ikimiz çıkabildik.', 'Birlikte başladık, birlikte bitireceğiz.'],
  // 1.98.0: on beş yeni yoldaş (sıra değişmez, kayıtlar numarayla tutar)
  ['Demirhan Ağa', 'asker', 3, 'm', 'Otur, komutan. Önce para konuşuruz, sonra savaş; sırası karışırsa ikisi de kötü biter.', 'Yirmi beş yıl paralı bölük yönettim. Beş kralın parasını yedim, hiçbirinin duasını almadım.', 'Adamlarına savaşmayı öğretirim. Hayatta kalmayı da öğretirim, o biraz pahalıdır.'],
  ['Burçak Hatun', 'asker', 2, 'f', 'Yayımı duvara astım ama kirişini hâlâ her sabah yağlarım.', 'Kayra bozkırında at üstünde doğdum. Ağabeylerimle avlanırdım; en çok avı hep ben getirirdim.', 'Okçularının eli titremeyecek. Ama düşmana arkamı döndürme bana.'],
  ['Temur Çeri', 'asker', 1, 'm', 'Daha yeni zırh giydim, biraz büyük geldi. İçine büyürüm!', 'Safarid sınırında esir pazarından kaçan bir çocuktum. Beni bir nöbetçi saklayıp büyüttü.', 'Ne öğrenirsem yanımdakine de öğretirim, söz.'],
  ['Reis Süleyman', 'tuccar', 3, 'm', 'Karada yürümeyi sevmem, yer sallanmıyor. Otur da denizden söz edelim.', 'Üç gemim vardı; biri fırtınaya, ikisi borca gitti. Ama liman liman bütün fiyatları ezbere bilirim.', 'Rüzgârı da pazarı da önceden koklarım. Dümeni bana bırak.'],
  ['Mihri Sarraf', 'tuccar', 2, 'f', 'Paranı saymadan masaya koyma. Bak, biri zaten eksik.', 'Valen\'de altın tartardım. Bir gün bir beyin sahte parasını yüzüne söyledim; ertesi gün dükkânım yoktu.', 'Kesene giren her altını iki kere sayarım. Çıkanı üç kere.'],
  ['Çerçi Dursun', 'tuccar', 1, 'm', 'İğne var, iplik var, ayna var! Eh, bir de ben varım.', 'Sırtımda sandıkla köy köy dolaştım. Paradan çok hikâye topladım.', 'Köylü bana kapısını açar. Sana da açar artık.'],
  ['Tabip Zübeyde', 'hekim', 3, 'f', 'Elini uzat. Nabzın hızlı; ya korkuyorsun ya da uykusuzsun. İkisine de ilacım var.', 'Safarid sarayında hekimdim. Bir gece emre uymayıp düşman yaralısını iyileştirdim, sabahına kapı dışarı edildim.', 'Geride bırakılan yaralıyı iyileştiremem. Beni cephenin yakınında tut.'],
  ['Otacı Barak', 'hekim', 2, 'm', 'Bu merhem yanığa, bu kesiğe, bu da çorbaya iyi gelir. Tadına bakmak ister misin?', 'Pazar pazar gezip merhem sattım. Yarısı işe yarardı; hangi yarısı olduğunu zamanla öğrendim.', 'Askerin yarası kapanır, merhemin ücreti de fazla tutmaz.'],
  ['Sınıkçı Halime', 'hekim', 1, 'f', 'Kolun mu çıktı? Sesini çıkarma, bir anda biter.', 'Annemden kırık sarmayı öğrendim. Kasabada herkesin bir kemiği elimden geçti.', 'Kitap okumadım ama elim yanılmaz.'],
  ['Topal İlyas', 'muhendis', 3, 'm', 'Bu bacağı bir mancınık aldı. Mancınığı ben yapmıştım, kızamıyorum.', 'On bir kale kuşattım, dokuzuna girdim. Kuşatma uzun sürünce civar köyleri biz beslenelim diye soyardık.', 'Kuleyi dört günde dikerim. Yeter ki ustanın hakkı zamanında verilsin.'],
  ['Nakkaş Behzat', 'muhendis', 2, 'm', 'Şu bardağın kulpuna bak; iki parmak kalın yapsalar düşmezdi.', 'Saray tavanları süsledim. Tavan çökünce kirişin nakıştan önemli olduğunu anladım, hesap öğrendim.', 'Yapacağım kule hem sağlam olur hem de yakışıklı.'],
  ['Kılavuz Zeynep', 'muhendis', 1, 'f', 'Haritan yanlış. Köprü orada değil, bir fersah aşağıda.', 'Kervanlara yol gösterirdim. Köprü yıkılınca yenisini kurmak da bana düşerdi.', 'Merdivenin boyunu surun gölgesinden ölçerim. Göreceksin.'],
  ['Melike Hatun', 'soylu', 3, 'f', 'Ayağa kalkmamı bekleme. Benim ailemde beyler bizim önümüzde ayağa kalkardı.', 'Arion sarayında iki dükün evliliğini, üç beyin düşüşünü ayarladım. Sonunda sıra bana geldi.', 'Hangi lord kime borçlu, hepsini bilirim. Vaktimizi köylü kavgalarıyla harcama yeter.'],
  ['Boyar Radvan', 'soylu', 2, 'm', 'Bir kadeh daha getirin! Komutan ödüyor, değil mi?', 'Severia\'da bir kalem vardı. Bir gecede şarkı, şarap ve bir iddia yüzünden elimden çıktı.', 'Lordlarla içmeyi bilen adam, lordlarla anlaşmayı da bilir.'],
  ['Çelebi İshak', 'soylu', 1, 'm', 'Şiir okuyordum. Dinleyen yoktu ama sen gelince vazgeçmedim.', 'Babam medresede okuyup kadı olmamı isterdi. Ben kılıcın da bir adaleti olduğuna inandım.', 'Adını yalnız kılıçla değil, sözle de duyururum.']
];
// 1.57.0: YOLDAŞLAR SAVAŞTA — komutanın yanında dövüşürler. Silahları mesleğe ve ustalığa göre; düşen yoldaş ölmez, yaralanır ve savaştan sonra yine yanındadır.
// 1.82.0: canı, hasarı ve silahı üstündekilere göre (11f); 1.83.0: yakındaki birliğin yoldaşı da sahaya iner
function spawnCompanions(slot) {
  const me = units.find(u => u.player === slot); if (!me) return;
  [...cmpList(slot).map(c => c.i), ...cuNear(slot).map(L => L.npc)].forEach((i, k) => { if (npcDef(i)) spawnCmp(slot, me, i, k, isSiegeMode); });
}
const cmpTag = u => { const d = npcDef(u.cmp - 1); return d ? d.P.ic + ' ' + d.n : '🤝 Yoldaş'; };
// Yoldaşın emri: komutanının 11 m yakınına gelen düşmana dalar, yoksa yanında yürür; komutan düşünce serbestçe dövüşür
function cmpOrder(u, commander) {
  if (!commander || commander.dead) return { c: 'charge', s: 1 };
  const t = u.tgt;
  if (t && !t.dead && Math.hypot(t.x - commander.x, t.z - commander.z) < 11 && Math.hypot(t.x - u.x, t.z - u.z) < 16) return { c: 'charge', s: 1 };
  return { c: 'follow', s: 1 };
}
const npcDef = i => { const d = NPC_DEFS[i]; return d && { i, n: d[0], pr: d[1], lv: d[2], g: d[3], hi: d[4], bio: d[5], join: d[6], P: i === STORY_CMP ? CMP_SAV : CMP_PROF[d[1]] }; };
const cmpList = slot => cmpAll(slot).filter(c => !c.u && !c.s); // 1.96.0: subaşı olan (c.s) da · yanında olanlar; 1.83.0: kendi birliğini yöneten (c.u) burada sayılmaz
const cmpCnt = slot => cmpAll(slot).filter(c => c.i !== STORY_CMP && !isTk(c.i)).length; // 2.1.0: taht iddiacısı (12t) sınıra girmez
const cmpHiredBy = i => [0, 1].find(sl => cmpAll(sl).some(c => c.i === i));
// meslekteki en usta yoldaşın etkisi (aynı meslekten ikinci yoldaş etkiyi büyütmez)
function cmpB(slot, pr) {
  if (slot !== 0 && slot !== 1) return 0;
  let v = 0; for (const c of cmpList(slot)) { const d = npcDef(c.i); if (d && d.pr === pr) v = Math.max(v, CMP_PROF[pr].v[d.lv - 1] * (cmpHos(c) ? HOS_MUL : 1)); } // 1.98.0: hoşnut yoldaş işini daha iyi yapar
  return v;
}
const cmpWage = slot => cmpList(slot).reduce((a, c) => { const d = npcDef(c.i); return a + (d && c.i !== STORY_CMP && !isTk(c.i) ? CMP_WAGE[d.lv] : 0); }, 0);
const cmpHireCost = (slot, d) => Math.round(CMP_HIRE[d.lv] * (1 - 0.03 * PL(slot).tr.tic));
const cmpEffTxt = d => d.P.d(Math.round(d.P.v[d.lv - 1] * 100));
// Han listesi (şehir ve kaleler, sırası sabit) ve NPC'nin şu anki hanı
const npcTaverns = () => SETTLEMENTS.filter(s => s.type === 'city' || s.type === 'castle').map(s => s.id).sort((a, b) => a - b);
function npcTavernOf(i, day = worldState.day || 0) {
  const T = npcTaverns(); if (!T.length) return -1;
  const per = Math.floor(day / 10), h = Math.imul(i * 7919 + 1013, 2654435761) ^ Math.imul(per + 17, 40503);
  return T[(h >>> 0) % T.length];
}
// bu handa oturan (kimsenin yanında olmayan) NPC'ler
const npcsAt = sid => NPC_DEFS.map((_, i) => i).filter(i => i !== STORY_CMP && !isTk(i) && cmpHiredBy(i) === undefined && !cmpIsLord(i) && npcTavernOf(i) === sid);
// hancının söylentisi: başka hanlardaki iki NPC
function npcRumor(sid) {
  const free = NPC_DEFS.map((_, i) => i).filter(i => i !== STORY_CMP && !isTk(i) && cmpHiredBy(i) === undefined && !cmpIsLord(i) && npcTavernOf(i) !== sid);
  const r = rng(sid * 131 + Math.floor((worldState.day || 0) / 10)), out = [];
  for (let k = 0; k < 2 && free.length; k++) { const i = free.splice(Math.floor(r() * free.length), 1)[0], d = npcDef(i), s = SETTLEMENTS.find(x => x.id === npcTavernOf(i)); if (s) out.push(`${d.P.ic} ${d.n} (${d.P.n.toLocaleLowerCase('tr-TR')}) ${s.name} hanında görülmüş.`); }
  const T = AI_KS.filter(k => { const q = tkSeat(k); return q && q.id !== sid; }), k = T[Math.floor(r() * T.length)]; if (k) out.push(`👑 ${TK[k].n}, ${tkSeat(k).name} sarayında yaşıyormuş. ${KINGDOMS[k].n} tahtının kendi hakkı olduğunu söylüyormuş.`); // 2.1.0
  return out;
}
// Ev sahibinde uygulanır (venueAct'ten): kirala / yollarını ayır
function cmpAct(slot, act, arg, say, pay, s) {
  const i = +arg, d = npcDef(i); if (!d) return;
  const ps = PL(slot); if (!Array.isArray(ps.cmp)) ps.cmp = [];
  if (act === 'hire') {
    if (!npcsAt(s.id).includes(i)) return say('🚪 Bu kişi artık handa değil.');
    if (cmpCnt(slot) >= CMP_MAX) return say(`👥 Yanında en çok ${CMP_MAX} yoldaş olabilir.`);
    if (cmpKusOf(slot, i)) return say(`${d.n} sana hâlâ kırgın.`); // 1.98.0
    if (!pay(cmpHireCost(slot, d))) return;
    ps.cmp.push({ i, d: worldState.day || 0 }); gunYaz(slot, '🤝', `${d.n} yanına katıldı.`);
    say(`${d.P.ic} ${d.n} sancağına katıldı!`);
    wnews(`${d.P.ic} ${d.n} (${d.P.n}), ${names[slot]} komutanın yanına katıldı.`);
  } else if (act === 'fire' && i !== STORY_CMP && !isTk(i)) {
    const k = ps.cmp.findIndex(c => c.i === i); if (k < 0) return; if (ps.cmp[k].u) return say(`${d.n} birliğinin başında. Önce birliğini dağıt.`); if (ps.cmp[k].s) return say(`${d.n} subaşı olarak çalışıyor. Önce onu görevden al.`);
    ps.cmp.splice(k, 1); gunSay(slot, 'yd'); gunYaz(slot, '👋', `${d.n} ile yollarını ayırdın.`); const g = cmpReturnGear(slot, i); say(`👋 ${d.n} yanından ayrıldı.${g ? ` Verdiğin ${g} eşya çantana döndü.` : ''}`);
  }
}
// Tavernanın paneline eklenen bölüm (renderVenue içinden)
function cmpTavernHtml(sl, sid) {
  const here = npcsAt(sid), mine = cmpAll(sl), row = (t, n, b) => `<div class="list-row"><div class="rh"><span><b>${t}</b>${n ? `<br><small style="opacity:.85">${n}</small>` : ''}</span>${b}</div></div>`;
  let h = `<div class="sec-h">🗣️ Handakiler</div>`;
  if (!here.length) h += `<div class="list-row"><small style="opacity:.85">Bugün handa iş arayan kimse yok. Başka hanlara uğra ya da birkaç gün sonra yeniden gel.</small></div>`;
  for (const i of here) { const d = npcDef(i); h += row(`${d.P.ic} ${d.n}`, `${d.P.n} · ${'★'.repeat(d.lv)}${'☆'.repeat(3 - d.lv)}`, `<button class="btn xs primary" onclick="npcTalk(${i})">Konuş</button>`); }
  h += `<div class="sec-h">👥 Yoldaşların (${cmpCnt(sl)}/${CMP_MAX}) · günlük ücret ${cmpWage(sl)}🪙</div>`;
  if (!mine.length) h += `<div class="list-row"><small style="opacity:.85">Henüz yanında yoldaş yok. Hanlardaki meslek sahiplerini sancağına katabilirsin.</small></div>`;
  for (const c of mine) { const d = npcDef(c.i); if (d) h += row(`${d.P.ic} ${d.n}`, cmpEffTxt(d) + (!c.u && !c.s && huyHal(c) ? '<br>' + huyHal(c) : ''), `<button class="btn xs" onclick="npcTalk(${c.i})">Konuş</button>`); }
  const ru = npcRumor(sid);
  if (ru.length) h += `<div class="list-row"><b>🍺 Hancı fısıldıyor</b><div style="font-size:11.5px;margin-top:4px;opacity:.9">${ru.join('<br>')}</div></div>`;
  return h;
}
// --- Konuşma penceresi (yalnız bu cihazda; kiralama ev sahibine gider) ---
let npcOpenI = -1, npcPage = 'hi';
// 1.51.0: konuşma ekranı — solda karşındakinin 3B modeli (yakın plan, hafifçe kıpırdar), sağda söylediği, altta seçenekler
// 1.52.0: aynı çizici bütün konuşmalarda (lord, kral, kervanbaşı, haydut, demirci, pazarcı, hancı, paralı asker) kullanılır.
// Tek bir küçük çizici vardır; tuval hangi pencere açıksa onun kutusuna taşınır. spec: { k: önbellek adı, t: birlik türü, kc: krallık rengi, team, seed }
let npR = null, npScene = null, npCam = null, npModel = null, npFor = '', npRaf = 0, npLast = 0, npBox = null;
const lordSpec = L => L.npc !== undefined ? cmpSpec(L.npc) : ({ k: 'L' + L.id + '_' + L.k, t: L.id === KARA_BEY ? 'cav4' : 'cav3', kc: L.k > 0 ? L.k : 0, team: L.k > 0 ? 1 : 0, seed: L.id * 5 + 1, mrc: L.k < 0 ? 1 : 0 }); // 1.81.0: bağımsız lord koyu deri giyer
const kingSpec = k => tkCr(k) ? { ...tkSpec(k), k: 'KT' + k, crown: 1 } : ({ k: 'K' + k, t: 'cav3', kc: k, team: 1, seed: k * 11, crown: 1 }); // yüzü görünsün diye açık miğfer + altın taç
// 1.81.0: portrede kollar gövdenin yanında, dirsekler hafif bükük durur (yeni dar gövdede eski açı kolları gövdenin içine sokuyordu)
function kolSarkit(v) {
  if (!v.armR || !v.armL) return;
  if (!v.abd) { v.armR.rotation.set(0.1, 0, 0.1); v.armL.rotation.set(0.1, 0, -0.1); return; }
  const a = v.abd + 0.05;
  v.armR.rotation.set(0.12, 0, -a); v.armL.rotation.set(0.12, 0, a);
  v.foreR.rotation.set(-0.3, 0, a * 0.6); v.foreL.rotation.set(-0.3, 0, -a * 0.6);
}
function tacTak(v) { // taç: miğferin çevresinde altın halka ve dişler (2.0.0: salondaki kral da takar)
  if (!v.head) return;
  const gm = new THREE.MeshStandardMaterial({ color: 0xd9a92e, metalness: 0.85, roughness: 0.3 }), cr = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.032, 8, 24), gm); ring.rotation.x = Math.PI / 2; cr.add(ring);
  for (let q = 0; q < 8; q++) { const a = q / 8 * Math.PI * 2, c = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.1, 6), gm); c.position.set(Math.sin(a) * 0.2, 0.06, Math.cos(a) * 0.2); cr.add(c); }
  cr.position.y = 0.3; if (v.yn) { cr.scale.setScalar(0.62); cr.position.set(0, 0.165, 0.03); } v.head.add(cr);
}
function talkPortrait(boxId, spec) {
  try {
    if (!npR) {
      npR = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      npR.setPixelRatio(Math.min(2, devicePixelRatio || 1)); npR.setSize(240, 300, false); npR.outputColorSpace = THREE.SRGBColorSpace;
      npR.domElement.className = 'npc-cv';
      npScene = new THREE.Scene();
      npScene.add(new THREE.HemisphereLight(0xffe9c8, 0x3a2a1c, 1.5));
      const key = new THREE.DirectionalLight(0xffc98a, 2.4); key.position.set(1.6, 2.4, 2.2); npScene.add(key); // ocak ışığı
      const rim = new THREE.DirectionalLight(0x9fb8ff, 0.8); rim.position.set(-2, 2.2, -1.5); npScene.add(rim);
      const fill = new THREE.DirectionalLight(0xfff0dc, 1.1); fill.position.set(-0.4, 0.8, 3); npScene.add(fill);
      npCam = new THREE.PerspectiveCamera(26, 240 / 300, 0.1, 20);
    }
    if (spec.full) { npCam.position.set(1.9, 1.35, 4.75); npCam.lookAt(0, 0.99, 0); } else if (AS.ok) { npCam.position.set(0.3, 1.62, 2.15); npCam.lookAt(0, 1.47, 0); } else { npCam.position.set(0.4, 1.62, 3.15); npCam.lookAt(0, 1.52, 0); }
    const box = $(boxId); if (!box) return;
    box.classList.remove('npc-noimg');
    if (npR.domElement.parentNode !== box) box.prepend(npR.domElement);
    npBox = box;
    if (npFor !== spec.k) {
      if (npModel) npScene.remove(npModel);
      AS.kara = spec.dk ? 1 : spec.mrc ? 2 : 0;
      npModel = spec.cmp !== undefined ? makeSoldier(0, true, 0, cmpStats(spec.cmp).tk, spec.seed, 'w1', 0, cmpLook(spec.cmp)) : spec.pl ? makeSoldier(0, true, spec.pl - 1, 'inf5', 0, 'w1', 0) : makeSoldier(spec.team || 0, false, 0, spec.t, spec.seed || 0, 'w1', spec.kc || 0);
      AS.kara = 0;
      const v = npModel.userData; if (v.lod) asShow(v, false);
      for (const g of [v.swordGroup, v.sh, v.bowGroup, v.hammer, v.trainG, v.trainSh]) if (g) g.visible = false;
      if (spec.full) { v.swordGroup.visible = true; v.sh.visible = v.hasSh; v.bowGroup.visible = !!(spec.pl ? plLook(spec.pl - 1) : cmpEq(spec.cmp)).b; stowGear(v, true, false, true); } // 1.82.0: teçhizat penceresinde silahlar belde ve sırtta
      if (spec.dk) npModel.traverse(o => { if (o.material === mat.team[1] || o.material === mat.teamDark[1]) o.material = mat.bandit; }); // 1.77.0: Kara Sancak kara giyer
      kolSarkit(v);
      if (spec.crown) tacTak(v);
      npModel.rotation.y = 0.25; npScene.add(npModel); npFor = spec.k;
    }
    cancelAnimationFrame(npRaf);
    npModel.updateMatrixWorld(true); npR.render(npScene, npCam); // hemen bir kez çiz (sekme arka plandaysa döngü bekler)
    const loop = t => {
      if (!npBox || npR.domElement.parentNode !== npBox || npBox.closest('.screen.hidden')) return; // pencere kapandı: döngü durur
      npRaf = requestAnimationFrame(loop);
      if (t - npLast < 33) return; npLast = t; // ~30 kare yeter
      const v = npModel.userData, w = t / 1000;
      if (v.head) v.head.rotation.set(0.03 + Math.sin(w * 0.7) * 0.03, -0.1 + Math.sin(w * 0.45) * 0.12, Math.sin(w * 0.6) * 0.02);
      if (v.upper) v.upper.rotation.x = Math.sin(w * 1.6) * 0.012; // nefes
      npModel.updateMatrixWorld(true);
      npR.render(npScene, npCam);
    };
    npRaf = requestAnimationFrame(loop);
  } catch (e) { const box = $(boxId); if (box) box.classList.add('npc-noimg'); }
}
const npcPortrait = i => talkPortrait('npcPic', cmpOwner(i) !== undefined ? cmpSpec(i) : { k: 'n' + i, t: 'civn' + i, seed: i * 7 + 3 });
function npcTalk(i) {
  if (isTk(i)) return openTalk('T', tkK(i)); // 2.1.0: taht iddiacısı
  if (!cmpAll(mySlot()).some(c => c.i === i)) venueDo('tani', String(i)); // 1.95.0: tanışma
  let m = $('npcModal');
  if (!m) {
    m = document.createElement('div'); m.id = 'npcModal'; m.className = 'screen hidden'; m.style.zIndex = '48';
    m.innerHTML = `<div class="card wide npc-dlg">${X_HTML}<div class="npc-top">
        <div class="npc-pic" id="npcPic"><div id="npcFace" class="npc-face"></div><div class="npc-tag"><b id="npcName"></b><span id="npcRole"></span></div></div>
        <div class="npc-say"><div class="npc-who" id="npcWho"></div><div id="npcSay"></div></div>
      </div><div id="npcOpts" class="npc-opts"></div></div>`;
    document.body.appendChild(m); X_DO.npcModal = npcClose;
  }
  npcOpenI = i; { const c = cmpOf(mySlot(), i); npcPage = c ? c.w && !c.u && !c.s ? 'dert' : 'mine' : 'hi'; } m.classList.remove('hidden'); renderNpc(); npcPortrait(i);
}
window.npcTalk = npcTalk;
function npcClose() { npcOpenI = -1; const m = $('npcModal'); if (m) m.classList.add('hidden'); if (venueOpen && !$('venueModal').classList.contains('hidden')) venuePortrait(); }
function npcPick(p) {
  const sl = mySlot();
  if (p === 'bye') return npcClose();
  if (p === 'hire') { npcPage = 'wait'; venueDo('hire', String(npcOpenI)); setTimeout(renderNpc, 150); setTimeout(renderNpc, 900); return; }
  if (p === 'gear') return cgOpen(npcOpenI);
  if (p.startsWith('ch_')) { const act = `ch_${npcOpenI}_${p[3]}`; npcPage = p === 'ch_g' ? 'gone' : 'baris'; if (mode === 'client') send({ t: 'partyAct', act }); else handlePartyManage(0, act); return renderNpc(); } // 1.98.0
  if (p === 'unit') { const i = npcOpenI; if (cmpUnit(i)) { npcClose(); return cuOpen(i); } return cuNew(i); } // 1.83.0
  if (p === 'fire2') { const act = 'cf_' + npcOpenI; if (mode === 'client') send({ t: 'partyAct', act }); else handlePartyManage(0, act); npcPage = 'gone'; }
  else npcPage = p;
  renderNpc();
}
window.npcPick = npcPick;
function renderNpc() {
  const m = $('npcModal'); if (!m || npcOpenI < 0) return;
  const d = npcDef(npcOpenI); if (!d) return npcClose();
  const sl = mySlot(), ps = PL(sl), mine = cmpAll(sl).some(c => c.i === d.i), full = cmpCnt(sl) >= CMP_MAX, cost = cmpHireCost(sl, d), wage = CMP_WAGE[d.lv];
  if (npcPage === 'wait' && mine) npcPage = 'joined';
  const C = cmpOf(sl, d.i), kus = cmpKusOf(sl, d.i), zit = cmpZitOf(sl, d.i), ged = gonulBedel(d); // 1.98.0
  const L = {
    huy: `${huySev(d.i)}${zit ? ' ' + zit[1] : ''}`, baris: 'Peki. Bu konuyu kapatalım, yolumuza bakalım.',
    dert: C && C.y ? `Konuşmamız gerek, komutan. ${C.y === 'zit' && zit ? zit[1] : YHUY[C.y][3]} ${C.sz ? 'Bana daha önce söz vermiştin; sözün artık yetmez.' : 'Böyle sürerse ben yokum.'}` : '',
    hi: kus ? 'Seninle yollarımız iyi ayrılmadı. Bir süre yüzünü görmek istemiyorum.' : d.hi, bio: d.bio, bio2: d.bio + ' ' + d.join, job: `${cmpEffTxt(d)} Ustalığım: ${'★'.repeat(d.lv)}${'☆'.repeat(3 - d.lv)}.`,
    offer: `Sancağına katılırım. Şimdi ${cost}🪙 peşin, sonra her gün ${wage}🪙 ücret. Anlaştık mı?`,
    wait: 'Peki… (kese uzatılıyor)', joined: d.join, mine: d.i === STORY_CMP ? d.hi : 'Emrindeyim, komutan. Ne buyurursun?',
    how: cmpUnit(d.i) ? `Birliğimin başındayım; kendi birliğimde ${cuFxTxt(d)}.` : `${cmpEffTxt(d)} ${C && C.k ? 'Açık konuşayım, canım biraz sıkkın.' : C && cmpHos(C) ? 'Keyfim yerinde; işime daha sıkı sarılıyorum.' : 'Yolumuz uzun ama gönlüm rahat.'}`, fire: 'Yollarımızı ayırmak mı istiyorsun? Emin misin?', gone: 'Hakkını helal et. Beni yine hanlarda bulursun.'
  };
  const btn = (lab, p, cls = 'btn') => `<button class="${cls}" onclick="npcPick('${p}')">${lab}</button>`;
  let o = '';
  if (npcPage === 'dert') o = (C && C.sz ? '' : btn(`🤝 Söz ver: “${YHUY[C && C.y || 'zit'][4]}”`, 'ch_s', 'btn primary')) + btn(`🎁 Gönlünü al (${ged}🪙)`, 'ch_a', ps.gold >= ged ? 'btn cu-2' : 'btn cu-2" disabled title="') + btn('👋 İstersen git', 'ch_g', 'btn danger cu-2') + btn('⏳ Sonra konuşalım', 'bye');
  else if (npcPage === 'mine' || npcPage === 'huy2' || npcPage === 'how' || npcPage === 'bio2') o = btn('🎒 Teçhizatını ver', 'gear', 'btn info cu-2') + (!cmpUnit(d.i) ? btn('🚩 Kendi birliğini kur', 'unit', cuFormErr(sl, d.i) ? 'btn cu-2' : 'btn info cu-2') : cmpUnit(d.i).dead ? '' : btn('🚩 Birliğini yönet', 'unit', 'btn info cu-2')) + btn('Nasıl gidiyor?', 'how', d.i === STORY_CMP ? 'btn' : 'btn cu-2') + (d.i === STORY_CMP ? '' : btn('Neyi seversin, neyi sevmezsin?', 'huy2', 'btn cu-2')) + (d.i === STORY_CMP ? btn('O geceyi hatırlıyor musun?', 'bio2') : cmpUnit(d.i) ? '' : btn('Yollarımız ayrılsın', 'fire', 'btn cu-2')) + btn('Devam edelim', 'bye', d.i === STORY_CMP || cmpUnit(d.i) ? 'btn primary' : 'btn primary cu-2');
  else if (npcPage === 'fire') o = btn('Evet, ayrılalım', 'fire2', 'btn danger') + btn('Hayır, kal', 'mine', 'btn primary');
  else if (npcPage === 'gone' || npcPage === 'joined' || npcPage === 'baris') o = btn('Tamam', 'bye', 'btn primary');
  else if (npcPage === 'wait') o = '';
  else {
    o = btn('Kendinden bahset', 'bio', 'btn cu-2') + btn('Ne iş yaparsın?', 'job', 'btn cu-2') + btn('Neyi seversin, neyi sevmezsin?', 'huy', 'btn cu-2');
    if (kus) o += `<div style="opacity:.75;font-size:12px">Sana kırgın: ${kus} gün daha katılmaz.</div>`;
    else if (npcPage === 'offer') o += full ? `<div style="opacity:.75;font-size:12px">Yanında zaten ${CMP_MAX} yoldaş var.</div>` : btn(`Anlaştık (${cost}🪙)`, 'hire', ps.gold >= cost ? 'btn primary' : 'btn');
    else o += btn('Sancağıma katılır mısın?', 'offer', 'btn info cu-2');
    o += btn('Hoşça kal', 'bye');
  }
  $('npcFace').textContent = d.P.ic; $('npcName').textContent = d.n; $('npcWho').textContent = d.n + ':';
  $('npcRole').textContent = `${d.P.n} · ${'★'.repeat(d.lv)}${'☆'.repeat(3 - d.lv)}${mine ? ' · yoldaşın' : ''}`;
  $('npcSay').textContent = '“' + (L[npcPage === 'huy2' ? 'huy' : npcPage] || d.hi) + '”';
  $('npcOpts').innerHTML = o;
}
