// ---------- 1.76.0: ARENADA SİLAH TALİMİ (kılıç ve kalkan dersi) ----------
// Arena Ustası'yla adım adım: dört vuruş yönü, blok, yönlü blok, karşı blok (1.93.0), sonunda kısa bir düello. Kimse ölmez; düello kaybedilse de ders biter.
// Hepsi ev sahibinde yürür; ders kutusunun yazısı ev(['les', oyuncu, adım, not]) ile oyuncunun kendi ekranında çıkar.
const LES_ARR = { 1: '⬆️', 2: '➡️', 3: '⬅️', 4: '⬇️' };
const LESSON = [
  { k: 'a', d: 1, n: 'Yukarıdan vuruş', w: 'YUKARI' },
  { k: 'a', d: 2, n: 'Sağdan vuruş', w: 'SAĞA' },
  { k: 'a', d: 3, n: 'Soldan vuruş', w: 'SOLA' },
  { k: 'a', d: 4, n: 'Saplama', w: 'AŞAĞI' },
  { k: 'b', d: 0, a: 1, n: 'Blok', w: '' },
  { k: 'b', d: 2, a: 3, n: 'Sağdan gelen vuruş', w: 'SAĞA' },
  { k: 'b', d: 3, a: 2, n: 'Soldan gelen vuruş', w: 'SOLA' },
  { k: 'b', d: 1, a: 1, n: 'Yukarıdan gelen vuruş', w: 'YUKARI' },
  { k: 'c', d: 1, a: 1, n: 'Karşı blok', w: 'YUKARI' }, // 1.93.0
  { k: 'd', n: 'Kısa düello', w: '' }
];
const LES_DUEL = LESSON.length - 1, LES_TRY = 5; // bir blok adımı 5 denemede de olmazsa geçilir
function lesText(i) {
  const L = LESSON[i], t = isTouch;
  if (L.k === 'a') return `Ustaya yaklaş. ${t ? `<b>SALDIR</b> tuşuna bas, parmağını <b>${L.w}</b> kaydır ve bırak.` : `Fareyi <b>${L.w}</b> oynat ve hemen sol tıkla.`}`;
  if (L.k === 'b' && !L.d) return `Usta sana vuracak. Ona bak ve ${t ? '<b>BLOK</b> tuşunu' : '<b>sağ fare tuşunu</b>'} basılı tut.`;
  if (L.k === 'b') return `${t ? `<b>BLOK</b> tuşunu basılı tutarken parmağını <b>${L.w}</b> kaydır` : `<b>Sağ fare tuşunu</b> basılı tutarken fareyi <b>${L.w}</b> oynat`}. Doğru yön daha az yorar.`;
  if (L.k === 'c') return `Usta yukarıdan vuracak. Kılıcı inerken sen de aynı anda ${t ? `<b>SALDIR</b> ile <b>${L.w}</b> kaydırıp` : `fareyi <b>${L.w}</b> oynatıp sol tıkla,`} vur. Kılıçlar çarpışır, vuruşu bloklarsın.`;
  return `Şimdi öğrendiklerini dene. Kaybetsen de ders tamam sayılır.`;
}
function lesShow(slot, i, note) {
  if (slot !== mySlot()) return;
  let el = $('lesBox');
  if (!el) { el = document.createElement('div'); el.id = 'lesBox'; document.body.appendChild(el); }
  clearTimeout(el._t); if (!i) $('toast').style.opacity = '0'; // ilk adımda önceki bildirim kutuyu örtmesin
  if (i < 0) { el.classList.remove('show'); return; }
  const L = LESSON[i];
  el.innerHTML = `<b>${L.d ? LES_ARR[L.d] + ' ' : ''}${L.n}<i>${i + 1}/${LESSON.length}</i></b><span>${lesText(i)}</span>${note ? `<em>${note}</em>` : ''}`;
  el.classList.add('show');
  if (L.k === 'd') el._t = setTimeout(() => el.classList.remove('show'), 7000);
}
const lesOn = () => { const A = siegeState.arena; return A && A.les && !A.fin && A.les.i < LES_DUEL ? A.les : null; };
function lesStart(A, slot, tr) { A.les = { i: 0, slot, tr: tr.id, w: 0, c: 0, tell: 0, n: 0 }; tr.les = 1; ev(['les', slot, 0, '']); }
function lesNext(ls, msg) {
  ls.i++; ls.n = 0; ls.tell = 0; ls.w = 1.4;
  const A = siegeState.arena, u = units.find(q => q.player === ls.slot && q.arena), tr = units.find(q => q.id === ls.tr);
  ev(['les', ls.slot, ls.i, msg]);
  if (ls.i === LES_DUEL && tr && u) { // düello: ikisi de dinlenmiş başlar
    A.t = 0; tr.les = 0; tr.hp = tr.max = 110; tr.cd = 1.8; tr.atk = 0; tr.tgt = u; u.hp = u.max; u.sta = 100;
  }
}
const lesSay = (ls, m) => ev(['les', ls.slot, ls.i, m]);
const LES_DN = { 1: 'yukarıdan', 2: 'sağdan', 3: 'soldan', 4: 'saplama', 7: 'yukarıdan', 8: 'yukarıdan' };
// strike() içinden: oyuncunun ustaya değen vuruşu
function lesHit(u, t) {
  const ls = lesOn(); if (!ls) return;
  const L = LESSON[ls.i];
  if (u.player === ls.slot && t.id === ls.tr && L.k === 'a') {
    if (u.atk === L.d) lesNext(ls, 'Güzel! Sıradaki:'); else lesSay(ls, `Bu vuruş ${LES_DN[u.atk] || 'başka'} oldu; bir daha dene.`);
  } else if (u.id === ls.tr && L.k === 'b') lesMiss(ls, 'Vuruş geçti. Ustaya bak ve bloğu tut.');
  else if (u.id === ls.tr && L.k === 'c') lesMiss(ls, (t.atk ? kbDir(t.atk) !== BLK_NEED[u.atk] ? 'Yön tutmadı: kırmızı okun yönüne vur.' : 'Erken vurdun: kılıç inmeye başlayınca vur.' : 'Geç kaldın: kırmızı oku görünce vur.'));
}
// strike() içinden: tutulan vuruş (ok: 1 doğru yön, 0 yönsüz, −1 ters yön)
function lesBlock(u, t, ok) {
  const ls = lesOn(); if (!ls || u.id !== ls.tr || t.player !== ls.slot) return;
  const L = LESSON[ls.i]; if (L.k === 'c') return lesMiss(ls, 'Tuttun ama bu kez bloğa basma; sen de vur.');
  if (L.k !== 'b') return;
  if (!L.d || ok > 0) lesNext(ls, L.d ? 'Doğru yön! Neredeyse hiç yorulmadın.' : 'Tuttun! Şimdi bloğa yön ver:');
  else lesMiss(ls, ok < 0 ? 'Tuttun ama ters yöndü, çok yordu. Bir daha.' : 'Tuttun; şimdi kaydırarak yön de ver.');
}
// kbDo() içinden: kılıçlar çarpıştı
function lesKb(u, t) { const ls = lesOn(); if (ls && u.id === ls.tr && t.player === ls.slot && LESSON[ls.i].k === 'c') lesNext(ls, 'Kılıçlar çarpıştı! Şimdi son adım:'); }
function lesMiss(ls, m) {
  if (++ls.n >= LES_TRY) return lesNext(ls, 'Bu da zamanla oturur. Devam:');
  ls.tell = 0; ls.w = 1; lesSay(ls, m);
}
// Usta (aiUpdate yerine): vuruş derslerinde durup yüzünü döner; blok derslerinde yaklaşır, bekler ve bildirilen yönden vurur
function lesTrainer(tr, dt) {
  const ls = lesOn(), u = ls && units.find(q => q.player === ls.slot && q.arena); tr.block = 0; tr.tgt = null;
  if (!u) { tr.vx *= 0.8; tr.vz *= 0.8; return; }
  const L = LESSON[ls.i], d = Math.hypot(u.x - tr.x, u.z - tr.z);
  u.hp = u.max; tr.hp = tr.max; u.sta = Math.max(u.sta, 55);
  if (L.k !== 'a' && d > 2.1 && !tr.atk) { siegeMove(tr, u.x, u.z * siegeState.sw, dt, 2.4); if (d > 2.3) return; }
  else { tr.vx *= 0.7; tr.vz *= 0.7; tr.yaw = tr.aim = turnTo(tr.yaw, Math.atan2(u.x - tr.x, u.z - tr.z), 7 * dt); }
  if (L.k === 'a' || tr.atk || tr.stagger > 0) return;
  if ((ls.w -= dt) > 0) return;
  startAtk(tr, L.a); ls.w = L.k === 'c' ? 2.6 : 2.2;
}
// Arena bitince (endArenaMatch): düelloya kadar gelen dersi tamamlamış sayılır
function lesEnd(A) {
  const ls = A.les; ev(['les', ls.slot, -1]); if (ls.i < LES_DUEL) return false;
  const q = worldState.quest;
  if (q && q.step === 4 && !q.tr && !q.skip) { q.tr = 1; ev(['k', '🎯 Talim bitti. Şimdi Kayıbalık yakınındaki çapulcu çetesini bul (haritada turkuaz işaretli).']); }
  if (!(PL(ls.slot).eq || {}).k) ev(['k', '🛡️ Tahta kalkan arenanındı. Kendi kalkanını demirciden alabilir ya da yağmada bulabilirsin.']);
  return true;
}
const stNeedLes = () => { const q = worldState.quest; return !!q && !q.skip && q.step === 4 && !q.tr; }; // hikâyenin talim hedefi
