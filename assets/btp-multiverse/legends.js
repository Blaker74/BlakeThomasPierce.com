/* BTP MULTIVERSE: clickable name plaques that play each song. */
(function(){
'use strict';
var theme=document.getElementById('theme'), music=document.getElementById('music'),motion=document.getElementById('motion'),stage=document.getElementById('legends');
music.onclick=function(){
 if(!theme.paused){theme.pause();return;}
 clearInterval(timer);
 document.querySelectorAll('iframe.video').forEach(function(f){cmd(f,'pauseVideo')});
 theme.play().catch(function(){theme.controls=true;music.hidden=true});
};
theme.onplaying=function(){music.textContent='Ⅱ Pause music'};
theme.onpause=function(){music.textContent='▶ Resume music'};
theme.onended=function(){music.textContent='▶ Replay music'};
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;

/* The sanctuary and characters are locked; only isolated wing layers flap. */
var pref=matchMedia('(prefers-reduced-motion: reduce)');
var running=!reduce,fireOn=false,flames=document.getElementById('flames');
var layers=document.getElementById('sanctuary-motion');
function label(){
  motion.textContent=running?'Pause motion':'Play motion';
  document.documentElement.classList.toggle('motion-paused',!running);
}
function labelFire(){
  flames.textContent=fireOn?'Flames on':'Flames off';
  flames.setAttribute('aria-pressed',String(fireOn));
  document.documentElement.classList.toggle('fire-paused',!fireOn);
}
label();labelFire();
motion.onclick=function(){running=!running;label();};
flames.onclick=function(){fireOn=!fireOn;labelFire();};
pref.addEventListener('change',function(){if(pref.matches){running=false;fireOn=false;label();labelFire();}});
var embers=stage.querySelector('.sanctuary-embers');
for(var i=0;i<24;i++){
  var ember=document.createElement('i');
  ember.style.setProperty('--x',((i*37+11)%100)+'%');
  ember.style.setProperty('--y',(45+(i*17)%50)+'%');
  ember.style.setProperty('--drift',((i%5-2)*22)+'px');
  ember.style.setProperty('--duration',(5+(i%7)*.85)+'s');
  ember.style.setProperty('--delay',(-i*.71)+'s');
  ember.style.setProperty('--size',(1+(i%4)*.55)+'px');
  embers.appendChild(ember);
}
// Switch from the original poster to the isolated layers only once every asset
// is decoded, avoiding flashes, missing wings, or any background deformation.
var images=Array.from(layers.querySelectorAll('img'));
function checkLayers(){
 if(images.every(function(im){return im.complete&&im.naturalWidth>0;})){
   layers.hidden=false;
 }
}
images.forEach(function(im){im.addEventListener('load',checkLayers,{once:true});});
checkLayers();
/* ---------- name plaques: scroll to that song's video and start it ---------- */
var SONGS={malachi:'malachi',eumorphia:'eumorphia',rider:'midnight-rider',sireve:'sireve'};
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
  if(st!==null){state.set(f,st);if(st===1){theme.pause();
    for(var j=0;j<fs.length;j++)if(fs[j]!==f)cmd(fs[j],'pauseVideo');
    window.btpNowPlaying=f.title;
  }}
});
function playSong(key){theme.pause();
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
var hots=document.querySelectorAll('.opening .hot,.opening .cast-hit');
for(var i=0;i<hots.length;i++)hots[i].addEventListener('click',function(ev){
  var k=this.getAttribute('data-song');
  if(playSong(k))ev.preventDefault();
});
window.btpPlaySong=playSong;
})();

