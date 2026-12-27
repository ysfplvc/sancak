// ---------- 1.98.0: YOLDAŞ HUYLARI ----------
// Her yoldaşın hoşlandığı ve hoşlanmadığı birer davranış vardır. Yalnız yanında yürüyen yoldaş görür (birliğinin başındaki ve subaşı olan görmez).
// Kayıtta yoldaşın kendisinde durur: PL(slot).cmp[..] = { i, d, k kırgınlık 0-3, kd son kırıldığı gün, j hoşnutluğun bittiği gün, jd, w konuşmak için beklediği son gün, y son sebep, sz verdiğin söz }
// Üç kez kırılan yoldaş konuşmak ister: söz ver, gönül al ya da yolla. Beklediği günler geçerse gider. Kutay hiçbirine karışmaz.
const YHUY = { // anahtar: [adı, hoşlanınca, hoşlanmayınca, yakınması, verilen söz]
  yag: ['Köy yağmalamak', 'Köyler de savaşın parçasıdır. Yağmadan pay almayı severim.', 'Köylünün ambarına el uzatanın yanında durmak bana ağır gelir.', 'Yaktığın köylerin dumanı hâlâ burnumda.', 'Bir daha köy yağmalamayacağım.'],
  esr: ['Esir satmak', 'Esir satmak iyi iştir; savaşın masrafı çıkar.', 'İnsan alınıp satılmaz. Bunu görmeye dayanamam.', 'Zincire vurup sattığın insanların yüzleri gözümün önünden gitmiyor.', 'Bir daha esir satmayacağım.'],
  cek: ['Geri çekilmek', '', 'Düşmana sırtımızı dönmek zoruma gider.', 'Kaç kere sırtımızı döndük düşmana? Ben böyle savaşmaya gelmedim.', 'Bir daha düşmandan kaçmayacağız.'],
  maas: ['Maaşın gecikmesi', '', 'Ücretim gecikirse huzurum kaçar.', 'Kesem boş, komutan. Sözle karın doymuyor.', 'Maaşın bir daha gecikmeyecek.'],
  zay: ['Zayıfa yardım etmek', 'Zayıfın elinden tutan komutanın peşinden gidilir.', 'Her ağlayana koşarsak kendi işimize bakamayız.', 'Köylünün derdiyle uğraşmaktan kendi işimize vakit kalmıyor.', 'Bundan sonra önce kendi işimize bakacağız.'],
  gan: ['Zengin ganimet', 'Dolu bir ganimet arabası kadar güzel manzara yoktur.', '', '', ''],
  zit: ['', '', '', 'Onunla aynı ateşin başında oturmaktan usandım.', 'İkinizi birbirinizden uzak tutacağım.']
};
// [hoşlandığı, hoşlanmadığı]; sırası NPC_DEFS ile aynı (15: Kutay)
const CMP_HUY = [['gan', 'cek'], ['zay', 'maas'], ['zay', 'yag'], ['gan', 'maas'], ['gan', 'yag'], ['esr', 'maas'], ['zay', 'esr'], ['zay', 'yag'], ['gan', 'cek'], ['zay', 'maas'], ['gan', 'maas'], ['zay', 'esr'], ['yag', 'cek'], ['zay', 'esr'], ['gan', 'cek'], null,
  ['yag', 'maas'], ['gan', 'cek'], ['zay', 'esr'], ['esr', 'cek'], ['gan', 'esr'], ['zay', 'yag'], ['zay', 'cek'], ['gan', 'yag'], ['zay', 'maas'], ['yag', 'maas'], ['zay', 'yag'], ['gan', 'esr'], ['gan', 'zay'], ['yag', 'zay'], ['zay', 'cek']];
