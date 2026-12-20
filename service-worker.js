
/* OSMAN Offline Service Worker v4 */
const CACHE_NAME = "osman-v4";

const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.json"
];

const CDN_FILES = [
  "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2",
  "https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js"
];

const absolute = (path) =>
  new URL(path, self.registration.scope).href;

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);

    for (const path of APP_SHELL) {
      const url = absolute(path);
      try {
        const response = await fetch(url, { cache: "reload" });
        if (response.ok) {
          await cache.put(url, response.clone());
        }
      } catch (_) {}
    }

    for (const url of CDN_FILES) {
      try {
        const response = await fetch(url);
        if (response.ok) {
          await cache.put(url, response.clone());
        }
      } catch (_) {}
    }

    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();

    await Promise.all(
      keys
        .filter(key =>
          key.startsWith("osman-") &&
          key !== CACHE_NAME
        )
        .map(key => caches.delete(key))
    );

    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);
  const sameOrigin = url.origin === self.location.origin;
  const isCDN = url.hostname === "cdn.jsdelivr.net";

  if (!sameOrigin && !isCDN) return;

  if (sameOrigin && request.mode === "navigate") {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);

      try {
        const response = await fetch(request);

        if (response && response.ok) {
          await cache.put(
            absolute("./index.html"),
            response.clone()
          );
          return response;
        }
      } catch (_) {}

      return (
        await cache.match(request) ||
        await cache.match(absolute("./index.html")) ||
        new Response("OSMAN غير متاح على هذا الجهاز بعد.", {
          status: 503,
          headers: {
            "Content-Type": "text/plain; charset=utf-8"
          }
        })
      );
    })());

    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const saved = await cache.match(request);

    if (saved) return saved;

    try {
      const response = await fetch(request);

      if (response && response.ok) {
        await cache.put(request, response.clone());
      }

      return response;
    } catch (_) {
      return new Response("المورد غير محفوظ على هذا الجهاز.", {
        status: 503,
        headers: {
          "Content-Type": "text/plain; charset=utf-8"
        }
      });
    }
  })());
});
