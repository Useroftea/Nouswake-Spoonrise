/* The living sky behind Today. The colours follow the real time between the prayers, minute by minute. */
const Sky=(()=>{
  const hex=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16)),mix=(a,b,f)=>a.map((v,i)=>v+(b[i]-v)*f),css=(c,a=1)=>`rgba(${c.map(v=>Math.round(v)).join()},${a})`;
  // top, middle, low, sea, land, page background
  const LOOK={night:['#050A1C','#0C1738','#1C2B5A','#0A1433','#040816','#070C1B'],dawn:['#101B48','#4A3C7C','#E08A78','#3A3466','#0D1230','#0E1230'],rise:['#24508C','#86A6C4','#FFC98A','#4D7C9C','#16324E','#0F2138'],
    day:['#0A5FA6','#3E9BD4','#BFE4F2','#1D7FB0','#0D3D5C','#0A2236'],asr:['#2A6697','#7FA9B8','#F6CF8E','#4A86A0','#17384C','#13253A'],gold:['#33365F','#B05A4E','#FFB45C','#7A4A58','#1B1730','#1B1730'],dusk:['#150F38','#5B2A66','#E0605A','#35234F','#0C0A20','#120D27']};
  for(const k in LOOK)LOOK[k]=LOOK[k].map(hex);
  function palette(m){
    const t=times(),s=[[0,'night'],[t.fajr-25,'night'],[t.fajr+30,'dawn'],[t.sunrise+12,'rise'],[t.sunrise+95,'day'],[t.asr-20,'day'],[t.asr+50,'asr'],[t.maghrib-28,'gold'],[t.maghrib+8,'dusk'],[t.isha+5,'night'],[1441,'night']];
    let i=0;while(i<s.length-2&&m>=s[i+1][0])i++;const f=Math.max(0,Math.min(1,(m-s[i][0])/(s[i+1][0]-s[i][0]||1)));
    return LOOK[s[i][1]].map((c,n)=>mix(c,LOOK[s[i+1][1]][n],f));
  }
  let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const stars=Array.from({length:120},()=>[rnd(),rnd()*.72,rnd()*1.1+.35,rnd()*6]),clouds=Array.from({length:6},(_,i)=>[i*.31+rnd()*.12,.1+(i%3)*.13+rnd()*.06,.4+rnd()*.55,.003+rnd()*.005]);
  const birds=Array.from({length:5},(_,i)=>[i*17,rnd()*14]);
  let puff=null,cv=null,g=null,raf=0,shown=null,target=null,lastDraw=0,mode='';
  function cloud(){puff=document.createElement('canvas');puff.width=260;puff.height=90;const c=puff.getContext('2d');for(const [x,y,r] of [[60,60,40],[92,52,44],[128,46,46],[164,52,42],[200,60,38],[128,60,52]]){const q=c.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba(255,255,255,.42)');q.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=q;c.fillRect(0,0,260,90);}const e=c.createLinearGradient(0,0,0,90);e.addColorStop(0,'rgba(0,0,0,0)');e.addColorStop(.35,'#000');e.addColorStop(.7,'#000');e.addColorStop(1,'rgba(0,0,0,0)');c.globalCompositeOperation='destination-in';c.fillStyle=e;c.fillRect(0,0,260,90);}
  function mosque(c,x,y,s,col,lit){                              // dome, hall and two minarets
    c.save();c.translate(x,y);c.scale(s,s);c.fillStyle=col;
    c.fillRect(-34,-22,68,24);c.beginPath();c.moveTo(-21,-22);c.bezierCurveTo(-27,-40,-9,-46,0,-60);c.bezierCurveTo(9,-46,27,-40,21,-22);c.fill();
    for(const d of [-1,1]){c.fillRect(d*46-3.5,-62,7,64);c.fillRect(d*46-6,-48,12,3);c.beginPath();c.moveTo(d*46-5,-62);c.quadraticCurveTo(d*46-4,-70,d*46,-78);c.quadraticCurveTo(d*46+4,-70,d*46+5,-62);c.fill();c.fillRect(d*34-12,-10,24,12);}
    c.lineWidth=1.6;c.strokeStyle=col;c.beginPath();c.moveTo(0,-59);c.lineTo(0,-67);c.stroke();c.beginPath();c.arc(1,-70,3.2,.9,5.4);c.stroke();
    if(lit>.02){c.fillStyle=`rgba(255,205,120,${lit*.95})`;for(const w of [-22,-8,8,22]){c.beginPath();c.moveTo(w-3,0);c.lineTo(w-3,-9);c.quadraticCurveTo(w-3,-13,w,-15);c.quadraticCurveTo(w+3,-13,w+3,-9);c.lineTo(w+3,0);c.fill();}for(const d of [-1,1])c.fillRect(d*46-1.4,-44,2.8,5);}
    c.restore();
  }
  function palm(c,x,y,h,lean,col,t){
    const sw=Math.sin(t*.0009+x)*2.4,tx=x+lean+sw,ty=y-h;c.strokeStyle=col;c.lineCap='round';c.lineWidth=h*.055;c.beginPath();c.moveTo(x,y+4);c.quadraticCurveTo(x+lean*.15,y-h*.6,tx,ty);c.stroke();
    for(let i=0;i<9;i++){const a=-Math.PI*(.02+i/8*.96)+Math.sin(t*.0012+i)*.05,L=h*(.46+.06*Math.sin(i*2.1)),ex=tx+Math.cos(a)*L,ey=ty+Math.sin(a)*L*.55+L*.28;c.beginPath();c.moveTo(tx,ty);c.quadraticCurveTo(tx+Math.cos(a)*L*.55,ty+Math.sin(a)*L*.7-3,ex,ey);c.quadraticCurveTo(tx+Math.cos(a)*L*.5,ty+Math.sin(a)*L*.45+3,tx,ty+2);c.fillStyle=col;c.fill();}
  }
  function paint(now){
    raf=0;if(!cv||!cv.isConnected)return;
    if(now-lastDraw<30&&target==null){raf=requestAnimationFrame(paint);return;}const dt=Math.min(80,now-lastDraw);lastDraw=now;
    const W=cv.clientWidth,H=cv.clientHeight,r=Math.min(2,devicePixelRatio||1);if(!W||!H){raf=requestAnimationFrame(paint);return;}
    if(cv.width!==Math.round(W*r)||cv.height!==Math.round(H*r)){cv.width=W*r;cv.height=H*r;}
    const real=mode==='welcome'?null:nowMin();
    if(mode==='welcome'){const t=times();shown=shown==null?t.fajr-50:Math.min(t.sunrise+28,shown+dt*.016);}
    else if(shown==null)shown=real;else if(target!=null){shown+=(real-shown)*Math.min(1,dt/420);if(Math.abs(real-shown)<.6)target=null;}else shown=real;
    const m=shown,P=palette(m),t=times(),c=g;c.setTransform(r,0,0,r,0,0);
    const hz=mode==='welcome'?H*.5:H*.735,q=c.createLinearGradient(0,0,0,hz);q.addColorStop(0,css(P[0]));q.addColorStop(.58,css(P[1]));q.addColorStop(1,css(P[2]));c.fillStyle=q;c.fillRect(0,0,W,hz+2);
    const night=Math.max(0,Math.min(1,Math.max((t.fajr+35-m)/60,(m-t.maghrib-18)/50)));
    if(night>0)for(const [x,y,s,p] of stars){c.globalAlpha=night*(.45+.5*Math.sin(now*.0013+p));c.fillStyle='#fff';c.beginPath();c.arc(x*W,y*hz,s,0,7);c.fill();}c.globalAlpha=1;
    const X=v=>W*.07+(v-t.fajr)/(t.isha-t.fajr)*W*.86,top=hz-(mode==='welcome'?H*.2:Math.min(150,H*.33)),Y=v=>hz+6-Math.sin((v-t.sunrise)/(t.maghrib-t.sunrise)*Math.PI)*(hz-top)*(v<t.sunrise||v>t.maghrib?.5:1);
    if(m>t.fajr-15&&m<t.maghrib+45){                             // the sun, lower means larger and warmer
      const x=mode==='welcome'?W*.5:X(m),y=mode==='welcome'?hz+30-(m-t.fajr+50)/(t.sunrise+78-t.fajr)*H*.2:Y(m),h=Math.max(0,Math.min(1,(hz-y)/(hz-top))),R=15+(1-h)*9;
      const w=mix([255,150,80],[255,240,205],h),a=c.createRadialGradient(x,y,0,x,y,R*9);a.addColorStop(0,css(w,.75));a.addColorStop(.18,css(w,.32));a.addColorStop(1,css(w,0));c.save();c.beginPath();c.rect(0,0,W,hz);c.clip();c.fillStyle=a;c.fillRect(0,0,W,hz);
      c.translate(x,y);c.rotate(now*.00004);c.fillStyle=css(w,.035);for(let i=0;i<12;i++){c.rotate(Math.PI/6);c.beginPath();c.moveTo(0,0);c.lineTo(-R*.9,-R*11);c.lineTo(R*.9,-R*11);c.fill();}
      c.setTransform(r,0,0,r,0,0);c.fillStyle=css(mix(w,[255,255,255],.45));c.beginPath();c.arc(x,y,R,0,7);c.fill();c.restore();
    }
    if(night>.05&&mode!=='welcome'){                                               // the moon, shaped by the hijri day
      const x=W*.8,y=hz*.27,R=17,d=parseInt(hijri(today()))||15,ph=(d-1)/29.5,k=Math.cos(ph*2*Math.PI),a=c.createRadialGradient(x,y,R*.6,x,y,R*5);a.addColorStop(0,`rgba(214,226,255,${.34*night})`);a.addColorStop(1,'rgba(214,226,255,0)');c.fillStyle=a;c.fillRect(0,0,W,hz);
      c.globalAlpha=night;c.fillStyle='rgba(180,195,235,.13)';c.beginPath();c.arc(x,y,R,0,7);c.fill();c.save();c.translate(x,y);if(ph>.5)c.scale(-1,1);c.fillStyle='#F3EFDF';c.beginPath();c.arc(0,0,R,-Math.PI/2,Math.PI/2);c.ellipse(0,0,Math.abs(k)*R,R,0,Math.PI/2,-Math.PI/2,k>0);c.fill();c.restore();
      c.fillStyle='rgba(120,125,150,.2)';for(const [a1,b1,s1] of [[-5,-5,3.4],[4,3,2.6],[-2,7,2]]){c.beginPath();c.arc(x+a1,y+b1,s1,0,7);c.fill();}c.globalAlpha=1;
    }
    if(!puff)cloud();const cl=.5-night*.4;for(const o of clouds){const w=260*o[2],x=((o[0]*W+now*o[3])%(W+w))-w;c.globalAlpha=cl;c.drawImage(puff,x,o[1]*hz,w,90*o[2]);}c.globalAlpha=1;
    if(night<.3){c.strokeStyle=css(P[4],.75);c.lineWidth=1.5;for(const [d,o] of birds){const x=(now*.014+d+60)%(W+240)-60,y=hz*.42+o+Math.sin(now*.0007+d)*7,f=Math.sin(now*.008+d)*3.2;c.beginPath();c.moveTo(x-6,y-f);c.quadraticCurveTo(x-2,y-2,x,y);c.quadraticCurveTo(x+2,y-2,x+6,y-f);c.stroke();}}
    if(mode!=='welcome'){                                        // the day's path with a mark for each prayer
      c.setLineDash([1.5,6]);c.lineCap='round';c.lineWidth=2;c.strokeStyle='rgba(255,255,255,.5)';c.beginPath();for(let v=t.sunrise;v<=t.maghrib;v+=10)c[v===t.sunrise?'moveTo':'lineTo'](X(v),Y(v));c.stroke();c.setLineDash([]);
      for(const v of [t.dhuhr,t.asr]){c.fillStyle='#fff';c.globalAlpha=m>=v?1:.7;c.beginPath();c.arc(X(v),Y(v),4,0,7);c.fill();}c.globalAlpha=1;
    }
    /* hills, sea, shore */
    const hill=(y,h,k,a,o)=>{c.fillStyle=css(a);c.beginPath();c.moveTo(0,hz+2);for(let x=0;x<=W+8;x+=8)c.lineTo(x,hz-y-(Math.sin(x*k+o)*.6+Math.sin(x*k*2.3+o*2)*.4)*h);c.lineTo(W+8,hz+2);c.fill();};
    hill(11,9,.014,mix(P[4],P[2],.5),1.1);hill(4,6,.021,mix(P[4],P[2],.24),2.7);
    mosque(c,W*(mode==='welcome'?.5:.2),hz+1,mode==='welcome'?1.15:.62,css(mix(P[4],P[2],.05)),night+(m<t.sunrise&&m>t.fajr-60?.6:0));
    const s=c.createLinearGradient(0,hz,0,H);s.addColorStop(0,css(mix(P[3],P[2],.45)));s.addColorStop(.35,css(P[3]));s.addColorStop(1,css(P[5]));c.fillStyle=s;c.fillRect(0,hz,W,H-hz);
    const sx=night>.6?W*.8:mode==='welcome'?W*.5:X(m),shine=night>.6?[205,218,255]:mix([255,170,90],[255,250,225],Math.min(1,Math.max(0,(hz-Y(m))/90)));
    for(let i=0;i<20;i++){const y=hz+3+i*i*.34+i*1.5;if(y>H-8)break;const w=(9+i*4)*(.55+.45*Math.sin(now*.0016+i*1.9)),dx=Math.sin(now*.0011+i*2.7)*(3+i*.9);c.fillStyle=css(shine,.5*(1-i/22));c.fillRect(sx-w/2+dx,y,w,1.5+i*.07);}
    c.strokeStyle='rgba(255,255,255,.1)';c.lineWidth=1;for(let i=0;i<7;i++){const y=hz+9+i*i*1.9+i*5;c.beginPath();for(let x=0;x<=W;x+=14)c.lineTo(x,y+Math.sin(x*.03+now*.0011+i*1.7)*1.7);c.stroke();}
    const L=css(P[5]);palm(c,W*.93,hz+34,mode==='welcome'?120:78,-16,css(P[4]),now);palm(c,W*1.0,hz+42,mode==='welcome'?86:56,-8,css(P[4]),now+900);
    const e=c.createLinearGradient(0,H-74,0,H);e.addColorStop(0,css(P[5],0));e.addColorStop(1,L);c.fillStyle=e;c.fillRect(0,H-74,W,74);
    if(!document.hidden&&(!matchMedia('(prefers-reduced-motion: reduce)').matches||target!=null))raf=requestAnimationFrame(paint);
  }
  const wake=()=>{if(cv&&!raf&&!window.__still){lastDraw=performance.now();raf=requestAnimationFrame(paint);}};
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)wake();});
  const el=document.createElement('canvas');el.className='skycanvas';el.setAttribute('aria-hidden','true');
  return {
    show(box,how='',sweep=false){if(mode!==how){shown=null;mode=how;}cv=el;g=g||el.getContext('2d');box.prepend(el);if(sweep){const t=times(),m=nowMin();shown=m>t.sunrise?t.fajr:Math.max(0,m-240);target=1;}wake();},
    colours(){const P=palette(nowMin());return {bg:css(P[5]).replace(',1)',')').replace('rgba','rgb'),rgb:P[5].map(Math.round),tint:css(mix(P[1],P[2],.4))};}};
})();
