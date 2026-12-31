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
const ICONS={phone:'📱',today:'🏠',goals:'🎯',areas:'🌈',monthly:'🗓️',vision:'🌸',savings:'🐷',gratitude:'🙏',habits:'🔥',calendar:'📅',journal:'📓',knowledge:'💡',library:'📚',reviews:'🔍',privacy:'🔒',more:'✨'};
const AI={academic:['📚','#8fd3ff'],finance:['💰','#ffd166'],spiritual:['🕊️','#b79cff'],discipline:['💪','#ff8fb1'],intellect:['🧠','#6fdcbc'],creative:['🎨','#ffb88c'],career:['💼','#8fd3ff'],organise:['🗂️','#ffd166'],emotional:['💗','#ff8fb1'],business:['🚀','#ffb88c'],health:['🌿','#6fdcbc'],social:['🤝','#b79cff']};
const CATI={Body:'💪',Money:'💰',Work:'🧑‍💻',Professional:'💼',Reading:'📖',Learning:'🧠',House:'🏡',Personal:'🌸',Spiritual:'🕊️',Health:'🌿'};
let lastPt={x:innerWidth/2,y:innerHeight/2};
addEventListener('pointerdown',e=>{lastPt={x:e.clientX,y:e.clientY}},true);
const CHEERS=['Well done! 🎉','Yes! ✨','One more down 💪','Look at you go 🌟','So proud of you 💖','Nice one! 🎊'];
function celebrate(){
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){const cols=['#ff8fb1','#ffb88c','#ffd166','#6fdcbc','#8fd3ff','#b79cff'];
  for(let i=0;i<26;i++){const e=document.createElement('i');e.className='conf';const a=Math.random()*Math.PI*2,d=60+Math.random()*110;
   e.style.cssText=`left:${lastPt.x}px;top:${lastPt.y}px;background:${cols[i%6]};width:${6+Math.random()*6}px;height:${6+Math.random()*8}px`;document.body.append(e);
   e.animate([{transform:'translate(-50%,-50%) scale(1)',opacity:1},{transform:`translate(calc(-50% + ${Math.cos(a)*d}px),calc(-50% + ${Math.sin(a)*d+70}px)) rotate(${Math.random()*540}deg) scale(.6)`,opacity:0}],{duration:900+Math.random()*500,easing:'cubic-bezier(.2,.7,.3,1)'}).onfinish=()=>e.remove()}}
 let t=$('#toast');if(!t){t=h('div',{id:'toast',role:'status'});document.body.append(t)}
 t.textContent=CHEERS[Math.floor(Math.random()*CHEERS.length)];t.classList.remove('show');void t.offsetWidth;t.classList.add('show')}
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
const CATS=['Body','Money','Work','Professional','Reading','Learning','House','Personal','Spiritual','Health'];
const MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const MONTHN=['January','February','March','April','May','June','July','August','September','October','November','December'];
const TILES={burgundy:['#651F36','#D8C2AD'],wine:['#873B50','#D8C2AD'],chocolate:['#4A3027','#D8C2AD'],brown:['#79533F','#211A19'],paper:['#D8C2AD','#4A3027'],pink:['#ff8fb1','#3b1f2c'],peach:['#ffb88c','#3b1f2c'],sunny:['#ffd166','#3b1f2c'],mint:['#6fdcbc','#16382f'],lilac:['#b79cff','#2b1d4a']};
const ym=(y,m)=>y+'-'+String(m+1).padStart(2,'0');
const nextYm=s=>{let[y,m]=s.split('-').map(Number);m++;if(m>12){m=1;y++}return y+'-'+String(m).padStart(2,'0')};
const thisYm=()=>{const d=new Date();return ym(d.getFullYear(),d.getMonth())};
const planYear=()=>{const d=new Date();return d.getMonth()>=10?d.getFullYear()+1:d.getFullYear()};
let mgYear=planYear(),mgMonth=new Date().getMonth()>=10?0:new Date().getMonth(),vbYear=planYear();
const SCHEMA={
 goal:['Goal',()=>[['title','Goal','text'],['area','Area','select',areaOpts()],['horizon','Horizon','select',['Short term','Long term']],['due','Deadline','date'],['milestones','Milestones, one per line. Start a line with x to mark it done, add a date after | ','textarea'],['notes','Why it matters','textarea']]],
 project:['Project',()=>[['title','Project','text'],['goal','Goal','select',opt('goal','No goal')],['due','Deadline','date'],['notes','Notes','textarea']]],
 task:['Task',()=>[['title','Task','text'],['due','Due date','date'],['priority','A priority for today','check'],['goal','Goal','select',opt('goal','No goal')],['project','Project','select',opt('project','No project')],['area','Area','select',areaOpts()]]],
 habit:['Habit',()=>[['title','Habit','text'],['goal','Supports goal','select',opt('goal','No goal')],['area','Area','select',areaOpts()]]],
 event:['Reminder',()=>[['title','What','text'],['date','Date','date'],['time','Time','time'],['area','Area','select',areaOpts()]]],
 journal:['Journal entry',()=>[['title','Title','text'],['date','Date','date'],['body','Write','textarea']]],
 note:['Note',()=>[['title','Title','text'],['area','Area','select',areaOpts()],['goal','Goal','select',opt('goal','No goal')],['body','Note','textarea']]],
 book:['Library item',()=>[['title','Title','text'],['author','Author','text'],['status','Status','select',['Want to read','Reading','Finished']],['progress','Where I am (page, chapter…)','text'],['area','Area','select',areaOpts()],['body','Notes and quotes','textarea']]],
 reflection:['Daily reflection',()=>[['body','What went well, what did not, what matters tomorrow?','textarea']]],
 review:['Review',()=>[['title','Period','text'],['body','Wins, lessons, and the next focus','textarea']]],
 mgoal:['Monthly goal',()=>[['title','Goal','text'],['category','Category','select',CATS],['month','Month','month'],['status','Status','select',[['open','Open'],['done','Done'],['missed','Missed']]],['goal','Supports bigger goal','select',opt('goal','No bigger goal')],['notes','Notes','textarea']]],
 vision:['Vision board tile',(r)=>[['title','Words on the tile','text'],['year','Year','number'],['tile','Colour (used when there is no photo)','select',[['burgundy','Burgundy'],['wine','Wine'],['chocolate','Chocolate'],['brown','Brown'],['paper','Paper'],['pink','Pink'],['peach','Peach'],['sunny','Sunny'],['mint','Mint'],['lilac','Lilac']]],['image','Photo (optional)','photo'],...(r.image?[['noimage','Remove the current photo','check']]:[])]],
 fav:['Favourite',(r)=>[['title',r.kind==='Novel'?'Novel title':'Song title','text'],['kind','Type','select',['Song','Novel']],['by','Artist or author','text'],['rating','How much I love it','select',['★★★★★','★★★★','★★★','★★','★']],['notes','Why I love it','textarea']]],
 profile:['About me',()=>[['name','My name','text'],['nick','Nickname','text'],['birthday','Birthday','date'],['place','Where I am from or live','text'],['hobbies','Hobbies, separated by commas','textarea'],['likes','Things I like, separated by commas','textarea'],['dislikes','Things I dislike, separated by commas','textarea'],['colour','Favourite colour','text'],['food','Favourite food','text'],['motto','A line I live by','text'],['about','More about me','textarea']]],
 want:['Wishlist item',()=>[['title','What do you need or want?','text'],['kind','Is it a','select',['Need','Want']],['price','Price','number'],['priority','Priority','select',['High','Medium','Low']],['where','Where to get it','text'],['notes','Notes','textarea']]],
 gratitude:['Gratitude entry',()=>[['date','Date','date'],['body','Three things I am grateful for, one per line','textarea']]],
 saving:['Savings goal',()=>[['title','What are you saving for?','text'],['target','Target amount','number'],['start','Already saved','number'],['due','Target date','date'],['notes','Notes','textarea']]],
 top3:['Top three',()=>[['t1','First','text'],['t2','Second','text'],['t3','Third','text']]],
 log:['Record',(r)=>[['title',AREA[r.area].log+' title','text'],['date','Date','date'],['goal','Counts toward goal','select',opt('goal','No goal')],...AREA[r.area].fields]],
};
function edit(type,init={}){
 if(!col)return;
 const r={type,...init},[label,fields]=SCHEMA[type],dlg=$('#dlg'),inputs={};
 const els=fields(r).map(([k,l,kind,options])=>{let i;
  if(kind==='select'){i=h('select',{id:'f_'+k},options.map(o=>{const[v,t]=Array.isArray(o)?o:[o,o];return h('option',{value:v},t)}));i.value=r[k]??i.options[0].value}
  else if(kind==='textarea')i=h('textarea',{id:'f_'+k,value:k==='milestones'?(r.milestones||[]).map(m=>(m.done?'x ':'')+m.t+(m.due?' | '+m.due:'')).join('\n'):r[k]||'',maxLength:20000});
  else if(kind==='check')i=h('input',{id:'f_'+k,type:'checkbox',checked:!!r[k]});
  else if(kind==='photo')i=h('input',{id:'f_'+k,type:'file',accept:'image/*'});
  else i=h('input',{id:'f_'+k,type:kind,value:r[k]??(k==='date'?today():''),step:'any',pattern:kind==='month'?'\\d{4}-\\d{2}':null,required:k==='title'||(k==='date'&&type==='event'),maxLength:200});
  inputs[k]=[i,kind];return kind==='check'?h('label',{class:'check'},i,l):h('label',null,type==='log'&&k==='title'?'Title':l,i)});
 let armed=false;
 const del=r.id&&h('button',{type:'button',class:'ghost',onclick:e=>{if(!armed){armed=true;e.target.textContent='Tap again to delete';return}dlg.close();drop(r.id)}},'Delete');
 dlg.replaceChildren(h('form',{onsubmit:async e=>{e.preventDefault();const out={...(DB[r.id]||r)};
   for(const k in inputs){const[i,kind]=inputs[k];if(kind==='photo'){if(i.files[0]){try{out.image=await shrink(i.files[0])}catch{const m=$('#formMsg');if(m)m.textContent='That photo could not be used. Try a JPEG or PNG.';return}}}else out[k]=kind==='check'?i.checked:i.value.trim()}
   if(out.noimage)delete out.image;delete out.noimage;
   if(type==='vision')out.year=Number(out.year)||vbYear;
   if(type==='mgoal'&&!/^\d{4}-\d{2}$/.test(out.month||''))out.month=thisYm();
   if(type==='top3')out.title='Top three, week of '+nice(out.week);
   if('milestones'in inputs)out.milestones=out.milestones.split('\n').filter(s=>s.trim()).map(s=>{const done=/^x /i.test(s),[t,due]=s.replace(/^x /i,'').split('|');return{t:t.trim(),due:(due||'').trim(),done}});
   if(type==='reflection'||type==='gratitude'){out.date=out.date||today();out.title=(type==='gratitude'?'Gratitude':'Reflection')+', '+nice(out.date)}
   if(type==='task'&&out.done===undefined)out.done=false;
   if(type==='profile'){out.title='About me';if(out.name&&out.name!==settings().name)put({...settings(),name:out.name})}
   dlg.close();put(out)}},
  h('h2',null,(r.id?'Edit ':'New ')+(type==='log'?AREA[r.area].log.toLowerCase():label.toLowerCase())),els,h('p',{id:'formMsg',class:'mute',role:'alert'}),
  h('div',{class:'actions'},h('button',{class:'primary'},'Save'),h('button',{type:'button',class:'ghost',onclick:()=>dlg.close()},'Cancel'),del)));
 dlg.showModal();
}

