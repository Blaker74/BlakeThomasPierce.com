/* BTP MULTIVERSE: entrance embers. */
(function(){
'use strict';
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- soft embers over the opening art, first ~7 seconds only ---------- */
(function embers(){
  if(reduce)return;
  var cv=document.querySelector('.embers'),img=document.querySelector('.opening img');
  if(!cv||!img||!cv.getContext)return;
  var ctx=cv.getContext('2d'),W=0,H=0,dpr=Math.min(window.devicePixelRatio||1,2),ps=[],t0=0,last=0,raf=0,DUR=7000,done=false;
  function size(){var r=cv.getBoundingClientRect();W=r.width;H=r.height;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);}
  function spawn(){
    var s=Math.max(.6,W/1400);
    ps.push({x:Math.random()*W,y:H+4,vx:(Math.random()-.4)*14*s,vy:-(22+Math.random()*38)*s,r:(.7+Math.random()*1.5)*s,a:.25+Math.random()*.3,ph:Math.random()*6.28,hue:Math.random()<.2?200:(28+Math.random()*16)});
  }
  function frame(now){
    if(!t0){t0=now;last=now;}
    var dt=Math.min(.05,(now-last)/1000),el=now-t0;last=now;
    ctx.clearRect(0,0,W,H);
    var fadeAll=el>DUR-1500?Math.max(0,(DUR-el)/1500):1;
    if(el<DUR-1500&&ps.length<46&&Math.random()<dt*22)spawn();
    for(var i=ps.length-1;i>=0;i--){
      var p=ps[i];p.ph+=dt*2;p.x+=(p.vx+Math.sin(p.ph)*9)*dt;p.y+=p.vy*dt;
      var life=Math.max(0,Math.min(1,p.y/(H*.9)));        // fades toward the top
      if(p.y<-6){ps.splice(i,1);continue;}
      var a=p.a*life*fadeAll,g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,p.r*4);
      g.addColorStop(0,'hsla('+p.hue+',90%,70%,'+a+')');g.addColorStop(1,'hsla('+p.hue+',90%,55%,0)');
      ctx.fillStyle=g;ctx.beginPath();ctx.arc(p.x,p.y,p.r*4,0,6.283);ctx.fill();
    }
    if(el<DUR){raf=requestAnimationFrame(frame);}else{done=true;cv.remove();}
  }
  function go(){size();raf=requestAnimationFrame(frame);}
  function ready(){setTimeout(go,500);}
  if(img.complete)ready();else img.addEventListener('load',ready,{once:true});
  window.addEventListener('resize',function(){if(!done)size();});
})();
})();
