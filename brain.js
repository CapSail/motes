// The mind of a mote. Every one carries its own small recurrent neural network, born from its parents' weights and then
// changed by what happens to it. The senses go in, the network answers, and rewards and pain rewire the connections that
// were just in use. Nothing here is scripted behaviour.
//
// What can change over generations: every connection, HOW MANY neurons there are, and a handful of rare new bodies.
// What changes during one life:
//   1. wiring    reward-modulated Hebbian learning on the connections that end in an action
//   2. tasting   a value for each berry colour, learned by eating (or by watching someone else eat)
//   3. words     what each sound means, learned by hearing it while seeing what it was about

export const SENSES = ['always', 'berry left', 'berry ahead', 'berry right', 'friend left', 'friend ahead', 'friend right',
  'hunter left', 'hunter ahead', 'hunter right', 'water left', 'water ahead', 'water right', 'hunger', 'food in reach', 'night',
  'home side', 'home ahead', '"food" side', '"food" heard', '"danger" side', '"danger" heard', 'ready for love', 'hands full',
  'your side', 'your pull', 'remembered side', 'remembered ahead', 'fire near', 'friend hurt',
  'job left', 'job ahead', 'job right', 'material in reach', 'work site in reach', 'curio left', 'curio ahead', 'curio right', 'restless',
  'fence left', 'fence ahead', 'fence right', 'gate left', 'gate ahead', 'gate right', 'sleepy'];
export const ACTS = ['turn', 'walk', 'eat', 'share', 'hit', 'speak', 'carry', 'sleep', 'use'];
// how the actions are named on screen
export const ACT_WORD = { turn: 'turn', walk: 'walk', eat: 'eat', share: 'share', hit: 'fight', speak: 'speak', carry: 'pick up', sleep: 'sleep', use: 'use a tool' };
export const USEI = ACTS.indexOf('use');
export const NIN = SENSES.length, NOUT = ACTS.length, NHMAX = 32, NHSTART = 3, NSTART = 8;
export const WORDS = ['ka', 'mo', 'ri', 'tu', 'po', 'shi', 'na', 'bo'];
export const MEANINGS = ['food', 'danger', 'come', 'hello'];
export const COLORS = ['red', 'blue', 'gold', 'violet'];
// rare new bodies. Each one helps somewhere and costs food, so the world decides whether it spreads
export const TRAITS = [
  { key: 'swim', name: 'webbed feet', can: 'can swim' },
  { key: 'night', name: 'night eyes', can: 'sees in the dark' },
  { key: 'far', name: 'big eyes', can: 'sees much farther' },
  { key: 'wings', name: 'little wings', can: 'moves much faster' },
  { key: 'fur', name: 'thick fur', can: 'is at home in the cold' },
  { key: 'sun', name: 'leaf skin', can: 'can live partly on sunlight' },
  { key: 'spikes', name: 'spines', can: 'hurts whatever bites them' },
  { key: 'glow', name: 'a glow', can: 'shines in the dark' },
];
export const TI = Object.fromEntries(TRAITS.map((t, i) => [t.key, 1 << i]));
export const has = (g, key) => (g.traits & TI[key]) !== 0;
export const traitList = mask => TRAITS.filter((t, i) => mask & (1 << i));

// weights: sense -> action, sense -> neuron, neuron -> neuron, neuron -> action
export const SKIP = NIN * NOUT, IH = SKIP, HH = IH + NHMAX * NIN, HO = HH + NHMAX * NHMAX, NW = HO + NOUT * NHMAX;

