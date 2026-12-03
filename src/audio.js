// Sound: real CC0 field/foley recordings from freesound.org (assets/sfx, see CREDITS.md) through a tunnel convolution reverb.
// Small WebAudio synth fallbacks remain only for UI beeps and if a sample fails to load. No voice/TTS.
import { settings } from './save.js';
export const AU = { ctx: null, master: null, sfx: null, amb: null, radio: null, verb: null, ready: false, listenerX: 0, listenerY: 0 };
let noiseBuf = null, brownBuf = null;
function makeNoise(ctx, sec, brown) {
  const b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate); const d = b.getChannelData(0); let last = 0;
  for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w; }
  return b;
}
function makeImpulse(ctx, sec, decay) { // long concrete-tunnel reverb with early slap echoes
  const len = ctx.sampleRate * sec, b = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch);
    for (let i = 0; i < len; i++) { const t = i / len; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, decay) * (0.6 + 0.4 * Math.sin(i * 0.0007 + ch)); }
    for (const [ms, g] of [[38, .5], [71, .35], [133, .3], [210, .22], [330, .15]]) { const k = Math.floor(ctx.sampleRate * (ms + ch * 7) / 1000); for (let j = 0; j < 300; j++) d[k + j] += (Math.random() * 2 - 1) * g * (1 - j / 300); }
  }
  return b;
}
// ---- iOS/Safari unlock -------------------------------------------------------------------------------------
// 1) Web Audio is muted by the iPhone ring/silent switch unless the page is in a 'playback' audio session: we start a silent
//    looping <audio> element and (iOS 17+) set navigator.audioSession.type = 'playback'.
// 2) The context must be created/resumed INSIDE a real gesture (touchend / pointerup / click). We try on every gesture until it runs
//    and again whenever iOS interrupts it (phone call, tab switch, lock screen).
let silentEl = null;
function silentWav() { const n = 800, sr = 8000, b = new ArrayBuffer(44 + n * 2), v = new DataView(b); const W = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
  W(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); W(8, 'WAVE'); W(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); W(36, 'data'); v.setUint32(40, n * 2, true);
  return URL.createObjectURL(new Blob([b], { type: 'audio/wav' })); }
function playbackSession() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
  try { if (!silentEl) { silentEl = new Audio(silentWav()); silentEl.loop = true; silentEl.preload = 'auto'; silentEl.setAttribute('playsinline', ''); silentEl.setAttribute('webkit-playsinline', ''); }
    if (silentEl.paused) { const pr = silentEl.play(); if (pr && pr.catch) pr.catch(() => {}); } } catch (e) {}
}
export function audioState() { return AU.ctx ? AU.ctx.state : 'none'; }
function kick() { const ctx = AU.ctx; if (!ctx) return; try { const r = ctx.resume(); if (r && r.catch) r.catch(() => {}); const b = ctx.createBuffer(1, 1, 22050), s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start(0); } catch (e) {} }
export function initAudio() {
  playbackSession();
  if (AU.ctx) { if (AU.ctx.state !== 'running') kick(); return; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  const ctx = AU.ctx = new C(); ctx.onstatechange = () => { if (ctx.state !== 'running' && AU.unlocked) AU.unlocked = false; else if (ctx.state === 'running') AU.unlocked = true; }; kick();
  AU.master = ctx.createGain(); AU.master.connect(ctx.destination);
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(AU.master);
  AU.sfx = ctx.createGain(); AU.amb = ctx.createGain(); AU.radio = ctx.createGain();
  AU.sfx.connect(comp); AU.amb.connect(comp); AU.radio.connect(comp);
  AU.verb = ctx.createConvolver(); AU.verb.buffer = makeImpulse(ctx, 3.2, 2.6);
  const vg = ctx.createGain(); vg.gain.value = 0.55; AU.verb.connect(vg); vg.connect(comp);
  noiseBuf = makeNoise(ctx, 2, false); brownBuf = makeNoise(ctx, 4, true);
  applyVolumes(); AU.ready = true; loadSamples().then(startAmbience);
}
export function applyVolumes() {
  if (!AU.ctx) return; const t = AU.ctx.currentTime;
  AU.master.gain.setTargetAtTime(settings.master, t, 0.05); AU.sfx.gain.setTargetAtTime(settings.sfx, t, 0.05);
  AU.amb.gain.setTargetAtTime(settings.amb, t, 0.05); AU.radio.gain.setTargetAtTime(settings.radio, t, 0.05);
}
const now = () => AU.ctx.currentTime;
// distance attenuation + stereo pan relative to the listener (player)
function spatial(x, y, dest, wet = 0.35) {
  const ctx = AU.ctx; const g = ctx.createGain(); const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  let gain = 1, pan = 0, air = 16000;
  if (x !== undefined && x !== null) { const dx = x - AU.listenerX, dy = (y ?? AU.listenerY) - AU.listenerY; const d = Math.hypot(dx, dy); gain = 1 / (1 + d * d * 0.012); pan = Math.max(-0.94, Math.min(0.94, Math.tanh(dx / 5))); air = Math.max(1800, 16000 / (1 + d * 0.16)); }
  g.gain.value = gain; let head = g; if (air < 15500) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = air; f.Q.value = 0.5; g.connect(f); head = f; }
  if (p) { p.pan.value = pan; head.connect(p); p.connect(dest); } else head.connect(dest);
  if (wet > 0) { const s = ctx.createGain(); s.gain.value = wet * Math.min(1, gain * 1.6 + 0.15); g.connect(s); s.connect(AU.verb); }
  return g;
}
function noiseSrc(brown = false, loop = false) { const s = AU.ctx.createBufferSource(); s.buffer = brown ? brownBuf : noiseBuf; s.loop = loop; if (!loop) s.loopStart = 0; return s; }
function env(g, t, a, peak, d, sus = 0.0001) { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(sus, t + a + d); }
function filt(type, f, q = 1) { const b = AU.ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }
function osc(type, f) { const o = AU.ctx.createOscillator(); o.type = type; o.frequency.value = f; return o; }

