/* =====================================================================
   case.js · enhancements for the project case-study pages.
   Every page works without it: figures are plain images and links,
   gauges show their final values, and all text is in the HTML.
   ===================================================================== */
import { applyProjectLinks } from './links.js';

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

applyProjectLinks();

/* Runs fn(el) once, when el first scrolls into view. */
function onceVisible(els, fn, rootMargin = '0px 0px -12% 0px') {
  if (!('IntersectionObserver' in window)) { els.forEach(fn); return; }
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { io.unobserve(e.target); fn(e.target); }
  }, { rootMargin });
  els.forEach((el) => io.observe(el));
}

/* ---------- gauges and architecture light up once ---------- */
if (!reducedMotion) {
  const readouts = $$('.readout');
  readouts.forEach((r) => r.classList.add('will-fill'));
  onceVisible(readouts, (r) => requestAnimationFrame(() => r.classList.add('is-filled')));

  const archs = $$('.arch');
  archs.forEach((a) => {
    a.classList.add('will-light');
    $$('.arch__node', a).forEach((n, i) => n.style.setProperty('--i', i));
  });
  onceVisible(archs, (a) => requestAnimationFrame(() => a.classList.add('is-lit')));
}

/* ---------- echo illustration: overlay modes, draw-in, heartbeat ---------- */
const scan = $('.scan');
if (scan) {
  const captions = {
    mask: 'LV mask: the U-Net marks the cavity of the left ventricle in every frame.',
    cam: 'Grad-CAM: the regions the model relied on most while drawing the mask.',
    ig: 'Integrated Gradients: how much each pixel pushed the prediction, compared with a blank image.',
  };
  const labels = { mask: 'LV mask', cam: 'Grad-CAM', ig: 'Integrated Gradients' };
  const cap = $('.scan__cap', scan);
  const label = $('[data-scan-mode-label]', scan);
  scan.dataset.mode = 'mask';
  for (const b of $$('.scan__mode', scan)) {
    b.addEventListener('click', () => {
      const m = b.dataset.mode;
      scan.dataset.mode = m;
      $$('.scan__mode', scan).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      cap.textContent = captions[m];
      if (label) label.textContent = labels[m];
    });
  }

  // Integrated Gradients look: small attribution squares scattered along the LV wall (seeded, so it never changes).
  const ig = $('[data-ig]', scan);
  if (ig) {
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const NS = 'http://www.w3.org/2000/svg';
    const cx = 236, cy = 118, rx = 29, ry = 62, rot = (-10 * Math.PI) / 180;
    for (let i = 0; i < 120; i++) {
      const t = rnd() * Math.PI * 2;
      const inside = rnd() < 0.35;
      const k = inside ? rnd() * 0.85 : 0.85 + rnd() * 0.35;
      const x0 = Math.cos(t) * rx * k, y0 = Math.sin(t) * ry * k;
      const x = cx + x0 * Math.cos(rot) - y0 * Math.sin(rot);
      const y = cy + x0 * Math.sin(rot) + y0 * Math.cos(rot);
      const r = document.createElementNS(NS, 'rect');
      const s = 2 + rnd() * 2.5;
      r.setAttribute('x', (x - s / 2).toFixed(1)); r.setAttribute('y', (y - s / 2).toFixed(1));
      r.setAttribute('width', s.toFixed(1)); r.setAttribute('height', s.toFixed(1));
      const hot = !inside && rnd() < 0.6;
      r.setAttribute('fill', hot ? '#F6C9A0' : '#E38D73');
      r.setAttribute('opacity', (0.45 + rnd() * 0.5).toFixed(2));
      ig.append(r);
    }
  }

  if (!reducedMotion) {
    scan.classList.add('will-draw');
    onceVisible([scan], () => requestAnimationFrame(() => scan.classList.add('is-drawn')));
    // the heartbeat only runs while the picture is on screen and the tab is visible
    let onScreen = false;
    const sync = () => scan.classList.toggle('is-playing', onScreen && !document.hidden);
    new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; sync(); }).observe(scan);
    document.addEventListener('visibilitychange', sync);
  }
}

