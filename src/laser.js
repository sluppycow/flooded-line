// Red laser sight on every gun, mounted in the weapon-light unit. One cheap beam quad + two additive dot sprites.
// The dot sits exactly where the muzzle ray along the aim direction first meets level geometry, an enemy or the water,
// and Player.fire() sends the bullets to that same point.
import * as THREE from 'three';
import { L, rayLevel } from './level.js';
import { settings } from './save.js';
import { In } from './input.js';

function dotTexture(solid) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  if (solid) { g.addColorStop(0, 'rgba(255,150,140,1)'); g.addColorStop(0.12, 'rgba(255,60,48,1)'); g.addColorStop(0.24, 'rgba(255,24,14,1)'); g.addColorStop(0.3, 'rgba(235,10,0,0.55)'); g.addColorStop(0.55, 'rgba(255,10,0,0.14)'); g.addColorStop(1, 'rgba(255,0,0,0)'); }
  else { g.addColorStop(0, 'rgba(255,235,225,1)'); g.addColorStop(0.1, 'rgba(255,205,190,1)'); g.addColorStop(0.2, 'rgba(255,40,24,0.95)'); g.addColorStop(0.38, 'rgba(255,20,10,0.38)'); g.addColorStop(0.65, 'rgba(255,10,0,0.1)'); g.addColorStop(1, 'rgba(255,0,0,0)'); }
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const TMP = new THREE.Vector3(); const Z_LEVEL = 0.06; const TMP2 = new THREE.Vector3(), TMP3 = new THREE.Vector3(); const PULL = 0.5; const V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), TMP4 = new THREE.Vector3(), TMP5 = new THREE.Vector3(), TMP6 = new THREE.Vector3(), MB = new THREE.Matrix4();
export class Laser {
  constructor(scene) {
    const tex = dotTexture(false), texS = dotTexture(true);
    const mk = (t, bl) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, blending: bl, depthTest: true, depthWrite: false, transparent: true, fog: false })); s.renderOrder = 999; s.visible = false; s.frustumCulled = false; scene.add(s); return s; };
    this.dot = mk(texS, THREE.NormalBlending); this.src = mk(tex, THREE.AdditiveBlending);
    const geo = new THREE.PlaneGeometry(1, 1); const col = new Float32Array(4 * 3).fill(1); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.beam = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xff2a18, vertexColors: true, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    this.beam.visible = false; this.beam.frustumCulled = false; this.beam.renderOrder = 998; scene.add(this.beam);
    this.hit = null; this.on = false; this.k = 0; this.t = 0;
  }
  hide() { this.on = false; this.hit = null; this.dot.visible = this.src.visible = this.beam.visible = false; this.k = 0; }
  // P: player, ctx: frame context (needs ctx.camera while playing)
  update(P, ctx, dt) {
    const gun = P.gun; const cam = ctx && ctx.camera;
    if (!cam || !gun || settings.laser === false || P.dead || P.ladder || P.holster || P.cine || P.heal || P.swapT > 0.05) { this.hide(); return; }
    const W = gun.W, m = gun.model; const mz = P.muzzle; const dx = P.aimDir.x, dy = P.aimDir.y;
    // fade out while the gun is lowered / swapped, in while it is up
    const want = (P.runK || 0) > 0.05 ? 0 : P.reload && !W.shell ? 0.45 : 1; this.k += (want - this.k) * Math.min(1, dt * 10); this.t += dt;
    // --- first thing the aim ray touches ---
    const range = Math.min(W.range, 80); let tHit = range, kind = 0;
    const lh = rayLevel(mz.x, mz.y, dx, dy, range); if (lh) { tHit = lh.t; kind = 1; }
    if (dy < 0) for (const w of L.waters) { if (w.visualOnly) continue; const t = (w.y - mz.y) / dy; if (t > 0 && t < tHit) { const x = mz.x + dx * t; if (x >= w.x0 && x <= w.x1) { tHit = t; kind = 2; } } }
    const en = ctx.enemies; if (en) for (let i = 0; i < en.length; i++) { const e = en[i]; if (e.dead || !e.rayHit) continue; if (Math.abs((e.x ?? mz.x) - mz.x) > range + 6) continue; const t = e.rayHit(mz.x, mz.y, dx, dy, tHit); if (t !== null && t < tHit) { tHit = t; kind = 3; } }
    const hasHit = kind > 0; const hx = mz.x + dx * tHit, hy = mz.y + dy * tHit;
    this.hit = hasHit ? { x: hx, y: hy, t: tHit, kind } : null; const nrm = kind === 1 ? lh : null; const nx = nrm ? nrm.nx || 0 : 0, ny = nrm ? nrm.ny || 0 : 0; /* dot sits just off the surface, in the play plane; real geometry in front of it hides it */ const dz = kind === 3 ? 0.3 : kind === 1 ? Z_LEVEL : 0.03; this.on = true;
    // --- screen-size compensation: the dot stays readable on a phone at any camera distance ---
    const cd = cam.position.distanceTo(TMP.set(hx, hy, 0)); const wpp = 2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) / Math.max(300, innerHeight); // world units per pixel per metre
    const px = (In.phone ? 30 : 22) * Math.min(1.5, Math.max(0.9, innerHeight / 620));
    const flick = 1 + 0.06 * Math.sin(this.t * 41);
    if (hasHit) { const sz = Math.max(0.07, px * wpp * cd) * flick; /* pulled toward the camera along its own view ray so ballast / clutter bumps on the lane never swallow it, while pillars and pipes that really stand between camera and dot (z ~ 3) still hide it; scale compensates for the perspective shift */ const hp = TMP2.set(hx + nx * 0.03, hy + ny * 0.03 + (kind === 2 ? 0.02 : 0), dz); const toC = TMP3.copy(cam.position).sub(hp); const dd = toC.length(); const pull = Math.min(PULL, dd * 0.5); hp.addScaledVector(toC, pull / dd); const sc = (dd - pull) / dd; this.dot.position.copy(hp); this.dot.scale.set(sz * sc, sz * sc, 1); this.dot.material.opacity = this.k; this.dot.visible = true; } else this.dot.visible = false;
    // --- emitter glow + faint beam from the weapon-light unit ---
    const lp = P.lightPoint; const ox = lp.x, oy = lp.y; const ed = cam.position.distanceTo(TMP.set(ox, oy, 0));
    const ss = Math.max(0.03, 11 * wpp * ed); this.src.position.set(ox, oy, 0.1); this.src.scale.set(ss, ss, 1); this.src.material.opacity = 0.8 * this.k; this.src.visible = true;
    const ex = hasHit ? hx : ox + dx * 24, ey = hasHit ? hy : oy + dy * 24; const bx = ex - ox, by = ey - oy; const len = Math.hypot(bx, by);
    if (len > 0.05) {
      const th = Math.max(0.004, 1.5 * wpp * ed); const pl = (x, y, z, out) => { out.set(x, y, z); const tc = TMP3.copy(cam.position).sub(out); const d = tc.length(); const pu = Math.min(PULL, d * 0.5); out.addScaledVector(tc, pu / d); return d; };
      const dA = pl(ox, oy, 0.02, V1), dB = pl(ex, ey, 0.02, V2); const sA = 1; const axis = TMP4.copy(V2).sub(V1); const L2 = axis.length(); axis.normalize(); const mid = TMP5.copy(V1).add(V2).multiplyScalar(0.5); const zc = TMP3.copy(cam.position).sub(mid).normalize(); zc.addScaledVector(axis, -zc.dot(axis)).normalize(); const yc = TMP6.crossVectors(zc, axis);
      this.beam.matrixAutoUpdate = true; this.beam.position.copy(mid); this.beam.quaternion.setFromRotationMatrix(MB.makeBasis(axis, yc, zc)); this.beam.scale.set(L2, th * ((dA + dB) / 2 - PULL) / ((dA + dB) / 2), 1);
      const c = this.beam.geometry.attributes.color; const a0 = 1, a1 = hasHit ? 0.55 : 0; /* verts: 0 TL(-x), 1 TR(+x), 2 BL, 3 BR */ for (const i of [0, 2]) c.setXYZ(i, a0, a0, a0); for (const i of [1, 3]) c.setXYZ(i, a1, a1, a1); c.needsUpdate = true;
      this.beam.material.opacity = 0.34 * this.k; this.beam.visible = true;
    } else this.beam.visible = false;
  }
}
