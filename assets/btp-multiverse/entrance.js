/* BTP MULTIVERSE: ghost-flame entrance (WebGL, procedural) and clickable name plaques that play each song. */
(function(){
'use strict';
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
var head=document.querySelector('.opening');
var img=head&&head.querySelector('img');

/* ---------- ghost flames along the sides and lower corners; never over the name plaques ---------- */
var VS='attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
var FS=[
'#ifdef GL_FRAGMENT_PRECISION_HIGH','precision highp float;','#else','precision mediump float;','#endif',
'uniform vec2 uRes;uniform float uT,uIgn,uBoost,uFlick;',
'float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
'float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}',
'float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+vec2(7.1,3.7);a*=.5;}return s;}',
'float tongues(vec2 p,float side,float t,float H,out float core){',
' float acc=0.;core=0.;',
' for(int i=0;i<6;i++){',
'  float fi=float(i);float xi=(fi+.5)/6.*.2;float k=1.-xi/.26;',
'  float rnd=vn(vec2(fi*3.7+side*11.,t*.8+fi));',
'  float h=H*(.12+.88*k*k)*(.72+.5*rnd);',
'  float y=p.y/h;if(y>1.)continue;',
'  float sway=(sin(p.y*7.-t*2.6+fi*2.1+side*3.)*.5+(vn(vec2(p.y*3.2,fi+t*.6))-.5)*1.5)*.09*y*(1.+k);',
'  float cx=xi+sway+y*y*.02;',
'  float w=(.062+.036*k)*pow(1.-y,.7)*(.6+.4*smoothstep(0.,.22,y));',
'  float s=1.-abs(p.x-cx)/max(w,1e-3);',
'  acc=max(acc,s*(1.-y*.3));',
'  core=max(core,(1.-abs(p.x-cx)/max(w*.45,1e-3))*(1.-y*.6));',
' }',
' return acc;}',
'void main(){',
' vec2 uv=gl_FragCoord.xy/uRes;float asp=uRes.x/uRes.y;',
' float side=uv.x<.5?0.:1.;float x=min(uv.x,1.-uv.x);',
' vec2 p=vec2(x*asp,uv.y);',
' float glow=exp(-p.x*7.)*(1.-smoothstep(0.,.75,uv.y))*.16*uIgn;',
' vec3 col=vec3(0.);float al=0.;',
' float H=mix(.05,.66,uIgn)*uBoost;',
' if(p.x<.45&&uv.y<H*1.2){',
'  float t=uT;float core;',
'  float acc=tongues(p,side,t,H,core);',
'  float nz=fbm(vec2(p.x*9.+side*7.,p.y*3.5-t*1.6));',
'  float fl=1.-uFlick*(.18*vn(vec2(t*6.,side*3.+p.y*2.)));',
'  float dens=(acc+(nz-.5)*.95*(.35+p.y/H))*fl;',
'  float f=smoothstep(.02,.4,dens);',
'  float cf=smoothstep(.2,.95,core*fl+(nz-.5)*.25);',
'  vec3 c=mix(vec3(.0,.32,.46),vec3(.10,.82,1.),smoothstep(.12,.62,dens));',
'  c=mix(c,vec3(.72,1.,1.),cf);',
'  col=c;al=f*.85;',
' }',
' vec2 d=abs(uv-vec2(.496,.918))-vec2(.368,.066);float mk=smoothstep(0.,.03,max(d.x,d.y));',
' col=col*al+vec3(.05,.55,.65)*glow;al=al*.45+glow*.2;',
' gl_FragColor=vec4(col*mk,al*mk);',
'}'].join('\n');

var G=(function(){
  var cv=head&&head.querySelector('.flames');
  if(!cv)return null;
  var gl=null;try{gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,powerPreference:'low-power'});}catch(e){}
  if(!gl){head.classList.add('noflame-gl');return null;}
  function sh(t,s){var o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)){throw new Error(gl.getShaderInfoLog(o));}return o;}
  var pr;try{pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw new Error('link');}catch(e){head.classList.add('noflame-gl');return null;}
  gl.useProgram(pr);
  var b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  var la=gl.getAttribLocation(pr,'a');gl.enableVertexAttribArray(la);gl.vertexAttribPointer(la,2,gl.FLOAT,false,0,0);
  var U={res:gl.getUniformLocation(pr,'uRes'),t:gl.getUniformLocation(pr,'uT'),ign:gl.getUniformLocation(pr,'uIgn'),boost:gl.getUniformLocation(pr,'uBoost'),flick:gl.getUniformLocation(pr,'uFlick')};
  var running=false,raf=0,visible=true,t0=0,lastDraw=0,small=false;
  function size(){var r=cv.getBoundingClientRect();var k=Math.min(window.devicePixelRatio||1,1.5);var w=Math.max(2,Math.min(1500,Math.round(r.width*k))),h=Math.max(2,Math.round(w*r.height/Math.max(1,r.width)));cv.width=w;cv.height=h;gl.viewport(0,0,w,h);small=r.width<700;if(!running||reduce)draw(performance.now());}
  function sm(a,b2,x){x=Math.max(0,Math.min(1,(x-a)/(b2-a)));return x*x*(3-2*x);}
  function draw(now){
    var te=Math.max(0,(now-t0)/1000);
    var ign=reduce?1:sm(.5,3.6,te),boost=reduce?1:1+.28*(1-sm(5,10,te));
    gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform2f(U.res,cv.width,cv.height);gl.uniform1f(U.t,reduce?3.0:te+2.0);gl.uniform1f(U.ign,ign);gl.uniform1f(U.boost,boost);gl.uniform1f(U.flick,reduce?0:1);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  }
  function frame(now){raf=0;if(!running||reduce)return;if(!small||now-lastDraw>=33){lastDraw=now;draw(now);}raf=requestAnimationFrame(frame);}
  function wake(){if(running&&!raf&&visible&&!document.hidden&&!reduce)raf=requestAnimationFrame(frame);}
  function start(){t0=performance.now();running=true;size();if(reduce)draw(t0);else wake();}
  if('IntersectionObserver' in window)new IntersectionObserver(function(es){visible=es[0].isIntersecting;if(visible)wake();else if(raf){cancelAnimationFrame(raf);raf=0;}}).observe(head);
  document.addEventListener('visibilitychange',function(){if(document.hidden){if(raf){cancelAnimationFrame(raf);raf=0;}}else wake();});
  window.addEventListener('resize',function(){if(running)size();});
  cv.addEventListener('webglcontextlost',function(e){e.preventDefault();running=false;if(raf){cancelAnimationFrame(raf);raf=0;}head.classList.add('noflame-gl');});
  window.btpFlames={draw:function(t,ign,boost,flick){gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.uniform2f(U.res,cv.width,cv.height);gl.uniform1f(U.t,t);gl.uniform1f(U.ign,ign);gl.uniform1f(U.boost,boost);gl.uniform1f(U.flick,flick);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);},stop:function(){running=false;if(raf)cancelAnimationFrame(raf);}};
  return {start:start};
})();

/* ---------- entrance trigger (every load, and when the page is restored from the back/forward cache) ---------- */
function onPlay(){if(G)G.start();}
if(head){
  if(head.classList.contains('play'))onPlay();
  new MutationObserver(function(){if(head.classList.contains('play')){onPlay();}}).observe(head,{attributes:true,attributeFilter:['class']});
  window.addEventListener('pageshow',function(e){
    if(e.persisted){head.classList.remove('play');void head.offsetWidth;head.classList.add('play');}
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
