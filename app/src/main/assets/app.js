/* The screens. Each one is a function that returns HTML; draw() puts the current one on the page.
   A button says what it does with data-do="name" and data-x="value", and ACT[name](value) runs it. */
const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const icon=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;
const ar=(t,cls='')=>`<span lang="ar" dir="rtl" class="${cls}">${esc(t)}</span>`;
const col=k=>`style="--c:var(--${k})"`;
const btn=(label,act,x='',cls='')=>`<button class="btn ${cls}" data-do="${act}" data-x="${esc(x)}">${label}</button>`;
const tick=(on,act,x,c,label,half)=>`<button class="hit" data-do="${act}" data-x="${esc(x)}" aria-label="${esc(label)}" aria-pressed="${!!on}" ${col(c)}><span class="tick ${on?'on':half?'half':''}">${icon('check')}</span></button>`;
const stepper=(id,v,act,x='')=>`<div class="step"><button data-do="${act}" data-x="${esc(x)}|-1" aria-label="Less">${icon('minus')}</button><output id="${id}">${v}</output><button data-do="${act}" data-x="${esc(x)}|1" aria-label="More">${icon('plus')}</button></div>`;
const round=(i,act,x,label)=>`<button class="round" data-do="${act}" data-x="${esc(x||'')}" aria-label="${label}">${icon(i)}</button>`;
const head=(title,...b)=>`<header class="top"><h1>${title}</h1>${b.join('')}</header>`;
const TABS=[['today','Today','sun'],['salah','Salah','salah'],['body','Exercise','body'],['food','Food','food']];
const HOW={jamaah:['In jamaah','Prayed with the congregation'],alone:['On time','Prayed on my own, in its time'],late:['Late','Prayed after its time'],missed:['Not prayed','To make up']};
const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;

let tab='today',page=null,salahDay=today(),foodDay=today(),bodyDay=dow(today()),learnTab='arabic',find='',topicOpen='',showPast=false;

/* ---------- Today ---------- */
const countdown=m=>{const s=Math.max(0,Math.ceil(m*60)),h=Math.floor(s/3600),p=n=>String(n).padStart(2,'0');return h?`${h}:${p(Math.floor(s/60)%60)}:${p(s%60)}`:`${Math.floor(s/60)}:${p(s%60)}`;};
function hero(){
  const n=moment(),k=today(),t=times(),log=day(k).salah||{},name=nameOf(n.p,n.key);
  return `<section class="hero" id="sky"><div class="bar1"><span class="brand">${mark()}<b>Qawmah</b></span>${round('chart-column','open','progress','Progress')}${round('settings','open','settings','Settings')}</div>
  <div class="when"><p class="date">${dateText(k)}<br>${hijri(k)}, expected</p><p class="what">${n.kind==='iqama'?`${name} iqama in`:`${name} in`}</p><div class="count num" id="count">${countdown(n.left)}</div>
  <p class="then">${n.kind==='iqama'?`Iqama at ${full(n.at)}`:`Azan ${full(n.at)}, iqama ${full(iqama(n.p,n.key))}`}</p></div>
  <div class="five">${PRAYERS.map(p=>`<button data-do="logSalah" data-x="${p}|${k}" class="${n.p===p&&n.key===k?'on':''} ${log[p]?'did':''}" aria-label="${nameOf(p,k)} ${full(t[p])}${log[p]?', '+HOW[log[p]][0]:''}"><span>${nameOf(p,k)}</span><b class="num">${clock(t[p])}</b><i>${log[p]?icon(log[p]==='missed'?'x':'check'):''}</i></button>`).join('')}</div></section>`;
}
const RINGS=[['salah','Salah','salah',58],['body','Exercise','body',46],['food','Food','food',34],['care','Rest and water','care',22]];
function rings(r){
  return `<svg class="rings" viewBox="0 0 132 132" role="img" aria-label="Today's rings">${RINGS.map(([k,,c,R])=>{const L=2*Math.PI*R,v=r[k]??0;return `<circle cx="66" cy="66" r="${R}" stroke="var(--${c})" opacity=".17"/><circle class="v" data-ring="${k}" data-v="${v}" data-l="${L.toFixed(1)}" cx="66" cy="66" r="${R}" stroke="var(--${c})" stroke-dasharray="${L}" stroke-dashoffset="${L*(1-v)}" opacity="${v?1:0}"/>`;}).join('')}</svg>`;
}
/* everything in the day in order: prayers and the person's own blocks */
function items(k=today()){
  const t=times(k),a=blocks(k).map(b=>({...b,end:b.start+Math.max(b.m,15)})).concat(PRAYERS.map(p=>({pray:p,id:p,n:nameOf(p,k),k:'salah',start:t[p],end:iqama(p,k)+10}))).sort((x,y)=>x.start-y.start);
  a.forEach((b,i)=>{b.done=isDone(b,k);if(a[i+1]&&!b.pray)b.end=Math.max(b.start+5,Math.min(b.end,a[i+1].start));});return a;
}
function current(a){const m=nowMin();let i=-1;a.forEach((b,j)=>{if(m>=b.start&&m<b.end)i=j;});return i;}
function act(b){                                                 // what tapping a part of the day does
  if(b.pray)return ['logSalah',b.pray+'|'+today(),'Log this prayer'];
  if(b.id==='move'){const w=workout();return w.ex.length?['train',today(),'Start workout']:['walked','',w.walk?'I walked':'Done'];}
  if(b.id in MEAL_OF)return ['open','meal|'+MEAL_OF[b.id],'See the meal'];
  if(b.id==='sleep'||b.id==='wake')return ['sleep','','Add my sleep'];
  return ['block',b.id,'Mark as done'];
}
const pic=b=>b.id==='move'&&workout().ex.length?`<img data-shot="${esc(workout().ex[0].id||workout().ex[0])}" alt="">`:b.id in MEAL_OF?dish(partsOf(meals()[MEAL_OF[b.id]],dow(today()),MEAL_OF[b.id]),dow(today())*4+MEAL_OF[b.id]+1):'';
function todayScreen(){
  const k=today(),d=day(k),r=scores(k),m=nowMin(),a=items(k),c=current(a),nx=a.findIndex(b=>b.start>m),b=a[c],hours=sleepHours(d),s=d.salah||{};
  const first=c>=0?c:nx<0?a.length-1:nx,from=showPast?0:Math.max(0,first-1),doneN=a.filter(x=>x.done).length;
  const left=b?Math.max(1,Math.ceil(b.end-m)):0,[ac,x,label]=b?act(b):[];
  return hero()+`<div class="pad">
  ${b?`<section class="card nowcard" style="--c:var(--${b.k})"><div class="grow"><span class="chipline">Now, ${left} min left</span><h2>${esc(b.n)}</h2><div class="bar"><i id="nowbar" style="width:${(m-b.start)/(b.end-b.start)*100}%"></i></div></div>${pic(b)?`<div class="pic">${pic(b)}</div>`:''}<div class="acts">${b.done?`<span class="ok">${icon('check')}Done</span>`:btn(label,ac,x,'main')}${b.done||b.pray||b.id==='sleep'||b.id==='wake'?'':ac==='block'?'':btn(icon('check')+'Done','block',b.id)}</div></section>`:
   nx>=0?`<section class="card nowcard" style="--c:var(--${a[nx].k})"><div class="grow"><span class="chipline">Free time</span><h2>${esc(a[nx].n)} is next</h2><p class="soft">Starts at ${full(a[nx].start)}</p></div></section>`:''}
  <div class="sec"><h2>Week ${weekNo()} of 12</h2><span class="soft num">${Math.round(total(k)*100)}% today</span></div>
  <section class="card duo2">${rings(r)}<div class="legend">${RINGS.map(([key,n,cc])=>`<button data-do="${key==='care'?'sleep':'tab'}" data-x="${key}" ${col(cc)}><i></i><span>${n}</span><b class="num">${key==='salah'?PRAYERS.filter(p=>s[p]&&s[p]!=='missed').length+'/5':key==='food'?Object.values(d.ate||{}).filter(Boolean).length+'/4':key==='body'?(r.body==null?'Rest day':r.body?'Done':'To do'):Math.round(r.care*100)+'%'}</b></button>`).join('')}</div></section><p class="soft" style="margin:10px 4px 0">${FOCUS[weekNo()-1]}</p>
  <div class="sec"><h2>Your day</h2><button data-do="open" data-x="schedule">Edit</button></div>
  ${from>0?`<button class="more" data-do="past">${icon('chevron-right')}Show ${from} earlier</button>`:showPast&&first>1?`<button class="more up" data-do="past">${icon('chevron-right')}Hide earlier</button>`:''}
  <div class="tl" id="tl"><span class="rail"></span><span class="fill" id="tlfill"></span><span class="here" id="tlhere"></span>
  ${a.slice(from).map((b,i)=>{i+=from;const [ac,x]=act(b),past=b.end<m&&i!==c,p=pic(b);return `<div class="ev ${b.done?'done':''} ${i===c?'now':past?'past':''} ${b.pray?'pray':''}" data-s="${b.start}" data-e="${b.end}" ${col(b.k)}><span class="t num">${clock(b.start)}<small>${ampm(b.start)}</small></span><span class="node">${b.done?icon('check'):''}</span><button class="grow what" data-do="${ac}" data-x="${esc(x)}">${p?`<span class="mini">${p}</span>`:''}<span class="grow"><b>${esc(b.n)}</b><small>${b.pray?`Iqama ${full(iqama(b.pray))}`:b.id in MEAL_OF?esc(meals()[MEAL_OF[b.id]].t):b.m?b.m+' min':'Aim for 7 hours'}</small></span></button>${tick(b.done,b.pray?'logSalah':'block',b.pray?b.pray+'|'+k:b.id,b.k,b.n)}</div>`;}).join('')}</div>
  <p class="soft small" style="text-align:center;margin:10px 0 0">${doneN} of ${a.length} parts done</p>
  <div class="two" style="margin-top:22px"><section class="card water" ${col('care')}><h3>Water</h3><div class="glass" aria-hidden="true"><div class="liquid" style="transform:translateY(${100-Math.min(1,(d.water||0)/S.water)*88}%)"><svg viewBox="0 0 200 20" preserveAspectRatio="none"><path d="M0 10Q25 0 50 10T100 10T150 10T200 10V20H0Z"/></svg></div></div><p class="num"><b>${d.water||0}</b> of ${S.water} glasses</p><div class="pm"><button data-do="water" data-x="-1" aria-label="One less">${icon('minus')}</button><button class="on" data-do="water" data-x="1" aria-label="Drank a glass">${icon('plus')}</button></div></section>
  <section class="card sleepc" ${col('care')}><h3>Sleep</h3><button data-do="sleep" class="moonbox"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" stroke-width="7" opacity=".17"/><circle class="v" data-ring="sleep" data-v="${Math.min(1,hours/8)}" data-l="263.9" cx="50" cy="50" r="42" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-dasharray="263.9" stroke-dashoffset="${263.9*(1-Math.min(1,hours/8))}" transform="rotate(-90 50 50)" opacity="${hours?1:0}"/><path d="M57 34a17 17 0 1 0 10 25 14 14 0 0 1-10-25Z" fill="currentColor"/></svg></button><p class="num">${hours?`<b>${Math.floor(hours)} h ${Math.round(hours%1*60)} m</b>`:'<b>Last night?</b>'}</p><div class="energy" role="group" aria-label="Energy">${[1,2,3,4,5].map(n=>`<button class="${(d.energy||0)>=n?'on':''}" data-do="energy" data-x="${n}" aria-label="Energy ${n} of 5" aria-pressed="${d.energy===n}"></button>`).join('')}</div><small class="soft">Energy today</small></section></div></div>`;
}
/* the line down the day: how far we are, and the dot that marks this minute */
function placeNow(){
  const tl=$('#tl');if(!tl)return;const m=nowMin(),ev=[...tl.querySelectorAll('.ev')];if(!ev.length)return;
  const mid=e=>e.offsetTop+e.querySelector('.node').offsetTop+11,first=mid(ev[0]),last=mid(ev[ev.length-1]);let y=first;
  for(let i=0;i<ev.length;i++){const s=+ev[i].dataset.s,n=ev[i+1]?+ev[i+1].dataset.s:1440;if(m>=s){const a=mid(ev[i]),b=ev[i+1]?mid(ev[i+1]):a;y=a+(b-a)*Math.min(1,(m-s)/Math.max(1,n-s));}}
  if(m<+ev[0].dataset.s)y=first-14;
  tl.querySelector('.rail').style.cssText=`top:${first}px;height:${last-first}px`;$('#tlfill').style.cssText=`top:${first}px;height:${Math.max(0,y-first)}px`;$('#tlhere').style.transform=`translateY(${y}px)`;
  const b=$('#nowbar'),a=items(),c=current(a);if(b&&a[c])b.style.width=(m-a[c].start)/(a[c].end-a[c].start)*100+'%';
}

