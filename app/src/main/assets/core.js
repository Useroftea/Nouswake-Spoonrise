/* The engine: dates, prayer times, saved data, scores, word review and alerts. No drawing here. */

/* ---------- time. Everything runs on Sri Lanka time, whatever the phone is set to ---------- */
const SL=330*60000;                                             // UTC+5:30 in milliseconds
const slNow=()=>new Date(Date.now()+SL);                        // read it with getUTC… to get Sri Lanka values
const keyOf=d=>d.toISOString().slice(0,10);
const today=()=>keyOf(slNow());
const addDays=(key,n)=>keyOf(new Date(Date.parse(key)+n*864e5));
const dow=key=>new Date(key).getUTCDay();
var nowMin=()=>{const d=slNow();return d.getUTCHours()*60+d.getUTCMinutes()+d.getUTCSeconds()/60;};
const stamp=(key,min)=>Date.parse(key)+min*60000-SL;             // a real moment, for alerts
const clock=min=>{min=Math.round(min+1440)%1440;const h=Math.floor(min/60);return `${h%12||12}:${String(min%60).padStart(2,'0')}`;};
const ampm=min=>(Math.round(min+1440)%1440)<720?'am':'pm';
const full=min=>clock(min)+' '+ampm(min);
const toMin=s=>{const [h,m]=s.split(':').map(Number);return h*60+m;};
const toHM=min=>{min=(Math.round(min)+1440)%1440;return String(Math.floor(min/60)).padStart(2,'0')+':'+String(min%60).padStart(2,'0');};
const dateText=(key,o={weekday:'long',day:'numeric',month:'long'})=>new Intl.DateTimeFormat('en-GB',{...o,timeZone:'UTC'}).format(new Date(key));

/* ---------- saved data ---------- */
const FRESH=()=>({v:1,start:null,zone:'01',asr:'shafi',hijri:-1,theme:'auto',water:10,sound:true,newWords:10,bed:'21:45',
  iqama:{fajr:20,dhuhr:15,jumuah:30,asr:15,maghrib:7,isha:15},  // a number = minutes after azan, 'HH:MM' = fixed time
  alerts:{azan:true,iqama:true,before:5,day:true},
  days:{},srs:{},lessons:{},mine:[],sentences:[],shop:{},plan:{},times:null});
let S=(()=>{try{return Object.assign(FRESH(),JSON.parse(localStorage.getItem('qawmah')||'{}'));}catch(e){return FRESH();}})();
const save=()=>{try{localStorage.setItem('qawmah',JSON.stringify(S));}catch(e){}if(window.Sync)Sync.changed();};
const day=key=>S.days[key]||{};                                 // reading
const edit=(key=today())=>S.days[key]||(S.days[key]={});         // writing; call save() after

