// What makes the hill feel alive: bodies that cling and climb and fall like small heavy things, legs that walk, marks that
// make each one its own, and growth that creeps over every damp wall and breathes.
import { plug } from './hooks.js';
import { R, CELL, GN, cidx, rand } from './sim.js';
import { SOIL, GX0, GY0, COLS, ROWS, GROUND, GROUND_ROW, LEFT, RIGHT, BOTTOM } from './hill.js';

const N = 10000;
const DIRS = Array.from({ length: 8 }, (_, k) => [Math.round(Math.cos(k * 0.7854) * 1000) / 1000, Math.round(Math.sin(k * 0.7854) * 1000) / 1000]);
const hard = (w, x, y) => { const i = cidx(x, y); if (i < 0) return false; const s = w.st[i]; return s === SOIL || s === 1 || (s === 255 && y > GROUND); };

// ---------- weight and grip ----------
// Anything solid within reach can be walked on: floor, wall or roof. With nothing to hold, a body falls. In water it swims.
function cling(w, dt) {
  for (const m of w.motes) {
    if (m.dead) continue;
    m.walk = (m.walk || 0) + (m.v * dt) / Math.max(4, m.r * 0.9);
    if (m.wet) { m.fall = 0; m.gx = 0; m.gy = 0; continue; }
    let reach = m.r + 9, sx = 0, sy = 0, hits = 0;
    for (const [dx, dy] of DIRS) if (hard(w, m.x + dx * reach, m.y + dy * reach)) { sx += dx; sy += dy; hits++; }
    let adrift = false;
    if (!hits) {                                        // stepped a little off: feet still find it
      reach = m.r + 24; adrift = true;
      for (const [dx, dy] of DIRS) if (hard(w, m.x + dx * reach, m.y + dy * reach)) { sx += dx; sy += dy; hits++; }
    }
    if (hits) {
      const L = Math.hypot(sx, sy);
      const gx = L > 0.3 ? sx / L : 0, gy = L > 0.3 ? sy / L : 1;
      m.gx = (m.gx || 0) + (gx - (m.gx || 0)) * Math.min(1, dt * 7); m.gy = (m.gy === undefined ? 1 : m.gy) + (gy - (m.gy === undefined ? 1 : m.gy)) * Math.min(1, dt * 7);
      m.fall = 0;
      // whatever part of a step would carry it off the surface is taken back
      const hx = Math.cos(m.h), hy = Math.sin(m.h), into = hx * gx + hy * gy;
      const back = (adrift ? 45 : 12) + Math.max(0, -into) * m.v * (adrift ? 1.2 : 0.9);
      const ax = m.x + gx * back * dt, ay = m.y + gy * back * dt;
      if (!hard(w, ax + gx * (m.r * 0.85), ay + gy * (m.r * 0.85))) { m.x = ax; m.y = ay; }
      // one pushing straight into the surface, or straight off it, turns to walk along it instead
      if ((into < -0.55 || (into > 0.8 && !m.hunting && m.e > m.cap * 0.7)) && !(w.steer && w.steer.id === m.id)) {
        const turn = hx * -gy + hy * gx >= 0 ? 1 : -1, a = Math.atan2(gx * turn, -gy * turn);
        m.h += Math.atan2(Math.sin(a - m.h), Math.cos(a - m.h)) * Math.min(1, dt * 2.4);
      }
    } else {                                            // nothing at all to hold: down it goes
      m.gx = 0; m.gy = 1;
      if (m.jet > 0 && m.jetOn) { m.fall = 0; continue; }                          // a jet holds you up
      m.fall = Math.min(m.fin > 0.7 ? 70 : 210, (m.fall || 0) + 420 * dt);          // wide fins glide
      const ny = m.y + m.fall * dt;
      if (!hard(w, m.x, ny + m.r * 0.85) && ny < BOTTOM - m.r) m.y = ny; else m.fall = 0;
    }
  }
}

