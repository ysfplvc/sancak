// Sancak birleştirici: src/ altındaki parçaları tek bir index.html yapar.
// Kullanım:  node build.js          -> index.html'i üretir
//            node build.js --kontrol -> index.html, src ile uyumlu mu diye bakar (yazmaz)
// Sıra: sayfa/kafa.html, css/stil.css, css/tema.css, sayfa/govde.html, js/*.js (adın başındaki sayıya göre), sayfa/son.html
const fs = require('fs'), path = require('path');
const kok = __dirname, src = path.join(kok, 'src');
const oku = (p) => { const t = fs.readFileSync(p, 'utf8'); return t.endsWith('\n') ? t.slice(0, -1) : t; };
const jsler = fs.readdirSync(path.join(src, 'js')).filter(f => f.endsWith('.js')).sort();
const parcalar = [
  'sayfa/kafa.html', 'css/stil.css', 'css/tema.css', 'sayfa/govde.html',
  ...jsler.map(f => 'js/' + f), 'sayfa/son.html',
].map(p => oku(path.join(src, p)));
// 1.85.0: emojilerin arkasındaki görünmez "renkli çiz" işareti atılır; yoksa tarayıcı oyunun kendi simge yazı tipini kullanmaz (rakamlı tuş işaretleri hariç)
const cikti = parcalar.join('\n').replace(/\uFE0F(?!\u20E3)/g, '');
const hedef = path.join(kok, 'index.html');
if (process.argv.includes('--kontrol')) {
  const var_ = fs.existsSync(hedef) ? fs.readFileSync(hedef, 'utf8') : '';
  if (var_ === cikti) { console.log('TAMAM: index.html, src ile ayni.'); process.exit(0); }
  console.log('FARKLI: index.html, src ile uyusmuyor (node build.js calistir).'); process.exit(1);
}
fs.writeFileSync(hedef, cikti);
console.log('index.html uretildi: ' + (cikti.length / 1024).toFixed(0) + ' KB, ' + jsler.length + ' js parcasi');