/* ---------- Salah ---------- */
function salahScreen(){
  const k=salahDay,t=times(k),log=day(k).salah||{},n=moment(),is=k===today();
  const prev=(()=>{const m=nowMin();let p=null;for(const q of PRAYERS)if(times()[q]<=m)p=times()[q];return p==null?times(addDays(today(),-1)).isha-1440:p;})(),span=n.kind==='iqama'?n.at-times()[n.p]:(n.key===today()?n.at:n.at+1440)-prev,f=Math.max(0,Math.min(1,1-n.left/span)),q=Math.round(qibla());
  return head('Salah',round('settings','open','settings','Settings'))+`<div class="pad">
  <section class="card nexts" ${col('salah')}><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="53" class="tr"/><circle id="nextring" cx="60" cy="60" r="53" class="vl" stroke-dasharray="333" stroke-dashoffset="${333*(1-f)}"/><g transform="translate(36 36) scale(2)" fill="currentColor">${NAV.salah}</g></svg><div class="grow"><span class="chipline">${n.kind==='iqama'?'Iqama is next':'Next azan'}</span><h2>${nameOf(n.p,n.key)}</h2><div class="big num" id="count2">${countdown(n.left)}</div><p class="soft">${n.kind==='iqama'?`Iqama ${full(n.at)}`:`Azan ${full(n.at)}, iqama ${full(iqama(n.p,n.key))}`}</p></div></section>
  <div class="daybar"><button class="round" data-do="salahMove" data-x="-1" aria-label="Day before">${icon('chevron-left')}</button><div><b>${is?'Today, ':''}${dateText(k,{weekday:is?undefined:'long',day:'numeric',month:'long'})}</b><span class="soft small">${hijri(k)}, expected</span></div><button class="round" data-do="salahMove" data-x="1" aria-label="Day after">${icon('chevron-right')}</button></div>
  <div class="card list salah">${['fajr','sunrise','dhuhr','asr','maghrib','isha'].map(p=>p==='sunrise'?`<div class="row thin"><span class="grow soft">Sunrise, Fajr ends</span><span class="soft num">${full(t.sunrise)}</span></div>`:
    `<div class="row ${is&&n.p===p&&n.key===k?'next':''}" ${col('salah')}>${k>today()?'':tick(log[p]&&log[p]!=='missed','logSalah',p+'|'+k,'salah',nameOf(p,k),log[p]==='missed')}<button class="grow" data-do="logSalah" data-x="${p}|${k}"><h3>${nameOf(p,k)}</h3><span class="soft small">${log[p]?HOW[log[p]][0]:''}</span></button><button data-do="iqama" data-x="${isJumuah(p,k)?'jumuah':p}" class="times"><b class="num">${full(t[p])}</b><span class="num">Iqama ${full(iqama(p,k))}</span></button></div>`).join('')}</div>
  <p class="soft small" style="margin:12px 4px">ACJU times for ${esc(zone().districts)}. Each masjid sets its own iqama, so tap a time to match yours.</p>
  <button class="card row link" data-do="open" data-x="qibla" ${col('salah')}><span class="badge">${icon('compass')}</span><span class="grow"><b>Qibla</b><br><span class="soft small">${q}° from north, west-north-west</span></span>${icon('chevron-right')}</button>
  <div class="sec"><h2>This week</h2><span class="soft">${streak()} ${streak()===1?'day':'days'} with all five</span></div>
  <div class="card week"><div class="wk"><span></span>${Array.from({length:7},(_,i)=>`<span class="soft small">${dateText(addDays(today(),i-6),{weekday:'narrow'})}</span>`).join('')}
  ${PRAYERS.map(p=>`<span class="small nm">${NAMES[p]}</span>`+Array.from({length:7},(_,i)=>{const s=(day(addDays(today(),i-6)).salah||{})[p];return `<i class="${s||''}" title="${s?HOW[s][0]:'Nothing yet'}"></i>`;}).join('')).join('')}</div>
  <div class="keys small soft"><span><i class="jamaah"></i>Jamaah</span><span><i class="alone"></i>On time</span><span><i class="late"></i>Late</span><span><i class="missed"></i>Make up</span></div></div></div>`;
}

