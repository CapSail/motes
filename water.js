// Water, and the laws it keeps. Every cell holds an amount of water, not just wet or dry: it falls, finds its level (even up the
// far side of a U-shaped tunnel, because a deep column presses), soaks into earth, trickles down through it to the water table,
// drips from saturated ceilings, dries in sun and wind, and freezes. Nothing is made from nothing: rain in, vapour out.
import { plug } from './hooks.js';
import { R, CELL, GN, cidx, spawnFood } from './sim.js';

export const ALGAE = 2;
export const SWIMMER = 0.85;                       // swimOf from here up is at home in the water
export const swimOf = m => Math.max(0, Math.min(1, m.fin * 0.3 + m.taper * 0.7 - m.limbs * 0.08));

const N = 10000, SOIL = 5, SKY_ROW = 22;           // SKY_ROW: the first row of earth in the hill (hill.js GROUND_ROW)
const COMP = 0.03, SOAK = 0.5, HELD = 0.3, AQ_MAX = 90;     // pressure squeeze, water a soil cell can hold, what it keeps, water table size
const X0 = 21, X1 = 78, Y0 = 10, Y1 = 89;

export function initWater(w) {
  w.water = new Uint8Array(N); w.mass = new Float32Array(N); w.next = new Float32Array(N); w.damp = new Float32Array(N);
  w.ice = new Uint8Array(N); w.vx = new Float32Array(N); w.depth = new Uint8Array(N);
  w.nWater = 0; w.nIce = 0; w.aquifer = 20; w.evap = 0; w.tFlow = 0; w.tSoil = 0; w.waterRev = (w.waterRev || 0) + 1;
}
const holds = (w, i) => { const s = w.st[i]; return s !== 1 && s !== 255 && s !== SOIL; };       // cells water can be in
function mask(w, i) {
  const on = Math.round(w.mass[i] * 100) >= 22 && !w.ice[i] ? 1 : 0;
  if (w.water[i] !== on) { w.water[i] = on; w.nWater += on ? 1 : -1; }
}
export function setWater(w, i, on) {
  if (i < 0 || i >= N || (on && !holds(w, i))) return;
  if (!w.mass) { if (!on) return; initWater(w); }
  w.mass[i] = on ? 1 : 0; if (w.ice[i]) { w.ice[i] = 0; w.nIce--; }
  mask(w, i); w.waterRev++;
}
export function addWater(w, i, amt) {
  if (!w.mass || i < 0 || i >= N || !holds(w, i) || w.ice[i] || w.mass[i] > 1.05) return 0;
  w.mass[i] += amt; mask(w, i); return amt;
}
export const wetAt = (w, x, y) => { if (!w.nWater) return false; const i = cidx(x, y); return i >= 0 && w.water[i] === 1; };
export const dampAt = (w, i) => (w.damp ? w.damp[i] : 0);
export function aquaticBite(w, hunter, prey) {
  if (!wetAt(w, prey.x, prey.y)) return 1;
  if (!wetAt(w, hunter.x, hunter.y)) return 0.12;
  const advantage = Math.max(0, prey.gills - hunter.gills);
  return (0.16 + 0.84 * hunter.gills) * (1 - 0.92 * advantage) ** 2;
}
export const copyWater = w => (w.mass ? { mass: w.mass.slice(), damp: w.damp.slice(), ice: w.ice.slice(), aq: w.aquifer } : null);
export function putWater(w, sn) {
  if (!sn) { w.water = w.mass = null; w.nWater = 0; w.waterRev = (w.waterRev || 0) + 1; return; }
  if (!w.mass) initWater(w);
  w.mass.set(sn.mass); w.damp.set(sn.damp); w.ice.set(sn.ice); w.aquifer = sn.aq; recount(w);
}
function recount(w) {
  w.nWater = 0; w.nIce = 0;
  for (let i = 0; i < N; i++) { w.water[i] = Math.round(w.mass[i] * 100) >= 22 && !w.ice[i] ? 1 : 0; w.nWater += w.water[i]; w.nIce += w.ice[i]; }
  w.waterRev++;
}

