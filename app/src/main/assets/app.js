/* The screens. Each one is a function that returns HTML; draw() puts the current one on the page.
   A button says what it does with data-do="name" and data-x="value", and ACT[name](value) runs it. */
const $=q=>document.querySelector(q);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const icon=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;
const ar=(t,cls='')=>`<span lang="ar" dir="rtl" class="${cls}">${esc(t)}</span>`;
const col=k=>`style="--c:var(--${k})"`;
const btn=(label,act,x='',cls='')=>`<button class="btn ${cls}" data-do="${act}" data-x="${esc(x)}">${label}</button>`;
const tick=(on,act,x,c,label,half)=>`<button class="hit" data-do="${act}" data-x="${esc(x)}" aria-label="${esc(label)}" aria-pressed="${!!on}" ${col(c)}><span class="tick ${on?'on':half?'half':''}">${icon('check')}</span></button>`;
const stepper=(id,v,act,x='')=>`<div class="step"><button data-do="${act}" data-x="${esc(x)}|-1" aria-label="Less">${icon('minus')}</button><output id="${id}">${v}</output><button data-do="${act}" data-x="${esc(x)}|1" aria-label="More">${icon('plus')}</button></div>`;
const head=(title,...b)=>`<header class="top"><h1>${title}</h1>${b.join('')}</header>`;
const round=(i,act,x,label)=>`<button class="round" data-do="${act}" data-x="${esc(x||'')}" aria-label="${label}">${icon(i)}</button>`;
const TABS=[['today','sun','Today','care'],['salah','sunrise','Salah','salah'],['body','dumbbell','Body','body'],['food','utensils','Food','food'],['learn','graduation-cap','Learn','learn']];
const HOW={jamaah:['In jamaah','Prayed with the congregation'],alone:['On time','Prayed on my own, in its time'],late:['Late','Prayed after its time'],missed:['Not prayed','To make up']};

let tab='today',page=null,salahDay=today(),foodDay=today(),learnTab='arabic',find='',topicOpen='';

