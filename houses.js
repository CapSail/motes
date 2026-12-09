// Houses: the households that form around towns. They take in friends, crowd each other, move in together or go to war,
// and when one gets big or restless part of it walks off to start a colony. Plugged into the engine through hooks.js.
import { plug } from './hooks.js';
import { TOWN, ecoTown, canFound, myTown, toward, homeward, sees, townNests } from './eco.js';

let A = null;
export function housesInit(api) { A = api; }

export const HOUSE = {
  every: 4,                 // seconds between looks at who is crowding whom
  near: 165,                // two towns crowd each other when the open ground between their walls is less than this
  table: 0.25, tableWarm: 0.45,    // how much of its surplus a well fed housemate puts on the table (more in warm dishes)
  fuse: 240,                // seconds of average-sized crowding before it comes to a head
  settle: 600,              // a house that has just formed, merged or split gets this long before the next upheaval
  war: 140,                 // longest a war lasts
  truce: 420,               // quiet after a war
  broke: 0.68,              // a side that is down to this share of its starting strength has had enough
  split: 28, splitWander: 16, splitMin: 5,     // a house this big (less in restless dishes) may split
  room: 220,                // a colony wants at least this far to the nearest town
  trek: 160,                // seconds a party has to find its new home
  lost: 120,                // a house with nowhere to live is forgotten after this
};
const BONDED = { 'Herd': 1, 'Hivemind': 1, 'Horde': 1, 'Pack hunter': 1 };      // who feels part of a house; loners, lurkers and pests never do
export const bonds = m => !m.para && !m.brood && !!BONDED[m.temper];
export const housesOn = w => !w.challenge && !w.realms;                           // challenges and Two Kingdoms have their own story

