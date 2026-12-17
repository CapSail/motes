// The little people and everything around them, painted over the globe. Each thing is upright on the screen, as if you
// were looking down at an angle, and dims with the sun on its own patch of ground.
import { WORDS, TI } from './brain.js';
import { height, moisture, dist } from './world.js';

const TAU = 6.2832;
const ball = (c, x, y, r, fill) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = fill; c.fill(); };
const oval = (c, x, y, a, b, rot, fill) => { c.beginPath(); c.ellipse(x, y, a, b, rot, 0, TAU); c.fillStyle = fill; c.fill(); };
const line = (c, pts, col, w) => { c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
export const BERRY = ['#ff4d5e', '#4f9bff', '#ffc933', '#b46bff'];
export const skin = (hue, l = 66, s = 72) => `hsl(${hue | 0} ${s}% ${l}%)`;

// a person, feet at (x, y). s is half their height in pixels
export function person(c, m, x, y, s, dir, t, day, now) {
  if (m.onBoat) return body_(c, m, x, y - s * 0.25 + Math.sin(t * 2.3 + m.boat) * s * 0.07, s * 0.85, dir, t, day, now);
  if (!m.wet) return body_(c, m, x, y, s, dir, t, day, now);
  if (m.raft) {                                             // afloat on a few lashed logs
    const lit = 0.7 + 0.3 * day, bob = Math.sin(t * 2.1 + m.id) * s * 0.08;
    c.strokeStyle = 'rgba(220,248,255,.6)'; c.lineWidth = Math.max(1, s * 0.1); c.beginPath(); c.ellipse(x - dir * s * 0.5, y + bob + s * 0.12, s * 1.5, s * 0.46, 0, 0, TAU); c.stroke();
    c.lineCap = 'round';
    for (let k = 0; k < 3; k++) line(c, [x - s * 1.1, y - s * 0.22 + k * s * 0.24 + bob, x + s * 1.1, y - s * 0.22 + k * s * 0.24 + bob], `hsl(28 ${40 + k * 4}% ${(30 + (k % 2) * 8) * lit}%)`, s * 0.26);
    for (const q of [-0.65, 0.65]) line(c, [x + q * s, y - s * 0.34 + bob, x + q * s, y + s * 0.38 + bob], `hsl(45 40% ${55 * lit}%)`, Math.max(1, s * 0.09));
    return body_(c, m, x, y - s * 0.12 + bob, s, dir, t, day, now);
  }
  // swimming, or floundering: only what is above the water shows
  c.save(); c.beginPath(); c.rect(x - s * 5, y - s * 8, s * 10, s * 7.4); c.clip();
  body_(c, m, x, y + s * 0.35, s, dir, t, day, now); c.restore();
  c.strokeStyle = 'rgba(220,248,255,.75)'; c.lineWidth = Math.max(1, s * 0.1);
  for (const k of [0, 0.5]) { const q = (t * 0.7 + k + m.id * 0.37) % 1; c.globalAlpha = 1 - q; c.beginPath(); c.ellipse(x, y - s * 0.6, s * (0.7 + q * 0.9), s * (0.22 + q * 0.28), 0, 0, TAU); c.stroke(); }
  c.globalAlpha = 1;
}
// the bodies evolution comes up with are drawn on top of the basic person
function body_(c, m, x, y, s, dir, t, day, now) {
  const g = m.mind.g, has = k => (g.traits & TI[k]) !== 0, big = 1 + Math.max(0, Math.min(g.n - 3, 26)) * 0.014, lit = 0.7 + 0.3 * day, hue = g.hue;
  const body = skin(hue, 62 * lit, 70), dark = skin(hue, 24 * lit + 4, 45), pale = skin(hue, 82 * lit, 75), deep = skin((hue + 40) % 360, 44 * lit, 60);
  const knows = k => !!m.skills?.has(k), drumming = m.drum > now, dancing = !drumming && m.dance > now, eureka = m.act === 'idea' && now - m.actT < 2.5;
  const act = now - m.actT < 0.9 ? m.act : null, walking = !m.asleep && m.v > 0.004, ph = m.walk;
  const young = Math.min(1, 0.62 + m.age / 260); s *= young;
  c.lineCap = 'round'; c.lineJoin = 'round';
  if (g.star) { const pulse = 0.5 + 0.5 * Math.sin(t * 2.4 + m.id); glow(c, x, y - s * 0.9, s * (2.6 + pulse * 0.5), '255,214,92', 0.42 + pulse * 0.16); }
  if (m.sick > now) glow(c, x, y - s * 0.9, s * 1.9, '130,255,90', 0.3 + 0.1 * Math.sin(t * 5 + m.id));
  if (has('glow') && day < 0.75) glow(c, x, y - s, s * 3.2, `${hueRgb(hue + 90)}`, (0.75 - day) * 0.7);
  let bob = walking ? Math.abs(Math.sin(ph)) * s * 0.16 : Math.sin(t * 2 + m.id) * s * 0.035;
  if (act === 'happy' || act === 'love') bob += Math.abs(Math.sin((now - m.actT) * 12)) * s * 0.7;
  if (dancing) { bob += Math.abs(Math.sin(t * 7 + m.id)) * s * 0.45; x += Math.sin(t * 3.5 + m.id) * s * 0.28; }
  if (eureka) bob += Math.abs(Math.sin((now - m.actT) * 9)) * s * 0.6;
  if (act === 'hurt' || act === 'sick') x += Math.sin(t * 45) * s * 0.1;
  else if (m.sick > now) x += Math.sin(t * 22 + m.id) * s * 0.05;
  if (m.asleep) {                                            // curled up
    oval(c, x, y - s * 0.42, s * 0.9, s * 0.5, 0, body); ball(c, x + dir * s * 0.62, y - s * 0.55, s * 0.5, body);
    line(c, [x + dir * s * 0.62, y - s * 0.55, x + dir * s * 0.86, y - s * 0.55], dark, Math.max(1, s * 0.1));
    if (s > 7) { c.fillStyle = pale; c.font = `700 ${s * 0.55}px system-ui`; const z = (t * 0.6 + m.id * 0.3) % 1; c.globalAlpha = 1 - z; c.fillText('z', x + dir * s * (0.9 + z * 0.6), y - s * (1.1 + z)); c.globalAlpha = 1; }
    return;
  }
  const hip = y - s * 0.55 - bob, hx = x + dir * s * 0.12, head = y - s * 1.5 - bob - s * (big - 1) * 0.5, hr = s * 0.68 * big;
  const swing = walking ? Math.sin(ph) : 0;
  if (g.tail) { c.beginPath(); c.moveTo(x - dir * s * 0.35, hip); c.quadraticCurveTo(x - dir * s * 1.1, hip + s * 0.1, x - dir * s * 1.0, hip - s * (0.55 + Math.sin(t * 3 + m.id) * 0.18)); c.strokeStyle = deep; c.lineWidth = s * 0.19; c.stroke(); }
  if (knows('basket')) {
    const bx = x - dir * s * 0.62, by = hip - s * 0.35;
    for (let i = 0; i < m.stash; i++) ball(c, bx + (i - 1) * s * 0.18, by - s * 0.3, s * 0.15, BERRY[(m.id + i) % 3]);
    c.beginPath(); c.moveTo(bx - s * 0.36, by - s * 0.28); c.lineTo(bx + s * 0.36, by - s * 0.28); c.lineTo(bx + s * 0.24, by + s * 0.34); c.lineTo(bx - s * 0.24, by + s * 0.34); c.closePath(); c.fillStyle = `hsl(34 58% ${42 * lit}%)`; c.fill();
    line(c, [bx - s * 0.32, by - s * 0.06, bx + s * 0.32, by - s * 0.06], `hsl(34 50% ${28 * lit}%)`, Math.max(1, s * 0.08));
  }
  if (has('wings')) for (const q of [-1, 1]) { const flap = Math.sin(t * (walking ? 16 : 5) + m.id) * 0.35; c.save(); c.translate(x + q * s * 0.3, hip - s * 0.5); c.rotate(q * (-0.55 + flap)); oval(c, q * s * 0.55, 0, s * 0.66, s * 0.3, 0, `rgba(205,235,255,${0.55 + 0.2 * lit})`); line(c, [0, 0, q * s * 1.0, -s * 0.04], 'rgba(90,130,200,.8)', Math.max(1, s * 0.06)); c.restore(); }
  if (has('spikes')) for (let k = 0; k < 5; k++) { const a = -1.9 + k * 0.52, bx = x - dir * Math.cos(a) * s * 0.46, by = hip - s * 0.2 + Math.sin(a) * s * 0.56; c.beginPath(); c.moveTo(bx - s * 0.04, by - s * 0.14); c.lineTo(bx - dir * s * 0.46, by - s * 0.1); c.lineTo(bx - s * 0.02, by + s * 0.14); c.fillStyle = skin((hue + 40) % 360, 78 * lit, 35); c.fill(); }
  for (const q of [-1, 1]) {                                 // legs
    const fx = x + q * s * 0.2 + dir * swing * q * s * 0.34, fy = y - Math.max(0, walking ? Math.cos(ph) * q : 0) * s * 0.18;
    line(c, [x + q * s * 0.17, hip, fx, fy], dark, s * 0.24);
    if (has('swim')) { c.beginPath(); c.moveTo(fx - dir * s * 0.1, fy - s * 0.1); c.lineTo(fx + dir * s * 0.46, fy - s * 0.12); c.lineTo(fx + dir * s * 0.34, fy + s * 0.02); c.lineTo(fx + dir * s * 0.44, fy + s * 0.14); c.lineTo(fx - dir * s * 0.1, fy + s * 0.1); c.closePath(); c.fillStyle = `hsl(188 85% ${52 * lit}%)`; c.fill(); }
    else oval(c, fx + dir * s * 0.07, fy, s * 0.18, s * 0.1, 0, dark);
  }
  line(c, [x - s * 0.34, hip - s * 0.42, x - s * 0.62 - dir * swing * s * 0.2, hip - s * 0.04], deep, s * 0.18);   // far arm
  if (has('fur')) { const f = skin(hue, 76 * lit, 55); for (let k = 0; k < 11; k++) { const a = k / 11 * TAU; ball(c, x + Math.cos(a) * s * 0.5, hip - s * 0.2 + Math.sin(a) * s * 0.58, s * 0.17, f); } }
  oval(c, x, hip - s * 0.2, s * 0.52, s * 0.62, 0, body);
  oval(c, x + dir * s * 0.1, hip - s * 0.08, s * 0.28, s * 0.38, 0, pale);
  if (m.wear) {
    const h = (m.cloth + 200) % 360, cloth = `hsl(${h} 62% ${46 * lit}%)`, trim = `hsl(${h} 70% ${72 * lit}%)`;
    if (m.wear >= 3) { c.beginPath(); c.moveTo(x - dir * s * 0.3, hip - s * 0.62); c.quadraticCurveTo(x - dir * s * 0.95, hip - s * 0.2, x - dir * s * 0.66, hip + s * 0.28); c.lineTo(x - dir * s * 0.24, hip + s * 0.1); c.closePath(); c.fillStyle = `hsl(${h} 58% ${32 * lit}%)`; c.fill(); }
    c.beginPath(); c.moveTo(x - s * 0.45, hip - s * 0.42); c.lineTo(x + s * 0.45, hip - s * 0.42); c.lineTo(x + s * 0.6, hip + s * 0.22); c.quadraticCurveTo(x, hip + s * 0.42, x - s * 0.6, hip + s * 0.22); c.closePath(); c.fillStyle = cloth; c.fill();
    line(c, [x - s * 0.5, hip - s * 0.06, x + s * 0.5, hip - s * 0.06], trim, Math.max(1, s * 0.11));
    if (m.wear >= 2) line(c, [x - s * 0.34, hip - s * 0.5, x, hip - s * 0.38, x + s * 0.34, hip - s * 0.5], trim, Math.max(1, s * 0.16));
  }
  if (has('sun')) for (let k = 0; k < 7; k++) { const a = Math.PI * (0.86 + k * 0.214) + Math.sin(t * 1.5 + k + m.id) * 0.05; oval(c, hx + Math.cos(a) * hr * 1.12, head + Math.sin(a) * hr * 1.12, s * 0.34, s * 0.16, a, `hsl(${100 + (k % 2) * 22} 62% ${(42 + (k % 2) * 8) * lit}%)`); }
  if (has('fur')) { const f = skin(hue, 76 * lit, 55); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; ball(c, hx + Math.cos(a) * hr, head + Math.sin(a) * hr, s * 0.17, f); } }
  // ears
  if (g.ears === 1) for (const q of [-1, 1]) { ball(c, hx + q * s * 0.58, head - s * 0.34, s * 0.25, body); ball(c, hx + q * s * 0.58, head - s * 0.34, s * 0.12, deep); }
  else if (g.ears === 2) for (const q of [-1, 1]) { c.beginPath(); c.moveTo(hx + q * s * 0.3, head - s * 0.45); c.lineTo(hx + q * s * 0.92, head - s * 0.86 - Math.sin(t * 1.7 + m.id + q) * s * 0.05); c.lineTo(hx + q * s * 0.66, head - s * 0.1); c.closePath(); c.fillStyle = body; c.fill(); }
  ball(c, hx, head, hr, body);
  // what grows on top
  const top = head - hr * 0.94, sway = Math.sin(t * 2.2 + m.id) * s * 0.12 - dir * (walking ? s * 0.14 : 0);
  if (g.crest === 0) { line(c, [hx, top, hx + sway, top - s * 0.42], skin(100, 34 * lit, 55), s * 0.11); oval(c, hx + sway + s * 0.2, top - s * 0.47, s * 0.26, s * 0.13, -0.5, skin(105, 52 * lit, 60)); oval(c, hx + sway - s * 0.2, top - s * 0.45, s * 0.22, s * 0.11, 0.5, skin(105, 44 * lit, 60)); }
  else if (g.crest === 1) { for (const q of [-1, 1]) { line(c, [hx + q * s * 0.2, top + s * 0.1, hx + q * s * 0.42 + sway, top - s * 0.46], dark, s * 0.09); ball(c, hx + q * s * 0.42 + sway, top - s * 0.46, s * 0.13, skin((hue + 180) % 360, 70 * lit, 90)); } }
  else if (g.crest === 2) { for (let k = -2; k <= 2; k++) line(c, [hx + k * s * 0.18, top + s * 0.14, hx + k * s * 0.27 + sway, top - s * (0.3 - Math.abs(k) * 0.07)], deep, s * 0.16); }
  else if (g.crest === 3) { for (const q of [-1, 1]) { c.beginPath(); c.moveTo(hx + q * s * 0.2, top + s * 0.1); c.quadraticCurveTo(hx + q * s * 0.55, top - s * 0.2, hx + q * s * 0.38, top - s * 0.42); c.quadraticCurveTo(hx + q * s * 0.28, top - s * 0.1, hx + q * s * 0.48, top + s * 0.2); c.fillStyle = skin(42, 80 * lit, 55); c.fill(); } }
  else { oval(c, hx, top + s * 0.08, s * 0.52, s * 0.24, 0, deep); ball(c, hx + sway * 0.5, top - s * 0.14, s * 0.14, pale); }
  // eyes look where they are going, and blink
  const blink = (t * 0.45 + m.id * 0.173) % 1 < 0.04, ex = hx + dir * s * 0.17;
  const eye = has('far') ? 1.45 : has('night') ? 1.22 : 1;
  if (has('night') && day < 0.6) for (const q of [-1, 1]) glow(c, ex + q * s * 0.25 * eye, head, s * 0.75, '210,255,90', (0.6 - day) * 1.1);
  for (const q of [-1, 1]) {
    const px = ex + q * s * 0.25 * (eye > 1 ? 1.12 : 1);
    if (blink || act === 'eat' || act === 'happy') { c.beginPath(); c.arc(px, head, s * 0.14, act === 'happy' ? Math.PI : 0, act === 'happy' ? TAU : Math.PI); c.strokeStyle = dark; c.lineWidth = s * 0.1; c.stroke(); continue; }
    oval(c, px, head - s * 0.02, s * 0.19 * eye, s * 0.23 * eye, 0, has('night') ? '#e4ff5c' : '#fff');
    if (has('night')) oval(c, px + dir * s * 0.05, head, s * 0.05 * eye, s * 0.17 * eye, 0, '#1b1230'); else ball(c, px + dir * s * 0.06, head + s * 0.01, s * 0.12 * eye, '#1b1230');
    ball(c, px + dir * s * 0.02, head - s * 0.06 * eye, s * 0.045 * eye, '#fff');
    if (has('far')) { c.beginPath(); c.arc(px, head - s * 0.02, s * 0.27, 0, TAU); c.strokeStyle = dark; c.lineWidth = Math.max(1, s * 0.05); c.stroke(); }
  }
  const speaking = m.said && now - m.said.t < 0.7;
  if (speaking || act === 'eat') oval(c, ex, head + s * 0.36, s * 0.12, s * (0.05 + Math.abs(Math.sin(t * 14)) * 0.12), 0, dark);
  // near arm, and whatever it is doing
  let ax = x + s * 0.62 * dir + swing * dir * s * 0.18, ay = hip - s * 0.02;
  if (act === 'eat' || act === 'sick') { ax = ex; ay = head + s * 0.42; }
  else if (act === 'share') { ax = x + dir * s * 1.0; ay = hip - s * 0.4; }
  else if (act === 'hit' || act === 'build' || act === 'wave') { const a = Math.sin((now - m.actT) * 16); ax = x + dir * s * (0.8 + a * 0.3); ay = hip - s * (0.7 + a * 0.5); }
  if (dancing || eureka) { const a = Math.sin(t * 9 + m.id); ax = x + dir * s * (0.75 + a * 0.15); ay = head - s * (0.25 + a * 0.2); }
  if (drumming) {
    const dx = x + dir * s * 0.82, beat = Math.sin(t * 13) > 0;
    oval(c, dx, y - s * 0.3, s * 0.46, s * 0.38, 0, `hsl(14 55% ${36 * lit}%)`); oval(c, dx, y - s * 0.6, s * 0.46, s * 0.18, 0, `hsl(40 55% ${78 * lit}%)`);
    ax = dx - dir * s * 0.16; ay = y - s * (beat ? 0.66 : 1.05);
    line(c, [x - dir * s * 0.1, hip - s * 0.42, dx + dir * s * 0.18, y - s * (beat ? 1.05 : 0.66)], body, s * 0.2);
    c.fillStyle = '#fff3b0'; c.font = `${s * 0.75}px system-ui`;
    for (const k of [0, 0.5]) { const q = (t * 0.8 + k + m.id * 0.31) % 1; c.globalAlpha = 1 - q; c.fillText(k ? '♫' : '♪', x + Math.sin(q * 6 + k * 7) * s * 1.2, head - s * (0.6 + q * 2.2)); }
    c.globalAlpha = 1;
  }
  const spearing = knows('spear') && !m.carry && !drumming && !dancing;
  if (spearing) {
    const thrust = act === 'hit', px = thrust ? ax - dir * s * 0.5 : ax, py = thrust ? ay : ay + s * 0.5, qx = thrust ? ax + dir * s * 1.2 : ax + dir * s * 0.16, qy = thrust ? ay - s * 0.2 : ay - s * 1.9;
    line(c, [px, py, qx, qy], `hsl(30 42% ${44 * lit}%)`, Math.max(1, s * 0.13));
    const L = Math.hypot(qx - px, qy - py) || 1, ux = (qx - px) / L, uy = (qy - py) / L;
    c.beginPath(); c.moveTo(qx + ux * s * 0.42, qy + uy * s * 0.42); c.lineTo(qx - uy * s * 0.18, qy + ux * s * 0.18); c.lineTo(qx + uy * s * 0.18, qy - ux * s * 0.18); c.closePath(); c.fillStyle = `hsl(210 20% ${82 * lit}%)`; c.fill();
  }
  line(c, [x + dir * s * 0.3, hip - s * 0.42, ax, ay], body, s * 0.2); ball(c, ax, ay, s * 0.13, pale);
  if (act === 'heal' || act === 'wave') { c.font = `700 ${s * 0.8}px system-ui`; c.fillStyle = act === 'heal' ? '#7dffb0' : '#ffd0a0'; c.fillText(act === 'heal' ? '✚' : '?', ax + dir * s * 0.3, ay - s * 0.6 - Math.abs(Math.sin((now - m.actT) * 6)) * s * 0.3); }
  if (m.carry) {
    if (m.carry.wood) { line(c, [ax - s * 0.5, ay + s * 0.2, ax + s * 0.5, ay - s * 0.35], skin(28, 34 * lit, 50), s * 0.2); line(c, [ax + s * 0.1, ay - s * 0.14, ax + s * 0.2, ay - s * 0.45], skin(28, 34 * lit, 50), s * 0.12); }
    else if (m.carry.stone) { ball(c, ax, ay - s * 0.18, s * 0.26, `hsl(220 8% ${58 * lit}%)`); ball(c, ax - s * 0.08, ay - s * 0.26, s * 0.08, `hsl(220 10% ${80 * lit}%)`); }
    else ball(c, ax, ay - s * 0.16, s * 0.19, BERRY[m.carry.seed]);
  }
  if (m.fav) { c.fillStyle = '#ffd34d'; c.font = `${s * 0.7}px system-ui`; c.fillText('★', hx, head - s * 1.45); }
}