/* ---------- Today ---------- */
function skyName(){const t=times(),m=nowMin();return m<t.fajr||m>=t.isha?'night':m<t.sunrise?'fajr':m<t.asr?'day':m<t.maghrib-20?'asr':'maghrib';}
function arc(){                                                  // the sun's path today, with the prayers on it
  const t=times(),m=nowMin(),a=t.fajr-50,b=t.isha+50,W=360,base=104,X=v=>(v-a)/(b-a)*W;
  const Y=v=>base-Math.sin((v-t.sunrise)/(t.maghrib-t.sunrise)*Math.PI)*76*(v<t.sunrise||v>t.maghrib?.8:1);
  let d='';for(let v=a;v<=b;v+=8)d+=(d?'L':'M')+X(v).toFixed(1)+' '+Y(v).toFixed(1);
  const up=m>=t.sunrise&&m<=t.maghrib,dark=m<a||m>b;
  const dots=PRAYERS.map(p=>`<circle cx="${X(t[p]).toFixed(1)}" cy="${Y(t[p]).toFixed(1)}" r="4.5" fill="#fff" opacity="${m>=t[p]?1:.6}"/>`).join('');
  const body=dark?`<path transform="translate(292 8) scale(1.5)" d="M20 14A9 9 0 1 1 10 3a7 7 0 0 0 10 11Z" fill="#F4E9C8"/>`:`<g><circle cx="${X(m)}" cy="${Y(m)}" r="19" fill="#FFD98A" opacity="${up?.25:.12}"/><circle cx="${X(m)}" cy="${Y(m)}" r="11" fill="${up?'#FFE3A3':'#E9A06B'}"/></g>`;
  return `<svg class="arc" viewBox="0 0 ${W} 134" role="img" aria-label="The sun's path today"><path d="M0 ${base}H${W}" stroke="#fff" opacity=".3"/><path d="${d}" fill="none" stroke="#fff" stroke-width="2" opacity=".5" stroke-dasharray="1 6" stroke-linecap="round"/>${dots}${body}</svg>`;
}
const countdown=m=>{const s=Math.max(0,Math.ceil(m*60)),h=Math.floor(s/3600),p=n=>String(n).padStart(2,'0');return h?`${h}:${p(Math.floor(s/60)%60)}:${p(s%60)}`:`${Math.floor(s/60)}:${p(s%60)}`;};
function sky(){
  const n=moment(),k=today(),t=times(),log=day(k).salah||{},name=nameOf(n.p,n.key);
  return `<section class="sky ${skyName()}"><div class="bar1"><div class="grow"><b>${dateText(k)}</b><br><span class="small">${hijri(k)}, expected</span></div>${round('chart-column','open','progress','Progress')}${round('settings','open','settings','Settings')}</div>
  <p class="what">${n.kind==='iqama'?`${name} iqama in`:`${name} in`}</p><div class="count" id="count">${countdown(n.left)}</div>
  <p class="then">${n.kind==='iqama'?`Iqama at ${full(n.at)}`:`Azan ${full(n.at)} · Iqama ${full(iqama(n.p,n.key))}`}</p>${arc()}
  <div class="five">${PRAYERS.map(p=>`<button data-do="logSalah" data-x="${p}|${k}" class="${n.p===p&&n.key===k?'on':''}" aria-label="${nameOf(p,k)} ${full(t[p])}${log[p]?', '+HOW[log[p]][0]:''}">${nameOf(p,k)}<b>${clock(t[p])}</b><span class="mark">${log[p]?icon(log[p]==='missed'?'x':'check'):''}</span></button>`).join('')}</div></section>`;
}
const ring=(v,i)=>`<span class="ring"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="22"/>${v>0?`<circle cx="26" cy="26" r="22" stroke-dasharray="138.2" stroke-dashoffset="${138.2*(1-v)}"/>`:''}</svg>${icon(i)}</span>`;
function todayScreen(){
  const k=today(),d=day(k),r=scores(k),m=nowMin(),t=times(),log=d.salah||{};
  const items=blocks(k).map(b=>({...b,end:b.start+Math.max(b.m,15)})).concat(PRAYERS.map(p=>({pray:p,n:nameOf(p,k),k:'salah',start:t[p],end:iqama(p)+10}))).sort((a,b)=>a.start-b.start);
  let now=-1;items.forEach((b,i)=>{if(m>=b.start&&m<b.end)now=i;});
  const hours=sleepHours(d);
  return sky()+`<div class="pad"><div class="sec"><h2>Week ${weekNo()} of 12</h2><span class="soft num">${Math.round(total(k)*100)}% of today</span></div>
  <div class="card"><div class="today5">${[['salah','sunrise','Salah','salah'],['body','dumbbell','Body','body'],['food','utensils','Food','food'],['learn','graduation-cap','Learn','learn'],['care','bed','Rest','care']].map(([key,i,n,c])=>`<button data-do="${key==='care'?'sleep':'tab'}" data-x="${key}" ${col(c)}>${ring(r[key]??0,i)}${key==='body'&&r.body==null?'Rest day':n}</button>`).join('')}</div>
  <p class="soft" style="margin-top:14px">${FOCUS[weekNo()-1]}</p></div>
  <div class="sec"><h2>Your day</h2><button data-do="open" data-x="schedule">Edit</button></div>
  <div class="card list line">${items.map((b,i)=>{
    const past=b.end<m,c=b.k,extra=b.pray?`Iqama ${clock(iqama(b.pray))}`:b.m?`${b.m} min`:'';
    const on=b.pray?log[b.pray]&&log[b.pray]!=='missed':b.id==='move'?moved(k):(d.done||{})[b.id];
    const go={move:'tab|body',arabic:'tab|learn',code:'coding|',bfast:'tab|food',lunch:'tab|food',dinner:'tab|food',snack:'tab|food',sleep:'sleep|'}[b.id]||'';
    const [a,x]=b.pray?['logSalah',b.pray+'|'+k]:go?go.split('|'):['block',b.id];
    return `<div class="row ${past?'past':''} ${i===now?'now':''} ${b.pray?'pray':''}" ${col(c)}><span class="t">${clock(b.start)}<br>${ampm(b.start)}</span><span class="dot"></span><button class="grow" data-do="${a}" data-x="${x}"><span class="n">${esc(b.n)}</span><br><span class="soft small">${i===now?'Now · ':''}${extra}</span></button>${tick(on,b.pray?'logSalah':'block',b.pray?b.pray+'|'+k:b.id,c,b.n)}</div>`;}).join('')}</div>
  <div class="sec"><h2>Water</h2><span class="soft num">${d.water||0} of ${S.water} glasses</span></div>
  <div class="card"><div class="drops">${Array.from({length:S.water},(_,i)=>`<i class="${i<(d.water||0)?'on':''}"></i>`).join('')}</div><div class="two" style="margin-top:12px">${btn('Undo','water','-1')}<button class="btn main" ${col('care')} data-do="water" data-x="1">${icon('droplet')} Drank one</button></div></div>
  <div class="sec"><h2>Sleep and energy</h2></div>
  <div class="card list"><button class="row" data-do="sleep">${icon('moon')}<span class="grow">Last night<br><span class="soft small">${hours?`${full(toMin(d.bed))} to ${full(toMin(d.up))}`:'Tap to add'}</span></span><b class="num">${hours?`${Math.floor(hours)} h ${Math.round(hours%1*60)} m`:''}</b></button>
  <div class="row">${icon('smile')}<span class="grow">Energy</span><div style="display:flex;gap:5px">${[1,2,3,4,5].map(n=>`<button class="chip" style="--c:var(--care);padding:6px 0;width:38px" data-do="energy" data-x="${n}" aria-label="Energy ${n} of 5" aria-pressed="${d.energy===n}">${n}</button>`.replace('"chip"',d.energy===n?'"chip on"':'"chip"')).join('')}</div></div></div></div>`;
}

