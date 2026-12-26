// ---------- 1.96.0: YERLEŞKE PANELİNDE YAPILAR VE SUBAŞI SAYFALARI ----------
// Kurallar 12n'de; burası yalnız ekran.
function renderYapiPage(s, ms, addAct) {
  const tp = $('spTrade'), d = worldState.day || 0; tp.classList.add('tp', 'tp3');
  YAPI[s.type].forEach((y, i) => {
    const l = (s.yp || [])[i] | 0, on = s.yi && s.yi[0] === i, C = tpCol(tp, `${y.ic} ${y.n}`), e = yapiErr(ms, s, i);
    tpNote(C, `<div class="yp-l"><span>${ypDots(l)}</span> ${l ? `${l}. seviye` : 'henüz yok'}</div>${l ? `<div><b>Şimdi:</b> ${y.t(l)}</div>` : ''}${l < YP_MAX ? `<div${l ? ' class="yp-n"' : ''}><b>${l ? 'Sonraki' : 'Etkisi'}:</b> ${y.t(l + 1)}</div>` : ''}`);
    if (on) { const T = Math.max(0, s.yi[1] - d); tpNote(C, `<b class="g">🔨 İnşaat sürüyor: ${T ? `${T} gün kaldı` : 'yarın bitiyor'}</b>`); }
    else if (l < YP_MAX) {
      const c = priceOf(ms, y.c[l]);
      addAct(`🔨 ${l ? `${l + 1}. seviyeye çıkar` : 'Yaptır'} (${c}🪙 · ${ypDays(ms, s, i)} gün)`, c, !!e, () => sendSettleAction(s.id, 'yp:' + i), 'btn primary sm', C);
      if (e && s.yi) tpNote(C, 'Aynı anda tek inşaat yapılır.');
    } else tpNote(C, '<b class="g">✅ En yüksek seviye</b>');
  });
}
function renderSubPage(s, ms, addAct) {
  const tp = $('spTrade'), b = s.sb, A = x => sendSettleAction(s.id, 'sb:' + x); tp.classList.add('tp');
  if (!b) {
    const L = tpCol(tp, '🎖️ Handaki adaylar'), R = tpCol(tp, '⚔️ Asker yoldaşların'), ne = lv => `${lv} asker/gün · talim ×${String(SB_MUL[lv]).replace('.', ',')} · ${SB_WAGE[lv]}🪙/gün`;
    for (const c of sbCand(s)) addAct(`🎖️ ${c.n} ${'★'.repeat(c.lv)} (${ne(c.lv)})`, 0, false, () => A('h:' + c.lv), 'btn primary sm', L);
    tpNote(L, 'Subaşı bu yer için çevredeki köylerden gönüllü toplar, garnizona götürür ve eğitir. Sen hedef sayıyı ve günlük harcama sınırını yazarsın.');
    const M = sbCmps(ms);
    for (const d of M) addAct(`⚔️ ${d.n} ${'★'.repeat(d.lv)} (${ne(d.lv)})`, 0, false, () => onay(`${d.n} yanından ayrılıp ${yerAd(s)} subaşısı olacak. Görevdeyken sana verdiği savaş desteği kesilir. İstediğin zaman geri alabilirsin. Emin misin?`, () => A('c:' + d.i), { y: 'Subaşı yap' }), 'btn primary sm', R);
    tpNote(R, M.length ? 'Görevi bitince yeniden yanına döner.' : 'Yanında asker meslekli yoldaş yok. Olsaydı onu da subaşı yapabilirdin.');
    return;
  }
  const L = tpCol(tp, `🎖️ ${b.n} ${'★'.repeat(b.lv)}`), R = tpCol(tp, '📋 Emirlerin'), n = mode === 'client' && !s.garT ? null : rosterTotal(s.gar || {}), y = rosterTotal(b.q || {});
  tpNote(L, `<div class="sb-r"><span>Garnizon</span><b>${n === null ? '?' : n} / ${b.tg}</b></div>${y ? `<div class="sb-r"><span>Yolda</span><b>${y} gönüllü</b></div>` : ''}<div class="sb-r"><span>Maaşı</span><b>${SB_WAGE[b.lv]}🪙 / gün</b></div><div class="sb-r"><span>Dün harcadığı</span><b>${b.sp}🪙</b></div><div style="margin-top:5px">“${b.m}”</div>`);
  if (b.o !== ms) { tpNote(R, `Emirleri ${names[b.o]} veriyor.`); return; }
  addAct('🔁 Görevden al', 0, false, () => onay(`${b.n} subaşılıktan alınacak.${b.c >= 0 ? ' Yoldaşın yeniden yanına döner.' : ''} Emin misin?`, () => A('x'), { y: 'Görevden al' }), 'btn sm', L);
  const st = (t, box) => { const r = document.createElement('div'); r.className = 'sb-st'; r.innerHTML = `<span>${t}</span>`; box.appendChild(r); return r; };
  const r1 = st(`Hedef asker sayısı: <b>${b.tg}</b>`, R);
  addAct('−5', 0, b.tg <= 5, () => A('t:' + (b.tg - 5)), 'btn sm', r1); addAct('+5', 0, b.tg >= 80, () => A('t:' + (b.tg + 5)), 'btn sm', r1);
  const r2_ = st('Günlük harcama sınırı', R);
  for (const v of SB_LM) addAct(`${v}🪙`, 0, false, () => A('l:' + v), 'btn sm' + (b.lm === v ? ' primary' : ''), r2_);
  tpNote(R, 'Asker alımı ve terfi parası senin kesenden çıkar, bu sınırı aşmaz. Kesende 40🪙 kalınca durur.');
}
