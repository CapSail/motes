// Ecology on top of the engine: eggs, parasites and egg thieves, food-chain tiers, soil habitats, meaningful smells, packs, and nests worth defending.
// The engine hands its helpers over with ecoInit (so this file never imports it back).
import { hooks } from './hooks.js';
let A = null;
export function ecoInit(api) { A = api; }
export const PARA_AT = 0.8, BROOD_AT = 0.8;
// A real hunter starts here. Everything that comes with being one (the long stomach, the easy breeding, the tough hide) arrives
// together with its limits, so there is no sweet spot just past the middle where a creature gets the perks and pays nothing.
export const HUNT = { from: 0.6, at: 0.65, full: 0.7, home: 0.62 };
export const ROLES = ['Sunbather', 'Vegan Hippie', 'Buffet Regular', 'Grill Master', 'Hostile CEO'];     // what they eat, from light up to each other
export const NICK = { 'Hivemind': 'Group Chat', 'Herd': 'Book Club', 'Horde': 'Black Friday Crowd', 'Pack hunter': 'Bowling League', 'Ambusher': 'Lurker', 'Loner': 'Introvert', 'Parasite': 'Freeloader', 'Egg thief': 'Porch Pirate' };

// ---------- bodies: roles, tiers, and the workshop's super-multipliers ----------
export function ecoDerive(m) {
  const b = m.g.b, B = A.B;
  m.para = b[B.PARA] > PARA_AT ? 1 : 0;
  m.brood = !m.para && b[B.BROOD] > BROOD_AT ? 1 : 0;
  if (m.para) {                       // small, quick, cheap, poor at feeding itself: it lives off others
    m.r *= 0.62; m.cap *= 0.72; m.matureAge *= 0.25; m.life *= 1.7; m.basal *= 0.2; m.mvMul *= 0.35; m.ttol = Math.max(m.ttol, 0.75); m.armor = Math.max(m.armor, 0.35); m.plantEff *= 0.55; m.maxSp *= 1.2; m.senseR *= 1.15;
    m.arms = 0; m.tool = -1; m.armS = 0; m.hitB = 0; m.reach = 0; m.pierce = 0; m.greach = 0; m.gatherK = 1; m.style = 6;
  } else if (m.brood) { m.life *= 1.45; m.matureAge *= 0.6; m.basal *= 0.44; m.mvMul *= 0.7; m.cap *= 1.25; m.plantEff *= 0.8; m.senseR *= 1.2; m.style = 7; }
  else if (m.armor > 0.72 && b[B.BOND] > 0.55 && m.diet < 0.5) m.style = 8;          // heavy, social, home-loving builders carry a shell
  const hk = !m.para && !m.brood ? Math.max(0, Math.min(1, (m.diet - HUNT.from) / (HUNT.full - HUNT.from))) : 0;
  if (hk > 0) { m.basal *= 1 - 0.34 * hk; m.cap *= 1 + 0.2 * hk; m.senseR *= 1 + 0.1 * hk; m.armor = Math.min(1.2, m.armor + 0.16 * hk); }       // hunters are built to go long between meals
  const s = m.g.sup;
  if (s) {                            // workshop super-motes: limits the genes cannot reach
    m.r *= s.size || 1; m.maxSp *= s.speed || 1; m.senseR *= s.sense || 1; m.cap *= s.energy || 1; m.basal *= s.upkeep === undefined ? 1 : s.upkeep;
    m.hitB += s.bite || 0; m.armor = Math.min(1.4, m.armor + (s.armor || 0)); m.life *= s.life || 1; m.turnRate *= Math.sqrt(s.speed || 1);
  }
  m.tier = m.photo > 0.5 ? 0 : m.diet > 0.85 && m.r > 7 ? 4 : m.diet > 0.6 ? 3 : m.diet > 0.25 ? 2 : 1;
  m.social = m.para ? 0 : b[B.BOND];
  m.thr = m.cap * (0.55 + 0.4 * b[B.REPRO]);
  const habit = m.g.habit;
  m.homer = !m.para && !m.brood && (habit ? habit === 'nest' : m.diet < HUNT.home);      // everyone short of a hunter keeps nests; hunters carry their eggs with them
  if (m.g.look && m.g.look.body !== undefined && !m.para && !m.brood) m.style = m.g.look.body;
  if (s && s.proof) { m.toxr = 1; m.ttol = 3; }
  m.temper = !m.para && !m.brood && m.g.temper ? m.g.temper : temperOf(m);
}
export const TEMPERS = { 'Hivemind': 'moves and panics as one, picks parasites off each other', 'Herd': 'sticks together, guards its own and picks off their parasites', 'Horde': 'swarms strangers in numbers', 'Pack hunter': 'surrounds prey together, grooms only the team', 'Ambusher': 'lies still, then pounces', 'Loner': 'goes its own way', 'Parasite': 'drinks from bigger bodies', 'Egg thief': 'breaks walls to reach eggs' };
function temperOf(m) {
  if (m.para) return 'Parasite'; if (m.brood) return 'Egg thief';
  if (m.diet >= 0.55) return m.social > 0.55 ? 'Pack hunter' : 'Ambusher';
  if (m.diet >= 0.28 && m.social > 0.62) return 'Horde';
  return m.social > 0.74 ? 'Hivemind' : m.social > 0.42 ? 'Herd' : 'Loner';
}
// family never hurts family, and peaceful grazers of any kind live side by side
export const ecoKin = (m, o) => hooks.kin(m, o) ?? baseKin(m, o);
const baseKin = (m, o) => o.sp === m.sp || A.relOf(m, o) > 0 || (m.homer && o.homer && m.diet < 0.35 && o.diet < 0.35) || !!(m.home && o.home && m.home[0] === o.home[0] && m.home[1] === o.home[1]);
const scares = (m, o) => !o.para && o.diet > 0.55 && m.diet < 0.45 && !m.para && o.r > m.r * 0.75 && !ecoKin(m, o);
const rare = m => m.para || m.brood || m.diet > HUNT.at;
export const PARA = { most: 0.09, mire: 0.2 };       // the largest share of the dish that parasites will breed up to
export const BROOD = { hunt: 26, thief: 0.06 };      // seconds a hunter waits between young; the largest share egg thieves breed up to
// the nasty little guys live on scraps. Eggs are a treat: a thief has to be hungry, takes one at a time, and chews walls slowly
export const PEST = { scrap: 1.8, hungry: 0.75, pull: 1.1, eggHungry: 0.7, sated: 30, eggMeal: 1.15, wall: 17, nest: 38, guarded: 12, stranger: 0.55, drain: 3.8 };
export const GROOM = { rate: 0.6, eat: 0.55, snack: 5 };     // how often a helper in reach gets a grip, how often that is the end of it, and what it is worth
// no house is capped. One that outgrows the rest is simply the biggest target: pests find it first and crowd fever starts in it
export const KING = { at: 0.34, realm: 0.64, min: 35, lure: 6, fever: 0.12, rest: 220 };
const over = (w, ln) => (w.over && w.over.get(ln)) || 0;
// who picks parasites off whom: herds and hives help any of their own, pack hunters only the pack. Nobody else bothers.
export const ecoGrooms = (m, h) => m !== h && !m.para && !m.brood && (m.temper === 'Herd' || m.temper === 'Hivemind' ? h.sp === m.sp || A.relOf(m, h) > 0 || (m.fr.get(h.id) || 0) > 0.3 : m.temper === 'Pack hunter' && ecoMates(m, h));
export const ecoReady = (w, m) => m.age > m.matureAge && m.e >= Math.min(m.thr, m.cap * (rare(m) ? 0.52 : 0.72)) && !(m.carry > (m.homer ? 1 : 0)) && w.t - (m.bred || -999) > (m.para ? 14 : m.brood ? 24 : m.diet > 0.65 ? BROOD.hunt : 11) && !(m.para && (w.paraShare || 0) >= (w.mire ? PARA.mire : PARA.most)) && !(m.brood && (w.broodShare || 0) >= BROOD.thief);
// two creatures can have young together if they live the same way; different kinds can too, and their young take the best of both
export const ecoPair = (m, o) => hooks.pair(m, o) ?? basePair(m, o);
const basePair = (m, o) => m.para === o.para && m.brood === o.brood && (m.sp === o.sp || m.para || m.brood || (m.diet >= 0.5 && o.diet >= 0.5) || (m.diet < 0.4 && o.diet < 0.4) || (Math.abs(m.diet - o.diet) < 0.18 && Math.abs(m.r - o.r) < 3));
export const roleOf = m => (m.para ? 'Freeloader' : m.brood ? 'Porch Pirate' : ROLES[m.tier]);
// eating down the chain pays; eating your equals or betters pays poorly; apex hunters are built to take hunters
export const ecoChain = (m, t) => (t.para ? 0.3 : m.tier === 4 && t.tier === 3 ? 1.35 : m.tier > t.tier ? 1.08 : m.tier === t.tier ? 0.88 : 0.68);

