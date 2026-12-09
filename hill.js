import { advanceBodies, flowWater } from './hill-physics.js';
import { B, IN, NI, NB, O, OUT, compile, cross, innovState, mutateG, rand, restoreInnovation, rngState, runBrain, seedRng, wire } from './hill-brain.js';

export const WIDTH = 29;
export const HEIGHT = 39;
export const SURFACE = 5;
export const DAY = 90;
const SIZE = WIDTH * HEIGHT;
const MID = 14;
const UP = -WIDTH;
const HOME = 13 * WIDTH + MID;
const NURSERY = 12 * WIDTH + 9;
const GARDEN = 11 * WIDTH + 19;
const MAX_ANTS = 144;
const CLOCK = 0.2;
export const TASKS = ['Forage', 'Tend brood', 'Excavate', 'Shelter'];
export const MARKS = ['none', 'dig', 'trail'];
const PLAN = [OUT.THRUST, OUT.XFER, OUT.DIG, OUT.B_NEST];
const COLORS = ['#eab36c', '#e17c62', '#ace08b', '#82c7c4'];
export const xOf = i => i % WIDTH;
export const yOf = i => Math.floor(i / WIDTH);
export const inside = (x, y) => x > 0 && x < WIDTH - 1 && y > 0 && y < HEIGHT - 1;
export const index = (x, y) => y * WIDTH + x;
const clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));
const distance = (a, b) => Math.abs(xOf(a) - xOf(b)) + Math.abs(yOf(a) - yOf(b));
const neighbors = i => [i - 1, i + 1, i + UP, i - UP].filter(j => j >= 0 && j < SIZE && distance(i, j) === 1);

function founder(line) {
  const genes = new Float32Array(NB).fill(0.5);
  genes[B.SPEED] = [0.75, 0.47, 0.38, 0.59][line];
  genes[B.SIZE] = [0.33, 0.53, 0.81, 0.46][line];
  genes[B.TTOL] = [0.36, 0.55, 0.48, 0.79][line];
  genes[B.EFFIC] = [0.56, 0.76, 0.43, 0.63][line];
  return wire(genes, [
    [IN.BIAS, O(OUT.THRUST), 0.74], [IN.PLANT_F, O(OUT.THRUST), 1.36],
    [IN.CH_A, O(OUT.THRUST), 0.61], [IN.ENERGY, O(OUT.THRUST), -0.42],
    [IN.BIAS, O(OUT.XFER), 0.32], [IN.KINCOUNT, O(OUT.XFER), 1.29],
    [IN.ON_NEST, O(OUT.XFER), 0.31], [IN.BIAS, O(OUT.DIG), line === 2 ? 0.53 : 0.16],
    [IN.WALL_F, O(OUT.DIG), 1.54], [IN.ENERGY, O(OUT.DIG), 0.25],
    [IN.TOX, 'danger', 1.2], ['danger', 'danger', 0.21], ['danger', O(OUT.B_NEST), 1.8],
    [IN.ENERGY, O(OUT.B_NEST), -0.95], [IN.NOISE, O(OUT.TURN), 0.7],
    [IN.CH_B, O(OUT.TURN), 0.64], [IN.MEM_FOOD_T, O(OUT.EMIT_A), 0.81],
  ]);
}

function worker(w, genome, i, generation, line, parents = []) {
  return {
    id: w.next++, genome, net: compile(genome), inputs: new Float32Array(NI),
    i, from: i, moveAt: 0, x: xOf(i) + 0.5, y: yOf(i) + 0.5, vx: 0, vy: 0,
    legPower: genome.b[B.SPEED], radius: 0.115 + genome.b[B.SIZE] * 0.058,
    mass: 0.55 + genome.b[B.SIZE], task: 0, action: 'Leaving the nest',
    age: 0, energy: 0.88, cargo: 0, work: 0, gen: generation, line,
    parents, weights: [0, 0, 0, 0], think: 0, rest: 0,
  };
}

function chamber(w, cx, cy, rx, ry, kind) {
  for (let y = cy - ry; y <= cy + ry; y++) for (let x = cx - rx; x <= cx + rx; x++) {
    if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1.08) {
      const i = index(x, y);
      w.open[i] = 1;
      w.room[i] = kind;
    }
  }
}

