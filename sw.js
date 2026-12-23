// 只處理本專案的靜態檔案，避免影響同一個 GitHub Pages 網域上的其他網站。
const ROOT = self.registration.scope
const PREFIX = 'avalon-notes:' + new URL(ROOT).pathname + ':'
const CACHE = PREFIX + '2026.12.23-5'
const FILES = [
  './', 'index.html', 'app.js', 'rules.js', 'ui.js', 'board.js', 'sheets.js', 'seating.js', 'table.js', 'style.css',
  'avalon.webp', 'manifest.webmanifest', 'crest.svg', 'icon-180.png',
  'icon-192.png', 'icon-512.png', 'maskable.png', 'phone.png'
].map(file => new URL(file,ROOT).href)
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache =>
    cache.addAll(FILES.map(url => new Request(url,{cache:'reload'})))
  ).then(()=>self.skipWaiting()))
})
self.addEventListener('activate', event => {
  event.waitUntil((async()=>{
    const keys = await caches.keys()
    await Promise.all(keys.filter(key=>key.startsWith(PREFIX)&&key!==CACHE).map(key=>caches.delete(key)))
    await self.clients.claim()
  })())
})
self.addEventListener('fetch', event=>{
  const request = event.request
  if (request.method!=='GET') return
  const url = new URL(request.url)
  url.search=''
  url.hash=''
  if (!FILES.includes(url.href)) return
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE)
    const hit=await cache.match(url.href)
    if (hit) return hit
    const response=await fetch(request)
    if (response.ok && response.type==='basic') await cache.put(url.href,response.clone())
    return response
  })())
})