// ---------- growth on the walls ----------
// Damp earth that faces open air grows a living skin. It thickens while the ground stays moist and withers when it dries.
export function initGrowth(w, full) {
  w.grow = new Float32Array(N); w.tGrow = 0; w.growRev = (w.growRev || 0) + 1;
  if (full) for (let i = 0; i < N; i++) if (faces(w, i)) w.grow[i] = target(w, i) * (0.3 + rand() * 0.7);
}
const faces = (w, i) => w.st[i] === SOIL && (w.st[i - GN] === 0 || w.st[i + GN] === 0 || w.st[i - 1] === 0 || w.st[i + 1] === 0);
const target = (w, i) => {
  const moist = w.damp ? w.damp[i] : 0, row = (i / GN) | 0;
  const cold = (w.tempG || 0) < -0.45 && row < GROUND_ROW + 6;
  return cold ? 0 : Math.max(0, Math.min(255, (moist - 0.16) * 640 * (w.fert || 1) + ((Math.imul(i, 2654435761) >>> 0) % 90) - 40));
};
function growth(w, dt) {
  if (!w.grow) initGrowth(w, true);
  w.tGrow += dt; if (w.tGrow < 1.5) return;
  const step = w.tGrow; w.tGrow = 0;
  for (let gy = GROUND_ROW; gy < GY0 + ROWS; gy++) for (let gx = GX0; gx < GX0 + COLS; gx++) {
    const i = gy * GN + gx;
    if (!faces(w, i)) { w.grow[i] = 0; continue; }
    const t = target(w, i), g = w.grow[i];
    w.grow[i] = t > g ? Math.min(t, g + (1 + rand() * 3) * step) : Math.max(t, g - 5 * step);
  }
  w.growRev++;
}
// a mature patch beside open air: where the golden fruit and the best fungus come from
export function ripeSpot(w, min = 180) {
  if (!w.grow) return null;
  for (let k = 0; k < 40; k++) {
    const i = GROUND_ROW * GN + GX0 + ((rand() * COLS) | 0) + (((rand() * (ROWS - 12)) | 0) * GN);
    if (w.grow[i] < min) continue;
    const j = w.st[i - GN] === 0 ? i - GN : w.st[i - 1] === 0 ? i - 1 : w.st[i + 1] === 0 ? i + 1 : w.st[i + GN] === 0 ? i + GN : -1;
    if (j >= 0) return [(j % GN + 0.5) * CELL - R, (Math.floor(j / GN) + 0.5) * CELL - R];
  }
  return null;
}

function step(w, dt) { if (!w.hill) return; if (!globalThis.__NOCLING) cling(w, dt); growth(w, dt); }
function load(w) { w.grow = null; }
plug({ step, load });

