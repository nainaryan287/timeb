const SUPABASE_URL='https://bqvenelgsarvzgloyyxp.supabase.co',SUPABASE_KEY='sb_publishable_yr0bc8Rb4_0f4EgOC6BcOw_3NOdb1Ie';
const $=s=>document.querySelector(s),sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY);
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const store=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{$('#status').textContent='Device storage is full'}};
const iso=d=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
const shift=(s,n)=>{const d=new Date(s+'T12:00');d.setDate(d.getDate()+n);return iso(d)};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let uid=load('uid'),db=load('db:'+uid,{}),cfg;
const DEF={start:6,h12:true,remind:false,theme:'auto',accent:'',font:'system',size:16,radius:18,density:8,align:'left',side:'left',width:'680px',motion:'full',contrast:false,enter:true};
{const old=load('cfg',{});if(old.radius===10)delete old.radius;cfg={...DEF,...old}}
function saveCfg(){cfg.at=Date.now();cfg.dirty=true;store('cfg',cfg);apply();clearTimeout(last);last=setTimeout(sync,600)}
// Settings travel with the account, so no database change is needed. The newest change wins.
async function syncCfg(){const {data,error}=await sb.auth.getUser();if(error)throw error;const far=data.user.user_metadata?.timeb;
 if((cfg.dirty&&!(far?.at>cfg.at))||(!far&&load('cfg'))){const {dirty,...mine}=cfg;mine.at??=Date.now();const r=await sb.auth.updateUser({data:{timeb:mine}});if(r.error)throw r.error;if((cfg.at??mine.at)===mine.at){cfg={...cfg,at:mine.at,dirty:false};store('cfg',cfg)}}
 else if(far){cfg={...DEF,...far,dirty:false};store('cfg',cfg);apply()}}
const logical=()=>{const d=new Date();if(d.getHours()<cfg.start)d.setDate(d.getDate()-1);return iso(d)};
let day=logical(),tab='Day',q='',cur,timer,last,busy=false;
const label=h=>cfg.h12?`${h%12||12} ${h<12?'AM':'PM'}`:String(h).padStart(2,'0')+':00';
// The journal day runs from the start hour, so hours before it fall on the next calendar date.
const hours=()=>[...Array(24)].map((_,i)=>(i+ +cfg.start)%24);
const dayOf=e=>e.hour<cfg.start?shift(e.day,-1):e.day;
const live=()=>Object.values(db).filter(e=>!e.deleted);
const active=()=>live().filter(e=>!e.archived).sort((a,b)=>(a.day+String(a.hour).padStart(2,'0')+a.created_at).localeCompare(b.day+String(b.hour).padStart(2,'0')+b.created_at));
function put(e){e.updated_at=new Date().toISOString();e.dirty=true;db[e.id]=e;store('db:'+uid,db);clearTimeout(last);last=setTimeout(sync,600)}
async function sync(){
 if(!uid)return;if(busy){clearTimeout(last);last=setTimeout(sync,1000);return}const s=$('#status');
 if(!navigator.onLine){s.textContent='Offline. Saved on this device';return}
 busy=true;const me=uid;s.textContent='Syncing';
 try{
  const {data:{session}}=await sb.auth.getSession();if(session?.user.id!==me)throw Error('sign in again to sync');
  await syncCfg();
  const out=Object.values(db).filter(e=>e.dirty).map(({dirty,user_id,...e})=>e);
  if(out.length){const {error}=await sb.from('entries').upsert(out);if(error)throw error;
   for(const e of out)if(db[e.id]?.updated_at===e.updated_at)delete db[e.id].dirty}
  for(let i=0;;i+=1000){const {data,error}=await sb.from('entries').select('*').order('id').range(i,i+999);if(error)throw error;
   if(uid!==me)return;
   for(const r of data)if(!db[r.id]?.dirty)db[r.id]=r;if(data.length<1000)break}
  store('db:'+me,db);s.textContent='Saved and synced';if(!$('#view').contains(document.activeElement))render();
 }catch(x){s.textContent='Saved on this device. Sync failed: '+x.message}finally{busy=false}
}
const card=(e,meta)=>`<button class="note" data-id="${esc(e.id)}">${meta?`<small>${esc(e.day)}, ${label(e.hour)}</small>\n`:''}${e.pinned?'★ ':''}${esc(e.body)}${e.tags.length?`\n<small>${e.tags.map(t=>'#'+esc(t)).join(' ')}</small>`:''}</button>`;
function results(){const w=q.toLowerCase().split(/\s+/).filter(Boolean);
 const pool=w.includes('is:archived')?live().filter(e=>e.archived):active();
 const r=pool.filter(e=>w.every(t=>t==='is:archived'||(t==='is:pinned'?e.pinned:t[0]==='#'?e.tags.some(x=>x.toLowerCase()===t.slice(1)):(e.day+' '+e.body+' '+e.tags).toLowerCase().includes(t))));
 $('#res').innerHTML=r.reverse().slice(0,200).map(e=>card(e,1)).join('')||'<p>No matching notes.</p>'}
