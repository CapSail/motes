'use strict';
// Motes — what the sky can give, and what it can do down here. No screen code in this file: it runs in tests too.

// ---- gifts. A gift is a small pile, not one thing, and whoever picks it up gets an idea from it.
K.GIFTS = [
  { g: 'Food', id: 'feast', name: 'A feast', c: 2, pic: 'pot_stew', items: ['bread', 'fish_cooked', 'apple', 'apple', 'honey', 'berry_gold', 'berry_gold', 'meat_cooked'], note: 'Enough for a day or two', say: 'A whole feast floats down from the sky' },
  { g: 'Food', id: 'fruit', name: 'Fruit', c: 1, pic: 'apple', items: ['apple', 'apple', 'berry_gold', 'berry_blue', 'cherry'], note: 'Sweet, and always safe', say: 'Fruit tumbles out of a clear sky' },
  { g: 'Food', id: 'fish', name: 'Three fish', c: 1, pic: 'fish_raw', items: ['fish_raw', 'fish_raw', 'fish_raw'], note: 'Better cooked', say: 'It has rained fish. Three of them' },
  { g: 'Food', id: 'farm', name: 'Grain and salt', c: 1, pic: 'grain', items: ['grain', 'grain', 'grain', 'grain', 'salt'], note: 'To grind, bake or plant', say: 'A sheaf of grain drifts down' },
  { g: 'To build with', id: 'wood', name: 'Logs', c: 1, pic: 'log', items: ['log', 'log', 'log', 'log'], note: 'Most of a hut', say: 'Four logs come down as softly as leaves' },
  { g: 'To build with', id: 'weave', name: 'Reeds and vine', c: 1, pic: 'reed', items: ['reed', 'reed', 'reed', 'reed', 'vine', 'vine'], note: 'Roofs, rope and baskets', say: 'Reeds and vines settle onto the grass' },
  { g: 'To build with', id: 'stone', name: 'Stone and flint', c: 1, pic: 'flint', items: ['flint', 'flint', 'stone', 'stone', 'stone', 'stick'], note: 'Tools and firestones', say: 'Good stones land in a neat heap' },
  { g: 'To build with', id: 'clay', name: 'Clay', c: 1, pic: 'clay', items: ['clay', 'clay', 'clay', 'clay', 'clay', 'grass'], note: 'Pots, bricks, a kiln', say: 'Wet clay thumps down, already soft' },
  { g: 'To build with', id: 'ore', name: 'Copper and coal', c: 2, pic: 'copper_ore', items: ['copper_ore', 'copper_ore', 'copper_ore', 'charcoal', 'charcoal', 'charcoal'], note: 'The way to metal', say: 'Green rock and black wood fall from the sky' },
  { g: 'To build with', id: 'hide', name: 'Soft hides', c: 1, pic: 'hide', items: ['hide', 'hide', 'cordage'], note: 'A cloak, a drum, sandals', say: 'Two soft hides drift down' },
  { g: 'Finished things', id: 'axe', name: 'Stone axe', c: 2, pic: 'stone_axe', items: ['stone_axe'], note: 'Trees come down faster', say: 'An axe comes down and stands in the ground' },
  { g: 'Finished things', id: 'cloak', name: 'Two cloaks', c: 3, pic: 'cloak', items: ['cloak', 'cloak'], note: 'Warm all winter, one each', say: 'Two warm cloaks float down, side by side' },
  { g: 'Finished things', id: 'sandals', name: 'Two pairs of sandals', c: 3, pic: 'sandals', items: ['sandals', 'sandals'], note: 'They walk faster', say: 'Two pairs of sandals land without a sound' },
  { g: 'Finished things', id: 'rod', name: 'Fishing line', c: 2, pic: 'fishing_rod', items: ['fishing_rod'], note: 'Fish at last', say: 'A line and a hook come down on the wind' },
  { g: 'Finished things', id: 'music', name: 'A flute', c: 1, pic: 'flute', items: ['flute'], note: 'Evenings will never be the same', say: 'A reed flute falls, humming as it comes' },
  { g: 'Finished things', id: 'lantern', name: 'A lantern', c: 3, pic: 'lantern', items: ['lantern'], note: 'Light for dark places', say: 'A small light comes down slowly and stays lit' },
  { g: 'Finished things', id: 'crowns', name: 'Two flower crowns', c: 1, pic: 'crown', items: ['crown', 'crown'], note: 'For no reason at all', say: 'Two crowns of flowers come down together' },
  { g: 'Living things', id: 'tree', name: 'A fruit tree', c: 2, pic: 'apple_baked', grow: 'tree_fruit', note: 'Full grown, and it stays', say: 'A fruit tree stands where there was only grass' },
  { g: 'Living things', id: 'berries', name: 'Berry bushes', c: 2, pic: 'berry_red', grow: 'bush_gold', n: 4, note: 'Four bushes, forever', say: 'Four berry bushes have grown in a breath' },
  { g: 'Living things', id: 'meadow', name: 'Wildflowers', c: 1, pic: 'flower', grow: 'flowers', n: 9, note: 'A patch of colour', say: 'Flowers open all at once across the ground' },
  { g: 'Living things', id: 'rabbit', name: 'A gentle rabbit', c: 2, pic: 'hide', em: '🐇', beast: 'rabbit', note: 'It is not afraid of them', say: 'A small rabbit looks around, not afraid of anything' }
];
K.GIFT = {}; K.GIFTS.forEach(function (g) { K.GIFT[g.id] = g; });
K.GIFT_MAX = 9;
K.addGifts = function (W, n) { W.gifts = Math.min(K.GIFT_MAX, (W.gifts || 0) + n); };
// near (x,y), free squares, nearest first
K.freeNear = function (W, x, y, r, ok) {
  var l = []; for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) { var X = x + dx, Y = y + dy, d = Math.hypot(dx, dy); if (d <= r + 0.3 && ok(X, Y)) l.push([X, Y, d]); }
  return l.sort(function (p, q) { return p[2] - q[2]; });
};
// returns '' when it worked, or the reason it could not
K.giveGift = function (W, id, x, y) {
  var g = K.GIFT[id], land = K.landAt(W, x, y), got = [];
  if (W.gifts < g.c) return 'That takes ' + g.c + ' gifts. More gather in the morning.';
  if (!K.inb(W, x, y) || K.isWater(W, x, y)) return 'It needs to land on solid ground.';
  if (g.grow) {
    var sp = K.freeNear(W, x, y, g.n > 1 ? 3 : 2, function (X, Y) { return K.walkable(W, X, Y) && !K.objAt(W, X, Y) && !K.structAt(W, X, Y) && K.buildable(W, X, Y) && !W.agents.some(function (a) { return Math.round(a.x) === X && Math.round(a.y) === Y; }); });
    if (g.grow !== 'flowers') sp = sp.filter(function (p, i) { return i === 0 || (p[0] + p[1]) % 2 === (sp[0][0] + sp[0][1]) % 2; }); // never a wall of bushes
    if (!sp.length) return 'Nothing can grow just there. Try open ground.';
    sp.slice(0, g.n || 1).forEach(function (p, i) { var k = g.id === 'berries' ? ['bush_gold', 'bush_red', 'bush_blue', 'bush_gold'][i] : g.grow, o = K.setObj(W, p[0], p[1], k); if (K.REGROW[k]) o.f = K.REGROW[k][1]; });
  } else if (g.beast) {
    if (!K.walkable(W, x, y)) return 'It needs open ground.';
    var an = { id: W.nid++, k: g.beast, x: x, y: y, tx: x, ty: y, t: 40, trust: 0.75, calm: W.t + K.DAY }; W.animals.push(an);
  } else {
    var spots = K.freeNear(W, x, y, 2, function (X, Y) { return K.walkable(W, X, Y) && K.landAt(W, X, Y) === land && !K.structAt(W, X, Y); });
    if (!spots.length) return 'There is no room for it there.';
    g.items.forEach(function (it, i) { var s = spots[Math.floor(i / 2) % spots.length], n = K.newItem(W, it); n.sky = 1; K.dropItem(W, s[0], s[1], n); got.push({ x: s[0], y: s[1], id: it }); });
  }
  W.gifts -= g.c; K.fx(W, 'gift', x, y); W.gaveN = (W.gaveN || 0) + 1;
  K.event(W, 'gift', x, y, { id: g.items ? g.items[0] : g.pic, name: g.name.toLowerCase(), pile: 1 });
  K.log(W, g.say + '.', 'sky');
  // everyone on this land who is up sees it come down, and goes to look; sleepers find it in the morning
  var near = W.agents.filter(function (a) { return !a.down && K.sameLand(W, a.x, a.y, x, y) && K.dist(a.x, a.y, x, y) < 60; });
  near.forEach(function (a, i) {
    a.gifts = a.gifts || []; got.forEach(function (q, j) { if (near.length < 2 || g.items.length < 2 || j % 2 === i % 2) a.gifts.push(q); }); a.gifts = a.gifts.slice(-8); a.giftT = W.t;
    if (!got.length && !a.asleep) K.guide(W, a, x, y); // something alive: they come to see it
  });
  return '';
};
// a thing from the sky, in the hand for the first time
var addInv0 = K.addInv;
K.addInv = function (W, a, it) {
  var r = addInv0.apply(this, arguments);
  if (it.sky && !it.felt) { it.felt = 1; K.feltGift(W, a, it); }
  return r;
};
K.feltGift = function (W, a, it) {
  var nm = K.iname(it), fresh = W.t - (a.feltT || -9999) > 300; a.feltT = W.t;
  K.feel(a, 'joy', 0.3); K.feel(a, 'wonder', 0.2); K.fun(a, 0.15, 0.2); a.sky.b = K.clamp(a.sky.b + 0.03, 0, 1);
  if (!fresh) return;
  a.emote = { k: 'heart', t: W.t };
  a.thoughts.push({ t: W.t, text: K.pick(['It is really here. ' + K.cap(nm) + ', out of nowhere.', 'Somebody up there thinks of us.', 'It is still warm from the sky.', 'I did not ask, and it came.']), k: 'sky' }); if (a.thoughts.length > 80) a.thoughts.shift();
  var id = K.giftIdea(W, a, it.id); if (id) K.log(W, K.nameOf(W, a) + ' turned the gift over and over. An idea is coming.', 'sky', a.idn);
};
// what a gift makes them think of: how such a thing is made, or something to make with it
K.giftIdea = function (W, a, id) {
  var ok = [], own = []; for (var rid in K.RID) {
    var r = K.RID[rid]; if (a.recipes[rid] || r.needSky || r.tier > Object.keys(a.recipes).length / 5 + 3) continue;
    var makes = K.recipeOutIds(r).indexOf(id) >= 0, uses = r.in.some(function (x) { return K.matches(id, x.t); }); if (!makes && !uses) continue;
    var ids = K.exampleIds(a, r); if (ids && ids.length && ids.every(function (x) { return x; })) (makes ? own : ok).push({ r: r, ids: ids });
  }
  var c = K.pick(own.length ? own : ok); if (!c) return null;
  a.ideas.push({ ids: c.ids, why: 'the gift', str: 1.8, t: W.t }); if (a.ideas.length > 9) a.ideas.shift(); return c.r.id;
};