// ---------- drawing the growth ----------
// each kind of hill grows its own colours: [moss, stalk, cap, glow]
const SKINS = {
  wild: ['#4f7a55', '#b9a58a', '#d98c6a', '#ffd9a0'],
  garden: ['#5b9a4a', '#cdbd8e', '#e5b23c', '#ffe98a'],
  barrens: ['#8a8a4a', '#c2a070', '#c96a4a', '#ffb07a'],
  maze: ['#4a6a78', '#9a96b8', '#8a72d0', '#cbb8ff'],
  kingdoms: ['#58704a', '#b0a090', '#b86a86', '#ffc2d4'],
  hunting: ['#6a7a2e', '#a8a060', '#c4872e', '#ffd070'],
  swarm: ['#6e5a78', '#9a7a9a', '#a84a8a', '#e890d0'],
  lagoon: ['#2f8a7a', '#8ab8b0', '#3ab8c8', '#a0f8ff'],
};
const PX = 9;
let ART = null;
const hash = n => (Math.imul(n + 7, 2654435761) >>> 0) / 4294967296;
function paintGrowth(w) {
  const cvs = (ART && ART.cvs) || [0, 1].map(() => { const c = document.createElement('canvas'); c.width = (COLS + 2) * PX; c.height = (ROWS - (GROUND_ROW - GY0) + 2) * PX; return c; });
  const skin = SKINS[w.habitat] || SKINS.wild, g2 = cvs.map(c => { const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); g.lineCap = 'round'; return g; });
  for (let gy = GROUND_ROW; gy < GY0 + ROWS; gy++) for (let gx = GX0; gx < GX0 + COLS; gx++) {
    const i = gy * GN + gx, v = w.grow ? w.grow[i] : 0; if (v < 36) continue;
    // which way it can reach: roofs hang, floors stand, walls lean out
    const nx = w.st[i - 1] === 0 ? -1 : w.st[i + 1] === 0 ? 1 : 0, ny = w.st[i - GN] === 0 ? -1 : w.st[i + GN] === 0 ? 1 : 0;
    const ux = ny ? 0 : nx, uy = ny;
    if (!ux && !uy) continue;
    const g = g2[hash(i + 1) < 0.5 ? 0 : 1], s = Math.min(1, v / 220), h = hash(i), tx = -uy, ty = ux;
    const x = (gx - GX0 + 1.5) * PX + ux * PX * 0.42, y = (gy - GROUND_ROW + 1.5) * PX + uy * PX * 0.42;
    g.strokeStyle = skin[0]; g.lineWidth = 1.2;                         // a fuzz of moss
    g.beginPath();
    for (let k = -2; k <= 2; k++) { const a = hash(i * 5 + k), len = (1.2 + a * 3.4) * s; g.moveTo(x + tx * k * 2, y + ty * k * 2); g.lineTo(x + tx * (k * 2 + (a - 0.5) * 2) + ux * len, y + ty * (k * 2 + (a - 0.5) * 2) + uy * len); }
    g.stroke();
    if (h < 0.2 && v > 90) {                                            // caps on stalks, some of them lit
      const len = (3 + h * 22) * s, ex = x + ux * len + tx * (h - 0.1) * 20, ey = y + uy * len + ty * (h - 0.1) * 20;
      g.strokeStyle = skin[1]; g.lineWidth = 1.1; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + ux * len * 0.6, y + uy * len * 0.6, ex, ey); g.stroke();
      if (v > 170) { g.fillStyle = skin[3]; g.globalAlpha = 0.22; g.beginPath(); g.arc(ex, ey, 5.5 * s, 0, 7); g.fill(); g.globalAlpha = 1; }
      g.fillStyle = skin[2]; g.beginPath(); g.ellipse(ex, ey, 3.2 * s, 2 * s, Math.atan2(ty, tx), 0, 7); g.fill();
      g.fillStyle = skin[3]; g.beginPath(); g.arc(ex + ux, ey + uy, 0.8 * s, 0, 7); g.fill();
    } else if (h > 0.88 && v > 130) {                                    // a curling feeler of root
      const len = (6 + (h - 0.88) * 70) * s;
      g.strokeStyle = skin[0]; g.lineWidth = 0.9; g.beginPath(); g.moveTo(x, y);
      g.bezierCurveTo(x + ux * len * 0.5 + tx * len * 0.4, y + uy * len * 0.5 + ty * len * 0.4, x + ux * len - tx * len * 0.3, y + uy * len - ty * len * 0.3, x + ux * len * 0.8 + tx * len * 0.25, y + uy * len * 0.8 + ty * len * 0.25); g.stroke();
      g.fillStyle = skin[3]; g.beginPath(); g.arc(x + ux * len * 0.8 + tx * len * 0.25, y + uy * len * 0.8 + ty * len * 0.25, 1.1, 0, 7); g.fill();
    }
  }
  return cvs;
}
export function drawGrowth(c, w) {
  if (!w.grow) return;
  const now = performance.now();
  if (!ART || ART.w !== w || (ART.rev !== w.growRev + ':' + w.hillRev && now - ART.at > 400)) { const cvs = paintGrowth(w); ART = { cvs, w, rev: w.growRev + ':' + w.hillRev, at: now }; }
  const was = c.globalAlpha;
  for (let k = 0; k < 2; k++) {                       // the two halves breathe against each other
    c.globalAlpha = 0.78 + 0.22 * Math.sin(now / 900 + k * 3.14);
    c.drawImage(ART.cvs[k], LEFT - CELL, GROUND - CELL, RIGHT - LEFT + 2 * CELL, BOTTOM - GROUND + 2 * CELL);
  }
  c.globalAlpha = was;
}

