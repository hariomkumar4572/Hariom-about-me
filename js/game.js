/* =====================================================================
   game.js · Token Rush, inspired by Mushibat Healthcare.
   Patients arrive with tokens. Send each one to the right doctor before
   the waiting room fills. Emergencies go first. 3 lives.
   Mouse, touch and keyboard. Sound is off until the player turns it on.
   ===================================================================== */

const DEPTS = [
  { key: 'heart', name: 'Heart', color: '#D2583F' },
  { key: 'bone', name: 'Bones', color: '#7A6A5C' },
  { key: 'eye', name: 'Eyes', color: '#1E6B72' },
  { key: 'kid', name: 'Kids', color: '#7B4A73' },
];
const CAPACITY = 8;
const BEST_KEY = 'tokenRushBest';

export function initGame({ reducedMotion }) {
  const screen = document.getElementById('game-screen');
  const cv = document.getElementById('game-canvas');
  const g = cv.getContext('2d');
  const overlay = document.getElementById('game-overlay');
  const oTitle = document.getElementById('game-overlay-title');
  const oText = document.getElementById('game-overlay-text');
  const startBtn = document.getElementById('game-start');
  const pauseBtn = document.getElementById('game-pause');
  const restartBtn = document.getElementById('game-restart');
  const soundBtn = document.getElementById('game-sound');
  const live = document.getElementById('game-live');
  const hud = {
    score: document.getElementById('hud-score'), lives: document.getElementById('hud-lives'),
    level: document.getElementById('hud-level'), best: document.getElementById('hud-best'),
  };

  let best = 0;
  try { best = Number(localStorage.getItem(BEST_KEY)) || 0; } catch { /* storage may be blocked */ }
  hud.best.textContent = String(best);

  let W = 0, H = 0, L = null; // size and layout
  let s = fresh();
  s.mode = 'idle';

  function fresh() {
    return { mode: 'play', score: 0, lives: 3, level: 1, served: 0, streak: 0, patients: [], effects: [], flying: [], spawnT: 0.6, nextToken: 1, selected: null, manual: false, shake: 0, t: 0 };
  }

  /* ---------- difficulty ---------- */
  const doctors = () => (s.level >= 3 ? 4 : 3);
  const interval = () => Math.max(0.85, 2.5 - (s.level - 1) * 0.18);
  const emergencyChance = () => Math.min(0.32, 0.1 + 0.03 * (s.level - 1));
  const patience = () => Math.max(5, 10 - 0.5 * (s.level - 1));

  /* ---------- layout ---------- */
  function layout() {
    const r = screen.getBoundingClientRect();
    W = r.width; H = r.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const pad = Math.max(10, W * 0.03);
    const head = 34;
    const cols = W >= 560 ? 8 : 4, rows = CAPACITY / cols;
    const doorH = Math.max(86, H * 0.3);
    const roomTop = pad + head, roomBottom = H - doorH - pad * 1.4;
    const gap = Math.max(6, W * 0.012);
    const seatW = (W - pad * 2 - gap * (cols - 1)) / cols;
    const seatH = Math.min((roomBottom - roomTop - gap * (rows - 1)) / rows, seatW * 1.45);
    const seats = [];
    for (let i = 0; i < CAPACITY; i++) {
      const c = i % cols, rr = Math.floor(i / cols);
      seats.push({ x: pad + c * (seatW + gap), y: roomTop + rr * (seatH + gap), w: seatW, h: seatH });
    }
    const n = doctors();
    const dGap = Math.max(8, W * 0.02);
    const doorW = (W - pad * 2 - dGap * (n - 1)) / n;
    const doors = [];
    for (let i = 0; i < n; i++) doors.push({ x: pad + i * (doorW + dGap), y: H - doorH - pad * 0.6, w: doorW, h: doorH });
    L = { pad, head, seats, doors, seatW, seatH };
    draw();
  }

  /* ---------- drawing ---------- */
  function rr(x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
  function symbol(key, cx, cy, size, color) {
    g.save(); g.translate(cx, cy); g.fillStyle = color; g.strokeStyle = color; g.lineWidth = size * 0.12;
    const k = size / 2;
    if (key === 'heart') {
      g.beginPath();
      g.moveTo(0, k * 0.85);
      g.bezierCurveTo(-k * 1.25, -k * 0.05, -k * 0.6, -k * 1.05, 0, -k * 0.4);
      g.bezierCurveTo(k * 0.6, -k * 1.05, k * 1.25, -k * 0.05, 0, k * 0.85);
      g.fill();
    } else if (key === 'bone') {
      g.rotate(-0.6);
      rr(-k * 0.7, -k * 0.18, k * 1.4, k * 0.36, k * 0.1); g.fill();
      for (const [x, y] of [[-0.75, -0.25], [-0.75, 0.25], [0.75, -0.25], [0.75, 0.25]]) { g.beginPath(); g.arc(x * k, y * k, k * 0.28, 0, Math.PI * 2); g.fill(); }
    } else if (key === 'eye') {
      g.beginPath(); g.moveTo(-k, 0); g.quadraticCurveTo(0, -k * 0.95, k, 0); g.quadraticCurveTo(0, k * 0.95, -k, 0); g.stroke();
      g.beginPath(); g.arc(0, 0, k * 0.36, 0, Math.PI * 2); g.fill();
    } else {
      g.beginPath(); g.arc(0, k * 0.1, k * 0.72, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.arc(-k * 0.26, 0, k * 0.09, 0, Math.PI * 2); g.arc(k * 0.26, 0, k * 0.09, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(0, k * 0.2, k * 0.3, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
      g.beginPath(); g.moveTo(-k * 0.1, -k * 0.6); g.quadraticCurveTo(0, -k * 1.05, k * 0.22, -k * 0.7); g.stroke();
    }
    g.restore();
  }

  function drawToken(p, x, y, w, h, selected) {
    const r = Math.min(10, w * 0.12);
    g.fillStyle = 'rgba(0,0,0,.25)'; rr(x + 2, y + 4, w, h, r); g.fill();
    g.fillStyle = '#F4ECDC'; rr(x, y, w, h, r); g.fill();
    if (p.emergency) { g.lineWidth = 4; g.strokeStyle = '#B5523B'; rr(x + 2, y + 2, w - 4, h - 4, r); g.stroke(); }
    if (selected) { g.lineWidth = 4; g.strokeStyle = '#F2A21B'; rr(x - 4, y - 4, w + 8, h + 8, r + 4); g.stroke(); }
    const fs = Math.max(11, Math.min(16, w * 0.17));
    g.fillStyle = '#5A4C42'; g.font = `700 ${fs}px "Atkinson Hyperlegible Next", sans-serif`; g.textAlign = 'center';
    g.fillText(`#${String(p.token).padStart(2, '0')}`, x + w / 2, y + fs + 6);
    symbol(DEPTS[p.dept].key, x + w / 2, y + h * 0.55, Math.min(w, h) * 0.42, DEPTS[p.dept].color);
    if (p.emergency) {
      g.fillStyle = '#B5523B'; g.font = `700 ${Math.max(10, fs * 0.78)}px "Atkinson Hyperlegible Next", sans-serif`;
      g.fillText('Urgent', x + w / 2, y + h - 14);
      const f = Math.max(0, p.left / p.max);
      g.fillStyle = '#E3D6BD'; g.fillRect(x + 8, y + h - 8, w - 16, 4);
      g.fillStyle = f > 0.35 ? '#B5523B' : '#8E2A1A'; g.fillRect(x + 8, y + h - 8, (w - 16) * f, 4);
    }
  }

  function draw() {
    if (!L) return;
    g.save();
    if (s.shake > 0 && !reducedMotion) g.translate((Math.random() - 0.5) * 6 * s.shake, 0);
    g.fillStyle = '#0B1D20'; g.fillRect(-10, -10, W + 20, H + 20);

    // header
    g.fillStyle = '#DCE7E3'; g.font = '700 15px "Atkinson Hyperlegible Next", sans-serif'; g.textAlign = 'left';
    g.fillText('Waiting room', L.pad, L.pad + 18);
    g.textAlign = 'right';
    const full = s.patients.length / CAPACITY;
    g.fillStyle = full >= 0.75 ? '#F2A21B' : '#B3C7C1';
    g.fillText(`${s.patients.length} of ${CAPACITY} seats taken`, W - L.pad, L.pad + 18);

    // seats
    for (const seat of L.seats) {
      g.strokeStyle = '#1F3D41'; g.lineWidth = 2; g.setLineDash([5, 6]);
      rr(seat.x, seat.y, seat.w, seat.h, 10); g.stroke(); g.setLineDash([]);
    }
    // patients (they slide to their seat)
    s.patients.forEach((p, i) => {
      const seat = L.seats[i];
      if (p.x == null || reducedMotion) { p.x = seat.x; p.y = seat.y; }
      drawToken(p, p.x, p.y, seat.w, seat.h, p.id === s.selected);
    });

    // doors
    L.doors.forEach((d, i) => {
      const dept = DEPTS[i];
      g.fillStyle = '#143C41'; rr(d.x, d.y, d.w, d.h, 12); g.fill();
      g.fillStyle = '#0E2F33'; rr(d.x + 6, d.y + 6, d.w - 12, d.h * 0.62, 8); g.fill();
      symbol(dept.key, d.x + d.w / 2, d.y + 6 + d.h * 0.31, Math.min(d.w, d.h) * 0.36, dept.key === 'bone' ? '#DCE7E3' : dept.key === 'eye' ? '#7FC9C9' : dept.key === 'kid' ? '#D9A6CF' : '#E98068');
      g.fillStyle = '#DCE7E3'; g.textAlign = 'center';
      g.font = `700 ${Math.max(13, Math.min(17, d.w * 0.12))}px "Atkinson Hyperlegible Next", sans-serif`;
      g.fillText(`${i + 1} · ${dept.name}`, d.x + d.w / 2, d.y + d.h - 12);
      if (d.flash > 0) { g.strokeStyle = d.flashColor; g.lineWidth = 4; rr(d.x, d.y, d.w, d.h, 12); g.stroke(); }
    });

    // tokens flying to a door
    for (const f of s.flying) {
      const t = f.t, x = f.x0 + (f.x1 - f.x0) * t, y = f.y0 + (f.y1 - f.y0) * t - Math.sin(t * Math.PI) * 40;
      g.globalAlpha = 1 - t * 0.6;
      drawToken(f.p, x, y, L.seatW * (1 - t * 0.5), L.seatH * (1 - t * 0.5), false);
      g.globalAlpha = 1;
    }
    // floating messages
    for (const e of s.effects) {
      g.globalAlpha = Math.max(0, 1 - e.t / e.life);
      g.font = '700 18px "Atkinson Hyperlegible Next", sans-serif'; g.textAlign = 'center';
      g.lineWidth = 4; g.strokeStyle = '#0B1D20'; g.strokeText(e.text, e.x, e.y - (reducedMotion ? 0 : e.t * 30));
      g.fillStyle = e.color; g.fillText(e.text, e.x, e.y - (reducedMotion ? 0 : e.t * 30));
      g.globalAlpha = 1;
    }
    g.restore();
  }

  /* ---------- rules ---------- */
  function say(text) { live.textContent = ''; requestAnimationFrame(() => { live.textContent = text; }); }
  function effect(text, x, y, color) { s.effects.push({ text, x: Math.min(Math.max(x, 90), W - 90), y, color, t: 0, life: 1.1 }); }
  function hudUpdate() {
    hud.score.textContent = String(s.score); hud.lives.textContent = String(Math.max(0, s.lives)); hud.level.textContent = String(s.level);
    hud.best.textContent = String(Math.max(best, s.score));
  }
  function loseLife(reason, x, y) {
    s.lives -= 1; s.streak = 0; s.shake = 1;
    effect(reason, x, y, '#F2A21B');
    beep(150, 0.18, 'square');
    hudUpdate();
    if (s.lives <= 0) gameOver();
    else say(`${reason} ${s.lives} ${s.lives === 1 ? 'life' : 'lives'} left.`);
  }
  function autoSelect() {
    if (s.manual && s.patients.some((p) => p.id === s.selected)) return;
    s.manual = false;
    const e = s.patients.find((p) => p.emergency);
    s.selected = (e || s.patients[0] || {}).id ?? null;
  }
  function spawn() {
    if (s.patients.length >= CAPACITY) {
      loseLife('Waiting room full!', W / 2, L.seats[0].y + L.seatH / 2);
      return;
    }
    const emergency = Math.random() < emergencyChance();
    s.patients.push({ id: s.nextToken, token: s.nextToken, dept: Math.floor(Math.random() * doctors()), emergency, left: patience(), max: patience(), x: W + 40, y: L.seats[Math.min(s.patients.length, CAPACITY - 1)].y });
    s.nextToken += 1;
    if (emergency) beep(660, 0.08, 'triangle');
    autoSelect();
  }
  function send(doorIndex) {
    if (s.mode !== 'play' || doorIndex >= doctors()) return;
    const p = s.patients.find((q) => q.id === s.selected);
    if (!p) return;
    const door = L.doors[doorIndex];
    door.flash = 0.35;
    if (p.dept !== doorIndex) {
      door.flashColor = '#B5523B';
      loseLife('Wrong doctor!', door.x + door.w / 2, door.y - 10);
      return;
    }
    const skipped = !p.emergency && s.patients.some((q) => q.emergency);
    const i = s.patients.indexOf(p);
    s.patients.splice(i, 1);
    if (!reducedMotion) s.flying.push({ p, t: 0, x0: p.x, y0: p.y, x1: door.x + door.w / 2 - L.seatW / 4, y1: door.y });
    s.manual = false;
    if (skipped) {
      door.flashColor = '#B5523B';
      loseLife('Emergency first!', door.x + door.w / 2, door.y - 10);
    } else {
      door.flashColor = '#6FD3A6';
      s.streak += 1; s.served += 1;
      const pts = (p.emergency ? 25 : 10) + Math.min(10, (s.streak - 1) * 2);
      s.score += pts;
      effect(`+${pts}`, door.x + door.w / 2, door.y - 10, '#6FD3A6');
      beep(p.emergency ? 880 : 520, 0.07, 'sine');
      if (s.served % 8 === 0) {
        s.level += 1;
        const added = s.level === 3;
        effect(added ? `Level ${s.level} · Kids doctor opens` : `Level ${s.level}`, W / 2, H * 0.45, '#F2A21B');
        say(`Level ${s.level}.${added ? ' A fourth doctor, Kids, has opened.' : ''}`);
        if (added) layout();
      }
    }
    autoSelect();
    hudUpdate();
  }
  function moveSelection(dir) {
    if (!s.patients.length) return;
    let i = s.patients.findIndex((p) => p.id === s.selected);
    i = (i + dir + s.patients.length) % s.patients.length;
    s.selected = s.patients[i].id; s.manual = true;
    draw();
  }

  /* ---------- loop ---------- */
  let raf = 0, last = 0;
  function step(dt) {
    s.t += dt;
    s.spawnT -= dt;
    if (s.spawnT <= 0) { s.spawnT = interval() * (0.75 + Math.random() * 0.5); spawn(); if (s.mode !== 'play') return; }
    for (const p of [...s.patients]) {
      if (p.emergency) {
        p.left -= dt;
        if (p.left <= 0) {
          s.patients.splice(s.patients.indexOf(p), 1);
          loseLife('An emergency waited too long!', p.x + L.seatW / 2, p.y + L.seatH / 2);
          autoSelect();
          if (s.mode !== 'play') return;
        }
      }
    }
    s.patients.forEach((p, i) => { const seat = L.seats[i]; p.x += (seat.x - p.x) * Math.min(1, dt * 12); p.y += (seat.y - p.y) * Math.min(1, dt * 12); });
    s.flying = s.flying.filter((f) => (f.t += dt * 3.2) < 1);
    s.effects = s.effects.filter((e) => (e.t += dt) < e.life);
    for (const d of L.doors) d.flash = Math.max(0, (d.flash || 0) - dt);
    s.shake = Math.max(0, s.shake - dt * 3);
  }
  function frame(now) {
    if (s.mode !== 'play') return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    step(dt);
    draw();
    if (s.mode === 'play') raf = requestAnimationFrame(frame);
  }
  function run() { cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(frame); }

  /* ---------- states ---------- */
  function showOverlay(title, text, buttonText) {
    oTitle.textContent = title; oText.textContent = text; startBtn.textContent = buttonText;
    overlay.hidden = false;
  }
  function begin() {
    s = fresh();
    layout();
    overlay.hidden = true;
    pauseBtn.disabled = false; restartBtn.disabled = false;
    pauseBtn.textContent = 'Pause';
    hudUpdate();
    say('The clinic is open. 3 lives.');
    screen.focus({ preventScroll: true });
    run();
  }
  function pause() {
    if (s.mode !== 'play') return;
    s.mode = 'paused';
    cancelAnimationFrame(raf);
    pauseBtn.textContent = 'Resume';
    showOverlay('Paused', `Score ${s.score}. Take a breath.`, 'Resume');
    say('Paused.');
  }
  function resume() {
    if (s.mode !== 'paused') return;
    s.mode = 'play';
    overlay.hidden = true;
    pauseBtn.textContent = 'Pause';
    screen.focus({ preventScroll: true });
    run();
  }
  function gameOver() {
    s.mode = 'over';
    cancelAnimationFrame(raf);
    const newBest = s.score > best;
    if (newBest) { best = s.score; try { localStorage.setItem(BEST_KEY, String(best)); } catch { /* ignore */ } }
    hudUpdate();
    draw();
    pauseBtn.disabled = true;
    const msg = `You saw ${s.served} ${s.served === 1 ? 'patient' : 'patients'} and scored ${s.score}.${newBest ? ' A new best!' : ` Best: ${best}.`}`;
    showOverlay('Shift over', msg, 'Play again');
    say(`Shift over. ${msg}`);
    startBtn.focus({ preventScroll: true });
  }

  startBtn.addEventListener('click', () => { if (s.mode === 'paused') resume(); else begin(); });
  pauseBtn.addEventListener('click', () => (s.mode === 'paused' ? resume() : pause()));
  restartBtn.addEventListener('click', begin);

  /* ---------- input ---------- */
  screen.tabIndex = 0;
  screen.setAttribute('aria-describedby', 'game-live');
  screen.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (s.mode === 'idle' || s.mode === 'over') {
      if (k === 'enter' || k === 'r') { e.preventDefault(); begin(); }
      return;
    }
    if (k === 'p' || k === ' ') { e.preventDefault(); s.mode === 'paused' ? resume() : pause(); return; }
    if (k === 'r') { e.preventDefault(); begin(); return; }
    if (s.mode !== 'play') return;
    if (k >= '1' && k <= '4') { e.preventDefault(); send(Number(k) - 1); }
    else if (k === 'arrowleft' || k === 'arrowup') { e.preventDefault(); moveSelection(-1); }
    else if (k === 'arrowright' || k === 'arrowdown') { e.preventDefault(); moveSelection(1); }
  });
  cv.addEventListener('pointerdown', (e) => {
    if (s.mode !== 'play' || !L) return;
    const r = cv.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    const pi = s.patients.findIndex((p, i) => { const seat = L.seats[i]; return x >= seat.x && x <= seat.x + seat.w && y >= seat.y && y <= seat.y + seat.h; });
    if (pi >= 0) { s.selected = s.patients[pi].id; s.manual = true; return; }
    const di = L.doors.findIndex((d) => x >= d.x && x <= d.x + d.w && y >= d.y && y <= d.y + d.h);
    if (di >= 0) send(di);
  });

  /* ---------- sound (off by default) ---------- */
  let audio = null, soundOn = false;
  soundBtn.addEventListener('click', () => {
    soundOn = !soundOn;
    soundBtn.setAttribute('aria-pressed', String(soundOn));
    if (soundOn && !audio) { try { audio = new AudioContext(); } catch { audio = null; } }
    if (soundOn) beep(600, 0.06, 'sine');
  });
  function beep(freq, dur, type) {
    if (!soundOn || !audio) return;
    const o = audio.createOscillator(), v = audio.createGain();
    o.type = type; o.frequency.value = freq;
    v.gain.setValueAtTime(0.06, audio.currentTime);
    v.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
    o.connect(v).connect(audio.destination);
    o.start(); o.stop(audio.currentTime + dur);
  }

  /* ---------- pause when off screen or in another tab ---------- */
  new IntersectionObserver(([en]) => { if (!en.isIntersecting) pause(); }, { threshold: 0.2 }).observe(screen);
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  new ResizeObserver(() => layout()).observe(screen);

  document.fonts?.ready.then(draw);
  layout();
  return { begin, pause, focus: () => (overlay.hidden ? screen : startBtn).focus({ preventScroll: true }) };
}