// ---------- towns: one tight cluster of nests with a ring of stone around it and two gates ----------
export const TOWN = { r: 46, max: 14, apart: 175, walls: 430, nests: 5, reach: 420, bigWalls: 45 };     // a merged house's town may grow past the usual sizes
const SPOTS = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1], [2, 0], [-2, 0], [0, 2], [0, -2]];   // nests sit touching each other
const cellXY = i => [(i % A.GN + 0.5) * A.CELL - A.R, (Math.floor(i / A.GN) + 0.5) * A.CELL - A.R];
const angd = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
export const gateWidth = t => Math.min(0.52, 32 / t.r);
const gapOf = (x, y) => (Math.abs(Math.round(x * 7 + y * 13)) % 63) / 10;
const GROW = [0, 9, 20, 36, 42, 54], SIZES = [[46, 3], [58, 6], [72, 9], [86, 13], [100, 13], [114, 13], [148, 19], [196, 25], [242, 32]];     // 4 and 5 are for towns where houses have moved in together, 6 and 7 for cities (city.js)
const CITY_GROW = [0, 8, 13, 17, 22, 29, 42, 58, 86];      // a town with big plans builds ahead of its numbers
export const CITY_R = [114, 148, 196, 242];
// a city keeps its nests in the middle and in four neighborhoods around it
const DISTRICTS = [[6, 0], [7, 0], [6, 1], [-6, 0], [-7, 0], [-6, -1], [0, 6], [0, 7], [-1, 6], [0, -6], [0, -7], [1, -6]];
export function ecoTown(w, i, ln, r, g, cap, k) {
  const [x, y] = cellXY(i), t = { i, x, y, ln, r: r || TOWN.r, g: g === undefined ? gapOf(x, y) : g, cap: cap || TOWN.nests, k: k || 0, slots: null };
  (w.towns || (w.towns = [])).push(t); return t;
}
export function myTown(w, m) { if (m.home && w.towns) for (const t of w.towns) if (Math.abs(t.x - m.home[0]) < 8 && Math.abs(t.y - m.home[1]) < 8) return t; return null; }
function kinTown(w, m) {                               // the house's town, the family town, or failing that one where its own kind lives
  const own = hooks.homeFor(w, m); if (own !== undefined) return own || null;
  let t = lineTown(w, m.ln, m.x, m.y); if (t && dist2(m, t) < TOWN.reach * TOWN.reach) return t;
  let bd = TOWN.reach * TOWN.reach; t = null; if (w.towns) for (const o of w.towns) if (o.sp === m.sp) { const d = dist2(m, o); if (d < bd) { bd = d; t = o; } }
  return t;
}
function lineTown(w, ln, x, y) { let best = null, bd = 1e12; if (w.towns) for (const t of w.towns) if (t.ln === ln) { const d = (t.x - x) ** 2 + (t.y - y) ** 2; if (d < bd) { bd = d; best = t; } } return best; }
const dist2 = (m, t) => (m.x - t.x) ** 2 + (m.y - t.y) ** 2;
export function townSlots(w, t) {                       // the cells its wall belongs on
  if (t.slots) return t.slots;
  const GN = A.GN, C = A.CELL, k = t.k || Math.ceil(t.r / C) + 1, gw = gateWidth(t), out = [], set = new Set();
  for (let dy = -k; dy <= k; dy++) for (let dx = -k; dx <= k; dx++) {
    if (t.k) {                                       // a castle: the stone they keep up is the square keep, open in the middle of each side
      const ax = Math.abs(dx), ay = Math.abs(dy); if (Math.max(ax, ay) !== t.k || Math.min(ax, ay) <= 1) continue;
    } else {
      if (Math.abs(Math.hypot(dx, dy) * C - t.r) > C * 0.5) continue;
      const a = Math.atan2(dy, dx); if (Math.abs(angd(a, t.g)) < gw || Math.abs(angd(a, t.g + Math.PI)) < gw) continue;
    }
    const gx = t.i % GN + dx, gy = Math.floor(t.i / GN) + dy; if (gx < 0 || gy < 0 || gx >= GN || gy >= GN || !A.inDish(t.x + dx * C, t.y + dy * C)) continue;
    out.push(gy * GN + gx); set.add(gy * GN + gx);
  }
  t.set = set; return (t.slots = out);
}
const slotTown = (w, i) => { if (w.towns) for (const t of w.towns) { townSlots(w, t); if (t.set.has(i)) return t; } return null; };
const ALL_SPOTS = SPOTS.concat(DISTRICTS), spotCount = t => (t.city ? ALL_SPOTS.length : SPOTS.length);
const spot = (t, k) => (Math.floor(t.i / A.GN) + ALL_SPOTS[k][1]) * A.GN + (t.i % A.GN) + ALL_SPOTS[k][0];
const heartTown = (w, i) => { if (w.towns) for (const t of w.towns) for (let k = 0; k < spotCount(t); k++) if (spot(t, k) === i) return t; return null; };
export function canFound(w, x, y, ln) {
  const apart = w.spread ? w.spread.apart : TOWN.apart;
  const T = w.towns || (w.towns = []); if (T.length >= (w.spread ? w.spread.max : TOWN.max) || x * x + y * y > (A.R - TOWN.r - 26) ** 2) return false;
  let own = 0;
  for (const t of T) {
    const d = Math.hypot(t.x - x, t.y - y); if (d < apart + t.r - TOWN.r) return false;
    if (t.ln === ln) { own++; if (d < TOWN.reach) return false; }
  }
  return own < 2;                                    // a family keeps to one town, or a second one far away
}
function wallSpot(w, t, m) {                          // the nearest gap or damaged stone in my town's ring that I can reach
  const C = A.CELL; let best = -1, bd = 3600;
  for (const i of townSlots(w, t)) {
    const st = w.st[i]; if (st !== 0 && !(st === 1 && w.own[i] === t.ln && w.hp[i] < 160)) continue;
    const [x, y] = cellXY(i), d = (x - m.x) ** 2 + (y - m.y) ** 2; if (d >= bd) continue;
    if (st === 0) { let busy = false; for (const o of w.motes) { const dx = Math.max(0, Math.abs(o.x - x) - C / 2), dy = Math.max(0, Math.abs(o.y - y) - C / 2); if (dx * dx + dy * dy < (o.r + 1) ** 2) { busy = true; break; } } if (busy) continue; }
    best = i; bd = d;
  }
  return best;
}
function nestSpot(w, t) {                             // a worn nest to mend, or the next free place in the cluster
  let n = 0, free = -1;
  for (let k = 0; k < spotCount(t); k++) { const i = spot(t, k); if (w.st[i] === 3 && w.own[i] === t.ln) { n++; if (w.hp[i] < 130) return i; } else if (free < 0 && w.st[i] === 0) free = i; }
  return n < t.cap ? free : -1;
}
const YARD = [[2, 1], [-2, -1], [-1, 2], [1, -2], [2, -1], [-2, 1], [1, 2], [-1, -2], [3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, -2], [2, -2], [-2, 2],   // inside the ring, around the nests
  [4, 0], [-4, 0], [0, 4], [0, -4], [3, 2], [-3, -2], [2, -3], [-2, 3], [4, 2], [-4, -2],                                                         // room that only big towns have
  [5, 3], [-5, -3], [3, -5], [-3, 5], [6, 4], [-6, -4], [4, -6], [-4, 6], [8, 1], [-8, -1], [1, -8], [-1, 8], [5, 5], [-5, -5], [5, -5], [-5, 5]];   // and cities
