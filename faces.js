// Faces: what a creature eats shows on its face. Leaf eaters are cute, hunters are nightmares, the ones that eat
// both look shrewd, and the pests look like pests. Relatives share the details. Jaws work when it bites or eats.
// Drawing only. The head turns with the body, drawn in head radii: x is forward, y is to its right.
import { dietRole, tierOf, LEAF, MIXED, HUNTER, LEECH, THIEF } from './bodies.js';
const TAU = Math.PI * 2;
const DARK = '#140c11', MAW = '#2c0813', BONE = '#e6dcc0', CHITIN = '#2e1d22', EDGE = '#9a7a66', FLESH = '#7d2438';
const IRIS = ['#e3a117', '#e5311f', '#d9d3b6', '#d2491c'];                  // hunters
const PLAIN = ['#d9b04a', '#b4c690', '#cf9d73', '#9cc0c6'];                   // eat anything
const SOFT = ['#8ecdf0', '#b9e08a', '#f2c879', '#d5b4f0', '#8fe0cf'];         // leaf eaters
// how far forward the front of each body plan reaches, which is where its jaws sit
const FRONT = [1.1, 1.12, 1.12, 1.08, 1.42, 1.08, 1.36, 1.94, 1.18, 1.02, 0.62, 1.1];

// the family look, shared by relatives
const family = (m, k, n) => ((((m.sp || m.ln || m.id) * k + 3) % n) + n) % n;
// every diet has its own mouth. Numbers are places in JAWS: 0 pincers, 1 long fangs, 2 needle grin, 3 ringed maw,
// 4 split jaw, 5 feelers, 6 tusk nubs, 7 egg-cracking beak. Eat anything: 5 or 6. Enforcers: 0, 1, 2 or 4.
// Kingpins wear pincers around a needle grin. Leeches: 3. Egg Snatchers: 7. Leaf eaters and Stoop Sitters: see sweet.
const jawOf = (m, role) => role === LEECH ? 3 : role === THIEF ? 7 : role === HUNTER ? [0, 1, 2, 4][family(m, 5, 4)] : [6, 5, 6][family(m, 5, 3)];

const circle = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); };
const fill = (c, col, edge, w) => { c.fillStyle = col; c.fill(); if (edge) { c.strokeStyle = edge; c.lineWidth = w; c.stroke(); } };
const seg = (c, w, col, x0, y0, cx, cy, x1, y1) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(cx, cy, x1, y1); c.stroke(); };
function almond(c, w, h, grow = 1) { const W = w * grow, H = h * grow; c.beginPath(); c.moveTo(-W, H * 0.1); c.quadraticCurveTo(-W * 0.2, -H * 1.9, W, -H * 0.25); c.quadraticCurveTo(W * 0.15, H * 1.75, -W, H * 0.1); c.closePath(); }