// ---------- the flow ----------
// of the water in two stacked cells, how much belongs in the lower one: a full cell can be squeezed a little by the weight above
const lower = t => (t <= 1 ? t : t < 2 + COMP ? (1 + t * COMP) / (1 + COMP) : (t + COMP) / 2);
function flow(w) {
  const M = w.mass, O = w.next, st = w.st, ice = w.ice;
  O.set(M);
  let moving = 0;
  for (let gy = Y1; gy >= Y0; gy--) for (let gx = X0; gx <= X1; gx++) {
    const i = gy * GN + gx; w.vx[i] *= 0.6;
    let rem = M[i];
    if (rem <= 0 || ice[i]) continue;
    if (!holds(w, i)) { O[i] -= rem; continue; }                       // the earth closed over it
    const give = (j, f) => { if (f > rem) f = rem; if (f <= 0) return 0; O[i] -= f; O[j] += f; rem -= f; if (f > 0.02) moving++; return f; };
    const open = j => holds(w, j) && !ice[j];
    const b = i + GN;
    if (open(b)) { let f = lower(rem + M[b]) - M[b]; if (M[b] > 0.9) f *= 0.5; else if (f > 0.5) f = 0.5 + (f - 0.5) * 0.7; give(b, f); }
    if (rem <= 0.003) continue;
    const first = (w.tick & 1) ? 1 : -1;
    for (const d of [first, -first]) if (open(i + d)) { const f = give(i + d, (M[i] - M[i + d]) * (d === first ? 0.2 : 0.24)); w.vx[i] += f * d; w.vx[i + d] += f * d * 0.5; }
    if (rem > 1 && open(i - GN)) give(i - GN, (rem - lower(rem + M[i - GN])) * 0.45);   // every cell trades with four others at once: much more than this and the pressure rings up
  }
  for (let gy = Y0; gy <= Y1; gy++) for (let gx = X0; gx <= X1; gx++) { const i = gy * GN + gx; M[i] = O[i] < 0.004 ? 0 : O[i]; mask(w, i); }
  if (moving) w.waterRev++;
}
// everything slower than flowing: soaking, seeping, drying, freezing
function soil(w, dt) {
  const M = w.mass, D = w.damp, st = w.st, temp = w.tempG || 0, wind = Math.abs((w.rain && w.rain.wind) || 0);
  const dry = (1 + 2.2 * Math.max(0, temp)) * (1 + wind) * (w.drought > 0 ? 3 : 1) * (0.4 + (w.light || 1)) * (w.rain && w.rain.str > 0.1 ? 0.15 : 1);
  const take = (i, j, rate) => { const t = Math.min(M[i], (1 - D[j]) * rate * dt); if (t > 0) { D[j] += t / SOAK; M[i] -= t; } };
  for (let gy = Y1; gy >= Y0; gy--) for (let gx = X0; gx <= X1; gx++) {
    const i = gy * GN + gx;
    if (st[i] === SOIL) {
      const b = i + GN, d = D[i];
      if (d > HELD) {                                                  // gravity takes what the earth cannot hold
        if (st[b] === SOIL) { const f = Math.min(d - HELD, 1 - D[b]) * 0.12 * dt; D[i] -= f; D[b] += f; }
        else if (gy === Y1 && w.aquifer < AQ_MAX) { const f = (d - HELD) * 0.06 * dt; D[i] -= f; w.aquifer += f * SOAK; }
        else if (d > 0.9 && holds(w, b) && M[b] < 0.9) { const f = Math.min(d - 0.9, 0.06 * dt); D[i] -= f; M[b] += f * SOAK; }       // a drip from the ceiling
      }
      for (const j of [i + 1, i - GN]) if (st[j] === SOIL) { const f = (D[i] - D[j]) * (j === i + 1 ? 0.05 : 0.012) * dt; D[i] -= f; D[j] += f; }     // it creeps sideways, and a little up
      if (gy === SKY_ROW && D[i] > 0.04 && M[i - GN] === 0) { const f = Math.min(D[i] - 0.04, 0.0022 * dry * dt); D[i] -= f; w.evap += f * SOAK; }
      continue;
    }
    D[i] = 0;
    if (!holds(w, i)) continue;
    if (M[i] > 0 && !w.ice[i]) {
      if (st[i + GN] === SOIL) take(i, i + GN, 0.05);
      if (st[i - 1] === SOIL) take(i, i - 1, 0.012);
      if (st[i + 1] === SOIL) take(i, i + 1, 0.012);
      if (M[i - GN] < 0.05) { const f = Math.min(M[i], (gy < SKY_ROW ? 0.004 : 0.00035) * dry * dt); M[i] -= f; w.evap += f; }
    }
    // the water table pushes back up into the lowest galleries when it is brim full
    if (gy > Y1 - 12 && w.aquifer > AQ_MAX * 0.85 && st[i + GN] === SOIL && D[i + GN] > 0.95 && M[i] < 0.6) { const f = 0.02 * dt; M[i] += f; w.aquifer -= f; }
    // frost reaches the meadow and the top of the shafts, never the deep earth
    if (gy < SKY_ROW + 5) {
      if (!w.ice[i] && temp < -0.45 && M[i] >= 0.22 && Math.random() < dt * 0.12) { w.ice[i] = 1; w.nIce++; }
      else if (w.ice[i] && temp > -0.3 && Math.random() < dt * 0.2) { w.ice[i] = 0; w.nIce--; }
    }
    mask(w, i);
  }
  w.waterRev++;
}

