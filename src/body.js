// Realistic body: Quaternius "Universal Base Characters" (CC0) skinned meshes re-bound onto the
// Universal Animation Library skeleton the game animates, plus clothing built as skinned shells
// grown from the body surface (pants, boots, jacket, plate carrier, gloves, balaclava...).
import * as THREE from 'three';
import { A, pbr } from './assets.js';
import * as CT from './ctex.js';

const V3 = THREE.Vector3;
// UBC bone name -> UAL bone key (as used in Human.bones, i.e. sanitized and DEF- stripped)
export function mapName(n) {
  if (n === 'pelvis') return 'hips'; if (n === 'root') return 'root'; if (n === 'neck_01') return 'neck'; if (n === 'Head') return 'head';
  let m = n.match(/^spine_0(\d)$/); if (m) return 'spine00' + m[1];
  m = n.match(/^(clavicle|upperarm|lowerarm|hand|thigh|calf|foot|ball|ball_leaf)_(l|r)$/);
  if (m) return { clavicle: 'shoulder', upperarm: 'upper_arm', lowerarm: 'forearm', hand: 'hand', thigh: 'thigh', calf: 'shin', foot: 'foot', ball: 'toe', ball_leaf: 'toe' }[m[1]] + m[2].toUpperCase();
  m = n.match(/^(index|middle|ring|pinky)_0(\d)(_leaf)?_(l|r)$/); if (m) return 'f_' + m[1] + '0' + Math.min(3, +m[2]) + m[4].toUpperCase();
  m = n.match(/^thumb_0(\d)(_leaf)?_(l|r)$/); if (m) return 'thumb0' + Math.min(3, +m[1]) + m[3].toUpperCase();
  return null;
}
const ORDER = []; // canonical skeleton order (UAL keys)
const cache = {};
// --- value noise for fabric folds ---
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function vnoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf); let r = 0;
  for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++) r += hash(xi + a, yi + b, zi + c) * (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w);
  return r * 2 - 1;
}
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// normal-build arms: the UBC body has bodybuilder deltoids/biceps. Pull arm vertices radially toward the bone axis (shoulder cap, upper arm, forearm), blended so nothing tears.
function slimArms(B, J, gender) { const P = B.geo.attributes.position; const f = (gender === 'female' ? 0.93 : 1) * 1; const SD = globalThis.ARMSLIM ?? [0.72, 0.80, 0.72]; // upper arm, forearm, shoulder cap
  const v = new V3(), a = new V3(), b = new V3(), ab = new V3(), c = new V3(), d = new V3();
  for (const sd of ['L', 'R']) { const S = J['upper_arm' + sd], E = J['forearm' + sd], W = J['hand' + sd], C = J['shoulder' + sd]; if (!S || !E || !W) continue; const sg = sd === 'L' ? 1 : -1; const reach = Math.abs(W.x);
    for (let i = 0; i < P.count; i++) { const dn = B.dom[i] || ''; v.fromBufferAttribute(P, i); if (sg * v.x < Math.abs(S.x) - 0.075 || Math.abs(v.x) > reach + 0.02) continue; if (!/upperarm|lowerarm|clavicle|spine_03/.test(dn)) continue; if (/spine_03/.test(dn) && sg * v.x < Math.abs(S.x) - 0.02) continue;
      // segment shoulder->elbow, elbow->wrist
      const upper = v.y > E.y - 0.02 + 0 && Math.abs(v.x) < Math.abs(E.x) + 0.02 ? true : Math.abs(v.x) < Math.abs(E.x);
      if (upper) { a.copy(S); b.copy(E); } else { a.copy(E); b.copy(W); }
      ab.subVectors(b, a); let t = d.subVectors(v, a).dot(ab) / ab.lengthSq(); const tc = Math.min(1, Math.max(0, t)); c.copy(a).addScaledVector(ab, tc); d.subVectors(v, c);
      let k;
      if (upper) { // shoulder cap (t<0) eases in over the clavicle, biceps fullest at mid, tapers to the elbow
        const cap = 1 - Math.min(1, Math.max(0, (-t) / 0.45)); const ease = Math.min(1, Math.max(0, (t + 0.45) / 0.45));
        k = t < 0 ? 1 - (1 - SD[2]) * ease : 1 - (1 - SD[0]) * Math.min(1, 0.7 + 0.3 * Math.min(1, t / 0.2)) + (SD[0] - SD[0]) * 0; if (t >= 0.75) k = THREE.MathUtils.lerp(k, 1 - (1 - SD[1]) * 1, (t - 0.75) / 0.25); }
      else { k = 1 - (1 - SD[1]) * (1 - sstep(0.6, 1, t)); }
      k = Math.min(1, k * (gender === 'female' ? 1.05 : 1)); if (k >= 0.999) continue; d.multiplyScalar(k); v.copy(c).add(d); P.setXYZ(i, v.x, v.y, v.z); }
  } P.needsUpdate = true; }
