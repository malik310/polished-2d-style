// story.js — "Rule One" (1:51 / 111s)
// Word-level synced psychological horror animation featuring Dovvi, Mom, and Best Friend.
const Q = require('../../library/world5');
const { W, H, FPS, INK, clamp, lerp, ease, ramp, kf, kick, hash, noise, mix, rgba, Camera, poly, seg, vgrad, layer, blurInto } = Q;
const { C, F, CAST } = Q;
const { blink, blend, place } = C;

const DUR = 111.0;

// Exact word-level landmarks from the user's attached audio JSON
const T = {
  intro: 0.0,
  momStrange: 2.60,
  otherWash: 4.80,
  otherTime: 7.12,
  hasRules: 9.32,
  rule1: 11.16,
  rule2: 13.70,
  rule3: 18.06,
  rule4: 21.86,
  age6: 27.48,
  age10: 29.66,
  age13: 31.90,
  laughed: 34.10,
  windowKnock: 36.04,
  disappear: 40.04,
  tonightDone: 41.98,
  partyAway: 43.82,
  handOnLock: 46.32,
  clock858: 48.20,
  momBehind: 50.52,
  notAngry: 55.14,
  shakingHands: 57.52,
  rollEyes: 59.38,
  clock859: 62.36,
  momCant: 65.50,
  dovviLaugh: 71.74,
  clock900: 75.06,
  firstKnock: 78.42,
  momFreezes: 82.54,
  voiceDoor: 84.22,
  reachLock: 90.80,
  wristGrab: 93.08,
  whisper4: 95.82,
  porchLine: 99.74,
};

// Editable on-screen text (minimal, centralized for dubbing/localization)
const TEXTS = {
  rulePrefix: 'RULE',
  rules: {
    1: 'No door after 9:00',
    2: "Don't answer unseen voices",
    3: 'Always check their shadow',
    4: 'Tell her one unseen secret',
  },
  ages: [
    { label: 'AGE 6', sub: 'It felt like a game' },
    { label: 'AGE 10', sub: 'Every family did it' },
    { label: 'AGE 13', sub: "They didn't" },
  ],
};

// Smooth lip-sync mouth helper for exact word windows
const talkEnv = (t, windows) => {
  for (const [a, b] of windows) {
    if (t >= a && t <= b) {
      const u = (t - a) / Math.max(0.05, b - a);
      const env = Math.sin(Math.min(1, u * 5) * Math.PI / 2) * Math.sin(Math.min(1, (1 - u) * 5) * Math.PI / 2);
      return env * (0.35 + 0.65 * Math.abs(Math.sin(t * 21.5)));
    }
  }
  return 0;
};

const fig = (c, who, x, y, s, pose) => {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  C.figure(c, who, pose, s);
  c.restore();
};

// ---------------- reusable atmospheric horror/home drawing helpers ----------------

function vignette(c, col = 'rgba(10,4,28,', strength = 0.55) {
  const g = c.createRadialGradient(W * 0.5, H * 0.48, H * 0.28, W * 0.5, H * 0.5, H * 0.95);
  g.addColorStop(0, col + '0)');
  g.addColorStop(1, col + strength + ')');
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
}

function woodFloor(c, yTop, night = 0.5) {
  const g = c.createLinearGradient(0, yTop, 0, H);
  g.addColorStop(0, mix('#4f3126', '#1b1428', night));
  g.addColorStop(1, mix('#2b1914', '#0b0816', night));
  c.fillStyle = g;
  c.fillRect(0, yTop, W, H - yTop);
  // Perspective planks
  c.strokeStyle = rgba('#0d0618', 0.35 + night * 0.25);
  c.lineWidth = 3;
  for (let i = -8; i <= 8; i++) {
    c.beginPath();
    c.moveTo(W / 2 + i * 95, yTop);
    c.lineTo(W / 2 + i * 260, H);
    c.stroke();
  }
  for (let r = 1; r <= 5; r++) {
    const yy = yTop + Math.pow(r / 5, 1.55) * (H - yTop);
    c.beginPath();
    c.moveTo(0, yy);
    c.lineTo(W, yy);
    c.stroke();
  }
}