// Birbiriyle geçinemeyenler: [a, b, a'nın sözü, b'nin sözü]
const CMP_ZIT = [
  [0, 16, 'Demirhan para için kendi beyini bile sattı. Onun yanında kılıcımı kınına sokmam.', 'Bozkurt dediğin ihtiyar, yirmi yıldır aynı masalı anlatır.'],
  [2, 25, 'Topal İlyas benimki gibi köyleri yakıp geçinmiş bir adam.', 'O kız bana bakınca hep yayına uzanıyor.'],
  [5, 20, 'Mihri bana bir kere defter tutmayı öğretmeye kalktı. Bir daha mı? Asla.', 'Ozan Simsar\'ın terazisinin altına iyi bak derim.'],
  [7, 23, 'Barak\'ın merhemi yarayı değil, keseyi iyileştirir.', 'Şifa Ana\'nın otları çorbaya yarar, yaraya değil.'],
  [10, 26, 'Behzat kuleyi nakışla ayakta tutacağını sanıyor.', 'Ece\'nin yaptığı işte ne ölçü var ne zarafet.'],
  [12, 28, 'Melike Hatun\'un dedesi benim dedemin seyisiydi.', 'Atabek düştüğü yerden hâlâ yukarı bakıyor.'],
  [13, 29, 'Radvan, bozulan nişanımı bütün Severia\'ya şarkı yaptı.', 'Hanzade hazretleri şakadan hiç anlamaz.']
];
const HOS_GUN = 10, HOS_MUL = 1.25, KIR_MAX = 3, KIR_BEKLE = 4, KIR_SON = 15, ZIT_GUN = 7, KUS_GUN = 30; // hoşnutluk süresi · işine etkisi · konuşma isteği · bekleme · kırgınlığın sönmesi · kavga aralığı · gidenin küslüğü
const cmpOf = (slot, i) => cmpAll(slot).find(c => c.i === i);
const cmpHos = c => (c.j || 0) > (worldState.day || 0);
const cmpZitOf = (slot, i) => { for (const [a, b, x, y] of CMP_ZIT) { const o = a === i ? b : b === i ? a : -1; if (o >= 0 && cmpList(slot).some(c => c.i === o)) return [o, a === i ? x : y]; } return null; };
const cmpKusOf = (slot, i) => Math.max(0, ((PL(slot).cgit || {})[i] || 0) - (worldState.day || 0));
const gonulBedel = d => 60 * d.lv + 40;