// what is on their mind, read straight out of their head
export function thought(c, x, y, r, icon, dot, t, id) {
  const yy = y + Math.sin(t * 2.4 + id) * r * 0.12;
  c.fillStyle = 'rgba(255,255,255,.94)';
  ball(c, x - r * 0.75, yy + r * 1.5, r * 0.2, c.fillStyle); ball(c, x - r * 0.35, yy + r * 1.05, r * 0.32, c.fillStyle); ball(c, x, yy, r, c.fillStyle);
  if (dot) { ball(c, x, yy, r * 0.5, dot); ball(c, x - r * 0.16, yy - r * 0.16, r * 0.14, '#fff'); return; }
  c.font = `${r * 1.15}px system-ui`; c.fillStyle = '#111'; c.fillText(icon, x, yy + r * 0.08);
}
export function stone(c, x, y, s, k, day) {
  const lit = 0.55 + 0.45 * day, h = s * (1.5 + (k % 3) * 0.28), w = s * 0.42;
  oval(c, x, y, w * 1.25, w * 0.4, 0, 'rgba(0,0,0,.22)');
  c.beginPath(); c.moveTo(x - w, y); c.lineTo(x - w * 0.82, y - h * 0.78); c.quadraticCurveTo(x - w * 0.2, y - h * 1.08, x + w * 0.74, y - h * 0.82); c.lineTo(x + w, y); c.closePath(); c.fillStyle = `hsl(220 10% ${(52 + (k % 2) * 8) * lit}%)`; c.fill();
  line(c, [x - w * 0.5, y - h * 0.15, x - w * 0.42, y - h * 0.74], `hsl(220 14% ${72 * lit}%)`, Math.max(1, w * 0.22));
}
export function lantern(c, x, y, s, hue) {
  glow(c, x, y, s * 4, '255,170,80', 0.55);
  oval(c, x, y, s * 0.82, s, 0, '#ffb35c'); oval(c, x, y + s * 0.12, s * 0.44, s * 0.62, 0, '#fff1c2');
  line(c, [x - s * 0.5, y + s, x + s * 0.5, y + s], skin(hue, 45, 60), Math.max(1, s * 0.22));
}

