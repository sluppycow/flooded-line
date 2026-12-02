// Renderer, camera, light pool, flashlight + volumetric beam, environment, post.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { settings } from './save.js';
import { L } from './level.js';
export const R = { renderer: null, scene: null, camera: null, pool: [], spot: null, beam: null, composer: null, quality: 'low', t: 0 };
const QP = { low: { lights: 6, shadow: 512, bloom: false, aa: false, pr: 1.0 }, medium: { lights: 10, shadow: 1024, bloom: true, aa: true, pr: 1.5 }, high: { lights: 14, shadow: 2048, bloom: true, aa: true, pr: 2 } };
export function initRender(canvas) {
  R.quality = settings.quality; const q = QP[R.quality] || QP.low;
  const r = R.renderer = new THREE.WebGLRenderer({ canvas, antialias: q.aa, powerPreference: 'high-performance', stencil: false });
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.3; r.outputColorSpace = THREE.SRGBColorSpace;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  const s = R.scene = new THREE.Scene(); s.background = new THREE.Color(0x020304);
  applyFog();
  R.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 80);
  R.hemi = new THREE.HemisphereLight(0x5d7080, 0x1a1712, 0.75); s.add(R.hemi); // readable horror: dim cool bounce so silhouettes always read
  R.key = new THREE.PointLight(0xa8bccc, 0, 11, 1.4); s.add(R.key); // soft camera-side key that follows the player (keeps player + nearby enemies visible)
  for (let i = 0; i < q.lights; i++) { const p = new THREE.PointLight(0xffffff, 0, 10, 1.7); p.castShadow = false; s.add(p); R.pool.push(p); }
  // flashlight
  const sp = R.spot = new THREE.SpotLight(0xfff2e0, 0, 26, 0.38, 0.55, 1.0); sp.castShadow = settings.shadows; sp.shadow.mapSize.set(q.shadow, q.shadow); sp.shadow.bias = -0.0004; sp.shadow.normalBias = 0.02; sp.shadow.camera.near = 0.2; sp.shadow.camera.far = 26;
  s.add(sp); s.add(sp.target); R.fill = new THREE.PointLight(0xffe8d0, 0, 4, 2); s.add(R.fill);
  // fake volumetric beam: additive cone with distance falloff + noise
  const bg = new THREE.ConeGeometry(1, 1, 32, 1, true); bg.translate(0, -0.5, 0); bg.rotateZ(Math.PI / 2); // apex at origin, opening toward +x
  const bm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uI: { value: 1 }, uCol: { value: new THREE.Color(0xfff0d8) } },
    vertexShader: 'varying vec3 vP; varying vec3 vW; varying vec3 vN; void main(){ vP=position; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: 'uniform float uT; uniform float uI; uniform vec3 uCol; varying vec3 vP; varying vec3 vW; varying vec3 vN; float h(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);} float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);} void main(){ float d=clamp(vP.x,0.,1.); float fall=pow(1.-d,1.6)*smoothstep(0.,0.06,d); vec3 V=normalize(cameraPosition-vW); float edge=pow(abs(dot(V,vN)),1.5); float dust=0.6+0.8*n(vW*2.5+vec3(0.,uT*0.15,uT*0.1)); gl_FragColor=vec4(uCol*fall*edge*dust*0.13*uI,1.); }' });
  R.beam = new THREE.Mesh(bg, bm); R.beam.frustumCulled = false; s.add(R.beam);
  // drifting volumetric haze: layered noise sheets at several depths, lit faintly, following the camera
  const hm = (z, a) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { uT: { value: 0 }, uA: { value: a }, uZ: { value: z } },
    vertexShader: 'varying vec3 vW; varying vec2 vU; void main(){ vU=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: 'uniform float uT; uniform float uA; uniform float uZ; varying vec3 vW; varying vec2 vU; float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p*=2.03;a*=.5;}return v;} void main(){ vec2 p=vec2(vW.x*0.22+uT*0.03+uZ, vW.y*0.45-uT*0.012); float f=fbm(p)*fbm(p*1.7+vec2(uT*0.02,0.)); float band=smoothstep(0.,0.35,vU.y)*smoothstep(1.,0.45,vU.y); float edge=smoothstep(0.,0.15,vU.x)*smoothstep(1.,0.85,vU.x); gl_FragColor=vec4(vec3(0.62,0.7,0.72), f*band*edge*uA); }' });
  R.haze = []; for (const [z, a, y] of [[-2.9, 0.5, 2.0], [-1.2, 0.32, 1.4], [1.6, 0.22, 1.0]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(46, 6), hm(z, a)); m.position.set(0, y, z); m.renderOrder = 5; m.frustumCulled = false; s.add(m); R.haze.push(m); }
  // dim environment for glossy reflections on wet surfaces / water
  const pm = new THREE.PMREMGenerator(r); const es = new THREE.Scene(); es.background = new THREE.Color(0x020304);
  const em = new THREE.MeshBasicMaterial({ color: 0xcfd8ff }); for (let i = 0; i < 8; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.05, 3), em); b.position.set(-7 + i * 2, 4, -1); es.add(b); } const w = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshBasicMaterial({ color: 0xffb070 })); w.position.set(3, 3, 3); es.add(w);
  s.environment = pm.fromScene(es, 0.04).texture; s.environmentIntensity = 0.35;
  if (q.bloom) { R.composer = new EffectComposer(r); R.composer.addPass(new RenderPass(s, R.camera)); R.composer.addPass(new UnrealBloomPass(new THREE.Vector2(512, 512), 0.55, 0.6, 0.85)); R.composer.addPass(new OutputPass()); }
  resize(); addEventListener('resize', resize); if (window.visualViewport) visualViewport.addEventListener('resize', resize);
  return R;
}
export function applyFog() { const d = { low: 0.022, normal: 0.032, high: 0.048 }[settings.fog] ?? 0.032; R.scene.fog = new THREE.FogExp2(0x1b2427, d); R.scene.background = new THREE.Color(0x0d1214); }
export function applyShadows() { R.spot.castShadow = settings.shadows; R.renderer.shadowMap.needsUpdate = true; R.scene.traverse((o) => { if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach((m) => m.needsUpdate = true); } }); }
export function resize() {
  const w = innerWidth, h = innerHeight; const q = QP[R.quality] || QP.low; const pr = Math.min(devicePixelRatio || 1, q.pr) * settings.resScale;
  R.renderer.setPixelRatio(pr); R.renderer.setSize(w, h, false); R.camera.aspect = w / h; R.camera.fov = w / h < 1.6 ? 46 : 38; R.camera.updateProjectionMatrix(); if (R.composer) { R.composer.setPixelRatio(pr); R.composer.setSize(w, h); }
}
const tmp = new THREE.Vector3();
// assign the pooled point lights to the most relevant light records near the camera focus
export function updateLights(dt, fx, fy) {
  R.t += dt; const recs = L.lights; const cand = [];
  for (const l of recs) { if (l.dead) continue; const dx = l.pos.x - fx, dy = l.pos.y - fy; const d2 = dx * dx + dy * dy; if (d2 > 900) continue;
    let k = 1; if (l.flicker) { const t = R.t * 1.0 + l.phase; const n = Math.sin(t * 2.3) + Math.sin(t * 5.7 + 1.3) + Math.sin(t * 13.1); k = n > 2.2 - l.flicker * 2.2 ? (Math.random() < 0.5 ? 0.05 : 0.6) : 1; if (l.flicker > 0.8 && Math.random() < 0.02) k = 0; }
    if (l.life !== undefined) k *= Math.min(1, l.life / 2); if (l.jitter) k *= 0.82 + Math.random() * 0.25;
    l.cur = l.intensity * k; for (const m of l.mats) m.emissiveIntensity = (m.userData.ei ??= m.emissiveIntensity) * k; if (l.halo) l.halo.material.opacity = 0.55 * k; if (l.refl) l.refl.material.opacity = 0.22 * k;
    cand.push([(l.intensity / (1 + d2 * 0.02)) * (l.assigned ? 1.25 : 1), l]); }
  cand.sort((a, b) => b[0] - a[0]); for (const l of recs) l.assigned = false; for (let i = 0; i < Math.min(cand.length, R.pool.length); i++) cand[i][1].assigned = true;
  R.pool.forEach((p, i) => { const c = cand[i]; if (!c) { p.intensity = 0; return; } const l = c[1]; p.position.copy(l.pos); p.color.copy(l.color); p.distance = l.dist; const fade = i >= R.pool.length - 2 ? 0.6 : 1; p.intensity = l.cur * fade * (l.kind === 'bulb' ? 3.2 : 5); });
}
export function setFlashlight(on, pos, dir, battery) {
  const sp = R.spot; let inten = on ? 34 : 0; if (on && battery < 15) inten *= Math.random() < 0.08 ? 0.1 : 0.55 + battery / 30;
  sp.intensity = inten; sp.position.copy(pos); sp.target.position.copy(pos).addScaledVector(dir, 6); sp.target.updateMatrixWorld();
  R.fill.intensity = inten * 0.11; R.fill.position.copy(pos).addScaledVector(dir, 0.9); R.fill.position.z += 0.9;
  R.key.intensity = 2.2; R.key.position.set(pos.x - dir.x * 0.6, pos.y + 1.6, pos.z + 3.2);
  for (const h of R.haze) { h.position.x = pos.x; h.material.uniforms.uT.value = R.t; }
  const b = R.beam; b.visible = on && inten > 1; b.position.copy(pos); const len = 9; const rad = Math.tan(sp.angle) * len * 0.8; b.scale.set(len, rad, rad); b.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir); b.material.uniforms.uT.value = R.t; b.material.uniforms.uI.value = inten / 420;
}
export function render() { if (R.composer) R.composer.render(); else R.renderer.render(R.scene, R.camera); }
