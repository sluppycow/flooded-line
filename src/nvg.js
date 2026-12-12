// Procedural GPNVG-18 panoramic quad-tube night vision + Wilcox L4 G24 articulating mount, rear battery pack and power cable (all built in code, CC0).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

let M = null;
function mats() {
  if (M) return M;
  const knurl = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 4; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 4, 4); x.fillStyle = '#fff'; x.fillRect(0, 0, 2, 4); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(40, 1); t.magFilter = THREE.LinearFilter; return t; })();
  M = {
    alu: new THREE.MeshStandardMaterial({ color: 0x2a2d31, roughness: 0.42, metalness: 0.72, envMapIntensity: 1.1 }),
    poly: new THREE.MeshStandardMaterial({ color: 0x131416, roughness: 0.58, metalness: 0.08 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x0a0a0b, roughness: 0.92, metalness: 0, side: THREE.DoubleSide }),
    knurl: new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.5, metalness: 0.6, bumpMap: knurl, bumpScale: 1.4 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x4a4d52, roughness: 0.38, metalness: 0.85 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x010505, roughness: 0.05, metalness: 0.0, clearcoat: 1, clearcoatRoughness: 0.03, specularColor: new THREE.Color(0x20e0b8), specularIntensity: 0.8, envMapIntensity: 1.3, emissive: 0x01100e, emissiveIntensity: 0.35 }),
    inner: new THREE.MeshStandardMaterial({ color: 0x030303, roughness: 0.95 }),
    cable: new THREE.MeshStandardMaterial({ color: 0x0c0d0e, roughness: 0.75, metalness: 0.02 }),
  };
  return M;
}