// ---------- one-shots ----------
export const SFX = {
  gun(kind, x, y) {
    if (!AU.ready) return; const t = now(); const out = spatial(x, y, AU.sfx, kind === 'shotgun' ? 0.9 : 0.75);
    const P = { pistol: [0.9, 1800, 0.16, 150], shotgun: [1.3, 900, 0.32, 95], carbine: [1.0, 2200, 0.14, 130], revolver: [1.15, 1300, 0.2, 110] }[kind] || [1, 1500, 0.2, 120];
    const n = noiseSrc(); const nf = filt('lowpass', P[1] * 3, 0.7); const ng = AU.ctx.createGain(); env(ng, t, 0.001, P[0], P[2]);
    n.connect(nf); nf.connect(ng); ng.connect(out); n.start(t, Math.random()); n.stop(t + P[2] + 0.1);
    const crack = noiseSrc(); const cf = filt('highpass', 2500); const cg = AU.ctx.createGain(); env(cg, t, 0.0005, P[0] * 0.7, 0.03); crack.connect(cf); cf.connect(cg); cg.connect(out); crack.start(t, Math.random()); crack.stop(t + 0.06);
    const o = osc('sine', P[3]); const og = AU.ctx.createGain(); env(og, t, 0.002, P[0] * 1.1, P[2] * 1.2); o.frequency.exponentialRampToValueAtTime(32, t + P[2]); o.connect(og); og.connect(out); o.start(t); o.stop(t + P[2] + 0.2);
    // tail rumble through the tunnel
    const r = noiseSrc(true); const rf = filt('lowpass', 260); const rg = AU.ctx.createGain(); env(rg, t + 0.02, 0.05, P[0] * 0.5, 1.6); r.connect(rf); rf.connect(rg); rg.connect(out); r.start(t, Math.random() * 2); r.stop(t + 2);
  },
  dry(x, y) { this.click(x, y, 3200, 0.25); },
  click(x, y, f = 2400, v = 0.3, dur = 0.025) { if (!AU.ready) return; const t = now(); const out = spatial(x, y, AU.sfx, 0.2); const n = noiseSrc(); const bf = filt('bandpass', f, 3); const g = AU.ctx.createGain(); env(g, t, 0.001, v, dur); n.connect(bf); bf.connect(g); g.connect(out); n.start(t, Math.random()); n.stop(t + dur + 0.05); },
  magOut(x, y) { this.click(x, y, 1500, 0.35, 0.05); setTimeout(() => this.click(x, y, 900, 0.2, 0.08), 90); },
  magIn(x, y) { this.click(x, y, 1100, 0.45, 0.04); setTimeout(() => this.click(x, y, 2600, 0.35, 0.02), 50); },
  slide(x, y) { this.click(x, y, 1900, 0.4, 0.05); setTimeout(() => this.click(x, y, 3100, 0.45, 0.03), 120); },
  pump(x, y) { this.click(x, y, 800, 0.5, 0.07); setTimeout(() => this.click(x, y, 1300, 0.55, 0.05), 170); },
  shellIn(x, y) { this.click(x, y, 1700, 0.35, 0.04); setTimeout(() => this.click(x, y, 700, 0.25, 0.05), 60); },
  casing(x, y, water) { if (!AU.ready) return; if (water) return this.drop(x, y, 0.15); const t = now(); const out = spatial(x, y, AU.sfx, 0.25); for (let i = 0; i < 3; i++) { const o = osc('sine', 4200 + Math.random() * 1800); const g = AU.ctx.createGain(); env(g, t + i * 0.07 * (1 + Math.random()), 0.001, 0.07 / (i + 1), 0.06); o.connect(g); g.connect(out); o.start(t + i * 0.08); o.stop(t + i * 0.08 + 0.15); } },
  step(x, y, surf, run) {
    if (!AU.ready) return; const t = now(); const out = spatial(x, y, AU.sfx, 0.3); const v = run ? 0.32 : 0.2;
    if (surf === 'water' || surf === 'deep') { const n = noiseSrc(); const f = filt('bandpass', 700, 0.9); f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(1800 + Math.random() * 600, t + 0.12); const g = AU.ctx.createGain(); env(g, t, 0.02, v * (surf === 'deep' ? 2.2 : 1.6), 0.28); n.connect(f); f.connect(g); g.connect(out); n.start(t, Math.random()); n.stop(t + 0.4); return; }
    const f0 = surf === 'metal' ? 2100 : surf === 'gravel' ? 1300 : 900; const n = noiseSrc(); const f = filt(surf === 'gravel' ? 'highpass' : 'bandpass', f0, surf === 'metal' ? 6 : 1.2); const g = AU.ctx.createGain(); env(g, t, 0.002, v, surf === 'gravel' ? 0.09 : 0.05); n.connect(f); f.connect(g); g.connect(out); n.start(t, Math.random()); n.stop(t + 0.15);
    if (surf === 'metal') { const o = osc('triangle', 320 + Math.random() * 80); const og = AU.ctx.createGain(); env(og, t, 0.002, v * 0.25, 0.18); o.connect(og); og.connect(out); o.start(t); o.stop(t + 0.25); }
  },
  splash(x, y, size = 1) { if (!AU.ready) return; const t = now(); const out = spatial(x, y, AU.sfx, 0.5); const n = noiseSrc(); const f = filt('bandpass', 900, 0.7); f.frequency.exponentialRampToValueAtTime(2600, t + 0.15); const g = AU.ctx.createGain(); env(g, t, 0.005, 0.5 * size, 0.35 * size + 0.1); n.connect(f); f.connect(g); g.connect(out); n.start(t, Math.random()); n.stop(t + 0.8); },
  drop(x, y, v = 0.12) { if (!AU.ready) return; const t = now(); const out = spatial(x, y, AU.sfx, 0.9); const o = osc('sine', 900 + Math.random() * 900); const g = AU.ctx.createGain(); o.frequency.exponentialRampToValueAtTime(1800 + Math.random() * 1500, t + 0.04); env(g, t, 0.002, v, 0.09); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.15); },
  impact(x, y, mat) { if (!AU.ready) return; if (mat === 'water') return this.splash(x, y, 0.35); if (mat === 'flesh') return this.flesh(x, y); this.click(x, y, mat === 'metal' ? 3800 : 1800, 0.35, mat === 'metal' ? 0.12 : 0.04); },
  flesh(x, y) { if (!AU.ready) return; const t = now(); const out = spatial(x, y, AU.sfx, 0.3); const n = noiseSrc(); const f = filt('lowpass', 700, 2); const g = AU.ctx.createGain(); env(g, t, 0.003, 0.6, 0.12); n.connect(f); f.connect(g); g.connect(out); n.start(t, Math.random()); n.stop(t + 0.2); },
  hurt() { if (!AU.ready) return; const t = now(); const out = spatial(null, null, AU.sfx, 0.1); const n = noiseSrc(); const f = filt('lowpass', 500); const g = AU.ctx.createGain(); env(g, t, 0.005, 0.7, 0.25); n.connect(f); f.connect(g); g.connect(out); n.start(t, Math.random()); n.stop(t + 0.3); },
  // creatures: formant-filtered noise and detuned saws
  creature(kind, x, y, mood = 'idle') {
    if (!AU.ready) return; const t = now(); const out = spatial(x, y, AU.sfx, 0.85);
    if (kind === 'crawler') { // rapid chitter clicks + breathy hiss
      const n = mood === 'attack' ? 22 : 9; for (let i = 0; i < n; i++) { const tt = t + i * (0.025 + Math.random() * 0.03); const s = noiseSrc(); const f = filt('bandpass', 2600 + Math.random() * 2400, 8); const g = AU.ctx.createGain(); env(g, tt, 0.001, mood === 'attack' ? 0.5 : 0.25, 0.015); s.connect(f); f.connect(g); g.connect(out); s.start(tt, Math.random()); s.stop(tt + 0.05); }
      if (mood === 'attack') { const o = osc('sawtooth', 900); const f = filt('bandpass', 2200, 4); const g = AU.ctx.createGain(); o.frequency.exponentialRampToValueAtTime(1500, t + 0.5); env(g, t, 0.02, 0.35, 0.6); o.connect(f); f.connect(g); g.connect(out); o.start(t); o.stop(t + 0.8); }
      return;
    }
    const base = kind === 'brute' ? 48 : 95; const len = mood === 'attack' ? 0.9 : mood === 'pain' ? 0.45 : 1.6;
    const o1 = osc('sawtooth', base), o2 = osc('sawtooth', base * 1.013); const n = noiseSrc(); const nf = filt('bandpass', kind === 'brute' ? 300 : 700, 1.2);
    const f1 = filt('bandpass', kind === 'brute' ? 380 : 620, 5), f2 = filt('bandpass', kind === 'brute' ? 900 : 1500, 6);
    const g = AU.ctx.createGain(); env(g, t, mood === 'attack' ? 0.03 : 0.25, mood === 'attack' ? 0.9 : 0.45, len);
    const lfo = osc('sine', kind === 'lurker' ? 13 : 5); const lg = AU.ctx.createGain(); lg.gain.value = base * 0.18; lfo.connect(lg); lg.connect(o1.frequency); lg.connect(o2.frequency);
    if (mood === 'attack') { o1.frequency.exponentialRampToValueAtTime(base * 2.6, t + 0.25); o2.frequency.exponentialRampToValueAtTime(base * 2.5, t + 0.25); }
    for (const o of [o1, o2]) { o.connect(f1); o.connect(f2); } n.connect(nf); nf.connect(g); f1.connect(g); f2.connect(g); g.connect(out);
    if (kind === 'lurker') { const bub = noiseSrc(); const bf = filt('lowpass', 400, 8); const bl = osc('square', 9); const bg = AU.ctx.createGain(); bg.gain.value = 0; const blg = AU.ctx.createGain(); blg.gain.value = 0.25; bl.connect(blg); blg.connect(bg.gain); bub.connect(bf); bf.connect(bg); bg.connect(g); bub.start(t); bl.start(t); bub.stop(t + len + 0.4); bl.stop(t + len + 0.4); }
    for (const s of [o1, o2, n, lfo]) { s.start(t); s.stop(t + len + 0.5); }
  },
  thud(x, y, v = 0.6) { if (!AU.ready) return; const t = now(); const out = spatial(x, y, AU.sfx, 0.6); const o = osc('sine', 70); const g = AU.ctx.createGain(); o.frequency.exponentialRampToValueAtTime(30, t + 0.3); env(g, t, 0.005, v, 0.4); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.5); },
  metalDoor(x, y) { if (!AU.ready) return; const t = now(); const out = spatial(x, y, AU.sfx, 0.8); const o = osc('sawtooth', 110); const f = filt('bandpass', 600, 3); const g = AU.ctx.createGain(); o.frequency.linearRampToValueAtTime(140, t + 1.2); env(g, t, 0.2, 0.25, 1.4); o.connect(f); f.connect(g); g.connect(out); o.start(t); o.stop(t + 1.8); setTimeout(() => this.thud(x, y, 0.7), 1300); },
  lever(x, y) { this.click(x, y, 600, 0.6, 0.12); setTimeout(() => this.thud(x, y, 0.4), 150); },
  pickup() { this.click(null, null, 2000, 0.25, 0.04); setTimeout(() => this.click(null, null, 1200, 0.2, 0.05), 70); },
  flareIgnite(x, y) { if (!AU.ready) return; const t = now(); const out = spatial(x, y, AU.sfx, 0.4); const n = noiseSrc(); const f = filt('highpass', 1500); const g = AU.ctx.createGain(); env(g, t, 0.01, 0.6, 0.5, 0.05); g.gain.setTargetAtTime(0.0001, t + 1, 0.6); n.connect(f); f.connect(g); g.connect(out); n.loop = true; n.start(t); n.stop(t + 3); },
  heartbeat() { if (!AU.ready) return; const t = now(); for (const dt of [0, 0.22]) { const o = osc('sine', 52); const g = AU.ctx.createGain(); env(g, t + dt, 0.01, 0.45, 0.16); o.connect(g); g.connect(AU.sfx); o.start(t + dt); o.stop(t + dt + 0.25); } },
  stinger() { if (!AU.ready) return; const t = now(); const out = spatial(null, null, AU.sfx, 0.9); for (const f of [61, 87, 92.5, 123]) { const o = osc('sawtooth', f); const fl = filt('lowpass', 900); const g = AU.ctx.createGain(); env(g, t, 0.01, 0.16, 2.4); fl.frequency.exponentialRampToValueAtTime(200, t + 2); o.connect(fl); fl.connect(g); g.connect(out); o.start(t); o.stop(t + 2.6); } },
  surge() { if (!AU.ready) return; const t = now(); const n = noiseSrc(true, true); const f = filt('lowpass', 180); const g = AU.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(1.2, t + 3); g.gain.setTargetAtTime(0.0001, t + 30, 3); n.connect(f); f.connect(g); g.connect(AU.amb); n.start(t); n.stop(t + 45); },
};

