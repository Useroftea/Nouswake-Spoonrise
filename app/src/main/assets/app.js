/* The screens. Each one is a function that returns HTML; draw() puts the current one on the page.
   A button says what it does with data-do="name" and data-x="value", and ACT[name](value) runs it. */
const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const icon=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;
const col=k=>`style="--c:var(--${k})"`;
const btn=(label,act,x='',cls='')=>`<button class="btn ${cls}" data-do="${act}" data-x="${esc(x)}">${label}</button>`;
const tick=(on,act,x,c,label,half)=>`<button class="hit" data-do="${act}" data-x="${esc(x)}" aria-label="${esc(label)}" aria-pressed="${!!on}" ${col(c)}><span class="tick ${on?'on':half?'half':''}">${icon('check')}</span></button>`;
const stepper=(id,v,act,x='')=>`<div class="step"><button data-do="${act}" data-x="${esc(x)}|-1" aria-label="Less">${icon('minus')}</button><output id="${id}">${v}</output><button data-do="${act}" data-x="${esc(x)}|1" aria-label="More">${icon('plus')}</button></div>`;
const round=(i,act,x,label)=>`<button class="round" data-do="${act}" data-x="${esc(x||'')}" aria-label="${label}">${icon(i)}</button>`;
const head=(title,...b)=>`<header class="top"><h1>${title}</h1>${b.join('')}</header>`;
const sec=(t,r='')=>`<div class="sec"><h2>${t}</h2>${r}</div>`;
const chip=(on,label,act,x)=>`<button class="chip ${on?'on':''}" data-do="${act}" data-x="${esc(x)}" aria-pressed="${!!on}">${label}</button>`;
const sw=(label,on,act,sub='')=>`<button class="row" data-do="${act}" role="switch" aria-checked="${!!on}"><span class="grow">${label}${sub?`<br><span class="soft small">${sub}</span>`:''}</span><span class="switch ${on?'on':''}"></span></button>`;
const line=(label,val,act,x='')=>`<button class="row" data-do="${act}" data-x="${esc(x)}"><span class="grow">${label}</span><span class="soft val">${val}</span>${icon('chevron-right')}</button>`;
const TABS=[['today','Today','sun'],['food','My food','food'],['world','World','care'],['mix','Mix','body']];
const HOW={jamaah:['In jamaah','Prayed with the congregation'],alone:['On time','Prayed on my own, in its time'],late:['Late','Prayed after its time'],missed:['Not prayed','To make up']};
const FORMS={p:'Plate',b:'Bowl',r:'One pan',n:'Noodles',f:'Flat',w:'Wrap',k:'Skewers',d:'Dumplings',s:'Slice',c:'Drink'};
const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const APP={code:201,name:'2.0.1'};

let tab='today',page=null,pageArg='',foodDay=today(),prayDay=today(),find='',region='',into=null,newer=null,showPast=false;
/* into: which meal of which day the next food goes to */
const mealBy=id=>S.meals.find(m=>m.id===id);
function guessMeal(){const m=nowMin(),l=mealsNow();return (l.find(x=>!eaten(x.id).length&&Math.abs(toMin(x.at)-m)<=100)||l.slice().sort((a,b)=>Math.abs(toMin(a.at)-m)-Math.abs(toMin(b.at)-m))[0]||{id:'x'}).id;}
const goal=()=>into||{day:page||tab==='food'?foodDay:today(),meal:guessMeal()};

/* ---------- pictures of food ---------- */
const drawThing=(t,cls='')=>!t?'':t.v?alone('honey',cls):t.f?art(t.f,t.x,cls):t.x.length===1?alone(t.x[0][0],cls):art('p',t.x,cls);
/* pictures further down the page are drawn when they come near */
let waiting=[];
const later=key=>`<span class="pic" data-art="${esc(key)}"></span>`;
const seer='IntersectionObserver' in window?new IntersectionObserver(l=>{for(const e of l)if(e.isIntersecting){seer.unobserve(e.target);paintArt(e.target);}},{rootMargin:'300px'}):null;
function paintArt(e){const k=e.dataset.art;e.innerHTML=k[0]==='i'&&k[1]===':'||k[0]==='u'?alone(k[0]==='i'?k.slice(2):k):drawThing(thing(k));}
const subOf=t=>t.key[0]==='d'?nameOfPlace(t.cc):t.key[0]==='m'?'My mixture':t.key[0]==='o'?'My food':t.unit||'';
const kcalOf=t=>S.numbers?energyText((t.v||valOf(t.x))[0]):'';
const tile=(k,i,l,sub=true)=>{const t=thing(k);return t?`<div class="tile"><button data-do="open" data-x="thing|${esc(k)}">${later(k)}<b>${esc(t.n)}</b><small>${esc([sub?subOf(t):'',kcalOf(t)].filter(Boolean).join(', '))}</small></button><button class="plus" data-do="quick" data-x="${esc(k)}" aria-label="Add ${esc(t.n)}">${icon('plus')}</button></div>`:'';};
const foodRow=k=>{const t=thing(k);return t?`<div class="row"><button class="grow fr" data-do="open" data-x="thing|${esc(k)}">${later(k)}<span class="grow"><b>${esc(t.n)}</b><small class="soft">${esc([subOf(t),kcalOf(t)].filter(Boolean).join(', '))}</small></span></button><button class="hit" data-do="quick" data-x="${esc(k)}" aria-label="Add ${esc(t.n)}">${icon('plus')}</button></div>`:'';};
const grid=(l,sub)=>`<div class="tiles">${l.map(k=>tile(k,0,0,sub)).join('')}</div>`;