/* ---------- Salah ---------- */
function salahScreen(){
  const k=salahDay,t=times(k),log=day(k).salah||{},n=moment(),is=k===today();
  const rows=['fajr','sunrise','dhuhr','asr','maghrib','isha'];
  return head('Salah',round('compass','open','qibla','Qibla'),round('settings','open','settings','Settings'))+`<div class="pad">
  <div class="card row" style="padding:8px"><button class="round" data-do="salahMove" data-x="-1" aria-label="Day before">${icon('chevron-left')}</button><div class="grow" style="text-align:center"><b>${is?'Today, ':''}${dateText(k,{weekday:is?undefined:'long',day:'numeric',month:'long'})}</b><br><span class="soft small">${hijri(k)}, expected</span></div><button class="round" data-do="salahMove" data-x="1" aria-label="Day after">${icon('chevron-right')}</button></div>
  <div class="card list salah">${rows.map(p=>p==='sunrise'?`<div class="row" style="min-height:48px"><span class="grow soft">Sunrise, Fajr ends</span><span class="soft num">${full(t.sunrise)}</span></div>`:
    `<div class="row ${is&&n.p===p&&n.key===k?'next':''}" ${col('salah')}>${k>today()?'':tick(log[p]&&log[p]!=='missed','logSalah',p+'|'+k,'salah',nameOf(p,k),log[p]==='missed')}<button class="grow" data-do="logSalah" data-x="${p}|${k}"><h3>${nameOf(p,k)}</h3><span class="soft small">${log[p]?HOW[log[p]][0]:is&&n.p===p&&n.key===k?'<span id="count2"></span>':''}</span></button><button data-do="iqama" data-x="${isJumuah(p,k)?'jumuah':p}"><div class="at">${full(t[p])}</div><div class="soft small num" style="text-align:right">Iqama ${full(iqama(p,k))}</div></button></div>`).join('')}</div>
  <p class="soft small" style="margin:12px 4px">ACJU times for ${esc(zone().districts)}. Iqama is set by each masjid: tap a time to match yours.</p>
  <button class="card row" style="padding:14px 16px;margin-top:4px" data-do="open" data-x="qibla"><span  style="--c:var(--salah);color:var(--salah)">${icon('compass')}</span><span class="grow"><b>Qibla</b><br><span class="soft small">${Math.round(qibla())}° from north, towards the west-north-west</span></span>${icon('chevron-right')}</button>
  <div class="sec"><h2>This week</h2><span class="soft">${streak()} ${streak()===1?'day':'days'} with all five</span></div>
  <div class="card"><div style="display:grid;grid-template-columns:auto repeat(7,1fr);gap:7px 6px;align-items:center;text-align:center">
  <span></span>${Array.from({length:7},(_,i)=>`<span class="soft small">${dateText(addDays(today(),i-6),{weekday:'narrow'})}</span>`).join('')}
  ${PRAYERS.map(p=>`<span class="small" style="text-align:left;padding-right:6px">${NAMES[p]}</span>`+Array.from({length:7},(_,i)=>{const s=(day(addDays(today(),i-6)).salah||{})[p];return `<i title="${s?HOW[s][0]:'Nothing yet'}" style="height:24px;border-radius:7px;background:${s==='jamaah'?'var(--salah)':s==='alone'?'color-mix(in srgb,var(--salah) 62%,var(--fill))':s==='late'?'color-mix(in srgb,var(--salah) 28%,var(--fill))':'var(--fill)'};${s==='missed'?'border:2px dashed var(--body)':''}"></i>`;}).join('')).join('')}</div>
  <p class="soft small" style="margin-top:12px">Darkest is jamaah, then on time, then late. A dashed box is one to make up.</p></div></div>`;
}