const spot = i => [(i % GN + 0.5) * CELL - R, (Math.floor(i / GN) + 0.5) * CELL - R];
function wetCells(w) { const L = []; for (let i = 0; i < N; i++) if (w.water[i]) L.push(i); return L; }

function step(w, dt) {
  if (!w.mass) return;
  w.tFlow += dt; if (w.tFlow >= 0.0999) { w.tFlow = 0; if (w.nWater || w.mass.some(v => v > 0)) flow(w); }
  w.tSoil += dt; if (w.tSoil >= 0.6) { soil(w, w.tSoil); w.tSoil = 0; }
  if (!w.nWater) { for (const m of w.motes) if (m.wet) m.wet = false; return; }
  w.tAlga = (w.tAlga || 0) - dt;
  if (w.tAlga <= 0) {                               // water greens: a steady little crop, capped by how much water there is
    w.tAlga = 1;
    const L = wetCells(w); let have = 0; for (const f of w.food) if (!f.dead && f.k === ALGAE && wetAt(w, f.x, f.y)) have++;
    for (let k = Math.ceil(L.length / 130); k > 0 && have < Math.ceil(L.length / 6); k--, have++) {
      const n = (w.nAlga = (w.nAlga || 0) + 1), i = L[(Math.imul(n, 2654435761) >>> 0) % L.length];
      if (w.st[i] === 0) { const [x, y] = spot(i); spawnFood(w, x + ((n * 5) % 11) - 5, y + ((n * 3) % 11) - 5, ALGAE, 26); }
    }
  }
  sinks(w, dt);
  for (const m of w.motes) {
    if (m.dead) continue;
    if (!wetAt(w, m.x, m.y)) { m.wet = false; m.dryX = m.x; m.dryY = m.y; continue; }
    m.wet = true;
    {                                                  // the current shoves it along; a heavy body sinks, a light one bobs up
      const c = cidx(m.x, m.y), push = Math.max(-1, Math.min(1, w.vx[c])) * 46 * (1 - 0.7 * swimOf(m)) * dt;
      if (push && w.water[cidx(m.x + push + Math.sign(push) * m.r * 0.6, m.y)]) m.x += push;
      if (swimOf(m) < SWIMMER) { const lift = (0.3 - m.armor * 0.55 - m.spikes * 0.06) * 16 * dt; if (w.water[cidx(m.x, m.y - lift - Math.sign(lift) * m.r * 0.6)]) m.y -= lift; }
    }
    if (m.para) { if (m.latch) { m.latch = 0; m.latchCd = 9; w.counters.washed = (w.counters.washed || 0) + 1; } }
    const s = swimOf(m);
    const drag = Math.max(0, SWIMMER - s);
    m.v *= Math.exp(-drag * 2.2 * dt);
    if (m.fav) continue;
    if (m.gills >= 0.62 && w.steer?.id !== m.id) {
      const ahead = Math.max(CELL, m.r + 4);
      const seesWater = a => wetAt(w, m.x + Math.cos(a) * ahead, m.y + Math.sin(a) * ahead);
      if (!seesWater(m.h)) {
        const side = seesWater(m.h + 1.2) ? 1 : seesWater(m.h - 1.2) ? -1 : (m.id % 2 ? 1 : -1);
        m.h += side * 6 * dt;
        m.v *= Math.exp(-4 * dt);
      }
    }
    const i = cidx(m.x, m.y);
    const deep = w.water[i - 1] && w.water[i + 1] && w.water[i - GN] && w.water[i + GN];
    const breath = Math.max(0, (deep ? 0.8 : 0.35) - m.gills);
    m.e -= (drag * 0.65 + breath * 3) * dt;
    if (breath > 0.25 && m.e < m.cap * 0.82 && m.dryX !== undefined && w.steer?.id !== m.id) {
      const off = Math.atan2(m.dryY - m.y, m.dryX - m.x) - m.h;
      m.h += Math.max(-1, Math.min(1, Math.atan2(Math.sin(off), Math.cos(off)))) * 3.4 * Math.min(dt, 0.25);
    }
  }
}
// What lands in the water goes under. Leaves soak through into something a swimmer can graze, scraps sink as they are,
// and both ride the current on the way down.
function sinks(w, dt) {
  for (const f of w.food) {
    if (f.dead) continue;
    const i = cidx(f.x, f.y); if (i < 0 || !w.water[i]) continue;
    if (f.k !== ALGAE) { if (f.k === 0) f.k = ALGAE; f.sink = true; }
    if (!f.sink) continue;
    const bed = (Math.floor((f.y + R) / CELL) + 1) * CELL - R - 3;
    if (w.water[i + GN]) f.y += 18 * dt;
    else if (f.y < bed) f.y = Math.min(bed, f.y + 18 * dt);
    const push = w.vx[i] * 40 * dt; if (push && w.water[cidx(f.x + push, f.y)]) f.x += push;
  }
}