/* ---------- derived ---------- */
const goalOf=r=>r.goal||DB[r.project]?.goal||'';
function progress(g){const t=all('task').filter(x=>goalOf(x)===g.id),m=g.milestones||[],mg=all('mgoal').filter(x=>x.goal===g.id),total=t.length+m.length+mg.length,done=t.filter(x=>x.done).length+m.filter(x=>x.done).length+mg.filter(x=>x.status==='done').length;return{done,total,pct:total?Math.round(done/total*100):0}}
function streak(hb){let d=today(),n=0;const log=hb.log||{};if(!log[d])d=addDays(d,-1);while(log[d]){n++;d=addDays(d,-1)}return n}
function toggleTask(t){if(!t.done)celebrate();put({...t,done:!t.done,doneAt:t.done?'':today()})}
function toggleHabit(hb,day=today()){const log={...hb.log};if(log[day])delete log[day];else{log[day]=1;if(day===today())celebrate()}put({...hb,log})}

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
  'Top three':top3Card,
  Priorities:()=>panel('✅ Priorities and deadlines',add('task',{priority:true,due:today()}),list(dueTasks(),taskRow,'Nothing due. Add the one thing that matters today.'),all('task').filter(t=>t.done&&t.doneAt===today()).map(taskRow)),
  'Monthly goals':()=>panel('🎯 Goals for '+MONTHN[new Date().getMonth()],add('mgoal',{month:thisYm()}),list(all('mgoal').filter(g=>g.month===thisYm()&&(g.status||'open')!=='missed'),g=>mgRow(g,true),'No goals for this month yet.')),
  Habits:()=>panel('🔥 Habit check-ins',add('habit'),list(all('habit'),habitRow,'No habits yet. Start small: one habit you can keep daily.')),
  Goals:()=>panel('🌟 Active goals',add('goal'),list(all('goal').filter(g=>progress(g).pct<100),goalRow,'No active goals.')),
  Savings:()=>panel('🐷 Savings',h('a',{href:'#savings',class:'small',style:'color:var(--paper)'},'Open'),list(all('saving').slice(0,3),x=>h('div',{class:'row'},h('div',{class:'grow'},x.title,h('div',{class:'bar'},h('i',{style:'width:'+savedPct(x)+'%'}))),h('b',null,savedPct(x)+'%')),'No savings goals yet.')),
  Study:()=>panel('📚 Study',add('log',{area:'academic'},'Log or plan'),list(all('log').filter(l=>l.area==='academic'&&l.date>=weekStart()),r=>plainRow(r,logSub(r)),'No sessions this week. Date one in the future to plan it.')),
  Reminders:()=>panel('⏰ Coming up',add('event'),list(all('event').filter(e=>e.date>=today()).slice(0,6),r=>plainRow(r,nice(r.date)+(r.time?' · '+r.time:'')),'No upcoming reminders.')),
  Reflection:()=>panel('🌙 Daily reflection',h('button',{class:'small',onclick:()=>edit('reflection',ref||{date:today()})},ref?'Edit':'Write'),ref?h('p',{class:'mute'},ref.body):empty('A few honest lines before the day closes.'))};
 const s=stats(weekStart());
 return[h('div',null,h('h1',null,greet()),h('p',{class:'lede'},briefing())),wheelEl(),
  h('div',{class:'actions'},h('button',{class:'primary',onclick:focusMode},'Enter focus mode')),
  panel('📊 This week',null,statsEl(s)),
  h('div',{class:'grid'},Object.entries(cards).filter(([k])=>!hid.includes(k)).map(([,f])=>f()))]}
