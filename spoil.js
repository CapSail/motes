// What a hill leaves behind: the dirt its diggers carry up, which heaps into a mound beside each way in,
// and the shells of its dead, which get carried off into heaps of their own. Both grow only from what the
// creatures actually did. Nothing here feeds, breeds or kills anyone.
import { plug } from './hooks.js';
import { fields, homeField, go } from './hill-paths.js';
import { LEFT, GROUND, COLS, openCell, solid } from './hill-shape.js';
import { CELL, GN, cidx } from './sim.js';
import { toward } from './eco.js';

const HIGH = 52, STEEP = 7, LIP = 13, PELLET = 8, HUSKS = 60, ROT = 600;
const colOf = x => Math.max(0, Math.min(COLS - 1, Math.floor((x - LEFT) / CELL)));
const doorway = (w, c) => (w.shafts || []).some(([x, wide]) => Math.abs(LEFT + (c + 0.5) * CELL - x) < wide / 2 + 3);

// how high loose earth can stand here: it always slopes down to nothing at the lip of a way in
function room(w, c) {
  let d = 1; while (d < 9 && !(c - d >= 0 && doorway(w, c - d)) && !(c + d < COLS && doorway(w, c + d))) d++;
  return Math.min(HIGH, d * LIP);
}
// a pellet lands, rolls on if the spot is full, and the heap slumps until no side is steeper than it can stand
function heap(w, c) {
  const h = w.mound;
  for (let k = 0, from = c; h[c] >= room(w, c); k++) {
    if (k > 30) return;
    const n = from + (k & 1 ? -1 : 1) * ((k >> 1) + 1);
    if (n >= 0 && n < COLS && !doorway(w, n)) c = n;
  }
  h[c] += PELLET;
  for (let k = 0; k < 24; k++) {
    let to = -1;
    for (const n of [c - 1, c + 1]) if (n >= 0 && n < COLS && !doorway(w, n) && h[c] - h[n] > STEEP && (to < 0 || h[n] < h[to])) to = n;
    if (to < 0) break;
    const move = (h[c] - h[to] - STEEP) / 2 + 0.3; h[c] -= move; h[to] += move; c = to;
  }
  h[c] = Math.min(room(w, c), h[c]);
}

// set down on the nearest stretch of ground wide enough to hold a heap, a little to one side of where it came up
function dropBy(w, x) {
  const to = x + (Math.random() < 0.5 ? -1 : 1) * (14 + Math.random() * 40);      // only scenery, so it leaves the hill's own dice alone
  let best = -1, score = Infinity;
  for (let c = 0; c < COLS; c++) {
    if (doorway(w, c)) continue;
    const top = room(w, c); if (w.mound[c] >= top) continue;
    const v = Math.abs(LEFT + (c + 0.5) * CELL - to) + (top < 30 ? 300 : 0); if (v < score) { score = v; best = c; }
  }
  if (best >= 0) heap(w, best);
}

function begin(w) {
  w.husks = w.husks || []; if (w.mound) return;
  w.mound = new Array(COLS).fill(0);
  // a hill that has been dug in already has its heaps to show for it
  for (let n = Math.min(260, (w.counters && w.counters.dug) || 0); n > 0; n--) dropBy(w, w.shafts && w.shafts.length ? w.shafts[n % w.shafts.length][0] : 0);
}

function dug(w, m) { if (!w.hill || !m) return; begin(w); if (!m.spoil) m.spoilT = w.t; m.spoil = Math.min(4, (m.spoil || 0) + 1); }

function died(w, m, why) {
  if (!w.hill || why === 'eaten' || m.age < m.matureAge) return;      // the very young leave nothing behind
  begin(w);
  if (w.husks.length >= HUSKS) w.husks.splice(Math.max(0, w.husks.findIndex(o => !o.shroom && !o.by)), 1);      // the strays go first: heaps last
  w.husks.push({ id: m.id, x: m.x, y: m.y, hue: m.hue, r: Math.max(3, Math.min(11, m.r)), t: w.t, by: 0, since: 0 });
}

