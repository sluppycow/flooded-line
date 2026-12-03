import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
// Texture sets (Poly Haven CC0). Each has _diff, _nor, _arm (AO/rough/metal packed in R/G/B).
export const TEX_SETS = ['long_white_tiles', 'dirty_concrete', 'concrete_wall_006', 'worn_tile_floor', 'gravel_floor_02', 'rusty_metal_02', 'rusty_painted_metal', 'metal_grate_rusty', 'green_metal_rust', 'dark_brick_wall', 'rubber_tiles', 'concrete_layers', 'painted_metal_shutter', 'blue_metal_plate', 'rough_concrete', 'acg_jeans', 'acg_cordura', 'acg_cloth', 'acg_leather', 'acg_rubber', 'mc_tile_wet', 'mc_concrete', 'mc_rust', 'mc_plate', 'mc_floor_wet', 'ph_walnut'];
export const MODELS = ['ar_carbine_base', 'mc_vest', 'mc_pants', 'mc_boots', 'mc_gp5', 'mc_gloves_s', 'rev44', 'mc_smg', 'db_shotgun', 'service_pistol', 'bolt_action_rifle_7_62', 'mc_main_monster', 'mc_mon_drowned', 'mc_mon_gaunt', 'mc_spider', 'trashbag', 'painted_wooden_bench', 'cement_bag', 'old_tyre', 'can_rusted', 'plastic_bottle_gallon', 'vintage_suitcase', 'concrete_road_barrier', 'wooden_crate_01', 'rubber_boots', 'plastic_monobloc_chair_01', 'compost_bags', 'agent_rig', 'mc_pistol', 'mc_light', 'mc_shotgun', 'mc_knee', 'mc_mask', 'mounted_fluorescent_lights', 'WetFloorSign_01', 'metal_trash_can', 'power_box_01', 'korean_fire_extinguisher_01', 'cardboard_box_01', 'security_light', 'caged_hanging_light', 'utility_box_02', 'fire_alarm', 'plastic_crate_03', 'water_manhole_cover', 'Barrel_01', 'ammo_box', 'medical_box', 'metal_toolbox', 'ubc_male', 'ubc_female', 'hair_hair_long', 'hair_hair_simpleparted', 'hair_hair_buzzed', 'hair_hair_beard', 'hair_eyebrows_female'];
const tl = new THREE.TextureLoader();
const gl = new GLTFLoader();
export const A = { tex: {}, models: {}, anims: [] , maxAniso: 1 };
export async function loadAll(quality, onProgress) {
  const res = quality === 'low' ? '512' : '1k';
  const jobs = [];
  let done = 0; const total = TEX_SETS.length * 3 + MODELS.length;
  const tick = () => onProgress && onProgress(++done / total);
  for (const s of TEX_SETS) for (const m of ['diff', 'nor', 'arm']) jobs.push(new Promise((ok) => {
    tl.load(`assets/tex/${res}/${s}_${m}.jpg`, (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; if (m === 'diff') t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = A.maxAniso; (A.tex[s] ||= {})[m] = t; tick(); ok(); }, undefined, () => { console.warn('tex fail', s, m); tick(); ok(); });
  }));
  for (const m of MODELS) jobs.push(new Promise((ok) => gl.load(`assets/models/${m}.glb`, (g) => { A.models[m] = g; if (m === 'agent_rig') A.anims = g.animations.map((c) => new THREE.AnimationClip(c.name, c.duration, c.tracks.filter((t) => t.name.endsWith('.quaternion') || (t.name.endsWith('.position') && /(DEF-hips|root)\./.test(t.name))))); tick(); ok(); }, undefined, (e) => { console.warn('model fail', m, e); tick(); ok(); })));
  await Promise.all(jobs);
  // v7: a dropped request (flaky mobile network / memory pressure) used to leave e.g. the character rig undefined -> crash in new Human(). Retry misses one at a time.
  for (let tries = 1; tries <= 3; tries++) { const miss = MODELS.filter((m) => !A.models[m]); if (!miss.length) break;
    for (const m of miss) await new Promise((ok) => gl.load(`assets/models/${m}.glb?r=${tries}`, (g) => { A.models[m] = g; if (m === 'agent_rig') A.anims = g.animations.map((c) => new THREE.AnimationClip(c.name, c.duration, c.tracks.filter((t) => t.name.endsWith('.quaternion') || (t.name.endsWith('.position') && /(DEF-hips|root)\./.test(t.name))))); ok(); }, undefined, () => ok())); }
}
// PBR material from a texture set with world-scale repeat.
const matCache = new Map();
export function pbr(set, { rx = 1, ry = 1, color = 0xffffff, rot = 0, metal = null, rough = null, normalScale = 1, key = '' } = {}) {
  const ck = [set, rx, ry, color, rot, metal, rough, normalScale, key].join('|');
  if (matCache.has(ck)) return matCache.get(ck);
  const T = A.tex[set] || {};
  const cl = (t) => { if (!t) return null; const c = t.clone(); c.repeat.set(rx, ry); c.rotation = rot; c.center.set(0.5, 0.5); c.needsUpdate = true; return c; };
  const arm = cl(T.arm);
  const m = new THREE.MeshStandardMaterial({ map: cl(T.diff), normalMap: cl(T.nor), roughnessMap: arm, metalnessMap: metal === null ? arm : null, aoMap: arm, aoMapIntensity: 0.8, color, roughness: rough ?? 1, metalness: metal ?? 1 });
  m.normalScale.set(normalScale, normalScale);
  matCache.set(ck, m); return m;
}
export function cloneModel(name) {
  const g = A.models[name]; if (!g) { const o = new THREE.Group(); o.userData.missing = true; return o; }
  const o = g.scene.clone(true);
  o.traverse((c) => { if (c.isMesh) { c.castShadow = false; c.receiveShadow = true; } });
  return o;
}