// one eye, in its own frame: u runs from the inner corner to the outer one, v toward the jaws
function eye(f, x, y, w, h, s, o = {}) {
  const { c, mid, close } = f, blind = f.mark === 2 && s < 0 && !o.single;
  c.save();
  c.transform(0, s, 1, 0, x, y); c.rotate(-(o.slant === undefined ? f.slant : o.slant));
  almond(c, w, h, 1.34); fill(c, 'rgba(12,5,12,0.82)');                            // the socket
  almond(c, w, h); fill(c, blind ? '#c9cdc6' : f.iris, DARK, h * 0.24);
  if (!blind) {
    const px = f.lx * s * w * 0.24, py = f.fx * h * 0.16;
    c.fillStyle = DARK; c.beginPath();
    if (f.pupil === 4) c.arc(px, py, h * 0.56, 0, TAU);
    else if (f.pupil === 2) c.ellipse(px, py, w * 0.46, h * 0.26, 0, 0, TAU);
    else if (f.pupil === 3 && mid) { c.arc(px - w * 0.2, py, h * 0.28, 0, TAU); c.moveTo(px + w * 0.36, py); c.arc(px + w * 0.2, py, h * 0.28, 0, TAU); }
    else c.ellipse(px, py, w * 0.11, h * 0.86, 0, 0, TAU);
    c.fill();
    if (close) { circle(c, -w * 0.34, -h * 0.2, h * 0.16); fill(c, 'rgba(255,250,235,0.85)'); }
  }
  if (mid) {                                                // the brow: a ridge of its own hide, heavy over the inner corner
    const bi = -h * f.brow, bo = -h * (f.brow + 0.5);
    seg(c, h * (f.old ? 0.95 : 0.74), f.skin, -w * 1.16, bi, 0, (bi + bo) / 2 - h * 0.34, w * 1.18, bo);
    seg(c, h * 0.24, DARK, -w * 1.1, bi + h * 0.32, 0, (bi + bo) / 2 - h * 0.02, w * 1.14, bo + h * 0.26);
    if (f.mark === 1 && s > 0 && !o.single) { seg(c, h * 0.34, '#e3b9ac', -w * 0.5, -h * 2.2, w * 0.15, 0, w * 0.4, h * 2.1); seg(c, h * 0.12, '#5c1f24', -w * 0.5, -h * 2.2, w * 0.15, 0, w * 0.4, h * 2.1); }
  }
  c.restore();
}
// glossy black beads, the more the worse
function beads(f, ex) {
  const { c, mid, close } = f;
  c.beginPath(); c.ellipse(ex - 0.03, 0, 0.52, 0.8, 0, 0, TAU); fill(c, 'rgba(12,5,12,0.5)');
  for (const [dx, y, r] of [[0.1, 0.24, 0.2], [-0.2, 0.55, 0.16], [0.3, 0.52, 0.1], [-0.36, 0.17, 0.09]]) for (const s of [-1, 1]) {
    const x = ex + dx, yy = s * y;
    circle(c, x, yy, r); fill(c, f.mark === 2 && s < 0 && r > 0.15 ? '#c9cdc6' : '#09060b', f.iris, r * 0.22);
    if (mid) { circle(c, x + f.fx * r * 0.2 + r * 0.24, yy + f.lx * r * 0.2 - r * 0.28, r * (close ? 0.2 : 0.26)); fill(c, 'rgba(240,246,255,0.8)'); }
  }
}
// no eyes at all: rows of pits that taste the water
function pits(f, F) {
  const { c, mid } = f;
  for (const [dx, y, r] of [[-0.6, 0.34, 0.15], [-0.9, 0.52, 0.11], [-0.34, 0.2, 0.09], [-1.14, 0.3, 0.08]]) {
    if (!mid && r < 0.1) continue;
    for (const s of [-1, 1]) { c.beginPath(); c.ellipse(F + dx, s * y, r, r * 0.8, s * 0.7, 0, TAU); fill(c, DARK, mid ? f.iris : null, r * 0.3); }
  }
}
function eyes(f, F) {
  const { c, m, mid } = f, grow = f.young ? 1.14 : 1, ex = F - 0.74;
  if (dietRole(m) === THIEF) { c.beginPath(); c.ellipse(ex - 0.02, 0, 0.36, 0.94, 0, 0, TAU); fill(c, '#150f14'); }       // the pirate's mask
  if (mid && f.mark === 3 && m.eyes !== 3) for (const s of [-1, 1]) for (const [dx, y, r] of [[-0.46, 0.34, 0.085], [-0.56, 0.62, 0.065]]) { circle(c, ex + dx, s * y, r); fill(c, DARK, f.iris, r * 0.4); }
  if (m.eyes === 1) eye(f, ex, 0, 0.58 * grow, 0.27 * grow, 1, { single: true, slant: 0 });
  else if (m.eyes === 2) for (const s of [-1, 1]) eye(f, ex, s * 0.44, 0.35 * grow, 0.16 * grow, s);
  else if (m.eyes === 3 && dietRole(m) !== MIXED) beads(f, ex);
  else if (m.eyes === 3) for (const s of [-1, 1]) { eye(f, ex - 0.18, s * 0.66, 0.17 * grow, 0.11 * grow, s); eye(f, ex + 0.1, s * 0.28, 0.24 * grow, 0.15 * grow, s); }
  else if (m.eyes === 4) for (const s of [-1, 1]) {
    const sway = Math.sin(f.t * 1.3 + m.id + s) * 0.08, x = F - 0.2 + sway, y = s * 1.08;
    c.lineCap = 'round'; seg(c, 0.34, DARK, F - 1.0, s * 0.4, F - 0.85, s * 1.05, x, y); seg(c, 0.2, f.skin, F - 1.0, s * 0.4, F - 0.85, s * 1.05, x, y);
    circle(c, x, y, 0.25 * grow); fill(c, f.skin, DARK, 0.07);
    eye(f, x + 0.02, y, 0.2 * grow, 0.13 * grow, s, { slant: f.slant * 0.6 });
  } else pits(f, F);
  if ((f.mark === 4 || f.boss) && m.style !== 10) for (const s of [-1, 1]) { c.beginPath(); c.moveTo(ex - 0.22, s * 0.62); c.quadraticCurveTo(ex - 0.5, s * 1.35, ex - 1.2, s * 1.28); c.quadraticCurveTo(ex - 0.7, s * 1.02, ex - 0.54, s * 0.5); c.closePath(); fill(c, '#3a2a2a', DARK, 0.07); if (mid) seg(c, 0.06, EDGE, ex - 0.3, s * 0.7, ex - 0.56, s * 1.18, ex - 1.04, s * 1.24); }
}