export function bubble(c, x, y, word, hue, age) {
  const k = Math.min(1, age * 7), fade = Math.min(1, (1.6 - age) * 2); if (fade <= 0) return;
  c.globalAlpha = fade; c.font = `800 ${13 * (0.7 + 0.3 * k)}px system-ui,sans-serif`;
  const w = c.measureText(WORDS[word]).width + 14, yy = y - age * 7;
  c.fillStyle = '#fff'; c.beginPath(); if (c.roundRect) c.roundRect(x - w / 2, yy - 20, w, 20, 10); else c.rect(x - w / 2, yy - 20, w, 20); c.moveTo(x - 4, yy - 1); c.lineTo(x, yy + 6); c.lineTo(x + 5, yy - 1); c.fill();
  c.fillStyle = hue === null ? '#7a5200' : skin(hue, 30, 70); c.fillText(WORDS[word], x, yy - 9.5); c.globalAlpha = 1;
}

export function hunter(c, h, x, y, s, dir, t, day) {
  const a = !!h.alpha, lit = 0.7 + 0.3 * day, fur = a ? `hsl(350 34% ${17 * lit + 4}%)` : `hsl(280 30% ${20 * lit + 5}%)`, spine = a ? `hsl(2 80% ${46 * lit}%)` : `hsl(330 55% ${34 * lit}%)`, ph = h.walk;
  if (a) { s *= 1.5; glow(c, x, y - s * 0.8, s * (2.5 + 0.25 * Math.sin(t * 3)), '255,50,40', 0.34); }
  c.lineCap = 'round';
  for (let k = 0; k < 4; k++) { const bx = x + (k - 1.5) * s * 0.55, sw = Math.sin(ph + k * 1.9) * s * 0.3; line(c, [bx, y - s * 0.6, bx + sw * 0.5 + (k < 2 ? -1 : 1) * s * 0.18, y - s * 0.35, bx + sw, y], fur, s * 0.2); }
  c.beginPath(); c.moveTo(x - dir * s * 0.9, y - s * 0.8); c.quadraticCurveTo(x - dir * s * 1.9, y - s * 0.6, x - dir * s * 1.8, y - s * (1.4 + Math.sin(t * 4 + h.id) * 0.2)); c.strokeStyle = fur; c.lineWidth = s * 0.25; c.stroke();
  oval(c, x, y - s * 0.78, s * 1.15, s * 0.62, 0, fur);
  for (let k = 0; k < 5; k++) { const bx = x + (k - 2) * s * 0.38; c.beginPath(); c.moveTo(bx - s * 0.16, y - s * 1.28); c.lineTo(bx - dir * s * 0.1, y - s * (1.8 - Math.abs(k - 2) * 0.12)); c.lineTo(bx + s * 0.16, y - s * 1.28); c.fillStyle = spine; c.fill(); }
  const hx = x + dir * s * 1.1, hy = y - s * 0.9;
  ball(c, hx, hy, s * 0.55, fur);
  for (const q of [-1, 1]) { c.beginPath(); c.moveTo(hx + q * s * 0.15, hy - s * 0.4); c.lineTo(hx + q * s * 0.5, hy - s * 0.95); c.lineTo(hx + q * s * 0.52, hy - s * 0.2); c.fill(); }
  for (const q of [-1, 1]) { oval(c, hx + dir * s * 0.14 + q * s * 0.2, hy - s * 0.1, s * 0.13, s * 0.08, q * 0.35, a ? '#ff2a1a' : '#ffe14d'); }
  c.fillStyle = '#f6efe2'; for (let k = 0; k < 4; k++) { const bx = hx + dir * s * 0.05 + (k - 1.5) * s * 0.16; c.beginPath(); c.moveTo(bx - s * 0.06, hy + s * 0.2); c.lineTo(bx, hy + s * 0.42); c.lineTo(bx + s * 0.06, hy + s * 0.2); c.fill(); }
}

export function bush(c, b, x, y, s, day, t) {
  const lit = 0.64 + 0.36 * day; s *= b.size;
  if (b.sea) {                                               // lily pads out in the shallows
    const bob = Math.sin(t * 1.4 + b.p[0] * 90) * s * 0.07;
    for (const [dx, dy, r] of [[-0.55, 0.05, 0.62], [0.5, 0.15, 0.55], [0.02, -0.32, 0.5]]) { c.beginPath(); c.moveTo(x + dx * s, y + dy * s + bob); c.ellipse(x + dx * s, y + dy * s + bob, r * s, r * s * 0.55, 0, -1.2, 4.6); c.fillStyle = `hsl(155 52% ${34 * lit}%)`; c.fill(); }
    for (let i = 0; i < b.n; i++) { const a = i * 2.1 + 0.4; ball(c, x + Math.cos(a) * s * 0.42, y - s * 0.2 + Math.sin(a) * s * 0.22 + bob, s * 0.24, BERRY[b.c]); ball(c, x + Math.cos(a) * s * 0.42 - s * 0.07, y - s * 0.27 + Math.sin(a) * s * 0.22 + bob, s * 0.07, 'rgba(255,255,255,.8)'); }
    return;
  }
  if (b.tree) {
    const sway = Math.sin(t * 1.1 + b.p[0] * 90) * s * 0.08;
    line(c, [x, y, x, y - s * 1.2], `hsl(26 36% ${24 * lit}%)`, s * 0.34);
    for (const [dx, dy, r, l] of [[-0.55, -1.35, 0.7, 24], [0.55, -1.4, 0.68, 27], [0, -1.95, 0.82, 33], [0.1, -1.45, 0.62, 30]]) ball(c, x + dx * s + sway, y + dy * s, r * s, `hsl(142 40% ${l * lit}%)`);
    ball(c, x - s * 0.2 + sway, y - s * 2.2, s * 0.3, `hsl(120 44% ${44 * lit}%)`);
    return;
  }
  for (const [dx, dy, r, l] of [[-0.45, -0.3, 0.46, 28], [0.45, -0.3, 0.46, 31], [0, -0.6, 0.56, 36]]) ball(c, x + dx * s, y + dy * s, r * s, `hsl(128 42% ${l * lit}%)`);
  const spots = [[-0.4, -0.45], [0.38, -0.5], [0.02, -0.88]];
  for (let k = 0; k < b.n; k++) { const [dx, dy] = spots[k]; ball(c, x + dx * s, y + dy * s, s * 0.22, BERRY[b.c]); ball(c, x + dx * s - s * 0.07, y + dy * s - s * 0.07, s * 0.07, 'rgba(255,255,255,.85)'); }
}

export function fire(c, x, y, s, t, seed) {
  for (const [dx, dy] of [[-0.6, 0], [0.6, 0], [-0.25, 0.18], [0.28, 0.18]]) ball(c, x + dx * s, y + dy * s, s * 0.22, '#6d6660');
  for (const [col, k] of [['#e8451f', 1], ['#ff9b22', 0.68], ['#ffe780', 0.38]]) {
    c.beginPath();
    for (let q = -1; q <= 1; q++) { const bx = x + q * s * 0.3, h = s * (1.2 + 0.45 * Math.sin(t * 12 + seed + q * 2.1)) * k * (q ? 0.75 : 1.15), w = s * 0.34 * (0.5 + k * 0.5), lean = Math.sin(t * 7 + seed + q) * s * 0.22; c.moveTo(bx - w, y); c.quadraticCurveTo(bx - w * 0.8, y - h * 0.5, bx + lean, y - h); c.quadraticCurveTo(bx + w * 0.8, y - h * 0.4, bx + w, y); }
    c.fillStyle = col; c.fill();
  }
}
export function glow(c, x, y, r, rgb, a) {
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
}
export { ball, oval, line };

