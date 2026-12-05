// Body plans: what each kind of creature looks like. Drawing only, nothing here changes how anything lives.
// ui.js lays out the spine (PX, PY, PR, PA: head first, PA pointing tailward) and hands it over in a small kit:
//   { c: canvas, m: creature, n: segments, PX, PY, PA, PR, pal, sh: shade, t: clock, detail, fine, hairy }
// To add or change a body, edit its entry in PLANS: the outline (wide, nose, tip) and draw().
// On top of the plan, what a creature eats decides how it looks (dietRole), so anyone can tell who is who.
const LX = -0.58, LY = -0.81;                    // one light, from the upper left: the far side of a body is a step darker
const AX = new Float32Array(12), AY = new Float32Array(12), BX = new Float32Array(12), BY = new Float32Array(12);

// how it looks follows how it makes a living, on the same lines as the titles in the creature panel: Sunbathers and
// Vegan Hippies are cute, Buffet Regulars look shrewd, Grill Masters are frightening and Hostile CEOs worse
export const LEAF = 0, MIXED = 1, HUNTER = 2, LEECH = 3, THIEF = 4;
export const tierOf = m => m.tier !== undefined ? m.tier : m.photo > 0.5 ? 0 : m.diet > 0.85 && m.r > 7 ? 4 : m.diet > 0.6 ? 3 : m.diet > 0.25 ? 2 : 1;
export const dietRole = m => { if (m.para) return LEECH; if (m.brood) return THIEF; const t = tierOf(m); return t >= 3 ? HUNTER : t === 2 ? MIXED : LEAF; };

// ---------- helpers ----------
function tones(k) {
  const { m, pal, sh } = k, role = dietRole(m);
  if (role === HUNTER) return {                      // dark hide, blood trim, bone
    base: pal(m.hue, sh + 2), deep: pal(m.hue, sh - 8), dark: pal(m.hue, sh - 22), lite: pal(m.hue, sh + 12),
    trim: '#a82c25', trimDark: '#3c0b0d', pale: '#d9cbaa', edge: '#150a0f', lw: Math.max(0.7, m.r * (0.15 + m.armor * 0.1)),
  };
  return {
    base: pal(m.hue, sh + 3), deep: pal(m.hue, sh - 8), dark: pal(m.hue, sh - 25), lite: pal(m.hue, sh + 17),
    trim: pal(m.accent, sh + 7), trimDark: pal(m.accent, sh - 17), pale: pal(m.accent, 26),
    edge: m.armor > 0.4 ? pal(m.hue, sh - 32) : pal(m.hue, sh - 25), lw: Math.max(0.6, m.r * (m.armor > 0.4 ? 0.13 + m.armor * 0.12 : 0.12)),
  };
}
function ink(c, fill, edge, lw) { c.fillStyle = fill; c.fill(); if (edge) { c.strokeStyle = edge; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); } }
const dot = (c, x, y, r) => { c.moveTo(x + r, y); c.arc(x, y, r, 0, 7); };
// a point beside spine segment i: f forward and l sideways, both in that segment's thickness
const at = (k, i, f, l) => { const a = k.PA[i], R = k.PR[i]; return [k.PX[i] - Math.cos(a) * f * R + Math.sin(a) * l * R, k.PY[i] - Math.sin(a) * f * R - Math.cos(a) * l * R]; };
// a point in the head's own frame, in head radii
const hd = (m, f, l) => { const ch = Math.cos(m.h), sh = Math.sin(m.h); return [m.x + ch * f * m.r - sh * l * m.r, m.y + sh * f * m.r + ch * l * m.r]; };
// pen in a given frame: M(f,l), L(f,l), Q(cf,cl,f,l)
const pen = (c, P) => ({
  M: (f, l) => { const p = P(f, l); c.moveTo(p[0], p[1]); }, L: (f, l) => { const p = P(f, l); c.lineTo(p[0], p[1]); },
  Q: (a, b, f, l) => { const q = P(a, b), p = P(f, l); c.quadraticCurveTo(q[0], q[1], p[0], p[1]); },
});
// one smooth outline round the whole spine: wide(t) sets the half width, nose and tip how far each end reaches
function outline(k, wide, nose, tip) {
  const { c, n, PX, PY, PA, PR } = k, z = n - 1;
  for (let i = 0; i < n; i++) { const h = PR[i] * wide(z ? i / z : 0), nx = -Math.sin(PA[i]) * h, ny = Math.cos(PA[i]) * h; AX[i] = PX[i] + nx; AY[i] = PY[i] + ny; BX[i] = PX[i] - nx; BY[i] = PY[i] - ny; }
  c.beginPath(); c.moveTo(AX[0], AY[0]);
  for (let i = 1; i < n; i++) c.quadraticCurveTo(AX[i - 1], AY[i - 1], (AX[i - 1] + AX[i]) / 2, (AY[i - 1] + AY[i]) / 2);
  c.lineTo(AX[z], AY[z]);
  const ex = Math.cos(PA[z]) * PR[z] * tip, ey = Math.sin(PA[z]) * PR[z] * tip, tx = PX[z] + ex, ty = PY[z] + ey;
  c.quadraticCurveTo(AX[z] + ex * 0.6, AY[z] + ey * 0.6, tx, ty); c.quadraticCurveTo(BX[z] + ex * 0.6, BY[z] + ey * 0.6, BX[z], BY[z]);
  for (let i = z; i > 0; i--) c.quadraticCurveTo(BX[i], BY[i], (BX[i] + BX[i - 1]) / 2, (BY[i] + BY[i - 1]) / 2);
  c.lineTo(BX[0], BY[0]);
  const fx = -Math.cos(PA[0]) * PR[0] * nose, fy = -Math.sin(PA[0]) * PR[0] * nose;
  c.bezierCurveTo(BX[0] + fx, BY[0] + fy, AX[0] + fx, AY[0] + fy, AX[0], AY[0]); c.closePath();
}
// flat shading: the half of the outline that faces away from the light (call right after outline)
function shadeSide(k, alpha = 0.17) {
  const { c, n, PX, PY, PA } = k, away = -Math.sin(PA[0]) * LX + Math.cos(PA[0]) * LY < 0, X = away ? AX : BX, Y = away ? AY : BY;
  c.beginPath(); c.moveTo(PX[0], PY[0]); for (let i = 1; i < n; i++) c.lineTo(PX[i], PY[i]); for (let i = n - 1; i >= 0; i--) c.lineTo(X[i], Y[i]); c.closePath();
  c.fillStyle = `rgba(10,6,16,${alpha})`; c.fill();
}
function spine(k, col, lw) { const { c, n, PX, PY } = k; c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(PX[0], PY[0]); for (let i = 1; i < n; i++) c.lineTo(PX[i], PY[i]); c.stroke(); }
function freckles(k, col, size, spread, from = 1, to = k.n) { const { c } = k; c.fillStyle = col; c.beginPath(); for (let i = from; i < to; i++) for (const s of [1, -1]) { const p = at(k, i, s * 0.18, s * spread); dot(c, p[0], p[1], k.PR[i] * size); } c.fill(); }
function bars(k, col, reach, thick, from = 1, step = 2) { const { c, n } = k; c.strokeStyle = col; c.lineCap = 'round'; for (let i = from; i < n; i += step) { const a = at(k, i, -0.15, reach), q = at(k, i, 0.2, 0), b = at(k, i, -0.15, -reach); c.lineWidth = Math.max(0.6, k.PR[i] * thick); c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(q[0], q[1], b[0], b[1]); c.stroke(); } }
const oval = (c, x, y, rx, ry, a) => { c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, 7); };

