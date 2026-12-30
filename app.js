'use strict';
{
const $=i=>document.getElementById(i),E=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const fold=s=>s.normalize('NFD').replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g,'').toLowerCase().replace(/[ςϲ]/g,'σ').replace(/[ʾʿ’‘]/g,"'");
const IX={};let W={flags:{},grades:{}};
const FL=W.flags,TY={episode:'Episode',clip:'Clip',social:'Post',guest:'Guest spot'};
const CK={read:'Passage read in the linked edition',extracted:'Confirm the page or section before citing','via secondary':'Known only through a secondary source',study:'Modern study'};
const SEEN={read:'read',extracted:'seen in extract',abstract:'seen as abstract or record'},GR=W.grades,PG='Page number comes from a digital copy. Check it against the printed book.';
const store=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem(k));localStorage.setItem(k,JSON.stringify(v))}catch{return null}};
const IMG={};let all=[],shown=[],lim=80,ix=store('ix')||'all',cur=null,saved=new Set(store('saved')||[]),size=store('size')||18,terms=[];
const plain=s=>String(s??'').replace(/\*/g,'');
const hl=h=>{if(!terms.length)return h;const r=new RegExp('('+terms.map(t=>E(t).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')','gi');return h.split(/(<[^>]*>|&#\d+;)/).map((p,i)=>i%2?p:p.replace(r,'<mark>$1</mark>')).join('')};
const T=s=>hl(E(s)),I=s=>hl(E(s).replace(/\*([^*]+)\*/g,'<i>$1</i>'));
const A=(u,t)=>/^https?:\/\//.test(u||'')?`<a href="${E(u)}" target="_blank" rel="noopener">${E(t)}</a>`:'';
const fmt=t=>{t=Math.floor(t||0);const h=Math.floor(t/3600),m=Math.floor(t/60)%60,s=String(t%60).padStart(2,'0');return h?`${h}:${String(m).padStart(2,'0')}:${s}`:`${m}:${s}`};
const year=(d)=>{const m=/^(\d{4})(?:-(\d\d))?(?:-(\d\d))?/.exec(d||'');return m?+m[1]+((m[2]||1)-1)/12+((m[3]||1)-1)/372:null};
const day=d=>{const m=/^(\d{4})-(\d\d)(?:-(\d\d))?$/.exec(d||'');return m?new Date(+m[1],m[2]-1,m[3]||1).toLocaleDateString('en-US',m[3]?{year:'numeric',month:'long',day:'numeric'}:{year:'numeric',month:'long'}):d||'Undated'};
const norm=(k,r)=>{const media=IX[k][1]==='media',o={k,r,key:k+':'+r.id,media,date:media?day(r.date):r.date,y:media?year(r.date):r.sort,added:r.added||''};
 if(media){o.title=r.title;o.sub=r.show;o.kind=TY[r.type]||r.type;o.themes=[...new Set((r.flags||[]).map(f=>FL[f.cat]||f.cat).concat((r.flags||[]).some(f=>f.divine)?['Read as divine message']:[]))]}
 else if(IX[k][1]==='objects'){o.title=r.name;o.sub=r.place;o.kind=r.kind;o.themes=[GR[r.grade]||r.grade,r.scope];o.ok=r.cites.length>0&&r.cites.every(c=>c.s==='read')}
 else{o.title=`${r.author}, ${plain(r.work)}`;o.sub=plain(r.loc);o.kind=r.type&&r.type!=='Passage'?r.type:r.kind;o.themes=r.themes||[];o.ok=r.check==='read'||r.check==='study'}
 return o};
const cite=o=>{const r=o.r;if(o.media)return`${r.host?r.host+'. ':''}“${r.title}.” ${r.show}, ${o.date}. ${r.url}`;if(IX[o.k][1]==='objects')return`${r.name} (${r.holds})\n`+r.cites.map(c=>plain(c.c)+(c.u?' '+c.u:'')).join('\n');return plain(r.primary+(r.secondary?'\nFound in: '+r.secondary:'')+(r.other?'\nAlso: '+r.other.primary:''))};
const quote=(t,l)=>t?`<blockquote dir="auto"${l?` lang="${E(l)}"`:''}>${T(t)}</blockquote>`:'';
const trans=(t,by)=>t?`<h3>Translation</h3>${quote(t,'en')}${by?`<p class="${/claude/i.test(by)?'warn':'n'}">${T(by)}</p>`:''}`:'';
function body(o){const r=o.r;let h=`<p class="meta">${E(IX[o.k][0])} · ${E(o.date)}</p>`;
 if(o.media){const at=t=>r.yt?`https://www.youtube.com/watch?v=${encodeURIComponent(r.yt)}&t=${Math.floor(t||0)}s`:r.url;
  h+=`<h2>${T(r.title)}</h2><p class="meta">${[r.show,o.kind,r.dur,r.ep&&'Episode '+r.ep].filter(Boolean).map(T).join(' · ')}</p>${r.approx?'<p class="warn">The date is approximate.</p>':''}${(r.guests||[]).length?`<p><b>With:</b> ${T(r.guests.join(', '))}</p>`:''}${r.desc?`<p>${T(r.desc)}</p>`:'<p class="n">No summary yet.</p>'}<p class="n">${[A(r.url,'Open source'),...Object.entries(r.links||{}).map(([n,u])=>A(u,n))].filter(Boolean).join(' · ')}</p>`;
  if(r.segs?.length)h+=`<h3>Timestamps</h3><ul>${r.segs.map(s=>`<li class="t">${A(at(s.t),fmt(s.t))||fmt(s.t)}<span><b>${T(s.label)}</b> ${T(s.note)}</span></li>`).join('')}</ul>`;
  if(r.flags?.length)h+=`<h3>Flagged language (${r.flags.length})</h3><ul>${r.flags.map(f=>{const not=f[IX[o.k][2]];return`<li class="t">${A(at(f.t),fmt(f.t))||fmt(f.t)}<span><b>${T(f.term)}</b> <span class="n">${E(FL[f.cat]||f.cat)}${f.divine?', read as divine message':''}${f.speaker?'; speaker: '+T(f.speaker):''}</span><br>${T(f.context)}${not?`<br><span class="warn">${not===true?'Not '+E(IX[o.k][0])+' speaking.':T(not)}</span>`:''}</span></li>`}).join('')}</ul>`;
  for(const n of['note','date_note','title_note','scan_note','segs_note','seg_note','chapters_note','yt_note'])if(r[n])h+=`<p class="n">${T(r[n])}</p>`;
  return h}
 if(IX[o.k][1]==='objects'){h+=`<h2>${T(r.name)}</h2><p class="meta">${T(r.place)} · ${E(o.kind)} · ${E(GR[r.grade]||r.grade)}</p><p class="n"><b>Held:</b> ${T(r.holds)}</p>${(r.images||[]).map(m=>`<figure><img loading="lazy" src="${E(IMG[m.f]||'')}" alt="${E(m.alt)}"><figcaption class="n">${T(m.cap)} ${E(m.lic)}. ${A(m.u,'Source')}</figcaption></figure>`).join('')}${r.noimg?`<p class="n">${T(r.noimg)}</p>`:''}<p>${I(r.what)}</p>${quote(r.latin,'la')}<h3>${E(W.body)}</h3><p>${I(r.body)}</p><h3>Caution</h3><p>${I(r.caution)}</p><h3>Citations</h3><ul>${r.cites.map(c=>`<li>${I(c.c)} <span class="${c.s==='read'?'n':'warn'}">${c.s==='read'?'Read':c.s==='extracted'?'Seen in extract':'Check before citing'}</span> ${A(c.u,'Open')}</li>`).join('')}</ul>`;return h}
 h+=`<h2>${T(r.author)}, <i>${T(plain(r.work))}</i></h2><p class="meta">${I(r.loc)}</p><p>${I(r.summary)}</p><p class="${o.ok?'n':'warn'}">${E(CK[r.check]||r.check)}</p>`;
 if(Array.isArray(r.original))for(const x of r.original)h+=`<h3>${E(x.lang)} text</h3>${quote(x.text,{Greek:'grc',Latin:'la','Old English':'ang'}[x.lang])}<p class="n">${I([x.ed,x.at].filter(Boolean).join(', '))} ${A(x.url,'Open the text')} ${T(x.how)}</p>`;
 else if(r.original)h+=`<h3>Original text</h3>${quote(r.original,r.original_lang)}`;
 h+=trans(r.translation,r.translator);
 h+=`<h3>${r.type==='Lost book'?'Known from':'Primary source'}</h3><p>${I(r.primary)} ${A(r.url,'Open source')}</p>${r.page_check?`<p class="warn">${PG}</p>`:''}${r.secondary?`<h3>Found in</h3><p>${I(r.secondary)}</p>`:''}`;
 if(r.support?.length)h+=`<h3>Scholarly support</h3><ul>${r.support.map(s=>`<li><span class="n">For the ${E(s.on)}:</span> ${I(s.cite)} ${I(s.says)} <span class="${s.seen==='read'?'n':'warn'}">${E(SEEN[s.seen]||s.seen)}</span> ${A(s.url,'Open')}</li>`).join('')}</ul>`;
 if(!(r.support||[]).some(s=>s.on==='date'))h+='<p class="warn">Date not yet checked against scholarship.</p>';
 if(r.note)h+=`<h3>Note</h3><p>${I(r.note)}</p>`;
 if(r.zotero)h+=`<p class="n"><b>In your Zotero:</b> ${T(r.zotero)}</p>`;
 if(r.other){const x=r.other;h+=`<h3>Also cited as</h3><p>${I(x.primary)} ${A(x.url,'Open source')}</p>${x.secondary?`<p class="n">Found in: ${I(x.secondary)}</p>`:''}${x.page_check?`<p class="warn">${PG}</p>`:''}${quote(x.original,'ar')}${trans(x.translation,x.translator)}<p class="n">Date given there: ${T(x.date_original||x.date)}</p>${x.note?`<p class="n">${I(x.note)}</p>`:''}`}
 if(r.see&&all.some(x=>x.key===o.k+':'+r.see))h+=`<p><button data-see="${E(o.k+':'+r.see)}">See related entry</button></p>`;
 return h+`<p class="n">${T([...o.themes,...(r[W.tagField]?[W.tag+': '+r[W.tagField].join(', ')]:[])].join(', '))}</p>`}
function options(){const S=all.filter(o=>ix==='all'||o.k===ix);for(const[id,f,n]of[['theme',o=>o.themes,'Any theme'],['kind',o=>[o.kind],'Any kind']]){const v=$(id).value,c={};for(const o of S)for(const t of f(o))if(t)c[t]=(c[t]||0)+1;$(id).innerHTML=`<option value="">${n}</option>`+Object.keys(c).sort().map(t=>`<option value="${E(t)}">${E(t)} (${c[t]})</option>`).join('');$(id).value=c[v]?v:''}}
function tabs(){const c={all:all.length};for(const o of all)c[o.k]=(c[o.k]||0)+1;$('tabs').innerHTML=[['all','All'],...Object.entries(IX).map(([k,v])=>[k,v[0]])].map(([k,n])=>`<button data-ix="${k}" aria-pressed="${k===ix}">${n} ${(c[k]||0).toLocaleString()}</button>`).join('')}
function find(){const q=$('q').value.trim();terms=q.split(/\s+/).filter(t=>t.length>1);const F=fold(q).split(/\s+/).filter(Boolean),th=$('theme').value,ki=$('kind').value,ck=$('check').value,so=$('sort').value;
 shown=all.filter(o=>(ix==='all'||o.k===ix)&&(!th||o.themes.includes(th))&&(!ki||o.kind===ki)&&(!ck||(ck==='saved'?saved.has(o.key):ck==='notes'?o.r.segs?.length:!o.media&&o.ok===(ck==='ok')))&&(!F.length||F.every(t=>(o.s??=fold(JSON.stringify(o.r))).includes(t))));
 shown.sort(so==='added'?(a,b)=>b.added.localeCompare(a.added):(a,b)=>a.y==null?1:b.y==null?-1:so==='old'?a.y-b.y:b.y-a.y);lim=80;list();$('list').scrollTop=0;nav()}
function list(){$('count').textContent=`${shown.length.toLocaleString()} ${shown.length===1?'entry':'entries'}`;
 $('list').innerHTML=shown.slice(0,lim).map(o=>`<button class="row" data-key="${E(o.key)}" aria-current="${o===cur}"><small>${E(o.date)}${ix==='all'?' · '+E(IX[o.k][0]):''}${saved.has(o.key)?' · Saved':''}</small><b>${T(o.title)}</b><small>${T(o.sub)}</small></button>`).join('')+(shown.length>lim?'<button id="more">Show more</button>':'')||'<p style="padding:16px">Nothing matches. Clear a filter or try another word.</p>'}
function nav(){const i=shown.indexOf(cur);$('prev').disabled=i<1;$('next').disabled=i<0||i>=shown.length-1;$('save').setAttribute('aria-pressed',!!cur&&saved.has(cur.key));$('save').textContent=cur&&saved.has(cur.key)?'Saved':'Save';$('copy').textContent='Copy citation'}
function show(o,open=true){if(!o)return;cur=o;$('entry').innerHTML=body(o);$('pane').scrollTop=0;store('last',o.key);for(const b of $('list').querySelectorAll('.row'))b.setAttribute('aria-current',b.dataset.key===o.key);nav();if(open){document.body.classList.add('open');if(location.hash!=='#reading')location.hash='reading'}}
const close=()=>document.body.classList.remove('open');
addEventListener('hashchange',()=>{if(location.hash!=='#reading')close();else if(cur)document.body.classList.add('open')});
$('back').onclick=()=>{close();if(location.hash==='#reading')history.back()};
$('prev').onclick=()=>show(shown[shown.indexOf(cur)-1]);$('next').onclick=()=>show(shown[shown.indexOf(cur)+1]);
$('save').onclick=()=>{if(!cur)return;saved.has(cur.key)?saved.delete(cur.key):saved.add(cur.key);store('saved',[...saved]);nav();list()};
$('copy').onclick=()=>{if(cur)navigator.clipboard.writeText(cite(cur)).then(()=>$('copy').textContent='Copied',()=>$('copy').textContent='Copy failed')};
const scale=d=>{size=Math.max(15,Math.min(28,size+d));document.documentElement.style.setProperty('--read',size+'px');store('size',size)};$('small').onclick=()=>scale(-1);$('big').onclick=()=>scale(1);scale(0);
$('tabs').onclick=e=>{const b=e.target.closest('[data-ix]');if(b){ix=b.dataset.ix;store('ix',ix);if(IX[ix]?.[1]==='media')$('sort').value='new';else if(ix!=='all')$('sort').value='old';tabs();options();find()}};
$('list').onclick=e=>{if(e.target.id==='more'){lim+=80;list();return}const b=e.target.closest('.row');if(b)show(all.find(o=>o.key===b.dataset.key))};
$('entry').onclick=e=>{const k=e.target.dataset?.see;if(k)show(all.find(o=>o.key===k))};
let tm;$('q').oninput=()=>{clearTimeout(tm);tm=setTimeout(find,180)};for(const i of['theme','kind','check','sort'])$(i).onchange=find;
// ---- storage, keys and updates
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))),un=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),enc=new TextEncoder();
const idb=new Promise((ok,no)=>{const r=indexedDB.open('index-reader',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const kv=async(k,v)=>{const d=await idb;return new Promise((ok,no)=>{const t=d.transaction('kv',v===undefined?'readonly':'readwrite'),q=v===undefined?t.objectStore('kv').get(k):t.objectStore('kv').put(v,k);t.oncomplete=()=>ok(q.result);t.onerror=t.onabort=()=>no(t.error)})};
let key,code='',keyId='',installEvt;
async function device(){let p=await kv('key');if(!p){const n=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},false,['deriveBits']);p={priv:n.privateKey,pub:new Uint8Array(await crypto.subtle.exportKey('raw',n.publicKey))};await kv('key',p);p=await kv('key')}
 key=p.priv;code='IR1.'+b64(p.pub);keyId=b64(await crypto.subtle.digest('SHA-256',p.pub)).slice(0,16)}
async function open(head,buf){const w=head.keys[keyId];if(!w)throw Error('locked');
 const eph=await crypto.subtle.importKey('raw',un(head.eph),{name:'ECDH',namedCurve:'P-256'},false,[]),z=await crypto.subtle.deriveBits({name:'ECDH',public:eph},key,256);
 const kek=await crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:un(head.eph),info:enc.encode('index-reader v1 '+keyId)},await crypto.subtle.importKey('raw',z,'HKDF',false,['deriveKey']),{name:'AES-GCM',length:256},false,['decrypt']);
 const cek=await crypto.subtle.importKey('raw',await crypto.subtle.decrypt({name:'AES-GCM',iv:un(w.iv)},kek,un(w.k)),'AES-GCM',false,['decrypt']);
 const gz=await crypto.subtle.decrypt({name:'AES-GCM',iv:un(head.iv)},cek,buf);
 return new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream('gzip'))).json()}