const yards = t => (t.r >= 140 ? YARD.length : t.r >= 100 ? 26 : 16);
const yardCell = (t, k) => (Math.floor(t.i / A.GN) + YARD[k][1]) * A.GN + (t.i % A.GN) + YARD[k][0];
function yardSpot(w, t) {                              // the town's own fields: mend one, or sow the next
  if (t.k) return -1; let n = 0, free = -1;
  for (let k = 0; k < yards(t); k++) { const i = yardCell(t, k); if (w.st[i] === 2 && w.own[i] === t.ln) { n++; if (w.hp[i] < 110) return i; } else if (free < 0 && w.st[i] === 0) free = i; }
  return n < (t.r >= 140 ? 24 : t.r >= 100 ? 14 : 8) ? free : -1;
}
// where a creature's own wish to build is allowed to land: walls go on its town's ring, nests go tight together
export function ecoSite(w, m, type, ti) {
  const t = myTown(w, m) || (m.homer ? lineTown(w, m.ln, m.x, m.y) : null);
  if (type !== 1 && !m.homer) return -1;
  if (type === 1) return t && dist2(m, t) < (t.r + 60) ** 2 ? wallSpot(w, t, m) : -1;
  if (type === 3) {
    if (t && dist2(m, t) < t.r * t.r) return nestSpot(w, t);
    const [x, y] = cellXY(ti); return w.st[ti] === 0 && w.terr[ti] === 0 && canFound(w, x, y, m.ln) ? ti : -1;
  }
  return !t || dist2(m, t) > t.r * t.r || slotTown(w, ti) || heartTown(w, ti) ? -1 : ti;       // fields and pantries only inside the town, off the ring and the nests
}
// a ready-made town (preset worlds): the whole ring standing and the nests packed in the middle
export function ecoRaise(w, i, ln, r, g, cap, nests, hp, k) {
  const t = ecoTown(w, i, ln, r, g, cap, k);
  for (let k = 0; k < nests; k++) { const s = spot(t, k); w.st[s] = 3; w.hp[s] = 255; w.own[s] = ln; }
  for (const s of townSlots(w, t)) if (w.st[s] === 0 || w.st[s] === 1) { w.st[s] = 1; w.hp[s] = hp; w.own[s] = ln; }
  return t;
}
export const ecoOurs = (w, m, ln) => { const t = myTown(w, m); return !!t && t.ln === ln; };

export const townYards = t => Array.from({ length: yards(t) }, (_, k) => yardCell(t, k));
export const townNests = (w, t) => ALL_SPOTS.slice(0, spotCount(t)).map((_, k) => spot(t, k)).filter(i => w.st[i] === 3 && w.own[i] === t.ln);

// ---------- packs ----------
export const sees = (w, a, b) => A.clearPath(w, a.x, a.y, b.x, b.y);      // nothing is sensed or reached through a wall
export const ecoMates = (m, o) => !m.para && !o.para && o.sp === m.sp && (o.ln === m.ln || A.relOf(m, o) > 0 || (m.fr.get(o.id) || 0) > 0.3);
const acc = { tick: null, td: 0, mix: null, xd: 0, own: 0, mate: null, md: 0, prey: null, pd: 0, sx: 0, sy: 0, sn: 0, ax: 0, ay: 0, an: 0, al: null, m: null, host: null, hd: 0, px: 0, py: 0, hx: 0, hy: 0, pn: 0, share: 0, foe: 0, atk: new Map(), intr: null, idd: 0 };
export function ecoBegin(w, m) {
  acc.tick = null; acc.td = 1e12; acc.mate = acc.mix = acc.prey = acc.al = null; acc.own = 0; acc.md = acc.xd = acc.pd = 1e12; acc.sx = acc.sy = acc.sn = acc.ax = acc.ay = acc.an = 0; acc.ready = ecoReady(w, m);
  hooks.look(w, m);
  acc.heal = 0; acc.m = m; acc.host = null; acc.hd = 1e12; acc.px = acc.py = acc.hx = acc.hy = acc.pn = 0; acc.share = 0; acc.foe = 0; acc.atk.clear(); acc.intr = null; acc.idd = 1e12;
}
export function ecoScan(w, m, o, d2) {
  const sup = o.g.sup;
  if (sup) { if (sup.aura && d2 < 8100 && ecoKin(m, o)) acc.heal = 1; if (sup.cloud && !ecoKin(m, o) && d2 < (o.r + m.r + 18) ** 2) m.venom = Math.max(m.venom, 1.2); }
  if (o.grass && !m.grass && d2 > 2025 && o.sp !== m.sp) return;
  hooks.see(w, m, o, d2);
  if (o.para && o.latch && d2 < acc.td && d2 < 22500) { const h = w.byId.get(o.latch); if (h && !h.dead && ecoGrooms(m, h)) { acc.td = d2; acc.tick = o; } }   // something is drinking from one of mine
  const mine = o.sp === m.sp || rare(m); if (o.sp === m.sp && o.age > o.matureAge) acc.own = 1;
  if (acc.ready && ecoPair(m, o) && ecoReady(w, o)) { if (mine) { if (d2 < acc.md) { acc.md = d2; acc.mate = o; } } else if (d2 < acc.xd) { acc.xd = d2; acc.mix = o; } }
  if (scares(m, o) && d2 < 12100 && !(o.lurk && d2 > 1600)) { const d = Math.sqrt(d2) || 1; acc.sx += (m.x - o.x) / d; acc.sy += (m.y - o.y) / d; acc.sn++; }
  if (m.diet > 0.28 && !m.para && !o.fav && o.r < m.r * 1.15 && d2 < acc.pd && !ecoKin(m, o)) { acc.pd = d2; acc.prey = o; }
  if (o.sp !== m.sp && m.homer && o.homer && d2 < 16900) { acc.ax += o.x; acc.ay += o.y; acc.an++; }
  if (o.sp === m.sp && o.alarm && w.t - o.alarmT < 1.6 && d2 < 22500) acc.al = o.alarm;
  if (m.para) { if (!o.para && o.sp !== m.sp && o.r > m.r * 1.05 && !o.fav) { const k = d2 * (1 + o.armor * 2) / (1 + KING.lure * over(w, o.ln)); if (k < acc.hd) { acc.hd = k; acc.host = o; } } return; }
  if (ecoMates(m, o)) {
    if (d2 < 22500) { acc.px += o.x; acc.py += o.y; acc.hx += Math.cos(o.h); acc.hy += Math.sin(o.h); acc.pn++; }
    if (o.foeId && w.t - o.foeT < 4) acc.foe = o.foeId;                     // a packmate is under attack
    if (o.hunting && o.preyId) acc.share = o.preyId;                        // a packmate is on a trail
    if (o.bt && o.o[A.OUT.BITE] > 0.3) acc.atk.set(o.bt, (acc.atk.get(o.bt) || 0) + 1);
  } else if (m.home && o.ln !== m.ln && !(o.home && o.home[0] === m.home[0] && o.home[1] === m.home[1])) {
    const r = m.hr || TOWN.r, hx = o.x - m.home[0], hy = o.y - m.home[1], q = hx * hx + hy * hy;      // a stranger inside our walls
    if (q < (r + 8) ** 2 && q < acc.idd && (m.x - m.home[0]) ** 2 + (m.y - m.home[1]) ** 2 < (r + 80) ** 2) { acc.idd = q; acc.intr = o; }
  }
}
// biting together lands more often; a defended target is harder to take
export const ecoMob = (m, t) => (m.lurk ? 0.6 : 0) - (m.diet >= 0.55 && t.diet >= 0.5 ? 0.9 : 0) + 0.3 * Math.min(3, acc.m === m ? acc.atk.get(t.id) || 0 : 0) - 0.14 * Math.min(3, t.packN || 0) - (t.brood ? 0.5 : 0);   // small slippery things are hard to catch

