// ---------- 1.76.0: YÖNLÜ BLOK ----------
// Blok tuşu tut · kaydır · bırak: kaydırılan yön bloğun yönüdür. Doğru yön az, yönsüz normal, ters yön çok yorar; hepsi vuruşu tutar.
// bd (ekrandaki yön): 1 yukarı, 2 sağ, 3 sol, 4 aşağı, 0 yönsüz. Karşındakinin sağdan vuruşu (2) senin soluna gelir.
const BLK_NEED = { 1: 1, 2: 3, 3: 2, 4: 4, 7: 1, 8: 1 }, BLK_K = { 1: 0.5, 0: 1, '-1': 1.5 };
const blkOk = (atk, bd) => !bd ? 0 : BLK_NEED[atk] === bd ? 1 : -1;
let blkDir = 0;
const blkArr = { 0: '', 1: '▲', 2: '▶', 3: '◀', 4: '▼' };
function setBlkDir(d) { if (d === blkDir) return; blkDir = d; $('bBlk').dataset.d = blkArr[d]; }
const bBlk = $('bBlk'); let blkPid = null, blx = 0, bly = 0;
bBlk.addEventListener('pointerdown', e => {
  e.stopPropagation(); bBlk.setPointerCapture(e.pointerId); blkPid = e.pointerId; blx = e.clientX; bly = e.clientY;
  setBlkDir(0); blockHeld = true; bBlk.classList.add('on');
});
bBlk.addEventListener('pointermove', e => {
  if (e.pointerId !== blkPid) return;
  const dx = e.clientX - blx, dy = e.clientY - bly, m = Math.hypot(dx, dy); if (m < 14) return;
  setBlkDir(swipeDir(dx, dy));
  if (m > 44) { blx = e.clientX - dx * 30 / m; bly = e.clientY - dy * 30 / m; } // parmak uzaklaşınca merkez peşinden gelir: ters yöne çevirmek kolay olsun
});
for (const t of ['pointerup', 'pointercancel']) bBlk.addEventListener(t, e => { if (e.pointerId !== blkPid) return; blkPid = null; blockHeld = false; setBlkDir(0); bBlk.classList.remove('on'); });
// Masaüstü: sağ tuş (ya da Q) basılıyken farenin belirgin hareketi yönü seçer
function blkMouse() {
  if (isTouch && blkPid !== null) return;
  if (!(blockHeld || keys.has('KeyQ'))) return setBlkDir(0);
  if (Math.hypot(rdx, rdy) > (blkDir ? 40 : 16)) setBlkDir(swipeDir(rdx, rdy));
}
// Ekrandaki işaretler: kırmızı ok gelen vuruşun yönü, altın ok kendi bloğun
const blkCue = document.createElement('div'); blkCue.id = 'blkCue';
blkCue.innerHTML = [1, 2, 3, 4].map(d => `<i class="d${d}">${blkArr[d]}</i>`).join('') + '<b></b>';
$('hud').appendChild(blkCue);
let cueSig = '', cueT = 0;
function blkCueUI(ulist, me, dt) {
  let inc = 0, bd = 9;
  const on = me && !me.dead && !me.rangedMode && !(me.kd || me.kdT > 0);
  if (on) for (const u of ulist) {
    if (u.team === me.team || u.dead || u.rangedMode || !BLK_NEED[u.atk] || (u.atkT || 0) > ATK_STRIKE || (siegeState.arena && !u.arena !== !me.arena)) continue;
    const dx = me.x - u.x, dz = me.z - u.z, d = Math.hypot(dx, dz);
    if (d > (u.mounted ? 5 : 3.4) || d > bd || Math.abs((u.yOffset || 0) - (me.yOffset || 0)) > 2.2) continue;
    if (Math.abs(angDiff(Math.atan2(dx, dz), u.aim)) > 0.8 || Math.abs(angDiff(Math.atan2(-dx, -dz), camYaw)) > 1.25) continue;
    bd = d; inc = BLK_NEED[u.atk];
  }
  if (cueT > 0 && (cueT -= dt) <= 0) blkCue.lastChild.className = '';
  const s = inc + '|' + (on && blkDir || 0); if (s === cueSig) return; cueSig = s;
  for (let i = 0; i < 4; i++) { const c = blkCue.children[i].classList; c.toggle('in', inc === i + 1); c.toggle('my', !!on && blkDir === i + 1); }
}
// Tutulan vuruşun sonucu (ev 'bk'): kısa yazı
function blkNote(slot, ok) {
  if (slot !== mySlot()) return;
  cueNote(ok > 0 ? 'Doğru yön' : ok < 0 ? 'Ters yön' : 'Blok', ok > 0 ? 'ok' : ok < 0 ? 'no' : '');
}
function cueNote(t, c, s = 0.7) { const b = blkCue.lastChild; b.textContent = t; b.className = 'show ' + c; cueT = s; }
// 1.93.0: karşı blok (ev 'kb'): iki kılıç da geri seker
function kbFx(uid, tid, up, tp) {
  const v = views.get('u' + tid); if (v) { v.userData.bncT = 0; v.userData.bncD = 1; }
  if (tp === mySlot()) { camKick(0, 0.014); cueNote('Karşı blok!', 'ok', 0.9); } else if (up === mySlot()) cueNote('Rakip karşı blok yaptı', 'no', 0.9);
}
