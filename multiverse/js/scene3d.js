// BTP Multiverse 3D: procedural 1865 Sikeston Main Street and song worlds. Loaded only when WebGL mode is on.
import * as THREE from '../vendor/three-0.160.0.module.min.js';

const R = (a, b) => a + Math.random() * (b - a);
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function noiseFill(g, w, h, base, spread, n = 6000, size = 3) { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { const v = R(-spread, spread); g.fillStyle = v > 0 ? 'rgba(255,240,220,' + v + ')' : 'rgba(0,0,0,' + (-v) + ')'; g.fillRect(R(0, w), R(0, h), R(1, size), R(1, size)); } }
const dirtTex = () => { const t = canvasTex(512, 512, (g, w, h) => { noiseFill(g, w, h, '#4a3726', 0.18, 9000); g.strokeStyle = 'rgba(20,12,6,.45)'; g.lineWidth = 10; for (const x of [150, 200, 312, 362]) { g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= h; y += 32) g.lineTo(x + R(-6, 6), y); g.stroke(); } g.fillStyle = 'rgba(120,140,160,.25)'; for (let i = 0; i < 14; i++) { g.beginPath(); g.ellipse(R(120, 400), R(0, h), R(10, 40), R(5, 14), 0, 0, 7); g.fill(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 12); return t; };
const plankTex = (tone = '#5b412b') => { const t = canvasTex(256, 256, (g, w, h) => { noiseFill(g, w, h, tone, 0.12, 2500, 2); g.fillStyle = 'rgba(0,0,0,.5)'; for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 3); for (let i = 0; i < 40; i++) g.fillRect(R(0, w), Math.floor(R(0, 8)) * 32, 2, 32); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const signTex = text => canvasTex(512, 96, (g, w, h) => { noiseFill(g, w, h, '#2b1d12', 0.1, 1500, 2); g.strokeStyle = '#c99a55'; g.lineWidth = 4; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = '#f0d39b'; g.font = 'bold 44px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 2); });
const labelTex = (text, color) => canvasTex(512, 128, (g, w, h) => { g.font = '600 46px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#000'; g.shadowBlur = 16; g.fillStyle = color; g.fillText(text, w / 2, h / 2); });

function mat(color, o = {}) { return new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0, ...o }); }
function box(w, h, d, m, x = 0, y = 0, z = 0) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; return b; }
function cyl(rt, rb, h, m, x = 0, y = 0, z = 0, seg = 10) { const c = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m); c.position.set(x, y, z); c.castShadow = true; return c; }

function building(side, z, w, h, color, sign, lit) {
  const g = new THREE.Group(), wood = mat(color, { map: plankTex(color) }), trim = mat('#2a1c12');
  const d = 8; g.add(box(w, h, d, wood, 0, h / 2, -d / 2));
  const front = box(w, h + R(0.8, 2.2), 0.25, wood, 0, (h + 1.5) / 2, 0.05); g.add(front);
  g.add(box(w + 0.4, 0.25, 0.4, trim, 0, front.geometry.parameters.height, 0.05));
  const awn = box(w, 0.12, 2.6, mat('#3a291b'), 0, 3.3, 1.3); awn.rotation.x = -0.12; g.add(awn);
  for (const px of [-w / 2 + 0.2, w / 2 - 0.2, 0]) g.add(box(0.18, 3.3, 0.18, trim, px, 1.65, 2.5));
  const winM = lit ? mat('#ffb45a', { emissive: '#ff9a3a', emissiveIntensity: 1.4, roughness: 0.4 }) : mat('#1a2230', { roughness: 0.2, metalness: 0.3 });
  for (const wx of [-w / 3, w / 3]) { g.add(box(1.3, 1.6, 0.1, winM, wx, 1.7, 0.2)); g.add(box(1.3, 1.1, 0.1, winM, wx, 5.2, 0.2)); }
  g.add(box(1.3, 2.4, 0.1, mat('#1b120b'), 0, 1.2, 0.2));
  if (sign) { const s = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.85, w * 0.85 * 96 / 512), new THREE.MeshStandardMaterial({ map: signTex(sign), roughness: 0.8 })); s.position.set(0, 4.3, 0.22); g.add(s); }
  g.position.set(side * (9.2 + w * 0), 0, z); g.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
  g.position.x = side * 10.5; return g;
}
function horse(color = '#3b2416') {
  const g = new THREE.Group(), m = mat(color, { roughness: 0.7 }), dark = mat('#1a110a');
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 1.3, 4, 10), m); body.rotation.z = Math.PI / 2; body.position.y = 1.35; g.add(body);
  const neck = new THREE.Group(); neck.position.set(0.8, 1.55, 0); const nk = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.75, 4, 8), m); nk.position.set(0.2, 0.35, 0); nk.rotation.z = -0.7; neck.add(nk);
  const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.5, 4, 8), m); head.position.set(0.62, 0.62, 0); head.rotation.z = -1.9; neck.add(head);
  const mane = box(0.08, 0.6, 0.06, dark, 0.12, 0.5, 0); mane.rotation.z = -0.7; neck.add(mane); g.add(neck);
  for (const [x, z] of [[0.6, 0.22], [0.6, -0.22], [-0.6, 0.22], [-0.6, -0.22]]) { const l = cyl(0.08, 0.06, 1.05, m, x, 0.55, z, 6); g.add(l); g.add(box(0.14, 0.1, 0.14, dark, x, 0.05, z)); }
  const tail = cyl(0.04, 0.1, 0.8, dark, -1.05, 1.1, 0, 6); tail.rotation.z = -0.4; g.add(tail);
  g.userData.neck = neck; return g;
}
function lantern(x, z, light) {
  const g = new THREE.Group(); const pole = cyl(0.06, 0.08, 3.4, mat('#1d140d'), 0, 1.7, 0, 6); g.add(pole); g.add(box(0.7, 0.06, 0.06, mat('#1d140d'), 0.3, 3.35, 0));
  const glass = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshStandardMaterial({ color: '#ffcf85', emissive: '#ffae4a', emissiveIntensity: 3 })); glass.position.set(0.6, 3.05, 0); g.add(glass);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: '#ffb35c', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); halo.scale.set(2.4, 2.4, 1); halo.position.copy(glass.position); g.add(halo);
  if (light) { const p = new THREE.PointLight('#ffa64d', 14, 16, 1.6); p.position.copy(glass.position); g.add(p); g.userData.light = p; }
  g.position.set(x, 0, z); return g;
}
let _glow; function glowTex() { return _glow ||= canvasTex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,220,160,.6)'); r.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }); }
function sky(top, bottom, stars = true) {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { top: { value: new THREE.Color(top) }, bottom: { value: new THREE.Color(bottom) }, stars: { value: stars ? 1 : 0 } },
    vertexShader: 'varying vec3 vp; void main(){ vp=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform vec3 top,bottom; uniform float stars; varying vec3 vp; float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);} void main(){ float y=max(vp.y,0.); vec3 c=mix(bottom,top,pow(y,.55)); vec3 q=floor(vp*260.); float s=step(.9975,h(q))*smoothstep(.15,.5,y)*stars; gl_FragColor=vec4(c+s*.8,1.); }' });
  return new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), m);
}
function particles(kind, count, area) {
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) { pos[i * 3] = R(-area, area); pos[i * 3 + 1] = R(0, 25); pos[i * 3 + 2] = R(-area, area); }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const look = { rain: ['#aab8cc', 0.06, 0.55], fireflies: ['#d8ff7a', 0.18, 0.9], embers: ['#ff6a2a', 0.12, 0.9], dust: ['#e8cfa0', 0.08, 0.45], snow: ['#fff', 0.1, 0.8] }[kind];
  const p = new THREE.Points(geo, new THREE.PointsMaterial({ color: look[0], size: look[1], transparent: true, opacity: look[2], depthWrite: false, blending: kind === 'rain' || kind === 'dust' ? THREE.NormalBlending : THREE.AdditiveBlending, map: kind === 'rain' ? null : glowTex() }));
  p.userData = { kind, area }; p.frustumCulled = false; return p;
}
function stepParticles(p, dt, t, origin) {
  const a = p.geometry.attributes.position.array, k = p.userData.kind, A = p.userData.area;
  for (let i = 0; i < a.length; i += 3) {
    if (k === 'rain') { a[i + 1] -= 22 * dt; a[i] += 2 * dt; } else if (k === 'embers') { a[i + 1] += 1.6 * dt; a[i] += Math.sin(t + i) * 0.4 * dt; } else if (k === 'fireflies') { a[i] += Math.sin(t * 0.7 + i) * 0.6 * dt; a[i + 1] += Math.cos(t * 0.9 + i) * 0.3 * dt; } else { a[i] += 0.5 * dt; a[i + 1] -= 0.1 * dt; }
    if (a[i + 1] < 0) a[i + 1] = k === 'fireflies' ? R(0.3, 3) : 25; if (a[i + 1] > 25) a[i + 1] = 0;
    if (a[i] - origin.x > A) a[i] -= 2 * A; if (a[i] - origin.x < -A) a[i] += 2 * A;
  }
  if (k === 'fireflies') for (let i = 1; i < a.length; i += 3) if (a[i] > 4) a[i] = R(0.3, 3);
  p.geometry.attributes.position.needsUpdate = true; p.position.z = Math.round(origin.z / (2 * A)) * 0;
}
function portalMesh(world, tex) {
  const g = new THREE.Group(), col = new THREE.Color(world.color || '#ffcf85');
  const frame = mat('#2a1d13', { map: plankTex('#3d2b1c') });
  g.add(box(0.35, 4.2, 0.35, frame, -1.45, 2.1, 0)); g.add(box(0.35, 4.2, 0.35, frame, 1.45, 2.1, 0)); g.add(box(3.4, 0.4, 0.45, frame, 0, 4.3, 0));
  const disc = new THREE.Mesh(new THREE.PlaneGeometry(2.55, 3.9), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, col: { value: col }, art: { value: tex }, hasArt: { value: tex ? 1 : 0 }, hover: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float t,hasArt,hover; uniform vec3 col; uniform sampler2D art; varying vec2 vUv; void main(){ vec2 p=vUv-.5; p.x*=.65; float r=length(p); float a=atan(p.y,p.x); float sw=sin(a*5.+r*18.-t*2.)*.5+.5; vec3 c=col*(.35+.9*sw*smoothstep(.55,.0,r)); vec2 au=vec2((vUv.x-.5)*1.0+.5,(vUv.y-.5)*.66+.5); vec3 ar=texture2D(art,au).rgb; c=mix(c,ar*1.15+col*.15,hasArt*(.55+.25*hover)*smoothstep(.36,.18,r)); float edge=smoothstep(.02,.0,abs(r-.42+.02*sin(t*3.+a*4.)))*1.4; gl_FragColor=vec4(c+col*edge,.92); }' }));
  disc.position.set(0, 2.05, 0.05); g.add(disc);
  const light = new THREE.PointLight(col, 6, 9, 1.8); light.position.set(0, 2, 1.2); g.add(light);
  const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTex(world.title, '#ffe7b8'), transparent: true, depthWrite: false })); label.scale.set(4.4, 1.1, 1); label.position.set(0, 5.2, 0.2); g.add(label);
  g.userData = { pick: { kind: 'world', id: world.id, label: world.title }, disc };
  disc.userData.pick = g.userData.pick; return g;
}
function figure(color, opts = {}) { // dignified, faceless silhouette: graphic-novel shadow figure
  const g = new THREE.Group(), m = mat(color, { roughness: 0.75 });
  const coat = new THREE.Mesh(new THREE.CylinderGeometry(opts.hood ? 0.25 : 0.32, 0.55, 1.6, 12), m); coat.position.y = 0.95; g.add(coat);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), mat(opts.skin || '#3a2a20')); head.position.y = 1.95; g.add(head);
  if (opts.hat) { g.add(cyl(0.36, 0.36, 0.04, mat('#e9e2d0'), 0, 2.08, 0, 16)); g.add(cyl(0.2, 0.22, 0.22, mat('#e9e2d0'), 0, 2.2, 0, 14)); }
  if (opts.hood) { const h = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.75, 12), m); h.position.y = 2.1; g.add(h); }
  if (opts.horns) for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.35, 6), mat('#1a0806')); h.position.set(s * 0.17, 2.35, 0); h.rotation.z = -s * 0.5; g.add(h); }
  return g;
}
function peterbilt() {
  const g = new THREE.Group(), black = mat('#07080b', { roughness: 0.25, metalness: 0.6 }), chrome = mat('#d9dde3', { roughness: 0.15, metalness: 1 }), tire = mat('#111');
  g.add(box(2.3, 1.3, 3.2, black, 0, 1.75, 2.6)); // long hood
  g.add(box(2.1, 0.9, 0.12, chrome, 0, 1.75, 4.25)); // grille
  for (const s of [-1, 1]) { const f = box(0.55, 0.35, 2.2, black, s * 1.3, 1.05, 2.9); f.rotation.x = 0.08; g.add(f); g.add(box(0.28, 0.2, 0.1, mat('#fff', { emissive: '#fff4d0', emissiveIntensity: 3 }), s * 0.85, 1.4, 4.3)); }
  g.add(box(2.4, 2.2, 1.7, black, 0, 2.5, 0.25)); g.add(box(2.1, 0.75, 0.05, mat('#0b1420', { roughness: 0.05, metalness: 0.9 }), 0, 3.05, 1.12));
  g.add(box(2.4, 2.6, 2.4, black, 0, 2.7, -1.8));
  for (const s of [-1, 1]) { g.add(cyl(0.11, 0.11, 4.6, chrome, s * 1.3, 3.0, -0.75, 12)); g.add(cyl(0.28, 0.28, 1.2, chrome, s * 1.35, 1.2, -0.2, 14)).rotation.x = Math.PI / 2; }
  for (let i = 0; i < 5; i++) g.add(box(0.12, 0.08, 0.06, mat('#ffae3a', { emissive: '#ff9a20', emissiveIntensity: 3 }), -0.9 + i * 0.45, 3.68, 1.08));
  for (const [z, s] of [[3, 1], [3, -1], [-1.3, 1], [-1.3, -1], [-2.6, 1], [-2.6, -1]]) { const w = cyl(0.55, 0.55, 0.45, tire, s * 1.1, 0.55, z, 16); w.rotation.z = Math.PI / 2; g.add(w); const hub = cyl(0.25, 0.25, 0.47, chrome, s * 1.1, 0.55, z, 12); hub.rotation.z = Math.PI / 2; g.add(hub); }
  const beams = []; for (const s of [-1, 1]) { const sp = new THREE.SpotLight('#fff1cc', 60, 60, 0.45, 0.5, 1.4); sp.position.set(s * 0.85, 1.4, 4.4); sp.target.position.set(s * 0.6, 0, 20); g.add(sp, sp.target); beams.push(sp); }
  g.userData.beams = beams; return g;
}

