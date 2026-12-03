/* HELL PIPE - loading + title screen controller (game-boy-ui.js)  v7
   Classic <script> (not a module): defines window.GBUI. Load it BEFORE src/main.js.

   GBUI.setProgress(p, label?)   p = 0..1; label optional ("Loading assets...")
   GBUI.ready(opts?)             switch to the title state ("TAP TO BEGIN"); returns a Promise that resolves
                                 once on click / tap / Enter / Space / any key. opts: {label, hint}
   GBUI.onStart(cb)              same, callback style (cb called once when the player starts)
   GBUI.hide(opts?)              fade #boot out then add .hidden. Returns a Promise. opts: {instant:true}
   GBUI.setHint(text)  GBUI.setLabel(text)
   GBUI.reset()                  go back to the loading state (e.g. quit-to-boot or demos)
   GBUI.state                    'loading' | 'title' | 'started' */
(function () {
  'use strict';
  var root, bar, msg, pct, btn, hint, state = 'loading', progress = 0;
  var cbs = [], waiters = [];
  var reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var coarse = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  function $(id) { return document.getElementById(id); }
  function init() {
    if (root) return api;
    root = $('boot'); if (!root) return api;
    bar = $('bootBar'); msg = $('bootMsg'); pct = $('bootPct'); btn = $('splashGo'); hint = $('bootHint');
    root.classList.add('gbui');
    if (!root.hasAttribute('data-state')) root.setAttribute('data-state', 'loading');
    btn && btn.addEventListener('click', function (e) { e.stopPropagation(); start(); });
    root.addEventListener('click', function () { if (state === 'title') start(); });
    window.addEventListener('keydown', onKey, true);
    return api;
  }
  function onKey(e) {
    if (state !== 'title') return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key; if (k === 'Escape' || k === 'Tab' || k === 'Shift' || k === 'Control' || k === 'Alt' || k === 'Meta' || /^F\d+$/.test(k)) return;
    e.preventDefault(); start();
  }
  function setProgress(p, label) {
    init(); if (!root) return;
    p = Math.max(0, Math.min(1, +p || 0)); progress = p;
    var v = Math.round(p * 100);
    var i = bar && bar.firstElementChild; if (i) i.style.width = v + '%';
    if (bar) bar.setAttribute('aria-valuenow', v);
    if (pct) pct.textContent = v + '%';
    if (label != null && msg) msg.textContent = label;
  }
  function setLabel(t) { init(); if (msg) msg.textContent = t; }
  function setHint(t) { init(); if (hint) hint.textContent = t; }
  function ready(opts) {
    init(); opts = opts || {};
    if (!root) return Promise.resolve();
    setProgress(1, opts.label || 'Ready');
    setHint(opts.hint || (coarse ? 'Landscape \u00b7 headphones recommended' : 'Headphones recommended'));
    state = 'title'; root.setAttribute('data-state', 'title');
    if (btn) { btn.classList.remove('hidden'); if (!coarse) setTimeout(function () { try { btn.focus({ preventScroll: true }); } catch (e) {} }, 700); }
    return new Promise(function (res) { waiters.push(res); });
  }
  function onStart(cb) { init(); cbs.push(cb); return api; }
  function start() {
    if (state !== 'title') return;
    state = 'started'; root.classList.add('gb-starting');
    var w = waiters, c = cbs; waiters = []; cbs = [];
    w.forEach(function (r) { r(); }); c.forEach(function (f) { try { f(); } catch (e) { console.error(e); } });
  }
  function hide(opts) {
    init(); if (!root) return Promise.resolve();
    if (opts && opts.instant || reduce) { root.classList.add('hidden'); return Promise.resolve(); }
    root.classList.add('gb-leaving');
    return new Promise(function (res) { setTimeout(function () { root.classList.add('hidden'); res(); }, 460); });
  }
  function reset() {
    init(); if (!root) return;
    root.classList.remove('hidden', 'gb-leaving', 'gb-starting'); state = 'loading'; root.setAttribute('data-state', 'loading');
    if (btn) btn.classList.add('hidden'); setProgress(0, 'Loading assets...');
  }
  var api = {
    init: init, setProgress: setProgress, setLabel: setLabel, setHint: setHint, ready: ready, onStart: onStart, hide: hide, reset: reset,
    get progress() { return progress; }
  };
  Object.defineProperty(api, 'state', { get: function () { return state; }, enumerable: true });
  window.GBUI = api;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
