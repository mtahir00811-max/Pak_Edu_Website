const defaultSupport='muhammadtahirshahi811@gmail.com'
const validSupport=v=>typeof v==='string'&&v.length<=180&&/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-zA-Z]{2,}$/.test(v)
const day=()=>Math.floor((Date.now()+18000000)/86400000)
const json=(x,status=200)=>Response.json(x,{status,headers:{'Cache-Control':'private,no-store'}})
function check(b,m='Invalid input',s=400){if(!b)throw Object.assign(new Error(m),{codeHTTP:s})}
const keys=a=>a.images.flatMap(x=>[x,x+'-sm'])
const parse=r=>({...JSON.parse(r.body),id:r.id,created:r.created,expires:r.expires})
async function handler(req,env){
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
if(!Object.hasOwn(assets,file))return new Response('Not found',{status:404})
return new Response(assets[file],{headers:{'Content-Type':(file.endsWith('js')?'application/javascript':'text/html')+'; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})}
if(post)check(req.headers.get('X-Portal')==='1'&&(!req.headers.get('Origin')||req.headers.get('Origin')===url.origin),'Request rejected',403)

const primary='msabawoon443@gmail.com'
const digest=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),x=>x.toString(16).padStart(2,'0')).join('')
const allowed=async e=>e===primary||!!await q("SELECT email FROM members WHERE email=? AND access='active'",e).first()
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
const email=account?.email||'',owner=email===primary,admin=!!email&&await allowed(email)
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

const settings=JSON.parse((await q('SELECT body FROM settings WHERE id=1').first())?.body||'{}')
if(!validSupport(settings.support))settings.support=defaultSupport
if(p==='/api/list'||p==='/api/admin'){
const manage=p==='/api/admin';check(!manage||admin,'Sign in with your authorised admin account.',403)
const expired=await all('SELECT * FROM posts WHERE expires<? LIMIT 20',day()-7)
for(const r of expired){const res=await q('DELETE FROM posts WHERE id=? AND expires<?',r.id,day()-7).run();if(res.meta.changes)await bucket.delete(keys(parse(r)))}
const rows=await all('SELECT * FROM posts WHERE expires>=? ORDER BY created DESC',day()-7)
const entries=rows.filter(r=>!manage||owner||r.author===email).map(r=>({...parse(r),...(manage&&owner?{author:r.author}:{created:undefined,isNew:Date.now()-r.created<7200000})}))
if(!manage)for(const item of entries){
delete item.sizes
if(!item.end){item.closed=item.expires<day();delete item.expires}
}
const members=manage&&owner?await all('SELECT * FROM members'):[] 
return json({entries,settings,admin,owner:manage&&owner,members,email:manage?email:'',bytes:manage&&owner?rows.reduce((s,r)=>s+parse(r).sizes.reduce((a,b)=>a+b,0),0):0})}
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
const a={images:[],sizes:[],e:!!b.e}
for(const k of ['n','c','p','province','type','level','session','description','link','official']){
a[k]=String(b[k]||'').trim();check(a[k].length<=(k==='description'?3000:1024))
if((k==='link'||k==='official')&&a[k]){const u=new URL(a[k]);check(u.protocol==='https:'&&!u.username&&!u.password,'Use an HTTPS link');a[k]=u.href}}
const expires=Date.parse(b.date+'T00:00:00Z')/86400000
check(a.n&&Number.isInteger(expires)&&expires>=day()-7&&b.order.length>=1&&b.order.length<=5,'Check name, date and images')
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
export default {async fetch(req,env){try{return await handler(req,env)}catch(e){console.error(e.message);return json({error:e.codeHTTP?e.message:'Request failed. Please check your connection and try again.'},e.codeHTTP||500)}}}