// ---------- instincts: returns [turn, thrust] to add ----------
const out = [0, 0];
export function toward(m, ch, sh, x, y, kt, kr) {
  const dx = x - m.x, dy = y - m.y, d = Math.hypot(dx, dy) || 1, f = (dx * ch + dy * sh) / d, s = (dy * ch - dx * sh) / d;
  out[0] += kt * (Math.tanh(s * 3) + (f < -0.4 ? (m.id & 1 ? 0.5 : -0.5) : 0)); out[1] += kr * (0.35 + 0.65 * Math.max(0, f));
  return d;
}
function grad(w, m, ch, sh, arr) {              // [stronger ahead, stronger to the left, strength here]
  const at = (x, y) => { const i = A.clearPath(w, m.x, m.y, x, y) ? A.cidx(x, y) : -1; return i >= 0 ? arr[i] : 0; };
  return [at(m.x + ch * 30, m.y + sh * 30) - at(m.x - ch * 16, m.y - sh * 16), at(m.x - sh * 28, m.y + ch * 28) - at(m.x + sh * 28, m.y - ch * 28), at(m.x, m.y)];
}
function smellPull(w, m, ch, sh, arr, k) {      // k > 0 drawn to it, k < 0 pushed away
  const [f, s, h] = grad(w, m, ch, sh, arr); if (h < 0.03 && Math.abs(f) + Math.abs(s) < 0.04) return;
  out[0] += k * Math.tanh(s * 4) + (k < 0 && f > 0.05 ? (m.id & 1 ? 0.7 : -0.7) * -k : 0); out[1] += k > 0 ? k * 0.5 * Math.tanh(f * 4) : -k * 0.3 * Math.tanh(h);
}
export function ecoReflex(w, m, idx, ch, sh) {
  out[0] = out[1] = 0;
  const hunger = 1 - m.e / m.cap;
  m.packN = acc.pn; if (!m.hunting) m.preyId = 0;
  const raid = w.challenge && w.challenge.raiders;      // a challenge's attackers head for the middle of the dish
  if (raid && m.x * m.x + m.y * m.y > 3600 && raid.includes(m.id)) toward(m, ch, sh, 0, 0, 1.8, 0.6);
  if (m.para && acc.m === m) findMate(w, m);
  if (m.para && acc.mate) { m.courtT = w.t; m.latch = 0; toward(m, ch, sh, acc.mate.x, acc.mate.y, 2.4, 1); m.thrCap = 1; return out; }
  if (m.para) {                       // find a bigger body and stick to it
    if (acc.host) { const d = toward(m, ch, sh, acc.host.x, acc.host.y, 2.4, 1); if (d < acc.host.r + m.r + 7) { out[1] -= 0.6; m.thrCap = Math.min(1, acc.host.v / m.maxSp + 0.2); } else m.thrCap = 1; }
    return out;
  }
  // eggs
  const wantsEgg = m.brood && m.e < m.cap * PEST.eggHungry && w.t - (m.fed || -999) > PEST.sated;
  if (wantsEgg && !w.eggs.length) prowl(w, m, ch, sh);
  if (w.eggs.length && (wantsEgg || (!m.brood && m.meatEff > 0.45 && hunger > 0.62))) {
    let best = null, bd = (m.brood ? m.senseR * 1.7 : 80) ** 2;
    for (const e of w.eggs) { if (e.m.sp === m.sp || e.c === m.id) continue; const d = (e.x - m.x) ** 2 + (e.y - m.y) ** 2; if (d < bd && sees(w, m, e)) { bd = d; best = e; } }
    if (best) toward(m, ch, sh, best.x, best.y, m.brood ? 2 : 0.9, m.brood ? 0.8 : 0.35);
    else if (m.brood) prowl(w, m, ch, sh);
  }
  const social = m.social > 0.45, hive = m.temper === 'Hivemind';
  if (acc.m === m) findMate(w, m);
  if (acc.mate) { m.courtT = w.t; toward(m, ch, sh, acc.mate.x, acc.mate.y, 1.8, 0.55); }
  if (acc.tick && acc.m === m && !acc.sn && m.e > m.cap * 0.2) toward(m, ch, sh, acc.tick.x, acc.tick.y, 1.7, 0.55);       // go and help
  // fear: a hunter nearby sends the peaceful running, and herds and hives pass the alarm on
  if (acc.sn) { const L = Math.hypot(acc.sx, acc.sy) || 1; m.alarm = [acc.sx / L, acc.sy / L]; m.alarmT = w.t; toward(m, ch, sh, m.x + m.alarm[0] * 60, m.y + m.alarm[1] * 60, 1.9, 0.75); }
  else if (acc.al && m.homer && social) toward(m, ch, sh, m.x + acc.al[0] * 60, m.y + acc.al[1] * 60, hive ? 1.7 : 0.9, hive ? 0.7 : 0.35);
  // good neighbours: grazers of different kinds drift together
  if (acc.an && !acc.sn && hunger < 0.4) { const cx = acc.ax / acc.an, cy = acc.ay / acc.an; if ((cx - m.x) ** 2 + (cy - m.y) ** 2 > 2500) toward(m, ch, sh, cx, cy, 0.35, 0.08); }
  // hunting styles
  m.lurk = 0;
  const prey = acc.prey;
  if (prey && !m.brood && !acc.mate) {
    const d = Math.sqrt(acc.pd);
    if (m.temper === 'Ambusher' && hunger > 0.12) {
      if (d > 42 && d < 130) { m.lurk = 1; toward(m, ch, sh, prey.x, prey.y, 1.2, 0); out[1] -= 1.4; }
      else if (d <= 42) { toward(m, ch, sh, prey.x, prey.y, 2.4, 1.3); m.fightId = prey.id; m.fightT = w.t; m.preyId = prey.id; }
    } else if (m.temper === 'Horde' && acc.pn >= 2 && hunger > 0.25 && d < 120) { toward(m, ch, sh, prey.x, prey.y, 1.5, 0.7); m.fightId = prey.id; m.fightT = w.t; m.preyId = prey.id; }
    else if (m.temper === 'Pack hunter' && acc.pn >= 1 && hunger > 0.15 && d < 160) { const side = ((m.id % 3) - 1) * Math.min(55, d * 0.55), ux = (prey.x - m.x) / (d || 1), uy = (prey.y - m.y) / (d || 1); toward(m, ch, sh, prey.x - uy * side, prey.y + ux * side, 1.4, 0.65); m.preyId = prey.id; m.hunting = true; if (d < prey.r + m.r + 12) { m.fightId = prey.id; m.fightT = w.t; } }
  }
  if (m.diet >= 0.5 && !m.brood && !acc.mate && hunger > 0.18) {                     // a hungry hunter finds something to chase and finishes the job
    let p = prey; if (!p && hunger > 0.4) { let bd = 90000; for (const o of w.motes) { if (o === m || o.dead || o.fav || o.para || o.diet >= 0.5 || o.r > m.r * 1.15) continue; const d = dist2(m, o); if (d < bd && !ecoKin(m, o) && sees(w, m, o)) { bd = d; p = o; } } if (p) toward(m, ch, sh, p.x, p.y, 1.4, 0.7); }
    if (p && (p.x - m.x) ** 2 + (p.y - m.y) ** 2 < (p.r + m.r + 11) ** 2) { m.fightId = p.id; m.fightT = w.t; m.preyId = p.id; }
  }
  // stay with the pack, and swim the way it swims
  if (acc.pn && social) {
    const cx = acc.px / acc.pn, cy = acc.py / acc.pn, d = Math.hypot(cx - m.x, cy - m.y), k = (m.social - 0.35) * (hive ? 2.8 : 1.5);
    if (d > 40) toward(m, ch, sh, cx, cy, 0.9 * k, 0.22 * k);
    const L = Math.hypot(acc.hx, acc.hy); if (L > 0.3) out[0] += 0.3 * k * ((acc.hy * ch - acc.hx * sh) / L);
  }
  // defend a packmate, a packmate's hunt, or the home
  let foe = null, fight = false;
  if (m.foeId && w.t - m.foeT < 4) foe = w.byId.get(m.foeId);
  if (!foe && social && acc.foe) foe = w.byId.get(acc.foe);
  if (!foe && acc.intr && social) foe = acc.intr;
  if (foe && !foe.dead && !foe.fav && foe.sp !== m.sp && sees(w, m, foe)) {
    fight = (m.tool >= 0 && m.tool <= 2) || m.diet > 0.45 || m.r >= foe.r * 0.95 || acc.pn >= 2;
    if (fight && m.e > m.cap * 0.3) { toward(m, ch, sh, foe.x, foe.y, 1.7, 0.7); m.preyId = foe.id; m.fightId = foe.id; m.fightT = w.t; }
    else if (!fight) toward(m, ch, sh, foe.x, foe.y, -1.4, -0.2);
  }
  if (!foe && acc.share && social && m.diet > 0.3 && hunger > 0.15) {
    const t = w.byId.get(acc.share);
    if (t && !t.dead && t.sp !== m.sp && (t.x - m.x) ** 2 + (t.y - m.y) ** 2 < 62500 && sees(w, m, t)) { toward(m, ch, sh, t.x, t.y, 1.4, 0.6); m.preyId = t.id; m.fightId = t.id; m.fightT = w.t; }
  }
  // smells that mean something. Red: blood and alarm. Green: here is food. Blue: this ground is taken.
  const rally = m.diet > 0.55 ? 0.9 : social && m.tool >= 0 && m.tool <= 2 ? 0.6 : -0.75;
  smellPull(w, m, ch, sh, w.chem[0], rally);
  if (hunger > 0.3 && m.diet < 0.6) smellPull(w, m, ch, sh, w.chem[1], 1.3 * Math.min(1, hunger));
  if (idx >= 0) {
    const owner = w.terr[idx], mine = owner && owner === m.ln;
    if (mine) { if (hunger > 0.35 || w.light < 0.45) smellPull(w, m, ch, sh, w.chem[2], 0.7); }
    else if (!(m.diet > 0.55 && hunger > 0.4)) smellPull(w, m, ch, sh, w.chem[2], -0.8);         // respect another's border, unless a hungry raider
  }
  // home: tired or at night, head back to the town; well fed, do not stray far; hungry inside bare walls, go out by a gate
  if (m.home) {
    const t = myTown(w, m);
    if (!t) { m.home = null; if (m.fav) A.jAdd(w, m, 'world', 'Its home nest is gone.', 'nolhome', 200); }
    else {
      const d = Math.sqrt(dist2(m, t));
      if (m.seek) { if (d > 14) homeward(m, ch, sh, t, d, 1.7, 0.5); }
      else if (d < t.r + 8 && hunger > 0.42 && w.light >= 0.25 && m.inp[A.IN.FOODDENS] < 0.45) { const ga = gateNear(m, t); toward(m, ch, sh, t.x + Math.cos(ga) * (t.r + 40), t.y + Math.sin(ga) * (t.r + 40), 1.2, 0.5); }
      else if (w.light < 0.35 && hunger < 0.55 && d > (t.big || t.city ? t.r - 16 - (m.id % 5) * (t.city ? 20 : 9) : 30)) homeward(m, ch, sh, t, d, 0.9, 0.25);      // a fed creature sleeps at home; a hungry one forages. Big towns have room, so nobody has to pile into the middle
      else if (hunger < 0.35 && m.social > 0.45 && d > Math.min(t.r * 2.8, 250)) homeward(m, ch, sh, t, d, 0.55, 0.14);
    }
  }
  hooks.steer(w, m, ch, sh);
  return out;
}
const gateNear = (m, t) => { const step = t.k ? Math.PI / 2 : Math.PI; return t.g + Math.round(angd(Math.atan2(m.y - t.y, m.x - t.x), t.g) / step) * step; };   // castles have four gates
export function homeward(m, ch, sh, t, d, kt, kr) {          // come in through a gate, walking round the wall to reach it
  if (d <= t.r + 4) return toward(m, ch, sh, t.x, t.y, kt, kr);
  const a = Math.atan2(m.y - t.y, m.x - t.x), ga = gateNear(m, t), off = angd(ga, a);
  if (Math.abs(off) < gateWidth(t)) return toward(m, ch, sh, t.x, t.y, kt, kr);
  const far = d > t.r + 70, aim = far ? ga : a + Math.max(-0.6, Math.min(0.6, off)), rr = t.r + 30;
  return toward(m, ch, sh, t.x + Math.cos(aim) * rr, t.y + Math.sin(aim) * rr, kt, kr);
}