function render(){
 $('nav').innerHTML=['Day','Stats','Search','Settings'].map(t=>`<button data-tab="${t}" ${t===tab?'aria-current="page"':''}>${t}</button>`).join('');
 const v=$('#view'),all=active();
 if(tab==='Day'){const es=all.filter(e=>dayOf(e)===day),n=new Date();
  v.innerHTML=`<h1>${new Date(day+'T12:00').toLocaleDateString(undefined,{weekday:'long'})}. <span>${new Date(day+'T12:00').toLocaleDateString(undefined,{day:'numeric',month:'long'})}.</span></h1><p><small>${new Set(es.map(e=>e.hour)).size} of 24 hours logged${all.length?'':'. Tap any hour to write your first note.'}</small></p>
  <div class="row"><button data-go="-1" aria-label="Previous day">‹</button><button data-go="0">Today</button><button data-go="1" aria-label="Next day">›</button><input type="date" id="pick" value="${day}"></div>`+
  hours().map(h=>{const list=es.filter(e=>e.hour===h),d=h<cfg.start?shift(day,1):day;return `<div class="hour ${d===iso(n)&&h===n.getHours()?'now':''}"><button data-new="${h}" data-d="${d}" aria-label="Add note at ${label(h)}">${label(h)}</button><div>${list.map(e=>card(e)).join('')||`<button class="add" data-new="${h}" data-d="${d}">Add note</button>`}</div></div>`}).join('')}
 if(tab==='Stats')v.innerHTML=stats(all);
 if(tab==='Search'){v.innerHTML=`<h1>Search. <span>Find any hour.</span></h1><input id="q" style="width:100%" placeholder="Words, #tag, 2026-12, is:pinned, is:archived" value="${esc(q)}"><p></p><div id="res"></div>`;results()}
 if(tab==='Settings')v.innerHTML=settings();
 $('#quick').hidden=tab==='Settings';animate(v)}
let shown='';
let seen=new Set;
const io=new IntersectionObserver(list=>list.filter(x=>x.isIntersecting).forEach(({target:el},i)=>{io.unobserve(el);seen.add(el.dataset.i);el.style.transitionDelay=i*70+'ms';el.classList.add('seen');
 setTimeout(()=>{el.classList.remove('reveal','seen');el.style.transitionDelay=''},1000+i*70)}),{rootMargin:'0px 0px -6% 0px'});
