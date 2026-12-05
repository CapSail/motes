// What the director can film. Each finder looks at the dish and offers scenes: who is in it, how exciting it is,
// and (for anything still unfolding) a `watch` that reports how it turns out while the camera is still there.
//
// A scene: { kind, group, score, key, say, a, b, vars, tone, zoom, arrow, urgent, live, end, watch }
//   a, b     the two things on screen (a creature, an egg, a town, or any {x, y})
//   urgent   time all but stops while the camera flies over, so the moment is still there on arrival
//   live     it is still happening: hold on it until `watch` gives an ending
// watch(w, scene) returns nothing, or { say, vars, ... } with beat: true (new line, carry on) or done: true (the ending).
import { swimOf, SWIMMER } from './water.js';
import { nick, kindOf } from './names.js';
import { houseName } from './houses.js';
import { JOBS, CITY, cityName, jobOf } from './city.js';

export const TONE = { gold: '#ffd35a', danger: '#ff6a55', love: '#ff8fc4', friend: '#63e39a', sick: '#c3d64a', egg: '#f6ecd2', calm: '#9fc7ff', war: '#ff8a3d' };
const first = m => String(m.name).split(' ')[0];
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const HOW = { eaten: 'was eaten', starved: 'starved', 'old age': 'died of old age', toxin: 'was poisoned', plague: 'died of the plague', heat: 'overheated', cold: 'froze', smitten: 'was struck down', meteor: 'met a meteor' };
const alive = (w, m) => !!m && !m.dead && w.byId.get(m.id) === m;
const eggThere = (w, e) => w.eggs.includes(e);
const hatchedFrom = (w, e) => w.byId.get(e.m.id) === e.m && !e.m.dead;
const names = (a, b) => ({ a: first(a), b: first(b) === first(a) ? b.name : first(b) });

export const deathOf = (w, m) => {
  const g = m.why === 'eaten' && m.killer ? w.byId.get(m.killer) : null;
  return { done: true, say: g ? 'devoured' : 'died', vars: { a: first(m), x: HOW[m.why] || 'is gone', g: g ? first(g) : '' }, tone: 'calm', ghost: m, burst: m, g };
};
const ended = (say, vars, more) => Object.assign({ done: true, say, vars }, more);

// ---------- the director's memory: the things that are only visible as they happen ----------
export function observer() {
  let prev = [], nextSp = 0, towns = null, logT = -1, bright = null, last = null;
  const mem = { kills: [], tribes: [], founded: [], weather: null, sky: null };
  mem.reset = w => { prev = w.motes.slice(); nextSp = w.nextSp; towns = new Set((w.towns || []).map(t => t.i)); logT = w.t; bright = w.light >= 0.5; last = w; mem.kills.length = mem.tribes.length = mem.founded.length = 0; mem.weather = mem.sky = null; };
  mem.tick = (w, now) => {
    if (w !== last || w.t < logT) mem.reset(w);
    for (const m of prev) if (m.dead && m.why === 'eaten' && m.killer) { const k = w.byId.get(m.killer); if (k && !k.dead) mem.kills.push({ v: m, k, at: now }); }
    prev = w.motes.slice();
    while (mem.kills.length && now - mem.kills[0].at > 1500) mem.kills.shift();
    for (; nextSp < w.nextSp; nextSp++) mem.tribes.push({ id: nextSp, t: w.t });
    while (mem.tribes.length && w.t - mem.tribes[0].t > 60) mem.tribes.shift();
    for (const t of w.towns || []) if (!towns.has(t.i)) { towns.add(t.i); if (!t.k) mem.founded.push({ town: t, t: w.t }); }
    while (mem.founded.length && w.t - mem.founded[0].t > 25) mem.founded.shift();
    for (let i = w.log.length - 1; i >= 0 && w.log[i].t > logT; i--) if (w.log[i].kind === 'event') {
      const s = w.log[i].text, k = /ice age/i.test(s) ? 'iceage' : /cold snap/i.test(s) ? 'cold' : /heatwave/i.test(s) ? 'hot' : /drought/i.test(s) ? 'drought' : /bloom/i.test(s) ? 'bloom' : /plague has started/i.test(s) ? 'plague' : /toxic spill/i.test(s) ? 'spill' : /meteor/i.test(s) ? 'meteor' : null;
      if (k) { mem.weather = { k, t: w.t }; break; }
    }
    logT = w.t;
    const b = w.light >= 0.5; if (b !== bright) { bright = b; mem.sky = { k: b ? 'dawn' : 'night', t: w.t }; }
  };
  return mem;
}

