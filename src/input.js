// Input: keyboard + mouse on PC, twin virtual sticks + buttons on touch devices (auto-detected).
import { settings } from './save.js';
export const In = { phone: false, moveX: 0, moveY: 0, run: false, crouch: false, fire: false, mouse: { x: 0, y: 0, has: false }, aimStick: { x: 0, y: 0, active: false, mag: 0 }, pressed: new Set(), held: new Set(), lastDevice: 'kb' };
const isTouch = () => (('ontouchstart' in window) || navigator.maxTouchPoints > 0) && (matchMedia('(pointer: coarse)').matches || /iPhone|iPad|iPod|Android/i.test(navigator.userAgent));
const keys = new Set(); let crouchToggle = false;
const press = (k) => { In.pressed.add(k); };
export function consume(k) { if (In.pressed.has(k)) { In.pressed.delete(k); return true; } return false; }
export function clearPressed() { In.pressed.clear(); }
export function initInput(canvas) {
  In.phone = isTouch(); document.body.classList.toggle('touch', In.phone);
  addEventListener('keydown', (e) => {
    if (e.repeat) { if (e.code === 'Space') In.held.add('skip'); return; } keys.add(e.code); In.lastDevice = 'kb';
    const map = { KeyE: 'use', KeyR: 'reload', KeyQ: 'swap', KeyF: 'light', KeyV: 'firemode', Digit1: 'g1', Digit2: 'g2', Escape: 'pause', KeyP: 'pause', Space: 'jump', Enter: 'confirm' };
    if (map[e.code]) press(map[e.code]); if (e.code === 'Space') In.held.add('skip'); if (e.code === 'KeyC' || e.code === 'ControlLeft') { crouchToggle = !crouchToggle; }
    if (['Space', 'ArrowUp', 'ArrowDown', 'Tab'].includes(e.code)) e.preventDefault();
  });
  addEventListener('keyup', (e) => { keys.delete(e.code); if (e.code === 'Space') In.held.delete('skip'); });
  addEventListener('blur', () => { keys.clear(); In.fire = false; });
  canvas.addEventListener('mousemove', (e) => { In.mouse.x = e.clientX; In.mouse.y = e.clientY; In.mouse.has = true; });
  addEventListener('mousemove', (e) => { In.mouse.x = e.clientX; In.mouse.y = e.clientY; In.mouse.has = true; });
  canvas.addEventListener('mousedown', (e) => { if (In.phone) return; if (e.button === 0) { In.fire = true; press('fireDown'); } if (e.button === 2) press('use'); });
  addEventListener('mouseup', (e) => { if (e.button === 0) In.fire = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  if (In.phone) initTouch();
  In.pollKeys = () => {
    if (In.phone) return;
    In.moveX = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
    In.moveY = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
    In.run = keys.has('ShiftLeft') || keys.has('ShiftRight'); In.crouch = crouchToggle || keys.has('KeyS') && false;
  };
  In.resetCrouch = () => { crouchToggle = false; tCrouch = false; };
}
let tCrouch = false, tRun = false;
function initTouch() {
  document.getElementById('touch').classList.add('on');
  const L = document.getElementById('stickL'), R = document.getElementById('stickR');
  const stick = (el, onMove, onEnd) => { let id = null, cx = 0, cy = 0; const knob = el.querySelector('.knob');
    const upd = (t) => { const r = el.getBoundingClientRect(); const rad = r.width / 2; let dx = (t.clientX - cx) / rad, dy = (t.clientY - cy) / rad; const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; } knob.style.transform = `translate(${dx * rad * 0.6}px,${dy * rad * 0.6}px)`; onMove(dx, dy, Math.min(1, m)); };
    el.addEventListener('touchstart', (e) => { e.preventDefault(); const t = e.changedTouches[0]; id = t.identifier; const r = el.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; upd(t); }, { passive: false });
    el.addEventListener('touchmove', (e) => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === id) upd(t); }, { passive: false });
    const end = (e) => { for (const t of e.changedTouches) if (t.identifier === id) { id = null; knob.style.transform = ''; onEnd(); } };
    el.addEventListener('touchend', end); el.addEventListener('touchcancel', end);
  };
  stick(L, (dx, dy, m) => { In.moveX = Math.abs(dx) > 0.22 ? Math.sign(dx) * Math.min(1, (Math.abs(dx) - 0.15) / 0.6) : 0; In.moveY = Math.abs(dy) > 0.45 ? -Math.sign(dy) : 0; In.run = tRun || m > 0.95 && Math.abs(dx) > 0.85; }, () => { In.moveX = 0; In.moveY = 0; In.run = tRun; });
  stick(R, (dx, dy, m) => { const inv = settings.invertY ? -1 : 1; In.aimStick.x = dx; In.aimStick.y = -dy * inv; In.aimStick.mag = m; In.aimStick.active = m > 0.18; const fire = m > 0.78; In.fire = fire; R.classList.toggle('firing', fire); if (fire && !In.held.has('fireDown')) { press('fireDown'); In.held.add('fireDown'); } if (!fire) In.held.delete('fireDown'); }, () => { In.aimStick.active = false; In.fire = false; In.aimStick.mag = 0; R.classList.remove('firing'); In.held.delete('fireDown'); });
  const btn = (id, k, hold) => { const el = document.getElementById(id); el.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); el.classList.add('down'); press(k); if (hold) In.held.add(hold); }, { passive: false }); const up = (e) => { e.preventDefault(); el.classList.remove('down'); if (hold) In.held.delete(hold); }; el.addEventListener('touchend', up); el.addEventListener('touchcancel', up); };
  const wn = document.getElementById('wName'); wn.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); press('firemode'); }, { passive: false });
  btn('tJump', 'jump', 'skip'); btn('tReload', 'reload'); btn('tUse', 'use', 'skip'); btn('tSwap', 'swap'); btn('tLight', 'light'); btn('tG1', 'g1'); btn('tG2', 'g2'); btn('tPause', 'pause');
  const tc = document.getElementById('tCrouch'); tc.addEventListener('touchstart', (e) => { e.preventDefault(); tCrouch = !tCrouch; In.crouch = tCrouch; tc.classList.toggle('down', tCrouch); }, { passive: false });
  const tr = document.getElementById('tRun'); tr.addEventListener('touchstart', (e) => { e.preventDefault(); tRun = !tRun; In.run = tRun; tr.classList.toggle('down', tRun); }, { passive: false });
  In.syncTouchCrouch = () => { In.crouch = tCrouch; tc.classList.toggle('down', tCrouch); };
  // stop page gestures
  document.addEventListener('touchmove', (e) => { if (e.target.closest && e.target.closest('.sideBox,.panelBox')) return; e.preventDefault(); }, { passive: false });
  document.addEventListener('gesturestart', (e) => e.preventDefault());
}
export function applyTouchStyle() { document.documentElement.style.setProperty('--ts', settings.touchSize); document.documentElement.style.setProperty('--to', settings.touchOpacity); }
