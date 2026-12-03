// Weapon definitions + models. Gun local frame: +x = barrel forward, +y = up, z = lateral.
import * as THREE from 'three';
import { A, pbr, cloneModel } from './assets.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export const WEAPONS = {
  pistol: { name: '9MM SERVICE PISTOL', slot: 'side', mag: 15, reserve: 45, dmg: 24, pellets: 1, spread: 0.012, rate: 0.17, auto: false, reload: 1.55, rack: 0.35, recoil: 0.2, kick: 0.035, snd: 'pistol', range: 60, desc: 'Reliable 15-round sidearm.', twoHand: true, casing: 'pistol' },
  p8: { name: '8-SHOT STEEL-FRAME PISTOL', slot: 'side', mag: 8, reserve: 32, dmg: 38, pellets: 1, spread: 0.016, rate: 0.3, auto: false, reload: 1.9, rack: 0.4, recoil: 0.28, kick: 0.045, snd: 'steel', range: 55, desc: 'Old-school steel service pistol with wood grips. Fewer rounds, hits harder, slower to reload.', twoHand: true, casing: 'pistol' },
  shotgun: { name: '12GA PUMP SHOTGUN', slot: 'prim', mag: 6, reserve: 18, dmg: 13, pellets: 9, spread: 0.085, rate: 0.9, auto: false, reload: 0.55, shell: true, pump: 0.42, recoil: 0.32, kick: 0.07, snd: 'shotgun', range: 24, desc: 'Devastating up close. Loads one shell at a time.', casing: 'shell' },
  rifle: { name: '7.62x54R BOLT-ACTION RIFLE', slot: 'prim', mag: 5, reserve: 25, dmg: 90, pellets: 1, spread: 0.004, rate: 1.15, auto: false, reload: 0.62, shell: true, bolt: true, cart: 'cart', pump: 0.95, recoil: 0.5, kick: 0.11, snd: 'rifle', range: 120, desc: 'Scoped hunting rifle. One shot, one kill, then cycle the bolt. Loads one round at a time.', casing: 'rifle' },
};
export const GADGETS = {
  flare: { name: 'ROAD FLARES', uses: 3, desc: 'Throw a burning flare. Light that creatures keep away from.' },
  medkit: { name: 'MED KIT', uses: 2, desc: 'Heal 60 health. Takes 2 seconds.' },
  glow: { name: 'GLOW STICKS', uses: 6, desc: 'Drop a green light that lasts a long time.' },
  battery: { name: 'SPARE BATTERIES', uses: 2, desc: 'Instantly refill the flashlight.' },
  radio: { name: 'RADIO BEACON', uses: 1, desc: 'Lure creatures to a spot with a loud squelch tone.' },
};
const mats = {};
function M() {
  if (mats.metal) return mats;
  mats.metal = pbr('rusty_painted_metal', { color: 0x2c2d2e, metal: 0.75, rough: 0.55, key: 'gunm' });
  mats.poly = new THREE.MeshStandardMaterial({ color: 0x141515, roughness: 0.7, metalness: 0.05 });
  mats.poly2 = new THREE.MeshStandardMaterial({ color: 0x232422, roughness: 0.6, metalness: 0.1 });
  mats.steel = new THREE.MeshStandardMaterial({ color: 0x3a3c3e, roughness: 0.3, metalness: 0.95 });
  mats.lens = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff3dd, emissiveIntensity: 1.5, roughness: 0.1 });
  mats.brass = new THREE.MeshStandardMaterial({ color: 0xb08a3a, roughness: 0.3, metalness: 1 });
  mats.hull = new THREE.MeshStandardMaterial({ color: 0x8e1a14, roughness: 0.5 });
  return mats;
}
const bx = (w, h, d, m, x, y, z, rz = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.z = rz; return o; };
const cy = (r, len, m, x, y, z, seg = 14, r2 = r) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r2, len, seg), m); o.rotation.z = Math.PI / 2; o.position.set(x, y, z); return o; };
// returns { group, parts, grip, support, muzzle, eject, light, magPos }
export function buildGun(id) {
  const m = M(); const g = new THREE.Group(); const W = WEAPONS[id]; const out = { id, group: g, parts: {} };
  if ((id === 'pistol' || id === 'p45') && A.models.mc_pistol && !window.OLDPISTOL) {
    // MyChief CC0 Glock-17-style polymer pistol + compact weapon light on the rail (model space: +z forward -> gun +x)
    const s = id === 'p45' ? 0.95 : 1.0; const src = cloneModel('mc_pistol'); const inner = new THREE.Group(); inner.rotation.y = Math.PI / 2; inner.position.set((window.GX ?? 0.012) * s, -0.0105 * s, 0); inner.scale.setScalar(s); inner.add(src); g.add(inner);
    src.traverse((o) => { if (o.isMesh) { o.castShadow = true; if (/magazine/.test(o.name)) { o.material = o.material.clone(); o.material.color.set(0x1a1a1a); } if (W.tint && /frame/.test(o.name)) { o.material = o.material.clone(); o.material.color.set(W.tint); } } });
    // the source grip is ~21 mm too short (13% short overall, all of it below the trigger guard): lengthen the grip
    // along its own ~20 degree rake so three fingers fit under the guard, like a real 17-size frame (~138 mm tall)
    src.traverse((o) => { if (!o.isMesh || !/pistol_frame|pistol_magazine/.test(o.name)) return; o.geometry = o.geometry.clone(); const pa = o.geometry.attributes.position; const k = window.GRIPK ?? 0.5;
      for (let i = 0; i < pa.count; i++) { const y = pa.getY(i); if (y >= 0.007) continue; const ex = (0.007 - y) * k; pa.setY(i, y - ex); pa.setZ(i, pa.getZ(i) - ex * 0.36 / 0.93); }
      pa.needsUpdate = true; o.geometry.computeBoundingBox(); o.geometry.computeBoundingSphere(); });
    const lt = cloneModel('mc_light'); lt.position.set(0, 0.0478, 0.095); src.add(lt); lt.traverse((o) => { if (o.isMesh) o.castShadow = true; if (/lens/.test(o.name) && o.isMesh) { o.material = m.lens; } });
    g.updateMatrixWorld(true); const sl = new THREE.Group(); g.add(sl); const magG = new THREE.Group(); g.add(magG); sl.updateMatrixWorld(true); magG.updateMatrixWorld(true);
    let slideM = null, magM = null; src.traverse((o) => { if (/pistol_slide/.test(o.name) && !slideM) slideM = o; if (/pistol_magazine/.test(o.name) && !magM) magM = o; });
    const barrels = []; src.traverse((o) => { if (/pistol_barrel/.test(o.name)) barrels.push(o); }); if (slideM) sl.attach(slideM); if (magM) magG.attach(magM); for (const o of barrels) sl.attach(o);
    out.parts.slide = sl; sl.userData.x0 = 0; out.parts.mag = magG; magG.userData.p0 = magG.position.clone();
    out.grip = new THREE.Vector3(0, window.GOFF ?? -0.014, 0); out.support = new THREE.Vector3(0.0, -0.015, -0.025); out.muzzle = new THREE.Vector3((0.163 + (window.GX ?? 0.012)) * s, (0.0721 - 0.0105) * s, 0); out.eject = new THREE.Vector3(0.05 * s, 0.08 * s, 0.012); out.light = new THREE.Vector3((0.095 + 0.069 + (window.GX ?? 0.012)) * s, (0.0478 - 0.0205 - 0.0105) * s, 0); out.magwell = new THREE.Vector3(-0.02 * s, -0.074 * s, 0); out.slideTop = new THREE.Vector3(-0.02 * s, 0.076 * s, 0);
  } else if (id === 'pistol' || id === 'p45') {
    // modern polymer-frame striker duty pistol (Glock-style), built to real dimensions (~187 mm long)
    const s = id === 'p45' ? 0.94 : 1.0; const RB = (w, h, d, mt, x, y, z, r = 0.003, rz = 0) => { const o = new THREE.Mesh(new RoundedBoxGeometry(w * s, h * s, d * s, 2, r * s), mt); o.position.set(x * s, y * s, z * s); o.rotation.z = rz; o.castShadow = true; return o; };
    if (!mats.frame) { mats.frame = new THREE.MeshStandardMaterial({ color: 0x18191a, roughness: 0.62, metalness: 0.02 }); mats.frameT = mats.frame.clone(); mats.frameT.color.set(0x6a6258); mats.slide = new THREE.MeshStandardMaterial({ color: 0x1d1e20, roughness: 0.38, metalness: 0.7 }); mats.texture = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.95, metalness: 0 }); mats.dark = new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.5, metalness: 0.4 }); mats.dot = new THREE.MeshStandardMaterial({ color: 0xd8d8c8, roughness: 0.5, emissive: 0x334433, emissiveIntensity: 0.4 }); }
    const fr = W.tint ? mats.frameT : mats.frame; const GA = -0.37; // grip angle (top forward)
    const gp = new THREE.Group(); gp.rotation.z = GA; g.add(gp);
    gp.add(RB(0.05, 0.095, 0.03, fr, 0, -0.004, 0, 0.008)); // grip body
    for (let i = 0; i < 3; i++) gp.add(RB(0.006, 0.012, 0.031, fr, 0.027, 0.012 - i * 0.02, 0, 0.003)); // finger grooves
    gp.add(RB(0.044, 0.07, 0.0315, mats.texture, -0.002, -0.006, 0, 0.007)); // stippled panels
    gp.add(RB(0.026, 0.016, 0.03, fr, -0.022, 0.044, 0, 0.006)); // beavertail
    const magG = new THREE.Group(); magG.add(RB(0.034, 0.1, 0.022, mats.dark, 0, 0, 0, 0.002)); magG.add(RB(0.048, 0.01, 0.032, fr, -0.002, -0.052, 0, 0.003)); magG.position.set(0.002 * s, -0.003 * s, 0); magG.rotation.z = GA; g.add(magG); out.parts.mag = magG; magG.userData.p0 = magG.position.clone();
    g.add(RB(0.135, 0.02, 0.028, fr, 0.063, 0.05, 0, 0.004)); // frame / dust cover with rail
    for (let i = 0; i < 3; i++) g.add(RB(0.006, 0.004, 0.03, fr, 0.09 + i * 0.012, 0.039, 0, 0.001));
    g.add(RB(0.054, 0.006, 0.012, fr, 0.05, 0.016, 0, 0.003)); g.add(RB(0.008, 0.03, 0.012, fr, 0.077, 0.03, 0, 0.003)); // trigger guard (square Glock-style)
    g.add(RB(0.005, 0.02, 0.006, mats.dark, 0.036, 0.031, 0, 0.002, -0.2)); // trigger
    const sl = new THREE.Group(); sl.add(RB(0.186, 0.031, 0.0255, mats.slide, 0.045, 0.0755, 0, 0.004));
    for (let i = 0; i < 6; i++) { sl.add(RB(0.002, 0.024, 0.0262, mats.dark, -0.042 + i * 0.0045, 0.075, 0, 0.0005)); }
    sl.add(RB(0.028, 0.012, 0.004, mats.dark, 0.062, 0.084, 0.0115, 0.001)); // ejection port
    sl.add(RB(0.006, 0.006, 0.006, mats.dark, 0.132, 0.094, 0, 0.001)); sl.add(RB(0.008, 0.007, 0.018, mats.dark, -0.04, 0.094, 0, 0.001)); // sights
    const dt = new THREE.Mesh(new THREE.SphereGeometry(0.0013 * s, 6, 4), mats.dot); dt.position.set(0.1305 * s, 0.096 * s, 0); sl.add(dt);
    const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.0045 * s, 0.0045 * s, 0.004, 10), mats.dark); bore.rotation.z = Math.PI / 2; bore.position.set(0.1365 * s, 0.075 * s, 0); sl.add(bore);
    g.add(sl); out.parts.slide = sl; sl.userData.x0 = 0;
    // X300-style weapon light clamped on the accessory rail
    { const lt = new THREE.Group(); const lm = new THREE.MeshStandardMaterial({ color: 0x1a1b1c, roughness: 0.42, metalness: 0.65 });
      lt.add(RB(0.05, 0.022, 0.026, lm, 0.104, 0.027, 0, 0.005)); const clamp = RB(0.022, 0.008, 0.03, lm, 0.1, 0.037, 0, 0.002); lt.add(clamp); const lever = RB(0.012, 0.006, 0.004, mats.dark, 0.1, 0.034, 0.016, 0.0015); lt.add(lever);
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.0155 * s, 0.0145 * s, 0.024 * s, 24), lm); head.rotation.z = Math.PI / 2; head.position.set(0.137 * s, 0.026 * s, 0); lt.add(head);
      const bez = new THREE.Mesh(new THREE.TorusGeometry(0.0142 * s, 0.0018 * s, 6, 24), lm); bez.rotation.y = Math.PI / 2; bez.position.set(0.149 * s, 0.026 * s, 0); lt.add(bez);
      for (const sz of [-1, 1]) lt.add(RB(0.012, 0.012, 0.004, mats.dark, 0.08, 0.025, sz * 0.0135, 0.002)); // ambi switches
      const ln = new THREE.Mesh(new THREE.CircleGeometry(0.0128 * s, 20), m.lens); ln.rotation.y = Math.PI / 2; ln.position.set(0.1492 * s, 0.026 * s, 0); lt.add(ln); g.add(lt); }
    out.grip = new THREE.Vector3(0, window.GOFF ?? -0.014, 0); out.support = new THREE.Vector3(0.0, -0.015, -0.025); out.muzzle = new THREE.Vector3(0.142 * s, 0.075 * s, 0); out.eject = new THREE.Vector3(0.062 * s, 0.09 * s, 0.012); out.light = new THREE.Vector3(0.15 * s, 0.026 * s, 0); out.magwell = new THREE.Vector3(-0.012 * s, -0.052 * s, 0); out.slideTop = new THREE.Vector3(-0.02 * s, 0.092 * s, 0);
    out.frameTop = 0.06 * s; out.triggerPt = new THREE.Vector3(0.036 * s, 0.031 * s, 0);
  } else if (id === 'shotgun' && A.models.mc_shotgun && !window.OLDSG) {
    // MyChief CC0 870-style pump gun (+z muzzle, origin at the trigger hand) -> gun +x; mirrored so the side-saddle sits on the left
    const src = cloneModel('mc_shotgun'); const gp = new THREE.Vector3(-0.075, -0.055, 0); const inner = new THREE.Group(); inner.rotation.y = Math.PI / 2; inner.position.copy(gp); const mir = new THREE.Group(); mir.scale.x = -1; mir.add(src); inner.add(mir); g.add(inner);
    src.traverse((o) => { if (o.isMesh) { o.castShadow = true; if (/lens/.test(o.name)) o.material = m.lens; } });
    g.updateMatrixWorld(true); let fe = null; src.traverse((o) => { if (/pump_forend/.test(o.name) && !fe) fe = o; });
    const pg = new THREE.Group(); pg.position.set(gp.x + 0.414, gp.y + 0.007, 0); g.add(pg); pg.updateMatrixWorld(true); if (fe) pg.attach(fe); out.parts.pump = pg; pg.userData.x0 = pg.position.x;
    out.saddleShells = null; out.saddle = new THREE.Vector3(gp.x + 0.157, gp.y + 0.004, -0.04);
    out.grip = gp.clone(); out.support = new THREE.Vector3(gp.x + 0.42, gp.y - 0.012, 0); out.muzzle = new THREE.Vector3(gp.x + 0.711, gp.y + 0.028, 0); out.eject = new THREE.Vector3(gp.x + 0.15, gp.y + 0.04, 0.02); out.light = new THREE.Vector3(gp.x + 0.688, gp.y + 0.0025, 0.033); out.butt = new THREE.Vector3(gp.x - 0.324, gp.y - 0.03, 0); out.port = new THREE.Vector3(gp.x + 0.16, gp.y - 0.03, 0);
  } else if (id === 'shotgun') {
    const RB = (w, h, d, mt, x, y, z, r = 0.006) => { const o = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), mt); o.position.set(x, y, z); return o; };
    g.add(RB(0.21, 0.07, 0.04, m.metal, 0.04, 0.0, 0, 0.01)); // receiver
    g.add(RB(0.02, 0.012, 0.006, m.steel, 0.07, 0.005, 0.021, 0.002)); // ejection port edge
    const sad = new THREE.Group(); sad.add(RB(0.11, 0.05, 0.008, m.poly, 0, 0, 0, 0.003)); out.saddleShells = [];
    for (let i = 0; i < 6; i++) { const sh = casingMesh('shell'); sh.rotation.z = Math.PI / 2; sh.position.set(-0.045 + i * 0.018, 0.0, -0.012); sad.add(sh); out.saddleShells.push(sh); }
    sad.position.set(0.04, 0.004, -0.026); g.add(sad); out.saddle = new THREE.Vector3(0.04, 0.0, -0.045);
    g.add(cy(0.0125, 0.46, m.steel, 0.37, 0.016, 0, 18)); g.add(cy(0.015, 0.34, m.metal, 0.31, -0.016, 0, 18)); g.add(cy(0.016, 0.02, m.metal, 0.49, -0.016, 0, 18));
    g.add(RB(0.03, 0.026, 0.02, m.metal, 0.52, -0.001, 0, 0.004)); // barrel clamp
    const fe = new THREE.Group(); const fb = cy(0.027, 0.17, m.poly, 0, 0, 0, 20); fb.scale.set(1, 1, 0.9); fe.add(fb); for (let i = 0; i < 7; i++) { const rg = new THREE.Mesh(new THREE.TorusGeometry(0.0272, 0.0022, 5, 20), m.poly2); rg.rotation.y = Math.PI / 2; rg.position.x = -0.06 + i * 0.02; rg.scale.set(1, 1, 0.9); fe.add(rg); }
    fe.position.set(0.18, -0.018, 0); g.add(fe); out.parts.pump = fe; fe.userData.x0 = 0.18;
    // pistol-grip stock
    const pg = RB(0.04, 0.1, 0.034, m.poly, -0.075, -0.07, 0, 0.012); pg.rotation.z = -0.35; g.add(pg);
    const st = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.055, 0.036, 3, 0.012), m.poly); st.position.set(-0.22, -0.03, 0); st.rotation.z = 0.06; g.add(st);
    const cheek = RB(0.2, 0.03, 0.034, m.poly, -0.25, 0.005, 0, 0.01); g.add(cheek);
    const butt = RB(0.028, 0.13, 0.044, m.poly2, -0.38, -0.03, 0, 0.01); g.add(butt);
    g.add(RB(0.06, 0.01, 0.012, m.metal, -0.01, -0.045, 0, 0.003)); g.add(new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.004, 6, 16, Math.PI), m.metal).translateX(-0.012).translateY(-0.04).rotateZ(Math.PI));
    g.add(bx(0.006, 0.008, 0.006, m.brass, 0.6, 0.032, 0));
    const lt = cy(0.016, 0.065, m.poly, 0.52, -0.037, 0, 14); g.add(lt); g.add(RB(0.034, 0.024, 0.024, m.metal, 0.52, -0.019, 0, 0.004)); g.add(new THREE.Mesh(new THREE.TorusGeometry(0.0165, 0.0025, 6, 18), m.metal).rotateY(Math.PI / 2).translateZ(0).translateX(0).translateY(-0.016)); g.children[g.children.length - 1].position.set(0.505, -0.016, 0); const ln = new THREE.Mesh(new THREE.CircleGeometry(0.013, 14), m.lens); ln.rotation.y = Math.PI / 2; ln.position.set(0.553, -0.035, 0); g.add(ln);
    out.grip = new THREE.Vector3(-0.075, -0.055, 0); out.support = new THREE.Vector3(0.18, -0.03, 0); out.muzzle = new THREE.Vector3(0.6, 0.016, 0); out.eject = new THREE.Vector3(0.07, 0.01, 0.02); out.light = new THREE.Vector3(0.56, -0.035, 0); out.butt = new THREE.Vector3(-0.39, -0.03, 0); out.port = new THREE.Vector3(0.06, -0.038, 0);
  } else if (id === 'p8' && A.models.service_pistol) {
    // Poly Haven "Service Pistol" (Mateusz Sadek, CC0): steel-frame semi-auto with walnut grips. Model space: +x forward, +y up. 0.222 m long.
    const SX = window.P8X ?? -0.004, SY = window.P8Y ?? 0.008; const src = cloneModel('service_pistol'); const inner = new THREE.Group(); inner.position.set(SX, SY, 0); inner.add(src); g.add(inner);
    const named = {}; src.traverse((o) => { if (o.isMesh) { o.castShadow = true; named[o.name.replace('service_pistol_', '')] = o; } });
    if (named.bullet) named.bullet.visible = false;
    g.updateMatrixWorld(true); const sl = new THREE.Group(); g.add(sl); const magG = new THREE.Group(); g.add(magG); sl.updateMatrixWorld(true); magG.updateMatrixWorld(true);
    if (named.slide_a) sl.attach(named.slide_a); if (named.magazine_loaded) magG.attach(named.magazine_loaded);
    out.parts.slide = sl; sl.userData.x0 = 0; out.parts.mag = magG; magG.userData.p0 = magG.position.clone();
    // clip-on compact weapon light + laser under the barrel, ahead of the trigger guard
    const lt = cloneModel('mc_light'); const lw = new THREE.Group(); lw.rotation.y = Math.PI / 2; lw.position.set(0.087 + SX, 0.047 + SY, 0); lw.add(lt); g.add(lw);
    lt.traverse((o) => { if (o.isMesh) o.castShadow = true; if (/lens/.test(o.name) && o.isMesh) o.material = m.lens; });
    out.grip = new THREE.Vector3(0, window.GOFF ?? -0.014, 0); out.support = new THREE.Vector3(0.0, -0.015, -0.025);
    out.muzzle = new THREE.Vector3(0.172 + SX, 0.0625 + SY, 0); out.eject = new THREE.Vector3(0.02 + SX, 0.075 + SY, 0.012); out.light = new THREE.Vector3(0.157 + SX, 0.027 + SY, 0);
    out.magwell = new THREE.Vector3(0.0 + SX, -0.05 + SY, 0); out.slideTop = new THREE.Vector3(-0.02 + SX, 0.085 + SY, 0); out.hand = { F: [0.027, 0.02, 0.026, 0.14, 0, 85, 92, 38], T: [0.045, 0.06, -0.032], I: [0.066, 0.034, 0.02], fireI: [0.05, 0.034, 0.004] };
  } else if (id === 'rifle' && A.models.bolt_action_rifle_7_62) {
    // Poly Haven "Bolt Action Rifle 7.62" (Mateusz Sadek, CC0): Mosin-type scoped 7.62x54R, 1.23 m, +x muzzle. Origin kept in model space.
    const src = cloneModel('bolt_action_rifle_7_62'); g.add(src); src.updateMatrixWorld(true); const named = {};
    src.traverse((o) => { if (o.isMesh || o.isGroup) { if (o.isMesh) { o.castShadow = true; } named[o.name.replace('bolt_action_rifle_7_62_', '')] = o; } });
    if (named.bullet_54mm) named.bullet_54mm.visible = false;
    const bp = new THREE.Vector3(); if (named.bolt_a) named.bolt_a.getWorldPosition(bp); const bg = new THREE.Group(); bg.position.copy(bp); g.add(bg); bg.updateMatrixWorld(true);
    if (named.bolt_a) bg.attach(named.bolt_a); if (named.bolt_b) bg.attach(named.bolt_b); out.parts.pump = bg; bg.userData.x0 = bg.position.x; bg.userData.bolt = true;
    // clamp-on weapon light + laser under the handguard
    const lt = cloneModel('mc_light'); const lw = new THREE.Group(); lw.rotation.y = Math.PI / 2; lw.position.set(0.355, 0.0265, 0); lw.add(lt); g.add(lw);
    lt.traverse((o) => { if (o.isMesh) o.castShadow = true; if (/lens/.test(o.name) && o.isMesh) o.material = m.lens; });
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0245, 0.0245, 0.013, 20, 1, true), m.steel); band.rotation.z = Math.PI / 2; band.position.set(0.39, 0.0435, 0); band.castShadow = true; g.add(band);
    const bnd2 = new THREE.Mesh(new THREE.CylinderGeometry(0.0237, 0.0237, 0.013, 20, 1, true), m.steel); bnd2.rotation.z = Math.PI / 2; bnd2.position.set(0.39, 0.0435, 0); bnd2.material = m.steel.clone(); bnd2.material.side = THREE.BackSide; g.add(bnd2);
    g.add(bx(0.028, 0.006, 0.026, m.steel, 0.39, 0.0235, 0));
    out.grip = new THREE.Vector3(-0.335, window.RGY ?? -0.05, 0); out.supportPt = new THREE.Vector3(0.17, 0.03, 0); out.support = out.supportPt.clone(); out.muzzle = new THREE.Vector3(0.598, 0.0435, 0); out.eject = new THREE.Vector3(-0.2, 0.07, 0.02);
    out.light = new THREE.Vector3(0.427, 0.0065, 0); out.butt = new THREE.Vector3(-0.63, -0.045, 0); out.port = new THREE.Vector3(-0.2, 0.062, 0); out.portTop = true; out.saddle = new THREE.Vector3(-0.28, -0.03, -0.04);
  } else if (id === 'p8' || id === 'rifle') {
    // models failed to load: plain stand-in so the game keeps running
    g.add(bx(id === 'rifle' ? 1.2 : 0.2, 0.05, 0.03, m.metal, id === 'rifle' ? 0 : 0.05, 0.03, 0));
    out.grip = new THREE.Vector3(id === 'rifle' ? -0.33 : 0, -0.03, 0); out.support = new THREE.Vector3(0.15, 0.0, 0); out.muzzle = new THREE.Vector3(id === 'rifle' ? 0.6 : 0.2, 0.04, 0); out.eject = new THREE.Vector3(0, 0.07, 0.02); out.light = new THREE.Vector3(0.1, 0.0, 0); out.butt = new THREE.Vector3(-0.6, -0.04, 0); out.port = new THREE.Vector3(-0.2, 0.0, 0);
    out.parts.pump = new THREE.Group(); out.parts.pump.userData.x0 = 0; g.add(out.parts.pump);
  }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });
  return out;
}
export function casingMesh(kind) { const m = M();
  if (kind === 'cart') { const g = new THREE.Group(); g.add(cy(0.0058, 0.05, m.brass, 0, 0, 0, 12)); g.add(cy(0.0066, 0.003, m.brass, -0.0265, 0, 0, 12)); const nk = cy(0.0042, 0.012, m.brass, 0.031, 0, 0, 12, 0.0058); g.add(nk); g.add(cy(0.0039, 0.026, m.steel, 0.05, 0, 0, 12, 0.0039)); const tip = cy(0.0012, 0.01, m.steel, 0.068, 0, 0, 10, 0.0039); g.add(tip); return g; }
  if (kind === 'shell') { const g = new THREE.Group(); g.add(cy(0.0095, 0.05, m.hull, 0, 0, 0, 10)); g.add(cy(0.0098, 0.014, m.brass, -0.025, 0, 0, 10)); return g; } return cy(kind === 'rifle' ? 0.0058 : 0.005, kind === 'rifle' ? 0.053 : 0.019, m.brass, 0, 0, 0, 10); }
