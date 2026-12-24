/* =====================================================================
   scene.js · the study desk at dusk, beside a window over the Ganga.
   Everything is built from simple geometry and canvas-drawn textures.
   No downloaded models.
   ===================================================================== */
import * as THREE from 'three';

const C = {
  teal: '#0E2F33', plum: '#4A2B45', marigold: '#F2A21B', mist: '#DCE7E3', brick: '#B5523B',
  paper: '#F4ECDC', ink: '#2A211C',
};

const LABELS = {
  monitor: 'Monitor · play Token Rush',
  notebook: 'Notebook · open my résumé',
  token: 'Token · Mushibat Healthcare',
  window: 'Window · my journey',
  lamp: 'Lamp · switch off',
};

/* ---------- small helpers ---------- */
function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}
function tex(c, { repeat } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
function rand(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

/* ---------- canvas textures ---------- */
function woodTexture(size, base, dark, seed = 7) {
  const [c, g] = canvas(size, size / 2);
  const r = rand(seed);
  g.fillStyle = base; g.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 140; i++) {
    const y = r() * c.height;
    g.strokeStyle = `rgba(${dark},${0.05 + r() * 0.12})`;
    g.lineWidth = 0.6 + r() * 2.2;
    g.beginPath();
    g.moveTo(0, y);
    for (let x = 0; x <= c.width; x += 32) g.lineTo(x, y + Math.sin(x * 0.01 + i) * (2 + r() * 5));
    g.stroke();
  }
  for (let k = 0; k < 4; k++) { // a few knots
    const x = r() * c.width, y = r() * c.height;
    const grad = g.createRadialGradient(x, y, 1, x, y, 14 + r() * 10);
    grad.addColorStop(0, `rgba(${dark},.35)`); grad.addColorStop(1, `rgba(${dark},0)`);
    g.fillStyle = grad; g.beginPath(); g.ellipse(x, y, 26, 9, 0, 0, Math.PI * 2); g.fill();
  }
  return tex(c);
}

/* The view through the window: dusk sky, far bank of the Ganga, the river. */
function riverViewTexture(w, h) {
  const [c, g] = canvas(w, h);
  const horizon = h * 0.56;
  const sky = g.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, '#241736');
  sky.addColorStop(0.35, '#4A2B45');
  sky.addColorStop(0.68, '#9C4A44');
  sky.addColorStop(0.88, '#E0823A');
  sky.addColorStop(1, '#F5B455');
  g.fillStyle = sky; g.fillRect(0, 0, w, horizon);

  const r = rand(11);
  // a few early stars high up
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(255,240,220,${0.25 + r() * 0.5})`;
    g.fillRect(r() * w, r() * horizon * 0.35, 1.6, 1.6);
  }
  // soft cloud streaks
  for (let i = 0; i < 9; i++) {
    const y = horizon * (0.42 + r() * 0.4), x = r() * w, len = w * (0.12 + r() * 0.25);
    g.fillStyle = `rgba(255,${150 + r() * 60},${110 + r() * 40},${0.10 + r() * 0.12})`;
    g.beginPath(); g.ellipse(x, y, len, 4 + r() * 6, 0, 0, Math.PI * 2); g.fill();
  }
  // setting sun
  const sx = w * 0.62, sy = horizon - h * 0.02;
  const glow = g.createRadialGradient(sx, sy, 4, sx, sy, h * 0.32);
  glow.addColorStop(0, 'rgba(255,214,140,.95)'); glow.addColorStop(0.12, 'rgba(255,180,90,.55)'); glow.addColorStop(1, 'rgba(255,150,80,0)');
  g.fillStyle = glow; g.fillRect(0, 0, w, horizon);
  g.fillStyle = '#FFE1A6'; g.beginPath(); g.arc(sx, sy, h * 0.035, 0, Math.PI * 2); g.fill();

  // far bank: low tree line, a few roofs and a ghat
  const bankTop = horizon - h * 0.035;
  g.fillStyle = '#2A1F2E';
  g.beginPath(); g.moveTo(0, horizon + 4);
  for (let x = 0; x <= w; x += 6) {
    const tree = Math.sin(x * 0.045) * 6 + Math.sin(x * 0.013 + 2) * 9 + (r() * 6);
    g.lineTo(x, bankTop - Math.max(0, tree));
  }
  g.lineTo(w, horizon + 4); g.closePath(); g.fill();
  g.fillStyle = '#231A27';
  for (let i = 0; i < 7; i++) { // small buildings
    const bx = w * (0.08 + r() * 0.84), bw = 14 + r() * 26, bh = 10 + r() * 22;
    g.fillRect(bx, bankTop - bh + 6, bw, bh);
  }
  // a temple spire on the bank
  const tx = w * 0.27;
  g.beginPath(); g.moveTo(tx - 16, bankTop + 4); g.lineTo(tx, bankTop - 46); g.lineTo(tx + 16, bankTop + 4); g.fill();
  g.fillRect(tx - 1, bankTop - 58, 2, 14);
  // ghat steps
  g.fillStyle = '#3A2B33';
  for (let s = 0; s < 4; s++) g.fillRect(w * 0.42 - s * 8, horizon - 4 + s * 3, 120 + s * 16, 3);
  // lights coming on along the bank
  for (let i = 0; i < 26; i++) {
    g.fillStyle = `rgba(255,${180 + r() * 50},90,${0.55 + r() * 0.45})`;
    g.fillRect(r() * w, bankTop - r() * 16 + 4, 2.4, 2.4);
  }

  // the river
  const river = g.createLinearGradient(0, horizon, 0, h);
  river.addColorStop(0, '#6E4A4E'); river.addColorStop(0.18, '#2D4A50'); river.addColorStop(1, '#0B262A');
  g.fillStyle = river; g.fillRect(0, horizon, w, h - horizon);
  // sun's path on the water
  for (let i = 0; i < 70; i++) {
    const t = i / 70, y = horizon + 6 + t * (h - horizon) * 0.9;
    const spread = 14 + t * 120;
    g.fillStyle = `rgba(255,${190 - t * 60},${110 - t * 40},${0.55 * (1 - t) + 0.05})`;
    g.fillRect(sx - spread * (0.3 + r() * 0.7), y, spread * (0.4 + r()), 1.6 + t * 2.4);
  }
  // reflections of the bank lights
  for (let i = 0; i < 30; i++) {
    g.fillStyle = `rgba(255,190,100,${0.08 + r() * 0.18})`;
    g.fillRect(r() * w, horizon + 4 + r() * 30, 1.5, 6 + r() * 14);
  }
  // a country boat
  const bx = w * 0.18, by = horizon + (h - horizon) * 0.34;
  g.fillStyle = '#140F14';
  g.beginPath(); g.moveTo(bx - 60, by); g.quadraticCurveTo(bx, by + 16, bx + 60, by); g.lineTo(bx + 48, by + 6); g.lineTo(bx - 48, by + 6); g.fill();
  g.fillRect(bx - 2, by - 34, 2.5, 34);
  g.fillRect(bx + 18, by - 16, 2, 14);
  return tex(c);
}

/* Sparkles that drift slowly over the river (a separate, repeating layer). */
function shimmerTexture() {
  const [c, g] = canvas(512, 256);
  const r = rand(23);
  for (let i = 0; i < 160; i++) {
    const y = r() * 256, a = 0.08 + r() * 0.28;
    g.fillStyle = `rgba(255,${200 + r() * 40},${150 + r() * 60},${a})`;
    g.fillRect(r() * 512, y, 6 + r() * 26, 1.2 + r() * 1.4);
  }
  return tex(c, { repeat: [2, 1] });
}

function coverTexture() {
  const [c, g] = canvas(512, 680);
  g.fillStyle = C.plum; g.fillRect(0, 0, 512, 680);
  g.fillStyle = 'rgba(0,0,0,.18)';
  for (let i = 0; i < 1600; i++) g.fillRect(Math.random() * 512, Math.random() * 680, 1.5, 1.5);
  g.fillStyle = C.brick; g.fillRect(0, 0, 54, 680); // cloth spine
  g.fillStyle = C.paper; g.fillRect(140, 210, 300, 150);
  g.fillStyle = C.ink;
  g.font = '600 64px Fraunces, Georgia, serif'; g.textAlign = 'center';
  g.fillText('Résumé', 290, 300);
  g.font = '28px "Atkinson Hyperlegible Next", sans-serif';
  g.fillText('H. K. Ray', 290, 342);
  return tex(c);
}

function tokenTexture() {
  const [c, g] = canvas(300, 430);
  g.fillStyle = '#FBF5E8'; g.fillRect(0, 0, 300, 430);
  g.fillStyle = C.teal; g.font = '700 30px Fraunces, Georgia, serif'; g.textAlign = 'center';
  g.fillText('Mushibat', 150, 56); g.fillText('Healthcare', 150, 92);
  g.setLineDash([8, 8]); g.strokeStyle = '#BFAE8E'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(20, 118); g.lineTo(280, 118); g.stroke();
  g.fillStyle = '#6B5A4C'; g.font = '700 26px "Atkinson Hyperlegible Next", sans-serif';
  g.fillText('TOKEN', 150, 165);
  g.fillStyle = C.brick; g.font = '700 150px Fraunces, Georgia, serif';
  g.fillText('07', 150, 300);
  g.beginPath(); g.moveTo(20, 330); g.lineTo(280, 330); g.stroke();
  g.fillStyle = C.teal; g.fillRect(60, 352, 180, 44);
  g.fillStyle = '#FBF5E8'; g.font = '700 26px "Atkinson Hyperlegible Next", sans-serif';
  g.fillText('Normal', 150, 383);
  return tex(c);
}

function glowTexture() {
  const [c, g] = canvas(64, 64);
  const grad = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,.55)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
  return tex(c);
}

/* ---------- the monitor's code editor ---------- */
const CODE = [
  [['# desk.py', '#7C9A93']],
  [['me', '#DCE7E3'], [' = ', '#E38D73'], ['Engineer', '#F2C46D'], ['(', '#DCE7E3']],
  [['  name', '#9FD0C4'], ['=', '#E38D73'], ['"Er. Hariom Kumar Ray"', '#B9E28C'], [',', '#DCE7E3']],
  [['  branch', '#9FD0C4'], ['=', '#E38D73'], ['"CSE (AI)"', '#B9E28C'], [',', '#DCE7E3']],
  [['  focus', '#9FD0C4'], ['=', '#E38D73'], ['["GenAI", "RAG", "ML"]', '#B9E28C'], [',', '#DCE7E3']],
  [['  tools', '#9FD0C4'], ['=', '#E38D73'], ['["Python", "Gemini"]', '#B9E28C'], [',', '#DCE7E3']],
  [[')', '#DCE7E3']],
  [['me', '#DCE7E3'], ['.', '#E38D73'], ['build', '#F2C46D'], ['(', '#DCE7E3'], ['"practical AI"', '#B9E28C'], [')', '#DCE7E3']],
];
const CODE_LEN = CODE.reduce((n, line) => n + line.reduce((m, [t]) => m + t.length, 0) + 1, 0);

function makeEditor(w, h) {
  const [c, g] = canvas(w, h);
  const t = tex(c);
  const fs = Math.round(h * 0.062);
  const lh = Math.round(fs * 1.45);
  function draw(chars, cursorOn) {
    g.fillStyle = '#0B1D20'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#12292D'; g.fillRect(0, 0, w, lh * 1.25);
    g.fillStyle = '#0B1D20'; g.fillRect(lh * 0.5, lh * 0.35, fs * 6.2, lh * 0.9);
    g.fillStyle = '#DCE7E3'; g.font = `${Math.round(fs * 0.8)}px ui-monospace, Consolas, monospace`;
    g.fillText('desk.py', lh * 0.5 + fs * 0.6, lh * 0.98);
    g.fillStyle = '#F2A21B'; g.fillRect(lh * 0.5, lh * 0.35, fs * 6.2, 3);
    g.font = `${fs}px ui-monospace, Consolas, "Courier New", monospace`;
    let left = chars, y = lh * 2.0, cx = 0, cy = y;
    const x0 = fs * 2.4;
    for (let i = 0; i < CODE.length; i++) {
      g.fillStyle = '#3F5C58';
      g.textAlign = 'right'; g.fillText(String(i + 1), x0 - fs * 1.1, y); g.textAlign = 'left';
      let x = x0;
      for (const [text, color] of CODE[i]) {
        if (left <= 0) break;
        const part = text.slice(0, left);
        g.fillStyle = color; g.fillText(part, x, y);
        x += g.measureText(part).width; left -= part.length;
      }
      if (left > 0 || (left === 0 && i === CODE.length - 1)) { cx = x; cy = y; }
      if (left <= 0) { cx = x; cy = y; break; }
      left -= 1; // newline
      y += lh;
    }
    if (cursorOn) { g.fillStyle = '#F2A21B'; g.fillRect(cx + 2, cy - fs * 0.85, fs * 0.55, fs * 1.05); }
    g.fillStyle = '#12292D'; g.fillRect(0, h - lh * 0.95, w, lh * 0.95);
    g.fillStyle = '#7C9A93'; g.font = `${Math.round(fs * 0.7)}px ui-monospace, Consolas, monospace`;
    g.fillText('Python 3 · UTF-8 · Munger, Bihar', fs, h - lh * 0.3);
    t.needsUpdate = true;
  }
  return { texture: t, draw };
}

/* =====================================================================
   createDeskScene
   ===================================================================== */
export function createDeskScene({ container, stage, label, reducedMotion, lite, cinematic = false, onAction, onLamp }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lite ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = !lite;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  container.append(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#1B1322');

  // A soft dusk environment so metal (the chai glass, the lamp) reads as metal.
  {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const env = new THREE.Scene();
    const [c, g] = canvas(256, 128);
    const grad = g.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, '#2B1C3A'); grad.addColorStop(0.5, '#D07A45'); grad.addColorStop(0.56, '#3A3036'); grad.addColorStop(1, '#0E2F33');
    g.fillStyle = grad; g.fillRect(0, 0, 256, 128);
    g.fillStyle = '#FFD08A'; g.beginPath(); g.arc(70, 40, 14, 0, Math.PI * 2); g.fill();
    const envTex = tex(c); envTex.mapping = THREE.EquirectangularReflectionMapping;
    env.background = envTex;
    const rt = pmrem.fromScene(env, 0.02);
    scene.environment = rt.texture;
    scene.environmentIntensity = 0.45;
    pmrem.dispose();
  }

  const camera = new THREE.PerspectiveCamera(37, 4 / 3, 0.05, 40);
  const camBase = new THREE.Vector3(0.06, 1.44, 2.2);
  const look = new THREE.Vector3(0.06, 1.1, -0.22);

  const mats = [];
  const std = (color, rough = 0.8, metal = 0, extra = {}) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
    mats.push(m);
    return m;
  };
  const shadow = (mesh, cast = true, receive = true) => { mesh.castShadow = cast && !lite; mesh.receiveShadow = receive && !lite; return mesh; };

  /* ----- room ----- */
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), std('#2A1B1A', 0.9));
  floor.rotation.x = -Math.PI / 2; shadow(floor, false, true); scene.add(floor);

  const WIN = { x: 0.5, y: 1.62, w: 1.5, h: 1.12 };
  const wallZ = -0.62;
  {
    const s = new THREE.Shape();
    s.moveTo(-6, 0); s.lineTo(6, 0); s.lineTo(6, 4.2); s.lineTo(-6, 4.2); s.lineTo(-6, 0);
    const hole = new THREE.Path();
    hole.moveTo(WIN.x - WIN.w / 2, WIN.y - WIN.h / 2);
    hole.lineTo(WIN.x - WIN.w / 2, WIN.y + WIN.h / 2);
    hole.lineTo(WIN.x + WIN.w / 2, WIN.y + WIN.h / 2);
    hole.lineTo(WIN.x + WIN.w / 2, WIN.y - WIN.h / 2);
    s.holes.push(hole);
    const wall = new THREE.Mesh(new THREE.ShapeGeometry(s), std('#4F3049', 0.95));
    wall.position.z = wallZ; shadow(wall, false, true); scene.add(wall);
    // wall thickness around the opening
    const reveal = std('#5A3853', 0.95);
    const d = 0.16;
    const sides = [
      [WIN.w, 0.02, d, WIN.x, WIN.y + WIN.h / 2, wallZ - d / 2],
      [WIN.w, 0.02, d, WIN.x, WIN.y - WIN.h / 2, wallZ - d / 2],
      [0.02, WIN.h, d, WIN.x - WIN.w / 2, WIN.y, wallZ - d / 2],
      [0.02, WIN.h, d, WIN.x + WIN.w / 2, WIN.y, wallZ - d / 2],
    ];
    for (const [w, h, dd, x, y, z] of sides) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, dd), reveal); m.position.set(x, y, z); scene.add(m);
    }
    // skirting board in brick
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(12, 0.1, 0.02), std(C.brick, 0.7));
    skirt.position.set(0, 0.05, wallZ + 0.01); scene.add(skirt);
  }

  /* ----- the view ----- */
  const viewW = 6.4, viewH = 3.6, viewZ = -3.1;
  const view = new THREE.Mesh(
    new THREE.PlaneGeometry(viewW, viewH),
    new THREE.MeshBasicMaterial({ map: riverViewTexture(lite ? 1024 : 2048, lite ? 576 : 1152), toneMapped: false })
  );
  view.position.set(WIN.x + 0.1, 1.55, viewZ); scene.add(view);
  const shimmerTex = shimmerTexture();
  const shimmer = new THREE.Mesh(
    new THREE.PlaneGeometry(viewW, viewH * 0.44),
    new THREE.MeshBasicMaterial({ map: shimmerTex, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.8 })
  );
  shimmer.position.set(WIN.x + 0.1, 1.55 - viewH * 0.28, viewZ + 0.01); scene.add(shimmer);

  /* ----- window (interactive) ----- */
  const windowGroup = new THREE.Group(); windowGroup.userData.action = 'window';
  {
    const frameMat = std('#3B2418', 0.7);
    const t = 0.06, depth = 0.07;
    const parts = [
      [WIN.w + t, t, depth, WIN.x, WIN.y + WIN.h / 2, 0],
      [WIN.w + t, t, depth, WIN.x, WIN.y - WIN.h / 2, 0],
      [t, WIN.h, depth, WIN.x - WIN.w / 2, WIN.y, 0],
      [t, WIN.h, depth, WIN.x + WIN.w / 2, WIN.y, 0],
      [0.035, WIN.h, 0.04, WIN.x, WIN.y, 0],
      [WIN.w, 0.035, 0.04, WIN.x, WIN.y + WIN.h * 0.18, 0],
    ];
    for (const [w, h, d, x, y] of parts) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), frameMat); m.position.set(x, y, wallZ - 0.06); windowGroup.add(m);
    }
    const sill = shadow(new THREE.Mesh(new THREE.BoxGeometry(WIN.w + 0.24, 0.04, 0.22), std('#5B3A28', 0.6)));
    sill.position.set(WIN.x, WIN.y - WIN.h / 2 - 0.02, wallZ + 0.04); windowGroup.add(sill);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(WIN.w, WIN.h), new THREE.MeshBasicMaterial({ color: '#FFE8C8', transparent: true, opacity: 0.035, depthWrite: false }));
    glass.position.set(WIN.x, WIN.y, wallZ - 0.07); windowGroup.add(glass);
    windowGroup.userData.anchor = new THREE.Vector3(WIN.x, WIN.y + WIN.h / 2 - 0.05, wallZ);
  }
  scene.add(windowGroup);

  // a curtain gathered at the left of the window
  {
    const geo = new THREE.PlaneGeometry(0.42, 1.5, 24, 1);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin(pos.getX(i) * 38) * 0.025);
    geo.computeVertexNormals();
    const curtain = new THREE.Mesh(geo, std('#8E3E31', 0.9, 0, { side: THREE.DoubleSide }));
    curtain.position.set(WIN.x - WIN.w / 2 - 0.12, WIN.y - 0.02, wallZ + 0.06); scene.add(curtain);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, WIN.w + 0.8, 10), std('#2C2522', 0.4, 0.6));
    rod.rotation.z = Math.PI / 2; rod.position.set(WIN.x - 0.1, WIN.y + WIN.h / 2 + 0.1, wallZ + 0.06); scene.add(rod);
  }

  /* ----- desk ----- */
  const DESK_Y = 0.75;
  {
    const wood = woodTexture(lite ? 512 : 1024, '#7A4B2C', '40,20,8');
    const top = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.055, 1.08), std('#FFFFFF', 0.62, 0, { map: wood })));
    top.position.set(0.05, DESK_Y - 0.0275, 0.0); scene.add(top);
    const legMat = std('#4B2C18', 0.7);
    for (const [x, z] of [[-1.18, -0.46], [1.28, -0.46], [-1.18, 0.46], [1.28, 0.46]]) {
      const leg = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.07, DESK_Y - 0.055, 0.07), legMat));
      leg.position.set(x, (DESK_Y - 0.055) / 2, z); scene.add(leg);
    }
    const apron = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.1, 0.02), legMat);
    apron.position.set(0.05, DESK_Y - 0.1, 0.5); scene.add(apron);
  }

  /* ----- monitor (interactive) ----- */
  const editor = makeEditor(lite ? 768 : 1024, lite ? 450 : 600);
  const monitor = new THREE.Group(); monitor.userData.action = 'monitor';
  {
    const dark = std('#151D1F', 0.45, 0.3);
    const base = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.014, 0.18), dark)); base.position.y = 0.007; monitor.add(base);
    const neck = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.27, 0.03), dark)); neck.position.set(0, 0.14, -0.04); monitor.add(neck);
    const bezel = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.5, 0.032), dark)); bezel.position.set(0, 0.5, 0); monitor.add(bezel);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.77, 0.45), new THREE.MeshBasicMaterial({ map: editor.texture, toneMapped: false }));
    screen.position.set(0, 0.505, 0.0165); monitor.add(screen);
    monitor.position.set(-0.43, DESK_Y, -0.2); monitor.rotation.y = 0.14;
    monitor.userData.anchor = new THREE.Vector3(-0.43, DESK_Y + 0.78, -0.2);
  }
  scene.add(monitor);
  const screenGlow = new THREE.PointLight('#7FC9D8', 0.25, 2.2, 2); screenGlow.position.set(-0.4, DESK_Y + 0.5, 0.15); scene.add(screenGlow);

  /* ----- keyboard ----- */
  {
    const kb = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.018, 0.15), std('#1C2527', 0.6)));
    kb.position.set(-0.45, DESK_Y + 0.009, 0.2); kb.rotation.y = 0.08; scene.add(kb);
    if (!lite) {
      const cols = 14, rows = 4;
      const keys = new THREE.InstancedMesh(new THREE.BoxGeometry(0.024, 0.008, 0.024), std('#C9D2CF', 0.55), cols * rows);
      const m = new THREE.Matrix4(); let i = 0;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        m.makeTranslation(-0.195 + c * 0.03, 0.012, -0.048 + r * 0.032); keys.setMatrixAt(i++, m);
      }
      kb.add(keys);
    }
    const mouse = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.03, 4, 12), std('#1C2527', 0.5)));
    mouse.rotation.x = Math.PI / 2; mouse.scale.set(1, 1, 0.55); mouse.position.set(-0.1, DESK_Y + 0.012, 0.24); scene.add(mouse);
  }

  /* ----- lamp (interactive) ----- */
  const lamp = new THREE.Group(); lamp.userData.action = 'lamp';
  const lampBase = new THREE.Vector3(1.0, DESK_Y, -0.3);
  const lampHead = new THREE.Vector3(0.66, DESK_Y + 0.56, -0.06);
  const lampTarget = new THREE.Vector3(0.5, DESK_Y, 0.1);
  const bulbMat = std('#FFF3D6', 0.3, 0, { emissive: new THREE.Color('#FFC266'), emissiveIntensity: 3 });
  const innerMat = std('#F6E3C2', 0.8, 0, { side: THREE.BackSide, emissive: new THREE.Color('#FFB347'), emissiveIntensity: 0.7 });
  {
    const metal = std('#2B2523', 0.35, 0.7);
    const base = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.025, 32), metal));
    base.position.copy(lampBase).y += 0.0125; lamp.add(base);
    const elbow = new THREE.Vector3(0.93, DESK_Y + 0.42, -0.24);
    const rod = (a, b) => {
      const len = a.distanceTo(b);
      const m = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, len, 10), metal));
      m.position.copy(a).add(b).multiplyScalar(0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
      lamp.add(m);
    };
    rod(lampBase.clone().setY(DESK_Y + 0.02), elbow);
    rod(elbow, lampHead);
    const joint = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 10), metal); joint.position.copy(elbow); lamp.add(joint);

    const shade = new THREE.Group();
    shade.position.copy(lampHead);
    shade.lookAt(lampTarget);
    // a bell-shaped shade, open end facing the desk
    const profile = [[0.118, 0], [0.112, 0.012], [0.09, 0.045], [0.06, 0.085], [0.042, 0.115], [0.036, 0.14], [0.02, 0.152], [0, 0.155]]
      .map(([x, y]) => new THREE.Vector2(x, y));
    const outer = shadow(new THREE.Mesh(new THREE.LatheGeometry(profile, 40), std(C.brick, 0.5, 0.2)), true, false);
    outer.rotation.x = -Math.PI / 2; shade.add(outer);
    const inner = new THREE.Mesh(new THREE.LatheGeometry(profile.map((v) => v.clone().multiplyScalar(0.97)), 40), innerMat);
    inner.rotation.x = -Math.PI / 2; shade.add(inner);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.03, 16, 12), bulbMat); bulb.position.z = -0.05; shade.add(bulb);
    lamp.add(shade);
    lamp.userData.anchor = lampHead.clone().add(new THREE.Vector3(0, 0.14, 0));
  }
  scene.add(lamp);

  /* ----- notebook (interactive) ----- */
  const notebook = new THREE.Group(); notebook.userData.action = 'notebook';
  {
    const pages = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.026, 0.39), std('#EFE6D2', 0.9)));
    pages.position.y = 0.015; notebook.add(pages);
    const coverMats = [
      std(C.plum, 0.8), std(C.plum, 0.8),
      std('#FFFFFF', 0.75, 0, { map: coverTexture() }), std(C.plum, 0.8),
      std(C.plum, 0.8), std(C.plum, 0.8),
    ];
    const cover = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.305, 0.006, 0.405), coverMats));
    cover.position.y = 0.031; notebook.add(cover);
    const back = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.305, 0.005, 0.405), std(C.plum, 0.8)));
    back.position.y = 0.0025; notebook.add(back);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.04, 0.41), std(C.brick, 0.6));
    band.position.set(0.11, 0.018, 0); notebook.add(band);
    const ribbon = new THREE.Mesh(new THREE.PlaneGeometry(0.014, 0.09), std(C.marigold, 0.7, 0, { side: THREE.DoubleSide }));
    ribbon.rotation.x = -Math.PI / 2; ribbon.position.set(-0.05, 0.003, 0.235); notebook.add(ribbon);
    notebook.position.set(0.42, DESK_Y, 0.17); notebook.rotation.y = -0.22;
    notebook.userData.anchor = new THREE.Vector3(0.42, DESK_Y + 0.06, 0.17);
  }
  scene.add(notebook);

  /* ----- steel chai glass ----- */
  const steam = [];
  {
    const pts = [
      new THREE.Vector2(0.0, 0.0), new THREE.Vector2(0.027, 0.0), new THREE.Vector2(0.029, 0.004),
      new THREE.Vector2(0.035, 0.095), new THREE.Vector2(0.037, 0.1), new THREE.Vector2(0.0355, 0.1),
      new THREE.Vector2(0.0335, 0.095), new THREE.Vector2(0.027, 0.008), new THREE.Vector2(0.0, 0.008),
    ];
    const steel = std('#E4E8EA', 0.3, 0.75, { envMapIntensity: 2.4 });
    const glass = shadow(new THREE.Mesh(new THREE.LatheGeometry(pts, 40), steel));
    glass.position.set(0.18, DESK_Y, -0.16); scene.add(glass);
    const chai = new THREE.Mesh(new THREE.CircleGeometry(0.0325, 32), std('#A86A3D', 0.35));
    chai.rotation.x = -Math.PI / 2; chai.position.set(0.18, DESK_Y + 0.082, -0.16); scene.add(chai);
    if (!lite && !reducedMotion) {
      const glowT = glowTexture();
      for (let i = 0; i < 6; i++) {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, transparent: true, depthWrite: false, opacity: 0 }));
        s.userData.t = i / 6; s.position.set(0.18, DESK_Y + 0.1, -0.16);
        scene.add(s); steam.push(s);
      }
    }
  }

  /* ----- plant ----- */
  {
    const pts = [new THREE.Vector2(0, 0), new THREE.Vector2(0.065, 0), new THREE.Vector2(0.085, 0.15), new THREE.Vector2(0.092, 0.16), new THREE.Vector2(0.08, 0.16), new THREE.Vector2(0, 0.15)];
    const pot = shadow(new THREE.Mesh(new THREE.LatheGeometry(pts, 32), std(C.brick, 0.85)));
    pot.position.set(-0.86, DESK_Y, -0.3); scene.add(pot);
    const soil = new THREE.Mesh(new THREE.CircleGeometry(0.08, 24), std('#2A1A12', 1));
    soil.rotation.x = -Math.PI / 2; soil.position.set(-0.86, DESK_Y + 0.148, -0.3); scene.add(soil);
    const r = rand(5);
    const greens = ['#3E7A55', '#2F6847', '#4C8C5F', '#356F4D'];
    for (let i = 0; i < (lite ? 7 : 11); i++) {
      const h = 0.22 + r() * 0.22;
      const leaf = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.028, h, 4), std(greens[i % 4], 0.7)));
      leaf.scale.z = 0.28;
      const a = (i / 11) * Math.PI * 2;
      leaf.position.set(-0.86 + Math.cos(a) * 0.035, DESK_Y + 0.15 + h / 2, -0.3 + Math.sin(a) * 0.035);
      leaf.rotation.set(Math.sin(a) * 0.25, a, Math.cos(a) * 0.25 * -1);
      scene.add(leaf);
    }
  }

  /* ----- paper hospital token (interactive) ----- */
  const token = new THREE.Group(); token.userData.action = 'token';
  {
    const paper = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.0016, 0.158), [
      std('#FBF5E8', 0.9), std('#FBF5E8', 0.9), std('#FFFFFF', 0.85, 0, { map: tokenTexture() }), std('#FBF5E8', 0.9), std('#FBF5E8', 0.9), std('#FBF5E8', 0.9),
    ]), false, true);
    paper.position.y = 0.0012; token.add(paper);
    token.position.set(0.04, DESK_Y, 0.27); token.rotation.y = 0.42;
    token.userData.anchor = new THREE.Vector3(0.04, DESK_Y + 0.04, 0.27);
  }
  scene.add(token);

  // a pencil next to the notebook
  {
    const pencil = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.17, 6), std(C.marigold, 0.6)));
    pencil.rotation.z = Math.PI / 2; pencil.rotation.y = 0.5; pencil.position.set(0.68, DESK_Y + 0.004, 0.3); scene.add(pencil);
  }

  /* ----- lights ----- */
  const hemi = new THREE.HemisphereLight('#8C6E9C', '#0E2F33', 0.55); scene.add(hemi);
  const dusk = new THREE.DirectionalLight('#FFB283', 1.1); dusk.position.set(1.4, 2.4, -3.2); dusk.target.position.set(0.1, DESK_Y, 0.2); scene.add(dusk, dusk.target);
  const fill = new THREE.DirectionalLight('#8FB3C9', 0.22); fill.position.set(-2.5, 2.6, 3); scene.add(fill);

  const spot = new THREE.SpotLight('#FFB656', 2.2, 4, 0.78, 0.65, 2);
  spot.position.copy(lampHead); spot.target.position.copy(lampTarget);
  if (!lite) {
    spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -0.0006; spot.shadow.camera.near = 0.05; spot.shadow.camera.far = 3;
  }
  scene.add(spot, spot.target);
  const spill = new THREE.PointLight('#FFB25A', 0.55, 3.5, 2); spill.position.copy(lampHead).add(new THREE.Vector3(0, 0.1, 0.05)); scene.add(spill);

  let lampOn = true, lampLevel = 1;
  function applyLamp(k) {
    spot.intensity = 2.2 * k;
    spill.intensity = 0.55 * k;
    bulbMat.emissiveIntensity = 0.05 + 3 * k;
    innerMat.emissiveIntensity = 0.7 * k;
    hemi.intensity = 0.16 + 0.39 * k;
    fill.intensity = 0.06 + 0.16 * k;
    dusk.intensity = 0.75 + 0.35 * k;
    screenGlow.intensity = 0.7 - 0.45 * k;
    renderer.toneMappingExposure = 0.8 + 0.25 * k;
  }
  applyLamp(1);

  /* ----- dust drifting through the lamp light: a little depth for the cinematic hero ----- */
  const DUST = lite ? 90 : 220;
  const dustPos = new Float32Array(DUST * 3), dustSeed = new Float32Array(DUST);
  {
    const rd = rand(4242);
    for (let i = 0; i < DUST; i++) {
      dustPos[i * 3] = 0.05 + rd() * 1.1;
      dustPos[i * 3 + 1] = DESK_Y + 0.04 + rd() * 0.8;
      dustPos[i * 3 + 2] = -0.45 + rd() * 1.0;
      dustSeed[i] = rd() * Math.PI * 2;
    }
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({
    map: glowTexture(), color: '#FFD9A0', size: 0.016, sizeAttenuation: true,
    transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const dust = new THREE.Points(dustGeo, dustMat);
  dust.visible = !reducedMotion;
  scene.add(dust);

  /* ----- interaction ----- */
  const interactive = [monitor, notebook, token, windowGroup, lamp];
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let hovered = null, keyHot = null;
  const glowColor = new THREE.Color('#F2A21B');

  function setGlow(group, on) {
    group.traverse((o) => {
      if (!o.isMesh) return;
      for (const m of [].concat(o.material)) {
        if (!m.isMeshStandardMaterial || m === bulbMat || m === innerMat) continue;
        if (on) {
          if (!m.userData.saved) m.userData.saved = { e: m.emissive.clone(), i: m.emissiveIntensity };
          m.emissive.copy(glowColor); m.emissiveIntensity = 0.11;
        } else if (m.userData.saved) {
          m.emissive.copy(m.userData.saved.e); m.emissiveIntensity = m.userData.saved.i; delete m.userData.saved;
        }
      }
    });
  }
  function labelText(action) { return action === 'lamp' ? (lampOn ? 'Lamp · switch off' : 'Lamp · switch on') : LABELS[action]; }
  const projected = new THREE.Vector3();
  function placeLabel() {
    const target = hovered || keyHot;
    if (!target) { label.classList.remove('is-on'); return; }
    projected.copy(target.userData.anchor).project(camera);
    const w = container.clientWidth, h = container.clientHeight;
    const x = (projected.x * 0.5 + 0.5) * w, y = (-projected.y * 0.5 + 0.5) * h;
    label.textContent = labelText(target.userData.action);
    const half = label.offsetWidth / 2 + 8;
    label.style.left = `${Math.min(Math.max(x, half), w - half)}px`;
    label.style.top = `${Math.max(y, label.offsetHeight + 22)}px`;
    label.classList.add('is-on');
  }
  function pick(clientX, clientY) {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObjects(interactive, true)[0];
    if (!hit) return null;
    let o = hit.object;
    while (o && !o.userData.action) o = o.parent;
    return o;
  }
  function setHovered(group) {
    if (group === hovered) return;
    if (hovered && hovered !== keyHot) setGlow(hovered, false);
    hovered = group;
    if (hovered) setGlow(hovered, true);
    stage.classList.toggle('is-hovering', !!hovered);
    invalidate();
  }

  const canvasEl = renderer.domElement;
  let down = null;
  canvasEl.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') setHovered(pick(e.clientX, e.clientY)); });
  canvasEl.addEventListener('pointerleave', () => setHovered(null));
  canvasEl.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  canvasEl.addEventListener('pointerup', (e) => {
    if (!down) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), quick = performance.now() - down.t < 600;
    down = null;
    if (moved > 10 || !quick) return;
    stage.classList.add('is-touched');
    const g = pick(e.clientX, e.clientY);
    if (!g) return;
    if (e.pointerType !== 'mouse') { setHovered(g); setTimeout(() => setHovered(null), 900); }
    act(g.userData.action);
  });

  function act(action) {
    if (action === 'lamp') toggleLamp();
    else onAction?.(action);
  }

  /* ----- lamp ----- */
  let lampAnim = null;
  function toggleLamp(force) {
    lampOn = typeof force === 'boolean' ? force : !lampOn;
    const from = lampLevel, to = lampOn ? 1 : 0, start = performance.now(), dur = reducedMotion ? 0 : 450;
    lampAnim = (now) => {
      const t = dur ? Math.min(1, (now - start) / dur) : 1;
      // a tiny flicker when it comes on
      const flicker = lampOn && t < 0.6 && !reducedMotion ? (Math.sin(t * 60) > 0.3 ? 0.65 : 1) : 1;
      lampLevel = from + (to - from) * (1 - Math.pow(1 - t, 3));
      applyLamp(lampLevel * flicker);
      if (t >= 1) lampAnim = null;
    };
    onLamp?.(lampOn);
    invalidate();
    return lampOn;
  }

  /* ----- camera framing and parallax ----- */
  const pointer = { x: 0, y: 0 }, eased = { x: 0, y: 0 };
  function onPointer(e) {
    const r = stage.getBoundingClientRect();
    pointer.x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
    pointer.y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
  }
  if (!reducedMotion) window.addEventListener('pointermove', onPointer, { passive: true });

  const wideHero = matchMedia('(min-width: 900px)');
  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    const aspect = w / h;
    if (cinematic && wideHero.matches && aspect > 1.15) {
      // Full-screen hero: widen the frustum and render only its left part,
      // so the desk sits right of centre, beside the text.
      const shift = Math.round(w * Math.min(0.24, (aspect - 1.1) * 0.38));
      camera.aspect = (w + 2 * shift) / h;
      camera.setViewOffset(w + 2 * shift, h, 0, 0, w, h);
      camBase.set(0.06, 1.5, 2.85);
    } else {
      camera.clearViewOffset();
      camera.aspect = aspect;
      // pull back on narrow stages so the whole desk stays in frame
      const push = Math.max(0, 1.33 - aspect) * 1.5;
      camBase.set(0.06, 1.44 + push * 0.15, 2.2 + push);
    }
    camera.updateProjectionMatrix();
    invalidate();
  }
  const ro = new ResizeObserver(resize); ro.observe(container);

  /* ----- loop: renders only while the stage is on screen and the tab is visible ----- */
  let typed = reducedMotion ? CODE_LEN : 0, lastDrawn = -1, cursor = true, cursorT = 0;
  let visible = true, running = false, last = 0, dirty = true;
  // establishing shot (camera glides in once) and scroll push-in toward the window
  let dolly = reducedMotion || !cinematic ? 1 : 0, dollyOn = false, dollyT0 = 0, scrollP = 0;
  const DOLLY_FROM = new THREE.Vector3(-0.34, 0.3, 1.3);
  const lookNow = new THREE.Vector3();
  function invalidate() { dirty = true; if (!running) start(); }

  function update(dt, now) {
    let moving = false;
    if (lampAnim) { lampAnim(now); moving = true; }

    if (!reducedMotion) {
      eased.x += (pointer.x - eased.x) * Math.min(1, dt * 4);
      eased.y += (pointer.y - eased.y) * Math.min(1, dt * 4);
      if (Math.abs(pointer.x - eased.x) > 0.001 || Math.abs(pointer.y - eased.y) > 0.001) moving = true;
      shimmerTex.offset.x = (shimmerTex.offset.x + dt * 0.006) % 1;
      shimmer.material.opacity = 0.65 + Math.sin(now * 0.0012) * 0.15;
      moving = true; // river, steam and dust keep moving gently
      const pos = dustGeo.attributes.position.array;
      for (let i = 0; i < DUST; i++) {
        let y = pos[i * 3 + 1] + dt * (0.008 + (i % 5) * 0.002);
        if (y > DESK_Y + 0.86) y = DESK_Y + 0.04;
        pos[i * 3 + 1] = y;
        pos[i * 3] += Math.sin(now * 0.00035 + dustSeed[i]) * dt * 0.01;
      }
      dustGeo.attributes.position.needsUpdate = true;
      dustMat.opacity = 0.12 + 0.5 * lampLevel;
      for (const s of steam) {
        s.userData.t = (s.userData.t + dt * 0.22) % 1;
        const t = s.userData.t;
        s.position.set(0.18 + Math.sin(t * 6 + now * 0.001) * 0.012, DESK_Y + 0.1 + t * 0.22, -0.16);
        s.scale.setScalar(0.03 + t * 0.07);
        s.material.opacity = Math.sin(t * Math.PI) * 0.22 * (0.35 + lampLevel * 0.65);
      }
    }
    if (dollyOn && dolly < 1) { dolly = Math.min(1, (now - dollyT0) / 2600); moving = true; }
    const away = Math.pow(1 - dolly, 3); // ease-out
    camera.position.set(
      camBase.x + eased.x * 0.16 + DOLLY_FROM.x * away + scrollP * 0.16,
      camBase.y - eased.y * 0.07 + DOLLY_FROM.y * away + scrollP * 0.05,
      camBase.z + DOLLY_FROM.z * away - scrollP * 0.85);
    lookNow.copy(look);
    lookNow.x += scrollP * 0.1; lookNow.y += scrollP * 0.14;
    camera.lookAt(lookNow);

    // typing on the monitor
    if (typed < CODE_LEN) { typed = Math.min(CODE_LEN, typed + dt * 42); moving = true; }
    cursorT += dt;
    if (cursorT > 0.55) { cursorT = 0; cursor = !cursor; }
    const whole = Math.floor(typed);
    const blink = reducedMotion ? true : cursor;
    const key = whole * 2 + (blink ? 1 : 0);
    if (key !== lastDrawn) { editor.draw(whole, blink); lastDrawn = key; moving = true; }
    return moving;
  }

  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    const moving = update(dt, now);
    if (moving || dirty) {
      renderer.render(scene, camera);
      placeLabel();
      dirty = false;
    }
    // stop when hidden, off screen, or (with reduced motion) when nothing is changing
    if (!visible || document.hidden || (!moving && !dirty)) { running = false; return; }
    requestAnimationFrame(frame);
  }
  function start() {
    if (running || !visible || document.hidden) return;
    running = true; last = performance.now();
    requestAnimationFrame(frame);
  }

  const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) start(); }, { threshold: 0.01 });
  io.observe(stage);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });

  resize();
  editor.draw(Math.floor(typed), true);
  renderer.render(scene, camera);
  start();

  return {
    toggleLamp,
    /** Start the one-off establishing shot (the camera glides in to the desk). */
    establish() {
      if (dolly >= 1 || dollyOn) return;
      dollyOn = true; dollyT0 = performance.now(); invalidate();
    },
    /** 0 at the top of the page, 1 once the hero has scrolled away: the camera pushes toward the window. */
    setScroll(p) {
      const v = reducedMotion ? 0 : Math.max(0, Math.min(1, p));
      if (Math.abs(v - scrollP) < 0.002) return;
      scrollP = v; invalidate();
    },
    get lampOn() { return lampOn; },
    /** Highlight an object from a keyboard-focused button (null clears). */
    focus(action) {
      if (keyHot && keyHot !== hovered) setGlow(keyHot, false);
      keyHot = interactive.find((g) => g.userData.action === action) || null;
      if (keyHot) setGlow(keyHot, true);
      invalidate();
    },
  };
}
