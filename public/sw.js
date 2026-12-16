const CACHE_NAME = 'pixelverse-shell-v2';
const CRITICAL_ASSETS = ['/offline.html', '/manifest.webmanifest', '/icons/icon-192.svg', '/icons/icon-512.svg'];
const NO_CACHE_PREFIXES = ['/api/', '/account', '/login', '/register'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(CRITICAL_ASSETS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

function isCacheableResponse(pathname, response) {
  if (!response || !response.ok) return false;
  if (NO_CACHE_PREFIXES.some((prefix) => pathname.startsWith(prefix))) return false;
  const cc = (response.headers.get('cache-control') || '').toLowerCase();
  if (cc.includes('no-store') || cc.includes('private')) return false;
  return true;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  // Cache-first for icons and manifest with offline error guard
  if (url.pathname.startsWith('/icons/') || url.pathname === '/manifest.webmanifest') {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request)
            .then((response) => {
              if (isCacheableResponse(url.pathname, response)) {
                const clone = response.clone();
                event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.put(request, clone)));
              }
              return response;
            })
            .catch(() => new Response('Offline', { status: 503 })),
      ),
    );
    return;
  }

  // Network-first for public pages & static assets; fall back to /offline.html ONLY for navigation
  event.respondWith(
    fetch(request)
      .then((response) => {
        const shouldCache =
          (request.mode === 'navigate' || url.pathname.startsWith('/_next/static/')) &&
          isCacheableResponse(url.pathname, response);
        if (shouldCache) {
          const clone = response.clone();
          event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.put(request, clone)));
        }
        return response;
      })
      .catch(async () => {
        if (!NO_CACHE_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))) {
          const cached = await caches.match(request);
          if (cached) return cached;
        }
        if (request.mode === 'navigate') {
          const offline = await caches.match('/offline.html');
          if (offline) return offline;
        }
        return new Response('Offline', { status: 503 });
      }),
  );
});