const greet=()=>{const n=settings().name,hr=new Date().getHours();return(hr<12?'Good morning':hr<17?'Good afternoon':'Good evening')+(n?', '+n:'')+' '+(hr<12?'🌤️':hr<17?'☀️':'🌙')};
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
 return h('a',{class:'panel',href:'#area-'+id,style:'--pc:'+AI[id][1]},h('span',{class:'big','aria-hidden':'true'},AI[id][0]),h('h3',null,name),h('span',{class:'mute'},n?`${n} records, ${g} goals`:'Empty shelf'))}))]}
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
 const themeI=h('select',{id:'theme'},[['ashabi','Ashabi 2027 (burgundy)'],['bubbly','Bubbly (light)'],['night','Burgundy night'],['forest','Forest green']].map(([v,t])=>h('option',{value:v},t)));themeI.value=s.theme||'ashabi';
 const quoteI=h('input',{value:s.quote||'',maxLength:80,placeholder:'Bloom where you are planted'}),wordI=h('input',{value:s.word||'',maxLength:14,placeholder:'Bloom'}),nameI=h('input',{value:s.name||'',maxLength:40}),cur=h('input',{value:s.currency||'₦',maxLength:4});
 const conf=h('input',{placeholder:'Type DELETE','aria-label':'Type DELETE to confirm'});
 return[h('h1',null,'Privacy and preferences'),
  panel('You',null,h('form',{onsubmit:e=>{e.preventDefault();upd({name:nameI.value.trim(),currency:cur.value.trim()||'₦',theme:themeI.value,word:wordI.value.trim(),quote:quoteI.value.trim()})}},h('label',null,'Name in greetings',nameI),h('label',null,'Word of the year (shown in the wheel)',wordI),h('label',null,'Lock screen line',quoteI),h('label',null,'Currency symbol',cur),h('label',null,'Colour theme',themeI),h('button',{class:'primary'},'Save'))),
  panel('Dashboard cards',null,['Top three','Priorities','Monthly goals','Habits','Goals','Savings','Study','Reminders','Reflection'].map(k=>check(k,!hid.includes(k),toggle(k)))),
  panel('Areas shown',null,AREAS.map(([id,n])=>check(n,!hid.includes(id),toggle(id)))),
  panel('Your data',null,h('p',{class:'mute'},'Records are stored in your own Supabase database and only your signed-in account can read them. App version '+VERSION+'.'),
   h('div',{class:'actions'},h('button',{onclick:exportData},'Export everything')),h('label',null,'Import an exported file',h('input',{type:'file',accept:'.json,application/json',onchange:e=>importData(e.target.files[0])})),(()=>{const t=h('textarea',{id:'pasteImport',placeholder:'Paste import text here',maxLength:2000000});return[h('label',null,'Or paste the import text',t),h('div',{class:'actions'},h('button',{onclick:()=>t.value.trim()&&importText(t.value)},'Import pasted text'))]})(),h('p',{id:'exportMsg',class:'mute'}),
   h('h3',null,'Delete all Archive data'),conf,h('div',{class:'actions'},h('button',{onclick:async e=>{if(conf.value!=='DELETE'){e.target.textContent='Type DELETE above first';return}e.target.disabled=true;e.target.textContent='Deleting…';const ids=Object.keys(DB);for(let i=0;i<ids.length;i+=5)await Promise.all(ids.slice(i,i+5).map(drop));if(saveError){e.target.disabled=false;e.target.textContent='Try again';return}location.hash='today'}},'Delete all data')),
   h('h3',null,'Delete account and data'),h('p',{class:'mute'},'Type DELETE in the box above. This cannot be undone.'),h('div',{class:'actions'},h('button',{onclick:async e=>{if(conf.value!=='DELETE'){e.target.textContent='Type DELETE above first';return}const{error}=await sb.rpc('delete_my_account');if(error){e.target.textContent='Failed. Try again';return}await sb.auth.signOut({scope:'local'});location.reload()}},'Delete my account'),h('button',{class:'ghost',onclick:signOut},'Sign out')))]}
