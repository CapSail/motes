// Things that exist in one world only. Each preset world gets its own, and every one of them does a job:
// the World Tree feeds, the dust devil sows, the maze moves, tall grass hides, salt springs wash parasites off,
// the mire breeds them, and each of the Two Kingdoms crowns a monarch.
let A;
export function featInit(api) { A = api; }

export const FEATURE_TEXT = {
  garden: ['🌳', 'The World Tree', 'Its golden fruit is worth three ordinary plants, and everyone knows it.'],
  barrens: ['🌪️', 'The Dust Devil', 'It throws everything around and leaves good soil behind.'],
  maze: ['🚪', 'Shifting gates and the Vault', 'The rings turn. Yesterday’s way home may be a wall today.'],
  hunting: ['🌾', 'Tall grass', 'Anything standing in it is only seen up close.'],
  swarm: ['🧂', 'Salt springs and the Mire', 'The springs wash parasites off. The mire feeds them and slows everyone else.'],
  kingdoms: ['👑', 'Crowns', 'Each side crowns a monarch who ages slowly and keeps subjects strong.'],
};

// ring walls of the maze: [radius as a share of the dish, starting angle of its first gate]
const RINGS = [[0.28, 0], [0.5, 1.6], [0.73, 3.1]];
function turnMaze(w, f) {
  const { R, CELL } = A, st = w.st;
  for (const i of f.cells) { A.unfix(w, i); if (st[i] === 1 && w.hp[i] === 255 && !w.own[i]) { st[i] = 0; w.hp[i] = 0; w.stCount--; } }
  f.cells = [];
  RINGS.forEach(([share, off], n) => {
    const rad = R * share, turn = off + f.phase * (n === 1 ? -0.7 : 0.7), gaps = [turn, turn + 2.1, turn + 4.2];
    for (let a = 0; a < 6.283; a += CELL * 0.6 / rad) {
      if (gaps.some(g => Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g))) < 26 / rad)) continue;
      const i = A.cidx(Math.cos(a) * rad, Math.sin(a) * rad);
      if (i >= 0 && st[i] === 0) { st[i] = 1; w.hp[i] = 255; w.own[i] = 0; w.stCount = (w.stCount || 0) + 1; A.fix(w, i); f.cells.push(i); }
    }
  });
  A.clearWalls(w);
}

export function featSetup(w, id) {
  const { R } = A, F = [], at = (r, a) => ({ x: Math.round(Math.cos(a) * R * r), y: Math.round(Math.sin(a) * R * r) });
  if (id === 'garden') {
    A.stone(w, 0, 0, 24);
    F.push({ k: 'tree', x: 0, y: 0, t: 1 });
  } else if (id === 'barrens') F.push({ k: 'devil', x: R * 0.25, y: R * 0.2, h: 2.4, t: 0 });
  else if (id === 'maze') { const f = { k: 'maze', x: 0, y: 0, phase: 0, t: 50, cells: [] }; F.push(f); turnMaze(w, f); }
  else if (id === 'hunting') for (const [r, a, s] of [[0.28, 0.9, 78], [0.32, 3.9, 70], [0.62, 1.8, 84], [0.64, 3.4, 66], [0.62, 5.2, 76], [0.05, 0, 60]]) F.push(Object.assign({ k: 'grass', r: s }, at(r, a)));
  else if (id === 'swarm') { F.push({ k: 'mire', x: 0, y: 0, r: 105 }); for (const a of [0.5, 2.6, 4.7]) F.push(Object.assign({ k: 'spring', r: 52 }, at(0.62, a))); }
  w.features = F.length ? F : null;
}

const within = (f, o) => (o.x - f.x) ** 2 + (o.y - f.y) ** 2 < f.r * f.r;
function fruit(w, x, y) { const p = A.spawnFood(w, x, y, 0, 55); return !!p; }
const gilded = (w, x, y, r) => { let n = 0; for (const p of w.food) if (!p.dead && p.k === 0 && p.e > 30 && (p.x - x) ** 2 + (p.y - y) ** 2 < r * r) n++; return n; };

