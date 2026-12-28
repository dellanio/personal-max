// The trainer and API are network only. Only the public app shell and workout assets are cached.
const version = 'pm-__BUILD__',
  shell = version + '-shell'
// The build lists only filenames. Media bytes still come solely from the sheet.
const published = '__RELEASED_MEDIA__'
const currentMedia = new Set(published.split(' '))
const withdrawn = (path) =>
  !published.startsWith('_') &&
  /^\/media\/[\w-]+-v\d+(-2)?\.(webp|mp4)$/.test(path) &&
  !currentMedia.has(path.slice(7))

self.addEventListener('install', (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(shell)
      const response = await fetch('/', { cache: 'reload' })
      await cache.put('/', response.clone())
      const html = await response.text()
      const files = Array.from(html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g), (m) => m[1])
      const manifest = await fetch('/offline.json', { cache: 'reload' })
      if (manifest.ok) files.push(...(await manifest.json()))
      await cache.addAll([
        ...new Set([...files, '/manifest.webmanifest', '/mark.svg', '/icon-192.png', '/icon-512.png']),
      ])
      await self.skipWaiting()
    })(),
  ),
)
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      for (const k of await caches.keys()) {
        if (k.startsWith('pm-') && k.endsWith('-shell') && k !== shell) await caches.delete(k)
        if (k.startsWith('pm-sheet-')) {
          const cache = await caches.open(k)
          for (const request of await cache.keys())
            if (withdrawn(new URL(request.url).pathname)) await cache.delete(request)
        }
      }
      await self.clients.claim()
    })(),
  ),
)
self.addEventListener('message', (event) => {
  const { token, assets, clear } = event.data || {}
  if (!/^[\w-]{32}$/.test(token)) return
  event.waitUntil(
    (async () => {
      const key = 'pm-sheet-' + token
      if (clear) {
        await caches.delete(key)
        return
      }
      const c = await caches.open(key)
      const manifest = '/t/' + token + '/manifest.webmanifest'
      try {
        await c.add(manifest)
      } catch {}
      const safe = assets.filter(
        (path) => /^\/(media|people|uploads)\/[\w-]+\.(webp|jpg|mp4)$/.test(path) && !withdrawn(path),
      )
      for (const old of await c.keys())
        if (!old.url.endsWith('manifest.webmanifest') && !safe.includes(new URL(old.url).pathname))
          await c.delete(old)
      for (const file of safe.sort((a, b) => Number(a.endsWith('mp4')) - Number(b.endsWith('mp4')))) {
        try {
          if (!(await c.match(file))) await c.add(file)
        } catch {}
      }
    })(),
  )
})
self.addEventListener('fetch', (event) => {
  const req = event.request,
    url = new URL(req.url)
  if (req.method !== 'GET' || url.origin !== self.location.origin) return
  if (/^\/t\/[\w-]{32}\/manifest.webmanifest$/.test(url.pathname)) {
    event.respondWith(
      (async () => {
        const c = await caches.open('pm-sheet-' + url.pathname.split('/')[2])
        try {
          const result = await fetch(req)
          if (result.ok) await c.put(req, result.clone())
          return result
        } catch {
          return (await c.match(req)) || Response.error()
        }
      })(),
    )
    return
  }
  if (req.mode === 'navigate' && url.pathname.startsWith('/t/')) {
    event.respondWith(
      (async () => {
        try {
          return await fetch(req, { signal: AbortSignal.timeout(2500) })
        } catch {
          const app = await caches.match('/')
          if (!app) return Response.error()
          const key = url.pathname.match(/^\/t\/(?:[a-z0-9-]+\/)?([\w-]{32})\/?$/)?.[1]
          const path = key ? '/t/' + key : ''
          return new Response(
            (await app.text()).replace('/manifest.webmanifest', path + '/manifest.webmanifest'),
            { headers: { 'Content-Type': 'text/html;charset=UTF-8' } },
          )
        }
      })(),
    )
    return
  }
  if (withdrawn(url.pathname)) {
    event.respondWith(new Response(null, { status: 404 }))
    return
  }
  if (!/^\/(assets|media|uploads|people)\//.test(url.pathname)) return
  event.respondWith(
    (async () => {
      const cached = await caches.match(url.pathname)
      if (!cached) return fetch(req)
      const range = req.headers.get('Range')?.match(/^bytes=(\d+)-(\d*)$/)
      if (!range) return cached
      const blob = await cached.blob(),
        start = Number(range[1]),
        end = range[2] ? Math.min(Number(range[2]), blob.size - 1) : blob.size - 1
      if (start > end) return new Response(null, { status: 416 })
      return new Response(blob.slice(start, end + 1), {
        status: 206,
        headers: {
          'Content-Type': blob.type,
          'Accept-Ranges': 'bytes',
          'Content-Length': String(end - start + 1),
          'Content-Range': 'bytes ' + start + '-' + end + '/' + blob.size,
        },
      })
    })(),
  )
})
