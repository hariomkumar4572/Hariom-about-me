/* =====================================================================
   desk.js · the contact desk. The photo, the card and the stamps can be
   dragged with a mouse, a finger or a pen. The photo and the card can
   also be moved with the arrow keys. Stamps are ordinary links: a quick
   tap opens them, a drag only moves them.
   ===================================================================== */

export function initDesk(desk) {
  const items = [...desk.querySelectorAll('[data-drag]')];
  let z = 10;

  for (const item of items) {
    const pos = { x: 0, y: 0 };
    let start = null, dragged = false;

    const apply = () => {
      item.style.setProperty('--dx', `${pos.x}px`);
      item.style.setProperty('--dy', `${pos.y}px`);
    };
    const keepInside = () => {
      const d = desk.getBoundingClientRect();
      const r = item.getBoundingClientRect();
      const pad = 6;
      if (r.left < d.left + pad) pos.x += d.left + pad - r.left;
      if (r.right > d.right - pad) pos.x -= r.right - (d.right - pad);
      if (r.top < d.top + pad) pos.y += d.top + pad - r.top;
      if (r.bottom > d.bottom - pad) pos.y -= r.bottom - (d.bottom - pad);
    };

    item.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      start = { px: e.clientX, py: e.clientY, x: pos.x, y: pos.y };
      dragged = false;
      item.setPointerCapture(e.pointerId);
      item.style.zIndex = String(++z);
    });
    item.addEventListener('pointermove', (e) => {
      if (!start) return;
      const dx = e.clientX - start.px, dy = e.clientY - start.py;
      if (!dragged && Math.hypot(dx, dy) < 6) return;
      dragged = true;
      item.classList.add('is-dragging');
      pos.x = start.x + dx; pos.y = start.y + dy;
      apply();
      keepInside(); apply();
    });
    const end = () => { start = null; item.classList.remove('is-dragging'); };
    item.addEventListener('pointerup', end);
    item.addEventListener('pointercancel', end);
    // a drag must not open a stamp's link
    item.addEventListener('click', (e) => { if (dragged) { e.preventDefault(); dragged = false; } });
    item.addEventListener('dragstart', (e) => e.preventDefault());

    if (item.tagName !== 'A') {
      item.addEventListener('keydown', (e) => {
        const stepPx = e.shiftKey ? 40 : 12;
        const moves = { ArrowLeft: [-stepPx, 0], ArrowRight: [stepPx, 0], ArrowUp: [0, -stepPx], ArrowDown: [0, stepPx] };
        const m = moves[e.key];
        if (!m) return;
        e.preventDefault();
        item.style.zIndex = String(++z);
        pos.x += m[0]; pos.y += m[1];
        apply(); keepInside(); apply();
      });
    }

    new ResizeObserver(() => { keepInside(); apply(); }).observe(desk);
  }
}
