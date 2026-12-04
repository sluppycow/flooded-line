// v9: chapters 2-5 (after the Harlow Line). Built with the shared kit from level.js (same materials, collision data, water rules).
import * as THREE from 'three';
import { CHAPTER_BUILDERS } from './level.js';
import { pbr } from './assets.js';
import * as CT from './ctex.js';


// stored rail work car (maintenance-of-way): underframe, two bogies with wheels, riveted body with window band, roof, painted number.
// o.flat = flat wagon (low deck with side stanchions and a load of rails) instead of a box body.
function workCar(a, b, zc, ry, o = {}) {
  const K = workCar.K; const { M, box, cyl, decal } = K;
  // v9: lighter, painted liveries (the raw texture sets read as a flat pale wall in the dim rear bay / yard)
  const body = { green: pbr('green_metal_rust', { color: 0x6fae7c, key: 'wc' }), rust: pbr('mc_rust', { color: 0xd08a5a, key: 'wc' }), blue: pbr('blue_metal_plate', { color: 0x8fb4e0, key: 'wc' }) }[o.body] || M.green;
  const zb = zc - 1.3, zf = zc + 1.3;
  box(a + 0.2, b - 0.2, ry + 0.3, ry + 0.62, zb + 0.1, zf - 0.1, M.steel, 1.5);
  for (const tx of [a + 2.3, b - 2.3]) {
    box(tx - 1.1, tx + 1.1, ry + 0.25, ry + 0.6, zc - 0.95, zc + 0.95, M.rust, 1);
    for (const wx of [tx - 0.62, tx + 0.62]) for (const wz of [zc - 0.78, zc + 0.78]) { cyl(wx, ry + 0.42, wz, 0.42, 0.11, 'z', M.rust, 18); cyl(wx, ry + 0.42, wz + (wz > zc ? 0.06 : -0.06), 0.1, 0.03, 'z', M.steel, 10); }
  }
  for (const ex of [a - 0.25, b + 0.05]) box(ex, ex + 0.2, ry + 0.36, ry + 0.52, zc - 0.1, zc + 0.1, M.steel, 1); /* couplers */
  for (const tx of [a + 2.3, b - 2.3]) { const wz = zc + 0.86; /* bogie side frame + spring hangers on the camera side, in front of the wheels */
    box(tx - 1.25, tx + 1.25, ry + 0.5, ry + 0.66, wz, wz + 0.06, M.steel, 1);
    box(tx - 1.25, tx - 1.12, ry + 0.12, ry + 0.66, wz, wz + 0.06, M.steel, 1); box(tx + 1.12, tx + 1.25, ry + 0.12, ry + 0.66, wz, wz + 0.06, M.steel, 1);
    for (const wx of [tx - 0.62, tx + 0.62]) { box(wx - 0.16, wx + 0.16, ry + 0.3, ry + 0.56, wz + 0.06, wz + 0.12, M.rust, 1); box(wx - 0.42, wx + 0.42, ry + 0.66, ry + 0.74, wz, wz + 0.05, M.rust, 1); } }
  if (o.flat) {
    box(a, b, ry + 0.62, ry + 0.8, zb, zf, M.tie, 1.2);
    for (let x = a + 0.6; x < b - 0.3; x += 2.4) for (const zz of [zb + 0.05, zf - 0.05]) box(x, x + 0.08, ry + 0.8, ry + 1.7, zz - 0.04, zz + 0.04, M.steel, 1);
    for (let i = 0; i < 4; i++) box(a + 0.4, b - 0.4, ry + 0.8 + i * 0.12, ry + 0.9 + i * 0.12, zc - 0.7 + (i % 2) * 0.5, zc - 0.62 + (i % 2) * 0.5, M.rail, 1);
    return;
  }
  const fy = ry + 0.62, cy = ry + 3.05;
  box(a, b, fy, cy, zb, zf, body, 1.6);
  box(a - 0.08, b + 0.08, cy, cy + 0.22, zb - 0.08, zf + 0.08, M.steel, 1.5);
  box(a + 0.3, b - 0.3, cy + 0.22, cy + 0.34, zc - 0.6, zc + 0.6, M.steel, 1);
  // window band on the camera-facing side: dark glass panes between pillars, plus a sliding door
  for (let x = a + 0.9; x < b - 2.2; x += 1.9) box(x, x + 1.15, fy + 1.15, fy + 1.95, zf, zf + 0.025, M.glass, 1);
  box(b - 2.0, b - 0.8, fy + 0.05, fy + 2.15, zf, zf + 0.03, M.steel, 1);
  // panel seams + lower skirt
  for (let x = a + 1.8; x < b - 0.5; x += 1.9) box(x, x + 0.035, fy + 0.1, cy - 0.05, zf, zf + 0.012, M.steel, 1);
  box(a, b, fy, fy + 0.18, zf, zf + 0.02, M.rust, 1);
  if (o.num) decal(CT.letters(o.num, '#d8cfb0', null, 512, 160, 'bold 110px Helvetica, Arial'), a + 1.6, fy + 0.62, zf + 0.03, 1.3, 0.4);
  // end ladders, door rail + handle, roof ventilators: break up the flat side
  for (const lx of [a + 0.25, b - 0.25]) { for (const dz of [-0.2, 0.2]) box(lx + dz - 0.02, lx + dz + 0.02, fy + 0.1, cy - 0.1, zf + 0.02, zf + 0.06, M.steel, 1); for (let y = fy + 0.35; y < cy - 0.2; y += 0.38) box(lx - 0.22, lx + 0.22, y, y + 0.03, zf + 0.03, zf + 0.06, M.steel, 1); }
  box(b - 2.4, b - 0.4, fy + 2.2, fy + 2.26, zf + 0.03, zf + 0.07, M.steel, 1);
  box(b - 1.25, b - 1.15, fy + 0.9, fy + 1.2, zf + 0.03, zf + 0.08, M.steel, 1);
  for (let x = a + 2.5; x < b - 2; x += 4.5) box(x, x + 0.7, cy + 0.34, cy + 0.56, zc - 0.35, zc + 0.35, M.rust, 1);
}

