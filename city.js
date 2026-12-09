// Big towns. Sustained population, food and social cohesion support larger settlements. In any big town the crews
// take on jobs, do them, and worry when their part is going badly: they try harder, swap jobs, or walk out.
// Plugged into the engine through hooks.js. The size tables for cities live with the other town sizes in eco.js.
import { plug } from './hooks.js';
import { TOWN, CITY_R, townSlots, townNests, townYards, myTown, toward, homeward, sees } from './eco.js';
import { housesOn, townHouse, houseName, walkOut } from './houses.js';
import { tribe, nick } from './names.js';

let A = null;
export function cityInit(api) { A = api; }

export const CITY = {
  every: 2,                      // seconds between looks at the big towns
  eligible: 19,                  // residents before a colony can start dreaming
  sustain: 48,                   // seconds of sustained surplus before the nest can expand
  rest: 450,                     // after a dream starts or ends, the dish waits this long before another
  fade: 18, fadeAfter: 180,      // a city that stays this small for this long gives up
  reach: 430,                    // how far word of a boomtown travels
  full: 120,                      // residents at which a city stops taking newcomers in (births carry it further)
  jobsAt: 24, jobsEnd: 18,       // residents before a town hands out jobs, and when it stops bothering
  worried: 0.6, boil: 1.15,      // how much worry shows, and how much forces something to happen
  share: 0.065,                  // a crew needs this slice of a big town to run a job itself
  patience: 300,                 // seconds between a crew's big decisions
  walls: 150,                     // extra stone the dish may hold for each city
};
// the five jobs: what the town calls it, what a worker is seen doing, what worries them, and its sash colour
export const JOBS = {
  works: { name: 'Public Works', doing: 'Patching up the walls', worry: 'there are holes in the wall', color: '#e0a83e' },
  garden: { name: 'Garden Club', doing: 'Tending the town fields', worry: 'the town fields are bare', color: '#74c45c' },
  watch: { name: 'Neighborhood Watch', doing: 'Walking the beat', worry: 'trouble keeps getting in', color: '#d8554a' },
  grocery: { name: 'Grocery Run', doing: 'Bringing food to someone', worry: 'neighbors are going hungry', color: '#58a6e4' },
  daycare: { name: 'Daycare', doing: 'Minding the little ones', worry: 'the little ones need looking after', color: '#dc8cc6' },
};
const ORDER = ['works', 'garden', 'watch', 'grocery', 'daycare'];
const NAMES = ['Little {n}', '{n} Row', '{n} Flats', '{n} Alley', 'Lower {n}', '{n} Yards'];

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const cellXY = i => [(i % A.GN + 0.5) * A.CELL - A.R, (Math.floor(i / A.GN) + 0.5) * A.CELL - A.R];
const kindName = (w, sp) => { const s = w.species.get(sp); return s ? tribe(s.name).slice(4) : 'smallest crew'; };     // "Retired Leaf Runners crew"
const short = (w, sp) => { const s = w.species.get(sp); return s ? nick(s.name) : 'smallest crew'; };       // for captions
export const cityName = (w, t) => (t.city ? t.city.name : townHouse(w, t) ? houseName(townHouse(w, t)) : 'the town');
export const cityRank = t => (!t.city ? '' : t.r >= 190 ? 'Metropolis' : t.r >= 140 ? 'City' : 'Boomtown');
export const mood = v => (v >= CITY.worried ? 'worried' : v >= 0.3 ? 'uneasy' : v <= 0.05 ? 'proud' : 'content');
// a creature's town and, when it works its own crew's job there, how that crew feels about it
export function jobOf(w, m) {
  if (!m.job || !m.home) return null;
  const t = myTown(w, m), r = t && t.jobs && t.jobs.get(m.jobSp); if (!r) return null;
  return { t, rec: r, own: m.jobSp === m.sp && r.j === m.job, job: JOBS[m.job] };
}

const note = (w, t, text, title, v) => { if (w.noLog) return; A.log(w, text, 'house'); if (title) w.news = { t: w.t, x: t.x, y: t.y, title, text, v: Object.assign({ town: t.i }, v) }; };
const diary = (w, list, text, key) => { for (const m of list) if (m.fav) A.jAdd(w, m, 'world', text, key, 90); };

