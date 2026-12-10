// What happens in the hill each moment: digging, hauling, weather, gravity, and saving.
// The shape lives in hill-shape.js and path finding in hill-paths.js; both are passed on from here.
import { steer } from './hill-paths.js';
import { plug, hooks } from './hooks.js';
import { SOIL, GX0, GY0, COLS, ROWS, GROUND_ROW, LEFT, RIGHT, GROUND, N, SOFT, openCell, findShafts, openList, at, solid } from './hill-shape.js';
import { R, CELL, GN, cidx, spawnFood, rand } from './sim.js';
import { setWater, addWater } from './water.js';
export * from './hill-shape.js';
export * from './hill-paths.js';

// ---------- places ----------
export let OPEN = new WeakMap();

// ---------- digging ----------
export function linkMarks(w, x, y, rad) {
  if (!w.hill || !w.nMark) return;
  const from = [];
  for (let i = 0; i < w.mark.length; i++) if (w.mark[i] && Math.hypot((i % GN + 0.5) * CELL - R - x, (Math.floor(i / GN) + 0.5) * CELL - R - y) <= rad + CELL) from.push(i);
  if (!from.length) return;
  const back = new Int32Array(w.st.length).fill(-2), q = from.slice(); for (const i of from) back[i] = -1;
  for (let h = 0; h < q.length; h++) {
    const i = q[h];
    for (const j of [i - 1, i + 1, i - GN, i + GN]) {
      if (openCell(w, j)) {                                  // reached a tunnel: flag the way back, two cells wide
        for (let k = i; k >= 0; k = back[k]) { setMark(w, k, true); setMark(w, k + (back[k] >= 0 && Math.abs(back[k] - k) === 1 ? GN : 1), true); }
        return;
      }
      if (back[j] === -2 && w.st[j] === SOIL) { back[j] = i; q.push(j); }
    }
  }
}
// digging is a digger's business: scoop hands or a rake
export const isDigger = m => !m.para && m.arms > 0 && (m.tool === 4 || m.tool === 5);
export function setMark(w, i, on) {
  if (!w.hill || i < 0 || (on && w.st[i] !== SOIL)) return;
  if (!!w.mark[i] === !!on) return;
  w.mark[i] = on ? 1 : 0; w.nMark += on ? 1 : -1;
}

export function openSoil(w, i) {
  if (w.st[i] !== SOIL) return false;
  w.st[i] = 0; w.hp[i] = 0; w.hillRev++; setMark(w, i, false);
  if (Math.floor(i / GN) === GROUND_ROW) findShafts(w);
  return true;
}

export function fillSoil(w, i) {
  if (!w.hill || i < 0 || w.st[i] !== 0 || Math.floor(i / GN) < GROUND_ROW) return false;
  const [x, y] = at(i);
  for (const m of w.motes) if (!m.dead && Math.abs(m.x - x) < CELL && Math.abs(m.y - y) < CELL) return false;     // never on top of anyone
  for (const e of w.eggs) if (cidx(e.x, e.y) === i) return false;                                                 // or on a clutch
  for (const f of w.food) if (!f.dead && cidx(f.x, f.y) === i) return false;                                      // or on the pantry
  w.st[i] = SOIL; w.hp[i] = SOFT; w.own[i] = 0; w.hillRev++;
  if (w.water && w.water[i]) { setWater(w, i, false); w.flow[i] = 0; }
  for (const p of w.food) if (!p.dead && cidx(p.x, p.y) === i) p.dead = true;
  if (Math.floor(i / GN) === GROUND_ROW) findShafts(w);
  return true;
}

const diggable = (w, i) => w.st[i] === SOIL && i % GN > GX0 && i % GN < GX0 + COLS - 1 && Math.floor(i / GN) > GROUND_ROW + 1 && Math.floor(i / GN) < GY0 + ROWS - 1;