// ---------- the little things on the ground: only scenery, so it is made here and never saved ----------
const BLADES = [[-0.35, 1.05, -0.75], [0, 1.55, 0.1], [0.35, 0.95, 0.8]];
export function makeDecor(seed) {
  let s = seed >>> 0 || 1;
  const rnd = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  const N = 16, cells = new Map(), key = (x, y, z) => x + 40 * (y + 40 * z);
  for (let k = 0; k < 70000; k++) {
    const z = rnd() * 2 - 1, a = rnd() * TAU, q = Math.sqrt(1 - z * z), p = [Math.cos(a) * q, z, Math.sin(a) * q], h = height(seed, p);
    const roll = rnd(), size = 0.6 + rnd() * 0.8, tint = rnd();
    if (h <= 0.003) { if (h < -0.05 && roll < 0.035) { const c = key(((p[0] + 1) * N) | 0, ((p[1] + 1) * N) | 0, ((p[2] + 1) * N) | 0); let list = cells.get(c); if (!list) cells.set(c, list = []); list.push({ p, kind: 5, size, tint }); } continue; }
    const m = moisture(seed, p), lat = Math.abs(p[1]);
    let kind = 0;                                                         // grass
    if (h > 0.4 || lat > 0.86) { if (roll > 0.3) continue; kind = 3; }     // pebbles up high and in the cold
    else if (h < 0.025) { if (roll > 0.25) continue; kind = 3; }
    else if (m < 0.4) { if (roll > 0.35) continue; kind = roll < 0.12 ? 3 : 4; }
    else if (roll < 0.1) kind = 1;                                        // flower
    else if (roll < 0.15) kind = 3;
    else if (m > 0.56 && roll < 0.32) kind = 2;                            // fern
    const c = key(((p[0] + 1) * N) | 0, ((p[1] + 1) * N) | 0, ((p[2] + 1) * N) | 0);
    let list = cells.get(c); if (!list) cells.set(c, list = []);
    list.push({ p, kind, size, tint });
  }
  return {
    // Grass and ferns go into a handful of shared paths, so a whole meadow costs a few strokes.
    draw(c, proj, cam, reach, R, dayAt, t, W, H) {
      const fade = Math.min(1, (R - 1500) / 700); if (fade <= 0) return;      // too small to see from higher up
      const u = R * 0.0034, lo = i => Math.max(0, ((cam.c[i] - reach + 1) * N) | 0), hi = i => ((cam.c[i] + reach + 1) * N) | 0;
      const grass = [new Path2D(), new Path2D(), new Path2D(), new Path2D(), new Path2D(), new Path2D()], ferns = [new Path2D(), new Path2D()], rest = [], flies = [];
      for (let x = lo(0); x <= hi(0); x++) for (let y = lo(1); y <= hi(1); y++) for (let z = lo(2); z <= hi(2); z++) {
        const list = cells.get(key(x, y, z)); if (!list) continue;
        for (const d of list) {
          const q = proj(d.p); if (q[2] < 0.2 || q[0] < -20 || q[0] > W + 20 || q[1] < -20 || q[1] > H + 20) continue;
          const X = q[0], Y = q[1], k = u * d.size, day = dayAt(d.p), sway = Math.sin(t * 1.6 + d.tint * 30) * k * 0.25;
          if (d.kind === 5) { rest.push([d, X, Y, k, 0.6 + 0.4 * day, 0]); continue; }
          if ((d.tint * 97) % 1 < (day > 0.65 && d.kind === 1 ? 0.3 : day < 0.35 && d.kind !== 1 ? 0.05 : 0)) flies.push([d, X, Y, k, day]);
          if (d.kind === 0) { const g = grass[(day < 0.5 ? 0 : 3) + ((d.tint * 3) | 0)]; for (const [dx, dy, lean] of BLADES) { g.moveTo(X + dx * k, Y); g.quadraticCurveTo(X + dx * k, Y - dy * k * 0.7, X + (dx + lean) * k + sway, Y - dy * k); } }
          else if (d.kind === 2) { const g = ferns[day < 0.5 ? 0 : 1]; for (let i = -2; i <= 2; i++) { g.moveTo(X, Y); g.quadraticCurveTo(X + i * k * 0.6, Y - k * 2.1 + Math.abs(i) * k * 0.4, X + i * k * 1.25 + sway, Y - k * 1.1 + Math.abs(i) * k * 0.45); } }
          else rest.push([d, X, Y, k, 0.6 + 0.4 * day, sway]);
        }
      }
      c.save(); c.globalAlpha = fade; c.lineCap = 'round';
      c.lineWidth = Math.max(1, u * 0.2);
      grass.forEach((g, i) => { const lit = i < 3 ? 0.68 : 1, tint = (i % 3 + 0.5) / 3; c.strokeStyle = `hsla(${80 + tint * 50} 46% ${33 * lit + tint * 11}% / .8)`; c.stroke(g); });
      c.lineWidth = Math.max(1, u * 0.32);
      ferns.forEach((g, i) => { c.strokeStyle = `hsl(145 45% ${28 * (i ? 1 : 0.68)}%)`; c.stroke(g); });
      for (const [d, X, Y, k, lit, sway] of rest) {
        if (d.kind === 5) {                                     // something lives under there, and now and then it jumps
          const q = (t / 11 + d.tint * 7) % 1;
          if (q > 0.12) continue;
          const a = q / 0.12, fx = X + (a - 0.5) * k * 6, fy = Y - Math.sin(a * Math.PI) * k * 4;
          c.strokeStyle = `rgba(225,250,255,${0.7 * (1 - a)})`; c.lineWidth = Math.max(1, k * 0.2); c.beginPath(); c.ellipse(X - k * 3, Y, k * (0.6 + a * 2.4), k * (0.24 + a * 0.9), 0, 0, TAU); c.stroke();
          oval(c, fx, fy, k * 0.95, k * 0.4, (a - 0.5) * 2.2, `hsl(${190 + d.tint * 40} 60% ${72 * lit}%)`);
          const tx = fx - Math.cos((a - 0.5) * 2.2) * k * 1.1, ty = fy - Math.sin((a - 0.5) * 2.2) * k * 1.1; oval(c, tx, ty, k * 0.26, k * 0.5, (a - 0.5) * 2.2, `hsl(${190 + d.tint * 40} 60% ${58 * lit}%)`);
        }
        else if (d.kind === 1) { line(c, [X, Y, X + sway, Y - k * 1.2], `hsl(110 40% ${30 * lit}%)`, Math.max(1, k * 0.2)); const col = `hsl(${d.tint < 0.33 ? 48 : d.tint < 0.66 ? 330 : 205} 85% ${72 * lit}%)`; for (let i = 0; i < 5; i++) ball(c, X + sway + Math.cos(i * 1.257) * k * 0.35, Y - k * 1.2 + Math.sin(i * 1.257) * k * 0.35, k * 0.26, col); ball(c, X + sway, Y - k * 1.2, k * 0.2, `hsl(40 90% ${55 * lit}%)`); }
        else if (d.kind === 3) { oval(c, X, Y - k * 0.3, k * 0.8, k * 0.5, d.tint - 0.5, `hsl(${25 + d.tint * 20} 12% ${42 * lit}%)`); oval(c, X - k * 0.2, Y - k * 0.48, k * 0.38, k * 0.2, d.tint - 0.5, `hsl(30 14% ${62 * lit}%)`); }
        else { line(c, [X, Y, X, Y - k * 1.6, X - k * 0.6, Y - k * 2.1], `hsl(60 30% ${36 * lit}%)`, Math.max(1, k * 0.3)); line(c, [X, Y - k, X + k * 0.6, Y - k * 1.5], `hsl(60 30% ${36 * lit}%)`, Math.max(1, k * 0.22)); }
      }
      for (const [d, X, Y, k, day] of flies) {
        const a = d.tint * 40;
        if (day > 0.5) {
          const x = X + Math.sin(t * 0.9 + a) * k * 3.2 + Math.sin(t * 2.3 + a) * k, y = Y - k * 3.4 + Math.cos(t * 1.7 + a) * k * 1.1, flap = Math.abs(Math.sin(t * 13 + a)), col = `hsl(${(d.tint * 3600) % 360} 88% 68%)`;
          for (const q of [-1, 1]) oval(c, x + q * k * 0.34 * (0.35 + flap), y, k * 0.42 * (0.3 + flap), k * 0.52, q * 0.5, col);
          line(c, [x, y - k * 0.35, x, y + k * 0.35], '#2a1c30', Math.max(1, k * 0.16));
        } else {
          const x = X + Math.sin(t * 0.6 + a) * k * 4, y = Y - k * 2.5 + Math.sin(t * 1.1 + a * 2) * k * 2, on = Math.max(0, Math.sin(t * 1.9 + a * 3));
          c.globalAlpha = fade * on * 0.28; ball(c, x, y, k * 1.5, '#e9ff7a'); c.globalAlpha = fade * on; ball(c, x, y, Math.max(1, k * 0.34), '#faffd0'); c.globalAlpha = fade;
        }
      }
      c.restore();
    },
  };
}

// hue to an "r,g,b" string, for glows
function hueRgb(h) { const f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (0.62 - 0.36 * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }; return `${f(0)},${f(8)},${f(4)}`; }
// a still picture of someone, for family trees and the pages about kinds
export function portrait(cv, look, size = 64) {
  const d = Math.min(2, window.devicePixelRatio || 1); cv.width = size * d; cv.height = size * d; cv.style.width = cv.style.height = size + 'px';
  const c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0);
  const g = { n: look.n, traits: look.traits, hue: look.hue, crest: look.crest, ears: look.ears, tail: look.tail };
  body_(c, { mind: { g }, actT: -9, act: null, asleep: false, v: 0, walk: 0, age: 999, id: 1, said: null, carry: null, fav: false }, size / 2, size * 0.92, size * 0.3 * Math.min(1.1, look.size || 1), 1, 0.3, 1, 0);
}

// ---------- things to find, stone to fetch, and the works of a camp ----------
const FIND_HUE = [190, 285, 45, 140, 215, 32];
export function rock(c, r, x, y, s, day) {
  const lit = 0.55 + 0.45 * day;
  for (let i = 0; i < Math.max(1, r.n); i++) {
    const dx = (i - (r.n - 1) / 2) * s * 0.62, dy = (i & 1) * s * 0.14, w = s * (0.34 + (i % 2) * 0.08);
    oval(c, x + dx, y + dy + w * 0.35, w * 1.3, w * 0.42, 0, 'rgba(0,0,0,.22)');
    c.beginPath(); c.moveTo(x + dx - w, y + dy + w * 0.3); c.quadraticCurveTo(x + dx - w * 0.9, y + dy - w * 1.1, x + dx + w * 0.1, y + dy - w * 1.05); c.quadraticCurveTo(x + dx + w * 1.0, y + dy - w * 0.9, x + dx + w, y + dy + w * 0.3); c.closePath();
    c.fillStyle = `hsl(220 8% ${(46 + (i % 2) * 8) * lit}%)`; c.fill();
    line(c, [x + dx - w * 0.4, y + dy - w * 0.5, x + dx - w * 0.1, y + dy - w * 0.9], `hsl(220 10% ${72 * lit}%)`, Math.max(1, w * 0.18));
  }
}
export function curio(c, f, x, y, s, day, t) {
  const hue = FIND_HUE[f.kind % FIND_HUE.length], pulse = 0.5 + 0.5 * Math.sin(t * 3 + f.p[0] * 90);
  glow(c, x, y - s * 0.5, s * (1.6 + pulse * 0.5), hueRgb(hue), 0.38 + pulse * 0.25);
  c.beginPath(); c.moveTo(x, y - s * 1.15); c.lineTo(x + s * 0.5, y - s * 0.55); c.lineTo(x, y); c.lineTo(x - s * 0.5, y - s * 0.55); c.closePath();
  c.fillStyle = `hsl(${hue} 80% ${62 + pulse * 10}%)`; c.fill(); c.strokeStyle = `hsl(${hue} 90% 88%)`; c.lineWidth = Math.max(1, s * 0.09); c.stroke();
  c.strokeStyle = `rgba(255,255,255,${0.4 + pulse * 0.5})`; c.lineWidth = Math.max(1, s * 0.07); const k = s * (0.5 + pulse * 0.3);
  c.beginPath(); c.moveTo(x + s * 0.5, y - s * 1.3 - k * 0.5); c.lineTo(x + s * 0.5, y - s * 1.3 + k * 0.5); c.moveTo(x + s * 0.5 - k * 0.5, y - s * 1.3); c.lineTo(x + s * 0.5 + k * 0.5, y - s * 1.3); c.stroke();
}
// the wind pump
export function pump(c, o, x, y, s, day, t) {
  const lit = 0.6 + 0.4 * day, wood = `hsl(28 38% ${36 * lit}%)`, deep = `hsl(24 40% ${24 * lit}%)`, hub = y - s * 3.3;
  oval(c, x, y, s * 1.3, s * 0.4, 0, 'rgba(0,0,0,.22)');
  for (const side of [-1, 1]) line(c, [x + side * s * 0.85, y, x, hub], wood, s * 0.22);
  line(c, [x - s * 0.55, y - s * 0.8, x + s * 0.55, y - s * 0.8], deep, s * 0.16);
  oval(c, x + s * 0.8, y, s * 0.74, s * 0.23, 0, '#4bbdc6');
  c.save(); c.translate(x, hub); c.rotate(t * 1.65);
  for (let blade = 0; blade < 6; blade++) { c.rotate(Math.PI / 3); line(c, [0, 0, 0, -s * 1.62], deep, s * 0.1); c.fillStyle = blade % 2 ? '#e8b35e' : '#fff2cd'; c.beginPath(); c.moveTo(0, -s * 0.36); c.lineTo(s * 0.42, -s * 1.5); c.lineTo(0, -s * 1.62); c.fill(); }
  c.restore(); ball(c, x, hub, s * 0.25, '#895236');
}

