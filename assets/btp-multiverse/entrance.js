/* BTP MULTIVERSE: entrance embers + ambient shimmer, and clickable name plaques that play each song. */
(function(){
'use strict';
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
var head=document.querySelector('.opening');
var img=head&&head.querySelector('img');

/* ---------- embers: heavy during the entrance, then a few drifting forever (never over the name plaques) ---------- */
var E=(function(){
  var cv=head&&head.querySelector('.embers');
  if(reduce||!cv||!cv.getContext)return null;
  var ctx=cv.getContext('2d'),W=0,H=0,dpr=Math.min(window.devicePixelRatio||1,2),ps=[],t0=0,last=0,raf=0,visible=true,running=false,enter=0;
  function size(){var r=cv.getBoundingClientRect();W=r.width;H=r.height;cv.width=Math.max(1,Math.round(W*dpr));cv.height=Math.max(1,Math.round(H*dpr));ctx.setTransform(dpr,0,0,dpr,0,0);}
  function spawn(big){
    var s=Math.max(.9,W/1000);
    ps.push({x:Math.random()*W,y:H+6,vx:(Math.random()-.35)*22*s,vy:-(big?40+Math.random()*70:26+Math.random()*34)*s,
      r:(big?1.3+Math.random()*2.2:1+Math.random()*1.4)*s,a:big?.65+Math.random()*.35:.38+Math.random()*.3,ph:Math.random()*6.28,
      hue:Math.random()<.18?200:(24+Math.random()*24),spark:big&&Math.random()<.25});
  }
  function frame(now){
    raf=0;if(!running)return;
    if(!t0){t0=now;last=now;}
    var dt=Math.min(.05,(now-last)/1000);last=now;
    var el=(now-enter)/1000,intense=el>=0&&el<8.5,maxP=intense?110:16;
    ctx.clearRect(0,0,W,H);
    if(el>=.6){
      var rate=intense?(el<6?46:20):1.1;
      if(ps.length<maxP&&Math.random()<dt*rate)spawn(intense);
      if(intense&&ps.length<maxP&&Math.random()<dt*rate)spawn(true);
    }
    ctx.globalCompositeOperation='lighter';
    for(var i=ps.length-1;i>=0;i--){
      var p=ps[i];p.ph+=dt*2.2;p.x+=(p.vx+Math.sin(p.ph)*12)*dt;p.y+=p.vy*dt;
      if(p.y<-8||p.x<-10||p.x>W+10){ps.splice(i,1);continue;}
      var life=Math.max(0,Math.min(1,p.y/(H*.8)));
      var a=Math.min(1,p.a*life*(.75+.25*Math.sin(p.ph*3)));
      var rr=p.r*(p.spark?6.5:6),g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,rr);
      g.addColorStop(0,'hsla('+p.hue+',100%,82%,'+a+')');g.addColorStop(.3,'hsla('+p.hue+',100%,62%,'+a*.55+')');g.addColorStop(1,'hsla('+p.hue+',95%,50%,0)');
      ctx.fillStyle=g;ctx.beginPath();ctx.arc(p.x,p.y,rr,0,6.283);ctx.fill();
      if(p.spark){ctx.strokeStyle='hsla('+p.hue+',100%,85%,'+a*.6+')';ctx.lineWidth=Math.max(1,p.r*.5);ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x-p.vx*.05,p.y-p.vy*.05);ctx.stroke();}
    }
    ctx.globalCompositeOperation='source-over';
    raf=requestAnimationFrame(frame);
  }
  function wake(){if(running&&!raf&&visible&&!document.hidden){last=performance.now();raf=requestAnimationFrame(frame);}}
  function start(){size();ps.length=0;enter=performance.now();running=true;wake();}
  if('IntersectionObserver' in window)new IntersectionObserver(function(es){visible=es[0].isIntersecting;if(visible)wake();else if(raf){cancelAnimationFrame(raf);raf=0;}}).observe(head);
  document.addEventListener('visibilitychange',function(){if(document.hidden){if(raf){cancelAnimationFrame(raf);raf=0;}}else wake();});
  window.addEventListener('resize',size);
  return {start:start};
})();

/* ---------- entrance trigger (every load, and when the page is restored from the back/forward cache) ---------- */
var shimTimer=0;
function onPlay(){
  if(E)E.start();
  clearTimeout(shimTimer);
  if(reduce)return;
  (function loop(){shimTimer=setTimeout(function(){if(!document.hidden){head.classList.remove('shim');void head.offsetWidth;head.classList.add('shim');}loop();},16000);})();
}
if(head){
  if(head.classList.contains('play'))onPlay();
  new MutationObserver(function(){if(head.classList.contains('play')){onPlay();}}).observe(head,{attributes:true,attributeFilter:['class']});
  window.addEventListener('pageshow',function(e){
    if(e.persisted){head.classList.remove('play','shim');void head.offsetWidth;head.classList.add('play');}
  });
}

/* ---------- name plaques: scroll to that song's video and start it ---------- */
var SONGS={malachi:'malachi',eumorphia:'eumorphia',rider:'midnight-rider'};
var YT='https://www.youtube-nocookie.com';
var state=new WeakMap(),timer=0;
function frameOf(id){var s=document.getElementById(id);return s&&s.querySelector('iframe.video');}
function cmd(f,fn){try{f.contentWindow.postMessage(JSON.stringify({event:'command',func:fn,args:[]}),'*');}catch(e){}}
function listen(f){try{f.contentWindow.postMessage(JSON.stringify({event:'listening',id:1,channel:'widget'}),'*');}catch(e){}}
window.addEventListener('message',function(e){
  if(String(e.origin).indexOf('youtube')<0)return;
  var d;try{d=typeof e.data==='string'?JSON.parse(e.data):e.data;}catch(x){return;}
  if(!d)return;
  var fs=document.querySelectorAll('iframe.video'),f=null;
  for(var i=0;i<fs.length;i++)if(fs[i].contentWindow===e.source)f=fs[i];
  if(!f)return;
  var st=d.event==='onStateChange'?d.info:(d.info&&typeof d.info.playerState==='number'?d.info.playerState:null);
  if(st!==null){state.set(f,st);if(st===1){
    for(var j=0;j<fs.length;j++)if(fs[j]!==f)cmd(fs[j],'pauseVideo');
    window.btpNowPlaying=f.title;
  }}
});
function playSong(key){
  var id=SONGS[key],f=frameOf(id);if(!f)return false;
  var wrap=f.closest('.panel-wrap')||f;
  f.loading='eager';
  wrap.scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'});
  clearInterval(timer);
  var tries=0,fallback=false;
  timer=setInterval(function(){
    tries++;
    if(state.get(f)===1||tries>28){clearInterval(timer);return;}
    listen(f);cmd(f,'playVideo');
    if(tries===14&&!fallback&&state.get(f)!==1){fallback=true;try{f.src=f.src.replace(/&autoplay=1/,'')+'&autoplay=1';}catch(x){}}
  },450);
  return true;
}
var hots=document.querySelectorAll('.opening .hot');
for(var i=0;i<hots.length;i++)hots[i].addEventListener('click',function(ev){
  var k=this.getAttribute('data-song');
  if(playSong(k))ev.preventDefault();
});
window.btpPlaySong=playSong;
})();