// ---------- the plans ----------
const PLANS = [];

// 0: caterpillar. A string of round beads.
PLANS[0] = {
  wide: () => 1.04, nose: 1.25, tip: 1.05,
  draw(k, T) {
    const { c, m, n, PX, PY, PR, pal, sh } = k, other = pal(m.hue, sh - 9);
    for (let i = n - 1; i >= 0; i--) {
      const odd = m.pat === 2 ? i & 1 : m.pat === 3 ? i % 3 === 2 : false;
      c.beginPath(); c.arc(PX[i], PY[i], PR[i] * (i ? 1.02 : 1.14), 0, 7);
      ink(c, odd ? T.trim : (m.pat < 2 && i & 1 ? other : T.base), T.edge, T.lw);
      if (k.detail && i) { c.fillStyle = m.pat === 1 ? T.pale : 'rgba(10,6,16,0.2)'; c.beginPath(); dot(c, PX[i], PY[i], PR[i] * (m.pat === 1 ? 0.34 : 0.26)); c.fill(); }
    }
  },
};

// 1: minnow. A little fish with side fins and a forked tail.
PLANS[1] = {
  wide: t => t < 0.28 ? 0.9 + t * 0.85 : 1.14 - (t - 0.28) * 1.12, nose: 1.75, tip: 0.5, ownTail: true,
  draw(k, T) {
    const { c, m, n, PX, PY, PA, PR } = k, z = n - 1, sw = Math.sin(m.ph * 1.2) * 0.28, back = PA[z] + sw, len = m.r * (1.05 + m.fin * 0.9);
    const out = (a, d) => [PX[z] + Math.cos(a) * d, PY[z] + Math.sin(a) * d], u = out(back + 0.68, len), v = out(back - 0.68, len), notch = out(back, len * 0.48);
    c.beginPath(); c.moveTo(PX[z], PY[z]); c.lineTo(u[0], u[1]); c.quadraticCurveTo(notch[0], notch[1], notch[0], notch[1]); c.lineTo(v[0], v[1]); c.closePath(); ink(c, T.trim, T.trimDark, T.lw * 0.8);
    const j = Math.min(z, 1), flap = Math.sin(m.ph * 1.6 + m.id) * 0.18;
    for (const s of [1, -1]) { const a = at(k, j, 0.45, s * 0.8), b = at(k, j, -0.95 - flap, s * (2.0 - flap)), d = at(k, j, -0.75, s * 0.7), q = at(k, j, 0.25, s * 1.85); c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(q[0], q[1], b[0], b[1]); c.lineTo(d[0], d[1]); c.closePath(); ink(c, T.trim, T.trimDark, T.lw * 0.8); }
    outline(k, this.wide, this.nose, this.tip); ink(c, T.base, T.edge, T.lw);
    shadeSide(k);
    if (!k.detail) return;
    if (m.pat === 0) { spine(k, T.lite, Math.max(0.8, m.r * 0.5)); spine(k, T.trim, Math.max(0.4, m.r * 0.16)); }
    else if (m.pat === 1) freckles(k, T.pale, 0.2, 0.46);
    else if (m.pat === 2) bars(k, T.trimDark, 0.82, 0.4);
    else for (const i of [1, 3, 5]) if (i < n) { oval(c, PX[i], PY[i], PR[i] * 0.7, PR[i] * 0.62, PA[i]); ink(c, T.trim); }
    const a = hd(m, -0.05, 0.78), q = hd(m, -0.42, 0), b = hd(m, -0.05, -0.78); c.strokeStyle = T.dark; c.lineWidth = Math.max(0.4, m.r * 0.09); c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(q[0], q[1], b[0], b[1]); c.stroke();
  },
};

