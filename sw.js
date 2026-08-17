/* Service worker de Hábitos de Ruta.
   Objetivo: que la app abra siempre, con o sin señal, durante 131 días.
   Estrategia: responde al instante desde el caché y, si hay red, actualiza
   la copia en silencio para la próxima vez (stale-while-revalidate). */

const CACHE = 'ruta-v2';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon.png',
  './icon-180.png'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(ASSETS))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())   // si falla un asset, igual instala
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(hit => {
      const fresh = fetch(req).then(res => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
        }
        return res;
      }).catch(() => null);

      // caché primero; si no está, red; si tampoco, el index cacheado
      return hit || fresh.then(r => r || caches.match('./index.html'));
    })
  );
});
