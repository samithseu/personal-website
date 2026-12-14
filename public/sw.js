// Self-destroying Service Worker kill-switch: clears legacy Workbox caches and unregisters itself.
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      try {
        const cacheNames = await caches.keys();
        await Promise.all(cacheNames.map((name) => caches.delete(name)));
      } catch {
        // Ignore CacheStorage cleanup errors
      }
      await self.clients.claim();
      await self.registration.unregister();
    })(),
  );
});