/* ---------- Today ---------- */
const countdown=m=>{const s=Math.max(0,Math.ceil(m*60)),h=Math.floor(s/3600),p=n=>String(n).padStart(2,'0');return h?`${h}:${p(Math.floor(s/60)%60)}:${p(s%60)}`:`${Math.floor(s/60)}:${p(s%60)}`;};
function hero(){
  const n=nextUp(),k=today(),l=mealsNow(),t=reckon(k,'MuslimWorldLeague',false);
  return `<section class="hero" id="sky"><div class="bar1"><span class="brand">${mark()}<b>Spoonrise</b></span>${round('chart-column','open','progress','Progress')}${round('settings','open','settings','Settings')}</div>
  <div class="when"><button class="date" data-do="open" data-x="place">${dateText(k)}<br>${icon('map-pin')}${esc(S.place.city)}</button>${n?`<p class="what">${esc(n.n)} in</p><div class="count num" id="count">${countdown(n.left)}</div>
  <p class="then">${n.next?'Tomorrow at ':'At '}${full(n.at)}</p>`:'<p class="what">Your day</p>'}<p class="rise num">${icon('sunrise')}${full(t.sunrise)}${icon('sunset')}${full(t.maghrib)}</p></div>
  <div class="five" style="grid-template-columns:repeat(${l.length},minmax(0,1fr))">${l.map(m=>{const e=eaten(m.id).length;return `<button data-do="fillMeal" data-x="${m.id}|${k}" class="${n&&n.id===m.id&&!n.next?'on':''}" aria-label="${esc(m.n)} ${full(toMin(m.at))}${e?', added':''}"><span>${esc(m.n)}</span><b class="num">${clock(toMin(m.at))}</b><i>${icon(e?'check':'plus')}</i></button>`;}).join('')}</div></section>`;
}
function ringSet(k){
  const v=dayVal(k),g=S.goals,gr=greens(k),d=day(k),R=S.numbers?[['Energy','sun',v[0]/g.k,`${energyText(v[0]).split(' ')[0]} of ${energyText(g.k)}`],['Protein','body',v[1]/g.p,`${Math.round(v[1])} of ${g.p} g`]]:[['Meals','sun',mealsNow().filter(m=>eaten(m.id,k).length).length/(S.meals.length||1),`${mealsNow().filter(m=>eaten(m.id,k).length).length} of ${S.meals.length}`]];
  return R.concat([['Vegetables, fruit','food',gr/400,`${Math.round(gr)} of 400 g`],['Water','care',(d.water||0)/g.water,`${d.water||0} of ${g.water}`]]);
}
const rings=l=>`<svg class="rings" viewBox="0 0 132 132" role="img" aria-label="Today so far">${l.map(([n,c,f],i)=>{const R=58-i*12,L=2*Math.PI*R,v=Math.min(1,f);return `<circle cx="66" cy="66" r="${R}" stroke="var(--${c})" opacity=".17"/><circle class="v" data-ring="${n}" data-v="${v}" data-l="${L.toFixed(1)}" cx="66" cy="66" r="${R}" stroke="var(--${c})" stroke-dasharray="${L}" stroke-dashoffset="${L*(1-v)}" opacity="${v?1:0}"/>`;}).join('')}</svg>`;
function items(k=today()){                                      // the whole day in order
  const a=mealsNow().map(m=>({id:m.id,n:m.n,k:'food',start:toMin(m.at),m,done:!!eaten(m.id,k).length,sub:eaten(m.id,k).map(x=>x.n).join(', ')||(idea(m,k)?'Idea: '+idea(m,k).n:''),ac:['fillMeal',m.id+'|'+k]}))
    .concat(S.blocks.map(b=>({id:b.id,n:b.n,k:b.id==='wake'||b.id==='sleep'?'care':'work',start:toMin(b.at),done:!!(day(k).done||{})[b.id],sub:b.m?b.m+' min':'',ac:['editBlock',b.id],tk:['block',b.id]})));
  if(S.pray.on){const t=times(k),s=day(k).salah||{};for(const p of PRAYERS)a.push({id:p,n:nameOf(p,k),k:'salah',start:t[p],done:!!s[p]&&s[p]!=='missed',sub:`Iqama ${full(iqama(p,k))}`,ac:['logSalah',p+'|'+k]});}
  return a.sort((x,y)=>x.start-y.start);
}
function todayScreen(){
  const k=today(),d=day(k),m=nowMin(),a=items(k),l=ringSet(k),hours=sleepHours(d),here=a.findIndex(b=>b.start>m),first=here<0?a.length:here,from=showPast?0:Math.max(0,first-2),pz=phoneZone();
  let want=mealsNow().find(x=>!eaten(x.id).length&&toMin(x.at)+75>m),wk=k;if(!want){wk=addDays(k,1);want=mealsNow().find(x=>!eaten(x.id,wk).length);}
  const sg=want&&idea(want,wk),pl=plants();
  return hero()+`<div class="pad">
  ${newer?`<section class="card note" ${col('food')}><span class="grow"><b>Spoonrise ${esc(newer.name)} is ready</b><br><span class="soft small">${esc(newer.note||'')}</span></span>${btn('Update','getUpdate','','main')}</section>`:''}
  ${Math.abs(offset(Date.now(),pz)-offset(Date.now()))>=30&&!S.stay?`<section class="card note" ${col('care')}><span class="grow"><b>Are you travelling?</b><br><span class="soft small">Your phone’s clock differs from ${esc(S.place.city)}.</span></span>${btn('Change place','open','place','main')}<button class="hit" data-do="stay" aria-label="Keep ${esc(S.place.city)}">${icon('x')}</button></section>`:''}
  ${sg?`<section class="card nowcard" ${col('food')}><div class="grow"><span class="chipline">${wk===k?'An idea for your':'Tomorrow’s'} ${esc(want.n.toLowerCase())}</span><h2>${esc(sg.n)}</h2><p class="soft">${sg.cc==='WW'?'Made in many countries':nameOfPlace(sg.cc)}${S.numbers?', '+energyText(valOf(sg.x)[0]):''}</p></div><button class="picbig" data-do="open" data-x="thing|${esc(sg.key)}" aria-label="See ${esc(sg.n)}">${drawThing(sg)}</button><div class="acts">${wk===k?btn(icon('check')+'I ate this','eatIdea',want.id+'|'+sg.key,'main'):btn(icon('plus')+'Plan it','eatOn',want.id+'|'+wk+'|'+sg.key,'main')}${btn(icon('shuffle')+'Another','another',want.id+'|'+wk)}</div></section>`:''}
  <section class="card duo2">${rings(l)}<div class="legend">${l.map(([n,c,,t])=>`<div ${col(c)}><i></i><span>${n}<b class="num">${t}</b></span></div>`).join('')}</div></section>
  ${S.pray.on?prayStrip():''}
  ${sec('Your day','<button data-do="open" data-x="times">Edit</button>')}
  ${from>0?`<button class="more" data-do="past">${icon('chevron-right')}Show ${from} earlier</button>`:showPast&&first>2?`<button class="more up" data-do="past">${icon('chevron-right')}Hide earlier</button>`:''}
  <div class="tl" id="tl"><span class="rail"></span><span class="fill" id="tlfill"></span><span class="here" id="tlhere"></span>
  ${a.slice(from).map(b=>{const e=b.m&&(eaten(b.id,k)[0]||idea(b.m,k));return `<div class="ev ${b.done?'done':''} ${b.start<m?'past':''}" data-s="${b.start}" ${col(b.k)}><span class="t num">${clock(b.start)}<small>${ampm(b.start)}</small></span><span class="node">${b.done?icon('check'):''}</span><button class="grow what" data-do="${b.ac[0]}" data-x="${esc(b.ac[1])}">${e?`<span class="mini">${drawThing({...e,x:e.x||[]})}</span>`:''}<span class="grow"><b>${esc(b.n)}</b><small>${esc(b.sub)}</small></span></button>${b.m?`<button class="hit" data-do="fillMeal" data-x="${b.id}|${k}" aria-label="Add food to ${esc(b.n)}">${icon('plus')}</button>`:b.tk?tick(b.done,...b.tk,b.k,b.n):tick(b.done,...b.ac,b.k,b.n)}</div>`;}).join('')}</div>
  <div class="two" style="margin-top:22px"><section class="card water" ${col('care')}><h3>Water</h3><div class="glass" aria-hidden="true"><div class="liquid" style="transform:translateY(${100-Math.min(1,(d.water||0)/S.goals.water)*88}%)"><svg viewBox="0 0 200 20" preserveAspectRatio="none"><path d="M0 10Q25 0 50 10T100 10T150 10T200 10V20H0Z"/></svg></div></div><p class="num"><b>${d.water||0}</b> of ${S.goals.water} glasses</p><div class="pm"><button data-do="water" data-x="-1" aria-label="One less">${icon('minus')}</button><button class="on" data-do="water" data-x="1" aria-label="Drank a glass">${icon('plus')}</button></div></section>
  <section class="card sleepc" ${col('care')}><h3>Sleep</h3><button data-do="sleep" class="moonbox" aria-label="Add last night"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" stroke-width="7" opacity=".17"/><circle class="v" data-ring="sleep" data-v="${Math.min(1,hours/8)}" data-l="263.9" cx="50" cy="50" r="42" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-dasharray="263.9" stroke-dashoffset="${263.9*(1-Math.min(1,hours/8))}" transform="rotate(-90 50 50)" opacity="${hours?1:0}"/><path d="M57 34a17 17 0 1 0 10 25 14 14 0 0 1-10-25Z" fill="currentColor"/></svg></button><p class="num">${hours?`<b>${Math.floor(hours)} h ${Math.round(hours%1*60)} m</b>`:'<b>Last night?</b>'}</p><button class="soft small" style="min-height:40px" data-do="sleep">${hours?'Change':'Add it'}</button></section></div>
  ${sec('Plants this week',`<span class="soft num">${pl.length} different</span>`)}<section class="card">${pl.length?`<div class="shelf">${pl.slice(0,24).map(i=>`<span title="${esc(ingr(i).name)}">${later(i[1]===':'?i:'i:'+i)}</span>`).join('')}</div>`:''}<p class="soft small">Grains, vegetables, fruit, beans, nuts and seeds you ate in the last seven days. A wide mix feeds you better than a lot of one thing.</p></section></div>`;
}
const prayStrip=()=>{const k=today(),t=times(k),s=day(k).salah||{},n=moment();return `<section class="card pray5" ${col('salah')}><button class="ph" data-do="open" data-x="prayer"><b>Prayer times</b><span class="soft small">${nameOf(n.p,n.key)}${n.kind==='iqama'?' iqama':''} ${full(n.at)}</span>${icon('chevron-right')}</button><div>${PRAYERS.map(p=>`<button data-do="logSalah" data-x="${p}|${k}" class="${n.p===p&&n.key===k?'on':''}" aria-label="${nameOf(p,k)} ${full(t[p])}${s[p]?', '+HOW[s[p]][0]:''}"><span>${nameOf(p,k)}</span><b class="num">${clock(t[p])}</b><i>${s[p]?icon(s[p]==='missed'?'x':'check'):''}</i></button>`).join('')}</div></section>`;};
function placeNow(){                                            // how far down the day we are
  const tl=$('#tl');if(!tl)return;const m=nowMin(),ev=[...tl.querySelectorAll('.ev')];if(!ev.length)return;
  const mid=e=>e.offsetTop+e.querySelector('.node').offsetTop+11,first=mid(ev[0]),last=mid(ev[ev.length-1]);let y=first;
  for(let i=0;i<ev.length;i++){const s=+ev[i].dataset.s,n=ev[i+1]?+ev[i+1].dataset.s:1440;if(m>=s){const a=mid(ev[i]),b=ev[i+1]?mid(ev[i+1]):a+20;y=a+(b-a)*Math.min(1,(m-s)/Math.max(1,n-s));}}
  if(m<+ev[0].dataset.s)y=first-14;
  tl.querySelector('.rail').style.cssText=`top:${first}px;height:${last-first}px`;$('#tlfill').style.cssText=`top:${first}px;height:${Math.max(0,Math.min(last,y)-first)}px`;$('#tlhere').style.transform=`translateY(${y}px)`;
}

/* ---------- My food ---------- */
const bar=(n,v,g,unit,c)=>`<div class="nut" ${col(c)}><span>${n}</span><b class="num">${unit==='e'?energyText(v):Math.round(v)+' g'}${g?` <small class="soft">of ${unit==='e'?energyText(g):g+' g'}</small>`:''}</b>${g?`<div class="bar"><i style="width:${Math.min(100,v/g*100)}%"></i></div>`:''}</div>`;
const logRow=(it,i,k)=>`<button class="row" data-do="editItem" data-x="${i}|${k}"><span class="mini">${drawThing({...it,x:it.x||[]})}</span><span class="grow"><b>${esc(it.n)}</b><br><span class="soft small num">${it.v?`${it.q} × ${it.g?grams(it.g):'portion'}`:grams(weigh(it.x)*it.q)}${S.numbers?', '+energyText(itemVal(it)[0]):''}</span></span>${icon('pencil')}</button>`;
function foodScreen(){
  const k=foodDay,log=dayLog(k),v=dayVal(k),is=k===today(),all=log.filter(x=>x.x&&x.x.length).flatMap(x=>x.x.map(([i,g])=>[i,g*x.q])),sum=[...all.reduce((m,[i,g])=>m.set(i,(m.get(i)||0)+g),new Map())].sort((a,b)=>b[1]-a[1]);
  return `<div class="stagewrap foodw" ${col('food')}>${head('My food',round('search','find','','Search all foods'))}
  <div class="days">${Array.from({length:7},(_,i)=>{const x=addDays(today(),i-5),c=S.meals.filter(m=>eaten(m.id,x).length).length;return `<button class="${x===k?'on':''}" data-do="foodDay" data-x="${x}" aria-label="${dateText(x)}"><span>${dateText(x,{weekday:'short'})}</span><i class="${c&&c>=S.meals.length?'did':c?'has':''}">${c&&c>=S.meals.length?icon('check'):''}</i></button>`;}).join('')}</div>
  <div class="plate">${log.length?art('p',sum.length?sum.slice(0,14):[]):art('p',[])}</div>
  <div class="pad onstage"><h1>${log.length?(is?'Your plate today':'Your plate, '+dateText(k,{weekday:'long'})):is?'An empty plate':dateText(k,{weekday:'long',day:'numeric',month:'long'})}</h1><p class="soft">${log.length?`${log.length} ${log.length===1?'food':'foods'}, ${Math.round(greens(k))} g of vegetables and fruit`:'Add what you eat below. Tap an idea, or search every food.'}</p></div></div>
  <div class="pad" ${col('food')}>${mealsNow().map(m=>{const e=log.map((it,i)=>[it,i]).filter(([it])=>it.s===m.id),g=idea(m,k);return `<div class="sec"><h2>${esc(m.n)} <span class="soft num at">${full(toMin(m.at))}</span></h2><button data-do="fillMeal" data-x="${m.id}|${k}">Add</button></div><div class="card list">${e.map(([it,i])=>logRow(it,i,k)).join('')}${!e.length&&g?`<div class="row"><button class="grow fr" data-do="ideaOpen" data-x="${m.id}|${k}|${esc(g.key)}"><span class="mini">${drawThing(g)}</span><span class="grow"><small class="soft">Idea</small><b>${esc(g.n)}</b></span></button><button class="hit" data-do="another" data-x="${m.id}|${k}" aria-label="Another idea">${icon('shuffle')}</button><button class="hit" data-do="eatOn" data-x="${m.id}|${k}|${esc(g.key)}" aria-label="Add ${esc(g.n)}">${icon('plus')}</button></div>`:''}</div>`;}).join('')}
  ${log.some(x=>!mealBy(x.s))?sec('Other')+`<div class="card list">${log.map((it,i)=>mealBy(it.s)?'':logRow(it,i,k)).join('')}</div>`:''}
  ${S.numbers?sec('Nutrition')+`<section class="card nuts">${bar('Energy',v[0],S.goals.k,'e','sun')}${bar('Protein',v[1],S.goals.p,'g','body')}${bar('Fibre',v[4],S.goals.b,'g','food')}${bar('Carbohydrate',v[2],0,'g','work')}${bar('Fat',v[3],0,'g','work')}</section>`:''}
  <p class="soft small" style="margin:14px 4px">Values are estimates from typical recipes. The amounts to aim for are for an average adult; change them in Settings.</p></div>`;
}