const gauss = rnd => { let u = 0, v = 0; while (!u) u = rnd(); v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.2832 * v); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// what a newborn people can already do. Everything here can be changed by evolution and by living
const INSTINCT = [
  ['berry left', 'turn', 2.4], ['berry right', 'turn', -2.4], ['berry ahead', 'walk', 1.2], ['berry left', 'walk', 0.4], ['berry right', 'walk', 0.4],
  ['hunter left', 'turn', -3], ['hunter right', 'turn', 3], ['hunter ahead', 'turn', 2.2], ['hunter ahead', 'walk', 2], ['hunter left', 'walk', 2], ['hunter right', 'walk', 2],
  ['water left', 'turn', -2.2], ['water right', 'turn', 2.2], ['water ahead', 'turn', 2.6], ['water ahead', 'walk', -0.8],
  ['always', 'walk', 0.55], ['hunger', 'walk', 0.5], ['food in reach', 'eat', 3], ['hunger', 'eat', 1.2], ['always', 'eat', -1],
  ['night', 'sleep', 2.2], ['always', 'sleep', -2.2], ['hunger', 'sleep', -2], ['hunter ahead', 'sleep', -3],
  ['home side', 'turn', 0.35], ['"food" side', 'turn', 2], ['"food" heard', 'walk', 0.8], ['"danger" side', 'turn', -2.2], ['"danger" heard', 'walk', 1.5],
  ['friend left', 'turn', 0.45], ['friend right', 'turn', -0.45], ['ready for love', 'walk', 0.3],
  ['your side', 'turn', 2.2], ['your pull', 'walk', 0.8],
  // only a faint nudge toward a remembered meal: living and breeding can sharpen it or wipe it out
  ['remembered side', 'turn', 1], ['remembered ahead', 'walk', 0.4],
  ['hunter ahead', 'hit', 1], ['always', 'hit', -2.2], ['friend ahead', 'share', 1], ['hunger', 'share', -2.5], ['always', 'share', -0.6],
  ['hunter ahead', 'speak', 2.5], ['berry ahead', 'speak', 1.3], ['friend ahead', 'speak', 0.7], ['always', 'speak', -1.2],
  ['always', 'carry', 0.2], ['hunger', 'carry', -1.4],
];
// the pull toward work and toward odd finds, added in format 5 (older people get these when they are loaded)
export const INSTINCT5 = [
  ['job left', 'turn', 2], ['job right', 'turn', -2], ['job ahead', 'walk', 1.1], ['job left', 'walk', 0.4], ['job right', 'walk', 0.4],
  ['material in reach', 'carry', 3], ['material in reach', 'walk', -1], ['work site in reach', 'use', 3.2], ['work site in reach', 'walk', -1],
  ['curio left', 'turn', 1.8], ['curio right', 'turn', -1.8], ['curio ahead', 'walk', 1], ['curio left', 'walk', 0.3], ['curio right', 'walk', 0.3],
  ['restless', 'walk', 0.35],
];
INSTINCT.push(...INSTINCT5);
// what they make of fences and gates, and of being tired (can be learned away or evolved)
export const INSTINCT6 = [
  ['fence ahead', 'walk', -1.4], ['fence ahead', 'turn', 0.5], ['fence left', 'turn', -1.2], ['fence right', 'turn', 1.2],
  ['gate left', 'turn', 2.4], ['gate right', 'turn', -2.4], ['gate ahead', 'walk', 1.8], ['gate left', 'walk', 0.5], ['gate right', 'walk', 0.5],
  ['sleepy', 'sleep', 3.4], ['sleepy', 'walk', -0.8],
];
INSTINCT.push(...INSTINCT6);

