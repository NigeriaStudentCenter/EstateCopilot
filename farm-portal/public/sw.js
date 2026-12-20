/* Poultry Care service worker: makes the app installable and openable offline.
   It caches ONLY the static app shell. API responses and photos are never cached here (they are
   per-user and sensitive); the app keeps its own small per-user history cache and clears it on sign-out. */
const VERSION = 'v2';
const SCOPE = new URL(self.registration.scope); // works at any path, not only the site root
const ROOT = SCOPE.pathname;
const SHELL = `pc-farm-shell-${VERSION}`;
const ASSETS = `pc-farm-assets-${VERSION}`;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll([ROOT, ROOT + 'manifest.webmanifest', ROOT + 'icons/icon-192.png'])).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('pc-farm-') && k !== SHELL && k !== ASSETS).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // API lives on another origin: never touch it
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((res) => { const copy = res.clone(); caches.open(SHELL).then((c) => c.put(ROOT, copy)); return res; }).catch(() => caches.match(ROOT)));
    return;
  }
  if (url.pathname.startsWith(ROOT + 'assets/') || url.pathname.startsWith(ROOT + 'icons/')) {
    e.respondWith(caches.open(ASSETS).then(async (c) => { const hit = await c.match(req); if (hit) return hit; const res = await fetch(req); if (res.ok) c.put(req, res.clone()); return res; }));
  }
});
