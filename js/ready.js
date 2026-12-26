// Motes — thinking ahead: packing before a trip, being home before the cold, keeping enough for winter, and learning from a bad journey
(function () {
'use strict';
var K = window.K;
var YEAR = function () { return K.SEASON_DAYS * 4; };
K.seasonDay = function (t) { return (t / K.DAY) % K.SEASON_DAYS; }; // how many days into this season
// the store basket holds a whole winter for two
K.STRUCTS.cache.store = 48;

// ---- what a trip needs
K.packedFood = function (W, a) { // food they carry between them that they trust and that will not rot on the way
  var n = 0; W.agents.forEach(function (p) { if (p !== a && !K.sameLand(W, p.x, p.y, a.x, a.y)) return; K.foodInInv(p).forEach(function (it) { var d = K.ITEMS[it.id]; if ((d.food || 0) >= 0.09 && !(d.spoil && d.spoil < 1.5)) n += d.food; }); });
  return n;
};
K.coldAhead = function (W, y) { // the coldest this place will be in the next few days
  var s = K.seasonHere(W, y), d = K.seasonDay(W.t), winter = s === 3 && d < K.SEASON_DAYS - 0.8 || s === 2 && d > 2.5;
  return (winter ? -5 : s === 2 || s === 3 ? 4 : 9) + K.latTemp(W, y);
};
K.taught = function (a) { return !!(a.facts && a.facts.trips); };
K.tripNeeds = function (W, a, kind) { // what is still missing: [] means ready to go
  var o = K.findOther(W, a), miss = [], far = kind === 'odyssey', want = (far ? 0.7 : kind === 'trek' ? 0.3 : 0.4) + (K.taught(a) ? 0.3 : 0);
  if (K.packedFood(W, a) < want) miss.push('food');
  var pair = o && K.sameLand(W, a.x, a.y, o.x, o.y) ? [a, o] : [a], has = function (id) { return pair.some(function (p) { return K.invFind(p, id); }); };
  if (kind !== 'trek' && !has('drink') && (has('pot') || has('bowl'))) miss.push('water');
  if (far && !pair.some(function (p) { return K.canLight(p); }) && pair.some(function (p) { return p.recipes.fire_drill && (p.recipes.campfire || p.recipes.campfire_ember); })) miss.push('fire');
  if (K.coldAhead(W, far ? K.nextY(W, a) : a.y) < -2 && kind !== 'trek' && !pair.every(function (p) { return K.warmEnough(p); })) miss.push('cold');
  return miss;
};
// how far north or south the next trip would take them: a warm shore is a fine place to spend the winter
K.nextY = function (W, a) { if (!a._ny || a._ny.t !== K.dayOf(W.t) || a._ny.l !== K.landAt(W, a.x, a.y)) { var L = K.nextLand(W, a); a._ny = { t: K.dayOf(W.t), l: K.landAt(W, a.x, a.y), y: L ? L.y : a.y }; } return a._ny.y; };
K.PACK_WHY = { food: 'food for the way', water: 'water for the way', fire: 'something to make fire with', cold: 'winter is no time to go without a cloak' };
K.planPack = function (W, a, g) {
  var miss = g.data || [], sim = K.simOf(a), steps = [], n = 0, st;
  if (miss.indexOf('fire') >= 0 && a.recipes.fire_drill) { st = K.obtainTool(W, a, 'firestarter', sim, 0); if (st) steps = steps.concat(st); }
  if (miss.indexOf('food') >= 0) for (; n < 4; n++) {
    st = K.obtain(W, a, 'food', sim, 1, { quiet: true, filter: function (id) { var d = K.ITEMS[id]; return (d.food || 0) >= 0.09 && !(d.spoil && d.spoil < 1.5) && !K.hasTag(id, 'container') && K.foodScore(a, id) > 0.02; } });
    if (!st) break;
    if (!st.length) { n--; if (--sim.budget < 0) break; continue; } // already in the bag
    steps = steps.concat(st);
  }
  if (miss.indexOf('water') >= 0 && (K.invFind(a, 'pot') || K.invFind(a, 'bowl'))) { var w = K.waterTiles(W, a, true); if (w) steps.push({ a: 'go', x: w.x, y: w.y, adj: true }, { a: 'fill', x: w.x, y: w.y }); }
  return steps.length ? steps : null;
};
var makePlan0 = K.makePlan;
K.makePlan = function (W, a, g) {
  if (g.g === 'pack') { a.missingTool = null; a.missingFor = null; return K.planPack(W, a, g); }
  return makePlan0(W, a, g);
};

// ---- wanting things in the right order
var goals0 = K.goals, TRIPS = { odyssey: 1, voyage: 1, trek: 1 };
K.goals = function (W, a) {
  var G = goals0(W, a), n = a.needs, t = W.t, i, g, by = {}; for (i = 0; i < G.length; i++) by[G[i].g] = G[i];
  // hunger can wait for a drink that is close by; thirst kills first
  if (by.eat && by.drink && n.water < 0.3 && n.food > 0.02 && by.drink.u < by.eat.u && !K.foodInInv(a).length) by.drink.u = by.eat.u + 0.1;
  // nobody sets out empty-handed
  for (i = G.length - 1; i >= 0; i--) {
    g = G[i]; if (!TRIPS[g.g]) continue;
    var miss = K.tripNeeds(W, a, g.g); if (!miss.length) { a.packT = null; continue; }
    if (K.dbg) K.dbg(g.g, miss, t); if (miss.indexOf('cold') >= 0) { // home, and staying there: the sea can wait for spring, a cloak cannot
      G.splice(i, 1); K.want(a, 'warmth', 0.002); if (a.waitY !== K.yearOf(t)) { a.waitY = K.yearOf(t); K.think(a, 'wait_spring'); } continue;
    }
    if (a.packT == null || t - a.packT > K.DAY * 4) a.packT = t;
    var tried = t - a.packT; if (tried > K.DAY * (K.taught(a) ? 2.5 : 1.5) && K.packedFood(W, a) >= 0.25) continue; // as ready as they will ever be
    G.splice(i, 1); if (!(a.cool.pack > t) && !G.some(function (q) { return q.g === 'pack'; })) G.push({ g: 'pack', u: g.u, why: K.PACK_WHY[miss[0]], data: miss });
  }
  // the afternoon before: a bag packed today is a boat that leaves in the morning
  var hr = K.hourOf(t); if (hr > 12 && hr < 19.5 && (a.desires.travel || 0) > 0.35 && !a.onIslet && n.food > 0.4 && n.water > 0.4 && !(a.cool.pack > t) && !G.some(function (q) { return q.g === 'pack'; }) && K.canVoyage(W, a) && (W.horizon || !K.isHome(W, a))) {
    var m2 = K.tripNeeds(W, a, 'odyssey'); if (m2.length && m2.indexOf('cold') < 0) G.push({ g: 'pack', u: 0.95 + a.traits.consc * 0.3, why: K.PACK_WHY[m2[0]], data: m2 });
  }
  // away from home with winter on its way: go back while the going is good
  var id = K.landAt(W, a.x, a.y), o = K.findOther(W, a);
  if (id && !K.isHome(W, a) && !a.onIslet && o && K.coldAhead(W, a.y) < -2 && K.canVoyage(W, a) && !(a.cool.homeward > t) && !W.agents.every(function (p) { return K.warmEnough(p); })) {
    if (by.homeward) by.homeward.u = Math.max(by.homeward.u, 3.2); else G.push({ g: 'homeward', u: 3.2, why: 'winter is coming, and home has the stores' });
  }
  // cold through, with nothing here to light: standing still will not help, the raft will
  if (!K.isHome(W, a) && n.warmth < 0.22 && !(a.act && a.act.k === 'sail') && !K.warmSpot(W, a)) {
    var way = a.onIslet ? 'return' : 'homeward', k = by[way]; if (k) k.u = Math.max(k.u, 8.5);
    else if (!(a.cool[way] > t) && W.structs.some(function (s) { return s.type === 'raft' && K.sameLand(W, s.x, s.y, a.x, a.y); })) G.push({ g: way, u: 8.5, why: 'too cold to stay' });
  }
  G.sort(function (x, y) { return y.u - x.u; });
  return G;
};
K.warmSpot = function (W, a) { // a fire that is burning, or one they could light
  if (W.structs.some(function (s) { return K.isLit(s) && K.dist(s.x, s.y, a.x, a.y) < 25 && K.sameLand(W, s.x, s.y, a.x, a.y); })) return true;
  if (a.goal && a.goal.g === 'warm' && a.plan.length > 1) return true; // busy building one
  return K.canLight(a) && !!K.knownFire(W, a) && a.needs.warmth > 0.12;
};

// starving, a doubtful food beats none: only the ones they are sure about stay off the list
var score0 = K.foodScore;
K.foodScore = function (a, id, it) {
  var v = score0(a, id, it); if (v > 0.02 || a.needs.food > 0.16) return v;
  var k = a.known.items[id]; return k && k.tox <= 0.6 && (K.ITEMS[id].food || 0) >= 0.06 && !(id === K.W.poison && k.tox > 0.3) ? 0.03 : v;
};
// ---- finding food when nothing is in sight: go back to a plant that will have grown again
var planEat0 = K.planEat;
K.planEat = function (W, a) {
  var p = planEat0(W, a); if (!p || !p[0] || !p[0].explore) return p;
  var best = null, bs = 1e9; for (var key in a.bm) {
    var b = a.bm[key], r = K.REGROW[b.k]; if (!r || !r[3]) continue; var i = +key, x = i % W.w, y = (i / W.w) | 0, d = K.dist(x, y, a.x, a.y); if (d < 4 || d > 60 || !K.sameLand(W, x, y, a.x, a.y)) continue;
    if (!(K.SOURCES[b.k] || []).some(function (s) { return s.r === 'f' && K.isFood(s.i) && (!s.tool || K.hasTool(a, s.tool)) && K.foodScore(a, s.i) > 0.02; })) continue;
    var guess = b.f + r[3][K.seasonAt(W, y)] * (W.t - b.t) / K.DAY; if (guess < 1) continue; if (d < bs) { bs = d; best = { x: x, y: y }; }
  }
  return best ? [{ a: 'go', x: best.x, y: best.y, adj: true }, { a: 'look', dur: 10 }] : p;
};

// ---- once a day: what is coming, and is there enough?
K.readyTick = function (W) {
  var t = W.t;
  if (t % 25 === 0) W.agents.forEach(function (a) { // a journey that went badly is remembered for good
    if (K.isHome(W, a) || K.taught(a) || a.act && a.act.k === 'sail') return; var n = a.needs, w = n.food < 0.1 ? 'food' : n.warmth < 0.12 ? 'cold' : n.water < 0.1 ? 'water' : a.down ? 'food' : null; if (!w) return;
    a.facts.trips = { text: 'Never go far without food, water and something warm.', str: 1 }; K.think(a, 'trip_lesson');
    K.remember(W, a, 'trip', w === 'cold' ? 'Far from home, with nothing warm, I thought the cold would keep me.' : 'Far from home with nothing in the bag. I will never do that again.', -0.7, 0.9, { core: 1, subj: 'the journey we were not ready for' });
    K.log(W, K.nameOf(W, a) + ' will not travel unprepared again.', 'note', a.idn);
  });
  if (t % 200 === 60) W.agents.forEach(function (a) { // shut in by rocks and water: climb over, and take the raft along
    if (a.asleep || a.act && (a.act.k === 'sail' || a.act.k === 'lact') || K.roomToWalk(W, a.x, a.y, 9)) return; var id = K.landAt(W, a.x, a.y); if (!id) return;
    var q = K.nearTile(W, a.x, a.y, 14, function (i, x, y) { return W.land[i] === id && K.walkable(W, x, y) && K.roomToWalk(W, x, y, 30); }); if (!q) return;
    W.structs.forEach(function (s) { if (s.type !== 'raft' || K.dist(s.x, s.y, a.x, a.y) > 3) return; var b = K.nearTile(W, q.x, q.y, 12, function (i, x, y) { return W.land[i] === id && K.coastal(W, x, y) && K.walkable(W, x, y) && K.roomToWalk(W, x, y, 30); }); if (b) { s.x = b.x; s.y = b.y; W.agents.forEach(function (p) { p.bmS[s.id] = { type: 'raft', x: b.x, y: b.y, fuel: 0, t: t }; }); } });
    a.x = q.x; a.y = q.y; a.path = null; if (!a.down) { K.endAct(W, a); a.plan = []; a.goal = null; }
    K.log(W, K.nameOf(W, a) + ' climbed out over the rocks.', 'note', a.idn);
  });
  if (t % K.DAY !== 900) return; var s = K.seasonOf(t), d = K.seasonDay(t);
  if (s === 1 && d > 3 || s === 2) W.agents.forEach(function (a) { // long before the snow
    if (!K.warmEnough(a)) K.want(a, 'warmth', 0.12); if (!(K.bestTool(a, 'fish') > 0.5)) K.want(a, 'fish', 0.12); K.want(a, 'store', 0.1);
  });
};
var tick0 = K.worldTick;
K.worldTick = function (W) { var r = tick0(W); K.readyTick(W); return r; };
})();