const flat = (g) => { const o = g.index ? g.toNonIndexed() : g; const r = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) r.setAttribute(k, o.attributes[k]); return r; };
export function buildNVG(h, helmetRoot, origin, opt = {}) {
  const m = mats(); const parts = {}; const tmp = new THREE.Object3D();
  const add = (geo, key, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) => { tmp.position.set(...p); tmp.rotation.set(...r); tmp.scale.set(...s); tmp.updateMatrix(); const g = flat(geo.clone().applyMatrix4(tmp.matrix)); (parts[key] = parts[key] || []).push(g); };
  const RB = (w, hh, d, rad = 0.0025, seg = 2) => new RoundedBoxGeometry(w, hh, d, seg, rad);
  const cyl = (rt, rb, hh, seg = 20) => new THREE.CylinderGeometry(rt, rb, hh, seg);
  const lathe = (pts, seg = 36) => { const g = new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(r, z)), seg); g.rotateX(Math.PI / 2); return g; };
  const L = (a, b, w, t, key, rad = 0.002) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b); const len = A.distanceTo(B) + t * 0.6; const g = RB(w, t, len, rad); const mid = A.clone().add(B).multiplyScalar(0.5); const o = new THREE.Object3D(); o.position.copy(mid); o.lookAt(B.clone().add(mid.clone().sub(A).multiplyScalar(0))); o.lookAt(B); o.updateMatrix(); (parts[key] = parts[key] || []).push(flat(g.applyMatrix4(o.matrix))); };

  // ---- four stepped tubes: inner pair straight, outer pair splayed ~13 deg and set back like the real panoramic layout ----
  const housing = lathe([[0.0105, -0.034], [0.0136, -0.034], [0.0139, -0.026], [0.0150, -0.0235], [0.0150, 0.0], [0.0146, 0.0], [0.0146, 0.016], [0.0160, 0.0166], [0.0182, 0.0186], [0.0182, 0.0285], [0.0171, 0.0305], [0.0150, 0.0305], [0.0138, 0.0295], [0.0138, 0.0235], [0, 0.0235]]);
  const focus = lathe([[0.0150, 0.0015], [0.0166, 0.0020], [0.0170, 0.0045], [0.0170, 0.0125], [0.0166, 0.0150], [0.0150, 0.0155]], 40);
  const eyecup = lathe([[0.0128, -0.034], [0.0146, -0.040], [0.0168, -0.0505], [0.0177, -0.0530], [0.0164, -0.0532], [0.0143, -0.0505], [0.0118, -0.040], [0.0105, -0.034]], 36);
  const R = 0.0554, a = 0.0128; const dome = new THREE.SphereGeometry(R, 28, 6, 0, Math.PI * 2, 0, Math.asin(a / R)); dome.rotateX(Math.PI / 2); dome.translate(0, 0, -R + 0.0252);
  const ring = new THREE.TorusGeometry(0.0132, 0.0011, 6, 28);
  const TUBES = [[-0.0625, -0.23, -0.016], [-0.0215, -0.012, 0.0], [0.0215, 0.012, 0.0], [0.0625, 0.23, -0.016]];
  for (const [x, yaw, z] of TUBES) { const r = [0, yaw, 0], p = [x, 0, z];
    add(housing, 'alu', p, r); add(focus, 'knurl', p, r); add(eyecup, 'rubber', p, r); add(dome, 'glass', p, r);
    const o = new THREE.Vector3(0, 0, 0.0240).applyEuler(new THREE.Euler(0, yaw, 0)); add(ring, 'poly', [x + o.x, o.y, z + o.z], r); }
  // ---- sculpted bridge: chamfered central power/dovetail block, angled wing arms, rear hump ----
  add(RB(0.044, 0.028, 0.052, 0.0045, 3), 'alu', [0, 0.0115, -0.012]);
  add(RB(0.030, 0.012, 0.030, 0.003), 'alu', [0, 0.0045, -0.040]);               // rear hump between eyecups
  for (const s of [-1, 1]) { add(RB(0.052, 0.021, 0.036, 0.0035, 3), 'alu', [s * 0.0415, 0.0062, -0.0135], [0, -s * 0.12, 0]);
    add(RB(0.026, 0.012, 0.030, 0.003), 'alu', [s * 0.074, 0.0035, -0.021], [0, -s * 0.22, 0]);
    add(cyl(0.0068, 0.0068, 0.009, 24), 'knurl', [s * 0.043, 0.0222, -0.0125]);                // IPD knob
    add(cyl(0.0042, 0.0042, 0.0025, 16), 'steel', [s * 0.043, 0.0277, -0.0125]);
    add(cyl(0.0024, 0.0024, 0.0022, 6), 'steel', [s * 0.0185, 0.0268, 0.003]);                 // block bolts
    add(cyl(0.0024, 0.0024, 0.0022, 6), 'steel', [s * 0.0185, 0.0268, -0.026]);
    add(cyl(0.0022, 0.0022, 0.0022, 6), 'steel', [s * 0.074, 0.0100, -0.0215], [0, 0, 0]);
    add(cyl(0.0022, 0.0022, 0.0022, 6), 'steel', [s * 0.0525, 0.0172, -0.0045]); }
  add(RB(0.030, 0.007, 0.036, 0.0022), 'steel', [0, 0.0272, -0.0125]);                         // dovetail shoe plate
  for (const s of [-1, 1]) add(RB(0.0055, 0.0055, 0.036, 0.0015), 'steel', [s * 0.0128, 0.0315, -0.0125], [0, 0, s * 0.55]);
  add(cyl(0.0052, 0.0052, 0.012, 16), 'poly', [0.0275, 0.011, -0.018], [0, 0, Math.PI / 2]);   // power port
  add(cyl(0.0063, 0.0063, 0.0035, 16), 'steel', [0.0225, 0.011, -0.018], [0, 0, Math.PI / 2]);
  // ---- Wilcox L4 G24 articulating mount: dovetail clamp -> 2nd-stage arm -> hinge -> 1st-stage arm -> shroud baseplate ----
  let SP = opt.shroud || [0, 0.086, 0.016], tilt = opt.tilt ?? -0.45, nrm = new THREE.Vector3(0, 0.6, 0.8);
  const O = new THREE.Vector3(...origin);
  if (helmetRoot && !opt.shroud) { const rc0 = new THREE.Raycaster(); const c0 = new THREE.Vector3(0, O.y + (opt.sy ?? 0.095), opt.cz ?? -0.005); rc0.set(new THREE.Vector3(0, c0.y, 0.6), new THREE.Vector3(0, 0, -1)); const hs = rc0.intersectObject(helmetRoot, true); if (hs.length) { nrm = hs[0].face.normal.clone().transformDirection(hs[0].object.matrixWorld); if (nrm.z < 0.2) nrm.set(0, 0.5, 0.85).normalize(); const q = hs[0].point.clone().addScaledVector(nrm, 0.0035).sub(O); SP = [q.x, q.y, q.z]; tilt = Math.atan2(nrm.z, nrm.y); } }
  const clampTop = new THREE.Vector3(0, 0.040, -0.0125), H1v = new THREE.Vector3(...SP).addScaledVector(nrm, 0.017), H2v = clampTop.clone().lerp(H1v, 0.5).addScaledVector(nrm, 0.004);
  const H2 = H2v.toArray(), H1 = H1v.toArray();
  add(RB(0.034, 0.012, 0.034, 0.0025), 'alu', [0, 0.0385, -0.0125]);                         // dovetail clamp
  L([0, 0.040, -0.0125], H2, 0.024, 0.011, 'alu', 0.003);                                    // 2nd-stage arm
  L(H2, H1, 0.021, 0.010, 'alu', 0.003);                                                      // 1st-stage arm
  for (const H of [H2, H1]) { add(cyl(0.0034, 0.0034, 0.036, 14), 'steel', H, [0, 0, Math.PI / 2]); for (const s of [-1, 1]) add(cyl(0.0052, 0.0052, 0.0025, 18), 'steel', [H[0] + s * 0.0182, H[1], H[2]], [0, 0, Math.PI / 2]); add(RB(0.028, 0.015, 0.014, 0.003), 'alu', H); }
  add(cyl(0.0092, 0.0092, 0.0075, 28), 'knurl', [0.0222, H2[1], H2[2]], [0, 0, Math.PI / 2]);  // knurled height-adjust wheel
  L([-0.0185, H1[1] + 0.001, H1[2] + 0.002], [-0.0195, H1[1] - 0.019, H1[2] + 0.010], 0.0045, 0.0045, 'steel', 0.0015); // breakaway lever
  add(RB(0.052, 0.009, 0.036, 0.0025), 'alu', SP, [tilt, 0, 0]);                              // shroud locking baseplate
  add(RB(0.014, 0.006, 0.010, 0.0015), 'steel', new THREE.Vector3(...SP).addScaledVector(nrm, 0.0065).toArray(), [tilt, 0, 0]);   // lock tab
  // ---- merge per material (few draw calls on iPhone) ----
  const root = new THREE.Group(); const shadowless = new Set(['glass', 'rubber']);
  for (const [k, list] of Object.entries(parts)) { const g = mergeGeometries(list.map((x) => { x.deleteAttribute('uv1'); return x; }), false); if (globalThis.GEARDBG) console.log('merge', k, list.length, !!g, list.map((x) => Object.keys(x.attributes).join('/') + (x.index ? 'i' : 'n')).filter((v, i, a) => a.indexOf(v) === i).join(' | ')); if (!g) continue; const me = new THREE.Mesh(g, m[k]); me.castShadow = !shadowless.has(k); me.receiveShadow = false; root.add(me); }
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.0019, 8, 6), new THREE.MeshBasicMaterial({ color: 0x38ffc0, toneMapped: false })); led.position.set(-0.0135, 0.0272, 0.0095); root.add(led); h.nvgLed = led;
  root.position.set(...origin);
  const out = new THREE.Group(); out.add(root);
  // ---- rear counterweight battery pack + power cable, snapped to the helmet's outer surface ----
  if (helmetRoot) { const rc = new THREE.Raycaster(); const hit = (th, y, off) => { const d = new THREE.Vector3(Math.sin(th), 0, Math.cos(th)); const c = new THREE.Vector3(0, y, opt.cz ?? -0.005); rc.set(c.clone().addScaledVector(d, 0.5), d.clone().negate()); const hs = rc.intersectObject(helmetRoot, true); if (!hs.length) return null; const n = hs[0].face.normal.clone().transformDirection(hs[0].object.matrixWorld); return { p: hs[0].point.clone().addScaledVector(n, off), n }; };
    const bat = hit(Math.PI, opt.batY ?? 0.125, 0.0); const cparts = {}; const addC = (geo, key, mtx) => { (cparts[key] = cparts[key] || []).push(flat(geo.applyMatrix4(mtx))); };
    let portPos = null;
    if (bat) { const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), bat.n); const base = new THREE.Matrix4().compose(bat.p.clone().addScaledVector(bat.n, 0.0125), q, new THREE.Vector3(1, 1, 1)); const loc = (g, p = [0, 0, 0], r = [0, 0, 0]) => { const t = new THREE.Object3D(); t.position.set(...p); t.rotation.set(...r); t.updateMatrix(); return g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(base, t.matrix)); };
      (cparts.poly = cparts.poly || []).push(flat(loc(RB(0.078, 0.052, 0.025, 0.006, 3))));
      for (let i = -2; i <= 2; i++) cparts.poly.push(flat(loc(RB(0.070, 0.0032, 0.0032, 0.001, 1), [0, i * 0.0085, 0.0138])));
      for (const s of [-1, 1]) cparts.poly.push(flat(loc(RB(0.006, 0.058, 0.0045, 0.0015, 1), [s * 0.030, 0, -0.0105])));   // retention straps wrapping the shell
      (cparts.steel = cparts.steel || []).push(flat(loc(cyl(0.0058, 0.0058, 0.008, 16), [0.0405, 0.004, 0], [0, 0, Math.PI / 2])));  // cable port ferrule
      portPos = new THREE.Vector3(0.0455, 0.004, 0).applyMatrix4(base); }
    const pts = []; const mk = (th, y, off = 0.0028) => { const r = hit(th, y, off); if (r) pts.push(r.p); };
    const portN = new THREE.Vector3(0.0305, 0.011, -0.018).add(new THREE.Vector3(...origin));
    pts.push(portN); pts.push(portN.clone().add(new THREE.Vector3(0.012, 0.012, 0.0)));
    mk(0.95, opt.cy1 ?? 0.150); mk(1.35, opt.cy2 ?? 0.158); mk(1.85, 0.150); mk(2.35, 0.138); if (portPos) pts.push(portPos);
    if (globalThis.GEARDBG) console.log('nvg pts', pts.length, bat ? 'bat' : 'nobat', JSON.stringify(SP), tilt.toFixed(2)); if (pts.length > 3) { const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); (cparts.cable = cparts.cable || []).push(flat(new THREE.TubeGeometry(curve, 64, 0.0022, 8, false))); }
    for (const [k, list] of Object.entries(cparts)) { list.forEach((x) => x.deleteAttribute('uv1')); const g = mergeGeometries(list, false); const me = new THREE.Mesh(g, m[k]); me.castShadow = true; out.add(me); } }
  return out;
}