const maw = (c, x, rx, ry) => { c.beginPath(); c.ellipse(x, 0, rx, ry, 0, 0, TAU); fill(c, MAW, DARK, 0.08); };
function tooth(c, x, y, dx, dy, w) { const d = Math.hypot(dx, dy) || 1, nx = -dy / d * w, ny = dx / d * w; c.moveTo(x + nx, y + ny); c.quadraticCurveTo(x + dx * 0.55 + nx * 0.7, y + dy * 0.55 + ny * 0.7, x + dx, y + dy); c.lineTo(x - nx, y - ny); }
// the jaws a family was born with. o: how far they are open, J: where they sit
const JAWS = [
  function pincers(f, J, o) {
    const { c, mid } = f;
    maw(c, J - 0.22, 0.13 + o * 0.1, 0.15 + o * 0.18);
    for (const s of [-1, 1]) {
      const tx = J + 0.72, ty = s * (0.03 + o * 0.5);
      c.beginPath(); c.moveTo(J - 0.42, s * 0.62); c.quadraticCurveTo(J + 0.46, s * (0.98 + o * 0.46), tx, ty); c.quadraticCurveTo(J + 0.24, s * (0.46 + o * 0.38), J - 0.2, s * 0.24); c.closePath(); fill(c, CHITIN, DARK, 0.08);
      if (!mid) continue;
      seg(c, 0.055, EDGE, J - 0.28, s * 0.58, J + 0.38, s * (0.82 + o * 0.42), tx - 0.07, ty + s * 0.07);
      c.beginPath(); for (const u of [0.3, 0.58]) { const x = J - 0.2 + u * 0.9, y = s * (0.22 + o * 0.4 + 0.12 * Math.sin(u * 3.1)); tooth(c, x, y + s * 0.03, 0.06, -s * 0.17, 0.05); } fill(c, BONE);
    }
  },
  function fangs(f, J, o) {
    const { c, mid } = f;
    maw(c, J - 0.24, 0.14 + o * 0.2, 0.34 + o * 0.12);
    if (mid && o > 0.3) { c.beginPath(); for (const y of [-0.12, 0.12]) tooth(c, J - 0.38 - o * 0.17, y, 0.19, 0, 0.055); fill(c, BONE); }
    for (const s of [-1, 1]) {
      const bx = J - 0.18, by = s * (0.31 + o * 0.06), tx = J + 0.52 + o * 0.12, ty = s * (0.05 + o * 0.34), long = s > 0 && f.old ? 0.6 : 1;
      c.beginPath(); c.moveTo(bx, by + s * 0.14); c.quadraticCurveTo(J + 0.42 * long, s * (0.64 + o * 0.28), bx + (tx - bx) * long, ty + (1 - long) * s * 0.4); c.quadraticCurveTo(J + 0.16, s * (0.28 + o * 0.22), bx, by - s * 0.14); c.closePath(); fill(c, BONE, DARK, 0.065);
      circle(c, bx - 0.03, by, 0.15); fill(c, CHITIN, DARK, 0.06);
    }
  },
  function grin(f, J, o) {
    const { c, m, mid } = f, back = J - 0.3 - o * 0.46, front = J + 0.03 + o * 0.16, W = 0.74;
    c.beginPath(); c.moveTo(J - 0.56, -W); c.quadraticCurveTo(front + 0.22, -W * 0.45, front, 0); c.quadraticCurveTo(front + 0.22, W * 0.45, J - 0.56, W); c.quadraticCurveTo(back, W * 0.4, back, 0); c.quadraticCurveTo(back, -W * 0.4, J - 0.56, -W); c.closePath(); fill(c, MAW, DARK, 0.1);
    if (!mid) { seg(c, 0.07, BONE, J - 0.46, -W * 0.72, front + 0.18, 0, J - 0.46, W * 0.72); return; }
    c.beginPath();
    for (let q = -3; q <= 3; q++) {                       // thin, crooked, too many
      const u = q / 3.6, y = u * W, fx = front - u * u * 0.46 + 0.04, bx = back + u * u * (0.1 + o * 0.2), l = 0.17 + ((m.id + q * q * 3) % 4) * 0.05;
      tooth(c, fx, y, -l * (0.7 + o * 0.5), -u * 0.06, 0.04);
      if (q < 3) tooth(c, bx + (q & 1) * 0.02, y + W * 0.14, l * (0.55 + o * 0.5), 0, 0.037);
    }
    fill(c, BONE);
  },
  function ring(f, J, o) {
    const { c, m, mid, close, t } = f, R = 0.3 + o * 0.2, x = m.style === 10 ? 0.28 : J - 0.24;
    circle(c, x, 0, R + 0.13); fill(c, FLESH, DARK, 0.08);
    circle(c, x, 0, R); fill(c, MAW);
    c.beginPath(); const n = mid ? 9 : 6, turn = o > 0.2 ? t * 2.4 : m.id;
    for (let i = 0; i < n; i++) { const a = turn + i * TAU / n; tooth(c, x + Math.cos(a) * R, Math.sin(a) * R, -Math.cos(a) * R * (0.62 - o * 0.2), -Math.sin(a) * R * (0.62 - o * 0.2), R * 0.2); }
    fill(c, BONE);
    if (close) { c.beginPath(); for (let i = 0; i < 6; i++) { const a = -turn + i * TAU / 6; tooth(c, x + Math.cos(a) * R * 0.46, Math.sin(a) * R * 0.46, -Math.cos(a) * R * 0.24, -Math.sin(a) * R * 0.24, R * 0.09); } fill(c, '#c9b995'); }
  },
  function split(f, J, o) {
    const { c, mid } = f, x = J - 0.26;
    maw(c, x, 0.2 + o * 0.12, 0.22 + o * 0.16);
    for (const k of [-1, 1, 0]) {
      const a = k * (0.82 + o * 0.62), L = (k ? 0.74 : 0.9) + o * 0.08, ca = Math.cos(a), sa = Math.sin(a), P = (u, v) => [x + ca * u - sa * v, sa * u + ca * v], half = 0.25 - o * 0.05;
      const b0 = P(0.14 + o * 0.12, -half), b1 = P(0.14 + o * 0.12, half), tip = P(L + o * 0.1, 0), q0 = P(L * 0.66, -half * 0.9), q1 = P(L * 0.66, half * 0.9);
      c.beginPath(); c.moveTo(b0[0], b0[1]); c.quadraticCurveTo(q0[0], q0[1], tip[0], tip[1]); c.quadraticCurveTo(q1[0], q1[1], b1[0], b1[1]); c.closePath(); fill(c, f.skin, DARK, 0.08);
      if (!mid) continue;
      const rib = P(L * 0.82, 0), root = P(0.24 + o * 0.12, 0); seg(c, 0.07, FLESH, root[0], root[1], (root[0] + rib[0]) / 2, (root[1] + rib[1]) / 2, rib[0], rib[1]);
      if (o > 0.25) { c.beginPath(); for (const v of [-1, 1]) for (const u of [0.38, 0.6]) { const p = P(u, v * half * 0.82), d = P(u + 0.04, v * (half * 0.82 + 0.13)); tooth(c, p[0], p[1], d[0] - p[0], d[1] - p[1], 0.035); } fill(c, BONE); }
    }
  },
  function feelers(f, J, o) {
    const { c, m, mid, t } = f;
    maw(c, J - 0.24, 0.16 + o * 0.16, 0.26 + o * 0.12);
    c.lineCap = 'round';
    for (let q = -2; q <= 2; q++) {
      if (!mid && q & 1) continue;
      const y = q * 0.19, w = Math.sin(t * 2.6 + q * 1.7 + m.id) * 0.11, ex = J + 0.62 - Math.abs(q) * 0.1, ey = y * (1.9 + o * 1.3) + w;
      seg(c, 0.17, DARK, J - 0.12, y, J + 0.26, y * 1.3 - w, ex, ey); seg(c, 0.085, f.skin, J - 0.12, y, J + 0.26, y * 1.3 - w, ex, ey);
      if (mid) { circle(c, ex, ey, 0.055); fill(c, BONE); }
    }
    if (mid && o > 0.3) { c.beginPath(); for (const y of [-0.17, 0, 0.17]) tooth(c, J - 0.1 + o * 0.12 - Math.abs(y) * 0.3, y, -0.2, 0, 0.045); fill(c, BONE); }
  },
  function nubs(f, J, o) {
    const { c, mid } = f;
    maw(c, J - 0.2, 0.08 + o * 0.16, 0.2 + o * 0.08);
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(J - 0.3, s * 0.44); c.quadraticCurveTo(J + 0.22, s * (0.56 + o * 0.2), J + 0.3, s * (0.16 + o * 0.3)); c.quadraticCurveTo(J + 0.02, s * (0.32 + o * 0.2), J - 0.2, s * 0.22); c.closePath(); fill(c, BONE, DARK, 0.065); }
    if (mid) for (const s of [-1, 1]) seg(c, 0.05, DARK, J - 0.36, s * 0.5, J - 0.1, s * 0.86, J + 0.22, s * 0.98);          // a pair of whiskers
  },
  function beak(f, J, o) {
    const { c, mid } = f;
    maw(c, J - 0.22, 0.1 + o * 0.12, 0.14 + o * 0.12);
    for (const s of [-1, 1]) {
      c.beginPath(); c.moveTo(J - 0.4, s * 0.38); c.quadraticCurveTo(J + 0.3, s * (0.44 + o * 0.26), J + 0.74, s * (0.02 + o * 0.34)); c.lineTo(J + 0.54, s * (0.01 + o * 0.17)); c.quadraticCurveTo(J + 0.16, s * (0.05 + o * 0.12), J - 0.28, s * 0.03); c.closePath(); fill(c, '#e0a63e', DARK, 0.075);
      if (mid) seg(c, 0.05, '#fbe3a8', J - 0.26, s * 0.27, J + 0.24, s * (0.28 + o * 0.22), J + 0.58, s * (0.05 + o * 0.29));
    }
  },
];
// ---------- leaf eaters: big wet eyes, bobbled feelers, a very small mouth ----------
function sweetEye(f, x, y, r) {
  const { c, mid, close } = f;
  circle(c, x, y, r); fill(c, '#fbf6ec', DARK, r * 0.16);
  const px = x + f.fx * r * 0.14, py = y + f.lx * r * 0.14;
  circle(c, px, py, r * 0.8); fill(c, f.iris);
  circle(c, px, py, r * 0.6); fill(c, '#1b1220');
  if (!mid) return;
  circle(c, px + f.sx * r * 0.34, py + f.sy * r * 0.34, r * 0.27); fill(c, '#fff');
  if (close) { circle(c, px - f.sx * r * 0.34, py - f.sy * r * 0.34, r * 0.11); fill(c, 'rgba(255,255,255,0.85)'); }
}
function sweet(f, F, open) {
  const { c, m, mid, t } = f, ex = F - 0.62, grow = f.young ? 1.14 : 1;
  c.lineCap = 'round';
  if (m.eyes !== 4) for (const s of [-1, 1]) {                // two soft feelers with bobbles
    const sway = Math.sin(t * 1.7 + m.id + s) * 0.1, x = F + 0.42, y = s * (0.88 + sway);
    seg(c, 0.15, DARK, F - 0.62, s * 0.3, F - 0.02, s * 0.34, x, y); seg(c, 0.07, f.skin, F - 0.62, s * 0.3, F - 0.02, s * 0.34, x, y);
    circle(c, x, y, 0.16); fill(c, f.iris, DARK, 0.06);
  }
  if (mid) for (const s of [-1, 1]) { c.beginPath(); c.ellipse(ex + 0.2, s * 0.8, 0.13, 0.19, 0, 0, TAU); fill(c, 'rgba(255,122,140,0.6)'); }
  // the mouth: a little smile or a little round nibble; Stoop Sitters have a curled sipping straw instead
  if (tierOf(m) === 0) {
    const out = open > 0.2;
    for (const [w, col] of [[0.17, DARK], [0.08, '#f2b648']]) {
      c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(F - 0.18, 0);
      if (out) c.lineTo(F + 0.62, 0); else { c.lineTo(F + 0.28, 0); c.arc(F + 0.28, 0.17, 0.17, -Math.PI / 2, Math.PI * 1.05); }
      c.stroke();
    }
  }
  else if (open > 0.2) { c.beginPath(); c.ellipse(F - 0.1, 0, 0.09 + open * 0.1, 0.11 + open * 0.13, 0, 0, TAU); fill(c, '#8c2f47', DARK, 0.07); }
  else if (mid) { seg(c, 0.075, DARK, F - 0.1, -0.2, F + 0.08, -0.11, F - 0.09, 0); seg(c, 0.075, DARK, F - 0.09, 0, F + 0.08, 0.11, F - 0.1, 0.2); }
  if (m.eyes === 1) sweetEye(f, ex, 0, 0.47 * grow);
  else if (m.eyes === 2) for (const s of [-1, 1]) sweetEye(f, ex, s * 0.44, 0.33 * grow);
  else if (m.eyes === 3) for (const s of [-1, 1]) { sweetEye(f, ex - 0.14, s * 0.74, 0.17 * grow); sweetEye(f, ex + 0.04, s * 0.29, 0.28 * grow); }
  else if (m.eyes === 4) for (const s of [-1, 1]) { const x = F - 0.15, y = s * (0.98 + Math.sin(t * 1.3 + m.id + s) * 0.07); seg(c, 0.3, DARK, F - 0.95, s * 0.38, F - 0.7, s * 0.95, x, y); seg(c, 0.18, f.skin, F - 0.95, s * 0.38, F - 0.7, s * 0.95, x, y); sweetEye(f, x, y, 0.29 * grow); }
  else for (const s of [-1, 1]) { seg(c, 0.2, '#fbf6ec', ex - 0.2, s * 0.64, ex + 0.2, s * 0.42, ex - 0.12, s * 0.2); seg(c, 0.11, DARK, ex - 0.2, s * 0.64, ex + 0.2, s * 0.42, ex - 0.12, s * 0.2); }        // no eyes to speak of: contented little creases
}