// ---------- radio (squelch / static / beeps) ----------
let staticNode = null;
export const RADIO = {
  open() { if (!AU.ready) return; const t = now(); const n = noiseSrc(); const f = filt('bandpass', 2400, 0.8); const g = AU.ctx.createGain(); env(g, t, 0.003, 0.5, 0.12); n.connect(f); f.connect(g); g.connect(AU.radio); n.start(t, Math.random()); n.stop(t + 0.2);
    const b = osc('square', 1450); const bg = AU.ctx.createGain(); bg.gain.setValueAtTime(0, t + 0.13); bg.gain.setValueAtTime(0.06, t + 0.14); bg.gain.setValueAtTime(0, t + 0.24); const bf = filt('bandpass', 1500, 2); b.connect(bf); bf.connect(bg); bg.connect(AU.radio); b.start(t); b.stop(t + 0.3);
    this.staticOn(); },
  staticOn() { if (!AU.ready || staticNode) return; const n = noiseSrc(false, true); const f = filt('bandpass', 1800, 0.6); const g = AU.ctx.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(0.045, now(), 0.05); const l = osc('sine', 0.7); const lg = AU.ctx.createGain(); lg.gain.value = 0.02; l.connect(lg); lg.connect(g.gain); n.connect(f); f.connect(g); g.connect(AU.radio); n.start(); l.start(); staticNode = { n, g, l }; },
  blip() { if (!AU.ready) return; const t = now(); const o = osc('square', 700 + Math.random() * 500); const f = filt('bandpass', 1200, 3); const g = AU.ctx.createGain(); env(g, t, 0.002, 0.018, 0.02); o.connect(f); f.connect(g); g.connect(AU.radio); o.start(t); o.stop(t + 0.04); },
  close() { if (!AU.ready) return; const t = now(); const n = noiseSrc(); const f = filt('bandpass', 3000, 0.7); const g = AU.ctx.createGain(); env(g, t, 0.002, 0.65, 0.22); n.connect(f); f.connect(g); g.connect(AU.radio); n.start(t, Math.random()); n.stop(t + 0.3);
    for (const [dt, fr] of [[0.05, 1200], [0.16, 900]]) { const b = osc('sine', fr); const bg = AU.ctx.createGain(); env(bg, t + dt, 0.003, 0.05, 0.07); b.connect(bg); bg.connect(AU.radio); b.start(t + dt); b.stop(t + dt + 0.12); }
    if (staticNode) { const s = staticNode; staticNode = null; s.g.gain.setTargetAtTime(0, t, 0.04); setTimeout(() => { try { s.n.stop(); s.l.stop(); } catch { } }, 400); } },
};


