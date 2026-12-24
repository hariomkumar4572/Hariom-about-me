/* =====================================================================
   journey.js · a route through the stops that draws itself on scroll.
   The path is rebuilt from the real positions of the stop dots, so it
   always passes through them, on any screen width.
   ===================================================================== */

export function initJourney(route, { reducedMotion }) {
  const svg = route.querySelector('#route-svg');
  const ghost = svg.querySelector('.route__ghost');
  const line = svg.querySelector('.route__line');
  const stops = [...route.querySelectorAll('.stop')];
  const dots = stops.map((s) => s.querySelector('.stop__dot'));
  let length = 0, marks = [];

  function build() {
    const box = route.getBoundingClientRect();
    svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    const pts = dots.map((d) => {
      const r = d.getBoundingClientRect();
      return [r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top];
    });
    const narrow = box.width < 800;
    // start a little above the first stop and end a little below the last
    const first = [pts[0][0], Math.max(0, pts[0][1] - 60)];
    const last = [pts.at(-1)[0], pts.at(-1)[1] + 60];
    const all = [first, ...pts, last];
    let d = `M${all[0][0]},${all[0][1]}`;
    for (let i = 1; i < all.length; i++) {
      const [x0, y0] = all[i - 1], [x1, y1] = all[i];
      // straight lead-in and lead-out; a wide meander between the stops
      const edge = i === 1 || i === all.length - 1;
      const swing = edge ? 0 : (narrow ? 26 : 150) * (i % 2 ? 1 : -1);
      const midY = (y0 + y1) / 2;
      d += ` C${x0 + swing},${midY} ${x1 - swing},${midY} ${x1},${y1}`;
    }
    ghost.setAttribute('d', d);
    line.setAttribute('d', d);
    length = line.getTotalLength();
    line.style.strokeDasharray = `${length} ${length}`;
    // how far along the path each stop sits
    marks = pts.map(([x, y]) => {
      let lo = 0, hi = length;
      for (let k = 0; k < 18; k++) {
        const mid = (lo + hi) / 2;
        if (line.getPointAtLength(mid).y < y) lo = mid; else hi = mid;
      }
      return lo;
    });
    update();
  }

  function update() {
    if (!length) return;
    let drawn;
    if (reducedMotion) drawn = length;
    else {
      const r = route.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = (vh * 0.72 - r.top) / r.height;
      drawn = Math.max(0, Math.min(1, p)) * length;
    }
    line.style.strokeDashoffset = String(length - drawn);
    stops.forEach((s, i) => s.classList.toggle('is-reached', drawn >= marks[i] - 4));
  }

  let ticking = false;
  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { ticking = false; update(); });
  }, { passive: true });

  let rt;
  new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(build, 100); }).observe(route);
  document.fonts?.ready.then(build);
  build();
}
