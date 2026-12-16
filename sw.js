const prefix = "al-awrad-misbaha-",
  cacheName = prefix + "1";
const files = [
  "./",
  "./index.html",
  "./app.css",
  "./app.js",
  "./manifest.webmanifest",
  "./assets/icon.svg",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/arch.svg",
  "./assets/tile.svg",
  "./assets/rose.svg",
  "./assets/amiri-arabic-700-normal.woff2",
  "./assets/noto-sans-arabic-arabic-400-normal.woff2",
];
self.addEventListener("install", (event) =>
  event.waitUntil(
    caches
      .open(cacheName)
      .then((c) => c.addAll(files))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const k of await caches.keys())
        if (k.startsWith(prefix) && k !== cacheName) await caches.delete(k);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  const u = new URL(event.request.url);
  if (
    event.request.method !== "GET" ||
    !u.href.startsWith(self.registration.scope)
  )
    return;
  event.respondWith(
    (async () => {
      const c = await caches.open(cacheName);
      return (
        (await c.match(event.request, { ignoreSearch: true })) ||
        (await fetch(event.request))
      );
    })(),
  );
});