// 2: trilobite. A half-moon shield and a stack of swept plates.
PLANS[2] = {
  wide: t => 1.25 - t * 0.3, nose: 1.2, tip: 1.1,
  draw(k, T) {
    const { c, m, n, PX, PY, PR, PA } = k, z = n - 1;
    { const a = at(k, z, -0.2, 0.34), b = at(k, z, -1.9, 0), d = at(k, z, -0.2, -0.34); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(d[0], d[1]); c.closePath(); ink(c, T.deep, T.edge, T.lw * 0.8); }
    for (let i = z; i > 0; i--) {
      const W = 1.3 - (i / z) * 0.28, q = pen(c, (f, l) => at(k, i, f, l));
      c.beginPath(); q.M(0.6, 0); q.Q(0.55, W * 0.85, 0.05, W); q.L(-0.85, W * 0.96); q.Q(-0.2, W * 0.55, -0.35, 0); q.Q(-0.2, -W * 0.55, -0.85, -W * 0.96); q.L(0.05, -W); q.Q(0.55, -W * 0.85, 0.6, 0);
      ink(c, m.pat === 3 && i % 3 === 2 ? T.trim : i & 1 ? T.deep : T.base, T.edge, T.lw * 0.85);
      if (k.detail) { oval(c, PX[i], PY[i], PR[i] * 0.34, PR[i] * 0.42, PA[i]); ink(c, m.pat === 2 && i & 1 ? T.trim : T.lite); if (m.pat === 1) freckles(k, T.pale, 0.15, 0.82, i, i + 1); }
    }
    const q = pen(c, (f, l) => hd(m, f, l));
    c.beginPath(); q.M(1.18, 0); q.Q(1.12, 1.22, 0.1, 1.42); q.Q(-0.42, 1.52, -1.15, 1.36); q.Q(-0.35, 0.95, -0.42, 0); q.Q(-0.35, -0.95, -1.15, -1.36); q.Q(-0.42, -1.52, 0.1, -1.42); q.Q(1.12, -1.22, 1.18, 0); ink(c, T.base, T.edge, T.lw);
    if (k.detail) { const p = hd(m, 0.1, 0); oval(c, p[0], p[1], m.r * 0.72, m.r * 0.46, m.h); ink(c, T.lite); }
  },
};

// 3: clear microbe. A membrane full of little colored organs.
PLANS[3] = {
  wide: t => 1.16 - t * 0.12, nose: 1.3, tip: 1.15,
  draw(k, T) {
    const { c, m, n, PX, PY, PR, pal, sh, t } = k;
    outline(k, this.wide, this.nose, this.tip); ink(c, pal(m.hue, sh + 8, 0.32), pal(m.hue, sh + 20), Math.max(0.8, m.r * 0.2));
    const j = Math.min(n - 1, 1);
    c.beginPath(); c.arc(PX[j], PY[j], PR[j] * 0.56, 0, 7); ink(c, T.trim, T.trimDark, T.lw * 0.8);
    c.fillStyle = T.trimDark; c.beginPath(); dot(c, PX[j] + PR[j] * 0.12, PY[j] - PR[j] * 0.1, PR[j] * 0.22); c.fill();
    if (!k.fine) return;
    const blob = [pal(m.accent + 0.33, 12, 0.9), T.pale, pal(m.hue + 0.5, 6, 0.85)];
    for (let i = 2; i < n; i++) for (let q = 0; q < 2; q++) { const p = at(k, i, ((m.id + i * 3 + q) % 5) / 10 - 0.2, (q ? -1 : 1) * (0.22 + ((m.id + i) % 3) * 0.14) + Math.sin(t * 1.4 + i + q * 2) * 0.05); c.fillStyle = blob[(m.id + i + q * 2) % 3]; c.beginPath(); dot(c, p[0], p[1], PR[i] * (0.18 + ((i + q + m.id) % 3) * 0.07)); c.fill(); }
    if (m.pat === 2) bars(k, pal(m.hue, sh + 22, 0.55), 0.95, 0.12, 1, 1);
    else if (m.pat === 1) freckles(k, T.pale, 0.1, 0.72);
    else if (m.pat === 3) spine(k, pal(m.accent, 8, 0.55), Math.max(0.5, m.r * 0.18));
  },
};