export function parseUBC(gender, hipsY = 0.917) {
  if (cache[gender]) return cache[gender];
  const g = A.models['ubc_' + gender]; if (!g) return null;
  g.scene.updateMatrixWorld(true);
  let body = null; const extras = [];
  g.scene.traverse((o) => { if (o.isSkinnedMesh) { if (/Superhero/i.test(o.material.name)) body = o; else extras.push(o); } });
  const jw = {}; for (const b of body.skeleton.bones) jw[b.name] = b.getWorldPosition(new V3());
  const k = hipsY / jw.pelvis.y;
  const J = {}; for (const [n, p] of Object.entries(jw)) { const key = mapName(n); if (key && !/leaf/.test(n) && !J[key]) J[key] = p.clone().multiplyScalar(k); }
  for (const key of Object.keys(J)) if (!ORDER.includes(key)) ORDER.push(key);
  const bake = (mesh) => {
    const geo = mesh.geometry.clone(); geo.applyMatrix4(mesh.matrixWorld); geo.scale(k, k, k);
    const si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight; const ni = new Uint16Array(si.count * 4); const dom = new Array(si.count);
    for (let i = 0; i < si.count; i++) { let best = -1, bw = -1; for (let c = 0; c < 4; c++) { const nm = mesh.skeleton.bones[si.getComponent(i, c)].name; const key = mapName(nm) || 'hips'; let oi = ORDER.indexOf(key); if (oi < 0) { ORDER.push(key); oi = ORDER.length - 1; } ni[i * 4 + c] = oi; const w = sw.getComponent(i, c); if (w > bw) { bw = w; best = nm; } } dom[i] = best; }
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(ni, 4));
    if (!geo.attributes.normal) geo.computeVertexNormals();
    return { geo, dom, mat: mesh.material };
  };
  const B = bake(body); slimArms(B, J, gender); const ex = extras.map(bake);
  const res = { gender, k, J, body: B, extras: ex, shells: {} };
  return cache[gender] = res;
}
export { ORDER };

