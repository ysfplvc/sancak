// Sancak service worker: önce ağ, ağ yoksa son kopya
const C = 'sancak-v2';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './assets/tasev.glb', './assets/Village_Kayra.glb', './assets/City_Kayra_Flat.glb', './assets/Castle_Kayra.glb', './assets/Village_Safarid.glb', './assets/City_Safarid_Flat.glb', './assets/Castle_Safarid.glb', './assets/Village_Arion.glb', './assets/City_Arion_Flat.glb', './assets/Castle_Arion.glb', './assets/Village_Severia.glb', './assets/City_Severia_Flat.glb', './assets/Castle_Severia.glb', './assets/Village_Valen.glb', './assets/City_Valen_Flat.glb', './assets/Castle_Valen.glb', './assets/Village_Fishing.glb', './assets/Village_GrainMill.glb', './assets/Village_Livestock.glb', './assets/Village_Lumber.glb', './assets/Village_Mining.glb'])).catch(() => {})); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r, { cache: 'no-cache' }).then(res => { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); return res; })
    .catch(() => caches.match(r).then(m => m || caches.match('./index.html'))));
});
