// v12: OBSIDIAN MK-IV — angular, high-gloss black ceramic/alloy armour plates attached to the agent's skeleton.
// Built in rest pose from real bone positions so every plate follows the body. Pieces: helmet (with NVG), body, gloves, boots.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
const M = {};
function mats(matte) {
  const k = matte ? 'm' : 'g'; if (M[k]) return M[k];
  const plate = new THREE.MeshPhysicalMaterial({ color: matte ? 0x15171b : 0x0a0b0e, metalness: matte ? 0.2 : 0.55, roughness: matte ? 0.62 : 0.16, clearcoat: matte ? 0 : 1, clearcoatRoughness: 0.06, envMapIntensity: matte ? 0.6 : 2.2 });
  const under = new THREE.MeshPhysicalMaterial({ color: 0x111318, metalness: 0.35, roughness: matte ? 0.7 : 0.34, clearcoat: matte ? 0 : 0.6, clearcoatRoughness: 0.2, envMapIntensity: 1.2 });
  const seam = new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.9, metalness: 0 });
  const lens = new THREE.MeshPhysicalMaterial({ color: 0x020403, metalness: 0.2, roughness: 0.05, clearcoat: 1, emissive: 0x0bd88a, emissiveIntensity: 0.55 });
  const glint = new THREE.MeshBasicMaterial({ color: 0x38ffc0, toneMapped: false });
  return M[k] = { plate, under, seam, lens, glint };
}
// chamfered box: RoundedBox with one segment gives crisp 45-degree bevels (squarish but sleek)
const cb = (w, h, d, m, r = 0.006) => { const o = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2.2, h / 2.2, d / 2.2)), m); o.castShadow = true; o.receiveShadow = true; return o; };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const ARMOR_PIECES = ['helmet', 'body', 'gloves', 'boots'];
export function dressArmor(h, look) {
  const set = look.armor || []; if (!set.length) return; const mm = mats(look.armorFinish === 'matte'); const R = h.rest; const B = h.bones;
  const has = (p) => set.includes(p); const P = (n) => R[n] ? R[n].clone() : null;
  // plate group placed in model space, then attached to a bone (attach keeps the world transform)
  const put = (g, pos, bone) => { g.position.copy(pos); h.model.add(g); h.attach(g, bone); return g; };
  // segment plate: long axis along bone a -> b
  const seg = (a, b, w, d, frac, off, m, bone, k0 = 0.5) => { const pa = P(a), pb = P(b); if (!pa || !pb || !B[bone]) return null; const dir = pb.clone().sub(pa); const len = dir.length(); const g = new THREE.Group(); const box = cb(w, len * frac, d, m, 0.008); g.add(box);
    g.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().normalize()); const pos = pa.clone().addScaledVector(dir, k0).add(off || V(0, 0, 0)); return put(g, pos, bone); };
  const sw = P('upper_armL') && P('upper_armR') ? Math.abs(R.upper_armL.x - R.upper_armR.x) : 0.36; // shoulder width drives plate sizes
  const fz = 1; // model faces +z
  if (has('helmet') && B.head && P('head')) {
    // hide anything already on the head (cap, mask canister, straps) so nothing pokes through the shell
    for (const gp of h.gearParts) { let p = gp.parent; while (p && p !== B.head && p !== h.model) p = p.parent; if (p === B.head) gp.visible = false; }
    const hp = P('head'); const nk = P('neck') || hp.clone().add(V(0, -0.08, 0)); const hh = 0.27;
    const g = new THREE.Group(); const c = V(0, 0.075, 0.015 * fz);
    const shell = cb(0.215, hh * 0.78, 0.25, mm.plate, 0.022); shell.position.copy(c); g.add(shell);
    const crown = cb(0.17, 0.04, 0.2, mm.plate, 0.014); crown.position.set(0, c.y + hh * 0.4, 0); g.add(crown);
    const brow = cb(0.225, 0.035, 0.07, mm.plate, 0.01); brow.position.set(0, c.y + hh * 0.17, 0.11 * fz); brow.rotation.x = 0.18; g.add(brow);
    const face = cb(0.2, hh * 0.42, 0.05, mm.under, 0.012); face.position.set(0, c.y - hh * 0.12, 0.118 * fz); face.rotation.x = -0.12; g.add(face);
    const chin = cb(0.16, 0.05, 0.08, mm.plate, 0.012); chin.position.set(0, c.y - hh * 0.36, 0.1 * fz); chin.rotation.x = -0.4; g.add(chin);
    for (const sd of [-1, 1]) { const ear = cb(0.03, hh * 0.38, 0.13, mm.plate, 0.008); ear.position.set(sd * 0.118, c.y - hh * 0.02, 0.0); g.add(ear); const vent = cb(0.006, 0.05, 0.05, mm.seam, 0.002); vent.position.set(sd * 0.134, c.y - hh * 0.02, 0.0); g.add(vent);
      const cheek = cb(0.035, hh * 0.25, 0.07, mm.plate, 0.008); cheek.position.set(sd * 0.095, c.y - hh * 0.22, 0.095 * fz); cheek.rotation.y = -sd * 0.45; g.add(cheek); }
    // integrated quad-tube night vision: angular housing on a short mount, four lenses with a dim emerald glint
    const mount = cb(0.05, 0.035, 0.05, mm.under, 0.006); mount.position.set(0, c.y + hh * 0.2, 0.15 * fz); g.add(mount);
    const hous = cb(0.17, 0.05, 0.06, mm.plate, 0.01); hous.position.set(0, c.y + hh * 0.1, 0.175 * fz); g.add(hous);
    for (const x of [-0.06, -0.022, 0.022, 0.06]) { const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.045, 6), mm.plate); tube.rotation.x = Math.PI / 2; tube.position.set(x, c.y + hh * 0.1 - (Math.abs(x) > 0.04 ? 0.004 : 0), 0.212 * fz); g.add(tube);
      const ln = new THREE.Mesh(new THREE.CircleGeometry(0.0125, 6), mm.lens); ln.position.set(x, tube.position.y, 0.2352 * fz); g.add(ln); }
    const led = cb(0.008, 0.004, 0.004, mm.glint, 0.001); led.position.set(0.075, c.y + hh * 0.135, 0.205 * fz); g.add(led); h.nvgLed = led;
    put(g, hp, 'head'); h.armorHelmet = g;
  }
  // full suit: everything under the plates becomes black technical fabric (skin stays skin)
  if (has('body')) { const fab = new THREE.MeshStandardMaterial({ color: 0x0d0e11, roughness: 0.78, metalness: 0.05 }); for (const m of h.bodyMeshes || []) { if (!m.material || m.material === h.skinMaterial) continue; m.material = Array.isArray(m.material) ? m.material.map(() => fab) : fab; } }
  if (has('gloves') || has('boots')) { const gm = new THREE.MeshPhysicalMaterial({ color: 0x0b0c0f, roughness: 0.3, metalness: 0.4, clearcoat: 0.8 }); for (const m of h.bodyMeshes || []) { if (m.material === h.skinMaterial) continue; const n = (m.name || '') + (m.userData.key || ''); if ((has('gloves') && /glove/i.test(n)) || (has('boots') && /boot/i.test(n))) m.material = gm; } }
  if (has('body')) {
    const s3 = P('spine003'), s1 = P('spine001') || P('hips'), nk = P('neck');
    if (s3 && B.spine003) { const g = new THREE.Group(); const chest = cb(sw * 0.82, 0.24, 0.07, mm.plate, 0.012); chest.position.set(0, 0.02, 0.12 * fz); g.add(chest);
      const upper = cb(sw * 0.62, 0.07, 0.06, mm.plate, 0.01); upper.position.set(0, 0.155, 0.1 * fz); upper.rotation.x = -0.35; g.add(upper);
      for (const sd of [-1, 1]) { const side = cb(0.07, 0.2, 0.18, mm.plate, 0.01); side.position.set(sd * sw * 0.42, -0.01, 0.02); g.add(side); const ln = cb(0.004, 0.18, 0.004, mm.seam, 0.001); ln.position.set(sd * sw * 0.2, 0.02, 0.157 * fz); g.add(ln); }
      const back = cb(sw * 0.8, 0.28, 0.07, mm.plate, 0.012); back.position.set(0, 0.02, -0.11 * fz); g.add(back);
      const collar = cb(sw * 0.5, 0.05, 0.22, mm.under, 0.01); collar.position.set(0, 0.17, 0.0); g.add(collar);
      put(g, s3.clone(), 'spine003'); }
    if (s1 && B.spine001) { const g = new THREE.Group(); for (let i = 0; i < 3; i++) { const ab = cb(sw * (0.62 - i * 0.04), 0.06, 0.06, i % 2 ? mm.under : mm.plate, 0.008); ab.position.set(0, 0.14 - i * 0.065, 0.115 * fz); g.add(ab); } const belt = cb(sw * 0.86, 0.05, 0.26, mm.under, 0.01); belt.position.set(0, -0.06, 0); g.add(belt); put(g, s1.clone(), B.spine001 ? 'spine001' : 'hips'); }
    for (const sd of ['L', 'R']) { const sx = sd === 'L' ? 1 : -1; const ua = P('upper_arm' + sd);
      if (ua && B['upper_arm' + sd]) { const g = new THREE.Group(); const p1 = cb(0.13, 0.05, 0.15, mm.plate, 0.012); p1.position.set(sx * 0.02, 0.05, 0); p1.rotation.z = -sx * 0.45; g.add(p1); const p2 = cb(0.1, 0.04, 0.13, mm.plate, 0.01); p2.position.set(sx * 0.06, -0.0, 0); p2.rotation.z = -sx * 0.9; g.add(p2); put(g, ua, 'upper_arm' + sd); }
      seg('upper_arm' + sd, 'forearm' + sd, 0.085, 0.09, 0.55, V(0, 0, 0), mm.under, 'upper_arm' + sd);
      seg('forearm' + sd, 'hand' + sd, 0.075, 0.08, 0.72, V(0, 0, 0.01), mm.plate, 'forearm' + sd, 0.52);
      seg('thigh' + sd, 'shin' + sd, 0.13, 0.13, 0.62, V(0, 0, 0.035), mm.plate, 'thigh' + sd, 0.45);
      seg('thigh' + sd, 'shin' + sd, 0.09, 0.09, 0.2, V(0, 0, 0.07), mm.under, 'thigh' + sd, 0.95);
      seg('shin' + sd, 'foot' + sd, 0.1, 0.1, 0.7, V(0, 0, 0.04), mm.plate, 'shin' + sd, 0.5); }
  }
  if (has('gloves')) for (const sd of ['L', 'R']) { const hd = P('hand' + sd), fg = P('f_middle01' + sd) || P('f_index01' + sd);
    if (hd && B['hand' + sd]) { const dir = fg ? fg.clone().sub(hd) : V(0, -0.08, 0); const len = Math.max(0.06, dir.length() * 1.6); const g = new THREE.Group();
      const back = cb(0.085, len, 0.04, mm.plate, 0.008); g.add(back); const kn = cb(0.09, 0.022, 0.05, mm.under, 0.006); kn.position.y = len * 0.5; g.add(kn); const cuff = cb(0.08, 0.04, 0.08, mm.plate, 0.008); cuff.position.y = -len * 0.55; g.add(cuff);
      g.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().normalize()); put(g, hd.clone().addScaledVector(dir, 0.5), 'hand' + sd); } }
  if (has('boots')) for (const sd of ['L', 'R']) { const ft = P('foot' + sd), to = P('toe' + sd);
    if (ft && B['foot' + sd]) { const dir = to ? to.clone().sub(ft) : V(0, -0.02, 0.12); const len = Math.max(0.12, dir.length() * 1.5); const g = new THREE.Group();
      const shoe = cb(0.11, len, 0.1, mm.plate, 0.012); g.add(shoe); const sole = cb(0.115, len * 1.12, 0.03, mm.under, 0.006); sole.position.z = -0.055; g.add(sole); const toe = cb(0.1, 0.05, 0.08, mm.plate, 0.01); toe.position.set(0, len * 0.5, -0.01); g.add(toe);
      g.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().normalize()); put(g, ft.clone().addScaledVector(dir, 0.45), 'foot' + sd);
      const ank = cb(0.12, 0.12, 0.13, mm.plate, 0.012); put(ank, ft.clone().add(V(0, 0.04, 0)), 'foot' + sd); } }
}
