const PREFIX = 'gym-record-shell-' + self.registration.scope + '-';
const CACHE = PREFIX + 'v11';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'muscle.js', 'migration.js', 'data.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'].map(p => new URL(p, self.registration.scope).href);
// Use the canonical root (Cloudflare redirects index.html to this URL).
const INDEX = new URL('./', self.registration.scope).href;
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES.map(path => new Request(path, {cache: "reload"})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const req = event.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || !url.href.startsWith(self.registration.scope)) return;
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).then(res => {
      if (res.ok && !res.redirected) return res;
      return caches.match(INDEX).then(cached => cached || res);
    }).catch(() => caches.match(INDEX)));
    return;
  }
  if (FILES.includes(url.href)) {
    event.respondWith(caches.open(CACHE).then(async cache => {
      const hit = await cache.match(url.href);
      if (hit) return hit;
      return fetch(req);
    }));
  }
});
