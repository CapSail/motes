// MOTES engine. Pure JS, no DOM. One world per page.
//
// What makes it deep, in one paragraph: every mote has a *brain*: a small recurrent neural net whose
// topology and weights are its genome (NEAT-style: nodes get added, connections get added/removed,
// crossover matches connections by innovation key). The brain reads ~45 senses (food, other motes, kin,
// walls, three chemical channels with gradients, temperature, toxin, light, its own energy, a clock) and
// drives 13 outputs: thrust, turn, bite, emit three chemicals, build wall/farm/nest/granary, dig,
// give-or-take energy, willingness to mate. Nobody wrote what the chemicals mean, what the granary is for,
// or whether taking energy from a neighbour is a good idea. Evolution decides.

import { PACK } from './founders.js';
import { KIND_MOD, KIND, tribe } from './names.js';
import { jOpen, jClose, jForget, jAdd, jStat, jEat, jCheat, jDeath, jBirth, jTick } from './journal.js';
import { featInit, featStep } from './features.js';
import { hooks } from './hooks.js';
import { rollCustoms, OLD_GUT } from './customs.js';
import { housesInit } from './houses.js';
import { cityInit } from './city.js';
import { initGrowth } from './hill-life.js';
import { callRain, SOIL, CAPACITY, LAYOUTS, GROUND, bareHill, buryRocks, carve, foodSpot, livingSpot, openSoil, fillSoil, setMark, linkMarks, isDigger, roomToDig } from './hill.js';
import './spoil.js';
import { setWater, copyWater, putWater, wetAt, ALGAE, aquaticBite } from './water.js';
import { ecoInit, ecoDerive, ecoChain, ecoMates, ecoBegin, ecoScan, ecoMob, ecoReflex, ecoAct, ecoBuilt, ecoBitten, ecoBlood, ecoGraze, ecoRest, ecoCanBreed, ecoStep, ecoSample, ecoSoil, ecoLand, ecoSave, ecoLoad, layEgg, roleOf, ecoSite, ecoOurs, ecoKin, ecoReady, TOWN, PEST, GROOM, HUNT } from './eco.js';
export const R = 700;                    // dish radius
export const CELL = 14;                  // structure/field grid cell
export const GN = Math.ceil((2 * R) / CELL);
export const HS = 48;                    // spatial hash cell
export const HN = Math.ceil((2 * R) / HS) + 1;
export const DAY = 200;                  // seconds per day

// ---------- inputs / outputs ----------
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
export const PART_AT = 0.64;
export const BODY_PLANS = [0, 1, 2, 3, 4, 5, 9, 10, 11];      // 6, 7 and 8 belong to parasites, egg thieves and shelled homebodies
export const PARTS = {
  sting: ['Stinger', 'A jointed tail with a venom sac and a hooked barb. Anything that bites this creature (or that it bites) is poisoned for a few seconds. Costs energy to keep.'],
  camo: ['Camouflage', 'Faded, mottled skin. While it moves slowly, others only notice it from much closer. Costs energy to keep.'],
  jet: ['Speed boost', 'A water-powered kick. A burst of speed to escape a threat or run down prey, paid for with a lot of energy.'],
};
export const TOOLS = ['claw', 'spear', 'club', 'pincer', 'scoop', 'rake'];
export const TOOL_INFO = [
  'Claws: hooked talons that make bites land far more often.',
  'Spear: a long barbed bone spike that reaches prey from further away.',
  'Club: a swollen knuckled fist, knobbed with bone, that gets through armor.',
  'Pincers: fleshy snapping jaws that grab food quickly, so each pellet gives more.',
  'Scoop: a webbed hand that cups food from further away.',
  'Rake: long spindly fingers that drag in food from a long way off.',
];

// ---------- rng (seedable, serialisable) ----------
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

// ---------- names ----------
const SYL = ['bo', 'zu', 'mi', 'ka', 'lo', 'pi', 'ta', 'ne', 'gu', 'fi', 'ra', 'so', 'vi', 'wu', 'de', 'ya', 'qui', 'zo', 'mo', 'li', 'nu', 'be', 'cha', 'dro', 'fle', 'gri', 'sha', 'tri', 'plo', 'ski'];
// creatures get American names: a first name, and children carry their parent's last name, so families are easy to spot
const FIRST = ('James Mary Robert Patricia John Jennifer Michael Linda William Elizabeth David Barbara Richard Susan Joseph Jessica Thomas Sarah Charles Karen Christopher Lisa Daniel Nancy Matthew Betty Anthony Sandra Mark Ashley Donald Kimberly Steven Emily Paul Donna Andrew Michelle Joshua Carol Kenneth Amanda Kevin Melissa Brian Deborah George Stephanie Edward Rebecca Ronald Laura Timothy Sharon Jason Cynthia Jeffrey Kathleen Ryan Amy Jacob Angela Gary Shirley Nicholas Anna Eric Brenda Jonathan Pamela Stephen Emma Larry Nicole Justin Helen Scott Samantha Brandon Katherine Benjamin Christine Samuel Debra Frank Rachel Gregory Catherine Raymond Carolyn Alexander Janet Patrick Ruth Jack Maria Dennis Heather Jerry Diane Tyler Virginia Aaron Julie Jose Joyce Adam Victoria Henry Olivia Nathan Kelly Douglas Christina Zachary Lauren Peter Joan Kyle Evelyn Walter Judith Ethan Megan Jeremy Cheryl Harold Andrea Keith Hannah Christian Martha Roger Jacqueline Noah Frances Gerald Gloria Carl Ann Terry Teresa Sean Kathryn Austin Sara Arthur Janice Lawrence Jean Jesse Alice Dylan Madison Bryan Doris Joe Abigail Jordan Julia Billy Judy Bruce Grace Albert Denise Willie Amber Gabriel Marilyn Logan Beverly Alan Danielle Juan Theresa Wayne Sophia Roy Marie Ralph Diana Randy Brittany Eugene Natalie Vincent Isabella Russell Charlotte Elijah Rose Louis Alexis Bobby Kayla Philip Buddy Johnny Maggie Cooper Riley Casey Skyler Jamie Taylor Morgan Cody Hunter Brooke Dakota Tucker Sadie Lucy Hazel Ruby Scout Jax Cash Daisy Piper').split(' ');
const LAST = ('Smith Johnson Williams Brown Jones Garcia Miller Davis Rodriguez Martinez Hernandez Lopez Gonzalez Wilson Anderson Thomas Taylor Moore Jackson Martin Lee Perez Thompson White Harris Sanchez Clark Ramirez Lewis Robinson Walker Young Allen King Wright Scott Torres Nguyen Hill Flores Green Adams Nelson Baker Hall Rivera Campbell Mitchell Carter Roberts Gomez Phillips Evans Turner Diaz Parker Cruz Edwards Collins Reyes Stewart Morris Morales Murphy Cook Rogers Gutierrez Ortiz Morgan Cooper Peterson Bailey Reed Kelly Howard Ramos Kim Cox Ward Richardson Watson Brooks Chavez Wood James Bennett Gray Mendoza Ruiz Hughes Price Alvarez Castillo Sanders Patel Myers Long Ross Foster Jimenez Powell Jenkins Perry Russell Sullivan Bell Coleman Butler Henderson Barnes Fisher Vasquez Simmons Romero Jordan Patterson Alexander Hamilton Graham Reynolds Griffin Wallace Moreno West Cole Hayes Bryant Herrera Gibson Ellis Tran Medina Aguilar Stevens Murray Ford Castro Marshall Owens Harrison Fernandez McDonald Woods Washington Kennedy Wells Vargas Henry Chen Freeman Webb Tucker Guzman Burns Crawford Olson Simpson Porter Hunter Gordon Mendez Silva Shaw Snyder Mason Dixon Munoz Hunt Hicks Holmes Palmer Wagner Black Robertson Boyd Rose Stone Salazar Fox Warren Mills Meyer Rice Schmidt Garza Daniels Ferguson Nichols Stephens Soto Weaver Ryan Gardner Payne Grant Dunn Kelley Spencer Hawkins Arnold Pierce Vazquez Hansen Peters Santos Hart Bradley Knight Elliott Cunningham Duncan Armstrong Hudson Carroll Lane Riley Andrews Alvarado Ray Delgado Berry Perkins Hoffman Johnston Matthews Pena Richards Contreras Willis Carpenter Lawrence Sandoval Guerrero George Chapman Rios Estrada Ortega Watkins Greene Nunez Wheeler Valdez Harper Burke Larson Santiago Maldonado Morrison Franklin Carlson Austin Dominguez Carr Lawson Jacobs OBrien Lynch Singh Vega Bishop Montgomery Oliver Jensen Harvey Williamson Gilbert Dean Sims Espinoza Howell Li Wong Reid Hanson Le McCoy Garrett Burton Fuller Wang Weber Welch Rojas Lucas Marquez Fields Park Yang Little Banks Padilla Day Walsh Bowman Schultz Luna Fowler Mejia Davidson Acosta Brewer May Holland Juarez Newman Pearson Curtis Cortez Douglas Schneider Joseph Barrett Navarro Figueroa Keller Avila Wade Molina Stanley Hopkins Campos Barnett Bates Chambers Caldwell Beck Lambert Miranda Byrd Craig Ayala Lowe Frazier Powers Neal Leonard Gregory Carrillo Sutton Fleming Rhodes Shelton Schwartz Norris Jennings Watts Duran Walters Cohen McDaniel Moran Parks Steele McBride Bridges Dudley').split(' ');
// the streets name their own: mob names come up first, everyday American ones fill out the block
const MOB_FIRST = 'Vinny Sal Tony Frankie Nicky Rocco Vito Carmine Paulie Sonny Mickey Joey Louie Dom Enzo Gino Bruno Angelo Rico Dutch Moe Lucky Bugsy Knuckles Lefty Fingers Ace Spike Tank Brick Switch Razor Slim Snake Duke Butch Rocky Frank Eddie Jimmy Mikey Tommy Johnny Vic Nico Marco Luca Roxy Lola Ginger Dottie Peaches Trixie Mona Bonnie Vivian Dolores Flo Mae Stella Rita Kitty Carla Gina Connie Tess Sadie'.split(' ');
const MOB_LAST = 'Russo Moretti Romano Marino Greco Bianchi Ferraro DeLuca Esposito Rizzo Caruso Malone Flynn Sullivan Doyle Quinn Gallo Vitale Corelli Knox Stone Mercer Cross Slade Graves Steele Moran Costello Lombardi Falcone Santoro Barone Cavallo Donnelly'.split(' ');
const pickFrom = (a, b) => { const L = rand() < 0.65 ? a : b; return L[(rand() * L.length) | 0]; };
export function personName(surname) {
  return pickFrom(MOB_FIRST, FIRST) + ' ' + (surname || pickFrom(MOB_LAST, LAST));
}
export function lastNameOf(name) { const p = String(name || '').split(' '); return p.length > 1 ? p.slice(1).join(' ') : ''; }
export function petName() {
  const n = 2 + (rand() < 0.35 ? 1 : 0);
  let s = '';
  for (let i = 0; i < n; i++) s += SYL[(rand() * SYL.length) | 0];
  return s[0].toUpperCase() + s.slice(1);
}
// a kind is a tribe: its title is picked here, and names.js turns it into a phrase for sentences
export function kindName(g, w) {
  const b = g.b, d = b[B.DIET];
  const pool = KIND[b[B.PARA] > 0.8 ? 'para' : b[B.BROOD] > 0.8 ? 'brood' : b[B.PHOTO] > 0.6 ? 'sun' : d > 0.55 ? 'meat' : d > 0.3 ? 'mix' : b[B.BOND] > 0.72 && rand() < 0.5 ? 'club' : 'plant'];
  let name = '';
  for (let i = 0; i < 8; i++) { name = KIND_MOD[(rand() * KIND_MOD.length) | 0] + ' ' + pool[(rand() * pool.length) | 0]; if (!w || ![...w.species.values()].some(s => s.name === name)) break; }
  return name;
}

// ---------- genome ----------
const ckey = (s, d) => s * 1000000 + d;
function cloneG(g) { return { sup: g.sup, temper: g.temper, habit: g.habit, look: g.look, b: Float32Array.from(g.b), h: g.h.slice(), c: g.c.map(c => ({ k: c.k, s: c.s, d: c.d, w: c.w })) }; }

// tiny wiring DSL for hand-made founders: nodes are numbers (inputs/outputs) or strings (hidden)
function wire(body, links) {
  const hid = new Map(), g = { b: Float32Array.from(body), h: [], c: [] };
  const idOf = n => {
    if (typeof n === 'number') return n;
    if (!hid.has(n)) { const id = INNOV++; hid.set(n, id); g.h.push(id); }
    return hid.get(n);
  };
  for (const [s, d, w] of links) { const S = idOf(s), D = idOf(d); g.c.push({ k: ckey(S, D), s: S, d: D, w }); }
  return g;
}
const O = k => OUT_ID + k;

