import { GROUND, LEFT, RIGHT } from './hill.js';
import { ripeSpot } from './hill-life.js';
// Things that exist in one world only. Each preset world gets its own, and every one of them does a job:
// the World Tree feeds, the dust devil sows, the maze moves, tall grass hides, salt springs wash parasites off,
// the mire breeds them, and each of the Two Kingdoms crowns a monarch.
let A;
export function featInit(api) { A = api; }

export const FEATURE_TEXT = {
  garden: ['🍯', 'Golden walls', 'Where the growth is thickest it drops fruit worth three ordinary plants.'],
  barrens: ['💨', 'Dry wind and green pockets', 'Gusts scour the meadow. Water sits close under three patches of it.'],
  maze: ['🪨', 'Restless rock', 'The stone down here is slowly on the move. Yesterday’s way home may be a wall today.'],
  hunting: ['🌾', 'Frond thickets', 'Anything standing in them is only seen up close.'],
  swarm: ['🧂', 'Salt seeps and sour mould', 'The seeps wash leeches off. The mould feeds them and slows everyone else.'],
  kingdoms: ['👑', 'Two queens', 'Each side raises a queen who ages slowly and keeps her own strong.'],
};

// ring walls of the maze: [radius as a share of the dish, starting angle of its first gate]
const RINGS = [[0.28, 0], [0.5, 1.6], [0.73, 3.1]];
function turnMaze(w, f) {
  const { R, CELL } = A, st = w.st;
  for (const i of f.cells) { A.unfix(w, i); if (st[i] === 1 && w.hp[i] === 255 && !w.own[i]) { st[i] = 0; w.hp[i] = 0; w.stCount--; } }
  f.cells = [];
  RINGS.forEach(([share, off], n) => {
    const rad = 360 * share * (1 + 0.05 * Math.sin(f.phase * 1.7 + n * 2)), turn = off + f.phase * (n === 1 ? -0.7 : 0.7), gaps = [turn, turn + 2.1, turn + 4.2];
    for (let a = 0; a < 6.283; a += CELL * 0.6 / rad) {
      if (gaps.some(g => Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g))) < 26 / rad)) continue;
      const wob = rad * (1 + 0.09 * Math.sin(a * 5 + n * 2 + f.phase)), i = A.cidx(f.x + Math.cos(a) * wob, f.y + Math.sin(a) * wob);      // nothing alive grows in a perfect circle
      if (i >= 0 && st[i] === 0) { st[i] = 1; w.hp[i] = 255; w.own[i] = 0; w.stCount = (w.stCount || 0) + 1; A.fix(w, i); f.cells.push(i); }
    }
  });
  A.clearWalls(w); w.hillRev = (w.hillRev || 0) + 1;
}

export function featSetup(w, id) {
  const F = [], room = k => { const r = w.rooms[k % w.rooms.length]; return { x: r[0], y: r[1] + r[3] * 0.62 }; };
  if (id === 'garden') F.push({ k: 'bloom', x: 0, y: 0, t: 1 });
  else if (id === 'barrens') { F.push({ k: 'gust', x: LEFT, y: GROUND - 20, h: 1, t: 0 }); for (const x of [-268, 24, 280]) F.push({ k: 'oasis', x, y: GROUND, r: 62, t: 0 }); }
  else if (id === 'maze') { const f = { k: 'maze', x: 0, y: 90, phase: 0, t: 50, cells: [] }; F.push(f); turnMaze(w, f); }
  else if (id === 'hunting') { for (const x of [-300, -110, 96, 286]) F.push({ k: 'grass', x, y: GROUND - 14, r: 60 }); for (const k of [4, 7, 8]) F.push(Object.assign({ k: 'grass', r: 62 }, room(k))); }
  else if (id === 'swarm') { F.push(Object.assign({ k: 'mire', r: 84 }, room(12))); for (const k of [4, 10, 15]) F.push(Object.assign({ k: 'spring', r: 42 }, room(k))); }
  w.features = F.length ? F : null;
}

const within = (f, o) => (o.x - f.x) ** 2 + (o.y - f.y) ** 2 < f.r * f.r;
function fruit(w, x, y) { const p = A.spawnFood(w, x, y, 0, 55); return !!p; }
const gilded = (w, x, y, r) => { let n = 0; for (const p of w.food) if (!p.dead && p.k === 0 && p.e > 30 && (p.x - x) ** 2 + (p.y - y) ** 2 < r * r) n++; return n; };

