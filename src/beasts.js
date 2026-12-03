// Non-human creatures from the MyChief pack: drowned-rat swarms and the tunnel spider.
// Skinned GLBs (own Walk/Run/Attack/Death clips), re-skinned with a wet mottled creature material and smoothed normals.
import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { A } from './assets.js';
import { groundAt as groundAt0, waterAt, blockX } from './level.js';
const groundAt = (x, y, t) => groundAt0(x, y, t, true);
import { SFX } from './audio.js';
import { fx } from './fx.js';
import * as CT from './ctex.js';
const BST = { rat: { hp: 14, speed: 1.5, dmg: 5, reach: 0.55, r: 0.18, scale: 2.4, model: 'mc_rat' }, spider: { hp: 150, speed: 1.0, dmg: 16, reach: 1.1, r: 0.42, scale: 1.35, model: 'mc_spider' } };
const smoothCache = new Map();
// smooth the faceted low-poly normals: average face normals over vertices sharing a position (keeps skinning attributes untouched)
function smooth(geo) { if (smoothCache.has(geo)) return smoothCache.get(geo); const g = geo.clone(); g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal; const acc = new Map();
  const key = (i) => Math.round(p.getX(i) * 1e4) + ',' + Math.round(p.getY(i) * 1e4) + ',' + Math.round(p.getZ(i) * 1e4);
  for (let i = 0; i < p.count; i++) { const k = key(i); const a = acc.get(k) || [0, 0, 0]; a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); acc.set(k, a); }
  for (let i = 0; i < p.count; i++) { const a = acc.get(key(i)); const l = Math.hypot(a[0], a[1], a[2]) || 1; n.setXYZ(i, a[0] / l, a[1] / l, a[2] / l); } n.needsUpdate = true; smoothCache.set(geo, g); return g; }
