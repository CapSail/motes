// What the director draws on the dish so there is no doubt who the caption means: everything else dims,
// the one on camera gets a gold ring, the other one a ring in the colour of the moment, both get name tags,
// an arrow shows who is after whom, and endings leave a burst (and a ghost, if somebody did not make it).
// Ring colours match the coloured names in the caption.
import { TONE } from './director-scenes.js';

const ringOf = o => (o.name ? o.r * 2.2 + 7 : o.pop !== undefined && o.i !== undefined ? o.r + 8 : o.m ? 11 : (o.r || 5) + 8);
const first = o => String(o.name).split(' ')[0];

function ring(ctx, o, color, px, t, dashed) {
  const r = ringOf(o) * (1 + 0.05 * Math.sin(t * 5));
  ctx.setLineDash(dashed ? [5 * px, 5 * px] : []);
  ctx.strokeStyle = 'rgba(4,8,8,0.7)'; ctx.lineWidth = 5.5 * px; ctx.beginPath(); ctx.arc(o.x, o.y, r, 0, 7); ctx.stroke();
  ctx.strokeStyle = color; ctx.lineWidth = 2.8 * px; ctx.beginPath(); ctx.arc(o.x, o.y, r, 0, 7); ctx.stroke();
  ctx.setLineDash([]);
}
function arrow(ctx, a, b, color, px, t) {
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), ra = ringOf(a), rb = ringOf(b);
  if (d < ra + rb + 14 * px) return;
  const ux = dx / d, uy = dy / d, x0 = a.x + ux * (ra + 2 * px), y0 = a.y + uy * (ra + 2 * px), x1 = b.x - ux * (rb + 3 * px), y1 = b.y - uy * (rb + 3 * px), h = 10 * px;
  ctx.strokeStyle = color; ctx.lineWidth = 2.4 * px; ctx.lineCap = 'round';
  ctx.setLineDash([7 * px, 7 * px]); ctx.lineDashOffset = -(t * 40 * px) % (14 * px); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.setLineDash([]); ctx.lineDashOffset = 0;
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - ux * h - uy * h * 0.65, y1 - uy * h + ux * h * 0.65); ctx.lineTo(x1 - ux * h + uy * h * 0.65, y1 - uy * h - ux * h * 0.65); ctx.closePath(); ctx.fill();
  ctx.lineCap = 'butt';
}
function tag(ctx, text, x, y, color, px) {
  const h = 20 * px, w = ctx.measureText(text).width + 14 * px;
  ctx.fillStyle = 'rgba(5,9,12,0.88)'; ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x - w / 2, y - h / 2, w, h, 7 * px); else ctx.rect(x - w / 2, y - h / 2, w, h);
  ctx.fill(); ctx.strokeStyle = color; ctx.lineWidth = 1.4 * px; ctx.stroke();
  ctx.fillStyle = color; ctx.fillText(text, x, y + 0.5 * px);
  return { x, y, w, h };
}
function burst(ctx, b, color, px) {
  if (b.age > 2.4) return;
  ctx.strokeStyle = color;
  for (let k = 0; k < 3; k++) {
    const u = ((b.age - k * 0.28) % 1.2) / 1.0; if (u < 0 || u > 1 || b.age < k * 0.28) continue;
    ctx.globalAlpha = (1 - u) * Math.min(1, (2.4 - b.age) * 2); ctx.lineWidth = (4 - 2.5 * u) * px; ctx.beginPath(); ctx.arc(b.at.x, b.at.y, 6 + u * 46 * px + u * 14, 0, 7); ctx.stroke();
  }
  ctx.globalAlpha = 0.85 * Math.max(0, 1 - b.age / 0.9); ctx.lineWidth = 2.2 * px; ctx.beginPath();
  for (let q = 0; q < 10; q++) { const a = q * 0.628 + 0.3, r0 = (9 + b.age * 30) * px, r1 = r0 + 11 * px; ctx.moveTo(b.at.x + Math.cos(a) * r0, b.at.y + Math.sin(a) * r0); ctx.lineTo(b.at.x + Math.cos(a) * r1, b.at.y + Math.sin(a) * r1); }
  ctx.stroke(); ctx.globalAlpha = 1;
}

let soft = null;                                // the dimmed surround, painted once and stretched every frame
function sprite() {
  if (soft !== null) return soft;
  const c = typeof document !== 'undefined' && document.createElement('canvas'), g = c && c.getContext && (c.width = c.height = 256, c.getContext('2d'));
  if (!g) return (soft = false);
  const grad = g.createRadialGradient(128, 128, 64, 128, 128, 128);
  grad.addColorStop(0, 'rgba(2,5,7,0)'); grad.addColorStop(1, 'rgba(2,5,7,1)');
  g.fillStyle = grad; g.fillRect(0, 0, 256, 256);
  return (soft = c);
}
function dim(ctx, x, y, clear, a) {
  const img = sprite(); if (!img) return;
  const r = clear * 2, far = 5000;              // clear in the middle out to half the picture, dark at its edge and beyond
  ctx.globalAlpha = a; ctx.drawImage(img, x - r, y - r, r * 2, r * 2);
  ctx.fillStyle = 'rgb(2,5,7)';
  ctx.fillRect(x - far, y - far, far * 2, far - r + 0.5); ctx.fillRect(x - far, y + r - 0.5, far * 2, far - r); ctx.fillRect(x - far, y - r, far - r + 0.5, r * 2); ctx.fillRect(x + r - 0.5, y - r, far - r, r * 2);
  ctx.globalAlpha = 1;
}

