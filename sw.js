// Network first, so a new deployment shows up at once. The cache only serves offline visits.
const CACHE = 'khoaforge-v3'
const FILES = [
  './',
  './style.css',
  './lenis.min.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  ...[400, 500, 600, 700].flatMap((weight) =>
    ['vi', 'latin'].map((part) => `./fonts/be-vietnam-pro-${weight}-${part}.woff2`),
  ),
]

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)))
  self.skipWaiting()
})
self.addEventListener('activate', (event) => {
  // Other projects share this origin on GitHub Pages, so remove only KhoaForge caches.
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k.startsWith('khoaforge-') && k !== CACHE).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})
self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone()
          event.waitUntil(caches.open(CACHE).then((cache) => cache.put(request, copy)))
        }
        return response
      })
      .catch(async () => {
        const cache = await caches.open(CACHE)
        const hit = await cache.match(request, { ignoreSearch: true })
        return hit || (request.mode === 'navigate' && (await cache.match('./'))) || Response.error()
      }),
  )
})
