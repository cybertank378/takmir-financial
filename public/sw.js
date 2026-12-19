const STATIC_CACHE_NAME = "takmir-amanah-shell-v1";
const OFFLINE_URL = "/offline";

const NETWORK_ONLY_PREFIXES = [
  "/api/auth/",
  "/api/files/",
  "/api/journals/",
  "/api/reconciliation/",
  "/api/users/",
  "/api/mosques/",
  "/api/reports/",
  "/api/funds/",
  "/api/accounts/",
  "/api/periods/",
  "/api/donations/",
  "/api/pledges/",
  "/api/campaigns/",
];

const STATIC_ASSET_PREFIXES = ["/_next/static/", "/icons/", "/fonts/"];

function isNetworkOnlyRequest(request) {
  if (request.method !== "GET") {
    return true;
  }

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    return true;
  }

  return NETWORK_ONLY_PREFIXES.some(
    (prefix) =>
      url.pathname === prefix.slice(0, -1) || url.pathname.startsWith(prefix),
  );
}

function isStaticAsset(pathname) {
  return (
    STATIC_ASSET_PREFIXES.some((prefix) => pathname.startsWith(prefix)) ||
    /\.(?:woff2?|ttf|otf|png|svg|ico|css|js)$/i.test(pathname)
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE_NAME)
      .then((cache) => cache.addAll([OFFLINE_URL, "/icons/icon-192x192.png"]))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== STATIC_CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "CLEAR_ALL_CACHES") {
    event.waitUntil(
      caches
        .keys()
        .then((keys) => Promise.all(keys.map((key) => caches.delete(key)))),
    );
  }
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  // 1. Strict Network-Only for all financial/auth/private APIs, non-GET mutations,
  // and local development hosts so dev chunks never go stale.
  const isLocalDevHost =
    self.location.hostname === "localhost" ||
    self.location.hostname === "127.0.0.1";
  if (isNetworkOnlyRequest(request) || isLocalDevHost) {
    event.respondWith(fetch(request));
    return;
  }

  const url = new URL(request.url);

  // 2. Navigation requests: Network-First with /offline fallback
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const cachedOffline = await caches.match(OFFLINE_URL);
        return (
          cachedOffline ||
          new Response("Anda sedang offline. Periksa koneksi internet Anda.", {
            status: 503,
            headers: { "Content-Type": "text/plain; charset=utf-8" },
          })
        );
      }),
    );
    return;
  }

  // 2b. Public prayer times API: Network-First with cache fallback
  if (url.pathname === "/api/public/prayer-times") {
    event.respondWith(
      caches.open(STATIC_CACHE_NAME).then(async (cache) => {
        try {
          const response = await fetch(request);
          if (response && response.status === 200) {
            cache.put(request, response.clone());
          }
          return response;
        } catch {
          const cached = await cache.match(request);
          if (cached) return cached;
          return new Response(
            JSON.stringify({
              success: false,
              message: "Jadwal sholat tidak tersedia saat offline",
            }),
            {
              status: 503,
              headers: { "Content-Type": "application/json; charset=utf-8" },
            },
          );
        }
      }),
    );
    return;
  }

  // 3. Static assets: Stale-While-Revalidate
  if (isStaticAsset(url.pathname)) {
    event.respondWith(
      caches.open(STATIC_CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(request);
        const networkPromise = fetch(request)
          .then((response) => {
            if (response && response.status === 200) {
              cache.put(request, response.clone());
            }
            return response;
          })
          .catch(() => cached);

        return cached || networkPromise;
      }),
    );
  }
});
