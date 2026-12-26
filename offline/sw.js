// Keeps the home page, its sounds and the drawing board for when the internet is gone.
// It never keeps an answer from the server or a family's comic.
const KEEP = `teen-dabbe-${'VERSION'}`
const FILES = [/* FILES */]
// Some servers add a Vary header, which would hide a kept file from a script tag.
const FIND = { cacheName: KEEP, ignoreVary: true }

addEventListener('install', (e) => {
  // All of it or none of it: half a story is worse than a clear message.
  e.waitUntil(caches.open(KEEP).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'no-cache' })))))
})

addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((names) => Promise.all(names.filter((n) => n.startsWith('teen-dabbe-') && n !== KEEP).map((n) => caches.delete(n)))))
})

addEventListener('fetch', (e) => {
  const { request } = e
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return
  if (request.mode === 'navigate') {
    // The newest page when there is internet, the kept one when there is none. Every address opens the same page.
    e.respondWith(fetch(request).catch(() => keptPage(url.pathname)))
    return
  }
  e.respondWith(keptOrFetched(request, url))
})

async function keptPage(path) {
  const page = await caches.match('/', FIND)
  if (!page) return Response.error()
  if (path === '/') return page
  return new Response((await page.text()).replace(/<!--first-->[\s\S]*<!--\/first-->/, ''), { headers: page.headers })
}

async function keptOrFetched(request, url) {
  const kept = await caches.match(request, FIND)
  if (kept) return kept
  // Without internet the page gets an answer all the same: a promise that breaks is an error on the page in some browsers.
  const res = await fetch(request).catch(() => new Response('', { status: 504 }))
  // Names under /assets/ change with their content, so they can be kept without asking again.
  if (res.status === 200 && url.pathname.startsWith('/assets/')) {
    const copy = res.clone()
    caches.open(KEEP).then((c) => c.put(request, copy)).catch(() => {})
  }
  return res
}