function cmpMood(slot, e) { // bir davranış oldu: yanındakiler görür
  if ((slot !== 0 && slot !== 1) || (mode === 'solo' && slot === 1)) return; const d = worldState.day || 0;
  for (const c of cmpList(slot).slice()) {
    const h = CMP_HUY[c.i], D = npcDef(c.i); if (!h || !D) continue;
    if (h[0] === e && c.jd !== d) {
      c.jd = d; c.j = d + HOS_GUN; if (c.k) c.k--; if (c.w && c.k < KIR_MAX) c.w = 0;
      ev(['k', `😊 ${D.n} bundan hoşlandı (${YHUY[e][0].toLocaleLowerCase('tr-TR')}).`]);
    } else if (h[1] === e && d - (c.kd ?? -9) >= (e === 'maas' ? 2 : 1)) cmpKir(slot, c, e);
  }
}
function cmpKir(slot, c, e) {
  const D = npcDef(c.i), d = worldState.day || 0; c.kd = d; c.j = 0;
  if (c.sz === e) return cmpGit(slot, c.i, 'verdiğin sözü tutmadın');
  c.k = Math.min(KIR_MAX, (c.k || 0) + 1); c.y = e;
  if (c.k >= KIR_MAX) { if (!c.w) { c.w = d + KIR_BEKLE; wnews(`💬 ${D.n} seninle konuşmak istiyor. ${KIR_BEKLE} gün içinde konuşmazsan yanından ayrılacak.`, 1); } }
  else ev(['k', e === 'zit' ? `😠 ${D.n} yine kavga etti (kırgınlık ${c.k}/${KIR_MAX}).` : `😠 ${D.n} bunu hiç beğenmedi: ${YHUY[e][0].toLocaleLowerCase('tr-TR')} (kırgınlık ${c.k}/${KIR_MAX}).`]);
}
function cmpGit(slot, i, why) { // yoldaş küsüp gider; eşyalar çantaya döner
  const ps = PL(slot), D = npcDef(i); if (i === STORY_CMP || !cmpOf(slot, i)) return;
  ps.cmp = ps.cmp.filter(c => c.i !== i); const g = cmpReturnGear(slot, i); ps.cgit = { ...(ps.cgit || {}), [i]: (worldState.day || 0) + KUS_GUN };
  gunSay(slot, 'yd'); gunYaz(slot, '💔', `${D.n} yanından ayrıldı: ${why}.`); // 2.3.0
  wnews(`💔 ${D.n} yanından ayrıldı: ${why}.${g ? ` Verdiğin ${g} eşya çantana döndü.` : ''}`, 1);
}
function cmpHuyDay() {
  const d = worldState.day || 0;
  for (const sl of activeSlots()) {
    for (const c of cmpList(sl).slice()) {
      if (c.i === STORY_CMP) continue;
      if (c.w && d >= c.w) { cmpGit(sl, c.i, 'derdini dinlemedin'); continue; }
      if (c.k && !c.w && d - (c.kd || 0) >= KIR_SON) { c.k--; c.kd = d; }
    }
    if (d % ZIT_GUN === 0) for (const [a, b] of CMP_ZIT) {
      const A = cmpList(sl).find(c => c.i === a), B = cmpList(sl).find(c => c.i === b); if (!A || !B) continue;
      cmpKir(sl, A, 'zit'); if (cmpOf(sl, a)) cmpKir(sl, B, 'zit'); // biri çekip giderse öteki kırılmaz
    }
  }
}
// Konuşmada verilen karar (ev sahibinde): s söz ver · a gönlünü al · g yolla
function cmpHuyAct(slot, a) {
  const [i, op] = a.split('_'), c = cmpOf(slot, +i), D = npcDef(+i), ps = PL(slot); if (!c || !D || !c.w) return;
  if (op === 's' && !c.sz) { c.sz = c.y; c.k = 1; c.w = 0; ev(['k', `🤝 ${D.n} yanında kaldı. Verdiğin söz: ${YHUY[c.y][4]}`]); }
  else if (op === 'a') { const g = gonulBedel(D); if (ps.gold < g) return; ps.gold -= g; c.k = 0; c.w = 0; ev(['k', `🤝 ${D.n} yanında kaldı (−${g}🪙).`]); }
  else if (op === 'g') cmpGit(slot, +i, 'yollarınız ayrıldı');
}
// ---- Ekran yazıları ----
const huySev = i => { const h = CMP_HUY[i]; return h ? `${YHUY[h[0]][1]} ${YHUY[h[1]][2]}` : ''; };
const huyKisa = i => { const h = CMP_HUY[i]; return h ? `Sever: ${YHUY[h[0]][0].toLocaleLowerCase('tr-TR')} · Sevmez: ${YHUY[h[1]][0].toLocaleLowerCase('tr-TR')}` : ''; };
const huyHal = c => c.i === STORY_CMP || !CMP_HUY[c.i] ? '' : c.w ? '<span class="neg">💬 seninle konuşmak istiyor</span>' : c.k ? `<span class="neg">😠 kırgın (${c.k}/${KIR_MAX})</span>` : cmpHos(c) ? '<span class="pos">😊 hoşnut: işini %25 daha iyi yapıyor</span>' : '😐 keyfi yerinde';
// Görevler ekranında bekleyen yoldaş
const huyQuest = ms => cmpList(ms).filter(c => c.w).map(c => { const D = npcDef(c.i); return ['h' + c.i, `💬 ${D.n} seninle konuşmak istiyor`, `Sana üç kez kırıldı. Kalan süre: ${Math.max(1, c.w - (worldState.day || 0))} gün; konuşmazsan ayrılır.<br><button class="btn xs primary" style="margin-top:6px" onclick="npcTalk(${c.i})">💬 Konuş</button>`]; });