function exportData(){const a=h('a',{href:URL.createObjectURL(new Blob([JSON.stringify(Object.values(DB),null,2)],{type:'application/json'})),download:'inner-archive-'+today()+'.json'});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);$('#exportMsg').textContent='Export created. Check your downloads.'}
async function importData(file){if(file)importText(await file.text())}
async function importText(text){const msg=t=>{const e=$('#exportMsg');if(e)e.textContent=t};
 try{const rows=JSON.parse(text).filter(r=>r&&typeof r.id==='string'&&/^[\w-]{1,80}$/.test(r.id)&&(r.type==='settings'||Object.hasOwn(SCHEMA,r.type))&&(r.type!=='log'||Object.hasOwn(AREA,r.area)));
  if(!rows.length)return msg('No records found in that file.');msg('Importing…');
  for(let i=0;i<rows.length;i+=5)await Promise.all(rows.slice(i,i+5).map(put));
  msg(saveError||rows.length+' records imported.')}catch{msg('That is not an Inner Archive export.')}}

function vSearch(){const q=query.toLowerCase(),hits=Object.values(DB).filter(r=>r.type!=='settings'&&JSON.stringify(Object.entries(r).filter(([k])=>!['id','type','goal','project','created','log','image','deposits'].includes(k))).toLowerCase().includes(q));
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

/* ---------- planner pages ---------- */
function wheelEl(){const items=[['goals','🎯','Goals'],['habits','🔥','Habits'],['monthly','🗓️','Monthly'],['savings','🐷','Savings'],['vision','🌸','Vision'],['gratitude','🙏','Gratitude']];
 const pt=(r,a)=>[200+r*Math.cos(a),200+r*Math.sin(a)].map(n=>n.toFixed(1)).join(' ');
 const d=document.createElement('div');
 d.innerHTML=`<svg class="wheel" viewBox="0 0 400 400" role="group" aria-label="Sections of your Archive">${items.map(([k,e,n],i)=>{const a=(i*60-120)*Math.PI/180,b=a+Math.PI/3,[x,y]=pt(136,a+Math.PI/6).split(' ');
  return `<a href="#${k}" aria-label="${n}"><path d="M${pt(190,a)}A190 190 0 0 1 ${pt(190,b)}L${pt(84,b)}A84 84 0 0 0 ${pt(84,a)}Z"/><text x="${x}" y="${+y-4}" style="font-size:26px">${e}</text><text x="${x}" y="${+y+20}">${n}</text></a>`}).join('')}<text class="ctr" x="200" y="200"></text><text class="yr" x="200" y="226">${planYear()}</text></svg>`;
 d.querySelector('.ctr').textContent=(settings().word||'Bloom').slice(0,14);return d}
async function shrink(file){const src=await new Promise((ok,no)=>{const f=new FileReader();f.onload=()=>ok(f.result);f.onerror=no;f.readAsDataURL(file)});
 const img=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src});
 for(const[max,q]of[[720,.72],[640,.6],[520,.5],[400,.45]]){const k=Math.min(1,max/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(img.width*k));c.height=Math.max(1,Math.round(img.height*k));
  const x=c.getContext('2d');x.fillStyle='#211A19';x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height);const d=c.toDataURL('image/jpeg',q);if(d.length<140000)return d}
 throw new Error('too big')}
const yearNav=(get,set)=>h('div',{class:'actions',style:'align-items:center'},h('button',{class:'small ghost','aria-label':'Previous year',onclick:()=>{set(get()-1);render()}},'‹'),h('b',{style:'min-width:3.5rem;text-align:center'},get()),h('button',{class:'small ghost','aria-label':'Next year',onclick:()=>{set(get()+1);render()}},'›'));
function mgRow(g,compact){const s=g.status||'open';
 return h('div',{class:'row'+(s==='done'?' done':'')},h('input',{type:'checkbox',checked:s==='done','aria-label':'Complete '+g.title,onchange:()=>{if(s!=='done')celebrate();put({...g,status:s==='done'?'open':'done'})}}),
  h('div',{class:'grow'},open(g,g.title,[s==='missed'&&'Missed',g.carried&&'Carried over '+g.carried+(g.carried===1?' time':' times'),DB[g.goal]?.title,g.notes&&g.notes.slice(0,60)].filter(Boolean).join(' · ')),
   !compact&&s!=='done'&&h('div',{class:'actions',style:'margin-top:4px'},
    s!=='missed'&&h('button',{class:'small ghost',onclick:()=>put({...g,month:nextYm(g.month),status:'open',carried:(g.carried||0)+1})},'Carry to '+MONTHS[Number(nextYm(g.month).slice(5))-1]),
    h('button',{class:'small ghost',onclick:()=>put({...g,status:s==='missed'?'open':'missed'})},s==='missed'?'Reopen':'Mark missed'))))}
function vMonthly(){const mk=ym(mgYear,mgMonth),goals=all('mgoal').filter(g=>g.month===mk),st=g=>g.status||'open';
 const done=goals.filter(g=>st(g)==='done').length,missed=goals.filter(g=>st(g)==='missed').length,openG=goals.filter(g=>st(g)==='open'),pct=goals.length?Math.round(done/goals.length*100):0;
 const cats=[...new Set([...CATS,...goals.map(g=>g.category)])].filter(c=>goals.some(g=>g.category===c));
 return[h('h1',null,'Monthly goals'),yearNav(()=>mgYear,n=>mgYear=n),
  h('div',{class:'actions',style:'gap:4px'},MONTHS.map((m,i)=>{const n=all('mgoal').filter(g=>g.month===ym(mgYear,i)).length;return h('button',{class:'small'+(i===mgMonth?' primary':''),'aria-label':MONTHN[i]+' '+mgYear+(n?', '+n+' goals':''),onclick:()=>{mgMonth=i;render()}},m,n?h('sup',null,' '+n):null)})),
  panel(MONTHN[mgMonth]+' '+mgYear,add('mgoal',{month:mk},'Add goal'),
   goals.length?h('div',null,h('div',{class:'bar'},h('i',{style:'width:'+pct+'%'})),h('p',{class:'mute'},`${done} done · ${openG.length} open · ${missed} missed`),
    openG.length?h('button',{class:'small',onclick:()=>openG.forEach(g=>put({...g,month:nextYm(mk),carried:(g.carried||0)+1}))},'Carry all open goals to '+MONTHS[Number(nextYm(mk).slice(5))-1]):null):empty('No goals for this month. Add one per area of life: Body, Money, Work, Reading…')),
  h('div',{class:'grid'},cats.map(c=>panel((CATI[c]||'⭐')+' '+c,add('mgoal',{month:mk,category:c},'Add'),goals.filter(g=>g.category===c).map(g=>mgRow(g)))))]}
