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
import { buildNVG } from './nvg.js';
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
  carrier: { w: 0.54, p: [0, -0.03, 0.0], r: [0, 0, 0], sz: 1.22, sy: 0.95 },
  pack: { w: 0.36, p: [0, -0.07, -0.2], r: [0, Math.PI, 0] },
};
const fit = (k) => ({ ...FIT[k], ...((globalThis.GEARFIT || {})[k] || {}) });
// clone a gear model, centre its bbox on the origin and scale it to a real-world width (m)
function rigid(name, k) { const g = A.models[name]; if (!g) return null; const src = g.scene.clone(true); const F = fit(k);
  src.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(src); const c = bb.getCenter(V()); const sz = bb.getSize(V());
  const s = F.w / sz.x; const inner = new THREE.Group(); src.position.sub(c); inner.add(src); inner.scale.set(s * (F.sx || 1), s * (F.sy || 1), s * (F.sz || 1)); const outer = new THREE.Group(); outer.add(inner);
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
  const idx = Array.from(ix.array); add.forEach((loop, j) => { for (let i = 0; i < loop.length; i++) idx.push(loop[(i + 1) % loop.length], loop[i], n0 + j); }); out.setIndex(idx); out.boundingSphere = g.boundingSphere; out.computeVertexNormals(); return out; }
// some shell vertices (nostrils, eye corners) end up with zero/NaN normals -> black or blown-out pixels; rebuild them radially
function fixNormals(g) { if (!g.attributes.normal) g.computeVertexNormals(); const N = g.attributes.normal, P = g.attributes.position; let bad = 0; const n = new THREE.Vector3(), c = new THREE.Vector3(0, 1.62, 0.01), v = new THREE.Vector3();
  for (let i = 0; i < N.count; i++) { n.fromBufferAttribute(N, i); const l = n.length(); if (!(l > 0.5)) { v.fromBufferAttribute(P, i).sub(c); if (v.y < -0.12) v.y *= 0.3; v.normalize(); N.setXYZ(i, v.x, v.y, v.z); bad++; } else if (Math.abs(l - 1) > 1e-3) N.setXYZ(i, n.x / l, n.y / l, n.z / l); }
  N.needsUpdate = true; if (globalThis.GEARDBG) console.log('bala bad normals', bad); return g; }
