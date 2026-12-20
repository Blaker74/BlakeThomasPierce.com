/* BTP MULTIVERSE: clickable name plaques that play each song. */
(function(){
'use strict';
var theme=document.getElementById('theme'), music=document.getElementById('music'),motion=document.getElementById('motion'),stage=document.getElementById('legends');
music.onclick=function(){
 if(!theme.paused){theme.pause();return;}
 document.querySelectorAll('video.video').forEach(function(v){try{v.pause();}catch(e){}});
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
var hlsMap=new WeakMap();
function videoOf(id){var s=document.getElementById(id);return s&&s.querySelector('video.video');}
function setupHls(v){
  var url=v.getAttribute('data-hls');
  if(!url||hlsMap.has(v))return;
  if(v.canPlayType('application/vnd.apple.mpegurl')){
    v.src=url;
    hlsMap.set(v,{start:function(){}});
    return;
  }
  if(window.Hls&&window.Hls.isSupported()){
    var hls=new window.Hls({autoStartLoad:false});
    var started=false;
    hls.loadSource(url);
    hls.attachMedia(v);
    var start=function(){if(!started){started=true;hls.startLoad();}};
    v.addEventListener('play',start,{once:true});
    hlsMap.set(v,{hls:hls,start:start});
  }else{
    v.src=url;
    hlsMap.set(v,{start:function(){}});
  }
}
var allVideos=Array.prototype.slice.call(document.querySelectorAll('video.video'));
allVideos.forEach(function(v){
  setupHls(v);
  v.addEventListener('play',function(){
    var entry=hlsMap.get(v);
    if(entry&&entry.start)entry.start();
    theme.pause();
    allVideos.forEach(function(other){if(other!==v&&!other.paused){try{other.pause();}catch(e){}}});
    window.btpNowPlaying=v.getAttribute('aria-label')||v.title||'';
  });
});
function playSong(key){
  theme.pause();
  var id=SONGS[key],v=videoOf(id);
  if(!v)return false;
  var wrap=v.closest('.panel-wrap')||v;
  wrap.scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'});
  allVideos.forEach(function(other){if(other!==v&&!other.paused){try{other.pause();}catch(e){}}});
  setupHls(v);
  var entry=hlsMap.get(v);
  if(entry&&entry.start)entry.start();
  try{
    var p=v.play();
    if(p&&typeof p.catch==='function')p.catch(function(){});
  }catch(e){}
  return true;
}
var hots=document.querySelectorAll('.opening .hot,.opening .cast-hit');
for(var i=0;i<hots.length;i++)hots[i].addEventListener('click',function(ev){
  var k=this.getAttribute('data-song');
  if(playSong(k))ev.preventDefault();
});
window.btpPlaySong=playSong;
})();
