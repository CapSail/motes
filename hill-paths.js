// Finding the way through tunnels (distance fields and scent trails) and the instincts that follow them.
import { GX0, COLS, GROUND_ROW, GROUND, N, openCell, openList, at, solid } from './hill-shape.js';
import { step } from './hill.js';
import { CELL, GN, cidx, rand } from './sim.js';
import { toward, ecoReady } from './eco.js';
import { swimOf, SWIMMER } from './water.js';

// ---------- finding the way: how many steps every open cell is from somewhere ----------
const Q = new Int32Array(N);

export function distances(w, targets, out) {
  const d = out || new Int16Array(N); d.fill(-1);
  let n = 0; for (const i of targets) if (i >= 0 && openCell(w, i) && d[i] < 0) { d[i] = 0; Q[n++] = i; }
  for (let h = 0; h < n; h++) {
    const i = Q[h], v = d[i] + 1;
    for (const j of [i - 1, i + 1, i - GN, i + GN]) if (d[j] < 0 && walkable(w, j)) { d[j] = v; Q[n++] = j; }
  }
  return d;
}

export const walkable = (w, i) => openCell(w, i) && (solid(w, i + GN) || solid(w, i - 1) || solid(w, i + 1) || solid(w, i - GN) || solid(w, i + GN - 1) || solid(w, i + GN + 1) || solid(w, i - GN - 1) || solid(w, i - GN + 1) || (!!w.water && w.water[i] === 1));

const FIELDS = new WeakMap();

export function fields(w) {
  let f = FIELDS.get(w);
  if (!f) FIELDS.set(w, f = { food: new Int16Array(N), air: new Int16Array(N), dry: new Int16Array(N), dig: new Int16Array(N), rooms: new Map(), homes: new Map(), t: -9, rev: -1 });
  if (w.t - f.t < 1.4 && f.rev === w.hillRev) return f;
  if (f.rev !== w.hillRev) { f.rooms.clear(); f.homes.clear(); }
  f.t = w.t; f.rev = w.hillRev;
  const food = []; for (const p of w.food) if (!p.dead) food.push(cidx(p.x, p.y));
  distances(w, food, f.food);
  const air = []; for (let gx = GX0; gx < GX0 + COLS; gx++) air.push((GROUND_ROW - 2) * GN + gx);
  distances(w, air, f.air);
  const dry = [], face = [];
  for (const i of openList(w)) if (!w.water || !w.water[i]) dry.push(i);
  distances(w, dry.concat(air), f.dry);
  if (w.nMark) { for (let i = 0; i < N; i++) if (w.mark[i]) for (const j of [i - 1, i + 1, i - GN, i + GN]) if (openCell(w, j)) face.push(j); }
  distances(w, face, f.dig);
  return f;
}

// the trails a nose can follow round corners: to meat and the meek, to a body worth drinking from, to unguarded eggs
function scent(w, f, kind) {
  let s = f[kind];
  if (!s) f[kind] = s = { d: new Int16Array(N), t: -9 };
  if (s.t !== f.t) {
    s.t = f.t; const from = [];
    if (kind === 'egg') { for (const e of w.eggs) from.push(cidx(e.x, e.y)); }
    else if (kind === 'host') { for (const o of w.motes) if (!o.dead && !o.para && o.r > 7) from.push(cidx(o.x, o.y)); }
    else { for (const o of w.motes) if (!o.dead && !o.para && o.diet <= 0.6) from.push(cidx(o.x, o.y)); for (const p of w.food) if (!p.dead && p.k === 1) from.push(cidx(p.x, p.y)); }
    distances(w, from, s.d);
  }
  return s.d;
}

function roomField(w, f, k) {
  let d = f.rooms.get(k);
  if (!d) { const [x, y] = w.rooms[k]; f.rooms.set(k, d = distances(w, [nearestOpen(w, x, y)])); }
  return d;
}

export function homeField(w, f, x, y) {
  const key = cidx(x, y); let d = f.homes.get(key);
  if (!d) f.homes.set(key, d = distances(w, [nearestOpen(w, x, y)]));
  return d;
}

function nearestOpen(w, x, y) {
  const i = cidx(x, y); if (i >= 0 && walkable(w, i)) return i;
  for (let r = 1; r < 14; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const j = cidx(x + dx * CELL, y + dy * CELL); if (j >= 0 && walkable(w, j)) return j; }
  return -1;
}