/* ---------- Body ---------- */
const DAYS=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const setsOf=(k,id)=>((day(k).sets||{})[id]||[]);
function latest(field){return Object.keys(S.days).sort().filter(k=>S.days[k][field]).map(k=>[k,S.days[k][field]]);}
function chart(points,c,unit){
  if(points.length<2)return `<p class="soft small">${points.length?'Add another in a few days to see a line here.':'Nothing yet.'}</p>`;
  const p=points.slice(-20),v=p.map(x=>x[1]),lo=Math.min(...v)-.5,hi=Math.max(...v)+.5,t0=Date.parse(p[0][0]),t1=Date.parse(p[p.length-1][0]);
  const xy=p.map(([k,y])=>[8+(Date.parse(k)-t0)/(t1-t0||1)*304,8+(hi-y)/(hi-lo)*74]);
  return `<svg viewBox="0 0 320 92" style="width:100%;display:block" role="img" aria-label="From ${v[0]} to ${v[v.length-1]} ${unit}"><path d="M8 84H312" stroke="var(--line)"/><polyline points="${xy.map(q=>q.join()).join(' ')}" fill="none" stroke="var(--${c})" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>${xy.map(q=>`<circle cx="${q[0]}" cy="${q[1]}" r="4" fill="var(--${c})"/>`).join('')}</svg><div class="soft small num" style="display:flex;justify-content:space-between"><span>${dateText(p[0][0],{day:'numeric',month:'short'})}: ${v[0]} ${unit}</span><span>${dateText(p[p.length-1][0],{day:'numeric',month:'short'})}: ${v[v.length-1]} ${unit}</span></div>`;
}
function bodyScreen(){
  const k=today(),w=workout(k),d=day(k),ex=w.ex.map(x=>exercise(x)),did=ex.reduce((a,e)=>a+Math.min(e.s,setsOf(k,e.id).length),0),all=ex.reduce((a,e)=>a+e.s,0);
  const we=latest('weight'),wa=latest('waist');
  return head('Body',round('ruler','measure','','Add weight or waist'))+`<div class="pad"><p class="soft" style="margin:-6px 0 14px">${PHASES[phase()]}</p>
  <div class="card" ${col('body')}><div class="row" style="padding:0;min-height:0"><div class="grow"><span class="soft">Today</span><h2>${esc(w.n)}</h2></div>${ex.length?`<b class="num">${did} of ${all} sets</b>`:''}</div>
  ${ex.length?`<div class="bar" style="margin:12px 0"><i style="width:${all?did/all*100:0}%"></i></div>${d.trained?`<p style="margin-bottom:12px">Finished. Eat some protein and rest.</p>`:''}${btn(icon('play')+(did&&!d.trained?'Continue':d.trained?'Do it again':'Start workout'),'train',k,'main')}`:
   w.walk?`<p style="margin:8px 0 14px">${w.walk} minutes at a pace where you can still talk. After Fajr or before Maghrib is coolest.</p>${btn(d.walked?icon('check')+'Walked':icon('footprints')+'I walked','walked','',d.walked?'':'main')}`:
   `<p style="margin-top:8px">Muscle grows while you rest. Stretch, sleep early and eat well.</p>`}</div>
  <div class="sec"><h2>Your week</h2></div><div class="card list">${[1,2,3,4,5,6,0].map(n=>{const x=plan('workouts')[n];return `<button class="row" data-do="open" data-x="workout|${n}">${x.ex.length?`<span class="thumb" ${col('body')}>${figure((exercise(x.ex[0])).fig||'squat',false)}</span>`:`<span class="thumb" style="display:grid;place-items:center;height:60px">${icon(x.walk?'footprints':'moon')}</span>`}<span class="grow"><b>${esc(x.n)}</b><br><span class="soft small">${DAYS[n]}${x.ex.length?` · ${x.ex.length} exercises`:x.walk?` · ${x.walk} min`:''}</span></span>${icon('chevron-right')}</button>`;}).join('')}</div>
  <div class="sec"><h2>Weight</h2><button data-do="measure">Add</button></div><div class="card">${chart(we,'body','kg')}</div>
  <div class="sec"><h2>Waist</h2><button data-do="measure">Add</button></div><div class="card">${chart(wa,'body','cm')}<p class="soft small" style="margin-top:10px">For abs, waist tells you more than weight. Measure at your navel once a week.</p></div></div>`;
}
const PAGES={};
PAGES.workout=n=>{
  const w=plan('workouts')[n];
  return head(esc(w.n),round('x','close','','Close'))+`<div class="pad" ${col('body')}><p class="soft" style="margin:-6px 0 14px">${DAYS[n]} · ${PHASES[phase()]}</p>
  ${w.ex.length?`<div class="card list">${w.ex.map((x,i)=>{const e=exercise(x);return `<div class="row"><button class="thumb" data-do="how" data-x="${e.id}" aria-label="How to do it">${figure(e.fig||'squat',false)}</button><button class="grow" data-do="editEx" data-x="${n}|${i}"><b>${esc(e.n)}</b><br><span class="soft small num">${amount(e)}</span></button><button class="hit" data-do="editEx" data-x="${n}|${i}" aria-label="Change">${icon('pencil')}</button></div>`;}).join('')}</div>`:''}
  <div style="margin-top:14px;display:grid;gap:10px">${btn(icon('plus')+'Add an exercise','addEx',n)}${btn(icon('pencil')+'Rename or set a walk','editDay',n)}${w.ex.length?btn(icon('play')+'Do this one today','train',today()+'|'+n,'main'):''}</div></div>`;
};
/* the workout itself */
let run=null,wait=null;                                        // run: which workout and exercise. wait: a running timer
function runEx(){const w=plan('workouts')[run.n];return w.ex.map(x=>exercise(x));}
PAGES.run=()=>{
  const list=runEx(),e=list[run.i],k=today();
  if(!e)return `<div class="pad" style="--c:var(--body);flex:1;display:grid;place-content:center;text-align:center;gap:12px;padding-top:80px" ><h1>Workout finished</h1><p class="soft">${list.reduce((a,x)=>a+setsOf(k,x.id).length,0)} sets today. That is one more brick in the wall.</p>${btn('Done','endRun','','main')}</div>`;
  const done=setsOf(k,e.id),n=done.length,over=n>=e.s,hold=e.unit==='s';
  const before=Object.keys(S.days).sort().reverse().find(x=>x<k&&setsOf(x,e.id).length),goal=run.r??(over?e.r:done[n-1]||e.r);
  return `<header class="top"><div class="grow"><span class="soft">${run.i+1} of ${list.length}</span><h2>${esc(e.n)}</h2></div>${round('info','how',e.id,'How to do it')}${round('x','close','','Close')}</header>
  <div class="pad" style="--c:var(--body);flex:1;display:flex;flex-direction:column;gap:14px" ><div class="card">${e.fig?figure(e.fig):`<div style="height:120px;display:grid;place-items:center">${icon('dumbbell')}</div>`}<p class="soft" style="text-align:center">${esc(e.cue[Math.min(n,e.cue.length-1)]||e.mus)}</p></div>
  <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">${Array.from({length:Math.max(e.s,n)},(_,i)=>`<span class="chip num ${i<n?'on':''}">${i<n?done[i]+(hold?' s':''):i+1}</span>`).join('')}</div>
  <p class="soft small" style="text-align:center">${before?`Last time: ${setsOf(before,e.id).join(', ')}${hold?' seconds':''}`:`Goal: ${amount(e)}`}</p>
  <div style="margin-top:auto;display:grid;gap:12px;text-align:center">${wait?`<p class="soft">${wait.kind==='rest'?'Rest':'Hold'}</p><div class="big" id="wait"></div>${wait.kind==='rest'?`<div class="two">${btn('30 seconds more','more')}${btn('Skip rest','skip','','main')}</div>`:btn('Stop now','stopHold','','main')}`:
   over?`<p>All sets done.</p>${btn(run.i+1<list.length?'Next exercise':'Finish workout','nextEx','','main')}${btn('One more set','oneMore')}`:
   `<div class="step" style="justify-content:center;gap:16px"><button data-do="reps" data-x="-1" aria-label="Less">${icon('minus')}</button><div><div class="big" id="reps">${goal}</div><span class="soft">${hold?'seconds':e.unit==='each'?'each side':'reps'}</span></div><button data-do="reps" data-x="1" aria-label="More">${icon('plus')}</button></div>${hold?btn(icon('timer')+'Start timer','hold',goal,'main'):btn(icon('check')+`Set ${n+1} done`,'setDone',goal,'main')}${btn(run.i+1<list.length?'Skip to next exercise':'Finish here','nextEx')}`}</div></div>`;
};
function logSet(v){
  const d=edit(),e=runEx()[run.i];d.sets=d.sets||{};(d.sets[e.id]=d.sets[e.id]||[]).push(v);save();run.r=null;run.extra=0;
  wait=d.sets[e.id].length>=e.s?null:{kind:'rest',end:Date.now()+60000};draw();
}

