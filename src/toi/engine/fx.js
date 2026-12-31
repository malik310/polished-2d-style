// fx.js - finishing, graphic marks, props and story inserts
const { W, H, INK, clamp, lerp, ease, ramp, hash, noise, mix, rgba, layer, blurInto, createCanvas, Path2D } = require('./core');
let GR;
function grain() {
  if (GR) return GR;
  GR = [];
  for (let k = 0; k < 3; k++) {
    const n = 384, mh = 216, cv = createCanvas(n, mh), c = cv.getContext('2d'), d = c.createImageData(n, mh);
    for (let i = 0; i < n * mh; i++) {
      const r = hash(i + k * 9e4);
      const bright = r > 0.5;
      d.data[i * 4] = bright ? 255 : 22;
      d.data[i * 4 + 1] = bright ? 248 : 14;
      d.data[i * 4 + 2] = bright ? 240 : 38;
      d.data[i * 4 + 3] = Math.round(Math.abs(r - 0.5) * 44);
    }
    c.putImageData(d, 0, 0);
    GR.push(cv);
  }
  return GR;
}
const vigCache = new Map();
function getVig(amount) {
  const key = Math.round(clamp(amount, 0, 1) * 20) / 20;
  let cv = vigCache.get(key);
  if (cv) return cv;
  cv = createCanvas(W / 4, H / 4);
  const c = cv.getContext('2d');
  const vw = cv.width, vh = cv.height;
  const v = c.createRadialGradient(vw / 2, vh * .47, vh * .52, vw / 2, vh * .5, vh * 1.12);
  v.addColorStop(0, 'rgba(30,8,50,0)');
  v.addColorStop(1, `rgba(24,6,44,${key})`);
  c.fillStyle = v;
  c.fillRect(0, 0, vw, vh);
  vigCache.set(key, cv);
  return cv;
}
// grade: GPU-fast bloom + tone tint + cached vignette + subtle paper grain (zero CPU soft-light/ctx.filter!)
function grade(cv, c, f, o = {}) {
  const bloomAmt = o.bloom ?? .10;
  if (bloomAmt > 0.01) {
    const b = blurInto(cv, 'bl', 10);
    c.save();
    c.globalCompositeOperation = 'screen';
    c.globalAlpha = Math.min(0.45, bloomAmt * 1.25);
    c.drawImage(b, 0, 0, W, H);
    c.restore();
  }
  const tone = o.tone;
  if (tone) {
    c.save();
    c.globalAlpha = 0.28;
    c.fillStyle = tone;
    c.fillRect(0, 0, W, H);
    c.restore();
  }
  if (o.wash) {
    c.fillStyle = o.wash;
    c.fillRect(0, 0, W, H);
  }
  const vigAmt = o.vig ?? .34;
  if (vigAmt > 0.01) {
    c.drawImage(getVig(vigAmt), 0, 0, W, H);
  }
  if (o.grain !== 0) {
    c.save();
    c.globalAlpha = 0.35;
    c.drawImage(grain()[(f >> 1) % 3], 0, 0, W, H);
    c.restore();
  }
}
function motes(c, t, n = 26, col = '255,240,205', a = .5) { for (let i = 0; i < n; i++) { const x = (hash(i) * W + t * (14 + 22 * hash(i + 3)) + 24 * Math.sin(t * .7 + i)) % W, y = (hash(i + 50) * H - t * (8 + 16 * hash(i + 7)) + H * 4) % H, r = 1.6 + 4.2 * hash(i + 20); const g = c.createRadialGradient(x, y, 0, x, y, r * 2.4); const k = a * (.4 + .6 * Math.abs(Math.sin(t * .9 + i * 2))); g.addColorStop(0, `rgba(${col},${k})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - r * 3, y - r * 3, r * 6, r * 6); } }
// sound arcs that travel INTO the listener from both sides
function hearing(c, x, y, r, t, a = 1, col = '#5fe0f5') { c.save(); c.lineCap = 'round'; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const u = ((t * .85 + i / 4) % 1), R = lerp(r * 2.5, r * 1.12, ease.io(u)), al = Math.sin(u * Math.PI) * a; if (al < .02) continue; const w = lerp(.34, .52, u); c.beginPath(); const mid = s > 0 ? 0 : Math.PI; c.arc(x, y, R, mid - w, mid + w); c.globalAlpha = al * .9; c.strokeStyle = INK; c.lineWidth = lerp(16, 30, u); c.stroke(); c.strokeStyle = col; c.lineWidth = lerp(8, 18, u); c.stroke(); } c.restore(); }
// ---------- icons (centred, about 100 units wide) ----------
const ol = (c, w = 5) => { c.strokeStyle = INK; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.stroke(); };
const ICON = {
  heart(c) { c.beginPath(); c.moveTo(0, 44); c.bezierCurveTo(-74, -4, -46, -62, 0, -26); c.bezierCurveTo(46, -62, 74, -4, 0, 44); c.fillStyle = '#ee4a62'; c.fill(); ol(c); c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.ellipse(-24, -20, 8, 12, .6, 0, 7); c.fill(); },
  samosa(c) { // Classic American pizza slice icon
    c.beginPath(); c.moveTo(0, 48); c.lineTo(-46, -28); c.quadraticCurveTo(0, -48, 46, -28); c.closePath();
    const g = c.createLinearGradient(0, -42, 0, 46); g.addColorStop(0, '#ffd452'); g.addColorStop(1, '#e89e2e');
    c.fillStyle = g; c.fill(); ol(c);
    c.beginPath(); c.moveTo(-48, -26); c.quadraticCurveTo(0, -52, 48, -26); c.quadraticCurveTo(0, -34, -48, -26);
    c.fillStyle = '#d2863e'; c.fill(); ol(c, 4.5);
    c.fillStyle = '#d93d3a'; for (const [x, y, r] of [[-16, -12, 8], [15, -14, 7.5], [0, 12, 8.5]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  },
  zero(c) { c.save(); c.rotate(-.08); c.beginPath(); c.roundRect(-38, -48, 76, 96, 6); c.fillStyle = '#fffaf0'; c.fill(); ol(c); c.strokeStyle = '#b9c6e2'; c.lineWidth = 3; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-27, 6 + i * 11); c.lineTo(27, 6 + i * 11); c.stroke(); } c.strokeStyle = '#e0364a'; c.lineWidth = 8; c.beginPath(); c.ellipse(6, -20, 14, 18, .1, 0, 7); c.stroke(); c.restore(); },
  music(c) { c.strokeStyle = INK; c.lineWidth = 20; c.lineCap = c.lineJoin = 'round'; const P = () => { c.beginPath(); c.moveTo(-22, 28); c.lineTo(-22, -34); c.lineTo(34, -44); c.lineTo(34, 18); }; P(); c.stroke(); for (const [x, y] of [[-34, 30], [22, 20]]) { c.beginPath(); c.ellipse(x, y, 17, 13, -.3, 0, 7); c.fillStyle = '#8b5be0'; c.fill(); ol(c); } P(); c.strokeStyle = '#8b5be0'; c.lineWidth = 11; c.stroke(); },
};
function bubble(c, x, y, s, pop, icon, dir = 1, t = 0) { // thought bubble, pop 0..1
  if (pop <= 0) return; c.save(); c.translate(x, y); for (const [dx, dy, r, d] of [[-34 * dir, 118, 8, 0], [-22 * dir, 96, 13, .15]]) { const k = clamp((pop - d) * 3); c.beginPath(); c.arc(dx * s, dy * s, r * s * k, 0, 7); c.fillStyle = '#fff'; c.fill(); ol(c, 4.5); }
  const k = ease.back(clamp((pop - .15) / .85)); c.scale(s * k, s * k * (1 + .02 * Math.sin(t * 5))); c.rotate(.02 * Math.sin(t * 3.1)); const P = new Path2D(), N = 9; for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, x1 = Math.cos(a) * 92, y1 = Math.sin(a) * 66; if (!i) P.moveTo(x1, y1); else { const m = (i - .5) / N * Math.PI * 2; P.quadraticCurveTo(Math.cos(m) * 122, Math.sin(m) * 92, x1, y1); } } P.closePath(); const g = c.createLinearGradient(0, -80, 0, 80); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#e9e2f6'); c.fillStyle = g; c.fill(P); c.strokeStyle = INK; c.lineWidth = 6; c.lineJoin = 'round'; c.stroke(P); ICON[icon](c); c.restore();
}
// Modern insulated lunchbox with sandwich & apple (open 0..1 lifts lid)
function tiffin(c, x, y, s, ink, open = 0, t = 0, steam = 1) {
  c.save(); c.translate(x, y); c.scale(s, s); ink /= s; const g = c.createLinearGradient(-82, 0, 82, 0); g.addColorStop(0, '#4f6d9a'); g.addColorStop(.25, '#7ea2d6'); g.addColorStop(.55, '#597db2'); g.addColorStop(1, '#3b537a'); c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = ink;
  c.beginPath(); c.moveTo(-80, -30); c.lineTo(-76, 34); c.quadraticCurveTo(0, 58, 76, 34); c.lineTo(80, -30); c.closePath(); c.fillStyle = g; c.fill(); c.stroke(); c.lineWidth = ink * .7; c.beginPath(); c.moveTo(-79, -8); c.quadraticCurveTo(0, 16, 79, -8); c.stroke(); c.lineWidth = ink;
  c.beginPath(); c.ellipse(0, -30, 80, 24, 0, 0, 7); c.fillStyle = open > .02 ? '#3e445e' : '#e6ebf5'; c.fill(); c.stroke();
  if (open > .02) {
    c.save(); c.beginPath(); c.rect(-90, -120, 180, 92); c.ellipse(0, -30, 78, 22, 0, 0, 7); c.clip();
    // Red apple
    c.fillStyle = '#e04248'; c.beginPath(); c.arc(48, -42, 18, 0, 7); c.fill(); c.lineWidth = ink * .65; c.stroke();
    c.fillStyle = '#5bb850'; c.beginPath(); c.ellipse(54, -60, 7, 3.5, -.4, 0, 7); c.fill();
    // Toasted sandwich halves
    for (let i = 0; i < 2; i++) {
      c.save(); c.translate(-28 + i * 12, -35 - i * 8); c.rotate(-.08 + i * .08);
      c.beginPath(); c.roundRect(-38, -16, 76, 26, 6); c.fillStyle = '#f2c88c'; c.fill(); c.lineWidth = ink * .65; c.stroke();
      c.fillStyle = '#6db852'; c.fillRect(-34, -4, 68, 4);
      c.fillStyle = '#ffd452'; c.fillRect(-32, 0, 64, 4);
      c.restore();
    }
    c.restore();
    c.lineWidth = ink; c.beginPath(); c.ellipse(0, -30, 80, 24, 0, 0, Math.PI); c.stroke();
    if (steam) { c.save(); c.strokeStyle = '#fff'; c.lineCap = 'round'; for (let i = -1; i < 2; i++) { const p = (t * .5 + i * .33 + 1) % 1; c.globalAlpha = open * .45 * Math.sin(p * Math.PI); c.lineWidth = 6; c.beginPath(); for (let k = 0; k <= 8; k++) c.lineTo(i * 30 + Math.sin(k * .7 + t * 3 + i) * 7, -58 - p * 50 - k * 5); c.stroke(); } c.restore(); }
  }
  c.save(); c.translate(-open * 8, -34 - open * 92); c.rotate(-open * .28); if (open < .98) { c.beginPath(); c.moveTo(-84, 2); c.lineTo(-82, -14); c.quadraticCurveTo(0, -46, 82, -14); c.lineTo(84, 2); c.quadraticCurveTo(0, 30, -84, 2); c.closePath(); c.fillStyle = '#dce4f2'; c.globalAlpha = 1 - ramp(open, .8, .98); c.fill(); c.stroke(); c.beginPath(); c.roundRect(-18, -42, 36, 13, 6); c.fillStyle = '#4f6d9a'; c.fill(); c.stroke(); } c.restore(); c.restore();
}
// extreme close-up of the hero's eye with a reflection painter
function eyeShot(c, o) { // o: zoom, open, t, brow, reflect(c)
  const g = c.createRadialGradient(W * .5, H * .4, 80, W * .5, H * .5, W * .72); g.addColorStop(0, '#ffffff'); g.addColorStop(.6, '#f3ecfa'); g.addColorStop(1, '#c9b9e2'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.save(); c.translate(W / 2, H * .52); c.scale(o.zoom, o.zoom); c.rotate(o.rot || 0); const D = '#24025c'; c.lineCap = c.lineJoin = 'round';
  for (const [ex, k] of [[-760, 0], [0, 1]]) { const rx = 176, ry = 262 * Math.min(1.08, o.open), ly = -262 * o.open; c.save(); c.translate(ex, 0); const eg = c.createLinearGradient(0, -260, 0, 260); eg.addColorStop(0, '#1b0050'); eg.addColorStop(.55, '#2c0a78'); eg.addColorStop(1, '#6a45cf'); c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, 7); c.fillStyle = eg; c.fill(); c.save(); c.clip(); const ig = c.createRadialGradient(0, 120, 10, 0, 90, 220); ig.addColorStop(0, 'rgba(150,112,255,.65)'); ig.addColorStop(1, 'rgba(150,112,255,0)'); c.fillStyle = ig; c.fillRect(-200, -280, 400, 560); if (k && o.reflect) o.reflect(c); c.restore(); c.fillStyle = '#fff'; c.beginPath(); c.arc(-78, -128, 38, 0, 7); c.fill(); c.beginPath(); c.arc(46, 140, 17, 0, 7); c.fill();
    c.strokeStyle = D; c.lineWidth = 46; c.beginPath(); c.moveTo(-250, ly + 78); c.quadraticCurveTo(-140, ly - 4, 0, ly - 6); c.quadraticCurveTo(140, ly - 4, 250, ly + 78); c.stroke(); c.lineWidth = 50; c.beginPath(); const by = ly - 150 - o.brow * 60; c.moveTo(-230, by + 66); c.quadraticCurveTo(0, by - 42, 230, by + 40); c.stroke(); c.restore(); }
  c.restore();
}
function iris(c, x, y, r, col = '#160040') { c.beginPath(); c.rect(-20, -20, W + 40, H + 40); c.moveTo(x + Math.max(0, r), y); c.arc(x, y, Math.max(0, r), 0, Math.PI * 2, true); c.closePath(); c.fillStyle = col; c.fill('evenodd'); }
module.exports = { grade, motes, hearing, bubble, tiffin, eyeShot, iris, ICON, ol };
