// Preset worlds, challenge scenarios, and the Mote Workshop's designs. Everything is built from an ordinary fresh dish.
import * as S from './sim.js';
import { tweakSoil, ecoLand } from './eco.js';

export const PRESETS = [
  ['garden', '🌷', 'Rich Garden', 'Deep soil and plenty of food. Watch big packs and walled homes grow.'],
  ['barrens', '🏜️', 'Barrens and Oases', 'Poor ground with five green oases. Hold an oasis or travel between them.'],
  ['maze', '🌀', 'Stone Maze', 'Rings of stone with narrow ways through. Ambush country.'],
  ['kingdoms', '🏰', 'Two Kingdoms', 'Two walled homes on opposite sides, each with its own pack.'],
  ['hunting', '🐺', 'Hunting Grounds', 'A full food chain from the start: grazers, hunters, apex killers and egg thieves.'],
  ['swarm', '🦟', 'Parasite Bloom', 'Healthy herds and a hungry cloud of parasites.'],
];
export const CHALLENGES = [
  ['winter', '❄️', 'Challenge A: The Long Winter', 'Two ice ages and hard droughts are coming. Have at least 60 creatures alive when day 6 ends. Your tools are allowed.'],
  ['keepers', '🛡️', 'Challenge B: Guard the Keepers', 'Your walled family, the Keepers, lives alone until hunters arrive in three waves. Keep at least 12 of their line alive until day 5. Wall, smite, feed and steer all allowed.'],
];
const D = S.DAY;
const CHALLENGE_SEED = { winter: 126, keepers: 33 };   // dishes where each is lost if left alone and winnable with a little help
function ring(w, cx, cy, rad, own, gaps, hp) {
  const C = S.CELL;
  for (let a = 0; a < 6.283; a += C * 0.6 / rad) {
    if (gaps.some(g => Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g))) < 26 / rad)) continue;
    const i = S.cidx(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad); if (i >= 0 && w.st[i] === 0) { w.st[i] = 1; w.hp[i] = hp; w.own[i] = own; }
  }
}
function homestead(w, cx, cy, family) {
  const ln = family[0].ln || family[0].id, i = S.cidx(cx, cy);
  w.st[i] = 3; w.hp[i] = 255; w.own[i] = ln; ring(w, cx, cy, 62, ln, [0.4, 3.54], 240);
  family.forEach((m, k) => { m.ln = ln; m.x = cx + Math.cos(k * 2.4) * (14 + k * 2.4); m.y = cy + Math.sin(k * 2.4) * (14 + k * 2.4); m.home = [(i % S.GN + 0.5) * S.CELL - S.R, (Math.floor(i / S.GN) + 0.5) * S.CELL - S.R]; m.g.b[S.B.BOND] = Math.max(0.75, m.g.b[S.B.BOND]); S.derive(m); });
}
const families = w => { const f = new Map(); for (const m of w.motes) { if (!f.has(m.sp)) f.set(m.sp, []); f.get(m.sp).push(m); } return [...f.values()].filter(a => !a[0].para && !a[0].brood).sort((a, b) => b.length - a.length); };
function drop(w, design, x, y, n) { return S.spawnDesign(w, x, y, design, n); }
export const KINDS = {
  grazer: { brain: 'grazer', diet: 0.05, size: 0.45, speed: 0.45, bond: 0.8, arms: 1, tool: 3 },
  hunter: { brain: 'hunter', diet: 0.74, size: 0.6, speed: 0.7, bond: 0.75, arms: 1, tool: 0 },
  apex: { brain: 'hunter', diet: 0.95, size: 0.95, speed: 0.7, bond: 0.6, arms: 2, tool: 2, armor: 0.6, energy: 0.9 },
  thief: { brain: 'scavenger', diet: 0.5, size: 0.4, speed: 0.6, role: 'brood', arms: 0 },
  parasite: { brain: 'scavenger', diet: 0.5, size: 0.35, speed: 0.65, role: 'parasite' },
};
export function presetWorld(id, seed) {
  const w = S.createWorld(seed || CHALLENGE_SEED[id] || S.BEST_SEED);
  const at = (r, a) => [Math.cos(a) * S.R * r, Math.sin(a) * S.R * r];
  if (id === 'garden') { tweakSoil(w, 'rich'); w.nut.set(w.base); w.fert = 1.5; }
  else if (id === 'barrens') { tweakSoil(w, 'barren'); w.nut.set(w.base); w.food.length = 0; const oases = [[0, 0], [-0.55, -0.35], [0.55, -0.3], [-0.35, 0.55], [0.45, 0.5]]; w.motes.forEach((m, i) => { const [ox, oy] = oases[i % 5]; m.x = ox * S.R + ((i * 37) % 60) - 30; m.y = oy * S.R + ((i * 53) % 60) - 30; }); for (const [ox, oy] of oases) for (let k = 0; k < 14; k++) S.paint(w, 'food', ox * S.R, oy * S.R, 60, 0.1); }
  else if (id === 'maze') { for (const [rad, off] of [[0.28, 0], [0.5, 1.6], [0.73, 3.1]]) ring(w, 0, 0, S.R * rad, 0, [off, off + 2.1, off + 4.2], 255); S.clearWalls(w); }
  else if (id === 'kingdoms') { tweakSoil(w, 'rich'); w.nut.set(w.base); const f = families(w); homestead(w, -S.R * 0.52, 0, f[0]); homestead(w, S.R * 0.52, 0, f[1]); S.clearWalls(w); }
  else if (id === 'hunting') { tweakSoil(w, 'rich'); w.nut.set(w.base); drop(w, KINDS.hunter, ...at(0.5, 0.4), 4); drop(w, KINDS.hunter, ...at(0.5, 2.8), 4); drop(w, KINDS.apex, ...at(0.65, 4.6), 2); drop(w, KINDS.thief, ...at(0.45, 5.6), 5); }
  else if (id === 'swarm') { tweakSoil(w, 'rich'); w.nut.set(w.base); drop(w, KINDS.grazer, ...at(0.3, 1), 10); drop(w, KINDS.parasite, ...at(0.2, 4), 12); }
  else if (id === 'winter') {
    w.events = false; w.fert = 0.55; w.challenge = { id, until: 6 * D, need: 60, ice: [1.2 * D, 3.9 * D], done: null };
  } else if (id === 'keepers') {
    w.events = false; tweakSoil(w, 'rich'); w.nut.set(w.base);
    const kin = drop(w, Object.assign({}, KINDS.grazer, { brain: 'grazer', arms: 1, tool: 2, armor: 0.45, size: 0.55, speed: 0.55, bond: 0.95, energy: 0.9, name: 'Keeper' }), 0, 0, 14);
    const fam = w.motes.filter(m => m.sp === kin.sp); w.motes = w.motes.filter(m => m.sp === kin.sp); w.fert = 1.5; homestead(w, 0, 0, fam); for (const [fx, fy] of [[34, 22], [-36, -20], [-16, 38], [20, -38], [44, -4], [-44, 12], [0, 22], [8, -18], [-20, 4], [24, 2]]) S.paint(w, 'farm', fx, fy, 19, 1); S.paint(w, 'food', 0, 0, 55, 2); S.clearWalls(w);
    w.challenge = { id, until: 5 * D, need: 12, line: kin.ln, waves: [[1 * D, 1.2, 2], [2.4 * D, 4.4, 2], [3.6 * D, 2.6, 3]], done: null };
  }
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
