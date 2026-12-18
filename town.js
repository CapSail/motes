// Towns: where people build, and in what order. Every building has its own lot on a street plan round the fire,
// so a place reads as one place. The people still do all the work: fetching wood and stone and putting it up.
import { DAY, rng, dist, norm, height, isLand, addBush, log, nearbyLand } from './world.js';

export const WORKS = {
  hearth: { name: 'town fire', icon: '🔥', need: { wood: 2, stone: 2 }, does: 'The middle of the town. It never goes out, and prowlers keep off.' },
  home: { name: 'house', icon: '🏠', need: { wood: 7, stone: 3 }, does: 'Somewhere to sleep out of the cold and the teeth.' },
  hall: { name: 'meeting hall', icon: '🏛️', need: { wood: 16, stone: 10 }, does: 'Where the town meets. Ideas come easier round it.' },
  farm: { name: 'field', icon: '🌾', need: { wood: 7, stone: 0 }, does: 'Rows of the best berries. They grow back fast and fill the granary.' },
  store: { name: 'granary', icon: '🧺', need: { wood: 10, stone: 5 }, does: 'Food from the fields is kept here for hungry days.' },
  well: { name: 'well', icon: '🪣', need: { wood: 3, stone: 10 }, does: 'Clean water. The hurt and the sick mend faster near it.' },
  market: { name: 'market', icon: '🛒', need: { wood: 13, stone: 7 }, does: 'Traders walk the roads and bring ideas home from other towns.' },
  tower: { name: 'watchtower', icon: '🗼', need: { wood: 10, stone: 10 }, does: 'Prowlers will not come near what is watched.' },
  wall: { name: 'town wall', icon: '🧱', need: { wood: 22, stone: 16 }, does: 'A wall round the whole town with four gates. Prowlers stay out.' },
  monument: { name: 'statue', icon: '🗿', need: { wood: 6, stone: 22 }, does: 'A statue of themselves. A city is proud of who it is.' },
  dock: { name: 'dock', icon: '⚓', need: { wood: 8, stone: 2 }, does: 'A landing for the town’s boats. Crews row out to the shallows for food that only grows in the sea.' },
  lamp: { name: 'street lamp', icon: '🏮', need: { wood: 2, stone: 2 }, does: 'Lights the street all night, so the town never goes fully dark.' },
  pump: { name: 'wind pump', icon: '💧', need: { wood: 3, stone: 2 }, does: 'Waters the fields. They grow twice as fast, even through drought.' },
};
export const TIERS = ['Camp', 'Village', 'Town', 'City'];
// how long a place has to have been what it is before it can become the next thing, in world days: a city is a long story
const AGE = [4, 10, 24];
const GOALS = [
  { n: 5, has: { hearth: 1, home: 3 } },
  { n: 10, has: { hall: 1, farm: 1, store: 1, home: 5 } },
  { n: 20, has: { market: 1, well: 1, home: 8 } },
];
export const STEP = 0.022;                                                 // one lot, in planet radii
export const WALL_R = STEP * 5.1;
export const FENCE = { wall: { r: WALL_R, n: 72, gate: 0.27 } };
export const MAX_TOWNS = 14;
const claimOf = town => [0.12, 0.22, 0.34, 0.5][town.tier];