// Each block fades in the first time it scrolls into view. Refreshes leave seen blocks alone.
function animate(v){const k=tab+day;if(k!==shown){const t=shown.slice(0,-10),d=shown.slice(-10);v.className=t===tab&&d!==day?(day>d?'next':'prev'):'';seen=new Set;shown=k}
 io.disconnect();if(cfg.motion==='off'||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
 [...v.children].forEach((c,i)=>{if(seen.has(String(i)))return;c.dataset.i=i;c.classList.add('reveal');io.observe(c)})}
const dark=matchMedia('(prefers-color-scheme:dark)');
// The phone's status bar takes its colour from this tag, so it has to follow the chosen theme.
function paintBar(){$('meta[name=theme-color]').content=cfg.theme==='dark'||(cfg.theme==='auto'&&dark.matches)?'#000000':'#f5f5f7'}
dark.addEventListener('change',paintBar);
function apply(){const r=document.documentElement,c=cfg,set=(k,v)=>r.style.setProperty(k,v);
 r.style.colorScheme=c.theme==='auto'?'light dark':c.theme;
 set('--font',{system:'-apple-system,system-ui,sans-serif',serif:'ui-serif,Georgia,serif',rounded:'ui-rounded,"SF Pro Rounded",Nunito,system-ui',mono:'ui-monospace,Menlo,monospace'}[c.font]);
 set('--size',c.size+'px');set('--r',c.radius+'px');set('--pad',c.density+'px');set('--align',c.align);set('--maxw',c.width);
 if(c.accent){const n=parseInt(c.accent.slice(1),16),lum=.299*(n>>16)+.587*(n>>8&255)+.114*(n&255);set('--green',c.accent);set('--on',lum>140?'#000':'#fff')}else{r.style.removeProperty('--green');r.style.removeProperty('--on')}
 paintBar();
 Object.assign(r.dataset,{motion:c.motion,contrast:c.contrast,side:c.side})}
function stats(all){const days={},hr=Array(24).fill(0),wk=Array(7).fill(0),tags={},now=logical();
 for(const e of all){const d=dayOf(e);(days[d]??=new Set).add(e.hour);hr[e.hour]++;wk[new Date(d+'T12:00').getDay()]++;for(const t of e.tags)tags[t]=(tags[t]||0)+1}
 const n=x=>days[x]?.size||0,shade=x=>`background:color-mix(in srgb,var(--green) ${n(x)?Math.min(100,20+n(x)*8):0}%,var(--line))`;
 let streak=0,best=0,run=0,prev='',d=now;if(!days[d])d=shift(d,-1);while(days[d]){streak++;d=shift(d,-1)}
 for(const x of Object.keys(days).sort()){run=prev&&shift(prev,1)===x?run+1:1;best=Math.max(best,run);prev=x}
 const bars=(vals,names)=>{const m=Math.max(1,...vals);return `<div class="bars" role="img" aria-label="${vals.map((v,i)=>names[i]+': '+v).join(', ')}">${vals.map((v,i)=>`<i title="${names[i]}: ${v}" style="height:${v/m*100}%;animation-delay:${i*20}ms"></i>`).join('')}</div><div class="axis"><small>${names[0]}</small><small>${names[names.length-1]}</small></div>`};
 const last14=[...Array(14)].map((_,i)=>shift(now,i-13)),top=Object.entries(tags).sort((a,b)=>b[1]-a[1]).slice(0,5);
 const end=shift(now,6-new Date(now+'T12:00').getDay()),m=day.slice(0,7),len=new Date(+m.slice(0,4),+m.slice(5),0).getDate();
 const tile=(v,l)=>`<div class="tile"><b>${v}</b><small>${l}</small></div>`;
 return `<h1>Stats. <span>Your rhythm.</span></h1><div class="panel"><svg class="ring" viewBox="0 0 100 100" role="img" aria-label="${n(now)} of 24 hours today"><circle cx="50" cy="50" r="42"/><circle class="v" cx="50" cy="50" r="42" pathLength="100" stroke-dasharray="${n(now)/.24} 100" transform="rotate(-90 50 50)"/></svg><br><small>${n(now)} of 24 hours today</small></div>
 <div class="tiles">${tile(streak,'day streak')}${tile(best,'best streak')}${tile(Object.values(days).reduce((a,s)=>a+s.size,0),'hours logged')}${tile(Math.round([...Array(30)].filter((_,i)=>n(shift(now,-i))).length/.3)+'%','30-day consistency')}</div>
 <div class="panel"><b>Hours per day, last 14 days</b>${bars(last14.map(n),last14.map(x=>x.slice(5)))}</div>
 <div class="panel"><b>Notes by time of day</b>${bars(hr,hr.map((_,i)=>label(i)))}</div>
 <div class="panel"><b>Notes by weekday</b>${bars(wk,['Sun','Mon','Tue','Wed','Thu','Fri','Sat'])}</div>
 <div class="panel"><b>Past year</b><div class="heat">${[...Array(371)].map((_,i)=>{const x=shift(end,i-370);return `<i title="${x}: ${n(x)} hours" style="${x>now?'visibility:hidden':shade(x)}"></i>`}).join('')}</div></div>
 ${top.length?`<div class="panel"><b>Top tags</b>${top.map(([t,c])=>`<p><small>#${esc(t)}, ${c}</small><span class="meter" style="display:block;width:${c/top[0][1]*100}%"></span></p>`).join('')}</div>`:''}
 <div class="row"><button data-month="-1" aria-label="Previous month">‹</button><b>${m}</b><button data-month="1" aria-label="Next month">›</button></div><div class="grid">${'<i></i>'.repeat((new Date(m+'-01T12:00').getDay()+6)%7)}${[...Array(len)].map((_,i)=>{const x=m+'-'+String(i+1).padStart(2,'0');return `<button data-day="${x}" aria-label="${x}, ${n(x)} hours" style="${shade(x)}">${i+1}</button>`}).join('')}</div>`}
const keys=[['N','New note'],['/','Search'],['T','Today'],['← →','Change day'],['1 to 4','Switch tabs'],['?','Show shortcuts'],['Enter','Save and close note'],['Shift + Enter','New line'],['Esc','Close']].map(([k,t])=>`<p><kbd>${k}</kbd> ${t}</p>`).join('');
function settings(){const sel=(k,t,o)=>`<p><label>${t}<select data-cfg="${k}">${o.map(([v,l])=>`<option value="${v}" ${v==cfg[k]?'selected':''}>${l}</option>`).join('')}</select></label></p>`,
 same=a=>a.map(x=>[x,x[0].toUpperCase()+x.slice(1)]),range=(k,t,a,b)=>`<p><label>${t}<input type="range" data-cfg="${k}" min="${a}" max="${b}" value="${cfg[k]}"></label></p>`,
 box=(k,t)=>`<p><label><input type="checkbox" data-cfg="${k}" ${cfg[k]?'checked':''}>${t}</label></p>`;
 return `<h1>Settings. <span>Synced to you.</span></h1><div class="panel"><b>Appearance</b>${sel('theme','Theme',same(['auto','light','dark']))}<p><label>Accent<input type="color" data-cfg="accent" value="${cfg.accent||'#0071e3'}"></label> <button data-x="accent">Reset</button></p>${sel('font','Font',same(['system','serif','rounded','mono']))}${range('radius','Corner roundness',0,24)}</div>
 <div class="panel"><b>Layout and alignment</b>${sel('align','Text alignment',same(['left','center','right']))}${sel('side','Time column',same(['left','right']))}${sel('width','Page width',[['520px','Narrow'],['680px','Normal'],['960px','Wide']])}${range('density','Row spacing',2,20)}</div>
 <div class="panel"><b>Accessibility and motion</b>${range('size','Text size',14,24)}${box('contrast','High contrast')}${sel('motion','Animations',same(['full','subtle','off']))}${box('enter','Enter saves the note')}</div>
 <div class="panel"><b>Time</b>${sel('start','Day starts at',[...Array(24)].map((_,i)=>[i,label(i)]))}${box('h12','12-hour time')}${box('remind','Remind me about empty hours while the app is open')}</div>
 <div class="panel"><b>Shortcuts</b>${keys}</div>
 <div class="row"><button data-x="json">Export JSON</button><button data-x="csv">Export CSV</button><button data-x="md">Export Markdown</button></div><p><label>Import JSON<input type="file" id="imp" accept=".json"></label></p><button data-x="out">Sign out</button>`}
addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(!b||cfg.motion!=='full'||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
 const r=b.getBoundingClientRect(),s=document.createElement('span');s.className='ripple';s.style.left=e.clientX-r.left+'px';s.style.top=e.clientY-r.top+'px';b.append(s);
 s.animate([{opacity:.35},{opacity:0,transform:'scale(8)'}],450).onfinish=()=>s.remove()});