// ---------- recorded samples ----------
// Real recordings only (see CREDITS.md). mc_* = MyChief's pack (Free Firearm Sound Library, Mike Koenig, zer0_sol, pauliuw,
// Michel Baradari, Little Robot Sound Factory, qubodup, Yo Frankie!, Fantozzi, Peludo, Gravity Sound, Philt3r, Couch-scratching-cats);
// fs_* and the plain keys = freesound.org CC0 recordings. Outdoor gun recordings get the tunnel convolution reverb (wet send).
// ---------- per-monster voice sets (all real recordings; see CREDITS.md) ----------
// Each monster type has its own idle / approach / attack set (+ cadence and pitch) so the player can tell what is coming and from which side.
//   lurker  = drowned swimmer : bubbling, gurgling breath, splashing wade      stalker = gaunt     : zombie moans, dragging shuffle
//   crawler = ceiling crawler : tongue-clicks, chitter, high screech           spitter = spider    : insect chitter, hiss
//   brute   = brute     : deep growls, heavy stomp
const V = (k, o = {}) => ({ k, ...o });
const VOICES = {
  lurker: { idle: [V('mx_bubbling', { vol: 1.14, rate: 0.82, lp: 2200, dur: 2.4, wet: 1 }), V('mc_growl01', { vol: 0.55, rate: 0.74, lp: 1500, dur: 2.2, wet: 1 })],
    approach: [V('mx_bubbling', { vol: 1.16, rate: 0.7, lp: 1800, dur: 0.9, wet: 1 }), V('mc_wade1', { vol: 0.9, rate: 0.8, dur: 0.6, wet: 0.8 })], every: 1.5,
    attack: [V('mc_attack01', { vol: 0.9, rate: 0.82, lp: 3200 }), V('mc_attack02', { vol: 0.9, rate: 0.82, lp: 3200 })] },
  stalker: { idle: [V('mx_zmoan', { vol: 1.16, rate: 0.92, dur: 3.2 }), V('mx_zgroan', { vol: 1.13, rate: 0.9, dur: 3.4 }), V('mx_zgroan2', { vol: 1.67, rate: 0.85, dur: 2.4 })],
    approach: [V('mx_drag', { vol: 1.17, rate: 0.95, dur: 1.1, slice: true }), V('mx_zgroan', { vol: 0.97, rate: 0.78, dur: 1.6 })], every: 1.35,
    attack: [V('mc_attack03', { vol: 0.9, rate: 0.9 }), V('mc_attack04', { vol: 0.9, rate: 0.9 }), V('snarl', { vol: 0.8, rate: 0.85 })] },
  crawler: { idle: [V('mx_clicks', { vol: 1.67, rate: 1.05, dur: 1.4, slice: true, hp: 500 }), V('mx_alienclick', { vol: 2.42, rate: 1.1, dur: 0.9 })],
    approach: [V('mx_alienclick', { vol: 1.98, rate: 1.25, dur: 0.7 }), V('mx_chitter', { vol: 1.23, rate: 0.85, dur: 0.8, slice: true })], every: 0.7,
    attack: [V('fs_screech', { vol: 0.9, rate: 1.1, hp: 400 }), V('mc_screech2', { vol: 0.9, rate: 1.2, hp: 400 })] },
  spitter: { idle: [V('mx_insect', { vol: 2.21, rate: 1.05, dur: 1.2, slice: true, hp: 600 }), V('mx_insect2', { vol: 1.18, rate: 0.9, dur: 0.4 })],
    approach: [V('mx_chitter', { vol: 1.23, rate: 1.4, dur: 0.5, slice: true, hp: 600 }), V('mx_insect2', { vol: 1.1, rate: 1.15, dur: 0.3 })], every: 0.55,
    attack: [V('mx_hiss', { vol: 1.53, rate: 1.0, dur: 1.3, slice: true }), V('mx_insect', { vol: 2.44, rate: 1.3, dur: 0.9, slice: true })] },

  // water crawler (armoured, fast, lives in the flood): wet clicks + a hissing screech; bullets only ring off its plates
  wcrawler: { idle: [V('mx_clicks', { vol: 1.3, rate: 0.78, dur: 1.4, slice: true, hp: 300, lp: 3500, wet: 1 }), V('mx_bubbling', { vol: 0.9, rate: 1.1, lp: 3000, dur: 1.2, wet: 1 })],
    approach: [V('mx_chitter', { vol: 1.3, rate: 0.7, dur: 0.7, slice: true, lp: 4200 }), V('mc_splashs01', { vol: 0.7, rate: 1.1, dur: 0.6, wet: 0.8 })], every: 0.4,
    attack: [V('fs_screech', { vol: 0.9, rate: 0.82, hp: 300 }), V('mc_screech2', { vol: 0.9, rate: 0.9, hp: 300 })] },
  // tall main monster: MyChief's recorded set (breathing, growl, heavy footsteps, roars, distant calls) — see CREDITS.md
  titan: { idle: [V('mm_breath_01', { vol: 0.7, dur: 5, wet: 1 }), V('mm_breath_02', { vol: 0.7, dur: 4, wet: 1 }), V('mm_breath_03', { vol: 0.75, dur: 3.2, wet: 1 }), V('mm_growl_idle', { vol: 0.6, dur: 6, wet: 1 })],
    approach: [V('mm_breath_loop', { vol: 0.65, dur: 2.6, wet: 1 }), V('mm_breath_02', { vol: 0.6, dur: 2.4, wet: 1 })], every: 2.8,
    attack: [V('mm_attack_01', { vol: 0.9 }), V('mm_attack_02', { vol: 0.9 })], roar: [V('mm_roar_01', { vol: 0.8, wet: 1 }), V('mm_roar_02', { vol: 0.85, wet: 1 })] },
  brute: { idle: [V('mx_dgrowl3', { vol: 1.18, rate: 0.82, dur: 2.8, slice: true, lp: 2200 }), V('mx_dgrowl1', { vol: 0.93, rate: 0.7, dur: 2.0, lp: 2000 })],
    approach: [V('mx_dgrowl3', { vol: 0.97, rate: 0.7, dur: 1.8, slice: true, lp: 1600 }), V('stomp', { vol: 0.55, rate: 0.62, dur: 0.7, lp: 800 })], every: 1.9,
    attack: [V('roar', { vol: 0.9, rate: 0.72, lp: 2600 }), V('roar_attack', { vol: 0.9, rate: 0.7, lp: 2600 }), V('mx_dgrowl2', { vol: 1.11, rate: 0.72, lp: 2400 })] },
};
const VOICE_KEYS = [...new Set([...Object.values(VOICES).flatMap((v) => [...v.idle, ...v.approach, ...v.attack].map((o) => o.k)), 'mx_rico1', 'mx_rico2', 'mx_rico3', 'mx_clang', 'mm_call_distant_01', 'mm_call_distant_02', 'mm_call_distant_03', 'mm_step_concrete_01', 'mm_step_concrete_02', 'mm_step_concrete_03', 'mm_step_concrete_04', 'mm_step_water_01', 'mm_step_water_02', ...Object.values(VOICES).flatMap((v) => (v.roar || []).map((o) => o.k))])];
const POOL = {
  pistol: ['mc_pistol01', 'mc_pistol02', 'mc_pistol03'], rifle: ['ffsl_mosin1', 'ffsl_mosin2', 'ffsl_mosin3', 'ffsl_mosin4'], steel: ['ffsl_bersa1', 'ffsl_bersa2', 'ffsl_bersa3'], ar: ['ffsl_ar1', 'ffsl_ar2', 'ffsl_ar3', 'ffsl_ar4'], shotgun: ['mc_shotgun01', 'mc_shotgun02', 'mc_shotgun03', 'mc_shotgun04'],
  magOut: ['mc_magout1', 'mc_magout2'], magIn: ['mc_magin1', 'mc_magin2'], slide: ['mc_slide2'], pump: ['mc_pump1'], shellIn: ['mc_shellin02', 'mc_shellin03', 'mc_shellin01'],
  brass: ['fs_brass1', 'fs_brass2', 'fs_brass3'], shell: ['fs_shells', 'shell_drop'],
  growl: ['mc_growl01', 'mc_growl02', 'mc_growl03', 'mc_growl04', 'snarl', 'snarl2'], attack: ['mc_attack01', 'mc_attack02', 'mc_attack03', 'roar_attack'],
  hit: ['mc_hit01', 'mc_hit02', 'mc_hit03', 'bite'], death: ['mc_death01', 'mc_death02', 'mc_death03', 'mc_death04'],
  screech: ['fs_screech', 'scream', 'mc_screech2'], roar: ['roar', 'roar_attack'],
  stepWet: ['mc_wade1', 'mc_wade2'], mstepWet: ['mc_mstepwet1', 'mc_mstepwet2'],
  mag44: ['fs_mag44_1', 'fs_mag44_2', 'fs_mag44_3', 'fs_mag44_4'], smg: ['ffsl_smg1', 'ffsl_smg2', 'ffsl_smg3'], dbl: ['ffsl_db1', 'ffsl_db2'],
  revOpen: ['fs_rev_open'], revEject: ['fs_rev_eject'], revLoad: ['fs_rev_load'], revShut: ['fs_rev_shut'], brkOpen: ['fs_brk_open'], brkClose: ['fs_brk_close'], smgOut: ['fs_smg_out'], smgIn: ['fs_smg_in'], smgBolt: ['fs_smg_bolt'],
  barge: ['fd_barge1', 'fd_barge2'], doorBreak: ['fd_break1', 'fd_break2'], splinter: ['fd_splinter1', 'fd_splinter2'], stepMetal: ['fd_stepmetal1', 'fd_stepmetal2', 'fd_stepmetal3', 'fd_stepmetal4'], stepGravel: ['fd_stepgravel1', 'fd_stepgravel2', 'fd_stepgravel3', 'fd_stepgravel4'], whimper: ['fd_whimper_f', 'fd_whimper_m'], sbreath: ['fd_breath_f', 'fd_breath_m'],
  splash: ['mc_splash01', 'mc_splash02', 'mc_splash03', 'mc_splash04', 'splash'], splashS: ['mc_splashs01', 'mc_splashs02', 'mc_splashs03', 'slosh'],
};
const SAMPLE_KEYS = [...new Set([...Object.values(POOL).flat(), 'mc_dry', 'stomp', 'squish', 'steps_water', 'steps_concrete', 'fs_barefoot', 'fs_wadeloop', 'fs_pipe', 'drop1', 'drop2', 'mc_driploop', 'mc_trainloop', 'mc_rumbleloop', 'mc_traindepart', 'rumble', 'thunder', 'squelch', 'mc_squelch', 'mc_static', 'radio_end', 'buzz', 'mech', 'fd_creak', 'fd_crowbar', ...VOICE_KEYS])];
export const BUF = {}; let ONS = {};
async function loadSamples() {
  try { ONS = await (await fetch('assets/sfx/onsets.json')).json(); } catch (e) {}
  await Promise.all(SAMPLE_KEYS.map(async (k) => { try { const ab = await (await fetch('assets/sfx/' + k + '.mp3')).arrayBuffer(); BUF[k] = await new Promise((res, rej) => AU.ctx.decodeAudioData(ab, res, rej)); } catch (e) { console.warn('sfx', k, e && e.message); } }));
}
// play a sample (or a slice of it) positioned in the world
export function play(k, x, y, { vol = 1, rate = 1, wet = 0.4, off = 0, dur = null, dest = null, lp = 0, hp = 0 } = {}) {
  if (!AU.ready || !BUF[k]) return null; const ctx = AU.ctx; const s = ctx.createBufferSource(); s.buffer = BUF[k]; s.playbackRate.value = rate * (0.96 + Math.random() * 0.08);
  const g = ctx.createGain(); g.gain.value = vol; let head = s; if (lp) { const f = filt('lowpass', lp, 0.7); head.connect(f); head = f; } if (hp) { const f = filt('highpass', hp, 0.7); head.connect(f); head = f; } head.connect(g); g.connect(spatial(x, y, dest || AU.sfx, wet));
  const t = now(); if (dur) { g.gain.setValueAtTime(vol, t + dur * 0.8); g.gain.linearRampToValueAtTime(0.0001, t + dur); s.start(t, off, dur + 0.02); } else s.start(t, off); return s; }