/* ---------- World: every dish and every food ---------- */
const REGIONS=['Africa','Asia','Europe','North America','Central America and Caribbean','South America','Oceania'];
const countDishes=cc=>DISHES.filter(d=>d.cc===cc&&allowed(d.x)).length;
const field=(id,ph)=>`<label class="search">${icon('search')}<input id="${id}" type="search" placeholder="${ph}" value="${esc(find)}" aria-label="${ph}" autocomplete="off" enterkeyhint="search"></label>`;
function results(){
  const r=search(find);if(!r)return '';const none=!r.mine.length&&!r.dishes.length&&!r.foods.length&&!r.withIt.length&&!r.more.length,rows=(t,l)=>l.length?sec(t)+`<div class="card list">${l.map(foodRow).join('')}</div>`:'';
  return none?`<div class="card" style="margin-top:16px"><h3>Nothing called “${esc(find)}”</h3><p class="soft" style="margin:4px 0 14px">Try another spelling, or add it yourself.${left().size?' Foods outside your diet are hidden.':''}</p><div class="two">${btn('Mix it','newMix')}${btn('From a label','label')}</div></div>`:
  rows('Mine',r.mine)+rows('Dishes',r.dishes)+rows('Single foods',r.foods)+rows('Made with it',r.withIt.slice(0,12))+rows('More foods',r.more)+`<div style="margin-top:16px">${btn(icon('plus')+'Not here? Add from a label','label')}</div>`;
}
function browse(){
  const cc=S.place.cc,home=DISHES.filter(d=>d.cc===cc&&allowed(d.x)),r=region||(COUNTRY.get(cc)||{}).r||'Asia',l=COUNTRIES.filter(c=>c[2]===r&&DISH_ROWS[c[0]]);
  return `${home.length?sec(`From ${/^(United|Dominican Rep|Central African|DR |Netherlands|Philippines|Maldives|Bahamas|Gambia|Comoros|Seychelles|Republic|Czech Rep|Vatican)|Islands$/.test(nameOfPlace(cc))?'the ':''}${esc(nameOfPlace(cc))}`)+grid(home.slice(0,6).map(d=>d.key),false)+(home.length>6?`<div style="margin-top:12px">${btn(`All ${home.length}`,'open','country|'+cc)}</div>`:''):''}
  ${sec('Around the world')}<div class="scroll">${REGIONS.map(x=>chip(x===r,x,'region',x)).join('')}</div>
  <div class="tiles c3">${l.map(([c,n])=>{const d=DISHES.find(z=>z.cc===c&&allowed(z.x)),k=countDishes(c);return d?`<div class="tile"><button data-do="open" data-x="country|${c}">${later(d.key)}<b>${esc(n)}</b><small>${k} ${k===1?'dish':'dishes'}</small></button></div>`:'';}).join('')}</div>
  <div style="margin-top:14px">${btn('Dishes made in many countries','open','country|WW')}</div>`;
}
const dietLine=()=>{const l=[S.style!=='all'?STYLES[S.style][0]:'',...S.no.map(f=>'no '+AVOID[f].toLowerCase())].filter(Boolean);return l.length?`<button class="diet" data-do="open" data-x="diet">${icon('leaf')}<span class="grow">${esc(l.join(', '))}</span>${icon('pencil')}</button>`:'';};
const worldScreen=()=>head('World',round('leaf','open','diet','Diet and allergies'))+`<div class="pad" ${col('care')}>${field('find','Search any food or dish')}${dietLine()}<div id="hits">${find?results():browse()}</div></div>`;
const PAGES={};
PAGES.country=cc=>{const all=DISHES.filter(d=>d.cc===cc),l=all.filter(d=>allowed(d.x));return head(esc(nameOfPlace(cc)),round('x','close','','Close'))+`<div class="pad" ${col('care')}>${l.length<all.length?`<p class="soft" style="margin:-6px 0 14px">${all.length-l.length} hidden because of your diet.</p>`:''}${l.length?grid(l.map(d=>d.key),false):'<p>No dish here fits your diet yet.</p>'}</div>`;};

/* one food: how much, what is in it, and where it goes */
let amount=1;
PAGES.thing=key=>{
  const t=thing(key);if(!t)return head('Gone',round('x','close','','Close'))+'<div class="pad"><p>This food was deleted.</p></div>';
  const v=(t.v||valOf(t.x)).map(n=>n*amount),w=t.v?t.g||0:weigh(t.x),g=goal(),has=[...flagsOf(t.x)].map(f=>CONTAINS[f]).filter(Boolean),one=t.key[0]==='i'||t.key[0]==='u';
  return `<div class="stagewrap foodw" ${col('food')}><header class="top"><span class="grow"></span>${t.key[0]==='m'?round('trash-2','delMix',key.slice(2),'Delete'):t.key[0]==='o'?round('trash-2','delOwn',key.slice(2),'Delete'):''}${round('x','close','','Close')}</header><div class="plate big">${drawThing(t)}${/[pbrn]/.test(t.f||'')?'<span class="steam"><i></i><i></i><i></i></span>':''}</div>
  <div class="pad onstage"><p class="soft">${t.key[0]==='d'?(t.cc==='WW'?'Made in many countries':`<button data-do="open" data-x="country|${t.cc}">${esc(nameOfPlace(t.cc))}</button>`):esc(subOf(t))}</p><h1>${esc(t.n)}</h1></div></div>
  <div class="pad" ${col('food')}><section class="card" style="margin-top:14px"><div class="row"><span class="grow"><b>How much</b><br><span class="soft small num" id="amw">${w?grams(w*amount):''}</span></span>${stepper('amt',amountText(),'amount')}</div>${w?`<label class="row gram"><span class="grow">Or weigh it, in ${S.unit==='oz'?'ounces':'grams'}</span><input class="in1" id="gram" type="number" inputmode="decimal" min="1" max="3000" value="${S.unit==='oz'?(w*amount/28.35).toFixed(1):Math.round(w*amount)}"></label>`:''}
  <div class="scroll" style="margin-top:6px">${mealsNow().map(m=>chip(m.id===g.meal,esc(m.n),'pickMeal',m.id)).join('')}</div>${btn(icon('plus')+`Add${mealBy(g.meal)?' to '+esc(mealBy(g.meal).n.toLowerCase()):''}${g.day===today()?'':', '+dateText(g.day,{weekday:'long'})}`,'add',key,'main big1')}</section>
  ${S.numbers?`<section class="card nuts" id="nuts">${nutBars(v)}</section>`:''}
  ${one||!t.x.length?'':sec('What is in it',`<button data-do="remix" data-x="${esc(key)}">Change the mix</button>`)+`<div class="card list">${t.x.slice().sort((a,b)=>b[1]-a[1]).map(([i,q])=>`<button class="row" data-do="open" data-x="thing|${esc(i[1]===':'?i:'i:'+i)}"><span class="mini">${alone(i)}</span><span class="grow">${esc(ingr(i).name)}</span><span class="soft num">${grams(q)}</span></button>`).join('')}</div>`}
  ${needsNote(t.x)?'<p class="card note2">Use vegetable broth to keep it in your diet.</p>':''}
  ${has.length?`<p class="soft small" style="margin:14px 4px"><b>Contains</b> ${has.join(', ')}. </p>`:''}<p class="soft small" style="margin:14px 4px">${one?'':'Recipes differ from home to home, so this is a typical version. '}If you have an allergy, always check the label or ask the cook.</p></div>`;
};
const amountText=()=>({.25:'¼',.5:'½',.75:'¾'}[amount]||(Math.abs(amount-Math.round(amount))<.01?String(Math.round(amount)):amount.toFixed(amount%.5?2:1)));
const nutBars=v=>bar('Energy',v[0],0,'e','sun')+bar('Protein',v[1],0,'g','body')+bar('Carbohydrate',v[2],0,'g','work')+bar('Fat',v[3],0,'g','work')+bar('Fibre',v[4],0,'g','food');
/* choosing food for one meal */
PAGES.fill=()=>{
  const g=into,m=mealBy(g.meal),l=pool(m.k),p=hash(g.day+m.id)%(l.length||1),ideas=Array.from({length:Math.min(6,l.length)},(_,i)=>l[(p+i+(S.idea[g.day+m.id]||0))%l.length].key),rec=[...new Set(Object.keys(S.days).sort().reverse().slice(0,21).flatMap(k=>dayLog(k).slice().reverse().map(x=>x.key)))].filter(k=>k&&thing(k)&&!ideas.includes(k)).slice(0,8),mine=S.mixes.map(x=>'m:'+x.id).filter(k=>!rec.includes(k));
  return head(esc(m.n)+(g.day===today()?'':`<br><span class="soft" style="font-size:17px">${dateText(g.day)}</span>`),round('x','close','','Close'))+`<div class="pad" ${col('food')}>${field('find2','Search any food or dish')}${dietLine()}<div id="hits">${find?results():`${eaten(g.meal,g.day).length?sec('Added')+`<div class="card list">${dayLog(g.day).map((it,i)=>it.s===g.meal?logRow(it,i,g.day):'').join('')}</div>`:''}
  ${rec.length?sec('Eaten before')+`<div class="card list">${rec.map(foodRow).join('')}</div>`:''}${sec('Ideas',`<button data-do="another" data-x="${m.id}|${g.day}">Show others</button>`)}${grid(ideas)}${mine.length?sec('My mixtures')+`<div class="card list">${mine.map(foodRow).join('')}</div>`:''}<div class="two" style="margin-top:18px">${btn(icon('plus')+'Make a mix','newMix')}${btn(icon('tag')+'From a label','label')}</div>`}</div></div>`;
};