function open(e,h=new Date().getHours(),d=iso(new Date())){
 cur=e||{id:crypto.randomUUID(),day:d,hour:h,body:'',tags:[],pinned:false,archived:false,deleted:false,created_at:new Date().toISOString()};
 $('#ehour').innerHTML=[...Array(24)].map((_,i)=>`<option value="${i}">${label(i)}</option>`).join('');
 $('#eday').value=cur.day;$('#ehour').value=cur.hour;$('#body').value=cur.body;$('#tags').value=cur.tags.join(', ');
 $('#saved').textContent=e?'Created '+new Date(e.created_at).toLocaleString():'';$('#ed').showModal();$('#body').focus()}
function save(){clearTimeout(timer);if(!cur||!$('#body').value.trim())return;
 Object.assign(cur,{body:$('#body').value,day:$('#eday').value||cur.day,hour:+$('#ehour').value,tags:$('#tags').value.split(',').map(t=>t.trim().replace(/^#/,'')).filter(Boolean)});put(cur);$('#saved').textContent='Saved'}
$('#ed').oninput=()=>{$('#saved').textContent='Saving';clearTimeout(timer);timer=setTimeout(save,400)};
$('#ed').onclose=()=>{save();cur=null;render()};
$('#done').onclick=()=>$('#ed').close();
$('#ed').onkeydown=e=>{if(e.key!=='Enter'||e.isComposing||!['body','tags'].includes(e.target.id))return;if(e.ctrlKey||e.metaKey||(cfg.enter&&!e.shiftKey)){e.preventDefault();$('#ed').close()}};
let gone;
document.addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.tab){tab=d.tab;render()}
 if(d.go){day=+d.go?shift(day,+d.go):logical();render()}
 if(d.month){const x=new Date(day.slice(0,7)+'-01T12:00');x.setMonth(x.getMonth()+ +d.month);day=iso(x);render()}
 if(d.day){day=d.day;tab='Day';render()}
 if(d.new)open(null,+d.new,d.d);
 if(d.id)open({...db[d.id]});
 if(d.a){save();if(!db[cur.id])return;
  if(d.a==='dup')put({...cur,id:crypto.randomUUID(),created_at:new Date().toISOString()});
  else{cur[d.a]=!cur[d.a];put(cur)}
  if(d.a==='deleted'){gone=cur.id;$('#toast').hidden=false;setTimeout(()=>$('#toast').hidden=true,6000)}
  cur=null;$('#ed').close()}
 if(d.x==='accent'){cfg.accent='';saveCfg();render()}else if(d.x==='out')signOut();else if(d.x)exportAs(d.x)});
$('#toast').onclick=()=>{put({...db[gone],deleted:false});$('#toast').hidden=true;render()};
$('#quick').onclick=()=>open();
document.addEventListener('input',e=>{if(e.target.id==='q'){q=e.target.value;results()}});
document.addEventListener('change',async e=>{const t=e.target;
 if(t.id==='pick'&&t.value){day=t.value;render()}
 const k=t.dataset.cfg;if(k){cfg[k]=t.type==='checkbox'?t.checked:['start','size','radius','density'].includes(k)?+t.value:t.value;if(k==='remind'&&t.checked)await window.Notification?.requestPermission();saveCfg();render();$(`[data-cfg="${k}"]`)?.focus()}
 if(t.id==='imp'&&t.files[0])try{const rows=JSON.parse(await t.files[0].text());let n=0;
  for(const r of rows){if(typeof r.body!=='string'||!/^\d{4}-\d\d-\d\d$/.test(r.day)||!(r.hour>=0&&r.hour<24))continue;
   put({id:db[r.id]?r.id:crypto.randomUUID(),day:r.day,hour:Math.floor(r.hour),body:r.body,tags:Array.isArray(r.tags)?r.tags.map(String):[],pinned:!!r.pinned,archived:!!r.archived,deleted:false,created_at:new Date(r.created_at||Date.now()).toISOString()});n++}
  alert(n+' notes imported')}catch{alert('That file is not a TimeB JSON export.')}});
function exportAs(type){const r=live().map(({dirty,user_id,...e})=>e);
 const cell=v=>{let s=String(v);if(/^[=+\-@]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
 const text=type==='json'?JSON.stringify(r,null,2):type==='csv'?['day,hour,body,tags,pinned,archived',...r.map(e=>[e.day,e.hour,e.body,e.tags.join(';'),e.pinned,e.archived].map(cell).join(','))].join('\n'):r.sort((a,b)=>a.day.localeCompare(b.day)||a.hour-b.hour).map(e=>`## ${e.day} ${label(e.hour)}\n\n${e.body}\n`).join('\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text]));a.download='timeb.'+type;a.click()}
document.addEventListener('keydown',e=>{if(!uid||$('#ed').open||e.metaKey||e.ctrlKey||e.altKey||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
 if('1234'.includes(e.key)){tab=['Day','Stats','Search','Settings'][e.key-1];render()}
 if(e.key==='?'){tab='Settings';render();$('kbd').scrollIntoView()}
 if(e.key==='n'){e.preventDefault();open()}
 if(e.key==='/'){e.preventDefault();tab='Search';render();$('#q').focus()}
 if(e.key==='t'){day=logical();tab='Day';render()}
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){day=shift(day,e.key==='ArrowLeft'?-1:1);render()}});
function show(){$('#auth').hidden=!!uid;$('#app').hidden=$('#quick').hidden=!uid;if(uid){render();sync();quickLink()}}
// Home screen shortcuts open ?note=now, ?note=last or ?note=0..23
function quickLink(){const p=new URLSearchParams(location.search).get('note');if(p===null||$('#ed').open)return;history.replaceState(null,'',location.pathname);
 const d=new Date();if(p==='last')d.setHours(d.getHours()-1);const h=p==='now'||p==='last'?d.getHours():+p;if(Number.isInteger(h)&&h>=0&&h<24)open(null,h,iso(d))}
async function signIn(create){const c={email:$('#email').value,password:$('#pw').value},{data,error}=await sb.auth[create?'signUp':'signInWithPassword'](c);
 $('#msg').textContent=error?error.message:data.session?'':'Check your email to confirm your account, then sign in.'}
$('#auth').onsubmit=e=>{e.preventDefault();signIn()};$('#up').onclick=()=>{if($('#auth').reportValidity())signIn(true)};
async function signOut(){await sync();if(Object.values(db).some(e=>e.dirty)&&!confirm('Some notes are not synced and will be lost. Sign out?'))return;
 localStorage.removeItem('db:'+uid);localStorage.removeItem('uid');localStorage.removeItem('cfg');cfg={...DEF};apply();await sb.auth.signOut({scope:'local'});uid=null;db={};show()}
sb.auth.onAuthStateChange((_,s)=>{if(s&&s.user.id!==uid){uid=s.user.id;store('uid',uid);db=load('db:'+uid,{});setTimeout(show)}});
addEventListener('online',sync);addEventListener('offline',sync);
document.addEventListener('visibilitychange',()=>{save();if(!document.hidden)sync()});
setInterval(()=>{const n=new Date(),k=iso(n)+n.getHours();
 if(cfg.remind&&uid&&window.Notification?.permission==='granted'&&n.getMinutes()>=50&&load('rem')!==k&&!active().some(e=>e.day===iso(n)&&e.hour===n.getHours())){store('rem',k);navigator.serviceWorker?.ready.then(r=>r.showNotification('What happened this hour?'))}},6e4);
apply();show();navigator.serviceWorker?.register('sw.js');