// ---------- shells ----------
// spec.sel(p, n, dom, i) -> offset (metres) or -1 to exclude. spec.fold = amplitude, spec.post(p, n, i) mutate
function makeShell(U, key, spec) {
  if (U.shells[key]) return U.shells[key];
  const src = U.body.geo; const P = src.attributes.position, N = src.attributes.normal; const cnt = P.count;
  const off = new Float32Array(cnt); const p = new V3(), n = new V3();
  for (let i = 0; i < cnt; i++) { p.fromBufferAttribute(P, i); n.fromBufferAttribute(N, i); off[i] = spec.sel(p, n, U.body.dom[i], i); }
  const idx = src.index; const keep = [];
  for (let t = 0; t < idx.count; t += 3) { const a = idx.getX(t), b = idx.getX(t + 1), c = idx.getX(t + 2); if (off[a] >= 0 && off[b] >= 0 && off[c] >= 0) keep.push(a, b, c); }
  const geo = src.clone(); const Q = geo.attributes.position; const uv = spec.uv ? new Float32Array(cnt * 2) : null;
  for (let i = 0; i < cnt; i++) {
    if (off[i] < 0) continue; p.fromBufferAttribute(P, i); n.fromBufferAttribute(N, i);
    let o = off[i]; if (spec.fold) o += spec.fold * (spec.foldAt ? spec.foldAt(p) : 1) * (0.6 * vnoise(p.x * 9, p.y * 14, p.z * 9) + 0.4 * vnoise(p.x * 23, p.y * 31, p.z * 23)) + spec.fold;
    p.addScaledVector(n, o); if (spec.post) spec.post(p, n, i); Q.setXYZ(i, p.x, p.y, p.z);
    if (uv) { const [u, v] = spec.uv(p, n); uv[i * 2] = u; uv[i * 2 + 1] = v; }
  }
  if (uv) geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (spec.smooth) { const nb = new Map(), ec = new Map(); const E = (a, b) => { const k = a < b ? a + '_' + b : b + '_' + a; ec.set(k, (ec.get(k) || 0) + 1); if (!nb.has(a)) nb.set(a, new Set()); if (!nb.has(b)) nb.set(b, new Set()); nb.get(a).add(b); nb.get(b).add(a); };
    for (let t = 0; t < keep.length; t += 3) { E(keep[t], keep[t + 1]); E(keep[t + 1], keep[t + 2]); E(keep[t + 2], keep[t]); }
    const fixed = new Set(); for (const [k, c] of ec) if (c === 1) { const [a, b] = k.split('_').map(Number); fixed.add(a); fixed.add(b); }
    const tmp = new V3(), acc = new V3();
    for (let it = 0; it < spec.smooth; it++) { const np = new Map(); for (const [i, set] of nb) { if (fixed.has(i) || (spec.smoothOnly && !spec.smoothOnly(i))) continue; acc.set(0, 0, 0); for (const j of set) acc.add(tmp.fromBufferAttribute(Q, j)); acc.multiplyScalar(1 / set.size); np.set(i, acc.clone()); }
      for (const [i, v] of np) { tmp.fromBufferAttribute(Q, i).lerp(v, 0.6); Q.setXYZ(i, tmp.x, tmp.y, tmp.z); } } }
  if (spec.edgeSmooth) { // smooth the open boundary loop along itself so cut edges read as a clean hem, not stair-steps
    const ec = new Map(); const K = (a, b) => (a < b ? a + '_' + b : b + '_' + a);
    for (let t = 0; t < keep.length; t += 3) for (const [a, b] of [[keep[t], keep[t + 1]], [keep[t + 1], keep[t + 2]], [keep[t + 2], keep[t]]]) ec.set(K(a, b), (ec.get(K(a, b)) || 0) + 1);
    const bn = new Map(); for (const [k, c] of ec) if (c === 1) { const [a, b] = k.split('_').map(Number); if (!bn.has(a)) bn.set(a, []); if (!bn.has(b)) bn.set(b, []); bn.get(a).push(b); bn.get(b).push(a); }
    const tmp = new V3(), acc = new V3();
    for (let it = 0; it < spec.edgeSmooth; it++) { const np = new Map(); for (const [i, l] of bn) { if (l.length !== 2) continue; acc.set(0, 0, 0); for (const j of l) acc.add(tmp.fromBufferAttribute(Q, j)); acc.multiplyScalar(0.5); np.set(i, acc.clone()); }
      for (const [i, v] of np) { tmp.fromBufferAttribute(Q, i).lerp(v, 0.5); Q.setXYZ(i, tmp.x, tmp.y, tmp.z); } } }
  geo.setIndex(keep); if (spec.fold || spec.renorm || spec.smooth) geo.computeVertexNormals();
  if (spec.fixNormals) { const QP = geo.attributes.position, QN = geo.attributes.normal; for (let i = 0; i < cnt; i++) spec.fixNormals(i, QP, QN); QN.needsUpdate = true; }
  geo.computeBoundingSphere();
  return U.shells[key] = geo;
}

