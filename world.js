// A small round world. Everything lives on the surface of a sphere: a position is a unit vector, a heading is a unit
// vector lying flat on the ground. No screen code here, so the whole world can be run and tested on its own.
import { NIN, NOUT, INSTINCT5, INSTINCT6, ACTS, USEI, USE_BASE, SENSES, WORDS, MEANINGS, COLORS, TRAITS, TI, NW, SKIP, IH, HH, HO, NHMAX, NSTART, has, traitList, wits, pack, unpack, newGenome, breed, newMind, think, reward, wordFor, meaningOf, hearWord } from './brain.js';
import { WORKS, FENCE, WALL_R, MAX_TOWNS, TIERS, basis, townOf, townAt, foundTown, findSite, planTowns, finishBuilding, startBuilding, wantNext, migrate, place, LOTS, lotFor, plotFits, seaGaps } from './town.js';
export { WORKS, FENCE, WALL_R, TIERS, STEP, LOTS, place, townOf, townAt, count, nextStep, firm, plotFits, seaGaps, atWar, planWar, WAR_NEAR, CLAIM, claimOf } from './town.js';

export const DAY = 150, MAXP = 210, MAXH = 7, SEA = 0;
const SIGHT = 0.16, REACH = 0.017, HEAR = 0.22;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; v[0] /= l; v[1] /= l; v[2] /= l; return v; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export function dist(a, b) {
  const x = a[0] - b[0], y = a[1] - b[1], z = a[2] - b[2];
  return Math.sqrt(x*x + y*y + z*z);
}

// ---------- terrain ----------
const hash = (x, y, z, s) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177) + Math.imul(s, 1442695041)) | 0; h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function noise(x, y, z, s) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), f = t => t * t * (3 - 2 * t), u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const L = (a, b, t) => a + (b - a) * t;
  return L(L(L(hash(xi, yi, zi, s), hash(xi + 1, yi, zi, s), u), L(hash(xi, yi + 1, zi, s), hash(xi + 1, yi + 1, zi, s), u), v),
    L(L(hash(xi, yi, zi + 1, s), hash(xi + 1, yi, zi + 1, s), u), L(hash(xi, yi + 1, zi + 1, s), hash(xi + 1, yi + 1, zi + 1, s), u), v), w);
}
export function fbm(p, s, f, oct) { let a = 0.5, sum = 0, norm_ = 0; for (let i = 0; i < oct; i++) { sum += a * noise(p[0] * f + 11, p[1] * f + 23, p[2] * f + 37, s + i); norm_ += a; a *= 0.5; f *= 2.1; } return sum / norm_; }
// above zero is land. Continents from slow noise, coasts from fast
export const height = (seed, p) => (fbm(p, seed, 1.5, 5) - 0.52) * 2.4;
export const moisture = (seed, p) => fbm(p, seed + 90, 2.3, 3);

// ---------- a world ----------
export function rng(w) { w.rs = (Math.imul(w.rs ^ (w.rs >>> 15), 2246822519) + 374761393) | 0; return ((w.rs ^ (w.rs >>> 13)) >>> 0) / 4294967296; }
const randomPoint = r => { const z = r() * 2 - 1, a = r() * 6.2832, s = Math.sqrt(1 - z * z); return [Math.cos(a) * s, z, Math.sin(a) * s]; };
export const tangent = (p, r) => { let v; do { v = [r() - 0.5, r() - 0.5, r() - 0.5]; const d = dot(v, p); v = [v[0] - p[0] * d, v[1] - p[1] * d, v[2] - p[2] * d]; } while (Math.hypot(...v) < 0.05); return norm(v); };
export const isLand = (w, p) => height(w.seed, p) > SEA;
export function nearbyLand(w, p, spread) {
  const r = () => rng(w);
  for (let k = 0; k < 60; k++) { const q = norm([p[0] + (r() - 0.5) * spread, p[1] + (r() - 0.5) * spread, p[2] + (r() - 0.5) * spread]); if (isLand(w, q)) return q; spread *= 1.03; }
  return p.slice();
}
const A = ['Ka', 'Mo', 'Ri', 'Tu', 'Po', 'Shi', 'Na', 'Bo', 'Lu', 'Fe', 'Zi', 'Ama', 'Oro', 'Ni', 'Sa', 'Ve'], B = ['ka', 'mi', 'ro', 'tu', 'pi', 'sha', 'no', 'bu', 'la', 'ni', 'zo', 'wen', 'li', 'ra'];
const babyName = (r, a, b) => a && b && r() < 0.6 ? a.name.slice(0, a.name.length > 3 ? 3 : 2) + b.name.slice(-2) : A[(r() * A.length) | 0] + B[(r() * B.length) | 0];

export function log(w, text, p, kind = 'life', id = 0) {
  const item = { t: w.t, text, p: p ? p.slice() : null, kind, id };
  w.news.push(item); if (w.news.length > 120) w.news.shift();
  if (kind === 'evo' || kind === 'kind') { w.evo.push(item); if (w.evo.length > 90) w.evo.splice(8, 1); }       // the firsts are kept for good
  return item;
}
// everyone's short record, for family trees: name, parents, generation, bodies, brain size, looks
const record = (w, m, a, b) => { const g = m.mind.g; w.fam[m.id] = [m.name, a ? a.id : 0, b ? b.id : 0, m.gen, g.traits, g.n, g.hue | 0, g.crest, g.ears, g.tail, r3(g.size)]; };

function makePerson(w, genome, p, parents) {
  const r = () => rng(w), mind = newMind(genome, r), [a, b] = parents || [];
  const m = { id: w.nextId++, name: babyName(r, a, b), p: p.slice(), h: tangent(p, r), v: 0, e: 0.7, hp: 1, age: 0, life: DAY * (3.4 + r() * 1.6), gen: a ? Math.max(a.gen, b.gen) + 1 : 1, kids: 0,
    mind, home: p.slice(), friends: new Map(), skills: new Set(), mem: [], stash: 0, recall: null, carry: null, said: null, asleep: false, parents: a ? [a.name, b.name] : null, bred: -99, act: null, actT: -9, walk: r() * 6, yours: 0, hits: 0, misses: 0, pa: a ? a.id : 0, tribe: a ? a.tribe : null, grown: !a };
  if (a) {
    // a child grows up hearing its parents, and learns their tastes and words
    for (let i = 0; i < mind.q.length; i++) mind.q[i] = (a.mind.q[i] + b.mind.q[i]) * 0.3;
    for (let i = 0; i < mind.lex.length; i++) mind.lex[i] = Math.max(a.mind.lex[i], b.mind.lex[i]) * 0.75;
    m.home = a.home.slice(); a.kids++; b.kids++;
  }
  w.people.push(m); w.byId.set(m.id, m); record(w, m, a, b);
  return m;
}
function makeHunter(w, p, from) {
  const r = () => rng(w);
  const h = { id: w.nextId++, p: p.slice(), h: tangent(p, r), v: 0, e: 0.75, age: 0, life: DAY * 4, walk: r() * 6, bred: -99,
    sp: from ? clamp(from.sp + (r() - 0.5) * 0.12, 0.7, 1.5) : 1, sight: from ? clamp(from.sight + (r() - 0.5) * 0.12, 0.7, 1.5) : 1, bold: from ? clamp(from.bold + (r() - 0.5) * 0.15, 0, 1) : 0.4 };
  w.hunters.push(h); return h;
}
// now and then a prowler comes that is bigger and bolder than the rest: it fears no fire, remembers who hurt it, and grows with every kill
function spawnAlpha(w, p0) {
  let p = p0; if (!p) { const m = w.people[(rng(w) * w.people.length) | 0]; p = nearbyLand(w, m ? m.home : [1, 0, 0], 0.6); }
  const h = makeHunter(w, p); Object.assign(h, { alpha: true, cap: 2.2, e: 2, sp: 1.15, sight: 1.35, bold: 1, life: DAY * 6, kills: 0, grudge: null });
  w.alphaAt = w.t; w.alphaSlain = w.slain || 0;
  log(w, '🐺 An alpha prowler has come. It is bigger, fire does not scare it, and it remembers who hurt it.', h.p, 'drama');
  return h;
}
// a prowler goes down. If someone near was in trouble, whoever did it has saved them
function slay(w, h, m, G, text) {
  if (h.dead) return; h.dead = true; w.slain = (w.slain || 0) + 1;
  let saved = null; around(G.people, h.p, 0.06, o => { if (o !== m && o.hp < 0.5 && (!saved || o.hp < saved.hp)) saved = o; });
  if (h.alpha) {
    around(G.people, h.p, 0.1, o => { o.e = clamp(o.e + 0.3, 0, 1); reward(o.mind, 0.5); });
    hero(w, m, null, `${m.name} brought down the alpha prowler${h.kills ? ', after it had killed ' + h.kills : ''}!`, true);
  } else if (saved && hero(w, m, saved, `${m.name} saved ${saved.name} from a prowler.`)) { /* said */ }
  else log(w, text, m.p, 'event', m.id);
}
function hero(w, m, who, text, force) {
  if (!force && (w.t - (m.heroAt ?? -99) < 20 || w.t - (w.heroAt ?? -1e9) < DAY * 0.5)) return false;      // a hero moment is rare, or it is not one
  m.heroAt = w.heroAt = w.t; m.heroic = (m.heroic || 0) + 1; reward(m.mind, 0.8);
  if (who) { who.friends.set(m.id, 1); m.friends.set(who.id, clamp((m.friends.get(who.id) || 0) + 0.5, -1, 1)); reward(who.mind, 0.6); }
  w.fx.push({ k: 'hero', p: m.p.slice(), t: w.t });
  log(w, text, m.p, 'drama', m.id); return true;
}
// two camps and one bare grove: whoever is hungry enough shoves the other off. It never kills (the loser backs off, hurt), but it is remembered
function rivalFight(w, m, G) {
  let foe = null, fd = 1e9;
  around(G.people, m.p, 0.03, (o, d) => { if (o !== m && o.tribe && o.tribe !== m.tribe && !o.asleep && o.hp > 0.3 && !(o.held > w.t) && d < fd) { foe = o; fd = d; } });
  if (!foe) return;
  let food = 0; around(G.bushes, m.p, 0.09, b => { if (!b.tree && b.n > 0) food += b.n; });
  if (food > 4) return;                                                       // plenty to go round: nothing to fight about
  const g = m.mind.g, now = w.t;
  m.act = 'hit'; m.actT = now; m.foe = foe.id; foe.foe = m.id; m.foeAt = foe.foeAt = now;
  foe.hp = Math.max(0.25, foe.hp - 0.07 * g.size * (has(g, 'spikes') ? 1.3 : 1)); foe.act = 'hurt'; foe.actT = now; foe.asleep = false; foe.cause = 'a rival camp';
  reward(foe.mind, -0.35);
  foe.friends.set(m.id, clamp((foe.friends.get(m.id) || 0) - 0.6, -1, 1)); m.friends.set(foe.id, clamp((m.friends.get(foe.id) || 0) - 0.2, -1, 1));
  w.fx.push({ k: 'clash', p: m.p.slice(), t: now });
  const key = [m.tribe, foe.tribe].sort().join('|'), f = w.feuds[key] || (w.feuds[key] = { n: 0, t: now, said: 0 });
  f.n++; f.t = now; f.p = m.p.slice();
  if (f.n === 3 || (f.n >= 12 && f.n - f.said >= 12)) { f.said = f.n; log(w, f.n === 3 ? `⚔️ ${m.tribe}’s camp and ${foe.tribe}’s camp are fighting over a grove.` : `⚔️ ${f.n} brawls now between ${m.tribe}’s camp and ${foe.tribe}’s.`, m.p, 'drama', m.id); }
}
// a fever starts in someone, then goes round whoever is close
function fall(w, o) {
  if (o.sick > w.t) return false;
  o.sick = w.t + DAY * 0.45; o.immune = 0;
  const p = w.plague || (w.plague = { t: w.t, ill: 0, dead: 0, well: 0, p: o.p.slice() }); p.ill++; return true;
}
// the stars you have marked: say so when something happens to them
function favWatch(w, G) {
  for (const m of w.people) {
    if (!m.fav) continue;
    const al = m.al || (m.al = {}), say = (k, text) => { if (w.t - (al[k] ?? -1e9) < DAY * 0.5) return; al[k] = w.t; log(w, `★ ${m.name} ${text}`, m.p, 'fav', m.id); };
    let hunted = null; around(G.hunters, m.p, 0.07, h => { if (!hunted || h.alpha) hunted = h; });
    if (hunted) say('hunt', hunted.alpha ? 'is being hunted by the alpha prowler!' : 'is being hunted by a prowler!');
    if (m.hp < 0.3) say('hurt', 'is badly hurt.');
    if (m.e < 0.08 && !m.asleep) say('hungry', 'is starving.');
    if (m.sick > w.t) say('sick', 'has come down with the fever.');
    if (m.age > m.life - DAY * 0.4) say('old', 'is very old now.');
  }
}
// a comet lands: a crater, the hurt, and everyone nearby wide awake and thinking
function impact(w, p) {
  let hurt = 0, near = null, nd = 1e9;
  w.bushes = w.bushes.filter(b => dist(b.p, p) > 0.05);
  for (const b of w.bushes) if (!b.tree && dist(b.p, p) < 0.25) { b.n = 3; b.t = 0; }
  for (const h of w.hunters) if (dist(h.p, p) < 0.12) { if (h.alpha) h.e -= 1; else h.dead = true; }
  for (const o of w.people) {
    const d = dist(o.p, p); if (d < nd) { nd = d; near = o; }
    if (d < 0.035) { o.hp -= 0.95; o.cause = 'a comet'; hurt++; }
    else if (d < 0.07) { o.hp -= 0.3; o.cause = 'a comet'; o.act = 'hurt'; o.actT = w.t; hurt++; }
    if (d < 0.3) { o.spark = w.t + 90; o.heard = { m: 1, p: p.slice(), t: w.t }; o.asleep = false; }
  }
  w.fx.push({ k: 'boom', p: p.slice(), t: w.t });
  log(w, `☄️ A comet hit the ground${hurt ? ` and ${hurt} ${hurt === 1 ? 'was' : 'were'} hurt` : ''}. Everyone nearby is wide awake and thinking.`, p, 'drama', near && nd < 0.3 ? near.id : 0);
}
export function addBush(w, p, color, tree = false) { if (w.bushes.length < 900) w.bushes.push({ p: p.slice(), c: color, n: tree ? 0 : 3, t: 0, tree, size: 0.8 + rng(w) * 0.5 }); }

export function createWorld(seed = (Math.random() * 1e9) | 0) {
  const w = { seed, rs: seed | 1, towns: [], townId: 0, boats: [], rub: {}, truce: {}, works: [], workAt: {}, t: 0, nextId: 1, people: [], hunters: [], bushes: [], huts: [], fires: [], drops: [], news: [], byId: new Map(), born: 0, died: 0, tick: 0, firsts: {}, you: null, voices: [], fx: [], stones: [], lanterns: [], fam: {}, hist: [], kinds: {}, evo: [], maxN: 13, season: 0, talk: {}, talkAt: 0, feuds: {}, slain: 0, works: [], rocks: [], finds: [], workAt: {}, findAt: 0 };
  const r = () => rng(w);
  // which berries are good here is different on every planet, and nobody is born knowing
  const order = [0, 1, 2, 3].sort(() => r() - 0.5);
  // the two smallest heads go to two of the ideas that come up in everyday life, the rest are dealt out at random
  const shuf = a => { for (let k = a.length - 1; k > 0; k--) { const j = (r() * (k + 1)) | 0; [a[k], a[j]] = [a[j], a[k]]; } return a; };
  const easy = shuf(['spear', 'basket', 'medicine', 'stones']), rest = shuf([...IDEAS.map(i => i.key).filter(k => k !== easy[0] && k !== easy[1])]), sizes = IDEAS.map(i => i.need).sort((a, b) => a - b);
  w.need = { [easy[0]]: sizes[0], [easy[1]]: sizes[1] }; rest.forEach((k, i) => (w.need[k] = sizes[i + 2]));
  w.berry = [0, 0, 0, 0]; w.berry[order[0]] = 1; w.berry[order[1]] = 0.7; w.berry[order[2]] = 0.8; w.berry[order[3]] = -1;
  // groves: patches of one colour, with trees mixed in
  for (let g = 0, tries = 0; g < 62 && tries < 900; tries++) {
    const c = randomPoint(r); if (height(w.seed, c) < 0.03 || Math.abs(c[1]) > 0.86) continue;
    const color = g % 4; g++;
    for (let k = 0; k < 9; k++) addBush(w, nearbyLand(w, c, 0.14), color, k > 6);
  }
  // out in the shallows grows food that only swimmers can get to
  for (let g = 0, tries = 0; g < 40 && tries < 2000; tries++) {
    const c = randomPoint(r), h = height(w.seed, c); if (h > -0.04 || h < -0.3 || Math.abs(c[1]) > 0.8) continue;
    const color = g % 4; g++;
    for (let k = 0; k < 6; k++) { const q = norm([c[0] + (r() - 0.5) * 0.09, c[1] + (r() - 0.5) * 0.09, c[2] + (r() - 0.5) * 0.09]); if (height(w.seed, q) < -0.03 && w.bushes.length < 900) { addBush(w, q, color); w.bushes.at(-1).sea = true; } }
  }
  // three far-apart bands of first people: left alone, they grow different words
  const camps = [];
  for (let tries = 0; camps.length < 3 && tries < 4000; tries++) {
    const c = randomPoint(r), h = height(w.seed, c); if (h < 0.03 || h > 0.24 || Math.abs(c[1]) > 0.55 || (tries < 2500 && moisture(w.seed, c) < 0.47) || camps.some(o => dist(o, c) < (tries < 3200 ? 1.1 : 0.6))) continue;
    camps.push(c);
  }
  while (camps.length < 3) camps.push(nearbyLand(w, [1, 0, 0], 1));
  w.t = ((Math.atan2(camps[0][2], camps[0][0]) - 0.6) / 6.2832 * DAY + DAY * 2) % DAY;      // you arrive on a bright morning
  for (const c of camps.slice()) {
    for (let k = 0; k < 9; k++) addBush(w, nearbyLand(w, c, 0.2), (r() * 4) | 0);
    const hue = r() * 360; let first = null;
    for (let k = 0; k < 18; k++) {
      const g = newGenome(r); g.hue = (hue + (r() - 0.5) * 40 + 360) % 360;
      if (!k) g.n = 12;                                                  // every band has one who is a bit sharper
      const m = makePerson(w, g, nearbyLand(w, c, 0.08)); m.age = r() * DAY; m.home = c.slice(); m.tribe = first ? first.name : m.name; first = first || m;
    }
    const town = foundTown(w, first.name, c, 0, hue); town.n = 18; camps[camps.indexOf(c)] = town.p.slice();
    w.fires.push({ p: town.p.slice(), tribe: town.tribe, t: 1e12, town: town.id });
    for (let i = 0; i < 2; i++) { const at = lotFor(w, town, 'home'); if (at) w.huts.push({ p: at.p, tribe: town.tribe, hue: town.hue, t: 0, town: town.id, lot: at.lot }); }
  }
  for (let k = 0; k < 3; k++) { let p; do p = randomPoint(r); while (!isLand(w, p) || camps.some(o => dist(o, p) < 0.5)); makeHunter(w, p); }
  w.camps = camps; w.rocks = seedRocks(w); w.finds = seedFinds(w); w.season = w.t + DAY * 5; census(w);
  log(w, 'The first people wake up, blink at the light, and go looking for breakfast.', camps[0], 'first');
  rebuildSolids(w);
  return w;
}

