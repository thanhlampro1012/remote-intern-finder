const CACHE_PREFIX = "remote-intern-finder-";
const CACHE_NAME = "remote-intern-finder-v8";
// Chỉ precache đúng định dạng dữ liệu runtime sử dụng:
// - live_jobs.js (nạp trực tiếp qua <script defer src="live_jobs.js">)
// - data.json (fetch ưu tiên trên HTTP/HTTPS; tránh precache trùng .js + .json)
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
  "./data.json",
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
    caches
      .open(CACHE_NAME)
      .then((cache) => Promise.allSettled(STATIC_ASSETS.map((url) => cache.add(url))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  // Never intercept cross-origin APIs (Supabase Auth/REST, CDN)
  if (url.origin !== self.location.origin) return;

  const indexUrl = new URL("./index.html", self.registration.scope).toString();
  // Network-first with offline cache fallback prevents HTML/JS version mismatch after deployments
  event.respondWith(
    fetch(req)
      .then((resp) => {
        if (resp && resp.ok && resp.type === "basic") {
          const clone = resp.clone();
          const key = req.mode === "navigate" ? indexUrl : req;
          caches.open(CACHE_NAME).then((cache) => cache.put(key, clone)).catch(() => {});
        }
        return resp;
      })
      .catch(() =>
        caches.open(CACHE_NAME).then((cache) =>
          cache
            .match(req, { ignoreSearch: true })
            .then((cached) => cached || (req.mode === "navigate" ? cache.match(indexUrl, { ignoreSearch: true }) : undefined))
        )
      )
  );
});
