// story.js — "Rule One: Part 2 — The Borrower" (1:58 / 118.0s)
// Bright, poppy color palette: warm orange/amber indoors, rich teal/blue night, deep violet Borrower.
// Word-level synced to Generated_Audio_December_30__2026_-_4_38PM_b7c10373.json.
const Q = require('../../library/world5');
const { W, H, FPS, INK, clamp, lerp, ease, ramp, kf, kick, hash, mix, rgba, layer, blurInto } = Q;
const { C, F } = Q;
const { blink } = C;

const DUR = 116.9;

// Exact word-level landmarks from Part 2 JSON
const T = {
  phoneBuzz:     0.00,
  bestFriend:    1.78,
  phonePhoto:    3.06,
  whipToDoor:    9.76,
  backToWall:   14.62,
  pullCurtains: 17.16,
  sitFloor:     19.24,
  borrowerName: 23.64,
  noFace:       26.40,
  soBorrows:    28.08,
  takesShape:   31.88,
  noShadow:     33.30,
  cantEnter:    34.90,
  sayCrazy:     38.82,
  howKnow:      42.84,
  momQuiet:     44.54,
  photoHands:   46.52,
  twoSisters:   51.14,
  hadSister:    53.84,
  fatherDoor:   56.00,
  sheRan:       59.36,
  notFinish:    61.78,
  notHaveTo:    62.96,
  yearsDiff:    64.66,
  curtainsLock: 67.24,
  seeFace:      69.22,
  neverRuin:    72.42,
  countingYou:  74.20,
  knockStops:   78.86,
  bothWait:     80.16,
  isItGone:     84.24,
  neverGoes:    86.08,
  kitchenCry:   89.58,
  pleaseVoice:  94.18,
  yourVoice:    97.22,
  heardSelf:    98.58,
  younger:     100.90,
  stomachCold: 104.34,
  dontTrust:   107.38,
  momTurns:    109.90,
  finalLine:   113.06,
};

// Editable on-screen text (minimal, centralized for dubbing/localization)
const TEXTS = {
  senderName: 'Sam (Best Friend)',
  photoTime: '10s ago',
  photoCaption: 'PARTY!!',
  commentHook: 'WHO WOULD YOU TRUST?',
  waitLabels: ['1 MIN', '5 MIN', '10 MIN'],
};

// Poppy color palette constants
const PAL = {
  amberWallTop: '#6b3859',
  amberWallMid: '#a85a48',
  amberWallLow: '#5a2d43',
  tealNightTop: '#053a54',
  tealNightMid: '#0b5d7a',
  tealNightLow: '#1d7fa8',
  violetDeep: '#3b0764',
  violetMid: '#7c3aed',
  violetGlow: '#c084fc',
  hotGold: '#ffd84d',
  hotCoral: '#ff4f79',
  hotCyan: '#35e6ff',
};

// Smooth lip-sync envelope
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

// Living breathing offset (nobody stands frozen!)
const breathe = (t, phase = 0, amp = 3.5) => Math.sin(t * 2.5 + phase) * amp;
const sway = (t, phase = 0, amp = 0.025) => Math.sin(t * 1.9 + phase) * amp;

const fig = (c, who, x, y, s, pose) => {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  C.figure(c, who, pose, s);
  c.restore();
};

function vignette(c, col = 'rgba(22,8,44,', strength = 0.36) {
  const g = c.createRadialGradient(W * 0.5, H * 0.48, H * 0.32, W * 0.5, H * 0.5, H * 0.98);
  g.addColorStop(0, col + '0)');
  g.addColorStop(1, col + strength + ')');
  c.fillStyle = g;
  c.fillRect(-40, -40, W + 80, H + 80);
}

function contactShadow(c, x, y, s, alpha = 0.46, stretch = 1, offX = 0) {
  c.save();
  c.translate(x + offX, y - 1);
  const w = 148 * s * stretch;
  const h = Math.max(8, 22 * s);
  const g = c.createRadialGradient(0, 0, w * 0.08, 0, 0, w);
  g.addColorStop(0, rgba('#1f0a38', alpha));
  g.addColorStop(0.6, rgba('#1f0a38', alpha * 0.45));
  g.addColorStop(1, 'rgba(31,10,56,0)');
  c.scale(1, h / w);
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, 0, w, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function propShadow(c, x, y, rx, ry, alpha = 0.34) {
  c.save();
  const g = c.createRadialGradient(x, y, rx * 0.1, x, y, rx);
  g.addColorStop(0, rgba('#1e0c36', alpha));
  g.addColorStop(1, 'rgba(30,12,54,0)');
  c.translate(x, y);
  c.scale(1, ry / Math.max(1, rx));
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, 0, rx, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function drawRipple(c, x, y, t, t0, col = PAL.hotGold, maxR = 260, lw = 8, dur = 1.15) {
  const dt = t - t0;
  if (dt < 0 || dt > dur) return;
  const u = dt / dur;
  c.save();
  c.globalAlpha = (1 - u) * 0.9;
  c.strokeStyle = col;
  c.lineWidth = lw * (1 - u * 0.55);
  c.beginPath();
  c.arc(x, y, 22 + ease.out(u) * maxR, 0, Math.PI * 2);
  c.stroke();
  c.restore();
}

function drawImpactFlash(c, t, t0, col = '#ffd84d', peak = 0.25, dur = 0.2) {
  const dt = t - t0;
  if (dt < 0 || dt > dur) return;
  c.save();
  c.fillStyle = rgba(col, peak * Math.pow(1 - dt / dur, 2));
  c.fillRect(-40, -40, W + 80, H + 80);
  c.restore();
}

function drawSpeedLines(c, t, t0, dur = 0.32, cx = W / 2, cy = H / 2, col = PAL.hotGold, count = 18, peak = 0.55) {
  const dt = t - t0;
  if (dt < 0 || dt > dur) return;
  const u = dt / dur;
  c.save();
  c.translate(cx, cy);
  c.strokeStyle = rgba(col, peak * Math.sin(u * Math.PI));
  c.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2 + hash(i * 13.7) * 0.16;
    const r0 = 210 + hash(i * 5.9) * 140 + u * 85;
    const r1 = 760 + hash(i * 9.3) * 380;
    c.lineWidth = 3.5 + hash(i * 3.7) * 5;
    c.beginPath();
    c.moveTo(Math.cos(ang) * r0, Math.sin(ang) * r0);
    c.lineTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
    c.stroke();
  }
  c.restore();
}

// ---------------- Shared Poppy House Helpers (consistent w/ Part 1!) ----------------

function drawWarmWoodFloor(c, yTop, mood = 0.35) {
  const g = c.createLinearGradient(0, yTop, 0, H + 40);
  g.addColorStop(0, mix('#7c4632', '#3c2440', mood));
  g.addColorStop(1, mix('#48261f', '#1c1230', mood));
  c.fillStyle = g;
  c.fillRect(-60, yTop, W + 120, H - yTop + 60);
  c.strokeStyle = rgba('#220b2c', 0.32);
  c.lineWidth = 3;
  for (let i = -8; i <= 8; i++) {
    c.beginPath();
    c.moveTo(W / 2 + i * 95, yTop);
    c.lineTo(W / 2 + i * 260, H + 40);
    c.stroke();
  }
  for (let r = 1; r <= 5; r++) {
    const yy = yTop + Math.pow(r / 5, 1.55) * (H - yTop);
    c.beginPath();
    c.moveTo(-60, yy); c.lineTo(W + 60, yy);
    c.stroke();
  }
}

function drawFramedPhoto(c, x, y, w, h, variant, mood = 0.35) {
  c.save();
  c.fillStyle = rgba('#18082a', 0.32);
  c.beginPath(); c.roundRect(x + 6, y + 8, w, h, 4); c.fill();
  c.fillStyle = mix('#78452e', '#382442', mood);
  c.strokeStyle = INK; c.lineWidth = 4;
  c.beginPath(); c.roundRect(x, y, w, h, 4); c.fill(); c.stroke();
  const m = Math.max(8, Math.round(Math.min(w, h) * 0.11));
  c.fillStyle = '#fff5e4';
  c.fillRect(x + m, y + m, w - m * 2, h - m * 2);
  const px = x + m + 3, py = y + m + 3, pw = w - (m + 3) * 2, ph = h - (m + 3) * 2;
  c.save();
  c.beginPath(); c.rect(px, py, pw, ph); c.clip();
  if (variant === 0) {
    c.fillStyle = '#7ed3ff'; c.fillRect(px, py, pw, ph);
    c.fillStyle = '#ffcb74'; c.fillRect(px, py + ph * 0.66, pw, ph * 0.38);
    c.fillStyle = '#9a3b58';
    c.beginPath(); c.arc(px + pw * 0.38, py + ph * 0.44, pw * 0.15, 0, 7); c.fill();
    c.beginPath(); c.roundRect(px + pw * 0.22, py + ph * 0.56, pw * 0.32, ph * 0.42, 8); c.fill();
    c.fillStyle = '#e5a823';
    c.beginPath(); c.roundRect(px + pw * 0.52, py + ph * 0.64, pw * 0.24, ph * 0.36, 6); c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath(); c.arc(px + pw * 0.64, py + ph * 0.53, pw * 0.11, 0, 7); c.fill();
  } else {
    const sg = c.createLinearGradient(0, py, 0, py + ph);
    sg.addColorStop(0, '#ffcb6b'); sg.addColorStop(1, '#ff7d6b');
    c.fillStyle = sg; c.fillRect(px, py, pw, ph);
    c.fillStyle = '#fff5c0'; c.beginPath(); c.arc(px + pw * 0.64, py + ph * 0.34, pw * 0.17, 0, 7); c.fill();
    c.fillStyle = '#1f5a75';
    c.beginPath(); c.moveTo(px, py + ph * 0.72); c.quadraticCurveTo(px + pw * 0.35, py + ph * 0.44, px + pw * 0.72, py + ph * 0.72); c.lineTo(px + pw, py + ph * 0.6); c.lineTo(px + pw, py + ph); c.lineTo(px, py + ph); c.closePath(); c.fill();
  }
  c.restore();
  c.restore();
}

function drawPottedPlant(c, x, y, s, mood = 0.3) {
  c.save();
  propShadow(c, x, y + 4 * s, 68 * s, 16 * s, 0.34);
  c.translate(x, y); c.scale(s, s);
  c.fillStyle = mix('#d96f4a', '#5e3242', mood * 0.5);
  c.strokeStyle = INK; c.lineWidth = 5;
  c.beginPath(); c.moveTo(-46, -98); c.lineTo(46, -98); c.lineTo(34, 0); c.lineTo(-34, 0); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = mix('#f08d62', '#704050', mood * 0.5);
  c.beginPath(); c.roundRect(-52, -116, 104, 24, 8); c.fill(); c.stroke();
  const leaves = [
    [-34, -185, -0.58, 72, 26, '#289e78'],
    [32, -192, 0.55, 76, 26, '#1f8a6b'],
    [-58, -148, -1.05, 62, 22, '#34b58b'],
    [56, -150, 1.0, 62, 22, '#249473'],
    [-10, -225, -0.16, 86, 28, '#46c79c'],
    [14, -218, 0.22, 82, 26, '#2ca880'],
  ];
  for (const [lx, ly, ang, rw, rh, col] of leaves) {
    c.save();
    c.strokeStyle = '#185442'; c.lineWidth = 5;
    c.beginPath(); c.moveTo(0, -108); c.quadraticCurveTo(lx * 0.4, -135, lx, ly); c.stroke();
    c.translate(lx, ly); c.rotate(ang);
    c.fillStyle = mix(col, '#104954', mood * 0.45);
    c.strokeStyle = INK; c.lineWidth = 4;
    c.beginPath(); c.ellipse(0, 0, rw * 0.42, rh, 0, 0, 7); c.fill(); c.stroke();
    c.restore();
  }
  c.restore();
}

function drawBrassLock(c, lx, ly, mood = 0.25) {
  const bDark = mix('#9e7428', '#5c4224', mood * 0.4);
  const bMid = mix('#e0b34c', '#9c7830', mood * 0.3);
  const bHi = '#fff0a4';
  c.fillStyle = rgba('#120624', 0.36);
  c.beginPath(); c.roundRect(lx - 15, ly - 102, 34, 62, 16); c.fill();
  c.beginPath(); c.arc(lx + 3, ly + 4, 21, 0, 7); c.fill();
  c.fillStyle = bMid; c.strokeStyle = INK; c.lineWidth = 3;
  c.beginPath(); c.roundRect(lx - 17, ly - 104, 34, 58, 15); c.fill(); c.stroke();
  c.fillStyle = bDark;
  c.beginPath(); c.arc(lx, ly - 75, 11, 0, 7); c.fill(); c.stroke();
  c.save(); c.translate(lx, ly - 75); c.rotate(-0.42);
  c.fillStyle = bHi; c.beginPath(); c.roundRect(-16, -4.5, 32, 9, 4); c.fill(); c.stroke();
  c.restore();
  c.fillStyle = bMid; c.beginPath(); c.arc(lx, ly, 20, 0, 7); c.fill(); c.stroke();
  c.fillStyle = bDark; c.beginPath(); c.arc(lx, ly, 10, 0, 7); c.fill();
  const lg = c.createLinearGradient(0, ly - 9, 0, ly + 8);
  lg.addColorStop(0, bHi); lg.addColorStop(0.55, bMid); lg.addColorStop(1, bDark);
  c.fillStyle = lg;
  c.beginPath();
  c.moveTo(lx + 6, ly - 8); c.lineTo(lx - 52, ly - 6);
  c.quadraticCurveTo(lx - 60, ly - 5, lx - 60, ly + 1);
  c.quadraticCurveTo(lx - 60, ly + 7, lx - 52, ly + 8);
  c.lineTo(lx + 6, ly + 7); c.quadraticCurveTo(lx + 11, ly, lx + 6, ly - 8);
  c.closePath(); c.fill(); c.stroke();
}

function drawClock(c, cx, cy, r, hr, min, sec, mood = 0.25, pulse = 0) {
  c.save();
  c.translate(cx, cy);
  if (pulse > 0.01) {
    const g = c.createRadialGradient(0, 0, r * 0.72, 0, 0, r * 1.6);
    g.addColorStop(0, rgba(PAL.hotCoral, 0.55 * pulse));
    g.addColorStop(1, 'rgba(255,79,121,0)');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 1.6, 0, 7); c.fill();
  }
  c.fillStyle = rgba('#180828', 0.36); c.beginPath(); c.arc(8, 10, r, 0, 7); c.fill();
  c.fillStyle = mix('#78452e', '#3c2544', mood);
  c.strokeStyle = INK; c.lineWidth = r * 0.06;
  c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.stroke();
  c.fillStyle = '#fff5e0';
  c.beginPath(); c.arc(0, 0, r * 0.84, 0, 7); c.fill(); c.stroke();
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
    const major = i % 5 === 0;
    c.strokeStyle = INK; c.lineWidth = major ? r * 0.036 : r * 0.014;
    c.beginPath();
    c.moveTo(Math.cos(a) * r * (major ? 0.68 : 0.75), Math.sin(a) * r * (major ? 0.68 : 0.75));
    c.lineTo(Math.cos(a) * r * 0.81, Math.sin(a) * r * 0.81);
    c.stroke();
  }
  c.fillStyle = INK; c.font = `800 ${Math.round(r * 0.22)}px "Fira Sans", sans-serif`;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('12', 0, -r * 0.54); c.fillText('3', r * 0.56, 0);
  c.fillText('6', 0, r * 0.56); c.fillText('9', -r * 0.54, 0);
  const ha = ((hr % 12) + min / 60) / 12 * Math.PI * 2 - Math.PI / 2;
  const ma = (min + sec / 60) / 60 * Math.PI * 2 - Math.PI / 2;
  const sa = sec / 60 * Math.PI * 2 - Math.PI / 2;
  c.lineCap = 'round';
  c.strokeStyle = INK; c.lineWidth = r * 0.075;
  c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(ha) * r * 0.44, Math.sin(ha) * r * 0.44); c.stroke();
  c.lineWidth = r * 0.05;
  c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(ma) * r * 0.64, Math.sin(ma) * r * 0.64); c.stroke();
  c.strokeStyle = PAL.hotCoral; c.lineWidth = r * 0.025;
  c.beginPath(); c.moveTo(-Math.cos(sa) * r * 0.14, -Math.sin(sa) * r * 0.14); c.lineTo(Math.cos(sa) * r * 0.72, Math.sin(sa) * r * 0.72); c.stroke();
  c.fillStyle = INK; c.beginPath(); c.arc(0, 0, r * 0.07, 0, 7); c.fill();
  c.restore();
}

