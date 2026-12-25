/* MavunoBridge service worker
   - Always tries the network first, so updates show up straight away.
   - Falls back to the last saved copy when the phone is offline.
   - Never touches other websites (Supabase, fonts, etc.). */
const VERSION = "mb-sw-v1";
const OFFLINE_URL = "offline.html";

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(VERSION)
      .then(cache => cache.addAll([OFFLINE_URL, "images/icon-192.png"]))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;       // other sites: browser handles it
  if (request.headers.has("range")) return;

  event.respondWith(
    fetch(request, { cache: "no-cache" })   // revalidate, so old CSS/JS is never reused
      .then(response => {
        if (response && response.ok && response.type === "basic") {
          const copy = response.clone();
          caches.open(VERSION).then(cache => cache.put(request, copy)).catch(() => {});
        }
        return response;
      })
      .catch(() =>
        caches.match(request).then(saved => {
          if (saved) return saved;
          if (request.mode === "navigate") return caches.match(OFFLINE_URL);
          return Response.error();
        })
      )
  );
});