let mats = null;
function beastMats() {
  if (mats) return mats; const sk = CT.skinTex('crawler'); const t = sk.clone(); t.repeat.set(4, 4); t.needsUpdate = true;
  mats = { rat: new THREE.MeshPhysicalMaterial({ color: 0x6a625a, map: t, roughness: 0.55, clearcoat: 0.5, clearcoatRoughness: 0.4, sheen: 0.6, sheenColor: new THREE.Color(0x30302c) }),
    ratPink: new THREE.MeshPhysicalMaterial({ color: 0x8a6660, roughness: 0.4, clearcoat: 0.7 }),
    spider: new THREE.MeshPhysicalMaterial({ color: 0x4a443c, map: t, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.25 }),
    eye: new THREE.MeshStandardMaterial({ color: 0x3a0806, roughness: 0.1, emissive: 0x2a0400 }) };
  return mats;
}
export class Beast {
  constructor(scene, spec) {
    this.type = spec.type; this.S = BST[this.type]; this.hp = this.S.hp; this.x = spec.x; this.y = spec.y; { const g0 = groundAt(this.x, this.y + 2.5, 0); if (g0 && g0.y > this.y) this.y = g0.y; } this.vx = 0; this.vy = 0; this.spec = spec;
    this.facing = -1; this.yaw = -Math.PI / 2; this.t = Math.random() * 3; this.cool = Math.random(); this.dead = false; this.visible = true; this.alerted = false; this.soundT = 1 + Math.random() * 4; this.stagger = 0; this.stepT = 0;
    this.z = spec.z ?? (Math.random() - 0.5) * 0.8; this.state = spec.hide ? 'hidden' : 'idle';
    const g = A.models[this.S.model]; const M = beastMats();
    const o = g ? SkeletonUtils.clone(g.scene) : new THREE.Group(); o.scale.setScalar(this.S.scale * (0.9 + Math.random() * 0.2));
    o.traverse((c) => { if (c.isMesh) { c.geometry = smooth(c.geometry); const old = c.material; const pink = old && old.color && old.color.r > old.color.b * 1.3 && old.color.r > 0.4; const red = old && old.color && old.color.r > 0.5 && old.color.g < 0.2;
      c.material = red ? M.eye : this.type === 'rat' ? (pink ? M.ratPink : M.rat) : M.spider; c.castShadow = true; c.receiveShadow = true; c.frustumCulled = false; } });
    this.root = new THREE.Group(); this.root.add(o); scene.add(this.root); this.h = { root: this.root }; this.model = o;
    this.mixer = new THREE.AnimationMixer(o); this.acts = {}; for (const c of (g ? g.animations : [])) this.acts[c.name] = this.mixer.clipAction(c); this.cur = null; this.play('Idle');
    this.place();
  }
  play(n, once = false, speed = 1) { const a = this.acts[n]; if (!a) return; a.timeScale = speed; if (this.cur === a) return; if (once) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; a.reset(); } a.play(); if (this.cur) this.cur.crossFadeTo(a, 0.15, false); this.cur = a; }
  center() { return { x: this.x, y: this.y + (this.type === 'spider' ? 0.35 : 0.14) }; }
  rayHit(ox, oy, dx, dy, maxD) { if (this.dead || this.state === 'hidden') return null; const c = this.center(); const r = this.S.r * (this.type === 'rat' ? 1.4 : 1.3);
    const t = (c.x - ox) * dx + (c.y - oy) * dy; if (t < 0 || t > maxD) return null; const cx = ox + dx * t - c.x, cy = oy + dy * t - c.y; const d2 = cx * cx + cy * cy; return d2 < r * r ? t - Math.sqrt(r * r - d2) : null; }
  damage(d, hx, hy, dx, dy, from) { if (this.dead) return; this.hp -= d; this.alerted = true; this.stagger = 0.15; this.vx += dx * (this.type === 'rat' ? 4 : 1.2); if (this.state === 'hidden') this.state = 'idle'; if (Math.random() < 0.5) SFX.creature(this.type === 'rat' ? 'swarm' : 'spitter', this.x, this.y, 'pain'); if (this.hp <= 0) this.kill(); }
  kill() { SFX.creature(this.type === 'rat' ? 'swarm' : 'spitter', this.x, this.y, 'death'); this.dead = true; this.state = 'dead'; this.deadT = 0; fx.blood(this.x, this.y + 0.1, 0, this.type === 'rat' ? 0.6 : 1.4); this.play('Death', true); SFX.flesh(this.x, this.y); }
  hear(x, y, r) { if (this.dead) return; if (Math.hypot(x - this.x, y - this.y) < r) this.alerted = true; }
  place() { this.yaw += ((this.facing > 0 ? Math.PI / 2 : -Math.PI / 2) - this.yaw) * 0.3; let ry = this.y; const wy = waterAt(this.x); if (!this.dead && wy > ry) ry = this.type === 'rat' ? wy - 0.14 : Math.max(ry, wy - 0.3); this.root.position.set(this.x, ry, this.z); this.root.rotation.set(0, this.yaw, 0); this.root.updateMatrixWorld(true); }
  pickTarget(g) { let best = null, bd = 1e9; for (const c of [g.player, ...g.survivors.filter((s) => s.following && !s.dead)]) { if (c.dead) continue; const d = Math.hypot(c.x - this.x, c.y - this.y); if (d < bd) { bd = d; best = c; } } return best; }
  move(dt, speed, dir) {
    this.vx += (dir * speed - this.vx) * Math.min(1, dt * 8); if (this.stagger > 0) this.vx *= 0.8;
    let nx = this.x + this.vx * dt; const b = blockX(this.x, nx, this.y + 0.1, 0.5); if (b) { nx = b.x - Math.sign(this.vx) * 0.01; this.vx = 0; }
    const gr = groundAt(nx, this.y + 0.3, 0.6); if (gr && Math.abs(gr.y - this.y) < 0.7) { this.x = nx; this.y += (gr.y - this.y) * Math.min(1, dt * 14); } else this.vx = 0;
    if (Math.abs(this.vx) > 0.1) this.facing = Math.sign(this.vx);
    const wy = waterAt(this.x); this.stepT -= dt * Math.abs(this.vx); if (this.stepT <= 0 && Math.abs(this.vx) > 0.3) { this.stepT = this.type === 'rat' ? 1.1 : 0.7; const wet = wy > this.y; if (wet) fx.ripple(this.x, wy, this.type === 'rat' ? 0.3 : 0.7); if (this.type === 'spider' || Math.random() < 0.3) SFX.cstep(this.type === 'spider' ? 'crawler' : 'rat', this.x, this.y, wet); }
  }
  update(dt, g) {
    this.t += dt; this.cool = Math.max(0, this.cool - dt); this.stagger = Math.max(0, this.stagger - dt);
    const far = Math.abs(this.x - g.player.x) > 30; this.root.visible = !far && this.state !== 'hidden'; if (far && !this.alerted) return;
    if (this.dead) { this.deadT += dt; this.mixer.update(dt); const wy = waterAt(this.x); if (wy > this.y + 0.05 && this.deadT > 1.5) this.y -= dt * 0.08; if (this.deadT > 14) this.root.visible = false; this.place(); return; }
    const T = this.pickTarget(g); const dx = T ? T.x - this.x : 0, dy = T ? T.y - this.y : 0, dist = Math.hypot(dx, dy);
    let flare = null; for (const f of g.flares) if (f.kind === 'flare' && f.life > 0 && Math.abs(f.x - this.x) < 4.5 && Math.abs(f.y - this.y) < 3) flare = f;
    this.soundT -= dt; if (this.soundT <= 0 && dist < 18) { this.soundT = (this.type === 'rat' ? 2.5 : 4) + Math.random() * 4; SFX.creature(this.type === 'rat' ? 'swarm' : 'spitter', this.x, this.y, 'idle'); }
    if (this.state !== 'hidden' && T && dist < 22 && dist > 1.5 && Math.abs(this.vx) > 0.8) { this.apT = (this.apT ?? 0.4) - dt; if (this.apT <= 0) { this.apT = SFX.approachEvery(this.type === 'rat' ? 'swarm' : 'spitter') * (0.8 + Math.random() * 0.4); SFX.approach(this.type === 'rat' ? 'swarm' : 'spitter', this.x, this.y + 0.3); } }
    if (this.state === 'hidden') { this.visible = false; if (T && (dist < (this.spec.trig ?? 6) || this.alerted)) { this.state = 'idle'; this.alerted = true; this.z = this.spec.z ?? 0; g.onEnemyReveal && g.onEnemyReveal(this); SFX.creature(this.type === 'rat' ? 'swarm' : 'spitter', this.x, this.y, 'attack'); } this.mixer.update(dt); this.place(); return; }
    this.visible = true; this.z += (0 - this.z) * Math.min(1, dt * 1.5) * (this.type === 'spider' ? 1 : 0.3);
    if (this.state === 'leap') { this.vy -= 14 * dt; this.x += this.vx * dt; this.y += this.vy * dt; const b = blockX(this.x - this.vx * dt, this.x, this.y, 0.5); if (b) { this.x = b.x - Math.sign(this.vx) * 0.05; this.vx = 0; }
      if (!this.hitDone && T && dist < this.S.reach + 0.2) { this.hitDone = true; T.hurt && T.hurt(this.S.dmg, this.x); SFX.creature(this.type === 'rat' ? 'swarm' : 'spitter', this.x, this.y, 'attack'); }
      const gr = groundAt(this.x, this.y + 0.3, 0); if (this.vy < 0 && gr && this.y <= gr.y) { this.y = gr.y; this.state = 'idle'; this.cool = this.type === 'rat' ? 0.6 + Math.random() * 0.5 : 1.4; }
      this.mixer.update(dt); this.place(); return; }
    const aggro = T && (this.alerted || dist < (this.type === 'rat' ? 9 : 11)) && Math.abs(dy) < 3; if (aggro) this.alerted = true;
    if (flare) { this.move(dt, this.S.speed * 1.2, Math.sign(this.x - flare.x)); this.play(this.acts.Run ? 'Run' : 'Walk', false, 1.6); }
    else if (aggro && dist < this.S.reach + (this.type === 'spider' ? 1.6 : 0.9) && this.cool <= 0) { this.state = 'leap'; this.facing = Math.sign(dx) || this.facing; this.vx = this.facing * (this.type === 'rat' ? 2.6 : 2.8); this.vy = this.type === 'rat' ? 2.0 : 2.6; this.hitDone = false; this.play('Attack', true, 1.4); }
    else if (aggro && Math.abs(dx) > 0.3) { const jitter = this.type === 'rat' ? Math.sin(this.t * 7 + this.spec.x) * 0.6 : 0; this.move(dt, this.S.speed * (1 + jitter * 0.3), Math.sign(dx)); this.play(this.acts.Run ? 'Run' : 'Walk', false, this.type === 'spider' ? 1.8 : 1.3); }
    else { this.move(dt, 0, 0); this.play('Idle'); }
    this.mixer.update(dt); this.place();
  }
}