// stretched-cloth balaclava: Taubin-smooth the face so it bridges over lips, nostrils and eye sockets like knit pulled over a head
function wrapFace(g, eyeY) { const P = g.attributes.position, ix = g.index; if (!ix) return g; const n = P.count; const id = new Map(), canon = new Int32Array(n);
  for (let i = 0; i < n; i++) { const k = Math.round(P.getX(i) * 1e4) + ',' + Math.round(P.getY(i) * 1e4) + ',' + Math.round(P.getZ(i) * 1e4); if (!id.has(k)) id.set(k, i); canon[i] = id.get(k); }
  const nb = new Map(), ecount = new Map(); const link = (a, b) => { if (a === b) return; (nb.get(a) || nb.set(a, new Set()).get(a)).add(b); const k = a < b ? a + '_' + b : b + '_' + a; ecount.set(k, (ecount.get(k) || 0) + 0.5); };
  for (let t = 0; t < ix.count; t += 3) { const a = canon[ix.getX(t)], b = canon[ix.getX(t + 1)], c = canon[ix.getX(t + 2)]; link(a, b); link(b, a); link(b, c); link(c, b); link(c, a); link(a, c); }
  const fixed = new Set(); for (const [k, c] of ecount) if (c < 1.5) { const [a, b] = k.split('_'); fixed.add(+a); fixed.add(+b); }
  const vs = [...nb.keys()]; const pos = new Map(vs.map((v) => [v, new THREE.Vector3().fromBufferAttribute(P, v)])); const o = new Map(vs.map((v) => [v, pos.get(v).clone()]));
  let hy = 0, hz = -9, cnt = 0; for (const v of vs) { const q = pos.get(v); if (q.y > 1.4) { hy = Math.max(hy, q.y); hz = Math.max(hz, q.z); cnt++; } }
  // weight: strong on the front of the face (below brow), fading over the skull/neck so the head shape is kept
  const w = new Map(vs.map((v) => { const q = o.get(v); const face = THREE.MathUtils.smoothstep(q.z, hz - 0.075, hz - 0.035) * (1 - THREE.MathUtils.smoothstep(q.y, hy - 0.115, hy - 0.085)); return [v, fixed.has(v) ? 0 : face]; }));
  const step = (lam) => { const nx = new Map(); for (const v of vs) { const wv = w.get(v); if (!wv) continue; const c = new THREE.Vector3(); let k = 0; for (const u of nb.get(v)) { c.add(pos.get(u)); k++; } c.multiplyScalar(1 / k).sub(pos.get(v)); nx.set(v, pos.get(v).clone().addScaledVector(c, lam * wv)); } for (const [v, q] of nx) pos.get(v).copy(q); };
  const IT = globalThis.WRAPIT ?? 160; for (let i = 0; i < IT; i++) { step(0.6); step(-0.45); }  // slight net shrink (cloth pulls taut, no lip/nostril relief survives)
  // cloth is taut: replace the radial profile of the face zone by a wide Gaussian blur of itself (kills nose, lips, brow and cheek relief; leaves only head-scale curvature)
  { const cz0 = hz - 0.1, zone = vs.filter((v) => w.get(v) > 0.02); const info = zone.map((v) => { const q = pos.get(v); const th = Math.atan2(q.x, q.z - cz0); const r = Math.hypot(q.x, q.z - cz0); return { v, th, r, y: q.y, w: w.get(v) }; });
    const sg = globalThis.WRAPSIG ?? 0.028; { const rm = info.map((a) => { let m = a.r; for (const b of info) { const da = (a.th - b.th) * a.r, dy = a.y - b.y; if (da * da + dy * dy < (globalThis.WRAPMAX ?? 0.022) ** 2 && b.r > m) m = b.r; } return m; }); info.forEach((a, i) => { a.r0 = a.r; a.r = rm[i]; }); } // bridge over hollows (mouth, nostrils, eye sockets)
    for (let pass = 0; pass < 2; pass++) { const rs = info.map((a) => { let sw = 0, sr = 0; for (const b of info) { const da = (a.th - b.th) * a.r, dy = a.y - b.y; const d2 = da * da + dy * dy; if (d2 > 9 * sg * sg) continue; const k = Math.exp(-d2 / (2 * sg * sg)); sw += k; sr += k * b.r; } return sr / sw; });
      info.forEach((a, i) => { const nr = rs[i]; a.r = nr; if (pass === 1) { const fin = a.r0 + (nr - a.r0) * Math.min(1, a.w * 1.25); const q = pos.get(a.v); const sc = fin / a.r0; q.x *= sc; q.z = cz0 + (q.z - cz0) * sc; } }); } }
  // never sink more than a few mm behind the original face (cloth sits on the nose tip / brow / chin), bridge outward over hollows
  const lim = globalThis.WRAPIN ?? 0.012; for (const v of vs) { const q = pos.get(v), a = o.get(v); const d = q.clone().sub(a); if (d.z < -lim) q.z = a.z - lim; }
  for (let i = 0; i < n; i++) { const q = pos.get(canon[i]); if (q) P.setXYZ(i, q.x, q.y, q.z); } P.needsUpdate = true;
  // cylindrical knit UVs around the head (mirrored at front/back so there is no wrap seam): even stitch size everywhere, no stretched nostril/lip atlas islands
  const cz = hz - 0.1, US = globalThis.KNITU ?? 4.3, VS = globalThis.KNITV ?? 0.095; const uv = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); uv[i * 2] = (Math.abs(Math.atan2(x, z - cz)) / Math.PI) * US; uv[i * 2 + 1] = y / VS; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  // eye slit: dark recessed band across the eyes (cloth stays over the nose bridge below it); painted via vertex colour, 2.5 mm inset
  const col = new Float32Array(n * 3).fill(1); if (eyeY) for (let i = 0; i < n; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); const m = (1 - THREE.MathUtils.smoothstep(Math.abs(x), 0.046, 0.058)) * (1 - THREE.MathUtils.smoothstep(Math.abs(y - eyeY), 0.009, 0.0165)) * THREE.MathUtils.smoothstep(z, hz - 0.085, hz - 0.055);
    if (m > 0) { const c = 1 - 0.97 * m; col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = c; P.setZ(i, z - 0.0025 * m); } }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); P.needsUpdate = true;
  g.computeVertexNormals(); const N = g.attributes.normal; { const cz1 = hz - 0.1, r = new THREE.Vector3(), q = new THREE.Vector3(); for (let i = 0; i < n; i++) { const wv = w.get(canon[i]) || 0; if (wv < 0.05) continue; q.fromBufferAttribute(P, i); r.set(q.x, (q.y - (eyeY - 0.07)) * 0.35, q.z - cz1).normalize(); q.fromBufferAttribute(N, i).lerp(r, Math.min(1, wv * 1.4)).normalize(); N.setXYZ(i, q.x, q.y, q.z); } N.needsUpdate = true; } return g; }