const slice = (k) => { const o = ONS[k]; return o && o.length ? o[Math.floor(Math.random() * o.length)] : 0; };
const lastPick = {};
const pick = (pool) => { if (!POOL[pool]) return null; const a = POOL[pool].filter((k) => BUF[k]); if (!a.length) return null; let k = a[(Math.random() * a.length) | 0]; if (a.length > 1 && k === lastPick[pool]) k = a[(a.indexOf(k) + 1) % a.length]; lastPick[pool] = k; return k; };
const playPool = (pool, x, y, o = {}) => { const k = pick(pool); return k ? play(k, x, y, { off: o.off ?? slice(k), ...o }) : null; };
const synth = {};
for (const k of Object.keys(SFX)) synth[k] = SFX[k];
const VOICE = { titan: 0.6, wcrawler: 1.1, lurker: 1, stalker: 0.9, crawler: 1.3, brute: 0.68, spitter: 1.05 };
Object.assign(SFX, {
  gun(kind, x, y) { const sg = kind === 'shotgun'; /* real recordings (The Free Firearm Sound Library, CC0): rifle = Mosin-Nagant 7.62x54R, steel = Walther PPQ 9mm, ar = AR-15 5.56 */
    if (kind === 'rifle') { playPool('rifle', x, y, { vol: 1.0, rate: 1, wet: 1.4, off: 0 }); return; }
    if (kind === 'ar') { playPool('ar', x, y, { vol: 0.95, rate: 1, wet: 1.3, off: 0 }); return; }
    /* v7: mag44 = .357 Magnum revolver (freesound CC0, pitched down 8%), smg = Carl Gustav m/45 9mm SMG (FFSL), dbl = Winchester Model 12 12ga (FFSL) */
    if (kind === 'mag44') { playPool('mag44', x, y, { vol: 1.05, rate: 1, wet: 1.45, off: 0 }); return; }
    if (kind === 'smg') { playPool('smg', x, y, { vol: 0.85, rate: 1, wet: 1.2, off: 0, dur: 0.6 }); return; }
    if (kind === 'dbl') { playPool('dbl', x, y, { vol: 1.05, rate: 1, wet: 1.4, off: 0 }); return; }
    if (kind === 'steel') { playPool('steel', x, y, { vol: 0.95, rate: 1, wet: 1.25, off: 0 }); return; }
    playPool(sg ? 'shotgun' : 'pistol', x, y, { vol: sg ? 1.0 : 0.9, rate: 1, wet: 1.25 }); },
  bolt(x, y) { playPool('slide', x, y, { vol: 0.9, wet: 0.3, rate: 0.62, dur: 0.45 }); setTimeout(() => playPool('pump', x, y, { vol: 0.6, wet: 0.3, rate: 1.5, dur: 0.3 }), 230); },
  dry(x, y) { play('mc_dry', x, y, { vol: 0.8, wet: 0.2, off: 0 }); },
  magOut(x, y) { playPool('magOut', x, y, { vol: 0.85, wet: 0.25, dur: 0.4 }); },
  magIn(x, y) { playPool('magIn', x, y, { vol: 0.95, wet: 0.25, dur: 0.4 }); },
  slide(x, y) { playPool('slide', x, y, { vol: 0.95, wet: 0.3 }); },
  pump(x, y) { playPool('pump', x, y, { vol: 1, wet: 0.35, dur: 0.75 }); },
  shellIn(x, y) { playPool('shellIn', x, y, { vol: 0.95, wet: 0.25, dur: 0.38 }); },
  casing(x, y, water, shell) { if (water) return play('drop' + (1 + (Math.random() * 2 | 0)), x, y, { vol: 0.35, wet: 0.6 }); playPool(shell ? 'shell' : 'brass', x, y, { vol: shell ? 0.55 : 0.45, wet: 0.35, dur: 0.9 }); },
  step(x, y, surf, run) { const wet = surf === 'water' || surf === 'deep';
    if (wet) { if (Math.random() < 0.5) playPool('stepWet', x, y, { vol: (run ? 0.7 : 0.5) * (surf === 'deep' ? 1.3 : 1), wet: 0.35, dur: 0.6 }); else play('steps_water', x, y, { vol: (run ? 0.75 : 0.5) * (surf === 'deep' ? 1.3 : 1), wet: 0.3, off: slice('steps_water'), dur: 0.42 }); return; }
    if (surf === 'metal' || surf === 'grate') { playPool('stepMetal', x, y, { vol: run ? 0.6 : 0.42, wet: 0.35, dur: 0.4, off: 0 }); return; }
    if (surf === 'gravel' || surf === 'ballast') { playPool('stepGravel', x, y, { vol: run ? 0.6 : 0.42, wet: 0.3, dur: 0.4, off: 0 }); return; }
    play('steps_concrete', x, y, { vol: run ? 0.75 : 0.5, wet: 0.3, off: slice('steps_concrete'), dur: 0.3, rate: surf === 'wood' ? 0.85 : 1 }); },
  splash(x, y, size = 1) { playPool(size > 0.8 ? 'splash' : 'splashS', x, y, { vol: Math.min(1, 0.5 + size * 0.4), wet: 0.5, dur: size > 0.8 ? 1.8 : 1.0, off: 0 }); },
  drop(x, y, v = 0.12) { play('drop' + (1 + (Math.random() * 2 | 0)), x, y, { vol: v * 3, wet: 0.95, rate: 0.8 + Math.random() * 0.5 }); },
  flesh(x, y) { play('squish', x, y, { vol: 0.8, wet: 0.3 }); },
  creature(kind, x, y, mood = 'idle') {
    const vs = VOICES[kind]; const r = (VOICE[kind] ?? 1) * (0.9 + Math.random() * 0.2); let pool;
    if (vs && vs[mood] && Array.isArray(vs[mood])) { const set = vs[mood]; const o = set[(Math.random() * set.length) | 0]; if (BUF[o.k]) return play(o.k, x, y, { vol: (o.vol ?? 1) * (mood === 'idle' ? 0.8 : 1), rate: (o.rate ?? 1) * (0.93 + Math.random() * 0.14), wet: o.wet ?? 0.9, off: o.slice ? slice(o.k) : 0, dur: o.dur ?? (mood === 'idle' ? 2.6 : null), lp: o.lp || 0, hp: o.hp || 0 }); }
    else if (mood === 'attack') pool = kind === 'crawler' || kind === 'spitter' ? 'screech' : kind === 'brute' ? 'roar' : 'attack';
    else if (mood === 'pain') pool = 'hit'; else if (mood === 'death') pool = 'death';
    else pool = kind === 'brute' && Math.random() < 0.4 ? 'roar' : 'growl';
    return playPool(pool, x, y, { vol: mood === 'idle' ? 0.55 : 0.85, rate: r, wet: 0.9, off: 0, dur: mood === 'idle' ? 2.6 : null, lp: kind === 'brute' ? 2400 : 0 }); },
  // short repeating cue while this monster is hunting you: the sound identifies the type, the stereo position identifies the side
  approach(kind, x, y) { const vs = VOICES[kind]; if (!vs) return; const o = vs.approach[(Math.random() * vs.approach.length) | 0]; if (!BUF[o.k]) return; return play(o.k, x, y, { vol: o.vol ?? 1, rate: (o.rate ?? 1) * (0.94 + Math.random() * 0.12), wet: o.wet ?? 0.6, off: o.slice ? slice(o.k) : 0, dur: o.dur ?? 1, lp: o.lp || 0, hp: o.hp || 0 }); },
  plink(x, y) { const k = ['mx_rico1', 'mx_rico2', 'mx_rico3', 'mx_clang'][(Math.random() * 4) | 0]; return play(k, x, y, { vol: 0.8, rate: 0.9 + Math.random() * 0.3, wet: 0.5, dur: 1.2 }); },
  distantCall(x, y) { const k = 'mm_call_distant_0' + (1 + ((Math.random() * 3) | 0)); return play(k, x, y, { vol: 0.25, wet: 1, lp: 2500 }); },
  approachEvery(kind) { return VOICES[kind] ? VOICES[kind].every : 1.2; },
  cstep(kind, x, y, wet) { if (kind === 'titan') { const k = wet ? 'mm_step_water_0' + (1 + ((Math.random() * 2) | 0)) : 'mm_step_concrete_0' + (1 + ((Math.random() * 4) | 0)); return play(k, x, y, { vol: 0.95, wet: 0.9 }); } if (wet) return playPool('mstepWet', x, y, { vol: (kind === 'brute' || kind === 'titan') ? 0.9 : 0.4, rate: (kind === 'brute' || kind === 'titan') ? 0.75 : 1, wet: 0.5, dur: 0.7 });
    if ((kind === 'brute' || kind === 'titan')) return play('stomp', x, y, { vol: 0.9, rate: 0.7, wet: 0.5, lp: 900 });
    play('fs_barefoot', x, y, { vol: 0.55, rate: 0.82, wet: 0.45, off: slice('fs_barefoot'), dur: 0.32, lp: 2200 }); },
  thud(x, y, v = 0.6) { play('stomp', x, y, { vol: v, rate: 0.6, wet: 0.8, lp: 700 }); },
  metalDoor(x, y) { if (!play('mech', x, y, { vol: 0.7, rate: 0.6, wet: 0.9 })) return; setTimeout(() => this.thud(x, y, 0.7), 900); },
  pipeGroan(x, y) { play('fs_pipe', x, y, { vol: 0.5, rate: 0.6 + Math.random() * 0.15, wet: 1, lp: 900, off: Math.random() * 3, dur: 4 }); },
  trainPass(x, y) { play('mc_traindepart', x, y, { vol: 0.45, rate: 0.8, wet: 1, lp: 500 }); },
});
// radio: real recorded walkie-talkie squelch/static (no synthesized tones)
const grain = (vol, len) => { if (!BUF.mc_static) return; play('mc_static', null, null, { vol, wet: 0, dest: AU.radio, off: Math.random() * 18, dur: len, hp: 900, lp: 3500 }); };
Object.assign(RADIO, {
  open() { if (!AU.ready) return; play('squelch', null, null, { vol: 0.6, wet: 0, dest: AU.radio, dur: 0.5, off: 0 }); setTimeout(() => play('mc_squelch', null, null, { vol: 0.5, wet: 0, dest: AU.radio, off: 0 }), 140); this.staticOn(); },
  staticOn() { if (!AU.ready || staticNode) return; if (!BUF.mc_static) return; const s = AU.ctx.createBufferSource(); s.buffer = BUF.mc_static; s.loop = true; const f = filt('bandpass', 1800, 0.6); const g = AU.ctx.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(0.1, now(), 0.05); s.connect(f); f.connect(g); g.connect(AU.radio); s.start(0, Math.random() * 15); staticNode = { n: s, g, l: { stop() {} } }; },
  blip() { if (!AU.ready) return; grain(0.12, 0.03); },
  close() { if (!AU.ready) return; play('radio_end', null, null, { vol: 0.7, wet: 0, dest: AU.radio, off: 0 });
    if (staticNode) { const s = staticNode; staticNode = null; s.g.gain.setTargetAtTime(0, now(), 0.04); setTimeout(() => { try { s.n.stop(); } catch { } }, 400); } },
});