/* ---------- Exercise ---------- */
const DAYS=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const setsOf=(k,id)=>((day(k).sets||{})[id]||[]);
function latest(field){return Object.keys(S.days).sort().filter(k=>S.days[k][field]).map(k=>[k,S.days[k][field]]);}
function chart(points,c,unit){
  if(points.length<2)return `<p class="soft small">${points.length?`${points[0][1]} ${unit} so far. Add another in a few days to see a line.`:'Nothing yet.'}</p>`;
  const p=points.slice(-20),v=p.map(x=>x[1]),lo=Math.min(...v)-.5,hi=Math.max(...v)+.5,t0=Date.parse(p[0][0]),t1=Date.parse(p[p.length-1][0]);
  const xy=p.map(([k,y])=>[8+(Date.parse(k)-t0)/(t1-t0||1)*304,8+(hi-y)/(hi-lo)*74]),line=xy.map(q=>q.map(n=>n.toFixed(1)).join()).join(' ');
  return `<svg viewBox="0 0 320 92" class="chart" role="img" aria-label="From ${v[0]} to ${v[v.length-1]} ${unit}"><polygon points="8,84 ${line} 312,84" fill="var(--${c})" opacity=".14"/><path d="M8 84H312" stroke="var(--line)"/><polyline points="${line}" fill="none" stroke="var(--${c})" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>${xy.map(q=>`<circle cx="${q[0]}" cy="${q[1]}" r="4" fill="var(--${c})"/>`).join('')}</svg><div class="soft small num ends"><span>${dateText(p[0][0],{day:'numeric',month:'short'})}: ${v[0]} ${unit}</span><span>${dateText(p[p.length-1][0],{day:'numeric',month:'short'})}: ${v[v.length-1]} ${unit}</span></div>`;
}
const dateOf=n=>addDays(today(),((n+6)%7)-((dow(today())+6)%7));  // the date of a weekday in this week
function bodyScreen(){
  const k=today(),n=bodyDay,is=n===dow(k),w=plan('workouts')[n],d=day(k),ex=w.ex.map(x=>exercise(x)),did=is?ex.reduce((a,e)=>a+Math.min(e.s,setsOf(k,e.id).length),0):0,all=ex.reduce((a,e)=>a+e.s,0),lead=ex.find(e=>e.fig);
  return `<div class="stagewrap" ${col('body')}>${head('Exercise',round('ruler','measure','','Add weight or waist'))}
  <div class="days">${[1,2,3,4,5,6,0].map(i=>{const x=plan('workouts')[i],q=day(dateOf(i));return `<button class="${i===n?'on':''}" data-do="bodyDay" data-x="${i}" aria-label="${DAYS[i]}, ${esc(x.n)}"><span>${DAYS[i].slice(0,3)}</span><i class="${q.trained||q.walked?'did':x.ex.length?'has':''}">${q.trained||q.walked?icon('check'):''}</i></button>`;}).join('')}</div>
  ${lead?`<div class="stage" data-coach="${esc(lead.id)}" data-mode="lead"></div>`:`<div class="stage rest">${icon(w.walk?'footprints':'moon')}</div>`}
  <div class="pad onstage"><p class="soft">${is?'Today':DAYS[n]}. ${PHASES[phase()].replace(' ·',':')}</p><h1>${esc(w.n)}</h1>
  ${ex.length?`<p class="facts"><span>${ex.length} exercises</span><span>${all} sets</span><span>about ${Math.round(all*1.8)} min</span></p>${is&&did?`<div class="bar" style="margin:12px 0"><i style="width:${did/all*100}%"></i></div>`:''}${btn(icon('play')+(is&&d.trained?'Do it again':did?'Continue, '+did+' of '+all+' done':'Start workout'),'train',k+'|'+n,'main big1')}`:
   w.walk?`<p style="margin:8px 0 14px">${w.walk} minutes at a pace where you can still talk. After Fajr or before Maghrib is coolest.</p>${is?btn(d.walked?icon('check')+'Walked':icon('footprints')+'I walked','walked','',d.walked?'':'main big1'):''}`:`<p style="margin:8px 0">Muscle grows while you rest. Stretch, sleep early and eat well.</p>`}</div></div>
  <div class="pad">${ex.length?`<div class="sec"><h2>Exercises</h2><button data-do="open" data-x="workout|${n}">Edit</button></div><div class="exs">${ex.map(e=>`<button class="ex" data-do="open" data-x="how|${esc(e.id)}" ${col('body')}><span class="shot">${e.fig?`<img data-shot="${esc(e.id)}" alt="">`:icon('dumbbell')}</span><b>${esc(e.n)}</b><small class="num">${amount(e)}</small>${is&&setsOf(k,e.id).length>=e.s?`<span class="flag">${icon('check')}</span>`:''}</button>`).join('')}</div>`:btn('Change this day','open','workout|'+n)}
  <div class="sec"><h2>Weight</h2><button data-do="measure">Add</button></div><div class="card">${chart(latest('weight'),'body','kg')}</div>
  <div class="sec"><h2>Waist</h2><button data-do="measure">Add</button></div><div class="card">${chart(latest('waist'),'body','cm')}<p class="soft small" style="margin-top:10px">For abs, your waist tells you more than your weight. Measure at the navel once a week.</p></div></div>`;
}
const PAGES={};
PAGES.workout=n=>{
  const w=plan('workouts')[n];
  return head(esc(w.n),round('x','close','','Close'))+`<div class="pad" ${col('body')}><p class="soft" style="margin:-6px 0 14px">${DAYS[n]}. ${PHASES[phase()].replace(' ·',':')}</p>
  ${w.ex.length?`<div class="card list">${w.ex.map((x,i)=>{const e=exercise(x);return `<div class="row"><button class="thumb" data-do="open" data-x="how|${esc(e.id)}" aria-label="How to do it">${e.fig?`<img data-shot="${esc(e.id)}" alt="">`:icon('dumbbell')}</button><button class="grow" data-do="editEx" data-x="${n}|${i}"><b>${esc(e.n)}</b><br><span class="soft small num">${amount(e)}</span></button><button class="hit" data-do="editEx" data-x="${n}|${i}" aria-label="Change">${icon('pencil')}</button></div>`;}).join('')}</div>`:''}
  <div style="margin-top:14px;display:grid;gap:10px">${btn(icon('plus')+'Add an exercise','addEx',n)}${btn(icon('pencil')+'Rename or set a walk','editDay',n)}</div></div>`;
};
/* the tutorial for one exercise */
const PARTS={chest:'Chest',tri:'Triceps',delt:'Shoulders',quad:'Thighs',glute:'Glutes',ham:'Hamstrings',calf:'Calves',lat:'Back',bi:'Biceps',low:'Lower back',abs:'Abs',side:'Obliques'};
let teach={mode:'steps',i:0,at:0,slow:false};
const cueAt=(i,n)=>i===0?0:i===n-1?(n>2?.12:1):1;                // where the body is while each step is explained
const findEx=id=>exercise(Object.values(plan('workouts')).flatMap(w=>w.ex).find(x=>(x.id||x)===id)||id);
PAGES.how=id=>{
  const e=findEx(id),n=e.cue.length;
  return `<div class="stagewrap tut" ${col('body')}><header class="top"><h1>${esc(e.n)}</h1>${round('x','close','','Close')}</header><div class="stage tall" data-coach="${esc(e.id)}" data-mode="how" data-drag="1"></div>
  ${e.fig?`<div class="views"><button data-do="turn" data-x="0|.12">Side</button><button data-do="turn" data-x="1.45|.12">Front</button><button data-do="turn" data-x="-2.4|.35">Back</button><button data-do="turn" data-x=".2|1.3">Above</button></div>`:''}</div>
  <div class="pad" ${col('body')}>${n?`<div class="seg" style="margin:14px 0"><button class="${teach.mode==='steps'?'on':''}" data-do="teach" data-x="steps">Step by step</button><button class="${teach.mode==='loop'?'on':''}" data-do="teach" data-x="loop">Full speed</button><button class="${teach.mode==='slow'?'on':''}" data-do="teach" data-x="slow">Slow</button></div>
  <ol class="steps">${e.cue.map((c,i)=>`<li><button class="${teach.mode==='steps'&&teach.i===i?'on':''}" data-do="stepTo" data-x="${i}"><b>${i+1}</b><span>${c}</span><i></i></button></li>`).join('')}</ol>
  <div class="chipsw">${(MUSCLES[e.id]||[]).map(m=>`<span>${PARTS[m]}</span>`).join('')}<span class="num plain">${amount(e)}</span></div>
  ${BAD[e.id]?`<div class="card warnc"><h3>Common mistake</h3><p>${BAD[e.id]}</p></div>`:''}
  <div class="two eq"><div class="card"><h3>Easier</h3><p class="soft">${e.easy}.</p></div><div class="card"><h3>Harder</h3><p class="soft">${e.hard}.</p></div></div><p class="soft small" style="margin:14px 4px">Breathe out on the hard part. Stop if you feel sharp pain in a joint.</p>`:`<p class="soft">Your own exercise. ${amount(e)}.</p>`}</div>`;
};
/* the workout itself */
let run=null,wait=null;                                        // run: which workout and exercise. wait: what is being timed
function runEx(){const w=plan('workouts')[run.n];return w.ex.map(x=>exercise(x));}
const repMs=e=>e.fig?(e.fig==='bicycle'?Coach.beat(e.fig)/2:Coach.beat(e.fig)):3000,repsIn=(e,v)=>e.unit==='each'?v*2:v;
PAGES.run=()=>{
  const list=runEx(),e=list[run.i],k=today();
  if(!e)return `<div class="endpage" ${col('body')}><div class="stage tall" data-coach="squat" data-mode="end"></div><h1>Workout finished</h1><p class="soft">${list.reduce((a,x)=>a+setsOf(k,x.id).length,0)} sets today. Eat some protein, drink water, and rest.</p>${btn('Done','endRun','','main big1')}</div>`;
  const done=setsOf(k,e.id),n=done.length,over=n>=e.s,hold=e.unit==='s',before=Object.keys(S.days).sort().reverse().find(x=>x<k&&setsOf(x,e.id).length),goal=run.r??(over?e.r:done[n-1]||e.r),W=wait&&wait.kind;
  return `<header class="top runtop"><div class="grow"><div class="prog">${list.map((x,i)=>`<i class="${i<run.i?'on':i===run.i?'at':''}"></i>`).join('')}</div><h2>${esc(e.n)}</h2></div>${round('info','peek',e.id,'How to do it')}${round('x','close','','Close')}</header>
  <div class="stage mid" data-coach="${esc(e.id)}" data-mode="run" data-drag="1" ${col('body')}>${e.fig?'':icon('dumbbell')}</div>
  <div class="pad runpad" ${col('body')}><div class="setdots">${Array.from({length:Math.max(e.s,n)},(_,i)=>`<span class="num ${i<n?'on':i===n?'at':''}">${i<n?done[i]+(hold?'s':''):i+1}</span>`).join('')}</div>
  ${W?`<div class="dial2"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="88"/><circle id="waitring" class="v" cx="100" cy="100" r="88" stroke-dasharray="553" stroke-dashoffset="553"/></svg><div><b class="num" id="wait"></b><span id="waitsay">${W==='rest'?'Rest':W==='ready'?'Get ready':hold?'Hold':e.unit==='each'?'First side':'Follow the coach'}</span></div></div>`:
   over?`<div class="allset"><h2>All sets done</h2><p class="soft">${run.i+1<list.length?`Next: ${esc(list[run.i+1].n)}`:'That was the last one.'}</p></div>`:
   `<div class="goal"><button data-do="reps" data-x="-1" aria-label="Less">${icon('minus')}</button><div><b class="num" id="reps">${goal}</b><span>${hold?'seconds':e.unit==='each'?'each side':'reps'}</span></div><button data-do="reps" data-x="1" aria-label="More">${icon('plus')}</button></div><p class="soft small" style="text-align:center">${before?`Last time: ${setsOf(before,e.id).join(', ')}${hold?' seconds':''}`:esc(e.cue[Math.min(n,e.cue.length-1)]||'')}</p>`}
  <div class="runbtns">${W==='rest'?`<div class="two">${btn('30 seconds more','more')}${btn('Skip rest','skip','','main')}</div>`:W?btn(W==='ready'?'Cancel':'Stop here','stopSet','',W==='ready'?'':'main'):
   over?btn(run.i+1<list.length?'Next exercise':'Finish workout','nextEx','','main big1')+btn('One more set','oneMore'):
   btn(icon('play')+`Start set ${n+1}`,'startSet',goal,'main big1')+`<div class="two">${btn('Already did it','setDone',goal)}${btn(run.i+1<list.length?'Skip exercise':'Finish here','nextEx')}</div>`}</div></div>`;
};
let sound=null;
function beep(f=660,ms=110,g=.12){if(!S.sound)return;try{sound=sound||new (window.AudioContext||window.webkitAudioContext)();if(sound.state==='suspended')sound.resume();const o=sound.createOscillator(),a=sound.createGain(),t=sound.currentTime;o.frequency.value=f;o.type='sine';a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+.012);a.gain.exponentialRampToValueAtTime(.0001,t+ms/1000);o.connect(a).connect(sound.destination);o.start(t);o.stop(t+ms/1000+.03);}catch(e){}}
function logSet(v){
  const d=edit(),e=runEx()[run.i];d.sets=d.sets||{};(d.sets[e.id]=d.sets[e.id]||[]).push(v);save();run.r=null;beep(880,160);setTimeout(()=>beep(1175,220),130);
  wait=d.sets[e.id].length>=e.s?null:{kind:'rest',v:60,began:Date.now(),end:Date.now()+60000};draw();burst(innerWidth/2,innerHeight*.72,'body',16);
}
/* runs five times a second during a set */
function runTick(){
  if(!wait||page!=='run')return;const e=runEx()[run.i],now=Date.now(),b=$('#wait'),ring=$('#waitring');if(!b||!e)return;
  let f=0;
  if(wait.kind==='reps'){const each=repMs(e),tot=repsIn(e,wait.v),n=Math.min(tot,Math.floor((now-wait.began)/each)),side=e.unit==='each'&&n>=wait.v;f=Math.min(1,(now-wait.began)/(each*tot));b.textContent=side?n-wait.v:n;
    if(e.unit==='each')$('#waitsay').textContent=side?'Other side':'First side';if(n!==wait.last){wait.last=n;if(n)beep(n===tot?990:620,80);b.classList.remove('pop');void b.offsetWidth;b.classList.add('pop');}
    if(n>=tot){const v=wait.v;wait=null;logSet(v);return;}}
  else{const left=wait.end-now,tot=wait.end-wait.began,s=Math.max(0,Math.ceil(left/1000));f=1-left/tot;b.textContent=wait.kind==='rest'?countdown(left/60000):s;
    if(s!==wait.last){if(s<=3&&s>0&&wait.last!=null)beep(520,90);wait.last=s;}
    if(left<=0){if(native)native.buzz(90);if(wait.kind==='ready'){beep(990,220);wait=e.unit==='s'?{kind:'hold',v:wait.v,began:now,end:now+wait.v*1000}:{kind:'reps',v:wait.v,began:now};Coach.set({t:0,play:true,goal:null,speed:1});draw();return;}if(wait.kind==='rest'){beep(880,200);wait=null;draw();return;}const v=wait.v;wait=null;logSet(v);return;}}
  if(ring)ring.style.strokeDashoffset=553*(1-f);
}
setInterval(runTick,200);