// ---------- materials ----------
const matCache = {};
function texMat(set, color, { rep = 8, rough = null, ns = 1, metal = 0, key = '' } = {}) {
  const k = [set, color, rep, rough, ns, metal, key].join('|'); if (matCache[k]) return matCache[k];
  const m = pbr(set, { rx: rep, ry: rep, color, metal, rough, normalScale: ns, key: 'body' + key }).clone();
  m.aoMap = null; m.metalnessMap = null; m.metalness = metal; return matCache[k] = m;
}
export function skinMat(U, tone) {
  const base = U.body.mat; const m = base.clone(); m.color = new THREE.Color(tone || '#ffffff'); m.roughness = 0.62; m.metalness = 0; m.metalnessMap = null;
  return m;
}
function decalMat(tex, opts = {}) { return new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.35, roughness: opts.rough ?? 0.7, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: true, side: THREE.FrontSide }); }
let laceTex = null;
function laces() {
  if (laceTex) return laceTex; const c = document.createElement('canvas'); c.width = 128; c.height = 256; const x = c.getContext('2d');
  x.clearRect(0, 0, 128, 256);
  // tongue + eyelets + criss-cross laces
  x.fillStyle = 'rgba(28,26,24,1)'; x.beginPath(); x.moveTo(40, 0); x.lineTo(88, 0); x.lineTo(84, 256); x.lineTo(44, 256); x.fill();
  for (let i = 0; i < 9; i++) { const y = 18 + i * 26; x.strokeStyle = '#3a3630'; x.lineWidth = 7; x.beginPath(); x.moveTo(36, y); x.lineTo(92, y + 26); x.moveTo(92, y); x.lineTo(36, y + 26); x.stroke(); x.strokeStyle = '#57514a'; x.lineWidth = 2; x.stroke();
    for (const ex of [32, 96]) { x.fillStyle = '#8c8a84'; x.beginPath(); x.arc(ex, y, 5, 0, 7); x.fill(); x.fillStyle = '#111'; x.beginPath(); x.arc(ex, y, 2.5, 0, 7); x.fill(); } }
  laceTex = new THREE.CanvasTexture(c); laceTex.colorSpace = THREE.SRGBColorSpace; return laceTex;
}
const printCache = {};
function printTex(text, color = '#e8c33c', w = 512, h = 200, font = '900 160px Arial Black, Arial') {
  const k = text + color + w + h; if (printCache[k]) return printCache[k];
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  x.fillStyle = color; x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, h / 2 + 6);
  // wear: speckle the print
  x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 500; i++) { x.globalAlpha = Math.random() * 0.25; x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 2); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return printCache[k] = t;
}