// where each thing goes, in lots east and north of the fire. Main street runs east-west, a lane north-south.
// The spots after the usual ones are spares, for when the shore is in the way.
export const LOTS = {
  hearth: [[0, 0]],
  hall: [[0, 1.8], [0, 2.9], [-2.5, 0], [2.5, 0], [0, -1.6]],
  home: [[-1.3, .75], [1.3, .75], [-1.3, -.75], [1.3, -.75], [-2.55, .75], [2.55, .75], [-2.55, -.75], [2.55, -.75],
    [-1.4, 2.2], [1.4, 2.2], [-2.65, 2.2], [2.65, 2.2], [-3.8, .75], [3.8, .75], [-3.8, -.75], [3.8, -.75],
    [-1.3, 3.1], [1.3, 3.1], [-2.6, 3.1], [2.6, 3.1], [-1.3, -2.1], [1.3, -2.1], [-2.6, -2.1], [2.6, -2.1]],
  farm: [[-1.5, -2.2], [1.5, -2.2], [-1.5, -3.5], [1.5, -3.5], [-3.9, -3.3], [3.9, -3.3], [-3.9, 0], [3.9, 0]],
  store: [[3.7, -2.1], [3.7, 0], [-3.7, 0], [0, -1.5]],
  well: [[-3.6, -2.1], [-2.4, 0], [2.4, 0], [0, -1.5]],
  market: [[3.75, 2.2], [2.4, 0], [-2.4, 0]],
  monument: [[-3.75, 2.2], [-2.4, 0], [0, 2.9]],
  tower: [[0, 3.5], [-4.6, 0], [4.6, 0], [0, -4.5], [-3.2, 3.2], [3.2, 3.2], [-3.2, -3.2], [3.2, -3.2]],
  wall: [[0, 0]],
  pump: [[-3.5, -3.4], [3.5, -3.4], [-3.6, 0], [3.6, 0]],
  dock: [],
  lamp: [[-0.75, 0], [0.75, 0], [-1.9, 0], [1.9, 0], [-3.1, 0], [3.1, 0], [0, 1.0], [0, -1.0], [0, 2.6], [0, -2.0]],
};
// the ground each thing covers as it is drawn, in planet radii: half its width, how far back, how far forward
const PLOT = { home: [.01, .012, .004], hall: [.017, .024, .005], farm: [.024, .013, .013], store: [.013, .016, .004], well: [.008, .012, .004],
  market: [.017, .012, .004], tower: [.008, .026, .004], monument: [.008, .022, .004], pump: [.01, .024, .004], lamp: [.004, .014, .004], hearth: [.016, .012, .012] };
export const SHORE = 0.004;                                                 // nothing is built lower than this
export const firm = (w, p) => height(w.seed, p) > SHORE;
export function plotFits(w, p, kind) {
  const [hw, back, front] = PLOT[kind];
  for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) if (!firm(w, place(p, (i / 2 - 1) * hw, (back + front) * j / 4 - front, 1))) return false;
  return true;
}
// two things cannot share ground (in lots); fields and the hall are wide
const clash = (a, ak, b, bk) => Math.abs(a[0] - b[0]) < (ak === 'farm' || bk === 'farm' ? 1.7 : ak === 'hall' || bk === 'hall' ? 1.2 : 0.95) && Math.abs(a[1] - b[1]) < 0.75;
// the far districts of a great city: more fields, wells, markets and lamps out along the roads, then houses filling every gap
LOTS.farm.push([-6.4, -2.2], [6.4, -2.2], [-6.4, -4.4], [6.4, -4.4], [-1.6, -5.9], [1.6, -5.9]);
LOTS.well.push([-5.6, 1.7], [5.6, 1.7], [-6, -1.7], [6, -1.7]);
LOTS.market.push([6.3, 2.2], [-6.3, 2.2], [0, -3.4]);
for (let x = 4.3; x <= 10.9; x += 1.2) LOTS.lamp.push([x, 0], [-x, 0]);
for (let y = 3.7; y <= 10.9; y += 1.2) LOTS.lamp.push([0, y]);
{ // a street grid out to eleven lots from the fire, nearest first; a main street, an avenue, and room kept for the rest
  const spots = [];
  for (let y = -10; y <= 10; y += 1.5) for (let x = -10.5; x <= 10.5; x += 1.3) {
    if (Math.hypot(x, y) > 10.8 || Math.abs(x) < 0.7 || Math.abs(y) < 1.05) continue;
    if (Math.abs(x) <= 4.4 && y > -2.9 && y < 3.7) continue;                  // the old town already fills this
    if (Object.entries(LOTS).some(([k, l]) => k !== 'home' && k !== 'hearth' && k !== 'wall' && l.some(o => clash([x, y], 'home', o, k)))) continue;
    spots.push([+x.toFixed(2), +y.toFixed(2)]);
  }
  LOTS.home.push(...spots.sort((a, b) => Math.hypot(...a) - Math.hypot(...b)));
}
const HOMES = [6, 9, 12, 80], FARMS = [0, 2, 3, 10], DOCKS = [0, 1, 2, 3];
// where a town could keep boats: a bit of beach with deep water just off it
const docks = new WeakMap();
export function dockSites(w, town) {
  let list = docks.get(town); if (list) return list;
  list = [];
  const [e, n] = basis(town.p);
  for (let r = 0.06; r <= 0.2 && list.length < 4; r += 0.01) for (let k = 0; k < 32; k++) {
    const a = (k + (r * 900 % 1)) / 32 * 6.2832, at = rr => norm([0, 1, 2].map(i => town.p[i] + (e[i] * Math.cos(a) + n[i] * Math.sin(a)) * rr));
    const land = at(r), sea = at(r + 0.032), far = at(r + 0.06), hl = height(w.seed, land);
    if (hl < 0.008 || hl > 0.06 || height(w.seed, sea) > -0.03 || height(w.seed, far) > -0.035 || !firm(w, at(r - 0.012))) continue;
    if (list.some(o => dist(o.land, land) < 0.08)) continue;
    list.push({ land, sea });
  }
  docks.set(town, list); return list;
}
const seaFood = (w, site) => w.bushes.some(b => b.sea && b.n > 0 && w.berry[b.c] > 0 && dist(b.p, site.sea) < 0.5);

