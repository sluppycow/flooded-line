// v12: coin economy, monster bounties + bestiary, missions, armory/shop (guns + cosmetics), night vision, hit markers, weapon keys.
import * as THREE from 'three';
import { Enemy } from './enemies.js';
import { Beast } from './beasts.js';
import { L } from './level.js';
import { R, setNVG } from './render.js';
import { In } from './input.js';
import { SFX } from './audio.js';
import { WEAPONS } from './weapons.js';
import { loadGear } from './armor.js';
import { char, saveChar, loadout, saveLoadout } from './save.js';
import * as UIm from './ui.js';
const $ = (id) => document.getElementById(id);
const KEY = 'hp.econ.v1';
export const ECON = (() => { const d = { coins: 0, guns: ['pistol', 'shotgun'], cos: [], equip: [], kills: {}, seen: {}, missions: [], earned: 0 }; try { return { ...d, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return d; } })();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(ECON)); } catch { } };
// owner mode: open ?owner=sluppycow once per device -> infinite coins persisted in hp.econ.v1 (?owner=off / ?owner=0 turns it off); the flag is stripped from the URL bar
try { const u = new URL(location.href); const ov = u.searchParams.get('owner'); if (ov !== null) { const v = ov.toLowerCase(); if (v === 'sluppycow') ECON.owner = true; else if (v === 'off' || v === '0') ECON.owner = false; save(); u.searchParams.delete('owner'); history.replaceState(null, '', u.pathname + (u.searchParams.toString() ? '?' + u.searchParams.toString() : '') + u.hash); } } catch { }
// ---- monsters: tiers, bounties, intel ----
export const BESTIARY = {
  rat: { name: 'SEWER RATS', tier: 1, bounty: 5, hit: 1, ch: 1, desc: 'Swarms in the shallows. Weak, fast, many.' },
  crawler: { name: 'CRAWLER', tier: 1, bounty: 25, hit: 2, ch: 1, desc: 'Low, fast, drops from ceilings. 45 HP.' },
  lurker: { name: 'TUNNEL LURKER', tier: 2, bounty: 30, hit: 2, ch: 1, desc: 'Waits submerged, rises when you wade past. 70 HP.' },
  stalker: { name: 'STALKER', tier: 2, bounty: 40, hit: 3, ch: 1, desc: 'Watches from the dark, follows light. 90 HP.' },
  spider: { name: 'ACID SPITTER', tier: 3, bounty: 60, hit: 3, ch: 2, desc: 'Large arachnid. Keeps distance and spits.' },
  wcrawler: { name: 'SCALED SWIMMER', tier: 3, bounty: 0, hit: 0, ch: 2, desc: 'Armoured scales. Bullets do nothing: get out of the water.' },
  pale: { name: 'PALE CRAWLER (ELITE)', tier: 4, bounty: 70, hit: 4, ch: 3, desc: 'Deep-tunnel variant. Nearly twice the HP. Chapter 3+.' },
  elder: { name: 'ELDER STALKER (ELITE)', tier: 4, bounty: 110, hit: 5, ch: 3, desc: 'Bigger, tougher stalker from the interceptor. Chapter 3+.' },
  brute: { name: 'BRUTE', tier: 5, bounty: 250, hit: 4, ch: 1, desc: '650 HP. Hits like a train. Find a door or a lever.' },
  titan: { name: 'TALL GAUNT', tier: 6, bounty: 400, hit: 5, ch: 1, desc: 'The recurring one. 1500 HP. Usually you run.' },
};
const typeKey = (e) => e.elite ? (e.type === 'stalker' ? 'elder' : 'pale') : e.type;
// ---- shop catalogue ----
export const GUN_PRICES = { pistol: 0, shotgun: 0, p8: 300, smg: 450, dbarrel: 600, carbine: 900, magnum: 1200, rifle: 1500, dmr: 2200 };
const OBS = ['helmet', 'body', 'gloves', 'boots'];
export const COSMETICS = [
  { id: 'obs_set', name: 'OBSIDIAN MK-IV — FULL SET', price: 4200, set: OBS, desc: 'Real high-cut ballistic helmet in satin black with a quad-tube night-vision unit, black knit balaclava, the plate carrier and combat clothing refinished in black, black gloves and matte black boots. <b class="v12warn">Can\'t wear a gas mask with this cosmetic.</b>', flag: true },
  { id: 'obs_helmet', name: 'OBSIDIAN MK-IV HELMET + NVG', price: 1500, set: ['helmet'], desc: 'Real high-cut ballistic helmet (rails, shroud, chin straps) in satin black over a black knit balaclava, quad-tube NVG on the shroud. Unlocks NVG (N key / NVG button). <b class="v12warn">Can\'t wear a gas mask with this cosmetic.</b>' },
  { id: 'obs_body', name: 'OBSIDIAN MK-IV BODY ARMOUR', price: 2000, set: ['body'], desc: 'Your real plate carrier, shirt and trousers refinished in black (fabric and webbing detail kept).' },
  { id: 'obs_gloves', name: 'OBSIDIAN MK-IV GLOVES', price: 600, set: ['gloves'], desc: 'Black tactical gloves.' },
  { id: 'obs_boots', name: 'OBSIDIAN MK-IV BOOTS', price: 700, set: ['boots'], desc: 'Matte black leather and nylon combat boots.' },
  { id: 'carrier', name: 'PC-7 PLATE CARRIER (3D MODEL)', price: 1200, set: ['carrier'], desc: 'Separate real plate-carrier model: front triple mag pouch, MOLLE cummerbund, padded shoulder straps. Matte black.' },
  { id: 'pack', name: 'TACTICAL ASSAULT PACK (3D MODEL)', price: 800, set: ['pack'], desc: 'Real two-compartment MOLLE assault pack worn on the back. Matte black.' },
  { id: 'scifi', name: 'SPECTRE SCI-FI HELMET', price: 2600, set: ['scifi'], desc: 'Futuristic sealed helmet (real PBR model) refinished in black, built-in night vision. Unlocks NVG. <b class="v12warn">Can\'t wear a gas mask with this cosmetic.</b>' },
  { id: 'rghelmet', name: 'RANGER-GREEN BALLISTIC HELMET', price: 900, set: ['rghelmet'], desc: 'Same real high-cut helmet in its original ranger-green finish, no NVG. <b class="v12warn">Can\'t wear a gas mask with this cosmetic.</b>' },
  { id: 'urban', name: 'URBAN OPERATOR RIG', price: 400, look: { jacket: 'vest', gloves: 'black', head: 'cap', mask: 'm50', filter: 'black' }, desc: 'Plate carrier, navy combat shirt, twin-filter mask.' },
  { id: 'hazmat', name: 'HAZMAT / GAS MASK RECON', price: 500, look: { jacket: 'parka', mask: 'hood', head: 'none', filter: 'yellow', gloves: 'olive' }, desc: 'Rain shell, GP-5 rubber hood, hazard-yellow filter.' },
  { id: 'nightops', name: 'NIGHT-OPS VISOR', price: 900, look: { mask: 'full', jacket: 'ranger', gloves: 'black', head: 'cap' }, desc: 'Full-face visor with ranger-green plate carrier.' },
];
// ---- missions: 3 per chapter, paid once ----
export const MISSIONS = [
  { id: 'h1', ch: 1, text: 'Reach the second checkpoint', kind: 'cp', n: 2, pay: 60 },
  { id: 'h2', ch: 1, text: 'Clear 4 threats', kind: 'kill', n: 4, pay: 90 },
  { id: 'h3', ch: 1, text: 'Get a survivor to follow you', kind: 'rescue', n: 1, pay: 120 },
  { id: 'h4', ch: 1, text: 'Reach the safe haven', kind: 'finish', pay: 250 },
  { id: 'y1', ch: 2, text: 'Hunt 2 Crawlers', kind: 'kill', type: 'crawler', n: 2, pay: 120 },
  { id: 'y2', ch: 2, text: 'Rescue Luis', kind: 'rescue', n: 1, pay: 200 },
  { id: 'y3', ch: 2, text: 'Clear Calder Yard', kind: 'finish', pay: 300 },
  { id: 'p1', ch: 3, text: 'Kill an elite (Pale Crawler / Elder Stalker)', kind: 'kill', type: 'elite', n: 1, pay: 220 },
  { id: 'p2', ch: 3, text: 'Reach checkpoint 3', kind: 'cp', n: 3, pay: 150 },
  { id: 'p3', ch: 3, text: 'Get out of the pump station', kind: 'finish', pay: 350 },
  { id: 'm1', ch: 4, text: 'Clear 8 threats', kind: 'kill', n: 8, pay: 260 },
  { id: 'm2', ch: 4, text: 'Rescue the squatter', kind: 'rescue', n: 1, pay: 250 },
  { id: 'm3', ch: 4, text: 'Survive Old Mercer St', kind: 'finish', pay: 400 },
  { id: 'o1', ch: 5, text: 'Kill 3 elites', kind: 'kill', type: 'elite', n: 3, pay: 400 },
  { id: 'o2', ch: 5, text: 'Reach checkpoint 4', kind: 'cp', n: 4, pay: 250 },
  { id: 'o3', ch: 5, text: 'Reach daylight', kind: 'finish', pay: 600 },
];
const done = (m) => ECON.missions.includes(m.id);
const run = { kills: 0, byType: {}, elite: 0, ch: 1 };
function progress(m, g) { const ch = L.chapter || 1; if (m.ch !== ch) return null;
  if (m.kind === 'cp') return Math.min(m.n, g.cp || 0); if (m.kind === 'kill') return Math.min(m.n, m.type === 'elite' ? run.elite : m.type ? (run.byType[m.type] || 0) : run.kills);
  if (m.kind === 'rescue') return Math.min(m.n, g.survivors.filter((s) => s.following && !s.dead).length); return 0; }
