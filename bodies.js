// Body plans: what each kind of creature looks like. Drawing only, nothing here changes how anything lives.
// ui.js lays out the spine (PX, PY, PR, PA: head first, PA pointing tailward) and hands it over in a small kit:
//   { c: canvas, m: creature, n: segments, PX, PY, PA, PR, pal, sh: shade, t: clock, detail, fine, hairy, film }
// To add or change a body, edit its entry in PLANS: the outline (wide, nose, tip) and draw().
// On top of the plan, what a creature eats decides how it looks (dietRole), so anyone can tell who is who.
const LX = -0.58, LY = -0.81;                    // one light, from the upper left: the far side of a body is a step darker
const AX = new Float32Array(12), AY = new Float32Array(12), BX = new Float32Array(12), BY = new Float32Array(12);

// how it looks follows how it makes a living, on the same lines as the titles in the creature panel: Stoop Sitters and
// Leaf Runners are cute, Hustlers look shrewd, Enforcers are frightening and Kingpins worse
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

// ---------- the plans: things that could really live in a hole in the ground ----------
const PLANS = [];
const gait = m => (m.stride !== undefined ? m.stride / (m.r * 2.1) * 6.2832 : m.ph * 1.2) + m.id;
const STRIDE = 1.15, DUTY = 0.62;      // how far a foot travels, in body widths, and how much of each step it spends planted
// a pair of jointed legs from segment i. On a surface both reach for it, knees cocked, the pair out of step; adrift or
// swimming they spread to the sides
export function legs(k, i, reach, col, lw, lean = 0, w = 1) {
  const { c, m, PX, PY, PA, PR, pal, sh } = k, ph = gait(m) + i * 1.9, gx = m.gx || 0, gy = m.gy || 0;
  reach = Math.max(reach, 0.8) * 1.05;
  const thick = Math.max(1.4, m.r * (k.n > 6 ? 0.36 : 0.48));       // meaty legs, a touch slimmer on the many-legged
  const planted = !m.wet && !(m.fall > 40) && (gx || gy);
  for (const s of [-1, 1]) {                                        // the far leg first and darker, so the pair has depth
    const step = ph + (s > 0 ? 0 : Math.PI), sw = Math.sin(step) * 0.4;
    // a walking step: planted, the foot stays where it is on the ground while the body passes over it; then it lifts and swings ahead
    const p = ((m.stride || 0) / (STRIDE * m.r / DUTY) + i * 0.27 + (s > 0 ? 0 : 0.5) + m.id * 0.13) % 1, amp = m.amp || 0;
    let reachFwd, up = 0;
    if (p < DUTY) reachFwd = 0.5 - p / DUTY; else { const t = (p - DUTY) / (1 - DUTY); reachFwd = t * t * (3 - 2 * t) - 0.5; up = Math.sin(Math.PI * t); }
    let hip, knee, foot;
    if (planted) {
      const R = PR[i], fx = -Math.cos(PA[i]), fy = -Math.sin(PA[i]), x = PX[i], y = PY[i];
      const down = (w + reach * 0.62 - up * amp * 0.5) * R + (m.lift || 0), along = (lean * 0.8 + reachFwd * STRIDE * amp + s * 0.26) * R, out = (lean >= 0 ? 0.62 : -0.62) * R;
      hip = [x + fx * s * R * 0.12, y + fy * s * R * 0.12];
      knee = [x + fx * (along * 0.4 + out) + gx * down * 0.34, y + fy * (along * 0.4 + out) + gy * down * 0.34];
      foot = [x + fx * along + gx * down, y + fy * along + gy * down];
    } else {
      hip = at(k, i, 0, s * w * 0.55); knee = at(k, i, lean * 0.5 + 0.2 + sw * 0.5, s * (w + reach * 0.5)); foot = at(k, i, lean + sw - 0.15, s * (w + reach * 0.85));
    }
    limb(c, hip, knee, foot, thick, pal(m.hue, sh + (s < 0 ? -16 : -5)), pal(m.hue, sh - 30));
  }
}
// one leg: a thick thigh, a slimmer shin and a rounded foot, all outlined
export function limb(c, hip, knee, foot, thick, fill, edge) {
  const rim = Math.max(0.8, thick * 0.34);
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (const [col, grow] of [[edge, rim], [fill, 0]]) {
    c.strokeStyle = col;
    c.lineWidth = thick + grow; c.beginPath(); c.moveTo(hip[0], hip[1]); c.lineTo(knee[0], knee[1]); c.stroke();
    c.lineWidth = thick * 0.68 + grow; c.beginPath(); c.moveTo(knee[0], knee[1]); c.lineTo(foot[0], foot[1]); c.stroke();
  }
  const dx = foot[0] - knee[0], dy = foot[1] - knee[1], a = Math.atan2(dy, dx) + Math.PI / 2;
  c.beginPath(); c.ellipse(foot[0], foot[1], thick * 0.62, thick * 0.4, a, 0, 7); c.fillStyle = fill; c.fill(); c.strokeStyle = edge; c.lineWidth = rim * 0.6; c.stroke();
}

