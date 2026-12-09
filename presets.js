// Preset worlds, challenge scenarios, and the Mote Workshop's designs. Everything is built from an ordinary fresh dish.
import * as S from './sim.js';
import { tweakSoil, ecoLand, ecoRaise } from './eco.js';
import { featSetup } from './features.js';
import { setWater, wetAt } from './water.js';

export const PRESETS = [
  ['lagoon', '🌊', 'The Lagoon', 'Three rivers feed a ring lake. Watch gilled swimmers graze on algae, with dry land around the lake and on its island.'],
  ['garden', '🌷', 'Rich Garden', 'Deep soil, easy living and a World Tree dropping golden fruit. Big families, big towns.'],
  ['barrens', '🏜️', 'Barrens and Oases', 'Poor ground, five green oases and a dust devil with no manners.'],
  ['maze', '🌀', 'Stone Maze', 'Rings of stone with gates that keep moving. Golden fruit waits in the vault.'],
  ['kingdoms', '🏰', 'Two Kingdoms', 'Redmarch and Bluehold. Two castles, a mountain range, three passes and two crowns.'],
  ['hunting', '🐺', 'Hunting Grounds', 'Vegan Hippies, Grill Masters, Hostile CEOs and Porch Pirates. Watch the tall grass.'],
  ['swarm', '🦟', 'Parasite Bloom', 'Herds against a cloud of Freeloaders. The salt springs help. The mire does not.'],
];
export const CHALLENGES = [
  ['winter', '❄️', 'Challenge A: The Long Winter', 'Two ice ages and drought are coming. Have 60 alive when day 6 ends. Use anything you like.'],
  ['keepers', '🛡️', 'Challenge B: Guard the Keepers', 'Your walled family against three waves of hunters. Keep 60 of the line alive to the end of day 5. Keep them fed.'],
];
const D = S.DAY;
const CHALLENGE_SEED = { winter: 20, keepers: 9, lagoon: 3 };   // judged at the app's own 0.05 step: usually lost if left alone, winnable with a player's help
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
function mountains(w, realm) {
  const passes = [[0, 58], [-0.56 * S.R, 46], [0.56 * S.R, 46]], mid = S.GN / 2;
  for (let gy = 0; gy < S.GN; gy++) {
    const y = cellX(gy); if (passes.some(([p, h]) => Math.abs(y - p) < h)) continue;
    const c = mid + 1.8 * Math.sin(y / 95) + 1.1 * Math.sin(y / 33 + 1), half = 2.2 + 0.9 * Math.abs(Math.sin(y / 51 + 2));
    for (let gx = Math.floor(c - half); gx <= Math.ceil(c + half); gx++) if (Math.abs(gx + 0.5 - c) <= half) stoneAt(w, gx, gy, 1, 255, 0);
    if (gy % 4 === 1 && Math.abs(y) < S.R - 40) realm.peaks.push([Math.round(cellX(c - 0.5)), Math.round(y), Math.round(30 + 12 * Math.abs(Math.sin(gy)))]);
  }
  for (const [p, h] of passes) for (const side of [-1, 1]) {            // a watchtower on each shoulder of every pass
    const gy = Math.floor((p + side * (h + 24) + S.R) / S.CELL);
    for (const gx of [mid - 5, mid + 4]) { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) stoneAt(w, gx + dx, gy + dy, 1, 255, 0); realm.towers.push([Math.round(cellX(gx)), Math.round(cellX(gy)), 22, -1]); }
  }
}
function castle(w, side, folk, realm) {
  const cgx = Math.floor(((side ? 1 : -1) * S.R * 0.53 + S.R) / S.CELL), cgy = Math.floor(S.GN / 2);
  const H = 15, D = 22, ln = folk[0].ln || folk[0].id;
  const inside = (ax, ay, h, d) => ax <= h && ay <= h && ax + ay <= d;
  const t = ecoRaise(w, S.cidx(cellX(cgx), cellX(cgy)), ln, 16 * S.CELL, 0, 13, 9, 245, 6);
  for (let dy = -H; dy <= H; dy++) for (let dx = -H; dx <= H; dx++) {   // the curtain wall: two stones thick, a wide gate on every side
    const ax = Math.abs(dx), ay = Math.abs(dy);
    if (!inside(ax, ay, H, D) || inside(ax, ay, H - 2, D - 3) || Math.min(ax, ay) <= 2) continue;
    stoneAt(w, cgx + dx, cgy + dy, 1, 255, ln);
  }
  const tower = (dx, dy, k, roof) => {
    for (let y = -k; y <= k; y++) for (let x = -k; x <= k; x++) stoneAt(w, cgx + dx + x, cgy + dy + y, 1, 255, ln);
    realm.towers.push([Math.round(cellX(cgx + dx)), Math.round(cellX(cgy + dy)), roof, side]);
  };
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) { tower(sx * 11, sy * 11, 3, 56); stoneAt(w, cgx + sx * 6, cgy + sy * 6, 1, 245, ln); }   // four great corner towers
  for (const [ux, uy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const p of [-4, 4]) tower(ux * 15 + uy * p, uy * 15 + ux * p, 1, 26);   // gatehouses
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {                  // fields in the courtyard, and a granary by each corner
    for (let a = 3; a <= 6; a++) for (let b = 9; b <= 11; b++) { stoneAt(w, cgx + sx * a, cgy + sy * b, 2, 255, ln); stoneAt(w, cgx + sx * b, cgy + sy * a, 2, 255, ln); }
    const i = stoneAt(w, cgx + sx * 8, cgy + sy * 8, 4, 255, ln); if (i >= 0) w.store[i] = 200;
  }
  folk.forEach((m, k) => { const a = k * 2.4, d = 112 + (k % 4) * 13; m.ln = ln; m.x = t.x + Math.cos(a) * d; m.y = t.y + Math.sin(a) * d; m.home = [t.x, t.y]; m.hr = t.r; m.g.b[S.B.BOND] = Math.max(0.8, m.g.b[S.B.BOND]); S.derive(m); });
  for (let k = 0; k < 12; k++) S.paint(w, 'food', t.x + Math.cos(k * 0.524) * 128, t.y + Math.sin(k * 0.524) * 128, 34, 0.25);
  realm.sides[side] = { ln, name: CROWNS[side][0], color: CROWNS[side][1], x: Math.round(t.x), y: Math.round(t.y) };
}
function twoKingdoms(w) {
  const folk = [[], []];
  families(w).forEach(f => folk[folk[0].length <= folk[1].length ? 0 : 1].push(...f));
  const realm = w.realms = { sides: [], towers: [], peaks: [] };
  mountains(w, realm);
  folk.forEach((f, n) => { if (f.length) castle(w, n, f, realm); });
}
const families = w => { const f = new Map(); for (const m of w.motes) { if (!f.has(m.sp)) f.set(m.sp, []); f.get(m.sp).push(m); } return [...f.values()].filter(a => !a[0].para && !a[0].brood).sort((a, b) => b.length - a.length); };
function drop(w, design, x, y, n) { return S.spawnDesign(w, x, y, design, n); }
// The Lagoon: a ring lake round an island, and three rivers running out to the glass, each with a dry ford
function lagoon(w) {
  for (let i = 0; i < S.GN * S.GN; i++) {
    const x = cellX(i % S.GN), y = cellX(Math.floor(i / S.GN)), r = Math.hypot(x, y), a = Math.atan2(y, x);
    const lake = r < S.R * (0.5 + 0.06 * Math.sin(3 * a) + 0.04 * Math.sin(7 * a + 1)) && r > S.R * (0.16 + 0.025 * Math.sin(4 * a));
    const river = r > S.R * 0.4 && !(r > S.R * 0.68 && r < S.R * 0.8) && [0.5, 2.6, 4.7].some(t => { const d = a - t - 0.13 * Math.sin(r / 55 + t); return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) * r < 27; });
    if (lake || river) setWater(w, i, true);
  }
  w.motes.forEach((m, k) => {                      // the founders start with dry feet
    for (let n = 0; n < 40 && wetAt(w, m.x, m.y); n++) { const a = k * 0.7 + n * 0.37, r = S.R * (0.64 + (k % 5) * 0.045); m.x = Math.cos(a) * r; m.y = Math.sin(a) * r; }
  });
  for (const a of [1.5, 3.6, 5.7]) {               // and three schools of born swimmers start in the lake
    const before = w.motes.length; drop(w, KINDS.swimmer, Math.cos(a) * S.R * 0.33, Math.sin(a) * S.R * 0.33, 7);
    for (const m of w.motes.slice(before)) { m.g.b[S.B.TAPER] = 0.95; m.g.b[S.B.GILLS] = 0.76 + (m.id % 7) * 0.035; S.derive(m); }
  }
  for (let k = 0; k < 16; k++) { const a = k * 0.39; S.paint(w, 'food', Math.cos(a) * S.R * 0.33, Math.sin(a) * S.R * 0.33, 60, 0.12); }
  for (let k = 0; k < 6; k++) S.paint(w, 'food', Math.cos(k) * 45, Math.sin(k) * 45, 45, 0.12);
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
  const w = S.createWorld(seed || CHALLENGE_SEED[id] || S.BEST_SEED);
  w.habitat = id;
  if (id === 'winter' || id === 'keepers' || id === 'kingdoms') S.setCustoms(w, { gut: 3 });      // balanced as they are
  const at = (r, a) => [Math.cos(a) * S.R * r, Math.sin(a) * S.R * r];
  if (id === 'garden') { tweakSoil(w, 'rich'); w.nut.set(w.base); w.fert = 1.4; }
  else if (id === 'lagoon') { tweakSoil(w, 'rich'); w.nut.set(w.base); lagoon(w); }
  else if (id === 'barrens') { tweakSoil(w, 'barren'); w.nut.set(w.base); w.food.length = 0; const oases = [[0, 0], [-0.55, -0.35], [0.55, -0.3], [-0.35, 0.55], [0.45, 0.5]]; w.motes.forEach((m, i) => { const [ox, oy] = oases[i % 5]; m.x = ox * S.R + ((i * 37) % 60) - 30; m.y = oy * S.R + ((i * 53) % 60) - 30; }); for (const [ox, oy] of oases) for (let k = 0; k < 14; k++) S.paint(w, 'food', ox * S.R, oy * S.R, 60, 0.1); }
  else if (id === 'kingdoms') { tweakSoil(w, 'rich'); w.nut.set(w.base); w.fert = 1.15; twoKingdoms(w); S.clearWalls(w); }
  else if (id === 'hunting') { tweakSoil(w, 'rich'); w.nut.set(w.base); drop(w, KINDS.hunter, ...at(0.5, 0.4), 4); drop(w, KINDS.hunter, ...at(0.5, 2.8), 4); drop(w, KINDS.apex, ...at(0.65, 4.6), 2); drop(w, KINDS.thief, ...at(0.45, 5.6), 5); }
  else if (id === 'swarm') { tweakSoil(w, 'rich'); w.nut.set(w.base); drop(w, KINDS.grazer, ...at(0.3, 1), 10); drop(w, KINDS.parasite, ...at(0.2, 4), 12); }
  else if (id === 'winter') {
    w.events = false; w.fert = 0.68; w.challenge = { id, until: 6 * D, need: 60, ice: [1.2 * D, 3.9 * D], done: null };
  } else if (id === 'keepers') {
    w.events = false; tweakSoil(w, 'rich'); w.nut.set(w.base);
    const kin = drop(w, Object.assign({}, KINDS.grazer, { brain: 'grazer', arms: 1, tool: 2, armor: 0.45, size: 0.55, speed: 0.55, bond: 0.95, energy: 0.9, name: 'Keeper' }), 0, 0, 14);
    const fam = w.motes.filter(m => m.sp === kin.sp); w.motes = w.motes.filter(m => m.sp === kin.sp); w.fert = 1.5; homestead(w, 0, 0, fam); for (const [fx, fy] of [[34, 22], [-36, -20], [-16, 38], [20, -38], [44, -4], [-44, 12], [0, 22], [8, -18], [-20, 4], [24, 2]]) S.paint(w, 'farm', fx, fy, 19, 1); S.paint(w, 'food', 0, 0, 55, 2); S.clearWalls(w);
    w.challenge = { id, until: 5 * D, need: 60, line: kin.ln, waves: [[1 * D, 1.2, 3], [2.4 * D, 4.4, 3], [3.6 * D, 2.6, 3]], done: null };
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
  if (c.waves && c.waves.length && w.t >= c.waves[0][0]) { const [, a, n] = c.waves.shift(), before = w.motes.length; S.spawnDesign(w, Math.cos(a) * S.R * 0.55, Math.sin(a) * S.R * 0.55, KINDS.hunter, n); c.raiders = (c.raiders || []).concat(w.motes.slice(before).map(m => m.id)); S.log(w, 'Hunters have found the Keepers.', 'event'); }
  if (c.ice && c.ice.length && w.t >= c.ice[0]) { c.ice.shift(); S.triggerEvent(w, 'iceage'); S.triggerEvent(w, 'drought'); }
  const s = challengeState(w);
  if (s.have === 0 || (c.id === 'keepers' && s.have < 1)) c.done = 'lost';
  else if (w.t >= c.until) c.done = s.have >= c.need ? 'won' : 'lost';
}