export function createHill(seed = Date.now()) {
  seedRng(seed); restoreInnovation(1000);
  const w = {
    time: 0, next: 1, seed, rng: 0, innov: 1000, open: new Uint8Array(SIZE),
    room: new Uint8Array(SIZE), mark: new Uint8Array(SIZE),
    damp: new Float32Array(SIZE), water: new Float32Array(SIZE), scent: new Float32Array(SIZE),
    hardness: new Float32Array(SIZE), plants: [], ants: [], brood: [], notes: [], history: [],
    stores: 27, leaves: 0, fungus: 9, rain: 0, phase: 'Clear', maxGen: 0, totalHatched: 0, excavated: 0,
    nextBrood: 1, nextMap: 0, nextRecord: 0, nextStorm: 62 + rand() * 28,
    stormEnd: 0, stormStrength: 0, nursery: NURSERY, revision: 1, marks: 0, defeated: false,
  };
  for (let i = 0; i < SIZE; i++) {
    const x = xOf(i), y = yOf(i);
    if (inside(x, y) && y <= SURFACE) w.open[i] = 1;
    w.hardness[i] = 1.5 + rand() * 2.2 + y / 18;
  }
  for (let y = SURFACE; y <= 14; y++) w.open[index(MID, y)] = 1;
  for (let x = 8; x <= 20; x++) w.open[index(x, 11)] = 1;
  chamber(w, MID, 14, 3, 2, 1);
  chamber(w, 9, 12, 3, 2, 2);
  chamber(w, 19, 11, 3, 2, 3);
  for (const x of [3, 7, 11, 18, 22, 25]) w.plants.push({ i: index(x, SURFACE), stock: 6 + rand() * 5, max: 9 + rand() * 7 });
  const lines = COLORS.map((_, i) => founder(i));
  for (let i = 0; i < 18; i++) {
    const line = i % lines.length;
    const g = cross(lines[line], lines[line]);
    mutateG(g);
    w.ants.push(worker(w, g, [HOME, NURSERY, GARDEN][i % 3], 0, line));
  }
  w.rng = rngState(); w.innov = innovState();
  note(w, 'Founding day', 'Four families share one queen chamber. Food and dry brood space will shape what survives.');
  updateMaps(w);
  return w;
}

function note(w, title, detail) {
  w.notes.unshift({ at: w.time, title, detail });
  if (w.notes.length > 22) w.notes.pop();
}

export function moveNursery(w, i) {
  if (!w.open[i] || yOf(i) < 8 || i === HOME || i === GARDEN || !Number.isFinite(w.maps.queen[i])) return false;
  if (w.nursery === i) return true;
  w.nursery = i;
  w.nextMap = 0;
  note(w, 'Nursery relocated', 'The brood moved to a different chamber. The walk to the queen and the local moisture both matter.');
  return true;
}

export function changeMark(w, i, tool) {
  if (!Number.isInteger(i) || !inside(xOf(i), yOf(i))) return '';
  if (tool === 'dig' && (w.open[i] || yOf(i) <= SURFACE)) return 'Choose soil beside a tunnel.';
  if (tool === 'trail' && !w.open[i]) return 'Place the scent inside an open passage.';
  const old = w.mark[i], next = MARKS.indexOf(tool);
  if (next < 0) return '';
  w.mark[i] = old === next ? 0 : next;
  w.nextMap = 0;
  return w.mark[i] ? (next === 1 ? 'Excavation marked' : 'Food trail marked') : 'Mark removed';
}