// What every mote is simply born doing, and always will: reflexes that no amount of living or breeding can unlearn. They are added
// under whatever the network says, so the network can still push past them, but nobody has to learn to run from a prowler,
// eat what is in front of them, sleep when worn out, answer a cry, go home at night, haul wood to a work site or look at something strange.
const HARD = [
  ['hunter left', 'turn', -1.6], ['hunter right', 'turn', 1.6], ['hunter ahead', 'turn', 1.2], ['hunter left', 'walk', 1.2], ['hunter right', 'walk', 1.2], ['hunter ahead', 'walk', 1.4],
  ['hunter ahead', 'sleep', -3], ['"danger" side', 'turn', -1.4], ['"danger" heard', 'walk', 1],
  ['food in reach', 'eat', 2.4], ['hunger', 'eat', 1], ['berry left', 'turn', 1.4], ['berry right', 'turn', -1.4], ['berry ahead', 'walk', 0.9], ['hunger', 'walk', 0.4],
  ['"food" side', 'turn', 1.2], ['"food" heard', 'walk', 0.6],
  ['water left', 'turn', -1.6], ['water right', 'turn', 1.6], ['water ahead', 'turn', 2], ['water ahead', 'walk', -0.8],
  ['fence ahead', 'walk', -1], ['fence left', 'turn', -0.8], ['fence right', 'turn', 0.8], ['gate left', 'turn', 1.4], ['gate right', 'turn', -1.4], ['gate ahead', 'walk', 1.1],
  ['sleepy', 'sleep', 2.4], ['sleepy', 'walk', -0.8], ['night', 'sleep', 1.2], ['night', 'walk', -0.2], ['home side', 'turn', 0.4], ['home ahead', 'walk', 0.3],
  ['job left', 'turn', 1.4], ['job right', 'turn', -1.4], ['job ahead', 'walk', 0.9], ['material in reach', 'carry', 2.2], ['work site in reach', 'use', 2.4],
  ['curio left', 'turn', 1.4], ['curio right', 'turn', -1.4], ['curio ahead', 'walk', 0.9], ['restless', 'walk', 0.5],
  ['friend left', 'turn', 0.3], ['friend right', 'turn', -0.3], ['friend hurt', 'use', 0.6], ['your side', 'turn', 1.6], ['your pull', 'walk', 0.6],
];
const HARDW = new Float32Array(NIN * NOUT);
for (const [se, a, v] of HARD) HARDW[ACTS.indexOf(a) * NIN + SENSES.indexOf(se)] += v;

// When to reach for a tool is nobody's rule. Each person is born with their own guesses, and these are the typical ones.
export const USE_BASE = [['always', -0.35], ['hunter ahead', 1], ['hunter left', 0.7], ['hunter right', 0.7], ['food in reach', 0.6], ['hunger', 0.4], ['night', 0.45], ['fire near', 0.5],
  ['water left', 0.7], ['water ahead', 0.7], ['water right', 0.7], ['friend hurt', 1]];

export function newGenome(rnd) {
  const w = new Float32Array(NW), n = NSTART + ((rnd() * 5) | 0);              // a real head from birth: eight to twelve neurons
  for (let i = 0; i < SKIP; i++) w[i] = gauss(rnd) * 0.12;
  for (const [s, a, v] of INSTINCT) w[ACTS.indexOf(a) * NIN + SENSES.indexOf(s)] += v * (0.8 + rnd() * 0.4);
  for (const [s, v] of USE_BASE) w[USEI * NIN + SENSES.indexOf(s)] += s === 'always' ? v + gauss(rnd) * 0.2 : v * (0.2 + rnd() * 1.4);
  const calm = Math.sqrt(4 / n);                                     // more neurons, quieter ones, so a big head is not a twitchy one
  for (let i = SKIP; i < NW; i++) w[i] = gauss(rnd) * (i < HH ? 0.4 : i < HO ? 0.3 * calm : 0.22 * calm);
  return { w, n, size: 0.9 + rnd() * 0.3, speed: 0.9 + rnd() * 0.2, curious: 0.2 + rnd() * 0.8, social: 0.2 + rnd() * 0.8, learn: 0.5 + rnd(),
    hue: rnd() * 360, crest: (rnd() * 5) | 0, ears: (rnd() * 3) | 0, tail: rnd() < 0.5 ? 1 : 0, traits: 0 };
}

