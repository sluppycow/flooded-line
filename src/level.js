// Level: flooded Harlow Line. World x = along the tunnel, y = up, gameplay plane z = 0.
// Builds visual geometry (merged per material) plus 2D collision data.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { A, pbr, cloneModel } from './assets.js';
import * as CT from './ctex.js';

export const ZB = -3.6, ZF = 3.6;
export const L = { surfaces: [], walls: [], ceilings: [], ladders: [], waters: [], doors: [], interact: [], lights: [], triggers: [], pickups: [], fades: [], spawns: [], group: null, flick: [], waterMeshes: [], halos: [], anim: [], deeps: [] };
let M = {}; let buckets = new Map(); let G;

// ---------------- collision data ----------------
const surf = (x0, x1, y0, y1 = y0, mat = 'concrete', o = {}) => L.surfaces.push({ x0, x1, y0, y1, mat, ...o });
const wall = (x, y0, y1, o = {}) => { const w = { x, y0, y1, on: true, ...o }; L.walls.push(w); return w; };
const ceil = (x0, x1, y) => L.ceilings.push({ x0, x1, y });
const ladder = (x, y0, y1) => L.ladders.push({ x, y0, y1 });
const water = (x0, x1, y, o = {}) => { const w = { x0, x1, y, base: y, ...o }; L.waters.push(w); return w; };
export function surfY(s, x) { return s.y0 + (s.y1 - s.y0) * ((x - s.x0) / (s.x1 - s.x0)); }
// highest floor at x that is at or below y+tol
export function groundAt(x, y, tol = 0.4, nf = false) {
  let best = null, by = -1e9;
  for (const s of L.surfaces) { if (x < s.x0 || x > s.x1 || (nf && s.float)) continue; const sy = surfY(s, x); if (sy <= y + tol && sy > by) { by = sy; best = s; } }
  return best ? { y: by, s: best } : null;
}
export function ceilingAt(x, y) { let c = 1e9; for (const s of L.ceilings) if (x >= s.x0 && x <= s.x1 && s.y > y && s.y < c) c = s.y; return c; }
export function waterAt(x) { let w = -1e9; for (const s of L.waters) if (x >= s.x0 && x <= s.x1 && s.y > w) w = s.y; return w; }
// first blocking wall when moving from x0 to x1 with body span [y, y+h]
export function blockX(x0, x1, y, h) {
  for (const w of L.walls) { if (!w.on) continue; if (y + h <= w.y0 + 0.02 || y >= w.y1 - 0.02) continue;
    if (x0 <= w.x && x1 > w.x) return { x: w.x - 0.001, w }; if (x0 >= w.x && x1 < w.x) return { x: w.x + 0.001, w }; }
  return null;
}
// 2D ray vs level (walls, floors, ceilings). Returns distance & surface info.
export function rayLevel(ox, oy, dx, dy, maxD) {
  let best = maxD, hit = null;
  for (const w of L.walls) { if (!w.on || Math.abs(dx) < 1e-6) continue; const t = (w.x - ox) / dx; if (t <= 0.01 || t >= best) continue; const y = oy + dy * t; if (y >= w.y0 && y <= w.y1) { best = t; hit = { t, x: w.x, y, nx: -Math.sign(dx), ny: 0, mat: w.mat || 'concrete' }; } }
  for (const s of L.surfaces) { // segment intersection
    const ex = s.x1 - s.x0, ey = s.y1 - s.y0; const den = dx * ey - dy * ex; if (Math.abs(den) < 1e-9) continue;
    const t = ((s.x0 - ox) * ey - (s.y0 - oy) * ex) / den, u = ((s.x0 - ox) * dy - (s.y0 - oy) * dx) / den;
    if (t > 0.01 && t < best && u >= 0 && u <= 1) { if (dy > 0 && !s.solidBelow) continue; best = t; const l = Math.hypot(ex, ey); hit = { t, x: ox + dx * t, y: oy + dy * t, nx: -ey / l, ny: ex / l, mat: s.mat }; } }
  for (const c of L.ceilings) { if (dy <= 0) continue; const t = (c.y - oy) / dy; if (t <= 0.01 || t >= best) continue; const x = ox + dx * t; if (x >= c.x0 && x <= c.x1) { best = t; hit = { t, x, y: c.y, nx: 0, ny: -1, mat: 'concrete' }; } }
  return hit;
}

// ---------------- geometry helpers ----------------
function add(geo, mat) { if (!buckets.has(mat)) buckets.set(mat, []); buckets.get(mat).push(geo); }
// world-UV box: tile = metres per texture repeat
function box(x0, x1, y0, y1, z0, z1, mat, tile = 2, o = {}) {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)); const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i);
    if (ax > 0.5) uv.setXY(i, Z / tile, Y / tile); else if (ay > 0.5) uv.setXY(i, X / tile, Z / tile); else uv.setXY(i, X / tile, Y / tile); }
  if (o.rotZ) { g.translate(-(x0 + x1) / 2, -(y0 + y1) / 2, 0); g.rotateZ(o.rotZ); g.translate((x0 + x1) / 2, (y0 + y1) / 2, 0); }
  if (o.mesh) { const m = new THREE.Mesh(g, mat); m.receiveShadow = true; G.add(m); return m; }
  add(g, mat); return g;
}
function cyl(x, y, z, r, len, axis, mat, seg = 12, tile = 1) {
  const g = new THREE.CylinderGeometry(r, r, len, seg, 1, false); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * r * 6.28 / tile, uv.getY(i) * len / tile);
  if (axis === 'x') g.rotateZ(Math.PI / 2); else if (axis === 'z') g.rotateX(Math.PI / 2); g.translate(x, y, z); add(g, mat); return g;
}
function plane(x, y, z, w, h, mat, ry = 0, rx = 0) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); G.add(m); return m; }
function decal(tex, x, y, z, w, h, o = {}) { const paint = !!(tex.userData && tex.userData.bump); const m = new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: paint ? 0.93 : (o.rough ?? 0.7), metalness: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, emissive: o.emissive || 0x000000, emissiveMap: o.emissive ? tex : null, emissiveIntensity: o.ei ?? 1, bumpMap: paint ? tex.userData.bump : null, bumpScale: paint ? 1.6 : 1, envMapIntensity: paint ? 0.12 : 1 }); return plane(x, y, z, w, h, m, o.ry || 0, o.rx || 0); }
function prop(name, x, y, z, s = 1, ry = 0) { const o = cloneModel(name); o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.y = ry; G.add(o); return o; }
// light record; actual THREE lights come from a pool assigned to the nearest records each frame
function light(x, y, z, color, intensity, dist, o = {}) { const l = { pos: new THREE.Vector3(x, y, z), color: new THREE.Color(color), intensity, dist, flicker: o.flicker || 0, dead: !!o.dead, mats: o.mats || [], phase: Math.random() * 100, cur: intensity, halo: null, kind: o.kind || 'fluo' }; L.lights.push(l); return l; }
function halo(l, size, col = '255,244,225') { const sm = new THREE.SpriteMaterial({ map: CT.glowSprite(col), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.55, fog: true }); const s = new THREE.Sprite(sm); s.position.copy(l.pos); s.scale.setScalar(size); G.add(s); l.halo = s; L.halos.push(s); return s; }

// fluorescent fixture: real model + emissive tube + light record
function fluo(x, y, z, o = {}) {
  const f = prop('mounted_fluorescent_lights', x, y, z, 1.0, Math.PI / 2);
  const em = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: o.dead ? 0x000000 : 0xf2f5ff, emissiveIntensity: o.dead ? 0 : 2.2 });
  const tube = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.035, 0.09), em); tube.position.set(x, y - 0.05, z); G.add(tube);
  const l = light(x, y - 0.35, z + 0.6, o.color || 0xdfe9ff, o.i ?? 9, o.dist ?? 11, { flicker: o.flicker, dead: o.dead, mats: [em] });
  if (!o.dead) halo(l, 2.2);
  return l;
}
function bulb(x, y, z, o = {}) {
  prop('caged_hanging_light', x, y, z, 0.7);
  const em = new THREE.MeshStandardMaterial({ color: 0x332211, emissive: 0xffc27a, emissiveIntensity: o.dead ? 0 : 3 });
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), em); b.position.set(x, y - 0.38, z); G.add(b);
  const l = light(x, y - 0.42, z + 0.3, 0xffc896, o.i ?? 7, o.dist ?? 9, { flicker: o.flicker, mats: [em], kind: 'bulb' }); halo(l, 1.6, '255,190,120'); return l;
}

// ---------------- section builders ----------------
function trackBed(x0, x1, o = {}) {
  const z0 = o.z0 ?? ZB, z1 = o.z1 ?? ZF;
  box(x0, x1, -0.6, 0, z0, z1, M.gravel, 1.6);
  // ties (sleepers) as an instanced mesh, rails as long boxes
  const n = Math.floor((x1 - x0) / 0.62); const tieG = new THREE.BoxGeometry(0.24, 0.16, 2.6); const im = new THREE.InstancedMesh(tieG, M.tie, n); const m4 = new THREE.Matrix4(); const q = new THREE.Quaternion(); const e = new THREE.Euler();
  const zc = o.zc ?? 0;
  for (let i = 0; i < n; i++) { const x = x0 + 0.31 + i * 0.62; e.set((Math.random() - 0.5) * 0.04, (Math.random() - 0.5) * 0.07, 0); q.setFromEuler(e); m4.compose(new THREE.Vector3(x, 0.05, zc), q, new THREE.Vector3(1, 1, 1)); im.setMatrixAt(i, m4); }
  im.receiveShadow = true; G.add(im);
  for (const rz of [-0.72, 0.72]) { box(x0, x1, 0.13, 0.25, zc + rz - 0.035, zc + rz + 0.035, M.rail, 1); box(x0, x1, 0.25, 0.29, zc + rz - 0.05, zc + rz + 0.05, M.railTop, 0.5); }
  // third rail + timber cover board
  box(x0, x1, 0.18, 0.3, zc - 1.62, zc - 1.52, M.rail, 1); box(x0, x1, 0.38, 0.42, zc - 1.75, zc - 1.4, M.tie, 1);
  { const rustM = new THREE.MeshStandardMaterial({ map: CT.rustBleed(0), transparent: true, depthWrite: false, roughness: 0.9, metalness: 0.15, polygonOffset: true, polygonOffsetFactor: -2 });
    for (const rz of [zc - 0.72, zc + 0.72, zc - 1.57]) { const rm = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, 0.22), rustM); rm.rotation.x = -Math.PI / 2; rm.position.set((x0 + x1) / 2, 0.012, rz); rm.renderOrder = 2; G.add(rm); } }
}
// v8 recessed flood troughs: the track bed dips down on gravel ramps into a concrete trough; the water sits BELOW the bed edge (never above it)
const TROUGHS = []; const TD = 0.65, TRL = 2.0, TWY = -0.2;
function trough(a, b) {
  const th = Math.atan2(TD, TRL), Lr = Math.hypot(TRL, TD), n = [Math.sin(th), Math.cos(th)];
  const ramp = (xa, dir) => { const mx = xa + dir * TRL / 2, my = -TD / 2; const cx = mx - 0.3 * n[0] * dir, cy = my - 0.3 * n[1]; box(cx - Lr / 2, cx + Lr / 2, cy - 0.3, cy + 0.3, ZB, ZF, M.gravel, 1.6, { rotZ: -th * dir }); };
  ramp(a, 1); ramp(b, -1); box(a + TRL - 0.05, b - TRL + 0.05, -TD - 0.6, -TD, ZB, ZF, M.gravel, 1.6);
  box(a, b, -TD - 0.6, 0, ZB, ZB + 0.8, M.dirtyConc, 2); /* retaining wall under the bench along the back */
  surf(a, a + TRL, 0, -TD, 'gravel', { solidBelow: true }); surf(a + TRL, b - TRL, -TD, -TD, 'gravel', { solidBelow: true }); surf(b - TRL, b, -TD, 0, 'gravel', { solidBelow: true });
  TROUGHS.push({ a, b }); return water(a, b, TWY);
}
function tunnelShell(x0, x1, ceilY, o = {}) {
  const wm = o.wall || M.concrete;
  if (!o.noBack) box(x0, x1, -0.6, ceilY + 0.6, ZB - 0.4, ZB, wm, 3);           // back wall (v9: chapters can open the back onto a rear bay)
  box(x0, x1, ceilY, ceilY + 0.5, ZB, ZF + 1.5, o.ceilMat || M.layers, 3); // ceiling slab
  // bench walkway along the back wall
  if (!o.noBench) { box(x0, x1, 0, 0.9, ZB, ZB + 0.75, M.dirtyConc, 2); box(x0, x1, 0.9, 0.96, ZB, ZB + 0.8, M.dirtyConc, 2); }
  // steel ribs across the ceiling + wall pilasters
  for (let x = x0 + 0.8; x < x1; x += o.rib || 2.4) { box(x - 0.09, x + 0.09, ceilY - 0.32, ceilY, ZB, ZF + 1.4, M.steel, 1); box(x - 0.12, x + 0.12, 0.9, ceilY, ZB, ZB + 0.18, M.steel, 1); }
  // conduit + cable trays on back wall
  for (const [y, r] of [[ceilY - 0.75, 0.05], [ceilY - 0.9, 0.035], [2.1, 0.06]]) { const g = new THREE.CylinderGeometry(r, r, x1 - x0, 8); g.rotateZ(Math.PI / 2); g.translate((x0 + x1) / 2, y, ZB + 0.14); add(g, M.conduit); }
  box(x0, x1, ceilY - 1.18, ceilY - 1.13, ZB, ZB + 0.35, M.steel, 1);
}
// foreground parallax: pillars/pipes between camera and the play plane
function foreground(x0, x1, o = {}) {
  const step = o.step || 7.5; const top = o.top || 4.8;
  for (let x = x0 + (o.off ?? 3); x < x1; x += step) {
    if (o.skip && o.skip(x)) continue;
    if (o.ibeam) { box(x - 0.16, x + 0.16, 0, top, 2.55, 2.6, M.green, 1); box(x - 0.025, x + 0.025, 0, top, 2.6, 2.86, M.green, 1); box(x - 0.16, x + 0.16, 0, top, 2.86, 2.91, M.green, 1); }
    else box(x - 0.3, x + 0.3, -0.6, top, 2.9, 3.4, M.dirtyConc, 2);
  }
  if (!o.noPipe) { const g = new THREE.CylinderGeometry(0.17, 0.17, x1 - x0, 12); g.rotateZ(Math.PI / 2); g.translate((x0 + x1) / 2, top - 0.6, 3.3); add(g, M.rust); }
}
function crossPassage(x, floorY = 0, o = {}) { // opening in the back wall to a parallel tunnel far behind (depth)
  const w = 2.6, h = 3.0, zb = ZB - 0.4;
  // dark opening: punched by placing a black-ish deep box behind and a frame
  box(x - w / 2 - 0.2, x - w / 2, floorY, floorY + h + 0.2, ZB - 0.02, ZB + 0.05, M.steel, 1); box(x + w / 2, x + w / 2 + 0.2, floorY, floorY + h + 0.2, ZB - 0.02, ZB + 0.05, M.steel, 1); box(x - w / 2 - 0.2, x + w / 2 + 0.2, floorY + h, floorY + h + 0.2, ZB - 0.02, ZB + 0.05, M.steel, 1);
  const hole = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: 0x000000 })); hole.position.set(x, floorY + h / 2, ZB + 0.012); hole.renderOrder = -1; G.add(hole);
  // the far tunnel seen through it
  const far = new THREE.Group(); G.add(far);
  const fz = -11; box(x - 14, x + 14, floorY - 0.2, floorY, fz - 2, ZB - 0.4, M.gravel, 2.5); box(x - 14, x + 14, floorY, floorY + 4.5, fz - 2.4, fz - 2, M.concrete, 3); box(x - 14, x + 14, floorY + 4.5, floorY + 4.9, fz - 2.4, ZB - 0.4, M.layers, 3);
  box(x - w / 2, x - w / 2 + 0.01, floorY, floorY + h, ZB - 0.4, ZB, M.concrete, 2); box(x + w / 2 - 0.01, x + w / 2, floorY, floorY + h, ZB - 0.4, ZB, M.concrete, 2);
  (L.passages ||= []).push({ x, floorY, fz });
  const sig = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: o.sig || 0xff2a1a })); sig.position.set(x + 1.6, floorY + 2.3, fz - 1.9); G.add(sig);
  const sl = light(x + 1.6, floorY + 2.2, fz - 1.4, o.sig || 0xff2a1a, 2.5, 7, { kind: 'signal' }); halo(sl, 1.2, o.sig === 0x22ff66 ? '60,255,120' : '255,60,40');
  if (o.water !== undefined) { const wg = new THREE.PlaneGeometry(28, Math.abs(fz - 2 - ZB)); wg.rotateX(-Math.PI / 2); wg.translate(x, o.water, (fz - 2 + ZB) / 2); const wm = new THREE.Mesh(wg, M.water); G.add(wm); }
}
function station(x0, x1, name) {
  const py = 1.1, cy = 4.4;
  box(x0, x1, -0.6, py - 0.021, ZB, 1.3, M.dirtyConc, 2);           // platform body (top kept under the tile layer: no z-fighting)
  box(x0, x1, py - 0.02, py, ZB, 1.0, M.platform, 1.15);             // worn platform tiles (grout visible)
  box(x0, x1, py - 0.012, py + 0.012, 1.0, 1.32, M.edge, 0.32);      // yellow tactile warning strip with raised bumps
  box(x0, x1, py - 0.08, py, 1.25, 1.42, M.dirtyConc, 1);            // nosing
  trackBed(x0, x1, { z0: 1.3, z1: ZF + 1, zc: 2.5 });
  box(x0, x1, py, cy + 0.6, ZB - 0.4, ZB, M.tileWall, 1.2);          // tiled wall
  for (let x = x0 + 1.4; x < x1 - 0.5; x += 2.3) decal(CT.grimeSkirt(((x * 3) | 0) % 4), x, py + 0.22, ZB + 0.032, 2.5, 0.5, { rough: 0.95 });
  for (let x = x0 + 7; x < x1 - 4; x += 11) { const gz = -1.55; const gm = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), M.grate); gm.rotation.x = -Math.PI / 2; gm.position.set(x, py + 0.006, gz); gm.receiveShadow = true; G.add(gm); box(x - 0.36, x + 0.36, py - 0.04, py + 0.002, gz - 0.36, gz + 0.36, M.steel, 0.4); }
  box(x0, x1, py + 2.0, py + 2.35, ZB, ZB + 0.02, M.band, 1);        // mosaic band
  box(x0, x1, py, py + 0.25, ZB, ZB + 0.03, M.band, 1);
  box(x0, x1, cy, cy + 0.5, ZB, ZF + 1.5, M.layers, 3);
  for (let x = x0 + 1; x < x1; x += 3) box(x - 0.15, x + 0.15, cy - 0.35, cy, ZB, ZF + 1.4, M.green, 1);
  foreground(x0, x1, { ibeam: true, step: 6, off: 2, top: cy });
  for (let x = x0 + 6; x < x1 - 2; x += 14) decal(CT.stationSign(name, name === 'HARLOW ST' ? 'L LINE · UPTOWN' : name === 'OLD MERCER ST' ? 'M LINE · CLOSED 1978' : 'SAFE HAVEN'), x, py + 2.65, ZB + 0.03, 2.6, 0.65, { rough: 0.35 });
}


