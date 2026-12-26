// ---------- 1.96.0: TOPRAĞIN BEYİ — YERLEŞKE YAPILARI, SUBAŞI, KÖY DAVALARI ----------
//   s.yp : yapıların seviyesi [0-3, 0-3, 0-3] (YAPI sırasıyla) · s.yi : süren inşaat [yapı sırası, biteceği gün]
//   s.sb : subaşı { o: oyuncu, c: yoldaş sırası ya da -1, n: ad, lv: ustalık, tg: hedef asker, lm: günlük harcama sınırı, q: yoldaki askerler, sp: dünkü harcama, m: son durumu }
//   PL(slot).dvN : sıradaki davanın günü · dvH : son altı dava · yol : verilen hükümlerin yolu { onurlu, sert, kurnaz }
// Kurallar ev sahibinde işler; misafir istek yollar.
const YP_MAX = 3, YP_INC = 0.2;
const YAPI = {
  village: [
    { k: 'gozcu', ic: '🗼', n: 'Gözcü kulesi', c: [100, 150, 250], d: [3, 5, 7], t: l => `Köye gelen yağmacıları ${['', 'yaklaşınca', 'yarım gün önceden', 'bir iki gün önceden'][l]} haber verir. Yağmadan sonra köy %${l * 20} daha çabuk toparlanır.` },
    { k: 'degirmen', ic: '🍞', n: 'Değirmen', c: [150, 250, 350], d: [3, 5, 7], t: l => `Köyün geliri +%${l * 20}. Burada yiyecek %${l * 8} ucuz.` },
    { k: 'okul', ic: '📖', n: 'Okul', c: [120, 200, 300], d: [4, 6, 8], t: l => `Halkla ilişkin ${OKUL_GUN[l]} günde bir +1 artar. ${l} gönüllü daha çıkar ve %${l * 12} daha çabuk gelirler.` }
  ],
  castle: [
    { k: 'ambar', ic: '📦', n: 'Erzak ambarı', c: [150, 250, 400], d: [5, 8, 11], t: l => `Kuşatılınca kale açlığa %${l * 35} daha uzun dayanır; yardıma yetişmek için daha çok vaktin olur.` },
    { k: 'talim', ic: '🎯', n: 'Talim alanı', c: [200, 350, 500], d: [5, 8, 11], t: l => `Garnizondaki askerler %${l * 40} daha hızlı yetişir.` },
    { k: 'sur', ic: '🧱', n: 'Sağlam sur', c: [250, 400, 600], d: [5, 8, 11], t: l => `Kapı ve surlar %${l * 20} daha sağlam. Garnizon savunmada %${l * 10} daha güçlü.` }
  ],
  city: [
    { k: 'pazar', ic: '⚖️', n: 'Büyük pazar', c: [300, 500, 700], d: [6, 10, 14], t: l => `Şehrin geliri +%${l * 20}.` },
    { k: 'zanaat', ic: '⚒️', n: 'Zanaat mahallesi', c: [200, 350, 500], d: [6, 10, 14], t: l => `Buradaki işletmelerin cirosu +%${l * 15}. Demircide teçhizat %${l * 6} ucuz.` },
    { k: 'hamam', ic: '⛲', n: 'Hamam ve şifahane', c: [150, 250, 400], d: [6, 10, 14], t: l => `Salgın %${l * 25} daha zor başlar ve daha az can alır. Burada konaklarken yaralar %${l * 35} daha çabuk iyileşir.` }
  ]
};
const OKUL_GUN = [0, 9, 6, 4], GOZ_R = [0, 90, 180, 320], VOL_BASE = { city: 10, castle: 8, village: 6 };
const yapiLv = (s, k) => { const i = s ? YAPI[s.type].findIndex(y => y.k === k) : -1; return i < 0 || !s.yp ? 0 : s.yp[i] | 0; };
const ypSync = s => { s.maxStock = VOL_BASE[s.type] + yapiLv(s, 'okul') + (yoTamam(s) ? 4 : 0); };
const incMul = s => 1 + YP_INC * yapiLv(s, s.type === 'city' ? 'pazar' : 'degirmen');
const fiefInc = s => Math.round(FIEF_INC[s.type] * incMul(s) * fiefTax(s)); // 1.99.0: kralın vergisi
const raidT = (s, t) => Math.round(t * (1 - 0.2 * yapiLv(s, 'gozcu')));
const surMul = s => 1 + 0.2 * yapiLv(s, 'sur');
const visitS = () => SETTLEMENTS.find(x => x.id === (worldState.activeEncounter || {}).targetId);
const smithP = (sl, base) => Math.max(1, Math.round(priceOf(sl, base) * (1 - 0.06 * yapiLv(visitS(), 'zanaat')))); // demirci fiyatı
const inHeal = sl => { const p = worldState.parties[sl]; return p && p.inS ? 1 + 0.35 * yapiLv(SETTLEMENTS.find(x => x.id === p.inS - 1), 'hamam') : 1; };
// Yönetimi oyuncuda olan yer: kendi tımarı ya da beye verilmemiş Sancak yeri
const ownPlace = (slot, s) => s.fief ? s.fief === slot + 1 : s.owner === 0 && !plcLord(s);
const ypDots = l => '●'.repeat(l) + '○'.repeat(YP_MAX - l);
const ypTxt = s => YAPI[s.type].map((y, i) => (s.yp || [])[i] ? `${y.n} ${s.yp[i]}` : '').filter(Boolean).join(', ');
const yapiP = (slot, b) => Math.round(priceOf(slot, b) * (pk(slot, 'yapi') ? 0.8 : 1)); // 1.98.0
const ypDays = (slot, s, i) => Math.max(2, Math.round(YAPI[s.type][i].d[(s.yp || [])[i] | 0] / (1 + (slot < 0 ? 0 : cmpB(slot, 'muhendis')))));
function yapiErr(slot, s, i) { // '' = yapılabilir
  const y = YAPI[s.type][i]; if (!y || !ownPlace(slot, s)) return 'Burayı sen yönetmiyorsun.';
  if (s.raid > 0) return 'Yağmalanmış köyde inşaat yapılmaz.'; if (s.bs) return 'Kuşatma sürerken inşaat yapılmaz.';
  const l = (s.yp || [])[i] | 0; if (l >= YP_MAX) return 'En yüksek seviyede.'; if (s.yi) return 'Burada süren bir inşaat var.';
  return PL(slot).gold < yapiP(slot, y.c[l]) ? 'Altının yetmiyor.' : '';
}
function yapiAct(slot, s, i, notify) {
  if (!nearPl(slot, s)) return notify('İnşaat başlatmak için yerleşkenin yanında olmalısın.');
  const e = yapiErr(slot, s, i); if (e) return notify('🚫 ' + e);
  const y = YAPI[s.type][i], l = (s.yp || [])[i] | 0, n = ypDays(slot, s, i); PL(slot).gold -= yapiP(slot, y.c[l]);
  s.yi = [i, (worldState.day || 0) + n]; notify(`🔨 ${y.n} (${l + 1}. seviye) inşaatı başladı: ${n} gün.`); lastRenderedSettleKey = '';
}
const nearPl = (slot, s) => { const p = worldState.parties[slot]; return !!p && (p.inS === s.id + 1 || Math.hypot(p.x - s.x, p.z - s.z) < 22); };
// Savaşla el değiştiren yer: inşaat durur, en gelişmiş yapı bir seviye düşer
function ypHasar(s) {
  s.yi = 0; const a = s.yp; if (!a) return; const m = Math.max(...a); if (m > 0) a[a.indexOf(m)]--; ypSync(s);
}
const ypLoad = (s, a, sb, swapped) => { // kayıttan
  s.yp = a && Array.isArray(a[0]) ? YAPI[s.type].map((_, i) => clamp(a[0][i] | 0, 0, YP_MAX)) : null; s.yi = a && a[1] || 0; ypSync(s);
  s.sb = sb && isSeat(s) ? { ...sb, o: swapped ? 1 - sb.o : sb.o, q: sb.q || {} } : 0;
};
// Her gün: biten inşaatlar, okulun etkisi, lordların ve kralların yapıları
function yapiDay() {
  const W = worldState, d = W.day || 0;
  for (const s of SETTLEMENTS) {
    const mine = s.owner === 0 || s.fief, B = plcLord(s);
    if (s.yi) {
      if (s.raid > 0 || s.bs) s.yi[1]++; // yağma ve kuşatma inşaatı geciktirir
      else if (d >= s.yi[1]) {
        const i = s.yi[0], y = YAPI[s.type][i]; s.yi = 0; s.yp = s.yp || [0, 0, 0]; s.yp[i] = Math.min(YP_MAX, (s.yp[i] | 0) + 1); ypSync(s); lastRenderedSettleKey = '';
        if (mine) wnews(`${y.ic} ${yerAd(s)}: ${y.n} ${s.yp[i]}. seviyeye çıktı${B ? ` (${B.n} yaptırdı)` : ''}. ${y.t(s.yp[i])}`, B ? 0 : 1);
      }
    }
    const ok = OKUL_GUN[yapiLv(s, 'okul')]; if (ok && mine && !(s.raid > 0) && d % ok === s.id % ok) addSRel(s, 1);
    if (s.yi || s.raid > 0 || s.bs || s.fief || (s.owner === 0 && !B) || Math.random() > 0.05) continue;
    // lord kendi kesesinden, sahipsiz yere kral hazinesinden yaptırır; asker parası ayrılır
    const a = s.yp || [0, 0, 0], L = [0, 1, 2].filter(i => a[i] < YP_MAX); if (!L.length) continue;
    const i = L.sort((p, q) => a[p] - a[q] || Math.random() - 0.5)[0], c = YAPI[s.type][i].c[a[i]];
    if (B ? B.g < c + 120 : (W.ktr[s.owner] || 0) < c + 350) continue;
    if (B) B.g -= c; else W.ktr[s.owner] -= c; s.yi = [i, d + ypDays(-1, s, i)];
  }
}
// Gözcü kulesi: köye yürüyen çete ya da lord görüş alanına girince haber (her sefer için bir kez)
let gozT = 0;
function stepGozcu(dt) {
  if ((gozT -= dt) > 0) return; gozT = 1; const W = worldState;
  const bak = (u, geliyor, ad, hiz) => {
    const s = geliyor && SETTLEMENTS.find(x => x.id === u.tgt); if (!s || s.type !== 'village') { u.gz = 0; return; }
    const l = yapiLv(s, 'gozcu'); if (!l || u.gz === s.id + 1 || !(s.owner === 0 || s.fief) || s.raid > 0) return;
    const m = Math.hypot(u.x - s.x, u.z - s.z); if (m > GOZ_R[l]) return;
    u.gz = s.id + 1; const g = m / hiz / DAY_SEC; wnews(`🗼 ${yerAd(s)} gözcüsü haber verdi: ${ad} (⚡${u.power}) köyü basmaya geliyor! ${g < 0.7 ? 'Yarım günden az kaldı.' : `Yaklaşık ${Math.max(1, Math.round(g))} gün sonra varır.`}`, 1);
  };
  for (const b of W.bandits) if (!b.dead) bak(b, b.aiState === 'RAID', b.name, 5.2);
  for (const L of W.lords) if (!L.dead && !L.cu) bak(L, L.st === 'march', L.n, 9.6);
}

