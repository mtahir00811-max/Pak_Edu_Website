const feedStyle=document.createElement('style')
feedStyle.textContent=`
.feed{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:22px;align-items:start;margin:4px auto 22px;max-width:1020px}
.feed .noticeCard{min-width:0;border:1px solid var(--line);border-radius:18px;overflow:hidden;background:var(--paper);box-shadow:0 5px 18px #1026400a}
.feed .heading{display:block;width:100%;text-align:left;padding:16px;overflow-wrap:anywhere;border-radius:0}
.heading strong{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:18px;line-height:1.3;letter-spacing:-.35px}
.heading small,.heading .when{display:flex;margin-top:8px;gap:6px;align-items:center;flex-wrap:wrap}
.heading .when{font-size:13px;color:var(--sub)}
.when svg{width:16px;color:var(--blue)}
.gallery{position:relative;background:white;border-block:1px solid var(--line)}
.slides{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;aspect-ratio:4/5}
.slides::-webkit-scrollbar{display:none}
.slides button{flex:0 0 100%;height:100%;padding:0;border-radius:0;scroll-snap-align:start;cursor:zoom-in;background:white;min-width:0}
.slides img{width:100%;height:100%;object-fit:contain;color:#153250}
.gallery .switch{position:absolute;top:48%;width:36px;height:36px;border-radius:50%;background:#102640db;color:white;padding:6px}
.prev{left:6px}.next{right:6px}
.gallery .switch:disabled{display:none}
.feed .actions{display:grid;grid-template-columns:1fr 1fr;gap:4px;margin:0;padding:8px}
.feed .actions>*{font-size:14px;min-height:42px;gap:6px;padding:6px 2px}
.feed .actions svg{width:18px;height:18px}
.feed .actions .primary{background:#10483f;color:white}
.feed .actions .primary:hover{background:#176957}
.feed .counter{position:absolute;right:9px;top:9px;pointer-events:none;background:#102640e6;color:white;padding:5px 9px;border-radius:20px;font-size:12px}
.feed:has(>:only-child){grid-template-columns:minmax(0,530px);justify-content:center}
@media(max-width:800px){.feed{grid-template-columns:minmax(0,1fr);max-width:550px;gap:16px}.heading strong{font-size:17px}}
@media(max-width:400px){.feed .actions>*{font-size:12px;gap:4px}.feed .actions{padding:6px 4px}.feed .heading{padding:12px}}
`
document.head.append(feedStyle)
function movePic(btn,dir){
 const strip=btn.parentElement.querySelector('.slides')
 strip.scrollBy({left:dir*strip.clientWidth,behavior:'smooth'})
}
function countPics(strip){
 const n=Math.round(strip.scrollLeft/strip.clientWidth)+1,total=strip.childElementCount
 if(total<2)return
 const g=strip.parentElement
 g.querySelector('.counter').textContent=n+' / '+total
 g.querySelector('.prev').disabled=n<=1
 g.querySelector('.next').disabled=n>=total
}
function linked(s){return (s||'').replace(/(?:https?:\/\/|www\.)[^\s<>"']+/gi,t=>'<a target="_blank" rel="noopener noreferrer" href="'+(/^www\./i.test(t)?'https://':'')+t+'">'+t+'</a>')}
function noticeCard(a){
 const title=a.n.replace(/^\*+\s*/,'')
 const canApply=a.expires>=day(Date.now())&&/^https:\/\//i.test(a.link||'')
 const liked=saved.includes(a.id),count=a.images.length
 const info=[a.c,a.p].filter(Boolean).join(' · ')
 return `<article class="noticeCard">
 <button class="heading" onclick="openPost(${a.id})"><strong>${title}${icon('M9 5L16 12L9 19')}</strong>
 ${info?'<small>'+info+'</small>':''}
 <span class="when">${cal} Last date: ${fmt(a)} ${badge(a)}</span></button>
 ${a.kind==='intern'&&a.description?'<div style="padding:0 16px 14px;white-space:pre-wrap;overflow-wrap:anywhere">'+linked(a.description)+'</div>':''}
 <div class="gallery" ${count?'':'hidden'}><div class="slides" onscroll="countPics(this)">${a.images.map((id,i)=>`<button aria-label="Zoom advertisement ${i+1}" onclick="showPic(this.firstElementChild)"><img loading="lazy" decoding="async" alt="Advertisement ${i+1}" src="/media/${encodeURIComponent(id)}"></button>`).join('')}</div>
 ${count>1?`<span class="counter">1 / ${count}</span><button class="switch prev" aria-label="Previous image" disabled onclick="movePic(this,-1)">${icon('M15 5L8 12L15 19')}</button><button class="switch next" aria-label="Next image" onclick="movePic(this,1)">${icon('M9 5L16 12L9 19')}</button>`:''}</div>
 <div class="actions"><button class="${liked?'saved':''}" aria-pressed="${liked}" onclick="toggle(${a.id})">${heart}${liked?'Saved':'Favourite'}</button>
 <button onclick="share(this,${a.id})">${icon('M12 16V3M7 8L12 3L17 8M4 13V21H20V13')}Share</button>
 <button onclick="openPost(${a.id})">Details</button>${canApply?`<a class="primary" href="${a.link}" target="_blank" rel="noopener noreferrer">Apply ↗</a>`:''}</div></article>`
}
const nameSite='PakEdu',channel='https://whatsapp.com/channel/0029Vb9T29L1t90ZUfJIS62a'
const icon=p=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+p+'"/></svg>'
const heart=icon('M12 21 3 12C-3 4 7 0 12 7 17 0 27 4 21 12Z'),cal=icon('M3 5H21V21H3ZM3 10H21M7 3V7M17 3V7')
brand.innerHTML=icon('M1 9 12 3 23 9 12 15ZM5 12V17Q12 23 19 17V12M22 10V17')+nameSite
join.href=channel;join.innerHTML=icon('M4 17A10 10 0 1 1 8 21L2 22ZM8 7Q7 13 16 17L18 14 14 12 13 13 10 10 11 9Z')+'WhatsApp<span>Channel</span>'
search.insertAdjacentHTML('afterbegin',icon('M16 16L22 22M18 10A8 8 0 1 1 2 10A8 8 0 1 1 18 10'))
function mode(d){document.body.classList.toggle('dark',d);theme.innerHTML=icon(d?'M12 1V3M12 21V23M1 12H3M21 12H23M17 12A5 5 0 1 1 7 12A5 5 0 1 1 17 12':'M20 15A9 9 0 0 1 9 4A9 9 0 1 0 20 15');localStorage.dark=d}
mode(localStorage.dark==='true');theme.onclick=()=>mode(!document.body.classList.contains('dark'))
const rep=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
scene.innerHTML=`<svg class="art" aria-hidden="true" viewBox="0 0 550 270">
<circle cx="347" cy="133" r="108" fill="#fff9db"/><path fill="#b4dedc" d="M0 226L93 162 109 170 189 110 283 179 387 146 470 87 501 111 550 75V270H0Z"/>
<path fill="#80c3c0" d="M0 250L112 180 137 191 219 146 321 201 481 132 550 161V270H0Z"/>
<g stroke="#27516c" fill="none" stroke-width="2">${[110,158,450,478].map((x,i)=>'<path transform="translate('+x+' '+(60+i%2*21)+')" d="M0 0Q7 -2 11 5Q13 -2 22 -3"/>').join('')}</g>
<defs><g id="tree"><rect x="-3" y="-4" width="6" height="54" fill="#185c67"/><ellipse cy="-10" rx="17" ry="47" fill="#258579"/><path fill="#116764" d="M0 -50Q33 23 0 36Z"/></g>
<g id="wing"><rect width="163" height="92" fill="#efa777"/><path d="M-4 0H167M0 43H163" stroke="#ffe5bd" stroke-width="7"/>${rep(12,i=>'<path transform="translate('+(6+i%6*26)+' '+(11+Math.floor(i/6)*44)+')" fill="#234662" stroke="#ffe1b8" stroke-width="3" d="M0 30V9Q0 4 8 0Q16 4 16 9V30Z"/>')}</g>
<g id="tower"><rect width="39" height="105" fill="#cd754e"/><rect x="4" width="28" height="105" fill="#f6b680"/><path fill="#184962" d="M10 44V20Q19 4 28 20V44ZM10 96V69Q19 54 28 69V96ZM0 0Q-3 -17 19 -34Q41 -17 39 0Z"/><path stroke="#ffebc8" stroke-width="6" d="M-4 0H43M-2 51H41"/></g></defs>
${[76,107,158,465,505,540].map((x,i)=>'<use href="#tree" x="'+x+'" y="'+(188+i%3*12)+'"/>').join('')}
<use href="#wing" x="108" y="150"/><use href="#wing" x="355" y="150"/><use href="#tower" x="188" y="134"/><use href="#tower" x="399" y="134"/>
<path d="M313 92V20" stroke="#20465e" stroke-width="3"/><path fill="#06704e" d="M315 21Q335 28 350 19V42Q330 51 315 43Z"/><path fill="white" d="M315 21L321 23V45L315 43ZM338 38A7 7 0 1 1 329 28Q326 37 338 38"/><circle cx="336" cy="31" r="1.8" fill="white"/>
<path fill="#164a64" d="M260 121Q247 86 313 58Q379 86 366 121Z"/><path fill="#267381" d="M270 118Q255 93 313 58Q288 88 290 118Z"/>
<rect x="250" y="120" width="126" height="123" fill="#db8252"/><rect x="264" y="130" width="98" height="114" fill="#ffce96"/><path fill="#bd623f" d="M271 242V183Q271 161 313 142Q355 161 355 183V242Z"/><path fill="#183f57" d="M285 242V190Q285 172 313 158Q341 172 341 190V242Z"/><path stroke="#fff0cf" stroke-width="9" d="M241 120H385M98 241H527"/>
<path fill="#14615d" d="M0 270Q26 232 69 242Q110 195 136 235Q180 211 201 240L313 253 428 234Q455 209 473 235Q518 193 550 224V270Z"/><path fill="#fae0b6" d="M260 237H366L414 270H212Z"/><path stroke="#c18d69" stroke-width="4" d="M250 246H376M235 256H391M219 266H407"/></svg>`
let data=[]
const day=t=>Math.floor((t+18000000)/86400000)
const escapeText=v=>v.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const fmt=a=>a.end===null?'Last Date Not Announced':new Date(a.end*86400000).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
const pages={home:'Open Admissions',intern:'Internships',favourites:'Favourites',closed:'Closed'}
const info={About:'Explore university admission notices across Pakistan. Search by university, compare deadlines and save favourites on this browser.',Contact:'Direct WhatsApp chat is not configured yet. Follow the channel for admission updates.',Privacy:'This website saves your favourites and theme in this browser. Clearing site data removes them. External websites have their own privacy policies.',Disclaimer:'This independent service is not affiliated with any university or government organization. Verify deadlines and requirements on the official university website before applying. All notices in this preview are illustrative.'}
let saved=JSON.parse(localStorage.liveSaved||'[]'),filter=-1,limit=6
const go=(id,label)=>'<a href="#'+id+'">'+label+'</a>'
foot.innerHTML=Object.keys(info).map(x=>go(x,x==='Privacy'?'Privacy Policy':x)).join('')+go('closed','Closed Admissions')
const route=()=>location.hash.slice(1)||'home'
function badge(a){
let d=a.expires-day(Date.now())
if(d<0)return '<span class="badge urgent">Closed</span>'
return (a.isNew?'<span class="badge new">NEW</span> ':'')+(a.e?'<span class="badge extended">Deadline Extended</span> ':'')+'<span class="badge '+(a.end&&d<4?'urgent':'')+'">'+(!a.end||d>=7?'Open':d===0?'Last Day Today':d===1?'1 Day Left':d+' Days Left')+'</span>'
}
function fav(a){return '<button class="heart '+(saved.includes(a.id)?'saved':'')+'" aria-label="Favourite '+a.n+'" aria-pressed="'+saved.includes(a.id)+'" onclick="event.stopPropagation();toggle('+a.id+')">'+heart+'</button>'}
function toggle(id){saved=saved.includes(id)?saved.filter(x=>x!==id):saved.concat(id);localStorage.liveSaved=JSON.stringify(saved);render()}
function back(){if(history.state?.from)history.back();else location.hash='home'}
function openPost(id){fetch('/api/view',{method:'POST',headers:{'Content-Type':'application/json','X-Portal':'1'},body:JSON.stringify({id})}).catch(()=>{});history.pushState({from:route()},'','#admission-'+id);render();scrollTo(0,0)}
async function share(btn,id){
const url=id?location.origin+'/#admission-'+id:location.href
try{if(navigator.share)await navigator.share({title:nameSite,url});else{await navigator.clipboard.writeText(url);const old=btn.innerHTML;btn.textContent='Copied';setTimeout(()=>btn.innerHTML=old,1800)}}catch(e){if(e.name!=='AbortError')prompt('Copy admission link',url)}}
function showPic(img){large.src=img.src;large.className='';zoom.showModal()}
function render(){
const r=route(),today=day(Date.now()),arr=data.filter(a=>a.expires+7>=today),isList=Object.hasOwn(pages,r)
saved=saved.filter(id=>arr.some(a=>a.id===id));localStorage.liveSaved=JSON.stringify(saved)
nav.innerHTML=Object.keys(pages).map(k=>'<a class="'+(r===k?'active':'')+'" href="#'+k+'">'+(k==='home'?'Admissions':k==='closed'?'Closed':pages[k])+'</a>').join('')+go('Contact','Contact')
hero.hidden=tools.hidden=!isList;document.title=nameSite+' | '+(isList?pages[r]:'Admissions')
if(!isList){
let a=arr.find(x=>r==='admission-'+x.id)
list.innerHTML='<button onclick="back()">Back</button>'
if(!a){list.innerHTML+=Object.hasOwn(info,r)?'<article class=panel><h2>'+r+'</h2><p>'+info[r]+'</p>'+(r==='Contact'&&contact?'<a class=wa href="https://wa.me/'+contact+'">Message us on WhatsApp</a>':join.outerHTML.replace('id="join"',''))+'</article>':'<article class=panel><h2>Admission No Longer Available</h2>'+go('home','View Latest Admissions')+'</article>';return}
const closed=a.expires<today
list.innerHTML+=`<div class="detail"><article class=panel ${a.images.length?"":"hidden"}><b>Advertisement · Tap to zoom</b>${(a.images).map((src,i)=>'<img class=poster onclick="showPic(this)" src="/media/'+src+'" alt="Advertisement '+(i+1)+'">').join('')}</article><div><section class=panel>${badge(a)}<h2 style="margin-top:16px">${a.n}</h2><p>${[a.c,a.p].filter(Boolean).join(' · ')}</p><p>${[a.province,a.level,a.type,a.session].filter(Boolean).join(' · ')}</p><p style='white-space:pre-wrap'>${linked(a.description)}</p>${a.official?'<a href="'+a.official+'" target=_blank rel=noopener>Official website</a>':''}<small>Last date to apply</small><br><b>${fmt(a)}</b><p>${closed?'<button disabled>Applications closed</button>':a.link?'<a class="primary" href="'+a.link+'" target="_blank" rel="noopener">Apply Online</a>':''}</p><div class=actions>${fav(a)}<button class=outline onclick="share(this)">Share post</button></div>${join.outerHTML.replace('id="join"','')}</section></div></div>`;return
}
document.querySelector('#title').textContent=pages[r]
chips.innerHTML=r!=='home'?'':[-1,3].map(x=>'<button class="'+(filter===x?'chosen':'')+'" onclick="filter='+x+';limit=6;render()">'+(x===-1?'All':x===0?'Today':'Next '+x+' days')+'</button>').join('')
query.placeholder=r==='intern'?'Search internships':'Search notices'
let items=arr.filter(a=>(r==='home'?a.kind!=='intern':r==='intern'?a.kind==='intern':true)&&(r==='closed'?a.expires<today:r==='favourites'?saved.includes(a.id):a.expires>=today)&&[a.n,a.description,a.c,a.p].join(' ').toLowerCase().includes(query.value.trim().toLowerCase())&&(r!=='home'||filter<0||a.end&&a.end>=today&&a.end<=today+filter))
let s=sort.selectedIndex
items.sort((a,b)=>s===0?b.id-a.id:s===3?a.n.localeCompare(b.n):!a.end?1:!b.end?-1:(a.end-b.end)*(s===1?1:-1))
list.innerHTML='<div class="feed">'+items.slice(0,limit).map(noticeCard).join('')+'</div>'+(items.length>limit?'<button style="margin:auto" class=outline onclick="limit+=6;render()">Load more posts</button>':'')
if(!items.length)list.innerHTML='<section class=panel>'+(r==='favourites'&&!saved.length?'Tap the heart on an admission to save it here.':'No matching posts.')+'<button class=outline onclick="resetList();location.hash=\'home\';render()">View all open admissions</button></section>'
}
function resetList(){query.value='';filter=-1;limit=6;sort.selectedIndex=0}
query.oninput=sort.onchange=()=>{limit=6;render()}
search.onsubmit=e=>{e.preventDefault();render();tools.scrollIntoView()}
window.onhashchange=e=>{if(!e.oldURL.includes('#admission-')){resetList();scrollTo(0,0)}render()}
let contact=''
async function refresh(){
try{
let res=await fetch('/api/list?feed=2',{cache:'no-store'})
if(!res.ok)throw Error()
const result=await res.json()
data=result.entries.map(a=>Object.fromEntries(Object.entries(a).map(([k,v])=>[k,typeof v==='string'?escapeText(v):v])))
for(const post of data)if(!post.end)post.expires=day(Date.now())-(post.closed?1:0)
join.href=result.settings.channel||channel
contact=result.settings.phone||''
if(contact)info.Contact='Have a question about an admission?'
notice.textContent=result.offline?'Offline · Showing previously saved information':data.length?'':'No admissions published yet.'
render()
}catch{notice.textContent='Unable to refresh admissions. Check your connection.'}}
refresh()
window.addEventListener('pageshow',e=>{if(e.persisted)refresh()})
window.addEventListener('focus',refresh)
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js')
