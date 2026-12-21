let setupKey=location.hash.slice(1)
if(setupKey)history.replaceState(null,'',location.pathname)
async function proof(password,salt){
const enc=new TextEncoder(),key=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveBits'])
const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode(salt),iterations:600000},key,256)
return Array.from(new Uint8Array(bits),x=>x.toString(16).padStart(2,'0')).join('')}
let state,files=[],draftKey,editing,view='posts'
const $=id=>document.getElementById(id),esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const channel='https://whatsapp.com/channel/0029Vb9T29L1t90ZUfJIS62a'
const iso=d=>new Date(d*86400000).toISOString().slice(0,10)
const date=a=>a.end?iso(a.end):'Last Date Not Announced'
async function api(path,body){
const res=await fetch("/api/"+path,{cache:"no-store",method:body?"POST":"GET",headers:{"X-Portal":"1","X-Admin-Session":session,...(setupKey&&["setup","setup-info"].includes(path)?{"X-Setup-Key":setupKey}:{})},body:body?(body instanceof FormData?body:JSON.stringify(body)):undefined,redirect:"error"}).catch(()=>{throw Error("Connection failed at /api/"+path+". Check your network and try again.")});if(res.status===403&&session){lock();throw Error("Session ended. Sign in again.")}
const r=await res.json();if(!res.ok)throw Error(r.error||'Please sign in again');return r}
function message(s){msg.textContent=s;scrollTo(0,0)}
window.onunhandledrejection=e=>message(e.reason.message)
async function load(which='posts',note=''){
try{state=await api('admin')}catch(e){area.textContent='';message(e.message);return}
view=which;message(note);tabs.innerHTML=['posts','new',...(state.owner?['team','settings']:[])].map((k,i)=>'<button class="'+(view===k?'active':'')+'" onclick="load(\''+k+'\')">'+[state.owner?'Admissions':'My admissions','+ Add admission · U2','Admins','Settings'][i]+'</button>').join('')
if(view==='new')return edit()
if(view==='team')return team()
if(view==='settings')return settings()
const mb=state.bytes/1e6
area.innerHTML=(state.owner?'<div class=cards><section>Active admins<b>'+ (state.members.filter(a=>a.access==='active'&&a.email!==state.email).length+1)+'</b></section><section>My lifetime uploads<b>'+(state.members.find(a=>a.email===state.email)?.total||0)+'</b></section><section>Image storage<b>'+mb.toFixed(2)+' MB</b><progress max=500 value="'+mb+'"></progress><small>'+(mb>=400?'Storage warning · ':'')+Math.max(0,500-mb).toFixed(1)+' MB left in 500 MB image budget</small></section></div>':'')+'<div class=line><h1>'+(state.owner?'All admissions':'My admissions')+'</h1><button class=primary onclick="edit()">+ Add admission · U2</button></div><input id=find placeholder="Search by university" type=search oninput="rows()"><div id=results></div>';rows();if(state.owner)apkPanel()}
function apkPanel(){
 const box=document.createElement('section')
 box.style.overflowWrap='anywhere'
 box.innerHTML=`<div class=line><h2>APK downloads</h2><button type=button id=apkReload>Refresh</button></div>
 <div aria-live=polite id=apkData></div>
 <small>GitHub release downloads, including repeat downloads. This does not measure installs or unique users.</small>
 <details><summary id=repoCaption></summary><form id=repoForm><label>Public GitHub repository (owner/name)<input required id=repoField maxlength=160></label><button type=submit>Use on this device</button></form></details>`
 area.querySelector('.cards').after(box)
 const field=box.querySelector('#repoField'),button=box.querySelector('#apkReload'),out=box.querySelector('#apkData')
 let repo=localStorage.pakEduApkRepo||'mtahir00811-max/PakEdu-App'
 field.value=repo
 async function refreshCount(){
   if(button.disabled)return
   button.disabled=true
   box.querySelector('#repoCaption').textContent='Repository · '+repo
   out.textContent='Checking GitHub…'
   try{
     const r=await api('apk-count?repo='+encodeURIComponent(repo))
     if(!r.files.length){out.textContent='No APK found. Attach an APK to a public GitHub Release and publish it.';return}
     out.innerHTML='<strong style="display:block;font-size:32px;color:#10483f">'+r.total.toLocaleString('en-US')+'</strong><details><summary>Downloads by file</summary>'+r.files.map(f=>'<div class=line><span>'+esc(f.tag)+' · '+esc(f.name)+'</span><b>'+f.count.toLocaleString('en-US')+'</b></div>').join('')+'</details>'
   }catch(err){out.textContent=err.message}
   finally{button.disabled=false}
 }
 button.onclick=refreshCount
 box.querySelector('form').onsubmit=e=>{
   e.preventDefault()
   if(button.disabled)return
   repo=field.value.trim().replace(/^https:\/\/github\.com\//i,'').replace(/\/$/,'')
   localStorage.pakEduApkRepo=repo
   refreshCount()
 }
 refreshCount()
}

function rows(){
results.innerHTML=state.entries.filter(a=>a.n.toLowerCase().includes($('find').value.toLowerCase())).map(a=>`<article><img alt="" src="/media/${a.images[0]}-sm"><div><b>${esc(a.n)}</b><br>${a.expires<Math.floor((Date.now()+18e6)/864e5)?'Closed · ':''}${date(a)}${state.owner?'<br><small>'+esc(a.author)+' · '+new Date(a.created).toLocaleString('en-PK',{timeZone:'Asia/Karachi'})+' PKT</small>':''}</div><a href="/#admission-${a.id}">View</a><button onclick="caption(${a.id})">Copy caption</button><button onclick="edit(${a.id})">Edit</button>${state.owner?'<button class=danger onclick="removePost('+a.id+')">Delete</button>':''}</article>`).join('')||'<section>No admissions found. Use Add admission to publish a notice.</section>'}
async function caption(id){const a=state.entries.find(x=>x.id===id),text=[a.n,a.p,'Last date: '+date(a),location.origin+'/#admission-'+id,state.settings.channel||channel].filter(Boolean).join('\n');try{await navigator.clipboard.writeText(text);message('Caption copied.')}catch{prompt('Copy caption',text)}}
async function removePost(id){if(confirm('Permanently delete this admission and its images?')){await api('delete?id='+id,{});load('posts','Admission deleted.')}}
async function member(body){const r=await api('member',body);if(r.invite)prompt('Send privately to this admin only. Valid for 24 hours.',location.origin+'/admin#'+r.invite)}
function team(){
area.innerHTML='<h1>Manage admins</h1><section><form id=invite><label>Admin account email<input type=email required id=mail></label><p>Enter an email to generate a private setup link.</p><button class=primary>Add admin</button></form></section>'+state.members.map((a,i)=>'<article><div>'+esc(a.email)+'<br><small>'+a.total+' lifetime uploads · '+(a.email===state.email?'Super Admin':a.access)+'</small></div>'+(a.email===state.email?'':['active','disabled','removed'].map((k,j)=>a.access===k?'':'<button onclick="change('+i+','+j+')">'+['Enable','Disable','Remove'][j]+'</button>').join(''))+'</article>').join('')
invite.onsubmit=async e=>{e.preventDefault();await member({email:mail.value,access:'active'});load('team','Admin added.')}}
async function change(i,j){if(j===2&&!confirm('Remove admin access? Existing posts and counts will remain.'))return;await member({email:state.members[i].email,access:['active','disabled','removed'][j]});load('team')}
function settings(){area.innerHTML='<section><h2>Contact settings</h2><form id=options><label>Public support email<input id=supportEmail type=email required maxlength=180></label><label>Channel URL<input id=chan type=url required></label><label>Contact number with country code (digits only)<input id=phone inputmode=numeric pattern="[0-9]{7,15}" placeholder="923001234567"></label><button class=primary>Save settings</button></form></section>';supportEmail.value=state.settings.support||"muhammadtahirshahi811@gmail.com";chan.value=state.settings.channel||channel;phone.value=state.settings.phone||'';options.onsubmit=async e=>{e.preventDefault();await api('settings',{support:supportEmail.value.trim(),phone:phone.value,channel:chan.value});load('settings','Settings saved.')}}
const fields={c:'City',province:'Province or region',type:'Public / Private',level:'Degree level',session:'Session',p:'Programmes',official:'University website (HTTPS)'}
function edit(id){
editing=id;draftKey='draft-'+state.email+'-'+(id||'new')
const post=state.entries.find(a=>a.id===id),draft=JSON.parse(localStorage.getItem(draftKey)||'null'),a=draft||post||{}
files=(post?.images||[]).map(key=>({key,src:'/media/'+key}));message(draft?'Restored text draft. Reattach any new images before publishing.':'')
area.innerHTML=`<div class=line><h1>${id?'Edit':'Add'} admission</h1><button onclick="load()">Cancel</button></div>
<form id=entry><section><label>University name *<input name=n required maxlength=180 placeholder="University name"></label>
<div class=grid><label><span id=dateLabel></span><input name=date type=date required></label><label>Apply online link<input name=link type=url pattern="https://.*" placeholder="https://"></label></div>
<label><input name=unknown type=checkbox> Last date not announced</label><label><input name=e type=checkbox> Deadline extended</label></section>
<section><h2>Advertisement *</h2><label class=drop>Choose 1–5 images<input type=file id=upload multiple accept="image/jpeg,image/png,image/webp"></label><div id=pics></div><small>First image is the cover. Tap an image to check text quality. Only text fields are saved in a local draft.</small></section>
<section><details><summary>Optional admission details</summary><div class=grid>${Object.entries(fields).map(([k,l])=>'<label>'+l+'<input name="'+k+'" '+(k==='official'?'type=url pattern="https://.*"':'')+'></label>').join('')}</div><label>Description<textarea name=description rows=4 maxlength=3000></textarea></label></details></section>
<footer class=line><button type=button onclick="discard()">Clear draft</button><button type=button onclick="review()">Preview</button><button id=publish class=primary>${id?'Save changes':'Publish'}</button></footer></form>`
for(const el of entry.elements)if(el.name){if(el.type==='checkbox')el.checked=!!a[el.name];else el.value=a[el.name]||''}
if(post&&!draft){entry.elements.date.value=iso(post.expires);entry.elements.unknown.checked=!post.end}
entry.oninput=()=>{labels();localStorage.setItem(draftKey,JSON.stringify(values()))};labels();draw();upload.onchange=()=>addPics([...upload.files]);entry.onsubmit=save}
function discard(){localStorage.removeItem(draftKey);edit(editing)}
function labels(){let b=entry.elements.unknown.checked;dateLabel.textContent=b?'Internal expiry (hidden from students) *':'Last date to apply *';entry.elements.e.disabled=b;if(b)entry.elements.e.checked=false}
function values(){return Object.fromEntries(new FormData(entry))}
function draw(){pics.innerHTML=files.map((a,i)=>`<div><img onclick="inspect(${i})" src="${a.src}" alt="Page ${i+1}"><br><button type=button onclick="move(${i})" ${i?'':'disabled'}>Earlier</button><button type=button onclick="files.splice(${i},1);draw()">Remove</button></div>`).join('')}
function move(i){files.splice(i-1,0,files.splice(i,1)[0]);draw()}
function inspect(i){preview.innerHTML='<img src="'+files[i].src+'">';modal.showModal()}
async function addPics(input){
if(files.length+input.length>5){upload.value='';return message('Maximum five images.')}
publish.disabled=upload.disabled=true
try{for(const f of input){
const im=await createImageBitmap(f)
async function compress(max){const c=document.createElement('canvas'),ratio=Math.min(1,max/Math.max(im.width,im.height));c.width=Math.max(1,Math.round(im.width*ratio));c.height=Math.max(1,Math.round(im.height*ratio));c.getContext('2d').drawImage(im,0,0,c.width,c.height);return new Promise(r=>c.toBlob(r,'image/webp',.92))}
const full=await compress(3200),sm=await compress(240);im.close()
if(full.type!=='image/webp'||full.size>6e6)throw Error()
files.push({src:URL.createObjectURL(full),full,sm,key:crypto.randomUUID()});draw()}
}catch{message('Use a smaller JPG, PNG or WebP image in a modern browser.')}finally{upload.value='';publish.disabled=upload.disabled=false}}
function review(){let a=values();preview.innerHTML='<h2>'+esc(a.n)+'</h2>'+esc(a.unknown?'Last Date Not Announced':a.date)+'\n'+esc([a.c,a.p,a.description,a.link].filter(Boolean).join('\n'))+files.map(f=>'<img src="'+f.src+'">').join('');modal.showModal()}
async function save(e){
e.preventDefault();if(!files.length)return message('Please add an advertisement image.')
const btn=publish, draft=draftKey, target=editing, list=files.slice()
if(btn.disabled)return
btn.disabled=true
const data={...values(),order:list.map(x=>x.key),parts:{}}
const signature=JSON.stringify([target,data])
if(save.signature!==signature){save.signature=signature;save.uid=crypto.randomUUID()}
const uid=save.uid
let stage='Starting'
async function send(route,obj){
let res
try{res=await fetch('/api/'+route,{method:'POST',headers:{'X-Portal':'1','X-Admin-Session':session,'Content-Type':'application/json'},body:JSON.stringify(obj),redirect:'error'})}
catch{throw Error('Network interrupted. Check Admissions before retrying.')}
const result=await res.json().catch(()=>null)
if(!res.ok||!result)throw Error('HTTP '+res.status+' · '+(result?.error||'Unexpected response'))
return result}
try{
message('Starting secure upload…')
const total=list.reduce((n,f)=>n+(f.full?Math.ceil(f.full.size/65536)+Math.ceil(f.sm.size/65536):0),0)
let count=0
for(const f of list)if(f.full)for(const suffix of ['','-sm']){
const blob=suffix?f.sm:f.full,key=f.key+suffix
data.parts[key]=blob.size
for(let i=0;i<blob.size;i+=65536){
stage='Upload '+(++count)+'/'+total
btn.textContent=stage;message(stage)
const bytes=new Uint8Array(await blob.slice(i,i+65536).arrayBuffer())
let str=''
for(let j=0;j<bytes.length;j+=8192)str+=String.fromCharCode(...bytes.subarray(j,j+8192))
await send('upload-part',{uid,key,i,content:btoa(str)})
}}
stage='Publishing';btn.textContent=stage;message(stage)
await send('publish'+(target?'?id='+target:''),{uid,data})
save.signature=null
localStorage.removeItem(draft);await load('posts','Saved to the website.')
}catch(err){btn.disabled=false;btn.textContent='Retry';message('U2 · '+stage+' · '+err.message)}}
let session='',expiry
function lock(){
session='';clearTimeout(expiry);state=null;files=[];tabs.innerHTML='';modal.close();preview.innerHTML='';logout.hidden=true;area.innerHTML='';message('');login()}
logout.onclick=async()=>{try{await api('logout',{})}finally{lock()}}
window.addEventListener('pageshow',e=>{if(e.persisted)lock()})
async function login(note=''){
let setup;try{setup=(await api('setup-info')).email}catch(e){message(e.message);return}
if(setupKey&&!setup){setupKey='';note='Invitation expired, invalid or already used. Sign in if you already set your password.'}
area.innerHTML=`<section id=auth><h1>${setup?'Set your admin password':'Admin sign in'}</h1>
<p>${setup?'Create a separate password for PakEdu. Use a unique password, not your email password.':'Manage university admissions with your PakEdu account.'}</p>
<form id=authForm method=post><label>Email address<input id=loginEmail type=email autocomplete=username required ${setup?'readonly':''}></label>
<label>${setup?'New password':'Password'}<input id=pw type=password required minlength=15 maxlength=256 autocomplete="${setup?'new':'current'}-password"></label>
${setup?'<label>Confirm password<input id=again type=password autocomplete=new-password required></label>':''}
<label><input id=reveal type=checkbox> Show password</label>
<button id=submitLogin class=primary>${setup?'Set password':'Sign in'}</button>
<small role=status id=authStatus>${setup?'Use at least 15 characters. Save your password in a password manager.':'For authorised admins only.'}</small></form></section>`
if(setup)loginEmail.value=setup
if(note)authStatus.textContent=note
reveal.onchange=()=>{pw.type=reveal.checked?'text':'password';if(setup)again.type=pw.type}
authForm.onsubmit=async ev=>{
ev.preventDefault()
if(setup&&pw.value!==again.value){authStatus.textContent='Passwords do not match.';return}
submitLogin.disabled=true;authStatus.textContent='Please wait…'
try{
const email=loginEmail.value
const salt=setup?crypto.randomUUID():(await api('salt',{email})).salt
const result=await api(setup?'setup':'login',{email,salt,password:await proof(pw.value,salt)})
setupKey=''
pw.value=''
if(setup){again.value='';await login('Password saved. Sign in with your new password.');loginEmail.value=setup;return}
session=result.token;expiry=setTimeout(lock,3600000);logout.hidden=false;await load()
}catch(e){authStatus.textContent=e.message;submitLogin.disabled=false}}
}
login()