function chip(w, i, strength, m) {
  w.hp[i] = Math.max(0, w.hp[i] - strength);
  if (w.hp[i]) return;
  openSoil(w, i); w.counters.dug++; w.dust = [...(w.dust || []).slice(-11), [...at(i), w.t]];
  if (m) { m.dugT = w.t; hooks.dug(w, m); }
  if (rand() < 0.09) { const [x, y] = at(i); spawnFood(w, x, y, 0, 24); }      // a root worth eating
}

export const roomToDig = w => (w.room0 || 800) + Math.max(0, w.motes.length - 60) * 6;

function digging(w, dt) {
  w.tDig = (w.tDig || 0) - dt;
  if (w.tDig <= 0) {                                         // work orders: crowded chambers and growing homes ask for more room
    w.tDig = 2.2;
    w.open = openList(w).length;
    if (w.nMark < 26 && w.open < roomToDig(w)) {
      const crowd = new Map();
      for (const m of w.motes) if (!m.dead && m.y > GROUND) { const k = cidx(m.x, m.y) ; const key = ((k / GN / 4) | 0) * 1000 + ((k % GN / 4) | 0); const g = crowd.get(key); if (g) g.push(m); else crowd.set(key, [m]); }
      for (const group of crowd.values()) {
        if (group.length < 6 || rand() > 0.5) continue;
        const m = group[(rand() * group.length) | 0];
        for (let k = 1; k < 9; k++) { const a = m.h + (rand() - 0.5) * 2.4, j = cidx(m.x + Math.cos(a) * k * CELL, m.y + Math.sin(a) * k * CELL); if (j >= 0 && diggable(w, j)) { setMark(w, j, true); break; } if (j < 0 || w.st[j] === 1 || w.st[j] === 255) break; }
      }
      for (const t of w.towns || []) {
        if (!t.pop || t.y < GROUND || w.nMark > 60 || rand() > 0.4) continue;
        for (let k = 0; k < 8; k++) { const a = rand() * 6.283, d = Math.sqrt(rand()) * Math.min(t.r * (t.city ? 0.95 : 0.8), 190), j = cidx(t.x + Math.cos(a) * d, t.y + Math.sin(a) * d); if (j >= 0 && diggable(w, j) && (w.st[j - 1] === 0 || w.st[j + 1] === 0 || w.st[j - GN] === 0 || w.st[j + GN] === 0)) setMark(w, j, true); }
      }
    }
  }
  w.tChip = (w.tChip || 0) - dt;
  if (w.tChip > 0 || !w.nMark) return;
  w.tChip = 0.3;
  for (const m of w.motes) {
    if (m.dead || m.para || m.y < GROUND - 30) continue;
    const reach = m.r + CELL * 0.8;
    for (let k = 0; k < 5; k++) {
      const a = m.h + [0, 0.8, -0.8, 1.7, -1.7][k], j = cidx(m.x + Math.cos(a) * reach, m.y + Math.sin(a) * reach);
      if (j < 0 || !w.mark[j]) continue;
      chip(w, j, 9 + m.r * 1.2 + (m.arms ? 8 : 0), m); m.e -= 0.12; break;
    }
  }
}

// ---------- the ant loop: carry a leaf down and the nest grows fungus on it ----------
function hauling(w, dt) {
  w.tHaul = (w.tHaul || 0) - dt; if (w.tHaul > 0) return; w.tHaul = 0.4;
  const leaves = []; for (const p of w.food) if (!p.dead && p.k === 0 && p.y < GROUND) leaves.push(p);
  for (const m of w.motes) {
    if (m.dead || m.para || m.brood || m.diet > 0.6) continue;
    if (m.load) {
      if (!m.home) { m.load = 0; continue; }
      if (Math.hypot(m.x - m.home[0], m.y - m.home[1]) < 46) {
        m.load = 0; m.hauled = (m.hauled || 0) + 1; w.counters.hauled = (w.counters.hauled || 0) + 1;
        for (let k = 0; k < 3; k++) spawnFood(w, m.home[0] + (rand() - 0.5) * 46, m.home[1] + (rand() - 0.5) * 34, 0, 16);
      }
      continue;
    }
    if (!m.home || m.home[1] < GROUND || m.y > GROUND || m.e < m.cap * 0.55 || (m.id % 3)) continue;
    const p = leaves.find(p => !p.dead && Math.abs(p.x - m.x) < m.r + 14 && Math.abs(p.y - m.y) < m.r + 14);
    if (p) { p.dead = true; m.load = 1; }
  }
}