/* ---------- prayer times ---------- */
const PRAYERS=['fajr','dhuhr','asr','maghrib','isha'];
const NAMES={fajr:'Fajr',sunrise:'Sunrise',dhuhr:'Luhr',asr:'Asr',maghrib:'Maghrib',isha:'Isha',jumuah:'Jumu’ah'};
const table=()=>S.times&&S.times.checked>TIMETABLE.checked?S.times:TIMETABLE;
const zone=()=>table().zones.find(z=>z.id===S.zone)||table().zones[0];
const yearDay=key=>Math.round((Date.parse('2024'+key.slice(4))-Date.parse('2024-01-01'))/864e5); // 2024 has a 29 February
function times(key=today()){
  const r=zone().days[yearDay(key)];
  return {fajr:r[0],sunrise:r[1],dhuhr:r[2],asr:S.asr==='hanafi'?r[4]:r[3],maghrib:r[5],isha:r[6]};
}
const isJumuah=(p,key)=>p==='dhuhr'&&dow(key)===5;
const nameOf=(p,key)=>isJumuah(p,key)?NAMES.jumuah:NAMES[p];
function iqama(p,key=today()){
  const v=S.iqama[isJumuah(p,key)?'jumuah':p],azan=times(key)[p];
  return typeof v==='string'?Math.max(toMin(v),azan):azan+v;
}
/* What is happening now: before an azan, or between an azan and its iqama */
function moment(){
  const key=today(),t=times(key),m=nowMin();
  for(const p of PRAYERS){
    if(m<t[p])return {p,key,kind:'azan',at:t[p],left:t[p]-m};
    if(m<iqama(p,key))return {p,key,kind:'iqama',at:iqama(p,key),left:iqama(p,key)-m};
  }
  const next=addDays(key,1),f=times(next).fajr;
  return {p:'fajr',key:next,kind:'azan',at:f,left:f+1440-m};
}
/* ACJU confirms each month by moon sighting, so this is an expected date that people can shift */
function hijri(key){
  const p=new Intl.DateTimeFormat('en-u-ca-islamic-umalqura',{day:'numeric',month:'numeric',year:'numeric',timeZone:'UTC'}).formatToParts(new Date(addDays(key,S.hijri)));
  const g=k=>parseInt(p.find(x=>x.type===k).value);
  const M=['Muharram','Safar','Rabi al-Awwal','Rabi al-Akhir','Jumada al-Ula','Jumada al-Akhirah','Rajab','Shaban','Ramadan','Shawwal','Dhul Qadah','Dhul Hijjah'];
  return `${g('day')} ${M[g('month')-1]} ${g('year')}`;
}
/* Direction of the Kaaba from true north: the start of the shortest line on the globe */
function qibla(){
  const r=Math.PI/180,z=zone(),a=z.lat*r,b=21.42252*r,d=(39.82621-z.lon)*r;
  return (Math.atan2(Math.sin(d),Math.cos(a)*Math.tan(b)-Math.sin(a)*Math.cos(d))/r+360)%360;
}

/* ---------- the plan ---------- */
const plan=k=>S.plan[k]||{blocks:BLOCKS,workouts:WORKOUTS,meals:MEALS}[k];
const own=k=>S.plan[k]||(S.plan[k]=JSON.parse(JSON.stringify(plan(k)))); // first change makes a copy
const dayNo=(key=today())=>S.start?Math.round((Date.parse(key)-Date.parse(S.start))/864e5):0;
const weekNo=(key=today())=>Math.min(12,Math.max(1,Math.floor(dayNo(key)/7)+1));
const phase=(key=today())=>Math.min(2,Math.floor((weekNo(key)-1)/4));
const workout=(key=today())=>plan('workouts')[dow(key)];
const meals=(key=today())=>plan('meals')[dow(key)];
/* An exercise in a workout is an id from EXERCISES or {id,s,r,n,unit} with the person's own numbers */
function exercise(x,ph=phase()){
  const o=typeof x==='string'?{id:x}:x,base=EXERCISES[o.id]||{n:o.n,cue:[],mus:'Your own exercise',t:[[3,10],[3,12],[4,12]],unit:o.unit};
  const [s,r]=base.t[ph];return {...base,id:o.id,s:o.s||s,r:o.r||r};
}
const amount=e=>`${e.s} × ${e.r}${e.unit==='s'?' sec':e.unit==='each'?' each side':''}`;
function blocks(key=today()){
  const t=times(key),w=workout(key);
  return plan('blocks').map(b=>{
    const start=b.at?toMin(b.at):b.i!=null?iqama(b.a,key)+b.i:t[b.a]+b.o;
    let n=b.n;if(b.id==='move')n=w.ex.length?w.n:w.walk?`Walk for ${w.walk} minutes`:'Rest day, stretch lightly';
    return {...b,n,start};
  }).sort((a,b)=>a.start-b.start);
}