// ---------------- dereliction pass: litter, rubble, broken tiles, fallen panels, overturned benches, bags, puddles, grime, broken lights ----------------

// ---------- floating boxes / debris: the parkour route over the flood (safe from the water crawlers) ----------
// every platform is a one-way surface that rides ~0.2 m above the water, bobs gently, and is never walked by monsters.
let floatMats = null;
// v8: nothing may hang in the air above a recessed trough: drop every floor-level prop / decal / litter instance there (the hop platforms are kept)
function clearTroughs() {
  const keep = new Set(); for (const b of L.bobs) keep.add(b.obj);
  const inT = (x) => TROUGHS.some((t) => x > t.a - 0.2 && x < t.b + 0.2) || L.waters.some((w) => !w.visualOnly && !w.surge && x > w.x0 - 0.2 && x < w.x1 + 0.2);
  const v = new THREE.Vector3(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), z0 = new THREE.Matrix4().makeScale(0, 0, 0);
  for (const o of G.children) { if (keep.has(o) || o.isInstancedMesh) continue; if (o.position.x === 0 && o.position.y === 0 && o.position.z === 0) continue; if (inT(o.position.x) && o.position.y > -3 && o.position.y < 0.9 && o.position.z > ZB + 0.8) o.visible = false; }
  for (const o of G.children) { if (!o.isInstancedMesh) continue; let ch = false; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); m4.decompose(v, q, sc); if (inT(v.x) && v.y > -3 && v.y < 0.9 && v.z > ZB + 0.8) { m4.makeScale(0, 0, 0); m4.setPosition(v); o.setMatrixAt(i, m4); ch = true; } } if (ch) o.instanceMatrix.needsUpdate = true; }
}
function floaters() {
  const wood = floatMats || (floatMats = { wood: new THREE.MeshStandardMaterial({ color: 0x6b5a45, roughness: 0.9 }), dark: new THREE.MeshStandardMaterial({ color: 0x3f372c, roughness: 0.95 }), foam: new THREE.MeshStandardMaterial({ color: 0x9b9a92, roughness: 0.95 }), door: new THREE.MeshStandardMaterial({ color: 0x70685a, roughness: 0.8 }) });
  L.bobs = L.bobs || [];
  floatMats.tape = floatMats.tape || new THREE.MeshStandardMaterial({ color: 0xc9a227, roughness: 0.55 }); floatMats.wet = floatMats.wet || new THREE.MeshStandardMaterial({ color: 0x5a4632, roughness: 0.55, metalness: 0.0 });
  // every hoppable float = wet wooden pallet or crate, a strip of yellow tape on its front edge and a faint top-edge highlight that fades in when you are close
  const add = (obj, x0, x1, wy, top, ph, w) => { const s = { x0, x1, y0: top, y1: top, mat: 'wood', oneWay: true, float: true }; L.surfaces.push(s);
    obj.updateMatrixWorld(true); const fz = new THREE.Box3().setFromObject(obj).max.z - obj.position.z + 0.004; const hm = new THREE.MeshBasicMaterial({ color: 0xffefb0, transparent: true, opacity: 0, depthWrite: false }); const edge = new THREE.Mesh(new THREE.BoxGeometry(w, 0.012, 0.012), hm); edge.position.set(0, 0.006, fz); obj.add(edge);
    const tape = new THREE.Mesh(new THREE.BoxGeometry(Math.min(w * 0.55, 0.7), 0.035, 0.006), floatMats.tape); tape.position.set((mr() - 0.5) * 0.2, -0.03, fz); obj.add(tape);
    L.bobs.push({ s, obj, base: top, wy, ph, hm, cx: (x0 + x1) / 2 }); };
  const mk = (kind, x, wy) => { const top = wy + 0.17 + mr() * 0.15; const grp = new THREE.Group(); let w = 1.4; const z = (mr() - 0.5) * 0.7; const bx = (a, b, y0, y1, z0, z1, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(b - a, y1 - y0, z1 - z0), mat); m.position.set((a + b) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.castShadow = true; m.receiveShadow = true; grp.add(m); };
    if (kind === 'pallet') { w = (1.25 + mr() * 0.2) * 1.5; const d = 0.5; for (const zz of [-d, 0, d]) bx(-w / 2, w / 2, -0.12, -0.02, zz - 0.07, zz + 0.07, floatMats.dark); for (let i = 0; i < 7; i++) bx(-w / 2 + i * (w / 6.5) - 0.0, -w / 2 + i * (w / 6.5) + 0.13, -0.02, 0.0, -d - 0.1, d + 0.1, floatMats.wet); grp.position.set(x, top, 0); }
    else if (kind === 'door') { w = (1.0 + mr() * 0.5) * 1.5; bx(-w / 2, w / 2, -0.05, 0, -0.45, 0.45, floatMats.door); bx(-w / 2, w / 2, -0.1, -0.05, -0.4, 0.4, floatMats.dark); grp.position.set(x, top, z); }
    else if (kind === 'foam') { w = 1.1 + mr() * 0.3; bx(-w / 2, w / 2, -0.28, 0, -0.4, 0.4, floatMats.foam); grp.position.set(x, top, z); }
    else { const nm = kind; const o = prop(nm, 0, 0, 0, nm === 'plastic_crate_03' ? 1.25 : nm === 'cardboard_box_01' ? 1.5 : 1.15, mr() * 0.5 - 0.25); o.removeFromParent(); const bb = new THREE.Box3().setFromObject(o); o.position.y = -bb.max.y; o.position.x = -(bb.max.x + bb.min.x) / 2; o.position.z = -(bb.max.z + bb.min.z) / 2; w = Math.max(0.9, bb.max.x - bb.min.x); grp.add(o); grp.position.set(x, top, z); }
    grp.rotation.y = (mr() - 0.5) * 0.12; G.add(grp); add(grp, x - w / 2 + 0.02, x + w / 2 - 0.02, wy, top, mr() * 6.28, w); return w; };
  // NOT hoppable: small half-sunk, tilted junk (foam, cardboard, plastic) that clearly sits in the water, pushed back off the lane
  const junk = (x, wy) => { const nm = ['cardboard_box_01', 'plastic_crate_03'][Math.floor(mr() * 2)]; const o = prop(nm, x, wy - 0.12, -0.75 - mr() * 0.5, nm === 'plastic_crate_03' ? 0.8 : 0.9, mr() * 3); o.rotation.z = 0.45 + mr() * 0.4; o.rotation.x = (mr() - 0.5) * 0.6; };
  const kinds = ['pallet', 'pallet', 'door', 'pallet'];
  for (const [xa, xb] of (L.floatRanges || [[74.6, 89.4], [131.2, 146.8], [168.6, 183.4], [187.2, 196.8], [225.2, 242.8]])) { const wy = waterAt(xa + 1); let x = xa + 0.1; while (true) { const kind = kinds[Math.floor(mr() * kinds.length)]; const est = 2.25; if (x + est > xb) break; const w = mk(kind, x + est / 2, wy); x += est / 2 + w / 2 + 0.55 + mr() * 0.45; } }
}
// ---------- v7 service doors along the route: some open normally, some are jammed (crowbar pry) or stuck (shoulder barge) ----------
// each door: steel frame + lintel, back bulkhead to the rear wall, a hinged slab, and a collision wall while shut.
function serviceDoors() {
  L.bdoors = []; if (L.bdoorDefs && !L.bdoorDefs.length) return; /* v9: chapters pass their own door list (empty = no service doors) */
  const woodM = new THREE.MeshStandardMaterial({ color: 0x6a5641, roughness: 0.82 }), woodD = new THREE.MeshStandardMaterial({ color: 0x4a3b2c, roughness: 0.9 });
  const steelD = M.blue, hw = new THREE.MeshStandardMaterial({ color: 0x8c8c86, roughness: 0.35, metalness: 0.9 });
  const defs = L.bdoorDefs || [{ id: 'd1', x: 40, kind: 'open', mat: 'wood' }, { id: 'd2', x: 97, kind: 'pry', mat: 'steel' }, { id: 'd3', x: 153, kind: 'barge', mat: 'wood' }, { id: 'd4', x: 211, kind: 'pry', mat: 'steel' }, { id: 'd5', x: 256, kind: 'barge', mat: 'wood' }];
  for (const df of defs) {
    const g = groundAt(df.x, 12, 0, true); const fy = g ? g.y : 0; const cy = Math.min(ceilingAt(df.x, fy + 0.2), fy + 9); const x = df.x, H = 2.2, top = fy + H;
    box(x - 0.1, x + 0.1, fy, top + 0.06, -0.98, -0.8, M.steel, 1); box(x - 0.1, x + 0.1, fy, top + 0.06, 0.8, 0.98, M.steel, 1); box(x - 0.1, x + 0.1, top, top + 0.14, -0.98, 0.98, M.steel, 1);
    box(x - 0.14, x + 0.14, fy, cy, ZB, -0.98, M.rough, 2); box(x - 0.14, x + 0.14, top + 0.14, Math.min(cy, top + 0.9), -0.98, 0.98, M.rough, 2);
    const piv = new THREE.Group(); piv.position.set(x, fy, -0.8); G.add(piv); const slab = new THREE.Group(); piv.add(slab);
    const bx = (a, b, y0, y1, z0, z1, m) => { const ms = new THREE.Mesh(new THREE.BoxGeometry(b - a, y1 - y0, z1 - z0), m); ms.position.set((a + b) / 2, (y0 + y1) / 2, (z0 + z1) / 2); ms.castShadow = true; ms.receiveShadow = true; slab.add(ms); return ms; };
    if (df.mat === 'wood') { for (let i = 0; i < 6; i++) bx(-0.035, 0.035, 0.02, H - 0.02, 0.02 + i * 0.26, 0.27 + i * 0.26, i % 2 ? woodM : woodD); bx(-0.05, 0.05, 0.4, 0.52, 0.04, 1.56, woodD); bx(-0.05, 0.05, 1.6, 1.72, 0.04, 1.56, woodD); }
    else { bx(-0.04, 0.04, 0.02, H - 0.02, 0.02, 1.58, steelD); bx(-0.05, 0.05, 1.45, 1.75, 0.35, 1.25, M.steel); }
    for (const sx of [-0.07, 0.07]) bx(sx - 0.02, sx + 0.02, 1.0, 1.06, 1.3, 1.45, hw);
    if (df.kind !== 'open') { const tex = CT.textPanel(df.kind === 'pry' ? ['JAMMED'] : ['DO NOT', 'ENTER'], { w: 256, h: 128, bg: '#c9c2a8', fg: '#7a1a14', border: '#7a1a14', font: 'bold 44px Helvetica, Arial' }); const sg = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.25), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 })); sg.position.set(-0.06, 1.45, 0.8); sg.rotation.y = -Math.PI / 2; slab.add(sg); }
    const w = wall(x, fy - 0.5, cy + 0.1, { mat: df.mat === 'wood' ? 'wood' : 'metal' });
    const d = { ...df, fy, piv, slab, wall: w, state: 'shut', t: 0 }; L.bdoors.push(d);
    L.interact.push({ id: 'bdoor_' + df.id, kind: 'bdoor', door: d, x: x - 0.55, y: fy, r: 1.2, label: df.kind === 'open' ? 'Open door' : df.kind === 'pry' ? 'Pry open (jammed)' : 'Force door (stuck)' });
  }
}
export function updateBobs(t, px = -1e9, py = 0) { if (!L.bobs) return; for (const b of L.bobs) { if (b.hm) { const d = Math.abs(px - b.cx); const want = d < 3.2 && py < b.base + 1.5 ? 0.55 * (1 - d / 3.2) + 0.12 : 0; b.hm.opacity += (want - b.hm.opacity) * 0.15; b.hm.visible = b.hm.opacity > 0.01; } const dy = Math.sin(t * 0.9 + b.ph) * 0.028 + Math.sin(t * 1.7 + b.ph * 2) * 0.01; b.s.y0 = b.s.y1 = b.base + dy; b.obj.position.y = b.base + dy; b.obj.rotation.z = Math.sin(t * 0.7 + b.ph) * 0.012; } }
let T1cG = 5.6, my_G = 3.6; let ms = 12345; const mr = () => (ms = (ms * 16807) % 2147483647) / 2147483647;
function scatterInst(geo, mat, items, o = {}) { // items: [x,y,z,rx,ry,rz,s]
  const im = new THREE.InstancedMesh(geo, mat, items.length); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  items.forEach((it, i) => { e.set(it[3], it[4], it[5]); q.setFromEuler(e); const s = it[6] ?? 1; sc.set(s * (it[7] ?? 1), s, s * (it[8] ?? 1)); m4.compose(v.set(it[0], it[1], it[2]), q, sc); im.setMatrixAt(i, m4); });
  im.receiveShadow = true; im.castShadow = !!o.cast; G.add(im); return im; }