export function basis(p) {
  let e = [p[2], 0, -p[0]]; if (Math.hypot(...e) < 1e-3) e = [1, 0, 0]; e = norm(e);
  return [e, [p[1] * e[2] - p[2] * e[1], p[2] * e[0] - p[0] * e[2], p[0] * e[1] - p[1] * e[0]]];
}
export function place(p, x, y, unit = STEP) {
  const [e, n] = basis(p);
  return norm([0, 1, 2].map(i => p[i] + (e[i] * x + n[i] * y) * unit));
}
export const townOf = (w, tribe) => w.towns.find(t => t.tribe === tribe);
export const townAt = (w, p, rad = WALL_R) => w.towns.find(t => dist(t.p, p) < rad);

// how good is this spot for a town: dry, roomy, with wood and food about
function roomAt(w, p) {
  if (!firm(w, p) || Math.abs(p[1]) > 0.82 || height(w.seed, p) > 0.3) return 0;
  let dry = 0, all = 0;
  const want = [['home', 10], ['farm', 4], ['hall', 1], ['store', 1], ['well', 1]];
  for (const [kind, n] of want) for (let i = 0; i < n; i++) { all++; if (plotFits(w, place(p, ...LOTS[kind][i]), kind)) dry++; }
  return dry / all * (plotFits(w, p, 'hearth') ? 1 : 0.6);
}
// land all the way, so people can walk there
function walkable(w, a, b) {
  const n = Math.ceil(dist(a, b) / 0.03);
  for (let i = 1; i < n; i++) if (!isLand(w, norm([0, 1, 2].map(k => a[k] + (b[k] - a[k]) * i / n)))) return false;
  return true;
}
// somewhere new to settle, a good walk from home
export function findSite(w, from) {
  let best = null, bs = 0;
  for (let k = 0; k < 40; k++) {
    const c = nearbyLand(w, from, 0.3 + rng(w) * 0.55);
    if (dist(c, from) < 0.3 || w.towns.some(t => dist(t.p, c) < Math.max(0.3, claimOf(t) * 0.8))) continue;
    const room = roomAt(w, c); if (room < 0.85 || !walkable(w, from, c)) continue;
    let food = 0; for (const b of w.bushes) if (!b.sea && dist(b.p, c) < 0.22) food += b.tree ? 0.6 : 1;
    const score = room * (1 + Math.min(12, food));
    if (score > bs) { bs = score; best = c; }
  }
  return best;
}

export function foundTown(w, tribe, p, from = 0, hue = 0) {
  let q = p;
  let best = roomAt(w, q);
  for (let k = 0; k < 80 && best < 0.99; k++) { const c = nearbyLand(w, p, 0.04 + k * 0.002), s = roomAt(w, c); if (s > best) { best = s; q = c; } }
  const town = { id: (w.townId = (w.townId || 0) + 1), tribe, p: q.slice(), tier: 0, tierAt: w.t, nextAt: 0, hue: Math.round(hue), t0: w.t, from, food: 0, n: 0 };
  w.towns.push(town);
  clearLot(w, town.p, 0.024);
  return town;
}