// ---------- watchers ----------
function watchChase(w, s) {
  const a = s.a, b = s.b;
  if (b.dead) {
    if (b.why !== 'eaten') return deathOf(w, b);
    if (b.killer === a.id) return ended('caught', names(a, b), { ghost: b, burst: b, tone: 'danger' });
    const g = w.byId.get(b.killer);
    return g ? ended('swooped', { a: first(a), b: first(b), g: first(g) }, { ghost: b, burst: b, g }) : deathOf(w, b);
  }
  if (a.dead) return deathOf(w, a);
  const on = a.preyId === b.id || (a.fightId === b.id && w.t - a.fightT < 1.5), d = gap(a, b);
  if (on || s.lost === undefined) s.lost = w.t;
  if (d > 270 || w.t - s.lost > 2.6) return ended(d > 90 ? 'escaped' : 'gaveup', names(a, b), { tone: 'calm' });
  s.extra = w.motes.filter(m => m !== a && m !== b && m.preyId === b.id && gap(m, b) < 170).slice(0, 8);
  if (s.lurking && !a.lurk && on) { s.lurking = false; return { beat: true, say: 'sprung', vars: names(a, b) }; }
  if (a.actK === 2 && w.t - a.actT < 0.2 && Math.hypot(a.actX - b.x, a.actY - b.y) < 22) { if (!s.bit) { s.bit = true; return { beat: true, say: 'bite', vars: names(a, b), burst: b }; } }
  else if (!s.closed && !s.lurking && d - a.r - b.r < 16) { s.closed = true; return { beat: true, say: 'close', vars: names(a, b) }; }
}
function watchRaid(w, s) {
  const a = s.a, e = s.b;
  if (!eggThere(w, e)) {
    if (hatchedFrom(w, e)) return ended('beat', { a: first(a) }, { b: e.m, tone: 'egg', burst: e.m });
    if (!a.dead && w.t - (a.fed || -99) < 1.5) return ended('snatched', { a: first(a) }, { burst: e, tone: 'danger', gone: 'b' });
    return ended('lostegg', {}, { burst: e, gone: 'b' });
  }
  if (a.dead) return deathOf(w, a);
  let g = null; for (const id of [e.pa, e.pb]) { const p = w.byId.get(id); if (p && !p.dead && p.foeId === a.id && w.t - p.foeT < 1.2) g = p; }
  if (g && !s.guard) { s.guard = g; s.extra = [g]; return { beat: true, say: 'guard', vars: { a: first(a), g: first(g) }, g }; }
  if (gap(a, e) < 120 || s.far === undefined) s.far = w.t;
  if (w.t - s.far > 2) return s.guard && !s.guard.dead ? ended('chased', { a: first(a), g: first(s.guard) }, { g: s.guard, tone: 'friend' }) : ended('passed', { a: first(a) }, { tone: 'calm' });
}
function watchHatch(w, s) {
  const e = s.a;
  if (eggThere(w, e)) return;
  if (hatchedFrom(w, e)) return ended('hatched', { a: first(e.m), n: e.m.gen }, { a: e.m, burst: e.m, tone: 'egg', tags: true });
  return ended('lostegg', {}, { burst: e, tone: 'danger', gone: 'a' });
}
function watchCarry(w, s) {
  const a = s.a, e = s.egg;
  if (!eggThere(w, e)) return hatchedFrom(w, e) ? ended('roadbirth', { b: first(e.m) }, { b: e.m, burst: e.m }) : ended('lostegg', {}, { burst: a });
  if (e.nest) return ended('nested', { a: first(a) }, { b: e, burst: e, tone: 'friend' });
  if (a.dead) return deathOf(w, a);
}
function watchCourt(w, s) {
  const a = s.a, b = s.b;
  const e = w.eggs.find(e => ((e.pa === a.id && e.pb === b.id) || (e.pa === b.id && e.pb === a.id)) && e.age <= w.t - s.t0 + 0.6);
  if (e) { s.extra = [e]; return ended('gotegg', names(a, b), { burst: e, tone: 'love' }); }
  if (a.dead) return deathOf(w, a);
  if (b.dead) return deathOf(w, b);
  const seen = Math.max(a.courtT === undefined ? -9 : a.courtT, b.courtT === undefined ? -9 : b.courtT);
  if (w.t - seen > 2.5 && gap(a, b) > a.r + b.r + 30) return ended('nodate', names(a, b), { tone: 'calm' });
}
function watchLeech(w, s) {
  const h = s.a, p = s.b;
  if (h.dead) return deathOf(w, h);
  if (!p.dead && p.latch === h.id) return;
  if (p.dead) { const g = p.why === 'eaten' && w.byId.get(p.killer); return g ? ended('eatenoff', { b: first(p), g: first(g) }, { g, ghost: p, burst: p, tone: 'friend' }) : deathOf(w, p); }
  const g = w.motes.find(m => m.groomH === h.id && m.groomT !== undefined && w.t - m.groomT < 2);
  return g ? ended('pulled', { b: first(p), g: first(g) }, { g, burst: h, tone: 'friend' }) : ended('shaken', names(h, p), { tone: 'friend' });
}
function watchHungry(w, s) {
  const a = s.a;
  if (a.dead) return a.why === 'starved' ? ended('toolate', { a: first(a) }, { ghost: a, burst: a, tone: 'calm' }) : deathOf(w, a);
  if (a.e > a.cap * 0.3) return ended('saved', { a: first(a) }, { burst: a, tone: 'friend' });
}
function watchWall(w, s) {
  const a = s.a;
  if (w.st[s.cell] !== 1) return ended('breached', { a: first(a) }, { burst: s.b, tone: 'danger', gone: 'b' });
  if (a.dead) return deathOf(w, a);
  if (a.actK === 2 && Math.hypot(a.actX - s.b.x, a.actY - s.b.y) < 24) s.lost = a.actT; else if (s.lost === undefined) s.lost = w.t;
  if (w.t - s.lost > 3.5) return ended('held', { a: first(a) }, { tone: 'calm' });
}
// two creatures doing something together: leave quietly once they drift apart
function watchPair(w, s) {
  if (s.a.dead) return deathOf(w, s.a);
  if (s.b.dead) return deathOf(w, s.b);
  if (gap(s.a, s.b) < (s.reach || 90) || s.far === undefined) s.far = w.t;
  if (w.t - s.far > 2) return { done: true, over: true };
}
function watchTrek(w, s) {
  const h = s.house;
  if (!w.houses || !w.houses.has(h.id)) return ended('scattered', { h: houseName(h) }, { tone: 'calm' });
  if (!h.trek && h.towns.length) return ended('settled', { h: houseName(h) }, { a: h.towns[0], b: null, burst: h.towns[0], tone: 'friend', town: true });
  s.extra = w.motes.filter(m => m.hs === h.id && m !== s.a).slice(0, 14);
  if (s.a.dead) { const m = w.motes.find(m => m.hs === h.id); if (m) s.a = m; }
}