// k: { c, m, t: clock, skin, open: how far the jaws are biting, z: zoom }
export function drawFace(k) {
  const { c, m, t } = k, r = m.r, F = FRONT[m.style] || 1.1, role = dietRole(m), hunter = role === HUNTER, boss = hunter && tierOf(m) === 4;
  const ch = Math.cos(m.h), sh = Math.sin(m.h);
  let gx = ch, gy = sh;
  if (m.aimK > 0 && t - m.aimT < 1.2) { const dx = m.aimX - m.x, dy = m.aimY - m.y, d = Math.hypot(dx, dy) || 1; gx = dx / d; gy = dy / d; }
  const look = family(m, 13, 3), tints = hunter ? IRIS : role === LEAF ? SOFT : PLAIN;
  const f = { c, m, t, skin: k.skin, fx: Math.max(0, gx * ch + gy * sh), lx: gy * ch - gx * sh,
    sx: -0.58 * ch - 0.81 * sh, sy: 0.58 * sh - 0.81 * ch,                     // toward the light, as the head sees it
    boss, iris: boss ? IRIS[1] : tints[family(m, 7, tints.length)], pupil: hunter ? family(m, 3, 7) % 4 : role === MIXED ? 4 : 0,
    mark: hunter ? family(m, 11, 5) : 0,                                       // 0 clean, 1 scar, 2 one blind eye, 3 extra eyes, 4 horns
    mid: k.z >= 0.95, close: k.z >= 1.35,
    slant: hunter ? [0.52, 0.66, 0.8][look] : role === MIXED ? [0.08, 0.18, 0.3][look] : [0.2, 0.34, 0.46][look],
    brow: hunter ? [0.7, 0.54, 0.4][look] : [1.12, 0.96, 0.84][look],
    young: m.age > 0 && m.age < m.matureAge * 0.7, old: m.age !== undefined && m.life && m.age > m.life * 0.82 };
  const o = Math.max(0, Math.min(1, Math.max(hunter ? 0.3 : 0.14, k.open)));        // a hunter's jaws never quite close
  c.save();
  c.translate(m.x, m.y); c.rotate(m.h); c.scale(r, r);
  c.lineCap = 'round'; c.lineJoin = 'round';
  const front = m.style === 10 ? 0.62 : F;
  // a side-on hill has an up: the eyes ride the side away from whatever the creature stands on, so it never walks with one under its chin
  const lean = (m.gx || 0) * sh - (m.gx || m.gy ? m.gy || 0 : 1) * ch; if (Math.abs(lean) > 0.25 || !m.fside) m.fside = lean > 0 ? 1 : -1;
  const upper = (shift, squash) => { c.translate(0, m.fside * shift); c.scale(1, squash); };
  if (role === LEAF) { c.save(); upper(0.22, 0.76); sweet(f, front, k.open); c.restore(); }
  else {
    const J = m.style === 10 ? 0.5 : F, size = (boss ? 1.3 : hunter ? 1.12 : role === LEECH ? 1 : 0.84) * (f.young ? 0.8 : 1);
    c.save(); c.translate(J - 0.2, 0); c.scale(size, size); c.translate(0.2 - J, 0);
    if (boss) { JAWS[0](f, J, o); JAWS[2](f, J, o); } else JAWS[jawOf(m, role)](f, J, o);
    c.restore();
    c.save(); upper(0.34, 0.66); eyes(f, front); c.restore();
  }
  c.restore();
}
