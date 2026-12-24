// Motes — what the rest of the world is for. Every land has one thing that grows or lies nowhere near home, and each of
// those things changes life there. Some of it runs out, so there is always a reason to go back.
(function () {
'use strict';
var K = window.K;
// id, what stands there, what they carry home, what it becomes, what else it takes, how many days it lasts (0: for good), which kind of land suits it
var L = [
  ['ember', 'soapstone ledge', 'soapstone', 'warming stones', 'leather', 0, 'any', ['rocks', '#8a9a8c', '#c4d0c2'], 'A ledge of smooth grey stone, soft enough to cut with a knife. Left by the fire, a piece of it stays hot until morning.', 'taking the fire to bed', 'A hot stone wrapped in leather goes in every pocket. The cold cannot get all the way in any more.'],
  ['silk', 'mulberry tree', 'wild silk', 'silk sail', 'rope', 0, 'warm', ['tree', '#4f9a4a', '#f2ead0'], 'A tree full of pale cocoons. Pull one end, and a single thread comes away, on and on, stronger than any grass.', 'a sail that weighs nothing', 'The silk sail fills at the smallest breath of wind, and the sea is suddenly smaller.'],
  ['black', 'ebony tree', 'ebony', 'walking staffs', 'binding', 0, 'warm', ['tree', '#2f4a34', '#1c1a22'], 'A tree with a black heart. The wood is so heavy that it sinks, and it takes all day to cut one branch.', 'something to lean on that never breaks', 'With an ebony staff in the hand, every path is shorter.'],
  ['amber', 'bayberry thicket', 'bayberry wax', 'candles', 'cordage', 0, 'any', ['bush', '#5a7a4a', '#c8d4c0'], 'Low bushes with waxy grey berries. Boiled, the wax floats to the top, and it smells of green.', 'a small flame that lasts all night', 'Candles. They burn slow and steady, and the night stands further off.'],
  ['silver', 'old mountain spruce', 'singing spruce', 'harp', 'cordage', 0, 'cold', ['pine', '#2f5a4a', '#8a6a44'], 'A spruce that grew so slowly that its wood rings when it is knocked. They knock on it again and again.', 'a voice made of strings', 'The harp is finished. It is played, and the evening forgets to end.'],
  ['spice', 'pepper vines', 'peppercorns', 'spice jar', 'pot', 26, 'hot', ['bush', '#3f7a3a', '#c8402a'], 'A vine hung with little red strings. One seed on the tongue, and everything is louder.', 'food that bites back', 'With pepper in the pot, a little food goes a long way.'],
  ['bean', 'coffee bushes', 'coffee beans', 'morning drink', 'drink', 22, 'hot', ['bush', '#2f6a34', '#c83a3a'], 'Bushes with bright red cherries, and in each one two hard beans. After chewing one, there is no thought of sleep.', 'a drink that wakes the sun', 'The beans are roasted and boiled. The morning drink goes round, and nobody is tired.'],
  ['geode', 'lavender hillside', 'lavender', 'lavender pillows', 'soft', 0, 'warm', ['flowers', '#8a6ac8', '#5a7a4a'], 'A whole hillside of purple flowers, loud with bees. They lie down in it, and wake up two hours later.', 'sleeping in that hillside every night', 'Lavender under their heads. They sleep like children.'],
  ['moss', 'peat bog', 'bog moss', 'moss bandages', 'cordage', 34, 'cold', ['bush', '#8aa84a', '#c8705a'], 'Deep, springy moss that drinks water like nothing else. Pressed on a cut, it stays clean and closes.', 'something that heals what hurts', 'There are dry moss bandages in the hut now. Cuts close before evening.'],
  ['feather', 'eider nests', 'eider down', 'down capes', 'cordage', 0, 'cold', ['nest', '#8a7a62', '#f4f0e8'], 'Sea ducks nest here by the hundred, and line every nest with their own down. A handful weighs nothing, and is warm at once.', 'being as warm as a duckling', 'Capes full of down. The wind goes around them.'],
  ['echo', 'beach of great conches', 'great conch', 'calling horns', 'cordage', 0, 'hot', ['shell', '#f0c8a8', '#e88a7a'], 'Shells as long as an arm. With the tip knocked off and a good breath, one of them can be heard across a whole bay.', 'calling each other from any distance', 'One horn each. Wherever they are, one long note says: I am here.'],
  ['float', 'balsa trees', 'balsa wood', 'light pack frames', 'rope', 0, 'hot', ['tree', '#6aa84a', '#e8dcc0'], 'Tall pale trees, and the wood weighs almost nothing. One of them lifts a whole log overhead and laughs.', 'a load that weighs half', 'The new frames sit high on their backs. They can carry far more, and walk upright.'],
  ['frost', 'bank of white clay', 'white clay', 'cool jars', 'sand', 0, 'any', ['rocks', '#e4ddd0', '#b8aa98'], 'White clay, finer than any at home. A wet jar of it stands in the sun, and the water inside is cold.', 'keeping summer food until spring', 'One jar inside another, with wet sand between. What goes in stays cool, and nothing in the store will spoil again.'],
  ['gourd', 'wild yam vines', 'yam roots', 'yam patch', 'dig', 40, 'hot', ['bush', '#5a8a3a', '#a86a3a'], 'Heart-shaped leaves everywhere, and under every one a root as big as a foot.', 'one plant that could feed two', 'The yams have taken, just outside the hut. There is always something to dig up.'],
  ['wool', 'flock of wild sheep', 'thick wool', 'wool coats', 'binding', 0, 'cold', ['wool', '#f0ebe0', '#5a4a40'], 'Shaggy sheep, not shy at all. Their winter wool is coming loose, and hangs on every thorn.', 'wearing what the sheep wear', 'In wool, winter is only weather.'],
  ['honey', 'sugar cane', 'sweet cane', 'syrup', 'pot', 24, 'hot', ['reeds', '#a8b84a', '#e8dca0'], 'Tall cane, twice their height. Chew it, and it is sweeter than any fruit.', 'something sweet all winter', 'A jar of syrup on the shelf. One spoon each, and every quarrel looks small.'],
  ['window', 'cliff of mica', 'clear mica', 'window', 'wood', 0, 'any', ['rocks', '#b8b0a0', '#f4f0e0'], 'The rock here peels apart in sheets, thin as leaves, and light shines straight through them.', 'seeing the morning without going out', 'There is a window in the hut now, and the first light comes all the way in.'],
  ['paint', 'ochre cliffs', 'red and yellow ochre', 'painted walls', 'pot_water', 0, 'any', ['rocks', '#c8603a', '#e8b04a'], 'Cliffs in red and yellow and brown. It comes off on their hands, and it does not wash out.', 'a house with their story on it', 'They have painted the whole story on the walls: the grass, the raft, the light.']
];
K.RICH = {}; K.RICHES = L.map(function (r) {
  var d = { id: r[0], ob: 'rich_' + r[0], obn: r[1], it: 'r_' + r[0], itn: r[2], rid: 'rm_' + r[0], out: r[3], with: r[4], days: r[5], clime: r[6], look: r[7], see: r[8], d: r[9], line: r[10] }; K.RICH[d.id] = d;
  K.OBJ_NAMES[d.ob] = d.obn; K.SOURCES[d.ob] = []; K.BLOCKS[d.ob] = 1; var ic = d.look[0] === 'reeds' ? 'reed' : d.look[0] === 'shell' ? 'shell' : /tree|pine|wool/.test(d.look[0]) ? 'fiber' : d.look[0] === 'nest' ? 'feather' : 'lump', col = d.look[0] === 'nest' ? d.look[2] : d.look[1];
  K.ITEMS[d.it] = { id: d.it, name: d.itn, tags: ['rich_' + d.id], icon: [ic, col, d.look[2]], val: 15 }; K.ITEMS[d.rid] = { id: d.rid, name: d.out, tags: ['richmade'], icon: ['relic', col, d.look[2]], val: 3 };
  var rec = { id: d.rid, in: [{ t: d.it, n: 2 }], tool: [], out: d.rid, tm: 160, serves: ['travel'], hint: d.d, tier: 5, rich: 1 }; if (d.with === 'dig') rec.tool = ['dig']; else rec.in.push({ t: d.with, n: 1 }); K.RECIPES.push(rec); K.RID[rec.id] = rec; K.DREAMS.push({ rid: d.rid, d: d.d, t: 5, need: d.ob });
  return d;
});
K.ITEMS.gourd = { id: 'gourd', name: 'yam', tags: ['food', 'root'], icon: ['lump', '#a86a3a', '#d8a070'], food: 0.3, val: 4, spoil: 9 };
if (K.recipeName0 == null) { K.recipeName0 = K.recipeName; K.recipeName = function (r) { return r && r.rich ? 'making ' + K.withArt(K.ITEMS[r.out].name) : K.recipeName0.apply(this, arguments); }; }

// which land has which: the nearest lands are all different, and it is the same every time for the same world
K.richOf = function (W, id) {
  if (!W.lands || !W.lands[id] || id === W.homeLand) return null; var c = K._rich;
  if (!c || c.L !== W.lands) {
    c = K._rich = { L: W.lands, by: {} }; var h = W.lands[W.homeLand], ls = W.lands.filter(function (q) { return q && q.id !== W.homeLand; }).sort(function (p, q) { return K.gdist(W, h.x, h.y, p.x, p.y) - K.gdist(W, h.x, h.y, q.x, q.y) || p.id - q.id; }), pool = [];
    ls.forEach(function (q) {
      if (!pool.length) pool = K.RICHES.slice().sort(function (x, y) { return K.hash2((W.seed || 7) % 9973 + K.RICHES.indexOf(x) * 31, 5) - K.hash2((W.seed || 7) % 9973 + K.RICHES.indexOf(y) * 31, 5); });
      var lt = K.latTemp(W, q.y), cl = lt < -5 ? 'cold' : lt > 4 ? 'hot' : 'warm', i = pool.findIndex(function (r) { return r.clime === cl || r.clime === 'warm' && cl === 'hot'; }); if (i < 0) i = pool.findIndex(function (r) { return r.clime === 'any'; }); if (i < 0) i = 0; c.by[q.id] = pool.splice(i, 1)[0].id;
    });
  }
  return K.RICH[c.by[id]] || null;
};
K.richPut = function (W, id, a) { // it is put down the first time somebody lands, a walk from the shore
  W.rich = W.rich || {}; if (W.rich[id]) return W.rich[id]; var d = K.richOf(W, id); if (!d || W.t - (a.landT || 0) < 30) return null; var small = K.landSmall(W, id), best = null, bs = -1;
  for (var q = 0; q < 400; q++) { var p = K.spotNear(W, Math.round(a.x), Math.round(a.y), small ? 14 : 24), i = K.idx(W, p.x, p.y), e = K.dist(p.x, p.y, a.x, a.y); if (!K.inb(W, p.x, p.y) || W.land[i] !== id || !K.walkable(W, p.x, p.y) || W.obj[i] && !/flowers|tallgrass|herb/.test(W.obj[i].k) || K.structAt(W, p.x, p.y) || e < 3 || !K.sparesWay(W, p.x, p.y, K.solids(W))) continue; var s = small ? e : 24 - Math.abs(e - 13); if (s > bs && K.reachable(W, a.x, a.y, p.x, p.y)) { bs = s; best = p; } }
  if (!best) return null; K.setObj(W, best.x, best.y, d.ob); return W.rich[id] = { k: d.id, x: best.x, y: best.y, t: -1e9 };
};
K.richReady = function (W, r) { return W.t - r.t > K.DAY * 9; };
K.richWant = function (W, a) { // what they would cross the sea for: something known that they have run out of, or never made
  var o = K.findOther(W, a), best = null, bs = 1e9; if (!W.rich) return null;
  for (var id in W.rich) { var r = W.rich[id], d = K.RICH[r.k]; if (!r.seen || !K.richReady(W, r) || K.has(W, d.rid) || W.agents.reduce(function (n, p) { return n + K.invCount(p, d.it); }, (W.shelf || []).filter(function (z) { return z.id === d.it; }).length) >= 2) continue; var q = W.lands[id], e = K.gdist(W, a.x, a.y, q.x, q.y) - (a.amb && a.amb.rid === d.rid || o && o.amb && o.amb.rid === d.rid ? 60 : 0); if (e < bs) { bs = e; best = { land: +id, d: d }; } }
  return best;
};
var next0 = K.nextLand;
K.nextLand = function (W, a) { // new country, or something they need: about even
  var w = K.isHome(W, a) ? K.richWant(W, a) : null; if (w && w.land !== K.landAt(W, a.x, a.y) && (K.hash2(K.dayOf(W.t), 77) < 0.6)) { var ly = W.lands[w.land].y; if (K.latTemp(W, ly) > (K.warmEnough(a) ? -13 : -6)) return W.lands[w.land]; }
  return next0(W, a);
};

// ---- finding it, taking it
K.LIFE.reap = { name: 'Gather something rare', doing: 'gathering something rare', done: function (W, a, act) {
  var r = W.rich && W.rich[act.st.land]; if (!r || !K.richReady(W, r)) return; var d = K.RICH[r.k], o = K.findOther(W, a), near = o && !o.down && K.dist(o.x, o.y, a.x, a.y) < 9; r.t = W.t;
  for (var i = 0; i < (K.perilOf && K.perilOf(W, act.st.land) ? 5 : 3); i++) { var g = K.newItem(W, d.it); g.mail = 1; a.inv.push(g); } K.firstHandle(W, a, d.it); if (near) K.firstHandle(W, o, d.it); W.agents.forEach(function (p) { p.known.kinds[d.ob] = p.known.kinds[d.ob] || 1; });
  K.feel(a, 'joy', 0.4); K.feel(a, 'pride', 0.3); K.fun(a, 0.25, 0.3); a.emote = { k: 'spark', t: W.t };
  K.log(W, K.nameOf(W, a) + ' packs as much ' + d.itn + ' as the bag will hold. There is none of it at home.', 'make', a.idn);
  if (!K.has(W, d.rid) && !(a.amb && a.amb.work)) K.setDream(W, a, K.dreamDef(d.rid));
} };
var goals0 = K.goals;
K.goals = function (W, a) {
  var G = goals0(W, a), id = K.landAt(W, a.x, a.y), n = a.needs, r = W.rich && W.rich[id], w;
  if (r && r.seen && K.richReady(W, r) && !a.asleep && K.sunOf(W.t) > 0.1 && n.food > 0.22 && n.water > 0.22 && n.warmth > 0.25 && !(a.cool.reap > W.t) && !W.agents.some(function (p) { return p !== a && p.goal && p.goal.g === 'reap'; }) && a.inv.length < 15) G.push({ g: 'reap', u: 2.1, why: 'there is nothing like it at home' });
  for (var i = 0; i < G.length; i++) if (G[i].g === 'odyssey' && K.isHome(W, a) && (w = K.richWant(W, a)) && K.nextLand(W, a) === W.lands[w.land]) { G[i].u += 0.3; G[i].why = 'the ' + w.d.itn + ' is on ' + K.landName(W, w.land); }
  G.sort(function (x, y) { return y.u - x.u; }); return G;
};
var plan0 = K.makePlan;
K.makePlan = function (W, a, g) {
  if (g.g === 'reap') { var id = K.landAt(W, a.x, a.y), r = W.rich && W.rich[id]; return r ? [{ a: 'go', x: r.x, y: r.y, adj: true }, { a: 'lact', k: 'reap', dur: 130, land: id }] : null; }
  return plan0(W, a, g);
};

// what is in the bag from far away is what they dream of next
K.richHave = function (W, a, r) { return K.invCount(a, r.it) + (K.isHome(W, a) ? (W.shelf || []).filter(function (q) { return q.id === r.it; }).length : 0); };
var pick0 = K.pickDream; K.pickDream = function (W, a) { var d = K.RICHES.find(function (r) { return K.richHave(W, a, r) >= 2 && !K.has(W, r.rid); }); return d ? K.dreamDef(d.rid) : pick0(W, a); };
var work0 = K.maybeWork; K.maybeWork = function (W, a) { if (!K.workOf(W) && K.RICHES.some(function (r) { return K.richHave(W, a, r) >= 2 && !K.has(W, r.rid); })) return false; return work0(W, a); };

// ---- what it does for them once it is made
var on = K.richOn = function (W, id) { return !!(W.richOn && W.richOn[id] > W.t); };
var cap0 = K.invCap; K.invCap = function (a) { return cap0(a) + (K.W0 && on(K.W0, 'float') ? 5 : 0); };
K.pace = function (W) { return (on(W, 'black') ? 1.12 : 1); };
var see0 = K.visionR; K.visionR = function (W, a) { var r = see0(W, a); return r < 5 && on(W, 'amber') ? r + 2.5 : r; };
var warm0 = K.warmEnough; K.warmEnough = function (a) { return warm0(a) || !!K.W0 && on(K.W0, 'wool'); };
var sail0 = K.startSail; K.startSail = function (W, a, st) { var r = sail0(W, a, st); if (a.act && a.act.k === 'sail' && a.act.long && !a.act.passenger && on(W, 'silk')) { a.act.dur = Math.max(60, Math.round(a.act.dur * 0.75)); a.act.silk = 1; } return r; };
var spoil0 = K.spoilTick; K.spoilTick = function (W) { if (on(W, 'frost')) W.structs.forEach(function (s) { if (s.type === 'cache' && s.inv) s.inv.forEach(function (it) { it.b += 200; }); }); return spoil0(W); };
K.richTick = function (W) {
  K.W0 = W; var t = W.t;
  if (t % 10 === 5) W.agents.forEach(function (a) { // coming upon it
    var id = K.landAt(W, a.x, a.y); if (!id || id === W.homeLand || a.asleep || a.act && a.act.k === 'sail') return; var r = K.richPut(W, id, a); if (!r || r.seen || K.dist(a.x, a.y, r.x, r.y) > Math.max(6, K.visionR(W, a))) return;
    var d = K.RICH[r.k], o = K.findOther(W, a); r.seen = t; W.richN = (W.richN || 0) + 1; K.log(W, d.see, 'wonder', a.idn); a.thoughts.push({ t: t, text: d.see, k: 'marvel' });
    [a, o].forEach(function (p) { if (!p || p.down || p !== a && !K.sameLand(W, p.x, p.y, a.x, a.y)) return; p.known.kinds[d.ob] = p.known.kinds[d.ob] || 1; K.feel(p, 'wonder', 0.8); p.needs.novelty = 1; K.remember(W, p, 'marvel', 'On ' + K.landName(W, id) + ' there is ' + d.itn + '. I have seen it nowhere else.', 0.7, 0.9, { core: 1, subj: 'the ' + d.itn }); }); a.emote = { k: '!', t: t };
  });
  if (t % 50 === 25) {
    W.richOn = W.richOn || {}; K.RICHES.forEach(function (d) {
      var made = K.has(W, d.rid), live = W.richOn[d.id];
      if (made && !live) { W.richOn[d.id] = d.days ? t + K.DAY * d.days : 1e12; if (W.shelf && !d.days) W.shelf = W.shelf.filter(function (q) { return q.id !== d.it; }); W.agents.forEach(function (a) { for (var i = a.inv.length - 1; i >= 0; i--) if (a.inv[i].id === d.rid || !d.days && a.inv[i].id === d.it) a.inv.splice(i, 1); K.feel(a, 'joy', 0.4); }); K.log(W, d.line, 'hope'); if (K.once(W, 'r_' + d.id) && K.yearMark) K.yearMark(W, 'the ' + d.out, 4); }
      else if (live && live <= t) { delete W.richOn[d.id]; W.agents.forEach(function (a) { if (a.made) delete a.made[d.rid]; K.want(a, 'travel', 0.3); }); var lid = Object.keys(W.rich || {}).find(function (q) { return W.rich[q].k === d.id; }); K.log(W, 'The last of the ' + d.itn + ' is gone.' + (lid ? ' They both know where there is more: across the sea, on ' + K.landName(W, +lid) + '.' : ''), 'note'); }
    });
    W.agents.forEach(function (a) {
      if (a.down) return; var n = a.needs, up = function (k, v, to) { if (n[k] < to) n[k] = Math.min(to, n[k] + v); };
      if (on(W, 'ember')) up('warmth', 0.02, 0.4); if (on(W, 'wool')) up('warmth', 0.012, 0.5); if (on(W, 'feather')) up('warmth', 0.012, 0.45); if (on(W, 'spice')) up('food', 0.0016, 0.8); if (on(W, 'bean') && !a.asleep) up('energy', 0.004, 0.7);
      if (on(W, 'silver')) up('fun', 0.004, 0.6); if (on(W, 'echo')) up('social', 0.004, 0.55); if (on(W, 'moss')) { up('health', 0.012, 1); a.sick = Math.max(0, a.sick - 0.01); } if (on(W, 'geode') && a.asleep && K.isHome(W, a)) { up('energy', 0.01, 1); a.em.fear *= 0.9; }
      if (on(W, 'honey')) { a.om.grudge = Math.max(0, (a.om.grudge || 0) - 0.01); up('fun', 0.002, 0.7); } if ((on(W, 'window') || on(W, 'paint')) && K.isHome(W, a)) { up('novelty', 0.004, 0.55); a.em.sad *= 0.97; }
    });
  }
  if (on(W, 'gourd') && t % 1800 === 900) { var h = W.structs.find(function (s) { return s.type === 'hut' && K.isHome(W, s); }), sp = h && K.freeNear(W, h.x, h.y, 4, function (x, y) { return K.walkable(W, x, y) && !K.structAt(W, x, y) && !W.obj[K.idx(W, x, y)]; }), c = 0; if (sp && sp.length) { for (var i in W.gi) W.gi[i].forEach(function (it) { if (it.id === 'gourd') c++; }); if (c < 5) { var s = K.pick(sp); K.dropItem(W, s[0], s[1], K.newItem(W, 'gourd')); } } }
};
var tick0 = K.worldTick;
K.worldTick = function (W) { K.W0 = W; var r = tick0(W); K.richTick(W); return r; };
})();
