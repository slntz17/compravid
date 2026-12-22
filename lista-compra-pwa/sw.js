const CACHE_VERSION = 'v2';
const CACHE_NAME = 'lista-compra-' + CACHE_VERSION;
const APP_SHELL = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './db.js',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

// Assets que deben refrescarse prioritariamente para no dejar versiones antiguas colgadas
const FRESH_ASSETS = new Set([
  './',
  './index.html',
  './styles.css',
  './app.js',
  './db.js',
  './manifest.json'
]);

const OFFLINE_RESPONSE = new Response(
  '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sin conexión</title></head>' +
  '<body style="font-family:sans-serif;background:#0f1115;color:#f3f4f6;padding:2rem;text-align:center">' +
  '<h1>Sin conexión</h1><p>Abre la app una vez con red para dejarla disponible offline.</p></body></html>',
  { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
);

function normalizeAssetPath(url) {
  const relative = './' + url.pathname.split('/').pop();
  return APP_SHELL.includes(relative) ? relative : null;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
  );
  // No activar automáticamente: el cliente decide cuándo (SKIP_WAITING) para no cortar una compra en curso.
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  const shellKey = url.origin === self.location.origin ? normalizeAssetPath(url) : null;

  // Navegación: network-first, siempre con fallback al index cacheado
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            event.waitUntil(caches.open(CACHE_NAME).then((c) => c.put('./index.html', copy)));
          }
          return res;
        })
        .catch(async () => {
          return (await caches.match('./index.html')) || (await caches.match('./')) || OFFLINE_RESPONSE.clone();
        })
    );
    return;
  }

  // Mismo origen: network-first para HTML/CSS/JS/JSON (evita app.js o styles.css obsoletos),
  // cache-first con revalidación en segundo plano para el resto (iconos).
  if (url.origin === self.location.origin) {
    if (shellKey && FRESH_ASSETS.has(shellKey)) {
      event.respondWith(
        fetch(req)
          .then((res) => {
            if (res && res.status === 200) {
              const copy = res.clone();
              event.waitUntil(caches.open(CACHE_NAME).then((c) => c.put(req, copy)));
            }
            return res;
          })
          .catch(async () => (await caches.match(req)) || (await caches.match(shellKey)) || Response.error())
      );
    } else {
      event.respondWith(
        caches.match(req).then((cached) => {
          const network = fetch(req)
            .then((res) => {
              if (res && res.status === 200) {
                const copy = res.clone();
                event.waitUntil(caches.open(CACHE_NAME).then((c) => c.put(req, copy)));
              }
              return res;
            })
            .catch(() => cached);
          return cached || network;
        })
      );
    }
    return;
  }

  // Recursos externos: stale-while-revalidate sin romper offline
  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (res && (res.status === 200 || res.type === 'opaque')) {
            const copy = res.clone();
            event.waitUntil(caches.open(CACHE_NAME).then((c) => c.put(req, copy)));
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