// a post: at a town gate, or the corner of a field
export function post(c, x, y, s, up, day) {
  const lit = 0.6 + 0.4 * day, wood = `hsl(28 38% ${36 * lit}%)`, h = up ? s * 1.25 : s * 0.35;
  oval(c, x, y, s * 0.2, s * 0.08, 0, 'rgba(0,0,0,.22)');
  line(c, [x, y, x, y - h], up ? wood : `hsl(24 40% ${24 * lit}%)`, s * 0.24);
  if (up) { c.beginPath(); c.moveTo(x - s * 0.12, y - h); c.lineTo(x, y - h - s * 0.32); c.lineTo(x + s * 0.12, y - h); c.fillStyle = wood; c.fill(); }
}

// a fighter's spear and shield, held beside them; s is their size
export function streetLamp(c, x, y, s, day, t) {
  oval(c, x, y, s * 0.18, s * 0.07, 0, 'rgba(0,0,0,.24)');
  line(c, [x, y, x, y - s * 1.5], `hsl(24 20% ${24 * (0.6 + 0.4 * day)}%)`, s * 0.13);
  if (day < 0.6) glow(c, x, y - s * 1.6, s * 1.2 * (0.9 + 0.1 * Math.sin(t * 7 + x)), '255,200,110', (0.6 - day) * 0.7);
  oval(c, x, y - s * 1.6, s * 0.2, s * 0.26, 0, day < 0.5 ? '#ffd47a' : '#5a4a3a');
}
// a pier running out from the shore: (ex, ey) is where it ends, in pixels from the foot
export function dock(c, x, y, ex, ey, s, day, hue) {
  const lit = 0.6 + 0.4 * day, len = Math.hypot(ex, ey) || 1, ux = ex / len, uy = ey / len, nx = -uy, ny = ux;
  line(c, [x, y + s * 0.1, x + ex, y + ey + s * 0.1], `hsla(28 30% ${12 * lit}% / .55)`, s * 1.6);
  line(c, [x, y, x + ex, y + ey], `hsl(30 36% ${34 * lit}%)`, s * 1.25);
  for (let i = 0; i <= 11; i++) { const u = i / 11, px = x + ex * u, py = y + ey * u; line(c, [px - nx * s * 0.6, py - ny * s * 0.6, px + nx * s * 0.6, py + ny * s * 0.6], `hsl(32 ${30 + (i % 2) * 8}% ${(24 + (i % 3) * 5) * lit}%)`, Math.max(1, s * 0.06)); }
  for (const u of [0.25, 0.6, 1]) for (const side of [-1, 1]) { const px = x + ex * u + nx * s * 0.55 * side, py = y + ey * u + ny * s * 0.55 * side; line(c, [px, py, px, py - s * 0.5], `hsl(28 28% ${20 * lit}%)`, Math.max(1.5, s * 0.14)); }
  line(c, [x + ex, y + ey, x + ex, y + ey - s * 1.3], `hsl(28 28% ${24 * lit}%)`, Math.max(1.5, s * 0.16));
  oval(c, x + ex, y + ey - s * 1.4, s * 0.2, s * 0.2, 0, `hsl(${hue} 80% ${55 * lit}%)`);
}
// a little rowing boat with a sail, pointing (hx, hy) on the screen
export function boat(c, x, y, s, hx, hy, day, t, sailing, hue, id) {
  const lit = 0.65 + 0.35 * day, bob = Math.sin(t * 2.3 + id) * s * 0.07, ang = Math.atan2(hy * 0.6, hx), flip = hx < 0 ? -1 : 1;
  y += bob;
  c.strokeStyle = 'rgba(225,250,255,.5)'; c.lineWidth = Math.max(1, s * 0.09);
  for (const k of [0, 0.5]) { const q = (t * 0.5 + k + id * 0.31) % 1; c.globalAlpha = (1 - q) * (sailing ? 0.9 : 0.5); c.beginPath(); c.ellipse(x - hx * s * (0.4 + q), y + s * 0.18 - hy * s * 0.2, s * (1.7 + q * 0.7), s * (0.5 + q * 0.2), 0, 0, TAU); c.stroke(); }
  c.globalAlpha = 1;
  c.save(); c.translate(x, y); c.rotate(Math.max(-0.5, Math.min(0.5, ang)) * 0.45);
  const hull = new Path2D(); hull.moveTo(-s * 1.7 * flip, -s * 0.28); hull.quadraticCurveTo(-s * 1.1 * flip, s * 0.55, 0, s * 0.62); hull.quadraticCurveTo(s * 1.2 * flip, s * 0.5, s * 1.9 * flip, -s * 0.42); hull.quadraticCurveTo(0, -s * 0.12, -s * 1.7 * flip, -s * 0.28);
  c.fillStyle = `hsl(26 48% ${33 * lit}%)`; c.fill(hull); c.strokeStyle = `hsl(24 40% ${20 * lit}%)`; c.lineWidth = Math.max(1, s * 0.12); c.stroke(hull);
  line(c, [-s * 1.45 * flip, -s * 0.2, s * 1.7 * flip, -s * 0.34], `hsl(40 50% ${60 * lit}%)`, Math.max(1, s * 0.1));
  if (sailing) {
    line(c, [s * 0.1 * flip, -s * 0.15, s * 0.1 * flip, -s * 2.4], `hsl(28 30% ${26 * lit}%)`, Math.max(1.5, s * 0.13));
    const sl = new Path2D(); sl.moveTo(s * 0.18 * flip, -s * 2.3); sl.quadraticCurveTo(s * (0.2 + 1.0 * (1 + 0.06 * Math.sin(t * 3 + id))) * flip, -s * 1.5, s * 0.18 * flip, -s * 0.5); sl.closePath();
    c.fillStyle = `hsl(${hue} 70% ${80 * lit}%)`; c.fill(sl); c.strokeStyle = `hsl(${hue} 50% ${40 * lit}%)`; c.lineWidth = Math.max(1, s * 0.07); c.stroke(sl);
  } else line(c, [s * 0.1 * flip, -s * 0.15, s * 0.1 * flip, -s * 1.2], `hsl(28 30% ${26 * lit}%)`, Math.max(1.5, s * 0.11));
  c.restore();
}
export function arms(c, x, y, s, hue, day, swing) {
  const lit = 0.6 + 0.4 * day, lean = swing ? 0.9 : 0.15;
  const bx = x + s * 1.05, by = y - s * 0.2, tx = bx + Math.sin(lean) * s * 2.6, ty = by - Math.cos(lean) * s * 2.6;
  line(c, [bx, by + s * 0.5, tx, ty], `hsl(28 40% ${34 * lit}%)`, Math.max(1, s * 0.18));
  c.beginPath(); c.moveTo(tx - s * 0.22, ty + s * 0.1); c.lineTo(tx + Math.sin(lean) * s * 0.55, ty - Math.cos(lean) * s * 0.55); c.lineTo(tx + s * 0.22, ty + s * 0.1); c.fillStyle = `hsl(210 14% ${82 * lit}%)`; c.fill();
  oval(c, x - s * 0.9, y - s * 0.55, s * 0.5, s * 0.62, 0, `hsl(${hue} 70% ${46 * lit}%)`);
  oval(c, x - s * 0.9, y - s * 0.55, s * 0.17, s * 0.2, 0, `hsl(45 80% ${72 * lit}%)`);
}

// ---------- the buildings of a town. x,y is the middle of the front step; s is one unit; they get grander with the town ----------
const shade = (h, sat, l, day) => `hsl(${h} ${sat}% ${l * (0.6 + 0.4 * day)}%)`;
const poly = (c, pts, fill, edge, w) => { c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fillStyle = fill; c.fill(); if (edge) { c.strokeStyle = edge; c.lineWidth = w; c.stroke(); } };
const box = (c, x, y, w, h, fill) => { c.fillStyle = fill; c.fillRect(x, y, w, h); };
const shadow = (c, x, y, w) => oval(c, x, y, w, w * 0.22, 0, 'rgba(0,0,0,.26)');
const lamp = day => (day < 0.5 ? '#ffd076' : '#3a2a26');
function flag(c, x, y, s, hue, day, t) {
  line(c, [x, y, x, y - s * 0.95], shade(30, 30, 30, day), Math.max(1, s * 0.09));
  const f = Math.sin(t * 3 + x * 0.05) * s * 0.1;
  poly(c, [x, y - s * 0.95, x + s * 0.72, y - s * 0.78 + f, x, y - s * 0.55], shade(hue, 75, 58, day));
}
function door(c, x, y, w, h, day) { c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x - w / 2, y - h + w / 2); c.arc(x, y - h + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w / 2, y); c.fillStyle = lamp(day); c.fill(); }
function win_(c, x, y, s, day) { box(c, x - s * 0.13, y - s * 0.13, s * 0.26, s * 0.26, lamp(day)); c.strokeStyle = shade(30, 30, 24, day); c.lineWidth = Math.max(1, s * 0.05); c.strokeRect(x - s * 0.13, y - s * 0.13, s * 0.26, s * 0.26); }

