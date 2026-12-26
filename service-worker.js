'use strict';

const CACHE_NAME = 'osman-shell-v3';
const CORE = [
  './',
  './index.html',
  './manifest.json',
  './service-worker.js'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(CORE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys =>
        Promise.all(
          keys
            .filter(key =>
              key.startsWith('osman-shell-') &&
              key !== CACHE_NAME
            )
            .map(key => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;

  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  if (url.origin !== self.location.origin) {
    if (/cdn\.jsdelivr\.net/.test(url.hostname)) {
      event.respondWith(
        caches.match(req).then(hit =>
          hit ||
          fetch(req).then(res => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE_NAME)
                .then(c => c.put(req, copy));
            }
            return res;
          }).catch(() => hit || Response.error())
        )
      );
    }
    return;
  }

  if (
    req.mode === 'navigate' ||
    url.pathname.endsWith('/index.html') ||
    url.pathname.endsWith('/')
  ) {
    event.respondWith(
      fetch(req).then(res => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME)
            .then(c => c.put('./index.html', copy));
        }
        return res;
      }).catch(() =>
        caches.match('./index.html')
          .then(hit => hit || caches.match('./'))
      )
    );
    return;
  }

  event.respondWith(
    caches.match(req).then(hit =>
      hit ||
      fetch(req).then(res => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME)
            .then(c => c.put(req, copy));
        }
        return res;
      }).catch(() => hit || Response.error())
    )
  );
});
