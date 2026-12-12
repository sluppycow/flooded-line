// v12c: OBSIDIAN MK-IV and other armour, now built from REAL 3D models (no procedural box plates):
//  - helmet: high-cut ballistic helmet mesh (rails, NVG shroud, chin straps; Mint CC0) refinished satin black, over the agent's skinned knit balaclava,
//    with a quad-tube night-vision unit turned (lathe) from GPNVG-18 reference proportions on the shroud
//  - body: the agent's real MyChief plate carrier + combat clothing, re-finished in black (texture detail kept)
//  - boots: the agent's real boots in matte/satin black leather (no gloss)
//  - extras (shop): real plate carrier with mag pouches, tactical backpack (Mint CC0), SciFi helmet (Michael Pavlovic, CC0), ranger-green helmet
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { A } from './assets.js';
import { texMat } from './body.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const ARMOR_PIECES = ['helmet', 'body', 'gloves', 'boots', 'carrier', 'pack', 'scifi', 'rghelmet'];
export const GEAR_MODELS = ['gear_helmet', 'gear_carrier', 'gear_pack', 'gear_scifi'];
let loading = null;
export function loadGear() { if (loading) return loading; const gl = new GLTFLoader();
  loading = Promise.all(GEAR_MODELS.map((m) => A.models[m] ? null : new Promise((ok) => gl.load(`assets/models/${m}.glb`, (g) => { A.models[m] = g; ok(); }, undefined, (e) => { console.warn('gear', m, e); ok(); })))); return loading; }
// tuning (lab: window.GEARFIT = {helmet:{s,p,r}, ...})
const FIT = {
  helmet: { w: 0.262, p: [0, 0.095, -0.004], r: [0, 0, 0] },
  scifi: { w: 0.265, p: [0, 0.115, 0.018], r: [-0.28, 0, 0] },
  carrier: { w: 0.5, p: [0, 0.07, 0.03], r: [0, 0, 0] },
  pack: { w: 0.36, p: [0, -0.07, -0.2], r: [0, Math.PI, 0] },
};
const fit = (k) => ({ ...FIT[k], ...((globalThis.GEARFIT || {})[k] || {}) });
// clone a gear model, centre its bbox on the origin and scale it to a real-world width (m)
function rigid(name, k) { const g = A.models[name]; if (!g) return null; const src = g.scene.clone(true); const F = fit(k);
  src.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(src); const c = bb.getCenter(V()); const sz = bb.getSize(V());
  const s = F.w / sz.x; const inner = new THREE.Group(); src.position.sub(c); inner.add(src); inner.scale.setScalar(s); const outer = new THREE.Group(); outer.add(inner);
  outer.rotation.set(F.r[0], F.r[1], F.r[2]); src.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.material = o.material.clone(); } }); return { outer, F, src }; }
// satin black refinish that keeps the model's own normal / roughness / AO detail
function refinish(root, { color = 0x16181b, rough = 0.42, metal = 0.12, keepMap = false, clear = 0.15 } = {}) { root.traverse((o) => { if (!o.isMesh) return; const s = o.material;
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: metal, normalMap: s.normalMap || null, roughnessMap: s.roughnessMap || null, metalnessMap: null, aoMap: s.aoMap || null, map: keepMap ? s.map : null, clearcoat: clear, clearcoatRoughness: 0.35, envMapIntensity: 0.9 });
  if (s.normalMap) m.normalScale.copy(s.normalScale || V(1, 1, 0)); o.material = m; }); }