/* ---------- Mix: put anything together ---------- */
const draftNow=()=>S.draft||(S.draft={n:'',f:'p',x:[],serves:1});
function mixScreen(){
  const d=draftNow(),v=valOf(d.x,1/d.serves),has=[...flagsOf(d.x)].map(f=>CONTAINS[f]).filter(Boolean);
  return `<div class="stagewrap foodw" ${col('body')}>${head('Mix',round('shuffle','surprise','','Surprise me'),d.x.length?round('rotate-ccw','clearMix','','Start again'):'')}
  <div class="plate" id="mixart">${art(d.f,d.x)}</div><div class="scroll forms">${Object.entries(FORMS).map(([k,n])=>chip(d.f===k,n,'form',k)).join('')}</div>
  <div class="pad onstage"><h1>${d.x.length?esc(d.n||autoName(d.x)):'Mix anything'}</h1><p class="soft">${d.x.length?`${grams(weigh(d.x)/d.serves)} ${d.serves>1?'each, ':''}${S.numbers?(d.serves>1?'':', ').replace(/^, /,'· ')+energyText(v[0])+', '+Math.round(v[1])+' g protein':''}`.trim():`${ING.size} ingredients and ${Math.floor(singles().length/100)*100}+ more foods. Put them together and see the plate and its numbers change.`}</p></div></div>
  <div class="pad" ${col('body')}><div class="card list mixl">${d.x.map(([id,g],n)=>{const i=ingr(id);return `<div class="row"><span class="mini">${alone(id)}</span><button class="grow" data-do="editIng" data-x="${n}"><b>${esc(i.name)}</b><br><span class="soft small num">${id[1]===':'?'':unitText(i,g)+', '}${grams(g)}</span></button><div class="step sm"><button data-do="ing" data-x="${n}|-1" aria-label="Less ${esc(i.name)}">${icon('minus')}</button><button data-do="ing" data-x="${n}|1" aria-label="More ${esc(i.name)}">${icon('plus')}</button></div></div>`;}).join('')}<button class="row addi" data-do="addIng">${icon('plus')}<b class="grow">Add an ingredient</b></button></div>
  ${d.x.length?`<section class="card"><div class="row" style="padding-top:0"><span class="grow">Serves</span>${stepper('sv',d.serves,'serves')}</div><div class="two">${btn(icon('heart')+'Save','saveMix')}${btn(icon('plus')+'I ate this','eatMix','','main')}</div></section>${S.numbers?`<section class="card nuts">${nutBars(v)}</section>`:''}${has.length?`<p class="soft small" style="margin:14px 4px"><b>Contains</b> ${has.join(', ')}.</p>`:''}`:
  `<div style="margin-top:12px">${btn(icon('shuffle')+'Surprise me','surprise','','main big1')}</div>`}
  ${S.mixes.length?sec('My mixtures')+grid(S.mixes.slice().reverse().map(x=>'m:'+x.id)):''}
  ${sec('Start from a dish')}<div class="tiles">${DISHES.filter(x=>allowed(x.x)&&x.x.length>3).filter((x,i,a)=>(i-hash(today()+x.cc)%7)%Math.max(1,Math.floor(a.length/4))===0).slice(0,4).map(x=>`<div class="tile"><button data-do="remix" data-x="${esc(x.key)}">${later(x.key)}<b>${esc(x.n)}</b><small>${esc(nameOfPlace(x.cc))}</small></button></div>`).join('')}</div></div>`;
}
const GROUPS={G:'Grains',B:'Bread',V:'Vegetables',M:'Meat',F:'Fish',L:'Beans and soy',D:'Dairy and egg',R:'Fruit',N:'Nuts and seeds',O:'Oils',S:'Sauces',W:'Sweet',K:'Drinks'};
let ingFind='',ingGroup='';
PAGES.pick=()=>{const no=left();return head('Add an ingredient',round('x','close','','Close'))+`<div class="pad" ${col('body')}><label class="search">${icon('search')}<input id="find3" type="search" placeholder="Search ingredients" value="${esc(ingFind)}" aria-label="Search ingredients" autocomplete="off"></label><div class="scroll" style="margin-top:12px">${Object.entries(GROUPS).filter(([g])=>[...ING.values()].some(i=>i.group===g&&allowed([[i.id,1]],no))).map(([g,n])=>chip(ingGroup===g,n,'ingGroup',g)).join('')}</div><div id="hits3">${ingHits()}</div></div>`;};
function ingHits(){
  const no=left(),q=ingFind.trim(),have=new Set(draftNow().x.map(x=>x[0])),r=q&&search(q,30);
  const l=(q?r.foods.map(k=>k.slice(2)):[...ING.values()].filter(i=>(!ingGroup||i.group===ingGroup)&&allowed([[i.id,1]],no)).map(i=>i.id));
  return `<div class="tiles c3">${l.map(id=>`<div class="tile ${have.has(id)?'in':''}"><button data-do="putIng" data-x="${esc(id)}">${later('i:'+id)}<b>${esc(ING.get(id).name)}</b></button></div>`).join('')}</div>${q&&r.more.length?sec('More foods')+`<div class="card list">${r.more.map(k=>`<button class="row" data-do="putIng" data-x="${esc(k)}">${later(k)}<span class="grow">${esc(k.slice(2))}</span>${icon('plus')}</button>`).join('')}</div>`:''}${q&&!l.length&&!r.more.length?'<p class="soft" style="margin-top:18px">Nothing with that name. Try another spelling.</p>':''}`;
}

/* ---------- prayer times, for people who turn them on ---------- */
function streak(){const all=k=>{const s=day(k).salah||{};return PRAYERS.every(p=>s[p]&&s[p]!=='missed');};let n=0,k=today();if(all(k))n++;for(k=addDays(k,-1);all(k);k=addDays(k,-1))n++;return n;}
PAGES.prayer=()=>{
  const k=prayDay,t=times(k),log=day(k).salah||{},n=moment(),is=k===today();
  return head('Prayer times',round('settings','open','prayset','Settings'),round('x','close','','Close'))+`<div class="pad" ${col('salah')}>
  <section class="card nexts"><div class="grow"><span class="chipline">${n.kind==='iqama'?'Iqama is next':'Next azan'}</span><h2>${nameOf(n.p,n.key)}</h2><div class="big num" id="count2">${countdown(n.left)}</div><p class="soft">${n.kind==='iqama'?`Iqama ${full(n.at)}`:`Azan ${full(n.at)}, iqama ${full(iqama(n.p,n.key))}`}</p></div></section>
  <div class="daybar"><button class="round" data-do="prayMove" data-x="-1" aria-label="Day before">${icon('chevron-left')}</button><div><b>${is?'Today, ':''}${dateText(k,{weekday:is?undefined:'long',day:'numeric',month:'long'})}</b><span class="soft small">${hijri(k)}, expected</span></div><button class="round" data-do="prayMove" data-x="1" aria-label="Day after">${icon('chevron-right')}</button></div>
  <div class="card list salah">${['fajr','sunrise','dhuhr','asr','maghrib','isha'].map(p=>p==='sunrise'?`<div class="row thin"><span class="grow soft">Sunrise, Fajr ends</span><span class="soft num">${full(t.sunrise)}</span></div>`:
    `<div class="row ${is&&n.p===p&&n.key===k?'next':''}">${k>today()?'':tick(log[p]&&log[p]!=='missed','logSalah',p+'|'+k,'salah',nameOf(p,k),log[p]==='missed')}<button class="grow" data-do="logSalah" data-x="${p}|${k}"><h3>${nameOf(p,k)}</h3><span class="soft small">${log[p]?HOW[log[p]][0]:''}</span></button><button data-do="iqama" data-x="${isJumuah(p,k)?'jumuah':p}" class="times"><b class="num">${full(t[p])}</b><span class="num">Iqama ${full(iqama(p,k))}</span></button></div>`).join('')}</div>
  <p class="soft small" style="margin:12px 4px">${acju()?`ACJU times for ${esc(zone().districts)}.`:`Calculated for ${esc(S.place.city)}: ${METHODS[method()]}. If your mosque prints a timetable, follow that.`}${t.guess||Math.abs(S.place.lat)>60?' This far from the equator some times are estimates.':''} Tap a time to set your mosque’s iqama.</p>
  <button class="card row link" data-do="open" data-x="qibla"><span class="badge">${icon('compass')}</span><span class="grow"><b>Qibla</b><br><span class="soft small">${Math.round(qibla())}° from true north</span></span>${icon('chevron-right')}</button>
  ${sec('This week',`<span class="soft">${streak()} ${streak()===1?'day':'days'} with all five</span>`)}
  <div class="card week"><div class="wk"><span></span>${Array.from({length:7},(_,i)=>`<span class="soft small">${dateText(addDays(today(),i-6),{weekday:'narrow'})}</span>`).join('')}
  ${PRAYERS.map(p=>`<span class="small nm">${nameOf(p,'2027-01-02')}</span>`+Array.from({length:7},(_,i)=>{const s=(day(addDays(today(),i-6)).salah||{})[p];return `<i class="${s||''}" title="${s?HOW[s][0]:'Nothing yet'}"></i>`;}).join('')).join('')}</div>
  <div class="keys small soft"><span><i class="jamaah"></i>Jamaah</span><span><i class="alone"></i>On time</span><span><i class="late"></i>Late</span><span><i class="missed"></i>Make up</span></div></div></div>`;
};
const iq=v=>typeof v==='string'?full(toMin(v)):`${v} min after azan`;
PAGES.prayset=()=>{const lk=S.place.cc==='LK';return head('Prayer settings',round('x','back','prayer','Back'))+`<div class="pad"><div class="card list">${sw('Show prayer times',S.pray.on,'pray')}${line('Times from',acju()?'ACJU timetable':METHODS[method()],'method')}${acju()?line('Area',esc(zone().name),'zone')+line('Timetable',`checked ${dateText(table().checked,{day:'numeric',month:'short',year:'numeric'})}`,'fetchTimes'):''}${line('Asr',S.pray.asr==='hanafi'?'Hanafi':'Shafi’i, Maliki, Hanbali','asr')}${line('Hijri date',hijri(today()),'hijri')}</div>
  ${sec('Iqama at your mosque')}<div class="card list">${['fajr','dhuhr','jumuah','asr','maghrib','isha'].map(p=>line(p==='dhuhr'&&lk?'Luhr':NAMES[p],iq(S.pray.iqama[p]),'iqama',p)).join('')}</div>
  ${native?sec('Alerts')+`<div class="card list">${sw('At the azan time',S.alerts.azan,'alert:azan')}${sw('Before iqama',S.alerts.iqama,'alert:iqama',`${S.alerts.before} minutes before`)}</div>`:''}</div>`;};
let facing=null;
PAGES.qibla=()=>{
  const q=qibla(),ticks=Array.from({length:72},(_,i)=>`<path d="M150 ${i%6?16:12}V${i%18?26:32}" transform="rotate(${i*5} 150 150)" stroke="var(--soft)" stroke-width="${i%18?1.5:3}" opacity="${i%6?.45:1}"/>`).join('');
  return head('Qibla',round('x','back','prayer','Back'))+`<div class="pad" style="text-align:center"><p id="qmsg" aria-live="polite" style="min-height:48px;font-size:19px;font-weight:600">${native?'Hold your phone flat':'The moving compass works in the Android app. Here, use the degrees below.'}</p>
  <div class="dial"><svg viewBox="0 0 300 300"><circle cx="150" cy="150" r="146" fill="var(--card)" stroke="var(--line)" stroke-width="2"/><g id="rose">${ticks}${[['N',0],['E',90],['S',180],['W',270]].map(([t,d])=>`<text x="150" y="54" transform="rotate(${d} 150 150)" text-anchor="middle" font-size="19" font-weight="650" fill="${t==='N'?'var(--body)':'var(--soft)'}">${t}</text>`).join('')}
  <g transform="rotate(${q} 150 150)"><path d="M150 150V84" stroke="var(--salah)" stroke-width="6" stroke-linecap="round"/><g transform="translate(150 66)"><rect x="-17" y="-17" width="34" height="34" rx="4" fill="#17191D" stroke="var(--card)" stroke-width="2"/><path d="M-17 -6H17" stroke="#D9B45A" stroke-width="4"/></g></g></g><circle cx="150" cy="150" r="9" fill="var(--salah)"/><path d="M150 0l10 16h-20z" fill="var(--ink)"/></svg></div>
  <p><b class="num">${Math.round(q)}°</b> <span class="soft">from true north, for ${esc(S.place.city)}</span></p><p class="soft small" style="margin-top:14px">If it feels wrong, move away from metal and magnets, then turn the phone in a figure of eight a few times.</p></div>`;
};
window.heading=(deg,good)=>{                                    // Android calls this as the phone turns
  if(page!=='qibla')return;if(facing==null)facing=deg;facing+=(((deg-facing)%360+540)%360-180)*.25;
  const r=$('#rose');if(!r)return;r.style.transform=`rotate(${-facing}deg)`;
  const off=((qibla()-facing)%360+540)%360-180,near=Math.abs(off)<4,msg=good===false?'Compass needs a figure of eight':near?'You are facing the qibla':`Turn ${off>0?'right':'left'}`;
  if($('#qmsg').textContent!==msg){$('#qmsg').textContent=msg;$('#qmsg').style.color=near&&good!==false?'var(--food)':'';if(near&&native)native.buzz(40);}
};

