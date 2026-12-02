// Rigged humans (Quaternius Universal Animation Library mannequin, CC0) dressed with procedural gear:
// the FBI agent, survivors and the creature variants all share this skeleton.
import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { hoodTable, buildFAST } from './helmet.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { R } from './render.js';
import { A } from './assets.js';
import * as CT from './ctex.js';
import { fitHuman, addSkinned, shellGeo, texMat, decalMat, laces, printTex, skinMat, hairGeo, girthGeo } from './body.js';

export const SKIN_TONES = ['#f1d3bd', '#e0b394', '#c48e6a', '#a26c48', '#7a4c30', '#4e3020'];
export const SKIN_MUL = ['#ffffff', '#e6c4ac', '#c4977a', '#9a6a4c', '#6e4630', '#4a2e1e'];
export const CHAR_OPTIONS = {
  mask: [['gp5', 'GP-5 rubber hood + side filter'], ['m50', 'Twin-filter (M50)'], ['full', 'Full-face visor']],
  filter: [['black', 'Black', '#1b1c1d'], ['olive', 'Olive', '#4c5232'], ['tan', 'Tan', '#9c8662'], ['yellow', 'Hazard yellow', '#c9a82a'], ['red', 'Red band', '#8e2a20']],
  jacket: [['raid', '"FBI" raid jacket'], ['vest', 'Tactical vest'], ['parka', 'Rain shell']],
  head: [['helmet', 'Ballistic helmet'], ['hood', 'Jacket hood'], ['cap', 'FBI cap'], ['none', 'Mask only']],
  gloves: [['black', 'Black', '#18191a'], ['tan', 'Coyote', '#8a7254'], ['olive', 'Olive', '#4a4e34'], ['none', 'None (bare hands)', null]],
};
const clipCache = {};
function clip(name) { return A.anims.find((a) => a.name === name); }
const ARM_RE = /(upper_arm|forearm|hand|f_|thumb|shoulder)/;
// filtered clip variants: 'lower' = everything except arms, 'arms' = arms/fingers only
export function subClip(name, part) {
  const k = name + '|' + part; if (clipCache[k]) return clipCache[k]; const c = clip(name); if (!c) return null;
  const tracks = c.tracks.filter((t) => { const arm = ARM_RE.test(t.name); return part === 'arms' ? arm : !arm; });
  return clipCache[k] = new THREE.AnimationClip(name + '_' + part, c.duration, tracks);
}
// split the mannequin geometry into body regions by dominant bone so each region gets its own material
const REG = { head: 0, neck: 1, torso: 2, arm: 3, hand: 4, leg: 5, foot: 6, hips: 7 };
function regionOf(bn) {
  if (/head/.test(bn)) return REG.head; if (/neck/.test(bn)) return REG.neck; if (/(hand|f_|thumb)/.test(bn)) return REG.hand;
  if (/(upper_arm|forearm)/.test(bn)) return REG.arm; if (/(shoulder|spine)/.test(bn)) return REG.torso; if (/hips/.test(bn)) return REG.hips;
  if (/(toe|foot)/.test(bn)) return REG.foot; return REG.leg;
}
function splitRegions(mesh) {
  const g = mesh.geometry; if (g.userData.split) return g.userData.split;
  const si = g.attributes.skinIndex, sw = g.attributes.skinWeight, idx = g.index; const bones = mesh.skeleton.bones;
  const vreg = new Uint8Array(si.count);
  for (let i = 0; i < si.count; i++) { let best = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > bw) { bw = w; best = si.getComponent(i, k); } } vreg[i] = regionOf(bones[best].name); }
  const lists = Array.from({ length: 8 }, () => []);
  for (let t = 0; t < idx.count; t += 3) { const a = idx.getX(t), b = idx.getX(t + 1), c = idx.getX(t + 2); const r = vreg[a] === vreg[b] ? vreg[a] : vreg[c]; lists[r].push(a, b, c); }
  const ng = g.clone(); const all = []; ng.clearGroups(); let start = 0;
  lists.forEach((l, r) => { if (!l.length) return; all.push(...l); ng.addGroup(start, l.length, r); start += l.length; });
  ng.setIndex(all); g.userData.split = ng; return ng;
}
const fabricMat = (color, kind = 'nylon', rough = 0.85, rep = 6) => { const f = CT.fabric(kind); const map = f.map.clone(); map.repeat.set(rep, rep); map.needsUpdate = true; const nm = f.normal.clone(); nm.repeat.set(rep, rep); nm.needsUpdate = true; return new THREE.MeshStandardMaterial({ color, map, normalMap: nm, normalScale: new THREE.Vector2(0.6, 0.6), roughness: rough, metalness: 0 }); };