function gradient(w, starts) {
  const cost = new Float32Array(SIZE).fill(Infinity);
  const heap = [];
  const push = entry => {
    let i = heap.length;
    while (i && heap[(i - 1) >> 1][1] > entry[1]) {
      const p = (i - 1) >> 1; heap[i] = heap[p]; i = p;
    }
    heap[i] = entry;
  };
  const pop = () => {
    const first = heap[0], last = heap.pop();
    if (!heap.length) return first;
    let i = 0;
    while (2 * i + 1 < heap.length) {
      let a = 2 * i + 1;
      if (a + 1 < heap.length && heap[a + 1][1] < heap[a][1]) a++;
      if (heap[a][1] >= last[1]) break;
      heap[i] = heap[a]; i = a;
    }
    heap[i] = last;
    return first;
  };
  for (const [i, start] of starts) if (w.open[i] && start < cost[i]) { cost[i] = start; push([i, start]); }
  while (heap.length) {
    const [i, n] = pop();
    if (n !== cost[i]) continue;
    for (const j of neighbors(i)) {
      if (!w.open[j]) continue;
      const next = Math.fround(n + 1 + w.damp[i] * 2.4 + w.water[i] * 3.3);
      if (next >= cost[j]) continue;
      cost[j] = next; push([j, next]);
    }
  }
  return cost;
}

function updateMaps(w) {
  const digs = [], trails = [], dryRooms = [];
  w.marks = 0;
  for (let i = 0; i < SIZE; i++) {
    if (w.mark[i]) w.marks++;
    if (w.mark[i] === 1) for (const j of neighbors(i)) if (w.open[j]) digs.push([j, 0]);
    if (w.mark[i] === 2 && w.open[i]) trails.push([i, 0]);
    if (w.open[i] && yOf(i) >= 9 && w.damp[i] < 0.36) dryRooms.push([i, 0]);
  }
  const frontiers = new Map();
  if (!digs.length && w.ants.length >= 24) {
    const busy = new Map();
    for (const ant of w.ants) if (yOf(ant.i) > 8) busy.set(ant.i, (busy.get(ant.i) || 0) + 1);
    for (const [i, crowd] of busy) {
      if (crowd < 2 && w.damp[i] < 0.35) continue;
      const candidates = neighbors(i).filter(j => !w.open[j] && yOf(j) > SURFACE + 2 && inside(xOf(j), yOf(j)));
      const best = candidates.reduce((a, j) => a === -1 || w.hardness[j] < w.hardness[a] ? j : a, -1);
      if (best < 0) continue;
      frontiers.set(i, best);
      digs.push([i, (w.hardness[best] + 1) / (crowd + 1)]);
    }
  }
  w.maps = {
    food: gradient(w, w.plants.filter(p => p.stock >= 0.9).map(p => [p.i, 0])),
    home: gradient(w, [[GARDEN, 0]]),
    queen: gradient(w, [[HOME, 0]]),
    brood: gradient(w, [[w.nursery, 0]]),
    dig: gradient(w, digs),
    shelter: gradient(w, dryRooms),
    trail: gradient(w, trails), frontiers,
  };
}

function decide(w, a) {
  const g = a.genome.b, i = a.i, input = a.inputs, m = w.maps;
  input[IN.BIAS] = 1;
  input[IN.ENERGY] = a.energy;
  input[IN.AGE] = clamp(a.age / 160);
  input[IN.SPEED] = g[B.SPEED];
  input[IN.PLANT_F] = Number.isFinite(m.food[i]) ? 1 / (1 + m.food[i] / (10 + g[B.SENSE] * 12)) : 0;
  input[IN.KINCOUNT] = clamp(w.brood.length / 4);
  input[IN.ON_NEST] = Number(i === w.nursery);
  input[IN.WALL_F] = Number.isFinite(m.dig[i]) ? 1 / (1 + m.dig[i] / 16) : 0;
  input[IN.TOX] = Math.max(0, w.damp[i] + w.water[i] * 0.56 - 0.35 * g[B.TTOL]);
  input[IN.TEMP] = yOf(i) / HEIGHT;
  input[IN.LIGHT] = Number(yOf(i) <= SURFACE);
  input[IN.CH_A] = clamp(w.scent[i] * (0.5 + g[B.SC_A]));
  input[IN.CH_B] = Number.isFinite(m.trail[i]) ? 1 / (1 + m.trail[i] / 6) : 0;
  input[IN.MEM_FOOD_T] = Number(a.cargo > 0);
  input[IN.NOISE] = rand() * 2 - 1;
  runBrain(a.net, input);
  const output = a.net.act.subarray(NI + a.net.nh);
  a.weights = PLAN.map(o => output[o]);
  const scores = [
    a.weights[0] * 0.74 + (w.stores < 18 ? 0.38 : 0) + input[IN.CH_B] * 0.21,
    w.brood.length ? a.weights[1] * 0.76 + w.brood.length / 38 : -2,
    input[IN.WALL_F] ? a.weights[2] * 0.77 + (w.marks ? 0.30 : -0.35) : -2,
    a.weights[3] * 0.65 + input[IN.TOX] * 1.45,
  ];
  a.task = scores.reduce((best, n, k) => n > scores[best] ? k : best, 0);
  a.think = 1.2 + rand() * 1.2;
}