/* ---------- Food ---------- */
const picOf=(k,i)=>dish(partsOf(meals(k)[i],dow(k),i),dow(k)*4+i+1);
function proteinToday(k){const d=day(k),ate=d.ate||{};return meals(k).reduce((a,x,i)=>a+(ate[i]?x.p:0),0)+(d.extra||0);}
const proteinGoal=()=>{const w=latest('weight').pop();return w?Math.round(w[1]*1.4/5)*5:90;};
function foodScreen(){
  const k=foodDay,m=meals(k),d=day(k),ate=d.ate||{},p=proteinToday(k),goal=proteinGoal(),mon=addDays(today(),-((dow(today())+6)%7)),is=k===today(),b=blocks(k);
  const slotAt=i=>{const x=b.find(z=>MEAL_OF[z.id]===i);return x?full(x.start):'';};
  let nx=[0,1,2,3].findIndex(i=>!ate[i]);if(is){const u=[0,1,2,3].find(i=>{const x=b.find(z=>MEAL_OF[z.id]===i);return !ate[i]&&x&&x.start+90>nowMin();});if(u!=null)nx=u;}
  const h=nx<0?null:m[nx];
  return `<div class="stagewrap foodw" ${col('food')}>${head('Food',round('shopping-basket','open','shop','Shopping list'))}
  <div class="days">${Array.from({length:7},(_,i)=>{const x=addDays(mon,i),c=Object.values(day(x).ate||{}).filter(Boolean).length;return `<button class="${x===k?'on':''}" data-do="foodDay" data-x="${x}" aria-label="${dateText(x)}"><span>${dateText(x,{weekday:'short'})}</span><i class="${c>=4?'did':c?'has':''}">${c>=4?icon('check'):''}</i></button>`;}).join('')}</div>
  ${h?`<button class="plate" data-do="open" data-x="meal|${nx}" aria-label="${esc(h.t)}">${picOf(k,nx)}<span class="steam"><i></i><i></i><i></i></span></button><div class="pad onstage"><p class="soft">${SLOTS[nx]}${slotAt(nx)?', '+slotAt(nx):''}</p><h1>${esc(h.t)}</h1><p class="facts"><span>about ${h.p} g protein</span></p><div class="two">${btn('How to make it','open','meal|'+nx)}${k<=today()?btn(icon('check')+'I ate this','ate',nx,'main'):btn('Change it','editMeal',nx)}</div></div>`:
   `<div class="plate full">${icon('check')}</div><div class="pad onstage" style="text-align:center"><h1>All four meals eaten</h1><p class="soft">Well done. Water and an early night now.</p></div>`}</div>
  <div class="pad" ${col('food')}><div class="sec"><h2>${is?'Today’s meals':dateText(k,{weekday:'long'})+'’s meals'}</h2></div><div class="mealsg">${m.map((x,i)=>`<div class="mealc ${ate[i]?'ate':''}"><button data-do="open" data-x="meal|${i}">${picOf(k,i)}<small>${SLOTS[i]}</small><b>${esc(x.t)}</b><small class="num">${x.p} g protein</small></button>${k<=today()?tick(ate[i],'ate',i,'food',SLOTS[i]):''}</div>`).join('')}</div>
  <section class="card prot"><svg viewBox="0 0 120 120" role="img" aria-label="${p} of ${goal} grams of protein"><circle cx="60" cy="60" r="50" class="tr"/><circle class="v vl" data-ring="protein" data-v="${Math.min(1,p/goal)}" data-l="314.2" cx="60" cy="60" r="50" stroke-dasharray="314.2" stroke-dashoffset="${314.2*(1-Math.min(1,p/goal))}" opacity="${p?1:0}"/><text x="60" y="63" class="num">${p}</text><text x="60" y="80" class="sm">of ${goal} g</text></svg><div class="grow"><h3>Protein</h3><p class="soft small">For muscle and hair. Add extras you had:</p><div class="two">${btn('Egg','extra','6')}${btn('Milk','extra','8')}</div>${d.extra?`<button class="soft small undo" data-do="extra" data-x="0">Clear ${d.extra} g of extras</button>`:''}</div></section>
  <div class="sec"><h2>How to fill a plate</h2></div><section class="card half"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="57" fill="#FBFAF6"/><path d="M60 60V9A51 51 0 0 0 60 111Z" fill="#4C9A48"/><path d="M62 58V9A51 51 0 0 1 111 58Z" fill="#B8684C"/><path d="M62 62H111A51 51 0 0 1 62 111Z" fill="#EBAF33"/></svg><ul><li style="--d:#4C9A48"><b>Half</b> vegetables, greens and fruit</li><li style="--d:#B8684C"><b>A quarter</b> rice, roti or hoppers</li><li style="--d:#EBAF33"><b>A quarter</b> fish, chicken, egg or dhal</li></ul></section>
  <div class="card list">${FOOD_RULES.slice(1).map(([a,b])=>`<div class="row"><span class="grow"><b>${a}</b><br><span class="soft">${b}</span></span></div>`).join('')}</div>
  <p class="soft small" style="margin:12px 4px">Protein numbers are rough estimates. Change any meal you are allergic to or do not eat.</p></div>`;
}
PAGES.meal=i=>{
  i=+i;const k=foodDay,m=meals(k)[i],ate=(day(k).ate||{})[i],parts=partsOf(m,dow(k),i),c=parts.filter(x=>COOK[x]);
  return `<div class="stagewrap foodw" ${col('food')}><header class="top"><h1 class="mid">${SLOTS[i]}</h1>${round('pencil','editMeal',i,'Change this meal')}${round('x','close','','Close')}</header><div class="plate big">${picOf(k,i)}<span class="steam"><i></i><i></i><i></i></span></div></div>
  <div class="pad" ${col('food')}><h1>${esc(m.t)}</h1><p style="margin:8px 0 4px">${esc(m.d||'')}</p><p class="facts"><span>about ${m.p} g protein</span></p>${k<=today()?btn(ate?icon('check')+'Eaten. Tap to undo':icon('check')+'I ate this','ate',i,ate?'':'main big1'):''}
  ${c.length?`<div class="sec"><h2>How to make it</h2></div>${c.map((x,j)=>`<details class="card cook" ${j===0?'open':''}><summary><span class="mini">${dish([x],3)}</span><span class="grow">${COOK[x][0]}</span>${icon('chevron-right')}</summary><ol>${COOK[x][1].map(s=>`<li>${s}</li>`).join('')}</ol></details>`).join('')}`:''}</div>`;
};
PAGES.shop=()=>head('Shopping list',round('rotate-ccw','shopClear','','Clear ticks'),round('x','close','','Close'))+`<div class="pad" ${col('food')}><p class="soft" style="margin:-6px 0 14px">One person, one week of this plan.</p>${Object.entries(SHOPPING).map(([g,l])=>`<div class="sec"><h2>${g}</h2></div><div class="card list">${l.map(x=>`<button class="row" data-do="shop" data-x="${esc(x)}" ${col('food')} aria-pressed="${!!S.shop[x]}"><span class="tick ${S.shop[x]?'on':''}">${icon('check')}</span><span class="grow ${S.shop[x]?'soft':''}">${x}</span></button>`).join('')}</div>`).join('')}</div>`;

/* ---------- Learn ---------- */
PAGES.learn=()=>{
  return head('Study',round('x','close','','Close'))+`<div class="pad" ${col('learn')}><div class="seg" style="margin-bottom:14px"><button class="${learnTab==='arabic'?'on':''}" data-do="learnTab" data-x="arabic">Arabic</button><button class="${learnTab==='code'?'on':''}" data-do="learnTab" data-x="code">Coding</button></div>${learnTab==='arabic'?arabicPart():codePart()}</div>`;
};
function arabicPart(){
  const {due,fresh}=deck('words'),all=words(),topics=[...new Set(all.map(w=>w.topic))],n=due.length+fresh.length,q=find.trim().toLowerCase();
  const plain=s=>s.normalize('NFD').replace(/[\u064B-\u0652\u0300-\u036f]/g,'').toLowerCase();
  const hits=q?all.filter(w=>plain(w.ar+' '+w.tr+' '+w.en).includes(plain(q))).slice(0,40):[];
  return `<div class="card"><div style="display:flex;align-items:end;justify-content:space-between;gap:10px"><div><span class="big">${known(all)}</span><p class="soft">of ${all.length} words known well</p></div><div class="soft small" style="text-align:right">${due.length} to review<br>${fresh.length} new</div></div><div class="bar" style="margin:12px 0 14px"><i style="width:${known(all)/all.length*100}%"></i></div>${n?btn(icon('play')+'Start today’s words','cards','words','main'):`<p>Done for today. New words come tomorrow.</p>${btn('Learn 5 more now','five')}`}</div>
  <div class="two" style="margin-top:12px">${btn(icon('languages')+'Build sentences','frames')}${btn(icon('plus')+'Add my word','addWord')}</div>
  <input class="in1" style="margin-top:14px;background:var(--card)" id="find" type="search" placeholder="Search Arabic or English" value="${esc(find)}" aria-label="Search words">
  <div id="hits">${q?`<div class="card list" style="margin-top:12px">${hits.map(wordRow).join('')||'<p style="padding:14px 0">No word found. You can add it yourself.</p>'}</div>`:
  `<div class="card list" style="margin-top:12px">${topics.map(t=>{const l=all.filter(w=>w.topic===t);return `<details ${topicOpen===t?'open':''} data-topic="${esc(t)}"><summary><span class="grow">${esc(t)}</span><span class="soft small num">${known(l)} of ${l.length}</span>${icon('chevron-right')}</summary>${topicOpen===t?l.map(wordRow).join(''):''}</details>`;}).join('')}</div>`}</div>
  ${S.sentences.length?`<div class="sec"><h2>My sentences</h2><span class="soft">${S.sentences.length}</span></div><div class="card list">${S.sentences.slice(-30).reverse().map((s,i)=>`<div class="row"><button class="hit" data-do="delSent" data-x="${S.sentences.length-1-i}" aria-label="Delete">${icon('trash-2')}</button><span class="grow" style="text-align:right;font-size:21px">${ar(s)}</span></div>`).join('')}</div>`:''}`;
}
const wordRow=w=>`<button class="row" data-do="word" data-x="${esc(w.id)}"><span class="grow">${esc(w.en)}<br><span class="soft small">${esc(w.tr)}</span></span><span style="font-size:22px">${ar(w.ar)}</span></button>`;
function codePart(){
  const w=weekNo()-1,{due,fresh}=deck('questions'),done=Object.values(S.lessons).filter(Boolean).length;
  const les=i=>LESSONS[i].slice(1).map((t,j)=>`<button class="row" data-do="lesson" data-x="${i}.${j}" ${col('learn')} aria-pressed="${!!S.lessons[i+'.'+j]}"><span class="tick ${S.lessons[i+'.'+j]?'on':''}">${icon('check')}</span><span class="grow">${t}</span></button>`).join('');
  return `<div class="card"><span class="soft">Week ${w+1}</span><h2>${LESSONS[w][0]}</h2><p class="soft small" style="margin-top:4px">Do each one without AI first. Ask it only to check your answer.</p>${les(w)}</div>
  <div class="card"><h3>Interview cards</h3><p class="soft" style="margin:4px 0 12px">Answer out loud, then turn the card. ${known(QUESTIONS)} of ${QUESTIONS.length} known well.</p>${due.length+fresh.length?btn(icon('play')+`Practise ${due.length+fresh.length}`,'cards','questions','main'):'<p>Done for today.</p>'}</div>
  <div class="card"><h3>Explain it out loud</h3><p style="margin-top:4px">Open one file from your own project. For every line, say what it does and what breaks without it. If you cannot, that line is today’s lesson.</p></div>
  <div class="sec"><h2>All 12 weeks</h2><span class="soft num">${done} of 36</span></div><div class="card list">${LESSONS.map((l,i)=>`<details><summary><span class="grow">${i+1}. ${l[0]}</span><span class="soft small num">${[0,1,2].filter(j=>S.lessons[i+'.'+j]).length} of 3</span>${icon('chevron-right')}</summary>${les(i)}</details>`).join('')}</div>`;
}
let cards=null;
PAGES.cards=()=>{
  const c=cards.list[cards.i];
  if(!c)return `<div class="pad" style="--c:var(--learn);flex:1;display:grid;place-content:center;text-align:center;gap:12px;padding-top:80px" ><h1>Done for now</h1><p class="soft">You knew ${cards.knew} of ${cards.seen}. The ones you missed will come back tomorrow.</p>${cards.kind==='words'?btn('Use them in a sentence','frames','','main'):''}${btn('Close','close')}</div>`;
  const s=S.srs[c.id],isQ=c.id[0]==='q',back=!isQ&&s&&s.box>=2,o=cards.open;
  const arabic=isQ?'':`<div class="ar">${ar(c.ar)}</div><p class="soft">${esc(c.tr)}</p>`,eng=isQ?'':`<h1 style="margin:8px 0">${esc(c.en)}</h1>`;
  const ex=c.ex?`<div style="margin-top:18px;padding-top:16px;border-top:1px solid var(--line)"><div style="font-size:24px">${ar(c.ex)}</div><p class="soft">${esc(c.exEn)}</p></div>`:'';
  return `<header class="top"><div class="grow"><div class="bar"><i style="width:${cards.i/cards.list.length*100}%;--c:var(--learn)"></i></div></div>${round('x','close','','Close')}</header>
  <div class="pad" style="--c:var(--learn);flex:1;display:flex;flex-direction:column;gap:14px" ><button class="flash" data-do="flip">${isQ?`<div><h2>${esc(c.q)}</h2>${o?`<p style="margin-top:18px;font-size:18px">${esc(c.a)}</p>`:'<p class="soft" style="margin-top:18px">Say your answer, then tap</p>'}</div>`:
   `<div>${back?eng:arabic}${o?(back?arabic:eng)+ex:`<p class="soft" style="margin-top:18px">${s?'':'New word. '}Tap to see the ${back?'Arabic':'meaning'}</p>`}</div>`}</button>
  ${!isQ&&native&&(!back||o)?btn(icon('volume-2')+'Listen','say',c.ar):''}
  ${o?`<div class="two">${btn('Not yet','grade','0')}${btn('I knew it','grade','1','main')}</div>`:btn(isQ?'Show answer':back?'Show Arabic':'Show meaning','flip','','main')}</div>`;
};
let frame={i:0,w:0};
PAGES.frames=()=>{
  const [a,e,l]=FRAMES[frame.i],[wa,we]=l[frame.w].split('|');
  return head('Build sentences',round('x','close','','Close'))+`<div class="pad" ${col('learn')}><div class="card"><div class="frame"><span lang="ar" dir="rtl">${esc(a).replace('___',`<b>${esc(wa)}</b>`)}</span></div><p style="text-align:center;margin-top:6px">${esc((e.replace('___',we)).replace(/^./,c=>c.toUpperCase()))}</p></div>
  <div class="sec"><h2>Swap the word</h2></div><div class="two">${l.map((x,i)=>{const [p,q]=x.split('|');return `<button class="chip ${i===frame.w?'on':''}" style="white-space:normal" data-do="frameW" data-x="${i}"><span style="font-size:20px">${ar(p)}</span><br>${esc(q)}</button>`;}).join('')}</div>
  <div class="two" style="margin-top:14px">${native?btn(icon('volume-2')+'Listen','say',a.replace('___',wa)):btn('Save this one','saveSent',a.replace('___',wa))}${btn('Next pattern','frameNext','','main')}</div>
  <label class="f">Now write your own<textarea id="mine" lang="ar" dir="rtl" placeholder="اكْتُبْ جُمْلَتَكَ هُنَا"></textarea></label><div style="margin-top:10px">${btn('Save my sentence','saveMine')}</div></div>`;
};