export class Human {
  constructor(kind = 'agent', opts = {}) {
    this.kind = kind; this.opts = opts;
    const src = A.models.agent_rig.scene; this.root = new THREE.Group(); this.model = SkeletonUtils.clone(src); this.root.add(this.model);
    this.bones = {}; this.meshes = [];
    this.model.traverse((o) => { if (o.isBone) this.bones[o.name.replace('DEF-', '')] = o; if (o.isSkinnedMesh) { this.meshes.push(o); o.frustumCulled = false; o.castShadow = true; o.receiveShadow = true; } });
    for (const m of this.meshes) m.geometry = splitRegions(m);
    this.mixer = new THREE.AnimationMixer(this.model); this.actions = {}; this.cur = null; this.curArms = null; this.gear = new THREE.Group(); this.gearParts = [];
    this.facing = 1; this.yaw = Math.PI / 2; this.tmp = new THREE.Vector3();
    this.model.updateMatrixWorld(true); this.rest = {}; // rest-pose world positions (model space) for gear placement
    for (const [k, b] of Object.entries(this.bones)) this.rest[k] = b.getWorldPosition(new THREE.Vector3());
    this.realistic = false;
    {
      const gender = kind === 'survivor' && (opts.outfit || 0) % 3 === 0 ? 'female' : 'male';
      if (fitHuman(this, gender)) { this.realistic = true; for (const m of this.meshes) m.visible = false; this.model.updateMatrixWorld(true); for (const [k, b] of Object.entries(this.bones)) this.rest[k] = b.getWorldPosition(new THREE.Vector3()); this.bindM = this.model.matrixWorld.clone(); this.bodyMeshes = []; }
    }
    this.handAxis = {}; this.model.updateMatrixWorld(true);
    for (const sd of ['L', 'R']) { const hb = this.bones['hand' + sd]; if (!hb) continue; const qw = hb.getWorldQuaternion(new THREE.Quaternion()).invert(); const mid = this.bones['f_middle01' + sd]; const y = (mid ? mid.position.clone() : new THREE.Vector3(0, 1, 0)).normalize(); const n = (window.PALM ? new THREE.Vector3(...window.PALM) : new THREE.Vector3(0, -1, 0)).applyQuaternion(qw); n.addScaledVector(y, -n.dot(y)).normalize(); this.handAxis[sd] = { y, n }; }
    if (this.realistic) for (const sd of ['L', 'R']) { const hb = this.bones['hand' + sd]; if (hb) hb.scale.setScalar(window.HS ?? 0.86); const ib = this.bones['f_index01' + sd]; if (ib) ib.scale.setScalar(window.IXS ?? 0.8); }
    if (kind === 'agent') this.dressAgent(opts.look || {}); else if (kind === 'survivor') this.dressSurvivor(opts.outfit || 0); else this.dressCreature(kind);
  }
  setMaterials(mats) { for (const m of this.meshes) m.material = mats; }
  attach(obj, boneName) { const b = this.bones[boneName]; if (!obj.parent) this.model.add(obj); this.model.updateMatrixWorld(true); b.attach(obj); this.gearParts.push(obj); obj.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return obj; }
  clearGear() { for (const g of this.gearParts) g.removeFromParent(); this.gearParts = []; }
  // ---------------- agent ----------------
  clearBody() { for (const m of this.bodyMeshes || []) m.removeFromParent(); this.bodyMeshes = []; }
  bodyBase(tone, hideFace = false, hideRe = null) {
    const U = this.U; const sk = skinMat(U, tone); this.skinMaterial = sk;
    let geo = U.body.geo;
    // covered regions (head under the balaclava, hands under gloves) are dropped so skin can never poke through
    if (hideRe) { U.hid = U.hid || {}; const k = String(hideRe); if (!U.hid[k]) { const src = U.body.geo, ix = src.index, keep = []; for (let t = 0; t < ix.count; t += 3) { const a = ix.getX(t), b = ix.getX(t + 1), c = ix.getX(t + 2); if (hideRe.test(U.body.dom[a]) && hideRe.test(U.body.dom[b]) && hideRe.test(U.body.dom[c])) continue; keep.push(a, b, c); }
      const g = new THREE.BufferGeometry(); for (const [n, at] of Object.entries(src.attributes)) g.setAttribute(n, at); g.setIndex(keep); g.boundingSphere = src.boundingSphere; U.hid[k] = g; } geo = U.hid[k]; }
    addSkinned(this, geo, sk);
    if (!hideFace) for (const e of U.extras) { const m = e.mat.clone(); if (m.map) { m.alphaTest = 0.4; m.transparent = false; } addSkinned(this, e.geo, m, { shadow: false }); }
  }
  shell(name, mat, opts) { const g = shellGeo(this.U, name); return addSkinned(this, g, mat, opts); }
  // ---------------- agent ----------------
  dressAgent(look) {
    // build in rest pose (identity transforms) then attach to bones
    const saveR = this.root.rotation.y; this.model.rotation.set(0, 0, 0); this.clearGear(); this.clearBody();
    this.mixer.stopAllAction(); this.model.traverse((o) => { if (o.isBone && o.userData.q0) { o.quaternion.copy(o.userData.q0); o.position.copy(o.userData.p0); } else if (o.isBone) { o.userData.q0 = o.quaternion.clone(); o.userData.p0 = o.position.clone(); } });
    this.model.updateMatrixWorld(true);
    const L = { mask: 'gp5', filter: 'black', jacket: 'raid', head: 'helmet', gloves: 'black', skin: 2, ...look };
    const R = this.rest; const J = this.U.J;
    // --- materials (PBR, CC0 ambientCG / Poly Haven) ---
    const navy = texMat('acg_cloth', 0x4a5d8c, { rep: 26, ns: 0.7 }), shirtM = texMat('acg_cloth', 0x6a6e72, { rep: 26 }), parka = texMat('acg_cordura', 0x7a947a, { rep: 30, rough: 0.5, ns: 0.4, key: 'parka' });
    const pantsM = texMat('acg_cloth', 0xb8a888, { rep: 22, ns: 1.8, rough: 0.95, key: 'pants' }), vestM = texMat('acg_cloth', 0x6e7458, { rep: 34, ns: 1.0, key: 'vest' });
    const leather = texMat('acg_leather', 0x8a8070, { rep: 10, rough: 0.8, key: 'boot' }), rubber = texMat('acg_rubber', 0x777777, { rep: 10, rough: 0.7, key: 'pad' });
    const gcol = (CHAR_OPTIONS.gloves.find((g) => g[0] === L.gloves) || [])[2];
    const glove = gcol ? texMat('acg_cordura', new THREE.Color(gcol).multiplyScalar(1.6).getHex(), { rep: 48, rough: 0.9, ns: 0.7, key: 'glove' + L.gloves }) : null; if (glove) { glove.roughnessMap = null; glove.roughness = 0.88; glove.needsUpdate = true; }
    const balaM = texMat('acg_cloth', 0x3a3c40, { rep: 30, key: 'bala' });
    const torso = L.jacket === 'raid' ? navy : L.jacket === 'parka' ? parka : shirtM;
    // --- body + clothing shells ---
    this.bodyBase(SKIN_MUL[L.skin] || SKIN_MUL[2], true, (window.SHOWHEAD ? (gcol ? /^(hand_|index|middle|ring|pinky|thumb)/ : null) : gcol ? /^(Head|hand_|index|middle|ring|pinky|thumb)/ : /^Head/));
    this.shell('pants', pantsM); if (!A.models.mc_knee) this.shell('kneestrap', texMat('acg_cloth', 0x1b1c1a, { rep: 40, ns: 1.2, key: 'web' }));
    for (const sd of ['L', 'R']) { if (A.models.mc_knee && !window.OLDKNEE) { const K = J['shin' + sd]; const kp = A.models.mc_knee.scene.clone(true); const KS = window.KS || [1.42, 1.0, 1.45]; kp.scale.set(KS[0] * (sd === 'R' ? -1 : 1), KS[1], KS[2]); kp.position.set(K.x, K.y + (window.KY ?? 0.0), K.z + (window.KZ ?? 0.005)); this.attach(kp, 'shin' + sd); } else this.attach(buildKneeCap(this.U, sd), 'shin' + sd); } this.shell('boots', leather);
    this.shell('lace', decalMat(laces(), { rough: 0.8 }));
    this.shell('jacket', torso); if (glove) this.shell('gloves', glove);
    if (L.jacket !== 'parka') this.shell('vest', vestM);
    this.shell('belt', texMat('acg_leather', 0x18120e, { rep: 6, rough: 0.55, key: 'belt' }));
    if (!window.OLDMASK && A.models.mc_mask) this.shell('balaneck', balaM); else this.shell('bala', balaM); if (L.head === 'hood') this.shell('hood', torso);
    this.shell('cuff', torso); this.attach(buildCollar(this.U, torso), 'spine003');
    // --- gas mask: rubber hood + moulded faceblank grown from the face (closed, no cut edges) ---
    const head = R['head']; const hc = new THREE.Vector3(head.x, head.y + 0.105, head.z + 0.03);
    const rubberM = texMat('acg_rubber', 0x2a2a2a, { rep: 14, rough: 0.86, ns: 0.6, key: 'maskrub' });
    this._fastTab = null; const MCM = !window.OLDMASK && A.models.mc_mask; if (MCM) { const mm = buildGP(this.U, L); mm.updateMatrixWorld(true); { const f = mm.userData.fit; const hm = []; mm.traverse((o) => { if (o.userData.gpHood) hm.push(o); }); const C = new THREE.Vector3(f.hcx, head.y + 0.104, f.hcz); this._fastTab = hoodTable(hm, C); this._fastBrow = f.lensTop + (window.HBROW ?? 0.012) - C.y; } this.attach(mm, 'head'); mm.traverse((o) => { if (o.userData.gpHood) o.receiveShadow = false; }); this.gpMask = mm; }
    if (!MCM) this.shell('maskface', rubberM);
    const fcol = new THREE.Color((CHAR_OPTIONS.filter.find((f) => f[0] === L.filter) || [0, 0, '#1b1c1d'])[2]);
    const fmat = new THREE.MeshStandardMaterial({ color: fcol, roughness: 0.5, metalness: 0.45 }); const lens = glassMat();
    const darkM = new THREE.MeshStandardMaterial({ color: 0x0c0c0c, roughness: 0.45, metalness: 0.5 });
    const fg = shellGeo(this.U, 'maskface'); const surf = (x, y) => { const P = fg.attributes.position, N = fg.attributes.normal, ix = fg.index; let best = null, n = new THREE.Vector3(), c = 0; const used = new Set(); for (let t = 0; t < ix.count; t++) used.add(ix.getX(t));
      for (const i of used) { const px = P.getX(i), py = P.getY(i); if (Math.abs(px - x) < 0.014 && Math.abs(py - y) < 0.014) { const pz = P.getZ(i); if (!best || pz > best.z) best = new THREE.Vector3(px, py, pz); n.x += N.getX(i); n.y += N.getY(i); n.z += N.getZ(i); c++; } }
      if (!best) best = new THREE.Vector3(x, y, head.z + 0.09); else { best.x = x; best.y = y; } return { p: best, n: c ? n.normalize() : new THREE.Vector3(0, 0, 1) }; };
    const onFace = (obj, x, y, lift = 0, tilt = 0, nrm = null) => { const sp = surf(x, y); if (nrm) sp.n.copy(nrm).normalize(); if (window.DBGF) console.warn('face', x, y, sp.p.toArray().map((a) => a.toFixed(3)).join(','), sp.n.toArray().map((a) => a.toFixed(2)).join(',')); obj.position.copy(sp.p).addScaledVector(sp.n, lift); obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), sp.n); if (tilt) obj.rotateX(tilt); this.attach(obj, 'head'); return obj; };
    const ey = head.y + 0.094;
    if (!MCM) {
    if (L.mask === 'full') { const v = new THREE.Mesh(new THREE.SphereGeometry(0.1, 32, 12, -Math.PI * 0.27, Math.PI * 0.54, Math.PI * 0.4, Math.PI * 0.2), lens); const vg = new THREE.Group(); v.position.z = -0.1; vg.add(v); const rim = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.0045, 6, 40, Math.PI * 0.56), rubberM); rim.rotation.z = Math.PI * 0.22; vg.add(rim); onFace(vg, 0, ey, 0.004); rim.visible = false; }
    else for (const sx of [-1, 1]) { const lg = new THREE.Group(); const glass = new THREE.Mesh(new THREE.SphereGeometry(0.065, 28, 8, 0, Math.PI * 2, 0, 0.43), lens); glass.rotation.x = Math.PI / 2; glass.position.z = -0.065 * Math.cos(0.43) + 0.001; lg.add(glass);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.0275, 0.0042, 10, 32), new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.35, metalness: 0.7 })); lg.add(rim); const seal = new THREE.Mesh(new THREE.TorusGeometry(0.0315, 0.005, 8, 32), rubberM); seal.position.z = -0.004; lg.add(seal); onFace(lg, sx * 0.037, ey - 0.002, -0.002, 0, new THREE.Vector3(sx * 0.32, 0.02, 0.95)); }
    // voicemitter + inhalation port at the chin
    { const vm = new THREE.Group(); const body = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.026, 24), darkM); body.rotation.x = Math.PI / 2; body.position.z = 0.008; const grill = new THREE.Mesh(new THREE.CylinderGeometry(0.0185, 0.0185, 0.004, 24), new THREE.MeshStandardMaterial({ color: 0x1c1c1c, roughness: 0.3, metalness: 0.8 })); grill.rotation.x = Math.PI / 2; grill.position.z = 0.022;
      for (let i = -2; i <= 2; i++) { const sl = new THREE.Mesh(new THREE.BoxGeometry(0.028 - Math.abs(i) * 0.004, 0.0022, 0.002), darkM); sl.position.set(0, i * 0.006, 0.0245); vm.add(sl); } vm.add(body, grill); onFace(vm, 0, head.y + 0.024, -0.006, 0, new THREE.Vector3(0, -0.3, 0.95)); }
    // filter canister(s) screwed onto cheek ports
    const canister = (x, y, yaw, pitch) => { const c = new THREE.Group(); c.userData.cn = true; const port = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.021, 0.016, 20), darkM); port.rotation.x = Math.PI / 2; port.position.z = 0.004; const can = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.07, 32), fmat); can.rotation.x = Math.PI / 2; can.position.z = 0.047;
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.0445, 0.0028, 6, 32), fmat); rib.position.z = 0.03; const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.004, 28), new THREE.MeshStandardMaterial({ color: 0x0b0b0b, roughness: 0.4, metalness: 0.6 })); cap.rotation.x = Math.PI / 2; cap.position.z = 0.083;
      const thr = new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.003, 6, 20), darkM); thr.position.z = 0.012; c.add(port, can, rib, cap, thr); onFace(c, x, y, -0.006, 0, new THREE.Vector3(Math.sign(x) * 0.65, -0.05, 0.76)); c.rotateY(yaw); c.rotateX(pitch); return c; };
    if (L.mask === 'm50') { canister(-0.045, head.y + 0.035, -0.75, 0.35); canister(0.045, head.y + 0.035, 0.75, 0.35); } else canister(-0.046, head.y + 0.04, -0.7, 0.35);
    // head harness: flat rubber bands grown from the skull surface (skinned, lying on the balaclava), spider pad at the back
    { const strapM = texMat('acg_rubber', 0x1c1c1c, { rep: 30, rough: 0.82, ns: 0.6, key: 'strap' }); strapM.side = THREE.DoubleSide;
      const hr = headRing(this.U, ey); const cx = hr.cx, cz = hr.cz;
      // flat band hugging the skull: radius sampled from the head mesh, smoothed, + balaclava (4.5 mm) + 1.5 mm
      const band = (a0, yS, yB, w) => { const N = 40, pts = [], rad = [];
        for (let i = 0; i <= N; i++) { const u = i / N; const a = a0 + (Math.PI * 2 - 2 * a0) * u; const k = Math.sin(Math.PI * u); const y = yS + (yB - yS) * k; rad.push(surfR(this.U, { cx, cz, rx: hr.rx, rz: hr.rz }, y, a)); pts.push([a, y]); }
        const sm = rad.map((_, i) => { let s = 0, c = 0; for (let j = -3; j <= 3; j++) { const v = rad[i + j]; if (v !== undefined) { s += v; c++; } } return s / c; });
        const pos = [], idx = []; for (let i = 0; i <= N; i++) { const [a, y] = pts[i]; const r = Math.max(sm[i], rad[i]) + 0.006; const P0 = new THREE.Vector3(cx + Math.sin(a) * r, y, cz + Math.cos(a) * r);
          const [a2, y2] = pts[Math.min(N, i + 1)], [a1, y1] = pts[Math.max(0, i - 1)]; const T = new THREE.Vector3(Math.sin(a2) - Math.sin(a1), (y2 - y1) / r, Math.cos(a2) - Math.cos(a1)).normalize(); const Nn = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)); const Wd = new THREE.Vector3().crossVectors(T, Nn).normalize();
          for (const sg of [-1, 1]) { const q = P0.clone().addScaledVector(Wd, sg * w / 2); pos.push(q.x, q.y, q.z); } if (i < N) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
        const uv = []; for (let i = 0; i <= N; i++) uv.push(i / N * 8, 0, i / N * 8, 0.1); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        const m = new THREE.Mesh(g, strapM); m.castShadow = true; this.attach(m, 'head'); return m; };
      if (L.head !== 'helmet') band(1.0, ey + 0.02, ey + 0.05, 0.017); if (!window.NOBAND) band(1.05, head.y + 0.04, head.y + 0.03, 0.017);
      { const a = Math.PI, y = ey + 0.03; const r = surfR(this.U, { cx, cz, rx: hr.rx, rz: hr.rz }, y, a) + 0.007; const pad = new THREE.Mesh(new RoundedBoxGeometry(0.05, 0.065, 0.006, 2, 0.0025), new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.8 })); pad.position.set(cx, y, cz - r); pad.rotation.x = -0.12; this.attach(pad, 'head'); }
    }
    }
    this.maskGroup = null;
    // --- headgear: FAST-style high-cut ballistic helmet ---
    if (L.head === 'helmet' && !window.NOHELM && this._fastTab && !window.MCHELMET) { const hg = buildFAST(this._fastTab, { brow: this._fastBrow, ear: window.HEAR, nape: window.HNAPE, pad: window.HPAD, th: window.HTH, jel: window.HJEL, chinDrop: window.HCD, chin: !window.HNOCHIN }); this.attach(hg, 'head'); this.helmet = hg; }
    else if (L.head === 'helmet' && !window.NOHELM && !window.OLDHELM && A.models.mc_helmet) { const rg = headRing(this.U, ey + 0.035); const hm = A.models.mc_helmet.scene.clone(true); hm.position.set(rg.cx, ey + (window.MCY ?? 0.025), rg.cz + (window.MCZ ?? -0.015)); hm.scale.setScalar(window.MCS ?? 0.83); hm.rotation.x = window.MCR ?? 0.1; hm.traverse((o) => { if (/chinstrap/.test(o.name)) { if (!window.MCCHIN) o.visible = false; o.scale.set(window.CHX ?? 1.12, 1, window.CHZ ?? 1.0); } }); this.attach(hm, 'head'); }
    else if (L.head === 'helmet' && !window.NOHELM) { const hg = buildHelmet(this.U, ey); for (const c of [...hg.children]) { this.model.add(c); this.attach(c, 'head'); } }
    else if (L.head === 'cap') { const cg = new THREE.Group(); const cm = texMat('acg_cloth', 0x1a2130, { rep: 4, key: 'cap' }); const crown = new THREE.Mesh(new THREE.SphereGeometry(0.128, 26, 12, 0, Math.PI * 2, 0, Math.PI * 0.45), cm); const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.008, 20, 1, false, -Math.PI / 2, Math.PI), cm); brim.position.set(0, 0.015, 0.1); brim.scale.z = 1.2;
      const fbi = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.04), decalMat(printTex('FBI'))); fbi.position.set(0, 0.06, 0.122); fbi.rotation.x = -0.35; cg.add(crown, brim, fbi); cg.position.set(hc.x, hc.y + 0.06, hc.z - 0.02); this.attach(cg, 'head'); }
    // --- torso gear: plate-carrier pouches, FBI patches, radio, holster ---
    const s3 = J.spine003; const fz = s3.z + 0.15 + 0.035, bz = s3.z - 0.155 - 0.045;
    const pm = decalMat(printTex('FBI'), { rough: 0.6 });
    if (L.jacket !== 'parka') {
      const vg = new THREE.Group(); const pouchM = vestM;
      const pouch = (w, h, d) => { const g = new RoundedBoxGeometry(w, h, d, 2, 0.008); return new THREE.Mesh(g, pouchM); };
      for (let i = 0; i < 2; i++) { const p = pouch(0.07, 0.11, 0.04); p.position.set(-0.08 + i * 0.08, s3.y - 0.15, fz + 0.012); vg.add(p); if (i === 0) this.magPouch = p; const flap = new THREE.Mesh(new RoundedBoxGeometry(0.072, 0.03, 0.044, 2, 0.006), pouchM); flap.position.set(p.position.x, p.position.y + 0.048, p.position.z + 0.002); vg.add(flap); }
      // radio rides in the third front pouch (flush with the pouch row), short stub antenna
      const rad = new THREE.Mesh(new RoundedBoxGeometry(0.055, 0.12, 0.036, 2, 0.006), new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.5 })); rad.position.set(0.08, s3.y - 0.14, fz + 0.012); const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.005, 0.06, 6), rad.material); ant.position.set(0.095, s3.y - 0.05, fz + 0.012); const rp = pouch(0.07, 0.07, 0.044); rp.position.set(0.08, s3.y - 0.17, fz + 0.012); vg.add(rad, ant, rp);
      const patchF = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.058), pm); patchF.position.set(-0.065, s3.y + 0.06, fz + 0.002); const patchB = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.13), pm); patchB.position.set(0, s3.y - 0.02, bz - 0.002); patchB.rotation.y = Math.PI; vg.add(patchF, patchB);
      this.attach(vg, 'spine003');
    }
    if (L.jacket === 'raid' || L.jacket === 'parka') { const sl = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.03), pm); sl.position.set(-(Math.abs(J.upper_armL.x) + 0.08), J.upper_armL.y + 0.065, J.upper_armL.z); sl.rotation.x = -Math.PI / 2; sl.rotation.z = Math.PI; this.attach(sl, 'upper_armR'); }
    const hipY = J.hips.y; const holM = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.55 });
    // drop-leg holster flush on the outside of the right thigh (rigid on the thigh bone), with a leg strap
    { const th = J.thighR; const hg = new THREE.Group(); const body = new THREE.Mesh(new RoundedBoxGeometry(0.035, 0.18, 0.1, 3, 0.012), holM); hg.add(body); const hood = new THREE.Mesh(new RoundedBoxGeometry(0.04, 0.04, 0.105, 2, 0.01), holM); hood.position.y = 0.08; hg.add(hood);
      hg.position.set(th.x - (window.HX ?? 0.118), th.y - 0.14, th.z + 0.005); hg.rotation.z = -0.05; this.attach(hg, 'thighR'); this.holster = hg; }
    this.model.rotation.y = 0; this.root.rotation.y = saveR;
    this.restartActions();
  }
  dressSurvivor(n) {
    this.clearGear(); this.clearBody(); const i = n % 3;
    const tones = [SKIN_MUL[3], SKIN_MUL[1], SKIN_MUL[4]];
    this.bodyBase(tones[i]);
    const jeans = texMat('acg_jeans', [0xb0b4c0, 0x9aa0a8, 0x6a6f78][i], { rep: 16, key: 'jeans' + i });
    const shoe = texMat('acg_leather', [0x4a3a2e, 0x24211e, 0x3a3a3c][i], { rep: 6, rough: 0.55, key: 'shoe' + i });
    if (i === 0) { this.shell('jeans', jeans); this.shell('sneakers', shoe); this.shell('hoodie', texMat('acg_cordura', 0x7a9a86, { rep: 26, rough: 1, ns: 0.3, key: 'coat' })); }
    if (i === 1) { this.shell('pants', texMat('acg_cordura', 0x3a3f46, { rep: 8, key: 'work' })); this.shell('boots', shoe); this.shell('hoodie', texMat('acg_cloth', 0x4a5e80, { rep: 24, key: 'hood1' }));
      const hv = new THREE.MeshStandardMaterial({ color: 0xd0c020, roughness: 0.6, emissive: 0x262200 }); this.shell('vest', hv); }
    if (i === 2) { this.shell('jeans', jeans); this.shell('sneakers', shoe); this.shell('tshirt', texMat('acg_cloth', 0xb8a47c, { rep: 24, key: 'tee' })); }
    const hairs = [['hair_long', 'eyebrows_female'], ['hair_simpleparted', null], ['hair_buzzed', 'hair_beard']][i];
    for (const id of hairs) { if (!id) continue; const src = hairGeo(id); if (!src) continue; const m = src.clone(); m.material = src.material.clone(); m.material.alphaTest = 0.45; m.material.transparent = false; m.material.side = THREE.DoubleSide; m.material.color = new THREE.Color([0x3a2416, 0x1c140e, 0x16120e][i]);
      const g = new THREE.Group(); g.add(m); g.scale.setScalar(this.U.k); this.model.add(g); this.model.updateMatrixWorld(true); this.attach(g, 'head'); }
    this.restartActions();
  }
  dressCreature(kind) {
    const skin = new THREE.MeshStandardMaterial({ color: 0xffffff, map: CT.skinTex(kind), roughness: 0.32, metalness: 0.0, envMapIntensity: 1.5 });
    skin.map.repeat.set(2, 2);
    const dark = skin; const mats = []; for (let i = 0; i < 8; i++) mats[i] = dark; this.setMaterials(mats);
    const B = this.bones; const R = this.rest;
    // proportions: limb length via child-bone offsets (no scale = no shear), girth via geometry radial scaling
    const LEN = { crawler: { upper_arm: 1.35, forearm: 1.45, hand: 1.4, shin: 1.25, thigh: 1.1, spine002: 1.15, neck: 1.6, head: 1.2 }, lurker: { upper_arm: 1.25, forearm: 1.35, hand: 1.3, neck: 1.4 }, brute: { upper_arm: 1.05, forearm: 1.15, neck: 0.6 }, stalker: { upper_arm: 1.3, forearm: 1.5, hand: 1.5, shin: 1.3, thigh: 1.2, spine002: 1.2, neck: 1.7, head: 1.1 } }[kind] || {};
    const GIRTH = { crawler: { arm: 0.55, leg: 0.62, torso: 0.72, hips: 0.75, head: 0.9, neck: 0.7, hand: 0.8 }, lurker: { arm: 0.65, leg: 0.8, torso: 0.82, hips: 0.85, neck: 0.8, hand: 0.85 }, brute: { arm: 1.5, leg: 1.35, torso: 1.5, hips: 1.4, head: 0.9, neck: 1.4, hand: 1.15 }, stalker: { arm: 0.5, leg: 0.58, torso: 0.66, hips: 0.7, head: 0.85, neck: 0.6, hand: 0.75 } }[kind] || {};
    // child bone offset scaling: bone 'forearm' longer => scale position of its child (hand)
    const childOf = { upper_arm: 'forearm', forearm: 'hand', thigh: 'shin', shin: 'foot', spine002: 'spine003', neck: 'head' };
    for (const [k, f] of Object.entries(LEN)) for (const sd of ['L', 'R', '']) { const ch = childOf[k]; const bn = (ch || '') + (/(spine|neck)/.test(k) ? '' : sd); if (!ch || !B[bn] || (sd === '' && !/(spine|neck)/.test(k)) || (sd !== '' && /(spine|neck)/.test(k))) continue; B[bn].userData.p0 = B[bn].position.clone(); B[bn].userData.pk = f; }
    // girth: radial scaling of the realistic body about its bone segments (bind pose), then a wet creature skin
    if (this.realistic) {
      const geo = girthGeo(this.U, GIRTH, kind);
      const sm = new THREE.MeshPhysicalMaterial({ color: { lurker: 0x8a9488, crawler: 0x5e5850, brute: 0x7a6258, stalker: 0xa8a49a }[kind] || 0xaaaaaa, map: CT.skinTex(kind), normalMap: this.U.body.mat.normalMap || null, normalScale: new THREE.Vector2(1.6, 1.6), roughness: kind === 'brute' ? 0.62 : 0.5, clearcoat: kind === 'brute' ? 0.3 : 0.35, clearcoatRoughness: 0.35, metalness: 0 });
      sm.map.repeat.set(3, 3); this.skinMaterial = sm; addSkinned(this, geo, sm);
    }
    if (kind === 'brute') this.model.scale.setScalar(1.45);
    this.model.updateMatrixWorld(true);
    // maw with teeth, wet eyes
    const head = R['head']; const mg = new THREE.Group(); const maw = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), new THREE.MeshStandardMaterial({ color: 0x160505, roughness: 0.75 })); maw.scale.set(1, 1.5, 0.6); maw.position.set(0, -0.02, 0.1); mg.add(maw);
    const tooth = new THREE.MeshStandardMaterial({ color: 0x5e5646, roughness: 0.7 }); /* darker + rough: no white blowout under the flashlight */ for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; const t = new THREE.Mesh(new THREE.ConeGeometry(0.006, 0.03, 5), tooth); t.position.set(Math.cos(a) * 0.045, -0.02 + Math.sin(a) * 0.07, 0.125); t.rotation.z = a + Math.PI / 2; t.rotation.x = 0.4; mg.add(t); }
    const eye = new THREE.MeshStandardMaterial({ color: 0x9a9480, roughness: 0.15, metalness: 0.0 }); for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), eye); e.position.set(sx * 0.04, 0.06, 0.1); mg.add(e); }
    mg.position.set(head.x, head.y + 0.1, head.z); this.attach(mg, 'head'); this.maw = maw;
    if (kind === 'brute') { // (loose tumour spheres removed: they read as floating clay blobs)
    } // (open tube skirt removed: it read as a floating cylinder)
    if (kind === 'crawler') { for (let i = 0; i < 6; i++) { const rib = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.008, 5, 16, Math.PI), skin); rib.position.set(0, (R['spine002']?.y ?? 1.25) - 0.1 + i * 0.04, 0.02); rib.rotation.set(Math.PI / 2, 0, 0); this.attach(rib, 'spine002'); } }
    this.restartActions();
  }
  // ---------------- animation ----------------
  restartActions() { this.mixer.stopAllAction(); this.actions = {}; this.cur = null; this.curArms = null; this.fixBones(); }
  fixBones() { for (const b of Object.values(this.bones)) if (b.userData.pk) b.position.copy(b.userData.p0).multiplyScalar(b.userData.pk); }
  action(name, part = 'full') { const k = name + '|' + part; if (this.actions[k]) return this.actions[k]; const c = part === 'full' ? clip(name) : subClip(name, part); if (!c) return null; const a = this.mixer.clipAction(c); this.actions[k] = a; return a; }
  play(name, { fade = 0.25, part = 'full', once = false, speed = 1, layer = 'base' } = {}) {
    const slot = layer === 'arms' ? 'curArms' : 'cur'; const a = this.action(name, part); if (!a) return;
    a.timeScale = speed; if (this[slot] === a) return a;
    a.reset(); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat); a.clampWhenFinished = once; a.enabled = true; a.setEffectiveWeight(1); a.play();
    if (this[slot]) this[slot].crossFadeTo(a, fade, false); this[slot] = a; return a;
  }
  stopArms(fade = 0.2) { if (this.curArms) { this.curArms.fadeOut(fade); this.curArms = null; } }
  update(dt) { this.mixer.update(dt); this.fixBones(); }
  // ---------------- hand posing ----------------
  // place a hand so its palm centre sits at `palm`, metacarpals along Y, palm normal N (world), then curl fingers
  poseHand(sd, palm, Y, N, curl, pole) {
    const B = this.bones, ax = this.handAxis[sd]; if (!ax) return; const hand = B['hand' + sd];
    const Yn = Y.clone().normalize(); const Nn = N.clone().addScaledVector(Yn, -N.dot(Yn)).normalize();
    const wrist = palm.clone().addScaledVector(Yn, -0.072).addScaledVector(Nn, -0.024);
    this.twoBone(B['upper_arm' + sd], B['forearm' + sd], hand, wrist, pole);
    _m1.makeBasis(ax.y, ax.n, _v1.crossVectors(ax.y, ax.n)); _m2.makeBasis(Yn, Nn, _v2.crossVectors(Yn, Nn));
    _q1.setFromRotationMatrix(_m2).multiply(_q2.setFromRotationMatrix(_m1).invert());
    hand.parent.updateWorldMatrix(true, false); hand.parent.getWorldQuaternion(_q3).invert(); hand.quaternion.copy(_q3.multiply(_q1)); hand.updateMatrixWorld(true);
    if (curl) this.curlFingers(sd, Nn, curl);
  }
  // place a hand so that a given knuckle bone (e.g. 'f_middle01') lands exactly on `target`, with metacarpals along Y
  // and palm normal N (world). Uses the hand's own bind-space knuckle offset, so the grip is defined by real joints.
  // palm point (poseHand convention) that puts knuckle `ref` on `target`
  knucklePalm(sd, ref, target, Y, N) {
    const B = this.bones, ax = this.handAxis[sd]; const hand = B['hand' + sd], rb = B[ref + sd]; this.knOff = this.knOff || {}; const key = ref + sd;
    if (!this.knOff[key]) { hand.updateWorldMatrix(true, true); const l = rb.getWorldPosition(new THREE.Vector3()).sub(hand.getWorldPosition(new THREE.Vector3())).applyQuaternion(hand.getWorldQuaternion(new THREE.Quaternion()).invert()); const w = new THREE.Vector3().crossVectors(ax.y, ax.n); this.knOff[key] = [l.dot(ax.y), l.dot(ax.n), l.dot(w)]; }
    const o = this.knOff[key]; const Yn = Y.clone().normalize(); const Nn = N.clone().addScaledVector(Yn, -N.dot(Yn)).normalize(); const Wn = new THREE.Vector3().crossVectors(Yn, Nn);
    return target.clone().addScaledVector(Yn, 0.072 - o[0]).addScaledVector(Nn, 0.024 - o[1]).addScaledVector(Wn, -o[2]);
  }
  handAt(sd, ref, target, Y, N, curl, pole) {
    const B = this.bones, ax = this.handAxis[sd]; if (!ax) return; const hand = B['hand' + sd], rb = B[ref + sd]; if (!rb) return;
    this.knOff = this.knOff || {}; const key = ref + sd;
    if (!this.knOff[key]) { hand.updateWorldMatrix(true, true); const l = rb.getWorldPosition(new THREE.Vector3()).sub(hand.getWorldPosition(new THREE.Vector3())).applyQuaternion(hand.getWorldQuaternion(new THREE.Quaternion()).invert()); const w = new THREE.Vector3().crossVectors(ax.y, ax.n); this.knOff[key] = [l.dot(ax.y), l.dot(ax.n), l.dot(w)]; }
    const o = this.knOff[key]; const Yn = Y.clone().normalize(); const Nn = N.clone().addScaledVector(Yn, -N.dot(Yn)).normalize(); const Wn = new THREE.Vector3().crossVectors(Yn, Nn);
    const wrist = target.clone().addScaledVector(Yn, -o[0]).addScaledVector(Nn, -o[1]).addScaledVector(Wn, -o[2]);
    this.twoBone(B['upper_arm' + sd], B['forearm' + sd], hand, wrist, pole);
    _m1.makeBasis(ax.y, ax.n, _v1.crossVectors(ax.y, ax.n)); _m2.makeBasis(Yn, Nn, _v2.crossVectors(Yn, Nn));
    _q1.setFromRotationMatrix(_m2).multiply(_q2.setFromRotationMatrix(_m1).invert());
    hand.parent.updateWorldMatrix(true, false); hand.parent.getWorldQuaternion(_q3).invert(); hand.quaternion.copy(_q3.multiply(_q1)); hand.updateMatrixWorld(true);
    // twoBone may fall short of the wrist target: shift nothing, but report the miss for debugging
    this.handMiss = hand.getWorldPosition(new THREE.Vector3()).distanceTo(wrist);
    if (curl) this.curlFingers(sd, Nn, curl);
  }
  curlFingers(sd, N, c) {
    const B = this.bones;
    for (const [f, key] of [['f_index', 'i'], ['f_middle', 'm'], ['f_ring', 'r'], ['f_pinky', 'p'], ['thumb', 't']]) {
      const ang = c[key] || c.m || [0, 0, 0];
      for (let j = 1; j <= 3; j++) { const b = B[f + '0' + j + sd]; if (!b) continue; if (b.userData.q0) b.quaternion.copy(b.userData.q0); b.updateMatrixWorld(true);
        const ch = b.children.find((x) => x.isBone); const d = (ch ? ch.position.clone() : b.position.clone()).normalize().applyQuaternion(b.getWorldQuaternion(_q1)); 
        if (j === 1 && c.aim && c.aim[key]) { const av = c.aim[key]; const ad = av.pt ? av.pt.clone().sub(b.getWorldPosition(_v2)) : av.clone(); _q2.setFromUnitVectors(d, ad.normalize()); const wq0 = _q2.multiply(b.getWorldQuaternion(_q1)); b.parent.getWorldQuaternion(_q3).invert(); b.quaternion.copy(_q3.multiply(wq0)); b.updateMatrixWorld(true); continue; }
        const nn = key === 't' ? this.handDirW(sd) : N; const axis = _v3.crossVectors(d, nn); if (axis.lengthSq() < 1e-6) continue; axis.normalize();
        _q2.setFromAxisAngle(axis, (ang[j - 1] || 0) * Math.PI / 180); const wq = _q2.multiply(b.getWorldQuaternion(_q1)); b.parent.getWorldQuaternion(_q3).invert(); b.quaternion.copy(_q3.multiply(wq)); b.updateMatrixWorld(true); }
    }
  }
  handDirW(sd) { const hb = this.bones['hand' + sd]; return this.handAxis[sd].y.clone().applyQuaternion(hb.getWorldQuaternion(new THREE.Quaternion())); }
  // ---------------- IK helpers ----------------
  aimBone(bone, target, axis = AXY) {
    bone.updateWorldMatrix(true, false); const bp = _v1.setFromMatrixPosition(bone.matrixWorld);
    const want = _v2.subVectors(target, bp); if (want.lengthSq() < 1e-8) return; want.normalize();
    bone.matrixWorld.decompose(_v3, _q1, _v4); const cur = _v3.copy(axis).applyQuaternion(_q1).normalize();
    _q2.setFromUnitVectors(cur, want); _q1.premultiply(_q2);
    bone.parent.updateWorldMatrix(true, false); bone.parent.matrixWorld.decompose(_v4, _q3, _v5); _q3.invert(); bone.quaternion.copy(_q3.multiply(_q1)); bone.updateMatrixWorld(true);
  }
  twoBone(upper, lower, hand, target, pole) {
    upper.updateWorldMatrix(true, true); const S = new THREE.Vector3().setFromMatrixPosition(upper.matrixWorld); const Ep = new THREE.Vector3().setFromMatrixPosition(lower.matrixWorld); const Hp = new THREE.Vector3().setFromMatrixPosition(hand.matrixWorld);
    const a = S.distanceTo(Ep), b = Ep.distanceTo(Hp); const toT = new THREE.Vector3().subVectors(target, S); let d = toT.length(); const dir = toT.clone().normalize(); d = Math.min(Math.max(d, Math.abs(a - b) + 0.01), a + b - 0.002);
    const cosA = (a * a + d * d - b * b) / (2 * a * d); const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
    const pd = new THREE.Vector3().subVectors(pole, S); pd.sub(dir.clone().multiplyScalar(pd.dot(dir))).normalize();
    const E = S.clone().addScaledVector(dir, a * cosA).addScaledVector(pd, a * sinA);
    this.aimBone(upper, E, lower.position.clone().normalize()); this.aimBone(lower, S.clone().addScaledVector(dir, d), hand.position.clone().normalize());
  }
  bonePos(name, out = new THREE.Vector3()) { const b = this.bones[name]; b.updateWorldMatrix(true, false); return out.setFromMatrixPosition(b.matrixWorld); }
}
const AXY = new THREE.Vector3(0, 1, 0); const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _v4 = new THREE.Vector3(), _v5 = new THREE.Vector3(); const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(); const _m1 = new THREE.Matrix4(), _m2 = new THREE.Matrix4();

