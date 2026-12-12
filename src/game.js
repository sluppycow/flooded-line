// Game orchestrator: states, camera, HUD, interactions, checkpoints, story, cutscenes.
import * as THREE from 'three';
import { L, waterAt, groundAt, updateBobs, CHAPTER_BUILDERS } from './level.js';
import { CHAPTERS, chapterInfo, unlockedChapter, unlockChapter, setSavedChapter } from './chapters.js';
const MENU_X = 214;
import { R, updateLights, setFlashlight, render } from './render.js';
import { In, consume, clearPressed } from './input.js';
import { updateAudio, SFX, AU, initAudio } from './audio.js';
import { updateFX, fx } from './fx.js';
import { Player } from './player.js';
import { Enemy } from './enemies.js';
import { Beast } from './beasts.js';
import * as CT from './ctex.js';
import { Survivor } from './survivors.js';
import { Radio, LINES } from './story.js';
import { cloneModel } from './assets.js';
import { glowSprite } from './ctex.js';
import * as UIm from './ui.js';
import { settings, loadProgress, saveProgress, clearProgress, char, loadout } from './save.js';
import { GADGETS } from './weapons.js';
const $ = (id) => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export class Game {
  constructor() { this.state = 'boot'; this.enemies = []; this.survivors = []; this.flares = []; this.pickups = []; this.camT = new THREE.Vector3(); this.mouseWorld = new THREE.Vector3(); this.ray = new THREE.Raycaster(); this.t = 0; this.cp = 0; this.flags = {}; this.stats = { shots: 0, time: 0, deaths: 0 }; }
  async init() {
    this.player = this.P = new Player(R.scene); this.radio = new Radio(); this.P.place(-3.5, 1.1);
    this.wireUI(); this.resetWorld(null);
  }
  // ---------------- world state ----------------
  resetWorld(save) {
    for (const e of this.enemies) e.h.root.removeFromParent(); for (const s of this.survivors) s.h.root.removeFromParent(); for (const p of this.pickups) p.mesh.removeFromParent(); for (const f of this.flares) this.removeFlare(f);
    this.enemies = []; this.survivors = []; this.pickups = []; this.flares = []; this.radio.clear(); this.dir = null;
    this.flags = save ? { ...save.flags } : {}; this.cp = save ? save.cp : 0; const cpX = L.checkpoints[this.cp].x;
    for (const t of L.triggers) t.done = save ? t.x < cpX + 0.5 || (save.trig || []).includes(t.id) : false;
    for (const sp of L.spawns) { if (sp.x < cpX - 2 && !(sp.type === 'brute' && !this.flags.bruteDead && cpX < 184)) continue; if (sp.type === 'brute' && this.flags.bruteDead) continue; const e = (sp.type === 'spider') ? new Beast(R.scene, sp) : new Enemy(R.scene, sp); this.enemies.push(e); if (sp.type === 'brute') { this.brute = e; if (this.flags.lever && !this.flags.gateOpen) e.wake(); } }
    L.survivorSpots.forEach((sp, i) => { const st = save && save.surv && save.surv[sp.id]; if (st === 'dead') return; const s = new Survivor(R.scene, sp, i); s.onDeath = (s2) => this.survivorDied(s2); this.survivors.push(s); if (st === 'follow') { s.following = true; } });
    let order = 0; for (const s of this.survivors) if (s.following) s.order = order++;
    L.pickupSpots.forEach((sp, i) => { if (save && (save.taken || []).includes(i)) return; this.pickups.push(this.makePickup(sp, i)); });
    // doors
    for (const d of L.doors) { const open = (d.id === 'room' && this.flags.roomDoor) || (d.id === 'gate' && this.flags.gateOpen) || (d.id === 'haven' && this.flags.haven); this.setDoor(d, open, true); }
    this.mg = null; this.P.controlLock = false; $('mg').classList.add('hidden'); for (const d of (L.bdoors || [])) this.setBDoor(d, (this.flags.doors || {})[d.id] || 'shut', true);
    if (L.surge) { L.surge.y = L.surge.base; L.surge.front = null; L.surge.mesh.position.y = L.surge.y; }
    const lever = L.interact.find((i) => i.id === 'lever'); if (lever) lever.obj.rotation.z = this.flags.lever ? -0.7 : 0.7;
  }
  makePickup(sp, i) {
    const g = new THREE.Group(); let m;
    if (sp.kind === 'medkit') { m = cloneModel('medical_box'); m.scale.setScalar(0.8); }
    else if (sp.kind === 'prim' || sp.kind === 'side') { m = cloneModel('ammo_box'); m.scale.setScalar(sp.kind === 'prim' ? 1.1 : 0.85); m.rotation.y = 1.2; }
    else if (sp.kind === 'battery') { m = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.07, 0.07), new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.5 })); const s = new THREE.Mesh(new THREE.BoxGeometry(0.121, 0.025, 0.071), new THREE.MeshStandardMaterial({ color: 0xc9a227, roughness: 0.4, metalness: 0.4 })); b.position.y = s.position.y = 0.035; m.add(b, s); }
    else { m = new THREE.Group(); const f = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 8), new THREE.MeshStandardMaterial({ color: 0xb01810, roughness: 0.5 })); f.rotation.z = Math.PI / 2; f.position.y = 0.03; m.add(f); }
    g.add(m); g.position.set(sp.x, sp.y, -0.3); R.scene.add(g);
    const glint = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowSprite('255,240,210'), color: 0xfff2d0, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false })); glint.scale.setScalar(0.06); glint.position.set(0, 0.2, 0.15); g.add(glint);
    return { ...sp, idx: i, mesh: g, glint };
  }
  setDoor(d, open, instant) { d.open = open; d.wall.on = !open; if (d.id === 'room') { d.mesh.rotation.y = 0; d.mesh.position.z = open ? -0.75 : 0; d.mesh.scale.z = open ? 0.06 : 1; } else if (d.slide) { d.target = open ? d.slide : 0; if (instant) d.mesh.position.y = d.target; } }
  // ---------------- UI wiring ----------------
  wireUI() {
    UIm.buildSettings(); $('creditsBody').innerHTML = UIm.CREDITS_HTML;
    const click = (id, fn) => $(id).addEventListener('click', () => { initAudio(); SFX.click(null, null, 1600, 0.25, 0.03); fn(); });
    addEventListener('keydown', (e) => { if (!this.mg) return; if (e.code === 'Escape') { this.endMini(false); return; } if (!e.repeat && (e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter')) { e.preventDefault(); this.pressMini(); } });
    document.body.appendChild($('mg')); { const mgIn = (e) => { e.preventDefault(); e.stopPropagation(); const n = performance.now(); if (n - (this.mgLast || 0) < 70) return; this.mgLast = n; if (e.target.id === 'mgBack') this.endMini(false); else this.pressMini(); }; $('mg').addEventListener('pointerdown', mgIn); $('mg').addEventListener('touchstart', mgIn, { passive: false }); }
    addEventListener('keydown', (e) => { if (this.state !== 'menu' || $('menu').classList.contains('hidden')) return; const k = e.key; const d = (k === 'ArrowDown' || k === 's' || k === 'S') ? 1 : (k === 'ArrowUp' || k === 'w' || k === 'W') ? -1 : 0; if (!d) return; const bs = [...document.querySelectorAll('#menuNav .mbtn')].filter((b) => !b.classList.contains('hidden')); const i = bs.indexOf(document.activeElement); bs[(i + d + bs.length) % bs.length].focus(); e.preventDefault(); });
    click('mPlay', () => { if ((L.chapter || 1) !== 1) return this.goToChapter(1, true); setSavedChapter(1); this.newGame(); }); click('mChapters', () => this.openChapters()); click('chBack', () => UIm.show('menu'));
    click('eNext', () => { const n = +$('eNext').dataset.ch || 2; this.goToChapter(n, true); }); click('mContinue', () => this.continueGame());
    click('mLoadout', () => this.openLoadout('menu')); click('mChar', () => this.openChar()); click('mSettings', () => { this.settingsBack = 'menu'; UIm.show('settings'); }); click('mCredits', () => UIm.show('credits'));
    click('sBack', () => { if (this.settingsBack === 'pause') UIm.show('pause'); else UIm.show('menu'); }); click('sReset', () => UIm.resetSettings()); click('crBack', () => UIm.show('menu'));
    click('loBack', () => this.closeLoadout()); click('chBack', () => { this.state = 'menu'; UIm.show('menu'); this.P.h.root.visible = true; });
    click('pResume', () => this.resume()); click('pSettings', () => { this.settingsBack = 'pause'; UIm.show('settings'); }); click('pQuit', () => this.toMenu()); click('pCheckpoint', () => { this.resume(); this.respawn(); });
    click('pControls', () => { const el = $('controlsHelp'); el.textContent = UIm.controlsHelp(); el.classList.toggle('hidden'); });
    click('dRetry', () => this.respawn()); click('dQuit', () => this.toMenu()); click('eMenu', () => this.toMenu());
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.state === 'play') this.pause(); });
  }
  toMenu() { const mc = $('mChapters'); if (mc) mc.classList.toggle('hidden', unlockedChapter() < 2);
    try { sessionStorage.removeItem('hp.live'); } catch (e) {} this.state = 'menu'; UIm.menuSaveInfo(); UIm.show('menu'); $('hud').classList.add('hidden'); $('cross').classList.add('hidden'); $('touch').classList.remove('on'); this.radio.clear(); document.body.classList.remove('cine'); $('caption').classList.add('hidden'); $('skipHint').classList.add('hidden');
    this.resetWorld(null); this.P.dead = false; this.P.holster = false; this.P.cine = false; this.P.cineAnim = false; this.P.controlLock = false; this.P.hp = 100; { const mg = groundAt(MENU_X, 4); this.P.place(MENU_X, mg ? mg.y : 0.5); } this.P.facing = 1; this.P.aim = -0.08; this.P.lightOn = true; this.P.battery = 100; this.P.setLoadout(); this.P.h.root.visible = true; this.P.anim = null;
    this.hideEnemies(); this.menuT = 0; $('fade').style.opacity = 0; if (!In.phone) setTimeout(() => { const b = $('mContinue').classList.contains('hidden') ? $('mPlay') : $('mContinue'); if (this.state === 'menu') b.focus({ preventScroll: true }); }, 60);
  }
  openLoadout(from) { this.loadoutFrom = from; this.state = from === 'locker' ? 'locker' : 'loadout'; UIm.buildLoadout((slot) => { this.P.setLoadout(this.state === 'locker' ? this.P.state() : null); if (slot) this.P.cur = slot === 'primary' ? 'prim' : 'side'; this.P.showGun(); }); UIm.show('loadout'); if (from !== 'locker') { this.P.place(-4.6, 1.1); this.P.cur = 'prim'; this.P.showGun(); this.charSpin = 0; } this.prevState = from; $('hud').classList.add('hidden'); $('touch').classList.remove('on'); }
  closeLoadout() { if (this.loadoutFrom === 'locker') { UIm.hideAll(); this.state = 'play'; $('hud').classList.remove('hidden'); if (In.phone) $('touch').classList.add('on'); } else { this.toMenu(); } }
  hideEnemies() { for (const e of this.enemies) { const r = (e.h && e.h.root) || e.root; if (r) r.visible = false; } }
  openChar() { this.hideEnemies(); this.state = 'char'; UIm.buildCharacter(() => this.P.redress()); UIm.show('character'); const mg = groundAt(MENU_X, 4); this.P.place(MENU_X, mg ? mg.y : 0.5); this.P.facing = 1; this.P.aim = -0.08; this.P.lightOn = true; this.charSpin = 0; }
  // customize screen: same dark flooded backdrop as the menu; a dim cold key from the camera side and a weak amber rim so the gear reads without lifting the room
  charLights(on) { if (!R.rim) { R.rim = new THREE.PointLight(0xe3a45a, 0, 6, 1.5); R.scene.add(R.rim); } const P = this.P;
    if (!on) { R.rim.intensity = 0; return; }
    const c = R.camera.position; R.key.intensity = on === 2 ? 8 : 1.5; R.key.distance = 7; R.key.position.set(c.x - 0.9, P.y + 2.1, c.z + 0.2);
    R.rim.intensity = on === 2 ? 5 : 2.6; R.rim.position.set(P.x - 1.2 - (c.x - P.x) * 0.4, P.y + 2.0, -1.4); }
    pause() { if (this.state !== 'play') return; this.state = 'paused'; UIm.show('pause'); $('controlsHelp').classList.add('hidden'); }
  resume() { UIm.hideAll(); this.state = 'play'; In.fire = false; }
  // ---------------- game flow ----------------
  newGame() { clearProgress(); this.stats = { shots: 0, time: 0, deaths: 0 }; this.resetWorld(null); this.P.setLoadout(); this.P.hp = 100; this.P.battery = 100; this.startIntro(); }
  // v9: switch chapters by reloading the page straight back into play (silent resume: no loading screen, just the small RESUMING chip)
  goToChapter(n, fresh = true) { setSavedChapter(n); if (fresh) { clearProgress(); saveProgress({ chapter: n, cp: 0, flags: {}, surv: {}, taken: [], trig: [], stats: { shots: 0, time: 0, deaths: 0 }, player: this.P.state() }); } try { sessionStorage.setItem('hp.live', '1'); } catch (e) {} location.reload(); }
  continueGame() { const s = loadProgress(); if (!s) return this.newGame(); this.stats = s.stats || this.stats; this.loadSave(s); this.beginPlay(); }
  loadSave(s) { this.resetWorld(s); if (!s.player) { this.P.setLoadout(); this.P.place(L.checkpoints[0].x, L.checkpoints[0].y); return; } this.P.setLoadout(s.player); this.P.hp = Math.max(40, s.player.hp); this.P.battery = Math.max(35, s.player.battery); this.P.cur = s.player.cur || 'side'; this.P.showGun(); const c = L.checkpoints[s.cp]; this.P.place(c.x, c.y); this.P.dead = false; this.P.holster = false; this.P.anim = null; this.P.h.play('Idle_Loop', { fade: 0 });
    this.survivors.filter((x) => x.following).forEach((x, i) => { x.x = c.x - 1.3 - i; x.y = c.y; }); }
  beginPlay() { try { sessionStorage.setItem('hp.live', '1'); } catch (e) {} const rc = document.getElementById('resumeChip'); if (rc) rc.remove(); UIm.hideAll(); this.state = 'play'; this.camOverride = null; document.body.classList.remove('cine'); $('hud').classList.remove('hidden'); if (!In.phone) $('cross').classList.remove('hidden'); else $('touch').classList.add('on'); $('skipHint').classList.add('hidden'); $('caption').classList.add('hidden'); this.P.cine = false; this.P.controlLock = false; this.P.holster = false; this.P.showGun(); this.snapCam = true; $('fade').style.opacity = 0; this.updateObjective(); }
  save() { const surv = {}; for (const sp of L.survivorSpots) { const s = this.survivors.find((x) => x.id === sp.id); surv[sp.id] = !s || s.dead ? 'dead' : s.following ? 'follow' : 'wait'; }
    const taken = L.pickupSpots.map((_, i) => i).filter((i) => !this.pickups.find((p) => p.idx === i));
    setSavedChapter(L.chapter || 1); saveProgress({ chapter: L.chapter || 1, cp: this.cp, flags: this.flags, surv, taken, player: this.P.state(), trig: L.triggers.filter((t) => t.done).map((t) => t.id), stats: this.stats, following: this.survivors.filter((s) => s.following).map((s) => s.id) }); }
  checkpoint(n) { if (n <= this.cp) return; this.cp = n; this.save(); const el = $('cpNote'); el.classList.remove('hidden'); clearTimeout(this._cpt); this._cpt = setTimeout(() => el.classList.add('hidden'), 2500); }
  openChapters() { const list = $('chList'); list.innerHTML = ''; const un = unlockedChapter(); const built = (n) => n === 1 || !!CHAPTER_BUILDERS[n]; for (const c of CHAPTERS) { const b = document.createElement('button'); b.className = 'btn'; const locked = c.n > un || !built(c.n); b.textContent = `${c.n}. ${c.name}` + (locked ? (built(c.n) ? '  (LOCKED)' : '  (COMING SOON)') : (c.n === (L.chapter || 1) ? '  (LOADED)' : '')); b.disabled = locked; b.style.opacity = locked ? 0.45 : 1; b.onclick = () => { if (locked) return; if (c.n === (L.chapter || 1)) { clearProgress(); this.stats = { shots: 0, time: 0, deaths: 0 }; this.resetWorld(null); this.P.setLoadout(); this.P.hp = 100; this.P.battery = 100; if (c.n === 1) this.startIntro(); else this.beginPlay(); } else this.goToChapter(c.n, true); }; list.appendChild(b); } UIm.show('chapters'); }
  respawn() { const s = loadProgress(); UIm.hideAll(); this.P.cineAnim = false; this.P.dead = false; this.P.holster = false; this.P.inv = 1.5; if (s) { this.loadSave(s); } else { this.resetWorld(null); this.P.setLoadout(); this.P.hp = 100; this.P.battery = 100; this.P.place(L.checkpoints[0].x, L.checkpoints[0].y); this.P.anim = null; } this.beginPlay(); }
  testStart(q) { initAudio(); const x = +(q.get('x') || -3); const g = groundAt(x, x > 150 && x < 190 && +q.get('y') ? +q.get('y') + 0.2 : 10, 0); this.cp = 0; for (const t of L.triggers) t.done = t.x < x - 1; this.P.place(x, q.get('y') ? +q.get('y') : g ? g.y : 0); if (q.get('follow')) this.survivors.forEach((s, i) => { s.following = true; s.order = i; s.x = x - 1.3 - i; s.y = this.P.y; }); if (q.get('nolight')) this.P.lightOn = false; if (q.get('sid') || q.get('pri')) { if (q.get('sid')) loadout.sidearm = q.get('sid'); if (q.get('pri')) loadout.primary = q.get('pri'); this.P.setLoadout(); } if (q.get('wep')) { this.P.cur = q.get('wep'); this.P.showGun(); } this.beginPlay(); if (q.get('aim')) this.forceAim = +q.get('aim'); if (q.get('studio')) { const hl = new THREE.HemisphereLight(0xdde4ee, 0x30302c, 1.4); const dl = new THREE.DirectionalLight(0xfff4e8, 3); dl.position.set(this.P.x + 2, 5, 6); dl.target.position.set(this.P.x, 1, 0); const d2 = new THREE.DirectionalLight(0xe8eeff, 3.2); d2.position.set(this.P.x + 3, 4, -6); d2.target.position.set(this.P.x, 1, 0); R.scene.add(hl, dl, dl.target, d2, d2.target); }
    if (q.get('state') === 'menu') { $('boot').classList.add('hidden'); this.toMenu(); } }
  toast(msg, t = 2.6) { const el = $('toast'); el.textContent = msg; el.classList.remove('hidden'); clearTimeout(this._tt); this._tt = setTimeout(() => el.classList.add('hidden'), t * 1000); }
  say(key) { for (const l of LINES[key] || []) this.radio.say(l[0], l[1], l[2] || {}); }
  survivorDied(s) { this.radio.say('DISPATCH', `I've lost the vitals on ${s.name}. ...Keep moving, agent.`); this.updateObjective(); }
  updateObjective() { const found = this.survivors.filter((s) => s.following && !s.dead).length; const total = L.survivorSpots.length; const dead = total - this.survivors.length + this.survivors.filter((s) => s.dead).length; $('survN').textContent = found; $('survT').textContent = total - dead;
    const P = this.P; let o = 'Find the survivors and escort them to the Ferris Ave safe haven.'; if (P.x > 150 && !this.flags.lever) o = 'Reach the pump control panel on the mezzanine and release the floodgate.'; else if (this.flags.lever && !this.flags.gateOpen) o = 'Survive until the floodgate opens.'; else if (this.flags.surge) o = 'RUN. Get to Ferris Ave before the surge.'; $('objective').textContent = (L.chapter || 1) > 1 && CHAPTER_BUILDERS.objectives && CHAPTER_BUILDERS.objectives[L.chapter] ? CHAPTER_BUILDERS.objectives[L.chapter](this) : o; }
  // ---------------- frame ----------------
  frame(dt) {
    this.t += dt; this.frames = (this.frames || 0) + 1; In.pollKeys && In.pollKeys();
    const P = this.P;
    if (In.mouse.has) { const ndc = new THREE.Vector2(In.mouse.x / innerWidth * 2 - 1, -(In.mouse.y / innerHeight) * 2 + 1); this.ray.setFromCamera(ndc, R.camera); const d = this.ray.ray.direction, o = this.ray.ray.origin; const t = -o.z / d.z; this.mouseWorld.copy(o).addScaledVector(d, t); $('cross').style.transform = `translate(${In.mouse.x}px,${In.mouse.y}px)`; }
    if (this.forceAim !== undefined) this.mouseWorld.set(P.x + Math.cos(this.forceAim) * 4, P.y + 1.4 + Math.sin(this.forceAim) * 4, 0);
    const ctx = { camera: R.camera, mouseWorld: (In.mouse.has || this.forceAim !== undefined) ? this.mouseWorld : null, enemies: this.enemies, toast: (m) => this.toast(m), alert: (x, y, r) => this.alert(x, y, r), throwGadget: (id, p) => this.throwGadget(id, p) };
    if (consume('pause')) { if (this.state === 'play') this.pause(); else if (this.state === 'paused') this.resume(); }
    const st = this.state;
    if (st === 'play') { this.stats.time += dt; const shots0 = P.gun.mag; P.update(dt, ctx); this.playLogic(dt); }
    else if (st === 'intro' || st === 'ending') { this.cine(dt); P.update(dt, ctx); }
    else if (st === 'menu' || st === 'char' || st === 'loadout' || st === 'locker') { P.cine = true; P.update(dt, { mouseWorld: null, enemies: [] }); P.cine = st === 'locker' ? false : true; }
    if (st === 'play' || st === 'intro' || st === 'ending' || st === 'menu') { if (st !== 'menu') { this.director(dt); for (const e of this.enemies) { if (e.dirOff) e.offUpdate(dt, this); else e.update(dt, this); } } for (const s of this.survivors) s.update(dt, this); this.updateFlares(dt); this.updateDoors(dt); }
    if (st !== 'paused') this.radio.update(dt);
    this.updateCamera(dt);
    const lp = P.lightPoint.lengthSq() ? P.lightPoint : V(P.x, P.y + 1.4, 0.1); const ldir = P.ladder ? V(0, 0.25, -1).normalize() : P.aimDir;
    setFlashlight(P.lightOn && !P.dead, lp, ldir, P.battery);
    this.charLights(st === 'char' ? 1 : st === 'loadout' ? 2 : 0);
    updateLights(dt, this.camT.x, this.camT.y); if (st !== 'paused') updateFX(dt);
    // distant shadows: something crosses the far tunnel behind a cross passage now and then (silhouette against the signal light)
    if (st === 'play' && L.passages) { this.passT = (this.passT ?? 12) - dt; const sh = this.passer;
      if (sh && sh.visible) { sh.userData.t += dt; const u = sh.userData.t / sh.userData.dur; sh.position.x = sh.userData.x0 + (sh.userData.x1 - sh.userData.x0) * u; sh.position.y = sh.userData.y + Math.abs(Math.sin(u * 22)) * 0.04; if (u >= 1) sh.visible = false; }
      else if (this.passT <= 0) { this.passT = 18 + Math.random() * 20; const ps = L.passages.find((q) => Math.abs(q.x - this.P.x) < 14); if (ps) { if (!this.passer) { this.passer = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.8), new THREE.MeshBasicMaterial({ map: CT.silhouette(), transparent: true, alphaTest: 0.3, color: 0x000000, fog: false })); R.scene.add(this.passer); }
        const d = Math.random() < 0.5 ? 1 : -1; Object.assign(this.passer.userData, { t: 0, dur: 3.2 + Math.random() * 2, x0: ps.x - d * 4, x1: ps.x + d * 4, y: ps.floorY + 0.9 }); this.passer.position.set(ps.x - d * 4, ps.floorY + 0.9, ps.fz - 0.6); this.passer.scale.x = d; this.passer.visible = true; SFX.creature('lurker', ps.x, ps.floorY + 1, 'idle'); } } }
    updateBobs(this.t, this.P.x, this.P.y); if (st === 'play') this.titanLogic(dt);
    for (const a of L.anim) if (Math.abs(a.obj.position.x - this.camT.x) < 25) a.obj.rotation.z = a.base + Math.sin(this.t * 0.8 + a.ph) * a.sway;
    let lightNear = 0; for (const l of L.lights) { if (l.kind !== 'fluo' || l.dead) continue; const d = Math.hypot(l.pos.x - P.x, l.pos.y - P.y); lightNear = Math.max(lightNear, (l.cur / l.intensity) * Math.max(0, 1 - d / 9)); }
    AU.wading = st === 'play' && P.depth > 0.15 ? Math.min(1, Math.abs(P.vx || 0) / 3) * Math.min(1, P.depth * 1.5) : 0; updateAudio(dt, { lightNear, x: P.x, y: P.y + 1.5, wet: P.depth > 0 ? 1 : 0.4, inGame: st === 'play' });
    if (st === 'play' || st === 'paused') this.hud();
    render(this.camT.x); clearPressed();
  }
  // TALL MAIN MONSTER: the recurring threat. One at a time; it walks in from out of sight every minute or so, slowly, and is dropped
  // (despawned) once the player is far ahead of it, to come back later from a new direction.
  // ONE MONSTER AT A TIME, by area. In a flooded stretch only that stretch's water crawler may act; on dry ground, after a short
  // quiet spell, one dry-land monster (the tall one when it is around) may act. Everything else retreats out of sight / sinks away.
  waterZoneAt(x, y) { return L.waters.find((w) => !w.visualOnly && !w.surge && x > w.x0 - 0.3 && x < w.x1 + 0.3 && y < w.y + 2.2) || null; }
  director(dt) {
    const P = this.P; const zone = this.waterZoneAt(P.x, P.y); const mode = zone ? 'water' : 'dry';
    const D = this.dir || (this.dir = { mode: null, delay: 0, active: null });
    if (D.mode !== mode) { D.mode = mode; D.active = null; D.delay = mode === 'dry' ? 6 : 0; }
    D.delay = Math.max(0, D.delay - dt);
    if (D.active && D.active.dead) { D.active = null; D.delay = mode === 'dry' ? 9 : 4; }
    const alive = this.enemies.filter((e) => !e.dead);
    const boss = alive.find((e) => e.type === 'brute' && e.state !== 'dormant');
    let act = D.active;
    if (boss) act = boss;
    else if (!act && D.delay <= 0) {
      if (mode === 'water') act = alive.filter((e) => e.type === 'wcrawler' && e.x > zone.x0 - 1 && e.x < zone.x1 + 1).sort((a, b) => Math.abs(a.x - P.x) - Math.abs(b.x - P.x))[0] || null;
      else { const ti = alive.find((e) => e.type === 'titan'); act = ti || alive.filter((e) => (e.type === 'stalker' || e.type === 'crawler') && Math.abs(e.x - P.x) < 26 && !this.waterZoneAt(e.x, e.y)).sort((a, b) => Math.abs(a.x - P.x) - Math.abs(b.x - P.x))[0] || null; }
    }
    if (act && act !== D.active && act.gone) this.reappear(act);
    D.active = act;
    for (const e of alive) e.dirOff = e !== act && e.type !== 'brute' ? true : (e.type === 'brute' && e !== act && e.state !== 'dormant');
  }
  // a monster that had slipped away comes back from out of sight (never pops in on screen)
  reappear(e) { const P = this.P; e.gone = false; e.sinkT = 0;
    if (e.type === 'wcrawler') { e.y = (e.baseY ?? 0) - 1.2; e.state = 'roam'; return; }
    if (e.type === 'crawler' && e.state === 'ceiling') return;
    if (Math.abs(e.x - P.x) < 15) { const side = e.x >= P.x ? 1 : -1; const nx = P.x + side * 17; const g = groundAt(nx, P.y + 3, 0); if (g && !this.waterZoneAt(nx, g.y)) { e.x = nx; e.y = g.y; } }
    if (e.type === 'stalker') e.state = 'watch'; }
  titanLogic(dt) {
    const P = this.P; let t = this.enemies.find((e) => e.type === 'titan');
    if (t && t.dead) { t.deadT = (t.deadT || 0); if (t.deadT > 6) { t.h.root.removeFromParent(); this.enemies = this.enemies.filter((e) => e !== t); t = null; this.titanT = 90 + Math.random() * 40; } else return; }
    if (t) { this.callT = (this.callT ?? 25) - dt; if (this.callT <= 0) { this.callT = 30 + Math.random() * 25; if (Math.abs(t.x - P.x) > 14) SFX.distantCall(t.x, t.y + 2); } const far = Math.abs(t.x - P.x) + (t.x > 105 && t.x < 128.5 ? 99 : 0); this.titanFar = far > 42 ? (this.titanFar || 0) + dt : 0; if (this.titanFar > 14) { t.h.root.removeFromParent(); this.enemies = this.enemies.filter((e) => e !== t); this.titanT = 55 + Math.random() * 40; this.titanFar = 0; } return; }
    if (P.cine || P.dead || !this.flags || P.x < 24 || P.x > 262) return; this.titanT = (this.titanT ?? 40) - dt; if (this.titanT > 0) return; if (this.dir && (this.dir.mode !== 'dry' || (this.dir.active && !this.dir.active.dead))) { this.titanT = 10; return; }
    for (const side of Math.random() < 0.5 ? [1, -1] : [-1, 1]) { const x = P.x + side * (17 + Math.random() * 5); const gr = groundAt(x, P.y + 6, 0.4, true); if (!gr || gr.y > P.y + 1.2 || gr.y < P.y - 1.2) continue; if (x < 6 || x > 280) continue;
      const e = new Enemy(R.scene, { type: 'titan', x, y: gr.y }); e.facing = -side; this.enemies.push(e); this.titanT = 75; return; }
    this.titanT = 8;
  }
  playLogic(dt) {
    const P = this.P;
    // triggers
    for (const t of L.triggers) { if (t.done || P.x < t.x) continue; if (t.id === 'havenArrive' && P.y < 0.9) continue; t.done = true; this.trigger(t); }
    // interactions
    let best = null, bd = 9; for (const it of L.interact) { if (it.disabled) continue; const d = Math.abs(it.x - P.x); if (d < it.r && Math.abs(it.y - P.y) < 1.3 && d < bd) { bd = d; best = it; } }
    for (const s of this.survivors) { if (s.following || s.dead) continue; const d = Math.abs(s.x - P.x); if (d < 1.6 && Math.abs(s.y - P.y) < 1.3 && d < bd) { bd = d; best = { kind: 'survivor', s, label: 'Help ' + s.name }; } }
    for (const p of this.pickups) { const d = Math.abs(p.x - P.x); p.glint.material.opacity = Math.max(0, 0.9 - Math.abs(p.x - P.x) / 6) * (0.5 + 0.5 * Math.sin(this.t * 3 + p.idx)); if (d < 0.9 && Math.abs(p.y - P.y) < 1.2 && d < bd) { bd = d; best = { kind: 'pickup', p, label: 'Pick up ' + ({ medkit: 'med kit', prim: 'primary ammo', side: 'sidearm ammo', battery: 'batteries', gadget: 'utility refill' })[p.kind] }; } }
    const pr = $('prompt'); if (best && !P.ladder && !P.dead && !this.mg) { pr.textContent = (In.phone ? 'USE · ' : 'E · ') + best.label; pr.classList.remove('hidden'); if (consume('use')) this.interact(best); } else pr.classList.add('hidden');
    // gate opening countdown
    if (this.flags.lever && !this.flags.gateOpen) { this.gateT = (this.gateT ?? 40) - dt; const d = L.doors.find((x) => x.id === 'gate'); d.mesh.position.y = Math.max(d.mesh.position.y, (1 - this.gateT / 40) * 1.2); if (Math.random() < dt * 2) SFX.click(205, 1, 400, 0.3, 0.2); if (this.gateT <= 0 || (this.brute && this.brute.dead && this.gateT < 30)) { this.flags.gateOpen = true; this.setDoor(d, true); SFX.metalDoor(205, 2); this.say('gateOpen'); this.updateObjective(); } }
    if (this.brute && this.brute.dead && !this.flags.bruteDead) { this.flags.bruteDead = true; this.toast('The thing in the sump is down.'); }
    // surge
    if (this.flags.surge && L.surge) { const s = L.surge; s.front = (s.front ?? 205) + dt * 2.25; const lvl = Math.min(1.75, 0.4 + (s.front - 205) * 0.06); const behind = P.x < s.front; s.y = s.base + (lvl - s.base) * 1;
      // water level is high only behind the front; represent by raising the mesh and limiting with a moving wall of foam
      s.y = behind ? Math.min(lvl, 0.4 + Math.max(0, s.front - P.x) * 0.55) : 0.4 + Math.max(0, 0.6 - (P.x - s.front) * 0.3); s.mesh.position.y = s.y;
      if (Math.random() < dt * 20) fx.splash(s.front + Math.random(), s.y, 1.5); if (s.front > 248) this.flags.surge = false; }
    // pickups bob, enemies far cleanup
    this.updateObjectiveT = (this.updateObjectiveT || 0) - dt; if (this.updateObjectiveT <= 0) { this.updateObjectiveT = 1; this.updateObjective(); }
    // drips
    if (Math.random() < dt * 3) { const x = P.x + (Math.random() - 0.5) * 16; fx.drip(x, 4.3); }
    if (P.dead && !this.deadShown) { this.deadShown = true; this.stats.deaths++; setTimeout(() => { this.deadShown = false; if (this.P.dead) { $('deadMsg').textContent = this.P.deathMsg || 'Your vitals flatlined.'; UIm.show('dead'); this.state = 'dead'; } }, 2600); }
    // radio busy indicator for survivors talking
  }
  trigger(t) {
    if (t.cp) { this.checkpoint(t.cp); }
    if (t.id === 'end') return this.startEnding();
    if (t.id === 'surge') { this.flags.surge = true; SFX.surge(); L.surge.front = 205; }
    if (t.id === 'havenArrive') { this.flags.haven = true; this.setDoor(L.doors.find((d) => d.id === 'haven'), true); SFX.metalDoor(262, 2); }
    if (t.id === 'survivor1Hint' && this.survivors.find((s) => s.id === 'maria' && s.following)) return;
    if (t.id === 'trainInside') return;
    this.say(t.id); this.updateObjective();
  }
  interact(it) {
    const P = this.P;
    if (it.kind === 'locker') { this.openLoadout('locker'); return; }
    if (it.kind === 'bdoor') { const d = it.door; if (d.state !== 'shut') return; if (d.kind === 'open') { this.setBDoor(d, 'open'); SFX.doorCreak(d.x, d.fy + 1.2); this.saveDoor(d); } else this.startMini(d); return; }
    if (it.kind === 'door') { const d = L.doors.find((x) => x.id === it.door); this.setDoor(d, !d.open); this.flags.roomDoor = d.open; SFX.metalDoor(d.axisX || P.x, P.y + 1); if (!this.flags.lockerHint) { this.flags.lockerHint = true; } return; }
    if (it.kind === 'lever') { if (this.flags.lever) return; this.flags.lever = true; it.disabled = true; SFX.lever(it.x, it.y + 1); it.obj.rotation.z = -0.7; this.say('lever'); this.gateT = 40; setTimeout(() => this.brute && this.brute.wake(), 2500); this.updateObjective(); return; }
    if (it.kind === 'survivor') { const s = it.s; s.following = true; s.order = this.survivors.filter((x) => x.following && x !== s).length; s.anim('Idle_Loop', { fade: 0.4 }); SFX.pickup(); this.say(s.id); this.toast(`${s.name} is following you`); this.updateObjective(); this.save(); return; }
    if (it.kind === 'pickup') { const p = it.p; const g = P.guns;
      if (p.kind === 'medkit') { if (P.hp >= 100) { const md = P.gadgets.find((x) => x.id === 'medkit'); if (md) md.uses++; else { this.toast('Health is full'); return; } } else P.hp = Math.min(100, P.hp + 45); }
      if (p.kind === 'prim') g.prim.reserve += g.prim.W.pellets > 1 ? 8 : g.prim.W.mag; if (p.kind === 'side') g.side.reserve += g.side.W.mag;
      if (p.kind === 'battery') { P.battery = 100; P.lightOn = true; }
      if (p.kind === 'gadget') for (const gd of P.gadgets) gd.uses = Math.max(gd.uses, Math.ceil(GADGETS[gd.id].uses / 2));
      SFX.pickup(); p.mesh.removeFromParent(); this.pickups = this.pickups.filter((x) => x !== p); this.toast(({ medkit: 'Med kit', prim: 'Primary ammo', side: 'Sidearm ammo', battery: 'Flashlight batteries', gadget: 'Utility refilled' })[p.kind]); }
  }
  alert(x, y, r) { this.stats.shots++; for (const e of this.enemies) e.hear(x, y, r); }
  // ---------------- gadgets ----------------
  throwGadget(id, p) {
    if (id === 'glow') { this.addFlare('glow', p.x + p.facing * 0.3, p.y + 0.05, 0, 0); return; }
    const dir = p.aimDir; this.addFlare(id, p.x + dir.x * 0.4, p.y + 1.3, dir.x * 6 + p.vx * 0.5, dir.y * 6 + 2.5);
  }
  addFlare(kind, x, y, vx, vy) {
    const col = kind === 'flare' ? 0xff3a1e : kind === 'glow' ? 0x3cff6a : 0xffffff; const m = new THREE.Mesh(kind === 'radio' ? new THREE.BoxGeometry(0.07, 0.12, 0.04) : new THREE.CylinderGeometry(0.015, 0.015, kind === 'glow' ? 0.15 : 0.25, 8), new THREE.MeshStandardMaterial({ color: kind === 'radio' ? 0x222222 : col, emissive: kind === 'radio' ? 0x000000 : col, emissiveIntensity: 2 }));
    m.rotation.z = Math.PI / 2; R.scene.add(m);
    const life = kind === 'flare' ? 25 : kind === 'glow' ? 70 : 12;
    const l = { pos: V(x, y, 0.1), color: new THREE.Color(col), intensity: kind === 'flare' ? 14 : kind === 'glow' ? 5 : 0, dist: kind === 'flare' ? 9 : 6, flicker: 0, dead: kind === 'radio', mats: [], phase: 0, cur: 0, kind: 'dyn', jitter: kind === 'flare', life };
    L.lights.push(l); const f = { kind, x, y, vx, vy, life, mesh: m, light: l, beep: 0, ground: false }; this.flares.push(f);
    if (kind === 'flare') SFX.flareIgnite(x, y); else SFX.click(x, y, 1500, 0.3, 0.05);
  }
  removeFlare(f) { f.mesh.removeFromParent(); const i = L.lights.indexOf(f.light); if (i >= 0) L.lights.splice(i, 1); }
  updateFlares(dt) {
    for (const f of [...this.flares]) { f.life -= dt; f.light.life = f.life;
      if (!f.ground) { f.vy -= 12 * dt; const nx = f.x + f.vx * dt, ny = f.y + f.vy * dt; const g = groundAt(nx, f.y + 0.05, 0.05); f.x = nx; f.y = ny; f.mesh.rotation.z += dt * 10; if (g && f.y <= g.y + 0.02 && f.vy < 0) { f.y = g.y + 0.02; if (Math.abs(f.vy) > 2) { f.vy *= -0.3; f.vx *= 0.5; SFX.click(f.x, f.y, 1100, 0.3, 0.04); } else { f.ground = true; f.mesh.rotation.z = Math.PI / 2; } const wy = waterAt(f.x); if (wy > f.y) { fx.splash(f.x, wy, 0.4); } } }
      const wy = waterAt(f.x); const under = wy > f.y + 0.02; f.mesh.position.set(f.x, Math.max(f.y, under && f.kind === 'flare' ? wy - 0.02 : f.y), 0.1); f.light.pos.set(f.x, f.mesh.position.y + 0.15, 0.25);
      if (f.kind === 'flare' && Math.random() < dt * 6) fx.steam(V(f.x, f.mesh.position.y + 0.1, 0.1));
      if (f.kind === 'radio') { f.beep -= dt; if (f.beep <= 0 && f.life > 0) { f.beep = 1; SFX.click(f.x, f.y, 1450, 0.6, 0.12); this.alert(f.x, f.y, 30); for (const e of this.enemies) if (!e.dead && Math.abs(e.x - f.x) < 30) { e.lure = f; } } }
      if (f.life <= 0) { this.removeFlare(f); this.flares.splice(this.flares.indexOf(f), 1); } }
  }
  // ---------- v7 doors + quick mini game (3-5 s): crowbar pry = stop the needle in the green 3 times; shoulder barge = fill the meter with fast taps ----------
  setBDoor(d, st, instant) { d.state = st; d.wall.on = st === 'shut'; const it = L.interact.find((i) => i.door === d); if (it) it.disabled = st !== 'shut'; d.ty = st === 'open' ? 2.05 : st === 'broken' ? 0.1 : 0; d.tz = st === 'broken' ? -1.5 : 0; if (instant) { d.piv.rotation.y = d.ty; d.piv.rotation.z = d.tz; } }
  saveDoor(d) { this.flags.doors = { ...(this.flags.doors || {}), [d.id]: d.state }; }
  startMini(d) { const P = this.P; if (this.mg || P.dead) return; this.mg = { d, type: d.kind, t: 0, hits: 0, need: 3, pos: 0, dir: 1, zone: 0.3 + Math.random() * 0.45, w: 0.2, meter: 0, cool: 0, msg: '' }; P.controlLock = true; P.facing = 1; P.vx = 0;
    $('mgTitle').textContent = d.kind === 'pry' ? 'JAMMED DOOR · CROWBAR' : 'STUCK DOOR · SHOULDER BARGE'; $('mgBtn').textContent = d.kind === 'pry' ? 'PRY' : 'BARGE';
    $('mgHint').textContent = d.kind === 'pry' ? (In.phone ? 'Tap PRY when the needle is in the green' : 'Space / E / click when the needle is in the green') : (In.phone ? 'Tap BARGE fast to break it' : 'Mash Space / E / click to break it');
    $('mgBar').classList.toggle('barge', d.kind !== 'pry'); $('mg').classList.remove('hidden'); this.drawMini(); }
  pressMini() { const m = this.mg; if (!m || m.cool > 0) return; const d = m.d, x = d.x - 0.3, y = d.fy + 1.2; d.jolt = 0.12;
    for (const e of this.enemies) e.hear(x, y, d.kind === 'pry' ? 13 : 16); // noise: the area's monster may come looking; nothing new spawns
    if (m.type === 'pry') { const ok = Math.abs(m.pos - m.zone) < m.w / 2; SFX.pry(x, y, ok); if (ok) { m.hits++; m.zone = 0.15 + Math.random() * 0.7; m.cool = 0.18; if (m.hits >= m.need) return this.endMini(true); } else { m.cool = 0.4; m.msg = 'slipped'; } }
    else { m.meter = Math.min(1, m.meter + 0.2); m.cool = 0.11; SFX.barge(x, y, m.meter >= 1); if (m.meter >= 1) return this.endMini(true); }
    this.drawMini(); }
  endMini(ok) { const m = this.mg; if (!m) return; this.mg = null; this.P.controlLock = false; $('mg').classList.add('hidden'); if (!ok) return;
    const d = m.d; if (m.type === 'pry') { this.setBDoor(d, 'open'); SFX.doorCreak(d.x, d.fy + 1.2); this.toast('Door forced open'); } else { this.setBDoor(d, 'broken'); SFX.doorBreak(d.x, d.fy + 1.2); this.toast('Door broken down'); } this.saveDoor(d); }
  updateMini(dt) { const m = this.mg; if (!m) return; if (this.P.dead || this.state !== 'play') return this.endMini(false); m.t += dt; m.cool = Math.max(0, m.cool - dt);
    if (m.type === 'pry') { m.pos += m.dir * dt * 1.35; if (m.pos > 1) { m.pos = 1; m.dir = -1; } if (m.pos < 0) { m.pos = 0; m.dir = 1; } if (m.t > 6) m.w = 0.32; } else m.meter = Math.max(0, m.meter - dt * (m.t > 6 ? 0.12 : 0.28));
    this.drawMini(); }
  drawMini() { const m = this.mg; if (!m) return; const z = $('mgZone'), k = $('mgMark');
    if (m.type === 'pry') { z.style.left = ((m.zone - m.w / 2) * 100) + '%'; z.style.width = (m.w * 100) + '%'; k.style.left = (m.pos * 100) + '%'; $('mgPips').textContent = '●'.repeat(m.hits) + '○'.repeat(m.need - m.hits); }
    else { z.style.left = '0%'; z.style.width = (m.meter * 100) + '%'; k.style.left = '100%'; $('mgPips').textContent = ''; } }
  updateDoors(dt) { for (const d of (L.bdoors || [])) { const k = Math.min(1, dt * (d.state === 'broken' ? 7 : 3)); d.piv.rotation.y += ((d.ty || 0) - d.piv.rotation.y) * k; d.piv.rotation.z += ((d.tz || 0) - d.piv.rotation.z) * k; if (d.jolt > 0) { d.jolt -= dt; d.slab.position.x = Math.sin(d.jolt * 90) * 0.012; } else d.slab.position.x = 0; }
    if (this.mg) this.updateMini(dt); for (const d of L.doors) if (d.slide && d.target !== undefined && !(d.id === 'gate' && this.flags.lever && !this.flags.gateOpen)) d.mesh.position.y += (d.target - d.mesh.position.y) * Math.min(1, dt * 0.8); }
  // ---------------- cutscenes ----------------
  startIntro() {
    UIm.hideAll(); this.state = 'intro'; document.body.classList.add('cine'); $('hud').classList.add('hidden'); $('cross').classList.add('hidden'); $('touch').classList.remove('on');
    $('skipHint').classList.remove('hidden'); $('skipKey').textContent = In.phone ? 'USE' : 'SPACE'; this.cineT = 0; this.skipHold = 0; this.P.place(-4.8, 1.1); this.P.cine = true; this.P.holster = true; this.P.showGun(); this.P.facing = 1; this.P.aim = 0; this.P.h.stopArms(0); this.P.h.play('Fixing_Kneeling', { fade: 0 }); this.P.cineAnim = true;
    $('fade').style.opacity = 1; setTimeout(() => $('fade').style.opacity = 0, 200); this.say('intro'); this.introCap = 0;
  }
  cine(dt) {
    this.cineT += dt; const t = this.cineT; const P = this.P; const cap = $('caption');
    if (In.held.has('skip')) this.skipHold += dt; else this.skipHold = 0;
    if (this.state === 'intro') {
      if (t < 7) { if (!this.cap1) { this.cap1 = 1; cap.classList.remove('hidden'); cap.innerHTML = '02:41 &mdash; HARLOW LINE<br><small>40 FEET BELOW STREET LEVEL</small>'; } const k = t / 7; this.camOverride = () => { R.camera.position.set(88 - k * 10, 1.2, 4.2); R.camera.lookAt(80 - k * 10, 0.9, -1.5); this.camT.set(80 - k * 10, 1, 0); }; P.lightOn = false; }
      else if (t < 9.5) { if (this.cap1 === 1) { this.cap1 = 2; cap.innerHTML = 'HELL PIPE'; } const k = (t - 7) / 2.5; this.camOverride = () => { R.camera.position.set(72 - k * 3, 2.2 + k, 5.5); R.camera.lookAt(66 - k * 3, 1.2, -2); this.camT.set(66 - k * 3, 1.2, 0); }; }
      else { if (this.cap1 === 2) { this.cap1 = 3; cap.classList.add('hidden'); P.lightOn = true; P.h.play('Fixing_Kneeling', { fade: 0 }); } const k = Math.min(1, (t - 9.5) / 9); this.camOverride = () => { const ang = 0.9 - k * 0.9; R.camera.position.set(P.x + Math.sin(ang) * (2.2 + k * 4.5), 2.0 + k * 0.35, 1.2 + Math.cos(ang) * (2.2 + k * 4.5)); R.camera.lookAt(P.x + k * 1.2, 1.9 + k * 0.1 - 0.3 * (1 - k), 0); this.camT.set(P.x + 1, P.y + 1, 0); };
        if (t > 15 && !this.stood) { this.stood = true; P.h.play('Idle_Loop', { fade: 0.8 }); } }
      if (t > 19 && !this.radio.busy || this.skipHold > 0.8 || t > 40) { this.endIntro(); }
    } else if (this.state === 'ending') {
      const later = (L.chapter || 1) > 1; const ex = L.chapterEnd ? L.chapterEnd.x : 278;
      const k = Math.min(1, t / 10);
      if (later) { const cx = ex - 5; this.camOverride = () => { R.camera.position.set(cx + 1.5 + k * 1.5, P.y + 2.4 + k * 0.4, 6.6 + k * 0.4); R.camera.lookAt(cx + 1.5, P.y + 1.6, 0); this.camT.set(cx, P.y + 1.6, 0); }; }
      else { this.camOverride = () => { R.camera.position.set(262 + k * 6, 2.5 + k * 0.7, 6.2 + k * 0.6); R.camera.lookAt(266 + k * 4, 1.9, 0); this.camT.set(266, 2, 0); }; }
      // walk everyone in
      P.cine = true; P.lightOn = !later ? false : P.lightOn; P.vx = 0; P.x = Math.min(P.x + dt * 1.3, later ? ex - 2.2 : 276); P.h.outroWalk = true; /* v9: vx 0 so the physics step does not move the agent a second time (it used to double the outro walk speed) */ if (!P.cineAnim) { P.cineAnim = true; P.h.stopArms(0.2); P.h.play('Walk_Loop', { part: 'full' }); P.holster = true; P.showGun(); P.facing = 1; }
      if (t > 4 && !this.endSaid) { this.endSaid = true; const n = this.survivors.filter((s) => s.following && !s.dead).length; if (!later) this.radio.say('SGT. OKOYE (FEMA)', n ? 'Get them inside. Blankets, medic, now. You\'re safe here.' : 'Agent... come inside. You\'re safe.'); else if ((L.chapter || 1) < 5) this.radio.say('DISPATCH', n ? 'You\'re out of ' + chapterInfo(L.chapter).place + ', agent. Keep moving. The next stretch is ahead.' : 'You\'re out, agent. Keep moving.'); if ((L.chapter || 1) >= 5) this.radio.say('DISPATCH', n ? 'Daylight, agent. You brought her out. It\'s over. Everyone who made it is on the surface.' : 'Daylight, agent. You made it to the surface. It\'s over.'); const tot = L.survivorSpots.length; const ci = chapterInfo(L.chapter || 1); if ((L.chapter || 1) < 5) this.radio.say('DISPATCH', n ? `Agent, that's ${tot > 1 ? `${n} of ${tot}` : 'your survivor'} out of ${ci.place} alive. Good work. Dispatch out.` : 'You made it out, agent. Dispatch out.'); }
      if ((t > 14 && !this.radio.busy) || this.skipHold > 0.8 || t > 40) this.finish();
    }
  }
  endIntro() { this.P.cineAnim = false; this.P.h.outroWalk = false; this.camOverride = null; this.cap1 = 0; this.stood = false; this.radio.clear(); this.P.place(-3.6, 1.1); this.P.h.play('Idle_Loop', { fade: 0.3 }); this.P.anim = null; this.checkpointBase(); this.beginPlay(); this.say('lockerHint'); this.updateObjective(); }
  checkpointBase() { this.cp = 0; this.save(); }
  startEnding() { this.state = 'ending'; this.cineT = 0; this.endSaid = false; document.body.classList.add('cine'); $('hud').classList.add('hidden'); $('cross').classList.add('hidden'); $('touch').classList.remove('on'); $('skipHint').classList.remove('hidden'); this.radio.clear(); this.P.cine = true; for (const s of this.survivors) if (s.following) s.safe = false; }
  finish() {
    this.state = 'endscreen'; const n = this.survivors.filter((s) => s.following && !s.dead).length; $('fade').style.opacity = 1;
    setTimeout(() => { document.body.classList.remove('cine'); $('skipHint').classList.add('hidden'); const m = Math.floor(this.stats.time / 60), s = Math.floor(this.stats.time % 60);
      $('endStats').innerHTML = `Survivors rescued: <b>${n} / ${L.survivorSpots.length}</b><br>Time: ${m}:${String(s).padStart(2, '0')}<br>Shots fired: ${this.stats.shots}<br>Deaths: ${this.stats.deaths}<br><br>${(() => { const ci = chapterInfo(L.chapter || 1); const tot = L.survivorSpots.length; return n >= tot && n > 0 ? ci.endAll : n > 0 ? ci.endSome : 'You made it out alone.'; })()}`; if ($('endTitle')) $('endTitle').textContent = (L.chapter || 1) >= 5 ? 'ALL CHAPTERS COMPLETE' : (L.chapter || 1) > 1 ? 'CHAPTER ' + L.chapter + ' COMPLETE' : 'SAFE HAVEN'; UIm.show('ending'); clearProgress(); { const nx = (L.chapter || 1) + 1; unlockChapter(nx); const nb = $('eNext'); if (nb) { nb.classList.toggle('hidden', nx > 5 || !CHAPTER_BUILDERS[nx]); nb.textContent = nx > 5 ? '' : 'NEXT CHAPTER: ' + chapterInfo(nx).name; nb.dataset.ch = nx; } } $('fade').style.opacity = 0.6; }, 1200);
  }
  // ---------------- camera ----------------
  updateCamera(dt) {
    const P = this.P; if (this.state !== 'menu' && this.menuFovSet) { R.camera.fov = R.camera.aspect < 1.6 ? 46 : 38; R.camera.updateProjectionMatrix(); this.menuFovSet = false; }
    if (this.camOverride && (this.state === 'intro' || this.state === 'ending')) { this.camOverride(dt); return; }
    if (this.gunCam) { const [dx, dy, dz, fov = 30, ty = 0, tx = 0, onLight = 0] = this.gunCam; const gp = onLight ? P.lightPoint.clone() : P.gunRoot.getWorldPosition(new THREE.Vector3()); gp.x += tx * P.facing; R.camera.position.set(gp.x + dx, gp.y + dy, gp.z + dz); R.camera.lookAt(gp.x + (0.02 + (ty ? 0.03 : 0)) * P.facing, gp.y - 0.005 + ty, gp.z); if (R.camera.fov !== fov) { R.camera.fov = fov; R.camera.updateProjectionMatrix(); } return; }
    if (this.photoCam) { const [dx, dy, dz, tx, ty, fov = 40, tz = 0] = this.photoCam; R.camera.position.set(P.x + dx, P.y + dy, dz); R.camera.lookAt(P.x + tx, P.y + ty, tz); if (R.camera.fov !== fov) { R.camera.fov = fov; R.camera.updateProjectionMatrix(); } return; }
    if (this.state === 'menu') { this.menuT = (this.menuT || 0) + dt; const u = Math.min(1, this.menuT / 40); R.camera.position.set(P.x - 2.7 + u * 0.5, P.y + 0.78, -1.05); R.camera.lookAt(P.x + 5.6, P.y + 0.62 + 0.3 * Math.sin(this.menuT * 0.03), 0.55); if (R.camera.fov !== 52) { R.camera.fov = 52; R.camera.updateProjectionMatrix(); } this.menuFovSet = true; this.camT.set(P.x, P.y + 1, 0); P.aim = -0.06 + Math.sin(this.menuT * 0.35) * 0.04; P.aimDir.set(Math.cos(P.aim), Math.sin(P.aim), 0); return; }
    if (this.state === 'char') { this.charSpin = (this.charSpin || 0) + dt; const ang = 0.62 + 0.55 * Math.sin(this.charSpin * 0.33); const r = In.phone ? 4.7 : 4.5; const tgt = V(P.x, P.y + 0.85, 0); // v12b: pulled back + slightly higher so both boots clear the rail in frame
      R.camera.position.set(P.x + Math.sin(ang) * r, P.y + 1.75, Math.cos(ang) * r * 0.82 + 0.0); R.camera.up.set(0, 1, 0);
      const fwd = tgt.clone().sub(R.camera.position).normalize(); const right = new THREE.Vector3().crossVectors(fwd, V(0, 1, 0)).normalize(); const mobile = In.phone || innerHeight < 470;
      R.camera.lookAt(tgt.clone().addScaledVector(right, -(mobile ? 1.0 : 0.7))); // agent sits right of the options panel
      if (R.camera.fov !== 34) { R.camera.fov = 34; R.camera.updateProjectionMatrix(); } this.menuFovSet = true; this.camT.set(P.x, P.y + 1, 0); P.aim = -0.08; P.aimDir.set(Math.cos(P.aim), Math.sin(P.aim), 0); return; }
    if (this.state === 'loadout' || this.state === 'locker' && false) { this.charSpin = (this.charSpin || 0) + dt * 0.5; /* close-up of the selected gun: a slow sway around the front-right of the character so the hands, the light/laser mount and the magazine all read; character sits right of the menu panel */ const ang = 0.55 + 0.75 * Math.sin(this.charSpin * 0.6), r = In.phone ? 1.6 : 1.7; const cx = P.x + 0.3, cy = P.y + 1.36; const shift = In.phone ? 0.78 : 0.4; R.camera.position.set(cx + Math.sin(ang) * r - shift, cy + 0.1, Math.cos(ang) * r); R.camera.lookAt(cx - shift, cy - 0.02, 0); R.camera.position.x += 0; this.camT.set(P.x, 2, 0); P.lightOn = true; P.aim = 0; return; }
    let tx = P.x + P.aimDir.x * 1.3 + P.vx * 0.3, ty = P.y + 1.05 + P.aimDir.y * 0.4;
    const k = this.snapCam ? 1 : 1 - Math.exp(-dt * 3.2); this.snapCam = false; this.camT.x += (tx - this.camT.x) * k; this.camT.y += (ty - this.camT.y) * k; this.camT.z = 0;
    const dist = In.phone ? 6.4 : 7.0; R.camera.position.set(this.camT.x, this.camT.y + 0.55, dist); R.camera.lookAt(this.camT.x, this.camT.y, 0);
  }
  hud() { const P = this.P, g = P.gun; $('hpFill').style.width = P.hp + '%'; $('batFill').style.width = P.battery + '%'; $('wName').textContent = g.W.name + (g.W.modes ? (g.semi ? ' · SEMI' : ' · AUTO') : '') + (P.reload ? ' · RELOADING' : ''); $('wName').classList.toggle('tap', !!g.W.modes && In.phone); $('aMag').textContent = g.mag; $('aRes').textContent = g.reserve;
    const gn = (i) => { const gd = P.gadgets[i]; return gd ? `${In.phone ? 'G' + (i + 1) : i + 1}: ${GADGETS[gd.id].name} ×${gd.uses}` : '-'; }; $('g1').textContent = gn(0); $('g2').textContent = gn(1);
    // train car near panel fades when the agent is inside
    for (const f of L.fades) { const inside = P.x > f.x0 - 0.3 && P.x < f.x1 + 0.3 && P.y > f.y0 - 0.5 && P.y < f.y1; f.a += ((inside ? 0.06 : 1) - f.a) * 0.12; for (const m of f.mats) { m.transparent = true; m.opacity = f.a * (m === f.mats[1] ? 0.55 : 1); m.depthWrite = f.a > 0.9; } }
  }
}
