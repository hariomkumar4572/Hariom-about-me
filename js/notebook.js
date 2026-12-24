/* =====================================================================
   notebook.js · the résumé as a notebook with real page turns.
   Without JavaScript the same pages are simply stacked (see index.html).
   ===================================================================== */

export function initNotebook(root, { reducedMotion }) {
  const sources = [...root.querySelectorAll('.nb-source .nb-page')];
  if (!sources.length) return null;
  const titles = sources.map((p) => p.dataset.title);
  const total = sources.length;

  // ----- build the book -----
  const book = el('div', 'book');
  const left = el('div', 'book__page book__page--left');
  const right = el('div', 'book__page book__page--right');
  const rings = el('div', 'book__rings');
  book.append(left, right, rings);

  const bar = el('div', 'nb-bar');
  const prev = button('btn btn--line btn--small', 'Previous page');
  const next = button('btn btn--line btn--small', 'Next page');
  prev.innerHTML = '<span aria-hidden="true">←</span> Previous';
  next.innerHTML = 'Next <span aria-hidden="true">→</span>';
  prev.setAttribute('aria-label', 'Previous page');
  next.setAttribute('aria-label', 'Next page');
  const pos = el('p', 'nb-bar__pos');
  pos.setAttribute('aria-live', 'polite');
  bar.append(prev, pos, next);

  const tabs = el('div', 'nb-tabs');
  tabs.setAttribute('role', 'group');
  tabs.setAttribute('aria-label', 'Jump to a page');
  const tabButtons = titles.map((t, i) => {
    const b = button('nb-tab', t);
    b.textContent = t;
    b.addEventListener('click', () => go(i));
    tabs.append(b);
    return b;
  });

  root.append(book);
  root.after(bar);
  bar.after(tabs);
  root.classList.add('is-ready');

  let single = false;
  let index = 0; // first visible page
  let busy = false;

  const step = () => (single ? 1 : 2);
  const clamp = (i) => (single ? Math.max(0, Math.min(total - 1, i)) : Math.max(0, Math.min(total - (total % 2 ? 1 : 2), i - (i % 2))));

  function pageNode(i) {
    if (i < 0 || i >= total) return el('div', 'leaf-blank');
    const p = sources[i].cloneNode(true);
    p.setAttribute('aria-label', `${titles[i]}, page ${i + 1} of ${total}`);
    const folio = el('span', 'book__folio');
    folio.textContent = String(i + 1);
    folio.setAttribute('aria-hidden', 'true');
    p.append(folio);
    return p;
  }
  function fill(slot, i) { slot.replaceChildren(pageNode(i)); }

  function render() {
    book.classList.toggle('is-single', single);
    if (single) {
      right.hidden = true;
      book.style.setProperty('--nb-h', `${Math.max(heights[index] || 0, 420)}px`);
      fill(left, index);
      pos.textContent = `${titles[index]} · page ${index + 1} of ${total}`;
    } else {
      right.hidden = false;
      fill(left, index);
      fill(right, index + 1);
      const second = index + 1 < total ? `–${index + 2}` : '';
      pos.textContent = `${titles[index]}${index + 1 < total ? ' and ' + titles[index + 1] : ''} · pages ${index + 1}${second} of ${total}`;
    }
    prev.disabled = index === 0;
    next.disabled = index + step() >= total;
    tabButtons.forEach((b, i) => b.setAttribute('aria-current', String(i === index || (!single && i === index + 1))));
  }

  // ----- measure so every page fits without inner scrolling -----
  let heights = [];
  function measure() {
    single = root.clientWidth < 760;
    const pageWidth = single ? Math.min(root.clientWidth, 520) : Math.min(root.clientWidth, 1120) / 2;
    const probe = el('div', 'book__page');
    probe.style.cssText = `position:absolute;visibility:hidden;left:-9999px;top:0;width:${pageWidth}px;height:auto`;
    document.body.append(probe);
    heights = [];
    for (let i = 0; i < total; i++) {
      probe.replaceChildren(pageNode(i));
      heights.push(Math.ceil(probe.firstChild.scrollHeight + 36));
    }
    probe.remove();
    // A spread keeps one height for every page; a single phone page fits its own text.
    if (!single) book.style.setProperty('--nb-h', `${Math.max(...heights)}px`);
    index = clamp(index);
    render();
  }

  // ----- turning -----
  function turn(dir) {
    const target = index + dir * step();
    if (busy || target < 0 || target >= total) return;
    if (reducedMotion) { index = target; render(); return; }
    busy = true;

    const leaf = el('div', 'leaf');
    const front = el('div', 'leaf-face leaf-face--front');
    const back = el('div', 'leaf-face leaf-face--back');
    leaf.append(front, back);
    const half = single ? '100%' : '50%';
    leaf.style.width = half;

    let from, to, origin;
    if (single) {
      leaf.style.left = '0';
      origin = 'left center';
      if (dir > 0) { front.append(pageNode(index)); back.append(el('div', 'leaf-blank')); fill(left, target); from = 0; to = -180; }
      else { front.append(pageNode(target)); back.append(el('div', 'leaf-blank')); from = -180; to = 0; }
    } else if (dir > 0) {
      leaf.style.left = '50%';
      origin = 'left center';
      front.append(pageNode(index + 1));
      back.append(pageNode(target));
      fill(right, target + 1);
      from = 0; to = -180;
    } else {
      leaf.style.left = '0';
      origin = 'right center';
      front.append(pageNode(index));
      back.append(pageNode(target + 1));
      fill(left, target);
      from = 0; to = 180;
    }
    leaf.style.transformOrigin = origin;
    book.append(leaf);

    const anim = leaf.animate(
      [
        { transform: `rotateY(${from}deg)` },
        { transform: `rotateY(${(from + to) / 2}deg) translateZ(30px)`, offset: 0.5 },
        { transform: `rotateY(${to}deg)` },
      ],
      { duration: 720, easing: 'cubic-bezier(.45,.05,.3,1)' }
    );
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      index = target;
      render();
      leaf.remove();
      busy = false;
    };
    anim.onfinish = anim.oncancel = finish;
    setTimeout(finish, 1100); // never leave the book stuck if a slow device drops the finish event
  }

  function go(i) {
    const target = clamp(i);
    if (target === index || busy) return;
    const dir = target > index ? 1 : -1;
    if (Math.abs(target - index) === step()) { turn(dir); return; }
    index = target;
    render();
  }

  prev.addEventListener('click', () => turn(-1));
  next.addEventListener('click', () => turn(1));

  // Arrow keys while the notebook or its controls have focus
  for (const zone of [root, bar, tabs]) {
    zone.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); turn(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); turn(-1); }
    });
  }
  root.setAttribute('tabindex', '0');

  // Swipe (touch or pen); vertical drags still scroll the page
  let sx = null, sy = 0;
  book.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') { sx = e.clientX; sy = e.clientY; } });
  book.addEventListener('pointerup', (e) => {
    if (sx === null) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    sx = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) turn(dx < 0 ? 1 : -1);
  });
  book.addEventListener('pointercancel', () => { sx = null; });
  book.style.touchAction = 'pan-y';

  let rt;
  const ro = new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(measure, 120); });
  ro.observe(root);
  document.fonts?.ready.then(measure);
  measure();

  return { go, focus: () => root.focus({ preventScroll: true }) };
}

function el(tag, cls) { const n = document.createElement(tag); if (cls) n.className = cls; return n; }
function button(cls, name) { const b = el('button', cls); b.type = 'button'; b.setAttribute('aria-label', name); return b; }
