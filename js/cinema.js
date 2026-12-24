/* =====================================================================
   cinema.js · the cinematic layer. Intro, split headings, the hero's
   scroll link to the 3D camera, and the scroll-driven project chapters.
   All of it is optional: the page works and reads the same without it.
   ===================================================================== */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/* ---------------------------------------------------------------------
   Intro: about four seconds, once per visit. Skip with the button, Esc,
   or by scrolling. Resolves when the film starts to fade into the page.
   --------------------------------------------------------------------- */
export function runIntro() {
  const root = document.documentElement;
  if (!root.classList.contains('intro-pending')) return Promise.resolve(false);

  const intro = document.createElement('div');
  intro.className = 'intro';
  const name = 'Hariom Kumar Ray';
  let i = 0;
  const letters = [...name].map((ch) => ch === ' '
    ? '<span class="l"><span>&nbsp;</span></span>'
    : `<span class="l"><span style="--i:${i++}">${ch}</span></span>`).join('');
  intro.innerHTML = `
    <canvas class="intro__fx" aria-hidden="true"></canvas>
    <div class="intro__bars" aria-hidden="true"><i></i><i></i></div>
    <span class="intro__flare" aria-hidden="true"></span>
    <div class="intro__titles" aria-hidden="true">
      <p class="intro__kicker">GEC Munger · CSE (AI) · Bihar</p>
      <p class="intro__name">${letters}</p>
      <span class="intro__rule"></span>
      <p class="intro__role">I build practical AI.</p>
    </div>
    <button class="intro__skip" type="button">Skip intro <kbd>Esc</kbd></button>`;
  document.body.append(intro);

  // keep the page out of reach while the film covers it
  const behind = $$('body > :not(.intro)');
  behind.forEach((el) => { el.inert = true; });
  try { sessionStorage.setItem('introSeen', '1'); } catch { /* private mode */ }

  const fx = startParticles($('.intro__fx', intro));
  const skipBtn = $('.intro__skip', intro);

  return new Promise((resolve) => {
    let done = false, timer;
    const leave = (quick) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      removeEventListener('keydown', onKey);
      removeEventListener('wheel', onScrollIntent);
      removeEventListener('touchmove', onScrollIntent);
      intro.classList.toggle('is-quick', !!quick);
      intro.classList.add('is-leaving');
      behind.forEach((el) => { el.inert = false; });
      root.classList.remove('intro-pending');
      root.classList.add('hero-enter');
      resolve(true);
      setTimeout(() => { fx.stop(); intro.remove(); }, quick ? 600 : 1300);
    };
    const onKey = (e) => { if (e.key === 'Escape') leave(true); };
    const onScrollIntent = () => leave(true);
    skipBtn.addEventListener('click', () => leave(true));
    addEventListener('keydown', onKey);
    addEventListener('wheel', onScrollIntent, { passive: true });
    addEventListener('touchmove', onScrollIntent, { passive: true });

    // wait (briefly) for the display font so the name does not jump mid-animation
    const fontReady = document.fonts?.load ? document.fonts.load('600 64px Fraunces') : Promise.resolve();
    Promise.race([fontReady, new Promise((r) => setTimeout(r, 700))]).then(() => {
      if (done) return;
      intro.classList.add('is-playing');
      timer = setTimeout(() => leave(false), 3700);
    });
  });
}

/* Dust and soft bokeh drifting through the beam. Canvas 2D at reduced resolution (the dots are soft),
   one pre-drawn sprite per dot size class, and it stops with the intro. The beam itself is CSS. */
function startParticles(canvas) {
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0, raf = 0, running = true;
  const scale = Math.min(1, (devicePixelRatio || 1)) * 0.75;
  const resize = () => {
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = Math.round(w * scale); canvas.height = Math.round(h * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
  };
  resize();
  addEventListener('resize', resize);
  // one soft disc, drawn once, reused for every dot at any size
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 64;
  const sg = sprite.getContext('2d');
  const grad = sg.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,222,165,1)'); grad.addColorStop(0.35, 'rgba(255,214,150,.45)'); grad.addColorStop(1, 'rgba(255,214,150,0)');
  sg.fillStyle = grad; sg.fillRect(0, 0, 64, 64);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const parts = Array.from({ length: 90 }, () => {
    const z = rnd(); // depth: 0 far, 1 near
    return { x: rnd(), y: rnd(), z, r: 1.5 + z * z * 12, vx: (rnd() - 0.5) * 0.004, vy: -(0.006 + z * 0.02), tw: rnd() * 6.28 };
  });
  const t0 = performance.now();
  let last = t0;
  const frame = (now) => {
    if (!running) return;
    const t = (now - t0) / 1000, dt = Math.min(0.05, (now - last) / 1000); last = now;
    ctx.clearRect(0, 0, w, h);
    const fade = Math.min(1, t / 0.8);
    for (const p of parts) {
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.y < -0.05) { p.y = 1.05; p.x = rnd(); }
      ctx.globalAlpha = (0.2 + 0.5 * p.z) * (0.6 + 0.4 * Math.sin(t * 1.3 + p.tw)) * fade * (p.r > 7 ? 0.45 : 1);
      ctx.drawImage(sprite, p.x * w - p.r, p.y * h - p.r, p.r * 2, p.r * 2);
    }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return { stop() { running = false; cancelAnimationFrame(raf); removeEventListener('resize', resize); } };
}