// ---------- the finders ----------
export function findScenes({ w, S, isMonarch, mem, now, screen }) {
  const out = [], add = (score, kind, key, s) => out.push(Object.assign({ score: score + Math.random() * 14, kind, group: kind, key, say: kind, zoom: 2.5, tone: 'gold', end: s.live ? 13 : 7, vars: {} }, s));
  const byId = w.byId, get = id => { const m = byId.get(id); return m && !m.dead ? m : null; };
  const nickOf = m => { const sp = w.species.get(m.sp); return sp ? nick(sp.name) : 'strangers'; };
  const houseOfId = id => (w.houses ? w.houses.get(id) : null);
  const hunted = new Set(), top = {};
  const best = (k, v, m) => { if (!top[k] || v > top[k].v) top[k] = { v, m }; };
  // sorted once per search, so nobody has to be compared with the whole dish (that is what would stutter on a phone)
  const cells = new Map(), houses = new Map(), ill = [];
  const cell = (x, y) => (Math.floor(x / 80) + 64) * 128 + Math.floor(y / 80) + 64;
  for (const m of w.motes) {
    if (m.dead) continue;
    const k = cell(m.x, m.y); let c = cells.get(k); if (!c) cells.set(k, c = []); c.push(m);
    if (m.hs) { let h = houses.get(m.hs); if (!h) houses.set(m.hs, h = []); h.push(m); }
    if (m.sick > 0) ill.push(m);
  }
  const nearby = (m, ok) => { for (let dx = -80; dx <= 80; dx += 80) for (let dy = -80; dy <= 80; dy += 80) { const c = cells.get(cell(m.x + dx, m.y + dy)); if (c) for (const o of c) if (o !== m && ok(o)) return o; } return null; };      // good to 80 units
  const folkOf = id => houses.get(id) || [];

  for (const m of w.motes) {
    if (m.dead) continue;
    const star = m.fav ? 12 : 0, acted = w.t - m.actT;
    best('elder', m.age, m); best('kids', m.kids, m); best('kills', m.kills, m); best('big', m.r, m); best('gen', m.gen, m);
    // a hunt in progress
    const p = m.preyId && !m.para && !m.brood ? get(m.preyId) : null;
    if (p && !hunted.has(p.id)) {
      const d = gap(m, p);
      if (d < 190 && (m.diet > 0.45 || m.fightId === p.id)) {
        hunted.add(p.id);
        const hm = houseOfId(m.hs), hp = houseOfId(p.hs), atWar = hm && hp && m.foeHs === p.hs;
        const kind = atWar ? 'warfight' : m.lurk ? 'ambush' : m.temper === 'Horde' && m.packN >= 3 ? 'horde' : m.temper === 'Pack hunter' && m.packN >= 2 ? 'pack' : 'chase';
        const bonus = { warfight: 16, ambush: 6, horde: 4, pack: 12, chase: 0 }[kind];
        add(62 + bonus + (d < 80 ? 10 : 0) + (m.maxSp > p.maxSp + 4 ? 7 : 0) + star + (p.fav ? 10 : 0), kind, 'h' + p.id, { group: atWar ? 'war' : 'hunt', a: m, b: p, vars: Object.assign(names(m, p), atWar ? { h: houseName(hm), i: houseName(hp) } : {}, kind === 'horde' ? { t: nickOf(m) } : {}), tone: atWar ? 'war' : 'danger', zoom: 2.5, arrow: true, urgent: true, live: true, lurking: !!m.lurk, watch: watchChase });
      }
    } else if (m.lurk && !m.preyId) add(40 + star, 'lurk', 'l' + m.id, { group: 'hunt', a: m, vars: { a: first(m) }, tone: 'danger' });
    // a friend at work on a parasite (just happened: the flight there nearly stops time)
    if (m.groomT !== undefined && w.t - m.groomT < 1.2) { const h = get(m.groomH); if (h) add(78 + star, 'groom', 'q' + m.id + ':' + h.id, { group: 'friend', a: m, b: h, vars: names(m, h), say: m.groomAte ? 'groomeat' : 'groom', tone: 'friend', zoom: 2.8, urgent: true, burst: h, slow: 2.5 }); }
    // an egg within a thief's reach
    if (w.eggs.length && (m.brood ? m.e < m.cap * 0.75 : m.meatEff > 0.45 && m.e < m.cap * 0.28)) {
      let e = null, ed = 100; for (const q of w.eggs) { if (q.m.sp === m.sp || q.c === m.id || S.relOf(m, q.m) > 0) continue; const d = gap(q, m); if (d < ed) { ed = d; e = q; } }
      if (e) add(76 + star + (m.brood ? 8 : 0) + (ed < 40 ? 8 : 0), 'raid', 't' + m.id, { group: 'egg', a: m, b: e, vars: { a: first(m) }, tone: 'danger', zoom: 2.7, arrow: true, urgent: true, live: true, watch: watchRaid });
    }
    // passengers
    if (m.para && m.latch && w.t - m.latchT < 10) { const h = get(m.latch); if (h) add(48 + (h.fav ? 14 : 0), 'leech', 'r' + m.id, { group: 'pest', a: h, b: m, vars: names(h, m), tone: 'sick', zoom: 2.8, live: true, end: 11, watch: watchLeech }); }
    // courting
    if (m.courtT !== undefined && w.t - m.courtT < 0.5) {
      const p = nearby(m, o => o.courtT !== undefined && w.t - o.courtT < 0.8 && gap(o, m) < m.r + o.r + 36);
      if (p && m.id < p.id) {
        const sa = w.species.get(m.sp), sb = w.species.get(p.sp), cross = sa && sb && sa !== sb && kindOf(sa.name) !== kindOf(sb.name);
        add(52 + star + (cross ? 6 : 0), 'court', 'c' + m.id + ':' + p.id, { group: 'love', a: m, b: p, say: cross ? 'cross' : 'court', vars: Object.assign(names(m, p), cross ? { t: kindOf(sa.name), x: kindOf(sb.name) } : {}), tone: 'love', zoom: 2.8, urgent: true, live: true, end: 10, watch: watchCourt });
      }
    }
    // giving and taking
    const xf = m.o[S.OUT.XFER];
    if ((xf > 0.3 || xf < -0.3) && !m.para) {
      const o = nearby(m, q => gap(q, m) < m.r + q.r + 8);
      if (o && xf > 0 && o.e < o.cap * 0.85) add(42 + star + (o.e < o.cap * 0.25 ? 14 : 0), 'share', 'g' + m.id, { group: 'friend', a: m, b: o, vars: names(m, o), tone: 'friend', zoom: 2.9, arrow: true, urgent: true, watch: watchPair, reach: 50 });
      else if (o && xf < 0 && S.relOf(m, o) <= 0 && !o.fav) add(46 + star, 'pickpocket', 'g' + m.id, { group: 'pest', a: m, b: o, vars: names(m, o), tone: 'danger', zoom: 2.9, urgent: true, watch: watchPair, reach: 50 });
    }
    if (m.pod && m.id < m.pod) { const o = get(m.pod); if (o && gap(m, o) < 70) add(24 + star, 'buddies', 'b' + m.id, { group: 'friend', a: m, b: o, vars: names(m, o), tone: 'friend', zoom: 2.6, watch: watchPair }); }
    for (const [id, v] of m.fr) { if (v > -1) continue; const o = get(id); if (o && m.id < o.id && gap(m, o) < 85) { add(36 + star, 'rivals', 'v' + m.id + ':' + o.id, { group: 'feud', a: m, b: o, vars: names(m, o), tone: 'war', zoom: 2.4, watch: watchPair, reach: 130 }); break; } }
    // someone at a wall that is not theirs
    if (m.actK === 2 && acted < 0.8) {
      const i = S.cidx(m.actX, m.actY);
      if (i >= 0 && w.st[i] === 1 && w.own[i] && w.own[i] !== m.ln) add(68 + star, 'breakin', 'k' + m.id, { group: 'wall', a: m, b: { x: m.actX, y: m.actY, r: 4 }, cell: i, vars: { a: first(m) }, tone: 'war', zoom: 2.6, arrow: true, urgent: true, live: true, end: 10, watch: watchWall });
    }
    // somebody doing their bit for a big town
    if (m.wet) { const sw = swimOf(m); if (sw >= SWIMMER) add(50 + star, 'swim', 'sm' + m.id, { group: 'water', a: m, vars: { a: first(m) }, tone: 'calm', zoom: 2.3 }); else if (m.e < m.cap * 0.4) add(45 + star, 'wade', 'wd' + m.id, { group: 'water', a: m, vars: { a: first(m) }, tone: 'war', zoom: 2.4 }); }
    if (m.job && w.t - (m.jobT === undefined ? -9 : m.jobT) < 0.6) { const j = jobOf(w, m); if (j) add(36 + star + (j.t.city ? 10 : 0) + (j.rec.w >= CITY.worried ? 10 : 0), 'worker', 'j' + m.id, { group: 'job', a: m, vars: { a: first(m), c: cityName(w, j.t), x: JOBS[m.job].name }, tone: 'friend', zoom: 2.5 }); }
    if (m.carry && m.seek && !m.para && m.home) { const e = w.eggs.find(e => e.c === m.id && e.k === 0); if (e) add(38 + star, 'carry', 'y' + m.id, { group: 'egg', a: m, b: { x: m.home[0], y: m.home[1], r: 6 }, egg: e, vars: { a: first(m) }, tone: 'egg', zoom: 2.3, arrow: true, live: true, end: 11, watch: watchCarry }); }
    if (!m.fav && !m.para && m.e < m.cap * 0.13) best('hungry', m.kids + 1, m);
    if (m.photo > 0.6 && w.light > 0.95 && m.v < m.maxSp * 0.35) best('sun', m.photo, m);
    if (m.g.sup) best('super', 1 + m.age / 1000, m);
    if (isMonarch(w, m)) add(34, 'monarch', 'm' + m.id, { group: 'portrait', a: m, vars: { a: first(m) }, zoom: 2.2 });
    if (m.fav && !m.para) add(30, 'star', 's' + m.id, { group: 'portrait', a: m, vars: { a: first(m), x: m.carry ? 'carrying an egg' : m.sick > 0 ? 'fighting off a bug' : m.e < m.cap * 0.3 ? 'looking for lunch' : m.lurk ? 'lying in wait' : m.kills > 3 ? 'building a reputation' : 'out and about' }, zoom: 2.4 });
  }

  // a kill nobody saw coming: show who did it, and where
  for (const k of mem.kills) if (!k.k.dead) add(80 + (k.k.fav ? 12 : 0) - (now - k.at) / 100, 'catch', 'x' + k.v.id, { group: 'hunt', a: k.k, b: k.v, vars: names(k.k, k.v), tone: 'danger', zoom: 2.7, urgent: true, burst: k.v, ghost: k.v, slow: 2.4 });

  // eggs about to open
  let egg = null; for (const e of w.eggs) if (e.t < 4 && (!egg || (e.k === 3) > (egg.k === 3) || e.t < egg.t)) egg = e;
  if (egg) add(egg.k === 3 ? 56 : 48, 'hatching', 'e' + egg.m.id, { group: 'egg', a: egg, vars: { a: first(egg.m) }, tone: 'egg', zoom: 3.1, urgent: true, live: true, end: 11, rate: 0.6, watch: watchHatch });

  if (top.hungry) { const m = top.hungry.m; add(46, 'hungry', 'u' + m.id, { group: 'need', a: m, say: m.kids >= 3 ? 'hungrykids' : 'hungry', vars: { a: first(m), n: m.kids }, tone: 'war', zoom: 2.6, bar: true, live: true, end: 10, watch: watchHungry }); }
  if (ill.length >= 5) {
    let a = null, n = 0, list = null;
    for (const m of ill.slice(0, 24)) { const near = ill.filter(o => gap(o, m) < 75); if (near.length > n) { n = near.length; a = m; list = near; } }
    if (n >= 4) add(54 + Math.min(14, n), 'sick', 'i' + a.id, { group: 'pest', a, extra: list.filter(m => m !== a).slice(0, 12), vars: { a: first(a), n }, tone: 'sick', zoom: 2.1 });
  }

  // new things
  for (const f of mem.tribes) {
    const sp = w.species.get(f.id); if (!sp) continue;
    const kin = []; for (const m of w.motes) if (m.sp === f.id && !m.dead && kin.push(m) > 7) break; if (!kin.length) continue;
    add(70, 'newtribe', 'n' + f.id, { a: kin[0], extra: kin.slice(1, 8), vars: { a: first(kin[0]), t: nick(sp.name) }, zoom: 2.4 });
  }
  const houseAt = t => (w.houses ? [...w.houses.values()].find(h => h.towns.includes(t)) : null);
  for (const f of mem.founded) { const h = houseAt(f.town); if (h) add(66, 'founded', 'f' + f.town.i, { group: 'town', a: f.town, town: true, vars: { h: houseName(h) }, tone: 'friend', zoom: 1.9, burst: f.town }); }

  // household news (houses.js writes it)
  if (w.news && w.t - w.news.t < 16) {
    const n = w.news, v = n.v || {};
    const kind = { WAR: 'war', 'UNDER ONE ROOF': 'merge', SURRENDER: 'surrender', 'DRIVEN OUT': 'drivenout', 'THE DUST SETTLES': 'dust', 'A PARTING OF WAYS': 'parting', 'NEW GROUND': 'roots' }[n.title];
    if (kind && v.ids) {
      const folk = w.motes.filter(m => v.ids.includes(m.hs) && gap(m, n) < 230).slice(0, 16);
      const s = { group: 'house', a: { x: n.x, y: n.y }, area: 110, extra: folk, vars: v, tone: /war|drivenout/.test(kind) ? 'war' : 'friend', zoom: 1.7, burst: { x: n.x, y: n.y } };
      if (kind === 'war') {                             // a declaration has two sides: get both towns in the picture
        const [t1, t2] = v.ids.map(id => { const h = houseOfId(id); return h && h.towns.slice().sort((p, q) => (q.pop || 0) - (p.pop || 0))[0]; });
        if (t1 && t2) Object.assign(s, { a: t1, b: t2, town: true, townB: true, area: 0, reach: 800, arrow: false, burst: null, extra: [] });
      }
      add(118 - (w.t - n.t) * 2.5, kind, 'nw' + Math.floor(n.t), s);
    }
  }
  // town news (city.js writes it)
  if (w.news && w.t - w.news.t < 16) {
    const n = w.news, v = n.v || {};
    const kind = { 'BIG PLANS': 'bigplans', 'A CITY': 'cityup', METROPOLIS: 'metro', WALKOUT: 'walkout', 'JOB SWAP': 'jobswap', FRETTING: 'fretting', 'DREAM OVER': 'dreamover', 'CITY FALLS': 'cityfalls' }[n.title];
    if (kind) {
      const t = (w.towns || []).find(t => t.i === v.town), who = v.who ? get(v.who) : null, tone = /walkout|cityfalls/.test(kind) ? 'war' : kind === 'fretting' ? 'sick' : 'gold';
      const s = { group: 'city', a: { x: n.x, y: n.y }, area: 120, vars: v, tone, zoom: 1.35, burst: { x: n.x, y: n.y } };
      if (kind === 'fretting') { if (who) Object.assign(s, { a: who, area: 0, zoom: 2.4, burst: null, vars: Object.assign({ a: first(who) }, v) }); }
      else if (t && kind !== 'cityfalls') Object.assign(s, { a: t, town: true, area: 0 });
      if (kind !== 'fretting' || who) add((kind === 'jobswap' || kind === 'fretting' ? 84 : 116) - (w.t - n.t) * 2.5, kind, 'cn' + Math.floor(n.t), s);
    }
  }
  for (const t of w.towns || []) if (t.city && t.pop) add(44 + Math.min(18, t.pop / 5), 'skyline', 'sy' + t.i, { group: 'town', a: t, town: true, vars: { c: t.city.name, n: t.pop }, tone: 'gold', zoom: 1.3 });
  if (w.houses) for (const h of w.houses.values()) {
    if (h.war && h.id < h.war) {
      const o = w.houses.get(h.war); if (!o) continue;
      const A_ = folkOf(h.id), B_ = folkOf(o.id); let pa = null, pb = null, d = 1e9;
      for (const p of A_.slice(0, 30)) for (const q of B_.slice(0, 30)) { const g = (p.x - q.x) ** 2 + (p.y - q.y) ** 2; if (g < d) { d = g; pa = p; pb = q; } }
      d = Math.sqrt(d);
      if (pa) add(50 + (d < 90 ? 14 : 0), 'standoff', 'wr' + h.id, { group: 'war', a: pa, b: pb, extra: A_.concat(B_).filter(m => m !== pa && m !== pb && gap(m, pa) < 120).slice(0, 14), vars: Object.assign(names(pa, pb), { h: houseName(h), i: houseName(o), n: h.pop + o.pop }), tone: 'war', zoom: 2 });
    } else if (h.trek && h.pop) { const m = folkOf(h.id)[0]; if (m) add(52, 'trek', 'tk' + h.id, { group: 'house', a: m, house: h, vars: { h: houseName(h), n: h.pop }, tone: 'calm', zoom: 1.9, live: true, end: 12, watch: watchTrek }); }
  }
  for (const t of w.towns || []) if (t.pop >= 8 && !t.k && !t.city) {
    const h = houseAt(t), sp = w.species.get(t.sp); if (!h && !sp) continue;
    add(22 + Math.min(20, t.pop), 'town', 'w' + t.i, { a: t, town: true, say: h ? 'town' : 'wildtown', vars: { h: h ? houseName(h) : '', t: sp ? nick(sp.name) : '', n: t.pop }, tone: 'calm', zoom: 1.7 });
  }
  if (w.feverT !== undefined && w.t - w.feverT < 25) { const s = get(w.feverM); if (s) add(w.t - w.feverT < 10 ? 74 : 44, 'fever', 'fv' + Math.floor(w.feverT), { group: 'pest', a: s, extra: ill.filter(m => m !== s && gap(m, s) < 90).slice(0, 10), vars: { x: w.feverName }, tone: 'sick', zoom: 1.9 }); }

  // portraits, for the quiet stretches
  const portrait = (k, score, kind, vars, more) => { const m = top[k] && top[k].m; if (m) add(score, kind, kind + m.id, Object.assign({ group: 'portrait', a: m, vars: Object.assign({ a: first(m) }, vars(m)), zoom: 2.4 }, more)); };
  portrait('elder', 22, 'elder', m => ({ n: Math.floor(m.age / S.DAY * 10) / 10, k: m.kids }));
  if (top.kids && top.kids.v >= 5) portrait('kids', 25, 'parent', m => ({ n: m.kids }));
  if (top.kills && top.kills.v >= 4) portrait('kills', 28, 'hunter', m => ({ n: m.kills }), { tone: 'danger' });
  if (top.gen && top.gen.v >= 6) portrait('gen', 19, 'deep', m => ({ n: m.gen }));
  portrait('big', 17, 'giant', () => ({}));
  portrait('sun', 24, 'sun', () => ({}), { tone: 'egg' });
  portrait('super', 38, 'super', () => ({}));

  // the dish and its furniture
  const spot = (score, kind, key, at, more) => add(score, kind, key, Object.assign({ group: 'place', a: at, area: 60, tone: 'calm' }, more));
  if (w.realms) for (const s of w.realms.sides) if (s) spot(24, 'realm', 'x' + s.ln, s, { vars: { x: s.name.toUpperCase(), n: w.motes.filter(m => m.ln === s.ln).length }, zoom: 0.75, wide: true });
  for (const f of w.features || []) {
    if (f.k === 'devil') spot(34, 'devil', 'devil', f, { zoom: 1.6, live: true, end: 7 });
    else if (f.k === 'tree') spot(23, 'tree', 'tree', f, { zoom: 1.3, area: 110 });
    else if (f.k === 'maze') spot(w.t - (w.shifted || -99) < 4 ? 70 : 18, 'maze', 'maze', f, { zoom: 0.75, wide: true });
    else if (f.k === 'spring' && w.splash && w.t - w.splash[2] < 2) { const at = { x: w.splash[0], y: w.splash[1] }, m = w.motes.find(m => !m.dead && gap(m, at) < 24); if (m) add(62, 'wash', 'wash' + Math.floor(w.splash[2]), { group: 'place', a: m, vars: { a: first(m) }, tone: 'calm', zoom: 2.4, urgent: true, burst: at }); }
  }
  const whole = Math.min(screen.w, screen.h) / (2 * S.R) * 1.05, centre = { x: 0, y: 0 };
  const sky = (score, kind, key, vars, tone) => add(score, kind, key, { group: 'sky', a: centre, wide: true, vars, tone: tone || 'calm', zoom: whole, end: 5.5 });
  if (mem.weather && w.t - mem.weather.t < 8) sky(100, mem.weather.k, 'wx' + Math.floor(mem.weather.t), {}, /plague|spill|meteor/.test(mem.weather.k) ? 'danger' : 'calm');
  if (mem.sky && w.t - mem.sky.t < 6) sky(58, mem.sky.k, 'sk' + Math.floor(mem.sky.t / 10), {});
  sky(12, 'wide', 'wide', { n: Math.floor(w.t / S.DAY) + 1, k: w.motes.length, x: w.stats.species + (w.stats.species === 1 ? ' tribe' : ' tribes') });
  return out;
}
