/* =====================================================================
   tour.js · a guided tour of about a minute. It only starts when the
   visitor asks for it, stops if they scroll, and closes with Esc.
   ===================================================================== */

const STOPS = [
  { sel: '#top', ms: 7000, text: 'This is my desk by the window in Munger. Click the objects on it, or use the buttons under the scene.' },
  { sel: '#echoai', ms: 8000, text: 'EchoAI: explainable deep learning for heart ultrasound. CAMUS test Dice 0.9406. Open its case study for the full story.' },
  { sel: '#apnago', ms: 7000, text: 'ApnaGo: a full-stack bus app with a React Native passenger app, a Node.js API and an admin console.' },
  { sel: '#resume-agent', ms: 7000, text: 'My main project: an agent that reads a résumé and a job description, then writes personalised interview questions.' },
  { sel: '#breast-cancer', ms: 6000, text: 'An ML study on the WDBC dataset: 13 algorithms compared. SVM reached 98% accuracy and 100% precision.' },
  { sel: '#mushibat', ms: 5000, text: 'Mushibat Healthcare: hospital booking with emergency or normal appointments and a digital token.' },
  { sel: '#wohlig', ms: 8000, text: 'Two months as a Generative AI intern at Wohlig: RAG, agents, prompt engineering and six Google Cloud badges.' },
  { sel: '#journey', ms: 6000, text: 'The route so far: Munger for college, Mumbai twice for work, and Bhagalpur for research.' },
  { sel: '#resume', ms: 5000, text: 'The résumé notebook. Turn its pages with the buttons, the arrow keys or a swipe.' },
  { sel: '#game', ms: 4000, text: 'Token Rush, a small game inspired by Mushibat Healthcare. Emergencies first!' },
  { sel: '#contact', ms: 5000, text: 'And the contact desk. Email is the quickest way to reach me. Thanks for visiting.' },
];
const TOTAL = STOPS.reduce((n, s) => n + s.ms, 0);

export function initTour({ reducedMotion }) {
  const box = document.getElementById('tour');
  const cap = document.getElementById('tour-cap');
  const stepEl = document.getElementById('tour-step');
  const bar = document.getElementById('tour-bar');
  const playBtn = document.getElementById('tour-play');
  const prevBtn = document.getElementById('tour-prev');
  const nextBtn = document.getElementById('tour-next');
  const closeBtn = document.getElementById('tour-close');

  let active = false, playing = false, i = 0, elapsed = 0, last = 0, raf = 0;
  let opener = null, programmaticUntil = 0, focused = null;

  const before = (k) => STOPS.slice(0, k).reduce((n, s) => n + s.ms, 0);

  function show(k) {
    i = Math.max(0, Math.min(STOPS.length - 1, k));
    elapsed = 0;
    const stop = STOPS[i];
    const target = document.querySelector(stop.sel);
    focused?.classList.remove('tour-focus');
    focused = target;
    target?.classList.add('tour-focus');
    programmaticUntil = performance.now() + 1200;
    target?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
    stepEl.textContent = `Stop ${i + 1} of ${STOPS.length}`;
    cap.textContent = stop.text;
    prevBtn.disabled = i === 0;
    paint();
  }
  function paint() {
    bar.style.width = `${((before(i) + elapsed) / TOTAL) * 100}%`;
  }
  function setPlaying(on) {
    playing = on;
    playBtn.querySelector('use').setAttribute('href', on ? '#i-pause' : '#i-play');
    playBtn.querySelector('span').textContent = on ? 'Pause' : 'Play';
    cancelAnimationFrame(raf);
    if (on) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }
  function tick(now) {
    if (!playing) return;
    elapsed += now - last; last = now;
    if (elapsed >= STOPS[i].ms) {
      if (i === STOPS.length - 1) { elapsed = STOPS[i].ms; paint(); setPlaying(false); cap.textContent = STOPS[i].text + ' (End of the tour.)'; return; }
      show(i + 1);
    }
    paint();
    raf = requestAnimationFrame(tick);
  }

  function start(fromEl) {
    opener = fromEl || document.activeElement;
    active = true;
    box.hidden = false;
    show(0);
    setPlaying(true);
    playBtn.focus({ preventScroll: true });
  }
  function close() {
    if (!active) return;
    active = false;
    setPlaying(false);
    focused?.classList.remove('tour-focus');
    box.hidden = true;
    if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
  }

  playBtn.addEventListener('click', () => {
    if (!playing && i === STOPS.length - 1 && elapsed >= STOPS[i].ms) { show(0); }
    setPlaying(!playing);
  });
  prevBtn.addEventListener('click', () => show(i - 1));
  nextBtn.addEventListener('click', () => { if (i === STOPS.length - 1) close(); else show(i + 1); });
  closeBtn.addEventListener('click', close);

  document.addEventListener('keydown', (e) => {
    if (!active) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    const scrollKeys = ['PageDown', 'PageUp', 'Home', 'End', 'ArrowDown', 'ArrowUp', ' '];
    if (scrollKeys.includes(e.key) && !box.contains(e.target)) close();
  });
  // The visitor scrolling by themselves ends the tour.
  const userScroll = (e) => { if (active && !box.contains(e.target) && performance.now() > programmaticUntil) close(); };
  window.addEventListener('wheel', userScroll, { passive: true });
  window.addEventListener('touchmove', userScroll, { passive: true });

  for (const b of document.querySelectorAll('[data-tour-start]')) b.addEventListener('click', () => start(b));
  return { start, close };
}
