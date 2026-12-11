// The mind of a mote. Every one carries its own small recurrent neural network, born from its parents' weights and then
// changed by what happens to it. Nothing here is scripted behaviour: the senses go in, the network answers, and rewards
// and pain rewire the connections that were just in use.
//
// Three kinds of learning in one life:
//   1. wiring    reward-modulated Hebbian learning on the sense -> action connections
//   2. tasting   a value for each berry colour, learned by eating (or by watching someone else eat)
//   3. words     what each sound means, learned by hearing it while seeing what it was about

export const SENSES = ['always', 'berry left', 'berry ahead', 'berry right', 'friend left', 'friend ahead', 'friend right',
  'hunter left', 'hunter ahead', 'hunter right', 'water left', 'water ahead', 'water right', 'hunger', 'food in reach', 'night',
  'home side', 'home ahead', '"food" side', '"food" heard', '"danger" side', '"danger" heard', 'ready for love', 'hands full',
  'your side', 'your pull'];
export const ACTS = ['turn', 'walk', 'eat', 'share', 'hit', 'speak', 'carry', 'sleep'];
export const NIN = SENSES.length, NH = 12, NOUT = ACTS.length;
export const WORDS = ['ka', 'mo', 'ri', 'tu', 'po', 'shi', 'na', 'bo'];
export const MEANINGS = ['food', 'danger', 'come', 'hello'];
export const COLORS = ['red', 'blue', 'gold', 'violet'];

const SKIP = NIN * NOUT, IH = NIN * NH, HH = NH * NH, HO = NH * NOUT;
export const NW = SKIP + IH + HH + HO;

const gauss = rnd => { let u = 0, v = 0; while (!u) u = rnd(); v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.2832 * v); };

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
  ['hunter ahead', 'hit', 1], ['always', 'hit', -2.2], ['friend ahead', 'share', 1], ['hunger', 'share', -2.5], ['always', 'share', -0.6],
  ['hunter ahead', 'speak', 2.5], ['berry ahead', 'speak', 1.3], ['friend ahead', 'speak', 0.7], ['always', 'speak', -1.2],
  ['always', 'carry', 0.2], ['hunger', 'carry', -1.4],
];

export function newGenome(rnd) {
  const w = new Float32Array(NW);
  for (let i = 0; i < SKIP; i++) w[i] = gauss(rnd) * 0.12;
  for (const [s, a, v] of INSTINCT) w[ACTS.indexOf(a) * NIN + SENSES.indexOf(s)] += v * (0.8 + rnd() * 0.4);
  for (let i = SKIP; i < NW; i++) w[i] = gauss(rnd) * (i < SKIP + IH ? 0.35 : i < SKIP + IH + HH ? 0.3 : 0.18);
  return { w, size: 0.9 + rnd() * 0.3, speed: 0.9 + rnd() * 0.2, curious: 0.2 + rnd() * 0.8, social: 0.2 + rnd() * 0.8, learn: 0.5 + rnd(),
    hue: rnd() * 360, crest: (rnd() * 5) | 0, ears: (rnd() * 3) | 0, tail: rnd() < 0.5 ? 1 : 0 };
}

export function breed(a, b, rnd) {
  const w = new Float32Array(NW);
  // inherit whole neurons from one parent or the other, so working circuits stay together
  const block = (from, n, stride, each) => { for (let k = 0; k < n; k++) { const src = rnd() < 0.5 ? a.w : b.w; for (let j = 0; j < each; j++) { const i = from + k * stride + j; w[i] = src[i]; } } };
  block(0, NOUT, NIN, NIN); block(SKIP, NH, NIN, NIN); block(SKIP + IH, NH, NH, NH); block(SKIP + IH + HH, NOUT, NH, NH);
  for (let i = 0; i < NW; i++) if (rnd() < 0.06) w[i] = Math.max(-5, Math.min(5, w[i] + gauss(rnd) * 0.28));
  const mix = k => ((rnd() < 0.5 ? a[k] : b[k]));
  const nudge = (k, lo, hi) => Math.max(lo, Math.min(hi, mix(k) + gauss(rnd) * (hi - lo) * 0.04));
  return { w, size: nudge('size', 0.7, 1.5), speed: nudge('speed', 0.7, 1.4), curious: nudge('curious', 0, 1), social: nudge('social', 0, 1), learn: nudge('learn', 0.2, 2),
    hue: (mix('hue') + gauss(rnd) * 9 + 360) % 360, crest: rnd() < 0.04 ? (rnd() * 5) | 0 : mix('crest'), ears: rnd() < 0.04 ? (rnd() * 3) | 0 : mix('ears'), tail: rnd() < 0.04 ? 1 - mix('tail') : mix('tail') };
}

