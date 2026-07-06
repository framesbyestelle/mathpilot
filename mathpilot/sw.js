const CACHE = 'mathpilot-v3';
// GitHub Pages: use relative paths so the SW works under /repo-name/ subpaths
const ASSETS = [
  './',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;

  // Navigation requests: serve the cached root directly — never a redirect.
  // iOS Safari throws "Response served by service worker has redirections"
  // if the SW returns any redirect response for a navigation request.
  if (e.request.mode === 'navigate') {
    e.respondWith(
      caches.match('./').then(cached =>
        cached || fetch('./')
      )
    );
    return;
  }

  // All other requests: cache-first, network fallback.
  e.respondWith(
    caches.match(e.request).then(cached => {
      if (cached) return cached;
      return fetch(e.request).then(response => {
        if (!response || response.status !== 200 || response.type === 'opaqueredirect') {
          return response;
        }
        const clone = response.clone();
        caches.open(CACHE).then(c => c.put(e.request, clone));
        return response;
      }).catch(() => new Response('Offline — open the app while connected first.', {
        status: 503, headers: { 'Content-Type': 'text/plain' }
      }));
    })
  );
});
