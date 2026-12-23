const SUPABASE_URL='https://bqvenelgsarvzgloyyxp.supabase.co',SUPABASE_KEY='sb_publishable_yr0bc8Rb4_0f4EgOC6BcOw_3NOdb1Ie';
const $=s=>document.querySelector(s),sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY);
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const store=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{$('#status').textContent='Device storage is full'}};
const iso=d=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
const shift=(s,n)=>{const d=new Date(s+'T12:00');d.setDate(d.getDate()+n);return iso(d)};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let uid=load('uid'),db=load('db:'+uid,{}),cfg=load('cfg',{start:6,h12:true,remind:false});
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
 if(!uid||busy)return;const s=$('#status');
 if(!navigator.onLine){s.textContent='Offline. Saved on this device';return}
 busy=true;const me=uid;s.textContent='Syncing';
 try{
  const {data:{session}}=await sb.auth.getSession();if(session?.user.id!==me)throw Error('sign in again to sync');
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
  v.innerHTML=`<h1>${new Date(day+'T12:00').toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long'})}</h1><p><small>${new Set(es.map(e=>e.hour)).size} of 24 hours logged${all.length?'':'. Tap any hour to write your first note.'}</small></p>
  <div class="row"><button data-go="-1" aria-label="Previous day">‹</button><button data-go="0">Today</button><button data-go="1" aria-label="Next day">›</button><input type="date" id="pick" value="${day}"></div>`+
  hours().map(h=>{const list=es.filter(e=>e.hour===h),d=h<cfg.start?shift(day,1):day;return `<div class="hour ${d===iso(n)&&h===n.getHours()?'now':''}"><button data-new="${h}" data-d="${d}" aria-label="Add note at ${label(h)}">${label(h)}</button><div>${list.map(e=>card(e)).join('')||`<button class="add" data-new="${h}" data-d="${d}">Add note</button>`}</div></div>`}).join('')}
 if(tab==='Stats'){const days={},hr={};for(const e of all){(days[dayOf(e)]??=new Set).add(e.hour);hr[e.hour]=(hr[e.hour]||0)+1}
  let streak=0,d=logical();if(!days[d])d=shift(d,-1);while(days[d]){streak++;d=shift(d,-1)}
  const count=x=>days[x]?.size||0,sum=k=>[...Array(k)].reduce((a,_,i)=>a+count(shift(logical(),-i)),0),top=Object.entries(hr).sort((a,b)=>b[1]-a[1])[0],m=day.slice(0,7),len=new Date(+m.slice(0,4),+m.slice(5),0).getDate();
  v.innerHTML=`<h1>${streak}-day streak</h1><p>Today: ${count(logical())} hours<br>Last 7 days: ${sum(7)} hours<br>Last 30 days: ${sum(30)} hours<br>All time: ${Object.values(days).reduce((a,s)=>a+s.size,0)} hours<br>Most active: ${top?label(+top[0]):'no notes yet'}<br>Consistency: ${Math.round([...Array(30)].filter((_,i)=>count(shift(logical(),-i))).length/.3)}% of the last 30 days</p>
  <div class="row"><button data-month="-1">‹</button><b>${m}</b><button data-month="1">›</button></div><div class="grid">${'<i></i>'.repeat((new Date(m+'-01T12:00').getDay()+6)%7)}${[...Array(len)].map((_,i)=>{const x=m+'-'+String(i+1).padStart(2,'0');return `<button data-day="${x}" aria-label="${x}, ${count(x)} hours" style="background:color-mix(in srgb,var(--green) ${count(x)?15+count(x)*2:0}%,var(--card))">${i+1}</button>`}).join('')}</div>`}
 if(tab==='Search'){v.innerHTML=`<h1>Search</h1><input id="q" style="width:100%" placeholder="Words, #tag, 2026-12, is:pinned, is:archived" value="${esc(q)}"><p></p><div id="res"></div>`;results()}
 if(tab==='Settings')v.innerHTML=`<h1>Settings</h1><p><label>Day starts at <select id="start">${[...Array(24)].map((_,h)=>`<option value="${h}" ${h==cfg.start?'selected':''}>${label(h)}</option>`).join('')}</select></label></p><p><label><input type="checkbox" id="h12" ${cfg.h12?'checked':''}> 12-hour time</label></p><p><label><input type="checkbox" id="remind" ${cfg.remind?'checked':''}> Remind me about empty hours while the app is open</label></p>
 <div class="row"><button data-x="json">Export JSON</button><button data-x="csv">Export CSV</button><button data-x="md">Export Markdown</button></div><p><label>Import JSON <input type="file" id="imp" accept=".json"></label></p><button data-x="out">Sign out</button><p><small>Shortcuts: N new note, / search, T today, arrow keys change day, Ctrl or ⌘ + Enter closes the editor.</small></p>`}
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
$('#ed').onkeydown=e=>{if(e.key==='Enter'&&(e.metaKey||e.ctrlKey))$('#ed').close()};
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
 if(d.x==='out')signOut();else if(d.x)exportAs(d.x)});