// swimmers never haul: a walk with a load would take them out of their water
const landlubber = (w, m) => m.gills < 0.55 && !(w.water && w.water[cidx(m.x, m.y)]);
const free = (w, m) => landlubber(w, m) && !m.dead && !m.para && !m.brood && !m.load && !m.spoil && !m.carrying && m.diet <= 0.6 && m.e > m.cap * 0.55 && !(w.steer && w.steer.id === m.id);

function step(w, dt) {
  if (!w.hill) return;
  begin(w);
  // pellets: tipped out at the surface, or handed on up if the way is too long
  for (const m of w.motes) {
    if (!m.spoil || m.dead) continue;
    if (m.y <= GROUND + 6 || w.t - m.spoilT > 28) { for (let k = 0; k < m.spoil; k++) dropBy(w, m.x); m.spoil = 0; }
  }
  // shells: carried ones go where their bearer goes, the rest drop to the floor
  for (const h of w.husks) {
    if (h.by) {
      const m = w.byId && w.byId.get(h.by);
      if (!m || m.dead || m.carrying !== h.id) { h.by = 0; continue; }
      h.x = m.x; h.y = m.y;
      const long = w.t - h.since, away = m.home ? Math.hypot(m.x - m.home[0], m.y - m.home[1]) : 999;
      const company = long > 2 && away > 70 && w.husks.some(o => o !== h && !o.by && Math.abs(o.x - h.x) < 18 && Math.abs(o.y - h.y) < 14);
      if (company || (long > 7 && away > 120) || long > 18 || m.e < m.cap * 0.4) { h.by = 0; h.set = w.t; m.carrying = 0; }
    } else {
      const i = cidx(h.x, h.y);
      if (i >= 0 && openCell(w, i + GN)) h.y += 55 * dt;
      else if (i >= 0 && !solid(w, i)) { const bed = (Math.floor(h.y / CELL + 50) - 49) * CELL - 3; if (h.y < bed) h.y = Math.min(bed, h.y + 55 * dt); }
    }
  }
  w.tShell = (w.tShell || 0) - dt; if (w.tShell > 0) return; w.tShell = 0.6;
  for (const h of w.husks) {
    if (h.by || w.t - h.t < 8 || w.t - (h.set || -99) < 40 || (w.water && w.water[cidx(h.x, h.y)])) continue;
    const m = w.motes.find(m => !m.carrying && Math.abs(m.x - h.x) < m.r + 12 && Math.abs(m.y - h.y) < m.r + 12 && free(w, m));
    if (m) { h.by = m.id; h.since = w.t; m.carrying = h.id; }
  }
  // rain wears the mound down, and old shells go back into the soil, where something grows
  const wet = w.rain && w.rain.str > 0.4;
  for (let c = 0; c < COLS; c++) if (w.mound[c]) w.mound[c] = doorway(w, c) ? 0 : Math.max(0, Math.min(room(w, c), wet ? w.mound[c] * 0.998 - 0.02 : w.mound[c]));      // a new way in clears its own lip
  for (const h of w.husks) {
    h.shroom = !h.by && w.t - h.t > 60 && w.husks.some(o => o !== h && !o.by && Math.abs(o.x - h.x) < 20 && Math.abs(o.y - h.y) < 16);
    if (w.t - h.t > ROT) { const i = cidx(h.x, h.y); if (i >= 0 && w.nut) w.nut[i] = Math.min(1.5, w.nut[i] + 0.05); }
  }
  w.husks = w.husks.filter(h => w.t - h.t <= ROT && cidx(h.x, h.y) >= 0 && (h.by || !solid(w, cidx(h.x, h.y))));
}

// whoever has a load heads where it belongs
function steer(w, m, ch, sh) {
  if (!w.hill || (!m.spoil && !m.carrying) || (w.steer && w.steer.id === m.id)) return;
  if (!landlubber(w, m) || m.e < m.cap * 0.55 || w.t - (m.fleeing || -99) < 2) return;      // hunger and danger come first
  const i = cidx(m.x, m.y); if (i < 0) return;
  const f = fields(w);
  if (m.spoil) { if (m.y > GROUND) go(w, m, ch, sh, f.air, 1.7, 0.8); return; }
  let near = null, best = 500;
  for (const h of w.husks || []) if (!h.by && h.id !== m.carrying) { const d = Math.hypot(h.x - m.x, h.y - m.y); if (d < best) { best = d; near = h; } }
  if (near && go(w, m, ch, sh, homeField(w, f, near.x, near.y), 1.4, 0.7)) return;
  if (m.home) toward(m, ch, sh, 2 * m.x - m.home[0], 2 * m.y - m.home[1], 0.9, 0.5);
}