export function newMind(genome, rnd) {
  const mind = {
    g: genome, w: Float32Array.from(genome.w.subarray(0, SKIP)),          // the wiring that changes during this life
    in: new Float32Array(NIN), h: new Float32Array(NH), h2: new Float32Array(NH), out: new Float32Array(NOUT), noise: new Float32Array(NOUT),
    trace: new Float32Array(SKIP), base: 0, q: new Float32Array(COLORS.length), lex: new Float32Array(MEANINGS.length * WORDS.length), lessons: 0,
  };
  for (let i = 0; i < mind.lex.length; i++) mind.lex[i] = rnd() * 0.05;
  return mind;
}

export function think(mind, rnd) {
  const { g, w, in: x, h, h2, out, noise, trace } = mind, W = g.w;
  for (let k = 0; k < NH; k++) {
    let s = 0;
    for (let i = 0; i < NIN; i++) if (x[i]) s += W[SKIP + k * NIN + i] * x[i];
    for (let j = 0; j < NH; j++) s += W[SKIP + IH + k * NH + j] * h[j];
    h2[k] = Math.tanh(s);
  }
  h.set(h2);
  for (let a = 0; a < NOUT; a++) {
    noise[a] = noise[a] * 0.9 + (rnd() - 0.5) * 0.12 * (0.4 + g.curious);       // restlessness: how new things get tried
    let s = noise[a] * (a < 2 ? 2.4 : 1.2);
    for (let i = 0; i < NIN; i++) if (x[i]) s += w[a * NIN + i] * x[i];
    for (let k = 0; k < NH; k++) s += W[SKIP + IH + HH + a * NH + k] * h[k];
    out[a] = Math.tanh(s);
    // remember which connections were just busy, and which way this action leaned
    const post = out[a];
    for (let i = 0; i < NIN; i++) { const t = a * NIN + i; trace[t] = trace[t] * 0.9 + (x[i] ? x[i] * post * 0.1 : 0); }
  }
  return out;
}

// something good or bad just happened: strengthen or weaken whatever led to it
export function reward(mind, r) {
  const { w, trace, g } = mind, surprise = r - mind.base * 0.8;       // the same old good thing teaches less each time
  mind.base += (r - mind.base) * 0.15;
  const rate = 0.09 * g.learn * surprise;
  for (let i = 0; i < SKIP; i++) if (trace[i]) { const born = g.w[i]; w[i] = Math.max(born - 1.8, Math.min(born + 1.8, w[i] + rate * trace[i] - (w[i] - born) * 0.006)); }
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
  for (let i = 0; i < NIN; i++) if (i && mind.in[i]) { const v = mind.w[a * NIN + i] * mind.in[i]; if (Math.abs(v) > 0.15) list.push({ i, name: SENSES[i], v }); }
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
  const lex = mind.lex, rate = 0.16 * mind.g.learn * strength;
  for (let k = 0; k < WN; k++) if (k !== word) lex[meaning * WN + k] *= 1 - rate * 0.5;
  for (let m = 0; m < MEANINGS.length; m++) if (m !== meaning) lex[m * WN + word] *= 1 - rate * 0.5;
  lex[meaning * WN + word] += rate * (1 - lex[meaning * WN + word]);
}
export const knownWord = (mind, m) => { let b = -1, v = 0.3; for (let k = 0; k < WN; k++) if (mind.lex[m * WN + k] > v) { v = mind.lex[m * WN + k]; b = k; } return b; };
