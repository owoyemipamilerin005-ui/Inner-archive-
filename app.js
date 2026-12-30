'use strict';
const AREAS=[
['academic','Academic Excellence','Study session',[['minutes','Minutes','number'],['topic','What I covered','textarea']]],
['finance','Financial Independence','Money entry',[['flow','Direction','select',['Money in','Money out','Saved']],['amount','Amount','number'],['category','Category','text']]],
['spiritual','Spiritual Growth','Practice',[['practice','Practice (prayer, reading, reflection)','text'],['notes','Insight','textarea']]],
['discipline','Discipline and Consistency','Commitment check',[['kept','Did I keep it?','select',['Kept','Partly','Missed']],['notes','What helped or got in the way','textarea']]],
['intellect','Intellectual Development','Learning note',[['source','Source','text'],['notes','Idea I took from it','textarea']]],
['creative','Creativity and Writing (Creative Studio)','Creative piece',[['stage','Stage','select',['Idea','Drafting','Editing','Finished']],['words','Word count','number'],['notes','Draft or notes','textarea']]],
['career','Career and Skills','Skill',[['level','Level','select',['Beginner','Developing','Capable','Advanced']],['notes','Next step','textarea']]],
['organise','Personal Organisation (Life Admin)','Admin item',[['status','Status','select',['To do','Waiting','Done']],['notes','Details (no passwords or ID numbers)','textarea']]],
['emotional','Emotional Wellbeing','Mood check-in',[['mood','Mood','select',['Calm','Good','Flat','Anxious','Low','Overwhelmed']],['notes','What is going on','textarea']]],
['business','Business and Entrepreneurship','Venture idea',[['stage','Stage','select',['Idea','Testing','Running','Paused']],['notes','Customer, problem, next test','textarea']]],
['health','Health and Wellness','Health log',[['activity','Activity (sleep, movement, care)','text'],['minutes','Minutes','number'],['notes','Notes','textarea']]],
['social','Relationships and Social Life','Connection',[['person','Person','text'],['next','Reach out again on','date'],['notes','What to remember','textarea']]]];
const AREA=Object.fromEntries(AREAS.map(a=>[a[0],{id:a[0],name:a[1],log:a[2],fields:a[3]}]));
const PRIVATE_AREAS=['emotional','finance','health','social'];
const $=s=>document.querySelector(s);
function h(tag,props,...kids){const e=document.createElement(tag);for(const k in props||{}){const v=props[k];if(v==null||v===false)continue;if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else if(k==='class')e.className=v;else if(k in e&&k!=='list')e[k]=v;else e.setAttribute(k,v)}
 for(const c of kids.flat(9))if(c!=null&&c!==false)e.append(c);return e}
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>iso(new Date());
const addDays=(s,n)=>{const d=new Date(s+'T12:00');d.setDate(d.getDate()+n);return iso(d)};
const nice=s=>s?new Date(s+'T12:00').toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',year:'numeric'}):'';
const weekStart=()=>{const d=new Date();return addDays(today(),-((d.getDay()+6)%7))};

let sb=null,col=null,uid=null,recovering=false,DB={},ready=false,saveError='',entered=false,query='';
const all=t=>Object.values(DB).filter(r=>r.type===t).sort((a,b)=>(a.date||a.due||'9999').localeCompare(b.date||b.due||'9999')||(a.created||0)-(b.created||0));
const settings=()=>DB.settings||{id:'settings',type:'settings'};
const chains={};
function write(id,fn){chains[id]=(chains[id]||Promise.resolve()).then(fn).then(()=>{if(saveError){saveError='';render()}}).catch(e=>{saveError='Not saved: '+(e.code==='quota_exceeded'?'storage is full. Delete some old records.':(e.message||e.code||'connection problem')+'. Try again.');render()});return chains[id]}
function put(r){if(!r.id)r.id=col.doc().id;if(!r.created)r.created=Date.now();DB[r.id]=r;const {id,...data}=r;render();return write(r.id,()=>col.doc(id).set(data))}
function drop(id){delete DB[id];render();return write(id,()=>col.doc(id).delete())}