// ---------------- Chapter 2: CALDER YARD — flooded rail maintenance depot ----------------
function yard(K) {
  const { L, M, box, cyl, surf, wall, ceil, ladder, water, trough, tunnelShell, foreground, decal, prop, fluo, bulb, light, halo, floaters, serviceDoors, clearTroughs, ZB, ZF } = K;
  const G = K.G; workCar.K = K;
  // ===== Yard office (start) x -7..6, floor 0 =====
  box(-8, 6, -0.6, 0, ZB, ZF, M.rough, 2); box(-7.6, -7, 0, 4.2, ZB, ZF, M.rough, 2); box(-8, 6, 0, 4.2, ZB - 0.4, ZB, M.brick, 2.2); box(-8, 6.2, 3.8, 4.3, ZB, ZF + 1.5, M.layers, 3);
  surf(-7, 6, 0, 0, 'concrete', { solidBelow: true }); wall(-7, -5, 10); ceil(-7, 6, 3.8);
  // office furniture: steel desk, filing cabinets, notice board, coat hooks
  box(-5.6, -3.4, 0, 0.76, ZB + 0.1, ZB + 0.9, M.steel, 1); box(-5.6, -3.4, 0.76, 0.8, ZB + 0.05, ZB + 0.95, M.tie, 0.8);
  for (let i = 0; i < 3; i++) box(-2.6 + i * 0.5, -2.14 + i * 0.5, 0, 1.35, ZB + 0.05, ZB + 0.65, M.green, 0.8);
  decal(CT.textPanel(['CALDER YARD', '~MAINTENANCE DEPOT · SHIFT BOARD'], { w: 512, h: 180, bg: '#d8d2be', fg: '#1d2a22', border: '#1d2a22', font: 'bold 56px Helvetica, Arial' }), -4.4, 2.1, ZB + 0.03, 1.8, 0.62);
  decal(CT.poster(2), -0.6, 1.8, ZB + 0.03, 0.6, 0.9);
  prop('metal_toolbox', -4.6, 0.8, ZB + 0.5, 1, 0.2); prop('power_box_01', 2.2, 1.7, ZB + 0.05, 1.2, 0); prop('korean_fire_extinguisher_01', 4.6, 0, ZB + 0.25, 1);
  fluo(-4.2, 3.75, -0.8, { i: 8 }); fluo(2.4, 3.75, -0.8, { i: 6, flicker: 0.3 });
  // doorway to the depot hall at x=6
  box(5.9, 6.2, 3.0, 4.2, ZB, ZF, M.rough, 2); box(5.88, 6.22, 0, 3.0, -1.0, -0.82, M.steel, 1); box(5.88, 6.22, 0, 3.0, 0.82, 1.0, M.steel, 1);

  // ===== Depot hall x 6..70: tall steel-truss shed. Back = raised concrete side walkway (the play lane); front = track with the flooded inspection pit =====
  const HC = 7.2;
  tunnelShell(6, 70, HC, { rib: 4.0, noBench: true, noBack: true });
  ceil(6, 70, HC - 0.3);
  // side walkway along the back wall: 0.6 m above the track, 1.5 m deep; its front face is the pit/track edge
  box(6, 70, -0.6, 0.6, ZB, 0.3, M.dirtyConc, 2); surf(6, 70, 0.6, 0.6, 'concrete', { solidBelow: true });
  box(6, 70, 0.56, 0.6, 0.18, 0.3, M.edge, 0.32); /* yellow edge stripe */
  // steps up from the office floor (0) onto the walkway (0.6)
  for (let i = 0; i < 3; i++) { const sx = 6 + i * 0.4; box(sx, sx + 0.4, -0.6, 0.15 * (i + 1), ZB, 0.3, M.dirtyConc, 1); }
  surf(6, 6.4, 0, 0.15, 'concrete'); surf(6.4, 6.8, 0.15, 0.3, 'concrete'); surf(6.8, 7.2, 0.3, 0.45, 'concrete');
  // track bed in front of the walkway (z -1.1 .. ZF), rails at z -0.35 and 1.1
  const rail = (a, b, y = 0) => { for (const rz of [1.0, 2.45]) { box(a, b, y + 0.0, y + 0.13, rz - 0.035, rz + 0.035, M.rail, 1); box(a, b, y + 0.13, y + 0.17, rz - 0.05, rz + 0.05, M.railTop, 0.5); } };
  const ties = (a, b, y = 0) => { for (let x = a + 0.3; x < b - 0.2; x += 0.65) box(x, x + 0.24, y - 0.1, y, 0.6, 2.85, M.tie, 0.6); };
  box(6, 30, -0.6, 0, 0.3, ZF, M.gravel, 1.6); ties(6, 30); rail(6, 30);
  box(52, 70, -0.6, 0, 0.3, ZF, M.gravel, 1.6); ties(52, 70); rail(52, 70);
  // inspection pit 30..52: concrete pit 1.6 m deep under the rails, flooded to -0.45 (the water sits 0.45 m under the walkway top... and 1.05 m under the rail head)
  box(30, 52, -2.2, -1.6, 0.3, ZF, M.dirtyConc, 2); box(29.7, 30, -1.6, 0.0, 0.3, ZF, M.dirtyConc, 2); box(52, 52.3, -1.6, 0.0, 0.3, ZF, M.dirtyConc, 2);
  box(30, 52, -1.6, 0.6, 0.3, 0.42, M.dirtyConc, 2); /* pit side wall under the walkway edge */
  // floating debris on the pit water (planks, a crate, a drum lying on its side) so the water surface reads
  for (const [x, z, l, rz] of [[33.5, 1.3, 1.8, 0.15], [39.2, 2.0, 1.4, -0.3], [46.8, 1.1, 2.0, 0.05]]) box(x, x + l, -0.1, -0.03, z - 0.12, z + 0.12, M.tie, 0.6, { rotZ: rz });
  box(43.2, 44.0, -0.1, 0.45, 1.6, 2.3, M.ply || M.tie, 1, { rotZ: 0.08 });
  { const g = new THREE.CylinderGeometry(0.29, 0.29, 0.88, 16); g.rotateZ(Math.PI / 2); g.translate(36.8, -0.02, 2.4); K.add(g, M.rust); }
  water(30, 52, -0.1); /* v9: raised so the flooded pit reads at the bottom of the frame (0.27 m under the rail head, 0.7 m under the walkway) */
  // rails carried over the pit on steel stringer beams, with the pit's side ledges
  for (const rz of [1.0, 2.45]) { box(29.7, 52.3, -0.25, 0.0, rz - 0.14, rz + 0.14, M.steel, 1); }
  rail(29.7, 52.3);
  for (let x = 31; x < 52; x += 2.2) box(x, x + 0.12, -1.6, 0.55, 0.42, 0.5, M.steel, 1); /* pit wall pilasters */
  // pit steps at the near end (steel ladder down into the pit) — dressing only
  for (let i = 0; i < 4; i++) box(50.6, 51.4, -1.5 + i * 0.35, -1.46 + i * 0.35, 1.6, 1.66, M.steel, 1);
  foreground(6, 70, { ibeam: true, step: 11, off: 6.5, top: HC });
  // roof trusses (diagonal braces between the ribs)
  for (let x = 8; x < 68; x += 4.0) { box(x, x + 4.0, HC - 0.9, HC - 0.82, ZB + 0.05, ZB + 0.12, M.steel, 1, { rotZ: 0.2 }); }
  // high-bay lamps + caged bulkhead lamps on the back wall at head height for readable light on the walkway
  for (const [x, f] of [[10, 0], [22, 0.2], [34, 0], [46, 0.5], [58, 0], [66, 0.3]]) { const l = light(x, HC - 1.0, -1.6, 0xffc27a, 16, 18, { flicker: f, kind: 'sodium' }); halo(l, 3.0, '255,190,120'); cyl(x, HC - 0.6, -1.6, 0.03, 0.8, 'y', M.steel); }
  for (const x of [14, 26, 38, 50, 62]) bulb(x, 3.6, ZB + 0.3, { i: 10, dist: 12, flicker: x === 38 ? 0.35 : 0 });
  // work equipment on the walkway against the back wall: drums, toolbox, jack
  prop('Barrel_01', 14, 0.6, ZB + 0.5, 1.0); prop('Barrel_01', 14.9, 0.6, ZB + 0.45, 1.0, 0.6); prop('metal_toolbox', 25, 0.6, ZB + 0.5, 1.1, 0.4);
  decal(CT.textPanel(['DANGER', '~INSPECTION PIT · DEEP WATER'], { w: 512, h: 220, bg: '#e8c322', fg: '#141414', border: '#141414' }), 28.2, 2.2, ZB + 0.03, 1.3, 0.56);
  decal(CT.graffiti(5), 60, 2.2, ZB + 0.03, 2.4, 1.2, { rough: 0.5 });
  // ===== rear bay behind the hall (seen through the steel colonnade that replaces the back wall): a second storage track with stored work cars =====
  const RB = -9.6; // far wall of the rear bay
  box(6, 70, -0.6, HC + 0.6, RB - 0.4, RB, M.brick, 2.2);
  box(6, 70, HC, HC + 0.5, RB, ZB, M.layers, 3);
  box(5.6, 6, -0.6, HC, RB, ZB, M.brick, 2); box(70, 70.4, -0.6, HC, RB, ZB, M.brick, 2);
  // colonnade: brick piers with a steel lintel beam, openings between them look into the rear bay
  for (let x = 6; x <= 70; x += 8) { box(x - 0.45, x + 0.45, -0.6, HC, ZB - 0.5, ZB + 0.02, M.brick, 1.6); box(x - 0.55, x + 0.55, 0, 0.5, ZB - 0.55, ZB + 0.06, M.dirtyConc, 1); }
  box(6, 70, 5.3, 5.75, ZB - 0.55, ZB + 0.04, M.steel, 1);
  // rear storage track at the walkway level (0.6) so it reads from the play lane
  box(6, 70, -0.6, 0.6, RB, ZB - 0.5, M.gravel, 1.6);
  for (let x = 6.3; x < 70; x += 0.65) box(x, x + 0.24, 0.6, 0.7, -8.2, -5.95, M.tie, 0.6); /* v9: ties stop behind the cars' camera-side bogies */
  for (const rz of [-7.45, -6.0]) { box(6, 70, 0.7, 0.83, rz - 0.035, rz + 0.035, M.rail, 1); box(6, 70, 0.83, 0.87, rz - 0.05, rz + 0.05, M.railTop, 0.5); }
  // stored rolling stock on the rear track
  workCar(9, 23, -6.72, 0.87, { body: 'green', num: 'CY 214' });
  workCar(24.2, 36, -6.72, 0.87, { body: 'rust', num: 'CY 087', flat: true });
  workCar(47, 62, -6.72, 0.87, { body: 'blue', num: 'CY 330' });
  // rear bay lighting: caged lamps on the far wall + a couple of high-bays
  for (const x of [12, 28, 44, 60]) bulb(x, 4.4, RB + 0.3, { i: 10, dist: 14 });
  for (const x of [16, 30, 54]) { const l = light(x, 3.6, -4.6, 0xffd2a0, 26, 14, { kind: 'sodium' }); } /* v9: lights in front of the stored cars' camera side */
  // pit + foreground track lights: low bulkhead lamps on the walkway face side, aimed into the pit
  // low caged lamps hung under the rails' stringers, lighting the pit walls and the foreground track
  for (const x of [33, 41, 49]) bulb(x, 0.25, 0.75, { i: 22, dist: 10 });
  for (const x of [12, 24, 60]) bulb(x, 1.4, 0.55, { i: 16, dist: 10 });
  // hazard band along the top of the walkway's front face beside the inspection pit (yellow / black diagonal-feel blocks) so the drop into the pit reads
  for (let x = 28.6, i = 0; x < 53.4; x += 0.8, i++) box(x, x + 0.8, 0.3, 0.58, 0.42, 0.435, i % 2 ? M.rubber : M.edge, 0.4);
  // service door between hall and the yard: pry
  L.bdoorDefs = [{ id: 'y1', x: 70, kind: 'pry', mat: 'steel' }];

  // ===== Open yard / storage tracks x 70..140, flooded trough 92..118 =====
  const YC = 9.0; // open-air: no ceiling slab overhead, only a dark sky plane far up
  box(70, 140, -0.6, 0, ZB, ZF, M.gravel, 1.8); surf(70, 92, 0, 0, 'gravel', { solidBelow: true }); surf(118, 140, 0, 0, 'gravel', { solidBelow: true });
  box(70, 140, 0, 3.4, ZB - 0.4, ZB, M.brick, 2.2); // depot back wall (brick) of the sheds behind the yard
  trough(92, 118);
  // stored rolling stock on a siding along the back wall of the yard (proper work cars with bogies, windows, roofs)
  for (let x = 70.3; x < 140; x += 0.65) box(x, x + 0.24, 0, 0.1, ZB + 0.15, ZB + 2.05, M.tie, 0.6); /* v9: ties stop behind the siding cars' camera-side bogies */
  for (const rz of [ZB + 0.65, ZB + 2.1]) { box(70, 140, 0.1, 0.23, rz - 0.035, rz + 0.035, M.rail, 1); box(70, 140, 0.23, 0.27, rz - 0.05, rz + 0.05, M.railTop, 0.5); }
  workCar(73, 87, ZB + 1.37, 0.27, { body: 'blue', num: 'CY 118' });
  workCar(121, 136, ZB + 1.37, 0.27, { body: 'green', num: 'CY 205' });
  // yard floodlight masts
  for (const x of [80, 110, 134]) { cyl(x, 3.6, ZB + 0.4, 0.12, 7.2, 'y', M.steel); box(x - 0.9, x + 0.9, 7.0, 7.3, ZB + 0.3, ZB + 0.55, M.steel, 1); const l = light(x, 6.8, ZB + 1.2, 0xfff1d8, 26, 30, { kind: 'flood' }); halo(l, 3.2); }
  for (const x of [76, 88, 122, 132]) bulb(x, 3.3, ZB + 0.25, { i: 10, dist: 14 });
  for (const x of [80, 128]) light(x, 2.2, -1.2, 0xffd9b0, 20, 14, { kind: 'bulb' });
  // wall-mounted floods on the brick wall behind the siding, lighting the stored cars
  for (const x of [79, 100, 128]) { const l = light(x, 3.2, ZB + 3.6, 0xffe2b8, 30, 18, { kind: 'flood' }); } /* v9: in front of the siding cars' camera side */
  // signal gantry
  box(100 - 0.1, 100 + 0.1, 0, 6.4, ZB + 0.2, ZB + 0.4, M.steel, 1);
  L.bdoorDefs.push({ id: 'y2', x: 140, kind: 'barge', mat: 'wood' });

  // ===== Wheel shop x 140..200: survivor, then the exit to the deep interceptor =====
  tunnelShell(140, 200, 6.0, { rib: 3.2 });
  box(140, 200, -0.6, 0, ZB + 0.75, 1.4, M.rough, 2); surf(140, 200, 0, 0, 'concrete', { solidBelow: true });
  ceil(140, 200, 5.7);
  for (const [x, f, d] of [[146, 0, 0], [156, 0.4, 0], [166, 0, 1], [176, 0, 0], [186, 0.2, 0], [196, 0, 0]]) fluo(x, 5.7, -1.0, { flicker: f, dead: d });
  // wheel lathe + wheelsets leaning on racks
  box(150, 154.5, 0, 1.2, ZB + 0.8, ZB + 2.2, M.green, 1.2); box(150.2, 154.3, 1.2, 1.5, ZB + 0.9, ZB + 1.2, M.steel, 1);
  for (let i = 0; i < 5; i++) { const wx = 170 + i * 1.3; cyl(wx, 0.46, ZB + 0.9, 0.46, 0.12, 'z', M.rust, 20); }
  decal(CT.textPanel(['WHEEL SHOP', '~CALDER YARD'], { w: 512, h: 200, bg: '#243028', fg: '#e3dcc4', border: null, font: 'bold 60px Helvetica, Arial' }), 160, 3.4, ZB + 0.03, 1.8, 0.7);
  // exit: steel roller door at x 199
  box(198.8, 199.4, 0, 6.0, ZB, ZF, M.steel, 1.5); wall(199, -1, 10);

  // ===== data =====
  L.floatRanges = [[92.6, 117.4]]; /* the hall walkway is continuous over the pit, so no hop pallets there */
  L.survivorSpots = [{ id: 'luis', name: 'Luis Ortega', role: 'yard mechanic', x: 181, y: 0, pose: 'sit', outfit: 2, model: 'worker' }];
  L.pickupSpots = [{ kind: 'battery', x: -1, y: 0 }, { kind: 'prim', x: 18, y: 0.6 }, { kind: 'medkit', x: 62, y: 0.6 }, { kind: 'side', x: 126, y: 0 }, { kind: 'battery', x: 158, y: 0 }, { kind: 'medkit', x: 190, y: 0 }];
  L.checkpoints = [{ x: -3, y: 0 }, { x: 64, y: 0.6 }, { x: 134, y: 0 }];
  L.spawns = [{ type: 'stalker', x: 24, y: 0 }, { type: 'crawler', x: 160, y: 5.2, ceil: true }, { type: 'stalker', x: 188, y: 0 },
    ...[[40, -1.4], [104, -0.65]].map(([x, y]) => ({ type: 'wcrawler', x, y }))];
  L.triggers.push({ id: 'y_office', x: 2, once: true }, { id: 'y_pit', x: 27, once: true, cp: 0 }, { id: 'y_cp1', x: 64, once: true, cp: 1 }, { id: 'y_yard', x: 74, once: true }, { id: 'y_cp2', x: 134, once: true, cp: 2 }, { id: 'y_shop', x: 146, once: true }, { id: 'end', x: 196, once: true });
  L.chapterEnd = { x: 199 };
  serviceDoors(); floaters(); clearTroughs();
}
CHAPTER_BUILDERS[2] = yard;

