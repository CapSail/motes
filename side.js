// Every creature seen from the side, walking its surface: belly and legs toward the ground, back and shell up, one eye on us.
// bodies.js keeps the leg and colour kit; to change how a kind looks from the side, edit its entry in BACK or the tables here.
import { legs, limb, tonesOf, dietRole, LEAF, HUNTER } from './bodies.js';

const TAU = 6.2832;
// half height of the body from head (t 0) to tail (t 1), per body plan
const TALL = [t => 0.92 + Math.sin(t * 3.14) * 0.2 - t * 0.2, t => 0.82 - t * 0.5, t => 0.88 + Math.sin(t * 3.14) * 0.15 - t * 0.2, t => 0.82 - t * 0.2, t => 0.62 - t * 0.14,
  t => 0.7 - t * 0.15, () => 0.5, () => 0.66, t => 0.62 - t * 0.2, t => 0.7 - t * 0.2, () => 0.5, t => 0.6 - t * 0.3];
const LEGS = [n => [0, 2, 3, 5], n => [1, 2, 3, 4], n => [0, 1, 2, 3, 4, 5], n => [0, 1, 2], n => [0, 1, 2, 3, 4, 5, 6, 7], n => [0, 1, 3], n => [0, 1, 2], n => [0, 1, 2], n => [0, 1, 2], n => [0, 1, 3], null, n => [0, 1, 2]];

const oval = (c, x, y, a, b, ang, fill, edge, lw) => { c.beginPath(); c.ellipse(x, y, Math.max(0.3, a), Math.max(0.3, b), ang, 0, TAU); c.fillStyle = fill; c.fill(); if (edge) { c.strokeStyle = edge; c.lineWidth = lw; c.stroke(); } };