/* ---------- record forms ---------- */
const opt=(t,label)=>[['',label],...all(t).map(r=>[r.id,r.title])];
const areaOpts=()=>[['','No area'],...AREAS.map(a=>[a[0],a[1]])];
const SCHEMA={
 goal:['Goal',()=>[['title','Goal','text'],['area','Area','select',areaOpts()],['horizon','Horizon','select',['Short term','Long term']],['due','Deadline','date'],['milestones','Milestones, one per line. Start a line with x to mark it done, add a date after | ','textarea'],['notes','Why it matters','textarea']]],
 project:['Project',()=>[['title','Project','text'],['goal','Goal','select',opt('goal','No goal')],['due','Deadline','date'],['notes','Notes','textarea']]],
 task:['Task',()=>[['title','Task','text'],['due','Due date','date'],['priority','A priority for today','check'],['goal','Goal','select',opt('goal','No goal')],['project','Project','select',opt('project','No project')],['area','Area','select',areaOpts()]]],
 habit:['Habit',()=>[['title','Habit','text'],['goal','Supports goal','select',opt('goal','No goal')],['area','Area','select',areaOpts()]]],
 event:['Reminder',()=>[['title','What','text'],['date','Date','date'],['time','Time','time'],['area','Area','select',areaOpts()]]],
 journal:['Journal entry',()=>[['title','Title','text'],['date','Date','date'],['body','Write','textarea']]],
 note:['Note',()=>[['title','Title','text'],['area','Area','select',areaOpts()],['goal','Goal','select',opt('goal','No goal')],['body','Note','textarea']]],
 book:['Library item',()=>[['title','Title','text'],['author','Author','text'],['status','Status','select',['Want to read','Reading','Finished']],['area','Area','select',areaOpts()],['body','Notes and quotes','textarea']]],
 reflection:['Daily reflection',()=>[['body','What went well, what did not, what matters tomorrow?','textarea']]],
 review:['Review',()=>[['title','Period','text'],['body','Wins, lessons, and the next focus','textarea']]],
 log:['Record',(r)=>[['title',AREA[r.area].log+' title','text'],['date','Date','date'],['goal','Counts toward goal','select',opt('goal','No goal')],...AREA[r.area].fields]],
};
function edit(type,init={}){
 if(!col)return;
 const r={type,...init},[label,fields]=SCHEMA[type],dlg=$('#dlg'),inputs={};
 const els=fields(r).map(([k,l,kind,options])=>{let i;
  if(kind==='select'){i=h('select',{id:'f_'+k},options.map(o=>{const[v,t]=Array.isArray(o)?o:[o,o];return h('option',{value:v},t)}));i.value=r[k]??i.options[0].value}
  else if(kind==='textarea')i=h('textarea',{id:'f_'+k,value:k==='milestones'?(r.milestones||[]).map(m=>(m.done?'x ':'')+m.t+(m.due?' | '+m.due:'')).join('\n'):r[k]||'',maxLength:20000});
  else if(kind==='check')i=h('input',{id:'f_'+k,type:'checkbox',checked:!!r[k]});
  else i=h('input',{id:'f_'+k,type:kind,value:r[k]??(k==='date'?today():''),step:'any',required:k==='title'||(k==='date'&&type==='event'),maxLength:200});
  inputs[k]=[i,kind];return kind==='check'?h('label',{class:'check'},i,l):h('label',null,type==='log'&&k==='title'?'Title':l,i)});
 let armed=false;
 const del=r.id&&h('button',{type:'button',class:'ghost',onclick:e=>{if(!armed){armed=true;e.target.textContent='Tap again to delete';return}dlg.close();drop(r.id)}},'Delete');
 dlg.replaceChildren(h('form',{onsubmit:e=>{e.preventDefault();const out={...(DB[r.id]||r)};
   for(const k in inputs){const[i,kind]=inputs[k];out[k]=kind==='check'?i.checked:i.value.trim()}
   if('milestones'in inputs)out.milestones=out.milestones.split('\n').filter(s=>s.trim()).map(s=>{const done=/^x /i.test(s),[t,due]=s.replace(/^x /i,'').split('|');return{t:t.trim(),due:(due||'').trim(),done}});
   if(type==='reflection'){out.date=out.date||today();out.title='Reflection, '+nice(out.date)}
   if(type==='task'&&out.done===undefined)out.done=false;
   dlg.close();put(out)}},
  h('h2',null,(r.id?'Edit ':'New ')+(type==='log'?AREA[r.area].log.toLowerCase():label.toLowerCase())),els,
  h('div',{class:'actions'},h('button',{class:'primary'},'Save'),h('button',{type:'button',class:'ghost',onclick:()=>dlg.close()},'Cancel'),del)));
 dlg.showModal();
}

