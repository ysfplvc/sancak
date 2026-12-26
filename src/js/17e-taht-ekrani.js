// ---------- 2.1.0: TAHT İDDİACISI EKRANLARI (kuralları 12t) ----------
const tkRc = r => `<span style="color:${r < 0 ? 'var(--kir)' : r > 0 ? 'var(--green)' : 'inherit'}">${r > 0 ? '+' : ''}${r}</span>`;
function tkInfo(ms, a) { // süren davanın bilgi satırları
  const P = tkProg(a), cap = setlOf(a.cap);
  return [['Başkent', `${cap.name} ${P.cap ? '✅' : P.capO === a.k ? '(onlarda)' : `(${KINGDOMS[P.capO].n} elinde)`}`], ['Kale ve şehir', `${P.n} / ${P.need}`], ['Size geçen lord', a.rb.filter(id => (lordById(id) || {}).k === 0).length], ['İlişki', tkRc(tkRel(ms, a.k))]];
}
// Konuşma penceresi (renderTalk'tan çağrılır); null: konuşulacak kimse yok
function tkView(ms, k) {
  const C = TK[k], ps = PL(ms), T = worldState.tk || {}, mine = tkMine(ms, k), s = tkSeat(k), r = tkRel(ms, k), btn = [];
  if (!C) return null;
  if (tkCr(k)) return { title: `👑 ${C.un}`, role: `${KINGDOMS[k].n} hükümdarı`, text: '', info: null, btn, son: 1 };
  if (mine && !tkOn(k)) { // evlendiniz
    btn.push(['💬 Sohbet et', 'chat', false], ['🎒 Teçhizatını ver', '@tkg', false]);
    return { title: `💍 ${C.n}`, role: `Eşin · ${KINGDOMS[0].n}`, text: '“Bugün hangi yola çıkıyoruz?”', info: null, btn };
  }
  if (mine) {
    const a = T.a, P = tkProg(a), e = tkCrownErr(ms), w = tkWedErr(ms), dost = ((ps.ch || {}).g || 'm') === C.g, live = kAlive(k);
    const text = P.ok ? `“${KINGS[k].n} kaçtı, tahtın önünde kimse kalmadı. Şimdi ne olacağını ikimiz konuşmalıyız.”` : `“${P.cap ? `Başkent bizim. Şimdi ülkenin kalanı: ${P.need - P.n} yer daha.` : P.n ? 'İyi gidiyoruz. Ama taht başkentte; oraya da varacağız.' : 'Yol uzun. Önce bir kapı açalım, ötekiler ardından gelir.'}”`;
    btn.push([a.rl ? '👑 Tahta sen otur, müttefik olalım' : '👑 Tahta sen otur, başkomutanın olayım', 'crown', false, 'btn primary', e ? { no: `“${e}”` } : { q: a.rl ? '“İki taht, iki dost. Ülkem benim, seninki senin; savaşta yan yana dururuz. Emeğinin karşılığını toprakla veririm.”' : '“Öyleyse bana yemin edersin. Sana büyük bir toprak veririm, seferlerimin değişmez komutanı olursun. Bu dava için aldığın öteki yerler krallığıma katılır.”', y: '👑 Tahta otur' }]);
    if (!dost) btn.push(['💍 Evlenelim, tahtı paylaşalım', 'wed', false, 'btn info', w ? { no: `“${w}”` } : { q: `“Bunu soracağını hiç sanmazdım… Evlenirsek ${KINGDOMS[k].n} senin yönetimine geçer. Lordlarım da senin lordların olur. Bu söz ömürlüktür. Emin misin?”`, y: '💍 Evlen' }]);
    btn.push(['💬 Sohbet et', 'chat', false], ['🎒 Teçhizatını ver', '@tkg', false]);
    btn.push(['💔 Davayı bırak', 'leave', false, 'btn danger', { q: `“Beni burada mı bırakacaksın? Bana inanan lordlar dağılır, bir daha sana güvenmezler. ${live ? 'O da seni aramaktan vazgeçmez.' : ''}”`, y: '💔 Bırak' }]);
    return { title: `👑 ${C.n}`, role: `Taht iddiacısı · ${KINGDOMS[k].n}`, text, info: tkInfo(ms, a), btn };
  }
  if (!s) return null;
  const kotu = (ps.tkb || {})[k], bildi = ((ps.tkk || {})[k] || 0) >= 2, e = tkSupErr(ms, k), info = [['İstediği taht', KINGDOMS[k].n], ['İlişki', tkRc(r)]];
  if (kotu) return { title: `👑 ${C.n}`, role: `Taht iddiacısı · ${KINGDOMS[k].n}`, text: '“Yüzüme bakmaya cesaretin varmış. Konuşacak bir şeyimiz yok.”', info, btn };
  btn.push(['📜 Davanı anlat', 'dava', false, bildi ? 'btn' : 'btn primary'], ['💬 Sohbet et', 'chat', false]);
  btn.push(['🎁 Hediye ver', 'gift', false, '', ps.gold < TK_GIFT ? { no: `“${TK_GIFT} dinarın yok, ama düşünmen yeter.”` } : { q: `“${TK_GIFT} dinar mı? Kabul ederim, ama bunu davam için saklarım.”`, y: '🎁 Ver' }]);
  if (bildi) btn.push(['⚔️ Davanı destekliyorum', 'sup', false, 'btn primary', e ? { no: `“${e}”` } : { q: `“Bunu söylemen yıllar sürdü… Ama iyi düşün. Yanına katıldığım an ${KINGS[k].n} sana savaş açar ve taht el değiştirene kadar barış olmaz.${ps.sworn === k ? ' Ona ettiğin yemin de biter.' : ''}”`, y: '⚔️ Yanındayım' }]);
  return { title: `👑 ${C.n}`, role: `Taht iddiacısı · ${KINGDOMS[k].n}`, text: `“${r >= TK_REL ? C.dost : C.hi}”`, info, btn };
}
const tkSpec = k => ({ k: 'tk' + k, t: 'civn' + TK[k].i, seed: cmpSeed(TK[k].i) }); // saray giysisiyle; zırhı savaşta ve teçhizat penceresinde görünür
// Yerleşke notu, kâhyanın listesi, görevler, krallık ekranı, ansiklopedi
const tkNote = s => tksAt(s).map(k => `👑 Salonda bir taht iddiacısı var: ${TK[k].n}`);
const tkKahya = (s, row) => tksAt(s).map(k => row(`👑 ${TK[k].n}`, `${KINGDOMS[k].n} tahtında hak istiyor. Tahta yakın masada oturur; davasını yüzüne sor.`, '')).join('');
function tkQuest(ms) {
  const a = tkA(); if (!a) return []; const P = tkProg(a), C = TK[a.k], b = a.s === ms, cap = setlOf(a.cap);
  const t = P.ok ? `Taht hazır! ${b ? `${C.n} ile konuş ve kararını ver.` : `${names[a.s]} kararını verecek.`}` : `${P.cap ? '✅' : '•'} Başkenti al: ${yerBag(cap)}<br>${P.n >= P.need ? '✅' : '•'} Kale ve şehirlerin çoğunu al: ${P.n} / ${P.need}`;
  return [[`tk${a.k}.${P.n}.${P.ok ? 1 : 0}`, `👑 Taht davası: ${C.n}`, `${KINGDOMS[a.k].n} tahtı için savaşıyorsunuz.<br>${t}${b ? `<br><button class="btn xs${P.ok ? ' primary' : ''}" style="margin-top:5px" onclick="tkOpen(${a.k})">💬 Konuş</button>` : ''}`]];
}
function tkOpen(k) { for (const id of ['questModal', 'realmModal', 'clanModal']) if ($(id)) $(id).classList.add('hidden'); openTalk('T', k); }
window.tkOpen = tkOpen;
function tkHtml(ms) { // Krallığım ekranının başında
  const a = tkA(), b = bkOf(ms); let h = '';
  if (b) h += `<div class="sec-h">⚔️ Başkomutan</div><div class="list-row">${KINGS[b].n} seni seferlerinin değişmez komutanı yaptı. Sefer zamanı gelince komuta ününe bakılmadan sana sunulur.</div>`;
  if (!a) return h;
  const C = TK[a.k], ls = a.rb.map(lordById).filter(L => L && L.k === 0).map(L => L.n), I = tkInfo(ms, a);
  return h + `<div class="sec-h">👑 Taht davası</div><div class="list-row"><div class="rh"><b>${C.n}</b>${a.s === ms ? `<button class="btn xs primary" onclick="tkOpen(${a.k})">💬 Konuş</button>` : ''}</div><div style="font-size:12px;margin-top:3px">${KINGDOMS[a.k].n} tahtı için savaşıyorsunuz.<br>${I.map(([x, y]) => `${x}: <b>${y}</b>`).join(' · ')}</div><div style="font-size:12px;margin-top:3px">Size geçenler: ${ls.join(', ') || 'henüz yok'}</div></div>`;
}
const tkNerede = (ms, k) => { const T = worldState.tk || {}, s = tkSeat(k), a = tkA(); return tkCr(k) ? `${KINGDOMS[k].n} tahtında` : tkOn(k) ? `${names[a.s]} yanında, tahtı için savaşıyor` : [0, 1].some(sl => tkMine(sl, k)) ? `${names[tkMine(0, k) ? 0 : 1]} ile evli` : (T.gn || [])[k] || !s ? 'Nerede olduğu bilinmiyor' : `${yerBag(s)} salonunda`; };
const tkEncy = (ms, row) => `<div class="sec-h">👑 Taht iddiacıları</div>` + AI_KS.map(k => row(`👑 ${tkCr(k) ? TK[k].un : TK[k].n}`, tkNerede(ms, k), `Hak istediği taht: ${KINGDOMS[k].n}<br>İlişki: ${tkRc(tkRel(ms, k))}${((PL(ms).tkk || {})[k] || 0) >= 2 ? `<br><i>“${TK[k].dava}”</i>` : '<br><span class="g">Davasını kendi ağzından dinlemedin.</span>'}`)).join('');
function tkKnHtml(ms, row, rc) { // Tanınan Karakterler
  const l = AI_KS.filter(k => (PL(ms).tkk || {})[k] && !tkCr(k)); if (!l.length) return '';
  return '<div class="sec-h">👑 Taht iddiacıları</div>' + l.map(k => row('t' + k, `👑 ${TK[k].n}`, rc(tkRel(ms, k)), `${KINGDOMS[k].n} tahtında hak istiyor.<br>Yeri: ${tkNerede(ms, k)}<br>${(PL(ms).tkb || {})[k] ? '<span class="neg">Onu yarı yolda bıraktın; seni affetmez.</span>' : 'Onunla yalnız yüz yüze konuşulur.'}`)).join('');
}