// ---------- realistic gear helpers ----------
// ---------- GP-5 pull-on rubber hood (Poly Haven "Old Gas Mask", CC0, via MyChief) refit as clean black rubber ----------
let _gpMats = null;
function gpMats() { if (_gpMats) return _gpMats; let src = null; A.models.mc_mask.scene.traverse((o) => { if (o.isMesh && /hood/.test(o.name)) src = o.material; });
  const img = src.map.image; const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, c.width, c.height); const p = d.data;
  // de-rust: keep only the luminance detail (moulding, wear), squeezed into a dark rubber range, faint cool tint
  for (let i = 0; i < p.length; i += 4) { const l = (0.3 * p[i] + 0.55 * p[i + 1] + 0.15 * p[i + 2]) / 255; const v = 17 + 30 * Math.pow(l, 0.8); p[i] = v; p[i + 1] = v * 1.01; p[i + 2] = v * 1.04; }
  x.putImageData(d, 0, 0); const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.flipY = false; map.anisotropy = 4;
  const rub = new THREE.MeshPhysicalMaterial({ map: window.GPMAP ? map : null, color: window.GPMAP ? 0xffffff : 0x232426, normalMap: window.GPNOR ? src.normalMap : null, normalScale: new THREE.Vector2(1.2, 1.2), roughness: 0.78, metalness: 0, sheen: 0.3, sheenRoughness: 0.6, sheenColor: new THREE.Color(0x2a2a2a) });
  const rim = new THREE.MeshStandardMaterial({ color: 0x1b1c1d, roughness: 0.38, metalness: 0.85, normalMap: src.normalMap });
  _gpMats = { rub, rim }; return _gpMats; }
