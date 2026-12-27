/* The 3D coach. It takes the side-view poses in figures.js, gives them depth and moves a body between them.
   Coach.show(box, name, options) puts it in a box; one figure is alive at a time. */
const MUSCLES={                                                 // what lights up for each exercise
pushup:['chest','tri','delt'],diamond:['tri','chest'],pike:['delt','tri'],dip:['tri','delt'],squat:['quad','glute'],lunge:['quad','glute','ham'],split:['quad','glute'],bridge:['glute','ham','low'],calf:['calf'],wallsit:['quad'],
row:['lat','bi'],onerow:['lat','bi'],curl:['bi'],superman:['low','glute','lat'],plank:['abs'],legraise:['abs'],hollow:['abs'],bicycle:['abs','side'],climber:['abs','delt'],knees:['quad','calf']};
const ANCHOR={pushup:'w',pike:'w',dip:'w',squat:'a',lunge:'a',split:'a',bridge:'a',calf:'t',wallsit:'a',row:'a',curl:'a',superman:'p',plank:'e',legraise:'p',hollow:'p',bicycle:'p',climber:'w',knees:'p'};
const Coach=(()=>{
  let R,scene,cam,body,box=null,cur=null,raf=0,last=0,lost=false,loading=null,floor=[];
  const V=(x,y,z)=>new THREE.Vector3(x,y,z),U=1/22;
  const at=(q,z)=>V((q[0]-50)*U,(73-q[1])*U,z);
  const load=()=>loading||(loading=new Promise((ok,no)=>{if(window.THREE)return ok();const w=console.warn;console.warn=()=>{};const s=document.createElement('script');s.src='three.min.js';s.onload=()=>{console.warn=w;ok();};s.onerror=()=>{console.warn=w;no();};document.head.append(s);}));

  /* a limb is a turned shape, one unit long, that gets stretched between two joints */
  function limb(r0,mid,r1,mat,flat=1){
    const p=[];for(let i=0;i<=14;i++){const t=i/14,a=r0+(r1-r0)*t,b=Math.sin(Math.PI*Math.pow(t,.8))*mid;p.push(new THREE.Vector2(a+b,t));}
    const g=new THREE.LatheGeometry(p,20);if(flat!==1)g.scale(1,1,flat);
    const m=new THREE.Mesh(g,mat);m.castShadow=true;return m;
  }
  const ball=(r,mat,sx=1,sy=1,sz=1)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(r,22,16),mat);m.scale.set(sx,sy,sz);m.castShadow=true;return m;};
  function build(){
    R=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});
    R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.15;
    R.domElement.className='coach3d';R.domElement.addEventListener('webglcontextlost',()=>{lost=true;});
    scene=new THREE.Scene();cam=new THREE.PerspectiveCamera(30,1,.1,60);
    scene.add(new THREE.HemisphereLight(0xdfeaff,0x3a4258,1.5));
    const key=new THREE.DirectionalLight(0xfff1de,2.6);key.position.set(2.5,6,4.5);key.castShadow=true;key.shadow.mapSize.set(1024,1024);
    Object.assign(key.shadow.camera,{left:-4,right:4,top:4,bottom:-2,near:1,far:16});key.shadow.radius=6;key.shadow.bias=-.0008;scene.add(key);
    const rim=new THREE.DirectionalLight(0x6fb6ff,2.2);rim.position.set(-4,3,-4);scene.add(rim);
    const warm=new THREE.DirectionalLight(0xff8a5c,.9);warm.position.set(4,1,-3);scene.add(warm);
    const mat=new THREE.Mesh(new THREE.BoxGeometry(5.3,.06,1.9),new THREE.MeshStandardMaterial({color:0x2c4a63,roughness:.9}));mat.position.y=-.03;mat.receiveShadow=true;scene.add(mat);floor=[mat];
    const edge=new THREE.Mesh(new THREE.BoxGeometry(5.1,.062,1.7),new THREE.MeshStandardMaterial({color:0x35597a,roughness:.95}));edge.position.y=-.028;edge.receiveShadow=true;scene.add(edge);floor.push(edge);

    const skin=new THREE.MeshStandardMaterial({color:0xc08a67,roughness:.62}),shirt=new THREE.MeshStandardMaterial({color:0xe9eef4,roughness:.78}),pants=new THREE.MeshStandardMaterial({color:0x22303f,roughness:.8}),shoe=new THREE.MeshStandardMaterial({color:0xf4f6f8,roughness:.5}),hair=new THREE.MeshStandardMaterial({color:0x17181c,roughness:.75});
    body={parts:{},glow:{},root:new THREE.Group(),props:new THREE.Group()};scene.add(body.root,body.props);
    const P=body.parts,add=(k,m)=>{P[k]=m;body.root.add(m);return m;};
    add('torso',(()=>{                                            // chest wide, waist narrow; x is front, z is across
      const p=[[.17,0],[.25,.04],[.262,.12],[.235,.3],[.225,.4],[.255,.58],[.285,.76],[.27,.88],[.2,.97],[.09,1.03],[0,1.04]].map(a=>new THREE.Vector2(...a));
      const g=new THREE.LatheGeometry(new THREE.SplineCurve(p).getPoints(28).map(q=>new THREE.Vector2(Math.max(0,q.x),q.y)),28);g.scale(.74,1,1.28);const m=new THREE.Mesh(g,shirt);m.castShadow=true;return m;})());
    add('hips',ball(.27,pants,.84,.74,1.12));add('neck',limb(.1,0,.095,skin));add('head',ball(.235,skin,.95,1.14,.86));add('hair',ball(.245,hair,.96,.98,.9));add('nose',ball(.035,skin,1.3,1,1));add('beard',ball(.17,hair,.8,.62,.92));for(const s of ['L','R'])add('eye'+s,ball(.024,hair,.6,1.25,1));
    for(const s of ['L','R']){
      add('delt'+s,ball(.145,shirt,1,1.05,1));add('ua'+s,limb(.108,.028,.082,skin));add('sleeve'+s,limb(.13,.02,.118,shirt));add('el'+s,ball(.083,skin));add('fa'+s,limb(.084,.024,.052,skin));add('hand'+s,ball(.078,skin,1.15,.8,.75));
      add('th'+s,limb(.17,.028,.115,pants));add('kn'+s,ball(.112,pants));add('sh'+s,limb(.108,.034,.06,skin));add('sock'+s,ball(.066,shoe));add('foot'+s,limb(.078,.022,.062,shoe,.95));
    }
    /* muscles: soft shapes just under the surface that glow when they work */
    const G=(k,parent,r,s,pos)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(r,18,14),new THREE.MeshStandardMaterial({color:0xff5a2c,emissive:0xff4a1c,emissiveIntensity:1,roughness:.45,transparent:true,opacity:.92}));m.scale.set(...s);m.position.set(...pos);(body.glow[k]=body.glow[k]||[]).push(m);m.visible=false;parent.add(m);};
    const T=P.torso;for(const z of [-1,1]){
      G('chest',T,.13,[.42,.72,1.02],[.175,.735,z*.135]);G('lat',T,.15,[.42,1.25,.8],[-.155,.62,z*.17]);G('side',T,.1,[.8,1.5,.45],[.05,.3,z*.265]);G('low',T,.09,[.5,1.7,.7],[-.15,.27,z*.075]);
      for(let i=0;i<3;i++)G('abs',T,.062,[.5,.74,1.05],[.158+i*.006,.24+i*.115,z*.066]);
    }
    /* on arms and legs the front is -x, because they hang down */
    for(const s of ['L','R']){G('delt',P['delt'+s],.152,[1.03,1.05,1.05],[0,0,0]);G('bi',P['ua'+s],.08,[.8,2.2,1],[-.074,.55,0]);G('tri',P['ua'+s],.086,[.8,2.6,1.05],[.076,.5,0]);
      G('quad',P['th'+s],.125,[.75,2.6,1.1],[-.1,.48,0]);G('ham',P['th'+s],.115,[.7,2.5,1.05],[.105,.52,0]);G('calf',P['sh'+s],.088,[.9,2.2,1.05],[.072,.3,0]);}
    for(const z of [-1,1])G('glute',P.hips,.2,[.8,1,.68],[-.15,-.03,z*.125]);
  }
  const X=()=>new THREE.Matrix4(),up=()=>V(0,1,0);
  function lay(m,a,b,keep){                                       // stretch a limb from a to b, its front kept forward
    const d=b.clone().sub(a),L=d.length()||.001;d.divideScalar(L);
    const z=V(0,0,1);z.addScaledVector(d,-z.dot(d)).normalize();const x=d.clone().cross(z).normalize();if(keep)x.negate(),z.negate();
    m.matrixAutoUpdate=false;const k=X().makeBasis(x,d.clone().multiplyScalar(L),z);k.setPosition(a);m.matrix.copy(k);
  }
  const put=(m,p)=>{m.position.copy(p);};
  /* between two poses: angles are blended, not positions, so arms and legs keep their length */
  const CH=[['p','n'],['n','h'],['n','e'],['e','w'],['p','k'],['k','a'],['a','t'],['e2','w2','n'],['k2','a2','p']];
  function blend(A,B,f,name){
    const ang=(P,i,j)=>Math.atan2(P[j][1]-P[i][1],P[j][0]-P[i][0]),len=(P,i,j)=>Math.hypot(P[j][0]-P[i][0],P[j][1]-P[i][1]);
    const o={p:[A.p[0]+(B.p[0]-A.p[0])*f,A.p[1]+(B.p[1]-A.p[1])*f]};
    const seg=(i,j)=>{if(!A[j]||!B[j])return;const ii=A[i]?i:i[0],a=ang(A,ii,j);let d=ang(B,ii,j)-a;d=Math.atan2(Math.sin(d),Math.cos(d));const l=len(A,ii,j)+(len(B,ii,j)-len(A,ii,j))*f,g=a+d*f;o[j]=[o[ii][0]+Math.cos(g)*l,o[ii][1]+Math.sin(g)*l];};
    seg('p','n');seg('n','h');seg('n','e');seg('e','w');seg('p','k');seg('k','a');seg('a','t');seg('p','k2');seg('k2','a2');seg('a2','t2');seg('n','e2');seg('e2','w2');
    const k=ANCHOR[name],dx=A[k][0]+(B[k][0]-A[k][0])*f-o[k][0],dy=A[k][1]+(B[k][1]-A[k][1])*f-o[k][1];
    for(const j in o){o[j][0]+=dx;o[j][1]+=dy;}return o;
  }
  function pose(name,f){
    const [A,B]=POSES[name],o=blend(A,B,f,name),P=body.parts,hipZ=.15,shZ=.33;
    const hip=at(o.p,0),neck=at(o.n,0),head=at(o.h,0),u=neck.clone().sub(hip).normalize();
    const base=hip.clone().addScaledVector(u,-.02),top=neck.clone().addScaledVector(u,.1);
    lay(P.torso,base,top);put(P.hips,hip);P.hips.rotation.z=Math.atan2(u.y,u.x)-Math.PI/2;
    const hu=head.clone().sub(neck).normalize(),front=hu.clone().cross(V(0,0,1)).normalize(),hz=Math.atan2(hu.y,hu.x)-Math.PI/2;
    lay(P.neck,neck.clone().addScaledVector(u,.02),head);
    for(const k of ['head','hair','beard','nose'])P[k].rotation.z=hz;
    put(P.head,head);put(P.hair,head.clone().addScaledVector(front,-.068).addScaledVector(hu,.085));put(P.nose,head.clone().addScaledVector(front,.225).addScaledVector(hu,-.01));put(P.beard,head.clone().addScaledVector(front,.08).addScaledVector(hu,-.15));
    for(const [s,z] of [['R',1],['L',-1]])put(P['eye'+s],head.clone().addScaledVector(front,.205).addScaledVector(hu,.045).add(V(0,0,z*.075)));
    const wide=name==='pushup'?.16:0;
    for(const [s,z] of [['R',1],['L',-1]]){
      const far=z<0,g=k=>far&&o[k+'2']?o[k+'2']:o[k];
      const sh=neck.clone().add(V(0,0,z*shZ)).addScaledVector(u,-.03),el=at(g('e'),z*(shZ+.05+wide)),wr=at(g('w'),z*(shZ+wide*.7)),hp=hip.clone().add(V(0,0,z*hipZ)),kn=at(g('k'),z*(hipZ+.03)),an=at(g('a'),z*(hipZ+.01)),to=at(g('t'),z*(hipZ+.04));
      put(P['delt'+s],sh);lay(P['ua'+s],sh,el);lay(P['sleeve'+s],sh,sh.clone().lerp(el,.45));put(P['el'+s],el);lay(P['fa'+s],el,wr);put(P['hand'+s],wr.clone().add(wr.clone().sub(el).normalize().multiplyScalar(.05)));
      lay(P['th'+s],hp,kn);put(P['kn'+s],kn);lay(P['sh'+s],kn,an);put(P['sock'+s],an);const d=to.clone().sub(an).normalize();lay(P['foot'+s],an.clone().addScaledVector(d,-.07),an.clone().addScaledVector(d,.34));
    }
    if(body.bag){const w=at(o.w,0);body.bag.position.set(w.x,w.y-.3,0);}
  }
  function props(name){
    const g=body.props,F=frameFor(name);g.clear();body.bag=null;floor.forEach((m,i)=>{m.scale.x=Math.max(2.6,F.w+.75-i*.02)/5.3;m.position.x=F.look[0];});
    const M=(c,r=.8)=>new THREE.MeshStandardMaterial({color:c,roughness:r}),bx=(w,h,d,c,x,y,z=0)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),M(c));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;g.add(m);return m;};
    if(name==='dip'){bx(.75,.08,.95,0xb98352,-1.02,1.13);bx(.07,1.1,.95,0xb98352,-1.38,1.7);for(const x of [-1.34,-.72])for(const z of [-.4,.4])bx(.07,1.1,.07,0x8a5d36,x,.55,z);}
    if(name==='split'){bx(.8,.1,.9,0xb98352,-1.35,.76);for(const x of [-1.68,-1.02])for(const z of [-.36,.36])bx(.07,.72,.07,0x8a5d36,x,.36,z);}
    if(name==='wallsit')bx(.12,3.2,2.2,0x55677c,-1.18,1.6);
    if(name==='row'||name==='curl'){const b=body.bag=new THREE.Group(),a=(w,h,d,c,x,y,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d,2,2,2),M(c,.7));m.position.set(x,y,z);m.castShadow=true;b.add(m);};a(.3,.46,.44,0xd98324,0,0,0);a(.1,.24,.32,0xb96a16,.18,-.06,0);a(.05,.1,.2,0x3a2a18,0,.28,0);g.add(b);}
  }
  function view(o){                                               // camera on a ball around the body
    const a=o.az,e=o.el,d=o.dist,t=o.look;cam.position.set(t[0]+Math.sin(a)*Math.cos(e)*d,t[1]+Math.sin(e)*d,Math.cos(a)*Math.cos(e)*d);cam.lookAt(t[0],t[1],0);
  }
  function frameFor(name){
    const pts=POSES[name].flatMap(P=>Object.values(P)),xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),x=((Math.min(...xs)+Math.max(...xs))/2-50)*U,h=(73-Math.min(...ys))*U+.35,w=(Math.max(...xs)-Math.min(...xs))*U+.7;
    return {look:[x,h*.47],w,h};
  }
  const ease=x=>x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2;
  const HOLDS=['plank','wallsit','hollow'],FAST={climber:900,knees:760,bicycle:1300};
  const beat=name=>FAST[name]||(HOLDS.includes(name)?3600:3200); // milliseconds for one repetition
  const wave=(name,t)=>{t%=1;if(FAST[name]||HOLDS.includes(name))return .5-.5*Math.cos(t*2*Math.PI);return t<.46?ease(t/.46):t<.56?1:t<.92?1-ease((t-.56)/.36):0;};
  function frame(now){
    raf=0;if(!cur||!box||!box.isConnected||lost)return;
    const dt=Math.min(60,now-last);last=now;
    if(cur.play)cur.t+=dt/beat(cur.fig)*cur.speed;
    if(cur.goal!=null){cur.f+=(cur.goal-cur.f)*Math.min(1,dt/140);}else cur.f=wave(cur.fig,cur.t);
    pose(cur.fig,cur.f);
    if(cur.spin&&!cur.drag)cur.az+=dt*.00012*cur.spin,(Math.abs(cur.az-cur.home)>.75)&&(cur.spin=-cur.spin);
    for(const k of ['az','el'])if(cur['to_'+k]!=null){cur[k]+=(cur['to_'+k]-cur[k])*Math.min(1,dt/160);}
    const g=.55+.6*Math.sin(Math.min(1,cur.f)*Math.PI*.5);for(const k in body.glow)for(const m of body.glow[k])if(m.visible)m.material.emissiveIntensity=g;
    size();view(cur);R.render(scene,cam);if(cur.tick)cur.tick(cur.f,cur.t);
    if(!document.hidden&&(cur.play||cur.drag||performance.now()<cur.until||!matchMedia('(prefers-reduced-motion: reduce)').matches))raf=requestAnimationFrame(frame);
  }
  const stir=()=>{if(cur){cur.until=performance.now()+1500;if(!raf){last=performance.now();raf=requestAnimationFrame(frame);}}};
  function size(){
    const w=box.clientWidth,h=box.clientHeight,r=Math.min(2,devicePixelRatio||1);if(!w||!h)return;
    if(cur.w!==w||cur.h!==h){cur.w=w;cur.h=h;R.setPixelRatio(r);R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();const F=frameFor(cur.fig),k=Math.tan(15*Math.PI/180)*2;cur.dist=Math.max(F.h/k*1.12,F.w/(k*w/h)*1.12)+1.35;cur.look=F.look;}
  }
  const fig=id=>(EXERCISES[id]||{}).fig;
  const light=id=>{const on=MUSCLES[id]||[];for(const k in body.glow)for(const m of body.glow[k])m.visible=on.includes(k);};
  function fallback(el,id){el.innerHTML=fig(id)?figure(fig(id)):'';}
  async function show(el,id,o={}){
    if(window.__still||!fig(id)){el.innerHTML='';return;}
    try{await load();if(!R)build();if(lost)throw 0;}catch(e){fallback(el,id);return;}
    if(!el.isConnected)return;
    const same=cur&&cur.id===id&&cur.mode===o.mode;box=el;el.textContent='';el.append(R.domElement);
    if(!same){cur={id,fig:fig(id),mode:o.mode,t:0,f:0,play:!matchMedia('(prefers-reduced-motion: reduce)').matches,speed:1,az:.5,el:.2,home:.5,spin:1,goal:null};props(cur.fig);light(id);}
    cur.w=0;cur.tick=o.tick;if(o.drag)drag();stir();
  }
  function drag(){
    const c=R.domElement;let p=null;c.style.touchAction='pan-y';
    c.onpointerdown=e=>{p=[e.clientX,e.clientY,cur.az,cur.el];cur.drag=true;stir();cur.to_az=cur.to_el=null;try{c.setPointerCapture(e.pointerId);}catch(_){}};
    c.onpointermove=e=>{if(!p)return;cur.az=p[2]-(e.clientX-p[0])*.011;cur.el=Math.max(-.05,Math.min(1.35,p[3]+(e.clientY-p[1])*.008));};
    c.onpointerup=c.onpointercancel=()=>{p=null;cur.drag=false;cur.home=cur.az;cur.spin=0;};
  }
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&cur&&box&&!raf){last=performance.now();raf=requestAnimationFrame(frame);}});
  /* small still pictures for lists, made once */
  const shots={};
  async function thumbs(ids){
    if(window.__still)return;
    try{await load();if(!R)build();if(lost)return;}catch(e){return;}
    const need=ids.filter(i=>fig(i)&&!shots[i]);if(need.length){
      const keep=cur,W=220,H=180,vis=[];R.setPixelRatio(1);R.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix();
      for(const id of need){const n=fig(id),F=frameFor(n),k=Math.tan(15*Math.PI/180)*2;props(n);light(id);pose(n,HOLDS.includes(n)?0:.8);view({az:.55,el:.22,look:F.look,dist:Math.max(F.h/k*1.05,F.w/(k*W/H)*1.12)+1.2});R.render(scene,cam);shots[id]=R.domElement.toDataURL('image/webp',.86);}
      if(keep){props(keep.fig);light(keep.id);keep.w=0;}
    }
    document.querySelectorAll('img[data-shot]').forEach(i=>{if(shots[i.dataset.shot]&&!i.src)i.src=shots[i.dataset.shot];});
  }
  return {show,thumbs,shots,beat,wave,get now(){return cur;},
    set(o){if(cur){Object.assign(cur,o);stir();}},turn(az,el){if(cur){cur.spin=0;cur.to_az=az;cur.to_el=el;cur.home=az;stir();}},
    still(id,f,az,el,w,h){props(fig(id));light(id);pose(fig(id),f);const F=frameFor(fig(id)),k=Math.tan(15*Math.PI/180)*2;R.setPixelRatio(1);R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();view({az,el,look:F.look,dist:Math.max(F.h/k*1.12,F.w/(k*w/h)*1.02)+1});R.render(scene,cam);return R.domElement.toDataURL();}};
})();