/* ---------- derived ---------- */
const goalOf=r=>r.goal||DB[r.project]?.goal||'';
function progress(g){const t=all('task').filter(x=>goalOf(x)===g.id),m=g.milestones||[],total=t.length+m.length,done=t.filter(x=>x.done).length+m.filter(x=>x.done).length;return{done,total,pct:total?Math.round(done/total*100):0}}
function streak(hb){let d=today(),n=0;const log=hb.log||{};if(!log[d])d=addDays(d,-1);while(log[d]){n++;d=addDays(d,-1)}return n}
function toggleTask(t){put({...t,done:!t.done,doneAt:t.done?'':today()})}
function toggleHabit(hb,day=today()){const log={...hb.log};if(log[day])delete log[day];else log[day]=1;put({...hb,log})}

/* ---------- rows ---------- */
const empty=t=>h('p',{class:'mute'},t);
const panel=(title,btn,...body)=>h('section',{class:'panel'},h('header',null,h('h2',null,title),btn),body);
const add=(type,init,label='Add')=>h('button',{class:'small',onclick:()=>edit(type,init)},label);
const open=(r,main,sub)=>h('button',{class:'grow',onclick:()=>edit(r.type,r)},h('span',{class:'t'},main),sub&&h('small',null,sub));
function taskRow(t){return h('div',{class:'row'+(t.done?' done':'')},h('input',{type:'checkbox',checked:!!t.done,'aria-label':'Complete '+t.title,onchange:()=>toggleTask(t)}),
 open(t,t.title,[t.done?'Done '+nice(t.doneAt):t.due&&(t.due<today()?'Overdue, ':'Due ')+nice(t.due),DB[goalOf(t)]?.title,t.priority&&!t.done&&'Priority'].filter(Boolean).join(' · ')))}
function habitRow(hb){const log=hb.log||{};return h('div',{class:'row'},h('input',{type:'checkbox',checked:!!log[today()],'aria-label':'Check in '+hb.title,onchange:()=>toggleHabit(hb)}),
 h('div',{class:'grow'},open(hb,hb.title,streak(hb)+' day streak · '+Object.keys(log).length+(Object.keys(log).length===1?' check-in':' check-ins')),
  h('div',{class:'week','aria-label':'Last seven days'},[6,5,4,3,2,1,0].map(n=>{const d=addDays(today(),-n);return h('i',{class:log[d]?'y':'',title:nice(d)})}))))}
function goalRow(g){const p=progress(g),acts=all('log').filter(x=>x.goal===g.id).length+all('habit').filter(x=>x.goal===g.id).reduce((n,x)=>n+Object.keys(x.log||{}).length,0);
 return h('div',{class:'row'},h('div',{class:'grow'},open(g,g.title,[g.horizon,g.due&&'by '+nice(g.due),p.total?p.done+' of '+p.total+' steps':'No steps yet',acts&&acts+' logged activities'].filter(Boolean).join(' · ')),
  h('div',{class:'bar'},h('i',{style:'width:'+p.pct+'%'}))),h('b',null,p.pct+'%'))}
function plainRow(r,sub){return h('div',{class:'row'},open(r,r.title||(r.body||'Untitled').slice(0,60),sub??[nice(r.date||r.due),AREA[r.area]?.name,(r.body||r.notes||'').slice(0,90)].filter(Boolean).join(' · ')))}
const logSub=r=>[nice(r.date),...AREA[r.area].fields.map(f=>r[f[0]]&&(f[0]==='amount'?(settings().currency||'₦')+Number(r.amount).toLocaleString():f[0]==='minutes'?r.minutes+' min':f[0]==='words'?r.words+' words':String(r[f[0]]).slice(0,70)))].filter(Boolean).join(' · ');
const list=(rows,fn,msg)=>rows.length?rows.map(r=>fn(r)):empty(msg);

/* ---------- views ---------- */
const dueTasks=()=>all('task').filter(t=>!t.done&&(t.priority||(t.due&&t.due<=today())));
function briefing(){const d=dueTasks().length,hb=all('habit'),left=hb.filter(x=>!x.log?.[today()]).length,ev=all('event').filter(e=>e.date===today()).length;
 if(!Object.keys(DB).filter(k=>k!=='settings').length)return'Your Archive is empty. Begin with one goal, then one task that moves it.';
 return `${d} task${d===1?' needs':'s need'} you today, ${left} habit${left===1?'':'s'} to check in, and ${ev} reminder${ev===1?'':'s'}.`}
