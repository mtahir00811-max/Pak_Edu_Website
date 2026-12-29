// Only the public app shell is cached here. The public feed has a separate dated snapshot.
// Admin pages, login, API requests, private links and OAuth never go into Cache Storage.
const current='pakedu-shell-151'
const shell='/'
async function fetchShell(){
 const response=await fetch(shell,{cache:'no-cache',credentials:'omit'})
 if(response.ok&&!response.redirected&&response.headers.get('X-PakEdu-Shell')==='151'){
  try{await (await caches.open(current)).put(shell,response.clone())}catch{}
 }
 return response
}
self.addEventListener('install',event=>event.waitUntil(Promise.all([self.skipWaiting(),fetchShell().catch(()=>{})])))
self.addEventListener('activate',event=>event.waitUntil(Promise.all([
 ...['live-v4','live-v3','live-v2','admissions-v1'].map(name=>caches.delete(name).catch(()=>{})),
 self.clients.claim()
])))
self.addEventListener('fetch',event=>{
 const r=event.request,u=new URL(r.url)
 if(r.method!=='GET'||u.origin!==location.origin||u.pathname!=='/'||u.search||r.mode!=='navigate')return
 const update=fetchShell().catch(()=>null)
 event.waitUntil(update.then(()=>{}))
 event.respondWith((async()=>{
   const cached=await caches.match(shell,{cacheName:current}).catch(()=>null)
   if(cached&&r.cache!=='reload')return cached
   const fresh=await update
   return fresh?.ok?fresh:cached||fresh||new Response('PakEdu is offline. Reconnect and reload.',{status:503})
 })())
})