// 4: arrowback. Pointed plates stacked like a fir branch.
PLANS[4] = {
  wide: t => 1.0 - t * 0.35, nose: 1.5, tip: 1.2,
  draw(k, T) {
    const { c, m, n } = k, z = n - 1;
    for (let i = z; i >= 0; i--) {
      const head = !i, P = head ? (f, l) => hd(m, f, l) : (f, l) => at(k, i, f, l), q = pen(c, P), W = head ? 1.22 : 1.24 - (i / z) * 0.2, nose = head ? 1.55 : 1.0;
      c.beginPath(); q.M(nose, 0); q.Q(0.5, W * 0.62, -0.68, W); q.Q(-0.28, W * 0.34, -0.3, 0); q.Q(-0.28, -W * 0.34, -0.68, -W); q.Q(0.5, -W * 0.62, nose, 0);
      const odd = m.pat === 2 ? i & 1 : m.pat === 3 ? i >= z - 1 : false;
      ink(c, odd ? T.trim : head || !(i & 1) || m.pat > 1 ? T.base : T.deep, T.edge, T.lw * 0.9);
      if (k.detail && !head) {
        const a = P(0.72, 0), b = P(-0.12, 0);
        if (m.pat === 1) { const p = P(0.12, 0); c.fillStyle = T.pale; c.beginPath(); dot(c, p[0], p[1], k.PR[i] * 0.24); c.fill(); }
        else { c.strokeStyle = odd ? T.trimDark : T.lite; c.lineWidth = Math.max(0.4, k.PR[i] * 0.14); c.lineCap = 'round'; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
      }
    }
  },
};

// 5: leaf glider. Broad, flat and veined, with a pointed tip.
PLANS[5] = {
  wide: t => 0.78 + Math.sin(Math.min(1, t * 1.15) * Math.PI) * 0.82 - t * 0.3, nose: 1.6, tip: 2.6, ownTail: true,
  draw(k, T) {
    const { c, m, n, PX, PY, PA, PR } = k, z = n - 1;
    { const a = Math.cos(PA[z]), b = Math.sin(PA[z]); c.strokeStyle = T.dark; c.lineWidth = Math.max(0.6, m.r * 0.18); c.lineCap = 'round'; c.beginPath(); c.moveTo(PX[z] + a * PR[z] * 1.8, PY[z] + b * PR[z] * 1.8); c.quadraticCurveTo(PX[z] + a * PR[z] * 3, PY[z] + b * PR[z] * 3, PX[z] + a * PR[z] * 3.3 - b * m.r * 0.5, PY[z] + b * PR[z] * 3.3 + a * m.r * 0.5); c.stroke(); }
    outline(k, this.wide, this.nose, this.tip); ink(c, T.base, m.pat === 0 ? T.trim : T.edge, m.pat === 0 ? Math.max(0.8, m.r * 0.22) : T.lw);
    if (m.pat === 3) { shadeSide(k, 0); c.fillStyle = T.trim; c.fill(); } else shadeSide(k, 0.14);
    if (!k.detail) return;
    spine(k, T.lite, Math.max(0.5, m.r * 0.15));
    c.strokeStyle = m.pat === 2 ? T.trimDark : T.lite; c.lineWidth = Math.max(0.35, m.r * (m.pat === 2 ? 0.2 : 0.09)); c.lineCap = 'round'; c.beginPath();
    for (let i = 1; i < n; i++) for (const s of [1, -1]) { const w = this.wide(i / z) * 0.82, b = at(k, i, -0.45, s * w), q = at(k, i, 0.25, s * w * 0.45); c.moveTo(PX[i - 1], PY[i - 1]); c.quadraticCurveTo(q[0], q[1], b[0], b[1]); }
    c.stroke();
    if (m.pat === 1) freckles(k, T.pale, 0.17, 0.78);
  },
};

// 6: freeloader. A round drinking sack with hooks; the red inside shows how full it is.
PLANS[6] = {
  wide: () => 1.1, nose: 1.2, tip: 1.2, ownTail: true,
  draw(k, T) {
    const { c, m, n, PX, PY, PA, PR, pal, sh } = k, j = Math.min(n - 1, Math.max(1, n >> 1)), full = Math.max(0, Math.min(1, m.e / m.cap));
    if (k.hairy) { c.strokeStyle = T.dark; c.lineWidth = Math.max(0.5, m.r * 0.2); c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < Math.min(3, n); i++) for (const s of [1, -1]) { const a = at(k, i, 0, s * 0.8), q = at(k, i, 0.1, s * 1.7), b = at(k, i, 0.65, s * 1.75); c.moveTo(a[0], a[1]); c.quadraticCurveTo(q[0], q[1], b[0], b[1]); } c.stroke(); }
    outline(k, () => 0.78, 1.1, 0.9); ink(c, T.deep, T.edge, T.lw);
    oval(c, PX[j], PY[j], m.r * (1.2 + full * 0.25), m.r * (1.05 + full * 0.25), PA[j]); ink(c, pal(m.hue, sh + 1), T.edge, T.lw);
    oval(c, PX[j], PY[j], m.r * (0.4 + full * 0.55), m.r * (0.34 + full * 0.48), PA[j]); ink(c, '#a8323c', '#5e1520', T.lw * 0.7);
    const s = hd(m, 0.55, 0); c.beginPath(); c.arc(s[0], s[1], m.r * 0.82, 0, 7); ink(c, T.base, T.edge, T.lw);            // its face and sucker go here
  },
};

// 7: porch pirate. A masked egg thief with a ringed tail, a long snout and a pouch.
PLANS[7] = {
  wide: () => 0.84, nose: 1.15, tip: 1.1, ownTail: true,
  draw(k, T) {
    const { c, m, n, PX, PY, PA, PR, pal } = k, j = Math.min(n - 1, 1);
    for (let i = n - 1; i > j; i--) { c.beginPath(); c.arc(PX[i], PY[i], PR[i] * 0.74, 0, 7); ink(c, i & 1 ? '#2b2428' : T.lite, T.edge, T.lw * 0.8); }
    oval(c, PX[j], PY[j], PR[j] * 1.22, PR[j] * 1.12, PA[j]); ink(c, T.base, T.edge, T.lw);
    if (k.detail) { c.fillStyle = '#efe6cf'; for (let q = 0; q < 3; q++) { const a = PA[j] + q * 2.1; oval(c, PX[j] + Math.cos(a) * PR[j] * 0.42, PY[j] + Math.sin(a) * PR[j] * 0.42, PR[j] * 0.34, PR[j] * 0.26, a); c.fill(); } }
    const sway = Math.sin(m.ph * 0.9 + m.id) * 0.2, tip = hd(m, 2.1, sway), q = pen(c, (f, l) => hd(m, f, l));
    c.beginPath(); q.M(2.1, sway); q.Q(1.1, 0.35, 0.75, 0.82); q.Q(-0.55, 1.15, -0.6, 0); q.Q(-0.55, -1.15, 0.75, -0.82); q.Q(1.1, -0.35, 2.1, sway); ink(c, T.base, T.edge, T.lw);
    c.fillStyle = '#e6bfb0'; c.beginPath(); dot(c, tip[0], tip[1], Math.max(0.6, m.r * 0.18)); c.fill();
  },
};