/* ---------- progress, times, diet, place, settings ---------- */
function columns(title,f,g,c,unit){
  const l=Array.from({length:7},(_,i)=>addDays(today(),i-6)),v=l.map(f),n=v.filter(Boolean),top=Math.max(g*1.15,...v);
  return `<section class="card" ${col(c)}><div class="chh"><h3>${title}</h3><span class="soft num">${n.length?unit(n.reduce((a,b)=>a+b,0)/n.length)+' a day':'Nothing yet'}</span></div><div class="cols">${v.map((x,i)=>`<div title="${dateText(l[i])}: ${unit(x)}"><span><i style="height:${x/top*100}%"></i></span><small class="soft">${dateText(l[i],{weekday:'narrow'})}</small></div>`).join('')}<em style="bottom:${22+g/top*96}px"></em></div></section>`;
}
PAGES.progress=()=>{
  const pl=plants(),seen=new Set(Object.values(S.days).flatMap(d=>(d.log||[]).map(x=>x.key&&x.key[0]==='d'?x.key.split(':')[1]:'')).filter(x=>x&&x!=='WW')),logged=Object.values(S.days).filter(d=>(d.log||[]).length).length,stat=(v,t)=>`<div class="card" style="margin:0"><div class="big">${v}</div><p class="soft small" style="margin-top:4px">${t}</p></div>`;
  return head('Progress',round('x','close','','Close'))+`<div class="pad"><div class="two">${stat(seen.size,seen.size===1?'country tasted':'countries tasted')}${stat(pl.length,'different plants this week')}${stat(logged,logged===1?'day of food saved':'days of food saved')}${stat(S.mixes.length,S.mixes.length===1?'mixture made':'mixtures made')}</div>
  ${sec('Last 7 days','<span class="soft small">The line is your goal</span>')}${columns('Vegetables and fruit',greens,400,'food',grams)}${S.numbers?columns('Protein',k=>dayVal(k)[1],S.goals.p,'body',v=>Math.round(v)+' g')+columns('Fibre',k=>dayVal(k)[4],S.goals.b,'sun',v=>Math.round(v)+' g'):''}${columns('Water',k=>day(k).water||0,S.goals.water,'care',v=>(Math.round(v*10)/10)+' glasses')}${columns('Sleep',k=>sleepHours(day(k)),7,'care',v=>v.toFixed(1)+' h')}
  ${seen.size?sec('Countries tasted')+`<div class="scroll wrapc">${[...seen].map(c=>chip(false,esc(nameOfPlace(c)),'open','country|'+c)).join('')}</div>`:''}</div>`;
};
PAGES.times=()=>head('Your day',round('x','close','','Close'))+`<div class="pad">${sec('Meals',S.meals.length<6?'<button data-do="editMeal">Add</button>':'').replace('class="sec"','class="sec" style="margin-top:0"')}<div class="card list">${mealsNow().map(m=>line(esc(m.n),full(toMin(m.at)),'editMeal',m.id)).join('')}</div>
  ${sec('Other parts','<button data-do="editBlock">Add</button>')}<div class="card list">${S.blocks.slice().sort((a,b)=>toMin(a.at)-toMin(b.at)).map(b=>line(esc(b.n),full(toMin(b.at)),'editBlock',b.id)).join('')}</div></div>`;
const dietPart=()=>`<div class="pick">${Object.entries(STYLES).map(([k,[n]])=>`<button class="${S.style===k?'on':''}" data-do="style" data-x="${k}">${n}</button>`).join('')}</div><h3 style="margin:22px 0 10px">Leave out</h3><div class="scroll wrapc">${Object.entries(AVOID).map(([k,n])=>chip(S.no.includes(k)||STYLES[S.style][1].includes(k),n,'no',k)).join('')}</div>`;
PAGES.diet=()=>head('Diet and allergies',round('x','close','','Close'))+`<div class="pad" ${col('food')}>${dietPart()}<p class="soft small" style="margin:20px 4px">${DISHES.filter(d=>allowed(d.x)).length} of ${DISHES.length} dishes fit. This sorts by typical ingredients. It cannot see how food was prepared, whether meat is halal or kosher, or traces of an allergen, so check the label or ask.</p></div>`;
const optsC=cc=>COUNTRIES.map(([c,n])=>`<option value="${c}" ${c===cc?'selected':''}>${esc(n)}</option>`).join(''),optsT=(cc,city)=>CITIES[cc].map(([n],i)=>[n,i]).sort((a,b)=>a[0].localeCompare(b[0])).map(([n,i])=>`<option value="${i}" ${n===city?'selected':''}>${esc(n)}</option>`).join('');
const placePart=p=>`<label class="f">Country<select id="wc">${optsC(p.cc)}</select></label><label class="f">Nearest city<select id="wt">${optsT(p.cc,p.city)}</select></label>`;
PAGES.place=()=>head('Your place',round('x','close','','Close'))+`<div class="pad" ${col('care')}><p class="soft" style="margin:-6px 0 4px">Sets your clock, sunrise and food ideas. It stays on this phone.</p>${placePart(S.place)}<div style="margin-top:18px">${btn('Save','savePlace','','main big1')}</div></div>`;
PAGES.settings=()=>{
  const A=S.alerts,ok=!native||native.canAlert(),seg=(k,l)=>`<div class="seg">${l.map(([v,n])=>`<button class="${String(S[k])===v?'on':''}" data-do="set" data-x="${k}|${v}">${n}</button>`).join('')}</div>`;
  return head('Settings',round('x','close','','Close'))+`<div class="pad"><div class="card list">${line('Place',esc(S.place.city+', '+nameOfPlace(S.place.cc)),'open','place')}${line('Diet and allergies',STYLES[S.style][0]+(S.no.length?` +${S.no.length}`:''),'open','diet')}${line('Meal and day times',`${S.meals.length} meals`,'open','times')}${line('Prayer times',S.pray.on?'On':'Off','open','prayset')}</div>
  ${sec('Food ideas from')}${seg('from',[['home','My country'],['region','My region'],['world','Everywhere']])}
  ${native?sec('Reminders')+`${ok?'':`<div class="card" style="margin-bottom:12px"><p style="margin-bottom:12px">Reminders are off for Spoonrise on this phone.</p>${btn(icon('bell')+'Turn on reminders','askAlert','','main')}</div>`}<div class="card list">${sw('Meals',A.meal,'alert:meal','With an idea of what to eat')}${sw('Water',A.water,'alert:water','Every two hours in the day')}${sw('Bedtime and my own parts',A.sleep,'alert:sleep')}${line('If reminders come late','','battery')}</div>`:''}
  ${sec('Goals for a day')}<div class="card list">${sw('Show nutrition numbers',S.numbers,'numbers','Off shows food, variety and water only')}${S.numbers?`<div class="row"><span class="grow">Energy</span>${stepper('gk',energyText(S.goals.k).split(' ')[0],'goal','k')}</div><div class="row"><span class="grow">Protein, g</span>${stepper('gp',S.goals.p,'goal','p')}</div><div class="row"><span class="grow">Fibre, g</span>${stepper('gb',S.goals.b,'goal','b')}</div>`:''}<div class="row"><span class="grow">Glasses of water</span>${stepper('gw',S.goals.water,'goal','water')}</div></div><p class="soft small" style="margin:10px 4px">These start at common reference amounts for an average adult. Children, pregnancy and illness need different ones, so ask a dietitian or doctor.</p>
  ${sec('Units')}<div class="stack">${seg('h24',[['false','12 hour'],['true','24 hour']])}${seg('unit',[['g','Grams'],['oz','Ounces']])}${seg('energy',[['kcal','kcal'],['kJ','kJ']])}</div>
  ${sec('Look')}${seg('theme',[['auto','Day and night'],['light','Light'],['dark','Dark']])}
  ${sec('Your data')}<div class="card"><p class="soft" style="margin-bottom:12px">${{saved:'Saved privately to your Claude account. Only you can see it.',waiting:'Saving to your Claude account…',full:'Your account storage is full, so changes stay in this browser.',local:native?'Everything stays on this phone. Save a copy before you change phones.':'Saved in this browser only.'}[window.Sync?Sync.state:'local']}</p><div class="two">${btn('Save a copy','backup')}${btn('Restore','restore')}</div></div>
  ${sec('About')}<div class="card list">${native?line('Version',newer?`${esc(newer.name)} is ready`:native.version(),newer?'getUpdate':'checkNew'):''}${line('Where the numbers come from','','open','about')}</div><p class="soft small" style="margin:20px 4px;text-align:center">Spoonrise by NOUSWAKE</p></div>`;
};
PAGES.about=()=>head('About the numbers',round('x','back','settings','Back'))+`<div class="pad"><div class="card prose"><h3>Food values</h3><p>Ingredients and ${Math.floor(singles().length/100)*100}+ single foods use USDA FoodData Central, SR Legacy. ${DISHES.length} dishes are typical home portions put together from those ingredients, so each number is an estimate.</p><h3>Amounts to aim for</h3><p>2,000 kcal and 50 g of protein are the European Union’s reference intakes for an average adult. 400 g of vegetables and fruit and 25 g of fibre are what the World Health Organization advises as a minimum. Potatoes and other starchy roots are not counted as vegetables.</p><h3>Sun and prayer times</h3><p>Worked out on your phone from your city. In Sri Lanka, prayer times are the ACJU timetable. Times are for a whole city, and a mosque may differ by a few minutes.</p><h3>Privacy</h3><p>No account, no ads and no tracking. The Android app goes online only to ask GitHub for a newer version and timetable.</p></div></div>`;
/* first start, in three short steps */
let step=0,first=null;
PAGES.welcome=()=>{
  const p=first||(first=guessPlace());
  if(!step)return `<div class="hello" id="hello"><div class="hi">${mark('huge')}<h1>Spoonrise</h1><p>Food from every country, on your time. Works without internet.</p>${placePart(p)}<button class="btn main big1" data-do="step" data-x="1">Next</button></div></div>`;
  if(step===1)return `<div class="pad stepw" ${col('food')}><p class="soft">1 of 2</p><h1>What do you eat?</h1>${dietPart()}<div class="two foot">${btn('Back','step','0')}${btn('Next','step','2','main')}</div></div>`;
  return `<div class="pad stepw" ${col('food')}><p class="soft">2 of 2</p><h1>When do you eat?</h1><div class="card list" style="margin-top:16px">${mealsNow().map(m=>`<label class="row"><span class="grow">${esc(m.n)}</span><input type="time" class="in1 tm" data-meal="${m.id}" value="${m.at}"></label>`).join('')}</div><div class="card list" style="margin-top:12px">${sw('Show nutrition numbers',S.numbers,'numbers','Energy, protein and fibre')}${sw('Show Muslim prayer times',S.pray.on,'pray')}</div><div class="two foot">${btn('Back','step','1')}${btn('Start','begin','','main')}</div></div>`;
};