const arcs = new WeakMap();
export function seaGaps(w, o) {                                             // which of a wall's posts would stand in the water
  let a = arcs.get(o);
  if (!a) { const [e, n] = basis(o.p), f = FENCE[o.kind]; arcs.set(o, a = Array.from({ length: f.n }, (_, i) => { const t = i / f.n * 6.283185307; return !firm(w, norm([0, 1, 2].map(k => o.p[k] + (e[k] * Math.cos(t) + n[k] * Math.sin(t)) * f.r))); })); }
  return a;
}
// builders clear the bushes off a lot before anything goes up on it
function clearLot(w, p, rad) { w.bushes = w.bushes.filter(b => b.sea || b.garden || dist(b.p, p) > rad); }
const worksOf = (w, town) => w.works.filter(o => o.town === town.id);
export function count(w, town, kind) {
  if (kind === 'home') return w.huts.reduce((a, h) => a + (h.town === town.id ? 1 : 0), 0);
  if (kind === 'hearth') return w.fires.some(f => f.town === town.id) ? 1 : 0;
  return w.works.reduce((a, o) => a + (o.town === town.id && o.kind === kind && o.done ? 1 : 0), 0);
}
const dryLots = new WeakMap();                                             // the land never changes, so each lot is judged once
function dryLot(w, town, kind, i) {
  let m = dryLots.get(town); if (!m) dryLots.set(town, m = new Map());
  const key = kind + i; let v = m.get(key);
  if (v === undefined) m.set(key, v = plotFits(w, place(town.p, ...LOTS[kind][i]), kind));
  return v;
}
// the lot for the next one of these, or null if there is no more room
export function lotFor(w, town, kind) {
  const all = [...worksOf(w, town), ...w.huts.filter(h => h.town === town.id)];
  if (kind === 'dock') {
    const used = all.filter(o => o.kind === 'dock');
    const site = dockSites(w, town).find(s => !used.some(o => dist(o.p, s.land) < 0.05) && !all.some(o => o.kind !== 'dock' && o.kind !== 'wall' && dist(o.p, s.land) < 0.03) && seaFood(w, s));
    return site ? { lot: 0, p: site.land.slice(), sea: site.sea.slice() } : null;
  }
  if (kind === 'hearth' || kind === 'wall') return all.some(o => o.kind === kind) ? null : { lot: 0, p: town.p.slice() };
  for (let i = 0; i < LOTS[kind].length; i++) {
    const at = LOTS[kind][i];
    if (all.some(o => { const k = o.kind || 'home', l = k !== 'wall' && LOTS[k]?.[o.lot]; return l && clash(at, kind, l, k); })) continue;
    if (dryLot(w, town, kind, i)) return { lot: i, p: place(town.p, ...at) };
  }
  return null;
}
export function startBuilding(w, town, kind, why = '') {
  const at = lotFor(w, town, kind); if (!at) return null;
  const def = WORKS[kind], need = kind === 'home' && town.tier === 0 ? { wood: 2, stone: 0 } : { ...def.need };
  const o = { kind, p: at.p, lot: at.lot, town: town.id, tribe: town.tribe, hue: town.hue, need, have: { wood: 0, stone: 0 }, by: [], done: false, t0: w.t };
  if (at.sea) o.sea = at.sea;
  w.works.push(o);
  if (kind !== 'wall') clearLot(w, o.p, kind === 'hall' || kind === 'farm' ? 0.02 : 0.013);
  if (!w.firsts['plan:' + kind]) { w.firsts['plan:' + kind] = w.t; if (kind !== 'hearth' && kind !== 'home') log(w, `${def.icon} ${why} ${town.tribe}’s ${TIERS[town.tier].toLowerCase()} is building the first ${def.name} on this world. ${def.does}`, o.p, 'first', 0); }
  return o;
}
export function finishBuilding(w, o, m) {
  const town = w.towns.find(t => t.id === o.town), def = WORKS[o.kind];
  if (o.kind === 'home') { w.huts.push({ p: o.p.slice(), tribe: o.tribe, hue: o.hue, t: w.t, town: o.town, lot: o.lot }); w.works = w.works.filter(x => x !== o); }
  if (o.kind === 'hearth') { w.fires.push({ p: o.p.slice(), tribe: o.tribe, t: 1e12, town: o.town }); w.works = w.works.filter(x => x !== o); }
  if (o.kind === 'farm') plantField(w, o);
  if (o.kind === 'dock' && o.sea) {
    const v = [o.sea[0] - o.p[0], o.sea[1] - o.p[1], o.sea[2] - o.p[2]], k = v[0] * o.sea[0] + v[1] * o.sea[1] + v[2] * o.sea[2];
    (w.boats ||= []).push({ id: (w.boatId = (w.boatId || 0) + 1), town: o.town, tribe: o.tribe, hue: o.hue, p: o.sea.slice(), sea: o.sea.slice(), land: o.p.slice(), h: norm([v[0] - o.sea[0] * k, v[1] - o.sea[1] * k, v[2] - o.sea[2] * k]), crew: [], state: 'moored', wait: w.t + 8, haul: 0, trips: 0 });
  }
  if (town) town.nextAt = w.t + DAY * (0.15 + rng(w) * 0.3) * (town.tier >= 3 ? 0.4 : 1);                 // they rest on it before the next thing
  const key = 'work:' + o.kind;
  if (!w.firsts[key]) { w.firsts[key] = w.t; log(w, `${def.icon} ${m.name} and friends finished the first ${def.name} on this world. ${def.does}`, o.p, 'first', 0); }
  else if (town && o.kind !== 'home' && o.kind !== 'farm') log(w, `${def.icon} ${town.tribe}’s ${TIERS[town.tier].toLowerCase()} finished its ${def.name}.`, o.p, 'event', 0);
}
// two neat rows of the best berries
function plantField(w, o) {
  const best = w.berry.indexOf(Math.max(...w.berry));
  for (const y of [-0.27, 0.27]) for (const x of [-0.72, -0.24, 0.24, 0.72]) {
    const q = place(o.p, x, y);
    if (!isLand(w, q) || w.bushes.length >= 900) continue;
    addBush(w, q, best); Object.assign(w.bushes.at(-1), { garden: true, size: 0.55 });
  }
}