// who to court: its own kind first; a creature that has seen none of its own for a while may take a compatible stranger.
// Hunters, thieves and parasites are few, so when ready they go looking much further.
function findMate(w, m) {
  if (acc.own) m.ownAt = w.t;
  if (!acc.ready || acc.mate) return;
  if (acc.mix && w.t - (m.ownAt || 0) > 22) { acc.mate = acc.mix; return; }
  if (rare(m)) { let bd = 160000; for (const o of w.motes) { if (o === m || o.dead || !ecoPair(m, o)) continue; const d = dist2(m, o); if (d < bd && ecoReady(w, o) && sees(w, m, o)) { bd = d; acc.mate = o; } } }
}
function prowl(w, m, ch, sh) {                        // no egg in sight: go and look inside somebody's walls
  let best = null, bd = 102400; if (w.towns) for (const t of w.towns) { const d = dist2(m, t) / (1 + KING.lure * over(w, t.ln)); if (d < bd) { bd = d; best = t; } }
  if (best && dist2(m, best) > 100) toward(m, ch, sh, best.x, best.y, 1.2, 0.45);
}
// stone and nests broken by hand: thieves tear at walls; strangers wreck any nest nobody is guarding
function wreck(w, m, ch, sh, idx) {
  if (m.cdD > 0 || m.para || (w.steer && w.steer.id === m.id)) return;
  const C = A.CELL, f = A.cidx(m.x + ch * (m.r + C * 0.7), m.y + sh * (m.r + C * 0.7));
  const breaker = m.g.sup && m.g.sup.breaker;
  const peckish = m.brood && m.e < m.cap * PEST.eggHungry && w.t - (m.fed || -999) > PEST.sated;
  if ((peckish || breaker) && f >= 0 && w.st[f] === 1 && w.hp[f] < 255 && w.own[f] && w.own[f] !== m.ln) { w.hp[f] = Math.max(0, w.hp[f] - (breaker ? 95 : PEST.wall)); m.cdD = 1.1; m.actT = w.t; m.actK = 2; m.actX = m.x + ch * 14; m.actY = m.y + sh * 14; if (!w.hp[f]) fell(w, f, m, 'breach', `${m.name} broke through a wall, looking for eggs.`); return; }
  for (const i of [idx, f]) {
    if (i < 0 || w.st[i] !== 3 || !w.own[i] || w.hp[i] >= 255) continue;
    const t = heartTown(w, i); if (w.own[i] === m.ln || (t && myTown(w, m) === t) || hooks.friendly(m, w.own[i])) continue;
    const raiding = !!hooks.raid(w, m, w.own[i]);                 // at war, guards are no deterrent and appetite has nothing to do with it
    const [x, y] = cellXY(i); let guarded = false;
    for (const o of w.motes) if (o !== m && !o.dead && (o.ln === w.own[i] || (t && myTown(w, o) === t)) && (o.x - x) ** 2 + (o.y - y) ** 2 < 5600 && sees(w, o, m)) { if (ecoKin(m, o)) return; guarded = true; o.foeId = m.id; o.foeT = w.t; }
    if (guarded && !m.brood && !raiding) return;
    if (!breaker && !raiding && (m.brood ? !peckish : m.e > m.cap * PEST.stranger)) return;          // nobody wrecks a nest on a full stomach
    w.hp[i] = Math.max(0, w.hp[i] - (guarded ? PEST.guarded : PEST.nest)); m.cdD = 1.4; if (!w.hp[i]) fell(w, i, m, 'sack', `${m.name} wrecked an unguarded nest.`);
    return;
  }
}
function fell(w, i, m, key, text) { w.st[i] = 0; w.own[i] = 0; w.stCount--; w.counters.dug++; w.counters.wrecked = (w.counters.wrecked || 0) + 1; A.milestone(w, key, text); }

