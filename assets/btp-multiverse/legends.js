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

/* Warm, living sanctuary. Subtle localized mesh motion keeps the figures intact. */
var pref=matchMedia('(prefers-reduced-motion: reduce)');
var running=!reduce,fireOn=!reduce,flames=document.getElementById('flames');
var poster=document.getElementById('sanctuary-poster'),canvas=document.getElementById('sanctuary-motion'),renderMotion=null;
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
function setupMotion(){
 if(!poster.complete||!poster.naturalWidth)return;
 var gl;try{gl=canvas.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:false});}catch(e){return;}
 if(!gl)return;
 try{
   canvas.width=poster.naturalWidth;canvas.height=poster.naturalHeight;
   function compile(type,source){var shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader));return shader;}
   var vs='attribute vec2 position;varying vec2 uv;void main(){uv=vec2((position.x+1.0)*0.5,(1.0-position.y)*0.5);gl_Position=vec4(position,0.0,1.0);}';
   var fs=`precision mediump float;
   varying vec2 uv;uniform sampler2D image;uniform float time;
   float window1(float x,float a,float b,float c,float d){return smoothstep(a,b,x)*(1.0-smoothstep(c,d,x));}
   float ellipse(vec2 p,vec2 c,vec2 r){return 1.0-smoothstep(0.62,1.0,length((p-c)/r));}
   void main(){
     vec2 p=uv;
     // Gently lift the wing ends, leaving the shoulders, face, and background edges stable.
     float left=window1(p.x,.025,.10,.29,.42);
     float right=window1(p.x,.48,.59,.80,.91);
     float upper=window1(p.y,.025,.085,.30,.395);
     float protect=1.0-max(ellipse(p,vec2(.219,.30),vec2(.075,.115)),max(ellipse(p,vec2(.65,.30),vec2(.077,.125)),ellipse(p,vec2(.84,.30),vec2(.075,.125))));
     float lift=(left*pow(max(0.0,.42-p.x)/.42,.85)+right*pow(max(0.0,p.x-.48)/.44,.85))*upper*protect;
     p.y+=lift*.024*sin(time*1.85);
     p.x+=(right-left)*lift*.003*sin(time*1.85);
     // The hands and harmonica move together without shifting Malachi's legs or torso.
     float harp=ellipse(uv,vec2(.218,.318),vec2(.048,.075));
     p.x+=harp*.0014*sin(time*3.8);
     p.y+=harp*.0028*sin(time*3.8+1.0);
     gl_FragColor=texture2D(image,clamp(p,vec2(0.0),vec2(1.0)));
   }`;
   var program=gl.createProgram();
   gl.attachShader(program,compile(gl.VERTEX_SHADER,vs));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);
   if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
   gl.useProgram(program);
   var buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
   var pos=gl.getAttribLocation(program,'position');gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
   var tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,poster);
   var clock=gl.getUniformLocation(program,'time');gl.uniform1i(gl.getUniformLocation(program,'image'),0);
   gl.viewport(0,0,canvas.width,canvas.height);var elapsed=0,last=0;
   function frame(now){
     if(running && !document.hidden){if(last)elapsed+=Math.min((now-last)/1000,.05);gl.uniform1f(clock,elapsed);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);canvas.hidden=false;}
     else{canvas.hidden=true;}
     last=now;requestAnimationFrame(frame);
   }
   requestAnimationFrame(frame);
   canvas.addEventListener('webglcontextlost',function(e){e.preventDefault();canvas.hidden=true;});
 }catch(e){canvas.hidden=true;}
}
if(poster.complete)setupMotion();else poster.addEventListener('load',setupMotion,{once:true});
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