export function drawSide(k) {
  const { c, m, n, PX, PY, PA, PR, pal, sh, t } = k, T = tonesOf(k), s = m.style % 12, r = m.r, role = dietRole(m);
  // which way is up: square to the way it is going, on the side away from what it stands on (screen-up when adrift)
  const ch = Math.cos(m.h), sw = Math.sin(m.h), lean = (m.gx || 0) * sw - (m.gx || m.gy ? m.gy || 0 : 1) * ch;
  if (Math.abs(lean) > 0.25 || !m.fside) m.fside = lean > 0 ? 1 : -1;
  const side = m.fside, ux = -sw * side, uy = ch * side;
  const P = (f, u) => [m.x + ch * f * r + ux * u * r, m.y + sw * f * r + uy * u * r];      // a point in the head's frame
  const seg = (i, u) => { let nx = -Math.sin(PA[i]), ny = Math.cos(PA[i]); if (nx * ux + ny * uy < 0) { nx = -nx; ny = -ny; } return [PX[i] + nx * u * PR[i], PY[i] + ny * u * PR[i]]; };
  const tall = i => TALL[s](n > 1 ? i / (n - 1) : 0) * 1.08;

  // legs always hang toward the belly, whether it is walking, swimming or falling
  const was = [m.gx, m.gy, m.wet, m.fall]; m.gx = -ux; m.gy = -uy; if (was[2] || was[3] > 40) m.stride = (m.stride || 0) + 0.4 * r * 0.1; m.wet = false; m.fall = 0;
  if (LEGS[s]) for (const i of LEGS[s](n)) if (i < n) legs(k, i, s === 4 ? 1.1 : 1.35, T.dark, r * 0.2, i === 0 ? 0.35 : i > 2 ? -0.35 : 0, tall(i) * 0.8);
  if (s === 10) for (let q = 0; q < 4; q++) {                                  // the spider stands on long arched legs
    const step = Math.sin((m.stride || 0) / (r * 1.1) * 3.14 + q * 1.8), lift = Math.max(0, Math.cos((m.stride || 0) / (r * 1.1) * 3.14 + q * 1.8)) * (m.amp || 0) * 0.4;
    for (const far of [1, 0]) { const reach = [1.9, 0.9, -0.7, -1.8][q] + step * 0.35 * (far ? -1 : 1) * (m.amp || 0);
      limb(c, P(0.1 - q * 0.2, -0.1), P(reach * 0.75, 1.15 - far * 0.2), P(reach * 1.15, -1.45 + lift), Math.max(1.2, r * 0.24), far ? T.dark : T.deep, T.edge); }
  }
  m.gx = was[0]; m.gy = was[1]; m.wet = was[2]; m.fall = was[3];

  // the body, tail first
  const soft = s === 0 || s === 11 ? pal(m.hue, sh + 14) : s === 3 ? pal(m.hue, sh + 14, 0.7) : null;
  for (let i = n - 1; i >= 1; i--) {
    const h = PR[i] * tall(i), wide = PR[i] * 0.72, [x, y] = seg(i, 0);
    oval(c, x, y, wide, h, PA[i], soft || (i & 1 ? T.deep : T.base), T.edge, T.lw * 0.8);
    if (!k.detail) continue;
    const [bx, by] = seg(i, -tall(i) * 0.45); oval(c, bx, by, wide * 0.7, h * 0.36, PA[i], pal(m.hue, sh + 20, 0.55));      // paler belly
    if (m.pat === 1) { const [qx, qy] = seg(i, tall(i) * 0.2); oval(c, qx, qy, PR[i] * 0.16, PR[i] * 0.16, 0, T.pale); }
    else if (m.pat === 2 && i & 1) { const a = seg(i, tall(i) * 0.85), b = seg(i, -tall(i) * 0.1); c.strokeStyle = T.trim; c.lineWidth = PR[i] * 0.3; c.lineCap = 'round'; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
    if (s === 2 || s === 4) { const a = seg(i, tall(i) * 0.55); oval(c, a[0], a[1], wide * 1.05, h * 0.55, PA[i], i & 1 ? T.base : T.deep, T.edge, T.lw * 0.6); }      // plates along the back
  }
  if (k.detail && m.pat === 3 && n > 2) { c.strokeStyle = T.trim; c.lineWidth = Math.max(0.6, r * 0.16); c.lineCap = 'round'; c.beginPath(); for (let i = 1; i < n; i++) { const [x, y] = seg(i, 0.05); i === 1 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke(); }

  const BACK = BACKS[s]; if (BACK) BACK(k, T, { P, seg, tall, ux, uy, ch, sw, r, side });

  const tail = n - 1, [tx, ty] = seg(tail, 0), bx = Math.cos(PA[tail]), by = Math.sin(PA[tail]);
  if (m.sting) { c.fillStyle = T.trimDark; c.beginPath(); c.moveTo(tx + ux * PR[tail] * 0.35, ty + uy * PR[tail] * 0.35); c.quadraticCurveTo(tx + bx * r * 1.3 + ux * r, ty + by * r * 1.3 + uy * r, tx + bx * r * 1.5 + ux * r * 0.2, ty + by * r * 1.5 + uy * r * 0.2); c.quadraticCurveTo(tx + bx * r * 0.9 + ux * r * 0.4, ty + by * r * 0.9 + uy * r * 0.4, tx - ux * PR[tail] * 0.2, ty - uy * PR[tail] * 0.2); c.fill(); }
  if (k.hairy && m.spikes > 0) { c.fillStyle = T.trimDark; c.beginPath(); for (let i = m.spikes === 1 ? tail : 1; i < n; i += m.spikes === 2 ? 2 : 1) { const a = seg(i, tall(i) * 0.9), tip = seg(i, tall(i) + 0.55), w = PR[i] * 0.24; c.moveTo(a[0] + Math.cos(PA[i]) * w, a[1] + Math.sin(PA[i]) * w); c.lineTo(tip[0] + Math.cos(PA[i]) * w, tip[1] + Math.sin(PA[i]) * w); c.lineTo(a[0] - Math.cos(PA[i]) * w, a[1] - Math.sin(PA[i]) * w); } c.fill(); }

  head(k, T, role, { P, ux, uy, ch, sw, r, side, t });
}

// what sits on each kind's back
const BACKS = [];
BACKS[1] = (k, T, o) => { const { c, n, PA } = k, z = n - 1, [x, y] = o.seg(z, 0); c.strokeStyle = T.dark; c.lineWidth = Math.max(0.5, o.r * 0.1); c.beginPath(); for (const a of [0.5, 0.05, -0.4]) { c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(PA[z]) * o.r, y + Math.sin(PA[z]) * o.r, x + Math.cos(PA[z]) * o.r * 2.1 + o.ux * o.r * a * 2, y + Math.sin(PA[z]) * o.r * 2.1 + o.uy * o.r * a * 2); } c.stroke(); };
BACKS[3] = (k, T, o) => { const { c, n } = k; c.strokeStyle = T.trim; c.lineWidth = o.r * 0.18; c.beginPath(); for (let i = 1; i < n; i++) { const [x, y] = o.seg(i, 0.05); i === 1 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke(); };
BACKS[4] = (k, T, o) => { const { c, n, PA } = k, z = n - 1, [x, y] = o.seg(z, 0); c.strokeStyle = T.trim; c.lineWidth = o.r * 0.22; c.lineCap = 'round'; c.beginPath(); for (const a of [0.7, -0.2]) { c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(PA[z]) * o.r, y + Math.sin(PA[z]) * o.r, x + Math.cos(PA[z]) * o.r * 1.9 + o.ux * o.r * a, y + Math.sin(PA[z]) * o.r * 1.9 + o.uy * o.r * a); } c.stroke(); };
BACKS[5] = (k, T, o) => {                                                     // roach: one long leathery cover over the back
  const { c, n, m } = k, z = n - 1, a = o.seg(0, 0.5), b = o.seg(Math.max(1, n >> 1), 1.55), e = o.seg(z, 0.2), d = o.seg(Math.max(1, n >> 1), 0.1);
  c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(b[0], b[1], e[0] - o.ch * o.r * 0.6, e[1] - o.sw * o.r * 0.6); c.quadraticCurveTo(d[0], d[1], a[0], a[1]); c.fillStyle = T.base; c.fill(); c.strokeStyle = m.pat === 0 ? T.trim : T.edge; c.lineWidth = T.lw; c.stroke();
  if (k.detail) { c.strokeStyle = 'rgba(255,240,214,0.3)'; c.lineWidth = o.r * 0.12; c.beginPath(); c.moveTo(a[0], a[1]); const g = o.seg(Math.max(1, n >> 1), 0.85); c.quadraticCurveTo(g[0], g[1], e[0], e[1]); c.stroke(); }
};
BACKS[6] = (k, T, o) => {                                                     // tick: a drinking sack, fuller when fed
  const { c, m, n, PA } = k, j = Math.min(n - 1, Math.max(1, n >> 1)), full = Math.max(0, Math.min(1, m.e / m.cap)), [x, y] = o.seg(j, 0.5);
  oval(c, x, y, o.r * (1.15 + full * 0.35), o.r * (0.85 + full * 0.35), PA[j], T.base, T.edge, T.lw); oval(c, x, y, o.r * (0.35 + full * 0.55), o.r * (0.22 + full * 0.45), PA[j], '#a8323c', '#5e1520', T.lw * 0.7);
};
BACKS[7] = (k, T, o) => { const { c, n, PA } = k, j = Math.min(n - 1, 1), [x, y] = o.seg(j, 0.3); oval(c, x, y, o.r * 1.05, o.r * 0.9, PA[j], T.base, T.edge, T.lw); };
BACKS[8] = (k, T, o) => {                                                     // snail: the shell rides high, banded in a spiral
  const { c, m, n } = k, j = Math.min(n - 1, 1), [x, y] = o.seg(j, 0.95), R = o.r * 1.3;
  oval(c, x, y, R, R, 0, T.deep, T.dark, o.r * 0.2); if (!k.detail) return;
  c.strokeStyle = T.trim; c.lineWidth = o.r * 0.17; c.lineCap = 'round'; c.beginPath(); for (let q = 0; q <= 26; q++) { const u = q / 26, g = o.side * u * 11 + m.h, d = R * 0.85 * (1 - u * 0.9); q ? c.lineTo(x + Math.cos(g) * d, y + Math.sin(g) * d) : c.moveTo(x + Math.cos(g) * d, y + Math.sin(g) * d); } c.stroke();
};
BACKS[9] = (k, T, o) => {                                                     // beetle: a high domed wing case with a shine on it
  const { c, m, n } = k, j = Math.min(n - 1, 3), a = o.seg(0, 0.35), top = o.seg(Math.min(n - 1, 1), 2.15), end = o.seg(j, -0.05), low = o.seg(Math.min(n - 1, 1), -0.1);
  c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(top[0], top[1], end[0] - o.ch * o.r * 0.5, end[1] - o.sw * o.r * 0.5); c.quadraticCurveTo(low[0], low[1], a[0], a[1]); c.fillStyle = T.base; c.fill(); c.strokeStyle = T.edge; c.lineWidth = T.lw; c.stroke();
  if (!k.detail) return;
  const g = o.seg(Math.min(n - 1, 1), 1.45); c.strokeStyle = 'rgba(255,240,214,0.35)'; c.lineWidth = o.r * 0.16; c.lineCap = 'round'; c.beginPath(); c.moveTo((a[0] + g[0]) / 2, (a[1] + g[1]) / 2); c.quadraticCurveTo(g[0], g[1], (g[0] + end[0]) / 2, (g[1] + end[1]) / 2); c.stroke();
  if (m.pat === 1 || m.pat === 2) for (const [i, u] of [[0, 0.85], [1, 0.7], [2, 0.8]]) { if (i >= n) continue; const [x, y] = o.seg(i, u); oval(c, x, y, o.r * 0.18, o.r * 0.18, 0, m.pat === 1 ? '#1d171c' : T.trim); }
};
BACKS[10] = (k, T, o) => { const { c, m } = k, [x, y] = o.P(-1.45, 0.45), a = Math.atan2(o.sw, o.ch); oval(c, x, y, o.r * 1.35, o.r * 1.1, a, T.base, T.edge, T.lw); if (k.detail && m.pat) { for (const f of [-1.1, -1.65]) { const [px, py] = o.P(f, 0.8); oval(c, px, py, o.r * 0.24, o.r * 0.18, a, m.pat === 1 ? T.pale : T.trim); } } };
BACKS[11] = (k, T, o) => {                                                    // the winged one: petals standing on its back, beating
  const { c, m, n, pal, sh, t } = k, j = Math.min(n - 1, 1), [x, y] = o.seg(j, 0.4), flap = Math.sin(t * 9 + m.id) * (m.wet ? 0.12 : 0.25), base = Math.atan2(o.uy, o.ux);
  for (const [off, len] of [[-0.55, 1.9], [0.35, 2.2]]) { const a = base + (off + flap) * o.side; oval(c, x + Math.cos(a) * o.r * len * 0.55, y + Math.sin(a) * o.r * len * 0.55, o.r * len * 0.58, o.r * 0.52, a, pal(m.hue, sh + 12, 0.75), T.edge, T.lw * 0.7);
    if (m.pat) oval(c, x + Math.cos(a) * o.r * len * 0.8, y + Math.sin(a) * o.r * len * 0.8, o.r * 0.2, o.r * 0.2, 0, m.pat === 1 ? T.pale : T.trim); }
};

function head(k, T, role, o) {
  const { c, m, n, pal, sh, t } = k, { P, r, ux, uy, ch, sw } = o, a = Math.atan2(sw, ch), young = m.age < m.matureAge * 0.7;
  const s = m.style % 12, hr = r * (young ? 1 : 0.95), [x, y] = P(0.2, 0.12);
  const biting = (m.actK === 2 || m.actK === 3) && t - m.actT < 0.5, eating = m.actK === 1 && t - m.actT < 0.9, open = biting ? 0.9 : eating ? 0.25 + Math.abs(Math.sin(t * 14)) * 0.4 : role === HUNTER ? 0.3 : 0.1;
  // the working arm, out in front and low, with whatever that kind grew on the end of it
  if (m.arms > 0) {
    const reach = 1.5 + (m.armLen || 0.5) * 0.7 + (biting ? 0.5 : 0), hip = P(0.35, -0.45), knee = P(0.9, -1.15), tip = P(reach, -0.75 + (eating ? Math.sin(t * 14) * 0.2 : 0));
    limb(c, hip, knee, tip, Math.max(1.3, r * 0.34), T.base, T.edge);
    c.fillStyle = T.trimDark; c.strokeStyle = T.trimDark; c.lineWidth = r * 0.16; c.lineCap = 'round'; c.beginPath();
    if (m.tool === 2) { c.arc(tip[0], tip[1], r * 0.38, 0, TAU); c.fill(); }
    else if (m.tool === 4) { c.ellipse(tip[0], tip[1], r * 0.5, r * 0.28, a + 0.6 * o.side, 0, TAU); c.fill(); }
    else { const fingers = m.tool === 5 ? [0.5, 0.05, -0.4] : m.tool === 1 ? [0] : [0.45, -0.45], len = m.tool === 1 ? 1.1 : 0.55;
      for (const f of fingers) { const [ex, ey] = P(reach + len, -0.75 + f); c.moveTo(tip[0], tip[1]); const [qx, qy] = P(reach + len * 0.6, -0.75 + f * 1.1); c.quadraticCurveTo(qx, qy, ex, ey); } c.stroke(); }
  }
  oval(c, x, y, hr * 0.95, hr * 0.9, a, s === 0 || s === 11 ? pal(m.hue, sh + 8) : T.base, T.edge, T.lw);
  if (s === 7) { const q = P(1.7, -0.1), e = P(2.4, -0.55); c.strokeStyle = T.deep; c.lineWidth = r * 0.3; c.lineCap = 'round'; c.beginPath(); c.moveTo(...P(0.8, -0.05)); c.quadraticCurveTo(q[0], q[1], e[0], e[1]); c.stroke(); }
  // antennae sweep forward and up
  if (k.detail) {
    const sway = Math.sin(m.ph * 0.8 + m.id) * 0.25, long = s === 5 || s === 1 ? 1.5 : 1;
    c.strokeStyle = T.dark; c.lineWidth = Math.max(0.5, r * 0.11); c.lineCap = 'round'; c.beginPath();
    for (const q of [0, 1]) { const from = P(0.55, 0.7), mid = P(1.1 * long - q * 0.35, 1.9 + sway), end = P(2.0 * long - q * 0.6, 1.5 - q * 0.2 + sway * (q ? -1 : 1)); c.moveTo(from[0], from[1]); c.quadraticCurveTo(mid[0], mid[1], end[0], end[1]); }
    c.stroke();
  }
  // jaws at the front, under the eye
  const jaw = role === LEAF ? 0.28 : role === HUNTER ? 0.7 : 0.45;
  c.strokeStyle = role === HUNTER ? '#e9e1cc' : T.trimDark; c.lineWidth = Math.max(0.7, r * (role === HUNTER ? 0.2 : 0.18)); c.lineCap = 'round'; c.beginPath();
  for (const s2 of [1, -1]) { const root = P(0.9, -0.3 + s2 * 0.1), bend = P(1.05 + jaw * 0.6, -0.3 + s2 * (0.2 + open * 0.55)), end = P(1.05 + jaw, -0.35 + s2 * open * 0.4); c.moveTo(root[0], root[1]); c.quadraticCurveTo(bend[0], bend[1], end[0], end[1]); }
  c.stroke();
  // the one eye on our side of the head: looks where it is aiming
  const [ex, ey] = P(0.5, 0.38), er = r * (role === LEAF ? 0.42 : role === HUNTER ? 0.34 : 0.38) * (young ? 1.15 : 1);
  let gx = ch, gy = sw; if (m.aimK > 0 && t - m.aimT < 1.2) { const dx = m.aimX - m.x, dy = m.aimY - m.y, d = Math.hypot(dx, dy) || 1; gx = dx / d; gy = dy / d; }
  const blink = Math.sin(t * 0.9 + m.id * 3) > 0.985;
  oval(c, ex, ey, er, blink ? er * 0.12 : er, a, role === HUNTER ? '#ffb02e' : '#f6f1e2', '#150a0f', Math.max(0.5, r * 0.09));
  if (!blink) { oval(c, ex + gx * er * 0.35, ey + gy * er * 0.35, er * (role === HUNTER ? 0.2 : 0.5), er * (role === HUNTER ? 0.62 : 0.5), a, '#140c10');
    if (k.fine) oval(c, ex + gx * er * 0.35 - er * 0.2, ey + gy * er * 0.35 - er * 0.2, er * 0.16, er * 0.16, 0, 'rgba(255,255,255,0.9)'); }
  if (role === HUNTER || m.hurt > 0) { const b0 = P(0.15, 0.95), b1 = P(0.95, role === HUNTER ? 0.62 : 0.9); c.strokeStyle = '#150a0f'; c.lineWidth = Math.max(0.8, r * 0.18); c.beginPath(); c.moveTo(b0[0], b0[1]); c.lineTo(b1[0], b1[1]); c.stroke(); }     // a hunter's scowl
}

// A crowd seen from a distance: the same creature in profile, in a handful of strokes. A few hundred of these cost a phone very little.
export function drawDistant(c, m, body, dark) {
  const ch = Math.cos(m.h), sw = Math.sin(m.h), lean = (m.gx || 0) * sw - (m.gx || m.gy ? m.gy || 0 : 1) * ch;
  if (Math.abs(lean) > 0.25 || !m.fside) m.fside = lean > 0 ? 1 : -1;
  const ux = -sw * m.fside, uy = ch * m.fside, r = m.r, a = Math.atan2(sw, ch), len = Math.min(r * 3.6, Math.max(r * 2, r * 0.6 * m.lenF * (m.segs - 1)));
  const step = Math.sin((m.x + m.y) / (r * 0.7) + m.id) * r * 0.45;
  c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = dark; c.lineWidth = Math.max(1, r * 0.4); c.beginPath();
  for (let q = 0; q < 3; q++) {                                  // three jointed legs, feet stepping
    const back = r * 0.2 + len * q * 0.38, hx = m.x - ch * back, hy = m.y - sw * back, f = (q % 2 ? -step : step) + (1 - q) * r * 0.7;
    c.moveTo(hx, hy); c.lineTo(hx + ch * f * 0.3 - ux * r * 0.75, hy + sw * f * 0.3 - uy * r * 0.75); c.lineTo(hx + ch * f - ux * r * 1.75, hy + sw * f - uy * r * 1.75);
  }
  c.moveTo(m.x + ch * r * 0.5 + ux * r * 0.5, m.y + sw * r * 0.5 + uy * r * 0.5); c.lineTo(m.x + ch * r * 1.7 + ux * r * 1.6, m.y + sw * r * 1.7 + uy * r * 1.6);       // a feeler
  c.stroke();
  // tail end, middle, head: three parts with a waist between, so it reads as a bug
  const bx = m.x - ch * len, by = m.y - sw * len, tx = m.x - ch * r * 0.95, ty = m.y - sw * r * 0.95;
  c.fillStyle = body; c.lineWidth = Math.max(0.8, r * 0.2); c.beginPath();
  c.ellipse(bx, by, Math.max(r * 0.8, len * 0.42), r * 0.8, a, 0, TAU); c.moveTo(tx + r * 0.55, ty); c.arc(tx, ty, r * 0.55, 0, TAU); c.moveTo(m.x + r * 0.85, m.y); c.arc(m.x, m.y, r * 0.85, 0, TAU);
  c.fill(); c.stroke();
  const ex = m.x + ch * r * 0.4 + ux * r * 0.25, ey = m.y + sw * r * 0.4 + uy * r * 0.25;
  c.fillStyle = '#f6f1e2'; c.beginPath(); c.arc(ex, ey, r * 0.38, 0, TAU); c.fill();
  c.fillStyle = '#140c10'; c.beginPath(); c.arc(ex + ch * r * 0.12, ey + sw * r * 0.12, r * 0.2, 0, TAU); c.fill();
}