function move(w, a, costs, explore = false) {
  const i = a.i, options = neighbors(i).filter(j => w.open[j]);
  if (!options.length || (!explore && costs[i] === 0)) return;
  let next = i, best = Infinity;
  for (const j of options) {
    const cost = (explore ? 0 : costs[j]) + 2 * w.damp[j] + (j === a.from ? 1.2 : 0) + rand() * 0.62;
    if (cost < best) { next = j; best = cost; }
  }
  if (next === i) return;
  a.from = i; a.i = next; a.moveAt = w.time;
  a.rest = 0.08;
}

function act(w, a) {
  const i = a.i, g = a.genome.b, maps = w.maps;
  if (a.energy < 0.27 && w.stores >= 0.45) {
    a.action = 'Going to eat';
    if (i === HOME) { a.energy = 0.88; w.stores -= 0.45; a.rest = 0.9; return; }
    move(w, a, maps.queen); return;
  }
  if (a.cargo) {
    a.action = 'Carrying a leaf';
    w.scent[i] = Math.min(1, w.scent[i] + 0.15 + Math.max(0, a.net.act[NI + a.net.nh + OUT.EMIT_A]) * 0.28);
    if (i === GARDEN) {
      w.leaves += a.cargo; a.work += a.cargo * 0.72; a.cargo = 0; a.energy = Math.min(1, a.energy + 0.15);
      a.rest = 1; a.action = 'Feeding the fungus'; return;
    }
    move(w, a, maps.home); return;
  }
  if (a.task === 1) {
    a.action = 'Tending brood';
    if (i !== w.nursery) { move(w, a, maps.brood); return; }
    const b = w.brood.reduce((o, n) => !o || n.fed < o.fed ? n : o, null);
    if (b && b.fed < 4 && w.stores >= 0.22) { b.fed += 1.05; w.stores -= 0.22; a.work += 0.38; }
    a.rest = 1.3; return;
  }
  if (a.task === 2) {
    a.action = 'Cutting soil';
    const cell = neighbors(i).find(j => w.mark[j] === 1 && !w.open[j]) ??
      maps.frontiers.get(i) ?? -1;
    if (cell >= 0) {
      w.hardness[cell] -= 0.55 + g[B.SIZE] * 0.9;
      a.energy -= 0.019; a.work += 0.12; a.rest = 1.1;
      if (w.hardness[cell] <= 0) {
        w.open[cell] = 1; w.mark[cell] = 0; w.revision++; w.excavated++; w.nextMap = 0; a.work += 0.5;
        if (w.excavated === 1) note(w, 'First new passage', 'Workers cut through the first cell of new soil.');
      }
      return;
    }
    move(w, a, maps.dig); return;
  }
  if (a.task === 3) {
    a.action = 'Seeking dry ground';
    if (maps.shelter[i] > 0) move(w, a, maps.shelter);
    else a.rest = 0.9;
    return;
  }
  a.action = 'Looking for leaves';
  const plant = w.plants.find(p => p.i === i && p.stock >= 0.9);
  if (plant) {
    a.cargo = Math.min(plant.stock, 0.7 + g[B.SIZE] * 0.9);
    plant.stock -= a.cargo; a.rest = 0.8; return;
  }
  if (maps.trail[i] === 0) a.trailUntil = w.time + 14;
  const scouting = (a.trailUntil || 0) <= w.time && Number.isFinite(maps.trail[i]) && maps.trail[i] > 0 &&
    (maps.trail[i] < 4 || a.net.act[NI + a.net.nh + OUT.TURN] > 0.35);
  move(w, a, scouting ? maps.trail : maps.food, !Number.isFinite(maps.food[i]));
}

