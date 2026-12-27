// The postbuild step replaces both values with build-specific entries.
const VERSION = 'project-hanzi-BUILD_ID'
const RESOURCES = self.__HANZI_ASSETS
self.addEventListener('install', (e) => {
  e.waitUntil(
    (async () => {
      const cache = await caches.open(VERSION)
      for (let i = 0; i < RESOURCES.length; i += 10) await cache.addAll(RESOURCES.slice(i, i + 10))
      await self.skipWaiting()
    })()
  )
})
self.addEventListener('activate', (e) =>
  e.waitUntil(
    (async () => {
      const names = await caches.keys()
      await Promise.all(
        names.filter((n) => n.startsWith('project-hanzi-') && n !== VERSION).map((n) => caches.delete(n))
      )
      await self.clients.claim()
    })()
  )
)
self.addEventListener('fetch', (e) => {
  const req = e.request,
    url = new URL(req.url)
  if (
    req.method !== 'GET' ||
    url.origin !== location.origin ||
    url.pathname.startsWith('/api/') ||
    req.headers.has('RSC')
  )
    return
  if (req.mode === 'navigate' && url.pathname === '/') {
    e.respondWith(
      (async () => {
        try {
          const r = await fetch(req)
          if (r.ok) return r
        } catch {}
        return (await caches.open(VERSION)).match('/')
      })()
    )
  } else if (RESOURCES.includes(url.pathname)) {
    e.respondWith(
      (async () => {
        const cache = await caches.open(VERSION)
        const hit = await cache.match(url.pathname)
        return hit || fetch(req)
      })()
    )
  }
})
