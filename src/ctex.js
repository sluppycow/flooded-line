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
  lines.forEach((l, i) => { let f = font; if (l.startsWith('~')) { f = font.replace(/\d+px/, (m) => Math.round(parseInt(m) * 0.55) + 'px'); l = l.slice(1); }
    // v10: shrink a line that would run past the panel edge (the ch4 CLOSED sign lost the start and end of its subtitle)
    g.font = f; const tw = g.measureText(l).width, maxW = w - 56; if (tw > maxW) { g.font = f.replace(/\d+px/, (m) => Math.floor(parseInt(m) * maxW / tw) + 'px'); }
    g.fillText(l, w / 2, lh * (i + 1), w - 56); });   // maxWidth: hard guarantee the line stays inside the panel
  grime(g, w, h, grimeAmt); return cache[k] = tex(c);
}
// spray-paint graffiti tag: soft overspray, uneven coverage, pitted by the wall grain, a few drips. No crisp edge, outline or sheen.
// Returns a colour texture (alpha = paint coverage); t.userData.bump is a matching grain map so the wall's relief shows through the paint.
export function graffiti(n, surf) {
  surf = surf || (n < 4 ? 'tile' : 'concrete'); const k = 'gr' + n + surf; if (cache[k]) return cache[k]; seed = 101 + n * 17;
  const W = 1024, H = 512; const [c, g] = canvas(W, H); const cols = [['#b8281f', '#1a0d0b'], ['#c9ced4', '#14161a'], ['#2f78cc', '#0d1018'], ['#c9b227', '#16140c'], ['#3e8a6a', '#08100c']][n % 5];
  const words = ['KR0M', 'DRIP', 'SOUL', 'NYX', 'BLKOUT', 'RIZE', 'L-LINE', 'HAZE'][n % 8];
  const fpx = 2 * (130 - words.length * 6); g.font = `italic 900 ${fpx}px Impact, Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const rot = -0.08 + rnd() * 0.12, tw = g.measureText(words).width;
  // soft layers via the shadow-blur trick (works without ctx.filter): draw the text far off-canvas, keep only its blurred shadow
  const OFF = 3000; const chars = [...words]; const cw = chars.map((ch) => g.measureText(ch).width); const totalW = cw.reduce((a, b2) => a + b2, 0) * 0.98; const jit = chars.map(() => ({ dx: (rnd() - 0.5) * 7, dy: (rnd() - 0.5) * 12, r: (rnd() - 0.5) * 0.09, s: 0.96 + rnd() * 0.09 }));
  const layer = (col, blur, alpha, dx = 0, dy = 0, passes = 1) => { g.save(); g.globalAlpha = alpha; g.shadowColor = col; g.shadowBlur = blur; g.shadowOffsetX = OFF; g.shadowOffsetY = 0; g.fillStyle = col; g.textAlign = 'left'; g.translate(W / 2 - OFF + dx, 260 + dy); g.rotate(rot); for (let i = 0; i < passes; i++) { let cx = -totalW / 2; chars.forEach((ch, j) => { g.save(); g.translate(cx + jit[j].dx, jit[j].dy); g.rotate(jit[j].r); g.scale(jit[j].s, jit[j].s); g.fillText(ch, 0, 0); g.restore(); cx += cw[j] * 0.98; }); } g.restore(); };
  layer(cols[1], 26, 0.55, 5, 7, 2);              // dark backing spray, wide + soft (no hard outline)
  layer(cols[1], 7, 0.5, 3, 4);                    // tighter dark edge shadow
  layer(cols[0], 34, 0.5, 0, 0, 2);               // wide overspray halo
  layer(cols[0], 7, 0.9, 0, 0, 3);               // main fill, feathered edge
  layer(cols[0], 4, 0.55, 0, 0, 1);                // denser core
  // overspray speckle + tiny droplets around the letters
  g.save(); g.translate(W / 2, 260); g.rotate(rot); for (let i = 0; i < 2600; i++) { const a = rnd() * 6.283, r = Math.pow(rnd(), 0.6); const x = (rnd() - 0.5) * (tw + 150), y = (rnd() - 0.5) * (fpx * 1.05); g.fillStyle = rnd() < 0.8 ? cols[0] : cols[1]; g.globalAlpha = 0.05 + 0.3 * rnd() * rnd(); const sz = 0.8 + rnd() * 2.2; g.fillRect(x, y, sz, sz); } g.restore();
  // drips: thin runs that fade out, with a slightly heavier end
  g.save(); g.translate(W / 2, 260); g.rotate(rot); for (let i = 0; i < 6; i++) { const x = (rnd() - 0.5) * tw * 0.85, y0 = fpx * (0.3 + rnd() * 0.1), len = 40 + rnd() * 150, w = 2 + rnd() * 2.2; const gr = g.createLinearGradient(0, y0, 0, y0 + len); gr.addColorStop(0, cols[0]); gr.addColorStop(0.7, cols[0]); gr.addColorStop(1, cols[0]); g.globalAlpha = 0.72; g.fillStyle = gr; g.beginPath(); g.moveTo(x - w / 2, y0); g.lineTo(x + w / 2, y0); g.lineTo(x + w * 0.35, y0 + len); g.lineTo(x - w * 0.35, y0 + len); g.fill(); g.globalAlpha = 0.85; g.beginPath(); g.ellipse(x, y0 + len, w * 0.75, w * 1.15, 0, 0, 7); g.fill(); } g.restore();
  g.globalAlpha = 1;
  // ---- wall grain: coverage is broken up by pits/blotches, and the same relief is used as a bump map
  const [bc, bg] = canvas(W, H); bg.fillStyle = '#808080'; bg.fillRect(0, 0, W, H);
  if (surf === 'tile') { const tw2 = 22, th2 = 11; bg.fillStyle = '#4a4a4a'; for (let y = 0; y < H; y += th2) bg.fillRect(0, y, W, 2); for (let y = 0, r = 0; y < H; y += th2, r++) for (let x = (r % 2) * tw2 / 2; x < W; x += tw2) bg.fillRect(x, y, 2, th2); }
  else { bg.fillStyle = '#5a5a5a'; for (let y = 120; y < H; y += 120 + rnd() * 40) bg.fillRect(0, y, W, 2); for (let i = 0; i < 1400; i++) { const x = rnd() * W, y = rnd() * H, r = 0.8 + rnd() * 3.2; bg.fillStyle = rnd() < 0.5 ? '#444' : '#9c9c9c'; bg.globalAlpha = 0.5; bg.beginPath(); bg.arc(x, y, r, 0, 7); bg.fill(); } bg.globalAlpha = 1; }
  for (let i = 0; i < 9000; i++) { const v = 90 + (rnd() * 90) | 0; bg.fillStyle = `rgb(${v},${v},${v})`; bg.globalAlpha = 0.5; bg.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 2, 1 + rnd() * 2); } bg.globalAlpha = 1;
  const id = g.getImageData(0, 0, W, H), bd = bg.getImageData(0, 0, W, H);
  // low-frequency coverage variation (blotchy spray pressure)
  const lf = new Float32Array(32 * 16); for (let i = 0; i < lf.length; i++) lf[i] = 0.62 + rnd() * 0.5; const sampleLF = (x, y) => { const fx = x / W * 31, fy = y / H * 15, ix = fx | 0, iy = fy | 0, ax = fx - ix, ay = fy - iy; return (lf[iy * 32 + ix] * (1 - ax) + lf[iy * 32 + ix + 1] * ax) * (1 - ay) + (lf[(iy + 1) * 32 + ix] * (1 - ax) + lf[(iy + 1) * 32 + ix + 1] * ax) * ay; };
  // soften the silhouette (a sprayed edge is never hard), then fray it with fine noise so the edge breaks up into droplets
  { const A = new Float32Array(W * H); for (let i = 0; i < W * H; i++) A[i] = id.data[i * 4 + 3]; const B = new Float32Array(W * H);
    for (let pass = 0; pass < 2; pass++) { for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; B[i] = (A[i] * 4 + A[i - 1] + A[i + 1] + A[i - W] + A[i + W] + A[i - W - 1] + A[i - W + 1] + A[i + W - 1] + A[i + W + 1]) / 12; } A.set(B); }
    for (let i = 0; i < W * H; i++) id.data[i * 4 + 3] = A[i]; }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; const gv = bd.data[i]; const pit = gv < 100 ? 0.4 + (gv - 60) / 120 : 1; const grain = 0.74 + (gv - 128) / 200; let a0 = id.data[i + 3] / 255;
    const edge = a0 > 0.03 && a0 < 0.9 ? 1 : 0; a0 = Math.max(0, Math.min(1, a0 + edge * (rnd() - 0.5) * 0.55)); a0 = Math.min(1, a0 * a0 * (3 - 2 * a0) * 1.08);
    let a = a0 * Math.min(1, sampleLF(x, y) * 1.0) * Math.max(0.18, Math.min(1.1, pit * (0.82 + rnd() * 0.3))) * 0.9; id.data[i + 3] = Math.min(255, a * 255 * (0.9 + (gv - 128) / 400));
    const dirt = 0.78 + 0.1 * rnd(); id.data[i] *= grain * dirt; id.data[i + 1] *= grain * dirt; id.data[i + 2] *= grain * dirt; }
  g.putImageData(id, 0, 0);
  const t = tex(c); const bt = tex(bc, false); t.userData.bump = bt; t.userData.surf = surf; return cache[k] = t;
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

// cracked concrete: branching dark cracks with lighter edge chips (alpha) for floor decals
export function cracks(n = 0) {
  const k = 'crack' + n; if (cache[k]) return cache[k]; seed = 900 + n * 13; const [c, g] = canvas(512, 512); g.lineCap = 'round'; g.lineJoin = 'round';
  const branch = (x, y, a, len, w, depth) => { g.beginPath(); g.moveTo(x, y); let px = x, py = y; const steps = Math.max(3, (len / 14) | 0); for (let i = 0; i < steps; i++) { a += (rnd() - 0.5) * 0.9; px += Math.cos(a) * len / steps; py += Math.sin(a) * len / steps; g.lineTo(px, py); if (depth < 3 && rnd() < 0.2) { const sx = px, sy = py, sa = a + (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.8); g.stroke(); branch(sx, sy, sa, len * (0.3 + rnd() * 0.3), w * 0.6, depth + 1); g.beginPath(); g.moveTo(px, py); } }
    g.strokeStyle = 'rgba(8,8,7,0.92)'; g.lineWidth = w; g.stroke(); };
  for (let i = 0; i < 3 + (n % 3); i++) { const x = 60 + rnd() * 390, y = 60 + rnd() * 390, a = rnd() * 6.28; g.shadowColor = 'rgba(190,184,168,0.35)'; g.shadowBlur = 2; g.shadowOffsetY = 1; branch(x, y, a, 120 + rnd() * 200, 2.2 + rnd() * 1.6, 0); branch(x, y, a + 3.14, 60 + rnd() * 140, 2 + rnd(), 0); }
  g.shadowBlur = 0; for (let i = 0; i < 26; i++) { const x = rnd() * 512, y = rnd() * 512, r = 1.5 + rnd() * 5; g.fillStyle = `rgba(${60 + rnd() * 40},${56 + rnd() * 34},${48 + rnd() * 28},${0.35 + rnd() * 0.4})`; g.beginPath(); g.ellipse(x, y, r, r * 0.7, rnd() * 3, 0, 7); g.fill(); }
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


// yellow tactile warning strip (diff + normal). Raised truncated-dome bumps in a regular grid, like a subway platform edge.
export function tactileMaps() {
  if (cache.tac) return cache.tac;
  const N = 256, [cd, gd] = canvas(N, N), [cn, gn] = canvas(N, N), [cr, gr] = canvas(N, N);
  gd.fillStyle = '#c9a22a'; gd.fillRect(0, 0, N, N);
  // slight dirt and scuff
  for (let i = 0; i < 80; i++) { const x = Math.random() * N, y = Math.random() * N, r = 4 + Math.random() * 18; const g = gd.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${40 + Math.random() * 30},${30},${10},${0.12 + Math.random() * 0.18})`); g.addColorStop(1, 'rgba(40,30,10,0)'); gd.fillStyle = g; gd.fillRect(x - r, y - r, r * 2, r * 2); }
  gn.fillStyle = '#8080ff'; gn.fillRect(0, 0, N, N);
  gr.fillStyle = '#c8c8c8'; gr.fillRect(0, 0, N, N);
  const cols = 6, rows = 6, cell = N / cols, rad = cell * 0.28;
  for (let iy = 0; iy < rows; iy++) for (let ix = 0; ix < cols; ix++) {
    const cx = (ix + 0.5) * cell, cy = (iy + 0.5) * cell;
    gd.fillStyle = '#b89220'; gd.beginPath(); gd.arc(cx, cy, rad * 1.05, 0, 7); gd.fill();
    gd.fillStyle = '#e3c14a'; gd.beginPath(); gd.arc(cx - rad * 0.15, cy - rad * 0.15, rad * 0.72, 0, 7); gd.fill();
    // normal: dome (R = +x, G = +y in tangent space; canvas Y is down so invert G)
    for (let y = -rad - 1; y <= rad + 1; y++) for (let x = -rad - 1; x <= rad + 1; x++) {
      const d = Math.hypot(x, y) / rad; if (d > 1) continue;
      const h = Math.cos(d * Math.PI * 0.5);
      const nx = x / rad, ny = -y / rad; const inv = 1 / Math.max(0.25, Math.hypot(nx * (1 - d), ny * (1 - d), h) || 1);
      const r = 128 + nx * (1 - d) * 110, gch = 128 + ny * (1 - d) * 110, b = 128 + h * 80;
      gn.fillStyle = `rgb(${r|0},${gch|0},${Math.min(255, b)|0})`; gn.fillRect(cx + x, cy + y, 1, 1);
    }
    gr.fillStyle = '#9a9a9a'; gr.beginPath(); gr.arc(cx, cy, rad, 0, 7); gr.fill();
  }
  const map = tex(cd, true, true), nor = tex(cn, false, true), rough = tex(cr, false, true);
  return cache.tac = { map, nor, rough };
}
// dark glossy oil / grease stain
export function oilStain(n = 0) {
  const k = 'oil' + n; if (cache[k]) return cache[k]; seed = 1400 + n * 19; const [c, g] = canvas(256, 256);
  for (let i = 0; i < 16; i++) { const a = rnd() * 6.28, d = rnd() * 50; const x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d * 0.7, r = 22 + rnd() * 55;
    const gr = g.createRadialGradient(x, y, r * 0.15, x, y, r); const col = rnd() < 0.4 ? '18,16,10' : '28,22,12';
    gr.addColorStop(0, `rgba(${col},${0.72 + rnd() * 0.2})`); gr.addColorStop(0.55, `rgba(${col},${0.35})`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
  const t = tex(c); t.userData.oil = true; return cache[k] = t;
}
// muddy boot-print trail (a few overlapping soles fading out)
export function footprints(n = 0) {
  const k = 'fp' + n; if (cache[k]) return cache[k]; seed = 1600 + n * 23; const W = 512, H = 256; const [c, g] = canvas(W, H);
  const sole = (x, y, ang, sc, a) => {
    g.save(); g.translate(x, y); g.rotate(ang); g.scale(sc, sc);
    g.fillStyle = `rgba(${48 + rnd() * 18},${32 + rnd() * 10},${14},${a})`;
    // sole body + heel
    g.beginPath(); g.ellipse(0, -10, 9, 16, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(0, 16, 8, 10, 0, 0, 7); g.fill();
    // treads
    g.fillStyle = `rgba(20,14,8,${a * 0.55})`;
    for (let i = 0; i < 4; i++) g.fillRect(-7, -20 + i * 7, 14, 2.2);
    g.restore();
  };
  let x = 40 + rnd() * 30, y = 90 + rnd() * 70, ang = (rnd() - 0.5) * 0.25;
  for (let i = 0; i < 7; i++) { const side = i % 2 ? 1 : -1; sole(x, y + side * 14, ang + side * 0.05, 1.05 - i * 0.04, 0.42 * (1 - i / 8)); x += 52 + rnd() * 10; y += (rnd() - 0.5) * 10; ang += (rnd() - 0.5) * 0.12; }
  return cache[k] = tex(c);
}
// elongated wet trail (water dragged toward a drain)
export function waterTrail(n = 0) {
  const k = 'wtr' + n; if (cache[k]) return cache[k]; seed = 1800 + n * 11; const W = 512, H = 160; const [c, g] = canvas(W, H);
  const y0 = 80, ang = (rnd() - 0.5) * 0.08;
  for (let i = 0; i < 70; i++) { const t = i / 70; const x = 20 + t * 470, y = y0 + Math.sin(t * 8 + n) * 7 + t * ang * 80; const r = (1 - t * 0.65) * (14 + rnd() * 10);
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(40,48,46,${0.42 * (1 - t * 0.5)})`); gr.addColorStop(1, 'rgba(40,48,46,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  const t = tex(c); t.userData.wet = true; return cache[k] = t;
}
// dark grime skirt that builds up along a wall base (wide, short)
export function grimeSkirt(n = 0) {
  const k = 'grime' + n; if (cache[k]) return cache[k]; seed = 2000 + n * 7; const W = 512, H = 128; const [c, g] = canvas(W, H);
  for (let i = 0; i < 50; i++) { const x = rnd() * W, y = H * (0.15 + rnd() * 0.7), r = 20 + rnd() * 60;
    const gr = g.createRadialGradient(x, y, 0, x, y, r); const col = rnd() < 0.35 ? '50,38,18' : '18,18,14';
    gr.addColorStop(0, `rgba(${col},${0.28 + rnd() * 0.25})`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  // darker along the bottom edge
  const lg = g.createLinearGradient(0, H, 0, 0); lg.addColorStop(0, 'rgba(12,12,10,0.55)'); lg.addColorStop(0.45, 'rgba(12,12,10,0.18)'); lg.addColorStop(1, 'rgba(12,12,10,0)'); g.fillStyle = lg; g.fillRect(0, 0, W, H);
  return cache[k] = tex(c);
}
// dried blood: drag smears, spatter and a smeared handprint (dark red-brown, matte, not gory)
export function blood(n = 0) {
  const k = 'blood' + n; if (cache[k]) return cache[k]; seed = 1200 + n * 29; const W = 512, H = 256; const [c, g] = canvas(W, H);
  const col = (a) => `rgba(${52 + (rnd() * 18) | 0},${10 + (rnd() * 6) | 0},${9},${a})`;
  // drag smear: a tapering streak made of overlapping soft blobs
  const x0 = 60 + rnd() * 60, y0 = 70 + rnd() * 110, len = 260 + rnd() * 140, ang = (rnd() - 0.5) * 0.35;
  for (let i = 0; i < 90; i++) { const t = i / 90; const x = x0 + Math.cos(ang) * len * t + (rnd() - 0.5) * 8, y = y0 + Math.sin(ang) * len * t + Math.sin(t * 6 + n) * 7; const r = (1 - t * 0.75) * (16 + rnd() * 12); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col(0.32 * (1 - t * 0.6))); gr.addColorStop(1, col(0)); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  // pooled start + spatter
  for (let i = 0; i < 6; i++) { const x = x0 + (rnd() - 0.5) * 50, y = y0 + (rnd() - 0.5) * 36, r = 14 + rnd() * 26; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col(0.55)); gr.addColorStop(0.7, col(0.3)); gr.addColorStop(1, col(0)); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  for (let i = 0; i < 140; i++) { g.fillStyle = col(0.2 + rnd() * 0.5); const x = x0 + (rnd() - 0.2) * len * 1.1, y = y0 + (rnd() - 0.5) * 150; g.beginPath(); g.arc(x, y, 0.8 + rnd() * rnd() * 4, 0, 7); g.fill(); }
  if (n % 2 === 1) { g.save(); g.translate(x0 + len * 0.55, y0 + 10); g.rotate(ang + 0.3); g.fillStyle = col(0.42); g.beginPath(); g.ellipse(0, 0, 17, 22, 0, 0, 7); g.fill(); for (let f = 0; f < 4; f++) { g.beginPath(); g.ellipse(-16 + f * 11, -30 - (f === 1 || f === 2 ? 6 : 0), 4.6, 12, (f - 1.5) * 0.12, 0, 7); g.fill(); } g.beginPath(); g.ellipse(-26, -4, 5, 12, -0.9, 0, 7); g.fill(); g.restore(); }
  return cache[k] = tex(c);
}
// rust bleed + water-line stains for walls/ceilings
export function rustBleed(n = 0) {
  const k = 'rust' + n; if (cache[k]) return cache[k]; seed = 1500 + n * 31; const [c, g] = canvas(256, 512);
  for (let i = 0; i < 14; i++) { const x = 20 + rnd() * 216, w = 2 + rnd() * 10, len = 140 + rnd() * 360; const gr = g.createLinearGradient(0, 0, 0, len); const col = rnd() < 0.7 ? '120,58,22' : '70,40,20'; gr.addColorStop(0, `rgba(${col},${0.45 + rnd() * 0.3})`); gr.addColorStop(0.6, `rgba(${col},${0.22 + rnd() * 0.15})`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(x, 0, w, len); }
  for (let i = 0; i < 26; i++) { const x = rnd() * 256, y = rnd() * 80, r = 8 + rnd() * 26; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(110,52,20,.4)'); gr.addColorStop(1, 'rgba(110,52,20,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  return cache[k] = tex(c);
}

// armoured reptile-like scales (overlapping plates, dark green-grey, scuffed edges). Returns { map, bump }.
export function scaleTex() {
  if (cache.scales) return cache.scales; seed = 3131; const N = 512; const [c, g] = canvas(N, N); const [bc, bg] = canvas(N, N);
  g.fillStyle = 'rgb(38,44,40)'; g.fillRect(0, 0, N, N); bg.fillStyle = '#404040'; bg.fillRect(0, 0, N, N);
  const sw = 32, sh = 26;
  for (let row = -1, y = -sh; y < N + sh; row++, y += sh * 0.62) for (let x = (row % 2 ? sw / 2 : 0) - sw; x < N + sw; x += sw) {
    const px = x + (rnd() - 0.5) * 3, py = y + (rnd() - 0.5) * 3, tone = 36 + rnd() * 26;
    const gr = g.createRadialGradient(px, py - 5, 2, px, py, sw * 0.62); gr.addColorStop(0, `rgb(${tone + 22},${tone + 28},${tone + 20})`); gr.addColorStop(0.7, `rgb(${tone},${tone + 6},${tone})`); gr.addColorStop(1, 'rgb(14,18,16)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(px - sw / 2, py - sh / 2); g.quadraticCurveTo(px, py - sh * 0.75, px + sw / 2, py - sh / 2); g.lineTo(px + sw / 2, py + sh * 0.1); g.quadraticCurveTo(px, py + sh * 0.85, px - sw / 2, py + sh * 0.1); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(8,10,9,.85)'; g.lineWidth = 1.6; g.stroke();
    const bgr = bg.createRadialGradient(px, py - 5, 2, px, py, sw * 0.62); bgr.addColorStop(0, '#d0d0d0'); bgr.addColorStop(0.75, '#808080'); bgr.addColorStop(1, '#101010'); bg.fillStyle = bgr; bg.beginPath(); bg.moveTo(px - sw / 2, py - sh / 2); bg.quadraticCurveTo(px, py - sh * 0.75, px + sw / 2, py - sh / 2); bg.lineTo(px + sw / 2, py + sh * 0.1); bg.quadraticCurveTo(px, py + sh * 0.85, px - sw / 2, py + sh * 0.1); bg.closePath(); bg.fill();
    if (rnd() < 0.18) { g.strokeStyle = 'rgba(150,160,150,.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(px - 6, py - 4 + rnd() * 6); g.lineTo(px + 6, py + rnd() * 6); g.stroke(); } }
  for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(10,8,6,${0.12 + rnd() * 0.25})`; g.beginPath(); g.arc(rnd() * N, rnd() * N, 1 + rnd() * 6, 0, 7); g.fill(); }
  const t = tex(c, true, true), b = tex(bc, false, true); return cache.scales = { map: t, bump: b };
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
