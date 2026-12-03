// v7: realistic civilian survivors (Game Boy, CC0 MakeHuman/MPFB + Quaternius UAL clips with scared/cower/limp variants).
// Lazy-loaded after the title screen so they never delay boot; LOW graphics / phones get a texture-downscaled, quantized copy.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
export const SURV_MODELS = { maria: 'woman', jonah: 'commuter', dev: 'worker' };
export const SV = {}; const waiters = [];
const FEET = ['foot_l', 'foot_r', 'ball_l', 'ball_r'];
const NOFIX = /Death|Swim|Sitting/;
function footLifts(gltf) {
  // per clip: how far the planted foot dips under its rest height (feet sit on y=0 in the rest pose); lift the body by that much
  const m = SkeletonUtils.clone(gltf.scene); const bones = FEET.map((n) => m.getObjectByName(n)).filter(Boolean); const v = new THREE.Vector3();
  const minY = () => { m.updateMatrixWorld(true); let y = 9; for (const b of bones) y = Math.min(y, b.getWorldPosition(v).y); return y; };
  const rest = minY(); const mixer = new THREE.AnimationMixer(m); const out = {};
  for (const c of gltf.animations) { if (NOFIX.test(c.name)) { out[c.name] = 0; continue; } const a = mixer.clipAction(c); a.play(); let lo = 9;
    for (let i = 0; i <= 12; i++) { mixer.setTime(c.duration * i / 12); lo = Math.min(lo, minY()); } a.stop(); mixer.uncacheAction(c); out[c.name] = THREE.MathUtils.clamp(rest - lo, 0, 0.04); }
  return out;
}
export function loadSurvivors(low) {
  const gl = new GLTFLoader(); const names = [...new Set(Object.values(SURV_MODELS))];
  // one at a time, so a phone never decodes three skinned meshes + 30 textures at once
  return names.reduce((p, n) => p.then(() => new Promise((ok) => {
    const tryLoad = (k) => gl.load(`assets/models/surv/survivor_${n}${low ? '_lo' : ''}.glb${k ? '?r=' + k : ''}`, (g) => {
      g.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; if (o.material) { o.material.envMapIntensity = 0.6; } } });
      SV[n] = { gltf: g, lift: footLifts(g) }; for (const w of waiters) w(); ok(); }, undefined, () => { if (k < 2) tryLoad(k + 1); else { console.warn('survivor model failed', n); ok(); } });
    tryLoad(0); })), Promise.resolve());
}
export function onSurvivorModels(cb) { waiters.push(cb); }
export class SurvBody {
  constructor(kind) { const S = SV[kind]; this.kind = kind; this.S = S; this.isGB = true; this.root = new THREE.Group(); this.inner = SkeletonUtils.clone(S.gltf.scene); this.root.add(this.inner);
    this.mixer = new THREE.AnimationMixer(this.inner); this.actions = {}; this.cur = null; this.curName = null; this.liftNow = 0; }
  has(n) { return !!THREE.AnimationClip.findByName(this.S.gltf.animations, n); }
  play(name, { fade = 0.25, once = false, speed = 1 } = {}) {
    let a = this.actions[name]; if (!a) { const c = THREE.AnimationClip.findByName(this.S.gltf.animations, name); if (!c) return null; a = this.actions[name] = this.mixer.clipAction(c); }
    a.timeScale = speed; if (this.cur === a) return a;
    a.reset(); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat); a.clampWhenFinished = once; a.enabled = true; a.setEffectiveWeight(1); a.play();
    if (this.cur) this.cur.crossFadeTo(a, fade, false); this.cur = a; this.curName = name; return a;
  }
  stopArms() {}
  update(dt) { this.mixer.update(dt); const want = this.S.lift[this.curName] || 0; this.liftNow += (want - this.liftNow) * Math.min(1, dt * 6); this.inner.position.y = this.liftNow; }
}
