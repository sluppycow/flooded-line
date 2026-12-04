// Player: FBI field agent. 2D-plane physics, ladders, wading, free aim with arm IK, guns, reloads, gadgets.
import * as THREE from 'three';
import { Human } from './agent.js';
import { WEAPONS, GADGETS, buildGun, casingMesh } from './weapons.js';
import { L, groundAt, ceilingAt, waterAt, blockX, rayLevel, surfY } from './level.js';
import { In, consume } from './input.js';
import { SFX } from './audio.js';
import { fx } from './fx.js';
import { Laser } from './laser.js';
import { settings, char, loadout } from './save.js';

const HEIGHT = 1.8, CROUCH_H = 1.2, GRAV = 13;
// ground under either foot (feet ~0.17 m either side of centre) for floating boxes/pallets; solid floors use the centre only
function feetGround(x, top) { let best = groundAt(x, top, 0.0); for (const fx2 of [x - 0.17, x + 0.17]) { const g2 = groundAt(fx2, top, 0.0); if (g2 && g2.s.float && (!best || g2.y > best.y)) best = g2; } return best; }
export class Player {
  constructor(scene) {
    this.scene = scene; this.h = new Human('agent', { look: char }); scene.add(this.h.root);
    this.x = 0; this.y = 1.1; this.vx = 0; this.vy = 0; this.grounded = true; this.ladder = null; this.facing = 1; this.yaw = Math.PI / 2;
    this.aim = 0; this.aimDir = new THREE.Vector3(1, 0, 0); this.hp = 100; this.battery = 100; this.lightOn = true; this.dead = false; this.inv = 0; this.crouch = false;
    this.guns = {}; this.cur = 'side'; this.cool = 0; this.recoil = 0; this.reload = null; this.swapT = 0; this.stepT = 0; this.depth = 0; this.surf = 'concrete'; this.heal = null; this.controlLock = false; this.cine = false;
    this.gunRoot = new THREE.Group(); scene.add(this.gunRoot); this.lightPoint = new THREE.Vector3(); this.muzzle = new THREE.Vector3();
    this.handShell = new THREE.Group(); this.handShell.add(casingMesh('shell')); scene.add(this.handShell); this.handShell.visible = false; this.handMag = new THREE.Group(); scene.add(this.handMag); this.handMag.visible = false;
    this.laser = new Laser(scene); this.noise = 0; this.lastAimInput = 0; this.aimElev = 0; this.trail = []; this.trailD = 0;
    this.setLoadout();
  }
  setLoadout(state) {
    for (const g of Object.values(this.guns)) g.model.group.removeFromParent();
    this.guns = {};
    for (const slot of ['prim', 'side']) { const id = slot === 'prim' ? loadout.primary : loadout.sidearm; const W = WEAPONS[id]; const m = buildGun(id); this.gunRoot.add(m.group); m.group.visible = false;
      const st = state && state[slot] && state[slot].id === id ? state[slot] : { id, mag: W.mag, reserve: W.reserve, chambered: true };
      this.guns[slot] = { id, W, model: m, mag: st.mag, reserve: st.reserve }; }
    this.gadgets = [loadout.g1, loadout.g2].map((id, i) => ({ id, uses: state && state.gadgets && state.gadgets[i] && state.gadgets[i].id === id ? state.gadgets[i].uses : GADGETS[id].uses }));
    if (!this.guns[this.cur]) this.cur = 'side'; this.showGun();
  }
  get gun() { return this.guns[this.cur]; }
  showGun() { for (const [k, g] of Object.entries(this.guns)) g.model.group.visible = k === this.cur && !this.ladder && !this.holster; if (this.gun.model.parts.mag) this.gun.model.parts.mag.visible = true; }
  redress() { const r = this.h.root.rotation.y; this.h.dressAgent(char); this.h.root.rotation.y = r; this.anim = null; }
  state() { return { prim: { id: this.guns.prim.id, mag: this.guns.prim.mag, reserve: this.guns.prim.reserve }, side: { id: this.guns.side.id, mag: this.guns.side.mag, reserve: this.guns.side.reserve }, hp: this.hp, battery: this.battery, gadgets: this.gadgets.map((g) => ({ ...g })), cur: this.cur }; }
  place(x, y) { this.x = x; this.y = y; this.vx = this.vy = 0; this.ladder = null; this.grounded = true; this.trail = []; for (let i = 0; i < 60; i++) this.trail.push({ x: x - i * 0.15, y }); }
  hurt(d, fromX) {
    if (this.dead || this.inv > 0 || this.cine) return false; this.hp -= d; this.inv = 0.7; SFX.hurt(); const el = document.getElementById('dmg'); el.style.opacity = 1; setTimeout(() => el.style.opacity = 0, 250);
    if (fromX !== undefined && this.grounded && !this.ladder) this.vx += Math.sign(this.x - fromX) * 2.5;
    if (this.reload && Math.random() < 0.3) this.reload = null;
    if (this.hp <= 0) { this.hp = 0; this.die(); } return true;
  }
  die(msg) { if (this.dead) return; this.dead = true; this.laser.hide(); this.deathMsg = msg; this.h.play('Death01', { once: true, fade: 0.15 }); this.h.stopArms(); this.holster = true; this.showGun(); }
  // ---------------- update ----------------
  update(dt, ctx) {
    const h = this.h; this.inv = Math.max(0, this.inv - dt); this.cool = Math.max(0, this.cool - dt); this.recoil = Math.max(0, this.recoil - dt * (this.gun && this.gun.W.pellets > 1 ? 4.2 : 7));
    const lock = this.dead || this.controlLock || this.cine;
    // battery drain
    if (this.lightOn && !this.cine) { this.battery = Math.max(0, this.battery - dt * 0.12); if (this.battery <= 0) this.lightOn = false; }
    // ---- aim ----
    const sh = this.shoulder = h.bonePos('spine003').clone(); sh.z = 0;
    if (!lock) {
      if (In.phone) {
        if (In.aimStick.active) { let a = Math.atan2(In.aimStick.y, In.aimStick.x); a = this.assist(a, ctx); this.aim = a; this.lastAimInput = 0.6; }
        else { this.lastAimInput -= dt; if (this.lastAimInput <= 0 && Math.abs(In.moveX) > 0.1) { const tgt = In.moveX > 0 ? 0 : Math.PI; this.aim = lerpAngle(this.aim, tgt, Math.min(1, dt * 6)); } }
      } else if (ctx.mouseWorld) { this.aim = Math.atan2(ctx.mouseWorld.y - sh.y, ctx.mouseWorld.x - sh.x); if (settings.aimAssist && false) this.aim = this.assist(this.aim, ctx); }
    }
    this.aimDir.set(Math.cos(this.aim), Math.sin(this.aim), 0);
    if (!this.ladder && !lock) this.facing = this.aimDir.x >= 0 ? 1 : -1;
    // ---- input ----
    let mx = lock ? 0 : In.moveX, my = lock ? 0 : In.moveY; const run = !lock && In.run && !this.crouch;
    if (!lock && consume('light')) { if (this.battery > 0) { this.lightOn = !this.lightOn; SFX.click(null, null, 3000, 0.25, 0.02); } }
    this.crouch = !lock && In.crouch && !this.ladder && this.grounded;
    if (!this.crouch && In.crouch && !this.grounded) { /* keep */ }
    // ---- water ----
    const wy = waterAt(this.x); this.depth = Math.max(0, wy - this.y);
    const wade = 1 - Math.min(1, this.depth / 1.0) * 0.6;
    // ---- ladder ----
    if (this.ladder) {
      const l = this.ladder; this.x += (l.x - this.x) * Math.min(1, dt * 12); this.vy = my * 1.5; this.y += this.vy * dt; this.vx = 0;
      if (this.y >= l.y1 && my > 0) { this.y = l.y1; this.ladder = null; this.grounded = true; this.x = l.x + (groundAt(l.x + 0.6, l.y1 + 0.05, 0.1) ? 0.55 : -0.55); this.showGun(); }
      else if (this.y <= l.y0 && my < 0) { this.y = l.y0; this.ladder = null; this.grounded = true; this.showGun(); }
      else if (!lock && consume('jump')) { this.ladder = null; this.vy = 1; this.vx = (mx || this.facing) * 2; this.grounded = false; this.showGun(); }
      if (Math.abs(this.vy) > 0.1) { this.stepT -= dt; if (this.stepT <= 0) { this.stepT = 0.42; SFX.step(this.x, this.y, 'metal', false); } }
    } else {
      // try to grab a ladder
      if (!lock && my !== 0) for (const l of L.ladders) { if (Math.abs(this.x - l.x) < 0.45 && ((my > 0 && this.y >= l.y0 - 0.2 && this.y < l.y1 - 0.1) || (my < 0 && Math.abs(this.y - l.y1) < 0.15))) { this.ladder = l; this.reload = null; this.vx = 0; this.vy = 0; if (my < 0) this.y = l.y1 - 0.05; this.showGun(); break; } }
    }
    if (!this.ladder) {
      const back = mx !== 0 && Math.sign(mx) !== this.facing;
      let top = (this.crouch ? 1.1 : run && !back ? 4.0 : back ? 1.5 : 2.0) * wade; if (this.heal) top *= 0.4;
      const target = mx * top; const acc = this.grounded ? 14 : 4; this.vx += (target - this.vx) * Math.min(1, acc * dt);
      /* jump buffer + coyote time: a press just before landing or just after stepping off a pallet still jumps */ if (!lock && consume('jump')) this.jumpBuf = 0.16; this.jumpBuf = Math.max(0, (this.jumpBuf || 0) - dt); this.coyote = this.grounded ? 0.14 : Math.max(0, (this.coyote || 0) - dt);
      if ((this.grounded || this.coyote > 0) && this.jumpBuf > 0 && !lock) { this.jumpBuf = 0; this.coyote = 0; this.vy = this.depth > 0.4 ? 4.7 : 4.1; this.grounded = false; SFX.step(this.x, this.y, this.depth > 0.1 ? 'water' : this.surf, true); }
      // horizontal
      const hh = this.crouch ? CROUCH_H : HEIGHT; let nx = this.x + this.vx * dt; const b = blockX(this.x, nx, this.y + 0.05, hh - 0.1);
      if (b) { nx = b.x - Math.sign(this.vx) * 0.001; if (b.w.deep && !this.deepMsg) { this.deepMsg = 3; ctx.toast && ctx.toast('Too deep to wade. Find another way around.'); } this.vx = 0; }
      this.x = nx; if (this.deepMsg) this.deepMsg = Math.max(0, this.deepMsg - dt);
      // vertical
      if (this.grounded) {
        const g = feetGround(this.x, this.y + 0.45);
        if (g && this.y - g.y < 0.55) { this.y = g.y; this.vy = 0; this.ground = g.s; }
        else { this.grounded = false; this.vy = 0; }
      }
      if (!this.grounded) {
        const py = this.y; this.vy -= GRAV * dt; if (this.depth > 0.3) this.vy = Math.max(this.vy, -3); this.y += this.vy * dt;
        const c = ceilingAt(this.x, py + 0.5); if (this.y + hh > c && this.vy > 0) { this.y = c - hh; this.vy = 0; }
        if (this.vy <= 0) { /* swept landing with foot width; floats may bob up between frames, so allow the top to be a little above last frame's feet */ const g = feetGround(this.x, py + 0.14); if (g && this.y <= g.y + 0.001 && (!g.s.oneWay || py >= g.y - 0.16)) { this.y = g.y; if (this.vy < -7.5) this.hurt(Math.round((-this.vy - 7.5) * 12)); if (this.vy < -2) { SFX.step(this.x, this.y, this.depth > 0.1 ? 'water' : g.s.mat, true); if (this.depth > 0.1) fx.splash(this.x, wy, 0.8); } this.vy = 0; this.grounded = true; this.ground = g.s; } }
        if (this.y < -6) this.die('You fell into the dark.');
      }
      this.surf = this.ground ? this.ground.mat : 'concrete';
      // footsteps + ripples
      if (this.grounded && Math.abs(this.vx) > 0.3) { this.stepT -= dt * Math.abs(this.vx) / (run ? 1.55 : 1.0); if (this.stepT <= 0) { this.stepT = 0.5; const s = this.depth > 0.75 ? 'deep' : this.depth > 0.05 ? 'water' : this.surf; SFX.step(this.x, this.y, s, run); this.noise = Math.max(this.noise, run ? 9 : this.crouch ? 2 : 5); if (this.depth > 0.05) { fx.ripple(this.x + this.facing * 0.1, wy, 0.5 + this.depth * 0.6); if (run || Math.random() < 0.35) fx.splash(this.x, wy, 0.35); } } }
      else if (this.depth > 0.05 && Math.random() < dt * 0.8) fx.ripple(this.x, wy, 0.35);
      // drowning in deep sections
      if (this.depth > 1.45) { this.drown = (this.drown || 0) + dt; if (this.drown > 2.5) this.die('The water took you.'); } else this.drown = 0;
    }
    this.noise = Math.max(0, this.noise - dt * 6);
    // breadcrumb trail for followers
    this.trailD += Math.hypot(this.x - (this._px ?? this.x), this.y - (this._py ?? this.y)); this._px = this.x; this._py = this.y;
    if (this.trailD > 0.15) { this.trailD = 0; this.trail.unshift({ x: this.x, y: this.y, ladder: !!this.ladder }); if (this.trail.length > 200) this.trail.pop(); }
    // ---- weapons ----
    if (!lock && !this.ladder) this.weapons(dt, ctx);
    if (!lock) this.gadgetInput(dt, ctx);
    if (this.heal) { this.heal.t += dt; if (this.heal.t > 2) { this.hp = Math.min(100, this.hp + 60); this.heal = null; SFX.pickup(); ctx.toast && ctx.toast('+60 health'); } }
    // ---- animation ----
    this.animate(dt, run, mx);
    this.laser.update(this, ctx, dt);
  }
  assist(a, ctx) { if (!settings.aimAssist || !ctx.enemies) return a; let best = null, bd = 0.22; const sh = this.shoulder;
    for (const e of ctx.enemies) { if (e.dead || !e.visible) continue; const c = e.center(); const d = Math.hypot(c.x - sh.x, c.y - sh.y); if (d > 18) continue; const ea = Math.atan2(c.y - sh.y, c.x - sh.x); const da = Math.abs(angDiff(ea, a)); if (da < bd) { bd = da; best = ea; } }
    return best === null ? a : lerpAngle(a, best, 0.55); }
  weapons(dt, ctx) {
    const g = this.gun, W = g.W;
    if (consume('swap') && !this.swapT) { this.reload = null; this.swapT = 0.45; SFX.click(null, null, 1200, 0.2, 0.04); }
    if (this.swapT) { this.swapT = Math.max(0, this.swapT - dt); if (this.swapT < 0.22 && !this.swapped) { this.swapped = true; this.cur = this.cur === 'prim' ? 'side' : 'prim'; this.showGun(); } if (!this.swapT) this.swapped = false; return; }
    // reload
    if (consume('reload') && !this.reload && g.mag < W.mag && g.reserve > 0) this.startReload();
    if (this.reload) this.tickReload(dt);
    // fire
    if (W.modes && consume('firemode')) { g.semi = !g.semi; SFX.dry(this.x, this.y); } const want = W.auto && !g.semi ? In.fire : consume('fireDown');
    if (want && this.reload && W.shell && g.mag > 0) { this.reload.stop = true; }
    if (want && !this.reload && this.cool <= 0 && !this.heal) {
      if (g.mag <= 0) { SFX.dry(this.x, this.y + 1.4); this.cool = 0.25; if (g.reserve > 0) this.startReload(); }
      else this.fire(ctx);
    }
    if (!W.auto || g.semi) consume('fireDown');
  }
  fire(ctx) {
    const g = this.gun, W = g.W; g.mag--; this.cool = g.semi && W.semiRate ? W.semiRate : W.rate; this.recoil = 1; this.noise = 30;
    const m = g.model; const mz = m.group.localToWorld(m.muzzle.clone()); this.muzzle.copy(mz);
    fx.muzzle(mz, this.aimDir, W.pellets > 1 ? 1.5 : W.slot === 'prim' ? 1.15 : 0.9);
    SFX.gun(W.snd, this.x, this.y + 1.4);
    const o = { x: mz.x, y: mz.y };
    let base = this.aim; { const lz = this.laser.hit; if (this.laser.on && lz) { const ddx = lz.x - mz.x, ddy = lz.y - mz.y; if (ddx * ddx + ddy * ddy > 0.6) base = Math.atan2(ddy, ddx); } } /* bullets go to the laser dot */
    for (let p = 0; p < W.pellets; p++) {
      const a = base + (gauss() * W.spread) * (this.crouch ? 0.7 : 1) * (Math.abs(this.vx) > 2.5 ? 1.6 : 1);
      const dx = Math.cos(a), dy = Math.sin(a); let range = W.range; let hitE = null, tE = range;
      for (const e of ctx.enemies) { if (e.dead) continue; const t = e.rayHit(o.x, o.y, dx, dy, range); if (t !== null && t < tE) { tE = t; hitE = e; } }
      const lh = rayLevel(o.x, o.y, dx, dy, range);
      // water surface crossing (bullets lose energy fast in water)
      let tw = 1e9; if (dy < 0) { for (const w of L.waters) { if (w.visualOnly) continue; const t = (w.y - o.y) / dy; if (t > 0 && t < range) { const x = o.x + dx * t; if (x >= w.x0 && x <= w.x1 && t < tw) tw = t; } } }
      const tLevel = lh ? lh.t : range; const tWater = tw + 0.6;
      if (hitE && tE < tLevel && tE < tWater) { const hx = o.x + dx * tE, hy = o.y + dy * tE; if (hitE.armored) { hitE.damage(0, hx, hy, dx, dy, this); fx.spark(new THREE.Vector3(hx, hy, 0.1), -dx, 0.7, 'metal'); fx.spark(new THREE.Vector3(hx, hy, 0.1), -dx * 0.4, 1, 'metal'); SFX.plink(hx, hy); if (p === 0) fx.tracer(mz, new THREE.Vector3(hx, hy, 0)); continue; } hitE.damage(W.dmg * (W.pellets > 1 ? falloff(tE) : 1), hx, hy, dx, dy, this); fx.ichor(new THREE.Vector3(hx, hy, 0), dx, dy, W.pellets > 1 ? 0.4 : 1); if (p === 0 && Math.random() < 0.6) fx.blood(hx, hy, dx, W.pellets > 1 ? 1.2 : 0.8); SFX.flesh(hx, hy); if (p === 0) fx.tracer(mz, new THREE.Vector3(hx, hy, 0)); continue; }
      if (tw < tLevel && tw < range) { const hx = o.x + dx * tw, hy = o.y + dy * tw; fx.splash(hx, hy, W.pellets > 1 ? 0.35 : 0.6); if (p < 2) SFX.splash(hx, hy, 0.4); continue; }
      if (lh) { const pt = new THREE.Vector3(lh.x, lh.y, (Math.random() - 0.5) * 0.4); if (p < 3) { fx.spark(pt, lh.nx, lh.ny, lh.mat); SFX.impact(lh.x, lh.y, lh.mat); } if (p === 0 && Math.random() < 0.5) fx.tracer(mz, pt); }
    }
    // casing ejection (pump guns eject on the pump stroke)
    if (W.cyl && this.gun.model.parts.cylSpin) { const sp = this.gun.model.parts.cylSpin; sp.userData.target = (sp.userData.target || 0) + Math.PI / 3; }
    if (W.noEject) { /* revolver / break-action: hulls stay in the gun until the reload */ } else if (!W.shell) this.eject(); else this.pumpT = 0.0001;
    ctx.alert && ctx.alert(this.x, this.y, 28);
  }
  eject() { const m = this.gun.model, W = this.gun.W; const ep = m.group.localToWorld(m.eject.clone()); const up = new THREE.Vector3(-this.aimDir.y, this.aimDir.x, 0).multiplyScalar(this.facing);
    fx.casing(ep, new THREE.Vector3(up.x * 1.5 - this.aimDir.x * 1.2, 2.2 + Math.random(), (this.facing > 0 ? 1 : -1) * (0.6 + Math.random() * 0.6)), W.casing); }
  startReload() { const g = this.gun; this.reload = { t: 0, empty: g.mag === 0, shells: 0, phase: 0, stop: false, spent: g.W.mag - g.mag }; if (g.W.cyl || g.W.brk) { /* foley is timed in tickReload */ } else if (g.W.smgFx) SFX.smgOut(this.x, this.y + 1.2); else if (!g.W.shell) { SFX.magOut(this.x, this.y + 1.2); } else if (g.W.bolt) SFX.bolt(this.x, this.y + 1.2); }
  tickReload(dt) {
    const r = this.reload, g = this.gun, W = g.W; r.t += dt; if (window.RT_FREEZE !== undefined) r.t = window.RT_FREEZE * (W.shell ? W.reload : W.reload + (r.empty ? W.rack : 0)); const m = g.model;
    if (W.shell) {
      const per = W.reload; const k = r.t / per;
      if (k >= 0.75 && !r.ins) { r.ins = true; if (g.reserve > 0 && g.mag < W.mag) { g.mag++; g.reserve--; SFX.shellIn(this.x, this.y + 1.2); } }
      if (k >= 1) { r.t = 0; r.ins = false; if (g.mag >= W.mag || g.reserve <= 0 || r.stop) { if ((r.empty || W.bolt) && !r.pumped) { r.pumping = true; } else { this.reload = null; } } }
      if (r.pumping) { r.pt = (r.pt || 0) + dt; if (r.pt > 0.12 && !r.pumped) { r.pumped = true; (W.bolt ? SFX.bolt : SFX.pump).call(SFX, this.x, this.y + 1.2); } if (r.pt > W.pump) this.reload = null; }
      return;
    }
    if (W.cyl || W.brk) { // revolver: swing out, punch the ejector (all hulls fall), reload, close · double-barrel: break, hulls pop out, two shells, snap shut
      const k = r.t / W.reload, X = this.x, Y = this.y + 1.2;
      if (!r.opened && k > 0.04) { r.opened = true; (W.cyl ? SFX.revOpen : SFX.brkOpen).call(SFX, X, Y); }
      if (!r.ejected && k > (W.cyl ? 0.2 : 0.18)) { r.ejected = true; if (W.cyl) SFX.revEject(X, Y); const n = Math.max(W.cyl ? 1 : 0, r.spent); const ep = m.group.localToWorld(m.eject.clone());
        for (let i = 0; i < n; i++) setTimeout(() => fx.casing(ep.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.02, 0, (Math.random() - 0.5) * 0.02)), new THREE.Vector3((Math.random() - 0.5) * 0.4, W.cyl ? -0.6 - Math.random() * 0.5 : 1.4 + Math.random() * 0.6, (Math.random() - 0.5) * 0.4 + (W.brk ? -0.5 * this.facing : 0)), W.casing), i * (W.cyl ? 35 : 60)); }
      if (!r.loaded && k > (W.cyl ? 0.52 : 0.45)) { r.loaded = true; if (W.cyl) SFX.revLoad(X, Y); else { SFX.shellIn(X, Y); setTimeout(() => SFX.shellIn(X, Y), 380); } const need = W.mag - g.mag; const take = Math.min(need, g.reserve); g.mag += take; g.reserve -= take; }
      if (!r.closed && k > 0.85) { r.closed = true; (W.cyl ? SFX.revShut : SFX.brkClose).call(SFX, X, Y); }
      if (k >= 1) this.reload = null; return;
    }
    const dur = W.reload + (r.empty ? W.rack : 0); const k = r.t / dur;
    if (k > 0.18 && !r.dropped) { r.dropped = true; if (m.parts.mag) { const wp = m.parts.mag.getWorldPosition(new THREE.Vector3()); m.parts.mag.visible = false; const mm = m.parts.mag.clone(); mm.visible = true; mm.scale.copy(m.parts.mag.getWorldScale(new THREE.Vector3())); fx.mag(wp, new THREE.Vector3(this.vx * 0.5, -0.5, 0.2 * this.facing), mm); } }
    if (k > 0.62 && !r.inserted) { r.inserted = true; if (m.parts.mag) m.parts.mag.visible = true; (W.smgFx ? SFX.smgIn : SFX.magIn).call(SFX, this.x, this.y + 1.2); const need = W.mag - g.mag; const take = Math.min(need, g.reserve); g.mag += take; g.reserve -= take; }
    if (r.empty && k > 0.86 && !r.racked) { r.racked = true; (W.smgFx ? SFX.smgBolt : SFX.slide).call(SFX, this.x, this.y + 1.2); }
    if (k >= 1) this.reload = null;
  }
  gadgetInput(dt, ctx) {
    for (const [i, key] of [[0, 'g1'], [1, 'g2']]) { if (!consume(key)) continue; const gd = this.gadgets[i]; if (!gd || gd.uses <= 0) { SFX.dry(); continue; }
      if (gd.id === 'medkit') { if (this.hp >= 100 || this.heal) continue; this.heal = { t: 0 }; gd.uses--; SFX.click(null, null, 900, 0.3, 0.1); }
      else if (gd.id === 'battery') { this.battery = 100; this.lightOn = true; gd.uses--; SFX.pickup(); }
      else { gd.uses--; ctx.throwGadget && ctx.throwGadget(gd.id, this); } }
  }
  // ---------------- animation + IK ----------------
  animate(dt, run, mx) {
    const h = this.h; const armed = !this.ladder && !this.holster && !this.dead && !this.cineUnarmed;
    let base = 'Idle_Loop', sp = 1; const speed = Math.abs(this.vx);
    if (this.dead || this.cineAnim) { if (this.cineAnim) { this.yaw = lerpAngle(this.yaw, this.facing > 0 ? Math.PI / 2 : -Math.PI / 2, Math.min(1, dt * 8));
        // v9 outro: stride-match the walk so the feet plant (walk clip ground speed ~1.06 m/s)
        const cs = dt > 0 && this._cx !== undefined ? Math.abs(this.x - this._cx) / dt : 1.3; this._cx = this.x; const nm = h.cur ? h.cur.getClip().name : '';
        /* only the outro walks (the intro kneels/stands); switch to idle once the agent has stopped at the exit */
        if (h.outroWalk) { if (cs < 0.05) { if (!/^Idle_Loop/.test(nm)) h.play('Idle_Loop', { part: 'full', fade: 0.4 }); } else { if (!/^Walk_Loop/.test(nm)) h.play('Walk_Loop', { part: 'full', fade: 0.25 }); h.cur.timeScale = cs / 1.06; } } }
      h.update(dt); this.place3D(); return; }
    if (this.ladder) { base = 'Walk_Loop'; sp = Math.abs(this.vy) > 0.05 ? Math.sign(this.vy) * 0.8 : 0.0001; }
    else if (!this.grounded) base = 'Jump_Loop';
    else if (this.crouch) base = speed > 0.2 ? 'Crouch_Fwd_Loop' : 'Crouch_Idle_Loop';
    else if (speed > (this.runAnim ? 2.3 : 2.7)) { this.runAnim = true; base = 'Run_Loop'; sp = speed / 3.0; } /* v9: CMU mocap run, stride-matched (clip ground speed ~3.0 m/s) */
    else if (speed > 0.15) { this.runAnim = false; base = 'Walk_Loop'; sp = speed / 1.06; }
    else this.runAnim = false;
    if (base.startsWith('Walk') || base.startsWith('Jog') || base.startsWith('Run') || base.startsWith('Crouch_Fwd')) { if (Math.sign(this.vx) !== this.facing && !this.ladder) sp = -Math.abs(sp); }
    const part = armed ? 'lower' : 'full';
    const key = base + part; if (this.anim !== key) { this.anim = key; h.play(base, { part, fade: (base === 'Run_Loop' || /^Run/.test(this.prevBase || '')) ? 0.32 : 0.2 }); this.prevBase = base; }
    if (h.cur) h.cur.timeScale = sp;
    if (armed) h.play('Pistol_Idle_Loop', { part: 'arms', layer: 'arms', fade: 0.15 }); else h.stopArms(0.15);
    // v8: running with a gun and not aiming/shooting -> low-ready (pistol) / patrol carry (long gun) that bobs and sways with the run cycle
    { const da = Math.abs(Math.atan2(Math.sin(this.aim - (this.pa ?? this.aim)), Math.cos(this.aim - (this.pa ?? this.aim)))) / Math.max(dt, 1e-3); this.pa = this.aim;
      const act = In.fire || this.cool > Math.max(0.001, (this.gun?.W?.rate ?? 0.3) - 0.28) || da > 0.6 || In.aimStick.active || this.lastAimInput > 0; this.idleA = act ? 0 : (this.idleA || 0) + dt;
      const want = armed && this.grounded && !this.crouch && !this.reload && !this.swapT && !this.heal && speed > 2.7 && this.idleA > 0.3 ? 1 : 0;
      this.runK = (this.runK || 0) + (want - (this.runK || 0)) * Math.min(1, dt * (want ? 6 : 16)); if (In.fire || this.cool > Math.max(0.001, (this.gun?.W?.rate ?? 0.3) - 0.2)) this.runK = 0; if (this.runK < 0.002) this.runK = 0; }
    h.update(dt);
    // facing / yaw
    const tyaw = this.ladder ? Math.PI : this.facing > 0 ? Math.PI / 2 : -Math.PI / 2; this.yaw = lerpAngle(this.yaw, tyaw, Math.min(1, dt * 14));
    this.place3D();
    if (armed) this.ik(dt); else if (this.ladder) this.ladderIK();
    this.h.root.updateMatrixWorld(true);
  }
  place3D() { const r = this.h.root; r.position.set(this.x, this.y - (this.depth > 0 ? 0 : 0), 0); r.rotation.y = this.yaw; r.updateMatrixWorld(true); }
  ik(dt) {
    const h = this.h, B = h.bones, g = this.gun, W = g.W, m = g.model; const f = this.facing;
    // spine follows aim elevation (relative to facing)
    let elev = Math.atan2(this.aimDir.y, Math.abs(this.aimDir.x)); elev = Math.max(-1.2, Math.min(1.25, elev)); this.aimElev = elev;
    const lat = new THREE.Vector3(0, 0, 1); // world lateral axis (camera direction)
    for (const [bn, k] of [['spine002', 0.25], ['spine003', 0.3]]) { const b = B[bn]; b.updateWorldMatrix(true, false); const wq = b.getWorldQuaternion(new THREE.Quaternion()); const dq = new THREE.Quaternion().setFromAxisAngle(lat, elev * k * f); wq.premultiply(dq); const pq = b.parent.getWorldQuaternion(new THREE.Quaternion()).invert(); b.quaternion.copy(pq.multiply(wq)); b.updateMatrixWorld(true); }
    if (W.slot === 'prim') { const yax = new THREE.Vector3(0, 1, 0); for (const [bn, k] of [['spine002', window.TW1 ?? 0.25], ['spine003', window.TW2 ?? 0.62], ['neck', -0.5]]) { const b = B[bn]; if (!b) continue; b.updateWorldMatrix(true, false); const wq = b.getWorldQuaternion(new THREE.Quaternion()); wq.premultiply(new THREE.Quaternion().setFromAxisAngle(yax, -k * f)); const pq = b.parent.getWorldQuaternion(new THREE.Quaternion()).invert(); b.quaternion.copy(pq.multiply(wq)); b.updateMatrixWorld(true); } }
    // gun pose
    const sh = h.bonePos('upper_armR'); const shL = h.bonePos('upper_armL'); const chest = new THREE.Vector3(this.x - 0.02 * f, this.y + (this.crouch ? 1.0 : 1.4), 0);
    const dir = this.aimDir.clone(); const rec = this.recoil * this.recoil;
    let grip;
    if (W.slot === 'side') { grip = chest.clone().addScaledVector(dir, (window.GD ?? 0.41) - rec * W.kick * 2); grip.y -= 0.02; grip.z = (window.GZ ?? 0.01) * f; }
    else { const butt = sh.clone(); butt.x += (window.BX ?? 0.03) * f; butt.y -= 0.05; butt.z = (window.BZ ?? 0.06) * f; grip = butt.clone().addScaledVector(dir, (-m.butt.x + m.grip.x) - rec * W.kick); }
    // reload / swap poses (gun lowered + rolled toward the body)
    let low = 0; if (this.swapT) low = Math.sin(Math.min(1, (0.45 - this.swapT) / 0.45) * Math.PI); if (this.heal) low = 0.8;
    const rk = this.runK || 0; const rph = h.cur && h.cur.getClip ? (h.cur.time / (h.cur.getClip().duration || 1)) * Math.PI * 2 : 0; const rbob = Math.sin(rph * 2 + 0.6) * 0.026 * rk, rsw = Math.sin(rph) * 0.02 * rk;
    if (rk > 0) low = Math.max(low, rk * (W.slot === 'side' ? 0.75 : 0.8));
    // no clipping: if a wall/floor/ceiling is closer than the muzzle, pull the gun in and tip it to high-ready (eased)
    { const reach = (W.slot === 'side' ? 0.62 : 1.1); const hit = rayLevel(chest.x, chest.y, dir.x, dir.y, reach + 0.1); const want = hit ? Math.min(1, (reach + 0.1 - hit.t) / 0.45) : 0; this.wallK = (this.wallK || 0) + (want - (this.wallK || 0)) * Math.min(1, dt * 14);
      if (this.wallK > 0.001) { grip.addScaledVector(dir, -this.wallK * (W.slot === 'side' ? 0.16 : 0.3)); low -= 0; this.highReady = this.wallK; } else this.highReady = 0; }
    let tilt = 0; const r = this.reload;
    if (r) { if (W.shell) tilt = 0.25; else { const k = r.t / (W.reload + (r.empty ? W.rack : 0)); tilt = Math.sin(Math.min(1, k) * Math.PI) * 0.5; } }
    const ang = this.aim + (f > 0 ? 1 : -1) * (rec * W.recoil + tilt + (this.highReady || 0) * 0.9) - (f > 0 ? 1 : -1) * low * 0.9;
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), f > 0 ? 0 : Math.PI);
    const elevL = f > 0 ? ang : Math.PI - ang; q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), elevL));
    if (r && !W.shell) q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -tilt * 0.8));
    /* bolt guns: cant the rifle toward the camera and push it out while loading so the open action, raised bolt handle and the round going in read from the side */ this.boltRoll = (this.boltRoll || 0) + (((r && W.bolt) ? 1 : 0) - (this.boltRoll || 0)) * Math.min(1, dt * 7); if (this.boltRoll > 0.001) { q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.62 * f * this.boltRoll)); grip.addScaledVector(dir, 0.1 * this.boltRoll); grip.y -= 0.03 * this.boltRoll; }
    grip.y -= low * 0.18 + tilt * 0.06;
    if (rk > 0) { grip.y += rbob - rk * 0.05; grip.x += f * (rsw - rk * 0.03); }
    const gr = this.gunRoot; gr.position.copy(grip); gr.quaternion.copy(q); gr.updateMatrixWorld(true);
    // offset group so the model's grip point sits on 'grip'
    m.group.position.copy(m.grip).negate(); m.group.updateMatrixWorld(true);
    // slide / pump animation
    if (m.parts.slide) { const st = W.rate - this.cool; const cyc = this.cool > 0 ? (st < 0.022 ? st / 0.022 : Math.max(0, 1 - (st - 0.022) / 0.05)) : 0; const back = Math.max(cyc, (g.mag === 0 && !r) ? 1 : 0); const rkk = r ? r.t / (W.reload + (r.empty ? W.rack : 0)) : 0; const rk = r && r.empty && (rkk < 0.86 || (rkk > 0.88 && rkk < 0.93)) ? 1 : 0; m.parts.slide.position.x = m.parts.slide.userData.x0 - Math.max(back, rk) * 0.03; }
    { const rr = this.reload && (W.cyl || W.brk) ? this.reload.t / W.reload : -1; const swk = rr < 0 ? 0 : rr < 0.12 ? rr / 0.12 : rr < 0.8 ? 1 : rr < 0.9 ? 1 - (rr - 0.8) / 0.1 : 0; const ease = swk * swk * (3 - 2 * swk);
      if (m.parts.cylSwing) m.parts.cylSwing.rotation.x = 1.2 * ease; if (m.parts.brk) m.parts.brk.rotation.z = -0.62 * ease;
      if (m.parts.cylSpin) { const sp = m.parts.cylSpin; sp.rotation.x += ((sp.userData.target || 0) - sp.rotation.x) * Math.min(1, dt * 28); } }
    let pump = 0; if (W.shell) { if (this.pumpT) { this.pumpT += dt; const k = this.pumpT / W.pump; if (k > 0.25 && !this.pumpEj) { this.pumpEj = true; (W.bolt ? SFX.bolt : SFX.pump).call(SFX, this.x, this.y + 1.3); this.eject(); } pump = Math.sin(Math.min(1, k) * Math.PI); if (k >= 1) { this.pumpT = 0; this.pumpEj = false; } } if (r && r.pumping) pump = Math.sin(Math.min(1, (r.pt || 0) / W.pump) * Math.PI); if (W.bolt) { let open = 0; if (this.pumpT) { const k = Math.min(1, this.pumpT / W.pump); open = Math.min(smooth(k / 0.3), 1 - smooth((k - 0.62) / 0.38)); } if (r) open = r.pumping ? 1 - smooth((r.pt || 0) / W.pump) : 1; this.boltOpen = open; const lift = smooth(open / 0.3), back = smooth((open - 0.3) / 0.7); m.parts.pump.rotation.x = -lift * 1.05; m.parts.pump.position.x = m.parts.pump.userData.x0 - back * 0.075; } else m.parts.pump.position.x = m.parts.pump.userData.x0 - pump * 0.085; }
    // hands: palm-centred poses with finger curls (degrees per joint)
    const fwd = new THREE.Vector3(1, 0, 0).applyQuaternion(gr.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(gr.quaternion), side = new THREE.Vector3(0, 0, 1).applyQuaternion(gr.quaternion);
    const gripW = gr.localToWorld(new THREE.Vector3(0, 0, 0)); const G = (v) => m.group.localToWorld(v.clone());
    const firing = window.FORCEFIRE || this.cool > W.rate - 0.12;
    const pis = W.slot === 'side';
    const CR = { i: firing ? [30, 42, 22] : [0, 8, 22], m: pis ? [70, 82, 50] : [78, 92, 55], r: pis ? [74, 84, 50] : [82, 92, 55], p: pis ? [78, 84, 48] : [86, 90, 52], t: [0, 14, 8] };
    const RT = window.RT || [0.03, 0.052, 0.02, 0.035, 0.05, -0.022];
    CR.aim = pis ? { t: { pt: gr.localToWorld(new THREE.Vector3(RT[3], RT[4], RT[5])) } } : { t: fwd.clone().multiplyScalar(0.8).addScaledVector(side, -0.42).addScaledVector(up, 0.3) };
    if (!firing) CR.aim.i = pis ? { pt: gr.localToWorld(new THREE.Vector3(0.1, RT[1], RT[2])) } : fwd.clone().addScaledVector(up, 0.02).addScaledVector(side, -0.14);
    const poleR = sh.clone().add(new THREE.Vector3(-0.15 * f, -0.6, 0.35 * f)); const poleL = shL.clone().add(new THREE.Vector3(-0.1 * f, -0.6, -0.4 * f));
    // right (firing) hand on the grip, index finger to the trigger
    const GR = (x, y, z) => gr.localToWorld(new THREE.Vector3(x, y, z));
    if (pis) {
      // pistol: real joint targets in gun space (x fwd, y up, z = shooter's right). Grip below the guard spans y 0.01..-0.05,
      // front strap x ~0.035, back strap x ~-0.03, panels at z +-0.015. Middle knuckle sits at the front-right corner just under
      // the guard; metacarpals run perpendicular to the 20 deg grip rake; middle/ring/pinky wrap the front strap onto the left panel.
      const F = window.FH || m.hand?.F || [0.036, 0.019, 0.025, 0.14, 0.0, 85, 92, 38];
      const fy = fwd.clone().multiplyScalar(0.93).addScaledVector(up, -F[3]); const fn = side.clone().negate().addScaledVector(fwd, F[4]);
      const T = window.FT || m.hand?.T || [0.055, 0.058, -0.032];
      const c = { i: firing ? [0, 38, 24] : (window.ICR || [6, 34, 28]), m: [F[5], F[6], F[7]], r: [F[5] + 3, F[6], F[7]], p: [F[5] + 6, F[6] - 6, F[7]], t: [0, 10, 6] };
      const I = window.FI || m.hand?.I || [0.078, 0.043, 0.02];
      c.aim = { t: { pt: GR(T[0], T[1], T[2]) }, i: { pt: firing ? GR(...(m.hand?.fireI || [0.06, 0.042, 0.004])) : GR(I[0], I[1], I[2]) } };
      h.handAt('R', 'f_middle01', GR(F[0], F[1], F[2]), fy, fn, c, poleR);
    } else h.poseHand('R', gripW.clone().addScaledVector(side, 0.021).addScaledVector(up, 0.02).addScaledVector(fwd, -0.004), fwd.clone().multiplyScalar(0.97).addScaledVector(up, -0.2), side.clone().negate(), CR, poleR);
    // support hand keyframes
    const P = (pos, Y, N, c) => ({ pos, Y, N, c });
    const cupC = { i: [48, 55, 35], m: [62, 70, 45], r: [66, 70, 45], p: [70, 70, 42], t: [4, 6, 4] };
    let sup;
    if (W.shell) { const pp = m.supportPt ? G(m.supportPt) : m.parts.pump.getWorldPosition(new THREE.Vector3()); sup = P(pp.addScaledVector(up, -0.021).addScaledVector(side, -0.008), fwd.clone().multiplyScalar(0.62).addScaledVector(side, 0.74).addScaledVector(up, -0.05), up.clone().multiplyScalar(0.9).addScaledVector(side, 0.25), { i: [58, 66, 46], m: [66, 74, 50], r: [70, 76, 50], p: [72, 76, 50], t: [25, 12, 6] }); }
    else if (W.slot === 'side') { const S = window.SH || [0.036, -0.004, -0.032, 0.35, 0.3, 70, 80, 40];
      // support hand: palm on the exposed left panel, fingers over the firing fingers under the guard, thumb forward under the slide
      const sy = fwd.clone().multiplyScalar(0.72).addScaledVector(up, -S[3]).addScaledVector(side, S[4]); const ST = window.ST || [0.14, 0.04, -0.028];
      const sn = side.clone().addScaledVector(fwd, -0.15); sup = P(h.knucklePalm('L', 'f_middle01', GR(S[0], S[1], S[2]), sy, sn), sy, sn, { i: [S[5] - 2, S[6], S[7]], m: [S[5], S[6], S[7]], r: [S[5] + 4, S[6], S[7]], p: [S[5] + 8, S[6], S[7]], t: [0, 4, 2], aim: { t: { pt: GR(ST[0], ST[1], ST[2]) } } }); }
    else sup = P(G(m.support).addScaledVector(up, -0.025), fwd.clone().multiplyScalar(0.8).addScaledVector(side, 0.5), up.clone().multiplyScalar(0.9).addScaledVector(side, 0.2), { i: [35, 45, 30], m: [50, 58, 40], r: [52, 58, 40], p: [55, 58, 40], t: [25, 12, 6] });
    let pose = sup; this.handShell.visible = false; this.handMag.visible = false;
    if (r) {
      const grab = { i: [55, 60, 40], m: [65, 70, 45], r: [70, 70, 45], p: [72, 70, 45], t: [30, 20, 10] };
      if (W.shell) {
        if (!r.pumping) { const k = (r.t / W.reload) % 1; const sad = G(m.saddle || m.port); const port = G(m.port);
          const atSad = P(sad.clone().addScaledVector(side, -0.03), fwd.clone().multiplyScalar(0.3).addScaledVector(up, -0.95), side.clone(), grab);
          const sg = m.portTop ? -1 : 1; const below = P(port.clone().addScaledVector(up, -0.07 * sg).addScaledVector(fwd, -0.03), fwd.clone(), up.clone().multiplyScalar(sg), grab);
          const push = P(port.clone().addScaledVector(up, -0.035 * sg).addScaledVector(fwd, 0.01), fwd.clone(), up.clone().multiplyScalar(sg), { ...grab, t: [10, 5, 0] });
          pose = blendKeys([[0, sup], [0.3, atSad], [0.4, atSad], [0.62, below], [0.76, push], [1, sup]], k);
          { const ck = W.cart || 'shell'; if (this.handShell.userData.k !== ck) { this.handShell.clear(); this.handShell.add(casingMesh(ck)); this.handShell.userData.k = ck; } } this.handShell.visible = k > 0.33 && k < 0.76; if (m.saddleShells) { const n = m.saddleShells.length; m.saddleShells.forEach((sh2, i) => sh2.visible = i < Math.min(n, g.reserve) - (k > 0.33 && k < 0.76 ? 1 : 0)); }
        }
      } else {
        const dur = W.reload + (r.empty ? W.rack : 0); const k = r.t / dur; const mw = G(m.magwell || m.grip); const belt = h.magPouch ? h.magPouch.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0.05 * f, 0.07, 0)) : h.bonePos('hips').add(new THREE.Vector3(0.1 * f, 0.03, 0.17 * f));
        const bodyFwd = new THREE.Vector3(f, 0, 0);
        const pouch = P(belt, new THREE.Vector3(0, -1, 0).addScaledVector(bodyFwd, 0.2), bodyFwd.clone().negate().add(new THREE.Vector3(0, 0, -0.3 * f)), grab);
        const under = P(mw.clone().addScaledVector(up, -0.12), up.clone().multiplyScalar(0.85).addScaledVector(fwd, 0.3), side.clone(), grab);
        const seat = P(mw.clone().addScaledVector(up, -0.075), up.clone().multiplyScalar(0.85).addScaledVector(fwd, 0.3), side.clone(), { ...grab, i: [20, 20, 10] });
        const slideTop = G(m.slideTop || new THREE.Vector3(-0.01, 0.1, 0)).addScaledVector(up, 0.02); const over = P(slideTop, side.clone().multiplyScalar(0.8).addScaledVector(fwd, -0.2), up.clone().negate(), { i: [60, 70, 50], m: [70, 80, 50], r: [72, 80, 50], p: [74, 80, 50], t: [40, 30, 20] });
        const pulled = P(slideTop.clone().addScaledVector(fwd, -0.06), over.Y, over.N, over.c);
        const keys = [[0, sup], [0.1, P(sup.pos.clone().addScaledVector(side, -0.08).addScaledVector(up, -0.05), sup.Y, sup.N, cupC)], [0.36, pouch], [0.42, pouch], [0.56, under], [0.62, seat]];
        if (r.empty) keys.push([0.68, seat], [0.8, over], [0.86, over], [0.9, pulled], [0.94, P(sup.pos.clone().addScaledVector(side, -0.06), sup.Y, sup.N, cupC)], [1, sup]); else keys.push([0.7, seat], [1, sup]);
        pose = blendKeys(keys, k);
        if (m.parts.mag) { const vis = k > 0.4 && k < 0.62; this.handMag.visible = vis; if (vis) { if (this.handMag.userData.id !== g.id) { this.handMag.clear(); const mm = m.parts.mag.clone(); mm.position.set(0, 0, 0); mm.visible = true; this.handMag.add(mm); this.handMag.userData.id = g.id; this.handMag.scale.copy(m.parts.mag.getWorldScale(new THREE.Vector3())); } } }
      }
    }
    if (window.NOSUP) pose = P(shL.clone().add(new THREE.Vector3(0.1 * f, -0.5, -0.1)), new THREE.Vector3(0, -1, 0), new THREE.Vector3(f, 0, 0), cupC);
    h.poseHand('L', pose.pos, pose.Y, pose.N, pose.c, poleL);
    if (this.handShell.visible) { const a = h.bonePos('handL'), b = h.bonePos('f_middle01L'); this.handShell.position.copy(a.lerp(b, 1.1)).addScaledVector(up, 0.01); this.handShell.quaternion.copy(gr.quaternion); }
    if (this.handMag.visible) { const a = h.bonePos('handL'), b = h.bonePos('f_middle01L'); this.handMag.position.copy(a.lerp(b, 1.0)).addScaledVector(up, 0.035); this.handMag.quaternion.copy(gr.quaternion); }
    // flashlight point
    this.lightPoint.copy(m.group.localToWorld(m.light.clone())); this.muzzle.copy(m.group.localToWorld(m.muzzle.clone()));
  }
  ladderIK() { const h = this.h, B = h.bones; const l = this.ladder; const ph = this.y * 3.3;
    for (const [s, o] of [['R', 0], ['L', Math.PI]]) { const ry = this.y + 1.55 + 0.15 * Math.sin(ph + o); const t = new THREE.Vector3(l.x + (s === 'R' ? 0.2 : -0.2) * -1, Math.round(ry / 0.3) * 0.3, -0.12); h.twoBone(B['upper_arm' + s], B['forearm' + s], B['hand' + s], t, h.bonePos('upper_arm' + s).add(new THREE.Vector3(0, -0.5, 0.5))); }
    const hd = h.bonePos('head'); this.lightPoint.copy(hd).add(new THREE.Vector3(0, 0.15, 0.1)); }
}
const smooth = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
function gauss() { return (Math.random() + Math.random() + Math.random() - 1.5) / 1.5; }
function falloff(d) { return d < 6 ? 1 : Math.max(0.25, 1 - (d - 6) / 18); }
function blendKeys(keys, k) { k = Math.max(0, Math.min(1, k)); let i = 0; while (i < keys.length - 2 && k > keys[i + 1][0]) i++; const [t0, a] = keys[i], [t1, b] = keys[i + 1]; const u = ease((k - t0) / Math.max(1e-5, t1 - t0)); const lc = (x, y) => [0, 1, 2].map((j) => (x[j] || 0) + ((y[j] || 0) - (x[j] || 0)) * u); const c = {}; for (const key of ['i', 'm', 'r', 'p', 't']) c[key] = lc(a.c[key] || a.c.m, b.c[key] || b.c.m); const ac = u < 0.3 ? a.c.aim : u > 0.7 ? b.c.aim : null; if (ac) c.aim = ac;
  return { pos: a.pos.clone().lerp(b.pos, u), Y: a.Y.clone().normalize().lerp(b.Y.clone().normalize(), u), N: a.N.clone().normalize().lerp(b.N.clone().normalize(), u), c }; }
const ease = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
export function angDiff(a, b) { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; }
export function lerpAngle(a, b, t) { return a - angDiff(a, b) * t; }