// ---------- things to do: stone to fetch, strange things to find, and works for a camp to build ----------
export const FINDS = [
  { key: 'shell', name: 'a pearly shell', icon: '🐚', hue: 190 }, { key: 'crystal', name: 'a glowing crystal', icon: '💎', hue: 285 },
  { key: 'bone', name: 'an enormous old bone', icon: '🦴', hue: 45 }, { key: 'feather', name: 'a feather of every colour', icon: '🪶', hue: 140 },
  { key: 'fossil', name: 'a stone with a spiral in it', icon: '🌀', hue: 215 }, { key: 'amber', name: 'a piece of golden amber', icon: '🟠', hue: 32 },
];
const localRng = seed => { let s = seed | 1; return () => { s = (Math.imul(s ^ (s >>> 15), 2246822519) + 374761393) | 0; return ((s ^ (s >>> 13)) >>> 0) / 4294967296; }; };
// ---------- what you cannot walk through: town walls with four gates, and the buildings themselves ----------
const TAU2 = Math.PI * 2, GATES = [0, TAU2 / 4, TAU2 / 2, TAU2 * 3 / 4];
const angDiff = (a, b) => { const d = Math.abs(a - b) % TAU2; return d > Math.PI ? TAU2 - d : d; };
// how much ground each thing takes up: half its width, and half how far back it goes from its front step
const FOOT = { hall: [0.0155, 0.0048], store: [0.01, 0.0045], market: [0.0132, 0.0034], well: [0.0058, 0.003], tower: [0.0055, 0.0036], monument: [0.006, 0.0032], pump: [0.0072, 0.003] };
const HOUSE = [0.0072, 0.0037];
// where the stretches of a town wall stand (in order, with the gates left open)
export function fencePosts(o, w) {
  const f = FENCE[o.kind]; if (!f) return [];
  const [e1, e2] = basis(o.p), out = [], wet = w && seaGaps(w, o);
  for (let i = 0; i < f.n; i++) { const a = i / f.n * TAU2; if ((wet && wet[i]) || GATES.some(g => angDiff(a, g) < f.gate)) continue; out.push({ a, p: norm([0, 1, 2].map(k => o.p[k] + (e1[k] * Math.cos(a) + e2[k] * Math.sin(a)) * f.r)) }); }
  return out;
}
const ringPoint = (o, a) => norm([o.p[0] + (o.e1[0] * Math.cos(a) + o.e2[0] * Math.sin(a)) * o.r, o.p[1] + (o.e1[1] * Math.cos(a) + o.e2[1] * Math.sin(a)) * o.r, o.p[2] + (o.e1[2] * Math.cos(a) + o.e2[2] * Math.sin(a)) * o.r]);
// what a person sees of the fences about them: the nearest bit of fence, and where the gate is
function seeFences(w, m, x) {
  if (!w.solids || !w.solids.length) return;
  for (const o of w.solids) {
    const d = dist(o.p, m.p); if (d > o.r + 0.06) continue;
    const v = [m.p[0] - o.p[0], m.p[1] - o.p[1], m.p[2] - o.p[2]], a = (Math.atan2(dot(v, o.e2), dot(v, o.e1)) + TAU2) % TAU2, near = clamp(1 - Math.abs(d - o.r) / 0.05, 0, 1);
    const gate = GATES.reduce((best, g) => (angDiff(a, g) < angDiff(a, best) ? g : best), 0);
    if (angDiff(a, gate) >= o.gate) sector(x, 39, m, ringPoint(o, a), near);
    sector(x, 42, m, ringPoint(o, gate), near * 0.9);
  }
}
export function rebuildSolids(w) {
  w.solids = []; w.walls = []; w.totems = []; w.pumps = []; w.wells = []; w.granary = new Map();
  const things = [];
  const block = (p, [hw, hd]) => { const [e, n] = basis(p); things.push({ p: norm([0, 1, 2].map(i => p[i] + n[i] * hd)), e, n, hw, hd }); };
  const post = (p, disc) => things.push({ p, disc });
  for (const o of w.works) {
    if (!o.done || o.damaged) continue;
    if (o.kind === 'wall') { const [e1, e2] = basis(o.p); w.solids.push({ p: o.p, e1, e2, r: FENCE.wall.r, gate: FENCE.wall.gate, wet: seaGaps(w, o) }); w.walls.push(o); continue; }
    if (FOOT[o.kind]) block(o.p, FOOT[o.kind]);
    if (o.kind === 'tower') w.walls.push(o);
    else if (o.kind === 'hall' || o.kind === 'monument') w.totems.push(o);
    else if (o.kind === 'pump') w.pumps.push(o);
    else if (o.kind === 'well') w.wells.push(o);
    else if (o.kind === 'store') { const town = w.towns.find(t => t.id === o.town); if (town) w.granary.set(town.tribe, { town, p: o.p }); }
  }
  for (const h of w.huts) block(h.p, HOUSE);
  for (const f of w.fires) if (f.town) post(f.p, 0.0045);
  for (const r of w.rocks) if (r.n > 0) post(r.p, 0.0038);
  for (const b of w.bushes) if (!b.sea && !b.garden) post(b.p, b.tree ? 0.0038 : 0.0028);
  for (const o of w.stones) { const [e, n] = basis(o.p); for (let k = 0; k < o.n; k++) { const a = k / 8 * TAU2 + 0.4; post(norm([0, 1, 2].map(i => o.p[i] + e[i] * Math.cos(a) * 0.019 - n[i] * Math.sin(a) * 0.011)), 0.0032); } }
  // filed under every small cell it can reach into, so a step only has to look in one
  w.blocks = new Map();
  for (const o of things) {
    const lo = i => cell(o.p[i] - 0.017), hi = i => cell(o.p[i] + 0.017);
    for (let x = lo(0); x <= hi(0); x++) for (let y = lo(1); y <= hi(1); y++) for (let z = lo(2); z <= hi(2); z++) { const k = x + 128 * (y + 128 * z), list = w.blocks.get(k); if (list) list.push(o); else w.blocks.set(k, [o]); }
  }
}
const cell = v => ((v + 1.05) * 40) | 0;
// pushed back out of whatever they walked into, and eased round the side of it rather than stuck against it
function pushOut(o, p0, q) {
  const dx = q[0] - o.p[0], dy = q[1] - o.p[1], dz = q[2] - o.p[2];
  if (o.disc) {
    const d = Math.hypot(dx, dy, dz); if (d >= o.disc) return q;
    const k = o.disc / (d || 1e-6), side = cross(o.p, [dx, dy, dz]);
    return norm([o.p[0] + dx * k + side[0] * 0.08, o.p[1] + dy * k + side[1] * 0.08, o.p[2] + dz * k + side[2] * 0.08]);
  }
  let x = dx * o.e[0] + dy * o.e[1] + dz * o.e[2], y = dx * o.n[0] + dy * o.n[1] + dz * o.n[2];
  if (Math.abs(x) >= o.hw || Math.abs(y) >= o.hd) return q;
  const x0 = dot(p0, o.e) - dot(o.p, o.e), y0 = dot(p0, o.n) - dot(o.p, o.n);
  if (Math.abs(y0) >= o.hd) { y = Math.sign(y0) * o.hd; x += x >= 0 ? 0.0005 : -0.0005; }           // came at the front or back: ease toward the nearer corner
  else if (Math.abs(x0) >= o.hw) x = Math.sign(x0) * o.hw;
  else if (o.hw - Math.abs(x) < o.hd - Math.abs(y)) x = (x >= 0 ? 1 : -1) * o.hw; else y = (y >= 0 ? 1 : -1) * o.hd;      // it went up around them
  return norm([0, 1, 2].map(i => o.p[i] + o.e[i] * x + o.n[i] * y));
}
// somebody tried to step from p0 to q: a town wall stops them (slide along it) unless they come through a gate, and solid things are solid
export function stopAt(w, p0, q) {
  for (const o of w.solids || []) {
    const c = o.p; if (Math.abs(q[0] - c[0]) > 0.13 || Math.abs(q[1] - c[1]) > 0.13 || Math.abs(q[2] - c[2]) > 0.13) continue;
    const d1 = Math.hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2]);
    const d0 = Math.hypot(p0[0] - c[0], p0[1] - c[1], p0[2] - c[2]), edge = 0.0016;
    if (Math.abs(d1 - o.r) > edge && (d0 - o.r) * (d1 - o.r) > 0) continue;               // not at the wall
    const v = [q[0] - c[0], q[1] - c[1], q[2] - c[2]], a = Math.atan2(dot(v, o.e2), dot(v, o.e1));
    if (GATES.some(g => angDiff((a + TAU2) % TAU2, g) < o.gate)) continue;                   // one of the gates
    if (o.wet[Math.round((a + TAU2) / TAU2 * o.wet.length) % o.wet.length]) continue;           // the wall stops at the shore
    const rt = d0 > o.r ? o.r + edge : o.r - edge, cs = Math.cos(a) * rt, sn = Math.sin(a) * rt;
    q = norm([c[0] + o.e1[0] * cs + o.e2[0] * sn, c[1] + o.e1[1] * cs + o.e2[1] * sn, c[2] + o.e1[2] * cs + o.e2[2] * sn]);
  }
  const near = w.blocks && w.blocks.get(cell(q[0]) + 128 * (cell(q[1]) + 128 * cell(q[2])));
  if (near) for (const o of near) q = pushOut(o, p0, q);
  return q;
}

function seedRocks(w) {
  const R = localRng(w.seed ^ 0x51ed), out = [];
  for (let tries = 0; out.length < 110 && tries < 4000; tries++) { const p = randomPoint(R); if (height(w.seed, p) > 0.02 && Math.abs(p[1]) < 0.92) out.push({ p, n: 3, t: 0 }); }
  for (const c of w.camps || []) for (let k = 0, tries = 0; k < 4 && tries < 60; tries++) { const p = norm([c[0] + (R() - 0.5) * 0.4, c[1] + (R() - 0.5) * 0.4, c[2] + (R() - 0.5) * 0.4]); if (height(w.seed, p) > 0.02) { out.push({ p, n: 3, t: 0 }); k++; } }
  return out;
}
function seedFinds(w) {
  const R = localRng(w.seed ^ 0xf1d5), out = [];
  for (let tries = 0; out.length < 40 && tries < 4000; tries++) { const p = randomPoint(R); if (height(w.seed, p) > 0.02 && Math.abs(p[1]) < 0.9 && !(w.camps || []).some(c => dist(c, p) < 0.18)) out.push({ p, kind: out.length % FINDS.length }); }
  return out;
}
// walking into one of them is all it takes. It is worth remembering, and sometimes it sets off an idea
function collectFind(w, m, f) {
  f.gone = true; w.foundN = (w.foundN || 0) + 1; m.findT = w.t; m.foundAt = w.t; m.finds = (m.finds || 0) + 1; m.busyT = w.t; reward(m.mind, 1.5);
  const k = FINDS[f.kind]; (m.keep || (m.keep = [])).push(f.kind); if (m.keep.length > 5) m.keep.shift();
  if (m.mind.g.n >= 5 && rng(w) < 0.4) m.glimmer = w.t + 60;
  w.fx.push({ k: 'idea', p: f.p.slice(), t: w.t });
  const key = 'find:' + f.kind; if (!w.firsts[key]) { w.firsts[key] = w.t; log(w, `${k.icon} ${m.name} found ${k.name}. Nobody here had seen one.`, f.p, 'first', 0); }
}
// where this person's work wants them: carrying something the camp's site needs, go to the site; hands empty, go and fetch what it is short of
function findGoal(w, m, G) {
  const mat = m.carry ? (m.carry.wood ? 'wood' : m.carry.stone ? 'stone' : null) : null;
  if (m.carry && !mat) return null;
  let best = null, bd = 0.8;
  for (const o of w.works) {
    if (o.done || o.tribe !== m.tribe) continue;
    const d = dist(o.p, m.p); if (d > bd) continue;
    if (mat ? o.have[mat] >= o.need[mat] : o.have.wood >= o.need.wood && o.have.stone >= o.need.stone) continue;
    best = o; bd = d;
  }
  if (!best && mat && w.works.some(o => !o.done && o.tribe === m.tribe && dist(o.p, m.p) <= 0.8)) {
    // Somebody else filled this quota. Free both hands for the missing material.
    if (mat === 'stone') {
      const source = w.rocks.find(r => r.n < 3 && dist(r.p, m.carry.source || m.src?.stone || m.p) < 0.002);
      if (source) source.n++;
    }
    m.carry = null;
    return findGoal(w, m, G);
  }
  if (!best) return null;
  if (mat) return { p: best.p, work: best, mat, carry: true };
  const wood = best.need.wood - best.have.wood;
  const stone = best.need.stone - best.have.stone;
  const mem = m.src || (m.src = {});
  for (const want of wood >= stone ? ['wood', 'stone'] : ['stone', 'wood']) {
    if (best.have[want] >= best.need[want]) continue;
    let src = null, nearest = 0.32;
    around(want === 'wood' ? G.bushes : G.rocks, m.p, nearest, (o, d) => {
      if (d < nearest && (want === 'wood' ? o.tree : o.n > 0)) {
        src = o;
        nearest = d;
      }
    });
    if (src) mem[want] = src.p;
    else if (mem[want] && dist(mem[want], m.p) < 0.03) delete mem[want];
    if (mem[want] && dist(mem[want], m.p) < 0.8) {
      return { p: mem[want], work: best, mat: want, carry: false, src };
    }
  }
  return null;
}
function deposit(w, m, o) {
  const mat = m.carry.wood ? 'wood' : 'stone'; if (o.have[mat] >= o.need[mat]) return;
  o.have[mat] = Math.min(o.need[mat], o.have[mat] + (m.skills.has('hut') ? 2 : 1)); m.carry = null;      // a practised builder makes a load go twice as far
  m.act = 'build'; m.actT = w.t; m.busyT = w.t; m.built = (m.built || 0) + 1; reward(m.mind, 0.9);
  if (!o.by.includes(m.id)) { o.by.push(m.id); if (o.by.length > 14) o.by.shift(); }
  if (o.have.wood >= o.need.wood && o.have.stone >= o.need.stone) finishWork(w, o, m);
}
function finishWork(w, o, m) {
  o.done = true; o.t = w.t; const by = o.by.map(id => w.byId.get(id)).filter(Boolean), mended = !!o.built;
  for (const b of by) { reward(b.mind, mended ? 0.4 : 0.8); b.act = 'happy'; b.actT = w.t; if (!mended) for (const c of by) if (c !== b) b.friends.set(c.id, clamp((b.friends.get(c.id) || 0) + 0.15, -1, 1)); }
  w.fx.push({ k: 'idea', p: o.p.slice(), t: w.t });
  if (mended) { o.damaged = false; rebuildSolids(w); return; }
  o.built = true; w.fx.push({ k: 'lift', p: o.p.slice(), t: w.t });
  finishBuilding(w, o, m);
  rebuildSolids(w);
}
// every few seconds: each town takes stock, and the weather gets at the walls
function planWorks(w) {
  for (const o of w.works) if (o.done && o.kind === 'wall' && (o.wear = (o.wear || 0) + 5) > DAY * 5) { o.wear = 0; o.have.wood = Math.max(0, o.have.wood - 2); o.done = false; o.damaged = true; }
  planTowns(w);
  rebuildSolids(w);
}

// ---------- looking around ----------
const KEY = (p, n = 12) => ((p[0] * n + n) | 0) + 32 * (((p[1] * n + n) | 0) + 32 * ((p[2] * n + n) | 0));
function grid(list) {
  const g = new Map();
  for (const o of list) { const k = KEY(o.p); let c = g.get(k); if (!c) g.set(k, c = []); c.push(o); }
  return g;
}
function around(g, p, rad, fn) {
  if (!g.size) return;
  const lo = i => Math.max(0, Math.floor((p[i] - rad) * 12 + 12));
  const hi = i => Math.min(24, Math.floor((p[i] + rad) * 12 + 12));
  const x1 = hi(0), y0 = lo(1), y1 = hi(1), z0 = lo(2), z1 = hi(2), r2 = rad * rad, px = p[0], py = p[1], pz = p[2];
  for (let x = lo(0); x <= x1; x++) {
    for (let y = y0; y <= y1; y++) {
      const base = x + 32 * y;
      for (let z = z0; z <= z1; z++) {
        const cell = g.get(base + 1024 * z);
        if (!cell) continue;
        for (const o of cell) {
          const q = o.p, dx = q[0] - px, dy = q[1] - py, dz = q[2] - pz, d2 = dx * dx + dy * dy + dz * dz;
          if (d2 < r2) fn(o, Math.sqrt(d2));
        }
      }
    }
  }
}
// where something is from where you stand: forward and leftward parts
export function bearing(m, q) {
  const l = cross(m.p, m.h), v = [q[0] - m.p[0], q[1] - m.p[1], q[2] - m.p[2]], f = dot(v, m.h), s = dot(v, l), n = Math.hypot(f, s) || 1;
  return [f / n, s / n];
}
// left, ahead, right
function sector(x, at, m, q, strength) {
  const [f, s] = bearing(m, q);
  if (f > 0.8) x[at + 1] = Math.max(x[at + 1], strength);
  else { const k = s > 0 ? 0 : 2, behind = f < -0.5 ? 0.7 : 1; x[at + k] = Math.max(x[at + k], strength * behind); }
}
export function turn(m, a) {
  const l = cross(m.p, m.h), c = Math.cos(a), s = Math.sin(a);
  m.h = [m.h[0] * c + l[0] * s, m.h[1] * c + l[1] * s, m.h[2] * c + l[2] * s];
}
function move(w, m, d, swims) {
  const q = stopAt(w, m.p, norm([m.p[0] + m.h[0] * d, m.p[1] + m.h[1] * d, m.p[2] + m.h[2] * d])), h = height(w.seed, q);
  if (h <= SEA - 0.02 && !swims && !m.wet) { turn(m, (m.id & 1 ? 1 : -1) * 1.6); return false; }
  m.alt = h; m.wet = h <= SEA - 0.004;
  m.p = q; const k = dot(m.h, q); m.h = norm([m.h[0] - q[0] * k, m.h[1] - q[1] * k, m.h[2] - q[2] * k]);
  return true;
}
// how light it is somewhere: the sun reaches well round the back of the world, so nights are short (about a fifth of a day)
export const lightAt = (p, sun) => (p[0] * sun[0] + p[2] * sun[2]) / (Math.hypot(p[0], p[2]) * Math.hypot(sun[0], sun[2]) + 1e-6) * 0.95 + 0.75;
export const light = (w, p) => lightAt(p, sunDir(w));
export const sunDir = w => { const a = w.t / DAY * 6.2832; return [Math.cos(a), 0.25, Math.sin(a)].map(v => v / 1.0308); };

