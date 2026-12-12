// Weapon definitions + models. Gun local frame: +x = barrel forward, +y = up, z = lateral.
import * as THREE from 'three';
import { A, pbr, cloneModel } from './assets.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export const WEAPONS = {
  pistol: { name: '9MM SERVICE PISTOL', slot: 'side', mag: 15, reserve: 45, dmg: 24, pellets: 1, spread: 0.012, rate: 0.17, auto: false, reload: 1.55, rack: 0.35, recoil: 0.2, kick: 0.035, snd: 'pistol', range: 60, desc: 'Reliable 15-round sidearm.', twoHand: true, casing: 'pistol' },
  p8: { name: '8-SHOT STEEL-FRAME PISTOL', slot: 'side', mag: 8, reserve: 32, dmg: 38, pellets: 1, spread: 0.016, rate: 0.3, auto: false, reload: 1.9, rack: 0.4, recoil: 0.28, kick: 0.045, snd: 'steel', range: 55, desc: 'Old-school steel service pistol with wood grips. Fewer rounds, hits harder, slower to reload.', twoHand: true, casing: 'pistol' },
  dmr: { name: '7.62 SUPPRESSED DMR', slot: 'prim', mag: 20, reserve: 80, dmg: 58, pellets: 1, spread: 0.006, rate: 0.28, auto: false, reload: 2.4, rack: 0.5, recoil: 0.26, kick: 0.045, snd: 'ar', range: 120, desc: 'Heavy designated marksman rifle: 20-round 7.62, long suppressor, 4x optic. Slow, quiet, hits like a truck.', casing: 'r556', base: 'carbine' },
  carbine: { name: '5.56 CARBINE', slot: 'prim', mag: 30, reserve: 120, dmg: 22, pellets: 1, spread: 0.02, rate: 0.085, semiRate: 0.13, auto: true, modes: true, reload: 2.1, rack: 0.5, recoil: 0.1, kick: 0.022, snd: 'ar', range: 80, desc: 'M4-pattern carbine with weapon light and laser. 30-round magazine, full-auto or semi (V, or tap the gun name on a phone).', casing: 'r556' },
  magnum: { name: '.44 MAGNUM REVOLVER', slot: 'side', mag: 6, reserve: 24, dmg: 125, pellets: 1, spread: 0.007, rate: 0.85, auto: false, reload: 3.6, rack: 0, cyl: true, recoil: 0.75, kick: 0.13, snd: 'mag44', range: 75, desc: 'Heavy-barrel double-action .44 Magnum. One shot drops most creatures (not the tall one, not armoured scales). Six rounds; slow to fire, slow to reload: swing out, eject all six, reload.', twoHand: true, casing: 'm44', noEject: true },
  smg: { name: '.32 MACHINE PISTOL', slot: 'side', mag: 20, reserve: 100, dmg: 11, pellets: 1, spread: 0.03, rate: 0.072, semiRate: 0.13, auto: true, modes: true, reload: 2.0, rack: 0.45, recoil: 0.07, kick: 0.018, snd: 'smg', range: 40, desc: 'Compact vz. 61-pattern machine pistol with wire stock folded. 20 rounds, very fast full-auto or semi (V / tap the gun name), weak per hit.', twoHand: true, casing: 'pistol', smgFx: true },
  shotgun: { name: '12GA PUMP SHOTGUN', slot: 'prim', mag: 6, reserve: 18, dmg: 13, pellets: 9, spread: 0.085, rate: 0.9, auto: false, reload: 0.55, shell: true, pump: 0.42, recoil: 0.32, kick: 0.07, snd: 'shotgun', range: 24, desc: 'Devastating up close. Loads one shell at a time.', casing: 'shell' },
  dbarrel: { name: '12GA DOUBLE-BARREL', slot: 'prim', mag: 2, reserve: 16, dmg: 15, pellets: 10, spread: 0.095, rate: 0.3, auto: false, reload: 2.7, rack: 0, brk: true, recoil: 0.5, kick: 0.1, snd: 'dbl', range: 22, desc: 'Sawed-off side-by-side 12 gauge. Two fast, brutal shots, then break it open, pull the hulls and drop in two more.', casing: 'shell', noEject: true },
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
const ringBand = (ro, ri, w, mat) => { const sh = new THREE.Shape(); sh.absarc(0, 0, ro, 0, Math.PI * 2, false); const h = new THREE.Path(); h.absarc(0, 0, ri, 0, Math.PI * 2, true); sh.holes.push(h); const g = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false, curveSegments: 28 }); g.translate(0, 0, -w / 2); const o = new THREE.Mesh(g, mat); o.rotation.y = Math.PI / 2; o.castShadow = true; return o; };
const cz = (r, len, mat, x, y, z, seg = 12) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg), mat); o.rotation.x = Math.PI / 2; o.position.set(x, y, z); o.castShadow = true; return o; };
// STANAG-style curved 30-round magazine built as one extruded side profile (+x front, +y up), local origin at its centre
// v7 light mounts: measure the real gun surface with rays so the light, rail and clamps physically touch the gun (no floating gap from any angle).
const _rc = new THREE.Raycaster();
function gunMeshes(root) { const a = []; root.updateMatrixWorld(true); root.traverse((o) => { if (o.isMesh && o.visible && !o.userData.mount) a.push(o); }); return a; }
function surfY(meshes, x, z, fromBelow) { _rc.set(new THREE.Vector3(x, fromBelow ? -1 : 1, z), new THREE.Vector3(0, fromBelow ? 1 : -1, 0)); _rc.far = 2; const h = _rc.intersectObjects(meshes, false)[0]; return h ? h.point.y : null; }
const mountMat = () => mats.mount || (mats.mount = new THREE.MeshStandardMaterial({ color: 0x202226, roughness: 0.42, metalness: 0.85 }));
const mbox = (par, x0, x1, y0, y1, z0, z1) => { const o = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mountMat()); o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); o.castShadow = true; o.userData.mount = true; par.add(o); return o; };
// kind 'rail': Picatinny section under the gun along the light; 'ring': barrel ring + clamp block at ringX. Returns the light group (lens at +x).
function mountLight(g, par, lx, kind, o = {}) { const m = M(); const z = o.z || 0; const meshes = o.meshes || gunMeshes(g); const L0 = lx - 0.01, L1 = lx + 0.069;
  const xs = o.xs || [L0 + 0.008, (L0 + L1) / 2, L1 - 0.008]; const unders = xs.map((x) => surfY(meshes, x, z, true)).filter((v) => v !== null); const uMin = Math.min(...unders), uMax = Math.max(...unders);
  const lt = cloneModel('mc_light'); const lw = new THREE.Group(); lw.rotation.y = Math.PI / 2; lt.traverse((q) => { q.userData.mount = true; if (q.isMesh) q.castShadow = true; if (/lens/.test(q.name) && q.isMesh) q.material = m.lens; }); lw.add(lt);
  let top;
  if (kind === 'rail') { const rh = 0.008; top = uMin - rh; const r0 = L0 + 0.004, r1 = L1 - 0.012; mbox(par, r0, r1, top, uMax + 0.003, z - 0.0105, z + 0.0105);
    for (let x = r0 + 0.004; x < r1 - 0.003; x += 0.0101) { mbox(par, x, x + 0.0052, top + 0.0015, top + 0.0062, z - 0.0118, z - 0.0104); mbox(par, x, x + 0.0052, top + 0.0015, top + 0.0062, z + 0.0104, z + 0.0118); }
    mbox(par, L0 + 0.02, L0 + 0.034, top - 0.004, top + 0.005, z - 0.0128, z + 0.0128); /* light's rail clamp jaw + thumb screw */ const sc = cz(0.0035, 0.004, mountMat(), L0 + 0.027, top - 0.0, z + 0.0135, 12); sc.userData.mount = true; par.add(sc); }
  else { const rx = o.ringX; const tY = surfY(meshes, rx, z, false), uY = surfY(meshes, rx, z, true); const cyy = (tY + uY) / 2, r = (tY - uY) / 2; top = Math.min(uMin, uY) - (o.gap ?? -0.0012);
    const band = ringBand(r + 0.0024, Math.max(0.001, r - 0.0004), 0.011, mountMat()); band.position.set(rx, cyy, z); band.userData.mount = true; band.castShadow = true; par.add(band);
    mbox(par, rx - 0.008, rx + 0.008, top - 0.001, cyy - r * 0.6, z - 0.0085, z + 0.0085); mbox(par, rx - 0.011, rx + 0.011, top - 0.004, top + 0.004, z - 0.0128, z + 0.0128);
    const sc = cz(0.0034, 0.004, mountMat(), rx, top, z + 0.0135, 12); sc.userData.mount = true; par.add(sc);
    /* rail adapter: a short Picatinny section hanging from the barrel/stock, the light clamps to it, so there is no see-through gap anywhere along the light */ const r0 = L0 + 0.004, r1 = Math.min(L1 - 0.012, rx - 0.008); if (r1 > r0 + 0.01) { mbox(par, r0, r1, top, uMax + 0.002, z - 0.0105, z + 0.0105); for (let x = r0 + 0.004; x < r1 - 0.003; x += 0.0101) { mbox(par, x, x + 0.0052, top + 0.0015, top + 0.0062, z - 0.0118, z - 0.0104); mbox(par, x, x + 0.0052, top + 0.0015, top + 0.0062, z + 0.0104, z + 0.0118); } } }
  lw.position.set(lx, top - 0.004, z); par.add(lw); return { lw, lens: new THREE.Vector3(lx + 0.069, top - 0.004 - 0.0205, z) };
}
function stanagMag(mat, plate) {
  const g = new THREE.Group(); const H = 0.15, N = 12; const rear = [], front = [];
  for (let i = 0; i <= N; i++) { const t = i / N; const cx = -0.012 + 0.032 * Math.pow(t, 1.7); const w = 0.084 - 0.006 * t; const y = H / 2 - t * H; rear.push([cx - w / 2, y]); front.push([cx + w / 2, y]); }
  const sh = new THREE.Shape(); sh.moveTo(rear[0][0], rear[0][1]); for (const p of front) sh.lineTo(p[0], p[1]); for (let i = N; i >= 0; i--) sh.lineTo(rear[i][0], rear[i][1]); sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.0215, bevelEnabled: true, bevelSize: 0.0012, bevelThickness: 0.0012, bevelSegments: 1 }); geo.translate(0, 0, -0.0215 / 2); const body = new THREE.Mesh(geo, mat); body.castShadow = true; g.add(body);
  // two side ribs + cartridge witness holes, floor plate
  for (const sz of [-1, 1]) { for (let k = 0; k < 4; k++) { const t = 0.2 + k * 0.2; const cx = -0.012 + 0.032 * Math.pow(t, 1.7); const r = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.0016, 0.0008), plate); r.position.set(cx, H / 2 - t * H, sz * 0.0124); r.rotation.z = -0.15 * t; g.add(r); } for (let k = 0; k < 3; k++) { const t = 0.12 + k * 0.045; const cx = -0.012 + 0.032 * Math.pow(t, 1.7); const wnd = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.0035, 0.0006), plate); wnd.position.set(cx - 0.033, H / 2 - t * H, sz * 0.0126); g.add(wnd); } }
  const fp = new THREE.Mesh(new RoundedBoxGeometry(0.088, 0.008, 0.0255, 1, 0.002), plate); fp.position.set(-0.012 + 0.032 - 0.002, -H / 2 - 0.002, 0); fp.rotation.z = -0.07; fp.castShadow = true; g.add(fp);
  return g;
}
// returns { group, parts, grip, support, muzzle, eject, light, magPos }
export function buildGun(id) {
  if (id === 'dmr') { // v12: DMR = carbine receiver + long can suppressor + low-power optic, procedural PBR parts
    const o = buildGun('carbine'); o.id = 'dmr'; const g = o.group; const blk = new THREE.MeshStandardMaterial({ color: 0x17181b, roughness: 0.42, metalness: 0.75 }); const ser = new THREE.MeshStandardMaterial({ color: 0x0e0f11, roughness: 0.28, metalness: 0.9 });
    const mz = o.muzzle.clone(); const can = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.19, 20), blk); can.rotation.z = Math.PI / 2; can.position.set(mz.x + 0.09, mz.y, mz.z); can.castShadow = true; g.add(can);
    for (const dx of [-0.092, 0.092]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.0196, 0.0196, 0.008, 20), ser); r.rotation.z = Math.PI / 2; r.position.set(can.position.x + dx, mz.y, mz.z); g.add(r); }
    o.muzzle = new THREE.Vector3(mz.x + 0.19, mz.y, mz.z);
    const top = o.slideTop ? o.slideTop.y : 0.1; const sc = new THREE.Group(); sc.position.set(-0.09, top + 0.035, 0); g.add(sc);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.0145, 0.0145, 0.2, 18), ser); tube.rotation.z = Math.PI / 2; sc.add(tube);
    for (const [x, r] of [[0.11, 0.021], [-0.1, 0.019]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(r, 0.0145, 0.05, 18), ser); b.rotation.z = x > 0 ? -Math.PI / 2 : Math.PI / 2; b.position.x = x; sc.add(b); }
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.019, 18), new THREE.MeshPhysicalMaterial({ color: 0x0a1418, roughness: 0.05, metalness: 0.2, clearcoat: 1, emissive: 0x06221c, emissiveIntensity: 0.6 })); lens.rotation.y = Math.PI / 2; lens.position.x = 0.136; sc.add(lens);
    const tur = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.022, 12), blk); tur.position.set(0, 0.022, 0); sc.add(tur);
    for (const x of [-0.05, 0.05]) { const ring = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.03, 0.032), blk); ring.position.set(x, -0.016, 0); sc.add(ring); }
    return o; }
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
    /* the Poly Haven file carries a second 'slide back' copy of the pistol (*_b) and an empty magazine 0.15 m above the real one; they must never render */ for (const k of ['pistol_b', 'slide_b', 'hammer_b', 'trigger_b', 'magazine_empty']) if (named[k]) named[k].visible = false;
    g.updateMatrixWorld(true); const sl = new THREE.Group(); g.add(sl); const magG = new THREE.Group(); g.add(magG); sl.updateMatrixWorld(true); magG.updateMatrixWorld(true);
    if (named.slide_a) sl.attach(named.slide_a); if (named.magazine_loaded) magG.attach(named.magazine_loaded);
    out.parts.slide = sl; sl.userData.x0 = 0; out.parts.mag = magG; magG.userData.p0 = magG.position.clone();
    // clip-on compact weapon light + laser under the barrel, ahead of the trigger guard
    const ML = mountLight(g, g, 0.087 + SX, 'ring', { ringX: 0.15 + SX });
    out.grip = new THREE.Vector3(0, window.GOFF ?? -0.014, 0); out.support = new THREE.Vector3(0.0, -0.015, -0.025);
    out.muzzle = new THREE.Vector3(0.172 + SX, 0.0625 + SY, 0); out.eject = new THREE.Vector3(0.02 + SX, 0.075 + SY, 0.012); out.light = ML.lens;
    out.magwell = new THREE.Vector3(0.0 + SX, -0.05 + SY, 0); out.slideTop = new THREE.Vector3(-0.02 + SX, 0.085 + SY, 0); out.hand = { F: [0.027, 0.02, 0.026, 0.14, 0, 85, 92, 38], T: [0.045, 0.06, -0.032], I: [0.066, 0.034, 0.02], fireI: [0.05, 0.034, 0.004] };
  } else if (id === 'rifle' && A.models.bolt_action_rifle_7_62) {
    // Poly Haven "Bolt Action Rifle 7.62" (Mateusz Sadek, CC0): Mosin-type scoped 7.62x54R, 1.23 m, +x muzzle. Origin kept in model space.
    const src = cloneModel('bolt_action_rifle_7_62'); g.add(src); src.updateMatrixWorld(true); const named = {};
    src.traverse((o) => { if (o.isMesh || o.isGroup) { if (o.isMesh) { o.castShadow = true; } named[o.name.replace('bolt_action_rifle_7_62_', '')] = o; } });
    if (named.bullet_54mm) named.bullet_54mm.visible = false;
    const bp = new THREE.Vector3(); if (named.bolt_a) named.bolt_a.getWorldPosition(bp); const bg = new THREE.Group(); bg.position.copy(bp); g.add(bg); bg.updateMatrixWorld(true);
    if (named.bolt_a) bg.attach(named.bolt_a); if (named.bolt_b) bg.attach(named.bolt_b); out.parts.pump = bg; bg.userData.x0 = bg.position.x; bg.userData.bolt = true;
    // clamp-on weapon light + laser under the handguard
    const ML = mountLight(g, g, 0.355, 'ring', { ringX: 0.39 });
    out.grip = new THREE.Vector3(-0.335, window.RGY ?? -0.05, 0); out.supportPt = new THREE.Vector3(0.17, 0.03, 0); out.support = out.supportPt.clone(); out.muzzle = new THREE.Vector3(0.598, 0.0435, 0); out.eject = new THREE.Vector3(-0.2, 0.07, 0.02);
    out.light = ML.lens; out.butt = new THREE.Vector3(-0.63, -0.045, 0); out.port = new THREE.Vector3(-0.2, 0.062, 0); out.portTop = true; out.saddle = new THREE.Vector3(-0.28, -0.03, -0.04);
  } else if (id === 'carbine' && A.models.ar_carbine_base) {
    // M4-pattern carbine: hand-modelled low-poly M4 by Tabasco (OpenGameArt, CC-BY 3.0 / public domain), scaled to a real 0.84 m, re-UV'd, smoothed
    // and re-skinned with PBR metal / polymer here; magazine, light + handguard clamp are built from reference. Model space: +x muzzle, +y up.
    const src = cloneModel('ar_carbine_base'); g.add(src); const named = {}; src.traverse((o) => { if (o.isMesh) named[o.name] = o; });
    const am = pbr('acg_rubber', { color: 0x70747a, metal: 0.55, rough: 0.5, key: 'arup', rx: 14, ry: 14 }); const ap = pbr('acg_rubber', { color: 0x4a4b4e, metal: 0.04, rough: 0.74, key: 'arpoly', rx: 6, ry: 6 });
    if (named.upper) named.upper.material = am; if (named.lower) named.lower.material = ap; if (named.magazine) named.magazine.visible = false;
    for (const o of Object.values(named)) o.castShadow = true;
    const magG = new THREE.Group(); magG.add(stanagMag(am, m.steel)); magG.position.set(-0.033, -0.0875, 0); g.add(magG); out.parts.mag = magG; magG.userData.p0 = magG.position.clone();
    const cm = new THREE.MeshStandardMaterial({ color: 0x1f2124, roughness: 0.4, metalness: 0.9 });
    /* handguard: 12 raised ribs along its length (the model's tube is smooth) and the delta ring at the receiver end */
    for (let k = 0; k < 12; k++) { const an = k * Math.PI / 6; const rb = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.0024, 0.0042), ap); rb.position.set(0.108, 0.041 + Math.sin(an) * 0.0352, Math.cos(an) * 0.0352); rb.rotation.x = -an; g.add(rb); }
    { const dr = ringBand(0.0392, 0.034, 0.0075, cm); dr.position.set(0.0155, 0.041, 0); g.add(dr); }
    const ML = mountLight(g, g, 0.105, 'rail');
    out.grip = new THREE.Vector3(-0.168, -0.045, 0); out.support = new THREE.Vector3(0.055, 0.026, 0); out.muzzle = new THREE.Vector3(0.388, 0.041, 0); out.eject = new THREE.Vector3(-0.045, 0.058, 0.03);
    out.light = ML.lens; out.butt = new THREE.Vector3(-0.455, -0.005, 0); out.magwell = new THREE.Vector3(-0.033, -0.04, 0); out.slideTop = new THREE.Vector3(-0.27, 0.1, 0);
  } else if (id === 'magnum' && A.models.rev44) {
    // .44 heavy-barrel revolver: "Detective Special Revolver" by LonesomeDucky (OpenGameArt, CC0, PBR-textured), barrel lengthened ~2.7x and
    // thickened for a heavy .44 profile in Blender here; split into frame / crane / cylinder / hammer / trigger. +x muzzle, +y up, 0.28 m.
    const src = cloneModel('rev44'); g.add(src); const named = {}; src.traverse((o) => { named[o.name] = o; if (o.isMesh) o.castShadow = true; }); g.updateMatrixWorld(true);
    const sw = new THREE.Group(); sw.position.set(0.046, 0.012, -0.004); g.add(sw); sw.updateMatrixWorld(true);
    const sp = new THREE.Group(); sp.position.set(0.03, 0.0355, 0); g.add(sp); sp.updateMatrixWorld(true); sw.attach(sp);
    if (named.rev_cylinder) sp.attach(named.rev_cylinder); if (named.rev_hinge) sw.attach(named.rev_hinge);
    out.parts.cylSwing = sw; out.parts.cylSpin = sp; out.parts.hammer = named.rev_hammer || null;
    const ML = mountLight(g, g, 0.096, 'ring', { ringX: 0.174 });
    out.grip = new THREE.Vector3(-0.076, -0.05, 0); out.support = new THREE.Vector3(-0.045, -0.02, -0.025); out.muzzle = new THREE.Vector3(0.184, 0.047, 0); out.eject = new THREE.Vector3(0.01, 0.035, 0);
    out.light = ML.lens; out.slideTop = new THREE.Vector3(-0.03, 0.062, 0); out.hand = { F: [0.027, 0.02, 0.026, 0.14, 0, 85, 92, 38], T: [0.045, 0.06, -0.032], I: [0.066, 0.034, 0.02], fireI: [0.05, 0.034, 0.004] };
  } else if (id === 'smg' && A.models.mc_smg) {
    // vz. 61-pattern machine pistol from the MyChief v7 pack (PBR steel + wood). Model's long axis is +z: turn it so +x = muzzle, then put the trigger at the origin.
    const src = cloneModel('mc_smg'); const inner = new THREE.Group(); inner.rotation.y = Math.PI / 2; inner.add(src); g.add(inner); const named = {}; src.traverse((o) => { named[o.name] = o; if (o.isMesh) o.castShadow = true; });
    g.updateMatrixWorld(true); const tb = new THREE.Box3().setFromObject(named.smg_trigger || src); const tc = tb.getCenter(new THREE.Vector3()); inner.position.set(-tc.x, -tc.y, -tc.z); g.updateMatrixWorld(true);
    const sl = new THREE.Group(); g.add(sl); const magG = new THREE.Group(); g.add(magG); sl.updateMatrixWorld(true); magG.updateMatrixWorld(true);
    if (named.smg_cocking_knobs) sl.attach(named.smg_cocking_knobs); if (named.smg_magazine) magG.attach(named.smg_magazine);
    out.parts.slide = sl; sl.userData.x0 = 0; out.parts.mag = magG; magG.userData.p0 = magG.position.clone();
    const bb = new THREE.Box3().setFromObject(src); window.__smgBB = [bb.min.toArray(), bb.max.toArray()];
    const mx = bb.max.x, by = 0.046;
    const ML = mountLight(g, g, mx - 0.064, 'rail', { xs: [mx - 0.058, mx - 0.034, mx - 0.012] });
    out.grip = new THREE.Vector3(-0.056, -0.042, 0); out.support = new THREE.Vector3(-0.05, -0.05, -0.025); out.muzzle = new THREE.Vector3(mx, by, 0); out.eject = new THREE.Vector3(0.02, 0.09, 0); out.ejectUp = true;
    out.light = ML.lens; out.magwell = new THREE.Vector3(0.008, -0.03, 0); out.slideTop = new THREE.Vector3(-0.02, 0.1, 0); out.hand = { F: [0.027, 0.02, 0.026, 0.14, 0, 85, 92, 38], T: [0.045, 0.06, -0.032], I: [0.066, 0.034, 0.02], fireI: [0.05, 0.034, 0.004] };
  } else if (id === 'dbarrel' && A.models.db_shotgun) {
    // sawed-off side-by-side: "Double Barrel Shotgun" mesh by rareboy (OpenGameArt, CC0), scaled to a real 0.6 m. Its stock textures were dropped;
    // re-skinned here with Poly Haven American Walnut (CC0) and blued steel. Barrels hinge open for the reload.
    const src = cloneModel('db_shotgun'); g.add(src); const named = {}; const wood = pbr('ph_walnut', { color: 0x8c6b55, metal: 0, rough: 0.7, key: 'dbw', rx: 1.5, ry: 1.5 });
    const blue = pbr('rusty_metal_02', { color: 0x2c3036, metal: 0.92, rough: 0.42, key: 'dbm', rx: 3, ry: 3, normalScale: 0.35 });
    src.traverse((o) => { named[o.name] = o; if (o.isMesh) { o.castShadow = true; const n = (o.material && o.material.name || '').trim().toLowerCase(); o.material = n === 'wood' ? wood : blue; } }); g.updateMatrixWorld(true);
    const hg = new THREE.Group(); hg.position.set(-0.085, -0.012, 0); g.add(hg); hg.updateMatrixWorld(true); if (named.db_barrels) hg.attach(named.db_barrels); out.parts.brk = hg;
    // barrel clamp: a thin steel strap wrapped round both barrels + forend, with a rail section under the forend that the light clamps onto
    { const T = new THREE.Group(); g.add(T); const ms = gunMeshes(hg); const zc = -0.014; const ML = mountLight(g, T, 0.152, 'rail', { meshes: ms, z: zc }); out.dbLens = ML.lens;
      const bb = new THREE.Box3(); for (const q of ms) bb.expandByObject(q); const zl = bb.min.z - 0.0003, zr = bb.max.z + 0.0003; const cx = 0.19; const uY = surfY(ms, cx, zc, true), tY = Math.max(surfY(ms, cx, zc - 0.014, false), surfY(ms, cx, zc + 0.014, false));
      mbox(T, cx - 0.006, cx + 0.006, uY - 0.0035, uY + 0.001, zl - 0.0015, zr + 0.0015); mbox(T, cx - 0.006, cx + 0.006, uY - 0.0035, tY + 0.0012, zl - 0.0015, zl); mbox(T, cx - 0.006, cx + 0.006, uY - 0.0035, tY + 0.0012, zr, zr + 0.0015); mbox(T, cx - 0.006, cx + 0.006, tY - 0.0003, tY + 0.0013, zl - 0.0015, zr + 0.0015);
      T.updateMatrixWorld(true); hg.updateMatrixWorld(true); for (const c of [...T.children]) hg.attach(c); g.remove(T); }
    out.grip = new THREE.Vector3(-0.215, -0.07, 0); out.support = new THREE.Vector3(0.08, -0.012, 0); out.muzzle = new THREE.Vector3(0.243, 0.03, -0.014); out.eject = new THREE.Vector3(-0.08, 0.03, -0.014);
    out.light = out.dbLens; out.butt = new THREE.Vector3(-0.47, -0.03, 0); out.port = new THREE.Vector3(-0.08, 0.02, 0);
  } else if (['p8', 'rifle', 'carbine', 'magnum', 'smg', 'dbarrel'].includes(id)) {
    // models failed to load: plain stand-in so the game keeps running
    g.add(bx(id === 'rifle' ? 1.2 : id === 'carbine' ? 0.8 : 0.2, 0.05, 0.03, m.metal, id === 'rifle' ? 0 : 0.05, 0.03, 0));
    out.grip = new THREE.Vector3(id === 'rifle' ? -0.33 : (id === 'carbine' || id === 'dbarrel') ? -0.17 : 0, -0.03, 0); out.support = new THREE.Vector3(0.15, 0.0, 0); out.muzzle = new THREE.Vector3(id === 'rifle' ? 0.6 : 0.2, 0.04, 0); out.eject = new THREE.Vector3(0, 0.07, 0.02); out.light = new THREE.Vector3(0.1, 0.0, 0); out.butt = new THREE.Vector3(-0.6, -0.04, 0); out.port = new THREE.Vector3(-0.2, 0.0, 0);
    out.parts.pump = new THREE.Group(); out.parts.pump.userData.x0 = 0; g.add(out.parts.pump);
  }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });
  return out;
}
export function casingMesh(kind) { const m = M();
  if (kind === 'm44') { const g = new THREE.Group(); g.add(cy(0.0058, 0.032, m.brass, 0, 0, 0, 12)); g.add(cy(0.0066, 0.0025, m.brass, -0.016, 0, 0, 12)); return g; }
  if (kind === 'r556') return cy(0.0045, 0.045, m.brass, 0, 0, 0, 10);
  if (kind === 'cart') { const g = new THREE.Group(); g.add(cy(0.0058, 0.05, m.brass, 0, 0, 0, 12)); g.add(cy(0.0066, 0.003, m.brass, -0.0265, 0, 0, 12)); const nk = cy(0.0042, 0.012, m.brass, 0.031, 0, 0, 12, 0.0058); g.add(nk); g.add(cy(0.0039, 0.026, m.steel, 0.05, 0, 0, 12, 0.0039)); const tip = cy(0.0012, 0.01, m.steel, 0.068, 0, 0, 10, 0.0039); g.add(tip); return g; }
  if (kind === 'shell') { const g = new THREE.Group(); g.add(cy(0.0095, 0.05, m.hull, 0, 0, 0, 10)); g.add(cy(0.0098, 0.014, m.brass, -0.025, 0, 0, 10)); return g; } return cy(kind === 'rifle' ? 0.0058 : 0.005, kind === 'rifle' ? 0.053 : 0.019, m.brass, 0, 0, 0, 10); }