// ---------- weather: it all comes down on the meadow and finds its own way from there ----------
export function callRain(w, storm) { if (!w.hill) return; w.rain.left = 24 + rand() * 18; w.rain.storm = !!storm; w.rain.target = storm ? 1 : 0.6; }

function weather(w, dt) {
  const q = w.rain, temp = w.tempG || 0, cold = temp < -0.4;
  q.wind += (Math.sin(w.t / 23) * 0.6 + Math.sin(w.t / 7.3) * 0.4 - q.wind) * Math.min(1, dt * 0.5);
  if (q.left > 0) q.left -= dt;
  else if (w.events && w.t > q.next) { callRain(w, rand() < 0.28); q.next = w.t + 90 + rand() * 120; }
  const want = q.left > 0 && !(w.drought > 0) ? q.target || 0.6 : 0;
  q.str += Math.sign(want - q.str) * Math.min(Math.abs(want - q.str), dt * 0.22);
  const sky = () => cidx(LEFT + 8 + rand() * (RIGHT - LEFT - 16), GROUND - CELL / 2);
  if (cold) q.snow = Math.min(1, q.snow + dt * (q.left > 0 ? 0.04 : 0));                  // the cold keeps what falls
  else if (q.snow > 0) {                                                                // meltwater
    const melt = Math.min(q.snow, dt * 0.025 * (1 + temp)); q.snow -= melt;
    for (let n = melt * 70; n > 0; n--) if (n >= 1 || rand() < n) addWater(w, sky(), 0.35);
  }
  if (!cold && q.str > 0.1) {
    q.drip = (q.drip || 0) + dt * q.str * 9;
    for (; q.drip >= 1; q.drip--) addWater(w, sky(), 0.3);
  }
  if (q.storm && q.str > 0.5 && rand() < dt * 0.14) { q.flash = w.t; q.fx = LEFT + 30 + rand() * (RIGHT - LEFT - 60); }
}

// ---------- gravity ----------
// loose leaves and scraps drop until something holds them
// Nothing stays buried. Food, eggs or a newborn that ends up inside earth or rock is eased out to the nearest open cell.
function unbury(w, o) {
  const i = cidx(o.x, o.y); if (i < 0) return; if (!solid(w, i)) { o.sx = o.x; o.sy = o.y; return; }
  if (o.sx !== undefined && Math.hypot(o.sx - o.x, o.sy - o.y) < CELL * 3 && !solid(w, cidx(o.sx, o.sy))) { o.x = o.sx; o.y = o.sy; return; }   // back the way it came, never out the far side of a wall
  const cx = i % GN, cy = Math.floor(i / GN);
  for (let r = 1; r <= 5; r++) {
    let best = -1, bd = Infinity;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const j = (cy + dy) * GN + cx + dx; if (cx + dx < 0 || cx + dx >= GN || cy + dy < 0 || cy + dy >= GN || !openCell(w, j)) continue;
      const [x, y] = at(j), d = (x - o.x) ** 2 + (y - o.y) ** 2; if (d < bd) { bd = d; best = j; }
    }
    if (best >= 0) { const [x, y] = at(best); o.x = x + (rand() - 0.5) * CELL * 0.6; o.y = y + (rand() - 0.5) * CELL * 0.6; return; }   // not all onto one dot
  }
}

function gravity(w, dt) {
  w.tFall = (w.tFall || 0) - dt; if (w.tFall > 0) return; w.tFall = 0.25;
  for (const e of w.eggs) unbury(w, e);
  for (const m of w.motes) unbury(w, m);
  for (const f of w.food) unbury(w, f);
}

// is there open air from here straight down to water?
const overWater = (w, i) => { for (let j = i + GN; openCell(w, j); j += GN) if (w.water[j]) return true; return false; };