// Poppy Living Room / Entryway matching Part 1's exact layout (warmer amber/gold indoors + rich teal night!)
function drawPoppyEntryway(c, t, o = {}) {
  const mood = o.mood ?? 0.35;          // 0 = bright warm, 0.7 = vivid tense (still colorful!)
  const curtainShut = o.curtainShut ?? 0; // 0 = open, 1 = pulled shut!
  const borrowerAura = o.borrowerAura ?? 0;
  const porchGlow = o.porchGlow ?? 1;
  const floorY = H * 0.77;

  // ---- Warm orange-amber wallpapered wall ----
  const wg = c.createLinearGradient(0, 0, 0, floorY);
  wg.addColorStop(0, mix('#8c4962', '#3d2458', mood * 0.65));
  wg.addColorStop(0.55, mix('#c9704a', '#64385c', mood * 0.58));
  wg.addColorStop(1, mix('#91473b', '#412142', mood * 0.62));
  c.fillStyle = wg;
  c.fillRect(-80, -60, W + 160, floorY + 70);

  // Subtle wallpaper stripes
  c.fillStyle = rgba('#ffe4b8', lerp(0.11, 0.05, mood));
  for (let sx = -40; sx < W + 80; sx += 72) {
    c.fillRect(sx, -60, 28, H * 0.62);
  }
  // Crown molding, chair rail, wainscoting, baseboard
  c.fillStyle = mix('#fae5c8', '#523c6c', mood * 0.55);
  c.fillRect(-80, 0, W + 160, 26);
  c.strokeStyle = INK; c.lineWidth = 3.5;
  c.beginPath(); c.moveTo(-80, 26); c.lineTo(W + 80, 26); c.stroke();

  c.fillStyle = mix('#7f3f3a', '#352048', mood * 0.65);
  c.fillRect(-80, H * 0.58, W + 160, floorY - H * 0.58);
  c.fillStyle = mix('#f4dec2', '#523b68', mood * 0.55);
  c.fillRect(-80, H * 0.58 - 10, W + 160, 16);
  c.strokeRect(-80, H * 0.58 - 10, W + 160, 16);
  c.strokeStyle = rgba('#1f0a34', 0.3); c.lineWidth = 3.5;
  for (let wx = 40; wx < W - 80; wx += 220) {
    c.strokeRect(wx, H * 0.61, 180, floorY - H * 0.65);
  }
  c.fillStyle = mix('#f4dec2', '#4c3660', mood * 0.55);
  c.fillRect(-80, floorY - 22, W + 160, 22);
  c.strokeStyle = INK; c.lineWidth = 3.5;
  c.beginPath(); c.moveTo(-80, floorY - 22); c.lineTo(W + 80, floorY - 22); c.stroke();

  drawWarmWoodFloor(c, floorY, mood);

  // Bright warm woven rug
  const rgX = 350, rgY = floorY + 75;
  c.fillStyle = mix('#d14f52', '#642450', mood * 0.5);
  c.strokeStyle = INK; c.lineWidth = 4;
  c.beginPath(); c.moveTo(rgX - 280, rgY - 30); c.lineTo(rgX + 260, rgY - 30); c.lineTo(rgX + 350, rgY + 125); c.lineTo(rgX - 380, rgY + 125); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = '#ffcf56'; c.lineWidth = 5;
  c.beginPath(); c.moveTo(rgX - 250, rgY - 14); c.lineTo(rgX + 234, rgY - 14); c.lineTo(rgX + 312, rgY + 106); c.lineTo(rgX - 340, rgY + 106); c.closePath(); c.stroke();

  // Welcome doormat
  const dmX = W / 2, dmY = H * 0.822;
  c.fillStyle = mix('#d68d46', '#6d443e', mood * 0.4);
  c.strokeStyle = INK; c.lineWidth = 4.5;
  c.beginPath(); c.moveTo(dmX - 180, dmY - 24); c.lineTo(dmX + 180, dmY - 24); c.lineTo(dmX + 236, dmY + 34); c.lineTo(dmX - 236, dmY + 34); c.closePath(); c.fill(); c.stroke();

  // Left-wall window showing RICH TEAL-BLUE night sky!
  const wx = 152, wy = 165, ww = 290, wh = 315;
  const sky = c.createLinearGradient(wx, wy, wx, wy + wh);
  sky.addColorStop(0, PAL.tealNightTop);
  sky.addColorStop(0.6, PAL.tealNightMid);
  sky.addColorStop(1, PAL.tealNightLow);
  c.save();
  c.fillStyle = sky; c.fillRect(wx, wy, ww, wh);
  c.beginPath(); c.rect(wx, wy, ww, wh); c.clip();
  // Bright crescent moon & crisp stars
  c.fillStyle = '#fff5c0';
  c.beginPath(); c.arc(wx + ww * 0.72, wy + wh * 0.22, 30, 0, 7); c.fill();
  c.fillStyle = PAL.tealNightTop;
  c.beginPath(); c.arc(wx + ww * 0.77, wy + wh * 0.19, 25, 0, 7); c.fill();
  for (let i = 0; i < 8; i++) {
    c.fillStyle = '#c8f6ff';
    c.beginPath(); c.arc(wx + 24 + hash(i * 3) * (ww - 48), wy + 22 + hash(i * 5) * 140, 2.8, 0, 7); c.fill();
  }
  c.fillStyle = '#07314a';
  c.beginPath(); c.moveTo(wx - 10, wy + wh * 0.72); c.lineTo(wx + ww * 0.3, wy + wh * 0.56); c.lineTo(wx + ww * 0.65, wy + wh * 0.74); c.lineTo(wx + ww * 0.65, wy + wh); c.lineTo(wx - 10, wy + wh); c.closePath(); c.fill();
  c.fillStyle = PAL.hotGold; c.fillRect(wx + ww * 0.24, wy + wh * 0.76, 30, 32);
  c.fillStyle = '#062c42';
  for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(wx + ww * 0.58 + i * 48, wy + wh * 0.9, 52 + hash(i) * 20, 0, 7); c.fill(); }
  c.restore();
  c.strokeStyle = mix('#faf0de', '#644f82', mood * 0.5); c.lineWidth = 14; c.strokeRect(wx, wy, ww, wh);
  c.strokeStyle = INK; c.lineWidth = 4.5; c.strokeRect(wx, wy, ww, wh);
  c.strokeStyle = mix('#faf0de', '#644f82', mood * 0.5); c.lineWidth = 8;
  c.beginPath(); c.moveTo(wx + ww / 2, wy); c.lineTo(wx + ww / 2, wy + wh); c.moveTo(wx, wy + wh * 0.52); c.lineTo(wx + ww, wy + wh * 0.52); c.stroke();
  c.strokeStyle = INK; c.lineWidth = 2.5; c.stroke();
  // Curtain rod
  const ry = wy - 22;
  c.strokeStyle = INK; c.lineWidth = 10; c.beginPath(); c.moveTo(wx - 54, ry); c.lineTo(wx + ww + 54, ry); c.stroke();
  c.strokeStyle = '#f2be4c'; c.lineWidth = 5; c.stroke();
  // Animated pleated curtains (open or pulled shut!)
  const closedW = ww * 0.5 + 38;
  const openW = Math.max(66, ww * 0.24);
  const cw = lerp(openW, closedW, curtainShut);
  for (const side of [-1, 1]) {
    const bx = side < 0 ? wx - 36 : wx + ww + 36;
    const inner = bx - side * cw;
    const cg = c.createLinearGradient(bx, 0, inner, 0);
    cg.addColorStop(0, '#9a3656'); cg.addColorStop(0.75, '#c44d68'); cg.addColorStop(1, '#ff9c6e');
    c.fillStyle = cg; c.strokeStyle = INK; c.lineWidth = 4;
    c.beginPath();
    c.moveTo(bx, ry + 4); c.lineTo(inner, ry + 4);
    c.quadraticCurveTo(inner + side * 8 * (1 - curtainShut), wy + wh * 0.55, inner - side * 4 * (1 - curtainShut), wy + wh + 95);
    c.lineTo(bx + side * 8, wy + wh + 95); c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = rgba('#2e0e28', 0.35); c.lineWidth = 3;
    for (let f = 1; f <= 3; f++) {
      const fx = lerp(bx, inner, f / 4);
      c.beginPath(); c.moveTo(fx, ry + 8); c.lineTo(fx, wy + wh + 88); c.stroke();
    }
  }
  // Cool teal moonlight beam when curtains are open
  if (curtainShut < 0.85) {
    const mlG = c.createLinearGradient(290, 488, 520, H * 0.96);
    mlG.addColorStop(0, rgba(PAL.hotCyan, 0.24 * (1 - curtainShut)));
    mlG.addColorStop(1, 'rgba(53,230,255,0)');
    c.fillStyle = mlG;
    c.beginPath(); c.moveTo(156, 488); c.lineTo(438, 488); c.lineTo(720, H); c.lineTo(80, H); c.closePath(); c.fill();
  }

  // Framed family photos
  drawFramedPhoto(c, 505, 232, 92, 114, 0, mood);
  drawFramedPhoto(c, 514, 372, 108, 86, 1, mood);
  drawFramedPhoto(c, 1538, 210, 120, 96, 1, mood);
  drawFramedPhoto(c, 1554, 336, 92, 116, 0, mood);

  // Front door & sidelight (same exact placement as Part 1!)
  const dw = 420, dh = 690, dx = W / 2 - dw / 2, dy = floorY - dh;
  const sgx = dx - 110, sgw = 82;
  c.fillStyle = mix('#fae5c8', '#523c6c', mood * 0.5); c.strokeStyle = INK; c.lineWidth = 5;
  c.fillRect(sgx - 14, dy - 18, sgw + 28, dh + 18); c.strokeRect(sgx - 14, dy - 18, sgw + 28, dh + 18);
  const glg = c.createLinearGradient(sgx, dy, sgx + sgw, dy + dh * 0.72);
  glg.addColorStop(0, borrowerAura > 0.1 ? mix('#1c79a6', PAL.violetMid, borrowerAura) : '#2898c8');
  glg.addColorStop(0.6, borrowerAura > 0.1 ? PAL.violetDeep : '#0d5678');
  glg.addColorStop(1, '#092e4a');
  c.fillStyle = glg;
  c.fillRect(sgx, dy + 24, sgw, dh * 0.66); c.strokeRect(sgx, dy + 24, sgw, dh * 0.66);
  for (let m = 1; m <= 3; m++) {
    const my = dy + 24 + (dh * 0.66) * (m / 4);
    c.beginPath(); c.moveTo(sgx, my); c.lineTo(sgx + sgw, my); c.stroke();
  }

  // Door frame & warm mahogany slab
  c.fillStyle = mix('#fae5c8', '#523c6c', mood * 0.5); c.strokeStyle = INK; c.lineWidth = 5.5;
  c.fillRect(dx - 24, dy - 24, dw + 48, dh + 24); c.strokeRect(dx - 24, dy - 24, dw + 48, dh + 24);
  const dg = c.createLinearGradient(dx, dy, dx + dw, dy + dh);
  dg.addColorStop(0, mix('#a6583b', '#52295a', mood * 0.4));
  dg.addColorStop(1, mix('#6e3326', '#331642', mood * 0.4));
  c.fillStyle = dg;
  c.fillRect(dx, dy, dw, dh); c.strokeRect(dx, dy, dw, dh);
  for (const [px, py, pw, ph] of [[dx + 44, dy + 48, 146, 220], [dx + 230, dy + 48, 146, 220], [dx + 44, dy + 320, 146, 290], [dx + 230, dy + 320, 146, 290]]) {
    c.fillStyle = rgba('#000000', 0.14); c.fillRect(px, py, pw, ph);
    c.strokeStyle = rgba('#1c0824', 0.55); c.lineWidth = 5; c.strokeRect(px, py, pw, ph);
  }
  c.fillStyle = '#e0b34c'; c.strokeStyle = INK; c.lineWidth = 3.5;
  c.fillRect(dx + 22, dy + dh - 52, dw - 44, 34); c.strokeRect(dx + 22, dy + dh - 52, dw - 44, 34);
  c.fillStyle = '#ffe072'; c.beginPath(); c.arc(dx + dw / 2, dy + 230, 11, 0, 7); c.fill(); c.stroke();
  drawBrassLock(c, dx + dw - 62, dy + dh * 0.52, mood);

  // Under-door porch glow (vivid gold or eerie violet glow!)
  if (porchGlow > 0.01) {
    const glowCol = borrowerAura > 0.35 ? PAL.violetGlow : PAL.hotGold;
    const sy = floorY - 4;
    const beamG = c.createLinearGradient(0, sy, 0, sy + 160);
    beamG.addColorStop(0, rgba(glowCol, 0.85 * porchGlow));
    beamG.addColorStop(0.35, rgba(glowCol, 0.32 * porchGlow));
    beamG.addColorStop(1, 'rgba(255,216,77,0)');
    c.fillStyle = beamG;
    c.beginPath(); c.moveTo(dx + 4, sy); c.lineTo(dx + dw - 4, sy); c.lineTo(dx + dw + 165, sy + 160); c.lineTo(dx - 165, sy + 160); c.closePath(); c.fill();
    c.fillStyle = '#fff9de'; c.fillRect(dx + 4, sy - 2, dw - 8, 10);
  }

  // Deep violet Borrower aura leaking around door edges when active
  if (borrowerAura > 0.05) {
    const vg = c.createRadialGradient(W / 2, dy + dh * 0.45, 40, W / 2, dy + dh * 0.45, 460);
    vg.addColorStop(0, rgba(PAL.violetMid, 0.45 * borrowerAura));
    vg.addColorStop(0.5, rgba(PAL.violetDeep, 0.25 * borrowerAura));
    vg.addColorStop(1, 'rgba(59,7,100,0)');
    c.fillStyle = vg; c.fillRect(-60, -60, W + 120, H + 120);
  }

  // Sofa (rich teal velvet!)
  const sx = 34, sy = floorY + 26, sw = 424, sh = 220;
  propShadow(c, sx + sw * 0.5, sy + 6, sw * 0.54, 24, 0.36);
  c.fillStyle = '#1f8a9c'; c.strokeStyle = INK; c.lineWidth = 5;
  c.beginPath(); c.roundRect(sx + 18, sy - sh, sw - 36, sh * 0.68, 22); c.fill(); c.stroke();
  c.fillStyle = '#28a4b8';
  c.beginPath(); c.roundRect(sx + 28, sy - sh + 18, (sw - 64) / 2, sh * 0.48, 16); c.fill(); c.stroke();
  c.beginPath(); c.roundRect(sx + 36 + (sw - 64) / 2, sy - sh + 18, (sw - 64) / 2, sh * 0.48, 16); c.fill(); c.stroke();
  c.fillStyle = '#1b7a8c';
  c.beginPath(); c.roundRect(sx + 8, sy - sh * 0.46, sw - 16, sh * 0.34, 14); c.fill(); c.stroke();
  // Bright mustard throw + coral accent pillow
  c.fillStyle = '#f6b835';
  c.beginPath(); c.moveTo(sx + sw - 118, sy - sh + 22); c.lineTo(sx + sw - 48, sy - sh + 22); c.lineTo(sx + sw - 38, sy - sh * 0.22); c.lineTo(sx + sw - 108, sy - sh * 0.22); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#ff6b7a';
  c.beginPath(); c.roundRect(sx + 42, sy - sh * 0.68, 76, 68, 14); c.fill(); c.stroke();
  for (const ax of [sx, sx + sw - 44]) {
    c.fillStyle = '#2396a8';
    c.beginPath(); c.roundRect(ax, sy - sh * 0.68, 44, sh * 0.58, 16); c.fill(); c.stroke();
  }

  // Console table + BRIGHT WARM ORANGE/YELLOW LAMP! (main indoor key light!)
  const cx = 1296, cy = floorY + 28, cw2 = 298, ch2 = 200;
  const lx = cx + cw2 * 0.55, ly = cy - ch2 - 110;
  const lampPool = c.createRadialGradient(lx, ly, 20, lx, ly, 690);
  lampPool.addColorStop(0, 'rgba(255,232,128,0.82)');
  lampPool.addColorStop(0.32, 'rgba(255,158,64,0.34)');
  lampPool.addColorStop(1, 'rgba(255,140,48,0)');
  c.fillStyle = lampPool; c.beginPath(); c.arc(lx, ly, 690, 0, 7); c.fill();

  propShadow(c, cx + cw2 / 2, cy + 6, cw2 * 0.54, 18, 0.36);
  c.fillStyle = '#824d34'; c.strokeStyle = INK; c.lineWidth = 4.5;
  c.fillRect(cx + 18, cy - ch2 + 44, 16, ch2 - 44); c.strokeRect(cx + 18, cy - ch2 + 44, 16, ch2 - 44);
  c.fillRect(cx + cw2 - 34, cy - ch2 + 44, 16, ch2 - 44); c.strokeRect(cx + cw2 - 34, cy - ch2 + 44, 16, ch2 - 44);
  c.fillStyle = '#9c5e3c'; c.fillRect(cx - 10, cy - ch2, cw2 + 20, 18); c.strokeRect(cx - 10, cy - ch2, cw2 + 20, 18);
  c.fillStyle = '#824d34'; c.fillRect(cx + 6, cy - ch2 + 18, cw2 - 12, 42); c.strokeRect(cx + 6, cy - ch2 + 18, cw2 - 12, 42);
  // Key bowl + glowing turquoise ceramic lamp
  c.fillStyle = '#f5ebe0';
  c.beginPath(); c.moveTo(cx + 28, cy - ch2 - 18); c.lineTo(cx + 96, cy - ch2 - 18); c.quadraticCurveTo(cx + 88, cy - ch2, cx + 62, cy - ch2); c.quadraticCurveTo(cx + 36, cy - ch2, cx + 28, cy - ch2 - 18); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#1f9eb0';
  c.beginPath(); c.ellipse(lx, cy - ch2 - 42, 26, 42, 0, 0, 7); c.fill(); c.stroke();
  const shG = c.createLinearGradient(0, ly - 58, 0, ly + 18);
  shG.addColorStop(0, '#fff7c4'); shG.addColorStop(1, '#ffb446');
  c.fillStyle = shG;
  c.beginPath(); c.moveTo(lx - 38, ly - 52); c.lineTo(lx + 38, ly - 52); c.lineTo(lx + 62, ly + 22); c.lineTo(lx - 62, ly + 22); c.closePath(); c.fill(); c.stroke();

  // Plant + bookshelf
  drawPottedPlant(c, 1652, floorY + 34, 0.62, mood);
  const bx = 1708, by = floorY + 34, bw = 194, bh = 520;
  c.fillStyle = '#754434'; c.strokeStyle = INK; c.lineWidth = 5;
  c.fillRect(bx, by - bh, bw, bh); c.strokeRect(bx, by - bh, bw, bh);
  const bCols = ['#ff5c6c', '#2cb5cc', '#ffc238', '#38ba8c', '#9c5ee0', '#fff0d6'];
  for (let b = 0; b < 4; b++) {
    const sy0 = by - bh + 16 + b * 124;
    c.fillStyle = '#381e2d'; c.fillRect(bx + 14, sy0, bw - 28, 108); c.strokeRect(bx + 14, sy0, bw - 28, 108);
    let xx = bx + 22;
    for (let k = 0; k < 5; k++) {
      const tw = 22 + Math.round(hash(b * 7 + k) * 10);
      const th = 68 + Math.round(hash(b * 3 + k * 5) * 30);
      c.fillStyle = bCols[(b + k) % bCols.length]; c.lineWidth = 2.5;
      c.fillRect(xx, sy0 + 108 - th, tw, th); c.strokeRect(xx, sy0 + 108 - th, tw, th);
      xx += tw + 4;
    }
  }

  // Wall clock (always 9:00+ in Part 2)
  if (o.showClock !== false) {
    drawClock(c, 1358, 250, 86, o.clockH ?? 9, o.clockM ?? 1, o.clockSec ?? (t * 6) % 60, mood, borrowerAura * 0.5);
  }
}

