// The ant hill. The old dish is now a slice through the ground: open air and meadow on top, soil underneath, and whatever
// tunnels and chambers there are to live in. This file holds the shape of that world and the things only a hill does:
// finding the way through tunnels, digging, carrying leaves home, weather, and rain that runs down the shafts.
import { plug } from './hooks.js';
import { R, CELL, GN, DAY, cidx, spawnFood, rand } from './sim.js';
import { toward, ecoReady } from './eco.js';
import { initWater, setWater, addWater, dampAt, swimOf, SWIMMER } from './water.js';

export const SOIL = 5;
export const GX0 = 21, GY0 = 10, COLS = 58, ROWS = 80, GROUND_ROW = 22;
export const LEFT = GX0 * 14 - 700, RIGHT = (GX0 + COLS) * 14 - 700;       // 14 = CELL, 700 = R: this file loads before sim.js has run
export const TOP = GY0 * 14 - 700, BOTTOM = (GY0 + ROWS) * 14 - 700;
export const GROUND = GROUND_ROW * 14 - 700;           // above this line is open air, below it is earth
export const CAPACITY = 300;
const N = 10000, SOFT = 60;

const inRect = (gx, gy) => gx >= GX0 && gx < GX0 + COLS && gy >= GY0 && gy < GY0 + ROWS;
export const openCell = (w, i) => { const s = w.st[i]; return s !== 1 && s !== 255 && s !== SOIL; };
export const depthOf = y => Math.max(0, Math.min(1, (y - GROUND) / (BOTTOM - GROUND)));

// ---------- the shapes a hill can have ----------
// rooms are [x, y, half width, half height]; links join two rooms; shafts open a room to the sky
export const LAYOUTS = {
  classic: { name: 'Classic Hill', rooms: [[-250, -290, 100, 56], [8, -280, 108, 60], [252, -292, 96, 54], [-170, -110, 128, 72], [150, -96, 132, 74], [-268, 98, 96, 66], [8, 116, 138, 80], [262, 92, 92, 66], [-150, 300, 124, 76], [168, 296, 130, 74], [0, 462, 156, 62]],
    links: [[0, 1], [1, 2], [0, 3], [1, 3], [1, 4], [2, 4], [3, 4], [3, 5], [3, 6], [4, 6], [4, 7], [5, 8], [6, 8], [6, 9], [7, 9], [8, 10], [9, 10], [8, 9]], shafts: [0, 1, 2] },
  deep: { name: 'Deep Shafts', rooms: [[-270, -280, 80, 56], [0, -270, 90, 60], [270, -280, 80, 56], [-270, 30, 92, 74], [0, 20, 96, 78], [270, 30, 92, 74], [-260, 310, 100, 80], [0, 320, 104, 84], [262, 308, 100, 80], [-130, 480, 120, 50], [140, 478, 120, 52]],
    links: [[0, 3], [1, 4], [2, 5], [3, 6], [4, 7], [5, 8], [6, 9], [7, 9], [7, 10], [8, 10], [3, 4], [4, 5], [0, 1], [1, 2], [6, 7]], shafts: [0, 1, 2] },
  caverns: { name: 'Great Halls', rooms: [[-190, -250, 170, 90], [196, -246, 168, 92], [0, -20, 260, 104], [-212, 224, 160, 108], [208, 232, 160, 106], [0, 442, 250, 80]],
    links: [[0, 1], [0, 2], [1, 2], [2, 3], [2, 4], [3, 5], [4, 5], [3, 4]], shafts: [0, 1] },
  twin: { name: 'Twin Mounds', rooms: [[-232, -276, 124, 62], [232, -276, 124, 62], [-252, -70, 108, 80], [252, -70, 108, 80], [-196, 144, 138, 84], [196, 144, 138, 84], [-232, 372, 126, 80], [232, 372, 126, 80], [0, 480, 108, 46]],
    links: [[0, 2], [1, 3], [2, 4], [3, 5], [4, 6], [5, 7], [6, 8], [7, 8], [0, 1], [4, 5]], shafts: [0, 1] },
  honeycomb: { name: 'Honeycomb', rooms: [[-270, -290, 74, 52], [-90, -290, 74, 52], [90, -290, 74, 52], [270, -290, 74, 52], [-180, -150, 78, 56], [0, -150, 78, 56], [180, -150, 78, 56], [-270, -6, 76, 56], [-90, -6, 78, 58], [90, -6, 78, 58], [270, -6, 76, 56], [-180, 140, 78, 58], [0, 140, 80, 58], [180, 140, 78, 58], [-270, 290, 76, 58], [-90, 290, 78, 58], [90, 290, 78, 58], [270, 290, 76, 58], [-180, 436, 80, 58], [0, 440, 82, 60], [180, 436, 80, 58]],
    links: [[0, 4], [1, 4], [1, 5], [2, 5], [2, 6], [3, 6], [4, 7], [4, 8], [5, 8], [5, 9], [6, 9], [6, 10], [7, 11], [8, 11], [8, 12], [9, 12], [9, 13], [10, 13], [11, 14], [11, 15], [12, 15], [12, 16], [13, 16], [13, 17], [14, 18], [15, 18], [15, 19], [16, 19], [16, 20], [17, 20]], shafts: [0, 1, 2, 3] },
  maze: { name: 'Maze Hall', rooms: [[0, 90, 290, 280], [-262, -296, 88, 56], [262, -296, 88, 56], [0, -306, 76, 48], [0, 474, 190, 46]], links: [[1, 0], [2, 0], [3, 0], [0, 4], [1, 3], [3, 2]], shafts: [1, 3, 2] },
  open: { name: 'One Big Burrow', rooms: [[0, -190, 360, 150], [0, 120, 350, 190], [0, 400, 330, 120]], links: [[0, 1], [1, 2]], shafts: [0] },
};