function reproduce(w, dt) {
  for (const b of w.brood) {
    const humidity = Math.max(w.damp[w.nursery], w.water[w.nursery]);
    b.age += dt;
    if (b.fed > 0.02) b.progress += dt * (humidity > 0.66 ? 0.28 : 1);
    b.fed = Math.max(0, b.fed - dt * 0.095);
    if (b.progress >= 14 && w.ants.length < MAX_ANTS) {
      w.ants.push(worker(w, b.genome, w.nursery, b.gen, b.line, b.parents));
      b.done = true; w.totalHatched++;
      if (b.gen > w.maxGen) {
        w.maxGen = b.gen;
        note(w, 'Generation ' + (b.gen + 1), 'A worker hatched with inherited and mutated wiring from two colony lines.');
      }
    }
  }
  w.brood = w.brood.filter(b => !b.done && b.age < 48);
  if (w.time < w.nextBrood || w.stores < 4 || w.ants.length + w.brood.length >= MAX_ANTS || w.ants.length < 2) return;
  w.nextBrood = w.time + (w.ants.length < 28 ? 3.6 : 5.1);
  const parent = excluded => {
    const pool = w.ants.filter(a => a !== excluded);
    let best = pool[Math.floor(rand() * pool.length)];
    for (let k = 0; k < 4; k++) {
      const a = pool[Math.floor(rand() * pool.length)];
      if (a.work / (12 + a.age) > best.work / (12 + best.age)) best = a;
    }
    return best;
  };
  const a = parent(null), b = parent(a), genome = cross(a.genome, b.genome);
  mutateG(genome);
  w.brood.push({ genome, age: 0, progress: 0, fed: 0, gen: 1 + Math.max(a.gen, b.gen), line: a.line, parents: [a.id, b.id] });
  w.stores -= 0.63;
}

function weather(w, dt) {
  if (w.time >= w.nextStorm) {
    w.stormEnd = w.time + 19 + rand() * 23;
    w.stormStrength = 0.57 + rand() * 0.43;
    w.nextStorm = w.stormEnd + 78 + rand() * 63;
    note(w, 'Rain at the entrance', 'Water follows connected passages. Flooded ground slows workers and puts brood at risk.');
  }
  const storm = w.time < w.stormEnd;
  w.rain = clamp(w.rain + (storm ? 0.12 : -0.07) * dt, 0, storm ? w.stormStrength : 1);
  w.phase = storm ? 'Rain' : w.rain > 0.03 ? 'Draining' : 'Clear';
  const damp = w.damp.slice();
  for (let i = 0; i < SIZE; i++) {
    if (!w.open[i]) continue;
    const y = yOf(i);
    if (y <= SURFACE) { w.damp[i] = w.rain * 0.91; w.scent[i] *= Math.max(0, 1 - dt * (0.026 + w.rain * 0.65)); continue; }
    const source = w.open[i + UP] ? damp[i + UP] * 0.96 : 0;
    const lateral = Math.max(w.open[i - 1] ? damp[i - 1] * 0.90 : 0, w.open[i + 1] ? damp[i + 1] * 0.90 : 0);
    const target = Math.max(source, lateral);
    w.damp[i] = Math.max(0, damp[i] + (target - damp[i]) * dt * 1.4);
    w.scent[i] *= Math.max(0, 1 - dt * (0.027 + w.damp[i] * 0.43 + w.water[i] * 0.45));
  }
  flowWater(w, dt, WIDTH, SURFACE);
  for (const p of w.plants) {
    const season = 0.5 + 0.5 * Math.sin(w.time / 38 + xOf(p.i) * 0.43 + (w.seed % 17));
    p.stock = Math.min(p.max, p.stock + dt * (0.1 + season * 0.27 + w.rain * 0.16));
  }
}