function buildGP(U, L) { const J = U.J; const M = gpMats(); const root = new THREE.Group(); const src = A.models.mc_mask.scene.clone(true); root.add(src);
  const fcol = new THREE.Color((CHAR_OPTIONS.filter.find((f) => f[0] === L.filter) || [0, 0, '#3a4030'])[2]);
  const lensC = [[0.205, 0.542, 0.036], [0.205, 0.64, 0.034]];
  src.traverse((o) => { if (!o.isMesh) return;
    if (/harness/.test(o.name)) { o.visible = !!window.GPHARN; return; }
    if (/canister/.test(o.name)) { o.material = o.material.clone(); o.material.color.copy(fcol).multiplyScalar(1.4).addScalar(0.035); o.material.roughness = 0.55; return; }
    if (/hood/.test(o.name)) { o.material = M.rub; o.userData.gpHood = true; } });
  // eyepieces: dark reflective glass discs in metal clamp rings, seated in the moulded eye openings
  for (const sx of [-1, 1]) { const g = new THREE.Group(); const R0 = window.GPLR ?? 0.025;
    const glass = new THREE.Mesh(new THREE.SphereGeometry(R0 / Math.sin(0.5), 32, 6, 0, Math.PI * 2, 0, 0.5), glassMat()); glass.rotation.x = Math.PI / 2; glass.position.z = -R0 / Math.tan(0.5); g.add(glass);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(R0 + 0.002, 0.0032, 10, 40), M.rim); ring.position.z = -0.001; g.add(ring);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(R0 + 0.0055, 0.0022, 8, 40), M.rim); ring2.position.z = -0.004; g.add(ring2);
    g.position.set(sx * (window.GPLX ?? 0.042), window.GPLY ?? 0.008, window.GPLZ ?? 0.106); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(sx * (window.GPLN ?? 0.36), 0.06, 0.93).normalize()); src.add(g); }
  // voicemitter (speech diaphragm) housing sleeved over the moulded mouth port at the chin, grille facing down/forward
  { const v = new THREE.Group(); const dk = new THREE.MeshStandardMaterial({ color: 0x141516, roughness: 0.5, metalness: 0.3 });
    // short housing: most of its depth is sunk into the mouth port, only the grille face and a thin rubber collar stand proud
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.0205, 0.0215, 0.03, 32), dk); body.rotation.x = Math.PI / 2; body.position.z = -0.011; v.add(body);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.0215, 0.0035, 10, 36), M.rub); collar.position.z = -0.004; v.add(collar);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.0195, 0.0016, 8, 32), M.rim); lip.position.z = 0.0035; v.add(lip);
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.0188, 32), M.rim); face.position.z = 0.0038; v.add(face);
    for (let i = -3; i <= 3; i++) { const w = 2 * Math.sqrt(Math.max(0, 0.016 ** 2 - (i * 0.0042) ** 2)); const sl = new THREE.Mesh(new THREE.BoxGeometry(w, 0.0017, 0.0015), new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.9 })); sl.position.set(0, i * 0.0042, 0.0042); v.add(sl); }
    v.position.set(0, window.GPMY ?? -0.209, window.GPMZ ?? 0.141); v.rotation.x = window.GPMR ?? 1.3; src.add(v); }
  root.updateMatrixWorld(true);
  // fit: scale the hood so it encloses the head (with the balaclava) and sits on the neck
  const hb = new THREE.Box3(); src.traverse((o) => { if (o.isMesh && /hood/.test(o.name)) hb.expandByObject(o); });
  const P = U.body.geo.attributes.position, D = U.body.dom; const head = new THREE.Box3(); for (let i = 0; i < P.count; i++) if (/Head/.test(D[i])) head.expandByPoint(new THREE.Vector3(P.getX(i), P.getY(i), P.getZ(i)));
  const hs = head.getSize(new THREE.Vector3()), ms = hb.getSize(new THREE.Vector3());
  const k = window.GPK ?? 1.0; const sx = (hs.x + 0.022) / ms.x * k, sz = (hs.z + 0.03) / ms.z * k; const sy = (window.GPSY ?? 1.0) * Math.max(sx, sz);
  root.scale.set(sx, sy, sz);
  const hc = hb.getCenter(new THREE.Vector3()); const top = head.max.y + 0.011;
  root.position.set(head.getCenter(new THREE.Vector3()).x - hc.x * sx, top - hb.max.y * sy + (window.GPY ?? 0), (head.max.z + head.min.z) / 2 + (window.GPZ ?? 0.006) - hc.z * sz);
  const hcen = head.getCenter(new THREE.Vector3()); root.userData.fit = { hs: hs.toArray(), ms: ms.toArray(), sx, sy, sz, hcx: hcen.x, hcz: (head.max.z + head.min.z) / 2, lensTop: root.position.y + ((window.GPLY ?? 0.008) + (window.GPLR ?? 0.025)) * sy };
  // filter canister moved to the LEFT cheek port (M50/GP side mount): screws into a port boss, points out, down and slightly back
  { let cn = null; src.traverse((o) => { if (/canister/.test(o.name)) cn = o; }); if (cn) { const bb = new THREE.Box3().setFromObject(cn); const top = new THREE.Vector3((bb.min.x + bb.max.x) / 2, bb.max.y, (bb.min.z + bb.max.z) / 2);
    const P = new THREE.Vector3(...(window.CANP || [0.064, -0.048, 0.062])); const out = new THREE.Vector3(...(window.CAND || [0.9, -0.26, -0.2])).normalize();
    const G = new THREE.Group(); G.position.copy(P); G.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), out.clone().negate()); src.add(G);
    cn.parent.remove(cn); const ks = window.CANK ?? 0.72; const cg = new THREE.Group(); cg.scale.set(1, ks, 1); cn.position.sub(top); cg.add(cn); G.add(cg);
    const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.016, 28), new THREE.MeshStandardMaterial({ color: 0x18191a, roughness: 0.55, metalness: 0.2 })); boss.position.y = 0.004; G.add(boss);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0225, 0.0025, 8, 28), M.rim); ring.rotation.x = Math.PI / 2; ring.position.y = -0.004; G.add(ring); } }
  return root; }