// ---- coins ----
export function addCoins(n, label, x, y) { if (!n) return; ECON.coins += n; ECON.earned += n; save(); hudCoins(); floater((label || '+' + n), x, y); }
let coinEl, objEl, floatWrap, hitEl, nvgBtn, game;
function hudCoins() { const amt = ECON.owner ? '∞' : ECON.coins.toLocaleString(); if (coinEl) coinEl.innerHTML = `<i></i>${amt}`; const sc = $('shopCoins'); if (sc) sc.textContent = amt + ' COINS'; }
const proj = new THREE.Vector3();
function screenOf(x, y) { proj.set(x, y, 0).project(R.camera); return [(proj.x * 0.5 + 0.5) * innerWidth, (-proj.y * 0.5 + 0.5) * innerHeight]; }
function floater(text, x, y) { if (!floatWrap) return; const d = document.createElement('div'); d.className = 'v12float' + (/COINS|BOUNTY|MISSION/.test(text) ? ' big' : ''); d.textContent = text;
  if (x !== undefined) { const [sx, sy] = screenOf(x, y); d.style.left = sx + 'px'; d.style.top = sy + 'px'; } else { d.style.left = '50%'; d.style.top = '30%'; }
  floatWrap.appendChild(d); setTimeout(() => d.remove(), window.__floatMs || 1100); if (window.__floatMs) d.style.animationDuration = window.__floatMs + 'ms'; }