const pair = (a, b) => (a < b ? a + ':' + b : b + ':' + a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const last = name => { const p = String(name || '').split(' '); return p[p.length - 1] || 'Nobody'; };
export const houseName = h => h.name + ' Family';
export const houseOf = (w, m) => (w.houses && m.hs && w.houses.get(m.hs)) || null;
export const townHouse = (w, t) => (w.houses && w.lnHouse && w.houses.get(w.lnHouse.get(t.ln))) || null;

function state(w) { if (!w.houses) { w.houses = new Map(); w.lnHouse = new Map(); w.press = new Map(); w.truce = new Map(); w.tHouse = 0; } return w.houses; }
const stem = name => name.replace(/ [IVX]+$/, '');
function newName(w, base, self) {
  const taken = new Set([...w.houses.values()].filter(h => h !== self).map(h => h.name)); if (!taken.has(base)) return base;
  for (const n of ['II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX']) if (!taken.has(base + ' ' + n)) return base + ' ' + n;
  return base + ' ' + (w.t | 0);
}
function found(w, ln, base, from) {
  const h = { id: ln, name: newName(w, base), lns: [ln], born: w.t, war: 0, warEnd: 0, start: 0, trek: null, from: from || 0, joined: 0, wins: 0, quiet: 0, homeless: 0, pop: 0, towns: [] };
  w.houses.set(ln, h); w.lnHouse.set(ln, ln); return h;
}
// a new house takes its leader's surname, or their first name where that surname is already over a door
function named(w, people) {
  const used = new Set([...w.houses.values()].flatMap(h => stem(h.name).split('-')));
  for (const part of [m => last(m.name), m => String(m.name).split(' ')[0]]) for (const m of people) if (m && !used.has(part(m))) return part(m);
  return last(people[0] && people[0].name);
}
const note = (w, text, x, y, title, v) => { if (w.noLog) return; A.log(w, text, 'house'); if (title) w.news = { t: w.t, x, y, title, text, v }; };
const tell = (w, list, text, key) => { for (const m of list) if (m.fav) A.jAdd(w, m, 'world', text, key, 60); };
const membersOf = (w, h) => w.motes.filter(m => m.hs === h.id && !m.dead);

// ---------- who belongs where, redone about once a second ----------
function land(w) {
  if (!housesOn(w)) { if (w.houses) { w.houses = null; for (const m of w.motes) { m.hs = 0; m.foeHs = 0; } } w.spread = null; return; }
  state(w);
  const c = w.customs;
  w.spread = c ? { max: TOWN.max + Math.round(c.wander * 6), apart: TOWN.apart - c.wander * 18 } : null;
  for (const h of w.houses.values()) { h.pop = 0; h.towns = []; }
  for (const t of w.towns || []) {
    let h = townHouse(w, t);
    if (!h) { const who = w.motes.filter(m => m.ln === t.ln); h = found(w, t.ln, named(w, who.length ? who : [w.motes.find(m => myTown(w, m) === t) || w.eggs.map(e => e.m).find(m => m.ln === t.ln)])); }
    h.towns.push(t);
  }
  for (const h of w.houses.values()) if (h.trek && h.towns.length) h.trek = null;
  for (const m of w.motes) {
    let id = 0;
    if (bonds(m)) { const t = m.home ? myTown(w, m) : null, h = t ? townHouse(w, t) : null; id = h ? h.id : w.lnHouse.get(m.ln) || 0; }
    const h = id && w.houses.get(id);
    m.hs = h ? id : 0; m.foeHs = h ? h.war : 0; m.hl = h ? h.lns : null;
    if (h) h.pop++;
  }
  for (const h of [...w.houses.values()]) {
    if (h.towns.length || h.trek) { h.homeless = 0; continue; }
    if (!h.homeless) h.homeless = w.t;
    if (!h.pop || w.t - h.homeless > HOUSE.lost) dissolve(w, h);
  }
}
function dissolve(w, h) {
  if (h.war) endWar(w, w.houses.get(h.war), h);
  for (const ln of h.lns) if (w.lnHouse.get(ln) === h.id) w.lnHouse.delete(ln);
  for (const m of w.motes) if (m.hs === h.id) { m.hs = 0; m.foeHs = 0; }
  w.houses.delete(h.id);
}

// ---------- how two houses feel about each other ----------
export function feel(w, a, b) {
  const A_ = membersOf(w, a), B_ = membersOf(w, b);
  let liking = 0;
  for (const [mine, other] of [[A_, b.id], [B_, a.id]]) for (const m of mine) for (const [id, v] of m.fr) { const o = w.byId.get(id); if (o && o.hs === other) liking += v; }
  const diet = l => l.reduce((s, m) => s + m.diet, 0) / Math.max(1, l.length);
  const kinds = new Set(B_.map(m => m.sp)), shared = A_.filter(m => kinds.has(m.sp)).length / Math.max(1, A_.length);
  const warm = w.customs ? w.customs.warm : 0.5;
  return (warm - 0.5) * 1.9 + clamp(liking / Math.max(4, Math.min(A_.length, B_.length)), -1, 1) * 0.9
    + clamp((0.12 - Math.abs(diet(A_) - diet(B_))) * 2, -0.6, 0.2) + shared * 0.3 + (a.from === b.id || b.from === a.id ? 0.25 : 0);     // cousins go easier on each other
}

// ---------- moving in together ----------
const heart = (w, h) => h.towns.slice().sort((x, y) => (y.pop || 0) - (x.pop || 0))[0] || null;
const nearestTown = (list, x, y) => { let best = null, bd = 1e12; for (const t of list) { const d = (t.x - x) ** 2 + (t.y - y) ** 2; if (d < bd) { bd = d; best = t; } } return best; };
function abandon(w, t) {                                      // a town nobody is coming back to: it crumbles over the next little while
  for (const i of townNests(w, t)) if (w.hp[i] < 255) w.hp[i] = Math.min(w.hp[i], 14);
  const k = w.towns.indexOf(t); if (k >= 0) w.towns.splice(k, 1);
}
export function merge(w, a, b, host) {
  const [S, J] = (host ? host === a : a.pop >= b.pop) ? [a, b] : [b, a];
  const movers = membersOf(w, J), where = heart(w, J);
  const main = (where && nearestTown(S.towns, where.x, where.y)) || heart(w, S) || where;
  if (S.war === J.id) S.war = 0;
  if (J.war && J.war !== S.id) { const o = w.houses.get(J.war); if (o) o.war = 0; }
  for (const ln of J.lns) { if (!S.lns.includes(ln)) S.lns.push(ln); w.lnHouse.set(ln, S.id); }
  if (main) {
    main.big = true;
    const dreamer = main.city ? null : J.towns.find(t => t !== main && t.city && Math.hypot(t.x - main.x, t.y - main.y) <= 420);
    if (dreamer) { main.city = dreamer.city; dreamer.city = null; }       // the big plans move with the household
    for (const t of J.towns.slice()) {
      if (t === main || Math.hypot(t.x - main.x, t.y - main.y) > 420) { if (t !== main) S.towns.push(t); continue; }       // a far colony stays standing, under the same roof
      for (const e of w.eggs) if (e.nest && Math.hypot(e.x - t.x, e.y - t.y) < t.r) { e.x = main.x + (e.x - t.x) * 0.2; e.y = main.y + (e.y - t.y) * 0.2; e.k = 0; e.nest = false; e.age = 0; e.c = e.pa; }
      for (const m of w.motes) if (m.home && myTown(w, m) === t) { m.home = [main.x, main.y]; m.hr = main.r; }
      abandon(w, t);
    }
    for (const m of movers) if (m.homer) { m.home = [main.x, main.y]; m.hr = main.r; }
  }
  for (const m of w.motes) if (m.hs === J.id || m.hs === S.id) { m.hs = S.id; m.foeHs = S.war; m.hl = S.lns; }
  S.pop += J.pop; S.joined += 1 + J.joined; S.quiet = w.t + HOUSE.settle;
  if (!S.name.includes('-') && !J.name.includes('-') && stem(S.name) !== stem(J.name)) S.name = newName(w, stem(S.name) + '-' + stem(J.name), S);      // two names on the door, never more
  w.houses.delete(J.id);
  for (const k of [...w.press.keys()]) if (k.split(':').includes(String(J.id))) w.press.delete(k);
  w.counters.mergers = (w.counters.mergers || 0) + 1;
  tell(w, movers, `Its household joined ${houseName(S)}.`, 'merge');
  return S;
}

// ---------- war ----------
export function declare(w, a, b) {
  for (const [x, y] of [[a, b], [b, a]]) { x.war = y.id; x.warEnd = w.t + HOUSE.war; x.start = Math.max(1, x.pop); for (const m of w.motes) if (m.hs === x.id) m.foeHs = y.id; }
  w.counters.wars = (w.counters.wars || 0) + 1;
  const t = heart(w, a) || heart(w, b);
  note(w, `War: ${houseName(a)} and ${houseName(b)} are fighting over the same ground.`, t ? t.x : 0, t ? t.y : 0, 'WAR', { h: houseName(a), i: houseName(b), ids: [a.id, b.id] });
  tell(w, membersOf(w, a), `Went to war against ${houseName(b)}.`, 'war'); tell(w, membersOf(w, b), `Went to war against ${houseName(a)}.`, 'war');
}
function endWar(w, a, b) {
  for (const x of [a, b]) if (x) { x.war = 0; for (const m of w.motes) if (m.hs === x.id) m.foeHs = 0; }
  if (a && b) { w.truce.set(pair(a.id, b.id), w.t + HOUSE.truce); w.press.delete(pair(a.id, b.id)); }
}
function judge(w, a, b) {
  const sa = a.pop / a.start, sb = b.pop / b.start;
  if (w.t < a.warEnd && sa > HOUSE.broke && sb > HOUSE.broke && a.towns.length && b.towns.length) return;
  const aWins = !b.towns.length || (a.towns.length && (sa > sb || (sa === sb && a.pop >= b.pop)));
  const [win, lose] = aWins ? [a, b] : [b, a], t = heart(w, win), x = t ? t.x : 0, y = t ? t.y : 0;
  endWar(w, a, b);
  if (Math.min(sa, sb) > 0.9) { note(w, `${houseName(a)} and ${houseName(b)} glared at each other until everyone got bored. Truce.`, x, y); return; }
  win.wins++;
  const warm = w.customs ? w.customs.warm : 0.5;
  if (lose.pop && A.rand() < warm * 0.75) {
    const was = houseName(lose), name = houseName(win);
    merge(w, win, lose, win);
    note(w, `${was} gave up and moved in with ${name}. The winners are being very gracious about it.`, x, y, 'SURRENDER', { h: name, i: was, ids: [win.id] });
    return;
  }
  const gone = membersOf(w, lose), old = heart(w, lose);
  const to = pickSpot(w, lose.id, old);
  if (gone.length >= 3 && to) {
    for (const town of lose.towns.slice()) abandon(w, town);
    lose.towns = []; setOut(w, lose, gone, to, old);
    note(w, `${houseName(lose)} lost the ground to ${houseName(win)} and packed up to start over somewhere else.`, x, y, 'DRIVEN OUT', { h: houseName(win), i: houseName(lose), ids: [win.id, lose.id] });
  } else note(w, `${houseName(win)} saw off ${houseName(lose)}. The survivors are keeping their heads down.`, x, y, 'THE DUST SETTLES', { h: houseName(win), i: houseName(lose), ids: [win.id, lose.id] });
  tell(w, membersOf(w, win), `Won the war against ${houseName(lose)}.`, 'won'); tell(w, gone, `Lost the war against ${houseName(win)}.`, 'lost');
}

// ---------- splits and colonies ----------
function pickSpot(w, ln, from) {
  let best = null, bs = -1e9;
  for (let k = 0; k < 60; k++) {
    const a = A.rand() * 6.283, d = Math.sqrt(A.rand()) * A.R * 0.86, x = Math.cos(a) * d, y = Math.sin(a) * d, i = A.cidx(x, y);
    if (i < 0 || !A.inDish(x, y) || w.st[i] !== 0 || !canFound(w, x, y, ln)) continue;
    let near = 460; for (const t of w.towns || []) near = Math.min(near, Math.hypot(t.x - x, t.y - y));
    const far = from ? Math.hypot(from.x - x, from.y - y) : 400;
    if (near < HOUSE.room) continue;
    const s = near + w.nut[i] * 160 - Math.abs(far - 420) * 0.35;
    if (s > bs) { bs = s; best = [x, y]; }
  }
  return best;
}
function setOut(w, h, party, to, from) {
  h.trek = { x: to[0], y: to[1], until: w.t + HOUSE.trek, fx: from ? from.x : to[0], fy: from ? from.y : to[1], fr: from ? from.r : 0, fg: from ? from.g : 0 };
  for (const m of party) { m.home = null; m.hs = h.id; m.foeHs = 0; m.hl = h.lns; }
}
function faction(w, h, list) {                                // who would go: a whole family line if the house has several, else a crew, else some cousins
  const groups = key => { const g = new Map(); for (const m of list) { const k = key(m); if (!g.has(k)) g.set(k, []); g.get(k).push(m); } return [...g.entries()].filter(([, l]) => l.length >= HOUSE.splitMin && l.length <= list.length * 0.6); };
  let g = groups(m => m.ln).filter(([ln]) => ln !== h.id);
  if (g.length) { const [ln, l] = g[(A.rand() * g.length) | 0]; return { ln, list: l }; }
  g = groups(m => m.sp);
  if (g.length) return { ln: 0, list: g[(A.rand() * g.length) | 0][1] };
  const lead = list[(A.rand() * list.length) | 0], n = Math.max(HOUSE.splitMin, Math.round(list.length * (0.3 + A.rand() * 0.2)));
  return { ln: 0, list: list.slice().sort((p, q) => (p.x - lead.x) ** 2 + (p.y - lead.y) ** 2 - ((q.x - lead.x) ** 2 + (q.y - lead.y) ** 2)).slice(0, n) };
}
export function split(w, h) {
  const list = membersOf(w, h); if (list.length < HOUSE.splitMin * 2) return null;
  const f = faction(w, h, list); if (f.list.length < HOUSE.splitMin || list.length - f.list.length < HOUSE.splitMin) return null;
  return leave(w, h, f);
}
// a chosen party walks out (a crew fed up with its job in a big town, see city.js)
export function walkOut(w, h, party) { return party.length < HOUSE.splitMin ? null : leave(w, h, { ln: 0, list: party }); }
function leave(w, h, f) {
  const from = heart(w, h), ln = f.ln || w.nextId++, to = pickSpot(w, ln, from); if (!to) return null;
  if (f.ln) h.lns = h.lns.filter(x => x !== ln); else for (const m of f.list) m.ln = ln;
  const child = found(w, ln, named(w, f.list), h.id); child.quiet = h.quiet = w.t + HOUSE.settle; h.born = w.t;
  child.pop = f.list.length; h.pop -= child.pop; setOut(w, child, f.list, to, from);
  w.truce.set(pair(h.id, child.id), w.t + HOUSE.truce * 1.5);
  w.counters.splits = (w.counters.splits || 0) + 1;
  note(w, `${child.pop} of ${houseName(h)} struck out on their own. Say hello to ${houseName(child)}.`, from ? from.x : 0, from ? from.y : 0, 'A PARTING OF WAYS', { h: houseName(child), i: houseName(h), n: child.pop, ids: [child.id, h.id] });
  tell(w, f.list, `Left ${houseName(h)} to help start ${houseName(child)}.`, 'split');
  return child;
}
function settleDown(w, h) {
  const k = h.trek, list = membersOf(w, h);
  if (list.length < 2) { h.trek = null; return; }
  const there = list.filter(m => (m.x - k.x) ** 2 + (m.y - k.y) ** 2 < 8100), late = w.t > k.until;
  if (there.length < Math.min(3, list.length) && !late) return;
  let spot = [k.x, k.y];
  if (late && there.length < 2) { const l = list[0]; spot = [l.x, l.y]; }
  const tries = [spot, [spot[0] + 28, spot[1]], [spot[0] - 28, spot[1]], [spot[0], spot[1] + 28], [spot[0], spot[1] - 28]];
  for (const [x, y] of tries) {
    const i = A.cidx(x, y); if (i < 0 || w.st[i] !== 0 || !canFound(w, x, y, h.id)) continue;
    const t = ecoTown(w, i, h.id); w.st[i] = 3; w.hp[i] = 255; w.own[i] = h.id; w.stCount++; w.nNest = (w.nNest || 0) + 1;
    h.trek = null; h.towns = [t]; h.born = w.t;
    for (const m of list) if (m.homer) { m.home = [t.x, t.y]; m.hr = t.r; }
    note(w, `${houseName(h)} put down roots: a new colony.`, t.x, t.y, 'NEW GROUND', { h: houseName(h), ids: [h.id] });
    return;
  }
  if (late) h.trek = null;
}

// ---------- the clockwork ----------
function supper(w) {                                           // at home, the well fed put something on the table for the hungry
  const share = HOUSE.table + (w.customs ? w.customs.warm : 0.5) * HOUSE.tableWarm, tables = new Map();
  for (const m of w.motes) {
    if (!m.hs || !m.home) continue; const f = m.e / m.cap; if (f > 0.38 && f < 0.72) continue;
    if ((m.x - m.home[0]) ** 2 + (m.y - m.home[1]) ** 2 > ((m.hr || TOWN.r) + 30) ** 2) continue;
    const key = m.home[0] + ',' + m.home[1] + ',' + m.hs; let t = tables.get(key); if (!t) tables.set(key, t = [[], []]); t[f < 0.38 ? 1 : 0].push(m);
  }
  for (const [rich, poor] of tables.values()) {
    if (!rich.length || !poor.length) continue;
    let pot = 0; for (const m of rich) { const a = (m.e - m.cap * 0.65) * share; m.e -= a; pot += a; }
    for (const m of poor) { const a = Math.min(pot / poor.length * 0.92, m.cap * 0.6 - m.e); if (a > 0) { m.e += a; w.counters.supper = (w.counters.supper || 0) + a; if (m.fav) A.jAdd(w, m, 'friend', 'Was fed at the family table.', 'supper', 600); } }
    if (rich[0] && poor[0]) A.milestone(w, 'supper', `${rich[0].name} put food on the family table, and ${poor[0].name} ate.`);
  }
}
function takeIn(w) {                                          // a homeless friend gets offered a place to sleep; warm dishes take in strangers too
  const warm = w.customs ? w.customs.warm : 0.5, open = Math.max(0, warm - 0.55) * 0.35;
  const join = (m, h, t) => { m.home = [t.x, t.y]; m.hr = t.r; m.hs = h.id; m.hl = h.lns; h.pop++; w.counters.takenIn = (w.counters.takenIn || 0) + 1; };
  for (const m of w.motes) {
    if (m.home || m.hs || !m.homer || !bonds(m)) continue;
    if (open && A.rand() < open) { const t = nearestTown(w.towns || [], m.x, m.y), h = t && townHouse(w, t); if (h && !h.war && Math.hypot(t.x - m.x, t.y - m.y) < t.r + 80 && sees(w, m, t)) { join(m, h, t); if (m.fav) A.jAdd(w, m, 'friend', `${houseName(h)} took it in off the doorstep.`, 'moved', 90); continue; } }
    for (const [id, v] of m.fr) {
      if (v < 0.45) continue; const o = w.byId.get(id); if (!o || !o.hs || !o.home) continue;
      const h = w.houses.get(o.hs), t = myTown(w, o); if (!h || h.war || !t || A.rand() > 0.08 + warm * 0.3) continue;
      join(m, h, t);
      A.milestone(w, 'takein', `${m.name} moved in with ${o.name}. ${houseName(h)} has room.`);
      if (m.fav) A.jAdd(w, m, 'friend', `Moved in with ${houseName(h)} on ${o.name}'s say-so.`, 'moved', 90);
      break;
    }
  }
}
function step(w, dt) {
  if (!housesOn(w)) return;
  state(w);
  w.tHouse += dt; if (w.tHouse < HOUSE.every) return;
  const span = w.tHouse; w.tHouse = 0;
  takeIn(w); supper(w);
  for (const h of [...w.houses.values()]) {
    if (!w.houses.has(h.id)) continue;
    if (h.trek) settleDown(w, h);
    if (h.war) { const o = w.houses.get(h.war); if (!o) h.war = 0; else if (h.id < o.id) judge(w, h, o); }
  }
  const live = [...w.houses.values()].filter(h => h.towns.length && !h.trek && h.pop >= 2);
  for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
    const a = live[i], b = live[j]; if (!w.houses.has(a.id)) break; if (!w.houses.has(b.id)) continue;
    const key = pair(a.id, b.id);
    if (a.war || b.war || a.quiet > w.t || b.quiet > w.t || (w.truce.get(key) || 0) > w.t) continue;
    let close = false; for (const p of a.towns) for (const q of b.towns) if (Math.hypot(p.x - q.x, p.y - q.y) - p.r - q.r < HOUSE.near) close = true;
    const had = w.press.get(key) || 0;
    if (!close) { if (had) { const v = had * 0.9; if (v < 0.05) w.press.delete(key); else w.press.set(key, v); } continue; }
    const now = had + (span / HOUSE.fuse) * (0.5 + Math.min(1.5, (a.pop + b.pop) / 36));
    if (now < 1) { w.press.set(key, now); continue; }
    w.press.delete(key);
    if (feel(w, a, b) + (A.rand() - 0.5) * 0.7 > 0) {
      const one = houseName(a), two = houseName(b), S = merge(w, a, b), t = heart(w, S);
      note(w, `${one} and ${two} moved in together. Meet ${houseName(S)}: one town, a lot more names on the door.`, t ? t.x : 0, t ? t.y : 0, 'UNDER ONE ROOF', { h: one, i: two, ids: [S.id] });
    } else if (a.pop >= 3 && b.pop >= 3) declare(w, a, b);
    else w.truce.set(key, w.t + HOUSE.truce / 2);
  }
  const wander = w.customs ? w.customs.wander : 0.5, big = HOUSE.split - wander * HOUSE.splitWander;
  for (const h of [...w.houses.values()]) {
    if (h.trek || h.war || h.pop < big || h.quiet > w.t || w.t - h.born < 240) continue;
    if (A.rand() < span * (0.00025 + wander * wander * 0.0045) * Math.min(3, (h.pop / big) ** 2)) split(w, h);
  }
  if (w.truce.size > 200) for (const [k, v] of w.truce) if (v < w.t) w.truce.delete(k);
}

