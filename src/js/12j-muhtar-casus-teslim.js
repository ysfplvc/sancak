// ---------- 1.89.0: MUHTAR VE KOMUTANLA GÖRÜŞME, KENDİLİĞİNDEN GELEN CASUS RAPORU, KALEYİ TESLİM İSTEME ----------
// Konuşma düğmesi: [yazı, iş, kapalı, sınıf, ek]. ek.no: şart tutmuyor, karşı taraf nedenini söyler.
// ek.q: karşı taraf bedelini söyler; oyuncu ek.y düğmesiyle onaylar. (renderTalk, 20)
const dnr = t => t.replace(/🪙/g, ' dinar').replace(/🔷/g, '');
const srelOf = s => s.type === 'village' ? s.rel || 0 : 0;
// Görev isteme düğmesi ve açık teklif (lord, kral, muhtar, komutan ortak)
function taskBtns(ms, gk, giver, lab) {
  const ps = PL(ms), t = ps.task;
  if (!t) return [[lab, 'task', false]];
  if (t.dn && t.gk === gk && t.giver === giver) return [['✅ İşin bittiğini bildir', 'trep', false, 'btn primary']]; // 1.95.0
  const my = t.gk === gk && t.giver === giver, out = [[lab, 'task', false, '', { no: my ? '“Sana verdiğim iş duruyor. Önce onu bitir.”' : '“Elinde başka bir iş var. Önce onu bitir.”' }]];
  if (!t.dn && (my || gk === 'v' || gk === 's')) out.push(['✖️ Görevi bırak', 'tdrop', false, '', { q: `“${my ? 'Sana güvenmiştim' : t.gn + ' senden haber bekliyor'}. Bırakırsan bu iş aranızı açar.”`, y: '✖️ Yine de bırak' }]);
  return out;
}
const elderOk = (sl, s) => !!s && canEnter(sl, s) && !hostileToPlayer(s.owner, sl) && !(s.raid > 0) && (s.type === 'village' || s.owner !== 0);
const nearBand = s => worldState.bandits.filter(b => !b.dead && !b.hunt && !b.hid && Math.hypot(b.x - s.x, b.z - s.z) < 260).sort((a, b) => Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z))[0];
function elderView(ms, s) {
  const v = s.type === 'village', ps = PL(ms), t = ps.task, r = v ? srelOf(s) : kFavor(ms, s.owner), btn = [];
  if (t && t.tgt === s.id && (t.ty === 'food' || t.ty === 'msg')) btn.push([t.ty === 'food' ? '📦 Erzağı teslim et' : t.carry === 'mal' ? '📦 Malları teslim et' : '✉️ Mektubu teslim et', 'deliver', false, 'btn primary', t.ty === 'food' && ps.food < 20 ? { no: '“Getirdiğin yetmez evlat; 20 erzak gerek.”' } : null]);
  const gv = gvActs(ms, s).filter(q => !q[2]), rica = (gv.map(q => /“[^”]*”/.exec(q[3] || '')).find(Boolean) || [])[0]; // 1.97.0: görev ve Yeşilova işleri; muhtar derdini kendi söyler
  for (const [l, a] of gv) btn.push([l, a, false, a === 'yo:no' ? 'btn' : 'btn primary']);
  btn.push(...taskBtns(ms, v ? 'v' : 's', s.id, '📜 Görev var mı?'), [v ? '🗣️ Köyün hâlini sor' : '🗣️ Bölgenin hâlini sor', 'chat', false]);
  return {
    title: v ? '👴 Köy muhtarı' : '🛡️ Garnizon komutanı', role: `${yerAd(s)} · ${KINGDOMS[s.owner].n}`, btn,
    info: [['Yer', s.name], ['İlişki', (r > 0 ? '+' : '') + r]],
    text: rica ? rica : v ? r >= 30 ? '“Hoş geldin evlat! Bu köyün kapısı sana hep açık.”' : r < 0 ? '“Yine mi sen… Söyle, ne istiyorsun?”' : '“Hoş geldin komutan. Köyümüz küçüktür ama derdi çoktur.”'
      : '“Buyur komutan. Surların ardında işimiz hiç bitmez.”'
  };
}
function talkElder(slot, id, a, say) {
  const s = SETTLEMENTS.find(x => x.id === id), p = worldState.parties[slot]; if (!elderOk(slot, s)) return;
  if (Math.hypot(p.x - s.x, p.z - s.z) > 45) return say(`${yerAd(s)} uzakta kaldı; kapısına git.`);
  if (gvAct(slot, s, a, say)) return; // 1.97.0
  if (a === 'task') { const e = s.type === 'village' ? offerTask(slot, 'v', s.id, `${s.name} muhtarı`, s.owner, s) : takeTask(slot, s); if (e) say(`“${e}”`); return; }
  if (a === 'deliver') {
    const t = PL(slot).task; handleSettlementAction(slot, s.id, 'deliver');
    return t && !PL(slot).task && say(t.gk === 'v' && t.giver === s.id ? '“Sözünün erisin. Köyümüz bunu unutmaz.”' : '“Tam vaktinde geldi. Gönderene selam söyle.”');
  }
  if (a === 'chat') {
    const b = nearBand(s), n = (s.pool || []).length, w = ksLive().filter(o => atWar(s.owner, o)).map(o => KINGDOMS[o].n);
    return say(`“${s.type === 'village' ? n ? `${n} delikanlı sancak altına girmeye hazır.` : 'Gençlerimiz tükendi; şimdilik gönüllü yok.' : w.length ? `${w.join(' ve ')} ile savaştayız; surları boş bırakamayız.` : 'Şimdilik barış var, askerler dinleniyor.'} ${b ? `${b.name} yakınlarda dolaşıyor, yolda dikkat et.` : 'Çevrede haydut izi yok.'}”`);
  }
}