export function breed(a, b, rnd) {
  const w = new Float32Array(NW);
  const pick = () => (rnd() < 0.5 ? a : b);
  // inherit whole neurons from one parent or the other, so working circuits stay together
  for (let o = 0; o < NOUT; o++) { const src = pick().w; for (let i = o * NIN; i < (o + 1) * NIN; i++) w[i] = src[i]; }
  for (let k = 0; k < NHMAX; k++) { const src = pick().w; for (let i = IH + k * NIN; i < IH + (k + 1) * NIN; i++) w[i] = src[i]; for (let i = HH + k * NHMAX; i < HH + (k + 1) * NHMAX; i++) w[i] = src[i]; for (let o = 0; o < NOUT; o++) w[HO + o * NHMAX + k] = src[HO + o * NHMAX + k]; }
  for (let i = 0; i < NW; i++) if (rnd() < 0.06) w[i] = clamp(w[i] + gauss(rnd) * 0.3, -5, 5);
  // the size of the brain
  const pa = pick(); let n = pa.n;
  const leap = rnd() < 0.004;                                        // once in a long while, a genius
  if (leap || rnd() < 0.16) {
    n = Math.min(NHMAX, leap ? n * 2 + 2 : n + 1 + (rnd() < 0.15 ? 2 : 0));
    for (let k = pa.n; k < n; k++) for (let o = 0; o < NOUT; o++) w[HO + o * NHMAX + k] *= 0.5;   // a new neuron arrives quietly
  } else if (rnd() < 0.08) n = Math.max(NSTART - 2, n - 1);
  // new bodies: rare to appear, usually passed on, sometimes lost
  let traits = 0;
  for (let t = 0; t < TRAITS.length; t++) {
    const bit = 1 << t, both = (a.traits & bit) && (b.traits & bit), one = (a.traits & bit) || (b.traits & bit);
    if (rnd() < (both ? 0.96 : one ? 0.58 : 0.006)) traits |= bit;
  }
  const mix = k => pick()[k];
  const nudge = (k, lo, hi) => clamp(mix(k) + gauss(rnd) * (hi - lo) * 0.04, lo, hi);
  return { w, n, size: nudge('size', 0.7, 1.5), speed: nudge('speed', 0.7, 1.4), curious: nudge('curious', 0, 1), social: nudge('social', 0, 1), learn: nudge('learn', 0.2, 2),
    hue: (mix('hue') + gauss(rnd) * 9 + 360) % 360, crest: rnd() < 0.04 ? (rnd() * 5) | 0 : mix('crest'), ears: rnd() < 0.04 ? (rnd() * 3) | 0 : mix('ears'), tail: rnd() < 0.04 ? 1 - mix('tail') : mix('tail'), traits };
}

export function newMind(genome, rnd) {
  const mind = {
    g: genome, w: Float32Array.from(genome.w.subarray(0, SKIP)), wo: Float32Array.from(genome.w.subarray(HO, NW)),   // the wiring that changes during this life
    in: new Float32Array(NIN), h: new Float32Array(NHMAX), h2: new Float32Array(NHMAX), out: new Float32Array(NOUT), noise: new Float32Array(NOUT),
    trace: new Float32Array(SKIP), traceH: new Float32Array(NOUT * NHMAX), base: 0, q: new Float32Array(COLORS.length), lex: new Float32Array(MEANINGS.length * WORDS.length), lessons: 0,
  };
  for (let i = 0; i < mind.lex.length; i++) mind.lex[i] = rnd() * 0.05;
  return mind;
}
// a bigger brain picks things up faster
export const wits = g => 0.75 + Math.min(g.n, NHMAX) * 0.05;

const live = new Int16Array(NIN);
export function think(mind, rnd) {
  const { g, w, wo, in: x, h, h2, out, noise, trace, traceH } = mind, W = g.w, n = g.n;
  let m = 0; for (let i = 0; i < NIN; i++) if (x[i]) live[m++] = i;            // most senses are quiet at any moment
  for (let k = 0; k < n; k++) {
    let s = 0;
    for (let j = 0; j < m; j++) s += W[IH + k * NIN + live[j]] * x[live[j]];
    for (let j = 0; j < n; j++) s += W[HH + k * NHMAX + j] * h[j];
    h2[k] = Math.tanh(s);
  }
  for (let k = 0; k < n; k++) h[k] = h2[k];
  for (let a = 0; a < NOUT; a++) {
    noise[a] = noise[a] * 0.9 + (rnd() - 0.5) * 0.12 * (0.4 + g.curious);       // restlessness: how new things get tried
    let s = noise[a] * (a < 2 ? 2.4 : 1.2);
    for (let j = 0; j < m; j++) s += (w[a * NIN + live[j]] + HARDW[a * NIN + live[j]]) * x[live[j]];
    for (let k = 0; k < n; k++) s += wo[a * NHMAX + k] * h[k];
    const post = out[a] = Math.tanh(s);
    // remember which connections were just busy, and which way this action leaned
    for (let i = a * NIN, e = i + NIN; i < e; i++) trace[i] *= 0.9;
    for (let j = 0; j < m; j++) trace[a * NIN + live[j]] += x[live[j]] * post * 0.1;
    for (let k = 0; k < n; k++) traceH[a * NHMAX + k] = traceH[a * NHMAX + k] * 0.9 + h[k] * post * 0.1;
  }
  return out;
}