function save(w, out) { if (w.hill && w.mound) out.spoil = { mound: w.mound.map(v => Math.round(v * 10) / 10), husks: w.husks.map(h => ({ ...h, by: 0 })) }; }
function load(w, d) {
  const s = d && d.spoil;
  w.mound = s && s.mound ? s.mound.slice() : undefined; w.husks = s && s.husks ? s.husks.map(h => ({ ...h })) : [];
  if (w.motes) for (const m of w.motes) m.carrying = 0;
}

plug({ step, steer, save, load, dug, died });

// ---------- what you see ----------
// an empty shell on its back: pale as bone, head to one side, legs curled in the air
const shell = (c, x, y, r, hue, fade) => {
  c.globalAlpha = fade; c.lineCap = 'round'; c.lineJoin = 'round';
  const edge = `hsl(${hue},14%,20%)`;
  c.strokeStyle = edge; c.lineWidth = Math.max(1, r * 0.3); c.beginPath();
  for (const k of [-0.5, 0.05, 0.6]) { c.moveTo(x + k * r, y - r * 0.3); c.lineTo(x + k * r * 1.5, y - r * 1.25); c.lineTo(x + k * r * 1.5 + (k < 0 ? r * 0.5 : -r * 0.5), y - r * 1.5); }
  c.stroke();
  c.fillStyle = `hsl(${hue},12%,58%)`; c.lineWidth = Math.max(0.8, r * 0.2);
  c.beginPath(); c.ellipse(x - r * 0.3, y, r * 0.95, r * 0.55, 0, 0, 6.2832); c.fill(); c.stroke();
  c.beginPath(); c.arc(x + r * 0.9, y, r * 0.48, 0, 6.2832); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(x - r * 0.45, y - r * 0.5); c.quadraticCurveTo(x - r * 0.3, y, x - r * 0.45, y + r * 0.5); c.stroke();
  c.globalAlpha = 1;
};

export function drawShells(c, w, carried, z) {
  if (!w.hill || !w.husks || z < 0.45) return;
  const night = (w.light || 1) < 0.4;
  for (const h of w.husks) {
    if (!!h.by !== carried) continue;
    const fade = Math.max(0.25, Math.min(1, (ROT - (w.t - h.t)) / 180)), y = carried ? h.y - h.r * 1.7 : h.y;
    shell(c, h.x, y, h.r * 0.85, h.hue, fade);
    if (!carried && h.shroom) {
      const s = h.r * (0.5 + 0.5 * Math.min(1, (w.t - h.t - 60) / 200)), x = h.x + h.r * 0.5;
      c.strokeStyle = '#e8dcc4'; c.lineWidth = Math.max(0.8, s * 0.28); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + s * 0.3, y - s * 0.8, x + s * 0.15, y - s * 1.5); c.stroke();
      c.fillStyle = night ? '#9fe8d4' : '#d9a066'; c.beginPath(); c.ellipse(x + s * 0.15, y - s * 1.5, s * 0.8, s * 0.55, 0, 3.1416, 0); c.fill();
    }
  }
}

// a crumb of earth held in the jaws
export function drawPellet(c, m, z) {
  if (!m.spoil || z < 0.7) return;
  const r = m.r, x = m.x + Math.cos(m.h) * r * 1.9 - (m.gx || 0) * r * 0.5, y = m.y + Math.sin(m.h) * r * 1.9 - (m.gy === undefined ? 1 : m.gy) * r * 0.5;
  c.fillStyle = '#b98a58'; c.strokeStyle = '#3d2716'; c.lineWidth = Math.max(0.7, r * 0.16);
  c.beginPath(); c.arc(x, y, r * (0.42 + m.spoil * 0.07), 0, 6.2832); c.fill(); c.stroke();
}