// what you get when you ask for a project
export const wantNext = (w, town) => [...nextNeeds(w, town, [], true).map(x => x[0]), 'hall', 'farm', 'store', 'well', 'market', 'wall', 'tower', 'home', 'monument']
  .find(k => (k === 'home' || k === 'farm' || k === 'tower' || !count(w, town, k)) && lotFor(w, town, k)) || 'home';

// what a town wants, in the order a place would sensibly grow (if there is no room for the first, the next will do)
function nextNeeds(w, town, busy, scary) {
  const n = town.n, tier = town.tier, has = k => count(w, town, k) + busy.filter(o => o.kind === k).length;
  const homes = has('home'), roofs = Math.min(HOMES[tier], Math.max(3, Math.ceil(n / 2.2))), out = [];
  const want = (yes, kind, why) => { if (yes) out.push([kind, why]); };
  want(!has('hearth'), 'hearth', 'A town starts with a fire.');
  want(homes < Math.min(3, roofs), 'home', 'They need roofs.');
  if (tier >= 1) {
    want(!has('hall'), 'hall', 'They want somewhere to meet.');
    want(has('farm') < 1, 'farm', 'Time to grow their own food.');
    want(!has('store'), 'store', 'Food needs keeping.');
  }
  want(homes < roofs, 'home', 'Not enough roofs for everyone.');
  if (tier >= 1) {
    want(has('farm') < FARMS[tier] && has('farm') * 8 < n, 'farm', 'More mouths, more fields.');
    want(!has('well'), 'well', 'They want clean water.');
    want(has('dock') < DOCKS[tier] && n >= 8 && lotFor(w, town, 'dock'), 'dock', 'There is food out in the sea that nobody can reach on foot.');
    want(has('lamp') < [0, 3, 6, 8 + Math.min(16, n >> 2)][tier] && n >= 8, 'lamp', 'The streets are dark at night.');
  }
  if (tier >= 2) {
    want(!has('market'), 'market', 'They have things to trade.');
    want(!has('wall') && (scary || n >= 16), 'wall', scary ? 'Prowlers keep coming near.' : 'The town is worth protecting.');
    want(has('tower') < (tier >= 3 ? 4 : 2) && (scary || tier >= 3), 'tower', 'Somebody should keep watch.');
  }
  if (tier >= 3) {
    want(!has('monument'), 'monument', 'A city should have something to show.');
    want(homes < HOMES[3] && n > homes * 1.6, 'home', 'The city keeps growing.');
    want(has('farm') < FARMS[3] && has('farm') * 8 < n + 4, 'farm', 'A city eats a lot.');
    want(has('well') < 1 + (n >= 40) + (n >= 70), 'well', 'So many people need more water.');
    want(has('market') < 1 + (n >= 55), 'market', 'The city is big enough for a second market.');
  }
  return out;
}
// what stands between this place and the next size up
export function nextStep(w, town) {
  const goal = GOALS[town.tier]; if (!goal) return null;
  const missing = [];
  for (const [k, v] of Object.entries(goal.has)) { const have = count(w, town, k); if (have >= v) continue; missing.push(v > 1 ? `${v - have} more ${WORKS[k].name}${v - have > 1 ? 's' : ''}` : `a ${WORKS[k].name}`); }
  if (town.n < goal.n) missing.push(`${goal.n - town.n} more people`);
  const days = Math.ceil(AGE[town.tier] - (w.t - town.tierAt) / DAY);
  if (days > 0) missing.push(`${days} more day${days > 1 ? 's' : ''} of growing`);
  return { name: TIERS[town.tier + 1], missing };
}
const rank = (w, town) => (town.tier < 3 && !nextStep(w, town).missing.length ? town.tier + 1 : town.tier);