// ---------- realistic rigged monsters (MyChief pack): drop-in replacement for the Human creature body ----------
const RIG = {
  lurker: { model: 'mc_mon_drowned', h: 1.85, clips: { Swim_Idle_Loop: 'Swim_Idle', Jump_Start: 'Climb_Out', Punch_Jab: 'Attack_Lunge', Crouch_Fwd_Loop: 'Crawl', Crouch_Idle_Loop: 'Idle', Idle_Loop: 'Idle', Death01: 'Death_Collapse', Sprint_Loop: 'Run', Walk_Formal_Loop: 'Walk_Shamble' } },
  stalker: { model: 'mc_mon_gaunt', h: 2.05, clips: { Idle_Loop: 'Idle', Sprint_Loop: 'Run', Punch_Jab: 'Attack_Swipe', Death01: 'Death_Fall_Side', Crouch_Fwd_Loop: 'Walk_Shamble', Crouch_Idle_Loop: 'Idle', Walk_Formal_Loop: 'Walk' } },
  titan: { model: 'mc_main_monster', h: 2.7, clips: { Idle_Loop: 'Idle_Slow_Breath', Walk_Formal_Loop: 'Walk_Slow', Punch_Jab: 'Attack', Death01: 'Death_Collapse', Sprint_Loop: 'Rush', Crouch_Idle_Loop: 'Idle', Jump_Start: 'Enter_Side' } },
  // brute: MyChief's 'Giant Mutant' rig was evaluated in-game and rejected (reads as AI-generated, lumpy); the hand-built brute is used instead
  _brute_rejected: { model: 'mc_mon_brute', h: 2.6, clips: { Idle_Loop: 'Idle', Walk_Formal_Loop: 'Walk_Heavy', Punch_Jab: 'Attack_Swipe', Death01: 'Death', Jump_Start: 'Charge', Crouch_Idle_Loop: 'Idle', Sprint_Loop: 'Charge' } },
};
const BONE_ALIAS = { hips: ['hips', 'mixamorigHips'], spine002: ['ribs', 'mixamorigSpine1'], spine003: ['ribs', 'mixamorigSpine2'], neck: ['neck', 'mixamorigNeck'], head: ['head', 'mixamorigHead'], shinL: ['shin.L', 'mixamorigLeftLeg'], shinR: ['shin.R', 'mixamorigRightLeg'] };
export function hasRig(kind) { return !window.OLDMON && !(window.HUMANMON || []).includes(kind) && !location.search.includes('oldmon') && RIG[kind] && A.models[RIG[kind].model]; }
export class MonsterRig {
  constructor(kind) {
    const cfg = RIG[kind]; const g = A.models[cfg.model]; this.kind = kind; this.isRig = true; this.clips = cfg.clips;
    this.root = new THREE.Group(); const o = SkeletonUtils.clone(g.scene); this.model = o; this.root.add(o);
    o.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; c.frustumCulled = false; if (c.material) { c.material = c.material.clone(); c.material.envMapIntensity = 0.8; if (c.material.clearcoat) { c.material.clearcoat = 0.18; c.material.clearcoatRoughness = 0.45; } if (c.material.roughnessMap && c.material.isMeshStandardMaterial) { c.material.roughnessMap = null; c.material.metalnessMap = null; c.material.metalness = 0; c.material.roughness = 0.66; } if (c.material.roughness !== undefined) c.material.roughness = Math.max(0.42, c.material.roughness); if (c.material.color) c.material.color.multiplyScalar(kind === 'lurker' ? 0.08 : kind === 'stalker' ? 0.13 : 0.9); } } });
    if (kind === 'titan') o.traverse((c) => { if (c.isMesh && c.material) { c.material.color.set(0xffffff); { const im = c.material.map && c.material.map.image; if (im && im.width && !c.material.userData.remap) { const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const cx = cv.getContext('2d'); cx.drawImage(im, 0, 0); const d = cx.getImageData(0, 0, cv.width, cv.height), q = d.data; for (let i = 0; i < q.length; i += 4) { const l = (0.3 * q[i] + 0.55 * q[i + 1] + 0.15 * q[i + 2]) / 255; const v = 255 * (0.03 + 0.22 * Math.pow(l, 1.5)); q[i] = v * 1.0; q[i + 1] = v * 0.76; q[i + 2] = v * 0.57; } cx.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.flipY = c.material.map.flipY; t.anisotropy = 4; t.wrapS = c.material.map.wrapS; t.wrapT = c.material.map.wrapT; c.material.map = t; c.material.userData.remap = 1; } } c.material.roughness = 0.88; c.material.roughnessMap = null; if ('clearcoat' in c.material) c.material.clearcoat = 0; if ('sheen' in c.material) c.material.sheen = 0; if ('specularIntensity' in c.material) c.material.specularIntensity = 0.1; c.material.needsUpdate = true; c.material.metalness = 0; c.material.envMapIntensity = 0.12; if (c.material.emissive) c.material.emissive.set(0x000000); } }); // darker + wetter so it does not read as the lurker's twin
    this.mixer = new THREE.AnimationMixer(o); this.acts = {}; for (const c of g.animations) this.acts[c.name] = this.mixer.clipAction(c); this.cur = null; this.curName = '';
    this.bones = {}; const byName = {}; o.traverse((c) => { if (c.isBone || c.type === 'Bone') byName[c.name] = c; }); for (const [k, al] of Object.entries(BONE_ALIAS)) for (const n of al) if (byName[n]) { this.bones[k] = byName[n]; break; }
    // normalise height using the Idle pose (bind pose is not upright)
    this.play('Idle_Loop', { fade: 0 }); this.mixer.update(0.01); o.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(o); const hgt = bb.max.y - bb.min.y; if (hgt > 0.2) { const s = cfg.h / hgt; o.scale.multiplyScalar(s); o.position.y -= bb.min.y * s; }
  }
  hit() { const hs = ['Hit', 'Hit_Back', 'Hit_Head', 'Hit_Left', 'Hit_Right'].filter((k) => this.acts[k]); if (!hs.length || this.lock > 0) return; this.play(hs[(Math.random() * hs.length) | 0], { once: true, fade: 0.05, speed: 1.6 }); this.lock = 0.38; }
  play(name, opt = {}) { if (this.lock > 0 && !opt.once) return; const n = this.clips[name] || name; const a = this.acts[n] || this.acts.Idle; if (!a) return; a.timeScale = opt.speed ?? 1; if (this.cur === a && !opt.once) return; if (opt.once) { a.reset(); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } else a.setLoop(THREE.LoopRepeat, Infinity); a.enabled = true; a.play(); if (this.cur && this.cur !== a) this.cur.crossFadeTo(a, opt.fade ?? 0.15, false); else a.setEffectiveWeight(1); this.cur = a; this.curName = n; }
  stopArms() {}
  update(dt) { if (this.lock > 0) this.lock -= dt; this.mixer.update(dt); }
  bonePos(name, out = new THREE.Vector3()) { const b = this.bones[name] || this.bones.hips; b.updateWorldMatrix(true, false); return out.setFromMatrixPosition(b.matrixWorld); }
}