// 8: shell snail. A soft foot under a striped spiral house.
PLANS[8] = {
  wide: t => 0.98 - t * 0.3, nose: 1.4, tip: 1.3,
  draw(k, T) {
    const { c, m, n, PX, PY, PA } = k;
    outline(k, this.wide, this.nose, this.tip); ink(c, T.base, T.edge, T.lw);
    const j = Math.min(n - 1, 1), x = PX[j], y = PY[j], R = m.r * 1.34, a = PA[j];
    c.beginPath(); c.arc(x, y, R, 0, 7); ink(c, T.trim, T.trimDark, Math.max(0.8, m.r * 0.2));
    if (m.pat === 3) { c.beginPath(); c.arc(x, y, R * 0.92, a - 1.2, a + 1.2); c.closePath(); ink(c, T.pale); }
    // the spiral, one stroke winding in
    c.strokeStyle = T.trimDark; c.lineWidth = Math.max(0.5, m.r * 0.15); c.lineCap = 'round'; c.beginPath();
    for (let q = 0; q <= 26; q++) { const u = q / 26, g = a + 2.4 + u * 11.2, d = R * 0.86 * (1 - u * 0.9), px = x + Math.cos(g) * d, py = y + Math.sin(g) * d; q ? c.lineTo(px, py) : c.moveTo(px, py); }
    c.stroke();
    if (!k.detail) return;
    if (m.pat === 2) { c.lineWidth = Math.max(0.35, m.r * 0.08); c.beginPath(); for (let q = 0; q < 9; q++) { const g = a + q * 0.698; c.moveTo(x + Math.cos(g) * R * 0.66, y + Math.sin(g) * R * 0.66); c.lineTo(x + Math.cos(g) * R * 0.97, y + Math.sin(g) * R * 0.97); } c.stroke(); }
    else if (m.pat === 1) { c.fillStyle = T.pale; c.beginPath(); for (let q = 0; q < 7; q++) { const g = a + q * 0.9; dot(c, x + Math.cos(g) * R * 0.76, y + Math.sin(g) * R * 0.76, m.r * 0.14); } c.fill(); }
  },
};

// 9: beetle. Two bright wing cases over a dark body.
PLANS[9] = {
  wide: t => 0.82 - t * 0.2, nose: 1.2, tip: 1.2,
  draw(k, T) {
    const { c, m, n, PX, PY, PA } = k, j = Math.min(n - 1, 3);
    outline(k, this.wide, this.nose, this.tip); ink(c, T.dark, T.edge, T.lw);
    const mx = (PX[0] + PX[j]) / 2, my = (PY[0] + PY[j]) / 2, a = j ? Math.atan2(PY[0] - PY[j], PX[0] - PX[j]) : m.h, L = Math.hypot(PX[0] - PX[j], PY[0] - PY[j]) / 2 + m.r * 0.62, r = m.r;
    const cx = mx - Math.cos(a) * r * 0.42, cy = my - Math.sin(a) * r * 0.42, P = (u, v) => [cx + Math.cos(a) * u * L - Math.sin(a) * v * r, cy + Math.sin(a) * u * L + Math.cos(a) * v * r], q = pen(c, P);
    for (const s of [1, -1]) {
      c.beginPath(); q.M(0.74, s * 0.05); q.Q(0.82, s * 1.2, -0.05, s * 1.2); q.Q(-0.88, s * 1.12, -1.06, s * 0.08); q.L(0.74, s * 0.05); ink(c, T.base, T.edge, T.lw);
      if (!k.detail) continue;
      c.fillStyle = m.pat === 1 ? '#1d171c' : T.trim; c.beginPath();
      if (m.pat === 1) for (const [u, v, d] of [[0.3, 0.62, 0.22], [-0.2, 0.34, 0.17], [-0.52, 0.68, 0.19]]) { const p = P(u, s * v); dot(c, p[0], p[1], r * d); }
      else if (m.pat === 2) { q.M(0.5, s * 0.42); q.Q(0, s * 0.72, -0.75, s * 0.3); q.Q(0, s * 0.42, 0.5, s * 0.42); }
      else if (m.pat === 3) { q.M(-0.36, s * 0.1); q.Q(-0.28, s * 0.9, -0.46, s * 1.05); q.Q(-0.9, s * 0.8, -1.0, s * 0.1); }
      else { q.M(0.6, s * 0.08); q.Q(0.66, s * 0.9, 0.3, s * 1.08); q.Q(0.34, s * 0.55, 0.28, s * 0.08); }
      c.fill();
    }
    const h = hd(m, 0.42, 0); oval(c, h[0], h[1], r * 0.62, r * 0.86, m.h); ink(c, T.deep, T.edge, T.lw);
  },
};