// ---------- actions taken by instinct, after the brain has had its say ----------
export function ecoAct(w, m, tgt, o, dtt, idx) {
  const OUT = A.OUT;
  if (acc.heal && acc.m === m) m.e = Math.min(m.cap, m.e + 0.9 * dtt);
  if (m.para) {
    o[OUT.BITE] = Math.min(o[OUT.BITE], 0); for (let k = 0; k < 4; k++) o[OUT.B_WALL + k] = -1;
    const h = acc.host;
    mateNow(w, m);
    if (h && !h.dead) o[OUT.TURN] *= 0.25;
    // close enough: it clings and is carried along (no real attachment, it just keeps pace and overlaps)
    if (h && !h.dead && !m.latch && w.t > m.latchCd && (h.x - m.x) ** 2 + (h.y - m.y) ** 2 < (h.r + m.r + 11) ** 2) { m.latch = h.id; m.latchT = w.t; }
    if (h && !h.dead && m.latch === h.id) {
      A.milestone(w, 'leech', `${m.name} latched onto ${h.name}: a true parasite.`);
      if (h.fr.get(m.id) !== -1 && A.rand() < 0.2 * dtt) A.grudge(w, h, m);
    }
    return;
  }
  // fights chosen by instinct are carried through
  if (tgt && m.fightId === tgt.id && w.t - m.fightT < 1.5) o[OUT.BITE] = 1;
  if (tgt && tgt.para && tgt.r < m.r && w.t - m.leeched < 3 && A.rand() < 0.05) o[OUT.BITE] = 1;    // sometimes it notices what is drinking it
  mateNow(w, m); if (m.dead) return;
  if (acc.tick && acc.m === m) groom(w, m, acc.tick, dtt);
  if (acc.an && acc.m === m) m.e = Math.min(m.cap, m.e + 0.22 * dtt);                 // good neighbours do each other good
  wreck(w, m, Math.cos(m.h), Math.sin(m.h), idx);
  // eggs within reach
  if (w.eggs.length && (m.brood ? m.e < m.cap * PEST.eggHungry && w.t - (m.fed || -999) > PEST.sated : m.meatEff > 0.45 && m.e < m.cap * 0.28)) {
    for (let i = 0; i < w.eggs.length; i++) {
      const e = w.eggs[i]; if (e.m.sp === m.sp || e.c === m.id || A.relOf(m, e.m) > 0) continue;
      const rr = m.r + 6 + (m.brood ? 3 : 0); if ((e.x - m.x) ** 2 + (e.y - m.y) ** 2 > rr * rr || !sees(w, m, e)) continue;
      const bearer = e.c && w.byId.get(e.c);                          // stealing from a living back is risky
      if (bearer && !bearer.dead) { bearer.foeId = m.id; bearer.foeT = w.t; bearer.fightId = m.id; bearer.fightT = w.t; if (A.rand() > (m.brood ? 0.14 : 0.06)) continue; }
      let guard = null; for (const id of [e.pa, e.pb]) { const p = w.byId.get(id); if (p && !p.dead && (p.x - e.x) ** 2 + (p.y - e.y) ** 2 < 3600 && sees(w, p, e)) guard = p; }
      if (guard) { guard.foeId = m.id; guard.foeT = w.t; A.grudge(w, guard, m); if (A.rand() > (e.nest ? 0.25 : 0.5)) continue; }
      w.eggs.splice(i, 1); m.fed = w.t; m.e = Math.min(m.cap, m.e + (24 + e.m.e * 0.7) * (m.brood ? PEST.eggMeal : 0.7)); m.actT = w.t; m.actK = 1; m.actX = e.x; m.actY = e.y; m.actF = 1;
      w.counters.eggsEaten = (w.counters.eggsEaten || 0) + 1; A.milestone(w, 'eggthief', `${m.name} ate an egg. Nests need guarding now.`);
      if (m.fav) A.jAdd(w, m, 'fight', `Ate an unhatched egg of ${e.m.name}.`, 'ateegg', 120);
      for (const id of [e.pa, e.pb]) { const p = w.byId.get(id); if (p && p.fav) A.jAdd(w, p, 'family', `Lost an egg to ${m.name}.`, 'lostegg', 60); }
      break;
    }
  }
  // build the town: found it in good company, then wall it round and pack the nests tight inside
  const keeper = m.homer || (w.realms && m.home);
  if (keeper && (m.seek || (m.social > 0.45 && m.e > m.cap * 0.6)) && m.age > m.matureAge && m.cdB <= 0 && idx >= 0 && !(w.steer && w.steer.id === m.id)) {
    let t = myTown(w, m);
    if (!t) {
      const kin = kinTown(w, m);
      if (kin) { m.home = [kin.x, kin.y]; m.hr = kin.r; t = kin; }
      else if ((m.seek || (m.social > 0.5 && m.e > m.cap * 0.65 && acc.pn >= 2 && A.rand() < 0.15 * dtt)) && w.st[idx] === 0 && w.terr[idx] === 0) {
        const [x, y] = cellXY(idx);
        if (canFound(w, x, y, m.ln)) { t = ecoTown(w, idx, m.ln); w.st[idx] = 3; w.hp[idx] = 230; w.own[idx] = m.ln; m.e -= 13; m.cdB = 3; w.stCount++; w.counters.built++; w.nNest = (w.nNest || 0) + 1; m.home = [t.x, t.y]; m.hr = t.r; A.milestone(w, 'home', `${m.name} founded a town for the pack.`); if (m.fav) A.jAdd(w, m, 'deed', 'Founded a home nest.', 'home', 100); }
      }
    }
    if (t && m.cdB <= 0 && dist2(m, t) < (t.r + 60) ** 2 && A.rand() < 0.8 * dtt) {
      const i = (w.walls || 0) < TOWN.walls + (w.nBig || 0) * TOWN.bigWalls + (w.nCity || 0) * 110 ? wallSpot(w, t, m) : -1;
      const f = i < 0 ? yardSpot(w, t) : -1;
      if (i >= 0) stone(w, m, t, i);
      else if (f >= 0 && m.e > m.cap * 0.68 && A.rand() < 0.65) { if (w.st[f] === 2) { w.hp[f] = Math.min(250, w.hp[f] + 90); m.e -= 3; } else { w.st[f] = 2; w.hp[f] = 220; w.own[f] = t.ln; m.e -= 8; w.stCount++; w.counters.built++; A.milestone(w, 'yard', `${m.name} sowed a field inside the town walls.`); } m.cdB = 4; }
      else if (m.e > m.cap * 0.72 && A.rand() < 0.4) {
        const n = nestSpot(w, t);
        if (n >= 0) { if (w.st[n] === 3) { w.hp[n] = Math.min(250, w.hp[n] + 90); m.e -= 4; } else { w.st[n] = 3; w.hp[n] = 230; w.own[n] = t.ln; m.e -= 11; w.stCount++; w.counters.built++; w.nNest = (w.nNest || 0) + 1; } m.cdB = 6; }
      }
    }
  }
}
function groom(w, m, p, dtt) {                         // a helper reaches a parasite on one of its own
  if (p.dead || !p.latch || (p.x - m.x) ** 2 + (p.y - m.y) ** 2 > (m.r + p.r + 9) ** 2 || !sees(w, m, p) || A.rand() > GROOM.rate * dtt) return;
  const h = w.byId.get(p.latch); if (!h || h.dead || !ecoGrooms(m, h)) return;
  m.actT = w.t; m.actK = 1; m.actX = p.x; m.actY = p.y; m.actF = 1;
  A.bump(w, h, m, 0.35); A.bump(w, m, h, 0.25);
  p.latch = 0; p.latchCd = w.t + 8; w.counters.groomed = (w.counters.groomed || 0) + 1;
  const meal = !p.fav && A.rand() < GROOM.eat;
  m.groomT = w.t; m.groomH = h.id; m.groomAte = meal;
  if (meal) { m.e = Math.min(m.cap, m.e + GROOM.snack + p.e * 0.25); A.kill(w, p, 'eaten', m.id); }
  else { const a = Math.atan2(p.y - h.y, p.x - h.x) || 0, x = h.x + Math.cos(a) * 26, y = h.y + Math.sin(a) * 26; if (!A.solidAt(w, x, y) && A.clearPath(w, p.x, p.y, x, y) && A.inDish(x, y)) { p.x = x; p.y = y; } }
  A.milestone(w, 'groom', `${m.name} picked a parasite off ${h.name}. Friends are good for something.`);
  if (m.fav) A.jAdd(w, m, 'deed', meal ? `Picked a parasite off ${h.name} and ate it.` : `Pulled a parasite off ${h.name}.`, 'groom', 90);
  if (h.fav) A.jAdd(w, h, 'world', `${m.name} picked a parasite off its back.`, 'groomed', 90);
}
function mateNow(w, m) {
  const o = acc.m === m ? acc.mate : null;
  if (!o || o.dead || !ecoReady(w, m) || !ecoReady(w, o) || w.motes.length + w.eggs.length >= w.maxPop || !A.predOk(w, m)) return;
  if ((o.x - m.x) ** 2 + (o.y - m.y) ** 2 > (m.r + o.r + 9) ** 2 || !sees(w, m, o)) return;
  if (!(m.photo > 0.4 || m.e > m.cap * 0.8 || m.home || m.para || m.inp[A.IN.FOODDENS] >= 0.35)) return;
  const ca = m.e * (0.25 + 0.5 * m.g.b[A.B.INVEST]) * 0.5, cb = o.e * (0.25 + 0.5 * o.g.b[A.B.INVEST]) * 0.5;
  m.e -= ca; o.e -= cb; A.birth(w, m, o, (ca + cb) * (rare(m) ? 1.5 : 0.9));
}
function stone(w, m, t, i) {
  if (w.st[i] === 1) { w.hp[i] = Math.min(250, w.hp[i] + 90); m.e -= 2; m.cdB = 3; return; }
  w.st[i] = 1; w.hp[i] = 225; w.own[i] = t.ln; m.e -= 4.5; m.cdB = 4; w.stCount++; w.walls = (w.walls || 0) + 1; w.counters.built++;
  for (const f of w.food) if (A.cidx(f.x, f.y) === i) f.dead = true;
  A.milestone(w, 'fort', `${m.name} began walling in the home nests.`); if (m.fav) A.jAdd(w, m, 'deed', 'Added stone to the walls around home.', 'fort', 300);
}
export function ecoBuilt(w, m, i, type) {
  w.own[i] = m.ln;
  if (type === 1) { const t = slotTown(w, i); if (t) w.own[i] = t.ln; return; }
  if (type !== 3) return;
  let t = heartTown(w, i); if (t) { w.own[i] = t.ln; return; }
  t = ecoTown(w, i, m.ln); if (!m.home) { m.home = [t.x, t.y]; m.hr = t.r; }
}
export function ecoBitten(w, victim, by) { victim.foeId = by.id; victim.foeT = w.t; const i = A.cidx(victim.x, victim.y); if (i >= 0) w.chem[0][i] = Math.min(3, w.chem[0][i] + 0.7); }
export function ecoBlood(w, m) { const i = A.cidx(m.x, m.y); if (i >= 0) w.chem[0][i] = Math.min(3, w.chem[0][i] + 1.5); }
export function ecoGraze(w, m, isMeat) {
  const i = A.cidx(m.x, m.y); if (i < 0) return;
  if (!isMeat) { w.nut[i] = Math.max(0, w.nut[i] - 0.011); if (m.inp[A.IN.FOODDENS] > 0.45 && m.e > m.cap * 0.45) w.chem[1][i] = Math.min(3, w.chem[1][i] + 0.45); }
  else w.chem[1][i] = Math.min(3, w.chem[1][i] + 0.2);
}
// the ground a creature rests on: rich soil restores it, barren ground wears it down
export function ecoRest(w, m, i) {
  if (i < 0) return 0; const n = w.nut[i];
  if (n > 0.8 && m.v < m.maxSp * 0.3 && m.photo < 0.5 && !m.para) return 0.5 * Math.min(0.6, n - 0.8);
  if (n < 0.22) return -0.1;
  return 0;
}
export function ecoCanBreed(w, m) {
  if (m.para) return (w.paraShare || 0) < (w.mire ? PARA.mire : PARA.most) + 0.01 && w.t - (m.bred || -999) > 28;
  if (m.brood) return (w.broodShare || 0) < BROOD.thief - 0.015 && w.t - (m.bred || -999) > 45;
  const t = myTown(w, m);                    // a creature with a home carries its young there, unless it cannot make it in time
  if (!t || dist2(m, t) < Math.max(175, t.r + 75) ** 2) { m.wait = 0; return true; }
  if (!m.wait || w.t - m.wait > 130) m.wait = w.t;
  return w.t - m.wait > 45;
}