// every few seconds
export function planTowns(w) {
  const by = new Map();
  for (const m of w.people) { if (!m.tribe) continue; let list = by.get(m.tribe); if (!list) by.set(m.tribe, list = []); list.push(m); }
  // a band with nowhere to call home either starts a place or joins the one next door
  for (const [tribe, list] of by) {
    if (townOf(w, tribe)) continue;
    const home = list[0].home, near = w.towns.filter(t => dist(t.p, home) < 0.26).sort((a, b) => dist(a.p, home) - dist(b.p, home))[0];
    if (near && !by.has(near.tribe)) {                                      // an empty town: move in
      near.tribe = tribe; near.hue = Math.round(list[0].mind.g.hue); for (const o of w.works) if (o.town === near.id) o.tribe = tribe;
      log(w, `🏚️ ${list[0].name}’s people moved into an empty ${TIERS[near.tier].toLowerCase()}.`, near.p, 'event', 0);
    } else if (near) { for (const m of list) { m.tribe = near.tribe; m.home = near.p.slice(); } by.get(near.tribe).push(...list); by.delete(tribe); }
    else if (list.length >= 3 && w.towns.filter(t => by.has(t.tribe)).length < MAX_TOWNS) foundTown(w, tribe, home, 0, list[0].mind.g.hue);
  }
  for (const town of w.towns) {
    const list = by.get(town.tribe) || [];
    town.n = list.length;
    if (!list.length) { w.works = w.works.filter(o => o.town !== town.id || o.done); continue; }
    for (const m of list) m.home = town.p.slice();                           // home is the town
    const up = rank(w, town);
    if (up > town.tier) {
      town.tier = up; town.tierAt = w.t;
      log(w, `🎉 ${town.tribe}’s ${TIERS[up - 1].toLowerCase()} has grown into a ${TIERS[up].toLowerCase()}!`, town.p, up >= 2 || !w.firsts['tier:' + up] ? 'first' : 'event', 0);
      w.firsts['tier:' + up] ||= w.t; w.fx.push({ k: 'lift', p: town.p.slice(), t: w.t });
    }
    // fields fill the granary; markets carry ideas along the roads
    if (count(w, town, 'store')) town.food = Math.min(30, town.food + count(w, town, 'farm') * 0.3 * (list.some(m => m.skills.has('plow')) ? 1.6 : 1));
    if (count(w, town, 'market') && rng(w) < 0.05) trade(w, town, list, by);
    // what to build next
    const busy = worksOf(w, town).filter(o => !o.done);
    if (busy.length >= (town.tier >= 3 ? (town.n >= 30 ? 3 : 2) : 1) || list.length < 3 || w.t < town.nextAt) continue;
    const scary = w.hunters.some(h => dist(h.p, town.p) < 0.35);
    for (const [kind, why] of nextNeeds(w, town, busy, scary)) {
      if (busy.some(o => o.kind === kind) && !(kind === 'home' && town.tier >= 3 && town.n >= 30 && busy.filter(o => o.kind === 'home').length < 2)) break;                            // one of a kind at a time
      if (startBuilding(w, town, kind, why)) break;
    }
  }
  planWar(w, by);
  // nothing is left of a place that never got going
  w.towns = w.towns.filter(t => by.has(t.tribe) || t.tier > 0 || w.huts.some(h => h.town === t.id));
  const kept = new Set(w.towns.map(t => t.id));
  w.works = w.works.filter(o => kept.has(o.town)); w.huts = w.huts.filter(h => !h.town || kept.has(h.town)); w.fires = w.fires.filter(f => !f.town || kept.has(f.town));
}
function trade(w, town, list, by) {
  const links = w.towns.filter(t => t !== town && by.has(t.tribe) && (t.id === town.from || t.from === town.id || dist(t.p, town.p) < 0.6));
  const other = links[(rng(w) * links.length) | 0]; if (!other) return;
  const theirs = by.get(other.tribe), teacher = theirs[(rng(w) * theirs.length) | 0], pupil = list[(rng(w) * list.length) | 0];
  const news = [...teacher.skills].filter(k => !pupil.skills.has(k));
  if (!news.length) return;
  pupil.skills.add(news[(rng(w) * news.length) | 0]); pupil.act = 'idea'; pupil.actT = w.t;
  if (!w.firsts.trade) { w.firsts.trade = w.t; log(w, `🛒 Traders from ${other.tribe}’s ${TIERS[other.tier].toLowerCase()} taught ${pupil.name} something new.`, town.p, 'first', 0); }
}

