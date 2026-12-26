// ---------- 2.1.0: TAHT İDDİACISI EKRANLARI (kuralları 12t); 2.2.0: asi devlet ----------
const tkRc = r => `<span style="color:${r < 0 ? 'var(--kir)' : r > 0 ? 'var(--green)' : 'inherit'}">${r > 0 ? '+' : ''}${r}</span>`;
const tkPayN = a => Math.max(1, TK_SHARE - a.c); // sıradaki paya kaç yer kaldı
const rbDurum = () => { const r = rbS(); return !r ? 'henüz kurulmadı' : r.tr ? `ateşkes, ${Math.max(1, r.tr - (worldState.day || 0))} gün` : r.rc ? 'tanındı' : 'tanınmadı'; };
function tkInfo(ms, a) { // süren davanın bilgi satırları
  const P = tkProg(a), cap = setlOf(a.cap), iki = [['Başkent', `${cap.name} ${P.cap ? '✅' : P.capO === a.k ? '(onlarda)' : `(${KINGDOMS[P.capO].n} elinde)`}`], ['Kale ve şehir', `${P.n} / ${P.need}`]];
  return [...(rbS() ? [[KINGDOMS[RB].n, rbDurum()]] : []), ...iki, ...(rbS() ? [['Asi lord', `${P.ln} / ${P.lneed}`], ['Payına kalan', `${tkPayN(a)} yer`]] : []), ['İlişki', tkRc(tkRel(ms, a.k))]];
}
// Konuşma penceresi (renderTalk'tan çağrılır); null: konuşulacak kimse yok
function tkView(ms, k) {
  const C = TK[k], ps = PL(ms), mine = tkMine(ms, k), s = tkSeat(k), r = tkRel(ms, k), btn = [];
  if (!C) return null;
  if (mine && tkOn(k)) {
    const a = tkA(), P = tkProg(a), R = rbS(), soh = [['💬 Sohbet et', 'chat', false], ['🎒 Teçhizatını ver', '@tkg', false]];
    if (a.hz) { // taht kazanıldı: üç yoldan biri
      const w = tkWedErr(ms), dost = ((ps.ch || {}).g || 'm') === C.g, kr = !!worldState.realm, e = tkCrownErr(ms), no = e ? { no: `“${e}”` } : null;
      btn.push([kr ? '👑 Tahta sen otur, müttefik olalım' : '👑 Tahta sen otur, başkomutanın olayım', 'crown', false, 'btn primary', no || { q: kr ? '“İki taht, iki dost. Ülkem benim, seninki senin; savaşta yan yana dururuz.”' : '“Öyleyse bana yemin edersin ve seferlerimin değişmez komutanı olursun. Payına düşen yerler senindir, onlara dokunmam.”', y: '👑 Tahta otur' }]);
      if (!dost) btn.push(['💍 Evlenelim, tahtı paylaşalım', 'wed', false, 'btn info', w ? { no: `“${w}”` } : { q: `“Bunu soracağını hiç sanmazdım… Evlenirsek ${KINGDOMS[k].n} senin yönetimine geçer. Lordlarım da senin lordların olur. Bu söz ömürlüktür. Emin misin?”`, y: '💍 Evlen' }]);
      btn.push(['🤝 Yemin etmeden dost kalalım', 'dost', false, '', no || { q: '“Yolunu kendin çizmek istiyorsun, anlıyorum. Kapım sana hep açık. Payına düşen yerler de senindir.”', y: '🤝 Dost kalalım' }], ...soh);
      return { title: `👑 ${C.n}`, role: `${KINGDOMS[k].n} tahtının sahibi`, text: '“Başardık. Taht önümde duruyor, ama oraya tek başıma yürümedim. Şimdi ne olacağını ikimiz konuşmalıyız.”', info: [['Durum', 'Taht kazanıldı'], ['Payın', tkPay(a).map(q => q.name).join(', ') || 'yok'], ['İlişki', tkRc(r)]], btn };
    }
    const U = cmpUnit(C.i), text = !R ? `“Yol uzun. Önce ${KINGDOMS[k].n} elindeki bir kaleyi ya da şehri alalım; sancağımızı orada açarız.”`
      : R.tr ? `“${R.tr - (worldState.day || 0)} gün kılıçlar kınında. Asker toplayalım, surları onaralım.”` : P.cap ? `“Başkent bizim. Şimdi ülkenin kalanı: ${Math.max(1, P.need - P.n)} yer daha.”` : P.lneed - P.ln <= 2 ? '“Lordların çoğu artık bizimle. Bir iki kişi daha gelirse taht kendiliğinden düşer.”' : '“İyi gidiyoruz. Başkenti ve yerlerin çoğunu alırsak ya da lordların çoğu bize katılırsa taht bizimdir.”';
    if (rbCmd(ms)) btn.push(['📯 Asi lordları sefere çağır', 'call', false, 'btn primary']);
    if (U && !U.dead) btn.push(U.co === 'rec' ? ['🐎 Yanımda gel', 'with', false] : ['🌾 Asker topla', 'rec', false], ['👥 Birliğini yönet', '@tku', false]);
    btn.push(...soh, ['💔 Davayı bırak', 'leave', false, 'btn danger', { q: `“Beni burada mı bırakacaksın? ${!R ? 'Sana bir daha güvenmem.' : R.rc ? `${KINGDOMS[RB].n} artık tanınmış bir devlet; sensiz de ayakta kalır. Ama o gün düşmanımız olursun.` : 'Bizi henüz kimse tanımadı; sensiz dağılırız. Bunu ne ben unuturum ne de lordlar.'}”`, y: '💔 Bırak' }]);
    return { title: `👑 ${C.n}`, role: R ? `${KINGDOMS[RB].n} lideri` : `Taht iddiacısı · ${KINGDOMS[k].n}`, text, info: tkInfo(ms, a), btn };
  }
  if (tkCr(k)) return { title: `👑 ${C.un}`, role: `${KINGDOMS[k].n} hükümdarı`, text: '', info: null, btn, son: 1 };
  if (mine) { // evlendiniz
    btn.push(['💬 Sohbet et', 'chat', false], ['🎒 Teçhizatını ver', '@tkg', false]);
    return { title: `💍 ${C.n}`, role: `Eşin · ${KINGDOMS[0].n}`, text: '“Bugün hangi yola çıkıyoruz?”', info: null, btn };
  }
  if (!s) return null;
  const kotu = (ps.tkb || {})[k], bildi = ((ps.tkk || {})[k] || 0) >= 2, e = tkSupErr(ms, k), info = [['İstediği taht', KINGDOMS[k].n], ['İlişki', tkRc(r)]];
  if (kotu) return { title: `👑 ${C.n}`, role: `Taht iddiacısı · ${KINGDOMS[k].n}`, text: '“Yüzüme bakmaya cesaretin varmış. Konuşacak bir şeyimiz yok.”', info, btn };
  btn.push(['📜 Davanı anlat', 'dava', false, bildi ? 'btn' : 'btn primary'], ['💬 Sohbet et', 'chat', false]);
  btn.push(['🎁 Hediye ver', 'gift', false, '', ps.gold < TK_GIFT ? { no: `“${TK_GIFT} dinarın yok, ama düşünmen yeter.”` } : { q: `“${TK_GIFT} dinar mı? Kabul ederim, ama bunu davam için saklarım.”`, y: '🎁 Ver' }]);
  if (bildi) btn.push(['⚔️ Davanı destekliyorum', 'sup', false, 'btn primary', e ? { no: `“${e}”` } : { q: `“Bunu söylemen yıllar sürdü… Ama iyi düşün. Yanına katıldığım an ${KINGS[k].n} sana savaş açar ve taht el değiştirene kadar barış olmaz. Ülkemden aldığımız her üç yerin biri senin, gerisi benimdir.${ps.sworn === k ? ' Ona ettiğin yemin de biter.' : ''}”`, y: '⚔️ Yanındayım' }]);
  return { title: `👑 ${C.n}`, role: `Taht iddiacısı · ${KINGDOMS[k].n}`, text: `“${r >= TK_REL ? C.dost : C.hi}”`, info, btn };
}
const tkSpec = k => ({ k: 'tk' + k, t: 'civn' + TK[k].i, seed: cmpSeed(TK[k].i) }); // saray giysisiyle; zırhı savaşta ve teçhizat penceresinde görünür
// Yerleşke notu, kâhyanın listesi, görevler, krallık ekranı, ansiklopedi
const tkNote = s => tksAt(s).map(k => `👑 Salonda bir taht iddiacısı var: ${TK[k].n}`);
const tkKahya = (s, row) => tksAt(s).map(k => row(`👑 ${TK[k].n}`, `${KINGDOMS[k].n} tahtında hak istiyor. Tahta yakın masada oturur; davasını yüzüne sor.`, '')).join('');
function tkQuest(ms) {
  const a = tkA(); if (!a) return []; const P = tkProg(a), C = TK[a.k], b = a.s === ms, cap = setlOf(a.cap);
  const m = (ok, x) => `${ok ? '✅' : '•'} ${x}`, R = rbS(), an = KINGDOMS[RB].n;
  const t = a.hz ? `Taht kazanıldı! ${b ? `${C.n} ile konuş ve kararını ver.` : `${names[a.s]} kararını verecek.`}`
    : !R ? `${m(0, `${KINGDOMS[a.k].n} elinden bir kale ya da şehir al. ${kKisa(a.k)} Asileri devleti orada kurulacak.`)}<br>Buradan alınan her üç yerden biri senin olur.`
    : `<b>Kazanmak için ikisinden biri yeter:</b><br>${m(P.cap && P.n >= P.need, `Başkenti (${yerBag(cap)}${P.cap ? ' ✅' : ''}) ve yerlerin çoğunu al: ${P.n} / ${P.need}`)}<br>${m(P.ln >= P.lneed, `Lordların çoğu asilere katılsın: ${P.ln} / ${P.lneed}`)}<br>${an}: ${rbDurum()} · ${tkPayN(a) > 1 ? `${tkPayN(a)} yer sonra pay sırası sende` : 'sıradaki yer senin payın'}`;
  return [[`tk${a.k}.${P.n}.${P.ln}.${a.hz ? 1 : 0}.${R ? 1 + !!R.tr : 0}`, `👑 Taht davası: ${C.n}`, `${KINGDOMS[a.k].n} tahtı için savaşıyorsunuz.<br>${t}${b ? `<br><button class="btn xs${a.hz ? ' primary' : ''}" style="margin-top:5px" onclick="tkOpen(${a.k})">💬 Konuş</button>` : ''}`]];
}
function tkOpen(k) { for (const id of ['questModal', 'realmModal', 'clanModal']) if ($(id)) $(id).classList.add('hidden'); openTalk('T', k); }
window.tkOpen = tkOpen;
function tkHtml(ms) { // Krallığım ekranının başında
  const a = tkA(), b = bkOf(ms); let h = '';
  if (b) h += `<div class="sec-h">⚔️ Başkomutan</div><div class="list-row">${KINGS[b].n} seni seferlerinin değişmez komutanı yaptı. Sefer zamanı gelince komuta ününe bakılmadan sana sunulur.</div>`;
  if (!a) return h;
  const C = TK[a.k], ls = worldState.lords.filter(L => L.k === RB).map(L => L.n), py = tkPay(a).map(yerAd), I = tkInfo(ms, a);
  return h + `<div class="sec-h">👑 Taht davası</div><div class="list-row"><div class="rh"><b>${C.n}</b>${a.s === ms ? `<button class="btn xs primary" onclick="tkOpen(${a.k})">💬 Konuş</button>` : ''}</div><div style="font-size:12px;margin-top:3px">${KINGDOMS[a.k].n} tahtı için savaşıyorsunuz.<br>${I.map(([x, y]) => `${x}: <b>${y}</b>`).join(' · ')}</div><div style="font-size:12px;margin-top:3px">Asi lordlar: ${ls.join(', ') || 'henüz yok'}<br>Payına düşen yerler: ${py.join(', ') || 'henüz yok'}</div></div>`;
}
const tkNerede = (ms, k) => { const T = worldState.tk || {}, s = tkSeat(k), a = tkA(); return tkCr(k) ? `${KINGDOMS[k].n} tahtında` : tkOn(k) ? `${names[a.s]} yanında, ${a.hz ? 'tahtını kazandı' : 'tahtı için savaşıyor'}` : T.r && T.r.k === k ? `${KINGDOMS[RB].n} devletinin başında${s ? ` (${yerBag(s)})` : ''}` : [0, 1].some(sl => tkMine(sl, k)) ? `${names[tkMine(0, k) ? 0 : 1]} ile evli` : (T.gn || [])[k] || !s ? 'Nerede olduğu bilinmiyor' : `${yerBag(s)} salonunda`; };
const tkEncy = (ms, row) => `<div class="sec-h">👑 Taht iddiacıları</div>` + AI_KS.map(k => row(`👑 ${tkCr(k) ? TK[k].un : TK[k].n}`, tkNerede(ms, k), `Hak istediği taht: ${KINGDOMS[k].n}<br>İlişki: ${tkRc(tkRel(ms, k))}${((PL(ms).tkk || {})[k] || 0) >= 2 ? `<br><i>“${TK[k].dava}”</i>` : '<br><span class="g">Davasını kendi ağzından dinlemedin.</span>'}`)).join('');
function tkKnHtml(ms, row, rc) { // Tanınan Karakterler
  const l = AI_KS.filter(k => (PL(ms).tkk || {})[k] && !tkCr(k)); if (!l.length) return '';
  return '<div class="sec-h">👑 Taht iddiacıları</div>' + l.map(k => row('t' + k, `👑 ${TK[k].n}`, rc(tkRel(ms, k)), `${KINGDOMS[k].n} tahtında hak istiyor.<br>Yeri: ${tkNerede(ms, k)}<br>${(PL(ms).tkb || {})[k] ? '<span class="neg">Onu yarı yolda bıraktın; seni affetmez.</span>' : 'Onunla yalnız yüz yüze konuşulur.'}`)).join('');
}
