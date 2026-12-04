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
// v10: Renee (woman) has very pale skin; under the flashlight (spot 360) her face clipped to a blank white blob at gameplay
// distance while Luis (darker worker skin) stayed readable. Store the head-bone weight per vertex (aHead) and, in the skin
// materials, scale the outgoing light down on the head only, and only where the lit result is bright, so arms/hands and
// dim scenes are unchanged and the painted eyes/brows/lips read again.
const FACE_HEAD_GAIN = 0.08;
function fixPaleFace(scene) {
  scene.traverse((o) => {
    if (!o.isMesh || !o.skeleton) return; const mn = (o.material && o.material.name) || '';
    if (!/\.(body|eyebrow\d*|eyelashes\d*|high-poly|teeth_base)$/.test(mn)) return;
    const hi = o.skeleton.bones.findIndex((b) => b.name === 'head'); if (hi < 0) return;
    const si = o.geometry.attributes.skinIndex, sw = o.geometry.attributes.skinWeight; if (!si || !sw) return;
    const arr = new Float32Array(si.count);
    for (let i = 0; i < si.count; i++) { let w = 0; for (let k = 0; k < 4; k++) if (si.getComponent(i, k) === hi) w += sw.getComponent(i, k); arr[i] = w; }
    o.geometry.setAttribute('aHead', new THREE.BufferAttribute(arr, 1));
    const m = o.material;
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n attribute float aHead; varying float vHeadW;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n vHeadW = aHead;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n varying float vHeadW;')
        .replace('#include <opaque_fragment>', '{ float l = dot(outgoingLight, vec3(0.2126,0.7152,0.0722)); float t = smoothstep(0.25, 1.2, l); outgoingLight *= mix(1.0, ' + FACE_HEAD_GAIN.toFixed(3) + ', vHeadW * t); }\n #include <opaque_fragment>');
    };
    m.customProgramCacheKey = () => 'paleFace' + FACE_HEAD_GAIN; m.needsUpdate = true;
  });
}
const loading = {}; const LOW = () => { try { return JSON.parse(localStorage.getItem('fl.settings.v1') || '{}').quality === 'low' || /iPhone|iPad|Android/.test(navigator.userAgent); } catch (e) { return true; } };
// v8: a survivor model is only fetched/decoded when the player is within ~60 m of that survivor, one at a time (keeps phone memory low)
let busy = false;
export function ensureSurvivor(kind) {
  if (SV[kind] || loading[kind] || busy) return; loading[kind] = busy = true; const gl = new GLTFLoader(); const low = LOW();
  const done = () => { busy = false; };
  const tryLoad = (k) => gl.load(`assets/models/surv/survivor_${kind}${low ? '_lo' : ''}.glb${k ? '?r=' + k : ''}`, (g) => {
    g.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; if (o.material) o.material.envMapIntensity = 0.6; } });
    if (kind === 'woman' || kind === 'commuter') fixPaleFace(g.scene); // v10: Owen (ch4 squatter, commuter model) also blew out to a white face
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