function vToday(){const hid=settings().hidden||[],ref=all('reflection').find(r=>r.date===today());
 const cards={
  Priorities:()=>panel('Priorities and deadlines',add('task',{priority:true,due:today()}),list(dueTasks(),taskRow,'Nothing due. Add the one thing that matters today.'),all('task').filter(t=>t.done&&t.doneAt===today()).map(taskRow)),
  Habits:()=>panel('Habit check-ins',add('habit'),list(all('habit'),habitRow,'No habits yet. Start small: one habit you can keep daily.')),
  Goals:()=>panel('Active goals',add('goal'),list(all('goal').filter(g=>progress(g).pct<100),goalRow,'No active goals.')),
  Study:()=>panel('Study',add('log',{area:'academic'},'Log or plan'),list(all('log').filter(l=>l.area==='academic'&&l.date>=weekStart()),r=>plainRow(r,logSub(r)),'No sessions this week. Date one in the future to plan it.')),
  Reminders:()=>panel('Coming up',add('event'),list(all('event').filter(e=>e.date>=today()).slice(0,6),r=>plainRow(r,nice(r.date)+(r.time?' · '+r.time:'')),'No upcoming reminders.')),
  Reflection:()=>panel('Daily reflection',h('button',{class:'small',onclick:()=>edit('reflection',ref||{date:today()})},ref?'Edit':'Write'),ref?h('p',{class:'mute'},ref.body):empty('A few honest lines before the day closes.'))};
 const s=stats(weekStart());
 return[h('div',null,h('h1',null,greet()),h('p',{class:'lede'},briefing())),
  h('div',{class:'actions'},h('button',{class:'primary',onclick:focusMode},'Enter focus mode')),
  panel('This week',null,statsEl(s)),
  h('div',{class:'grid'},Object.entries(cards).filter(([k])=>!hid.includes(k)).map(([,f])=>f()))]}
const greet=()=>{const n=settings().name,hr=new Date().getHours();return(hr<12?'Good morning':hr<17?'Good afternoon':'Good evening')+(n?', '+n:'')};
function stats(from,to=today()){const inR=d=>d&&d>=from&&d<=to;return{
 done:all('task').filter(t=>t.done&&inR(t.doneAt)),habits:all('habit').reduce((n,x)=>n+Object.keys(x.log||{}).filter(inR).length,0),
 study:all('log').filter(l=>l.area==='academic'&&inR(l.date)).reduce((n,x)=>n+Number(x.minutes||0),0),logs:all('log').filter(l=>inR(l.date)),
 writing:[...all('journal'),...all('reflection')].filter(r=>inR(r.date)).length}}
const statsEl=s=>h('div',{class:'stats'},[[s.done.length,'tasks done'],[s.habits,'habit check-ins'],[s.study,'study minutes'],[s.logs.length,'area records'],[s.writing,'reflections']].map(([n,l])=>h('div',null,h('b',null,n),h('span',{class:'mute'},l))));
function vGoals(){return[h('h1',null,'Goals and projects'),
 panel('Goals',add('goal'),list(all('goal'),goalRow,'Name a goal. Its tasks and milestones will fill the progress bar.')),
 panel('Projects',add('project'),list(all('project'),p=>plainRow(p,[DB[p.goal]?.title,p.due&&'by '+nice(p.due),all('task').filter(t=>t.project===p.id&&t.done).length+' of '+all('task').filter(t=>t.project===p.id).length+' tasks'].filter(Boolean).join(' · ')),'No projects yet.')),
 panel('Open tasks',add('task'),list(all('task').filter(t=>!t.done),taskRow,'No open tasks.')),
 panel('Completed',null,list(all('task').filter(t=>t.done).sort((a,b)=>b.doneAt.localeCompare(a.doneAt)).slice(0,50),taskRow,'Finished tasks will be kept here.'))]}
