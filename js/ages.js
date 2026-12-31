// Motes — the long life: a shelf at home for keepsakes, a proper camp away from it, and winters that teach them something
(function () {
'use strict';
var K = window.K;

// ---- the shelf. Hands full of pearls cannot carry a log, so what is dear and not useful lives at home.
K.isKeep = function (it) { var D = K.ITEMS[it.id]; return it.id.indexOf('r_') === 0 || !!D && !D.tool && !D.carry && !D.wear && !(D.food > 0) && K.hasTag(it.id, 'decor') && (D.val || 0) >= 5 && !(it.d && it.d.for != null) && it.id !== 'map'; };
K.shelfTick = function (W) {
  if (W.t % 30) return; var home = W.structs.find(function (s) { return s.type === 'hut' && K.isHome(W, s); }); if (!home) return;
  W.agents.forEach(function (a) {
    if (a.asleep || a.down || !K.isHome(W, a) || K.dist(a.x, a.y, home.x, home.y) > 6) return;
    W.shelf = W.shelf || []; var r = a.amb && K.RID[a.amb.rid], wants = function (id) { return !!r && r.in.some(function (x) { return K.matches(id, x.t) && K.invCount(a, x.t) < x.n; }); };
    var i = r ? W.shelf.findIndex(function (it) { return wants(it.id); }) : -1; if (i >= 0 && K.invFree(a) > 0) { a.inv.push(W.shelf.splice(i, 1)[0]); return; }
    var mine = a.inv.filter(K.isKeep); if (K.invFree(a) >= 5 && mine.length < 4 || mine.length < 2) return;
    var dream = r ? mine.filter(function (it) { return r.in.some(function (x) { return K.matches(it.id, x.t); }); }).slice(0, 3) : [];
    var put = mine.filter(function (it) { return dream.indexOf(it) < 0; }).sort(function (p, q) { return (q.d ? 1 : 0) - (p.d ? 1 : 0); }).slice(1); if (!put.length) return; // the dearest one stays in the pocket
    put.forEach(function (it) { a.inv.splice(a.inv.indexOf(it), 1); W.shelf.push(it); });
    while (W.shelf.length > 60) { var k = W.shelf.findIndex(function (it) { return !it.d; }); W.shelf.splice(k < 0 ? 0 : k, 1); }
    if (!W.shelfT) { W.shelfT = W.t; K.log(W, K.nameOf(W, a) + ' puts up a shelf in the hut, and sets out everything they have kept.', 'hope', a.idn); K.feel(a, 'joy', 0.3); }
  });
};

// ---- a tent: two hides and three sticks that become a room wherever they are
K.LIFE.pitch = { name: 'Pitch the tent', doing: 'pitching the tent', done: function (W, a) {
  var it = K.invFind(a, 'tent'); if (!it) return; var t = K.structAt(W, Math.round(a.x), Math.round(a.y)) || !K.buildable(W, Math.round(a.x), Math.round(a.y)) ? K.nearTile(W, a.x, a.y, 5, function (i, x, y) { return K.buildable(W, x, y) && !K.structAt(W, x, y) && !W.obj[i]; }) : { x: Math.round(a.x), y: Math.round(a.y) }; if (!t) return;
  a.inv.splice(a.inv.indexOf(it), 1); var s = K.addStruct(W, 'tent', t.x, t.y, a.idn); W.agents.forEach(function (p) { if (K.sameLand(W, p.x, p.y, t.x, t.y)) p.bmS[s.id] = { type: 'tent', x: t.x, y: t.y, fuel: 0, t: W.t }; });
  K.fx(W, 'build', t.x, t.y); K.feel(a, 'pride', 0.2); if (K.once(W, 'tent1')) { K.log(W, K.nameOf(W, a) + ' shakes out the tent, and there is a room where there was only grass.', 'hope', a.idn); }
} };
K.LIFE.show = { name: 'Show how it is made', doing: 'showing how it is made', done: function (W, a, act) {
  var r = K.RID[act.st.rid]; if (!r) return; var rec = a.recipes[r.id]; K.showHow(W, a, r, rec && rec.ex || [], true); a.teaching = null; a.cool.teach = W.t + K.DAY * 0.25;
} };
K.LIFE.fold = { name: 'Fold the tent', doing: 'folding the tent', done: function (W, a, act) {
  var s = W.structs.find(function (q) { return q.id === act.st.sid && q.type === 'tent'; }); if (!s || W.agents.some(function (p) { return p.asleep && p.sleepAt === s.id; })) return;
  W.structs.splice(W.structs.indexOf(s), 1); W.agents.forEach(function (p) { delete p.bmS[s.id]; }); K.addInv(W, a, K.newItem(W, 'tent'));
} };
K.campRoof = function (W, a) { return W.structs.find(function (s) { return K.STRUCTS[s.type].roof && (s.roofHealth == null || s.roofHealth > 0.3) && a.bmS[s.id] && K.here(W, a, s, 34); }); };
var TRIP = { odyssey: 1, voyage: 1, homeward: 1, 'return': 1, trek: 1 };

var goals0 = K.goals;
K.goals = function (W, a) {
  var G = goals0(W, a), h = K.hourOf(W.t), n = a.needs, o = K.findOther(W, a);
  if (!K.isHome(W, a) && !a.onIslet && K.landAt(W, a.x, a.y) && h > 15 && h < 22 && n.food > 0.15 && n.water > 0.15 && !(a.cool.camp > W.t) && !K.campRoof(W, a)
    && (K.invFind(a, 'tent') || a.recipes.lean_to) && !(o && o.goal && o.goal.g === 'camp' && K.sameLand(W, o.x, o.y, a.x, a.y))) { G.push({ g: 'camp', u: 1.9 + (/rain|storm|snow/.test(W.weather.k) ? 1 : 0), why: 'a roof before dark' }); }
  // a roof with holes in it is worth more than almost anything once the leaves turn
  var s = K.seasonOf(W.t); for (var i = 0; i < G.length; i++) if (G[i].g === 'repair' && s >= 1 && n.food > 0.12 && n.warmth > 0.1) G[i].u = Math.max(G[i].u, s === 1 ? 1.7 : 2.6);
  G.sort(function (x, y) { return y.u - x.u; }); return G;
};
var plan0 = K.makePlan;
K.makePlan = function (W, a, g) {
  if (g.g === 'camp') {
    if (K.invFind(a, 'tent')) return [{ a: 'lact', k: 'pitch', dur: 60 }];
    var worn = K.already(W, a, 'shelter'); if (worn) return K.makePlan(W, a, { g: 'repair', data: worn.id }); // mend the old one
    var sim = K.simOf(a); return K.planRecipe(W, a, K.RID.lean_to, sim, 0);
  }
  var p = plan0(W, a, g);
  if (p && p.length && TRIP[g.g]) { var t = W.structs.find(function (s) { return s.type === 'tent' && K.sameLand(W, s.x, s.y, a.x, a.y) && K.dist(s.x, s.y, a.x, a.y) < 40; }); if (t) p = [{ a: 'go', x: t.x, y: t.y, adj: true }, { a: 'lact', k: 'fold', dur: 40, sid: t.id }].concat(p); }
  return p;
};

// ---- things that change life for good once somebody has made one
K.has = function (W, rid) { return W.agents.some(function (a) { return a.made && a.made[rid]; }); };
K.memCap = function (W, a) { return 160 + Math.min(120, K.yearOf(W.t) * 6) + (K.has(W, 'book') ? 220 : 0); }; // an old mind holds more, and a book holds more still
var see0 = K.visionR; K.visionR = function (W, a) { var r = see0(W, a); return r > 5 && K.has(W, 'spyglass') ? r + 2.5 : r; };
var sail0 = K.startSail; K.startSail = function (W, a, st) {
  var r = sail0(W, a, st), act = a.act; if (!act || act.k !== 'sail' || act.passenger || !act.long) return r;
  var k = 1; if (K.has(W, 'needle')) k *= 0.75; if (K.has(W, 'sky_boat')) { k *= 0.55; act.fly = 1; a.doing = 'flying over the sea'; if (K.once(W, 'fly')) { K.log(W, 'The sky boat fills, and creaks, and leaves the water. They are flying.', 'wonder', a.idn); W.agents.forEach(function (p) { K.feel(p, 'wonder', 1); K.feel(p, 'joy', 0.8); K.remember(W, p, 'fly', 'We left the ground. The whole world was under our feet.', 1, 1, { core: 1, subj: 'the day we flew' }); }); if (K.onBig) K.onBig('voyage', a, 'flight'); } }
  if (W.wind > W.t) k *= 0.5; act.dur = Math.max(60, Math.round(act.dur * k)); return r;
};
var temp0 = K.calcTemp; K.calcTemp = function (W) { var v = temp0(W); return W.mild > W.t && v < 6 ? v + (6 - v) * 0.8 : v; };

// ---- great works, after the first ones. The last is never finished.
K.WORKS.hall = { d: 'a long house for everything we have kept', name: 'long house', need: { log: 10, brick: 14, stone: 6 }, line: 'The long house is finished. Every small thing they ever kept has a place in it.' };
K.WORKS.dial = { d: 'stones that know what day it is', name: 'sun stones', need: { stone: 16, brick: 4 }, line: 'The shadow touches the first stone. From now on, they will know when winter is coming.' };
K.WORKS.stair = { d: 'a stair to the sky', name: 'stair to the sky', need: { stone: 12, brick: 8, log: 2 }, line: 'Another turn of the stair is done. It is closer to the sky than anything has ever been.' };
K.laterWork = function (W, a) {
  var y = K.yearOf(W.t); if (!a.recipes.brick || !K.canGet(a, 'log')) return null;
  if (!K.workDone(W, 'hall') && (W.shelf || []).length >= 6) return 'hall';
  if (!K.workDone(W, 'dial') && y >= 4) return 'dial';
  return y >= 6 && !W.structs.some(function (s) { return s.w === 'stair'; }) ? 'stair' : null;
};
K.stairTick = function (W) {
  if (W.t % 300 !== 150) return; var s = W.structs.find(function (q) { return q.w === 'stair'; }); if (!s || !s.done) return;
  if (s.paid !== s.done) { s.paid = s.done; s.lvl = (s.lvl || 0) + 1; K.addGifts(W, 2); W.agents.forEach(function (a) { a.sky.b = Math.min(1, a.sky.b + 0.08); }); K.log(W, 'The stair to the sky is ' + s.lvl + (s.lvl === 1 ? ' turn' : ' turns') + ' high. Up here, you feel them closer.', 'sky'); return; }
  if (W.t - s.done > K.DAY * 7 && !K.workOf(W) && W.agents.every(function (a) { return K.isHome(W, a) && !a.down; })) { s.done = 0; s.half = 0; s.got = {}; W.agents.forEach(function (a) { if (!a.amb || W.agents.indexOf(a) === 0) a.amb = { work: 'stair', t: W.t }; }); K.log(W, 'They look up at the stair, and decide it is not high enough.', 'hope'); }
};

// ---- every winter leaves a lesson, and the lesson changes what they do next year
K.lessonTick = function (W) {
  if (W.t % 200 === 40) W.agents.forEach(function (a) { var n = a.needs, l = a.low = a.low || { food: 1, warmth: 1 }; if (!K.isHome(W, a)) return; l.food = Math.min(l.food, n.food); l.warmth = Math.min(l.warmth, n.warmth); if (a.down) l.down = 1; });
  if (K.seasonOf(W.t) !== 0 || K.seasonDay(W.t) < 0.4 || W.lessonY === K.yearOf(W.t) || W.t < K.DAY * 12) return; W.lessonY = K.yearOf(W.t);
  W.agents.forEach(function (a) {
    var l = a.low || {}, w = a.wis = a.wis || { food: 0, warmth: 0, good: 0 }, k = l.down || l.food < 0.08 ? 'food' : l.warmth < 0.12 ? 'warmth' : null; a.low = null; if (a.down) return;
    if (k) { w[k] = Math.min(4, w[k] + 1); a.facts['winter_' + k] = { text: k === 'food' ? 'Start filling the store long before the leaves fall.' : 'Keep the roof whole and the wood dry before the snow.', str: Math.min(1, 0.4 + w[k] * 0.2) }; K.remember(W, a, 'lesson', k === 'food' ? 'We were hungry this winter. Next year we begin earlier.' : 'We were cold this winter. Next year the roof comes first.', -0.2, 0.8, { core: 1, subj: 'what winter taught us' }); K.log(W, K.nameOf(W, a) + ' thinks about the winter, and how to do it better next time.', 'note', a.idn); }
    else { w.good++; if (w.good === 1 || w.good % 5 === 0) K.log(W, K.nameOf(W, a) + ' looks back on ' + (w.good === 1 ? 'a winter that did not frighten them.' : w.good + ' good winters.'), 'hope', a.idn); }
  });
};
var goals1 = K.goals;
K.goals = function (W, a) {
  var G = goals1(W, a), s = K.seasonOf(W.t), n = a.needs, w = a.wis || {}, i, g;
  if (K.isHome(W, a) && s === 1 && n.food > 0.44 && K.seasonDay(W.t) > 3.6 - (w.food || 0) * 0.8 - (K.workDone(W, 'dial') ? 0.8 : 0) && !G.some(function (q) { return q.g === 'stock'; })) { var st = K.foodStock(W, a); if (st < 42 && !(a.cool.stock > W.t)) G.push({ g: 'stock', u: 1.1 + (w.food || 0) * 0.1 - st / 60, why: 'last winter was a lesson' }); }
  if (w.warmth) for (i = 0; i < G.length; i++) { g = G[i]; if ((g.g === 'repair' || g.g === 'fuel' || g.g === 'relight') && s >= 2) g.u += w.warmth * 0.08; }
  if (K.invFind(a, 'kite') && !a.asleep && n.fun < 0.7 && K.sunOf(W.t) > 0.5 && /clear|cloudy|wind/.test(W.weather.k) && !(a.cool.l_kite > W.t) && n.food > 0.35 && n.warmth > 0.4) G.push({ g: 'l_kite', u: 0.5 + (1 - n.fun) * 0.9, why: 'there is wind' });
  G.sort(function (x, y) { return y.u - x.u; }); return G;
};
K.LIFE.kite = { name: 'Fly the kite', doing: 'flying the kite', done: function (W, a) {
  K.fun(a, 0.45, 0.2); K.feel(a, 'joy', 0.5); var o = K.isWith(W, a); if (o) { K.fun(o, 0.25, 0.15); K.closer(W, a, o, 0.04); }
  if (K.once(W, 'kite1')) K.log(W, 'The kite goes up, and up. ' + K.nameOf(W, a) + ' forgets to breathe.', 'hope', a.idn);
} };
var life0 = K.lifePlan; K.lifePlan = function (W, a, g) { if (g.g === 'l_kite') { a.cool.leis = W.t + 260; a.cool.l_kite = W.t + K.DAY; return [{ a: 'lact', k: 'kite', dur: 200 }]; } return life0(W, a, g); };

// ---- things that only happen to people who have been here a long time. y: from which year. Each has a real effect.
var each = function (W, f) { W.agents.forEach(function (a) { if (!a.down) f(a); }); };
var awe = function (W, txt, subj, joy) { each(W, function (a) { K.feel(a, 'wonder', 0.8); K.feel(a, 'joy', joy || 0.3); a.needs.novelty = 1; if (!a.asleep) a.emote = { k: 'spark', t: W.t }; K.remember(W, a, 'wonder', txt, 0.8, 0.85, { core: 1, subj: subj }); }); };
var strew = function (W, ids, r) { var a = W.agents.find(function (p) { return !p.down && K.landAt(W, p.x, p.y); }); if (!a) return []; var sp = K.freeNear(W, Math.round(a.x), Math.round(a.y), r || 5, function (x, y) { return K.walkable(W, x, y) && !K.structAt(W, x, y) && K.sameLand(W, x, y, a.x, a.y); }), out = []; ids.forEach(function (id) { var s = K.pick(sp); if (!s) return; K.dropItem(W, s[0], s[1], K.newItem(W, id)); out.push({ x: s[0], y: s[1], id: id }); }); return out; };
K.AGES = [
  { id: 'comet', y: 3, night: 1, n: 'the comet', t: 'A new star hangs in the north, with a long white tail. It was not there yesterday.', f: function (W) { W.comet = W.t; awe(W, 'A star with a tail stood over us for nights. Then it went on its way.', 'the star with a tail'); } },
  { id: 'iron', y: 3, night: 1, once: 1, n: 'the falling stone', t: 'A roar, a white line down the sky, and a thump that shakes the ground. Something is lying there, still warm.', f: function (W) { var g = strew(W, ['sky_iron', 'sky_iron'], 4); each(W, function (a) { a.known.kinds.sky_iron = 1; }); if (g.length) { W.agents[0].gifts = (W.agents[0].gifts || []).concat(g).slice(-8); W.agents[0].giftT = W.t; } awe(W, 'A piece of the sky fell down beside us. It is heavier than any stone.', 'the stone that fell'); } },
  { id: 'eclipse', y: 4, day: 1, n: 'the dark noon', t: 'In the middle of the day the sun goes out. The birds stop. Then a thin bright edge, and it comes back.', f: function (W) { W.eclipse = W.t; W.weather.k = 'clear'; W.weather.until = Math.max(W.weather.until || 0, W.t + 500); awe(W, 'The sun went out at noon, and we held on to each other until it came back.', 'the dark noon', 0.1); K.closer(W, W.agents[0], W.agents[1], 0.06); } },
  { id: 'harvest', y: 2, day: 1, s: 2, n: 'the great harvest', t: 'Every branch is bent to the ground. Nobody has ever seen so much fruit.', f: function (W) { var a = W.agents[0]; for (var y = Math.round(a.y) - 26; y <= a.y + 26; y++) for (var x = Math.round(a.x) - 26; x <= a.x + 26; x++) { var o = K.inb(W, x, y) && W.obj[y * W.w + x], r = o && K.REGROW[o.k]; if (r && r[3]) o.f = r[1]; } awe(W, 'That autumn there was more than we could ever eat.', 'the great harvest', 0.8); } },
  { id: 'fish', y: 2, day: 1, n: 'the silver tide', t: 'The sea is silver with fish, so many that some of them jump onto the sand.', f: function (W) { strew(W, ['fish_raw', 'fish_raw', 'fish_raw', 'fish_raw', 'fish_raw', 'fish_raw'], 7); awe(W, 'The sea was so full of fish that it threw some at us.', 'the silver tide', 0.7); } },
  { id: 'birds', y: 3, day: 1, n: 'the thousand birds', t: 'Birds go over from morning until evening, so many that they make their own weather. Feathers drift down for hours.', f: function (W) { strew(W, ['feather', 'feather', 'feather', 'feather', 'feather'], 7); awe(W, 'A thousand birds went over, and it snowed feathers.', 'the thousand birds', 0.5); } },
  { id: 'mild', y: 5, day: 1, s: 3, n: 'the winter that forgot', t: 'It should be snowing. Instead there is a warm wind, and one confused flower.', f: function (W) { W.mild = W.t + K.DAY * 4; awe(W, 'One year the winter forgot to come.', 'the winter that forgot', 0.6); } },
  { id: 'glow', y: 6, night: 1, s: 1, n: 'the burning sea', t: 'Every wave breaks in blue light. Their footprints glow in the wet sand behind them.', f: function (W) { W.aurora = W.t; awe(W, 'The sea was full of cold blue fire, and it did not hurt to touch.', 'the burning sea', 0.7); } },
  { id: 'gift', y: 7, day: 1, n: 'the drifting boat', t: 'An empty boat comes in on the tide, full of things made by other hands.', f: function (W) { strew(W, ['cloth', 'copper', 'glass', 'bread', 'rope', 'bell'], 4); awe(W, 'A boat came with nobody in it, and everything in it was meant for us.', 'the drifting boat', 0.7); } },
  { id: 'spring', y: 8, day: 1, s: 0, n: 'the flowering', t: 'Overnight, flowers have opened on every bare patch of ground as far as they can see.', f: function (W) { var a = W.agents[0]; K.freeNear(W, Math.round(a.x), Math.round(a.y), 12, function (x, y) { var i = y * W.w + x; return K.inb(W, x, y) && (W.ter[i] === K.T.GRASS || W.ter[i] === K.T.MEADOW) && !W.obj[i] && !K.structAt(W, x, y); }).forEach(function (p) { if (K.chance(0.25)) K.setObj(W, p[0], p[1], 'flowers'); }); awe(W, 'We woke up and the whole land had flowered.', 'the flowering', 0.9); } },
  { id: 'twin', y: 12, night: 1, n: 'the night of falling stars', t: 'Stars fall all night, hundreds of them, without a sound.', f: function (W) { W.aurora = W.t; W.comet = W.t; K.addGifts(W, 3); awe(W, 'The stars fell all night, and in the morning they were all still there.', 'the night the stars fell', 0.8); } }
];
K.ageTick = function (W) {
  if (W.t % 100 !== 50) return; var y = K.yearOf(W.t), h = K.hourOf(W.t), night = h > 20.5 || h < 3, day = h > 10 && h < 15, s = K.seasonOf(W.t); W.ages = W.ages || { at: W.t + K.DAY * 6, last: {} };
  if (y < 2 || W.t < W.ages.at || !night && !day || W.weather.k === 'storm' || W.weather.k === 'fog' || W.agents.some(function (a) { return a.down || a.act && a.act.k === 'sail'; })) return;
  var opts = K.AGES.filter(function (e) { var l = W.ages.last[e.id]; return y >= e.y && (e.night ? night : day) && (e.s == null || e.s === s) && (l == null || !e.once && W.t - l > K.DAY * 70); }); if (!opts.length) { if (K.chance(0.02)) W.ages.at = W.t + K.DAY; return; }
  var e = K.wpick(opts, function (q) { return W.ages.last[q.id] == null ? 3 : 1; }); W.ages.last[e.id] = W.t; W.ages.at = W.t + K.DAY * K.rf(7, 15); if (e.night && W.weather.k !== 'clear') K.setWeather(W, 'clear', 700);
  W.agents.forEach(function (a) { if (a.asleep && e.night) { K.wake(W, a); a.act = null; a.plan = []; a.goal = null; } }); K.log(W, e.t, 'wonder'); e.f(W); K.yearMark(W, e.n, 5); if (K.onBig) K.onBig('discovery', W.agents[0], e.n);
};

// ---- the years get names, like years do
K.yearMark = function (W, name, w) { var y = K.yearOf(W.t); if (!W.annNow || W.annNow.y !== y) { W.annPrev = W.annNow; W.annNow = { y: y, n: null, w: 0 }; } if (w >= W.annNow.w) { W.annNow.n = name; W.annNow.w = w; } };
K.annalTick = function (W) {
  if (W.t % 100 !== 70) return; var c = W.annC = W.annC || {}, y = K.yearOf(W.t), lands = Object.keys(W.been || {}).length;
  var wk = W.structs.filter(function (s) { return s.type === 'work' && s.done; }), last = wk.sort(function (p, q) { return q.done - p.done; })[0]; if (last && last.done !== c.work) { if (c.work != null || c.y) K.yearMark(W, last.w === 'stair' ? 'the stair, turn ' + ((last.lvl || 0) + (last.paid === last.done ? 0 : 1)) : 'the ' + K.WORKS[last.w].name, 6); c.work = last.done; }
  if (c.lands != null && lands >= c.lands + 3) K.yearMark(W, 'the long journeys', 3); if (K.has(W, 'sky_boat') && !c.fly) { c.fly = 1; K.yearMark(W, 'the sky boat', 9); }
  W.agents.forEach(function (a) { if (a.down) K.yearMark(W, 'the hard winter', 4); });
  if (c.y === y) return; if (c.y) { W.annals = W.annals || []; W.annals.push({ y: c.y, n: [W.annNow, W.annPrev].map(function (q) { return q && q.y === c.y && q.n; }).filter(Boolean)[0] || K.pick(['the quiet days', 'long evenings', 'small things', 'bread and stories', 'the good fire']) }); K.log(W, 'They have a name for the year that is gone: the year of ' + W.annals[W.annals.length - 1].n + '.', 'hope'); }
  c.y = y; c.lands = lands;
};

// ---- stronger help from the sky
K.DO.house = function (W) { // a whole house put right
  var hut = W.structs.filter(function (s) { return K.STRUCTS[s.type].roof; }), f = W.structs.filter(function (s) { return s.type === 'fire' && K.landAt(W, s.x, s.y) === K.landAt(W, W.agents[0].x, W.agents[0].y); }), c = K.structsOf(W, 'cache').filter(function (s) { return K.isHome(W, s); })[0];
  if (!hut.length && !f.length && !c) return 'They have no home to look after yet.'; hut.forEach(function (s) { s.roofHealth = 1; K.fx(W, 'build', s.x, s.y); }); f.forEach(function (s) { s.fuel = 1; });
  if (c) { c.inv = c.inv || []; var n = 0; while (c.inv.length < K.STRUCTS.cache.store && n++ < 14) c.inv.push(K.newItem(W, K.pick(['jerky', 'nut', 'jerky', 'grain', 'pine_nut']))); W.agents.forEach(function (a) { if (a.bmS[c.id]) a.bmS[c.id].n = c.inv.map(function (q) { return q.id; }); }); }
  each(W, function (a) { K.feel(a, 'joy', 0.5); K.feel(a, 'wonder', 0.4); a.sky.b = Math.min(1, a.sky.b + 0.08); a.thoughts.push({ t: W.t, text: 'The roof is whole. The fire is high. I did not do that.', k: 'sky' }); }); K.log(W, 'In one breath the roofs are whole, the fires are high' + (c ? ', and the store is full.' : '.'), 'sky'); return '';
};
K.DO.idea = function (W, a) { // it does not hint: it shows them
  if (a.asleep || a.down) return K.nameOf(W, a) + ' needs to be awake for this.'; var o = K.findOther(W, a), n = Object.keys(a.recipes).length;
  var c = K.RECIPES.filter(function (r) { return !a.recipes[r.id] && !r.needSky && r.id !== 'needle' && r.tier <= 2 + n / 8 && r.in.every(function (x) { return Object.keys(a.known.items).some(function (id) { return K.matches(id, x.t); }) || K.RECIPES.some(function (q) { return a.recipes[q.id] && K.recipeOutIds(q).some(function (id) { return K.matches(id, x.t); }); }); }); });
  if (!c.length) return K.nameOf(W, a) + ' already knows everything they could make with what they have. A new land would help.';
  c.sort(function (p, q) { return p.tier - q.tier; }); var r = K.pick(c.slice(0, 4)), ids = K.exampleIds(a, r) || r.in.map(function (x) { return Object.keys(K.ITEMS).find(function (id) { return K.matches(id, x.t); }); });
  a.recipes[r.id] = { conf: 0.7, gen: false, ex: ids, by: 'sky', t: W.t, uses: 0 }; if (K.dreamDef(r.id)) K.setDream(W, a, K.dreamDef(r.id)); else K.want(a, r.serves[0], 0.5);
  a.emote = { k: 'spark', t: W.t }; K.feel(a, 'wonder', 0.9); K.feel(a, 'pride', 0.4); a.sky.b = Math.min(1, a.sky.b + 0.1); K.remember(W, a, 'sky', 'I closed my eyes, and saw exactly how it is done: ' + r.hint + '.', 0.9, 0.9, { core: 1, subj: 'the picture in my head' }); K.log(W, K.nameOf(W, a) + ' stops walking. All at once, there it is, whole: ' + r.hint + '.', 'sky', a.idn); return '';
};
K.DO.wind = function (W) { if (W.wind > W.t) return 'The wind is already at their backs.'; W.wind = W.t + K.DAY * 3; each(W, function (a) { K.want(a, 'travel', 0.5); a.needs.energy = Math.min(1, a.needs.energy + 0.2); a.sky.b = Math.min(1, a.sky.b + 0.05); a.thoughts.push({ t: W.t, text: 'The wind has turned. It is blowing out to sea.', k: 'sky' }); }); K.log(W, 'The wind turns and steadies. For three days every crossing will be short.', 'sky'); return ''; };
K.DO.mild = function (W) { if (K.seasonOf(W.t) < 2) return 'Save this for the cold. It works in autumn and winter.'; if (W.mild > W.t) return 'The air is already soft.'; W.mild = W.t + K.DAY * 4; W.temp = K.calcTemp(W); each(W, function (a) { K.feel(a, 'joy', 0.4); a.needs.warmth = Math.min(1, a.needs.warmth + 0.3); a.sky.b = Math.min(1, a.sky.b + 0.06); }); K.log(W, 'The frost lets go. For four days the winter holds its breath.', 'sky'); return ''; };

var tick0 = K.worldTick;
K.worldTick = function (W) {
  var r = tick0(W); K.shelfTick(W); K.stairTick(W); K.lessonTick(W); K.ageTick(W); K.annalTick(W);
  if (K.has(W, 'quilt')) W.agents.forEach(function (a) { if (a.asleep && a.needs.warmth < 0.75 && K.isHome(W, a)) a.needs.warmth += 0.0009; });
  return r;
};

// ---- clearing out: what a better thing has replaced is taken apart, handed on or burned
var SPARE = { kiln: 1, rack: 1, bench: 1, quern: 1, snare: 2, bed: 1, shelter: 1, hammock: 1, chime: 1, raft: 1, cache: 1, cistern: 1, tent: 1 }, SCRAP = { bed: 'grass', hammock: 'cordage', shelter: 'stick', kiln: 'stone', rack: 'stick', bench: 'log', raft: 'log', quern: 'stone', cistern: 'stone', cache: 'reed', chime: 'shell' };
K.inUse = function (W, s) { return s.fuel > 0 || (s.inv || s.items || []).length > 0 || W.agents.some(function (a) { return a.sleepAt === s.id || a.act && (a.act.sid === s.id || a.act.st && a.act.st.sid === s.id && a.act.lk !== 'clear') || (a.plan || []).some(function (p) { return p.sid === s.id && p.k !== 'clear'; }); }); };
K.markOld = function (W) {
  var cnt = {}, huts = W.structs.filter(function (q) { return q.type === 'hut' && W.t - (q.t || 0) > K.DAY; });
  W.structs.filter(function (s) { return SPARE[s.type]; }).sort(function (p, q) { return (q.pad ? 1 : 0) - (p.pad ? 1 : 0) || ((q.inv || []).length > 0) - ((p.inv || []).length > 0) || (q.t || 0) - (p.t || 0); }).forEach(function (s) { // the newest is kept
    var ck = s.type + K.landAt(W, s.x, s.y); cnt[ck] = (cnt[ck] || 0) + 1;
    var past = (s.type === 'bed' || s.type === 'shelter' || s.type === 'hammock' || s.type === 'tent') && huts.some(function (q) { return K.dist(q.x, q.y, s.x, s.y) < 30 && K.sameLand(W, q.x, q.y, s.x, s.y); });
    if (cnt[ck] <= SPARE[s.type] && !past || W.t - (s.t || 0) < K.DAY) { delete s.old; return; }
    s.old = s.old || W.t;
    if (W.t - s.old > 5 * K.DAY && !K.inUse(W, s) && W.agents.every(function (a) { return K.dist(a.x, a.y, s.x, s.y) > 1.5; })) W.structs.splice(W.structs.indexOf(s), 1);
  });
  for (var i = W.structs.length - 1; i >= 0; i--) if (W.structs[i].type === 'sandcastle' && W.t - (W.structs[i].t || 0) > 2 * K.DAY) W.structs.splice(i, 1); // the tide
};
var GEAR = { paddle: 1, sail: 1, lantern: 1, spyglass: 1, needle: 1, tent: 1, quilt: 1, cloak: 1, sandals: 1, kite: 1, map: 1, book: 1, hook: 1, mirror: 1, torch: 1 };
K.outdone = function (inv, it) { // something else here does all that this does
  var D = K.ITEMS[it.id]; if (!D || D.carry || D.food > 0 || it.d || it.mail || it.sky || it.id.indexOf('r_') === 0) return false;
  var i = inv.indexOf(it), rest = inv.filter(function (q) { return q !== it; }), kinds = Object.keys(D.tool || {}), beats = function (q, p, mine) { return p > mine || p === mine && (q.id !== it.id || i < 0 || inv.indexOf(q) < i); };
  if (kinds.length) return kinds.every(function (k) { return rest.some(function (q) { return beats(q, K.toolPower(q.id, k), D.tool[k]) && (K.toolPower(q.id, k) > D.tool[k] || q.id === it.id); }); });
  if (K.hasTag(it.id, 'firestarter')) return rest.some(function (q) { return K.hasTag(q.id, 'firestarter') && beats(q, 1, 1); });
  if (it.id === 'pot' || it.id === 'bowl') return rest.filter(function (q) { return q.id === it.id && beats(q, 1, 1); }).length >= 2;
  return !!(GEAR[it.id] || K.hasTag(it.id, 'music')) && rest.some(function (q) { return q.id === it.id && beats(q, 1, 1); });
};
K.spareOf = function (W, a) { // what is in their hands and no longer earns its place there
  var r = a.amb && K.RID[a.amb.rid]; return a.inv.filter(function (it) { return W.t - (it.b || 0) > K.DAY * 0.5 && !(r && r.in.some(function (x) { return K.matches(it.id, x.t); })) && K.outdone(a.inv, it); });
};
K.litter = function (W, a) { // old tools left lying around the house
  if (!a.home) return null; var best = null, bd = 17; for (var k in W.gi) { var x = k % W.w, y = (k / W.w) | 0, d = K.dist(x, y, a.home.x, a.home.y); if (d < bd && W.gi[k].some(function (it) { return W.t - (it.gt || it.b || 0) > K.DAY * 0.3 && K.outdone(a.inv, it); })) { bd = d; best = { x: x, y: y }; } } return best;
};
K.clearSpot = function (W, a) {
  var s = null, sd = 46; W.structs.forEach(function (q) { var d = q.old ? K.dist(q.x, q.y, a.x, a.y) : 99; if (d < sd && K.sameLand(W, q.x, q.y, a.x, a.y) && !K.inUse(W, q)) { sd = d; s = q; } });
  if (s) return { x: s.x, y: s.y, sid: s.id }; var l = K.litter(W, a); if (l) return l; return K.spareOf(W, a).length ? { x: Math.round(a.x), y: Math.round(a.y), here: 1 } : null;
};
K.LIFE.clear = { name: 'Clear out old things', doing: 'clearing out what they have outgrown', done: function (W, a, act) {
  var st = act.st, o = K.findOther(W, a), s = st.sid && W.structs.find(function (q) { return q.id === st.sid; }), said = '', fire = W.structs.find(function (q) { return q.type === 'fire' && q.fuel > 0 && K.dist(q.x, q.y, a.x, a.y) < 24; });
  var use = function (id) { if (!id) return; if (fire && fire.fuel < 0.8 && (id === 'stick' || id === 'log')) fire.fuel = Math.min(1, fire.fuel + 0.25); else if (K.invFree(a) > 2) K.addInv(W, a, K.newItem(W, id)); }; // the good wood is used again
  if (s && s.old && !K.inUse(W, s)) {
    W.structs.splice(W.structs.indexOf(s), 1); W.agents.forEach(function (p) { delete p.bmS[s.id]; }); K.fx(W, 'poof', s.x, s.y); use(SCRAP[s.type]); said = 'the old ' + K.STRUCTS[s.type].name;
    if (K.once(W, 'cleared')) K.log(W, K.nameOf(W, a) + ' looks at ' + said + ', which nobody needs any more, and takes it apart. What is good in it gets used again.', 'hope', a.idn);
  } else {
    var key = K.idx(W, st.x, st.y), arr = W.gi[key] || []; if (!st.here) { arr.slice().forEach(function (it) { if (K.outdone(a.inv, it)) { arr.splice(arr.indexOf(it), 1); said = 'the old ' + K.iname(it); if (K.hasTag(it.id, 'tool')) use('stick'); } }); if (!arr.length) delete W.gi[key]; }
    K.spareOf(W, a).forEach(function (it) {
      if (a.inv.indexOf(it) < 0 || !K.outdone(a.inv, it)) return; a.inv.splice(a.inv.indexOf(it), 1); said = 'the old ' + K.iname(it);
      if (o && !o.down && K.dist(o.x, o.y, a.x, a.y) < 14 && K.invFree(o) > 0 && !K.outdone(o.inv, it) && !o.inv.concat(o.worn).some(function (q) { return q.id === it.id; })) { o.inv.push(it); if (K.once(W, 'handed')) K.log(W, K.nameOf(W, a) + ' has a better one now, and gives ' + said + ' to ' + K.nameOf(W, o) + '.', 'hope', a.idn); }
      else if (K.hasTag(it.id, 'tool')) use('stick');
    });
  }
  if (said) { W.cleared = (W.cleared || 0) + 1; K.feel(a, 'pride', 0.12); a.thoughts.push({ t: W.t, text: K.pick(['We do not need ' + said + ' any more.', 'Good. More room without ' + said + '.', said.charAt(0).toUpperCase() + said.slice(1) + ' did its work. Time to let it go.']), k: 'clear' }); }
} };
var goalsClear = K.goals;
K.goals = function (W, a) {
  var G = goalsClear(W, a), h = K.hourOf(W.t), n = a.needs, o = K.findOther(W, a);
  if (h > 7 && h < 19 && !(a.cool.clear > W.t) && !a.onIslet && K.isHome(W, a) && Math.min(n.food, n.water, n.warmth, n.energy) > 0.35 && !(o && o.goal && o.goal.g === 'l_clear')) {
    if (K.clearSpot(W, a)) { G.push({ g: 'l_clear', u: 1.25, why: 'this is only in the way now' }); G.sort(function (x, y) { return y.u - x.u; }); } else a.cool.clear = W.t + K.DAY * 0.1;
  }
  return G;
};
var lifeClear = K.lifePlan; K.lifePlan = function (W, a, g) {
  if (g.g !== 'l_clear') return lifeClear(W, a, g); a.cool.clear = W.t + K.DAY * 0.12; var c = K.clearSpot(W, a); if (!c) return null;
  return (c.here ? [] : [{ a: 'go', x: c.x, y: c.y, adj: true }]).concat([{ a: 'lact', k: 'clear', dur: c.sid ? 110 : 50, sid: c.sid, x: c.x, y: c.y, here: c.here }]);
};

// ---- who does what: he hunts, fishes, builds and brings it home; she gathers, plants, stores and cooks
K.alone = function (W, a) { var o = K.findOther(W, a); return !o || o.down || !K.sameLand(W, o.x, o.y, a.x, a.y); };
K.hunts = function (W, a) { return !a.look.fem || a.needs.food < 0.22 || K.alone(W, a); }; // nobody starves for the sake of a custom
K.askHunt = function (W, a, id) { var o = K.findOther(W, a); if (!o) return; a.asks = { id: id, t: W.t }; o.desires.hunt = Math.max(o.desires.hunt || 0, 0.8); };
K.huntPlan = function (W, a) {
  var r = a.beasts.rabbit; if (K.bestTool(a, 'hunt') > 0 && r && W.t - r.t < K.DAY && W.animals.some(function (an) { return an.k === 'rabbit' && an.tame == null && !(an.trust > 0.5) && K.sameLand(W, an.x, an.y, a.x, a.y) && K.dist(an.x, an.y, a.x, a.y) < 13; })) return [{ a: 'hunt', k: 'rabbit' }];
  return K.bestTool(a, 'fish') >= 0.8 && a.beasts.fish ? K.planFish(W, a) : null; // not with a pointed stick, all day, for nothing
};
var HIS = { industry: 1.25, homestead: 1.2, repair: 1.3, work: 1.15, snare: 1.4, stock: 0.6, collect: 0.6, garden: 0.35, cookdish: 0.5 }, HERS = { stock: 1.35, collect: 1.5, garden: 1.6, cookdish: 1.5, industry: 0.55, homestead: 0.8, repair: 0.6, work: 0.85, snare: 0.4, hunt: 0, fish: 0 };
var goalsRole = K.goals;
K.goals = function (W, a) {
  var G = goalsRole(W, a), n = a.needs, o = K.findOther(W, a), alone = K.alone(W, a), T = a.look.fem ? HERS : HIS, sun = K.sunOf(W.t);
  if (alone || n.food < 0.22) return G; // on their own they do whatever keeps them alive
  G = G.filter(function (g) { if (T[g.g] != null) g.u *= T[g.g]; return g.u > 0; });
  if (!a.look.fem && sun > 0.25 && !a.onIslet && Math.min(n.water, n.warmth, n.energy) > 0.35 && n.food > 0.42 && K.invFree(a) > 1 && !/storm/.test(W.weather.k)) {
    var meat = a.inv.filter(function (it) { return it.id === 'meat_raw' || it.id === 'fish_raw' || it.id === 'meat_cooked' || it.id === 'fish_cooked'; }).length;
    if (meat < 3 && !(a.cool.provide > W.t) && K.bestTool(a, 'hunt') + K.bestTool(a, 'fish') > 0) G.push({ g: 'provide', u: 1 + (1 - Math.min(n.food, o.needs.food)) * 0.6 + (a.goal && a.goal.g === 'provide' ? 0.2 : 0), why: 'meat for both of them' });
    if (K.bestTool(a, 'hunt') < 1 && !(a.cool.arm > W.t)) {
      if (a.recipes.spear) G.push({ g: 'make', u: 1.3, why: 'a man who hunts needs a spear', data: 'spear', arm: 1 });
      else { K.want(a, 'hunt', 0.002); var hm = W.folk && W.folk.pl[0]; if (hm && K.isHome(W, a) && K.Folk.at(W, hm).some(function (p) { return !p.f && p.ag == null && K.Folk.age(W, p) > 16; })) { a.recipes.spear = { conf: 0.9, gen: true, ex: ['stick', 'sharp_flint', 'cordage'], by: 'other', t: W.t, uses: 0 }; K.log(W, 'The men of the family show ' + K.nameOf(W, a) + ' how they make a spear.', 'hope', a.idn); } }
    }
  }
  if (!a.look.fem && !o.asleep) {
    var q = o.asks && W.t - o.asks.t < K.DAY * 3 && a.inv.find(function (it) { return it.id === o.asks.id; }), catches = a.inv.filter(function (it) { return /^(meat|fish)_(raw|cooked)$/.test(it.id) && !it.given; }), m = catches.length && n.food > 0.3 && K.invFree(o) > 0 && (catches.length > 1 || o.needs.food < 0.8) && (catches.find(function (it) { return /cooked/.test(it.id); }) || catches[0]);
    if ((q || m) && !(a.cool.bring > W.t)) G.push({ g: 'gift', u: 1.3, why: q ? K.nameOf(W, o) + ' asked for it' : 'bringing home what was caught', data: q || m });
  }
  G.sort(function (x, y) { return y.u - x.u; }); return G;
};
var planRole = K.makePlan;
K.makePlan = function (W, a, g) {
  if (g.g === 'provide') {
    a.cool.provide = W.t + K.DAY * 0.2; var raw = a.inv.filter(function (it) { return it.id === 'meat_raw' || it.id === 'fish_raw'; })[0], fire = raw && a.recipes.cook && K.findStation(W, a, 'fire', K.simOf(a));
    if (fire && K.dist(fire.x, fire.y, a.x, a.y) < 24) return [{ a: 'go', x: fire.x, y: fire.y, adj: true }, { a: 'craft', rid: 'cook', ids: [raw.id] }];
    return K.huntPlan(W, a);
  }
  if (g.arm) a.cool.arm = W.t + K.DAY * 0.25;
  var p = planRole(W, a, g); if (g.g === 'gift') { a.cool.bring = W.t + K.DAY * 0.08; var o = K.findOther(W, a); if (p && o && o.asks && g.data && g.data.id === o.asks.id) o.asks = null; }
  if (p && !K.hunts(W, a) && p.some(function (s) { return s.a === 'hunt' || s.a === 'fish'; })) { K.askHunt(W, a, p.some(function (s) { return s.a === 'fish'; }) ? 'fish_raw' : 'hide'); return null; }
  return p;
};
})();