// two steps downhill from where it stands: a point to head for
function downhill(w, d, x, y) {
  let i = cidx(x, y); if (i < 0 || d[i] <= 0) return null;
  for (let step = 0; step < 3 && d[i] > 0; step++) {
    let best = i;
    for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) {
      if (!dx && !dy) continue; const j = i + dx + dy * GN;
      if (d[j] < 0 || (dx && dy && (!openCell(w, i + dx) || !openCell(w, i + dy * GN)))) continue;
      if (d[j] < d[best]) best = j;
    }
    if (best === i) break; i = best;
  }
  return at(i);
}

function go(w, m, ch, sh, d, kt, kr) {
  const p = downhill(w, d, m.x, m.y); if (!p) return false;
  toward(m, ch, sh, p[0], p[1], kt, kr); return true;
}

// ---------- instincts: the brain still decides, these only keep it from living and dying against the same bit of wall ----------
export function steer(w, m, ch, sh) {
  if (!w.hill || (w.steer && w.steer.id === m.id)) return;
  const i = cidx(m.x, m.y); if (i < 0) return;
  const f = fields(w), under = m.y > GROUND - 4, hunger = 1 - m.e / m.cap;
  if (w.water && w.water[i] && swimOf(m) < SWIMMER && m.gills < 0.62 && go(w, m, ch, sh, f.dry, 2.2, 0.7)) return;
  if (m.load) {                                              // a leaf to take home
    const h = m.home; if (h && go(w, m, ch, sh, homeField(w, f, h[0], h[1]), 2, 0.7)) return;
  }
  if (m.v < 3 && hunger > 0.3) { m.still = (m.still || 0) + 1; if (m.still > 14) { m.still = 0; m.h += (rand() - 0.5) * 3.4; } } else m.still = 0;      // wedged: try another way
  const beat = (w.t * (0.17 + (m.id % 5) * 0.021) + m.id * 0.618) % 1;           // stop, feel about, set off again: each at its own pace
  if (!globalThis.__NOPAUSE && hunger < 0.4 && m.hurt <= 0 && !m.load && !m.hunting && beat < 0.17) m.thrCap = Math.min(m.thrCap, 0.1);
  const killer = !m.para && !m.brood && m.diet > 0.6;
  if (hunger > 0.3 && (m.para || m.brood || killer) && !(m.para && m.latch)) {      // the same nose for the way there that a leaf eater has for greens
    const d = scent(w, f, m.para ? 'host' : m.brood ? 'egg' : 'meat');
    if (d[i] > 2) { go(w, m, ch, sh, d, 0.8 + hunger * 1.4, 0.85); return; }
    if (d[i] >= 0) return;
  }
  if (m.para || m.brood) { if (under && hunger > 0.5) go(w, m, ch, sh, f.food, 0.8, 0.5); return; }
  if (hunger > 0.4) { if (f.food[i] > 0) go(w, m, ch, sh, f.food, 0.7 + hunger * 1.6, 0.9); return; }
  if (w.nMark && f.dig[i] > 1 && (m.id + (w.t / 11 | 0)) % 3 === 0 && go(w, m, ch, sh, f.dig, 1.1, 0.3)) return;
  if (!w.rooms || !w.rooms.length) return;
  // grown and fed, it makes for where its own kind gather: tunnels are long and nobody can see round a bend
  if (ecoReady(w, m)) {
    const d = m.home ? homeField(w, f, m.home[0], m.home[1]) : roomField(w, f, (m.sp * 7 + (m.para ? 1 : 0)) % w.rooms.length);
    if (d[i] > 3) go(w, m, ch, sh, d, 1.2, 0.7);
    return;
  }
  // otherwise it has somewhere to be: a chamber, or up for some air, changing its mind now and then
  if (m.goT === undefined || w.t > m.goT) { m.goT = w.t + 26 + (m.id * 7 % 30); m.go = rand() < 0.22 ? -1 : (rand() * w.rooms.length) | 0; }
  if (m.home && w.light < 0.35) return;                       // the nest instinct handles bed time
  const d = m.go < 0 || m.go >= w.rooms.length ? f.air : roomField(w, f, m.go);
  if (d[i] > 6) go(w, m, ch, sh, d, 0.75, 0.2);
}
