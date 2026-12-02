// FAST / high-cut ballistic helmet, built to the wearer: the shell is grown from the actual hood surface
// (ray-sampled), so it sits snug (pads ~9 mm, shell 7 mm) and its rim follows a real high-cut profile.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { texMat } from './body.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const dirOf = (az, el) => V(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// radial table of the hood's outer surface around centre C
export function hoodTable(hoodMeshes, C) {
  const NA = 72, NE = 34, E0 = -1.25, E1 = Math.PI / 2; const rc = new THREE.Raycaster(); const T = [];
  const sides = hoodMeshes.map((m) => { const s = (Array.isArray(m.material) ? m.material : [m.material]).map((x) => x.side); (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.side = THREE.DoubleSide); return s; });
  for (let j = 0; j < NE; j++) { const row = []; const el = E0 + (E1 - E0) * j / (NE - 1);
    for (let i = 0; i < NA; i++) { const az = -Math.PI + 2 * Math.PI * i / NA; const d = dirOf(az, Math.min(el, 1.565)); rc.set(C, d); const h = rc.intersectObjects(hoodMeshes, false); row.push(h.length ? h[h.length - 1].distance : NaN); }
    T.push(row); }
  hoodMeshes.forEach((m, k) => (Array.isArray(m.material) ? m.material : [m.material]).forEach((x, q) => x.side = sides[k][q]));
  // fill holes from neighbours
  for (let it = 0; it < 4; it++) for (let j = 0; j < NE; j++) for (let i = 0; i < NA; i++) if (isNaN(T[j][i])) { let s = 0, c = 0; for (const [dj, di] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const r = T[j + dj] && T[j + dj][(i + di + NA) % NA]; if (r && !isNaN(r)) { s += r; c++; } } if (c) T[j][i] = s / c; }
  const raw = T.map((r) => r.slice());
  // smooth (removes moulding bumps; the helmet bridges over them like the pads do)
  for (let it = 0; it < 3; it++) { const S = T.map((r) => r.slice()); for (let j = 0; j < NE; j++) for (let i = 0; i < NA; i++) { let s = 0, c = 0; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const r = S[j + dj] && S[j + dj][(i + di + NA) % NA]; if (r) { s += r; c++; } } T[j][i] = Math.max(s / c, raw[j][i] - 0.002); } }
  const sample = (tab, az, el) => { let u = ((az + Math.PI) / (2 * Math.PI)) * NA; u = ((u % NA) + NA) % NA; const v = Math.min(NE - 1.001, Math.max(0, (el - E0) / (E1 - E0) * (NE - 1)));
    const i0 = Math.floor(u), i1 = (i0 + 1) % NA, fu = u - i0, j0 = Math.floor(v), fv = v - j0; const a = tab[j0][i0] * (1 - fu) + tab[j0][i1] * fu, b = tab[j0 + 1][i0] * (1 - fu) + tab[j0 + 1][i1] * fu; return a * (1 - fv) + b * fv; };
  return { C, r: (az, el) => sample(T, az, el), raw: (az, el) => sample(raw, az, el) };
}

