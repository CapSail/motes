// Homes are nests: woven twig rims, mossy beds, and in the great ones a clutch in the middle with feathers round the edge.
const rnd = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

// a ring of crossing twigs, one path and one stroke however many there are
export function weave(c, x, y, r, seed, n, len, wid, color, spread = 5) {
  c.strokeStyle = color; c.lineWidth = wid; c.lineCap = 'round'; c.beginPath();
  for (let i = 0; i < n; i++) {
    const a = (i + rnd(seed, i) * 0.8) / n * 6.2832, d = r + (rnd(seed + 1, i) - 0.5) * spread * 2, lean = (rnd(seed + 2, i) - 0.5) * 0.9, L = len * (0.6 + rnd(seed + 3, i) * 0.8);
    const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d, dx = -Math.sin(a + lean) * L / 2, dy = Math.cos(a + lean) * L / 2, bow = (rnd(seed + 4, i) - 0.3) * L * 0.3;
    c.moveTo(px - dx, py - dy); c.quadraticCurveTo(px + Math.cos(a) * bow, py + Math.sin(a) * bow, px + dx, py + dy);
  }
  c.stroke();
}
export function rim(c, x, y, r, seed, tint, live, near) {
  const n = Math.round(r * (near ? 0.8 : 0.4));
  weave(c, x, y, r + 1, seed, n, 24, 4.2, live ? 'rgba(72,52,32,0.85)' : 'rgba(80,76,66,0.4)', 4);
  weave(c, x, y, r, seed + 9, n, 20, 2.1, live ? 'rgba(160,124,78,0.9)' : 'rgba(130,124,108,0.35)', 5);
  if (!live) return;
  weave(c, x, y, r - 1, seed + 17, n >> 1, 15, 1.2, 'rgba(216,188,132,0.75)', 6);
  weave(c, x, y, r + 2, seed + 23, n >> 2, 11, 1.8, tint, 5);                      // scraps in the family colour
}
// one stretch of a wall the creatures built: a tight knot of sticks that runs into its neighbours
function paintKnot(c, x, y, s, h, near) {
  const cx = x + s / 2, cy = y + s / 2;
  c.fillStyle = '#4e3a24'; c.beginPath(); c.arc(cx, cy, s * 0.72, 0, 6.2832); c.fill();
  if (!near) {                                     // from further off: two sticks across the knot, so a wall still reads as woven
    const a = rnd(h, 1) * 6.2832; c.lineCap = 'round';
    for (const [color, turn, L] of [['#9a784c', 0, 0.82], ['#cdae7a', 1.25, 0.68]]) { c.strokeStyle = color; c.lineWidth = 2; c.beginPath(); c.moveTo(cx - Math.cos(a + turn) * s * L, cy - Math.sin(a + turn) * s * L); c.lineTo(cx + Math.cos(a + turn) * s * L, cy + Math.sin(a + turn) * s * L); c.stroke(); }
    return;
  }
  for (const [color, wid, k0] of [['#8a6a42', 2.4, 0], ['#b89664', 1.5, 3], ['#dcc190', 0.8, 6]]) {
    c.strokeStyle = color; c.lineWidth = wid; c.lineCap = 'round'; c.beginPath();
    for (let k = k0; k < k0 + 3; k++) { const a = rnd(h, k) * 6.2832, ox = (rnd(h, k + 11) - 0.5) * s * 0.5, oy = (rnd(h, k + 23) - 0.5) * s * 0.5, L = s * (0.45 + rnd(h, k + 31) * 0.35); c.moveTo(cx + ox - Math.cos(a) * L, cy + oy - Math.sin(a) * L); c.quadraticCurveTo(cx + ox + Math.sin(a) * 2, cy + oy - Math.cos(a) * 2, cx + ox + Math.cos(a) * L, cy + oy + Math.sin(a) * L); }
    c.stroke();
  }
}
function paintMoss(c, x, y, s, h, near) {
  const cx = x + s / 2, cy = y + s / 2;
  c.fillStyle = 'rgba(84,88,48,0.72)'; c.beginPath(); c.arc(cx, cy, s * 0.62, 0, 6.2832); c.fill();
  if (!near) { c.fillStyle = 'rgba(150,176,100,0.85)'; c.fillRect(cx - 1.4, cy - 1.4, 2.8, 2.8); return; }
  c.strokeStyle = '#8fae62'; c.lineWidth = 1; c.lineCap = 'round'; c.beginPath();
  for (let k = 0; k < 3; k++) { const px = x + 2.5 + rnd(h, k) * (s - 5), py = y + 4 + rnd(h, k + 7) * (s - 6); c.moveTo(px, py + 2); c.lineTo(px, py - 1); c.lineTo(px - 2.2, py - 3.2); c.moveTo(px, py - 1); c.lineTo(px + 2.2, py - 3.2); }
  c.stroke();
}
// walls come in hundreds, so each look is painted once into a small stamp and stamped from then on
const STAMPS = new Map();
function stamp(paint, key, c, x, y, s, h, near) {
  const v = ((h % 12) + 12) % 12, id = key + v + (near ? 'n' : 'f'); let cv = STAMPS.get(id);
  if (!cv) { const k = near ? 6 : 2.5; cv = document.createElement('canvas'); cv.width = cv.height = Math.ceil(s * 2.2 * k); const g = cv.getContext('2d'); g.scale(k, k); paint(g, s * 0.6, s * 0.6, s, v * 37 + 5, near); STAMPS.set(id, cv); }
  c.drawImage(cv, x - s * 0.6, y - s * 0.6, s * 2.2, s * 2.2);
}
export const wallKnot = (c, x, y, s, h, near) => stamp(paintKnot, 'k', c, x, y, s, h, near);
export const mossBed = (c, x, y, s, h, near) => stamp(paintMoss, 'm', c, x, y, s, h, near);
export function feather(c, x, y, a, len, color) {
  const ux = Math.cos(a), uy = Math.sin(a), tx = x + ux * len, ty = y + uy * len, mx = x + ux * len * 0.55, my = y + uy * len * 0.55, w = len * 0.24;
  c.fillStyle = color; c.beginPath(); c.moveTo(x + ux * len * 0.15, y + uy * len * 0.15); c.quadraticCurveTo(mx - uy * w, my + ux * w, tx, ty); c.quadraticCurveTo(mx + uy * w, my - ux * w, x + ux * len * 0.15, y + uy * len * 0.15); c.fill();
  c.strokeStyle = 'rgba(240,230,205,0.85)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(tx, ty); c.stroke();
}