// ---------- garment library ----------
// all specs are written against the fitted joint positions J (model space, metres)
function garments(U) {
  const J = U.J; const isF = U.gender === 'female';
  const legX = Math.abs(J.thighL.x), kneeY = J.shinL.y, ankY = J.footL.y, hipY = J.hips.y, waistY = J.spine001.y + 0.02, chestY = J.spine003.y, neckY = J.neck.y, wristX = Math.abs(J.handL.x), elbowX = Math.abs(J.forearmL.x), shX = Math.abs(J.upper_armL.x), headY = J.head.y;
  // pant legs hang as straight tubes instead of hugging calves/thighs
  const tube = (p, rKnee, rAnk, rHip) => { if (p.y > waistY - 0.06) return; const sd = p.x > 0 ? 'L' : 'R'; const K = J['shin' + sd], F = J['foot' + sd], H = J['thigh' + sd]; if (!K || !F || !H) return;
    const seg = p.y < K.y ? [K, F, rKnee, rAnk] : [H, K, rHip, rKnee]; const [A0, A1, r0, r1] = seg; const ab = new V3().subVectors(A1, A0); const t = Math.min(1, Math.max(0, new V3().subVectors(p, A0).dot(ab) / ab.lengthSq())); const c = A0.clone().addScaledVector(ab, t); const rv = new V3().subVectors(p, c); const r = rv.length(); const R = r0 + (r1 - r0) * t; if (r < R && r > 1e-4) p.copy(c.addScaledVector(rv, R / r)); };
  const legDom = (d) => /thigh|calf|pelvis/.test(d), footDom = (d) => /foot|ball/.test(d), armDom = (d) => /upperarm|lowerarm|clavicle/.test(d), torsoDom = (d) => /spine|clavicle|pelvis/.test(d), handDom = (d) => /hand|index|middle|ring|pinky|thumb/.test(d), headDom = (d) => /Head|neck/.test(d);
  const earW = new Map();
  const hcz = J.head.z + 0.01, eyeY = J.head.y + 0.094;
  const harnessSel = (p, d, crown) => { if (!/Head/.test(d)) return -1; const A = Math.abs(Math.atan2(p.x, p.z - hcz)); if (A < 0.95) return -1; const t = (A - 0.95) / (Math.PI - 0.95);
    if (A > 2.7 && Math.abs(p.x) < 0.03 && p.y > J.head.y + 0.0 && p.y < eyeY + 0.06) return 0.0095; // spider pad
    if (Math.abs(p.y - (eyeY + 0.022 + 0.032 * t)) < 0.009) return 0.0075; // temple strap
    if (Math.abs(p.y - (J.head.y + 0.036 - 0.03 * t)) < 0.009) return 0.0075; // cheek / nape strap
    if (crown && Math.abs(p.x) < 0.009 && p.y > eyeY + 0.05 && (p.z < hcz + 0.06)) return 0.0075; // crown strap to the pad
    return -1; };
  return {
    pants: { fold: 0.0055, foldAt: (p) => 0.7 + 0.9 * Math.exp(-(((p.y - kneeY) / 0.07) ** 2)) + 0.9 * Math.exp(-(((p.y - ankY - 0.12) / 0.06) ** 2)), post: (p) => tube(p, 0.075, 0.066, 0.092), sel: (p, n, d) => ((legDom(d) || (/spine_01/.test(d) && p.y < waistY)) && p.y > ankY + 0.06 && p.y < waistY + 0.015 ? 0.014 + 0.012 * sstep(ankY + 0.1, kneeY - 0.05, p.y) * (1 - sstep(hipY - 0.12, waistY, p.y)) + 0.006 * Math.max(0, Math.sin(p.y * 70)) * sstep(ankY + 0.06, ankY + 0.2, p.y) * (1 - sstep(kneeY - 0.1, kneeY - 0.02, p.y)) : -1) },
    pantsPost: null,
    jeans: { fold: 0.0025, post: (p) => tube(p, 0.064, 0.056, 0.082), sel: (p, n, d) => ((legDom(d) || (/spine_01/.test(d) && p.y < waistY)) && p.y > ankY + 0.035 && p.y < waistY ? 0.005 : -1) },
    kneepads: { renorm: true, sel: (p, n, d) => { if (!/calf|thigh/.test(d)) return -1; const dz = n.z; const dy = (p.y - (kneeY + 0.02)) / 0.08; const dx = (Math.abs(p.x) - legX) / 0.06; const r = Math.sqrt(dy * dy + dx * dx); if (r > 1 || dz < 0.15) return -1; return 0.024 + 0.016 * Math.sqrt(Math.max(0, 1 - r * r)) * sstep(0.15, 0.5, dz); } },
    boots: { renorm: true, sel: (p, n, d) => ((footDom(d) || /calf/.test(d)) && p.y < ankY + 0.15 ? 0.016 + 0.01 * sstep(ankY + 0.05, ankY + 0.15, p.y) + (p.y < 0.03 ? 0.004 : 0) + 0.005 * sstep(0.02, 0.06, p.z - J.footL.z) * (1 - sstep(0.04, 0.09, p.y)) : -1),
      post: (p, n) => { if (p.y < 0.028) { p.y = Math.min(p.y, 0.028) - 0.014; } } },
    sneakers: { renorm: true, sel: (p, n, d) => ((footDom(d) || /calf/.test(d)) && p.y < ankY + 0.03 ? 0.006 + (p.y < 0.025 ? 0.004 : 0) : -1), post: (p) => { if (p.y < 0.022) p.y -= 0.01; } },
    lace: { uv: (p) => { const s = p.x > 0 ? 1 : -1; return [0.5 + (p.x - s * Math.abs(J.footL.x)) / 0.075, (p.y - (ankY - 0.045)) / 0.2]; },
      sel: (p, n, d) => ((footDom(d) || /calf/.test(d)) && p.y < ankY + 0.15 && p.y > ankY - 0.05 && n.z > 0.35 && Math.abs(Math.abs(p.x) - Math.abs(J.footL.x)) < 0.045 ? 0.0185 + 0.01 * sstep(ankY + 0.05, ankY + 0.15, p.y) + 0.005 * sstep(0.02, 0.06, p.z - J.footL.z) * (1 - sstep(0.04, 0.09, p.y)) : -1) },
    jacket: { fold: 0.003, foldAt: (p) => 1 - sstep(neckY - 0.08, neckY - 0.02, p.y), sel: (p, n, d) => ((torsoDom(d) || armDom(d) || (/neck/.test(d) && p.y < neckY - 0.012)) && !handDom(d) && p.y < neckY + 0.07 && Math.abs(p.x) < wristX - 0.012 && p.y > hipY - 0.03 && !(/pelvis/.test(d) && p.y < hipY + 0.04) ? (0.016 + 0.005 * sstep(elbowX - 0.1, elbowX, Math.abs(p.x))) * (1 - 0.25 * sstep(neckY - 0.03, neckY + 0.01, p.y)) * (1 - 0.5 * sstep(wristX - 0.16, wristX - 0.04, Math.abs(p.x))) : -1) },
    tshirt: { fold: 0.0018, sel: (p, n, d) => ((torsoDom(d) || armDom(d)) && !handDom(d) && Math.abs(p.x) < shX + 0.13 && p.y > hipY + 0.02 && p.y < neckY - 0.01 ? 0.005 : -1) },
    hoodie: { fold: 0.003, sel: (p, n, d) => ((torsoDom(d) || armDom(d) || (/neck/.test(d) && p.y < neckY + 0.03)) && !handDom(d) && Math.abs(p.x) < wristX - 0.02 && p.y > hipY - 0.04 ? 0.014 : -1) },
    vest: { renorm: true, sel: (p, n, d) => { if (!(torsoDom(d) || /clavicle/.test(d)) || Math.abs(p.x) > shX - 0.035 || p.y < waistY + 0.03 || p.y > chestY + 0.11) return -1; const edge = Math.min((shX - 0.035 - Math.abs(p.x)) / 0.04, (p.y - waistY - 0.03) / 0.04, (chestY + 0.11 - p.y) / 0.04, 1); return 0.012 + 0.034 * sstep(0, 1, edge); }, edgeSmooth: 12,
      post: (p, n) => { const fz = J.spine003.z + 0.185, bz = J.spine003.z - 0.185; if (n.z > 0.55 && Math.abs(p.x) < 0.14) p.z = Math.max(p.z, fz - 0.03 * (Math.abs(p.x) / 0.14) ** 2); if (n.z < -0.55 && Math.abs(p.x) < 0.14 && p.y > chestY - 0.12) p.z = Math.min(p.z, bz + 0.03 * (Math.abs(p.x) / 0.14) ** 2); } },
    belt: { renorm: true, sel: (p, n, d) => ((/pelvis|spine_01/.test(d)) && Math.abs(p.y - (waistY - 0.035)) < 0.024 ? 0.021 : -1) },
    // thick tactical glove: fuller palm, padded fingers, raised knuckle guard, gauntlet cuff pulled over the tapered sleeve end
    gloves: { renorm: true, sel: (p, n, d) => { const ax = Math.abs(p.x); if (!(handDom(d) || (/lowerarm/.test(d) && ax > wristX - 0.075))) return -1; if (!handDom(d)) return 0.0115 + 0.0015 * sstep(wristX - 0.07, wristX - 0.06, ax);
      const fing = /index|middle|ring|pinky|thumb/.test(d); let o = fing ? (window.GFO ?? 0.0032) : 0.0058; o += 0.0055 * sstep(wristX + 0.03, wristX - 0.02, ax);
      if (!/thumb/.test(d) && n.y > 0.35 && ax > wristX + 0.07 && ax < wristX + 0.115) o += 0.0042 * sstep(0.35, 0.7, n.y); return o; } },
    cuff: { renorm: true, sel: (p, n, d) => (/lowerarm/.test(d) && Math.abs(p.x) > wristX - 0.075 && Math.abs(p.x) < wristX - 0.055 ? 0.0122 : -1) },
    kneestrap: { renorm: true, post: (p) => tube(p, 0.088, 0.08, 0.104), sel: (p, n, d) => (legDom(d) && (Math.abs(p.y - (kneeY + 0.105)) < 0.024 || Math.abs(p.y - (kneeY - 0.085)) < 0.024) ? 0.052 : -1) },
    maskface: { renorm: true, smooth: 10, edgeSmooth: 8, sel: (p, n, d) => { if (!/Head/.test(d) || p.z < J.head.z + 0.0 || n.z < -0.25) return -1; const fy = J.head.y + 0.057, r = Math.hypot(p.x / 0.08, (p.y - fy) / (p.y > fy ? (window.MTOP ?? 0.074) : 0.088)); if (r > 1) return -1;
      const cup = Math.hypot(p.x / 0.05, (p.y - (J.head.y + 0.03)) / 0.045); const nose = Math.exp(-((p.x / 0.024) ** 2 + ((p.y - (J.head.y + 0.062)) / 0.03) ** 2)); return 0.0028 + (0.0175 * sstep(1, 0.8, r) + 0.007 * sstep(1, 0.3, cup)) * (1 - 0.75 * nose) + 0.004 * Math.exp(-(((r - 0.88) / 0.05) ** 2)); } },
    // spider harness bands (selected on the skull behind the mask edge; offset just above the balaclava)
    harness: { renorm: true, edgeSmooth: 10, sel: (p, n, d) => harnessSel(p, d, true) },
    harnessLow: { renorm: true, edgeSmooth: 10, sel: (p, n, d) => harnessSel(p, d, false) },
    // player head: the ears are flattened into the skull line (no ear shape under the hood)
    bala: { renorm: true, fixNormals: (i, P, N) => { const w = earW.get(i); if (!w) return; const x = P.getX(i); const n = new V3(N.getX(i), N.getY(i), N.getZ(i)).lerp(new V3(Math.sign(x), 0, 0.03), w).normalize(); N.setXYZ(i, n.x, n.y, n.z); },
      post: (p, n, i) => { const hy = J.head.y, hz = J.head.z; const ss = (a, b, x) => sstep(a, b, x); const w = ss(hy + 0.005, hy + 0.025, p.y) * (1 - ss(hy + 0.115, hy + 0.135, p.y)) * ss(hz - 0.05, hz - 0.035, p.z) * (1 - ss(hz + 0.022, hz + 0.036, p.z));
        if (w <= 0 || Math.abs(p.x) < 0.04) return; const T = 0.0665; p.x = Math.sign(p.x) * (Math.abs(p.x) + (T - Math.abs(p.x)) * w); earW.set(i, w); }, sel: (p, n, d) => (headDom(d) || (/spine_03|clavicle/.test(d) && p.y > neckY - 0.065 && Math.abs(p.x) < 0.13) ? 0.0045 : -1) },
    balaneck: { sel: (p, n, d) => (((headDom(d) && p.y < J.head.y + (window.BNY ?? 0.02)) || (/spine_03|clavicle/.test(d) && p.y > neckY - 0.065 && Math.abs(p.x) < 0.13)) ? 0.0045 : -1) },
    hood: { fold: 0.004, sel: (p, n, d) => (headDom(d) && p.y > neckY - 0.06 ? 0.018 + 0.03 * sstep(headY, headY + 0.25, p.y) * (n.z < 0.2 ? 1 : 0.2) : -1) },
    printBack: { uv: (p) => [1 - (p.x + 0.17) / 0.34, (p.y - (chestY - 0.1)) / 0.15], sel: (p, n, d) => (torsoDom(d) && n.z < -0.4 && Math.abs(p.x) < 0.17 && p.y > chestY - 0.1 && p.y < chestY + 0.05 ? -2 : -1) },
  };
}
export function shellGeo(U, name, base = 0) {
  const G = garments(U); const spec = G[name];
  if (name === 'printBack') { const off = base; return makeShell(U, name + base, { ...spec, sel: (p, n, d) => (spec.sel(p, n, d) === -2 ? off : -1) }); }
  return makeShell(U, name, spec);
}
export function hairGeo(id) { const g = A.models['hair_' + id] || A.models[id]; if (!g) return null; let m = null; g.scene.traverse((o) => { if (o.isMesh && !m) m = o; }); return m; }

