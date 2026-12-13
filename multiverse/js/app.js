// BTP Multiverse app shell: data loading, mode detection, panels, jukebox, dialogue, fan notes.
import * as sound from './audio.js';
import { provider } from './dialogue.js';
const $ = s => document.querySelector(s), el = (tag, attrs = {}, ...kids) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) { if (k === 'class') n.className = v; else if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (v !== null && v !== undefined && v !== false) n.setAttribute(k, v === true ? '' : v); } for (const k of kids.flat()) if (k !== null && k !== undefined && k !== false) n.append(k.nodeType ? k : document.createTextNode(k)); return n; };
const data = await (await fetch('/multiverse/worlds.json', { cache: 'no-cache' })).json();
const worlds = new Map(data.worlds.map(w => [w.id, w]));
let world3d = null, current = null;
const DISCLOSURE = 'Music and vocals are AI-assisted; lyrics written by Blake Thomas Pierce.';
// Apple Music's official embed player: previews for everyone, full songs for signed-in subscribers.
const appleEmbed = (url, title) => url && url.startsWith('https://music.apple.com/') ? el('iframe', { class: 'am-embed', src: url.replace('https://music.apple.com/', 'https://embed.music.apple.com/'), title: 'Apple Music player: ' + title, height: 175, allow: 'autoplay *; encrypted-media *; clipboard-write', sandbox: 'allow-forms allow-popups allow-same-origin allow-scripts allow-storage-access-by-user-activation allow-top-navigation-by-user-activation', loading: 'lazy' }) : null;

// ---------- mode: full 3D or lightweight
function webglOK() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } }
const qs = new URLSearchParams(location.search), saved = localStorage.getItem('btpmv-mode');
const reasons = [];
if (!webglOK()) reasons.push('WebGL is not available on this device');
if (navigator.deviceMemory && navigator.deviceMemory < 2) reasons.push('this device has limited memory');
if (matchMedia('(prefers-reduced-motion: reduce)').matches) reasons.push('your device asks for reduced motion');
if (navigator.connection?.saveData) reasons.push('data saver is on');
let lite = qs.get('mode') === 'lite' || (qs.get('mode') !== '3d' && (saved === 'lite' || (saved !== '3d' && reasons.length > 0)));
if (!webglOK()) lite = true;
document.body.classList.toggle('lite', lite);
$('#mode-toggle').textContent = lite ? 'Try 3D view' : 'Lite view';
$('#mode-toggle').addEventListener('click', () => { localStorage.setItem('btpmv-mode', lite ? '3d' : 'lite'); const u = new URL(location); u.searchParams.delete('mode'); location.href = u; });
if (lite && reasons.length && saved !== 'lite') $('#mode-note').textContent = 'Showing the lightweight view because ' + reasons[0] + '.';

// ---------- return visits: mark worlds that are new since last time
const seen = JSON.parse(localStorage.getItem('btpmv-seen') || '[]');
const lastVisit = localStorage.getItem('btpmv-last');
const isNew = w => lastVisit && w.added && w.added > lastVisit;
localStorage.setItem('btpmv-last', new Date().toISOString().slice(0, 10));
function markSeen(id) { if (!seen.includes(id)) { seen.push(id); localStorage.setItem('btpmv-seen', JSON.stringify(seen)); } renderAtlas(); }

// ---------- atlas (accessible world list, used by both modes)
function renderAtlas() {
  const list = $('#atlas-list'); list.replaceChildren();
  for (const w of data.worlds) list.append(el('li', {}, el('button', { type: 'button', class: 'atlas-item' + (seen.includes(w.id) ? ' seen' : ''), style: '--c:' + (w.color || '#f4c780'), onclick: () => openWorld(w.id) },
    w.cover ? el('img', { src: w.cover, alt: '', width: 72, height: 72, loading: 'lazy', decoding: 'async' }) : el('span', { class: 'noart', 'aria-hidden': 'true' }, '♪'),
    el('span', {}, el('b', {}, w.title), el('small', {}, w.tagline), w.flagship ? el('em', { class: 'pill' }, 'Full world') : null, isNew(w) ? el('em', { class: 'pill new' }, 'New') : null, seen.includes(w.id) ? el('em', { class: 'pill seen' }, 'Visited') : null))));
}
renderAtlas();
document.querySelectorAll('.world-link').forEach(a => a.addEventListener('click', e => { e.preventDefault(); if (!document.body.classList.contains('inside')) enter().then(() => openWorld(a.dataset.world)); else openWorld(a.dataset.world); }));
$('#atlas-count').textContent = data.worlds.length;

