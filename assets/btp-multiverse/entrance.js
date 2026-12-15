/* BTP MULTIVERSE: entrance embers + music player (button lives in the visit-counter strip, never on the artwork). */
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

/* ---------- music player ---------- */
var btn=document.getElementById('music-toggle');
if(!btn||!(window.AudioContext||window.webkitAudioContext)||!window.BTPMusic){return;}
var label=btn.querySelector('.ml'),KEY='btp-music',LEVEL=.5;
var ctx=null,master=null,engine=null,timer=0,next=0,stepIdx=0,running=false;
var started=false,pending=false,userMuted=false,ytPlaying={},state='idle';
try{userMuted=localStorage.getItem(KEY)==='off';}catch(e){}
try{if(navigator.audioSession)navigator.audioSession.type='playback';}catch(e){}   // iPhone: play even with the silent switch on

function setState(s){
  state=s;btn.hidden=false;btn.dataset.state=s;btn.setAttribute('aria-pressed',s==='on'?'true':'false');
  label.textContent=s==='on'?'Music on':s==='off'?'Music off':'Play music';
  btn.setAttribute('aria-label',s==='on'?'Medieval music is on. Press to turn it off.':s==='off'?'Medieval music is off. Press to turn it on.':'Play medieval background music');
}
function anyYT(){for(var k in ytPlaying)if(ytPlaying[k])return true;return false;}
function audible(){return started&&!userMuted&&!anyYT()&&!document.hidden;}

function tick(){
  var ahead=ctx.currentTime+.8;
  while(next<ahead){engine.step(stepIdx,next);stepIdx++;next+=engine.eighth;}
}
function play(){
  if(running||!ctx)return;running=true;
  ctx.resume();
  next=ctx.currentTime+.15;
  master.gain.cancelScheduledValues(ctx.currentTime);master.gain.setValueAtTime(master.gain.value,ctx.currentTime);
  master.gain.linearRampToValueAtTime(LEVEL,ctx.currentTime+3);       // gentle fade in
  tick();timer=setInterval(tick,150);
}
function halt(){
  if(!running)return;running=false;clearInterval(timer);
  var t=ctx.currentTime;master.gain.cancelScheduledValues(t);master.gain.setValueAtTime(master.gain.value,t);master.gain.linearRampToValueAtTime(0,t+.9);
  setTimeout(function(){if(!running)ctx.suspend();},1100);
}
function sync(){if(audible())play();else halt();}

function begin(){
  var AC=window.AudioContext||window.webkitAudioContext;
  ctx=new AC();master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);
  engine=BTPMusic.create(ctx,master);
}
function start(){
  if(started||pending||userMuted)return;pending=true;
  try{
    if(!ctx)begin();
    var p=ctx.resume();
    var ok=function(){pending=false;if(ctx.state==='running'){started=true;removeGestures();setState('on');sync();}};
    if(p&&p.then)p.then(ok,function(){pending=false;});else ok();
  }catch(e){pending=false;}
}
var evs=['pointerup','touchend','click','keydown'],scEvs=['scroll','wheel'];
function onGesture(e){
  if(e.type==='keydown'&&(e.key==='Shift'||e.key==='Control'||e.key==='Alt'||e.key==='Meta'))return;
  start();
}
function onScroll(){if(navigator.userActivation&&navigator.userActivation.hasBeenActive)start();}
function removeGestures(){evs.forEach(function(n){document.removeEventListener(n,onGesture,true);});scEvs.forEach(function(n){window.removeEventListener(n,onScroll);});}

btn.addEventListener('click',function(){
  if(state==='idle'&&!userMuted){start();return;}
  if(state==='on'){userMuted=true;setState('off');try{localStorage.setItem(KEY,'off');}catch(e){}sync();}
  else{userMuted=false;try{localStorage.removeItem(KEY);}catch(e){}
    if(!started){setState('on');pending=false;start();}else{setState('on');sync();}}
});
document.addEventListener('visibilitychange',function(){if(started)sync();});

/* pause the music while a YouTube video on the page is playing */
window.addEventListener('message',function(e){
  if(e.origin!=='https://www.youtube-nocookie.com'&&e.origin!=='https://www.youtube.com')return;
  var d=e.data;if(typeof d==='string'){try{d=JSON.parse(d);}catch(x){return;}}
  if(!d||typeof d!=='object')return;
  var st=d.event==='onStateChange'?d.info:(d.event==='infoDelivery'&&d.info&&typeof d.info.playerState==='number'?d.info.playerState:null);
  if(st===null||st===undefined)return;
  var frames=document.querySelectorAll('iframe.video'),k=-1;
  for(var i=0;i<frames.length;i++)if(frames[i].contentWindow===e.source)k=i;
  if(k<0)return;
  ytPlaying[k]=(st===1||st===3);        // playing or buffering
  if(started)sync();
});
Array.prototype.forEach.call(document.querySelectorAll('iframe.video'),function(f){
  function listen(){try{f.contentWindow.postMessage(JSON.stringify({event:'listening',id:1,channel:'widget'}),'*');
    f.contentWindow.postMessage(JSON.stringify({event:'command',func:'addEventListener',args:['onStateChange'],id:1,channel:'widget'}),'*');}catch(e){}}
  f.addEventListener('load',function(){listen();setTimeout(listen,1200);});
});

setState(userMuted?'off':'idle');
if(!userMuted){
  evs.forEach(function(n){document.addEventListener(n,onGesture,true);});
  scEvs.forEach(function(n){window.addEventListener(n,onScroll,{passive:true});});
}
window.__btpMusic=function(){return {state:state,started:started,running:running,ctx:ctx&&ctx.state,yt:anyYT()};};
})();
