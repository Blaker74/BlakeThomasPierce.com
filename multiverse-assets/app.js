const get = id => document.getElementById(id);
const make = (tag,text) => { const el=document.createElement(tag); el.textContent=text; return el; };
const songs = new Map(catalog.map(song=>[song.code,song]));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const dialog = get('world');
let audioMix;
let current, scene, sceneEpoch=0, lite=reduced, credit=false, sound=false, audio, ambient, ambientGain, voicePending=0;
const voice=get('voice');
function playWelcome(withBirdsong=false){
  const wasEntrance=!voice.hasAttribute('src');
  voice.loop=withBirdsong;
  voice.muted=false;
  if(voice.volume===0){voice.volume=1;get('volume').value=1;}
  if(wasEntrance!==withBirdsong){
    if(withBirdsong){voice.removeAttribute('src');voice.load();}
    else voice.src=voice.dataset.welcome;
  }else if(!voice.paused)return;
  const request=++voicePending;
  voice.play().catch(()=>{
    if(request===voicePending){get('voice-status').textContent='Tap ▶ on the audio player beneath the entrance buttons.';syncSoundButtons();}
  });
}
function syncWelcomeButtons(){
  const entrance=!voice.hasAttribute('src');
  get('welcome').textContent=!voice.paused&&!entrance?'Pause Blake’s welcome':'Hear Blake’s welcome';
  get('world-welcome').textContent=voice.paused?'Play entrance audio':'Pause entrance audio';
  if(ambientGain)ambientGain.gain.value=voice.paused?.075:.013;
  syncSoundButtons();
}
voice.addEventListener('play',()=>{
  get('voice-status').textContent='';
  syncWelcomeButtons();
});
for(const event of ['ended','pause'])voice.addEventListener(event,syncWelcomeButtons);
get('welcome').onclick=()=>{
  if(!voice.paused&&voice.hasAttribute('src'))voice.pause();
  else playWelcome();
};
get('world-welcome').onclick=()=>voice.paused?playWelcome(true):voice.pause();
get('volume').oninput=event=>{voice.volume=Number(event.target.value);if(audioMix)audioMix.gain.value=voice.volume;};
get('browse-lite').onclick=()=>{lite=true;};
get('enter').onclick=()=>{playWelcome(true);openWorld(crossroads);};
function context(){
  if(!audio){const Engine=window.AudioContext||window.webkitAudioContext;if(!Engine)return;audio=new Engine();audioMix=audio.createGain();audioMix.gain.value=voice.volume;audioMix.connect(audio.destination);}
  audio.resume().catch(()=>{});
  return audio;
}
function tone(freq,duration=.25,type='sine',gain=.08,delay=0,endFreq=freq){
  if(!sound||!context())return;
  const t=audio.currentTime+delay,o=audio.createOscillator(),v=audio.createGain();
  o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(endFreq,t+duration);
  v.gain.setValueAtTime(.001,t);v.gain.exponentialRampToValueAtTime(gain,t+.035);v.gain.exponentialRampToValueAtTime(.001,t+duration);
  o.connect(v);v.connect(audioMix);o.start(t);o.stop(t+duration+.02);
}
function noise(){
  ambient?.stop(); ambient=null;ambientGain=null;
  if(!sound||!current||current===crossroads||!context())return;
  const b=audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate),d=b.getChannelData(0);
  for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  ambient=audio.createBufferSource();ambient.buffer=b;ambient.loop=true;
  const f=audio.createBiquadFilter();f.type='lowpass';
  f.frequency.value=({bonfire:2600,storm:1900,highway:370,truck:130,river:650,arena:950,creek:1250,hall:300})[current.type]||480;
  ambientGain=audio.createGain();ambientGain.gain.value=voice.paused?.075:.013;
  ambient.connect(f);f.connect(ambientGain);ambientGain.connect(audioMix);ambient.start();
}
function syncSoundButtons(){
  const active=sound||(!voice.paused&&!voice.muted&&voice.volume>0);
  for(const id of ['sound','world-sound'])get(id).textContent=active?'Turn sound off':'Turn sound on';
  for(const button of document.querySelectorAll('.sound-button'))button.dataset.active=String(active);
}
voice.addEventListener('volumechange',syncSoundButtons);
for(const id of ['sound','world-sound'])get(id).onclick=()=>{
  const active=sound||(!voice.paused&&!voice.muted&&voice.volume>0);
  sound=!active;
  if(sound){
    playWelcome(true);
  }else{
    ++voicePending;
    voice.pause();
    if('speechSynthesis' in window)speechSynthesis.cancel();
  }
  noise();
  syncSoundButtons();
};
syncSoundButtons();
const three=()=>new Promise((resolve,reject)=>{
  if(window.THREE){resolve();return;}
  const script=document.createElement('script');
  script.src='/multiverse-assets/three.min.js';script.onload=resolve;script.onerror=reject;document.head.append(script);
});
let modulePromise;
async function renderScene(){
  const attempt=++sceneEpoch;
  scene?.destroy();scene=null;
  get('view').replaceChildren();get('movement').hidden=true;
  get('mode').textContent=lite?'Enable 3D':'Use lightweight view';
  if(lite)return;
  try {
    modulePromise ||= three().then(()=>import('./scene.js')).catch(error=>{modulePromise=null;throw error;});
    const module=await modulePromise;
    if(attempt!==sceneEpoch||!dialog.open)return;
    scene=module.createScene(get('view'),current.type,reduced,index=>openWorld(worlds[index]));
    get('movement').hidden=false;
  } catch {
    if(attempt!==sceneEpoch)return;
    lite=true;get('mode').textContent='Retry 3D';
    get('event').textContent='3D is unavailable. All story actions still work here.';
  }
}
function art(world){return world.art||songs.get(world.code)?.cover;}
function openWorld(world){
  if('speechSynthesis' in window)speechSynthesis.cancel();
  current=world;
  get('activity').hidden=true;
  get('activity').replaceChildren();
  get('world-picker').value=world.id;
  get('town-shortcut').hidden=world===town;
  get('world-title').textContent=world.title;get('world-region').textContent=world.region;
  get('scene').style.backgroundImage=art(world)?`linear-gradient(0deg,#080a0bbb,transparent),url("${art(world)}")`:'radial-gradient(ellipse at bottom,#566877,#121921 70%)';
  get('story').textContent=world.story;get('event').textContent='';get('character').replaceChildren();get('neighbors').replaceChildren();
  const action=make('button',world.action);
  action.onclick=()=>{
    scene?.activate();
    if(activities[world.type]){get('event').textContent='';playActivity(activities[world.type]);return;}
    get('event').textContent=world.result;
    if(world.dialogue){playCrossover(world.dialogue);return;}
    if(world.type==='storm'){
      const panel=get('scene');panel.classList.remove('flash');requestAnimationFrame(()=>panel.classList.add('flash'));
      tone(53,1.1,'triangle',.16,.25,29);
    }else if(world.type==='crossing'){
      [330,392,370,311].forEach((f,i)=>tone(f,.57,'triangle',.1,i*.36,f*.955));
    }else if(world.type==='arena'){tone(126,.55,'sawtooth',.07,8);}
    else if(world.type==='bonfire'||world.type==='hall'){[0,.25,.5,.75].forEach(t=>tone(t% .5===0?105:170,.16,'triangle',.12,t));}
    else if(world.type==='highway'){tone(48,1.25,'sawtooth',.08,0,123);}
    else tone(world.type==='river'?415:140,.38,'triangle');
  };
  get('world-actions').replaceChildren(action);
  get('world-welcome').hidden=world!==town&&world!==crossroads&&voice.paused;
  const video={i55:'feelin-alive-on-i-55-animated-video',rain:'rain-animated-video',rider:'midnight-rider-animated-video',river:'mighty-muddy-mississippi-animated-video',cry:'cry-animated-video',sikeston:'sikeston-video',bird:'run-black-bird-animated-video'}[world.id];
  if(video){const link=make('a','Find the music video');link.href='#film-'+video;link.onclick=()=>dialog.close();get('world-actions').append(link);}
  const track=songs.get(world.code);
  if(track){const link=make('a','Play on Apple Music');link.href=track.url;link.target='_blank';link.rel='noopener';get('world-actions').append(link);}
  else if(world!==town&&world!==crossroads){const info=make('a','Browse Blake’s releases');info.href='https://blakethomaspierce.com/releases.html';get('world-actions').append(info);}
  if(world.characters){for(const id of world.characters){const button=make('button','Meet '+characters[id].name);button.onclick=()=>meet(characters[id]);get('world-actions').append(button);}}
  const exits=world===town?[crossroads,...worlds.slice(0,4)]:[];
  for(const exit of exits){const portal=make('button',exit.title);portal.onclick=()=>openWorld(exit);get('neighbors').append(portal);}
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;noise();renderScene();
}
const activities={
  highway:{
    title:'Take the wheel',choices:['Left lane','Right lane'],
    steps:[1,0,1,1,0,1,0,0],
    prompt:choice=>'Follow the checkpoint through the '+choice.toLowerCase()+'.',
    success:'Checkpoint cleared.', finish:'You brought the ZR1X through all eight checkpoints.'
  },
  arena:{
    title:'Eight-second ride',choices:['Lean left','Lean right'],
    steps:[0,1,0,0,1,0,1,1],
    prompt:choice=>'The bull shifts. '+choice+' to stay centered.',
    success:'Still in the saddle.',finish:'Eight counts. The buzzer sounds and the grandstand roars.'
  },
  bonfire:{
    title:'Dance with Jet',choices:['Heel','Toe','Clap'],
    steps:[0,1,2,0,1,0,2,2],
    prompt:choice=>'Jet calls: '+choice+'!',
    success:'You matched Jet’s step.',finish:'You stayed with Jet for the whole dance, rain and all.'
  },
  hall:{
    title:'Boot Scootin’ line dance',choices:['Heel','Toe','Clap'],
    steps:[0,0,1,2,1,0,2,2],
    prompt:choice=>'The next move is '+choice.toLowerCase()+'.',
    success:'Right on the beat.',finish:'You finished the line dance.'
  }
};
function playActivity(activity){
  const panel=get('activity'),title=make('h3',activity.title),status=make('p',''),progress=make('p','');
  title.id='activity-title';
  status.setAttribute('role','status');
  progress.className='activity-count';
  const buttons=make('div','');
  buttons.className='actions';
  let step=0;
  function display(feedback=''){
    progress.textContent=step+' of '+activity.steps.length;
    status.textContent=step<activity.steps.length
      ? [feedback,activity.prompt(activity.choices[activity.steps[step]])].filter(Boolean).join(' ')
      : activity.finish;
  }
  for(const [index,choice] of activity.choices.entries()){
    const button=make('button',choice);
    button.onclick=()=>{
      if(activity.steps[step]!==index){display('Try that move again.');return;}
      scene?.activityInput(index);
      tone(current.type==='highway'?115:145,.15,'triangle',.1);
      step++;
      display(activity.success);
      if(step===activity.steps.length){
        if(current.type==='arena')tone(126,.55,'sawtooth',.07);
        const replay=make('button','Play again');
        replay.onclick=()=>playActivity(activity);
        buttons.replaceChildren(replay);
        replay.focus();
      }
    };
    buttons.append(button);
  }
  panel.replaceChildren(title,progress,status,buttons);
  panel.hidden=false;display();
  buttons.firstElementChild.focus();
}
function playCrossover(dialogue){
  const panel=get('character');
  const list=make('ol','');
  for(const {speaker,line} of dialogue){
    const item=make('li','');
    item.append(make('strong',speaker+' '),document.createTextNode(line));
    list.append(item);
  }
  const heading=make('h3','The Crossroads conversation');
  panel.replaceChildren(heading,list);
  if('speechSynthesis' in window){
    const listen=make('button','Read the conversation aloud');
    listen.onclick=()=>{
      speechSynthesis.cancel();
      for(const {speaker,line,voice:spoken} of dialogue){
        if(!spoken)continue;
        const lineAudio=new SpeechSynthesisUtterance(line);
        lineAudio.rate=speaker==='Malachi'?.77:.91;
        lineAudio.pitch=speaker==='Malachi'?.76:1.02;
        speechSynthesis.speak(lineAudio);
      }
    };
    panel.append(listen);
  }
}
const conversations=new Map();
function meet(character){
  const panel=get('character'),title=make('h3',character.name),log=make('p','');
  const lines=conversations.get(character.name)||[];
  conversations.set(character.name,lines);
  log.id='transcript';log.setAttribute('aria-live','polite');
  const display=()=>{log.textContent=lines.slice(-8).join('\n\n')||'Choose a story or ask about a topic below.';log.scrollTop=log.scrollHeight;};
  const buttons=make('div','');buttons.className='actions';
  let answer=lines.lastResponse||'';
  function say(question,reply){answer=reply;lines.lastResponse=reply;lines.push('You: '+question,character.name+': '+reply);if(lines.length>40)lines.splice(0,2);display();}
  for(const [topic,reply] of character.topics){const button=make('button',topic);button.onclick=()=>say(topic,reply);buttons.append(button);}
  const form=make('form',''), label=make('label','Ask '+character.name),input=make('input',''),submit=make('button','Ask');
  input.id='question';label.htmlFor=input.id;input.maxLength=180;input.required=true;
  form.onsubmit=event=>{
    event.preventDefault();const question=input.value.trim();if(!question)return;
    const words=question.toLowerCase().match(/[a-z]+/g)||[];
    const candidates=character.topics.map(([topic,reply])=>[topic.toLowerCase().match(/[a-z]+/g).filter(word=>word.length>2&&!['the','her','his'].includes(word)).filter(word=>words.includes(word)).length,reply]).sort((a,b)=>b[0]-a[0]);
    say(question,candidates[0][0]?candidates[0][1]:'Ask me about '+character.topics.map(topic=>topic[0].toLowerCase()).join(', ')+'.');input.value='';
  };
  form.append(label,input,submit);panel.replaceChildren(title,make('p','Scripted story conversations'),log,buttons,form);
  if('speechSynthesis' in window){
    const speech=make('button','Read last reply aloud');
    speech.onclick=()=>{if(!answer)return;const utterance=new SpeechSynthesisUtterance(answer);utterance.lang='en-US';utterance.rate=.85;speechSynthesis.cancel();speechSynthesis.speak(utterance);};
    buttons.append(speech);
  }
  display();input.focus({preventScroll:true});
}
const worldPicker=get('world-picker');
const destinations=new Map([town,crossroads,...worlds].map(world=>[world.id,world]));
for(const world of destinations.values()){
  const option=make('option',world.title);option.value=world.id;worldPicker.append(option);
}
worldPicker.onchange=()=>openWorld(destinations.get(worldPicker.value));
get('town-shortcut').onclick=()=>openWorld(town);
function visitSection(section){
  dialog.close();
  location.hash=section;
  const heading=get(section+'-title');
  heading.focus({preventScroll:true});
  heading.scrollIntoView({block:'start'});
}
get('all-worlds').onclick=()=>visitSection('portals');
get('juke-shortcut').onclick=()=>visitSection('jukebox');
get('close').onclick=()=>dialog.close();
dialog.addEventListener('close',()=>{
  ++sceneEpoch;scene?.destroy();scene=null;current=null;noise();
  if('speechSynthesis' in window)speechSynthesis.cancel();
});
get('mode').onclick=()=>{lite=!lite;renderScene();};
for(const button of document.querySelectorAll('[data-move]'))button.onclick=()=>scene?.move(button.dataset.move);
for(const world of [crossroads,...worlds]){
  const card=make('button','');card.className='card';
  if(art(world))card.style.setProperty('--art',`url("${art(world)}")`);
  card.append(make('small',world.region),make('strong',world.title));
  card.onclick=()=>openWorld(world);get('grid').append(card);
}
function selectSong(code){
  if(!credit){get('juke-status').textContent='Insert a free quarter first.';return;}
  const song=songs.get(code);
  if(!song){get('juke-status').textContent='Choose a listed code. Your quarter is still good.';return;}
  credit=false;get('coin').disabled=false;get('credit').textContent='NOW SELECTED · '+code;
  get('code').value=code;get('song').textContent=song.title;
  get('record').hidden=!song.cover;
  if(song.cover){get('record').src=song.cover;get('record').alt=song.title+' album cover';}
  get('listen').hidden=false;get('listen').href=song.url;get('listen').target='_blank';get('listen').rel='noopener';
  get('juke-status').textContent='Drop in another quarter to change records.';tone(98,.16,'triangle',.14);
}
get('coin').onclick=()=>{
  credit=true;get('coin').disabled=true;get('credit').textContent='1 CREDIT';
  get('juke-status').textContent='Pick a record or enter its code.';tone(760,.2,'triangle',.09);tone(390,.2,'triangle',.07,.12);
};
get('selection').onsubmit=event=>{event.preventDefault();selectSong(get('code').value.toUpperCase().replace(/\s+/g,'').replace(/^([ABC])(\d)$/,'$10$2'));};
for(const song of catalog){
  const key=make('span',song.code);key.className='track-code';
  const button=make('button','');button.append(key,document.createTextNode(song.title));button.onclick=()=>selectSong(song.code);get('tracks').append(button);
}

