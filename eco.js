// Ecology on top of the engine: eggs, parasites and egg thieves, food-chain tiers, soil habitats, meaningful smells, packs, and nests worth defending.
// The engine hands its helpers over with ecoInit (so this file never imports it back).
let A = null;
export function ecoInit(api) { A = api; }
export const PARA_AT = 0.8, BROOD_AT = 0.8;
export const ROLES = ['Sun-drinker', 'Grazer', 'Omnivore', 'Hunter', 'Apex hunter'];

// ---------- bodies: roles, tiers, and the workshop's super-multipliers ----------
export function ecoDerive(m) {
  const b = m.g.b, B = A.B;
  m.para = b[B.PARA] > PARA_AT ? 1 : 0;
  m.brood = !m.para && b[B.BROOD] > BROOD_AT ? 1 : 0;
  if (m.para) {                       // small, quick, cheap, poor at feeding itself: it lives off others
    m.r *= 0.62; m.cap *= 0.72; m.matureAge *= 0.3; m.life *= 1.1; m.basal *= 0.3; m.mvMul *= 0.35; m.plantEff *= 0.55; m.maxSp *= 1.2; m.senseR *= 1.15;
    m.arms = 0; m.tool = -1; m.armS = 0; m.hitB = 0; m.reach = 0; m.pierce = 0; m.greach = 0; m.gatherK = 1; m.style = 6;
  } else if (m.brood) { m.basal *= 0.6; m.mvMul *= 0.7; m.cap *= 1.25; m.plantEff *= 0.8; m.senseR *= 1.2; m.style = 7; }
  else if (m.armor > 0.72 && b[B.BOND] > 0.55 && m.diet < 0.5) m.style = 8;          // heavy, social, home-loving builders carry a shell
  const s = m.g.sup;
  if (s) {                            // workshop super-motes: limits the genes cannot reach
    m.r *= s.size || 1; m.maxSp *= s.speed || 1; m.senseR *= s.sense || 1; m.cap *= s.energy || 1; m.basal *= s.upkeep === undefined ? 1 : s.upkeep;
    m.hitB += s.bite || 0; m.armor = Math.min(1.4, m.armor + (s.armor || 0)); m.life *= s.life || 1; m.turnRate *= Math.sqrt(s.speed || 1);
  }
  m.tier = m.photo > 0.5 ? 0 : m.diet > 0.85 && m.r > 7 ? 4 : m.diet > 0.6 ? 3 : m.diet > 0.25 ? 2 : 1;
  m.social = m.para ? 0 : b[B.BOND];
  m.thr = m.cap * (0.55 + 0.4 * b[B.REPRO]);
}
export const roleOf = m => (m.para ? 'Parasite' : m.brood ? 'Egg thief' : ROLES[m.tier]);
// eating down the chain pays; eating your equals or betters pays poorly; apex hunters are built to take hunters
export const ecoChain = (m, t) => (t.para ? 0.3 : m.tier === 4 && t.tier === 3 ? 1.35 : m.tier > t.tier ? 1.08 : m.tier === t.tier ? 0.88 : 0.68);