function hitMarker(x, y, kill) { if (!hitEl) return; const [sx, sy] = screenOf(x, y); hitEl.style.left = sx + 'px'; hitEl.style.top = sy + 'px'; hitEl.className = 'on' + (kill ? ' kill' : ''); clearTimeout(hitEl._t); hitEl._t = setTimeout(() => hitEl.className = '', kill ? 260 : 120); }
// hit coins are batched per frame so a 9-pellet shotgun blast reads as one "+N"
let pend = null;
function onDamage(e, d, hx, hy, from, wasDead) { if (!game || from !== game.P || wasDead) return; const k = typeKey(e); const info = BESTIARY[k] || BESTIARY.crawler; if (!ECON.seen[k]) { ECON.seen[k] = 1; save(); }
  if (e.armored) return; hitMarker(hx, hy, e.dead);
  if (!pend) { pend = { n: 0, x: hx, y: hy }; requestAnimationFrame(() => { const p = pend; pend = null; if (p.n) addCoins(p.n, '+' + p.n, p.x, p.y + 0.3); }); } pend.n += info.hit; pend.x = hx; pend.y = hy;
  if (e.dead) { ECON.kills[k] = (ECON.kills[k] || 0) + 1; run.kills++; run.byType[e.type] = (run.byType[e.type] || 0) + 1; if (e.elite) run.elite++; const b = info.bounty * (e.elite ? 1 : 1); setTimeout(() => addCoins(b, `+${b} COINS · ${info.name}`, e.x, e.y + 1.6), 120); SFX.click && SFX.click(null, null, 2400, 0.15, 0.04); } }