// ---------- ambience loops ----------
const amb = { buzz: null, rumble: null };
function loopBuf(k, vol, rate = 1, lp = 0) { if (!BUF[k]) return null; const s = AU.ctx.createBufferSource(); s.buffer = BUF[k]; s.loop = true; s.playbackRate.value = rate; const g = AU.ctx.createGain(); g.gain.value = vol; let h = s; if (lp) { const f = filt('lowpass', lp); s.connect(f); h = f; } h.connect(g); g.connect(AU.amb); const w = AU.ctx.createGain(); w.gain.value = vol * 0.5; g.connect(w); w.connect(AU.verb); s.start(0, Math.random() * BUF[k].duration); return g; }
function startAmbience() {
  // recorded beds: ominous low drone, distant rumble, dripping, ballast hum near lights
  // real beds: far-off Underground train (low-passed, checked with speech recognition: no PA announcements), wind rumble, drip loop, fluorescent hum near lights
  amb.drone = loopBuf('mc_rumbleloop', 0.5, 0.85, 320); amb.train = loopBuf('mc_trainloop', 0.1, 0.7, 450); amb.rumble = loopBuf('rumble', 0.3, 0.8, 300); amb.water = loopBuf('mc_driploop', 0.12); amb.buzz = loopBuf('buzz', 0); amb.wade = loopBuf('fs_wadeloop', 0);
  if (!amb.drone) { const r = noiseSrc(true, true); const rf = filt('lowpass', 120); const rg = AU.ctx.createGain(); rg.gain.value = 0.5; r.connect(rf); rf.connect(rg); rg.connect(AU.amb); r.start(); }
}
let dripT = 0, eventT = 8;
export function updateAudio(dt, { lightNear = 0, x = 0, y = 0, wet = 0.5, inGame = false }) {
  if (!AU.ready) return; AU.listenerX = x; AU.listenerY = y;
  if (amb.buzz) amb.buzz.gain.setTargetAtTime(0.09 * lightNear, now(), 0.2);
  if (amb.water) amb.water.gain.setTargetAtTime(0.06 + 0.12 * wet, now(), 0.5); if (amb.wade) amb.wade.gain.setTargetAtTime(AU.wading ? 0.22 * AU.wading : 0, now(), 0.15);
  dripT -= dt; if (dripT <= 0) { dripT = 0.25 + Math.random() * 1.6; SFX.drop(x + (Math.random() - 0.5) * 30, y + 2, 0.05 + Math.random() * 0.12); }
  if (inGame) { eventT -= dt; if (eventT <= 0) { eventT = 14 + Math.random() * 22; const k = Math.random(); if (k > 0.85) play('thunder', x, y, { vol: 0.5, rate: 0.7, wet: 1, lp: 300 }); const ex = x + (Math.random() < 0.5 ? -1 : 1) * (20 + Math.random() * 25);
    if (k < 0.2) SFX.thud(ex, y, 0.35); else if (k < 0.32) SFX.pipeGroan(ex, y + 3); else if (k < 0.55) SFX.creature('lurker', ex, y, 'idle'); else if (k < 0.66) SFX.metalDoor(ex, y); else if (k < 0.74) SFX.trainPass(ex, y); else SFX.creature('crawler', ex, y + 3, 'idle'); } }
}

