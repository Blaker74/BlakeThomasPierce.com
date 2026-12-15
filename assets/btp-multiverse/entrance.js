/* BTP MULTIVERSE: clickable name plaques that play each song. */
(function(){
'use strict';
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;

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