/* ---------- in-page navigation shows where you are ---------- */
const navLinks = $$('.case-nav a[href^="#"]');
if (navLinks.length && 'IntersectionObserver' in window) {
  const byId = new Map(navLinks.map((a) => [a.getAttribute('href').slice(1), a]));
  const visible = new Set();
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) e.isIntersecting ? visible.add(e.target.id) : visible.delete(e.target.id);
    const first = [...byId.keys()].find((id) => visible.has(id));
    navLinks.forEach((a) => a.removeAttribute('aria-current'));
    const link = first && byId.get(first);
    if (link) {
      link.setAttribute('aria-current', 'true');
      const nav = link.closest('ul');
      const l = link.offsetLeft - nav.clientWidth / 2 + link.clientWidth / 2;
      nav.scrollTo({ left: l, behavior: reducedMotion ? 'auto' : 'smooth' });
    }
  }, { rootMargin: '-45% 0px -50% 0px' });
  byId.forEach((_, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
}

/* ---------- lightbox for screenshots and figures ---------- */
const box = $('#lightbox');
const triggers = $$('[data-full]');
if (box && triggers.length && typeof box.showModal === 'function') {
  const img = $('.lightbox__fig img', box);
  const capEl = $('[data-lb-cap]', box);
  const countEl = $('[data-lb-count]', box);
  const prev = $('[data-lb-prev]', box);
  const next = $('[data-lb-next]', box);
  let i = 0;

  const show = (k) => {
    i = (k + triggers.length) % triggers.length;
    const t = triggers[i];
    const thumb = $('img', t);
    img.src = t.dataset.full;
    img.alt = thumb ? thumb.alt : '';
    img.classList.toggle('is-phone', t.dataset.kind === 'phone');
    capEl.textContent = t.dataset.cap || (thumb ? thumb.alt : '');
    countEl.textContent = `${i + 1} of ${triggers.length}`;
  };
  triggers.forEach((t, k) => t.addEventListener('click', (ev) => { ev.preventDefault(); show(k); box.showModal(); }));
  prev.addEventListener('click', () => show(i - 1));
  next.addEventListener('click', () => show(i + 1));
  box.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(i - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); show(i + 1); }
  });
  box.addEventListener('close', () => { img.removeAttribute('src'); });

  // Light dismiss: closedby="any" in the HTML; this covers browsers without it.
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    box.addEventListener('click', (event) => {
      if (event.target !== box) return;
      const r = box.getBoundingClientRect();
      const inside = r.top <= event.clientY && event.clientY <= r.top + r.height && r.left <= event.clientX && event.clientX <= r.left + r.width;
      if (!inside) box.close();
    });
  }
}

/* ---------- screen recordings and the synthetic echo: play while on screen ---------- */
{
  const videos = $$('video[data-autoplay]');
  const pauseBtn = $('[data-reels-pause]');
  let userPaused = reducedMotion;
  if (reducedMotion) videos.forEach((v) => { v.controls = true; });
  if (pauseBtn && reducedMotion) pauseBtn.hidden = true;
  const onScreen = new Set();
  const sync = () => videos.forEach((v) => {
    if (!userPaused && onScreen.has(v)) { v.preload = 'auto'; v.play().catch(() => { /* the poster stays */ }); } else v.pause();
  });
  if (videos.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) { if (e.isIntersecting) onScreen.add(e.target); else onScreen.delete(e.target); }
      sync();
    }, { threshold: 0.25 });
    videos.forEach((v) => io.observe(v));
  }
  pauseBtn?.addEventListener('click', () => {
    userPaused = !userPaused;
    pauseBtn.textContent = userPaused ? 'Play videos' : 'Pause videos';
    sync();
  });

  // Grad-CAM frame by frame: steps through the frames while visible (stays on frame 0 with reduced motion)
  const flip = $('[data-echo-flip]');
  if (flip && !reducedMotion) {
    const frames = flip.dataset.frames.split(',');
    const label = $('[data-echo-flip-label]');
    let f = 0, visible = false;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(flip);
    setInterval(() => {
      if (!visible || document.hidden) return;
      f = (f + 1) % frames.length;
      flip.style.setProperty('--f', f);
      if (label) label.textContent = frames[f];
    }, 700);
  }
}