/* ---------- Qibla, progress, schedule, settings ---------- */
let compassSeen=0,facing=null;
PAGES.qibla=()=>{
  const q=qibla(),ticks=Array.from({length:72},(_,i)=>`<path d="M150 ${i%6?16:12}V${i%18?26:32}" transform="rotate(${i*5} 150 150)" stroke="var(--soft)" stroke-width="${i%18?1.5:3}" opacity="${i%6?.45:1}"/>`).join('');
  return head('Qibla',round('x','close','','Close'))+`<div class="pad" style="text-align:center"><p id="qmsg" aria-live="polite" style="min-height:48px;font-size:19px;font-weight:600">${native?'Hold your phone flat':'The moving compass works in the Android app. Here, use the degrees below.'}</p>
  <div class="dial"><svg viewBox="0 0 300 300"><circle cx="150" cy="150" r="146" fill="var(--card)" stroke="var(--line)" stroke-width="2"/><g id="rose">${ticks}${[['N',0],['E',90],['S',180],['W',270]].map(([t,d])=>`<text x="150" y="54" transform="rotate(${d} 150 150)" text-anchor="middle" font-size="19" font-weight="650" fill="${t==='N'?'var(--body)':'var(--soft)'}">${t}</text>`).join('')}
  <g transform="rotate(${q} 150 150)"><path d="M150 150V84" stroke="var(--salah)" stroke-width="6" stroke-linecap="round"/><g transform="translate(150 66)"><rect x="-17" y="-17" width="34" height="34" rx="4" fill="#17191D" stroke="var(--card)" stroke-width="2"/><path d="M-17 -6H17" stroke="#D9B45A" stroke-width="4"/></g></g></g><circle cx="150" cy="150" r="9" fill="var(--salah)"/><path d="M150 0l10 16h-20z" fill="var(--ink)"/></svg></div>
  <p><b class="num">${Math.round(q)}°</b> <span class="soft">from true north, for ${zone().name}</span></p><p class="soft small" id="qhelp" style="margin-top:14px">If it feels wrong, move away from metal and magnets, then turn the phone in a figure of eight a few times.</p></div>`;
};
window.heading=(deg,good)=>{                                    // Android calls this as the phone turns
  if(page!=='qibla')return;compassSeen=Date.now();
  if(facing==null)facing=deg;facing+=(((deg-facing)%360+540)%360-180)*.25;
  const r=$('#rose');if(!r)return;r.style.transform=`rotate(${-facing}deg)`;
  const off=((qibla()-facing)%360+540)%360-180,near=Math.abs(off)<4,msg=good===false?'Compass needs a figure of eight':near?'You are facing the qibla':`Turn ${off>0?'right':'left'}`;
  if($('#qmsg').textContent!==msg){$('#qmsg').textContent=msg;$('#qmsg').style.color=near&&good!==false?'var(--food)':'';if(near&&native)native.buzz(40);}
};
PAGES.progress=()=>{
  const k=today(),last=Array.from({length:7},(_,i)=>addDays(k,-i)),from=S.start||k;
  const pr=last.reduce((a,x)=>a+Object.values(day(x).salah||{}).filter(v=>v!=='missed').length,0),jam=last.reduce((a,x)=>a+Object.values(day(x).salah||{}).filter(v=>v==='jamaah').length,0);
  const sl=last.map(x=>sleepHours(day(x))).filter(Boolean),avg=sl.length?sl.reduce((a,b)=>a+b,0)/sl.length:0;
  const best=Object.keys(EXERCISES).map(id=>{let b=0;for(const d in S.days)for(const v of setsOf(d,id))b=Math.max(b,v);return [id,b];}).filter(x=>x[1]);
  const stat=(v,t)=>`<div class="card" style="margin:0"><div class="big" style="font-size:32px">${v}</div><p class="soft small" style="margin-top:4px">${t}</p></div>`;
  return head('Progress',round('x','close','','Close'))+`<div class="pad"><div class="card"><h3>Your 12 weeks</h3><p class="soft small" style="margin:2px 0 12px">Each square is a day. Darker means you did more of it.</p><div class="grid">${Array.from({length:84},(_,i)=>{const x=addDays(from,i),v=x<=k?total(x):0;return `<i class="${x===k?'now':''}" title="${dateText(x)}: ${Math.round(v*100)}%"><b style="opacity:${v?(.2+v*.8).toFixed(2):0}"></b></i>`;}).join('')}</div></div>
  <div class="sec"><h2>Last 7 days</h2></div><div class="two">${stat(pr+' of 35','prayers prayed')}${stat(jam,'in jamaah')}${stat(last.filter(x=>day(x).trained).length,'workouts finished')}${stat(avg?avg.toFixed(1)+' h':'–','average sleep')}${stat(last.reduce((a,x)=>a+Object.values(day(x).ate||{}).filter(Boolean).length,0),'planned meals eaten')}${stat(last.reduce((a,x)=>a+(day(x).water||0),0),'glasses of water')}</div>
  <div class="sec"><h2>Your best sets</h2></div><div class="card list">${best.map(([id,b])=>`<div class="row"><span class="grow">${EXERCISES[id].n}</span><b class="num">${b}${EXERCISES[id].unit==='s'?' sec':' reps'}</b></div>`).join('')||'<p class="soft" style="padding:14px 0">Finish a set and it shows up here.</p>'}</div></div>`;
};
const anchorText=b=>b.at?full(toMin(b.at)):b.i!=null?`${b.i} min after ${NAMES[b.a]} iqama`:b.o===0?`at ${NAMES[b.a]}`:`${Math.abs(b.o)} min ${b.o<0?'before':'after'} ${NAMES[b.a]}`;
PAGES.schedule=()=>head('Your day',round('plus','editBlock','','Add'),round('x','close','','Close'))+`<div class="pad"><p class="soft" style="margin:-6px 0 14px">Parts tied to a prayer move with it through the year.</p><div class="card list line">${blocks().map(b=>`<button class="row" data-do="editBlock" data-x="${esc(b.id)}" ${col(b.k)}><span class="t">${clock(b.start)}<br>${ampm(b.start)}</span><span class="dot"></span><span class="grow">${esc(plan('blocks').find(x=>x.id===b.id).n)}<br><span class="soft small">${anchorText(b)}${b.m?` · ${b.m} min`:''}</span></span>${icon('pencil')}</button>`).join('')}</div>${S.plan.blocks?`<div style="margin-top:14px">${btn('Go back to the original day','resetPlan','blocks')}</div>`:''}</div>`;
const sw=(label,on,act,sub='')=>`<button class="row" data-do="${act}" role="switch" aria-checked="${!!on}"><span class="grow">${label}${sub?`<br><span class="soft small">${sub}</span>`:''}</span><span class="switch ${on?'on':''}"></span></button>`;
const iq=v=>typeof v==='string'?full(toMin(v)):`${v} min after azan`;
PAGES.settings=()=>{
  const A=S.alerts,ok=!native||native.canAlert(),row=(label,val,act,x='')=>`<button class="row" data-do="${act}" data-x="${x}"><span class="grow">${label}</span><span class="soft" style="text-align:right">${val}</span>${icon('chevron-right')}</button>`;
  return head('Settings',round('x','close','','Close'))+`<div class="pad"><h2 style="margin-bottom:10px">Prayer times</h2><div class="card list">${row('Area',esc(zone().name),'zone')}${row('Asr',S.asr==='hanafi'?'Hanafi':'Shafi’i','asr')}${row('Hijri date',hijri(today()),'hijri')}${row('Timetable',`checked ${dateText(table().checked,{day:'numeric',month:'short',year:'numeric'})}`,'fetchTimes')}</div>
  <div class="sec"><h2>Iqama at your masjid</h2></div><div class="card list">${['fajr','dhuhr','jumuah','asr','maghrib','isha'].map(p=>row(NAMES[p],iq(S.iqama[p]),'iqama',p)).join('')}</div>
  ${native?`<div class="sec"><h2>Alerts</h2></div>${ok?'':`<div class="card" style="margin-bottom:12px"><p style="margin-bottom:12px">Alerts are off for Qawmah on this phone.</p>${btn(icon('bell')+'Turn on alerts','askAlert','','main')}</div>`}<div class="card list">${sw('At the azan time',A.azan,'alert:azan')}${sw('Before iqama',A.iqama,'alert:iqama',`${A.before} minutes before`)}${sw('Workout, meals and bedtime',A.day,'alert:day')}${row('If alerts come late','','battery')}</div>`:''}
  <div class="sec"><h2>Goals</h2></div><div class="card list"><div class="row"><span class="grow">Glasses of water</span>${stepper('sw',S.water,'setN','water')}</div>${sw('Coach sounds',S.sound,'soundOn','Counts and beeps during a set')}<label class="row"><span class="grow">Week 1 started</span><input type="date" id="start" value="${S.start||today()}" max="${today()}" class="in1" style="width:auto;margin:0;padding:6px 10px;min-height:44px"></label></div>
  <div class="sec"><h2>Look</h2></div><div class="seg">${[['auto','Sky'],['light','Light'],['dark','Dark']].map(([v,n])=>`<button class="${S.theme===v?'on':''}" data-do="theme" data-x="${v}">${n}</button>`).join('')}</div>
  <div class="sec"><h2>Your data</h2></div><div class="card"><p class="soft" style="margin-bottom:12px">${{saved:'Saved privately to your Claude account. Only you can see it.',waiting:'Saving to your Claude account…',full:'Your account storage is full, so changes stay in this browser.',local:native?'Everything stays on this phone. Save a copy before you change phones.':'Saved in this browser only.'}[window.Sync?Sync.state:'local']}</p><div class="two">${btn('Save a copy','backup')}${btn('Restore','restore')}</div></div>
  <div class="sec"><h2>More</h2></div><div class="card list">${row('Arabic and coding study','','open','learn')}</div>
  <p class="soft small" style="margin:20px 4px">Qawmah ${native?native.version():''} by NOUSWAKE. Prayer times: All Ceylon Jamiyyathul Ulama. The exercise and food plans are general guidance; stop if something hurts.</p></div>`;
};
PAGES.welcome=()=>`<div class="hello" id="hello"><div class="hi">${mark('huge')}<h1>Qawmah</h1><p>Stand up straight again. Twelve weeks of salah on time, real food and stronger days.</p>
  <label class="f">Your area<select id="wzone">${TIMETABLE.zones.map(z=>`<option value="${z.id}" ${z.id===S.zone?'selected':''}>${z.districts}</option>`).join('')}</select></label>
  <button class="btn main big1" data-do="begin">Begin week 1 today</button><small>Prayer times from the ACJU timetable</small></div></div>`;

