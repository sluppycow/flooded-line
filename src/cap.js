// Baseball-style FBI cap, built to the wearer: the crown is grown from the actual GP-5 hood surface
// (ray-sampled radial table), so it sits directly on the rubber with no gaps and no clipping.
import * as THREE from 'three';
import { texMat, decalMat, printTex } from './body.js';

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


// opt.brow: height of the front edge above the table centre C; opt.seed unused
export function buildCap(tab, opt = {}) {
  const C = tab.C; const g = new THREE.Group();
  const navy = texMat('acg_cloth', 0x27375c, { rep: 10, rough: 0.92, ns: 0.9, key: 'capnavy' });
  const navyDk = new THREE.MeshStandardMaterial({ color: 0x0b0f17, roughness: 0.9 }); const bind = new THREE.MeshStandardMaterial({ color: 0x5b6f9a, roughness: 0.75 });
  const under = new THREE.MeshStandardMaterial({ color: 0x0c0d0e, roughness: 0.95, side: THREE.DoubleSide });
  const thread = new THREE.MeshStandardMaterial({ color: 0x0a0d14, roughness: 0.8 });
  const webM = texMat('acg_cordura', 0x2c3b5c, { rep: 12, rough: 0.9, ns: 0.8, key: 'capweb' });
  const metal = new THREE.MeshStandardMaterial({ color: 0x23262a, roughness: 0.4, metalness: 0.85 });
  navy.side = THREE.FrontSide;
  const brow = (opt.brow ?? 0.045) + 0.004;
  // lower edge height above C: front brow, a little lower over the temples, lowest at the back
  const rimY = (az) => { const a = Math.abs(az); return brow - 0.016 * sst(0.5, 1.6, a) - 0.034 * sst(1.6, 2.9, a); };
  const OFF = 0.0035;       // fabric rests on the rubber
  const TH = 0.0032;        // fabric thickness
  const puff = (az, t) => (0.0085 + 0.005 * Math.max(0, Math.cos(az))) * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.9) ; // crown is slightly fuller than the head
  const R = (az, el, off) => tab.r(az, el) + off;
  const elAtY = (az, y, off) => { let el = 0; for (let k = 0; k < 8; k++) { const r = R(az, el, off); el = Math.asin(Math.max(-0.99, Math.min(0.99, y / r))); } return el; };
  const elT = (az, t) => { const e0 = elAtY(az, rimY(az), OFF); return e0 + (Math.PI / 2 - 0.0001 - e0) * t; };
  const P = (az, t, extra = 0) => { const el = elT(az, t); return C.clone().addScaledVector(dirOf(az, el), R(az, el, OFF + puff(az, t) + extra)); };
  const NA = 144, NT = 36;
  const surf = (extra, flip, uvs = true) => { const pos = [], uv = [], idx = [];
    for (let j = 0; j <= NT; j++) for (let i = 0; i <= NA; i++) { const az = -Math.PI + 2 * Math.PI * i / NA; const t = j / NT; const p = P(az, t, extra); pos.push(p.x, p.y, p.z); uv.push(i / NA * 8, t * 3); }
    for (let j = 0; j < NT; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + 1, c = a + NA + 1, d = c + 1; if (flip) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals(); return geo; };
  const outer = new THREE.Mesh(surf(TH, true), navy), inner = new THREE.Mesh(surf(0, false), under); outer.castShadow = true; g.add(outer, inner);
  // folded lower edge: a thin rolled band hides the cut edge between outer and inner shell
  { const pts = []; for (let i = 0; i < 180; i++) { const az = -Math.PI + 2 * Math.PI * i / 180; pts.push(P(az, 0, TH * 0.5)); } g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 360, TH * 0.55, 8, true), bind)); }
  // six panel seams (raised, stitched) + top button + eyelets
  for (let k = 0; k < 6; k++) { const az = k * Math.PI / 3 - Math.PI; const pts = []; for (let s = 0; s <= 20; s++) pts.push(P(az, 0.04 + 0.95 * s / 20, TH + 0.0004)); const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.0011, 6, false), thread); g.add(tube); }
  { const top = P(0, 1, TH); const b = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), navy); b.scale.y = 0.55; b.position.copy(top); g.add(b);
    for (let k = 0; k < 6; k++) { const az = k * Math.PI / 3 - Math.PI + Math.PI / 6; const p = P(az, 0.9, TH); const e = new THREE.Mesh(new THREE.CylinderGeometry(0.0016, 0.0016, 0.0016, 8), metal); e.position.copy(p); e.quaternion.setFromUnitVectors(V(0, 1, 0), p.clone().sub(C).normalize()); g.add(e); } }
  // --- FBI patch: draped on the front crown (same surface function, so it cannot float or cut in) ---
  { const A0 = 0.46, T0 = 0.14, T1 = 0.62, N = 14, M = 6; const pos = [], uv = [], idx = [];
    for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const az = -A0 + 2 * A0 * i / N; const t = T0 + (T1 - T0) * j / M; const p = P(az, t, TH + 0.0007); pos.push(p.x, p.y, p.z); uv.push(i / N, 1 - j / M); }
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const pm = decalMat(printTex('FBI', '#f3d84a', 512, 200, '900 180px Arial Black, Arial'), { rough: 0.85 }); pm.polygonOffset = true; pm.polygonOffsetFactor = -2; pm.polygonOffsetUnits = -2; const fbi = new THREE.Mesh(geo, pm); g.add(fbi); }
  // --- bill: stiff curved visor, set into the front of the crown ---
  { const SPAN = 1.12, LEN = opt.bill ?? 0.098, NU = 36, NV = 10; const top = [], bot = [], idxs = []; const pos = [], uv = [];
    const rimPt = (az) => { const p = P(az, 0, 0); return p; };
    const grid = (dy) => { const arr = []; for (let j = 0; j <= NV; j++) { const row = []; const f = j / NV; for (let i = 0; i <= NU; i++) { const u = -1 + 2 * i / NU; const az = u * SPAN; const base = rimPt(az); const dirH = V(Math.sin(az * 0.78), 0, Math.cos(az * 0.78)); // fan out a little less than the radial direction (real bills are flatter)
          const len = LEN * Math.pow(Math.max(0, Math.cos(u * Math.PI / 2)), 0.55) * (0.82 + 0.18 * Math.cos(u * Math.PI / 2)); const along = len * f;
          const p = base.clone().addScaledVector(dirH, along); p.y += -0.016 * f - 0.022 * u * u * f * f + dy + 0.004 * Math.sin(f * Math.PI) * (1 - u * u) * 0.5; row.push(p); } arr.push(row); } return arr; };
    const T = grid(0.0), B = grid(-0.0058);
    const push = (G, flipU) => { const o = pos.length / 3; for (const row of G) for (const p of row) pos.push(p.x, p.y, p.z); for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) uv.push(i / NU * 3, j / NV * 1.5); return o; };
    const oT = push(T), oB = push(B); const idx = [];
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = oT + j * (NU + 1) + i, b = a + 1, c = a + NU + 1, d = c + 1; idx.push(a, c, b, b, c, d); const a2 = oB + j * (NU + 1) + i, b2 = a2 + 1, c2 = a2 + NU + 1, d2 = c2 + 1; idx.push(a2, b2, c2, b2, d2, c2); }
    // edge wall (outer rim of the bill) joins top and bottom skins
    const eo = pos.length / 3; for (let i = 0; i <= NU; i++) { const t = T[NV][i], b = B[NV][i]; pos.push(t.x, t.y, t.z, b.x, b.y, b.z); uv.push(i / NU, 0, i / NU, 0.1); } for (let i = 0; i < NU; i++) { const a = eo + i * 2, b = a + 1, c = a + 2, d = a + 3; idx.push(a, b, c, b, d, c); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const billM = navy.clone(); billM.side = THREE.DoubleSide; const bill = new THREE.Mesh(geo, billM); bill.castShadow = true; g.add(bill);
    // sewn edge: row of parallel stitch lines just inside the bill edge + a rolled welt
    for (const k of [NV - 0.0, NV - 1]) { const pts = []; for (let i = 0; i <= NU; i++) pts.push(T[Math.min(NV, k)][i].clone().add(V(0, 0.0007, 0))); }
    const welt = []; for (let i = 0; i <= NU; i++) { const t = T[NV][i], b = B[NV][i]; welt.push(t.clone().add(b).multiplyScalar(0.5)); } g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(welt), 120, 0.0026, 6, false), bind));
    for (const f of [0.86, 0.93]) { const j = Math.round(NV * f); const pts = []; for (let i = 2; i <= NU - 2; i++) pts.push(T[j][i].clone().add(V(0, 0.0006, 0))); g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 100, 0.0006, 4, false), thread)); }
    // sweat-band edge where the bill meets the crown (soft piping)
    const pp = []; for (let i = 0; i <= NU; i++) pp.push(T[0][i].clone().add(V(0, 0.0012, 0))); g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pp), 100, 0.0016, 5, false), navyDk)); }
  // --- rear adjustable strap: webbing band across the back opening of the crown, with tail and slide buckle ---
  { const A0 = 0.46, rim0 = 0.0, rim1 = 0.026; const band = (a0, a1, h0, h1, extra, mat, N = 24) => { const pos = [], uv = [], idx = []; const M = 3;
      for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const az = Math.PI + a0 + (a1 - a0) * i / N; const el0 = elAtY(az, rimY(az) + h0, OFF), el1 = elAtY(az, rimY(az) + h1, OFF); const el = el0 + (el1 - el0) * j / M; const e0 = elAtY(az, rimY(az), OFF); const tt = Math.max(0, (el - e0) / (Math.PI / 2 - e0)); const r = R(az, el, OFF + puff(az, tt) + TH + extra); const p = C.clone().addScaledVector(dirOf(az, el), r); pos.push(p.x, p.y, p.z); uv.push(i / N * 4, j / M); }
      for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, mat); m.castShadow = true; return m; };
    // fixed side tabs + overlapping adjustable tail, layered 0.8 mm apart
    g.add(band(-A0, -0.08, 0.004, 0.030, 0.0004, webM)); g.add(band(0.08, A0, 0.004, 0.030, 0.0004, webM));
    const tail = band(-0.30, 0.34, 0.006, 0.028, 0.0012, webM); g.add(tail);
    // slide buckle (flat metal frame) on the tail
    { const az = Math.PI + 0.26, el = elAtY(az, rimY(az) + 0.017, OFF); const e0 = elAtY(az, rimY(az), OFF); const tt = (el - e0) / (Math.PI / 2 - e0); const p = C.clone().addScaledVector(dirOf(az, el), R(az, el, OFF + puff(az, tt) + TH + 0.003)); const n = p.clone().sub(C).normalize();
      const frame = new THREE.Group(); const bar = (w, h, x, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.0016), metal); m.position.set(x, y, 0); frame.add(m); };
      bar(0.016, 0.0018, 0, 0.011); bar(0.016, 0.0018, 0, -0.011); bar(0.0018, 0.024, -0.0071, 0); bar(0.0018, 0.024, 0.0071, 0); bar(0.014, 0.0016, 0, 0);
      frame.position.copy(p); frame.up.set(0, 1, 0); frame.lookAt(p.clone().add(n));
      g.add(frame); } }
  g.traverse((o) => { if (o.isMesh) { o.receiveShadow = true; o.frustumCulled = false; } });
  return g;
}
