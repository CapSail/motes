// Recurrent neural evaluator, genome crossover and mutation carried over from Motes.
export const IN = {
  BIAS: 0, ENERGY: 1, AGE: 2, SPEED: 3,
  PLANT_F: 4, PLANT_S: 5, MEAT_F: 6, MEAT_S: 7,
  MOTE_F: 8, MOTE_S: 9, MOTE_P: 10, MOTE_SIZE: 11, MOTE_KIN: 12, MOTE_DIET: 13, MOTE_E: 14,
  KIN_F: 15, KIN_S: 16, DENS: 17, KINCOUNT: 18,
  WALL_L: 19, WALL_F: 20, WALL_R: 21,
  ON_FARM: 22, ON_NEST: 23, ON_GRAN: 24, GRAN_STORE: 25,
  TEMP: 26, TOX: 27, LIGHT: 28, SICK: 29,
  CH_A: 30, CH_B: 31, CH_C: 32, GA_F: 33, GA_S: 34, GB_F: 35, GB_S: 36, GC_F: 37, GC_S: 38,
  CLOCK: 39, NOISE: 40, HURT: 41, CONTACT: 42, MOTE_ARMOR: 43, MOTE_BITE: 44,
  // social senses: family (parent/child +1, sibling +0.5), friendship (+) or grudge (-), direction to nearest friend / family
  MOTE_REL: 45, MOTE_FRIEND: 46, FRIEND_F: 47, FRIEND_S: 48, FAM_F: 49, FAM_S: 50, FAMCOUNT: 51,
  // short-term memory: where it last saw food and where it last got hurt, fading over about 15 seconds, plus a slow 'recently fed / hurt' mood
  MEM_FOOD_F: 52, MEM_FOOD_S: 53, MEM_FOOD_T: 54, MEM_FOE_F: 55, MEM_FOE_S: 56, MEM_FOE_T: 57, MOOD: 58,
  NUT: 59,    // how rich the soil is under me (minerals that sunlight-eaters need)
  // sorting the world into the things that matter: the nearest creature I could eat, the nearest one that could hurt me, food richness, and where the crowd is
  PREY_F: 60, PREY_S: 61, PREY_P: 62, THREAT_F: 63, THREAT_S: 64, THREAT_P: 65, FOODDENS: 66, CROWD_F: 67, CROWD_S: 68,
};
export const NI = 69;
export const OUT = {
  THRUST: 0, TURN: 1, BITE: 2, EMIT_A: 3, EMIT_B: 4, EMIT_C: 5,
  B_WALL: 6, B_FARM: 7, B_NEST: 8, B_GRAN: 9, DIG: 10, XFER: 11, MATE: 12,
};
export const NO = 13;
const OUT_ID = 500;                      // output node ids are 500..512, hidden ids are >= 1000
export const IN_NAMES = Object.keys(IN).map(s => s.toLowerCase());
export const OUT_NAMES = Object.keys(OUT).map(s => s.toLowerCase());
const MAXH = 48, MAXC = 420;
const EVEN = 180;      // the brain size where chance alone adds and drops wiring equally often. Beyond it, only brains that earn their keep stay big

