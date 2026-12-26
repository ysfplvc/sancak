// ---------- 1.99.0: DİVAN PENCERESİ, KRALLIĞIM EKRANINDAKİ DİVAN BÖLÜMÜ VE LORDLARIN SÖZLERİ ----------
const DVN_IC = { sav: '⚔️', bar: '🕊️', ver: '💰', top: '🏘️', sef: '📯', taz: '🪙' };
function dvnQ(k, it) { // maddenin sorusu
  if (it.ty === 'sav') return `${KINGDOMS[it.o].n} ile savaş açılsın mı?`;
  if (it.ty === 'bar') return `${KINGDOMS[it.o].n} ile barış yapılsın mı?`;
  if (it.ty === 'ver') return `${LAWS.tax.o[it.v][0]} kabul edilsin mi?`;
  if (it.ty === 'top') return `${yerAd(setlOf(it.sid))} kime verilsin?`;
  if (it.ty === 'sef') return 'Yeni sefer nereye yapılsın?';
  return `Toprağı olmayan ${dvnAd(it.L)} maaş alsın mı?`;
}
function dvnOpt(k, it, i) { // seçeneklerin adı
  if (it.ty === 'top') return it.c[i] < 0 ? k ? 'Kralda kalsın' : 'Kimseye verilmesin' : dvnAd(it.c[i]);
  if (it.ty === 'sef') return yerAd(setlOf(it.c[i]));
  return { sav: ['Savaş açılsın', 'Barış sürsün'], bar: ['Barış yapılsın', 'Savaş sürsün'], ver: ['Kabul edilsin', 'Olduğu gibi kalsın'], taz: ['Maaş bağlansın', 'Gerek yok'] }[it.ty][i];
}
// Lordun divandaki sözü: oyuna ve kişiliğine göre (kişiliğin adı söylenmez; oyuncu sözünden sezer)
function dvnSay(k, id, o, it) {
  const L = lordById(id); if (!L) return ''; const p = perOf(L), P = (a, b, c) => p === 'onurlu' ? a : p === 'hirsli' ? b : c, up = !!it.up;
  if (it.ty === 'sav') {
    const w = tenWhy((worldState.ten || {})[pkOf(k, it.o)]), why = w ? cap1(w[0]) : '';
    return o === 0 ? P(why ? `${why} unutulmadı. Onurumuz için kılıç çekelim.` : 'Bize yapılanı sineye çekemeyiz. Kılıç çekelim.', 'Tam zamanı. Yeni kaleler, yeni topraklar bizi bekliyor.', 'Hazineleri dolu. Ganimet, masrafı fazlasıyla çıkarır.')
      : P('Haklı bir sebep görmüyorum. Kan boşuna dökülmesin.', 'Şimdi değil. Önce ordumuz büyüsün, sonra vururuz.', 'Savaş pahalıdır. Köyler yanar, keseler boşalır.');
  }
  if (it.ty === 'bar') return o === 0 ? P('Yeterince yiğit gömdük. Barış da bir zaferdir.', 'Şimdi soluklanalım. Daha güçlü döneriz.', 'Bu savaş kesemi kuruttu. Bitsin artık.')
    : P('Verdiğimiz söz yarım kalmasın. Bu iş bitmeden dönmem.', 'Düşman sendeliyor. Şimdi bırakmak aptallık olur!', 'Daha ganimetimizi almadık. Biraz daha dayanalım.');
  if (it.ty === 'ver') return (o === 0) !== up ? P('Halk da biz de nefes alalım. Ağır yük kimseye yaramaz.', 'Param askerime gitsin, hazineye değil.', 'Hazineye verdiğim her akçe içimi yakıyor.')
    : P('Krallığın gücü hazinesidir. Payımızı verelim.', 'Dolu hazine, büyük ordu demektir.', 'Hazine boş kalırsa bize de bir şey düşmez.');
  if (it.ty === 'top') {
    const c = it.c[o]; if (c === id) return P('Bu toprağı hak ettiğime inanıyorum. Halkına iyi bakarım.', 'O toprağı bana verin, iki katı askerle dönerim.', 'Orayı bana verin, hazineniz de kazansın.');
    return c < 0 ? P('Acele etmeyelim. Hak eden belli olana dek kralda kalsın.', 'Bana verilmeyecekse kimseye verilmesin.', 'Kralın elinde kalsın. Geliri hepimize yarar.')
      : P(`${dvnAd(c)} bunu hak etti. Emeği ortada.`, `${dvnAd(c)} güçlü bir kılıç. Sınırı o tutar.`, `${dvnAd(c)} orayı iyi işletir.`);
  }
  if (it.ty === 'sef') { const s = setlOf(it.c[o]), a = yerAd(s); return P(`Hedefimiz ${a} olsun. Orada en az yiğidimizi kaybederiz.`, `${a}! Orası düşerse herkes bizden korkar.`, `${a} derim. Ambarları ve pazarı ağzına kadar dolu.`); }
  if (it.L === id) return P('Yıllardır toprağım yok, yine de sancağınızdan ayrılmadım. Bir maaş isterim.', 'Askerimi kendi kesemden besliyorum. Bu böyle gitmez!', 'Boş keseyle sadakat olmaz. Payımı isterim.');
  return o === 0 ? P('Toprağı olmayan kardeşimiz aç kalmasın. Bu bizim borcumuz.', 'Kılıcı işimize yarıyor. Verin gitsin.', 'Az para. Küserse daha pahalıya patlar.') : P('Herkes emeğiyle kazansın.', 'Toprak isteyen savaş meydanında kazansın.', 'Hazineden ona giden, bizim payımızdan gider.');
}
// ---- Pencere ----
let dvnUI = null, dvnSig = '', dvnT = 0;
const dvnSes = k => (worldState.dvn && worldState.dvn.s && worldState.dvn.s[k]) || 0;
const dvnMyK = ms => PL(ms).sworn || (worldState.realm ? 0 : -1);
function openDivan(k, ask) {
  if (k < 0) return; const S = dvnSes(k); if (!ask && !S) return showToast('🏛️ Divan dağıldı.');
  for (const id of ['talkModal', 'questModal', 'realmModal', 'kingModal']) $(id).classList.add('hidden'); talkUI = null;
  const cg = (PL(mySlot()).evQ || []).find(o => o.ty === 'dvn' && o.k === k); if (cg && !ask) talkSend('E', cg.id, 'no'); // çağrıya cevap verilmiş sayılır
  dvnUI = { k, ask: ask ? 1 : 0, i: ask ? 0 : Math.max(0, S.it.findIndex(it => !it.r)), inf: 0, sel: [] }; dvnSig = ''; $('divModal').classList.remove('hidden'); renderDivan();
}
// Soldaki resim: kralın divanında kral, kendi divanında talebi getiren lord
function dvnPic(k, it) {
  const L = !k && it ? lordById(it.by) : null, key = k ? 'K' + k : L ? 'L' + L.id : 'u'; if (dvnUI.pic === key) return; dvnUI.pic = key;
  $('divName').textContent = k ? KINGS[k].n : L ? L.n : 'Ulak'; $('divRole').textContent = k ? KINGDOMS[k].n : L ? 'talep sahibi' : 'divan';
  talkPortrait('divPic', k ? kingSpec(k) : L ? lordSpec(L) : { k: 'ulak', t: 'civ', seed: 11 });
}
function closeDivan() { dvnUI = null; $('divModal').classList.add('hidden'); }
const dvnBar = (k, it, i, t) => { const tot = Math.max(1, t.reduce((a, v) => a + v, 0)), n = (it.vt || []).filter(v => v[1] === i).length; return `<div class="dv-t"><span>${dvnOpt(k, it, i)}</span><i><b style="width:${Math.round(t[i] / tot * 100)}%"></b></i><em>${t[i]} oy · ${n} lord</em></div>`; };
function dvnSpeech(k, it) { // önce isteyen, sonra her görüşten sözü en ağır lord
  const out = [], v0 = it.vt.find(v => v[0] === it.by); if (v0) out.push(v0);
  for (let o = 0; o < dvnOps(it); o++) if (!out.some(v => v[1] === o)) { const v = it.vt.filter(q => q[1] === o).sort((a, b) => b[2] - a[2] || a[0] - b[0])[0]; if (v) out.push(v); }
  if (out.length < 2) { const v = it.vt.find(q => !out.includes(q)); if (v) out.push(v); }
  return out.slice(0, 3).map(([id, o]) => `<div class="dv-s"><div><b>${dvnAd(id)}</b><span>${it.ty === 'top' && it.c[o] === id ? 'kendine istiyor' : dvnOpt(k, it, o)}</span></div>“${dvnSay(k, id, o, it)}”</div>`).join('');
}
function renderDivan() {
  if (!dvnUI) return; const ms = mySlot(), ps = PL(ms), { k } = dvnUI, S = dvnSes(k), K = k ? KINGS[k].n : names[ms], d = worldState.day || 0;
  let who = '', text = '', body = '', oy = ''; const btn = []; // [yazı, iş, sınıf, kapalı]
  const nav = (n) => { if (dvnUI.i + 1 < n) btn.push(['▶ Sonraki madde', 'next', 'btn primary']); else btn.push(['✔️ Divandan ayrıl', 'kapat', 'btn primary']); };
  if (dvnUI.ask) {
    if (ps.sworn !== k) return closeDivan(); const e = mode === 'client' && !worldState.dvn ? 'Haber bekleniyor.' : dvnAskErr(ms), T = ps.dvT, near = dvnNear(ms), w = hbWay(ms, KING_ID(k));
    who = 'Divana talep';
    if (e) { text = T && T.st === 2 && T.m ? `“${T.m}”\n${e}` : T && T.st === 1 ? `“Peki. Bunu divanda konuşacağız.”\n${e}` : e; }
    else { text = near ? '“Divanda ne konuşulsun istersin? Uygun bulursam gündeme alırım.”' : `Kral uzakta. Talebini haberciyle yollarsın: ${w.c}🪙 · ${w.d} gün.`;
      for (const [h, L] of dvnAskList(ms)) body += `<div class="sec-h">${h}</div><div class="dv-g">` + L.map(([a, t, n]) => `<button class="btn dv-q" data-dv="ask:${a}"><b>${t}</b>${n ? `<small>${n}</small>` : ''}</button>`).join('') + '</div>'; }
    btn.push(['🚶 Ayrıl', 'kapat', 'btn']);
  } else {
    if (!S) return closeDivan(); const left = Math.max(1, S.end - d);
    if (S.ph === 'sec') {
      who = `Gündemi seç (${left} gün)`; text = `Lordların ${S.rq.length} talep getirdi. En çok ${DVN_MAX} tanesini gündeme al.`;
      if (dvnKing(0) !== ms) { text = `${names[1 - ms]} gündemi hazırlıyor.`; btn.push(['🚶 Ayrıl', 'kapat', 'btn']); }
      else {
        body = '<div class="dv-g">' + S.rq.map((it, i) => { const on = dvnUI.sel.includes(i); return `<button class="btn dv-q${on ? ' on' : ''}" data-dv="sel:${i}" aria-pressed="${on}"><b>${DVN_IC[it.ty]} ${dvnQ(k, it)}</b><small>İsteyen: ${dvnAd(it.by)}</small></button>`; }).join('') + '</div>';
        btn.push([`🏛️ Divanı topla (${dvnUI.sel.length})`, 'topla', 'btn primary', !dvnUI.sel.length], ['⏭️ Bu sefer toplama', 'atla', 'btn']);
      }
    } else {
      const n = S.it.length, i = dvnUI.i = clamp(dvnUI.i, 0, n - 1), it = S.it[i], t = dvnTally(k, it), king = !k && dvnKing(0) === ms, mem = dvnMem(k).includes(ms), max = argMax(t);
      who = `Gündem ${i + 1} / ${n} · ${it.by >= 0 ? `isteyen: ${dvnAd(it.by)}` : 'kralın isteği'}`; text = `${DVN_IC[it.ty]} ${dvnQ(k, it)}`;
      oy = t.map((_, o) => dvnBar(k, it, o, t)).join(''); const soz = dvnSpeech(k, it);
      if (it.r) {
        const mine = it.pv[ms] ? `Senin oyun: ${dvnOpt(k, it, it.pv[ms][0])}. ` : '';
        body = `<div class="dv-r">${it.r.d >= 0 ? `<b>${k ? K + ':' : dvnKing(0) === ms ? 'Kararın:' : names[1 - ms] + ':'} ${dvnOpt(k, it, it.r.d)}</b>` : ''}<div>${it.r.tx}</div>${mine || it.r.ov ? `<small>${mine}${it.r.ov ? `Çoğunluğun sözü dinlenmedi${it.r.an ? `; ${it.r.an} lord küstü` : ''}.` : ''}</small>` : ''}</div>` + soz; nav(n);
      } else if (king) {
        body = soz + '<div class="sec-h">Son söz senin</div>'; for (let o = 0; o < t.length; o++) btn.push([`${dvnOpt(k, it, o)}${o === max ? ' (çoğunluk)' : ''}`, 'kar:' + o, (o === max ? 'btn primary' : 'btn') + (t.length === 2 ? ' cu-2' : '')]);
      } else if (mem && it.pv[ms]) { text += `\nOyunu verdin: ${dvnOpt(k, it, it.pv[ms][0])}.`; body = '<div class="dv-r">Karar bekleniyor.</div>' + soz; if (i + 1 < n) nav(n); else btn.push(['🚶 Ayrıl', 'kapat', 'btn']); }
      else if (mem) {
        const base = dvnPW(k, ms) + (dvnHere(ms, k) ? 1 : 0); body = soz + `<div class="sec-h">Oyunun ağırlığı</div><div class="dv-i">${DVN_INF.map(([c, v], q) => `<button class="btn xs${dvnUI.inf === q ? ' primary' : ''}" data-dv="inf:${q}" ${(ps.inf || 0) < c ? 'disabled' : ''}>${base + v} oy${c ? ` · ${c}🔷` : ''}</button>`).join('')}</div>`;
        for (let o = 0; o < t.length; o++) btn.push([dvnOpt(k, it, o), 'oy:' + o, t.length === 2 ? 'btn cu-2' : 'btn']);
      } else { body = soz; btn.push(['🚶 Ayrıl', 'kapat', 'btn']); }
    }
  }
  const sig = JSON.stringify([who, text, body, oy, btn]); if (sig === dvnSig) return; dvnSig = sig;
  dvnPic(k, !dvnUI.ask && S && S.ph !== 'sec' ? S.it[dvnUI.i] : null); $('divWho').textContent = who; $('divText').textContent = text; $('divOy').innerHTML = oy; $('divBody').innerHTML = body;
  $('divBtns').innerHTML = btn.map(([l, a, c, x]) => `<button class="${c}" data-dv="${a}" ${x ? 'disabled' : ''}>${l}</button>`).join('');
}
$('divModal').addEventListener('click', e => {
  const b = e.target.closest('[data-dv]'); if (!b || b.disabled || !dvnUI) return; const [a, ...x] = b.dataset.dv.split(':'), v = x.join(':'), { k } = dvnUI, S = dvnSes(k);
  const son = () => { renderDivan(); setTimeout(renderDivan, 120); }, bas = () => { $('divModal').querySelector('.card').scrollTop = 0; };
  if (a === 'kapat') return closeDivan();
  if (a === 'next') { dvnUI.i++; dvnUI.inf = 0; renderDivan(); return bas(); }
  if (a === 'sel') { const i = +v, L = dvnUI.sel; if (L.includes(i)) L.splice(L.indexOf(i), 1); else if (L.length < DVN_MAX) L.push(i); else showToast(`Gündeme en çok ${DVN_MAX} madde girer.`); return renderDivan(); }
  if (a === 'inf') { dvnUI.inf = +v; return renderDivan(); }
  if (a === 'ask') { const t = b.querySelector('b').textContent; return onay(`Krala şu talebi iletiyorsun: ${t}. Divan başına bir talep hakkın var.`, () => { dvnDo('a_' + v); son(); bas(); }, { t: '🏛️ Talep', y: 'İlet' }); }
  if (a === 'topla') { dvnDo('t_0_' + dvnUI.sel.join('.')); dvnUI.i = 0; son(); return bas(); }
  if (a === 'atla') return onay((worldState.dvn.sk || 0) > 0 ? 'Geçen sefer de toplamamıştın. Talebi olan lordlar bu kez sana gücenir.' : 'Lordlar bu seferlik anlayışla karşılar. Üst üste atlarsan talebi olanlar küser.', () => { dvnDo('x_0'); closeDivan(); }, { t: '🏛️ Divan toplanmasın mı?', y: 'Toplama' });
  if (a === 'oy') { dvnDo(`o_${k}_${dvnUI.i}_${v}_${dvnUI.inf}`); dvnUI.inf = 0; return son(); }
  if (a === 'kar' && S) { const it = S.it[dvnUI.i], t = dvnTally(k, it), m = argMax(t), n = it.vt.filter(q => q[1] === m).length, go = () => { dvnDo(`k_0_${dvnUI.i}_${v}`); son(); }; if (+v === m || t[+v] === t[m]) return go(); return onay(`Çoğunluk “${dvnOpt(k, it, m)}” dedi. Dinlemezsen ${n > 1 ? n + ' lord' : 'bir lord'} sana küser.`, go, { t: '👑 Son söz senin', y: 'Kararım bu', d: 1 }); }
});
xKoy('divModal', closeDivan);
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-divan],[data-divask],[data-maas]'); if (!b) return; const ms = mySlot();
  if (b.dataset.divan !== undefined) return openDivan(+b.dataset.divan);
  if (b.dataset.divask !== undefined) return openDivan(+b.dataset.divask, 1);
  const L = lordById(+b.dataset.maas); if (!L) return; const son = () => setTimeout(renderRealm, 200);
  if (L.taz) return onay(`${L.n} maaşını kaybederse eskisinden çok kızar.`, () => { dvnDo(`z_${L.id}_0`); son(); }, { t: '🪙 Maaş kesilsin mi?', y: 'Kes', d: 1 });
  if (!tazOk(ms, L)) return; onay(`${L.n} mevsimde ${TAZ_DAY * SEASON_DAYS}🪙 maaş alır. Küskünlüğü durur ama geçmez. Toprak verirsen maaş biter.`, () => { dvnDo(`z_${L.id}_1`); son(); }, { t: '🪙 Maaş bağla', y: 'Bağla' });
});
// ---- Ulak: divan çağrısı ----
function dvnView(ms, o) {
  const S = dvnSes(o.k); if (!S) return { title: '🏛️ Ulak', role: 'Divan', text: 'Divan dağıldı.', btn: [['Tamam', 'no', false]] }; const g = Math.max(1, S.end - (worldState.day || 0));
  if (!o.k) { const sec = S.ph === 'sec'; return { title: '🏛️ Ulak', role: 'Divan', text: sec ? `“Hükümdarım, lordların divan için geldi. ${S.rq.length} talepleri var. Gündemi seçmek için ${g} günün var.”` : `“Divan toplandı. Gündemde ${S.it.length} mesele var.”`, btn: [[sec ? '🏛️ Talepleri gör' : '🏛️ Divana gir', '@dvn', false, 'btn primary'], ['⏳ Sonra', 'no', false]] }; }
  return { title: '🏛️ Kralın ulağı', role: 'Divan çağrısı', text: `“${KINGS[o.k].n} divanı topladı. Gündemde ${S.it.length} mesele var: ${S.it.map(it => dvnQ(o.k, it)).join(' ')} Oyunu kullanman için ${g} günün var. ${kingSeat(o.k) ? `${yerAd(kingSeat(o.k))} salonuna gelirsen oyun bir fazla sayılır.` : ''}”`, btn: [['🏛️ Divana katıl', '@dvn', false, 'btn primary'], ['⏳ Sonra', 'no', false]] };
}
// ---- Görevler ekranındaki satır ----
function dvnQuest(ms) {
  const k = dvnMyK(ms), S = k >= 0 && dvnSes(k); if (!S || S.ph === 'son' || (!dvnMem(k).includes(ms) && dvnKing(k) !== ms)) return [];
  const g = Math.max(1, S.end - (worldState.day || 0)), sec = S.ph === 'sec';
  return [['dn' + k + S.d + S.ph, '🏛️ Divan toplandı', `${sec ? 'Lordların talepleri seni bekliyor' : 'Gündemdeki meseleler oylanıyor'}. Kalan süre: ${g} gün.<br><button class="btn xs primary" style="margin-top:6px" data-divan="${k}">🏛️ Divana git</button>`]];
}
// ---- Krallığım penceresindeki bölüm ----
function dvnHtml(ms) {
  const W = worldState, ps = PL(ms), k = dvnMyK(ms), D = W.dvn; if (k < 0 || !D || !D.n) return ''; const d = W.day || 0, S = dvnSes(k), king = dvnKing(k) === ms, L = [], few = !k && dvnLords(0).length < 2;
  let h = '<div class="sec-h">🏛️ Divan</div><div class="list-row">';
  if (S && S.ph !== 'son') h += `<div class="rh"><b>${S.ph === 'sec' ? 'Lordların talepleri seni bekliyor' : 'Divan toplandı'}</b><button class="btn xs primary" data-divan="${k}">🏛️ Divana git</button></div>`;
  else h += few ? '<small>Divan için en az iki lordun olmalı.</small>' : `<div class="rh"><b>Sonraki divan: ${D.n[k] ? `${dateText(D.n[k]).split(',')[0]} (${Math.max(1, D.n[k] - d)} gün sonra)` : 'yakında'}</b>${S ? `<button class="btn xs" data-divan="${k}">Kararları gör</button>` : ''}</div>`;
  if (k) {
    const T = ps.dvT, q = T && dvnParse(k, ms, T.a); h += `<div class="rh" style="margin-top:6px"><small>${T && q ? `Talebin: ${dvnQ(k, q)} ${T.st === 1 ? '<b style="color:var(--green)">Gündemde</b>' : T.st === 2 ? '<b style="color:var(--kir)">Geri çevrildi</b>' : '<b>Haberci yolda</b>'}` : 'Divan başına krala bir talep iletebilirsin.'}</small><button class="btn xs" data-divask="${k}">Talep ilet</button></div>`;
    h += `<small style="display:block;margin-top:6px">💰 ${LAWS.tax.o[D.tx[k]][0]}: tımarların ${['%15 fazla', 'olağan', '%15 az'][D.tx[k]]} gelir verir.</small>`;
  }
  const lg = (D.lg || {})[k] || []; if (lg.length) h += `<small style="display:block;margin-top:6px"><b>Son kararlar</b><br>${lg.slice().reverse().join('<br>')}</small>`;
  h += '</div>';
  if (king) for (const o of realmLords()) if (!estOf(o).length && o.npc === undefined && !o.pr) L.push(o);
  if (L.length) h += '<div class="sec-h">🪙 Topraksız lordlar</div>' + L.map(o => { const r = lrel(ms, o.id); return `<div class="list-row"><div class="rh"><b>🛡️ ${o.n}</b><button class="btn xs${o.taz ? '' : ' primary'}" data-maas="${o.id}">${o.taz ? 'Maaşı kes' : 'Maaş bağla'}</button></div><small>İlişki ${r > 0 ? '+' : ''}${r} · ${o.taz ? `mevsimde ${TAZ_DAY * SEASON_DAYS}🪙 alıyor, küskünlüğü artmıyor` : 'toprağı yok, yavaş yavaş küsüyor'}</small></div>`; }).join('');
  return h;
}
