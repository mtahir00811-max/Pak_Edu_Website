const defaultSupport='muhammadtahirshahi811@gmail.com'
const validSupport=v=>typeof v==='string'&&v.length<=180&&/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-zA-Z]{2,}$/.test(v)
const day=()=>Math.floor((Date.now()+18000000)/86400000)
const json=(x,status=200)=>Response.json(x,{status,headers:{'Cache-Control':'private,no-store'}})
function check(b,m='Invalid input',s=400){if(!b)throw Object.assign(new Error(m),{codeHTTP:s})}
const keys=a=>a.images.flatMap(x=>[x,x+'-sm'])
const parse=r=>({...JSON.parse(r.body),id:r.id,created:r.created,expires:r.expires})
async function handler(req,env,ctx){
const url=new URL(req.url),p=url.pathname,post=req.method==='POST',bucket={}
const q=(sql,...args)=>args.length?env.DB.prepare(sql).bind(...args):env.DB.prepare(sql),all=async(...args)=>(await q(...args).all()).results
bucket.get=async key=>{const rows=await all('SELECT content FROM media WHERE name=? ORDER BY part',key);return rows.length?{body:new Blob(rows.map(r=>new Uint8Array(r.content)))}:null}
bucket.put=async(key,data)=>{const parts=[];for(let i=0;i<data.byteLength;i+=1500000)parts.push(q('INSERT INTO media VALUES(?,?,?)',key,i,data.slice(i,i+1500000)));await env.DB.batch(parts)}
bucket.delete=async keys=>{if(keys.length)await q('DELETE FROM media WHERE name IN ('+keys.map(()=>'?').join(',')+')',...keys).run()}
if(p==='/api/salt'&&post){
const e=String((await req.json()).email).trim().toLowerCase()
return json({salt:(await q('SELECT salt FROM credentials WHERE email=?',e).first())?.salt||crypto.randomUUID()})}
if(p.startsWith('/media/')){
const key=p.slice(7);check(/^[a-f0-9-]{36}(-sm)?$/.test(key),'Missing',404)
const f=await bucket.get(key);if(!f)return json({},404)
return new Response(f.body,{headers:{'Content-Type':'image/webp','X-Content-Type-Options':'nosniff','Cache-Control':'private,max-age=3600'}})}
if(p==='/privacy.html'&&assets[p]){
const support=JSON.parse((await q('SELECT body FROM settings WHERE id=1').first())?.body||'{}').support
return new Response(assets[p].replaceAll(defaultSupport,validSupport(support)?support:defaultSupport),{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})}
if(!p.startsWith('/api/')){
const file=p==='/'?'/index.html':p==='/admin'||p==='/admin/'?'/admin.html':p
if(file==='/index.html'){
 const html=assets[file].replace('<script src="main.js"></script>',()=>'<script>'+assets['/main.js']+'</script>')
 return new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'public,max-age=60','X-PakEdu-Shell':'151','X-Content-Type-Options':'nosniff'}})
}
if(!Object.hasOwn(assets,file))return new Response('Not found',{status:404})
return new Response(assets[file],{headers:{'Content-Type':(file.endsWith('js')?'application/javascript':'text/html')+'; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})}
if(post)check(req.headers.get('X-Portal')==='1'&&(!req.headers.get('Origin')||req.headers.get('Origin')===url.origin),'Request rejected',403)

const primary='bae4b15c31dc446f117dcf064b00306876462805bf00a26c71912b5cee53f6ec'
const digest=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),x=>x.toString(16).padStart(2,'0')).join('')
const allowed=async e=>await digest(e)===primary||!!await q("SELECT email FROM members WHERE email=? AND access='active'",e).first()
const invite=req.headers.get('X-Setup-Key')
const setup=invite&&await q('SELECT email FROM invites WHERE digest=? AND expiry>?',await digest(invite),Date.now()).first()
const setupEmail=setup&&await allowed(setup.email)?setup.email:null
const now=Date.now()
async function derive(pass,salt){return digest(salt+':'+pass)}
if(p==='/api/setup-info'){
const available=setupEmail&&!await q('SELECT email FROM credentials WHERE email=?',setupEmail).first()
return json({email:available?setupEmail:null})}
if(post&&(p==='/api/setup'||p==='/api/login')){
const b=await req.json(),e=String(b.email).trim().toLowerCase(),pw=b.password
check(typeof pw==='string'&&/^[a-f0-9]{64}$/.test(pw),'Use 15 to 256 characters.')
const fail='Email or password incorrect, or account unavailable.'
if(p==='/api/setup'){
check(setupEmail&&e===setupEmail,'Setup unavailable for this account.',403)
const salt=b.salt;check(typeof salt==="string"&&salt.length===36);const hash=await derive(pw,salt)
const result=await q('INSERT OR IGNORE INTO credentials(email,salt,verifier) VALUES(?,?,?)',e,salt,hash).run()
check(result.meta.changes,'Already set up. Please sign in.',409)
await q('DELETE FROM invites WHERE email=?',e).run();return json({ok:true})}
const record=await q('SELECT * FROM credentials WHERE email=?',e).first()
check(record&&await allowed(e),fail,401)
const attempt=await q('UPDATE credentials SET attempts=CASE WHEN window_end<=? THEN 1 ELSE attempts+1 END,window_end=CASE WHEN window_end<=? THEN ? ELSE window_end END WHERE email=? AND (attempts<6 OR window_end<=?)',now,now,now+900000,e,now).run()
check(attempt.meta.changes,'Please wait 15 minutes before retrying.',429)
const candidate=await derive(pw,record.salt)
let diff=0
for(let i=0;i<candidate.length;i++)diff|=candidate.charCodeAt(i)^record.verifier.charCodeAt(i)
check(!diff,fail,401)
const token=crypto.randomUUID()+crypto.randomUUID()
await q('UPDATE credentials SET token_hash=?,expires_at=?,attempts=0,window_end=0 WHERE email=?',await digest(token),now+3600000,e).run()
return json({token})}
const secret=req.headers.get('X-Admin-Session')
const account=secret&&await q('SELECT email FROM credentials WHERE token_hash=? AND expires_at>?',await digest(secret),now).first()
const email=account?.email||'',owner=!!email&&await digest(email)===primary,admin=!!email&&await allowed(email)

const v2=url.searchParams.get('feed')==='2'
const views=()=>q('CREATE TABLE IF NOT EXISTS post_views(id INTEGER PRIMARY KEY REFERENCES posts(id) ON DELETE CASCADE,n INTEGER NOT NULL)').run()
if(p==='/api/view'&&post){
 const {id}=await req.json();check(Number.isSafeInteger(id)&&id>0)
 await views()
 await q('INSERT INTO post_views SELECT id,1 FROM posts WHERE id=? ON CONFLICT(id) DO UPDATE SET n=n+1',id).run()
 return json({ok:true})
}
const meta=()=>socialRoutes({req,env,url,p,post,q,all,owner,email,primary,secret,digest,now})
if(p.startsWith('/api/social/'))return meta()
if(p==='/api/apk-count'){
  check(owner&&!post,'Owner only',403)
  const repo=url.searchParams.get('repo')||'mtahir00811-max/PakEdu-App'
  check(/^[a-zA-Z0-9-]{1,39}\/[a-zA-Z0-9_-][a-zA-Z0-9_.-]{0,99}$/.test(repo),'Enter a valid GitHub owner/repository.')
  const files=[]
  try{
    for(let page=1;page<=10;page++){
      const res=await fetch('https://api.github.com/repos/'+repo+'/releases?per_page=100&page='+page,{
        headers:{'User-Agent':'PakEdu-Release-Stats','Accept':'application/vnd.github+json'},
        redirect:'error',signal:AbortSignal.timeout(9000)})
      if(res.status===404)return json({error:'Repository not found. Check its name and public visibility.'},404)
      if(res.status===403||res.status===429)return json({error:'GitHub temporarily limited requests. Try again later.'},429)
      if(!res.ok)throw Error()
      for(const release of await res.json()){
        if(release.draft)continue
        for(const file of release.assets){
          if(file.state!=='uploaded'||!/[.]apk$/i.test(file.name))continue
          if(!Number.isSafeInteger(file.download_count)||file.download_count<0)throw Error()
          files.push({tag:release.tag_name,name:file.name,count:file.download_count})
        }
      }
      if(!(res.headers.get('link')||'').includes('rel="next"'))return json({files,total:files.reduce((n,f)=>n+f.count,0)})
    }
  }catch{}
  return json({error:'Could not load complete GitHub totals. Try again later.'},502)
}
if(post&&p==='/api/logout'){
if(account)await q('UPDATE credentials SET token_hash=NULL,expires_at=0 WHERE token_hash=?',await digest(secret)).run()
return json({ok:true})}

// Only anonymous public reads take this path. The home page never waits for cleanup.
if(p==='/api/list'&&req.method==='GET'&&!secret&&!invite){
 const cutoff=day()-7
 const [prefs,items,expired]=await env.DB.batch([
  q('SELECT body FROM settings WHERE id=1'),
  q('SELECT id,body,created,expires FROM posts WHERE expires>=? ORDER BY created DESC',cutoff),
  q('SELECT id,body FROM posts WHERE expires<? LIMIT 5',cutoff)
 ])
 if(expired.results.length){
  const clean=async()=>{for(const r of expired.results){
    const res=await q('DELETE FROM posts WHERE id=? AND expires<?',r.id,cutoff).run()
    if(res.meta.changes)await bucket.delete(keys(parse(r)))
  }}
  if(ctx?.waitUntil)ctx.waitUntil(clean().catch(()=>{}))
  else await clean()
 }
 const settings=JSON.parse(prefs.results[0]?.body||'{}')
 if(!validSupport(settings.support))settings.support=defaultSupport
 const entries=[]
 for(const r of items.results){
  const item=parse(r)
  if(!v2&&item.kind==='intern')continue
  delete item.sizes
  delete item.created
  item.isNew=now-r.created<7200000
  if(!item.end){item.closed=item.expires<day();delete item.expires}
  entries.push(item)
 }
 return json({feedVersion:2,entries,settings,owner:false,admin:false,members:[],email:'',bytes:0})
}
const settings=JSON.parse((await q('SELECT body FROM settings WHERE id=1').first())?.body||'{}')
if(!validSupport(settings.support))settings.support=defaultSupport
if(p==='/api/list'||p==='/api/admin'){
const manage=p==='/api/admin';check(!manage||admin,'Sign in with your authorised admin account.',403)
const expired=await all('SELECT * FROM posts WHERE expires<? LIMIT 20',day()-7)
for(const r of expired){const res=await q('DELETE FROM posts WHERE id=? AND expires<?',r.id,day()-7).run();if(res.meta.changes)await bucket.delete(keys(parse(r)))}
const rows=await all('SELECT * FROM posts WHERE expires>=? ORDER BY created DESC',day()-7)
const entries=rows.filter(r=>(v2||parse(r).kind!=='intern')&&(!manage||owner||r.author===email)).map(r=>({...parse(r),...(manage&&owner?{author:r.author}:{created:undefined,isNew:Date.now()-r.created<7200000})}))
if(!manage)for(const item of entries){
delete item.sizes
if(!item.end){item.closed=item.expires<day();delete item.expires}
}
const members=manage&&owner?await all('SELECT * FROM members'):[] 
let social
if(manage&&owner&&v2){
 await views()
 const counts=new Map((await all('SELECT * FROM post_views')).map(r=>[r.id,r.n]))
 social=await meta()
 const shares=await all('SELECT id,network,status FROM social_jobs')
 for(const a of entries){
 a.views=counts.get(a.id)||0
 a.shares=shares.filter(r=>r.id===a.id).map(r=>r.network+' • '+r.status).join(' / ')||undefined
 }
}
return json({feedVersion:2,social,entries,settings,admin,owner:manage&&owner,members,email:manage?email:'',bytes:manage&&owner?rows.reduce((s,r)=>s+parse(r).sizes.reduce((a,b)=>a+b,0),0):0})}
check(post&&admin,'Access denied',403)
if(p==='/api/member'||p==='/api/settings'){
check(owner,'Owner only',403);const b=await req.json()
if(p==='/api/member'){const e=b.email.trim().toLowerCase();check(/^\S+@\S+\.\S+$/.test(e)&&e!==email&&['active','disabled','removed'].includes(b.access))
if(b.access!=='active')await q('UPDATE credentials SET token_hash=NULL,expires_at=0 WHERE email=?',e).run()
await q('INSERT INTO members(email,access) VALUES(?,?) ON CONFLICT(email) DO UPDATE SET access=excluded.access',e,b.access).run()
await q('DELETE FROM invites WHERE email=?',e).run()
if(b.access==='active'&&!await q('SELECT email FROM credentials WHERE email=?',e).first()){
const key=crypto.randomUUID()+crypto.randomUUID()
await q('INSERT INTO invites VALUES(?,?,?)',e,await digest(key),now+86400000).run()
return json({invite:key})}}
else{check(/^https:\/\/whatsapp\.com\/channel\/[a-zA-Z0-9]+$/.test(b.channel)&&/^\d{7,15}$|^$/.test(b.phone));const support=b.support??settings.support;check(validSupport(support),'Check the support email');await q('INSERT OR REPLACE INTO settings VALUES(1,?)',JSON.stringify({support,phone:b.phone,channel:b.channel})).run()}
return json({ok:true})}
const split=p==='/api/publish'
let uid,scope,payload
const pending=[]
if(split||p==='/api/upload-part'){
payload=await req.json()
uid=payload.uid
check(typeof uid==='string'&&/^[a-f0-9-]{36}$/.test(uid))
scope=await digest(email+'|'+uid)
await q('CREATE TABLE IF NOT EXISTS upload_parts (scope TEXT, name TEXT, offset_bytes INTEGER, content BLOB, touched INTEGER, PRIMARY KEY(scope,name,offset_bytes))').run()
await q('DELETE FROM upload_parts WHERE touched<?',now-86400000).run()
const done=await q("SELECT content AS id FROM upload_parts WHERE scope=? AND name='done'",scope).first()
if(done)return json({id:done.id})
if(!split){
const {key,i,content}=payload
check(typeof key==='string'&&/^[a-f0-9-]{36}(-sm)?$/.test(key)&&Number.isInteger(i)&&i>=0&&i<6000000&&i%65536===0&&typeof content==='string'&&content.length<=87400)
const raw=atob(content)
check(raw.length>0&&raw.length<=65536&&i+raw.length<=6000000)
if(!i)check(raw.slice(0,4)==='RIFF'&&raw.slice(8,12)==='WEBP','Invalid WebP')
await q('INSERT OR REPLACE INTO upload_parts VALUES(?,?,?,?,?)',scope,key,i,Uint8Array.from(raw,c=>c.charCodeAt(0)).buffer,now).run()
return json({ok:true})
}}
const id=Number(url.searchParams.get('id')||0)
const row=id?await q('SELECT * FROM posts WHERE id=?',id).first():null
check(!id||row&&(owner||row.author===email),'Post unavailable',403)
const old=row?parse(row):{images:[],sizes:[]}
if(p==='/api/delete'){check(owner&&row,'Owner only',403);await q('DELETE FROM posts WHERE id=?',id).run();await bucket.delete(keys(old));return json({ok:true})}
check(split||p==='/api/save')
const form=split?null:await req.formData(),b=split?payload.data:JSON.parse(form.get('data'))
const intern=b.kind==='intern'
check(!row||(old.kind==='intern')===intern,'Cannot change post type')
const a={kind:intern?'intern':'admission',images:[],sizes:[],e:!!b.e}
for(const k of ['n','c','p','province','type','level','session','description','link','official']){
a[k]=String(b[k]||'').trim();check(a[k].length<=(k==='description'?3000:1024))
if((k==='link'||k==='official')&&a[k]){const u=new URL(a[k]);check(u.protocol==='https:'&&!u.username&&!u.password,'Use an HTTPS link');a[k]=u.href}}
const expires=Date.parse(b.date+'T00:00:00Z')/86400000
check(a.n&&Number.isInteger(expires)&&expires>=day()-7&&b.order.length>=(intern?0:1)&&b.order.length<=5,'Check name, date and images')
a.end=b.unknown?null:expires;if(!a.end)a.e=false
const created=[]
try{
for(const k of b.order){
const pos=old.images.indexOf(k)
if(pos!==-1){a.images.push(k);a.sizes.push(old.sizes[pos]);continue}
const key=crypto.randomUUID();let size=0
for(const suffix of ['','-sm']){
if(split){
const name=k+suffix,n=b.parts[name]
check(Number.isInteger(n)&&n>0&&n<=6000000,'Invalid size')
const parts=await all('SELECT offset_bytes AS off,length(content) AS len FROM upload_parts WHERE scope=? AND name=? ORDER BY offset_bytes',scope,name)
check(parts.length===Math.ceil(n/65536)&&parts.every((r,j)=>r.off===65536*j&&r.len===Math.min(65536,n-r.off)),'Incomplete image. Retry.',409)
pending.push(q('INSERT INTO media SELECT ?,offset_bytes,content FROM upload_parts WHERE scope=? AND name=?',key+suffix,scope,name))
size+=n;continue
}
const f=form.get(k+suffix);check(f&&f.size<=6e6,'Image too large')
const buf=await f.arrayBuffer();check(new TextDecoder().decode(buf.slice(8,12))==='WEBP','Invalid image')
await bucket.put(key+suffix,buf);created.push(key+suffix);size+=f.size}
a.images.push(key);a.sizes.push(size)}
const body=JSON.stringify(a)
let saved=id
if(split&&!id){
const result=await env.DB.batch([...pending,q('INSERT INTO posts(author,created,expires,body) VALUES(?,?,?,?)',email,now,expires,body),q("INSERT INTO upload_parts VALUES(?,'done',0,last_insert_rowid(),?)",scope,now),q("INSERT INTO members(email,access,total) VALUES(?,'active',1) ON CONFLICT(email) DO UPDATE SET total=total+1",email),q("DELETE FROM upload_parts WHERE scope=? AND name!='done'",scope)])
saved=result[pending.length].meta.last_row_id
}else if(id){if(split&&pending.length){await env.DB.batch(pending);created.push(...keys(a).filter(k=>!keys(old).includes(k)))}
const result=await q('UPDATE posts SET body=?,expires=? WHERE id=? AND body=?',body,expires,id,row.body).run();check(result.meta.changes,'Refresh and retry',409)}
else{const results=await env.DB.batch([q('INSERT INTO posts(author,created,expires,body) VALUES(?,?,?,?)',email,Date.now(),expires,body),q("INSERT INTO members(email,access,total) VALUES(?,'active',1) ON CONFLICT(email) DO UPDATE SET total=total+1",email)]);saved=results[0].meta.last_row_id}
created.length=0
if(split&&id)await q("DELETE FROM upload_parts WHERE scope=?",scope).run()
const removed=keys(old).filter(x=>!keys(a).includes(x));if(removed.length)await bucket.delete(removed)
return json({id:saved})
}catch(e){if(created.length)await bucket.delete(created);throw e}
}
export default {async fetch(req,env,ctx){try{return await handler(req,env,ctx)}catch(e){return json({error:e.codeHTTP?e.message:'Request failed. Please check your connection and try again.'},e.codeHTTP||500)}}}