// a long thin hair from the rear: cerci, bristles, uropods
function whisk(k, angle, len, col, lw, curl = 0) {
  const { c, m, n, PX, PY, PA, PR } = k, z = n - 1, a = PA[z] + angle + Math.sin(m.ph * 0.8 + angle * 3) * 0.12;
  const x = PX[z] + Math.cos(PA[z]) * PR[z] * 0.5, y = PY[z] + Math.sin(PA[z]) * PR[z] * 0.5, L = m.r * len;
  c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y);
  c.quadraticCurveTo(x + Math.cos(a) * L * 0.6, y + Math.sin(a) * L * 0.6, x + Math.cos(a + curl) * L, y + Math.sin(a + curl) * L); c.stroke();
}

// 0: grub. A soft pale larva in rings, with a hard little head capsule and breathing pores down its sides.
PLANS[0] = {
  wide: t => 0.92 + Math.sin(t * Math.PI) * 0.3 - t * 0.14, nose: 1.15, tip: 1.2,
  draw(k, T) {
    const { c, m, n, PX, PY, PA, PR, pal, sh } = k, soft = pal(m.hue, sh + 15), fold = pal(m.hue, sh + 6);
    for (let i = 0; i < n; i += n > 5 ? 2 : 1) legs(k, i, 0.85, T.dark, Math.max(0.8, m.r * 0.18), i % 4 ? -0.3 : 0.3, 0.9);
    for (let i = n - 1; i >= 0; i--) { oval(c, PX[i], PY[i], PR[i] * 0.72, PR[i] * this.wide(i / (n - 1 || 1)), PA[i]); ink(c, i & 1 ? fold : soft, T.edge, T.lw * 0.8); }
    if (!k.detail) return;
    c.strokeStyle = fold; c.lineWidth = Math.max(0.5, m.r * 0.13); c.lineCap = 'round'; c.beginPath();
    for (let i = 1; i < n; i++) { const w = this.wide(i / (n - 1 || 1)) * 0.9, a = at(k, i, 0.55, w), q = at(k, i, 0.28, 0), b = at(k, i, 0.55, -w); c.moveTo(a[0], a[1]); c.quadraticCurveTo(q[0], q[1], b[0], b[1]); }
    c.stroke();
    c.fillStyle = T.trimDark; c.beginPath(); for (let i = 1; i < n; i++) for (const s of [1, -1]) { const p = at(k, i, 0, s * 0.62); dot(c, p[0], p[1], PR[i] * 0.11); } c.fill();
    if (m.pat === 1) freckles(k, T.trim, 0.16, 0.3);
    else if (m.pat === 2) bars(k, pal(m.accent, 6, 0.6), 0.7, 0.3, 1, 2);
    else if (m.pat === 3) spine(k, pal(m.accent, -6, 0.65), Math.max(0.6, m.r * 0.3));
    const h = hd(m, 0.25, 0); oval(c, h[0], h[1], m.r * 0.8, m.r * 0.86, m.h); ink(c, T.deep, T.edge, T.lw);
  },
};

// 1: silverfish. A flat tapering run of scales with long feelers and three bristles behind.
PLANS[1] = {
  wide: t => 1.08 - t * 0.66, nose: 1.35, tip: 0.8, ownTail: true,
  draw(k, T) {
    const { c, m, n, pal, sh } = k, hair = Math.max(0.5, m.r * 0.1);
    for (const [a, L] of [[0, 2.6], [0.5, 2.0], [-0.5, 2.0]]) whisk(k, a, L + m.fin * 0.9, T.dark, hair * 1.3, a * 0.35);
    for (let i = 1; i < n - 1; i++) legs(k, i, 0.8, T.dark, hair * 1.3, -0.35);
    const { PX, PY, PR, PA } = k;
    for (let i = n - 1; i >= 0; i--) {
      const W = this.wide(i / (n - 1 || 1));
      oval(c, PX[i], PY[i], PR[i] * 0.66, PR[i] * W, PA[i]); ink(c, m.pat === 2 && i & 1 ? T.trim : i & 1 ? T.deep : T.base, T.edge, T.lw * 0.8);
      if (!k.detail) continue;
      if (m.pat === 1) { c.fillStyle = T.pale; c.beginPath(); dot(c, PX[i], PY[i], PR[i] * 0.19); c.fill(); }
      else if (m.pat === 3) { oval(c, PX[i], PY[i], PR[i] * 0.45, PR[i] * 0.16, PA[i]); ink(c, pal(m.hue, sh + 24)); }
    }
    const h = hd(m, 0.15, 0); oval(c, h[0], h[1], m.r * 0.82, m.r * 1.02, m.h); ink(c, T.base, T.edge, T.lw);
  },
};