// ---------- instincts ----------
const war = { m: null, foe: null, d: 0 };
function look(w, m) { war.m = m; war.foe = null; war.d = 1e12; }
function see(w, m, o, d2) { if (m.foeHs && o.hs === m.foeHs && d2 < war.d && !o.fav) { war.d = d2; war.foe = o; } }
function steer(w, m, ch, sh) {
  if (!m.hs || !w.houses) return;
  const h = w.houses.get(m.hs); if (!h) return;
  const fed = m.e / m.cap;
  if (h.trek) {                                              // on the road: out through the old gate, then straight for the new ground
    const k = h.trek, d = Math.hypot(k.x - m.x, k.y - m.y);
    if (fed < 0.3 || d < 45) return;
    if (k.fr && Math.hypot(m.x - k.fx, m.y - k.fy) < k.fr + 4) { const side = Math.cos(Math.atan2(k.y - k.fy, k.x - k.fx) - k.fg) >= 0 ? 0 : Math.PI; toward(m, ch, sh, k.fx + Math.cos(k.fg + side) * (k.fr + 40), k.fy + Math.sin(k.fg + side) * (k.fr + 40), 1.9, 0.8); }
    else toward(m, ch, sh, k.x, k.y, 1.8, 0.8);
    return;
  }
  if (!h.war || m.age < m.matureAge || fed < 0.4 || m.carry) return;
  const foe = war.m === m ? war.foe : null;
  if (foe && !foe.dead && sees(w, m, foe)) { toward(m, ch, sh, foe.x, foe.y, 1.9, 0.75); m.preyId = foe.id; m.fightId = foe.id; m.fightT = w.t; return; }
  if (m.id % 5 > 2 || fed < 0.55 || w.light < 0.3) return;        // two in five stay behind to mind the nests
  const o = w.houses.get(h.war), t = o && nearestTown(o.towns, m.x, m.y); if (!t) return;
  const d = Math.hypot(t.x - m.x, t.y - m.y); if (d > 24) homeward(m, ch, sh, t, d, 1.3, 0.6);
}
const kin = (m, o) => (!m.hs || !o.hs ? undefined : m.hs === o.hs ? true : m.foeHs === o.hs ? false : undefined);
const pairUp = (m, o) => (!m.hs || !o.hs ? undefined : m.foeHs === o.hs ? false : m.hs === o.hs && m.para === o.para && m.brood === o.brood && Math.abs(m.diet - o.diet) < 0.28 && Math.abs(m.r - o.r) < 4 ? true : undefined);
function homeFor(w, m) {
  if (!m.hs || !w.houses) return undefined;
  const h = w.houses.get(m.hs); if (!h) return undefined;
  if (h.trek) return false;
  return nearestTown(h.towns.filter(t => w.towns.includes(t)), m.x, m.y) || undefined;
}
const raid = (w, m, ln) => (m.foeHs && w.lnHouse && w.lnHouse.get(ln) === m.foeHs ? true : undefined);
const friendly = (m, ln) => (m.hs && m.hl && m.hl.includes(ln) ? true : undefined);        // never wreck what your own house owns