/* ---------- scores ---------- */
const waterGoal=()=>S.water;
function sleepHours(d){if(!d.bed||!d.up)return 0;return ((toMin(d.up)-toMin(d.bed)+1440)%1440)/60;}
/* parts of the day that are finished somewhere else in the app */
const MEAL_OF={bfast:0,lunch:1,snack:2,dinner:3};
function isDone(b,key=today()){const d=day(key),s=(d.salah||{})[b.pray];return b.pray?!!s&&s!=='missed':b.id==='move'?moved(key):b.id in MEAL_OF?!!(d.ate||{})[MEAL_OF[b.id]]:b.id==='wake'?!!(d.up||(d.done||{}).wake):!!(d.done||{})[b.id];}
function moved(key){const d=day(key),w=workout(key);return !!(d.trained||d.walked||(d.done&&d.done.move));}
function scores(key=today()){
  const d=day(key),w=workout(key),s=d.salah||{},r={};
  r.salah=PRAYERS.reduce((n,p)=>n+({jamaah:1,alone:1,late:.5}[s[p]]||0),0)/5;
  if(w.ex.length||w.walk)r.body=moved(key)?1:0;
  r.food=Math.min(1,Object.values(d.ate||{}).filter(Boolean).length/4);
  r.care=Math.min(1,sleepHours(d)/7)*.5+Math.min(1,(d.water||0)/waterGoal())*.5;
  return r;
}
const total=key=>{const v=Object.values(scores(key));return v.reduce((a,b)=>a+b,0)/v.length;};
function streak(){                                              // days in a row with all five prayers prayed
  const all=k=>{const s=day(k).salah||{};return PRAYERS.every(p=>s[p]&&s[p]!=='missed');};
  let n=0,k=today();if(all(k))n++;for(k=addDays(k,-1);all(k);k=addDays(k,-1))n++;return n;
}

/* ---------- card review: a word you know comes back after longer and longer gaps ---------- */
const GAPS=[0,1,3,7,14,30,60];
const words=()=>WORDS.concat(S.mine);
function deck(kind){
  const all=kind==='words'?words():QUESTIONS,t=today();
  const due=all.filter(w=>S.srs[w.id]&&S.srs[w.id].due<=t);
  const seen=day(t)['new_'+kind]||0,room=Math.max(0,(kind==='words'?S.newWords:4)-seen);
  return {due,fresh:all.filter(w=>!S.srs[w.id]).slice(0,room)};
}
function answer(card,knew){
  const c=S.srs[card.id],d=edit(),kind=card.id[0]==='q'?'questions':'words';
  if(!c)d['new_'+kind]=(d['new_'+kind]||0)+1;
  const box=knew?Math.min(GAPS.length-1,(c?c.box:0)+1):0;
  S.srs[card.id]={box,due:addDays(today(),GAPS[box])};
  if(knew)d.cards=(d.cards||0)+1;
  save();
}
const known=list=>list.filter(w=>S.srs[w.id]&&S.srs[w.id].box>=3).length;

/* ---------- alerts: a month of them, handed to Android ---------- */
function alerts(){
  const out=[],A=S.alerts,now=Date.now(),add=(key,min,title,text,kind)=>{const at=stamp(key,min);if(at>now)out.push({at,title,text,kind});};
  for(let i=0;i<30;i++){
    const key=addDays(today(),i),t=times(key);
    for(const p of PRAYERS){
      const n=nameOf(p,key),q=iqama(p,key);
      if(A.azan)add(key,t[p],`${n} · ${full(t[p])}`,`It is time for ${n}. Iqama at ${full(q)}.`,'azan');
      if(A.iqama&&q-A.before>t[p])add(key,q-A.before,`${n} iqama in ${A.before} minutes`,`Iqama at ${full(q)}. Time to go.`,'iqama');
    }
    if(A.day)for(const b of blocks(key))if(['move','arabic','code','phone'].includes(b.id))add(key,b.start,b.n,b.id==='phone'?'Put it on charge and say goodnight to it.':b.m?`${b.m} minutes. Begin with the first one.`:'','day');
  }
  return out.sort((a,b)=>a.at-b.at);
}
const native=window.Native||null;
function syncAlerts(){if(native&&S.start)native.schedule(JSON.stringify(alerts()));}

/* ---------- a newer timetable, if ACJU changed theirs ---------- */
function goodTable(t){
  return !!t&&/^\d{4}-\d\d-\d\d$/.test(t.checked)&&Array.isArray(t.zones)&&t.zones.length===13&&t.zones.every(z=>/^\d\d$/.test(z.id)&&z.lat>5&&z.lat<10&&z.lon>79&&z.lon<82&&/^[\w ,'-]+$/.test(z.name+z.districts)&&z.days.length===366&&z.days.every(r=>r.length===7&&r.every((x,i)=>Number.isInteger(x)&&x>200&&x<1250&&(!i||x>r[i-1]))));
}