// ---------- towns: one tight cluster of nests with a ring of stone around it and two gates ----------
export const TOWN = { r: 52, max: 14, apart: 175, walls: 430, nests: 5, reach: 420 };
const SPOTS = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1], [2, 0], [-2, 0], [0, 2], [0, -2]];   // nests sit touching each other
const cellXY = i => [(i % A.GN + 0.5) * A.CELL - A.R, (Math.floor(i / A.GN) + 0.5) * A.CELL - A.R];
const angd = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
export const gateWidth = t => Math.min(0.52, 32 / t.r);
const gapOf = (x, y) => (Math.abs(Math.round(x * 7 + y * 13)) % 63) / 10;
export function ecoTown(w, i, ln, r, g, cap, k) {
  const [x, y] = cellXY(i), t = { i, x, y, ln, r: r || TOWN.r, g: g === undefined ? gapOf(x, y) : g, cap: cap || TOWN.nests, k: k || 0, slots: null };
  (w.towns || (w.towns = [])).push(t); return t;
}
function myTown(w, m) { if (m.home && w.towns) for (const t of w.towns) if (Math.abs(t.x - m.home[0]) < 8 && Math.abs(t.y - m.home[1]) < 8) return t; return null; }
function kinTown(w, m) {                               // the family town, or failing that one where its own kind lives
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
const spot = (t, k) => (Math.floor(t.i / A.GN) + SPOTS[k][1]) * A.GN + (t.i % A.GN) + SPOTS[k][0];
const heartTown = (w, i) => { if (w.towns) for (const t of w.towns) for (let k = 0; k < SPOTS.length; k++) if (spot(t, k) === i) return t; return null; };
function canFound(w, x, y, ln) {
  const T = w.towns || (w.towns = []); if (T.length >= TOWN.max || x * x + y * y > (A.R - TOWN.r - 26) ** 2) return false;
  let own = 0;
  for (const t of T) {
    const d = Math.hypot(t.x - x, t.y - y); if (d < TOWN.apart + t.r - TOWN.r) return false;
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
  for (let k = 0; k < SPOTS.length; k++) { const i = spot(t, k); if (w.st[i] === 3 && w.own[i] === t.ln) { n++; if (w.hp[i] < 130) return i; } else if (free < 0 && w.st[i] === 0) free = i; }
  return n < t.cap ? free : -1;
}
const YARD = [[2, 1], [-2, -1], [-1, 2], [1, -2], [2, -1], [-2, 1], [1, 2], [-1, -2], [3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, -2], [2, -2], [-2, 2]];   // inside the ring, around the nests
const yardCell = (t, k) => (Math.floor(t.i / A.GN) + YARD[k][1]) * A.GN + (t.i % A.GN) + YARD[k][0];
function yardSpot(w, t) {                              // the town's own fields: mend one, or sow the next
  if (t.k) return -1; let n = 0, free = -1;
  for (let k = 0; k < YARD.length; k++) { const i = yardCell(t, k); if (w.st[i] === 2 && w.own[i] === t.ln) { n++; if (w.hp[i] < 110) return i; } else if (free < 0 && w.st[i] === 0) free = i; }
  return n < 8 ? free : -1;
}
// where a creature's own wish to build is allowed to land: walls go on its town's ring, nests go tight together
export function ecoSite(w, m, type, ti) {
  const t = myTown(w, m) || lineTown(w, m.ln, m.x, m.y);
  if (type === 1) return t && dist2(m, t) < (t.r + 60) ** 2 ? wallSpot(w, t, m) : -1;
  if (type === 3) {
    if (t && dist2(m, t) < t.r * t.r) return nestSpot(w, t);
    const [x, y] = cellXY(ti); return w.st[ti] === 0 && w.terr[ti] === 0 && canFound(w, x, y, m.ln) ? ti : -1;
  }
  return slotTown(w, ti) || heartTown(w, ti) ? -1 : ti;       // farms and granaries leave the ring and the nests alone
}
// a ready-made town (preset worlds): the whole ring standing and the nests packed in the middle
export function ecoRaise(w, i, ln, r, g, cap, nests, hp, k) {
  const t = ecoTown(w, i, ln, r, g, cap, k);
  for (let k = 0; k < nests; k++) { const s = spot(t, k); w.st[s] = 3; w.hp[s] = 255; w.own[s] = ln; }
  for (const s of townSlots(w, t)) if (w.st[s] === 0 || w.st[s] === 1) { w.st[s] = 1; w.hp[s] = hp; w.own[s] = ln; }
  return t;
}
export const ecoOurs = (w, m, ln) => { const t = myTown(w, m); return !!t && t.ln === ln; };

// ---------- packs ----------
export const ecoMates = (m, o) => !m.para && !o.para && o.sp === m.sp && (o.ln === m.ln || A.relOf(m, o) > 0 || (m.fr.get(o.id) || 0) > 0.3);
const acc = { m: null, host: null, hd: 0, px: 0, py: 0, hx: 0, hy: 0, pn: 0, share: 0, foe: 0, atk: new Map(), intr: null, idd: 0 };
export function ecoBegin(w, m) {
  acc.m = m; acc.host = null; acc.hd = 1e12; acc.px = acc.py = acc.hx = acc.hy = acc.pn = 0; acc.share = 0; acc.foe = 0; acc.atk.clear(); acc.intr = null; acc.idd = 1e12;
}
export function ecoScan(w, m, o, d2) {
  if (m.para) { if (!o.para && o.sp !== m.sp && o.r > m.r * 1.05 && !o.fav) { const k = d2 * (1 + o.armor * 2); if (k < acc.hd) { acc.hd = k; acc.host = o; } } return; }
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
export const ecoMob = (m, t) => 0.3 * Math.min(3, acc.m === m ? acc.atk.get(t.id) || 0 : 0) - 0.14 * Math.min(3, t.packN || 0) - (t.brood ? 0.5 : 0);   // small slippery things are hard to catch

// ---------- instincts: returns [turn, thrust] to add ----------
const out = [0, 0];
function toward(m, ch, sh, x, y, kt, kr) {
  const dx = x - m.x, dy = y - m.y, d = Math.hypot(dx, dy) || 1, f = (dx * ch + dy * sh) / d, s = (dy * ch - dx * sh) / d;
  out[0] += kt * (Math.tanh(s * 3) + (f < -0.4 ? (m.id & 1 ? 0.5 : -0.5) : 0)); out[1] += kr * (0.35 + 0.65 * Math.max(0, f));
  return d;
}
function grad(w, m, ch, sh, arr) {              // [stronger ahead, stronger to the left, strength here]
  const at = (x, y) => { const i = A.cidx(x, y); return i >= 0 ? arr[i] : 0; };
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
  if (m.para) {                       // find a bigger body and stick to it
    if (acc.host) { const d = toward(m, ch, sh, acc.host.x, acc.host.y, 2.4, 1); if (d < acc.host.r + m.r + 7) { out[1] -= 0.6; m.thrCap = Math.min(1, acc.host.v / m.maxSp + 0.2); } else m.thrCap = 1; }
    return out;
  }
  // eggs
  if (w.eggs.length && (m.brood || (m.meatEff > 0.45 && hunger > 0.62))) {
    let best = null, bd = (m.brood ? m.senseR * 1.7 : 80) ** 2;
    for (const e of w.eggs) { if (e.m.sp === m.sp) continue; const d = (e.x - m.x) ** 2 + (e.y - m.y) ** 2; if (d < bd) { bd = d; best = e; } }
    if (best) toward(m, ch, sh, best.x, best.y, m.brood ? 2 : 0.9, m.brood ? 0.8 : 0.35);
  }
  const social = m.social > 0.45;
  // stay with the pack, and swim the way it swims
  if (acc.pn && social) {
    const cx = acc.px / acc.pn, cy = acc.py / acc.pn, d = Math.hypot(cx - m.x, cy - m.y), k = (m.social - 0.35) * 1.5;
    if (d > 40) toward(m, ch, sh, cx, cy, 0.9 * k, 0.22 * k);
    const L = Math.hypot(acc.hx, acc.hy); if (L > 0.3) out[0] += 0.3 * k * ((acc.hy * ch - acc.hx * sh) / L);
  }
  // defend a packmate, a packmate's hunt, or the home
  let foe = null, fight = false;
  if (m.foeId && w.t - m.foeT < 4) foe = w.byId.get(m.foeId);
  if (!foe && social && acc.foe) foe = w.byId.get(acc.foe);
  if (!foe && acc.intr && social) foe = acc.intr;
  if (foe && !foe.dead && !foe.fav && foe.sp !== m.sp) {
    fight = (m.tool >= 0 && m.tool <= 2) || m.diet > 0.45 || m.r >= foe.r * 0.95 || acc.pn >= 2;
    if (fight && m.e > m.cap * 0.3) { toward(m, ch, sh, foe.x, foe.y, 1.7, 0.7); m.preyId = foe.id; m.fightId = foe.id; m.fightT = w.t; }
    else if (!fight) toward(m, ch, sh, foe.x, foe.y, -1.4, -0.2);
  }
  if (!foe && acc.share && social && m.diet > 0.3 && hunger > 0.15) {
    const t = w.byId.get(acc.share);
    if (t && !t.dead && t.sp !== m.sp && (t.x - m.x) ** 2 + (t.y - m.y) ** 2 < 62500) { toward(m, ch, sh, t.x, t.y, 1.4, 0.6); m.preyId = t.id; m.fightId = t.id; m.fightT = w.t; }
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
      const ready = !m.brood && m.e >= m.thr * 0.96 && m.age > m.matureAge;
      if (ready && d > t.r * 0.6) homeward(m, ch, sh, t, d, 1.5, 0.4);
      else if (d < t.r + 8 && hunger > 0.42 && w.light >= 0.25 && m.inp[A.IN.FOODDENS] < 0.45) { const ga = gateNear(m, t); toward(m, ch, sh, t.x + Math.cos(ga) * (t.r + 40), t.y + Math.sin(ga) * (t.r + 40), 1.2, 0.5); }
      else if (w.light < 0.35 && hunger < 0.55 && d > 30) homeward(m, ch, sh, t, d, 0.9, 0.25);      // a fed creature sleeps at home; a hungry one forages
      else if (hunger < 0.35 && m.social > 0.45 && d > Math.min(t.r * 2.8, 250)) homeward(m, ch, sh, t, d, 0.55, 0.14);
    }
  }
  return out;
}
const gateNear = (m, t) => { const step = t.k ? Math.PI / 2 : Math.PI; return t.g + Math.round(angd(Math.atan2(m.y - t.y, m.x - t.x), t.g) / step) * step; };   // castles have four gates
function homeward(m, ch, sh, t, d, kt, kr) {          // come in through a gate, walking round the wall to reach it
  if (d <= t.r + 4) return toward(m, ch, sh, t.x, t.y, kt, kr);
  const a = Math.atan2(m.y - t.y, m.x - t.x), ga = gateNear(m, t), off = angd(ga, a);
  if (Math.abs(off) < gateWidth(t)) return toward(m, ch, sh, t.x, t.y, kt, kr);
  const far = d > t.r + 70, aim = far ? ga : a + Math.max(-0.6, Math.min(0.6, off)), rr = t.r + 30;
  return toward(m, ch, sh, t.x + Math.cos(aim) * rr, t.y + Math.sin(aim) * rr, kt, kr);
}

// ---------- actions taken by instinct, after the brain has had its say ----------
export function ecoAct(w, m, tgt, o, dtt, idx) {
  const OUT = A.OUT;
  if (m.para) {
    o[OUT.BITE] = Math.min(o[OUT.BITE], 0); for (let k = 0; k < 4; k++) o[OUT.B_WALL + k] = -1;
    const h = acc.host;
    if (m.e > m.cap * 0.9 && m.age > m.matureAge) o[OUT.MATE] = 1;                       // full: it buds
    if (m.e > m.cap * 0.9) m.e = Math.max(m.e, m.cap * 0.921);                           // a gorged parasite is ready to bud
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
  if (tgt && tgt.para && tgt.r < m.r && w.t - m.leeched < 3 && A.rand() < 0.2) o[OUT.BITE] = 1;    // sometimes it notices what is drinking it
  if (m.brood && m.e > m.cap * 0.86 && m.age > m.matureAge && (w.paraShare || 0) < 1) o[OUT.MATE] = 1;
  // eggs within reach
  if (w.eggs.length && m.e < m.cap * 0.97 && (m.brood || (m.meatEff > 0.45 && m.e < m.cap * 0.28))) {
    for (let i = 0; i < w.eggs.length; i++) {
      const e = w.eggs[i]; if (e.m.sp === m.sp) continue;
      const rr = m.r + 6 + (m.brood ? 3 : 0); if ((e.x - m.x) ** 2 + (e.y - m.y) ** 2 > rr * rr) continue;
      let guard = null; for (const id of [e.pa, e.pb]) { const p = w.byId.get(id); if (p && !p.dead && (p.x - e.x) ** 2 + (p.y - e.y) ** 2 < 3600) guard = p; }
      if (guard) { guard.foeId = m.id; guard.foeT = w.t; A.grudge(w, guard, m); if (A.rand() > (e.nest ? 0.25 : 0.5)) continue; }
      w.eggs.splice(i, 1); m.e = Math.min(m.cap, m.e + (24 + e.m.e * 0.7) * (m.brood ? 1.7 : 0.7)); m.actT = w.t; m.actK = 1; m.actX = e.x; m.actY = e.y; m.actF = 1;
      w.counters.eggsEaten = (w.counters.eggsEaten || 0) + 1; A.milestone(w, 'eggthief', `${m.name} ate an egg. Nests need guarding now.`);
      if (m.fav) A.jAdd(w, m, 'fight', `Ate an unhatched egg of ${e.m.name}.`, 'ateegg', 120);
      for (const id of [e.pa, e.pb]) { const p = w.byId.get(id); if (p && p.fav) A.jAdd(w, p, 'family', `Lost an egg to ${m.name}.`, 'lostegg', 60); }
      break;
    }
  }
  // build the town: found it in good company, then wall it round and pack the nests tight inside
  if (m.social > 0.45 && m.e > m.cap * 0.6 && m.age > m.matureAge && m.cdB <= 0 && idx >= 0 && !(w.steer && w.steer.id === m.id)) {
    let t = myTown(w, m);
    if (!t) {
      const kin = kinTown(w, m);
      if (kin) { m.home = [kin.x, kin.y]; m.hr = kin.r; t = kin; }
      else if (m.social > 0.5 && m.e > m.cap * 0.65 && acc.pn >= 2 && w.st[idx] === 0 && w.terr[idx] === 0 && A.rand() < 0.15 * dtt) {
        const [x, y] = cellXY(idx);
        if (canFound(w, x, y, m.ln)) { t = ecoTown(w, idx, m.ln); w.st[idx] = 3; w.hp[idx] = 230; w.own[idx] = m.ln; m.e -= 13; m.cdB = 3; w.stCount++; w.counters.built++; w.nNest = (w.nNest || 0) + 1; m.home = [t.x, t.y]; m.hr = t.r; A.milestone(w, 'home', `${m.name} founded a town for the pack.`); if (m.fav) A.jAdd(w, m, 'deed', 'Founded a home nest.', 'home', 100); }
      }
    }
    if (t && m.cdB <= 0 && dist2(m, t) < (t.r + 60) ** 2 && A.rand() < 0.8 * dtt) {
      const i = (w.walls || 0) < TOWN.walls ? wallSpot(w, t, m) : -1;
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
  if (m.para) return (w.paraShare || 0) < 0.1 && w.t - (m.bred || -999) > 28;
  if (m.brood) return (w.broodShare || 0) < 0.1 && w.t - (m.bred || -999) > 35;
  const t = myTown(w, m);                    // a creature with a home carries its young there, unless it cannot make it in time
  if (!t || dist2(m, t) < Math.max(175, t.r + 75) ** 2) { m.wait = 0; return true; }
  if (!m.wait || w.t - m.wait > 130) m.wait = w.t;
  return w.t - m.wait > 45;
}

// ---------- eggs ----------
export function layEgg(w, c, pa, pb) {
  const k = w.motes.lastIndexOf(c); if (k < 0) return; w.motes.splice(k, 1);
  const t = pa.para || pa.brood ? null : myTown(w, pa) || lineTown(w, pa.ln, pa.x, pa.y);
  if (t && dist2(pa, t) < Math.max(190, t.r + 90) ** 2) {                // near home: it goes in among the nests, close and tight
    const held = []; for (let k = 0; k < SPOTS.length; k++) { const i = spot(t, k); if (w.st[i] === 3) held.push(i); }
    if (held.length) { const [x, y] = cellXY(held[(A.rand() * held.length) | 0]); c.x = x + (A.rand() - 0.5) * 12; c.y = y + (A.rand() - 0.5) * 12; c.home = [t.x, t.y]; c.hr = t.r; }
  }
  const i = A.cidx(c.x, c.y), nest = i >= 0 && (w.st[i] === 3 || w.terr[i] === pa.ln);
  const wait = 6 + A.rand() * 6;
  w.eggs.push({ x: c.x, y: c.y, t: nest ? wait * 0.7 : wait, full: nest ? wait * 0.7 : wait, m: c, pa: pa.id, pb: pb ? pb.id : 0, nest: !!nest });
  w.counters.eggsLaid = (w.counters.eggsLaid || 0) + 1;
  A.milestone(w, 'egg', `The first egg was laid, by ${pa.name}.`);
}
export function ecoStep(w, dt) {
  for (const m of w.motes) {
    if (!m.latch || m.dead) continue;
    const h = w.byId.get(m.latch);
    if (!h || h.dead || h.fav || w.t - m.latchT > 14 || (h.x - m.x) ** 2 + (h.y - m.y) ** 2 > 900) { m.latch = 0; m.latchCd = w.t + 3; continue; }
    const a = (m.id % 7) - 3 + h.h + 3.14, x = h.x + Math.cos(a) * h.r * 0.8, y = h.y + Math.sin(a) * h.r * 0.8, k = Math.min(1, dt * 7);
    if (!A.solidAt(w, x, y)) { m.x += (x - m.x) * k; m.y += (y - m.y) * k; }
    const take = Math.min(h.e, 3 * (1 - Math.min(1, h.armor) * 0.6) * dt); h.e -= take; m.e = Math.min(m.cap, m.e + take * 0.95); h.leeched = w.t; m.leechT = w.t; m.leechId = h.id; h.hurt = Math.max(h.hurt, 0.2);
    w.counters.leeched = (w.counters.leeched || 0) + take;
  }
  if (!w.eggs.length) return;
  let j = 0;
  for (let i = 0; i < w.eggs.length; i++) {
    const e = w.eggs[i]; e.t -= dt;
    if (e.t > 0) { w.eggs[j++] = e; continue; }
    const m = e.m; if (A.solidAt(w, e.x, e.y)) continue;                      // walled in before it could hatch
    m.x = e.x; m.y = e.y; m.lt = w.t; m.dead = false; w.motes.push(m); w.byId.set(m.id, m);
    for (const id of [e.pa, e.pb]) { const p = w.byId.get(id); if (p && !p.dead) { m.fr.set(p.id, 0.6); if (p.fr.size < 4) p.fr.set(m.id, 0.6); if (p.home && !m.home) m.home = [p.home[0], p.home[1]]; if (p.fav) A.jAdd(w, p, 'family', `An egg hatched: ${m.name} is out.`); } }
    w.counters.hatched = (w.counters.hatched || 0) + 1;
  }
  w.eggs.length = j;
}
export function ecoSample(w) {
  for (const e of w.eggs) { const s = w.species.get(e.m.sp); if (s) s.count++; }
  let p = 0, q = 0; for (const m of w.motes) { if (m.para) p++; if (m.brood) q++; } w.paraShare = p / Math.max(1, w.motes.length); w.broodShare = q / Math.max(1, w.motes.length);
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
    w.chem[2][i] = Math.min(3, w.chem[2][i] + 0.5 * dt);
    if (ln) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { if (dx * dx + dy * dy > 18) continue; const x = gx + dx, y = gy + dy; if (x >= 0 && y >= 0 && x < GN && y < GN) terr[y * GN + x] = ln; }
  }
  w.nNest = nests;
  // a town stands while one of its nests does; its ground belongs to it, and while someone calls it home it lasts
  const towns = w.towns = (w.towns || []).filter(t => { for (let k = 0; k < SPOTS.length; k++) { const i = spot(t, k); if (st[i] === 3 && own[i] === t.ln) return true; } return false; });
  for (const t of towns) {
    const gx = t.i % GN, gy = (t.i / GN) | 0, k = Math.ceil(t.r / A.CELL);
    for (let dy = -k; dy <= k; dy++) for (let dx = -k; dx <= k; dx++) { if (dx * dx + dy * dy > k * k + 1) continue; const x = gx + dx, y = gy + dy; if (x >= 0 && y >= 0 && x < GN && y < GN) terr[y * GN + x] = t.ln; }
    t.pop = 0;
  }
  for (const m of w.motes) {
    let t = m.home ? myTown(w, m) : null; if (m.home && !t) m.home = null;
    if (!t && !m.para && !m.brood && (m.social > 0.45 || (m.age > m.matureAge && m.e >= m.thr * 0.9))) { const o = kinTown(w, m); if (o) { t = o; m.home = [o.x, o.y]; } }
    if (t) { m.hr = t.r; t.pop++; (t.kinds || (t.kinds = new Map())).set(m.sp, (t.kinds.get(m.sp) || 0) + 1); }
  }
  for (const t of towns) { let n = 0; t.sp = 0; if (t.kinds) for (const [sp, k] of t.kinds) if (k > n) { n = k; t.sp = sp; } t.kinds = null; }
  const lived = w.lived || (w.lived = new Set()); lived.clear();
  for (const t of towns) if (t.pop) { for (let k = 0; k < SPOTS.length; k++) { const i = spot(t, k); if (st[i] === 3) lived.add(i); } for (const i of townSlots(w, t)) if (st[i] === 1 && own[i] === t.ln) lived.add(i); if (!t.k) for (let k = 0; k < YARD.length; k++) { const i = yardCell(t, k); if (st[i] === 2 && own[i] === t.ln) lived.add(i); } }
}
export function ecoSave(w, enc) {
  const own = []; for (let i = 0; i < w.own.length; i++) if (w.own[i]) own.push(i, w.own[i]);
  const homes = []; for (const m of w.motes) if (m.home) homes.push([m.id, Math.round(m.home[0]), Math.round(m.home[1])]);
  return { soil: w.soilSeed, preset: w.soilTweak || null, own, homes, realms: w.realms || null, towns: (w.towns || []).map(t => [t.i, t.ln, t.r, Math.round(t.g * 1000) / 1000, t.cap, t.k]), eggs: w.eggs.map(e => ({ x: Math.round(e.x), y: Math.round(e.y), t: Math.round(e.t * 10) / 10, full: Math.round(e.full * 10) / 10, pa: e.pa, pb: e.pb, n: e.nest ? 1 : 0, m: enc(e.m) })) };
}
export function ecoLoad(w, d, dec) {
  w.eggs.length = 0; w.own.fill(0); w.towns = []; w.realms = (d && d.realms) || null;
  ecoSoil(w, d && d.soil ? d.soil : (w.nextId * 31 + 7), false); if (d && d.preset) tweakSoil(w, d.preset);
  if (!d) return;
  for (let k = 0; k < d.own.length; k += 2) w.own[d.own[k]] = d.own[k + 1];
  for (const [id, x, y] of d.homes) { const m = w.motes.find(m => m.id === id); if (m) m.home = [x, y]; }
  if (d.towns) for (const [i, ln, r, g, cap, k] of d.towns) ecoTown(w, i, ln, r, g, cap, k);
  else {                                             // a dish saved before towns: the healthiest nests become them
    const old = []; for (let i = 0; i < w.st.length; i++) if (w.st[i] === 3 && w.own[i]) old.push(i);
    for (const i of old.sort((a, b) => w.hp[b] - w.hp[a])) { const [x, y] = cellXY(i); if (canFound(w, x, y, w.own[i])) ecoTown(w, i, w.own[i]); }
  }
  for (const e of d.eggs) { const m = dec(e.m); if (!m) continue; const k = w.motes.lastIndexOf(m); if (k >= 0) w.motes.splice(k, 1); w.eggs.push({ x: e.x, y: e.y, t: e.t, full: e.full, pa: e.pa, pb: e.pb, nest: !!e.n, m }); }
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