async function load(){const have=await kv('files')||{},out=[];for(const[id,h]of Object.entries(have))out.push(await open(h,await kv('f:'+id)));
 out.sort((a,b)=>a.order-b.order);all=[];for(const k in IX)delete IX[k];
 for(const p of out){IX[p.id]=[p.name,p.type,p.not];Object.assign(FL,p.words.flags);Object.assign(GR,p.words.grades);W.body=p.words.body;W.tag=p.words.tag;W.tagField=p.words.tagField;Object.assign(IMG,p.img||{});all.push(...p.items.map(r=>norm(p.id,r)))}
 if(ix!=='all'&&!IX[ix])ix='all';if(IX[ix]?.[1]==='media')$('sort').value='new';const l=cur?.key||store('last');tabs();options();find();if(all.length)show(all.find(o=>o.key===l)||shown[0],false);else $('count').textContent='No indexes on this tablet yet.'}
const say=t=>{$('pm').textContent=t};
const when=t=>t?new Date(t).toLocaleString('en-US',{month:'long',day:'numeric',hour:'numeric',minute:'2-digit'}):'never';
let busy=false;
async function sync(){if(busy)return;busy=true;try{
 const r=await fetch('data/manifest.json?t='+Date.now(),{cache:'no-store'});if(r.status===404){say('This tablet is ready. The indexes have not been uploaded yet.');return}if(!r.ok)throw Error('net');
 const m=await r.json(),have=await kv('files')||{},next={},got=[];
 if(!Object.values(m.files).every(h=>h.keys[keyId])){say('This tablet is not set up yet. Copy the device code and paste it to Claude.');return}
 for(const[id,h]of Object.entries(m.files)){next[id]=h;if(have[id]?.v===h.v)continue;say('Downloading updates…');const f=await fetch(`data/${encodeURIComponent(id)}.bin?v=${encodeURIComponent(h.v)}`,{cache:'no-store'});if(!f.ok)throw Error('net');const b=await f.arrayBuffer();await open(h,b);got.push([id,b])}
 for(const[id,b]of got)await kv('f:'+id,b);await kv('files',next);await kv('checked',Date.now());
 if(got.length||Object.keys(have).length!==Object.keys(next).length)await load();
 say(`Up to date. Indexes last changed ${when(m.updated)}.`);if($('panel').dataset.first){delete $('panel').dataset.first;$('panel').close()}
 }catch(e){const c=await kv('checked').catch(()=>0);say(c?`Could not update just now. Everything on this tablet still works. Last checked ${when(c)}.`:'Could not download the indexes. Check the connection and try again.')}finally{busy=false}}
const panel=first=>{$('ph').textContent=first?'Set up this tablet':'Updates';if(first)$('panel').dataset.first='1';if(!$('panel').open)$('panel').showModal()};
$('dev').onclick=()=>{panel(false);sync()};$('check2').onclick=sync;$('pclose').onclick=()=>$('panel').close();
$('ccopy').onclick=()=>navigator.clipboard.writeText(code).then(()=>$('ccopy').textContent='Copied',()=>{$('code').select();$('ccopy').textContent='Select the code and copy it'});
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;$('inst').hidden=false});addEventListener('appinstalled',()=>{$('inst').hidden=true});
$('inst').onclick=async()=>{await installEvt?.prompt();$('inst').hidden=true};
let lastTry=Date.now();document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-lastTry>36e5){lastTry=Date.now();sync()}});addEventListener('online',sync);
(async()=>{try{await device();$('code').value=code;try{await load()}catch{all=[];$('count').textContent='The saved copy could not be opened. Checking for a fresh one…';await kv('files',{})}
 if(!all.length)panel(true);navigator.storage?.persist?.();await sync()}catch(e){panel(true);say('This browser could not save the key. Open this page in Chrome, not in a private tab.')}})();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
}
