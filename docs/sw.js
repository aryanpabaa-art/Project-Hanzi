// Keep API traffic, sign-in redirects and non-app resources out of the offline cache.
const root = self.registration.scope
const cachePrefix = 'hanzi-mobile-'+new URL(root).pathname+'-'
const name = cachePrefix+'ba2a2cf56f03f2b0'
const files = ["index.html","app.a6ffb0a26710.js","style.a6ffb0a26710.css","characters.bin","hsk.bin","icon-192.png","icon-512.png","icon.svg","ink.bin","landscape.jpg","lexicon.bin","manifest.webmanifest","notices.txt","practice.jpg","sql.wasm"].map(path=>new URL(path, root).href)
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(name)
  for(let i=0;i<files.length;i+=4) {
    await Promise.all(files.slice(i,i+4).map(async url=>{
      const response=await fetch(url,{cache:'reload',credentials:'same-origin'})
      if(!response.ok||response.redirected) throw Error('Offline download failed')
      if(!url.endsWith('.html')&&response.headers.get('content-type')?.includes('text/html'))throw Error('Unexpected sign-in page')
      await cache.put(url,response)
    }))
  }
  await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith(cachePrefix)&&key!==name)await caches.delete(key)
  await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
  const request=event.request
  if(request.method!=='GET')return
  const url=new URL(request.url)
  const home=new URL(root)
  if(url.origin!==home.origin)return
  let key=url.href
  if(request.mode==='navigate'&&(url.pathname===home.pathname||url.pathname===home.pathname+'index.html'))key=new URL('index.html',root).href
  if(!files.includes(key))return
  event.respondWith((async()=>{
    const cache=await caches.open(name)
    return (await cache.match(key))||fetch(request)
  })())
})