export function buildFAST(tab, opt = {}) {
  const C = tab.C; const PAD = opt.pad ?? 0.009, TH = opt.th ?? 0.0075; const g = new THREE.Group();
  const col = opt.color ?? 0x474d36;
  const paint = texMat('acg_rubber', col, { rep: 10, rough: 0.82, ns: 0.45, key: 'fastpaint' }).clone(); paint.map = null; paint.color.set(col); paint.roughness = 0.86; paint.roughnessMap = null;
  const loop = texMat('acg_cordura', 0xffffff, { rep: 30, rough: 1.0, ns: 1.2, key: 'fastloop' }).clone(); loop.map = null; loop.color.set(opt.loopColor ?? 0x5d644a); loop.normalScale.set(0.9, 0.9); loop.roughness = 1; loop.roughnessMap = null; loop.envMapIntensity = 0.2;
  const liner = new THREE.MeshStandardMaterial({ color: 0x1a1a19, roughness: 0.95 });
  const padM = texMat('acg_cloth', 0x232421, { rep: 18, rough: 1, ns: 1, key: 'fastpad' });
  const poly = new THREE.MeshStandardMaterial({ color: 0x161718, roughness: 0.55, metalness: 0.05 });
  const screwM = new THREE.MeshStandardMaterial({ color: 0x2a2b2c, roughness: 0.35, metalness: 0.85 });
  const trimM = new THREE.MeshStandardMaterial({ color: 0x121212, roughness: 0.75 });
  const cordM = new THREE.MeshStandardMaterial({ color: 0x0e0e0e, roughness: 0.7 });
  const webM = texMat('acg_cordura', 0x1d1e1b, { rep: 40, rough: 0.95, ns: 1.0, key: 'fastweb' }); webM.side = THREE.DoubleSide;

  // --- rim: height above C (metres) as a function of azimuth: brow, temple sweep, high ear cut, nape ---
  const rimY = opt.rimY || ((az) => { const a = Math.abs(az); const brow = opt.brow ?? 0.03, ear = opt.ear ?? 0.058, nape = opt.nape ?? -0.035;
    if (a < 0.62) return brow; if (a < 1.05) return brow + (ear - brow) * sst(0.62, 1.05, a); if (a < 1.85) return ear - 0.004 * Math.sin((a - 1.05) / 0.8 * Math.PI); if (a < 2.45) return ear + (nape - ear) * sst(1.85, 2.45, a); return nape; });
  const R = (az, el, off) => tab.r(az, el) + off;
  const elAtY = (az, y, off) => { let el = 0; for (let k = 0; k < 8; k++) { const r = R(az, el, off); el = Math.asin(Math.max(-0.99, Math.min(0.99, y / r))); } return el; };
  const rimEl = (az, off = PAD + TH) => elAtY(az, rimY(az), off);
  const pt = (az, el, off) => C.clone().addScaledVector(dirOf(az, el), R(az, el, off));
  const elT = (az, t, off) => { const e0 = rimEl(az, off); return e0 + (Math.PI / 2 - 0.0001 - e0) * (1 - (1 - t) ** 1.25); };
  // point at "height h above the rim" along the shell (h in metres of arc)
  const above = (az, h, off) => { const e0 = rimEl(az, PAD + TH); const r = R(az, e0, off); return { el: e0 + h / r }; };

  // --- shell (outer + inner + rolled edge) ---
  const NA = 120, NT = 30;
  const surf = (off, flip) => { const pos = [], uv = [], idx = [];
    for (let j = 0; j <= NT; j++) for (let i = 0; i <= NA; i++) { const az = -Math.PI + 2 * Math.PI * i / NA; const t = j / NT; const p = pt(az, elT(az, t, off), off); pos.push(p.x, p.y, p.z); uv.push(i / NA * 6, t * 2.2); }
    for (let j = 0; j < NT; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + 1, c = a + NA + 1, d = c + 1; if (flip) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals(); return geo; };
  const outer = new THREE.Mesh(surf(PAD + TH, true), paint); const inner = new THREE.Mesh(surf(PAD, false), liner); g.add(outer, inner);
  // rubber edge trim (U-channel rolled over the rim)
  const rimPts = []; for (let i = 0; i < 160; i++) { const az = -Math.PI + 2 * Math.PI * i / 160; rimPts.push(pt(az, rimEl(az, PAD + TH * 0.5), PAD + TH * 0.5)); }
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rimPts, true), 320, TH * 0.5 + 0.0018, 10, true), trimM));
  // pad edges visible between liner and hood just inside the rim
  { const pos = [], idx = []; const N = 160; for (let i = 0; i <= N; i++) { const az = -Math.PI + 2 * Math.PI * i / N; const e = rimEl(az, PAD) + 0.05; const a = pt(az, e, PAD - 0.0005), b = pt(az, e, 0.0015); pos.push(a.x, a.y, a.z, b.x, b.y, b.z); if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); const uv = []; for (let i = 0; i <= N; i++) uv.push(i / N * 30, 0, i / N * 30, 0.3); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); const m = new THREE.Mesh(geo, padM); m.material = padM.clone(); m.material.side = THREE.DoubleSide; g.add(m); }

  // --- sweep a profile along the shell: path(s) -> {az, el}, profile [[b, n], ...] closed polygon (b across, n outward) ---
  const sweep = (path, N, prof, mat, base) => { const pos = [], idx = []; const P = [], F = [];
    for (let k = 0; k <= N; k++) { const s = k / N; const { az, el } = path(s); const p = pt(az, el, base); const n = dirOf(az, el); P.push(p); F.push(n); }
    for (let k = 0; k <= N; k++) { const T = P[Math.min(N, k + 1)].clone().sub(P[Math.max(0, k - 1)]).normalize(); const n = F[k].clone().addScaledVector(T, -F[k].dot(T)).normalize(); const b = new THREE.Vector3().crossVectors(T, n).normalize(); F[k] = { n, b, T }; }
    const M = prof.length; let vi = 0;
    for (let e = 0; e < M; e++) { const [b0, n0] = prof[e], [b1, n1] = prof[(e + 1) % M];
      for (let k = 0; k <= N; k++) { const { n, b } = F[k]; const p0 = P[k].clone().addScaledVector(b, b0).addScaledVector(n, n0), p1 = P[k].clone().addScaledVector(b, b1).addScaledVector(n, n1); pos.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z); if (k < N) { const a = vi + k * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
      vi += (N + 1) * 2; }
    // end caps
    for (const k of [0, N]) { const { n, b } = F[k]; const c0 = pos.length / 3; for (const [bb, nn] of prof) { const p = P[k].clone().addScaledVector(b, bb).addScaledVector(n, nn); pos.push(p.x, p.y, p.z); } for (let e = 1; e < M - 1; e++) { if (k === 0) idx.push(c0, c0 + e, c0 + e + 1); else idx.push(c0, c0 + e + 1, c0 + e); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, mat); g.add(m); return { m, P, F }; };

  // --- ARC side rails (T-channel), following the rim over the ear cut, 3 screws each ---
  const railProf = [[-0.0105, 0], [-0.0105, 0.0055], [-0.0085, 0.0075], [-0.0032, 0.0075], [-0.0032, 0.0048], [0.0032, 0.0048], [0.0032, 0.0075], [0.0085, 0.0075], [0.0105, 0.0055], [0.0105, 0]];
  for (const sx of [-1, 1]) { const a0 = 0.78, a1 = 2.25; const path = (s) => { const az = sx * (a0 + (a1 - a0) * s); return { az, el: above(az, 0.0175, PAD + TH).el }; };
    const r = sweep(path, 40, railProf, poly, PAD + TH - 0.0008);
    for (const s of [0.1, 0.5, 0.9]) { const k = Math.round(s * 40); const { n } = r.F[k]; const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.0016, 12), screwM); sc.position.copy(r.P[k]).addScaledVector(n, 0.0052); sc.quaternion.setFromUnitVectors(V(0, 1, 0), n); g.add(sc); } }

  // --- bungee shock cords along the upper sides, hooked front and rear ---
  for (const sx of [-1, 1]) { const pts = []; for (let k = 0; k <= 30; k++) { const az = sx * (1.1 + 1.1 * k / 30); pts.push(pt(az, above(az, 0.042 + 0.004 * Math.sin(k / 30 * Math.PI), PAD + TH).el, PAD + TH + 0.0026)); }
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.0022, 6), cordM));
    for (const k of [0, 30]) { const az = sx * (1.1 + 1.1 * k / 30); const el = above(az, 0.042, PAD + TH).el; const n = dirOf(az, el); const hk = new THREE.Mesh(new RoundedBoxGeometry(0.009, 0.007, 0.004, 2, 0.0015), poly); hk.position.copy(pt(az, el, PAD + TH + 0.002)); hk.lookAt(hk.position.clone().add(n)); g.add(hk); } }

  // --- conforming patch (hook-and-loop panels, shroud plate): grid in a local frame projected onto the shell ---
  const patch = (frame, w, h, off, thick, mat, round = 0.006, N = 14) => { const { f, u, v } = frame; const pos = [], uv = [], idx = [];
    const r0 = R(Math.atan2(f.x, f.z), Math.asin(f.y), off); const proj = (a, b, o) => { const d = f.clone().addScaledVector(u, a / r0).addScaledVector(v, b / r0).normalize(); const az = Math.atan2(d.x, d.z), el = Math.asin(d.y); return pt(az, el, o); };
    const ring = []; // rounded-rect outline
    const RN = 6; const cs = [[w / 2 - round, h / 2 - round, 0], [-w / 2 + round, h / 2 - round, Math.PI / 2], [-w / 2 + round, -h / 2 + round, Math.PI], [w / 2 - round, -h / 2 + round, Math.PI * 1.5]];
    for (const [cx, cy, a0] of cs) for (let k = 0; k <= RN; k++) { const a = a0 + Math.PI / 2 * k / RN; ring.push([cx + Math.cos(a) * round, cy + Math.sin(a) * round]); }
    { const pl = ring.slice(); pl.push(pl[0]); const res = []; const step = 0.004; for (let k = 0; k < pl.length - 1; k++) { const [x0, y0] = pl[k], [x1, y1] = pl[k + 1]; const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / step)); for (let q = 0; q < n; q++) res.push([x0 + (x1 - x0) * q / n, y0 + (y1 - y0) * q / n]); } ring.length = 0; ring.push(...res); }
    // top face: fan of rings scaled toward centre
    const L = 10; for (let l = 0; l <= L; l++) { const s = Math.max(0.02, 1 - l / L); for (const [a, b] of ring) { const p = proj(a * s, b * s, off + thick); pos.push(p.x, p.y, p.z); uv.push(a / 0.04 + 0.5, b / 0.04 + 0.5); } }
    const M = ring.length; for (let l = 0; l < L; l++) for (let k = 0; k < M; k++) { const a = l * M + k, b = l * M + (k + 1) % M, c = a + M, d = b + M; idx.push(a, b, c, b, d, c); }
    const top = new THREE.BufferGeometry(); top.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); top.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); top.setIndex(idx); top.computeVertexNormals();
    // side wall
    const sp = [], si = []; for (const [a, b] of ring) { const p = proj(a, b, off + thick), q = proj(a, b, off - 0.0006); sp.push(p.x, p.y, p.z, q.x, q.y, q.z); } for (let k = 0; k < M; k++) { const a = k * 2, b = ((k + 1) % M) * 2; si.push(a, b, a + 1, b, b + 1, a + 1); }
    const side = new THREE.BufferGeometry(); side.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); side.setIndex(si); side.computeVertexNormals();
    // orient: make sure the top faces outward
    { const P = top.attributes.position, N = top.attributes.normal; const p = new THREE.Vector3().fromBufferAttribute(P, 0).sub(C), n = new THREE.Vector3().fromBufferAttribute(N, 0); if ((n.dot(p) < 0) !== !!window.HFLIP) { const ix = top.index.array; for (let t = 0; t < ix.length; t += 3) { const q = ix[t + 1]; ix[t + 1] = ix[t + 2]; ix[t + 2] = q; } top.computeVertexNormals(); const jx = side.index.array; for (let t = 0; t < jx.length; t += 3) { const q = jx[t + 1]; jx[t + 1] = jx[t + 2]; jx[t + 2] = q; } side.computeVertexNormals(); } }
    const m = new THREE.Mesh(top, mat), s2 = new THREE.Mesh(side, mat); g.add(m, s2); if (window.HDBG) console.log('patch', w, h, new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3()).toArray().map((a) => a.toFixed(3)).join(',')); return { proj }; };
  const frameAt = (az, el, roll = 0) => { const f = dirOf(az, el); let u = new THREE.Vector3().crossVectors(V(0, 1, 0), f); if (u.lengthSq() < 1e-4) u = V(1, 0, 0); u.normalize(); const v = new THREE.Vector3().crossVectors(f, u).normalize(); if (roll) { u.applyAxisAngle(f, roll); v.applyAxisAngle(f, roll); } return { f, u, v }; };
  // top loop panel (front-back strip on the crown), rear panel, side panels above the rails
  { const f = frameAt(0, 1.2); patch(f, 0.075, 0.16, PAD + TH, 0.0018, loop, 0.012); }
  { const az = Math.PI; const el = above(az, 0.045, PAD + TH).el; patch(frameAt(az, el), 0.11, 0.045, PAD + TH, 0.0018, loop, 0.008); }
  for (const sx of [-1, 1]) { const az = sx * 1.55; const el = above(az, 0.033, PAD + TH).el; patch(frameAt(az, el), 0.06, 0.022, PAD + TH, 0.0016, loop, 0.005); }

  // --- NVG shroud (3-hole), with the mount socket ---
  { const az = 0; const el = above(az, 0.024, PAD + TH).el; const fr = frameAt(az, el); const sh = patch(fr, 0.072, 0.042, PAD + TH, 0.003, poly, 0.01);
    const c = sh.proj(0, -0.002, PAD + TH + 0.003); const n = fr.f;
    const sock = new THREE.Mesh(new RoundedBoxGeometry(0.03, 0.018, 0.007, 2, 0.002), poly); sock.position.copy(c).addScaledVector(n, 0.0028); sock.lookAt(sock.position.clone().add(n)); g.add(sock);
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.008, 0.002), new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.9 })); slot.position.copy(c).addScaledVector(n, 0.0064); slot.lookAt(slot.position.clone().add(n)); g.add(slot);
    for (const [a, b] of [[-0.026, 0.012], [0.026, 0.012], [0, 0.016]]) { const p = sh.proj(a, b, PAD + TH + 0.003); const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.0026, 0.0026, 0.0014, 10), screwM); sc.position.copy(p).addScaledVector(n, 0.0006); sc.quaternion.setFromUnitVectors(V(0, 1, 0), n); g.add(sc); } }

  // --- retention: 4-point harness (front + rear yokes to a buckle below the ear, strap under the chin over the hood) ---
  if (opt.chin !== false) { const band = (pts, w, mat) => { const pos = [], idx = []; const N = pts.length - 1;
      for (let i = 0; i <= N; i++) { const p = pts[i]; const T = pts[Math.min(N, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize(); const n = p.clone().sub(C).normalize(); const b = new THREE.Vector3().crossVectors(T, n).normalize(); for (const s of [-1, 1]) { const q = p.clone().addScaledVector(b, s * w / 2); pos.push(q.x, q.y, q.z); } if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); const uv = []; for (let i = 0; i <= N; i++) uv.push(i / N * 6, 0, i / N * 6, 0.2); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.add(new THREE.Mesh(geo, mat)); };
    const onHood = (az, el, o = 0.0035) => C.clone().addScaledVector(dirOf(az, el), tab.raw(az, el) + o);
    for (const sx of [-1, 1]) { const jaz = sx * 1.62, jel = opt.jel ?? -0.42; const J = onHood(jaz, jel, 0.006);
      for (const az0 of [sx * (opt.yf ?? 1.22), sx * (opt.yb ?? 2.1)]) { const e0 = rimEl(az0, PAD); const A0 = pt(az0, e0 + 0.03, PAD + 0.0005); const pts = []; for (let k = 0; k <= 10; k++) { const s = k / 10; const az = az0 + (jaz - az0) * s, el = e0 + 0.03 + (jel - e0 - 0.03) * s; pts.push(k === 0 ? A0 : onHood(az, el, 0.0045)); } pts[10] = J.clone(); band(pts, 0.014, webM); }
      const bk = new THREE.Mesh(new RoundedBoxGeometry(0.02, 0.026, 0.007, 2, 0.003), poly); bk.position.copy(J).addScaledVector(J.clone().sub(C).normalize(), 0.002); bk.lookAt(bk.position.clone().add(J.clone().sub(C))); g.add(bk); }
    const pts = []; for (let k = 0; k <= 24; k++) { const s = k / 24; const az = -1.62 + 3.24 * s; const el = (opt.jel ?? -0.42) - (opt.chinDrop ?? 0.55) * Math.sin(s * Math.PI); pts.push(onHood(az, el, 0.004)); } band(pts, 0.016, webM); }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.userData.rimY = rimY; return g; }
