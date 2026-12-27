// ---------- 2.3.0: ZORLUK AYARI VE SEFER GÜNLÜĞÜ ----------
// Zorluk seferin kendi ayarıdır (worldState.zor): kayda ve misafire gider, ev sahibi değiştirir. Eski kayıtlar Normal'dir; Normal'de bütün çarpanlar 1'dir.
// al: komutanın aldığı hasar · as: yanındaki askerlerin aldığı hasar · mas: birlik maaşı · gan: savaş ganimeti · yar: düşenin yaralı kurtulma şansına ek · ces: düşmanın peşine düşmek için aradığı güç
const ZOR = {
  k: { n: 'Kolay', d: 'Daha az hasar alırsın, maaşlar düşüktür, ganimet boldur. Düşman peşine daha zor düşer.', al: 0.6, as: 0.85, mas: 0.75, gan: 1.25, yar: 0.2, ces: 1.3 },
  n: { n: 'Normal', d: 'Oyunun dengeli hâli.', al: 1, as: 1, mas: 1, gan: 1, yar: 0, ces: 1 },
  z: { n: 'Zor', d: 'Daha çok hasar alırsın, maaşlar yüksektir, ganimet azdır. Düşman gözünü daha kolay karartır.', al: 1.3, as: 1.12, mas: 1.2, gan: 0.85, yar: -0.12, ces: 0.88 }
};
const ZOR_KEYS = ['k', 'n', 'z'];
const zorKey = v => ZOR[v] ? v : 'n';
const zorOf = () => ZOR[(worldState && worldState.zor) || 'n'] || ZOR.n;
const zorDmg = t => t.player >= 0 ? zorOf().al : t.team === 0 ? zorOf().as : 1;
const zorYuz = v => { const d = Math.round((v - 1) * 100); return d ? (d > 0 ? '+' : '−') + '%' + Math.abs(d) : 'değişmez'; };
const zorTxt = k => { const z = ZOR[k]; return k === 'n' ? z.d : `${z.d}<br><small>Aldığın hasar ${zorYuz(z.al)} · askerlerin aldığı ${zorYuz(z.as)} · maaş ${zorYuz(z.mas)} · ganimet ${zorYuz(z.gan)}</small>`; };
function zorSet(k) { // ayarlardan; yalnız ev sahibi
  if (mode === 'client' || !ZOR[k] || worldState.zor === k) return;
  worldState.zor = k; for (const sl of activeSlots()) gunYaz(sl, '⚖️', `Zorluk ${ZOR[k].n} yapıldı.`);
  if (mode === 'host') ev(['k', `⚖️ Zorluk: ${ZOR[k].n}`]);
}
function zorRender() { // ayarlar ekranındaki satır
  const on = gameState !== 'menu', k = zorKey(worldState && worldState.zor);
  $('zorBox').classList.toggle('hidden', !on); if (!on) return;
  $('zorBtns').querySelectorAll('button').forEach(b => { b.classList.toggle('on', b.dataset.z === k); b.disabled = mode === 'client'; });
  $('zorNot').innerHTML = zorTxt(k) + (mode === 'client' ? '<br>Ortak oyunda zorluğu odayı kuran seçer.' : '');
}