/* ---------- Food ---------- */
function foodScreen(){
  const k=foodDay,m=meals(k),d=day(k),ate=d.ate||{},p=m.reduce((a,x,i)=>a+(ate[i]?x.p:0),0)+(d.extra||0),w=latest('weight').pop(),goal=w?Math.round(w[1]*1.4/5)*5:90;
  const start=addDays(today(),-((dow(today())+6)%7));
  return head('Food',round('shopping-basket','open','shop','Shopping list'))+`<div class="pad" ${col('food')}><div class="chips">${Array.from({length:7},(_,i)=>{const x=addDays(start,i);return `<button class="chip ${x===k?'on':''}" data-do="foodDay" data-x="${x}">${x===today()?'Today':dateText(x,{weekday:'short'})}</button>`;}).join('')}</div>
  <div class="card list" style="margin-top:14px">${m.map((x,i)=>`<div class="row"><button class="grow" data-do="meal" data-x="${i}"><span class="soft small">${SLOTS[i]}</span><br><b style="font-weight:600">${esc(x.t)}</b><br><span class="soft small">about ${x.p} g protein</span></button>${k<=today()?tick(ate[i],'ate',i,'food',SLOTS[i]):''}</div>`).join('')}</div>
  <div class="card"><div style="display:flex;justify-content:space-between;margin-bottom:9px"><h3>Protein</h3><span class="num">${p} of about ${goal} g</span></div><div class="bar"><i style="width:${Math.min(100,p/goal*100)}%"></i></div><div class="two" style="margin-top:13px">${btn('Egg, +6 g','extra','6')}${btn('Milk, +8 g','extra','8')}</div>${d.extra?`<button class="soft small" style="min-height:40px" data-do="extra" data-x="0">Clear the ${d.extra} g of extras</button>`:''}</div>
  <div class="sec"><h2>Simple rules</h2></div><div class="card list">${FOOD_RULES.map(([a,b])=>`<div class="row"><span class="grow"><b style="font-weight:600">${a}</b><br><span class="soft">${b}</span></span></div>`).join('')}</div>
  <p class="soft small" style="margin:12px 4px">Protein numbers are rough estimates. Swap anything you are allergic to or do not eat: tap a meal to change it.</p></div>`;
}
PAGES.shop=()=>head('Shopping list',round('rotate-ccw','shopClear','','Clear ticks'),round('x','close','','Close'))+`<div class="pad" ${col('food')}><p class="soft" style="margin:-6px 0 14px">One person, one week of this plan.</p>${Object.entries(SHOPPING).map(([g,l])=>`<div class="sec"><h2>${g}</h2></div><div class="card list">${l.map(x=>`<button class="row" data-do="shop" data-x="${esc(x)}" ${col('food')} aria-pressed="${!!S.shop[x]}"><span class="tick ${S.shop[x]?'on':''}">${icon('check')}</span><span class="grow ${S.shop[x]?'soft':''}">${x}</span></button>`).join('')}</div>`).join('')}</div>`;