/* Android phones that were never updated have a browser without gaps in rows; they get margins instead */
{const e=document.createElement('div');e.style.cssText='display:flex;flex-direction:column;gap:9px;position:absolute';e.innerHTML='<i></i><i></i>';document.body.append(e);if(e.scrollHeight<9)document.documentElement.classList.add('nogap');e.remove();}

/* ---------- drawing ---------- */
const SCREENS={today:todayScreen,food:foodScreen,world:worldScreen,mix:mixScreen};
let ringWas={},swept=false;
const dark=()=>S.theme==='dark'||S.theme==='auto'&&(()=>{const t=sun(),m=nowMin();return m<t.sunrise-10||m>t.maghrib+20;})();
function draw(keep=true){
  const y=keep?scrollY:0,p=$('#page'),py=keep?p.scrollTop:0,sx=keep?$$('.scroll').map(e=>e.scrollLeft):[],night=dark(),bg=night?'#0D1713':'#F1F6F2';
  document.documentElement.classList.toggle('dark',night);waiting=[];if(!S.place)S.place=null;
  if(S.start)$('#screen').innerHTML=SCREENS[tab]();
  $('#tabs').hidden=!S.start;$('#tabs').innerHTML=TABS.map(([k,n,cc])=>`<button class="${k===tab?'on':''}" data-do="tab" data-x="${k}" ${col(cc)} ${k===tab?'aria-current="page"':''}><span>${navIcon(k)}</span>${n}</button>`).join('');
  p.hidden=!page;document.body.style.overflow=page||!$('#sheet').hidden?'hidden':'';
  p.innerHTML=page?`<div class="in pg-${page}">${PAGES[page](pageArg)}</div>`:'';
  if(!keep){for(const e of [$('#screen'),p]){e.classList.remove('enter');void e.offsetWidth;e.classList.add('enter');}}
  if(!page)scrollTo(0,y);p.scrollTop=py;$$('.scroll').forEach((e,i)=>{if(sx[i])e.scrollLeft=sx[i];else{const o=e.querySelector('.on');if(o&&o.offsetLeft+o.offsetWidth>e.clientWidth-20)e.scrollLeft=o.offsetLeft-60;}});
  for(const e of $$('[data-art]'))if(seer)seer.observe(e);else paintArt(e);
  if(page==='welcome'&&!step)Sky.show($('#hello'),'welcome');else if(tab==='today'&&S.start){Sky.show($('#sky'),'',!swept&&!calm());swept=true;}
  $$('[data-ring]').forEach(e=>{const v=+e.dataset.v,L=+e.dataset.l,w=ringWas[e.dataset.ring]??0;ringWas[e.dataset.ring]=v;if(v!==w&&!calm()&&e.animate)e.animate([{strokeDashoffset:L*(1-w),opacity:1},{strokeDashoffset:L*(1-v),opacity:1}],{duration:900,easing:'cubic-bezier(.3,1.3,.5,1)'});});
  if(native){const top=page==='welcome'&&!step||tab==='today'&&!page&&scrollY<200;native.bars(bg,night||top,night);native.awake(page==='qibla');native.compass(page==='qibla',S.place?S.place.lat:0,S.place?S.place.lon:0);}
  tickNow();placeNow();
}
function burst(x,y,c='food',n=12){                              // small sparks when something is added
  if(calm()||!document.body.animate)return;const b=document.createElement('div');b.className='burst';document.body.append(b);const cs=[`var(--${c})`,'#FFB81C','#F2553D'];
  for(let i=0;i<n;i++){const s=document.createElement('i'),a=i/n*6.283+Math.random()*.5,d=34+Math.random()*60;s.style.cssText=`left:${x}px;top:${y}px;background:${cs[i%3]}`;b.append(s);s.animate([{transform:'translate(0,0) scale(1)',opacity:1},{transform:`translate(${Math.cos(a)*d}px,${Math.sin(a)*d+18}px) rotate(${Math.random()*500}deg) scale(.3)`,opacity:0}],{duration:650+Math.random()*300,easing:'cubic-bezier(.15,.7,.4,1)',fill:'forwards'});}
  setTimeout(()=>b.remove(),1200);
}
const trail=[];                                                 // pages to go back to
function open(name,arg='',keepTrail){if(page&&!keepTrail&&page!=='welcome')trail.push([page,pageArg,$('#page').scrollTop]);page=name;pageArg=arg;closeSheet();draw(false);}
function sheet(html){$('#sheet').innerHTML='<span class="grip"></span>'+html;$('#sheet').hidden=$('#veil').hidden=false;$('#sheet').scrollTop=0;document.body.style.overflow='hidden';}
function closeSheet(){$('#sheet').hidden=$('#veil').hidden=true;document.body.style.overflow=page?'hidden':'';}
let toastT;function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('on'),2400);}
let lastKey=today(),lastMin=-1;
const typing=()=>{const a=document.activeElement;return !!a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName);};
function tickNow(){                                             // twice a second: only the moving numbers
  if(!S.start)return;const c=$('#count'),c2=$('#count2');if(c){const n=nextUp();if(n)c.textContent=countdown(n.left);}if(c2)c2.textContent=countdown(moment().left);
  const m=Math.floor(nowMin()),k=today();
  if(k!==lastKey){if(prayDay===lastKey)prayDay=k;if(foodDay===lastKey)foodDay=k;lastKey=k;lastMin=m;syncAlerts();draw();}
  else if(m!==lastMin){const was=lastMin;lastMin=m;if(was>=0&&!page&&tab==='today'&&$('#sheet').hidden&&!typing())draw();}
}
setInterval(()=>{tickNow();placeNow();},500);

