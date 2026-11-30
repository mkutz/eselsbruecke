// Offline-Unterstützung: alles einmal Geladene funktioniert auch ohne Netz.
// Strategie: sofort aus dem Speicher antworten, im Hintergrund aktualisieren.
const CACHE = 'eselsbruecke-v1';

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
    const gespeichert = await cache.match(e.request);
    const frisch = fetch(e.request).then((antwort) => {
      if (antwort.ok) cache.put(e.request, antwort.clone());
      return antwort;
    }).catch(() => gespeichert);
    return gespeichert || frisch;
  })());
});
