import * as THREE from 'three';
import { A, loadAll } from './assets.js';
import { buildLevel, L, waterAt, groundAt } from './level.js';
import * as CT from './ctex.js';
import { initRender, R, updateLights, setFlashlight, render, resize, initReflect } from './render.js';
import { initInput, In, consume, clearPressed, applyTouchStyle } from './input.js';
import { initAudio, updateAudio, AU, audioState } from './audio.js';
import { initFX, updateFX, fx } from './fx.js';
import { Player } from './player.js';
import { settings, loadout } from './save.js';
import { Game } from './game.js';

const $ = (id) => document.getElementById(id);
window.THREE = THREE; window.DEBUG_ERR = location.search.includes('test'); { const pq = new URLSearchParams(location.search).get('palm'); if (pq) window.PALM = pq.split(',').map(Number); }
window.addEventListener('error', (e) => { const el = $('err'); el.classList.remove('hidden'); el.textContent += (e.message || e) + (window.DEBUG_ERR && e.error ? ' @ ' + e.error.stack : '') + '\n'; });
window.addEventListener('unhandledrejection', (e) => { const el = $('err'); el.classList.remove('hidden'); el.textContent += 'Promise: ' + (e.reason && (e.reason.stack || e.reason.message) || e.reason) + '\n'; });
async function boot() {
  const canvas = $('c'); initInput(canvas); applyTouchStyle();
  initRender(canvas); A.maxAniso = Math.min(settings.quality === 'low' ? 2 : 8, R.renderer.capabilities.getMaxAnisotropy());
  await loadAll(settings.quality, (k) => { $('bootBar').firstElementChild.style.width = Math.round(k * 100) + '%'; });
  $('bootMsg').textContent = 'Building tunnels...'; await new Promise((r) => setTimeout(r, 30));
  buildLevel(R.scene, settings.quality); initFX(R.scene); initReflect(L.waters, CT.rippleNormal());
  const game = new Game(); window.__game = game; window.__loadout = loadout; window.__L = L; await game.init();
  $('bootMsg').textContent = 'Ready'; window.gameReady = true;
  const q = new URLSearchParams(location.search);
  if (q.get('test')) { game.testStart(q); $('boot').classList.add('hidden'); }
  else { $('splashGo').classList.remove('hidden'); $('bootHint').textContent = In.phone ? 'Landscape · headphones recommended' : 'Headphones recommended';
    const go = () => { initAudio(); $('boot').classList.add('hidden'); game.toMenu(); };
    $('splashGo').addEventListener('click', go, { once: true }); }
  // 'tap to enable sound' chip: shown only while the audio context is not running (iOS interruption / silent unlock failure)
  if (!q.get('test')) { const chip = document.createElement('button'); chip.id = 'soundTap'; chip.textContent = 'SOUND OFF \u2014 TAP TO ENABLE'; chip.style.cssText = 'position:fixed;top:max(10px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:99999;display:none;padding:10px 16px;background:#14100c;color:#e3a45a;border:1px solid #e3a45a;font:600 12px/1 monospace;letter-spacing:.14em;border-radius:3px'; document.body.appendChild(chip); chip.addEventListener('click', () => initAudio()); setInterval(() => { const st = audioState(); chip.style.display = (!$('boot').classList.contains('hidden') || st === 'running') ? 'none' : 'block'; }, 700); }
  let last = performance.now();
  const loop = (t) => { const dt = Math.max(0, Math.min(0.05, (t - last) / 1000)) * (window.TS ?? 1); last = t; game.frame(dt); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
boot();