/* ---------- what buttons do ---------- */
const ACT={},change=f=>{f();save();draw();},buzz=n=>{if(native)native.buzz(n);};
function addItem(key,q,g){                                       // puts a food into a meal
  const t=thing(key),d=edit(g.day);if(!t)return;(d.log=d.log||[]).push(t.v?{key,n:t.n,v:t.v,g:t.g,q,s:g.meal}:{key,n:t.n,f:t.f,x:t.x,q,s:g.meal});save();buzz(20);
  toast(`${t.n} added${mealBy(g.meal)?' to '+mealBy(g.meal).n.toLowerCase():''}`);if(g.day===today())syncAlerts();
}
Object.assign(ACT,{
  tab(x){if(!SCREENS[x])return;page=null;trail.length=0;into=null;find='';closeSheet();if(tab!==x||x!=='food')foodDay=today();prayDay=today();tab=x;draw(false);},
  open(x){const i=x.indexOf('|'),n=i<0?x:x.slice(0,i);if(n==='thing')amount=1;open(n,i<0?'':x.slice(i+1));},
  close(){const w=page,b=trail.pop();closeSheet();if(b){[page,pageArg]=b;draw();$('#page').scrollTop=b[2];return;}page=null;if(w==='fill'){into=null;find='';}draw();},
  back(x){trail.length&&trail[trail.length-1][0]===x?ACT.close():(page=x,draw(false));},
  past(){showPast=!showPast;draw();},stay(){change(()=>{S.stay=true;});},shut:closeSheet,
  /* first start */
  step(x){if(!step){first=placeFrom($('#wc').value,+$('#wt').value);S.place=first;const late={ES:['14:00','21:00'],AR:['13:00','21:00'],PT:['13:00','20:00'],IT:['13:00','20:00'],GR:['14:00','21:00'],IN:['13:00','20:30'],PK:['13:30','20:30'],EG:['14:30','21:00'],NO:['11:30','17:00'],SE:['12:00','18:00'],FI:['11:30','17:30'],DK:['12:00','18:00'],US:['12:00','18:30'],CA:['12:00','18:00']}[first.cc];if(late){mealBy('l').at=late[0];mealBy('d').at=late[1];}}else if(step===2)ACT.keepTimes();step=+x;draw(false);},
  keepTimes(){$$('[data-meal]').forEach(e=>{if(e.value)mealBy(e.dataset.meal).at=e.value;});},
  begin(){ACT.keepTimes();S.start=today();if(S.place.cc==='LK'){S.pray.zone=nearZone(S.place);S.pray.hijri=-1;}save();page=null;foodDay=prayDay=lastKey=today();draw(false);if(native)native.askAlert();syncAlerts();},
  style(x){change(()=>{S.style=x;});},no(x){if(STYLES[S.style][1].includes(x))return toast(`${STYLES[S.style][0]} already leaves this out`);change(()=>{S.no=S.no.includes(x)?S.no.filter(f=>f!==x):S.no.concat(x);});},
  savePlace(){const cc=$('#wc').value;const p=placeFrom(cc,+$('#wt').value);if(cc!==S.place.cc)S.pray.method='';S.place=p;delete S.stay;if(cc==='LK')S.pray.zone=nearZone(p);foodDay=prayDay=lastKey=today();swept=false;region='';ACT.close();save();draw();syncAlerts();toast(`Set to ${p.city}`);},
  /* food */
  find(){tab='world';page=null;draw(false);$('#find').focus();},
  fillMeal(x){const [m,k]=x.split('|');into={meal:m,day:k};find='';open('fill','');},
  foodDay(x){foodDay=x;draw();},region(x){region=x;draw();},
  quick(k){const g=goal();addItem(k,1,g);draw();},
  add(k){const g=goal(),q=amount;addItem(k,q,g);if(into)trail.length=0,page=null,into=null,find='';else ACT.close();draw();},
  pickMeal(id){into={day:goal().day,meal:id};draw();},
  amount(x){const s=amount>=2?.5:.25;const d=+x.slice(1);amount=Math.max(.25,Math.min(20,Math.round((amount+d*(d<0&&amount<=2?.25:s))*4)/4));draw();},
  eatIdea(x){const i=x.indexOf('|');addItem(x.slice(i+1),1,{meal:x.slice(0,i),day:today()});draw();},
  eatOn(x){const [m,k,...r]=x.split('|');addItem(r.join('|'),1,{meal:m,day:k});draw();},
  ideaOpen(x){const [m,k,...r]=x.split('|');into={meal:m,day:k};amount=1;open('thing',r.join('|'));},
  another(x){const [m,k]=x.split('|'),n=page==='fill'?6:1;change(()=>{for(const o in S.idea)if(o<addDays(today(),-2))delete S.idea[o];S.idea[k+m]=(S.idea[k+m]||0)+n;});if(k===today())syncAlerts();},
  editItem(x){const [i,k]=x.split('|'),it=dayLog(k)[i];if(!it)return;const w=it.v?0:weigh(it.x);sheet(`<h2>${esc(it.n)}</h2><div class="row"><span class="grow">How much<br><span class="soft small num" id="iw">${w?grams(w*it.q):''}</span></span>${stepper('iq',it.q,'itemQ',x)}</div><p class="soft small" style="margin-top:8px">Move to</p><div class="scroll" style="margin-top:6px">${mealsNow().map(m=>chip(m.id===it.s,esc(m.n),'itemTo',x+'|'+m.id)).join('')}</div>${it.key&&thing(it.key)?btn('See the food','itemSee',it.key):''}${btn(icon('trash-2')+'Remove','itemDel',x,'bad')}${btn('Done','shutDraw','','main')}`);},
  itemQ(x){const [i,k,d]=x.split('|'),it=dayLog(k)[i];it.q=Math.max(.25,Math.min(20,Math.round((it.q+d*.25)*4)/4));save();$('#iq').textContent=it.q;if(!it.v)$('#iw').textContent=grams(weigh(it.x)*it.q);},
  itemTo(x){const [i,k,m]=x.split('|');dayLog(k)[i].s=m;closeSheet();change(()=>{});},itemSee(k){amount=1;open('thing',k);},
  itemDel(x){const [i,k]=x.split('|');closeSheet();change(()=>{edit(k).log.splice(+i,1);});},shutDraw(){closeSheet();draw();},
  label(){sheet(`<h2>Food from a label</h2><p class="soft">Copy the numbers for one portion.</p><label class="f">Name<input id="ln" maxlength="60" value="${esc(find)}"></label><div class="two"><label class="f">Portion, g<input id="lg" type="number" inputmode="decimal" min="0" max="3000"></label><label class="f">Energy, ${S.energy}<input id="l0" type="number" inputmode="decimal" min="0"></label><label class="f">Protein, g<input id="l1" type="number" inputmode="decimal" min="0"></label><label class="f">Carbohydrate, g<input id="l2" type="number" inputmode="decimal" min="0"></label><label class="f">Fat, g<input id="l3" type="number" inputmode="decimal" min="0"></label><label class="f">Fibre, g<input id="l4" type="number" inputmode="decimal" min="0"></label></div>${btn('Save this food','saveLabel','','main')}`);},
  saveLabel(){const n=$('#ln').value.trim(),v=[0,1,2,3,4].map(i=>Math.max(0,Math.min(i?500:20000,+$('#l'+i).value||0)));if(!n)return toast('Give it a name first');if(S.energy==='kJ')v[0]/=4.184;if(v[0]>5000)return toast('Please check the energy number');const id='f'+Date.now();S.own.push({id,n,v,g:Math.min(3000,+$('#lg').value||0)});save();amount=1;open('thing','o:'+id);},
  delOwn(id){sheet(`<h2>Delete this food?</h2><p class="soft">Days where you ate it stay as they are.</p>${btn('Delete','delOwn2',id,'bad')}${btn('Keep it','shut')}`);},delOwn2(id){S.own=S.own.filter(x=>x.id!==id);save();ACT.close();},
  /* mix */
  form(x){change(()=>{draftNow().f=x;});},serves(x){change(()=>{const d=draftNow();d.serves=Math.max(1,Math.min(24,d.serves+ +x.slice(1)));});},
  addIng(){ingFind='';ingGroup='';open('pick');},ingGroup(x){ingGroup=ingGroup===x?'':x;ingFind='';draw();},
  putIng(id){const d=draftNow(),i=ingr(id),h=d.x.findIndex(x=>x[0]===id);if(h>=0)d.x.splice(h,1);else{if(d.x.length>=30)return toast('A mixture can have 30 ingredients');if(!d.x.length&&i.shape==='n')d.f='n';if(!d.x.length&&i.group==='K')d.f='c';d.x.push([id,i.ug]);}save();buzz(15);toast(h>=0?`${i.name} taken out`:`${i.name} added`);draw();},
  ing(x){const [n,s]=x.split('|').map(Number);change(()=>{const d=draftNow(),i=ingr(d.x[n][0]),st=i.ug>=40?Math.max(5,Math.round(i.ug/4/5)*5):Math.max(1,Math.round(i.ug/2));d.x[n][1]=Math.min(5000,d.x[n][1]+s*st);if(d.x[n][1]<=0)d.x.splice(n,1);});},
  editIng(n){const [id,g]=draftNow().x[n];sheet(`<h2>${esc(ingr(id).name)}</h2><label class="f">Weight in ${S.unit==='oz'?'ounces':'grams'}<input id="ig" type="number" inputmode="decimal" min="0" max="5000" value="${S.unit==='oz'?(g/28.35).toFixed(1):g}"></label>${btn('Save','saveIng',n,'main')}${btn(icon('trash-2')+'Take it out','dropIng',n,'bad')}`);},
  saveIng(n){const g=Math.round((+$('#ig').value||0)*(S.unit==='oz'?28.35:1));closeSheet();change(()=>{if(g>0)draftNow().x[n][1]=Math.min(5000,g);else draftNow().x.splice(n,1);});},dropIng(n){closeSheet();change(()=>{draftNow().x.splice(n,1);});},
  surprise(){change(()=>{S.draft=surprise();});buzz(15);scrollTo(0,0);},clearMix(){change(()=>{S.draft=null;});},newMix(){page=null;trail.length=0;tab='mix';find='';draw(false);},
  remix(k){const t=thing(k);S.draft={n:t.key[0]==='m'?t.n:'My '+t.n.toLowerCase(),f:t.f||'p',x:t.x.map(([i,g])=>[i,Math.round(g*10)/10]),serves:1};save();ACT.newMix();toast('Change anything you like');},
  saveMix(){const d=draftNow();sheet(`<h2>Save this mixture</h2><label class="f">Name<input id="mn" maxlength="60" value="${esc(d.n||autoName(d.x))}"></label>${btn('Save','saveMix2','','main')}`);},
  saveMix2(){const d=draftNow(),n=$('#mn').value.trim()||autoName(d.x),old=S.mixes.find(m=>m.n===n);closeSheet();change(()=>{d.n=n;if(old)Object.assign(old,{f:d.f,x:d.x,serves:d.serves});else S.mixes.push({id:'x'+Date.now(),n,f:d.f,x:JSON.parse(JSON.stringify(d.x)),serves:d.serves});});toast('Saved in My mixtures');},
  eatMix(){const d=draftNow(),g=into||{day:today(),meal:guessMeal()},D=edit(g.day),n=d.n||autoName(d.x),m=S.mixes.find(z=>z.n===n);(D.log=D.log||[]).push({key:m?'m:'+m.id:'',n,f:d.f,x:d.x.map(([i,q])=>[i,Math.round(q/d.serves*10)/10]),q:1,s:g.meal});into=null;save();toast(`Added to ${mealBy(g.meal)?mealBy(g.meal).n.toLowerCase():'your day'}`);buzz(20);draw();},
  delMix(id){sheet(`<h2>Delete this mixture?</h2><p class="soft">Days where you ate it stay as they are.</p>${btn('Delete','delMix2',id,'bad')}${btn('Keep it','shut')}`);},delMix2(id){S.mixes=S.mixes.filter(x=>x.id!==id);save();ACT.close();},
  /* today */
  block(id){change(()=>{const d=edit();d.done=d.done||{};d.done[id]=!d.done[id];});buzz(20);},
  water(x){change(()=>{const d=edit();d.water=Math.max(0,Math.min(30,(d.water||0)+ +x));});},
  sleep(){const d=day(today()),b=id=>(S.blocks.find(x=>x.id===id)||{}).at;sheet(`<h2>Last night</h2><label class="f">Went to sleep<input type="time" id="bed" value="${d.bed||b('sleep')||'22:30'}"></label><label class="f">Woke up<input type="time" id="up" value="${d.up||b('wake')||'06:30'}"></label>${btn('Save','saveSleep','','main')}`);},
  saveSleep(){const b=$('#bed').value,u=$('#up').value;if(!b||!u)return;closeSheet();change(()=>{const d=edit();d.bed=b;d.up=u;});},
  editMeal(id){const m=mealBy(id)||{n:'',at:'10:00',k:'s'};sheet(`<h2>${id?esc(m.n):'Add a meal'}</h2><label class="f">Name<input id="en" maxlength="20" value="${esc(m.n)}" placeholder="Such as Second breakfast"></label><label class="f">Time<input id="et" type="time" value="${m.at}"></label><label class="f">Ideas for it<select id="ek">${[['b','Breakfast foods'],['m','Main meals'],['s','Snacks and sweets']].map(([v,n])=>`<option value="${v}" ${m.k===v?'selected':''}>${n}</option>`).join('')}</select></label>${btn('Save','saveMeal',id,'main')}${id&&S.meals.length>1?btn(icon('trash-2')+'Remove','delMeal',id,'bad'):''}`);},
  saveMeal(id){const n=$('#en').value.trim(),at=$('#et').value;if(!n||!at)return toast('Give it a name and a time');closeSheet();change(()=>{const o={id:id||'m'+Date.now(),n,at,k:$('#ek').value},i=S.meals.findIndex(m=>m.id===id);if(i<0)S.meals.push(o);else S.meals[i]=o;});syncAlerts();},
  delMeal(id){closeSheet();change(()=>{S.meals=S.meals.filter(m=>m.id!==id);});syncAlerts();},
  editBlock(id){const b=S.blocks.find(x=>x.id===id)||{n:'',at:'18:00',m:0};sheet(`<h2>${id?esc(b.n):'Add to your day'}</h2><label class="f">Name<input id="bn" maxlength="40" value="${esc(b.n)}" placeholder="Such as Walk"></label><label class="f">Time<input id="bt" type="time" value="${b.at}"></label><label class="f">Minutes, if you like<input id="bm" type="number" inputmode="numeric" min="0" max="600" value="${b.m||''}"></label>${btn('Save','saveBlock',id,'main')}${id?btn(icon('trash-2')+'Remove','delBlock',id,'bad'):''}`);},
  saveBlock(id){const n=$('#bn').value.trim(),at=$('#bt').value;if(!n||!at)return toast('Give it a name and a time');closeSheet();change(()=>{const o={id:id||'b'+Date.now(),n,at,m:Math.max(0,Math.min(600,+$('#bm').value||0))},i=S.blocks.findIndex(b=>b.id===id);if(i<0)S.blocks.push(o);else S.blocks[i]=o;});syncAlerts();},
  delBlock(id){closeSheet();change(()=>{S.blocks=S.blocks.filter(b=>b.id!==id);});syncAlerts();},
  /* prayer */
  pray(){if(page==='welcome')ACT.keepTimes();change(()=>{S.pray.on=!S.pray.on;});syncAlerts();},
  logSalah(x){const [p,k]=x.split('|');if(k>today()||k===today()&&nowMin()<times(k)[p])return toast(`${nameOf(p,k)} has not started yet`);const now=(day(k).salah||{})[p];
    sheet(`<h2>${nameOf(p,k)}</h2><p class="soft">Azan ${full(times(k)[p])}, iqama ${full(iqama(p,k))}</p><div class="pick" ${col('salah')}>${Object.entries(HOW).map(([v,[a,b]])=>`<button class="${now===v?'on':''}" data-do="setSalah" data-x="${p}|${k}|${v}"><span><b>${a}</b><br><span class="soft small">${b}</span></span></button>`).join('')}</div>${now?btn('Clear','setSalah',`${p}|${k}|`):''}`);},
  setSalah(x){const [p,k,v]=x.split('|');closeSheet();change(()=>{const d=edit(k);d.salah=d.salah||{};if(v)d.salah[p]=v;else delete d.salah[p];});buzz(20);},
  prayMove(x){prayDay=addDays(prayDay,+x);draw();},
  iqama(p){const v=S.pray.iqama[p],fixed=typeof v==='string';sheet(`<h2>${NAMES[p]} iqama</h2><p class="soft">Follow your mosque’s board.</p><div class="seg" style="margin-top:14px"><button class="${fixed?'':'on'}" data-do="iqMode" data-x="${p}|a">After azan</button><button class="${fixed?'on':''}" data-do="iqMode" data-x="${p}|f">Fixed time</button></div>${fixed?`<label class="f">Time<input type="time" id="iqt" value="${v}"></label>${btn('Save','iqTime',p,'main')}`:`<div class="row" style="margin-top:10px"><span class="grow">Minutes after azan</span>${stepper('iqn',v,'iqStep',p)}</div>${btn('Done','iqDone','','main')}`}`);},
  iqMode(x){const [p,m]=x.split('|'),I=S.pray.iqama,t=times()[p==='jumuah'?'dhuhr':p];I[p]=m==='f'?toHM(typeof I[p]==='number'?Math.round((t+I[p])/5)*5:toMin(I[p])):typeof I[p]==='string'?Math.max(0,Math.min(90,toMin(I[p])-t)):I[p];save();draw();ACT.iqama(p);},
  iqStep(x){const [p,d]=x.split('|'),I=S.pray.iqama;I[p]=Math.max(0,Math.min(90,I[p]+ +d));$('#iqn').textContent=I[p];save();},
  iqTime(p){const v=$('#iqt').value,t=times()[p==='jumuah'?'dhuhr':p];if(!v)return;if(toMin(v)<t)return toast(`That is before ${NAMES[p]} begins today`);S.pray.iqama[p]=v;save();ACT.iqDone();},
  iqDone(){closeSheet();draw();syncAlerts();},
  method(){sheet(`<h2>Times from</h2><div class="pick" ${col('salah')}>${S.place.cc==='LK'?`<button class="${acju()?'on':''}" data-do="setMethod" data-x="">ACJU timetable, Sri Lanka</button>`:''}${Object.entries(METHODS).map(([k,n])=>`<button class="${!acju()&&method()===k?'on':''}" data-do="setMethod" data-x="${k}">${n}${k===usualMethod(S.place.cc)&&S.place.cc!=='LK'?', usual here':''}</button>`).join('')}</div>`);},
  setMethod(x){closeSheet();change(()=>{S.pray.method=x;});syncAlerts();},
  zone(){sheet(`<h2>Your area</h2><div class="pick" ${col('salah')}>${table().zones.map(z=>`<button class="${z.id===S.pray.zone?'on':''}" data-do="setZone" data-x="${z.id}">${esc(z.districts)}</button>`).join('')}</div>`);},
  setZone(x){closeSheet();change(()=>{S.pray.zone=x;});syncAlerts();},
  asr(){change(()=>{S.pray.asr=S.pray.asr==='hanafi'?'shafi':'hanafi';});syncAlerts();},
  hijri(){const s=S.pray.hijri;sheet(`<h2>Hijri date</h2><p class="soft">Match it to the moon-sighting news where you live.</p><div class="pick" ${col('salah')}>${[-3,-2,-1,0,1].map(o=>{S.pray.hijri=o;const t=hijri(today());S.pray.hijri=s;return `<button class="${o===s?'on':''}" data-do="setHijri" data-x="${o}">${t}</button>`;}).join('')}</div>`);},
  setHijri(x){closeSheet();change(()=>{S.pray.hijri=+x;});},
  /* settings */
  set(x){const [k,v]=x.split('|');change(()=>{S[k]=k==='h24'?v==='true':v;});syncAlerts();},numbers(){if(page==='welcome')ACT.keepTimes();change(()=>{S.numbers=!S.numbers;});},
  goal(x){const [k,d]=x.split('|'),[st,lo,hi]={k:[50,1500,5000],p:[5,30,250],b:[5,15,60],water:[1,3,20]}[k];if(k==='k'&&S.goals.k<=lo&&d<0)return toast('Lower goals need a dietitian or doctor');change(()=>{S.goals[k]=Math.max(lo,Math.min(hi,S.goals[k]+d*st));});},
  askAlert(){if(native)native.askAlert();},battery(){if(native)native.battery();},
  fetchTimes(){if(!native)return toast('The app checks this on the phone');toast('Asking for a newer timetable');native.fetchTimes();},checkNew(){if(native){toast('Looking for an update');native.fetchTimes();}},getUpdate(){if(native)native.update();},
  backup(){const t=JSON.stringify(S);if(native)return native.save('spoonrise-'+today()+'.json',t);
    (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>toast('Copied. Paste it into a note to keep it.')).catch(()=>sheet(`<h2>Your copy</h2><label class="f">Select all of it and copy<textarea readonly>${esc(t)}</textarea></label>${btn('Close','shut')}`));},
  restore(){sheet(`<h2>Restore a copy</h2><p class="soft">This replaces what is here now.</p><label class="f">Paste your copy<textarea id="paste"></textarea></label>${btn('Restore the pasted copy','pasted','','main')}${btn('Choose a file','file')}`);},
  pasted(){const t=$('#paste').value.trim();if(!t)return toast('Paste your copy first');closeSheet();restored(t);},
  file(){closeSheet();if(native)return native.load();const i=document.createElement('input');i.type='file';i.accept='.json';i.onchange=async()=>restored(await i.files[0].text());i.click();}
});
for(const k of ['meal','water','sleep','azan','iqama'])ACT['alert:'+k]=()=>{change(()=>{S.alerts[k]=!S.alerts[k];});syncAlerts();};