// ---------- dreams ----------
function dream(w, t, h) {
  const base = h.name.replace(/ [IVX]+$/, ''), n = Math.abs((t.i * 31 + (w.t | 0)) % NAMES.length);
  t.city = { name: NAMES[n].replace('{n}', base), since: w.t, low: 0, best: 1, top: 5 };
  t.big = true; w.counters.dreams = (w.counters.dreams || 0) + 1; w.dreamRest = w.t + CITY.rest;
  note(w, t, `${houseName(h)} has big plans. Their nest has enough food and hands to expand. They are calling it ${t.city.name}.`, 'BIG PLANS', { c: t.city.name, h: houseName(h) });
  diary(w, w.motes.filter(m => m.home && myTown(w, m) === t), `Its town set out to become ${t.city.name}.`, 'dream');
}
function endDream(w, t, text, title) {
  const c = t.city; t.city = null; t.cityEnded = w.t;
  note(w, t, text || `The big plans for ${c.name} are off. It is a town again.`, title || 'DREAM OVER', { c: c.name });
}
// how big this city may build without running its wall through somebody else's town; tiny neighbors get swallowed
function room(w, t) {
  let top = 5 + CITY_R.length - 1;
  while (top > 5 && (Math.hypot(t.x, t.y) + CITY_R[top - 5] > A.R - 12 ||
    (w.towns || []).some(o => o !== t && o.pop > 6 && Math.hypot(o.x - t.x, o.y - t.y) < CITY_R[top - 5] + o.r - 20))) top--;
  return top;
}
function swallow(w, t) {
  for (const o of (w.towns || []).slice()) {
    if (o === t || o.city || o.k || o.pop > 6 || Math.hypot(o.x - t.x, o.y - t.y) > t.r + 4) continue;
    for (const m of w.motes) if (m.home && myTown(w, m) === o) { m.home = [t.x, t.y]; m.hr = t.r; }
    for (const i of townNests(w, o)) if (w.hp[i] < 255) w.hp[i] = Math.min(w.hp[i], 12);
    for (const i of townSlots(w, o)) if (w.st[i] === 1 && w.own[i] === o.ln && w.hp[i] < 255) w.hp[i] = Math.min(w.hp[i], 8);
    w.towns.splice(w.towns.indexOf(o), 1);
    note(w, t, `${t.city.name} grew right over a little town next door. Everyone got a new address.`);
  }
}
// word gets around: the homeless and the people of tiny towns nearby pack up and move to the big place
function attract(w, t, h) {
  let arrivals = 0;
  for (const m of w.motes) {
    if (m.dead || m.para || m.brood || !m.homer || (w.steer && w.steer.id === m.id)) continue;
    const d2 = (m.x - t.x) ** 2 + (m.y - t.y) ** 2; if (d2 > CITY.reach * CITY.reach) continue;
    const old = m.home ? myTown(w, m) : null; if (old === t) continue;
    if (old && (old.pop > 7 || old.city || (townHouse(w, old) && townHouse(w, old).war))) continue;
    const appeal = t.prosperity - (old ? old.prosperity ?? 0.5 : 0.28);
    if (appeal * m.social < 0.09 + Math.sqrt(d2) / 1400 || !sees(w, m, t)) continue;
    m.home = [t.x, t.y]; m.hr = t.r; t.pop++; w.counters.movedIn = (w.counters.movedIn || 0) + 1;
    A.milestone(w, 'bigcity', `${m.name} moved to ${t.city.name}. Heard the rent was reasonable.`);
    if (m.fav) A.jAdd(w, m, 'world', `Moved to ${t.city.name}.`, 'moved', 90);
    if (++arrivals >= 2 || t.pop >= CITY.full) break;
  }
}