// Poppy cozy American Kitchen (for the crying window reveal & finale!)
function drawPoppyKitchen(c, t, o = {}) {
  const violetGlow = o.violetGlow ?? 0.85;
  const floorY = H * 0.78;
  // Warm yellow-orange kitchen upper walls
  const wg = c.createLinearGradient(0, 0, 0, floorY);
  wg.addColorStop(0, '#9c4e66'); wg.addColorStop(0.55, '#c97444'); wg.addColorStop(1, '#7a3f38');
  c.fillStyle = wg; c.fillRect(-80, -60, W + 160, floorY + 70);
  // Subtle geometric backsplash tile band
  c.fillStyle = '#ffecc8';
  c.fillRect(-60, H * 0.50, W + 120, H * 0.14);
  c.strokeStyle = rgba('#784c3c', 0.25); c.lineWidth = 2.5;
  for (let x = 0; x < W; x += 64) {
    c.beginPath(); c.moveTo(x, H * 0.50); c.lineTo(x, H * 0.64); c.stroke();
  }
  c.beginPath(); c.moveTo(0, H * 0.57); c.lineTo(W, H * 0.57); c.stroke();

  drawWarmWoodFloor(c, floorY, 0.28);

  // Overhead warm amber pendant lamp (key indoor light!)
  const plx = W * 0.22;
  const glow = c.createRadialGradient(plx, 150, 18, plx, 520, 620);
  glow.addColorStop(0, 'rgba(255,232,126,0.72)');
  glow.addColorStop(0.4, 'rgba(255,152,64,0.22)');
  glow.addColorStop(1, 'rgba(255,152,64,0)');
  c.fillStyle = glow; c.beginPath(); c.arc(plx, 380, 620, 0, 7); c.fill();
  c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.moveTo(plx, 0); c.lineTo(plx, 128); c.stroke();
  c.fillStyle = '#ffd25a'; c.beginPath(); c.moveTo(plx - 36, 118); c.lineTo(plx + 36, 118); c.lineTo(plx + 86, 178); c.lineTo(plx - 86, 178); c.closePath(); c.fill(); c.stroke();

  // Left-side upper wall cabinet + fridge
  c.fillStyle = '#f2dfc0'; c.strokeStyle = INK; c.lineWidth = 4.5;
  c.fillRect(60, 160, 290, 260); c.strokeRect(60, 160, 290, 260);
  c.beginPath(); c.moveTo(205, 160); c.lineTo(205, 420); c.stroke();
  c.fillStyle = '#e0b34c';
  c.beginPath(); c.arc(185, 340, 6, 0, 7); c.arc(225, 340, 6, 0, 7); c.fill();
  // Pastel teal American refrigerator on far right
  c.fillStyle = '#38a8b8'; c.beginPath(); c.roundRect(1540, 210, 290, floorY - 190, 22); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(1540, 420); c.lineTo(1830, 420); c.stroke();
  c.fillStyle = '#fff5e0';
  c.beginPath(); c.roundRect(1564, 300, 16, 86, 8); c.fill(); c.stroke();
  c.beginPath(); c.roundRect(1564, 465, 16, 128, 8); c.fill(); c.stroke();
  // Colorful fridge magnets
  c.fillStyle = PAL.hotCoral; c.fillRect(1660, 265, 48, 38); c.strokeRect(1660, 265, 48, 38);
  c.fillStyle = PAL.hotGold; c.beginPath(); c.arc(1748, 286, 16, 0, 7); c.fill(); c.stroke();

  // CENTER-BACK KITCHEN WINDOW overlooking vivid TEAL night + pulsing VIOLET Borrower glow!
  const wx = 590, wy = 152, ww = 740, wh = 335;
  const sky = c.createLinearGradient(wx, wy, wx, wy + wh);
  sky.addColorStop(0, PAL.tealNightTop); sky.addColorStop(0.55, PAL.tealNightMid); sky.addColorStop(1, mix(PAL.tealNightLow, PAL.violetMid, violetGlow * 0.55));
  c.save();
  c.fillStyle = sky; c.fillRect(wx, wy, ww, wh);
  c.beginPath(); c.rect(wx, wy, ww, wh); c.clip();
  // Crescent moon + backyard bushes
  c.fillStyle = '#fff4c2'; c.beginPath(); c.arc(wx + 130, wy + 78, 30, 0, 7); c.fill();
  c.fillStyle = PAL.tealNightTop; c.beginPath(); c.arc(wx + 144, wy + 70, 26, 0, 7); c.fill();
  c.fillStyle = '#07354a';
  for (let i = 0; i < 9; i++) {
    c.beginPath(); c.arc(wx + i * 95, wy + wh - 10, 68 + hash(i + 2) * 24, 0, 7); c.fill();
  }
  // Eerie crying violet Borrower voice aura OUTSIDE window
  if (violetGlow > 0.05) {
    const vg = c.createRadialGradient(wx + ww * 0.55, wy + wh * 0.72, 24, wx + ww * 0.55, wy + wh * 0.72, 320);
    vg.addColorStop(0, rgba(PAL.violetGlow, 0.72 * violetGlow));
    vg.addColorStop(0.45, rgba(PAL.violetMid, 0.44 * violetGlow));
    vg.addColorStop(1, 'rgba(59,7,100,0)');
    c.fillStyle = vg; c.fillRect(wx, wy, ww, wh);
    // Faint faceless deep-violet Borrower silhouette peering low at glass with eerie rim!
    if (o.showSilhouette) {
      c.save();
      c.translate(wx + ww * 0.55, wy + wh * 0.65);
      c.fillStyle = rgba(PAL.violetDeep, 0.92 * violetGlow);
      c.strokeStyle = rgba(PAL.violetGlow, 0.65 * violetGlow);
      c.lineWidth = 4;
      c.beginPath(); c.roundRect(-78, 38, 156, 145, 44); c.fill(); c.stroke();
      c.save(); c.rotate(0.14);
      c.beginPath(); c.ellipse(0, -14, 52, 62, 0, 0, 7); c.fill(); c.stroke();
      c.restore();
      c.restore();
    }
  }
  c.restore();
  c.strokeStyle = '#faf0de'; c.lineWidth = 14; c.strokeRect(wx, wy, ww, wh);
  c.strokeStyle = INK; c.lineWidth = 4.5; c.strokeRect(wx, wy, ww, wh);
  c.strokeStyle = '#faf0de'; c.lineWidth = 8;
  c.beginPath(); c.moveTo(wx + ww / 2, wy); c.lineTo(wx + ww / 2, wy + wh); c.moveTo(wx, wy + wh * 0.54); c.lineTo(wx + ww, wy + wh * 0.54); c.stroke();
  c.strokeStyle = INK; c.lineWidth = 2.5; c.stroke();
  // Cute coral gingham valance
  c.fillStyle = '#e0566e'; c.strokeStyle = INK; c.lineWidth = 4;
  c.beginPath(); c.roundRect(wx - 28, wy - 18, ww + 56, 46, 12); c.fill(); c.stroke();

  // Pulsing crying sound ripples radiating INTO kitchen from window!
  if (o.voiceRipples) {
    for (let i = 0; i < 3; i++) {
      const u = ((t * 0.9 + i / 3) % 1);
      c.save();
      c.strokeStyle = mix(PAL.violetGlow, PAL.hotCyan, 0.45);
      c.globalAlpha = Math.sin(u * Math.PI) * 0.78;
      c.lineWidth = 7;
      c.beginPath();
      c.arc(wx + ww * 0.55, wy + wh * 0.66, 36 + u * 290, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }
  }

  // Kitchen countertop + sink + faucet + toaster + mug + potted herb!
  c.fillStyle = '#f2dfc0'; c.strokeStyle = INK; c.lineWidth = 5;
  c.fillRect(0, H * 0.60, 1520, floorY - H * 0.60 + 20); c.strokeRect(0, H * 0.60, 1520, floorY - H * 0.60 + 20);
  c.fillStyle = '#faf4ea'; c.fillRect(-10, H * 0.58, 1545, 30); c.strokeRect(-10, H * 0.58, 1545, 30);
  // Gooseneck chrome faucet centered under window
  c.strokeStyle = INK; c.lineWidth = 14;
  c.beginPath(); c.moveTo(960, H * 0.58); c.lineTo(960, H * 0.49); c.quadraticCurveTo(960, H * 0.44, 998, H * 0.46); c.stroke();
  c.strokeStyle = '#d4e8f0'; c.lineWidth = 7; c.stroke();
  // Cute yellow toaster + coral mug + teal dish soap + herb pot
  c.fillStyle = '#ffd24c'; c.beginPath(); c.roundRect(140, H * 0.58 - 72, 108, 72, 18); c.fill(); c.stroke();
  c.fillStyle = PAL.hotCoral; c.beginPath(); c.roundRect(410, H * 0.58 - 54, 46, 54, 10); c.fill(); c.stroke();
  c.fillStyle = '#38d2c8'; c.beginPath(); c.roundRect(1055, H * 0.58 - 64, 34, 64, 9); c.fill(); c.stroke();
  c.fillStyle = '#fff5e0'; c.fillRect(1063, H * 0.58 - 76, 18, 14); c.strokeRect(1063, H * 0.58 - 76, 18, 14);
  c.fillStyle = '#ffe052'; c.beginPath(); c.roundRect(1100, H * 0.58 - 18, 42, 18, 5); c.fill(); c.stroke();
  drawPottedPlant(c, 1380, H * 0.58, 0.42, 0.15);
  // Lower cabinet doors
  for (let i = 0; i < 5; i++) {
    c.strokeStyle = INK; c.lineWidth = 3.5;
    c.strokeRect(40 + i * 290, H * 0.64, 260, 160);
    c.fillStyle = '#d6a442'; c.beginPath(); c.arc(170 + i * 290, H * 0.67, 6, 0, 7); c.fill(); c.stroke();
  }
}

// ---------------- REQUIRED SPECIAL ARTWORK ----------------

// 1. Silly Party Photo on Phone Screen (GAG #1: silly face + frosting on nose + red paper cup!)
function drawPhonePartyPhotoECU(c, t) {
  // Warm poppy room bokeh behind the held phone
  const bg = c.createRadialGradient(W * 0.5, H * 0.45, 80, W * 0.5, H * 0.5, W * 0.72);
  bg.addColorStop(0, '#c9784a');
  bg.addColorStop(0.5, '#4c265a');
  bg.addColorStop(1, '#0c3e5e');
  c.fillStyle = bg; c.fillRect(-40, -40, W + 80, H + 80);
  // Soft glowing bokeh dots
  for (let i = 0; i < 16; i++) {
    const bx = hash(i * 11.3) * W;
    const by = hash(i * 7.7) * H;
    const br = 24 + hash(i * 5.1) * 54;
    c.fillStyle = rgba(i % 2 === 0 ? '#ffd84d' : '#35e6ff', 0.16);
    c.beginPath(); c.arc(bx, by, br, 0, 7); c.fill();
  }

  // Subtle breathing/handheld bob (never frozen!)
  const bobX = Math.sin(t * 2.1) * 6 + kick(t, 3.1, 10, 12, 8);
  const bobY = Math.cos(t * 2.6) * 8;
  c.save();
  c.translate(W / 2 + bobX, H / 2 + bobY);
  c.rotate(-0.035 + Math.sin(t * 1.4) * 0.008);

  // Hand gripping edges of smartphone (clean rounded knuckles + thumb pad)
  c.fillStyle = '#f8f2fa'; c.strokeStyle = INK; c.lineWidth = 7;
  // Fingers wrapped cleanly around right edge
  for (let i = 0; i < 3; i++) {
    c.beginPath(); c.roundRect(228, -28 + i * 70, 88, 52, 26); c.fill(); c.stroke();
    c.strokeStyle = rgba('#7b6c94', 0.35); c.lineWidth = 3;
    c.beginPath(); c.moveTo(276, -12 + i * 70); c.lineTo(276, 8 + i * 70); c.stroke();
    c.strokeStyle = INK; c.lineWidth = 7;
  }
  // Thumb gripping left edge
  c.beginPath(); c.roundRect(-308, 86, 98, 58, 28); c.fill(); c.stroke();

  // Smartphone body + glowing cyan/gold bezel rim
  const pw = 516, ph = 910;
  c.fillStyle = rgba('#0b041c', 0.5);
  c.beginPath(); c.roundRect(-pw / 2 + 18, -ph / 2 + 22, pw, ph, 58); c.fill();
  c.fillStyle = '#1b1a2e'; c.strokeStyle = PAL.hotCyan; c.lineWidth = 6;
  c.beginPath(); c.roundRect(-pw / 2, -ph / 2, pw, ph, 56); c.fill(); c.stroke();
  c.strokeStyle = INK; c.lineWidth = 6;
  c.beginPath(); c.roundRect(-pw / 2, -ph / 2, pw, ph, 56); c.stroke();

  // Screen clip
  const sx = -pw / 2 + 22, sy = -ph / 2 + 28, sw = pw - 44, sh = ph - 56;
  c.save();
  c.beginPath(); c.roundRect(sx, sy, sw, sh, 40); c.clip();

  // Bright colorful party backdrop inside screen!
  const pg = c.createLinearGradient(0, sy, 0, sy + sh);
  pg.addColorStop(0, '#ff6d8d'); pg.addColorStop(0.55, '#ffb838'); pg.addColorStop(1, '#3b2478');
  c.fillStyle = pg; c.fillRect(sx, sy, sw, sh);
  // String party lights at top of photo (below chat header)
  c.strokeStyle = '#381e54'; c.lineWidth = 5;
  c.beginPath(); c.moveTo(sx, sy + 118); c.quadraticCurveTo(0, sy + 172, sx + sw, sy + 114); c.stroke();
  for (let i = 0; i < 6; i++) {
    const lx = sx + 38 + i * 78;
    const ly = sy + 132 + Math.sin(i * 0.65) * 20;
    const col = ['#fff06e', '#35e6ff', '#ff5ea8'][i % 3];
    const lg = c.createRadialGradient(lx, ly, 2, lx, ly, 36);
    lg.addColorStop(0, col); lg.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = lg; c.beginPath(); c.arc(lx, ly, 36, 0, 7); c.fill();
    c.fillStyle = col; c.strokeStyle = INK; c.lineWidth = 3;
    c.beginPath(); c.arc(lx, ly, 10, 0, 7); c.fill(); c.stroke();
  }
  // Confetti pops
  const cCols = ['#fff06e', '#35e6ff', '#ff4f98', '#68ff9c'];
  for (let i = 0; i < 24; i++) {
    c.save();
    c.translate(sx + 20 + hash(i * 9) * (sw - 40), sy + 110 + hash(i * 13) * (sh - 220));
    c.rotate(hash(i * 3) * 3.14);
    c.fillStyle = cCols[i % cCols.length];
    c.fillRect(-10, -5, 20, 10);
    c.restore();
  }

  // Friend (Sam / rohan rig) framed cleanly BELOW the chat header!
  // rohan headY = -750, so at scale 0.94 & y=710 -> head center sits at y=+5 (dead center!)
  fig(c, 'rohan', -12, 710, 0.94, {
    exp: 'smile',
    yaw: 0.04,
    tilt: -0.05,
    armL: { hand: [-148, -325], pose: 'open', bend: -1 },
    armR: { hand: [172, -520], pose: 'grip', bend: 1 },
    after: (cc, { r }) => {
      cc.save();
      // Silly crossed eyes (bright sclera + inward-crossed goofy pupils!)
      for (const side of [-1, 1]) {
        const ex = side * r * 0.34;
        const ey = -r * 0.04;
        cc.fillStyle = '#fff';
        cc.strokeStyle = INK;
        cc.lineWidth = 4;
        cc.beginPath(); cc.ellipse(ex, ey, r * 0.19, r * 0.22, 0, 0, 7); cc.fill(); cc.stroke();
        // Crossed pupil pulling inward toward the nose frosting!
        cc.fillStyle = '#24025c';
        cc.beginPath(); cc.arc(ex - side * r * 0.07, ey + r * 0.03, r * 0.095, 0, 7); cc.fill();
        cc.fillStyle = '#fff';
        cc.beginPath(); cc.arc(ex - side * r * 0.09, ey - r * 0.01, r * 0.032, 0, 7); cc.fill();
      }
      // Goofy raised eyebrow on one side!
      cc.strokeStyle = '#24025c'; cc.lineWidth = 9; cc.lineCap = 'round';
      cc.beginPath(); cc.moveTo(-r * 0.50, -r * 0.34); cc.quadraticCurveTo(-r * 0.34, -r * 0.48, -r * 0.18, -r * 0.34); cc.stroke();
      cc.beginPath(); cc.moveTo(r * 0.18, -r * 0.28); cc.quadraticCurveTo(r * 0.34, -r * 0.32, r * 0.50, -r * 0.26); cc.stroke();
      // Bright pink tongue sticking out goofily!
      cc.fillStyle = '#ff6b8b'; cc.strokeStyle = INK; cc.lineWidth = 4;
      cc.beginPath(); cc.ellipse(r * 0.08, r * 0.46, r * 0.13, r * 0.16, 0.2, 0, Math.PI); cc.fill(); cc.stroke();
      // Big whipped white frosting glob RIGHT ON HIS NOSE!! (GAG #1!)
      cc.fillStyle = '#fff9f5'; cc.strokeStyle = '#ff5a96'; cc.lineWidth = 4.5;
      cc.beginPath();
      cc.ellipse(0, r * 0.16, r * 0.24, r * 0.17, -0.08, 0, 7);
      cc.fill(); cc.stroke();
      cc.fillStyle = '#ffffff';
      cc.beginPath(); cc.arc(-r * 0.06, r * 0.10, r * 0.075, 0, 7); cc.fill();
      // Swirl dollop peak
      cc.fillStyle = '#fff9f5'; cc.strokeStyle = '#ff5a96'; cc.lineWidth = 3.5;
      cc.beginPath(); cc.arc(r * 0.04, r * 0.04, r * 0.09, 0, 7); cc.fill(); cc.stroke();
      // Rainbow sprinkles in the nose frosting!
      for (const [spX, spY, spC, rot] of [
        [-r * 0.11, r * 0.17, '#35e6ff', 0.4],
        [r * 0.10, r * 0.14, '#ffd84d', -0.5],
        [r * 0.01, r * 0.23, '#ff4f98', 0.15],
        [-r * 0.04, r * 0.07, '#68ff9c', -0.25],
      ]) {
        cc.save();
        cc.translate(spX, spY); cc.rotate(rot);
        cc.fillStyle = spC; cc.beginPath(); cc.roundRect(-8, -3.5, 16, 7, 3); cc.fill();
        cc.restore();
      }
      cc.restore();
    },
  });

  // Bright red party paper cup held right inside his raised right hand!
  // armR.hand = [172, -520] at scale 0.94 from (-12, 710) -> (150, 221)
  c.save();
  c.translate(150, 212);
  c.rotate(0.14);
  c.fillStyle = '#ff3b4a'; c.strokeStyle = INK; c.lineWidth = 5.5;
  c.beginPath(); c.moveTo(-42, -52); c.lineTo(42, -52); c.lineTo(30, 56); c.lineTo(-30, 56); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#ffffff';
  c.beginPath(); c.ellipse(0, -52, 43, 12, 0, 0, 7); c.fill(); c.stroke();
  c.fillRect(-35, -18, 70, 9);
  // Hand fingers overlapping front of cup so it reads as genuinely held!
  c.fillStyle = '#f8f2fa'; c.strokeStyle = INK; c.lineWidth = 4.5;
  for (let f = -1; f <= 1; f++) {
    c.beginPath(); c.roundRect(-24, 6 + f * 18, 42, 16, 8); c.fill(); c.stroke();
  }
  c.restore();

  // Chat header bar inside phone (clean, compact so it never hides Sam's face)
  c.fillStyle = 'rgba(20,10,42,0.88)';
  c.fillRect(sx, sy, sw, 92);
  c.fillStyle = '#35e6ff';
  c.beginPath(); c.arc(sx + 52, sy + 48, 22, 0, 7); c.fill();
  c.fillStyle = '#180c30'; c.font = '800 22px "Fira Sans", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('S', sx + 52, sy + 49);
  c.fillStyle = '#ffffff'; c.font = '700 24px "Fira Sans", sans-serif'; c.textAlign = 'left';
  c.fillText(TEXTS.senderName, sx + 90, sy + 38);
  c.fillStyle = '#ffd84d'; c.font = '800 19px "Fira Sans", sans-serif';
  c.fillText(`● ${TEXTS.photoTime}`, sx + 90, sy + 66);

  // Bright playful caption pill on lower photo
  c.fillStyle = 'rgba(20,10,42,0.78)';
  c.beginPath(); c.roundRect(-125, sy + sh - 102, 250, 54, 27); c.fill();
  c.fillStyle = '#fff5b8'; c.font = '900 28px "Fira Sans", sans-serif'; c.textAlign = 'center';
  c.fillText(TEXTS.photoCaption, 0, sy + sh - 74);

  c.restore();
  // Phone notch
  c.fillStyle = '#110d20';
  c.beginPath(); c.roundRect(-74, sy + 4, 148, 24, 12); c.fill();
  c.restore();
}

// 2. Old Photo — Shaking Hands Close-Up (Mom's cardigan cuffs holding bent Polaroid)
function drawOldPhotoHandsCU(c, t) {
  // Real softly dimmed poppy living room behind the held Polaroid (no plain empty wall!)
  drawPoppyEntryway(c, t, { mood: 0.45, curtainShut: 1, borrowerAura: 0.35, porchGlow: 0.72 });
  const veil = c.createRadialGradient(W * 0.5, H * 0.48, 140, W * 0.5, H * 0.5, W * 0.72);
  veil.addColorStop(0, 'rgba(38,14,48,0.52)');
  veil.addColorStop(1, 'rgba(18,8,34,0.82)');
  c.fillStyle = veil; c.fillRect(-40, -40, W + 80, H + 80);

  const sx = Math.sin(t * 42) * 5 + Math.cos(t * 27) * 2.5;
  const sy = Math.cos(t * 36) * 3.5;

  c.save();
  c.translate(W / 2 + sx, H / 2 + sy);
  c.rotate(-0.035 + Math.sin(t * 14) * 0.008);

  // Cast shadow behind Polaroid
  c.fillStyle = rgba('#140524', 0.55);
  c.beginPath(); c.moveTo(-252, -322); c.lineTo(278, -330); c.lineTo(298, 326); c.lineTo(-270, 336); c.closePath(); c.fill();

  // Slightly bent/warped soft old Polaroid paper!
  c.fillStyle = '#f2e0be'; c.strokeStyle = INK; c.lineWidth = 6.5;
  c.beginPath();
  c.moveTo(-270, -346);
  c.quadraticCurveTo(0, -330, 270, -350);
  c.quadraticCurveTo(286, 0, 266, 314);
  c.quadraticCurveTo(0, 332, -274, 310);
  c.quadraticCurveTo(-252, 0, -270, -346);
  c.closePath();
  c.fill(); c.stroke();

  // Detailed sepia-peach Polaroid preview of the two sisters holding hands on the porch!
  c.save();
  c.beginPath(); c.rect(-234, -308, 468, 496); c.clip();
  const sg = c.createLinearGradient(0, -308, 0, 188);
  sg.addColorStop(0, '#ffe2b6'); sg.addColorStop(1, '#d89f74');
  c.fillStyle = sg; c.fillRect(-234, -308, 468, 496);
  // Subtle siding & porch deck
  c.fillStyle = '#f2d8b4'; c.fillRect(-234, -220, 468, 280);
  c.strokeStyle = rgba('#9c6e4e', 0.35); c.lineWidth = 2.5;
  for (let y = -190; y < 60; y += 26) {
    c.beginPath(); c.moveTo(-234, y); c.lineTo(234, y); c.stroke();
  }
  c.fillStyle = '#b47c58'; c.fillRect(-234, 60, 468, 134);
  // Held arms connecting cleanly from maroon dress shoulder to teal dress shoulder
  c.strokeStyle = '#4e282e'; c.lineWidth = 10; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-66, -12); c.quadraticCurveTo(-30, 32, 0, 26); c.quadraticCurveTo(30, 32, 66, -12); c.stroke();
  c.strokeStyle = '#9a3656'; c.lineWidth = 16;
  c.beginPath(); c.moveTo(-66, -12); c.lineTo(-42, 16); c.stroke();
  c.strokeStyle = '#2b8a9c'; c.lineWidth = 16;
  c.beginPath(); c.moveTo(66, -12); c.lineTo(42, 16); c.stroke();
  c.fillStyle = '#fff5ee'; c.strokeStyle = '#4e282e'; c.lineWidth = 4;
  c.beginPath(); c.arc(0, 26, 12, 0, 7); c.fill(); c.stroke();
  for (const [gx, col, bowCol] of [[-102, '#9a3656', '#ffd25a'], [102, '#2b8a9c', '#ff6b8a']]) {
    c.fillStyle = col; c.strokeStyle = '#4e282e'; c.lineWidth = 4.5;
    c.beginPath(); c.moveTo(gx - 56, 152); c.lineTo(gx - 38, -22); c.lineTo(gx + 38, -22); c.lineTo(gx + 56, 152); c.closePath(); c.fill(); c.stroke();
    // White Peter-Pan collar
    c.fillStyle = '#fff8ee';
    c.beginPath(); c.ellipse(gx - 15, -20, 18, 9, -0.3, 0, 7); c.fill(); c.stroke();
    c.beginPath(); c.ellipse(gx + 15, -20, 18, 9, 0.3, 0, 7); c.fill(); c.stroke();
    // Head + warm brown bob with HIGH arched bangs (matches faces CU!) + bow
    c.fillStyle = '#fff6f0'; c.beginPath(); c.arc(gx, -80, 56, 0, 7); c.fill(); c.stroke();
    c.fillStyle = '#6c3e2c';
    c.beginPath();
    c.arc(gx, -88, 60, Math.PI * 0.86, Math.PI * 2.14);
    c.lineTo(gx + 60, -46); c.lineTo(gx + 40, -50);
    c.lineTo(gx + 40, -96);
    c.quadraticCurveTo(gx + 18, -118, gx, -104);
    c.quadraticCurveTo(gx - 18, -118, gx - 40, -96);
    c.lineTo(gx - 40, -50); c.lineTo(gx - 60, -46);
    c.closePath(); c.fill(); c.stroke();
    c.fillStyle = bowCol;
    c.beginPath(); c.ellipse(gx + 28, -130, 14, 8, -0.3, 0, 7); c.ellipse(gx + 44, -120, 13, 8, 0.4, 0, 7); c.fill(); c.stroke();
    // Expressive eyes & sweet smile
    c.fillStyle = '#24025c';
    c.beginPath(); c.arc(gx - 20, -76, 8.5, 0, 7); c.arc(gx + 20, -76, 8.5, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(gx - 22.5, -79, 2.8, 0, 7); c.arc(gx + 17.5, -79, 2.8, 0, 7); c.fill();
    c.strokeStyle = '#24025c'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(gx - 12, -52); c.quadraticCurveTo(gx, -42, gx + 12, -52); c.stroke();
  }
  c.restore();

  // Gentle worn-paper crease across bottom margin (NOT across their faces!)
  c.strokeStyle = rgba('#a47e56', 0.48); c.lineWidth = 3.5;
  c.beginPath(); c.moveTo(-250, 215); c.lineTo(250, 268); c.moveTo(155, -342); c.lineTo(256, -210); c.stroke();

  // Mom's rounded maroon cardigan sleeves + shaking thumbs gripping Polaroid edges!
  for (const side of [-1, 1]) {
    c.save();
    c.translate(side * 265, 58);
    // Soft rounded sweater sleeve extending cleanly past frame edge
    c.fillStyle = '#8b2f48'; c.strokeStyle = INK; c.lineWidth = 7;
    c.beginPath();
    c.moveTo(side * 680, 155);
    c.quadraticCurveTo(side * 280, -36, side * 52, -26);
    c.lineTo(side * 52, 134);
    c.quadraticCurveTo(side * 280, 148, side * 680, 315);
    c.closePath();
    c.fill(); c.stroke();
    // Ribbed cuff with knit lines
    c.fillStyle = '#6e2038';
    c.beginPath(); c.roundRect(side < 0 ? -98 : 34, -26, 64, 160, 14); c.fill(); c.stroke();
    c.strokeStyle = rgba('#3a0d22', 0.55); c.lineWidth = 3;
    for (let k = 0; k < 5; k++) {
      const yy = -4 + k * 28;
      c.beginPath(); c.moveTo(side < 0 ? -94 : 38, yy); c.lineTo(side < 0 ? -38 : 94, yy); c.stroke();
    }
    // Palm & thumb pressed cleanly over front Polaroid border!
    c.fillStyle = '#f8f2fa'; c.strokeStyle = INK; c.lineWidth = 6.5;
    c.beginPath(); c.roundRect(side < 0 ? -42 : -44, -6, 86, 120, 36); c.fill(); c.stroke();
    for (let f = -1; f <= 1; f++) {
      c.beginPath(); c.roundRect(side < 0 ? -24 : -48, 42 + f * 30, 72, 26, 13); c.fill(); c.stroke();
    }
    c.restore();
  }

  // Crisp subtle vibration arcs showing her hands trembling
  c.strokeStyle = rgba(PAL.hotGold, 0.82); c.lineWidth = 6; c.lineCap = 'round';
  for (const side of [-1, 1]) {
    c.beginPath(); c.arc(side * 365, 58, 126, side < 0 ? 2.55 : -0.6, side < 0 ? 3.72 : 0.6); c.stroke();
    c.beginPath(); c.arc(side * 402, 58, 138, side < 0 ? 2.65 : -0.5, side < 0 ? 3.62 : 0.5); c.stroke();
  }

  c.restore();
}

// 3. Old Photo — Two Sisters' Faces Close-Up (warm, earnest, zero jokes!)
function drawOldPhotoFacesCU(c, t) {
  const lt = t - T.twoSisters;
  const z = lerp(1.0, 1.1, ramp(lt, 0, 2.2, 'io'));
  c.save();
  c.translate(W / 2, H / 2);
  c.scale(z, z);
  c.translate(-W / 2, -H / 2);

  // Warm soft vintage Polaroid fill with subtle paper grain feel
  const bg = c.createRadialGradient(W * 0.5, H * 0.42, 120, W * 0.5, H * 0.5, W * 0.72);
  bg.addColorStop(0, '#ffe8c4'); bg.addColorStop(0.65, '#e8bc8e'); bg.addColorStop(1, '#ba7c58');
  c.fillStyle = bg; c.fillRect(-60, -60, W + 120, H + 120);

  // Sunny suburban porch backdrop behind the two little girls (soft doorway & shutters!)
  c.fillStyle = '#c98862'; c.fillRect(0, 620, W, 500);
  c.fillStyle = '#f5dfb8'; c.fillRect(140, 100, 1640, 520);
  c.strokeStyle = rgba('#784c34', 0.30); c.lineWidth = 4;
  for (let y = 160; y < 620; y += 52) {
    c.beginPath(); c.moveTo(140, y); c.lineTo(1780, y); c.stroke();
  }
  // Soft-focus front door & window shutters centered behind them
  c.fillStyle = '#dfb088'; c.fillRect(830, 150, 260, 470);
  c.strokeStyle = rgba('#8c5a3c', 0.35); c.lineWidth = 8; c.strokeRect(830, 150, 260, 470);
  c.fillStyle = '#8fa8a2';
  c.fillRect(220, 195, 92, 260); c.fillRect(1608, 195, 92, 260);
  c.fillStyle = '#c8e0e8';
  c.fillRect(322, 195, 190, 260); c.fillRect(1408, 195, 190, 260);

  // Soft white Polaroid rounded frame border peeking at edges
  c.strokeStyle = '#f7e9ce'; c.lineWidth = 90;
  c.strokeRect(20, 20, W - 40, H - 40);
  c.strokeStyle = rgba('#8c6848', 0.35); c.lineWidth = 4;
  c.strokeRect(65, 65, W - 130, H - 130);

  // Two little girls standing shoulder-to-shoulder with the SAME warm expressive eyes!
  const drawSister = (cx, cy, dressCol, bowCol, headTilt, blinkAmt) => {
    c.save();
    c.translate(cx, cy);
    c.rotate(headTilt);
    // Dress torso
    c.fillStyle = dressCol; c.strokeStyle = '#4e282e'; c.lineWidth = 9;
    c.beginPath(); c.moveTo(-210, 430); c.lineTo(-148, 86); c.lineTo(148, 86); c.lineTo(210, 430); c.closePath(); c.fill(); c.stroke();
    // Cute white Peter-Pan collar
    c.fillStyle = '#fff8ee';
    c.beginPath(); c.ellipse(-52, 92, 62, 32, -0.35, 0, 7); c.fill(); c.stroke();
    c.beginPath(); c.ellipse(52, 92, 62, 32, 0.35, 0, 7); c.fill(); c.stroke();
    // Round whitish toi-style head (matching Mom!)
    const hg = c.createRadialGradient(-20, -140, 20, 0, -90, 250);
    hg.addColorStop(0, '#ffffff'); hg.addColorStop(0.6, '#f9f2f6'); hg.addColorStop(1, '#e8d4d8');
    c.fillStyle = hg;
    c.beginPath(); c.arc(0, -100, 210, 0, 7); c.fill(); c.stroke();
    // Warm brown bob hair with soft curved bangs matching Mom!
    c.fillStyle = '#6c3e2c';
    c.beginPath();
    c.arc(0, -118, 224, Math.PI * 0.86, Math.PI * 2.14);
    c.lineTo(226, 36); c.quadraticCurveTo(188, 42, 158, 24);
    c.lineTo(156, -158);
    c.quadraticCurveTo(80, -214, 0, -172);
    c.quadraticCurveTo(-80, -214, -156, -158);
    c.lineTo(-158, 24); c.quadraticCurveTo(-188, 42, -226, 36);
    c.closePath();
    c.fill(); c.stroke();
    // Little hair ribbon bow
    c.fillStyle = bowCol;
    c.beginPath(); c.ellipse(115, -268, 42, 22, -0.35, 0, 7); c.fill(); c.stroke();
    c.beginPath(); c.ellipse(175, -242, 38, 22, 0.45, 0, 7); c.fill(); c.stroke();
    c.beginPath(); c.arc(146, -256, 15, 0, 7); c.fill(); c.stroke();
    // Soft rosy blush
    for (const s of [-1, 1]) {
      const bg2 = c.createRadialGradient(s * 116, -38, 0, s * 116, -38, 44);
      bg2.addColorStop(0, 'rgba(244,120,130,0.44)'); bg2.addColorStop(1, 'rgba(244,120,130,0)');
      c.fillStyle = bg2; c.beginPath(); c.arc(s * 116, -38, 44, 0, 7); c.fill();
    }
    // IDENTICAL big soulful indigo eyes!
    for (const s of [-1, 1]) {
      const ex = s * 78, ey = -92;
      c.fillStyle = '#24025c';
      c.beginPath(); c.ellipse(ex, ey, 34, 42 * blinkAmt, 0, 0, 7); c.fill();
      c.fillStyle = '#fff';
      c.beginPath(); c.arc(ex - 10, ey - 14, 11, 0, 7); c.fill();
      c.beginPath(); c.arc(ex + 9, ey + 15, 5, 0, 7); c.fill();
      // Gentle eyebrows cleanly framed below curved bangs
      c.strokeStyle = '#24025c'; c.lineWidth = 13; c.lineCap = 'round';
      c.beginPath(); c.moveTo(ex - 34, ey - 60); c.quadraticCurveTo(ex, ey - 74, ex + 34, ey - 58); c.stroke();
    }
    // Soft warm smile
    c.strokeStyle = '#24025c'; c.lineWidth = 12; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-34, -18); c.quadraticCurveTo(0, 16, 34, -18); c.stroke();
    c.restore();
  };

  drawSister(660, 560, '#9a3656', '#ffd25a', -0.05, 1.0);
  drawSister(1260, 575, '#2b8a9c', '#ff6b8a', 0.06, 1.0);

  // Subtle worn-paper crease across bottom margin (keeps both sisters' eyes clean!)
  c.strokeStyle = rgba('#a47a52', 0.42); c.lineWidth = 5;
  c.beginPath(); c.moveTo(80, 820); c.lineTo(1840, 915); c.moveTo(1540, 68); c.lineTo(1855, 290); c.stroke();
  c.restore();
}

