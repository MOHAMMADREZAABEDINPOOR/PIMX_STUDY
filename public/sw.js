const CACHE = 'pimxstudy-shell-v15';
const STATIC = 'pimxstudy-runtime-v15';
const OFFLINE = '/offline.html';
const PRECACHE_ASSETS = [
  OFFLINE,
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-192x192.png',
  '/pwa-maskable-512x512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(PRECACHE_ASSETS);
    // Activate immediately on first install so Chrome WebAPK installability is ready right away.
    if (!self.registration.active) {
      await self.skipWaiting();
    }
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter((key) => /^(darsai|pimxstudy)-(shell|runtime)-/.test(key) && key !== CACHE && key !== STATIC)
        .map((key) => caches.delete(key))
    );
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') void self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).catch(async () => (await (await caches.open(CACHE)).match(OFFLINE)) ?? Response.error())
    );
    return;
  }

  if (PRECACHE_ASSETS.includes(url.pathname) && req.destination === 'image') {
    event.respondWith(caches.match(req, { cacheName: CACHE }).then((cached) => cached ?? fetch(req)));
    return;
  }

  if (!url.pathname.startsWith('/_next/static/') || !['script', 'style', 'font'].includes(req.destination)) return;
  event.respondWith((async () => {
    const cache = await caches.open(STATIC);
    const cached = await cache.match(req);
    if (cached) return cached;
    const response = await fetch(req);
    if (response.ok && /immutable/i.test(response.headers.get('cache-control') || '')) {
      try {
        await cache.put(req, response.clone());
        const entries = await cache.keys();
        await Promise.all(entries.slice(0, Math.max(0, entries.length - 80)).map((key) => cache.delete(key)));
      } catch {
        /* cache quota should not break a load */
      }
    }
    return response;
  })());
});
