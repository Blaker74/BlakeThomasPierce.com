// BTP Multiverse sound: WebAudio ambience synthesized in the browser (no audio files except Blake's voice).
let ctx = null, master = null, amb = null, voiceGain = null;
const layers = {};
let volume = Number(localStorage.getItem('btpmv-volume') ?? 0.8), muted = localStorage.getItem('btpmv-muted') === '1';
export function ready() { return !!ctx; }
export function init() {
  if (ctx) { ctx.resume?.(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  ctx = new AC(); master = ctx.createGain(); master.connect(ctx.destination);
  amb = ctx.createGain(); amb.gain.value = 0.5; amb.connect(master);
  voiceGain = ctx.createGain(); voiceGain.gain.value = 1; voiceGain.connect(master);
  apply(); return ctx;
}
function apply() { if (master) master.gain.setTargetAtTime(muted ? 0 : volume, ctx.currentTime, 0.05); }
export function setVolume(v) { volume = v; localStorage.setItem('btpmv-volume', v); apply(); }
export function setMuted(m) { muted = m; localStorage.setItem('btpmv-muted', m ? '1' : '0'); apply(); }
export function getState() { return { volume, muted }; }
export function attachVoice(el) { // routes <audio> through WebAudio so volume works on iOS too
  if (!ctx || el._routed) return; try { ctx.createMediaElementSource(el).connect(voiceGain); el._routed = true; } catch {}
}
function noiseBuf(kind = 'white', secs = 3) {
  const len = ctx.sampleRate * secs, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0); let last = 0;
  for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; if (kind === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w; }
  return b;
}
function loopNoise(kind, type, freq, q, gain) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf(kind); s.loop = true;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); g.gain.value = 0; s.connect(f).connect(g).connect(amb); s.start();
  return { g, f, target: gain, stop() { try { s.stop(); } catch {} } };
}
const timers = [];
function every(fn, min, max) { let alive = true; const t = () => { if (!alive) return; fn(); timers.push(setTimeout(t, min + Math.random() * (max - min))); }; timers.push(setTimeout(t, min)); return () => alive = false; }
let stops = [];
// Each preset is a mix of synthesized layers.
const MIX = {
  town: { wind: 0.35, rain: 0.08, crickets: true, horses: true },
  rain: { wind: 0.3, rain: 0.5, thunder: true },
  sorrow: { wind: 0.25, rumble: 0.35, embers: true },
  'night-highway': { engine: 0.4, wind: 0.25, crickets: true },
  thunderstorm: { wind: 0.5, rain: 0.7, thunder: true },
  'highway-day': { engine: 0.3, wind: 0.4 },
  'bonfire-rain': { rain: 0.55, embers: true, wind: 0.2 },
  river: { water: 0.4, wind: 0.2, crickets: true },
  rodeo: { crowd: 0.3, wind: 0.15, crickets: true },
  'coal-dusk': { wind: 0.4 },
  'moon-creek': { water: 0.35, crickets: true },
  'dusk-field': { wind: 0.4, crickets: true },
  hometown: { wind: 0.3, crickets: true },
  'dance-hall': { crowd: 0.25 },
};
export function setScene(preset) {
  if (!ctx) return;
  stops.forEach(s => s()); stops = []; timers.splice(0).forEach(clearTimeout);
  for (const k in layers) { const l = layers[k]; l.g.gain.setTargetAtTime(0, ctx.currentTime, 0.6); }
  const m = MIX[preset] || MIX.town;
  const want = (name, mk, gain) => { if (!gain) return; layers[name] ||= mk(); layers[name].g.gain.setTargetAtTime(gain, ctx.currentTime, 0.8); };
  want('wind', () => loopNoise('brown', 'lowpass', 500, 0.5), m.wind);
  want('rain', () => loopNoise('white', 'bandpass', 2600, 0.4), m.rain && m.rain * 0.35);
  want('rumble', () => loopNoise('brown', 'lowpass', 120, 1), m.rumble);
  want('engine', () => loopNoise('brown', 'lowpass', 90, 4), m.engine);
  want('water', () => loopNoise('brown', 'bandpass', 380, 0.8), m.water);
  want('crowd', () => loopNoise('white', 'bandpass', 900, 0.3), m.crowd && m.crowd * 0.25);
  if (m.crickets) stops.push(every(cricket, 400, 1800));
  if (m.thunder) stops.push(every(() => thunder(0.4 + Math.random() * 0.6, 0), 6000, 16000));
  if (m.embers) stops.push(every(crackle, 80, 600));
  if (m.horses) stops.push(every(hoof, 9000, 20000));
}
function env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
function cricket() { const t = ctx.currentTime, f = 4200 + Math.random() * 600; for (let i = 0; i < 3; i++) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; env(g, t + i * 0.07, 0.01, 0.012, 0.04); o.connect(g).connect(amb); o.start(t + i * 0.07); o.stop(t + i * 0.07 + 0.08); } }
function crackle() { const t = ctx.currentTime, s = ctx.createBufferSource(); s.buffer = noiseBuf('white', 0.05); const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1800; const g = ctx.createGain(); env(g, t, 0.002, 0.08 * Math.random(), 0.03); s.connect(f).connect(g).connect(amb); s.start(t); }
function hoof() { const t = ctx.currentTime; for (let i = 0; i < 4; i++) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 140 + Math.random() * 40; env(g, t + i * 0.18 + (i % 2) * 0.05, 0.003, 0.05, 0.06); o.connect(g).connect(amb); o.start(t + i * 0.2); o.stop(t + i * 0.2 + 0.2); } }
export function thunder(power = 1, delay = 0) {
  if (!ctx) return; const t = ctx.currentTime + delay, s = ctx.createBufferSource(); s.buffer = noiseBuf('brown', 5);
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(80, t + 4);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(1.4 * power, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + 4.5);
  s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + 5);
}
export function horn(blasts = [0.35, 0.35, 1.1]) {
  if (!ctx) return; let t = ctx.currentTime + 0.05;
  for (const len of blasts) { const g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1400; g.connect(master);
    for (const hz of [185, 233, 311]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz; o.connect(f); o.start(t); o.stop(t + len + 0.05); }
    f.connect(g); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.18, t + 0.04); g.gain.setValueAtTime(0.18, t + len - 0.05); g.gain.linearRampToValueAtTime(0.0001, t + len); t += len + 0.22; }
}
export function harmonica() { // a short, bent blues phrase on a reedy synth voice
  if (!ctx) return; const notes = [[392, 0.5], [466, 0.35], [440, 0.25], [392, 0.6], [349, 0.4], [392, 1.4]]; let t = ctx.currentTime + 0.05;
  const out = ctx.createGain(); out.gain.value = 0.16; out.connect(master);
  for (const [hz, len] of notes) {
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(), vib = ctx.createOscillator(), vg = ctx.createGain();
    o.type = 'sawtooth'; o2.type = 'square'; o2.detune.value = 7; f.type = 'bandpass'; f.frequency.value = hz * 3; f.Q.value = 1.4;
    o.frequency.setValueAtTime(hz * 0.94, t); o.frequency.linearRampToValueAtTime(hz, t + 0.12); o2.frequency.setValueAtTime(hz * 0.94, t); o2.frequency.linearRampToValueAtTime(hz, t + 0.12);
    vib.frequency.value = 5.5; vg.gain.value = hz * 0.012; vib.connect(vg); vg.connect(o.frequency); vg.connect(o2.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.9, t + 0.06); g.gain.setValueAtTime(0.8, t + len * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + len);
    o.connect(f); o2.connect(f); f.connect(g).connect(out); [o, o2, vib].forEach(x => { x.start(t); x.stop(t + len + 0.05); }); t += len;
  }
}
export function coin() { if (!ctx) return; const t = ctx.currentTime; [2637, 3520, 2960].forEach((hz, i) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = hz; env(g, t + i * 0.09, 0.003, 0.08, 0.25); o.connect(g).connect(master); o.start(t + i * 0.09); o.stop(t + i * 0.09 + 0.3); }); }
export function mech() { if (!ctx) return; const t = ctx.currentTime, s = ctx.createBufferSource(); s.buffer = noiseBuf('white', 1); const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 3; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.12, t + 0.1); g.gain.linearRampToValueAtTime(0.0001, t + 0.9); s.connect(f).connect(g).connect(master); s.start(t); click(t + 0.95); }
export function click(at) { if (!ctx) return; const t = at ?? ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'square'; o.frequency.value = 900; env(g, t, 0.001, 0.06, 0.03); o.connect(g).connect(master); o.start(t); o.stop(t + 0.05); }