// keep trying on every gesture until the context runs; re-arm after an interruption
for (const ev of ['touchstart', 'touchend', 'pointerdown', 'pointerup', 'mousedown', 'click', 'keydown']) document.addEventListener(ev, () => { if (!AU.ctx) return; if (AU.ctx.state !== 'running') { playbackSession(); kick(); } else if (silentEl && silentEl.paused) playbackSession(); }, { capture: true, passive: true });
document.addEventListener('visibilitychange', () => { if (!document.hidden && AU.ctx && AU.ctx.state !== 'running') { try { AU.ctx.resume().catch(() => {}); } catch (e) {} } });

// v7 foley: doors (creak, crowbar pry, shoulder barges, break-through), survivor whimpers/breathing — all real CC0 recordings (see CREDITS.md)
Object.assign(SFX, {
  doorCreak(x, y) { play('fd_creak', x, y, { vol: 0.75, wet: 0.6 }); },
  pry(x, y, ok) { play('fd_crowbar', x, y, { vol: ok ? 0.8 : 0.55, rate: ok ? 1 : 1.15, wet: 0.6, dur: 0.9 }); if (ok) playPool('splinter', x, y, { vol: 0.55, wet: 0.5, dur: 1.0, off: 0 }); },
  barge(x, y, ok) { playPool('barge', x, y, { vol: ok ? 0.95 : 0.6, wet: 0.7, off: 0, rate: ok ? 1 : 1.1 }); },
  doorBreak(x, y) { playPool('doorBreak', x, y, { vol: 1, wet: 0.8, off: 0 }); },
  whimper(x, y, female) { play(female ? 'fd_whimper_f' : 'fd_whimper_m', x, y, { vol: 0.55, wet: 0.35 }); },
  sbreath(x, y, female) { play(female ? 'fd_breath_f' : 'fd_breath_m', x, y, { vol: 0.4, wet: 0.3, dur: 3 }); },
});
Object.assign(SFX, { // v7 reload foley (real recordings, freesound CC0)
  revOpen(x, y) { playPool('revOpen', x, y, { vol: 0.9, wet: 0.25 }); }, revEject(x, y) { playPool('revEject', x, y, { vol: 0.95, wet: 0.3, dur: 1.5 }); },
  revLoad(x, y) { playPool('revLoad', x, y, { vol: 0.9, wet: 0.25 }); }, revShut(x, y) { playPool('revShut', x, y, { vol: 1, wet: 0.3 }); },
  brkOpen(x, y) { playPool('brkOpen', x, y, { vol: 0.95, wet: 0.3 }); }, brkClose(x, y) { playPool('brkClose', x, y, { vol: 1, wet: 0.3 }); },
  smgOut(x, y) { playPool('smgOut', x, y, { vol: 0.85, wet: 0.25 }); }, smgIn(x, y) { playPool('smgIn', x, y, { vol: 0.95, wet: 0.25 }); }, smgBolt(x, y) { playPool('smgBolt', x, y, { vol: 0.95, wet: 0.3 }); },
});
