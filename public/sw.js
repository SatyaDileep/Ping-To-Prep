/* Bakehub service worker — app-shell + asset caching for fast repeat launches. */
const VERSION = "v2";
const SHELL_CACHE = `bakehub-shell-${VERSION}`;
const ASSET_CACHE = `bakehub-assets-${VERSION}`;
const PAGE_CACHE = `bakehub-pages-${VERSION}`;
const CURRENT_CACHES = new Set([SHELL_CACHE, ASSET_CACHE, PAGE_CACHE]);

const PRECACHE_URLS = [
  "/",
  "/offline",
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) =>
        Promise.allSettled(
          PRECACHE_URLS.map((url) => cache.add(new Request(url, { cache: "reload" }))),
        ),
      )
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
            .filter((key) => (key.startsWith("bakehub-") || key.startsWith("proof-")) && !CURRENT_CACHES.has(key))
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

function isPrivatePath(pathname) {
  return pathname.startsWith("/admin") || pathname.startsWith("/api") || pathname.startsWith("/auth");
}

async function networkFirstPage(request) {
  const url = new URL(request.url);
  try {
    const response = await fetch(request);
    if (response && response.ok && !isPrivatePath(url.pathname)) {
      const cache = await caches.open(PAGE_CACHE);
      cache.put(request, response.clone()).catch(() => {});
    }
    return response;
  } catch {
    const cached = await caches.match(request);
    if (cached) return cached;
    const home = await caches.match("/");
    if (home) return home;
    const offline = await caches.match("/offline");
    if (offline) return offline;
    return new Response(
      "<!doctype html><meta charset='utf-8'><title>Offline</title><body style='font-family:system-ui;padding:2rem;background:#f4efe7;color:#221b16'><h1>You're offline</h1><p>Reconnect to load Bakehub. Your cached menu will be back in a moment.</p></body>",
      { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } },
    );
  }
}

async function networkFirstRsc(request, event) {
  const url = new URL(request.url);
  try {
    const response = await fetch(request);
    if (response && response.ok && !isPrivatePath(url.pathname)) {
      const cache = await caches.open(PAGE_CACHE);
      event.waitUntil(cache.put(request, response.clone()).catch(() => {}));
    }
    return response;
  } catch {
    const cached = await caches.match(request);
    if (cached) return cached;
    throw new Error("offline");
  }
}

async function cacheFirstAsset(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response && (response.ok || response.type === "opaque")) {
    const cache = await caches.open(ASSET_CACHE);
    cache.put(request, response.clone()).catch(() => {});
  }
  return response;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // API calls (screenshot parsing, Supabase) always stay live and authenticated.
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/auth/")) return;

  // Next.js client-side navigation payloads: network first, fall back to cache.
  if (request.headers.get("RSC") === "1" || url.searchParams.has("_rsc")) {
    if (isPrivatePath(url.pathname)) return;
    event.respondWith(networkFirstRsc(request, event).catch(() => fetch(request)));
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(networkFirstPage(request));
    return;
  }

  // Hashed build output, fonts, icons and images.
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/_next/image") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname.startsWith("/images/") ||
    url.pathname === "/manifest.webmanifest"
  ) {
    if (isPrivatePath(url.pathname)) return;
    event.respondWith(cacheFirstAsset(request).catch(() => caches.match("/offline")));
  }
});