function vHabits(){return[h('h1',null,'Habits and streaks'),panel('Habits',add('habit'),list(all('habit'),habitRow,'No habits yet.')),
 panel('Last 4 weeks',null,list(all('habit'),x=>h('div',{class:'row'},h('div',{class:'grow'},x.title,h('div',{class:'week',style:'flex-wrap:wrap'},Array.from({length:28},(_,i)=>{const d=addDays(today(),i-27);return h('i',{class:x.log?.[d]?'y':'',title:nice(d),onclick:()=>toggleHabit(x,d)})})))),'History appears once you add a habit.'),empty('Tap a square to correct a past day.'))]}
function vAreas(){return[h('h1',null,'Areas of life'),h('div',{class:'grid'},AREAS.filter(a=>!(settings().hidden||[]).includes(a[0])).map(([id,name])=>{
 const n=Object.values(DB).filter(r=>r.area===id).length,g=all('goal').filter(x=>x.area===id).length;
 return h('a',{class:'panel',href:'#area-'+id,style:'color:inherit;text-decoration:none'},h('h3',null,name),h('span',{class:'mute'},n?`${n} records, ${g} goals`:'Empty shelf'))}))]}
function vArea(id){const a=AREA[id],of=t=>all(t).filter(r=>r.area===id),logs=of('log').reverse();let extra=null;
 if(id==='finance'){const sum=f=>logs.filter(l=>l.flow===f&&l.date.slice(0,7)===today().slice(0,7)).reduce((n,l)=>n+Number(l.amount||0),0),c=settings().currency||'₦';
  extra=panel('This month',null,h('div',{class:'stats'},['Money in','Money out','Saved'].map(f=>h('div',null,h('b',null,c+sum(f).toLocaleString()),h('span',{class:'mute'},f)))))}
 if(id==='academic'){extra=panel('This week',null,h('div',{class:'stats'},h('div',null,h('b',null,stats(weekStart()).study),h('span',{class:'mute'},'study minutes'))))}
 return[h('h1',null,a.name),extra,
  panel(a.log+' records',add('log',{area:id}),list(logs,r=>plainRow(r,logSub(r)),'No records yet.')),
  h('div',{class:'grid'},panel('Goals',add('goal',{area:id}),list(of('goal'),goalRow,'No goals here.')),
  panel('Tasks',add('task',{area:id}),list(of('task').filter(t=>!t.done),taskRow,'No open tasks.')),
  panel('Habits',add('habit',{area:id}),list(of('habit'),habitRow,'No habits here.')),
  panel('Notes',add('note',{area:id}),list(of('note'),plainRow,'No notes here.')))]}
function vCalendar(){const items=[...all('event').map(r=>[r.date,r,'Reminder'+(r.time?' at '+r.time:'')]),...all('task').filter(t=>!t.done&&t.due).map(r=>[r.due,r,'Task due']),...all('goal').filter(g=>g.due).map(r=>[r.due,r,'Goal deadline']),...all('project').filter(g=>g.due).map(r=>[r.due,r,'Project deadline']),
 ...all('goal').flatMap(g=>(g.milestones||[]).filter(m=>m.due&&!m.done).map(m=>[m.due,g,'Milestone: '+m.t])),...Object.values(DB).filter(r=>r.next).map(r=>[r.next,r,'Reach out'])].filter(x=>x[0]>=addDays(today(),-7)).sort((a,b)=>a[0].localeCompare(b[0]));
 const days=[...new Set(items.map(x=>x[0]))];
 return[h('h1',null,'Calendar and reminders'),h('div',{class:'actions'},add('event',{},'New reminder')),empty('Reminders show inside the Archive. It does not send phone notifications yet.'),
  days.length?days.map(d=>panel((d===today()?'Today, ':'')+nice(d),null,items.filter(x=>x[0]===d).map(([,r,k])=>plainRow(r,k)))):empty('Nothing scheduled.')]}
const vSimple=(title,type,msg)=>()=>[h('h1',null,title),panel('Entries',add(type),list(all(type).reverse(),r=>plainRow(r,type==='book'?[r.author,r.status].filter(Boolean).join(' · '):undefined),msg))];
function vJournal(){return[h('h1',null,'Journal'),panel('Entries',add('journal'),list(all('journal').reverse(),plainRow,'The first page is blank.')),panel('Daily reflections',null,list(all('reflection').reverse(),plainRow,'Reflections from your dashboard are kept here.'))]}
function vReviews(){const ms=today().slice(0,8)+'01';
 const block=(name,from)=>{const s=stats(from);return panel(name,h('button',{class:'small',onclick:()=>edit('review',{title:name+', from '+nice(from),date:today()})},'Write review'),statsEl(s),s.done.map(t=>h('div',{class:'mute'},'✓ '+t.title)))};
 return[h('h1',null,'Weekly and monthly reviews'),block('This week',weekStart()),block('This month',ms),
  panel('Past reviews',null,list(all('review').reverse(),plainRow,'Saved reviews form your history.'))]}

