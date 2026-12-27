// ---------- 1.87.0: ORTAK YARDIMCILAR: yer adları, gün hesabı, oyunun kendi onay penceresi, komutanın sağlığı ----------
// Yerleşkenin türüyle adı: "Korint Kalesi", "Kızılkale Şehri"; köylerin adında "Köyü" zaten var
const yerAd = s => / (Köyü|Kalesi|Şehri)$/.test(s.name) ? s.name : `${s.name} ${s.type === 'city' ? 'Şehri' : s.type === 'castle' ? 'Kalesi' : 'Köyü'}`;
const yerE = s => yerAd(s) + '\'ne'; // "...'ne götür"
// Dokununca haritayı o yere ortalayan ad
const yerBag = (s, t) => `<b class="yer" data-yer="${s.id}">${t || yerAd(s)}</b>`;
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-yer]'); if (!b || gameState !== 'world') return;
  const s = SETTLEMENTS.find(x => x.id === +b.dataset.yer); if (!s) return;
  for (const m of document.querySelectorAll('.screen:not(.hidden)')) if (m.contains(b)) m.classList.add('hidden');
  lookAtMap(s.x, s.z);
});
// Dünya süresi (saniye) oyuncuya gün olarak gösterilir
const gunTxt = t => Math.max(1, Math.ceil(t / DAY_SEC)) + ' gün';
// Oyunun kendi onay penceresi (tarayıcının confirm kutusu yerine). o: { t başlık, y evet yazısı, d tehlikeli, tek yalnız Tamam }
let onayCb = null;
function onay(msg, cb, o = {}) {
  $('askT').textContent = o.t || 'Emin misin?';
  $('askM').textContent = String(msg).replace(/\s*Emin misin\?\s*$/, '');
  $('askY').textContent = o.y || (o.tek ? 'Tamam' : 'Evet'); $('askY').className = 'btn ' + (o.d ? 'danger' : 'primary');
  $('askN').classList.toggle('hidden', !!o.tek);
  onayCb = cb || null; $('askModal').classList.remove('hidden');
}
function onayBit(evet) { const f = onayCb; onayCb = null; $('askModal').classList.add('hidden'); if (evet && f) f(); }
$('askY').onclick = () => onayBit(true); $('askN').onclick = () => onayBit(false);
addEventListener('keydown', e => {
  if ($('askModal').classList.contains('hidden')) return;
  if (e.code === 'Escape' || e.code === 'Enter') { e.preventDefault(); onayBit(e.code === 'Enter'); }
  e.stopImmediatePropagation();
}, true);
// Komutanın sağlığı savaştan sonra da sürer (ps.hpf: 0-1). Yolda günde %8, yerleşkede %20 iyileşir; hekim yoldaş hızlandırır
const HP_MIN = 0.25; // ağır yaralı komutan savaşa en az bu canla girer
const hpfOf = sl => clamp(PL(sl).hpf ?? 1, 0.05, 1);
function woundIn() { for (const u of units) if (u.player >= 0) u.hp = Math.round(u.max * Math.max(HP_MIN, hpfOf(u.player))); }
function woundOut(sl) { const u = units.find(x => x.player === sl); if (u) PL(sl).hpf = u.dead ? 0.1 : clamp(Math.round(u.hp / u.max * 1000) / 1000, 0.1, 1); }
function healDay(sl, dt) {
  const ps = PL(sl), h = ps.hpf ?? 1; if (h >= 1) { ps.hpf = 1; return; }
  ps.hpf = Math.min(1, h + dt / DAY_SEC * (worldState.parties[sl].inS ? 0.2 : 0.08) * (1 + cmpB(sl, 'hekim')) * inHeal(sl));
}

// ---------- 1.88.0: PENCERELERİN SAĞ ÜSTÜNDEKİ SABİT X ----------
// Kaydırınca da yerinde durur (.xw yapışkan). X_DO: pencere kapanırken yapılacak özel iş; yazılmamışsa pencere yalnız gizlenir.
// Hikâye konuşmasında, saldırıya uğrayınca ve esir kararında X yoktur: orada karar verilmesi gerekir.
const KT = { on: 0 }; // 2.5.0: kuşatma testi (22b): 1 sürüyor, 2 bitti
const X_DO = {}, X_HTML = '<div class="xw"><button class="btn xbtn" data-kapat title="Kapat" aria-label="Kapat">✕</button></div>';
const pencereKapat = id => X_DO[id] ? X_DO[id]() : $(id).classList.add('hidden');
const xKoy = (id, fn) => { $(id).querySelector('.card').insertAdjacentHTML('afterbegin', X_HTML); if (fn) X_DO[id] = fn; };
const xGoster = (id, on) => $(id).querySelector('.xw').classList.toggle('hidden', !on);
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-kapat]'); if (b) pencereKapat(b.closest('.screen').id); });
// Esc: en üstteki pencereyi X'i varsa kapatır. Açık pencere varsa true döner.
function escKapat() {
  const L = [...document.querySelectorAll('.screen:not(.hidden)')].sort((a, b) => (+getComputedStyle(a).zIndex || 0) - (+getComputedStyle(b).zIndex || 0)), m = L.pop(); if (!m) return false;
  const x = m.querySelector('.xw:not(.hidden) .xbtn, .gw-h .xbtn'); if (x) x.click(); return true;
}
for (const id of ['cmdModal', 'partyModal', 'slotModal', 'gameMenu', 'setScreen', 'siegeModal', 'kingModal', 'realmModal', 'clanModal', 'encyModal', 'questModal', 'gunModal', 'olcModal', 'eventsModal', 'armyModal']) xKoy(id);
xKoy('dipModal', () => { $('dipModal').classList.add('hidden'); dipK = 0; renderKingdoms(); });
xKoy('talkModal', () => closeTalk()); xKoy('tutModal', () => bardClose()); xKoy('storyModal', () => closeStory());
xKoy('askModal', () => onayBit(false)); xKoy('encModal', () => { const b = $('encBtns').querySelector('[data-geri]'); if (b) b.click(); });
