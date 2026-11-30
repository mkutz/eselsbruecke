// Offline-Unterstützung: Online immer die neueste Version laden,
// ohne Netz die zuletzt geladene Version aus dem Speicher nehmen.
const CACHE = 'eselsbruecke-v2';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const name of await caches.keys()) if (name !== CACHE) await caches.delete(name);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const antwort = await fetch(e.request, { cache: 'no-cache' });
      if (antwort.ok) cache.put(e.request, antwort.clone());
      return antwort;
    } catch {
      return (await cache.match(e.request)) || Response.error();
    }
  })());
});