// 4. Extreme Close-Up of Mom's Glistening Eyes ("She does not have to." — DEAD SILENCE!)
function drawMomEyesECU(c, t, o = {}) {
  const lt = o.lt ?? 0;
  const lookShiftX = o.lookShiftX ?? 0;
  const tearAmt = o.tearAmt ?? 0.9;
  const z = lerp(1.0, 1.07, ramp(lt, 0, 1.6, 'io'));
  c.save();
  c.translate(W / 2, H / 2);
  c.scale(z, z);
  c.translate(-W / 2, -H / 2);

  // Softly dimmed poppy living room behind her sculpted ECU face
  drawPoppyEntryway(c, t, { mood: 0.62, curtainShut: 1, borrowerAura: 0.45, porchGlow: 0.5 });
  c.fillStyle = 'rgba(26,10,48,0.68)'; c.fillRect(-60, -60, W + 120, H + 120);

  // Real rounded close-up head & warm brown bob hair (NO hard rectangle cutoff!)
  c.save();
  const breatheY = Math.sin(t * 1.8) * 6;
  c.translate(W / 2, H * 0.54 + breatheY);

  // Hair outer bob silhouette
  c.fillStyle = '#6c3e2c'; c.strokeStyle = INK; c.lineWidth = 14;
  c.beginPath();
  c.ellipse(0, -140, 960, 860, 0, 0, 7);
  c.fill(); c.stroke();

  // Soft curved toi-style round face inside her bob!
  const fg = c.createRadialGradient(-80, -40, 80, 0, 60, 820);
  fg.addColorStop(0, '#fff7fb'); fg.addColorStop(0.65, '#f2e4ee'); fg.addColorStop(1, '#d3c2dc');
  c.fillStyle = fg; c.strokeStyle = INK; c.lineWidth = 12;
  c.beginPath();
  c.ellipse(0, 120, 760, 680, 0, 0, 7);
  c.fill(); c.stroke();

  // Subtle warm amber lamp wash on left cheek + cool teal-violet rim on right cheek
  c.save();
  c.beginPath(); c.ellipse(0, 120, 756, 676, 0, 0, 7); c.clip();
  const warmR = c.createRadialGradient(-560, 160, 40, -560, 160, 560);
  warmR.addColorStop(0, 'rgba(255,186,86,0.34)'); warmR.addColorStop(1, 'rgba(255,186,86,0)');
  c.fillStyle = warmR; c.fillRect(-900, -700, 1800, 1500);
  const coolR = c.createRadialGradient(560, 160, 40, 560, 160, 560);
  coolR.addColorStop(0, 'rgba(130,180,255,0.28)'); coolR.addColorStop(1, 'rgba(130,180,255,0)');
  c.fillStyle = coolR; c.fillRect(-900, -700, 1800, 1500);
  c.restore();

  // Soft curved bangs arching high above her eyebrows (plenty of breathing room!)
  c.fillStyle = '#6c3e2c'; c.strokeStyle = INK; c.lineWidth = 12;
  c.beginPath();
  c.moveTo(-820, -40);
  c.quadraticCurveTo(-780, -680, 0, -690);
  c.quadraticCurveTo(780, -680, 820, -40);
  c.lineTo(710, -140);
  c.quadraticCurveTo(420, -420, 80, -340);
  c.quadraticCurveTo(0, -395, -90, -335);
  c.quadraticCurveTo(-420, -425, -710, -140);
  c.closePath();
  c.fill(); c.stroke();

  // Twin oversized soulful glistening indigo eyes (zero cheesy oval stickers!)
  for (const s of [-1, 1]) {
    const ex = s * 315 + lookShiftX * 42;
    const ey = 32;
    c.save();
    // Main iris clipped so glistening tear meniscus hugs the lower curve seamlessly!
    c.beginPath(); c.ellipse(ex, ey, 118, 146, 0, 0, 7);
    const eg = c.createLinearGradient(0, ey - 146, 0, ey + 146);
    eg.addColorStop(0, '#1e044a'); eg.addColorStop(0.55, '#351078'); eg.addColorStop(1, '#6f3be8');
    c.fillStyle = eg; c.fill();
    c.save(); c.clip();
    // Translucent glistening tear pool hugging bottom rim of eye
    if (tearAmt > 0.05) {
      const tg = c.createLinearGradient(0, ey + 45, 0, ey + 150);
      tg.addColorStop(0, 'rgba(130,230,255,0)');
      tg.addColorStop(0.55, rgba('#8fe6ff', 0.62 * tearAmt));
      tg.addColorStop(1, rgba('#e6f9ff', 0.92 * tearAmt));
      c.fillStyle = tg;
      c.beginPath(); c.ellipse(ex, ey + 142, 132, 86 * tearAmt, 0, 0, 7); c.fill();
      // Delicate shimmering meniscus arc
      c.strokeStyle = rgba('#ffffff', 0.78 * tearAmt); c.lineWidth = 7;
      c.beginPath(); c.arc(ex, ey + 34, 108, 0.36 * Math.PI, 0.64 * Math.PI); c.stroke();
    }
    c.restore();
    // Crisp specular highlights
    c.fillStyle = '#ffffff';
    c.beginPath(); c.arc(ex - 36, ey - 52, 34, 0, 7); c.fill();
    c.beginPath(); c.arc(ex + 34, ey + 48, 15, 0, 7); c.fill();
    // Tender grieving eyebrows angled gently inward/upward below the bangs!
    c.strokeStyle = '#24025c'; c.lineWidth = 30; c.lineCap = 'round';
    c.beginPath();
    c.moveTo(ex - s * 135, ey - 188);
    c.quadraticCurveTo(ex, ey - 238, ex + s * 135, ey - 246);
    c.stroke();
    c.restore();
  }
  c.restore();
  c.restore();
  vignette(c, 'rgba(26,6,50,', 0.44);
}