function contactShadow(c, x, y, s, alpha = 0.42, stretch = 1, offX = 0, wMul = 1) {
  c.save();
  c.translate(x + offX, y - 1);
  const w = 152 * s * stretch * wMul;
  const h = Math.max(8, 22 * s);
  const g = c.createRadialGradient(0, 0, w * 0.08, 0, 0, w);
  g.addColorStop(0, rgba('#140822', alpha));
  g.addColorStop(0.55, rgba('#140822', alpha * 0.52));
  g.addColorStop(1, 'rgba(20,8,34,0)');
  c.scale(1, h / w);
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, 0, w, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function propShadow(c, x, y, rx, ry, alpha = 0.36) {
  c.save();
  const g = c.createRadialGradient(x, y, rx * 0.1, x, y, rx);
  g.addColorStop(0, rgba('#140822', alpha));
  g.addColorStop(0.6, rgba('#140822', alpha * 0.42));
  g.addColorStop(1, 'rgba(20,8,34,0)');
  c.translate(x, y);
  c.scale(1, ry / Math.max(1, rx));
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, 0, rx, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function drawFramedPhoto(c, x, y, w, h, variant, night = 0.5) {
  c.save();
  // Soft drop shadow on wall
  c.fillStyle = rgba('#0b0416', 0.34);
  c.beginPath();
  c.roundRect(x + 7, y + 9, w, h, 4);
  c.fill();
  // Frame outer
  c.fillStyle = mix(variant % 2 === 0 ? '#5c3c2e' : '#3a3040', '#1d1428', night * 0.55);
  c.strokeStyle = INK;
  c.lineWidth = 4;
  c.beginPath();
  c.roundRect(x, y, w, h, 4);
  c.fill();
  c.stroke();
  // Cream mat
  const m = Math.max(8, Math.round(Math.min(w, h) * 0.11));
  c.fillStyle = mix('#f5efe3', '#a69fb5', night * 0.48);
  c.fillRect(x + m, y + m, w - m * 2, h - m * 2);
  c.strokeStyle = rgba('#3a2a38', 0.4);
  c.lineWidth = 2;
  c.strokeRect(x + m, y + m, w - m * 2, h - m * 2);
  // Inner miniature picture
  const px = x + m + 4, py = y + m + 4, pw = w - (m + 4) * 2, ph = h - (m + 4) * 2;
  c.save();
  c.beginPath();
  c.rect(px, py, pw, ph);
  c.clip();
  if (variant === 0) {
    // Sunny family portrait silhouette
    c.fillStyle = mix('#b8d8f5', '#495a88', night * 0.55);
    c.fillRect(px, py, pw, ph);
    c.fillStyle = mix('#e8b878', '#685046', night * 0.55);
    c.fillRect(px, py + ph * 0.68, pw, ph * 0.35);
    // Mom + little Dovvi silhouettes
    c.fillStyle = mix('#7a3248', '#3c1e32', night * 0.5);
    c.beginPath(); c.arc(px + pw * 0.4, py + ph * 0.44, pw * 0.14, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.roundRect(px + pw * 0.24, py + ph * 0.56, pw * 0.32, ph * 0.4, 8); c.fill();
    c.fillStyle = mix('#e5a823', '#7a5d22', night * 0.5);
    c.beginPath(); c.roundRect(px + pw * 0.52, py + ph * 0.64, pw * 0.24, ph * 0.35, 6); c.fill();
    c.fillStyle = mix('#f0e6f5', '#8f86a6', night * 0.5);
    c.beginPath(); c.arc(px + pw * 0.64, py + ph * 0.54, pw * 0.1, 0, Math.PI * 2); c.fill();
  } else if (variant === 1) {
    // Sunset hills / lake
    const sg = c.createLinearGradient(0, py, 0, py + ph);
    sg.addColorStop(0, mix('#ffd28e', '#59426a', night * 0.6));
    sg.addColorStop(1, mix('#ef8a6c', '#3c2b4e', night * 0.6));
    c.fillStyle = sg;
    c.fillRect(px, py, pw, ph);
    c.fillStyle = mix('#fff2c4', '#b8a898', night * 0.6);
    c.beginPath(); c.arc(px + pw * 0.65, py + ph * 0.35, pw * 0.16, 0, Math.PI * 2); c.fill();
    c.fillStyle = mix('#3c5268', '#1e243a', night * 0.55);
    c.beginPath(); c.moveTo(px, py + ph * 0.72); c.quadraticCurveTo(px + pw * 0.35, py + ph * 0.45, px + pw * 0.7, py + ph * 0.74); c.lineTo(px + pw, py + ph * 0.62); c.lineTo(px + pw, py + ph); c.lineTo(px, py + ph); c.closePath(); c.fill();
  } else {
    // Cute taped kid crayon drawing
    c.fillStyle = mix('#fffaf0', '#b8b0c4', night * 0.5);
    c.fillRect(px, py, pw, ph);
    c.strokeStyle = mix('#2f78c8', '#22457a', night * 0.5);
    c.lineWidth = 3;
    c.beginPath(); c.roundRect(px + pw * 0.25, py + ph * 0.48, pw * 0.5, ph * 0.42, 3); c.stroke();
    c.fillStyle = mix('#d9483b', '#752b2e', night * 0.5);
    c.beginPath(); c.moveTo(px + pw * 0.18, py + ph * 0.5); c.lineTo(px + pw * 0.5, py + ph * 0.22); c.lineTo(px + pw * 0.82, py + ph * 0.5); c.closePath(); c.fill();
    c.fillStyle = mix('#f4be37', '#8a6f28', night * 0.5);
    c.beginPath(); c.arc(px + pw * 0.78, py + ph * 0.22, pw * 0.1, 0, Math.PI * 2); c.fill();
  }
  c.restore();
  c.restore();
}

function drawPottedPlant(c, x, y, s, night = 0.5, potCol = '#b56343') {
  c.save();
  propShadow(c, x, y + 4 * s, 68 * s, 16 * s, 0.38);
  c.translate(x, y);
  c.scale(s, s);
  // Ceramic pot
  c.fillStyle = mix(potCol, '#3e232a', night * 0.55);
  c.strokeStyle = INK;
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(-46, -98);
  c.lineTo(46, -98);
  c.lineTo(34, 0);
  c.lineTo(-34, 0);
  c.closePath();
  c.fill();
  c.stroke();
  // Pot rim
  c.fillStyle = mix(mix(potCol, '#ffffff', 0.18), '#4d2b32', night * 0.55);
  c.beginPath();
  c.roundRect(-52, -116, 104, 24, 8);
  c.fill();
  c.stroke();
  // Lush layered leaves
  const leaves = [
    [-34, -185, -0.58, 72, 26, '#38764b'],
    [32, -192, 0.55, 76, 26, '#2d6342'],
    [-58, -148, -1.05, 62, 22, '#438956'],
    [56, -150, 1.0, 62, 22, '#346d46'],
    [-10, -225, -0.16, 86, 28, '#4c995d'],
    [14, -218, 0.22, 82, 26, '#3f8452'],
    [0, -172, 0.0, 56, 24, '#5aae6a'],
  ];
  for (const [lx, ly, ang, rw, rh, col] of leaves) {
    c.save();
    c.strokeStyle = mix('#264c34', '#102022', night * 0.6);
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(0, -108);
    c.quadraticCurveTo(lx * 0.4, -135, lx, ly);
    c.stroke();
    c.translate(lx, ly);
    c.rotate(ang);
    c.fillStyle = mix(col, '#172936', night * 0.58);
    c.strokeStyle = INK;
    c.lineWidth = 4;
    c.beginPath();
    c.ellipse(0, 0, rw * 0.42, rh, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.restore();
  }
  c.restore();
}

function drawLivingWindow(c, x, y, w, h, night = 0.5, o = {}) {
  const sky = c.createLinearGradient(x, y, x, y + h);
  if (o.day) {
    sky.addColorStop(0, '#6db6f0');
    sky.addColorStop(0.65, '#bae2ff');
    sky.addColorStop(1, '#fff0c8');
  } else {
    sky.addColorStop(0, mix('#1f2f5c', '#091128', night));
    sky.addColorStop(0.6, mix('#485080', '#162448', night));
    sky.addColorStop(1, mix('#9c737c', '#20315c', night));
  }
  c.save();
  // Window exterior clipping
  c.beginPath();
  c.rect(x, y, w, h);
  c.fillStyle = sky;
  c.fill();
  c.save();
  c.clip();
  if (o.day) {
    // Sunny clouds
    c.fillStyle = 'rgba(255,255,255,0.85)';
    for (const [cx, cy, cr] of [[x + w * 0.28, y + h * 0.26, 28], [x + w * 0.36, y + h * 0.23, 36], [x + w * 0.44, y + h * 0.27, 26], [x + w * 0.78, y + h * 0.19, 24], [x + w * 0.86, y + h * 0.17, 30]]) {
      c.beginPath(); c.arc(cx, cy, cr, 0, Math.PI * 2); c.fill();
    }
    // Distant green trees
    c.fillStyle = '#4c8e50';
    for (let i = 0; i < 6; i++) {
      c.beginPath(); c.arc(x + i * (w / 4.5), y + h * 0.78, 56 + hash(i + 3) * 26, 0, Math.PI * 2); c.fill();
    }
    // Sunny yard grass
    c.fillStyle = '#73b35c';
    c.fillRect(x, y + h * 0.76, w, h * 0.28);
    // White picket fence
    c.fillStyle = '#f8f5ef';
    c.strokeStyle = 'rgba(60,55,70,0.45)';
    c.lineWidth = 2;
    c.fillRect(x, y + h * 0.74, w, 8);
    c.fillRect(x, y + h * 0.88, w, 8);
    for (let fx = x + 6; fx < x + w; fx += 26) {
      c.beginPath();
      c.moveTo(fx, y + h);
      c.lineTo(fx, y + h * 0.68);
      c.lineTo(fx + 9, y + h * 0.62);
      c.lineTo(fx + 18, y + h * 0.68);
      c.lineTo(fx + 18, y + h);
      c.closePath();
      c.fill();
      c.stroke();
    }
  } else {
    // Crescent moon & stars
    c.fillStyle = rgba('#fff3cf', clamp(night * 1.15, 0.25, 0.95));
    c.beginPath(); c.arc(x + w * 0.72, y + h * 0.22, 30, 0, Math.PI * 2); c.fill();
    c.fillStyle = mix('#1f2f5c', '#091128', night);
    c.beginPath(); c.arc(x + w * 0.77, y + h * 0.19, 25, 0, Math.PI * 2); c.fill();
    for (let i = 0; i < 8; i++) {
      c.fillStyle = rgba('#e9f0ff', 0.45 + hash(i + 9) * 0.4);
      c.beginPath(); c.arc(x + 24 + hash(i * 3) * (w - 48), y + 20 + hash(i * 5) * (h * 0.45), 2.5, 0, Math.PI * 2); c.fill();
    }
    // Neighbor house silhouette with warm window
    c.fillStyle = '#0e1730';
    c.beginPath();
    c.moveTo(x - 10, y + h * 0.72);
    c.lineTo(x + w * 0.28, y + h * 0.56);
    c.lineTo(x + w * 0.62, y + h * 0.72);
    c.lineTo(x + w * 0.62, y + h);
    c.lineTo(x - 10, y + h);
    c.closePath();
    c.fill();
    c.fillStyle = rgba('#ffd584', 0.55);
    c.fillRect(x + w * 0.24, y + h * 0.76, 32, 36);
    // Trees silhouette
    c.fillStyle = '#070e22';
    for (let i = 0; i < 5; i++) {
      c.beginPath(); c.arc(x + w * 0.55 + i * 48, y + h * 0.88, 52 + hash(i) * 24, 0, Math.PI * 2); c.fill();
    }
  }
  c.restore();

  // Window frame & mullions
  c.strokeStyle = mix('#efe7da', '#3c3452', night * 0.75);
  c.lineWidth = 14;
  c.strokeRect(x, y, w, h);
  c.strokeStyle = INK;
  c.lineWidth = 4.5;
  c.strokeRect(x, y, w, h);
  // Sill
  c.fillStyle = mix('#e4d6c4', '#382f4c', night * 0.72);
  c.fillRect(x - 18, y + h - 4, w + 36, 18);
  c.strokeRect(x - 18, y + h - 4, w + 36, 18);
  // Panes
  c.strokeStyle = mix('#e4d8c8', '#342c48', night * 0.75);
  c.lineWidth = 8;
  c.beginPath();
  c.moveTo(x + w / 2, y); c.lineTo(x + w / 2, y + h);
  c.moveTo(x, y + h * 0.52); c.lineTo(x + w, y + h * 0.52);
  c.stroke();
  c.strokeStyle = INK;
  c.lineWidth = 2.5;
  c.stroke();

  // Curtain rod + brass finials
  const ry = y - 22;
  c.strokeStyle = INK;
  c.lineWidth = 10;
  c.beginPath(); c.moveTo(x - 54, ry); c.lineTo(x + w + 54, ry); c.stroke();
  c.strokeStyle = mix('#c49844', '#634f34', night * 0.6);
  c.lineWidth = 5;
  c.stroke();
  for (const fx of [x - 58, x + w + 58]) {
    c.fillStyle = mix('#d8af52', '#6e5734', night * 0.6);
    c.strokeStyle = INK;
    c.lineWidth = 3;
    c.beginPath(); c.arc(fx, ry, 10, 0, Math.PI * 2); c.fill(); c.stroke();
  }

  // Draped pleated curtains (left & right)
  const cw = Math.max(58, w * 0.24);
  const cCol = o.curtainCol || '#7e4859';
  const cLit = o.day ? '#fff0d4' : '#8cb5ff';
  for (const side of [-1, 1]) {
    const bx = side < 0 ? x - 36 : x + w + 36;
    const inner = bx - side * cw;
    const cg = c.createLinearGradient(bx, 0, inner, 0);
    cg.addColorStop(0, mix(cCol, '#1d1228', night * 0.62));
    cg.addColorStop(0.75, mix(cCol, '#2b1b38', night * 0.45));
    cg.addColorStop(1, mix(cCol, cLit, o.day ? 0.36 : 0.2));
    c.fillStyle = cg;
    c.strokeStyle = INK;
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(bx, ry + 4);
    c.lineTo(inner, ry + 4);
    c.quadraticCurveTo(inner + side * 14, y + h * 0.55, inner - side * 10, y + h + 95);
    c.lineTo(bx + side * 8, y + h + 95);
    c.closePath();
    c.fill();
    c.stroke();
    // Pleat lines
    c.strokeStyle = rgba('#180b20', 0.35);
    c.lineWidth = 3;
    for (let f = 1; f <= 2; f++) {
      const fx = lerp(bx, inner, f / 3);
      c.beginPath();
      c.moveTo(fx, ry + 8);
      c.quadraticCurveTo(fx + side * 8, y + h * 0.55, fx - side * 6, y + h + 90);
      c.stroke();
    }
  }
  c.restore();
}

function drawSofa(c, x, y, w, h, night = 0.5, col = '#4a6b7c') {
  c.save();
  propShadow(c, x + w * 0.5, y + 6, w * 0.54, 24, 0.42);
  // Short tapered wooden legs
  c.fillStyle = mix('#5e3b29', '#241724', night * 0.6);
  c.strokeStyle = INK;
  c.lineWidth = 4;
  for (const lx of [x + 28, x + w - 48]) {
    c.beginPath();
    c.moveTo(lx, y - 34);
    c.lineTo(lx + 22, y - 34);
    c.lineTo(lx + 18, y);
    c.lineTo(lx + 4, y);
    c.closePath();
    c.fill();
    c.stroke();
  }
  const baseC = mix(col, '#1c1d34', night * 0.58);
  const hiC = mix(col, '#b8d0e0', night * 0.25);
  const dkC = mix(col, '#111022', night * 0.68);
  // Backrest
  c.fillStyle = baseC;
  c.strokeStyle = INK;
  c.lineWidth = 5;
  c.beginPath();
  c.roundRect(x + 18, y - h, w - 36, h * 0.68, 22);
  c.fill();
  c.stroke();
  // Two back cushions
  const cw = (w - 64) / 2;
  for (let i = 0; i < 2; i++) {
    const cx = x + 28 + i * (cw + 8);
    const cg = c.createLinearGradient(0, y - h + 16, 0, y - h * 0.36);
    cg.addColorStop(0, mix(hiC, baseC, 0.35));
    cg.addColorStop(1, dkC);
    c.fillStyle = cg;
    c.beginPath();
    c.roundRect(cx, y - h + 18, cw, h * 0.48, 16);
    c.fill();
    c.stroke();
  }
  // Seat deck
  c.fillStyle = baseC;
  c.beginPath();
  c.roundRect(x + 8, y - h * 0.46, w - 16, h * 0.34, 14);
  c.fill();
  c.stroke();
  // Folded throw blanket draped over right corner
  c.fillStyle = mix('#d9934c', '#5e3c2c', night * 0.58);
  c.beginPath();
  c.moveTo(x + w - 118, y - h + 22);
  c.lineTo(x + w - 48, y - h + 22);
  c.lineTo(x + w - 38, y - h * 0.22);
  c.lineTo(x + w - 108, y - h * 0.22);
  c.closePath();
  c.fill();
  c.stroke();
  // Accent pillow left
  c.fillStyle = mix('#d4a353', '#5c4630', night * 0.58);
  c.beginPath();
  c.roundRect(x + 42, y - h * 0.68, 76, 68, 14);
  c.fill();
  c.stroke();
  // Rounded left & right armrests
  for (const ax of [x, x + w - 44]) {
    c.fillStyle = mix(baseC, hiC, 0.16);
    c.beginPath();
    c.roundRect(ax, y - h * 0.68, 44, h * 0.58, 16);
    c.fill();
    c.stroke();
  }
  c.restore();
}

function drawBookshelf(c, x, y, w, h, night = 0.5, o = {}) {
  c.save();
  propShadow(c, x + w * 0.5, y + 6, w * 0.55, 18, 0.42);
  const wood = mix('#6a4532', '#261a2c', night * 0.6);
  const darkBack = mix('#3a231c', '#120b18', night * 0.65);
  c.fillStyle = wood;
  c.strokeStyle = INK;
  c.lineWidth = 5;
  c.fillRect(x, y - h, w, h);
  c.strokeRect(x, y - h, w, h);
  // Top crown cap
  c.fillStyle = mix('#7f553c', '#302238', night * 0.58);
  c.fillRect(x - 10, y - h - 14, w + 20, 18);
  c.strokeRect(x - 10, y - h - 14, w + 20, 18);
  // Recessed shelf bays
  const bays = 4;
  const pad = 16;
  const bayH = (h - pad * (bays + 1)) / bays;
  const bCols = ['#b84a42', '#3a6f94', '#d49a3a', '#4a7a56', '#7d5488', '#d6d0c0'];
  for (let b = 0; b < bays; b++) {
    const by = y - h + pad + b * (bayH + pad);
    c.fillStyle = darkBack;
    c.fillRect(x + 14, by, w - 28, bayH);
    c.strokeRect(x + 14, by, w - 28, bayH);
    if (b === bays - 1) {
      // Woven storage basket on bottom shelf
      c.fillStyle = mix('#9e744e', '#3a2b2b', night * 0.58);
      c.beginPath();
      c.roundRect(x + 26, by + 16, w - 52, bayH - 20, 8);
      c.fill();
      c.stroke();
      c.fillStyle = darkBack;
      c.beginPath(); c.roundRect(x + w * 0.5 - 22, by + 28, 44, 14, 7); c.fill();
    } else {
      let bx = x + 22;
      let bi = b * 7;
      while (bx < x + w - 42) {
        const bw = 16 + Math.round(hash(bi * 3) * 14);
        const bh = bayH * (0.58 + hash(bi * 5) * 0.3);
        const col = mix(bCols[bi % bCols.length], '#18142a', night * 0.56);
        c.fillStyle = col;
        c.strokeStyle = INK;
        c.lineWidth = 2.5;
        c.fillRect(bx, by + bayH - bh, bw, bh);
        c.strokeRect(bx, by + bayH - bh, bw, bh);
        bx += bw + 3;
        bi++;
        if (b === 1 && bx > x + w * 0.58 && bx < x + w * 0.72) bx += 18;
      }
    }
  }
  // Optional plush teddy bear sitting on top for Age-6 room
  if (o.teddy) {
    const tx = x + w * 0.55, ty = y - h - 14;
    c.fillStyle = '#b4784a';
    c.strokeStyle = INK;
    c.lineWidth = 4;
    c.beginPath(); c.ellipse(tx, ty - 26, 26, 30, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    c.beginPath(); c.arc(tx - 18, ty - 84, 10, 0, Math.PI * 2); c.fill(); c.stroke();
    c.beginPath(); c.arc(tx + 18, ty - 84, 10, 0, Math.PI * 2); c.fill(); c.stroke();
    c.beginPath(); c.arc(tx, ty - 66, 22, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = '#e6c096';
    c.beginPath(); c.ellipse(tx, ty - 60, 10, 8, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = INK;
    c.beginPath(); c.arc(tx - 7, ty - 70, 3, 0, Math.PI * 2); c.arc(tx + 7, ty - 70, 3, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(tx, ty - 63, 3.5, 0, Math.PI * 2); c.fill();
  }
  c.restore();
}

function drawConsoleAndLamp(c, x, y, w, h, night = 0.5, lampOn = 1) {
  c.save();
  propShadow(c, x + w * 0.5, y + 6, w * 0.54, 18, 0.42);
  // Warm radial lamp pool onto wall & floor behind lamp!
  const lx = x + w * 0.55, ly = y - h - 110;
  if (lampOn > 0.05) {
    const lg = c.createRadialGradient(lx, ly, 16, lx, ly, 560);
    lg.addColorStop(0, rgba('#ffe29c', 0.68 * lampOn * (1 - night * 0.2)));
    lg.addColorStop(0.32, rgba('#ffad58', 0.28 * lampOn));
    lg.addColorStop(1, 'rgba(255,165,80,0)');
    c.fillStyle = lg;
    c.beginPath();
    c.arc(lx, ly, 560, 0, Math.PI * 2);
    c.fill();
  }
  const wood = mix('#6e4835', '#2a1c2e', night * 0.58);
  c.fillStyle = wood;
  c.strokeStyle = INK;
  c.lineWidth = 4.5;
  // Legs
  for (const lx0 of [x + 18, x + w - 34]) {
    c.fillRect(lx0, y - h + 44, 16, h - 44);
    c.strokeRect(lx0, y - h + 44, 16, h - 44);
  }
  // Lower shelf
  c.fillRect(x + 18, y - 58, w - 36, 14);
  c.strokeRect(x + 18, y - 58, w - 36, 14);
  // Tabletop + drawers
  c.fillStyle = mix('#7f553c', '#332238', night * 0.56);
  c.fillRect(x - 10, y - h, w + 20, 18);
  c.strokeRect(x - 10, y - h, w + 20, 18);
  c.fillStyle = wood;
  c.fillRect(x + 6, y - h + 18, w - 12, 42);
  c.strokeRect(x + 6, y - h + 18, w - 12, 42);
  // Brass drawer pulls
  const dw = (w - 36) / 2;
  for (let i = 0; i < 2; i++) {
    c.strokeRect(x + 14 + i * (dw + 8), y - h + 26, dw, 26);
    c.fillStyle = '#d4a646';
    c.beginPath(); c.arc(x + 14 + i * (dw + 8) + dw / 2, y - h + 39, 5, 0, Math.PI * 2); c.fill(); c.stroke();
  }
  // Ceramic key bowl (left side of tabletop)
  c.fillStyle = mix('#d6d0c4', '#68627a', night * 0.5);
  c.beginPath();
  c.moveTo(x + 28, y - h - 18);
  c.lineTo(x + 96, y - h - 18);
  c.quadraticCurveTo(x + 88, y - h, x + 62, y - h);
  c.quadraticCurveTo(x + 36, y - h, x + 28, y - h - 18);
  c.closePath();
  c.fill();
  c.stroke();
  // Little brass keys peeking out
  c.strokeStyle = '#e0b850';
  c.lineWidth = 4;
  c.beginPath(); c.moveTo(x + 56, y - h - 14); c.lineTo(x + 76, y - h - 28); c.stroke();

  // Table lamp base & stem
  c.fillStyle = mix('#3c6878', '#203248', night * 0.5);
  c.strokeStyle = INK;
  c.lineWidth = 4;
  c.beginPath();
  c.ellipse(lx, y - h - 42, 26, 42, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.fillStyle = mix('#d8b058', '#6e5a3a', night * 0.5);
  c.fillRect(lx - 7, y - h - 98, 14, 24);
  c.strokeRect(lx - 7, y - h - 98, 14, 24);
  // Warm pleated lamp shade
  const shG = c.createLinearGradient(0, ly - 58, 0, ly + 18);
  shG.addColorStop(0, lampOn > 0.1 ? mix('#fff2c4', '#e8ba78', night * 0.25) : '#c8bca8');
  shG.addColorStop(1, lampOn > 0.1 ? mix('#ffcf78', '#e69d52', night * 0.2) : '#9c9282');
  c.fillStyle = shG;
  c.beginPath();
  c.moveTo(lx - 38, ly - 52);
  c.lineTo(lx + 38, ly - 52);
  c.lineTo(lx + 62, ly + 22);
  c.lineTo(lx - 62, ly + 22);
  c.closePath();
  c.fill();
  c.stroke();
  c.restore();
}

function drawShoeTray(c, x, y, night = 0.5, kidSize = false) {
  c.save();
  propShadow(c, x, y + 6, 118, 16, 0.42);
  // Low wooden/rubber boot tray
  c.fillStyle = mix('#3a333c', '#181424', night * 0.55);
  c.strokeStyle = INK;
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(x - 102, y - 16);
  c.lineTo(x + 102, y - 16);
  c.lineTo(x + 116, y + 10);
  c.lineTo(x - 116, y + 10);
  c.closePath();
  c.fill();
  c.stroke();
  // Pair 1: Red/white sneakers (Dovvi)
  const sc = kidSize ? 0.78 : 0.92;
  for (const sx of [x - 68, x - 30]) {
    c.save();
    c.translate(sx, y - 2);
    c.scale(sc, sc);
    c.fillStyle = mix('#d9483b', '#6d2a30', night * 0.55);
    c.strokeStyle = INK;
    c.lineWidth = 3.5;
    c.beginPath();
    c.moveTo(-16, -2); c.quadraticCurveTo(-18, -32, 0, -34); c.quadraticCurveTo(18, -32, 22, -10); c.lineTo(24, -2); c.closePath();
    c.fill(); c.stroke();
    c.fillStyle = mix('#f4f2ee', '#9894a8', night * 0.55);
    c.fillRect(-17, -6, 42, 7);
    c.strokeRect(-17, -6, 42, 7);
    c.restore();
  }
  // Pair 2: Brown leather ankle boots (Mom)
  for (const bx of [x + 28, x + 68]) {
    c.save();
    c.translate(bx, y - 2);
    c.fillStyle = mix('#6a4634', '#2e1e24', night * 0.55);
    c.strokeStyle = INK;
    c.lineWidth = 3.5;
    c.beginPath();
    c.moveTo(-16, -2); c.lineTo(-14, -42); c.lineTo(8, -42); c.lineTo(12, -18); c.lineTo(26, -12); c.lineTo(26, -2); c.closePath();
    c.fill(); c.stroke();
    c.fillStyle = '#241a24';
    c.fillRect(-16, -5, 43, 6);
    c.restore();
  }
  c.restore();
}

function drawCoatRack(c, x, y, night = 0.5) {
  c.save();
  // Wood peg rail
  c.fillStyle = mix('#5e3d2d', '#241826', night * 0.6);
  c.strokeStyle = INK;
  c.lineWidth = 4;
  c.beginPath();
  c.roundRect(x, y, 210, 30, 6);
  c.fill();
  c.stroke();
  // Hanging navy jacket (left peg)
  c.fillStyle = mix('#2d4a6e', '#142038', night * 0.55);
  c.beginPath();
  c.moveTo(x + 42, y + 18);
  c.quadraticCurveTo(x + 8, y + 65, x + 12, y + 195);
  c.lineTo(x + 76, y + 195);
  c.quadraticCurveTo(x + 78, y + 65, x + 42, y + 18);
  c.closePath();
  c.fill();
  c.stroke();
  // Hanging canvas tote bag (right peg)
  c.fillStyle = mix('#d6c6a8', '#564e5a', night * 0.55);
  c.beginPath();
  c.roundRect(x + 126, y + 86, 62, 74, 8);
  c.fill();
  c.stroke();
  c.strokeStyle = mix('#b8a484', '#463e4a', night * 0.55);
  c.lineWidth = 6;
  c.beginPath();
  c.moveTo(x + 140, y + 88); c.quadraticCurveTo(x + 157, y + 20, x + 174, y + 88);
  c.stroke();
  // Brass pegs
  c.fillStyle = '#c89b3b';
  c.strokeStyle = INK;
  c.lineWidth = 3;
  for (const px of [x + 42, x + 102, x + 158]) {
    c.beginPath(); c.arc(px, y + 16, 7, 0, Math.PI * 2); c.fill(); c.stroke();
  }
  c.restore();
}

function drawEntryway(c, t, o = {}) {
  const night = o.night ?? 0.55;
  const porchGlow = o.porchGlow ?? 1;
  const shakeX = o.shakeX ?? 0;
  const shakeY = o.shakeY ?? 0;
  const doorShift = o.doorShift ?? 0;
  const doorOpen = o.doorOpen ?? false;
  const clockH = o.clockH ?? 8;
  const clockM = o.clockM ?? 58;
  const clockSec = o.clockSec ?? (t * 6) % 60;
  const floorY = H * 0.77;

  c.save();
  c.translate(shakeX, shakeY);

  // ---- BACKGROUND: wallpapered back wall, molding, baseboard, wainscoting ----
  const wg = c.createLinearGradient(0, 0, 0, floorY);
  wg.addColorStop(0, mix('#856f7c', '#1e1938', night));
  wg.addColorStop(0.55, mix('#a68b8d', '#2b224a', night));
  wg.addColorStop(1, mix('#6d5662', '#17122b', night));
  c.fillStyle = wg;
  c.fillRect(-40, -40, W + 80, floorY + 50);

  // Subtle vertical wallpaper stripes (prevents plain flat wall)
  c.fillStyle = rgba('#fff3e4', lerp(0.08, 0.03, night));
  for (let sx = 0; sx < W + 60; sx += 72) {
    c.fillRect(sx, 0, 28, H * 0.58);
  }
  // Crown molding
  c.fillStyle = mix('#e4d5c4', '#2e2644', night * 0.72);
  c.fillRect(-40, 0, W + 80, 26);
  c.strokeStyle = INK;
  c.lineWidth = 3.5;
  c.beginPath(); c.moveTo(-40, 26); c.lineTo(W + 40, 26); c.stroke();

  // Paneled wainscoting + chair rail + baseboard
  c.fillStyle = mix('#6a4f54', '#18122b', night * 0.78);
  c.fillRect(-40, H * 0.58, W + 80, floorY - H * 0.58);
  c.fillStyle = mix('#e0d0be', '#32294a', night * 0.74);
  c.fillRect(-40, H * 0.58 - 10, W + 80, 16);
  c.strokeStyle = INK;
  c.lineWidth = 4;
  c.strokeRect(-40, H * 0.58 - 10, W + 80, 16);
  // Subtle recessed wainscoting frames
  c.strokeStyle = rgba('#140a20', 0.34);
  c.lineWidth = 3.5;
  for (let wx = 40; wx < W - 80; wx += 220) {
    c.strokeRect(wx, H * 0.61, 180, floorY - H * 0.65);
  }
  // Baseboard
  c.fillStyle = mix('#dfd0be', '#28203c', night * 0.76);
  c.fillRect(-40, floorY - 22, W + 80, 22);
  c.strokeStyle = INK;
  c.lineWidth = 3.5;
  c.beginPath(); c.moveTo(-40, floorY - 22); c.lineTo(W + 40, floorY - 22); c.stroke();

  // Hardwood floor
  woodFloor(c, floorY, night);

  // Woven living-room area rug (left-center midground)
  c.save();
  const rgX = 350, rgY = floorY + 75;
  c.fillStyle = mix('#7e3d42', '#2f1c30', night * 0.56);
  c.strokeStyle = INK;
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(rgX - 280, rgY - 30);
  c.lineTo(rgX + 260, rgY - 30);
  c.lineTo(rgX + 350, rgY + 125);
  c.lineTo(rgX - 380, rgY + 125);
  c.closePath();
  c.fill();
  c.stroke();
  c.strokeStyle = mix('#e4c082', '#5b4c5e', night * 0.58);
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(rgX - 252, rgY - 14);
  c.lineTo(rgX + 234, rgY - 14);
  c.lineTo(rgX + 312, rgY + 106);
  c.lineTo(rgX - 340, rgY + 106);
  c.closePath();
  c.stroke();
  c.restore();

  // Coir welcome doormat in front of door
  const dmX = W / 2, dmY = H * 0.822;
  c.save();
  c.fillStyle = mix('#9c6e42', '#3a2626', night * 0.56);
  c.strokeStyle = INK;
  c.lineWidth = 4.5;
  c.beginPath();
  c.moveTo(dmX - 180, dmY - 24);
  c.lineTo(dmX + 180, dmY - 24);
  c.lineTo(dmX + 236, dmY + 34);
  c.lineTo(dmX - 236, dmY + 34);
  c.closePath();
  c.fill();
  c.stroke();
  c.strokeStyle = rgba('#2d1b18', 0.45);
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(dmX - 160, dmY - 12); c.lineTo(dmX + 160, dmY - 12);
  c.lineTo(dmX + 206, dmY + 22); c.lineTo(dmX - 206, dmY + 22);
  c.closePath();
  c.stroke();
  c.restore();

  // Left-wall living room window + pleated curtains (cool night moonlight source)
  drawLivingWindow(c, 152, 165, 290, 315, night, { curtainCol: '#5d4260' });
  // Cool blue moonlight wash softened below window sill onto sofa/floor
  const mlG = c.createLinearGradient(290, 488, 520, H * 0.96);
  mlG.addColorStop(0, 'rgba(139,184,255,0)');
  mlG.addColorStop(0.24, rgba('#8bb8ff', 0.12 * (0.5 + night * 0.5)));
  mlG.addColorStop(0.68, rgba('#8bb8ff', 0.08 * (0.5 + night * 0.5)));
  mlG.addColorStop(1, 'rgba(139,184,255,0)');
  c.fillStyle = mlG;
  c.beginPath();
  c.moveTo(156, 488); c.lineTo(438, 488); c.lineTo(720, H); c.lineTo(80, H);
  c.closePath();
  c.fill();

  // Framed family photo gallery (left of door & right of clock)
  drawFramedPhoto(c, 505, 232, 92, 114, 0, night);
  drawFramedPhoto(c, 514, 372, 108, 86, 1, night);
  drawFramedPhoto(c, 1538, 210, 120, 96, 1, night);
  drawFramedPhoto(c, 1554, 336, 92, 116, 0, night);

  // Coat rack & hanging jacket/tote on right side between door and console
  drawCoatRack(c, 1230, 445, night);

  // ---- FRONT DOOR & SIDELIGHT ----
  const dw = 420, dh = 690, dx = W / 2 - dw / 2 + doorShift, dy = floorY - dh;
  const sgx = dx - 110, sgw = 82;
  c.fillStyle = mix('#e4d5c4', '#261e38', night * 0.72);
  c.strokeStyle = INK;
  c.lineWidth = 5;
  c.fillRect(sgx - 14, dy - 18, sgw + 28, dh + 18);
  c.strokeRect(sgx - 14, dy - 18, sgw + 28, dh + 18);
  const glg = c.createLinearGradient(sgx, dy, sgx + sgw, dy + dh * 0.72);
  glg.addColorStop(0, rgba('#ffd78c', 0.25 + porchGlow * 0.34));
  glg.addColorStop(0.55, rgba('#7ea8ee', 0.28));
  glg.addColorStop(1, rgba('#141838', 0.88));
  c.fillStyle = glg;
  c.fillRect(sgx, dy + 24, sgw, dh * 0.66);
  c.strokeRect(sgx, dy + 24, sgw, dh * 0.66);
  // Sidelight mullions
  c.strokeStyle = INK;
  c.lineWidth = 3.5;
  for (let m = 1; m <= 3; m++) {
    const my = dy + 24 + (dh * 0.66) * (m / 4);
    c.beginPath(); c.moveTo(sgx, my); c.lineTo(sgx + sgw, my); c.stroke();
  }

  // Main door casing
  c.fillStyle = mix('#e4d5c4', '#28203c', night * 0.72);
  c.strokeStyle = INK;
  c.lineWidth = 5.5;
  c.fillRect(dx - 24, dy - 24, dw + 48, dh + 24);
  c.strokeRect(dx - 24, dy - 24, dw + 48, dh + 24);

  // Door slab
  const dg = c.createLinearGradient(dx, dy, dx + dw, dy + dh);
  dg.addColorStop(0, mix('#7a4633', '#3b2430', night * 0.8));
  dg.addColorStop(0.5, mix('#633627', '#291924', night * 0.82));
  dg.addColorStop(1, mix('#47251b', '#180f1a', night * 0.85));
  c.fillStyle = doorOpen ? '#080614' : dg;
  c.fillRect(dx, dy, dw, dh);
  c.strokeRect(dx, dy, dw, dh);

  if (!doorOpen) {
    // Raised wood panels + bevel highlights
    for (const [px, py, pw, ph] of [
      [dx + 44, dy + 48, 146, 220],
      [dx + 230, dy + 48, 146, 220],
      [dx + 44, dy + 320, 146, 290],
      [dx + 230, dy + 320, 146, 290],
    ]) {
      c.fillStyle = rgba('#000000', 0.16);
      c.fillRect(px, py, pw, ph);
      c.strokeStyle = rgba('#14081a', 0.62);
      c.lineWidth = 5;
      c.strokeRect(px, py, pw, ph);
      c.strokeStyle = rgba('#d89c78', 0.14);
      c.lineWidth = 2.5;
      c.strokeRect(px + 8, py + 8, pw - 16, ph - 16);
    }
    // Brass kickplate
    c.fillStyle = mix('#b89242', '#4c3e26', night * 0.6);
    c.strokeStyle = INK;
    c.lineWidth = 3.5;
    c.fillRect(dx + 22, dy + dh - 52, dw - 44, 34);
    c.strokeRect(dx + 22, dy + dh - 52, dw - 44, 34);
    // Brass peephole
    c.fillStyle = '#e0b854';
    c.lineWidth = 4;
    c.beginPath(); c.arc(dx + dw / 2, dy + 230, 11, 0, Math.PI * 2); c.fill(); c.stroke();
    // Realistic brushed-brass escutcheon deadbolt + horizontal lever handle (no burger shapes!)
    const lx = dx + dw - 62, ly = dy + dh * 0.52;
    const brassDark = mix('#9e7428', '#42321b', night * 0.55);
    const brassMid = mix('#d6a844', '#6b5328', night * 0.48);
    const brassHi = mix('#fae08c', '#9c8044', night * 0.4);
    // Cast shadow behind hardware
    c.fillStyle = rgba('#0b0512', 0.42);
    c.beginPath(); c.roundRect(lx - 15, ly - 102, 34, 62, 16); c.fill();
    c.beginPath(); c.arc(lx + 3, ly + 4, 21, 0, Math.PI * 2); c.fill();
    // Vertical brass deadbolt plate + small mounting screws + angled thumb-turn
    c.fillStyle = brassMid;
    c.strokeStyle = INK;
    c.lineWidth = 3;
    c.beginPath(); c.roundRect(lx - 17, ly - 104, 34, 58, 15); c.fill(); c.stroke();
    c.fillStyle = brassDark;
    c.beginPath(); c.arc(lx, ly - 94, 2.6, 0, Math.PI * 2); c.arc(lx, ly - 56, 2.6, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(lx, ly - 75, 11, 0, Math.PI * 2); c.fill(); c.stroke();
    c.save();
    c.translate(lx, ly - 75);
    c.rotate(-0.42);
    c.fillStyle = brassHi;
    c.strokeStyle = INK;
    c.lineWidth = 2.6;
    c.beginPath(); c.roundRect(-16, -4.5, 32, 9, 4); c.fill(); c.stroke();
    c.restore();
    // Round rosette backplate + keyhole accent + sleek horizontal lever handle pointing inward
    c.fillStyle = brassMid;
    c.strokeStyle = INK;
    c.lineWidth = 3;
    c.beginPath(); c.arc(lx, ly, 20, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = brassDark;
    c.beginPath(); c.arc(lx, ly, 10, 0, Math.PI * 2); c.fill();
    // Lever shadow
    c.fillStyle = rgba('#0b0512', 0.36);
    c.beginPath(); c.roundRect(lx - 58, ly - 2, 62, 14, 7); c.fill();
    // Lever bar
    const lg = c.createLinearGradient(0, ly - 9, 0, ly + 8);
    lg.addColorStop(0, brassHi);
    lg.addColorStop(0.55, brassMid);
    lg.addColorStop(1, brassDark);
    c.fillStyle = lg;
    c.strokeStyle = INK;
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(lx + 6, ly - 8);
    c.lineTo(lx - 52, ly - 6);
    c.quadraticCurveTo(lx - 60, ly - 5, lx - 60, ly + 1);
    c.quadraticCurveTo(lx - 60, ly + 7, lx - 52, ly + 8);
    c.lineTo(lx + 6, ly + 7);
    c.quadraticCurveTo(lx + 11, ly, lx + 6, ly - 8);
    c.closePath();
    c.fill();
    c.stroke();
  }

  // Light switch plate right beside door
  c.fillStyle = mix('#ede6dc', '#5b566c', night * 0.65);
  c.strokeStyle = INK;
  c.lineWidth = 2.5;
  c.fillRect(dx + dw + 38, dy + 356, 30, 46);
  c.strokeRect(dx + dw + 38, dy + 356, 30, 46);
  c.fillRect(dx + dw + 49, dy + 370, 8, 18);

  // Signature golden porch light slit under door (completely unbroken)
  if (porchGlow > 0.01) {
    const sy = floorY - 4;
    const beamG = c.createLinearGradient(0, sy, 0, sy + 148);
    beamG.addColorStop(0, rgba('#ffe69b', 0.78 * porchGlow));
    beamG.addColorStop(0.28, rgba('#ffbe58', 0.28 * porchGlow));
    beamG.addColorStop(1, 'rgba(255,190,88,0)');
    c.fillStyle = beamG;
    c.beginPath();
    c.moveTo(dx + 4, sy);
    c.lineTo(dx + dw - 4, sy);
    c.lineTo(dx + dw + 150, sy + 148);
    c.lineTo(dx - 150, sy + 148);
    c.closePath();
    c.fill();
    c.fillStyle = rgba('#fff7d6', 0.96 * porchGlow);
    c.fillRect(dx + 4, sy - 2, dw - 8, 9);
  }

  // ---- MIDGROUND FURNITURE & PROPS ----
  // Left sofa under the window
  drawSofa(c, 34, floorY + 26, 424, 220, night, '#456a7c');
  // Shoes neatly placed on tray beside the door — 100% unobstructed!
  c.save();
  c.translate(546, floorY + 34);
  c.scale(0.84, 0.84);
  drawShoeTray(c, 0, 0, night, false);
  c.restore();
  // Right console table + warm glowing table lamp (key warm light source!)
  drawConsoleAndLamp(c, 1296, floorY + 28, 298, 200, night, 1);
  // Potted houseplant neatly framing the gap between console and bookshelf
  drawPottedPlant(c, 1652, floorY + 34, 0.62, night, '#b56343');
  // Tall bookshelf on far right edge framing the hallway
  drawBookshelf(c, 1708, floorY + 34, 194, 520, night);

  // Hanging ornate wall clock (right side of door above console)
  if (o.showClock !== false) {
    drawClock(c, 1358, 250, 86, clockH, clockM, clockSec, night);
  }

  c.restore();
}

function drawEntrywayForeground(c, night = 0.55) {
  // Subtle grounded foreground plant fronds in bottom corners (never overlaps faces/feet!)
  c.save();
  c.globalAlpha = 0.88;
  drawPottedPlant(c, 36, H + 115, 1.38, night + 0.15, '#7a3f30');
  drawPottedPlant(c, W - 26, H + 125, 1.28, night + 0.15, '#59332b');
  c.restore();
}

function drawAge6Room(c, t) {
  const floorY = H * 0.77;
  // ---- BACKGROUND: warm sunny butter-cream suburban living room ----
  const wg = c.createLinearGradient(0, 0, 0, floorY);
  wg.addColorStop(0, '#ffe9bd');
  wg.addColorStop(0.65, '#f6d4a4');
  wg.addColorStop(1, '#deb282');
  c.fillStyle = wg;
  c.fillRect(0, 0, W, floorY + 10);

  // Subtle cream vertical wallpaper stripes
  c.fillStyle = 'rgba(255,250,235,0.28)';
  for (let sx = 0; sx < W + 40; sx += 76) c.fillRect(sx, 0, 32, H * 0.58);

  // Crown molding & wainscot trim
  c.fillStyle = '#fff5e4';
  c.fillRect(0, 0, W, 24);
  c.strokeStyle = INK;
  c.lineWidth = 3.5;
  c.beginPath(); c.moveTo(0, 24); c.lineTo(W, 24); c.stroke();
  c.fillStyle = '#e5bd90';
  c.fillRect(0, H * 0.59, W, floorY - H * 0.59);
  c.fillStyle = '#fff4e2';
  c.fillRect(0, H * 0.59 - 10, W, 16);
  c.strokeRect(-4, H * 0.59 - 10, W + 8, 16);
  c.fillStyle = '#f5e4cc';
  c.fillRect(0, floorY - 22, W, 22);
  c.beginPath(); c.moveTo(0, floorY - 22); c.lineTo(W, floorY - 22); c.stroke();

  // Warm honey hardwood floor
  woodFloor(c, floorY, 0.08);

  // Cozy braided round rug in center
  c.save();
  const rx = 940, ry = floorY + 95;
  c.fillStyle = '#b95c4e';
  c.strokeStyle = INK;
  c.lineWidth = 4.5;
  c.beginPath(); c.ellipse(rx, ry, 460, 108, 0, 0, Math.PI * 2); c.fill(); c.stroke();
  c.fillStyle = '#e5b869';
  c.beginPath(); c.ellipse(rx, ry, 365, 84, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#739b8e';
  c.beginPath(); c.ellipse(rx, ry, 260, 58, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#f2dec0';
  c.beginPath(); c.ellipse(rx, ry, 145, 32, 0, 0, Math.PI * 2); c.fill();
  c.restore();

  // Sunlit backyard window + curtains (left-center — primary golden light source!)
  drawLivingWindow(c, 165, 166, 440, 360, 0, { day: true, curtainCol: '#d97a5b' });

  // Framed family photo + kid's taped crayon house drawing
  drawFramedPhoto(c, 690, 200, 126, 150, 0, 0);
  drawFramedPhoto(c, 855, 240, 114, 138, 2, 0);

  // Classic wooden afternoon wall clock (4:15 — foreshadows the 9:00 rule playfully!)
  drawClock(c, 1230, 225, 82, 4, 15, (t * 2) % 60, 0.02);

  // Front door at far right (connects Age 6 "game" straight to the door rule!)
  const dx = 1480, dy = floorY - 650, dw = 340, dh = 650;
  c.fillStyle = '#f6ebdc';
  c.strokeStyle = INK;
  c.lineWidth = 5;
  c.fillRect(dx - 20, dy - 20, dw + 40, dh + 20);
  c.strokeRect(dx - 20, dy - 20, dw + 40, dh + 20);
  c.fillStyle = '#9e5d3e';
  c.fillRect(dx, dy, dw, dh);
  c.strokeRect(dx, dy, dw, dh);
  c.strokeStyle = 'rgba(40,18,16,0.45)';
  c.lineWidth = 4;
  c.strokeRect(dx + 38, dy + 44, 116, 210);
  c.strokeRect(dx + 186, dy + 44, 116, 210);
  c.strokeRect(dx + 38, dy + 298, 116, 286);
  c.strokeRect(dx + 186, dy + 298, 116, 286);
  c.fillStyle = '#e2b84c';
  c.strokeStyle = INK;
  c.beginPath(); c.arc(dx + 46, dy + dh * 0.52, 18, 0, Math.PI * 2); c.fill(); c.stroke();
  // Little welcome mat & tiny sneakers + mom boots by the door
  drawShoeTray(c, 1650, floorY + 26, 0.05, true);

  // ---- MIDGROUND FURNITURE & TOYS ----
  // Bookshelf with plush teddy bear (left corner)
  drawBookshelf(c, 42, floorY + 22, 196, 480, 0.04, { teddy: true });
  // Cozy warm sofa behind Dovvi & Mom
  drawSofa(c, 260, floorY + 22, 470, 218, 0.04, '#5a8a8e');
  // Potted sunlit plant right beside the sofa
  drawPottedPlant(c, 1368, floorY + 34, 0.72, 0.02, '#c8724c');

  // Wooden toy chest with bright red toy truck + recessed panel detailing
  const tx = 278, ty = floorY + 128;
  propShadow(c, tx + 96, ty + 4, 112, 18, 0.3);
  c.fillStyle = '#c88c4b';
  c.strokeStyle = INK;
  c.lineWidth = 4.5;
  c.beginPath(); c.roundRect(tx, ty - 96, 192, 96, 8); c.fill(); c.stroke();
  c.strokeStyle = 'rgba(72,38,18,0.45)';
  c.lineWidth = 3.5;
  c.strokeRect(tx + 18, ty - 80, 72, 64);
  c.strokeRect(tx + 102, ty - 80, 72, 64);
  c.fillStyle = '#d4a646';
  c.strokeStyle = INK;
  c.lineWidth = 2.5;
  c.fillRect(tx + 82, ty - 92, 28, 12); c.strokeRect(tx + 82, ty - 92, 28, 12);
  c.fillStyle = '#dca25c';
  c.lineWidth = 4.5;
  c.beginPath(); c.roundRect(tx - 8, ty - 114, 208, 22, 6); c.fill(); c.stroke();
  // Red toy truck on top
  c.fillStyle = '#d9483b';
  c.fillRect(tx + 54, ty - 142, 70, 28);
  c.strokeRect(tx + 54, ty - 142, 70, 28);
  c.fillRect(tx + 96, ty - 166, 36, 26);
  c.strokeRect(tx + 96, ty - 166, 36, 26);
  c.fillStyle = '#d8eefc';
  c.fillRect(tx + 104, ty - 160, 20, 14);
  c.strokeRect(tx + 104, ty - 160, 20, 14);
  c.fillStyle = '#33363f';
  c.beginPath(); c.arc(tx + 72, ty - 114, 11, 0, Math.PI * 2); c.arc(tx + 112, ty - 114, 11, 0, Math.PI * 2); c.fill(); c.stroke();

  // Wooden building blocks stacked neatly on the rug (clean breathing room from Dovvi's shoes)
  const blocks = [
    [548, floorY + 112, 48, '#d9483b', 'A'],
    [603, floorY + 112, 48, '#2b7cc8', 'B'],
    [575, floorY + 64, 48, '#f0b83a', 'C'],
  ];
  for (const [bx, by, bs, col, ch] of blocks) {
    propShadow(c, bx + bs / 2, by + 3, bs * 0.65, 9, 0.25);
    c.fillStyle = col;
    c.strokeStyle = INK;
    c.lineWidth = 3.5;
    c.beginPath(); c.roundRect(bx, by - bs, bs, bs, 6); c.fill(); c.stroke();
    c.fillStyle = '#fff9ee';
    c.font = '800 28px "Fira Sans", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(ch, bx + bs / 2, by - bs / 2 + 2);
  }

  // Low foreground wooden play table / drawing pad (far right-bottom edge, doesn't block characters)
  const cbx = 1230, cby = H - 10;
  propShadow(c, cbx + 150, cby - 4, 180, 22, 0.28);
  c.fillStyle = '#b87f48';
  c.strokeStyle = INK;
  c.lineWidth = 4.5;
  c.fillRect(cbx + 26, cby - 88, 22, 86); c.strokeRect(cbx + 26, cby - 88, 22, 86);
  c.fillRect(cbx + 250, cby - 88, 22, 86); c.strokeRect(cbx + 250, cby - 88, 22, 86);
  c.fillRect(cbx + 48, cby - 62, 202, 14); c.strokeRect(cbx + 48, cby - 62, 202, 14);
  c.fillStyle = '#dca25c';
  c.beginPath(); c.roundRect(cbx, cby - 108, 300, 26, 8); c.fill(); c.stroke();
  // Drawing paper + crayon cup on table
  c.fillStyle = '#fffdf8';
  c.fillRect(cbx + 46, cby - 120, 146, 14); c.strokeRect(cbx + 46, cby - 120, 146, 14);
  c.fillStyle = '#4e7b8e';
  c.beginPath(); c.roundRect(cbx + 216, cby - 150, 44, 42, 6); c.fill(); c.stroke();
  for (const [ox, col] of [[220, '#d9483b'], [233, '#2b7cc8'], [246, '#3a9c54']]) {
    c.fillStyle = col;
    c.fillRect(cbx + ox, cby - 166, 9, 20);
    c.strokeRect(cbx + ox, cby - 166, 9, 20);
  }

  // Soft diagonal golden afternoon sunbeam streaming from the window
  const sunG = c.createLinearGradient(280, 140, 1200, H);
  sunG.addColorStop(0, 'rgba(255,244,196,0.34)');
  sunG.addColorStop(0.55, 'rgba(255,232,168,0.14)');
  sunG.addColorStop(1, 'rgba(255,232,168,0)');
  c.fillStyle = sunG;
  c.beginPath();
  c.moveTo(165, 130); c.lineTo(605, 130); c.lineTo(1320, H); c.lineTo(520, H);
  c.closePath();
  c.fill();
}

function drawClock(c, x, y, r, h, m, sec, night = 0.5, pulse = 0) {
  c.save();
  c.translate(x, y);
  // Outer rim glow for dramatic beats (8:58 / 8:59 / 9:00)
  if (pulse > 0.01) {
    const pg = c.createRadialGradient(0, 0, r * 0.8, 0, 0, r * 1.9);
    pg.addColorStop(0, rgba('#ff4d6d', 0.45 * pulse));
    pg.addColorStop(1, 'rgba(255,77,109,0)');
    c.fillStyle = pg;
    c.beginPath();
    c.arc(0, 0, r * 1.9, 0, Math.PI * 2);
    c.fill();
  }
  // Rim
  c.fillStyle = mix('#5e3b2d', '#241a35', night * 0.6);
  c.strokeStyle = INK;
  c.lineWidth = Math.max(4, r * 0.065);
  c.beginPath();
  c.arc(0, 0, r * 1.12, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Face
  const fg = c.createRadialGradient(-r * 0.2, -r * 0.25, r * 0.1, 0, 0, r);
  fg.addColorStop(0, mix('#fff9eb', '#d8dcf0', night * 0.5));
  fg.addColorStop(1, mix('#dfd1b8', '#9ea6cc', night * 0.55));
  c.fillStyle = fg;
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Ticks & 12/3/6/9
  c.strokeStyle = INK;
  c.fillStyle = INK;
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
    const major = i % 5 === 0;
    c.lineWidth = major ? Math.max(2.5, r * 0.045) : Math.max(1.2, r * 0.018);
    const r0 = r * (major ? 0.8 : 0.88);
    c.beginPath();
    c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
    c.lineTo(Math.cos(a) * r * 0.94, Math.sin(a) * r * 0.94);
    c.stroke();
  }
  c.font = `800 ${Math.round(r * 0.26)}px "Fira Sans", sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('12', 0, -r * 0.64);
  c.fillText('3', r * 0.66, 0);
  c.fillText('6', 0, r * 0.66);
  c.fillText('9', -r * 0.64, 0);

  // Hour hand
  const ha = ((h % 12) + m / 60) / 12 * Math.PI * 2 - Math.PI / 2;
  c.strokeStyle = INK;
  c.lineCap = 'round';
  c.lineWidth = Math.max(4, r * 0.085);
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(Math.cos(ha) * r * 0.5, Math.sin(ha) * r * 0.5);
  c.stroke();

  // Minute hand
  const ma = ((m + sec / 60) / 60) * Math.PI * 2 - Math.PI / 2;
  c.lineWidth = Math.max(3, r * 0.06);
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(Math.cos(ma) * r * 0.74, Math.sin(ma) * r * 0.74);
  c.stroke();

  // Red second hand
  const sa = (Math.floor(sec) / 60) * Math.PI * 2 - Math.PI / 2;
  c.strokeStyle = '#d9384a';
  c.lineWidth = Math.max(2, r * 0.028);
  c.beginPath();
  c.moveTo(-Math.cos(sa) * r * 0.16, -Math.sin(sa) * r * 0.16);
  c.lineTo(Math.cos(sa) * r * 0.82, Math.sin(sa) * r * 0.82);
  c.stroke();

  // Center pin
  c.fillStyle = INK;
  c.beginPath();
  c.arc(0, 0, r * 0.075, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function drawRuleBadge(c, num, subtitle, a = 1, accent = '#5fe0f5') {
  if (a <= 0.01) return;
  c.save();
  c.globalAlpha = a;
  c.translate(50, 32);
  c.fillStyle = 'rgba(14, 10, 32, 0.94)';
  c.strokeStyle = accent;
  c.lineWidth = 4;
  c.beginPath();
  c.roundRect(0, 0, 336, 94, 16);
  c.fill();
  c.stroke();

  c.fillStyle = accent;
  c.font = '800 34px "Fira Sans", sans-serif';
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.fillText(`${TEXTS.rulePrefix} ${num}`, 24, 34);

  c.fillStyle = '#f5f2ff';
  c.font = '600 20px "Fira Sans", sans-serif';
  c.fillText(subtitle, 24, 68);
  c.restore();
}

function drawRipple(c, x, y, t, t0, col = '#ffe08a', maxR = 260, lw = 8) {
  const dt = t - t0;
  if (dt < 0 || dt > 1.2) return;
  const u = dt / 1.2;
  c.save();
  c.globalAlpha = (1 - u) * 0.85;
  c.strokeStyle = col;
  c.lineWidth = lw * (1 - u * 0.55);
  c.beginPath();
  c.arc(x, y, 22 + ease.out(u) * maxR, 0, Math.PI * 2);
  c.stroke();
  c.restore();
}

// Brief, purposeful impact flash — never constant flicker
function drawImpactFlash(c, t, t0, col = '#ffe4a8', peak = 0.28, dur = 0.22) {
  const dt = t - t0;
  if (dt < 0 || dt > dur) return;
  const a = peak * Math.pow(1 - dt / dur, 2);
  c.save();
  c.fillStyle = rgba(col, a);
  c.fillRect(-40, -40, W + 80, H + 80);
  c.restore();
}

// Deterministic radial speed lines for sudden shocks/grabs/snaps
function drawSpeedLines(c, t, t0, dur = 0.34, cx = W / 2, cy = H / 2, col = '#fff2c8', count = 18, peak = 0.52) {
  const dt = t - t0;
  if (dt < 0 || dt > dur) return;
  const u = dt / dur;
  const a = peak * Math.sin(u * Math.PI);
  c.save();
  c.translate(cx, cy);
  c.strokeStyle = rgba(col, a);
  c.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2 + hash(i * 19.3) * 0.16;
    const inner = 220 + hash(i * 7.1) * 140 + u * 90;
    const outer = 680 + hash(i * 11.7) * 420;
    c.lineWidth = 3 + hash(i * 5.3) * 5;
    c.beginPath();
    c.moveTo(Math.cos(ang) * inner, Math.sin(ang) * inner);
    c.lineTo(Math.cos(ang) * outer, Math.sin(ang) * outer);
    c.stroke();
  }
  c.restore();
}

function drawBedroom(c, t, o = {}) {
  const night = o.night ?? 0.88;
  const floorY = H * 0.78;

  // ---- BACKGROUND: dark striped wallpaper, crown molding, wainscoting, baseboard ----
  const wg = c.createLinearGradient(0, 0, 0, floorY);
  wg.addColorStop(0, mix('#484068', '#14112c', night));
  wg.addColorStop(0.6, mix('#5d517c', '#20193d', night));
  wg.addColorStop(1, mix('#3f3558', '#120e26', night));
  c.fillStyle = wg;
  c.fillRect(-40, -40, W + 80, floorY + 50);
  c.fillStyle = rgba('#d4d8ff', lerp(0.08, 0.03, night));
  for (let sx = 0; sx < W + 60; sx += 76) c.fillRect(sx, 0, 28, H * 0.59);
  c.fillStyle = mix('#d8cfe2', '#261f3d', night * 0.75);
  c.fillRect(-40, 0, W + 80, 24);
  c.strokeStyle = INK; c.lineWidth = 3.5;
  c.beginPath(); c.moveTo(-40, 24); c.lineTo(W + 40, 24); c.stroke();
  c.fillStyle = mix('#493d60', '#16112b', night * 0.78);
  c.fillRect(-40, H * 0.59, W + 80, floorY - H * 0.59);
  c.fillStyle = mix('#d0c6da', '#2a2242', night * 0.75);
  c.fillRect(-40, H * 0.59 - 10, W + 80, 14);
  c.strokeRect(-4, H * 0.59 - 10, W + 8, 14);
  c.fillStyle = mix('#cfc6d8', '#221b38', night * 0.76);
  c.fillRect(-40, floorY - 22, W + 80, 22);
  c.beginPath(); c.moveTo(-40, floorY - 22); c.lineTo(W + 40, floorY - 22); c.stroke();

  woodFloor(c, floorY, night);

  // Woven bedroom runner rug
  c.save();
  c.fillStyle = mix('#4b5d82', '#1d2442', night * 0.6);
  c.strokeStyle = INK; c.lineWidth = 4;
  c.beginPath();
  c.moveTo(430, floorY + 60); c.lineTo(1320, floorY + 60);
  c.lineTo(1430, floorY + 195); c.lineTo(310, floorY + 195);
  c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = mix('#d8c8a2', '#4a4668', night * 0.55);
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(460, floorY + 76); c.lineTo(1290, floorY + 76);
  c.lineTo(1386, floorY + 178); c.lineTo(354, floorY + 178);
  c.closePath(); c.stroke();
  c.restore();

  // Night window (left-center) with neighbor house, crescent moon, curtains & optional friend knocking
  const wx = 330, wy = 148, ww = 470, wh = 390;
  const sky = c.createLinearGradient(wx, wy, wx, wy + wh);
  sky.addColorStop(0, '#0a1230');
  sky.addColorStop(1, '#1e2c5a');
  c.fillStyle = sky;
  c.fillRect(wx, wy, ww, wh);
  c.save();
  c.beginPath(); c.rect(wx, wy, ww, wh); c.clip();
  // Stars & crescent moon
  c.fillStyle = '#f6ecc4';
  c.beginPath(); c.arc(wx + 372, wy + 82, 34, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#121d42';
  c.beginPath(); c.arc(wx + 384, wy + 74, 29, 0, Math.PI * 2); c.fill();
  for (let i = 0; i < 10; i++) {
    c.fillStyle = rgba('#eaf2ff', 0.45 + hash(i + 4) * 0.4);
    c.beginPath(); c.arc(wx + 28 + hash(i * 7) * (ww - 56), wy + 22 + hash(i * 3) * 190, 2.5, 0, Math.PI * 2); c.fill();
  }
  // Neighbor house silhouette + warm window
  c.fillStyle = '#0c152e';
  c.beginPath();
  c.moveTo(wx + 12, wy + wh * 0.72); c.lineTo(wx + 115, wy + wh * 0.56); c.lineTo(wx + 230, wy + wh * 0.72);
  c.lineTo(wx + 230, wy + wh); c.lineTo(wx + 12, wy + wh); c.closePath(); c.fill();
  c.fillStyle = rgba('#ffd584', 0.42);
  c.fillRect(wx + 95, wy + wh * 0.76, 36, 40);
  // Trees silhouette
  c.fillStyle = '#070b20';
  for (let i = 0; i < 6; i++) {
    c.beginPath(); c.arc(wx + 20 + i * 95, wy + wh - 6, 76 + hash(i) * 30, 0, Math.PI * 2); c.fill();
  }
  // Optional friend tapping outside glass (clean outward right arm!)
  if (o.outsideFace > 0.01) {
    c.save();
    c.globalAlpha = o.outsideFace;
    fig(c, 'rohan', wx + 255, wy + 640, 0.72, {
      exp: 'smile', yaw: 0.08, lookY: 0.08,
      armL: { hand: [-132, -230], pose: 'rest', bend: 1 },
      armR: { hand: [208, -560], pose: 'open', bend: 1 },
    });
    c.fillStyle = 'rgba(20, 32, 72, 0.36)';
    c.fillRect(wx, wy, ww, wh);
    c.restore();
  }
  c.restore();
  // Window frame, sill, mullions & curtains
  c.strokeStyle = '#3a2f52'; c.lineWidth = 18; c.strokeRect(wx, wy, ww, wh);
  c.strokeStyle = INK; c.lineWidth = 5; c.strokeRect(wx, wy, ww, wh);
  c.beginPath();
  c.moveTo(wx + ww / 2, wy); c.lineTo(wx + ww / 2, wy + wh);
  c.moveTo(wx, wy + wh * 0.52); c.lineTo(wx + ww, wy + wh * 0.52);
  c.stroke();
  c.fillStyle = '#3c3152';
  c.fillRect(wx - 22, wy + wh - 2, ww + 44, 18);
  c.strokeRect(wx - 22, wy + wh - 2, ww + 44, 18);
  // Curtain rod & draped navy curtains
  c.strokeStyle = INK; c.lineWidth = 10;
  c.beginPath(); c.moveTo(wx - 64, wy - 20); c.lineTo(wx + ww + 64, wy - 20); c.stroke();
  c.strokeStyle = '#735a38'; c.lineWidth = 5; c.stroke();
  for (const side of [-1, 1]) {
    const bx = side < 0 ? wx - 36 : wx + ww + 36;
    const inner = bx - side * 78;
    c.fillStyle = mix('#3c4a76', '#181e38', night * 0.55);
    c.strokeStyle = INK; c.lineWidth = 4;
    c.beginPath();
    c.moveTo(bx, wy - 16); c.lineTo(inner, wy - 16);
    c.quadraticCurveTo(inner + side * 12, wy + wh * 0.55, inner - side * 12, wy + wh + 98);
    c.lineTo(bx + side * 10, wy + wh + 98); c.closePath();
    c.fill(); c.stroke();
  }
  // Small potted succulent on windowsill
  c.fillStyle = '#a05a42'; c.strokeStyle = INK; c.lineWidth = 3;
  c.beginPath(); c.roundRect(wx + 24, wy + wh - 34, 38, 32, 4); c.fill(); c.stroke();
  c.fillStyle = '#4a8e62';
  c.beginPath(); c.ellipse(wx + 43, wy + wh - 46, 22, 16, 0, 0, Math.PI * 2); c.fill(); c.stroke();

  // Soft blue moonlight beam starting cleanly below window sill
  const mg = c.createLinearGradient(wx, wy + wh + 16, wx + 660, H);
  mg.addColorStop(0, 'rgba(130, 175, 255, 0)');
  mg.addColorStop(0.25, 'rgba(130, 175, 255, 0.16)');
  mg.addColorStop(1, 'rgba(130, 175, 255, 0)');
  c.fillStyle = mg;
  c.beginPath();
  c.moveTo(wx + 8, wy + wh + 16); c.lineTo(wx + ww - 8, wy + wh + 16);
  c.lineTo(wx + ww + 390, H); c.lineTo(wx + 40, H); c.closePath(); c.fill();

  // Framed poster & small corkboard on left/right walls
  drawFramedPhoto(c, 892, 206, 134, 166, 1, night * 0.72);
  drawBookshelf(c, 42, floorY + 28, 198, 490, night * 0.85);

  // Cozy bed + wood headboard + pillows + quilt (right side)
  if (o.showBed !== false) {
    // Headboard on right edge
    c.fillStyle = mix('#5e3f30', '#24182c', night * 0.65);
    c.strokeStyle = INK; c.lineWidth = 5;
    c.beginPath(); c.roundRect(1660, 468, 118, 378, 12); c.fill(); c.stroke();
    // Bed frame + shadow
    propShadow(c, 1370, floorY + 22, 360, 22, 0.45);
    c.fillStyle = mix('#4d342c', '#20152a', night * 0.65);
    c.beginPath(); c.roundRect(1020, 690, 690, 148, 12); c.fill(); c.stroke();
    // Mattress + sheet fold
    c.fillStyle = mix('#ebe5f4', '#8e88a6', night * 0.48);
    c.beginPath(); c.roundRect(1030, 616, 668, 92, 18); c.fill(); c.stroke();
    // Fluffy pillows
    c.fillStyle = mix('#f6f2fb', '#a8a2be', night * 0.45);
    c.beginPath(); c.roundRect(1490, 562, 174, 84, 24); c.fill(); c.stroke();
    c.beginPath(); c.roundRect(1446, 588, 164, 68, 22); c.fill(); c.stroke();
    // Navy quilt blanket
    c.fillStyle = mix('#2d4b88', '#1b2b58', night * 0.45);
    c.beginPath(); c.roundRect(1026, 646, 468, 152, 20); c.fill(); c.stroke();
    c.strokeStyle = rgba('#7aa0e8', 0.25); c.lineWidth = 4;
    c.beginPath(); c.moveTo(1048, 692); c.lineTo(1470, 692); c.moveTo(1048, 742); c.lineTo(1470, 742); c.stroke();
  }

  // Nightstand + warm glowing pleated bedside lamp (clear warm light source!)
  drawConsoleAndLamp(c, 1620, floorY + 26, 260, 186, night * 0.85, o.lampOn ?? 1);
  // Subtle framed wall clock
  if (o.showClock) drawClock(c, 1140, 232, 72, o.clockH ?? 9, o.clockM ?? 30, 0, night * 0.8);
}

// Textured living-room wall backdrop for macro inserts (clocks, close-ups, hands)
function drawWallBackdrop(c, night = 0.65, opts = {}) {
  const wg = c.createLinearGradient(0, 0, 0, H);
  wg.addColorStop(0, mix('#7a6474', '#1b1533', night));
  wg.addColorStop(0.65, mix('#9c8286', '#292044', night));
  wg.addColorStop(1, mix('#584452', '#120d24', night));
  c.fillStyle = wg;
  c.fillRect(-40, -40, W + 80, H + 80);
  c.fillStyle = rgba('#fff3e4', lerp(0.08, 0.03, night));
  for (let sx = 0; sx < W + 60; sx += 84) c.fillRect(sx, 0, 32, H);
  // Crown molding across top
  c.fillStyle = mix('#e4d5c4', '#2a2240', night * 0.75);
  c.fillRect(-40, 0, W + 80, 32);
  c.strokeStyle = INK; c.lineWidth = 4;
  c.beginPath(); c.moveTo(-40, 32); c.lineTo(W + 40, 32); c.stroke();
  // Partial framed photos flanking center clock
  drawFramedPhoto(c, 150, 240, 220, 270, 0, night * 0.85);
  drawFramedPhoto(c, 1560, 290, 210, 180, 1, night * 0.85);
  // Warm radial lamp pool from right-bottom corner
  const lg = c.createRadialGradient(opts.lx ?? 1480, opts.ly ?? 820, 20, opts.lx ?? 1480, opts.ly ?? 820, 720);
  lg.addColorStop(0, rgba('#ffd78c', lerp(0.42, 0.24, night)));
  lg.addColorStop(1, 'rgba(255,180,90,0)');
  c.fillStyle = lg;
  c.fillRect(0, 0, W, H);
}

// Shot 3: Detailed split flashback ("Other moms say wash your hands / be home on time")
function drawSplitFlashback(c, t, showTime) {
  const floorY = H * 0.79;
  // ---- LEFT PANEL: Bright sunlit bathroom/kitchen sink ("Wash your hands") ----
  c.save();
  c.beginPath(); c.rect(0, 0, W / 2, H); c.clip();
  // Upper warm cream wall + mint ceramic subway tiles
  c.fillStyle = '#fff0d6';
  c.fillRect(0, 0, W / 2, H);
  c.fillStyle = '#d6efe8';
  c.fillRect(0, 330, W / 2, floorY - 330);
  c.strokeStyle = 'rgba(72,126,118,0.22)';
  c.lineWidth = 2.5;
  for (let ty = 330; ty < floorY; ty += 42) {
    c.beginPath(); c.moveTo(0, ty); c.lineTo(W / 2, ty); c.stroke();
    const off = ((ty - 330) / 42) % 2 === 0 ? 0 : 48;
    for (let tx = -48 + off; tx < W / 2; tx += 96) {
      c.beginPath(); c.moveTo(tx, ty); c.lineTo(tx, ty + 42); c.stroke();
    }
  }
  // Checkered tile floor
  for (let ry = 0; ry < 4; ry++) {
    const yy = floorY + ry * 58;
    for (let rx = 0; rx < 12; rx++) {
      c.fillStyle = (rx + ry) % 2 === 0 ? '#f6eee0' : '#c8dcd6';
      c.fillRect(rx * 84, yy, 84, 58);
    }
  }
  c.strokeStyle = INK; c.lineWidth = 4;
  c.beginPath(); c.moveTo(0, floorY); c.lineTo(W / 2, floorY); c.stroke();

  // Sunny small frosted bathroom window (left light source!)
  drawLivingWindow(c, 58, 120, 210, 220, 0, { day: true, curtainCol: '#7fb5a6' });
  // Wall mirror centered above sink
  c.fillStyle = '#92b8cf';
  c.strokeStyle = '#6c4936'; c.lineWidth = 10;
  c.beginPath(); c.roundRect(450, 120, 260, 250, 22); c.fill(); c.stroke();
  c.strokeStyle = INK; c.lineWidth = 3.5; c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.4)';
  c.beginPath(); c.moveTo(476, 138); c.lineTo(548, 138); c.lineTo(486, 354); c.lineTo(466, 354); c.closePath(); c.fill();
  // Floating wooden shelf with soap bottle & neatly rolled towel
  c.fillStyle = '#a87048'; c.strokeStyle = INK; c.lineWidth = 4;
  c.fillRect(748, 286, 170, 18); c.strokeRect(748, 286, 170, 18);
  c.fillStyle = '#f28b92'; c.beginPath(); c.roundRect(768, 222, 44, 64, 10); c.fill(); c.stroke();
  c.fillStyle = '#6cb0b8'; c.beginPath(); c.roundRect(828, 244, 72, 42, 12); c.fill(); c.stroke();
  // Wall towel bar + hanging fluffy peach towel
  c.strokeStyle = INK; c.lineWidth = 6;
  c.beginPath(); c.moveTo(58, 490); c.lineTo(190, 490); c.stroke();
  c.fillStyle = '#f2a882'; c.lineWidth = 4;
  c.beginPath(); c.roundRect(72, 492, 104, 145, 10); c.fill(); c.stroke();

  // Characters standing clearly beside/behind sink vanity (kid clearly on step-stool reaching faucet!)
  contactShadow(c, 295, 922, 0.64, 0.36);
  fig(c, 'tmum', 295, 922, 0.64, {
    exp: 'smile', yaw: 0.42, bodyYaw: 0.34, blush: 0.3,
    armL: { hand: [-144, -385], pose: 'rest', bend: 1 },
    armR: { hand: [220, -495], pose: 'open', bend: 1 },
  });
  // Kid standing beside vanity on visible yellow step-stool so feet & hands read cleanly!
  c.fillStyle = '#e8b852'; c.strokeStyle = INK; c.lineWidth = 4;
  c.fillRect(722, 836, 152, 26); c.strokeRect(722, 836, 152, 26);
  c.fillRect(736, 862, 22, 58); c.strokeRect(736, 862, 22, 58);
  c.fillRect(838, 862, 22, 58); c.strokeRect(838, 862, 22, 58);
  contactShadow(c, 798, 838, 0.52, 0.22);
  fig(c, 'rohan', 798, 838, 0.52, {
    exp: 'smile', yaw: -0.45, bodyYaw: -0.35, blush: 0.35,
    armL: { hand: [-215, -365], pose: 'open', bend: -1 },
    armR: { hand: [142, -295], pose: 'rest', bend: -1 },
  });

  // Porcelain sink vanity & gooseneck faucet cleanly positioned left of step-stool
  const vx = 418, vy = 626, vw = 310, vh = 290;
  propShadow(c, vx + vw / 2, floorY + 52, vw * 0.58, 18, 0.28);
  c.fillStyle = '#f6f2ea'; c.strokeStyle = INK; c.lineWidth = 4.5;
  c.fillRect(vx + 20, vy + 46, vw - 40, vh - 46); c.strokeRect(vx + 20, vy + 46, vw - 40, vh - 46);
  // Cabinet doors & pulls
  c.strokeStyle = 'rgba(80,70,80,0.4)'; c.lineWidth = 3;
  c.strokeRect(vx + 36, vy + 66, vw / 2 - 44, vh - 86);
  c.strokeRect(vx + vw / 2 + 8, vy + 66, vw / 2 - 44, vh - 86);
  c.fillStyle = '#b48a46';
  c.beginPath(); c.arc(vx + vw / 2 - 18, vy + 122, 5, 0, Math.PI * 2); c.arc(vx + vw / 2 + 18, vy + 122, 5, 0, Math.PI * 2); c.fill();
  // Countertop & basin
  c.fillStyle = '#ece6dc'; c.strokeStyle = INK; c.lineWidth = 4.5;
  c.beginPath(); c.roundRect(vx, vy + 18, vw, 34, 8); c.fill(); c.stroke();
  c.fillStyle = '#b8e0f0';
  c.beginPath(); c.ellipse(vx + vw / 2, vy + 24, 92, 16, 0, 0, Math.PI * 2); c.fill(); c.stroke();
  // Gooseneck faucet + clear running water stream
  c.strokeStyle = '#6c7c8c'; c.lineWidth = 12; c.lineCap = 'round';
  c.beginPath(); c.moveTo(vx + vw / 2 + 78, vy + 18); c.lineTo(vx + vw / 2 + 78, vy - 56);
  c.quadraticCurveTo(vx + vw / 2 + 78, vy - 92, vx + vw / 2 + 28, vy - 92);
  c.quadraticCurveTo(vx + vw / 2, vy - 92, vx + vw / 2, vy - 62); c.stroke();
  c.strokeStyle = 'rgba(130,218,255,0.85)'; c.lineWidth = 10;
  c.beginPath(); c.moveTo(vx + vw / 2, vy - 58); c.lineTo(vx + vw / 2, vy + 22); c.stroke();
  // Crisp foaming soap suds pile in basin + soap pump bottle
  c.fillStyle = 'rgba(255,255,255,0.92)'; c.strokeStyle = '#73c6f0'; c.lineWidth = 3;
  for (const [bx, by, br] of [[-52, 16, 16], [-28, 10, 20], [-2, 14, 18], [26, 8, 22], [52, 16, 16]]) {
    c.beginPath(); c.arc(vx + vw / 2 + bx, vy + by, br, 0, Math.PI * 2); c.fill(); c.stroke();
  }
  c.fillStyle = '#5eb8c4'; c.strokeStyle = INK; c.lineWidth = 3.5;
  c.beginPath(); c.roundRect(vx + 22, vy - 28, 36, 48, 8); c.fill(); c.stroke();
  // 6 clean rising soap bubbles strictly above the foaming sink!
  for (let i = 0; i < 6; i++) {
    const bu = (t * 0.55 + i / 6) % 1;
    const bx = vx + vw / 2 + Math.sin(t * 2.4 + i * 1.9) * 48;
    const by = vy - 10 - bu * 195;
    c.save(); c.globalAlpha = Math.sin(bu * Math.PI) * 0.85;
    c.fillStyle = 'rgba(255,255,255,0.65)'; c.strokeStyle = '#5bbce8'; c.lineWidth = 2.5;
    c.beginPath(); c.arc(bx, by, 9 + (i % 3) * 5, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = '#fff';
    c.beginPath(); c.arc(bx - 3, by - 3, 2.5, 0, Math.PI * 2); c.fill();
    c.restore();
  }
  // Golden sunlight beam from window
  const s1 = c.createLinearGradient(120, 120, 620, 720);
  s1.addColorStop(0, 'rgba(255,246,198,0.28)'); s1.addColorStop(1, 'rgba(255,246,198,0)');
  c.fillStyle = s1; c.beginPath(); c.moveTo(58, 120); c.lineTo(268, 120); c.lineTo(740, H); c.lineTo(140, H); c.closePath(); c.fill();
  c.restore();

  // ---- RIGHT PANEL: Sunny detailed suburban front porch ("Be home on time") ----
  c.save();
  c.beginPath(); c.rect(W / 2, 0, W / 2, H); c.clip();
  const sky = c.createLinearGradient(0, 0, 0, H * 0.65);
  sky.addColorStop(0, '#6db6f0'); sky.addColorStop(1, '#ffebc8');
  c.fillStyle = sky; c.fillRect(W / 2, 0, W / 2, H);
  // Soft clouds
  c.fillStyle = 'rgba(255,255,255,0.92)';
  for (const [cx, cy, cr] of [[1080, 132, 34], [1126, 120, 42], [1174, 134, 30], [1740, 118, 32], [1786, 110, 38]]) {
    c.beginPath(); c.arc(cx, cy, cr, 0, Math.PI * 2); c.fill();
  }
  // Green suburban lawn, garden path & concrete sidewalk
  c.fillStyle = '#68ab54'; c.fillRect(W / 2, floorY - 76, W / 2, H);
  c.fillStyle = '#d8d2c6'; c.fillRect(W / 2, floorY + 26, W / 2, H);
  c.fillStyle = '#ccc5b8'; c.strokeStyle = INK; c.lineWidth = 3;
  c.beginPath(); c.moveTo(1365, 816); c.lineTo(1545, 816); c.lineTo(1585, floorY + 26); c.lineTo(1325, floorY + 26); c.closePath(); c.fill(); c.stroke();
  // White picket fence flanking yard
  c.fillStyle = '#f8f4ec'; c.strokeStyle = INK; c.lineWidth = 2.5;
  for (const [f0, f1] of [[960, 1138], [1770, 1920]]) {
    c.fillRect(f0, 728, f1 - f0, 8); c.fillRect(f0, 750, f1 - f0, 8);
    for (let fx = f0 + 6; fx < f1; fx += 24) {
      c.beginPath(); c.moveTo(fx, 774); c.lineTo(fx, 714); c.lineTo(fx + 7, 704); c.lineTo(fx + 14, 714); c.lineTo(fx + 14, 774); c.closePath();
      c.fill(); c.stroke();
    }
  }
  // Layered leafy neighborhood trees flanking the house
  drawTree(c, 1020, 760, 0.96, '#3a7a48');
  drawTree(c, 1860, 765, 1.02, '#347044');
  // Warm yellow 2-story clapboard house with chimney, dormer, shuttered window, columns & porch steps
  c.fillStyle = '#9c5244'; c.strokeStyle = INK; c.lineWidth = 4.5;
  c.fillRect(1660, 106, 56, 128); c.strokeRect(1660, 106, 56, 128);
  c.fillStyle = '#f2dca6'; c.strokeStyle = INK; c.lineWidth = 5;
  c.fillRect(1118, 224, 676, 562); c.strokeRect(1118, 224, 676, 562);
  c.strokeStyle = 'rgba(130,96,52,0.22)'; c.lineWidth = 3;
  for (let sy = 258; sy < 782; sy += 32) { c.beginPath(); c.moveTo(1118, sy); c.lineTo(1794, sy); c.stroke(); }
  // Pitched shingle roof + fascia trim + attic window
  c.fillStyle = '#5c4654'; c.strokeStyle = INK; c.lineWidth = 5;
  c.beginPath(); c.moveTo(1068, 232); c.lineTo(1456, 86); c.lineTo(1844, 232); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#faf5ea'; c.fillRect(1088, 222, 736, 22); c.strokeRect(1088, 222, 736, 22);
  c.fillStyle = '#bfe0f5'; c.fillRect(1414, 134, 84, 66); c.strokeRect(1414, 134, 84, 66);
  c.beginPath(); c.moveTo(1456, 134); c.lineTo(1456, 200); c.moveTo(1414, 167); c.lineTo(1498, 167); c.stroke();
  // Shuttered front window left of door
  c.fillStyle = '#3c5a6c';
  c.fillRect(1176, 368, 18, 150); c.strokeRect(1176, 368, 18, 150);
  c.fillRect(1302, 368, 18, 150); c.strokeRect(1302, 368, 18, 150);
  c.fillStyle = '#b9ddf4'; c.fillRect(1196, 368, 104, 150); c.strokeRect(1196, 368, 104, 150);
  c.strokeStyle = '#faf5ea'; c.lineWidth = 5;
  c.beginPath(); c.moveTo(1248, 368); c.lineTo(1248, 518); c.moveTo(1196, 442); c.lineTo(1300, 442); c.stroke();
  c.strokeStyle = INK; c.lineWidth = 3.5; c.strokeRect(1196, 368, 104, 150);
  // White porch columns & wooden railing
  for (const cx of [1124, 1756]) { c.fillStyle = '#f8f4ec'; c.fillRect(cx, 244, 34, 542); c.strokeRect(cx, 244, 34, 542); }
  c.fillStyle = '#f8f4ec';
  c.fillRect(1158, 690, 198, 16); c.strokeRect(1158, 690, 198, 16);
  c.fillRect(1564, 690, 192, 16); c.strokeRect(1564, 690, 192, 16);
  // Front door with glass panes, brass deadbolt + lever handle!
  c.fillStyle = '#92543a'; c.fillRect(1366, 382, 194, 404); c.strokeRect(1366, 382, 194, 404);
  c.fillStyle = '#ffd994'; c.fillRect(1396, 418, 134, 118); c.strokeRect(1396, 418, 134, 118);
  c.fillStyle = '#e0b84c'; c.strokeStyle = INK; c.lineWidth = 3;
  c.beginPath(); c.roundRect(1524, 578, 18, 36, 6); c.fill(); c.stroke();
  c.beginPath(); c.roundRect(1500, 622, 42, 10, 5); c.fill(); c.stroke();
  // Brick porch steps & doormat
  c.fillStyle = '#9e5446'; c.strokeStyle = INK; c.lineWidth = 4.5;
  c.fillRect(1108, 786, 704, 30); c.strokeRect(1108, 786, 704, 30);
  c.fillRect(1096, 816, 728, 30); c.strokeRect(1096, 816, 728, 30);
  c.fillStyle = '#b4824c'; c.fillRect(1380, 792, 166, 20); c.strokeRect(1380, 792, 166, 20);
  // Clean 6:00 wall clock mounted neatly on the siding right of the front door (zero column overlap!)
  drawClock(c, 1656, 396, 68, 6, 0, t * 2, 0.04);
  // Potted fern on porch + warm hanging porch sconce light
  drawPottedPlant(c, 1226, 788, 0.52, 0.02, '#b86240');
  c.fillStyle = '#ffe59c'; c.strokeStyle = INK; c.lineWidth = 3;
  c.fillRect(1578, 434, 26, 36); c.strokeRect(1578, 434, 26, 36);
  // Mom waving warmly from porch + Meera walking home with backpack!
  contactShadow(c, 1300, 922, 0.62, 0.36);
  fig(c, 'maa', 1300, 922, 0.62, {
    exp: 'smile', yaw: 0.38, bodyYaw: 0.3, blush: 0.28,
    armL: { hand: [-146, -385], pose: 'rest', bend: 1 },
    armR: { hand: [220, -545], pose: 'open', bend: 1 },
  });
  contactShadow(c, 1640, 932, 0.56, 0.36);
  fig(c, 'meera', 1640, 932, 0.56, {
    exp: 'smile', yaw: -0.45, bodyYaw: -0.35, pack: true,
    armL: { hand: [-168, -425], pose: 'open', bend: -1 },
    armR: { hand: [148, -320], pose: 'rest', bend: -1 },
  });
  // Clean solid dim veil ONLY before 7.12s (never translucent ghost characters!)
  if (!showTime) {
    c.fillStyle = 'rgba(20, 18, 36, 0.58)';
    c.fillRect(W / 2, 0, W / 2, H);
  }
  c.restore();

  // Crisp divider line
  c.strokeStyle = INK; c.lineWidth = 10;
  c.beginPath(); c.moveTo(W / 2, 0); c.lineTo(W / 2, H); c.stroke();
}

// Shot 6: Rule 2 — Dark upstairs suburban hallway with sconce lamp & open bedroom door
function drawDarkHallwaySet(c, t, o = {}) {
  const floorY = H * 0.78;
  const wg = c.createLinearGradient(0, 0, W, floorY);
  wg.addColorStop(0, '#1e1736'); wg.addColorStop(0.55, '#14102b'); wg.addColorStop(1, '#0d091e');
  c.fillStyle = wg; c.fillRect(0, 0, W, floorY + 10);
  c.fillStyle = 'rgba(200,190,255,0.03)';
  for (let sx = 0; sx < W; sx += 76) c.fillRect(sx, 0, 26, H * 0.58);
  // Wainscoting + molding + baseboard
  c.fillStyle = '#110d24'; c.fillRect(0, H * 0.58, W, floorY - H * 0.58);
  c.fillStyle = '#2d2448'; c.fillRect(0, H * 0.58 - 10, W, 14);
  c.strokeStyle = INK; c.lineWidth = 3.5; c.strokeRect(-4, H * 0.58 - 10, W + 8, 14);
  c.fillStyle = '#221a3a'; c.fillRect(0, floorY - 22, W, 22);
  c.beginPath(); c.moveTo(0, floorY - 22); c.lineTo(W, floorY - 22); c.stroke();
  woodFloor(c, floorY, 0.88);
  // Long hallway runner rug
  c.fillStyle = '#331c34'; c.strokeStyle = INK; c.lineWidth = 4;
  c.beginPath(); c.moveTo(220, floorY + 46); c.lineTo(1680, floorY + 46); c.lineTo(1820, floorY + 178); c.lineTo(80, floorY + 178); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = '#685070'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(256, floorY + 60); c.lineTo(1644, floorY + 60); c.lineTo(1760, floorY + 162); c.lineTo(140, floorY + 162); c.closePath(); c.stroke();

  // Warm dim hallway wall sconce lamp (left wall — clear light source!)
  const scx = 290, scy = 330;
  const scG = c.createRadialGradient(scx, scy, 12, scx, scy, 440);
  scG.addColorStop(0, 'rgba(255,214,142,0.52)'); scG.addColorStop(0.4, 'rgba(255,176,102,0.16)'); scG.addColorStop(1, 'rgba(255,165,80,0)');
  c.fillStyle = scG; c.beginPath(); c.arc(scx, scy, 440, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#5e4a38'; c.strokeStyle = INK; c.lineWidth = 3.5;
  c.fillRect(scx - 10, scy + 24, 20, 46); c.strokeRect(scx - 10, scy + 24, 20, 46);
  c.fillStyle = '#ffe2a0';
  c.beginPath(); c.moveTo(scx - 26, scy - 26); c.lineTo(scx + 26, scy - 26); c.lineTo(scx + 42, scy + 28); c.lineTo(scx - 42, scy + 28); c.closePath(); c.fill(); c.stroke();

  // Framed hallway pictures, narrow console, potted plant & wall clock
  drawFramedPhoto(c, 560, 224, 120, 148, 0, 0.85);
  drawFramedPhoto(c, 718, 250, 108, 128, 1, 0.85);
  drawConsoleAndLamp(c, 1510, floorY + 24, 240, 184, 0.9, 0.35);
  drawPottedPlant(c, 184, floorY + 38, 0.68, 0.88, '#6a382c');
  drawBookshelf(c, 1740, floorY + 32, 165, 490, 0.92);

  // Open pitch-black bedroom doorway + hinged ajar wood door + brass lever
  const dx = 990, dy = floorY - 680, dw = 400, dh = 680;
  c.fillStyle = '#2c2244'; c.strokeStyle = INK; c.lineWidth = 5;
  c.fillRect(dx - 22, dy - 22, dw + 44, dh + 22); c.strokeRect(dx - 22, dy - 22, dw + 44, dh + 22);
  c.fillStyle = '#04020b'; c.fillRect(dx, dy, dw, dh); c.strokeRect(dx, dy, dw, dh);
  // Ajar door slab swung inward right
  c.fillStyle = '#331d28';
  c.beginPath(); c.moveTo(dx + dw, dy); c.lineTo(dx + dw - 96, dy + 32); c.lineTo(dx + dw - 96, dy + dh - 26); c.lineTo(dx + dw, dy + dh); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#c89b3b';
  c.beginPath(); c.roundRect(dx + dw - 86, dy + dh * 0.52, 22, 8, 4); c.fill(); c.stroke();
  // Foreground dark door-trim corner framing bottom edges
  drawEntrywayForeground(c, 0.9);
}

// Shot 7: Rule 3 — Overhead brass pendant spotlight hallway
function drawSpotlightHallSet(c, t) {
  const floorY = H * 0.72;
  const wg = c.createLinearGradient(0, 0, 0, floorY);
  wg.addColorStop(0, '#181130'); wg.addColorStop(1, '#261c42');
  c.fillStyle = wg; c.fillRect(0, 0, W, floorY + 10);
  c.fillStyle = 'rgba(220,210,255,0.035)';
  for (let sx = 0; sx < W; sx += 82) c.fillRect(sx, 0, 30, floorY);
  c.fillStyle = '#140f2a'; c.fillRect(0, H * 0.54, W, floorY - H * 0.54);
  c.fillStyle = '#2d2546'; c.fillRect(0, H * 0.54 - 10, W, 14);
  c.strokeStyle = INK; c.lineWidth = 3.5; c.strokeRect(-4, H * 0.54 - 10, W + 8, 14);
  woodFloor(c, floorY, 0.76);
  // Subtle framed portraits & small furniture for depth
  drawFramedPhoto(c, 220, 210, 124, 150, 0, 0.78);
  drawFramedPhoto(c, 1580, 210, 124, 150, 1, 0.78);
  drawBookshelf(c, 48, floorY + 26, 178, 450, 0.8);
  drawConsoleAndLamp(c, 1610, floorY + 26, 250, 180, 0.8, 0.45);
  drawPottedPlant(c, 920, floorY + 18, 0.6, 0.78, '#6e3c30');
  // Overhead brass pendant fixture directly above stranger (physical light source!)
  const px = 1270;
  c.strokeStyle = INK; c.lineWidth = 8;
  c.beginPath(); c.moveTo(px, 0); c.lineTo(px, 118); c.stroke();
  c.fillStyle = '#3c3050'; c.strokeStyle = INK; c.lineWidth = 4;
  c.beginPath(); c.moveTo(px - 28, 118); c.lineTo(px + 28, 118); c.lineTo(px + 66, 164); c.lineTo(px - 66, 164); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#fff1be';
  c.beginPath(); c.ellipse(px, 164, 34, 10, 0, 0, Math.PI * 2); c.fill();
  // Warm downward spotlight cone + floor pool
  const cone = c.createLinearGradient(0, 164, 0, floorY + 210);
  cone.addColorStop(0, 'rgba(255,232,165,0.42)'); cone.addColorStop(0.75, 'rgba(255,216,138,0.18)'); cone.addColorStop(1, 'rgba(255,216,138,0)');
  c.fillStyle = cone;
  c.beginPath(); c.moveTo(px - 58, 164); c.lineTo(px + 58, 164); c.lineTo(px + 330, floorY + 210); c.lineTo(px - 330, floorY + 210); c.closePath(); c.fill();
  const pool = c.createRadialGradient(px, 875, 24, px, 875, 290);
  pool.addColorStop(0, 'rgba(255,228,155,0.52)'); pool.addColorStop(1, 'rgba(255,228,155,0)');
  c.fillStyle = pool; c.beginPath(); c.ellipse(px, 875, 290, 68, 0, 0, Math.PI * 2); c.fill();
}

// Shot 9 Phase 1: Sunny suburban dining room (Age 10 — "Every family did it")
function drawDiningRoomAge10(c, t) {
  const floorY = H * 0.77;
  const wg = c.createLinearGradient(0, 0, 0, floorY);
  wg.addColorStop(0, '#dff0ff'); wg.addColorStop(0.65, '#f2e8d8'); wg.addColorStop(1, '#d8c4a8');
  c.fillStyle = wg; c.fillRect(0, 0, W, floorY + 10);
  c.fillStyle = 'rgba(255,255,255,0.3)';
  for (let sx = 0; sx < W; sx += 78) c.fillRect(sx, 0, 30, H * 0.58);
  c.fillStyle = '#d4bc9c'; c.fillRect(0, H * 0.58, W, floorY - H * 0.58);
  c.fillStyle = '#fff8ec'; c.fillRect(0, H * 0.58 - 10, W, 14);
  c.strokeStyle = INK; c.lineWidth = 3.5; c.strokeRect(-4, H * 0.58 - 10, W + 8, 14);
  woodFloor(c, floorY, 0.12);
  // Big sunny window + curtains (left light source!)
  drawLivingWindow(c, 150, 156, 380, 355, 0, { day: true, curtainCol: '#5d8ca8' });
  // Kitchen sideboard & framed art & wall clock
  drawBookshelf(c, 1650, floorY + 26, 210, 480, 0.08);
  drawFramedPhoto(c, 690, 215, 132, 156, 0, 0.05);
  drawClock(c, 1290, 224, 78, 7, 30, (t * 2) % 60, 0.05);
  drawPottedPlant(c, 1545, floorY + 28, 0.68, 0.05, '#b86a48');
  // Overhead warm pendant light above table
  c.strokeStyle = INK; c.lineWidth = 6;
  c.beginPath(); c.moveTo(960, 0); c.lineTo(960, 140); c.stroke();
  c.fillStyle = '#e6c078'; c.beginPath(); c.moveTo(920, 140); c.lineTo(1000, 140); c.lineTo(1038, 194); c.lineTo(882, 194); c.closePath(); c.fill(); c.stroke();
  // Round braided dining rug
  c.fillStyle = '#739b8e'; c.strokeStyle = INK; c.lineWidth = 4;
  c.beginPath(); c.ellipse(960, floorY + 95, 420, 96, 0, 0, Math.PI * 2); c.fill(); c.stroke();
  // Foreground dining table edge with pancakes & milk glass (drawn after characters when called separately, here props helper)
}

// Shot 9 Phase 2 & Shot 10: Detailed American High-School Locker Corridor
function drawSchoolHallSet(c, t, night = 0.25) {
  const floorY = H * 0.78;
  // Wall & ceiling strip
  const wg = c.createLinearGradient(0, 0, 0, floorY);
  wg.addColorStop(0, mix('#d6dce8', '#3c4062', night));
  wg.addColorStop(0.7, mix('#c2ccdc', '#2d3150', night));
  wg.addColorStop(1, mix('#9ba8bc', '#202238', night));
  c.fillStyle = wg; c.fillRect(0, 0, W, floorY + 10);
  // Ceiling fluorescent light panels (clear overhead light sources!)
  c.fillStyle = mix('#a6b2c6', '#242640', night); c.fillRect(0, 0, W, 62);
  for (const lx of [340, 960, 1580]) {
    c.fillStyle = mix('#ffffff', '#c8dcff', night * 0.6); c.strokeStyle = INK; c.lineWidth = 3;
    c.fillRect(lx - 130, 18, 260, 26); c.strokeRect(lx - 130, 18, 260, 26);
    const gl = c.createLinearGradient(0, 44, 0, 380);
    gl.addColorStop(0, rgba('#eef5ff', lerp(0.28, 0.14, night))); gl.addColorStop(1, 'rgba(238,245,255,0)');
    c.fillStyle = gl; c.beginPath(); c.moveTo(lx - 130, 44); c.lineTo(lx + 130, 44); c.lineTo(lx + 240, 380); c.lineTo(lx - 240, 380); c.closePath(); c.fill();
  }
  // Checkered polished linoleum hallway floor
  c.fillStyle = mix('#e4e0d8', '#34304a', night); c.fillRect(0, floorY, W, H - floorY);
  c.strokeStyle = rgba('#221a36', 0.25); c.lineWidth = 3;
  for (let i = -8; i <= 8; i++) { c.beginPath(); c.moveTo(W / 2 + i * 95, floorY); c.lineTo(W / 2 + i * 250, H); c.stroke(); }
  for (let r = 1; r <= 4; r++) { const yy = floorY + Math.pow(r / 4, 1.45) * (H - floorY); c.beginPath(); c.moveTo(0, yy); c.lineTo(W, yy); c.stroke(); }
  // Row of steel high-school lockers (left & right flanking center bulletin board!)
  const lkCol = mix('#4a7294', '#263956', night);
  for (const startX of [48, 1268]) {
    for (let i = 0; i < 4; i++) {
      const lx = startX + i * 148, ly = floorY - 560;
      c.fillStyle = i % 2 === 0 ? lkCol : mix(lkCol, '#1d2d44', 0.14);
      c.strokeStyle = INK; c.lineWidth = 4;
      c.fillRect(lx, ly, 144, 560); c.strokeRect(lx, ly, 144, 560);
      // Top vents
      c.fillStyle = '#182438';
      for (let v = 0; v < 4; v++) c.fillRect(lx + 26, ly + 36 + v * 16, 92, 7);
      // Number plate & handle recess
      c.fillStyle = '#e8e4da'; c.fillRect(lx + 52, ly + 122, 40, 22); c.strokeRect(lx + 52, ly + 122, 40, 22);
      c.fillStyle = '#b4b8c4'; c.fillRect(lx + 108, ly + 250, 14, 56); c.strokeRect(lx + 108, ly + 250, 14, 56);
    }
  }
  // Center cork bulletin board with colorful flyers + school wall clock
  c.fillStyle = '#9c6e46'; c.strokeStyle = INK; c.lineWidth = 5;
  c.fillRect(692, 268, 520, 290); c.strokeRect(692, 268, 520, 290);
  c.fillStyle = mix('#c89c68', '#5e4638', night); c.fillRect(712, 288, 480, 250);
  for (const [fx, fy, fw, fh, fc] of [[742, 316, 108, 128, '#ffe69a'], [876, 308, 128, 144, '#f5b4bc'], [1032, 326, 118, 116, '#b8e0f5'], [806, 444, 142, 72, '#c8f0d4']]) {
    c.fillStyle = mix(fc, '#4e506c', night * 0.5); c.strokeStyle = INK; c.lineWidth = 2.5;
    c.fillRect(fx, fy, fw, fh); c.strokeRect(fx, fy, fw, fh);
  }
  drawClock(c, 952, 168, 66, 10, 15, (t * 2) % 60, night * 0.65);
  // Subtle classroom doorway molding / trophy base line
  c.fillStyle = mix('#6a5a4e', '#262038', night);
  c.fillRect(742, floorY - 120, 420, 120); c.strokeRect(742, floorY - 120, 420, 120);
  c.fillStyle = mix('#b8d6e8', '#2a3854', night);
  c.fillRect(762, floorY - 102, 380, 84); c.strokeRect(762, floorY - 102, 380, 84);
}

// Helper for detailed suburban house facade
function drawSuburbanHouse(c, x, y, w, h, o = {}) {
  const wall = o.wall || '#464d68', roof = o.roof || '#242336', trim = o.trim || '#a2a8bc';
  const lit = o.lit ?? 0.55, party = Boolean(o.party);
  c.save();
  // Main 2-story box + clapboard siding
  c.fillStyle = wall; c.strokeStyle = INK; c.lineWidth = 5;
  c.fillRect(x, y, w, h); c.strokeRect(x, y, w, h);
  c.strokeStyle = 'rgba(12,10,24,0.28)'; c.lineWidth = 2.5;
  for (let sy = y + 26; sy < y + h; sy += 24) { c.beginPath(); c.moveTo(x, sy); c.lineTo(x + w, sy); c.stroke(); }
  // Chimney
  c.fillStyle = '#4e3338'; c.strokeStyle = INK; c.lineWidth = 4;
  c.fillRect(x + w * 0.72, y - 165, 52, 130); c.strokeRect(x + w * 0.72, y - 165, 52, 130);
  // Gabled pitched shingle roof + overhang trim
  c.fillStyle = roof; c.lineWidth = 5;
  c.beginPath(); c.moveTo(x - 36, y + 6); c.lineTo(x + w / 2, y - 175); c.lineTo(x + w + 36, y + 6); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = trim; c.fillRect(x - 28, y - 4, w + 56, 16); c.strokeRect(x - 28, y - 4, w + 56, 16);
  // Upper attic/dormer window
  c.fillStyle = party ? '#ffbe6e' : rgba('#ffd788', lit * 0.85);
  c.fillRect(x + w / 2 - 34, y - 104, 68, 62); c.strokeRect(x + w / 2 - 34, y - 104, 68, 62);
  c.beginPath(); c.moveTo(x + w / 2, y - 104); c.lineTo(x + w / 2, y - 42); c.stroke();
  // Upstairs windows with shutters
  const wCols = o.winCols || [0.16, 0.64];
  for (const fx of wCols) {
    const wx = x + w * fx, wy = y + 54, ww = w * 0.2, wh = 94;
    c.fillStyle = '#252c44';
    c.fillRect(wx - 16, wy, 14, wh); c.strokeRect(wx - 16, wy, 14, wh);
    c.fillRect(wx + ww + 2, wy, 14, wh); c.strokeRect(wx + ww + 2, wy, 14, wh);
    c.fillStyle = party ? (o.pulse > 0.85 ? '#ffdf88' : '#ff94b8') : rgba('#ffd582', lit);
    c.fillRect(wx, wy, ww, wh); c.strokeRect(wx, wy, ww, wh);
    c.strokeStyle = trim; c.lineWidth = 5;
    c.beginPath(); c.moveTo(wx + ww / 2, wy); c.lineTo(wx + ww / 2, wy + wh); c.moveTo(wx, wy + wh / 2); c.lineTo(wx + ww, wy + wh / 2); c.stroke();
    c.strokeStyle = INK; c.lineWidth = 3; c.strokeRect(wx, wy, ww, wh);
  }
  // Covered front porch overhang + columns + railing + front door + downstairs bay window
  const py = y + h * 0.52;
  c.fillStyle = roof; c.fillRect(x - 16, py - 14, w + 32, 24); c.strokeRect(x - 16, py - 14, w + 32, 24);
  for (const cx of [x + 22, x + w * 0.44, x + w - 46]) {
    c.fillStyle = trim; c.fillRect(cx, py + 10, 24, h * 0.48 - 10); c.strokeRect(cx, py + 10, 24, h * 0.48 - 10);
  }
  // Warm front door + porch bay window
  const doorX = x + w * 0.22;
  c.fillStyle = '#5a3228'; c.fillRect(doorX, py + 44, 82, h * 0.48 - 44); c.strokeRect(doorX, py + 44, 82, h * 0.48 - 44);
  c.fillStyle = party ? '#ffe28e' : rgba('#ffd07c', lit);
  c.fillRect(doorX + 16, py + 62, 50, 56); c.strokeRect(doorX + 16, py + 62, 50, 56);
  const bx = x + w * 0.55, bw = w * 0.31, bh = 114;
  c.fillStyle = party ? (o.pulse > 0.8 ? '#ffe89a' : '#ff8bc4') : rgba('#ffd480', lit * 0.9);
  c.fillRect(bx, py + 42, bw, bh); c.strokeRect(bx, py + 42, bw, bh);
  c.strokeStyle = trim; c.lineWidth = 5;
  c.beginPath(); c.moveTo(bx + bw / 3, py + 42); c.lineTo(bx + bw / 3, py + 42 + bh); c.moveTo(bx + bw * 2 / 3, py + 42); c.lineTo(bx + bw * 2 / 3, py + 42 + bh); c.stroke();
  c.strokeStyle = INK; c.lineWidth = 3; c.strokeRect(bx, py + 42, bw, bh);
  // Porch railing
  c.fillStyle = trim; c.fillRect(x + 22, y + h - 54, w - 44, 12); c.strokeRect(x + 22, y + h - 54, w - 44, 12);
  // Warm porch glow behind party house!
  if (party) {
    const pg = c.createRadialGradient(bx + bw / 2, py + 95, 20, bx + bw / 2, py + 95, 260);
    pg.addColorStop(0, rgba('#ffbe6e', 0.46)); pg.addColorStop(1, 'rgba(255,140,120,0)');
    c.fillStyle = pg; c.beginPath(); c.arc(bx + bw / 2, py + 95, 260, 0, Math.PI * 2); c.fill();
  }
  c.restore();
}

function drawTree(c, x, y, s, col = '#1d3240') {
  c.save();
  propShadow(c, x, y + 6, 86 * s, 16 * s, 0.38);
  c.fillStyle = '#3a2626'; c.strokeStyle = INK; c.lineWidth = 4;
  c.fillRect(x - 16 * s, y - 160 * s, 32 * s, 165 * s); c.strokeRect(x - 16 * s, y - 160 * s, 32 * s, 165 * s);
  for (const [ox, oy, r, sh] of [[-46, -185, 68, -0.15], [48, -178, 66, 0.08], [0, -242, 82, 0.16], [-24, -146, 54, -0.2], [28, -142, 52, -0.12]]) {
    c.fillStyle = sh > 0 ? mix(col, '#7a8a9e', sh) : mix(col, '#0a0c18', -sh);
    c.beginPath(); c.arc(x + ox * s, y + oy * s, r * s, 0, Math.PI * 2); c.fill(); c.stroke();
  }
  c.restore();
}

// Shot 14: Complete rebuilt multi-house American suburban party street at dusk!
function drawPartyStreetSet(c, t) {
  const pulse = 0.72 + 0.28 * Math.sin(t * 7);
  const lawnY = 740, walkY = 795, roadY = 875;

  // Dusk twilight sky + moon + stars
  const sky = c.createLinearGradient(0, 0, 0, lawnY);
  sky.addColorStop(0, '#18143a'); sky.addColorStop(0.5, '#462a64'); sky.addColorStop(0.84, '#9a4f6e'); sky.addColorStop(1, '#d87f74');
  c.fillStyle = sky; c.fillRect(0, 0, W, lawnY);
  c.fillStyle = '#fff0c8';
  c.beginPath(); c.arc(280, 148, 42, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#241a46';
  c.beginPath(); c.arc(296, 138, 36, 0, Math.PI * 2); c.fill();
  for (let i = 0; i < 16; i++) {
    c.fillStyle = rgba('#f0f4ff', 0.4 + hash(i * 5) * 0.5);
    c.beginPath(); c.arc(hash(i * 11) * W, 30 + hash(i * 7) * 260, 2.2, 0, Math.PI * 2); c.fill();
  }

  // Distant treeline silhouette behind houses
  c.fillStyle = '#191730';
  for (let i = 0; i < 14; i++) {
    c.beginPath(); c.arc(i * 165, 580 + hash(i) * 40, 110 + hash(i + 3) * 45, 0, Math.PI * 2); c.fill();
  }

  // ---- BACKGROUND HOUSES (several detailed American houses, NO one-shape boxes!) ----
  drawSuburbanHouse(c, 58, 390, 420, 355, { wall: '#3c4c60', roof: '#1e1c30', lit: 0.45 });
  drawSuburbanHouse(c, 690, 356, 540, 390, { wall: '#5e4666', roof: '#241d34', party: true, pulse });
  drawSuburbanHouse(c, 1435, 404, 430, 342, { wall: '#465458', roof: '#1d1c2e', lit: 0.35 });

  // Lawn, sidewalk with expansion joints, curb & asphalt road
  c.fillStyle = '#1f362e'; c.fillRect(0, lawnY, W, walkY - lawnY);
  c.fillStyle = '#706a7c'; c.fillRect(0, walkY, W, roadY - walkY);
  c.strokeStyle = 'rgba(20,16,32,0.45)'; c.lineWidth = 3;
  for (let sx = 0; sx < W; sx += 155) { c.beginPath(); c.moveTo(sx, walkY); c.lineTo(sx - 30, roadY); c.stroke(); }
  c.fillStyle = '#585266'; c.fillRect(0, roadY - 12, W, 14);
  c.fillStyle = '#1a162a'; c.fillRect(0, roadY, W, H - roadY);
  // Subtle road center dashes
  c.fillStyle = '#c8a84a';
  for (let dx = 40; dx < W; dx += 190) c.fillRect(dx, roadY + 108, 92, 10);

  // White picket fence running along front yards (clean gap aligned with party house front walkway!)
  c.fillStyle = '#d8d2c8'; c.strokeStyle = INK; c.lineWidth = 3;
  c.beginPath(); c.moveTo(818, 746); c.lineTo(906, 746); c.lineTo(938, walkY); c.lineTo(786, walkY); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#ded8d0'; c.strokeStyle = INK; c.lineWidth = 2.5;
  for (const [f0, f1] of [[0, 774], [946, 1920]]) {
    c.fillRect(f0, lawnY - 38, f1 - f0, 8);
    c.fillRect(f0, lawnY - 18, f1 - f0, 8);
    for (let fx = f0 + 8; fx < f1; fx += 24) {
      c.beginPath(); c.moveTo(fx, lawnY); c.lineTo(fx, lawnY - 52); c.lineTo(fx + 7, lawnY - 62); c.lineTo(fx + 14, lawnY - 52); c.lineTo(fx + 14, lawnY); c.closePath();
      c.fill(); c.stroke();
    }
  }

  // Layered leafy neighborhood trees flanking the houses
  drawTree(c, 565, lawnY + 6, 1.08, '#1b2c3c');
  drawTree(c, 1345, lawnY + 8, 1.15, '#1b3036');
  drawTree(c, 1890, lawnY + 10, 0.96, '#182436');

  // Warm festoon string lights draped cleanly across the party yard!
  c.strokeStyle = '#181426'; c.lineWidth = 3.5;
  c.beginPath(); c.moveTo(565, 502); c.quadraticCurveTo(645, 548, 718, 534); c.stroke();
  c.beginPath(); c.moveTo(1188, 534); c.quadraticCurveTo(1265, 554, 1345, 506); c.stroke();
  for (const [lx, ly, col] of [
    [605, 520, '#ffe278'], [648, 534, '#ff8ac8'], [690, 536, '#ffe278'],
    [1224, 538, '#ffe278'], [1268, 540, '#ff8ac8'], [1308, 522, '#ffe278'],
  ]) {
    const g = c.createRadialGradient(lx, ly, 2, lx, ly, 24);
    g.addColorStop(0, col); g.addColorStop(1, 'rgba(255,200,120,0)');
    c.fillStyle = g; c.beginPath(); c.arc(lx, ly, 24, 0, Math.PI * 2); c.fill();
  }

  // Tall curved suburban streetlight + warm golden light pool (key light source!)
  const stx = 610;
  const stGlow = c.createRadialGradient(stx + 48, 250, 14, stx + 48, 760, 420);
  stGlow.addColorStop(0, 'rgba(255,232,165,0.44)'); stGlow.addColorStop(0.55, 'rgba(255,204,116,0.14)'); stGlow.addColorStop(1, 'rgba(255,190,90,0)');
  c.fillStyle = stGlow; c.beginPath(); c.arc(stx + 48, 520, 420, 0, Math.PI * 2); c.fill();
  c.strokeStyle = INK; c.lineWidth = 14;
  c.beginPath(); c.moveTo(stx, walkY + 12); c.lineTo(stx, 245); c.quadraticCurveTo(stx, 212, stx + 56, 224); c.stroke();
  c.strokeStyle = '#383e54'; c.lineWidth = 7; c.stroke();
  c.fillStyle = '#fff0bc'; c.strokeStyle = INK; c.lineWidth = 3.5;
  c.beginPath(); c.roundRect(stx + 36, 224, 42, 16, 6); c.fill(); c.stroke();

  // Parked American sedan flush on the asphalt curb lane with shadow, mirror, door handle & rims!
  const cx = 1320, cy = roadY + 46;
  propShadow(c, cx + 186, cy + 8, 216, 18, 0.62);
  c.fillStyle = '#2d4662'; c.strokeStyle = INK; c.lineWidth = 4.5;
  c.beginPath();
  c.moveTo(cx + 12, cy - 28); c.lineTo(cx + 26, cy - 66); c.lineTo(cx + 88, cy - 72);
  c.lineTo(cx + 142, cy - 118); c.lineTo(cx + 278, cy - 118); c.lineTo(cx + 324, cy - 72);
  c.lineTo(cx + 362, cy - 62); c.lineTo(cx + 366, cy - 22); c.lineTo(cx + 10, cy - 22);
  c.closePath(); c.fill(); c.stroke();
  // Tinted windows & door seam/handle/mirror
  c.fillStyle = '#4e688c';
  c.beginPath(); c.moveTo(cx + 108, cy - 70); c.lineTo(cx + 148, cy - 108); c.lineTo(cx + 204, cy - 108); c.lineTo(cx + 204, cy - 70); c.closePath(); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(cx + 216, cy - 70); c.lineTo(cx + 216, cy - 108); c.lineTo(cx + 270, cy - 108); c.lineTo(cx + 308, cy - 70); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#22364d'; c.fillRect(cx + 98, cy - 74, 16, 10); c.strokeRect(cx + 98, cy - 74, 16, 10);
  c.strokeStyle = 'rgba(18,16,32,0.45)'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(cx + 210, cy - 70); c.lineTo(cx + 210, cy - 24); c.stroke();
  c.fillStyle = '#9aa4b6'; c.fillRect(cx + 180, cy - 58, 18, 5); c.fillRect(cx + 276, cy - 58, 18, 5);
  // Headlight, taillight, subtle chrome bumper trim & wheels with alloy rims
  c.fillStyle = '#ffe8a2'; c.fillRect(cx + 16, cy - 58, 18, 14); c.strokeRect(cx + 16, cy - 58, 18, 14);
  c.fillStyle = '#d9483b'; c.fillRect(cx + 346, cy - 56, 18, 16); c.strokeRect(cx + 346, cy - 56, 18, 16);
  for (const wx of [cx + 82, cx + 292]) {
    c.fillStyle = '#181822'; c.beginPath(); c.arc(wx, cy - 20, 32, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = '#9aa4b6'; c.beginPath(); c.arc(wx, cy - 20, 15, 0, Math.PI * 2); c.fill(); c.stroke();
  }
}

// ---------------- 31 SHOTS ----------------

const SHOTS = [
  // 1. 0.00 — HOOK: Cold-open punch on the brass deadbolt, fast pull-back revealing Mom & Dovvi
  [T.intro, (c, t) => {
    const pullBack = ramp(t, 0.0, 1.35, 'out');
    const z = lerp(1.52, 1.0, pullBack) + lerp(0, 0.035, ramp(t, 1.35, 2.6));
    const fx = lerp(1095, W / 2, pullBack);
    const fy = lerp(495, H / 2, pullBack);
    const snap = kick(t, 0.04, 10, 14, 9);
    const flicker = t < 0.25 ? 0.72 + 0.28 * Math.sin(t * 58) : 0.78;
    c.save();
    c.translate(W / 2 + snap, H / 2);
    c.scale(z, z);
    c.translate(-fx, -fy);
    drawEntryway(c, t, { night: 0.44, clockH: 8, clockM: 42, porchGlow: flicker });
    // Mom standing at door testing the brass doorknob/lock directly (clean outward elbows!)
    contactShadow(c, 995, 858, 0.58, 0.52, 1.08, -6, 1.08);
    fig(c, 'maa', 995, 858, 0.58, {
      exp: 'worried',
      yaw: 0.62,
      bodyYaw: 0.52,
      blink: blink(t, [1.4]),
      armR: { hand: [190, -615], pose: 'grip', bend: 1 },
      armL: { hand: [-158, -360], pose: 'rest', bend: 1 },
    });
    // Dovvi foreground left-center, turning toward Mom with skeptical smirk & natural outward arms
    contactShadow(c, 745, 964, 0.72, 0.58, 1.12, -8, 1.04);
    fig(c, 'hero', 745, 964, 0.72, {
      exp: 'smirk',
      yaw: 0.44,
      bodyYaw: 0.25,
      tilt: -0.05,
      blink: blink(t, [1.9]),
      armL: { hand: [-130, -184], pose: 'rest', bend: 1 },
      armR: { hand: [142, -206], pose: 'open', bend: -1 },
    });
    drawEntrywayForeground(c, 0.44);
    c.restore();
    drawSpeedLines(c, t, 0.02, 0.28, 1080, 480, '#ffe6a8', 14, 0.34);
    drawImpactFlash(c, t, 0.04, '#ffe8b0', 0.18, 0.16);
    F.motes(c, t, 18, '255,220,175', 0.32);
    vignette(c, 'rgba(20,8,40,', 0.38);
  }, { vig: 0.3, punch: 0.44 }],

  // 2. 2.60 — Close-up on Mom anxiously checking lock/doorway
  [T.momStrange, (c, t) => {
    const lt = t - T.momStrange;
    const z = lerp(1.0, 1.09, ramp(lt, 0, 2.2));
    c.save();
    c.translate(W / 2, H / 2);
    c.scale(z, z);
    c.translate(-W / 2, -H / 2);
    drawEntryway(c, t, { night: 0.52, clockH: 8, clockM: 45, porchGlow: 0.55 });
    fig(c, 'maa', 960, 1300, 1.15, {
      exp: 'worried',
      yaw: -0.18 + 0.1 * Math.sin(lt * 2.2),
      blink: blink(t, [3.6]),
      lookX: -0.45,
      armL: { hand: [-146, -370], pose: 'rest', bend: 1 },
      armR: { hand: [146, -370], pose: 'rest', bend: -1 },
    });
    c.restore();
    vignette(c, 'rgba(18,8,38,', 0.48);
  }, { vig: 0.4, tone: 'rgba(110,60,115,.28)' }],

  // 3. 4.80 — Bright warm split flashback: "Other moms say wash your hands / be home on time"
  [T.otherWash, (c, t) => {
    drawSplitFlashback(c, t, t >= T.otherTime);
  }, { vig: 0.14, bloom: 0.14 }],

  // 4. 9.32 — Smash cut: "Your mom has rules." (snap-zoom punch + brief impact flash)
  [T.hasRules, (c, t) => {
    const lt = t - T.hasRules;
    const z = lerp(1.16, 1.0, ramp(lt, 0, 0.42, 'out')) + lerp(0, 0.04, ramp(lt, 0.42, 1.84));
    const sh = kick(t, T.hasRules, 12, 12, 8);
    c.save();
    c.translate(W / 2 + sh, H / 2);
    c.scale(z, z);
    c.translate(-W / 2, -H / 2);
    drawEntryway(c, t, { night: 0.84, clockH: 9, clockM: 0, porchGlow: 0.62 });
    contactShadow(c, 895, 962, 0.78, 0.58, 1.12, 0, 1.05);
    fig(c, 'hero', 895, 962, 0.78, {
      exp: 'worried',
      yaw: 0,
      bodyYaw: 0,
      blink: blink(t, [10.4]),
      armL: { hand: [-134, -190], pose: 'rest', bend: 1 },
      armR: { hand: [134, -190], pose: 'rest', bend: -1 },
    });
    drawEntrywayForeground(c, 0.84);
    c.restore();
    drawImpactFlash(c, t, T.hasRules, '#ffced8', 0.24, 0.2);
    vignette(c, 'rgba(6,2,20,', 0.62);
  }, { vig: 0.5, tone: 'rgba(40,40,120,.28)' }],

  // 5. 11.16 — RULE 1: Never open the door after nine
  [T.rule1, (c, t) => {
    const lt = t - T.rule1;
    const z = lerp(1.0, 1.05, ramp(lt, 0, 2.5));
    c.save();
    c.translate(W / 2, H / 2);
    c.scale(z, z);
    c.translate(-W / 2, -H / 2);
    drawEntryway(c, t, { night: 0.78, clockH: 9, clockM: 0, clockSec: 0, porchGlow: 0.94, shakeX: kick(t, 12.7, 9, 8, 9) });
    const k = ramp(lt, 0, 1.0);
    // Forbidden warm-red warning halo strictly around the brass deadbolt/handle
    const warn = ramp(t, 12.5, 13.0);
    if (warn > 0.01) {
      const g = c.createRadialGradient(W / 2 + 148, H * 0.44, 18, W / 2 + 148, H * 0.44, 210);
      g.addColorStop(0, rgba('#ff4d6d', 0.62 * warn));
      g.addColorStop(0.5, rgba('#ff4d6d', 0.22 * warn));
      g.addColorStop(1, 'rgba(255,77,109,0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(W / 2 + 148, H * 0.44, 210, 0, Math.PI * 2);
      c.fill();
    }
    // Dovvi leaning back warily with clean outward shoulder-joined arms reacting to the lock
    contactShadow(c, 745, 956, 0.7, 0.58, 1.12, -8, 1.04);
    fig(c, 'hero', 745, 956, 0.7, {
      exp: 'worried',
      yaw: 0.5,
      bodyYaw: 0.34,
      lean: -0.06,
      lookX: 0.65,
      armL: { hand: [-130, -184], pose: 'rest', bend: 1 },
      armR: { hand: [228, -408], pose: 'open', bend: 1 },
    });
    drawEntrywayForeground(c, 0.78);
    c.restore();
    drawRuleBadge(c, '1', TEXTS.rules[1], k, '#ff6b7a');
    vignette(c, 'rgba(8,2,22,', 0.52);
  }, { vig: 0.44, tone: 'rgba(90,30,70,.24)' }],

  // 6. 13.70 — RULE 2: If someone calls from another room, do not answer until you see them
  [T.rule2, (c, t) => {
    const lt = t - T.rule2;
    const z = lerp(1.0, 1.06, ramp(lt, 0, 4.3));
    c.save();
    c.translate(1060, 460);
    c.scale(z, z);
    c.translate(-1060, -460);
    drawDarkHallwaySet(c, t);
    // Sound arcs clearly emerging from the open dark doorway (visualizing the unseen voice)
    for (let i = 0; i < 3; i++) {
      const u = ((lt * 0.7 + i / 3) % 1);
      c.save();
      c.strokeStyle = '#5fe0f5';
      c.globalAlpha = Math.sin(u * Math.PI) * 0.7;
      c.lineWidth = 6;
      c.beginPath();
      c.arc(1140, 440, 32 + u * 235, Math.PI * 0.7, Math.PI * 1.3);
      c.stroke();
      c.restore();
    }
    // Distant faint eyes glint on "see them"
    const eyes = ramp(t, 17.2, 17.7);
    if (eyes > 0.01) {
      c.fillStyle = rgba('#e9f6ff', eyes * 0.85);
      c.beginPath();
      c.arc(1165, 430, 7, 0, Math.PI * 2);
      c.arc(1202, 430, 7, 0, Math.PI * 2);
      c.fill();
    }
    contactShadow(c, 610, 954, 0.72, 0.56, 1.08, -8, 1.04);
    fig(c, 'hero', 610, 954, 0.72, {
      exp: 'scared',
      yaw: 0.45,
      bodyYaw: 0.34,
      lean: -0.04,
      lookX: 0.72,
      armL: { hand: [-134, -190], pose: 'rest', bend: 1 },
      armR: { hand: [236, -420], pose: 'open', bend: 1 },
    });
    c.restore();
    drawRuleBadge(c, '2', TEXTS.rules[2], ramp(lt, 0, 0.7), '#5fe0f5');
    vignette(c, 'rgba(5,2,18,', 0.6);
  }, { vig: 0.5, tone: 'rgba(30,50,120,.28)' }],

  // 7. 18.06 — RULE 3: Before you let anyone close, look for their shadow
  [T.rule3, (c, t) => {
    const lt = t - T.rule3;
    const lookDown = ramp(t, 20.1, 21.4, 'io');
    const z = lerp(1.0, 1.08, lookDown);
    c.save();
    c.translate(1080, lerp(H * 0.5, 680, lookDown));
    c.scale(z, z);
    c.translate(-1080, -lerp(H * 0.5, 680, lookDown));
    drawSpotlightHallSet(c, t);
    // Dovvi has a CLEAR dark grounded shadow
    contactShadow(c, 540, 888, 0.68, 0.72, 1.24, -18, 1.15);
    fig(c, 'hero', 540, 888, 0.68, {
      exp: 'worried',
      yaw: 0.48,
      bodyYaw: 0.34,
      lookY: ramp(t, 20.1, 20.6) * 0.85,
      armL: { hand: [-134, -190], pose: 'rest', bend: 1 },
      armR: { hand: [216, -370], pose: 'point', bend: 1 },
    });
    // Stranger standing bright under the overhead pendant — NO SHADOW!
    fig(c, 'arjun', 1270, 888, 0.68, {
      exp: 'smile',
      yaw: -0.45,
      bodyYaw: -0.32,
      armL: { hand: [-156, -320], pose: 'rest', bend: 1 },
      armR: { hand: [156, -320], pose: 'rest', bend: -1 },
    });
    // Crisp dashed floor outline where his shadow SHOULD be
    const q = ramp(t, 20.4, 21.1);
    if (q > 0.01) {
      c.save();
      c.globalAlpha = q * (0.68 + 0.32 * Math.sin(t * 7));
      c.strokeStyle = '#ff6b7a';
      c.lineWidth = 5;
      c.setLineDash([16, 12]);
      c.beginPath();
      c.ellipse(1270, 888, 120, 28, 0, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }
    c.restore();
    drawRuleBadge(c, '3', TEXTS.rules[3], ramp(lt, 0, 0.7), '#ffd166');
    vignette(c, 'rgba(5,2,18,', 0.52);
  }, { vig: 0.44 }],

  // 8. 21.86 — RULE 4: Tell her one thing nobody else saw (Dovvi tucked cleanly under bed quilt!)
  [T.rule4, (c, t) => {
    const lt = t - T.rule4;
    const z = lerp(1.06, 1.0, ramp(lt, 0, 4.8, 'io'));
    c.save();
    c.translate(1060, 620);
    c.scale(z, z);
    c.translate(-1060, -620);
    drawBedroom(c, t, { night: 0.72, showClock: true, clockH: 9, clockM: 30, lampOn: 1 });
    const mo = talkEnv(t, [[23.84, 27.3]]);
    fig(c, 'hero', 1295, 768, 0.58, {
      exp: { ...C.EXP.soft, mo },
      yaw: -0.4,
      bodyYaw: -0.3,
      noLegs: true,
      blush: 0.25,
      armL: { hand: [-198, -390], pose: 'open', bend: -1 },
      armR: { hand: [132, -200], pose: 'rest', bend: -1 },
    });
    // Folded sheet cuff + navy quilt pulled OVER Dovvi's waist/hips so he looks genuinely tucked in!
    c.save();
    c.fillStyle = '#a49ec0'; c.strokeStyle = INK; c.lineWidth = 4.5;
    c.beginPath(); c.roundRect(1024, 636, 470, 32, 12); c.fill(); c.stroke();
    c.fillStyle = '#203264';
    c.beginPath(); c.roundRect(1026, 658, 468, 144, 20); c.fill(); c.stroke();
    c.strokeStyle = rgba('#7aa0e8', 0.26); c.lineWidth = 4;
    c.beginPath(); c.moveTo(1048, 704); c.lineTo(1470, 704); c.moveTo(1048, 752); c.lineTo(1470, 752); c.stroke();
    c.restore();
    // Mom listening gently near bed with grounded contact shadow
    contactShadow(c, 840, 926, 0.68, 0.52, 1.08, 6, 1.08);
    fig(c, 'maa', 840, 926, 0.68, {
      exp: 'soft',
      yaw: 0.46,
      bodyYaw: 0.34,
      lean: 0.04,
      blush: 0.2,
      armL: { hand: [-146, -365], pose: 'rest', bend: 1 },
      armR: { hand: [220, -455], pose: 'open', bend: 1 },
    });
    drawEntrywayForeground(c, 0.76);
    c.restore();
    drawRuleBadge(c, '4', TEXTS.rules[4], ramp(lt, 0, 0.7), '#a6f4c5');
    vignette(c, 'rgba(10,4,28,', 0.44);
  }, { vig: 0.36, bloom: 0.12 }],

  // 9. 27.48 — Age 6 / 10 / 13 nostalgic montage
  [T.age6, (c, t) => {
    const phase = t < T.age10 ? 0 : t < T.age13 ? 1 : 2;
    const ageTxt = TEXTS.ages[phase].label;
    const subTxt = TEXTS.ages[phase].sub;

    if (phase === 0) {
      const lt = t - T.age6;
      // 3 distinct storytelling beats across 27.48..29.66s:
      //  beat 1 (~27.65): wide sunny establishing, hands relaxed open, warm smile
      //  beat 2 (~28.45): Dovvi turns & points high right toward the 4:15 clock/door!
      //  beat 3 (~29.25): closer warm zoom-in, beaming up at Mom, crisp air gap beside hair
      const z = kf(lt, [[0, 1.0], [0.55, 1.01], [1.1, 1.045], [1.85, 1.12]], 'io');
      const focusX = lerp(W * 0.5, 975, ramp(lt, 1.2, 1.9, 'io'));
      const focusY = lerp(H * 0.56, 610, ramp(lt, 1.2, 1.9, 'io'));
      const pointUp = ramp(lt, 0.42, 0.85, 'out') * (1 - ramp(lt, 1.32, 1.66, 'io'));
      const closeWarm = ramp(lt, 1.32, 1.8, 'io');
      const bounce = Math.sin(clamp(lt / 0.45) * Math.PI) * 8 * (lt < 0.45 ? 1 : 0);

      c.save();
      c.translate(focusX, focusY);
      c.scale(z, z);
      c.translate(-focusX, -focusY);

      drawAge6Room(c, t);

      // Young Dovvi (age 6 scale, grounded on braided rug, outward elbows!)
      contactShadow(c, 815, 922, 0.54, 0.46, 1.08, 8, 1.02);
      fig(c, 'hero', 815, 922 - bounce, 0.54, {
        exp: closeWarm > 0.5 ? { ...C.EXP.smile, mo: 0.35 } : { ...C.EXP.smile, mo: pointUp > 0.3 ? 0.5 : 0 },
        yaw: lerp(0.32, 0.52, pointUp) - closeWarm * 0.14,
        bodyYaw: lerp(0.22, 0.36, pointUp) - closeWarm * 0.1,
        tilt: closeWarm * -0.06,
        blush: lerp(0.45, 0.72, closeWarm),
        blink: blink(t, [28.9]),
        armL: { hand: [-132, -188], pose: 'rest', bend: 1 },
        armR: {
          hand: [lerp(136, 255, pointUp), lerp(-196, -565, pointUp)],
          pose: pointUp > 0.35 ? 'point' : 'open',
          bend: pointUp > 0.25 ? 1 : -1,
        },
      });

      // Mom positioned cleanly right of Dovvi (zero hand-to-hair overlap!) with clear reaction beats
      contactShadow(c, 1185, 916, 0.65, 0.48, 1.1, 10, 1.1);
      fig(c, 'maa', 1185, 916, 0.65, {
        exp: 'soft',
        yaw: lerp(-0.38, -0.52, closeWarm),
        bodyYaw: -0.32,
        lean: lerp(-0.04, -0.09, closeWarm),
        tilt: lerp(-0.02, -0.06, closeWarm),
        blush: 0.28,
        blink: blink(t, [28.2]),
        armL: {
          hand: [lerp(-220, -238, closeWarm), lerp(-425, -495, closeWarm)],
          pose: 'open',
          bend: -1,
        },
        armR: { hand: [168, -370], pose: 'rest', bend: -1 },
      });

      // Subtle foreground plant leaves in bottom left corner (never touches blocks/feet)
      c.save();
      c.globalAlpha = 0.85;
      drawPottedPlant(c, 18, H + 128, 1.18, 0.06, '#b86240');
      c.restore();

      c.restore();
      F.motes(c, t * 0.7, 16, '255,238,185', 0.32);
    } else if (phase === 1) {
      // Age 10 — sunny suburban dining room ("Every family did it")
      drawDiningRoomAge10(c, t);
      contactShadow(c, 770, 920, 0.62, 0.42);
      fig(c, 'hero', 770, 920, 0.62, {
        exp: 'smile', yaw: 0.36, bodyYaw: 0.24, blush: 0.22,
        armL: { hand: [-132, -188], pose: 'rest', bend: 1 },
        armR: { hand: [168, -280], pose: 'open', bend: -1 },
      });
      contactShadow(c, 1185, 916, 0.66, 0.44);
      fig(c, 'maa', 1185, 916, 0.66, {
        exp: 'soft', yaw: -0.38, bodyYaw: -0.28,
        armL: { hand: [-204, -415], pose: 'open', bend: -1 },
        armR: { hand: [148, -365], pose: 'rest', bend: -1 },
      });
      // Breakfast side table tucked cleanly in bottom-right foreground corner (never slices ankles!)
      const tbX = 1410, tbY = H + 26, tbW = 430;
      propShadow(c, tbX + tbW / 2, tbY - 26, tbW * 0.54, 16, 0.28);
      c.fillStyle = '#9a6842'; c.strokeStyle = INK; c.lineWidth = 4.5;
      c.fillRect(tbX + 42, tbY - 120, 26, 120); c.strokeRect(tbX + 42, tbY - 120, 26, 120);
      c.fillRect(tbX + tbW - 68, tbY - 120, 26, 120); c.strokeRect(tbX + tbW - 68, tbY - 120, 26, 120);
      c.fillStyle = '#c48a54';
      c.beginPath(); c.roundRect(tbX, tbY - 146, tbW, 30, 8); c.fill(); c.stroke();
      // White plate + stacked golden pancakes
      c.fillStyle = '#f8f6f2';
      c.beginPath(); c.ellipse(tbX + 165, tbY - 150, 66, 13, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = '#dca04a';
      c.beginPath(); c.roundRect(tbX + 120, tbY - 170, 90, 12, 6); c.fill(); c.stroke();
      c.beginPath(); c.roundRect(tbX + 124, tbY - 181, 82, 11, 6); c.fill(); c.stroke();
      // Glass of milk
      c.fillStyle = '#e8f2f8'; c.fillRect(tbX + 278, tbY - 196, 32, 50); c.strokeRect(tbX + 278, tbY - 196, 32, 50);
      c.fillStyle = '#ffffff'; c.fillRect(tbX + 281, tbY - 180, 26, 31);
      // Subtle foreground plant bottom-left corner
      drawPottedPlant(c, 22, H + 128, 1.12, 0.08, '#b86240');
    } else {
      // Age 13 — American high-school locker corridor ("They didn't")
      drawSchoolHallSet(c, t, 0.42);
      contactShadow(c, 710, 932, 0.72, 0.48);
      fig(c, 'hero', 710, 932, 0.72, {
        exp: 'shock', yaw: 0.36, bodyYaw: 0.24, lookX: 0.65,
        armL: { hand: [-132, -190], pose: 'rest', bend: 1 },
        armR: { hand: [165, -265], pose: 'open', bend: -1 },
      });
      contactShadow(c, 1180, 922, 0.64, 0.45);
      fig(c, 'kabir', 1180, 922, 0.64, {
        exp: 'smirk', yaw: -0.46, bodyYaw: -0.32,
        armL: { hand: [-210, -455], pose: 'point', bend: -1 },
        armR: { hand: [148, -355], pose: 'rest', bend: -1 },
      });
      contactShadow(c, 1465, 926, 0.58, 0.42);
      fig(c, 'meera', 1465, 926, 0.58, {
        exp: 'sly', yaw: -0.5, bodyYaw: -0.38,
        armL: { hand: [-144, -295], pose: 'rest', bend: 1 },
        armR: { hand: [144, -295], pose: 'rest', bend: -1 },
      });
    }

    // Clean Age badge sitting neatly above window/lockers
    c.fillStyle = phase === 2 ? 'rgba(12,8,28,0.94)' : 'rgba(255,250,240,0.96)';
    c.strokeStyle = INK;
    c.lineWidth = 4;
    c.beginPath();
    c.roundRect(50, 32, 320, 86, 16);
    c.fill();
    c.stroke();
    c.fillStyle = phase === 2 ? '#8ed8ff' : '#3a2218';
    c.font = '800 34px "Fira Sans", sans-serif';
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
    c.fillText(ageTxt, 76, 74);
    c.fillStyle = phase === 2 ? '#f5f2ff' : '#6c4f3d';
    c.font = '600 19px "Fira Sans", sans-serif';
    c.fillText(subTxt, 76, 102);
    vignette(c, 'rgba(28,14,10,', phase === 2 ? 0.5 : 0.16);
  }, { vig: 0.24 }],

  // 10. 34.10 — "The friends laughed for a week." (school corridor, clean spacing!)
  [T.laughed, (c, t) => {
    drawSchoolHallSet(c, t, 0.35);
    const lean1 = Math.sin(t * 9) * 0.04;
    const lean2 = Math.cos(t * 9.5) * 0.04;
    // Grounded laughing friends with generous spacing flanking embarrassed Dovvi
    contactShadow(c, 315, 916, 0.64, 0.44);
    fig(c, 'kabir', 315, 916, 0.64, {
      exp: { ...C.EXP.smile, mo: 0.68 }, yaw: 0.48, bodyYaw: 0.3, lean: lean1, tilt: 0.1,
      armL: { hand: [-150, -360], pose: 'rest', bend: 1 },
      armR: { hand: [222, -455], pose: 'point', bend: 1 },
    });
    contactShadow(c, 615, 902, 0.56, 0.4);
    fig(c, 'zoya', 615, 902, 0.56, {
      exp: { ...C.EXP.smile, mo: 0.62 }, yaw: 0.36, bodyYaw: 0.24, tilt: -0.07,
      armL: { hand: [-144, -290], pose: 'rest', bend: 1 },
      armR: { hand: [164, -340], pose: 'open', bend: -1 },
    });
    contactShadow(c, 1300, 902, 0.56, 0.4);
    fig(c, 'arjun', 1300, 902, 0.56, {
      exp: { ...C.EXP.smile, mo: 0.7 }, yaw: -0.36, bodyYaw: -0.24, tilt: 0.08,
      armL: { hand: [-164, -340], pose: 'open', bend: -1 },
      armR: { hand: [144, -290], pose: 'rest', bend: -1 },
    });
    contactShadow(c, 1605, 916, 0.62, 0.44);
    fig(c, 'rohan', 1605, 916, 0.62, {
      exp: { ...C.EXP.smile, mo: 0.72 }, yaw: -0.46, bodyYaw: -0.3, lean: lean2, tilt: -0.1,
      armL: { hand: [-215, -425], pose: 'point', bend: -1 },
      armR: { hand: [146, -305], pose: 'rest', bend: -1 },
    });
    // Dovvi embarrassed center
    contactShadow(c, W / 2, 956, 0.74, 0.54, 1.08, 0, 1.04);
    fig(c, 'hero', W / 2, 956, 0.74, {
      exp: 'sad', yaw: 0, pitch: -0.24, blush: 0.85, blink: blink(t, [34.8]),
      armL: { hand: [-132, -188], pose: 'rest', bend: 1 },
      armR: { hand: [132, -188], pose: 'rest', bend: -1 },
    });
    vignette(c, 'rgba(10,4,28,', 0.46);
  }, { vig: 0.38 }],

  // 11. 36.04 — Friend knocks on bedroom window at night, Mom pulls Dovvi away
  [T.windowKnock, (c, t) => {
    const knock = kick(t, 36.46, 14, 10, 8) + kick(t, 36.82, 11, 9, 8);
    const pull = ramp(t, 38.45, 39.2, 'out');
    c.save();
    c.translate(knock, 0);
    drawBedroom(c, t, { outsideFace: ramp(t, 36.15, 36.45), showBed: true, lampOn: 0.7 });
    // Ripples centered right on the glass pane beside friend's tapping hand (above Dovvi's spikes!)
    drawRipple(c, 588, 365, t, 36.46, '#90d8ff', 155, 6);
    drawRipple(c, 588, 365, t, 36.82, '#90d8ff', 128, 5);
    const hx = lerp(740, 1090, pull);
    contactShadow(c, hx, 924, 0.68, 0.5);
    fig(c, 'hero', hx, 924, 0.68, {
      exp: pull > 0.2 ? 'shock' : 'worried',
      yaw: -0.45,
      lean: pull * 0.14,
      bodyYaw: -0.28,
      armL: { hand: [-134, -190], pose: 'rest', bend: 1 },
      armR: { hand: [lerp(136, 180, pull), lerp(-196, -425, pull)], pose: 'open', bend: -1 },
    });
    if (pull > 0.05) {
      const mx = lerp(1520, 1365, pull);
      contactShadow(c, mx, 918, 0.7, 0.5);
      fig(c, 'maa', mx, 918, 0.7, {
        exp: 'scared',
        yaw: -0.48,
        bodyYaw: -0.34,
        lean: -0.06,
        armL: { hand: [-218, -418], pose: 'grip', bend: -1 },
        armR: { hand: [148, -365], pose: 'rest', bend: -1 },
      });
    }
    drawEntrywayForeground(c, 0.85);
    c.restore();
    drawSpeedLines(c, t, 38.45, 0.42, 1180, 560, '#cbe6ff', 14, 0.38);
    vignette(c, 'rgba(4,2,16,', 0.54);
  }, { vig: 0.44 }],

  // 12. 40.04 — "You wanted to disappear." (real darkened bedroom behind Dovvi)
  [T.disappear, (c, t) => {
    const z = lerp(1.0, 1.09, ramp(t, T.disappear, 41.9));
    c.save();
    c.translate(W / 2, H / 2);
    c.scale(z, z);
    c.translate(-W / 2, -H / 2);
    drawBedroom(c, t, { night: 0.94, lampOn: 0.18, showBed: true });
    c.fillStyle = 'rgba(8, 6, 22, 0.36)';
    c.fillRect(-40, -40, W + 80, H + 80);
    fig(c, 'hero', W / 2, 1340, 1.14, {
      exp: 'sad', yaw: 0, pitch: -0.2, blink: 0.18, tear: 0.65, blush: 0.45,
      armL: { hand: [-136, -195], pose: 'rest', bend: 1 },
      armR: { hand: [136, -195], pose: 'rest', bend: -1 },
    });
    c.restore();
    vignette(c, 'rgba(4,2,14,', 0.68);
  }, { vig: 0.58, tone: 'rgba(30,30,90,.36)' }],

  // 13. 41.98 — "So tonight, you are done." (slow push-in on resolve)
  [T.tonightDone, (c, t) => {
    const z = lerp(1.0, 1.08, ramp(t, T.tonightDone, T.partyAway));
    c.save();
    c.translate(895, 560);
    c.scale(z, z);
    c.translate(-895, -560);
    drawEntryway(c, t, { night: 0.64, clockH: 8, clockM: 56, porchGlow: 0.85 });
    contactShadow(c, 895, 958, 0.82, 0.58, 1.1, 0, 1.05);
    fig(c, 'hero', 895, 958, 0.82, {
      exp: 'angry', yaw: 0.12, bodyYaw: 0.08, blink: blink(t, [42.9]),
      armL: { hand: [-134, -190], pose: 'fist', bend: 1 },
      armR: { hand: [172, -310], pose: 'fist', bend: -1 },
    });
    drawEntrywayForeground(c, 0.64);
    c.restore();
    vignette(c, 'rgba(8,4,24,', 0.48);
  }, { vig: 0.4 }],

  // 14. 43.82 — "There is a party three streets away. Everyone is going." (REBUILT!)
  [T.partyAway, (c, t) => {
    drawPartyStreetSet(c, t);
    const dt = t - T.partyAway;
    const walkK = dt * 68;
    const ph = dt * 4.4;
    const w1 = C.walkFront(ph, 0.65);
    const w2 = C.walkFront(ph + 0.5, 0.65);
    // Two friends walking along the lit sidewalk toward the glowing party house (clean breathing room!)
    contactShadow(c, 395 + walkK, 842, 0.38, 0.48, 1.08, -4, 1.0);
    fig(c, 'kabir', 395 + walkK, 842, 0.38, {
      exp: 'smile', yaw: 0.72, bodyYaw: 0.62, ...w1,
      armL: { hand: [-144, -325], pose: 'rest', bend: 1 },
      armR: { hand: [176, -380], pose: 'open', bend: 1 },
    });
    contactShadow(c, 225 + walkK * 0.92, 850, 0.34, 0.46, 1.08, -4, 1.0);
    fig(c, 'zoya', 225 + walkK * 0.92, 850, 0.34, {
      exp: 'smile', yaw: 0.7, bodyYaw: 0.6, ...w2,
      armL: { hand: [-140, -290], pose: 'rest', bend: 1 },
      armR: { hand: [152, -330], pose: 'open', bend: -1 },
    });
    // Foreground subtle bush silhouettes framing lower corners
    c.fillStyle = '#0e1820'; c.strokeStyle = INK; c.lineWidth = 4;
    for (const [bx, by, br] of [[24, H - 10, 96], [118, H + 12, 74], [W - 32, H - 10, 102], [W - 128, H + 14, 72]]) {
      c.beginPath(); c.arc(bx, by, br, 0, Math.PI * 2); c.fill(); c.stroke();
    }
    vignette(c, 'rgba(18,6,40,', 0.36);
  }, { vig: 0.28, bloom: 0.16 }],

  // 15. 46.32 — "You have your shoes on and your hand on the lock" (tension push to brass lever)
  [T.handOnLock, (c, t) => {
    const lt = t - T.handOnLock;
    const z = lerp(1.0, 1.1, ramp(lt, 0.35, 1.85, 'io'));
    c.save();
    c.translate(1060, 520);
    c.scale(z, z);
    c.translate(-1060, -520);
    drawEntryway(c, t, { night: 0.68, clockH: 8, clockM: 58, porchGlow: 0.8 });
    const reach = ramp(lt, 0.4, 1.35, 'out');
    contactShadow(c, 875, 960, 0.78, 0.56, 1.1, -6, 1.04);
    fig(c, 'hero', 875, 960, 0.78, {
      exp: 'neutral',
      yaw: 0.5,
      bodyYaw: 0.4,
      armL: { hand: [-132, -190], pose: 'rest', bend: 1 },
      armR: {
        hand: [lerp(140, 252, reach), lerp(-225, -568, reach)],
        pose: reach > 0.65 ? 'grip' : 'open',
        bend: 1,
      },
    });
    drawEntrywayForeground(c, 0.68);
    c.restore();
    vignette(c, 'rgba(8,4,22,', 0.46);
  }, { vig: 0.38 }],

  // 16. 48.20 — Macro close-up wall clock inside the living room: 8:58
  [T.clock858, (c, t) => {
    drawWallBackdrop(c, 0.62, { lx: 1520, ly: 820 });
    drawClock(c, W / 2, H / 2, 278, 8, 58, (t - T.clock858) * 1.4, 0.45, ramp(t, 48.9, 49.6) * 0.4);
    vignette(c, 'rgba(6,2,18,', 0.48);
  }, { vig: 0.42 }],

  // 17. 50.52 — Mom speaks behind Dovvi
  [T.momBehind, (c, t) => {
    drawEntryway(c, t, { night: 0.7, clockH: 8, clockM: 58, porchGlow: 0.65 });
    const mo = talkEnv(t, [[50.52, 51.52], [53.04, 54.82]]);
    contactShadow(c, 1080, 938, 0.68, 0.52);
    fig(c, 'maa', 1080, 938, 0.68, {
      exp: { ...C.EXP.worried, mo }, yaw: -0.35, bodyYaw: -0.25, blink: blink(t, [52.4]),
      armL: { hand: [-222, -465], pose: 'open', bend: -1 },
      armR: { hand: [146, -365], pose: 'rest', bend: -1 },
    });
    // Foreground subtle out-of-focus shoulder of Dovvi on far left
    c.save();
    const l = layer('fg');
    fig(l.c, 'hero', 390, 1290, 1.02, { exp: 'neutral', yaw: 0.9, bodyYaw: 0.85, armL: { hand: [-136, -195], pose: 'rest', bend: 1 }, armR: { hand: [136, -195], pose: 'rest', bend: -1 } });
    const b = blurInto(l.cv, 'fgb', 18);
    c.drawImage(b, 0, 0, W, H);
    c.restore();
    vignette(c, 'rgba(8,4,22,', 0.52);
  }, { vig: 0.42 }],

  // 18. 55.14 — "She is not angry. That is the worst part."
  [T.notAngry, (c, t) => {
    const z = lerp(1.0, 1.08, ramp(t, T.notAngry, 57.5));
    c.save();
    c.translate(W / 2, H / 2);
    c.scale(z, z);
    c.translate(-W / 2, -H / 2);
    drawEntryway(c, t, { night: 0.76, clockH: 8, clockM: 58, porchGlow: 0.5 });
    fig(c, 'maa', W / 2, 1340, 1.18, {
      exp: 'sad', yaw: 0, tear: 0.55, blink: blink(t, [56.7]),
      armL: { hand: [-146, -365], pose: 'rest', bend: 1 },
      armR: { hand: [146, -365], pose: 'rest', bend: -1 },
    });
    c.restore();
    vignette(c, 'rgba(6,2,20,', 0.58);
  }, { vig: 0.48 }],

  // 19. 57.52 — Close-up: "Her hands are shaking." (real shoulders/arms connected to trembling hands!)
  [T.shakingHands, (c, t) => {
    drawEntryway(c, t, { night: 0.76, clockH: 8, clockM: 58, porchGlow: 0.55 });
    c.fillStyle = 'rgba(10,6,22,0.44)';
    c.fillRect(0, 0, W, H);
    const sx = Math.sin(t * 54) * 5 + noise(t * 18, 1) * 3;
    const sy = Math.cos(t * 48) * 3 + noise(t * 16, 2) * 2;
    fig(c, 'maa', W / 2 + sx * 0.25, 1490 + sy * 0.25, 1.72, {
      exp: 'scared', yaw: 0,
      armL: { hand: [-36 + sx, -352 + sy], pose: 'grip', bend: 1 },
      armR: { hand: [36 + sx, -352 + sy], pose: 'grip', bend: -1 },
    });
    // Subtle crisp vibration arcs framing her clasped hands
    c.save();
    c.translate(W / 2 + sx, 875 + sy);
    c.strokeStyle = 'rgba(255, 224, 150, 0.72)';
    c.lineWidth = 6; c.lineCap = 'round';
    for (const side of [-1, 1]) {
      c.beginPath(); c.arc(side * 150, -6, 48, side < 0 ? 2.45 : -0.7, side < 0 ? 3.85 : 0.7); c.stroke();
      c.beginPath(); c.arc(side * 188, -6, 56, side < 0 ? 2.55 : -0.58, side < 0 ? 3.72 : 0.58); c.stroke();
    }
    c.restore();
    vignette(c, 'rgba(6,2,18,', 0.56);
  }, { vig: 0.48 }],

  // 20. 59.38 — "You roll your eyes. Give me one good reason."
  [T.rollEyes, (c, t) => {
    const lt = t - T.rollEyes;
    const mo = talkEnv(t, [[60.34, 62.12]]);
    drawEntryway(c, t, { night: 0.68, clockH: 8, clockM: 58, porchGlow: 0.65 });
    fig(c, 'hero', W / 2, 1340, 1.15, {
      exp: { ...C.EXP.smirk, mo }, yaw: -0.12, lookY: lt < 1.0 ? -1.1 : 0, tilt: -0.06,
      blink: blink(t, [61.2]),
      armL: { hand: [-136, -195], pose: 'rest', bend: 1 },
      armR: { hand: [165, -265], pose: 'open', bend: -1 },
    });
    vignette(c, 'rgba(8,4,24,', 0.5);
  }, { vig: 0.42 }],

  // 21. 62.36 — Clock clicks tightly to 8:59 (ECU push-in + impact click)
  [T.clock859, (c, t) => {
    drawWallBackdrop(c, 0.78, { lx: 1500, ly: 840 });
    const snapped = t >= 63.88;
    const z = lerp(1.0, 1.16, ramp(t, T.clock859, 65.5, 'io')) + (snapped ? kick(t, 63.88, 0.06, 12, 8) : 0);
    const sh = kick(t, 63.88, 9, 14, 9);
    const pulse = snapped ? ramp(t, 63.88, 64.5) * 0.62 : 0.1;
    c.save();
    c.translate(W / 2 + sh, H / 2);
    c.scale(z, z);
    c.translate(-W / 2, -H / 2);
    drawClock(c, W / 2, H / 2, 286, 8, snapped ? 59 : 58, snapped ? 2 : 59, 0.68, pulse);
    c.restore();
    drawImpactFlash(c, t, 63.88, '#ffd2d8', 0.16, 0.16);
    vignette(c, 'rgba(4,2,16,', 0.56);
  }, { vig: 0.48, tone: 'rgba(40,40,120,.28)' }],

  // 22. 65.50 — "She opens her mouth, closes it again..." (no random floating dark blob!)
  [T.momCant, (c, t) => {
    const openOnce = t >= 65.65 && t <= 66.5;
    const talk = talkEnv(t, [[68.02, 71.35]]);
    const mo = openOnce ? 0.35 : talk;
    const z = lerp(1.0, 1.12, ramp(t, T.momCant, 71.5));
    c.save();
    c.translate(W / 2, H / 2);
    c.scale(z, z);
    c.translate(-W / 2, -H / 2);
    drawEntryway(c, t, { night: 0.88, clockH: 8, clockM: 59, porchGlow: 0.42 });
    fig(c, 'maa', W / 2, 1340, 1.18, {
      exp: { ...C.EXP.scared, mo }, yaw: 0, tear: 0.4,
      armL: { hand: [-146, -365], pose: 'rest', bend: 1 },
      armR: { hand: [146, -365], pose: 'rest', bend: -1 },
    });
    c.restore();
    vignette(c, 'rgba(4,2,16,', 0.66);
  }, { vig: 0.54, tone: 'rgba(45,25,95,.34)' }],

  // 23. 71.74 — "You laugh. It is such a ridiculous thing to say." (subtle pull-back before dread!)
  [T.dovviLaugh, (c, t) => {
    const lt = t - T.dovviLaugh;
    const z = lerp(1.06, 0.99, ramp(lt, 0, 3.2, 'io'));
    const bounce = Math.abs(Math.sin(t * 10)) * 10;
    c.save();
    c.translate(W / 2, H * 0.54);
    c.scale(z, z);
    c.translate(-W / 2, -H * 0.54);
    drawEntryway(c, t, { night: 0.72, clockH: 8, clockM: 59, porchGlow: 0.62 });
    fig(c, 'hero', W / 2, 1300 - bounce, 1.12, {
      exp: { ...C.EXP.smile, mo: 0.55 + 0.3 * Math.sin(t * 16) }, yaw: 0.08, tilt: 0.05,
      armL: { hand: [-136, -195], pose: 'rest', bend: 1 },
      armR: { hand: [168, -265], pose: 'open', bend: -1 },
    });
    c.restore();
    vignette(c, 'rgba(8,4,22,', 0.48);
  }, { vig: 0.4 }],

  // 24. 75.06 — "You are still laughing when the clock turns to nine..." (tension push-in -> 9:00 SNAP!)
  [T.clock900, (c, t) => {
    const hit9 = t >= 77.44;
    const tension = ramp(t, T.clock900, 77.44, 'in');
    const snapZoom = hit9 ? 0.14 * Math.exp(-(t - 77.44) * 5.2) + 0.05 : 0;
    const z = lerp(1.0, 1.24, tension) + snapZoom;
    const shakeX = kick(t, 77.44, 24, 12, 6.2);
    const shakeY = kick(t, 77.44, 10, 14, 7.0);
    c.save();
    c.translate(W / 2 + shakeX, H / 2 - shakeY);
    c.scale(z, z);
    c.translate(-W / 2, -H / 2);
    drawWallBackdrop(c, hit9 ? 0.94 : lerp(0.76, 0.88, tension), { lx: 1500, ly: 820 });
    drawClock(c, W / 2, H / 2, 302, hit9 ? 9 : 8, hit9 ? 0 : 59, hit9 ? 0 : 54 + (t - 75.06) * 2.5, 0.78, hit9 ? 1.0 : lerp(0.18, 0.48, tension));
    c.restore();
    drawSpeedLines(c, t, 77.44, 0.36, W / 2, H / 2, '#ffb6a2', 20, 0.54);
    drawRipple(c, W / 2, H / 2, t, 77.44, '#ff6b7a', 520, 10);
    drawImpactFlash(c, t, 77.44, '#ff6e78', 0.28, 0.26);
    vignette(c, 'rgba(4,1,12,', lerp(0.56, 0.74, tension));
  }, { vig: 0.52 }],

  // 25. 78.42 — "...and someone knocks. Three slow knocks." (slow creep + escalating impact shakes & rings)
  [T.firstKnock, (c, t) => {
    const creep = lerp(1.0, 1.13, ramp(t, T.firstKnock, T.momFreezes, 'io'));
    const bump =
      0.015 * Math.exp(-Math.max(0, t - 80.38) * 9) * (t >= 80.38 ? 1 : 0) +
      0.025 * Math.exp(-Math.max(0, t - 81.10) * 9) * (t >= 81.10 ? 1 : 0) +
      0.042 * Math.exp(-Math.max(0, t - 81.66) * 8) * (t >= 81.66 ? 1 : 0);
    const sh = kick(t, 80.38, 16, 13, 7.2) + kick(t, 81.10, 24, 12, 6.4) + kick(t, 81.66, 34, 11, 5.4);
    const shY = Math.abs(sh) * 0.28;
    c.save();
    c.translate(W / 2, H * 0.42);
    c.scale(creep + bump, creep + bump);
    c.translate(-W / 2, -H * 0.42);
    drawEntryway(c, t, { night: 0.92, clockH: 9, clockM: 0, clockSec: 0, porchGlow: 0.88 + bump * 4, shakeX: sh, shakeY: shY });
    drawRipple(c, W / 2, 415, t, 80.38, '#ffe08a', 230, 9);
    drawRipple(c, W / 2, 415, t, 81.10, '#ffc46e', 280, 11);
    drawRipple(c, W / 2, 415, t, 81.66, '#ff6b7a', 340, 14);
    drawEntrywayForeground(c, 0.92);
    c.restore();
    drawSpeedLines(c, t, 81.66, 0.28, W / 2, 415, '#ffdad0', 16, 0.42);
    drawImpactFlash(c, t, 80.38, '#ffe6b0', 0.14, 0.14);
    drawImpactFlash(c, t, 81.10, '#ffd09c', 0.2, 0.16);
    drawImpactFlash(c, t, 81.66, '#ff8e96', 0.3, 0.22);
    vignette(c, 'rgba(4,1,14,', 0.66);
  }, { vig: 0.54 }],

  // 26. 82.54 — "Your mom stops breathing." (tight emotional CU push-in + dread freeze)
  [T.momFreezes, (c, t) => {
    const z = lerp(1.08, 1.24, ramp(t, T.momFreezes, 84.22, 'out'));
    const pulse = Math.sin(clamp((t - 82.82) / 0.28) * Math.PI) * (t >= 82.82 && t <= 83.1 ? 0.1 : 0) +
                  Math.sin(clamp((t - 83.54) / 0.28) * Math.PI) * (t >= 83.54 && t <= 83.82 ? 0.12 : 0);
    c.save();
    c.translate(W / 2, H * 0.44);
    c.scale(z, z);
    c.translate(-W / 2, -H * 0.44);
    drawEntryway(c, t, { night: 0.94, clockH: 9, clockM: 0, porchGlow: 0.38 });
    fig(c, 'maa', W / 2, 1380, 1.22, {
      exp: { ...C.EXP.scared, pupil: 0.64, open: 1.18 }, yaw: 0, blink: 1,
      armL: { hand: [-146, -365], pose: 'rest', bend: 1 },
      armR: { hand: [146, -365], pose: 'rest', bend: -1 },
    });
    c.restore();
    vignette(c, 'rgba(2,1,10,', 0.72 + pulse);
  }, { vig: 0.6, tone: 'rgba(20,35,95,.36)' }],

  // 27. 84.22 — Warm friendly voice through the door (subtle door push + crisp friend portrait pop)
  [T.voiceDoor, (c, t) => {
    const lt = t - T.voiceDoor;
    const z = lerp(1.0, 1.07, ramp(lt, 0, 6.2, 'io'));
    const rattle = kick(t, 89.26, 4.5, 16, 10);
    c.save();
    c.translate(W / 2 + rattle, H * 0.45);
    c.scale(z, z);
    c.translate(-W / 2, -H * 0.45);
    drawEntryway(c, t, { night: 0.86, clockH: 9, clockM: 0, porchGlow: 0.96 + (t > 88 ? 0.08 * Math.sin(t * 10) : 0) });
    // Warm golden voice waves radiating from upper front door wood
    for (let i = 0; i < 3; i++) {
      const u = ((lt * 0.85 + i / 3) % 1);
      c.save();
      c.strokeStyle = '#ffd478';
      c.globalAlpha = Math.sin(u * Math.PI) * 0.7;
      c.lineWidth = 7;
      c.beginPath();
      c.arc(W / 2, 415, 42 + u * 270, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }
    // Brief clean thought bubble portrait of best friend outside with gentle pop-in
    const bf = ramp(t, 88.0, 88.35, 'out') * (1 - ramp(t, 90.2, 90.75));
    if (bf > 0.01) {
      const pop = lerp(0.88, 1.0, ramp(t, 88.0, 88.4, 'out'));
      c.save();
      c.globalAlpha = bf;
      c.translate(W / 2, 292);
      c.scale(pop, pop);
      c.translate(-W / 2, -292);
      c.fillStyle = '#ffecc8'; c.strokeStyle = INK; c.lineWidth = 7;
      c.beginPath(); c.roundRect(W / 2 - 210, 142, 420, 300, 42); c.fill(); c.stroke();
      c.save();
      c.beginPath(); c.roundRect(W / 2 - 206, 146, 412, 292, 38); c.clip();
      fig(c, 'rohan', W / 2, 745, 0.74, {
        exp: { ...C.EXP.smile, mo: talkEnv(t, [[88.1, 90.3]]) }, yaw: 0,
        armL: { hand: [-132, -230], pose: 'rest', bend: 1 },
        armR: { hand: [208, -560], pose: 'open', bend: 1 },
      });
      c.restore();
      c.restore();
    }
    drawEntrywayForeground(c, 0.86);
    c.restore();
    vignette(c, 'rgba(6,2,18,', 0.5);
  }, { vig: 0.44 }],

  // 28. 90.80 — "It is your best friend. You reach for the lock." (tension push to lever)
  [T.reachLock, (c, t) => {
    const reach = ramp(t, 92.0, 92.9, 'out');
    const z = lerp(1.0, 1.11, ramp(t, T.reachLock, T.wristGrab, 'io'));
    c.save();
    c.translate(1060, 520);
    c.scale(z, z);
    c.translate(-1060, -520);
    drawEntryway(c, t, { night: 0.78, clockH: 9, clockM: 0, porchGlow: 0.92 });
    contactShadow(c, 875, 960, 0.78, 0.56, 1.1, -6, 1.04);
    fig(c, 'hero', 875, 960, 0.78, {
      exp: 'smile',
      yaw: 0.48,
      bodyYaw: 0.4,
      armL: { hand: [-132, -190], pose: 'rest', bend: 1 },
      armR: {
        hand: [lerp(140, 252, reach), lerp(-225, -568, reach)],
        pose: 'open',
        bend: 1,
      },
    });
    drawEntrywayForeground(c, 0.78);
    c.restore();
    vignette(c, 'rgba(8,4,22,', 0.46);
  }, { vig: 0.38 }],

  // 29. 93.08 — "Your mom catches your wrist so hard that it hurts." (impact snap + speed lines!)
  [T.wristGrab, (c, t) => {
    const hit = kick(t, 93.76, 26, 13, 6.0);
    const punch = t >= 93.76 ? 0.1 * Math.exp(-(t - 93.76) * 5.8) : 0;
    c.save();
    c.translate(942 + hit, 628 - hit * 0.25);
    c.scale(1.0 + punch, 1.0 + punch);
    c.translate(-942, -628);
    drawEntryway(c, t, { night: 0.86, clockH: 9, clockM: 0, clockSec: 0, porchGlow: 0.84 });
    // Grounded contact shadows directly under both pairs of shoes
    contactShadow(c, 768, 956, 0.72, 0.6, 1.15, -8, 1.04);
    contactShadow(c, 1142, 948, 0.68, 0.6, 1.15, 8, 1.12);
    // Dovvi recoiling in shock as Mom grips his right wrist (clean outward left arm!)
    fig(c, 'hero', 768, 956, 0.72, {
      exp: 'shock',
      yaw: 0.36,
      bodyYaw: 0.28,
      lean: -0.09,
      lookX: 0.72,
      armL: { hand: [-130, -186], pose: 'rest', bend: 1 },
      armR: { hand: [262, -455], pose: 'open', bend: 1 },
    });
    // Mom lunging cleanly to catch Dovvi's exact teal-cuffed right wrist! (942, 628 -> local [-294, -471])
    fig(c, 'maa', 1142, 948, 0.68, {
      exp: 'scared',
      yaw: -0.5,
      bodyYaw: -0.35,
      lean: -0.1,
      armL: { hand: [-294, -471], pose: 'grip', bend: -1 },
      armR: { hand: [170, -370], pose: 'rest', bend: -1 },
    });
    // Crisp small impact ring ONLY right at the wrist grab point
    drawRipple(c, 942, 628, t, 93.76, '#ff6b7a', 120, 9);
    drawEntrywayForeground(c, 0.86);
    c.restore();
    drawSpeedLines(c, t, 93.76, 0.3, 942, 628, '#ffcfd6', 18, 0.5);
    drawImpactFlash(c, t, 93.76, '#ff7d8a', 0.26, 0.2);
    vignette(c, 'rgba(4,1,12,', 0.6);
  }, { vig: 0.52 }],

  // 30. 95.82 — "And she whispers four words: Look under the door." (inside entryway!)
  [T.whisper4, (c, t) => {
    const z = lerp(1.02, 1.12, ramp(t, T.whisper4, 99.7));
    const mo = talkEnv(t, [[97.92, 99.62]]);
    c.save();
    c.translate(W / 2, H / 2);
    c.scale(z, z);
    c.translate(-W / 2, -H / 2);
    drawEntryway(c, t, { night: 0.9, clockH: 9, clockM: 0, porchGlow: 0.72 });
    c.fillStyle = 'rgba(6, 4, 18, 0.34)';
    c.fillRect(-40, -40, W + 80, H + 80);
    fig(c, 'hero', 760, 1340, 1.12, {
      exp: 'shock', yaw: 0.25, lookY: 0.55,
      armL: { hand: [-136, -195], pose: 'rest', bend: 1 },
      armR: { hand: [136, -195], pose: 'rest', bend: -1 },
    });
    fig(c, 'maa', 1180, 1340, 1.1, {
      exp: { ...C.EXP.scared, mo }, yaw: -0.55, tilt: -0.1,
      armL: { hand: [-146, -365], pose: 'rest', bend: 1 },
      armR: { hand: [146, -365], pose: 'rest', bend: -1 },
    });
    c.restore();
    vignette(c, 'rgba(2,1,8,', 0.72);
  }, { vig: 0.6, tone: 'rgba(18,22,70,.36)' }],

  // 31. 99.74 — FINALE: Low door trim + brass kickplate + doormat + unbroken porch light slit
  [T.porchLine, (c, t) => {
    const lt = t - T.porchLine;
    const z = lerp(1.0, 1.32, ramp(lt, 0, 10.5, 'io'));
    c.save();
    c.translate(W / 2, H * 0.56);
    c.scale(z, z);
    c.translate(-W / 2, -H * 0.56);

    const dy = H * 0.54;
    // Striped wallpaper edges & white baseboards flanking door jambs
    c.fillStyle = '#1b142c';
    c.fillRect(-100, -100, W + 200, dy + 100);
    c.fillStyle = '#2d2442';
    c.fillRect(-100, dy - 64, W + 200, 64);
    c.strokeStyle = INK; c.lineWidth = 4;
    c.strokeRect(-100, dy - 64, W + 200, 64);
    // Door casing jambs
    c.fillStyle = '#362d4e';
    c.fillRect(140, -100, 68, dy + 100); c.strokeRect(140, -100, 68, dy + 100);
    c.fillRect(W - 208, -100, 68, dy + 100); c.strokeRect(W - 208, -100, 68, dy + 100);

    // Rich wood door slab + raised panels + brushed brass kickplate
    const dg = c.createLinearGradient(0, 0, 0, dy);
    dg.addColorStop(0, '#180d1e');
    dg.addColorStop(1, '#341e26');
    c.fillStyle = dg;
    c.fillRect(208, -100, W - 416, dy + 100);
    c.strokeRect(208, -100, W - 416, dy + 100);
    c.strokeStyle = 'rgba(0,0,0,0.55)'; c.lineWidth = 7;
    c.strokeRect(290, 20, 610, dy - 160);
    c.strokeRect(1020, 20, 610, dy - 160);
    // Brass kickplate directly above the unbroken light slit
    c.fillStyle = '#6c5228'; c.strokeStyle = INK; c.lineWidth = 4;
    c.fillRect(262, dy - 98, W - 524, 72); c.strokeRect(262, dy - 98, W - 524, 72);
    c.fillStyle = 'rgba(255,228,150,0.22)';
    c.fillRect(268, dy - 90, W - 536, 16);

    // Hardwood floor planks sweeping toward camera
    const fg = c.createLinearGradient(0, dy, 0, H + 100);
    fg.addColorStop(0, '#3a2224'); fg.addColorStop(0.5, '#190f1e'); fg.addColorStop(1, '#06030b');
    c.fillStyle = fg;
    c.fillRect(-100, dy, W + 200, H - dy + 200);
    c.strokeStyle = 'rgba(4,2,10,0.55)'; c.lineWidth = 4;
    for (let i = -9; i <= 9; i++) {
      c.beginPath(); c.moveTo(W / 2 + i * 110, dy); c.lineTo(W / 2 + i * 320, H + 80); c.stroke();
    }

    // Coir doormat edge grounded below the unbroken golden porch light fan
    c.fillStyle = '#3c2620'; c.strokeStyle = INK; c.lineWidth = 5;
    c.beginPath();
    c.moveTo(310, dy + 225); c.lineTo(W - 310, dy + 225);
    c.lineTo(W - 140, H + 20); c.lineTo(140, H + 20); c.closePath();
    c.fill(); c.stroke();

    // COMPLETELY UNBROKEN golden porch light fan — zero feet, zero shadows!
    const lightPower = ramp(lt, 0, 0.45);
    const fan = c.createLinearGradient(0, dy, 0, H * 0.96);
    fan.addColorStop(0, rgba('#ffefab', 0.94 * lightPower));
    fan.addColorStop(0.28, rgba('#ffbe55', 0.44 * lightPower));
    fan.addColorStop(0.75, rgba('#ff9a38', 0.14 * lightPower));
    fan.addColorStop(1, 'rgba(255,154,56,0)');
    c.fillStyle = fan;
    c.beginPath();
    c.moveTo(212, dy); c.lineTo(W - 212, dy); c.lineTo(W + 180, H + 40); c.lineTo(-180, H + 40);
    c.closePath(); c.fill();

    // Razor-sharp unbroken horizontal line of bright light under the door
    c.fillStyle = rgba('#fffbe6', lightPower);
    c.fillRect(208, dy - 7, W - 416, 14);
    const hG = c.createLinearGradient(0, dy - 38, 0, dy + 42);
    hG.addColorStop(0, 'rgba(255,240,175,0)');
    hG.addColorStop(0.5, rgba('#ffe89a', 0.65 * lightPower));
    hG.addColorStop(1, 'rgba(255,240,175,0)');
    c.fillStyle = hG;
    c.fillRect(190, dy - 38, W - 380, 80);

    // Muffled cheerful voice ripples radiating from upper door (103.38–107.3s)
    if (t >= 103.38 && t <= 107.3) {
      for (let i = 0; i < 3; i++) {
        const u = (((t - 103.38) * 1.1 + i / 3) % 1);
        c.save();
        c.strokeStyle = '#ffd27a';
        c.globalAlpha = Math.sin(u * Math.PI) * 0.48;
        c.lineWidth = 7;
        c.beginPath();
        c.arc(W / 2, dy - 260, 40 + u * 260, 0, Math.PI * 2);
        c.stroke();
        c.restore();
      }
    }
    c.restore();

    F.motes(c, t * 0.6, 20, '255,235,180', 0.32);
    // Open-loop tension heartbeat pulse in the vignette (never breaks the golden light slit!)
    const beatPulse =
      (t >= 103.5 ? 0.06 * Math.pow(Math.max(0, Math.sin((t - 103.5) * Math.PI * 2)), 4) : 0) +
      (t >= 107.1 ? 0.05 : 0);
    const endDark = ramp(t, 110.2, 111.0);
    if (endDark > 0.01) {
      c.fillStyle = rgba('#04020a', endDark * 0.85);
      c.fillRect(0, 0, W, H);
    }
    vignette(c, 'rgba(2,1,8,', clamp(lerp(0.52, 0.86, ramp(t, 107.0, 110.0)) + beatPulse, 0, 0.94));
  }, { vig: 0.58, bloom: 0.22 }],
];

function draw(cv, c, frame) {
  const t = frame / FPS;
  let active = SHOTS[0];
  for (const s of SHOTS) {
    if (t >= s[0] - 1e-6) active = s;
  }
  active[1](c, t);
  F.grade(cv, c, frame, active[2] || {});
}

module.exports = { DUR, T, SHOTS, draw };
