// ---------- 1.77.0: HAYDUTLA KONUŞMA VE HARAÇ PAZARLIĞI ----------
// Sıra: open (konuşma) → give (çete haraç veriyor) ya da fight (haraç reddedildi: savaş seçenekleri).
// Konuşmanın durumu W.pending içinde durur; ev sahibi yürütür, misafirin cihazı yalnız gösterir.
const isKara = b => !!b && b.tplIdx === 3 && !b.hunt;
// Hikâyenin geldiği yer: gösterilmeyi bekleyen adım da sayılır (kamp basıldı, penceresi henüz açılmadı)
const stStage = () => { const q = worldState.quest || {}; return Math.max(q.step || 0, q.rdy ? q.rdy.s : 0, q.dl ? q.dl.s : 0); };
const stIdx = () => { const q = worldState.quest || {}, s = stStage(); return q.skip || s < 8 ? 0 : s < 12 ? 1 : 2; };

// att: sen bastın · dem: haraç ister · who: "kimin adamısınız" · give: haraca razı · no: haracı reddeder · empty: kesesi boş · hy/hn: pazarlık · mad: sen reddettin · cut: sen konuşmayı kestin · paid: haracı aldı
const BT_LINES = {
  0: { att: 'Hop hop! Kim var orada? Biz kimseye bulaşmadık!', dem: 'Dur bakalım yolcu! Bu yol bizim. {C} altın bırak, yoluna git.',
    who: 'Kimsenin adamı değiliz. Tarla yandı, karın aç; biz de yol kesiyoruz.', give: 'Dur, vurma! Al şu keseyi, bütün varımız bu!',
    no: 'Kese mi? Gel de kendin al!', hy: 'Peki peki… {C} altın olsun. Hiç yoktan iyidir.', hn: 'Pazarda mıyız be? Fiyat arttı: {C} altın!', cut: 'Kaçacak yer kalmadı çocuklar! Sıkı durun!', mad: 'Vermiyor musun? O zaman ölünden alırız! Saldırın!', paid: 'Eyvallah ağam. Biz seni görmedik.' },
  1: { att: 'Ormanda bu kadar gürültü yapan ya ahmaktır ya kalabalık. Sen hangisisin?', dem: 'Kıpırdama. Her ağacın ardında bir yay var. {C} altın bırak, oklar sadakta kalsın.',
    who: 'Orman kimin adamıysa biz de onunuz. Bey tanımayız, vergi bilmeyiz.', give: 'Yayları indirin çocuklar! Al keseyi, ormanı bize bırak.',
    no: 'Ormanda haracı biz keseriz, sen değil.', hy: 'Dilin okum kadar sivri. {C} altın, son söz.', hn: 'Lafı uzattın. Beklemenin bedeli var: {C} altın!', cut: 'Ağaçların ardına! Yayları gerin!', mad: 'Yazık. Yaylar gerilsin!', paid: 'Orman seni geçirdi. Arkana bakma.' },
  2: { att: 'Atlılar, eyere! Biri bizi avlamaya kalkmış!', dem: 'Bozkırda yol yoktur, izin vardır. İznin bedeli {C} altın.',
    who: 'Rüzgârın önünden gideriz. Hangi bey daha çok verirse o yıl onun komşusuyuz.', give: 'Güçlünün önünde eğilmek ayıp değil. Al altınını, atlarımız kalsın.',
    no: 'Bozkırın çocuğu haraç vermez, haraç alır!', hy: 'Pazarlığı seven adamı severim. {C} altın, at başı!', hn: 'Beni at cambazı mı sandın? Şimdi {C} altın!', cut: 'Eyere! Bozkır kimin, görsün!', mad: 'O hâlde kimin atı daha hızlı, görelim!', paid: 'İznin var. Rüzgâr arkandan essin.' },
  4: { att: 'Demir Pençe\'nin üstüne mi yürüyorsun? Bu yürek mi, akılsızlık mı?', dem: 'Biz dilenci değiliz, savaşçıyız. {C} altın öde ya da kılıcını çek. İkisi de bize uyar.',
    who: 'Üç kralın ordusunda dövüştük, üçü de paramızı vermedi. Artık kendi payımızı kendimiz alıyoruz.', give: 'Saymayı bilirim; bugün sayı sizden yana. Al payını, uzatma.',
    no: 'Pençe açılmadan altın düşmez. Gel de aç!', hy: 'Asker pazarlığı bu. {C} altın, tamam.', hn: 'Askerin sözünü ikiletme. {C} altın oldu!', cut: 'Az laf, çok demir. Sevdim seni. Saflara!', mad: 'Güzel. Kılıcım paslanıyordu zaten!', paid: 'Hesap kapandı. Yolun açık, asker.' }
};
// Kara Sancak: hikâye ilerledikçe konuşması değişir [kamp basılmadan · mektup bulununca · Palas açığa çıkınca]. Haraç vermez, yalnız alır.
const BT_KARA = {
  camp: 'Bu ormanın yolunu sana kim gösterdi? Nöbetçiler, silah başına!',
  att: ['Kara sancağın üstüne yürüyen ilk ahmak sen değilsin. Öncekiler toprağın altında.', 'Kampımızı basan sensin demek. O ateşin hesabı duruyor.', 'Dük Palas\'ın aradığı yüz! Ayağınla geldin.'],
  dem: ['Kara sancağın gölgesine girdin, yabancı. Geçiş bedeli {C} altın. Ödemeyen burada kalır.', 'Mührü çalan sensin. O mektubu gören yaşamaz… ama {C} altın bizi bir süre kör eder.', 'Dük Palas kellene altın biçti. {C} altını sen verirsen bugün seni görmedik.'],
  burn: ['Köy mü? Yaktığımız yerlerin adını tutmayız. Emir gelir, ateş yanar.', 'Emri kendin okudun. Biz yalnız meşaleyi tuttuk.', 'Evet, biz yaktık. O gece saymayı bilen biri olsaydı sen de kurtulamazdın.'],
  who: ['Adını soran çok oldu, yaşayanı olmadı. Altını bol, sabrı kısa bir bey; bu kadarı sana yeter.', 'Armayı gördün. Gerisini sormak kendi mezarını kazmaktır.', 'Artık saklamanın anlamı yok: Dük Palas. O ayakta kaldıkça biz de ayaktayız.'],
  no: 'Kara Sancak diz çökmez, haraç da vermez. Kılıçlar!', hy: 'Külden çıkan köylüye göre dilin iyi çalışıyor. {C} altın, bir daha konuşma.', hn: 'Bizimle pazarlık olmaz. Şimdi {C} altın!',
  cut: 'Konuşmayı bilmeyen ölmeyi öğrenir. Saldırın!', mad: 'O hâlde seni de o küllere katarız. Saldırın!', paid: 'Bugünlük yaşa. Bir dahaki sefere altın yetmez.'
};
const BT_ME = { // oyuncunun sözleri: düğmede ve konuşmada aynı yazar
  dem: 'Keseni bırak, canını bağışlayayım.', demK: 'Silahlarınızı bırakın, teslim olun!', who: 'Kimin adamısınız? Burada ne arıyorsunuz?', burn: 'Yeşilova\'yı siz mi yaktınız?', whoK: 'Kimin emrindesiniz?',
  pay: 'Al bunu, yolumuzdan çekilin.', hag: 'Bu kadarı çok. Biraz in.', ref: 'Size tek kuruş yok!', refK: 'Yeşilova\'nın külleri üstüne yemin ettim: size kuruş yok!', cut: 'Laf yeter, çekin kılıçları!', nogive: 'Altının sende kalsın. Yaptıklarının hesabını vereceksin!'
};
const btL = pd => BT_LINES[pd.tpl] || BT_LINES[0];
const btFill = (t, pd) => t.replace('{C}', pd.C);
function banditOpen(pd, b) { // karşılaşma başlarken konuşmayı kurar
  if (b.tmp) return gvOpen(pd, b); // 1.97.0
  const ka = isKara(b), i = stIdx(), kan = bloody(pd.dec || 0), r = encRatio(pd) * (kan ? 1.15 : 1), sc = scareAt(pd.dec || 0), L = BT_LINES[b.tplIdx] || BT_LINES[0];
  Object.assign(pd, { hunt: b.hunt ? 1 : 0, ka: ka ? 1 : 0, tpl: b.tplIdx, q: 0, me: '' });
  if (pd.hunt) { pd.ph = 'fight'; pd.say = 'Bizim seninle işimiz yoktu. Kılıcını indir, yoksa av sen olursun!'; return; }
  const broke = !!b.trP && b.trP > clock, firm = !!b.trN && b.trN > clock; // az önce haraç verdi · az önce reddetti
  pd.T = Math.round(20 + (pd.ePow || 0) * 0.25);
  pd.C = Math.round((30 + (pd.ePow || 0) * 0.5) * (ka ? 1.5 : 1));
  pd.dc = ka || broke || firm ? 0 : r >= sc ? 100 : Math.round(clamp((r - 1) / (sc - 1), 0, 1) * 70);
  pd.hc = Math.round(clamp(0.25 + 0.4 * (r - 0.5) + 0.08 * PL(pd.dec).tr.tak - (ka ? 0.15 : 0), 0.05, 0.9) * 100);
  pd.brk = broke ? 1 : 0; pd.ph = 'open';
  if (!pd.att && pd.dc === 100) { pd.ph = 'give'; pd.say = L.give; return; } // yetişti ama ordunu görünce vazgeçti
  pd.say = pd.att ? (ka ? (b.id === 5 && stStage() === 7 ? BT_KARA.camp : BT_KARA.att[i]) : L.att) : btFill(ka ? BT_KARA.dem[i] : L.dem, pd);
  if (kan && !ka) pd.say = 'Üstündeki kan kimin?.. ' + pd.say; // 1.95.0: kanlı gelenden çekinirler
}
function banditTalk(pd, b, c, slots, goAway) { // oyuncunun sözü → çetenin cevabı
  if (pd.gv) return gvBTalk(pd, b, c, slots); // 1.97.0
  const W = worldState, L = btL(pd), K = BT_KARA, i = stIdx(), ps = PL(pd.dec), ka = pd.ka;
  const go = (me, say, ph) => { pd.me = me; pd.say = say; if (ph) pd.ph = ph; pd.t = 0; W.pending = pd; };
  const freeCv = () => { const cv = (W.caravans || []).find(q => q.owner >= 0 && q.atk && q.atk.kind === 'field' && q.atk.id === pd.id); if (cv) { cv.atk = null; cv.calm = 15; } }; // çete çekilince kervan da kurtulur
  if (pd.ph === 'open') {
    if (c === 'bt_who' && !(pd.q & 1)) { pd.q |= 1; return go(ka ? BT_ME.whoK : BT_ME.who, ka ? K.who[i] : b.tplIdx === 0 && stStage() === 4 && !W.quest.skip ? 'Bize iş veren kara sancaklılar var. Adlarını söylersem dilimi keserler.' : L.who); }
    if (c === 'bt_burn' && ka && !(pd.q & 2)) { pd.q |= 2; return go(BT_ME.burn, K.burn[i]); }
    if (pd.att && c === 'bt_dem') {
      if (Math.random() * 100 < pd.dc) return go(BT_ME.dem, L.give, 'give');
      b.trN = clock + 120;
      return go(ka ? BT_ME.demK : BT_ME.dem, ka ? K.no : pd.brk ? 'Daha yeni verdik, kesede bir şey kalmadı! Canımızı alacaksan gel al!' : L.no, 'fight');
    }
    if (pd.att && c === 'bt_cut') return go(BT_ME.cut, ka ? K.cut : L.cut, 'fight');
    if (!pd.att && c === 'bt_ref') return go(ka ? BT_ME.refK : BT_ME.ref, ka ? K.mad : L.mad, 'fight');
    if (!pd.att && c === 'bt_hag' && !(pd.q & 4)) {
      pd.q |= 4; const ok = Math.random() * 100 < pd.hc;
      pd.C = Math.round(pd.C * (ok ? 0.6 : 1.2));
      return go(BT_ME.hag, btFill(ka ? (ok ? K.hy : K.hn) : ok ? L.hy : L.hn, pd));
    }
    if (!pd.att && c === 'bt_pay' && ps.gold >= pd.C) {
      ps.gold -= pd.C; for (const s of slots) PL(s).morale = Math.max(10, PL(s).morale + pkMor(s, -3));
      freeCv();
      return goAway(60, `💰 Haraç ödendi (−${pd.C}🪙). ${pd.name}: “${ka ? K.paid : L.paid}”\nAskerlerin bunu pek sevmedi: moral −3.`);
    }
  } else if (pd.ph === 'give') {
    if (c === 'bt_take') {
      const each = Math.floor(pd.T / slots.length); for (const s of slots) PL(s).gold += each;
      b.trP = clock + 300; freeCv();
      return goAway(30, `🪙 ${pd.name} kesesini bırakıp uzaklaştı.\nHaraç: +${pd.T}🪙`);
    }
    if (c === 'bt_no') return go(BT_ME.nogive, 'Aman dedik, dinlemedin. Öyleyse canımızı pahalıya satarız!', 'fight');
  }
  W.pending = pd; // geçersiz ya da geç kalmış seçim: konuşma olduğu yerde durur
}
function banditView(pd, gold) { // pencere: [metin, konuşma düğmeleri]
  if (pd.gv) return gvBView(pd, gold);
  const t = (pd.me ? `Sen: “${pd.me}”\n\n` : '') + `“${pd.say}”\n\n${pd.eCount} asker · ⚡${pd.ePow}  —  sizin gücünüz ⚡${pd.myPow}`, b = [], q = s => `🗣️ “${s}”`;
  if (pd.ph === 'open') {
    if (pd.att) b.push([pd.ka ? `⚔️ “${BT_ME.demK}”` : `🪙 “${BT_ME.dem}”`, 'bt_dem', 'btn primary']);
    else {
      b.push([`💰 “${BT_ME.pay}”`, 'bt_pay', 'btn', gold < pd.C]);
      if (!(pd.q & 4)) b.push([`🤝 “${BT_ME.hag}”`, 'bt_hag', 'btn']);
    }
    if (pd.ka && !(pd.q & 2)) b.push([q(BT_ME.burn), 'bt_burn', 'btn bt-q']);
    if (!(pd.q & 1)) b.push([q(pd.ka ? BT_ME.whoK : BT_ME.who), 'bt_who', 'btn bt-q']);
    b.push(pd.att ? [`⚔️ “${BT_ME.cut}”`, 'bt_cut', 'btn'] : [`✊ “${pd.ka ? BT_ME.refK : BT_ME.ref}”`, 'bt_ref', 'btn primary']);
  } else if (pd.ph === 'give') b.push(['🪙 Haracı al, bırak gitsinler', 'bt_take', 'btn primary'], [`⚔️ “${BT_ME.nogive}”`, 'bt_no', 'btn']);
  return [t, b];
}
// ---------- KARA SANCAK'IN DAĞILMASI ----------
// Kamp basılınca (8. adım) kamptaki çete, Dük Palas yenilince (13. adım) kalan dört çete dağılır; yerlerine başka haydutlar başka yerlere gelir.
const KARA_NEXT = { 5: 2, 12: 4, 13: 2, 28: 1, 31: 2 }; // çete kimliği → yerine gelen şablon
function newCampSpot(b) {
  for (let i = 0; i < 80; i++) {
    const a = Math.random() * TAU, r = 220 + Math.random() * 260, x = b.ox + Math.cos(a) * r, z = b.oz + Math.sin(a) * r;
    if (banditCampOk(x, z) && !worldState.bandits.some(o => o !== b && Math.hypot(o.ox - x, o.oz - z) < 90) && !worldState.parties.some(p => Math.hypot(p.x - x, p.z - z) < 160)) return [x, z];
  }
  return [b.ox, b.oz];
}
function stepKaraEnd() { // her karede bakar, işi bir kez yapar; eski kayıtlarda da açılışta düzeltir
  const s = stStage(); if (s < 8 || worldState.pending) return;
  const out = worldState.bandits.filter(b => isKara(b) && (b.id === 5 || s >= 13)); if (!out.length) return;
  for (const b of out) {
    for (const sl of stSlots()) { const t = PL(sl).task; if (t && t.ty === 'bandit' && t.tgt === b.id) completeTask(sl); } // kontratın hedefi dağıldı: iş görülmüş sayılır
    for (const p of worldState.parties) if (p.fol && p.fol.k === 'b' && p.fol.id === b.id) p.fol = null;
    const [x, z] = newCampSpot(b);
    Object.assign(b, spawnBanditGroup(b.id, x, z, KARA_NEXT[b.id] ?? 2), { dead: 1, respawn: 60 + Math.random() * 90, fresh: 1 });
  }
  wnews(out.length > 1 || s >= 13 ? '🏴 Dük Palas düştü, Kara Sancak çözüldü: son çeteleri de dağılıp kayboldu.' : '🏴 Kara Sancak kampı yok oldu: sağ kalanlar ormana karışıp dağıldı.', 1);
}