// ---- things the sky can do for them. Each returns '' or the reason it did nothing.
K.DO = {
  grow: function (W, x, y) {
    if (!K.inb(W, x, y) || K.isWater(W, x, y)) return 'Tap somewhere green.';
    var n = 0; for (var dy = -5; dy <= 5; dy++) for (var dx = -5; dx <= 5; dx++) {
      if (dx * dx + dy * dy > 27 || !K.inb(W, x + dx, y + dy)) continue; var i = K.idx(W, x + dx, y + dy), o = W.obj[i], t = W.ter[i];
      if (o) { if ((o.k === 'sapling' || o.k === 'stump') && !K.structAt(W, x + dx, y + dy) && !W.agents.some(function (a) { return Math.round(a.x) === x + dx && Math.round(a.y) === y + dy; })) { var v = o.v || 'tree_oak', b = o; o = K.setObj(W, x + dx, y + dy, v); if (b.by != null) o.by = b.by; if (b.planted) o.planted = b.planted; n++; } var r = K.REGROW[o.k]; if (r) { if (r[0] > o.n) { o.n = r[0]; n++; } if (r[3] && r[1] > o.f) { o.f = r[1]; n++; } } }
      else if ((t === K.T.GRASS || t === K.T.MEADOW) && K.chance(0.12) && !K.structAt(W, x + dx, y + dy)) { K.setObj(W, x + dx, y + dy, K.chance(0.6) ? 'flowers' : 'tallgrass'); n++; }
      if (t === K.T.BURNT) { W.ter[i] = K.T.GRASS; K.terChanged(W, i); n++; }
    }
    if (!n) return 'Everything there is already grown.';
    W.seedlings.forEach(function (s) { if (K.dist(s.x, s.y, x, y) < 5.2) s.wait = 0; });
    K.fx(W, 'grow', x, y); K.log(W, 'Everything nearby grows at once, and the branches are heavy with fruit.', 'sky');
    W.agents.forEach(function (a) { if (a.asleep || a.down || K.dist(a.x, a.y, x, y) > 14) return; K.feel(a, 'wonder', 0.6); K.feel(a, 'joy', 0.3); a.sky.b = Math.min(1, a.sky.b + 0.06); a.emote = { k: 'spark', t: W.t }; K.remember(W, a, 'sky', 'Everything around me grew, all at once. I could hear it.', 0.7, 0.7, { subj: 'the day everything grew' }); });
    return '';
  },
  spring: function (W, x, y) {
    var c = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1]], ok = c.filter(function (d) { var X = x + d[0], Y = y + d[1]; return K.buildable(W, X, Y) && !K.structAt(W, X, Y) && W.ter[K.idx(W, X, Y)] !== K.T.SAND; });
    if (ok.length < 5 || !K.buildable(W, x, y)) return 'A spring needs open, grassy ground with nothing on it.';
    ok.forEach(function (d) { var i = K.idx(W, x + d[0], y + d[1]); W.obj[i] = null; delete W.gi[i]; W.ter[i] = K.T.FRESH; K.terChanged(W, i); });
    W.agents.forEach(function (a) { if (!K.walkable(W, Math.round(a.x), Math.round(a.y))) { var q = K.bankOf(W, a.x, a.y); a.x = q.x; a.y = q.y; a.path = null; } if (a.path) { a.path = null; a.act = null; a.plan = []; a.goal = null; } });
    K.fx(W, 'grow', x, y); K.log(W, 'Water bubbles up out of dry ground, clear and cold. A new spring.', 'sky');
    W.agents.forEach(function (a) { if (a.asleep || a.down || K.dist(a.x, a.y, x, y) > 20) return; K.feel(a, 'wonder', 0.6); a.sky.b = Math.min(1, a.sky.b + 0.08); a.emote = { k: '!', t: W.t }; K.remember(W, a, 'sky', 'The ground opened its hand and there was water in it.', 0.8, 0.85, { core: 1, subj: 'the new spring' }); K.guide(W, a, x, y); });
    return '';
  },
  mend: function (W, a) {
    if (a.act && a.act.k === 'sail') return K.nameOf(W, a) + ' is out at sea.';
    var bad = a.down || a.needs.health < 0.9 || a.sick > 0.05 || a.needs.energy < 0.6 || a.needs.food < 0.5 || a.needs.water < 0.5 || a.needs.warmth < 0.5; if (!bad) return K.nameOf(W, a) + ' is perfectly well.';
    var n = a.needs; n.health = Math.min(1, n.health + 0.6); a.sick = 0; a.pendingSick = null; ['food', 'water', 'energy', 'warmth'].forEach(function (k) { n[k] = Math.max(n[k], 0.6); });
    K.feel(a, 'joy', 0.4); K.feel(a, 'wonder', 0.4); a.sky.b = Math.min(1, a.sky.b + 0.1); a.emote = { k: 'heart', t: W.t }; K.fx(W, 'grow', a.x, a.y);
    K.remember(W, a, 'sky', 'I was so tired and sore, and then I was not. Something mended me.', 0.8, 0.85, { core: 1, subj: 'being mended' });
    K.log(W, 'A soft light settles on ' + K.nameOf(W, a) + ', and everything that hurt stops hurting.', 'sky', a.idn); return '';
  },
  hands: function (W) { // whatever is being made is done in a moment, and a great work gains a big share
    var n = 0; W.agents.forEach(function (a) { var act = a.act; if (a.asleep || a.down || !act || ['craft', 'gather', 'repair', 'till', 'try'].indexOf(act.k) < 0 && act.lk !== 'raise' || act.t < 3) return; act.t = 1; n++; K.feel(a, 'wonder', 0.3); K.feel(a, 'pride', 0.3); a.needs.energy = Math.min(1, a.needs.energy + 0.1); a.sky.b = Math.min(1, a.sky.b + 0.05); a.emote = { k: 'spark', t: W.t }; K.fx(W, 'build', a.x, a.y); a.thoughts.push({ t: W.t, text: 'It went so fast. As if there were more hands than mine.', k: 'sky' }); });
    var w = W.structs.filter(function (s) { return s.type === 'work' && !s.done && K.workFrac(s) < 0.75; })[0];
    if (w) { var def = K.WORKS[w.w].need; for (var k in def) w.got[k] = Math.min(def[k], (w.got[k] || 0) + Math.max(1, Math.round(def[k] * 0.25))); n++; K.fx(W, 'build', w.x, w.y); }
    if (!n) return 'Nobody is making anything right now. Try when they are at work.';
    K.log(W, w ? 'Unseen hands lift the stones. The great work is suddenly much further along.' : 'Unseen hands help, and the work is done in a moment.', 'sky'); return '';
  },
  meet: function (W) { // bring them together
    var A = W.agents, a = A[0], b = A[1]; if (a.down || b.down) return 'One of them can\'t walk right now.'; if (a.asleep || b.asleep) return 'Wait until they are both awake.';
    if (!K.sameLand(W, a.x, a.y, b.x, b.y)) return 'There is a sea between them.'; if (K.dist(a.x, a.y, b.x, b.y) < 4) return 'They are already together.';
    var m = K.bankOf(W, (a.x + b.x) / 2, (a.y + b.y) / 2); if (!K.sameLand(W, m.x, m.y, a.x, a.y)) m = { x: Math.round(b.x), y: Math.round(b.y) };
    var r = [K.guide(W, a, m.x, m.y), K.guide(W, b, m.x, m.y)]; if (r[0] === 'far' && r[1] === 'far') return 'There is no way for them to reach each other.';
    A.forEach(function (p) { p.needs.social = Math.min(p.needs.social, 0.55); p.thoughts.push({ t: W.t, text: 'I should find ' + K.nameOf(W, K.findOther(W, p)) + '. I don\'t know why I thought of it just now.', k: 'sky' }); });
    K.log(W, 'Both of them stop, look up, and start walking toward each other.', 'sky'); return '';
  },
  lullaby: function (W) {
    var A = W.agents; A.forEach(function (a) {
      ['fear', 'sad', 'anger', 'lonely', 'disgust'].forEach(function (e) { a.em[e] *= 0.15; }); a.om.grudge = (a.om.grudge || 0) * 0.3; a.needs.energy = Math.min(1, a.needs.energy + 0.25); K.feel(a, 'love', 0.2); a.sky.b = Math.min(1, a.sky.b + 0.04);
      a.emote = { k: 'note', t: W.t }; a.thoughts.push({ t: W.t, text: K.pick(['A song with nobody singing it. Everything feels lighter.', 'I was upset about something. I can\'t find it now.', 'The wind is humming. It knows my name.']), k: 'sky' });
    });
    K.log(W, 'A song comes down on the wind, very quiet. Whatever was heavy is lighter now.', 'sky'); return '';
  },
  aurora: function (W) {
    if (K.sunOf(W.t) > 0.25) return 'The lights only show at night.'; W.aurora = W.t; if (W.weather.k !== 'clear') K.setWeather(W, 'clear', 900);
    var up = W.agents.filter(function (a) { return !a.down && !(a.act && a.act.k === 'sail'); }); up.forEach(function (a) { if (a.asleep) { K.wake(W, a); a.act = null; a.plan = []; a.goal = null; }
      K.feel(a, 'wonder', 1); K.feel(a, 'joy', 0.4); K.fun(a, 0.5, 0.5); a.needs.energy = Math.max(a.needs.energy, 0.35); a.sky.b = Math.min(1, a.sky.b + 0.12); a.emote = { k: 'spark', t: W.t };
      K.remember(W, a, 'sky', 'In the night the whole sky moved, green and violet, without a sound.', 1, 0.95, { core: 1, subj: 'the night the sky danced' }); });
    if (up.length === 2 && K.dist(up[0].x, up[0].y, up[1].x, up[1].y) < 12) up.forEach(function (a) { a.om.aff = K.clamp(a.om.aff + 0.06, -1, 1); });
    K.log(W, 'Curtains of green and violet light open across the night. They wake to look.', 'sky'); return '';
  }
};