function vVision(){const items=all('vision').filter(v=>Number(v.year)===vbYear);
 return[h('h1',null,'Vision board '+vbYear),yearNav(()=>vbYear,n=>vbYear=n),h('div',{class:'actions'},add('vision',{year:vbYear},'Add a tile')),
  items.length?h('div',{class:'board'},items.map(v=>{const[bg,fg]=TILES[Object.hasOwn(TILES,v.tile)?v.tile:'burgundy'],img=typeof v.image==='string'&&v.image.startsWith('data:image/')?v.image:'';
   return h('button',{class:'tile'+(img?' photo':''),style:`background:${img?'#211A19':bg};color:${fg}`,'aria-label':'Edit tile: '+(v.title||'photo'),onclick:()=>edit('vision',v)},img&&h('img',{src:img,alt:''}),h('span',null,v.title))})):
  empty('A blank board. Add words and photos for the year you are building, such as “Read more, scroll less”, “Slow mornings”, a place, a feeling.')]}
function vGratitude(){const rows=all('gratitude').reverse(),days=new Set(rows.map(r=>r.date));let d=today(),n=0;if(!days.has(d))d=addDays(d,-1);while(days.has(d)){n++;d=addDays(d,-1)}
 return[h('h1',null,'Gratitude'),panel('Today',add('gratitude',{date:today()},'Write today’s'),h('p',{class:'mute'},n?n+(n===1?' day':' days')+' in a row':'No streak yet. Start with three small things.')),
  panel('Entries',null,list(rows,r=>h('div',{class:'row'},open(r,nice(r.date),(r.body||'').split('\n').filter(Boolean).slice(0,3).join(' · '))),'Your first entry will appear here.'))]}
const savedOf=s=>Number(s.start||0)+(s.deposits||[]).reduce((n,d)=>n+Number(d.amount||0),0);
const savedPct=s=>Number(s.target)>0?Math.min(100,Math.round(savedOf(s)/Number(s.target)*100)):0;
function vSavings(){const c=settings().currency||'₦',fmt=n=>c+Math.round(n).toLocaleString();
 const card=s=>{const saved=savedOf(s),target=Number(s.target||0);let need='';
  if(s.due&&target>saved){const months=Math.max(1,Math.ceil((new Date(s.due+'T12:00')-new Date())/2629800000));need=' · '+fmt((target-saved)/months)+' a month to reach it by '+nice(s.due)}
  const amt=h('input',{type:'number',min:'0',step:'any','aria-label':'Deposit amount for '+s.title,placeholder:'Add a deposit'});
  return panel(s.title,h('button',{class:'small',onclick:()=>edit('saving',s)},'Edit'),
   h('div',{class:'stats'},h('div',null,h('b',null,fmt(saved)),h('span',{class:'mute'},'saved')),h('div',null,h('b',null,target?fmt(target):'—'),h('span',{class:'mute'},'target'))),
   h('div',{class:'bar'},h('i',{style:'width:'+savedPct(s)+'%'})),h('p',{class:'mute'},savedPct(s)+'% there'+need),
   h('form',{style:'flex-direction:row;gap:8px',onsubmit:e=>{e.preventDefault();const v=Number(amt.value);if(v>0){celebrate();put({...s,deposits:[...(s.deposits||[]),{date:today(),amount:v}]})}}},amt,h('button',{class:'primary'},'Add')),
   (s.deposits||[]).slice(-3).reverse().map(d=>h('div',{class:'mute'},nice(d.date)+' · '+fmt(d.amount))),
   (s.deposits||[]).length?h('button',{class:'small ghost',onclick:()=>put({...s,deposits:s.deposits.slice(0,-1)})},'Undo last deposit'):null)};
 return[h('h1',null,'Savings planner'),h('div',{class:'actions'},add('saving',{},'New savings goal')),all('saving').length?all('saving').map(card):empty('Name something you are saving for, set a target and a date, and log each deposit.')]}
function top3Card(){const wk=weekStart(),id='top3-'+wk,r=DB[id]||{id,type:'top3',week:wk},items=[1,2,3].map(n=>[n,r['t'+n],!!r['d'+n]]).filter(x=>x[1]);
 return panel('⭐ Top three this week',h('button',{class:'small',onclick:()=>edit('top3',r)},items.length?'Edit':'Set'),
  list(items,([n,t,d])=>h('div',{class:'row'+(d?' done':'')},h('input',{type:'checkbox',checked:d,'aria-label':'Complete '+t,onchange:()=>{if(!d)celebrate();put({...r,['d'+n]:!d})}}),h('span',{class:'t grow'},t)),'Choose the three things that would make this week a success.'))}

/* ---------- the phone: apps inside the Archive ---------- */
const TITLES=['Fresh start','Finding rhythm','Building','On the rise','Steady hands','Thorough stability','Unstoppable'];
function life(){const td=today(),w0=addDays(td,-6),inW=d=>d&&d>=w0&&d<=td,hb=all('habit'),c=x=>Math.max(0,Math.min(100,Math.round(x)));
 const checks=hb.reduce((n,x)=>n+Object.keys(x.log||{}).length,0),weekChecks=hb.reduce((n,x)=>n+Object.keys(x.log||{}).filter(inW).length,0);
 const writ=[...all('journal'),...all('reflection'),...all('gratitude')],writW=new Set(writ.filter(r=>inW(r.date)).map(r=>r.date)).size;
 const mgDone=all('mgoal').filter(g=>g.status==='done').length,deps=all('saving').reduce((n,s)=>n+(s.deposits||[]).length,0);
 const ms=all('goal').reduce((n,g)=>n+(g.milestones||[]).filter(m=>m.done).length,0),bought=all('want').filter(x=>x.bought).length,doneT=all('task').filter(t=>t.done).length;
 const xp=doneT*10+checks*5+writ.length*5+mgDone*25+deps*10+bought*5+ms*15,lvl=Math.floor(Math.sqrt(xp/50))+1,cur=50*(lvl-1)**2,next=50*lvl**2;
 const sv=all('saving'),gp=all('goal').map(progress).filter(p=>p.total),mk=all('mgoal').filter(g=>g.month===thisYm()),pur=[...gp.map(p=>p.pct),...(mk.length?[mk.filter(g=>g.status==='done').length/mk.length*100]:[])];
 const study=all('log').filter(l=>l.area==='academic'&&inW(l.date)).reduce((n,x)=>n+Number(x.minutes||0),0),gr=new Set(all('gratitude').filter(r=>inW(r.date)).map(r=>r.date)).size;
 return{xp,lvl,cur,next,title:TITLES[Math.min(lvl-1,TITLES.length-1)],
  stats:[['💰','Money',sv.length?c(sv.reduce((n,s)=>n+savedPct(s),0)/sv.length):0],['💪','Health',hb.length?c(weekChecks/(hb.length*7)*100):0],['🧠','Mind',c(writW/7*50+Math.min(1,study/840)*50)],['🎯','Purpose',pur.length?c(pur.reduce((a,b)=>a+b,0)/pur.length):0],['😊','Joy',c(gr/7*100)]]}}