// 10: jellyfish. A scalloped bell with a clover inside, trailing threads.
const bell = (c, x, y, R, a) => { c.beginPath(); for (let q = 0; q <= 10; q++) { const g = a + q * 0.628, px = x + Math.cos(g) * R, py = y + Math.sin(g) * R; if (!q) c.moveTo(px, py); else c.quadraticCurveTo(x + Math.cos(g - 0.314) * R * 1.2, y + Math.sin(g - 0.314) * R * 1.2, px, py); } c.closePath(); };
PLANS[10] = {
  ownTail: true,
  shadow(k) { bell(k.c, k.m.x, k.m.y, k.m.r * 1.5, k.m.h); },
  draw(k, T) {
    const { c, m, pal, sh } = k, r = m.r, back = m.h + Math.PI, R = r * 1.26 * (1 + 0.07 * Math.sin(m.ph * 1.5 + m.id)), len = r * (1.8 + m.segs * 0.34);
    c.strokeStyle = pal(m.hue, sh + 12, 0.8); c.lineWidth = Math.max(0.5, r * 0.17); c.lineCap = 'round';
    const ends = [];
    c.beginPath();
    for (let q = -2; q <= 2; q++) { if (!k.fine && q & 1) continue; const sx = m.x + Math.cos(back + q * 0.42) * R * 0.75, sy = m.y + Math.sin(back + q * 0.42) * R * 0.75, w = Math.sin(m.ph * 1.3 + q * 1.9) * r * 0.55, L = len * (1 - Math.abs(q) * 0.13), ex = sx + Math.cos(back) * L, ey = sy + Math.sin(back) * L;
      c.moveTo(sx, sy); c.bezierCurveTo(sx + Math.cos(back) * L * 0.35 - Math.sin(back) * w, sy + Math.sin(back) * L * 0.35 + Math.cos(back) * w, sx + Math.cos(back) * L * 0.7 + Math.sin(back) * w, sy + Math.sin(back) * L * 0.7 - Math.cos(back) * w, ex, ey); ends.push([ex, ey]); }
    c.stroke();
    if (k.detail) { c.fillStyle = T.trim; c.beginPath(); for (const [x, y] of ends) dot(c, x, y, r * 0.19); c.fill(); }
    bell(c, m.x, m.y, R, m.h); ink(c, pal(m.hue, sh + 6, 0.78), pal(m.hue, sh + 22), Math.max(0.6, r * 0.13));
    c.fillStyle = T.trim; for (let q = 0; q < 4; q++) { const g = m.h + 0.785 + q * 1.571; oval(c, m.x + Math.cos(g) * R * 0.46, m.y + Math.sin(g) * R * 0.46, R * 0.34, R * 0.2, g); c.fill(); }
    if (!k.detail) return;
    if (m.pat === 2) { c.strokeStyle = T.pale; c.lineWidth = Math.max(0.4, r * 0.1); c.beginPath(); c.arc(m.x, m.y, R * 0.78, 0, 7); c.stroke(); }
    else if (m.pat === 1) { c.fillStyle = T.pale; c.beginPath(); for (let q = 0; q < 8; q++) { const g = m.h + q * 0.785; dot(c, m.x + Math.cos(g) * R * 0.8, m.y + Math.sin(g) * R * 0.8, r * 0.11); } c.fill(); }
    else if (m.pat === 3) { c.fillStyle = T.pale; c.beginPath(); dot(c, m.x, m.y, R * 0.24); c.fill(); }
  },
};

// 11: manta ray. Broad wings that beat slowly, and a whip of a tail.
const wings = (c, m, flap, k = 1) => { const q = pen(c, (f, l) => hd(m, f * k, l * k)); c.beginPath(); q.M(1.15, 0); q.Q(1.0, 0.7, 0.45, 1.15); q.Q(0.05, 2.0, -0.75 - flap, 2.55 - flap); q.Q(-0.6, 1.2, -1.45, 0.5); q.Q(-1.75, 0.2, -1.8, 0); q.Q(-1.75, -0.2, -1.45, -0.5); q.Q(-0.6, -1.2, -0.75 - flap, -(2.55 - flap)); q.Q(0.05, -2.0, 0.45, -1.15); q.Q(1.0, -0.7, 1.15, 0); c.closePath(); };
const beat = m => Math.sin(m.ph * 0.9 + m.id) * 0.3;
PLANS[11] = {
  ownTail: true,
  shadow(k) { wings(k.c, k.m, beat(k.m), 1.14); },
  draw(k, T) {
    const { c, m, n, PX, PY, PA } = k, z = n - 1, r = m.r, flap = beat(m);
    c.strokeStyle = T.dark; c.lineWidth = Math.max(0.6, r * 0.24); c.lineCap = 'round'; c.beginPath(); c.moveTo(PX[0], PY[0]); for (let i = 1; i < n; i++) c.lineTo(PX[i], PY[i]); c.lineTo(PX[z] + Math.cos(PA[z] + Math.sin(m.ph) * 0.3) * r * 1.5, PY[z] + Math.sin(PA[z] + Math.sin(m.ph) * 0.3) * r * 1.5); c.stroke();
    const q = pen(c, (f, l) => hd(m, f, l));
    c.strokeStyle = T.deep; c.lineWidth = Math.max(0.7, r * 0.24); c.beginPath(); for (const s of [1, -1]) { q.M(0.8, s * 0.46); q.Q(1.55, s * 0.72, 1.68, s * 0.28); } c.stroke();       // the two front curls
    wings(c, m, flap); ink(c, T.base, T.edge, T.lw);
    c.fillStyle = T.trim; for (const s of [1, -1]) { c.beginPath(); q.M(-0.75 - flap, s * (2.55 - flap)); q.Q(-0.35, s * 2.0, 0.05, s * 1.72); q.Q(-0.38, s * 1.5, -0.7, s * 1.45); c.closePath(); c.fill(); }
    if (!k.detail) return;
    if (m.pat === 1) { c.fillStyle = T.pale; c.beginPath(); for (const s of [1, -1]) { const p = hd(m, -0.12, s * 0.95); dot(c, p[0], p[1], r * 0.3); const o = hd(m, -0.72, s * 0.62); dot(c, o[0], o[1], r * 0.17); } c.fill(); }
    else if (m.pat === 2) { c.strokeStyle = T.trimDark; c.lineWidth = Math.max(0.5, r * 0.17); c.beginPath(); for (const f of [-0.35, -0.95]) { q.M(f - 0.35, 1.0); q.Q(f + 0.4, 0, f - 0.35, -1.0); } c.stroke(); }
    else if (m.pat === 3) { c.beginPath(); q.M(0.15, 0); q.Q(-0.5, 0.75, -1.45, 0); q.Q(-0.5, -0.75, 0.15, 0); ink(c, T.trim); }
    else { c.strokeStyle = T.lite; c.lineWidth = Math.max(0.5, r * 0.14); c.beginPath(); for (const s of [1, -1]) { q.M(-1.2, s * 0.22); q.Q(0.2, s * 0.35, 0.25, s * 1.5); } c.stroke(); }
  },
};

