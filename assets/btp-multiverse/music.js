/* BTP MULTIVERSE background music.
   Generated live in the browser with the Web Audio API (plucked lute/harp strings by Karplus-Strong synthesis,
   a soft drone and a recorder-like voice) in D Dorian. The tune is an original melody written for this site.
   No audio files, no samples, no third-party music, no licensing issues. */
(function(root){
'use strict';
var EIGHTH=0.34;                                   // seconds per eighth-note step
var N=function(m){return 440*Math.pow(2,(m-69)/12);};
// 8 bars x 8 steps. bass: [step, midi, vel]; melody: [step, midi]
var BARS=[
 {b:[[0,50,1],[4,57,.8]],m:[[0,74],[2,77],[3,76],[4,74],[6,69]]},
 {b:[[0,48,1],[4,55,.8]],m:[[0,72],[2,74],[3,72],[4,69],[6,67]]},
 {b:[[0,50,1],[4,57,.8]],m:[[0,69],[2,74],[3,76],[4,77],[5,76],[6,74]]},
 {b:[[0,45,1],[4,52,.8]],m:[[0,76],[2,77],[3,76],[4,74],[6,72]]},
 {b:[[0,41,1],[4,48,.8]],m:[[0,77],[2,81],[3,79],[4,77],[6,74]]},
 {b:[[0,48,1],[4,55,.8]],m:[[0,79],[2,76],[3,72],[4,74],[6,76]]},
 {b:[[0,43,1],[4,50,.8]],m:[[0,74],[2,79],[3,77],[4,76],[5,74],[6,71]]},
 {b:[[0,50,1],[4,57,.8]],m:[[0,74],[4,69],[6,62]]}
];
var INNER=[[2,.35],[6,.35]];                       // quiet inner-voice pluck on steps 2 and 6 (chord tone an octave above the bass fifth)
var STEPS=BARS.length*8;
function create(ctx,dest){
  var sr=ctx.sampleRate,cache={};
  var comp=ctx.createDynamicsCompressor();comp.threshold.value=-20;comp.ratio.value=3;
  comp.connect(dest);
  var bus=ctx.createGain();bus.gain.value=1;
  var lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=4200;lp.Q.value=.3;
  bus.connect(lp);
  var dry=ctx.createGain();dry.gain.value=.8;lp.connect(dry);dry.connect(comp);
  // soft hall reverb from a generated impulse response
  var irLen=Math.floor(sr*2.6),ir=ctx.createBuffer(2,irLen,sr);
  for(var c=0;c<2;c++){var d=ir.getChannelData(c),lo=0;for(var i=0;i<irLen;i++){lo+=((Math.random()*2-1)-lo)*.45;d[i]=lo*Math.pow(1-i/irLen,3.2);}}
  var conv=ctx.createConvolver();conv.buffer=ir;var wet=ctx.createGain();wet.gain.value=.55;
  lp.connect(conv);conv.connect(wet);wet.connect(comp);
  // drone: D and A, very soft, slowly breathing
  var drone=ctx.createGain();drone.gain.value=0;
  var df=ctx.createBiquadFilter();df.type='lowpass';df.frequency.value=380;df.Q.value=.5;
  [[N(38),'triangle',.5],[N(45),'triangle',.3],[N(50),'sine',.22]].forEach(function(x){
    var o=ctx.createOscillator();o.type=x[1];o.frequency.value=x[0];o.detune.value=(Math.random()-.5)*8;
    var g=ctx.createGain();g.gain.value=x[2];o.connect(g);g.connect(df);o.start();
  });
  var lfo=ctx.createOscillator();lfo.frequency.value=.11;var lg=ctx.createGain();lg.gain.value=.012;lfo.connect(lg);lg.connect(drone.gain);lfo.start();
  drone.gain.value=.045;
  df.connect(drone);drone.connect(bus);

  function pluckBuf(midi){
    if(cache[midi])return cache[midi];
    var f=N(midi),n=Math.max(2,Math.round(sr/f)-0),dur=midi<55?3:2.2,len=Math.floor(sr*dur);
    var buf=ctx.createBuffer(1,len,sr),out=buf.getChannelData(0),line=new Float32Array(n),lo=0,i,p=0;
    for(i=0;i<n;i++){lo+=((Math.random()*2-1)-lo)*.55;line[i]=lo*1.6;}
    var decay=midi<55?.9985:.9972;
    for(i=0;i<len;i++){var a=line[p],b=line[(p+1)%n],v=(a+b)*.5*decay;line[p]=v;
      var fade=i>len-2000?(len-i)/2000:1;out[i]=a*fade;p=(p+1)%n;}
    cache[midi]={buf:buf,rate:f/(sr/(n+.5))};return cache[midi];
  }
  function pluck(t,midi,vel){
    var s=pluckBuf(midi),src=ctx.createBufferSource(),g=ctx.createGain();
    src.buffer=s.buf;src.playbackRate.value=s.rate;g.gain.value=vel*.75;
    var pan=ctx.createStereoPanner?ctx.createStereoPanner():null;
    src.connect(g);if(pan){pan.pan.value=(midi-60)/50;g.connect(pan);pan.connect(bus);}else g.connect(bus);
    src.start(t);src.onended=function(){try{src.disconnect();g.disconnect();if(pan)pan.disconnect();}catch(e){}};
  }
  function recorder(t,midi,dur){
    var g=ctx.createGain(),f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=2400;
    var o1=ctx.createOscillator(),o2=ctx.createOscillator(),v=ctx.createOscillator(),vg=ctx.createGain();
    o1.type='triangle';o2.type='sine';o1.frequency.value=N(midi);o2.frequency.value=N(midi+12);
    var g2=ctx.createGain();g2.gain.value=.15;o2.connect(g2);g2.connect(g);o1.connect(g);
    v.frequency.value=5;vg.gain.value=N(midi)*.004;v.connect(vg);vg.connect(o1.frequency);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.07,t+.08);
    g.gain.setValueAtTime(.07,t+dur*.7);g.gain.linearRampToValueAtTime(0,t+dur);
    g.connect(f);f.connect(bus);
    [o1,o2,v].forEach(function(o){o.start(t);o.stop(t+dur+.05);});
    o1.onended=function(){try{g.disconnect();f.disconnect();}catch(e){}};
  }
  // schedule loop step "i" (0..) at time t
  function step(i,t){
    var pass=Math.floor(i/STEPS),k=i%STEPS,bar=BARS[Math.floor(k/8)],s=k%8,j,h=function(){return (Math.random()-.5)*.012;};
    for(j=0;j<bar.b.length;j++)if(bar.b[j][0]===s)pluck(t+h(),bar.b[j][1],bar.b[j][2]*.85);
    for(j=0;j<INNER.length;j++)if(INNER[j][0]===s)pluck(t+h(),bar.b[1][1]+12,INNER[j][1]);
    for(j=0;j<bar.m.length;j++)if(bar.m[j][0]===s){
      var next=bar.m[j+1]?bar.m[j+1][0]:8,len=(next-s)*EIGHTH;
      pluck(t+h(),bar.m[j][1],.9+(Math.random()-.5)*.15);
      if(pass%2===1)recorder(t,bar.m[j][1],Math.min(len*.95,1.6));
    }
  }
  return {step:step,eighth:EIGHTH,bus:bus,comp:comp};
}
root.BTPMusic={create:create,EIGHTH:EIGHTH,STEPS:STEPS};
})(window);