// ---------- jobs ----------
const FIT = {
  works: m => m.armor * 1.2 + m.r / 16 + (m.tool === 2 ? 0.5 : 0),
  garden: m => (1 - m.diet) * 0.9 + (m.tool >= 4 ? 0.6 : 0),
  watch: m => (m.tool >= 0 && m.tool <= 2 ? 0.9 : 0) + m.diet * 0.7 + m.r / 20,
  grocery: m => m.maxSp / 70 + m.senseR / 500 + (m.tool === 3 ? 0.6 : 0),
  daycare: m => m.social * 1.1 + (m.arms ? 0.2 : 0) + (9 - m.r) / 20,
};
function handOut(w, t, folk) {
  const jobs = t.jobs || (t.jobs = new Map()), kinds = new Map();
  for (const m of folk) { if (!kinds.has(m.sp)) kinds.set(m.sp, []); kinds.get(m.sp).push(m); }
  const need = Math.max(3, Math.round(folk.length * CITY.share));      // in a crowded city only a sizeable crew gets a job of its own
  for (const sp of [...jobs.keys()]) if (!kinds.has(sp) || kinds.get(sp).length < Math.max(2, need / 2)) jobs.delete(sp);
  const list = [...kinds].sort((a, b) => b[1].length - a[1].length);
  for (const [sp, l] of list) {
    if (jobs.has(sp) || l.length < need) continue;
    // the job with the fewest crews on it goes next; among those, the one this crew is built for
    const count = j => [...jobs.values()].reduce((n, r) => n + (r.j === j ? 1 : 0), 0), least = Math.min(...ORDER.map(count)), from = ORDER.filter(j => count(j) === least);
    let best = from[0], bs = -1e9; for (const j of from) { let s = 0; for (const m of l) s += FIT[j](m); if (s > bs) { bs = s; best = j; } }
    jobs.set(sp, { j: best, w: 0.15, cool: w.t + 90, said: 0 });
    if (t.city && l.length >= 6) note(w, t, `The ${kindName(w, sp)} took on ${JOBS[best].name} in ${cityName(w, t)}.`);
    diary(w, l, `Its crew took on ${JOBS[best].name} in ${cityName(w, t)}.`, 'job');
  }
  // jobs no crew has claimed are shared out among the biggest crew; strays from tiny crews pitch in there too
  const main = list.find(([sp]) => jobs.has(sp)); const taken = new Set([...jobs.values()].map(r => r.j)), spare = ORDER.filter(j => !taken.has(j));
  for (const m of folk) {
    const own = jobs.get(m.sp), lead = main && jobs.get(main[0]);
    let j = own ? own.j : lead ? lead.j : '', sp = own ? m.sp : main ? main[0] : 0;
    if (spare.length && sp && (!own || m.sp === main[0])) { const k = m.id % (spare.length + 1); if (k) j = spare[k - 1]; }
    m.job = j; m.jobSp = sp;
  }
}
function needs(w, t, folk, h) {
  const slots = townSlots(w, t), gaps = [];
  for (const i of slots) if ((w.st[i] === 0 && !(w.hill && i >= 22 * A.GN)) || (w.st[i] === 1 && w.own[i] === t.ln && w.hp[i] < 150)) gaps.push(i);
  const yards = townYards(t), mine = yards.filter(i => w.st[i] === 2 && w.own[i] === t.ln), fields = mine.length, green = mine.filter(i => w.hp[i] >= 120).length, want = t.r >= 140 ? 21 : t.r >= 100 ? 12 : 7;
  const bad = [], hungry = [], young = [];
  for (const o of w.motes) {
    if (o.dead) continue;
    const q = (o.x - t.x) ** 2 + (o.y - t.y) ** 2; if (q > (t.r + 34) ** 2) continue;
    if (!o.fav && (o.para || o.brood || (o.diet > 0.55 && (!h || o.hs !== h.id) && !(o.home && myTown(w, o) === t)) || (h && h.war && o.hs === h.war))) bad.push(o);
  }
  for (const m of folk) { if (m.e < m.cap * 0.38) hungry.push(m); if (m.age < m.matureAge) young.push(m); }
  const eggs = w.eggs.filter(e => e.nest && (e.x - t.x) ** 2 + (e.y - t.y) ** 2 < t.r * t.r);
  const littles = young.filter(m => m.e < m.cap * 0.5).length;
  // how badly each job is going, 0 fine to 1 dire. Some rough edges are normal in any town
  const stoneLeft = (w.walls || 0) < TOWN.walls + (w.nBig || 0) * TOWN.bigWalls + (w.nCity || 0) * CITY.walls;
  const need = {
    works: stoneLeft ? clamp((gaps.length / Math.max(1, slots.length) - 0.4) * 1.9, 0, 1) : 0.2,
    garden: clamp((0.9 - green / want) * 1.5 + Math.max(0, hungry.length / Math.max(1, folk.length) - 0.3), 0, 1),
    watch: clamp(bad.length / Math.max(4, folk.length * 0.2) - 0.1 + (h && h.war ? 0.5 : 0), 0, 1),
    grocery: clamp((hungry.length / Math.max(1, folk.length) - 0.16) * 2.6, 0, 1),
    daycare: clamp((littles + eggs.length * 0.25) / Math.max(4, folk.length * 0.22) - 0.15, 0, 1),
  };
  t.work = { gaps, yards, bad, hungry, young, eggs, need, want, fields };
}
// a worried crew has to do something about it in the end
function decide(w, t, sp, rec, folk, h) {
  const mine = folk.filter(m => m.sp === sp), kind = kindName(w, sp), place = cityName(w, t);
  rec.cool = w.t + CITY.patience;
  const wander = w.customs ? w.customs.wander : 0.5;
  const party = h ? mine.filter(m => m.hs === h.id) : [];
  if (h && !h.war && party.length >= 5 && mine.length < folk.length * 0.6 && A.rand() < 0.15 + wander * 0.35) {
    const child = walkOut(w, h, party);
    if (child) {
      t.jobs.delete(sp); w.counters.walkouts = (w.counters.walkouts || 0) + 1;
      for (const m of mine) { m.job = ''; m.jobSp = 0; }
      note(w, t, `The ${kind} had enough of ${JOBS[rec.j].name} in ${place} and walked out to start ${houseName(child)}.`, 'WALKOUT', { c: place, t: short(w, sp), h: houseName(child), ids: [child.id, h.id] });
      diary(w, party, `Walked out of ${place} with its crew.`, 'walkout'); return;
    }
  }
  const others = [...t.jobs].filter(([o, r]) => o !== sp && r.j !== rec.j && r.w < rec.w - 0.35).sort((a, b) => a[1].w - b[1].w);
  if (others.length && w.t - (w.swapAt || -999) > 100) {
    w.swapAt = w.t;
    const [o, r] = others[0], mineJob = rec.j; rec.j = r.j; r.j = mineJob; rec.w = 0.25; r.w = Math.max(r.w, 0.25); r.cool = w.t + CITY.patience;
    w.counters.swaps = (w.counters.swaps || 0) + 1;
    note(w, t, `Job swap in ${place}: the ${kind} moved to ${JOBS[rec.j].name} and the ${kindName(w, o)} took over ${JOBS[r.j].name}.`, 'JOB SWAP', { c: place, t: short(w, sp), j: JOBS[rec.j].name });
    diary(w, mine, `Its crew switched to ${JOBS[rec.j].name}.`, 'job'); return;
  }
  rec.w = 0.85; rec.cool = w.t + CITY.patience / 3;
}
// worry builds quickly while a crew's part is going badly and wears off slowly. Being small in a big crowd, or walled in, adds to it
function worry(w, t, span, folk, h) {
  const heads = new Map(); for (const m of folk) heads.set(m.sp, (heads.get(m.sp) || 0) + 1);
  for (const [sp, rec] of [...t.jobs]) {
    const small = t.city && t.jobs.size >= 3 && (heads.get(sp) || 0) < folk.length / t.jobs.size * 0.6 ? 0.12 : 0, cramped = t.city && t.city.top <= 5 && t.pop > 40 ? 0.1 : 0;
    const push = t.work.need[rec.j] + small + cramped - 0.34;
    rec.w = clamp(rec.w + push * span / (push > 0 ? 65 : 140), 0, 1.5);
    if (rec.w >= CITY.worried && w.t - rec.said > 400 && w.t - (w.fretAt || 0) > 90 && (t.city || folk.length >= 30)) {
      rec.said = w.fretAt = w.t; const kind = kindName(w, sp), who = folk.find(m => m.sp === sp);
      note(w, t, `The ${kind} is fretting over ${JOBS[rec.j].name} in ${cityName(w, t)}: ${JOBS[rec.j].worry}.`, 'FRETTING', { c: cityName(w, t), t: short(w, sp), j: JOBS[rec.j].name, x: JOBS[rec.j].worry, who: who ? who.id : 0 });
    }
    if (rec.w >= CITY.boil && w.t > rec.cool && (t.city || folk.length >= 30)) decide(w, t, sp, rec, folk, h);
  }
}

