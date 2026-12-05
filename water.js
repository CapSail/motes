// Water. A dish can hold ponds, rivers and lakes, one cell at a time. Sleek bodies with tail fins glide through it, everyone
// else wades, slow and tiring, parasites lose their grip in it, and it grows its own greens. A dry dish is untouched by all this.
import { plug } from './hooks.js';
import { R, CELL, GN, cidx, spawnFood } from './sim.js';

export const SWIMMER = 0.85;                       // swimOf from here up is at home in the water
export const swimOf = m => Math.max(0, Math.min(1, m.fin * 0.3 + m.taper * 0.7 - m.limbs * 0.08));

export function setWater(w, i, on) {
  if (i < 0 || (on && (w.st[i] === 255 || w.st[i] === 1))) return;
  if (!w.water) { if (!on) return; w.water = new Uint8Array(GN * GN); w.nWater = 0; }
  if (w.water[i] === (on ? 1 : 0)) return;
  w.water[i] = on ? 1 : 0; w.nWater += on ? 1 : -1; w.waterRev = (w.waterRev || 0) + 1;
}
export const wetAt = (w, x, y) => { if (!w.nWater) return false; const i = cidx(x, y); return i >= 0 && w.water[i] === 1; };
export const copyWater = w => (w.nWater ? w.water.slice() : null);
export function putWater(w, cells) {
  w.water = cells ? cells.slice() : null; w.nWater = 0; if (w.water) for (const v of w.water) w.nWater += v;
  w.waterRev = (w.waterRev || 0) + 1;
}

const LISTS = new WeakMap();
function cells(w) {
  let c = LISTS.get(w); if (c && c.rev === w.waterRev) return c.list;
  const list = []; for (let i = 0; i < w.water.length; i++) if (w.water[i]) list.push(i);
  LISTS.set(w, { rev: w.waterRev, list }); return list;
}
const spot = i => [(i % GN + 0.5) * CELL - R, (Math.floor(i / GN) + 0.5) * CELL - R];

function step(w, dt) {
  if (!w.nWater) { for (const m of w.motes) if (m.wet) m.wet = false; return; }
  w.tAlga = (w.tAlga || 0) - dt;
  if (w.tAlga <= 0) {                               // water greens: a steady little crop, capped by how much water there is
    w.tAlga = 1;
    const L = cells(w); let have = 0; for (const f of w.food) if (!f.dead && wetAt(w, f.x, f.y)) have++;
    for (let k = Math.ceil(L.length / 420); k > 0 && have < L.length / 15; k--, have++) {
      const n = (w.nAlga = (w.nAlga || 0) + 1), i = L[(n * 7919) % L.length];
      if (w.st[i] === 0) { const [x, y] = spot(i); spawnFood(w, x + ((n * 5) % 11) - 5, y + ((n * 3) % 11) - 5, 0, 18); }
    }
  }
  for (const m of w.motes) {
    if (m.dead) continue;
    if (!wetAt(w, m.x, m.y)) { m.wet = false; m.dryX = m.x; m.dryY = m.y; continue; }
    m.wet = true;
    if (m.para) { if (m.latch) { m.latch = 0; m.latchCd = 9; w.counters.washed = (w.counters.washed || 0) + 1; } }
    const s = swimOf(m);
    if (s >= SWIMMER) { m.v *= 1 + (s - 0.7) * 1.4 * dt; m.e = Math.min(m.cap, m.e + (s - SWIMMER) * 1.6 * dt); continue; }   // gliding costs them next to nothing
    if (m.fav) continue;                            // immortals are never worn down by it
    m.v *= Math.max(0, 1 - (SWIMMER - s) * 2.2 * dt); m.e -= (SWIMMER - s) * 0.8 * dt;
    if (m.e < m.cap * 0.88 && m.dryX !== undefined && !(w.steer && w.steer.id === m.id)) {   // only a well fed wader dawdles: the rest turn back for the bank they came from
      const off = Math.atan2(m.dryY - m.y, m.dryX - m.x) - m.h; m.h += Math.max(-1, Math.min(1, Math.atan2(Math.sin(off), Math.cos(off)))) * (m.e < m.cap * 0.4 ? 4 : 2.6) * Math.min(dt, 0.25);
    }
  }
}
function save(w, out) {
  if (!w.nWater) return;
  const runs = []; for (let i = 0; i < w.water.length; i++) if (w.water[i]) { const a = i; while (w.water[i + 1]) i++; runs.push(a, i - a + 1); }
  out.water = runs;
}
function load(w, d) {
  w.water = null; w.nWater = 0; w.waterRev = (w.waterRev || 0) + 1; w.tAlga = 0;
  if (!d || !d.water) return;
  w.water = new Uint8Array(GN * GN);
  for (let k = 0; k < d.water.length; k += 2) for (let i = d.water[k], e = i + d.water[k + 1]; i < e; i++) { w.water[i] = 1; w.nWater++; }
}
plug({ step, save, load });

// ---------- drawing: painted once into its own picture and reused until the water changes ----------
const PX = 6, ART = new WeakMap();
function art(w) {
  let a = ART.get(w); if (a && a.rev === w.waterRev) return a.cv;
  const cv = a ? a.cv : document.createElement('canvas'); cv.width = cv.height = GN * PX;
  const c = cv.getContext('2d'), L = cells(w);
  const layer = (color, rad, only) => {            // round brush over every wet cell, joined across the diagonals so shores run smooth
    c.strokeStyle = color; c.lineCap = 'round'; c.lineWidth = rad * 2; c.beginPath();
    for (const i of L) {
      if (only && !only(i)) continue; const x = (i % GN + 0.5) * PX, y = (Math.floor(i / GN) + 0.5) * PX; c.moveTo(x, y); c.lineTo(x + 0.01, y);
      for (const d of [-1, 1]) { const j = i + GN + d; if (w.water[j] && (!only || only(j))) { c.moveTo(x, y); c.lineTo(x + d * PX, y + PX); } }
    }
    c.stroke();
  };
  const inner = k => i => { for (let dy = -k; dy <= k; dy++) for (let dx = -k; dx <= k; dx++) if (!w.water[i + dy * GN + dx]) return false; return true; };
  layer('#6e6244', PX * 1.12); layer('#2f7287', PX * 0.9); layer('#245f78', PX * 0.95, inner(1)); layer('#174660', PX, inner(3));
  ART.set(w, { rev: w.waterRev, cv }); return cv;
}
export function drawWater(c, w) {
  if (!w.nWater) return;
  const was = c.globalAlpha; c.globalAlpha = 0.82; c.drawImage(art(w), -R, -R, GN * CELL, GN * CELL);
  const L = cells(w); c.strokeStyle = '#cdeef0'; c.lineWidth = 1.4;
  for (let q = 0; q < Math.min(18, L.length / 8); q++) {                       // a few slow rings, wandering from spot to spot
    const t = w.t * 0.13 + q * 0.618, u = t % 1, [x, y] = spot(L[((q * 977 + Math.floor(t) * 7919) >>> 0) % L.length]);
    c.globalAlpha = 0.34 * (1 - u); c.beginPath(); c.arc(x, y, 2 + u * 13, 0, 6.2832); c.stroke();
  }
  c.globalAlpha = was;
}
