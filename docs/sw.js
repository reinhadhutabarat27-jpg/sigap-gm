/* SIGAP-GM service worker — offline-first (v2.6.0) */
const V = 'sigap-gm-v2.6.0-r2';
const CORE = ['./', './index.html', './core.js', './scan.js', './lib/zxing.min.js', './analytics.js', './app.js', './config.js', './manifest.webmanifest', './lib/fflate.min.js', './lib/chart.min.js', './lib/exceljs.min.js', './lib/leaflet.js', './lib/leaflet.css', './data/index.js', './icons/icon-192.png', './icons/icon-512.png', './icons/favicon-64.png', './icons/apple-180.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE.map(x => new Request(x, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k.startsWith('sigap-gm')).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.includes('/video/') || u.pathname.endsWith('.apk') || u.pathname.includes('/download/')) return; // file besar: langsung dari jaringan
  const isData = u.pathname.includes('/data/') || u.pathname.includes('/lib/') || u.pathname.includes('/icons/');
  if (isData) {
    // cache-first untuk data pelanggan & pustaka (besar, jarang berubah)
    e.respondWith(caches.open(V).then(async c => { const hit = await c.match(e.request); if (hit) return hit; const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r; }));
  } else {
    // network-first untuk halaman & kode (agar pembaruan cepat), jatuh ke cache saat offline
    e.respondWith(fetch(e.request).then(r => { if (r.ok) { const cp = r.clone(); caches.open(V).then(c => c.put(e.request, cp)); } return r; }).catch(() => caches.match(e.request).then(r => r || caches.match('./index.html'))));
  }
});