function dab(w, x, y, rad, hard) {                      // clear a round hole in the earth
  for (let gy = Math.floor((y - rad + R) / CELL); gy <= Math.floor((y + rad + R) / CELL); gy++)
    for (let gx = Math.floor((x - rad + R) / CELL); gx <= Math.floor((x + rad + R) / CELL); gx++) {
      if (!inRect(gx, gy) || gy >= GY0 + ROWS - 1 || gx === GX0 || gx === GX0 + COLS - 1) continue;
      const cx = (gx + 0.5) * CELL - R, cy = (gy + 0.5) * CELL - R;
      if ((cx - x) ** 2 + (cy - y) ** 2 > rad * rad) continue;
      const i = gy * GN + gx; if (hard || w.st[i] === SOIL) { w.st[i] = 0; w.hp[i] = 0; w.own[i] = 0; }
    }
}
function tunnel(w, x0, y0, x1, y1, rad, wob, hard) {
  const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(L / 8)), nx = -(y1 - y0) / (L || 1), ny = (x1 - x0) / (L || 1), ph = rand() * 6.283;
  for (let k = 0; k <= n; k++) { const t = k / n, s = Math.sin(t * Math.PI) * Math.sin(t * 7 + ph) * wob; dab(w, x0 + (x1 - x0) * t + nx * s, y0 + (y1 - y0) * t + ny * s, rad, hard); }
}
// open the tunnels of a layout. Only ever opens earth, so it is safe on a lived-in hill.
export function carve(w, id) {
  const L = LAYOUTS[id] || LAYOUTS.classic, rooms = L.rooms.map(([x, y, rx, ry]) => [x + (rand() - 0.5) * 22, y + (rand() - 0.5) * 16, rx * (0.94 + rand() * 0.12), ry * (0.94 + rand() * 0.12)]);
  for (const [x, y, rx, ry] of rooms) for (let k = 0; k < 46; k++) {
    const a = k * 2.4, d = Math.sqrt(k / 46), rad = Math.min(rx, ry) * 0.5;
    dab(w, x + Math.cos(a) * d * Math.max(0, rx - rad), y + Math.sin(a) * d * Math.max(0, ry - rad), rad);
  }
  for (const [a, b] of L.links) tunnel(w, rooms[a][0], rooms[a][1], rooms[b][0], rooms[b][1], 24, 16);
  for (const s of L.shafts) tunnel(w, rooms[s][0] + (rand() - 0.5) * 40, GROUND - 10, rooms[s][0], rooms[s][1], 23, 12);
  w.rooms = rooms.map(([x, y, rx, ry]) => [Math.round(x), Math.round(y), Math.round(rx), Math.round(ry)]);
  w.layout = LAYOUTS[id] ? id : 'classic';
  findShafts(w);
  w.hillRev = (w.hillRev || 0) + 1;
  w.room0 = openList(w).length;                     // how much space the hill began with: more mouths earn more digging
}
// a blank slate: sky, a meadow, solid earth and the odd buried rock
export function bareHill(w) {
  for (let gy = 0; gy < GN; gy++) for (let gx = 0; gx < GN; gx++) {
    const i = gy * GN + gx; w.hp[i] = 0; w.own[i] = 0;
    w.st[i] = !inRect(gx, gy) ? 255 : gy < GROUND_ROW ? 0 : SOIL;
    if (w.st[i] === SOIL) w.hp[i] = SOFT;
  }
  w.hill = true; w.shape = 'hill'; w.mark = new Uint8Array(N); w.nMark = 0;
  initWater(w);                                        // the ground starts moist: damper the deeper you go
  for (let gy = GROUND_ROW; gy < GY0 + ROWS; gy++) for (let gx = GX0; gx < GX0 + COLS; gx++) w.damp[gy * GN + gx] = 0.2 + 0.2 * (gy - GROUND_ROW) / (GY0 + ROWS - GROUND_ROW);
  w.rain = { str: 0, left: 0, next: 50 + rand() * 50, storm: false, snow: 0, wind: 0, flash: -9, fx: 0 };
}
export function buryRocks(w, n = 20) {
  for (let k = 0; k < n; k++) {
    const x = LEFT + 40 + rand() * (RIGHT - LEFT - 80), y = GROUND + 60 + rand() * (BOTTOM - GROUND - 90), rad = 12 + rand() * 20;
    for (let gy = Math.floor((y - rad + R) / CELL); gy <= Math.floor((y + rad + R) / CELL); gy++)
      for (let gx = Math.floor((x - rad + R) / CELL); gx <= Math.floor((x + rad + R) / CELL); gx++) {
        if (!inRect(gx, gy) || w.st[gy * GN + gx] !== SOIL) continue;
        if (((gx + 0.5) * CELL - R - x) ** 2 + ((gy + 0.5) * CELL - R - y) ** 2 > rad * rad) continue;
        w.st[gy * GN + gx] = 1; w.hp[gy * GN + gx] = 255;
      }
  }
}
function findShafts(w) {
  const out = []; let from = -1;
  for (let gx = GX0; gx <= GX0 + COLS; gx++) {
    const open = gx < GX0 + COLS && openCell(w, GROUND_ROW * GN + gx);
    if (open && from < 0) from = gx;
    else if (!open && from >= 0) { out.push([Math.round((from + gx) / 2 * CELL - R), (gx - from) * CELL]); from = -1; }
  }
  w.shafts = out;
}

