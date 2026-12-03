// Creatures: Lurker (hides under water, lunges), Crawler (ceiling stalker, drops), Brute (the drowned thing in the sump).
import { Crawl } from './crawl.js';
import * as THREE from 'three';
import { Human } from './agent.js';
import { L, groundAt as groundAt0, waterAt, blockX, ceilingAt } from './level.js';
const groundAt = (x, y, t) => groundAt0(x, y, t, true); // monsters walk the real floor, never the floating boxes
import { SFX } from './audio.js';
import { fx } from './fx.js';
import { MonsterRig, hasRig } from './beasts.js';
// speeds: everything is deliberately slow now except the two crawlers (ceiling crawler unchanged, water crawler fast)
const STATS = { lurker: { hp: 70, speed: 0.85, dmg: 22, reach: 1.1, r: 0.28 }, crawler: { hp: 45, speed: 3.3, dmg: 14, reach: 0.9, r: 0.24 }, brute: { hp: 650, speed: 0.7, dmg: 38, reach: 1.8, r: 0.5 }, stalker: { hp: 90, speed: 1.15, dmg: 20, reach: 1.15, r: 0.26 },
  wcrawler: { hp: 99999, speed: 6.4, dmg: 18, reach: 1.05, r: 0.3 }, titan: { hp: 1500, speed: 0.95, dmg: 45, reach: 2.2, r: 0.55 } };