// quad-tube panoramic NVG (lathe-turned housings, not boxes), +z forward, origin at the mount
function quadNVG(h) { const g = new THREE.Group();
  const body = new THREE.MeshPhysicalMaterial({ color: 0x15171a, roughness: 0.55, metalness: 0.25, clearcoat: 0.2, clearcoatRoughness: 0.5 });
  const rub = new THREE.MeshStandardMaterial({ color: 0x0b0c0d, roughness: 0.85 });
  const lens = new THREE.MeshPhysicalMaterial({ color: 0x050807, roughness: 0.04, metalness: 0.1, clearcoat: 1, emissive: 0x0a7a5a, emissiveIntensity: 0.12, iridescence: 0.6, iridescenceIOR: 1.6 });
  // objective tube profile (radius, z) in metres: eyecup -> body -> knurled ring -> objective bell
  const prof = [[0.0, -0.034], [0.0125, -0.034], [0.0135, -0.026], [0.0128, -0.012], [0.0142, -0.006], [0.0142, 0.004], [0.0131, 0.008], [0.0136, 0.026], [0.0152, 0.03], [0.0152, 0.036], [0.0118, 0.037], [0, 0.037]].map(([r, z]) => new THREE.Vector2(r, z));
  const tubeGeo = new THREE.LatheGeometry(prof, 28); tubeGeo.rotateX(Math.PI / 2);
  const glass = new THREE.CircleGeometry(0.0116, 24);
  for (const [x, yaw] of [[-0.047, -0.2], [-0.0165, -0.03], [0.0165, 0.03], [0.047, 0.2]]) { const t = new THREE.Group(); t.position.set(x, Math.abs(x) > 0.03 ? -0.004 : 0, 0.0); t.rotation.y = yaw;
    const tb = new THREE.Mesh(tubeGeo, body); t.add(tb); const ln = new THREE.Mesh(glass, lens); ln.position.z = 0.0372; t.add(ln);
    const cup = new THREE.Mesh(new THREE.TorusGeometry(0.0118, 0.0035, 8, 24), rub); cup.position.z = -0.034; t.add(cup); g.add(t); }
  // bridge housing: rounded capsule across the inner tubes + battery pod + mount arm
  const br = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.06, 6, 16), body); br.rotation.z = Math.PI / 2; br.position.set(0, 0.012, -0.004); g.add(br);
  const pod = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.022, 6, 12), body); pod.position.set(0, 0.03, -0.012); pod.rotation.x = Math.PI / 2; g.add(pod);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.009, 0.04, 12), body); arm.position.set(0, 0.042, -0.03); arm.rotation.x = -0.6; g.add(arm);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.0022, 8, 6), new THREE.MeshBasicMaterial({ color: 0x38ffc0, toneMapped: false })); led.position.set(0.03, 0.024, 0.006); g.add(led); h.nvgLed = led;
  return g; }
// close small boundary loops (nostrils, ear openings) in a skinned shell so the background can't show through
function fillHoles(src, maxLen = (globalThis.HOLEMAX ?? 0.45)) { const g = src.index ? src : src; const ix = g.index; if (!ix) return g; const P = g.attributes.position; const key = (a, b) => a < b ? a + '_' + b : b + '_' + a;
  // weld by position so seams count as interior
  const id = new Map(), canon = new Int32Array(P.count); for (let i = 0; i < P.count; i++) { const k = Math.round(P.getX(i) * 1e4) + ',' + Math.round(P.getY(i) * 1e4) + ',' + Math.round(P.getZ(i) * 1e4); if (!id.has(k)) id.set(k, i); canon[i] = id.get(k); }
  const cnt = new Map(), dir = new Map(); for (let t = 0; t < ix.count; t += 3) for (let e = 0; e < 3; e++) { const a = canon[ix.getX(t + e)], b = canon[ix.getX(t + (e + 1) % 3)]; if (a === b) continue; const k = key(a, b); cnt.set(k, (cnt.get(k) || 0) + 1); dir.set(k, [a, b]); }
  const next = new Map(); for (const [k, c] of cnt) if (c === 1) { const [a, b] = dir.get(k); next.set(b, a); } // reversed so the fan faces outward
  const seen = new Set(), add = []; const v = new THREE.Vector3(), w = new THREE.Vector3();
  for (const st of next.keys()) { if (seen.has(st)) continue; const loop = []; let c = st, guard = 0; while (c !== undefined && !seen.has(c) && guard++ < 400) { seen.add(c); loop.push(c); c = next.get(c); } if (c !== st || loop.length < 3) continue;
    let len = 0; for (let i = 0; i < loop.length; i++) { v.fromBufferAttribute(P, loop[i]); w.fromBufferAttribute(P, loop[(i + 1) % loop.length]); len += v.distanceTo(w); } if (len > maxLen) continue; add.push(loop); }
  if (!add.length) return g; const n0 = P.count; const extra = add.length; const out = new THREE.BufferGeometry();
  for (const [name, at] of Object.entries(g.attributes)) { const sz = at.itemSize; const arr = new at.array.constructor((n0 + extra) * sz); arr.set(at.array); add.forEach((loop, j) => { const o = (n0 + j) * sz; if (name === 'position') { const c = new THREE.Vector3(); loop.forEach((i) => c.add(v.fromBufferAttribute(P, i))); c.multiplyScalar(1 / loop.length); arr[o] = c.x; arr[o + 1] = c.y; arr[o + 2] = c.z; } else for (let q = 0; q < sz; q++) arr[o + q] = at.array[loop[0] * sz + q]; }); out.setAttribute(name, new THREE.BufferAttribute(arr, sz, at.normalized)); }
  const idx = Array.from(ix.array); add.forEach((loop, j) => { for (let i = 0; i < loop.length; i++) idx.push(loop[i], loop[(i + 1) % loop.length], n0 + j); }); out.setIndex(idx); out.boundingSphere = g.boundingSphere; out.computeVertexNormals(); return out; }
