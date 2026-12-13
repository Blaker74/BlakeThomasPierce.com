export function createScene(container, kind, reduced, enterPortal) {
  const T=window.THREE;
  const theme={
    town:[0x534d50,0x44362a,0xffbf74],meetup:[0x747979,0x5c4836,0xffcd8c],highway:[0x172438,0x171b20,0x91b6fd],truck:[0x0c1322,0x212126,0x8dacf2],
    bonfire:[0x303746,0x292d22,0xff8730],river:[0x60616a,0x403d31,0xf5a45d],crossing:[0x291820,0x302327,0xfe632d],
    trailer:[0x5e5651,0x403930,0xffcd95],creek:[0x1a283e,0x2b342d,0xc2d9f8],storm:[0x4c535e,0x282e21,0xa4badc],
    birds:[0x4e5550,0x30362c,0xbca174],arena:[0x6a5041,0x774e36,0xffd08b],hall:[0x282027,0x674632,0xffb66a]
  }[kind];
  const [sky,soil,key]=theme, world=new T.Scene();
  world.background=new T.Color(sky);world.fog=new T.FogExp2(sky,.027);
  const probe=document.createElement('canvas');
  const gl=probe.getContext('webgl2',{antialias:true})||probe.getContext('webgl',{antialias:true});
  const renderer=gl?new T.WebGLRenderer({canvas:probe,context:gl,antialias:true,powerPreference:'low-power'}):softwareRenderer(T);
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;
  container.append(renderer.domElement);
  const canvas=renderer.domElement;
  canvas.tabIndex=0;canvas.setAttribute('aria-label','3D world. Use W and S to move and A and D to turn. Drag to look.');
  const camera=new T.PerspectiveCamera(58,1,.15,125);camera.position.set(0,1.8,8);
  world.add(new T.HemisphereLight(key,0x2b242b,2));
  const moon=new T.DirectionalLight(key,2.1);moon.position.set(-9,14,-15);world.add(moon);
  const materials=new Map();
  function material(color,emissive=0){
    const id=[color,emissive].join();
    if(!materials.has(id))materials.set(id,new T.MeshStandardMaterial({color,emissive,roughness:.83}));
    return materials.get(id);
  }
  function shape(geo,color,x,y,z,parent=world,emit=0){
    const mesh=new T.Mesh(geo,material(color,emit));mesh.position.set(x,y,z);parent.add(mesh);return mesh;
  }
  function box(w,h,d,x,y,z,c,parent=world,emit=0){return shape(new T.BoxGeometry(w,h,d),c,x,y,z,parent,emit);}
  function orb(r,x,y,z,c,parent=world,emit=0){return shape(new T.SphereGeometry(r,12,8),c,x,y,z,parent,emit);}
  function group(x,y,z){const g=new T.Group();g.position.set(x,y,z);world.add(g);return g;}
  function bulb(x,y,z,color=key){orb(.11,x,y,z,color,world,color);const light=new T.PointLight(color,18,12,2);light.position.set(x,y,z);world.add(light);return light;}
  function tree(x,z,i){
    const height=3+(i%5)*.53;
    shape(new T.CylinderGeometry(.12,.24,height,6),0x312621,x,height/2,z);
    shape(new T.ConeGeometry(height*.39,height*.88,7),i%2?0x273834:0x354539,x,height*.9,z);
  }
  for(let z=14;z>=-84;z-=7)
    for(let x=-42;x<=42;x+=7)box(7,.25,7,x,-.16,z,soil);
  let seed=433;
  function random(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;}
  for(let i=0;i<95;i++){
    const x=(random()-.5)*37,z=12-random()*70;
    const patch=box(.15+random()*.7,.013,.18+random()*2,x,.002,z,i%2?soil:0x444031);
    patch.rotation.y=random()*Math.PI;
  }
  const gates=[];
  let actor,secondary,light,water,rain,fire,search,animation=0;
  function building(x,z,w,d,h,c){
    box(w,h,d,x,h/2,z,c);
    for(let i=0;i<11;i++)box(.028,h+.01,.035,x-w/2+i*w/10,h/2,z+d/2+.02,0x352923);
    const roof=shape(new T.CylinderGeometry(1,1,d+.24,3),0x282426,x,h+.49,z);
    roof.rotation.x=Math.PI/2;roof.scale.set(w*.63,.99,.72);
    box(.75,1.58,.11,x-.68,.8,z+d/2+.06,0x28201b);
    box(.63,.56,.09,x+.75,1.34,z+d/2+.08,key,world,0xa76834);
    box(.68,.06,.18,x+.75,1.02,z+d/2+.12,0x28201b);
  }
  function fence(x,z,len){
    for(let i=0;i<=len;i+=2)box(.12,1.1,.14,x,.55,z-i,0x503b2a);
    for(const y of [.43,.82])box(.085,.095,len,x,y,z-len/2,0x765941);
  }
  function horse(x,z){
    const g=group(x,0,z);const hide=0x44312a;
    const body=orb(.55,0,1.14,0,hide,g);body.scale.set(.72,.73,1.6);
    box(.33,.65,.38,0,1.5,-.62,hide,g).rotation.x=.34;
    orb(.27,0,1.85,-.76,hide,g).scale.set(.67,.78,1.4);
    for(const xx of [-.24,.24])for(const zz of [-.52,.55])box(.11,.85,.13,xx,.44,zz,hide,g);
    box(.09,.55,.12,0,1,.9,0x261d19,g).rotation.x=-.3;
    return g;
  }
  const highwayDashes=[];
  let bull;
  const dancers=[];
  function road(){
    for(let z=16;z>=-80;z-=8)box(9,.036,8,0,.015,z,0x1a1c22);
    for(let z=12;z>-75;z-=5){const dash=box(.09,.014,2.45,0,.04,z,0xbb9455);dash.userData.startZ=z;highwayDashes.push(dash);}
    for(const x of [-4.35,4.35])box(.1,.013,105,x,.036,-32,0xadb0b0);
    for(let z=7;z>-56;z-=6){box(.09,1,.09,5.15,.5,z,0x767c83);box(.13,.14,.09,5.15,.88,z,0xe8d9bf,world,0x574d36);}
  }
  function vehicle(x,z,truck=false,police=false){
    const g=group(x,0,z), paint=truck?0x13171e:police?0x252932:0x151920;
    const w=truck?2.45:1.81,l=truck?7.35:4.28;
    box(w,truck?.68:.42,l,0,truck?.82:.43,0,paint,g);
    box(w*.83,truck?1.55:.37,truck?1.65:1.54,0,truck?1.98:.79,truck?.2:.42,paint,g);
    box(w*.72,truck?.44:.24,.06,0,truck?2.05:.82,truck?-.65:-.38,0x547081,g);
    if(truck){box(1.45,.63,.045,0,1.11,-l/2-.06,0xa9b1b3,g);for(const x of [-1.07,1.07])shape(new T.CylinderGeometry(.09,.09,2.87,10),0xacb0af,x,1.57,1.35,g);}
    for(const x of [-w*.36,w*.36]){
      box(.35,.13,.08,x,.52,-l/2-.015,0xeeddc3,g,0xffbb73);
      box(.34,.12,.08,x,.47,l/2+.015,0x9d221a,g,0xbb2820);
    }
    for(const x of [-w/2,w/2])for(const z of truck?[-2.6,1.68,2.7]:[-1.35,1.24]){
      const wheel=shape(new T.CylinderGeometry(truck?.49:.32,truck?.49:.32,.23,14),0x131316,x,truck?.51:.33,z,g);wheel.rotation.z=Math.PI/2;
      const hub=shape(new T.CylinderGeometry(.13,.13,.24,10),0x92908b,x,truck?.51:.33,z,g);hub.rotation.z=Math.PI/2;
    }
    if(police){box(.35,.1,.21,-.2,1.05,0,0xaf241f,g,0xe03731);box(.35,.1,.21,.2,1.05,0,0x284dff,g,0x284dff);}
    return g;
  }
  let riderHat;
  if(kind==='meetup'){
    camera.position.set(0,2.05,9);
    building(-6.7,-8,5.5,5,3.15,0x745240);
    building(6.7,-9,5.5,5,3.5,0x674634);
    for(let i=0;i<24;i++)box(.55,.15,2.6,-6.5+i*.55,.04,-5.6,i%2?0x765a3e:0x634834);
    const corvette=vehicle(-3.3,-.9);corvette.rotation.y=2.56;
    const truck=vehicle(4.1,-3.25,true);truck.rotation.y=3.63;
    bulb(-5.1,2.4,-5.4);bulb(5.35,2.4,-5.4);
    function person(x,z,coat,hat,face){
      const g=group(x,0,z);
      box(.45,.65,.235,0,1.18,0,coat,g);
      for(const side of [-1,1]){
        box(.145,.69,.16,side*.133,.38,0,coat,g);
        box(.117,.54,.153,side*.3,1.18,0,coat,g).rotation.z=side*.13;
      }
      const head=orb(.151,0,1.67,0,face,g);head.scale.y=1.14;
      const cap=new T.Group();cap.position.y=1.795;g.add(cap);
      shape(new T.CylinderGeometry(.285,.28,.04,13),hat,0,0,0,cap);
      shape(new T.CylinderGeometry(.134,.157,.15,13),hat,0,.086,0,cap);
      return {g,cap};
    }
    person(-1.17,-2.55,0xe1d3b4,0xd9c8a2,0xd4a67d);
    const rider=person(0,-2.8,0x17191d,0x161719,0xd6c6a8);
    riderHat=rider.cap;
    box(.20,.091,.12,0,1.555,.056,0xcebfa1,rider.g);
    box(.127,.034,.025,0,1.561,.126,0x342b28,rider.g);
    for(const x of [-.048,-.024,0,.024,.048])box(.018,.033,.022,x,1.56,.145,0xe0d0b3,rider.g);
    orb(.024,0,1.644,.151,0x231e20,rider.g);
    for(const x of [-.061,.061]){
      orb(.043,x,1.696,.131,0x1d1b20,rider.g).scale.y=.85;
      orb(.021,x,1.696,.163,0x60a6ff,rider.g,0x275fff);
    }
    const malachi=person(1.17,-2.55,0x252329,0x252329,0x966858);
    malachi.cap.visible=false;
    box(.208,.48,.032,0,1.22,.13,0x702e3e,malachi.g);
    box(.078,.25,.02,0,1.37,.153,0xe6d4b8,malachi.g);
    box(.116,.049,.02,0,1.45,.176,0x2b1c22,malachi.g);
    for(const side of [-1,1]){
      const lapel=box(.068,.29,.02,side*.093,1.333,.163,0x41404b,malachi.g);
      lapel.rotation.z=side*.24;
      const horn=shape(new T.ConeGeometry(.056,.22,8),0x29242a,side*.12,1.845,0,malachi.g);
      horn.rotation.z=-side*.31;
      orb(.016,side*.051,1.696,.145,0xffad66,malachi.g,0xda6727);
    }
    orb(.08,0,1.585,.101,0x9b9690,malachi.g).scale.y=1.13;
    box(.154,.042,.034,.28,1.05,.125,0xb59d7c,malachi.g);
  }
  if(kind==='town'){
    for(let z=2;z>=-33;z-=7)for(const side of [-1,1]){
      const x=side*(6.3+random());building(x,z,4.5,5,2.7+random()*1.45,side<0?0x5b4437:0x6f5140);
      for(let j=0;j<13;j++)box(2.2,.12,.45,side*4.55,.05,z-3+j*.48,j%2?0x72543c:0x644c3a);
      if(z%2===0){box(.13,2.7,.13,side*3.8,1.35,z+2.9,0x402f24);light=bulb(side*3.8,2.65,z+2.84);}
    }
    horse(3,-5);horse(2.8,-9);
    for(let i=0;i<4;i++){const portal=group((i%2?1:-1)*3.1,0,-13-Math.floor(i/2)*12);const ring=shape(new T.TorusGeometry(.92,.065,9,40),0xe2ae73,0,1.23,0,portal,0xe48a39);ring.scale.y=1.32;const hit=box(1.8,2.35,.18,0,1.25,0,0,portal);hit.visible=false;gates.push(hit);}
  }
  if(kind==='highway'||kind==='truck'){
    road();actor=vehicle(.7,-7,kind==='truck');if(kind==='highway'){secondary=vehicle(-2,1,false,true);
      const helicopter=group(6,9,-15);
      orb(.67,0,0,0,0x23252b,helicopter).scale.z=1.55;
      box(.17,.15,2.3,0,.06,1.32,0x24252a,helicopter);
      search=box(4,.04,.12,0,.53,0,0x434854,helicopter);
      const beam=new T.SpotLight(0xbbd8ff,185,45,.19,.45,1);
      beam.position.set(6,8.8,-15);beam.target.position.set(0,0,-9);world.add(beam,beam.target);
    }
  }
  if(kind==='trailer'){
    box(7.8,2.1,2.9,.5,1.4,-7,0x546158);
    box(4.1,2.1,2.94,-1.34,1.4,-7,0x89927a);
    box(8,.17,3.02,.5,2.48,-7,0x332c27);
    box(.68,1.28,.08,2.2,1.1,-5.5,0x6c5b47);
    for(const x of [-2.12,.4])box(.8,.55,.065,x,1.61,-5.49,0xe1a354,world,0xab5e2e);
    for(let i=0;i<3;i++)box(1.1,.12,.34,2.2,.09+i*.12,-4.82-i*.27,0x634832);
    bulb(2.83,1.81,-5.3);
  }
  if(kind==='river'||kind==='creek'){
    water=box(kind==='river'?25:5,.075,86,kind==='river'?10.3:2.2,.09,-27,kind==='river'?0x65513f:0x3d6174);
    for(let i=0;i<35;i++)box(.03+random()*.3,.018,.4+random(),(random()-.5)*(kind==='river'?17:3)+2,.14,13-random()*63,0x868d87);
    if(kind==='river'){
      actor=group(5,0,-12);
      box(4,.48,8,0,.38,0,0x523732,actor);
      for(const x of [-1.8,1.8])box(.13,.75,7.4,x,.95,0,0x9d7655,actor);
      box(2.7,1.2,4.6,0,1.04,-.7,0xd4a982,actor);
      box(3.05,.15,5,0,1.69,-.7,0x945244,actor);
      for(const x of [-.72,.72])box(.23,1.6,.23,x,2.4,-1.3,0x332e2c,actor);
      for(let i=0;i<14;i++)box(.35,.15,2.45,-3+i*.35,.28,-4,0x734f36);
    }else orb(1.8,0,12,-35,0xc1d3e4,world,0x607691);
  }
  if(kind==='storm'||kind==='birds'){fence(-4,10,34);fence(4,10,34);}
  if(kind==='birds'){
    actor=group(0,4,-11);orb(.22,0,0,0,0x121619,actor).scale.z=1.6;
    for(const x of [-.36,.36])box(.69,.044,.22,x,0,0,0x101518,actor).rotation.z=x;
  }
  if(kind==='bonfire'||kind==='crossing'){
    fire=group(0,0,-6);
    for(let i=0;i<10;i++){
      const angle=i/10*Math.PI*2;
      orb(.23,Math.sin(angle)*1.13,.17,Math.cos(angle)*1.13,0x494445,fire).scale.set(1.3,.65,1);
      const flame=shape(new T.ConeGeometry(.17+(i%3)*.16,.75+(i%4)*.19,7),i%2?0xe27635:0xe4ac54,Math.sin(angle)*.41,.44,Math.cos(angle)*.41,fire,i%2?0xdd4f15:0xffad54);
      flame.rotation.z=Math.sin(angle)*.32;
    }
    light=bulb(0,1,-6,0xff7733);
    if(kind==='crossing')for(let i=0;i<8;i++){
      const pillar=shape(new T.DodecahedronGeometry(1.1),0x463039,(i%2?1:-1)*(2.8+i*.55),.95,-9-i*1.42);
      pillar.scale.set(1,2+i%3,1);
    }
  }
  if(kind==='arena'){
    fence(-6,9,23);fence(6,9,23);
    for(const x of [-3,3])shape(new T.CylinderGeometry(.44,.47,.82,12),0xb25337,x,.42,-8);
    for(let i=0;i<7;i++)box(14,.22,1.05,0,.2+i*.23,-13-i*.6,0x715c51);
    bull=group(-1.3,0,-5);
    const body=orb(.59,0,1.05,0,0x38291e,bull);body.scale.set(.85,.85,1.73);
    const head=orb(.3,0,1.13,.83,0x3b2b21,bull);head.scale.z=1.35;
    for(const x of [-.29,.29]){
      for(const z of [-.61,.54])box(.15,.78,.15,x,.42,z,0x35271d,bull);
      const horn=shape(new T.ConeGeometry(.081,.53,9),0xd6b78a,x,1.34,.83,bull);
      horn.rotation.z=-Math.sign(x)*.93;
    }
    box(.39,.57,.23,0,1.78,-.15,0x805340,bull);
    orb(.13,0,2.14,-.13,0xc58e66,bull);
    shape(new T.CylinderGeometry(.23,.22,.065,12),0x4d3120,0,2.23,-.13,bull);
    horse(2,-10);bulb(-6,3,-8);bulb(6,3,-11);
  }
  if(kind==='hall'){
    for(let i=0;i<26;i++)box(13,.05,.46,0,.025,10-i*.49,i%2?0x845c40:0x79563e);
    for(const x of [-6.7,6.7])box(.22,5,20,x,2.5,-1,0x4d352a);
    box(13.4,5,.45,0,2.5,-10,0x55362a);box(9,.55,2.5,0,.26,-8,0x543929);
    for(const x of [-4,-2,0,2,4])bulb(x,2.8,-7,0xffa150);
  }else for(let i=0;i<27;i++)tree((i%2?1:-1)*(8+random()*15),10-random()*69,i);
  if(kind==='bonfire'||kind==='hall'){
    for(let i=0;i<4;i++){
      const person=group(-2.55+i*1.7,0,kind==='hall'?-2:-3.5);
      box(.43,.57,.23,0,1.14,0,i%2?0xa76746:0x435468,person);
      orb(.137,0,1.59,0,0xc59575,person);
      shape(new T.CylinderGeometry(.22,.21,.05,12),0x56402e,0,1.715,0,person);
      for(const x of [-.13,.13])box(.14,.7,.16,x,.43,0,0x282b36,person);
      for(const x of [-.28,.28])box(.12,.45,.14,x,1.2,0,0xa67054,person).rotation.z=x;
      dancers.push(person);
    }
  }
  if(kind==='bonfire'||kind==='storm'){
    const positions=new Float32Array(440*6);
    for(let i=0;i<positions.length;i+=6){
      const x=(random()-.5)*27,y=random()*10,z=12-random()*38;
      positions.set([x,y,z,x-.13,y-.69,z+.05],i);
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(positions,3));
    rain=new T.LineSegments(geo,new T.LineBasicMaterial({color:0x9db6d3,transparent:true,opacity:.36}));
    world.add(rain);
  }
  let steering=.7,activityBeat=0;
  let yaw=0,pitch=0,drag=null,press=null,stopped=false,frame,start=0;
  function move(direction){
    switch(direction){
      case 'left':yaw+=.23;break;
      case 'right':yaw-=.23;break;
      case 'forward':case 'back':{
        const sign=direction==='forward'?1:-1;
        camera.position.x=T.MathUtils.clamp(camera.position.x-Math.sin(yaw)*1.15*sign,-10,10);
        camera.position.z=T.MathUtils.clamp(camera.position.z-Math.cos(yaw)*1.15*sign,-39,12);
        break;
      }
    }
  }
  canvas.addEventListener('keydown',event=>{
    const direction={ArrowUp:'forward',w:'forward',ArrowDown:'back',s:'back',ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right'}[event.key];
    if(direction){event.preventDefault();move(direction);}
  });
  canvas.addEventListener('pointerdown',event=>{drag=[event.clientX,event.clientY];press=drag;canvas.setPointerCapture(event.pointerId);});
  canvas.addEventListener('pointermove',event=>{
    if(!drag)return;
    yaw+=(event.clientX-drag[0])*.008;pitch=T.MathUtils.clamp(pitch+(event.clientY-drag[1])*.006,-.7,.7);
    drag=[event.clientX,event.clientY];
  });
  canvas.addEventListener('pointerup',event=>{
    if(!press||!gates.length||Math.hypot(event.clientX-press[0],event.clientY-press[1])>8)return;
    const bounds=canvas.getBoundingClientRect(),ray=new T.Raycaster();
    ray.setFromCamera(new T.Vector2((event.clientX-bounds.left)/bounds.width*2-1,1-(event.clientY-bounds.top)/bounds.height*2),camera);
    const hit=ray.intersectObjects(gates,false)[0];
    if(hit)enterPortal(gates.indexOf(hit.object));
  });
  for(const event of ['pointercancel','pointerup','lostpointercapture'])canvas.addEventListener(event,()=>{drag=null;});
  const resize=()=>{const w=Math.max(1,container.clientWidth),h=Math.max(1,container.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();};
  const observer=new ResizeObserver(resize);observer.observe(container);resize();
  function paint(ms){
    if(stopped)return;
    const t=ms/1000;
    camera.rotation.set(pitch,yaw,0,'YXZ');
    if(!reduced){
      if(rain)rain.position.y=-((t*9)%4);
      if(search)search.rotation.y=t*16;
      if(fire){fire.scale.y=.95+Math.sin(t*13)*.09;light.intensity=17+Math.sin(t*9)*4;}
      if(water)water.position.y=.08+Math.sin(t*1.7)*.018;
      if(animation){
        const age=t-start;
        if(kind==='highway'){actor.position.x+=(steering-actor.position.x)*.14;actor.position.z=-6-Math.sin(age*1.15)*1.2;secondary.position.z=-2-Math.sin(age*1.7)*.8;for(const dash of highwayDashes)dash.position.z=dash.userData.startZ+(age*16)%5;}
        if(bull){const kick=Math.exp(-Math.max(0,t-activityBeat)*4);bull.position.y=Math.abs(Math.sin(t*14))*.45*kick;bull.rotation.z=Math.sin(t*12)*.23*kick;}
        for(const [i,dancer] of dancers.entries()){const beat=Math.exp(-Math.max(0,t-activityBeat)*3);dancer.rotation.z=Math.sin(t*11+i)*.14*beat;dancer.position.y=Math.abs(Math.sin(t*11+i))*.17*beat;}
        if(kind==='truck')actor.position.z=-7-Math.min(age*3,36);
        if(kind==='river')actor.position.z=-12-Math.min(age*1.25,20);
        if(kind==='birds'){actor.position.x=Math.min(age*1.8,8);actor.position.y=4+Math.min(age*.55,5);for(const wing of actor.children.slice(1))wing.rotation.z=Math.sin(t*13)*Math.sign(wing.position.x)*.72;}
        if(kind==='storm')moon.intensity=age<.35?9:2.1;
        if(kind==='meetup'&&riderHat)riderHat.rotation.x=-Math.sin(Math.min(age,1.3)/1.3*Math.PI)*.5;
        if(kind==='town'&&light)light.intensity=34;
        if(kind==='hall')moon.intensity=2+Math.sin(age*7)*.33;
      }
    }
    renderer.render(world,camera);frame=requestAnimationFrame(paint);
  }
  frame=requestAnimationFrame(paint);
  return {move,activityInput(index){
    if(kind==='highway')steering=index?2.1:-2.1;
    activityBeat=performance.now()/1000;
  },activate(){animation=1;start=performance.now()/1000;},destroy(){
    stopped=true;cancelAnimationFrame(frame);observer.disconnect();
    world.traverse(item=>item.geometry?.dispose());
    for(const entry of materials.values())entry.dispose();
    rain?.material.dispose();renderer.dispose();renderer.forceContextLoss();canvas.remove();
  }};
}

function softwareRenderer(T){
  const canvas=document.createElement('canvas'),context=canvas.getContext('2d',{alpha:false});
  const transform=new T.Matrix4(),eye=new T.Matrix4(),vertex=new T.Vector3(),normal=new T.Vector3();
  const color=new T.Color(),fog=new T.Color();
  const sunlight=new T.Vector3(-.55,.9,.7).normalize();
  let width=1,height=1,last=0;
  return {
    domElement:canvas,
    setPixelRatio(){},
    setSize(w,h){width=canvas.width=Math.min(w,850);height=canvas.height=Math.round(h*width/w);last=0;},
    dispose(){},
    forceContextLoss(){},
    render(world,camera){
      const now=performance.now();
      if(now-last<42)return;
      last=now;
      world.updateMatrixWorld();camera.updateMatrixWorld();eye.copy(camera.projectionMatrix).multiply(camera.matrixWorldInverse);
      context.fillStyle=world.background.getStyle();context.fillRect(0,0,width,height);
      const polygons=[];
      world.traverse(mesh=>{
        if(!mesh.isMesh)return;
        transform.multiplyMatrices(eye,mesh.matrixWorld);
        const geometry=mesh.geometry,positions=geometry.attributes.position,normals=geometry.attributes.normal,index=geometry.index,points=[];
        for(let i=0;i<positions.count;i++){
          vertex.fromBufferAttribute(positions,i).applyMatrix4(transform);
          points.push([vertex.x,vertex.y,vertex.z]);
        }
        const length=index?.count||positions.count;
        for(let i=0;i<length;i+=3){
          const first=index?index.getX(i):i;
          const a=points[first],b=points[index?index.getX(i+1):i+1],c=points[index?index.getX(i+2):i+2];
          if([a,b,c].some(p=>p[2]>1||p[2]<-1))continue;
          if((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])<=0)continue;
          if([0,1].some(axis=>[a,b,c].every(p=>p[axis]>1)||[a,b,c].every(p=>p[axis]<-1)))continue;
          const z=(a[2]+b[2]+c[2])/3;
          normal.fromBufferAttribute(normals,first).transformDirection(mesh.matrixWorld);
          const diffuse=.50+.54*Math.max(0,normal.dot(sunlight));
          color.copy(mesh.material.color).multiplyScalar(diffuse).add(fog.copy(mesh.material.emissive).multiplyScalar(.34));
          color.lerp(world.background,Math.min(.83,Math.max(0,(z-.973)*24)));
          polygons.push({a,b,c,z,fill:color.getStyle()});
        }
      });
      polygons.sort((a,b)=>b.z-a.z);
      for(const {a,b,c,fill} of polygons){
        context.fillStyle=fill;context.strokeStyle=fill;context.lineWidth=.65;context.beginPath();
        context.moveTo((a[0]+1)*width/2,(1-a[1])*height/2);
        context.lineTo((b[0]+1)*width/2,(1-b[1])*height/2);
        context.lineTo((c[0]+1)*width/2,(1-c[1])*height/2);
        context.closePath();context.fill();context.stroke();
      }
      world.traverse(mesh=>{
        if(!mesh.isLineSegments)return;
        transform.multiplyMatrices(eye,mesh.matrixWorld);
        const p=mesh.geometry.attributes.position;
        context.strokeStyle='#a6bcd05a';context.lineWidth=.8;context.beginPath();
        for(let i=0;i<p.count;i+=2){
          vertex.fromBufferAttribute(p,i).applyMatrix4(transform);
          if(vertex.z< -1||vertex.z>1)continue;
          const x=(vertex.x+1)*width/2,y=(1-vertex.y)*height/2;
          vertex.fromBufferAttribute(p,i+1).applyMatrix4(transform);
          if(vertex.z< -1||vertex.z>1)continue;
          context.moveTo(x,y);context.lineTo((vertex.x+1)*width/2,(1-vertex.y)*height/2);
        }
        context.stroke();
      });
    }
  };
}