// ---------- legs and markings ----------
// three or so pairs, stepping against each other, feet reaching for whatever the body is walking on
export function drawLegs(c, m) {
  if (m.wet) return;
  const gx = m.gx || 0, gy = m.gy === undefined ? 1 : m.gy, tx = -gy, ty = gx;
  const pairs = 2 + Math.round(Math.min(1, m.limbs || 0) * 1.4 + (m.id % 3 === 0 ? 0.6 : 0));
  const len = m.r * (1.05 + (m.id % 5) * 0.06), air = m.fall > 40 ? 0.45 : 1, phase = (m.walk || 0) * 2.2 + m.id;
  c.strokeStyle = 'rgba(14,9,8,0.82)'; c.lineWidth = Math.max(0.9, m.r * 0.13); c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath();
  for (let k = 0; k < pairs; k++) for (let side = 0; side < 2; side++) {
    const along = (k - (pairs - 1) / 2) * m.r * 0.72 + (side ? 2 : -2);
    const swing = Math.sin(phase + k * 2.1 + side * Math.PI), lift = Math.max(0, Math.cos(phase + k * 2.1 + side * Math.PI)) * m.r * 0.22;
    const hx = m.x + tx * along * 0.55, hy = m.y + ty * along * 0.55;
    const fx = m.x + tx * (along * 1.35 + swing * m.r * 0.4) + gx * (len * air - lift), fy = m.y + ty * (along * 1.35 + swing * m.r * 0.4) + gy * (len * air - lift);
    const kx = (hx + fx) / 2 + tx * along * 0.4 - gx * m.r * 0.34, ky = (hy + fy) / 2 + ty * along * 0.4 - gy * m.r * 0.34;
    c.moveTo(hx, hy); c.lineTo(kx, ky); c.lineTo(fx, fy);
  }
  c.stroke();
}
// no two alike: freckles, a saddle band, a nick from some old fight, a pale blaze, a lucky spot
export function drawMarkings(c, m) {
  const h = Math.imul(m.id, 2654435761) >>> 0, kind = h % 7, r = m.r, a = m.h;
  if (kind > 4) return;
  const x = m.x, y = m.y, fx = Math.cos(a), fy = Math.sin(a), sx = -fy, sy = fx;
  const at = (f, s) => [x + fx * f * r + sx * s * r, y + fy * f * r + sy * s * r];
  if (kind === 0) { c.fillStyle = 'rgba(30,16,12,0.5)'; c.beginPath(); for (let k = 0; k < 4; k++) { const [px, py] = at(-0.5 + ((h >> (k * 3)) & 7) / 14, -0.34 + ((h >> (k * 3 + 9)) & 7) / 10.5); c.moveTo(px + r * 0.1, py); c.arc(px, py, r * 0.1, 0, 7); } c.fill(); }
  else if (kind === 1) { c.strokeStyle = h & 64 ? 'rgba(255,240,210,0.55)' : 'rgba(20,10,10,0.45)'; c.lineWidth = r * 0.2; c.beginPath(); const f = -0.35 + ((h >> 8) & 7) / 20; c.moveTo(...at(f, -0.55)); c.quadraticCurveTo(...at(f + 0.22, 0), ...at(f, 0.55)); c.stroke(); }
  else if (kind === 2) { c.strokeStyle = 'rgba(255,214,196,0.8)'; c.lineWidth = Math.max(0.7, r * 0.09); c.beginPath(); const s = h & 128 ? 0.3 : -0.3; c.moveTo(...at(0.1, s - 0.22)); c.lineTo(...at(-0.3, s + 0.2)); c.stroke(); }
  else if (kind === 3) { c.fillStyle = 'rgba(255,248,226,0.5)'; c.beginPath(); const [px, py] = at(0.42, 0); c.ellipse(px, py, r * 0.3, r * 0.14, a, 0, 7); c.fill(); }
  else { c.fillStyle = ['#ffd23c', '#ff6a5a', '#6ad8ff', '#c98aff'][(h >> 10) & 3]; c.beginPath(); const [px, py] = at(-0.42, h & 32 ? 0.22 : -0.22); c.arc(px, py, r * 0.15, 0, 7); c.fill(); }
}