function wrap(C) { const od = C.prototype.damage; C.prototype.damage = function (d, hx, hy, dx, dy, from) { const was = this.dead; const r = od.call(this, d, hx, hy, dx, dy, from); try { onDamage(this, d, hx, hy, from, was); } catch (err) { console.warn(err); } return r; }; }
// ---- elite variants for chapter 3+ ----
function makeElites(g) { const ch = L.chapter || 1; if (ch < 3) return; let i = 0; for (const e of g.enemies) { if (!(e.type === 'crawler' || e.type === 'stalker') || e.elite) continue; if ((i++ % 2) === 0 || ch >= 5) { e.elite = true; e.hp *= e.type === 'stalker' ? 2.0 : 1.8; const r = (e.h && e.h.root) || e.root; if (r) r.scale.multiplyScalar(e.type === 'stalker' ? 1.12 : 1.15); (e.h && e.h.root || e.root)?.traverse((o) => { if (o.isMesh && o.material && o.material.color && !o.userData.el) { o.userData.el = 1; o.material = o.material.clone(); o.material.color.multiplyScalar(0.55); } }); } } }
// ---- armour / look ----
const SLOT = (p) => (p === 'helmet' || p === 'scifi' || p === 'rghelmet') ? 'head' : p;
export function applyEquip() { const bySlot = {}; for (const id of ECON.equip) { const c = COSMETICS.find((q) => q.id === id); if (!c || !c.set) continue; for (const p of c.set) bySlot[SLOT(p)] = p; }
  char.armor = Object.values(bySlot); delete char.armorFinish; if (char.armor.includes('body')) char.jacket = 'vest'; if (char.armor.includes('gloves')) char.gloves = 'black';
  saveChar(); if (game) { game.P.redress(); } refreshNvgBtn(); }