// something good or bad just happened: strengthen or weaken whatever led to it
export function reward(mind, r) {
  const { w, wo, trace, traceH, g } = mind, surprise = r - mind.base * 0.8;       // the same old good thing teaches less each time
  mind.base += (r - mind.base) * 0.15;
  const rate = 0.09 * g.learn * surprise;
  const bend = (arr, i, tr, born) => { const v = arr[i] + rate * tr - (arr[i] - born) * 0.006; arr[i] = v > born + 1.8 ? born + 1.8 : v < born - 1.8 ? born - 1.8 : v; };
  for (let i = 0; i < SKIP; i++) if (trace[i]) bend(w, i, trace[i], g.w[i]);
  for (let a = 0; a < NOUT; a++) for (let k = 0; k < g.n; k++) { const i = a * NHMAX + k; bend(wo, i, traceH[i], g.w[HO + i]); }
  mind.lessons++;
}
// what has changed in the wiring since birth, biggest first
export function learned(mind, n = 5) {
  const list = [];
  for (let a = 0; a < NOUT; a++) for (let i = 0; i < NIN; i++) { const d = mind.w[a * NIN + i] - mind.g.w[a * NIN + i]; if (Math.abs(d) > 0.25) list.push({ from: SENSES[i], to: ACTS[a], d }); }
  return list.sort((p, q) => Math.abs(q.d) - Math.abs(p.d)).slice(0, n);
}
// why it is doing what it is doing: the senses pushing hardest on one action right now
export function why(mind, a, n = 3) {
  const list = [];
  for (let i = 0; i < NIN; i++) if (i && mind.in[i]) { const v = (mind.w[a * NIN + i] + HARDW[a * NIN + i]) * mind.in[i]; if (Math.abs(v) > 0.15) list.push({ i, name: SENSES[i], v }); }
  return list.sort((p, q) => Math.abs(q.v) - Math.abs(p.v)).slice(0, n);
}

// ---------- words ----------
const WN = WORDS.length;
export function wordFor(mind, meaning, rnd) {
  let best = 0, bv = -1e9;
  for (let k = 0; k < WN; k++) { const v = mind.lex[meaning * WN + k] + rnd() * 0.04; if (v > bv) { bv = v; best = k; } }
  return best;
}
export function meaningOf(mind, word) {
  let best = -1, bv = 0.22;
  for (let m = 0; m < MEANINGS.length; m++) { const v = mind.lex[m * WN + word]; if (v > bv) { bv = v; best = m; } }
  return best;
}
// heard `word` while it was clear what was meant: make that link stronger and its rivals weaker
export function hearWord(mind, meaning, word, strength = 1) {
  const lex = mind.lex, rate = Math.min(0.6, 0.16 * mind.g.learn * strength * wits(mind.g));
  for (let k = 0; k < WN; k++) if (k !== word) lex[meaning * WN + k] *= 1 - rate * 0.5;
  for (let m = 0; m < MEANINGS.length; m++) if (m !== meaning) lex[m * WN + word] *= 1 - rate * 0.5;
  lex[meaning * WN + word] += rate * (1 - lex[meaning * WN + word]);
}
export const knownWord = (mind, m) => { let b = -1, v = 0.3; for (let k = 0; k < WN; k++) if (mind.lex[m * WN + k] > v) { v = mind.lex[m * WN + k]; b = k; } return b; };

// ---------- packing, so a whole world saves small ----------
export function pack(arr) {
  const ints = new Int16Array(arr.length);                       // a plain loop: this runs on every autosave
  for (let i = 0; i < arr.length; i++) { const v = Math.round(arr[i] * 4000); ints[i] = v > 32000 ? 32000 : v < -32000 ? -32000 : v; }
  const bytes = new Uint8Array(ints.buffer);
  let s = ''; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
  return btoa(s);
}
export function unpack(str) {
  const s = atob(str), bytes = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i);
  const ints = new Int16Array(bytes.buffer), out = new Float32Array(ints.length); for (let i = 0; i < ints.length; i++) out[i] = ints[i] / 4000;
  return out;
}
