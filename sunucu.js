// Sancak local server: node sunucu.js  ->  http://localhost:8765 and http://<pc-ip>:8765
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const root = path.resolve(process.argv[2] || __dirname), port = +process.argv[3] || 8765;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.md': 'text/plain; charset=utf-8' };
http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(root, path.normalize(p));
  if (!f.startsWith(root) || f.endsWith('sunucu.js')) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (e, d) => {
    if (e) { res.writeHead(404); return res.end('404'); }
    res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(d);
  });
}).listen(port, () => {
  console.log(`Sancak running: http://localhost:${port}`);
  for (const list of Object.values(os.networkInterfaces())) for (const a of list) if (a.family === 'IPv4' && !a.internal) console.log(`Phone on the same Wi-Fi: http://${a.address}:${port}`);
});
