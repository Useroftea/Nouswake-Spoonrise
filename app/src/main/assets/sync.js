/* Keeps a private copy in the person's own account when the page runs on claude.ai, so it is safe if this browser is
   cleared and follows them to another device. One document for the settings and plans, one for each day; the newest wins. */
const Sync=(()=>{
  let col=null,ready=false,timer=0,busy=false,state='local',seen={},at={};
  try{at=JSON.parse(localStorage.getItem('qawmah.at')||'{}');}catch(e){}
  const main=()=>{const {days,times,...m}=S;return m;},keep=()=>{try{localStorage.setItem('qawmah.at',JSON.stringify(at));}catch(e){}};
  const all=()=>{const o={};if(S.start)o.main=main();for(const k in S.days)o['d-'+k]=S.days[k];return o;};
  const dirty=new Set();
  const mark=()=>{const o=all();for(const k in o){const j=JSON.stringify(o[k]);if(seen[k]!==j){seen[k]=j;at[k]=Math.max(Date.now(),(at[k]||0)+1);dirty.add(k);}}keep();};
  { const o=all();for(const k in o){seen[k]=JSON.stringify(o[k]);if(!at[k])at[k]=1;dirty.add(k);} }
  async function push(){
    if(!ready||busy||!dirty.size)return;busy=true;
    for(const k of [...dirty]){dirty.delete(k);const o=all()[k];if(!o)continue;
      try{await col.doc(k).set({at:at[k]||1,data:JSON.parse(JSON.stringify(o))});state='saved';}
      catch(e){dirty.add(k);state=e&&e.code==='quota_exceeded'?'full':'waiting';busy=false;if(e&&/unavailable|exhausted/.test(e.code))setTimeout(push,8000);return;}}
    busy=false;if(dirty.size)push();
  }
  function take(snap){
    let news=false;
    for(const d of snap.docs){const v=d.data(),k=d.id;if(!v||!v.data||typeof v.at!=='number'||!/^(main|d-\d{4}-\d\d-\d\d)$/.test(k))continue;
      if(v.at>(at[k]||0)){const c=JSON.parse(JSON.stringify(v.data));if(k==='main'){const {days,times}=S;S=Object.assign(FRESH(),c,{days,times});}else S.days[k.slice(2)]=c;at[k]=v.at;seen[k]=JSON.stringify(k==='main'?main():c);dirty.delete(k);news=true;}
      else if(v.at===at[k])dirty.delete(k);}
    if(news){keep();try{localStorage.setItem('qawmah',JSON.stringify(S));}catch(e){}if(window.arrived)arrived();}
    if(!snap.metadata.fromCache){ready=true;if(!dirty.size)state='saved';push();}
  }
  async function start(){
    try{const c=window.claude;if(!c||!c.use)return;const [db,user]=await Promise.all([c.use('db'),c.use('user')]);const id=db&&user&&await user.id();if(!id)return;
      state='waiting';col=db.collection('data/users/'+id);col.onSnapshot(take,()=>{ready=false;state='local';});}catch(e){state='local';}
  }
  return {start,changed(){mark();clearTimeout(timer);timer=setTimeout(push,700);},get state(){return state;}};
})();
window.Sync=Sync;