// ---- Sefer günlüğü ----
// PL(slot).gl = { t0 ilk gün, s: sayaçlar, e: [[gün, simge, yazı]] } (en çok GUN_MAX satır)
// sayaçlar: w kazanılan, l kaybedilen, r çekilinen savaş · k komutanın indirdiği · f şehit/kayıp asker · a alınan, y elden çıkan yer · g biten görev · h biten yan hikâye · yd ayrılan yoldaş · es esir düşme
const GUN_MAX = 80;
function gunOf(slot) {
  const ps = PL(slot);
  if (!ps.gl || !ps.gl.s) ps.gl = { t0: worldState.day || 0, s: { w: ps.bw || 0 }, e: [] }; // eski kayıt: kazanılan savaş sayacı 1.57'den beri tutuluyor
  return ps.gl;
}
function gunYaz(slot, ic, t) { const G = gunOf(slot); G.e = G.e.concat([[worldState.day || 0, ic, t]]).slice(-GUN_MAX); }
function gunSay(slot, k, n = 1) { const s = gunOf(slot).s; if (n) s[k] = (s[k] || 0) + n; }
function gunSavas(slot, enc, out, lost) { // finalizeBattleRewards'tan, her katılan için
  const n = enc && enc.name ? String(enc.name).replace(/<[^>]*>/g, '').trim() : 'düşman', kd = enc ? enc.kind : 'field', S = enc && kd === 'siege' ? setlOf(enc.targetId) : null;
  const D = enc && enc.defend ? setlOf(enc.defend - 1) : null, kay = lost > 0 ? ` ${lost} asker kaybettin.` : ' Kimseyi kaybetmedin.';
  gunSay(slot, out === 'win' ? 'w' : out === 'retreat' ? 'r' : 'l'); gunSay(slot, 'k', bxp.kills[slot] || 0); gunSay(slot, 'f', lost);
  if (out === 'win') {
    if (D) gunYaz(slot, '🛡️', `${yerAd(D)} savunuldu.${kay}`);
    else if (kd === 'lord') gunYaz(slot, '⚔️', `${n} sahada yenildi.${kay}`);
    else if (kd === 'hideout') gunYaz(slot, '🔥', `Haydut sığınağı basıldı.${kay}`);
    else if (kd === 'caravan') gunYaz(slot, '💰', `${n} yağmalandı.`);
    else if (gunOf(slot).s.w === 1) gunYaz(slot, '🗡️', 'İlk savaşını kazandın.');
  } else if (out === 'retreat') gunYaz(slot, '🚩', `${S ? yerAd(S) + ' önünden' : n + ' karşısından'} çekildin.${kay}`);
  else { gunYaz(slot, '☠️', `${S ? yerAd(S) + ' önünde' : n + ' karşısında'} yenildin.${kay}`); if (out === 'captive') { gunSay(slot, 'es'); gunYaz(slot, '⛓️', 'Esir düştün.'); } }
}
function gunAl(slots, s, how) { for (const sl of slots) { gunSay(sl, 'a'); gunYaz(sl, '🏰', `${yerAd(s)} alındı${how || ''}.`); } }
function gunKayip(s, prev, owner, fief) { // setOwner'dan: yer oyuncunun elinden çıktı
  if (owner === prev || !(prev === 0 || fief)) return;
  for (const sl of prev === 0 ? activeSlots() : [fief - 1]) if (PL(sl)) { gunSay(sl, 'y'); gunYaz(sl, '🏚️', `${yerAd(s)} elden çıktı${KINGDOMS[owner] ? `: ${KINGDOMS[owner].n}` : ''}.`); }
}
function gunHepsi(ic, t) { for (const sl of activeSlots()) gunYaz(sl, ic, t); }

function gunHtml(ms) {
  const G = PL(ms).gl || { t0: worldState.day || 0, s: {}, e: [] }, s = G.s, d = worldState.day || 0, top = (s.w || 0) + (s.l || 0) + (s.r || 0);
  const T = [['Seferin günü', d + 1], ['Kazanılan savaş', s.w || 0], ['Kaybedilen savaş', s.l || 0], ['Çekilinen savaş', s.r || 0], ['Alınan yer', s.a || 0], ['Elden çıkan yer', s.y || 0], ['Senin indirdiğin', s.k || 0], ['Kaybedilen asker', s.f || 0], ['Biten görev', s.g || 0], ['Biten hikâye', s.h || 0], ['Ayrılan yoldaş', s.yd || 0], ['Esir düşme', s.es || 0]];
  let h = `<div class="gun-t">${T.map(([a, b]) => `<div><b>${b.toLocaleString('tr-TR')}</b><span>${a}</span></div>`).join('')}</div>`;
  if (top) h += `<div class="pbar" title="Kazanma oranı"><i style="width:${Math.round((s.w || 0) / top * 100)}%"></i></div><div style="font-size:11.5px;opacity:.85;text-align:left">Kazanma oranı: %${Math.round((s.w || 0) / top * 100)} · Zorluk: ${zorOf().n}</div>`;
  if (G.t0 > 0) h += `<div class="list-row" style="opacity:.75;margin-top:8px">Günlük ${dateText(G.t0)} gününden beri tutuluyor; daha eskisi yazılı değil.</div>`;
  let last = '';
  for (const [g, ic, t] of G.e.slice().reverse()) {
    const m = dateText(g).match(/^(\S+) (\d+), (\d+)$/) || ['', '', g + 1, ''], sz = `${m[1]} ${m[3]}`;
    if (sz !== last) { h += `<div class="sec-h">${SEASON_IC[Math.floor(g / SEASON_DAYS) % 4]} ${sz}</div>`; last = sz; }
    h += `<div class="list-row gun-r"><span>${m[2]}</span><b>${ic}</b><div>${t}</div></div>`;
  }
  return h + (G.e.length ? '' : '<div class="list-row" style="opacity:.7;margin-top:8px">Günlük daha boş. İlk savaşın buraya yazılacak.</div>');
}
function gunAc() { $('questModal').classList.add('hidden'); $('gunBody').innerHTML = gunHtml(mySlot()); $('gunModal').classList.remove('hidden'); }