/* ---------------------------------------------------------------------
   Split section titles into letters for the masked rise. The original
   text stays in an sr-only copy; the letters are hidden from assistive tech.
   --------------------------------------------------------------------- */
export function splitHeadings(selector = '.section > .wrap > .section__head h2') {
  for (const h of $$(selector)) {
    if (h.dataset.split) continue;
    h.dataset.split = '1';
    const text = h.textContent.trim();
    let i = 0;
    const spans = [...text].map((ch) => ch === ' '
      ? '<span class="sp"></span>'
      : `<span class="l"><span style="--i:${i++}">${ch}</span></span>`).join('');
    h.innerHTML = `<span class="sr-only">${text}</span><span class="split" aria-hidden="true">${spans}</span>`;
  }
}

/* ---------------------------------------------------------------------
   Hero: report how far it has scrolled away (0..1), so the 3D camera can
   push in toward the window.
   --------------------------------------------------------------------- */
export function linkHeroScroll(getDesk) {
  const hero = $('#top');
  if (!hero) return;
  let raf = 0, active = true;
  const update = () => {
    raf = 0;
    const desk = getDesk();
    if (!desk?.setScroll) return;
    const r = hero.getBoundingClientRect();
    desk.setScroll(clamp(-r.top / Math.max(1, r.height)));
  };
  new IntersectionObserver(([e]) => { active = e.isIntersecting; if (active) update(); }).observe(hero);
  addEventListener('scroll', () => { if (active && !raf) raf = requestAnimationFrame(update); }, { passive: true });
  update();
}

/* ---------------------------------------------------------------------
   Project chapters. In scene mode (CSS decides: wide screen + motion) a
   sticky stage shows one step at a time; scroll position picks the step
   and drives the scrubbed effects. Otherwise the steps simply stack.
   --------------------------------------------------------------------- */
export function initChapters({ reducedMotion }) {
  const sceneQuery = matchMedia('(min-width: 900px) and (min-height: 600px) and (prefers-reduced-motion: no-preference)');
  const chapters = $$('[data-chapter]').map((el) => setupChapter(el, { reducedMotion, sceneQuery }));
  if (!chapters.length) return;

  let raf = 0;
  const tick = () => { raf = 0; for (const c of chapters) c.update(); };
  const request = () => { if (!raf) raf = requestAnimationFrame(tick); };
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', request);
  sceneQuery.addEventListener('change', () => { for (const c of chapters) c.reset(); request(); });
  tick();
}

