// The ant hill itself: its size, its floor plans, how it is dug out at the start, and finding open spots in it.
import { OPEN } from './hill.js';
import { R, CELL, GN, cidx, rand } from './sim.js';
import { initWater, dampAt } from './water.js';

export const SOIL = 5;

export const GX0 = 3, GY0 = 10, COLS = 94, ROWS = 80, GROUND_ROW = 22;
const WIDE = COLS / 58;      // the floor plans below are drawn on a narrower sheet and stretched out sideways to fit the hill

export const LEFT = GX0 * 14 - 700, RIGHT = (GX0 + COLS) * 14 - 700;       // 14 = CELL, 700 = R: this file loads before sim.js has run

export const TOP = GY0 * 14 - 700, BOTTOM = (GY0 + ROWS) * 14 - 700;

export const GROUND = GROUND_ROW * 14 - 700;           // above this line is open air, below it is earth

export const CAPACITY = 300;

export const N = 10000, SOFT = 60;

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
export function carve(w, id, narrow) {
  const WIDEX = narrow ? 1 : WIDE, L = LAYOUTS[id] || LAYOUTS.classic, rooms = L.rooms.map(([x, y, rx, ry]) => [x * WIDEX + (rand() - 0.5) * 22, y + (rand() - 0.5) * 16, rx * (0.25 + 0.75 * WIDEX) * (0.94 + rand() * 0.12), ry * (0.94 + rand() * 0.12)]);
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

export function findShafts(w) {
  const out = []; let from = -1;
  for (let gx = GX0; gx <= GX0 + COLS; gx++) {
    const open = gx < GX0 + COLS && openCell(w, GROUND_ROW * GN + gx);
    if (open && from < 0) from = gx;
    else if (!open && from >= 0) { out.push([Math.round((from + gx) / 2 * CELL - R), (gx - from) * CELL]); from = -1; }
  }
  w.shafts = out;
}

export function openList(w) {
  let c = OPEN.get(w); if (c && c.rev === w.hillRev && w.t - c.t < 6) return c.list;
  const list = []; for (let gy = GROUND_ROW; gy < GY0 + ROWS; gy++) for (let gx = GX0; gx < GX0 + COLS; gx++) { const i = gy * GN + gx; if (w.st[i] === 0) list.push(i); }
  OPEN.set(w, { rev: w.hillRev, t: w.t, list }); return list;
}

export const at = i => [(i % GN + 0.5) * CELL - R, (Math.floor(i / GN) + 0.5) * CELL - R];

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

// somewhere a body can actually be: against a floor, wall or roof, or swimming
export const solid = (w, i) => { const s = w.st[i]; return s === 1 || s === 255 || s === SOIL; };