/* ---------- Learn ---------- */
function learnScreen(){
  return head('Learn')+`<div class="pad" ${col('learn')}><div class="seg" style="margin-bottom:14px"><button class="${learnTab==='arabic'?'on':''}" data-do="learnTab" data-x="arabic">Arabic</button><button class="${learnTab==='code'?'on':''}" data-do="learnTab" data-x="code">Coding</button></div>${learnTab==='arabic'?arabicPart():codePart()}</div>`;
}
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
  return head('Progress',round('x','close','','Close'))+`<div class="pad"><div class="card"><h3>Your 12 weeks</h3><p class="soft small" style="margin:2px 0 12px">Each square is a day. Darker means you did more of it.</p><div class="grid">${Array.from({length:84},(_,i)=>{const x=addDays(from,i),v=x<=k?total(x):0;return `<i class="${x===k?'now':''}" title="${dateText(x)}: ${Math.round(v*100)}%" style="${v?`background:color-mix(in srgb,var(--salah) ${Math.round(20+v*80)}%,var(--fill))`:''}"></i>`;}).join('')}</div></div>
  <div class="sec"><h2>Last 7 days</h2></div><div class="two">${stat(pr+' of 35','prayers prayed')}${stat(jam,'in jamaah')}${stat(last.filter(x=>day(x).trained).length,'workouts finished')}${stat(avg?avg.toFixed(1)+' h':'–','average sleep')}${stat(last.reduce((a,x)=>a+Object.values(day(x).ate||{}).filter(Boolean).length,0),'planned meals eaten')}${stat(last.reduce((a,x)=>a+(day(x).cards||0),0),'cards you knew')}</div>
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
  <div class="sec"><h2>Alerts</h2></div>${native?'':'<p class="soft" style="margin-bottom:10px">Alerts come with the Android app.</p>'}${ok?'':`<div class="card" style="margin-bottom:12px"><p style="margin-bottom:12px">Alerts are off for Qawmah on this phone.</p>${btn(icon('bell')+'Turn on alerts','askAlert','','main')}</div>`}<div class="card list">${sw('At the azan time',A.azan,'alert:azan')}${sw('Before iqama',A.iqama,'alert:iqama',`${A.before} minutes before`)}${sw('Workout, study and bedtime',A.day,'alert:day')}${native?row('If alerts come late','','battery'):''}</div>
  <div class="sec"><h2>Goals</h2></div><div class="card list"><div class="row"><span class="grow">Glasses of water</span>${stepper('sw',S.water,'setN','water')}</div><div class="row"><span class="grow">New words a day</span>${stepper('sn',S.newWords,'setN','newWords')}</div><label class="row"><span class="grow">Week 1 started</span><input type="date" id="start" value="${S.start||today()}" max="${today()}" class="in1" style="width:auto;margin:0;padding:6px 10px;min-height:44px"></label></div>
  <div class="sec"><h2>Look</h2></div><div class="seg">${[['auto','Phone'],['light','Light'],['dark','Dark']].map(([v,n])=>`<button class="${S.theme===v?'on':''}" data-do="theme" data-x="${v}">${n}</button>`).join('')}</div>
  <div class="sec"><h2>Your data</h2></div><div class="card"><p class="soft" style="margin-bottom:12px">Everything stays on this phone. Save a copy before you change phones.</p><div class="two">${btn('Save a copy','backup')}${btn('Restore','restore')}</div></div>
  <p class="soft small" style="margin:20px 4px">Qawmah ${native?native.version():''} by NOUSWAKE. Prayer times: All Ceylon Jamiyyathul Ulama. The exercise and food plans are general guidance; stop if something hurts.</p></div>`;
};
PAGES.welcome=()=>`<div class="sky fajr" style="border-radius:0;flex:1;display:flex;flex-direction:column;justify-content:flex-end;padding:calc(30px + var(--top)) 22px calc(26px + var(--bottom))"><div lang="ar" style="font-size:64px;font-weight:700;direction:rtl;text-align:left;line-height:1.5">قَوْمَة</div><h1>Qawmah</h1><p style="font-size:18px;margin:10px 0 26px">The standing up straight after ruku. Twelve weeks to do the same with your days: salah first, then sleep, food, strength and study.</p>
  <label class="f" style="margin-bottom:16px">Your area<select id="wzone" style="color:var(--ink)">${TIMETABLE.zones.map(z=>`<option value="${z.id}" ${z.id===S.zone?'selected':''}>${z.districts}</option>`).join('')}</select></label>
  <button class="btn" style="background:#fff;color:#141D4A" data-do="begin">Begin week 1 today</button><p class="small" style="margin-top:14px">No account. Nothing leaves your phone.</p></div>`;

/* ---------- drawing ---------- */
const SCREENS={today:todayScreen,salah:salahScreen,body:bodyScreen,food:foodScreen,learn:learnScreen};
let pageArg='';
function draw(keep=true){
  const y=keep?scrollY:0,p=$('#page'),py=keep?p.scrollTop:0;
  document.documentElement.classList.toggle('dark',S.theme==='dark'||S.theme==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches);
  $('#screen').innerHTML=SCREENS[tab]();
  $('#tabs').innerHTML=TABS.map(([k,i,n,c])=>`<button class="${k===tab?'on':''}" data-do="tab" data-x="${k}" ${col(c)} ${k===tab?'aria-current="page"':''}><span>${icon(i)}</span>${n}</button>`).join('');
  p.hidden=!page;document.body.style.overflow=page||!$('#sheet').hidden?'hidden':'';
  p.innerHTML=page?`<div class="in">${PAGES[page](pageArg)}</div>`:'';
  if(!page)scrollTo(0,y);p.scrollTop=py;
  if(native){const dark=document.documentElement.classList.contains('dark');native.bars(getComputedStyle(document.documentElement).getPropertyValue('--bg').trim(),dark||page==='welcome'||tab==='today'&&!page&&scrollY<120,dark);native.awake(page==='run'||page==='qibla');native.compass(page==='qibla');}
  tickNow();
}
function open(name,arg=''){page=name;pageArg=arg;closeSheet();draw(false);}
function sheet(html){$('#sheet').innerHTML=html;$('#sheet').hidden=$('#veil').hidden=false;$('#sheet').scrollTop=0;document.body.style.overflow='hidden';}
function closeSheet(){$('#sheet').hidden=$('#veil').hidden=true;document.body.style.overflow=page?'hidden':'';}
let toastT;function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('on'),2400);}
let lastKey=today(),lastMoment='',lastMin=-1;
function tickNow(){                                             // once a second: only the moving numbers
  const n=moment(),c=$('#count'),c2=$('#count2'),name=nameOf(n.p,n.key);
  if(c)c.textContent=countdown(n.left);
  if(c2)c2.textContent=n.kind==='iqama'?`Iqama in ${countdown(n.left)}`:`In ${countdown(n.left)}`;
  const w=$('#wait');if(w&&wait){const left=wait.kind==='rest'?(wait.end-Date.now())/60000:(wait.end-Date.now())/60000;w.textContent=countdown(left);if(left<=0){if(native)native.buzz(90);if(wait.kind==='rest'){wait=null;draw();}else{const v=wait.v;wait=null;logSet(v);}}}
  const id=n.p+n.key+n.kind,m=Math.floor(nowMin());
  if(today()!==lastKey){if(salahDay===lastKey)salahDay=today();if(foodDay===lastKey)foodDay=today();lastKey=today();syncAlerts();draw();}
  else if(id!==lastMoment&&lastMoment||m!==lastMin&&m%5===0&&lastMin>=0){lastMoment=id;lastMin=m;const a=document.activeElement;if(!page&&$('#sheet').hidden&&!(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)))draw();}
  lastMoment=id;lastMin=m;
}
setInterval(tickNow,500);