// ---------- saving ----------
const pack = (a, from) => { const out = []; for (let i = 0; i < a.length; i++) if (a[i] > from) out.push(i, Math.round(a[i] * 100)); return out; };
function save(w, out) {
  if (!w.mass) return;
  out.water = { m: pack(w.mass, 0.004), d: pack(w.damp, 0.02), i: pack(w.ice, 0).filter((v, k) => !(k & 1)), aq: Math.round(w.aquifer) };
}
function load(w, d) {
  w.water = w.mass = null; w.nWater = 0; w.waterRev = (w.waterRev || 0) + 1; w.tAlga = 0;
  if (!d || (!d.water && !d.hill)) return;
  initWater(w);
  const s = d.water || {};
  for (let k = 0; k < (s.m || []).length; k += 2) w.mass[s.m[k]] = s.m[k + 1] / 100;
  for (let k = 0; k < (s.d || []).length; k += 2) w.damp[s.d[k]] = s.d[k + 1] / 100;
  for (const i of s.i || []) w.ice[i] = 1;
  w.aquifer = s.aq || 0; recount(w);
}
plug({ step, save, load });

// ---------- drawing: three depths of blue, a rippling skin on top, streams where it falls ----------
const SHADES = ['#4fa7c4', '#2f7fa8', '#1f5a85'];
export function drawWater(c, w) {
  if (!w.mass || (!w.nWater && !w.nIce)) return;
  const M = w.mass, was = c.globalAlpha, t = w.t * 3, wind = 1 + Math.abs((w.rain && w.rain.wind) || 0) * 1.5;
  const bands = [[], [], []], skin = [], drops = [], ice = [];
  for (let gx = X0; gx <= X1; gx++) {
    let deep = 0;
    for (let gy = Y0; gy <= Y1; gy++) {
      const i = gy * GN + gx, v = M[i], x = gx * CELL - R, y = gy * CELL - R;
      if (w.ice[i]) { ice.push(x, y); deep = 0; continue; }
      if (v < 0.03 || !holds(w, i)) { deep = 0; continue; }
      const falling = holds(w, i + GN) && M[i + GN] < 0.5 && v < 0.75;
      if (falling) { drops.push(x, y, v); deep = 0; continue; }
      const full = deep > 0 || (M[i - GN] > 0.1) ? 1 : Math.min(1, v);
      const h = full * CELL;
      bands[deep < 2 ? 0 : deep < 5 ? 1 : 2].push(x, y + CELL - h, h);
      if (!deep && !(M[i - GN] > 0.1)) skin.push(x, y + CELL - h);
      deep++;
    }
  }
  c.globalAlpha = 0.8;
  bands.forEach((L, k) => { if (!L.length) return; c.fillStyle = SHADES[k]; c.beginPath(); for (let n = 0; n < L.length; n += 3) c.rect(L[n] - 0.3, L[n + 1], CELL + 0.6, L[n + 2] + 0.5); c.fill(); });
  if (skin.length) {
    c.strokeStyle = '#c9f2ff'; c.lineWidth = 1.5; c.globalAlpha = 0.75; c.beginPath();
    for (let n = 0; n < skin.length; n += 2) { const x = skin[n], y = skin[n + 1]; c.moveTo(x, y + Math.sin(t + x * 0.09) * wind); c.quadraticCurveTo(x + CELL / 2, y + Math.sin(t + (x + 7) * 0.09) * wind * 1.4, x + CELL, y + Math.sin(t + (x + CELL) * 0.09) * wind); }
    c.stroke();
  }
  if (drops.length) {
    c.strokeStyle = '#8fd3ec'; c.lineCap = 'round'; c.globalAlpha = 0.8;
    c.setLineDash([9, 4]); c.lineDashOffset = -(w.t * 90) % 13;      // the dashes run downward, so a falling stream reads as pouring and not blinking
    for (let n = 0; n < drops.length; n += 3) { const x = drops[n] + CELL / 2 + Math.sin(drops[n + 1] * 0.3 + t) * 1.5, y = drops[n + 1]; c.lineWidth = 2 + drops[n + 2] * 6; c.beginPath(); c.moveTo(x, y + 1); c.lineTo(x, y + CELL - 1); c.stroke(); }
    c.setLineDash([]);
  }
  if (ice.length) {
    c.globalAlpha = 0.85; c.fillStyle = '#cfeaf5'; c.beginPath(); for (let n = 0; n < ice.length; n += 2) c.rect(ice[n], ice[n + 1], CELL + 0.4, CELL + 0.4); c.fill();
    c.strokeStyle = '#ffffff'; c.lineWidth = 1; c.beginPath(); for (let n = 0; n < ice.length; n += 2) { c.moveTo(ice[n] + 3, ice[n + 1] + 4); c.lineTo(ice[n] + 10, ice[n + 1] + 9); } c.stroke();
  }
  c.globalAlpha = was;
}