// worlds from before towns: keep what was built, but set it out properly
export function migrate(w) {
  const oldHuts = w.huts, oldWorks = w.works, oldFires = w.fires;
  w.towns = []; w.huts = []; w.works = []; w.fires = oldFires.filter(f => f.t > 0 && f.t < DAY);
  const by = new Map();
  for (const m of w.people) { let list = by.get(m.tribe); if (!list) by.set(m.tribe, list = []); list.push(m); }
  for (const [tribe, list] of [...by].sort((a, b) => b[1].length - a[1].length)) {
    if (list.length < 3 || w.towns.length >= MAX_TOWNS) continue;
    const mean = norm([0, 1, 2].map(i => list.reduce((a, m) => a + m.home[i], 0))), home = isLand(w, mean) ? mean : list[0].home;
    if (w.towns.some(t => dist(t.p, home) < 0.24)) continue;
    const town = foundTown(w, tribe, home, 0, list[0].mind.g.hue); town.n = list.length;
    const built = (kind, n) => { for (let i = 0; i < n; i++) { w.firsts['plan:' + kind] ||= w.t; w.firsts['work:' + kind] ||= w.t; const o = startBuilding(w, town, kind); if (!o) return; o.done = o.built = true; o.t = w.t; o.have = { ...o.need }; if (kind === 'home' || kind === 'hearth') finishBuilding(w, o, list[0]); else if (kind === 'farm') plantField(w, o); } };
    const had = kind => oldWorks.filter(o => o.done && o.kind === kind && dist(o.p, town.p) < 0.3).length;
    const huts = oldHuts.filter(h => dist(h.p, town.p) < 0.25).length;
    if (huts || oldFires.some(f => dist(f.p, town.p) < 0.2)) built('hearth', 1);
    built('home', Math.min(8, huts));
    built('farm', Math.min(2, had('garden'))); built('hall', Math.min(1, had('totem'))); built('pump', Math.min(1, had('pump')));
    if (count(w, town, 'hearth') && count(w, town, 'home') >= 3) town.tier = 1;
  }
}

// ---------- territory and war ----------
// Every place claims the land round it, and the bigger it gets the more it claims. When two big places' claims run into each
// other they rub along for a while, and then there is a fight over the border. Two great cities fight a real war.
export const CLAIM = [0.12, 0.22, 0.34, 0.5];                               // how far each size of place reaches, in planet radii
export { claimOf };
export const WAR_NEAR = 1.0;
const soldiers = (war, side) => Object.keys(war.army).filter(id => war.army[id] === side);
const pairKey = (a, b) => a.id < b.id ? a.id + '-' + b.id : b.id + '-' + a.id;
export const atWar = (w, town) => (w.war && !w.war.over && (w.war.a === town.id || w.war.b === town.id) ? w.towns.find(t => t.id === (w.war.a === town.id ? w.war.b : w.war.a)) : null);

function declare(w, a, b, by, great) {
  const war = { kind: great ? 'war' : 'clash', a: a.id, b: b.id, field: norm([0, 1, 2].map(i => a.p[i] + b.p[i])), t0: w.t, army: {}, size: {}, lost: {}, over: 0 };
  for (const town of [a, b]) {
    const fit = (by.get(town.tribe) || []).filter(m => m.age > DAY * 0.4 && m.hp > 0.6 && !m.boat && !(m.held > w.t)).sort((x, y) => y.mind.g.size - x.mind.g.size);
    const men = fit.slice(0, Math.min(great ? 14 : 8, Math.floor((by.get(town.tribe) || []).length * (great ? 0.45 : 0.4))));
    for (const m of men) war.army[m.id] = town.id;
    war.size[town.id] = men.length; war.lost[town.id] = 0;
  }
  if (war.size[a.id] < 3 || war.size[b.id] < 3) return;
  w.war = war; delete w.rub[pairKey(a, b)];
  log(w, great
    ? `⚔️ War! ${a.tribe}’s city and ${b.tribe}’s city have grown into each other’s land. Their fighters are marching.`
    : `⚔️ ${a.tribe}’s ${TIERS[a.tier].toLowerCase()} and ${b.tribe}’s ${TIERS[b.tier].toLowerCase()} both claim the land between them. Spears are out.`, war.field, 'first', 0);
}