/* ---------- what buttons do ---------- */
const ACT={};
const change=f=>{f();save();draw();};
Object.assign(ACT,{
  tab(x){if(!SCREENS[x])return;page=null;closeSheet();tab=x;salahDay=foodDay=today();draw(false);},
  open(x){const [n,a]=x.split('|');open(n,a);},
  close(){page=null;run=wait=null;closeSheet();draw();},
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
  block(id){if(id==='move'){if(!workout().ex.length)return change(()=>{const d=edit();d.walked=!d.walked;});tab='body';return draw(false);}change(()=>{const d=edit();d.done=d.done||{};d.done[id]=!d.done[id];});if(native)native.buzz(20);},
  water(x){change(()=>{const d=edit();d.water=Math.max(0,Math.min(30,(d.water||0)+ +x));});},
  energy(x){change(()=>{edit().energy=+x;});},
  sleep(){const d=day(today()),y=S.bed;sheet(`<h2>Last night</h2><label class="f">Went to sleep<input type="time" id="bed" value="${d.bed||y}"></label><label class="f">Woke up<input type="time" id="up" value="${d.up||toHM(times().fajr-10)}"></label>${btn('Save','saveSleep','','main')}<p class="soft small" style="margin-top:12px">Aim for 7 hours or more, counting a short nap after Luhr if you need it.</p>`);},
  saveSleep(){const b=$('#bed').value,u=$('#up').value;if(!b||!u)return;closeSheet();change(()=>{const d=edit();d.bed=b;d.up=u;});},
  /* body */
  train(x){const [,n]=x.split('|');run={n:n??dow(today()),i:0,r:null};const l=runEx();run.i=Math.max(0,l.findIndex(e=>setsOf(today(),e.id).length<e.s));wait=null;open('run');},
  walked(){change(()=>{const d=edit();d.walked=!d.walked;});},
  reps(x){const e=runEx()[run.i],n=$('#reps'),st=e.unit==='s'?5:1;run.r=Math.max(1,+n.textContent+ +x*st);n.textContent=run.r;const b=document.querySelector('[data-do=setDone],[data-do=hold]');b.dataset.x=run.r;},
  setDone(x){logSet(+x);if(native)native.buzz(30);},
  hold(x){wait={kind:'hold',v:+x,began:Date.now(),end:Date.now()+x*1000};draw();},
  stopHold(){const v=Math.round((Date.now()-wait.began)/1000);wait=null;if(v>2)logSet(v);else draw();},
  more(){wait.end+=30000;tickNow();},skip(){wait=null;draw();},
  oneMore(){const d=edit(),e=runEx()[run.i];logSet(d.sets[e.id][d.sets[e.id].length-1]);},
  nextEx(){run.i++;run.r=null;wait=null;if(run.i>=runEx().length){const l=runEx(),did=l.reduce((a,e)=>a+setsOf(today(),e.id).length,0);if(did){edit().trained=true;save();}else{return ACT.close();}}draw(false);},
  endRun(){tab='body';ACT.close();},
  how(id){const e=exercise(Object.values(plan('workouts')).flatMap(w=>w.ex).find(x=>(x.id||x)===id)||id);sheet(`<div ${col('body')}>${e.fig?figure(e.fig):''}</div><h2>${esc(e.n)}</h2><p class="soft">${esc(e.mus)}</p>${e.cue.length?`<ul class="cue" style="margin-top:12px">${e.cue.map(c=>`<li>${c}</li>`).join('')}</ul><p style="margin-top:14px"><b>Too hard?</b> ${e.easy}.<br><b>Too easy?</b> ${e.hard}.</p>`:''}${btn('Close','shut')}`);},
  editEx(x){const [n,i]=x.split('|'),e=exercise(plan('workouts')[n].ex[i]);sheet(`<h2>${esc(e.n)}</h2><div class="row"><span class="grow">Sets</span>${stepper('es',e.s,'exStep',x+'|s')}</div><div class="row"><span class="grow">${e.unit==='s'?'Seconds':'Reps'}</span>${stepper('er',e.r,'exStep',x+'|r')}</div><div class="two" style="margin-top:12px">${btn('Move up','exUp',x)}${btn(icon('trash-2')+'Remove','exDel',x,'bad')}</div>${btn('Done','shutDraw','','main')}`);},
  shutDraw(){closeSheet();draw();},
  exStep(x){const [n,i,f,d]=x.split('|'),w=own('workouts')[n],e=exercise(w.ex[i]);let o=w.ex[i];if(typeof o==='string')o=w.ex[i]={id:o};const st=f==='r'&&e.unit==='s'?5:1;o[f]=Math.max(1,Math.min(f==='s'?10:300,e[f]+d*st));save();$(f==='s'?'#es':'#er').textContent=o[f];},
  exUp(x){const [n,i]=x.split('|').map(Number);if(i>0)change(()=>{const l=own('workouts')[n].ex;[l[i-1],l[i]]=[l[i],l[i-1]];});closeSheet();},
  exDel(x){const [n,i]=x.split('|');closeSheet();change(()=>{own('workouts')[n].ex.splice(i,1);});},
  addEx(n){const have=plan('workouts')[n].ex.map(x=>x.id||x);sheet(`<h2>Add an exercise</h2><label class="f">Your own<input id="exn" maxlength="40" placeholder="Name, such as Pull-up"></label><div class="two" style="margin-top:10px">${btn('Add, count reps','exOwn',n+'|')}${btn('Add, count seconds','exOwn',n+'|s')}</div><h3 style="margin-top:20px">Or pick one</h3><div class="list">${Object.entries(EXERCISES).filter(([id])=>!have.includes(id)).map(([id,e])=>`<button class="row" data-do="exPick" data-x="${n}|${id}"><span class="thumb" ${col('body')}>${figure(e.fig,false)}</span><span class="grow"><b>${e.n}</b><br><span class="soft small">${e.mus}</span></span>${icon('plus')}</button>`).join('')}</div>`);},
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
  meal(i){const m=meals(foodDay)[i];sheet(`<h2>${esc(m.t)}</h2><p>${esc(m.d||'')}</p><p class="soft" style="margin-top:6px">${SLOTS[i]}, ${DAYS[dow(foodDay)]} · about ${m.p} g protein</p>${foodDay<=today()?btn((day(foodDay).ate||{})[i]?'Not eaten after all':'I ate this','ateShut',i,'main'):''}${btn(icon('pencil')+'Change this meal','editMeal',i)}`);},
  ateShut(i){closeSheet();ACT.ate(i);},
  editMeal(i){const m=meals(foodDay)[i];sheet(`<h2>${SLOTS[i]}, every ${DAYS[dow(foodDay)]}</h2><label class="f">Meal<input id="mt" maxlength="80" value="${esc(m.t)}"></label><label class="f">Protein in grams, roughly<input id="mp" type="number" inputmode="numeric" min="0" max="150" value="${m.p}"></label><label class="f">Note<input id="md" maxlength="160" value="${esc(m.d||'')}"></label>${btn('Save','saveMeal',i,'main')}${S.plan.meals?btn('Go back to the original meals','resetPlan','meals'):''}`);},
  saveMeal(i){const t=$('#mt').value.trim(),p=Math.max(0,Math.min(150,Math.round(+$('#mp').value||0))),d=$('#md').value.trim();if(!t)return toast('Write what the meal is');closeSheet();change(()=>{own('meals')[dow(foodDay)][i]={t,p,d};});},
  shop(x){change(()=>{S.shop[x]=!S.shop[x];});},shopClear(){change(()=>{S.shop={};});},
  resetPlan(k){closeSheet();change(()=>{delete S.plan[k];});toast('The original plan is back');syncAlerts();},
  /* learn */
  learnTab(x){learnTab=x;draw(false);},coding(){learnTab='code';tab='learn';draw(false);},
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
  const b=e.target.closest('[data-do]');if(b)ACT[b.dataset.do](b.dataset.x||'');
});
document.addEventListener('input',e=>{if(e.target.id==='find'){find=e.target.value;const y=scrollY,box=document.createElement('div');box.innerHTML=arabicPart();$('#hits').replaceWith(box.querySelector('#hits'));scrollTo(0,y);}});
document.addEventListener('change',e=>{if(e.target.id==='start'&&e.target.value&&e.target.value<=today())change(()=>{S.start=e.target.value;});});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){draw();syncAlerts();}});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>draw());
let barTop=true;addEventListener('scroll',()=>{const t=scrollY<120;if(native&&tab==='today'&&!page&&t!==barTop){const dark=document.documentElement.classList.contains('dark');native.bars(getComputedStyle(document.documentElement).getPropertyValue('--bg').trim(),dark||t,dark);}barTop=t;},{passive:true});