// ---------- speaking ----------
function speak(w, m, meaning, G) {
  const r = () => rng(w), word = wordFor(m.mind, meaning, r);
  m.said = { word, t: w.t, meaning };
  w.voices.push({ id: m.id, word, meaning, p: m.p.slice(), t: w.t });
  around(G.people, m.p, HEAR, o => {
    if (o === m || o.asleep) return;
    // a listener who can see what this is about picks the word up
    const sees = meaning === 1 ? o.mind.in[7] || o.mind.in[8] || o.mind.in[9] : meaning === 0 ? o.mind.in[1] || o.mind.in[2] || o.mind.in[3] : dist(o.p, m.p) < 0.07;
    if (sees) hearWord(o.mind, meaning, word, 0.8);
    const knows = meaningOf(o.mind, word);
    if (knows >= 0) o.heard = { m: knows, p: m.p.slice(), t: w.t };
  });
  m.mind.lex[meaning * WORDS.length + word] += 0.02 * (1 - m.mind.lex[meaning * WORDS.length + word]);
}
// you speak to them in their own words
export function youSay(w, word, p) {
  w.voices.push({ id: 0, word, p: p.slice(), t: w.t });
  let understood = 0, heard = 0;
  for (const o of w.people) {
    if (dist(o.p, p) > HEAR * 1.3) continue;
    heard++; o.asleep = false; o.rouse = w.t + 4;
    const knows = meaningOf(o.mind, word);
    if (knows >= 0) { o.heard = { m: knows, p: p.slice(), t: w.t }; understood++; }
    o.youSaid = { word, t: w.t };
  }
  w.you = { p: p.slice(), t: w.t };
  return { heard, understood };
}
// pairing what you said with what you did next is how they learn your meaning
function teach(w, o, meaning) { if (o.youSaid && w.t - o.youSaid.t < 8) { hearWord(o.mind, meaning, o.youSaid.word, 2); return true; } return false; }

export function youFeed(w, p) {
  const best = w.berry.indexOf(Math.max(...w.berry));
  for (let k = 0; k < 5; k++) w.drops.push({ p: nearbyLand(w, p, 0.035), c: best, t: w.t, yours: true });
  w.you = { p: p.slice(), t: w.t };
  let taught = 0;
  for (const o of w.people) if (dist(o.p, p) < SIGHT) { if (teach(w, o, 0)) taught++; o.yours = clamp(o.yours + 0.12, -1, 1); }
  return taught;
}
// pick someone up and set them down somewhere else: they bring their words and ideas with them
export function youCarry(w, m, p) {
  unboard(w, m);
  m.cs = null;
  if (!isLand(w, p) && !has(m.mind.g, 'swim') && !m.skills.has('raft')) return false;
  m.raft = !isLand(w, p) && !has(m.mind.g, 'swim');
  w.fx.push({ k: 'lift', p: m.p.slice(), t: w.t }, { k: 'lift', p: p.slice(), t: w.t });
  m.p = p.slice(); m.h = tangent(p, () => rng(w)); m.v = 0; m.alt = height(w.seed, p); m.wet = m.alt <= SEA - 0.004; m.asleep = false; m.heard = null;
  return true;
}
export function youPet(w, m) { reward(m.mind, 1.4); m.yours = clamp(m.yours + 0.35, -1, 1); m.act = 'happy'; m.actT = w.t; m.asleep = false; teach(w, m, 2); }
export function youScold(w, m) {
  reward(m.mind, -1.6); m.yours = clamp(m.yours - 0.45, -1, 1); m.act = 'hurt'; m.actT = w.t; m.asleep = false; teach(w, m, 1);
  w.you = { p: m.p.slice(), t: w.t };
}
export function youStrike(w, p) {
  w.fx.push({ k: 'bolt', p: p.slice(), t: w.t });
  for (const h of w.hunters) if (dist(h.p, p) < 0.05) { if (h.alpha) h.e -= 0.7; else h.dead = true; }
  for (const o of w.people) { const d = dist(o.p, p); if (d < 0.035) { o.hp -= 1.2; o.cause = 'lightning'; } else if (d < SIGHT) { o.heard = { m: 1, p: p.slice(), t: w.t }; teach(w, o, 1); } }
}

// shaking things up: set them a problem and watch who solves it
export function youSendPrey(w, p) {
  let n = 0; for (let k = 0; k < 2 && w.hunters.length < 12; k++) { makeHunter(w, nearbyLand(w, p, 0.28)); n++; }
  return n;
}
export function youTurnLand(w) { seasonTurns(w); }
// weather: rain fills the bushes and makes them grow back fast for a while, drought strips them and keeps them bare
export function youRain(w, p) {
  let n = 0; for (const b of w.bushes) if (!b.tree && dist(b.p, p) < 0.3) { b.n = 3; b.t = 0; n++; }
  w.wet = { p: p.slice(), until: w.t + DAY * 0.8 }; if (w.dry && dist(w.dry.p, p) < 0.35) w.dry = null;
  w.fx.push({ k: 'rain', p: p.slice(), t: w.t }); return n;
}
function irrigates(w, bush) {
  return !bush.sea && w.pumps?.some(o => dist(o.p, bush.p) < 0.16);
}