export function house(c, x, y, s, tier, hue, day, t) {
  const edge = shade(24, 30, 18, day), lw = Math.max(1, s * 0.07);
  shadow(c, x, y, s * 1.2);
  if (tier <= 0) {                                             // a tent
    poly(c, [x - s, y, x, y - s * 1.45, x + s, y], shade(hue, 42, 68, day), edge, lw);
    poly(c, [x, y - s * 1.45, x + s, y, x + s * 0.3, y], shade(hue, 40, 56, day));
    poly(c, [x - s * 0.34, y, x, y - s * 0.72, x + s * 0.2, y], lamp(day));
    line(c, [x - s * 0.18, y - s * 1.7, x, y - s * 1.45, x + s * 0.18, y - s * 1.7], shade(28, 40, 32, day), lw);
    return;
  }
  if (tier === 1) {                                            // a cottage with a thatched roof
    box(c, x - s * 0.9, y - s * 0.85, s * 1.8, s * 0.85, shade(34, 46, 68, day)); c.strokeStyle = edge; c.lineWidth = lw; c.strokeRect(x - s * 0.9, y - s * 0.85, s * 1.8, s * 0.85);
    poly(c, [x - s * 1.15, y - s * 0.78, x - s * 0.55, y - s * 1.6, x + s * 0.55, y - s * 1.6, x + s * 1.15, y - s * 0.78], shade(43, 68, 52, day), edge, lw);
    for (const k of [-0.6, -0.2, 0.2, 0.6]) line(c, [x + k * s * 0.8, y - s * 1.5, x + k * s * 1.3, y - s * 0.86], shade(40, 60, 40, day), lw);
    door(c, x - s * 0.3, y, s * 0.42, s * 0.6, day); win_(c, x + s * 0.4, y - s * 0.45, s, day);
    box(c, x - s * 0.55, y - s * 0.7, s * 0.5, s * 0.1, shade(hue, 62, 50, day));
    return;
  }
  if (tier === 2) {                                            // stone, tiles and a chimney
    box(c, x + s * 0.42, y - s * 1.85, s * 0.32, s * 0.6, shade(20, 14, 52, day));
    for (let i = 0; i < 3; i++) { const q = (t * 0.35 + i / 3 + x * 0.013) % 1; c.globalAlpha = (1 - q) * 0.35; ball(c, x + s * (0.58 + Math.sin(q * 5) * 0.14 + q * 0.3), y - s * (1.95 + q * 1.1), s * (0.12 + q * 0.2), '#e8e8f4'); } c.globalAlpha = 1;
    box(c, x - s * 0.95, y - s * 0.95, s * 1.9, s * 0.95, shade(36, 14, 72, day)); c.strokeStyle = edge; c.lineWidth = lw; c.strokeRect(x - s * 0.95, y - s * 0.95, s * 1.9, s * 0.95);
    poly(c, [x - s * 1.18, y - s * 0.9, x, y - s * 1.72, x + s * 1.18, y - s * 0.9], shade(12, 62, 50, day), edge, lw);
    for (const k of [0.3, 0.55]) line(c, [x - s * 1.18 * (1 - k), y - s * (0.9 + 0.82 * k), x + s * 1.18 * (1 - k), y - s * (0.9 + 0.82 * k)], shade(12, 55, 38, day), lw);
    door(c, x, y, s * 0.42, s * 0.62, day); win_(c, x - s * 0.55, y - s * 0.5, s, day); win_(c, x + s * 0.55, y - s * 0.5, s, day);
    return;
  }
  box(c, x - s * 0.88, y - s * 1.65, s * 1.76, s * 1.65, shade(40, 38, 82, day)); c.strokeStyle = edge; c.lineWidth = lw; c.strokeRect(x - s * 0.88, y - s * 1.65, s * 1.76, s * 1.65);      // two floors
  line(c, [x - s * 0.88, y - s * 0.86, x + s * 0.88, y - s * 0.86], shade(22, 40, 30, day), lw * 1.4);
  poly(c, [x - s * 1.08, y - s * 1.6, x - s * 0.5, y - s * 2.3, x + s * 0.5, y - s * 2.3, x + s * 1.08, y - s * 1.6], shade(215, 36, 42, day), edge, lw);
  door(c, x, y, s * 0.42, s * 0.62, day); for (const dx of [-0.55, 0.55]) { win_(c, x + s * dx, y - s * 0.48, s, day); win_(c, x + s * dx, y - s * 1.23, s, day); } win_(c, x, y - s * 1.23, s, day);
  box(c, x - s * 0.7, y - s * 0.98, s * 1.4, s * 0.1, shade(hue, 68, 52, day));
}

export function hall(c, x, y, s, tier, hue, day, t) {
  const edge = shade(24, 30, 18, day), lw = Math.max(1, s * 0.08);
  shadow(c, x, y, s * 2.3);
  if (tier <= 1) {                                             // a long house
    box(c, x - s * 1.8, y - s * 1.05, s * 3.6, s * 1.05, shade(28, 44, 46, day)); c.strokeStyle = edge; c.lineWidth = lw; c.strokeRect(x - s * 1.8, y - s * 1.05, s * 3.6, s * 1.05);
    poly(c, [x - s * 2.15, y - s * 0.95, x - s * 1.25, y - s * 2.15, x + s * 1.25, y - s * 2.15, x + s * 2.15, y - s * 0.95], shade(40, 62, 46, day), edge, lw);
    line(c, [x - s * 1.25, y - s * 2.15, x - s * 1.55, y - s * 2.55], edge, lw); line(c, [x + s * 1.25, y - s * 2.15, x + s * 1.55, y - s * 2.55], edge, lw);
    door(c, x, y, s * 0.7, s * 0.9, day); win_(c, x - s * 1.15, y - s * 0.55, s, day); win_(c, x + s * 1.15, y - s * 0.55, s, day);
    for (const k of [-0.65, 0.65]) poly(c, [x + s * (k - 0.17), y - s * 1, x + s * (k + 0.17), y - s * 1, x + s * (k + 0.17), y - s * 0.3, x + s * k, y - s * 0.45, x + s * (k - 0.17), y - s * 0.3], shade(hue, 72, 55, day));
    return;
  }
  if (tier === 2) {                                            // a town hall with columns
    box(c, x - s * 2, y - s * 0.18, s * 4, s * 0.18, shade(36, 8, 56, day));
    box(c, x - s * 1.75, y - s * 1.45, s * 3.5, s * 1.3, shade(38, 20, 78, day)); c.strokeStyle = edge; c.lineWidth = lw; c.strokeRect(x - s * 1.75, y - s * 1.45, s * 3.5, s * 1.3);
    for (let i = -2; i <= 2; i++) if (i) box(c, x + s * i * 0.72 - s * 0.11, y - s * 1.42, s * 0.22, s * 1.25, shade(40, 25, 90, day));
    door(c, x, y - s * 0.18, s * 0.6, s * 0.95, day);
    poly(c, [x - s * 2.05, y - s * 1.45, x, y - s * 2.45, x + s * 2.05, y - s * 1.45], shade(12, 58, 48, day), edge, lw);
    ball(c, x, y - s * 1.82, s * 0.24, shade(hue, 70, 62, day));
    flag(c, x, y - s * 2.42, s, hue, day, t);
    return;
  }
  for (const k of [-1.55, 1.55]) {                             // a keep
    box(c, x + s * k - s * 0.48, y - s * 2.25, s * 0.96, s * 2.25, shade(225, 10, 62, day));
    poly(c, [x + s * k - s * 0.62, y - s * 2.2, x + s * k, y - s * 3.15, x + s * k + s * 0.62, y - s * 2.2], shade(hue, 55, 46, day), edge, lw);
    win_(c, x + s * k, y - s * 1.5, s, day);
  }
  box(c, x - s * 1.1, y - s * 2.6, s * 2.2, s * 2.6, shade(225, 12, 70, day)); c.strokeStyle = edge; c.lineWidth = lw; c.strokeRect(x - s * 1.1, y - s * 2.6, s * 2.2, s * 2.6);
  for (let i = 0; i < 4; i++) box(c, x - s * 1.1 + i * s * 0.62, y - s * 2.92, s * 0.34, s * 0.34, shade(225, 12, 70, day));
  door(c, x, y, s * 0.75, s * 1.1, day); for (const dx of [-0.55, 0.55]) win_(c, x + s * dx, y - s * 1.75, s, day);
  flag(c, x, y - s * 2.6, s * 1.25, hue, day, t);
}

export function store(c, x, y, s, tier, hue, day, food) {
  const edge = shade(10, 40, 18, day), lw = Math.max(1, s * 0.08);
  shadow(c, x, y, s * 1.5);
  box(c, x - s * 1.15, y - s * 1, s * 2.3, s, shade(tier >= 2 ? 16 : 26, 48, 46, day)); c.strokeStyle = edge; c.lineWidth = lw; c.strokeRect(x - s * 1.15, y - s * 1, s * 2.3, s);
  poly(c, [x - s * 1.3, y - s * 0.95, x - s * 0.95, y - s * 1.55, x, y - s * 1.95, x + s * 0.95, y - s * 1.55, x + s * 1.3, y - s * 0.95], shade(8, 44, 32, day), edge, lw);
  box(c, x - s * 0.45, y - s * 0.75, s * 0.9, s * 0.75, shade(30, 40, 28, day));
  line(c, [x - s * 0.45, y - s * 0.75, x + s * 0.45, y, x + s * 0.45, y - s * 0.75, x - s * 0.45, y], shade(36, 40, 62, day), lw);
  ball(c, x, y - s * 1.35, s * 0.2, lamp(day));
  for (let i = 0; i < Math.min(5, Math.ceil((food || 0) / 6)); i++) { const sx = x + s * (1.35 + (i % 2) * 0.42 - (i > 3 ? 0.2 : 0)), sy = y - s * 0.05 - (i >> 1) * s * 0.32; oval(c, sx, sy - s * 0.24, s * 0.26, s * 0.3, 0, shade(40, 48, 68, day)); line(c, [sx - s * 0.1, sy - s * 0.5, sx + s * 0.1, sy - s * 0.5], edge, lw); }
}

export function well(c, x, y, s, tier, hue, day) {
  const lw = Math.max(1, s * 0.09);
  shadow(c, x, y, s);
  for (const k of [-0.6, 0.6]) line(c, [x + s * k, y - s * 0.4, x + s * k, y - s * 1.45], shade(28, 40, 34, day), s * 0.14);
  box(c, x - s * 0.7, y - s * 0.55, s * 1.4, s * 0.55, shade(220, 8, 58, day)); oval(c, x, y - s * 0.55, s * 0.7, s * 0.22, 0, shade(220, 8, 70, day)); oval(c, x, y - s * 0.55, s * 0.5, s * 0.14, 0, shade(200, 70, 50, day));
  poly(c, [x - s * 0.9, y - s * 1.35, x, y - s * 1.95, x + s * 0.9, y - s * 1.35], shade(tier >= 2 ? 12 : 40, 58, 46, day), shade(24, 30, 18, day), lw);
  line(c, [x, y - s * 1.35, x, y - s * 0.9], shade(30, 20, 30, day), Math.max(1, s * 0.05)); box(c, x - s * 0.13, y - s * 0.95, s * 0.26, s * 0.24, shade(28, 46, 40, day));
}