export const ARRIVE = { wait: 80, hunt: 4, para: 4, thief: 2, huntShare: 0.05, mirePara: 14 };
export function featStep(w, dt) {
  const F = w.features, { R, rand } = A;
  if (F) {
    for (const m of w.motes) m.grass = 0;
    for (const f of F) {
      if (f.k === 'tree') {
        f.t -= dt; if (f.t > 0) continue; f.t = 5;
        if (gilded(w, f.x, f.y, 150) < 14) for (let k = 0; k < 2; k++) { const a = rand() * 6.283, d = 42 + rand() * 80; fruit(w, f.x + Math.cos(a) * d, f.y + Math.sin(a) * d); }
      } else if (f.k === 'maze') {
        f.t -= dt;
        if (f.t <= 0) { f.t = 50; f.phase++; turnMaze(w, f); w.shifted = w.t; if (f.phase === 1) A.log(w, 'The maze shifts: the gates have moved.', 'event'); }
        f.v = (f.v || 0) - dt; if (f.v <= 0) { f.v = 7; if (gilded(w, 0, 0, R * 0.24) < 9) { const a = rand() * 6.283, d = rand() * 90; fruit(w, Math.cos(a) * d, Math.sin(a) * d); } }
      } else if (f.k === 'devil') {
        f.h += (rand() - 0.5) * 2.2 * Math.sqrt(dt);
        const nx = f.x + Math.cos(f.h) * 26 * dt, ny = f.y + Math.sin(f.h) * 26 * dt;
        if (nx * nx + ny * ny > (R - 50) ** 2 || A.solidAt(w, nx, ny)) { f.h += 2.5; if (A.solidAt(w, f.x, f.y)) { f.x = (rand() - 0.5) * R; f.y = (rand() - 0.5) * R; } }
        else { f.x = nx; f.y = ny; }
        const grab = (o, s, pull) => { const dx = o.x - f.x, dy = o.y - f.y, d = Math.hypot(dx, dy); if (d > 46 || d < 1) return false; const x = o.x + (-dy / d * s - dx / d * s * pull) * dt, y = o.y + (dx / d * s - dy / d * s * pull) * dt; if (x * x + y * y < (R - 12) ** 2 && !A.solidAt(w, x, y)) { o.x = x; o.y = y; } return true; };
        for (const m of w.motes) if (!m.dead && !m.fav && grab(m, 70, 0.25)) { m.h += 4 * Math.min(dt, 0.25); m.v *= 0.96; }
        for (const p of w.food) if (!p.dead && grab(p, 60, -0.55) && rand() < 1.1 * dt) {      // and what it picks up it throws well clear, so nothing heaps up behind it
          const a = rand() * 6.283, d = 60 + rand() * 130, x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d; if (x * x + y * y < (R - 12) ** 2 && !A.solidAt(w, x, y)) { p.x = x; p.y = y; }
        }
        f.t -= dt; if (f.t <= 0) { f.t = 0.7; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const i = A.cidx(f.x + dx * A.CELL, f.y + dy * A.CELL); if (i >= 0 && w.st[i] !== 255) { w.nut[i] = Math.min(1.35, w.nut[i] + 0.5); if (w.base) w.base[i] = Math.min(1.1, w.base[i] + 0.12); } } if (rand() < 0.25) A.spawnFood(w, f.x, f.y, 0, 18); }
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
  newcomers(w, dt);
}

// A dish that has lost its hunters, parasites or egg thieves does not stay tame forever: after a quiet spell a small
// party wanders in from the edge. From then on they live, mate and die by the same rules as everyone else.
const ARRIVALS = [
  ['hunt', 4, m => !m.para && !m.brood && m.diet >= 0.55, 'A hunting party has wandered in from the edge of the dish.', { brain: 'hunter', diet: 0.76, size: 0.6, speed: 0.72, bond: 0.8, arms: 1, tool: 0, energy: 0.95 }],
  ['para', 6, m => m.para, 'Something small and hungry has drifted in: new Freeloaders.', { brain: 'scavenger', diet: 0.5, size: 0.35, speed: 0.68, role: 'parasite', energy: 0.95 }],
  ['thief', 4, m => m.brood, 'Porch Pirates have slipped in from the edge of the dish.', { brain: 'scavenger', diet: 0.5, size: 0.4, speed: 0.62, role: 'brood', arms: 0, energy: 0.95 }],
];
function newcomers(w, dt) {
  w.arriveT = (w.arriveT || 0) + dt; if (w.arriveT < 5) return;
  const step = w.arriveT; w.arriveT = 0;
  if (w.challenge || w.events === false) return;
  const gone = w.gone || (w.gone = {});
  for (const [key, n, is, text, design] of ARRIVALS) {
    let c = 0; for (const m of w.motes) if (is(m)) c++; for (const e of w.eggs) if (is(e.m)) c++;
    const need = key === 'hunt' ? Math.max(ARRIVE.hunt, Math.round(w.motes.length * ARRIVE.huntShare)) : key === 'para' && w.mire ? ARRIVE.mirePara : ARRIVE[key];
    if (c >= need) { gone[key] = 0; continue; }
    gone[key] = (gone[key] || 0) + step;
    if (gone[key] < ARRIVE.wait || w.motes.length < (key === 'para' ? 60 : 35) || w.motes.length + n >= w.maxPop) continue;
    for (let k = 0; k < 12; k++) {
      const a = A.rand() * 6.283, x = Math.cos(a) * A.R * 0.78, y = Math.sin(a) * A.R * 0.78;
      if (A.solidAt(w, x, y) || !A.spawn(w, x, y, design, n)) continue;
      gone[key] = 0; A.log(w, text, 'event'); break;
    }
  }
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