export async function createScene(canvas, data, hooks) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: devicePixelRatio < 2, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75)); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, 0.1, 900);
  const loader = new THREE.TextureLoader(), texCache = {};
  const tex = url => { if (!url) return null; if (!texCache[url]) { texCache[url] = loader.load(url); texCache[url].colorSpace = THREE.SRGBColorSpace; } return texCache[url]; };
  let root = new THREE.Group(); scene.add(root);
  const ctl = { yaw: 0, pitch: -0.03, z: 12, x: 0, minZ: -112, maxZ: 14, walk: 0 }, picks = [], anim = [];
  let parts = [], mode = 'town', flash = null, truck = null, lightning = { t: -10 };
  const hemi = new THREE.HemisphereLight('#7f97c4', '#2a1a10', 0.5), moon = new THREE.DirectionalLight('#a8b8ff', 0.9);
  moon.position.set(-30, 50, 20); moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); Object.assign(moon.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, far: 150 });
  scene.add(hemi, moon, moon.target);
  function clear() { scene.remove(root); root.traverse(o => { o.geometry?.dispose?.(); }); root = new THREE.Group(); scene.add(root); picks.length = 0; anim.length = 0; parts = []; truck = null; flash = null; }
  function pickable(o, pick) { o.userData.pick = pick; picks.push(o); return o; }
  function atmosphere(fog, top, bottom, density = 0.018, stars = true) { scene.fog = new THREE.FogExp2(fog, density); scene.background = new THREE.Color(fog); root.add(sky(top, bottom, stars)); }
  function addParticles(kind, n, area = 30) { const p = particles(kind, n, area); root.add(p); parts.push(p); }

  function buildTown() {
    clear(); mode = 'town'; atmosphere('#1b2233', '#0b1222', '#5a4a5c', 0.022); hemi.intensity = 0.55; moon.intensity = 0.8; moon.color.set('#a8b8ff');
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(14, 260), mat('#4a3726', { map: dirtTex() })); ground.rotation.x = -Math.PI / 2; ground.position.z = -50; ground.receiveShadow = true; root.add(ground);
    const field = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), mat('#1d2116')); field.rotation.x = -Math.PI / 2; field.position.y = -0.02; root.add(field);
    for (const s of [-1, 1]) { const walk = box(3, 0.3, 230, mat('#5b412b', { map: (() => { const t = plankTex(); t.repeat.set(1, 60); return t; })() }), s * 8.5, 0.15, -50); root.add(walk); }
    const signs = { '-1': ['GENERAL STORE', 'BTP SALOON', 'POST OFFICE', 'HOTEL', 'TELEGRAPH', 'BANK', 'BARBER', 'LIVERY', 'SCHOOL', 'MERCANTILE', 'DRY GOODS', 'FEED & SEED'], '1': ['LIBRARY', 'BTP RECORDS', 'SHERIFF', 'BAKERY', 'GUNSMITH', 'APOTHECARY', 'CAFE', 'SADDLERY', 'NEWSPAPER', 'OPERA HOUSE', 'TAILOR', 'DEPOT'] };
    const tones = ['#5a4330', '#4d3a2a', '#6a5038', '#3f3226', '#5c4636', '#57483a'];
    for (const s of [-1, 1]) { let z = 8; signs[s].forEach((name, i) => { const w = R(7, 9.5); const b = building(s, z - w / 2, w, R(5, 7.5), tones[(i + (s > 0 ? 3 : 0)) % tones.length], name, Math.random() > 0.35); root.add(b);
      if (name === 'BTP SALOON') { const door = box(2, 3, 0.4, mat('#ffcc80', { emissive: '#ff9a3a', emissiveIntensity: 1.2 }), s * 10.1, 1.5, z - w / 2); door.rotation.y = Math.PI / 2; root.add(pickable(door, { kind: 'place', id: 'jukebox', label: 'BTP Saloon · Jukebox' })); }
      if (name === 'LIBRARY') { const door = box(2, 3, 0.4, mat('#ffcc80', { emissive: '#ff9a3a', emissiveIntensity: 1.2 }), s * 10.1, 1.5, z - w / 2); door.rotation.y = Math.PI / 2; root.add(pickable(door, { kind: 'place', id: 'library', label: 'The Storyteller’s Library' })); }
      z -= w + R(0.4, 1.4); }); }
    for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1; root.add(lantern(s * 6.8, 6 - i * 9.5, i < 7)); }
    for (let i = 0; i < 5; i++) { const h = horse(['#3b2416', '#1f140c', '#5a3a22', '#2b2b2b'][i % 4]); const s = i % 2 ? 1 : -1; h.position.set(s * 6.2, 0, -4 - i * 17); h.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2; root.add(h); root.add(box(0.12, 1.1, 2.4, mat('#2a1c12'), s * 6.9, 0.9, h.position.z)); anim.push(t => { h.userData.neck.rotation.z = Math.sin(t * 0.6 + i) * 0.12 - 0.05; }); }
    // wagon at the far end
    const wg = new THREE.Group(); wg.add(box(2, 0.8, 4, mat('#4a3424'), 0, 1.1, 0)); for (const [x, z] of [[-1.1, 1.4], [1.1, 1.4], [-1.1, -1.4], [1.1, -1.4]]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.06, 6, 18), mat('#2a1c12')); w.position.set(x, 0.65, z); w.rotation.y = Math.PI / 2; wg.add(w); } const cover = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 3.6, 12, 1, true, 0, Math.PI), mat('#d8cdb4', { side: THREE.DoubleSide })); cover.rotation.x = Math.PI / 2; cover.rotation.y = Math.PI / 2; cover.position.y = 1.5; wg.add(cover); wg.position.set(-3.5, 0, -60); wg.rotation.y = 0.25; root.add(wg);
    // portals: one per world, alternating sides of the street
    data.worlds.forEach((w, i) => { const p = portalMesh(w, tex(w.cover)); const s = i % 2 ? 1 : -1; p.position.set(s * 4.6, 0, -2 - i * 8.6); p.rotation.y = s > 0 ? -Math.PI / 2.6 : Math.PI / 2.6; root.add(p); picks.push(p.userData.disc); anim.push(t => { p.userData.disc.material.uniforms.t.value = t + i; }); });
    addParticles('rain', 1600, 25); parts[0].visible = false; ctl.minZ = -data.worlds.length * 8.6 - 6; ctl.maxZ = 14;
    anim.push(t => { const raining = Math.sin(t / 30) > 0.35; parts[0].visible = raining; });
    camera.position.set(0, 1.7, ctl.z); ctl.yaw = 0; ctl.pitch = -0.02;
  }

  function figureFor(id) { return id === 'mark-twain' ? figure('#e8e2d2', { hat: true, skin: '#b99c86' }) : id === 'malachi' ? figure('#140606', { hood: true, horns: true, skin: '#2a0b08' }) : id === 'jet' ? figure('#23262e', { skin: '#8a6a55' }) : id === 'henry' ? figure('#3a3a3d', { skin: '#7a5c48' }) : id === 'henrys-girl' ? figure('#5b4a5e', { skin: '#8a6a55' }) : figure('#20232a'); }
  const PRESET = {
    sorrow: { fog: '#2a0705', top: '#120202', bottom: '#5a1208', ground: '#120806', p: 'embers', light: '#ff4a1a' },
    'night-highway': { fog: '#060b16', top: '#02040a', bottom: '#1a2340', ground: '#15171b', p: null, light: '#7aa7ff' },
    thunderstorm: { fog: '#1c2430', top: '#0d1118', bottom: '#3a4656', ground: '#1f2a18', p: 'rain', light: '#9fc4ff', n: 3500 },
    'highway-day': { fog: '#c98a5a', top: '#3c5f8f', bottom: '#f2a35e', ground: '#2a2a2c', p: 'dust', light: '#ffb070', stars: false },
    'bonfire-rain': { fog: '#141820', top: '#06080c', bottom: '#2a2620', ground: '#2b2116', p: 'rain', light: '#ff8a3a', n: 3000 },
    river: { fog: '#5c3a3a', top: '#2a2a4a', bottom: '#e08a5a', ground: '#3a3020', p: 'fireflies', light: '#ffb070', water: true, stars: false },
    rodeo: { fog: '#2a2016', top: '#0a0a14', bottom: '#4a3a2a', ground: '#6a4a2a', p: 'dust', light: '#ffe0a0' },
    'coal-dusk': { fog: '#2a2a2e', top: '#14141a', bottom: '#5a4a40', ground: '#1e1c1a', p: 'dust', light: '#d9b98a' },
    'moon-creek': { fog: '#0a1626', top: '#020814', bottom: '#14304a', ground: '#122016', p: 'fireflies', light: '#bfe3ff', water: true },
    'dusk-field': { fog: '#3a2a20', top: '#1a1420', bottom: '#c0703a', ground: '#2a2416', p: 'fireflies', light: '#ffcf5a', stars: false },
    hometown: { fog: '#2a2430', top: '#141a2a', bottom: '#d08a50', ground: '#3a2e20', p: 'fireflies', light: '#f4c780', stars: false },
    'dance-hall': { fog: '#1a0f14', top: '#0a0508', bottom: '#2a1420', ground: '#3a2616', p: 'dust', light: '#ff7ad1' },
  };
  function buildWorld(world) {
    clear(); mode = world.id; const P = PRESET[world.preset] || PRESET.hometown;
    atmosphere(P.fog, P.top, P.bottom, world.preset === 'night-highway' ? 0.03 : 0.035, P.stars !== false); hemi.intensity = 0.35; moon.intensity = 0.55; moon.color.set(P.light);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), mat(P.ground, { map: (() => { const t = canvasTex(256, 256, (g, w, h) => noiseFill(g, w, h, P.ground, 0.12, 4000)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(40, 40); return t; })() })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; root.add(ground);
    if (P.water) { const water = new THREE.Mesh(new THREE.PlaneGeometry(300, 40), mat(P.fog, { roughness: 0.08, metalness: 0.8, color: '#3a4a5a' })); water.rotation.x = -Math.PI / 2; water.position.set(0, 0.03, -26); root.add(water); }
    if (P.p) addParticles(P.p, P.n || 900, 30);
    const key = new THREE.PointLight(P.light, 30, 40, 1.4); key.position.set(0, 5, 2); root.add(key);
    camera.position.set(0, 1.7, 9); ctl.z = 9; ctl.x = 0; ctl.yaw = 0; ctl.pitch = -0.04; ctl.minZ = -6; ctl.maxZ = 14;
    if (world.preset === 'sorrow') {
      for (let i = 0; i < 26; i++) { const r = new THREE.Mesh(new THREE.ConeGeometry(R(0.6, 2), R(3, 12), 5), mat('#1a0a07')); const a = R(0, Math.PI * 2), d = R(9, 30); r.position.set(Math.cos(a) * d, 0, Math.sin(a) * d - 6); root.add(r); }
      const crack = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ff5a1a'; g.lineWidth = 3; g.shadowColor = '#ff3a00'; g.shadowBlur = 10; for (let i = 0; i < 26; i++) { g.beginPath(); let x = R(0, w), y = R(0, h); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += R(-50, 50); y += R(-50, 50); g.lineTo(x, y); } g.stroke(); } });
      const lava = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshBasicMaterial({ map: crack, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); lava.rotation.x = -Math.PI / 2; lava.position.y = 0.02; root.add(lava);
      const m = figureFor('malachi'); m.position.set(-1.6, 0, -2); m.scale.setScalar(1.3); root.add(m); m.traverse(o => o.isMesh && pickable(o, { kind: 'character', id: 'malachi', label: 'Malachi · The Demon of Sorrow' }));
      const rim = new THREE.PointLight('#ff2a00', 25, 8); rim.position.set(-1.6, 3, -4); root.add(rim);
      const harp = new THREE.Group(); harp.add(box(0.7, 0.16, 0.2, mat('#dfe3ea', { metalness: 1, roughness: 0.2 }))); harp.add(box(0.72, 0.08, 0.16, mat('#5a2a14'), 0, 0, 0.02)); const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: '#ffcf85', transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false })); gl.scale.set(1.6, 1.6, 1); harp.add(gl); harp.position.set(1.6, 1.5, 0.5); root.add(harp);
      harp.traverse(o => (o.isMesh || o.isSprite) && pickable(o, { kind: 'action', id: 'harmonica', label: 'Daddy’s harmonica · tap to play' }));
      anim.push(t => { harp.position.y = 1.5 + Math.sin(t * 1.4) * 0.12; harp.rotation.y = t * 0.5; rim.intensity = 20 + Math.sin(t * 7) * 5; key.intensity = 18 + Math.sin(t * 3.3) * 6; });
    } else if (world.preset === 'night-highway') {
      const road = new THREE.Mesh(new THREE.PlaneGeometry(10, 300), mat('#111316', { roughness: 0.6 })); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.01, -100); root.add(road);
      const dashes = new THREE.Group(); for (let i = 0; i < 40; i++) dashes.add(box(0.2, 0.02, 2.5, mat('#e8d27a', { emissive: '#b89a3a', emissiveIntensity: 0.6 }), 0, 0.02, -i * 7)); root.add(dashes);
      for (let i = 0; i < 70; i++) { const s = i % 2 ? 1 : -1; const tr = new THREE.Mesh(new THREE.ConeGeometry(R(1, 2), R(5, 10), 6), mat('#05080a')); tr.position.set(s * R(9, 30), 2.5, R(-200, 20)); root.add(tr); }
      truck = peterbilt(); truck.position.set(1.8, 0, -8); truck.rotation.y = Math.PI; root.add(truck);
      truck.traverse(o => o.isMesh && pickable(o, { kind: 'character', id: 'midnight-rider', label: 'Midnight Rider · he will not speak' }));
      anim.push((t, dt) => { dashes.position.z = (t * 6) % 7; truck.position.y = Math.sin(t * 9) * 0.01; });
      camera.position.set(-2.6, 1.7, 4); ctl.z = 4; ctl.x = -2.6; ctl.yaw = -0.15;
    } else if (world.preset === 'thunderstorm') {
      const house = new THREE.Group(); house.add(box(8, 4, 6, mat('#3a3630', { map: plankTex('#4a443c') }), 0, 2, 0)); const roof = new THREE.Mesh(new THREE.ConeGeometry(6, 2.6, 4), mat('#1e1c1c')); roof.position.y = 5.3; roof.rotation.y = Math.PI / 4; roof.scale.z = 0.8; house.add(roof); house.add(box(1.2, 1.2, 0.1, mat('#ffb45a', { emissive: '#ff9a3a', emissiveIntensity: 1.5 }), -2, 2.4, 3.05)); house.add(box(8, 0.2, 2.4, mat('#3a2a1c'), 0, 0.4, 4.2)); house.position.set(-7, 0, -14); root.add(house);
      for (let i = 0; i < 30; i++) { root.add(box(0.12, 1.2, 0.12, mat('#2a2018'), -20 + i * 1.6, 0.6, -6)); } root.add(box(48, 0.08, 0.06, mat('#2a2018'), 4, 1, -6));
      for (let i = 0; i < 30; i++) { const tr = new THREE.Mesh(new THREE.SphereGeometry(R(1.5, 3), 7, 6), mat('#0e140c')); tr.position.set(R(-60, 60), R(1.5, 3), R(-80, -30)); root.add(tr); }
      flash = new THREE.DirectionalLight('#dfe8ff', 0); flash.position.set(10, 60, -40); root.add(flash);
      const boltMat = new THREE.LineBasicMaterial({ color: '#eef4ff', transparent: true, opacity: 0 }); const bolt = new THREE.Line(new THREE.BufferGeometry(), boltMat); root.add(bolt); flash.userData.bolt = bolt;
      const skyHit = new THREE.Mesh(new THREE.PlaneGeometry(300, 120), new THREE.MeshBasicMaterial({ visible: false })); skyHit.position.set(0, 50, -90); root.add(pickable(skyHit, { kind: 'action', id: 'lightning', label: 'Tap the sky · call the lightning' }));
      anim.push(t => { if (Math.random() < 0.0025) strike(); });
    } else {
      // world-card scene built from shared presets
      const art = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshStandardMaterial({ map: tex(world.cover || world.backdrop) , color: world.cover || world.backdrop ? '#fff' : '#333', roughness: 0.6 }));
      const frame = box(4.5, 4.5, 0.25, mat('#2a1d13', { map: plankTex('#3d2b1c') }), 0, 3.2, -4.2); root.add(frame); art.position.set(0, 3.2, -4.05); root.add(pickable(art, { kind: 'card', id: world.id, label: world.title + ' · story, song and video' }));
      root.add(box(0.2, 1.4, 0.2, mat('#2a1d13'), -1.2, 0.7, -4.3)); root.add(box(0.2, 1.4, 0.2, mat('#2a1d13'), 1.2, 0.7, -4.3));
      if (world.preset === 'bonfire-rain') { const fire = new THREE.PointLight('#ff6a1a', 30, 14); fire.position.set(2.5, 1, -1); root.add(fire); for (let i = 0; i < 8; i++) { const l = cyl(0.1, 0.12, 1.4, mat('#2a1a10'), 2.5, 0.3, -1); l.rotation.set(0.9, i, 0); root.add(l); } anim.push(t => fire.intensity = 22 + Math.sin(t * 13) * 5 + Math.random() * 4); for (let i = 0; i < 3; i++) { const tr = new THREE.Group(); tr.add(box(2, 1, 4.5, mat(['#5a1a14', '#1a2a3a', '#3a3a2a'][i], { metalness: 0.4, roughness: 0.4 }), 0, 1, 0)); tr.add(box(1.9, 0.9, 2, mat('#111'), 0, 1.9, 0.6)); tr.position.set(-6 + i * 5, 0, -9); tr.rotation.y = R(-0.3, 0.3); root.add(tr); } }
      if (world.preset === 'rodeo') { for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; root.add(box(0.15, 1.6, 0.15, mat('#3a2a1a'), Math.cos(a) * 14, 0.8, Math.sin(a) * 14 - 6)); } for (const x of [-12, 12]) { const pl = new THREE.SpotLight('#ffe8b0', 120, 50, 0.6, 0.5); pl.position.set(x, 12, 4); pl.target.position.set(0, 0, -6); root.add(pl, pl.target); root.add(cyl(0.15, 0.2, 12, mat('#222'), x, 6, 4)); } }
      if (world.preset === 'dance-hall') { const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), mat('#5a3a20', { map: (() => { const t = plankTex('#6a4628'); t.repeat.set(6, 6); return t; })(), roughness: 0.5 })); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.01; root.add(floor); for (let i = 0; i < 40; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 4), new THREE.MeshBasicMaterial({ color: ['#ffd27a', '#ff7ad1', '#7ad1ff'][i % 3] })); b.position.set(-10 + i * 0.5, 5 + Math.sin(i * 0.5) * 0.4, -2); root.add(b); } }
      if (world.preset === 'highway-day') { const road = new THREE.Mesh(new THREE.PlaneGeometry(12, 300), mat('#1c1c1e')); road.rotation.x = -Math.PI / 2; road.position.set(6, 0.01, -100); road.rotation.z = 0.1; root.add(road); const car = new THREE.Group(); car.add(box(2, 0.6, 4.4, mat('#b8131a', { metalness: 0.7, roughness: 0.25 }), 0, 0.5, 0)); car.add(box(1.6, 0.45, 1.6, mat('#0a0c10', { metalness: 0.8, roughness: 0.1 }), 0, 1.0, -0.2)); for (const [x, z] of [[-0.95, 1.4], [0.95, 1.4], [-0.95, -1.4], [0.95, -1.4]]) { const w = cyl(0.36, 0.36, 0.3, mat('#111'), x, 0.36, z, 14); w.rotation.z = Math.PI / 2; car.add(w); } car.position.set(4, 0, -2); car.rotation.y = 0.5; root.add(car); car.traverse(o => o.isMesh && pickable(o, { kind: 'character', id: 'zr1x', label: 'The ZR1X Vette' })); }
      if (world.preset === 'dusk-field' || world.preset === 'coal-dusk' || world.preset === 'hometown') { for (let i = 0; i < 24; i++) { const tr = new THREE.Mesh(new THREE.ConeGeometry(R(1, 2.4), R(4, 9), 6), mat('#0c0f0a')); tr.position.set(R(-50, 50), 2, R(-60, -14)); root.add(tr); } const barn = box(7, 5, 6, mat('#4a1c14', { map: plankTex('#5a2418') }), 9, 2.5, -14); root.add(barn); }
      if (world.preset === 'moon-creek' || world.preset === 'river') { const mo = new THREE.Mesh(new THREE.SphereGeometry(6, 24, 16), new THREE.MeshBasicMaterial({ color: world.preset === 'river' ? '#ffcf9a' : '#f4f1e0', fog: false })); mo.position.set(-40, 30, -160); root.add(mo); }
      if (world.preset === 'river') { const boat = new THREE.Group(); boat.add(box(16, 1.4, 4, mat('#e8e2d2'), 0, 0.8, 0)); boat.add(box(12, 1.5, 3.4, mat('#d8d0c0'), 0, 2.2, 0)); boat.add(box(8, 1.3, 3, mat('#c8c0b0'), 0, 3.6, 0)); for (const x of [-1, 1]) boat.add(cyl(0.3, 0.3, 6, mat('#1a1a1a'), x, 6.5, 0)); boat.add(new THREE.PointLight('#ffb45a', 10, 20)); boat.position.set(-6, 0, -30); root.add(boat); anim.push(t => boat.position.x = -6 + Math.sin(t * 0.05) * 8); }
      (world.characters || []).forEach((cid, i) => { const f = figureFor(cid); f.position.set(-3 + i * 1.6 - (world.characters.length > 1 ? 0 : -0.2), 0, -1.2); f.rotation.y = 0.4; root.add(f); f.traverse(o => o.isMesh && pickable(o, { kind: 'character', id: cid, label: (data.characters[cid]?.name || cid) })); });
    }
  }
  function strike() {
    if (!flash) return; lightning.t = performance.now() / 1000; const pts = []; let x = R(-30, 40), y = 60, z = R(-90, -50); while (y > 0) { pts.push(new THREE.Vector3(x, y, z)); x += R(-4, 4); y -= R(3, 7); } pts.push(new THREE.Vector3(x, 0, z));
    flash.userData.bolt.geometry.dispose(); flash.userData.bolt.geometry = new THREE.BufferGeometry().setFromPoints(pts); hooks.onStrike?.(Math.max(0.5, (Math.abs(z) - 40) / 30));
  }
  function gesture(effect) { if (!truck) return; if (effect === 'lights') lightning.lights = performance.now() / 1000; if (effect === 'horn') lightning.horn = performance.now() / 1000; }

  // ---- input: drag to look, keys / wheel / buttons to walk, tap to pick
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let down = null, hovered = null;
  function pickAt(cx, cy) { const r = canvas.getBoundingClientRect(); ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); const hit = ray.intersectObjects(picks, false)[0]; return hit && hit.distance < 60 ? hit.object.userData.pick : null; }
  canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, yaw: ctl.yaw, pitch: ctl.pitch, moved: 0 }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (down) { const dx = e.clientX - down.x, dy = e.clientY - down.y; down.moved = Math.max(down.moved, Math.abs(dx) + Math.abs(dy)); ctl.yaw = down.yaw - dx * 0.005; ctl.pitch = Math.max(-0.6, Math.min(0.5, down.pitch - dy * 0.004)); } else if (e.pointerType === 'mouse') { const p = pickAt(e.clientX, e.clientY); if (p?.label !== hovered?.label) { hovered = p; hooks.onHover?.(p); canvas.style.cursor = p ? 'pointer' : 'grab'; } } });
  canvas.addEventListener('pointerup', e => { if (down && down.moved < 8) { const p = pickAt(e.clientX, e.clientY); if (p) hooks.onPick?.(p); } down = null; });
  canvas.addEventListener('wheel', e => { e.preventDefault(); ctl.z += e.deltaY * 0.01; }, { passive: false });
  const keys = new Set(); addEventListener('keydown', e => { if (e.target.closest?.('input,textarea,select,dialog,[role=dialog]')) return; if (['ArrowUp', 'ArrowDown', 'KeyW', 'KeyS', 'ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(e.code)) { keys.add(e.code); e.preventDefault(); } });
  addEventListener('keyup', e => keys.delete(e.code));
  function resize() { const w = canvas.clientWidth, h = canvas.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 72 : 62; camera.updateProjectionMatrix(); }
  addEventListener('resize', resize); resize();
  let last = performance.now(), running = true;
  function frame(now) { if (!running) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; const t = now / 1000;
    const fwd = (keys.has('ArrowUp') || keys.has('KeyW') ? 1 : 0) - (keys.has('ArrowDown') || keys.has('KeyS') ? 1 : 0) + ctl.walk; const turn = (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0) - (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0);
    ctl.yaw += turn * dt * 1.4; ctl.z -= Math.cos(ctl.yaw) * fwd * dt * 6; ctl.x -= Math.sin(ctl.yaw) * fwd * dt * 6;
    ctl.z = Math.max(ctl.minZ, Math.min(ctl.maxZ, ctl.z)); ctl.x = Math.max(mode === 'town' ? -5.5 : -12, Math.min(mode === 'town' ? 5.5 : 12, ctl.x));
    camera.position.x += (ctl.x - camera.position.x) * 0.15; camera.position.z += (ctl.z - camera.position.z) * 0.15; camera.position.y = 1.7 + Math.sin(ctl.z * 1.6) * 0.03;
    camera.rotation.set(ctl.pitch, ctl.yaw, 0, 'YXZ');
    for (const a of anim) a(t, dt); for (const p of parts) if (p.visible) { p.position.set(0, 0, 0); stepParticles(p, dt, t, camera.position); }
    if (flash) { const e = t - lightning.t; flash.intensity = e < 0.6 ? (Math.random() * 6 + 2) * (1 - e / 0.6) : 0; flash.userData.bolt.material.opacity = e < 0.35 ? 1 - e / 0.35 : 0; hemi.intensity = 0.35 + flash.intensity * 0.12; }
    if (truck) { const L = t - (lightning.lights || -9), H = t - (lightning.horn || -9); const on = L < 2 ? (Math.floor(L * 4) % 2 === 0) : true; truck.userData.beams.forEach(b => b.intensity = on ? 60 : 4); truck.position.x = 1.8 + (H < 2 ? Math.sin(H * 30) * 0.01 : 0); }
    renderer.render(scene, camera); requestAnimationFrame(frame); }
  buildTown(); requestAnimationFrame(frame);
  return {
    goTown() { buildTown(); }, goWorld(id) { const w = data.worlds.find(x => x.id === id); if (w) buildWorld(w); }, strike, gesture,
    walk(v) { ctl.walk = v; }, turn(d) { ctl.yaw += d; },
    pause(p) { if (p) running = false; else if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } },
    dispose() { running = false; renderer.dispose(); }
  };
}
