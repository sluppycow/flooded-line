// Survivors: wait in hiding until found, then follow the agent's exact path (breadcrumb trail), cower near creatures.
import * as THREE from 'three';
import { Human } from './agent.js';
import { cloneModel } from './assets.js';
import { waterAt, L, groundAt } from './level.js';
import { SFX } from './audio.js';
import { fx } from './fx.js';
import { SV, SURV_MODELS, SurvBody, onSurvivorModels, ensureSurvivor } from './survbody.js';
const FALLBACK = { Cower_Loop: 'Crouch_Idle_Loop', Idle_Scared_Loop: 'Idle_Loop', Limp_Loop: 'Walk_Loop' };
export class Survivor {
  constructor(scene, spec, idx) {
    this.spec = spec; this.id = spec.id; this.name = spec.name; this.idx = idx; this.x = spec.x; this.y = spec.y; this.hp = 160; this.female = !!spec.female; this.dead = false; this.following = false; this.safe = false; this.order = 0;
    this.h = new Human('survivor', { outfit: spec.outfit }); scene.add(this.h.root); this.facing = -1; this.yaw = -Math.PI / 2; this.vx = 0; this.stepT = 0; this.cower = false;
    this.scene = scene; this.anim(spec.pose === 'sit' ? 'Sitting_Idle_Loop' : spec.pose === 'crouchidle' ? 'Crouch_Idle_Loop' : 'Cower_Loop'); this.inv = 0; this.place(); this.useGB(); if (!this.h.isGB) onSurvivorModels(() => this.useGB());
    if (spec.pose === 'sit') { const c = cloneModel('plastic_crate_03'); const bb = new THREE.Box3().setFromObject(c); const hgt = bb.max.y - bb.min.y || 0.3; c.scale.setScalar(0.4 / hgt); c.position.set(spec.x + 0.3, spec.y - bb.min.y * 0.4 / hgt, -0.38); c.rotation.y = 0.1; scene.add(c); }
  }
  // play a clip by its survivor-model name; the old procedural body falls back to the nearest UAL clip
  anim(name, o = {}) { if (!o.once) this.lastAnim = name; const n = this.h.isGB || !FALLBACK[name] ? name : FALLBACK[name]; return this.h.play(n, o); }
  useGB() { const kind = this.spec.model || SURV_MODELS[this.id]; if (this.h.isGB || !SV[kind] || !this.h.root.parent) return; const nb = new SurvBody(kind); const par = this.h.root.parent; par.remove(this.h.root); par.add(nb.root); nb.root.visible = this.h.root.visible;
    this.h = nb; nb.play(this.dead ? 'Death01' : (this.lastAnim || 'Idle_Loop'), { fade: 0, once: this.dead }); if (this.dead) nb.cur.time = nb.cur.getClip().duration; this.place(); }
  hurt(d, fromX) { if (this.dead || this.inv > 0 || this.safe) return false; /* v7: survivors are much tougher, and cowering protects them further */ d *= this.cower ? 0.22 : 0.4; this.hp -= d; this.inv = 2.0; SFX.whimper(this.x, this.y + 1.4, this.female); this.anim('Hit_Chest', { once: true, fade: 0.05 }); this.hitT = 0.35; fx.ichor(new THREE.Vector3(this.x, this.y + 1.2, 0), Math.sign(this.x - (fromX ?? this.x)), 0.3, 0.6);
    if (this.hp <= 0) { this.dead = true; this.following = false; this.anim('Death01', { once: true, fade: 0.1 }); this.onDeath && this.onDeath(this); } return true; }
  place() { const r = this.h.root; this.yaw += ((this.facing > 0 ? Math.PI / 2 : -Math.PI / 2) - this.yaw) * 0.2; if (this.climb) this.yaw = Math.PI; r.position.set(this.x, this.y, -0.35 - this.order * 0.15); r.rotation.y = this.yaw; r.updateMatrixWorld(true); }
  update(dt, g) {
    this.inv = Math.max(0, this.inv - dt); const h = this.h; const P = g.player;
    if (!h.isGB && Math.abs(this.x - P.x) < 60) ensureSurvivor(this.spec.model || SURV_MODELS[this.id]);
    if (Math.abs(this.x - P.x) > 35 && !this.following) { h.root.visible = false; return; } h.root.visible = true;
    if (this.dead) { h.update(dt); this.place(); return; }
    if (this.hitT) { this.hitT = Math.max(0, this.hitT - dt); }
    if (this.following && !this.safe) {
      // threat check
      let threat = null; for (const e of g.enemies) if (!e.dead && e.visible && Math.abs(e.x - this.x) < 3.5 && Math.abs(e.y - this.y) < 2.5) threat = e;
      const want = 1.3 + this.order * 1.0; let tp = null; { /* v9: walk back along the breadcrumb trail by arc length and interpolate, so the follow target glides instead of jumping crumb to crumb */
        let acc = 0, px = P.x, py = P.y; for (let i = 0; i < P.trail.length; i++) { const c = P.trail[i]; const seg = Math.hypot(c.x - px, c.y - py);
          if (acc + seg >= want) { const k = seg > 1e-6 ? (want - acc) / seg : 0; tp = { x: px + (c.x - px) * k, y: py + (c.y - py) * k, ladder: c.ladder }; break; } acc += seg; px = c.x; py = c.y; }
        if (!tp) tp = P.trail.length ? P.trail[P.trail.length - 1] : { x: P.x, y: P.y }; }
      const dx = tp.x - this.x, dy = tp.y - this.y; const d = Math.hypot(dx, dy);
      if (threat && !this.climb && d < 4) { this.cower = true; this.facing = Math.sign(threat.x - this.x) || this.facing; if (!this.hitT) this.anim('Cower_Loop', { fade: 0.15 });
        /* flee: shuffle back away from the creature while there is floor, then huddle */ const away = Math.sign(this.x - threat.x) || 1; if (Math.abs(threat.x - this.x) < 2.2) { const nx = this.x + away * 2.4 * dt; const gr = groundAt(nx, this.y + 0.3, 0.4); if (gr && Math.abs(gr.y - this.y) < 0.35) { this.x = nx; this.y = gr.y; } }
        this.whT = (this.whT ?? 0) - dt; if (this.whT <= 0) { this.whT = 2.5 + Math.random() * 3; if (Math.random() < 0.6) SFX.whimper(this.x, this.y + 1.4, this.female); else SFX.sbreath(this.x, this.y + 1.4, this.female); } }
      else {
        this.cower = false; const wd = Math.max(0, waterAt(this.x) - this.y); this.limp = this.hp < 100; const maxs = (this.limp ? (d > 4 ? 2.5 : 2.0) : (d > 4 ? 4.4 : 3.6)) * (1 - Math.min(1, wd) * 0.45);
        const step = Math.min(d, maxs * dt); if (d > 0.02) { this.x += dx / d * step; this.y += dy / d * step; }
        const spd = dt > 0 ? Math.abs(this.x - (this._px ?? this.x)) / dt : 0; this._px = this.x; this.climb = tp.ladder && Math.abs(dy) > 0.01 && Math.abs(dx) < 0.1;
        if (Math.abs(dx) > 0.03) this.facing = Math.sign(dx);
        if (!this.hitT) { const scared = g.enemies.some((e) => !e.dead && e.visible && Math.abs(e.x - this.x) < 9 && Math.abs(e.y - this.y) < 3);
          if (this.climb) this.anim('Walk_Loop', { speed: Math.sign(dy) * 0.8 }); else if (this.limp && spd > 0.25) this.anim('Limp_Loop', { speed: spd / (this.h.isGB ? 0.5 : 0.55) }); else if (spd > (this.jogOn ? 2.2 : 2.6)) { this.jogOn = true; this.anim('Jog_Fwd_Loop', { speed: spd / (this.h.isGB ? 4.8 : 5.6) }); } else if (spd > 0.12) { this.jogOn = false; this.anim('Walk_Loop', { speed: spd / (this.h.isGB ? 0.92 : 1.06) }); } else this.anim(scared ? 'Idle_Scared_Loop' : 'Idle_Loop', { fade: 0.4 }); }
        if (spd > 0.4) { this.stepT -= dt * spd / 1.3; if (this.stepT <= 0) { this.stepT = 0.5; const s = wd > 0.05 ? 'water' : 'concrete'; SFX.step(this.x, this.y, s, spd > 2.6); if (wd > 0.05) fx.ripple(this.x, waterAt(this.x), 0.5); } }
      }
    }
    h.update(dt); this.place();
  }
}