// Dovvi's Hair Spikes Straight Up Gag helper (ONLY at "It is your voice."!)
function drawShockHairUp(c, r, ink) {
  c.save();
  // Tall electric anime lightning spikes shooting STRAIGHT UP from crown!
  const hg = c.createLinearGradient(0, -r * 2.25, 0, -r * 0.25);
  hg.addColorStop(0, '#72c2ff');
  hg.addColorStop(0.55, '#1f5cd6');
  hg.addColorStop(1, '#12388a');
  c.fillStyle = hg;
  c.strokeStyle = INK;
  c.lineWidth = ink;
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(-r * 1.02, -r * 0.14);
  c.lineTo(-r * 1.24, -r * 0.72);
  c.lineTo(-r * 0.88, -r * 0.64);
  c.lineTo(-r * 1.04, -r * 1.56);
  c.lineTo(-r * 0.56, -r * 1.02);
  c.lineTo(-r * 0.44, -r * 2.15);
  c.lineTo(-r * 0.10, -r * 1.08);
  c.lineTo(r * 0.08, -r * 2.38);
  c.lineTo(r * 0.34, -r * 1.08);
  c.lineTo(r * 0.62, -r * 2.02);
  c.lineTo(r * 0.64, -r * 1.02);
  c.lineTo(r * 1.08, -r * 1.50);
  c.lineTo(r * 0.92, -r * 0.64);
  c.lineTo(r * 1.28, -r * 0.66);
  c.lineTo(r * 1.02, -r * 0.14);
  // High arch across forehead center so Dovvi's shocked raised eyebrows show clearly!
  c.quadraticCurveTo(r * 0.78, -r * 0.64, 0, -r * 0.68);
  c.quadraticCurveTo(-r * 0.78, -r * 0.64, -r * 1.02, -r * 0.14);
  c.closePath();
  c.fill();
  c.stroke();
  // Crisp cyan anime highlight streaks inside vertical shock spikes
  c.strokeStyle = 'rgba(180,235,255,0.72)';
  c.lineWidth = r * 0.04;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-r * 0.42, -r * 1.88); c.lineTo(-r * 0.28, -r * 1.08);
  c.moveTo(r * 0.08, -r * 2.05); c.lineTo(r * 0.04, -r * 1.12);
  c.moveTo(r * 0.56, -r * 1.78); c.lineTo(r * 0.40, -r * 1.08);
  c.stroke();
  c.restore();
}