// ---------- what eating habits add ----------
// hunters bristle: hooked bone barbs raked back along both flanks, and a forked barb on the tail
function barbs(k) {
  const { c, m, n, PX, PY, PA, PR } = k, z = n - 1, p = plan(m.style);
  c.beginPath();
  if (m.style === 10 || m.style === 8) {              // round ones wear them as a crown
    const j = m.style === 8 ? Math.min(z, 1) : 0, x = m.style === 8 ? PX[j] : m.x, y = m.style === 8 ? PY[j] : m.y, R = m.r * (m.style === 8 ? 1.25 : 1.18);
    for (let q = 0; q < 9; q++) { const g = m.h + q * 0.698 + 0.35; c.moveTo(x + Math.cos(g - 0.24) * R, y + Math.sin(g - 0.24) * R); c.lineTo(x + Math.cos(g + 0.2) * R * 1.62, y + Math.sin(g + 0.2) * R * 1.62); c.lineTo(x + Math.cos(g + 0.26) * R, y + Math.sin(g + 0.26) * R); }
  } else if (m.style === 11) {
    const q = pen(c, (f, l) => hd(m, f, l));
    for (const s of [1, -1]) for (const [f, l] of [[-0.55, 2.0], [-0.95, 1.2], [-1.4, 0.6]]) { q.M(f + 0.4, s * l * 0.86); q.L(f - 0.75, s * (l + 0.36)); q.L(f - 0.1, s * l * 0.66); }
  } else {
    for (let i = 0; i < n; i++) {
      const w = p.wide(z ? i / z : 0), reach = i ? 1 : 1.12;
      for (const s of [1, -1]) { const a = at(k, i, 0.4, s * w * 0.8), q = at(k, i, -0.15, s * w * 1.5 * reach), t = at(k, i, -0.95, s * (w + 0.75) * reach), b = at(k, i, -0.45, s * w * 0.7); c.moveTo(a[0], a[1]); c.quadraticCurveTo(q[0], q[1], t[0], t[1]); c.lineTo(b[0], b[1]); }
    }
    const x = PX[z], y = PY[z], back = PA[z], r = m.r;
    for (const s of [1, -1]) { c.moveTo(x, y); c.lineTo(x + Math.cos(back + s * 0.55) * r * 2.5, y + Math.sin(back + s * 0.55) * r * 2.5); c.lineTo(x + Math.cos(back + s * 0.12) * r * 1.25, y + Math.sin(back + s * 0.12) * r * 1.25); }
  }
  ink(c, '#cdbd9c', '#1b0d10', Math.max(0.5, m.r * 0.1));
}
// sun eaters wear a ring of petals
function petals(k, T) {
  const { c, m } = k;
  c.beginPath();
  for (let q = 0; q < 7; q++) { const g = m.h + 1.2 + q * 0.64, x = m.x + Math.cos(g) * m.r * 1.35, y = m.y + Math.sin(g) * m.r * 1.35; c.moveTo(x + Math.cos(g) * m.r * 0.62, y + Math.sin(g) * m.r * 0.62); c.ellipse(x, y, m.r * 0.62, m.r * 0.32, g, 0, 7); }
  ink(c, '#f1d264', '#8a6a18', Math.max(0.4, m.r * 0.07));
}
// far off, the shape alone says what it is: hunters are barbed darts, leaf eaters round beans, the rest drops
function farShape(c, P, L, r, role) {
  const q = pen(c, P);
  if (role === LEAF) { const e = -L * 0.75; q.M(1.15, 0); q.Q(1.15, 1.2, -0.05, 1.2); q.L(e, 1.02); q.Q(e - 1.15, 1.02, e - 1.15, 0); q.Q(e - 1.15, -1.02, e, -1.02); q.L(-0.05, -1.2); q.Q(1.15, -1.2, 1.15, 0); }
  else if (role === HUNTER) { q.M(2.0, 0); q.L(-0.15, 0.8); q.L(-1.35, 1.9); q.L(-0.95, 0.6); q.L(-L - 0.7, 0.35); q.L(-L - 1.8, 1.3); q.L(-L - 1.25, 0); q.L(-L - 1.8, -1.3); q.L(-L - 0.7, -0.35); q.L(-0.95, -0.6); q.L(-1.35, -1.9); q.L(-0.15, -0.8); q.L(2.0, 0); }
  else if (role === LEECH) { const a = P(-L / 2, 0), b = P(0.55, 0); dot(c, a[0], a[1], r * 1.15); dot(c, b[0], b[1], r * 0.6); }
  else if (role === THIEF) { q.M(2.2, 0); q.Q(0.6, 1.2, -0.8, 1.0); q.Q(-L, 0.6, -L - 1, 0); q.Q(-L, -0.6, -0.8, -1.0); q.Q(0.6, -1.2, 2.2, 0); }
  else { q.M(1.25, 0); q.Q(1.15, 1.1, -0.3, 1.0); q.Q(-L, 0.6, -L - 1.15, 0); q.Q(-L, -0.6, -0.3, -1.0); q.Q(1.15, -1.1, 1.25, 0); }
}