export class Enemy {
  constructor(scene, spec) {
    this.type = spec.type; this.S = STATS[this.type]; this.baseY = spec.y; this.hp = this.S.hp; this.x = spec.x; this.y = spec.y; this.vx = 0; this.vy = 0; this.spec = spec;
    this.h = hasRig(this.type) ? new MonsterRig(this.type) : new Human(this.type); scene.add(this.h.root); this.facing = -1; this.yaw = -Math.PI / 2; this.t = Math.random() * 3; this.cool = 0; this.stagger = 0; this.dead = false; this.visible = true; this.target = null; this.alerted = false; this.soundT = 2 + Math.random() * 4; this.flip = 0;
    if (this.type === 'lurker') { this.state = 'submerged'; this.h.play('Swim_Idle_Loop'); }
    else if (this.type === 'crawler') { this.state = spec.ceil ? 'ceiling' : 'ground'; this.h.play('Crouch_Fwd_Loop', { speed: 0.6 }); this.flip = spec.ceil ? 1 : 0; }
    else if (this.type === 'stalker') { this.state = 'watch'; this.h.play('Idle_Loop', { speed: 0.4 }); this.home = spec.x; }
    else if (this.type === 'wcrawler') { this.state = 'roam'; this.armored = true; this.h.play('Crouch_Fwd_Loop', { speed: 0.5 }); this.roamX = spec.x; this.roamT = 0; }
    else if (this.type === 'titan') { this.state = 'enter'; this.st = 0; this.alerted = true; this.h.play('Jump_Start', { once: true, fade: 0, speed: 0.9 }); }
    else { this.state = spec.dormant ? 'dormant' : 'walk'; this.h.play('Idle_Loop'); }
    if (this.type === 'crawler' || this.type === 'wcrawler') { this.crawl = new Crawl(this, this.type === 'wcrawler' ? { Hh: 0.46, undulate: 0.16, stride: 0.6 } : { Hh: 0.42, stride: 0.5 }); this.atkT = 0; const pl = this.h.play.bind(this.h); this.h.play = (n, o) => { if (n === 'Punch_Jab') this.atkT = 0.78 / ((o && o.speed) || 1); return pl(n, o); }; }
    this.place();
  }
  center() { if (this.type === 'crawler' && this.flip > 0.5) return { x: this.x, y: this.y - 0.5 }; const hh = this.type === 'titan' ? 1.9 : this.type === 'wcrawler' ? 0.55 : this.type === 'brute' ? 1.3 : this.type === 'stalker' ? 1.1 : this.state === 'stalk' || this.type === 'crawler' ? 0.55 : 0.9; return { x: this.x, y: this.y + hh }; }
  rayHit(ox, oy, dx, dy, maxD) {
    if (this.dead || !this.visible || this.state === 'submerged' || this.state === 'dormant') return null;
    const pts = this.hitPts(); let best = null;
    for (const [px, py, r] of pts) { const t = (px - ox) * dx + (py - oy) * dy; if (t < 0 || t > maxD) continue; const cx = ox + dx * t - px, cy = oy + dy * t - py; const d2 = cx * cx + cy * cy; if (d2 < r * r) { const tt = t - Math.sqrt(r * r - d2); if (best === null || tt < best) best = tt; } }
    return best;
  }
  hitPts() { const h = this.h; const out = []; for (const bn of ['hips', 'spine002', 'head', 'shinL', 'shinR']) { const p = h.bonePos(bn); out.push([p.x, p.y, bn === 'head' ? this.S.r * 0.75 : this.S.r]); } return out; }
  damage(d, hx, hy, dx, dy, from) {
    if (this.dead) return; if (this.armored) { this.alerted = true; return; } /* armoured scales: bullets do nothing (player.js shows sparks + plink) */ this.hp -= d; this.alerted = true; this.target = from; this.stagger = this.type === 'brute' || this.type === 'titan' ? 0.06 : 0.28; this.vx += dx * (this.type === 'brute' || this.type === 'titan' ? 0.15 : 2.2); if (this.h.isRig && this.hp > 0 && this.state !== 'strike' && this.state !== 'lunge') this.h.hit();
    if (this.type === 'crawler' && this.state === 'ceiling') { this.state = 'drop'; this.vy = 0; }
    if (Math.random() < 0.5) SFX.creature(this.type, this.x, this.y + 1, 'pain');
    this.jerk = 1;
    if (this.hp <= 0) this.kill();
  }
  kill() { SFX.creature(this.type, this.x, this.y + 1, 'death'); fx.blood(this.x, this.y + 0.2, 0, this.type === 'brute' ? 2.2 : 1.6); this.dead = true; this.state = 'dead'; this.h.play('Death01', { once: true, fade: 0.12 }); SFX.creature(this.type, this.x, this.y + 1, 'pain'); this.deadT = 0; if (this.flip > 0.5) { this.flip = 0; this.vy = 0; this.state = 'deadfall'; } }
  hear(x, y, r) { if (this.dead) return; const d = Math.hypot(x - this.x, y - this.y); if (d < r) { this.alerted = true; this.heardX = x; } }
  pickTarget(g) {
    let best = null, bd = 1e9; const cands = [g.player, ...g.survivors.filter((s) => s.following && !s.dead)];
    for (const c of cands) { if (c.dead) continue; const d = Math.abs(c.x - this.x) + Math.abs(c.y - this.y) * 1.5 + (c === g.player ? 0 : 9); if (d < bd) { bd = d; best = c; } }
    return best;
  }
  flareNear(g) { for (const f of g.flares) if (f.kind === 'flare' && f.life > 0 && Math.abs(f.x - this.x) < 4.5 && Math.abs(f.y - this.y) < 3) return f; return null; }
  place() {
    const h = this.h, r = h.root; this.yaw += ((this.facing > 0 ? Math.PI / 2 : -Math.PI / 2) - this.yaw) * 0.25;
    r.position.set(this.x, this.y, 0); r.rotation.set(0, this.yaw, 0);
    if (this.flip > 0) { r.rotation.z = Math.PI * this.flip; r.position.y = this.y; }
    if (this.type === 'lurker' && this.state === 'submerged') r.position.y = this.y - 1.35 + Math.sin(this.t) * 0.05;
    r.updateMatrixWorld(true);
  }
  update(dt, g) {
    this.t += dt; this.cool = Math.max(0, this.cool - dt); this.stagger = Math.max(0, this.stagger - dt); const h = this.h;
    // cull distant
    const far = Math.abs(this.x - g.player.x) > 30; h.root.visible = !far; if (far && !this.alerted) return;
    if (this.dead) return this.updateDead(dt, g);
    const T = this.target = this.pickTarget(g); const dx = T ? T.x - this.x : 0, dy = T ? T.y - this.y : 0, dist = Math.hypot(dx, dy);
    this.soundT -= dt; if (this.soundT <= 0 && dist < 22) { this.soundT = 3 + Math.random() * 5; SFX.creature(this.type, this.x, this.y + 1, 'idle'); }
    // approach cue: type-specific hunting sound, positioned so the player hears which monster and from which side
    if (T && this.alerted !== false && dist < 26 && dist > 2.2 && (Math.abs(this.vx) > 0.6 || (this.state === 'submerged' && dist < 16))) { this.apT = (this.apT ?? 0.5) - dt; if (this.apT <= 0) { this.apT = SFX.approachEvery(this.type) * (0.8 + Math.random() * 0.4); SFX.approach(this.type, this.x, this.y + 0.8); } }
    const flare = this.flareNear(g);
    this[this.type](dt, g, T, dx, dy, dist, flare);
    if (this.jerk) { this.jerk = Math.max(0, this.jerk - dt * 5); }
    h.update(dt);
    if (this.crawl) this.atkT = Math.max(0, (this.atkT || 0) - dt);
    if (this.jerk > 0 && h.bones.spine002 && !this.crawl) { const b = h.bones.spine002; b.rotateX(-this.jerk * (h.isRig ? 0.25 : 0.5)); }
    // hunched posture for creatures
    if (h.isRig) { if (this.type === 'stalker' && h.bones.head) h.bones.head.rotateZ(Math.sin(this.t * 0.7) * 0.3); } else if (this.type === 'stalker') { h.bones.neck.rotateX(0.25); h.bones.head.rotateZ(Math.sin(this.t * 0.7) * 0.35); } else if (this.type !== 'brute' && !this.crawl) { h.bones.spine003.rotateX(0.35); h.bones.neck.rotateX(-0.3); }
    this.place();
    if (this.crawl) this.crawl.update(dt, !(this.atkT > 0 || this.state === 'leap' || this.state === 'drop' || this.state === 'deadfall' || this.state === 'rise'));
  }
  // director says another monster owns this area: back off out of sight (water crawler sinks away), then go dormant until called back
  offUpdate(dt, g) {
    if (this.dead) return this.updateDead(dt, g); const h = this.h, P = g.player; const dx = this.x - P.x;
    if (this.gone) { h.root.visible = false; this.visible = false; return; }
    this.t += dt; this.visible = true; h.root.visible = true; this.pend = 0; this.pendC = 0; this.crouchT = 0;
    if (this.type === 'brute' && this.state === 'dormant') { h.root.visible = false; return; }
    if (this.type === 'wcrawler') { this.y -= dt * 0.8; if (Math.random() < dt * 8) fx.ripple(this.x, waterAt(this.x), 0.5); h.play('Crouch_Fwd_Loop', { speed: 0.5 }); h.update(dt); this.place(); if (this.crawl) this.crawl.update(dt, true); if (this.y < (this.baseY ?? 0) - 1.3) { this.gone = true; this.y = this.baseY ?? 0; h.root.visible = false; } return; }
    if (this.type === 'crawler' && this.state === 'ceiling') { h.play('Crouch_Idle_Loop', { speed: 0.5 }); h.update(dt); this.place(); if (this.crawl) this.crawl.update(dt, true); if (Math.abs(dx) > 14) this.gone = true; return; }
    if (this.state === 'drop' || this.state === 'leap' || this.state === 'lunge' || this.state === 'enter') { this[this.type](dt, g, null, 0, 0, 99, null); h.update(dt); this.place(); return; }
    const dir = Math.sign(dx) || this.facing; this.move(dt, Math.max(1.3, this.S.speed * 1.15), dir); this.facing = dir;
    h.play(this.crawl ? 'Crouch_Fwd_Loop' : 'Walk_Formal_Loop', { speed: this.crawl ? 1.2 : 0.8 }); h.update(dt); this.place(); if (this.crawl) this.crawl.update(dt, true);
    if (Math.abs(dx) > 15 || (Math.abs(this.vx) < 0.05 && Math.abs(dx) > 9)) { this.gone = true; h.root.visible = false; this.visible = false; if (this.type === 'stalker') this.state = 'watch'; if (this.type === 'crawler') this.state = 'ground'; }
  }
  move(dt, speed, dir) {
    this.vx += (dir * speed - this.vx) * Math.min(1, dt * 6); if (this.stagger > 0) this.vx *= 0.85;
    let nx = this.x + this.vx * dt; const b = blockX(this.x, nx, this.y + 0.1, 1.4); if (b) { nx = b.x - Math.sign(this.vx) * 0.01; this.vx = 0; }
    const gr = groundAt(nx, this.y, 0.5); if (gr && Math.abs(gr.y - this.y) < (this.type === 'wcrawler' ? 1.8 : 0.6)) { this.x = nx; this.y += (gr.y - this.y) * Math.min(1, dt * 12); } else this.vx = 0;
    if (Math.abs(this.vx) > 0.1) this.facing = Math.sign(this.vx);
    const wy = waterAt(this.x); if (wy > this.y && Math.abs(this.vx) > 0.4 && Math.random() < dt * 4) fx.ripple(this.x, wy, 0.6);
    this.stepT = (this.stepT ?? 0) - dt * Math.abs(this.vx); if (this.stepT <= 0 && Math.abs(this.vx) > 0.3) { this.stepT = this.type === 'titan' ? 2.0 : this.type === 'brute' ? 1.3 : this.type === 'crawler' || this.type === 'wcrawler' ? 0.45 : 0.75; SFX.cstep(this.type, this.x, this.y, wy > this.y); if (this.type === 'brute' || this.type === 'titan') fx.ripple(this.x, Math.max(wy, this.y), this.type === 'titan' ? 2 : 1.2); }
  }
  attack(g, T, dmg) { const ok = T.hurt ? T.hurt(dmg, this.x) : false; if (T === g.player) {} else if (T.hurt) {} SFX.creature(this.type, this.x, this.y + 1, 'attack'); return ok; }
  lurker(dt, g, T, dx, dy, dist, flare) {
    const h = this.h; const wy = waterAt(this.x);
    if (this.state === 'submerged') { this.visible = false; if (Math.random() < dt * 1.5) fx.ripple(this.x + (Math.random() - 0.5) * 0.6, wy, 0.4);
      if (T && Math.abs(dy) < 2 && (dist < 6.5 || (this.alerted && dist < 14))) { const dir = Math.sign(dx); this.vx = dir * 1.6; let nx = this.x + this.vx * dt; if (waterAt(nx) > -50 && !blockX(this.x, nx, this.y + 0.1, 1)) this.x = nx; this.facing = dir; if (Math.random() < dt * 6) fx.ripple(this.x, wy, 0.5);
        if (dist < 3.2 && !flare) { this.state = 'rise'; this.st = 0; SFX.splash(this.x, wy, 1.6); fx.splash(this.x, wy, 1.6); SFX.creature('lurker', this.x, this.y + 1, 'attack'); g.onEnemyReveal && g.onEnemyReveal(this); } }
      return; }
    this.visible = true;
    if (this.state === 'rise') { this.st += dt; h.play('Jump_Start', { once: true, fade: 0.05, speed: 1.6 }); if (this.st > 0.35) { this.state = 'lunge'; this.vy = 3.6; this.vx = Math.sign(dx || this.facing) * 4.6; this.y += 0.01; h.play('Punch_Jab', { once: true, fade: 0.1, speed: 0.8 }); this.hitDone = false; } return; }
    if (this.state === 'lunge') { this.vy -= 13 * dt; this.x += this.vx * dt; this.y += this.vy * dt; const b = blockX(this.x - this.vx * dt, this.x, this.y, 1.5); if (b) { this.x = b.x - Math.sign(this.vx) * 0.05; this.vx = 0; }
      if (!this.hitDone && T && dist < 1.2) { this.hitDone = true; this.attack(g, T, this.S.dmg); }
      const gr = groundAt(this.x, this.y, 0.0); if (this.vy < 0 && gr && this.y <= gr.y) { this.y = gr.y; this.state = 'stalk'; fx.splash(this.x, wy, 1.0); SFX.splash(this.x, wy, 1); this.cool = 1.0; } return; }
    if (this.state === 'stalk') {
      if (flare) { this.move(dt, 2.2, Math.sign(this.x - flare.x)); h.play('Crouch_Fwd_Loop', { speed: 1.4 }); if (Math.abs(this.x - flare.x) > 6 && wy > this.y + 0.3) { this.state = 'submerged'; fx.splash(this.x, wy, 0.8); } return; }
      if (this.stagger > 0) { h.play('Crouch_Idle_Loop'); this.move(dt, 0, 0); return; }
      if (T && dist < this.S.reach && this.cool <= 0) { h.play('Punch_Jab', { once: true, fade: 0.08 }); this.cool = 1.3; this.pend = 0.3; }
      if (this.pend) { this.pend -= dt; if (this.pend <= 0) { this.pend = 0; if (T && Math.hypot(T.x - this.x, T.y - this.y) < this.S.reach + 0.25) this.attack(g, T, this.S.dmg); } }
      else if (T && dist > 0.8 && Math.abs(dy) < 2.5) { this.move(dt, this.S.speed, Math.sign(dx)); h.play('Crouch_Fwd_Loop', { speed: 1.3 }); }
      else { this.move(dt, 0, 0); if (this.cool <= 0.6) h.play('Crouch_Idle_Loop'); }
      if (this.hp < this.S.hp * 0.45 && wy > this.y + 0.3 && Math.random() < dt * 0.5 && !this.dove) { this.dove = true; this.state = 'submerged'; fx.splash(this.x, wy, 1.2); SFX.splash(this.x, wy, 1.2); this.h.play('Swim_Idle_Loop'); }
    }
  }
  crawler(dt, g, T, dx, dy, dist, flare) {
    const h = this.h;
    if (this.state === 'ceiling') { this.flip = 1; const cy = this.spec.y; this.y = cy;
      if (T && Math.abs(dx) < 11 && T.y < cy) { const dir = Math.sign(dx); if (Math.abs(dx) > 0.6) { this.x += dir * 1.5 * dt; this.facing = dir; h.play('Crouch_Fwd_Loop', { speed: 0.9 }); } else h.play('Crouch_Idle_Loop');
        if (Math.abs(dx) < 1.4 && !flare) { this.state = 'drop'; this.vy = 0; SFX.creature('crawler', this.x, this.y, 'attack'); g.onEnemyReveal && g.onEnemyReveal(this); } }
      else h.play('Crouch_Idle_Loop', { speed: 0.5 }); return; }
    if (this.state === 'drop' || this.state === 'deadfall') { this.vy -= 14 * dt; this.y += this.vy * dt; this.flip = Math.max(0, this.flip - dt * 3.5);
      const gr = groundAt(this.x, this.y + 0.4, 0.0); if (gr && this.y <= gr.y && this.vy < 0) { this.y = gr.y; this.flip = 0; this.state = this.state === 'deadfall' ? 'dead' : 'ground'; SFX.thud(this.x, this.y, 0.4); const wy = waterAt(this.x); if (wy > this.y) { fx.splash(this.x, wy, 1.2); SFX.splash(this.x, wy, 1); } this.cool = 0.4; } return; }
    if (this.state === 'leap') { this.vy -= 14 * dt; this.x += this.vx * dt; this.y += this.vy * dt; if (!this.hitDone && T && dist < 1.0) { this.hitDone = true; this.attack(g, T, this.S.dmg); }
      const b = blockX(this.x - this.vx * dt, this.x, this.y, 1); if (b) { this.x = b.x - Math.sign(this.vx) * 0.05; this.vx = 0; }
      const gr = groundAt(this.x, this.y + 0.3, 0.0); if (gr && this.y <= gr.y && this.vy < 0) { this.y = gr.y; this.state = 'ground'; this.cool = 0.9; } return; }
    // ground
    if (flare) { this.move(dt, 3.5, Math.sign(this.x - flare.x)); h.play('Crouch_Fwd_Loop', { speed: 2.0 }); return; }
    if (this.stagger > 0) { this.move(dt, 0, 0); h.play('Crouch_Idle_Loop'); return; }
    if (T && dist < 3.0 && dist > 1.2 && this.cool <= 0 && Math.abs(dy) < 1.5 && !this.crouchT) { this.crouchT = 0.5; SFX.creature('crawler', this.x, this.y, 'attack'); }
    if (this.crouchT) { this.crouchT -= dt; this.move(dt, 0, 0); h.play('Crouch_Idle_Loop'); if (this.crouchT > 0) return; this.crouchT = 0; }
    if (T && dist < 3.4 && dist > 1.2 && this.cool <= 0 && Math.abs(dy) < 1.5) { this.state = 'leap'; this.vx = Math.sign(dx) * 5.5; this.vy = 3.6; this.hitDone = false; this.facing = Math.sign(dx); h.play('Punch_Jab', { once: true, fade: 0.05 }); SFX.creature('crawler', this.x, this.y, 'attack'); return; }
    if (this.pendC) { this.pendC -= dt; this.move(dt, 0, 0); if (this.pendC <= 0) { this.pendC = 0; if (T && Math.hypot(T.x - this.x, T.y - this.y) < 1.4) this.attack(g, T, this.S.dmg * 0.7); } return; }
    if (T && dist <= 1.2 && this.cool <= 0) { this.cool = 1.4; this.pendC = 0.45; h.play('Punch_Jab', { once: true, fade: 0.05, speed: 0.7 }); SFX.creature('crawler', this.x, this.y, 'attack'); return; }
    if (T && Math.abs(dx) > 0.7 && Math.abs(dy) < 3) { this.move(dt, this.S.speed, Math.sign(dx)); h.play('Crouch_Fwd_Loop', { speed: 1.9 }); }
    else { this.move(dt, 0, 0); h.play('Crouch_Idle_Loop'); }
  }
  stalker(dt, g, T, dx, dy, dist, flare) { // gaunt watcher: stands still at the edge of the light, then sprints in, strikes, and retreats
    const h = this.h; this.visible = true;
    if (flare) { this.move(dt, this.S.speed * 0.8, Math.sign(this.x - flare.x)); h.play('Walk_Formal_Loop', { speed: 0.7 }); return; }
    if (this.state === 'watch') { this.move(dt, 0, 0); if (T) this.facing = Math.sign(dx) || this.facing; h.play('Idle_Loop', { speed: 0.4 });
      if (T && Math.abs(dy) < 2.5 && (dist < 9 || (this.alerted && dist < 16))) { this.state = 'charge'; SFX.creature('lurker', this.x, this.y + 1.5, 'attack'); g.onEnemyReveal && g.onEnemyReveal(this); } return; }
    if (this.state === 'charge') { if (!T) { this.state = 'watch'; return; } h.play('Walk_Formal_Loop', { speed: 0.75 }); this.move(dt, this.S.speed, Math.sign(dx));
      if (dist < this.S.reach && this.cool <= 0) { h.play('Punch_Jab', { once: true, fade: 0.06, speed: 0.7 }); this.cool = 2.0; this.pend = 0.55; this.state = 'strike'; SFX.creature('stalker', this.x, this.y + 1.5, 'attack'); } return; }
    if (this.state === 'strike') { this.move(dt, 0, 0); this.pend -= dt; if (this.pend <= 0 && !this.struck) { this.struck = true; if (T && Math.hypot(T.x - this.x, T.y - this.y) < this.S.reach + 0.3) this.attack(g, T, this.S.dmg); }
      if (this.pend < -0.35) { this.struck = false; this.state = 'retreat'; this.retT = 1.3 + Math.random(); } return; }
    if (this.state === 'retreat') { this.retT -= dt; this.move(dt, this.S.speed * 0.7, T ? -Math.sign(dx) : -this.facing); h.play('Walk_Formal_Loop', { speed: 0.55 }); if (T) this.facing = Math.sign(dx) || this.facing; if (this.retT <= 0 || this.stagger > 0) this.state = this.stagger > 0 ? 'charge' : 'watch'; return; }
    this.state = 'watch';
  }
  // WATER CRAWLER: armoured (bullets ring off the scales), lives in the flood, fast. Rushes the moment the player touches the water,
  // cannot reach anyone standing on a floating box / debris / dry ledge and loses interest.
  wcrawler(dt, g, T, dx, dy, dist, flare) {
    const h = this.h; this.visible = true; const P = g.player; const seg = this.seg || (this.seg = L.waters.find((w) => this.x >= w.x0 && this.x <= w.x1) || { x0: this.x - 8, x1: this.x + 8 });
    const wet = !P.dead && P.depth > 0.06 && P.x > seg.x0 + 0.4 && P.x < seg.x1 - 0.4 && Math.abs(P.y - this.y) < 1.6;
    const hide = waterAt(this.x) > this.y + 0.1; this.h.root.visible = true;
    if (this.state === 'rush' && !wet) { this.state = 'lose'; this.loseT = 2.2 + Math.random() * 1.5; }
    if (this.state !== 'rush' && wet) { this.state = 'rush'; this.rushT = 0; SFX.creature('wcrawler', this.x, this.y + 0.6, 'attack'); g.onEnemyReveal && g.onEnemyReveal(this); }
    if (this.state === 'rush') { this.rushT += dt; this.facing = Math.sign(P.x - this.x) || this.facing;
      if (this.pend) { this.pend -= dt; this.move(dt, 0, 0); if (this.pend <= 0) { this.pend = 0; if (P.depth > 0.06 && Math.abs(P.x - this.x) < this.S.reach + 0.35) this.attack(g, P, this.S.dmg); } return; }
      if (Math.abs(P.x - this.x) < this.S.reach && this.cool <= 0) { h.play('Punch_Jab', { once: true, fade: 0.05, speed: 0.9 }); this.pend = 0.42; this.cool = 1.4; SFX.creature('wcrawler', this.x, this.y + 0.6, 'attack'); return; }
      this.move(dt, Math.abs(P.x - this.x) > 0.6 ? this.S.speed : 0, Math.sign(P.x - this.x)); this.x = Math.max(seg.x0 + 0.3, Math.min(seg.x1 - 0.3, this.x)); h.play('Crouch_Fwd_Loop', { speed: 2.6 }); if (Math.random() < dt * 14) fx.ripple(this.x, waterAt(this.x), 0.5); return; }
    if (this.state === 'lose') { this.loseT -= dt; this.move(dt, 0, 0); h.play('Idle_Loop', { speed: 0.5 }); if (this.loseT <= 0) { this.state = 'roam'; this.roamT = 0; } return; }
    // roam: slow patrol along its stretch of flooded tunnel
    this.roamT -= dt; if (this.roamT <= 0) { this.roamT = 3 + Math.random() * 5; this.roamX = seg.x0 + 1 + Math.random() * Math.max(1, seg.x1 - seg.x0 - 2); }
    const d = this.roamX - this.x; if (Math.abs(d) > 0.5) { this.move(dt, 0.9, Math.sign(d)); h.play('Crouch_Fwd_Loop', { speed: 0.55 }); } else { this.move(dt, 0, 0); h.play('Idle_Loop', { speed: 0.4 }); }
  }
  // TALL MAIN MONSTER: slow, enormous reach, relentless. Not armoured, no water rush.
  titan(dt, g, T, dx, dy, dist, flare) {
    const h = this.h; this.visible = true; this.h.root.visible = true; this.alerted = true;
    if (this.state === 'enter') { this.st += dt; this.move(dt, 0, 0); if (this.st > 0.4 && !this.roared) { this.roared = true; SFX.creature('titan', this.x, this.y + 2.5, 'roar'); } if (this.st > 2.6) { this.state = 'walk'; } return; }
    if (this.pend) { this.pend -= dt; this.move(dt, 0, 0); if (this.pend <= 0) { this.pend = 0; if (T && Math.abs(T.x - this.x) < this.S.reach + 0.5 && Math.abs(T.y - this.y) < 3.2) { this.attack(g, T, this.S.dmg); if (T.vx !== undefined) T.vx += Math.sign(T.x - this.x) * 5; } fx.splash(this.x + this.facing * 1.6, Math.max(waterAt(this.x), this.y + 0.1), 1.3); } return; }
    if (T && Math.abs(dx) < this.S.reach && Math.abs(dy) < 3.2 && this.cool <= 0) { this.facing = Math.sign(dx) || this.facing; h.play('Punch_Jab', { once: true, fade: 0.2, speed: 0.75 }); this.pend = 0.95; this.cool = 3.6; SFX.creature('titan', this.x, this.y + 2.5, 'attack'); return; }
    if (T && Math.abs(dx) > 1.3) { this.move(dt, flare ? 0.4 : this.S.speed, Math.sign(dx)); h.play('Walk_Formal_Loop', { speed: 1.0 }); } else { this.move(dt, 0, 0); if (this.cool < 2.6) h.play('Idle_Loop', { speed: 1 }); }
  }
  brute(dt, g, T, dx, dy, dist, flare) {
    const h = this.h;
    if (this.state === 'dormant') { this.visible = false; h.root.visible = false; return; }
    h.root.visible = true; this.visible = true;
    if (this.state === 'emerge') { this.st += dt; h.play('Jump_Start', { once: true, fade: 0.1, speed: 0.6 }); this.y = Math.min(0, -3 + this.st * 1.6); if (this.st < 0.1) { SFX.stinger(); } if (Math.random() < dt * 8) fx.splash(this.x + (Math.random() - 0.5), 0.55, 1.2);
      if (this.y >= 0) { this.y = 0; this.x = Math.max(this.x, 184.6); this.state = 'walk'; SFX.creature('brute', this.x, this.y + 2, 'attack'); fx.splash(this.x, 0.55, 2.5); SFX.splash(this.x, 0.55, 2); } return; }
    if (this.stagger > 0 && this.hp < this.S.hp * 0.3) { this.move(dt, 0, 0); return; }
    if (this.pend) { this.pend -= dt; this.move(dt, 0, 0); if (this.pend <= 0) { this.pend = 0; if (T && Math.abs(T.x - this.x) < this.S.reach + 0.3 && Math.abs(T.y - this.y) < 2) { this.attack(g, T, this.S.dmg); if (T.vx !== undefined) { T.vx += Math.sign(T.x - this.x) * 6; } } SFX.thud(this.x, this.y, 0.8); fx.splash(this.x + this.facing * 1.4, 0.55, 1.5); } return; }
    if (T && Math.abs(dx) < this.S.reach && Math.abs(dy) < 2 && this.cool <= 0) { this.facing = Math.sign(dx) || this.facing; h.play('Punch_Jab', { once: true, fade: 0.15, speed: 0.55 }); this.pend = 0.75; this.cool = 2.2; SFX.creature('brute', this.x, this.y + 2, 'attack'); return; }
    if (T && Math.abs(dx) > 1.0) { const sp = flare ? 0.6 : this.S.speed * (this.hp < this.S.hp * 0.4 ? 1.35 : 1); this.move(dt, sp, Math.sign(dx)); this.x = Math.max(this.x, 184.6); h.play('Walk_Formal_Loop', { speed: 0.65 }); }
    else { this.move(dt, 0, 0); if (this.cool < 1) h.play('Idle_Loop'); }
  }
  wake() { if (this.state === 'dormant') { this.state = 'emerge'; this.st = 0; this.y = -3; this.alerted = true; } }
  updateDead(dt, g) { this.deadT += dt; const h = this.h;
    if (this.state === 'deadfall') { this.vy -= 14 * dt; this.y += this.vy * dt; this.flip = Math.max(0, this.flip - dt * 3); const gr = groundAt(this.x, this.y + 0.4, 0); if (gr && this.y <= gr.y) { this.y = gr.y; this.state = 'dead'; SFX.thud(this.x, this.y, 0.5); } }
    h.update(dt); const wy = waterAt(this.x); if (wy > this.y && this.deadT > 2) { this.y -= dt * 0.15; if (this.deadT > 2 && this.deadT < 2.1) fx.splash(this.x, wy, 1); }
    if (this.deadT > 12) h.root.visible = false; this.place(); }
}