async function updateVisitClock(){
  const output=get('visit-total');
  const live=location.protocol==='https:'&&['blakethomaspierce.com','www.blakethomaspierce.com'].includes(location.hostname);
  const storageKey='btp-last-visit',now=Date.now();
  let recordVisit=false;
  if(live){
    try{recordVisit=now-Number(sessionStorage.getItem(storageKey)||0)>=1800000;}
    catch{recordVisit=true;}
  }
  async function request(record){
    const response=await fetch('https://bncqcdlzmawlmfworalq.supabase.co/rest/v1/rpc/btp_home_visits',{
      method:'POST',
      headers:{apikey:'sb_publishable_yz-vrCD_has1enE2Zh5qyQ_IAz7gk80','Content-Type':'application/json'},
      body:JSON.stringify({record_visit:record}),
      signal:AbortSignal.timeout(6500)
    });
    if(!response.ok)throw new Error('Counter request failed');
    const total=await response.json();
    if(!Number.isSafeInteger(total)||total<0)throw new Error('Invalid counter value');
    output.textContent=total.toLocaleString('en-US');
  }
  try{
    await request(recordVisit);
    if(recordVisit){try{sessionStorage.setItem(storageKey,String(now));}catch{}}
  }catch{
    if(recordVisit){try{await request(false);return;}catch{}}
    output.textContent='Unavailable';
  }
}
updateVisitClock();
