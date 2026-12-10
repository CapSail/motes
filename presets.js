// Preset worlds, challenge scenarios, and the Mote Workshop's designs. Everything is built from an ordinary fresh dish.
import * as S from './sim.js';
import { tweakSoil, ecoLand, ecoRaise } from './eco.js';
import { featSetup } from './features.js';
import { setWater, wetAt } from './water.js';
import { GROUND, GROUND_ROW, SOIL, LEFT, RIGHT, GX0, GY0, COLS, ROWS, openSoil, livingSpot, floorUnder } from './hill.js';

export const PRESETS = [
  ['lagoon', '🌊', 'The Lagoon', 'A flooded hill. Gilled swimmers graze algae in the drowned halls below, with dry galleries above. Rain makes it rise.'],
  ['garden', '🌷', 'Rich Garden', 'Moist earth, easy living and a World Tree over the hill dropping golden fruit. Big families, big towns.'],
  ['barrens', '🏜️', 'Barrens and Oases', 'Bone-dry sand over deep shafts, three green oases and a dust devil with no manners.'],
  ['maze', '🌀', 'Stone Maze', 'Rings of rock underground with gates that keep moving. Golden fruit waits in the vault.'],
  ['kingdoms', '🏰', 'Two Kingdoms', 'Redmarch and Bluehold. Two castles, a wall of bedrock between them, three passes and two crowns.'],
  ['hunting', '🐺', 'Hunting Grounds', 'Leaf Runners, Enforcers, Kingpins and Egg Snatchers. Watch the tall grass.'],
  ['swarm', '🦟', 'Parasite Bloom', 'Herds against a cloud of Leeches. The salt springs help. The mire does not.'],
];
export const CHALLENGES = [
  ['winter', '❄️', 'Challenge A: The Long Winter', 'Two ice ages and drought are coming. Have 60 alive when day 6 ends. Use anything you like.'],
  ['keepers', '🛡️', 'Challenge B: Guard the Keepers', 'Your walled family against three waves of hunters. Keep 60 of the line alive to the end of day 5. Keep them fed.'],
];
const D = S.DAY;
const CHALLENGE_SEED = { winter: 20, keepers: 9, lagoon: 3 };
const LAYOUT_OF = { lagoon: 'caverns', garden: 'classic', barrens: 'deep', maze: 'maze', kingdoms: 'twin', hunting: 'classic', swarm: 'honeycomb', winter: 'classic', keepers: 'classic' };   // judged at the app's own 0.05 step: usually lost if left alone, winnable with a player's help
function homestead(w, cx, cy, family, r = 62, g = 0.4, cap = 5, nests = 4) {
  const ln = family[0].ln || family[0].id, t = ecoRaise(w, S.cidx(cx, cy), ln, r, g, cap, nests, 240);
  family.forEach((m, k) => { const a = k * 2.4, d = 24 + Math.sqrt((k + 0.5) / family.length) * (r - 38); m.ln = ln; m.x = t.x + Math.cos(a) * d; m.y = t.y + Math.sin(a) * d; m.home = [t.x, t.y]; m.hr = r; m.g.b[S.B.BOND] = Math.max(0.78, m.g.b[S.B.BOND]); S.derive(m); });
  return t;
}
// Two Kingdoms: two great castles, a mountain range between them with three passes, and every founding family sworn to a side
const CROWNS = [['Redmarch', '#c8524a'], ['Bluehold', '#4d7fd0']];
function stoneAt(w, gx, gy, type, hp, own) {
  if (gx < 0 || gy < 0 || gx >= S.GN || gy >= S.GN) return -1;
  const i = gy * S.GN + gx; if (w.st[i] === 255) return -1;
  w.st[i] = type; w.hp[i] = hp; w.own[i] = own; return i;
}
const cellX = gx => (gx + 0.5) * S.CELL - S.R;
function divide(w, realm) {                                     // a spine of bedrock down the middle, with three ways through
  const passes = [-262, 70, 392], mid = S.GN / 2;
  for (let gy = GROUND_ROW - 2; gy < GY0 + ROWS - 1; gy++) {
    const y = cellX(gy);
    if (passes.some(p => Math.abs(y - p) < 34)) { for (let gx = mid - 7; gx <= mid + 6; gx++) openSoil(w, gy * S.GN + gx); continue; }
    const c = mid + 1.2 * Math.sin(y / 95) + 0.8 * Math.sin(y / 33 + 1), half = 1.7 + 0.7 * Math.abs(Math.sin(y / 51 + 2));
    for (let gx = Math.floor(c - half); gx <= Math.ceil(c + half); gx++) if (Math.abs(gx + 0.5 - c) <= half) stoneAt(w, gx, gy, 1, 255, 0);
  }
  for (const [x, r] of [[-22, 34], [20, 46], [4, 28]]) realm.peaks.push([x, GROUND - r * 0.45, r]);
  for (const p of passes) for (const side of [-1, 1]) {                // a watchpost on each side of every pass
    const gx = mid + side * 5, gy = Math.floor((p - 38 + S.R) / S.CELL);
    for (let dy = 0; dy <= 1; dy++) for (let dx = 0; dx <= 1; dx++) stoneAt(w, gx + dx - 1, gy + dy, 1, 255, 0);
    realm.towers.push([Math.round(cellX(gx - 0.5)), Math.round(cellX(gy + 0.5)), 17, -1]);
  }
}
function castle(w, side, folk, realm) {
  const room = w.rooms[side ? 5 : 4], cgx = Math.floor((room[0] + S.R) / S.CELL), cgy = Math.floor((room[1] + S.R) / S.CELL);
  const H = 7, D = 10, ln = folk[0].ln || folk[0].id;
  for (let dy = -H; dy <= H; dy++) for (let dx = -H; dx <= H; dx++) if (Math.abs(dx) + Math.abs(dy) <= D) openSoil(w, (cgy + dy) * S.GN + cgx + dx);
  const t = ecoRaise(w, S.cidx(cellX(cgx), cellX(cgy)), ln, 8 * S.CELL, 0, 9, 7, 245, 4);
  for (let dy = -H; dy <= H; dy++) for (let dx = -H; dx <= H; dx++) {   // the curtain wall, with a wide gate on every side
    const ax = Math.abs(dx), ay = Math.abs(dy);
    if (!(ax <= H && ay <= H && ax + ay <= D) || (ax <= H - 1 && ay <= H - 1 && ax + ay <= D - 2) || Math.min(ax, ay) <= 2) continue;
    stoneAt(w, cgx + dx, cgy + dy, 1, 255, ln);
  }
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) stoneAt(w, cgx + sx * 6 + x, cgy + sy * 4 + y, 1, 255, ln);
    realm.towers.push([Math.round(cellX(cgx + sx * 6)), Math.round(cellX(cgy + sy * 4)), 24, side]);
    stoneAt(w, cgx + sx * 3, cgy + sy * 3, 2, 255, ln);
    const i = stoneAt(w, cgx + sx * 4, cgy + sy * 2, 4, 255, ln); if (i >= 0) w.store[i] = 200;
  }
  folk.forEach((m, k) => { const a = k * 2.4, d = 20 + (k % 5) * 13; m.ln = ln; m.x = t.x + Math.cos(a) * d; m.y = t.y + Math.sin(a) * d * 0.7; m.home = [t.x, t.y]; m.hr = t.r; m.g.b[S.B.BOND] = Math.max(0.8, m.g.b[S.B.BOND]); S.derive(m); });
  for (let k = 0; k < 12; k++) S.paint(w, 'food', t.x + Math.cos(k * 0.524) * 90, t.y + Math.sin(k * 0.524) * 60, 34, 0.25);
  realm.sides[side] = { ln, name: CROWNS[side][0], color: CROWNS[side][1], x: Math.round(t.x), y: Math.round(t.y) };
}
function twoKingdoms(w) {
  const folk = [[], []];
  families(w).forEach(f => folk[folk[0].length <= folk[1].length ? 0 : 1].push(...f));
  const realm = w.realms = { sides: [], towers: [], peaks: [] };
  divide(w, realm);
  folk.forEach((f, n) => { if (f.length) castle(w, n, f, realm); });
}
const families = w => { const f = new Map(); for (const m of w.motes) { if (!f.has(m.sp)) f.set(m.sp, []); f.get(m.sp).push(m); } return [...f.values()].filter(a => !a[0].para && !a[0].brood).sort((a, b) => b.length - a.length); };
function drop(w, design, x, y, n) { return S.spawnDesign(w, x, y, design, n); }
// The Lagoon: the lower halls are under water, the ground round them is soaked, and the upper galleries stay dry
const LAKE = 120;
function lagoon(w) {
  for (let gy = GROUND_ROW; gy < GY0 + ROWS; gy++) for (let gx = GX0; gx < GX0 + COLS; gx++) {
    const i = gy * S.GN + gx; if (cellX(gy) < LAKE - 40) continue;
    if (w.st[i] === SOIL) w.damp[i] = 1; else if (cellX(gy) >= LAKE) setWater(w, i, true);
  }
  w.aquifer = 90;
  w.motes.forEach((m, k) => {                      // the founders start with dry feet
    if (m.y < LAKE - 30) return;
    const [x, y] = w.rooms[k % 3]; m.x = x + ((k * 37) % 90) - 45; m.y = y + ((k * 23) % 40) - 20;
  });
  for (const r of [3, 4, 5]) {                     // and three schools of born swimmers start in the lake
    const before = w.motes.length; drop(w, KINDS.swimmer, w.rooms[r][0], w.rooms[r][1], 11);
    for (const m of w.motes.slice(before)) { m.g.b[S.B.TAPER] = 0.95; m.g.b[S.B.GILLS] = 0.76 + (m.id % 7) * 0.035; S.derive(m); }
    for (let k = 0; k < 8; k++) S.paint(w, 'food', w.rooms[r][0] + (k - 3.5) * 40, w.rooms[r][1], 45, 0.12);
  }
}
export const KINDS = {
  swimmer: { brain: 'grazer', diet: 0.07, size: 0.42, speed: 0.55, bond: 0.75, arms: 0, fin: 1, limbs: 0, segs: 0.55, len: 0.75 },
  grazer: { brain: 'grazer', diet: 0.05, size: 0.45, speed: 0.45, bond: 0.8, arms: 1, tool: 3 },
  hunter: { brain: 'hunter', diet: 0.74, size: 0.6, speed: 0.7, bond: 0.75, arms: 1, tool: 0 },
  apex: { brain: 'hunter', diet: 0.95, size: 0.95, speed: 0.7, bond: 0.6, arms: 2, tool: 2, armor: 0.6, energy: 0.9 },
  thief: { brain: 'scavenger', diet: 0.5, size: 0.4, speed: 0.6, role: 'brood', arms: 0 },
  parasite: { brain: 'scavenger', diet: 0.5, size: 0.35, speed: 0.65, role: 'parasite' },
};
export function presetWorld(id, seed) {
  const w = S.createWorld(seed || CHALLENGE_SEED[id] || S.BEST_SEED, { layout: LAYOUT_OF[id], narrow: id === 'lagoon' });      // a lake spread too wide leaves its swimmers too far apart to last
  w.habitat = id;
  if (id === 'winter' || id === 'keepers' || id === 'kingdoms') S.setCustoms(w, { gut: 3 });      // balanced as they are
  const damp = (v) => { for (let i = 0; i < w.st.length; i++) if (w.st[i] === SOIL) w.damp[i] = typeof v === 'function' ? v(w.damp[i]) : v; };
  const put = (kind, n) => { const [x, y] = livingSpot(w); drop(w, kind, x, y, n); };
  if (id === 'garden') { tweakSoil(w, 'rich'); w.nut.set(w.base); w.fert = 1.4; damp(d => d + 0.2); }
  else if (id === 'lagoon') { tweakSoil(w, 'rich'); w.nut.set(w.base); w.fert = 0.5; lagoon(w); }      // a drowned hill: its little dry ground grows less, so the shore cannot crowd out the lake
  else if (id === 'barrens') { tweakSoil(w, 'barren'); w.nut.set(w.base); damp(0.06); w.food.length = 0; }
  else if (id === 'kingdoms') { tweakSoil(w, 'rich'); w.nut.set(w.base); w.fert = 1.15; twoKingdoms(w); S.clearWalls(w); }
  else if (id === 'hunting') { tweakSoil(w, 'rich'); w.nut.set(w.base); put(KINDS.hunter, 4); put(KINDS.hunter, 4); put(KINDS.apex, 2); put(KINDS.thief, 5); }
  else if (id === 'swarm') { tweakSoil(w, 'rich'); w.nut.set(w.base); put(KINDS.grazer, 10); put(KINDS.parasite, 12); }
  else if (id === 'winter') {
    w.events = false; w.fert = 0.68; w.challenge = { id, until: 6 * D, need: 60, ice: [1.2 * D, 3.9 * D], done: null };
  } else if (id === 'keepers') {
    w.events = false; tweakSoil(w, 'rich'); w.nut.set(w.base);
    const hall = w.rooms[6] || w.rooms[0]; let [cx, cy] = floorUnder(w, hall[0], hall[1]);
    const keeper = (x, y) => drop(w, Object.assign({}, KINDS.grazer, { brain: 'grazer', arms: 1, tool: 2, armor: 0.45, size: 0.55, speed: 0.55, bond: 0.95, energy: 0.9, name: 'Keeper' }), x, y, 14);
    let kin = keeper(cx, cy); for (let k = 0; !kin && k < 12; k++) { [cx, cy] = livingSpot(w, true); kin = keeper(cx, cy); }   // the hall's floor can be stopped up with stone
    const fam = w.motes.filter(m => m.sp === kin.sp); w.motes = w.motes.filter(m => m.sp === kin.sp); w.fert = 1.5; homestead(w, cx, cy, fam);
    for (const fx of [-92, -64, -36, 36, 64, 92]) { const [px, py] = floorUnder(w, cx + fx, cy - 40); S.paint(w, 'farm', px, py, 12, 1); }
    S.paint(w, 'food', cx, cy, 60, 1);
    w.challenge = { id, until: 5 * D, need: 60, line: kin.ln, waves: [[1 * D, 0, 3], [2.4 * D, 1, 3], [3.6 * D, 2, 3]], done: null };
  }
  if (id === 'kingdoms' || id === 'keepers') S.fixBuilt(w);      // what a world comes built with is there for good
  featSetup(w, id);                      // the things only this world has
  ecoLand(w, 0); S.settle(w, id === 'keepers');
  return w;
}
// how a challenge is going: { left (days), have, need, done }
export function challengeState(w) {
  const c = w.challenge; if (!c) return null;
  const have = c.id === 'keepers' ? w.motes.filter(m => m.ln === c.line).length + w.eggs.filter(e => e.m.ln === c.line).length : w.motes.filter(m => !(c.guests && c.guests.includes(m.ln))).length;
  return { have, need: c.need, left: Math.max(0, (c.until - w.t) / D), done: c.done, name: (CHALLENGES.find(x => x[0] === c.id) || [])[2] };
}
export function challengeTick(w) {
  const c = w.challenge; if (!c || c.done) return;
  if (c.waves && c.waves.length && w.t >= c.waves[0][0]) { const [, a, n] = c.waves.shift(), before = w.motes.length; S.spawnDesign(w, (w.shafts[a % w.shafts.length] || [0])[0], GROUND - 16, KINDS.hunter, n); c.raiders = (c.raiders || []).concat(w.motes.slice(before).map(m => m.id)); S.log(w, 'Hunters have found the Keepers.', 'event'); }
  if (c.ice && c.ice.length && w.t >= c.ice[0]) { c.ice.shift(); S.triggerEvent(w, 'iceage'); S.triggerEvent(w, 'drought'); }
  const s = challengeState(w);
  if (s.have === 0 || (c.id === 'keepers' && s.have < 1)) c.done = 'lost';
  else if (w.t >= c.until) c.done = s.have >= c.need ? 'won' : 'lost';
}