// ---------- body genes ----------
export const B = {
  SIZE: 0, SPEED: 1, SENSE: 2, DIET: 3, ARMOR: 4, PHOTO: 5, REPRO: 6, INVEST: 7, MUT: 8, TPREF: 9,
  TTOL: 10, TOXR: 11, DISR: 12, HUE: 13, LOBES: 14, LIFE: 15, EFFIC: 16, FAT: 17, BRAINMUT: 18, MATURE: 19,
  // shape genes: a procedural squiggle (spine of segments, curl, wiggle, limbs). They change how it moves, too.
  SEGS: 20, LEN: 21, TAPER: 22, CURL: 23, WAMP: 24, WFREQ: 25, LIMBS: 26, LIMBLEN: 27,
  BOND: 28,   // how easily it makes friends
  // look genes: skin pattern, accent colour, antennae, tail fin
  PATTERN: 29, ACCENT: 30, ANTENNA: 31, FIN: 32,
  // smell genes: how strongly it is drawn to (above 0.5) or repelled by (below 0.5) each of the three scents
  SC_A: 33, SC_B: 34, SC_C: 35,
  // more looks: body style (beads / smooth tube / diamonds / stars / rings / leaves), spikes, eyes, dorsal frill, glow
  STYLE: 36, SPIKE: 37, EYES: 38, FRILL: 39, GLOW: 40,
  IMT: 41,    // immune type: a plague strain close to this value hardly infects the host
  // arms: 0-2 pairs, how long, and which tool is on the end (claw / spear / club = weapons, pincer / scoop / rake = gathering tools)
  ARMS: 42, ARMLEN: 43, TOOL: 44,
  // optional parts, grown only when the gene is high enough
  STING: 45, CAMO: 46, JET: 47,
  GILLS: 50,
  PARA: 48, BROOD: 49,        // living off others: parasite, egg thief (only when the gene is very high)
};
export const NB = 51;
let RS = 1;
export function seedRng(s) { RS = (s | 0) || 1; }
export function rngState() { return RS; }
export function rand() {
  RS = (RS + 0x6D2B79F5) | 0;
  let t = Math.imul(RS ^ (RS >>> 15), 1 | RS);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export function gauss() { let u = 0; while (!u) u = rand(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand()); }
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
let INNOV = 1000;
export function innovState() { return INNOV; }

const ckey = (s, d) => s * 1000000 + d;
function cloneG(g) { return { sup: g.sup, temper: g.temper, habit: g.habit, look: g.look, b: Float32Array.from(g.b), h: g.h.slice(), c: g.c.map(c => ({ k: c.k, s: c.s, d: c.d, w: c.w })) }; }

// tiny wiring DSL for hand-made founders: nodes are numbers (inputs/outputs) or strings (hidden)
export function wire(body, links) {
  const hid = new Map(), g = { b: Float32Array.from(body), h: [], c: [] };
  const idOf = n => {
    if (typeof n === 'number') return n;
    if (!hid.has(n)) { const id = INNOV++; hid.set(n, id); g.h.push(id); }
    return hid.get(n);
  };
  for (const [s, d, w] of links) { const S = idOf(s), D = idOf(d); g.c.push({ k: ckey(S, D), s: S, d: D, w }); }
  return g;
}
export const O = k => OUT_ID + k;

export function compile(g) {
  const nh = g.h.length, slot = new Map();
  for (let i = 0; i < NI; i++) slot.set(i, i);
  for (let j = 0; j < nh; j++) slot.set(g.h[j], NI + j);
  for (let o = 0; o < NO; o++) slot.set(OUT_ID + o, NI + nh + o);
  const cs = [];
  for (const c of g.c) { const a = slot.get(c.s), b = slot.get(c.d); if (a !== undefined && b !== undefined && b >= NI) cs.push([a, b, c.w]); }
  const nc = cs.length;
  const net = { nh, nc, src: new Int16Array(nc), dst: new Int16Array(nc), w: new Float32Array(nc), act: new Float32Array(NI + nh + NO), acc: new Float32Array(nh + NO) };
  for (let i = 0; i < nc; i++) { net.src[i] = cs[i][0]; net.dst[i] = cs[i][1]; net.w[i] = cs[i][2]; }
  return net;
}
export function runBrain(net, inp) {
  const a = net.act, acc = net.acc, src = net.src, dst = net.dst, w = net.w, nc = net.nc;
  acc.fill(0);
  for (let i = 0; i < NI; i++) a[i] = inp[i];
  for (let c = 0; c < nc; c++) acc[dst[c] - NI] += w[c] * a[src[c]];
  const n = net.nh + NO;
  for (let j = 0; j < n; j++) a[NI + j] = Math.tanh(acc[j]);
}

export function mutateG(g) {
  const b = g.b, mu = Math.max(0.25, b[B.MUT]);
  for (let i = 0; i < NB; i++) {
    if (rand() < 0.2 * (0.5 + mu)) b[i] = clamp01(b[i] + gauss() * (0.03 + 0.09 * mu));
    if (rand() < 0.004 * (0.5 + mu)) b[i] = rand();
  }
  const bs = 0.4 + Math.max(0.3, b[B.BRAINMUT]) * 1.4, c = g.c;
  for (let i = 0; i < c.length; i++) {
    if (rand() < 0.22 * bs) c[i].w = clamp(rand() < 0.07 ? gauss() * 1.2 : c[i].w + gauss() * 0.3, -6, 6);
  }
  const nodes = () => { const arr = []; for (let i = 0; i < NI; i++) arr.push(i); for (const h of g.h) arr.push(h); return arr; };
  if (rand() < 0.12 * bs && c.length < MAXC) {            // add connection
    const srcs = nodes(), s = srcs[(rand() * srcs.length) | 0];
    const dsts = g.h.concat(Array.from({ length: NO }, (_, o) => OUT_ID + o));
    const d = dsts[(rand() * dsts.length) | 0], k = ckey(s, d);
    if (s !== d && !c.some(x => x.k === k)) c.push({ k, s, d, w: gauss() * 0.7 });
  }
  if (rand() < 0.05 * bs && c.length && g.h.length < MAXH && c.length < MAXC) {   // add node by splitting a connection
    const i = (rand() * c.length) | 0, old = c[i], id = INNOV++;
    g.h.push(id);
    c.splice(i, 1);
    c.push({ k: ckey(old.s, id), s: old.s, d: id, w: 1 }, { k: ckey(id, old.d), s: id, d: old.d, w: old.w });
  }
  if (rand() < 0.17 * bs * c.length / EVEN && c.length > 4) c.splice((rand() * c.length) | 0, 1);  // remove connection: the more wiring there is, the more there is to lose
  if (g.h.length) {                                       // prune hidden nodes that lost all their links
    const used = new Set(); for (const x of c) { used.add(x.s); used.add(x.d); }
    g.h = g.h.filter(h => used.has(h));
  }
}
export function cross(ga, gb) {
  const b = new Float32Array(NB);
  for (let i = 0; i < NB; i++) b[i] = rand() < 0.5 ? (rand() < 0.5 ? ga.b[i] : gb.b[i]) : (ga.b[i] + gb.b[i]) / 2;
  const mb = new Map(); for (const c of gb.c) mb.set(c.k, c);
  const out = [], seen = new Set();
  for (const c of ga.c) {
    seen.add(c.k); const o = mb.get(c.k);
    if (o) out.push({ k: c.k, s: c.s, d: c.d, w: rand() < 0.5 ? c.w : o.w });
    else if (rand() < 0.5) out.push({ k: c.k, s: c.s, d: c.d, w: c.w });      // half of what only one parent has: a child is no bigger than its parents just for having two
  }
  for (const c of gb.c) if (!seen.has(c.k) && rand() < 0.5) out.push({ k: c.k, s: c.s, d: c.d, w: c.w });
  if (out.length > MAXC) out.length = MAXC;
  const hs = new Set(); for (const c of out) { if (c.s >= 1000) hs.add(c.s); if (c.d >= 1000) hs.add(c.d); }
  let h = [...hs], c2 = out;
  if (h.length > MAXH) { h = h.slice(0, MAXH); const keep = new Set(h); c2 = out.filter(c => (c.s < 1000 || keep.has(c.s)) && (c.d < 1000 || keep.has(c.d))); }
  const kid = { b, h, c: c2 };
  for (const k of ['temper', 'habit', 'look']) if (ga[k] || gb[k]) kid[k] = ga[k] && gb[k] ? (rand() < 0.5 ? ga[k] : gb[k]) : ga[k] || gb[k];
  return kid;
}


export function restoreInnovation(value) { INNOV = Math.max(1000, value | 0); }
