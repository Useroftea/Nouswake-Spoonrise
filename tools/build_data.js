#!/usr/bin/env node
/* Makes the data files in app/src/main/assets from content/ and three public packages.
     npm i --no-save tempo-food-db@1 city-timezones world-countries adhan
     node tools/build_data.js
   foods.js   ingredients and dishes, from content/ingredients.txt and content/dishes.txt
   usda.js    about 7,000 single foods from the USDA SR Legacy table, which is public domain
   places.js  countries, their larger cities and time zones
   adhan.js   the prayer time calculation, copied as it is */
const fs=require('fs'),path=require('path'),root=path.join(__dirname,'..'),out=f=>path.join(root,'app/src/main/assets',f);
const all=require('tempo-food-db/data/tempolife-foods.json'),usda=all.filter(x=>x.source==='usda_sr_legacy'),world=require('world-countries'),cities=require('city-timezones').cityMapping;
const r1=n=>Math.round((+n||0)*10)/10,fail=m=>{console.error(m);process.exitCode=1;};

/* ingredients: values per 100 g, either looked up in the USDA table or written after "=" */
const by=new Map(usda.map(x=>[x.name.toLowerCase(),x])),ING=[];
for(const line of fs.readFileSync(path.join(root,'content/ingredients.txt'),'utf8').split('\n')){
  if(!line||line[0]==='#')continue;const [id,name,group,src,color,shape,unit,flags]=line.split('|');let v;
  if(src[0]==='=')v=src.slice(1).split(',').map(Number);
  else{const x=by.get(src.toLowerCase())||usda.filter(y=>y.name.toLowerCase().startsWith(src.toLowerCase())).sort((a,b)=>a.name.length-b.name.length)[0];if(!x){fail('no USDA food for '+id);continue;}v=[x.kcal_per_100g,x.protein_g,x.carbs_g,x.fat_g,x.fiber_g];}
  const u=unit.match(/^(.*) (\d+)$/);ING.push([id,name,group,...v.map(r1),color,shape,u[1],+u[2],flags]);
}
const has=new Set(ING.map(x=>x[0])),D={};let cc='',n=0;
for(const line of fs.readFileSync(path.join(root,'content/dishes.txt'),'utf8').split('\n')){
  if(!line)continue;if(/^[A-Z]{2}$/.test(line)){cc=line;D[cc]=D[cc]||[];continue;}
  const [name,slots,form,mix]=line.split('|');for(const p of mix.split(','))if(!has.has(p.split(' ')[0]))fail('unknown ingredient '+p+' in '+name);
  if(D[cc].some(x=>x.startsWith(name+'|')))fail('twice in '+cc+': '+name);
  D[cc].push([name,slots,form,mix].join('|'));n++;
}
fs.writeFileSync(out('foods.js'),'/* made by tools/build_data.js from content/ */\nconst ING_ROWS='+JSON.stringify(ING).replace(/\],\[/g,'],\n[')+';\nconst DISH_ROWS={\n'+Object.entries(D).map(([k,v])=>k+':'+JSON.stringify(v.join('\n'))).join(',\n')+'};\n');