// ---------- SUBAŞI ----------
// Oyuncunun kalesinde ya da şehrinde asker toplar, garnizona götürür, eğitir. Asker meslekli yoldaş da subaşı olabilir (c.s = yer + 1).
const SB_WAGE = [0, 5, 8, 12], SB_MUL = [1, 1.25, 1.5, 2], SB_LM = [25, 50, 100, 200];
const SB_AD = ['Durmuş Ağa', 'Salih Çavuş', 'Kara Musa', 'Yakup Ağa', 'Behram Çavuş', 'Tahir Ağa', 'Çelik Osman', 'Rüstem Çavuş', 'Halil Ağa', 'Demir Hasan', 'İlyas Çavuş', 'Sarı Veli'];
const sbCand = s => [1, 2, 3].map(lv => ({ lv, n: SB_AD[(s.id * 5 + lv * 4) % SB_AD.length] })); // handaki adaylar
const sbCmps = slot => cmpAll(slot).filter(c => c.i !== STORY_CMP && !c.u && !c.s).map(c => npcDef(c.i)).filter(d => d && d.pr === 'asker');
const sbOwn = (slot, s) => isSeat(s) && ownPlace(slot, s);
const sbMul = s => s.sb ? SB_MUL[s.sb.lv] : 1;
const sbWage = slot => SETTLEMENTS.reduce((a, s) => a + (s.sb && s.sb.o === slot ? SB_WAGE[s.sb.lv] : 0), 0);
function sbEnd(s, why) { // görev biter: yoldaş yanına döner, yoldaki askerler garnizona katılır
  const b = s.sb; if (!b) return; s.sb = 0; lastRenderedSettleKey = '';
  if (ownPlace(b.o, s)) { s.gar = s.gar || {}; for (const k in b.q) s.gar[k] = (s.gar[k] || 0) + b.q[k]; }
  if (b.c >= 0) { const c = cmpAll(b.o).find(x => x.i === b.c); if (c) delete c.s; }
  ev(['k', `🎖️ ${names[b.o]}: ${b.n}, ${yerAd(s)} subaşılığından ayrıldı${why ? ` (${why})` : ''}.${b.c >= 0 ? ' Yeniden yanında.' : ''}`]);
}
function sbAct(slot, s, action, notify) { // sb:h:ustalık · sb:c:yoldaş · sb:t:hedef · sb:l:sınır · sb:x
  const [, m, x] = action.split(':'), v = parseInt(x) | 0, ps = PL(slot), b = s.sb; if (!sbOwn(slot, s)) return notify('🚫 Burayı sen yönetmiyorsun.');
  lastRenderedSettleKey = '';
  if (m === 'h' || m === 'c') {
    if (b) return; if (!nearPl(slot, s)) return notify('Subaşı tutmak için yerleşkenin yanında olmalısın.');
    const D = m === 'h' ? sbCand(s).find(q => q.lv === v) : sbCmps(slot).find(d => d.i === v); if (!D) return;
    s.sb = { o: slot, c: m === 'c' ? v : -1, n: D.n, lv: D.lv, tg: GAR_TARGET[s.type] + 5 - (GAR_TARGET[s.type] % 5 || 5), lm: 50, q: {}, sp: 0, m: 'Yarın işe başlayacak.' };
    if (m === 'c') cmpAll(slot).find(c => c.i === v).s = s.id + 1;
    return notify(`🎖️ ${D.n}, ${yerAd(s)} subaşısı oldu. Maaşı günde ${SB_WAGE[D.lv]}🪙.`);
  }
  if (!b || b.o !== slot) return;
  if (m === 't') b.tg = clamp(Math.round(v / 5) * 5, 5, 80); else if (m === 'l' && SB_LM.includes(v)) b.lm = v; else if (m === 'x') sbEnd(s, '');
}
function sbDay() {
  for (const s of SETTLEMENTS) {
    const b = s.sb; if (!b) continue; if (mode === 'solo' && b.o === 1) b.o = 0;
    if (!sbOwn(b.o, s)) { sbEnd(s, 'yer artık senin yönetiminde değil'); continue; }
    if (b.c >= 0 && !cmpAll(b.o).some(c => c.i === b.c)) { s.sb = 0; continue; }
    const ps = PL(b.o), g = s.gar = s.gar || {}, T = s.gtx = s.gtx || {}; b.sp = 0;
    if (s.bs) { b.m = 'Kuşatma altında; asker toplayamıyor.'; continue; }
    for (const k in b.q) g[k] = (g[k] || 0) + b.q[k]; b.q = {}; // dün toplananlar garnizona vardı
    if (ps.owe > 0) { b.m = 'Maaşlar ödenmediği için bekliyor.'; continue; }
    const need = b.tg - rosterTotal(g), left = () => Math.min(b.lm - b.sp, ps.gold - 40), pay = c => { ps.gold -= c; b.sp += c; }; let n = 0, u = 0, why = '';
    for (; n < b.lv && n < need; n++) {
      const v = [s, ...vilsOf(s)].filter(q => q.owner === s.owner && (!q.fief || q.fief === b.o + 1) && !(q.raid > 0) && !q.bs && (q.rel || 0) > -10 && (q.pool || []).length > Math.ceil(q.maxStock / 2)).sort((a, c) => c.pool.length - a.pool.length)[0];
      if (!v) { why = 'çevrede yeterli gönüllü yok'; break; }
      const j = Math.max(0, v.pool.findIndex(q => (VOL_PRICE[q] || 20) <= left())), k = v.pool[j], c = VOL_PRICE[k] || 20; if (left() < c) { why = ps.gold - 40 < c ? 'kesende altın yok' : 'harcama sınırı doldu'; break; }
      v.pool.splice(j, 1); v.stock = v.pool.length; if (v.regenCd <= 0) v.regenCd = v.regenTime; pay(c); b.q[k] = (b.q[k] || 0) + 1;
    }
    for (; u < b.lv; u++) { // talimi tamamlananları terfi ettirir
      const k = Object.keys(T).find(q => g[q] > 0 && drillable(q) && T[q] >= TROOP_TYPES[q].upgXp && TROOP_TYPES[q].upgGold <= left()); if (!k) break;
      const to = promoTo(k, s.owner); T[k] -= TROOP_TYPES[k].upgXp; pay(TROOP_TYPES[k].upgGold); g[k]--; g[to] = (g[to] || 0) + 1; if (!g[k]) { delete g[k]; delete T[k]; }
    }
    b.m = `${n ? `${n} gönüllü topladı, yarın garnizona varırlar` : need <= 0 ? 'Hedef sayı doldu, garnizonu eğitiyor' : 'Asker toplayamadı'}${why ? `: ${why}` : ''}.${u ? ` ${u} asker terfi etti.` : ''}`;
  }
}