// procedural rib-knit fabric (diffuse + normal), tiled over the balaclava
let _knit = null;
function knitMat() { if (!_knit) { const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); const H = new Float32Array(S * S);
    const cols = 16, rows = 22; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const u = (i / S) * cols, v = (j / S) * rows; const cu = u - Math.floor(u), cv = v - Math.floor(v); const side = cu < 0.5 ? cu * 2 : (1 - cu) * 2; // V-shaped stitch
        const lean = Math.abs((cu < 0.5 ? cu : 1 - cu) * 2 - (1 - cv)) ; const loop = Math.max(0, 1 - lean * 2.2) * Math.sin(Math.PI * side); const gap = Math.pow(Math.sin(Math.PI * side), 0.6); H[j * S + i] = 0.65 * loop + 0.35 * gap * (0.85 + 0.15 * Math.sin(cv * Math.PI)) + 0.05 * (Math.random() - 0.5); }
    const d = x.createImageData(S, S), nC = document.createElement('canvas'); nC.width = nC.height = S; const nx = nC.getContext('2d'); const nd = nx.createImageData(S, S);
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const h = H[j * S + i], k = (j * S + i) * 4; const g = 22 + h * 34; d.data[k] = g; d.data[k + 1] = g * 1.02; d.data[k + 2] = g * 1.08; d.data[k + 3] = 255;
      const hx = H[j * S + (i + 1) % S] - H[j * S + (i + S - 1) % S], hy = H[((j + 1) % S) * S + i] - H[((j + S - 1) % S) * S + i]; const v = new THREE.Vector3(-hx * 3.2, hy * 3.2, 1).normalize(); nd.data[k] = (v.x * 0.5 + 0.5) * 255; nd.data[k + 1] = (v.y * 0.5 + 0.5) * 255; nd.data[k + 2] = (v.z * 0.5 + 0.5) * 255; nd.data[k + 3] = 255; }
    x.putImageData(d, 0, 0); nx.putImageData(nd, 0, 0); const rep = globalThis.KNITREP ?? 1; const mk = (cv, srgb) => { const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep * 1.15); t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
    _knit = new THREE.MeshStandardMaterial({ map: mk(c, true), normalMap: mk(nC, false), normalScale: new THREE.Vector2(1.4, 1.4), roughness: 0.92, metalness: 0, vertexColors: true, color: globalThis.BALACOL ?? 0xb8bcc4 }); }
  return _knit; }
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
    try { const km = !globalThis.BALAPLAIN ? knitMat() : globalThis.BALAPLAIN === 3 ? new THREE.MeshStandardMaterial({ color: 0xff0000, roughness: 0.9 }) : globalThis.BALAPLAIN ? new THREE.MeshBasicMaterial({ color: 0xff0000, wireframe: globalThis.BALAPLAIN === 2 }) : texMat('acg_cloth', globalThis.BALACOL ?? 0x2a2c30, { rep: 46, ns: 1.6, key: 'bala_obs' }); km.polygonOffset = true; km.polygonOffsetFactor = -4; km.polygonOffsetUnits = -4; const bm = h.shell(globalThis.BALASHELL || 'bala', km); if (bm) { bm.userData.bala = 1; bm.receiveShadow = false; bm.castShadow = false; bm.geometry = fixNormals(wrapFace(fillHoles(bm.geometry), h.rest.head ? h.rest.head.y + (globalThis.EYEDY ?? 0.094) : 0)); } } catch (e) { console.warn('bala', e); }
    const hp = P('head');
    // knit liner inside the balaclava so its nostril/mouth openings never show through to the background
    if (globalThis.LINER) { const lm = new THREE.MeshStandardMaterial({ color: 0x1d1e21, roughness: 0.95 }); const ln = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), lm); const LS = (globalThis.GEARFIT || {}).liner || [0.08, 0.105, 0.098, 0.075, 0.012]; ln.scale.set(LS[0], LS[1], LS[2]); const lg = new THREE.Group(); ln.position.set(0, LS[3], LS[4]); lg.add(ln); put(lg, hp.clone(), 'head'); }
    if (has('scifi')) { const r = rigid('gear_scifi', 'scifi'); if (r) { refinish(r.src, { color: 0x15171a, rough: 0.36, metal: 0.45, clear: 0.3 }); r.src.traverse((o) => { if (o.isMesh) { const sm = A.models.gear_scifi; } }); r.outer.position.set(...r.F.p); const g = new THREE.Group(); g.add(r.outer); put(g, hp, 'head'); h.armorHelmet = g; h.nvgLed = null; } }
    else { const r = rigid('gear_helmet', 'helmet'); if (r) { if (has('helmet')) refinish(r.src, { color: 0x141619, rough: 0.4, metal: 0.1, clear: 0.25 }); r.outer.position.set(...r.F.p); const g = new THREE.Group(); g.add(r.outer);
      if (has('helmet')) { const NP = (globalThis.GEARFIT || {}).nvg || [0, 0.09, 0.162]; g.updateMatrixWorld(true); try { g.add(buildNVG(h, r.outer, NP, globalThis.NVGOPT || {})); } catch (e) { console.warn('nvg', e); const nv = quadNVG(h); nv.position.set(NP[0], NP[1], NP[2]); g.add(nv); } }
      put(g, hp, 'head'); h.armorHelmet = g; } }
  }
  // real plate carrier + clothes underneath re-finished black, keeping their texture detail
  if (has('body')) for (const m of h.bodyMeshes || []) { if (!m.material || m.material === h.skinMaterial || m.userData.bala) continue; m.material = Array.isArray(m.material) ? m.material.map((x) => dark(x, 0x2b2d31, 0.82)) : dark(m.material, m.userData.vest ? 0x232528 : 0x2b2d31, m.userData.vest ? 0.78 : 0.84); }
  if (has('gloves')) for (const m of h.bodyMeshes || []) { if (m.material === h.skinMaterial || !m.userData.glove) continue; m.material = dark(m.material, 0x202225, 0.84); }
  // boots: matte/satin black leather + nylon (no clearcoat), on both feet
  if (has('boots')) for (const m of h.bodyMeshes || []) { if (m.material === h.skinMaterial) continue; const gb = m.geometry.boundingBox || (m.geometry.computeBoundingBox(), m.geometry.boundingBox); if (gb.max.y < 0.32) m.material = dark(m.material, 0x232528, 0.64); }
  // blacked-out kit: drop the yellow FBI patches (front + back) under the Obsidian body or the PC-7 carrier
  if (has('body') || has('carrier')) h.root.traverse((o) => { if (o.isMesh && o.material && o.material.userData && o.material.userData.fbi) o.visible = false; });
  if (has('carrier') && B.spine003) { for (const m of h.bodyMeshes || []) if (m.userData.vest || /^print/.test(m.userData.shell || '')) m.visible = false; const r = rigid('gear_carrier', 'carrier'); if (r) { refinish(r.src, { color: 0x1d1f22, rough: 0.8, metal: 0.02, clear: 0 }); r.outer.position.set(...r.F.p); const g = new THREE.Group(); g.add(r.outer); put(g, P('spine003'), 'spine003'); } }
  if (has('pack') && B.spine003) { const r = rigid('gear_pack', 'pack'); if (r) { refinish(r.src, { color: 0x1f2124, rough: 0.82, metal: 0.02, clear: 0 }); r.outer.position.set(...r.F.p); const g = new THREE.Group(); g.add(r.outer); put(g, P('spine003'), 'spine003'); } }
}
