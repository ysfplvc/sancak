// ---------- 1.49.0: AŞAMA 6, 2. BÖLÜM — LORDLARI KENDİ TARAFINA ÇEKME, SOYLU YOLDAŞI BEY ATAMA ----------
// Şart: kendi krallığın kurulu olmalı ve lordla ilişki 50+ (yalnız köyü varsa 40+, kralına küsse 30+; soylu yoldaş eşiği düşürür).
// Bedel: altın + nüfuz. Lord ya yalnız (ordusuyla) gelir ya da toprağıyla (kale/şehir) gelir; toprağıyla gelirse eski krallığı öfkelenir.
// Giden lordun yerine eski krallığında yeni bir lord çıkar (havuz boşalmaz).
const WIN_COST = { free: [200, 5], solo: [500, 20], castle: [1500, 50], city: [2500, 80] };
const REPL_NAMES = {
  1: ['Kutlu Bey', 'Tarkan Bey', 'Ilgar Bey', 'Bilge Bey', 'Ayaz Bey', 'Oktay Bey'],
  2: ['Emir Nureddin', 'Emir Celal', 'Emir Tuğrul', 'Emir Rükneddin', 'Emir Hüsam', 'Emir Kılıç'],
  3: ['Dük Basil', 'Dük Manuel', 'Dük Ioannis', 'Dük Stefan', 'Dük Nikolaos', 'Dük Aleksios'],
  4: ['Boyar Mstislav', 'Boyar Yarop', 'Boyar Dobrin', 'Boyar Vadim', 'Boyar Rostik', 'Boyar Gleb'],
  5: ['Kont Otto', 'Kont Reinhard', 'Kont Albrecht', 'Kont Wilhelm', 'Kont Lothar', 'Kont Bruno']
};
// lordun kendi toprağı: oturduğu, krallığına ait, kralın tahtı olmayan kale ya da şehir
function lordLand(L) {
  return L.k > 0 ? landsOf(L).find(h => kingSeat(L.k) !== h) || null : null; // 1.81.0: beyi olduğu yer
}
// lord kralına küs mü: toprağı yok ya da krallığı senin krallığından belirgin zayıf
// 1.91.0: hiç toprağı yok, hakkı yendiği için kralına küsmüş
const lordSulky = L => L.k > 0 && (!estOf(L).length || lordKr(L) <= SULK_KR) || L.k > 0 && kingdomPower(L.k) < realmPower() * 0.8;
const winNeed = (slot, L) => L.k < 0 ? (L.ex === 0 ? 20 : 5) - Math.round(cmpB(slot, 'soylu') * 25) : (lordSulky(L) ? 30 : lordLand(L) ? 50 : 40) - (L.k > 0 && lordKr(L) <= -50 ? 10 : 0) - Math.round(cmpB(slot, 'soylu') * 50) + perNeed(slot, L) - (tkOn(L.k) ? 20 : 0); // 2.1.0: taht davası sürerken kolay ikna olur · 1.55.0: kişilik
const winCost = (L, land) => { const h = land && lordLand(L), c = WIN_COST[L.k < 0 ? 'free' : !land ? 'solo' : h && h.type === 'city' ? 'city' : 'castle']; const m = tkOn(L.k) ? 0.5 : 1; return [Math.round(c[0] * perCostMul(L) * m / 10) * 10, Math.round(c[1] * m)]; };
function winErr(slot, L, land) {
  const ps = PL(slot);
  if (L && rbAl(L.k)) return 'Ben zaten aynı dava için savaşıyorum.';
  if (L && tkOn(L.k)) { if (tkHz(L.k)) return 'Tahta yeni bir hükümdar çıktı. Önce onu dinleyeceğim.'; if (!rbS()) return 'Arkanızda bir karış toprak yok. Önce sancağınızı dikecek bir kale alın.'; }
  else if (!worldState.realm) return 'Önce kendi krallığını kurmalısın.';
  if (ps.sworn) return 'Bir krala yeminlisin; önce yemininden dön.';
  if (!L || L.dead || L.k === 0 || L.id === KARA_BEY) return 'Bu lord ikna edilemez.';
  if (L.army || L.sfr || L.st === 'siege' || L.st === 'march' || L.st === 'raid') return 'Lord şu an seferde; sonra konuşun.';
  const need = winNeed(slot, L);
  if (lrel(slot, L.id) < need) return `İlişki en az +${need} olmalı.`;
  if (land && !lordLand(L)) return 'Bu lordun kendi toprağı yok.';
  const [g, i] = winCost(L, land);
  if (ps.gold < g) return `${g}🪙 gerekir.`;
  if ((ps.inf || 0) < i) return `${i}🔷 nüfuz gerekir.`;
  return '';
}
// konuşma penceresine eklenen düğmeler (renderTalk içinden)
function winBtns(slot, L) {
  const dv = tkOn(L.k); if (!worldState.realm && !dv || L.k === 0 || rbAl(L.k) || L.id === KARA_BEY) return []; // 2.2.0: davalı krallığın lordu asilere katılır
  const h = lordLand(L), out = [], e1 = winErr(slot, L, false), e2 = h ? winErr(slot, L, true) : '';
  const [g1, i1] = winCost(L, false), wt = ikWait(slot, L.id) ? 'Cevabımı verdim. Birkaç gün sonra yine konuşuruz.' : ''; // 1.95.0
  const bd = (g, i) => `${g} dinar ve senin ${i} nüfuzun`;
  out.push([dv ? '🤝 Asilere katıl' : '🤝 Krallığıma katıl', '@ik:win1', false, 'btn info', e1 || wt ? { no: `“${dnr(e1 || wt)}”` } : { q: `“${dv ? 'Size katılırım' : 'Sancağına gelirim'}, ama bedeli var: ${bd(g1, i1)}.${L.k < 0 ? '' : ' Yalnız ordumla gelirim; kralım da bundan hoşlanmaz.'}”`, y: '🤝 Bedelini kabul et' }]);
  if (h) { const [g2, i2] = winCost(L, true); out.push(['🏰 Toprağınla birlikte katıl', '@ik:win2', false, 'btn info', e2 || wt ? { no: `“${dnr(e2 || wt)}”` } : { q: `“${yerAd(h)} ile birlikte gelirim. Bedeli ${bd(g2, i2)}. ${KINGDOMS[L.k].n} bunu savaş sebebi sayabilir.”`, y: '🏰 Bedelini kabul et' }]); }
  return out;
}
// ev sahibinde uygulanır (handleTalk içinden)
function lordWin(slot, L, land, say) {
  const err = winErr(slot, L, land);
  if (err) return say(`${L.n}: "${err}"`);
  const ps = PL(slot), old = L.k, [g, i] = winCost(L, land), h = land ? lordLand(L) : null, W = worldState, yn = tkOn(old) ? RB : 0;
  ps.gold -= g; ps.inf = r2((ps.inf || 0) - i);
  const kv = h ? vilsOf(h).filter(v => vilBey(v) === L) : []; dropEst(L); // 1.91.0: yalnız getirdiği kaleye bağlı köyleri onunla gelir
  L.k = yn; L.ex = undefined; L.kr = yn ? 25 : undefined; L.mr = 0; L.wrn = 0; L.inS = 0; L.st = 'idle'; L.tgt = -1; L.tgtL = 0; L.ord = 0; L.cd = 60; L.calm = 0; L.think = 2;
  if (h) {
    const gar = h.gar, gtx = h.gtx; setOwner(h, yn); h.gar = gar; h.gtx = gtx; h.bey = L.id; for (const v of kv) if (!v.fief) v.bey = L.id; // 1.81.0: kendi garnizonu ve beyliğiyle gelir; aynı yerde oturan öteki lordlar eski krallığın en yakın yerine taşınır
    for (const o of W.lords) if (o !== L && o.k === old && o.home === h.id) { const n = nearestSeat(old, o.x, o.z); o.home = n ? n.id : -1; }
    L.home = h.id;
  } else { const n = nearestSeat(yn, L.x, L.z); L.home = n ? n.id : -1; }
  addRel(slot, L.id, 15); knAdd(slot, L.id, 4);
  if (old > 0) { addKRel(slot, old, h ? -30 : -10); addRel(slot, KING_ID(old), h ? -40 : -15); }
  wnews(h ? `🏰 ${L.n}, ${h.name} ile birlikte ${KINGDOMS[old].n} hükümdarını bıraktı ve ${KINGDOMS[yn].n} sancağına geçti!`
    : `🤝 ${old < 0 ? `Bağımsız ${L.n}` : `${L.n}, ${KINGDOMS[old].n} hükümdarını bıraktı ve`} ${KINGDOMS[yn].n} sancağına katıldı.${yn ? '' : ' Ona bir yer verebilirsin.'}`, 1);
  if (h && !W.kw[old] && kFavor(slot, old) < 10) { // toprak kaybı savaş sebebi
    warTrust(old, false); W.kw[old] = 1; if (W.truce) W.truce[old] = 0; W.wars[old] = 0; warRec(old).g = 'def';
    wnews(`📯 ${KINGDOMS[old].n}, ${h.name} kaybını kabul etmedi ve ${KINGDOMS[0].n} krallığına savaş açtı!`, 1);
  }
  if (old > 0 && !tkRb(old, L)) spawnRepl(old); // 2.1.0: davada yerine yeni lord atanmaz
  if (yn) tkReady(); else if (h) checkVictory();
  lastRenderedSettleKey = '';
  say(`${L.n}: "${h ? `${h.name} artık ${yn ? 'sizin' : 'senin'} sancağının altında.` : yn ? 'Kılıcım artık davanıza hizmet edecek.' : 'Kılıcım artık senin krallığına hizmet edecek.'} Beni pişman etme${yn ? '' : ', hükümdarım'}."`);
}
// eski krallığa yeni lord (id 200+; kral kimlikleri 101-105 ile çakışmaz; kayıtta vl ile saklanır)
function spawnRepl(k) {
  const used = new Set(worldState.lords.map(l => l.n));
  const n = (REPL_NAMES[k] || []).find(x => !used.has(x)); if (!n) return;
  let id = 200; while (worldState.lords.some(l => l.id === id)) id++;
  const L = lordEco(spawnLord({ id, k, n }, LORD_GUARD)); worldState.lords.push(L);
  if (!L.dead) wnews(`🛡️ ${KINGDOMS[k].n} hükümdarı boşalan yere ${n} adlı yeni bir lord atadı.`);
}
// lord olmuş yoldaşlar bir daha hanlarda görünmez (PL(slot).cmpL; kayıtla ve ağla kendiliğinden taşınır)
const cmpIsLord = i => [0, 1].some(sl => { const ps = PL(sl); return !!ps && Array.isArray(ps.cmpL) && ps.cmpL.includes(i); });
