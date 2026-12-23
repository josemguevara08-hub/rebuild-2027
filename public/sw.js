// Service worker mínimo: red primero, caché como respaldo.
// Objetivo: que la app (y sobre todo Seguridad y Modo bajón) abra sin conexión.
const CACHE = 'rebuild-v10'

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
      .catch(async () => {
        // ignoreVary: el archivo guardado sirve aunque cambien los encabezados con que se pide
        const hit = await caches.match(req, { ignoreVary: true, ignoreSearch: req.mode === 'navigate' })
        if (hit) return hit
        // La página de respaldo es solo para abrir la app, nunca en lugar de un script o una imagen
        if (req.mode === 'navigate') return (await caches.match('./index.html')) || (await caches.match('./')) || Response.error()
        return Response.error()
      }),
  )
})