let _glass = null;
function glassMat() { if (_glass) return _glass; _glass = new THREE.MeshPhysicalMaterial({ color: 0x05080a, roughness: 0.02, metalness: 0.0, clearcoat: 1, clearcoatRoughness: 0.02, reflectivity: 1, ior: 1.6, specularIntensity: 1, envMapIntensity: 1.0 });
  try { if (R.renderer) { const pm = new THREE.PMREMGenerator(R.renderer); _glass.envMap = pm.fromScene(new RoomEnvironment(), 0.03).texture; _glass.envMapIntensity = 0.45; pm.dispose(); } } catch (e) {}
  return _glass; }
function surfR(U, rg, y, a) { const P = U.body.geo.attributes.position, D = U.body.dom; let best = 0;
  for (let i = 0; i < P.count; i++) { if (!/Head|neck/.test(D[i])) continue; if (Math.abs(P.getY(i) - y) > 0.018) continue; const dx = P.getX(i) - rg.cx, dz = P.getZ(i) - rg.cz; const b = Math.atan2(dx, dz); let d = Math.abs(b - a) % (Math.PI * 2); if (d > Math.PI) d = Math.PI * 2 - d; if (d > 0.22) continue; best = Math.max(best, Math.hypot(dx, dz) * Math.cos(d)); }
  return best || Math.max(rg.rx, rg.rz); }
