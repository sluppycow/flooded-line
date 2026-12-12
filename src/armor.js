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
const HY = +(globalThis.HELMY ?? 0.085);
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
    // v12b: black knit balaclava (head + neck) under a sleek high-cut angular ballistic helmet (FAST-style) with side rails, front shroud and a quad-tube NVG on a flip mount
    // no gas mask with this cosmetic: hide every head/neck-attached part and any skinned mask/hood shell above the collar
    for (const gp of h.gearParts) { let p = gp.parent; while (p && p !== B.head && p !== B.neck && p !== h.model) p = p.parent; if (p === B.head || p === B.neck) gp.visible = false; }
    for (const m of h.bodyMeshes || []) { if (m.material === h.skinMaterial) continue; const gb = m.geometry.boundingBox || (m.geometry.computeBoundingBox(), m.geometry.boundingBox); if (gb.min.y > 1.35) m.visible = false; }
    const hp = P('head'); const g = new THREE.Group(); const HC = V(0, HY, 0.012 * fz);
    const knit = new THREE.MeshStandardMaterial({ color: 0x0c0d0f, roughness: 0.93, metalness: 0.0 });
    const bal = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), knit); bal.scale.set(0.094, 0.122, 0.108); bal.position.copy(HC).add(V(0, -0.006, 0.004)); g.add(bal);
    const jaw = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), knit); jaw.scale.set(0.078, 0.07, 0.085); jaw.position.copy(HC).add(V(0, -0.075, 0.022 * fz)); g.add(jaw);
    const neckM = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.072, 0.13, 20), knit); neckM.position.copy(HC).add(V(0, -0.14, -0.01)); g.add(neckM);
    // shell: faceted dome (low segment sphere, flat shaded) cut high over the ears
        const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI * 0.47), mm.plate); shell.scale.set(0.118, 0.125, 0.133); shell.position.copy(HC).add(V(0, 0.012, -0.006)); g.add(shell);
    const ridge = cb(0.03, 0.012, 0.2, mm.plate, 0.005); ridge.position.copy(HC).add(V(0, 0.124, -0.01)); g.add(ridge);
    for (const sd of [-1, 1]) {
      const rail = cb(0.012, 0.022, 0.15, mm.under, 0.004); rail.position.copy(HC).add(V(sd * 0.111, 0.025, -0.012)); g.add(rail);
      for (let i = 0; i < 4; i++) { const sl = cb(0.004, 0.006, 0.014, mm.seam, 0.001); sl.position.copy(rail.position).add(V(sd * 0.007, 0, -0.05 + i * 0.033)); g.add(sl); }
      const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.038, 0.03, 8), mm.under); ear.rotation.z = Math.PI / 2; ear.position.copy(HC).add(V(sd * 0.112, -0.035, -0.004)); g.add(ear); // comms ear cup
    }
    const back = cb(0.11, 0.035, 0.03, mm.under, 0.006); back.position.copy(HC).add(V(0, 0.0, -0.128 * fz)); back.rotation.x = 0.3; g.add(back); // counterweight / battery pack
    const shroud = cb(0.05, 0.034, 0.016, mm.under, 0.004); shroud.position.copy(HC).add(V(0, 0.062, 0.113 * fz)); shroud.rotation.x = -0.45; g.add(shroud);
    const arm = cb(0.028, 0.05, 0.02, mm.plate, 0.005); arm.position.copy(HC).add(V(0, 0.04, 0.142 * fz)); g.add(arm);
    // quad tube NVG (outer tubes canted outwards like a panoramic set)
    const bridge = cb(0.13, 0.03, 0.035, mm.plate, 0.008); bridge.position.copy(HC).add(V(0, 0.012, 0.15 * fz)); g.add(bridge); const ey = HC.y + 0.0;
    for (const [x, rot] of [[-0.052, -0.16], [-0.018, 0], [0.018, 0], [0.052, 0.16]]) { const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.0145, 0.0155, 0.05, 10), mm.plate); tube.rotation.x = Math.PI / 2; tube.rotation.z = 0; const tg = new THREE.Group(); tg.position.set(x, ey - (Math.abs(x) > 0.04 ? 0.006 : 0), 0.172 * fz); tg.rotation.y = rot; tg.add(tube);
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.0165, 0.0165, 0.006, 10), mm.under); ring.rotation.x = Math.PI / 2; ring.position.z = 0.025; tg.add(ring);
      const ln = new THREE.Mesh(new THREE.CircleGeometry(0.0118, 12), mm.lens); ln.position.z = 0.0262; tg.add(ln); g.add(tg); }
    const led = cb(0.008, 0.004, 0.004, mm.glint, 0.001); led.position.copy(HC).add(V(0.06, 0.03, 0.17 * fz)); g.add(led); h.nvgLed = led;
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
  if (has('boots')) {
    // v12b: the real boot mesh (skinned, both feet) becomes glossy black armoured leather; plates are ankle guards + toe caps hugging it
    const bm = new THREE.MeshPhysicalMaterial({ color: 0x0b0c0f, roughness: 0.22, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 2 });
    for (const m of h.bodyMeshes || []) { if (m.material === h.skinMaterial) continue; const gb = m.geometry.boundingBox || (m.geometry.computeBoundingBox(), m.geometry.boundingBox); if (gb.max.y < 0.32) m.material = bm; }
    for (const sd of ['L', 'R']) { const ft = P('foot' + sd), to = P('toe' + sd); if (!ft || !B['foot' + sd]) continue;
      const g = new THREE.Group(); for (const sx of [-1, 1]) { const gd = cb(0.016, 0.08, 0.09, mm.plate, 0.006); gd.position.set(sx * 0.058, 0, 0); g.add(gd); } const fr = cb(0.1, 0.07, 0.016, mm.plate, 0.006); fr.position.set(0, 0.005, 0.055 * fz); g.add(fr);
      put(g, ft.clone().add(V(0, 0.035, -0.005)), 'foot' + sd);
    }
  }
}