// ---------- the clockwork ----------
function residents(w) {
  const by = new Map();
  for (const m of w.motes) { if (m.dead || !m.home) continue; const t = myTown(w, m); if (!t) continue; let l = by.get(t); if (!l) by.set(t, l = []); l.push(m); }
  return by;
}
function survey(w, span) {
  const by = residents(w), busy = new Set();
  for (const t of w.towns || []) {
    const folk = by.get(t) || [], h = townHouse(w, t);
    if (t.k) continue;
    const food = folk.reduce((sum, m) => sum + clamp(m.e / m.cap, 0, 1), 0) / Math.max(1, folk.length);
    const cohesion = folk.reduce((sum, m) => sum + m.social, 0) / Math.max(1, folk.length);
    t.prosperity = food - Math.max(0, folk.length / Math.max(1, t.cap * 4) - 1) * 0.22;
    if (t.city) {
      t.city.top = room(w, t); swallow(w, t);
      if (h && !h.war && folk.length < CITY.full && t.prosperity > 0.52) attract(w, t, h);
      t.city.low = (folk.length < CITY.fade || t.prosperity < 0.32) && w.t - t.city.since > 120 ? t.city.low + span : 0;
      if (t.city.low > CITY.fadeAfter) endDream(w, t);
      else { const rank = t.r >= 190 ? 3 : t.r >= 140 ? 2 : 1; if (rank > t.city.best) { t.city.best = rank; note(w, t, rank === 3 ? `${t.city.name} is a full metropolis. Nobody has seen walls like it.` : `${t.city.name} is officially a city.`, rank === 3 ? 'METROPOLIS' : 'A CITY', { c: t.city.name, n: folk.length }); w.counters[rank === 3 ? 'metros' : 'cities'] = (w.counters[rank === 3 ? 'metros' : 'cities'] || 0) + 1; } }
    } else {
      const ready = h && !h.war && !h.trek && folk.length >= CITY.eligible &&
        t.prosperity >= 0.56 && cohesion >= 0.35 && room(w, t) > 5;
      t.surplus = ready ? (t.surplus || 0) + span : Math.max(0, (t.surplus || 0) - span * 2);
      const sustain = CITY.sustain * (1.5 - (w.customs?.dream ?? 0.5));
      if (t.surplus >= sustain && w.t - (t.cityEnded || -CITY.rest) >= CITY.rest) {
        t.surplus = 0;
        dream(w, t, h);
      }
    }
    const big = !!t.city || folk.length >= (t.jobs ? CITY.jobsEnd : CITY.jobsAt);
    if (!big) { if (t.jobs) { t.jobs = null; t.work = null; } continue; }
    handOut(w, t, folk); needs(w, t, folk, h); worry(w, t, span, folk, h);
    for (const m of folk) busy.add(m);
  }
  for (const m of w.motes) if (m.job && !busy.has(m)) { m.job = ''; m.jobSp = 0; }
  // remember the cities, so one that is wrecked or swallowed gets its goodbye
  const now = (w.towns || []).filter(t => t.city);
  for (const t of w.cities || []) if (t.city && !w.towns.includes(t) && !now.some(o => o.city.name === t.city.name)) endDream(w, t, `${t.city.name} is gone. Grass will have it by the weekend.`, 'CITY FALLS');
  w.cities = now; w.nCity = now.length;
}
const handy = (w, m) => m.age >= m.matureAge && !m.carry && !m.sick && !(w.steer && w.steer.id === m.id);
const worryOf = (t, m) => { const r = t.jobs && t.jobs.get(m.jobSp); return r ? r.w : 0; };
const did = (w, m) => { m.jobT = w.t; };
// the work itself: it happens when a worker is standing where the job is, and it costs them
function labor(w, dt) {
  const limit = TOWN.walls + (w.nBig || 0) * TOWN.bigWalls + (w.nCity || 0) * CITY.walls;
  for (const m of w.motes) {
    if (!m.job || m.dead || !handy(w, m) || m.e < m.cap * 0.5) continue;
    const t = m.home ? myTown(w, m) : null; if (!t || !t.work) continue;
    const keen = worryOf(t, m) >= CITY.worried ? 1.7 : 1, k = t.work;
    if ((m.jobWait || 0) > w.t) continue;
    if (m.job === 'works' && k.gaps.length) {
      const i = k.gaps[(m.id * 7) % k.gaps.length], [x, y] = cellXY(i); if ((x - m.x) ** 2 + (y - m.y) ** 2 > 1300) continue;
      if (w.st[i] === 1) { if (w.own[i] !== t.ln) continue; w.hp[i] = Math.min(250, w.hp[i] + 90); m.e -= 1.6; }
      else if (w.st[i] === 0 && !(w.hill && i >= 22 * A.GN) && (w.walls || 0) < limit && !w.motes.some(o => Math.abs(o.x - x) < A.CELL / 2 + o.r + 1 && Math.abs(o.y - y) < A.CELL / 2 + o.r + 1)) { w.st[i] = 1; w.hp[i] = 225; w.own[i] = t.ln; w.stCount++; w.walls = (w.walls || 0) + 1; w.counters.built++; m.e -= 3.2; for (const f of w.food) if (A.cidx(f.x, f.y) === i) f.dead = true; }
      else continue;
      m.jobWait = w.t + 5 / keen; did(w, m);
    } else if (m.job === 'garden' && m.e > m.cap * 0.62) {
      const i = gardenSpot(w, t, m); if (i < 0) continue; const [x, y] = cellXY(i); if ((x - m.x) ** 2 + (y - m.y) ** 2 > 900) continue;
      if (w.st[i] === 2) { w.hp[i] = Math.min(250, w.hp[i] + 90); m.e -= 2.2; } else { w.st[i] = 2; w.hp[i] = 220; w.own[i] = t.ln; w.stCount++; w.counters.built++; m.e -= 6; }
      m.jobWait = w.t + 7 / keen; did(w, m);
    } else if (m.job === 'grocery' && m.e > m.cap * 0.66) {
      for (const o of k.hungry) if (o !== m && !o.dead && (o.x - m.x) ** 2 + (o.y - m.y) ** 2 < (m.r + o.r + 14) ** 2 && sees(w, m, o)) { give(w, m, o, 14 * keen, 'delivered'); break; }
    } else if (m.job === 'daycare') {
      if (m.e > m.cap * 0.66) for (const o of k.young) if (o !== m && !o.dead && o.e < o.cap * 0.7 && (o.x - m.x) ** 2 + (o.y - m.y) ** 2 < (m.r + o.r + 14) ** 2 && sees(w, m, o)) { give(w, m, o, 9 * keen, 'minded'); break; }
      for (const e of k.eggs) if ((e.x - m.x) ** 2 + (e.y - m.y) ** 2 < 1600) { e.t -= 0.18 * dt * keen; did(w, m); break; }
    }
  }
}
function give(w, m, o, most, key) {
  const a = Math.min(most, m.e - m.cap * 0.58, o.cap * 0.75 - o.e); if (a <= 1) return;
  m.e -= a; o.e += a * 0.9; m.jobWait = w.t + 4; did(w, m); w.counters[key] = (w.counters[key] || 0) + 1;
  if (m.fav) A.jAdd(w, m, 'friend', key === 'minded' ? `Looked after ${o.name}.` : `Took groceries to ${o.name}.`, key, 240);
  if (o.fav) A.jAdd(w, o, 'friend', key === 'minded' ? `${m.name} looked after it.` : `${m.name} brought it food.`, key + 'd', 240);
}
const gardenSpot = (w, t, m) => {
  const k = t.work, n = k.yards.length; if (!n) return -1;
  for (let q = 0; q < n; q++) { const i = k.yards[(m.id * 5 + q) % n]; if (w.st[i] === 2 && w.own[i] === t.ln && w.hp[i] < 120) return i; if (w.st[i] === 0 && k.fields < k.want + 4) return i; }
  return -1;
};
function step(w, dt) {
  if (!housesOn(w)) return;
  w.tCity = (w.tCity || 0) + dt; if (w.tCity >= CITY.every) { const span = w.tCity; w.tCity = 0; survey(w, span); }
  w.tLabor = (w.tLabor || 0) + dt; if (w.tLabor >= 0.5) { labor(w, w.tLabor); w.tLabor = 0; }
}
// where the job pulls: gentle enough that hunger, danger and love still come first
function steer(w, m, ch, sh) {
  if (!m.job || !m.home) return;
  const t = myTown(w, m); if (!t || !t.work || !handy(w, m)) return;
  const fed = m.e / m.cap, k = t.work; if (fed < 0.45 || (w.t - (m.courtT === undefined ? -9 : m.courtT) < 1)) return;
  const far = (m.x - t.x) ** 2 + (m.y - t.y) ** 2; if (far > (t.r + 150) ** 2) return;
  const keen = worryOf(t, m) >= CITY.worried ? 1.45 : 1;
  const go = (x, y, kt, kr) => { if (far > (t.r + 6) ** 2) homeward(m, ch, sh, t, Math.sqrt(far), kt, kr); else toward(m, ch, sh, x, y, kt, kr); };
  if (m.job === 'watch') {
    let foe = null, fd = (t.r + 40) ** 2; for (const o of k.bad) { if (o.dead) continue; const d = (o.x - m.x) ** 2 + (o.y - m.y) ** 2; if (d < fd && sees(w, m, o)) { fd = d; foe = o; } }
    if (foe && ((m.tool >= 0 && m.tool <= 2) || m.diet > 0.45 || m.r >= foe.r * 0.9)) { toward(m, ch, sh, foe.x, foe.y, 1.5 * keen, 0.65 * keen); m.preyId = foe.id; m.fightId = foe.id; m.fightT = w.t; did(w, m); return; }
    return;
  }
  if (w.light < 0.25) return;
  if (m.job === 'works' && k.gaps.length) { const [x, y] = cellXY(k.gaps[(m.id * 7) % k.gaps.length]), s = 1 - 14 / (Math.hypot(x - t.x, y - t.y) || 1); go(t.x + (x - t.x) * s, t.y + (y - t.y) * s, 1 * keen, 0.3 * keen); }
  else if (m.job === 'garden') { const i = gardenSpot(w, t, m); if (i >= 0) { const [x, y] = cellXY(i); go(x, y, 0.85 * keen, 0.22 * keen); } }
  else if ((m.job === 'grocery' || m.job === 'daycare') && fed > 0.66) {
    const list = m.job === 'grocery' ? k.hungry : k.young; let o = null, bd = 1e12;
    for (const p of list) { if (p === m || p.dead || p.e > p.cap * 0.7) continue; const d = (p.x - m.x) ** 2 + (p.y - m.y) ** 2; if (d < bd && d < 32400 && sees(w, m, p)) { bd = d; o = p; } }
    if (o) toward(m, ch, sh, o.x, o.y, 1.1 * keen, 0.4 * keen);
    else if (m.job === 'daycare') { const e = k.eggs.length ? k.eggs[m.id % k.eggs.length] : null; go(e ? e.x : t.x, e ? e.y : t.y, 0.7, 0.15); }
  }
}

// ---------- saving ----------
function save(w, out) {
  const l = []; for (const t of w.towns || []) if (t.city || t.jobs) l.push([t.i, t.city ? [t.city.name, Math.round(t.city.since), Math.round(t.city.low), t.city.best, t.city.top] : 0, t.jobs ? [...t.jobs].map(([sp, r]) => [sp, r.j, Math.round(r.w * 100) / 100, Math.round(r.cool), Math.round(r.said)]) : 0]);
  out.cities = { l, rest: Math.round(w.dreamRest || 0) };
}
function load(w, d) {
  w.cities = []; w.nCity = 0; w.dreamRest = 0; w.tCity = 0; w.tLabor = 0;
  if (!d || !d.cities) return;
  w.dreamRest = d.cities.rest;
  for (const [i, c, jobs] of d.cities.l) {
    const t = (w.towns || []).find(t => t.i === i); if (!t) continue;
    if (c) { t.city = { name: c[0], since: c[1], low: c[2], best: c[3], top: c[4] }; w.cities.push(t); w.nCity++; }
    if (jobs) t.jobs = new Map(jobs.map(([sp, j, v, cool, said]) => [sp, { j, w: v, cool, said }]));
  }
}
plug({ step, steer, save, load });