function propR(name, x, y, z, s, rx, ry, rz) { if (z > ZB + 0.8 && y < 1.0 && L.waters.some((w) => !w.visualOnly && !w.surge && x > w.x0 - 0.5 && x < w.x1 + 0.5)) return new THREE.Object3D(); /* v8: nothing floats over or sits in the flooded track bed */ const o = prop(name, x, y, z, s, ry); o.rotation.set(rx, ry, rz); if (o.userData.missing) return o; o.traverse((c) => { if (c.isMesh) c.castShadow = s > 0.5; }); return o; }
function mess() {
  ms = 12345; const ry = 1.1;
  const litM = new THREE.MeshStandardMaterial({ map: CT.litterAtlas(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85 });
  // litter quads: each instance picks an atlas cell via per-instance uv offset (8 geometries, cheap)
  const litGeos = []; for (let i = 0; i < 8; i++) { const g = new THREE.PlaneGeometry(0.34, 0.34); g.rotateX(-Math.PI / 2); const uv = g.attributes.uv; const cx = (i % 4) / 4, cy = 1 - (Math.floor(i / 4) + 1) / 2; for (let k = 0; k < uv.count; k++) uv.setXY(k, cx + uv.getX(k) / 4, cy + uv.getY(k) / 2); litGeos.push(g); }
  const litter = (x0, x1, y, z0, z1, n, float = false) => { const per = litGeos.map(() => []); for (let i = 0; i < n; i++) { const x = x0 + mr() * (x1 - x0), z = z0 + mr() * (z1 - z0); per[i % 8].push([x, y + 0.004 + mr() * 0.004, z, (mr() - 0.5) * (float ? 0.05 : 0.25), mr() * 6.28, (mr() - 0.5) * 0.2, 0.6 + mr() * 0.8]); } per.forEach((it, i) => it.length && scatterInst(litGeos[i], litM, it)); };
  // rubble: chunky irregular concrete bits + tile shards
  const rockG = new THREE.DodecahedronGeometry(1, 0); { const p = rockG.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (0.8 + Math.sin(i * 7.1) * 0.25), p.getY(i) * 0.55, p.getZ(i) * (0.9 + Math.cos(i * 3.3) * 0.2)); rockG.computeVertexNormals(); }
  const shardG = new THREE.BoxGeometry(0.15, 0.012, 0.15);
  const rubble = (x, y, z, rad, n, big = 0.09) => { const it = []; for (let i = 0; i < n; i++) { const a = mr() * 6.28, d = Math.pow(mr(), 1.6) * rad; const s = big * (0.25 + mr() * (1 - d / rad)); it.push([x + Math.cos(a) * d, y + s * 0.3, z + Math.sin(a) * d * 0.8, mr() * 3, mr() * 6, mr() * 3, s]); } scatterInst(rockG, M.rough, it, { cast: true }); };
  const shards = (x0, x1, y, z0, z1, n, mat) => { const it = []; for (let i = 0; i < n; i++) it.push([x0 + mr() * (x1 - x0), y + 0.006, z0 + mr() * (z1 - z0), (mr() - 0.5) * 0.3, mr() * 6, (mr() - 0.5) * 0.3, 0.5 + mr() * 0.6, 0.6 + mr() * 0.6]); scatterInst(shardG, mat, it); };
  const puddleM = (n) => new THREE.MeshStandardMaterial({ color: 0x4a5450, roughness: 0.04, metalness: 0.0, alphaMap: CT.puddleMask(n), transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, envMapIntensity: 1.6, normalMap: M.water.normalMap, normalScale: new THREE.Vector2(0.08, 0.08) });
  const puddle = (x, y, z, w, d, n = 0) => { const m = plane(x, y + 0.008, z, w, d, puddleM(n % 4), 0, -Math.PI / 2); m.rotation.z = mr() * 6.28; m.renderOrder = 2; return m; };
  const stainF = (x, y, z, w, d, n = 0) => { const m = decal(CT.stain(n % 5), x, y + 0.005, z, w, d, { rx: -Math.PI / 2, rough: 0.6 }); m.rotation.z = mr() * 6.28; return m; };
  const streak = (x, y, z, w, h, n = 0) => decal(CT.streaks(n % 4), x, y, z, w, h, { rough: 0.8 });
  const btiles = (x, y, z, w, n = 0) => decal(CT.brokenTiles(n % 3), x, y, z, w, w, { rough: 0.9 });
  // fallen ceiling panel: slab on the floor (one edge propped on debris), hole + dangling cables above
  const panel = (x, y, z, ceilY, tilt = 0.25, w = 1.2) => {
    const g = new THREE.BoxGeometry(w, 0.035, 0.62); const m = new THREE.Mesh(g, M.layers); m.position.set(x, y + 0.16, z); m.rotation.set((mr() - 0.5) * 0.2, mr() * 0.6 - 0.3, tilt); m.castShadow = true; m.receiveShadow = true; G.add(m);
    rubble(x, y, z, 0.7, 18, 0.07);
    const hole = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.62), new THREE.MeshBasicMaterial({ color: 0x050505 })); hole.rotation.x = Math.PI / 2; hole.position.set(x + 0.1, ceilY - 0.01, z); G.add(hole);
    for (let i = 0; i < 3; i++) { const len = 0.5 + mr() * 1.0; const c = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, len, 5), M.conduit); c.position.set(x + (mr() - 0.5) * w * 0.8, ceilY - len / 2, z + (mr() - 0.5) * 0.4); c.rotation.z = (mr() - 0.5) * 0.5; G.add(c); }
  };
  // half-detached hanging panel swinging from the ceiling
  const hangPanel = (x, z, ceilY) => { const pv = new THREE.Group(); pv.position.set(x, ceilY - 0.02, z); const m = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.035, 0.62), M.layers); m.position.set(0.6, 0, 0); m.castShadow = true; pv.add(m); pv.rotation.z = -1.05; G.add(pv); L.anim.push({ obj: pv, sway: 0.05, base: -1.05, ph: mr() * 6 }); };
  // dangling broken fluorescent fixture (dead), hanging from one chain
  const brokenFluo = (x, y, z) => { const f = prop('mounted_fluorescent_lights', x, y - 0.55, z, 1.0, Math.PI / 2); f.rotation.set(0, Math.PI / 2, 0); f.rotateX(0.95); const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.5, 4), M.pole); ch.position.set(x + 0.55, y - 0.25, z); G.add(ch); };

  // ===== Harlow St platform: the worst of the evacuation mess =====
  litter(4, 45.5, ry, ZB + 0.5, 1.2, 55); shards(4, 45.5, ry, ZB + 0.4, 1.1, 22, M.tileWall);
  for (const [x, z, r, n] of [[9.2, -2.6, 0.5, 14], [19.3, -0.7, 0.9, 30], [27.5, -2.9, 0.6, 16], [34.2, -1.3, 0.9, 30], [40.6, -2.7, 0.5, 12]]) rubble(x, ry, z, r, n, 0.08);
  panel(19.3, ry, -0.9, 4.4, 0.22); panel(34.2, ry, -1.5, 4.4, -0.3, 1.0); hangPanel(28.2, -1.6, 4.4); brokenFluo(29.5, 4.2, -1.2);
  for (const [x, z, w, d, n] of [[7.8, -0.8, 2.2, 1.5, 0], [14.2, -1.9, 1.6, 1.2, 1], [21.5, 0.2, 2.6, 1.4, 2], [30.2, -2.2, 1.8, 1.3, 3], [37.4, -0.3, 2.4, 1.6, 0], [43.4, -1.6, 1.5, 1.1, 1]]) { puddle(x, ry, z, w, d, n); stainF(x + 0.6, ry, z - 0.2, w * 1.5, d * 1.4, n); }
  for (let x = 5; x < 45; x += 2.3 + mr() * 2.2) streak(x, ry + 2.3 + mr() * 0.6, ZB + 0.032, 1.2 + mr() * 1.4, 2.4 + mr() * 1.2, Math.floor(mr() * 4));
  for (const [x, y, w, n] of [[11.8, 2.9, 1.1, 0], [17.6, 1.9, 0.9, 1], [25.6, 3.1, 1.3, 2], [31.3, 2.0, 0.8, 0], [39.2, 3.0, 1.2, 1], [45.0, 2.2, 0.7, 2]]) btiles(x, y, ZB + 0.031, w, n);
  // overturned benches (Poly Haven painted wooden bench) + knocked over bin with spilled bags
  propR('painted_wooden_bench', 26.6, ry + 0.22, -2.2, 1, 1.45, 0.25, 0); propR('painted_wooden_bench', 41.8, ry + 0.06, -1.9, 1, 0, 2.6, Math.PI);
  propR('metal_trash_can', 17.9, ry + 0.22, -2.2, 0.55, 0, 0.6, Math.PI / 2 - 0.05); litter(16.4, 18.0, ry, -2.6, -1.2, 25);
  propR('trashbag', 16.9, ry, -2.75, 1, 0, 0.4, 0); propR('trashbag', 19.2, ry, -3.0, 0.9, 0, 2.1, 0.1); propR('compost_bags', 44.0, ry, -2.9, 0.9, 0, 0.3, 0);
  // abandoned belongings
  propR('vintage_suitcase', 12.6, ry, -2.0, 1, 0, 0.5, Math.PI / 2); propR('vintage_suitcase', 36.1, ry + 0.02, -2.9, 0.9, 0, 1.9, 0);
  propR('plastic_monobloc_chair_01', 23.0, ry + 0.25, -1.8, 1, 0.2, 1.0, Math.PI / 2);
  propR('can_rusted', 9.9, ry, -0.3, 1, Math.PI / 2, 1.1, 0); propR('plastic_bottle_gallon', 29.1, ry + 0.08, 0.6, 1, Math.PI / 2, 0.3, 0); propR('wooden_crate_01', 6.8, ry, -3.0, 1, 0, 0.3, 0);
  propR('cardboard_box_01', 38.6, ry, -2.95, 1.2, 0, 0.7, 0); propR('cardboard_box_01', 13.5, ry + 0.12, -3.0, 1.0, 0, 1.4, 1.2);
  // track bed below the platform edge: junk in the shallow water
  propR('old_tyre', 15.6, 0.08, 2.5, 1, 1.2, 0.3, 0); propR('trashbag', 27.0, 0.2, 2.4, 1, 0.3, 1.0, 0.4); litter(4, 46, 0.45, 1.5, 3.6, 16, true);

  // ===== Tunnel 1: flotsam on the water, junk piled on the bench walkway, collapses =====
  litter(47, 101, 0.5, ZB + 0.8, 2.4, 36, true); litter(46, 101, 0.96, ZB + 0.05, ZB + 0.75, 18);
  for (const [x, n] of [[50.5, 'trashbag'], [55.2, 'cement_bag'], [61.7, 'compost_bags'], [68.4, 'trashbag'], [79.1, 'cement_bag'], [95.3, 'trashbag']]) propR(n, x, 0.96, ZB + 0.4, 0.9, 0, mr() * 6, 0);
  propR('old_tyre', 53.6, 0.42, -1.4, 1, 1.4, 0.4, 0.1); propR('plastic_bottle_gallon', 58.9, 0.47, -0.6, 1, 1.5, 1.2, 0.3); propR('wooden_crate_01', 62.3, 0.18, -2.3, 1, 0.35, 0.8, 0.2); propR('can_rusted', 67.6, 0.48, 1.3, 1, 1.5, 0.3, 0);
  propR('concrete_road_barrier', 96.4, 0, -2.4, 1, 0, 0.2, 0.32); propR('plastic_bottle_gallon', 92.6, 0.47, 0.9, 1, 1.4, 2.2, 0.2);
  for (const [x, z, r, n] of [[56.0, -2.1, 1.4, 40], [69.5, 1.6, 1.0, 25], [93.6, -1.0, 1.3, 40]]) rubble(x, 0.32, z, r, n, 0.16);
  panel(56.0, 0.42, -2.0, T1cG - 0.3, 0.5, 1.4); hangPanel(64.6, -1.2, T1cG - 0.3); hangPanel(94.6, 0.4, T1cG - 0.3);
  for (let x = 47; x < 101; x += 2.6 + mr() * 3) streak(x, 3.3 + mr() * 0.6, ZB + 0.02, 1.4 + mr() * 1.6, 3.2 + mr(), Math.floor(mr() * 4));

  // ===== Tunnel 2 (train) =====
  litter(101, 151, 0.45, ZB + 0.8, 2.4, 28, true); litter(109, 126, 1.055, -0.9, 0.9, 22);
  propR('vintage_suitcase', 113.6, 1.05, -0.7, 0.9, 0, 0.6, Math.PI / 2); propR('trashbag', 119.9, 1.05, 0.7, 0.8, 0, 2.2, 0);
  propR('old_tyre', 133.2, 0.4, 1.2, 1, 1.45, 0.5, 0); propR('wooden_crate_01', 145.6, 0.15, -2.2, 1, 0.3, 1.2, 0.25); propR('cement_bag', 139.4, 0.96, ZB + 0.4, 0.9, 0, 0.4, 0); propR('trashbag', 148.3, 0.96, ZB + 0.45, 0.9, 0, 1.4, 0);
  rubble(141.2, 0.32, -1.7, 1.3, 40, 0.16); panel(141.2, 0.4, -1.7, 4.6, -0.45, 1.3); hangPanel(131.0, -0.8, 4.6);
  for (let x = 101; x < 151; x += 2.6 + mr() * 3) if (x < 107 || x > 128) streak(x, 3.0 + mr() * 0.5, ZB + 0.02, 1.4 + mr() * 1.6, 3.0 + mr(), Math.floor(mr() * 4));

  // ===== Pump station: rusted junk, burst bags, scattered tools =====
  litter(151, 207, 0.55, ZB + 0.5, 2.6, 36, true); litter(160, 188, 3.605, -0.6, 0.6, 12);
  for (const [x, z, n, rx] of [[153.2, -2.9, 'cement_bag', 0], [158.4, -2.0, 'wooden_crate_01', 0.2], [166.6, -3.0, 'trashbag', 0], [189.6, -2.8, 'compost_bags', 0], [197.6, -1.6, 'old_tyre', 1.3], [201.4, -3.0, 'cement_bag', 0.2]]) propR(n, x, rx ? 0.42 : 0.35, z, 1, rx, mr() * 6, 0);
  rubble(185.6, 0.35, -2.2, 1.6, 50, 0.2); panel(150 + 49.6, 0.45, -1.2, 7.9, 0.4, 1.4); brokenFluo(170.5, my_G + 2.6, 0.2);
  for (let x = 152; x < 206; x += 3 + mr() * 3) streak(x, 5 + mr(), ZB + 0.02, 1.6 + mr() * 2, 4 + mr() * 1.5, Math.floor(mr() * 4));

  // ===== Escape tunnel =====
  litter(207, 249, 0.42, ZB + 0.8, 2.4, 28, true); litter(207, 249, 0.96, ZB + 0.05, ZB + 0.75, 12);
  for (const [x, n] of [[210.6, 'trashbag'], [219.4, 'cement_bag'], [233.8, 'compost_bags'], [241.0, 'trashbag']]) propR(n, x, 0.96, ZB + 0.4, 0.9, 0, mr() * 6, 0);
  propR('concrete_road_barrier', 216.2, 0, -2.3, 1, 0, -0.3, -0.25); propR('old_tyre', 228.6, 0.4, 1.0, 1, 1.5, 0.2, 0); propR('plastic_bottle_gallon', 237.6, 0.43, -0.5, 1, 1.5, 0.8, 0.2);
  rubble(222.5, 0.3, -1.9, 1.4, 45, 0.17); panel(222.5, 0.4, -1.9, 4.6, 0.5, 1.4); hangPanel(244.6, -0.6, 4.6);
  for (let x = 208; x < 249; x += 2.6 + mr() * 3) streak(x, 3.0 + mr() * 0.5, ZB + 0.02, 1.4 + mr() * 1.6, 3.0 + mr(), Math.floor(mr() * 4));

  // ===== Ferris Ave (safe haven): lived-in but cluttered =====
  litter(252, 261, ry, ZB + 0.5, 1.1, 18); shards(252, 261, ry, ZB + 0.5, 1.1, 8, M.tileWall); puddle(255.6, ry, -0.6, 2.0, 1.4, 2); stainF(256.2, ry, -0.8, 3, 2, 3);
  for (let x = 252; x < 285; x += 2.6 + mr() * 2.5) streak(x, ry + 2.4 + mr() * 0.5, ZB + 0.032, 1.2 + mr(), 2.4 + mr(), Math.floor(mr() * 4));
  btiles(258.6, 2.7, ZB + 0.031, 1.1, 1); propR('trashbag', 253.6, ry, -2.9, 1, 0, 0.6, 0); propR('trashbag', 254.4, ry, -3.1, 0.85, 0, 2.6, 0);

  // ===================== MESS PASS 2: layered clutter, cables, wreck, blood, rust =====================
  const NAMES = ['trashbag', 'cement_bag', 'compost_bags', 'cardboard_box_01', 'wooden_crate_01', 'old_tyre', 'vintage_suitcase', 'plastic_monobloc_chair_01', 'metal_trash_can', 'plastic_crate_03', 'Barrel_01', 'painted_wooden_bench'];
  const pickN = () => NAMES[Math.floor(mr() * NAMES.length)];
  // scatter props: float=true -> rests on the water surface (light stuff) else sits on the bed y
  const heap = (x0, x1, y, z0, z1, n, names = null, wy = null) => { for (let i = 0; i < n; i++) { let nm = names ? names[Math.floor(mr() * names.length)] : pickN(); if (nm === 'rubber_boots') continue; const x = x0 + mr() * (x1 - x0), z = z0 + mr() * (z1 - z0); const light = ['trashbag', 'can_rusted', 'plastic_bottle_gallon', 'cardboard_box_01'].includes(nm); let yy = y; if (wy !== null) yy = light ? wy - 0.04 : y; const sc = nm === 'metal_trash_can' ? 0.55 : nm === 'Barrel_01' ? 0.8 : nm === 'can_rusted' ? 0.8 + mr() * 0.35 : nm === 'plastic_bottle_gallon' ? 0.85 + mr() * 0.3 : (0.88 + mr() * 0.22); const tip = (nm === 'trashbag' || nm === 'cement_bag' || nm === 'compost_bags' || nm === 'plastic_bottle_gallon') && mr() < 0.28; propR(nm, x, yy + (tip ? 0.05 : 0), z, sc, tip ? Math.PI / 2 * (mr() < 0.5 ? 1 : -1) * (0.75 + mr() * 0.2) : (mr() - 0.5) * 0.1, mr() * 6.28, tip ? (mr() - 0.5) * 0.4 : (mr() - 0.5) * 0.1); } };
  // hanging cables: sagging runs between ceiling points and loose ends dangling with a slow sway
  const cableM = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.55, metalness: 0.2 }); const cableR = new THREE.MeshStandardMaterial({ color: 0x5b1a14, roughness: 0.6 });
  const dangle = (x, cy, z, len, mat = cableM) => { const grp = new THREE.Group(); grp.position.set(x, cy, z); const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push(new THREE.Vector3(Math.sin(t * 2.2 + x) * 0.12 * t, -len * t, Math.cos(t * 1.7 + x) * 0.05 * t)); } const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.011 + mr() * 0.008, 5), mat); m.castShadow = true; grp.add(m); const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.014, 0.07, 6), M.pole); tip.position.copy(pts[8]); grp.add(tip); G.add(grp); L.anim.push({ obj: grp, sway: 0.03 + mr() * 0.03, base: 0, ph: mr() * 6 }); };
  const swag = (xa, xb, cy, z, sag, mat = cableM) => { const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new THREE.Vector3(xa + (xb - xa) * t, cy - Math.sin(t * Math.PI) * sag, z + Math.sin(t * 3) * 0.04)); } const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.014, 5), mat); m.castShadow = true; G.add(m); };
  const zones = [[5, 45, 4.4, 1.1], [48, 100, T1cG - 0.3, 0.5], [102, 150, 4.6, 0.45], [152, 206, 7.9, 0.55], [208, 248, 4.6, 0.42], [253, 284, 4.4, 1.1]];
  for (const [xa, xb, cy] of zones) { for (let x = xa + 1; x < xb - 2; x += 3.2 + mr() * 3.5) { const z = -2.6 + mr() * 3.4; if (mr() < 0.5) dangle(x, cy, z, 0.7 + mr() * 1.7, mr() < 0.25 ? cableR : cableM); else swag(x, x + 2.5 + mr() * 3, cy - 0.05, z, 0.3 + mr() * 0.6); } }
  // dead / broken fixtures hanging crooked
  for (const [x, cy, z] of [[8.5, 4.4, -1.5], [23, 4.4, -2.0], [38, 4.4, -1.2], [52, T1cG - 0.3, -1.4], [74, T1cG - 0.3, -1.6], [88, T1cG - 0.3, -1.0], [112, 4.6, -1.2], [137, 4.6, -1.5], [212, 4.6, -1.4], [231, 4.6, -1.0], [262, 4.4, -1.6]]) brokenFluo(x, cy, z);
  // ---- PLATFORM: denser layered clutter (front rubble / mid heaps / back pile-ups)
  heap(5, 45, 1.1, -3.1, -2.2, 6, ['trashbag', 'cardboard_box_01', 'cement_bag', 'old_tyre', 'vintage_suitcase']); heap(5, 45, 1.1, -2.0, -0.3, 3, ['cardboard_box_01', 'trashbag', 'wooden_crate_01']); heap(5, 45, 1.1, 0.4, 1.0, 2, ['trashbag', 'cardboard_box_01']);
  litter(4, 45.5, 1.1, ZB + 0.3, 1.2, 70); shards(4, 45.5, 1.1, ZB + 0.3, 1.2, 28, M.tileWall);
  for (const [x, z] of [[11.2, -1.2], [16.4, 0.3], [24.8, -0.8], [29.6, 0.6], [35.8, -2.4], [43.2, -0.5]]) { rubble(x, 1.1, z, 0.8, 16, 0.09); }
  propR('painted_wooden_bench', 12.6, 1.12, -2.3, 1, 0, 0.1, 0.12); propR('painted_wooden_bench', 31.2, 1.34, -2.0, 1, 0.3, 3.3, Math.PI / 2 - 0.2); propR('metal_trash_can', 22.0, 1.3, -1.4, 0.55, 0, 2.0, 1.4); propR('metal_trash_can', 40.0, 1.15, -2.5, 0.55, 0, 0.8, 0);
  propR('metal_trash_can', 8.2, 1.12, 0.5, 0.55, 0, 1.0, 0.2); litter(7.2, 9.4, 1.1, -0.6, 1.2, 8); litter(21, 23, 1.1, -2.2, -0.8, 8);
  // ---- PASS 3: even more floor-level clutter on the platform (small stuff lying flat in the gameplay lane, plus dense paper/shard drifts and rubble clusters)
  heap(5, 45, 1.1, -2.6, 1.1, 8, ['can_rusted', 'plastic_bottle_gallon', 'trashbag', 'cardboard_box_01']);
  litter(4, 45.5, 1.1, -2.8, 1.15, 64); shards(4, 45.5, 1.1, -2.4, 1.1, 22, M.tileWall);
  for (let x = 8; x < 45; x += 5.5 + mr() * 3) { rubble(x, 1.1, -1.6 + mr() * 2.5, 0.35 + mr() * 0.4, 8, 0.06); }
  for (const x of [14.2, 27.4, 39.6]) { propR('trashbag', x, 1.1, -0.8 + mr() * 1.2, 0.95 + mr() * 0.2, 0.1, mr() * 6.28, 0.15); propR('cardboard_box_01', x + 1.1, 1.1 + 0.01, -1.5 + mr() * 1.4, 0.95, 0, mr() * 6.28, 0); }
  for (const x of [10.4, 18.6, 27.0, 36.4]) { stainF(x, 1.1, -1.2 + mr() * 1.6, 2.2, 1.5, Math.floor(mr() * 5)); }
  // ---- water-surface flotsam, wall rust and stains, blood
  const wallBlood = (x, y, w, n) => decal(CT.blood(n), x, y, ZB + 0.034, w, w * 0.5, { rough: 0.9 });
  const floorBlood = (x, y, z, w, n) => { const m = decal(CT.blood(n), x, y + 0.009, z, w, w * 0.5, { rx: -Math.PI / 2, rough: 0.9 }); m.rotation.z = mr() * 6.28; return m; };
  for (let x = 6; x < 284; x += 4.5 + mr() * 5) { const base = x < 46 || x > 252 ? 2.5 : x > 150 && x < 207 ? 5.2 : 3.3; decal(CT.rustBleed(Math.floor(mr() * 4)), x, base + mr() * 0.6, ZB + 0.026, 0.9 + mr() * 1.4, 2.2 + mr() * 1.6, { rough: 0.95 }); }
  for (let x = 8; x < 284; x += 6 + mr() * 6) { const f = x < 46 || x > 252 ? 1.1 : 0.5; decal(CT.stain(Math.floor(mr() * 5)), x, f + 0.5 + mr() * 0.4, ZB + 0.027, 2.2 + mr() * 2.2, 1.3 + mr() * 1.0, { rough: 0.9 }); }
  // blood (dried smears / drag marks; wall smears with a handprint) near the encounters
  for (const [x, y, z, w, n] of [[15.2, 1.1, -1.4, 2.4, 0], [33.5, 1.1, -0.6, 2.8, 2], [47.8, 0.96, -3.2, 2.2, 4], [65.5, 0.96, -3.1, 2.6, 1], [86.2, 0.96, -3.1, 2.4, 3], [108.2, 1.055, 0.2, 2.6, 0], [121.7, 1.055, -0.5, 2.4, 2], [176.5, 3.6, 0.1, 2.6, 1], [214.5, 0.96, -3.1, 2.4, 0], [238.8, 0.96, -3.0, 2.6, 2]]) floorBlood(x, y, z, w, n);
  for (const [x, y, w, n] of [[19.6, 1.9, 1.5, 1], [43.0, 2.2, 1.4, 3], [57.4, 1.9, 1.5, 5], [90.6, 1.8, 1.4, 1], [126.2, 2.1, 1.4, 3], [182.5, 4.7, 1.5, 5], [229.8, 1.8, 1.4, 1]]) wallBlood(x, y, w, n);
  // ---- PASS 4 (v3): FLOORING. Most of the level is dry, solid floor: cracked concrete / tile, ballast, wet patches, puddles, grime, debris.
  const floorDecal = (tex, x, y, z, w, d) => { const m = decal(tex, x, y + 0.006, z, w, d, { rx: -Math.PI / 2, rough: 0.8 }); m.rotation.z = mr() * 6.28; return m; };
  const dryFloor = (xa, xb, y, o = {}) => {
    const len = xb - xa; const zA = o.zA ?? -3.0, zB = o.zB ?? 2.0;
    const yy = y + (o.slab ? 0.045 : 0);
    if (o.slab) { box(xa, xb, y - 0.02, y + 0.045, ZB, -1.75, M.dirtyConc, 2); box(xa, xb, y - 0.02, y + 0.045, 1.55, ZF + 1.0, M.dirtyConc, 2); }
    for (let x = xa + 1; x < xb - 0.5; x += 2.4 + mr() * 2.4) { const z = o.slab ? (mr() < 0.6 ? -3.4 + mr() * 1.5 : 1.7 + mr() * 1.6) : zA + mr() * (zB - zA); floorDecal(CT.cracks(Math.floor(mr() * 6)), x, yy, z, 2.2 + mr() * 2.2, 2.2 + mr() * 1.8); }
    for (let x = xa + 0.5; x < xb - 1; x += 3.5 + mr() * 3.5) stainF(x, yy, zA + mr() * (zB - zA), 2.4 + mr() * 3.2, 1.4 + mr() * 1.8, Math.floor(mr() * 5));
    for (let x = xa + 1.5; x < xb - 1.5; x += (o.puddleGap ?? 5.5) + mr() * 5) puddle(x, yy, zA + 0.3 + mr() * (zB - zA - 0.6), 1.3 + mr() * 2.4, 0.8 + mr() * 1.3, Math.floor(mr() * 4));
    for (let x = xa + 2; x < xb - 2; x += 6.5 + mr() * 5) { const z = zA + 0.4 + mr() * (zB - zA - 0.8); const m = decal(CT.oilStain(Math.floor(mr() * 4)), x, yy + 0.007, z, 1.3 + mr() * 1.6, 0.9 + mr(), { rx: -Math.PI / 2, rough: 0.12 }); m.rotation.z = mr() * 6.28; }
    for (let x = xa + 3; x < xb - 3; x += 9 + mr() * 6) { const z = zA + 0.5 + mr() * (zB - zA - 1); const m = decal(CT.footprints(Math.floor(mr() * 4)), x, yy + 0.008, z, 2.4, 1.0, { rx: -Math.PI / 2, rough: 0.95 }); m.rotation.z = (mr() - 0.5) * 0.8; }
    for (let x = xa + 4; x < xb - 2; x += 8 + mr() * 6) { const z = zA + 0.3 + mr() * (zB - zA - 0.6); const m = decal(CT.waterTrail(Math.floor(mr() * 4)), x, yy + 0.007, z, 2.8, 0.7, { rx: -Math.PI / 2, rough: 0.18 }); m.rotation.z = (mr() - 0.5) * 0.6; }
    litter(xa, xb, yy, zA, zB, Math.round(len * 1.6)); shards(xa, xb, yy, zA, zB, Math.round(len * 0.35), o.shard || M.rough);
    for (let x = xa + 2; x < xb - 2; x += 5.5 + mr() * 4) rubble(x, yy, zA + 0.4 + mr() * (zB - zA - 0.8), 0.28 + mr() * 0.35, 7, 0.06);
    const props = o.props || ['trashbag', 'cardboard_box_01', 'can_rusted', 'cement_bag'];
    heap(xa + 0.5, xb - 0.5, yy, -1.2, 1.0, Math.max(1, Math.round(len * 0.12)), props);
    for (let x = xa + 2; x < xb - 2; x += 5 + mr() * 5) { if (x > 207 && x < 222) continue; /* keep the menu backdrop camera clear */ const k = ['Barrel_01', 'wooden_crate_01', 'plastic_crate_03', 'old_tyre', 'cement_bag', 'metal_trash_can'][Math.floor(mr() * 6)]; propR(k, x, y, -3.0 + mr() * 1.2, k === 'Barrel_01' ? 1 : 1.15, (mr() - 0.5) * 0.3, mr() * 6.28, (mr() - 0.5) * 0.2); }
    for (let x = xa + 3; x < xb - 3; x += 7 + mr() * 6) floorBlood(x, y, -1.8 + mr() * 2.4, 1.4 + mr(), Math.floor(mr() * 6));
  };
  /* platforms */ dryFloor(4, 45.5, 1.1, { zA: -2.9, zB: 1.7, shard: M.tileWall, puddleGap: 7 }); dryFloor(252.5, 285, 1.1, { zA: -2.9, zB: 1.7, shard: M.tileWall, puddleGap: 7 });
  // chipped tile along the platform nosing + wet ballast patches on dry track beds
  for (const [xa, xb, y] of [[4, 45.5, 1.1], [252.5, 285, 1.1]]) {
    for (let x = xa + 2; x < xb - 1; x += 3.4 + mr() * 2.2) { const m = decal(CT.brokenTiles(Math.floor(mr() * 3)), x, y + 0.007, 0.85, 0.7 + mr() * 0.5, 0.55, { rx: -Math.PI / 2, rough: 0.9 }); m.rotation.z = (mr() - 0.5) * 0.4; }
  }
  for (const [xa, xb] of [[49.6, 66], [92, 101], [148, 151], [198, 207], [207, 224], [244, 249.5]]) {
    for (let x = xa + 1.5; x < xb - 1; x += 4.2 + mr() * 3) puddle(x, 0.01, -0.2 + mr() * 1.6, 1.6 + mr() * 1.4, 0.9 + mr() * 0.8, Math.floor(mr() * 4));
  }

  /* dry track-bed stretches (gravel floor at y=0) */ for (const [a, b] of [[49.6, 66], [92, 101], [101, 105.5], [129, 130], [148, 151], [198, 207], [207, 224], [244, 249.5]]) dryFloor(a, b, 0.0, { puddleGap: 4.5, slab: true });
  /* pump station concrete floor */ dryFloor(151, 166, 0.0, { puddleGap: 4, slab: true });
  // ---- tunnels: heaps on the track bed / flotsam / walkway clutter
  heap(48, 100, 0.0, -2.8, 2.6, 6, ['trashbag', 'cardboard_box_01', 'old_tyre', 'wooden_crate_01', 'cement_bag'], 0.5); heap(48, 100, 0.96, ZB + 0.05, ZB + 0.75, 4, ['trashbag', 'cement_bag']); litter(47, 101, 0.5, ZB + 0.6, 2.8, 36, true);
  heap(102, 150, 0.0, -2.8, 2.8, 4, ['trashbag', 'cardboard_box_01', 'old_tyre', 'wooden_crate_01'], 0.45); heap(130, 150, 0.96, ZB + 0.05, ZB + 0.75, 2, ['trashbag']); litter(101, 151, 0.45, ZB + 0.6, 2.8, 28, true); heap(106, 126, 1.05, -1.0, 1.0, 3, ['trashbag', 'vintage_suitcase', 'cardboard_box_01']);
  heap(152, 206, 0.0, -2.8, 2.6, 6, ['trashbag', 'cardboard_box_01', 'Barrel_01', 'plastic_crate_03'], 0.55); litter(151, 207, 0.55, ZB + 0.6, 2.8, 32, true); heap(160, 188, 3.6, -3.0, -0.9, 3, ['cardboard_box_01', 'plastic_crate_03', 'Barrel_01']);
  heap(208, 248, 0.0, -2.8, 2.6, 5, ['trashbag', 'cardboard_box_01', 'old_tyre', 'wooden_crate_01'], 0.42); heap(208, 248, 0.96, ZB + 0.05, ZB + 0.75, 3, ['trashbag', 'cement_bag']); litter(207, 249, 0.42, ZB + 0.6, 2.8, 28, true);
  heap(253, 284, 1.1, -3.0, 0.8, 5, ['trashbag', 'cardboard_box_01', 'plastic_crate_03', 'vintage_suitcase']);
  for (const [x, cy] of [[52.5, T1cG - 0.3], [71.0, T1cG - 0.3], [99.0, T1cG - 0.3], [125.2, 4.6], [149.0, 4.6], [212.4, 4.6], [233.0, 4.6], [246.4, 4.6]]) { const wy = x < 100 ? 0.5 : x < 150 ? 0.45 : 0.42; panel(x, x > 125 && x < 150 || x > 200 ? 0.42 : 0.45, -1.2 + (mr() - 0.5), cy, (mr() - 0.5) * 0.9, 1.0 + mr() * 0.4); if (mr() < 0.6) hangPanel(x + 2.2, -0.8 + mr() * 0.6, cy); }
  for (const [x, cy] of [[10, 4.4], [30.4, 4.4], [43.4, 4.4]]) { panel(x, 1.1, -0.4 + (mr() - 0.5) * 1.4, cy, (mr() - 0.5) * 0.7, 1.1); hangPanel(x + 1.6, -1.4, cy); }

  // extra walkway-ledge debris piles, fallen tiles/plaster and slumped bags along every tunnel ledge (foreground + back wall layers)
  for (const [xa, xb] of [[48, 100], [130, 150], [208, 248]]) { for (let x = xa + 2; x < xb; x += 5.5 + mr() * 3.5) { rubble(x, 0.96, ZB + 0.25 + mr() * 0.5, 0.4 + mr() * 0.5, 10, 0.08); if (mr() < 0.35) propR(mr() < 0.5 ? 'trashbag' : 'cement_bag', x + 0.4, 0.96, ZB + 0.35 + mr() * 0.4, 0.85 + mr() * 0.2, 0.08, mr() * 6, (mr() - 0.5) * 0.15); } shards(xa, xb, 0.96, ZB + 0.1, ZB + 0.8, 16, M.tileWall); litter(xa, xb, 0.96, ZB + 0.1, ZB + 0.8, 22); }
  for (let x = 50; x < 248; x += 16 + mr() * 8) { if (x > 150 && x < 207) continue; const wy = x < 100 ? 0.5 : x < 150 ? 0.45 : 0.42; heap(x, x + 1.4, 0.0, -2.3, 1.8, 1, ['trashbag', 'cardboard_box_01', 'old_tyre', 'plastic_crate_03'], wy + 0.02); }
  for (let x = 8; x < 45; x += 6 + mr() * 3) { rubble(x, 1.1, -3.0 + mr() * 3.6, 0.5 + mr() * 0.4, 8, 0.06); }
  // ---- wrecked train car section: derailed hull half-sunk against the back wall of tunnel 1
  { const pv = new THREE.Group(); const grp = new THREE.Group(); const x0 = 79.5, x1 = 94; const bx = (a, b, y0, y1, z0, z1, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(b - a, y1 - y0, z1 - z0), mat); m.position.set((a + b) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.castShadow = true; m.receiveShadow = true; grp.add(m); return m; };
    const zb = -3.5, zf = -1.55, y0 = 0.0, cy = 2.75;
    bx(x0, x1, y0, y0 + 0.14, zb, zf, M.trainEnd); bx(x0, x1, cy, cy + 0.12, zb, zf, M.trainEnd); bx(x0, x1, cy + 0.12, cy + 0.34, zb, zf, M.trainBody); bx(x0, x1, y0 + 0.14, y0 + 1.0, zb, zb + 0.07, M.trainBody); bx(x0, x1, y0 + 1.95, cy, zb, zb + 0.07, M.trainBody);
    for (let x = x0 + 0.6; x < x1 - 0.4; x += 2.1) bx(x - 0.12, x + 0.12, y0 + 1.0, y0 + 1.95, zb, zb + 0.07, M.trainBody);
    bx(x0, x0 + 0.08, y0 + 0.14, cy, zb, zf, M.trainEnd); // end wall (torn on the far side)
    bx(x1 - 0.08, x1, y0 + 0.14, y0 + 1.3, zb, zf, M.trainEnd); bx(x1 - 0.08, x1, y0 + 2.2, cy, zb, zf - 0.6, M.trainEnd);
    for (let x = x0 + 0.9; x < x1 - 1.6; x += 3.8) { bx(x, x + 2.8, y0 + 0.5, y0 + 0.58, zb + 0.07, zb + 0.55, M.seat); bx(x, x + 2.8, y0 + 0.58, y0 + 1.1, zb + 0.07, zb + 0.13, M.seat); }
    for (const x of [x0 + 3, x0 + 8.5]) { const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, cy - y0, 8), M.pole); pl.position.set(x, (cy + y0) / 2, -2.2); pl.rotation.z = x > x0 + 5 ? 0.35 : 0.0; grp.add(pl); }
    // torn roof section hanging + open side facing the camera (that is the missing front wall)
    const flap = bx(x0 + 4, x0 + 8, cy - 0.6, cy - 0.55, zb, zf, M.trainBody); flap.rotation.z = 0.6; flap.position.y -= 0.2;
    pv.position.set((x0 + x1) / 2, 0.5, 0); grp.position.x = -(x0 + x1) / 2; pv.rotation.z = -0.06; pv.add(grp); G.add(pv);
    rubble(78.6, 0.45, -2.0, 1.8, 40, 0.18); rubble(95.4, 0.45, -1.6, 1.2, 24, 0.16); heap(78, 96, 0.0, -1.5, -0.6, 6, ['cardboard_box_01', 'trashbag', 'plastic_bottle_gallon', 'vintage_suitcase'], 0.5); }
}