const clock=()=>new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
setInterval(()=>{document.querySelectorAll('.clock,.bigclock').forEach(e=>e.textContent=clock())},20000);
let pApp=null,pAnim=false,locked=true;const PC=['var(--pink)','var(--peach)','var(--sun)','var(--mint)','var(--sky)','var(--lilac)'];const pTab={};
const seg=(k,opts,def)=>h('div',{class:'seg',role:'tablist'},opts.map(([v,l])=>h('button',{role:'tab',class:(pTab[k]||def)===v?'on':'','aria-selected':(pTab[k]||def)===v,onclick:()=>{pTab[k]=v;render()}},l)));
const noH1=a=>[].concat(a).flat().filter(e=>e&&e.tagName!=='H1');
function vLife(){const L=life(),n=settings().name||'You';
 return[h('div',{class:'bankcard char'},h('div',{class:'av'},(n[0]||'✨').toUpperCase()),h('div',{class:'grow'},h('b',null,n),h('div',null,'Level '+L.lvl+' · '+L.title),h('div',{class:'bar inv'},h('i',{style:'width:'+Math.round((L.xp-L.cur)/(L.next-L.cur)*100)+'%'})),h('small',null,L.xp+' XP · '+(L.next-L.xp)+' to level '+(L.lvl+1)))),
  panel('Your stats',null,L.stats.map(([e,l,v])=>h('div',{class:'srow'},h('span',null,e+' '+l),h('div',{class:'bar'},h('i',{style:'width:'+v+'%'})),h('b',null,v)))),
  panel("Today's quests",null,[...all('habit').filter(x=>!x.log?.[today()]).map(habitRow),...dueTasks().map(taskRow)].length?[...all('habit').filter(x=>!x.log?.[today()]).map(habitRow),...dueTasks().map(taskRow)]:empty('All quests done. Enjoy the day.')),
  h('details',{class:'panel'},h('summary',null,'How the game works'),h('p',{class:'mute'},'You earn XP for what you really do: a finished task 10, a habit check-in 5, a journal, reflection or gratitude entry 5, a milestone 15, a monthly goal 25, a savings deposit 10, something bought from your wishlist 5. Level n needs 50 x (n-1)² XP. Stats are 0 to 100: Money is your average savings progress, Health is this week\'s habit check-ins, Mind is writing days plus study time (4 hours a day is full), Purpose is goal progress and this month\'s goals, Joy is gratitude days this week.'))]}
function vWish(){const c=settings().currency||'₦',f=pTab.wish||'all',items=all('want').filter(x=>f==='all'||x.kind===f),P={High:0,Medium:1,Low:2},todo=items.filter(x=>!x.bought).sort((a,b)=>(P[a.priority]??1)-(P[b.priority]??1)),got=items.filter(x=>x.bought);
 const pin=(r,i)=>h('div',{class:'pin'+(r.bought?' done':''),style:'--c:'+PC[i%6]},h('button',{class:'pinart',style:'min-height:'+[84,128,104,150][i%4]+'px','aria-label':'Edit '+r.title,onclick:()=>edit('want',r)},r.kind==='Need'?'📌':'✨'),
  h('div',{class:'pinbody'},h('input',{type:'checkbox',checked:!!r.bought,'aria-label':'Bought '+r.title,onchange:()=>{if(!r.bought)celebrate();put({...r,bought:!r.bought})}}),h('div',{class:'grow'},h('b',null,r.title),h('small',null,[r.price&&c+Number(r.price).toLocaleString(),r.priority,r.where].filter(Boolean).join(' · ')))));
 return[seg('wish',[['all','All'],['Need','Needs'],['Want','Wants']],'all'),
  h('div',{class:'bankcard'},h('small',null,'Still to get'),h('b',{class:'big'},c+Math.round(todo.reduce((n,x)=>n+Number(x.price||0),0)).toLocaleString()),h('small',null,todo.length+(todo.length===1?' item':' items'))),
  panel('Shopping list',add('want'),todo.length?h('div',{class:'pins'},todo.map(pin)):empty('Add what you need, want or plan to buy.')),got.length?panel('Got it',null,h('div',{class:'pins'},got.map(pin))):null]}
function vBank(){const c=settings().currency||'₦',sv=all('saving'),tot=sv.reduce((n,s)=>n+savedOf(s),0),tg=sv.reduce((n,s)=>n+Number(s.target||0),0);
 return[h('div',{class:'bankcard'},h('small',null,(settings().name||'My')+' · Savings wallet'),h('b',{class:'big'},c+Math.round(tot).toLocaleString()),h('small',null,tg?'of '+c+Math.round(tg).toLocaleString()+' in targets':'Set a target to see progress')),...noH1(vSavings())]}
const PAPPS={life:['🎮','Life','linear-gradient(135deg,var(--accent),var(--accent2))',vLife],goals:['🎯','Goals','var(--pink)',()=>[seg('goals',[['g','Goals'],['m','Monthly']],'g'),...(pTab.goals==='m'?noH1(vMonthly()):[top3Card(),...noH1(vGoals())])]],
 vision:['🌸','Gallery','var(--lilac)',()=>noH1(vVision())],bank:['🏦','Bank','var(--sun)',vBank],
 notes:['📓','Notes','var(--peach)',()=>[seg('notes',[['j','Journal'],['g','Gratitude'],['n','Notes']],'j'),...noH1(pTab.notes==='g'?vGratitude():pTab.notes==='n'?VIEWS.knowledge():vJournal())]],
 favs:['💖','Favourites','var(--pink)',vFavs],me:['👤','About me','var(--lilac)',vMe],
 wish:['🛍️','Wishlist','var(--mint)',vWish],habits:['🔥','Habits','var(--pink)',()=>noH1(vHabits())],calendar:['📅','Calendar','var(--sky)',()=>noH1(vCalendar())],
 settings:['⚙️','Settings','var(--mute)',()=>noH1(vPrivacy())]};
