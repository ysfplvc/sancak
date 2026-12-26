// ---------- 2.0.0: KÂHYA PENCERESİ, ZİYAFET HAZIRLIĞI, DAVET ULAĞI ----------
let zyUI = { sid: -1, sel: [] }; // hazırlık penceresi: hangi şehir, sofraya konacak yemekler
function openZy(sid) { zyUI = { sid, sel: [] }; openVenue('ziyafet'); }
function zySel(k) { const L = zyUI.sel; if (L.includes(k)) L.splice(L.indexOf(k), 1); else L.push(k); renderVenue(); }
Object.assign(window, { openZy, zySel });
const zyFoodAd = F => F.fd.map(k => { const f = FOODS.find(x => x.k === k); return f ? `${f.ic} ${f.n}` : ''; }).join(', ');
const zyLeft = n => n <= 0 ? 'bugün' : `${n} gün sonra`;
function salVenHtml(id, sl, ps, row, bt) {
  const W = worldState, d = W.day || 0; let h = '';
  if (id === 'kahya') {
    const s = salS(sl), F = zyAt(s), k = kingAt(s), S = salDvn(s), B = k ? null : plcLord(s), L = W.lords.filter(q => q.inS === s.id + 1 && !q.dead && !q.pr && !q.cu && q !== B && !isNemesis(q));
    const own = k ? `👑 ${KINGS[k].n} burada.` : B ? `🛡️ ${B.n}, ${B.inS === s.id + 1 && !B.dead ? 'burada' : 'şu an şehir dışında'}.` : ownPlace(sl, s) ? 'Burası senin. Tahta oturabilirsin.' : 'Efendimiz şu an burada değil.';
    h += row('🏰 Ev sahibi', own, '') + row('👥 Konuk lordlar', L.length ? [...new Set(L.map(kn_))].map(a => `<b>${a}:</b> ${L.filter(q => kn_(q) === a).map(q => q.n).join(', ')}`).join('<br>') : 'Şu an konuk lord yok.', '');
    h += tkKahya(s, row); // 2.1.0
    if (S) h += row('🏛️ Divan toplandı', 'Lordların arasına gir ve Eylem\'e bas. Oyunu burada verirsen bir oy fazla sayılır.', '');
    if (F && F.ph === 'var') {
      const T = W.tour, q = zyPs(sl, F), in_ = zyIn(F, sl);
      h += row(`🍷 Ziyafet (${Math.max(1, F.end - d)} gün daha)`, `Ev sahibi: ${zyAd(F)}. ${ZY_AD[zyLv(F)]} sofra: ${zyFoodAd(F)}.${in_ ? ` Bugün ${ZY_KAD - q.n} kadeh kaldırabilirsin.` : ' Adın davetliler arasında yok.'}`, '');
      if (T && T.sid === s.id && T.end > d) h += row('🏆 Turnuva', T.won ? `Şampiyon: ${T.won}` : `Şehrin arenasında, ${T.end - d} gün daha.`, '');
      const H = zyHere(F).map(x => x.id), K = (W.zy.ks || []).filter(x => H.includes(x.a) && H.includes(x.b));
      if (in_) for (const x of K) h += row('😠 Küs lordlar', `${lordById(x.a).n} ile ${lordById(x.b).n}, ${x.w} konuşmuyor. İkisini de ikna edersen barışırlar.`, '');
    } else if (F) h += row(`🍷 Ziyafet ${zyLeft(F.st - d)} başlıyor`, `Ev sahibi: ${zyAd(F)}. Lordlar yolda.`, '');
    if (zyMine(sl, s)) h += row('🍷 Ziyafet hazırlığı', 'Lordları şehrine çağır, sofrayı kur.', `<button class="btn xs primary" onclick="openZy(${s.id})">Hazırlığa bak</button>`);
    return [s.name, h];
  }
  const s = setlOf(zyUI.sid), F = zyAt(s), f = foodsOf(ps), sub = `Hazine: ${ps.gold}🪙`; if (!s) return [sub, h];
  const yem = (sec, i) => FOODS.map(x => { const on = sec.includes(x.k), var_ = f[x.k] >= ZY_FOOD; return row(`${x.ic} ${x.n}`, on ? '' : `Elinde ${f[x.k]} var`, i(x.k, on, var_)); }).join('');
  if (F) {
    if (F.h !== 1000 + sl) return [sub, row(`🍷 ${zyAd(F)} ziyafet veriyor`, F.ph === 'var' ? 'Ziyafet sürüyor.' : `${cap1(zyLeft(F.st - d))} başlıyor.`, '')];
    const H = zyHere(F), y = F.g.map(lordById).filter(L => L && L.zy === F.id && !H.includes(L));
    h += row(F.ph === 'var' ? `🍷 Ziyafet sürüyor (${Math.max(1, F.end - d)} gün daha)` : `🍷 Ziyafet ${zyLeft(F.st - d)} başlıyor`, `${H.length ? `Gelenler: ${H.map(L => L.n).join(', ')}.` : 'Henüz gelen yok.'}${y.length ? ` Yoldakiler: ${y.map(L => L.n).join(', ')}.` : ''}${F.at[sl] ? '' : ' Ziyafet sürerken salona gir; gelmezsen kazancın yarıya iner.'}`, '');
    h += `<div class="sec-h">${ZY_AD[zyLv(F)]} sofra (${F.fd.length} çeşit)</div>` + yem(F.fd, (k, on, v) => on ? bt('✔ Sofrada', '', '', '', true) : bt(`Ekle (−${ZY_FOOD})`, 'zy', `ek:${F.id}:${k}`, 'btn xs', !v)); return [sub, h];
  }
  const e = zyHostErr(sl, s); if (e) return [sub, row('🍷 Şimdi ziyafet verilemez', e, '')]; const G = zyCand(s.owner, s, sl), c = priceOf(sl, ZY_COST), sec = zyUI.sel = zyUI.sel.filter(k => f[k] >= ZY_FOOD), v = sec.length ? ZY_AD[zyLv({ fd: sec })] : 'Boş';
  h += `<div class="sec-h">${v} sofra (${sec.length} çeşit)</div><div class="tp-note" style="margin:0 0 4px">3 çeşit zengin, 5 çeşit görkemli sofra olur. Sofra ne kadar iyiyse ilişki ve ün o kadar artar.</div>`;
  h += yem(sec, (k, on, v2) => !v2 ? bt('Yetmiyor', '', '', '', true) : `<button class="btn xs${on ? ' primary' : ''}" aria-pressed="${on}" onclick="zySel('${k}')">${on ? '✔ Sofrada' : `Sofraya koy (${ZY_FOOD})`}</button>`);
  h += `<div class="sec-h">Davetiyeler</div>` + row(`👥 Gelebilecek ${G.length} lord`, G.map(L => `${L.n} (${zyWay(L, s)} gün)`).join(', ') + '. Hepsi gelince ziyafet başlar, 5 gün sürer; şehirde turnuva da olur.', !sec.length ? bt('Önce yemek seç', '', '', '', true) : ps.gold < c ? bt(`${c}🪙 gerekir`, '', '', '', true) : bt(`Davet et (${c}🪙)`, 'zy', `ver:${s.id}:${sec.join('.')}`));
  return [sub, h];
}
const kn_ = L => L.k > 0 ? KINGDOMS[L.k].n : L.k < 0 ? 'bağımsız' : dynName();
// ---- Davet ulağı ----
function zyView(ms, o) {
  const F = zyById(o.f), s = F && setlOf(F.sid), g = F ? F.st - (worldState.day || 0) : 0; if (!F) return { title: '🍷 Ulak', role: 'Davet', text: '“Ziyafet dağıldı, efendim.”', btn: [['Tamam', 'no', false]] };
  return { title: '🍷 Ulak', role: 'Ziyafet daveti', text: `“${zyAd(F)} seni ${yerAd(s)} salonundaki ziyafete çağırıyor. ${F.ph === 'var' ? 'Ziyafet başladı.' : `Ziyafet ${g} gün sonra başlar, ${ZY_STAY} gün sürer.`} Şehirde turnuva da olacak. Geleceğini söyleyeyim mi?”`, btn: [['🍷 Geleceğim', 'yes', false, 'btn primary'], ['✖️ Gelemem', 'no', false]] };
}
function zyEv(slot, o, a, say) {
  const F = zyById(o.f); if (!F) return say('Ulak: “Ziyafet dağıldı, efendim.”'); if (a !== 'yes') return say('Ulak: “Anladım. Selamını iletirim.”');
  F.ok[slot] = 1; say(`Ulak: “Haberini götürüyorum. Seni ${yerAd(setlOf(F.sid))} salonunda bekleyecekler.”`);
}
// ---- Görevler ekranı ve yerleşke notu ----
function zyQuest(ms) {
  const d = worldState.day || 0;
  return zyList().filter(F => zyIn(F, ms) && (F.h === 1000 + ms || !F.at[ms])).map(F => { const s = setlOf(F.sid), v = F.ph === 'var';
    return ['zy' + F.id + F.ph, `🍷 ${F.h === 1000 + ms ? 'Ziyafetin' : 'Ziyafet daveti'}`, `${F.h === 1000 + ms ? '' : `${zyAd(F)} seni çağırıyor. `}Yer: ${yerBag(s)}. ${v ? `Ziyafet sürüyor, ${Math.max(1, F.end - d)} gün daha.` : `${cap1(zyLeft(F.st - d))} başlıyor.`}${F.ok[ms] ? ' Geleceğini söyledin.' : ''}`]; });
}
const zyNote = s => { const F = zyAt(s), d = worldState.day || 0; return F ? [F.ph === 'var' ? `🍷 Salonda ziyafet var (${Math.max(1, F.end - d)} gün)` : `🍷 Ziyafet ${zyLeft(F.st - d)} başlıyor`] : []; };