// build realistic body meshes onto a Human (UAL skeleton). Returns {skeleton, meshes:[]}
export function fitHuman(h, gender) {
  const U = parseUBC(gender, h.rest.hips.y); if (!U) return null;
  h.model.updateMatrixWorld(true);
  const visit = (b) => {
    if (b.isBone) { const key = b.name.replace('DEF-', ''); const t = U.J[key]; if (t) { const w = h.model.localToWorld(t.clone()); b.parent.updateMatrixWorld(true); b.position.copy(b.parent.worldToLocal(w)); b.updateMatrixWorld(true); } }
    for (const c of b.children) visit(c);
  };
  visit(h.model);
  for (const b of Object.values(h.bones)) { b.userData.q0 = b.quaternion.clone(); b.userData.p0 = b.position.clone(); }
  h.model.updateMatrixWorld(true);
  const bones = ORDER.map((k) => h.bones[k] || h.bones.hips);
  const skeleton = new THREE.Skeleton(bones);
  h.U = U; h.skel = skeleton; h.bodyMeshes = []; h.bindM = h.model.matrixWorld.clone();
  return U;
}
// v7: MyChief gear GLBs skinned to ubc_male's skeleton (same bone names + bind pose) -> baked into the same canonical skeleton order as the body.
// push: grow the garment along its normals (metres) so it sits over our cloth shells instead of clipping through them.
const gearCache = {};
export function gearGeo(U, name, push = 0) {
  const ck = U.gender + '|' + name + '|' + push; if (gearCache[ck]) return gearCache[ck];
  const g = A.models[name]; if (!g) return null; g.scene.updateMatrixWorld(true); const out = [];
  g.scene.traverse((mesh) => { if (!mesh.isSkinnedMesh) return;
    const geo = mesh.geometry.clone(); geo.applyMatrix4(mesh.matrixWorld); geo.scale(U.k, U.k, U.k); if (!geo.attributes.normal) geo.computeVertexNormals();
    if (push) { const P = geo.attributes.position, N = geo.attributes.normal; for (let i = 0; i < P.count; i++) P.setXYZ(i, P.getX(i) + N.getX(i) * push, P.getY(i) + N.getY(i) * push, P.getZ(i) + N.getZ(i) * push); P.needsUpdate = true; }
    const si = geo.attributes.skinIndex; const ni = new Uint16Array(si.count * 4);
    for (let i = 0; i < si.count; i++) for (let c = 0; c < 4; c++) { const key = mapName(mesh.skeleton.bones[si.getComponent(i, c)].name) || 'hips'; let oi = ORDER.indexOf(key); if (oi < 0) { ORDER.push(key); oi = ORDER.length - 1; } ni[i * 4 + c] = oi; }
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(ni, 4)); out.push({ geo, mat: mesh.material }); });
  return gearCache[ck] = out;
}
export function addSkinned(h, geo, mat, { shadow = true, order = 0 } = {}) {
  const m = new THREE.SkinnedMesh(geo, mat); m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = true; m.renderOrder = order;
  h.model.add(m); h.model.updateMatrixWorld(true); m.bind(h.skel, h.bindM || m.matrixWorld); h.bodyMeshes.push(m); return m;
}
export { texMat, decalMat, laces, printTex };

