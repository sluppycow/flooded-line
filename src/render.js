// Renderer, camera, light pool, flashlight + volumetric beam, environment, post.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { settings } from './save.js';
import { L } from './level.js';
export const R = { renderer: null, scene: null, camera: null, pool: [], spot: null, beam: null, composer: null, quality: 'low', t: 0 };
const QP = { low: { lights: 6, shadow: 512, bloom: false, aa: false, pr: 1.0 }, medium: { lights: 10, shadow: 1024, bloom: true, aa: true, pr: 1.5 }, high: { lights: 14, shadow: 2048, bloom: true, aa: true, pr: 2 } };
export function initRender(canvas) {
  R.quality = settings.quality; const q = QP[R.quality] || QP.low;
  const r = R.renderer = new THREE.WebGLRenderer({ canvas, antialias: q.aa, powerPreference: 'high-performance', stencil: false });
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.85; r.outputColorSpace = THREE.SRGBColorSpace;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  const s = R.scene = new THREE.Scene(); s.background = new THREE.Color(0x020304);
  applyFog();
  R.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 80);
  R.hemi = new THREE.HemisphereLight(0x34424e, 0x100e0b, 0.14); s.add(R.hemi); // readable horror: dim cool bounce so silhouettes always read
  R.key = new THREE.PointLight(0xa8bccc, 0, 11, 1.4); s.add(R.key); // soft camera-side key that follows the player (keeps player + nearby enemies visible)
  for (let i = 0; i < q.lights; i++) { const p = new THREE.PointLight(0xffffff, 0, 10, 1.7); p.castShadow = false; s.add(p); R.pool.push(p); }
  // flashlight
  const sp = R.spot = new THREE.SpotLight(0xfff2e0, 0, 26, 0.38, 0.55, 1.4); sp.castShadow = settings.shadows; sp.shadow.mapSize.set(q.shadow, q.shadow); sp.shadow.bias = -0.0004; sp.shadow.normalBias = 0.02; sp.shadow.camera.near = 0.2; sp.shadow.camera.far = 26;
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
  s.environment = pm.fromScene(es, 0.04).texture; s.environmentIntensity = 0.22;
  if (q.bloom) { R.composer = new EffectComposer(r); R.composer.addPass(new RenderPass(s, R.camera)); R.composer.addPass(new UnrealBloomPass(new THREE.Vector2(512, 512), 0.55, 0.6, 0.85));
    // v12 MED/HIGH lens grade (linear HDR, before tone map): soft lens vignette, very slight lateral CA at the edges, sensor grain. Static - no shake.
    R.grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uT: { value: 0 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D tDiffuse; uniform float uT; varying vec2 vUv; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        void main(){ vec2 d = vUv - 0.5; float r2 = dot(d, d); vec2 o = d * r2 * 0.012; vec3 c; c.r = texture2D(tDiffuse, vUv + o).r; c.g = texture2D(tDiffuse, vUv).g; c.b = texture2D(tDiffuse, vUv - o).b;
          c *= mix(1.0, 0.55, smoothstep(0.08, 0.55, r2)); float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c += (h(vUv * 917.0 + fract(uT) * 37.0) - 0.5) * 0.025 * (0.25 + sqrt(l)); gl_FragColor = vec4(max(c, 0.0), 1.0); }` });
    R.composer.addPass(R.grade); R.composer.addPass(new OutputPass()); }
  resize(); addEventListener('resize', resize); if (window.visualViewport) visualViewport.addEventListener('resize', resize);
  return R;
}
export function applyFog() { const d = { low: 0.022, normal: 0.032, high: 0.048 }[settings.fog] ?? 0.032; R.scene.fog = new THREE.FogExp2(0x0d1416, d * 1.25); R.scene.background = new THREE.Color(0x05080a); }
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
  R.pool.forEach((p, i) => { const c = cand[i]; if (!c) { p.intensity = 0; return; } const l = c[1]; p.position.copy(l.pos); p.color.copy(l.color); p.distance = l.dist; const fade = i >= R.pool.length - 2 ? 0.6 : 1; p.intensity = l.cur * fade * (l.kind === 'bulb' ? 1.3 : 1.7); });
}
export function setFlashlight(on, pos, dir, battery) {
  const sp = R.spot; let inten = on ? 360 : 0; if (on && battery < 15) inten *= Math.random() < 0.08 ? 0.1 : 0.55 + battery / 30;
  sp.intensity = inten; sp.position.copy(pos); sp.target.position.copy(pos).addScaledVector(dir, 6); sp.target.updateMatrixWorld();
  R.fill.intensity = inten * 0.016; R.fill.position.copy(pos).addScaledVector(dir, 0.9); R.fill.position.z += 0.9;
  R.key.intensity = 0.4; R.key.position.set(pos.x - dir.x * 0.6, pos.y + 1.6, pos.z + 3.2);
  for (const h of R.haze) { h.position.x = pos.x; h.material.uniforms.uT.value = R.t; }
  const b = R.beam; b.visible = on && inten > 1; b.position.copy(pos); const len = 9; const rad = Math.tan(sp.angle) * len * 0.8; b.scale.set(len, rad, rad); b.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir); b.material.uniforms.uT.value = R.t; b.material.uniforms.uI.value = inten / 420;
}
// ---------- planar water reflection (one extra low-res pass, only while water is on screen) ----------
const RF = { rt: null, cam: null, plane: new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), tm: new THREE.Matrix4(), mat: null, meshes: [], y: 0, on: false, t: 0 };
export function initReflect(waters, rippleTex) { R.RF = RF;
  const q = QP[R.quality] || QP.low; RF.rt = new THREE.WebGLRenderTarget(q === QP.low ? 512 : 768, q === QP.low ? 288 : 432, { type: THREE.HalfFloatType, depthBuffer: true }); RF.rt.texture.generateMipmaps = false;
  RF.cam = new THREE.PerspectiveCamera(); rippleTex = rippleTex.clone(); rippleTex.needsUpdate = true;
  RF.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, fog: false, uniforms: { tR: { value: RF.rt.texture }, uTM: { value: RF.tm }, uN: { value: rippleTex }, uT: { value: 0 }, uG: { value: 1 }, uTint: { value: new THREE.Color(0x070d0e) } },
    vertexShader: 'varying vec4 vP; varying vec3 vW; uniform mat4 uTM; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vP=uTM*w; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: 'uniform sampler2D tR; uniform sampler2D uN; uniform float uT; uniform float uG; uniform vec3 uTint; varying vec4 vP; varying vec3 vW; void main(){ vec2 uv=vW.xz*0.22; vec3 n1=texture2D(uN,uv+vec2(uT*0.012,uT*0.007)).xyz*2.-1.; vec3 n2=texture2D(uN,uv*1.7-vec2(uT*0.009,-uT*0.011)).xyz*2.-1.; vec2 d=(n1.xy+n2.xy)*0.5; vec2 pu=vP.xy/vP.w; pu+=d*vec2(0.02,0.045); vec3 c=texture2D(tR,pu).rgb; vec3 V=normalize(cameraPosition-vW); float f=0.05+0.95*pow(1.-clamp(V.y,0.,1.),4.); float a=clamp((0.2+1.1*f)*uG,0.,0.78); float edge=smoothstep(0.,0.015,pu.x)*smoothstep(1.,0.985,pu.x)*smoothstep(0.,0.015,pu.y)*smoothstep(1.,0.985,pu.y); c=c*0.62+uTint; gl_FragColor=vec4(c,a*edge);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  for (const w of waters) { if (!w.mesh) continue; const g = w.mesh.geometry; const m = new THREE.Mesh(g, RF.mat); m.renderOrder = 7; m.visible = false; m.frustumCulled = false; R.scene.add(m); RF.meshes.push({ m, w }); }
}
function reflectPass(fx) {
  RF.on = false; if (!RF.rt || !settings.reflect) { for (const o of RF.meshes) o.m.visible = false; return; }
  let y0 = -1e9; let best = 1e9; for (const o of RF.meshes) { const w = o.w; const d = fx < w.x0 ? w.x0 - fx : fx > w.x1 ? fx - w.x1 : 0; if (d < best) { best = d; y0 = w.mesh.position.y; } } if (best > 22) { for (const o of RF.meshes) o.m.visible = false; return; }
  for (const o of RF.meshes) { const w = o.w; const near = w.x1 > fx - 30 && w.x0 < fx + 30 && Math.abs(w.mesh.position.y - y0) < 0.25; o.m.visible = near; if (near) { o.m.position.copy(w.mesh.position); o.m.position.y += 0.007; o.m.rotation.copy(w.mesh.rotation); o.m.scale.copy(w.mesh.scale); } }
  const c = R.camera; c.updateMatrixWorld(); const cam = RF.cam; cam.fov = c.fov; cam.aspect = c.aspect; cam.near = c.near; cam.far = c.far; cam.updateProjectionMatrix();
  const p = c.getWorldPosition(new THREE.Vector3()); const dir = c.getWorldDirection(new THREE.Vector3()); const tgt = p.clone().add(dir);
  cam.position.set(p.x, 2 * y0 - p.y, p.z); cam.up.set(0, -1, 0); cam.lookAt(tgt.x, 2 * y0 - tgt.y, tgt.z); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  RF.tm.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1); RF.tm.multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
  RF.plane.constant = -(y0 + 0.012); const r = R.renderer; const prevRT = r.getRenderTarget(), prevClip = r.clippingPlanes, prevSh = r.shadowMap.autoUpdate, prevTone = r.toneMapping;
  const vis = []; for (const o of RF.meshes) { vis.push(o.m.visible); o.m.visible = false; } const bvis = R.beam.visible;
  r.clippingPlanes = [RF.plane]; r.shadowMap.autoUpdate = false; r.setRenderTarget(RF.rt); r.clear(); r.render(R.scene, cam); r.setRenderTarget(prevRT); r.clippingPlanes = prevClip; r.shadowMap.autoUpdate = prevSh;
  RF.meshes.forEach((o, i) => o.m.visible = vis[i]); RF.mat.uniforms.uT.value = R.t; RF.on = true;
}
// v12 night vision: scene -> HalfFloat RT -> image-intensifier shader (gain curve, P43 green phosphor, grain, faint raster, tube vignette). Static image: no shake/jitter.
const NV = { on: false, rt: null, q: null, cam: null, mat: null, hemi0: 0.14 };
export function setNVG(on) { NV.on = on; if (R.hemi) { if (on) { NV.hemi0 = R.hemi.intensity; R.hemi.intensity = NV.hemi0 * 5; R.hemi.color.set(0x8aa0a8); } else { R.hemi.intensity = NV.hemi0; R.hemi.color.set(0x34424e); } } }
export const nvgActive = () => NV.on;
function nvgRender() { const r = R.renderer; const sz = r.getDrawingBufferSize(new THREE.Vector2());
  if (!NV.rt || NV.rt.width !== sz.x || NV.rt.height !== sz.y) { NV.rt?.dispose(); NV.rt = new THREE.WebGLRenderTarget(sz.x, sz.y, { type: THREE.HalfFloatType, samples: R.quality === 'low' ? 0 : 4 }); }
  if (!NV.mat) { NV.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); NV.mat = new THREE.ShaderMaterial({ uniforms: { tD: { value: null }, uT: { value: 0 }, uR: { value: new THREE.Vector2() } }, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D tD; uniform float uT; uniform vec2 uR; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){ vec3 c = texture2D(tD, vUv).rgb; float l = dot(c, vec3(0.30, 0.59, 0.11));
        l = 1.0 - exp(-l * 9.0);                        // intensifier gain: lifts the dark, compresses highlights (bright lights bloom out like real tubes)
        vec2 px = vUv * uR; float g = h(floor(px / 1.5) + fract(uT * 13.7) * 91.0) - 0.5; l += g * 0.16 * (1.0 - l * 0.6);   // photon noise
        l *= 0.94 + 0.06 * sin(px.y * 3.14159 * 0.5);   // faint raster
        vec2 q = (vUv - 0.5) * vec2(uR.x / uR.y, 1.0); float v = smoothstep(0.92, 0.38, length(q)); l *= mix(0.12, 1.0, v); // tube vignette
        vec3 col = vec3(0.30, 1.0, 0.42) * l; col += vec3(0.06, 0.10, 0.07) * smoothstep(0.75, 1.0, l);
        gl_FragColor = vec4(pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0); }` });
    NV.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), NV.mat); NV.q.frustumCulled = false; NV.s = new THREE.Scene(); NV.s.add(NV.q); }
  const tm = r.toneMapping; r.setRenderTarget(NV.rt); r.render(R.scene, R.camera); r.setRenderTarget(null);
  NV.mat.uniforms.tD.value = NV.rt.texture; NV.mat.uniforms.uT.value = performance.now() / 1000; NV.mat.uniforms.uR.value.copy(sz); r.toneMapping = THREE.NoToneMapping; r.render(NV.s, NV.cam); r.toneMapping = tm; }
export function render(fx = 0) { if (settings.reflect && RF.rt) reflectPass(fx); else for (const o of RF.meshes) o.m.visible = false; if (NV.on) return nvgRender(); if (R.composer) { if (R.grade) R.grade.uniforms.uT.value = performance.now() / 1000; R.composer.render(); } else R.renderer.render(R.scene, R.camera); }