// objective text for chapter 2
CHAPTER_BUILDERS.objectives = CHAPTER_BUILDERS.objectives || {};
CHAPTER_BUILDERS.objectives[2] = (g) => { const s = g.survivors.find((x) => x.id === 'luis'); return s && s.following ? 'Escort Luis Ortega to the interceptor exit at the end of the wheel shop.' : 'Find Luis Ortega in the wheel shop and get him out through the interceptor exit.'; };

// ---------------- Chapter 3: DEEP PUMP STATION — Eastside storm-drain interceptor ----------------
function pump(K) {
  const { L, M, box, cyl, surf, wall, ceil, water, trough, tunnelShell, foreground, decal, prop, fluo, bulb, light, halo, floaters, serviceDoors, clearTroughs, ZB, ZF } = K;
  workCar.K = K;
  // ===== Access gallery (start) x -7..12 =====
  const AC = 4.6;
  box(-8, 12, -0.6, 0, ZB, ZF, M.rough, 2); box(-7.6, -7, 0, AC, ZB, ZF, M.rough, 2);
  tunnelShell(-7, 12, AC, {});
  surf(-7, 12, 0, 0, 'concrete', { solidBelow: true }); wall(-7, -5, 10); ceil(-7, 12, AC - 0.3);
  box(-5.8, -3.6, 0, 1.9, ZB + 0.05, ZB + 0.6, M.steel, 1); /* switchgear cabinet */
  for (let i = 0; i < 3; i++) { const gy = 1.55 - i * 0.4; cyl(-5.2 + i * 0.5, gy, ZB + 0.62, 0.07, 0.03, 'z', M.edge, 12); }
  prop('power_box_01', -1.6, 1.6, ZB + 0.05, 1.2, 0); prop('korean_fire_extinguisher_01', 0.4, 0, ZB + 0.25, 1);
  decal(CT.textPanel(['DEEP PUMP STATION', '~EASTSIDE INTERCEPTOR · ACCESS GALLERY'], { w: 960, h: 300, bg: '#1d2b24', fg: '#e8dfc2', border: '#b39234', font: 'bold 64px Helvetica, Arial' }), 0.2, 2.75, ZB + 0.2, 2.6, 0.8); /* v9: between the wall ribs at -1.4 and 1.0, in front of the conduits */
  for (const x of [-4, 4, 10]) fluo(x, AC - 0.1, -1.0, { i: 8, flicker: x === 4 ? 0.25 : 0 });
  // big inlet pipe coming through the back wall, discharging onto the gallery floor edge
  cyl(8.5, 1.5, ZB + 0.7, 0.75, 1.6, 'z', M.rust, 20); cyl(8.5, 1.5, ZB + 0.05, 0.9, 0.12, 'z', M.steel, 20);

  // ===== Interceptor tunnel x 12..72: egg-shaped storm drain, dry side bench (play lane) + low-water channel in front =====
  const IC = 6.4;
  tunnelShell(12, 72, IC, { rib: 3.6, noBench: true });
  ceil(12, 72, IC - 0.3);
  // side bench along the back: the walking lane, 0.5 m above the channel invert
  box(12, 72, -0.8, 0.5, ZB, 0.4, M.dirtyConc, 2); surf(12, 72, 0.5, 0.5, 'concrete', { solidBelow: true });
  box(12, 72, 0.46, 0.5, 0.28, 0.4, M.edge, 0.32);
  // steps down from gallery (0.0) — gallery is lower? gallery floor 0, bench 0.5: steps up
  for (let i = 0; i < 3; i++) { const sx = 12 + i * 0.4; box(sx, sx + 0.4, -0.8, 0.125 * (i + 1) + 0.0, ZB, 0.4, M.dirtyConc, 1); }
  surf(12, 12.4, 0, 0.125, 'concrete'); surf(12.4, 12.8, 0.125, 0.25, 'concrete'); surf(12.8, 13.2, 0.25, 0.375, 'concrete'); surf(13.2, 13.6, 0.375, 0.5, 'concrete');
  box(13.2, 13.6, -0.8, 0.5, ZB, 0.4, M.dirtyConc, 1);
  // channel in front: invert at -0.3, shallow flow at -0.18 (below the bench edge 0.5 and below the channel lip)
  box(12, 72, -1.0, -0.3, 0.4, ZF, M.dirtyConc, 2);
  water(12, 72, -0.02, { visualOnly: true }); /* v9: raised so the flow reads at the bottom of the frame (still 0.5 m under the bench edge) */
  // curved crown: stepped haunches where the walls meet the ceiling (reads as the arched drain)
  for (const [dy, dz] of [[0.0, 0.0], [0.35, 0.45], [0.6, 1.1]]) { box(12, 72, IC - 0.3 - dy - 0.35, IC - 0.3 - dy, ZB, ZB + 0.25 + dz, M.concrete, 2); }
  // high-level overflow pipe along the back wall + brackets
  { const g = new THREE.CylinderGeometry(0.32, 0.32, 60, 16); g.rotateZ(Math.PI / 2); g.translate(42, 4.3, ZB + 0.55); K.add(g, M.rust); }
  for (let x = 15; x < 72; x += 6) box(x - 0.06, x + 0.06, 3.9, 4.0, ZB, ZB + 0.6, M.steel, 1);
  // tide marks / silt line on the bench face and walls
  box(12, 72, 0.05, 0.16, 0.4, 0.41, M.tie, 1);
  for (const [x, f] of [[18, 0], [30, 0.3], [42, 0], [54, 0.5], [66, 0]]) bulb(x, 4.0, ZB + 0.3, { i: 11, dist: 12, flicker: f });
  for (const x of [24, 48]) { const l = light(x, 1.6, 1.8, 0xcfe0ea, 8, 10, { kind: 'bulb' }); }
  decal(CT.textPanel(['INTERCEPTOR', '~EASTSIDE · 4.2 M DIA.'], { w: 512, h: 200, bg: '#d8d2be', fg: '#1d2a22', border: '#1d2a22', font: 'bold 56px Helvetica, Arial' }), 36, 2.6, ZB + 0.03, 1.8, 0.7);
  decal(CT.graffiti(3), 58, 2.2, ZB + 0.03, 2.2, 1.1, { rough: 0.5 });
  L.bdoorDefs = [{ id: 'p1', x: 72, kind: 'pry', mat: 'steel' }];

  // ===== Pump hall x 72..140: tall brick hall, pump sets on the back wall, flooded sump 100..122 in front =====
  const PC = 9.0;
  tunnelShell(72, 140, PC, { rib: 4.0, noBench: true, wall: M.brick });
  ceil(72, 140, PC - 0.3);
  // bench continues at 0.5 through the hall (continuous lane over the sump)
  box(72, 140, -0.8, 0.5, ZB, 0.4, M.dirtyConc, 2); surf(72, 140, 0.5, 0.5, 'concrete', { solidBelow: true });
  box(72, 100, 0.46, 0.5, 0.28, 0.4, M.edge, 0.32); box(122, 140, 0.46, 0.5, 0.28, 0.4, M.edge, 0.32);
  // front floor outside sump
  box(72, 100, -1.0, -0.3, 0.4, ZF + 1.5, M.dirtyConc, 2); box(122, 140, -1.0, -0.3, 0.4, ZF + 1.5, M.dirtyConc, 2);
  // sump 100..122: concrete wet well in front of the bench, water 0.55 m below the bench edge (v9: raised from -1.3 so it is inside the frame)
  box(100, 122, -2.0, -1.4, 0.4, ZF + 1.5, M.dirtyConc, 2); box(99.7, 100, -1.4, -0.3, 0.4, ZF + 1.5, M.dirtyConc, 2); box(122, 122.3, -1.4, -0.3, 0.4, ZF + 1.5, M.dirtyConc, 2);
  box(100, 122, -1.4, 0.5, 0.4, 0.52, M.dirtyConc, 2);
  water(100, 122, -0.05, { z0: 0.52 });
  box(100, 122, -0.42, -0.3, 0.52, 0.53, M.tie, 1);
  for (const [x, z, l, rz] of [[103, 1.4, 1.7, 0.12], [116.5, 2.1, 1.5, -0.25]]) box(x, x + l, -0.05, 0.02, z - 0.12, z + 0.12, M.tie, 0.6, { rotZ: rz });
  { const g = new THREE.CylinderGeometry(0.29, 0.29, 0.88, 16); g.rotateZ(Math.PI / 2); g.translate(108.5, 0.02, 1.9); K.add(g, M.blue); } /* wet tide band on the bench face just above the water */
  for (let x = 101; x < 122; x += 2.4) box(x, x + 0.14, -1.4, 0.45, 0.52, 0.6, M.steel, 1);
  for (let x = 99, i = 0; x < 123; x += 0.8, i++) box(x, x + 0.8, 0.2, 0.48, 0.4, 0.415, i % 2 ? M.rubber : M.edge, 0.4);
  // steel handrail along the bench edge over the sump
  for (const x of [100, 105.5, 111, 116.5, 122]) box(x - 0.04, x + 0.04, 0.5, 1.55, 0.3, 0.38, M.steel, 1);
  box(100, 122, 1.5, 1.56, 0.29, 0.39, M.steel, 1); box(100, 122, 1.0, 1.05, 0.3, 0.36, M.steel, 1);
  // pump sets: vertical volute pump + motor on top + discharge riser, against the back wall
  for (const px of [82, 111, 132]) {
    box(px - 1.3, px + 1.3, 0.5, 0.8, ZB + 0.1, ZB + 1.9, M.dirtyConc, 1.5);          // plinth
    cyl(px, 1.6, ZB + 1.0, 0.85, 1.6, 'y', pbr('blue_metal_plate', { color: 0x9fc0ea, key: 'pump' }), 20, 2); // volute casing
    cyl(px, 2.75, ZB + 1.0, 0.55, 0.7, 'y', M.steel, 16);                                // coupling guard
    cyl(px, 3.9, ZB + 1.0, 0.62, 1.6, 'y', pbr('green_metal_rust', { color: 0x7fb58a, key: 'pump' }), 20, 2); // motor
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; box(px + Math.cos(a) * 0.62 - 0.02, px + Math.cos(a) * 0.62 + 0.02, 3.2, 4.6, ZB + 1.0 + Math.sin(a) * 0.62 - 0.02, ZB + 1.0 + Math.sin(a) * 0.62 + 0.02, M.steel, 1); }
    cyl(px + 1.1, 3.6, ZB + 1.0, 0.3, 4.4, 'y', M.rust, 14);                             // discharge riser
    cyl(px + 1.1, 5.9, ZB + 1.0, 0.42, 0.16, 'y', M.steel, 14);                          // flange
    box(px - 0.5, px + 0.5, 1.3, 1.9, ZB + 1.85, ZB + 1.95, M.steel, 1);                 // suction flange on casing front
    // suction pipe: out of the volute toward the camera, down through the bench edge into the sump / channel in front
    cyl(px - 0.9, 1.35, ZB + 2.3, 0.3, 2.6, 'z', M.rust, 14);
    for (const zz of [ZB + 1.3, ZB + 3.2]) cyl(px - 0.9, 1.35, zz, 0.4, 0.1, 'z', M.steel, 14);   // flanges
    decal(CT.letters(['P-1', 'P-2', 'P-3'][[82, 111, 132].indexOf(px)], '#e6dcc0', null, 256, 160, 'bold 120px Helvetica, Arial'), px, 1.7, ZB + 1.87, 0.6, 0.38);
  }
  // common discharge header along the back wall, joined to each riser by a bend + non-return valve
  { const g = new THREE.CylinderGeometry(0.42, 0.42, 68, 16); g.rotateZ(Math.PI / 2); g.translate(106, 6.3, ZB + 1.0); K.add(g, M.rust); }
  for (const px of [82, 111, 132]) { box(px + 0.8, px + 1.4, 5.75, 6.0, ZB + 0.8, ZB + 1.2, M.rust, 1); cyl(px + 1.1, 5.2, ZB + 1.0, 0.46, 0.5, 'y', M.blue, 14); box(px + 1.1 - 0.03, px + 1.1 + 0.03, 5.45, 5.9, ZB + 1.0 - 0.03, ZB + 1.0 + 0.03, M.steel, 1); cyl(px + 1.1, 5.9, ZB + 1.0, 0.2, 0.04, 'x', M.edge, 14); }
  // pipe supports from the wall to the header
  for (let x = 76; x < 140; x += 8) box(x - 0.08, x + 0.08, 6.1, 6.5, ZB, ZB + 1.0, M.steel, 1);
  // gauge board + valve handwheels on the bench wall between pumps
  for (const gx of [96.5, 123]) { box(gx - 0.7, gx + 0.7, 2.2, 3.3, ZB + 0.02, ZB + 0.12, M.steel, 1); for (const [dx, dy] of [[-0.32, 0.25], [0.32, 0.25], [-0.32, -0.25], [0.32, -0.25]]) cyl(gx + dx, 2.75 + dy, ZB + 0.14, 0.17, 0.05, 'z', M.ply, 16); }
  // overhead crane rail + travelling beam
  box(72, 140, PC - 1.4, PC - 1.1, -1.6, -1.3, M.steel, 1); box(72, 140, PC - 1.4, PC - 1.1, 1.3, 1.6, M.steel, 1);
  box(95, 95.5, PC - 1.9, PC - 1.1, -1.6, 1.6, M.edge, 1);
  // control cabinets on bench against back wall
  for (const cx of [90, 92.2]) { box(cx, cx + 1.8, 0.5, 2.5, ZB + 0.05, ZB + 0.7, M.steel, 1); for (let i = 0; i < 3; i++) cyl(cx + 0.4 + i * 0.5, 2.1, ZB + 0.72, 0.08, 0.03, 'z', i === 1 ? M.rust : M.edge, 12); }
  decal(CT.textPanel(['PUMP HALL', '~EASTSIDE DEEP PUMP STATION'], { w: 640, h: 200, bg: '#243028', fg: '#e3dcc4', border: '#b39234', font: 'bold 56px Helvetica, Arial' }), 121, 6.2, ZB + 0.03, 2.6, 0.8);
  for (const [x, f] of [[78, 0], [90, 0.2], [102, 0], [114, 0.4], [126, 0], [136, 0.3]]) { const l = light(x, PC - 1.0, -1.2, 0xfff1d8, 20, 20, { flicker: f, kind: 'sodium' }); halo(l, 3.0); }
  for (const x of [86, 111, 124]) bulb(x, 3.2, ZB + 0.3, { i: 10, dist: 12 });
  for (const x of [104, 118]) light(x, 0.35, 1.4, 0xffd2a0, 12, 10, { kind: 'bulb' });   // sump lights, just above the water
  foreground(72, 140, { ibeam: true, step: 12, off: 6, top: PC });
  L.bdoorDefs.push({ id: 'p2', x: 140, kind: 'barge', mat: 'steel' });

  // ===== Screen chamber x 140..196: bar screens, survivor (engineer), exit sluice to Old Mercer St =====
  const SC = 6.2;
  tunnelShell(140, 196, SC, { rib: 3.2, noBench: true });
  ceil(140, 196, SC - 0.3);
  box(140, 196, -0.8, 0, ZB, ZF + 1.5, M.rough, 2); surf(140, 196, 0, 0, 'concrete', { solidBelow: true }); /* v9: floor runs to the foreground (was ZB+0.6..1.6 -> black void at the bottom of the frame) */
  // bar screens along the back wall (seen face-on): two inclined steel bar racks in channel frames, with a rake carriage on a rail above
  for (const [a, b] of [[146, 154], [156.5, 164.5]]) {
    box(a - 0.2, a, 0, 4.4, ZB + 0.05, ZB + 0.9, M.dirtyConc, 1.5); box(b, b + 0.2, 0, 4.4, ZB + 0.05, ZB + 0.9, M.dirtyConc, 1.5);
    box(a - 0.2, b + 0.2, 4.2, 4.45, ZB + 0.05, ZB + 0.9, M.steel, 1);
    for (let x = a + 0.25; x < b - 0.1; x += 0.28) box(x, x + 0.05, 0.05, 4.2, ZB + 0.45, ZB + 0.52, M.rust, 1);
    for (const y of [1.2, 2.6]) box(a, b, y, y + 0.08, ZB + 0.53, ZB + 0.58, M.steel, 1);
  }
  box(144, 167, 4.7, 4.82, ZB + 0.6, ZB + 0.72, M.steel, 1); /* rake rail */
  box(150.2, 151.4, 3.6, 4.7, ZB + 0.5, ZB + 0.85, M.edge, 1); /* rake carriage */
  // screenings skip (steel bin) + hand rake leaning on it
  box(168, 170.2, 0, 1.0, ZB + 0.4, ZB + 1.6, M.green, 1); box(168.1, 170.1, 0.9, 1.0, ZB + 0.5, ZB + 1.5, M.tie, 1);
  box(170.4, 170.46, 0, 2.4, ZB + 0.7, ZB + 0.76, M.tie, 1, { rotZ: 0.25 });
  // control panel for the screens
  box(166, 167.6, 0, 1.8, ZB + 0.05, ZB + 0.6, M.steel, 1);
  decal(CT.textPanel(['SCREEN CHAMBER', '~BAR SCREENS 1–2'], { w: 512, h: 200, bg: '#1d2b24', fg: '#e8dfc2', border: '#b39234', font: 'bold 56px Helvetica, Arial' }), 146, 3.6, ZB + 0.03, 1.8, 0.7);
  for (const [x, f, d] of [[145, 0, 0], [155, 0.3, 0], [165, 0, 0], [175, 0, 0], [185, 0.2, 0], [193, 0, 0]]) fluo(x, SC - 0.2, -1.0, { i: 16, flicker: f, dead: d });
  for (const x of [150, 160, 178, 190]) bulb(x, 3.6, ZB + 0.3, { i: 12, dist: 12, flicker: x === 160 ? 0.3 : 0 });
  // exit: sluice gate (steel) at 195
  box(194.8, 195.4, 0, SC, ZB, ZF, M.steel, 1.5); wall(195, -1, 10);
  for (let y = 0.6; y < SC - 0.4; y += 0.9) box(194.75, 194.8, y, y + 0.08, ZB, ZF, M.rust, 1);

  // ===== data =====
  L.floatRanges = [];
  L.survivorSpots = [{ id: 'renee', name: 'Renee Cole', role: 'pump station engineer', female: true, x: 178, y: 0, pose: 'sit', outfit: 1, model: 'woman' }];
  L.pickupSpots = [{ kind: 'battery', x: -2, y: 0 }, { kind: 'prim', x: 26, y: 0.5 }, { kind: 'medkit', x: 60, y: 0.5 }, { kind: 'side', x: 94, y: 0.5 }, { kind: 'battery', x: 130, y: 0.5 }, { kind: 'medkit', x: 170, y: 0 }];
  L.checkpoints = [{ x: -3, y: 0 }, { x: 66, y: 0.5 }, { x: 134, y: 0.5 }];
  L.spawns = [{ type: 'stalker', x: 44, y: 0.5 }, { type: 'wcrawler', x: 111, y: -0.05 }, { type: 'stalker', x: 186, y: 0 }];
  L.triggers.push({ id: 'p_access', x: 2, once: true }, { id: 'p_tunnel', x: 20, once: true }, { id: 'p_cp1', x: 66, once: true, cp: 1 }, { id: 'p_hall', x: 78, once: true }, { id: 'p_sump', x: 99, once: true }, { id: 'p_cp2', x: 134, once: true, cp: 2 }, { id: 'p_screen', x: 146, once: true }, { id: 'end', x: 191, once: true });
  L.chapterEnd = { x: 195 };
  serviceDoors(); floaters(); clearTroughs();
}
CHAPTER_BUILDERS[3] = pump;
CHAPTER_BUILDERS.objectives[3] = (g) => { const s = g.survivors.find((x) => x.id === 'renee'); return s && s.following ? 'Escort Renee Cole to the sluice gate at the end of the screen chamber.' : 'Find Renee Cole in the screen chamber and get her out through the sluice gate.'; };