// ---------- KÖY DAVALARI ----------
// w: v köy · s kale ve şehir · '' her yer. o: [düğme, yol, etki, sonuç]. Etki: g altın, r halkla ilişki, m moral, n ün, f korku, e erzak, a asker, v gönüllü, av avcı dostluğu
// p: başarı şansı (korkunla artar); tutmazsa z etkisi ve z sonucu geçerli olur
const DAVA = [
  { k: 'sinir', n: 'Tarla sınırı', w: 'v', t: '{a} ile {b} aynı tarlanın kendilerine ait olduğunu söylüyor. Gece biri sınır taşını yerinden oynatmış, ama ikisi de kabul etmiyor.', o: [
    ['Tarlayı ölçtür', 'onurlu', { g: -30, r: 6 }, 'Kadı tarlayı adım adım ölçtü, taş yerine kondu. Köylü adaletinden memnun.'],
    ['Taşı oynatana ceza kes', 'sert', { g: 40, r: -2, f: 1 }, 'Suçlu bulundu ve ceza ödedi. Bir daha kimse taşa dokunamaz.'],
    ['Tarlayı ikiye böl, bir pay da ambara', 'kurnaz', { r: 1, e: 12 }, 'İkisi de yarım tarlaya razı oldu. Senin payın ambara girdi.']] },
  { k: 'inek', n: 'Çalınan inek', w: 'v', t: '{a} ineğinin çalındığını söylüyor. İnek, {b} ahırında bulunmuş. {b} çocuklarının aç olduğunu anlatıyor.', o: [
    ['Zararı sen öde, ikisini de barıştır', 'onurlu', { g: -45, r: 7 }, 'İnek sahibine döndü, aç çocuklara da süt parası kaldı.'],
    ['Hırsızı meydanda cezalandır', 'sert', { r: -1, f: 1, m: 1 }, 'Ceza meydanda verildi. Köylü sessizce dağıldı.'],
    ['Hırsız borcunu çalışarak ödesin', 'kurnaz', { r: 3 }, 'Hırsız bütün hasatta inek sahibinin tarlasında çalışacak.']] },
  { k: 'vergi', n: 'Vergi kaçakçısı', w: '', t: '{a} iki yıldır ambarındaki buğdayı saklayıp vergi vermemiş. Yakalanınca borcunu ödeyecek parası olmadığını söyledi.', o: [
    ['Borcunu bağışla', 'onurlu', { r: 6 }, '{a} ellerine sarıldı. Komşuları da bunu unutmayacak.'],
    ['Malına el koy', 'sert', { g: 120, r: -6, f: 1 }, 'Ambar boşaltıldı. Vergisi eksik olan herkes borcunu saymaya başladı.'],
    ['Sessizce, taksitle ödet', 'kurnaz', { g: 60, r: -1 }, 'Kimse duymadan ilk taksit kesene girdi.']] },
  { k: 'kacak', n: 'Asker kaçağı', w: '', t: 'Birliğinden kaçan {a} ailesinin evinde saklanırken bulundu. Annesi hasta olduğu için döndüğünü söylüyor.', o: [
    ['Bağışla ve birliğe al', 'onurlu', { a: 1, r: 4, m: -2 }, '{a} yeniden yemin etti. Askerlerin bir kısmı buna söylendi.'],
    ['Askerlerin önünde cezalandır', 'sert', { m: 5, r: -5, f: 1 }, 'Birlikte kimse kaçmayı aklından geçirmiyor artık.'],
    ['Köyün işlerinde çalıştır', 'kurnaz', { r: 2 }, '{a} yol onaracak, annesine de bakabilecek.']] },
  { k: 'kuyu', n: 'Kuyu kavgası', w: 'v', t: 'Kuyunun suyu azaldı. {a} ve {b} aileleri su sırası yüzünden sopalarla birbirine girdi.', o: [
    ['Yeni bir kuyu kazdır', 'onurlu', { g: -80, r: 10 }, 'Yeni kuyudan su çıktı! Köylüler ilk kovayı sana ayırdı.'],
    ['İki aileye de ceza kes', 'sert', { g: 35, r: -4 }, 'Kavga bitti, ama iki aile de sana kırgın.'],
    ['Sıra koy, başına bekçi dik', 'kurnaz', { r: 3 }, 'Herkes sırasını biliyor. Kuyu başında kavga kalmadı.']] },
  { k: 'olcu', n: 'Sahte ölçü', w: 's', t: 'Pazarcı {a} yıllardır eksik tartıyormuş. Terazinin altında kurşun parçası bulundu; kalabalık öfkeli.', o: [
    ['Halkın zararını ödet', 'onurlu', { r: 7 }, '{a} her müşterisine hakkını tek tek geri verdi.'],
    ['Tezgâhını kapat, malına el koy', 'sert', { e: 20, r: 2, f: 1 }, 'Tezgâh kapandı, mallar ambarına taşındı.'],
    ['Suskunluğunun parasını al', 'kurnaz', { g: 90, r: -6 }, 'Kese doldu, ama pazarda fısıltılar başladı.']] },
  { k: 'miras', n: 'Miras kavgası', w: '', t: '{a} ile {b} kardeş. Babaları ölünce ev ve sürü yüzünden birbirleriyle konuşmaz oldular. İkisi de büyük payı istiyor.', o: [
    ['Eşit paylaştır', 'onurlu', { r: 5 }, 'Mallar tek tek sayıldı ve bölündü. İki kardeş el sıkıştı.'],
    ['Anlaşana kadar mala el koy', 'sert', { g: 80, r: -6 }, 'Kardeşler anlaşamadı; malın yarısı sana kaldı.'],
    ['Birine evi, birine sürüyü ver', 'kurnaz', { r: 3, n: 1 }, 'İkisi de kazandığını sanıyor. Bu hüküm dilden dile dolaşıyor.']] },
  { k: 'yangin', n: 'Yangın', w: 'v', t: 'Gece çıkan yangında üç ev ve bir samanlık kül oldu. {a} ve komşuları açıkta kaldı.', o: [
    ['Evleri sen yaptır', 'onurlu', { g: -120, r: 13, n: 2 }, 'Kış gelmeden üç evin de çatısı kapandı. Adın dualarda anılıyor.'],
    ['Köylüyü çalışmaya zorla', 'sert', { r: -3, f: 1 }, 'Evler çabuk bitti, ama herkes yorgun ve kızgın.'],
    ['Askerlerini yardıma yolla', 'kurnaz', { r: 6, m: -3 }, 'Askerler söylene söylene kerpiç taşıdı; köylü onları sevdi.']] },
  { k: 'kurt', n: 'Kurt sürüsü', w: 'v', t: 'Dağdan inen kurtlar üç gecede on iki koyun parçaladı. Çoban {a} sürüyü artık otlatmaya çıkaramıyor.', o: [
    ['Askerlerinle ava çık', 'onurlu', { r: 8, m: -2 }, 'İki gece pusuda beklediniz. Sürü dağıldı, koyunlar yeniden otlakta.'],
    ['Köylü kendi başının çaresine baksın', 'sert', { r: -6 }, 'Çobanlar ateş yakıp nöbet tutuyor. Sana kırgınlar.'],
    ['Avcılara ödül ver', 'kurnaz', { g: -40, r: 5, av: 1 }, 'Avcılar post başına para aldı. Adını dostça anıyorlar.']] },
  { k: 'gocmen', n: 'Göçmenler', w: 'v', t: 'Savaştan kaçan on aile köyün kıyısına çadır kurdu. {a} onlara yer verilmesini, {b} ise gitmelerini istiyor.', o: [
    ['Toprak ve tohum ver', 'onurlu', { g: -60, r: 5, v: 3 }, 'Aileler yerleşti. Gençleri gönüllü yazılmak istiyor.'],
    ['Geri çevir', 'sert', { r: 1, n: -2 }, 'Göçmenler yola düştü. Bu haber başka yerlerde iyi karşılanmadı.'],
    ['Yalnız eli silah tutanları al', 'kurnaz', { a: 3, r: -3 }, 'Üç genç birliğine katıldı. Aileleri arkalarından baktı.']] },
  { k: 'hak', n: 'Değirmen hakkı', w: 'v', t: 'Değirmenci {a} öğüttüğü her çuvaldan fazla un alıyormuş. {b} elinde yarım çuvalla kapına geldi.', o: [
    ['Değirmencinin payını düşür', 'onurlu', { r: 6 }, 'Yeni pay kapıya yazıldı. Köylünün ekmeği büyüdü.'],
    ['Değirmenciyi kov, geliri sana kalsın', 'sert', { g: 70, r: -2, f: 1 }, 'Değirmeni artık senin adamın işletiyor.'],
    ['Fazla unu seninle bölüşsün', 'kurnaz', { e: 18, r: -3 }, 'Ambarına un geldi. Köylü kime gideceğini bilemiyor.']] },
  { k: 'sarhos', n: 'Sarhoş askerler', w: 's', t: 'Askerlerin gece handa kavga çıkarmış; hancı {a} kırılan masaların ve dökülen şarabın parasını istiyor.', o: [
    ['Zararı öde, özür dile', 'onurlu', { g: -50, r: 7 }, 'Hancı parayı saydı ve ilk kadehi senin için doldurdu.'],
    ['Suçlu askerleri cezalandır', 'sert', { r: 4, m: -5, f: 1 }, 'Askerler bütün gün hanı süpürdü. Suratları asık.'],
    ['Suçu hancıya yık', 'kurnaz', { r: -7, m: 4 }, 'Askerler gülüyor, hancı ise herkese olanı anlatıyor.']] },
  { k: 'cocuk', n: 'Kayıp çocuk', w: '', t: '{a} dünden beri oğlunu arıyor. Çocuk en son ormana giden yolda görülmüş; hava kararıyor.', o: [
    ['Bütün birliğinle ara', 'onurlu', { r: 9, m: -2, n: 1 }, 'Çocuğu sabaha karşı bir ağaç kovuğunda uyurken buldunuz.'],
    ['Buna ayıracak vaktin yok', 'sert', { r: -8 }, 'Çocuğu iki gün sonra bir çoban buldu. Halk senin yüz çevirdiğini unutmadı.'],
    ['Bulana ödül koy', 'kurnaz', { g: -50, r: 6 }, 'Ödülü duyan herkes yola düştü. Çocuk akşam evindeydi.']] },
  { k: 'cete', n: 'Haraç isteyen çete', w: 'v', t: 'Bir çete her ay haraç istiyor. {a} ödemek, {b} direnmek istiyor. Çete yarın yeniden gelecek.', o: [
    ['Köye iki asker bırak', 'onurlu', { a: -2, r: 9 }, 'Çete, köyün girişinde sancağını görünce geri döndü.'],
    ['Çeteye gözdağı ver', 'sert', { r: 6, f: 1 }, 'Adını duyan çete bir daha görünmedi.', 0.5, { r: -5 }, 'Çete tehdidine güldü ve iki kat haraç aldı.'],
    ['Haracı bu seferlik sen öde', 'kurnaz', { g: -60, r: 2 }, 'Çete parayı alıp gitti. Şimdilik.']] }
];
const DV_AD = ['Bekir', 'Emine', 'Hızır', 'Zeliha', 'Mahmut', 'Kezban', 'Yunus', 'Elif', 'Davut', 'Hatice', 'Cafer', 'Meryem'];
const DV_KUS = 8; // ilgilenilmeyen davada kaybedilen ilişki
const davaOf = o => DAVA.find(x => x.k === o.k);
const davaFill = (o, t) => t.replace(/\{a\}/g, DV_AD[o.ad[0]]).replace(/\{b\}/g, DV_AD[o.ad[1]]);
const davaP = (slot, c) => clamp(c[4] + 0.06 * (PL(slot).fear || 0), 0, 0.95);
function davaTxt(e) {
  const N = { g: '🪙', r: ' ilişki', m: ' moral', n: ' ün', f: ' korku', e: ' erzak', a: ' asker', v: ' gönüllü', av: ' avcı dostluğu' };
  return Object.keys(N).filter(k => e[k]).map(k => (e[k] > 0 ? '+' : '−') + Math.abs(e[k]) + N[k]).join(' · ');
}
const davaNo = (slot, e) => { const ps = PL(slot), p = worldState.parties[slot]; return e.g < 0 && ps.gold < -e.g ? '“Kesende o kadar altın yok, beyim.”' : e.a < 0 && partyCount(p) <= -e.a ? '“Bırakacak askerin yok, beyim.”' : e.a > 0 && partyCount(p) + e.a > partyCap(slot) ? '“Birliğinde yer yok, beyim.”' : ''; };
function davaEff(slot, s, e) {
  const ps = PL(slot), r = worldState.parties[slot].roster;
  if (e.g) ps.gold = Math.max(0, ps.gold + e.g); if (e.r) addSRel(s, e.r); if (e.m) ps.morale = clamp(ps.morale + pkMor(slot, e.m), 10, 100);
  if (e.n) ps.renown = Math.max(0, (ps.renown || 0) + e.n); if (e.f) ps.fear = (ps.fear || 0) + e.f; if (e.e) addFood(slot, e.e); if (e.av) ps.relHunters = (ps.relHunters || 0) + e.av;
  if (e.a > 0) r.inf1 = (r.inf1 || 0) + e.a; for (let i = 0; i < -(e.a || 0); i++) drop1(r);
  for (let i = 0; i < (e.v || 0) && s.pool.length < s.maxStock; i++) { s.pool.push(rollTier1Unit(s.type)); s.stock = s.pool.length; }
}
function davaNew(slot, force) { // yeni dava seçer; son altı dava tekrar etmez
  const ps = PL(slot), H = ps.dvH || [], L = SETTLEMENTS.filter(s => ownPlace(slot, s) && !(s.raid > 0) && !s.bs), v = L.filter(s => !isSeat(s));
  const s = evPick(v.length && Math.random() < 0.7 ? v : L); if (!s) return;
  const c = evPick(DAVA.filter(x => force ? x.k === force : !H.includes(x.k) && (!x.w || (x.w === 'v') === !isSeat(s)))); if (!c) return;
  const i = Math.floor(Math.random() * DV_AD.length), j = (i + 1 + Math.floor(Math.random() * (DV_AD.length - 1))) % DV_AD.length;
  ps.dvH = [...H, c.k].slice(-6); offerEv(slot, { ty: 'dav', k: c.k, sid: s.id, ad: [i, j] });
}
function davaDay() {
  const d = worldState.day || 0;
  for (const sl of activeSlots()) {
    const ps = PL(sl); if (!SETTLEMENTS.some(s => ownPlace(sl, s))) { ps.dvN = 0; continue; }
    if (!ps.dvN) ps.dvN = d + 6 + Math.floor(Math.random() * 6);
    if (d < ps.dvN || (ps.evQ || []).some(o => o.ty === 'dav')) continue;
    ps.dvN = d + 15 + Math.floor(Math.random() * 11); davaNew(sl);
  }
}
function davaKus(slot, o) { // süresi geçti: halk küser
  const s = SETTLEMENTS.find(x => x.id === o.sid), c = davaOf(o); if (!s || !c || !ownPlace(slot, s)) return;
  addSRel(s, -DV_KUS); ev(['k', `⚖️ ${names[slot]}: ${yerAd(s)} halkının davasıyla (${c.n}) ilgilenmedin. Halk sana küstü (ilişki −${DV_KUS}).`]);
}
const davaView = (ms, o) => {
  const c = davaOf(o), s = SETTLEMENTS.find(x => x.id === o.sid), g = Math.max(1, o.exp - (worldState.day || 0)); if (!c || !s) return { title: '⚖️ Dava', role: '', text: 'Bu mesele kapandı.', btn: [['Tamam', 'later', false]] };
  return { title: `⚖️ ${c.n}`, role: yerAd(s), text: `“${davaFill(o, c.t)} Hükmün nedir, beyim?”\n(${g} gün içinde karar vermezsen halk küser)`,
    btn: [...c.o.map((x, i) => { const no = davaNo(ms, x[2]), T = TONES[x[1]]; return [`${T[0]} ${T[1]} · ${x[0]}${x[2].g < 0 ? ` (${-x[2].g}🪙)` : ''}`, 'dv' + i, false, 'btn tone-' + x[1], no ? { no } : null]; }), ['⏳ Sonra karar ver', 'later', false]] };
};
function davaTalk(slot, o, a, say) { // ev sahibinde; true = dava sırada kalır
  const c = davaOf(o), s = SETTLEMENTS.find(x => x.id === o.sid); if (!c || !s) return false;
  if (a === 'later') { o.hd = (worldState.day || 0) + 3; say('Muhtar: “Bekleriz, beyim. Ama çok uzatma.”\n(Görevler ekranından davaya dönebilirsin)'); return true; }
  const x = /^dv[0-2]$/.test(a) && c.o[+a[2]]; if (!x) return true;
  const no = davaNo(slot, x[2]); if (no) { say(`Muhtar: ${no}`); return true; }
  const ok = x[4] === undefined || Math.random() < davaP(slot, x), e = ok ? x[2] : x[5], ps = PL(slot);
  davaEff(slot, s, e); if (x[1] === 'onurlu') cmpMood(slot, 'zay'); ps.yol = { ...(ps.yol || {}), [x[1]]: ((ps.yol || {})[x[1]] || 0) + 1 };
  ps.ql = (ps.ql || []).concat([`${dateText(worldState.day)} · Dava (${yerAd(s)}): ${c.n}`]).slice(-25); lastRenderedSettleKey = '';
  say(`${davaFill(o, ok ? x[3] : x[6])}\n(${davaTxt(e)})`); return false;
}
// Görevler ekranında bekleyen davalar
const davaQuests = ms => (PL(ms).evQ || []).filter(o => o.ty === 'dav' && davaOf(o)).map(o => { const s = SETTLEMENTS.find(x => x.id === o.sid); return ['v' + o.id, `⚖️ Dava: ${davaOf(o).n}`, `${s ? yerBag(s) : ''} halkı hükmünü bekliyor. Kalan süre: ${Math.max(1, o.exp - (worldState.day || 0))} gün<br><button class="btn xs primary" style="margin-top:6px" data-dava="${o.id}">⚖️ Davayı dinle</button>`]; });