function vPrivacy(){const s=settings(),upd=p=>put({...settings(),...p}),hid=s.hidden||[];
 const check=(label,on,fn)=>h('label',{class:'check'},h('input',{type:'checkbox',checked:on,onchange:e=>fn(e.target.checked)}),label);
 const toggle=k=>v=>upd({hidden:v?hid.filter(x=>x!==k):[...hid,k]});
 const nameI=h('input',{value:s.name||'',maxLength:40}),cur=h('input',{value:s.currency||'₦',maxLength:4});
 const conf=h('input',{placeholder:'Type DELETE','aria-label':'Type DELETE to confirm'});
 return[h('h1',null,'Privacy and preferences'),
  panel('You',null,h('form',{onsubmit:e=>{e.preventDefault();upd({name:nameI.value.trim(),currency:cur.value.trim()||'₦'})}},h('label',null,'Name in greetings',nameI),h('label',null,'Currency symbol',cur),h('button',{class:'primary'},'Save'))),
  panel('Dashboard cards',null,['Priorities','Habits','Goals','Study','Reminders','Reflection'].map(k=>check(k,!hid.includes(k),toggle(k)))),
  panel('Areas shown',null,AREAS.map(([id,n])=>check(n,!hid.includes(id),toggle(id)))),
  panel('Your data',null,h('p',{class:'mute'},'Records are stored in your own Supabase database and only your signed-in account can read them.'),
   h('div',{class:'actions'},h('button',{onclick:exportData},'Export everything')),h('label',null,'Import an exported file',h('input',{type:'file',accept:'.json,application/json',onchange:e=>importData(e.target.files[0])})),h('p',{id:'exportMsg',class:'mute'}),
   h('h3',null,'Delete all Archive data'),conf,h('div',{class:'actions'},h('button',{onclick:async e=>{if(conf.value!=='DELETE'){e.target.textContent='Type DELETE above first';return}e.target.disabled=true;e.target.textContent='Deleting…';const ids=Object.keys(DB);for(let i=0;i<ids.length;i+=5)await Promise.all(ids.slice(i,i+5).map(drop));if(saveError){e.target.disabled=false;e.target.textContent='Try again';return}location.hash='today'}},'Delete all data')),
   h('h3',null,'Delete account and data'),h('p',{class:'mute'},'Type DELETE in the box above. This cannot be undone.'),h('div',{class:'actions'},h('button',{onclick:async e=>{if(conf.value!=='DELETE'){e.target.textContent='Type DELETE above first';return}const{error}=await sb.rpc('delete_my_account');if(error){e.target.textContent='Failed. Try again';return}await sb.auth.signOut({scope:'local'});location.reload()}},'Delete my account'),h('button',{class:'ghost',onclick:signOut},'Sign out')))]}
function exportData(){const a=h('a',{href:URL.createObjectURL(new Blob([JSON.stringify(Object.values(DB),null,2)],{type:'application/json'})),download:'inner-archive-'+today()+'.json'});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);$('#exportMsg').textContent='Export created. Check your downloads.'}
async function importData(file){if(!file)return;const msg=t=>{const e=$('#exportMsg');if(e)e.textContent=t};
 try{const rows=JSON.parse(await file.text()).filter(r=>r&&typeof r.id==='string'&&/^[\w-]{1,80}$/.test(r.id)&&(r.type==='settings'||Object.hasOwn(SCHEMA,r.type))&&(r.type!=='log'||Object.hasOwn(AREA,r.area)));
  if(!rows.length)return msg('No records found in that file.');msg('Importing…');
  for(let i=0;i<rows.length;i+=5)await Promise.all(rows.slice(i,i+5).map(put));
  msg(saveError||rows.length+' records imported.')}catch{msg('That file is not an Inner Archive export.')}}