function compile(g) {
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
function runBrain(net, inp) {
  const a = net.act, acc = net.acc, src = net.src, dst = net.dst, w = net.w, nc = net.nc;
  acc.fill(0);
  for (let i = 0; i < NI; i++) a[i] = inp[i];
  for (let c = 0; c < nc; c++) acc[dst[c] - NI] += w[c] * a[src[c]];
  const n = net.nh + NO;
  for (let j = 0; j < n; j++) a[NI + j] = Math.tanh(acc[j]);
}

const BODY_DIFF = [B.PARA, B.BROOD, B.STING, B.CAMO, B.JET, B.ARMS, B.SIZE, B.SPEED, B.SENSE, B.DIET, B.ARMOR, B.PHOTO, B.EFFIC, B.TPREF, B.LIFE, B.FAT, B.SEGS, B.LEN, B.CURL, B.LIMBS];
function dist(a, b) {
  let bd = 0;
  for (let i = 0; i < BODY_DIFF.length; i++) bd += Math.abs(a.b[BODY_DIFF[i]] - b.b[BODY_DIFF[i]]);
  bd /= BODY_DIFF.length;
  let hd = Math.abs(a.b[B.HUE] - b.b[B.HUE]); hd = Math.min(hd, 1 - hd);
  const mb = new Map(); for (const c of b.c) mb.set(c.k, c.w);
  let match = 0, wd = 0;
  for (const c of a.c) { const w2 = mb.get(c.k); if (w2 !== undefined) { match++; wd += Math.abs(c.w - w2); } }
  const total = a.c.length + b.c.length - match || 1;
  const miss = 1 - match / total;
  return 1.6 * bd + 0.8 * hd + 0.7 * miss + (match ? 0.12 * (wd / match) : 0);
}
// geography: the dish is cooler at the top and warmer at the bottom (a fixed gradient on top of weather and anything you paint)
export const GEO = 0.32;
const geoT = y => (GEO * y) / R;
// weather bites in the open; the earth keeps most of it out
const airT = (w, y, t) => (w.hill && y > GROUND ? t * 0.35 : t);
// soil minerals: sunlight alone is not enough. Photosynthesis needs minerals from the soil under you and uses them up; they come back
// slowly from the ground, from waste when anything eats, and from every body that dies. Eating other creatures needs no soil at all.
const NUT = { use: 0.03, regen: 0.001, diff: 0.05, excrete: 0.004, body: 0.35, pellet: 0.015 };
export const NUTRIENTS = NUT;
export const SUN = { k: 0.045 };   // how much energy a mote makes from sunlight per unit of body area (real sunlight is weak)
function giveNut(w, x, y, amt) {
  const i = cidx(x, y); if (i < 0) return;
  const n = w.nut; n[i] = Math.min(1.5, n[i] + amt);
  const q = amt * 0.25; if (i + 1 < n.length) n[i + 1] = Math.min(1.5, n[i + 1] + q); if (i - 1 >= 0) n[i - 1] = Math.min(1.5, n[i - 1] + q); if (i + GN < n.length) n[i + GN] = Math.min(1.5, n[i + GN] + q); if (i - GN >= 0) n[i - GN] = Math.min(1.5, n[i - GN] + q);
}
export const SPLIT = 0.56;
// change a dish's customs (warm, wander, gut); a new stomach is felt by everyone already living there
export function setCustoms(w, c) {
  w.customs = Object.assign({}, w.customs, c);
  if (c.gut !== undefined) for (const m of w.motes.concat((w.eggs || []).map(e => e.m))) { m.pk = w.customs.gut; derive(m); }
}
// a dish a player starts gets customs nobody saw coming, even from the same founders. Challenges and Two Kingdoms keep theirs.
export const freshCustoms = (w, seed) => { if (!w.challenge && !w.realms) setCustoms(w, rollCustoms(seed || Date.now() % 2147483647)); return w; };

function mutateG(g) {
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
function cross(ga, gb) {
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

// ---------- founders ----------
function bodyOf(o) {
  const b = new Float32Array(NB).fill(0.5);
  b[B.GILLS] = 0.2;
  b[B.MUT] = 0.45; b[B.BRAINMUT] = 0.45; b[B.REPRO] = 0.4; b[B.INVEST] = 0.5; b[B.LIFE] = 0.5; b[B.MATURE] = 0.3; b[B.EFFIC] = 0.5;
  b[B.TOXR] = 0.15; b[B.DISR] = 0.2; b[B.ARMOR] = 0.1; b[B.PHOTO] = 0.0; b[B.FAT] = 0.4; b[B.TTOL] = 0.55;
  for (let k = 0; k < 3; k++) b[B.SC_A + k] = 0.5 + (rand() < 0.5 ? -1 : 1) * (0.25 + rand() * 0.25);
  for (let k = B.STYLE; k <= B.GLOW; k++) b[k] = rand();
  b[B.IMT] = rand();
  b[B.ARMS] = rand() * 0.7; b[B.ARMLEN] = rand(); b[B.TOOL] = rand();
  b[B.STING] = rand() * 0.8; b[B.CAMO] = rand() * 0.8; b[B.JET] = rand() * 0.8;
  b[B.PARA] = rand() * 0.7; b[B.BROOD] = rand() * 0.7;
  for (const k in o) b[B[k]] = o[k];
  return b;
}
const WALLAVOID = [[IN.WALL_L, O(OUT.TURN), -1.6], [IN.WALL_R, O(OUT.TURN), 1.6], [IN.WALL_F, O(OUT.TURN), 1.4], [IN.WALL_F, O(OUT.THRUST), -0.7]];
const WANDER = [[IN.NOISE, O(OUT.TURN), 0.9]];
const MATEING = [[IN.ENERGY, O(OUT.MATE), 4.2], [IN.BIAS, O(OUT.MATE), -2.7]];
const FLEE = [[IN.THREAT_S, O(OUT.TURN), -1.8], [IN.THREAT_P, O(OUT.THRUST), 1.1]];          // run from whatever could hurt me
const STALK = [[IN.PREY_S, O(OUT.TURN), 2.0], [IN.PREY_F, O(OUT.THRUST), 0.7], [IN.PREY_P, O(OUT.THRUST), 0.9]];   // chase what I could eat
// family instincts: drift toward friends and family, and feed a hungry relative or friend who is touching me when I am full
const MEMORY = [[IN.MEM_FOOD_S, O(OUT.TURN), 1.0], [IN.MEM_FOOD_F, O(OUT.THRUST), 0.35], [IN.MEM_FOE_S, O(OUT.TURN), -0.5]];
const FAMILY = [
  [IN.FRIEND_S, O(OUT.TURN), 0.5], [IN.FAM_S, O(OUT.TURN), 0.5], [IN.FRIEND_F, O(OUT.THRUST), 0.25],
  [IN.MOTE_REL, 'care', 2.5], [IN.MOTE_FRIEND, 'care', 1.5], [IN.ENERGY, 'care', 2.2], [IN.CONTACT, 'care', 1.5], [IN.MOTE_E, 'care', -2.4], [IN.BIAS, 'care', -4.4], ['care', O(OUT.XFER), 2.2],
];
function grazer(hue) {
  return wire(bodyOf({ STYLE: 0.08, SPIKE: 0.0, EYES: 0.55, FRILL: 0.1, GLOW: 0.2, SIZE: 0.35, SPEED: 0.4, SENSE: 0.45, DIET: 0.04, HUE: hue, SEGS: 0.45, LEN: 0.4, TAPER: 0.6, CURL: 0.5, WAMP: 0.4, WFREQ: 0.4, LIMBS: 0.25, LIMBLEN: 0.4, PATTERN: 0.3, ACCENT: 0.3, ANTENNA: 0.3, FIN: 0.2 }), [
    [IN.BIAS, O(OUT.THRUST), 0.3], [IN.PLANT_F, O(OUT.THRUST), 1.3], [IN.ENERGY, O(OUT.THRUST), -0.6],
    [IN.PLANT_S, O(OUT.TURN), 2.3], [IN.KIN_S, O(OUT.TURN), 0.45],
    ...WANDER, ...WALLAVOID, ...MATEING, ...FAMILY, ...MEMORY, ...FLEE,
    [IN.MOTE_P, 'fl', 2.0], [IN.MOTE_DIET, 'fl', 2.6], [IN.BIAS, 'fl', -3.1],                 // a hungry-looking neighbour close by
    ['fl', 'tl', 2.6], [IN.MOTE_S, 'tl', 2.6], [IN.BIAS, 'tl', -2.6],
    ['fl', 'tr', 2.6], [IN.MOTE_S, 'tr', -2.6], [IN.BIAS, 'tr', -2.6],
    ['tl', O(OUT.TURN), -2.6], ['tr', O(OUT.TURN), 2.6], ['fl', O(OUT.THRUST), 1.3],
  ]);
}
function hunter(hue) {
  return wire(bodyOf({ STYLE: 0.5, SPIKE: 0.7, EYES: 0.8, FRILL: 0.7, GLOW: 0.5, SIZE: 0.7, SPEED: 0.62, SENSE: 0.6, DIET: 0.92, ARMOR: 0.25, HUE: hue, REPRO: 0.3, SEGS: 0.75, LEN: 0.85, TAPER: 0.85, CURL: 0.5, WAMP: 0.75, WFREQ: 0.7, LIMBS: 0.1, LIMBLEN: 0.3, PATTERN: 0.6, ACCENT: 0.8, ANTENNA: 0.1, FIN: 0.8 }), [
    [IN.BIAS, O(OUT.THRUST), 0.25], [IN.MEAT_F, O(OUT.THRUST), 0.9], [IN.MEAT_S, O(OUT.TURN), 1.8],
    ...WANDER, ...WALLAVOID, ...MATEING, ...MEMORY, ...STALK,
    [IN.MOTE_P, 'hu', 2.2], [IN.MOTE_KIN, 'hu', -1.6], [IN.MOTE_SIZE, 'hu', -1.3], [IN.BIAS, 'hu', -1.1],
    ['hu', 'hl', 2.4], [IN.MOTE_S, 'hl', 2.6], [IN.BIAS, 'hl', -2.6],
    ['hu', 'hr', 2.4], [IN.MOTE_S, 'hr', -2.6], [IN.BIAS, 'hr', -2.6],
    ['hl', O(OUT.TURN), 2.4], ['hr', O(OUT.TURN), -2.4], ['hu', O(OUT.THRUST), 1.1],
    [IN.CONTACT, O(OUT.BITE), 1.8], [IN.MOTE_KIN, O(OUT.BITE), -1.9], [IN.BIAS, O(OUT.BITE), -0.7],
  ]);
}
function weaver(hue) {
  return wire(bodyOf({ STYLE: 0.83, SPIKE: 0.2, EYES: 0.3, FRILL: 0.4, GLOW: 0.8, SIZE: 0.4, SPEED: 0.35, SENSE: 0.5, DIET: 0.05, HUE: hue, FAT: 0.7, SEGS: 0.35, LEN: 0.25, TAPER: 0.3, CURL: 0.5, WAMP: 0.3, WFREQ: 0.3, LIMBS: 0.85, LIMBLEN: 0.7, PATTERN: 0.9, ACCENT: 0.5, ANTENNA: 0.9, FIN: 0.1 }), [
    [IN.BIAS, O(OUT.THRUST), 0.25], [IN.PLANT_F, O(OUT.THRUST), 1.2], [IN.PLANT_S, O(OUT.TURN), 2.2], [IN.KIN_S, O(OUT.TURN), 0.4],
    ...WANDER, ...WALLAVOID, ...MATEING, ...MEMORY, ...FLEE,
    [IN.ENERGY, O(OUT.B_NEST), 4.4], [IN.BIAS, O(OUT.B_NEST), -3.3],
    [IN.ENERGY, O(OUT.B_FARM), 4.4], [IN.BIAS, O(OUT.B_FARM), -3.4],
    [IN.ENERGY, O(OUT.B_WALL), 4.4], [IN.BIAS, O(OUT.B_WALL), -3.5], [IN.WALL_F, O(OUT.B_WALL), 1.0],
    [IN.ENERGY, O(OUT.B_GRAN), 4.2], [IN.BIAS, O(OUT.B_GRAN), -3.5],
    ...FAMILY,
    [IN.ON_GRAN, 'sv', 3.0], [IN.ENERGY, 'sv', 3.2], [IN.BIAS, 'sv', -4.6], ['sv', O(OUT.XFER), 2.2],      // on a granary and full: stock it
    [IN.ON_GRAN, 'wd', 3.0], [IN.ENERGY, 'wd', -3.6], [IN.BIAS, 'wd', -0.4], ['wd', O(OUT.XFER), -2.2],   // on a granary and hungry: withdraw
  ]);
}
function scavenger(hue) {
  return wire(bodyOf({ STYLE: 0.33, SPIKE: 0.4, EYES: 0.95, FRILL: 0.2, GLOW: 0.1, SIZE: 0.45, SPEED: 0.5, SENSE: 0.6, DIET: 0.5, HUE: hue, SEGS: 0.6, LEN: 0.55, TAPER: 0.5, CURL: 0.92, WAMP: 0.55, WFREQ: 0.55, LIMBS: 0.5, LIMBLEN: 0.5, PATTERN: 0.75, ACCENT: 0.15, ANTENNA: 0.6, FIN: 0.4 }), [
    [IN.BIAS, O(OUT.THRUST), 0.3], [IN.MEAT_F, O(OUT.THRUST), 1.0], [IN.PLANT_F, O(OUT.THRUST), 0.7],
    [IN.MEAT_S, O(OUT.TURN), 2.2], [IN.PLANT_S, O(OUT.TURN), 1.1], [IN.KIN_S, O(OUT.TURN), 0.3],
    ...WANDER, ...WALLAVOID, ...MATEING, ...MEMORY,
  ]);
}
function drifter(hue) {
  return wire(bodyOf({ STYLE: 0.98, SPIKE: 0.0, EYES: 0.1, FRILL: 0.9, GLOW: 0.95, SIZE: 0.55, SPEED: 0.12, SENSE: 0.25, DIET: 0.0, PHOTO: 0.92, HUE: hue, LIFE: 0.7, SEGS: 0.2, LEN: 0.15, TAPER: 0.2, CURL: 0.4, WAMP: 0.15, WFREQ: 0.2, LIMBS: 1, LIMBLEN: 0.9, PATTERN: 0.1, ACCENT: 0.6, ANTENNA: 0.0, FIN: 0.95 }), [
    [IN.BIAS, O(OUT.THRUST), -0.4], [IN.PLANT_F, O(OUT.THRUST), 0.5], [IN.ENERGY, O(OUT.THRUST), -0.4],
    ...WANDER, ...WALLAVOID, ...MATEING, [IN.LIGHT, O(OUT.MATE), 0.0],
  ]);
}
function wild(hue) {
  const body = bodyOf({ SIZE: 0.2 + rand() * 0.6, SPEED: 0.2 + rand() * 0.6, SENSE: 0.3 + rand() * 0.5, DIET: rand(), HUE: hue, PHOTO: rand() * 0.3, SEGS: rand(), LEN: rand(), TAPER: rand(), CURL: rand(), WAMP: rand(), WFREQ: rand(), LIMBS: rand(), LIMBLEN: rand(), PATTERN: rand(), ACCENT: rand(), ANTENNA: rand(), FIN: rand() });
  const links = [...WALLAVOID, ...MATEING, [IN.BIAS, O(OUT.THRUST), 0.3]];
  const ins = [IN.PLANT_F, IN.PLANT_S, IN.MEAT_F, IN.MEAT_S, IN.MOTE_F, IN.MOTE_S, IN.MOTE_P, IN.KIN_S, IN.CH_A, IN.CH_B, IN.GA_S, IN.CLOCK, IN.NOISE];
  const outs = [OUT.THRUST, OUT.TURN, OUT.BITE, OUT.EMIT_A, OUT.EMIT_B, OUT.B_NEST, OUT.XFER];
  for (let i = 0; i < 14; i++) links.push([ins[(rand() * ins.length) | 0], O(outs[(rand() * outs.length) | 0]), gauss() * 1.2]);
  links.push([IN.PLANT_S, O(OUT.TURN), 1.6], [IN.PLANT_F, O(OUT.THRUST), 0.8]);
  const seen = new Set(), uniq = [];
  for (const l of links) { const k = l[0] + ':' + l[1]; if (!seen.has(k) || l[2] === 0) { seen.add(k); uniq.push(l); } }
  return wire(body, uniq);
}

// ---------- world ----------
// the founding seed that makes the best Day 1 dish (found by scripts/seed-search.mjs)
export const BEST_SEED = 130;
export function createWorld(seed = 1, opts = {}) {
  seedRng(seed); INNOV = 1000;
  const N = GN * GN;
  const w = {
    ver: 1, t: 0, tick: 0, nextId: 1, nextSp: 1,
    motes: [], food: [], species: new Map(),
    st: new Uint8Array(N), hp: new Uint8Array(N), store: new Float32Array(N),
    heat: new Float32Array(N), tox: new Float32Array(N), nut: new Float32Array(N).fill(1), eggs: [], own: new Int32Array(N), terr: new Int32Array(N), challenge: null,
    chem: [new Float32Array(N), new Float32Array(N), new Float32Array(N)],
    deadN: 0, light: 1, tempEv: 0, tempEvLeft: 0, evTimer: 150, bloom: 0, drought: 0, thinkMask: 1,
    log: [], keep: [], lastYear: 0, snap: null, hist: [], fame: {}, favs: [], milestones: {},
    byId: new Map(),
    counters: { friends: 0, grudges: 0, famGifts: 0, inbred: 0, devoted: 0, births: 0, deaths: 0, kills: 0, built: 0, sexual: 0, asexual: 0, newSpecies: 0, extinct: 0, plagues: 0, dug: 0, stolen: 0, shared: 0, stored: 0 },
    maxPop: 600, foodMax: 1500, fert: 1, events: true, mercy: false, shape: 'circle',
    tFood: 0, tStruct: 0, tField: 0, tSample: 0, sick: 0, plagueDead: 0, plagueOn: false,
    hash: { mh: new Int32Array(HN * HN), mn: new Int32Array(4096), fh: new Int32Array(HN * HN), fn: new Int32Array(8192) },
    stats: { pop: 0, species: 0 }, tmp: { stCount: 0 },
  };
  bareHill(w); buryRocks(w, 22); carve(w, opts.layout || 'classic', opts.narrow);     // sky and meadow on top, earth below, a hill already begun
  w.maxPop = CAPACITY; w.foodMax = 1000;           // fungus grows in the dark, so the hill eats well by night too
  ecoSoil(w, seed * 7919 + 11, true);                          // rich valleys and poor flats, different in every dish
  w.customs = rollCustoms(seed * 31 + 5);                      // and its own customs
  for (let i = 0; i < 460; i++) spawnFood(w, null, null, 0, 18);
  // a fresh dish starts from five lineages taken from evolved dishes (smart brains, generation 0), so it survives on any seed;
  // if the pack is missing it falls back to the hand-wired founders
  const usePack = PACK.length >= 8 && !opts.classic;
  let packG = null;
  if (usePack) {
    const info = PACK.map(p => unpackG(p)), pick = f => { const c = info.filter(f); return c[(rand() * c.length) | 0]; };
    const picked = new Set();
    const meat = info.filter(g => g.b[B.DIET] >= 0.3); if (meat.length) picked.add(meat[(rand() * meat.length) | 0]);   // one meat-eating lineage in the mix
    while (picked.size < 5) picked.add(info[(rand() * info.length) | 0]);
    packG = [...picked];
    let mx = 1000; for (const g of packG) for (const id of g.h) if (id > mx) mx = id; INNOV = mx + 1;
  }
  // evolved lineages (including meat-eating ones); the old hand-wired hunters starved within a minute, so they are gone
  const founders = usePack ? packG.map((g, i) => [() => g, 14]) : [
    [grazer, 20], [hunter, 8], [weaver, 14], [scavenger, 12], [drifter, 12], [wild, 8],
  ];
  let hue = rand();
  let family = 0;
  for (const [fn, count] of founders) {
    hue = (hue + 0.17 + rand() * 0.1) % 1;
    const g = fn(hue);
    g.b[B.STYLE] = ((Math.abs(seed) + family++ * 2) % 9 + 0.5) / 9;            // each founding family starts with its own body plan
    const sp = newSpecies(w, g, 0);
    for (let i = 0; i < count; i++) {
      const gg = cloneG(g);
      if (i > 0) mutateG(gg);
      gg.b[B.HUE] = clamp01(hue + (rand() - 0.5) * 0.04);
      const [px, py] = livingSpot(w);
      const m = makeMote(w, gg, px, py, 0, 0);
      m.sp = sp.id; m.e = m.cap * (0.5 + rand() * 0.3); m.age = rand() * m.life * 0.2; m.ln = m.id;
    }
  }
  if (usePack && !opts.plain) for (const [n, kind] of [[8, { role: 'parasite', brain: 'scavenger', diet: 0.35, size: 0.4, speed: 0.65, bond: 0.2, hue: 0.93 }], [6, { role: 'brood', brain: 'scavenger', diet: 0.5, size: 0.42, speed: 0.6, hue: 0.13 }], [6, { brain: 'hunter', diet: 0.7, size: 0.8, speed: 0.68, sense: 0.7, bond: 0.8, arms: 1, tool: 0, hue: 0.02, style: 4 }], [4, { brain: 'hunter', diet: 0.78, size: 0.86, speed: 0.6, sense: 0.65, bond: 0.15, camo: true, arms: 1, tool: 1, hue: 0.78, style: 5 }]]) { const [px, py] = quietSpot(w); spawnDesign(w, px, py, kind, n); }      // a chamber of their own: a point picked blind is usually solid earth
  log(w, 'The hill is seeded: ' + w.motes.length + ' motes.', 'life');
  sample(w);
  return w;
}

// the chamber with the fewest neighbours, so a newly arrived pack has room to find its feet
function quietSpot(w) {
  let best = null, few = Infinity;
  for (const r of w.rooms || []) { const near = w.motes.reduce((n, m) => n + (Math.hypot(m.x - r[0], m.y - r[1]) < 130), 0) + rand(); if (near < few) { few = near; best = r; } }
  if (best) for (let k = 0; k < 30; k++) { const x = best[0] + (rand() - 0.5) * best[2], y = best[1] + (rand() - 0.5) * best[3]; if (!solidAt(w, x, y)) return [x, y]; }
  return livingSpot(w);
}

// ---------- motes ----------
export function derive(m) {
  const b = m.g.b;
  m.r = 2.8 + b[B.SIZE] * 6.2;
  m.maxSp = 12 + b[B.SPEED] * 55;
  // sight/hunting range is now long (50-240); smell (food) reaches a further 50% beyond that
  m.senseR = 50 + b[B.SENSE] * 190;
  m.aff = [(b[B.SC_A] - 0.5) * 2, (b[B.SC_B] - 0.5) * 2, (b[B.SC_C] - 0.5) * 2];
  m.diet = b[B.DIET]; m.armor = b[B.ARMOR]; m.photo = b[B.PHOTO];
  m.maxSp *= 1 - 0.45 * m.photo;                 // plants are slow: sunlight is not a free lunch
  m.cap = 50 + m.r * 16 + b[B.FAT] * 60;
  m.life = 140 + b[B.LIFE] * 340;
  m.matureAge = m.life * (0.05 + 0.2 * b[B.MATURE]);
  m.thr = m.cap * (0.55 + 0.4 * b[B.REPRO]);
  m.invest = 0.25 + 0.5 * b[B.INVEST];
  m.intake = 0.7 + 0.6 * b[B.EFFIC];
  m.plantEff = (1 - Math.pow(m.diet, globalThis.__PK || m.pk || OLD_GUT) * 0.92) * (1 - m.photo * 0.35);     // m.pk: what this dish's stomachs favor (customs.js)
  m.meatEff = 0.08 + 0.92 * m.diet;
  m.tpref = (b[B.TPREF] - 0.5) * 1.2; m.ttol = 0.15 + b[B.TTOL] * 0.6;
  m.toxr = b[B.TOXR]; m.disr = b[B.DISR];
  m.basal = (0.28 + m.r * 0.09 + m.armor * m.r * 0.12 + m.photo * 0.25 + m.toxr * 0.15 + m.disr * 0.12) * (0.8 + 0.5 * b[B.EFFIC]);
  m.hue = b[B.HUE]; m.lobes = 3 + Math.floor(b[B.LOBES] * 5.99);
  // shape -> physics: long bodies run fast but turn slowly, limbs turn well but cost drag, a strong wiggle swims cheaply
  m.segs = 2 + Math.floor(b[B.SEGS] * 7.99); m.lenF = 0.5 + b[B.LEN]; m.taper = b[B.TAPER]; m.curl = (b[B.CURL] - 0.5) * 2;
  m.wamp = b[B.WAMP]; m.wfreq = b[B.WFREQ]; m.limbs = Math.floor(b[B.LIMBS] * 4.99); m.limbLen = b[B.LIMBLEN];
  m.maxSp *= 0.85 + 0.4 * b[B.LEN];
  m.turnRate = 4.5 * (1.25 - 0.5 * b[B.LEN]) * (0.8 + 0.1 * m.limbs);
  m.mvMul = (1.25 - 0.5 * m.wamp) * (1 + 0.08 * m.limbs * (0.5 + m.limbLen));
  // looks with small consequences: a tail fin makes swimming cheaper, antennae see a bit further but cost a little to keep
  m.pat = Math.floor(b[B.PATTERN] * 3.99); m.accent = (m.hue + 0.25 + b[B.ACCENT] * 0.5) % 1;
  m.ant = Math.floor(b[B.ANTENNA] * 3.99); m.fin = b[B.FIN]; m.gills = b[B.GILLS] ?? 0.2;
  m.imt = b[B.IMT];
  m.style = BODY_PLANS[Math.min(8, Math.floor(b[B.STYLE] * 9))]; m.spikes = Math.floor(b[B.SPIKE] * 3.99); m.eyes = Math.floor(b[B.EYES] * 4.99); m.frill = b[B.FRILL]; m.glow = b[B.GLOW];
  m.basal += 0.035 * m.spikes + 0.02 * (m.frill > 0.35 ? m.frill : 0) + 0.03 * (m.glow > 0.45 ? m.glow : 0);
  // body plan: every part of the shape has a price and a payoff
  m.arms = Math.floor(b[B.ARMS] * 2.99); m.armLen = b[B.ARMLEN]; m.tool = m.arms ? Math.min(5, Math.floor(b[B.TOOL] * 6)) : -1;
  const aS = m.arms ? (0.4 + 0.6 * m.armLen) * (m.arms === 2 ? 1.25 : 1) : 0;
  m.hitB = 0; m.reach = 0; m.pierce = 0; m.greach = 0; m.gatherK = 1;
  if (m.tool === 0) m.hitB = 0.6 * aS;                                              // claws: bites land
  else if (m.tool === 1) { m.reach = 3 + 7 * aS; m.hitB = 0.2 * aS; }               // spear: reach
  else if (m.tool === 2) { m.pierce = 0.55 * aS; m.hitB = 0.15 * aS; }              // club: armor does not stop it
  else if (m.tool === 3) { m.gatherK = 1 + 0.25 * aS; m.greach = 2 * aS; }           // pincers: richer pickups
  else if (m.tool === 4) { m.greach = 2 + 3 * aS; m.gatherK = 1 + 0.05 * aS; }       // scoop: wider pickup
  else if (m.tool === 5) { m.greach = 2 + 5 * aS; m.gatherK = 0.95; }                                // rake: widest pickup
  { const HB = globalThis.__HB === undefined ? 0.4 : globalThis.__HB; m.hitB *= HB; m.pierce *= HB; }
  const pred = Math.max(0, Math.min(1, (m.diet - 0.6) / 0.25));        // a true carnivore body is built to wait and pounce: cheap to run and to keep
  const part = v => Math.max(0, Math.min(1, (v - PART_AT) / (1 - PART_AT)));
  m.sting = b[B.STING] > PART_AT ? 0.4 + 0.6 * part(b[B.STING]) : 0;
  m.camo = b[B.CAMO] > PART_AT ? 0.4 + 0.6 * part(b[B.CAMO]) : 0;
  m.jet = b[B.JET] > PART_AT ? 0.4 + 0.6 * part(b[B.JET]) : 0;
  m.basal += (m.sting ? 0.06 + 0.08 * m.sting : 0) + (m.camo ? 0.05 + 0.07 * m.camo : 0) + (m.jet ? 0.04 + 0.04 * m.jet : 0);
  m.basal += m.arms * (0.1 + 0.15 * m.armLen);
  m.mvMul *= 1 - 0.72 * pred; m.basal *= 1 - 0.5 * pred; m.hitB += 0.7 * pred; m.cap *= 1 + 0.5 * pred; m.thr = m.cap * (0.55 + 0.4 * m.g.b[B.REPRO]); m.maxSp *= 1 - 0.07 * m.arms * (0.5 + m.armLen);
  ecoDerive(m);
  const segX = (m.segs - 2) / 7;                                                      // long bodies: more energy storage and bite reach, but heavier
  m.cap += segX * 26; m.basal += 0.14 * segX; m.reach += 0.3 * (m.segs - 2) * m.lenF;
  m.cap *= 1.12 - 0.3 * m.taper;                                                      // thick bodies store more...
  m.thr = m.cap * (0.55 + 0.4 * b[B.REPRO]);
  m.mvMul *= 1.15 - 0.3 * m.taper;                                                    // ...streamlined ones swim cheaper
  m.turnRate *= 1 + 0.5 * Math.abs(m.curl); m.maxSp *= 1 - 0.18 * Math.abs(m.curl);   // a curled body turns tightly but runs slower
  m.mvMul *= 1.08 - 0.22 * m.fin; m.senseR *= (1 + 0.05 * m.ant) * (1 + 0.15 * m.diet); m.basal += 0.025 * m.ant + 0.05 * m.fin;
}
function makeMote(w, g, x, y, e, gen) {
  const m = {
    id: w.nextId++, name: personName(), g, net: null, o: null, inp: new Float32Array(NI),
    x, y, h: rand() * 6.283, v: 0, e, age: 0, gen, sp: 0, par: 0, anc: [], kids: 0, kills: 0, fav: false,
    pa: 0, pb: 0, fr: new Map(),
    dead: false, why: '', sick: 0, imm: 0, lt: w.t, cdB: 0, cdD: 0, cdA: rand() * 4, hurt: 0, killer: 0,
    r: 0, maxSp: 0, senseR: 0, diet: 0, armor: 0, photo: 0, cap: 0, life: 0, matureAge: 0, thr: 0, invest: 0, intake: 1,
    crowd: 0, ln: 0, strain: 0.5, imt: 0.5, aff: [0, 0, 0], para: 0, brood: 0, tier: 1, social: 0.5, home: null, foeId: 0, foeT: -9, preyId: 0, packN: 0, fightId: 0, fightT: -9, leeched: -9, leechT: -9, leechId: 0, latch: 0, latchT: 0, latchCd: 0, rt: 0, rth: 0, thrCap: 1, hunting: 0, bred: -999, sting: 0, camo: 0, jet: 0, jetOn: false, venom: 0, pod: 0, style: 0, spikes: 0, eyes: 2, frill: 0, glow: 0, mem: [0, 0, 0, 0, 0, 0], mood: 0, plantEff: 1, meatEff: 1, aimK: 0, aimX: 0, aimY: 0, aimT: -9, actT: -9, actK: 0, actX: 0, actY: 0, actS: 1, actF: 0, bt: 0, arms: 0, armLen: 0, tool: -1, hitB: 0, reach: 0, pierce: 0, greach: 0, gatherK: 1, tpref: 0, ttol: 0, toxr: 0, disr: 0, basal: 0, hue: 0, lobes: 3, bcost: 0,
    hs: 0, foeHs: 0, hl: null, pk: w.customs ? w.customs.gut : OLD_GUT,
    pat: 0, accent: 0.5, ant: 0, fin: 0, segs: 4, lenF: 1, taper: 0.5, curl: 0, wamp: 0.5, wfreq: 0.5, limbs: 0, limbLen: 0.5, turnRate: 4.5, mvMul: 1, ph: rand() * 6.28,
  };
  derive(m); setBrain(m);
  m.e = e || m.cap * 0.4;
  w.motes.push(m);
  return m;
}
function setBrain(m) {
  m.net = compile(m.g);
  m.o = m.net.act.subarray(NI + m.net.nh, NI + m.net.nh + NO);
  m.bcost = 0.0045 * m.net.nc + 0.012 * m.net.nh;
}

// ---------- species ----------
function newSpecies(w, g, parentSp) {
  const sp = { id: w.nextSp++, name: kindName(g, w), hue: g.b[B.HUE], rep: cloneG(g), count: 0, peak: 0, born: w.t, ext: 0, par: parentSp, shown: false };
  w.species.set(sp.id, sp);
  return sp;
}
function assignSpecies(w, c, hint) {
  const sp = w.species.get(hint);
  if (sp && dist(c.g, sp.rep) < SPLIT) { c.sp = hint; return; }
  let best = null, bd = SPLIT;
  for (const s of w.species.values()) { if (s.ext || s === sp) continue; const d = dist(c.g, s.rep); if (d < bd) { bd = d; best = s; } }
  if (best) { c.sp = best.id; return; }
  const ns = newSpecies(w, c.g, hint);
  c.sp = ns.id; w.counters.newSpecies++;
}

// ---------- food ----------
// Wild plants grow as meadows, not heaps: they like to sprout beside their own kind, but a full patch sends the seed elsewhere,
// the whole dish has a carrying capacity, and whatever nobody eats withers and goes back into the soil.
export const BITE = { guard: 0.25, feast: 1.35 };              // how well a hunter fends off teeth that were not made for hunting
export { PEST, GROOM, HUNT, rollCustoms };
export const GROW = { rate: 50, sprout: 0.45, spread: 24, bin: 70, patch: 9, cap: 850, life: 300, rim: 0.8, farm: 4 };
const patchSide = () => Math.ceil((2 * R) / GROW.bin);
function patchIdx(x, y) {
  const n = patchSide(), gx = Math.min(n - 1, Math.max(0, ((x + R) / GROW.bin) | 0)), gy = Math.min(n - 1, Math.max(0, ((y + R) / GROW.bin) | 0));
  return gy * n + gx;
}
// how much food sits in each patch, and how much of the patch is open ground (patches at the glass or among walls hold less)
function countPatches(w) {
  const N = patchSide() ** 2;
  if (!w.patch || w.patch.length !== N) { w.patch = new Uint16Array(N); w.room = new Float32Array(N); }
  const c = w.patch, room = w.room, per = (CELL / GROW.bin) ** 2; c.fill(0); room.fill(0);
  for (let i = 0; i < w.st.length; i++) if (w.st[i] !== 255 && w.st[i] !== 1) room[patchIdx((i % GN + 0.5) * CELL - R, (Math.floor(i / GN) + 0.5) * CELL - R)] += per;
  for (const f of w.food) if (!f.dead && f.k !== ALGAE) c[patchIdx(f.x, f.y)]++;
}
// how full the patch at this spot is (1 = full); richer soil holds more
function patchFill(w, x, y) {
  const i = cidx(x, y), p = patchIdx(x, y), soil = i < 0 ? 1 : (w.base ? w.base[i] : w.nut[i]);
  return w.patch[p] / Math.max(0.6, GROW.patch * clamp(soil, 0.2, 1.4) * Math.min(1, w.room[p]));
}
const EDGE = 940;      // the hill's own earth and stone are the real walls; this only stops anything running off the map
const canSeed = (w, x, y) => x * x + y * y <= EDGE * EDGE && !solidAt(w, x, y) && !wetAt(w, x, y) && patchFill(w, x, y) < 1;
function wildSpot(w) {
  if (!w.patch) countPatches(w);
  if (w.hill) {                                            // meadow on top, fungus down in the galleries
    let spot = null, thin = 9;
    for (let k = 0; k < 3; k++) { const p = foodSpot(w); if (!p) continue; const [x, y] = p; if (!canSeed(w, x, y)) continue; const fill = patchFill(w, x, y); if (fill < thin) { thin = fill; spot = [x, y]; } }
    return spot;
  }
  if (w.food.length && rand() < GROW.sprout) {            // beside a neighbour, if there is still room in its patch
    const p = w.food[(rand() * w.food.length) | 0], x = p.x + gauss() * GROW.spread, y = p.y + gauss() * GROW.spread;
    if (canSeed(w, x, y)) return [x, y];
  }
  let best = null, bf = 9;                                  // otherwise the barer of two random spots
  for (let k = 0; k < 2; k++) {
    const x = (rand() - 0.5) * 1316, y = (rand() - 0.5) * 1120, d = Math.hypot(x, y);
    if (d > EDGE * 0.9 && rand() > GROW.rim) continue;         // the ground right against the glass is a little poorer
    if (!canSeed(w, x, y)) continue;
    const fill = patchFill(w, x, y); if (fill < bf) { bf = fill; best = [x, y]; }
  }
  return best;
}
// each plant keeps for its own length of time, fixed by where it grew, so a meadow never dies off all at once
const plantLife = f => GROW.life * (0.65 + 0.7 * (Math.abs(f.x * 12.9898 + f.y * 78.233) % 1));
export function spawnFood(w, x, y, k, e) {
  if (w.food.length >= w.foodMax + 600) return null;
  if (x === null) { const p = wildSpot(w); if (!p) return null; x = p[0]; y = p[1]; }
  if (x * x + y * y > EDGE * EDGE) return null;
  if (solidAt(w, x, y)) return null;                      // never inside a wall
  const wet = wetAt(w, x, y);
  if ((k === 0 && wet) || (k === ALGAE && !wet)) return null;
  const f = { x, y, k, e, dead: false, age: 0 };
  w.food.push(f);
  if (w.patch && k !== ALGAE) w.patch[patchIdx(x, y)]++;
  return f;
}
// dishes saved before plants could wither may be carrying great heaps: thin them to full patches
function thinHeaps(w) {
  countPatches(w);
  for (let i = w.food.length - 1; i >= 0; i--) { const f = w.food[i]; if (f.k === 0 && patchFill(w, f.x, f.y) > 1.3) { f.dead = true; w.patch[patchIdx(f.x, f.y)]--; } }
  cleanFood(w);
}

// ---------- helpers ----------
export function cidx(x, y) {
  const gx = Math.floor((x + R) / CELL), gy = Math.floor((y + R) / CELL);
  if (gx < 0 || gy < 0 || gx >= GN || gy >= GN) return -1;
  return gy * GN + gx;
}
function solidAt(w, x, y) { const i = cidx(x, y); if (i < 0) return true; const s = w.st[i]; return s === 1 || s === 255 || s === SOIL; }
// how much of a body (a disc of radius rad) is inside walls: 0 = clear
function wallScore(w, x, y, rad) {
  let sc = solidAt(w, x, y) ? 4 : 0; const k = rad * 0.72;
  if (solidAt(w, x + rad, y)) sc++; if (solidAt(w, x - rad, y)) sc++; if (solidAt(w, x, y + rad)) sc++; if (solidAt(w, x, y - rad)) sc++;
  if (solidAt(w, x + k, y + k)) sc++; if (solidAt(w, x - k, y + k)) sc++; if (solidAt(w, x + k, y - k)) sc++; if (solidAt(w, x - k, y - k)) sc++;
  return sc;
}
// move a body that is being pushed, if that takes it no deeper into a wall and never through one
function shoveTo(w, m, x, y, rad) {
  if (!(wallScore(w, x, y, rad) <= wallScore(w, m.x, m.y, rad) && clearPath(w, m.x, m.y, x, y) && x * x + y * y < EDGE * EDGE)) return false;
  m.x = x; m.y = y; return true;
}
// a long body takes up room behind the head too: nudge anyone whose head is lying across it
function offBody(w, a, b) {
  if (b.segs < 3) return;
  const back = Math.min(32, (b.segs - 1) * b.r * 0.4 * (b.lenF || 1)), x = b.x - Math.cos(b.h) * back, y = b.y - Math.sin(b.h) * back;
  const dx = a.x - x, dy = a.y - y, rr = (a.r + b.r * 0.8) * 0.9, d2 = dx * dx + dy * dy;
  if (d2 >= rr * rr || d2 < 0.01 || solidAt(w, x, y)) return;
  const d = Math.sqrt(d2), push = (rr - d) * 0.4, rA = Math.min(a.r * 0.9, 10), ax = a.x + dx / d * push, ay = a.y + dy / d * push;
  if (!shoveTo(w, a, ax, ay, rA) && w.hill) shoveTo(w, a, ax, a.y, rA) || shoveTo(w, a, a.x, ay, rA);
}
// is a wall in the way between two points? (walls block sight, smell, reach and movement)
// Every cell the line passes through is checked, so nothing slips between two stones that only touch at their corners: a line is a line.
const solidCell = (w, gx, gy) => { if (gx < 0 || gy < 0 || gx >= GN || gy >= GN) return true; const s = w.st[gy * GN + gx]; return s === 1 || s === 255 || s === 5; };
export function blockedLine(w, x0, y0, x1, y1) {
  let gx = Math.floor((x0 + R) / CELL), gy = Math.floor((y0 + R) / CELL);
  const dx = x1 - x0, dy = y1 - y0, sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1;
  const stepX = dx ? CELL / Math.abs(dx) : Infinity, stepY = dy ? CELL / Math.abs(dy) : Infinity;
  let tx = dx ? ((gx + (dx > 0 ? 1 : 0)) * CELL - R - x0) / dx : Infinity, ty = dy ? ((gy + (dy > 0 ? 1 : 0)) * CELL - R - y0) / dy : Infinity;
  while (tx <= 1 || ty <= 1) {
    if (Math.abs(tx - ty) < 1e-9) {                       // dead through a corner: two stones meeting there close it
      if (solidCell(w, gx + sx, gy) && solidCell(w, gx, gy + sy)) return true;
      gx += sx; gy += sy; tx += stepX; ty += stepY;
    } else if (tx < ty) { gx += sx; tx += stepX; } else { gy += sy; ty += stepY; }
    if (solidCell(w, gx, gy)) return true;
  }
  return false;
}
const walled = w => w.walls > 0 || (!!w.shape && w.shape !== 'circle');      // is there anything to get in the way at all?
const clearPath = (w, x0, y0, x1, y1) => !walled(w) || !blockedLine(w, x0, y0, x1, y1);
export const YEAR = 365 * DAY;
const KEEP = new Set(['first', 'year', 'fav']);
export function log(w, text, kind) {
  const e = { t: w.t, text, kind: kind || 'info' };
  if (KEEP.has(e.kind)) { w.keep.push(e); if (w.keep.length > 400) w.keep.splice(0, 50); return; }   // the big moments are never pushed out
  w.log.push(e);
  if (w.log.length > 220) w.log.splice(0, w.log.length - 180);
}
export function allLog(w) { return w.keep.concat(w.log).sort((a, b) => a.t - b.t); }
function yearReview(w) {
  const c = w.counters, s = w.snap || { newSpecies: 0, extinct: 0, births: 0, kills: 0, friends: 0 };
  let top = null; for (const sp of w.species.values()) if (sp.count > 0 && (!top || sp.count > top.count)) top = sp;
  const f = w.fame, bits = [];
  bits.push(`population ${w.motes.length}, ${w.stats.species} crews alive`);
  bits.push(`${c.newSpecies - s.newSpecies} new crews, ${c.extinct - s.extinct} died out`);
  bits.push(`${c.births - s.births} births, ${c.kills - s.kills} kills, ${c.friends - s.friends} friendships`);
  if (top) bits.push(`${tribe(top.name)} leads with ${top.count}`);
  if (f.gen) bits.push(`deepest line: generation ${Math.round(f.gen.val)}`);
  log(w, `Year ${w.lastYear} in review: ${bits.join('; ')}.`, 'year');
  w.snap = { newSpecies: c.newSpecies, extinct: c.extinct, births: c.births, kills: c.kills, friends: c.friends };
}
const firstName = n => String(n).split(' ')[0];
const spNameOf = (w, m) => { const s = w.species.get(m.sp); return s ? tribe(s.name, true) : 'A crew'; };
// a "first" that happens once per dish AND once per species, so every kind gets its own story
const SPFIRST = {
  kill: (S, f) => `${S} learned to hunt: ${f} made their first kill.`,
  granary: (S, f) => `${S} began hoarding: ${f} stocked a granary.`,
  family: (S, f) => `${S} began caring for relatives: ${f} fed a hungry family member.`,
  share: (S, f) => `${S} learned to share energy: ${f} helped a neighbour.`,
  parasite: (S, f) => `${S} produced its first energy thief: ${f}.`,
};
function milestone2(w, m, key, text) {
  milestone(w, key, text);
  if (w.noLog) return;
  const b = /^build(\d)$/.exec(key), t = SPFIRST[key] || (b ? (S, f) => `${S} started building: ${f} made a ${['', 'wall', 'farm', 'nest', 'granary'][+b[1]]}.` : null);
  if (t) milestone(w, key + '#' + m.sp, t(spNameOf(w, m), firstName(m.name)));
}
function milestone(w, key, text) { if (!w.milestones[key]) { w.milestones[key] = w.t; log(w, text, 'first'); } }
function infect(w, m, strain) {
  if (m.sick > 0 || m.imm > 0 || m.dead) return;
  m.strain = strain === undefined ? (w.strain === undefined ? (w.strain = rand()) : w.strain) : strain;
  m.sick = 18 + rand() * 22; w.sick++;
  if (m.fav) { jStat(w, m, 'sick'); jAdd(w, m, 'world', 'Caught the plague.'); }
  if (!w.plagueOn) { w.plagueOn = true; w.plagueDead = 0; }
}

function kill(w, m, why, killer) {
  if (m.dead) return false;
  // the god rule: a starred creature is immortal. Nothing kills it (hunger, age, teeth, sickness, poison, weather, your own powers) until it is unstarred.
  if (m.fav) { jCheat(w, m, why); if (why !== 'old age') m.e = Math.max(m.e, m.cap * 0.35); return false; }
  if (w.mercy && (why === 'starved' || why === 'old age') && w.motes.length - w.deadN < 14) { m.e = m.cap * 0.5; m.age *= 0.6; return false; }
  m.dead = true; m.why = why; m.killer = killer || 0; w.deadN++;
  hooks.died(w, m, why);
  w.counters.deaths++;
  if (m.sick > 0) { w.sick--; w.plagueDead++; }
  giveNut(w, m.x, m.y, NUT.body * (0.6 + m.r / 9));       // a body returns its minerals to the ground
  if (why === 'eaten') ecoBlood(w, m);
  if (why !== 'eaten') {
    const total = 0.35 * (Math.max(0, m.e) + m.r * 7), n = 1 + Math.floor(m.r / 3.2);
    for (let i = 0; i < n; i++) spawnFood(w, m.x + gauss() * 4, m.y + gauss() * 4, 1, total / n);
  }
  if (m.fav) noteFavDead(w, m);
  if (!w.noLog && (m.fav || ((m.kids >= 12 || m.kills >= 12) && w.t - (w.lastObit || -1e9) > 15))) { if (!m.fav) w.lastObit = w.t; obit(w, m); }
  fameUpdate(w, m);
  if (w.journals) { const k = killer ? (w.byId.get(killer) || {}).name : ''; jDeath(w, m, why, k, relOf); jForget(w, m.id); }
  return true;
}
function noteFavDead(w, m) {
  const f = w.favs.find(f => f.id === m.id);
  if (f) { f.alive = false; f.why = m.why; f.age = m.age; f.kids = m.kids; f.gen = m.gen; f.t = w.t; }
}
// a short obituary for starred creatures and for the very successful
function obit(w, m) {
  const sp = w.species.get(m.sp), killer = m.killer && w.byId.get(m.killer);
  const cause = { 'old age': 'died peacefully', starved: 'starved', eaten: 'was eaten' + (killer ? ' by ' + firstName(killer.name) : ''), toxin: 'was poisoned', plague: 'died of the plague', heat: 'died of heat', cold: 'froze', smitten: 'was struck down', meteor: 'was hit by a meteor' }[m.why] || 'died (' + m.why + ')';
  const bits = []; if (m.kids) bits.push(m.kids + (m.kids > 1 ? ' children' : ' child')); if (m.kills) bits.push(m.kills + (m.kills > 1 ? ' kills' : ' kill'));
  const fr = [...m.fr.values()].filter(v => v > 0.3).length; if (fr) bits.push(fr + (fr > 1 ? ' close friends' : ' close friend'));
  log(w, `${m.fav ? '★ ' : ''}${m.name}${sp ? ' of ' + tribe(sp.name) : ''} ${cause} at age ${Math.round(m.age)}s, generation ${m.gen}.${bits.length ? ' Left behind: ' + bits.join(', ') + '.' : ''}`, m.fav ? 'fav' : 'life');
}
const REC_MIN = { oldest: 150, kids: 6, kills: 6 };
const REC_TXT = { oldest: (m, v) => `${m.name} is now the oldest creature ever: ${Math.round(v)} seconds.`, kids: (m, v) => `${m.name} now has the most children ever: ${v}.`, kills: (m, v) => `${m.name} is now the deadliest hunter ever: ${v} kills.` };
function recordIt(w, key, val, m) {
  const f = w.fame, prev = f[key];
  if (prev && val <= prev.val) return;
  f[key] = { val, name: m.name, sp: m.sp, t: w.t };
  const at = w._recAt || (w._recAt = {});
  if (!w.noLog && REC_TXT[key] && val >= REC_MIN[key] && prev && prev.name !== m.name && w.t - (at[key] || -1e9) > 600) { at[key] = w.t; log(w, 'Record broken: ' + REC_TXT[key](m, val), 'first'); }
}
function fameUpdate(w, m) {
  const rec = (key, val) => recordIt(w, key, val, m);
  rec('oldest', m.age); rec('kids', m.kids); rec('kills', m.kills); rec('brain', m.net.nc + m.net.nh * 2); rec('gen', m.gen);
}

// ---------- the tick ----------
export function step(w, dt) {
  w.t += dt; w.tick++; w.deadN = 0;
  const motes = w.motes, food = w.food, H = w.hash;
  w.light = clamp(0.78 + 0.55 * Math.sin((w.t * 2 * Math.PI) / DAY - 1.2), 0.15, 1.4);
  w.drift = clamp(((w.drift || 0) * (1 - 0.0005 * dt)) + gauss() * 0.01 * Math.sqrt(dt), -0.35, 0.35);   // the climate slowly wanders, so no kind stays perfectly suited for ever
  const tempG = w.drift + w.tempEv * (w.tempEvLeft > 0 ? Math.min(1, w.tempEvLeft / 15) : 0) + 0.12 * Math.sin((w.t * 2 * Math.PI) / DAY);
  w.tempG = tempG;
  if (w.tempEvLeft > 0) w.tempEvLeft -= dt;

  // hashes
  if (H.mn.length < motes.length + 64) H.mn = new Int32Array((motes.length + 64) * 2);
  if (H.fn.length < food.length + 64) H.fn = new Int32Array((food.length + 64) * 2);
  H.mh.fill(-1); H.fh.fill(-1);
  w.byId.clear();
  for (let i = 0; i < motes.length; i++) {
    const m = motes[i]; if (m.dead) continue;
    w.byId.set(m.id, m);
    const c = Math.floor((m.y + R) / HS) * HN + Math.floor((m.x + R) / HS);
    H.mn[i] = H.mh[c]; H.mh[c] = i;
  }
  for (let i = 0; i < food.length; i++) {
    const f = food[i]; if (f.dead) continue;
    const c = Math.floor((f.y + R) / HS) * HN + Math.floor((f.x + R) / HS);
    H.fn[i] = H.fh[c]; H.fh[c] = i;
  }

  const n = motes.length, mask = w.thinkMask;
  for (let i = 0; i < n; i++) {
    const m = motes[i]; if (m.dead) continue;
    m.age += dt;
    if (((w.tick + m.id) & mask) === 0) { const dtt = w.t - m.lt; m.lt = w.t; think(w, m, i, dtt > 0 ? dtt : dt); if (m.dead) continue; }
    body(w, m, dt, tempG);
  }

  // bodies are solid: creatures push each other apart. The only way through is a bite: a creature that is biting its target may overlap it.
  for (let i = 0; i < n; i++) {
    const a = motes[i]; if (a.dead) continue;
    const cx0 = Math.floor((a.x + R) / HS), cy0 = Math.floor((a.y + R) / HS);
    for (let cy = Math.max(0, cy0 - 1); cy <= Math.min(HN - 1, cy0 + 1); cy++) for (let cx = Math.max(0, cx0 - 1); cx <= Math.min(HN - 1, cx0 + 1); cx++) {
      for (let q = H.mh[cy * HN + cx]; q >= 0; q = H.mn[q]) {
        if (q <= i) continue;
        const b = motes[q]; if (b.dead) continue;
        if (a.latch === b.id || b.latch === a.id) continue;
        const biting = (a.o[OUT.BITE] > 0.3 && a.bt === b.id) || (b.o[OUT.BITE] > 0.3 && b.bt === a.id);
        if (!biting) { offBody(w, a, b); offBody(w, b, a); }
        const dx = b.x - a.x, dy = b.y - a.y, rr = (a.r + b.r) * (biting ? 0.55 : 0.95); if (dx > rr || dx < -rr || dy > rr || dy < -rr) continue;      // jaws get closer in, never right on top
        const d2 = dx * dx + dy * dy; if (d2 >= rr * rr) continue;
        let d = Math.sqrt(d2), ux, uy;
        if (d < 0.01) { const t = rand() * 6.283; ux = Math.cos(t); uy = Math.sin(t); d = 0; } else { ux = dx / d; uy = dy / d; }
        const push = (rr - d) * (w.hill ? (d < rr * 0.5 ? 0.9 : 0.7) : 0.55), ma = a.r * a.r, mb = b.r * b.r, fa = mb / (ma + mb), fb = 1 - fa;     // the lighter one is pushed further
        const rA = Math.min(a.r * 0.9, 10), rB = Math.min(b.r * 0.9, 10);
        const ax = a.x - ux * push * fa, ay = a.y - uy * push * fa, bx = b.x + ux * push * fb, by = b.y + uy * push * fb;
        if (!shoveTo(w, a, ax, ay, rA) && w.hill) shoveTo(w, a, ax, a.y, rA) || shoveTo(w, a, a.x, ay, rA);      // in a tight tunnel: slide along it
        if (!shoveTo(w, b, bx, by, rB) && w.hill) shoveTo(w, b, bx, b.y, rB) || shoveTo(w, b, b.x, by, rB);
      }
    }
  }

  ecoStep(w, dt);
  featStep(w, dt);
  hooks.step(w, dt);

  // births / deaths bookkeeping
  if (w.deadN) { let j = 0; for (let i = 0; i < motes.length; i++) if (!motes[i].dead) motes[j++] = motes[i]; motes.length = j; }
  let fj = 0, fdead = 0;
  for (let i = 0; i < food.length; i++) {
    const f = food[i];
    if (w.nWater && f.k === 0 && wetAt(w, f.x, f.y)) {
      f.e -= dt * 1.2;
      if (f.e <= 0.5) f.dead = true;
    }
    if (f.k === ALGAE && !wetAt(w, f.x, f.y)) f.dead = true;
    if (f.k === 1) { f.age += dt; f.e -= dt * 0.16; if (f.e <= 0.5) f.dead = true; }
    else if (!f.dead && (f.age += dt) > plantLife(f)) { f.e -= dt * 0.6; if (f.e <= 0.5) { f.dead = true; giveNut(w, f.x, f.y, NUT.pellet); } }
    if (f.dead) fdead++;
  }
  if (fdead) { for (let i = 0; i < food.length; i++) if (!food[i].dead) food[fj++] = food[i]; food.length = fj; }

  // slow world systems
  w.tFood += dt; if (w.tFood >= 0.5) { growFood(w, w.tFood); w.tFood = 0; }
  w.tStruct += dt; if (w.tStruct >= 1) { structures(w, w.tStruct); w.tStruct = 0; }
  w.tField += dt; if (w.tField >= 0.25) { fields(w, w.tField); w.tField = 0; }
  w.tSample += dt; if (w.tSample >= 5) { sample(w); w.tSample = 0; }
  if (w.events) { w.evTimer -= dt; if (w.evTimer <= 0) { w.evTimer = 100 + rand() * 180; randomEvent(w); } }
  if (w.plagueOn && w.sick <= 0) { w.plagueOn = false; if (!w.noLog && w.plagueDead > 0) log(w, `The plague has burned out. ${w.plagueDead} motes died.`, 'event'); w.sick = 0; }
}

// a creature you drive chews through any dirt it pushes into
function burrow(w, m, ch, sh, dt, steered) {
  const rad = Math.min(m.r * 0.9, 10) + 1.5, px = m.x + ch * 7, py = m.y + sh * 7, bite = Math.max(1, Math.round(260 * dt));
  for (let gy = Math.floor((py - rad + R) / CELL); gy <= Math.floor((py + rad + R) / CELL); gy++)
    for (let gx = Math.floor((px - rad + R) / CELL); gx <= Math.floor((px + rad + R) / CELL); gx++) {
      if (gx < 0 || gy < 0 || gx >= GN || gy >= GN) continue;
      const i = gy * GN + gx; if (w.st[i] !== SOIL) continue;
      const dx = Math.max(Math.abs((gx + 0.5) * CELL - R - px) - CELL / 2, 0), dy = Math.max(Math.abs((gy + 0.5) * CELL - R - py) - CELL / 2, 0);
      if (dx * dx + dy * dy > rad * rad) continue;
      steered.digging = w.t;
      w.hp[i] = Math.max(0, w.hp[i] - bite);
      if (!w.hp[i]) { openSoil(w, i); w.counters.dug++; hooks.dug(w, m); m.e -= 0.2; milestone(w, 'dig', `${m.name} broke through into new ground.`); }
    }
}
function body(w, m, dt, tempG) {
  const o = m.o;
  // steering and motion
  const steered = w.steer && w.steer.id === m.id && m.fav ? w.steer : null;
  let drive = Math.min(clamp(o[OUT.THRUST] + m.rth, 0, 1), m.thrCap);
  if (steered) {                                            // you have the wheel: swim toward the finger, coast to a stop when it lifts
    const dx = steered.x - m.x, dy = steered.y - m.y, d = Math.hypot(dx, dy), off = ((((Math.atan2(dy, dx) - m.h + Math.PI) % 6.2832) + 6.2832) % 6.2832) - Math.PI;
    if (steered.on && d > 4) { const turn = m.turnRate * 2.2 * dt; m.h += clamp(off, -turn, turn); drive = d < 30 && Math.abs(off) > 1 ? 0.25 : Math.min(1, 0.25 + d / 40); } else drive = 0;
  } else m.h += clamp(o[OUT.TURN] + m.rt, -1.5, 1.5) * m.turnRate * Math.min(dt, 0.25);        // big offline steps must not set them spinning
  const dashing = !!steered && steered.dash > w.t;        // a short burst on your say-so
  const target = (dashing ? 1.9 : drive) * m.maxSp * (m.jetOn ? 1 + 0.7 * m.jet : 1) * (m.carry && !m.para ? 0.88 : 1);
  m.v += (target - m.v) * Math.min(1, dt * 4);
  const ch = Math.cos(m.h), sh = Math.sin(m.h);
  let nx = m.x, ny = m.y, hit = false, edge = false;
  if (steered && w.hill && (steered.on || dashing) && drive + (dashing ? 1 : 0) > 0) burrow(w, m, ch, sh, dashing ? dt * 2 : dt, steered);
  {
    // move in small steps; the dish edge and the walls are checked at every step, and the whole body has to stay clear of walls
    const rad = Math.min(m.r * 0.9, 10), ns = Math.max(1, Math.ceil(m.v * dt / 4)), sx = ch * m.v * dt / ns, sy = sh * m.v * dt / ns, lim = EDGE, lim2 = lim * lim;
    const fit = (x, y) => { const r2 = x * x + y * y; if (r2 > lim2) { const k = lim / Math.sqrt(r2); edge = true; return [x * k, y * k]; } return [x, y]; };
    for (let k = 0; k < ns; k++) {
      const s0 = wallScore(w, nx, ny, rad);
      const fits = p => wallScore(w, p[0], p[1], rad) <= s0 && (solidAt(w, nx, ny) || clearPath(w, nx, ny, p[0], p[1]));
      let c = fit(nx + sx, ny + sy);
      if (fits(c)) { nx = c[0]; ny = c[1]; continue; }
      hit = true; c = fit(nx + sx, ny);
      if (fits(c)) { nx = c[0]; ny = c[1]; continue; }
      c = fit(nx, ny + sy);
      if (fits(c)) { nx = c[0]; ny = c[1]; continue; }
      break;
    }
  }
  if (hit && steered) {                       // ramming a wall with a creature you steer cracks it; enough knocks bring it down (never the forever stone)
    const wi = cidx(nx + ch * (Math.min(m.r * 0.9, 10) + 5), ny + sh * (Math.min(m.r * 0.9, 10) + 5));
    if (wi >= 0 && w.st[wi] === 1 && w.t - (m.bonk || -9) > 0.35) { m.bonk = w.t; if (w.hp[wi] < 255) { w.hp[wi] = Math.max(0, w.hp[wi] - Math.round(26 + m.r * 3)); steered.did = 'cracked'; w.crack = [wi, w.t]; if (!w.hp[wi]) { w.st[wi] = 0; w.own[wi] = 0; w.stCount--; w.counters.dug++; steered.did = 'broke'; } } else steered.did = 'forever'; }
  }
  if (hit && w.hill) {                        // in a tunnel you brush a wall every other step: slide along it and carry on
    const dx = nx - m.x, dy = ny - m.y;
    if (dx * dx + dy * dy > 0.01) { const a = Math.atan2(dy, dx); if (!steered) m.h += Math.atan2(Math.sin(a - m.h), Math.cos(a - m.h)) * 0.45; m.v *= 0.93; }      // not while you steer: the floor would keep turning them back
    else { if (!steered) m.h += (m.id & 1 ? 1 : -1) * 0.85; m.v *= 0.7; }
  } else if (hit) { m.h += (m.id & 1 ? 1 : -1) * 0.5 * (0.5 + m.turnRate / 6); m.v *= 0.4; }
  if (edge) m.h += 0.5;
  if (solidAt(w, nx, ny)) {                  // a wall was built on top of us: step out (back the way we came if that is clear)
    if (!solidAt(w, m.x, m.y)) { nx = m.x; ny = m.y; }
    else for (let a = 0; a < 8; a++) { const px = nx + Math.cos(a * 0.785) * CELL, py = ny + Math.sin(a * 0.785) * CELL; if (!solidAt(w, px, py)) { nx = px; ny = py; break; } }
  }
  m.x = nx; m.y = ny;

  // metabolism
  const idx = cidx(m.x, m.y);
  let drain = m.basal + 0.00025 * m.v * m.v * m.r * m.mvMul + 0.0012 * m.senseR + m.bcost;
  if (o[OUT.BITE] > 0.3) drain += 0.3;
  if (m.jetOn) drain += 1.1 * m.jet;
  const em = Math.max(0, o[OUT.EMIT_A]) + Math.max(0, o[OUT.EMIT_B]) + Math.max(0, o[OUT.EMIT_C]);
  drain += 0.12 * em + 0.07 * Math.max(0, m.crowd - 4);
  let gain = 0; m.why2 = '';
  if (m.photo > 0.05) {
    const sun = m.photo * w.light * m.r * m.r * SUN.k / (1 + 0.3 * Math.max(0, m.crowd - 1));   // shaded by neighbours
    const nf = idx >= 0 ? Math.min(1, w.nut[idx] * 1.5) : 0;                                      // and starved by poor soil
    gain += sun * nf; if (idx >= 0) w.nut[idx] = Math.max(0, w.nut[idx] - sun * nf * dt * NUT.use);
  }
  if (idx >= 0) {
    const tx = w.tox[idx];
    if (tx > 0.05) { drain += tx * 12 * (1 - m.toxr * 0.9); m.hurt = 1; m.why2 = 'toxin'; }
    const T = airT(w, m.y, tempG) + w.heat[idx] + geoT(m.y), d = Math.abs(T - m.tpref) - m.ttol;
    if (d > 0) { drain += d * 6; m.why2 = T > m.tpref ? 'heat' : 'cold'; }
    if (w.st[idx] === 3 && m.crowd <= 4) { gain += 0.75; drain *= 0.8; }
  }
  if (m.sick > 0) {
    drain += 2.6 * (1 - m.disr * 0.8); m.sick -= dt; m.why2 = 'plague';
    if (m.sick <= 0) { m.imm = 45; w.sick--; if (m.fav) jAdd(w, m, 'world', 'Fought off the sickness.'); }
  } else if (m.imm > 0) m.imm -= dt;
  if (m.hurt > 0) m.hurt -= dt * 2;
  gain += ecoRest(w, m, idx);
  if (m.para) drain *= 0.8;                    // small and built to wait
  if (m.g.sup && m.g.sup.regen) { gain += 1.7; m.venom = 0; m.sick = Math.max(0, m.sick - 2 * dt); }
  if (m.para) m.venom = 0;                     // a drinker of other bodies shrugs off their stings
  if (m.venom > 0) { drain += 3 * (1 - m.toxr * 0.7); m.venom -= dt; m.why2 = 'sting'; m.hurt = Math.max(m.hurt, 0.5); }
  m.e += (gain - drain) * dt;
  if (m.e > m.cap) m.e = m.cap;
  if (m.e <= 0) { kill(w, m, m.why2 || 'starved'); if (!m.dead) m.why2 = ''; else return; }
  if (m.age > m.life && !m.fav) kill(w, m, 'old age');          // immortals do not grow old
}

function think(w, m, i, dtt) {
  const motes = w.motes, food = w.food, H = w.hash, inp = m.inp;
  inp.fill(0);
  const ch = Math.cos(m.h), sh = Math.sin(m.h), s = m.senseR, s2 = s * s;
  const sm = s * 1.5, sm2 = sm * sm;           // smell: food is noticed from further away than motes are seen
  const x0 = Math.max(0, Math.floor((m.x + R - sm) / HS)), x1 = Math.min(HN - 1, Math.floor((m.x + R + sm) / HS));
  const y0 = Math.max(0, Math.floor((m.y + R - sm) / HS)), y1 = Math.min(HN - 1, Math.floor((m.y + R + sm) / HS));
  let bp = -1, bpd = 1e9, bm = -1, bmd = 1e9, bn = -1, bnd = 1e9, bk = -1, bkd = 1e9, count = 0, kin = 0;
  const infectR = m.sick > 0 ? (m.r + 8) : 0;
  const hasW = walled(w); let crowd = 0;
  let bfm = -1, bfmd = 1e9, fam = 0, bfr = -1, bfrd = 1e9;
  let byp = -1, bypd = 1e9, bth = -1, bthd = 1e9, fdn = 0, cdx = 0, cdy = 0, cdn = 0; const fd2 = s2 * 0.25;
  const hasFr = m.fr.size > 0;
  ecoBegin(w, m);
  for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
    const c = cy * HN + cx;
    for (let f = H.fh[c]; f >= 0; f = H.fn[f]) {
      const fo = food[f]; if (fo.dead) continue;
      if (fo.k === ALGAE && !wetAt(w, m.x, m.y)) continue;
      if (fo.k === 0 && m.gills >= 0.62 && w.nWater && m.wet) continue;
      const dx = fo.x - m.x, dy = fo.y - m.y, d2 = dx * dx + dy * dy; if (d2 > sm2) continue;
      if (d2 < fd2) fdn++;
      if (fo.k !== 1) { if (d2 < bpd && !(hasW && blockedLine(w, m.x, m.y, fo.x, fo.y))) { bpd = d2; bp = f; } } else if (d2 < bmd && !(hasW && blockedLine(w, m.x, m.y, fo.x, fo.y))) { bmd = d2; bm = f; }
    }
    for (let q = H.mh[c]; q >= 0; q = H.mn[q]) {
      if (q === i) continue;
      const o = motes[q]; if (o.dead) continue;
      const dx = o.x - m.x, dy = o.y - m.y, d2 = dx * dx + dy * dy; if (d2 > s2) continue;
      if (o.grass && !m.grass && d2 > 2025 && o.sp !== m.sp) continue;      // hidden in tall grass
      if (o.camo && d2 > 400 && o.v < o.maxSp * 0.65) { const k = 1 - 0.65 * o.camo; if (d2 > s2 * k * k) continue; }
      if (hasW && blockedLine(w, m.x, m.y, o.x, o.y)) continue;                 // near or far, a wall hides it
      count++; if (d2 < 1600) crowd++;
      ecoScan(w, m, o, d2);
      const same = o.sp === m.sp;
      if (same) { kin++; if (d2 < bkd) { bkd = d2; bk = q; } }
      if (d2 < bnd) { bnd = d2; bn = q; }
      if (relOf(m, o) > 0) { fam++; if (d2 < bfmd) { bfmd = d2; bfm = q; } }
      const fs0 = hasFr ? (m.fr.get(o.id) || 0) : 0;
      if (hasFr && fs0 > 0.2 && d2 < bfrd) { bfrd = d2; bfr = q; }
      if (d2 < 3600 && !ecoMates(m, o)) { cdx += dx; cdy += dy; cdn++; }
      if (!same && !o.para && fs0 < 0.3 && relOf(m, o) === 0) {
        if (o.r <= m.r * (m.tier === 4 ? 1.35 : 1.15) && d2 < bypd) { bypd = d2; byp = q; }                                                            // something smaller I could eat
        if ((o.o[OUT.BITE] > 0.3 || o.diet > 0.35 || fs0 < -0.3) && o.r >= m.r * 0.7 && d2 < bthd) { bthd = d2; bth = q; }     // something that bites and is not tiny
      }
      if (infectR && d2 < (infectR + o.r) * (infectR + o.r) && rand() < 1.0 * dtt * (1 - o.disr * 0.6) * (1 - 0.75 * Math.exp(-((o.imt - m.strain) ** 2) / 0.02))) infect(w, o, clamp01(m.strain + gauss() * 0.06));
    }
  }
  m.crowd = crowd;
  // -- inputs
  inp[IN.BIAS] = 1;
  inp[IN.ENERGY] = m.e / m.cap; inp[IN.AGE] = m.fav ? Math.min(m.age / m.life, PRIME) : m.age / m.life; inp[IN.SPEED] = m.v / m.maxSp;
  const polar = (ox, oy, d2, fi, si, rng) => {
    const d = Math.sqrt(d2) || 1, prox = 1 - d / (rng || s), dx = ox - m.x, dy = oy - m.y;
    inp[fi] = ((dx * ch + dy * sh) / d) * prox; inp[si] = ((dy * ch - dx * sh) / d) * prox;
    return prox;
  };
  if (bp >= 0) polar(food[bp].x, food[bp].y, bpd, IN.PLANT_F, IN.PLANT_S, sm);
  if (bm >= 0) polar(food[bm].x, food[bm].y, bmd, IN.MEAT_F, IN.MEAT_S, sm);
  let tgt = null, tgtD2 = 0;
  if (bn >= 0) {
    const o = motes[bn]; tgt = o; tgtD2 = bnd;
    inp[IN.MOTE_P] = polar(o.x, o.y, bnd, IN.MOTE_F, IN.MOTE_S);
    inp[IN.MOTE_SIZE] = clamp(o.r / m.r - 1, -1, 1);
    inp[IN.MOTE_KIN] = o.sp === m.sp ? 1 : -1;
    inp[IN.MOTE_DIET] = o.diet * 2 - 1;
    inp[IN.MOTE_E] = o.e / o.cap;
    inp[IN.MOTE_ARMOR] = o.armor;
    inp[IN.MOTE_BITE] = o.o[OUT.BITE] > 0.3 ? 1 : 0;
    if (bnd < (m.r + o.r + 3 + m.reach) * (m.r + o.r + 3 + m.reach)) inp[IN.CONTACT] = 1; else tgt = null;
  }
  m.bt = tgt ? tgt.id : 0;
  if (byp >= 0) inp[IN.PREY_P] = polar(motes[byp].x, motes[byp].y, bypd, IN.PREY_F, IN.PREY_S);
  if (bth >= 0) inp[IN.THREAT_P] = polar(motes[bth].x, motes[bth].y, bthd, IN.THREAT_F, IN.THREAT_S);
  inp[IN.FOODDENS] = Math.min(1, fdn / 10);
  if (cdn > 0) { const L = Math.hypot(cdx, cdy) || 1, q = Math.min(1, cdn / 6); inp[IN.CROWD_F] = ((cdx * ch + cdy * sh) / L) * q; inp[IN.CROWD_S] = ((cdy * ch - cdx * sh) / L) * q; }
  if (bk >= 0) polar(motes[bk].x, motes[bk].y, bkd, IN.KIN_F, IN.KIN_S);
  if (bfm >= 0) polar(motes[bfm].x, motes[bfm].y, bfmd, IN.FAM_F, IN.FAM_S);
  if (bfr >= 0) polar(motes[bfr].x, motes[bfr].y, bfrd, IN.FRIEND_F, IN.FRIEND_S);
  inp[IN.FAMCOUNT] = Math.min(1, fam / 4);
  if (bn >= 0) { const o = motes[bn]; inp[IN.MOTE_REL] = relOf(m, o); inp[IN.MOTE_FRIEND] = m.fr.get(o.id) || 0; }
  inp[IN.DENS] = Math.min(1, count / 8); inp[IN.KINCOUNT] = Math.min(1, kin / 8);
  const ray = (a) => {
    const cx = Math.cos(m.h + a), cy = Math.sin(m.h + a);
    if (blockedLine(w, m.x, m.y, m.x + cx * CELL, m.y + cy * CELL)) return 1;
    return blockedLine(w, m.x, m.y, m.x + cx * CELL * 2.2, m.y + cy * CELL * 2.2) ? 0.5 : 0;
  };
  const probe = (x, y) => hasW && blockedLine(w, m.x, m.y, x, y) ? -1 : cidx(x, y);       // the ground it can sense at a distance: never behind a wall
  const feel = w.hill ? 0.35 : 1;                                   // tunnels are walls on every side: brush past them, do not recoil
  inp[IN.WALL_L] = ray(0.75) * feel; inp[IN.WALL_F] = ray(0) * feel; inp[IN.WALL_R] = ray(-0.75) * feel;
  const idx = cidx(m.x, m.y);
  const stHere = idx >= 0 ? w.st[idx] : 0;
  inp[IN.ON_FARM] = stHere === 2 ? 1 : 0; inp[IN.ON_NEST] = stHere === 3 ? 1 : 0; inp[IN.ON_GRAN] = stHere === 4 ? 1 : 0;
  if (stHere === 4) inp[IN.GRAN_STORE] = Math.min(1, w.store[idx] / 100);
  if (idx >= 0) {
    inp[IN.TEMP] = clamp((airT(w, m.y, w.tempG) + w.heat[idx] + geoT(m.y) - m.tpref) / (m.ttol + 0.3), -1.5, 1.5);
    inp[IN.TOX] = w.tox[idx];
    for (let k = 0; k < 3; k++) {
      const arr = w.chem[k];
      inp[IN.CH_A + k] = Math.tanh(arr[idx] * 2);
      const fx = probe(m.x + ch * 9, m.y + sh * 9), bx = probe(m.x - ch * 9, m.y - sh * 9);
      const lx = probe(m.x - sh * 9, m.y + ch * 9), rx = probe(m.x + sh * 9, m.y - ch * 9);
      inp[IN.GA_F + k * 2] = Math.tanh(((fx >= 0 ? arr[fx] : 0) - (bx >= 0 ? arr[bx] : 0)) * 6);
      inp[IN.GA_S + k * 2] = Math.tanh(((lx >= 0 ? arr[lx] : 0) - (rx >= 0 ? arr[rx] : 0)) * 6);
    }
    // innate smell reflex (independent of the brain, added to steering): sniff three cells out and a bit further,
    // be drawn to scents it likes and pushed away from ones it dislikes; everybody flees toxin
    let rt = 0, rth = 0;
    const sniff = (arr, dist) => {
      const f = probe(m.x + ch * dist, m.y + sh * dist), l = probe(m.x - sh * dist, m.y + ch * dist), r = probe(m.x + sh * dist, m.y - ch * dist);
      const here = arr[idx], ahead = f >= 0 ? arr[f] : 0;
      return [ahead - here, (l >= 0 ? arr[l] : 0) - (r >= 0 ? arr[r] : 0), here + ahead];
    };
    for (let k = 0; k < 3; k++) {
      const a = m.aff[k]; if (a > -0.12 && a < 0.12) continue;
      const arr = w.chem[k];
      let tf = 0, ts = 0, tot = 0;
      for (let q = 1; q <= 2; q++) { const [gf, gs, c] = sniff(arr, q * 26); tf += gf; ts += gs; tot += c; }
      if (tot < 0.01) continue;
      const side = Math.tanh(ts * 5), fwd = Math.tanh(tf * 5);
      // drawn: turn toward the stronger side, speed up while it gets stronger, turn around when it is behind
      // repelled: the opposite
      const bad = Math.max(0, a > 0 ? -fwd : fwd);
      rt += a * side * 1.9 + (m.id & 1 ? 1 : -1) * Math.abs(a) * bad * 1.2;
      rth += a * fwd * 1.2 + Math.abs(a) * 0.25 * Math.tanh(tot);
    }
    const tgx = sniff(w.tox, 26);
    if (tgx[2] > 0.01) {
      const fear = 1.4 * (1 - m.toxr * 0.6), side = Math.tanh(tgx[1] * 6), fwd = Math.tanh(tgx[0] * 6);
      rt += -fear * side * 1.4 + (fwd > 0 ? (m.id & 1 ? 1 : -1) * fwd * fear : 0);
      rth += fear * 0.5 - fear * fwd * 0.6;
    }
    // temperature: head toward the warmth or cold it prefers, shy away from what is too hot or too cold for it
    {
      const T = airT(w, m.y, w.tempG) - m.tpref, hv = w.heat, d = 26;
      const f = probe(m.x + ch * d, m.y + sh * d), l = probe(m.x - sh * d, m.y + ch * d), r = probe(m.x + sh * d, m.y - ch * d);
      const bad0 = Math.abs(T + hv[idx] + geoT(m.y));
      const vf = f >= 0 ? Math.abs(T + hv[f] + geoT(m.y + sh * d)) : bad0, vl = l >= 0 ? Math.abs(T + hv[l] + geoT(m.y + ch * d)) : bad0, vr = r >= 0 ? Math.abs(T + hv[r] + geoT(m.y - ch * d)) : bad0;
      const dis = clamp((bad0 - m.ttol * 0.4) / 0.5, 0, 1), sc = dis;
      const fwd = Math.tanh((bad0 - vf) * 6), side = Math.tanh((vr - vl) * 6);
      if (dis > 0.12) {
        rt += sc * (side * 1.2 + (m.id & 1 ? 1 : -1) * Math.max(0, -fwd) * 0.9);
        rth += sc * fwd * 0.6 + dis * 0.3;
      }
    }
    if (m.photo > 0.25) {
      const nn = w.nut, a = probe(m.x + ch * 26, m.y + sh * 26), l = probe(m.x - sh * 26, m.y + ch * 26), r2 = probe(m.x + sh * 26, m.y - ch * 26), here = nn[idx];
      rt += m.photo * Math.tanh(((l >= 0 ? nn[l] : here) - (r2 >= 0 ? nn[r2] : here)) * 4);
      rth += m.photo * (0.5 * Math.tanh(((a >= 0 ? nn[a] : here) - here) * 4) + Math.max(0, 0.35 - here) * 1.4);
    }
    if (cdn >= 3 && !globalThis.__NOSPACE) {
      const q = Math.min(1, (cdn - 2) / 5) * (m.pod ? 0.4 : 1) * 0.9, L = Math.hypot(cdx, cdy) || 1, f = (cdx * ch + cdy * sh) / L, sd = (cdy * ch - cdx * sh) / L;
      rt += -q * (Math.tanh(sd * 3) * 0.9 + (m.id & 1 ? 1 : -1) * Math.max(0, f) * 0.5);
      rth += q * (-0.45 * f + 0.1);
    }
    // survival comes first. These are body instincts, not rescues: a hungry creature turns to food, one in danger runs.
    if (!globalThis.__NOSURV) {
      const hunger = clamp((0.5 - m.e / m.cap) / 0.35, 0, 1) * (1 - 0.7 * m.photo);
      if (hunger > 0) {
        const mem = m.mem;
        let tx = 0, ty = 0, got = false;
        if (bp >= 0 && m.plantEff > 0.25 && (bm < 0 || m.meatEff < 0.25 || bpd * m.meatEff <= bmd * m.plantEff)) { tx = food[bp].x; ty = food[bp].y; got = true; }
        else if (bm >= 0 && m.meatEff > 0.25) { tx = food[bm].x; ty = food[bm].y; got = true; }
        else if (mem[2] > 0) { tx = mem[0]; ty = mem[1]; got = true; }
        if (got) {
          const dx = tx - m.x, dy = ty - m.y, d = Math.hypot(dx, dy) || 1, f = (dx * ch + dy * sh) / d, sd = (dy * ch - dx * sh) / d;
          rt += hunger * (1.4 * Math.tanh(sd * 3) + (f < -0.3 ? (m.id & 1 ? 0.8 : -0.8) : 0));
          rth += hunger * (d < 18 && f < 0.5 ? -0.5 : 0.25 + 0.5 * Math.max(0, f));       // ease off when the food is close but off to the side, so it is not overshot
        }
        m.thrCap = got ? 1 : 1 - 0.35 * hunger;                                             // nothing to eat in sight: do not waste energy sprinting
      } else m.thrCap = 1;
      const tp = inp[IN.THREAT_P];
      if (tp > 0.4 && !(m.tool >= 0 && m.tool <= 2) && m.diet < 0.35) {                      // unarmed plant-eaters run from whatever bites
        const q = Math.min(1, (tp - 0.4) / 0.35), f = inp[IN.THREAT_F], sd = inp[IN.THREAT_S];
        rt += -q * 1.3 * (Math.tanh(sd * 6) || (m.id & 1 ? 1 : -1)); rth += q * (f > 0 ? 0.25 : 0.8);
      }
    } else m.thrCap = 1;
    // born killers: a body built for meat goes after prey by instinct, and idles along to save energy when none is in sight
    m.hunting = 0;
    if (!globalThis.__NOSURV && m.diet > 0.65 && m.e < m.cap * HUNGRY) {                 // a fed predator leaves everyone alone
      const q = byp >= 0 ? byp : bn >= 0 && motes[bn].sp !== m.sp && relOf(m, motes[bn]) === 0 && motes[bn].r <= m.r * 1.35 ? bn : -1;
      if (q >= 0) {
        const t = motes[q], dx = t.x - m.x, dy = t.y - m.y, d = Math.hypot(dx, dy) || 1, f = (dx * ch + dy * sh) / d, sd = (dy * ch - dx * sh) / d;
        rt = 2.2 * Math.tanh(sd * 3) + (f < -0.3 ? (m.id & 1 ? 0.9 : -0.9) : 0); rth = 0.55 + 0.45 * Math.max(0, f); m.hunting = 1; m.preyId = t.id;
        m.thrCap = d < 45 && f < 0.75 ? 0.42 : 1;                    // slow down to turn onto prey that is close but off to one side, instead of circling it
      } else { m.hunting = 0; if (bm < 0) m.thrCap = Math.min(m.thrCap, 0.45); }
    }
    // the nasty little guys are always on the lookout for scraps
    if (!globalThis.__NOSURV && (m.brood || (m.para && !m.latch)) && m.e < m.cap * PEST.hungry) {
      const k = bm >= 0 && (bp < 0 || bmd <= bpd * 2) ? bm : bp;
      if (k >= 0) { const dx = food[k].x - m.x, dy = food[k].y - m.y, d = Math.hypot(dx, dy) || 1, f = (dx * ch + dy * sh) / d, sd = (dy * ch - dx * sh) / d; rt += PEST.pull * Math.tanh(sd * 3); rth += PEST.pull * (d < 18 && f < 0.5 ? -0.4 : 0.2 + 0.3 * Math.max(0, f)); m.thrCap = 1; }
    }
    if (!globalThis.__NOECO) { const ex = ecoReflex(w, m, idx, ch, sh); rt += ex[0]; rth += ex[1]; }
    m.rt = clamp(rt, -1.5, 1.5); m.rth = clamp(rth, -1, 1); if (globalThis.__NOREFLEX) { m.rt = 0; m.rth = 0; }
  } else { m.rt = 0; m.rth = 0; }
  {   // walls are solid: steer away from them whatever the brain thinks
    const wl = inp[IN.WALL_L], wr = inp[IN.WALL_R], wf = inp[IN.WALL_F];
    if (wl + wr + wf > 0) {
      const sg = wf > 0 && wl === wr ? (m.id & 1 ? 1 : -1) : 0;
      m.rt = clamp(m.rt - wl * 1.1 + wr * 1.1 + sg * wf * 1.3, -1.5, 1.5); m.rth = clamp(m.rth - wf * 0.6, -1, 1);
    }
  }
  if (idx >= 0) inp[IN.NUT] = w.nut[idx] * 2 - 1;
  inp[IN.LIGHT] = w.light - 0.6; inp[IN.SICK] = m.sick > 0 ? 1 : 0;
  inp[IN.CLOCK] = Math.sin(w.t * 0.9 + (m.id % 7)); inp[IN.NOISE] = rand() * 2 - 1;
  inp[IN.HURT] = m.hurt > 0 ? 1 : 0;

  // short-term memory: remember where food was and where it got hurt; memories fade with time and clear when reached
  {
    const mem = m.mem, fade = dtt / 15;
    mem[2] = Math.max(0, mem[2] - fade); mem[5] = Math.max(0, mem[5] - fade * 1.2);
    const fb = bp >= 0 && (bm < 0 || bpd <= bmd) ? food[bp] : bm >= 0 ? food[bm] : null;
    if (globalThis.__NOMEM) { mem[2] = 0; mem[5] = 0; }
    if (fb && !globalThis.__NOMEM) { mem[0] = fb.x; mem[1] = fb.y; mem[2] = 1; }
    if (m.hurt > 0.3 && bn >= 0) { mem[3] = motes[bn].x; mem[4] = motes[bn].y; mem[5] = 1; }
    if (mem[2] > 0) {
      const dx = mem[0] - m.x, dy = mem[1] - m.y, d = Math.hypot(dx, dy) || 1;
      if (d < m.r + 5 && !fb) mem[2] = 0;
      else { inp[IN.MEM_FOOD_F] = ((dx * ch + dy * sh) / d) * mem[2]; inp[IN.MEM_FOOD_S] = ((dy * ch - dx * sh) / d) * mem[2]; inp[IN.MEM_FOOD_T] = mem[2]; }
    }
    if (mem[5] > 0) {
      const dx = mem[3] - m.x, dy = mem[4] - m.y, d = Math.hypot(dx, dy) || 1;
      inp[IN.MEM_FOE_F] = ((dx * ch + dy * sh) / d) * mem[5]; inp[IN.MEM_FOE_S] = ((dy * ch - dx * sh) / d) * mem[5]; inp[IN.MEM_FOE_T] = mem[5];
    }
    m.mood += (((m.e / m.cap) - 0.5) * 2 - m.mood) * Math.min(1, dtt / 20); inp[IN.MOOD] = m.mood;
  }
  runBrain(m.net, inp);
  const o = m.o;
  if (!globalThis.__NOSURV && m.e < m.cap * 0.35) {
    for (let k = 0; k < 3; k++) if (o[OUT.EMIT_A + k] > 0) o[OUT.EMIT_A + k] = 0;
    if (o[OUT.XFER] > 0) o[OUT.XFER] = 0;
  }
  if (m.diet > 0.65 && tgt && tgt.sp === m.sp && o[OUT.BITE] > 0 && !globalThis.__NOSURV) o[OUT.BITE] = 0;          // born killers do not eat their own pack
  if (m.diet > 0.65 && m.e >= m.cap * HUNGRY && !globalThis.__NOSURV) o[OUT.BITE] = Math.min(o[OUT.BITE], 0);
  if (m.hunting) { o[OUT.TURN] *= 0.2; o[OUT.THRUST] = Math.max(o[OUT.THRUST], 0.7); }      // while the hunting instinct has the scent, it does the driving
  if (!globalThis.__NOSURV && m.diet > 0.65 && tgt && tgt.sp !== m.sp && m.e < m.cap * HUNGRY && relOf(m, tgt) === 0) o[OUT.BITE] = 1;       // and it bites what it catches
  if (!globalThis.__NOECO) ecoAct(w, m, tgt, o, dtt, idx);
  m.jetOn = m.jet > 0 && m.e > m.cap * 0.35 && (inp[IN.THREAT_P] > 0.45 || (m.diet > 0.25 && inp[IN.PREY_P] > 0.4 && o[OUT.BITE] > 0));
  // where the arms reach (for drawing): toward a victim when biting, otherwise toward food that is close
  {
    let ak = 0, ax = 0, ay = 0;
    if (bn >= 0 && o[OUT.BITE] > 0.3 && bnd < 90 * 90) { ak = 2; ax = motes[bn].x; ay = motes[bn].y; }
    else if (bp >= 0 && bpd < 70 * 70 && m.plantEff > 0.05 && (bm < 0 || bpd <= bmd)) { ak = 1; ax = food[bp].x; ay = food[bp].y; }
    else if (bm >= 0 && bmd < 70 * 70 && m.meatEff > 0.1) { ak = 1; ax = food[bm].x; ay = food[bm].y; }
    m.aimK = ak; m.aimX = ax; m.aimY = ay; m.aimT = w.t;
  }

  if (w.steer && w.steer.id === m.id && m.fav) {          // steered: bites only on your say-so, and builds, sprays, digs, gives and steals nothing on its own
    o[OUT.BITE] = w.steer.bite ? 1 : -1; o[OUT.XFER] = 0; o[OUT.DIG] = w.steer.dig ? 1 : -1;
    for (let k = 0; k < 3; k++) o[OUT.EMIT_A + k] = w.steer.smell === k ? 1 : 0;
    for (let k = 0; k < 4; k++) o[OUT.B_WALL + k] = w.steer.build === k + 1 ? 1 : -1;
    jAdd(w, m, 'life', 'You took the wheel and steered it yourself.', 'steer', 300);
  }
  // -- friendships: spending time near a non-hostile mote builds a bond; being bitten or drained makes a grudge; bonds fade
  if (bn >= 0) {
    const o = motes[bn];
    if (bnd < (m.r + o.r + 24) * (m.r + o.r + 24) && m.fr.get(o.id) !== -1) {
      if (m.hurt > 0.3 && o.o[OUT.BITE] > 0.3 && inp[IN.CONTACT] === 1) grudge(w, m, o); else bump(w, m, o, 0.09 * dtt * (0.5 + 0.8 * m.g.b[B.BOND]));
    }
  }
  // -- pods: two motes with a strong mutual bond stick together and even out their energy, so bonded groups ride out famine together
  m.pod = 0;
  if (bn >= 0 && !globalThis.__NOPOD) {
    const o2 = motes[bn], fa = m.fr.get(o2.id) || 0, fb = o2.fr.get(m.id) || 0;
    if (fa > 0.55 && fb > 0.55 && bnd < 130 * 130) {
      m.pod = o2.id; const d = Math.sqrt(bnd) || 1, dx = o2.x - m.x, dy = o2.y - m.y;
      if (d > 50) { const side = (dy * ch - dx * sh) / d; m.rt = clamp(m.rt - side * 0.5, -1.5, 1.5); m.rth = clamp(m.rth + 0.15, -1, 1); }
      const mf = m.e / m.cap, of = o2.e / o2.cap;
      if (mf > of + 0.05 && d < m.r + o2.r + 30) { const a = Math.min(m.e * 0.3, (mf - of) * Math.min(m.cap, o2.cap) * 0.2 * dtt); if (a > 0) { m.e -= a; o2.e = Math.min(o2.cap, o2.e + a * 0.95); w.counters.podShared = (w.counters.podShared || 0) + a; milestone(w, 'pod', m.name + ' and ' + o2.name + ' have formed a pod: they stay together and share food.'); } }
    }
  }
  if (m.fr.size) for (const [id, s] of m.fr) {
    if (!w.byId.has(id)) { m.fr.delete(id); continue; }
    const ns = s * (1 - 0.012 * dtt) + (s < 0 ? 0.004 * dtt : 0);
    if (Math.abs(ns) < 0.05) m.fr.delete(id); else m.fr.set(id, ns);
  }
  // -- eating
  if (m.e < m.cap) {
    if (bp >= 0 && bpd < (m.r + 3 + m.greach) * (m.r + 3 + m.greach) && m.plantEff > 0.05) {
      const f = food[bp]; jEat(w, m, false); ecoGraze(w, m, false); m.actT = w.t; m.actK = 1; m.actX = f.x; m.actY = f.y; m.actF = 0; m.actS = rand() < 0.5 ? -1 : 1; f.dead = true; const gE = f.e * (f.k === ALGAE ? 0.5 + m.gills * 0.8 : 1) * m.intake * m.plantEff * m.gatherK * (m.para || m.brood ? PEST.scrap : 1); m.e = Math.min(m.cap, m.e + gE); giveNut(w, m.x, m.y, NUT.excrete * gE);
    }
    if (bm >= 0 && bmd < (m.r + 3 + m.greach) * (m.r + 3 + m.greach) && !food[bm].dead && m.meatEff > 0.1) {
      const f = food[bm]; jEat(w, m, true); ecoGraze(w, m, true); m.actT = w.t; m.actK = 1; m.actX = f.x; m.actY = f.y; m.actF = 1; m.actS = rand() < 0.5 ? -1 : 1; f.dead = true; const gE = f.e * m.intake * m.meatEff * m.gatherK * (m.para || m.brood ? PEST.scrap : 1); m.e = Math.min(m.cap, m.e + gE); giveNut(w, m.x, m.y, NUT.excrete * gE);
    }
  }
  // -- bite
  if (tgt && o[OUT.BITE] > 0.3 && !tgt.dead && !ecoKin(m, tgt)) {          // nobody bites family
    if (w.t - m.actT > 0.3 || m.actK === 1) m.actS = rand() < 0.5 ? -1 : 1;
    m.actT = w.t; m.actK = 2; m.actX = tgt.x; m.actY = tgt.y;
    if (tgt.sting && m.fav && jAdd(w, m, 'fight', `Was poisoned by ${tgt.name}'s stinger.`, 'stung', 120)) jStat(w, m, 'stung');
    if (tgt.sting) m.venom = Math.max(m.venom, 3 + 4 * tgt.sting);          // biting a stinger hurts
    if (m.sting) tgt.venom = Math.max(tgt.venom, 2 + 3 * m.sting);
    const p = clamp(1.5 + ecoMob(m, tgt) + m.hitB + (m.r - tgt.r) * 0.28 - tgt.armor * 2.2 * (1 - m.pierce) + (m.maxSp - tgt.maxSp) / 45, 0, 3) * dtt * (m.diet <= HUNT.at && tgt.diet > HUNT.at && !tgt.para && !tgt.brood && !(w.challenge && w.challenge.line === m.ln) ? BITE.guard : 1) * (tgt.para ? (tgt.latch === m.id ? 0.0012 : 0) : 1) * aquaticBite(w, m, tgt);
    if (!tgt.fav && rand() < p) {
      const gainE = (tgt.e * 0.5 + tgt.r * 6) * Math.max(globalThis.__MF || 0.05, m.meatEff) * m.intake * (globalThis.__BG || 2.5) * ecoChain(m, tgt) * (m.diet > HUNT.at && !m.para && !m.brood ? BITE.feast : 1);
      m.e = Math.min(m.cap, m.e + gainE); m.kills++; w.counters.kills++; m.actK = 3;
      if (m.fav) { jStat(w, m, 'kills'); jAdd(w, m, 'fight', `Hunted down and ate ${tgt.name}${tgt.sp === m.sp ? ', one of its own crew' : w.species.get(tgt.sp) ? ' of ' + tribe(w.species.get(tgt.sp).name) : ', from another crew'}.`); }
      if (kill(w, tgt, 'eaten', m.id)) { milestone2(w, m, 'kill', `First kill: ${m.name} caught ${tgt.name}.`); if (tgt.sp === m.sp) milestone(w, 'cannibal', `Cannibalism! ${m.name} ate one of its own crew.`); }
    } else { m.e -= 0.4; tgt.hurt = 1; grudge(w, tgt, m); ecoBitten(w, tgt, m);
      if (tgt.fav && jAdd(w, tgt, 'fight', `Was attacked by ${m.name}${w.species.get(m.sp) ? ' of ' + tribe(w.species.get(m.sp).name) : ''}. Nothing can eat an immortal.`, 'bitby', 150)) { jStat(w, tgt, 'attacked'); if (w.journals && w.journals[tgt.id]) w.journals[tgt.id].day.fights++; }
      if (m.fav) jAdd(w, m, 'fight', `Bit ${tgt.name}.`, 'bite', 400);
    }
  }
  if (m.dead) return;
  // -- give / take energy
  const xf = o[OUT.XFER];
  if (xf > 0.25 || xf < -0.25) {
    if (stHere === 4 && !tgt) {
      if (xf > 0) { const a = Math.min(Math.max(0, m.e - m.cap * 0.25), 8 * xf * dtt, 250 - w.store[idx]); if (a > 0) { w.store[idx] += a; m.e -= a; w.counters.stored += a; milestone2(w, m, 'granary', `${m.name} stocked a granary: hoarding has begun.`); } }
      else { const a = Math.min(w.store[idx], 8 * -xf * dtt, m.cap - m.e); if (a > 0) { w.store[idx] -= a; m.e += a * 0.92; } }
    } else if (tgt) {
      if (xf > 0) { const a = Math.min(m.e * 0.5, 6 * xf * dtt); if (a > 0 && tgt.e < tgt.cap) { if (m.fav) { jStat(w, m, 'gifts'); jAdd(w, m, 'deed', `Shared its food with ${tgt.name}${relOf(m, tgt) > 0 ? ', a relative' : ''}.`, 'gave', 600); } if (tgt.fav) jAdd(w, tgt, 'friend', `${m.name} shared food with it.`, 'got', 600); m.e -= a; tgt.e = Math.min(tgt.cap, tgt.e + a * 0.9); w.counters.shared += a; bump(w, m, tgt, 0.25); bump(w, tgt, m, 0.25); if (relOf(m, tgt) > 0) { w.counters.famGifts += a; milestone2(w, m, 'family', `${m.name} fed a hungry relative (${tgt.name}). Family care has begun.`); } else if (tgt.sp === m.sp) milestone2(w, m, 'share', `${m.name} shared energy with a neighbour: cooperation.`); } }
      else { const a = tgt.fav || ecoKin(m, tgt) ? 0 : Math.min(tgt.e * 0.3, 1.2 * -xf * dtt * (1 - tgt.armor * 0.7), m.cap - m.e); if (a > 0) { tgt.e -= a; m.e += a * 0.42; m.e -= 0.5 * dtt; tgt.hurt = 1; grudge(w, tgt, m); w.counters.stolen += a; if (m.fav) { jStat(w, m, 'stolen'); jAdd(w, m, 'deed', `Stole energy from ${tgt.name}.`, 'stole', 900); } milestone2(w, m, 'parasite', `${m.name} is draining a neighbour: a parasite.`); } }
    }
  }
  // -- chemistry
  if (idx >= 0) for (let k = 0; k < 3; k++) { const e = o[OUT.EMIT_A + k]; if (e > 0.05) w.chem[k][idx] = Math.min(3, w.chem[k][idx] + e * 1.2 * dtt); }
  // -- build and dig
  m.cdB -= dtt; m.cdD -= dtt;
  if (m.cdB <= 0 && idx >= 0 && w.stCount < 3200 && (globalThis.__NOSURV || m.e > m.cap * 0.5 || (w.steer && w.steer.id === m.id && w.steer.build))) {
    let bt = 0, best = 0.5;
    for (let k = 0; k < 4; k++) if (o[OUT.B_WALL + k] > best) { best = o[OUT.B_WALL + k]; bt = k + 1; }
    if (bt && !(bt === 3 && (w.nNest || 0) > 62) && !(bt === 1 && (w.walls || 0) > TOWN.walls)) {
      const cost = [0, 9, 13, 16, 12][bt];
      if (m.e > cost * 2.5) {
        let ti = idx;
        if (bt === 1) ti = cidx(m.x + ch * (m.r + CELL * 0.7), m.y + sh * (m.r + CELL * 0.7));
        if (ti >= 0 && !(w.steer && w.steer.id === m.id)) { ti = ecoSite(w, m, bt, ti); if (ti < 0) m.cdB = 1; }   // on their own they build towns, not litter
        if (ti >= 0 && w.hill && bt !== 1 && w.steer && w.steer.id === m.id) for (let k = 0; k < 8 && !floorUnder(w, ti) && w.st[ti + GN] === 0; k++) ti += GN;      // driven: it goes down onto the floor below
        if (ti >= 0) {
          const cur = w.st[ti];
          if (cur === bt && w.hp[ti] < 255 && w.hp[ti] > 0) { w.hp[ti] = Math.min(250, w.hp[ti] + 60); m.e -= cost * 0.4; m.cdB = 2; }
          else if (cur === 0 && !(bt !== 1 && w.hill && !floorUnder(w, ti)) && !(bt === 1 && w.hill && m.y > GROUND - CELL && !(w.steer && w.steer.id === m.id))) {   // below ground they will not wall up a tunnel on their own; told to, they do
            w.st[ti] = bt; w.hp[ti] = 200; m.e -= cost; m.cdB = 3; w.counters.built++; w.stCount++; if (bt === 1) w.walls = (w.walls || 0) + 1;
            ecoBuilt(w, m, ti, bt);
            if (w.steer && w.steer.id === m.id) { w.steer.build = 0; w.steer.did = ['', 'wall', 'farm', 'nest', 'granary'][bt]; }
            if (bt === 1) for (const f of w.food) if (cidx(f.x, f.y) === ti) f.dead = true;
            if (m.fav && w.journals && w.journals[m.id]) { const what = ['', 'wall', 'farm', 'nest', 'granary'][bt], b = w.journals[m.id].stats.built; b[what] = (b[what] || 0) + 1; if (b[what] === 1 || b[what] % 10 === 0) jAdd(w, m, 'deed', b[what] === 1 ? `Built its first ${what} as an immortal.` : `Has now built ${b[what]} ${what === 'granary' ? 'granaries' : what + 's'}.`); }
            milestone2(w, m, 'build' + bt, `First ${['', 'wall', 'farm', 'nest', 'granary'][bt]} built by ${m.name}.`);
          } else m.cdB = 1;
        }
      }
    }
  }
  if (m.cdD <= 0 && (o[OUT.DIG] > 0.5 || (w.nMark && m.e > m.cap * 0.25 && isDigger(m))) && idx >= 0) {
    const ti = cidx(m.x + ch * (m.r + CELL * 0.7), m.y + sh * (m.r + CELL * 0.7));
    if (ti >= 0 && w.st[ti] === SOIL) {                    // earth: claws take a bite when there is a reason to
      if ((isDigger(m) && (w.mark[ti] || (o[OUT.DIG] > 0.5 && m.crowd > 4 && rand() < 0.2 && (w.open || 0) < roomToDig(w)))) || (w.steer && w.steer.id === m.id)) {
        w.hp[ti] = Math.max(0, w.hp[ti] - (w.steer && w.steer.id === m.id ? 60 : 20)); m.e -= 0.5; m.cdD = 1.2;
        if (!w.hp[ti]) { openSoil(w, ti); w.counters.dug++; hooks.dug(w, m); if (w.steer && w.steer.id === m.id) { w.steer.dig = false; w.steer.did = 'dug'; } milestone(w, 'dig', `${m.name} broke through into new ground.`); }
      } else m.cdD = 1;
    } else if (o[OUT.DIG] > 0.5 && ti >= 0 && w.st[ti] > 0 && w.st[ti] < 255 && w.hp[ti] < 255 && !(w.own[ti] && (w.own[ti] === m.ln || ecoOurs(w, m, w.own[ti]) || hooks.friendly(m, w.own[ti]) || (m.e > m.cap * 0.4 && !(w.steer && w.steer.id === m.id))))) { /* nobody tears down their own packs work, and only a hungry stranger bothers with another's: it takes several goes (yours, steering, just one) */ const mine = w.steer && w.steer.id === m.id; const slow = !mine && w.own[ti]; m.e -= 1; m.cdD = slow ? 3 : 1.2; if (slow && w.hp[ti] > 30) w.hp[ti] -= 30; else { w.st[ti] = 0; w.hp[ti] = 0; w.counters.dug++; if (mine) { w.steer.dig = false; w.steer.did = 'dug'; } w.stCount--; milestone(w, 'dig', `${m.name} tore down a structure.`); } }
  }
  // -- reproduction
}

// ---------- families and friendships ----------
// relation: parent/child 1, sibling 0.5, otherwise 0. Friendship is each mote's own memory (max 4), strength +1 friend, -1 grudge.
export function relOf(m, o) {
  if (o.id === m.pa || o.id === m.pb || m.id === o.pa || m.id === o.pb) return 1;
  if ((m.pa && (m.pa === o.pa || m.pa === o.pb)) || (m.pb && (m.pb === o.pa || m.pb === o.pb))) return 0.5;
  return 0;
}
function bump(w, m, o, amt) {
  const cur = m.fr.get(o.id) || 0;
  if (cur < 0 && amt < 0.2) return;
  const ns = Math.min(1, cur + amt);
  if (!m.fr.has(o.id) && m.fr.size >= 4) {            // full address book: drop the weakest friend
    let wid = 0, wv = 9; for (const [id, s] of m.fr) { const v = s < 0 ? 5 + Math.abs(s) : s; if (v < wv) { wv = v; wid = id; } }
    if (wv >= ns) return; m.fr.delete(wid);
  }
  m.fr.set(o.id, ns);
  if (cur < 0.7 && ns >= 0.7) {
    w.counters.friends++;
    if (m.fr.get(o.id) >= 0.7 && o.fr.get(m.id) >= 0.7) milestone(w, 'friends', `${m.name} and ${o.name} have become best friends.`);
  }
}
function grudge(w, m, o) {
  if (ecoKin(m, o)) return;                       // family and good neighbours forgive: no grudges among their own
  if ((m.fr.get(o.id) || 0) < -0.5) { m.fr.set(o.id, -1); return; }
  if (!m.fr.has(o.id) && m.fr.size >= 4) { let wid = 0, wv = 9; for (const [id, s] of m.fr) { const v = s < 0 ? 5 + Math.abs(s) : s; if (v < wv) { wv = v; wid = id; } } m.fr.delete(wid); }
  if ((m.fr.get(o.id) || 0) >= 0) w.counters.grudges++;
  m.fr.set(o.id, -1);
  if ((o.fr.get(m.id) || 0) <= -0.5 && !w.noLog && w.t - (w.lastRival || -1e9) > 60) {      // both hold a grudge: a rivalry
    const rv = w._rv || (w._rv = new Set()), key = Math.min(m.id, o.id) + ':' + Math.max(m.id, o.id);
    if (!rv.has(key)) { if (rv.size > 3000) rv.clear(); rv.add(key); w.lastRival = w.t; w.counters.rivalries = (w.counters.rivalries || 0) + 1; log(w, `Rivalry: ${m.name} and ${o.name} each hold a grudge against the other.`, 'rival'); }
  }
  if (relOf(m, o) > 0) milestone(w, 'betray', `${o.name} hurt its own relative ${m.name}. Family betrayal.`);
}

function birth(w, pa, pb, energy, twin) {
  const asked = energy;
  pa.bred = w.t; if (pb) pb.bred = w.t;
  const lineId = pa.ln || pa.id;
  const g = pb ? cross(pa.g, pb.g) : cloneG(pa.g);
  const mixed = pb && pa.sp !== pb.sp;
  if (mixed) for (const k of [B.SPEED, B.SENSE, B.ARMOR, B.EFFIC, B.TOXR, B.DISR, B.FAT, B.LIFE]) g.b[k] = Math.max(pa.g.b[k], pb.g.b[k]);      // a cross of two kinds takes the best of both
  if (pa.g.sup || (pb && pb.g.sup)) g.sup = pa.g.sup || pb.g.sup;           // super-motes breed true
  mutateG(g);
  const a = rand() * 6.283, d = pa.r + 3;
  let x = pa.x + Math.cos(a) * d, y = pa.y + Math.sin(a) * d;
  if (x * x + y * y > EDGE * EDGE || solidAt(w, x, y)) { x = pa.x; y = pa.y; }
  const idx = cidx(x, y);
  if (idx >= 0 && w.st[idx] === 3) energy *= 1.25;
  if (pb) {
    if (relOf(pa, pb) > 0) { energy *= 0.6; w.counters.inbred++; milestone(w, 'inbred', `${pa.name} mated with a close relative. The child is weak.`); }
    else if ((pa.fr.get(pb.id) || 0) > 0.5) { energy *= 1.15; w.counters.devoted++; milestone(w, 'pair', `${pa.name} and ${pb.name} are a bonded pair with a child.`); }
  }
  const c = makeMote(w, g, x, y, energy, Math.max(pa.gen, pb ? pb.gen : 0) + 1);
  c.name = personName(lastNameOf(pa.name)); c.ln = lineId;
  c.par = pa.id; c.pa = pa.id; c.pb = pb ? pb.id : 0; c.anc = [pa.name].concat(pa.anc).slice(0, 3);
  c.fr.set(pa.id, 0.6); pa.fr.size < 4 && pa.fr.set(c.id, 0.6); if (pb) { c.fr.set(pb.id, 0.6); pb.fr.size < 4 && pb.fr.set(c.id, 0.6); }
  if (pb) pb.kids++; pa.kids++;
  const kind = w.species.get(pa.sp);
  if (mixed && kind && dist(c.g, kind.rep) < SPLIT * 1.6) c.sp = pa.sp; else assignSpecies(w, c, pa.sp);          // a cross stays in its first parent's kind unless it is truly new
  w.counters.births++; pb ? w.counters.sexual++ : w.counters.asexual++;
  if (pb) milestone(w, 'sex', 'The first mating: two parents, one child, mixed brains.');
  jBirth(w, pa, pb, c);
  if (c.net.nh > 0) milestone(w, 'hidden', `A brain grew a new neuron (${c.name}). Brains are getting more complex.`);
  if (mixed) { w.counters.hybrids = (w.counters.hybrids || 0) + 1; milestone(w, 'hybrid', `${pa.name} and ${pb.name}, from two different crews, had young together.`); }
  layEgg(w, c, pa, pb);                                         // life starts as an egg: it must survive until it hatches
  if (!twin && pa.g.sup && pa.g.sup.twins) birth(w, pa, pb, asked * 0.9, true);
}

// ---------- slow systems ----------
function growFood(w, dt) {
  countPatches(w);
  const roomy = w.hill ? 1.5 : 1;        // the wide hill has that much more ground to feed
  const rate = GROW.rate * roomy * w.fert * (w.hill ? 0.65 + 0.45 * w.light : w.light) * (w.bloom > 0 ? 3 : 1) * (w.drought > 0 ? 0.45 : 1);
  const hold = Math.min(w.foodMax, GROW.cap * (w.hill ? 1.17 : 1) * clamp(w.fert, 0.3, 1.5) * (w.bloom > 0 ? 1.35 : 1) * (w.drought > 0 ? 0.7 : 1));
  if (w.drought > 0) w.drought -= dt;
  const landStock = w.nWater ? w.food.reduce((n, f) => n + Number(f.k !== ALGAE), 0) : w.food.length;
  const room = w.foodMax - landStock;
  if (w.bloom > 0) w.bloom -= dt;
  let n = rate * dt * clamp(2 * (1 - landStock / hold), 0, 1), k = 0;      // growth eases off as the dish fills
  while (n > 0 && k < room) {
    if (n >= 1 || rand() < n) { const f = spawnFood(w, null, null, 0, 18); if (f) { const ix = cidx(f.x, f.y); if (ix >= 0) { if (rand() > Math.min(w.nut[ix], w.base ? w.base[ix] * 1.3 + 0.15 : 9)) { w.food.pop(); w.patch[patchIdx(f.x, f.y)]--; } else { f.e = 18 * (0.7 + 0.46 * Math.min(1.2, w.nut[ix])); w.nut[ix] = Math.max(0, w.nut[ix] - NUT.pellet); } } } }
    n -= 1; k++;
  }
}
function freeSpot(w, x, y) {
  const gx0 = Math.floor((x + R) / CELL), gy0 = Math.floor((y + R) / CELL);
  for (let r = 1; r <= 16; r++) {
    let best = null, bd = 1e9;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const cx = (gx0 + dx + 0.5) * CELL - R, cy = (gy0 + dy + 0.5) * CELL - R;
      if (cx * cx + cy * cy > EDGE * EDGE || solidAt(w, cx, cy)) continue;
      const d = dx * dx + dy * dy; if (d < bd) { bd = d; best = [cx, cy]; }
    }
    if (best) return best;
  }
  return null;
}
export function clearWalls(w) {
  for (const m of w.motes) if (!m.dead && solidAt(w, m.x, m.y)) { const p = freeSpot(w, m.x, m.y); if (p) { m.x = p[0]; m.y = p[1]; m.v = 0; } }
  const f = w.food; let j = 0;
  for (let i = 0; i < f.length; i++) { const p = f[i]; if (!p.dead && !solidAt(w, p.x, p.y)) f[j++] = p; }
  f.length = j;
}
const FARM_FULL = 2;                                    // how many plants a farm tile holds before it waits to be harvested
const farmHasRoom = (w, i, strength) => w.crop[i] < FARM_FULL || (strength < 255 && w.crop[i] < GROW.farm && w.food.length < w.foodMax);      // your farms stop at a couple per tile; creature farms may stack a few more
function structures(w, dt) {
  if (w.walls > 0) clearWalls(w);
  const N = GN * GN, st = w.st, hp = w.hp;
  let count = 0, walls = 0;
  const wear = w.wear || (w.wear = new Float32Array(N));
  const crop = w.crop || (w.crop = new Uint8Array(N)); crop.fill(0);
  for (const f of w.food) { const c = cidx(f.x, f.y); if (c >= 0 && !f.dead && f.k === 0 && crop[c] < 250) crop[c]++; }
  for (let i = 0; i < N; i++) {
    const t = st[i]; if (t === 0 || t === 255 || t === SOIL) continue;     // earth is not a thing that wears out
    count++; if (t === 1 && hp[i] < 255) walls++;                // great stone never wears, and does not use up the wall allowance
    if (hp[i] < 255) {
      wear[i] += w.own[i] && !(w.lived && w.lived.has(i)) ? 2.6 * dt : (t === 1 ? (w.lived && w.lived.has(i) ? 0.1 : 0.22) : t === 3 ? (w.lived && w.lived.has(i) ? 0.12 : 1) : t === 2 ? (w.lived && w.lived.has(i) ? 0.35 : 0.9) : 0.5) * dt;   // stone and lived-in nests last a long time; empty nests and fields fade
      const n = wear[i] | 0; wear[i] -= n;             // hp holds whole numbers, so slow wear is saved up until it makes one
      const v = hp[i] - n;
      if (v <= 0) { if (t === 4 && w.store[i] > 0) { const n = Math.min(10, Math.ceil(w.store[i] / 18)); for (let q = 0; q < n; q++) spawnFood(w, (i % GN + 0.5) * CELL - R + gauss() * 4, Math.floor(i / GN) * CELL + CELL / 2 - R + gauss() * 4, 0, 18); w.store[i] = 0; } st[i] = 0; hp[i] = 0; count--; }
      else hp[i] = v;
    }
    if (t === 2 && farmHasRoom(w, i, hp[i]) && rand() < (hp[i] === 255 ? 0.12 : 0.16) * w.light * dt) spawnFood(w, (i % GN + 0.5) * CELL - R + (rand() - 0.5) * CELL, Math.floor(i / GN) * CELL + CELL / 2 - R + (rand() - 0.5) * CELL, 0, 18);
  }
  w.stCount = count; w.walls = walls;
  ecoLand(w, dt);
}
function fields(w, dt) {
  const N = GN * GN, heat = w.heat, tox = w.tox, ch = w.chem;
  { const nn = w.nut, sd = w.st, tmp2 = w.tmpArr2 || (w.tmpArr2 = new Float32Array(N)), rg = 1 - Math.exp(-NUT.regen * dt), df = NUT.diff * (dt / 0.25);
    for (let y = 1; y < GN - 1; y++) for (let x = 1; x < GN - 1; x++) {
      const i = y * GN + x; if (sd[i] === 255) { tmp2[i] = 1; continue; } const c = nn[i];
      const l = sd[i - 1] === 255 ? c : nn[i - 1], r = sd[i + 1] === 255 ? c : nn[i + 1], u = sd[i - GN] === 255 ? c : nn[i - GN], d = sd[i + GN] === 255 ? c : nn[i + GN];
      let v = c + df * ((l + r + u + d) / 4 - c) + rg * ((w.base ? w.base[i] : 1) - c); if (v > 1.45) v -= (v - 1.45) * 0.05; tmp2[i] = v;
    }
    for (let i = 0; i < N; i++) { const y = (i / GN) | 0, x = i % GN; if (x > 0 && y > 0 && x < GN - 1 && y < GN - 1) nn[i] = tmp2[i]; } }
  const dh = Math.exp(-0.012 * dt), dtx = Math.exp(-0.03 * dt), dc = Math.exp(-0.16 * dt);
  for (let i = 0; i < N; i++) { heat[i] *= dh; tox[i] *= dtx; }
  for (let k = 0; k < 3; k++) {
    const a = ch[k]; let any = false;
    for (let i = 0; i < N; i++) { if (a[i] > 0.002) { any = true; break; } }
    if (!any) continue;
    const tmp = w.tmpArr || (w.tmpArr = new Float32Array(N));
    for (let y = 1; y < GN - 1; y++) for (let x = 1; x < GN - 1; x++) {
      const i = y * GN + x;
      const sd = w.st; if (sd[i] === 1) { tmp[i] = 0; continue; }
      const c = a[i], l = sd[i - 1] === 1 ? c : a[i - 1], r = sd[i + 1] === 1 ? c : a[i + 1], u = sd[i - GN] === 1 ? c : a[i - GN], d = sd[i + GN] === 1 ? c : a[i + GN];
      tmp[i] = (c * 0.5 + (l + r + u + d) * 0.125) * dc;
    }
    for (let i = 0; i < N; i++) a[i] = tmp[i] < 0.002 ? 0 : tmp[i];
  }
  // toxin spreads a little as well
  if (w.tick % 8 === 0) {
    const tmp = w.tmpArr || (w.tmpArr = new Float32Array(N));
    const sd = w.st, thru = (i, j) => sd[j] === 1 ? tox[i] : tox[j];
    for (let y = 1; y < GN - 1; y++) for (let x = 1; x < GN - 1; x++) { const i = y * GN + x; tmp[i] = sd[i] === 1 ? 0 : tox[i] * 0.92 + (thru(i, i - 1) + thru(i, i + 1) + thru(i, i - GN) + thru(i, i + GN)) * 0.02; }
    for (let i = 0; i < N; i++) tox[i] = tmp[i] < 0.01 ? 0 : tmp[i];
  }
}
// recount a dish that was rearranged by hand (preset worlds); prune also forgets kinds nobody is left of
export function settle(w, prune) { if (prune) for (const id of [...w.species.keys()]) if (!w.motes.some(m => m.sp === id)) w.species.delete(id); w.hist.length = 0; sample(w); }
function sample(w) {
  jTick(w);
  for (const s of w.species.values()) s.count = 0;
  ecoSample(w);
  let sumR = 0, sumDiet = 0, sumC = 0, sumH = 0, sumPhoto = 0, builders = 0;
  const ms = w.motes, lc = new Map(), lrep = new Map();
  for (const m of ms) {
    const ln = m.ln || (m.ln = m.id); lc.set(ln, (lc.get(ln) || 0) + 1); if (!lrep.has(ln)) lrep.set(ln, m);
    const s = w.species.get(m.sp); if (s) s.count++;
    sumR += m.r; sumDiet += m.diet; sumC += m.net.nc; sumH += m.net.nh; sumPhoto += m.photo;
    if (m.fav) { const f = w.favs.find(f => f.id === m.id); if (f) { f.age = m.age; f.kids = m.kids; f.gen = m.gen; } }
    const rec = (key, val) => recordIt(w, key, val, m);
    rec('oldest', m.age); rec('kids', m.kids); rec('kills', m.kills); rec('brain', m.net.nc + m.net.nh * 2); rec('gen', m.gen);
  }
  for (const [ln, c] of lc) {          // family lines: everyone descended from one founder
    if (c < 25) continue;
    const rm = lrep.get(ln), sur = lastNameOf(rm.name) || firstName(rm.name);
    for (const th of [25, 60, 120, 250]) if (c >= th) { const key = 'dyn:' + ln + ':' + th; if (!w.milestones[key]) { w.milestones[key] = w.t; if (!w.noLog) log(w, `The ${sur} family has grown to ${c} creatures.`, 'first'); } }
    if (!w.fame.dynasty || c > w.fame.dynasty.val) w.fame.dynasty = { val: c, name: 'The ' + sur + ' family', sp: rm.sp, t: w.t };
  }
  let alive = 0;
  for (const s of w.species.values()) {
    if (s.count > s.peak) s.peak = s.count;
    if (s.shown === undefined) s.shown = true;           // species from older saves are already known
    if (s.count > 0 && s.count <= 3 && s.shown && s.peak >= 8 && !s.warned) { s.warned = true; if (!w.noLog) log(w, `Only ${s.count} left in ${tribe(s.name)}. Open Menu, The creatures, and tap Help.`, 'event'); } else if (s.count > 8) s.warned = false;
    if (s.count > 0) { alive++; s.ext = 0; if (!s.shown && s.count >= 3) { s.shown = true; const p = w.species.get(s.par); if (!w.noLog) log(w, `A new crew: ${tribe(s.name)}` + (p ? `, split from ${tribe(p.name)}.` : '.'), 'species'); } }
    else if (!s.ext && w.t - s.born > 20) { s.ext = w.t; w.counters.extinct++; if (!w.noLog && s.shown) log(w, `${tribe(s.name, true)} has died out (peak ${s.peak}).`, 'species'); }
  }
  // prune very old extinct species
  if (w.species.size > 260) { for (const [id, s] of w.species) { if (s.ext && w.species.size > 200 && !ms.some(m => m.sp === id) && !isParent(w, id)) w.species.delete(id); } }
  const n = ms.length || 1;
  w.stats = { pop: ms.length, species: alive, food: w.food.length, r: sumR / n, diet: sumDiet / n, conns: sumC / n, hid: sumH / n, photo: sumPhoto / n, struct: w.stCount || 0, sick: w.sick };
  w.hist.push([w.t, ms.length, alive, sumC / n, sumDiet / n, w.stCount || 0]);
  const yr = Math.floor(w.t / YEAR);
  if (yr > w.lastYear) { w.lastYear = yr; if (!w.noLog) yearReview(w); }
  if (w.hist.length > 300) w.hist.shift();
}
function isParent(w, id) { for (const s of w.species.values()) if (s.par === id && !s.ext) return true; return false; }

function randomEvent(w) {
  const pick = rand();
  if (pick < 0.25) { w.bloom = 45; log(w, 'A bloom: food is booming.', 'event'); }
  else if (pick < 0.42) { w.tempEv = -0.8; w.tempEvLeft = 70; log(w, 'A cold snap.', 'event'); }
  else if (pick < 0.59) { w.tempEv = 0.8; w.tempEvLeft = 70; log(w, 'A heatwave.', 'event'); }
  else if (pick < 0.78) { if (w.motes.length > 40) { w.strain = rand(); for (let i = 0; i < 4; i++) infect(w, w.motes[(rand() * w.motes.length) | 0]); w.counters.plagues++; log(w, 'A plague has started.', 'event'); } }
  else if (pick < 0.88) { const a = rand() * 6.283, d = Math.sqrt(rand()) * (R - 150); paint(w, 'toxin', Math.cos(a) * d, Math.sin(a) * d, 90, 1); log(w, 'A toxic spill.', 'event'); }
  else if (pick < 0.94) { if (w.motes.length > 90) { const a = rand() * 6.283, d = Math.sqrt(rand()) * (R - 140); meteor(w, Math.cos(a) * d, Math.sin(a) * d, 70 + rand() * 50); } }
  else if (pick < 0.97) { if (w.motes.length > 60) triggerEvent(w, 'drought'); }
  else { w.bloom = 45; log(w, 'A bloom: food is booming.', 'event'); }
}

// ---------- player tools ----------
const floorUnder = (w, i) => { const s = w.st[i + GN]; return s === SOIL || s === 1; };                // earth or wall: a bed is not a floor, so nothing stacks
// a farm, nest or store belongs on a floor: in each column of the brush, find the ledge at or just under the finger
export function landing(w, x, y, rad) {
  const out = [], gy0 = Math.floor((y + R) / CELL);
  for (let gx = Math.floor((x - rad + R) / CELL); gx <= Math.floor((x + rad + R) / CELL); gx++) {
    if (gx < 0 || gx >= GN || Math.abs((gx + 0.5) * CELL - R - x) > rad) continue;
    let gy = gy0; for (let k = 0; k < 4 && gy > 0 && solidAt(w, (gx + 0.5) * CELL - R, (gy + 0.5) * CELL - R); k++) gy--;      // finger in the ground: come up to its surface
    if (solidAt(w, (gx + 0.5) * CELL - R, (gy + 0.5) * CELL - R)) { const j = gy0 * GN + gx; if (w.st[j] === SOIL) out.push(j); continue; }      // deep in the earth: a spot gets hollowed
    for (let k = 0; k < 16 && gy < GN - 2 && !floorUnder(w, gy * GN + gx); k++) gy++;
    const i = gy * GN + gx; if (w.st[i] !== 255 && floorUnder(w, i)) out.push(i);
  }
  return out;
}
function standOnFloor(w, tool, x, y, rad) {
  const t = { farm: 2, nest: 3, granary: 4 }[tool];
  for (const i of landing(w, x, y, rad)) {
    if (w.st[i] === SOIL) openSoil(w, i);
    if (w.st[i] === t) continue;
    if (isFixed(w, i)) { w.refused = (w.refused || 0) + 1; continue; }
    if (w.st[i] !== 0) continue;
    w.stCount = (w.stCount || 0) + 1; w.st[i] = t; w.hp[i] = 255; w.own[i] = 0;
  }
}
export function paint(w, tool, x, y, rad, dt) {
  if (w.hill && (tool === 'farm' || tool === 'nest' || tool === 'granary')) { standOnFloor(w, tool, x, y, rad); return; }
  const gx0 = Math.floor((x - rad + R) / CELL), gx1 = Math.floor((x + rad + R) / CELL);
  const gy0 = Math.floor((y - rad + R) / CELL), gy1 = Math.floor((y + rad + R) / CELL);
  for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) {
    if (gx < 0 || gy < 0 || gx >= GN || gy >= GN) continue;
    const cx = (gx + 0.5) * CELL - R, cy = (gy + 0.5) * CELL - R, d = Math.hypot(cx - x, cy - y);
    if (d > rad) continue;
    const i = gy * GN + gx, f = 1 - d / rad;
    switch (tool) {
      case 'heat': w.heat[i] = Math.min(1.8, w.heat[i] + 3 * dt * (0.4 + 0.6 * f)); break;
      case 'cold': w.heat[i] = Math.max(-1.8, w.heat[i] - 3 * dt * (0.4 + 0.6 * f)); break;
      case 'toxin': w.tox[i] = Math.min(1, w.tox[i] + 2 * dt * f + (dt >= 1 ? 1 : 0)); break;
      case 'dig': openSoil(w, i); break;
      case 'soil': fillSoil(w, i); break;
      case 'mark': setMark(w, i, true); break;
      case 'wall': case 'farm': case 'nest': case 'granary': {
        if (w.st[i] === 255) break;
        if (w.st[i] === SOIL) { if (tool === 'wall') break; openSoil(w, i); }
        if (isFixed(w, i)) { w.refused = (w.refused || 0) + 1; break; }
        const t = { wall: 1, farm: 2, nest: 3, granary: 4 }[tool];
        if (w.st[i] === 0) w.stCount = (w.stCount || 0) + 1;
        w.st[i] = t; w.hp[i] = 255; w.own[i] = 0; break;
      }
      case 'water': setWater(w, i, true); break;
      case 'erase': setWater(w, i, false); setMark(w, i, false); if (isFixed(w, i)) w.refused = (w.refused || 0) + 1; else if (w.st[i] > 0 && w.st[i] < 255 && w.st[i] !== SOIL) { w.st[i] = 0; w.hp[i] = 0; w.store[i] = 0; w.stCount--; } w.tox[i] = 0; w.heat[i] = 0; for (let k = 0; k < 3; k++) w.chem[k][i] = 0; break;
      case 'chemA': w.chem[0][i] = Math.min(3, w.chem[0][i] + 3 * dt * f); break;
      case 'chemB': w.chem[1][i] = Math.min(3, w.chem[1][i] + 3 * dt * f); break;
      case 'chemC': w.chem[2][i] = Math.min(3, w.chem[2][i] + 3 * dt * f); break;
    }
  }
  if (tool === 'wall') { clearWalls(w); w.walls = Math.max(1, w.walls || 0); }
  if (tool === 'mark') linkMarks(w, x, y, rad);
  if (tool === 'food') w.lure = [x, y, w.t];                          // word gets round: something to eat over there
  if (tool === 'food') { const n = Math.max(1, Math.round(30 * dt * (rad / 40))); for (let i = 0; i < n; i++) { const a = rand() * 6.283, d = Math.sqrt(rand()) * rad; const fx = x + Math.cos(a) * d, fy = y + Math.sin(a) * d; const f = spawnFood(w, fx, fy, wetAt(w, fx, fy) ? ALGAE : 0, 18); if (f && f.k === ALGAE) f.sink = true; } }
  if (tool === 'erase') { for (const f of w.food) if (Math.hypot(f.x - x, f.y - y) < rad) f.dead = true; }
  if (tool === 'smite') w.alarm = [x, y, w.t, 170];
  if (tool === 'smite' || tool === 'plague') {
    for (const m of w.motes) if (!m.dead && Math.hypot(m.x - x, m.y - y) < rad) {
      if (tool === 'plague') { infect(w, m); if (!w.plagueTold) { w.plagueTold = true; w.counters.plagues++; } } else kill(w, m, 'smitten');
    }
    if (tool === 'smite' && w.deadN) { let j = 0; for (let i = 0; i < w.motes.length; i++) if (!w.motes[i].dead) w.motes[j++] = w.motes[i]; w.motes.length = j; w.deadN = 0; }
  }
}
// undo support for the player's brush tools: a copy of every painted field, the structures and the food
export function snapshotFields(w) {
  return { mark: w.mark && w.mark.slice(), water: copyWater(w), st: w.st.slice(), hp: w.hp.slice(), store: w.store.slice(), heat: w.heat.slice(), tox: w.tox.slice(), chem: w.chem.map(c => c.slice()), stCount: w.stCount, fixed: w.fixed ? [...w.fixed.keys()] : null,
    food: w.food.filter(f => !f.dead).map(f => ({ x: f.x, y: f.y, k: f.k, e: f.e, dead: false, age: f.age })) };
}
export function restoreFields(w, sn) {
  putWater(w, sn.water); if (sn.mark) { w.mark.set(sn.mark); w.nMark = sn.mark.reduce((n, v) => n + v, 0); w.hillRev++; } w.st.set(sn.st); w.hp.set(sn.hp); w.store.set(sn.store); w.heat.set(sn.heat); w.tox.set(sn.tox); sn.chem.forEach((c, k) => w.chem[k].set(c));
  if (sn.fixed) for (const i of sn.fixed) if (!isFixed(w, i)) { w.st[i] = 0; w.hp[i] = 0; }      // the maze turned since: leave no ghost walls
  mend(w); recount(w); w.food.length = 0; for (const f of sn.food) w.food.push({ x: f.x, y: f.y, k: f.k, e: f.e, dead: false, age: f.age });
}
export function cleanFood(w) { let j = 0; for (let i = 0; i < w.food.length; i++) if (!w.food[i].dead) w.food[j++] = w.food[i]; w.food.length = j; }
export const inDish = (x, y) => x * x + y * y < EDGE * EDGE;
// a purpose-built predator: big, fast, far-sighted, armed, with a deep belly to last between kills
function apex(hue) {
  const g = hunter(hue), b = g.b, pick = (p, a, c) => (rand() < p ? a : c);
  const set = { SIZE: 0.74 + rand() * 0.26, SPEED: 0.72 + rand() * 0.28, SENSE: 0.8 + rand() * 0.2, DIET: 0.9 + rand() * 0.1, ARMOR: 0.45 + rand() * 0.35, PHOTO: 0, FAT: 0.9 + rand() * 0.1, EFFIC: 0.55 + rand() * 0.35,
    LIFE: 0.6 + rand() * 0.4, REPRO: 0.8 + rand() * 0.2, MUT: 0.35, ARMS: pick(0.45, 0.85, 0.5), ARMLEN: 0.6 + rand() * 0.4, TOOL: rand() * 0.49, JET: pick(0.6, 0.92, 0.1), STING: pick(0.4, 0.92, 0.1), CAMO: pick(0.35, 0.9, 0.1),
    SPIKE: 0.55 + rand() * 0.45, EYES: pick(0.5, 0.5, 0.7), STYLE: rand(), PATTERN: rand(), FIN: 0.4 + rand() * 0.6, TTOL: 0.75, TOXR: 0.4, DISR: 0.5 };
  for (const k in set) b[B[k]] = set[k];
  return g;
}
export const KILLER_CHANCE = 1 / 7;
const HUNGRY = 0.72;
export function spark(w, x, y, forceKiller) {
  if (w.hill && inDish(x, y)) { const i = cidx(x, y); if (i >= 0 && w.st[i] === SOIL) paint(w, 'dig', x, y, 26, 1); }
  if (!inDish(x, y) || solidAt(w, x, y)) return null;                       // nothing is born outside the dish or inside a wall
  let g; const killer = forceKiller === undefined ? rand() < KILLER_CHANCE : forceKiller;
  if (killer) g = apex(rand());
  else if (PACK.length >= 8) {
    g = unpackG(PACK[(rand() * PACK.length) | 0]); for (const id of g.h) if (id >= INNOV) INNOV = id + 1;
    g.b[B.HUE] = rand(); g.b[B.STYLE] = rand(); g.b[B.PATTERN] = rand(); mutateG(g);
  } else g = grazer(rand());
  const ns = newSpecies(w, g, 0); let first = null;
  for (let i = 0; i < (killer ? 3 : 4); i++) {                                           // a founding family, so the new kind has a fighting chance
    const gg = cloneG(g); if (i) mutateG(gg);
    let px = x + (i ? gauss() * 14 : 0), py = y + (i ? gauss() * 14 : 0); if (solidAt(w, px, py) || !inDish(px, py)) { px = x; py = y; }
    const m = makeMote(w, gg, px, py, 0, 0); m.sp = ns.id; m.e = m.cap * (killer ? 0.8 : 0.9); first = first || m;
  }
  log(w, killer ? `A killer has appeared, and it brought family: ${tribe(ns.name)}.` : `A spark of new life: ${tribe(ns.name)}.`, 'life');
  first.apex = killer;
  return first;
}
export function cloneMote(w, m) {
  const g = cloneG(m.g); mutateG(g);
  let cx = m.x + 8, cy = m.y + 8; if (!inDish(cx, cy) || solidAt(w, cx, cy)) { cx = m.x; cy = m.y; }
  const c = makeMote(w, g, cx, cy, m.cap * 0.5, m.gen + 1);
  c.par = m.id; c.anc = [m.name].concat(m.anc).slice(0, 3); m.kids++; assignSpecies(w, c, m.sp);
  return c;
}
export function feedMote(m) { m.e = m.cap; }
const PRIME = 0.3;   // how far through life an immortal ever feels
// who they were on the day they were starred
function portrait(w, m) {
  const sp = w.species.get(m.sp), PLAN = ['grub', 'silverfish', 'woodlouse', 'glass springtail', 'centipede', 'roach', 'tick', 'weevil', 'cave snail', 'beetle', 'cave spider', 'cave moth'], EYES = ['no eyes', 'one big eye', 'two bead eyes', 'a cluster of eyes', 'eyes on stalks'];
  const word = (v, lo, mid, hi) => (v < 0.34 ? lo : v < 0.67 ? mid : hi), b = m.g.b;
  const lines = [`${sp ? tribe(sp.name, true) : 'Crew unknown'}. Generation ${m.gen}, aged ${Math.round(m.age)}s at the time.`,
    `Body: a ${word(b[B.SIZE], 'small', 'middling', 'large')} ${PLAN[m.style]} with ${m.segs} segments and ${EYES[m.eyes]}; ${word(b[B.SPEED], 'slow', 'steady', 'fast')}, with ${word(b[B.SENSE], 'short', 'fair', 'far')} sight.`,
    `Appetite: ${m.photo > 0.5 ? 'lives mostly on sunlight' : m.diet > 0.55 ? 'a meat-eater' : m.diet > 0.2 ? 'eats plants and meat' : 'a plant-eater'}${m.armor > 0.4 ? ', and armoured' : ''}.`];
  lines.push(`Way of life: ${roleOf(m)}.`);
  if (m.arms) lines.push(`Hands: ${m.arms === 2 ? 'two pairs' : 'one pair'} of arms. ${TOOL_INFO[m.tool]}`);
  const parts = ['sting', 'camo', 'jet'].filter(k => m[k]).map(k => PARTS[k][0].toLowerCase()); if (parts.length) lines.push(`Special parts: ${parts.join(', ')}.`);
  lines.push(`Mind: ${m.net.nc} connections and ${m.net.nh} thinking neurons.`);
  if (m.anc.length) lines.push(`Ancestors: ${m.anc.join(', then ')}.`);
  const friends = []; for (const [id, v] of m.fr) if (v > 0.35 && w.byId.get(id)) friends.push(w.byId.get(id).name); if (friends.length) lines.push(`Friends that day: ${friends.join(', ')}.`);
  return lines;
}
export function toggleFav(w, m) {
  m.fav = !m.fav;
  if (!m.fav) m.age = Math.min(m.age, m.life * PRIME);       // it never grew old, so it goes back to being mortal in its prime
  if (m.fav) jOpen(w, m, portrait(w, m)); else jClose(w, m);
  if (m.fav) w.favs.push({ id: m.id, name: m.name, sp: m.sp, hue: m.hue, alive: true, age: m.age, kids: m.kids, gen: m.gen });
  else w.favs = w.favs.filter(f => f.id !== m.id);
}
export function startPlague(w, n = 5) { if (w.motes.length) { w.strain = rand(); for (let i = 0; i < n; i++) infect(w, w.motes[(rand() * w.motes.length) | 0]); w.counters.plagues++; } }
export function triggerEvent(w, kind) {
  if (kind === 'bloom') { w.bloom = 25; log(w, 'You called a bloom.', 'event'); }
  if (kind === 'rain') { w.drought = 0; callRain(w, true); log(w, 'You called a downpour.', 'event'); }
  if (kind === 'cold') { w.tempEv = -0.8; w.tempEvLeft = 70; log(w, 'You called a cold snap.', 'event'); }
  if (kind === 'heat') { w.tempEv = 0.8; w.tempEvLeft = 70; log(w, 'You called a heatwave.', 'event'); }
  if (kind === 'iceage') { w.tempEv = -0.75; w.tempEvLeft = 180; w.drought = Math.max(w.drought || 0, 35); log(w, 'An ice age has begun: deep cold and thin food for three minutes.', 'event'); }
  if (kind === 'drought') { w.drought = 110; log(w, 'A drought: food is scarce.', 'event'); }
}
// a meteor: kills everything in the crater, burns the ground bare, heats and poisons it, then the rim blooms with ash-fed plants
export function meteor(w, x, y, rad = 135) {
  w.alarm = [x, y, w.t, rad * 2.4];
  let dead = 0;
  for (const m of w.motes) if (!m.dead && Math.hypot(m.x - x, m.y - y) < rad) { if (kill(w, m, 'meteor')) dead++; }
  if (w.deadN) { let j = 0; for (let i = 0; i < w.motes.length; i++) if (!w.motes[i].dead) w.motes[j++] = w.motes[i]; w.motes.length = j; w.deadN = 0; }
  for (const f of w.food) if (Math.hypot(f.x - x, f.y - y) < rad) f.dead = true; cleanFood(w);
  const gx0 = Math.floor((x - rad + R) / CELL), gx1 = Math.floor((x + rad + R) / CELL), gy0 = Math.floor((y - rad + R) / CELL), gy1 = Math.floor((y + rad + R) / CELL);
  for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) {
    if (gx < 0 || gy < 0 || gx >= GN || gy >= GN) continue;
    const d = Math.hypot((gx + 0.5) * CELL - R - x, (gy + 0.5) * CELL - R - y); if (d > rad) continue;
    const i = gy * GN + gx, f = 1 - d / rad;
    if (w.st[i] === SOIL) { if (f > 0.25) openSoil(w, i); }
    else if (w.st[i] > 0 && w.st[i] < 255 && !isFixed(w, i)) { w.st[i] = 0; w.hp[i] = 0; w.store[i] = 0; w.stCount--; }
    w.heat[i] = Math.min(1.6, w.heat[i] + 1.4 * f + 0.2); w.tox[i] = Math.min(1, w.tox[i] + 0.8 * f);
  }
  for (let q = 0; q < 50; q++) { const a = rand() * 6.283, d = rad * (1 + rand() * 0.5); spawnFood(w, x + Math.cos(a) * d, y + Math.sin(a) * d, 0, 18); }
  w.counters.meteors = (w.counters.meteors || 0) + 1;
  log(w, 'A meteor struck the hill' + (dead ? ': ' + dead + ' motes were lost.' : '.'), 'event');
  return dead;
}

