/* Simpan aplikasi agar terbuka tanpa internet. Versi baru dipakai begitu ada jaringan. */
const C = 'pena-lbkb-1', F = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('pena-lbkb-') && n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || !u.href.startsWith(self.registration.scope)) return;
  const k = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const s = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(k, s))); } return r; }).catch(() => caches.open(C).then(c => c.match(k)).then(r => r || Response.error())));
});