// ---- Casus: ilk rapor 2 gün sonra, sonra 5 günde bir; pencere kendiliğinden açılır ----
const SPY_EVERY = 5;
function spyDay(sl) { // realmDay (12d) her gün çağırır
  const ps = PL(sl), d = worldState.day || 0; if (!ps.spies) return;
  for (const id in ps.spies) {
    const sp = ps.spies[id], s = SETTLEMENTS.find(x => x.id === +id);
    if (sp.u <= d || !spyTarget(sl, s)) { delete ps.spies[id]; if (s) ev(['k', `🕵️ ${names[sl]}: ${yerAd(s)} içindeki casusun geri döndü.`]); continue; }
    if (d >= (sp.n ?? sp.a)) { sp.r = (sp.r || 0) + 1; sp.n = d + SPY_EVERY; }
  }
}
let spyShown = {}; // bu ekranda gösterilen son rapor
function spyPrompt() {
  const sps = (PL(mySlot()) || {}).spies; if (!sps || talkUI || gameState !== 'world' || worldState.pending || encResult) return;
  const id = Object.keys(sps).find(k => (sps[k].r || 0) > (sps[k].s || 0) && spyShown[k] !== sps[k].a + '.' + sps[k].r); if (id === undefined) return;
  if (document.querySelector('.screen:not(.hidden)')) return; // açık bir pencerenin üstüne çıkmaz
  spyShown[id] = sps[id].a + '.' + sps[id].r; openTalk('S', +id); if (talkUI) sendTalk('seen');
}

// ---- Surların ardındaki lorddan teslim isteme ----
// Kuşatan güç / savunan güç oranı eşiği geçmeli. Açlık eşiği düşürür; onurlu lord, şehir ve kralın tahtı yükseltir.
function yieldNeed(slot, S, L) {
  const p = perOf(L);
  return Math.max(1.1, 3.2 - (S.hun || 0) / 100 * 1.8 + (p === 'onurlu' ? 0.5 : p === 'acgozlu' ? -0.5 : 0) + (S.type === 'city' ? 0.4 : 0) + (kingSeat(S.owner) === S ? 1 : 0) - clamp(lrel(slot, L.id) / 100, -0.3, 0.3));
}
function askYield(slot, L, say, way) {
  const S = SETTLEMENTS.find(x => x.id === L.inS - 1), W = worldState;
  if (!S || S.type === 'village' || S.owner !== L.k || !playerCanSiege(slot, S.owner) || S.fief) return;
  const in_ = sl => W.parties[sl].stv === S.id + 1 || inSiege(slot, S) && inSiege(sl, S), slots = [0, 1].filter(in_);
  if (!slots.includes(slot)) return say('“Ordun surlarımı sarmamış bile. Önce kuşat, sonra teslim iste.”');
  if (talkCd(slot, 'Y' + S.id) > 0) return say('“Cevabımı verdim. Kapı kapalı kalacak.”');
  const my = slots.reduce((t, sl) => t + calcRosterPower(W.parties[sl].roster, moraleOf(sl)), 0), foe = garPow(S) + W.lords.reduce((t, o) => t + (o.inS === S.id + 1 && !o.dead ? o.power : 0), 0);
  const q = my / Math.max(1, foe) / yieldNeed(slot, S, L) * (1 + wayScore(slot, L.id, way) * 0.6), r = waySay(slot, L.id, way, q >= 1); // 1.95.0: söylediğin söz
  if (q < 1) {
    setTalkCd(slot, 'Y' + S.id, DAY_SEC * 3);
    const ek = r === huyOf(L.id).ko ? `“${r}” ` : ''; // ters tepen söz huyunu ele verir
    return say(ek + (q > 0.75 ? '“Dayanacak gücümüz azalıyor… Ama bugün bu kapıyı açmam.”' : (S.hun || 0) >= 40 ? '“Açız ama ölmedik. Bu surlar daha çok sabah görür!”' : '“Bu orduyla mı? Surlarım senden büyüklerini gördü!”'));
  }
  const nm = yerAd(S), t = S.type === 'city' ? 180 : 120;
  for (const p of W.parties) if (p.stv === S.id + 1) p.stv = 0; S.hun = 0;
  captureSettlement(S, slots, 0);
  for (const sl of slots) { PL(sl).renown += 10; PL(sl).gold += Math.round(t / slots.length); }
  L.calm = 60; lastRenderedSettleKey = '';
  wnews(`🏳️ ${L.n}, ${nm} kapılarını ${names[slot]} önünde açtı; garnizon silahını bırakıp çekildi.`, 1);
  say(`“${r} Adamlarımın canına dokunma. Kapıları açın!”\n${nm} savaşsız teslim oldu; garnizon ve ${L.n} çekildi. (+10 ün)`);
}