export function featStep(w, dt) {
  const F = w.features, { R, rand } = A;
  if (F) {
    for (const m of w.motes) m.grass = 0;
    for (const f of F) {
      if (f.k === 'bloom') {                              // the thickest growth fruits
        f.t -= dt; if (f.t > 0) continue; f.t = 2.5;
        const p = ripeSpot(w); if (p && gilded(w, p[0], p[1], 90) < 3) fruit(w, p[0], p[1]);
      } else if (f.k === 'maze') {
        f.t -= dt;
        if (f.t <= 0) { f.t = 50; f.phase++; turnMaze(w, f); w.shifted = w.t; if (f.phase === 1) A.log(w, 'The maze shifts: the gates have moved.', 'event'); }
        f.v = (f.v || 0) - dt; if (f.v <= 0) { f.v = 7; if (gilded(w, f.x, f.y, 170) < 9) { const a = rand() * 6.283, d = rand() * 70; fruit(w, f.x + Math.cos(a) * d, f.y + Math.sin(a) * d); } }
      } else if (f.k === 'gust') {                        // a front of wind that crosses the meadow, then another from the other side
        f.x += f.h * 130 * dt;
        if (f.x > RIGHT + 500 || f.x < LEFT - 500) f.h = -f.h;
        for (const m of w.motes) if (!m.dead && !m.fav && Math.abs(m.x - f.x) < 55 && m.y < GROUND) m.x = Math.max(LEFT + 12, Math.min(RIGHT - 12, m.x + f.h * 46 * dt));
        for (const p of w.food) if (!p.dead && p.y < GROUND && Math.abs(p.x - f.x) < 40 && rand() < 1.4 * dt) p.x = Math.max(LEFT + 20, Math.min(RIGHT - 20, p.x + f.h * (40 + rand() * 90)));
      } else if (f.k === 'oasis') {                     // ground water that never quite gives up
        f.t -= dt; if (f.t <= 0) { f.t = 1; for (let x = f.x - f.r; x <= f.x + f.r; x += A.CELL) for (let d = 0; d < 3; d++) { const i = A.cidx(x, GROUND + 7 + d * A.CELL); if (i >= 0 && w.damp && w.st[i] === 5) w.damp[i] = Math.max(w.damp[i], 0.75); } }
      } else if (f.k === 'grass') {
        for (const m of w.motes) if (within(f, m)) m.grass = 1;
      } else if (f.k === 'mire') {
        w.mire = 1;
        for (const m of w.motes) if (!m.dead && within(f, m)) { if (m.para) m.e = Math.min(m.cap, m.e + 2.2 * dt); else if (!m.fav) { m.v *= Math.max(0, 1 - 1.6 * dt); m.e -= 0.25 * dt; } }
      } else if (f.k === 'spring') {
        for (const m of w.motes) {
          if (m.dead || !m.para || !m.latch) continue; const h = w.byId.get(m.latch); if (!h || !within(f, h)) continue;
          m.latch = 0; m.latchCd = 9; m.e -= m.cap * 0.1; const a = rand() * 6.283, x = f.x + Math.cos(a) * (f.r + 14), y = f.y + Math.sin(a) * (f.r + 14); if (!A.solidAt(w, x, y)) { m.x = x; m.y = y; }
          w.counters.washed = (w.counters.washed || 0) + 1; w.splash = [h.x, h.y, w.t]; A.milestone(w, 'washed', 'A parasite was washed off in a salt spring.');
        }
        // a creature with something drinking from it heads for the nearest salt
        for (const m of w.motes) {
          if (m.dead || m.fav || w.t - m.leeched > 2.5) continue; const dx = f.x - m.x, dy = f.y - m.y, d = Math.hypot(dx, dy); if (d > 260 || d < f.r * 0.5 || !A.clearPath(w, m.x, m.y, f.x, f.y)) continue;
          if (F.some(o => o !== f && o.k === 'spring' && (o.x - m.x) ** 2 + (o.y - m.y) ** 2 < d * d)) continue;
          const off = Math.atan2(Math.sin(Math.atan2(dy, dx) - m.h), Math.cos(Math.atan2(dy, dx) - m.h)); m.h += Math.max(-1, Math.min(1, off)) * 3.5 * Math.min(dt, 0.25);
        }
      }
    }
  }
  if (w.realms) crowns(w, dt);
}


function crowns(w, dt) {
  for (const s of w.realms.sides) {
    if (!s) continue;
    let k = s.king ? w.byId.get(s.king) : null;
    if (!k || k.dead) {
      s.wait = (s.wait || 0) - dt; if (s.wait > 0) continue;
      let best = null, bs = -1;
      for (const m of w.motes) if (!m.dead && m.ln === s.ln && !m.para && !m.brood && m.age > m.matureAge && m.age < m.life * 0.6) { const v = m.kids * 5 + m.gen + m.r * 2 + m.kills * 3; if (v > bs) { bs = v; best = m; } }
      if (!best) { s.wait = 5; continue; }
      if (s.king) A.log(w, `${s.name} crowns ${best.name}. Long live the new monarch!`, 'event');
      else A.log(w, `${best.name} is crowned first monarch of ${s.name}.`, 'first');
      s.king = best.id; s.reigns = (s.reigns || 0) + 1; s.wait = 5; k = best;
    }
    k.age = Math.max(0, k.age - dt * 0.55);                       // the crown ages slowly
    k.e = Math.min(k.cap, k.e + 0.5 * dt);
    for (const m of w.motes) if (m !== k && !m.dead && m.ln === s.ln && (m.x - k.x) ** 2 + (m.y - k.y) ** 2 < 14400) m.e = Math.min(m.cap, m.e + 0.14 * dt);
  }
}
export const isMonarch = (w, m) => !!w.realms && w.realms.sides.some(s => s && s.king === m.id);
