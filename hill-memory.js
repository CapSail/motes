// What a creature remembers about its hill: the way home, where it last ate, where it got hurt, which chambers it has not seen
// lately. Plain memory, not a rule about who lives: the brain still decides, and hill-paths.js only reads this to pick a way.
import { plug } from './hooks.js';
import { rand } from './sim.js';

export const STRAY = 26, HOMED = 7;          // path steps from home at which it turns back, and at which it counts as back

export function roomAt(w, x, y) {            // the chamber it is standing in, or -1 out in a tunnel or on the meadow
  let best = -1, near = 1;
  for (let k = 0; k < (w.rooms ? w.rooms.length : 0); k++) {
    const [rx, ry, hw, hh] = w.rooms[k], d = ((x - rx) / (hw || 80)) ** 2 + ((y - ry) / (hh || 60)) ** 2;
    if (d < near) { near = d; best = k; }
  }
  return best;
}

const mind = m => m.mind || (m.mind = { seen: {}, ate: -1, bad: -1, badT: -999, e: m.e, hp: m.hp });

function step(w, dt) {
  if (!w.hill || !w.rooms || (w.tMind = (w.tMind || 0) + dt) < 0.6) return;
  w.tMind = 0;
  const ill = w.motes.filter(o => !o.dead && o.sick > 0);
  if (ill.length) for (const m of w.motes) {                           // the healthy notice who is ill nearby
    if (m.dead || m.sick > 0) continue;
    for (const o of ill) if (Math.abs(o.x - m.x) < 34 && Math.abs(o.y - m.y) < 34) { m.avoid = [o.x, o.y, w.t]; break; }
  }
  for (const m of w.motes) {
    if (m.dead) continue;
    const q = mind(m), k = roomAt(w, m.x, m.y);
    if (k >= 0) {
      q.seen[k] = Math.round(w.t);
      if (m.actK === 1 && w.t - m.actT < 1.2) q.ate = k;                 // a meal: worth coming back to
      if (m.hurt > 0) { q.bad = k; q.badT = w.t; }                       // got hurt here: give it a wide berth for a while
    }
  }
}

// where to wander next: of a few chambers, the one it has gone longest without seeing, and not the one that bit it
export function nextRoom(w, m) {
  const q = mind(m), n = w.rooms.length;
  let best = -1, age = -Infinity;
  for (let t = 0; t < 3; t++) {
    const k = (rand() * n) | 0; if (k === q.bad && w.t - q.badT < 90) continue;
    const since = w.t - (q.seen[k] ?? -999);
    if (since > age) { age = since; best = k; }
  }
  return best;
}

export const larder = m => (m.mind ? m.mind.ate : -1);

function save(w, out) {
  if (!w.hill) return;
  out.minds = w.motes.filter(m => m.mind && (m.mind.ate >= 0 || m.mind.bad >= 0)).map(m => [m.id, m.mind.ate, m.mind.bad, Math.round(m.mind.badT)]);
}
function load(w, d) {
  if (!d || !d.minds) return;
  const by = new Map(w.motes.map(m => [m.id, m]));
  for (const [id, ate, bad, badT] of d.minds) { const m = by.get(id); if (m) { const q = mind(m); q.ate = ate; q.bad = bad; q.badT = badT; } }
}

plug({ step, save, load });
