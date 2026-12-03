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
const loading = {}; const LOW = () => { try { return JSON.parse(localStorage.getItem('fl.settings.v1') || '{}').quality === 'low' || /iPhone|iPad|Android/.test(navigator.userAgent); } catch (e) { return true; } };
// v8: a survivor model is only fetched/decoded when the player is within ~60 m of that survivor, one at a time (keeps phone memory low)
let busy = false;
export function ensureSurvivor(kind) {
  if (SV[kind] || loading[kind] || busy) return; loading[kind] = busy = true; const gl = new GLTFLoader(); const low = LOW();
  const done = () => { busy = false; };
  const tryLoad = (k) => gl.load(`assets/models/surv/survivor_${kind}${low ? '_lo' : ''}.glb${k ? '?r=' + k : ''}`, (g) => {
    g.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; if (o.material) o.material.envMapIntensity = 0.6; } });
    SV[kind] = { gltf: g, lift: footLifts(g) }; done(); for (const w of waiters) w(); }, undefined, () => { if (k < 2) tryLoad(k + 1); else { loading[kind] = false; done(); } });
  tryLoad(0);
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
