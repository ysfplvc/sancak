// 1.60.1: her şey hazır (üç boyut, modeller, oyun kodu, düğmeler bağlandı): yükleme ekranını kaldır, menü açılsın
{
  const t = document.getElementById('ldTxt'), b = document.getElementById('ldBar'), l = document.getElementById('loading');
  if (t) t.textContent = 'Hazır'; if (b) b.style.width = '100%';
  requestAnimationFrame(() => requestAnimationFrame(() => { l.classList.add('done'); setTimeout(() => l.remove(), 600); }));
}
