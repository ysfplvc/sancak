// Arayüz dosyalarını üretir (bilgisayardaki Chrome'u arka planda kullanır).
//   node uret.js simge  -> assets/ui/simge.woff2   (simgeler.js içindeki çizimlerden yazı tipi)
//   node uret.js doku   -> assets/ui/*.webp         (doku.html içindeki deri, demir, çini parçaları)
const { spawn } = require('child_process'), fs = require('fs'), path = require('path'), zlib = require('zlib'), os = require('os');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', CIKTI = path.join(__dirname, '..', 'assets', 'ui');
const bekle = ms => new Promise(r => setTimeout(r, ms));
async function chrome(is) {
  const port = 9470 + process.pid % 40, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sancak-ui-'));
  const p = spawn(CHROME, ['--headless=new', '--remote-debugging-port=' + port, '--user-data-dir=' + dir, '--no-first-run', '--hide-scrollbars', '--allow-file-access-from-files', 'about:blank'], { stdio: 'ignore' });
  try {
    let t; for (let i = 0; i < 60 && !t; i++) { try { t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x => x.type === 'page'); } catch (e) { } if (!t) await bekle(150); }
    const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r); let n = 0; const w = {};
    ws.onmessage = m => { const d = JSON.parse(m.data); if (d.method === 'Runtime.exceptionThrown') console.log('HATA', JSON.stringify(d.params.exceptionDetails).slice(0, 500)); if (w[d.id]) { w[d.id](d.result || d); delete w[d.id]; } };
    const c = (method, params = {}) => new Promise(r => { w[++n] = r; ws.send(JSON.stringify({ id: n, method, params })); });
    const js = async e => { const r = await c('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 600)); return r.result.value; };
    await c('Page.enable'); await c('Runtime.enable'); await is(c, js);
  } finally { p.kill(); await bekle(400); try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) { } }
}
// ---- 1) Simge yazı tipi: çizimi büyük bir resme bas, kenarını izle, sadeleştir, yazı tipi dosyası yaz ----
const IZLE = async svgler => {
  const N = 1024, out = {}; const cv = document.createElement('canvas'); cv.width = cv.height = N + 8; const x = cv.getContext('2d', { willReadFrequently: true });
  for (const [ad, ic] of Object.entries(svgler)) {
    const im = new Image(); im.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="${N}" height="${N}">${ic}</svg>`); await im.decode();
    x.fillStyle = '#fff'; x.fillRect(0, 0, N + 8, N + 8); x.drawImage(im, 4, 4, N, N); const W = N + 8, d = x.getImageData(0, 0, W, W).data, v = (i, j) => 255 - d[(j * W + i) * 4];
    const kom = new Map(), key = (i, j, s) => (j * W + i) * 2 + s; const seg = (a, b) => kom.set(a.k, { p: a, n: b.k });
    const H = (i, j) => { const a = v(i, j), b = v(i + 1, j); return { k: key(i, j, 0), x: i + (127.5 - a) / (b - a), y: j }; }, V = (i, j) => { const a = v(i, j), b = v(i, j + 1); return { k: key(i, j, 1), x: i, y: j + (127.5 - a) / (b - a) }; };
    for (let j = 0; j < W - 1; j++) for (let i = 0; i < W - 1; i++) {
      const c = (v(i, j) > 127.5) | (v(i + 1, j) > 127.5) << 1 | (v(i + 1, j + 1) > 127.5) << 2 | (v(i, j + 1) > 127.5) << 3; if (!c || c === 15) continue;
      const t = () => H(i, j), r = () => V(i + 1, j), b = () => H(i, j + 1), l = () => V(i, j);
      if (c === 1) seg(l(), t()); else if (c === 2) seg(t(), r()); else if (c === 3) seg(l(), r()); else if (c === 4) seg(r(), b()); else if (c === 6) seg(t(), b()); else if (c === 7) seg(l(), b()); else if (c === 8) seg(b(), l()); else if (c === 9) seg(b(), t()); else if (c === 11) seg(b(), r()); else if (c === 12) seg(r(), l()); else if (c === 13) seg(r(), t()); else if (c === 14) seg(t(), l()); else if (c === 5) { seg(l(), t()); seg(r(), b()); } else if (c === 10) { seg(t(), r()); seg(b(), l()); }
    }
    const yol = []; while (kom.size) { const [k0] = kom.keys(); let k = k0; const p = []; while (kom.has(k)) { const q = kom.get(k); kom.delete(k); p.push([q.p.x - 4, q.p.y - 4]); k = q.n; } if (p.length > 24) yol.push(p); }
    const dp = (p, e) => { const s = [[0, p.length - 1]], tut = new Uint8Array(p.length); tut[0] = tut[p.length - 1] = 1; while (s.length) { const [a, b] = s.pop(); let m = 0, mi = -1; const [ax, ay] = p[a], dx = p[b][0] - ax, dy = p[b][1] - ay, L = Math.hypot(dx, dy); for (let i = a + 1; i < b; i++) { const q = L < 1e-6 ? Math.hypot(p[i][0] - ax, p[i][1] - ay) : Math.abs(dx * (p[i][1] - ay) - dy * (p[i][0] - ax)) / L; if (q > m) { m = q; mi = i; } } if (m > e) { tut[mi] = 1; s.push([a, mi], [mi, b]); } } return p.filter((_, i) => tut[i]); };
    out[ad] = yol.map(p => { const h = p.length >> 1; return [...dp(p.slice(0, h + 1), 1.1).slice(0, -1), ...dp([...p.slice(h), p[0]], 1.1).slice(0, -1)]; });
  }
  return out;
};
function yaziTipi(sekil, esle) {
  const EM = 1024, OLC = 1090 / 1024, ALT = -150, GEN = 1190, SOL = 50;
  const b16 = (...a) => { const b = Buffer.alloc(a.length * 2); a.forEach((v, i) => b.writeUInt16BE(v & 65535, i * 2)); return b; }, b32 = (...a) => { const b = Buffer.alloc(a.length * 4); a.forEach((v, i) => b.writeUInt32BE(v >>> 0, i * 4)); return b; };
  const adlar = Object.keys(esle), glif = [Buffer.alloc(0), Buffer.alloc(0)], gen = [GEN, 0], solb = [0, 0]; let mp = 0, mc = 0, tx0 = 9e9, ty0 = 9e9, tx1 = -9e9, ty1 = -9e9;
  for (const ad of adlar) {
    const ks = sekil[ad].map(k => k.map(([x, y]) => [Math.round(SOL + x * OLC), Math.round(ALT + (EM - y) * OLC)])).map(k => k.filter((p, i) => { const q = k[(i + 1) % k.length]; return p[0] !== q[0] || p[1] !== q[1]; })).filter(k => k.length > 2);
    const ps = ks.flat(), xs = ps.map(p => p[0]), ys = ps.map(p => p[1]), kut = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    let u = -1; const uc = ks.map(k => u += k.length); const bay = [], X = [], Y = []; let px = 0, py = 0;
    for (const [x, y] of ps) { let f = 1; const dx = x - px, dy = y - py; if (!dx) f |= 16; else if (Math.abs(dx) < 256) { f |= 2 | (dx > 0 ? 16 : 0); X.push(Math.abs(dx)); } else X.push((dx >> 8) & 255, dx & 255); if (!dy) f |= 32; else if (Math.abs(dy) < 256) { f |= 4 | (dy > 0 ? 32 : 0); Y.push(Math.abs(dy)); } else Y.push((dy >> 8) & 255, dy & 255); bay.push(f); px = x; py = y; }
    let g = Buffer.concat([b16(ks.length, ...kut), b16(...uc), b16(0), Buffer.from(bay), Buffer.from(X), Buffer.from(Y)]); while (g.length % 4) g = Buffer.concat([g, Buffer.alloc(1)]);
    glif.push(g); gen.push(GEN); solb.push(kut[0]); mp = Math.max(mp, ps.length); mc = Math.max(mc, ks.length); tx0 = Math.min(tx0, kut[0]); ty0 = Math.min(ty0, kut[1]); tx1 = Math.max(tx1, kut[2]); ty1 = Math.max(ty1, kut[3]);
  }
  const harf = [[0xfe0f, 1]]; adlar.forEach((ad, i) => { for (const c of esle[ad]) harf.push([c.codePointAt(0), i + 2]); }); harf.sort((a, b) => a[0] - b[0]);
  const bmp = harf.filter(h => h[0] < 65535), sg = [...bmp, [65535, 0]], n = sg.length, es = Math.floor(Math.log2(n)), sr = 2 * 2 ** es;
  const f4b = Buffer.concat([b16(n * 2, sr, es, n * 2 - sr), b16(...sg.map(s => s[0])), b16(0), b16(...sg.map(s => s[0])), b16(...sg.map(s => s[0] === 65535 ? 1 : s[1] - s[0])), b16(...sg.map(() => 0))]), f4 = Buffer.concat([b16(4, f4b.length + 6, 0), f4b]);
  const f12 = Buffer.concat([b16(12, 0), b32(16 + harf.length * 12, 0, harf.length), ...harf.map(h => b32(h[0], h[0], h[1]))]);
  const cmap = Buffer.concat([b16(0, 3), b16(0, 4), b32(28), b16(3, 1), b32(28 + f12.length), b16(3, 10), b32(28), f12, f4]);
  let o = 0; const loca = b32(...glif.map(g => { const q = o; o += g.length; return q; }), glif.reduce((s, g) => s + g.length, 0)), N = glif.length, UST = 940, AST = -250;
  const head = Buffer.concat([b16(1, 0, 1, 0), b32(0, 0x5F0F3CF5), b16(3, EM), b32(0, 0xE0000000, 0, 0xE0000000), b16(tx0, ty0, tx1, ty1, 0, 8, 2, 1, 0)]);
  const hhea = b16(1, 0, UST, AST, 0, GEN, tx0, 0, tx1, 1, 0, 0, 0, 0, 0, 0, 0, N), maxp = b16(1, 0, N, mp, mc, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0), hmtx = b16(...gen.flatMap((g, i) => [g, solb[i]]));
  const ist = [[1, 'Sancak Simge'], [2, 'Regular'], [3, 'SancakSimge-1'], [4, 'Sancak Simge'], [5, 'Version 1.0'], [6, 'SancakSimge']]; let no = 0; const nm = ist.map(([id, s]) => { const b = Buffer.from(s, 'utf16le').swap16(), r = b16(3, 1, 0x409, id, b.length, no); no += b.length; return [r, b]; }), name = Buffer.concat([b16(0, ist.length, 6 + 12 * ist.length), ...nm.map(x => x[0]), ...nm.map(x => x[1])]);
  const os2 = Buffer.concat([b16(4, GEN, 400, 5, 0, 650, 600, 0, 75, 650, 600, 0, 350, 50, 300, 0), Buffer.alloc(10), b32(0, 0, 0, 0), Buffer.from('SNCK'), b16(0x40, bmp[0][0], 65535, UST, AST, 0, UST, -AST), b32(1, 0), b16(500, 700, 0, 32, 1)]), post = Buffer.concat([b32(0x30000, 0), b16(-100, 50), b32(0, 0, 0, 0, 0)]);
  const tb = [['cmap', 0, cmap], ['head', 1, head], ['hhea', 2, hhea], ['hmtx', 3, hmtx], ['maxp', 4, maxp], ['name', 5, name], ['OS/2', 6, os2], ['post', 7, post], ['glyf', 10, Buffer.concat(glif)], ['loca', 11, loca]];
  const say = v => { const b = [v & 127]; while (v >>>= 7) b.unshift((v & 127) | 128); return Buffer.from(b); };
  const dizin = Buffer.concat(tb.map(([, i, b]) => Buffer.concat([Buffer.from([i | (i === 10 || i === 11 ? 192 : 0)]), say(b.length)]))), sik = zlib.brotliCompressSync(Buffer.concat(tb.map(t => t[2])), { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11 } });
  const pay = Buffer.alloc((4 - (48 + dizin.length + sik.length) % 4) % 4), top = 48 + dizin.length + sik.length + pay.length, sf = 12 + 16 * tb.length + tb.reduce((s, t) => s + (t[2].length + 3 & ~3), 0);
  return Buffer.concat([Buffer.from('wOF2'), b32(0x10000, top), b16(tb.length, 0), b32(sf, sik.length), b16(1, 0), b32(0, 0, 0, 0, 0), dizin, sik, pay]);
}
// ---- 2) Dokular: doku.html içindeki her [data-ad] parçasını saydam zeminli resme çevir ----
async function doku(c, js) {
  await c('Emulation.setDeviceMetricsOverride', { width: 1400, height: 3000, deviceScaleFactor: 2, mobile: false }); await c('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
  for (const mod of ['k', 'a']) {
    await c('Page.navigate', { url: 'file:///' + __dirname.replace(/\\/g, '/') + '/doku.html?mod=' + mod }); await js('new Promise(r=>{const f=()=>document.readyState==="complete"&&window.HAZIR?setTimeout(r,300):setTimeout(f,50);f()})');
    for (const q of await js('[...document.querySelectorAll("[data-ad]")].map(e=>{const b=e.getBoundingClientRect();return{ad:e.dataset.ad,ortak:"ortak" in e.dataset,x:b.x,y:b.y,width:b.width,height:b.height,q:+e.dataset.q||88,o:+e.dataset.o||1}})')) {
      if (q.ortak && mod === 'a') continue; const r = await c('Page.captureScreenshot', { format: 'webp', quality: q.q, clip: { x: q.x, y: q.y, width: q.width, height: q.height, scale: q.o }, captureBeyondViewport: true });
      const b = Buffer.from(r.data, 'base64'), ad = (q.ortak ? '' : mod + '-') + q.ad + '.webp'; fs.writeFileSync(path.join(CIKTI, ad), b); console.log(ad.padEnd(22), (b.length / 1024).toFixed(1) + ' KB');
    }
  }
}
(async () => {
  fs.mkdirSync(CIKTI, { recursive: true }); const ne = process.argv[2] || 'hepsi';
  await chrome(async (c, js) => {
    if (ne !== 'doku') { const { CIZ, ESLE } = require('./simgeler.js'), s = await js(`(${IZLE})(${JSON.stringify(CIZ)})`), f = yaziTipi(s, ESLE); fs.writeFileSync(path.join(CIKTI, 'simge.woff2'), f); console.log('simge.woff2', (f.length / 1024).toFixed(1) + ' KB,', Object.keys(ESLE).length, 'simge'); }
    if (ne !== 'simge') await doku(c, js);
  });
})().catch(e => { console.error(e); process.exit(1); });