// ---------- what ui.js calls ----------
const plan = s => PLANS[s] || PLANS[0];
export const hasOwnTail = style => !!plan(style).ownTail;
export function bodyShadow(k) {
  const p = plan(k.m.style);
  if (p.shadow) p.shadow(k); else { const w = p.wide; outline(k, t => w(t) * 1.28, p.nose, p.tip); }
}
// what makes a body look like flesh instead of a cut-out: a rim that falls into shadow, a soft rounded back,
// creases between the segments and mottled skin. Matte on purpose: no shine. Mottling is fixed per creature
const MOTTLE = Array.from({ length: 64 }, (_, i) => { const r = v => { const x = Math.sin(i * 127.1 + v * 311.7) * 43758.5453; return x - Math.floor(x); }; return [r(1), r(2) * 2 - 1, r(3), r(4)]; });
function flesh(k) {
  const p = plan(k.m.style); if (!p.wide || p.shadow) return;
  const { c, m, n, PX, PY, PA, PR } = k;
  c.save(); outline(k, p.wide, p.nose, p.tip); c.clip(); c.lineCap = 'round'; c.lineJoin = 'round';
  c.strokeStyle = 'rgba(8,6,10,0.16)'; c.lineWidth = m.r * 0.85; c.stroke(); c.lineWidth = m.r * 0.38; c.stroke();
  const s = -Math.sin(PA[0]) * LX + Math.cos(PA[0]) * LY < 0 ? -1 : 1;          // which flank faces the light
  const ridge = (off, wd, col) => { c.strokeStyle = col; c.lineWidth = m.r * wd; c.beginPath(); for (let i = 0; i < n; i++) { const x = PX[i] - Math.sin(PA[i]) * PR[i] * off * s, y = PY[i] + Math.cos(PA[i]) * PR[i] * off * s; if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); };
  ridge(0.22, 0.95, 'rgba(255,244,222,0.08)'); ridge(0.3, 0.46, 'rgba(255,244,222,0.11)');
  if (k.fine) {
    c.strokeStyle = 'rgba(12,8,12,0.28)'; c.lineWidth = Math.max(0.35, m.r * 0.07); c.beginPath();
    for (let i = 1; i < n; i++) { const a = PA[i], x = PX[i], y = PY[i], sx = -Math.sin(a) * PR[i] * 1.2, sy = Math.cos(a) * PR[i] * 1.2, bx = Math.cos(a) * PR[i] * 0.42, by = Math.sin(a) * PR[i] * 0.42; c.moveTo(x + sx - bx, y + sy - by); c.quadraticCurveTo(x + bx, y + by, x - sx - bx, y - sy - by); }
    c.stroke();
    for (const dark of [true, false]) {
      c.fillStyle = dark ? 'rgba(14,9,6,0.24)' : 'rgba(255,238,205,0.2)'; c.beginPath();
      for (let q = dark ? 0 : 1; q < 11 * n && q < 56; q += 2) { const d = MOTTLE[(q + m.id * 7) & 63], i = Math.min(n - 1, (d[0] * n) | 0), along = (d[2] - 0.5) * PR[i] * 0.9; dot(c, PX[i] - Math.sin(PA[i]) * PR[i] * d[1] * 0.85 + Math.cos(PA[i]) * along, PY[i] + Math.cos(PA[i]) * PR[i] * d[1] * 0.85 + Math.sin(PA[i]) * along, PR[i] * (0.05 + d[3] * d[3] * 0.15)); }
      c.fill();
    }
  }
  c.restore();
}
export function drawBodyPlan(k) {
  const { c, m, n, PR } = k, T = tones(k), role = dietRole(m);
  if (role === HUNTER && k.detail) barbs(k);
  if (role === LEAF && tierOf(m) === 0 && k.detail) petals(k, T);
  plan(m.style).draw(k, T);
  if (k.hairy) flesh(k);                       // only when a handful fill the screen, so it never costs a busy dish anything
  if (k.fine && m.glow > 0.45 && m.style !== 10 && m.style !== 11) spine(k, k.pal(m.accent, -20, 0.45), Math.max(0.5, m.r * 0.18));        // some are a bit see-through: you can make out the gut
  if (k.hairy && m.armor > 0.4 && m.style < 10) { c.fillStyle = '#d3cab0'; c.beginPath(); for (let i = 1; i < n; i++) for (const s of [1, -1]) { const p = at(k, i, 0, s * 0.74); dot(c, p[0], p[1], PR[i] * (0.07 + m.armor * 0.08)); } c.fill(); }
}
// far off: a small silhouette that tells who eats what. L is the body length in head radii.
export function drawFarPlan(c, m, fill) {
  const role = dietRole(m), ch = Math.cos(m.h), sh = Math.sin(m.h), r = m.r * 0.92, L = Math.max(0.9, 0.55 * m.segs * m.lenF);
  const P = (f, l) => [m.x + ch * f * r - sh * l * r, m.y + sh * f * r + ch * l * r];
  c.beginPath(); farShape(c, P, L, r, role);
  if (role === HUNTER) { c.lineJoin = 'miter'; c.strokeStyle = '#ff5142'; c.lineWidth = 3.4; c.stroke(); }          // hunters carry a red edge, even from here
  c.fillStyle = fill; c.fill();
}