// loose food falls a little every step, so it is seen to fall
function fall(w, dt) {
  for (const f of w.food) {
    if (f.dead) continue;
    if (f.y < GROUND - 16) { const to = Math.min(GROUND - 6, f.y + 96 * dt), j = cidx(f.x, to); if (j >= 0 && !solid(w, j)) f.y = to; continue; }   // it settles on a boulder, not inside it
    if (f.y < GROUND) continue;
    const i = cidx(f.x, f.y); if (i < 0) continue;
    if (w.water[i]) continue;                                                 // in the water it sinks at the water's pace
    if (openCell(w, i + GN)) { if ((!solid(w, i - 1) && !solid(w, i + 1)) || overWater(w, i)) f.y += 42 * dt; }   // nests and farms do not hold it up, and nothing hangs over water
    else { const bed = (Math.floor((f.y + R) / CELL) + 1) * CELL - R - 3; if (f.y < bed) f.y = Math.min(bed, f.y + 42 * dt); }   // and it lies on the floor, not above it
  }
}

// a farm or store left hanging over thin air comes down to the floor (nests are towns' hearts, and stay put)
function settlePlaces(w, dt) {
  if ((w.tSettle = (w.tSettle || 0) + dt) < 0.12) return;
  w.tSettle = 0;
  for (let i = w.st.length - GN - 1; i >= 0; i--) {
    const t = w.st[i]; if (t === 2 && w.st[i + GN] === 2) { w.st[i] = 0; w.hp[i] = 0; w.own[i] = 0; w.stCount--; continue; }      // beds do not pile up on each other
    if ((t !== 2 && t !== 4) || w.st[i + GN] !== 0) continue;
    const j = i + GN; w.st[j] = t; w.hp[j] = w.hp[i]; w.own[j] = w.own[i]; if (w.store) { w.store[j] = w.store[i]; w.store[i] = 0; } if (w.crop) { w.crop[j] = w.crop[i]; w.crop[i] = 0; }
    w.st[i] = 0; w.hp[i] = 0; w.own[i] = 0;
  }
}
export function step(w, dt) {
  if (w.hill) settlePlaces(w, dt);
  if (!w.hill) return;
  for (const m of w.motes) { const i = cidx(m.x, m.y); if (i >= 0 && !solid(w, i)) { m.sx = m.x; m.sy = m.y; } }
  weather(w, dt); gravity(w, dt); fall(w, dt); digging(w, dt); hauling(w, dt);
}

// ---------- saving ----------
const cellsOf = a => { const out = []; for (let i = 0; i < a.length; i++) if (a[i]) out.push(i); return out; };

function save(w, out) {
  if (!w.hill) return;
  out.hill = { layout: w.layout, rooms: w.rooms, rain: w.rain, mark: cellsOf(w.mark), room0: w.room0 };
}

// a hill saved before they grew wider keeps everything it had and gets fresh meadow and earth on both sides
function widen(w) {
  if (w.st[(GROUND_ROW + 10) * GN + GX0 + 2] !== 255) return;
  for (let gy = GY0; gy < GY0 + ROWS; gy++) for (let gx = GX0; gx < GX0 + COLS; gx++) {
    const i = gy * GN + gx; if (w.st[i] !== 255) continue;
    if (gy < GROUND_ROW) w.st[i] = 0; else { w.st[i] = SOIL; w.hp[i] = SOFT; if (w.damp) w.damp[i] = 0.2 + 0.2 * (gy - GROUND_ROW) / (GY0 + ROWS - GROUND_ROW); }
  }
}

function load(w, d) {
  w.hill = !!(d && d.hill);
  if (!w.hill) return;
  const h = d.hill; w.layout = h.layout; w.rooms = h.rooms; w.rain = h.rain; w.hillRev = (w.hillRev || 0) + 1;
  w.mark = new Uint8Array(N); w.nMark = h.mark.length; w.room0 = h.room0;
  for (const i of h.mark) w.mark[i] = 1;
  widen(w);
  findShafts(w);
}

plug({ step, steer, save, load });
