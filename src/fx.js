// Particles & effects: muzzle flash, casings, sparks, splashes, ripples, ichor, steam, drips.
import * as THREE from 'three';
import * as CT from './ctex.js';
import { casingMesh } from './weapons.js';
import { groundAt, waterAt } from './level.js';
import { SFX } from './audio.js';
const bloodTex = [], bloodDecals = [];
export const FX = { list: [], scene: null, flashLight: null, flashT: 0 };
let flashMat, dropMat, smokeMat, sparkMat, ichorMat, ringGeo, ringMat, tracerMat;
export function initFX(scene) {
  FX.scene = scene; FX.list.length = 0;
  flashMat = new THREE.SpriteMaterial({ map: CT.glowSprite('255,214,150'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
  dropMat = new THREE.SpriteMaterial({ map: CT.glowSprite('200,215,220'), transparent: true, depthWrite: false, opacity: 0.7 });
  smokeMat = new THREE.SpriteMaterial({ map: CT.smokeSprite(), transparent: true, depthWrite: false, opacity: 0.5, color: 0x9aa2a6 });
  sparkMat = new THREE.SpriteMaterial({ map: CT.glowSprite('255,190,90'), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false });
  ichorMat = new THREE.SpriteMaterial({ map: CT.glowSprite('40,12,8'), transparent: true, depthWrite: false, opacity: 0.95 });
  tracerMat = new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false });
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.strokeStyle = 'rgba(220,235,240,0.9)'; g.lineWidth = 5; g.beginPath(); g.arc(64, 64, 56, 0, 7); g.stroke(); g.globalAlpha = 0.4; g.lineWidth = 3; g.beginPath(); g.arc(64, 64, 44, 0, 7); g.stroke();
  const rt = new THREE.CanvasTexture(c); ringGeo = new THREE.PlaneGeometry(1, 1); ringGeo.rotateX(-Math.PI / 2); ringMat = new THREE.MeshBasicMaterial({ map: rt, transparent: true, depthWrite: false, opacity: 0.5, blending: THREE.AdditiveBlending });
  FX.flashLight = new THREE.PointLight(0xffc27a, 0, 14, 1.6); scene.add(FX.flashLight);
}
function spr(mat, pos, s) { const o = new THREE.Sprite(mat.clone()); o.position.copy(pos); o.scale.setScalar(s); FX.scene.add(o); return o; }
function push(o) { FX.list.push(o); if (FX.list.length > 260) { const r = FX.list.shift(); r.obj.removeFromParent(); } }
export const fx = {
  muzzle(pos, dir, big = 1) {
    const s = spr(flashMat, pos, 0.55 * big); s.material.rotation = Math.random() * 6; push({ obj: s, life: 0.05, t: 0, kind: 'fade' });
    const s2 = spr(flashMat, pos.clone().addScaledVector(dir, 0.12 * big), 0.35 * big); push({ obj: s2, life: 0.04, t: 0, kind: 'fade' });
    FX.flashLight.position.copy(pos).addScaledVector(dir, 0.2); FX.flashLight.intensity = 180 * big; FX.flashT = 0.06;
    for (let i = 0; i < 3; i++) { const sm = spr(smokeMat, pos, 0.15); push({ obj: sm, life: 1.2 + Math.random(), t: 0, kind: 'smoke', vel: new THREE.Vector3(dir.x * 0.5 + (Math.random() - 0.5) * 0.2, 0.15 + Math.random() * 0.1, (Math.random() - 0.5) * 0.2), grow: 0.6 }); }
  },
  casing(pos, vel, kind) {
    const m = casingMesh(kind); m.position.copy(pos); FX.scene.add(m);
    push({ obj: m, life: 7, t: 0, kind: 'casing', vel: vel.clone(), spin: new THREE.Vector3(Math.random() * 20, Math.random() * 20, Math.random() * 20), ck: kind, bounces: 0 });
  },
  mag(pos, vel, mesh) { const m = mesh.clone(); m.position.copy(pos); FX.scene.add(m); push({ obj: m, life: 8, t: 0, kind: 'casing', vel: vel.clone(), spin: new THREE.Vector3(0, 0, 4), ck: 'mag', bounces: 0 }); },
  spark(pos, nx, ny, mat) {
    const n = mat === 'metal' ? 9 : 4; for (let i = 0; i < n; i++) { const s = spr(mat === 'metal' ? sparkMat : smokeMat, pos, mat === 'metal' ? 0.05 : 0.08); const a = Math.atan2(ny, nx) + (Math.random() - 0.5) * 2; const sp = mat === 'metal' ? 3 + Math.random() * 4 : 0.6 + Math.random();
      push({ obj: s, life: mat === 'metal' ? 0.25 + Math.random() * 0.3 : 0.6, t: 0, kind: mat === 'metal' ? 'spark' : 'smoke', vel: new THREE.Vector3(Math.cos(a) * sp, Math.sin(a) * sp, (Math.random() - 0.5) * sp), grow: 0.4 }); }
    const d = spr(smokeMat, pos, 0.2); d.material.color.set(mat === 'concrete' || mat === 'tile' ? 0xb8b0a0 : 0x6a625a); push({ obj: d, life: 1.2, t: 0, kind: 'smoke', vel: new THREE.Vector3(nx * 0.4, ny * 0.4 + 0.1, 0), grow: 0.8 });
  },
  splash(x, y, size = 1, z = 0) {
    const p = new THREE.Vector3(x, y, z); const n = Math.round(8 * size + 3);
    for (let i = 0; i < n; i++) { const s = spr(dropMat, p, 0.03 + Math.random() * 0.04 * size); push({ obj: s, life: 1.2, t: 0, kind: 'drop', vel: new THREE.Vector3((Math.random() - 0.5) * 1.6 * size, 1.2 + Math.random() * 2.2 * size, (Math.random() - 0.5) * 1.2), wy: y }); }
    this.ripple(x, y, 0.4 + size * 0.5, z);
  },
  ripple(x, y, size = 0.6, z = 0) { const r = new THREE.Mesh(ringGeo, ringMat.clone()); r.position.set(x, y + 0.012, z); r.scale.setScalar(0.05); r.renderOrder = 4; FX.scene.add(r); push({ obj: r, life: 1.4, t: 0, kind: 'ring', size }); },
  ichor(pos, dx, dy, amount = 1) {
    for (let i = 0; i < 6 * amount; i++) { const s = spr(ichorMat, pos, 0.05 + Math.random() * 0.06); const sp = 1 + Math.random() * 2.5; push({ obj: s, life: 0.9, t: 0, kind: 'drop', vel: new THREE.Vector3(dx * sp + (Math.random() - 0.5), dy * sp + Math.random() * 1.5, (Math.random() - 0.5) * 0.8), wy: -99 }); }
  },
  // moderate, persistent blood: a dark splat on the floor under the hit (never on water), capped and recycled
  blood(x, y, dx = 0, size = 1) {
    const g = groundAt(x, y + 0.3, 1.2); if (!g) return; if (waterAt(x) > g.y - 0.02) { this.ichor(new THREE.Vector3(x, waterAt(x) + 0.02, 0), 0, 0.3, 0.3 * size); return; }
    if (!bloodTex.length) for (let i = 0; i < 4; i++) bloodTex.push(CT.bloodSplat(i));
    const m = new THREE.MeshStandardMaterial({ map: bloodTex[Math.floor(Math.random() * 4)], transparent: true, depthWrite: false, roughness: 0.3, metalness: 0, polygonOffset: true, polygonOffsetFactor: -3, color: 0x9a4a40 });
    const sz = (0.35 + Math.random() * 0.35) * size; const d = new THREE.Mesh(new THREE.PlaneGeometry(sz * 1.4, sz), m); d.rotation.x = -Math.PI / 2; d.rotation.z = Math.random() * 6.28;
    d.position.set(x + dx * 0.25 * size, g.y + 0.004 + bloodDecals.length * 0.00002, (Math.random() - 0.5) * 1.2); d.renderOrder = 2; FX.scene.add(d); bloodDecals.push(d);
    if (bloodDecals.length > 36) { const o = bloodDecals.shift(); o.parent && o.parent.remove(o); o.geometry.dispose(); o.material.dispose(); }
  },
  steam(pos) { const s = spr(smokeMat, pos, 0.4); s.material.opacity = 0.18; push({ obj: s, life: 3, t: 0, kind: 'smoke', vel: new THREE.Vector3((Math.random() - 0.5) * 0.15, 0.5 + Math.random() * 0.3, (Math.random() - 0.5) * 0.1), grow: 0.9, op: 0.18 }); },
  tracer(a, b) { const len = a.distanceTo(b); if (len < 0.5) return; const g = new THREE.CylinderGeometry(0.004, 0.004, 1, 4); g.rotateZ(Math.PI / 2); const m = new THREE.Mesh(g, tracerMat.clone()); m.position.copy(a).lerp(b, 0.5); m.scale.x = len; m.rotation.z = Math.atan2(b.y - a.y, b.x - a.x); FX.scene.add(m); push({ obj: m, life: 0.05, t: 0, kind: 'fade' }); },
  drip(x, yTop) { const s = spr(dropMat, new THREE.Vector3(x, yTop, (Math.random() - 0.5) * 3), 0.025); push({ obj: s, life: 4, t: 0, kind: 'drip', vel: new THREE.Vector3(0, 0, 0) }); },
};
const tmp = new THREE.Vector3();
export function updateFX(dt) {
  if (FX.flashT > 0) { FX.flashT -= dt; if (FX.flashT <= 0) FX.flashLight.intensity = 0; else FX.flashLight.intensity *= 0.5; }
  for (let i = FX.list.length - 1; i >= 0; i--) {
    const p = FX.list[i]; p.t += dt; const k = p.t / p.life; const o = p.obj;
    if (k >= 1) { o.removeFromParent(); FX.list.splice(i, 1); continue; }
    if (p.kind === 'fade') { o.material.opacity = 1 - k; }
    else if (p.kind === 'smoke') { o.position.addScaledVector(p.vel, dt); o.scale.multiplyScalar(1 + (p.grow || 0.5) * dt); o.material.opacity = (p.op ?? 0.45) * (1 - k); }
    else if (p.kind === 'spark') { p.vel.y -= 9.8 * dt; o.position.addScaledVector(p.vel, dt); o.material.opacity = 1 - k; }
    else if (p.kind === 'ring') { const s = 0.05 + p.size * Math.sqrt(k) * 1.6; o.scale.setScalar(s); o.material.opacity = 0.45 * (1 - k); }
    else if (p.kind === 'drop' || p.kind === 'drip') {
      p.vel.y -= 9.8 * dt; o.position.addScaledVector(p.vel, dt); const wy = waterAt(o.position.x); const gy = groundAt(o.position.x, o.position.y + 0.05, 0.1);
      const floor = Math.max(wy, gy ? gy.y : -1e9);
      if (o.position.y <= floor && p.vel.y < 0) { if (p.kind === 'drip') { if (wy >= (gy ? gy.y : -9)) { fx.ripple(o.position.x, wy, 0.25, o.position.z); SFX.drop(o.position.x, wy, 0.06); } } o.removeFromParent(); FX.list.splice(i, 1); continue; }
    }
    else if (p.kind === 'casing') {
      p.vel.y -= 9.8 * dt; o.position.addScaledVector(p.vel, dt); o.rotation.x += p.spin.x * dt; o.rotation.y += p.spin.y * dt; o.rotation.z += p.spin.z * dt;
      const wy = waterAt(o.position.x); const gy = groundAt(o.position.x, o.position.y + 0.1, 0.15); const g = gy ? gy.y : -50;
      if (wy > g && o.position.y < wy && !p.sunk) { p.sunk = true; fx.ripple(o.position.x, wy, 0.25, o.position.z); SFX.casing(o.position.x, wy, true); p.vel.multiplyScalar(0.15); p.spin.multiplyScalar(0.2); }
      if (p.sunk) { p.vel.y = Math.max(p.vel.y, -0.25); }
      if (o.position.y < g + 0.01) { o.position.y = g + 0.01; if (p.vel.y < -0.6 && p.bounces < 3) { p.vel.y *= -0.35; p.vel.x *= 0.5; p.vel.z *= 0.5; p.bounces++; if (!p.sunk && p.ck !== 'mag' && p.bounces === 1) SFX.casing(o.position.x, g, false, p.ck === 'shell'); if (p.ck === 'mag' && p.bounces === 1) SFX.click(o.position.x, g, 900, 0.3, 0.06); } else { p.vel.set(0, 0, 0); p.spin.set(0, 0, 0); } }
    }
  }
}