function headRing(U, y) { const P = U.body.geo.attributes.position, D = U.body.dom; let xmin = 1e9, xmax = -1e9, zmin = 1e9, zmax = -1e9;
  for (let i = 0; i < P.count; i++) { if (!/Head|neck/.test(D[i])) continue; if (Math.abs(P.getY(i) - y) > 0.012) continue; const x = P.getX(i), z = P.getZ(i); if (Math.abs(x) > 0.13) continue; xmin = Math.min(xmin, x); xmax = Math.max(xmax, x); zmin = Math.min(zmin, z); zmax = Math.max(zmax, z); }
  if (xmin > xmax) return { cx: 0, cz: U.J.head.z, rx: 0.08, rz: 0.095 }; return { cx: (xmin + xmax) / 2, cz: (zmin + zmax) / 2, rx: (xmax - xmin) / 2, rz: (zmax - zmin) / 2 }; }
function buildCollar(U, mat) { const J = U.J; const y0 = J.neck.y - 0.03; const rg = headRing(U, J.neck.y + 0.005); const pts = [];
  const prof = [[1.5, -0.035], [1.42, -0.02], [1.3, 0.0], [1.22, 0.02], [1.19, 0.034], [1.21, 0.04], [1.26, 0.036], [1.32, 0.02], [1.4, -0.0], [1.48, -0.03]];
  for (const [k, y] of prof) pts.push(new THREE.Vector2(k, y)); const g = new THREE.LatheGeometry(pts, 40); const P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { P.setX(i, P.getX(i) * rg.rx + rg.cx); P.setZ(i, P.getZ(i) * rg.rz + rg.cz); P.setY(i, P.getY(i) + y0 + 0.02); } g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); return m; }
