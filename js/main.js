/* =====================================================================
   main.js · wires the page together. The page is fully usable before
   (and without) this file; everything here is an enhancement.
   ===================================================================== */
import { applyProjectLinks, EMAIL } from './links.js';
import { initNotebook } from './notebook.js';
import { initJourney } from './journey.js';
import { initDesk } from './desk.js';
import { initTour } from './tour.js';
import { initGame } from './game.js';
import { runIntro, splitHeadings, linkHeroScroll, initChapters } from './cinema.js';

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (sel) => document.querySelector(sel);

applyProjectLinks();

/* ---------- cinematic layer: intro (first visit), split titles, project chapters ---------- */
const introDone = runIntro();
splitHeadings();
initChapters({ reducedMotion });

/* ---------- live IST clock ---------- */
{
  const el = $('#ist-time');
  const fmt = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', hour12: true });
  const tick = () => {
    const now = new Date();
    el.textContent = fmt.format(now);
    el.dateTime = now.toISOString();
  };
  tick();
  setInterval(tick, 15000);
}

/* ---------- mobile menu closes after a choice ---------- */
{
  const menu = $('#site-menu');
  menu.addEventListener('click', (e) => {
    if (e.target.closest('a') && menu.matches(':popover-open')) menu.hidePopover();
  });
}

/* ---------- sections ---------- */
const notebook = initNotebook($('#notebook'), { reducedMotion });
initJourney($('#route'), { reducedMotion });
initDesk($('#cdesk'));
initTour({ reducedMotion });
const game = initGame({ reducedMotion });

/* "Open my résumé" (the hero button, the desk shortcut and the 3D notebook) */
function openResume() {
  $('#resume').scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
  setTimeout(() => notebook?.focus(), reducedMotion ? 0 : 500);
}
for (const a of document.querySelectorAll('[data-open-resume]')) {
  a.addEventListener('click', (e) => { e.preventDefault(); history.replaceState(null, '', '#resume'); openResume(); });
}

function goTo(id, then) {
  document.getElementById(id).scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
  history.replaceState(null, '', `#${id}`);
  if (then) setTimeout(then, reducedMotion ? 0 : 500);
}


/* ---------- copy email ---------- */
{
  const btn = $('#copy-email');
  const tip = $('#copy-tip');
  let timer;
  btn.addEventListener('click', async () => {
    let ok = true;
    try { await navigator.clipboard.writeText(EMAIL); } catch { ok = false; }
    clearTimeout(timer);
    btn.toggleAttribute('data-copied', ok);
    tip.textContent = '';
    requestAnimationFrame(() => { tip.textContent = ok ? `Copied ${EMAIL}` : 'Copy failed. Select the address above instead.'; });
    btn.querySelector('use').setAttribute('href', ok ? '#i-check' : '#i-copy');
    timer = setTimeout(() => {
      btn.removeAttribute('data-copied');
      tip.textContent = '';
      btn.querySelector('use').setAttribute('href', '#i-copy');
    }, 2500);
  });
}

/* ---------- desk shortcuts (work as plain links without JS) ---------- */
let desk = null; // the 3D scene, once it has loaded
linkHeroScroll(() => desk);
const lampBtn = $('[data-desk="lamp"]');
function setLampUi(on) {
  lampBtn.setAttribute('aria-pressed', String(on));
  lampBtn.querySelector('.lamp-state').textContent = on ? 'On' : 'Off';
  document.documentElement.classList.toggle('lamp-off', !on);
}
lampBtn.addEventListener('click', () => {
  if (desk) desk.toggleLamp();
  else setLampUi(lampBtn.getAttribute('aria-pressed') !== 'true');
});

const actions = {
  monitor: () => goTo('game', () => game.focus()),
  notebook: openResume,
  token: () => goTo('mushibat'),
  window: () => goTo('journey'),
};
for (const key of document.querySelectorAll('.desk-key[data-desk]')) {
  const name = key.dataset.desk;
  const hot = () => { desk?.focus(name); key.classList.add('is-hot'); };
  const cold = () => { desk?.focus(null); key.classList.remove('is-hot'); };
  key.addEventListener('focus', hot);
  key.addEventListener('blur', cold);
  key.addEventListener('pointerenter', hot);
  key.addEventListener('pointerleave', () => { if (document.activeElement !== key) cold(); });
  if (actions[name] && name !== 'notebook') {
    key.addEventListener('click', (e) => { e.preventDefault(); actions[name](); });
  }
}

/* ---------- the 3D scene: loaded after the text, only if WebGL works ---------- */
function webglOk() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGL2RenderingContext && c.getContext('webgl2'));
  } catch { return false; }
}

async function loadScene() {
  if (!webglOk()) return;
  const stage = $('#stage');
  const lite = matchMedia('(max-width: 700px), (pointer: coarse)').matches;
  try {
    const { createDeskScene } = await import('./scene.js');
    desk = createDeskScene({
      container: $('#stage-canvas'),
      stage,
      label: $('#stage-label'),
      reducedMotion,
      lite,
      cinematic: true,
      onAction: (name) => actions[name]?.(),
      onLamp: setLampUi,
    });
    requestAnimationFrame(() => stage.classList.add('is-live'));
    // the establishing shot plays as the intro fades out (or straight away on later visits)
    introDone.then(() => desk.establish());
  } catch (err) {
    // The static picture stays; nothing else depends on the scene.
    console.warn('3D desk unavailable, showing the picture instead.', err);
  }
}

// Build the scene once the page has loaded and the intro (if any) is fading out,
// so the intro keeps its frames; the matching poster covers the wait.
const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 200));
const pageLoaded = document.readyState === 'complete'
  ? Promise.resolve()
  : new Promise((r) => window.addEventListener('load', r, { once: true }));
Promise.all([pageLoaded, introDone]).then(([, introRan]) => {
  // after an intro, wait for its fade-out to finish first
  setTimeout(() => idle(loadScene, { timeout: 1200 }), introRan ? 1000 : 0);
});