/* ---------- drawing ---------- */
const SCREENS={today:todayScreen,salah:salahScreen,body:bodyScreen,food:foodScreen};
let pageArg='',ringWas={},swept=false;
function draw(keep=true){
  const y=keep?scrollY:0,p=$('#page'),py=keep?p.scrollTop:0,root=document.documentElement,sky=S.theme==='auto',night=S.theme!=='light';
  root.classList.toggle('dark',night);root.classList.toggle('skytheme',sky);
  const c=Sky.colours();root.style.setProperty('--sky',sky?c.bg:'');
  $('#screen').innerHTML=SCREENS[tab]();
  $('#tabs').innerHTML=TABS.map(([k,n,cc])=>`<button class="${k===tab?'on':''}" data-do="tab" data-x="${k}" ${col(cc)} ${k===tab?'aria-current="page"':''}><span>${navIcon(k)}</span>${n}</button>`).join('');
  p.hidden=!page;document.body.style.overflow=page||!$('#sheet').hidden?'hidden':'';
  p.innerHTML=page?`<div class="in ${page}">${PAGES[page](pageArg)}</div>`:'';
  if(!keep){for(const e of [$('#screen'),p]){e.classList.remove('enter');void e.offsetWidth;e.classList.add('enter');}}
  if(!page)scrollTo(0,y);p.scrollTop=py;
  /* the living parts */
  if(page==='welcome')Sky.show($('#hello'),'welcome');else if(tab==='today'){Sky.show($('#sky'),'',!swept&&!calm());swept=true;}
  const box=$('#page [data-coach]')||!page&&$('#screen [data-coach]');
  if(box)Coach.show(box,box.dataset.coach,{mode:box.dataset.mode,drag:box.dataset.drag}).then(()=>{if(page==='how')teachNow();else if(!page||page==='run')Coach.set({play:!calm(),goal:null,speed:1});});
  const ids=[...new Set($$('img[data-shot]').map(i=>i.dataset.shot))];if(ids.length)Coach.thumbs(ids);
  $$('[data-ring]').forEach(e=>{const v=+e.dataset.v,L=+e.dataset.l,w=ringWas[e.dataset.ring]??0;ringWas[e.dataset.ring]=v;if(v!==w&&!calm()&&e.animate)e.animate([{strokeDashoffset:L*(1-w),opacity:1},{strokeDashoffset:L*(1-v),opacity:1}],{duration:900,easing:'cubic-bezier(.3,1.3,.5,1)'});});
  if(native){const top=page==='welcome'||tab==='today'&&!page&&scrollY<200;native.bars(night?(sky?'#'+c.rgb.map(v=>v.toString(16).padStart(2,'0')).join(''):'#0A1420'):'#EEF2F6',night||top,night);native.awake(page==='run'||page==='qibla');native.compass(page==='qibla');}
  tickNow();placeNow();
}
/* small sparks when something is finished */
function burst(x,y,c='food',n=12){
  if(calm()||!document.body.animate)return;const b=document.createElement('div');b.className='burst';document.body.append(b);const cs=[`var(--${c})`,'#FFCB73','#fff'];
  for(let i=0;i<n;i++){const s=document.createElement('i'),a=i/n*6.283+Math.random()*.5,d=34+Math.random()*(n>30?260:60);s.style.cssText=`left:${x}px;top:${y}px;background:${cs[i%3]}`;b.append(s);s.animate([{transform:'translate(0,0) scale(1)',opacity:1},{transform:`translate(${Math.cos(a)*d}px,${Math.sin(a)*d+(n>30?140:18)}px) rotate(${Math.random()*500}deg) scale(.3)`,opacity:0}],{duration:650+Math.random()*(n>30?1100:300),easing:'cubic-bezier(.15,.7,.4,1)',fill:'forwards'});}
  setTimeout(()=>b.remove(),1900);
}
/* the tutorial walks through its steps by itself until someone touches it */
function teachNow(){
  const e=findEx(pageArg),n=e.cue.length;if(!e.fig||!Coach.now)return;
  if(teach.mode==='steps')Coach.set({goal:cueAt(teach.i,n),play:false});else Coach.set({goal:null,play:true,speed:teach.mode==='slow'?.45:1});
}
setInterval(()=>{if(page!=='how'||teach.mode!=='steps'||teach.hold||document.hidden)return;const n=findEx(pageArg).cue.length;if(n&&Date.now()-teach.at>3400){teach.i=(teach.i+1)%n;teach.at=Date.now();teachNow();$$('.steps button').forEach((b,i)=>b.classList.toggle('on',i===teach.i));}},200);
function open(name,arg=''){page=name;pageArg=arg;closeSheet();if(name==='how')teach={mode:'steps',i:0,at:Date.now()};if(name==='meal'&&tab==='today')foodDay=today();draw(false);}
function sheet(html){$('#sheet').innerHTML='<span class="grip"></span>'+html;$('#sheet').hidden=$('#veil').hidden=false;$('#sheet').scrollTop=0;document.body.style.overflow='hidden';}
function closeSheet(){$('#sheet').hidden=$('#veil').hidden=true;document.body.style.overflow=page?'hidden':'';}
let toastT;function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('on'),2400);}
let lastKey=today(),lastMoment='',lastMin=-1;
function tickNow(){                                             // once a second: only the moving numbers
  const n=moment(),c=$('#count'),c2=$('#count2'),name=nameOf(n.p,n.key);
  if(c)c.textContent=countdown(n.left);
  if(c2)c2.textContent=countdown(n.left);
  const id=n.p+n.key+n.kind,m=Math.floor(nowMin());
  if(today()!==lastKey){if(salahDay===lastKey)salahDay=today();if(foodDay===lastKey)foodDay=today();lastKey=today();syncAlerts();draw();}
  else if(id!==lastMoment&&lastMoment||m!==lastMin&&lastMin>=0){lastMoment=id;lastMin=m;const a=document.activeElement;if(!page&&$('#sheet').hidden&&!(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)))draw();}
  lastMoment=id;lastMin=m;
}
setInterval(()=>{tickNow();placeNow();},500);