// creature proportions: radial scaling of vertices around their dominant bone segment
const CHILD = { hips: 'spine001', spine001: 'spine002', spine002: 'spine003', spine003: 'neck', neck: 'head', shoulderL: 'upper_armL', shoulderR: 'upper_armR', upper_armL: 'forearmL', upper_armR: 'forearmR', forearmL: 'handL', forearmR: 'handR', handL: 'f_middle01L', handR: 'f_middle01R', thighL: 'shinL', thighR: 'shinR', shinL: 'footL', shinR: 'footR', footL: 'toeL', footR: 'toeR' };
function regionKey(k) { if (/head/.test(k)) return 'head'; if (/neck/.test(k)) return 'neck'; if (/(hand|f_|thumb)/.test(k)) return 'hand'; if (/(upper_arm|forearm)/.test(k)) return 'arm'; if (/(shoulder|spine)/.test(k)) return 'torso'; if (/hips/.test(k)) return 'hips'; if (/(toe|foot)/.test(k)) return 'foot'; return 'leg'; }
const girthCache = {};
export function girthGeo(U, G, kind) {
  const ck = U.gender + kind; if (girthCache[ck]) return girthCache[ck];
  const geo = U.body.geo.clone(); const P = geo.attributes.position; const v = new V3(), a = new V3(), ab = new V3();
  const J = U.J; const headTop = J.head.clone().add(new V3(0, 0.18, 0));
  for (let i = 0; i < P.count; i++) {
    const key = mapName(U.body.dom[i]) || 'hips'; const f = G[regionKey(key)]; if (!f || f === 1) continue;
    const p0 = J[key]; if (!p0) continue; const q = key === 'head' ? headTop : J[CHILD[key]] || (/f_|thumb/.test(key) ? null : null); if (!q) continue;
    v.fromBufferAttribute(P, i); ab.subVectors(q, p0); const t = Math.max(0, Math.min(1, v.clone().sub(p0).dot(ab) / Math.max(1e-6, ab.lengthSq()))); a.copy(p0).addScaledVector(ab, t);
    v.sub(a).multiplyScalar(f).add(a); P.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals(); return girthCache[ck] = geo;
}