export function stepHill(w, dt = CLOCK) {
  if (w.defeated) return;
  dt = Math.min(dt, CLOCK);
  seedRng(w.rng); restoreInnovation(w.innov);
  w.time += dt;
  weather(w, dt);
  if (w.time >= w.nextMap) {
    w.nextMap = w.time + 0.8;
    if (w.damp[w.nursery] > 0.51) {
      let next = w.nursery;
      for (let i = 0; i < SIZE; i++) if (w.open[i] && yOf(i) >= 10 && distance(i, HOME) < 14 && w.damp[i] + 0.1 < w.damp[next]) next = i;
      if (next !== w.nursery) { w.nursery = next; note(w, 'Brood moved', 'Nurses carried the brood away from the flooded passages.'); }
    }
    updateMaps(w);
  }
  const pulp = Math.min(w.leaves, dt * 1.8);
  w.leaves -= pulp;
  const dampGarden = Math.max(w.damp[GARDEN], w.water[GARDEN]);
  const rot = Math.max(0, dampGarden - 0.36);
  w.fungus = clamp(w.fungus + pulp * (0.9 - rot) - dt * (0.07 + rot * 1.44), 0, 44);
  const harvest = Math.min(w.fungus, dt * (w.stores < 29 ? 0.65 : 0.13));
  w.fungus -= harvest; w.stores = clamp(w.stores + harvest * 0.9 - dt * 0.045, 0, 60);
  advanceBodies(w, dt, WIDTH, HEIGHT);
  for (const a of w.ants) {
    const g = a.genome.b;
    a.age += dt; a.rest -= dt; a.think -= dt;
    const actual = index(Math.floor(a.x), Math.floor(a.y));
    const wet = Math.max(0, w.damp[actual] + w.water[actual] * 0.5 - (0.22 + g[B.TTOL] * 0.58));
    a.energy -= dt * (0.0042 + g[B.SIZE] * 0.0015 - g[B.EFFIC] * 0.0024 + wet * 0.045);
    if (a.think <= 0) decide(w, a);
    const near = (a.x - xOf(a.i) - 0.5) ** 2 + (a.y - yOf(a.i) - 0.5) ** 2 < 0.20;
    if (a.rest <= 0 && near) act(w, a);
    else if (!near && w.time - a.moveAt > 2.8) a.i = actual;
  }
  w.ants = w.ants.filter(a => a.energy > 0 && a.age < 105 + a.genome.b[B.LIFE] * 210);
  reproduce(w, dt);
  if (!w.ants.length && !w.brood.length) { w.defeated = true; note(w, 'An empty hill', 'The colony died out. Its field notes remain until you start another hill.'); }
  if (w.time >= w.nextRecord) {
    w.nextRecord = w.time + 12;
    const avg = gene => w.ants.reduce((sum, a) => sum + a.genome.b[gene], 0) / Math.max(1, w.ants.length);
    w.history.push({ time: w.time, count: w.ants.length, speed: avg(B.SPEED), jaw: avg(B.SIZE), wet: avg(B.TTOL), stores: w.stores });
    if (w.history.length > 150) w.history.shift();
  }
  w.rng = rngState(); w.innov = innovState();
}

export function saveHill(w) {
  const encode = ({ b, h, c }) => ({ b: Array.from(b), h, c });
  const ants = w.ants.map(({ genome, net, inputs, ...ant }) => ({ ...ant, genome: encode(genome), memory: Array.from(net.act.subarray(NI)) }));
  const brood = w.brood.map(b => ({ ...b, genome: encode(b.genome) }));
  return JSON.stringify({ ...w, maps: undefined, ants, brood,
    open: [...w.open], room: [...w.room], mark: [...w.mark], damp: [...w.damp], water: [...w.water], scent: [...w.scent], hardness: [...w.hardness], schema: 1 });
}

export function loadHill(json) {
  const w = JSON.parse(json);
  if (w.schema !== 1 || w.open?.length !== SIZE || !Array.isArray(w.ants) || !Array.isArray(w.brood)) throw Error('Invalid ant hill save');
  for (const k of ['open', 'room', 'mark']) w[k] = Uint8Array.from(w[k]);
  for (const k of ['damp', 'water', 'scent', 'hardness']) w[k] = Float32Array.from(w[k]);
  for (const a of [...w.ants, ...w.brood]) a.genome.b = Float32Array.from(a.genome.b);
  for (const a of w.ants) {
    a.net = compile(a.genome);
    a.net.act.set(a.memory, NI); delete a.memory;
    a.inputs = new Float32Array(NI);
  }
  updateMaps(w);
  return w;
}

export const lineColor = a => COLORS[a.line % COLORS.length];