// some shell vertices (nostrils, eye corners) end up with zero/NaN normals -> black or blown-out pixels; rebuild them radially
function fixNormals(g) { if (!g.attributes.normal) g.computeVertexNormals(); const N = g.attributes.normal, P = g.attributes.position; let bad = 0; const n = new THREE.Vector3(), c = new THREE.Vector3(0, 1.62, 0.01), v = new THREE.Vector3();
  for (let i = 0; i < N.count; i++) { n.fromBufferAttribute(N, i); const l = n.length(); if (!(l > 0.5)) { v.fromBufferAttribute(P, i).sub(c); if (v.y < -0.12) v.y *= 0.3; v.normalize(); N.setXYZ(i, v.x, v.y, v.z); bad++; } else if (Math.abs(l - 1) > 1e-3) N.setXYZ(i, n.x / l, n.y / l, n.z / l); }
  N.needsUpdate = true; if (globalThis.GEARDBG) console.log('bala bad normals', bad); return g; }
export function dressArmor(h, look) {
  const set = look.armor || []; if (!set.length) return; const has = (p) => set.includes(p); const B = h.bones; const P = (n) => h.rest[n] ? h.rest[n].clone() : null;
  const put = (g, pos, bone) => { g.position.copy(pos); h.model.add(g); h.attach(g, bone); return g; };
  const dark = (m, hex, rough) => { const c = m.clone(); if (c.color) c.color.setHex(hex); if (rough !== undefined) c.roughness = rough; if ('clearcoat' in c) c.clearcoat = 0; c.metalness = Math.min(c.metalness || 0, 0.15); return c; };
  const helmetOn = has('helmet') || has('scifi') || has('rghelmet');
  if (helmetOn && B.head && P('head')) {
    // no gas mask with these cosmetics: hide everything worn on the head / neck and any skinned mask or hood above the collar
    for (const gp of h.gearParts) { let p = gp.parent; while (p && p !== B.head && p !== B.neck && p !== h.model) p = p.parent; if (p === B.head || p === B.neck) gp.visible = false; }
    for (const m of h.bodyMeshes || []) { if (m.material === h.skinMaterial) continue; if (/^(balaneck|bala|hood|harness|strap)/.test(m.userData.shell || '') || m.material.alphaTest === 0.4) m.visible = false; }
    // black knit balaclava grown from the head surface (skinned, so it moves with the face)
    try { const km = globalThis.BALAPLAIN === 3 ? new THREE.MeshStandardMaterial({ color: 0xff0000, roughness: 0.9 }) : globalThis.BALAPLAIN ? new THREE.MeshBasicMaterial({ color: 0xff0000, wireframe: globalThis.BALAPLAIN === 2 }) : texMat('acg_cloth', globalThis.BALACOL ?? 0x2a2c30, { rep: 46, ns: 1.6, key: 'bala_obs' }); km.polygonOffset = true; km.polygonOffsetFactor = -4; km.polygonOffsetUnits = -4; const bm = h.shell(globalThis.BALASHELL || 'bala', km); if (bm) { bm.userData.bala = 1; if (globalThis.BALANOSH) bm.receiveShadow = false; bm.geometry = fixNormals(fillHoles(bm.geometry)); } } catch (e) { console.warn('bala', e); }
    const hp = P('head');
    // knit liner inside the balaclava so its nostril/mouth openings never show through to the background
    { const lm = new THREE.MeshStandardMaterial({ color: 0x1d1e21, roughness: 0.95 }); const ln = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), lm); const LS = (globalThis.GEARFIT || {}).liner || [0.08, 0.105, 0.098, 0.075, 0.012]; ln.scale.set(LS[0], LS[1], LS[2]); const lg = new THREE.Group(); ln.position.set(0, LS[3], LS[4]); lg.add(ln); put(lg, hp.clone(), 'head'); }
    if (has('scifi')) { const r = rigid('gear_scifi', 'scifi'); if (r) { refinish(r.src, { color: 0x15171a, rough: 0.36, metal: 0.45, clear: 0.3 }); r.src.traverse((o) => { if (o.isMesh) { const sm = A.models.gear_scifi; } }); r.outer.position.set(...r.F.p); const g = new THREE.Group(); g.add(r.outer); put(g, hp, 'head'); h.armorHelmet = g; h.nvgLed = null; } }
    else { const r = rigid('gear_helmet', 'helmet'); if (r) { if (has('helmet')) refinish(r.src, { color: 0x141619, rough: 0.4, metal: 0.1, clear: 0.25 }); r.outer.position.set(...r.F.p); const g = new THREE.Group(); g.add(r.outer);
      if (has('helmet')) { const nv = quadNVG(h); const NP = (globalThis.GEARFIT || {}).nvg || [0, 0.1, 0.128]; nv.position.set(NP[0], NP[1], NP[2]); g.add(nv); }
      put(g, hp, 'head'); h.armorHelmet = g; } }
  }
  // real plate carrier + clothes underneath re-finished black, keeping their texture detail
  if (has('body')) for (const m of h.bodyMeshes || []) { if (!m.material || m.material === h.skinMaterial || m.userData.bala) continue; m.material = Array.isArray(m.material) ? m.material.map((x) => dark(x, 0x2b2d31, 0.82)) : dark(m.material, m.userData.vest ? 0x232528 : 0x2b2d31, m.userData.vest ? 0.78 : 0.84); }
  if (has('gloves')) for (const m of h.bodyMeshes || []) { if (m.material === h.skinMaterial || !m.userData.glove) continue; m.material = dark(m.material, 0x202225, 0.62); }
  // boots: matte/satin black leather + nylon (no clearcoat), on both feet
  if (has('boots')) for (const m of h.bodyMeshes || []) { if (m.material === h.skinMaterial) continue; const gb = m.geometry.boundingBox || (m.geometry.computeBoundingBox(), m.geometry.boundingBox); if (gb.max.y < 0.32) m.material = dark(m.material, 0x232528, 0.64); }
  if (has('carrier') && B.spine003) { for (const m of h.bodyMeshes || []) if (m.userData.vest) m.visible = false; const r = rigid('gear_carrier', 'carrier'); if (r) { refinish(r.src, { color: 0x1d1f22, rough: 0.8, metal: 0.02, clear: 0 }); r.outer.position.set(...r.F.p); const g = new THREE.Group(); g.add(r.outer); put(g, P('spine003'), 'spine003'); } }
  if (has('pack') && B.spine003) { const r = rigid('gear_pack', 'pack'); if (r) { refinish(r.src, { color: 0x1f2124, rough: 0.82, metal: 0.02, clear: 0 }); r.outer.position.set(...r.F.p); const g = new THREE.Group(); g.add(r.outer); put(g, P('spine003'), 'spine003'); } }
}