// ---------------- PART 2 SHOTS (Bright, Poppy, Alive!) ----------------

const SHOTS = [
  // 1. 0.00 — HOOK: Buzzing glowing phone pulsing in Dovvi's hand right on frame 1!
  [T.phoneBuzz, (c, t) => {
    const buzz = (t >= 0.35 && t <= 0.85) ? Math.sin(t * 78) * 9 : 0;
    const z = lerp(1.16, 1.04, ramp(t, 0, 1.78, 'out'));
    c.save();
    c.translate(W / 2 + buzz, H * 0.52); c.scale(z, z); c.translate(-W / 2, -H * 0.52);
    drawPoppyEntryway(c, t, { mood: 0.32, porchGlow: 0.9 });
    // Dovvi startled by glowing buzzing phone in right hand
    contactShadow(c, 820, 956, 0.78, 0.5);
    fig(c, 'hero', 820, 956 + breathe(t, 0, 3), 0.78, {
      exp: 'shock', yaw: 0.25 + sway(t, 0, 0.04), lookY: 0.45, blink: blink(t, [1.2]),
      armL: { hand: [-136, -195], pose: 'rest', bend: 1 },
      armR: { hand: [168 + buzz * 0.3, -310], pose: 'grip', bend: -1 },
    });
    // Glowing hot cyan smartphone popping out of his hand!
    const px = 955 + buzz * 0.7, py = 720;
    const pg = c.createRadialGradient(px, py, 8, px, py, 165);
    pg.addColorStop(0, 'rgba(53,230,255,0.68)'); pg.addColorStop(1, 'rgba(53,230,255,0)');
    c.fillStyle = pg; c.beginPath(); c.arc(px, py, 165, 0, 7); c.fill();
    c.fillStyle = PAL.hotCyan; c.strokeStyle = INK; c.lineWidth = 4.5;
    c.beginPath(); c.roundRect(px - 22, py - 38, 44, 76, 10); c.fill(); c.stroke();
    drawRipple(c, px, py, t, 0.40, PAL.hotCyan, 150, 7, 0.7);
    drawRipple(c, px, py, t, 0.56, PAL.hotGold, 190, 7, 0.7);
    // Mom glancing over sharply
    contactShadow(c, 1185, 932, 0.68, 0.46);
    fig(c, 'maa', 1185, 932 + breathe(t, 1.4, 2.5), 0.68, {
      exp: 'worried', yaw: -0.55, blink: blink(t, [0.9]),
      armL: { hand: [-156, -360], pose: 'rest', bend: 1 },
      armR: { hand: [150, -360], pose: 'rest', bend: -1 },
    });
    c.restore();
    vignette(c, 'rgba(22,8,44,', 0.28);
  }, { vig: 0.24, punch: 0.35 }],

  // 2. 1.78 — "It is your best friend." — medium pull to excited screen glow
  [T.bestFriend, (c, t) => {
    const z = lerp(1.02, 1.12, ramp(t, T.bestFriend, T.phonePhoto, 'io'));
    c.save();
    c.translate(W / 2, H * 0.44); c.scale(z, z); c.translate(-W / 2, -H * 0.44);
    drawPoppyEntryway(c, t, { mood: 0.28, porchGlow: 0.85 });
    fig(c, 'hero', W / 2, 1290 + breathe(t, 0, 4), 1.12, {
      exp: 'smile', yaw: 0, lookY: 0.5, blink: blink(t, [2.4]),
      armL: { hand: [-136, -195], pose: 'rest', bend: 1 },
      armR: { hand: [152, -260], pose: 'open', bend: -1 },
    });
    c.restore();
    vignette(c, 'rgba(22,8,44,', 0.28);
  }, { vig: 0.22 }],

  // 3. 3.06 — REQUIRED SHOT #1: ECU Phone Photo (silly face + frosting on nose + red paper cup!)
  [T.phonePhoto, (c, t) => {
    drawPhonePartyPhotoECU(c, t);
    drawImpactFlash(c, t, T.phonePhoto, '#35e6ff', 0.14, 0.16);
    vignette(c, 'rgba(24,6,50,', 0.28);
  }, { vig: 0.22, bloom: 0.16 }],

  // 4. 9.76 — REQUIRED TRANSITION: Whip Pan to Front Door + "Come on. It's cold."
  [T.whipToDoor, (c, t) => {
    const lt = t - T.whipToDoor;
    const whip = ramp(lt, 0, 0.28, 'out');
    const panX = lerp(-W * 0.72, 0, whip);
    c.save();
    c.translate(panX, 0);
    drawPoppyEntryway(c, t, { mood: 0.5, borrowerAura: ramp(lt, 0.25, 1.5), porchGlow: 1.0 });
    // Violet + gold chilling sound waves pulsing from upper door
    if (lt > 0.2) {
      for (let i = 0; i < 3; i++) {
        const u = ((lt * 0.95 + i / 3) % 1);
        c.save();
        c.strokeStyle = i % 2 === 0 ? PAL.violetGlow : PAL.hotCyan;
        c.globalAlpha = Math.sin(u * Math.PI) * 0.85;
        c.lineWidth = 8;
        c.beginPath(); c.arc(W / 2, 415, 36 + u * 310, 0, 7); c.stroke();
        c.restore();
      }
    }
    c.restore();
    // Crisp horizontal whip-pan motion smear streaks during fast pan (first 0.30s)
    if (lt < 0.30) {
      const a = (1 - lt / 0.30) * 0.55;
      c.save();
      for (let i = 0; i < 18; i++) {
        const sy = hash(i * 7.3) * H;
        c.fillStyle = rgba(i % 2 === 0 ? PAL.hotCyan : '#ffd84d', a);
        c.fillRect(0, sy, W, 6 + hash(i * 3) * 14);
      }
      c.restore();
    }
    vignette(c, 'rgba(24,6,54,', 0.34);
  }, { vig: 0.3 }],

  // 5. 14.62 — "You back away so fast that you hit the wall."
  [T.backToWall, (c, t) => {
    const lt = t - T.backToWall;
    const slide = ramp(lt, 0, 1.45, 'out');
    const hit = kick(t, 16.22, 22, 13, 6.5);
    c.save(); c.translate(hit, 0);
    drawPoppyEntryway(c, t, { mood: 0.45, borrowerAura: 0.45, porchGlow: 0.95 });
    const hx = lerp(890, 505, slide);
    contactShadow(c, hx, 956, 0.74, 0.5);
    fig(c, 'hero', hx, 956 + breathe(t, 0, 3), 0.74, {
      exp: 'scared', yaw: 0.55, bodyYaw: 0.38, lean: -0.14 * slide,
      armL: { hand: [-138, -210], pose: 'open', bend: 1 },
      armR: { hand: [196, -345], pose: 'open', bend: -1 },
    });
    drawRipple(c, 480, 580, t, 16.22, PAL.hotGold, 165, 9, 0.65);
    c.restore();
    drawSpeedLines(c, t, 14.68, 0.45, 500, 620, PAL.hotCyan, 14, 0.36);
    vignette(c, 'rgba(24,6,50,', 0.34);
  }, { vig: 0.3 }],

  // 6. 17.16 — "Your mom pulls every curtain shut."
  [T.pullCurtains, (c, t) => {
    const shut = ramp(t, 17.6, 18.8, 'io');
    drawPoppyEntryway(c, t, { mood: 0.4, curtainShut: shut, borrowerAura: 0.35, porchGlow: 0.85 });
    contactShadow(c, 415, 938, 0.7, 0.48);
    fig(c, 'maa', 415, 938 + breathe(t, 1.2, 3), 0.7, {
      exp: 'scared', yaw: -0.4, bodyYaw: -0.26, lean: -0.05,
      armL: { hand: [-198, -565], pose: 'grip', bend: -1 },
      armR: { hand: [152, -370], pose: 'rest', bend: -1 },
    });
    contactShadow(c, 920, 956, 0.72, 0.48);
    fig(c, 'hero', 920, 956 + breathe(t, 0, 3), 0.72, {
      exp: 'worried', yaw: -0.48, lookX: -0.5,
      armL: { hand: [-136, -195], pose: 'rest', bend: 1 },
      armR: { hand: [136, -195], pose: 'rest', bend: -1 },
    });
    vignette(c, 'rgba(22,8,44,', 0.32);
  }, { vig: 0.28 }],

  // 7. 19.24 — "Then she sits on the floor far from the door and finally tells you"
  [T.sitFloor, (c, t) => {
    const z = lerp(1.0, 1.08, ramp(t, T.sitFloor, T.borrowerName, 'io'));
    c.save(); c.translate(640, 680); c.scale(z, z); c.translate(-640, -680);
    drawPoppyEntryway(c, t, { mood: 0.42, curtainShut: 1, borrowerAura: 0.3, porchGlow: 0.8 });
    // Mom seated near sofa, far from front door
    contactShadow(c, 430, 958, 0.72, 0.52, 1.25);
    fig(c, 'maa', 430, 958 + breathe(t, 0.5, 2.5), 0.72, {
      exp: 'worried', yaw: 0.48, bodyYaw: 0.35, sit: true, blink: blink(t, [20.6, 22.4]),
      armL: { hand: [-152, -355], pose: 'rest', bend: 1 },
      armR: { hand: [192, -385], pose: 'open', bend: -1 },
    });
    // Dovvi kneeling/listening beside her
    contactShadow(c, 745, 962, 0.72, 0.5, 1.15);
    fig(c, 'hero', 745, 962 + breathe(t, 1.8, 2.5), 0.72, {
      exp: 'worried', yaw: -0.45, bodyYaw: -0.3, blink: blink(t, [21.5]),
      armL: { hand: [-136, -195], pose: 'rest', bend: 1 },
      armR: { hand: [136, -195], pose: 'rest', bend: -1 },
    });
    c.restore();
    vignette(c, 'rgba(22,8,44,', 0.32);
  }, { vig: 0.28 }],

  // 8. 23.64 — "I call it the Borrower, she says."
  [T.borrowerName, (c, t) => {
    const z = lerp(1.0, 1.09, ramp(t, T.borrowerName, T.noFace));
    const mo = talkEnv(t, [[23.64, 25.14]]);
    c.save(); c.translate(W / 2, H * 0.45); c.scale(z, z); c.translate(-W / 2, -H * 0.45);
    drawPoppyEntryway(c, t, { mood: 0.5, curtainShut: 1, borrowerAura: 0.65, porchGlow: 0.8 });
    fig(c, 'maa', W / 2, 1345 + breathe(t, 0, 3), 1.18, {
      exp: { ...C.EXP.scared, mo }, yaw: 0.08, blink: blink(t, [25.6]),
      armL: { hand: [-156, -370], pose: 'rest', bend: 1 },
      armR: { hand: [156, -370], pose: 'rest', bend: -1 },
    });
    c.restore();
    vignette(c, 'rgba(30,8,60,', 0.36);
  }, { vig: 0.32 }],

  // 9. 26.40 — REQUIRED SHOT #2: "It has no face of its own" (slow push-in on Mom!)
  [T.noFace, (c, t) => {
    const lt = t - T.noFace;
    const z = lerp(1.06, 1.24, ramp(lt, 0, 1.65, 'io'));
    const mo = talkEnv(t, [[26.40, 27.84]]);
    c.save(); c.translate(W / 2, H * 0.42); c.scale(z, z); c.translate(-W / 2, -H * 0.42);
    drawPoppyEntryway(c, t, { mood: 0.58, curtainShut: 1, borrowerAura: 0.78, porchGlow: 0.9 });
    // Deep violet backlit rim halo behind Mom hinting at the faceless entity
    const halo = c.createRadialGradient(W / 2, 460, 40, W / 2, 460, 440);
    halo.addColorStop(0, 'rgba(192,132,252,0.48)'); halo.addColorStop(0.5, 'rgba(91,33,182,0.28)'); halo.addColorStop(1, 'rgba(59,7,100,0)');
    c.fillStyle = halo; c.beginPath(); c.arc(W / 2, 460, 440, 0, 7); c.fill();
    fig(c, 'maa', W / 2, 1390 + breathe(t, 0, 3.5), 1.26, {
      exp: { ...C.EXP.worried, mo: mo * 0.5, open: 1.06, pupil: 0.8 },
      yaw: 0,
      tilt: sway(t, 0, 0.02),
      tear: 0.4,
      blink: blink(t, [27.0]),
      armL: { hand: [-112, -495], pose: 'open', bend: 1 },
      armR: { hand: [112, -495], pose: 'open', bend: -1 },
    });
    c.restore();
    vignette(c, 'rgba(34,6,68,', 0.4);
  }, { vig: 0.34, bloom: 0.14 }],

  // 10. 28.08 — "so it borrows... voice... shape... NO shadow... door!" (deep violet Borrower graphic reveal!)
  [T.soBorrows, (c, t) => {
    const morph = ramp(t, T.takesShape, 33.1, 'io');
    const noSh = ramp(t, T.noShadow, 34.7);
    const doorWarn = ramp(t, T.cantEnter, 38.4);
    // Vivid poppy teal-to-violet night exterior backdrop (NEVER muddy!)
    const bg = c.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, PAL.tealNightTop); bg.addColorStop(0.55, '#2b1260'); bg.addColorStop(1, '#123e5e');
    c.fillStyle = bg; c.fillRect(-40, -40, W + 80, H + 80);
    // Stylized porch floor deck + warm doorway beacon
    c.fillStyle = '#5c3448'; c.strokeStyle = INK; c.lineWidth = 5;
    c.fillRect(0, H * 0.78, W, H * 0.25); c.strokeRect(-10, H * 0.78, W + 20, 8);
    // Glowing golden porch doorway on right edge
    const dg = c.createLinearGradient(1420, 0, 1780, 0);
    dg.addColorStop(0, '#ffd84d'); dg.addColorStop(1, '#ff9d3b');
    c.fillStyle = mix('#285478', '#ffd84d', 0.4 + doorWarn * 0.5);
    c.fillRect(1420, 190, 320, H * 0.78 - 190); c.strokeRect(1420, 190, 320, H * 0.78 - 190);

    // Floating deep-violet Borrower silhouette morphing with glowing lilac waves!
    const bx = W * 0.46, by = H * 0.78 + breathe(t, 0, 5);
    const aura = c.createRadialGradient(bx, by - 360, 40, bx, by - 360, 420);
    aura.addColorStop(0, 'rgba(192,132,252,0.58)'); aura.addColorStop(0.5, 'rgba(124,58,237,0.34)'); aura.addColorStop(1, 'rgba(59,7,100,0)');
    c.fillStyle = aura; c.beginPath(); c.arc(bx, by - 360, 420, 0, 7); c.fill();

    // Faceless deep-violet humanoid figure — ZERO shadow on floor!
    c.save();
    c.translate(bx, by);
    c.fillStyle = mix(PAL.violetDeep, PAL.violetMid, morph * 0.45);
    c.strokeStyle = PAL.violetGlow; c.lineWidth = 8;
    // Rounded shoulders & body
    c.beginPath(); c.roundRect(-130, -490, 260, 465, 86); c.fill(); c.stroke();
    // Blank featureless smooth oval head (NO eyes, NO mouth — chilling & iconic!)
    c.beginPath(); c.ellipse(0, -595, 112, 134, 0, 0, 7); c.fill(); c.stroke();
    // Floating lilac voice wave rings rising around head
    for (let i = 0; i < 3; i++) {
      const u = ((t * 0.8 + i / 3) % 1);
      c.save(); c.strokeStyle = PAL.hotCyan; c.globalAlpha = Math.sin(u * Math.PI) * 0.7; c.lineWidth = 6;
      c.beginPath(); c.arc(0, -595, 130 + u * 165, 0, 7); c.stroke(); c.restore();
    }
    c.restore();

    // Crisp hot-coral dashed outline showing NO SHADOW!
    if (noSh > 0.05) {
      c.save();
      c.globalAlpha = noSh * (0.7 + 0.3 * Math.sin(t * 7));
      c.strokeStyle = PAL.hotCoral; c.lineWidth = 7; c.setLineDash([18, 12]);
      c.beginPath(); c.ellipse(bx, H * 0.78 + 8, 170, 34, 0, 0, 7); c.stroke();
      c.restore();
    }
    vignette(c, 'rgba(30,6,64,', 0.34);
  }, { vig: 0.28, bloom: 0.16 }],

  // 11. 38.82 — "You want to say this is crazy. But the knocking has not stopped."
  [T.sayCrazy, (c, t) => {
    const sh = kick(t, 40.86, 18, 12, 7) + kick(t, 41.48, 22, 12, 6.5) + kick(t, 42.10, 26, 11, 6);
    c.save(); c.translate(sh, Math.abs(sh) * 0.2);
    drawPoppyEntryway(c, t, { mood: 0.48, curtainShut: 1, borrowerAura: 0.72, porchGlow: 0.95 });
    drawRipple(c, W / 2, 415, t, 40.86, PAL.violetGlow, 240, 9);
    drawRipple(c, W / 2, 415, t, 41.48, PAL.hotCyan, 290, 10);
    drawRipple(c, W / 2, 415, t, 42.10, PAL.hotCoral, 340, 12);
    contactShadow(c, 580, 956, 0.74, 0.5);
    fig(c, 'hero', 580, 956 + breathe(t, 0, 3), 0.74, {
      exp: 'shock', yaw: 0.52, lean: -0.05, lookX: 0.65,
      armL: { hand: [-136, -195], pose: 'rest', bend: 1 },
      armR: { hand: [220, -395], pose: 'open', bend: 1 },
    });
    c.restore();
    vignette(c, 'rgba(26,6,54,', 0.36);
  }, { vig: 0.3 }],

  // 12. 42.84 — "How do you know all this?" / "She is quiet for a long time."
  [T.howKnow, (c, t) => {
    const quiet = t >= T.momQuiet;
    const mo = talkEnv(t, [[42.84, 44.32]]);
    const z = lerp(1.0, 1.09, ramp(t, T.howKnow, T.photoHands));
    c.save(); c.translate(W / 2, H * 0.48); c.scale(z, z); c.translate(-W / 2, -H * 0.48);
    drawPoppyEntryway(c, t, { mood: 0.42, curtainShut: 1, borrowerAura: 0.35, porchGlow: 0.75 });
    fig(c, 'hero', 690, 1295 + breathe(t, 0, 3), 1.02, {
      exp: { ...C.EXP.worried, mo: quiet ? 0 : mo }, yaw: 0.45, blink: blink(t, [44.9]),
      armL: { hand: [-136, -195], pose: 'rest', bend: 1 },
      armR: { hand: [158, -280], pose: 'open', bend: -1 },
    });
    fig(c, 'maa', 1220, 1300 + breathe(t, 1.4, 2.5), 1.04, {
      exp: 'sad', yaw: -0.42, pitch: quiet ? -0.18 : 0, tear: quiet ? 0.55 : 0.15, blink: blink(t, [45.3]),
      armL: { hand: [-156, -370], pose: 'rest', bend: 1 },
      armR: { hand: [156, -370], pose: 'rest', bend: -1 },
    });
    c.restore();
    vignette(c, 'rgba(22,8,44,', 0.34);
  }, { vig: 0.28 }],

  // 13. 46.52 — REQUIRED SHOT #3: Old photo — CU on Mom's shaking hands!
  [T.photoHands, (c, t) => {
    drawOldPhotoHandsCU(c, t);
    vignette(c, 'rgba(24,8,40,', 0.34);
  }, { vig: 0.28, bloom: 0.1 }],

  // 14. 51.14 — REQUIRED SHOT #4: Old photo — CU on the two sisters' faces! (NO jokes!)
  [T.twoSisters, (c, t) => {
    drawOldPhotoFacesCU(c, t);
    vignette(c, 'rgba(42,18,22,', 0.26);
  }, { vig: 0.22, bloom: 0.14 }],

  // 15. 53.84 — "I had a sister... Our father came home late... She ran." (earnest, NO jokes!)
  [T.hadSister, (c, t) => {
    const runU = ramp(t, T.sheRan, 61.5, 'in');
    const bg = c.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0a4868'); bg.addColorStop(0.55, '#6e3a5c'); bg.addColorStop(1, '#3c1e3c');
    c.fillStyle = bg; c.fillRect(-40, -40, W + 80, H + 80);
    // Retro warm living room doorway silhouette glowing amber vs violet shadows
    c.fillStyle = '#4e2838'; c.fillRect(0, H * 0.78, W, H * 0.26);
    c.fillStyle = '#f6c87a'; c.strokeStyle = INK; c.lineWidth = 6;
    c.fillRect(1180, 210, 380, H * 0.78 - 210); c.strokeRect(1180, 210, 380, H * 0.78 - 210);
    // Little sister running eagerly toward the glowing amber door!
    const sx = lerp(690, 1280, runU);
    contactShadow(c, sx, H * 0.78, 0.56, 0.48);
    fig(c, 'meera', sx, H * 0.78 - Math.abs(Math.sin(t * 9)) * 18 * runU, 0.56, {
      exp: 'smile', yaw: 0.65, bodyYaw: 0.5, lean: runU * 0.12,
      armL: { hand: [-144, -295], pose: 'open', bend: 1 },
      armR: { hand: [210, -430], pose: 'open', bend: 1 },
    });
    // Young Mom watching from behind
    contactShadow(c, 420, H * 0.78, 0.58, 0.46);
    fig(c, 'zoya', 420, H * 0.78 + breathe(t, 0, 2), 0.58, {
      exp: 'worried', yaw: 0.55,
      armL: { hand: [-142, -290], pose: 'rest', bend: 1 },
      armR: { hand: [168, -330], pose: 'open', bend: -1 },
    });
    vignette(c, 'rgba(30,8,44,', 0.42);
  }, { vig: 0.34, bloom: 0.14 }],

  // 16. 61.78 — REQUIRED SHOT #5: "She does not finish. She does not have to." (ECU Mom's eyes, DEAD SILENCE!)
  [T.notFinish, (c, t) => {
    drawMomEyesECU(c, t, { lt: t - T.notFinish, tearAmt: 1.0 });
  }, { vig: 0.38, bloom: 0.12 }],

  // 17. 64.66 — "Suddenly sixteen years look different... curtains... locked windows... counting you..."
  [T.yearsDiff, (c, t) => {
    const z = lerp(1.0, 1.08, ramp(t, T.yearsDiff, T.knockStops, 'io'));
    c.save(); c.translate(W / 2, H * 0.5); c.scale(z, z); c.translate(-W / 2, -H * 0.5);
    drawPoppyEntryway(c, t, { mood: 0.18, curtainShut: 0.25, porchGlow: 0.78 });
    // Warm golden glow embracing Mom & Dovvi — emotional realization!
    contactShadow(c, 740, 956, 0.72, 0.44);
    fig(c, 'hero', 740, 956 + breathe(t, 0, 3), 0.72, {
      exp: 'soft', yaw: 0.42, blush: 0.4, tear: 0.45, blink: blink(t, [68.2, 74.8]),
      armL: { hand: [-136, -195], pose: 'rest', bend: 1 },
      armR: { hand: [176, -290], pose: 'open', bend: -1 },
    });
    contactShadow(c, 1140, 948, 0.7, 0.46);
    fig(c, 'maa', 1140, 948 + breathe(t, 1.5, 3), 0.7, {
      exp: 'soft', yaw: -0.42, blush: 0.3, tear: 0.5, blink: blink(t, [71.1, 76.2]),
      armL: { hand: [-202, -415], pose: 'open', bend: -1 },
      armR: { hand: [152, -370], pose: 'rest', bend: -1 },
    });
    c.restore();
    F.motes(c, t * 0.6, 20, '255,226,140', 0.42);
    vignette(c, 'rgba(30,10,44,', 0.22);
  }, { vig: 0.2, bloom: 0.18 }],

  // 18. 78.86 — "The knocking stops. You both wait. One minute, five, ten."
  [T.knockStops, (c, t) => {
    const phase = t < 82.2 ? 0 : t < 83.2 ? 1 : 2;
    drawPoppyEntryway(c, t, { mood: 0.48, curtainShut: 1, borrowerAura: 0.25, porchGlow: 0.55, clockH: 9, clockM: [1, 5, 10][phase] });
    // Minimal editable time pill badge
    c.fillStyle = 'rgba(20,10,44,0.9)'; c.strokeStyle = PAL.hotCyan; c.lineWidth = 4;
    c.beginPath(); c.roundRect(56, 36, 200, 74, 16); c.fill(); c.stroke();
    c.fillStyle = '#fff5c8'; c.font = '900 32px "Fira Sans", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(TEXTS.waitLabels[phase], 156, 73);
    contactShadow(c, 680, 956, 0.72, 0.48);
    fig(c, 'hero', 680, 956 + breathe(t, 0, 2.5), 0.72, {
      exp: 'worried', yaw: 0.35, blink: blink(t, [80.8]),
      armL: { hand: [-136, -195], pose: 'rest', bend: 1 },
      armR: { hand: [136, -195], pose: 'rest', bend: -1 },
    });
    contactShadow(c, 1180, 948, 0.7, 0.48);
    fig(c, 'maa', 1180, 948 + breathe(t, 1.3, 2.5), 0.7, {
      exp: 'worried', yaw: -0.35, blink: blink(t, [82.6]),
      armL: { hand: [-156, -370], pose: 'rest', bend: 1 },
      armR: { hand: [156, -370], pose: 'rest', bend: -1 },
    });
    vignette(c, 'rgba(20,6,48,', 0.36);
  }, { vig: 0.3 }],

  // 19. 84.24 — "Is it gone? You ask." / "It never goes. It changes voices."
  [T.isItGone, (c, t) => {
    const momSpeak = t >= T.neverGoes;
    const z = lerp(1.0, 1.1, ramp(t, T.isItGone, T.kitchenCry));
    c.save(); c.translate(W / 2, H * 0.45); c.scale(z, z); c.translate(-W / 2, -H * 0.45);
    drawPoppyEntryway(c, t, { mood: 0.52, curtainShut: 1, borrowerAura: momSpeak ? 0.55 : 0.2, porchGlow: 0.65 });
    if (!momSpeak) {
      fig(c, 'hero', W / 2, 1320 + breathe(t, 0, 3), 1.14, {
        exp: { ...C.EXP.worried, mo: talkEnv(t, [[84.24, 85.04]]) }, yaw: 0.14,
        armL: { hand: [-136, -195], pose: 'rest', bend: 1 },
        armR: { hand: [136, -195], pose: 'rest', bend: -1 },
      });
    } else {
      fig(c, 'maa', W / 2, 1345 + breathe(t, 0, 3), 1.18, {
        exp: { ...C.EXP.scared, mo: talkEnv(t, [[86.08, 89.38]]) }, yaw: -0.06,
        armL: { hand: [-156, -370], pose: 'rest', bend: 1 },
        armR: { hand: [156, -370], pose: 'rest', bend: -1 },
      });
    }
    c.restore();
    vignette(c, 'rgba(26,6,54,', 0.38);
  }, { vig: 0.32 }],

  // 20. 89.58 — Kitchen window crying sound + "Please, it's right behind me."
  [T.kitchenCry, (c, t) => {
    const z = lerp(1.0, 1.1, ramp(t, T.kitchenCry, T.yourVoice, 'io'));
    c.save(); c.translate(980, 420); c.scale(z, z); c.translate(-980, -420);
    drawPoppyKitchen(c, t, { violetGlow: 0.92, showSilhouette: true, voiceRipples: true });
    c.restore();
    vignette(c, 'rgba(26,6,54,', 0.36);
  }, { vig: 0.3, bloom: 0.16 }],

  // 21. 97.22 — REQUIRED SHOT #6: "It is your voice." (FAST ZOOM + SHORT SHAKE + HAIR SPIKES UP GAG #2!)
  [T.yourVoice, (c, t) => {
    const lt = t - T.yourVoice;
    const zoom = lerp(0.95, 1.38, ramp(lt, 0, 0.24, 'out')) + kick(t, T.yourVoice + 0.04, 0.08, 12, 8);
    const shX = kick(t, T.yourVoice + 0.04, 24, 15, 7.5);
    const shY = kick(t, T.yourVoice + 0.04, 12, 16, 8);
    c.save();
    c.translate(W / 2 + shX, H * 0.45 + shY);
    c.scale(zoom, zoom);
    c.translate(-W / 2, -H * 0.45);
    drawPoppyKitchen(c, t, { violetGlow: 0.95, showSilhouette: false, voiceRipples: true });
    // Dovvi's shocked face with HAIR SPIKES SHOOTING STRAIGHT UP!! (GAG #2!)
    fig(c, 'hero', W / 2, 1365 + breathe(t, 0, 2), 1.12, {
      exp: { ...C.EXP.shock, pupil: 0.62, open: 1.28, mo: 0.78, brY: -10 },
      yaw: 0,
      tilt: 0,
      blush: 0.15,
      armL: { hand: [-148, -265], pose: 'open', bend: 1 },
      armR: { hand: [148, -265], pose: 'open', bend: -1 },
      after: (cc, { r, ink }) => {
        drawShockHairUp(cc, r, ink);
      },
    });
    c.restore();
    drawSpeedLines(c, t, T.yourVoice, 0.46, W / 2, H * 0.44, PAL.hotCyan, 20, 0.62);
    drawRipple(c, W / 2, H * 0.44, t, T.yourVoice + 0.04, PAL.violetGlow, 520, 12, 0.75);
    drawImpactFlash(c, t, T.yourVoice + 0.04, '#e0b8ff', 0.28, 0.2);
    vignette(c, 'rgba(32,6,68,', 0.36);
  }, { vig: 0.3, bloom: 0.16 }],

  // 22. 98.58 — "Younger... terrified... Mom, don't trust the one in there with you."
  [T.heardSelf, (c, t) => {
    const lineBeat = t >= T.dontTrust;
    const z = lerp(1.0, 1.1, ramp(t, T.heardSelf, T.momTurns));
    c.save(); c.translate(W / 2, H * 0.48); c.scale(z, z); c.translate(-W / 2, -H * 0.48);
    drawPoppyKitchen(c, t, { violetGlow: lineBeat ? 1.0 : 0.8, showSilhouette: true, voiceRipples: true });
    contactShadow(c, 580, 960, 0.74, 0.5);
    fig(c, 'hero', 580, 960 + breathe(t, 0, 3), 0.74, {
      exp: lineBeat ? 'shock' : 'scared', yaw: 0.38, lookX: 0.45,
      armL: { hand: [-136, -195], pose: 'rest', bend: 1 },
      armR: { hand: [165, -265], pose: 'open', bend: -1 },
    });
    contactShadow(c, 1340, 948, 0.72, 0.5);
    fig(c, 'maa', 1340, 948 + breathe(t, 1.5, 2.5), 0.72, {
      exp: 'scared', yaw: lineBeat ? -0.58 : -0.25,
      armL: { hand: [-156, -370], pose: 'rest', bend: 1 },
      armR: { hand: [156, -370], pose: 'rest', bend: -1 },
    });
    c.restore();
    if (lineBeat) drawImpactFlash(c, t, T.dontTrust, PAL.violetGlow, 0.2, 0.22);
    vignette(c, 'rgba(32,6,68,', 0.38);
  }, { vig: 0.32, bloom: 0.16 }],

  // 23. 109.90 — "Your mom turns her head very slowly and looks at you."
  [T.momTurns, (c, t) => {
    const turn = ramp(t, T.momTurns, 112.8, 'io');
    const z = lerp(1.04, 1.18, turn);
    c.save(); c.translate(W / 2, H * 0.44); c.scale(z, z); c.translate(-W / 2, -H * 0.44);
    drawPoppyKitchen(c, t, { violetGlow: 0.92, showSilhouette: true, voiceRipples: true });
    fig(c, 'maa', W / 2, 1345 + breathe(t, 0, 2.5), 1.18, {
      exp: { ...C.EXP.scared, pupil: 0.76 },
      yaw: lerp(0.58, -0.52, turn),
      lookX: lerp(0.4, -0.75, turn),
      blink: blink(t, [111.2]),
      armL: { hand: [-156, -370], pose: 'rest', bend: 1 },
      armR: { hand: [156, -370], pose: 'rest', bend: -1 },
    });
    c.restore();
    vignette(c, 'rgba(32,6,68,', 0.4);
  }, { vig: 0.34 }],

  // 24. 113.06 — REQUIRED SHOT #7 & COMMENT HOOK: Slow push from Mom's eyes -> Dovvi's eyes!
  [T.finalLine, (c, t) => {
    const lt = t - T.finalLine;
    const pushU = ramp(lt, 0.0, 3.6, 'io');
    const panX = lerp(1040, 880, pushU);
    const z = lerp(0.98, 1.04, pushU);
    c.save();
    c.translate(W / 2, H * 0.49);
    c.scale(z, z);
    c.translate(-panX, -H * 0.50);
    drawPoppyKitchen(c, t, { violetGlow: 1.0, showSilhouette: true, voiceRipples: true });
    // Dovvi left, terrified, grounded feet clearly visible above bottom banner!
    contactShadow(c, 695, 922, 0.72, 0.52);
    fig(c, 'hero', 695, 922 + breathe(t, 0, 2.5), 0.72, {
      exp: { ...C.EXP.scared, pupil: 0.72 }, yaw: 0.45, lookX: 0.65, tear: 0.35, blink: blink(t, [114.9]),
      armL: { hand: [-136, -195], pose: 'rest', bend: 1 },
      armR: { hand: [136, -195], pose: 'rest', bend: -1 },
    });
    // Mom right, full headroom inside frame, staring back with doubt & heartbreak!
    contactShadow(c, 1235, 916, 0.70, 0.52);
    fig(c, 'maa', 1235, 916 + breathe(t, 1.3, 2.5), 0.70, {
      exp: { ...C.EXP.sad, open: 1.15, pupil: 0.76 }, yaw: -0.52, lookX: -0.7, tear: 0.6, blink: blink(t, [116.2]),
      armL: { hand: [-156, -370], pose: 'rest', bend: 1 },
      armR: { hand: [156, -370], pose: 'rest', bend: -1 },
    });
    c.restore();

    // Subtle heartbeat vignette pulse (never muddy — rich violet edge!)
    const beat = 0.08 * Math.pow(Math.max(0, Math.sin(t * Math.PI * 2)), 4);
    vignette(c, 'rgba(38,6,78,', 0.40 + beat);

    // Editable Comment Hook Banner sitting cleanly BELOW both characters' shoes!
    const hookA = ramp(lt, 1.4, 2.2, 'out');
    if (hookA > 0.02) {
      c.save();
      c.globalAlpha = hookA;
      c.fillStyle = 'rgba(20,8,44,0.92)';
      c.strokeStyle = PAL.hotGold;
      c.lineWidth = 6;
      c.beginPath(); c.roundRect(W / 2 - 410, H - 108, 820, 80, 20); c.fill(); c.stroke();
      c.fillStyle = '#fff9d6';
      c.font = '900 46px "Fira Sans", sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(TEXTS.commentHook, W / 2, H - 68);
      c.restore();
    }
  }, { vig: 0.34, bloom: 0.16 }],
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

module.exports = { DUR, T, TEXTS, SHOTS, draw };
