// Procedural all-fours locomotion for the two crawlers (ceiling crawler, water crawler).
// The mannequin has no crawl clips, so while a crawler moves, idles or rushes the whole body is posed here:
// torso horizontal, hands and feet planted in the world (stance = fixed world x, swing = arc to the next foothold),
// driven by distance travelled so nothing slides. `k` blends back to the animation clip (upright lunge/strike) only during an attack.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const sm = (t) => t * t * (3 - 2 * t);
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _qr = new THREE.Quaternion(), _pw = new THREE.Quaternion(), _e = new THREE.Euler();

export class Crawl {
  constructor(enemy, opt = {}) {
    this.e = enemy; this.h = enemy.h; this.k = 1; this.phase = Math.random(); this.lastX = enemy.x; this.t = Math.random() * 6;
    this.o = { Hh: 0.44, zh: -0.18, pitch: 1.2, duty: 0.72, stride: 0.52, undulate: 0, ...opt };
    const B = this.h.bones; this.h.model.updateMatrixWorld(true);
    this.names = Object.keys(B); this.restQ = {}; this.restW = {}; this.qa = {}; this.restPos = {};
    for (const n of this.names) { this.restQ[n] = B[n].quaternion.clone(); this.restW[n] = B[n].getWorldQuaternion(new THREE.Quaternion()); this.qa[n] = new THREE.Quaternion(); this.restPos[n] = B[n].getWorldPosition(new THREE.Vector3()); }
    this.hipsPos = new THREE.Vector3(); this.hipsPosA = new THREE.Vector3();
    const sx = (n) => (this.restPos[n].x >= 0 ? 1 : -1);
    // diagonal-ish lateral-sequence walk: 3 limbs always planted
    this.limbs = [
      { id: 'FL', arm: true, sd: 'L', sx: sx('upper_armL'), off: 0.0 }, { id: 'BR', arm: false, sd: 'R', sx: sx('thighR'), off: 0.25 },
      { id: 'FR', arm: true, sd: 'R', sx: sx('upper_armR'), off: 0.5 }, { id: 'BL', arm: false, sd: 'L', sx: sx('thighL'), off: 0.75 },
    ];
    this.init = false;
  }
  // set a bone's WORLD orientation = root * D * restWorld, writing the local quaternion
  setW(n, D) { const b = this.h.bones[n]; if (!b) return; b.parent.updateWorldMatrix(true, false); b.parent.getWorldQuaternion(_pw).invert(); this.rootQ(_qr); _q.copy(_qr).multiply(D).multiply(this.restW[n]); b.quaternion.copy(_pw.multiply(_q)); b.updateMatrixWorld(true); }
  rootQ(out) { return this.h.root.getWorldQuaternion(out); }
  rx(a) { return _q2.setFromAxisAngle(V(1, 0, 0), a).clone(); }
  update(dt, wantCrawl) {
    const e = this.e, h = this.h, B = h.bones, r = h.root, o = this.o;
    this.k += ((wantCrawl ? 1 : 0) - this.k) * Math.min(1, dt * (wantCrawl ? 4.5 : 16));
    if (this.k < 0.012) { this.lastX = e.x; this.init = false; return; }
    this.t += dt; r.updateMatrixWorld(true);
    for (const n of this.names) this.qa[n].copy(B[n].quaternion); this.hipsPosA.copy(B.hips.position);
    this.solve(dt);
    if (this.k < 0.995) { for (const n of this.names) B[n].quaternion.copy(this.qa[n]).slerp(B[n].quaternion, sm(this.k)); B.hips.position.lerpVectors(this.hipsPosA, B.hips.position, sm(this.k)); }
    r.updateMatrixWorld(true);
  }
  solve(dt) {
    const e = this.e, h = this.h, B = h.bones, r = h.root, o = this.o; const f = e.facing >= 0 ? 1 : -1;
    const dx = Math.abs(e.x - this.lastX); this.lastX = e.x; const speed = dx / Math.max(dt, 1e-4);
    const stride = o.stride + 0.05 * Math.min(speed, 7);
    for (const n of this.names) B[n].quaternion.copy(this.restQ[n]); h.fixBones && h.fixBones();
    // gait clock: advances with distance, and finishes any swing in progress once the body stops (no hovering feet)
    let swinging = false; for (const L of this.limbs) { const u = (this.phase + L.off) % 1; if (u >= o.duty) swinging = true; }
    this.phase = (this.phase + dx / stride + (dx < 1e-4 && swinging ? dt * 1.4 : 0)) % 1000;
    const bob = Math.sin(this.phase * Math.PI * 4) * 0.012 * Math.min(1, speed / 1.5) + Math.sin(this.t * 1.7) * 0.006;
    const sway = Math.sin(this.phase * Math.PI * 2) * 0.1 * Math.min(1, speed / 1.5);
    const idleLook = Math.sin(this.t * 0.8) * 0.12;
    // --- torso: horizontal, head forward; spine arches a little, undulates for the water crawler
    const th = o.pitch; const und = o.undulate * Math.min(1, 0.35 + speed / 3);
    const yawD = (a) => new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), a);
    const D = (p, yw = 0) => yawD(yw).multiply(this.rx(p));
    // hips world position from root-local target
    const hl = V(0, o.Hh + bob, o.zh); const hw = r.localToWorld(hl.clone()); const par = B.hips.parent; par.updateWorldMatrix(true, false); B.hips.position.copy(par.worldToLocal(hw));
    this.setW('hips', D(th, sway * 0.6));
    this.setW('spine001', D(th - 0.04, sway * 0.4 + Math.sin(this.phase * 6.28 - 0.6) * und * 0.5));
    this.setW('spine002', D(th - 0.10, -sway * 0.3 + Math.sin(this.phase * 6.28 - 1.4) * und));
    this.setW('spine003', D(th - 0.20, -sway * 0.7 + Math.sin(this.phase * 6.28 - 2.2) * und));
    this.setW('neck', D(0.62, -sway * 0.5 + idleLook * 0.5));
    this.setW('head', D(0.16, idleLook));
    // --- limbs
    const ground = 0.0;
    for (const L of this.limbs) {
      const u = (this.phase + L.off) % 1; const stance = u < o.duty; const sdn = L.sd;
      let ideal, lat, yL, lift = 0;
      if (L.arm) { const sp = B['upper_arm' + sdn].getWorldPosition(V(0, 0, 0)); const sl = r.worldToLocal(sp.clone()); ideal = sl.z + 0.34; lat = L.sx * 0.2; } else { ideal = o.zh - 0.02; lat = L.sx * 0.2; }
      const startX = e.x + f * (ideal + 0.5 * o.duty * stride);
      if (!this.init || L.x === undefined) { L.x = e.x + f * (ideal + o.duty * stride * (0.5 - u / o.duty)); L.was = stance; L.sw0 = L.x; }
      if (stance) { if (!L.was) { L.was = true; } }
      else { if (L.was) { L.was = false; L.sw0 = L.x; } const s = (u - o.duty) / (1 - o.duty); const lead = (1 - s) * (1 - o.duty) * stride; const tx = startX + f * lead; L.x = L.sw0 + (tx - L.sw0) * sm(s); lift = Math.sin(Math.PI * s) * (L.arm ? 0.11 : 0.13); }
      const zl = (L.x - e.x) * f;
      if (L.arm) {
        const palm = r.localToWorld(V(lat, 0.034 + lift + ground, zl)); const pole = r.localToWorld(V(L.sx * 0.5, o.Hh + 0.62, zl - 0.35));
        const Y = V(0, 0, 1).transformDirection(r.matrixWorld), N = V(0, -1, 0).transformDirection(r.matrixWorld);
        h.poseHand(sdn, palm, Y, N, 0.35, pole);
      } else {
        const foot = r.localToWorld(V(lat, 0.045 + lift + ground, zl)); const pole = r.localToWorld(V(L.sx * 0.45, o.Hh + 0.55, o.zh - 0.5));
        const th2 = B['thigh' + sdn], sh = B['shin' + sdn], ft = B['foot' + sdn]; h.twoBone(th2, sh, ft, foot, pole);
        this.setW('foot' + sdn, new THREE.Quaternion()); if (B['toe' + sdn]) B['toe' + sdn].quaternion.copy(this.restQ['toe' + sdn]);
      }
    }
    this.init = true;
  }
}