// ---------- seeing a brain ----------
export function brainView(m) {
  const g = m.g, nh = g.h.length, slot = new Map();
  const ins = new Set(), outs = new Set();
  for (const c of g.c) { if (c.s < NI) ins.add(c.s); if (c.d >= OUT_ID && c.d < 1000) outs.add(c.d - OUT_ID); }
  const nodes = [];
  for (const i of [...ins].sort((a, b) => a - b)) nodes.push({ id: i, kind: 'in', label: IN_NAMES[i], slot: i });
  g.h.forEach((h, j) => nodes.push({ id: h, kind: 'hid', label: 'h' + (j + 1), slot: NI + j }));
  for (const o of [...outs].sort((a, b) => a - b)) nodes.push({ id: OUT_ID + o, kind: 'out', label: OUT_NAMES[o], slot: NI + nh + o });
  nodes.forEach(n => slot.set(n.id, n));
  const edges = g.c.filter(c => slot.has(c.s) && slot.has(c.d)).map(c => ({ a: slot.get(c.s), b: slot.get(c.d), w: c.w }));
  return { nodes, edges, act: m.net.act };
}

// ---------- save / load ----------
function u8b64(u8) { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s); }
function b64u8(s) { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
const q8 = (f, scale, off = 0) => { const u = new Uint8Array(f.length); for (let i = 0; i < f.length; i++) u[i] = clamp(Math.round(f[i] * scale + off), 0, 255); return u; };
const f8 = (u, scale, off = 0) => { const f = new Float32Array(u.length); for (let i = 0; i < u.length; i++) f[i] = (u[i] - off) / scale; return f; };
function packG(g) { return { s: g.sup, t: g.temper, hb: g.habit, lk: g.look, b: u8b64(q8(g.b, 255)), h: g.h, c: g.c.map(c => [c.s, c.d, Math.round(c.w * 1000) / 1000]) }; }
function unpackG(p) { let b = f8(b64u8(p.b), 255); if (b.length < NB) { const nb = new Float32Array(NB).fill(0.5); nb.set(b); for (let i = b.length; i < NB; i++) nb[i] = i === B.GILLS ? 0.2 : i >= B.STING ? ((b[0] * 97.31 + b[13] * 31.77 + b[1] * 13.9 + i * 0.377) % 1) * 0.77 : i === B.ARMS ? 0.1 : i >= B.ARMS ? Math.random() : i >= B.SC_A ? 0.5 + (Math.random() < 0.5 ? -1 : 1) * (0.25 + Math.random() * 0.25) : 0.2 + ((i * 37) % 60) / 100; b = nb; } return { sup: p.s, temper: p.t, habit: p.hb, look: p.lk, b, h: p.h.slice(), c: p.c.map(([s, d, w]) => ({ k: ckey(s, d), s, d, w })) }; }

export function serialize(w) {
  return JSON.stringify({
    v: 1, t: w.t, tick: w.tick, rng: RS, innov: INNOV, nextId: w.nextId, nextSp: w.nextSp,
    light: w.light, tempEv: w.tempEv, tempEvLeft: w.tempEvLeft, drift: w.drift || 0, drought: w.drought || 0, strain: w.strain, evTimer: w.evTimer, bloom: w.bloom,
    maxPop: w.maxPop, foodMax: w.foodMax, fert: w.fert, events: w.events, shape: w.shape, habitat: w.habitat, features: w.features || null, fixed: w.fixed ? [...w.fixed].flatMap(([i, [t, o]]) => [i, t, o]) : null,
    counters: w.counters, milestones: w.milestones, fame: w.fame, favs: w.favs, journals: w.journals || {}, eco: ecoSave(w, encEgg), challenge: w.challenge || null, log: w.log.slice(-120), keep: w.keep.slice(-300), lastYear: w.lastYear, snap: w.snap, hist: w.hist,
    sick: w.sick, plagueOn: w.plagueOn, plagueDead: w.plagueDead,
    st: u8b64(w.st), hp: u8b64(w.hp), store: u8b64(q8(w.store, 1)), heat: u8b64(q8(w.heat, 100, 128)), tox: u8b64(q8(w.tox, 255)), nut: u8b64(q8(w.nut, 170)),
    chem: w.chem.map(c => u8b64(q8(c, 80))),
    food: w.food.map(f => [Math.round(f.x), Math.round(f.y), f.k, Math.round(f.e), Math.round(f.age)]),
    species: [...w.species.values()].map(s => ({ id: s.id, name: s.name, hue: s.hue, rep: packG(s.rep), peak: s.peak, born: s.born, ext: s.ext, par: s.par, sh: s.shown ? 1 : 0, wn: s.warned ? 1 : 0 })),
    motes: w.motes.map(m => ({ i: m.id, ln: m.ln || 0, sn: m.strain, n: m.name, g: packG(m.g), x: Math.round(m.x * 10) / 10, y: Math.round(m.y * 10) / 10, h: Math.round(m.h * 100) / 100, e: Math.round(m.e * 10) / 10, a: Math.round(m.age * 10) / 10, gen: m.gen, sp: m.sp, p: m.par, pa: m.pa, pb: m.pb, fr: [...m.fr].map(([id, s]) => [id, Math.round(s * 100) / 100]), an: m.anc, k: m.kids, kl: m.kills, f: m.fav ? 1 : 0, sk: Math.round(m.sick * 10) / 10, im: Math.round(m.imm) })),
  });
}
export function deserialize(str) {
  const d = JSON.parse(str);
  const w = createWorld(1);                     // allocates grids; then we overwrite everything
  w.motes.length = 0; w.food.length = 0; w.species.clear(); w.log.length = 0;
  RS = d.rng | 0 || 1; INNOV = d.innov || 1000; w.shape = d.shape || 'circle'; w.features = d.features || null;
  Object.assign(w, { t: d.t, tick: d.tick, nextId: d.nextId, nextSp: d.nextSp, light: d.light, tempEv: d.tempEv, tempEvLeft: d.tempEvLeft, drift: d.drift || 0, drought: d.drought || 0, strain: d.strain, evTimer: d.evTimer, bloom: d.bloom, maxPop: d.maxPop, foodMax: d.foodMax, fert: d.fert, events: d.events, counters: Object.assign(w.counters, d.counters), milestones: d.milestones, fame: d.fame, favs: d.favs, journals: d.journals || {}, challenge: d.challenge || null, log: d.log, keep: d.keep || [], lastYear: d.lastYear != null ? d.lastYear : Math.floor(d.t / YEAR), snap: d.snap || null, hist: d.hist, sick: d.sick, plagueOn: d.plagueOn, plagueDead: d.plagueDead });
  w.st.set(b64u8(d.st)); w.hp.set(b64u8(d.hp)); w.store.set(f8(b64u8(d.store), 1));
  w.heat.set(f8(b64u8(d.heat), 100, 128)); w.tox.set(f8(b64u8(d.tox), 255)); if (d.nut) w.nut.set(f8(b64u8(d.nut), 170));
  d.chem.forEach((c, k) => w.chem[k].set(f8(b64u8(c), 80)));
  let sc = 0; for (let i = 0; i < w.st.length; i++) if (w.st[i] > 0 && w.st[i] < 255 && w.st[i] !== SOIL) sc++;
  w.stCount = sc; w.walls = w.st.reduce((n, s) => n + (s === 1 ? 1 : 0), 0);
  for (const f of d.food) { const p = { x: f[0], y: f[1], k: f[2], e: f[3], dead: false, age: f[4] || 0 }; if (f[4] === undefined && !p.k) p.age = plantLife(p) * (Math.abs(p.x * 3.17 + p.y * 7.73) % 1) * 0.8; w.food.push(p); }
  for (const s of d.species) w.species.set(s.id, { id: s.id, name: s.name, hue: s.hue, rep: unpackG(s.rep), count: 0, peak: s.peak, born: s.born, ext: s.ext, par: s.par, shown: s.sh === undefined ? true : !!s.sh, warned: !!s.wn });
  w.customs = (d.eco && d.eco.customs) || { ...rollCustoms((d.eco && d.eco.soil) || 7), gut: OLD_GUT }; w.houses = null;     // older dishes keep their stomachs
  for (const p of d.motes) {
    const m = makeMote(w, unpackG(p.g), p.x, p.y, p.e, p.gen);
    m.id = p.i; m.ln = p.ln || 0; m.strain = p.sn === undefined ? 0.5 : p.sn; m.name = p.n; m.h = p.h; m.age = p.a; m.sp = p.sp; m.par = p.p; m.pa = p.pa || 0; m.pb = p.pb || 0; m.fr = new Map(p.fr || []); m.anc = p.an; m.kids = p.k; m.kills = p.kl; m.fav = !!p.f; m.sick = p.sk; m.imm = p.im; m.e = p.e; m.lt = w.t;
  }
  w.habitat = d.habitat;
  ecoLoad(w, d.eco, decEgg(w));
  const here = new Set(w.motes.map(m => m.id)); for (const id in w.journals) if (!here.has(+id)) jForget(w, +id);   // journals left behind by ex-immortals who have since died
  if (d.fixed) { w.fixed = new Map(); for (let k = 0; k < d.fixed.length; k += 3) w.fixed.set(d.fixed[k], [d.fixed[k + 1], d.fixed[k + 2]]); }
  else if (d.fixed === undefined && w.realms) {          // a Two Kingdoms dish from before: make its castles and mountains permanent now
    const lns = w.realms.sides.filter(Boolean).map(s => s.ln);
    for (let i = 0; i < w.st.length; i++) if (w.st[i] > 0 && w.st[i] < 255 && w.hp[i] >= 244 && (lns.includes(w.own[i]) || (w.st[i] === 1 && !w.own[i] && Math.abs((i % GN + 0.5) * CELL - R) < 90))) fixCell(w, i);
  }
  w.patch = null; if (d.food.length && d.food[0].length < 5) thinHeaps(w);
  w.nextId = Math.max(w.nextId, d.nextId);
  w.deadN = 0; sample(w);
  w.sick = w.motes.filter(m => m.sick > 0).length;      // counted afresh, so a stale number can never stick
  return w;
}

// immortals from an older save move into a new world with their names, bodies, brains and diaries
export function carryOver(w, str) {
  let d; try { d = JSON.parse(str); } catch (_) { return 0; }
  let n = 0;
  for (const p of (d && d.motes) || []) {
    if (!p.f || n >= 24) continue;
    try {
      const g = unpackG(p.g), [x, y] = livingSpot(w), sp = newSpecies(w, g, 0), was = (d.species || []).find(s => s.id === p.sp);
      if (was) { sp.name = was.name; sp.hue = was.hue; }
      const m = makeMote(w, g, x, y, 0, p.gen || 0);
      m.sp = sp.id; m.ln = m.id; m.name = p.n; m.age = p.a || 0; m.e = m.cap * 0.9; m.kids = p.k || 0; m.kills = p.kl || 0;
      toggleFav(w, m);
      if (d.journals && d.journals[p.i]) (w.journals || (w.journals = {}))[m.id] = { ...d.journals[p.i], name: m.name };
      n++;
    } catch (e) { console.warn('could not carry one over', e); }
  }
  return n;
}

// ---------- permanent structures ----------
// Whatever a world is built with (castles, mountains, the maze, the World Tree) stays: it cannot be erased, painted over, smashed or worn away.
export function fixCell(w, i) { if (w.st[i] > 0 && w.st[i] < 255 && w.st[i] !== SOIL) { (w.fixed || (w.fixed = new Map())).set(i, [w.st[i], w.own[i]]); w.hp[i] = 255; } }
export function unfixCell(w, i) { if (w.fixed) w.fixed.delete(i); }
export const isFixed = (w, i) => !!w.fixed && w.fixed.has(i);
export function fixBuilt(w) { for (let i = 0; i < w.st.length; i++) fixCell(w, i); }
function mend(w) { if (!w.fixed) return; for (const [i, [t, own]] of w.fixed) if (w.st[i] !== 255) { w.st[i] = t; w.hp[i] = 255; w.own[i] = own; } }
const recount = w => { let n = 0; for (let i = 0; i < w.st.length; i++) if (w.st[i] > 0 && w.st[i] < 255 && w.st[i] !== SOIL) n++; w.stCount = n; };

// ---------- dish shapes ----------
// The outline of the glass. Everything outside it is solid rim (the same cells as outside the round dish).
export const SHAPES = Object.entries(LAYOUTS).map(([id, l]) => [id, l.name]);
const shapeCache = {};
export function shapeRings(id) {
  if (shapeCache[id]) return shapeCache[id];
  const poly = f => { const p = []; for (let i = 0; i < 120; i++) p.push(f(i / 120 * Math.PI * 2)); return p; };
  const polar = f => poly(a => { const r = f(a); return [Math.cos(a) * r, Math.sin(a) * r]; });
  let rings;
  if (id === 'square') rings = [polar(a => Math.min(R, 0.87 * R / Math.pow(Math.abs(Math.cos(a)) ** 5 + Math.abs(Math.sin(a)) ** 5, 0.2)))];
  else if (id === 'hex') rings = [[0, 1, 2, 3, 4, 5].map(k => [Math.cos(k * Math.PI / 3) * R, Math.sin(k * Math.PI / 3) * R])];
  else if (id === 'flower') rings = [polar(a => R * (0.83 + 0.17 * Math.cos(6 * a)))];
  else if (id === 'peanut') rings = [poly(a => [R * Math.cos(a), R * Math.sin(a) * (0.34 + 0.66 * Math.cos(a) ** 2)])];
  else if (id === 'ring') rings = [polar(() => R), polar(() => R * 0.3)];
  else if (id === 'cross') { const a = 0.4 * R, e = 0.9 * R; rings = [[[a, -e], [a, -a], [e, -a], [e, a], [a, a], [a, e], [-a, e], [-a, a], [-e, a], [-e, -a], [-a, -a], [-a, -e]]]; }
  else rings = [polar(() => R)];
  return (shapeCache[id] = rings);
}
export function inShape(id, x, y) {
  let inside = false;
  for (const p of shapeRings(id)) for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, yi] = p[i], [xj, yj] = p[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
// change the glass: whatever ends up outside is swept away, and creatures and eggs slide to the nearest open ground
export function setShape(w, id) {                          // dig the tunnels of another layout into this hill: earth only opens, nothing is buried
  if (!w.hill || !LAYOUTS[id]) return;
  carve(w, id); w.shape = id; recount(w); ecoLand(w, 0);
}

// ---------- offline catch-up (called by UI in slices) ----------
// Time away is lived at a quarter speed, up to 12 dish-days. A time limit (cu.limit, in ms) lets the app jump straight back:
// whatever fits inside it is what the dish lived. Creatures keep thinking every step here, or whole dishes die while you are out.
const standingNow = w => { let walls = 0, nests = 0; for (let i = 0; i < w.st.length; i++) { if (w.st[i] === 1 && w.hp[i] < 255) walls++; else if (w.st[i] === 3) nests++; } return { walls, nests }; };
export function beginCatchUp(w, awaySec) {
  const simSec = Math.min(awaySec * 0.25, 2400);
  const dt = 0.5, ticks = Math.floor(simSec / dt);
  return { w, ticks, done: 0, dt, spent: 0, limit: Infinity, each: null, before: Object.assign({ t: w.t, pop: w.motes.length, counters: Object.assign({}, w.counters), speciesIds: new Set(w.species.keys()), extinct: w.counters.extinct, favs: w.motes.filter(m => m.fav).map(m => ({ id: m.id, name: m.name, kids: m.kids, kills: m.kills })) }, standingNow(w)) };
}
export function runCatchUp(cu, budgetMs) {
  const w = cu.w, t0 = Date.now();
  w.mercy = true; w.noLog = false; w.thinkMask = 0;
  while (cu.done < cu.ticks && Date.now() - t0 < budgetMs) { step(w, cu.dt); cu.done++; if (cu.each) cu.each(w); if (!w.motes.length && !w.eggs.length) cu.ticks = cu.done; }
  w.mercy = false; w.thinkMask = 1;
  cu.spent += Date.now() - t0;
  if (cu.spent >= cu.limit && cu.done >= 1) cu.ticks = cu.done;
  return cu.done >= cu.ticks;
}
export function catchUpReport(cu) {
  const w = cu.w, b = cu.before, c = w.counters, bc = b.counters, more = k => Math.max(0, Math.round((c[k] || 0) - (bc[k] || 0)));
  let newSp = 0; for (const id of w.species.keys()) if (!b.speciesIds.has(id)) newSp++;
  const now = standingNow(w);
  const favs = b.favs.map(f => { const m = w.byId.get(f.id); return m && !m.dead ? { name: m.name, kids: m.kids - f.kids, kills: m.kills - f.kills } : { name: f.name, gone: true }; });
  const rank = { year: 5, species: 4, first: 4, event: 3, fav: 3, house: 3, life: 2 };
  const news = allLog(w).filter(e => e.t > b.t && rank[e.kind]).sort((x, y) => rank[y.kind] - rank[x.kind] || y.t - x.t).slice(0, 4).sort((x, y) => x.t - y.t);
  return { simSec: cu.done * cu.dt, from: b.t, to: w.t, popBefore: b.pop, popAfter: w.motes.length, births: more('births'), deaths: more('deaths'), kills: more('kills'), built: more('built'), laid: more('eggsLaid'), hatched: more('hatched'), eaten: more('eggsEaten'), newSp, extinct: c.extinct - b.extinct, walls: [b.walls, now.walls], nests: [b.nests, now.nests], favs, news };
}

// genome helpers for the founders pack (see scripts/make-founders.mjs)
const encEgg = m => ({ g: packG(m.g), i: m.id, n: m.name, sp: m.sp, ln: m.ln, gn: m.gen, e: Math.round(m.e), pa: m.pa, pb: m.pb, an: m.anc, h: m.hue });
const decEgg = w => d => { const m = makeMote(w, unpackG(d.g), 0, 0, d.e, d.gn); m.id = d.i; m.name = d.n; m.sp = d.sp; m.ln = d.ln; m.pa = d.pa; m.pb = d.pb; m.par = d.pa; m.anc = d.an || []; return m; };
export function packGenome(g) { return packG(g); }
export function unpackGenome(p) { return unpackG(p); }

// bring life back to an empty dish (player-chosen restart): three evolved lineages, all at generation 0
export function reseed(w) {
  const info = PACK.length >= 8 ? PACK.map(p => unpackG(p)) : [];
  let mx = INNOV; for (const g of info) for (const id of g.h) if (id > mx) mx = id; INNOV = mx + 1;
  const picks = [];
  while (picks.length < Math.min(3, info.length)) { const g = info[(rand() * info.length) | 0]; if (!picks.includes(g)) picks.push(g); }
  const lineages = picks.map(g => [() => g, 14]);
  if (!info.length) lineages.push([grazer, 20], [weaver, 14]);
  let hue = rand();
  for (const [fn, count] of lineages) {
    hue = (hue + 0.17 + rand() * 0.1) % 1;
    const g = fn(hue), sp = newSpecies(w, g, 0);
    for (let i = 0; i < count; i++) {
      const gg = cloneG(g); if (i > 0) mutateG(gg);
      gg.b[B.HUE] = clamp01(hue + (rand() - 0.5) * 0.04);
      let x = 0, y = 0; for (let t = 0; t < 40; t++) { const a = rand() * 6.283, d = Math.sqrt(rand()) * (R - 60); x = Math.cos(a) * d; y = Math.sin(a) * d; if (!solidAt(w, x, y)) break; }
      const m = makeMote(w, gg, x, y, 0, 0);
      m.sp = sp.id; m.e = m.cap * (0.5 + rand() * 0.3); m.age = rand() * m.life * 0.2;
    }
  }
  log(w, 'Life was re-seeded: new founders arrive.', 'life');
  sample(w);
}

// player action: give the last members of a species a hand (food, a nest under each, some energy)
export function helpSpecies(w, id) {
  let n = 0, name = '';
  for (const m of w.motes) if (m.sp === id && !m.dead) {
    n++; m.e = Math.min(m.cap, m.e + m.cap * 0.5);
    for (let i = 0; i < 8; i++) spawnFood(w, m.x + gauss() * 30, m.y + gauss() * 30, 0, 18);
    const ix = cidx(m.x, m.y); if (ix >= 0 && w.st[ix] === 0) { w.st[ix] = 3; w.hp[ix] = 220; w.stCount++; }
  }
  const sp = w.species.get(id); if (sp) name = sp.name;
  if (n) log(w, 'You gave the last ' + n + ' of ' + tribe(name) + ' a hand: food and nests appeared beside them.', 'event');
  return n;
}

// ---------- designed creatures (the workshop and preset worlds) ----------
export function designGenome(d) {
  let g;
  if (d.brain === 'evolved' && PACK.length) { g = unpackG(PACK[(rand() * PACK.length) | 0]); for (const id of g.h) if (id >= INNOV) INNOV = id + 1; }
  else g = ({ grazer, hunter, weaver, scavenger, drifter }[d.brain] || grazer)(rand());
  const b = g.b, set = (k, v) => { if (v !== undefined && v !== null) b[B[k]] = clamp01(v); };
  set('SIZE', d.size); set('SPEED', d.speed); set('SENSE', d.sense); set('DIET', d.diet); set('ARMOR', d.armor); set('PHOTO', d.photo); set('FAT', d.energy); set('LIFE', d.life); set('BOND', d.bond);
  if (d.breed !== undefined) set('REPRO', 1 - d.breed);
  if (d.arms !== undefined) set('ARMS', [0.1, 0.5, 0.85][d.arms]);
  set('ARMLEN', d.armLen);
  if (d.tool !== undefined) set('TOOL', (d.tool + 0.5) / 6);
  if (d.eyes !== undefined) set('EYES', (d.eyes + 0.5) / 5);
  set('HUE', d.hue); set('ACCENT', d.accent);
  for (const k of ['sting', 'camo', 'jet']) if (d[k] !== undefined) set(k.toUpperCase(), d[k] ? 0.95 : 0.1);
  b[B.PARA] = d.role === 'parasite' ? 0.95 : 0.1; b[B.BROOD] = d.role === 'brood' ? 0.95 : 0.1;
  const step = (k, v, n) => { if (v !== undefined) set(k, (v + 0.5) / n); };
  step('PATTERN', d.pattern, 3.99); step('SPIKE', d.spikes, 3.99); step('ANTENNA', d.antennae, 3.99); step('LIMBS', d.limbs, 4.99);
  set('SEGS', d.segs); set('LEN', d.len); set('WAMP', d.wiggle); set('FIN', d.fin); set('GILLS', d.gills); set('LIMBLEN', d.limbLen);
  if (d.frill !== undefined) set('FRILL', d.frill ? 0.8 : 0.1);
  if (d.glow !== undefined) set('GLOW', d.glow ? 0.85 : 0.1);
  if (d.style !== undefined || (d.crest !== undefined && d.crest >= 0)) g.look = { body: d.style, crest: d.crest >= 0 ? d.crest : undefined };
  if (d.temper && d.temper !== 'auto') g.temper = d.temper;
  if (d.habit && d.habit !== 'auto') g.habit = d.habit;
  if (d.super) g.sup = Object.assign({}, d.super);
  return g;
}
export function previewMote(d) {
  const rs = RS, iv = INNOV; seedRng(4242);
  const m = makeMote({ nextId: 7, t: 0, motes: [], byId: new Map() }, designGenome(Object.assign({}, d, { brain: d.brain === 'evolved' ? 'grazer' : d.brain })), 0, 0, 1, 0);
  RS = rs; INNOV = iv; m.e = m.cap * 0.8;
  return m;
}
// drop a designed family into the dish; returns the first of them (or null if there is no room there)
export function spawnDesign(w, x, y, d, n = 3) {
  if (!inDish(x, y) || solidAt(w, x, y)) return null;
  const g = designGenome(d), sp = newSpecies(w, g, 0); if (d.name) sp.name = String(d.name).slice(0, 24);
  let first = null;
  for (let i = 0; i < n; i++) {
    const spread = first ? Math.max(16, first.r * 2) : 16; let px = x + (i ? gauss() * spread : 0), py = y + (i ? gauss() * spread : 0); if (!inDish(px, py) || solidAt(w, px, py)) { px = x; py = y; }
    const m = makeMote(w, cloneG(g), px, py, 0, 0); m.sp = sp.id; m.e = m.cap * 0.9; if (!first) { first = m; m.ln = m.id; } m.ln = first.id;
  }
  return first;
}
featInit({ R, CELL, GN, rand, cidx, solidAt, clearPath, spawnFood, log, clearWalls, milestone, spawn: spawnDesign, fix: fixCell, unfix: unfixCell, stone: (w, x, y, r) => { paint(w, 'wall', x, y, r, 1); for (let i = 0; i < w.st.length; i++) if (w.st[i] === 1 && Math.hypot((i % GN + 0.5) * CELL - R - x, (Math.floor(i / GN) + 0.5) * CELL - R - y) <= r) fixCell(w, i); } });
const ECO_API = ({ B, IN, OUT, CELL, GN, R, rand, cidx, solidAt, clearPath, relOf, grudge, milestone, jAdd, inDish, birth, kill, bump, infect, log, scrap: (w, x, y, e) => spawnFood(w, x, y, 1, e) });
ecoInit(ECO_API); housesInit(ECO_API); cityInit(ECO_API);
