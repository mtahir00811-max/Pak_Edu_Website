const cache='live-v4'
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()))
self.addEventListener('activate',e=>e.waitUntil(Promise.all([caches.delete('admissions-v1'),caches.delete('live-v2'),caches.delete('live-v3'),self.clients.claim()])))
self.addEventListener('fetch',e=>{
const u=new URL(e.request.url)
if(e.request.method!=='GET'||u.origin!==location.origin||!['/','/main.js','/api/list'].includes(u.pathname))return
e.respondWith(fetch(e.request).then(async r=>{if(r.ok&&!r.redirected){const stored=u.pathname==='/api/list'?Response.json({...await r.clone().json(),admin:false,offline:true}):r.clone();await(await caches.open(cache)).put(e.request,stored)};return r}).catch(()=>caches.match(e.request)))
})
