// Service worker mínimo: red primero, caché como respaldo.
// Objetivo: que la app (y sobre todo Seguridad y Modo bajón) abra sin conexión.
const CACHE = 'rebuild-v4'

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  ),
)

// La página manda la lista de archivos que ya cargó para guardarlos desde la primera visita.
self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'precache') {
    e.waitUntil(caches.open(CACHE).then((c) => Promise.all(e.data.urls.map((u) => c.add(u).catch(() => {})))))
  }
})

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone()
          caches.open(CACHE).then((c) => c.put(req, copy))
        }
        return res
      })
      .catch(() =>
        caches
          .match(req, { ignoreSearch: req.mode === 'navigate' })
          .then((r) => r || caches.match('./index.html').then((i) => i || caches.match('./'))),
      ),
  )
})