function buildKneeCap(U, sd) { const J = U.J; const K = J['shin' + sd]; const g = new THREE.Group();
  const prof = [[0, 0.021], [0.016, 0.02], [0.03, 0.016], [0.041, 0.009], [0.046, 0.0], [0.045, -0.004], [0.036, -0.006], [0.02, -0.004], [0, -0.003]].map(([r, y]) => new THREE.Vector2(r, y));
  const cg = new THREE.LatheGeometry(prof, 36); cg.rotateX(Math.PI / 2); cg.scale(1, 1.45, 1); const cap = new THREE.Mesh(cg, new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.48, metalness: 0.05, side: THREE.DoubleSide }));
  const foam = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.15, 0.02, 3, 0.009), texMat('acg_cloth', 0x1c1d1b, { rep: 8, key: 'foam' })); foam.position.z = -0.012;
  g.add(foam, cap);
  g.position.set(K.x, K.y + 0.005, K.z + 0.083); g.rotation.x = -0.06; return g; }
function buildHelmet(U, ey) {
  const top = (() => { const P = U.body.geo.attributes.position; let m = -1e9; for (let i = 0; i < P.count; i++) m = Math.max(m, P.getY(i)); return m; })();
  const rg = headRing(U, ey + 0.035); const cy0 = ey + 0.03; const RX = rg.rx + 0.026, RZ = rg.rz + 0.024, RY = top - cy0 + 0.026, T = 0.011;
  const W = 56, H = 22; const cut = (a) => { const A = Math.abs(a); const sm = (e0, e1, x) => { const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
    return 0.34 + (0.03 - 0.34) * sm(0.55, 1.05, A) + (-0.42 - 0.03) * sm(2.0, 2.6, A); };
  const mk = (rx, ry, rz) => { const g = new THREE.SphereGeometry(1, W, H, 0, Math.PI * 2, 0, Math.PI * 0.66); const P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { let x = P.getX(i), y = P.getY(i), z = P.getZ(i); const a = Math.atan2(x, z); const c = cut(a); if (y < c) { const r = Math.sqrt(Math.max(0, 1 - c * c)); const h = Math.hypot(x, z) || 1; x = x / h * r; z = z / h * r; y = c; }
      // FAST shell: flatter sides, slight brow flare
      const flare = 1 + 0.04 * Math.max(0, z) * Math.max(0, 0.4 - y); P.setXYZ(i, x * rx * flare, y * ry, z * rz * flare); }
    return g; };
  const outer = mk(RX + T, RY + T, RZ + T), inner = mk(RX, RY, RZ); const ip = inner.index.array; for (let i = 0; i < ip.length; i += 3) { const t = ip[i]; ip[i] = ip[i + 1]; ip[i + 1] = t; } outer.computeVertexNormals(); inner.computeVertexNormals();
  // edge band joining outer and inner bottom rows -> closed solid shell
  const op = outer.attributes.position, inn = inner.attributes.position; const row = H * (W + 1); const pos = [], idx = [];
  for (let c = 0; c <= W; c++) { const i = row + c; pos.push(op.getX(i), op.getY(i), op.getZ(i), inn.getX(i), inn.getY(i), inn.getZ(i)); }
  for (let c = 0; c < W; c++) { const a = c * 2, b = a + 1, d = a + 2, e = a + 3; idx.push(a, d, b, b, d, e); }
  const edge = new THREE.BufferGeometry(); edge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); edge.setIndex(idx); edge.computeVertexNormals();
  const paint = texMat('acg_rubber', 0x6f7d58, { rep: 5, rough: 0.95, ns: 1.0, key: 'helmet' }); const trim = texMat('acg_rubber', 0x161616, { rep: 20, rough: 0.8, key: 'trim' });
  const dark = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.55, metalness: 0.25 }); const web = texMat('acg_cloth', 0x24251f, { rep: 30, ns: 1.2, key: 'web' });
  const hg = new THREE.Group(); const o = new THREE.Mesh(outer, paint), ii = new THREE.Mesh(inner, texMat('acg_cloth', 0x2a2b26, { rep: 10, key: 'helin' })), ed = new THREE.Mesh(edge, trim); hg.add(o, ii, ed);
  const S = (a, y) => { const c = Math.max(y, cut(a) + 0.02); const r = Math.sqrt(Math.max(0, 1 - c * c)); return new THREE.Vector3(Math.sin(a) * r * (RX + T), c * (RY + T), Math.cos(a) * r * (RZ + T)); };
  // ARC side rails following the cut line
  for (const sx of [-1, 1]) { const pts = []; for (let i = 0; i <= 10; i++) { const a = sx * (1.2 + i * 0.105); const p = S(a, cut(a) + 0.12); p.multiplyScalar(1.03); pts.push(p); }
    const rail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.0065, 4, false), dark); rail.geometry.scale(1, 1.5, 1); hg.add(rail);
    for (let i = 0; i < 3; i++) { const p = pts[2 + i * 3]; const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.004, 8), new THREE.MeshStandardMaterial({ color: 0x3a3a3a, metalness: 0.9, roughness: 0.3 })); sc.position.copy(p).multiplyScalar(1.03); sc.lookAt(p.clone().multiplyScalar(2)); sc.rotateX(Math.PI / 2); hg.add(sc); } }
  // NVG shroud on the brow
  { const p = S(0, 0.5); const sh = new THREE.Mesh(new RoundedBoxGeometry(0.055, 0.04, 0.012, 3, 0.005), dark); sh.position.copy(p).multiplyScalar(1.02); sh.lookAt(p.clone().multiplyScalar(3)); hg.add(sh); const sl = new THREE.Mesh(new RoundedBoxGeometry(0.024, 0.016, 0.008, 2, 0.003), new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.5 })); sl.position.copy(p).multiplyScalar(1.06); sl.lookAt(p.clone().multiplyScalar(3)); hg.add(sl); }
  // loop-velcro panels
  for (const [a, y, w, h] of [[0, 0.82, 0.08, 0.05], [Math.PI, 0.55, 0.09, 0.05], [-1.6, 0.62, 0.06, 0.04], [1.6, 0.62, 0.06, 0.04]]) { const p = S(a, y); const v = new THREE.Mesh(new RoundedBoxGeometry(w, h, 0.003, 2, 0.0012), web); v.position.copy(p).multiplyScalar(1.004); v.lookAt(p.clone().multiplyScalar(3)); hg.add(v); }
  // retention: chinstrap Y-yokes in front of / behind the ear, meeting under the chin over the mask
  const J = U.J; const chin = new THREE.Vector3(0, J.head.y + 0.002, J.head.z + 0.072);
  for (const sx of [-1, 1]) { const f0 = S(sx * 1.32, -1).setY(cut(1.32) * (RY + T) - 0.004), b0 = S(sx * 2.15, -1).setY(cut(2.15) * (RY + T) + 0.0); f0.multiplyScalar(0.985); b0.multiplyScalar(0.985);
    const jn = new THREE.Vector3(sx * (RX - 0.006), J.head.y + 0.045 - cy0, rg.cz - 0.012);
    for (const st of [f0, b0]) { const c = new THREE.CatmullRomCurve3([st, st.clone().lerp(jn, 0.5).multiplyScalar(1.01), jn]); hg.add(new THREE.Mesh(new THREE.TubeGeometry(c, 12, 0.0045, 5), web)); }
    const bk = new THREE.Mesh(new RoundedBoxGeometry(0.012, 0.016, 0.008, 2, 0.003), dark); bk.position.copy(jn); bk.position.x += sx * 0.003; hg.add(bk);
    const cc = new THREE.CatmullRomCurve3([jn, new THREE.Vector3(sx * (RX - 0.012), chin.y - cy0 + 0.02, chin.z - 0.03), new THREE.Vector3(sx * 0.03, chin.y - cy0 - 0.008, chin.z - 0.012), new THREE.Vector3(0, chin.y - cy0 - 0.012, chin.z - 0.006)]); hg.add(new THREE.Mesh(new THREE.TubeGeometry(cc, 16, 0.0048, 5), web)); }
  // interior pads visible at the edge
  for (const a of [0.2, -0.2, 1.4, -1.4, 2.8]) { const p = S(a, cut(a) + 0.12).multiplyScalar(0.9); const pd = new THREE.Mesh(new RoundedBoxGeometry(0.035, 0.03, 0.012, 2, 0.005), texMat('acg_cloth', 0x2b2b28, { rep: 6, key: 'pad2' })); pd.position.copy(p); pd.lookAt(new THREE.Vector3(0, p.y, 0)); hg.add(pd); }
  hg.position.set(rg.cx, cy0, rg.cz); hg.updateMatrixWorld(true); const out = new THREE.Group(); for (const c of [...hg.children]) { c.applyMatrix4(hg.matrix); out.add(c); } return out; }