// ---------------- Chapter 4: OLD MERCER ST — abandoned older station (closed 1978) ----------------
function mercer(K) {
  const { L, M, box, cyl, surf, wall, ceil, water, tunnelShell, foreground, decal, prop, propR, fluo, bulb, light, halo, floaters, serviceDoors, clearTroughs, ZB, ZF } = K;
  const G = K.G; const py = 1.1, cy = 4.4;
  // old glazed tile: warmer, dirtier cream than Harlow's grey-green tile
  const oldTile = pbr('mc_tile_wet', { color: 0xb9a98a, key: 'ot' }); oldTile.roughness = 0.55;
  const iron = pbr('rusty_painted_metal', { color: 0x3d4a40, key: 'iron' });
  const ply = M.ply;

  // ===== Closed street entrance passage (start) x -7..8, floor 1.1 =====
  box(-8, 8, py - 1.7, py - 0.02, ZB, ZF, M.dirtyConc, 2); box(-7.6, -7, py, py + 3.4, ZB, ZF, M.brick, 2);
  box(-8, 8, py, py + 3.4, ZB - 0.4, ZB, M.brick, 2.2); box(-8, 8.2, py + 3.2, py + 3.7, ZB, ZF + 1.5, M.layers, 3);
  surf(-7, 8, py, py, 'tile', { solidBelow: true }); wall(-7, py - 1, py + 6); ceil(-7, 8, py + 3.2);
  // bricked-up street stair at the back-left: brick infill with a steel lintel, plywood nailed over it
  box(-6.8, -3.4, py, py + 2.9, ZB + 0.01, ZB + 0.12, M.brick, 1.1); box(-7.0, -3.2, py + 2.9, py + 3.15, ZB, ZB + 0.3, M.steel, 1);
  for (let i = 0; i < 3; i++) box(-6.6 + i * 1.1, -5.65 + i * 1.1, py + 0.2, py + 2.6, ZB + 0.13, ZB + 0.17, ply, 0.9, { rotZ: i === 1 ? 0.04 : -0.03 });
  decal(CT.textPanel(['CLOSED', '~STATION CLOSED 1978'], { w: 640, h: 240, bg: '#cfc7ae', fg: '#6e1a12', border: '#6e1a12', font: 'bold 110px Helvetica, Arial' }), -5.75, py + 1.75, ZB + 0.19, 1.9, 0.64);
  // old ticket booth: timber frame with an open window (v10: the solid box behind the glass read as a black hole)
  const boothIn = pbr('ph_walnut', { color: 0xc9a57e, key: 'boothin' }); boothIn.emissive = new THREE.Color(0x6b4a2a); boothIn.emissiveIntensity = 0.55; boothIn.emissiveMap = boothIn.map;
  box(-2.2, -2.0, py, py + 2.5, ZB + 0.02, ZB + 1.3, M.tie, 1); box(0.4, 0.6, py, py + 2.5, ZB + 0.02, ZB + 1.3, M.tie, 1);   // side posts
  box(-2.2, 0.6, py, py + 0.95, ZB + 0.02, ZB + 1.3, M.tie, 1);                                                              // counter front
  box(-2.2, 0.6, py + 0.95, py + 1.02, ZB + 0.02, ZB + 1.45, M.tie, 1);                                                      // counter top
  box(-2.2, 0.6, py + 2.25, py + 2.5, ZB + 0.02, ZB + 1.3, M.tie, 1);                                                        // header
  box(-2.0, 0.4, py + 1.0, py + 2.25, ZB + 0.02, ZB + 0.08, boothIn, 1);                                                     // lit interior back panel
  box(-2.0, 0.4, py + 1.02, py + 1.08, ZB + 0.08, ZB + 0.9, boothIn, 1);                                                     // interior shelf
  prop('metal_toolbox', -1.5, py + 1.08, ZB + 0.45, 0.6, 0.2); prop('can_rusted', -0.2, py + 1.08, ZB + 0.5, 0.8, 0);
  light(-0.8, py + 2.05, ZB + 0.6, 0xffd9a0, 5, 3.2, { kind: 'bulb' });
  cyl(-0.8, py + 2.18, ZB + 0.6, 0.07, 0.1, 'y', M.steel, 10);
  for (let i = 0; i < 7; i++) box(-1.95 + i * 0.36, -1.93 + i * 0.36, py + 1.02, py + 2.25, ZB + 1.3, ZB + 1.33, M.steel, 0.3);
  box(-2.3, 0.7, py + 2.5, py + 2.66, ZB, ZB + 1.5, M.tie, 1);
  decal(CT.textPanel(['TICKETS'], { w: 320, h: 110, bg: '#1d2b24', fg: '#e3d2a0', border: null, font: 'bold 60px Helvetica, Arial' }), -0.8, py + 2.38, ZB + 1.34, 0.9, 0.26);
  // v10: old waist-high tripod turnstiles seen side-on: a steel cabinet in each lane divider, a rotor hub on the cabinet's
  // front face and three steel arms in the screen plane (one reaching across the lane at waist height, two angled down)
  const armM = new THREE.MeshStandardMaterial({ color: 0x9a948a, roughness: 0.35, metalness: 0.85 });
  const armBar = (hx, hy, hz, ang, len, r = 0.045) => { const g = new THREE.CylinderGeometry(r, r * 0.85, len, 10); g.translate(0, len / 2, 0); g.rotateZ(ang); g.translate(hx, hy, hz); const m = new THREE.Mesh(g, armM); m.castShadow = true; K.G.add(m); };
  for (const tx of [1.5, 3.0, 4.5, 6.0]) {
    box(tx - 0.2, tx + 0.2, py, py + 0.86, -2.05, -1.15, iron, 0.8);                 // cabinet
    box(tx - 0.23, tx + 0.23, py + 0.86, py + 0.92, -2.08, -1.12, M.steel, 0.6);     // cabinet top
    box(tx + 0.2, tx + 0.21, py + 0.5, py + 0.66, -1.75, -1.5, M.steel, 0.3);        // coin slot plate on the cabinet end
    if (tx < 6.0) {
      const hx = tx + 0.1, hy = py + 0.8, hz = -1.02;
      cyl(hx, hy, hz - 0.06, 0.075, 0.16, 'z', M.steel, 12);                          // rotor hub
      armBar(hx, hy, hz + 0.04, -Math.PI / 2, 1.15);                                  // arm across the lane (horizontal)
      armBar(hx, hy, hz, Math.PI / 6, 0.62);                                          // angled arms down
      armBar(hx, hy, hz, -Math.PI / 6 - Math.PI, 0.62);
    }
  }
  decal(CT.stationSign('OLD MERCER ST', 'CLOSED 1978'), 4.2, py + 2.55, ZB + 0.03, 2.4, 0.6, { rough: 0.4 });
  for (const x of [-4, 3]) bulb(x, py + 3.1, -1.0, { i: 9, dist: 10, flicker: x === 3 ? 0.3 : 0 });
  prop('vintage_suitcase', -1.2, py, -2.4, 1.0, 0.3); prop('trashbag', 6.6, py, -2.6, 1.1, 0.4);

  // ===== Platform x 8..196: old tiled walls, cast-iron columns, boarded kiosk, tracks in front =====
  // platform shell (old station): tiled back wall with mosaic bands, ceiling slab + cross beams; no foreground I-beam columns
  // (the near-side columns sat right in front of the camera and blocked the view)
  box(8, 196, -0.6, py - 0.021, ZB, 1.3, M.dirtyConc, 2);
  box(8, 196, py - 0.02, py, ZB, 1.0, M.platform, 1.15);
  box(8, 196, py - 0.012, py + 0.012, 1.0, 1.32, M.edge, 0.32);
  box(8, 196, py - 0.08, py, 1.25, 1.42, M.dirtyConc, 1);
  K.trackBed(8, 196, { z0: 1.3, z1: ZF + 1, zc: 2.5 });
  box(8, 196, py, cy + 0.6, ZB - 0.4, ZB, oldTile, 1.2);
  box(8, 196, py + 2.0, py + 2.35, ZB, ZB + 0.02, M.band, 1);
  box(8, 196, py, py + 0.25, ZB, ZB + 0.03, M.band, 1);
  box(8, 196, cy, cy + 0.5, ZB, ZF + 1.5, M.layers, 3);
  for (let x = 9; x < 196; x += 3) box(x - 0.15, x + 0.15, cy - 0.35, cy, ZB, ZF + 1.4, M.green, 1);
  surf(8, 196, py, py, 'tile', { solidBelow: true }); ceil(8, 196, cy);
  // cast-iron columns on the platform (back half) with ornate capitals
  for (let x = 14; x < 194; x += 9) { cyl(x, py + 1.6, -2.3, 0.13, 3.2, 'y', iron, 14); box(x - 0.24, x + 0.24, py, py + 0.12, -2.54, -2.06, iron, 0.6); box(x - 0.26, x + 0.26, py + 3.05, py + 3.25, -2.56, -2.04, iron, 0.6); }
  // old mosaic name tablets + closed notices along the tiled wall
  for (const x of [22, 62, 104, 150, 184]) decal(CT.stationSign('OLD MERCER ST', 'M LINE · CLOSED 1978'), x, py + 2.65, ZB + 0.035, 2.6, 0.65, { rough: 0.4 });
  // boarded-up old news kiosk on the platform, x 84..90
  box(84, 90, py, py + 2.7, ZB + 0.02, ZB + 1.6, M.tie, 1); box(83.8, 90.2, py + 2.7, py + 2.9, ZB, ZB + 1.9, M.tie, 1);
  for (let i = 0; i < 4; i++) box(84.3 + i * 1.4, 85.5 + i * 1.4, py + 0.5, py + 2.2, ZB + 1.61, ZB + 1.65, ply, 0.9, { rotZ: (i % 2 ? 0.05 : -0.04) });
  decal(CT.textPanel(['NEWS · CANDY'], { w: 512, h: 120, bg: '#5a1d18', fg: '#ead9b0', border: null, font: 'bold 64px Helvetica, Arial' }), 87, py + 2.45, ZB + 1.66, 1.8, 0.36);
  // squatter camp near the end: mattress of cardboard, blankets (tarps), crates, suitcase, lantern bulb
  prop('cardboard_box_01', 170.5, py, -2.6, 1.4, 0.2); prop('cardboard_box_01', 172.2, py, -2.9, 1.2, -0.4);
  box(167.5, 170.2, py, py + 0.12, -3.1, -1.9, M.sand, 0.8); /* flattened cardboard bedding */
  prop('vintage_suitcase', 166.2, py, -2.7, 1.0, 1.2); prop('plastic_crate_03', 173.6, py, -2.4, 1.1, 0.3);
  prop('wooden_crate_01', 174.8, py, -2.8, 1.0, 0.1); prop('trashbag', 165.0, py, -3.0, 1.0, 0.8);
  bulb(170, py + 3.1, -1.4, { i: 10, dist: 10 });
  // benches (old wood slats on iron ends) against the back wall
  for (const bx of [34, 58, 118, 142]) { for (let s = 0; s < 3; s++) box(bx - 1, bx + 1, py + 0.42 + s * 0.005, py + 0.46, ZB + 0.35 + s * 0.13, ZB + 0.45 + s * 0.13, M.tie, 0.6); box(bx - 1, bx + 1, py + 0.5, py + 0.9, ZB + 0.25, ZB + 0.3, M.tie, 0.6); for (const lx of [bx - 0.85, bx + 0.85]) box(lx - 0.03, lx + 0.03, py, py + 0.9, ZB + 0.25, ZB + 0.45, iron, 0.4); }
  // fallen ceiling panels, broken tiles, puddles, posters
  propR('painted_wooden_bench', 96.5, py + 0.22, -1.2, 1, 1.45, 0.25, 0);
  propR('metal_trash_can', 47.3, py + 0.22, -2.0, 0.55, 0, 0.6, Math.PI / 2 - 0.05);
  [[28, 0], [52, 1], [76, 2], [124, 3], [160, 4]].forEach(([x, n]) => decal(CT.poster(n), x, py + 1.35, ZB + 0.03, 0.7, 1.05));
  [[40, 1], [70, 2], [112, 0], [156, 3]].forEach(([x, n]) => decal(CT.graffiti(n), x, py + 0.9 + (n % 2) * 0.5, ZB + 0.03, 2.4, 1.2, { rough: 0.5 }));
  // v10: dereliction dressing so the platform isn't an empty tiled strip (abandoned 1978: belongings, crates, chairs, rubbish)
  propR('vintage_suitcase', 18.5, py, -2.9, 1, 0, 0.5, 0); propR('cardboard_box_01', 20.2, py, -3.0, 1.1, 0, 1.1, 0);
  propR('plastic_monobloc_chair_01', 43.0, py, -2.4, 1, 0, 2.4, 0); propR('trashbag', 45.0, py, -3.0, 1.0, 0, 0.2, 0);
  propR('wooden_crate_01', 52.0, py, -2.9, 1.0, 0, 0.2, 0); propR('metal_toolbox', 53.0, py + 0.0, -1.6, 1, 0, 0.6, 0);
  propR('old_tyre', 64.5, py, -2.6, 1, 1.3, 0.3, 0); propR('compost_bags', 68.0, py, -3.0, 0.9, 0, 0.4, 0);
  propR('can_rusted', 92.5, py, -0.6, 1, Math.PI / 2, 1.1, 0); propR('plastic_bottle_gallon', 94.0, py + 0.08, 0.3, 1, Math.PI / 2, 0.3, 0);
  propR('vintage_suitcase', 110.0, py, -2.8, 1, 0, 1.9, Math.PI / 2); propR('trashbag', 112.0, py, -3.0, 1.0, 0, 0.8, 0);
  propR('plastic_crate_03', 126.0, py, -2.7, 1.1, 0, 0.3, 0); propR('cardboard_box_01', 127.2, py, -3.0, 1.0, 0, 1.4, 0);
  propR('plastic_monobloc_chair_01', 146.5, py + 0.25, -1.8, 1, 0, 1.0, Math.PI / 2);
  propR('trashbag', 157.0, py, -3.0, 1.1, 0, 2.1, 0.1); propR('wooden_crate_01', 159.0, py, -2.8, 0.9, 0, 0.5, 0);
  // boarded openings / old service doors in the tiled wall (timber over steel frames)
  for (const dx of [46, 116, 178]) { box(dx - 0.7, dx + 0.7, py, py + 2.3, ZB + 0.01, ZB + 0.06, M.steel, 1); for (let i = 0; i < 3; i++) box(dx - 0.62, dx + 0.62, py + 0.35 + i * 0.7, py + 0.6 + i * 0.7, ZB + 0.06, ZB + 0.1, ply, 0.9, { rotZ: (i % 2 ? 0.06 : -0.05) }); }
  // v10: floor litter (papers, wrappers, shards) across the platform and entrance, like Harlow's evacuation mess
  { let rs = 777; const rr = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
    const litM = new THREE.MeshStandardMaterial({ map: CT.litterAtlas(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85 });
    const geos = []; for (let i = 0; i < 8; i++) { const g = new THREE.PlaneGeometry(0.34, 0.34); g.rotateX(-Math.PI / 2); const uv = g.attributes.uv; const cx = (i % 4) / 4, cyy = 1 - (Math.floor(i / 4) + 1) / 2; for (let k = 0; k < uv.count; k++) uv.setXY(k, cx + uv.getX(k) / 4, cyy + uv.getY(k) / 2); geos.push(g); }
    const per = geos.map(() => []); const n = 420;
    for (let i = 0; i < n; i++) { const x = -6 + rr() * 201, z = ZB + 0.4 + rr() * 4.2; per[i % 8].push([x, py + 0.005, z, (rr() - 0.5) * 0.2, rr() * 6.28, (rr() - 0.5) * 0.2, 0.9 + rr() * 0.9]); }
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    per.forEach((it, i) => { if (!it.length) return; const im = new THREE.InstancedMesh(geos[i], litM, it.length); it.forEach((t, j) => { e.set(t[3], t[4], t[5]); q.setFromEuler(e); m4.compose(new THREE.Vector3(t[0], t[1], t[2]), q, new THREE.Vector3(t[6], t[6], t[6])); im.setMatrixAt(j, m4); }); im.receiveShadow = true; K.G.add(im); });
  }
  // lights: old caged bulbs on the columns, a few dead fluorescents hanging
  for (let x = 14; x < 194; x += 9) bulb(x + 0.3, py + 2.9, -2.0, { i: 11, dist: 11, flicker: (Math.round(x) % 27 === 14) ? 0.35 : 0 });
  for (const [x, f, d] of [[20, 0, 0], [44, 0.3, 0], [68, 0, 1], [92, 0, 0], [116, 0.2, 0], [140, 0, 0], [164, 0.4, 0], [188, 0, 1]]) fluo(x, cy - 0.2, -1.0, { i: 12, flicker: f, dead: d });
  // track bed in front: shallow standing water below the platform edge (1.1) — reads at the bottom of the frame

  // ===== doors between areas =====
  L.bdoorDefs = [{ id: 'm1', x: 72, kind: 'pry', mat: 'steel' }, { id: 'm2', x: 136, kind: 'barge', mat: 'wood' }];

  // exit: bricked-up stair + steel gate at 196 (v10: gate + closed notice so the end reads as a sealed exit, not a bare wall)
  box(195.6, 196.2, py, cy, ZB, ZF, M.brick, 1.5); wall(196, py - 1, cy + 2);
  bulb(190, cy - 0.5, -1.2, { i: 10, dist: 10 });
  box(195.35, 195.6, py, py + 2.7, -3.0, 0.2, iron, 0.8);            // steel gate frame across the sealed stair
  for (let i = 0; i < 9; i++) box(195.3, 195.36, py + 0.05, py + 2.65, -2.9 + i * 0.35, -2.86 + i * 0.35, M.steel, 0.4);
  box(195.28, 195.36, py + 1.25, py + 1.33, -3.0, 0.2, M.steel, 0.4);
  // v10: the notice on the gate itself is side-on and at the right edge of the frame; put the readable notice on the back wall just before the gate
  decal(CT.textPanel(['EXIT SEALED', '~NO WAY UP · MERCER ST CLOSED 1978'], { w: 768, h: 260, bg: '#e2dbc4', fg: '#4a0f0a', border: '#4a0f0a', font: 'bold 100px Helvetica, Arial', grimeAmt: 0.1 }), 190.6, py + 1.75, ZB + 0.04, 2.4, 0.8);

  // ===== data =====
  L.floatRanges = [];
  L.survivorSpots = [{ id: 'owen', name: 'Owen Briggs', role: 'squatter', x: 169, y: py, pose: 'sit', outfit: 1, model: 'commuter' }];
  L.pickupSpots = [{ kind: 'battery', x: -2, y: py }, { kind: 'prim', x: 30, y: py }, { kind: 'medkit', x: 60, y: py }, { kind: 'side', x: 100, y: py }, { kind: 'battery', x: 128, y: py }, { kind: 'medkit', x: 186, y: py }];
  L.checkpoints = [{ x: -3, y: py }, { x: 66, y: py }, { x: 130, y: py }];
  L.spawns = [{ type: 'stalker', x: 40, y: py }, { type: 'crawler', x: 108, y: cy - 0.3, ceil: true }, { type: 'stalker', x: 184, y: py }];
  L.triggers.push({ id: 'm_entry', x: 2, once: true }, { id: 'm_plat', x: 16, once: true }, { id: 'm_cp1', x: 66, once: true, cp: 1 }, { id: 'm_mid', x: 80, once: true }, { id: 'm_cp2', x: 130, once: true, cp: 2 }, { id: 'm_camp', x: 150, once: true }, { id: 'end', x: 192, once: true });
  L.chapterEnd = { x: 196 };
  serviceDoors(); floaters(); clearTroughs();
}
CHAPTER_BUILDERS[4] = mercer;
CHAPTER_BUILDERS.objectives[4] = (g) => { const s = g.survivors.find((x) => x.id === 'owen'); return s && s.following ? 'Escort Owen Briggs to the bricked-up exit stair at the end of the platform.' : 'Find the squatter hiding on the Old Mercer St platform.'; };

// ---------------- Chapter 5: OUTFALL — service tunnel climbing to the surface outfall (final chapter) ----------------
function outfall(K) {
  const { L, M, box, cyl, surf, wall, ceil, water, tunnelShell, decal, prop, propR, fluo, bulb, light, halo, floaters, serviceDoors, clearTroughs, ZB, ZF } = K;
  const conc = pbr('concrete_wall_006', { color: 0x8d8a80, key: 'ofc' });
  const moss = new THREE.MeshStandardMaterial({ color: 0x2f3d2a, roughness: 0.95 });
  const daylight = new THREE.MeshBasicMaterial({ color: 0xe8f1f6, fog: false });

  // ===== 1. Service junction (start) x -7..24, floor 0: concrete box culvert from Old Mercer St =====
  const C1 = 4.6;
  box(-8, 24, -0.6, 0, ZB, ZF + 1.5, M.rough, 2); surf(-7, 24, 0, 0, 'concrete', { solidBelow: true });
  tunnelShell(-7, 24, C1, { rib: 3.0, wall: conc }); ceil(-7, 24, C1 - 0.3);
  box(-7.6, -7, 0, C1, ZB, ZF, M.rough, 2); wall(-7, -1, 10);
  decal(CT.textPanel(['OUTFALL', '~SERVICE TUNNEL · TO THE SURFACE'], { w: 768, h: 240, bg: '#1d2b24', fg: '#e8dfc2', border: '#b39234', font: 'bold 80px Helvetica, Arial' }), 2.0, 2.9, ZB + 0.2, 2.6, 0.8);
  box(-5.6, -3.8, 0, 1.9, ZB + 0.05, ZB + 0.6, M.steel, 1); prop('power_box_01', -1.0, 1.7, ZB + 0.05, 1.1, 0);
  prop('korean_fire_extinguisher_01', 6.0, 0, ZB + 0.25, 1); prop('wooden_crate_01', 14.5, 0, ZB + 0.6, 1.0, 0.3);
  prop('painted_wooden_bench', -4.2, 0, ZB + 0.55, 1.0, 0); prop('Barrel_01', -6.2, 0, ZB + 0.6, 1.0, 0.4); prop('plastic_crate_03', 10.2, 0, ZB + 0.5, 1.0, 0.2);
  prop('cement_bag', 15.4, 0, ZB + 0.7, 1.0, 1.2); prop('metal_toolbox', -2.6, 0, ZB + 0.5, 1.0, 0.1); prop('utility_box_02', 11.0, 1.6, ZB + 0.05, 1.0, 0);
  // big outfall pipe mouth in the back wall
  cyl(19, 1.4, ZB + 0.25, 1.0, 0.5, 'z', M.rust, 24); cyl(19, 1.4, ZB + 0.45, 0.82, 0.2, 'z', new THREE.MeshBasicMaterial({ color: 0x050707 }), 24);
  for (const [x, f] of [[-3, 0], [8, 0.2], [18, 0]]) fluo(x, C1 - 0.2, -1.0, { i: 20, dist: 14, flicker: f });

  // ===== 2. Outfall tunnel x 24..86: raised concrete walkway (play lane) along the back, flow channel in front =====
  const C2 = 5.6, WY = 0.45;
  tunnelShell(24, 86, C2, { rib: 2.6, noBench: true, wall: conc }); ceil(24, 86, C2 - 0.3);
  box(24, 86, -0.8, WY, ZB, 0.5, M.dirtyConc, 2); surf(24, 86, WY, WY, 'concrete', { solidBelow: true });
  box(24, 86, WY - 0.04, WY, 0.38, 0.5, M.edge, 0.32);
  // steps up from the junction floor (0) to the walkway (0.45)
  for (let i = 0; i < 3; i++) { const sx = 24 + i * 0.45; box(sx, sx + 0.45, -0.8, 0.15 * (i + 1), ZB, 0.5, M.dirtyConc, 1); surf(sx, sx + 0.45, 0.15 * i, 0.15 * (i + 1), 'concrete'); }
  // channel in front: invert -0.45, water -0.12 (0.57 m below the walkway edge)
  box(24, 86, -1.0, -0.45, 0.5, ZF + 1.5, M.rough, 2);
  water(24, 86, -0.12, { visualOnly: true, z0: 0.5 });
  box(24, 86, -0.05, 0.06, 0.5, 0.51, moss, 1);  /* algae/tide line on the walkway face */
  // arched crown suggestion: stepped haunches
  for (const [dy, dz] of [[0.0, 0.0], [0.35, 0.45], [0.6, 1.1]]) box(24, 86, C2 - 0.3 - dy - 0.35, C2 - 0.3 - dy, ZB, ZB + 0.25 + dz, conc, 2);
  // large outfall pipe along the back wall on brackets
  { const g = new THREE.CylinderGeometry(0.38, 0.38, 62, 18); g.rotateZ(Math.PI / 2); g.translate(55, 3.9, ZB + 0.6); K.add(g, M.rust); }
  for (let x = 27; x < 86; x += 6) box(x - 0.07, x + 0.07, 3.45, 3.55, ZB, ZB + 0.65, M.steel, 1);
  for (const x of [36, 54, 72]) cyl(x, 3.9, ZB + 0.6, 0.44, 0.12, 'x', M.steel, 18);  /* pipe flanges */
  for (const [x, f] of [[30, 0], [42, 0.25], [54, 0], [66, 0.4], [78, 0]]) bulb(x, 3.2, ZB + 0.3, { i: 16, dist: 13, flicker: f });
  decal(CT.textPanel(['OUTFALL TUNNEL', '~4.8 M DIA. · BUILT 1931'], { w: 640, h: 220, bg: '#d8d2be', fg: '#1d2a22', border: '#1d2a22', font: 'bold 60px Helvetica, Arial' }), 48, 2.3, ZB + 0.03, 1.9, 0.66);
  decal(CT.graffiti(2), 70, 1.9, ZB + 0.03, 2.2, 1.1, { rough: 0.5 });
  propR('old_tyre', 40, -0.3, 2.2, 1, 1.2, 0.3, 0); propR('trashbag', 61, -0.1, 2.0, 1, 0, 0.4, 0);
  prop('wooden_crate_01', 33, WY, ZB + 0.6, 0.9, 0.2); prop('Barrel_01', 57.5, WY, ZB + 0.6, 0.95, 0); prop('metal_trash_can', 76, WY, ZB + 0.55, 0.6, 0);
  prop('korean_fire_extinguisher_01', 44.5, WY, ZB + 0.25, 1); prop('plastic_bottle_gallon', 63.5, WY, ZB + 0.4, 1, 0.5);
  L.bdoorDefs = [{ id: 'o1', x: 86, kind: 'pry', mat: 'steel' }];

  // ===== 3. Gate chamber x 86..140: sluice gate machinery, survivor (outfall maintenance worker) =====
  const C3 = 6.6;
  tunnelShell(86, 140, C3, { rib: 3.2, noBench: true, wall: conc }); ceil(86, 140, C3 - 0.3);
  box(86, 140, -0.8, WY, ZB, 0.5, M.dirtyConc, 2); surf(86, 140, WY, WY, 'concrete', { solidBelow: true });
  box(86, 140, WY - 0.04, WY, 0.38, 0.5, M.edge, 0.32);
  box(86, 140, -1.0, -0.45, 0.5, ZF + 1.5, M.rough, 2); water(86, 140, -0.12, { visualOnly: true, z0: 0.5 });
  // sluice gate in the back wall: steel gate plate in a concrete frame, lifting screw + gearbox on a platform above
  box(104, 111, WY, 4.6, ZB + 0.02, ZB + 0.12, M.blue, 1.2);
  for (let y = WY + 0.5; y < 4.5; y += 0.8) box(104, 111, y, y + 0.08, ZB + 0.12, ZB + 0.17, M.rust, 1);
  box(103.4, 104, WY, 5.4, ZB, ZB + 0.4, M.dirtyConc, 1); box(111, 111.6, WY, 5.4, ZB, ZB + 0.4, M.dirtyConc, 1); box(103.4, 111.6, 5.0, 5.4, ZB, ZB + 0.4, M.dirtyConc, 1);
  cyl(107.5, 5.6, ZB + 0.3, 0.07, 1.4, 'y', M.steel, 10); box(106.9, 108.1, 6.0, 6.5, ZB + 0.05, ZB + 0.6, M.green, 1);   /* spindle + gearbox */
  // handwheel on the gearbox front
  { const g = new THREE.TorusGeometry(0.42, 0.05, 8, 24); g.translate(107.5, 6.25, ZB + 0.66); K.add(g, M.rust); }
  decal(CT.textPanel(['SLUICE GATE 2', '~OUTFALL CHAMBER'], { w: 512, h: 200, bg: '#243028', fg: '#e3dcc4', border: '#b39234', font: 'bold 56px Helvetica, Arial' }), 97.5, 3.1, ZB + 0.03, 1.8, 0.7);
  // survivor camp-ish: crate, toolbox, thermos-ish can, blanket bag on the walkway
  prop('metal_toolbox', 119.5, WY, -2.6, 1.0, 0.4); prop('can_rusted', 120.4, WY, -2.2, 1.0, 0);
  prop('cardboard_box_01', 126.0, WY, -2.9, 1.1, 0.3); prop('vintage_suitcase', 116.5, WY, -2.8, 0.9, 1.0);
  prop('Barrel_01', 93.5, WY, ZB + 0.6, 1.0, 0); prop('utility_box_02', 95.5, 1.9, ZB + 0.05, 1.0, 0); prop('korean_fire_extinguisher_01', 131, WY, ZB + 0.25, 1); prop('painted_wooden_bench', 128.5, WY, ZB + 0.55, 1.0, 0);
  for (const [x, f, d] of [[92, 0, 0], [104, 0, 0], [116, 0.3, 0], [128, 0, 0], [136, 0, 1]]) fluo(x, C3 - 0.2, -1.0, { i: 16, flicker: f, dead: d });
  bulb(122, 3.4, ZB + 0.3, { i: 12, dist: 12 });
  L.bdoorDefs.push({ id: 'o2', x: 140, kind: 'barge', mat: 'steel' });

  // ===== 4. Rising tunnel to the surface x 140..200: walkway climbs 0.45 -> 2.25, daylight at the outfall mouth =====
  const C4 = 7.2, TOP = 2.25, R0 = 146, R1 = 184;
  const PA = 187.6, PB = 195.2, PT = TOP + 4.4;   /* daylight portal in the back wall at the outfall mouth */
  tunnelShell(140, PA - 0.5, C4, { rib: 3.0, noBench: true, wall: conc, noBack: true }); tunnelShell(PB + 0.5, 200, C4, { rib: 3.0, noBench: true, wall: conc, noBack: true }); ceil(140, 200, C4 - 0.3);
  box(140, PA, -0.6, C4 + 0.6, ZB - 0.4, ZB, conc, 3); box(PB, 200, -0.6, C4 + 0.6, ZB - 0.4, ZB, conc, 3); box(PA, PB, PT, C4 + 0.6, ZB - 0.4, ZB, conc, 3);
  box(140, R0, -0.8, WY, ZB, 0.5, M.dirtyConc, 2); surf(140, R0, WY, WY, 'concrete', { solidBelow: true });
  box(R0, R1, -0.8, WY, ZB, 0.5, M.dirtyConc, 2); surf(R0, R1, WY, TOP, 'concrete', { solidBelow: true });
  { // sloped top of the ramp
    const g = new THREE.BufferGeometry(); const z0 = ZB, z1 = 0.5;
    const v = [R0, WY, z0, R1, TOP, z0, R1, TOP, z1, R0, WY, z0, R1, TOP, z1, R0, WY, z1];
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); const uv = []; for (let i = 0; i < 6; i++) uv.push(v[i * 3] / 2, v[i * 3 + 2] / 2); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, M.dirtyConc); m.material.side = THREE.DoubleSide; m.receiveShadow = true; K.G.add(m); }
  box(R1, 200, -0.8, TOP, ZB, 0.5, M.dirtyConc, 2); surf(R1, 200, TOP, TOP, 'concrete', { solidBelow: true });
  // front edge strip along ramp
  // channel in front climbs with the ramp: invert -0.45 -> 1.25, water -0.12 -> 1.72 (still ~0.5 m under the walkway edge)
  const CIL = -0.45, CIH = 1.25, WL = -0.12, WH = 1.72;
  const slopeQuad = (xa, ya, xb, yb, z0, z1, mat, flip = false) => { const g = new THREE.BufferGeometry();
    const v = [xa, ya, z0, xb, yb, z0, xb, yb, z1, xa, ya, z0, xb, yb, z1, xa, ya, z1];
    if (flip) v.reverse();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); const uv = []; for (let i = 0; i < 6; i++) uv.push(v[i * 3] / 2, v[i * 3 + 2] / 2); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.material.side = THREE.DoubleSide; m.receiveShadow = true; K.G.add(m); return m; };
  box(140, R0, -1.0, CIL, 0.5, ZF + 1.5, M.rough, 2); water(140, R0, WL, { visualOnly: true, z0: 0.5 });
  box(R0, R1, -1.0, CIL, 0.5, ZF + 1.5, M.rough, 2); slopeQuad(R0, CIL, R1, CIH, 0.5, ZF + 1.5, M.rough);
  box(R1, 200, -1.0, CIH, 0.5, ZF + 1.5, M.rough, 2); water(R1, 200, WH, { visualOnly: true, z0: 0.5 });
  slopeQuad(R0, WL, R1, WH, 0.5, ZF + 1.5, M.water);
  // front skirt of the ramp walkway: closes the vertical face from the box top (WY) up to the sloped walkway edge
  { const g = new THREE.BufferGeometry(); const z = 0.5;
    const v = [R0, -0.8, z, R1, -0.8, z, R1, TOP, z, R0, -0.8, z, R1, TOP, z, R0, WY, z];
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); const uv = []; for (let i = 0; i < 6; i++) uv.push(v[i * 3] / 2, v[i * 3 + 1] / 2); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, M.dirtyConc); m.material.side = THREE.DoubleSide; m.receiveShadow = true; K.G.add(m); }
  // handrail along the ramp
  for (let i = 0; i <= 8; i++) { const x = R0 + (R1 - R0) * i / 8; const y = WY + (TOP - WY) * i / 8; box(x - 0.035, x + 0.035, y, y + 1.0, 0.36, 0.43, M.steel, 1); }
  { const g = new THREE.CylinderGeometry(0.035, 0.035, Math.hypot(R1 - R0, TOP - WY), 8); g.rotateZ(Math.PI / 2 - Math.atan2(TOP - WY, R1 - R0)); g.translate((R0 + R1) / 2, (WY + TOP) / 2 + 1.0, 0.395); K.add(g, M.steel); }
  for (const [x, f] of [[143, 0], [156, 0.3], [168, 0], [178, 0]]) bulb(x, 4.2, ZB + 0.3, { i: 10, dist: 12, flicker: f });
  // end wall: the tunnel keeps going, closed by a rusty steel sluice gate across the whole section
  box(199.2, 200, TOP, C4, ZB, ZF, M.steel, 1.5); wall(199.6, -1, 12);
  for (let y = TOP + 0.6; y < C4 - 0.3; y += 0.9) box(199.15, 199.2, y, y + 0.08, ZB, ZF, M.rust, 1);
  // outfall mouth: big daylight opening in the back wall (PA..PB) onto the riverbank, with a steel trash rack
  { const c = document.createElement('canvas'); c.width = 1024; c.height = 640; const g = c.getContext('2d');
    const sky = g.createLinearGradient(0, 0, 0, 400); sky.addColorStop(0, '#6f9fd0'); sky.addColorStop(0.55, '#bcd3e6'); sky.addColorStop(1, '#eef2ee'); g.fillStyle = sky; g.fillRect(0, 0, 1024, 420);
    // distant far bank: trees
    g.fillStyle = '#3f5238'; g.beginPath(); g.moveTo(0, 392);
    for (let x = 0; x <= 1024; x += 16) g.lineTo(x, 372 - 14 * Math.abs(Math.sin(x * 0.021)) - 8 * Math.abs(Math.sin(x * 0.067)));
    g.lineTo(1024, 420); g.lineTo(0, 420); g.closePath(); g.fill();
    // river
    const rv = g.createLinearGradient(0, 400, 0, 520); rv.addColorStop(0, '#8aa6b4'); rv.addColorStop(1, '#5f7f8c'); g.fillStyle = rv; g.fillRect(0, 400, 1024, 120);
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; for (let i = 0; i < 26; i++) { const y = 410 + i * 4, x = (i * 137) % 900; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 60 + (i % 5) * 18, y); g.stroke(); }
    // near bank: reeds + gravel slope up to the mouth
    const bk = g.createLinearGradient(0, 510, 0, 640); bk.addColorStop(0, '#7d7656'); bk.addColorStop(1, '#5a5640'); g.fillStyle = bk; g.fillRect(0, 510, 1024, 130);
    for (let x = 0; x < 1024; x += 9) { const h = 10 + ((x * 13) % 22); g.fillStyle = (x % 27 < 9) ? '#5d6240' : '#6d6a45'; g.beginPath(); g.moveTo(x, 548); g.lineTo(x + 3, 548 - h); g.lineTo(x + 5, 548); g.closePath(); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(PB - PA + 0.6, PT - TOP + 0.4), new THREE.MeshBasicMaterial({ map: t, fog: false })); pl.position.set((PA + PB) / 2, (TOP + PT) / 2 - 0.1, ZB - 2.6); K.G.add(pl);
    // reveals of the opening (concrete thickness) and a sill
    box(PA - 0.0, PA + 0.02, TOP, PT, ZB - 2.6, ZB, conc, 2); box(PB - 0.02, PB, TOP, PT, ZB - 2.6, ZB, conc, 2); box(PA, PB, PT - 0.02, PT, ZB - 2.6, ZB, conc, 2);
    box(PA, PB, TOP - 0.6, TOP, ZB - 2.6, ZB, M.dirtyConc, 2);
  }
  for (let x = PA + 0.3; x < PB - 0.1; x += 0.42) box(x - 0.035, x + 0.035, TOP - 0.1, PT, ZB - 0.08, ZB - 0.01, M.rust, 1);
  box(PA, PB, TOP + 2.1, TOP + 2.18, ZB - 0.1, ZB - 0.0, M.rust, 1);
  // concrete portal surround on the back wall face
  box(PA - 0.45, PA, TOP, PT + 0.45, ZB, ZB + 0.25, M.dirtyConc, 1.5); box(PB, PB + 0.45, TOP, PT + 0.45, ZB, ZB + 0.25, M.dirtyConc, 1.5); box(PA - 0.45, PB + 0.45, PT, PT + 0.45, ZB, ZB + 0.25, M.dirtyConc, 1.5);
  { const l = light(197.5, TOP + 2.2, -0.6, 0xdcecf6, 40, 26, { kind: 'flood' }); halo(l, 4.0, '220,236,246'); }
  light(192, TOP + 1.5, -1.5, 0xd4e6f0, 18, 16, { kind: 'flood' });

  // ===== data =====
  L.floatRanges = [];
  L.survivorSpots = [{ id: 'nadia', name: 'Nadia Serrano', role: 'outfall maintenance worker', female: true, x: 122, y: WY, pose: 'sit', outfit: 2, model: 'woman' }];
  L.pickupSpots = [{ kind: 'battery', x: -2, y: 0 }, { kind: 'prim', x: 30, y: WY }, { kind: 'medkit', x: 70, y: WY }, { kind: 'side', x: 100, y: WY }, { kind: 'battery', x: 132, y: WY }, { kind: 'medkit', x: 170, y: 1.6 }];
  L.checkpoints = [{ x: -3, y: 0 }, { x: 80, y: WY }, { x: 136, y: WY }];
  L.spawns = [{ type: 'stalker', x: 52, y: WY }, { type: 'wcrawler', x: 112, y: -0.12 }, { type: 'stalker', x: 160, y: 1.1 }];
  L.triggers.push({ id: 'o_entry', x: 2, once: true }, { id: 'o_tunnel', x: 28, once: true }, { id: 'o_cp1', x: 80, once: true, cp: 1 }, { id: 'o_chamber', x: 92, once: true }, { id: 'o_cp2', x: 136, once: true, cp: 2 }, { id: 'o_rise', x: 148, once: true }, { id: 'end', x: 186.5, once: true });
  L.chapterEnd = { x: 195 };   /* outro camera looks at ex-3.5 = 191.5, centred on the daylight portal */
  serviceDoors(); floaters(); clearTroughs();
}
CHAPTER_BUILDERS[5] = outfall;
CHAPTER_BUILDERS.objectives[5] = (g) => { const s = g.survivors.find((x) => x.id === 'nadia'); return s && s.following ? 'Escort Nadia Serrano up to the outfall and out into the daylight.' : 'Find the maintenance worker in the outfall gate chamber.'; };
