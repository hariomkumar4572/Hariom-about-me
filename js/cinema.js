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
   Project chapters: a slider of scenes. Swipe, the arrows, the step names
   or the arrow keys move between them; the page scrolls past freely.
   Each scene's effect (wipe, flipbook, pipeline, reel, count-up) runs when
   it comes up. Without JS the scenes simply stack.
   --------------------------------------------------------------------- */
export function initChapters({ reducedMotion }) {
  $$('[data-chapter]').forEach((el) => setupChapter(el, reducedMotion));
}

function setupChapter(el, reducedMotion) {
  const track = $('.chapter__steps', el);
  const steps = $$('.ch-step', el);
  const n = steps.length;
  const railList = $('.chapter__rail', el);
  const rail = $$('.chapter__rail button', el);
  const prevBtn = $('[data-prev]', el);
  const nextBtn = $('[data-next]', el);
  const pauseBtn = $('[data-pause]', el);
  const videos = $$('video', el);
  let current = -1, near = false, userPaused = reducedMotion;
  const counted = new WeakSet();
  // the track can take focus, so the arrow keys move between scenes
  track.tabIndex = 0;
  track.setAttribute('aria-label', `${railList?.getAttribute('aria-label') || 'Scenes'}: use the arrow keys`);

  // videos: never autoplay with reduced motion (controls instead); otherwise only the showing scene's video plays
  if (reducedMotion) videos.forEach((v) => { v.controls = true; v.removeAttribute('data-autoplay'); });
  function playIf(v, on) {
    if (!on || userPaused || !v.hasAttribute('data-autoplay')) { v.pause(); return; }
    if (v.preload === 'none') v.preload = 'auto';
    v.play().catch(() => { /* autoplay blocked: the poster stays */ });
  }
  const syncVideos = () => videos.forEach((v) => playIf(v, near && v.closest('.ch-step') === steps[current]));
  pauseBtn?.addEventListener('click', () => {
    userPaused = !userPaused;
    pauseBtn.textContent = userPaused ? 'Play videos' : 'Pause videos';
    syncVideos();
  });
  new IntersectionObserver(([e]) => { near = e.isIntersecting; syncVideos(); }, { rootMargin: '100px 0px' }).observe(el);

  // phones: the track takes the height of the scene on show, so short scenes leave no gap
  const narrow = matchMedia('(max-width: 899px)');
  const fitHeight = () => { track.style.height = narrow.matches && steps[current] ? `${steps[current].offsetHeight}px` : ''; };
  narrow.addEventListener('change', fitHeight);
  const stepSizes = new ResizeObserver(fitHeight);
  steps.forEach((st) => stepSizes.observe(st));

  // moving between scenes
  const go = (k) => {
    k = Math.max(0, Math.min(n - 1, k));
    track.scrollTo({ left: k * track.clientWidth, behavior: reducedMotion ? 'auto' : 'smooth' });
  };
  // after a button press on a phone, bring the top of the scene back on screen if it scrolled away
  const goFromButton = (k) => {
    go(k);
    if (narrow.matches && track.getBoundingClientRect().top < 0) track.scrollIntoView({ block: 'start', behavior: reducedMotion ? 'auto' : 'smooth' });
  };
  rail.forEach((b) => b.addEventListener('click', () => goFromButton(Number(b.dataset.go))));
  prevBtn?.addEventListener('click', () => goFromButton(current - 1));
  nextBtn?.addEventListener('click', () => goFromButton(current + 1));
  // focus on the track itself: arrow keys step one scene (links inside keep their normal keys)
  track.addEventListener('keydown', (e) => {
    if (e.target !== track) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); go(current + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(current - 1); }
  });
  let raf = 0, settle = 0;
  track.addEventListener('scroll', () => {
    if (!raf) raf = requestAnimationFrame(() => { raf = 0; setStep(Math.round(track.scrollLeft / Math.max(1, track.clientWidth))); });
    // change the height only once the slide has come to rest, so the snap is not disturbed mid-move
    clearTimeout(settle); settle = setTimeout(fitHeight, 180);
  }, { passive: true });
  // keep the same scene in view when the width changes
  new ResizeObserver(() => { if (current > 0) track.scrollTo({ left: current * track.clientWidth, behavior: 'auto' }); }).observe(track);

  // scene effects
  const wipe = $('[data-wipe]', el);
  const flip = $('[data-flip]', el);
  const flipFrames = flip ? flip.dataset.frames.split(',') : [];
  const flipLabel = flip && $('[data-flip-label]', flip);
  const flow = $('[data-flow]', el);
  const flowItems = flow ? $$('li', flow) : [];
  const reel = $('[data-reel]', el);
  const reelImgs = reel ? $$('img', reel) : [];
  if (reel) reel.dataset.ready = '';
  let loop = 0, lights = [];

  function runEffects(step) {
    clearInterval(loop); loop = 0;
    lights.forEach(clearTimeout); lights = [];
    if (wipe) wipe.style.setProperty('--wipe', reducedMotion || step.contains(wipe) ? 1 : 0);
    if (flow) {
      const on = reducedMotion || step.contains(flow);
      flow.style.setProperty('--fill', on ? 1 : 0);
      flowItems.forEach((li, j) => {
        li.classList.remove('is-lit');
        if (on) lights.push(setTimeout(() => li.classList.add('is-lit'), reducedMotion ? 0 : 250 + j * 380));
      });
    }
    if (reducedMotion) return;
    const cycle = (fn, ms) => { loop = setInterval(() => { if (near && !document.hidden) fn(); }, ms); };
    if (flip && step.contains(flip)) {
      let f = 0;
      cycle(() => { f = (f + 1) % flipFrames.length; flip.style.setProperty('--f', f); if (flipLabel) flipLabel.textContent = flipFrames[f]; }, 700);
    }
    if (reel && step.contains(reel)) {
      let r = 0;
      cycle(() => { r = (r + 1) % reelImgs.length; reelImgs.forEach((img, j) => img.classList.toggle('is-on', j === r)); }, 1800);
    }
  }

  function setStep(k) {
    k = Math.max(0, Math.min(n - 1, k));
    if (k === current) return;
    current = k;
    steps.forEach((s, j) => s.classList.toggle('is-on', j === k));
    rail.forEach((b, j) => { if (j === k) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    if (prevBtn) prevBtn.disabled = k === 0;
    if (nextBtn) nextBtn.disabled = k === n - 1;
    el.style.setProperty('--p', n > 1 ? (k / (n - 1)).toFixed(3) : 1);
    // keep the current step name visible when the names scroll sideways (phones)
    const b = rail[k];
    if (b && railList && railList.scrollWidth > railList.clientWidth) {
      railList.scrollTo({ left: b.offsetLeft - (railList.clientWidth - b.offsetWidth) / 2, behavior: reducedMotion ? 'auto' : 'smooth' });
    }
    const counters = $$('[data-count]', steps[k]);
    if (counters.length && !counted.has(steps[k])) { counted.add(steps[k]); countUp(counters, reducedMotion); }
    runEffects(steps[k]);
    syncVideos();
  }
  setStep(0);
  fitHeight();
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