// ---------- eggs ----------
// A newly made egg is carried. Home keepers take it to the nests and lay it there; hunters and thieves carry it until it hatches;
// parasites stick theirs on a host. e.k: 0 being taken home, 1 carried till it hatches, 2 riding a host, 3 laid in a nest, 4 lying in the open
export function layEgg(w, c, pa, pb) {
  const i0 = w.motes.lastIndexOf(c); if (i0 < 0) return; w.motes.splice(i0, 1);
  let bearer = pa, k = pa.homer ? 0 : 1;
  if (pa.para) { const h = w.byId.get(pa.latch || (pb && pb.latch) || 0); if (h && !h.dead) { bearer = h; k = 2; } }
  const wait = (pa.para ? 12 : 13) + A.rand() * 7;
  w.eggs.push({ x: pa.x, y: pa.y, t: wait, full: wait, m: c, pa: pa.id, pb: pb ? pb.id : 0, nest: false, k, c: bearer.id, age: 0 });
  bearer.carry = (bearer.carry || 0) + 1;
  w.counters.eggsLaid = (w.counters.eggsLaid || 0) + 1;
  A.milestone(w, 'egg', `The first egg was made, by ${pa.name}.`);
}
function setDown(w, e, bearer) {                       // the carrier reaches the nests: the egg goes in among them
  const t = myTown(w, bearer); if (!t || dist2(bearer, t) > 1500) return false;
  const held = []; for (let q = 0; q < spotCount(t); q++) { const i = spot(t, q); if (w.st[i] === 3) held.push(i); }
  if (!held.length) return false;
  const [x, y] = cellXY(held[(A.rand() * held.length) | 0]); e.x = x + (A.rand() - 0.5) * 12; e.y = y + (A.rand() - 0.5) * 12;
  e.k = 3; e.c = 0; e.nest = true; e.m.home = [t.x, t.y]; e.m.hr = t.r; w.counters.nested = (w.counters.nested || 0) + 1;
  return true;
}
export function ecoStep(w, dt) {
  for (const m of w.motes) {
    m.carry = 0; m.seek = false;
    if (!m.latch || m.dead) continue;
    const h = w.byId.get(m.latch);
    if (!h || h.dead || h.fav || w.t - m.latchT > 22 || (h.x - m.x) ** 2 + (h.y - m.y) ** 2 > 900 || !sees(w, m, h)) { m.latch = 0; m.latchCd = w.t + 3; continue; }
    const a = (m.id % 7) - 3 + h.h + 3.14, x = h.x + Math.cos(a) * h.r * 0.8, y = h.y + Math.sin(a) * h.r * 0.8, k = Math.min(1, dt * 7);
    if (!A.solidAt(w, x, y)) { m.x += (x - m.x) * k; m.y += (y - m.y) * k; }
    const take = Math.min(h.e, PEST.drain * (1 - Math.min(1, h.armor) * 0.6) * dt); h.e -= take; m.e = Math.min(m.cap, m.e + take * 0.95); h.leeched = w.t; m.leechT = w.t; m.leechId = h.id; h.hurt = Math.max(h.hurt, 0.2);
    w.counters.leeched = (w.counters.leeched || 0) + take;
  }
  if (!w.eggs.length) return;
  let j = 0;
  for (let i = 0; i < w.eggs.length; i++) {
    const e = w.eggs[i]; e.age += dt; let bearer = null;
    if (e.c) {
      bearer = w.byId.get(e.c);
      if (!bearer || bearer.dead) { e.c = 0; e.k = 4; bearer = null; }
      else {
        const n = bearer.carry || 0; bearer.carry = n + 1;
        e.x = bearer.x - Math.cos(bearer.h + n * 0.8) * bearer.r * 0.7; e.y = bearer.y - Math.sin(bearer.h + n * 0.8) * bearer.r * 0.7;
        if (e.k === 0) { if (!setDown(w, e, bearer)) { if (e.age > 34) { e.k = 4; e.c = 0; } else bearer.seek = true; } }
      }
    }
    let rate = e.k === 0 ? 0.7 : e.k === 4 ? 0.6 : 1;
    if (e.k === 3) { const i2 = A.cidx(e.x, e.y); if (i2 < 0 || w.st[i2] !== 3) { e.k = 4; e.nest = false; } else { const p = w.byId.get(e.pa); rate = p && !p.dead && (p.x - e.x) ** 2 + (p.y - e.y) ** 2 < 12000 ? 1.4 : 0.9; } }
    e.t -= dt * rate;
    if (e.k === 4 && e.age > 70) { w.counters.spoiled = (w.counters.spoiled || 0) + 1; A.scrap(w, e.x, e.y, 14); continue; }     // left out in the open too long: it spoils
    if (e.t > 0) { w.eggs[j++] = e; continue; }
    const m = e.m; if (A.solidAt(w, e.x, e.y)) { if (!bearer) continue; e.x = bearer.x; e.y = bearer.y; }
    m.x = e.x; m.y = e.y; m.lt = w.t; m.dead = false; w.motes.push(m); w.byId.set(m.id, m);
    if (rare(m)) m.e = Math.max(m.e, m.cap * 0.62);                                  // hunters, thieves and parasites hatch with a full lunch
    if (m.para && bearer && e.k === 2) { m.latch = bearer.id; m.latchT = w.t; m.x = bearer.x; m.y = bearer.y; }
    for (const id of [e.pa, e.pb]) { const p = w.byId.get(id); if (p && !p.dead) { m.fr.set(p.id, 0.6); if (p.fr.size < 4) p.fr.set(m.id, 0.6); if (p.home && !m.home && (m.homer || w.realms)) m.home = [p.home[0], p.home[1]]; if (p.fav) A.jAdd(w, p, 'family', `An egg hatched: ${m.name} is out.`); } }
    w.counters.hatched = (w.counters.hatched || 0) + 1;
  }
  w.eggs.length = j;
}
export function ecoSample(w) {
  for (const e of w.eggs) { const s = w.species.get(e.m.sp); if (s) s.count++; }
  let p = 0, q = 0; for (const m of w.motes) { if (m.para) p++; if (m.brood) q++; } w.paraShare = p / Math.max(1, w.motes.length); w.broodShare = q / Math.max(1, w.motes.length);
  crowd(w);
}
// how far each family has outgrown the rest. In Two Kingdoms the two crowns are measured against each other
function crowd(w) {
  const out = w.over || (w.over = new Map()); out.clear();
  const n = new Map(); let all = 0;
  const crowns = w.realms ? w.realms.sides.filter(s => s).map(s => s.ln) : null;
  for (const m of w.motes) if (!m.para && !m.brood && (!crowns || crowns.includes(m.ln))) { n.set(m.ln, (n.get(m.ln) || 0) + 1); all++; }
  let top = 0, tl = 0;
  for (const [ln, c] of n) { if (c <= KING.min || (w.challenge && w.challenge.line === ln)) continue; const x = c / all - (crowns ? KING.realm : KING.at); if (x > 0) { out.set(ln, x); if (x > top) { top = x; tl = ln; } } }
  if (!tl || !w.events || w.plagueOn || w.t - (w.feverT || 0) < KING.rest || A.rand() > KING.fever * Math.min(1, top / 0.2)) return;
  const sick = w.motes.filter(m => m.ln === tl && !m.fav && !(m.imm > 0));
  if (!sick.length) return;
  w.feverT = w.t; w.feverM = sick[0].id; for (let k = 0; k < 3; k++) A.infect(w, sick[(A.rand() * sick.length) | 0]);
  const crown = crowns && w.realms.sides.find(s => s && s.ln === tl);
  w.feverName = crown ? crown.name : 'the ' + sick[0].name.split(' ').pop() + ' family';
  A.log(w, `Crowd fever has broken out in ${w.feverName}. Too many under one roof.`, 'event');
}