document.addEventListener('click',e=>{
  if(e.target.id==='veil')return closeSheet();
  const b=e.target.closest('[data-do]');if(!b)return;const r=b.getBoundingClientRect(),was=b.getAttribute('aria-pressed'),a=b.dataset.do;ACT[a](b.dataset.x||'');
  if(/^(add|quick|eatIdea|eatOn|eatMix)$/.test(a)||a==='water'&&b.dataset.x==='1'||was==='false'&&a==='block')burst(r.left+r.width/2,r.top+r.height/2,a==='water'?'care':'food',a==='eatIdea'?18:12);
});
let typeT;
document.addEventListener('input',e=>{
  const id=e.target.id;
  if(id==='find'||id==='find2'){find=e.target.value;clearTimeout(typeT);typeT=setTimeout(()=>{if(!find)return void(draw(),$('#'+id).focus());$('#hits').innerHTML=results();for(const x of $$('#hits [data-art]'))seer?seer.observe(x):paintArt(x);},140);}
  if(id==='find3'){ingFind=e.target.value;clearTimeout(typeT);typeT=setTimeout(()=>{$('#hits3').innerHTML=ingHits();for(const x of $$('#hits3 [data-art]'))seer?seer.observe(x):paintArt(x);},140);}
  if(id==='gram'){const t=thing(pageArg),w=t.v?t.g:weigh(t.x),g=(+e.target.value||0)*(S.unit==='oz'?28.35:1);if(g>0&&g<=3000){amount=g/w;$('#amt').textContent=amountText();$('#amw').textContent=grams(g);if($('#nuts'))$('#nuts').innerHTML=nutBars((t.v||valOf(t.x)).map(v=>v*amount));}}
});
document.addEventListener('change',e=>{if(e.target.id==='wc')$('#wt').innerHTML=optsT(e.target.value,CITIES[e.target.value][0][0]);});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.type==='search')e.target.blur();if(e.key==='Escape')appBack();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(!typing())draw();syncAlerts();}});
let barTop=true;addEventListener('scroll',()=>{const t=scrollY<200;if(t!==barTop&&native&&!dark()&&tab==='today'&&!page)native.bars('#F1F6F2',t,false);barTop=t;},{passive:true});
/* pull a sheet down to close it */
{const h=$('#sheet');let y0=null;h.addEventListener('touchstart',e=>{y0=h.scrollTop<=0?e.touches[0].clientY:null;},{passive:true});h.addEventListener('touchmove',e=>{if(y0==null)return;const d=e.touches[0].clientY-y0;h.style.transform=d>0?`translateY(${d}px)`:'';},{passive:true});h.addEventListener('touchend',e=>{if(y0==null)return;const d=e.changedTouches[0].clientY-y0;h.style.transform='';if(d>110)closeSheet();y0=null;});}

/* ---------- called from Android ---------- */
window.insets=(t,b)=>{document.documentElement.style.setProperty('--top',t+'px');document.documentElement.style.setProperty('--bottom',b+'px');};
window.appBack=()=>{if(!$('#sheet').hidden){closeSheet();return true;}if(page==='welcome'){if(step){ACT.step(step-1);return true;}return false;}if(page){ACT.close();return true;}if(tab!=='today'){ACT.tab('today');return true;}return false;};
window.alertsChanged=()=>{syncAlerts();draw();};
window.newTimes=t=>{let n=null;try{n=JSON.parse(t);}catch(e){}if(!acju())return;if(!n)return toast('Could not check now. The saved ACJU times still work.');if(!goodTable(n))return toast('That timetable looked wrong, so it was not used.');if(n.checked<=table().checked)return toast('You have the newest timetable');S.times=n;save();draw();syncAlerts();toast('ACJU timetable updated');};
window.quietTimes=t=>{try{const n=JSON.parse(t);if(goodTable(n)&&n.checked>table().checked){S.times=n;save();if(!typing())draw();syncAlerts();}}catch(e){}};
window.newVersion=(t,quiet)=>{let n=null;try{n=JSON.parse(t);}catch(e){}if(!n||!Number.isInteger(n.code)||!/^[\d.]{1,12}$/.test(n.name)){if(!quiet&&!acju())toast('Could not check now. Try again with internet.');return;}newer=n.code>APP.code?{code:n.code,name:n.name,note:String(n.note||'').slice(0,140)}:null;if(!newer&&!quiet&&!acju())toast('You have the newest version');if(newer&&!typing())draw();};
window.restored=t=>{try{const n=JSON.parse(t);if(!n||![1,2].includes(n.v)||typeof n.days!=='object'||!n.start)throw 0;if(n.times&&!goodTable(n.times))n.times=null;const f=fill(n);if(!f.place||!Array.isArray(f.meals)||!f.meals.length||!CITIES[f.place.cc])throw 0;S=f;save();page=null;trail.length=0;draw(false);syncAlerts();toast('Your data is back');}catch(e){toast('That is not a Spoonrise copy');}};
/* newer data came from the person's account */
window.arrived=()=>{if(S.start&&page==='welcome'){page=null;return draw(false);}if($('#sheet').hidden&&!typing())draw();};

if(!S.start||!S.place){S.start=null;page='welcome';}else if(S.place.cc==='LK'&&!S.pray.zone)S.pray.zone=nearZone(S.place);
draw(false);syncAlerts();Sync.start();
