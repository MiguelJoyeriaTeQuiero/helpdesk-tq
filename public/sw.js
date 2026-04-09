const CACHE = "helpdesk-tq-v1";

// Recursos estáticos que se cachean al instalar
const PRECACHE = [
  "/",
  "/auth/login",
  "/manifest.json",
  "/icon-192.png",
  "/icon-512.png",
  "/logo.svg",
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  // Borra caches antiguos
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const { request } = e;
  const url = new URL(request.url);

  // Las llamadas a API siempre van a la red (network-only)
  if (url.pathname.startsWith("/api/")) {
    return;
  }

  // Supabase, Monday, Resend — siempre red
  if (!url.origin.includes(self.location.origin)) {
    return;
  }

  // Resto: cache-first para estáticos, network-first para páginas
  const isStatic =
    url.pathname.match(/\.(png|svg|ico|css|js|woff2?|ttf)$/) ||
    url.pathname.startsWith("/_next/static/");

  if (isStatic) {
    // Cache-first
    e.respondWith(
      caches.match(request).then((cached) => cached ?? fetch(request).then((res) => {
        const clone = res.clone();
        caches.open(CACHE).then((c) => c.put(request, clone));
        return res;
      }))
    );
  } else {
    // Network-first con fallback a caché
    e.respondWith(
      fetch(request)
        .then((res) => {
          const clone = res.clone();
          caches.open(CACHE).then((c) => c.put(request, clone));
          return res;
        })
        .catch(() => caches.match(request))
    );
  }
});