const visImg=v=>typeof v.image==='string'&&v.image.startsWith('data:image/')?v.image:'';
function mood(launch){const v=all('vision').filter(x=>Number(x.year)===planYear()).slice(0,3);if(!v.length)return null;
 return h('button',{class:'mood','aria-label':'Open Gallery',onclick:()=>launch('vision')},v.map(x=>{const[bg,fg]=TILES[Object.hasOwn(TILES,x.tile)?x.tile:'burgundy'],im=visImg(x),e=h('span',{class:'mt',style:`background:${im?'#211A19':bg};color:${fg}`},im?null:x.title);if(im)e.style.backgroundImage=`url("${im}")`;return e}))}
function lockScreen(L,left){const s=settings(),im=all('vision').map(visImg).find(Boolean),due=dueTasks().length;
 const unlock=()=>{locked=false;pAnim=false;render()};let y0=null;
 const el=h('div',{class:'screen lock',onpointerdown:e=>{y0=e.clientY},onpointerup:e=>{if(y0!=null&&y0-e.clientY>60)unlock();y0=null}},
  h('div',{class:'lockmid'},h('small',{class:'lkdate'},new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})),h('b',{class:'bigclock'},clock()),h('p',{class:'lkquote'},'“'+(s.quote||'Bloom where you are planted')+'”')),
  h('div',{class:'lknotes'},
   h('div',{class:'lknote'},h('span',null,'🎮'),h('div',null,h('b',null,'Level '+L.lvl+' · '+L.title),h('small',null,L.xp+' XP'))),
   h('div',{class:'lknote'},h('span',null,'🔥'),h('div',null,h('b',null,left?left+(left===1?' habit':' habits')+' left today':'All habits done today'),h('small',null,due?due+(due===1?' task needs':' tasks need')+' you today':'Nothing urgent today')))),
  h('button',{class:'unlock',onclick:unlock,'aria-label':'Tap to open'},h('span',{class:'bounce'},'🌸'),h('small',null,'Tap to open')));
 if(im)el.style.backgroundImage=`linear-gradient(#0006,#000b),url("${im}")`;
 return h('div',{class:'phonestage'},h('div',{class:'phone'},el))}
const chips=t=>String(t||'').split(/[,\n]/).map(x=>x.trim()).filter(Boolean);
function vFavs(){const t=pTab.favs||'r',fav=k=>all('fav').filter(x=>x.kind===k).reverse(),
 row=x=>h('div',{class:'row'},open(x,x.title,[x.by,x.rating,x.notes&&x.notes.slice(0,70)].filter(Boolean).join(' · ')));
 const reading=all('book').filter(b=>b.status==='Reading'),next=all('book').filter(b=>b.status==='Want to read');
 return[seg('favs',[['r','Reading'],['s','Songs'],['n','Novels']],'r'),
  ...(t==='s'?[panel('Favourite songs',add('fav',{kind:'Song'},'Add a song'),list(fav('Song'),row,'Add the songs you love.'))]
   :t==='n'?[panel('Favourite novels',add('fav',{kind:'Novel'},'Add a novel'),list(fav('Novel'),row,'Add the novels you love.'))]
   :[panel('Reading now',add('book',{status:'Reading'},'Add a book'),list(reading,b=>h('div',{class:'row'},open(b,b.title,[b.author,b.progress&&'At '+b.progress].filter(Boolean).join(' · ')),h('button',{class:'small',onclick:()=>{celebrate();put({...b,status:'Finished'})}},'Finished')),'What are you reading right now?')),
     next.length?panel('Up next',null,next.map(b=>h('div',{class:'row'},open(b,b.title,b.author),h('button',{class:'small ghost',onclick:()=>put({...b,status:'Reading'})},'Start')))):null])]}
function vMe(){const p=DB.profile||{id:'profile',type:'profile'},n=settings().name||p.name||'',sec=(l,v)=>v?h('div',{class:'fact'},h('small',null,l),h('div',null,v)):null,ch=(l,v)=>chips(v).length?h('div',{class:'fact'},h('small',null,l),h('div',{class:'chips'},chips(v).map(x=>h('span',{class:'chip'},x)))):null;
 const sw=p.colour&&CSS.supports('color',p.colour)?h('span',{class:'sw',style:'background:'+p.colour}):null;
 return[h('div',{class:'bankcard char'},h('div',{class:'av'},(n[0]||'✨').toUpperCase()),h('div',{class:'grow'},h('b',{class:'big'},n||'Your name'),h('div',null,[p.nick&&'“'+p.nick+'”',p.place].filter(Boolean).join(' · ')||'Tell me about you'),p.birthday?h('small',null,'🎂 '+nice(p.birthday).replace(/^\w+, /,'')):null)),
  h('div',{class:'actions'},h('button',{class:'primary',onclick:()=>edit('profile',{...p,name:n})},p.id&&DB.profile?'Edit about me':'Fill in about me')),
  p.motto?h('p',{class:'lkquote mutecol'},'“'+p.motto+'”'):null,
  ...(DB.profile?[panel('The basics',null,sec('Favourite colour',p.colour&&h('span',null,sw,p.colour)),sec('Favourite food',p.food)),panel('Hobbies and likes',null,ch('Hobbies',p.hobbies),ch('Likes',p.likes),ch('Dislikes',p.dislikes)),p.about?panel('About me',null,h('p',null,p.about)):null]:[empty('Add your hobbies, likes, dislikes, favourite colour and more. Only you can see this.')])]}
