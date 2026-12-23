const CACHE_NAME = "remote-intern-finder-v6";
const STATIC_ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./theme.js",
  "./fonts/gothic-latin.woff2",
  "./fonts/gothic-vietnamese.woff2",
  "./fonts/franklin-latin.woff2",
  "./fonts/franklin-vietnamese.woff2",
  "./fonts/hand-latin.woff2",
  "./fonts/hand-vietnamese.woff2",
  "./live_jobs.js",
  "./modules/trust_utils.js",
  "./modules/saved_searches.js",
  "./modules/insights_view.js",
  "./modules/ad_text.js",
  "./modules/next_steps.js",
  "./modules/letters.js",
  "./app.js",
  "./cloud_sync.js",
  "./supabase_config.js",
  "./favicon.svg",
  "./icon-192.png",
  "./manifest.webmanifest",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  // Never intercept cross-origin APIs (Supabase Auth/REST, CDN)
  if (url.origin !== self.location.origin) return;

  // Network-first with offline cache fallback prevents HTML/JS version mismatch after deployments
  event.respondWith(
    fetch(req)
      .then((resp) => {
        if (resp && resp.ok) {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
        }
        return resp;
      })
      .catch(() =>
        caches.match(req).then((cached) => cached || (req.mode === "navigate" ? caches.match("./index.html") : undefined))
      )
  );
});