/* ---------- what buttons do ---------- */
const ACT={};
const change=f=>{f();save();draw();};
Object.assign(ACT,{
  tab(x){if(!SCREENS[x])return;page=null;closeSheet();tab=x;salahDay=foodDay=today();bodyDay=dow(today());draw(false);},
  open(x){const [n,a]=x.split('|');open(n,a);},
  close(){const w=page;page=run&&w==='how'?'run':null;if(!page)run=wait=null;closeSheet();draw(false);if(w!=='run'&&w!=='welcome')$('#screen').classList.remove('enter');},
  past(){showPast=!showPast;draw();},bodyDay(x){bodyDay=+x;draw(false);$('#screen').classList.remove('enter');},soundOn(){change(()=>{S.sound=!S.sound;});beep(880);},
  turn(x){const [a,e]=x.split('|').map(Number);Coach.turn(a,e);},teach(x){teach={mode:x,i:0,at:Date.now()};draw();},stepTo(x){teach={mode:'steps',i:+x,at:Date.now(),hold:true};draw();},
  peek(id){wait=null;open('how',id);},
  shut:closeSheet,
  begin(){S.zone=$('#wzone').value;S.start=today();save();page=null;draw(false);if(native)native.askAlert();syncAlerts();},
  /* salah */
  logSalah(x){const [p,k]=x.split('|');if(k>today()||k===today()&&nowMin()<times(k)[p])return toast(`${nameOf(p,k)} has not started yet`);const now=(day(k).salah||{})[p];
    sheet(`<h2>${nameOf(p,k)}</h2><p class="soft">Azan ${full(times(k)[p])} · Iqama ${full(iqama(p,k))}</p><div class="pick" ${col('salah')}>${Object.entries(HOW).map(([v,[a,b]])=>`<button class="${now===v?'on':''}" data-do="setSalah" data-x="${p}|${k}|${v}"><span><b>${a}</b><br><span class="soft small">${b}</span></span></button>`).join('')}</div>${now?btn('Clear','setSalah',`${p}|${k}|`):''}`);},
  setSalah(x){const [p,k,v]=x.split('|');closeSheet();change(()=>{const d=edit(k);d.salah=d.salah||{};if(v)d.salah[p]=v;else delete d.salah[p];});if(native)native.buzz(20);},
  salahMove(x){salahDay=addDays(salahDay,+x);draw();},
  iqama(p){const v=S.iqama[p],fixed=typeof v==='string';sheet(`<h2>${NAMES[p]} iqama</h2><p class="soft">Follow your masjid’s board.</p><div class="seg" style="margin-top:14px"><button class="${fixed?'':'on'}" data-do="iqMode" data-x="${p}|a">After azan</button><button class="${fixed?'on':''}" data-do="iqMode" data-x="${p}|f">Fixed time</button></div>${fixed?`<label class="f">Time<input type="time" id="iqt" value="${v}"></label>${btn('Save','iqTime',p,'main')}`:`<div class="row" style="margin-top:10px"><span class="grow">Minutes after azan</span>${stepper('iqn',v,'iqStep',p)}</div>${btn('Done','iqDone','','main')}`}`);},
  iqMode(x){const [p,m]=x.split('|'),key=p==='jumuah'?'dhuhr':p,t=times()[key];S.iqama[p]=m==='f'?toHM(typeof S.iqama[p]==='number'?Math.round((t+S.iqama[p])/5)*5:toMin(S.iqama[p])):typeof S.iqama[p]==='string'?Math.max(0,Math.min(90,toMin(S.iqama[p])-t)):S.iqama[p];save();draw();ACT.iqama(p);},
  iqStep(x){const [p,d]=x.split('|');S.iqama[p]=Math.max(0,Math.min(90,S.iqama[p]+ +d));$('#iqn').textContent=S.iqama[p];save();},
  iqTime(p){const v=$('#iqt').value,t=times()[p==='jumuah'?'dhuhr':p];if(!v)return;if(toMin(v)<t)return toast(`That is before ${NAMES[p]} begins today`);S.iqama[p]=v;save();ACT.iqDone();},
  iqDone(){closeSheet();draw();syncAlerts();},
  /* today */
  block(id){if(id in MEAL_OF){foodDay=today();return ACT.ate(MEAL_OF[id]);}if(id==='sleep'||id==='wake')if(!(day(today()).done||{})[id]&&id==='wake')return ACT.sleep();if(id==='move'){const w=workout();if(!w.ex.length)return change(()=>{const d=edit();d.walked=!d.walked;});return ACT.train(today());}change(()=>{const d=edit();d.done=d.done||{};d.done[id]=!d.done[id];});if(native)native.buzz(20);},
  water(x){change(()=>{const d=edit();d.water=Math.max(0,Math.min(30,(d.water||0)+ +x));});},
  energy(x){change(()=>{edit().energy=+x;});},
  sleep(){const d=day(today()),y=S.bed;sheet(`<h2>Last night</h2><label class="f">Went to sleep<input type="time" id="bed" value="${d.bed||y}"></label><label class="f">Woke up<input type="time" id="up" value="${d.up||toHM(times().fajr-10)}"></label>${btn('Save','saveSleep','','main')}<p class="soft small" style="margin-top:12px">Aim for 7 hours or more, counting a short nap after Luhr if you need it.</p>`);},
  saveSleep(){const b=$('#bed').value,u=$('#up').value;if(!b||!u)return;closeSheet();change(()=>{const d=edit();d.bed=b;d.up=u;});},
  /* body */
  train(x){const [,n]=x.split('|');run={n:n??dow(today()),i:0,r:null};const l=runEx();if(!l.length)return ACT.tab('body');run.i=Math.max(0,l.findIndex(e=>setsOf(today(),e.id).length<e.s));wait=null;open('run');},
  walked(){change(()=>{const d=edit();d.walked=!d.walked;});},
  reps(x){const e=runEx()[run.i],n=$('#reps'),st=e.unit==='s'?5:1;run.r=Math.max(1,+n.textContent+ +x*st);n.textContent=run.r;$$('[data-do=setDone],[data-do=startSet]').forEach(b=>{b.dataset.x=run.r;});},
  startSet(x){beep(440,60,.05);wait={kind:'ready',v:+x,began:Date.now(),end:Date.now()+3000};draw();runTick();},
  setDone(x){logSet(+x);if(native)native.buzz(30);},
  stopSet(){const e=runEx()[run.i],w=wait;wait=null;if(!w||w.kind==='ready')return draw();const s=(Date.now()-w.began)/1000,v=w.kind==='hold'?Math.round(s):Math.min(w.v,Math.floor(s*1000/repMs(e)/(e.unit==='each'?2:1)));if(v>0)logSet(v);else draw();},
  more(){wait.end+=30000;runTick();},skip(){wait=null;draw();},
  oneMore(){const d=edit(),e=runEx()[run.i];logSet(d.sets[e.id][d.sets[e.id].length-1]);},
  nextEx(){run.i++;run.r=null;wait=null;if(run.i>=runEx().length){const l=runEx(),did=l.reduce((a,e)=>a+setsOf(today(),e.id).length,0);if(!did)return ACT.close();edit().trained=true;save();draw(false);for(const n of [523,659,784,1047])setTimeout(()=>beep(n,260),(n-523)*.9);return burst(innerWidth/2,innerHeight*.35,'body',70);}draw(false);},
  endRun(){run=null;tab='body';ACT.close();},
  editEx(x){const [n,i]=x.split('|'),e=exercise(plan('workouts')[n].ex[i]);sheet(`<h2>${esc(e.n)}</h2><div class="row"><span class="grow">Sets</span>${stepper('es',e.s,'exStep',x+'|s')}</div><div class="row"><span class="grow">${e.unit==='s'?'Seconds':'Reps'}</span>${stepper('er',e.r,'exStep',x+'|r')}</div><div class="two" style="margin-top:12px">${btn('Move up','exUp',x)}${btn(icon('trash-2')+'Remove','exDel',x,'bad')}</div>${btn('Done','shutDraw','','main')}`);},
  shutDraw(){closeSheet();draw();},
  exStep(x){const [n,i,f,d]=x.split('|'),w=own('workouts')[n],e=exercise(w.ex[i]);let o=w.ex[i];if(typeof o==='string')o=w.ex[i]={id:o};const st=f==='r'&&e.unit==='s'?5:1;o[f]=Math.max(1,Math.min(f==='s'?10:300,e[f]+d*st));save();$(f==='s'?'#es':'#er').textContent=o[f];},
  exUp(x){const [n,i]=x.split('|').map(Number);if(i>0)change(()=>{const l=own('workouts')[n].ex;[l[i-1],l[i]]=[l[i],l[i-1]];});closeSheet();},
  exDel(x){const [n,i]=x.split('|');closeSheet();change(()=>{own('workouts')[n].ex.splice(i,1);});},
  addEx(n){const have=plan('workouts')[n].ex.map(x=>x.id||x);sheet(`<h2>Add an exercise</h2><label class="f">Your own<input id="exn" maxlength="40" placeholder="Name, such as Pull-up"></label><div class="two" style="margin-top:10px">${btn('Add, count reps','exOwn',n+'|')}${btn('Add, count seconds','exOwn',n+'|s')}</div><h3 style="margin-top:20px">Or pick one</h3><div class="list">${Object.entries(EXERCISES).filter(([id])=>!have.includes(id)).map(([id,e])=>`<button class="row" data-do="exPick" data-x="${n}|${id}"><span class="thumb" ${col('body')}><img data-shot="${id}" alt=""></span><span class="grow"><b>${e.n}</b><br><span class="soft small">${e.mus}</span></span>${icon('plus')}</button>`).join('')}</div>`);Coach.thumbs(Object.keys(EXERCISES));},
  exPick(x){const [n,id]=x.split('|');closeSheet();change(()=>{own('workouts')[n].ex.push(id);});},
  exOwn(x){const [n,u]=x.split('|'),v=$('#exn').value.trim();if(!v)return toast('Give it a name first');closeSheet();change(()=>{own('workouts')[n].ex.push({id:'my'+Date.now(),n:v,s:3,r:u?30:10,unit:u||undefined});});},
  editDay(n){const w=plan('workouts')[n];sheet(`<h2>${DAYS[n]}</h2><label class="f">Name<input id="dn" maxlength="30" value="${esc(w.n)}"></label><label class="f">Minutes of walking, if there are no exercises<input id="dw" type="number" inputmode="numeric" min="0" max="180" value="${w.walk||0}"></label>${btn('Save','saveDay',n,'main')}${S.plan.workouts?btn('Go back to the original workouts','resetPlan','workouts'):''}`);},
  saveDay(n){const v=$('#dn').value.trim(),m=+$('#dw').value||0;closeSheet();change(()=>{const w=own('workouts')[n];w.n=v||w.n;w.walk=Math.max(0,Math.min(180,m));});},
  measure(){const l=f=>{const a=latest(f).pop();return a?a[1]:'';};sheet(`<h2>Measurements</h2><p class="soft">Same time of day each week, before breakfast.</p><label class="f">Weight in kg<input id="mw" type="number" inputmode="decimal" step="0.1" min="25" max="250" value="${l('weight')}"></label><label class="f">Waist in cm, if you like<input id="mc" type="number" inputmode="decimal" step="0.5" min="40" max="200" value="${l('waist')}"></label>${btn('Save','saveMeasure','','main')}`);},
  saveMeasure(){const w=parseFloat($('#mw').value),c=parseFloat($('#mc').value);if(w&&(w<25||w>250)||c&&(c<40||c>200))return toast('Please check that number');if(!w&&!c)return;closeSheet();change(()=>{const d=edit();if(w)d.weight=w;if(c)d.waist=c;});},
  /* food */
  foodDay(x){foodDay=x;draw();},
  ate(i){change(()=>{const d=edit(foodDay);d.ate=d.ate||{};d.ate[i]=!d.ate[i];});if(native)native.buzz(20);},
  extra(x){change(()=>{const d=edit(foodDay);d.extra=+x?(d.extra||0)+ +x:0;});},
  editMeal(i){const m=meals(foodDay)[i];sheet(`<h2>${SLOTS[i]}, every ${DAYS[dow(foodDay)]}</h2><label class="f">Meal<input id="mt" maxlength="80" value="${esc(m.t)}"></label><label class="f">Protein in grams, roughly<input id="mp" type="number" inputmode="numeric" min="0" max="150" value="${m.p}"></label><label class="f">Note<input id="md" maxlength="160" value="${esc(m.d||'')}"></label>${btn('Save','saveMeal',i,'main')}${S.plan.meals?btn('Go back to the original meals','resetPlan','meals'):''}`);},
  saveMeal(i){const t=$('#mt').value.trim(),p=Math.max(0,Math.min(150,Math.round(+$('#mp').value||0))),d=$('#md').value.trim();if(!t)return toast('Write what the meal is');closeSheet();change(()=>{own('meals')[dow(foodDay)][i]={t,p,d};});},
  shop(x){change(()=>{S.shop[x]=!S.shop[x];});},shopClear(){change(()=>{S.shop={};});},
  resetPlan(k){closeSheet();change(()=>{delete S.plan[k];});toast('The original plan is back');syncAlerts();},
  /* learn */
  learnTab(x){learnTab=x;draw(false);},
  cards(kind){const d=deck(kind);cards={kind,list:d.due.concat(d.fresh),i:0,open:false,knew:0,seen:0};open('cards');},
  five(){const l=words().filter(w=>!S.srs[w.id]).slice(0,5);if(!l.length)return toast('You have met every word here. Add your own.');cards={kind:'words',list:l,i:0,open:false,knew:0,seen:0};open('cards');},
  flip(){if(cards.open)return;cards.open=true;draw();},
  grade(x){const c=cards.list[cards.i];if(!cards.again||!cards.again.has(c.id)){answer(c,x==='1');cards.seen++;if(x==='1')cards.knew++;}if(x!=='1'){(cards.again=cards.again||new Set()).add(c.id);if(cards.list.filter(w=>w.id===c.id).length<3)cards.list.push(c);}cards.i++;cards.open=false;draw(false);},
  say(t){if(native)native.speak(t.replace(/—/g,'،'));},
  word(id){const w=words().find(x=>x.id===id),s=S.srs[id];sheet(`<div style="text-align:center"><div style="font-size:42px;font-weight:700">${ar(w.ar)}</div><p class="soft">${esc(w.tr)}</p><h2 style="margin-top:6px">${esc(w.en)}</h2>${w.ex?`<div style="font-size:23px;margin-top:14px">${ar(w.ex)}</div><p class="soft">${esc(w.exEn)}</p>`:''}<p class="soft small" style="margin-top:12px">${s?`Next review: ${s.due<=today()?'today':dateText(s.due)}`:'Not learned yet'}</p></div>${native?btn(icon('volume-2')+'Listen','say',w.ar):''}${S.mine.includes(w)?btn(icon('trash-2')+'Delete my word','delWord',id,'bad'):''}${btn('Close','shut')}`);},
  delWord(id){closeSheet();change(()=>{S.mine=S.mine.filter(w=>w.id!==id);delete S.srs[id];});},
  addWord(){sheet(`<h2>Add my word</h2><label class="f">Arabic<input id="aw" lang="ar" dir="rtl" maxlength="60"></label><label class="f">Meaning<input id="ae" maxlength="80"></label><label class="f">How it sounds, if you like<input id="at" maxlength="80"></label>${btn('Add','saveWord','','main')}`);},
  saveWord(){const a=$('#aw').value.trim(),e=$('#ae').value.trim();if(!a||!e)return toast('Write the Arabic and the meaning');const t=$('#at').value.trim();closeSheet();change(()=>{S.mine.push({id:'m:'+Date.now(),topic:'My words',ar:a,en:e,tr:t});});toast('Added to My words');},
  frames(){open('frames');},frameW(x){frame.w=+x;draw();},frameNext(){frame={i:(frame.i+1)%FRAMES.length,w:0};draw();},
  saveSent(x){change(()=>{S.sentences.push(x);});toast('Saved');},
  saveMine(){const v=$('#mine').value.trim();if(!v)return toast('Write a sentence first');change(()=>{S.sentences.push(v.slice(0,300));});toast('Saved under My sentences');},
  delSent(i){change(()=>{S.sentences.splice(+i,1);});},
  lesson(x){change(()=>{S.lessons[x]=!S.lessons[x];if(S.lessons[x])edit().lesson=true;});},
  /* schedule */
  editBlock(id){const b=plan('blocks').find(x=>x.id===id)||{id:'',n:'',k:'work',at:'10:00',m:30},v=b.at?'clock':b.i!=null?b.a+'|i':b.a+'|o',n=b.at?0:b.i!=null?b.i:b.o;
    sheet(`<h2>${id?'Change this part':'Add to your day'}</h2><label class="f">Name<input id="bn" maxlength="50" value="${esc(b.n)}"></label><label class="f">When<select id="bw"><option value="clock">At a clock time</option>${['fajr','sunrise','dhuhr','asr','maghrib','isha'].map(p=>`<option value="${p}|o" ${v===p+'|o'?'selected':''}>${NAMES[p]}${p==='sunrise'?'':' azan'}, before or after</option>${p==='sunrise'?'':`<option value="${p}|i" ${v===p+'|i'?'selected':''}>${NAMES[p]} iqama, after</option>`}`).join('')}</select></label><div id="bc"><label class="f">Time<input type="time" id="bt" value="${b.at||'10:00'}"></label></div><div id="bo"><label class="f">Minutes (use − for before)<input type="number" id="bm0" min="-240" max="240" value="${n}"></label></div><label class="f">How many minutes long<input type="number" inputmode="numeric" id="bm" min="0" max="600" value="${b.m}"></label><label class="f">Kind<select id="bk">${[['salah','Worship'],['body','Body'],['food','Food'],['learn','Study'],['work','Work'],['family','Family and free time'],['sleep','Sleep']].map(([a,c])=>`<option value="${a}" ${b.k===a?'selected':''}>${c}</option>`).join('')}</select></label>${btn('Save','saveBlock',b.id,'main')}${id?btn(icon('trash-2')+'Remove','delBlock',id,'bad'):''}`);
    const f=()=>{const c=$('#bw').value==='clock';$('#bc').hidden=!c;$('#bo').hidden=c;};$('#bw').onchange=f;f();},
  saveBlock(id){const n=$('#bn').value.trim();if(!n)return toast('Give it a name first');const w=$('#bw').value,b={id:id||'b'+Date.now(),n,k:$('#bk').value,m:Math.max(0,Math.min(600,+$('#bm').value||0))};
    if(w==='clock'){if(!$('#bt').value)return toast('Choose a time');b.at=$('#bt').value;}else{const [a,t]=w.split('|');b.a=a;b[t]=Math.max(-240,Math.min(240,+$('#bm0').value||0));}
    closeSheet();change(()=>{const l=own('blocks'),i=l.findIndex(x=>x.id===b.id);if(i<0)l.push(b);else l[i]=b;});syncAlerts();},
  delBlock(id){closeSheet();change(()=>{const l=own('blocks');l.splice(l.findIndex(x=>x.id===id),1);});syncAlerts();},
  /* settings */
  zone(){sheet(`<h2>Your area</h2><div class="pick" ${col('salah')}>${table().zones.map(z=>`<button class="${z.id===S.zone?'on':''}" data-do="setZone" data-x="${z.id}">${esc(z.districts)}</button>`).join('')}</div>`);},
  setZone(x){closeSheet();change(()=>{S.zone=x;});syncAlerts();},
  asr(){change(()=>{S.asr=S.asr==='hanafi'?'shafi':'hanafi';});syncAlerts();},
  hijri(){sheet(`<h2>Hijri date</h2><p class="soft">Match it to ACJU’s moon-sighting announcement.</p><div class="pick" ${col('salah')}>${[-3,-2,-1,0,1].map(o=>{const s=S.hijri;S.hijri=o;const t=hijri(today());S.hijri=s;return `<button class="${o===s?'on':''}" data-do="setHijri" data-x="${o}">${t}</button>`;}).join('')}</div>`);},
  setHijri(x){closeSheet();change(()=>{S.hijri=+x;});},
  setN(x){const [k,d]=x.split('|');S[k]=Math.max(k==='water'?4:0,Math.min(k==='water'?16:50,S[k]+ +d));save();draw();},
  theme(x){change(()=>{S.theme=x;});},
  askAlert(){if(native)native.askAlert();},battery(){if(native)native.battery();},
  fetchTimes(){if(!native)return toast('The app checks this on the phone');toast('Asking for a newer timetable');native.fetchTimes();},
  backup(){const t=JSON.stringify(S);if(native)return native.save('qawmah-'+today()+'.json',t);
    (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>toast('Copied. Paste it into a note to keep it.')).catch(()=>sheet(`<h2>Your copy</h2><label class="f">Select all of it and copy<textarea readonly>${esc(t)}</textarea></label>${btn('Close','shut')}`));},
  restore(){sheet(`<h2>Restore a copy</h2><p class="soft">This replaces what is here now.</p><label class="f">Paste your copy<textarea id="paste"></textarea></label>${btn('Restore the pasted copy','pasted','','main')}${btn('Choose a file','file')}`);},
  pasted(){const t=$('#paste').value.trim();if(!t)return toast('Paste your copy first');closeSheet();restored(t);},
  file(){closeSheet();if(native)return native.load();const i=document.createElement('input');i.type='file';i.accept='.json';i.onchange=async()=>restored(await i.files[0].text());i.click();}
});
for(const k of ['azan','iqama','day'])ACT['alert:'+k]=()=>{change(()=>{S.alerts[k]=!S.alerts[k];});syncAlerts();};

