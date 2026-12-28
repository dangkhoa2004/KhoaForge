// Network first, so a new deployment shows up at once. The cache only serves offline visits.
const CACHE = 'khoaforge-v4'
const FILES = [
  './',
  './style.css',
  './lenis.min.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  ...[400, 500, 600, 700].flatMap((weight) =>
    ['vi', 'latin'].map((part) => `./fonts/be-vietnam-pro-${weight}-${part}.woff2`),
  ),
  // The Generator. check.js compares this list with the folder.
  './generator/app.js',
  './generator/catalog/badges.js',
  './generator/catalog/dependencies.js',
  './generator/catalog/frameworks.js',
  './generator/catalog/icons.js',
  './generator/catalog/library.js',
  './generator/catalog/presets.js',
  './generator/catalog/themes.js',
  './generator/catalog/versions.js',
  './generator/core/generate.js',
  './generator/core/library.js',
  './generator/core/markup.js',
  './generator/core/resolve.js',
  './generator/core/share.js',
  './generator/core/storage.js',
  './generator/core/text.js',
  './generator/core/validate.js',
  './generator/core/vfs.js',
  './generator/core/zip.js',
  './generator/generator.css',
  './generator/generators/angular.js',
  './generator/generators/astro.js',
  './generator/generators/badge.js',
  './generator/generators/blazor.js',
  './generator/generators/flutter-web.js',
  './generator/generators/html.js',
  './generator/generators/icons.js',
  './generator/generators/library.js',
  './generator/generators/nextjs.js',
  './generator/generators/node.js',
  './generator/generators/nuxt.js',
  './generator/generators/react-vite.js',
  './generator/generators/react.js',
  './generator/generators/styles.js',
  './generator/generators/svelte-vite.js',
  './generator/generators/svelte.js',
  './generator/generators/sveltekit.js',
  './generator/generators/vaadin.js',
  './generator/generators/vue-vite.js',
  './generator/generators/vue.js',
  './generator/i18n.js',
  './generator/ui/files.js',
  './generator/ui/highlight.js',
  './generator/ui/sections.js',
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