export function planWar(w, by) {
  const war = w.war;
  w.rub ||= {}; w.truce ||= {};
  if (!war) {
    const live = new Set(), size = t => (by.get(t.tribe) || []).length;
    const big = w.towns.filter(t => t.tier >= 2 && size(t) >= 10);
    let pick = null;
    for (let i = 0; i < big.length; i++) for (let j = i + 1; j < big.length; j++) {
      const a = big[i], b = big[j], d = dist(a.p, b.p), reach = claimOf(a) + claimOf(b);
      if (d >= reach) continue;
      const key = pairKey(a, b); live.add(key); w.rub[key] ??= w.t;
      const great = a.tier === 3 && b.tier === 3 && size(a) >= 14 && size(b) >= 14;
      if (w.t - w.rub[key] < DAY * (great ? 1.5 : 1) || w.t < (w.truce[key] || 0) || !walkable(w, a.p, b.p)) continue;
      const score = reach - d + (great ? 10 : 0);
      if (!pick || score > pick.score) pick = { a, b, great, score };
    }
    for (const k in w.rub) if (!live.has(k)) delete w.rub[k];
    if (pick && w.t >= (w.peaceUntil || 0)) declare(w, pick.a, pick.b, by, pick.great);
    return;
  }
  const a = w.towns.find(t => t.id === war.a), b = w.towns.find(t => t.id === war.b), great = war.kind === 'war';
  if (!a || !b) { w.war = null; w.peaceUntil = w.t + DAY * 1.2; return; }
  if (!war.over) {
    const broken = [a, b].find(t => war.lost[t.id] >= Math.ceil(war.size[t.id] * (great ? 0.5 : 0.35)) || !soldiers(war, t.id).some(id => w.byId.has(+id)));
    if (!broken && w.t - war.t0 < DAY * (great ? 3 : 1.3)) return;
    const worse = war.lost[a.id] - war.lost[b.id], loser = broken || (worse > 0 ? a : worse < 0 ? b : null);
    war.over = w.t;
    const dead = war.lost[a.id] + war.lost[b.id];
    const who = great ? 'city' : 'side';
    if (!loser) return log(w, `🕊️ ${a.tribe}’s ${great ? 'city' : 'people'} and ${b.tribe}’s ${great ? 'city' : 'people'} have had enough. Nobody won. ${dead} did not come home.`, war.field, 'first', 0);
    const winner = loser === a ? b : a;
    if (great) {
      sack(w, loser);
      winner.food = Math.min(30, winner.food + loser.food); loser.food = 0;
      log(w, `🏆 ${winner.tribe}’s city has won the war. ${loser.tribe}’s city lies broken, a town again. ${dead} did not come home.`, loser.p, 'first', 0);
    } else {
      const grab = Math.min(loser.food, 6); loser.food -= grab; winner.food = Math.min(30, winner.food + grab); loser.nextAt = Math.max(loser.nextAt, w.t + DAY * 0.8);
      log(w, `🛡️ ${winner.tribe}’s ${TIERS[winner.tier].toLowerCase()} held the border against ${loser.tribe}’s. ${dead} did not come home.`, war.field, 'event', 0);
    }
    return;
  }
  // everyone who is left walks home, then it is peace
  if (w.t - war.over > DAY * 0.6 || Object.entries(war.army).every(([id, side]) => { const m = w.byId.get(+id); return !m || dist(m.p, (side === a.id ? a : b).p) < WALL_R * 0.7; })) {
    w.truce[pairKey(a, b)] = w.t + DAY * (great ? 14 : 5); w.war = null; w.peaceUntil = w.t + DAY * 1.2;
  }
}
// the loser's walls, towers and statue come down, and some houses with them
function sack(w, town) {
  town.tier = 2; town.tierAt = w.t; town.nextAt = w.t + DAY;
  w.works = w.works.filter(o => o.town !== town.id || !['wall', 'tower', 'monument'].includes(o.kind));
  let burn = 3;
  w.huts = w.huts.filter(h => h.town !== town.id || burn-- <= 0);
  w.fx.push({ k: 'lift', p: town.p.slice(), t: w.t });
}
