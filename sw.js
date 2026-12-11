// Offline-friendly service worker: pages and data network-first (always fresh when online),
// fonts/icons/photos cache-first. GitHub API and gallery downloads are never cached.
const C = 'tsy-v1';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(['./', 'index.html', 'style.css', 'i18n.js', 'fx.js', 'viewer.js', 'gallery.js', 'now.js', 'fonts/fonts.css']).catch(() => {}))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const static_ = /\/(fonts|icons|photos)\//.test(u.pathname);
  if (static_) {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => { const cp = res.clone(); caches.open(C).then(c => c.put(e.request, cp)); return res; })));
  } else {
    e.respondWith(fetch(e.request).then(res => { if (res.ok) { const cp = res.clone(); caches.open(C).then(c => c.put(e.request, cp)); } return res; }).catch(() => caches.match(e.request, {ignoreSearch: false}).then(r => r || caches.match('index.html'))));
  }
});
