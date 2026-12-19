// Keeps Amphora Flight playable offline: every file is cached on the first visit.
// Bump VERSION whenever a file changes, so phones fetch the new copy.
const VERSION = 'v94';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'cinzel.woff2', 'marcellus.woff2', 'cinzel-decorative.woff2', 'cinzel-decorative-bold.woff2', 'js/data.js', 'js/progress.js', 'js/save.js', 'js/services.js', 'js/artefacts.js', 'js/audio.js', 'js/config.js', 'js/store.js', 'support.html', 'audio/artefact.mp3', 'audio/music-hestias-shrine.mp3', 'audio/choir-immortality.mp3', 'audio/flap.mp3', 'audio/laurel.mp3', 'audio/meteor-impact.mp3', 'audio/meteor-whoosh-final.mp3', 'audio/meteor-whoosh.mp3', 'audio/pillar-hit.mp3', 'audio/rain-loop.mp3', 'audio/stone-gate.mp3', 'audio/thunder-close.mp3', 'audio/thunder-distant-a.mp3', 'audio/thunder-distant-b.mp3', 'audio/wind-gust.mp3', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'privacy.html', 'CINZEL-OFL.txt', 'CINZEL-DECORATIVE-OFL.txt', 'MARCELLUS-OFL.txt'];

self.addEventListener('install', e => {
  // cache: 'reload' skips the browser's HTTP cache, so a new version never stores an older copy of a file
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// The page itself: network first, so a new version shows at once when online; the cache when offline.
// Everything else: from this version's cache only (never an older version's), else the network.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const keep = res => { if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); } return res; };
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }).then(keep).catch(() => caches.match(e.request, { ignoreSearch: true }).then(hit => hit || caches.match('./'))));
    return;
  }
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request, { ignoreSearch: true })).then(hit => hit || fetch(e.request).then(keep)));
});