// ---------- saving ----------
function save(w, out) {
  out.customs = w.customs || null;
  if (!w.houses) return;
  out.houses = { list: [...w.houses.values()].map(h => [h.id, h.name, h.lns, Math.round(h.born), h.war, Math.round(h.warEnd), h.start, h.trek, h.from, h.joined, h.wins, Math.round(h.quiet)]), press: [...w.press].map(([k, v]) => [k, Math.round(v * 100) / 100]), truce: [...w.truce].filter(([, v]) => v > w.t).map(([k, v]) => [k, Math.round(v)]) };
}
function load(w, d) {
  w.houses = null; w.news = null;
  if (!d || !d.houses || !housesOn(w)) return;
  state(w);
  for (const [id, name, lns, born, warId, warEnd, start, trek, from, joined, wins, quiet] of d.houses.list) {
    w.houses.set(id, { id, name, lns, born, war: warId, warEnd, start, trek, from, joined, wins, quiet: quiet || 0, homeless: 0, pop: 0, towns: [] });
    for (const ln of lns) w.lnHouse.set(ln, id);
  }
  w.press = new Map(d.houses.press); w.truce = new Map(d.houses.truce);
}

export const HOUSES = plug({ step, land, look, see, steer, kin, pair: pairUp, homeFor, raid, friendly, save, load });