document.addEventListener('click',e=>{
  if(e.target.id==='veil')return closeSheet();
  const s=e.target.closest('summary');if(s){const d=s.parentNode;if(d.dataset.topic){e.preventDefault();topicOpen=topicOpen===d.dataset.topic?'':d.dataset.topic;draw();}return;}
  const b=e.target.closest('[data-do]');if(!b)return;const r=b.getBoundingClientRect(),was=b.getAttribute('aria-pressed');ACT[b.dataset.do](b.dataset.x||'');
  if(b.dataset.do==='setSalah'&&!/missed|\|$/.test(b.dataset.x))burst(r.left+r.width/2,r.top,'salah',18);else if(was==='false'&&b.classList.contains('hit')&&b.dataset.do!=='logSalah'||b.dataset.do==='ate'&&!was||b.dataset.do==='water'&&b.dataset.x==='1')burst(r.left+r.width/2,r.top+r.height/2,b.dataset.do==='water'?'care':'food',12);
});
document.addEventListener('input',e=>{if(e.target.id==='find'){find=e.target.value;const y=scrollY,box=document.createElement('div');box.innerHTML=arabicPart();$('#hits').replaceWith(box.querySelector('#hits'));scrollTo(0,y);}});
document.addEventListener('change',e=>{if(e.target.id==='start'&&e.target.value&&e.target.value<=today())change(()=>{S.start=e.target.value;});});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){draw();syncAlerts();}});
let barTop=true;addEventListener('scroll',()=>{const t=scrollY<200;if(t!==barTop&&native&&S.theme==='light'&&tab==='today'&&!page)native.bars('#EEF2F6',t,false);barTop=t;},{passive:true});
/* pull a sheet down to close it */
{const h=$('#sheet');let y0=null;h.addEventListener('touchstart',e=>{y0=h.scrollTop<=0?e.touches[0].clientY:null;},{passive:true});h.addEventListener('touchmove',e=>{if(y0==null)return;const d=e.touches[0].clientY-y0;h.style.transform=d>0?`translateY(${d}px)`:'';},{passive:true});h.addEventListener('touchend',e=>{if(y0==null)return;const d=e.changedTouches[0].clientY-y0;h.style.transform='';if(d>110)closeSheet();y0=null;});}

/* ---------- called from Android ---------- */
window.insets=(t,b)=>{document.documentElement.style.setProperty('--top',t+'px');document.documentElement.style.setProperty('--bottom',b+'px');};
window.appBack=()=>{if(!$('#sheet').hidden){closeSheet();return true;}if(page&&page!=='welcome'){ACT.close();return true;}if(tab!=='today'){ACT.tab('today');return true;}return false;};
window.alertsChanged=()=>{syncAlerts();draw();};
window.noVoice=()=>toast('This phone has no Arabic voice yet. Add one in the phone’s text-to-speech settings.');
window.newTimes=t=>{let n=null;try{n=JSON.parse(t);}catch(e){}if(!n)return toast('Could not check now. The saved ACJU times still work.');if(!goodTable(n))return toast('That timetable looked wrong, so it was not used.');if(n.checked<=table().checked)return toast('You have the newest timetable');S.times=n;save();draw();syncAlerts();toast('ACJU timetable updated');};
window.quietTimes=t=>{try{const n=JSON.parse(t);if(goodTable(n)&&n.checked>table().checked){S.times=n;save();draw();syncAlerts();}}catch(e){}};
window.restored=t=>{try{const n=JSON.parse(t);if(n.v!==1||typeof n.days!=='object')throw 0;if(n.times&&!goodTable(n.times))n.times=null;S=Object.assign(FRESH(),n);save();page=null;draw(false);syncAlerts();toast('Your data is back');}catch(e){toast('That file is not a Qawmah copy');}};

/* newer data came from the person's account */
window.arrived=()=>{if(S.start&&page==='welcome'){page=null;return draw(false);}const a=document.activeElement;if(!run&&$('#sheet').hidden&&!(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)))draw();};

if(!S.start)page='welcome';
draw(false);syncAlerts();Sync.start();