// ---------- places ----------
let OPEN = new WeakMap();
export function openList(w) {
  let c = OPEN.get(w); if (c && c.rev === w.hillRev && w.t - c.t < 6) return c.list;
  const list = []; for (let gy = GROUND_ROW; gy < GY0 + ROWS; gy++) for (let gx = GX0; gx < GX0 + COLS; gx++) { const i = gy * GN + gx; if (w.st[i] === 0) list.push(i); }
  OPEN.set(w, { rev: w.hillRev, t: w.t, list }); return list;
}
const at = i => [(i % GN + 0.5) * CELL - R, (Math.floor(i / GN) + 0.5) * CELL - R];
// somewhere sensible to put a plant: the meadow where the topsoil is moist, or fungus on the floor or wall of a gallery
export function foodSpot(w) {
  const L = openList(w);
  if (!L.length || rand() < 0.56) {
    const x = LEFT + 8 + rand() * (RIGHT - LEFT - 16);
    const moist = dampAt(w, cidx(x, GROUND + CELL / 2));
    if (rand() > 0.35 + moist * 2.2) return null;                  // parched ground grows little: drought bites by itself
    return [x, GROUND - 4 - rand() * 9];                 // down in the grass, where a walking mouth can get it
  }
  for (let k = 0; k < 6; k++) {
    const i = L[(rand() * L.length) | 0], [x, y] = at(i);
    const side = w.st[i + GN] ? GN : w.st[i - 1] ? -1 : w.st[i + 1] ? 1 : 0;       // fungus needs something to grow on
    if (!side || rand() > 0.45 + dampAt(w, i + side) * 1.2) continue;
    return [x + (side === -1 ? -3 : side === 1 ? 3 : (rand() - 0.5) * CELL), y + (side === GN ? 3 : (rand() - 0.5) * CELL)];
  }
  return null;
}
export function floorUnder(w, x, y) {
  let k = 0; while (k < 40) { const i = cidx(x, y + (k + 1) * CELL); if (i < 0 || !openCell(w, i)) break; k++; }
  const i = cidx(x, y + k * CELL);
  return [x, i < 0 ? y : (Math.floor(i / GN) + 0.5) * CELL - R];
}
export function livingSpot(w, deep) {
  const rooms = w.rooms || [];
  if (!rooms.length || rand() < (deep ? 0 : 0.2)) return [LEFT + 20 + rand() * (RIGHT - LEFT - 40), GROUND - 12 - rand() * 90];
  const [x, y, rx, ry] = rooms[(rand() * rooms.length) | 0];
  for (let k = 0; k < 12; k++) { const px = x + (rand() - 0.5) * rx * 1.5, py = y + (rand() - 0.5) * ry * 1.5, i = cidx(px, py); if (i >= 0 && openCell(w, i)) return [px, py]; }
  return [x, y];
}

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
// somewhere a body can actually be: against a floor, wall or roof, or swimming
const solid = (w, i) => { const s = w.st[i]; return s === 1 || s === 255 || s === SOIL; };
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
function steer(w, m, ch, sh) {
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

// ---------- digging ----------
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
  if (m) m.dugT = w.t;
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
  for (const f of w.food) if (f.k === 0 && !f.dead) { const i = cidx(f.x, f.y); if (i >= 0 && w.water[i]) { f.soak = (f.soak || 0) + 0.25; if (f.soak >= 2) f.dead = true; } else f.soak = 0; }   // land plants drown; only algae lives under water
  for (const f of w.food) {
    if (f.dead) continue;
    if (f.y < GROUND - 16) { const to = Math.min(GROUND - 6, f.y + 24), j = cidx(f.x, to); if (j >= 0 && !solid(w, j)) f.y = to; continue; }   // it settles on a boulder, not inside it
    if (f.y < GROUND) continue;
    const i = cidx(f.x, f.y); if (i < 0) continue;
    if (openCell(w, i + GN) && !w.water[i + GN] && !solid(w, i - 1) && !solid(w, i + 1)) f.y += CELL * 0.7;      // nests and farms do not hold it up: it drops until something walkable catches it
  }
}

function step(w, dt) {
  if (!w.hill) return;
  for (const m of w.motes) { const i = cidx(m.x, m.y); if (i >= 0 && !solid(w, i)) { m.sx = m.x; m.sy = m.y; } }
  weather(w, dt); gravity(w, dt); digging(w, dt); hauling(w, dt);
}

// ---------- saving ----------
const cellsOf = a => { const out = []; for (let i = 0; i < a.length; i++) if (a[i]) out.push(i); return out; };
function save(w, out) {
  if (!w.hill) return;
  out.hill = { layout: w.layout, rooms: w.rooms, rain: w.rain, mark: cellsOf(w.mark), room0: w.room0 };
}
function load(w, d) {
  w.hill = !!(d && d.hill);
  if (!w.hill) return;
  const h = d.hill; w.layout = h.layout; w.rooms = h.rooms; w.rain = h.rain; w.hillRev = (w.hillRev || 0) + 1;
  w.mark = new Uint8Array(N); w.nMark = h.mark.length; w.room0 = h.room0;
  for (const i of h.mark) w.mark[i] = 1;
  findShafts(w);
}
plug({ step, steer, save, load });
