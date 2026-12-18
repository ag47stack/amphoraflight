// Keeps Amphora Flight playable offline: every file is cached on the first visit.
// Bump VERSION whenever a file changes, so phones fetch the new copy.
const VERSION = 'amphora-flight-v13';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'cinzel.woff2', 'marcellus.woff2', 'js/data.js', 'js/progress.js', 'js/save.js', 'js/services.js', 'js/artefacts.js', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// The page itself: network first, so a new version shows at once when online; the cache when offline.
// Everything else (font, icons): cache first.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const keep = res => { if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); } return res; };
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then(keep).catch(() => caches.match(e.request, { ignoreSearch: true }).then(hit => hit || caches.match('./'))));
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request).then(keep)));
});