function setupChapter(el, { reducedMotion, sceneQuery }) {
  const track = $('.chapter__track', el);
  const steps = $$('.ch-step', el);
  const rail = $$('.chapter__rail button', el);
  const n = steps.length;
  const videos = $$('video', el);
  const pauseBtn = $('[data-pause]', el);
  let current = -1, near = false, userPaused = reducedMotion, counted = new WeakSet();

  // videos: never autoplay with reduced motion (show controls instead); otherwise play the visible one
  if (reducedMotion) videos.forEach((v) => { v.controls = true; v.removeAttribute('data-autoplay'); });
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.target === el) { near = e.isIntersecting; if (near) syncVideos(); else videos.forEach((v) => v.pause()); continue; }
      // stacked mode: play a video while it is on screen
      if (!sceneQuery.matches) playIf(e.target, e.isIntersecting);
    }
  }, { rootMargin: '200px 0px' });
  io.observe(el);
  videos.forEach((v) => io.observe(v));

  function playIf(v, on) {
    if (!v.hasAttribute('data-autoplay') || userPaused) { v.pause(); return; }
    if (on) {
      if (v.preload === 'none') { v.preload = 'auto'; }
      v.play().catch(() => { /* autoplay blocked: the poster stays */ });
    } else v.pause();
  }

  pauseBtn?.addEventListener('click', () => {
    userPaused = !userPaused;
    pauseBtn.textContent = userPaused ? 'Play videos' : 'Pause videos';
    syncVideos();
  });

  function syncVideos() {
    videos.forEach((v) => {
      const inStep = v.closest('.ch-step');
      playIf(v, sceneQuery.matches ? near && inStep?.classList.contains('is-on') : isOnScreen(v));
    });
  }

  // rail and keyboard: jump to a step; focusing a link inside a step brings that step up
  const scrollToStep = (k) => {
    const top = track.getBoundingClientRect().top + scrollY;
    const span = track.offsetHeight - innerHeight;
    const y = top + span * ((k + 0.35) / n);
    scrollTo({ top: y, behavior: reducedMotion ? 'auto' : 'smooth' });
  };
  rail.forEach((b) => b.addEventListener('click', () => scrollToStep(Number(b.dataset.go))));
  el.addEventListener('focusin', (e) => {
    if (!sceneQuery.matches) return;
    const step = e.target.closest('.ch-step');
    if (step && !step.classList.contains('is-on')) scrollToStep(Number(step.dataset.step));
  });

  // scrubbed pieces inside steps
  const wipe = $('[data-wipe]', el);
  const flip = $('[data-flip]', el);
  const flipFrames = flip ? flip.dataset.frames.split(',') : [];
  const flipLabel = flip && $('[data-flip-label]', flip);
  const flow = $('[data-flow]', el);
  const flowItems = flow ? $$('li', flow) : [];
  const reel = $('[data-reel]', el);
  const reelImgs = reel ? $$('img', reel) : [];
  if (reel) reel.dataset.ready = '';

  function setStep(k) {
    if (k === current) return;
    current = k;
    steps.forEach((s, j) => {
      s.classList.toggle('is-on', j === k);
      s.classList.toggle('is-past', j < k);
    });
    rail.forEach((b, j) => { if (j === k) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    const counters = $$('[data-count]', steps[k]);
    if (counters.length && !counted.has(steps[k])) { counted.add(steps[k]); countUp(counters, reducedMotion); }
    syncVideos();
  }

  function scrub(k, local) {
    if (wipe) wipe.style.setProperty('--wipe', k === 1 ? clamp(local * 1.25 - 0.05).toFixed(3) : (k > 1 ? 1 : 0));
    if (flip) {
      const f = k === 2 ? Math.min(flipFrames.length - 1, Math.floor(local * flipFrames.length)) : (k > 2 ? flipFrames.length - 1 : 0);
      flip.style.setProperty('--f', f);
      if (flipLabel) flipLabel.textContent = flipFrames[f];
    }
    if (flow) {
      const fill = k === 3 ? clamp(local * 1.2) : (k > 3 ? 1 : 0);
      flow.style.setProperty('--fill', fill.toFixed(3));
      flowItems.forEach((li, j) => li.classList.toggle('is-lit', fill >= (j + 0.3) / flowItems.length));
    }
    if (reel) {
      const r = Math.min(reelImgs.length - 1, Math.floor(clamp(local) * reelImgs.length));
      reelImgs.forEach((img, j) => img.classList.toggle('is-on', j === r));
    }
  }

  function update() {
    if (!sceneQuery.matches) return;
    const r = track.getBoundingClientRect();
    const span = Math.max(1, r.height - innerHeight);
    const p = clamp(-r.top / span);
    const x = p * n;
    const k = Math.min(n - 1, Math.floor(x));
    el.style.setProperty('--p', p.toFixed(4));
    setStep(k);
    scrub(k, x - k);
  }

  function reset() {
    current = -1;
    steps.forEach((s) => s.classList.remove('is-on', 'is-past'));
    if (!sceneQuery.matches) {
      // stacked: everything is final and visible
      if (wipe) wipe.style.setProperty('--wipe', 1);
      if (flow) { flow.style.setProperty('--fill', 1); flowItems.forEach((li) => li.classList.add('is-lit')); }
      if (reel) reelImgs.forEach((img, j) => img.classList.toggle('is-on', j === 0));
      $$('[data-count]', el).forEach((d) => { d.textContent = Number(d.dataset.count).toFixed(Number(d.dataset.dec || 0)); });
      syncVideos();
    }
  }
  reset();

  // stacked mode: the flipbook and the admin reel still play, gently, while on screen
  if (!reducedMotion) {
    let timer = 0, f = 0, r = 0;
    const loop = () => {
      if (sceneQuery.matches) return;
      if (flip && isOnScreen(flip)) { f = (f + 1) % flipFrames.length; flip.style.setProperty('--f', f); if (flipLabel) flipLabel.textContent = flipFrames[f]; }
      if (reel && isOnScreen(reel)) { r = (r + 1) % reelImgs.length; reelImgs.forEach((img, j) => img.classList.toggle('is-on', j === r)); }
    };
    timer = setInterval(loop, 1100);
    void timer;
  }

  return { update, reset };
}

function isOnScreen(node) {
  const r = node.getBoundingClientRect();
  return r.bottom > 0 && r.top < innerHeight && r.width > 0;
}

/* count a metric up to its value (it is already in the HTML, so nothing is lost without JS) */
function countUp(nodes, reducedMotion) {
  if (reducedMotion) return;
  const t0 = performance.now(), dur = 1400;
  const targets = nodes.map((d) => ({ d, v: Number(d.dataset.count), dec: Number(d.dataset.dec || 0) }));
  const step = (now) => {
    const t = clamp((now - t0) / dur);
    const e = 1 - Math.pow(1 - t, 4);
    for (const { d, v, dec } of targets) d.textContent = (v * e).toFixed(dec);
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
