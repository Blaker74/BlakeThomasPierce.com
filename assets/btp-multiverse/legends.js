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

var storm=document.getElementById('lightning'),pref=matchMedia('(prefers-reduced-motion: reduce)');
var enabled=!pref.matches, pending, flash, east=false;
try{enabled=enabled&&localStorage.getItem('btp-lightning')!=='off'}catch(e){}
function updateStorm(){
 clearTimeout(pending);
 if(flash)flash.cancel();
 storm.textContent=enabled?'Lightning on':'Lightning off';
 storm.setAttribute('aria-pressed',String(enabled));
 if(enabled&&running&&!document.hidden)pending=setTimeout(strike,1800);
}
function strike(){
 if(!enabled||!running||document.hidden)return;
 east=!east;
 var peak=.78+.22*Math.random();
 flash=stage.querySelector(east?'.east':'.west').animate([
 {opacity:0,offset:0},{opacity:peak,offset:.055},{opacity:.48,offset:.21},
 {opacity:.17,offset:.49},{opacity:0,offset:1}],{duration:650+Math.random()*300});
 pending=setTimeout(strike,4400+Math.random()*4900)
}
storm.onclick=function(){enabled=!enabled;try{localStorage.setItem('btp-lightning',enabled?'on':'off')}catch(e){}updateStorm()};
document.addEventListener('visibilitychange',updateStorm);
pref.addEventListener('change',function(){if(pref.matches){enabled=false;running=false;label();updateStorm()}});
var running=!reduce, frame=8, sheet=new Image(),ready=false;
function label(){motion.textContent=running?'Pause motion':'Play motion';document.documentElement.classList.toggle('motion-paused',!running)}
label();updateStorm();
function advance(){frame=(frame+1)%36;stage.style.backgroundPosition=(frame%6)*20+'% '+Math.floor(frame/6)*20+'%'}
sheet.onload=function(){ready=true;stage.style.backgroundImage='url('+sheet.src+')';advance();stage.querySelector('img').style.opacity=0};
sheet.onerror=function(){motion.hidden=true};
function loadSheet(){sheet.src='/assets/btp-multiverse/harp.webp?v=2'}
if(running)loadSheet();
motion.onclick=function(){running=!running;label();updateStorm();if(running&&!sheet.src)loadSheet()};
setInterval(function(){if(ready&&running&&!document.hidden)advance()},1000/15);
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
var hots=document.querySelectorAll('.opening .hot,.opening .sireve-cast');
for(var i=0;i<hots.length;i++)hots[i].addEventListener('click',function(ev){
  var k=this.getAttribute('data-song');
  if(playSong(k))ev.preventDefault();
});
window.btpPlaySong=playSong;
})();