function vPhone(){const L=life(),s=settings(),old=document.querySelector('.appbody'),st=old?old.scrollTop:0,hb=all('habit'),left=hb.filter(x=>!x.log?.[today()]).length;
 const launch=k=>{pApp=k;pAnim=true;render()},home=()=>{pApp=null;pAnim=false;render()};
 const badge={goals:dueTasks().length,habits:left,wish:all('want').filter(x=>!x.bought).length};
 const ico=(k,lab=true)=>{const a=PAPPS[k];return h('button',{class:'ico',onclick:()=>launch(k),'aria-label':a[1]},h('span',{class:'igw'},h('span',{class:'ig',style:'background:'+a[2]},a[0]),badge[k]?h('span',{class:'bdg'},badge[k]):null),lab&&h('small',null,a[1]))};
 const pct=hb.length?Math.round((hb.length-left)/hb.length*100):100;
 let body;
 if(locked)return lockScreen(L,left);
 if(pApp){const a=PAPPS[pApp];body=h('div',{class:'app'+(pAnim?' slide':'')},h('div',{class:'apphead'},h('button',{class:'small ghost',onclick:home},'‹ Home'),h('h2',null,a[0]+' '+a[1])),h('div',{class:'appbody'},noH1(a[3]())));pAnim=false}
 else body=h('div',{class:'home'},
  h('button',{class:'pw',onclick:()=>launch('life'),'aria-label':'Open Life'},h('div',{class:'av'},(s.name||'✨')[0].toUpperCase()),h('div',{class:'grow'},h('b',null,(s.name||'You')+' · Level '+L.lvl),h('small',null,L.title),h('div',{class:'bar'},h('i',{style:'width:'+Math.round((L.xp-L.cur)/(L.next-L.cur)*100)+'%'})),h('div',{class:'mini'},L.stats.map(([e,,v])=>h('span',null,e+' '+v))))),
  mood(launch),
  h('div',{class:'igrid'},['goals','vision','bank','notes','favs','wish','me','habits','calendar','settings'].map(k=>ico(k)),h('button',{class:'ico',onclick:()=>{location.hash='#today'},'aria-label':'Full Archive'},h('span',{class:'igw'},h('span',{class:'ig',style:'background:var(--card);border:2px solid var(--line)'},'🗄️')),h('small',null,'Archive'))),
  h('div',{class:'dock'},['life','goals','bank','notes'].map(k=>ico(k,false))));
 const e=h('div',{class:'phonestage'},h('div',{class:'phone'},h('div',{class:'screen'},h('div',{class:'sbar'},h('span',{class:'mute'},new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})),h('button',{class:'lk','aria-label':'Lock screen',onclick:()=>{locked=true;pApp=null;render()}},'🔒 Lock')),body)));
 if(st)requestAnimationFrame(()=>{const b=document.querySelector('.appbody');if(b)b.scrollTop=st});
 try{const k='ia-level',p=Number(localStorage.getItem(k)||0);if(L.lvl>p){localStorage.setItem(k,L.lvl);if(p)setTimeout(()=>{celebrate();const t=$('#toast');if(t)t.textContent='Level up! You are now level '+L.lvl+' 🎉'},300)}}catch{}
 return e}

/* ---------- shell ---------- */
const VIEWS={phone:vPhone,today:vToday,goals:vGoals,areas:vAreas,habits:vHabits,calendar:vCalendar,journal:vJournal,knowledge:vSimple('Knowledge hub','note','Collect notes and tie them to areas and goals.'),library:vSimple('Personal library','book','Add a book, article or course.'),reviews:vReviews,monthly:vMonthly,vision:vVision,gratitude:vGratitude,savings:vSavings,privacy:vPrivacy,search:vSearch,
 more:()=>[h('h1',null,'More'),panel('Shelves',null,MORE.map(([k,l])=>h('div',{class:'row'},h('a',{href:'#'+k,class:'grow',style:'color:inherit'},l))))]};
const MORE=[['phone','Phone home screen'],['monthly','Monthly goals'],['vision','Vision board'],['savings','Savings planner'],['gratitude','Gratitude'],['habits','Habits and streaks'],['calendar','Calendar and reminders'],['journal','Journal'],['knowledge','Knowledge hub'],['library','Personal library'],['reviews','Reviews'],['privacy','Privacy and account']];
const NAV=[['phone','Phone'],['today','Command centre'],['goals','Goals and projects'],['areas','Areas of life'],...MORE];
const route=()=>{const r=location.hash.slice(1);return r===''?'phone':Object.hasOwn(VIEWS,r)||(r.startsWith('area-')&&Object.hasOwn(AREA,r.slice(5)))?r:'today'};
let shown='';
function render(){if(!entered)return;document.documentElement.dataset.theme=settings().theme||'ashabi';const r=route(),main=$('#main'),view=query?'search':r;document.body.classList.toggle('phonemode',view==='phone');
 for(const a of document.querySelectorAll('[data-nav]')){const k=a.dataset.nav;a.classList.toggle('on',k===r||(k==='areas'&&r.startsWith('area-'))||(k==='more'&&MORE.some(m=>m[0]===r&&r!=='habits')))}
 $('#status').textContent=saveError||(!ready?'Loading your records…':'');
 if(view==='privacy'&&shown==='privacy'&&main.contains(document.activeElement)&&/text/.test(document.activeElement.type))return;
 const y=scrollY;main.replaceChildren(...[].concat(view.startsWith('area-')?vArea(view.slice(5)):VIEWS[view]()).flat().filter(Boolean));
 const h1=main.querySelector('h1');if(h1&&view!=='today'&&view!=='search'){const ic=view.startsWith('area-')?AI[view.slice(5)]?.[0]:ICONS[view];if(ic)h1.prepend(ic+' ')}
 if(view!==shown){main.classList.remove('fade');void main.offsetWidth;main.classList.add('fade');shown=view;scrollTo(0,0)}else scrollTo(0,y);}
function enter(){entered=true;const link=([k,l],tab)=>h('a',{href:'#'+k,'data-nav':k},tab?[h('span',{class:'ic','aria-hidden':'true'},ICONS[k]),l]:ICONS[k]+' '+l);
 const search=h('input',{type:'search',placeholder:'Search your Archive','aria-label':'Search your Archive',oninput:e=>{query=e.target.value.trim();render()}});
 addEventListener('hashchange',()=>{query='';search.value='';$('#dlg').open&&$('#dlg').close();render()});
 $('#app').replaceChildren(h('nav',{class:'side'},h('div',{class:'brand'},'The Inner Archive'),NAV.map(x=>link(x,false))),
  h('div',{style:'flex:1;min-width:0;display:flex;flex-direction:column;gap:14px'},search,h('div',{id:'status',role:'status',class:'mute'}),h('main',{id:'main'})),
  h('nav',{class:'tabs'},[['today','Today'],['goals','Goals'],['areas','Areas'],['habits','Habits'],['more','More']].map(x=>link(x,true))));
 render()}
/* ---------- sign-in and storage ---------- */
const VERSION='11';
function gate(msg,...body){$('#app').replaceChildren(h('div',{class:'gate'},h('div',{class:'rule'}),h('h1',null,'The Inner Archive'),h('p',{class:'lede',role:'status'},msg),body,h('div',{class:'rule'}),h('small',{class:'mute'},'Version '+VERSION)))}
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