// 2: woodlouse. Overlapping armour plates it can curl into, and two little prongs behind.
PLANS[2] = {
  wide: t => 1.08 + Math.sin(t * Math.PI) * 0.22 - t * 0.2, nose: 1.1, tip: 1.05, ownTail: true,
  draw(k, T) {
    const { c, m, n, PX, PY, PR, PA } = k, z = n - 1;
    for (const a of [0.42, -0.42]) whisk(k, a, 1.35, T.deep, Math.max(0.8, m.r * 0.22), a * -0.4);
    for (let i = 0; i < n; i++) legs(k, i, 0.42, T.dark, Math.max(0.7, m.r * 0.13), 0, this.wide(i / (z || 1)));
    outline(k, this.wide, this.nose, this.tip); ink(c, T.deep, T.edge, T.lw);
    for (let i = z; i > 0; i--) {
      const W = this.wide(i / (z || 1)), q = pen(c, (f, l) => at(k, i, f, l));
      c.beginPath(); q.M(0.62, 0); q.Q(0.55, W * 0.8, -0.1, W * 0.98); q.L(-0.5, W * 0.9); q.Q(-0.1, W * 0.5, -0.14, 0); q.Q(-0.1, -W * 0.5, -0.5, -W * 0.9); q.L(-0.1, -W * 0.98); q.Q(0.55, -W * 0.8, 0.62, 0);
      ink(c, m.pat === 3 && i % 3 === 2 ? T.trim : i & 1 ? T.base : T.deep, T.edge, T.lw * 0.7);
      if (!k.detail) continue;
      if (m.pat === 1) freckles(k, T.pale, 0.14, 0.62, i, i + 1);
      else if (m.pat === 2) { oval(c, PX[i], PY[i], PR[i] * 0.22, PR[i] * 0.34, PA[i]); ink(c, T.trim); }
    }
    shadeSide(k, 0.1);
    const h = hd(m, 0.2, 0); oval(c, h[0], h[1], m.r * 0.78, m.r * 1.04, m.h); ink(c, T.base, T.edge, T.lw);
  },
};

// 3: glass springtail. A see-through cave hopper: you can watch its insides, and the fork it jumps with is folded under the tail.
PLANS[3] = {
  wide: t => 1.12 - t * 0.2, nose: 1.25, tip: 1.1, ownTail: true,
  draw(k, T) {
    const { c, m, n, PX, PY, PR, pal, sh, t } = k, lw = Math.max(0.7, m.r * 0.14);
    for (const a of [0.2, -0.2]) whisk(k, a, 1.9 + m.fin * 0.5, pal(m.hue, sh + 20), lw, -a * 1.4);
    for (let i = 0; i < Math.min(3, n); i++) legs(k, i, 0.8, pal(m.hue, sh + 14), lw * 0.8, 0.1);
    for (let i = n - 1; i >= 0; i--) { oval(c, PX[i], PY[i], PR[i] * 0.62, PR[i] * this.wide(i / (n - 1 || 1)), k.PA[i]); ink(c, pal(m.hue, sh + 14, 0.5), pal(m.hue, sh + 24), Math.max(0.8, m.r * 0.16)); }
    const h = hd(m, 0.35, 0); c.beginPath(); c.arc(h[0], h[1], m.r * 0.86, 0, 7); ink(c, pal(m.hue, sh + 10, 0.92), pal(m.hue, sh + 24), Math.max(0.8, m.r * 0.16));
    const j = Math.min(n - 1, 1);
    c.beginPath(); c.arc(PX[j], PY[j], PR[j] * 0.5, 0, 7); ink(c, T.trim, T.trimDark, T.lw * 0.8);
    if (!k.fine) return;
    const blob = [pal(m.accent + 0.33, 12, 0.9), T.pale, pal(m.hue + 0.5, 6, 0.85)];
    for (let i = 2; i < n; i++) for (let q = 0; q < 2; q++) { const p = at(k, i, ((m.id + i * 3 + q) % 5) / 10 - 0.2, (q ? -1 : 1) * (0.22 + ((m.id + i) % 3) * 0.14) + Math.sin(t * 1.4 + i + q * 2) * 0.05); c.fillStyle = blob[(m.id + i + q * 2) % 3]; c.beginPath(); dot(c, p[0], p[1], PR[i] * (0.18 + ((i + q + m.id) % 3) * 0.07)); c.fill(); }
    spine(k, pal(m.accent, 8, 0.55), Math.max(0.5, m.r * (m.pat === 3 ? 0.26 : 0.12)));
    if (m.pat === 2) bars(k, pal(m.hue, sh + 24, 0.55), 0.95, 0.12, 1, 1);
    else if (m.pat === 1) freckles(k, T.pale, 0.1, 0.72);
  },
};