$('#toast').onclick=()=>{put({...db[gone],deleted:false});$('#toast').hidden=true;render()};
$('#quick').onclick=()=>open();
document.addEventListener('input',e=>{if(e.target.id==='q'){q=e.target.value;results()}});
document.addEventListener('change',async e=>{const t=e.target;
 if(t.id==='pick'&&t.value){day=t.value;render()}
 if(['start','h12','remind'].includes(t.id)){cfg[t.id]=t.type==='checkbox'?t.checked:+t.value;if(t.id==='remind'&&t.checked)await window.Notification?.requestPermission();store('cfg',cfg);render()}
 if(t.id==='imp'&&t.files[0])try{const rows=JSON.parse(await t.files[0].text());let n=0;
  for(const r of rows){if(typeof r.body!=='string'||!/^\d{4}-\d\d-\d\d$/.test(r.day)||!(r.hour>=0&&r.hour<24))continue;
   put({id:db[r.id]?r.id:crypto.randomUUID(),day:r.day,hour:Math.floor(r.hour),body:r.body,tags:Array.isArray(r.tags)?r.tags.map(String):[],pinned:!!r.pinned,archived:!!r.archived,deleted:false,created_at:new Date(r.created_at||Date.now()).toISOString()});n++}
  alert(n+' notes imported')}catch{alert('That file is not a TimeB JSON export.')}});
function exportAs(type){const r=live().map(({dirty,user_id,...e})=>e);
 const cell=v=>{let s=String(v);if(/^[=+\-@]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
 const text=type==='json'?JSON.stringify(r,null,2):type==='csv'?['day,hour,body,tags,pinned,archived',...r.map(e=>[e.day,e.hour,e.body,e.tags.join(';'),e.pinned,e.archived].map(cell).join(','))].join('\n'):r.sort((a,b)=>a.day.localeCompare(b.day)||a.hour-b.hour).map(e=>`## ${e.day} ${label(e.hour)}\n\n${e.body}\n`).join('\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text]));a.download='timeb.'+type;a.click()}
document.addEventListener('keydown',e=>{if(!uid||$('#ed').open||e.metaKey||e.ctrlKey||e.altKey||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
 if(e.key==='n'){e.preventDefault();open()}
 if(e.key==='/'){e.preventDefault();tab='Search';render();$('#q').focus()}
 if(e.key==='t'){day=logical();tab='Day';render()}
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){day=shift(day,e.key==='ArrowLeft'?-1:1);render()}});
function show(){$('#auth').hidden=!!uid;$('#app').hidden=$('#quick').hidden=!uid;if(uid){render();sync()}}
async function signIn(create){const c={email:$('#email').value,password:$('#pw').value},{data,error}=await sb.auth[create?'signUp':'signInWithPassword'](c);
 $('#msg').textContent=error?error.message:data.session?'':'Check your email to confirm your account, then sign in.'}
$('#auth').onsubmit=e=>{e.preventDefault();signIn()};$('#up').onclick=()=>{if($('#auth').reportValidity())signIn(true)};
async function signOut(){await sync();if(Object.values(db).some(e=>e.dirty)&&!confirm('Some notes are not synced and will be lost. Sign out?'))return;
 localStorage.removeItem('db:'+uid);localStorage.removeItem('uid');await sb.auth.signOut({scope:'local'});uid=null;db={};show()}
sb.auth.onAuthStateChange((_,s)=>{if(s&&s.user.id!==uid){uid=s.user.id;store('uid',uid);db=load('db:'+uid,{});setTimeout(show)}});
addEventListener('online',sync);addEventListener('offline',sync);
document.addEventListener('visibilitychange',()=>{save();if(!document.hidden)sync()});
setInterval(()=>{const n=new Date(),k=iso(n)+n.getHours();
 if(cfg.remind&&uid&&window.Notification?.permission==='granted'&&n.getMinutes()>=50&&load('rem')!==k&&!active().some(e=>e.day===iso(n)&&e.hour===n.getHours())){store('rem',k);navigator.serviceWorker?.ready.then(r=>r.showNotification('What happened this hour?'))}},6e4);
show();navigator.serviceWorker?.register('sw.js');