export const hasNVG = () => (char.armor || []).some((p) => p === 'helmet' || p === 'scifi');
let nvgOn = false;
export function toggleNVG(force) { const want = force !== undefined ? force : !nvgOn; if (want && !hasNVG()) { floater('NVG REQUIRES OBSIDIAN HELMET'); return; } nvgOn = want; setNVG(nvgOn); SFX.click && SFX.click(null, null, nvgOn ? 3200 : 900, 0.18, 0.05); if (nvgBtn) nvgBtn.classList.toggle('act', nvgOn); const led = game && game.P.h.nvgLed; if (led) led.material.color.set(nvgOn ? 0x7dffd8 : 0x38ffc0); }
function refreshNvgBtn() { if (nvgBtn) nvgBtn.style.display = hasNVG() ? '' : 'none'; if (!hasNVG() && nvgOn) toggleNVG(false); }
// ---- armory screen ----
let tab = 'guns', from = 'menu';
function card(title, body, foot, cls, onClick, btn) { const d = document.createElement('div'); d.className = 'v12card ' + (cls || ''); d.innerHTML = `<b>${title}</b><small>${body}</small><div class="v12foot">${foot}</div>`; if (btn) { const b = document.createElement('button'); b.className = 'btn v12buy'; b.textContent = btn; b.onclick = (ev) => { ev.stopPropagation(); onClick(); }; d.querySelector('.v12foot').appendChild(b); } return d; }
const stat = (W) => `DMG ${W.dmg}${W.pellets > 1 ? '×' + W.pellets : ''} · ${Math.round(60 / W.rate)} RPM · ${W.mag} RDS · RELOAD ${W.reload}s`;
function buy(price, fn) { if (!ECON.owner && ECON.coins < price) { floater('NOT ENOUGH COINS'); SFX.dry && SFX.dry(0, 0); return; } if (!ECON.owner) ECON.coins -= price; fn(); save(); hudCoins(); SFX.click && SFX.click(null, null, 2600, 0.25, 0.06); build(); }
function build() { const body = $('shopBody'); if (!body) return; body.innerHTML = ''; hudCoins(); document.querySelectorAll('#armory .v12tab').forEach((b) => b.classList.toggle('sel', b.dataset.t === tab));
  if (tab === 'guns') for (const [id, W] of Object.entries(WEAPONS)) { const own = ECON.guns.includes(id); const slot = W.slot === 'prim' ? 'primary' : 'sidearm'; const eq = loadout[slot] === id; const p = GUN_PRICES[id] ?? 1000;
    body.appendChild(card(W.name, `${W.desc}<br><span class="v12stat">${stat(W)}</span>`, own ? (eq ? 'EQUIPPED · ' + (slot === 'primary' ? 'PRIMARY' : 'SIDEARM') : 'OWNED') : `<span class="v12price">${p} COINS</span>`, (eq ? 'sel' : '') + (own ? '' : ' locked'),
      () => { if (!own) buy(p, () => { ECON.guns.push(id); loadout[slot] = id; saveLoadout(); }); else { loadout[slot] = id; saveLoadout(); build(); } if (game) { game.P.setLoadout(game.state === 'paused' ? game.P.state() : null); game.P.cur = W.slot === 'prim' ? 'prim' : 'side'; game.P.showGun(); } }, own ? (eq ? null : 'EQUIP') : 'BUY')); }
  if (tab === 'gear') for (const c of COSMETICS) { const own = ECON.cos.includes(c.id) || (c.set && c.set.every((p) => ECON.cos.includes('obs_' + p)) && c.id === 'obs_set'); const eq = ECON.equip.includes(c.id);
    body.appendChild(card((c.flag ? '★ ' : '') + c.name, c.desc, own ? (eq ? 'EQUIPPED' : 'OWNED') : `<span class="v12price">${c.price} COINS</span>`, (eq ? 'sel' : '') + (own ? '' : ' locked') + (c.flag ? ' flag' : ''),
      () => { const equip = () => { if (c.look) { ECON.equip = ECON.equip.filter((q) => !COSMETICS.find((z) => z.id === q && z.look)); Object.assign(char, c.look); } if (c.set && !eq) { const mine = new Set(c.set.map(SLOT)); ECON.equip = ECON.equip.filter((q) => { const z = COSMETICS.find((y) => y.id === q); return !(z && z.set && z.set.some((pp) => mine.has(SLOT(pp)))); }); }
          if (eq) ECON.equip = ECON.equip.filter((q) => q !== c.id); else ECON.equip.push(c.id); save(); applyEquip(); build(); };
        if (!own) buy(c.price, () => { ECON.cos.push(c.id); if (c.id === 'obs_set') OBS.forEach((p) => ECON.cos.includes('obs_' + p) || ECON.cos.push('obs_' + p)); setTimeout(equip, 0); }); else equip(); }, own ? (eq ? 'UNEQUIP' : 'EQUIP') : 'BUY')); }
  if (tab === 'missions') { for (const ci of [1, 2, 3, 4, 5]) { const h = document.createElement('h3'); h.className = 'v12h'; h.textContent = ['', 'HARLOW LINE', 'CALDER YARD', 'DEEP PUMP STATION', 'OLD MERCER ST', 'OUTFALL'][ci]; body.appendChild(h);
      for (const m of MISSIONS.filter((q) => q.ch === ci)) { const pr = game ? progress(m, game) : null; body.appendChild(card(m.text, done(m) ? 'Completed — paid.' : pr !== null && m.n ? `Progress ${pr} / ${m.n}` : `Chapter ${m.ch}`, done(m) ? '✓ DONE' : `<span class="v12price">+${m.pay} COINS</span>`, done(m) ? 'sel' : '')); } } }
  if (tab === 'intel') for (const [k, b] of Object.entries(BESTIARY)) { const seen = ECON.seen[k] || ECON.kills[k]; body.appendChild(card(seen ? b.name : 'UNKNOWN — TIER ' + b.tier, seen ? b.desc : `Not encountered yet. Expected from chapter ${b.ch}.`, `TIER ${b.tier} · BOUNTY ${b.bounty} · PER HIT ${b.hit} · KILLS ${ECON.kills[k] || 0}`, seen ? '' : 'locked')); }
}
export function openArmory(src, t) { from = src || 'menu'; tab = t || tab; UIm.hideAll(); $('armory').classList.remove('hidden'); if (game && from === 'menu') { game.openChar(); $('character').classList.add('hidden'); } build(); }
function closeArmory() { $('armory').classList.add('hidden'); if (!game) return; if (from === 'pause') UIm.show('pause'); else if (from === 'chapters') game.openChapters(); else game.toMenu(); }
// ---- mission tick + HUD ----
let tickT = 0;
function tick(dt) { if (!game) return; if ((L.chapter || 1) !== run.ch) { run.ch = L.chapter || 1; run.kills = 0; run.byType = {}; run.elite = 0; }
  tickT -= dt; if (tickT > 0) return; tickT = 0.5; const playing = game.state === 'play' || game.state === 'paused'; if (coinEl) coinEl.style.display = playing ? '' : 'none';
  const cur = MISSIONS.filter((m) => m.ch === (L.chapter || 1) && !done(m));
  if (game.state === 'play') for (const m of cur) { const p = progress(m, game); if (m.kind !== 'finish' && p !== null && p >= m.n) complete(m); }
  const m = MISSIONS.find((q) => q.ch === (L.chapter || 1) && !done(q)); if (objEl) { objEl.style.display = playing && m ? '' : 'none'; if (m) { const p = progress(m, game); objEl.innerHTML = `<b>MISSION</b> ${m.text}${m.n ? ` <span>${p || 0}/${m.n}</span>` : ''} <em>+${m.pay}</em>`; } } }