async function socialRoutes({req,env,url,p,post,q,all,owner,email,primary,secret,digest,now}){
 const origin='https://pakedu-admissions.mtahir00811.workers.dev'
 const redirect=origin+'/api/social/callback'
 const version=env.META_VERSION||'v23.0'
 const client_id=env.META_APP_ID,client_secret=env.META_APP_SECRET,pageId=String(env.META_PAGE_ID||'')
 const configured=!!(client_id&&client_secret&&/^\d+$/.test(pageId)&&/^v\d+\.\d+$/.test(version))
 const route=p.split('/').pop()
 const publicRoute=['callback','image'].includes(route)&&!post
 check(owner||publicRoute,'Owner only',403)
 if(publicRoute)check(url.origin===origin,'Wrong callback host')
 if(route==='image'){
 const key=url.searchParams.get('key')
 check(key&&/^[a-f0-9-]{36}$/.test(key))
 const row=await q('SELECT jpeg FROM social_images WHERE k=? AND expiry>?',key,now).first()
 check(row,'Image expired',404)
 return new Response(new Uint8Array(row.jpeg),{headers:{'Content-Type':'image/jpeg','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})
 }
 await env.DB.batch([
 q('CREATE TABLE IF NOT EXISTS social_accounts(network TEXT PRIMARY KEY,page TEXT,account TEXT,label TEXT,token BLOB,expiry INTEGER)'),
 q('CREATE TABLE IF NOT EXISTS social_auth(state TEXT PRIMARY KEY,network TEXT,session TEXT,expiry INTEGER)'),
 q('CREATE TABLE IF NOT EXISTS social_jobs(id INTEGER REFERENCES posts(id) ON DELETE CASCADE,network TEXT,status TEXT,PRIMARY KEY(id,network))'),
 q('CREATE TABLE IF NOT EXISTS social_images(k TEXT PRIMARY KEY,expiry INTEGER,jpeg BLOB)')])
 await env.DB.batch([
 q('DELETE FROM social_images WHERE expiry<=?',now),q('DELETE FROM social_auth WHERE expiry<=?',now),q('DELETE FROM social_accounts WHERE expiry<=?',now)])
 if(route==='status'||p==='/api/admin'){
 const status={configured,facebook:false,instagram:false}
 if(configured)for(const r of await all('SELECT network,label FROM social_accounts WHERE page=?',pageId)){status[r.network]=true;status[r.network+'Name']=r.label}
 return p==='/api/admin'?status:json(status)
 }
 check(configured,'Finish Meta setup on Cloudflare first.',409)
 const data=post?await req.json():{}
 let net=data.network
 if(!publicRoute)check(post&&['facebook','instagram'].includes(net))
 const graph=async(path,params,token,write=false)=>{
 const form=new URLSearchParams(params)
 const headers=token?{Authorization:'Bearer '+token}:{}
 const res=await fetch('https://graph.facebook.com/'+version+'/'+path+(write?'':'?'+form),{headers,method:write?'POST':'GET',body:write?form:undefined,redirect:'error',signal:AbortSignal.timeout(15000)})
 const result=await res.json()
 if(!res.ok||result.error) {
 if(result.error?.code===190&&net)await q('DELETE FROM social_accounts WHERE network=?',net).run()
 check(false,'Meta declined the request ('+Number(result.error?.code||res.status)+'). Check account permissions and reconnect if needed.',502)
 }
 return result
 }
 const enc=new TextEncoder()
 async function protect(value,decode=false){
 const key=await crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',enc.encode('pakedu:oauth:'+client_secret)),'AES-GCM',false,['encrypt','decrypt'])
 const bytes=decode?new Uint8Array(value):null
 const iv=decode?bytes.slice(0,12):crypto.getRandomValues(new Uint8Array(12))
 const opts={name:'AES-GCM',iv,additionalData:enc.encode(net+':'+pageId)}
 if(decode)return new TextDecoder().decode(await crypto.subtle.decrypt(opts,key,bytes.slice(12)))
 const ct=await crypto.subtle.encrypt(opts,key,enc.encode(value))
 return new Uint8Array([...iv,...new Uint8Array(ct)]).buffer
 }
 if(route==='disconnect'){
 await q('DELETE FROM social_accounts WHERE network=?',net).run()
 await q('DELETE FROM social_auth WHERE network=?',net).run()
 return json({ok:true})
 }
 if(route==='connect'){
 const state=crypto.randomUUID()+crypto.randomUUID()
 await q('INSERT INTO social_auth VALUES(?,?,?,?)',await digest(state),net,await digest(secret),now+600000).run()
 const scope='pages_show_list,pages_read_engagement,'+(net==='facebook'?'pages_manage_posts':'instagram_basic,instagram_content_publish')
 return json({url:'https://www.facebook.com/'+version+'/dialog/oauth?'+new URLSearchParams({client_id,redirect_uri:redirect,state,scope,response_type:'code'})})
 }
 if(route==='callback'){
 const state=await digest(url.searchParams.get('state')||'')
 const auth=await q('DELETE FROM social_auth WHERE state=? AND expiry>? RETURNING network,session',state,now).first()
 const holder=auth&&await q('SELECT email FROM credentials WHERE token_hash=? AND expires_at>?',auth.session,now).first()
 check(holder&&await digest(holder.email)===primary,'Session expired. Return to PakEdu and reconnect.',403)
 net=auth.network
 const code=url.searchParams.get('code')
 check(code,'Connection cancelled. Return to PakEdu.')
 const short=await graph('oauth/access_token',{client_id,client_secret,redirect_uri:redirect,code})
 const long=await graph('oauth/access_token',{client_id,client_secret,grant_type:'fb_exchange_token',fb_exchange_token:short.access_token})
 const ig=net==='instagram'
 const pages=await graph('me/accounts',{limit:100,fields:'id,name,access_token'+(ig?',instagram_business_account{id,username}':'')},long.access_token)
 const page=pages.data.find(x=>x.id===pageId)
 check(page&&page.access_token,'Select the configured Facebook Page and grant access.')
 const account=ig?page.instagram_business_account:page
 check(account?.id,'Check that a professional Instagram account is linked to this Page.')
 const grants=await graph('me/permissions',{},long.access_token)
 for(const perm of ig?['instagram_basic','instagram_content_publish']:['pages_manage_posts'])
 check(grants.data.some(g=>g.permission===perm&&g.status==='granted'),'Publishing permission missing.')
 const label=ig?'@'+account.username:page.name
 await q('INSERT OR REPLACE INTO social_accounts VALUES(?,?,?,?,?,?)',net,pageId,account.id,label,await protect(ig?long.access_token:page.access_token),now+1000*(long.expires_in||3600)).run()
 return new Response('Connected '+label+'. Return to PakEdu and refresh Social accounts.',{headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer'}})
 }
 check(route==='share'&&post)
 const {id,caption,jpeg}=data
 check(Number.isSafeInteger(id)&&typeof caption==='string'&&caption.trim()&&caption.length<=2200,'Check caption (max 2200).')
 check(await q('SELECT id FROM posts WHERE id=? AND author=?',id,email).first(),'Only your own posts can be shared.',403)
 const acc=await q('SELECT * FROM social_accounts WHERE network=? AND page=?',net,pageId).first()
 check(acc,'Please connect this account again.',409)
 const token=await protect(acc.token,true)
 const key=crypto.randomUUID()
 const image=origin+'/api/social/image?key='+key
 let bytes
 if(jpeg){
 check(typeof jpeg==='string'&&jpeg.length<2400000,'Image too large')
 const raw=atob(jpeg)
 check(raw.startsWith('\xff\xd8\xff'),'JPEG required')
 bytes=Uint8Array.from(raw,c=>c.charCodeAt(0)).buffer
 }
 check(bytes||net==='facebook','Instagram needs a poster.')
 const lock=await q("INSERT INTO social_jobs VALUES(?,?,'sharing') ON CONFLICT(id,network) DO UPDATE SET status='sharing' WHERE status='failed'",id,net).run()
 if(!lock.meta.changes){
 const prev=await q('SELECT status FROM social_jobs WHERE id=? AND network=?',id,net).first()
 if(prev.status==='published')return json({ok:true})
 return json({error:'Check Meta before sharing again. Delivery not confirmed.'},409)
 }
 let sending=false
 try{
 if(bytes)await q('INSERT INTO social_images VALUES(?,?,?)',key,now+900000,bytes).run()
 let result
 if(net==='facebook'){
 sending=true
 result=await graph(pageId+(bytes?'/photos':'/feed'),bytes?{url:image,caption}:{message:caption},token,true)
 }else{
 const container=await graph(acc.account+'/media',{image_url:image,caption},token,true)
 let ready=false
 for(let i=0;i<6;i++){
 await new Promise(r=>setTimeout(r,3000))
 const progress=await graph(container.id,{fields:'status_code'},token)
 if(progress.status_code==='FINISHED'){ready=true;break}
 if(['ERROR','EXPIRED'].includes(progress.status_code))break
 }
 check(ready,'Instagram poster did not finish processing.',502)
 sending=true
 result=await graph(acc.account+'/media_publish',{creation_id:container.id},token,true)
 }
 if(!result.id)throw Error()
 await q("UPDATE social_jobs SET status='published' WHERE id=? AND network=?",id,net).run()
 return json({ok:true})
 }catch(e){
 const uncertain=sending&&!e.codeHTTP
 await q('UPDATE social_jobs SET status=? WHERE id=? AND network=?',uncertain?'check Meta':'failed',id,net).run()
 if(uncertain)return json({error:'Delivery uncertain. Check Meta to avoid duplicates.'},409)
 throw e
 }finally{if(bytes)await q('DELETE FROM social_images WHERE k=?',key).run()}
}
