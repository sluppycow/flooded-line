// v9: chapters 2-5 (after the Harlow Line). Built with the shared kit from level.js (same materials, collision data, water rules).
import * as THREE from 'three';
import { CHAPTER_BUILDERS } from './level.js';
import * as CT from './ctex.js';

// ---------------- Chapter 2: CALDER YARD — flooded rail maintenance depot ----------------
function yard(K) {
  const { L, M, box, cyl, surf, wall, ceil, ladder, water, trough, tunnelShell, foreground, decal, prop, fluo, bulb, light, halo, floaters, serviceDoors, clearTroughs, ZB, ZF } = K;
  const G = K.G;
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

  // ===== Depot hall x 6..70: tall steel-truss shed over two tracks, inspection pit 30..52 =====
  const HC = 7.2;
  tunnelShell(6, 70, HC, { rib: 4.0, noBench: true });
  // side bench (raised concrete walkway) along the back wall, 0.6 high
  box(6, 70, 0, 0.6, ZB, ZB + 1.3, M.dirtyConc, 2); surf(6, 70, 0.6, 0.6, 'concrete', { solidBelow: true });
  // track 1 (near, z -1.2..0.6) at grade, inspection pit under it 30..52
  box(6, 30, -0.6, 0, ZB + 1.3, 1.2, M.gravel, 1.6); surf(6, 30, 0, 0, 'gravel', { solidBelow: true });
  // pit: drops 1.4 m, flooded to -0.35 (1.05 m below the rail edge) — rails continue on steel beams over the pit
  box(30, 52, -2.0, -1.4, ZB + 1.3, 1.2, M.dirtyConc, 2); box(29.6, 30, -1.6, 0.2, ZB + 1.3, 1.2, M.dirtyConc, 2); box(52, 52.4, -1.6, 0.2, ZB + 1.3, 1.2, M.dirtyConc, 2);
  surf(30, 52, -1.4, -1.4, 'concrete'); water(30, 52, -0.35);
  for (const rz of [-0.9, 0.1]) { box(29.6, 52.4, 0.02, 0.2, rz - 0.12, rz + 0.12, M.steel, 1); box(29.6, 52.4, 0.2, 0.3, rz - 0.04, rz + 0.04, M.rail, 1); }
  wall(30, -1.6, 1.0, { deep: true }); wall(52, -1.6, 1.0, { deep: true });
  box(52, 70, -0.6, 0, ZB + 1.3, 1.2, M.gravel, 1.6); surf(52, 70, 0, 0, 'gravel', { solidBelow: true });
  ceil(6, 70, HC - 0.3);
  foreground(6, 70, { ibeam: true, step: 8, off: 4, top: HC });
  // roof trusses (diagonal braces between the ribs)
  for (let x = 8; x < 68; x += 4.0) { box(x, x + 4.0, HC - 0.9, HC - 0.82, ZB + 0.05, ZB + 0.12, M.steel, 1, { rotZ: 0.2 }); }
  // sodium high-bay lamps
  for (const [x, f] of [[10, 0], [22, 0.2], [34, 0], [46, 0.5], [58, 0], [66, 0.3]]) { const l = light(x, HC - 1.0, -0.6, 0xffc27a, 14, 16, { flicker: f, kind: 'sodium' }); halo(l, 3.0, '255,190,120'); cyl(x, HC - 0.6, -0.6, 0.03, 0.8, 'y', M.steel); }
  // stored work equipment on the bench: cable drums, welding cart, jacks
  prop('Barrel_01', 14, 0.6, ZB + 0.6, 1.0); prop('Barrel_01', 14.9, 0.6, ZB + 0.55, 1.0, 0.6); prop('metal_toolbox', 25, 0.6, ZB + 0.6, 1.1, 0.4);
  decal(CT.textPanel(['DANGER', '~INSPECTION PIT · DEEP WATER'], { w: 512, h: 220, bg: '#e8c322', fg: '#141414', border: '#141414' }), 28.2, 1.9, ZB + 0.03, 1.3, 0.56);
  decal(CT.graffiti(5), 60, 2.0, ZB + 0.03, 2.4, 1.2, { rough: 0.5 });
  // service door between hall and the yard: pry
  L.bdoorDefs = [{ id: 'y1', x: 70, kind: 'pry', mat: 'steel' }];

  // ===== Open yard / storage tracks x 70..140, flooded trough 92..118 =====
  const YC = 9.0; // open-air: no ceiling slab overhead, only a dark sky plane far up
  box(70, 140, -0.6, 0, ZB, ZF, M.gravel, 1.8); surf(70, 92, 0, 0, 'gravel', { solidBelow: true }); surf(118, 140, 0, 0, 'gravel', { solidBelow: true });
  box(70, 140, 0, 3.4, ZB - 0.4, ZB, M.brick, 2.2); // depot back wall (brick) of the sheds behind the yard
  trough(92, 118);
  // stored rolling stock silhouettes on a siding behind, against the back wall
  for (const [a, b] of [[74, 86], [122, 136]]) { box(a, b, 0.5, 3.3, ZB + 0.1, ZB + 0.2 + 1.6, M.rust, 2); box(a, b, 3.3, 3.55, ZB + 0.1, ZB + 1.9, M.steel, 2); for (let x = a + 1.2; x < b - 0.8; x += 2.0) box(x, x + 1.1, 1.9, 2.8, ZB + 1.8, ZB + 1.82, M.glass, 1); box(a + 1.5, a + 2.6, 0, 0.5, ZB + 0.3, ZB + 1.6, M.steel, 1); box(b - 2.6, b - 1.5, 0, 0.5, ZB + 0.3, ZB + 1.6, M.steel, 1); }
  // yard floodlight masts
  for (const x of [80, 110, 134]) { cyl(x, 4.5, ZB + 0.4, 0.12, 9, 'y', M.steel); box(x - 0.9, x + 0.9, 8.8, 9.1, ZB + 0.3, ZB + 0.55, M.steel, 1); const l = light(x, 8.6, ZB + 1.2, 0xfff1d8, 22, 26, { kind: 'flood' }); halo(l, 3.2); }
  for (const x of [76, 88, 122]) bulb(x, 3.3, ZB + 0.25, { i: 6, dist: 9 });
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
  L.floatRanges = [[30.4, 51.6], [92.6, 117.4]];
  L.survivorSpots = [{ id: 'luis', name: 'Luis Ortega', role: 'yard mechanic', x: 181, y: 0, pose: 'crouch', outfit: 2, model: 'worker' }];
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