function complete(m) { if (done(m)) return; ECON.missions.push(m.id); save(); addCoins(m.pay, `MISSION COMPLETE · +${m.pay} COINS`); }
export function initV12(g) { game = g; window.__econ = ECON; wrap(Enemy); wrap(Beast);
  const css = document.createElement('style'); css.textContent = `
#v12coins{position:fixed;top:max(40px,env(safe-area-inset-top));right:max(14px,env(safe-area-inset-right));z-index:40;font:600 13px/1 ui-monospace,Menlo,monospace;letter-spacing:.12em;color:#e8dcc4;background:rgba(8,9,11,.55);border:1px solid rgba(214,180,110,.35);padding:7px 11px;pointer-events:none}
#v12coins i{display:inline-block;width:9px;height:9px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#f4dc8e,#9a7428);margin-right:8px;vertical-align:-1px}
#v12obj{position:fixed;top:max(12px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:40;font:500 11px/1.3 ui-monospace,Menlo,monospace;letter-spacing:.1em;color:#cfd6d8;background:rgba(8,9,11,.5);padding:6px 12px;border-left:2px solid #c8463a;pointer-events:none;max-width:46vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
body.touch #v12obj{font-size:10px;max-width:calc(50vw - min(230px,26vw) - 34px - env(safe-area-inset-right));left:auto;right:max(14px,env(safe-area-inset-right));top:calc(max(10px,env(safe-area-inset-top)) + 34px);transform:none;text-align:right;white-space:normal;text-overflow:clip;overflow:visible} body.touch #v12coins{top:max(10px,env(safe-area-inset-top))}
#v12obj b{color:#e46a5a;margin-right:6px} #v12obj span{color:#fff} #v12obj em{color:#e3c47a;font-style:normal;margin-left:6px}
.v12float{position:fixed;z-index:41;transform:translate(-50%,-50%);font:700 13px/1 ui-monospace,Menlo,monospace;color:#f0d890;text-shadow:0 1px 2px #000;pointer-events:none;animation:v12f 1.1s ease-out forwards}
.v12float.big{font-size:12px;letter-spacing:.14em;color:#ffe2a0;background:rgba(10,10,12,.6);padding:5px 9px;border:1px solid rgba(214,180,110,.4)}
@keyframes v12f{0%{opacity:0;margin-top:6px}15%{opacity:1}100%{opacity:0;margin-top:-26px}}
#v12hit{position:fixed;z-index:41;width:18px;height:18px;transform:translate(-50%,-50%) rotate(45deg);pointer-events:none;opacity:0}
#v12hit.on{opacity:1} #v12hit::before,#v12hit::after{content:"";position:absolute;background:#f2f2f2;box-shadow:0 0 2px #000}
#v12hit::before{left:8px;top:0;width:2px;height:18px;clip-path:polygon(0 0,100% 0,100% 30%,0 30%,0 70%,100% 70%,100% 100%,0 100%)}
#v12hit::after{top:8px;left:0;height:2px;width:18px;clip-path:polygon(0 0,30% 0,30% 100%,0 100%,0 0,70% 0,100% 0,100% 100%,70% 100%)}
#v12hit.kill::before,#v12hit.kill::after{background:#e8483a}
#armory .sideBox{max-width:min(560px,58vw)} #armory .v12tabs{display:flex;gap:6px;margin:8px 0 10px;flex-wrap:wrap}
.v12tab{flex:1;min-width:70px;padding:8px 6px;background:rgba(14,15,18,.7);border:1px solid rgba(255,255,255,.14);color:#aab;font:600 11px/1 ui-monospace,Menlo,monospace;letter-spacing:.14em;cursor:pointer}
.v12tab.sel{border-color:#c8463a;color:#fff;background:rgba(60,18,14,.5)}
#shopBody{max-height:calc(100vh - 230px);overflow-y:auto;display:flex;flex-direction:column;gap:7px;padding-right:4px;-webkit-overflow-scrolling:touch}
.v12card{background:rgba(12,13,16,.78);border:1px solid rgba(255,255,255,.1);padding:9px 11px;display:flex;flex-direction:column;gap:4px}
.v12card b{font:600 12px/1.2 ui-monospace,Menlo,monospace;letter-spacing:.1em;color:#e8e8ea} .v12card small{color:#98a0a6;font-size:11px;line-height:1.35}
.v12card.sel{border-color:rgba(200,70,58,.7)} .v12card.locked b{color:#b8b4aa} .v12card.flag{border-color:rgba(120,255,200,.25);background:linear-gradient(90deg,rgba(10,14,13,.9),rgba(12,13,16,.78))}
.v12foot{display:flex;justify-content:space-between;align-items:center;font:600 10px/1 ui-monospace,Menlo,monospace;letter-spacing:.12em;color:#7f8a86}
.v12price{color:#e3c47a} .v12card small b.v12warn{display:block;margin-top:3px;color:#e3a45a;font:600 10px/1.3 ui-monospace,Menlo,monospace;letter-spacing:.06em} .v12stat{color:#c9c2b2;font-family:ui-monospace,Menlo,monospace;font-size:10px;letter-spacing:.05em}
.v12buy{padding:6px 14px!important;font-size:11px!important;min-width:0!important;margin:0!important} .v12h{margin:8px 0 2px;font:600 11px ui-monospace,Menlo,monospace;letter-spacing:.2em;color:#c8463a}
#shopCoins{font:600 13px ui-monospace,Menlo,monospace;letter-spacing:.14em;color:#e3c47a;white-space:nowrap;padding:5px 10px;border:1px solid rgba(214,180,110,.35);background:rgba(8,9,11,.45)}
.v12head{display:flex;align-items:center;justify-content:space-between;gap:12px} .v12head h2{margin-bottom:0}
#tNvg{position:absolute;right:calc(env(safe-area-inset-right) + 250px);bottom:160px;width:44px;height:44px;border-radius:50%} #tNvg.act{background:rgba(40,140,90,.55)!important;border-color:#6effc0!important}
@media (max-height:500px){#armory .sideBox{max-width:min(470px,58vw);padding-top:max(8px,env(safe-area-inset-top))} #shopBody{max-height:calc(100vh - 150px)} #armory h2{font-size:18px;margin:0} #armory .sub{display:none} .v12card{padding:7px 9px} #v12obj{font-size:10px;max-width:calc(50vw - min(230px,26vw) - 34px - env(safe-area-inset-right));left:auto;right:max(14px,env(safe-area-inset-right));top:calc(max(10px,env(safe-area-inset-top)) + 34px);transform:none;text-align:right;white-space:normal;text-overflow:clip;overflow:visible} #v12coins{top:max(10px,env(safe-area-inset-top))}}
`; document.head.appendChild(css);
  coinEl = document.createElement('div'); coinEl.id = 'v12coins'; coinEl.style.display = 'none'; document.body.appendChild(coinEl);
  objEl = document.createElement('div'); objEl.id = 'v12obj'; objEl.style.display = 'none'; document.body.appendChild(objEl);
  floatWrap = document.body; hitEl = document.createElement('div'); hitEl.id = 'v12hit'; document.body.appendChild(hitEl);
  // armory screen
  const a = document.createElement('div'); a.id = 'armory'; a.className = 'screen side hidden'; a.innerHTML = `<div class="sideBox"><div class="v12head"><h2>ARMORY</h2><span id="shopCoins"></span></div><div class="sub">Coins from hits, bounties and missions.</div><div class="v12tabs"><button class="v12tab" data-t="guns">GUNS</button><button class="v12tab" data-t="gear">GEAR</button><button class="v12tab" data-t="missions">MISSIONS</button><button class="v12tab" data-t="intel">INTEL</button></div><div id="shopBody"></div><div class="row"><button id="shopBack" class="btn">DONE</button></div></div>`;
  document.body.appendChild(a); a.querySelectorAll('.v12tab').forEach((b) => b.onclick = () => { tab = b.dataset.t; SFX.click && SFX.click(null, null, 1500, 0.2, 0.03); build(); }); $('shopBack').onclick = () => closeArmory();
  const addBtn = (parent, before, id, text, fn, cls = 'mbtn') => { if (!parent) return; const b = document.createElement('button'); b.id = id; b.className = cls; b.innerHTML = text; b.onclick = fn; parent.insertBefore(b, before || null); return b; };
  addBtn($('menuNav'), $('mLoadout'), 'mArmory', '<i>&gt;</i>ARMORY / SHOP', () => openArmory('menu', 'guns')); addBtn($('menuNav'), $('mLoadout'), 'mMissions', '<i>&gt;</i>MISSIONS &amp; INTEL', () => openArmory('menu', 'missions'));
  const pb = $('pSettings'); addBtn(pb && pb.parentNode, pb, 'pArmory', 'ARMORY', () => openArmory('pause', 'guns'), 'btn'); addBtn(pb && pb.parentNode, pb, 'pMissions', 'MISSIONS', () => openArmory('pause', 'missions'), 'btn');
  const cb = document.querySelector('#chapters #chBack'); addBtn(cb && cb.parentNode, cb, 'chArmory', 'ARMORY', () => openArmory('chapters', 'guns'), 'btn');
  // touch: NVG button (only when the helmet is equipped); weapon cycle = existing SWAP button
  const t = $('touch'); if (t) { nvgBtn = document.createElement('button'); nvgBtn.id = 'tNvg'; nvgBtn.className = 'tb sm'; nvgBtn.textContent = 'NVG'; t.appendChild(nvgBtn); const fire = (e) => { e.preventDefault(); e.stopPropagation(); toggleNVG(); }; nvgBtn.addEventListener('touchstart', fire, { passive: false }); nvgBtn.addEventListener('mousedown', fire); }
  // PC keys: N night vision, 3/4 or mouse wheel = switch weapon
  addEventListener('keydown', (e) => { if (e.repeat || game.state !== 'play') return; if (e.code === 'KeyN') toggleNVG(); if ((e.code === 'Digit3' && game.P.cur !== 'side') || (e.code === 'Digit4' && game.P.cur !== 'prim')) In.pressed.add('swap'); });
  let wl = 0; addEventListener('wheel', (e) => { if (game.state !== 'play') return; const n = performance.now(); if (n - wl < 350) return; wl = n; In.pressed.add('swap'); }, { passive: true });
  // hooks into the game loop / world
  const of = g.frame.bind(g); g.frame = (dt) => { of(dt); tick(dt); };
  const orw = g.resetWorld.bind(g); g.resetWorld = (s) => { orw(s); makeElites(g); }; makeElites(g);
  const ofin = g.finish.bind(g); g.finish = () => { const m = MISSIONS.find((q) => q.ch === (L.chapter || 1) && q.kind === 'finish'); if (m) complete(m); ofin(); };
  const otm = g.toMenu.bind(g); g.toMenu = () => { if (nvgOn) toggleNVG(false); $('armory').classList.add('hidden'); otm(); };
  // armory / customize preview: cool rim + soft spec key so the gloss black armour reads (only while previewing, off in play)
  const ocl = g.charLights.bind(g); g.charLights = (on) => { ocl(on); if (!R.v12rim) { R.v12rim = new THREE.PointLight(0xbcd4ff, 0, 5, 1.6); R.v12key = new THREE.PointLight(0xffffff, 0, 5, 1.6); R.v12foot = new THREE.PointLight(0xdfe8ff, 0, 3, 1.8); R.scene.add(R.v12rim, R.v12key, R.v12foot); }
    const P = g.P, c = R.camera.position; const arm = (char.armor || []).length > 0; if (!on || !arm) { R.v12rim.intensity = 0; R.v12key.intensity = 0; R.v12foot.intensity = 0; return; }
    R.v12rim.position.set(P.x + (P.x > c.x ? 1.1 : -1.1), P.y + 1.9, P.z !== undefined ? -1.4 : -1.4); R.v12rim.intensity = 14; R.v12foot.position.set(c.x * 0.5 + P.x * 0.5, P.y + 0.35, c.z * 0.5 + 0.5); R.v12foot.intensity = 3;
    R.v12key.position.set(c.x * 0.6 + P.x * 0.4, P.y + 2.0, c.z * 0.6 + 0.6); R.v12key.intensity = 6; };
  // shaders: NVG IR illuminator lifts the dim bounce light so geometry reads through the tube
  applyEquip(); hudCoins(); loadGear().then(() => { applyEquip(); if (game.state === 'char') game.P.redress(); });
  window.__v12 = { addCoins, toggleNVG, openArmory, ECON, applyEquip, complete: (id) => complete(MISSIONS.find((m) => m.id === id)) };
}