// ---------- land: soil habitats, territory, nest scent ----------
export function ecoSoil(w, seed, fresh) {
  const GN = A.GN, N = GN * GN;
  w.soilSeed = seed | 0 || 1;
  let s = (Math.abs(w.soilSeed) % 2147483646) + 1; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const G = 9, lat = Array.from({ length: (G + 1) * (G + 1) }, rnd);
  const noise = (u, v) => { const x = Math.floor(u), y = Math.floor(v), fx = u - x, fy = v - y, q = (a, b) => lat[Math.min(G, b) * (G + 1) + Math.min(G, a)], k = t => t * t * (3 - 2 * t);
    return (q(x, y) * (1 - k(fx)) + q(x + 1, y) * k(fx)) * (1 - k(fy)) + (q(x, y + 1) * (1 - k(fx)) + q(x + 1, y + 1) * k(fx)) * k(fy); };
  w.base = new Float32Array(N);
  for (let gy = 0; gy < GN; gy++) for (let gx = 0; gx < GN; gx++) {
    const v = noise(gx / GN * 6, gy / GN * 6) * 0.75 + noise(gx / GN * 8.9 + 0.3, gy / GN * 8.9 + 0.7) * 0.25;
    w.base[gy * GN + gx] = Math.max(0.12, Math.min(1.35, 0.85 + (v - 0.5) * 2.1));
  }
  if (fresh) w.nut.set(w.base);
}
export function ecoLand(w, dt) {
  const GN = A.GN, st = w.st, terr = w.terr, own = w.own; terr.fill(0); let nests = 0;
  for (let i = 0; i < st.length; i++) {
    if (st[i] === 0) { if (own[i]) own[i] = 0; continue; }
    if (st[i] !== 3) continue;
    nests++; const gx = i % GN, gy = (i / GN) | 0, ln = own[i];
    if (ln) w.chem[2][i] = Math.min(3, w.chem[2][i] + 0.5 * dt);     // only a claimed nest says "taken"; one you placed is free to anyone
    if (ln) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { if (dx * dx + dy * dy > 18) continue; const x = gx + dx, y = gy + dy; if (x >= 0 && y >= 0 && x < GN && y < GN) terr[y * GN + x] = ln; }
  }
  w.nNest = nests;
  // a town stands while one of its nests does; its ground belongs to it, and while someone calls it home it lasts
  const towns = w.towns = (w.towns || []).filter(t => { for (let k = 0; k < spotCount(t); k++) { const i = spot(t, k); if (st[i] === 3 && own[i] === t.ln) return true; } return false; });
  for (const t of towns) {
    const gx = t.i % GN, gy = (t.i / GN) | 0, k = Math.ceil(t.r / A.CELL);
    for (let dy = -k; dy <= k; dy++) for (let dx = -k; dx <= k; dx++) { if (dx * dx + dy * dy > k * k + 1) continue; const x = gx + dx, y = gy + dy; if (x >= 0 && y >= 0 && x < GN && y < GN) terr[y * GN + x] = t.ln; }
    t.pop = 0;
  }
  for (const m of w.motes) {
    const keeps = m.homer || (w.realms && !m.para && !m.brood);
    let t = m.home ? myTown(w, m) : null; if (m.home && (!t || !keeps)) { m.home = null; t = null; }
    if (!t && keeps && (m.seek || m.social > 0.45)) { const o = kinTown(w, m); if (o) { t = o; m.home = [o.x, o.y]; } }
    if (t) { m.hr = t.r; t.pop++; (t.kinds || (t.kinds = new Map())).set(m.sp, (t.kinds.get(m.sp) || 0) + 1); }
  }
  for (const t of towns) {                             // a bigger pack builds a bigger town (castles are already as big as they get)
    if (t.k) continue;
    let tier = t.tier || 0; const top = t.city ? t.city.top : t.big ? 5 : 3, need = t.city ? CITY_GROW : GROW; while (tier < top && t.pop >= need[tier + 1] + 2) tier++; while (tier > 0 && (tier > top || t.pop < (t.city ? need[tier] * (t.prosperity < 0.45 ? 0.88 : 0.67) : need[tier] - 3))) tier--;      // city walls hold through lean nights
    if (tier === (t.tier || 0) && t.r === SIZES[tier][0]) continue;
    const old = townSlots(w, t); t.tier = tier; t.r = SIZES[tier][0]; t.cap = SIZES[tier][1]; t.slots = null; townSlots(w, t);
    for (const i of old) if (!t.set.has(i) && st[i] === 1 && own[i] === t.ln && w.hp[i] < 255) w.hp[i] = Math.min(w.hp[i], 10);     // the old inner ring comes down
  }
  for (const t of towns) { let n = 0; t.sp = 0; if (t.kinds) for (const [sp, k] of t.kinds) if (k > n) { n = k; t.sp = sp; } t.kinds = null; }
  w.nBig = towns.reduce((n, t) => n + (t.r >= 100 ? 1 : 0), 0);
  const lived = w.lived || (w.lived = new Set()); lived.clear();
  for (const t of towns) if (t.pop) { for (let k = 0; k < spotCount(t); k++) { const i = spot(t, k); if (st[i] === 3) lived.add(i); } for (const i of townSlots(w, t)) if (st[i] === 1 && own[i] === t.ln) lived.add(i); if (!t.k) for (let k = 0; k < yards(t); k++) { const i = yardCell(t, k); if (st[i] === 2 && own[i] === t.ln) lived.add(i); } }
  hooks.land(w);
}
export function ecoSave(w, enc) {
  const own = []; for (let i = 0; i < w.own.length; i++) if (w.own[i]) own.push(i, w.own[i]);
  const homes = []; for (const m of w.motes) if (m.home) homes.push([m.id, Math.round(m.home[0]), Math.round(m.home[1])]);
  const extra = {}; hooks.save(w, extra);
  return { ...extra, soil: w.soilSeed, preset: w.soilTweak || null, own, homes, realms: w.realms || null, towns: (w.towns || []).map(t => [t.i, t.ln, t.r, Math.round(t.g * 1000) / 1000, t.cap, t.k, t.big ? 1 : 0, t.tier || 0]), eggs: w.eggs.map(e => ({ x: Math.round(e.x), y: Math.round(e.y), t: Math.round(e.t * 10) / 10, full: Math.round(e.full * 10) / 10, pa: e.pa, pb: e.pb, n: e.nest ? 1 : 0, k: e.k, c: e.c, a: Math.round(e.age), m: enc(e.m) })) };
}
export function ecoLoad(w, d, dec) {
  w.eggs.length = 0; w.own.fill(0); w.towns = []; w.realms = (d && d.realms) || null;
  ecoSoil(w, d && d.soil ? d.soil : (w.nextId * 31 + 7), false); if (d && d.preset) tweakSoil(w, d.preset);
  if (!d) { hooks.load(w, d); return; }
  for (let k = 0; k < d.own.length; k += 2) w.own[d.own[k]] = d.own[k + 1];
  for (const [id, x, y] of d.homes) { const m = w.motes.find(m => m.id === id); if (m) m.home = [x, y]; }
  if (d.towns) for (const [i, ln, r, g, cap, k, big, tier] of d.towns) { const t = ecoTown(w, i, ln, r, g, cap, k); if (big) t.big = true; if (tier) t.tier = tier; }
  else {                                             // a dish saved before towns: the healthiest nests become them
    const old = []; for (let i = 0; i < w.st.length; i++) if (w.st[i] === 3 && w.own[i]) old.push(i);
    for (const i of old.sort((a, b) => w.hp[b] - w.hp[a])) { const [x, y] = cellXY(i); if (canFound(w, x, y, w.own[i])) ecoTown(w, i, w.own[i]); }
  }
  for (const e of d.eggs) { const m = dec(e.m); if (!m) continue; const k = w.motes.lastIndexOf(m); if (k >= 0) w.motes.splice(k, 1); w.eggs.push({ x: e.x, y: e.y, t: e.t, full: e.full, pa: e.pa, pb: e.pb, nest: !!e.n, k: e.k === undefined ? (e.n ? 3 : 4) : e.k, c: e.c || 0, age: e.a || 0, m }); }
  hooks.load(w, d);
  ecoLand(w, 0);
}
// preset worlds reshape the ground; the shape is saved with the dish
export function tweakSoil(w, kind) {
  const GN = A.GN, C = A.CELL; w.soilTweak = kind;
  for (let gy = 0; gy < GN; gy++) for (let gx = 0; gx < GN; gx++) {
    const i = gy * GN + gx, x = (gx + 0.5) * C - A.R, y = (gy + 0.5) * C - A.R; let v = w.base[i];
    if (kind === 'rich') v = Math.min(1.4, v + 0.35);
    else if (kind === 'barren') { v = 0.16 + 0.1 * v; for (const [ox, oy] of [[0, 0], [-0.55, -0.35], [0.55, -0.3], [-0.35, 0.55], [0.45, 0.5]]) if ((x - ox * A.R) ** 2 + (y - oy * A.R) ** 2 < (A.R * 0.17) ** 2) v = 1.35; }
    else if (kind === 'split') v = x < 0 ? Math.min(1.35, v + 0.25) : Math.max(0.3, v - 0.15);
    w.base[i] = v;
  }
}