// ---------- what makes one hill unlike another: all of it alive or weather ----------
export function drawPlaces(c, w) {                       // under the creatures
  const t = performance.now() / 1000;
  for (const f of w.features || []) {
    if (f.k === 'mire') {                               // a sour mould: soft lobes that swell and sink, spitting spores
      for (let k = 0; k < 18; k++) {
        const a = k * 2.4, d = Math.sqrt((k + 0.5) / 18) * f.r * 0.92, x = f.x + Math.cos(a) * d, y = f.y + Math.sin(a) * d * 0.55, s = (9 + hash(k) * 15) * (1 + 0.14 * Math.sin(t * 1.3 + k));
        c.fillStyle = k % 3 ? 'rgba(112,74,118,0.26)' : 'rgba(146,60,126,0.3)'; c.beginPath(); c.ellipse(x, y, s, s * 0.7, a, 0, 7); c.fill();
        const p = (t * (0.16 + hash(k + 3) * 0.2) + hash(k + 9)) % 1; c.fillStyle = `rgba(232,150,214,${0.65 * (1 - p)})`; c.beginPath(); c.arc(x + Math.sin(p * 5 + k) * 6, y - p * 34, 1.5, 0, 7); c.fill();
      }
    } else if (f.k === 'spring') {                      // brine welling up, salt crusting round it
      c.fillStyle = 'rgba(150,214,222,0.2)'; c.beginPath(); c.ellipse(f.x, f.y, f.r, f.r * 0.45, 0, 0, 7); c.fill();
      for (let k = 0; k < 22; k++) {
        const a = k * 0.286 + hash(k), x = f.x + Math.cos(a) * f.r * (0.86 + hash(k + 4) * 0.2), y = f.y + Math.sin(a) * f.r * 0.45, s = 2 + hash(k + 8) * 4;
        c.fillStyle = k % 2 ? '#e9f6f4' : '#bfe0e2'; c.beginPath(); c.moveTo(x - s * 0.6, y); c.lineTo(x, y - s * 1.7); c.lineTo(x + s * 0.6, y); c.fill();
      }
      c.strokeStyle = 'rgba(240,252,252,0.6)'; c.lineWidth = 1.2;
      for (let k = 0; k < 4; k++) { const p = (t * 0.4 + k * 0.25) % 1; c.globalAlpha = 1 - p; c.beginPath(); c.arc(f.x + (hash(k + 30) - 0.5) * f.r, f.y - p * 22, 1.5 + p * 2.5, 0, 7); c.stroke(); }
      c.globalAlpha = 1;
    }
  }
  if (w.splash && w.t - w.splash[2] < 1) { const p = w.t - w.splash[2]; c.strokeStyle = `rgba(230,248,255,${1 - p})`; c.lineWidth = 2.5; c.beginPath(); c.arc(w.splash[0], w.splash[1], 6 + p * 22, 0, 7); c.stroke(); }
}
export function drawPlacesOver(c, w) {                   // over them: fronds to hide in, and wind you can see
  const t = performance.now() / 1000;
  c.lineCap = 'round';
  for (const f of w.features || []) {
    if (f.k === 'grass') {
      const air = f.y < GROUND;
      for (let pass = 0; pass < 2; pass++) {
        c.strokeStyle = pass ? 'rgba(190,196,92,0.72)' : 'rgba(112,128,52,0.8)'; c.lineWidth = pass ? 1.6 : 2.6; c.beginPath();
        for (let k = pass; k < 36; k += 2) {
          const x = f.x - f.r + (k + hash(k)) * f.r / 18, base = air ? GROUND + 2 : f.y + 8, h = 16 + hash(k + 5) * 30, sway = Math.sin(t * 1.1 + k * 0.9 + f.x) * 5;
          if (!air && !hard(w, x, base + 10) && !hard(w, x, base + 22)) continue;
          c.moveTo(x, base); c.bezierCurveTo(x - sway * 0.4, base - h * 0.4, x + sway, base - h * 0.7, x + sway * 1.7, base - h);
        }
        c.stroke();
      }
    } else if (f.k === 'gust') {
      c.strokeStyle = 'rgba(236,208,156,0.5)'; c.lineWidth = 1.4; c.beginPath();
      for (let k = 0; k < 16; k++) { const y = GROUND - 8 - hash(k) * 110, x = f.x + (hash(k + 2) - 0.5) * 140 + Math.sin(t * 6 + k) * 6; if (x < LEFT || x > RIGHT) continue; c.moveTo(x, y); c.quadraticCurveTo(x - f.h * 14, y - 5, x - f.h * (24 + hash(k + 5) * 26), y); }
      c.stroke();
    }
  }
}

