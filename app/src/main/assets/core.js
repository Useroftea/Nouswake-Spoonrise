/* The engine: places and time, food values, diets, prayer times, saved data and alerts. No drawing here. */

/* ---------- time in the person's own place, whatever the phone is set to ---------- */
const DTF={};
function zoneParts(ms,tz){                                      // the wall clock in a time zone, written as if it were UTC
  const f=DTF[tz]||(DTF[tz]=new Intl.DateTimeFormat('en-US',{timeZone:tz,hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',second:'numeric'}));
  const p={};for(const x of f.formatToParts(ms))p[x.type]=+x.value;return Date.UTC(p.year,p.month-1,p.day,p.hour%24,p.minute,p.second);
}
const phoneZone=()=>Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';
const tzNow=()=>S.place?S.place.tz:phoneZone();
const offCache={};
function offset(ms,tz=tzNow()){                                 // minutes ahead of UTC at that moment, summer time included
  const k=tz+Math.floor(ms/9e5);if(!(k in offCache))offCache[k]=Math.round((zoneParts(Math.floor(ms/1000)*1000,tz)-Math.floor(ms/1000)*1000)/60000);return offCache[k];
}
const here=()=>new Date(Date.now()+offset(Date.now())*60000);   // read it with getUTC… to get local values
const keyOf=d=>d.toISOString().slice(0,10);
const today=()=>keyOf(here());
const addDays=(key,n)=>keyOf(new Date(Date.parse(key)+n*864e5));
const dow=key=>new Date(key).getUTCDay();
var nowMin=()=>{const d=here();return d.getUTCHours()*60+d.getUTCMinutes()+d.getUTCSeconds()/60;};
function stamp(key,min){                                        // a real moment, for alerts
  const wall=Date.parse(key)+min*60000;let t=wall-offset(wall)*60000;t=wall-offset(t)*60000;return t;
}
const wrap=min=>((Math.round(min)%1440)+1440)%1440;
const clock=min=>{min=wrap(min);const h=Math.floor(min/60);return `${S.h24?String(h).padStart(2,'0'):h%12||12}:${String(min%60).padStart(2,'0')}`;};
const ampm=min=>S.h24?'':wrap(min)<720?'am':'pm';
const full=min=>(clock(min)+' '+ampm(min)).trim();
const toMin=s=>{const [h,m]=s.split(':').map(Number);return h*60+m;};
const toHM=min=>{min=wrap(min);return String(Math.floor(min/60)).padStart(2,'0')+':'+String(min%60).padStart(2,'0');};
const dateText=(key,o={weekday:'long',day:'numeric',month:'long'})=>new Intl.DateTimeFormat('en-GB',{...o,timeZone:'UTC'}).format(new Date(key));

/* ---------- places ---------- */
const COUNTRY=new Map(COUNTRIES.map(([cc,n,r])=>[cc,{cc,n,r}]));
const nameOfPlace=cc=>cc==='WW'?'Everywhere':(COUNTRY.get(cc)||{n:cc}).n;
const placeFrom=(cc,i)=>{const [city,lat,lon,z]=CITIES[cc][i];return {cc,city,lat,lon,tz:ZONES[z]};};
function guessPlace(){                                           // the country from the phone's time zone; nothing is sent anywhere
  const same=z=>{try{return new Intl.DateTimeFormat('en',{timeZone:z}).resolvedOptions().timeZone;}catch(e){return z;}},me=same(phoneZone()),zi=ZONES.findIndex(z=>z===me||same(z)===me);
  let best=null;for(const cc in CITIES){const n=CITIES[cc].filter(c=>c[3]===zi).length;if(n&&(!best||n>best[1]))best=[cc,n];}
  if(!best)return placeFrom('GB',0);const l=CITIES[best[0]],want=me.split('/').pop().replace(/_/g,' '),i=l.findIndex(c=>c[3]===zi&&c[0]===want);return placeFrom(best[0],i>=0?i:l.findIndex(c=>c[3]===zi));
}

/* ---------- saved data ---------- */
const MEALS=()=>[{id:'b',n:'Breakfast',at:'07:30',k:'b'},{id:'l',n:'Lunch',at:'12:30',k:'m'},{id:'s',n:'Snack',at:'16:00',k:'s'},{id:'d',n:'Dinner',at:'19:00',k:'m'}];
const h24Here=()=>{try{return new Intl.DateTimeFormat(undefined,{hour:'numeric'}).resolvedOptions().hour12===false;}catch(e){return false;}};
const FRESH=()=>({v:2,start:null,place:null,h24:h24Here(),theme:'auto',unit:'g',energy:'kcal',numbers:true,style:'all',no:[],from:'home',
  goals:{k:2000,p:50,b:25,water:8},meals:MEALS(),blocks:[{id:'wake',n:'Wake up',at:'06:30',m:0},{id:'sleep',n:'Time to sleep',at:'22:30',m:0}],
  pray:{on:false,method:'',asr:'shafi',zone:'01',hijri:0,iqama:{fajr:20,dhuhr:15,jumuah:30,asr:15,maghrib:7,isha:15}}, // a number = minutes after azan, 'HH:MM' = fixed time
  alerts:{meal:true,water:false,sleep:true,azan:true,iqama:true,before:5},
  days:{},mixes:[],own:[],idea:{},draft:null,times:null});
/* brings a copy from version 1 (Qawmah, for Sri Lanka) into this one: prayers, water, sleep and settings stay */
function upgrade(o){
  if(!o||o.v===2)return o;const f=FRESH(),z=(TIMETABLE.zones.find(x=>x.id===o.zone)||TIMETABLE.zones[0]);
  return {...f,start:o.start||null,place:o.start?{cc:'LK',city:z.name.split(',')[0],lat:z.lat,lon:z.lon,tz:'Asia/Colombo'}:null,style:'halal',days:o.days||{},times:o.times||null,theme:o.theme||'auto',goals:{...f.goals,water:o.water||8},
    pray:{...f.pray,on:true,asr:o.asr||'shafi',zone:o.zone||'01',hijri:o.hijri??-1,iqama:{...f.pray.iqama,...o.iqama}},alerts:{...f.alerts,...(o.alerts?{azan:!!o.alerts.azan,iqama:!!o.alerts.iqama,before:o.alerts.before||5,meal:!!o.alerts.day,sleep:!!o.alerts.day}:{})}};
}
const fill=o=>{const f=FRESH(),n=Object.assign({},f,upgrade(o));for(const k of ['goals','pray','alerts'])n[k]={...f[k],...n[k]};n.pray.iqama={...f.pray.iqama,...n.pray.iqama};return n;};
let S=(()=>{try{return fill(JSON.parse(localStorage.getItem('qawmah')||'{"v":2}'));}catch(e){return FRESH();}})(); // the old name, so an update keeps its data
const save=()=>{try{localStorage.setItem('qawmah',JSON.stringify(S));}catch(e){}if(window.Sync)Sync.changed();};
const day=key=>S.days[key]||{};                                 // reading
const edit=(key=today())=>S.days[key]||(S.days[key]={});         // writing; call save() after

/* ---------- food: ingredients, dishes and single foods. Values are per 100 g: energy, protein, carbohydrate, fat, fibre ---------- */
const ING=new Map(ING_ROWS.map(([id,name,group,k,p,c,f,b,color,shape,unit,ug,flags])=>[id,{id,name,group,v:[k,p,c,f,b],color,shape,unit,ug,flags}]));
const parseMix=s=>s.split(',').map(x=>{const [i,g]=x.split(' ');return [i,+g];});
const DISHES=Object.entries(DISH_ROWS).flatMap(([cc,s])=>s.split('\n').map(l=>{const [n,slots,f,x]=l.split('|');return {key:`d:${cc}:${n}`,cc,n,slots,f,x:parseMix(x)};}));
const DISH=new Map(DISHES.map(d=>[d.key,d]));
/* how a single food is drawn, by its category in the table: shape, colour, group */
const CAT_LOOK={'Breakfast foods':['g','#D9A866','G'],'Drinks':['o','#D98A3D','K'],'Fish and seafood':['f','#E9C9A8','F'],'Potatoes and roots':['c','#EBD48B','T'],'Sauces':['o','#B5482A','S'],'Beans and pulses':['b','#A8643C','L'],'Vegetables':['l','#5FA548','V'],'Bread and baking':['w','#DDB072','B'],'Meat and poultry':['m','#9B5A3A','M'],'Sweets and cakes':['c','#C98B4E','W'],'Eggs':['e','#F5C04A','D'],'Dairy':['c','#F7E3A1','D'],'Fruit':['r','#EE7F4B','R'],'Nuts and seeds':['b','#B98350','N'],'Fats and oils':['o','#EFC94C','O'],'Snacks':['c','#D99B4F','W'],'Soups':['o','#D98B48','S'],'Grains and pasta':['g','#E9D3A0','G'],'Ready meals':['m','#C27A45','M'],'Herbs and spices':['l','#4F8C3F','S']};
let usdaRows=null;
const singles=()=>usdaRows||(usdaRows=USDA.split('\n').map(r=>{const [n,k,p,c,f,b,cat]=r.split('|');return {n,low:n.toLowerCase(),v:[+k,+p,+c,+f,+b],cat:USDA_CATS[+cat]||'Ready meals'};}));
const GUESS=[['k',/\b(pork|bacon|ham|lard|prosciutto|salami|pepperoni|chorizo|bratwurst|frankfurter|sausage|gelatin)/],['m',/\b(beef|veal|steak|frankfurter|corned|sausage|meatball|burger)/],['h',/\b(chicken|turkey|duck|goose|poultry|quail)/],['l',/\b(lamb|mutton|goat|venison|game meat)/],['s',/\b(shrimp|crab|lobster|mussel|clam|oyster|squid|octopus|scallop|mollusk|crustacean)/],
  ['g',/\b(wheat|bread|pasta|noodle|macaroni|spaghetti|cracker|cookie|cake|flour|barley|rye|bulgur|couscous|pie|pizza|bagel|muffin|croissant|tortilla|pancake|waffle|biscuit|cereal|roll|seitan|semolina)/],['d',/\b(milk|cheese|butter|cream|yogurt|whey|casein|ice cream|chocolate|custard|pizza|caramel)/],['e',/\b(egg|eggs|mayonnaise|cake|custard|meringue|cookie|muffin|waffle|pancake)/],['n',/\b(almond|walnut|cashew|pistachio|hazelnut|pecan|macadamia|brazilnut|praline|mixed nuts)/],['p',/\b(peanut)/],['y',/\b(soy|tofu|tempeh|miso|natto|edamame)/],['t',/\b(sesame|tahini)/],['a',/\b(wine|alcohol|rum)/],['H',/\bhoney\b/]];
const pseudo=new Map();
function ingr(id){                                               // an ingredient, or a food from the big table under 'u:name'
  if(id[1]!==':')return ING.get(id);if(pseudo.has(id))return pseudo.get(id);
  const r=singles().find(x=>x.n===id.slice(2));if(!r)return;const [shape,color,group]=CAT_LOOK[r.cat]||CAT_LOOK['Ready meals'];
  let flags=GUESS.filter(([,re])=>re.test(r.low)).map(x=>x[0]).join('');if(r.cat==='Meat and poultry'&&!/[kmhl]/.test(flags))flags+='m';if(r.cat==='Fish and seafood'&&!/s/.test(flags))flags+='f';if(r.cat==='Eggs')flags+='e';if(r.cat==='Dairy'&&!/d/.test(flags)&&!/soy|almond|non-?dairy/.test(r.low))flags+='d';
  const g={id,name:r.n,group,v:r.v,color,shape,unit:'portion',ug:100,flags,cat:r.cat};pseudo.set(id,g);return g;
}
const valOf=(x,q=1)=>x.reduce((a,[id,g])=>{const i=ingr(id);return i?a.map((v,n)=>v+i.v[n]*g*q/100):a;},[0,0,0,0,0]);
const weigh=x=>x.reduce((a,b)=>a+b[1],0);
const itemVal=it=>it.v?it.v.map(v=>v*it.q):valOf(it.x,it.q);
const dayLog=key=>day(key).log||[];
const dayVal=key=>dayLog(key).reduce((a,it)=>itemVal(it).map((v,i)=>v+a[i]),[0,0,0,0,0]);
/* starchy roots are not counted as vegetables, the way the World Health Organization counts them */
const STARCHY=new Set(['potato','fries','mash','sweetpot','cassava','yam','taro','plantain','friedplan','breadfruit','corn','hominy']);
const isGreen=i=>'VR'.includes(i.group)&&!STARCHY.has(i.id)&&!/potato|juice drink/i.test(i.name);
const greens=key=>dayLog(key).reduce((a,it)=>a+(it.x||[]).reduce((s,[id,g])=>{const i=ingr(id);return s+(i&&isGreen(i)?g*it.q:0);},0),0);
const plantName=i=>i.id[1]===':'?i.name.split(',')[0]:i.id;
function plants(from=today(),n=7){                               // different plants eaten in the last days
  const m=new Map();for(let k=0;k<n;k++)for(const it of dayLog(addDays(from,-k)))for(const [id] of it.x||[]){const i=ingr(id);if(i&&'GVLRNT'.includes(i.group))m.set(plantName(i),id);}return [...m.values()];
}
const energyText=k=>S.energy==='kJ'?Math.round(k*4.184/10)*10+' kJ':Math.round(k)+' kcal';
const grams=g=>S.unit==='oz'?(g/28.35).toFixed(g<85?1:0).replace(/\.0$/,'')+' oz':Math.round(g)+' g';

/* ---------- diets. Every ingredient carries letters for what it is; a diet is a list of letters to leave out ---------- */
const STYLES={all:['I eat everything',''],halal:['Halal-friendly','ka'],pesc:['Fish, no meat','mkhlB'],veg:['Vegetarian','mkhlBfs'],vegan:['Vegan','mkhlBfsdeH']};
const AVOID={g:'Gluten',d:'Milk',e:'Egg',n:'Tree nuts',p:'Peanut',y:'Soy',t:'Sesame',f:'Fish',s:'Shellfish',m:'Beef',k:'Pork',a:'Alcohol'};
const CONTAINS={g:'wheat or gluten',d:'milk',e:'egg',n:'tree nuts',p:'peanut',y:'soy',t:'sesame',f:'fish',s:'shellfish'};
const left=()=>new Set([...STYLES[S.style][1],...S.no]);
const flagsOf=x=>new Set(x.flatMap(([id])=>{const i=ingr(id);return i?[...i.flags]:[];}));
/* broth is the one thing that is easy to swap, so it gets a note on the dish instead of hiding it */
const allowed=(x,no=left())=>!x.some(([id])=>{const i=ingr(id);return i&&id!=='broth'&&[...i.flags].some(f=>no.has(f));});
const needsNote=x=>left().has('B')&&x.some(([id])=>id==='broth');

/* ---------- ideas for a meal, from the person's own country, its part of the world, or everywhere ---------- */
const hash=s=>[...s].reduce((a,c)=>(a*31+c.charCodeAt(0))%2147483647,7);
function pool(kind){
  const no=left(),cc=S.place?S.place.cc:'WW',r=(COUNTRY.get(cc)||{}).r,fits=d=>(kind==='s'?/s/:kind==='b'?/b/:/m/).test(d.slots)&&allowed(d.x,no);
  const near=d=>d.cc!=='WW'&&(COUNTRY.get(d.cc)||{}).r===r,all=DISHES.filter(fits),steps=[d=>d.cc===cc,near,()=>true].slice({home:0,region:1,world:2}[S.from]);
  let l=[];for(const f of steps){l=all.filter(f);if(l.length>=(S.from==='home'?1:8))break;}
  return S.from==='world'?l:l.concat(all.filter(d=>d.cc==='WW'&&!l.includes(d)).slice(0,l.length<6?8:0));
}
function idea(m,key=today()){const p=pool(m.k);if(!p.length)return null;const n=S.idea[key+m.id]||0;const start=hash(key+m.id+(S.place?S.place.city:''))%p.length;return p[(start+n)%p.length];}
/* a new mixture nobody planned: something filling, something with protein, vegetables, and a little on top */
const BASES='rice brrice basmati noodle ricenoodle soba pasta couscous bulgur quinoa millet buckwheat barley potato sweetpot cassava plantain polenta'.split(' '),PROT='chicken breast beef lamb turkey egg fish salmon tuna shrimp lentil beans blackb whiteb chickpea mung tofu tempeh paneer feta cowpea'.split(' '),VEGS='tomato onion pepper carrot cabbage spinach kale lettuce cucumber broccoli cauli eggplant courgette okra gbeans beet pumpkin mushroom sprouts radish peas avocado mango'.split(' '),TOPS='olive tahini yoghurt greensauce curry tomsauce peanut almond walnut cashew sesame herbs lemon hummus coconut feta soysauce'.split(' ');
function surprise(){
  const no=left(),ok=l=>l.filter(i=>allowed([[i,1]],no)),pick=l=>l[Math.floor(Math.random()*l.length)],x=[];
  const add=(l,g)=>{const c=ok(l).filter(i=>!x.some(y=>y[0]===i));if(c.length)x.push([pick(c),g]);};
  add(BASES,150+10*Math.floor(Math.random()*5));add(PROT,90+10*Math.floor(Math.random()*5));add(VEGS,70);add(VEGS,50);if(Math.random()<.6)add(VEGS,40);add(TOPS,15);
  return {n:'',f:pick(ING.get(x[0][0]).shape==='n'?['n','r']:['p','b','r','r']),x,serves:1};
}
const shortName=id=>{const n=ingr(id).name.split(',')[0],m=n.match(/^(\w+) or \w+ (\w+)$/);return m&&!/^(Spinach|Arepa|Dosa|Pancake)$/.test(m[1])?m[1]+' '+m[2]:n.split(' or ')[0];}; // 'Yellow or spiced rice' is yellow rice
const autoName=x=>{const l=x.slice().sort((a,b)=>b[1]-a[1]).filter(([id])=>!'OSK'.includes(ingr(id).group)||x.length<3).slice(0,3).map(([id])=>shortName(id).toLowerCase());if(!l.length)return 'My mixture';const s=l.length>1?l.slice(0,-1).join(', ')+' and '+l[l.length-1]:l[0];return s[0].toUpperCase()+s.slice(1);};

/* '2 cups', '3 slices': the unit in the list can already hold a number, such as '6 large' or 'half cup' */
const unitText=(i,g)=>{
  const m=i.unit.match(/^(half|\d+) ?(.*)$/),q=Math.round(g/i.ug*(m?m[1]==='half'?.5:+m[1]:1)*4)/4,u=m?m[2]:i.unit,w=Math.floor(q),f={0:'',.25:'¼',.5:'½',.75:'¾'}[q-w];
  return q<.25?'a little':`${w||''}${f} ${q>1&&/^(cup|egg|clove|slice|piece|spoon|glass|bowl|leaf|handful|ladle|stick|ball|disc|ring|wedge|fillet|strip|sheet|cube|scoop|wing|link|patty|bun|square|tablespoon|teaspoon|spoonful)$/.test(u)?u+(/(ss|sh)$/.test(u)?'es':'s'):u}`.trim();
};

/* ---------- one name for anything that can be eaten: d: dish, i: ingredient, u: food in the table, m: saved mixture, o: own food ---------- */
function thing(key){
  const k=key[0],r=key.slice(2);
  if(k==='d')return DISH.get(key);
  if(k==='i'){const i=ING.get(r);return i&&{key,n:i.name,f:'',x:[[r,i.ug]],unit:unitText(i,i.ug)};}
  if(k==='u'){const i=ingr(key);return i&&{key,n:i.name,f:'',x:[[key,100]],unit:'100 g'};}
  if(k==='m'){const m=S.mixes.find(z=>z.id===r);return m&&{key,n:m.n,f:m.f,x:m.x.map(([i,g])=>[i,g/(m.serves||1)])};}
  if(k==='o'){const o=S.own.find(z=>z.id===r);return o&&{key,n:o.n,v:o.v,g:o.g,f:'',x:[]};}
}
const plain=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
/* the same food has different names in different places */
const SAME=[['yogurt','yoghurt','curd'],['eggplant','aubergine','brinjal'],['zucchini','courgette'],['shrimp','prawn'],['maize','corn'],['lentil','dal','dhal','daal'],['chickpea','garbanzo','chana'],['beet','beetroot'],['okra','ladyfinger','bhindi'],['cassava','manioc','yuca'],['peanut','groundnut'],['roti','chapati','chapathi'],['fava','broad bean'],['ground','minced','mince'],['chili','chilli'],['capsicum','sweet pepper','bell pepper'],['donut','doughnut'],['taco','tortilla']];
let index=null;
function search(q,n=40){
  const w=plain(q).split(/[\s,]+/).filter(Boolean);if(!w.length)return null;const no=left(),alt=w.map(a=>{const s=SAME.find(l=>l.some(x=>x===a||x+'s'===a));return s||[a.length>4?a.replace(/s$/,''):a];});
  if(!index)index=DISHES.map(d=>[plain(d.n+' '+nameOfPlace(d.cc)),plain(d.x.map(([i])=>ING.get(i).name).join(' ')),d]);
  const hit=t=>alt.every(l=>l.some(a=>t.includes(a))),rank=t=>(alt[0].some(a=>t.startsWith(a))?0:alt[0].some(a=>(' '+t).includes(' '+a))?1:2)+t.length/500,sort=l=>l.sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
  return {mine:[...S.mixes.map(m=>'m:'+m.id),...S.own.map(m=>'o:'+m.id)].filter(k=>hit(plain(thing(k).n))),
    dishes:sort(index.filter(([t,,d])=>hit(t)&&allowed(d.x,no)).map(([t,,d])=>[rank(t),d.key])).slice(0,n),
    foods:sort([...ING.values()].filter(i=>hit(plain(i.name))&&allowed([[i.id,1]],no)).map(i=>[rank(plain(i.name)),'i:'+i.id])).slice(0,12),
    withIt:index.filter(([t,x,d])=>!hit(t)&&hit(x+' '+t)&&allowed(d.x,no)).slice(0,30).map(x=>x[2].key),
    more:sort(singles().filter(r=>hit(r.low)).map(r=>[rank(r.low),r])).slice(0,160).map(r=>'u:'+r.n).filter(k=>allowed([[k,1]],no)).slice(0,n)};
}

/* ---------- the sun and, for people who want them, prayer times ---------- */
const PRAYERS=['fajr','dhuhr','asr','maghrib','isha'];
const NAMES={fajr:'Fajr',sunrise:'Sunrise',dhuhr:'Dhuhr',asr:'Asr',maghrib:'Maghrib',isha:'Isha',jumuah:'Jumu’ah'};
const METHODS={MuslimWorldLeague:'Muslim World League',Karachi:'Karachi, Islamic Sciences',Egyptian:'Egyptian Survey Authority',UmmAlQura:'Umm al-Qura, Makkah',NorthAmerica:'ISNA, North America',MoonsightingCommittee:'Moonsighting Committee',Turkey:'Diyanet, Türkiye',Singapore:'Singapore, Malaysia, Indonesia',Dubai:'Dubai',Kuwait:'Kuwait',Qatar:'Qatar',Tehran:'Tehran'};
const METHOD_BY={Karachi:'PK IN BD AF NP LK MV BT',UmmAlQura:'SA YE',Egyptian:'EG SD LY SY LB PS JO IQ DZ',Dubai:'AE OM BH',Kuwait:'KW',Qatar:'QA',NorthAmerica:'US CA MX',Turkey:'TR AZ CY',Singapore:'SG MY ID BN TH PH',Tehran:'IR',MoonsightingCommittee:'GB IE'};
const usualMethod=cc=>(Object.entries(METHOD_BY).find(([,l])=>l.split(' ').includes(cc))||['MuslimWorldLeague'])[0];
const method=()=>S.pray.method||usualMethod(S.place?S.place.cc:'');
const acju=()=>!!S.place&&S.place.cc==='LK'&&!S.pray.method;       // Sri Lanka has a printed timetable, so that is used there
const sunCache={};
function reckon(key,how,hanafi){                                  // minutes after midnight in the person's place
  const P=S.place||{lat:7,lon:80,tz:phoneZone()},id=[key,how,hanafi,P.lat,P.lon,P.tz].join();if(sunCache[id])return sunCache[id];
  const A=window.adhan,c=new A.Coordinates(P.lat,P.lon),p=A.CalculationMethod[how]();p.madhab=hanafi?A.Madhab.Hanafi:A.Madhab.Shafi;p.highLatitudeRule=A.HighLatitudeRule.recommended(c);p.polarCircleResolution=A.PolarCircleResolution.AqrabYaum;
  const [y,m,d]=key.split('-').map(Number),t=new A.PrayerTimes(c,new Date(y,m-1,d),p),zero=stamp(key,0),r={};
  for(const k of ['fajr','sunrise','dhuhr','asr','maghrib','isha'])r[k]=Math.round((t[k]-zero)/60000);
  if(r.dhuhr<240)for(const k in r)r[k]+=1440;if(r.dhuhr>1320)for(const k in r)r[k]-=1440;                     // places next to the date line
  if(r.asr<=r.dhuhr||r.asr>=r.maghrib){r.asr=Math.round((r.dhuhr+r.maghrib)/2);r.guess=true;}                   // the far north in midwinter
  return sunCache[id]=r;
}
const table=()=>S.times&&S.times.checked>TIMETABLE.checked?S.times:TIMETABLE;
const zone=()=>table().zones.find(z=>z.id===S.pray.zone)||table().zones[0];
const nearZone=p=>table().zones.map(z=>[Math.hypot(z.lat-p.lat,z.lon-p.lon),z.id]).sort((a,b)=>a[0]-b[0])[0][1];
const yearDay=key=>Math.round((Date.parse('2024'+key.slice(4))-Date.parse('2024-01-01'))/864e5); // 2024 has a 29 February
function times(key=today()){
  if(!acju())return reckon(key,method(),S.pray.asr==='hanafi');
  const r=zone().days[yearDay(key)];return {fajr:r[0],sunrise:r[1],dhuhr:r[2],asr:S.pray.asr==='hanafi'?r[4]:r[3],maghrib:r[5],isha:r[6]};
}
/* the same day for the sky, always in order, also where the sun hardly sets */
function sun(key=today()){const t=reckon(key,'MuslimWorldLeague',false),r={...t};r.sunrise=Math.max(35,r.sunrise);r.fajr=Math.max(5,Math.min(r.fajr,r.sunrise-30));r.maghrib=Math.max(r.sunrise+120,Math.min(1400,r.maghrib));r.asr=Math.max(r.sunrise+70,Math.min(r.asr,r.maghrib-40));r.isha=Math.max(r.maghrib+25,Math.min(1435,r.isha));return r;}
const isJumuah=(p,key)=>p==='dhuhr'&&dow(key)===5;
const nameOf=(p,key)=>isJumuah(p,key)?NAMES.jumuah:p==='dhuhr'&&S.place&&S.place.cc==='LK'?'Luhr':NAMES[p];
function iqama(p,key=today()){const v=S.pray.iqama[isJumuah(p,key)?'jumuah':p],azan=times(key)[p];return typeof v==='string'?Math.max(toMin(v),azan):azan+v;}
function moment(){                                              // before an azan, or between an azan and its iqama
  const key=today(),m=nowMin();
  for(const [k,o] of [[addDays(key,-1),-1440],[key,0],[addDays(key,1),1440]]){const t=times(k);for(const p of PRAYERS){
    if(o<0&&t[p]+o<-60)continue;if(m<t[p]+o)return {p,key:k,kind:'azan',at:t[p],left:t[p]+o-m};
    if(m<iqama(p,k)+o)return {p,key:k,kind:'iqama',at:iqama(p,k),left:iqama(p,k)+o-m};}}
}
function hijri(key){                                            // calculated; many countries confirm each month by moon sighting
  const p=new Intl.DateTimeFormat('en-u-ca-islamic-umalqura',{day:'numeric',month:'numeric',year:'numeric',timeZone:'UTC'}).formatToParts(new Date(addDays(key,S.pray.hijri))),g=k=>parseInt(p.find(x=>x.type===k).value);
  return `${g('day')} ${['Muharram','Safar','Rabi al-Awwal','Rabi al-Akhir','Jumada al-Ula','Jumada al-Akhirah','Rajab','Shaban','Ramadan','Shawwal','Dhul Qadah','Dhul Hijjah'][g('month')-1]} ${g('year')}`;
}
function qibla(){                                               // the start of the shortest line on the globe, from true north
  const r=Math.PI/180,a=S.place.lat*r,b=21.42252*r,d=(39.82621-S.place.lon)*r;return (Math.atan2(Math.sin(d),Math.cos(a)*Math.tan(b)-Math.sin(a)*Math.cos(d))/r+360)%360;
}

/* ---------- the day ---------- */
const mealsNow=()=>S.meals.slice().sort((a,b)=>toMin(a.at)-toMin(b.at));
const eaten=(id,key=today())=>dayLog(key).filter(x=>x.s===id);
function nextUp(){                                              // the next meal or prayer, tomorrow's first one if today is over
  const m=nowMin(),l=mealsNow().map(x=>({n:x.n,at:toMin(x.at),id:x.id,kind:'meal'})),t=l.filter(x=>x.at>m&&!eaten(x.id).length)[0],f=l[0];
  let r=t?{...t,left:t.at-m}:f?{...f,left:f.at+1440-m,next:true}:null;
  if(S.pray.on){const p=moment();if(!r||p.left<r.left)r={n:nameOf(p.p,p.key)+(p.kind==='iqama'?' iqama':''),at:p.at,left:p.left,kind:'pray',id:p.p,q:p};}return r;
}
function sleepHours(d){if(!d.bed||!d.up)return 0;return ((toMin(d.up)-toMin(d.bed)+1440)%1440)/60;}

/* ---------- alerts: a month of them, handed to Android ---------- */
function alerts(){
  const out=[],A=S.alerts,now=Date.now(),add=(key,min,title,text,kind)=>{const at=stamp(key,min);if(at>now)out.push({at,title,text,kind});};
  for(let i=0;i<30;i++){
    const key=addDays(today(),i),ms=mealsNow();
    if(A.meal)for(const m of ms){const d=idea(m,key);add(key,toMin(m.at),`${m.n} · ${full(toMin(m.at))}`,d?`An idea: ${d.n}.`:'Time to eat.','day');}
    if(A.water&&ms.length)for(let t=toMin(ms[0].at)+60;t<toMin(ms[ms.length-1].at)+60;t+=120)add(key,t,'A glass of water','Tap to count it.','day');
    if(A.sleep)for(const b of S.blocks)if(b.id!=='wake')add(key,toMin(b.at),`${b.n} · ${full(toMin(b.at))}`,b.m?`${b.m} minutes.`:'','day');
    if(S.pray.on){const t=times(key);for(const p of PRAYERS){const n=nameOf(p,key),q=iqama(p,key);
      if(A.azan)add(key,t[p],`${n} · ${full(t[p])}`,`It is time for ${n}. Iqama at ${full(q)}.`,'azan');
      if(A.iqama&&q-A.before>t[p])add(key,q-A.before,`${n} iqama in ${A.before} minutes`,`Iqama at ${full(q)}.`,'iqama');}}
  }
  return out.sort((a,b)=>a.at-b.at);
}
const native=window.Native||null;
function syncAlerts(){if(native&&S.start)native.schedule(JSON.stringify(alerts()));}

/* ---------- a newer timetable, if ACJU changed theirs ---------- */
function goodTable(t){
  return !!t&&/^\d{4}-\d\d-\d\d$/.test(t.checked)&&Array.isArray(t.zones)&&t.zones.length===13&&t.zones.every(z=>/^\d\d$/.test(z.id)&&z.lat>5&&z.lat<10&&z.lon>79&&z.lon<82&&/^[\w ,'-]+$/.test(z.name+z.districts)&&z.days.length===366&&z.days.every(r=>r.length===7&&r.every((x,i)=>Number.isInteger(x)&&x>200&&x<1250&&(!i||x>r[i-1]))));
}