/* ---------- called from Android ---------- */
window.insets=(t,b)=>{document.documentElement.style.setProperty('--top',t+'px');document.documentElement.style.setProperty('--bottom',b+'px');};
window.appBack=()=>{if(!$('#sheet').hidden){closeSheet();return true;}if(page&&page!=='welcome'){ACT.close();return true;}if(tab!=='today'){ACT.tab('today');return true;}return false;};
window.alertsChanged=()=>{syncAlerts();draw();};
window.noVoice=()=>toast('This phone has no Arabic voice yet. Add one in the phone’s text-to-speech settings.');
window.newTimes=t=>{let n=null;try{n=JSON.parse(t);}catch(e){}if(!n)return toast('Could not check now. The saved ACJU times still work.');if(!goodTable(n))return toast('That timetable looked wrong, so it was not used.');if(n.checked<=table().checked)return toast('You have the newest timetable');S.times=n;save();draw();syncAlerts();toast('ACJU timetable updated');};
window.quietTimes=t=>{try{const n=JSON.parse(t);if(goodTable(n)&&n.checked>table().checked){S.times=n;save();draw();syncAlerts();}}catch(e){}};
window.restored=t=>{try{const n=JSON.parse(t);if(n.v!==1||typeof n.days!=='object')throw 0;if(n.times&&!goodTable(n.times))n.times=null;S=Object.assign(FRESH(),n);save();page=null;draw(false);syncAlerts();toast('Your data is back');}catch(e){toast('That file is not a Qawmah copy');}};

if(!S.start)page='welcome';
draw(false);syncAlerts();