// ---------------- the level ----------------
function puddles(m) { if (!m || m.userData.puddle) return; m.userData.puddle = 1; m.customProgramCacheKey = () => 'puddle';
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPW; varying float vUp;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvPW = (modelMatrix * vec4(transformed, 1.0)).xyz; vUp = normalize(mat3(modelMatrix) * objectNormal).y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vPW; varying float vUp; float pN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); float a = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.55), b = fract(sin(dot(i + vec2(1, 0), vec2(127.1, 311.7))) * 43758.55), c = fract(sin(dot(i + vec2(0, 1), vec2(127.1, 311.7))) * 43758.55), d = fract(sin(dot(i + vec2(1, 1), vec2(127.1, 311.7))) * 43758.55); return mix(mix(a, b, f.x), mix(c, d, f.x), f.y); }
float pMask(){ if (vUp < 0.7) return 0.0; float n = pN(vPW.xz * 0.55) * 0.65 + pN(vPW.xz * 1.9) * 0.35; return smoothstep(0.52, 0.62, n); }`)
      .replace('#include <map_fragment>', '#include <map_fragment>\nfloat wetM = pMask(); diffuseColor.rgb *= mix(1.0, 0.55, wetM);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.06, wetM);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(mix(normal, normalize(vNormal), wetM));'); }; }
export function buildLevel(scene, quality, chapter = 1) {
  G = new THREE.Group(); L.group = G; scene.add(G); buckets = new Map();
  for (const k of Object.keys(L)) if (Array.isArray(L[k])) L[k].length = 0; delete L.bdoorDefs; delete L.floatRanges; delete L.surge; L.chapter = chapter; TROUGHS.length = 0;
  const wet = (m, r = 0.55) => { m.roughness = r; return m; };
  M = {
    concrete: pbr('concrete_wall_006'), dirtyConc: pbr('mc_concrete'), layers: pbr('concrete_layers', { color: 0x9a968e }), rough: pbr('rough_concrete', { color: 0x8a867c }),
    platform: pbr('worn_tile_floor', { color: 0xc2b8a4, rough: 0.78, metal: 0, normalScale: 1.25, key: 'p' }), gravel: pbr('gravel_floor_02', { color: 0x7a7368, rough: 0.92, metal: 0, normalScale: 1.15, key: 'g' }), rail: pbr('rusty_metal_02', { color: 0x7a5c48, rough: 0.7, key: 'rl' }), railTop: pbr('rusty_metal_02', { color: 0xa89880, rough: 0.45, key: 'rt' }),
    rust: pbr('mc_rust', { metal: 0.4 }), steel: pbr('rusty_painted_metal', { color: 0x6f6a64, key: 's' }), green: pbr('green_metal_rust'), brick: pbr('dark_brick_wall'), rubber: pbr('rubber_tiles'),
    tileWall: wet(pbr('mc_tile_wet', { color: 0x9c978a, key: 'tw' }), 0.5), band: pbr('green_metal_rust', { color: 0x4a7a5a, rough: 0.4, key: 'band' }),
    edge: pbr('rough_concrete', { color: 0xd1a628, key: 'edge' }), tie: pbr('rough_concrete', { color: 0x3a2c22, key: 'tie' }), conduit: pbr('rusty_painted_metal', { color: 0x777, key: 'cd' }),
    trainBody: pbr('painted_metal_shutter', { color: 0xc4c8cc, metal: 0.85, rough: 0.5, key: 'tb' }), trainEnd: pbr('rusty_painted_metal', { color: 0x9a9894, key: 'te' }), grate: pbr('metal_grate_rusty'), blue: pbr('blue_metal_plate'),
    seat: new THREE.MeshStandardMaterial({ color: 0x2e5f8f, roughness: 0.45 }), pole: new THREE.MeshStandardMaterial({ color: 0xb8bcc0, roughness: 0.25, metalness: 1 }), glass: new THREE.MeshStandardMaterial({ color: 0x0a0e10, roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.55 }),
    sand: pbr('rough_concrete', { color: 0x8c7a58, key: 'sand' }), ply: pbr('concrete_layers', { color: 0xa88a62, key: 'ply' }),
  };
  M.water = new THREE.MeshStandardMaterial({ color: 0x0f1a1b, roughness: 0.03, metalness: 0.2, normalMap: CT.rippleNormal(), normalScale: new THREE.Vector2(0.35, 0.35), transparent: true, opacity: 0.86, envMapIntensity: 0.9 });
  M.water.normalMap.repeat.set(0.25, 0.25);
  // v12 wet-floor shader (all qualities, ~10 ALU): world-space puddle mask on upward faces -> darker albedo + near-mirror roughness so lights streak in standing water
  for (const k of ['platform', 'gravel', 'dirtyConc', 'rough', 'rubber']) puddles(M[k]);
  M.deep = M.water.clone(); M.deep.color.set(0x070d0d); M.deep.opacity = 0.93; M.deep.normalMap = M.water.normalMap;
  { const t = CT.tactileMaps(); M.edge = new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.nor, roughnessMap: t.rough, roughness: 0.7, metalness: 0, color: 0xffffff }); M.edge.normalScale.set(1.6, 1.6); }

  if (chapter > 1 && CHAPTER_BUILDERS[chapter]) { CHAPTER_BUILDERS[chapter](levelKit()); return finishLevel(); }

  // ===== Service room (start) x -7..3.5, floor 1.1 =====
  const ry = 1.1;
  box(-8, 3.5, -0.6, ry, ZB, ZF, M.rough, 2); box(-7.6, -7, ry, 4.4, ZB, ZF, M.rough, 2); box(-8, 3.5, ry, 4.4, ZB - 0.4, ZB, M.rough, 2.4); box(-8, 3.6, 4.0, 4.5, ZB, ZF + 1.5, M.layers, 3);
  surf(-7, 3.6, ry, ry, 'concrete', { solidBelow: true }); wall(-7, -5, 10); ceil(-7, 3.5, 4.0);
  // door + frame at x=3.5 (wall with door), wall above to ceiling
  box(3.4, 3.7, 3.25, 4.4, ZB, ZF, M.rough, 2); box(3.38, 3.72, ry, 3.3, -0.9, -0.75, M.steel, 1); box(3.38, 3.72, ry, 3.3, 0.75, 0.9, M.steel, 1);
  const doorMesh = box(3.47, 3.6, ry, 3.22, -0.75, 0.75, M.blue, 1.2, { mesh: true }); const doorW = wall(3.53, ry, 3.25, { mat: 'metal' });
  decal(CT.textPanel(['AUTHORIZED', 'PERSONNEL ONLY'], { w: 512, h: 200, bg: '#c9c2a8', fg: '#7a1a14', border: '#7a1a14', font: 'bold 54px Helvetica, Arial' }), 3.46, 2.6, 0, 0.9, 0.35, { ry: -Math.PI / 2 });
  L.doors.push({ id: 'room', wall: doorW, mesh: doorMesh, open: false, axisX: 3.53 });
  // locker bank (loadout) + workbench + props
  for (let i = 0; i < 4; i++) { const lx = -6.6 + i * 0.62; box(lx, lx + 0.6, ry, ry + 1.9, ZB, ZB + 0.55, M.steel, 0.8); box(lx + 0.05, lx + 0.55, ry + 1.6, ry + 1.66, ZB + 0.551, ZB + 0.56, M.conduit, 0.3); }
  box(-6.62, -4.1, ry + 1.92, ry + 1.97, ZB, ZB + 0.58, M.steel, 1);
  box(-3.2, -0.6, ry + 0.9, ry + 0.96, ZB, ZB + 0.85, M.steel, 1); box(-3.15, -3.05, ry, ry + 0.9, ZB + 0.05, ZB + 0.8, M.steel, 1); box(-0.75, -0.65, ry, ry + 0.9, ZB + 0.05, ZB + 0.8, M.steel, 1);
  prop('metal_toolbox', -2.2, ry + 0.96, ZB + 0.4, 1, 0.3); prop('ammo_box', -1.3, ry + 0.96, ZB + 0.45, 1.2, 1.4); prop('power_box_01', 1.6, ry + 1.6, ZB + 0.05, 1.3, 0); prop('Barrel_01', 2.6, ry, ZB + 0.6, 1); prop('korean_fire_extinguisher_01', 0.5, ry, ZB + 0.25, 1);
  prop('cardboard_box_01', -4.2, ry, -1.6, 1.2, 0.4); prop('plastic_crate_03', -3.6, ry, ZB + 1.3, 1.3, 0.2);
  decal(CT.textPanel(['FIELD LOCKER', '~F.R.T. — EVIDENCE / GEAR'], { w: 512, h: 160, bg: '#20262a', fg: '#e3c56a', border: null, font: 'bold 52px Helvetica, Arial' }), -5.4, ry + 2.3, ZB + 0.03, 1.4, 0.44);
  decal(CT.poster(3), 0.2, ry + 1.7, ZB + 0.03, 0.55, 0.82);
  bulb(-2.0, 4.0, -0.6, { i: 9, dist: 9 }); bulb(1.8, 4.0, -0.6, { i: 5, dist: 7, flicker: 0.25 });
  L.interact.push({ id: 'locker', x: -5.4, y: ry, r: 1.3, label: 'Open field locker (loadout)', kind: 'locker' });
  L.interact.push({ id: 'roomDoor', x: 3.0, y: ry, r: 1.1, label: 'Open door', kind: 'door', door: 'room' });

  // ===== Harlow St station x 3.5..46 =====
  station(3.5, 46, 'HARLOW ST');
  surf(3.5, 46, ry, ry, 'tile', { solidBelow: true }); ceil(3.5, 46, 4.4);
  for (const [x, f, d] of [[7, 0, 0], [12, 0, 0], [17, 0.6, 0], [22, 0, 1], [27, 0, 0], [32, 0.25, 0], [37, 0, 0], [42, 0.85, 0]]) fluo(x, 4.2, -1.2, { flicker: f, dead: d });
  // benches (wood slats on steel) + bins + signs + graffiti + posters
  for (const bx of [10.5, 24, 38]) { for (let s = 0; s < 3; s++) box(bx - 1, bx + 1, ry + 0.42 + s * 0.005, ry + 0.46, ZB + 0.35 + s * 0.13, ZB + 0.45 + s * 0.13, M.tie, 0.6); box(bx - 1, bx + 1, ry + 0.5, ry + 0.9, ZB + 0.25, ZB + 0.3, M.tie, 0.6); for (const lx of [bx - 0.85, bx + 0.85]) box(lx - 0.03, lx + 0.03, ry, ry + 0.9, ZB + 0.2, ZB + 0.8, M.steel, 0.5); }
  prop('metal_trash_can', 18.5, ry, ZB + 0.6, 0.55, 0); prop('WetFloorSign_01', 15, ry, -0.6, 1.1, 0.5); prop('fire_alarm', 20.5, ry + 1.5, ZB + 0.02, 1.4); prop('korean_fire_extinguisher_01', 21.2, ry, ZB + 0.25, 1);
  [[8.5, 0], [16.5, 1], [29.5, 2], [35.5, 4], [44, 3]].forEach(([x, n]) => decal(CT.poster(n), x, ry + 1.35, ZB + 0.025, 0.7, 1.05));
  [[13.6, 0], [21.8, 1], [33, 2], [41, 3]].forEach(([x, n]) => decal(CT.graffiti(n), x, ry + 0.9 + (n % 2) * 0.5, ZB + 0.028, 2.4, 1.2, { rough: 0.5 }));
  decal(CT.textPanel(['NO ENTRY', '~TRACK AREA — DANGER: 600V'], { w: 512, h: 220, bg: '#f0ece0', fg: '#b01c10', border: '#b01c10' }), 45.4, ry + 1.6, ZB + 0.03, 1.1, 0.48);
  // platform end steps down to track level (x 46..49.5)
  for (let i = 0; i < 6; i++) { const sx = 46 + i * 0.58; box(sx, sx + 0.58, -0.6, ry - (i + 1) * (ry / 7), -1.6, 1.0, M.dirtyConc, 1); }
  box(45.8, 46.0, ry, ry + 1.05, -1.6, -1.55, M.steel, 1); box(45.8, 49.6, ry + 1.0, ry + 1.05, -1.62, -1.55, M.steel, 1, { rotZ: -0.3 });
  surf(46, 49.6, ry, 0, 'concrete', { solidBelow: true });

  // ===== Tunnel 1 x 46..101 (flooded, deep cut 74..90, catwalk) =====
  const T1c = 5.6;
  tunnelShell(46, 101, T1c); trackBed(49.6, 74); trackBed(90, 101);
  box(74, 90, -2.6, -2.0, ZB, ZF, M.gravel, 2); box(73.6, 74, -2.4, 0, ZB, ZF, M.dirtyConc, 2); box(90, 90.4, -2.4, 0, ZB, ZF, M.dirtyConc, 2);
  // broken track hanging into the cut
  box(74, 77.5, 0.13, 0.25, -0.76, -0.69, M.rail, 1, { rotZ: -0.35 }); box(86.6, 90, 0.13, 0.25, 0.69, 0.76, M.rail, 1, { rotZ: 0.3 });
  surf(49.6, 74, 0, 0, 'gravel', { solidBelow: true }); surf(74, 90, -2.0, -2.0, 'gravel'); surf(90, 101, 0, 0, 'gravel', { solidBelow: true });
  wall(74, -2.4, 2.25, { deep: true, mat: 'concrete' }); wall(90, -2.4, 2.25, { deep: true, mat: 'concrete' });
  L.deeps.push({ x0: 74, x1: 90, y: -0.5 });
  ceil(46, 101, T1c - 0.3);
  water(74, 90, -0.5); /* v8: the flood sits inside the cut, 0.5 m under the track edge */
  foreground(46, 101, { step: 8.5, off: 4, top: T1c });
  // catwalk at 3.2 (grating + rails + hangers), ladders at 71.5 and 92.4
  const cw = 3.2; box(70.6, 93.4, cw - 0.06, cw, -0.55, 0.55, M.grate, 1.2); for (const rz of [-0.55, 0.55]) { box(70.6, 93.4, cw + 1.0, cw + 1.05, rz - 0.025, rz + 0.025, M.steel, 1); box(70.6, 93.4, cw + 0.5, cw + 0.53, rz - 0.015, rz + 0.015, M.steel, 1); }
  for (let x = 71; x < 93.4; x += 1.8) for (const rz of [-0.55, 0.55]) box(x - 0.02, x + 0.02, cw, cw + 1.05, rz - 0.02, rz + 0.02, M.steel, 1);
  for (let x = 72; x < 93; x += 3.6) for (const rz of [-0.5, 0.5]) box(x - 0.015, x + 0.015, cw, T1c - 0.3, rz - 0.015, rz + 0.015, M.steel, 1);
  surf(70.6, 93.4, cw, cw, 'metal', { oneWay: true });
  const mkLadder = (x, y0, y1) => { for (const rz of [-0.25, 0.25]) box(x - 0.03, x + 0.03, y0, y1 + 1.0, rz - 0.03, rz + 0.03, M.steel, 1); for (let y = y0 + 0.3; y < y1 + 0.9; y += 0.3) { const g = new THREE.CylinderGeometry(0.016, 0.016, 0.5, 6); g.rotateX(Math.PI / 2); g.translate(x, y, 0); add(g, M.steel); } ladder(x, y0, y1); };
  mkLadder(71.4, 0, cw); mkLadder(92.6, 0, cw);
  decal(CT.textPanel(['DANGER', '~DEEP WATER — WASHOUT'], { w: 512, h: 220, bg: '#f2c22c', fg: '#111', border: '#111', stripe: true }), 72.6, 1.7, ZB + 0.03, 1.2, 0.52);
  for (const [x, f] of [[52, 0], [60, 0.5], [68, 0], [78, 0.3], [86, 0], [96, 0.7]]) { const l = bulb(x, T1c - 0.3, -0.8, { i: 5.5, dist: 8, flicker: f }); }
  fluo(82, cw + 1.9, 0, { i: 4, dist: 6, flicker: 0.9 });
  crossPassage(57, 0.9); crossPassage(98.5, 0.9, { sig: 0x22ff66 });
  [[63, 4], [88, 5]].forEach(([x, n]) => decal(CT.graffiti(n), x, 2.4, ZB + 0.03, 2.6, 1.3));
  prop('Barrel_01', 64.5, -0.25, 1.2, 1, 0.5); prop('Barrel_01', 66.2, 0, -1.8, 1, 1.2);
  box(65.2, 66.6, 0, 0.75, -0.5, 0.5, M.ply, 1); surf(65.2, 66.6, 0.75, 0.75, 'wood', { oneWay: true });
  // ===== checkpoint 1: emergency call box (blue light) x 101.5 =====
  box(101, 102, 0.9, 2.1, ZB, ZB + 0.25, M.blue, 0.8); decal(CT.textPanel(['EMERGENCY', '~ALARM · TELEPHONE'], { w: 512, h: 200, bg: '#1a3f8c', fg: '#fff', border: '#fff' }), 101.5, 1.9, ZB + 0.26, 0.9, 0.35);
  { const l = light(101.5, 2.6, ZB + 0.6, 0x3a6bff, 6, 7, { kind: 'cp' }); halo(l, 1.4, '70,120,255'); const s = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: 0x4a7bff })); s.position.set(101.5, 2.45, ZB + 0.3); G.add(s); }

  // ===== Tunnel 2 x 101..151 with derailed train car 108.5..126.5 =====
  tunnelShell(101, 151, 4.9); trackBed(101, 130); trackBed(148, 151); surf(101, 105.5, 0, 0, 'gravel', { solidBelow: true }); surf(129, 130, 0, 0, 'gravel', { solidBelow: true }); surf(148, 151, 0, 0, 'gravel', { solidBelow: true }); trough(130, 148); ceil(101, 151, 4.6);
  foreground(101, 151, { step: 9, off: 5, top: 4.9, skip: (x) => x > 107 && x < 128 });
  buildTrainCar(108.5, 126.5);
  surf(105.5, 108.5, 0, 1.05, 'metal', { solidBelow: true }); surf(108.5, 126.5, 1.05, 1.05, 'rubber', { solidBelow: true }); surf(126.5, 129, 1.05, 0, 'metal', { solidBelow: true }); ceil(108.5, 126.5, 3.25);
  for (const [x, f] of [[104, 0.4], [133, 0], [141, 0.6], [148, 0]]) bulb(x, 4.6, -0.8, { i: 5, dist: 8, flicker: f });
  crossPassage(136, 0.9, { water: 0.45 });
  decal(CT.graffiti(6), 144, 2.3, ZB + 0.03, 2.6, 1.3);
  // ===== Pump station x 151..207 =====
  const Pc = 8.5;
  box(151, 207, -0.6, Pc + 0.6, ZB - 0.4, ZB, M.brick, 2.2); box(151, 207, Pc, Pc + 0.5, ZB, ZF + 1.5, M.brick, 2.2);
  for (let x = 153; x < 207; x += 4) box(x - 0.25, x + 0.25, 0, Pc, ZB, ZB + 0.3, M.brick, 2);
  for (let x = 152; x < 207; x += 4) { box(x - 0.12, x + 0.12, Pc - 0.6, Pc, ZB, ZF + 1.4, M.steel, 1); }
  box(151, 168, -0.6, 0, ZB, ZF, M.dirtyConc, 2); box(184, 186, -0.6, 0, ZB, ZF, M.dirtyConc, 2); box(198, 207, -0.6, 0, ZB, ZF, M.dirtyConc, 2); box(168, 184, -3.6, -3.0, ZB, ZF, M.dirtyConc, 2);
  box(167.6, 168, -3.4, 0, ZB, ZF, M.dirtyConc, 2); box(184, 184.4, -3.4, 0, ZB, ZF, M.dirtyConc, 2);
  surf(151, 168, 0, 0, 'concrete', { solidBelow: true }); surf(168, 184, -3.0, -3.0, 'concrete'); surf(184, 186, 0, 0, 'concrete', { solidBelow: true }); surf(198, 207, 0, 0, 'concrete', { solidBelow: true }); trough(186, 198);
  wall(168, -3.4, 2.3, { deep: true }); wall(184, -3.4, 2.3, { deep: true }); L.deeps.push({ x0: 168, x1: 184, y: -0.5 });
  ceil(151, 207, Pc - 0.6); water(168, 184, -0.5);
  // pumps + big pipes along the back
  for (const px of [162, 172, 194]) { cyl(px, 1.0, -2.4, 0.8, 2.0, 'y', M.blue, 16, 2); cyl(px, 2.3, -2.4, 0.5, 0.6, 'y', M.steel, 14); cyl(px, 4.6, -2.4, 0.3, 4.2, 'y', M.rust, 12); }
  for (const [y, r] of [[6.9, 0.45], [5.6, 0.3]]) { const g = new THREE.CylinderGeometry(r, r, 56, 16); g.rotateZ(Math.PI / 2); g.translate(179, y, -2.6); add(g, M.rust); }
  foreground(151, 207, { step: 7, off: 3, top: Pc });
  // steel stairs 155..160 up to mezzanine 3.6 (160..188)
  const my = 3.6; for (let i = 0; i < 12; i++) { const sx = 155 + i * (5 / 12), sy = (i + 1) * (my / 12); box(sx, sx + 5 / 12, sy - 0.04, sy, -0.6, 0.6, M.grate, 0.6); }
  box(155, 160, -0.04, 0.04, 0.6, 0.65, M.steel, 1, { rotZ: Math.atan2(my, 5) }); surf(155, 160, 0, my, 'metal');
  box(160, 188, my - 0.08, my, -0.7, 0.7, M.grate, 1.2); for (const rz of [-0.7, 0.7]) box(160, 188, my + 1.0, my + 1.05, rz - 0.025, rz + 0.025, M.steel, 1);
  for (let x = 160.5; x < 188; x += 2) for (const rz of [-0.7, 0.7]) box(x - 0.025, x + 0.025, my, my + 1.05, rz - 0.025, rz + 0.025, M.steel, 1);
  for (let x = 162; x < 188; x += 5) box(x - 0.08, x + 0.08, 0, my, -0.08, 0.08, M.steel, 1);
  surf(160, 188, my, my, 'metal', { oneWay: true }); mkLadder(187.6, 0, my);
  // control panel + lever (mezzanine x 176)
  box(175.2, 176.8, my, my + 1.5, -1.3, -0.8, M.steel, 1); decal(CT.textPanel(['PUMP 4 — FLOODGATE', '~MANUAL RELEASE'], { w: 512, h: 160, bg: '#2a3a2e', fg: '#e9e1c6', border: '#c9a33a', font: 'bold 44px Helvetica, Arial' }), 176, my + 1.25, -0.79, 1.4, 0.44);
  const lever = new THREE.Group(); lever.position.set(176.4, my + 0.75, -0.7); const lh = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.6, 8), M.pole); lh.position.y = 0.3; const lk = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshStandardMaterial({ color: 0xaa2211, roughness: 0.4 })); lk.position.y = 0.6; lever.add(lh, lk); lever.rotation.z = 0.7; G.add(lever);
  L.interact.push({ id: 'lever', x: 176, y: my, r: 1.0, label: 'Pull floodgate release', kind: 'lever', obj: lever });
  // floodgate at 205
  const gate = box(204.7, 205.3, 0, 5.2, ZB, ZF, M.rust, 1.5, { mesh: true }); const gateW = wall(205, -1, 6, { mat: 'metal' }); box(204.5, 205.5, 5.2, Pc, ZB, ZF, M.brick, 2);
  L.doors.push({ id: 'gate', wall: gateW, mesh: gate, open: false, slide: 5.0 });
  for (const [x, f] of [[154, 0], [166, 0.5], [180, 0], [190, 0.3], [200, 0]]) bulb(x, Pc - 0.6, -0.8, { i: 8, dist: 11, flicker: f });
  fluo(176, my + 2.6, -0.3, { i: 5, dist: 7 });
  for (const [x, f] of [[160, 0], [171, 0.7], [186, 0], [197, 0.4]]) { const l = light(x, 2.8, 0.8, 0xbfd4e0, 7, 12, { flicker: f, kind: 'bulb' }); } // work lamps: keep the sump readable
  decal(CT.textPanel(['PUMP STATION 4', '~HARLOW LINE · NYCT 1931'], { w: 512, h: 200, bg: '#1d2b24', fg: '#e8dfc2', border: '#b39234' }), 158, 5.5, ZB + 0.03, 2.2, 0.86);
  // ===== Escape tunnel x 207..250 =====
  tunnelShell(207, 251, 4.9); trackBed(207, 224); trackBed(244, 249); surf(207, 224, 0, 0, 'gravel', { solidBelow: true }); surf(244, 248, 0, 0, 'gravel', { solidBelow: true }); ceil(207, 249, 4.6);
  trough(224, 244); L.surge = water(205.3, 249, -1.0, { surge: true });
  foreground(207, 251, { step: 8, off: 3, top: 4.9 });
  for (const [x, f] of [[212, 0], [221, 0.6], [230, 0], [239, 0.4], [246, 0]]) bulb(x, 4.6, -0.8, { i: 5, dist: 8, flicker: f });
  crossPassage(226, 0.9, { water: 0.4 }); decal(CT.graffiti(7), 234, 2.2, ZB + 0.03, 2.6, 1.3);
  // stairs up to Ferris Ave platform
  for (let i = 0; i < 6; i++) { const sx = 248 + i * 0.58; box(sx, sx + 0.58, -0.6, (i + 1) * (ry / 6), -1.6, 1.0, M.dirtyConc, 1); }
  surf(248, 251.5, 0, ry, 'concrete', { solidBelow: true });
  // ===== Safe Haven: Ferris Ave x 251..286 =====
  station(251.5, 286, 'FERRIS AVE'); surf(251.5, 286, ry, ry, 'tile', { solidBelow: true }); ceil(251.5, 286, 4.4); wall(285.5, -1, 10);
  box(285.5, 286.5, -0.6, 5, ZB, ZF, M.rough, 2);
  // fortification: sandbag walls, plywood, chain-link gate, floodlights
  for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { const z = -3.4 + i * 0.42 + (r % 2) * 0.2; if (z > -0.95 && z < 1.0 && r < 4) continue; box(261.6, 262.4, ry + r * 0.22, ry + r * 0.22 + 0.21, z, z + 0.4, M.sand, 0.5); }
  box(261.9, 262.1, ry, ry + 2.6, -3.5, -0.95, M.ply, 1.2); decal(CT.textPanel(['SAFE HAVEN', '~FERRIS AVE · FEMA SHELTER 12', '~SURVIVORS WELCOME'], { w: 512, h: 300, bg: '#b89a6c', fg: '#1a1a1a', border: null, font: 'bold 64px Arial Black, Arial' }), 261.85, ry + 1.7, -2.2, 1.9, 1.1, { ry: -Math.PI / 2 });
  const fence = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 2.4), new THREE.MeshStandardMaterial({ map: CT.chainlink(), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, metalness: 0.8, roughness: 0.4 })); fence.material.map.repeat.set(4, 5); fence.rotation.y = Math.PI / 2; fence.position.set(262, ry + 1.2, 0.02); G.add(fence);
  const hgate = new THREE.Group(); hgate.add(fence); G.add(hgate); L.havenGate = hgate;
  const hw = wall(262, ry - 0.5, ry + 2.6, { mat: 'metal', haven: true }); L.doors.push({ id: 'haven', wall: hw, mesh: hgate, open: false, slide: 2.6 });
  for (const [x, z] of [[263, -2.6], [270, -2.6], [278, -2.6]]) { prop('security_light', x, 3.6, ZB + 0.05, 1.6, 0); const l = light(x, 3.3, z + 1.5, 0xfff1d8, 9, 14, { kind: 'flood' }); halo(l, 2.6); }
  for (const [x, f] of [[255, 0], [268, 0], [276, 0], [283, 0]]) fluo(x, 4.2, -1.2, { i: 8 });
  prop('medical_box', 266, ry, ZB + 0.6, 1.4, 0.3); prop('plastic_crate_03', 268, ry, ZB + 0.5, 1.4, 0); prop('plastic_crate_03', 268, ry + 0.27, ZB + 0.5, 1.4, 0.2); prop('Barrel_01', 272, ry, ZB + 0.5, 1); prop('cardboard_box_01', 274, ry, ZB + 0.5, 1.4);
  L.triggers.push({ id: 'havenArrive', x: 257, once: true }); L.triggers.push({ id: 'end', x: 265.5, once: true });

  T1cG = T1c; my_G = my; mess(); L.bobs = []; floaters(); clearTroughs();
  serviceDoors();
  // ===== interactions / story triggers / spawns =====
  L.triggers.push({ id: 'platform', x: 6, once: true }, { id: 'survivor1Hint', x: 26, once: true }, { id: 'tunnel1', x: 50, once: true }, { id: 'deepWarn', x: 69, once: true }, { id: 'cp1', x: 101.5, once: true, cp: 1 }, { id: 'train', x: 105, once: true }, { id: 'trainInside', x: 110, once: true }, { id: 'cp2', x: 151.5, once: true, cp: 2 }, { id: 'pumpRoom', x: 154, once: true }, { id: 'cp3', x: 208, once: true, cp: 3 }, { id: 'surge', x: 213, once: true });
  L.spawns = [ // v7: far fewer monsters, and the director in game.js only lets ONE be active near the player (water = crawler only)
    { type: 'stalker', x: 58, y: 0 }, { type: 'crawler', x: 156, y: 7.5, ceil: true }, { type: 'brute', x: 176, y: -3.0, dormant: true },
    { type: 'stalker', x: 201, y: 0 }, { type: 'crawler', x: 218, y: 4.55, ceil: true },
    ...[[82, -2.0], [138, -TD], [182, -3.0], [234, -TD]].map(([x, y]) => ({ type: 'wcrawler', x, y })),
  ];
  L.survivorSpots = [
    { id: 'maria', name: 'Maria Okafor', role: 'station agent', female: true, x: 33.5, y: ry, pose: 'sit', outfit: 0 },
    { id: 'jonah', name: 'Jonah Reyes', role: 'train conductor', x: 122.5, y: 1.05, pose: 'crouch', outfit: 1 },
    { id: 'dev', name: 'Dev Patel', role: 'pump engineer', x: 185.5, y: my, pose: 'sit', outfit: 2 },
  ];
  L.pickupSpots = [
    { kind: 'battery', x: 24, y: ry + 0.47 }, { kind: 'side', x: 41, y: ry }, { kind: 'prim', x: 65.9, y: 0.75 }, { kind: 'medkit', x: 93, y: cw },
    { kind: 'medkit', x: 112, y: 1.05 }, { kind: 'prim', x: 118.5, y: 1.05 }, { kind: 'battery', x: 124.5, y: 1.05 }, { kind: 'gadget', x: 139, y: 0 },
    { kind: 'side', x: 158, y: 0 }, { kind: 'prim', x: 180, y: my }, { kind: 'battery', x: 170, y: my }, { kind: 'medkit', x: 196, y: 0 }, { kind: 'prim', x: 210, y: 0 }, { kind: 'side', x: 228, y: 0 },
  ];
  L.checkpoints = [{ x: -3.5, y: ry }, { x: 101.5, y: 0 }, { x: 152.5, y: 0 }, { x: 208.5, y: 0 }];

  return finishLevel();
}
function finishLevel() {
  // ===== water meshes =====
  for (const w of L.waters) {
    const z0 = w.z0 ?? ZB, z1 = w.z1 ?? ZF; const g = new THREE.PlaneGeometry(w.x1 - w.x0, z1 - z0, 1, 1); g.rotateX(-Math.PI / 2);
    const uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + (w.x0 + w.x1) / 2), p.getZ(i) + (z0 + z1) / 2);
    const m = new THREE.Mesh(g, M.water); m.position.set((w.x0 + w.x1) / 2, w.y, (z0 + z1) / 2); m.renderOrder = 2; G.add(m); w.mesh = m; L.waterMeshes.push(m);
  }
  for (const d of L.deeps) { const g = new THREE.PlaneGeometry(d.x1 - d.x0, ZF - ZB); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, M.deep); m.position.set((d.x0 + d.x1) / 2, d.y + 0.005, (ZB + ZF) / 2); m.renderOrder = 3; G.add(m); }
  // reflected halos under water surfaces (cheap mirror of light fixtures)
  for (const l of L.lights) { if (!l.halo) continue; const wy = waterAt(l.pos.x); if (wy < -100) continue; const s = l.halo.clone(); s.material = l.halo.material.clone(); s.material.opacity = 0.22; s.position.y = 2 * wy - l.pos.y; s.scale.set(l.halo.scale.x * 0.8, l.halo.scale.y * 1.6, 1); G.add(s); l.refl = s; }

  // ===== merge static geometry per material =====
  for (const [mat, list] of buckets) { const merged = mergeGeometries(list.map((g) => g.index ? g.toNonIndexed() : g), false); if (!merged) continue; const m = new THREE.Mesh(merged, mat); m.receiveShadow = true; m.castShadow = false; G.add(m); }
  buckets = new Map();
  return L;
}

function buildTrainCar(x0, x1) {
  const fy = 1.05, cy = 3.25, zb = -1.45, zf = 1.45; const roll = 0.07;
  const car = new THREE.Group(); car.position.set(0, 0, 0); G.add(car);
  const inner = []; const prevG = G; G = car; const prevB = buckets; buckets = new Map();
  // underframe + trucks
  box(x0 + 0.3, x1 - 0.3, 0.35, fy - 0.05, zb + 0.2, zf - 0.2, M.trainEnd, 1.5);
  for (const tx of [x0 + 2.6, x1 - 2.6]) { box(tx - 1.2, tx + 1.2, 0.2, 0.75, -0.9, 0.9, M.rust, 1); for (const wx of [tx - 0.75, tx + 0.75]) for (const wz of [-0.72, 0.72]) cyl(wx, 0.42, wz, 0.42, 0.12, 'z', M.rust, 16); }
  // floor, ceiling, back wall with windows, ends with door openings
  box(x0, x1, fy - 0.06, fy, zb, zf, M.rubber, 1.2); box(x0, x1, cy, cy + 0.08, zb, zf, M.trainEnd, 1.5);
  box(x0, x1, cy + 0.08, cy + 0.32, zb, zf, M.trainBody, 2);
  // back side: lower panel, window strip, upper
  box(x0, x1, fy, fy + 0.95, zb - 0.06, zb, M.trainBody, 1.2); box(x0, x1, fy + 1.85, cy + 0.08, zb - 0.06, zb, M.trainBody, 1.2);
  for (let x = x0 + 0.6; x < x1 - 0.5; x += 2.25) { box(x - 0.15, x + 0.15, fy + 0.95, fy + 1.85, zb - 0.06, zb, M.trainBody, 1); }
  const backGlass = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, 0.9), M.glass); backGlass.position.set((x0 + x1) / 2, fy + 1.4, zb - 0.03); car.add(backGlass);
  // interior: seats along back wall, poles, grab rail, ad frames, ceiling lights
  for (let x = x0 + 1.2; x < x1 - 1.2; x += 4.5) { box(x, x + 3.2, fy + 0.42, fy + 0.48, zb, zb + 0.48, M.seat, 0.5); box(x, x + 3.2, fy + 0.48, fy + 0.95, zb, zb + 0.06, M.seat, 0.5); box(x + 0.1, x + 3.1, fy, fy + 0.42, zb, zb + 0.4, M.trainEnd, 0.6); }
  for (let x = x0 + 2.8; x < x1 - 1; x += 4.5) cyl(x, (fy + cy) / 2, 0.15, 0.022, cy - fy, 'y', M.pole, 10);
  { const g = new THREE.CylinderGeometry(0.018, 0.018, x1 - x0 - 1, 8); g.rotateZ(Math.PI / 2); g.translate((x0 + x1) / 2, cy - 0.25, -0.5); add(g, M.pole); }
  for (let x = x0 + 1.5; x < x1 - 1; x += 3.0) { const n = Math.floor(x) % 5; decal(CT.poster(n), x + 0.6, cy - 0.35, zb + 0.07, 0.9, 0.3, { ry: 0 }).scale.set(1, 0.33 * 1.5, 1); }
  // ends: walls with a door-shaped opening (the doors are gone)
  for (const ex of [x0, x1]) { box(ex - 0.04, ex + 0.04, fy, cy, zb, -0.45, M.trainEnd, 1); box(ex - 0.04, ex + 0.04, fy, cy, 0.45, zf, M.trainEnd, 1); box(ex - 0.04, ex + 0.04, fy + 2.0, cy, -0.45, 0.45, M.trainEnd, 1); }
  decal(CT.letters('4417', '#1b1b1b', null, 512, 192, '900 120px Arial Black, Arial'), x0 + 2.5, cy - 0.15, zf + 0.07, 0.9, 0.34);
  decal(CT.textPanel(['L', '~HARLOW LN'], { w: 256, h: 256, bg: '#111', fg: '#e8a020', border: null, font: 'bold 120px Helvetica, Arial' }), x1 - 1.6, fy + 1.4, zb + 0.07, 0.4, 0.4);
  for (const x of [x0 + 3, x0 + 7.5, x0 + 12, x1 - 2]) { const em = new THREE.MeshStandardMaterial({ color: 0x222, emissive: 0xe8f0ff, emissiveIntensity: 1.5 }); const t = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.04, 0.16), em); t.position.set(x, cy - 0.03, -0.6); car.add(t); const l = light(x, cy - 0.35, 0.4, 0xd8e6ff, 3.5, 6, { flicker: 0.7, mats: [em] }); }
  for (const [mat, list] of buckets) { const merged = mergeGeometries(list.map((g) => g.index ? g.toNonIndexed() : g), false); const m = new THREE.Mesh(merged, mat); m.receiveShadow = true; car.add(m); }
  buckets = new Map();
  // front side panel (near camera) - fades out when the player is inside
  const fp = new THREE.Group(); car.add(fp); G = fp;
  const fmat = M.trainBody.clone(); fmat.transparent = true; const gmat = M.glass.clone();
  const parts = [box(x0, x1, fy - 0.3, fy + 0.95, zf, zf + 0.06, fmat, 1.2, { mesh: true }), box(x0, x1, fy + 1.85, cy + 0.32, zf, zf + 0.06, fmat, 1.2, { mesh: true })];
  for (let x = x0 + 0.6; x < x1 - 0.5; x += 2.25) parts.push(box(x - 0.15, x + 0.15, fy + 0.95, fy + 1.85, zf, zf + 0.06, fmat, 1, { mesh: true }));
  const fg = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, 0.9), gmat); fg.position.set((x0 + x1) / 2, fy + 1.4, zf + 0.03); fp.add(fg);
  const num = decal(CT.letters('4417', '#1b1b1b', null, 512, 192, '900 120px Arial Black, Arial'), x0 + 3, fy + 2.15, zf + 0.07, 0.9, 0.34);
  const strip = box(x0, x1, fy + 0.6, fy + 0.72, zf + 0.06, zf + 0.07, new THREE.MeshStandardMaterial({ color: 0x8a1a14, roughness: 0.5, transparent: true }), 1, { mesh: true });
  L.fades.push({ x0, x1, y0: fy - 0.2, y1: cy + 0.2, mats: [fmat, gmat, num.material, strip.material], a: 1 });
  G = car;
  // derailed: tilt and roll the whole car
  car.rotation.x = roll; car.position.z = -0.1;
  G = prevG; buckets = prevB;
}

// v9: builders shared with the chapter levels (src/levels2.js register themselves here to avoid a circular import)
export const CHAPTER_BUILDERS = {};
export function levelKit() { return { L, get M() { return M; }, get G() { return G; }, setG(g) { G = g; }, box, add, cyl, plane, decal, prop, propR, light, halo, fluo, bulb, trackBed, trough, tunnelShell, foreground, crossPassage, station, surf, wall, ceil, ladder, water, floaters, serviceDoors, clearTroughs, ZB, ZF }; }