export function market(c, x, y, s, tier, hue, day) {
  shadow(c, x, y, s * 1.9);
  for (const [dx, dy, h] of [[-0.85, 0, hue], [0.95, -0.25, (hue + 150) % 360]]) {
    const X = x + s * dx, Y = y + s * dy, lw = Math.max(1, s * 0.07);
    for (const k of [-0.72, 0.72]) line(c, [X + s * k, Y, X + s * k, Y - s * 1.25], shade(28, 40, 34, day), lw * 1.4);
    box(c, X - s * 0.78, Y - s * 0.55, s * 1.56, s * 0.55, shade(30, 44, 48, day));
    for (let i = 0; i < 6; i++) ball(c, X - s * 0.6 + i * s * 0.24, Y - s * 0.66, s * 0.13, BERRY[(i + (dx > 0 ? 2 : 0)) % 4]);
    for (let i = 0; i < 4; i++) poly(c, [X - s * 0.9 + i * s * 0.45, Y - s * 1.2, X - s * 0.68 + i * s * 0.34, Y - s * 1.6, X - s * 0.34 + i * s * 0.34, Y - s * 1.6, X - s * 0.45 + i * s * 0.45, Y - s * 1.2], shade(h, i % 2 ? 20 : 72, i % 2 ? 88 : 56, day));
  }
}

export function tower(c, x, y, s, tier, hue, day, t) {
  const edge = shade(24, 30, 18, day), lw = Math.max(1, s * 0.08);
  shadow(c, x, y, s);
  if (tier >= 3) {
    box(c, x - s * 0.6, y - s * 2.6, s * 1.2, s * 2.6, shade(225, 10, 64, day)); c.strokeStyle = edge; c.lineWidth = lw; c.strokeRect(x - s * 0.6, y - s * 2.6, s * 1.2, s * 2.6);
    for (let i = 0; i < 3; i++) box(c, x - s * 0.72 + i * s * 0.55, y - s * 2.95, s * 0.34, s * 0.36, shade(225, 10, 68, day));
    win_(c, x, y - s * 1.9, s, day); door(c, x, y, s * 0.4, s * 0.6, day); flag(c, x, y - s * 2.9, s, hue, day, t); return;
  }
  for (const [a, b] of [[-0.62, -0.4], [0.62, 0.4]]) line(c, [x + s * a, y, x + s * b, y - s * 1.9], shade(28, 40, 36, day), s * 0.16);
  line(c, [x - s * 0.55, y - s * 0.4, x + s * 0.45, y - s * 1.35], shade(28, 40, 28, day), lw); line(c, [x + s * 0.55, y - s * 0.4, x - s * 0.45, y - s * 1.35], shade(28, 40, 28, day), lw);
  box(c, x - s * 0.65, y - s * 2.2, s * 1.3, s * 0.34, shade(30, 44, 46, day));
  poly(c, [x - s * 0.82, y - s * 2.65, x, y - s * 3.25, x + s * 0.82, y - s * 2.65], shade(hue, 55, 46, day), edge, lw);
  for (const k of [-0.5, 0.5]) line(c, [x + s * k, y - s * 2.2, x + s * k, y - s * 2.65], shade(28, 40, 30, day), lw);
  if (day < 0.5) glow(c, x, y - s * 2.35, s * 1.1, '255,190,90', (0.5 - day) * 1.4);
}

export function monument(c, x, y, s, tier, hue, day) {
  shadow(c, x, y, s * 1.2);
  box(c, x - s * 0.8, y - s * 0.3, s * 1.6, s * 0.3, shade(220, 8, 52, day)); box(c, x - s * 0.55, y - s * 0.95, s * 1.1, s * 0.66, shade(220, 8, 66, day));
  box(c, x - s * 0.3, y - s * 0.75, s * 0.6, s * 0.24, shade(46, 70, 58, day));
  const gold = shade(42, 72, 58, day), dark = shade(36, 60, 34, day);
  oval(c, x, y - s * 1.4, s * 0.36, s * 0.46, 0, gold); ball(c, x, y - s * 2.05, s * 0.46, gold);
  for (const q of [-1, 1]) { ball(c, x + q * s * 0.16, y - s * 2.08, s * 0.07, dark); line(c, [x + q * s * 0.26, y - s * 1.5, x + q * s * 0.68, y - s * (q > 0 ? 2.05 : 1.2)], gold, s * 0.14); }
  line(c, [x, y - s * 2.5, x, y - s * 2.75], dark, s * 0.09); oval(c, x + s * 0.14, y - s * 2.78, s * 0.18, s * 0.09, -0.5, gold);
}

// a building going up: its outline, scaffolding, and the wood and stone carried there so far
export function site(c, o, x, y, s, wide, tall, day) {
  const need = o.need.wood + o.need.stone, p = Math.min(1, (o.have.wood + o.have.stone) / need), lw = Math.max(1, s * 0.07), pole = shade(32, 46, 52, day);
  c.save(); c.setLineDash([s * 0.22, s * 0.18]); c.strokeStyle = 'rgba(255,240,200,.75)'; c.lineWidth = lw; c.strokeRect(x - s * wide, y - s * tall, s * wide * 2, s * tall); c.restore();
  for (const k of [-1, 1]) line(c, [x + s * wide * k, y, x + s * wide * k, y - s * (0.4 + tall * p)], pole, s * 0.14);
  if (p > 0) { box(c, x - s * wide * 0.9, y - s * tall * p * 0.8, s * wide * 1.8, s * tall * p * 0.8, shade(34, 26, 56, day)); line(c, [x - s * wide, y - s * tall * p * 0.8, x + s * wide, y - s * tall * p * 0.8], pole, s * 0.13); }
  for (let i = 0; i < Math.min(8, o.have.wood); i++) line(c, [x - s * (wide + 0.75), y + s * 0.2 - (i >> 1) * s * 0.17 - (i & 1) * s * 0.02, x - s * (wide + 0.1), y + s * 0.2 - (i >> 1) * s * 0.17], shade(26, 46, (i & 1) ? 40 : 34, day), s * 0.15);
  for (let i = 0; i < Math.min(8, o.have.stone); i++) ball(c, x + s * (wide + 0.22 + (i % 3) * 0.26), y + s * 0.12 - ((i / 3) | 0) * s * 0.22, s * 0.16, shade(220, 8, 56 + (i % 2) * 10, day));
  const bw = s * Math.max(1.4, wide * 1.6); box(c, x - bw / 2, y + s * 0.42, bw, s * 0.24, 'rgba(0,0,0,.55)'); box(c, x - bw / 2, y + s * 0.42, bw * p, s * 0.24, '#ffd34d');
}

// one stretch of town wall, from a to b
export function wallPiece(c, ax, ay, bx, by, s, stoneWork, up, day) {
  if (!up) { line(c, [ax, ay, bx, by], 'rgba(255,240,200,.45)', Math.max(1, s * 0.12)); return; }
  const h = s * (stoneWork ? 1.05 : 0.95);
  poly(c, [ax, ay, bx, by, bx, by - h, ax, ay - h], stoneWork ? shade(225, 10, 58, day) : shade(28, 40, 36, day), stoneWork ? shade(225, 12, 36, day) : shade(24, 40, 22, day), Math.max(1, s * 0.08));
  if (stoneWork) { line(c, [ax, ay - h * 0.5, bx, by - h * 0.5], shade(225, 12, 44, day), Math.max(1, s * 0.06)); box(c, ax - s * 0.14, ay - h - s * 0.24, s * 0.28, s * 0.26, shade(225, 10, 66, day)); }
  else for (const k of [0.17, 0.5, 0.83]) { const x = ax + (bx - ax) * k, y = ay + (by - ay) * k; line(c, [x, y, x, y - h], shade(28, 42, 46, day), s * 0.16); poly(c, [x - s * 0.1, y - h, x, y - h - s * 0.3, x + s * 0.1, y - h], shade(28, 42, 46, day)); }
}