// ---------- panels (native <dialog> = focus trap + Esc)
function openDialog(d) { if (!d.open) d.showModal(); }
document.querySelectorAll('dialog [data-close]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));
document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));

// ---------- entrance + voice welcome + captions
const voice = $('#voice'); let cues = [];
fetch(data.entrance.captions).then(r => r.text()).then(t => { cues = t.split(/\n\n+/).map(b => { const m = b.match(/(\d+):(\d+\.\d+) --> (\d+):(\d+\.\d+)\n([\s\S]+)/); return m && { a: +m[1] * 60 + +m[2], b: +m[3] * 60 + +m[4], text: m[5].trim() }; }).filter(Boolean); }).catch(() => {});
voice.addEventListener('timeupdate', () => { const c = cues.find(c => voice.currentTime >= c.a && voice.currentTime < c.b); $('#caption').textContent = c && $('#cc').getAttribute('aria-pressed') === 'true' ? c.text : ''; });
voice.addEventListener('ended', () => { $('#caption').textContent = ''; });
$('#cc').addEventListener('click', e => { const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', on); localStorage.setItem('btpmv-cc', on ? '1' : '0'); });
if (localStorage.getItem('btpmv-cc') === '0') $('#cc').setAttribute('aria-pressed', 'false');

async function enter() {
  $('#entrance').classList.add('gone'); $('#entrance').setAttribute('aria-hidden', 'true'); document.body.classList.add('inside');
  sound.init(); sound.attachVoice(voice); sound.setScene('town'); syncSound();
  voice.currentTime = 0; voice.play().catch(() => {});
  if (!lite) await start3d();
  const hash = location.hash.slice(1); if (worlds.has(hash)) openWorld(hash); else if (hash === 'jukebox') openJukebox(); else $('#hud-title').focus?.();
}
$('#enter').addEventListener('click', enter);
$('#skip-voice').addEventListener('click', () => { voice.pause(); $('#caption').textContent = ''; });

async function start3d() {
  $('#loading').hidden = false;
  try {
    const { createScene } = await import('./scene3d.js');
    world3d = await createScene($('#world'), data, { onPick, onHover: p => { $('#hover').textContent = p ? p.label : ''; }, onStrike: d => sound.thunder(0.9, d) });
  } catch (err) { console.warn('3D failed, using lite view', err); lite = true; document.body.classList.add('lite'); }
  $('#loading').hidden = true;
}
function onPick(p) {
  if (p.kind === 'world') openWorld(p.id);
  else if (p.kind === 'place') p.id === 'jukebox' ? openJukebox() : openLibrary();
  else if (p.kind === 'character') talk(p.id);
  else if (p.kind === 'card') showWorldPanel(worlds.get(p.id));
  else if (p.kind === 'action' && p.id === 'harmonica') { sound.harmonica(); say('Daddy’s harmonica. The finish is worn off where his thumb rested.'); }
  else if (p.kind === 'action' && p.id === 'lightning') { world3d?.strike(); countThunder(); }
}
function say(text) { const n = $('#narration'); n.textContent = text; n.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => n.classList.remove('on'), 5200); }
let strikeAt = 0;
function countThunder() { strikeAt = performance.now(); say('Lightning! Count it… one Mississippi, two Mississippi…'); }

// ---------- worlds
function openWorld(id) {
  const w = worlds.get(id); if (!w) return; current = w; markSeen(id); history.replaceState(null, '', '#' + id);
  $('#hud-title').innerHTML = ''; $('#hud-title').append(w.title, el('small', {}, w.flagship ? 'Song world' : 'Song world · preview'));
  document.body.dataset.world = id; $('#home-btn').hidden = false; sound.setScene(w.preset);
  if (world3d) { world3d.goWorld(id); if (!w.flagship) setTimeout(() => showWorldPanel(w), 600); else { say(w.story); setTimeout(() => showWorldPanel(w, true), 400); } }
  else showWorldPanel(w);
  document.title = w.title + ' · BTP Multiverse | Blake Pierce';
}
function goHome() { current = null; history.replaceState(null, '', location.pathname + location.search); document.body.dataset.world = ''; $('#hud-title').innerHTML = ''; $('#hud-title').append(data.entrance.title, el('small', {}, data.entrance.sub)); $('#home-btn').hidden = true; sound.setScene('town'); world3d?.goTown(); $('#world-panel').close(); document.title = 'BTP Multiverse | Blake Pierce, Missouri Storyteller'; }
$('#home-btn').addEventListener('click', goHome);

function videoEl(v) {
  if (v.type === 'file') return el('video', { controls: true, preload: 'none', playsinline: true, poster: v.poster, src: v.src, title: v.title });
  const b = el('button', { type: 'button', class: 'yt', style: 'background-image:url(https://i.ytimg.com/vi/' + v.id + '/hqdefault.jpg)', 'aria-label': 'Play video: ' + v.title }, el('span', { 'aria-hidden': 'true' }, '▶'));
  b.addEventListener('click', () => b.replaceWith(el('iframe', { src: 'https://www.youtube-nocookie.com/embed/' + v.id + '?autoplay=1&rel=0', title: v.title, allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', allowfullscreen: true, loading: 'lazy' })));
  return b;
}
function showWorldPanel(w, compact = false) {
  const body = $('#world-body'); body.replaceChildren(); $('#world-title').textContent = w.title;
  body.append(el('div', { class: 'wp-head' }, w.cover ? el('img', { src: w.cover, alt: w.title + ' cover art', width: 160, height: 160 }) : el('div', { class: 'noart big' }, '♪'),
    el('div', {}, el('p', { class: 'eyebrow' }, w.tagline), el('p', {}, w.story),
      el('p', { class: 'actions' }, w.apple ? el('a', { class: 'btn', href: w.apple, target: '_blank', rel: 'noopener' }, 'Listen on Apple Music ↗') : el('span', { class: 'todo' }, 'Streaming link coming soon'),
        w.page ? el('a', { class: 'btn ghost', href: w.page }, 'Song page & lyrics') : null))));
  if (!compact && w.apple) body.append(appleEmbed(w.apple, w.title));
  body.append(el('p', { class: 'ai-disclosure' }, DISCLOSURE));
  if (w.flagship && world3d) body.append(el('p', { class: 'hint' }, { cry: 'Tap Malachi to talk. Tap the glowing harmonica to hear it.', 'midnight-rider': 'Tap the truck. He answers with the horn and the lights, never with words.', 'thunder-roll-over-me': 'Tap the sky to call the lightning, then count to the thunder.' }[w.id] || ''));
  if (w.characters?.length) body.append(el('h3', {}, 'Characters'), el('div', { class: 'chars' }, w.characters.map(cid => { const c = data.characters[cid]; return c && el('button', { type: 'button', class: 'char', onclick: () => talk(cid) }, el('img', { src: c.portrait, alt: '', width: 56, height: 56 }), el('span', {}, el('b', {}, c.name), el('small', {}, c.title))); })));
  if (!compact && w.videos?.length) body.append(el('h3', {}, 'Watch'), el('div', { class: 'videos' }, w.videos.map(v => el('figure', {}, videoEl(v), el('figcaption', {}, v.title)))));
  if (compact) body.append(el('button', { type: 'button', class: 'btn ghost', onclick: () => showWorldPanel(w) }, 'Videos & fan note'));
  if (!compact) body.append(noteForm(w));
  openDialog($('#world-panel'));
}

// ---------- dialogue
function talk(cid) {
  const c = data.characters[cid]; if (!c) return; const d = $('#talk'), body = $('#talk-body');
  $('#talk-name').textContent = c.name; $('#talk-sub').textContent = c.title; $('#talk-img').src = c.portrait; $('#talk-img').alt = '';
  $('#talk-note').textContent = c.note || ''; d.dataset.mode = c.mode;
  const show = node => {
    body.replaceChildren();
    if (!node) { body.append(el('p', { class: 'line narration' }, c.mode === 'coming-soon' ? 'Blake is still writing this character’s story. Check back soon.' : 'You step back.')); body.append(el('div', { class: 'choices' }, el('button', { type: 'button', class: 'btn ghost', onclick: () => d.close() }, 'Close'))); return; }
    body.append(el('p', { class: 'line ' + node.kind }, node.text));
    if (node.effect === 'horn') sound.horn(); if (node.effect === 'harmonica') sound.harmonica(); if (node.effect) world3d?.gesture(node.effect);
    if (node.effect === 'lights') world3d?.gesture('lights');
    const ch = el('div', { class: 'choices', role: 'group', 'aria-label': 'What do you do?' }, node.choices.map(choice => el('button', { type: 'button', class: 'btn ghost', onclick: () => { const nx = provider.choose(c, choice); if (!nx) d.close(); else show(nx); } }, choice.label)));
    body.append(ch); ch.querySelector('button')?.focus();
  };
  show(c.mode === 'coming-soon' ? null : provider.start(c)); openDialog(d);
}

// ---------- jukebox (codes generated from data order)
const bank = data.jukebox.bankSize || 12;
const songs = data.jukebox.songs.map((s, i) => ({ ...s, code: String.fromCharCode(65 + Math.floor(i / bank)) + String(i % bank + 1).padStart(2, '0') }));
let credit = false, entry = '';
function buildJukebox() {
  const strips = $('#jb-strips'); strips.replaceChildren();
  const banks = [...new Set(songs.map(s => s.code[0]))];
  $('#jb-letters').replaceChildren(...banks.map(b => el('button', { type: 'button', class: 'key', onclick: () => press(b) }, b)));
  $('#jb-numbers').replaceChildren(...'1234567890'.split('').map(n => el('button', { type: 'button', class: 'key', onclick: () => press(n) }, n)), el('button', { type: 'button', class: 'key wide', onclick: () => { entry = ''; disp(); } }, 'Reset'));
  for (const s of songs) strips.append(el('li', {}, el('button', { type: 'button', class: 'strip', onclick: () => pick(s.code) }, el('b', {}, s.code), el('span', {}, s.title))));
}
function disp(msg) { $('#jb-display').textContent = msg || (credit ? (entry ? 'SELECT  ' + entry.padEnd(3, '_') : 'CREDIT 1 · PICK A SONG') : 'INSERT QUARTER'); }
function press(k) { sound.click(); if (!credit) { disp('INSERT QUARTER FIRST'); return; } if (/[A-Z]/.test(k)) entry = k; else if (entry && entry.length < 3) entry += k; disp(); if (entry.length === 3) pick(entry); }
function pick(code) {
  if (!credit) { disp('INSERT QUARTER FIRST'); $('#jb-coin').focus(); return; }
  const s = songs.find(x => x.code === code); entry = '';
  if (!s) { disp('NO ' + code + ' · TRY AGAIN'); return; }
  credit = false; $('#jukebox').classList.remove('paid'); $('#jukebox').classList.add('spinning'); sound.mech(); setTimeout(() => $('#jukebox').classList.remove('spinning'), 1100);
  disp('NOW PLAYING ' + s.code); $('#jb-now').hidden = false; $('#jb-title').textContent = s.title;
  $('#jb-cover').src = s.cover || '/multiverse/assets/btp-saloon-800.webp'; $('#jb-cover').alt = s.title + (s.cover ? ' album cover' : '');
  const links = $('#jb-links'); links.replaceChildren();
  $('#jb-player').replaceChildren(); if (s.apple) $('#jb-player').append(appleEmbed(s.apple, s.title));
  if (s.audio) links.append(el('audio', { controls: true, src: s.audio, autoplay: true }));
  if (s.apple) links.append(el('a', { class: 'btn', href: s.apple, target: '_blank', rel: 'noopener' }, 'Play on Apple Music ↗')); else if (s.link) links.append(el('a', { class: 'btn', href: s.link, target: '_blank', rel: 'noopener' }, 'Watch the clip ↗'));
  if (s.world && worlds.has(s.world)) links.append(el('button', { type: 'button', class: 'btn ghost', onclick: () => { $('#jukebox-dlg').close(); openWorld(s.world); } }, 'Enter this song’s world'));
  $('#jb-status').textContent = 'Selection ' + s.code + ', ' + s.title + '. Drop in another quarter for another song.';
}
$('#jb-coin').addEventListener('click', () => { sound.init(); sound.coin(); credit = true; entry = ''; $('#jukebox').classList.add('paid'); disp(); $('#jb-status').textContent = 'Quarter in. Pick a letter and number, or tap a title.'; });
function openJukebox() { buildJukebox(); disp(); openDialog($('#jukebox-dlg')); }
$('#open-jukebox').addEventListener('click', openJukebox);

// ---------- library (books, videos, characters)
function openLibrary() {
  const l = $('#library-list'); l.replaceChildren(...data.library.map(b => el('li', {}, el('a', { href: b.href }, b.cover ? el('img', { src: b.cover, alt: '', width: 64, height: 64, loading: 'lazy' }) : null, el('span', {}, el('b', {}, b.title), el('small', {}, b.kind))))));
  const s = $('#library-stream'); s.replaceChildren(el('a', { href: data.streaming.apple, target: '_blank', rel: 'noopener' }, 'Apple Music ↗'), el('a', { href: data.streaming.spotify, target: '_blank', rel: 'noopener' }, 'Spotify ↗'), el('a', { href: data.streaming.youtube, target: '_blank', rel: 'noopener' }, 'YouTube ↗'));
  openDialog($('#library'));
}
$('#open-library').addEventListener('click', openLibrary);
$('#open-atlas').addEventListener('click', () => openDialog($('#atlas')));
$('#atlas').addEventListener('click', e => { if (e.target.closest('.atlas-item')) $('#atlas').close(); });

// ---------- fan notes (same database + RPC as the site's existing note forms)
function noteForm(w) {
  const allowed = data.notes.allowedTopics.includes(w.noteTopic) && !w.noteLabel;
  const f = el('form', { class: 'note', novalidate: true },
    el('h3', {}, 'Send Blake a private note'), el('p', { class: 'small' }, 'Only Blake reads these. Notes are not posted publicly.'),
    el('label', { for: 'n-name' }, 'Your name'), el('input', { id: 'n-name', name: 'sender', maxlength: 80, autocomplete: 'name', required: true }),
    el('label', { for: 'n-msg' }, 'Your note about ' + w.title), el('textarea', { id: 'n-msg', name: 'message', maxlength: 1500, rows: 3, required: true }),
    el('div', { class: 'hp', 'aria-hidden': 'true' }, el('label', {}, 'Company', el('input', { name: 'company', tabindex: '-1', autocomplete: 'off' }))),
    el('button', { class: 'btn', type: 'submit' }, 'Send note'), el('p', { class: 'status', role: 'status' }));
  let attempt, draftKey;
  f.addEventListener('submit', async e => {
    e.preventDefault(); const st = f.querySelector('.status'), btn = f.querySelector('button'); const sender = f.sender.value.trim(); let message = f.message.value.trim();
    if (!sender || !message) { st.textContent = 'Please add your name and a note.'; return; }
    if (!allowed) message = '[Multiverse: ' + (w.noteLabel || w.title) + '] ' + message;
    const k = sender + '\n' + message; if (k !== draftKey) { draftKey = k; attempt = crypto.randomUUID(); }
    btn.disabled = true; st.textContent = 'Sending your note…';
    try {
      const res = await fetch(data.notes.endpoint, { method: 'POST', credentials: 'omit', headers: { apikey: data.notes.publicKey, 'Content-Type': 'application/json' }, body: JSON.stringify({ note_id: attempt, note_topic: w.noteTopic, sender, message, company: f.company.value }) });
      const r = res.ok ? await res.json() : null;
      if (r === 'received') { st.textContent = 'Thanks! Your note was sent to Blake.'; f.message.value = ''; }
      else if (r === 'slow_down') st.textContent = 'Lots of notes came in just now. Give it a little time and try again.';
      else if (r === 'invalid') st.textContent = 'Check your name and note, then try again.';
      else throw 0;
    } catch { st.textContent = 'We couldn’t confirm your note was sent. Your text is still here; please try again.'; }
    btn.disabled = false;
  });
  return f;
}

// ---------- sound controls
function syncSound() { const s = sound.getState(); $('#vol').value = s.volume; $('#sound-btn').setAttribute('aria-pressed', String(!s.muted)); $('#sound-btn').textContent = s.muted ? 'Sound off' : 'Sound on'; }
$('#sound-btn').addEventListener('click', () => { sound.init(); sound.setMuted(!sound.getState().muted); syncSound(); });
$('#vol').addEventListener('input', e => { sound.init(); sound.setVolume(+e.target.value); });
syncSound();
// on-screen walking for touch screens
for (const [id, v] of [['walk-f', 1], ['walk-b', -1]]) { const b = $('#' + id); const on = e => { e.preventDefault(); world3d?.walk(v); }, off = () => world3d?.walk(0); b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('click', () => { if (!world3d) return; world3d.walk(v); setTimeout(() => world3d.walk(0), 350); }); }
document.addEventListener('visibilitychange', () => world3d?.pause(document.hidden));
// prefetch the 3D engine while the visitor reads the entrance
if (!lite) (window.requestIdleCallback || setTimeout)(() => { const l = document.createElement('link'); l.rel = 'modulepreload'; l.href = '/multiverse/vendor/three-0.160.0.module.min.js'; document.head.append(l); });
if (qs.get('autoenter') === '1') enter();
window.__btpmv = { openWorld, openJukebox, talk, openLibrary, goHome, pick: c => { credit = true; pick(c); }, coin: () => $('#jb-coin').click() };