function vSearch(){const q=query.toLowerCase(),hits=Object.values(DB).filter(r=>r.type!=='settings'&&JSON.stringify(Object.entries(r).filter(([k])=>!['id','type','goal','project','created','log'].includes(k))).toLowerCase().includes(q));
 return[h('h1',null,'Search'),panel(hits.length+' matching records',null,list(hits,r=>r.type==='task'?taskRow(r):plainRow(r,(r.type==='log'?AREA[r.area].log:SCHEMA[r.type][0])+' · '+nice(r.date||r.due)),'Nothing matches.'))]}

/* ---------- focus ---------- */
function focusMode(){const d=$('#dlg'),t=dueTasks()[0];let left=25*60,timer=null;
 const clock=h('h1',{style:'font-size:4.5rem;text-align:center;font-variant-numeric:tabular-nums'},'25:00');
 const show=()=>clock.textContent=String(Math.floor(left/60)).padStart(2,'0')+':'+String(left%60).padStart(2,'0');
 const start=h('button',{class:'primary',onclick:()=>{if(timer){clearInterval(timer);timer=null;start.textContent='Resume';return}start.textContent='Pause';let end=Date.now()+left*1000;timer=setInterval(()=>{left=Math.max(0,Math.round((end-Date.now())/1000));show();if(!left){clearInterval(timer);start.textContent='Finished'}},500)}},'Start 25 minutes');
 d.onclose=()=>{clearInterval(timer);d.onclose=null};
 d.replaceChildren(h('p',{class:'lede',style:'text-align:center'},t?t.title:'One thing. Nothing else.'),clock,
  h('div',{class:'actions',style:'justify-content:center'},start,
   h('button',{onclick:()=>{const m=Math.round((1500-left)/60);d.close();edit('log',{area:'academic',minutes:m||'',title:t?.title||'Focus session',date:today()})}},'Log as study'),
   t&&h('button',{onclick:()=>{d.close();toggleTask(t)}},'Task done'),h('button',{class:'ghost',onclick:()=>d.close()},'Leave')));
 d.showModal()}

/* ---------- shell ---------- */
const VIEWS={today:vToday,goals:vGoals,areas:vAreas,habits:vHabits,calendar:vCalendar,journal:vJournal,knowledge:vSimple('Knowledge hub','note','Collect notes and tie them to areas and goals.'),library:vSimple('Personal library','book','Add a book, article or course.'),reviews:vReviews,privacy:vPrivacy,search:vSearch,
 more:()=>[h('h1',null,'More'),panel('Shelves',null,MORE.map(([k,l])=>h('div',{class:'row'},h('a',{href:'#'+k,class:'grow',style:'color:inherit'},l))))]};
const MORE=[['habits','Habits and streaks'],['calendar','Calendar and reminders'],['journal','Journal'],['knowledge','Knowledge hub'],['library','Personal library'],['reviews','Reviews'],['privacy','Privacy and account']];
const NAV=[['today','Command centre'],['goals','Goals and projects'],['areas','Areas of life'],...MORE];
const route=()=>{const r=location.hash.slice(1);return VIEWS[r]||(r.startsWith('area-')&&AREA[r.slice(5)])?r:'today'};
let shown='';
function render(){if(!entered)return;const r=route(),main=$('#main'),view=query?'search':r;
 for(const a of document.querySelectorAll('[data-nav]')){const k=a.dataset.nav;a.classList.toggle('on',k===r||(k==='areas'&&r.startsWith('area-'))||(k==='more'&&MORE.some(m=>m[0]===r&&r!=='habits')))}
 $('#status').textContent=saveError||(!ready?'Loading your records…':'');
 if(view==='privacy'&&shown==='privacy'&&main.contains(document.activeElement)&&/text/.test(document.activeElement.type))return;
 const y=scrollY;main.replaceChildren(...[].concat(view.startsWith('area-')?vArea(view.slice(5)):VIEWS[view]()).flat().filter(Boolean));
 if(view!==shown){main.classList.remove('fade');void main.offsetWidth;main.classList.add('fade');shown=view;scrollTo(0,0)}else scrollTo(0,y);}
function enter(){entered=true;const link=([k,l])=>h('a',{href:'#'+k,'data-nav':k},l);
 const search=h('input',{type:'search',placeholder:'Search your Archive','aria-label':'Search your Archive',oninput:e=>{query=e.target.value.trim();render()}});
 addEventListener('hashchange',()=>{query='';search.value='';$('#dlg').open&&$('#dlg').close();render()});
 $('#app').replaceChildren(h('nav',{class:'side'},h('div',{class:'brand'},'The Inner Archive'),NAV.map(link)),
  h('div',{style:'flex:1;min-width:0;display:flex;flex-direction:column;gap:14px'},search,h('div',{id:'status',role:'status',class:'mute'}),h('main',{id:'main'})),
  h('nav',{class:'tabs'},[['today','Today'],['goals','Goals'],['areas','Areas'],['habits','Habits'],['more','More']].map(link)));
 render()}