export function youDrought(w, p) {
  let n = 0; for (const b of w.bushes) if (!b.tree && dist(b.p, p) < 0.3 && !irrigates(w, b)) { b.n = 0; b.t = 0; n++; }
  w.dry = { p: p.slice(), until: w.t + DAY * 0.8 }; if (w.wet && dist(w.wet.p, p) < 0.35) w.wet = null;
  w.fx.push({ k: 'dry', p: p.slice(), t: w.t }); return n;
}
// storm: a few seconds of lightning all round, never on anybody, and the bushes fill. Comet: it lands in a couple of seconds. Plague: a few fall ill and it spreads.
export function youStorm(w, p) { const n = youRain(w, p); w.storm = { p: p.slice(), until: w.t + 9, next: w.t + 0.3 }; return n; }
export function youComet(w, p) { (w.pending || (w.pending = [])).push({ k: 'comet', p: p.slice(), at: w.t + 2.4 }); w.fx.push({ k: 'comet', p: p.slice(), t: w.t }); }
export function youPlague(w, p) {
  const near = w.people.filter(o => dist(o.p, p) < 0.2).sort((a, b) => dist(a.p, p) - dist(b.p, p)).slice(0, 3); let n = 0;
  for (const o of near) if (!(o.immune > w.t) && fall(w, o)) n++;
  if (n) w.fx.push({ k: 'plague', p: p.slice(), t: w.t });
  return n;
}
// you can start a camp on a project, and scatter strange things for them to find
export function youPlan(w, p) {
  const town = w.towns.filter(t => t.n > 0 && dist(t.p, p) < 0.6).sort((a, b) => dist(a.p, p) - dist(b.p, p))[0];
  if (!town) return null;
  const busy = w.works.find(o => o.town === town.id && !o.done); if (busy) return { work: busy, already: true };
  const work = startBuilding(w, town, wantNext(w, town), 'You asked.'); if (!work) return null;
  log(w, `${WORKS[work.kind].icon} You asked, and ${town.tribe}’s people are building a ${WORKS[work.kind].name}.`, work.p, 'event', 0);
  return { work, already: false };
}
export function youScatter(w, p) {
  let n = 0; for (let k = 0; k < 6; k++) { const q = nearbyLand(w, p, 0.5); w.finds.push({ p: q, kind: (rng(w) * FINDS.length) | 0 }); n++; }
  w.you = { p: p.slice(), t: w.t }; return n;
}
export function youSendAlpha(w, p) { if (w.hunters.some(h => h.alpha)) return false; spawnAlpha(w, nearbyLand(w, p, 0.35)); return true; }
// held in the hand: follows a finger, no fuss. false if they cannot be put there
export function youDrag(w, m, p) {
  unboard(w, m);
  m.cs = null;
  if (!isLand(w, p) && !has(m.mind.g, 'swim') && !m.skills.has('raft')) return false;
  m.raft = !isLand(w, p) && !has(m.mind.g, 'swim');
  m.p = p.slice(); m.v = 0; m.held = w.t + 0.6; m.asleep = false; m.heard = null; m.alt = height(w.seed, p); m.wet = m.alt <= SEA - 0.004;
  return true;
}
export function youGrove(w, p) {
  const best = w.berry.indexOf(Math.max(...w.berry)); const before = w.bushes.length;
  for (let k = 0; k < 9; k++) addBush(w, nearbyLand(w, p, 0.11), best, k > 7);
  return w.bushes.length - before;
}
// say a word, then show what it was about: danger is a bolt near them, never on them
export function youWarn(w, p) {
  const u = norm(cross(p, Math.abs(p[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), v = cross(p, u);
  let q = null;
  for (let k = 0; k < 8 && !q; k++) { const a = k * 0.785, c = norm([p[0] + (u[0] * Math.cos(a) + v[0] * Math.sin(a)) * 0.075, p[1] + (u[1] * Math.cos(a) + v[1] * Math.sin(a)) * 0.075, p[2] + (u[2] * Math.cos(a) + v[2] * Math.sin(a)) * 0.075]); if (!w.people.some(o => dist(o.p, c) < 0.045)) q = c; }
  let n = 0; for (const o of w.people) if (dist(o.p, p) < SIGHT && o.youSaid && w.t - o.youSaid.t < 8) n++;
  if (q) youStrike(w, q);
  return n;
}
export function youCall(w, p) {
  let n = 0;
  for (const o of w.people) if (dist(o.p, p) < HEAR * 1.3 && o.youSaid && w.t - o.youSaid.t < 8) { teach(w, o, 2); o.heard = { m: 2, p: p.slice(), t: w.t }; o.asleep = false; o.rouse = w.t + 4; n++; }
  w.you = { p: p.slice(), t: w.t };
  return n;
}
// dropping in new life. 'new': a few strangers with fresh minds. 'wild': one odd one with a big random brain and random bodies.
// 'super': a copy of the best mind in the world with a huge head, every body gift, a long life and every idea it can hold
export const DROP_ROOM = 40;
export function youDrop(w, p, kind) {
  if (w.people.length >= MAXP + DROP_ROOM) return { made: [], full: true };
  const r = () => rng(w), made = [], here = () => nearbyLand(w, p, 0.05), firstsBefore = new Set(Object.keys(w.firsts)), items = [];
  const arrive = (g, life = 1) => {
    const m = makePerson(w, g, here()); m.age = DAY * (0.8 + r() * 0.3); m.life *= life; m.e = 1; m.asleep = false; m.act = 'idea'; m.actT = w.t; m.dropped = kind; m.tribe = m.name;
    w.fx.push({ k: 'lift', p: m.p.slice(), t: w.t }, { k: 'idea', p: m.p.slice(), t: w.t }); made.push(m); return m;
  };
  if (kind === 'new') {
    for (let k = 0; k < 3; k++) arrive(newGenome(r));
    for (const m of made) m.tribe = made[0].name;
  } else if (kind === 'wild') {
    const g = newGenome(r); g.n = 6 + ((r() * 9) | 0);
    for (const i of TRAITS.map((_, i) => i).sort(() => r() - 0.5).slice(0, 2 + ((r() * 3) | 0))) g.traits |= 1 << i;
    g.size = 0.75 + r() * 0.75; g.speed = 0.95 + r() * 0.4; g.learn = 0.8 + r(); g.curious = r(); g.social = r(); g.crest = (r() * 5) | 0; g.ears = (r() * 3) | 0; g.tail = r() < 0.5 ? 1 : 0;
    arrive(g);
  } else if (kind === 'super') {
    let best = null; for (const o of w.people) if (!best || o.mind.g.n + o.hits * 0.02 > best.mind.g.n + best.hits * 0.02) best = o;
    const g = best ? breed(best.mind.g, best.mind.g, r) : newGenome(r);
    const had = best ? best.mind.g.n : 3; g.n = Math.min(NHMAX, Math.max(20, had + 8));
    for (let k = had; k < g.n; k++) for (let o = 0; o < ACTS.length; o++) g.w[HO + o * NHMAX + k] *= 0.5;
    g.traits = (1 << TRAITS.length) - 1; g.size = 1.4; g.speed = 1.3; g.learn = 2; g.curious = 1; g.social = 1; g.hue = r() * 360; g.star = 1;
    const m = arrive(g, 2);
    for (const i of IDEAS) if (fits(w, g, i.key)) { m.skills.add(i.key); teachUse(m, i.key, 1); if (!w.firsts[i.key]) w.firsts[i.key] = w.t; }
    for (const k of ['fire', 'hut', 'farm']) { m.skills.add(k); if (!w.firsts[k]) w.firsts[k] = w.t; }
    items.push(log(w, `A super mote named ${m.name} dropped in: ${g.n} neurons, every body gift, and every idea.`, m.p, 'evo', m.id));
  }
  w.you = { p: p.slice(), t: w.t };
  return { made, full: false, undo: { ids: made.map(m => m.id), firsts: Object.keys(w.firsts).filter(k => !firstsBefore.has(k)), items } };
}
// take a drop back, as if it never happened (people, the firsts it claimed, the news it made)
export function youUndoDrop(w, undo) {
  let n = 0;
  for (const id of undo.ids) { const m = w.byId.get(id); if (!m) continue; w.byId.delete(id); delete w.fam[id]; w.fx.push({ k: 'lift', p: m.p.slice(), t: w.t }); m.hp = 0; m.gone = true; n++; }
  w.people = w.people.filter(m => !m.gone);
  for (const k of undo.firsts) delete w.firsts[k];
  w.news = w.news.filter(x => !undo.items.includes(x)); w.evo = w.evo.filter(x => !undo.items.includes(x));
  return n;
}
// show someone how, if their head is big enough to hold it
export function youShow(w, m, key) {
  if (m.skills.has(key) || !fits(w, m.mind.g, key)) return false;
  m.skills.add(key); teachUse(m, key, 1); m.act = 'idea'; m.actT = w.t; m.asleep = false; w.fx.push({ k: 'idea', p: m.p.slice(), t: w.t });
  if (!w.firsts[key]) { w.firsts[key] = w.t; log(w, `You showed ${m.name} how to ${SKILLS[key]}. Nobody here had ever done that.`, m.p, 'evo', m.id); }
  return true;
}

// ---------- culture: things one of them works out and the others copy ----------
// The big ideas only fit in a big enough head: so many neurons to think of it, one fewer to be shown it.
export const IDEAS = [
  { key: 'spear', can: 'make spears', need: 6, icon: '🔱', does: 'Drives off prowlers, and a hunted prowler is a feast.' },
  { key: 'basket', can: 'weave baskets', need: 7, icon: '🧺', does: 'Berries saved for hungry times.' },
  { key: 'raft', can: 'build rafts', need: 9, icon: '🛶', does: 'Out to sea, where the food nobody else can reach grows.' },
  { key: 'medicine', can: 'make medicine', need: 10, icon: '🌿', does: 'Hurt friends get back on their feet fast.' },
  { key: 'drum', can: 'drum', need: 11, icon: '🥁', does: 'Night dances by the fire, and fast friends.' },
  { key: 'lantern', can: 'fly lanterns', need: 14, icon: '🏮', does: 'Lights in the night sky that prowlers will not come near.' },
  { key: 'stones', can: 'raise standing stones', need: 17, icon: '🗿', does: 'The stones tell the seasons: berries nearby grow back twice as fast.' },
  { key: 'trap', can: 'set traps', need: 8, icon: '🪤', does: 'A prowler that comes close to someone who sets traps slowly wears itself out.' },
  { key: 'shield', can: 'carry shields', need: 12, icon: '🛡️', does: 'Fights cost far less: blows and teeth hurt the one with the shield much less.' },
  { key: 'plow', can: 'plow fields', need: 13, icon: '🚜', does: 'The town’s fields give much more, so the granary fills faster.' },
  { key: 'school', can: 'teach the young', need: 15, icon: '🎓', does: 'What one person knows spreads to the people round them much faster.' },
  { key: 'writing', can: 'write things down', need: 19, icon: '📜', does: 'Ideas that somebody has already had come back to everyone faster, even after they were nearly forgotten.' },
];
// the ideas come in a world’s own order, one rung of the ladder at a time: nobody thinks of the next big thing in the first few days
const ranks = new WeakMap();
export function rankOf(w, key) {
  let r = ranks.get(w); if (!r || r.n !== IDEAS.length) { const order = IDEAS.map(i => i.key).sort((a, b) => needOf(w, a) - needOf(w, b) || (a < b ? -1 : 1)); r = { n: IDEAS.length, m: Object.fromEntries(order.map((k, i) => [k, i])) }; ranks.set(w, r); }
  return r.m[key];
}
export const IDEA_DAYS = 9;                                              // the days between one rung and the next
export const IDEA = Object.fromEntries(IDEAS.map(i => [i.key, i]));
export const SKILLS = { fire: 'make fire', hut: 'build a home', farm: 'plant berries', ...Object.fromEntries(IDEAS.map(i => [i.key, i.can])) };
// every world hands out the same sizes of head in its own order: here the lantern may come first and the spear last
export const needOf = (w, key) => (w.need && w.need[key]) || IDEA[key].need;
export const fits = (w, g, key) => !IDEA[key] || g.n >= needOf(w, key) - 1;
// when someone learns a tool, a little of when to reach for it comes with it (the rest they guess, or inherit)
const CTX = { spear: [7, 8, 9], medicine: [29], basket: [14, 13], raft: [10, 11, 12], drum: [28, 15], lantern: [15], stones: [5] };
function teachUse(m, skill, amt) {
  const c = CTX[skill]; if (!c) return;
  const mw = m.mind.w, born = m.mind.g.w;
  for (const i of c) { const k = USEI * NIN + i; mw[k] = Math.min(born[k] + 1.6, mw[k] + amt * m.mind.g.learn * 1); }
}
function discover(w, m, skill) {
  if (m.skills.has(skill)) return;
  m.skills.add(skill);
  const idea = IDEA[skill];
  if (idea) { m.act = 'idea'; m.actT = w.t; w.fx.push({ k: 'idea', p: m.p.slice(), t: w.t }); }
  if (w.firsts['lost:' + skill]) { delete w.firsts['lost:' + skill]; log(w, `${m.name} has worked out how to ${SKILLS[skill]} again.`, m.p, 'evo', m.id); }
  else if (!w.firsts[skill]) {
    w.firsts[skill] = w.t;
    log(w, idea ? `💡 ${m.name}, with ${m.mind.g.n} neurons, worked out how to ${idea.can}. ${idea.does}` : `${m.name} worked out how to ${SKILLS[skill]}. Nobody here had ever done that.`, m.p, idea ? 'evo' : 'first', m.id);
  }
}
const canCopy = (w, o, skill, boost = 1) => !o.asleep && !o.skills.has(skill) && fits(w, o.mind.g, skill) && rng(w) < 0.25 * o.mind.g.learn * boost;
function watchAndCopy(w, m, skill, G) { const boost = m.skills.has('school') ? 2.2 : 1; around(G.people, m.p, 0.09, o => { if (o !== m && canCopy(w, o, skill, boost)) { o.skills.add(skill); teachUse(o, skill, 0.6); } }); }
// now and then someone with room in their head has a new thought, if the moment is right for it
function wonder(w, m, dt, s, G) {
  const r = () => rng(w), g = m.mind.g, x = m.mind.in;
  // being shown: stay near someone who knows, and you may catch on
  if (s.friend && s.frd < 0.06 && r() < dt * 0.12 * (s.friend.skills.has('school') ? 3 : 1)) for (const k of s.friend.skills) if (IDEA[k] && canCopy(w, m, k, s.friend.skills.has('school') ? 2.2 : 1)) { m.skills.add(k); teachUse(m, k, 0.6); break; }
  const eager = (m.spark > w.t ? 60 : m.glimmer > w.t ? 10 : 1) * (0.35 + g.curious) * (w.totems && w.totems.some(o => dist(o.p, m.p) < 0.1) ? 2.5 : 1);
  for (const i of IDEAS) {
    const need = needOf(w, i.key);
    if (g.n < need || m.skills.has(i.key)) continue;
    if (!(m.spark > w.t) && w.t < DAY * (2 + rankOf(w, i.key) * IDEA_DAYS)) continue;
    const moment = i.key === 'trap' || i.key === 'shield' ? x[7] || x[8] || x[9] : i.key === 'plow' ? x[14] || x[1] || x[2] || x[3] : i.key === 'spear' ? x[7] || x[8] || x[9] || m.carry?.wood : i.key === 'basket' ? x[14] || x[1] || x[2] || x[3] : i.key === 'raft' ? x[10] || x[11] || x[12] || m.wet : i.key === 'drum' || i.key === 'lantern' ? s.night > 0.4 : s.friend;
    if ((moment || m.spark > w.t) && r() < dt * 0.00015 * eager * (w.lit && w.wk?.[i.key] ? 4 : 1) * (1 + 0.35 * Math.min(10, g.n - need))) { discover(w, m, i.key); teachUse(m, i.key, 1); m.spark = 0; return; }
  }
}
// ---------- memory: a bigger head holds more good places, for longer ----------
export const memoryOf = g => (g.n < 5 ? 0 : g.n < 9 ? 1 : g.n < 14 ? 2 : 3);
const memorySpan = g => DAY * Math.min(3, 0.15 * g.n);
function remember(w, m, b) {
  const room = memoryOf(m.mind.g); if (!room) return;
  m.mem = m.mem.filter(q => dist(q.p, b.p) > 0.07);
  m.mem.unshift({ p: [r3(b.p[0]), r3(b.p[1]), r3(b.p[2])], c: b.c, t: Math.round(w.t) });
  if (m.mem.length > room) m.mem.length = room;
}
function recall(w, m, x) {
  m.recall = null;
  if (!m.mem.length) return;
  const span = memorySpan(m.mind.g), hungry = m.e < 0.75 && !x[1] && !x[2] && !x[3];
  for (let i = 0; i < m.mem.length; i++) {
    const q = m.mem[i], age = w.t - q.t, d = dist(q.p, m.p);
    if (age > span || m.mind.q[q.c] < -0.2 || (d < 0.011 && !x[14] && age > 20)) { m.mem.splice(i--, 1); continue; }   // faded, gone off it, or got there and found nothing
    if (hungry && !m.recall && d > 0.03) {
      const [f, s] = bearing(m, q.p), pull = clamp(1.35 - m.e, 0, 1) * (1 - age / span * 0.5);
      x[26] = s * pull; x[27] = f * pull; m.recall = q;
    }
  }
}

// ---------- driving: you walk someone about yourself, and use their hands ----------
export function driveStart(w, m) { w.drive = { id: m.id, dir: null, power: 0, to: null, want: null, can: [], msg: '', msgAt: -99 }; m.asleep = false; m.held = 0; m.heard = null; }
export function driveStop(w) { w.drive = null; }
export function driveAct(w, k) { if (w.drive) w.drive.want = k; }

// what is in reach, in the order you would most likely want it
function driveChoices(w, m, s, G) {
  const out = [], reach = 0.028, sk = m.skills, add = (k, icon, label, thing) => out.push({ k, icon, label, thing });
  let foe = null, fd = 0.039; around(G.hunters, m.p, fd, (h, d) => { if (!h.dead && d < fd) { foe = h; fd = d; } });
  let hurt = null, hd = reach + 0.012, mouth = null, md = reach + 0.008;
  around(G.people, m.p, 0.045, (o, d) => { if (o === m || o.hp <= 0) return; if (d < hd && (o.hp < 0.75 || o.sick > w.t)) { hurt = o; hd = d; } if (d < md && o.e < 0.8) { mouth = o; md = d; } });
  let food = null, bd = reach, tree = null, td = reach + 0.006, rock = null, rd = reach + 0.006;
  around(G.bushes, m.p, 0.04, (b, d) => { if (b.tree) { if (d < td) { tree = b; td = d; } } else if (b.n > 0 && d < bd && canHarvest(m, b)) { food = b; bd = d; } });
  around(G.drops, m.p, reach, (b, d) => { if (!b.gone && d < bd) { food = b; bd = d; } });
  around(G.rocks, m.p, 0.04, (o, d) => { if (o.n > 0 && d < rd) { rock = o; rd = d; } });
  const mat = m.carry ? (m.carry.wood ? 'wood' : m.carry.stone ? 'stone' : null) : null;
  let site = null, sd = 0.06; for (const o of w.works) { const d = dist(o.p, m.p); if (!o.done && mat && o.have[mat] < o.need[mat] && d < sd) { site = o; sd = d; } }
  if (foe) add('fight', sk.has('spear') ? '🔱' : '👊', sk.has('spear') ? 'Spear it' : 'Fight', foe);
  if (site) add('give', '🔨', `Add to ${WORKS[site.kind].name}`, site);
  if (hurt && sk.has('medicine')) add('heal', '🌿', `Heal ${hurt.name}`, hurt);
  if (food) add('eat', '🫐', 'Eat', food);
  if (m.stash && !food && m.e < 0.9) add('snack', '🧺', 'Eat from basket');
  if (!m.carry && tree) add('wood', '🪵', 'Pick up wood', tree);
  if (!m.carry && rock) add('stone', '🪨', 'Pick up stone', rock);
  if (!m.carry && food && !food.sea && !food.yours && food.n > 0 && sk.has('farm') && w.bushes.length < 700) add('seed', '🌱', 'Take a seed', food);
  const larder = w.granary?.get(m.tribe); if (larder && larder.town.food >= 1 && m.e < 0.9 && dist(larder.p, m.p) < 0.03) add('larder', '🧺', 'Eat from the granary', larder);
  if (m.carry?.wood && sk.has('fire') && isLand(w, m.p) && !townAt(w, m.p, 0.16) && !w.fires.some(f => dist(f.p, m.p) < 0.1)) add('fire', '🔥', 'Light a fire');
  if (m.carry?.seed !== undefined && isLand(w, m.p) && w.bushes.length < 700) add('plant', '🌱', 'Plant it');
  if (food && sk.has('basket') && m.stash < 3 && food.n > 0) add('store', '🧺', 'Save for later', food);
  if (mouth && m.e > 0.3) add('share', '🤝', `Feed ${mouth.name}`, mouth);
  if (sk.has('raft') && !m.raft && (m.mind.in[10] || m.mind.in[11] || m.mind.in[12])) add('raft', '🛶', 'Launch a raft');
  if (sk.has('drum') && s.fire && s.night > 0.4 && !(m.drum > w.t)) add('drum', '🥁', 'Drum');
  if (sk.has('lantern') && s.night > 0.55 && !s.fire && !(w.t - (m.lanT || -99) <= 5) && w.lanterns.length < 40) add('lantern', '🏮', 'Fly a lantern');
  if (sk.has('stones') && s.night < 0.5 && !m.wet && (w.stones.some(o => o.n < 8 && dist(o.p, m.p) < 0.1) || (w.stones.length < 6 && !w.stones.some(o => dist(o.p, m.p) < 0.5)))) add('standing', '🗿', 'Raise a stone');
  if (m.carry) add('drop', '⤵️', 'Put it down');
  add('call', '📣', 'Call others');
  return out;
}
function driveDo(w, m, G, s, c, drv) {
  const say = t => { drv.msg = t; drv.msgAt = w.t; }, k = c.k;
  m.busyT = w.t;
  if (k === 'eat') { eat(w, m, c.thing, G); say(w.berry[c.thing.c] > 0 ? 'Tasty.' : 'Ugh. Those were poison.'); }
  else if (k === 'snack') { m.stash--; m.e = clamp(m.e + 0.26, 0, 1); m.act = 'eat'; m.actT = w.t; say('A snack from the basket.'); }
  else if (k === 'wood') { m.carry = { wood: true }; m.act = 'pick'; m.actT = w.t; say('Got some wood.'); }
  else if (k === 'stone') { c.thing.n--; c.thing.t = 0; m.carry = { stone: true, source: c.thing.p }; m.act = 'pick'; m.actT = w.t; say('Got a stone.'); }
  else if (k === 'seed') { c.thing.n--; m.carry = { seed: c.thing.c }; m.act = 'pick'; m.actT = w.t; say('A berry to plant.'); }
  else if (k === 'give') { deposit(w, m, c.thing); say(c.thing.done ? 'Finished!' : `${c.thing.have.wood}/${c.thing.need.wood} wood, ${c.thing.have.stone}/${c.thing.need.stone} stone.`); }
  else if (k === 'fire') { w.fires.push({ p: m.p.slice(), t: DAY * 0.5, tribe: m.tribe }); m.carry = null; m.act = 'build'; m.actT = w.t; m.litAt = w.t; watchAndCopy(w, m, 'fire', G); say('A fire.'); }
  else if (k === 'larder') { c.thing.town.food--; m.e = clamp(m.e + 0.3, 0, 1); m.act = 'eat'; m.actT = w.t; say('From the town’s own store.'); }
  else if (k === 'plant') { addBush(w, m.p, m.carry.seed); m.carry = null; m.act = 'build'; m.actT = w.t; watchAndCopy(w, m, 'farm', G); say('Planted.'); }
  else if (k === 'drop') { m.carry = null; say('Put down.'); }
  else if (k === 'share') { m.e -= 0.12; c.thing.e = clamp(c.thing.e + 0.12, 0, 1); m.act = 'share'; m.actT = w.t; c.thing.friends.set(m.id, clamp((c.thing.friends.get(m.id) || 0) + 0.3, -1, 1)); reward(c.thing.mind, 0.5); say(`Shared a meal with ${c.thing.name}.`); }
  else if (k === 'fight' && !m.skills.has('spear')) {
    const h = c.thing; m.act = 'hit'; m.actT = w.t; let mob = 0; around(G.people, m.p, 0.06, o => { if (o !== m && !o.asleep) mob++; });
    h.e -= 0.1 * m.mind.g.size + 0.03 * mob; if (h.alpha) h.grudge = { id: m.id, t: w.t };
    if (h.e <= 0 && !h.dead) { slay(w, h, m, G, `${m.name} brought down a prowler${mob > 1 ? ' with the others at their back' : ''}.`); say('The prowler is down!'); } else say('Hit!');
  } else if (k === 'call') { speak(w, m, 3, G); for (const o of w.people) if (o !== m && dist(o.p, m.p) < HEAR) { o.asleep = false; o.rouse = w.t + 4; o.heard = { m: 2, p: m.p.slice(), t: w.t }; } say('“Come here!”'); }
  else {                                                       // the rest is using a tool, the same way they would
    const near = { ...s, work: null, hunter: k === 'fight' ? c.thing : null, hd: k === 'fight' ? dist(c.thing.p, m.p) : 1e9, patient: k === 'heal' ? c.thing : null, food: k === 'store' ? c.thing : null };
    if (k === 'store') { c.thing.n--; m.stash++; m.act = 'pick'; m.actT = w.t; say(`Saved. ${m.stash} of 3 in the basket.`); return; }
    const only = { fight: 'spear', heal: 'medicine', raft: 'raft', drum: 'drum', lantern: 'lantern', standing: 'stones' }[k];
    const all = m.skills; m.skills = new Set([only]); m.actT = -9; toolUse(w, m, near, G, 0, null); m.skills = all;
    say({ fight: 'Speared!', heal: 'Healed.', raft: 'Pushed off.', drum: 'Boom, boom.', lantern: 'Up it goes.', standing: 'Stone by stone.' }[k]);
  }
}
function driveBody(w, m, dt, G, s, swims) {
  const drv = w.drive, g = m.mind.g;
  let dir = drv.dir, power = drv.dir ? drv.power : 0;
  if (dir) drv.to = null;
  else if (drv.to) { if (dist(drv.to, m.p) < 0.01) drv.to = null; else { dir = [drv.to[0] - m.p[0], drv.to[1] - m.p[1], drv.to[2] - m.p[2]]; power = 1; } }
  m.v = 0;
  if (dir && power > 0.05) {
    const k = dot(dir, m.p), h = [dir[0] - m.p[0] * k, dir[1] - m.p[1] * k, dir[2] - m.p[2] * k];
    if (Math.hypot(h[0], h[1], h[2]) > 1e-6) {
      norm(h); m.h = norm([m.h[0] * 0.25 + h[0] * 0.75, m.h[1] * 0.25 + h[1] * 0.75, m.h[2] * 0.25 + h[2] * 0.75]);
      const k2 = dot(m.h, m.p); m.h = norm([m.h[0] - m.p[0] * k2, m.h[1] - m.p[1] * k2, m.h[2] - m.p[2] * k2]);
      m.v = power * 0.036 * g.speed * (has(g, 'wings') ? 1.3 : 1) * (m.wet ? (swims ? 0.85 : 0.45) : 1);
      const d = m.v * dt, q = norm([m.p[0] + m.h[0] * d, m.p[1] + m.h[1] * d, m.p[2] + m.h[2] * d]);
      if (!swims && !m.wet && height(w.seed, q) <= SEA - 0.02) { m.v = 0; drv.to = null; drv.msg = 'They cannot swim.'; drv.msgAt = w.t; }
      else {
        const was = m.p; move(w, m, d, swims); m.walk += d * 700; m.e -= d * 0.1 * g.speed;
        drv.stuck = drv.to && dist(was, drv.to) - dist(m.p, drv.to) < d * 0.2 ? (drv.stuck || 0) + 1 : 0;
        if (drv.stuck > 30) { drv.to = null; drv.stuck = 0; }                    // something solid is in the way
      }
    }
  }
  drv.can = driveChoices(w, m, s, G);
  if (drv.want) {
    const c = drv.can.find(c => c.k === drv.want); drv.want = null;
    if (c) { driveDo(w, m, G, s, c, drv); drv.can = driveChoices(w, m, s, G); }
  }
}

// ---------- staying with a task ----------
// The network still chooses what to want. Once somebody is at the berries, the pile of wood or the half-built house, they stay
// there until it is done, and when they have somewhere to be they walk straight there instead of weaving about.
const NOTASK = { hold: false, go: false, eat: false, use: false, pick: false };
function steer(m, p, dt, k = 6) {
  const v = [p[0] - m.p[0], p[1] - m.p[1], p[2] - m.p[2]], kk = dot(v, m.p);
  const h = norm([v[0] - m.p[0] * kk, v[1] - m.p[1] * kk, v[2] - m.p[2] * kk]), mix = Math.min(1, dt * k);
  m.h = norm([0, 1, 2].map(i => m.h[i] * (1 - mix) + h[i] * mix));
}
function taskStep(w, m, dt, s, G, r, swims) {
  if (m.wet && !swims && !m.onBoat) { m.wander = null; m.hold = 0; return rescue(w, m, dt); }       // standing in the water: wade back out, whatever else is going on
  if (m.boat || w.war?.army?.[m.id]) return NOTASK;
  if (s.hunter && s.hd < 0.12) { m.hold = 0; return NOTASK; }               // danger: the brain decides
  if (m.noTask > w.t) return NOTASK;
  const o = { hold: false, go: false, eat: false, use: false, pick: false };
  const stay = k => {                                                        // standing at a job; never for ever
    if (!m.hold || m.hold.k !== k) m.hold = { k, since: w.t };
    if (w.t - m.hold.since > 7) { m.noTask = w.t + 5; m.hold = 0; return false; }
    return true;
  };
  const gl = s.gl && s.drive > 0.25 && m.e > 0.3 ? s.gl : null;
  if (s.food && m.e < 0.85 && m.mind.q[s.food.c] >= 0 && stay('eat')) { o.hold = true; o.eat = true; return finish(m, o, w, swims, dt); }
  if (gl && gl.carry && dist(gl.p, m.p) < 0.03 && m.carry && s.work && stay('give')) { o.hold = true; o.use = true; return finish(m, o, w, swims, dt); }
  if (gl && !gl.carry && s.stuff && !m.carry && stay('pick')) { o.hold = true; o.pick = true; return finish(m, o, w, swims, dt); }
  m.hold = 0;
  let to = null;
  if (m.e < 0.6 && s.near) to = s.near.p;
  else if (gl) to = gl.carry ? gl.p : (gl.src && (gl.src.tree || gl.src.n > 0) ? gl.src.p : gl.p);
  if (to && dist(to, m.p) > 0.012) { steer(m, to, dt); o.go = true; if (wetAhead(w, m, swims)) { m.noTask = w.t + 4; return NOTASK; } }
  return finish(m, o, w, swims, dt);
}
// somebody turning on the spot, going nowhere, is sent off in a straight line for a while
function rescue(w, m, dt) {
  let best = null, bh = -9; const l = cross(m.p, m.h);
  for (let a = 0; a < 8; a++) {
    const ang = a * 0.7854, c = Math.cos(ang), s = Math.sin(ang), d = [m.h[0] * c + l[0] * s, m.h[1] * c + l[1] * s, m.h[2] * c + l[2] * s];
    const hq = height(w.seed, norm([m.p[0] + d[0] * 0.035, m.p[1] + d[1] * 0.035, m.p[2] + d[2] * 0.035]));
    if (hq > bh) { bh = hq; best = d; }
  }
  const mix = Math.min(1, dt * 8); m.h = norm([0, 1, 2].map(i => m.h[i] * (1 - mix) + best[i] * mix));
  return { hold: false, go: true, eat: false, use: false, pick: false };
}
function wetAhead(w, m, swims) {
  if (swims) return false;
  const a = [m.p[0] + m.h[0] * 0.035, m.p[1] + m.h[1] * 0.035, m.p[2] + m.h[2] * 0.035];
  return height(w.seed, norm(a)) <= SEA + 0.004;
}
function finish(m, o, w, swims, dt) {
  if (o.hold || m.asleep) { m.anchor = null; return o; }
  if (!m.anchor || dist(m.anchor.p, m.p) > 0.03) m.anchor = { p: m.p.slice(), t: w.t };
  else if (w.t - m.anchor.t > 9 && !o.go) { m.wander = { until: w.t + 6 + (m.id % 5), turn: ((m.id * 7) % 11 - 5) * 0.12 }; m.anchor = null; }
  if (m.wander) {
    if (w.t > m.wander.until) m.wander = null; else if (wetAhead(w, m, swims)) { m.wander = null; turn(m, 1.8); } else { o.go = true; turn(m, m.wander.turn * dt); }
  }
  return o;
}

// ---------- one person, one moment ----------
function canHarvest(m, b) {
  return !b.sea || (m.wet && (m.raft || has(m.mind.g, 'swim')));
}

// Reuse the directional inputs the brain already uses to find home.
// A refuge on the far side of a prowler is a poor escape route.
function nearbyRefuge(w, m, hunter, reach) {
  let best = null, limit = reach;
  function consider(o) {
    const d = dist(o.p, m.p);
    if (d >= limit || (hunter && dist(o.p, hunter.p) <= d)) return;
    best = o.p;
    limit = d;
  }
  for (const hut of w.huts) consider(hut);
  for (const fire of w.fires) consider(fire);
  return best;
}

function senses(w, m, G) {
  const x = m.mind.in, g = m.mind.g; x.fill(0);
  const night = clamp(-light(w, m.p) * 6 + 0.2, 0, 1), dim = has(g, 'night') ? 0 : night;
  x[0] = 1; x[13] = clamp(1 - m.e, 0, 1);
  let food = null, fd = 1e9, near = null, nd = 1e9;
  const see = SIGHT * (m.asleep ? 0.4 : 1) * (1 - 0.4 * dim) * (has(g, 'far') ? 1.55 : 1);
  const look = (b, d) => {
    if (b.gone || (b.n !== undefined && b.n <= 0)) return;
    if (b.sea && !m.raft && !has(g, 'swim') && !m.skills.has('raft')) return;
    const worth = clamp(0.55 + m.mind.q[b.c] * 0.9, 0, 1.2); if (worth <= 0.02) return;
    const s = worth * (1 - d / see);
    sector(x, 1, m, b.p, s);
    if (d < REACH && d < fd && canHarvest(m, b)) { food = b; fd = d; }
    if (d < nd && worth > 0.4 && m.mind.q[b.c] >= 0 && canHarvest(m, b) && (b.tree ? false : true)) { near = b; nd = d; }
  };
  around(G.bushes, m.p, see, look); around(G.drops, m.p, see, look);
  if (food) x[14] = 1;
  let patient = null, patientDistance = 0.03, hungryNeighbor = null;
  let friend = null, frd = 1e9, mate = null, hunter = null, hd = 1e9;
  around(G.people, m.p, see * 0.8, (o, d) => {
    if (o === m || o.hp <= 0) return;
    if (d < 0.025 && o.e < 0.5 && (!hungryNeighbor || o.e < hungryNeighbor.e)) hungryNeighbor = o;
    const like = m.friends.get(o.id) || 0;
    sector(x, 4, m, o.p, (1 - d / (see * 0.8)) * clamp((d - 0.018) / 0.03, 0, 1) * clamp(0.5 + like, 0, 1.2) * g.social * (has(o.mind.g, 'glow') ? 1 + night : 1));
    if (d < frd) { friend = o; frd = d; }
    if (d < 0.05 && o.hp > 0 && (o.hp < 0.75 || o.sick > w.t) && !(w.war && !w.war.over && w.war.army[o.id])) {   // nobody has time to tend a soldier mid-battle
      x[29] = 1;
      if (d < patientDistance) { patient = o; patientDistance = d; }
    }
    if (d < 0.03 && ready(w, m) && ready(w, o) && (!mate || d < dist(mate.p, m.p))) mate = o;
  });
  around(G.hunters, m.p, see, (h, d) => { if (h.dead) return; sector(x, 7, m, h.p, 1 - d / see); if (d < hd) { hunter = h; hd = d; } });
  const l = cross(m.p, m.h);
  if (!has(g, 'swim') && !m.raft) for (const [i, f, s] of [[10, 0.7, 0.7], [11, 1, 0], [12, 0.7, -0.7]]) {
    const q = norm([m.p[0] + (m.h[0] * f + l[0] * s) * 0.03, m.p[1] + (m.h[1] * f + l[1] * s) * 0.03, m.p[2] + (m.h[2] * f + l[2] * s) * 0.03]);
    if (height(w.seed, q) <= SEA) x[i] = 1;
  }
  x[15] = dim;
  let fire = false; for (const f of w.fires) if (dist(f.p, m.p) < 0.1) { fire = true; x[28] = 1; break; }
  let hearth = m.home;                                                  // children stay by a parent until they are grown
  if (!m.grown && m.pa) { const pr = w.byId.get(m.pa); if (pr) hearth = pr.p; }
  const exposed = !m.roof && !fire && (Math.abs(m.p[1]) > 0.72 || m.alt > 0.34);
  const chilled = exposed && !has(g, 'fur');
  const danger = hunter && hd < 0.1;
  const seek = !m.roof && !fire && (danger || (chilled && m.e > 0.32));
  const refuge = seek && nearbyRefuge(w, m, danger ? hunter : null, see);
  m.refuge = refuge ? (danger ? 'escape' : 'warm') : null;
  if (refuge) hearth = refuge;
  const distanceHome = dist(hearth, m.p);
  if (refuge || distanceHome > 0.075) {
    const [forward, side] = bearing(m, hearth);
    const pull = refuge ? 1.2 : clamp(distanceHome * 3 + night * 0.6, 0, 1.2);
    x[16] = side * pull;
    x[17] = forward * pull;
  }
  if (m.heard && w.t - m.heard.t < 5) {
    const [f, s] = bearing(m, m.heard.p), fresh = 1 - (w.t - m.heard.t) / 5;
    if (m.heard.m === 0) { if (m.e < 0.8 && dist(m.heard.p, m.p) > 0.04) { x[18] = s * fresh; x[19] = fresh; } }
    else if (m.heard.m === 1) { x[20] = (s || 0.3) * fresh; x[21] = fresh; }
    else if (m.heard.m === 2) { x[24] = s * fresh; x[25] = fresh; }
  }
  // work to do, and odd things worth finding: strongest when fed and rested, and by day
  const drive = m.asleep ? 0 : clamp(m.e * 1.4 - 0.25, 0, 1) * (1 - night) * (0.55 + 0.45 * g.curious);
  let work = null, stuff = null, find = null;
  if (w.works.length && m.tribe) {
    let gl = m.goal;
    if (gl === undefined || (gl && (gl.work.done || gl.work.tribe !== m.tribe ||
        gl.work.have[gl.mat] >= gl.work.need[gl.mat] || gl.carry !== !!m.carry)) ||
        (w.tick + m.id) % 10 === 0) gl = m.goal = findGoal(w, m, G);
    if (gl && drive > 0.02) {
      const d = dist(gl.p, m.p);
      if (gl.carry) { if (d < 0.03) { x[34] = 1; work = gl.work; } }
      else if (gl.src && (gl.src.tree || gl.src.n > 0) && dist(gl.src.p, m.p) < 0.024) { x[33] = 1; stuff = gl.src; }
      if (d > 0.012) sector(x, 30, m, gl.p, drive * (0.6 + 0.4 * clamp(1 - d / 0.7, 0, 1)));
      m.job = { t: w.t, k: gl.work.kind, mat: gl.mat, carry: gl.carry };
    }
  } else if (m.goal) m.goal = null;
  const larder = m.e < 0.4 && !m.asleep && w.granary?.get(m.tribe);
  if (larder && larder.town.food >= 1) { const d = dist(larder.p, m.p); if (d > 0.012 && d < 0.3) sector(x, 30, m, larder.p, 0.9); }
  m.seekingWood = false;
  if (chilled && !refuge && !danger && !m.goal && !m.carry && m.e > 0.35 && m.skills.has('fire')) {
    let tree = null, nearest = see;
    around(G.bushes, m.p, see, (b, d) => {
      if (b.tree && d < nearest) { tree = b; nearest = d; }
    });
    if (tree) {
      m.seekingWood = true;
      if (nearest < 0.024) { stuff = tree; x[33] = 1; }
      else sector(x, 30, m, tree.p, 1 - nearest / see);
    }
  }
  if (drive > 0.02) around(G.finds, m.p, see * 1.6, (f, d) => { if (f.gone) return; sector(x, 35, m, f.p, drive * (1 - d / (see * 1.6)) * 1.6); if (d < REACH * 1.4 && (!find || d < dist(find.p, m.p))) find = f; });
  if (m.busyT === undefined) m.busyT = w.t;
  x[38] = m.asleep || m.e < 0.45 ? 0 : clamp((w.t - m.busyT) / (DAY * 0.25), 0, 1) * (1 - night);
  seeFences(w, m, x);
  x[45] = clamp(night * 1.4 - 0.15, 0, 1) * (m.e > 0.3 ? 1 : 0.4) * 1.3;                 // tired, once it is dark
  recall(w, m, x);
  x[22] = ready(w, m) ? 1 : 0; x[23] = m.carry ? 1 : 0;
  if (w.you && w.t - w.you.t < 14 && dist(w.you.p, m.p) < HEAR * 1.5 && m.yours > 0.05) { const [f, s] = bearing(m, w.you.p); x[24] = s * m.yours; x[25] = m.yours; }
  if (m.pretend) for (const k in m.pretend) x[k] = m.pretend[k];       // you are playing tricks on their senses
  return { gl: m.goal, drive, near, food, friend, frd, patient, hungryNeighbor, mate, hunter, hd, night, fire, work, stuff, find, exposed };
}
const ready = (w, m) => m.age > DAY * 0.7 && m.e > 0.62 && w.t - m.bred > DAY * 0.45;
// in a full world there is little room for children, and those with more to teach are courted first
const knowsHow = m => IDEAS.reduce((n, i) => n + (m.skills.has(i.key) ? 1 : 0), 0);
function courted(w, a, b, r, dt) {
  if (w.people.length < 100) return true;
  // Shared knowledge helps a pair, with diminishing returns for large gifts.
  const skills = knowsHow(a) + knowsHow(b);
  return r < dt * 0.1 * (1 + 3 * skills / (skills + 2));
}

function eat(w, m, b, G) {
  const val = w.berry[b.c];
  if (b.n !== undefined) { b.n--; if (val > 0) remember(w, m, b); } else b.gone = true;
  m.e = clamp(m.e + (val > 0 ? (b.sea ? 0.4 : 0.28) * val : 0.04), 0, 1); m.act = val > 0 ? 'eat' : 'sick'; m.actT = w.t; m.busyT = w.t;
  if (val < 0) { m.hp -= 0.3; m.cause = 'bad berries'; }
  m.mind.q[b.c] = clamp(m.mind.q[b.c] + (val - m.mind.q[b.c]) * 0.5, -1, 1);
  reward(m.mind, val > 0 ? val * (0.4 + (1 - m.e)) : -1.5);
  // everyone watching learns something about that colour without having to taste it
  around(G.people, m.p, 0.07, o => { if (o !== m && !o.asleep) o.mind.q[b.c] = clamp(o.mind.q[b.c] + (val - o.mind.q[b.c]) * Math.min(0.6, 0.16 * o.mind.g.learn * wits(o.mind.g)), -1, 1); });
  if (val < 0 && !w.firsts.sick) { w.firsts.sick = w.t; log(w, `${m.name} ate a ${COLORS[b.c]} berry and was very sick. Those who saw will remember.`, m.p, 'first'); }
  if (b.yours) { m.yours = clamp(m.yours + 0.2, -1, 1); }
}

// ---------- families: children stay close, then the grown ones go and start camps of their own ----------
function leaveHome(w, m, G, r) {
  if (!m.pa) return;
  const was = m.tribe, size = w.tribeSize || {}, crowd = size[was] || 0;
  if (r() > (crowd >= 20 ? 0.5 : 0.05)) return;
  const town = townOf(w, was), band = [m];
  around(G.people, m.p, 0.3, o => { if (o !== m && o.tribe === was && band.length < 8 && o.age > DAY * 0.4 && o.age < DAY * 3) band.push(o); });
  const living = w.towns.filter(t => size[t.tribe] > 0).length;
  if (town && town.tier >= 1 && w.t - (town.sentAt ?? town.tierAt) > DAY * 5 && crowd >= (town.tier >= 3 ? 110 : town.tier === 2 ? 60 : 30) && band.length >= 3 && living < MAX_TOWNS && !townOf(w, m.name)) {
    const ruin = w.towns.find(t => !size[t.tribe] && dist(t.p, town.p) < 0.9);
    const site = ruin ? ruin.p : findSite(w, town.p);
    if (site) {
      const next = ruin || foundTown(w, m.name, site, town.id, m.mind.g.hue); next.n = band.length;
      if (ruin) { ruin.tribe = m.name; ruin.hue = Math.round(m.mind.g.hue); for (const o of w.works) if (o.town === ruin.id) o.tribe = m.name; }
      for (const o of band) { o.home = next.p.slice(); o.tribe = m.name; o.grown = true; }
      size[m.name] = band.length; size[was] = crowd - band.length; town.sentAt = w.t;
      const first = !w.firsts.split; if (first || w.t - w.splitAt > DAY) {
        w.firsts.split = w.firsts.split || w.t; w.splitAt = w.t;
        log(w, pickOf(w, [`🧭 ${m.name} and ${band.length - 1} others set out from ${was}’s ${TIERS[town.tier].toLowerCase()} to found a new one.`, `🧭 Too crowded at home: ${m.name} leads ${band.length - 1} others away from ${was}’s ${TIERS[town.tier].toLowerCase()} to start again.`, `🧭 ${m.name} has seen enough of ${was}’s streets. ${band.length - 1} others follow them out.`]), next.p, first ? 'first' : 'event', m.id);
      }
      return;
    }
  }
  // too few to set out alone: sometimes one moves to a smaller place and takes what they know with them
  const small = w.towns.filter(t => t.tribe !== was && size[t.tribe] > 0 && size[t.tribe] < 8 && dist(t.p, m.home) < 1.2);
  const to = small[(r() * small.length) | 0]; if (!to || crowd < 10) return;
  m.home = to.p.slice(); m.tribe = to.tribe; m.grown = true;
}

// ---------- tools: knowing how is one thing, reaching for it at the right moment is the network's job ----------
function win(m, kind, reward_, ctx, w) {
  m.hits++; m.busyT = w.t; m.using = { k: kind, t: w.t }; reward(m.mind, reward_);
  const mw = m.mind.w, born = m.mind.g.w;                                   // doing it right once makes it a little more likely next time
  for (const i of ctx) if (m.mind.in[i] > 0.05) { const k = USEI * NIN + i; mw[k] = Math.min(born[k] + 1.6, mw[k] + 0.2 * m.mind.g.learn); }
}
function toolUse(w, m, s, G, dt, r) {
  const sk = m.skills, x = m.mind.in, now = w.t;
  let used = false;
  if (s.work && m.carry && (m.carry.wood || m.carry.stone) && !(s.hunter && s.hd < 0.05)) {                 // the camp's work: hand over what you brought
    used = true; if (now - m.actT > 0.8) deposit(w, m, s.work);
  } else if (sk.has('spear') && s.hunter && !s.hunter.dead && s.hd < 0.04) {
    used = true;
    if (now - m.actT > 0.8) {
      m.act = 'hit'; m.actT = now; s.hunter.e -= 0.3; watchAndCopy(w, m, 'spear', G); win(m, 'spear', 0.5, [7, 8, 9], w);
      if (s.hunter.alpha) s.hunter.grudge = { id: m.id, t: now };
      if (s.hunter.e <= 0) { reward(m.mind, 1); m.e = clamp(m.e + 0.4, 0, 1); around(G.people, m.p, 0.07, o => { if (o !== m) o.e = clamp(o.e + 0.2, 0, 1); }); slay(w, s.hunter, m, G, `${m.name} speared a prowler. Everyone near ate well.`); }
    }
  } else if (sk.has('medicine') && s.patient) {
    used = true;
    if (now - m.actT > 1.2) {
      const f = s.patient, edge = f.hp < 0.35; f.hp = Math.min(1, f.hp + 0.35); f.act = 'happy'; f.actT = now; m.act = 'heal'; m.actT = now;
      if (f.sick > now) { f.sick = 0; f.immune = now + DAY * 3; }                  // medicine breaks a fever
      if (edge) hero(w, m, f, `${m.name} nursed ${f.name} back from the edge.`);
      f.friends.set(m.id, clamp((f.friends.get(m.id) || 0) + 0.3, -1, 1)); reward(f.mind, 0.5); watchAndCopy(w, m, 'medicine', G); win(m, 'medicine', 0.6, [29], w);
    }
  } else if (sk.has('basket') && ((s.food && s.food.n > 0 && m.stash < 3 && m.e > 0.62 && w.berry[s.food.c] > 0 && m.mind.q[s.food.c] > 0.2) || (m.stash && !s.food && m.e < 0.5))) {
    used = true;
    if (now - m.actT > 0.9) {
      if (m.stash && !s.food && m.e < 0.5) { m.stash--; m.e = clamp(m.e + 0.26, 0, 1); m.act = 'eat'; m.actT = now; win(m, 'basket', 0.4, [13], w); }
      else { const b = s.food; b.n--; m.stash++; m.act = 'pick'; m.actT = now; remember(w, m, b); watchAndCopy(w, m, 'basket', G); win(m, 'basket', 0.1, [14], w); }
    }
  } else if (sk.has('raft') && !m.raft && (x[10] || x[11] || x[12])) {
    used = true; m.raft = true; m.act = 'build'; m.actT = now; win(m, 'raft', 0.2, [10, 11, 12], w);
    if (!w.firsts.rafted) { w.firsts.rafted = now; log(w, `${m.name} pushed a raft out to sea.`, m.p, 'evo', m.id); }
    watchAndCopy(w, m, 'raft', G);
  } else if (s.night > 0.4 && sk.has('drum') && s.fire && !(m.drum > now) && !w.people.some(o => o.drum > now && dist(o.p, m.p) < 0.18)) {
    used = true; m.drum = now + 9; watchAndCopy(w, m, 'drum', G); win(m, 'drum', 0.4, [28, 15], w);
  } else if (s.night > 0.55 && sk.has('lantern') && !s.fire) {
    used = true;
    if (now - (m.lanT || -99) > 5 && w.lanterns.length < 40) { m.lanT = now; w.lanterns.push({ p: m.p.slice(), t: now, hue: m.mind.g.hue }); m.act = 'build'; m.actT = now; watchAndCopy(w, m, 'lantern', G); win(m, 'lantern', 0.2, [15], w); }
  } else if (s.night < 0.5 && sk.has('stones') && !m.wet && !townAt(w, m.p, WALL_R + 0.03)) {      // the circles stand out in the country
    let ring = w.stones.find(o => dist(o.p, m.p) < 0.1);
    if (!ring && w.stones.length < 6 && !w.stones.some(o => dist(o.p, m.p) < 0.5) && plotFits(w, m.p, 'hearth') && plotFits(w, m.p, 'farm')) { w.stones.push(ring = { p: m.p.slice(), n: 0, name: m.name }); if (w.stones.length === 1) log(w, `${m.name} stood a great stone on its end. Others are coming to help.`, m.p, 'evo', m.id); }
    if (ring && ring.n < 8) {
      used = true;
      if (now - (m.stoneT || -99) > 3 && now - (ring.t || -99) > 3) { m.stoneT = ring.t = now; ring.n++; m.act = 'build'; m.actT = now; watchAndCopy(w, m, 'stones', G); win(m, 'stones', 0.15, [5], w); if (ring.n === 8) log(w, `${ring.name}'s circle of standing stones is finished.`, ring.p, w.stones.filter(o => o.n >= 8).length > 1 ? 'event' : 'evo'); }
    }
  }
  // reaching for a tool with nothing to use it on wears them out
  if (!used && knowsHow(m)) {
    m.e -= dt / DAY * 0.25; m.using = { k: 'wave', t: now };
    if (now - (m.wasteT || -9) > 0.8) {
      m.wasteT = now; m.misses++; m.act = 'wave'; m.actT = now; reward(m.mind, -0.06);
      const mw = m.mind.w, born = m.mind.g.w;                               // that did nothing here: a little less eager the next time
      for (let i = 0; i < NIN; i++) if (x[i] > 0.05 && mw[USEI * NIN + i] > -1) { const k = USEI * NIN + i; mw[k] = Math.max(born[k] - 1.8, mw[k] - 0.05 * m.mind.g.learn * x[i]); }
    }
  }
}

// getting somewhere past a town wall means going by a gate: out of your own first, then in at theirs
function byGate(w, from, to) {
  for (const o of w.solids) {
    const inside = dist(from, o.p) < o.r, going = dist(to, o.p) < o.r;
    if (inside === going) continue;
    const end = inside ? to : from, v = [end[0] - o.p[0], end[1] - o.p[1], end[2] - o.p[2]];
    const a = Math.round(Math.atan2(dot(v, o.e2), dot(v, o.e1)) / (TAU2 / 4)) * (TAU2 / 4);          // the gate on that side
    const at = r => norm([0, 1, 2].map(i => o.p[i] + (o.e1[i] * Math.cos(a) + o.e2[i] * Math.sin(a)) * r));
    const gate = at(o.r), aim = at(inside ? o.r + 0.03 : o.r - 0.03);
    return dist(from, gate) < 0.03 ? aim : at(inside ? o.r - 0.012 : o.r + 0.012);
  }
  return to;
}
// fighters march to the ground between the two cities, fight whoever they meet there, and walk home after
function warStep(w, dt, G) {
  const war = w.war;
  for (const id in war.army) {
    const m = w.byId.get(+id); if (!m || m.hp <= 0 || m.held > w.t || w.drive?.id === m.id) continue;
    const side = war.army[id], home = w.towns.find(t => t.id === side); if (!home) continue;
    m.asleep = false; m.e = Math.max(m.e, 0.45);                              // marching rations
    let to = war.over ? home.p : war.field, foe = null, fd = 0.12;
    if (!war.over) around(G.people, m.p, fd, (o, d) => { const s = war.army[o.id]; if (s && s !== side && o.hp > 0 && d < fd) { foe = o; fd = d; } });
    if (foe) to = foe.p;
    if (war.over && dist(m.p, home.p) < WALL_R * 0.6) continue;
    if (dist(m.p, to) > 0.016) {
      const aim = byGate(w, m.p, to), v = [aim[0] - m.p[0], aim[1] - m.p[1], aim[2] - m.p[2]], k = dot(v, m.p);
      const h = norm([v[0] - m.p[0] * k, v[1] - m.p[1] * k, v[2] - m.p[2] * k]), mix = Math.min(1, dt * 5);
      m.h = norm([0, 1, 2].map(i => m.h[i] * (1 - mix) + h[i] * mix));
      move(w, m, dt * 0.024, has(m.mind.g, 'swim')); m.walk += dt * 12;
    }
    if (foe && fd < 0.028 && w.t - (m.blowT || -9) > 1.6) {
      m.blowT = w.t; m.act = 'hit'; m.actT = w.t; m.foe = foe.id; m.foeAt = w.t;
      foe.hp -= (0.015 + rng(w) * 0.02) * m.mind.g.size * (m.skills.has('spear') ? 1.4 : 1) * (has(foe.mind.g, 'spikes') ? 0.75 : 1) * (foe.skills.has('shield') ? 0.6 : 1);
      foe.act = 'hurt'; foe.actT = w.t; foe.cause = 'the war'; reward(foe.mind, -0.25);
      w.fx.push({ k: 'clash', p: foe.p.slice(), t: w.t });
      if (foe.hp <= 0) { war.lost[war.army[foe.id]]++; reward(m.mind, 0.3); }
    }
  }
}
// ---------- boats: a dock's crew rows out to the shallows for food that only grows in the sea ----------
const BOAT_SPEED = 0.038;
const wetAt = (w, q) => height(w.seed, q) < SEA - 0.012;
// turn toward somewhere over open water, bending round any headland; false if there is no way on
function sail(w, b, to, dt) {
  const v = [to[0] - b.p[0], to[1] - b.p[1], to[2] - b.p[2]], k = dot(v, b.p), want = norm([v[0] - b.p[0] * k, v[1] - b.p[1] * k, v[2] - b.p[2] * k]), l = cross(b.p, want);
  for (const a of [0, 0.45, -0.45, 0.9, -0.9, 1.4, -1.4, 2]) {
    const c = Math.cos(a), sn = Math.sin(a), dir = norm([want[0] * c + l[0] * sn, want[1] * c + l[1] * sn, want[2] * c + l[2] * sn]);
    if (!wetAt(w, norm([b.p[0] + dir[0] * 0.05, b.p[1] + dir[1] * 0.05, b.p[2] + dir[2] * 0.05]))) continue;
    const mix = Math.min(1, dt * 2.5); b.h = norm([0, 1, 2].map(i => b.h[i] * (1 - mix) + dir[i] * mix));
    const q = norm([b.p[0] + b.h[0] * BOAT_SPEED * dt, b.p[1] + b.h[1] * BOAT_SPEED * dt, b.p[2] + b.h[2] * BOAT_SPEED * dt]);
    if (!wetAt(w, q)) return false;
    b.p = q; const kk = dot(b.h, q); b.h = norm([b.h[0] - q[0] * kk, b.h[1] - q[1] * kk, b.h[2] - q[2] * kk]);
    return true;
  }
  return false;
}
function landPath(w, a, b) {
  const n = Math.ceil(dist(a, b) / 0.025);
  for (let i = 1; i < n; i++) if (!isLand(w, norm([0, 1, 2].map(k => a[k] + (b[k] - a[k]) * i / n)))) return false;
  return true;
}
function unboard(w, m) { if (!m.onBoat && !m.boat) return; m.onBoat = 0; m.boat = 0; m.raft = false; m.wet = isLand(w, m.p) ? false : m.wet; }
function catchFor(w, b, from) {
  let best = null, bd = 0.5;
  for (const x of w.bushes) if (x.sea && x.n > 0 && w.berry[x.c] > 0) { const d = dist(x.p, from); if (d < bd) { best = x; bd = d; } }
  return best;
}
function boatStep(w, dt, G) {
  for (const b of w.boats) {
    const town = w.towns.find(t => t.id === b.town);
    b.crew = b.crew.filter(id => { const m = w.byId.get(id); return m && m.hp > 0 && (m.boat === b.id); });
    const crew = b.crew.map(id => w.byId.get(id));
    if (b.state === 'moored') {
      if (!town || w.t < b.wait || town.n < 6 || w.war && !w.war.over) continue;
      b.wait = w.t + 5;
      if (light(w, b.sea) < 0.1) continue;                                   // not in the dark
      const target = catchFor(w, b, b.sea); if (!target) { b.wait = w.t + 25; continue; }
      const pool = [];
      around(G.people, b.land, 0.4, (m, d) => { if (m.tribe === b.tribe && m.hp > 0.6 && m.e > 0.4 && m.age > DAY * 0.7 && !m.asleep && !m.boat && !m.wet && landPath(w, m.p, b.land) && !m.carry && !m.sick && !(m.held > w.t) && w.drive?.id !== m.id && !w.war?.army[m.id]) pool.push([d, m]); });
      pool.sort((x, y) => x[0] - y[0]);
      if (pool.length < 2) continue;
      b.crew = pool.slice(0, 2).map(([, m]) => m.id); b.target = target; b.state = 'boarding'; b.since = w.t; b.haul = 0;
      for (const [, m] of pool.slice(0, 2)) m.boat = b.id;
    } else if (b.state === 'boarding') {
      let aboard = 0;
      for (const m of crew) {
        if (m.onBoat) { aboard++; continue; }
        m.asleep = false;
        if (dist(m.p, b.land) < 0.02) { m.onBoat = b.id; m.raft = true; m.wet = true; aboard++; w.fx.push({ k: 'lift', p: m.p.slice(), t: w.t }); continue; }
        const aim = byGate(w, m.p, b.land), v = [aim[0] - m.p[0], aim[1] - m.p[1], aim[2] - m.p[2]], k = dot(v, m.p);
        m.h = norm([0, 1, 2].map(i => m.h[i] * 0.8 + norm([v[0] - m.p[0] * k, v[1] - m.p[1] * k, v[2] - m.p[2] * k])[i] * 0.2));
        move(w, m, dt * 0.024, false); m.walk += dt * 12;
      }
      if (!crew.length || w.t - b.since > 60) { for (const m of crew) unboard(w, m); b.crew = []; b.state = 'moored'; b.wait = w.t + 20; continue; }
      if (aboard === crew.length) { b.state = 'out'; b.since = w.t; b.stuck = 0; }
    } else if (b.state === 'out' || b.state === 'back') {
      const going = b.state === 'out', to = going ? b.target.p : b.sea;
      if (!crew.length) b.state = 'back';
      if (going && (b.target.n <= 0 || w.t - b.since > 150)) { const nx = catchFor(w, b, b.p); if (nx && w.t - b.since < 150) b.target = nx; else b.state = 'back'; }
      else if (dist(b.p, to) < (going ? 0.013 : 0.012)) {
        if (going) { b.state = 'fish'; b.fishT = w.t; b.bite = w.t + 1.4; }
        else {                                                               // home: everybody steps ashore and the catch goes in the store
          for (const m of crew) { unboard(w, m); m.p = norm([b.land[0] + (m.id % 5 - 2) * 0.002, b.land[1], b.land[2] + (m.id % 3 - 1) * 0.002]); m.alt = height(w.seed, m.p); m.wet = false; m.act = 'happy'; m.actT = w.t; reward(m.mind, 0.6); }
          if (town && b.haul) { town.food = Math.min(30, town.food + b.haul); b.trips++; if (!w.firsts.catch) { w.firsts.catch = w.t; log(w, `⛵ ${crew[0]?.name || 'Somebody'} rowed out to the shallows and came back with a boatload of berries. The sea is a new larder.`, b.land, 'first', crew[0]?.id || 0); } }
          b.haul = 0; b.crew = []; b.state = 'moored'; b.wait = w.t + 20 + rng(w) * 25;
        }
      } else if (!sail(w, b, to, dt)) { b.stuck = (b.stuck || 0) + dt; if (b.stuck > 8) { if (going) { b.state = 'back'; b.stuck = 0; } else { b.p = b.sea.slice(); b.stuck = 0; } } } else b.stuck = 0;
      if (b.state === 'back' && w.t - b.since > 260) b.p = b.sea.slice();      // never lost at sea
    } else if (b.state === 'fish') {
      if (!crew.length) b.state = 'back';
      else if (w.t >= b.bite) {
        b.bite = w.t + 1.4;
        const t = b.target;
        if (!t || t.n <= 0 || b.haul >= 7 || w.t - b.fishT > 26) { const nx = b.haul < 7 && w.t - b.fishT < 26 ? catchFor(w, b, b.p) : null; if (nx && dist(nx.p, b.p) < 0.2) { b.target = nx; b.state = 'out'; b.since = w.t - 100; } else b.state = 'back'; }
        else for (const m of crew) {
          if (t.n <= 0) break;
          if (m.e < 0.9) eat(w, m, t, G); else { t.n--; b.haul++; m.act = 'pick'; m.actT = w.t; }
        }
      }
    }
    // the crew ride along
    crew.forEach((m, i) => { if (!m.onBoat) return; m.p = norm([b.p[0] + b.h[0] * 0.0035 * (i ? -1 : 1), b.p[1] + b.h[1] * 0.0035 * (i ? -1 : 1), b.p[2] + b.h[2] * 0.0035 * (i ? -1 : 1)]); m.h = b.h.slice(); m.alt = height(w.seed, m.p); m.wet = true; m.raft = true; });
  }
}
// room for a baby: a small place may always grow (up to a point), a big one has to send people out first
function roomFor(w, m) {
  const size = w.tribeSize?.[m.tribe] || 0;
  return size < 30 ? w.people.length < MAXP + 30 : size < 130 && w.people.length < MAXP + 30;
}
const pickOf = (w, list) => list[(rng(w) * list.length) | 0];
const AI = Object.fromEntries(ACTS.map((k, i) => [k, i]));
function liveOne(w, m, dt, G) {
  const r = () => rng(w);
  m.age += dt;
  if (m.held > w.t) { m.v = 0; return; }                                         // in your hand
  if (m.onBoat) { m.v = 0; m.asleep = false; m.e -= dt / DAY * 0.3; if (m.e <= 0) { m.e = 0; m.hp -= dt * 0.05; m.cause = 'hunger'; } return; }   // at the oars
  if (!m.grown && m.age > DAY * 0.7) { m.grown = true; leaveHome(w, m, G, r); }
  m.roof = (w.huts.length > 0 && w.huts.some(h => dist(h.p, m.p) < 0.035)) || (w.walls && w.walls.some(o => dist(o.p, m.p) < (o.kind === 'wall' ? WALL_R : 0.035)));          // a roof (or a wall) keeps off the cold and the teeth
  if (m.sick) {                                                                      // a fever: it wears them down and passes to whoever is close
    if (m.sick > w.t) {
      m.hp -= dt * 0.012; m.cause = 'a sickness'; m.e -= dt / DAY * 0.12;
      if (w.plague && w.t - w.plague.t < DAY * 1.6 && r() < dt * 0.1) { /* an outbreak burns itself out */ let caught = 0; around(G.people, m.p, 0.028, o => { if (caught < 2 && o !== m && !(o.sick > w.t) && !(o.immune > w.t) && r() < (o.roof ? 0.4 : 1) && fall(w, o)) caught++; }); }
    } else { m.sick = 0; m.immune = w.t + DAY * 3; if (w.plague) w.plague.well = (w.plague.well || 0) + 1; }
  }
  // in a crowded world everybody looks around a little less often: the network still thinks every moment, on the last look
  const lite = (w.people.length > 210 ? 3 : w.people.length > 150 ? 2 : 1) + (w.fast ? 1 : 0);
  let s = m.cs;
  let danger = !!(s && s.hunter);                                          // anything that hunts is watched every moment
  if (!danger && s && lite > 1 && w.hunters.length) around(G.hunters, m.p, 0.22, () => { danger = true; });
  if (!s || lite === 1 || danger || (w.tick + m.id) % lite === 0 || m.pretend || w.drive?.id === m.id || m.hold) s = m.cs = senses(w, m, G);
  else {
    if (s.food && (s.food.gone || s.food.n <= 0)) s.food = null;
    if (s.hunter && (s.hunter.dead || s.hunter.hp <= 0)) s.hunter = null;
    if (s.work && s.work.done) s.work = null;
    if (s.stuff && !(s.stuff.tree || s.stuff.n > 0)) s.stuff = null;
    if (s.find && s.find.gone) s.find = null;
    if (s.near && (s.near.gone || s.near.n <= 0)) s.near = null;
  }
  const out = think(m.mind, r);
  const O = n => out[AI[n]];
  const wasAsleep = m.asleep;
  let tk = NOTASK;
  const driven = !!w.drive && w.drive.id === m.id;                             // you have the wheel: the network still thinks, but your hands move them
  m.asleep = !driven && !(m.rouse > w.t) && O('sleep') > (wasAsleep ? 0.0 : 0.45) && !s.hunter && m.e > 0.18 && !(m.wet && !m.raft && !has(m.mind.g, 'swim')) && !(m.dance > w.t) && !(m.drum > w.t);   // nobody sleeps through a drum
  const g = m.mind.g, swims = has(g, 'swim') || !!m.raft, cold = s.exposed;
  m.cold = cold && !has(g, 'fur');
  m.byFire = s.fire;
  const cost = (g.star ? 0.35 : 1) * (1 + 0.008 * (g.n - 3)) * (has(g, 'wings') ? 1.1 : 1) * (has(g, 'far') ? 1.06 : 1) * (has(g, 'spikes') ? 1.05 : 1) * (has(g, 'glow') ? 1.04 : 1) * (has(g, 'night') ? 1.03 : 1) * (swims ? 1.03 : 1) * (has(g, 'fur') ? (cold ? 1 : 1.04) : cold ? 1.5 : 1);
  m.e -= dt / DAY * (m.asleep ? (m.roof ? 0.12 : 0.18) : 0.5) * (0.6 + 0.4 * g.size * g.speed) * cost;
  if (has(g, 'sun') && m.v < 0.016) { const l = light(w, m.p); if (l > 0.15) m.e = Math.min(1, m.e + dt / DAY * 0.42 * l); }
  if (m.raft && !m.wet && m.alt > 0.05) m.raft = false;                      // back on dry land, the raft stays on the beach
  if (m.wet && !swims) { m.hp -= dt * 0.04; m.cause = 'drowning'; }
  if (m.asleep) {
    if (!(m.sick > w.t) && !(m.wet && !swims)) m.hp = Math.min(1, m.hp + dt * (m.roof ? 0.04 : 0.02));
    m.v *= 0.8;
  }
  else if (driven) driveBody(w, m, dt, G, s, swims);
  else {
    // nobody goes round in circles: after more than a full turn without getting anywhere, the network's steering is ignored until they straighten out
    let tu = clamp(O('turn'), -1, 1) * 3.4 * dt * (m.wander ? 0.08 : 1);
    m.spin = (m.spin || 0) * (1 - dt * 0.25) + tu;
    if (m.spinLock) { if (Math.abs(m.spin) < 3) m.spinLock = 0; } else if (Math.abs(m.spin) > 6.5) m.spinLock = 1;
    turn(m, m.spinLock ? tu * 0.1 : tu);
    const walk = clamp(O('walk') * 0.8 + 0.25, 0, 1);
    const full = 0.028 * g.speed * (m.age < DAY * 0.4 ? 0.75 : 1) * (has(g, 'wings') ? 1.35 : 1) * (has(g, 'sun') ? 0.86 : 1) * (m.wet ? (swims ? 0.85 : 0.45) : 1);
    m.v = walk * full;
    tk = taskStep(w, m, dt, s, G, r, swims);                                       // stay with what you are doing until it is done
    if (tk.hold) m.v = 0; else if (tk.go) m.v = Math.max(m.v, full * 0.85);
    if (m.v > 0.002) { if (!move(w, m, m.v * dt, swims)) reward(m.mind, -0.05); m.walk += m.v * dt * 700; m.e -= m.v * dt * 0.16 * g.speed;
      if (m.wet && swims && !w.firsts.swam) { w.firsts.swam = w.t; log(w, `${m.name} walked into the sea and swam. Nobody has ever done that.`, m.p, 'evo', m.id); } }
    // the network says "use something": what that means depends on where they are and what they know
    // The last stride can take a swimmer out of the water.
    if (s.food && !canHarvest(m, s.food)) s.food = null;
    if (O('use') > 0.3 || tk.use) toolUse(w, m, s, G, dt, r);
    // eating
    if (s.food && (O('eat') > 0 || tk.eat) && m.e < 0.93 && w.t - m.actT > 0.5) { eat(w, m, s.food, G); if (w.berry[s.food.c] > 0 && O('speak') > -0.2 && r() < 0.35 && !w.voices.some(v => v.meaning === 0 && w.t - v.t < 1.6 && dist(v.p, m.p) < HEAR)) speak(w, m, 0, G); }
    // speaking up
    if (O('speak') > 0.25 && (!m.said || w.t - m.said.t > 3) && r() < dt * 1.6) {
      const meaning = s.hunter && s.hd < SIGHT * 0.7 ? 1 : m.mind.in[2] > 0.2 ? 0 : ready(w, m) ? 2 : s.friend ? 3 : -1;
      if (meaning >= 0 && !w.voices.some(v => v.meaning === meaning && w.t - v.t < 1.6 && dist(v.p, m.p) < HEAR)) speak(w, m, meaning, G);
    }
    // The brain decides whether to share. Help the hungriest person in reach.
    const recipient = s.hungryNeighbor;
    if (recipient && O('share') > 0.2 && m.e > 0.55 && w.t - m.actT > 1) {
      m.e -= 0.12;
      recipient.e += 0.12;
      m.act = 'share'; m.actT = w.t;
      recipient.friends.set(m.id, clamp((recipient.friends.get(m.id) || 0) + 0.3, -1, 1));
      m.friends.set(recipient.id, clamp((m.friends.get(recipient.id) || 0) + 0.1, -1, 1));
      reward(recipient.mind, 0.5); reward(m.mind, 0.15 * m.mind.g.social);
    }
    // standing and fighting
    if (s.hunter && !s.hunter.dead && s.hd < 0.028 && O('hit') > 0 && w.t - m.actT > 0.7) {
      m.act = 'hit'; m.actT = w.t;
      let mob = 0; around(G.people, m.p, 0.06, o => { if (o !== m && !o.asleep) mob++; });
      s.hunter.e -= 0.1 * m.mind.g.size + 0.03 * mob;
      if (s.hunter.alpha) s.hunter.grudge = { id: m.id, t: w.t };
      if (s.hunter.e <= 0 && !s.hunter.dead) { reward(m.mind, 1); slay(w, s.hunter, m, G, `${m.name} brought down a prowler${mob > 1 ? ' with the others at their back' : ''}.`); }
    }
    if (s.hunter && !s.hunter.dead && s.hd < 0.05 && m.skills.has('trap') && !m.asleep) { s.hunter.e -= dt * 0.03; if (s.hunter.e <= 0) { reward(m.mind, 0.6); slay(w, s.hunter, m, G, `${m.name}’s trap caught a prowler.`); } }
    // two camps at one bare grove: hungry people shove each other off it
    if (!s.hunter && m.tribe && O('hit') > 0 && m.e < 0.5 && w.t - m.actT > 1.2) rivalFight(w, m, G);
    // hands: pick up what the work needs, and take what lies in your way
    if (!m.carry && s.stuff && (O('carry') > 0.15 || tk.pick) && m.e > 0.3 && w.t - (m.pickT ?? -9) > 0.8) {
      m.pickT = w.t; const st = s.stuff;
      if (st.tree) m.carry = { wood: true }; else if (st.n > 0) { st.n--; st.t = 0; m.carry = { stone: true, source: st.p }; }
      if (m.carry) { m.act = 'pick'; m.actT = w.t; m.busyT = w.t; reward(m.mind, 0.2); }
    }
    if (s.find && !s.find.gone && w.t - (m.findT ?? -9) > 0.4) collectFind(w, m, s.find);
    // hands: pick up a stick or a berry to take somewhere
    if (!m.carry && !m.goal && O('carry') > 0.15 && m.e > 0.5 && r() < dt * 0.5) {
      around(G.bushes, m.p, 0.022, b => { if (m.carry || b.sea) return; if (b.tree) m.carry = { wood: true }; else if (b.n > 0 && w.berry[b.c] > 0 && m.mind.q[b.c] > 0.3 && m.skills.has('farm')) { b.n--; m.carry = { seed: b.c }; } });
    }
  }
  if (!m.asleep) {
    // a drum is beating: everyone near gets up to dance
    if (m.drum > w.t) { m.v = 0; around(G.people, m.p, 0.07, o => { o.dance = w.t + 0.3; if (o.asleep) return; if (o !== m && r() < dt * 0.3) { o.friends.set(m.id, clamp((o.friends.get(m.id) || 0) + 0.2, -1, 1)); reward(o.mind, 0.15); o.hp = Math.min(1, o.hp + 0.05); } }); }
    wonder(w, m, dt, s, G);
  }
  // things worked out by trying: fire in the cold dark, a roof, a planted seed
  const bright = 0.35 + m.mind.g.curious;
  // Include wood picked up this tick, before the next goal refresh.
  const reservedWood = m.carry?.wood && w.works.some(o => !o.done && o.tribe === m.tribe &&
    o.have.wood < o.need.wood && dist(o.p, m.p) <= 0.8);
  if (m.carry?.wood && !reservedWood && !m.asleep && !driven) {
    if ((s.night > 0.5 || m.cold) && !m.skills.has('fire') && r() < dt * 0.004 * bright) discover(w, m, 'fire');
    if (!m.skills.has('hut') && r() < dt * 0.0016 * bright) discover(w, m, 'hut');
    if ((s.night > 0.45 || m.cold || s.hunter) && m.skills.has('fire') && !townAt(w, m.p, 0.16) && !w.fires.some(f => dist(f.p, m.p) < 0.1) && isLand(w, m.p)) { w.fires.push({ p: m.p.slice(), t: DAY * 0.5 }); m.carry = null; m.act = 'build'; m.actT = w.t; m.litAt = w.t; reward(m.mind, 0.6); watchAndCopy(w, m, 'fire', G); }
  }
  if (!m.skills.has('farm') && s.food && !s.food.sea && w.berry[s.food.c] > 0 && m.age > DAY && r() < dt * 0.0012 * bright) discover(w, m, 'farm');
  // a garden only holds so much: a seed with no room is simply eaten
  if (!m.asleep && !driven && m.carry?.seed !== undefined && dist(m.home, m.p) < 0.22 && !townAt(w, m.p) &&      // never in the streets
      r() < dt * 0.3 && isLand(w, m.p)) {
    if (w.bushes.length >= 700 || w.bushes.filter(b => !b.sea && dist(b.p, m.p) < 0.07).length >= 8) {
      m.e = clamp(m.e + 0.1, 0, 1);
    } else {
      addBush(w, m.p, m.carry.seed);
      m.act = 'build'; m.actT = w.t;
      reward(m.mind, 0.4); watchAndCopy(w, m, 'farm', G);
    }
    m.carry = null;
  }
  // the town's own store, when the day has gone badly
  if (!driven && !m.asleep && m.e < 0.45 && w.t - m.actT > 1) {
    const larder = w.granary?.get(m.tribe);
    if (larder && larder.town.food >= 1 && dist(larder.p, m.p) < 0.024) { larder.town.food--; m.e = clamp(m.e + 0.3, 0, 1); m.act = 'eat'; m.actT = w.t; }
  }
  // love
  if (s.mate && !m.asleep && !s.mate.asleep && m.id < s.mate.id && roomFor(w, m) && courted(w, m, s.mate, r(), dt)) {
    const o = s.mate; m.e -= 0.26; o.e -= 0.26; m.bred = o.bred = w.t; m.act = o.act = 'love'; m.actT = o.actT = w.t;
    m.friends.set(o.id, 1); o.friends.set(m.id, 1); reward(m.mind, 0.6); reward(o.mind, 0.6);
    const free = (x, y) => !x.pair || x.pair === y.id || !w.byId.has(x.pair);         // a pair keeps to each other while both live
    if (free(m, o) && free(o, m) && m.pair !== o.id) {
      m.pair = o.id; o.pair = m.id;
      if (!w.firsts.pair) { w.firsts.pair = w.t; log(w, pickOf(w, [`💞 ${m.name} and ${o.name} are the first pair on this world.`, `💞 ${m.name} and ${o.name} have chosen each other. The first pair on this world.`]), m.p, 'first', m.id); }
      else if (m.fav || o.fav) log(w, `★ ${(m.fav ? m : o).name} has found a partner: ${(m.fav ? o : m).name}.`, m.p, 'fav', (m.fav ? m : o).id);
    }
    const kid = makePerson(w, breed(m.mind.g, o.mind.g, r), m.p, [m, o]); kid.e = 0.55; w.born++; if (w.tribeSize) w.tribeSize[kid.tribe] = (w.tribeSize[kid.tribe] || 0) + 1;
    if (m.fav || o.fav) log(w, `★ ${(m.fav ? m : o).name} has a baby: ${kid.name}.`, m.p, 'fav', (m.fav ? m : o).id);
    if (kid.gen > (w.deepest || 1)) { w.deepest = kid.gen; if (kid.gen % 3 === 0) log(w, pickOf(w, [`${kid.name} is born, the first of generation ${kid.gen}.`, `Generation ${kid.gen} begins with a squalling ${kid.name}.`, `${kid.name} opens their eyes: generation ${kid.gen}, and still going.`]), kid.p, 'event'); }
    for (const sk in SKILLS) if ((m.skills.has(sk) || o.skills.has(sk)) && fits(w, kid.mind.g, sk) && r() < 0.7) kid.skills.add(sk);
    newborn(w, kid);
  }
  if (m.e <= 0) { m.hp -= dt * 0.05; m.e = 0; m.cause = 'hunger'; }
  else if (!m.asleep && m.hp > 0 && m.hp < 1 && !(m.sick > w.t) && !(w.war && !w.war.over && w.war.army[m.id]) && !(m.wet && !swims)) m.hp = Math.min(1, m.hp + dt * (w.wells?.some(o => dist(o.p, m.p) < 0.06) ? 0.018 : 0.006));
  if (m.age > m.life) { m.hp = 0; m.cause = 'old age'; }
}

function liveHunter(w, h, dt, G) {
  if (h.dead) return;
  const r = () => rng(w);
  const cap = h.cap || 1;
  h.age += dt; h.e -= dt / DAY * 0.33 * (h.alpha ? 0.5 : 1);
  let prey = null, pd = 0.17 * h.sight, grudged = false;
  around(G.people, h.p, pd * 1.35, (m, d) => { const seen = d / (has(m.mind.g, 'glow') ? 1.35 : 1); if (seen < pd) { prey = m; pd = seen; } });
  if (h.grudge) {                                                                // the alpha goes after whoever hurt it, hungry or not
    const gp = w.t - h.grudge.t < DAY * 2 ? w.byId.get(h.grudge.id) : null;
    if (!gp) h.grudge = null; else if (dist(gp.p, h.p) < 0.4 * h.sight) { prey = gp; grudged = true; }
  }
  let fire = null; for (const f of w.fires) if (dist(f.p, h.p) < 0.1) fire = f;
  for (const f of w.lanterns) if (dist(f.p, h.p) < 0.13) fire = f;
  if (w.walls) for (const o of w.walls) if (dist(o.p, h.p) < (o.kind === 'wall' ? WALL_R + 0.03 : 0.1)) fire = o;
  const hungry = h.e < 0.6 * cap || grudged;
  if (fire && h.bold < 0.9) { const [f, s] = bearing(h, fire.p); turn(h, (s > 0 ? -1 : 1) * dt * 5 * (f > -0.3 ? 1 : 0.2)); }
  else if (prey && hungry) { const [f, s] = bearing(h, prey.p); turn(h, clamp(Math.atan2(s, f), -1, 1) * dt * 3); }
  else turn(h, (r() - 0.5) * dt * 4);
  h.v = (prey && hungry ? 0.027 : 0.013) * h.sp;
  if (move(w, h, h.v * dt, false)) h.walk += h.v * dt * 700;
  if (prey && hungry && dist(prey.p, h.p) < 0.016) {
    const spiny = has(prey.mind.g, 'spikes'); if (spiny) h.e -= dt * 0.35;
    prey.hp -= dt * (spiny ? 0.35 : 0.9) * (h.alpha ? 1.2 : 1) * (prey.roof ? 0.4 : 1) * (prey.skills.has('shield') ? 0.7 : 1); prey.cause = h.alpha ? 'the alpha prowler' : 'a prowler'; prey.act = 'hurt'; prey.actT = w.t; prey.asleep = false; reward(prey.mind, -0.12);
    if (prey.hp <= 0 && !prey.slain) {
      prey.slain = true; h.e = Math.min(cap, h.e + 0.5);
      if (h.alpha) {
        h.kills++; h.sp = Math.min(1.4, h.sp + 0.03);
        if (h.kills === 1 || h.kills % 3 === 0) log(w, h.kills === 1 ? `🐺 The alpha prowler took ${prey.name}.` : `🐺 The alpha prowler has killed ${h.kills} now, and it is getting faster.`, prey.p, 'drama');
      }
    }
  }
  if (!h.alpha && h.e > 0.82 && h.age > DAY && w.t - h.bred > DAY && w.hunters.length < MAXH && w.people.length > 40) { h.bred = w.t; h.e -= 0.35; makeHunter(w, h.p, h); }
  if (h.e <= 0 || h.age > h.life) h.dead = true;
}

export function step(w, dt) {
  const previousSecond = Math.floor(w.t);
  w.t += dt; w.tick++; w.fast = dt > 0.06;                            // fast-forward and catch-up use long steps: look around a little less
  if (w.pending && w.pending.length) { const due = w.pending.filter(o => w.t >= o.at); if (due.length) { w.pending = w.pending.filter(o => w.t < o.at); for (const o of due) impact(w, o.p); } }
  if (w.storm) {                                                           // bolts keep falling, never on anybody
    const st = w.storm;
    while (w.t >= st.next && st.next < st.until) {
      st.next += 0.4 + rng(w) * 0.5;
      for (let k = 0; k < 6; k++) { const q = nearbyLand(w, st.p, 0.45); if (!w.people.some(o => dist(o.p, q) < 0.05)) { youStrike(w, q); break; } }
    }
    if (w.t >= st.until) w.storm = null;
  }
  const G = { people: grid(w.people), hunters: grid(w.hunters), bushes: grid(w.bushes), drops: grid(w.drops), rocks: grid(w.rocks), finds: grid(w.finds) };
  for (let i = 0, n = w.people.length; i < n; i++) liveOne(w, w.people[i], dt, G);
  for (let i = 0, n = w.hunters.length; i < n; i++) liveHunter(w, w.hunters[i], dt, G);
  if (w.war) warStep(w, dt, G);
  if (w.boats.length) boatStep(w, dt, G);
  // nobody stands inside anybody else
  for (const m of w.people) if (!(m.held > w.t) && (w.tick + m.id) % 10 === 0) m.p = stopAt(w, m.p, m.p);
  for (const m of w.people) around(G.people, m.p, 0.013, (o, d) => {
    if (o === m || m.held > w.t) return;
    const v = [m.p[0] - o.p[0], m.p[1] - o.p[1], m.p[2] - o.p[2]], n = Math.hypot(v[0], v[1], v[2]);
    const dir = n > 1e-6 ? v.map(a => a / n) : m.id < o.id ? m.h : o.h, push = (0.013 - d) * Math.min(1, dt * 9) * 0.5;
    const q = [m.p[0] + dir[0] * push, m.p[1] + dir[1] * push, m.p[2] + dir[2] * push], l = Math.hypot(q[0], q[1], q[2]);
    q[0] /= l; q[1] /= l; q[2] /= l;
    if (!has(m.mind.g, 'swim') && !m.raft && !isLand(w, q)) return;
    m.p = stopAt(w, m.p, q); const k = dot(m.h, q); m.h = norm([m.h[0] - q[0] * k, m.h[1] - q[1] * k, m.h[2] - q[2] * k]);
  });
  // the departed
  let gone = false;
  for (const m of w.people) if (m.hp <= 0) {
    gone = true; w.byId.delete(m.id); w.died++; w.fx.push({ k: 'soul', p: m.p.slice(), t: w.t, hue: m.mind.g.hue });
    if (m.kids >= 5 || m.fav) log(w, (m.fav ? '★ ' : '') + pickOf(w, [`${m.name} died of ${m.cause}, leaving ${m.kids} children.`, `${m.name} is gone, taken by ${m.cause}. ${m.kids} children carry on.`, `The world is quieter without ${m.name} (${m.cause}). ${m.kids} children remember.`]), m.p, m.fav ? 'fav' : 'life');
    if (m.cause === 'a sickness' && w.plague) w.plague.dead++;
    const mate = m.pair && w.byId.get(m.pair);                     // whoever is left behind feels it
    if (mate && mate.hp > 0 && mate.pair === m.id) {
      mate.pair = 0; reward(mate.mind, -0.6); mate.act = 'hurt'; mate.actT = w.t;
      if (mate.fav || (m.kids >= 5 && w.t - (w.widowAt ?? -1e9) > DAY * 2)) { if (!mate.fav) w.widowAt = w.t; log(w, (mate.fav ? '★ ' : '') + pickOf(w, [`${mate.name} lost their partner, ${m.name}.`, `${mate.name} sits a long while where ${m.name} used to be.`, `${mate.name} is alone now. ${m.name} is gone.`]), mate.p, mate.fav ? 'fav' : 'drama', mate.id); }
    }
    // grief is also a lesson: those close by learn that this was bad
    around(G.people, m.p, 0.08, o => { if (o !== m && o.hp > 0 && (o.friends.get(m.id) || 0) > 0.3) { reward(o.mind, -0.4); o.act = 'hurt'; o.actT = w.t; } });
  }
  if (gone) w.people = w.people.filter(m => m.hp > 0);
  if (w.drive && !w.byId.has(w.drive.id)) w.drive = null;
  if (w.hunters.some(h => h.dead)) w.hunters = w.hunters.filter(h => !h.dead);
  // the land grows back
  const wet = w.wet && w.wet.until > w.t ? w.wet : null, dry = w.dry && w.dry.until > w.t ? w.dry : null;
  for (const b of w.bushes) {
    if (b.tree || b.n >= 3) continue;
    const irrigated = irrigates(w, b);
    if (!irrigated && dry && dist(dry.p, b.p) < 0.35) continue;
    const ring = w.stones.some(o => o.n >= 8 && dist(o.p, b.p) < 0.14);
    const rain = wet && dist(wet.p, b.p) < 0.35;
    // Rain and irrigation share a water bonus. Land improvements add to it.
    const growth = 1 + (ring ? 1 : 0) + (b.garden ? 1.5 : 0) + (rain ? 2 : irrigated ? 1 : 0);
    b.t += dt * growth;
    if (b.t > DAY * 0.12) {
      b.t = 0;
      if (light(w, b.p) > -0.2) b.n++;
    }
  }
  if (w.drops.length) w.drops = w.drops.filter(d => !d.gone && w.t - d.t < DAY * 0.4);
  if (w.fires.length) { for (const f of w.fires) f.t -= dt; w.fires = w.fires.filter(f => f.t > 0); }
  if (w.voices.length) w.voices = w.voices.filter(v => w.t - v.t < 2.2);
  if (w.fx.length) w.fx = w.fx.filter(f => w.t - f.t < 2.5);
  if (w.lanterns.length) w.lanterns = w.lanterns.filter(f => w.t - f.t < 22);
  if (w.t > w.season) seasonTurns(w);
  // Background catch-up uses longer steps. Camp maintenance follows world time.
  const second = Math.floor(w.t);
  if (previousSecond === second) return;
  if (second % 10 === 0) census(w);
  favWatch(w, G);
  if (second % 5 === 0) {
    planWorks(w);
    for (const r of w.rocks) if (r.n < 3 && (r.t += 5) > DAY * 0.5) { r.n++; r.t = 0; }
    if (w.finds.some(f => f.gone)) w.finds = w.finds.filter(f => !f.gone);
  }
  if (second % 10 === 0 && w.finds.length < 40 && rng(w) < 0.3) { for (let k = 0; k < 15; k++) { const p = randomPoint(() => rng(w)); if (isLand(w, p) && !w.people.some(m => dist(m.p, p) < 0.3)) { w.finds.push({ p, kind: (rng(w) * FINDS.length) | 0 }); break; } } }
  if (second % 20 === 0) {
    prune(w);
    if (!w.hunters.some(h => h.alpha) && w.people.length > 45 && w.t - (w.alphaAt ?? -1e9) > DAY * 4 && ((w.slain || 0) >= (w.alphaSlain || 0) + 3 || w.t - (w.alphaAt ?? 0) > DAY * 16) && rng(w) < 0.5) spawnAlpha(w);
    for (const k in w.feuds) { const f = w.feuds[k]; if (w.t - f.t > DAY * 3) { if (f.n >= 3) log(w, pickOf(w, [`🕊️ The fighting between ${k.split('|').join(' and ')} has died down.`, `🕊️ ${k.split('|').join(' and ')} have stopped throwing punches. For now.`]), f.p, 'drama'); delete w.feuds[k]; } }
    if (w.plague && w.t - w.plague.t > 5 && !w.people.some(m => m.sick > w.t)) { const p = w.plague; w.plague = null; log(w, pickOf(w, [`☠️ The sickness has passed. ${p.ill} fell ill, ${p.dead ? p.dead + ' did not get better' : 'and everyone got better'}.`, `☠️ The fever is over. ${p.ill} caught it; ${p.dead ? p.dead + ' will not wake' : 'every one of them lived'}.`]), p.p, 'drama'); }
    if (w.hunters.length < 2) { let p, k = 0; do p = randomPoint(() => rng(w)); while (k++ < 80 && (!isLand(w, p) || w.people.some(m => dist(m.p, p) < 0.3))); makeHunter(w, p); }
    wordNews(w);
  }
}

// say when a place settles on a word, and again only if it truly changes: never a running commentary
function wordNews(w) {
  for (const v of dialects(w)) for (let mn = 0; mn < 2; mn++) {
    const word = v.words[mn]; if (word < 0 || w.t - w.talkAt < DAY * 2) continue;
    const where = v.p.map(x => Math.round(x * 3)).join() + ':' + mn, was = w.talk[where];
    if (was && (was[0] === word || w.t - was[1] < DAY * 8)) continue;
    w.talk[where] = [word, w.t]; w.talkAt = w.t;
    log(w, `Around ${v.name}, “${WORDS[word]}” now means ${MEANINGS[mn]}.`, v.p, 'word');
  }
}
// ---------- evolution, and telling you about it ----------
function newborn(w, kid) {
  const g = kid.mind.g;
  for (const t of traitList(g.traits)) if (!w.firsts['t:' + t.key]) { w.firsts['t:' + t.key] = w.t; log(w, `${kid.name} was born with ${t.name}. Nobody here has ever had that.`, kid.p, 'evo', kid.id); }
  if (g.n > w.maxN) { const jump = g.n - w.maxN; w.maxN = g.n; if (jump > 2) log(w, `${kid.name} was born a genius: ${g.n} neurons, far more than anyone before.`, kid.p, 'evo', kid.id); else if (g.n % 2 === 0) log(w, `${kid.name} was born with the biggest brain yet: ${g.n} neurons.`, kid.p, 'evo', kid.id); }
}
export function census(w) {
  const n = w.people.length || 1, tr = TRAITS.map(() => 0), kinds = new Map();
  let br = 0, sp = 0, le = 0, si = 0, mx = 0;
  for (const m of w.people) {
    const g = m.mind.g; br += g.n; mx = Math.max(mx, g.n); sp += g.speed; le += g.learn; si += g.size;
    if (!g.traits) continue;
    for (let t = 0; t < TRAITS.length; t++) if (g.traits & (1 << t)) tr[t]++;
    let k = kinds.get(g.traits); if (!k) kinds.set(g.traits, k = []); k.push(m);
  }
  w.tribeSize = {}; for (const m of w.people) w.tribeSize[m.tribe] = (w.tribeSize[m.tribe] || 0) + 1;
  w.hist.push({ t: Math.round(w.t), n: w.people.length, br: r3(br / n), mx, sp: r3(sp / n), le: r3(le / n), si: r3(si / n), tr });
  if (w.hist.length > 240) w.hist = w.hist.filter((_, i) => i % 2 === 0 || i > 232);
  // enough of them alike, and they are a kind of their own
  for (const [mask, list] of kinds) {
    if (list.length < 6 || w.kinds[mask]) continue;
    const elder = list.reduce((a, b) => (b.age > a.age ? b : a));
    w.kinds[mask] = { name: elder.name, t: w.t, id: elder.id };
    log(w, `A new kind of people: ${elder.name}'s kind, with ${traitList(mask).map(t => t.name).join(' and ')}.`, elder.p, 'kind', elder.id);
  }
  // an idea lives only as long as somebody who has it
  // only something that had caught on is worth mourning: a thought that dies with its first thinker passes quietly
  const wk = {}; w.wk = wk; w.lit = w.people.some(m => m.skills.has('writing'));
  for (const i of IDEAS) {
    if (!w.firsts[i.key]) continue;
    const know = w.people.reduce((a, m) => a + (m.skills.has(i.key) ? 1 : 0), 0);
    wk[i.key] = know > 0; if (know >= 5) w.firsts['wide:' + i.key] ||= w.t;
    else if (!know && w.firsts['wide:' + i.key]) { delete w.firsts['wide:' + i.key]; w.firsts['lost:' + i.key] = w.t; log(w, `Nobody alive knows how to ${i.can} any more.`, null, 'evo'); }
  }
  TRAITS.forEach((t, i) => { if (tr[i] >= 25 && !w.firsts['s:' + t.key]) { w.firsts['s:' + t.key] = w.t; const m = w.people.find(m => has(m.mind.g, t.key)); log(w, `${t.name[0].toUpperCase() + t.name.slice(1)} ${/s$/.test(t.name) ? 'are' : 'is'} spreading: ${tr[i]} people now.`, m.p, 'evo', m.id); } });
}
// keep family records for the living and five generations behind them
function prune(w) {
  const keep = new Set(); let edge = w.people.map(m => m.id);
  for (let depth = 0; depth < 6 && edge.length; depth++) {
    const next = [];
    for (const id of edge) { if (keep.has(id) || !w.fam[id]) continue; keep.add(id); const f = w.fam[id]; if (f[1]) next.push(f[1], f[2]); }
    edge = next;
  }
  for (const k of Object.values(w.kinds)) keep.add(k.id);
  for (const id in w.fam) if (!keep.has(+id)) delete w.fam[id];
}
// now and then the world changes under them, and what they learned is wrong
function seasonTurns(w) {
  const was = w.berry.indexOf(Math.min(...w.berry)), now = (was + 1 + ((rng(w) * 3) | 0)) % 4;
  w.berry[was] = 0.8; w.berry[now] = -1; w.season = w.t + DAY * (5 + rng(w) * 3);
  log(w, `The land has turned. ${COLORS[now][0].toUpperCase() + COLORS[now].slice(1)} berries make people sick now, and ${COLORS[was]} ones are good. Nobody knows yet.`, null, 'season');
}
// your gifts: they keep them, and their children may be born with them
export function youGift(w, m, key) {
  const g = m.mind.g, t = TRAITS.find(t => t.key === key);
  if (key === 'heal') { m.hp = 1; m.e = 1; m.cause = null; }
  else if (key === 'life') m.life += DAY * 3;
  else if (key === 'brain') { g.n = Math.min(NHMAX, g.n + 4); m.spark = w.t + 90; w.maxN = Math.max(w.maxN, g.n); log(w, `You grew ${m.name}'s brain to ${g.n} neurons.`, m.p, 'evo', m.id); }
  else { g.traits ^= TI[key]; if (g.traits & TI[key]) { w.firsts['t:' + key] = w.firsts['t:' + key] || w.t; log(w, `You gave ${m.name} ${t.name}.`, m.p, 'evo', m.id); } }
  if (w.fam[m.id]) { w.fam[m.id][4] = g.traits; w.fam[m.id][5] = g.n; }
  m.act = 'happy'; m.actT = w.t; m.asleep = false; w.fx.push({ k: 'idea', p: m.p.slice(), t: w.t });
}

// ---------- villages and what their words mean ----------
export function dialects(w) {
  const groups = [];
  for (const m of w.people) {
    let g = groups.find(g => dist(g.p, m.p) < 0.42);
    if (!g) groups.push(g = { p: m.p.slice(), list: [] });
    g.list.push(m);
  }
  return groups.filter(g => g.list.length >= 5).map(g => {
    const elder = g.list.reduce((a, b) => (b.age > a.age ? b : a)), words = MEANINGS.map((_, mn) => {
      let best = -1, bv = g.list.length * 0.3;
      for (let k = 0; k < WORDS.length; k++) { let s = 0; for (const m of g.list) if (meaningOf(m.mind, k) === mn) s++; if (s > bv) { bv = s; best = k; } }
      return best;
    });
    const mid = [0, 1, 2].map(i => g.list.reduce((a, m) => a + m.p[i], 0)), l = Math.hypot(...mid) || 1;
    return { members: g.list.map(m => m.id), p: mid.map(a => a / l), n: g.list.length, name: elder.name, key: elder.id, words };
  });
}

// Resolve the same village the player saw. Never substitute a neighboring camp.
export const blessings = {
  advanced: { name: 'Advanced technology', skills: ['fire', 'hut', 'farm', 'basket', 'medicine', 'raft', 'lantern', 'drum', 'stones'] },
  coast: { name: 'Seafaring', skills: ['raft', 'basket'] },
  care: { name: 'Medicine', skills: ['medicine'] },
  harvest: { name: 'Agriculture', skills: ['farm', 'basket', 'stones'] },
};

export function villagePower(w, key, power) {
  const village = dialects(w).find(v => v.key === key);
  if (!village) return { error: 'This village has dispersed.' };
  const people = village.members.map(id => w.byId.get(id));
  const name = village.name + '’s village';
  if (power === 'pump') {
    const camps = new Map();
    for (const m of people) if (m.tribe) camps.set(m.tribe, (camps.get(m.tribe) || 0) + 1);
    const tribe = [...camps].sort((a,b) => b[1] - a[1])[0]?.[0];
    if (!tribe) return { error: 'This village needs a settled camp first.' };
    const town = townOf(w, tribe); if (!town) return { error: 'This village needs a settled camp first.' };
    const existing = w.works.find(o => o.town === town.id && o.kind === 'pump');
    if (existing) return { p: existing.p, text: existing.done ? 'The wind pump is running.' : 'Work on the pump is underway.' };
    const work = startBuilding(w, town, 'pump', 'You gave them plans for irrigation.');
    if (!work) return { error: 'No clear, dry site near this village.' };
    w.fx.push({ k: 'lift', p: work.p.slice(), t: w.t });
    return { p: work.p, text: name + ' received wind pump plans. They need 3 wood and 2 stone.' };
  }
  const gift = Object.hasOwn(blessings, power) && blessings[power];
  if (!gift && power !== 'restore') return { error: 'Unknown village power.' };
  let changed = 0;
  for (const m of people) {
    if (gift) {
      const lessons = gift.skills.filter(k => !m.skills.has(k));
      if (!lessons.length) continue;
      for (const k of lessons) {
        m.skills.add(k);
        teachUse(m, k, 1);
        w.firsts[k] ??= Math.max(w.t, Number.EPSILON);
        delete w.firsts['lost:' + k];
      }
    } else {
      if (m.hp >= 1 && m.e >= 1 && !(m.sick > w.t)) continue;
      m.hp = m.e = 1;
      m.cause = null;
      if (m.sick > w.t) { m.sick = 0; m.immune = w.t + DAY * 3; }
    }
    m.act = gift ? 'idea' : 'happy';
    m.actT = w.t;
    if (changed < 10) w.fx.push({ k: 'idea', p: m.p.slice(), t: w.t });
    changed++;
  }
  if (!changed) return { error: gift ? 'Everyone here knows these skills already.' : 'Everyone here is healthy and fed.' };
  const text = gift ? name + ' received ' + gift.name.toLowerCase() + '. ' + changed + ' learned new skills.'
    : 'You restored health and energy to ' + changed + ' in ' + name + '.';
  log(w, text, village.p, gift ? 'evo' : 'event');
  return { text, p: village.p, changed };
}

// ---------- keeping it ----------
const r3 = v => Math.round(v * 1000) / 1000, arr = a => Array.from(a, r3);
export function serialize(w) {
  return JSON.stringify({ v: 6, towns: w.towns, townId: w.townId, wet: w.wet, dry: w.dry, pending: w.pending, storm: w.storm,
    drops: w.drops.filter(d => !d.gone), lanterns: w.lanterns, need: w.need, splitAt: w.splitAt, feuds: w.feuds, slain: w.slain, alphaAt: w.alphaAt, alphaSlain: w.alphaSlain, plague: w.plague, war: w.war, peaceUntil: w.peaceUntil, rub: w.rub, truce: w.truce, boats: w.boats.map(b => ({ ...b, crew: [], state: 'moored', target: undefined, p: b.sea })), boatId: w.boatId, stones: w.stones, talk: w.talk, talkAt: w.talkAt, evo: w.evo, fam: w.fam, hist: w.hist, kinds: w.kinds, maxN: w.maxN, season: w.season, seed: w.seed, rs: w.rs, t: w.t, nextId: w.nextId, born: w.born, died: w.died, tick: w.tick, firsts: w.firsts, deepest: w.deepest, berry: w.berry, camps: w.camps, news: w.news.slice(-60),
    bushes: w.bushes.map(b => [...arr(b.p), b.c, b.n, b.tree ? 1 : 0, r3(b.size), b.sea ? 1 : 0, b.garden ? 1 : 0, b.t || 0]), works: w.works, rocks: w.rocks.map(r => ({ p: r.p.map(r3), n: r.n, t: r.t || 0 })), finds: w.finds.filter(f => !f.gone), workAt: w.workAt, findAt: w.findAt, huts: w.huts, fires: w.fires, hunters: w.hunters,
    people: w.people.map(m => { const g = m.mind.g; const bo = m.onBoat && w.boats.find(b => b.id === m.onBoat); return { ...m, ...(bo ? { p: bo.land, wet: false, raft: false } : null), onBoat: 0, boat: 0, cs: undefined, hold: undefined, anchor: undefined, wander: undefined, noTask: undefined, goal: undefined, job: undefined, recall: null, drum: 0, dance: 0, said: null, heard: null, youSaid: null, pretend: undefined, mind: undefined, friends: [...m.friends].slice(-8), skills: [...m.skills],
      g: { ...g, w: packBorn(g) }, w: pack(m.mind.w), wo: pack(m.mind.wo), q: arr(m.mind.q), lex: arr(m.mind.lex) }; }) });
}
// what someone was born with never changes, so it is packed once
const born = new WeakMap();
const packBorn = g => { let s = born.get(g.w); if (!s) born.set(g.w, s = pack(g.w)); return s; };
// older worlds had fewer senses (26, then 28) and no way to use a tool: make room for the new ones, silent
const N2 = 26, IH2 = N2 * 8, HH2 = IH2 + NHMAX * N2, HO2 = HH2 + NHMAX * NHMAX, NW2 = HO2 + 8 * NHMAX;
function widen(flat, nIn = 26) {
  const nOut = nIn >= 30 ? 9 : 8, w = new Float32Array(NW), IH0 = nIn * nOut, HH0 = IH0 + NHMAX * nIn, HO0 = HH0 + NHMAX * NHMAX, NW0 = HO0 + nOut * NHMAX;
  for (let a = 0; a < nOut; a++) for (let i = 0; i < nIn; i++) w[a * NIN + i] = flat[a * nIn + i];
  if (flat.length === NW0) { for (let k = 0; k < NHMAX; k++) for (let i = 0; i < nIn; i++) w[IH + k * NIN + i] = flat[IH0 + k * nIn + i]; w.set(flat.subarray(HH0, HO0), HH); w.set(flat.subarray(HO0, NW0), HO); }
  return w;
}
// ...and give them the faint nudge toward a remembered meal (worlds before v3), the usual guesses about when to use a tool (before v4), and the pull toward work and finds (before v5)
const nudge = (w, v) => {
  if (v < 3) { w[0 * NIN + 26] = 1; w[1 * NIN + 27] = 0.4; }
  if (v < 4) for (const [s, val] of USE_BASE) w[USEI * NIN + SENSES.indexOf(s)] = s === 'always' ? val : val * 1.15;
  if (v < 5) for (const [s, a, val] of INSTINCT5) w[ACTS.indexOf(a) * NIN + SENSES.indexOf(s)] += val;
  if (v < 6) for (const [s, a, val] of INSTINCT6) w[ACTS.indexOf(a) * NIN + SENSES.indexOf(s)] += val;
  return w;
};
// worlds made by the very first release had a fixed twelve neurons: move them into the new shape
function oldBrain(flat) {
  const w = new Float32Array(NW2);
  w.set(flat.slice(0, IH2));
  for (let k = 0; k < 12; k++) { for (let i = 0; i < N2; i++) w[IH2 + k * N2 + i] = flat[208 + k * N2 + i]; for (let j = 0; j < 12; j++) w[HH2 + k * NHMAX + j] = flat[520 + k * 12 + j]; for (let a = 0; a < 8; a++) w[HO2 + a * NHMAX + k] = flat[664 + a * 12 + k]; }
  return w;
}
export function deserialize(str) {
  const d = JSON.parse(str); if (![1, 2, 3, 4, 5, 6].includes(d.v)) throw new Error('not a world');
  const old = d.v === 1, w = { fam: {}, hist: [], kinds: {}, evo: [], maxN: old ? 12 : 5, season: d.t + DAY * 5, talk: {}, talkAt: 0, stones: [], splitAt: -1e9, feuds: {}, slain: 0, works: [], workAt: {}, findAt: 0, drops: [], lanterns: [], boats: [], rub: {}, truce: {}, ...d, byId: new Map(), voices: [], fx: [], you: null };
  for (const k of Object.keys(w.firsts)) if (/^w\d:/.test(k)) delete w.firsts[k];   // earlier worlds kept one note per word forever
  w.bushes = d.bushes.map(a => ({ p: [a[0], a[1], a[2]], c: a[3], n: a[4], t: a[9] ?? 0, tree: !!a[5], size: a[6], sea: !!a[7], garden: !!a[8] }));
  w.people = d.people.map(o => {
    const early = d.v < 6, nIn = d.v === 5 ? 39 : d.v === 4 ? 30 : d.v === 3 ? 28 : 26, born = old ? oldBrain(o.g.w) : unpack(o.g.w);
    const g = { ...o.g, ...(old ? { n: 12, traits: 0 } : null), w: early ? nudge(widen(born, nIn), d.v) : born }, mind = newMind(g, () => 0.5);
    const now = old ? o.w : unpack(o.w); mind.w.set(early ? nudge(widen(now, nIn), d.v).subarray(0, SKIP) : now); if (!old) mind.wo.set(unpack(o.wo)); mind.q.set(o.q); mind.lex.set(o.lex);
    if (g.n < NSTART) { for (let k = g.n; k < NSTART; k++) for (let a = 0; a < ACTS.length; a++) { g.w[HO + a * NHMAX + k] *= 0.5; mind.wo[a * NHMAX + k] *= 0.5; } g.n = NSTART; }   // worlds from before: nobody is left with a tiny head
    const m = { mem: [], stash: 0, recall: null, hits: 0, misses: 0, ...o, mind, friends: new Map(o.friends), skills: new Set(o.skills) }; delete m.g; delete m.w; delete m.wo; delete m.q; delete m.lex;
    w.byId.set(m.id, m); if (!w.fam[m.id]) record(w, m); return m;
  });
  for (const m of w.people) {                                                // worlds from before families: tribes by who lived where
    if (m.pa === undefined) m.pa = w.fam[m.id]?.[1] || 0;
    if (m.grown === undefined) m.grown = m.age > DAY * 0.7 || !m.pa;
    if (!m.tribe) { const o = w.people.find(o => dist(o.home, m.home) < 0.2); m.tribe = o ? o.name : m.name; }
  }
  w.tribeSize = {}; for (const m of w.people) w.tribeSize[m.tribe] = (w.tribeSize[m.tribe] || 0) + 1;
  for (const b of w.boats) { b.crew = []; b.state = 'moored'; b.wait = w.t + 5; b.p = b.sea.slice(); }
  if (!d.rocks) w.rocks = seedRocks(w); else w.rocks = d.rocks.map(r => ({ t: 0, ...r }));
  if (!d.finds) w.finds = seedFinds(w);
  if (!d.towns) migrate(w);
  rebuildSolids(w);
  return w;
}
