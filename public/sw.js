// Self-destroying Service Worker kill-switch: clears legacy caches and unregisters.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => {
  e.waitUntil(
    (async () => {
      try {
        await Promise.all((await caches.keys()).map((k) => caches.delete(k)));
      } catch {}
      await self.clients.claim();
      await self.registration.unregister();
    })(),
  );
});