// ---------- a family's nest in a hill: their weave lining whatever they can stand on, not a hoop in the air ----------
export function drawLining(c, w, x, y, r, tint, seed, live) {
  const cx = Math.floor((x + R) / CELL), cy = Math.floor((y + R) / CELL), n = Math.ceil(r / CELL);
  const bed = [], straw = [], edge = [];
  for (let gy = cy - n; gy <= cy + n; gy++) for (let gx = cx - n; gx <= cx + n; gx++) {
    if (gx < GX0 || gx >= GX0 + COLS || gy < GY0 || gy >= GY0 + ROWS) continue;
    const px = (gx + 0.5) * CELL - R, py = (gy + 0.5) * CELL - R, d = Math.hypot(px - x, py - y);
    if (d > r || hard(w, px, py)) continue;
    for (let k = 0; k < 4; k++) {
      const dx = [0, -1, 1, 0][k], dy = [1, 0, 0, -1][k];
      if (!hard(w, px + dx * CELL, py + dy * CELL)) continue;
      const fx = px + dx * CELL * 0.5, fy = py + dy * CELL * 0.5, ax = Math.abs(dy), ay = Math.abs(dx), h = hash(gy * GN + gx + k * 97 + seed);
      if (k === 0) bed.push([fx, fy, h]);
      straw.push([fx, fy, ax, ay, -dx, -dy, h]);
      edge.push([fx - ax * 8, fy - ay * 8, fx - dx * (1.5 + h * 3), fy - dy * (1.5 + h * 3), fx + ax * 8, fy + ay * 8]);
    }
  }
  c.lineCap = 'round';
  c.fillStyle = 'rgba(92,70,40,0.55)'; c.beginPath(); for (const [fx, fy, h] of bed) { c.moveTo(fx + 9, fy); c.ellipse(fx, fy - 1, 9, 3 + h * 2.5, 0, 0, 7); } c.fill();
  c.strokeStyle = live ? 'rgba(206,172,112,0.75)' : 'rgba(120,108,92,0.45)'; c.lineWidth = 1.1; c.beginPath();
  for (const [fx, fy, ax, ay, ox, oy, h] of straw) { const s = (h - 0.5) * 8; c.moveTo(fx - ax * 7 + ox * s * 0.3, fy - ay * 7 + oy * s * 0.3); c.quadraticCurveTo(fx + ox * (4 + h * 4), fy + oy * (4 + h * 4), fx + ax * 7 - ox * s * 0.2, fy + ay * 7 - oy * s * 0.2); }
  c.stroke();
  if (live && tint) { c.strokeStyle = tint; c.lineWidth = 2; c.beginPath(); for (const [a, b, d, e, f, g] of edge) { c.moveTo(a, b); c.quadraticCurveTo(d, e, f, g); } c.stroke(); }
}
