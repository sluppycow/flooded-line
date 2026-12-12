// Menus: main menu, settings, loadout, character, credits, pause.
import { settings, saveSettings, DEFAULT_SETTINGS, char, saveChar, loadout, saveLoadout, loadProgress } from './save.js';
import { WEAPONS, GADGETS } from './weapons.js';
import { CHAR_OPTIONS, SKIN_TONES } from './agent.js';
import { applyVolumes, SFX } from './audio.js';
import { applyTouchStyle, In } from './input.js';
import { resize, applyFog, applyShadows } from './render.js';
const $ = (id) => document.getElementById(id);
export const UI = { onChange: {} };
const SET_DEFS = [
  ['quality', 'Graphics quality', 'select', [['low', 'Low (default)'], ['medium', 'Medium'], ['high', 'High']], 'Applies after reload'],
  ['resScale', 'Resolution scale', 'range', [0.5, 1, 0.05], (v) => Math.round(v * 100) + '%'],
  ['shadows', 'Flashlight shadows', 'check'], ['reflect', 'Water reflections', 'check'],
  ['fog', 'Fog density', 'select', [['low', 'Low'], ['normal', 'Normal'], ['high', 'Thick']]],
  ['master', 'Master volume', 'range', [0, 1, 0.05], (v) => Math.round(v * 100)],
  ['sfx', 'Effects volume', 'range', [0, 1, 0.05], (v) => Math.round(v * 100)],
  ['amb', 'Ambience volume', 'range', [0, 1, 0.05], (v) => Math.round(v * 100)],
  ['radio', 'Radio volume', 'range', [0, 1, 0.05], (v) => Math.round(v * 100)],
  ['sens', 'Aim sensitivity', 'range', [0.4, 2, 0.05], (v) => v.toFixed(2) + 'x'],
  ['touchSize', 'Touch control size', 'range', [0.75, 1.35, 0.05], (v) => Math.round(v * 100) + '%'],
  ['touchOpacity', 'Touch control opacity', 'range', [0.2, 1, 0.05], (v) => Math.round(v * 100) + '%'],
  ['invertY', 'Invert aim stick (phone)', 'check'],
  ['aimAssist', 'Aim assist (phone)', 'check'],
  ['laser', 'Laser sights', 'check'],
];
export function show(id) { for (const s of ['menu', 'settings', 'loadout', 'character', 'credits', 'pause', 'dead', 'ending', 'chapters']) $(s).classList.toggle('hidden', s !== id); }
export function hideAll() { show('__none'); }
export function buildSettings() {
  const g = $('setGrid'); g.innerHTML = '';
  for (const [k, label, type, opt, fmt] of SET_DEFS) {
    const lab = document.createElement('label'); lab.textContent = label; lab.htmlFor = 's_' + k; g.appendChild(lab); const wrap = document.createElement('div'); g.appendChild(wrap);
    let el;
    if (type === 'select') { el = document.createElement('select'); for (const [v, t] of opt) { const o = document.createElement('option'); o.value = v; o.textContent = t; el.appendChild(o); } el.value = settings[k]; el.onchange = () => { settings[k] = el.value; commit(k); if (typeof fmt === 'string') note.textContent = fmt; }; }
    else if (type === 'range') { el = document.createElement('input'); el.type = 'range'; [el.min, el.max, el.step] = opt; el.value = settings[k]; el.oninput = () => { settings[k] = +el.value; val.textContent = fmt(settings[k]); commit(k); }; }
    else { el = document.createElement('input'); el.type = 'checkbox'; el.checked = !!settings[k]; el.onchange = () => { settings[k] = el.checked; commit(k); }; }
    el.id = 's_' + k; wrap.appendChild(el); const val = document.createElement('span'); val.className = 'val'; if (type === 'range') val.textContent = fmt(settings[k]); wrap.appendChild(val); const note = document.createElement('span'); note.className = 'val'; wrap.appendChild(note);
  }
}
function commit(k) { saveSettings(); if (['master', 'sfx', 'amb', 'radio'].includes(k)) { applyVolumes(); SFX.click(null, null, 1800, 0.2, 0.02); } if (k === 'resScale') resize(); if (k === 'fog') applyFog(); if (k === 'shadows') applyShadows(); if (k === 'touchSize' || k === 'touchOpacity') applyTouchStyle(); UI.onChange[k] && UI.onChange[k](); }
export function resetSettings() { const q = settings.quality; Object.assign(settings, DEFAULT_SETTINGS); saveSettings(); applyVolumes(); resize(); applyFog(); applyTouchStyle(); buildSettings(); if (q !== settings.quality) { const el = $('s_quality'); el.nextSibling.nextSibling.textContent = 'Applies after reload'; } }
export function buildLoadout(onPick) {
  const card = (cont, id, title, desc, sel, onClick, slot) => { const d = document.createElement('div'); d.className = 'card' + (sel ? ' sel' : ''); d.innerHTML = `<b>${title}</b><small>${desc}</small>`; d.onclick = () => { onClick(); SFX.click(null, null, 1500, 0.2, 0.03); buildLoadout(onPick); onPick && onPick(slot); }; cont.appendChild(d); };
  const P = $('loPrimary'), S = $('loSidearm'), G1 = $('loG1'), G2 = $('loG2'); for (const c of [P, S, G1, G2]) c.innerHTML = '';
  const owned = (window.__econ && window.__econ.guns) || null; for (const [id, W] of Object.entries(WEAPONS)) { const cont = W.slot === 'prim' ? P : S; const key = W.slot === 'prim' ? 'primary' : 'sidearm'; const lock = owned && !owned.includes(id); card(cont, id, (lock ? '🔒 ' : '') + W.name, lock ? `LOCKED · BUY IN THE ARMORY<br>${W.mag} rds · ${W.reserve} spare` : `${W.desc}<br>${W.mag} rds · ${W.reserve} spare`, loadout[key] === id, () => { if (lock) return; loadout[key] = id; saveLoadout(); }, key); }
  for (const [id, G] of Object.entries(GADGETS)) { card(G1, id, G.name, `${G.desc} ×${G.uses}`, loadout.g1 === id, () => { if (loadout.g2 === id) loadout.g2 = loadout.g1; loadout.g1 = id; saveLoadout(); }); card(G2, id, G.name, `${G.desc} ×${G.uses}`, loadout.g2 === id, () => { if (loadout.g1 === id) loadout.g1 = loadout.g2; loadout.g2 = id; saveLoadout(); }); }
}
export function buildCharacter(onPick) {
  const cont = $('chOpts'); cont.innerHTML = '';
  const group = (title, key, opts, colorIdx) => { const d = document.createElement('div'); d.className = 'opt'; d.innerHTML = `<h3>${title}</h3>`; const ch = document.createElement('div'); ch.className = 'choices'; d.appendChild(ch);
    const lockMask = key === 'mask' && (char.armor || []).some((pc) => pc === 'helmet' || pc === 'scifi' || pc === 'rghelmet'); if (lockMask) { const n = document.createElement('div'); n.className = 'maskLock'; n.textContent = "Can't wear a gas mask with this cosmetic (helmet + balaclava equipped). Unequip the helmet in the Armory to use a gas mask."; n.style.cssText = 'color:#e3a45a;font:600 11px/1.4 ui-monospace,Menlo,monospace;letter-spacing:.06em;margin:2px 0 6px'; d.insertBefore(n, ch); }
    opts.forEach((o) => { const c = document.createElement('div'); c.className = 'chip' + (char[key] === o[0] && !lockMask ? ' sel' : ''); if (lockMask) { c.style.opacity = 0.35; c.style.pointerEvents = 'none'; c.setAttribute('aria-disabled', 'true'); } c.innerHTML = (o[2] ? `<i style="background:${o[2]}"></i>` : '') + o[1]; c.onclick = () => { char[key] = o[0]; saveChar(); SFX.click(null, null, 1500, 0.2, 0.03); buildCharacter(onPick); onPick && onPick(); }; ch.appendChild(c); }); cont.appendChild(d); };
  group('GAS MASK', 'mask', CHAR_OPTIONS.mask); group('FILTER COLOUR', 'filter', CHAR_OPTIONS.filter); group('JACKET', 'jacket', CHAR_OPTIONS.jacket); group('HEAD', 'head', CHAR_OPTIONS.head); group('GLOVES', 'gloves', CHAR_OPTIONS.gloves);
  group('SKIN TONE', 'skin', SKIN_TONES.map((c, i) => [i, 'Tone ' + (i + 1), c]));
}
export { CREDITS_HTML } from './credits_html.js';
export function controlsHelp() { return In.phone ? 'Left stick: move (push up/down at ladders) · Right stick: aim, push to the edge to fire · JUMP · CROUCH · RELOAD · USE (hold to skip cutscenes) · SWAP weapon · LIGHT · G1/G2 utility · RUN toggle · tap the carbine name to switch AUTO/SEMI' : 'A/D move · Shift run · C crouch · Space jump · W/S climb ladders · Mouse aim · Left click fire · R reload · V carbine auto/semi · E interact · Q swap weapon · F flashlight · 1/2 utility · Esc pause · hold Space to skip cutscenes'; }
export function menuSaveInfo() { const p = loadProgress(); $('mContinue').classList.toggle('hidden', !p); $('menuSave').textContent = p ? `Saved at checkpoint ${p.cp} · survivors with you: ${(p.following || []).length}` : ''; }
