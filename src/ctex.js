// Canvas-generated textures: signage, graffiti, posters, ripples, fabric, skin, lettering.
import * as THREE from 'three';
const cache = {};
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c, srgb = true, wrap = false) { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; }
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function grime(g, w, h, amt = 0.5, col = '30,25,15') { for (let i = 0; i < 260 * amt; i++) { const x = rnd() * w, y = rnd() * h, r = 4 + rnd() * 40; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${col},${0.12 * rnd()})`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  for (let i = 0; i < 40 * amt; i++) { const x = rnd() * w; const len = h * (0.1 + rnd() * 0.6); const gr = g.createLinearGradient(0, 0, 0, len); gr.addColorStop(0, `rgba(${col},${0.25 * rnd()})`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(x, 0, 1 + rnd() * 3, len); } }
// Station name tablet (enamel sign look)
export function stationSign(name, sub = '') {
  const k = 'sign' + name + sub; if (cache[k]) return cache[k]; seed = 7;
  const [c, g] = canvas(1024, 256); g.fillStyle = '#16211c'; g.fillRect(0, 0, 1024, 256); g.fillStyle = '#e9e4d4'; g.fillRect(14, 14, 996, 228); g.fillStyle = '#123d2c'; g.fillRect(26, 26, 972, 204);
  g.fillStyle = '#efe9d8'; g.font = 'bold 120px Helvetica, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, 512, sub ? 112 : 130);
  if (sub) { g.font = 'bold 40px Helvetica, Arial'; g.fillStyle = '#d9b44a'; g.fillText(sub, 512, 196); }
  grime(g, 1024, 256, 0.8); for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(90,50,20,${0.3 * rnd()})`; g.beginPath(); g.arc(rnd() * 1024, rnd() * 256, 2 + rnd() * 9, 0, 7); g.fill(); }
  return cache[k] = tex(c);
}
export function textPanel(lines, { w = 512, h = 256, bg = '#1a1a1a', fg = '#e8e2cc', font = 'bold 48px Helvetica, Arial', border = '#d4ae3c', grimeAmt = 0.6, stripe = false } = {}) {
  const k = 'tp' + lines.join('|') + bg + fg + w + h + stripe; if (cache[k]) return cache[k]; seed = lines.join('').length * 31 + 3;
  const [c, g] = canvas(w, h); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  if (stripe) { for (let x = -h; x < w; x += 60) { g.fillStyle = '#d9a91c'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 30, 0); g.lineTo(x + 30 + h, h); g.lineTo(x + h, h); g.fill(); } g.fillStyle = bg; g.fillRect(20, 20, w - 40, h - 40); }
  if (border) { g.strokeStyle = border; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20); }
  g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; const lh = h / (lines.length + 1);
  lines.forEach((l, i) => { if (l.startsWith('~')) { g.font = font.replace(/\d+px/, (m) => Math.round(parseInt(m) * 0.55) + 'px'); l = l.slice(1); } g.fillText(l, w / 2, lh * (i + 1)); });
  grime(g, w, h, grimeAmt); return cache[k] = tex(c);
}
// spray-paint graffiti tag (transparent background)
export function graffiti(n) {
  const k = 'gr' + n; if (cache[k]) return cache[k]; seed = 101 + n * 17;
  const [c, g] = canvas(512, 256); const cols = [['#c8352b', '#111'], ['#e0e0e0', '#222'], ['#2e7bd6', '#f2f2f2'], ['#d9c22e', '#1a1a1a'], ['#6fbf4a', '#111']][n % 5];
  const words = ['KR0M', 'DRIP', 'SOUL', 'NYX', 'BLKOUT', 'RIZE', 'L-LINE', 'HAZE'][n % 8];
  g.lineCap = 'round'; g.lineJoin = 'round'; g.font = `italic 900 ${130 - words.length * 6}px Impact, Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.save(); g.translate(256, 130); g.rotate(-0.08 + rnd() * 0.12); g.lineWidth = 16; g.strokeStyle = cols[1]; g.strokeText(words, 0, 0); g.fillStyle = cols[0]; g.fillText(words, 0, 0);
  g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.5)'; g.strokeText(words, -3, -3); g.restore();
  for (let i = 0; i < 18; i++) { const x = 60 + rnd() * 390, y = 160 + rnd() * 30; g.strokeStyle = cols[0]; g.globalAlpha = 0.6; g.lineWidth = 2 + rnd() * 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd() * 2, y + 20 + rnd() * 70); g.stroke(); }
  g.globalAlpha = 1; for (let i = 0; i < 900; i++) { g.fillStyle = cols[0]; g.globalAlpha = 0.15 * rnd(); g.fillRect(256 + (rnd() - 0.5) * 460, 128 + (rnd() - 0.5) * 220, 2, 2); } g.globalAlpha = 1;
  return cache[k] = tex(c);
}
export function poster(n) {
  const k = 'po' + n; if (cache[k]) return cache[k]; seed = 300 + n * 13;
  const [c, g] = canvas(256, 384); const pal = [['#20304a', '#e5d7b8', 'RIDE SAFE', 'Stand behind the yellow line'], ['#5a1d1d', '#f0e6d0', 'MISSING', 'Have you seen Ellie? Age 9'], ['#1f3b2b', '#efe8d0', 'SEE SOMETHING', 'SAY SOMETHING'], ['#2b2b2b', '#d8c36a', 'FLOOD ALERT', 'Lower levels closed'], ['#3c2a4d', '#f2e9da', 'NIGHT OWL', 'Late service resumes Mon']][n % 5];
  g.fillStyle = pal[0]; g.fillRect(0, 0, 256, 384); g.fillStyle = pal[1]; g.font = 'bold 34px Helvetica, Arial'; g.textAlign = 'center'; g.fillText(pal[2], 128, 70);
  g.font = '15px Helvetica, Arial'; g.fillText(pal[3], 128, 340); g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(28, 100, 200, 200);
  if (n % 5 === 1) { g.fillStyle = '#c9b49a'; g.beginPath(); g.ellipse(128, 190, 50, 64, 0, 0, 7); g.fill(); g.fillStyle = '#3a2a1e'; g.fillRect(78, 120, 100, 40); }
  else { g.strokeStyle = pal[1]; g.lineWidth = 6; g.beginPath(); g.arc(128, 200, 60, 0, 7); g.stroke(); g.beginPath(); g.moveTo(80, 248); g.lineTo(176, 152); g.stroke(); }
  // water damage: tear + stain from the bottom
  const gr = g.createLinearGradient(0, 240, 0, 384); gr.addColorStop(0, 'rgba(60,45,25,0)'); gr.addColorStop(1, 'rgba(60,45,25,.85)'); g.fillStyle = gr; g.fillRect(0, 240, 256, 144);
  grime(g, 256, 384, 0.7); g.fillStyle = 'rgba(0,0,0,0)'; g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(256, 0); g.lineTo(200, 0); g.lineTo(256, 70 + rnd() * 40); g.fill(); g.globalCompositeOperation = 'source-over';
  return cache[k] = tex(c);
}
// tileable ripple normal map for water
export function rippleNormal() {
  if (cache.rip) return cache.rip; const N = 256; const [c, g] = canvas(N, N); const img = g.createImageData(N, N); const h = new Float32Array(N * N); seed = 5;
  const waves = []; for (let i = 0; i < 26; i++) waves.push([Math.floor(rnd() * 6 + 1) * (rnd() < .5 ? -1 : 1), Math.floor(rnd() * 6 + 1) * (rnd() < .5 ? -1 : 1), rnd() * 6.28, 0.3 + rnd()]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = 0; for (const [a, b, p, amp] of waves) v += Math.sin((a * x + b * y) / N * 6.2832 + p) * amp / Math.hypot(a, b); h[y * N + x] = v; }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const dx = h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N], dy = h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x]; const nx = -dx * 2, ny = -dy * 2, nz = 1, l = Math.hypot(nx, ny, nz); const i = (y * N + x) * 4; img.data[i] = (nx / l * .5 + .5) * 255; img.data[i + 1] = (ny / l * .5 + .5) * 255; img.data[i + 2] = (nz / l * .5 + .5) * 255; img.data[i + 3] = 255; }
  g.putImageData(img, 0, 0); return cache.rip = tex(c, false, true);
}
// fabric weave (albedo detail + normal) for clothing, tinted by material colour
export function fabric(kind = 'nylon') {
  const k = 'fab' + kind; if (cache[k]) return cache[k]; const N = 256; seed = kind.length * 97;
  const [c, g] = canvas(N, N); const [cn, gn] = canvas(N, N); const img = g.createImageData(N, N); const nimg = gn.createImageData(N, N); const h = new Float32Array(N * N);
  const per = kind === 'denim' ? 4 : kind === 'cordura' ? 6 : 3;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const wv = Math.sin(x / per * Math.PI) * Math.sin(y / per * Math.PI); const diag = kind === 'denim' ? Math.sin((x + y) / per * Math.PI) : wv; h[y * N + x] = diag * 0.5 + (rnd() - 0.5) * 0.25; }
  for (let i = 0; i < N * N; i++) { const v = 200 + h[i] * 30 + (rnd() - 0.5) * 18; img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255; }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const dx = h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N], dy = h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x]; const l = Math.hypot(dx, dy, 1); const i = (y * N + x) * 4; nimg.data[i] = (-dx / l * .5 + .5) * 255; nimg.data[i + 1] = (-dy / l * .5 + .5) * 255; nimg.data[i + 2] = (1 / l * .5 + .5) * 255; nimg.data[i + 3] = 255; }
  g.putImageData(img, 0, 0); gn.putImageData(nimg, 0, 0);
  // seams + wear/grime blotches
  g.globalAlpha = 0.25; for (let i = 0; i < 40; i++) { const x = rnd() * N, y = rnd() * N, r = 10 + rnd() * 40; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, rnd() < 0.5 ? '#3a3328' : '#fff'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); } g.globalAlpha = 1;
  return cache[k] = { map: tex(c, true, true), normal: tex(cn, false, true) };
}
export function skinTex(kind) { // creature skin: mottled, veined, wet
  const k = 'skin' + kind; if (cache[k]) return cache[k]; seed = 77 + kind.length; const N = 512; const [c, g] = canvas(N, N);
  const base = { lurker: [58, 66, 64], crawler: [92, 86, 78], brute: [70, 64, 58] }[kind] || [80, 80, 80];
  g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, N, N);
  for (let i = 0; i < 500; i++) { const x = rnd() * N, y = rnd() * N, r = 5 + rnd() * 60; const gr = g.createRadialGradient(x, y, 0, x, y, r); const d = rnd() < 0.5 ? -1 : 1; const cc = base.map((v) => Math.max(0, Math.min(255, v + d * (10 + rnd() * 30)))); gr.addColorStop(0, `rgba(${cc},${0.35})`); gr.addColorStop(1, `rgba(${cc},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  g.lineCap = 'round'; for (let i = 0; i < 70; i++) { let x = rnd() * N, y = rnd() * N; g.strokeStyle = `rgba(${kind === 'brute' ? '70,20,25' : '30,40,60'},${0.25 + rnd() * 0.3})`; g.lineWidth = 0.6 + rnd() * 2; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 12; s++) { x += (rnd() - 0.5) * 30; y += (rnd() - 0.3) * 30; g.lineTo(x, y); } g.stroke(); }
  for (let i = 0; i < 120; i++) { g.fillStyle = `rgba(20,10,8,${0.2 + rnd() * 0.4})`; g.beginPath(); g.arc(rnd() * N, rnd() * N, 1 + rnd() * 5, 0, 7); g.fill(); }
  const t = tex(c, true, true); return cache[k] = t;
}
export function letters(text, color = '#e8c33c', bg = null, w = 512, h = 192, font = '900 150px Arial Black, Arial') {
  const k = 'lt' + text + color + bg + w + h; if (cache[k]) return cache[k]; const [c, g] = canvas(w, h); if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
  g.fillStyle = color; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 6);
  seed = 9; g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 600; i++) { g.globalAlpha = rnd() * 0.5; g.fillRect(rnd() * w, rnd() * h, 2, 2); } g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  return cache[k] = tex(c);
}
export function chainlink() {
  if (cache.cl) return cache.cl; const [c, g] = canvas(128, 128); g.strokeStyle = '#9aa0a3'; g.lineWidth = 5; g.beginPath();
  for (let i = -128; i < 256; i += 32) { g.moveTo(i, 0); g.lineTo(i + 128, 128); g.moveTo(i + 128, 0); g.lineTo(i, 128); } g.stroke();
  const t = tex(c, true, true); return cache.cl = t;
}
export function glowSprite(col = '255,240,210') {
  const k = 'glow' + col; if (cache[k]) return cache[k]; const [c, g] = canvas(128, 128); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, `rgba(${col},1)`); gr.addColorStop(0.2, `rgba(${col},.45)`); gr.addColorStop(0.5, `rgba(${col},.1)`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return cache[k] = tex(c);
}
export function smokeSprite() {
  if (cache.smoke) return cache.smoke; const [c, g] = canvas(128, 128); seed = 3; for (let i = 0; i < 30; i++) { const x = 34 + rnd() * 60, y = 34 + rnd() * 60, r = 14 + rnd() * 30; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); } return cache.smoke = tex(c);
}
export function decalTex(kind) {
  const k = 'dec' + kind; if (cache[k]) return cache[k]; const [c, g] = canvas(64, 64); seed = 11;
  if (kind === 'hole') { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 30); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.18, 'rgba(10,10,10,.95)'); gr.addColorStop(0.3, 'rgba(60,55,50,.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 8; i++) { g.strokeStyle = 'rgba(0,0,0,.6)'; g.beginPath(); g.moveTo(32, 32); const a = rnd() * 6.28; g.lineTo(32 + Math.cos(a) * 20, 32 + Math.sin(a) * 20); g.stroke(); } }
  else { for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(${kind === 'blood' ? '70,8,6' : '20,30,22'},${0.5 + rnd() * 0.5})`; g.beginPath(); g.arc(32 + (rnd() - 0.5) * 40, 32 + (rnd() - 0.5) * 40, 2 + rnd() * 9, 0, 7); g.fill(); } }
  return cache[k] = tex(c);
}

// dark, irregular blood splat (alpha) for floor decals
export function bloodSplat(seed = 0) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); let r = seed * 9301 + 49297; const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
  const blob = (cx, cy, rad, a) => { const g = x.createRadialGradient(cx, cy, rad * 0.2, cx, cy, rad); g.addColorStop(0, `rgba(58,6,4,${a})`); g.addColorStop(0.7, `rgba(46,4,3,${a * 0.9})`); g.addColorStop(1, 'rgba(30,2,2,0)'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, rad, 0, 7); x.fill(); };
  blob(128, 128, 60 + rnd() * 20, 0.95); for (let i = 0; i < 14; i++) { const a = rnd() * 6.28, d = 30 + rnd() * 70; blob(128 + Math.cos(a) * d, 128 + Math.sin(a) * d * 0.7, 6 + rnd() * 22, 0.85); }
  for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, d = 70 + rnd() * 50; blob(128 + Math.cos(a) * d, 128 + Math.sin(a) * d * 0.7, 2 + rnd() * 5, 0.8); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---- mess / dereliction textures ----
// sheet of litter: newspapers, flyers, receipts, wrappers in an atlas (4x2 cells)
export function litterAtlas() {
  if (cache.litter) return cache.litter; seed = 404; const W = 1024, H = 512; const [c, g] = canvas(W, H);
  const heads = ['FLOOD', 'LINE CLOSED', 'EVACUATE', 'MTA NOTICE', 'MISSING', 'STORM', 'HARLOW', 'DAILY'];
  for (let i = 0; i < 8; i++) { const cx = (i % 4) * 256, cy = Math.floor(i / 4) * 256; g.save(); g.translate(cx + 128, cy + 128); g.rotate((rnd() - 0.5) * 0.3);
    const kind = i % 4; const w = kind === 2 ? 90 : 200, h = kind === 2 ? 210 : kind === 3 ? 120 : 160;
    // crumpled silhouette
    g.beginPath(); for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2; const rx = w / 2 * (0.86 + rnd() * 0.14), ry = h / 2 * (0.86 + rnd() * 0.14); const x = Math.sign(Math.cos(a)) * Math.min(rx, Math.abs(Math.cos(a)) * rx * 1.6), y = Math.sign(Math.sin(a)) * Math.min(ry, Math.abs(Math.sin(a)) * ry * 1.6); k ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath();
    g.fillStyle = kind === 3 ? ['#b8352a', '#2a5ea8', '#d8b23a', '#3a8a4a'][i % 4] : kind === 2 ? '#ddd8c8' : '#cfc8b4'; g.fill(); g.clip();
    g.fillStyle = 'rgba(30,30,30,.85)'; if (kind < 2) { g.font = 'bold 26px Georgia, serif'; g.textAlign = 'center'; g.fillText(heads[i], 0, -h / 2 + 30); for (let r = 0; r < 9; r++) for (let col = 0; col < 3; col++) g.fillRect(-w / 2 + 12 + col * (w - 20) / 3, -h / 2 + 48 + r * 11, (w - 20) / 3 - 8, 4); g.fillStyle = 'rgba(60,60,60,.6)'; g.fillRect(-w / 2 + 14, 10, w / 2 - 20, 50); }
    else if (kind === 2) { g.font = '12px monospace'; for (let r = 0; r < 14; r++) g.fillRect(-35, -95 + r * 13, 30 + rnd() * 40, 3); }
    else { g.fillStyle = 'rgba(255,255,255,.75)'; g.font = 'bold 22px Arial'; g.textAlign = 'center'; g.fillText(['CHIPS', 'SODA', 'CANDY', 'GUM'][i % 4], 0, 8); }
    // wet stains + crease shading
    for (let k = 0; k < 10; k++) { const x = (rnd() - 0.5) * w, y = (rnd() - 0.5) * h, r = 10 + rnd() * 50; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(60,45,25,${0.15 + rnd() * 0.25})`); gr.addColorStop(1, 'rgba(60,45,25,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
    g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 2; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo((rnd() - 0.5) * w, (rnd() - 0.5) * h); g.lineTo((rnd() - 0.5) * w, (rnd() - 0.5) * h); g.stroke(); }
    g.restore(); }
  return cache.litter = tex(c);
}
// vertical grime/leak streaks for walls (alpha)
export function streaks(n = 0) {
  const k = 'streak' + n; if (cache[k]) return cache[k]; seed = 900 + n * 13; const [c, g] = canvas(256, 512);
  for (let i = 0; i < 26; i++) { const x = 20 + rnd() * 216, w = 3 + rnd() * 22, len = 120 + rnd() * 380; const gr = g.createLinearGradient(0, 0, 0, len); const col = rnd() < 0.3 ? '70,48,20' : '22,24,18'; gr.addColorStop(0, `rgba(${col},${0.35 + rnd() * 0.4})`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(x, 0, w, len); }
  for (let i = 0; i < 40; i++) { const x = rnd() * 256, y = rnd() * 140, r = 8 + rnd() * 30; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(20,22,16,.35)'); gr.addColorStop(1, 'rgba(20,22,16,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  return cache[k] = tex(c);
}
// missing / smashed wall tiles revealing concrete and mortar (alpha)
export function brokenTiles(n = 0) {
  const k = 'btile' + n; if (cache[k]) return cache[k]; seed = 300 + n * 7; const [c, g] = canvas(512, 512); const T = 512 / 6;
  for (let iy = 0; iy < 6; iy++) for (let ix = 0; ix < 6; ix++) { const d = Math.hypot(ix - 2.5, iy - 2.5) / 3.6; if (rnd() < d * 1.1) continue; const x = ix * T, y = iy * T;
    g.fillStyle = `rgb(${52 + rnd() * 16},${47 + rnd() * 14},${40 + rnd() * 10})`; g.beginPath(); g.moveTo(x + rnd() * 8, y + rnd() * 8); g.lineTo(x + T - rnd() * 8, y + rnd() * 10); g.lineTo(x + T - rnd() * 10, y + T - rnd() * 8); g.lineTo(x + rnd() * 10, y + T - rnd() * 8); g.closePath(); g.fill();
    for (let s = 0; s < 6; s++) { g.fillStyle = `rgba(40,36,30,${0.3 + rnd() * 0.4})`; g.beginPath(); g.arc(x + rnd() * T, y + rnd() * T, 2 + rnd() * 7, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(12,10,8,.85)'; g.lineWidth = 5; g.strokeRect(x + 2, y + 2, T - 4, T - 4); }
  // jagged tile shards still attached around the edge
  g.strokeStyle = 'rgba(15,12,10,.8)'; g.lineWidth = 2; for (let i = 0; i < 30; i++) { g.beginPath(); const x = rnd() * 512, y = rnd() * 512; g.moveTo(x, y); for (let s = 0; s < 4; s++) g.lineTo(x + (rnd() - 0.5) * 80, y + (rnd() - 0.5) * 80); g.stroke(); }
  return cache[k] = tex(c);
}
// irregular puddle mask (alpha) + dark wet stain
export function puddleMask(n = 0) {
  const k = 'pud' + n; if (cache[k]) return cache[k]; seed = 600 + n * 17; const [c, g] = canvas(256, 256);
  for (let i = 0; i < 18; i++) { const a = rnd() * 6.28, d = rnd() * 60; const x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d * 0.7, r = 30 + rnd() * 50; const gr = g.createRadialGradient(x, y, r * 0.5, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
  const t = tex(c, false); return cache[k] = t;
}
export function stain(n = 0) {
  const k = 'stain' + n; if (cache[k]) return cache[k]; seed = 700 + n * 5; const [c, g] = canvas(256, 256);
  for (let i = 0; i < 40; i++) { const x = 128 + (rnd() - 0.5) * 150, y = 128 + (rnd() - 0.5) * 120, r = 12 + rnd() * 50; const gr = g.createRadialGradient(x, y, 0, x, y, r); const col = rnd() < 0.3 ? '60,40,15' : '15,16,12'; gr.addColorStop(0, `rgba(${col},${0.15 + rnd() * 0.25})`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
  return cache[k] = tex(c);
}
// hunched humanoid silhouette (alpha) for distant shadow passers glimpsed through cross passages
export function silhouette() {
  if (cache.sil) return cache.sil; const [c, g] = canvas(128, 256); g.fillStyle = '#000';
  g.beginPath(); g.ellipse(70, 40, 13, 16, 0.3, 0, 7); g.fill(); // head, pushed forward
  g.beginPath(); g.moveTo(50, 55); g.quadraticCurveTo(95, 50, 88, 120); g.lineTo(80, 150); g.lineTo(48, 150); g.quadraticCurveTo(38, 100, 50, 55); g.fill(); // hunched torso
  g.lineWidth = 9; g.lineCap = 'round'; g.strokeStyle = '#000'; g.beginPath(); g.moveTo(80, 70); g.quadraticCurveTo(108, 120, 100, 175); g.stroke(); g.beginPath(); g.moveTo(55, 70); g.quadraticCurveTo(40, 130, 52, 180); g.stroke(); // long arms
  g.lineWidth = 11; g.beginPath(); g.moveTo(58, 148); g.lineTo(46, 200); g.lineTo(52, 250); g.stroke(); g.beginPath(); g.moveTo(74, 148); g.lineTo(86, 198); g.lineTo(80, 250); g.stroke();
  const t = tex(c); return cache.sil = t;
}