/* single foods */
const CAT={'Hommikusöögid':'Breakfast foods','Joogid':'Drinks','Kala ja mereannid':'Fish and seafood','Kartulid ja mugulad':'Potatoes and roots','Kastmed ja maitsed':'Sauces','Kaunviljad':'Beans and pulses','Köögivili':'Vegetables','Leivad ja pagarittooted':'Bread and baking','Liha ja linnuliha':'Meat and poultry','Magustoidud ja küpsetised':'Sweets and cakes','Munad':'Eggs','Piimatooted':'Dairy','Puuviljad ja marjad':'Fruit','Pähklid ja seemned':'Nuts and seeds','Rasvad ja õlid':'Fats and oils','Snäkid ja suupisted':'Snacks','Supid':'Soups','Teravili ja pasta':'Grains and pasta','Valmistoidud':'Ready meals','Vürtsid ja maitseained':'Herbs and spices'};
const cats=Object.values(CAT),seen=new Set(),rows=[];
for(const x of usda){const name=x.name.replace(/[|\n]/g,' ').trim(),k=name.toLowerCase();if(/infant|babyfood|baby food|alcoholic beverage|\b(beer|vodka|whiskey|liqueur|sake)\b|supplement|formula|^restaurant|^fast foods?/i.test(name)||/\b[A-Z][A-Z'&-]{3,}/.test(name)||seen.has(k))continue;seen.add(k);
  rows.push([name,r1(x.kcal_per_100g),r1(x.protein_g),r1(x.carbs_g),r1(x.fat_g),r1(x.fiber_g),cats.indexOf(CAT[x.category])].join('|'));}
rows.sort();fs.writeFileSync(out('usda.js'),'/* USDA FoodData Central, SR Legacy, public domain. Per 100 g: kcal, protein, carbohydrate, fat, fibre. */\nwindow.USDA_CATS='+JSON.stringify(cats)+';\nwindow.USDA='+JSON.stringify(rows.join('\n'))+';\n');

/* places */
const extra=[['Pristina','XK',42.667,21.166,'Europe/Belgrade'],['Yaren','NR',-0.547,166.921,'Pacific/Nauru'],['Alofi','NU',-19.056,-169.921,'Pacific/Niue'],['Road Town','VG',18.427,-64.62,'America/Tortola'],['Philipsburg','SX',18.026,-63.045,'America/Lower_Princes'],['Marigot','MF',18.068,-63.082,'America/Marigot'],['Kralendijk','BQ',12.144,-68.265,'America/Kralendijk'],['The Valley','AI',18.217,-63.057,'America/Anguilla'],['Brades','MS',16.792,-62.211,'America/Montserrat'],['Douglas','IM',54.15,-4.48,'Europe/Isle_of_Man'],['Saint Helier','JE',49.187,-2.107,'Europe/Jersey'],['Saint Peter Port','GG',49.455,-2.536,'Europe/Guernsey'],['Mata-Utu','WF',-13.283,-176.174,'Pacific/Wallis'],['Negombo','LK',7.209,79.838,'Asia/Colombo']];
const tzs=[],P={};const ok=z=>{try{new Intl.DateTimeFormat('en',{timeZone:z});return true;}catch(e){return false;}};
const add=(c,name,lat,lon,tz)=>{if(!tz||!ok(tz))return;if(!tzs.includes(tz))tzs.push(tz);(P[c]=P[c]||[]).push([name,Math.round(lat*1000)/1000,Math.round(lon*1000)/1000,tzs.indexOf(tz)]);};
const groups={};for(const c of cities)if(c.iso2&&c.iso2!=='-99')(groups[c.iso2]=groups[c.iso2]||[]).push(c);
for(const [c,l] of Object.entries(groups)){l.sort((a,b)=>b.pop-a.pop);const cap=(world.find(w=>w.cca2===c)||{capital:[]}).capital||[],N=Math.max(8,Math.min(60,4+Math.round(l.length/6))),pick=l.slice(0,N);
  for(const z of new Set(l.map(x=>x.timezone)))if(!pick.some(x=>x.timezone===z)){const t=l.find(x=>x.timezone===z);if(t)pick.push(t);}
  const k=l.find(x=>cap.includes(x.city)||cap.includes(x.city_ascii));if(k&&!pick.includes(k))pick.push(k);
  if(k){pick.splice(pick.indexOf(k),1);pick.unshift(k);}
  const names=new Set();for(const x of pick)if(!names.has(x.city)){names.add(x.city);add(c,x.city,x.lat,x.lng,x.timezone);}}
for(const [name,c,lat,lon,tz] of extra)add(c,name,lat,lon,tz);
const C=world.filter(w=>P[w.cca2]).map(w=>[w.cca2,w.name.common,w.region==='Antarctic'?'Other':w.subregion&&w.region==='Americas'?(w.subregion==='North America'?'North America':w.subregion==='South America'?'South America':'Central America and Caribbean'):w.region]).sort((a,b)=>a[1].localeCompare(b[1],'en'));
fs.writeFileSync(out('places.js'),'/* made by tools/build_data.js: [name, latitude, longitude, time zone] for each country */\nconst ZONES='+JSON.stringify(tzs)+';\nconst COUNTRIES='+JSON.stringify(C).replace(/\],\[/g,'],\n[')+';\nconst CITIES='+JSON.stringify(P).replace(/\]\],/g,']],\n')+';\n');
fs.copyFileSync(require.resolve('adhan').replace(/lib[\\/].*$/,'lib/bundles/adhan.umd.min.js'),out('adhan.js'));
const miss=Object.keys(D).filter(k=>k!=='WW'&&!C.some(c=>c[0]===k));if(miss.length)fail('dishes for unknown places: '+miss);
console.log(ING.length,'ingredients,',n,'dishes,',Object.keys(D).length-1,'cuisines,',rows.length,'single foods,',C.length,'countries and places,',Object.values(P).reduce((a,l)=>a+l.length,0),'cities,',tzs.length,'time zones');