// ---------- wildlife and townsfolk: only scenery, so it is made here and never saved or simulated ----------
// Herds, flocks and shoals each have a home and move on slow loops around it, worked out from the clock alone.
const n3 = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const x3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const tangents = p => { const e1 = n3(x3(p, Math.abs(p[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])); return [e1, x3(p, e1)]; };
const shift = (g, X, Y) => n3([g.p[0] + g.e1[0] * X + g.e2[0] * Y, g.p[1] + g.e1[1] * X + g.e2[1] * Y, g.p[2] + g.e1[2] * X + g.e2[2] * Y]);
const memberAt = (g, i, t) => {
  const m = g.mem[i];
  return shift(g, g.r * Math.cos(g.a1 * t + g.ph1) + m[0] + m[2] * Math.sin(t * 0.45 + m[3]), g.r * Math.sin(g.a2 * t + g.ph2) + m[1] + m[2] * Math.cos(t * 0.38 + m[3]));
};
export function makeWildlife(seed) {
  let s = (seed ^ 0x5bd1e995) >>> 0 || 1;
  const rnd = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  const make = (n, tries, ok, fill) => {
    const out = [];
    for (let k = 0; k < tries && out.length < n; k++) {
      const z = rnd() * 2 - 1, a = rnd() * TAU, q = Math.sqrt(1 - z * z), p = [Math.cos(a) * q, z, Math.sin(a) * q];
      if (!ok(p)) continue;
      const [e1, e2] = tangents(p), g = { p, e1, e2, ph1: rnd() * TAU, ph2: rnd() * TAU }; fill(g); out.push(g);
    }
    return out;
  };
  const members = (g, n, spread, wob) => { g.mem = []; for (let i = 0; i < n; i++) g.mem.push([(rnd() - 0.5) * spread, (rnd() - 0.5) * spread, wob * (0.5 + rnd()), rnd() * TAU]); };
  const SPECIES = [{ hue: 32, sat: 46, l: 40, size: 1 }, { hue: 40, sat: 14, l: 80, size: 0.8 }, { hue: 22, sat: 34, l: 21, size: 1.3 }, { hue: 18, sat: 55, l: 36, size: 0.9 }];
  const herds = make(130, 6000, p => { const h = height(seed, p); return h > 0.025 && h < 0.3 && moisture(seed, p) > 0.3 && Math.abs(p[1]) < 0.85; }, g => {
    const sp = SPECIES[(rnd() * SPECIES.length) | 0]; Object.assign(g, sp, { k: 'herd', r: 0.02 + rnd() * 0.025, a1: 0.05 + rnd() * 0.08, a2: 0.05 + rnd() * 0.08 }); members(g, 4 + ((rnd() * 6) | 0), 0.026, 0.004);
  });
  const flocks = make(80, 400, () => true, g => {
    const gull = rnd() < 0.5; Object.assign(g, { k: 'flock', hue: gull ? 200 : 25, sat: gull ? 10 : 30, l: gull ? 92 : 30, size: 0.9 + rnd() * 0.3, r: 0.05 + rnd() * 0.08, a1: 0.14 + rnd() * 0.12, a2: 0.14 + rnd() * 0.12, alt: 5 + rnd() * 4 }); if (rnd() < 0.5) g.a2 = -g.a2; members(g, 3 + ((rnd() * 5) | 0), 0.022, 0.006);
  });
  const shoals = make(140, 6000, p => height(seed, p) < -0.055, g => {
    Object.assign(g, { k: 'shoal', hue: 165 + rnd() * 50, sat: 40, l: 34, size: 0.7 + rnd() * 0.5, r: 0.012 + rnd() * 0.016, a1: 0.2 + rnd() * 0.15, a2: 0.2 + rnd() * 0.15 }); members(g, 4 + ((rnd() * 7) | 0), 0.014, 0.004);
  });
  const all = [...herds, ...flocks, ...shoals];
  return {
    // everything creature-shaped that is on screen right now
    near(t, proj, W, H, R, blocked, dayAt) {
      const out = [], pad = R * 0.14;
      for (const g of all) {
        const q0 = proj(g.p); if (q0[2] < -0.3 || q0[0] < -pad || q0[0] > W + pad || q0[1] < -pad || q0[1] > H + pad) continue;
        if (g.k === 'flock' && dayAt(g.p) < 0.3) continue;                                   // birds roost at night
        for (let i = 0; i < g.mem.length; i++) {
          const p = memberAt(g, i, t), q = proj(p); if (q[2] < 0.12 || q[0] < -30 || q[0] > W + 30 || q[1] < -40 || q[1] > H + 60) continue;
          if (g.k !== 'flock') { const h = height(seed, p); if (g.k === 'herd' ? h < 0.012 || blocked(p) : h > -0.04) continue; }
          const q2 = proj(memberAt(g, i, t + 0.5)), dx = q2[0] - q[0], dy = q2[1] - q[1];
          out.push({ p, q, k: g.k, g, i, f: dx >= 0 ? 1 : -1, sp: Math.hypot(dx, dy) * 2, ph: g.mem[i][3] });
        }
      }
      return out;
    },
  };
}
// one animal or bird, feet at (x, y). s is about half a person's height in pixels
export function critter(c, o, x, y, s, day, t) {
  const g = o.g, lit = 0.55 + 0.45 * day, dir = o.f;
  c.lineCap = 'round'; c.lineJoin = 'round';
  if (o.k === 'herd') {
    s *= g.size;
    const coat = `hsl(${g.hue} ${g.sat}% ${g.l * lit}%)`, dark = `hsl(${g.hue} ${g.sat}% ${g.l * lit * 0.6}%)`, graze = Math.sin(t * 0.35 + o.ph) > 0.15, walk = Math.min(1, o.sp / 3);
    oval(c, x, y - s * 0.12, s * 0.9, s * 0.3, 0, 'rgba(0,0,0,.2)');
    if (s < 2.2) { oval(c, x, y - s * 0.55, s * 0.8, s * 0.5, 0, coat); return; }
    for (let k = 0; k < 4; k++) { const bx = x + (k < 2 ? -0.55 : 0.5) * s + (k % 2) * 0.16 * s, sw = Math.sin(t * 5 + o.ph + k * 1.6) * s * 0.22 * walk; line(c, [bx, y - s * 0.55, bx + sw, y], dark, s * 0.14); }
    oval(c, x, y - s * 0.8, s * 0.85, s * 0.46, 0, coat);
    const hx = x + dir * s * 0.95, hy = graze ? y - s * 0.28 : y - s * 1.28 + Math.sin(t * 1.3 + o.ph) * s * 0.04;
    line(c, [x + dir * s * 0.6, y - s * 0.95, hx, hy], coat, s * 0.3);
    ball(c, hx + dir * s * 0.12, hy, s * 0.26, coat);
    line(c, [x - dir * s * 0.82, y - s * 0.9, x - dir * s * 1.05, y - s * 0.7 + Math.sin(t * 3 + o.ph) * s * 0.06], coat, s * 0.14);
    if (g.l < 60 && g.size < 1.2 && !graze) { line(c, [hx, hy - s * 0.18, hx - dir * s * 0.1, hy - s * 0.5], dark, s * 0.07); line(c, [hx + dir * s * 0.08, hy - s * 0.18, hx + dir * s * 0.18, hy - s * 0.5], dark, s * 0.07); }   // antlers
  } else if (o.k === 'flock') {
    const alt = g.alt * s * g.size, by = y - alt + Math.sin(t * 1.7 + o.ph) * s * 0.4, flap = Math.sin(t * 9 + o.ph) * s * 0.55, w = s * 0.75 * g.size;
    c.globalAlpha = 0.18; oval(c, x, y, w * 0.8, w * 0.28, 0, '#000'); c.globalAlpha = 1;
    const col = `hsl(${g.hue} ${g.sat}% ${g.l * (0.7 + 0.3 * day)}%)`;
    c.beginPath(); c.moveTo(x - w, by - flap); c.quadraticCurveTo(x - w * 0.4, by - flap * 0.2 - w * 0.25, x, by); c.quadraticCurveTo(x + w * 0.4, by - flap * 0.2 - w * 0.25, x + w, by - flap);
    c.strokeStyle = col; c.lineWidth = Math.max(1, s * 0.22); c.stroke();
  } else {
    const col = `hsl(${g.hue} ${g.sat}% ${g.l * (0.5 + 0.5 * day)}%)`, w = s * 0.5 * g.size, wag = Math.sin(t * 7 + o.ph) * w * 0.3;
    c.globalAlpha = 0.5; oval(c, x, y, w, w * 0.4, 0, col);
    c.beginPath(); c.moveTo(x - dir * w, y); c.lineTo(x - dir * w * 1.7, y - w * 0.4 + wag); c.lineTo(x - dir * w * 1.7, y + w * 0.4 + wag); c.fillStyle = col; c.fill();
    const ring = (t / 9 + o.ph * 0.37) % 1; if (ring < 0.35 && (o.ph * 13) % 1 < 0.25) { c.globalAlpha = 0.35 * (1 - ring / 0.35); c.strokeStyle = '#dff6ff'; c.lineWidth = 1; c.beginPath(); c.ellipse(x, y, w * (0.6 + ring * 5), w * (0.25 + ring * 2), 0, 0, TAU); c.stroke(); }
    c.globalAlpha = 1;
  }
}
// the small life of a town: children at play, dogs, hens. Not people; nobody can pick them up.
export function townsfolk(c, o, x, y, s, day, t) {
  const lit = 0.62 + 0.38 * day, dir = o.f, run = Math.min(1, o.sp / 2.5), ph = o.ph;
  c.lineCap = 'round'; c.lineJoin = 'round';
  oval(c, x, y - s * 0.05, s * 0.5, s * 0.18, 0, 'rgba(0,0,0,.22)');
  if (o.kind === 'kid') {
    s *= 0.6; const cloth = `hsl(${o.hue} 62% ${50 * lit}%)`, sk = skin(o.skin, 62 * lit + 6, 60), sw = Math.sin(t * 9 + ph) * s * 0.35 * (0.3 + run);
    line(c, [x - s * 0.12, y - s * 0.5, x - s * 0.12 + sw, y], cloth, s * 0.16); line(c, [x + s * 0.12, y - s * 0.5, x + s * 0.12 - sw, y], cloth, s * 0.16);
    oval(c, x, y - s * 0.85, s * 0.3, s * 0.42, 0, cloth);
    line(c, [x - s * 0.28, y - s * 0.95, x - s * 0.4, y - s * (0.55 + 0.3 * Math.abs(Math.sin(t * 5 + ph)))], sk, s * 0.12); line(c, [x + s * 0.28, y - s * 0.95, x + s * 0.4, y - s * (0.55 + 0.3 * Math.abs(Math.cos(t * 5 + ph)))], sk, s * 0.12);
    ball(c, x, y - s * 1.5, s * 0.34, sk);
  } else if (o.kind === 'dog') {
    s *= 0.7; const coat = `hsl(${o.hue} 40% ${44 * lit}%)`, dark = `hsl(${o.hue} 40% ${26 * lit}%)`;
    for (let k = 0; k < 4; k++) { const bx = x + (k < 2 ? -0.55 : 0.45) * s + (k % 2) * 0.14 * s, sw = Math.sin(t * 10 + ph + k * 1.7) * s * 0.28 * (0.3 + run); line(c, [bx, y - s * 0.5, bx + sw, y], dark, s * 0.15); }
    oval(c, x, y - s * 0.72, s * 0.8, s * 0.36, 0, coat);
    ball(c, x + dir * s * 0.82, y - s * 0.98, s * 0.3, coat); oval(c, x + dir * s * 0.98, y - s * 0.9, s * 0.15, s * 0.1, 0, dark);
    line(c, [x + dir * s * 0.75, y - s * 1.22, x + dir * s * 0.65, y - s * 0.95], dark, s * 0.12);
    line(c, [x - dir * s * 0.78, y - s * 0.82, x - dir * s * 1.15, y - s * (1.0 + Math.sin(t * 14 + ph) * 0.2)], coat, s * 0.13);
  } else {
    s *= 0.45; const body = `hsl(${o.hue} ${o.sat}% ${o.l * lit}%)`, peck = Math.sin(t * 3.2 + ph) > 0.5;
    line(c, [x - s * 0.12, y - s * 0.4, x - s * 0.12, y], '#e0a040', s * 0.1); line(c, [x + s * 0.12, y - s * 0.4, x + s * 0.12, y], '#e0a040', s * 0.1);
    oval(c, x, y - s * 0.75, s * 0.55, s * 0.4, 0, body); ball(c, x + dir * s * 0.45, y - (peck ? s * 0.5 : s * 1.15), s * 0.2, body);
    ball(c, x + dir * s * 0.6, y - (peck ? s * 0.42 : s * 1.1), s * 0.07, '#e8a030'); if (!peck) ball(c, x + dir * s * 0.47, y - s * 1.3, s * 0.07, '#d33');
    line(c, [x - dir * s * 0.5, y - s * 0.85, x - dir * s * 0.8, y - s * 1.1], body, s * 0.18);
  }
}
export function folkAt(o, t) {
  const g = o.spot, X = o.r * Math.cos(o.a1 * t + o.ph1), Y = o.r * Math.sin(o.a2 * t + o.ph2);
  return n3([g.p[0] + g.e1[0] * X + g.e2[0] * Y, g.p[1] + g.e1[1] * X + g.e2[1] * Y, g.p[2] + g.e1[2] * X + g.e2[2] * Y]);
}