export function drawScene(ctx, cam, s, o) {
  const px = 1 / cam.z, t = o.clock / 1000, color = TONE[s.tone] || TONE.gold, A = s.a, B = s.b, G = s.g && !s.g.dead && s.g !== A && s.g !== B ? s.g : null;
  ctx.save();
  if (s.wide) { if (s.boom) burst(ctx, s.boom, color, px); ctx.restore(); return; }
  // a soft spotlight: the rest of the dish steps back
  const pair = B && Math.hypot(B.x - A.x, B.y - A.y) < (s.townB ? s.reach : 330), cx = pair ? (A.x + B.x) / 2 : A.x, cy = pair ? (A.y + B.y) / 2 : A.y;
  const clear = Math.max(s.town ? (A.r || 60) + 20 : s.area || 0, pair ? Math.hypot(B.x - A.x, B.y - A.y) / 2 + (s.townB ? 130 : 34) : 0, 34 + 30 * px);
  if (!o.lean) dim(ctx, cx, cy, clear + 12, 0.5 * Math.min(1, o.held / 0.6));
  for (const e of s.extra || []) if (!e.dead && e !== A && e !== B && e !== G) { ctx.globalAlpha = 0.75; ctx.strokeStyle = color; ctx.lineWidth = 1.5 * px; ctx.beginPath(); ctx.arc(e.x, e.y, e.name ? e.r * 1.8 + 3 : 9, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
  if (s.ghost && o.ghost) {
    const g = s.ghost;
    ctx.globalAlpha = 0.45 + 0.15 * Math.sin(t * 6); o.ghost(g); ctx.globalAlpha = 1;
    const k = Math.max(6, g.r * 1.3); ctx.strokeStyle = '#ff4a3d'; ctx.lineWidth = 3.4 * px; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(g.x - k, g.y - k); ctx.lineTo(g.x + k, g.y + k); ctx.moveTo(g.x + k, g.y - k); ctx.lineTo(g.x - k, g.y + k); ctx.stroke(); ctx.lineCap = 'butt';
  }
  const showA = s.gone !== 'a' && !s.area, showB = B && s.gone !== 'b' && !s.townB;
  const townRing = (o, c) => { ctx.setLineDash([8 * px, 8 * px]); ctx.lineDashOffset = -t * 12 * px; ctx.strokeStyle = c; ctx.lineWidth = 2.6 * px; ctx.beginPath(); ctx.arc(o.x, o.y, (o.r || 60) + 8, 0, 7); ctx.stroke(); ctx.setLineDash([]); ctx.lineDashOffset = 0; };
  if (showA) { if (s.town) townRing(A, s.townB ? TONE.gold : color); else ring(ctx, A, TONE.gold, px, t, A === s.ghost); }
  if (s.townB && B) townRing(B, color);
  if (showB) ring(ctx, B, color, px, t + 0.6, B === s.ghost || !B.name);
  if (G) ring(ctx, G, TONE.calm, px, t + 1.2);
  if (s.arrow && showA && showB) arrow(ctx, A, B, color, px, t);
  if (s.boom && !o.flying) burst(ctx, s.boom, color, px);
  if (s.bar && showA && !A.dead) {
    const w = 56 * px, h = 7 * px, y = A.y + ringOf(A) + 9 * px, f = Math.max(0, Math.min(1, A.e / A.cap));
    ctx.fillStyle = 'rgba(5,9,12,0.9)'; ctx.fillRect(A.x - w / 2 - px, y - px, w + 2 * px, h + 2 * px);
    ctx.fillStyle = f < 0.2 ? '#ff5a4a' : f < 0.4 ? '#ffb347' : '#63e39a'; ctx.fillRect(A.x - w / 2, y, Math.max(2 * px, w * f), h);
  }
  // name tags
  ctx.font = `700 ${13 * px}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const placed = [];
  for (const [who, c, ok] of [[A, TONE.gold, showA], [B, color, showB], [G, TONE.calm, !!G]]) {
    if (!ok || !who.name) continue;
    const r = ringOf(who), text = (who === s.ghost ? '✕ ' : '') + first(who), width = ctx.measureText(text).width + 14 * px;
    const clash = y => placed.some(p => Math.abs(p.x - who.x) < (p.w + width) / 2 && Math.abs(p.y - y) < p.h + 2 * px);
    let y = who.y - r - 14 * px;
    if (clash(y)) y = who.y + r + (s.bar ? 30 : 14) * px;
    if (clash(y)) y = who.y - r - 38 * px;
    placed.push(tag(ctx, text, who.x, y, c, px));
  }
  ctx.restore();
}