// 4: centipede. Flat plates, a pair of legs on every one, hooked fangs in front and two long legs trailing.
PLANS[4] = {
  wide: t => 0.86 - t * 0.2, nose: 1.1, tip: 1.0, ownTail: true,
  draw(k, T) {
    const { c, m, n, PX, PY, PR, PA } = k, z = n - 1, lw = Math.max(0.8, m.r * 0.17);
    for (const a of [0.34, -0.34]) whisk(k, a, 2.5 + m.fin * 0.8, T.trim, lw * 1.1, a * -0.5);
    for (let i = 1; i < n; i++) legs(k, i, 1.05, T.trim, lw, -0.3, 0.85);
    for (let i = z; i > 0; i--) {
      oval(c, PX[i], PY[i], PR[i] * 0.74, PR[i] * (0.96 - (i / (z || 1)) * 0.18), PA[i]); ink(c, i & 1 && m.pat !== 3 ? T.deep : T.base, T.edge, T.lw * 0.8);
      if (k.detail && m.pat === 1) { c.fillStyle = T.pale; c.beginPath(); dot(c, PX[i], PY[i], PR[i] * 0.2); c.fill(); }
      else if (k.detail && m.pat === 2) { c.strokeStyle = T.trim; c.lineWidth = lw * 0.7; const a = at(k, i, 0, 0.55), b = at(k, i, 0, -0.55); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
    }
    const q = pen(c, (f, l) => hd(m, f, l));
    c.strokeStyle = T.trimDark; c.lineWidth = Math.max(1, m.r * 0.26); c.beginPath(); for (const s of [1, -1]) { q.M(0.3, s * 0.72); q.Q(1.4, s * 1.15, 1.62, s * 0.2); } c.stroke();       // the forcipules
    const h = hd(m, 0.1, 0); oval(c, h[0], h[1], m.r * 0.95, m.r * 1.0, m.h); ink(c, T.base, T.edge, T.lw);
  },
};

// 5: roach. Broad and flat under leathery wing covers, a shield over the head, two feelers at the back.
PLANS[5] = {
  wide: t => 0.82 + Math.sin(Math.min(1, t * 1.1) * Math.PI) * 0.62 - t * 0.2, nose: 1.1, tip: 1.7, ownTail: true,
  draw(k, T) {
    const { c, m, n, PX, PY, PR, pal, sh } = k, z = n - 1, lw = Math.max(0.7, m.r * 0.14);
    for (const a of [0.3, -0.3]) whisk(k, a, 1.7, T.dark, lw, a * 0.8);
    for (let i = 1; i < Math.min(4, n); i++) legs(k, i, 0.75, T.dark, lw * 1.2, -0.4, this.wide(i / (z || 1)) * 0.85);
    outline(k, this.wide, this.nose, this.tip); ink(c, T.base, m.pat === 0 ? T.trim : T.edge, m.pat === 0 ? Math.max(0.8, m.r * 0.2) : T.lw);
    shadeSide(k, 0.15);
    if (k.detail) {
      spine(k, T.dark, Math.max(0.5, m.r * 0.11));
      c.strokeStyle = m.pat === 2 ? T.trimDark : pal(m.hue, sh + 16, 0.75); c.lineWidth = Math.max(0.35, m.r * 0.08); c.lineCap = 'round'; c.beginPath();
      for (let i = 1; i < n; i++) for (const s of [1, -1]) { const w = this.wide(i / (z || 1)) * 0.8, b = at(k, i, -0.5, s * w), q = at(k, i, 0.3, s * w * 0.4); c.moveTo(PX[i - 1], PY[i - 1]); c.quadraticCurveTo(q[0], q[1], b[0], b[1]); }
      c.stroke();
      if (m.pat === 1) freckles(k, T.pale, 0.16, 0.66);
      else if (m.pat === 3 && z) { oval(c, PX[z], PY[z], PR[z] * 0.9, PR[z] * 0.8, k.PA[z]); ink(c, pal(m.accent, 2, 0.75)); }
    }
    const h = hd(m, -0.15, 0); oval(c, h[0], h[1], m.r * 0.92, m.r * 1.34, m.h); ink(c, T.deep, T.edge, T.lw);
    if (k.detail) { const p = hd(m, -0.2, 0); oval(c, p[0], p[1], m.r * 0.46, m.r * 0.7, m.h); ink(c, pal(m.accent, -6)); }
  },
};

// 6: tick. A drinking sack on hooked legs; the red inside shows how full it is.
PLANS[6] = {
  wide: () => 1.1, nose: 1.2, tip: 1.2, ownTail: true,
  draw(k, T) {
    const { c, m, n, PX, PY, PA, PR, pal, sh } = k, j = Math.min(n - 1, Math.max(1, n >> 1)), full = Math.max(0, Math.min(1, m.e / m.cap));
    for (let i = 0; i < Math.min(4, n); i++) legs(k, i, 0.95, T.dark, Math.max(0.6, m.r * 0.2), 0.45 - i * 0.3, 0.8);
    outline(k, () => 0.74, 1.1, 0.9); ink(c, T.deep, T.edge, T.lw);
    oval(c, PX[j], PY[j], m.r * (1.2 + full * 0.25), m.r * (1.05 + full * 0.25), PA[j]); ink(c, pal(m.hue, sh + 1), T.edge, T.lw);
    oval(c, PX[j], PY[j], m.r * (0.4 + full * 0.55), m.r * (0.34 + full * 0.48), PA[j]); ink(c, '#a8323c', '#5e1520', T.lw * 0.7);
    const s = hd(m, 0.55, 0); c.beginPath(); c.arc(s[0], s[1], m.r * 0.82, 0, 7); ink(c, T.base, T.edge, T.lw);            // its face and sucker go here
  },
};

// 7: egg weevil. A long drilling snout, elbowed feelers and a striped rear where a stolen egg is tucked.
PLANS[7] = {
  wide: () => 0.84, nose: 1.15, tip: 1.1, ownTail: true,
  draw(k, T) {
    const { c, m, n, PX, PY, PA, PR, pal, sh } = k, j = Math.min(n - 1, 1), lw = Math.max(0.7, m.r * 0.16);
    for (let i = 0; i < Math.min(3, n); i++) legs(k, i, 0.9, T.dark, lw, 0.2 - i * 0.35, 0.9);
    for (let i = n - 1; i > j; i--) { c.beginPath(); c.arc(PX[i], PY[i], PR[i] * 0.76, 0, 7); ink(c, i & 1 ? '#2b2428' : T.lite, T.edge, T.lw * 0.8); }
    oval(c, PX[j], PY[j], PR[j] * 1.3, PR[j] * 1.14, PA[j]); ink(c, T.base, T.edge, T.lw);
    if (k.detail) { c.strokeStyle = T.dark; c.lineWidth = Math.max(0.4, m.r * 0.09); c.beginPath(); for (const s of [0.45, 0, -0.45]) { const a = at(k, j, 0.9, s * 0.7), q = at(k, j, 0, s * 1.5), b = at(k, j, -1.0, s * 0.5); c.moveTo(a[0], a[1]); c.quadraticCurveTo(q[0], q[1], b[0], b[1]); } c.stroke(); }
    const sway = Math.sin(m.ph * 0.9 + m.id) * 0.2, q = pen(c, (f, l) => hd(m, f, l));
    c.strokeStyle = T.deep; c.lineWidth = Math.max(1, m.r * 0.3); c.lineCap = 'round'; c.beginPath(); q.M(0.8, 0); q.Q(1.7, sway * 0.4, 2.45, 0.2 + sway); c.stroke();          // the snout
    c.strokeStyle = T.dark; c.lineWidth = Math.max(0.4, m.r * 0.1); c.beginPath(); for (const s of [1, -1]) { q.M(1.55, s * 0.12); q.L(1.7, s * 0.85); q.L(2.4, s * (1.05 + sway * s)); } c.stroke();
    const h = hd(m, 0.2, 0); oval(c, h[0], h[1], m.r * 0.86, m.r * 0.8, m.h); ink(c, pal(m.hue, sh + 1), T.edge, T.lw);
  },
};

// 8: cave snail. A soft foot under a banded spiral shell.
PLANS[8] = {
  wide: t => 0.98 - t * 0.3, nose: 1.4, tip: 1.3,
  draw(k, T) {
    const { c, m, n, PX, PY, PA, pal, sh } = k;
    for (let i = 0; i < Math.min(3, n); i++) legs(k, i, 0.8, T.dark, Math.max(0.8, m.r * 0.18), 0.3 - i * 0.3, 0.9);
    outline(k, this.wide, this.nose, this.tip); ink(c, pal(m.hue, sh + 12), T.edge, T.lw);
    const j = Math.min(n - 1, 1), x = PX[j], y = PY[j], R = m.r * 1.34, a = PA[j];
    c.beginPath(); c.arc(x, y, R, 0, 7); ink(c, T.deep, T.dark, Math.max(0.8, m.r * 0.2));
    if (m.pat === 3) { c.beginPath(); c.arc(x, y, R * 0.92, a - 1.2, a + 1.2); c.closePath(); ink(c, T.pale); }
    // the spiral, one stroke winding in
    c.strokeStyle = T.trim; c.lineWidth = Math.max(0.5, m.r * 0.17); c.lineCap = 'round'; c.beginPath();
    for (let q = 0; q <= 26; q++) { const u = q / 26, g = a + 2.4 + u * 11.2, d = R * 0.86 * (1 - u * 0.9), px = x + Math.cos(g) * d, py = y + Math.sin(g) * d; q ? c.lineTo(px, py) : c.moveTo(px, py); }
    c.stroke();
    if (!k.detail) return;
    c.strokeStyle = T.dark; c.lineWidth = Math.max(0.35, m.r * 0.07); c.beginPath(); for (let q = 0; q < 11; q++) { const g = a + q * 0.571; c.moveTo(x + Math.cos(g) * R * 0.76, y + Math.sin(g) * R * 0.76); c.lineTo(x + Math.cos(g) * R * 0.97, y + Math.sin(g) * R * 0.97); } c.stroke();
    if (m.pat === 1) { c.fillStyle = T.pale; c.beginPath(); for (let q = 0; q < 7; q++) { const g = a + q * 0.9; dot(c, x + Math.cos(g) * R * 0.66, y + Math.sin(g) * R * 0.66, m.r * 0.13); } c.fill(); }
  },
};

// 9: beetle. Two hard wing cases with a dull sheen over a dark body.
PLANS[9] = {
  wide: t => 0.82 - t * 0.2, nose: 1.2, tip: 1.2,
  draw(k, T) {
    const { c, m, n, PX, PY, PA } = k, j = Math.min(n - 1, 3);
    for (let i = 0; i < Math.min(3, n); i++) legs(k, i, 0.8, T.dark, Math.max(0.8, m.r * 0.18), 0.35 - i * 0.4, 1.0);
    outline(k, this.wide, this.nose, this.tip); ink(c, T.dark, T.edge, T.lw);
    const mx = (PX[0] + PX[j]) / 2, my = (PY[0] + PY[j]) / 2, a = j ? Math.atan2(PY[0] - PY[j], PX[0] - PX[j]) : m.h, L = Math.hypot(PX[0] - PX[j], PY[0] - PY[j]) / 2 + m.r * 0.62, r = m.r;
    const cx = mx - Math.cos(a) * r * 0.42, cy = my - Math.sin(a) * r * 0.42, P = (u, v) => [cx + Math.cos(a) * u * L - Math.sin(a) * v * r, cy + Math.sin(a) * u * L + Math.cos(a) * v * r], q = pen(c, P);
    for (const s of [1, -1]) {
      c.beginPath(); q.M(0.74, s * 0.05); q.Q(0.82, s * 1.2, -0.05, s * 1.2); q.Q(-0.88, s * 1.12, -1.06, s * 0.08); q.L(0.74, s * 0.05); ink(c, T.base, T.edge, T.lw);
      if (!k.detail) continue;
      c.strokeStyle = 'rgba(255,240,214,0.28)'; c.lineWidth = Math.max(0.5, r * 0.15); c.lineCap = 'round'; c.beginPath(); q.M(0.5, s * 0.7); q.Q(0.05, s * 0.95, -0.55, s * 0.66); c.stroke();
      c.fillStyle = m.pat === 1 ? '#1d171c' : T.trim; c.beginPath();
      if (m.pat === 1) for (const [u, v, d] of [[0.3, 0.62, 0.22], [-0.2, 0.34, 0.17], [-0.52, 0.68, 0.19]]) { const p = P(u, s * v); dot(c, p[0], p[1], r * d); }
      else if (m.pat === 2) { q.M(0.5, s * 0.42); q.Q(0, s * 0.72, -0.75, s * 0.3); q.Q(0, s * 0.42, 0.5, s * 0.42); }
      else if (m.pat === 3) { q.M(-0.36, s * 0.1); q.Q(-0.28, s * 0.9, -0.46, s * 1.05); q.Q(-0.9, s * 0.8, -1.0, s * 0.1); }
      c.fill();
    }
    const h = hd(m, 0.42, 0); oval(c, h[0], h[1], r * 0.62, r * 0.86, m.h); ink(c, T.deep, T.edge, T.lw);
  },
};

// 10: cave spider. A fat patterned abdomen carried behind, and eight long jointed legs feeling the way.
PLANS[10] = {
  ownTail: true,
  shadow(k) { const { c, m } = k, a = hd(m, -1.25, 0); c.beginPath(); c.ellipse(a[0], a[1], m.r * 1.6, m.r * 1.4, m.h, 0, 7); },
  draw(k, T) {
    const { c, m } = k, r = m.r, ph = gait(m), reach = 1.9 + m.segs * 0.13;
    const tips = [], thick = Math.max(1.2, r * 0.3), flesh = k.pal(m.hue, k.sh - 8), rim = k.pal(m.hue, k.sh - 30);
    for (const s of [1, -1]) for (let q = 0; q < 4; q++) {
      if (!k.fine && q === 1) continue;
      const sw = Math.sin(ph + q * 1.7 + (s > 0 ? 0 : Math.PI)) * 0.2, base = [1.05, 0.35, -0.4, -1.1][q] + sw;
      const hip = hd(m, 0.35 - q * 0.22, s * 0.45), knee = hd(m, Math.sin(base) * reach * 0.8 + 0.1, s * Math.cos(base) * reach), foot = hd(m, Math.sin(base * 1.35) * reach * 1.45, s * (Math.cos(base) * reach * 1.12 + 0.35));
      limb(c, hip, knee, foot, thick, flesh, rim); tips.push(knee);
    }
    if (k.detail) { c.fillStyle = T.trim; c.beginPath(); for (const [x, y] of tips) dot(c, x, y, r * 0.15); c.fill(); }
    const a = hd(m, -1.3, 0), puff = 1 + 0.05 * Math.sin(m.ph * 1.2 + m.id);
    oval(c, a[0], a[1], r * 1.38 * puff, r * 1.14 * puff, m.h); ink(c, T.base, T.edge, T.lw);
    if (k.detail) {
      if (m.pat === 2) { c.strokeStyle = T.pale; c.lineWidth = Math.max(0.5, r * 0.13); c.beginPath(); for (const f of [-1.0, -1.5, -2.0]) { const p = hd(m, f - 0.18, 0.62), q = hd(m, f + 0.25, 0), b = hd(m, f - 0.18, -0.62); c.moveTo(p[0], p[1]); c.quadraticCurveTo(q[0], q[1], b[0], b[1]); } c.stroke(); }
      else if (m.pat === 1) { c.fillStyle = T.pale; c.beginPath(); for (const [f, l] of [[-1.0, 0.45], [-1.0, -0.45], [-1.6, 0.6], [-1.6, -0.6], [-2.0, 0]]) { const p = hd(m, f, l); dot(c, p[0], p[1], r * 0.15); } c.fill(); }
      else { const q = pen(c, (f, l) => hd(m, f, l)); c.fillStyle = T.trim; c.beginPath(); q.M(-0.5, 0); q.L(-1.2, m.pat ? 0.62 : 0.36); q.L(-2.2, 0); q.L(-1.2, m.pat ? -0.62 : -0.36); c.closePath(); c.fill(); }
    }
    const h = hd(m, 0.05, 0); oval(c, h[0], h[1], r * 0.98, r * 0.9, m.h); ink(c, T.deep, T.edge, T.lw);
  },
};

// 11: cave moth. Four dusty wings that beat slowly, a furry body and two feathered feelers.
const beat = m => Math.sin(m.ph * 0.9 + m.id) * 0.34;
const wings = (c, m, flap, k = 1.18) => {
  const q = pen(c, (f, l) => hd(m, f * k, l * k)); c.beginPath();
  for (const s of [1, -1]) {
    q.M(0.5, s * 0.3); q.Q(1.35, s * 1.6, 0.55 - flap, s * (2.6 - flap)); q.Q(-0.35 - flap, s * (2.45 - flap), -0.55, s * 0.5); q.L(0.5, s * 0.3);
    q.M(-0.45, s * 0.35); q.Q(-0.65 - flap * 0.6, s * (1.9 - flap), -1.75 - flap * 0.5, s * (1.45 - flap * 0.5)); q.Q(-2.05, s * 0.55, -1.0, s * 0.2); q.L(-0.45, s * 0.35);
  }
};
PLANS[11] = {
  ownTail: true,
  shadow(k) { wings(k.c, k.m, beat(k.m), 1.32); },
  draw(k, T) {
    const { c, m, n, PX, PY, PR, pal, sh } = k, r = m.r, flap = beat(m);
    wings(c, m, flap); ink(c, pal(m.hue, sh + 9, 0.9), T.edge, T.lw * 0.8);
    if (k.detail) {
      const q = pen(c, (f, l) => hd(m, f, l));
      c.strokeStyle = pal(m.hue, sh - 14, 0.8); c.lineWidth = Math.max(0.35, r * 0.07); c.beginPath(); for (const s of [1, -1]) for (const [f, l] of [[0.6, 2.1], [0.2, 2.2], [-1.4, 1.2]]) { q.M(0, s * 0.35); q.L(f - flap * 0.6, s * (l - flap)); } c.stroke();
      if (m.pat !== 0) { c.fillStyle = m.pat === 1 ? T.pale : T.trim; c.beginPath(); for (const s of [1, -1]) { const p = hd(m, 0.4 - flap * 0.6, s * (1.7 - flap * 0.6)); dot(c, p[0], p[1], r * 0.34); } c.fill(); }
      if (m.pat === 3) { c.fillStyle = T.trimDark; c.beginPath(); for (const s of [1, -1]) { const p = hd(m, 0.4 - flap * 0.6, s * (1.7 - flap * 0.6)); dot(c, p[0], p[1], r * 0.15); } c.fill(); }
    }
    for (let i = n - 1; i > 0; i--) { c.beginPath(); c.arc(PX[i], PY[i], PR[i] * (0.62 - i * 0.03), 0, 7); ink(c, i & 1 ? T.deep : T.base, T.edge, T.lw * 0.6); }
    const q = pen(c, (f, l) => hd(m, f, l));
    c.strokeStyle = T.dark; c.lineWidth = Math.max(0.5, r * 0.12); c.lineCap = 'round'; c.beginPath();
    for (const s of [1, -1]) { q.M(0.8, s * 0.35); q.Q(1.7, s * 0.55, 1.9, s * 1.25); if (k.detail) for (const u of [0.35, 0.55, 0.75, 0.95]) { const p = hd(m, 0.8 + u * 1.12, s * (0.35 + u * u * 0.85)), o = hd(m, 0.8 + u * 1.12 + 0.3, s * (0.35 + u * u * 0.85) - s * 0.12); c.moveTo(p[0], p[1]); c.lineTo(o[0], o[1]); } }
    c.stroke();
    oval(c, m.x, m.y, r * 1.02, r * 0.92, m.h); ink(c, T.base, T.edge, T.lw);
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
    for (const s of [1, -1]) { const P = (a, d) => [x + Math.cos(back + s * a) * r * d, y + Math.sin(back + s * a) * r * d], o = P(0.9, 1.25), tip = P(0.06, 1.85), inner = P(0.55, 1.05), root = P(0.16, 0.5); c.moveTo(x, y); c.quadraticCurveTo(o[0], o[1], tip[0], tip[1]); c.quadraticCurveTo(inner[0], inner[1], root[0], root[1]); }
  }
  ink(c, '#cdbd9c', '#1b0d10', Math.max(0.5, m.r * 0.1));
}
// the ones that live on light carry a little garden of glowing caps on their backs
function petals(k, T) {
  const { c, m, n, PX, PY, PA, PR } = k;
  for (let q = 0; q < 4; q++) {
    const i = Math.min(n - 1, 1 + (q >> 1)), s = q & 1 ? 1 : -1, g = PA[i] + s * (1.9 - (q >> 1) * 0.45), x = PX[i] + Math.cos(g) * PR[i] * 1.05, y = PY[i] + Math.sin(g) * PR[i] * 1.05, r = m.r * (0.34 + ((m.id + q) % 3) * 0.08);
    c.strokeStyle = '#d9d2b8'; c.lineWidth = Math.max(0.6, m.r * 0.14); c.beginPath(); c.moveTo(PX[i], PY[i]); c.lineTo(x, y); c.stroke();
    c.fillStyle = 'rgba(150,255,214,0.22)'; c.beginPath(); c.arc(x, y, r * 1.8, 0, 7); c.fill();
    c.beginPath(); c.arc(x, y, r, 0, 7); ink(c, q & 1 ? '#7fe3c0' : '#c9f27a', '#2e6a56', Math.max(0.4, m.r * 0.06));
  }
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
  c.lineCap = 'round'; c.lineJoin = 'round';                       // no clipping or wide rim strokes: those made close shots drag
  const s = -Math.sin(PA[0]) * LX + Math.cos(PA[0]) * LY < 0 ? -1 : 1;          // which flank faces the light
  const ridge = (off, wd, col) => { c.strokeStyle = col; c.lineWidth = m.r * wd; c.beginPath(); for (let i = 0; i < n; i++) { const x = PX[i] - Math.sin(PA[i]) * PR[i] * off * s, y = PY[i] + Math.cos(PA[i]) * PR[i] * off * s; if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); };
  ridge(0.24, 0.42, 'rgba(255,244,222,0.15)');
  if (k.fine) {
    c.strokeStyle = 'rgba(12,8,12,0.28)'; c.lineWidth = Math.max(0.35, m.r * 0.07); c.beginPath();
    for (let i = 1; i < n; i++) { const a = PA[i], x = PX[i], y = PY[i], sx = -Math.sin(a) * PR[i] * 0.82, sy = Math.cos(a) * PR[i] * 0.82, bx = Math.cos(a) * PR[i] * 0.42, by = Math.sin(a) * PR[i] * 0.42; c.moveTo(x + sx - bx, y + sy - by); c.quadraticCurveTo(x + bx, y + by, x - sx - bx, y - sy - by); }
    c.stroke();
    for (const dark of [true, false]) {
      c.fillStyle = dark ? 'rgba(14,9,6,0.24)' : 'rgba(255,238,205,0.2)'; c.beginPath();
      for (let q = dark ? 0 : 1; q < 11 * n && q < 56; q += 2) { const d = MOTTLE[(q + m.id * 7) & 63], i = Math.min(n - 1, (d[0] * n) | 0), along = (d[2] - 0.5) * PR[i] * 0.9; dot(c, PX[i] - Math.sin(PA[i]) * PR[i] * d[1] * 0.85 + Math.cos(PA[i]) * along, PY[i] + Math.cos(PA[i]) * PR[i] * d[1] * 0.85 + Math.sin(PA[i]) * along, PR[i] * (0.05 + d[3] * d[3] * 0.15)); }
      c.fill();
    }
  }
}
export const tonesOf = k => tones(k);
export function drawBodyPlan(k) {
  const { c, m, n, PR } = k, T = tones(k), role = dietRole(m);
  if (role === HUNTER && k.detail) barbs(k);
  if (role === LEAF && tierOf(m) === 0 && k.detail) petals(k, T);
  plan(m.style).draw(k, T);
  if (k.hairy && !k.film) flesh(k);            // only for a close look by hand: director mode needs every millisecond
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