/* ---------- sign-in and storage ---------- */
function gate(msg,...body){$('#app').replaceChildren(h('div',{class:'gate'},h('div',{class:'rule'}),h('h1',null,'The Inner Archive'),h('p',{class:'lede',role:'status'},msg),body,h('div',{class:'rule'})))}
const note=()=>h('p',{id:'authMsg',class:'mute',role:'alert'});
const say=t=>{const e=$('#authMsg');if(e)e.textContent=t};
function signInScreen(){
 const email=h('input',{type:'email',autocomplete:'username',required:true}),pass=h('input',{type:'password',autocomplete:'current-password',required:true});
 gate('Your shelves are waiting.',h('form',{onsubmit:async e=>{e.preventDefault();say('Signing in…');
   const{error}=await sb.auth.signInWithPassword({email:email.value.trim(),password:pass.value});if(error)say(error.message)}},
  h('label',null,'Email',email),h('label',null,'Password',pass),h('button',{class:'primary'},'Enter the Archive'),
  h('button',{type:'button',class:'ghost',onclick:async()=>{if(!email.value.trim())return say('Type your email first.');
   const{error}=await sb.auth.resetPasswordForEmail(email.value.trim(),{redirectTo:location.origin+location.pathname});
   say(error?error.message:'If that account exists, a reset link is on its way.')}},'Forgot password'),note()))}
function newPasswordScreen(){
 const p=h('input',{type:'password',autocomplete:'new-password',required:true,minLength:10});
 gate('Choose a new password.',h('form',{onsubmit:async e=>{e.preventDefault();const{error}=await sb.auth.updateUser({password:p.value});
   if(error)return say(error.message);recovering=false;location.replace(location.pathname)}},
  h('label',null,'New password (10 characters or more)',p),h('button',{class:'primary'},'Save password'),note()))}
async function signOut(){await sb.auth.signOut();location.replace(location.pathname)}

const check=({error})=>{if(error)throw error};
function store(){const t=()=>sb.from('records');return{doc:id=>{id=id||crypto.randomUUID();return{id,
  set:async data=>check(await t().upsert({user_id:uid,id,data},{onConflict:'user_id,id'})),
  delete:async()=>check(await t().delete().eq('id',id))}}}}
let pulling=false;
async function pull(){if(!uid||pulling)return;pulling=true;
 try{await Promise.all(Object.values(chains));const rows=[];
  for(let from=0;;from+=500){const{data,error}=await sb.from('records').select('id,data').order('id').range(from,from+499);if(error)throw error;rows.push(...data);if(data.length<500)break}
  DB=Object.fromEntries(rows.map(r=>[r.id,{...r.data,id:r.id}]));ready=true;saveError='';
  if(!entered)enter();else if(!$('#dlg').open)render()}
 catch(e){if(!entered)gate('Your records could not be loaded. Check your connection.',h('button',{class:'primary',onclick:pull},'Try again'),h('button',{class:'ghost',onclick:signOut},'Sign out'));else{saveError='Could not refresh your records. Check your connection.';render()}}
 finally{pulling=false}}

(function start(){
 if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
 const cfg=window.ARCHIVE_CONFIG||{};
 if(!/^https:\/\//.test(cfg.url||'')||!cfg.key||cfg.key.startsWith('PASTE'))return gate('Almost there. Add your Supabase address and publishable key to config.js, then upload the folder again.');
 if(!window.supabase)return gate('You appear to be offline. Connect to the internet and reload.');
 sb=window.supabase.createClient(cfg.url,cfg.key);col=store();
 sb.auth.onAuthStateChange((event,session)=>setTimeout(()=>{
  if(event==='PASSWORD_RECOVERY'){recovering=true;uid=session.user.id;return newPasswordScreen()}
  if(recovering)return;
  if(!session){if(entered)return location.replace(location.pathname);return signInScreen()}
  if(uid!==session.user.id){uid=session.user.id;gate('Opening the shelves…');pull()}},0));
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&entered)pull()});
})();
