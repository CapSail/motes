// Motes — lands that bite. Some places far from home are dangerous, and those are often the ones worth going to. Fire, a roof,
// a spear and each other all help. They read the signs, they remember, and they do not go back unready. Nothing here can end them.
(function () {
'use strict';
var K = window.K;
// kind of land it fits, when it comes (n night, d day, a any), what helps most, and the words
K.PERILS = {
  wolves: { n: 'wolves', on: ['wood', 'green', 'plain'], w: 'n', by: 'beast', k: 'wolf', c: 3, sign: 'Tracks in the mud, many of them, all going the same way. Bigger than any fox.', held: 'Yellow eyes all around the edge of the light. They stay close to the fire, and in the morning the eyes are gone.', hurt: 'Wolves come in from the dark. There is shouting, and teeth, and then they are gone.' },
  bear: { n: 'a bear', on: ['wood', 'green'], w: 'a', by: 'beast', k: 'bear', c: 1, sign: 'The bark is torn off a tree, higher up than either of them can reach.', held: 'A bear stands up, taller than both of them. They stand still, side by side, until it walks away.', hurt: 'A bear, much too close. One swing of a paw, and they run.' },
  cat: { n: 'the big cat', on: ['jungle', 'plain'], w: 'n', by: 'beast', k: 'cat', c: 1, sign: 'The birds stop singing all at once. Something has been lying in the grass here, and the grass is still warm.', held: 'Something heavy moves in the leaves all night. It does not like the fire.', hurt: 'It comes without a sound. A weight, claws, and then it is gone back into the leaves.' },
  fever: { n: 'the fever', on: ['jungle', 'green'], w: 'n', by: 'air', sign: 'Still water, and a whine in the air. By evening they are both covered in bites.', held: 'The smoke keeps the biting things away.', hurt: 'It begins with shivering, in the middle of the heat. This is what the biting things carry.' },
  fire: { n: 'the burning mountain', on: ['fire'], w: 'a', by: 'sky', sign: 'The ground is warm, and it hums. There is smoke coming out of the top of the mountain.', held: 'The mountain roars, and ash falls like snow. They sit it out under cover with wet cloth over their faces.', hurt: 'The mountain throws stones into the sky, and some of them come down here.' },
  sand: { n: 'the wall of sand', on: ['sand'], w: 'd', by: 'sky', sign: 'Bones, half buried, polished smooth by the sand.', held: 'A brown wall comes over the dunes and turns day into night. They lie under cover until it has gone by.', hurt: 'The sand comes down on them in the open. It takes the skin off, and the breath.' },
  white: { n: 'the white wind', on: ['ice'], w: 'a', by: 'sky', sign: 'The snow is carved into waves, all leaning the same way. The wind here must be terrible.', held: 'The wind takes the whole world away and leaves only white. They hold on under their roof until it stops.', hurt: 'White, and wind, and nothing else. They cannot see their own hands. They nearly do not find each other.' }
};
K.BEASTS.wolf = 'wolf'; K.BEASTS.bear = 'bear'; K.BEASTS.cat = 'big cat';
K.perilOf = function (W, id) {
  var l = W.lands && W.lands[id]; if (!l || id === W.homeLand || id === W.isletLand || l.kind === 'isle') return null; var c = K._peril;
  if (!c || c.L !== W.lands) {
    c = K._peril = { L: W.lands, by: {} }; var h = W.lands[W.homeLand], near = W.lands.filter(function (q) { return q && q.id !== W.homeLand && q.id !== W.isletLand && q.kind !== 'isle'; }).sort(function (p, q) { return K.gdist(W, h.x, h.y, p.x, p.y) - K.gdist(W, h.x, h.y, q.x, q.y) || p.id - q.id; });
    near.forEach(function (q, i) { var r = K.hash2(q.id * 13 + (W.seed || 7) % 997, 41); if (i < 2 || q.kind !== 'fire' && r > 0.45) return; var o = Object.keys(K.PERILS).filter(function (k) { return K.PERILS[k].on.indexOf(q.kind) >= 0; }); if (o.length) c.by[q.id] = o[Math.floor(K.hash2(q.id * 7, 19) * o.length) % o.length]; });
  }
  return c.by[id] ? K.PERILS[c.by[id]] : null;
};
K.armed = function (W) { return W.agents.some(function (a) { return K.bestTool(a, 'hunt') > 0; }) && W.agents.some(function (a) { return K.canLight(a) || K.invFind(a, 'fire_drill'); }); };
// how well they are standing up to it: 0 in the open and alone, 1 nothing can touch them
K.guard = function (W, a, P) {
  var o = K.findOther(W, a), fire = W.structs.some(function (s) { return K.isLit(s) && K.dist(s.x, s.y, a.x, a.y) < 6; }), roof = W.structs.some(function (s) { return K.STRUCTS[s.type].roof && K.dist(s.x, s.y, a.x, a.y) < 1.6; }), two = o && !o.down && K.dist(o.x, o.y, a.x, a.y) < 7, g = two ? 0.2 : 0;
  if (P.by === 'beast') g += (fire ? 0.45 : 0) + (K.bestTool(a, 'hunt') > 0 || two && K.bestTool(o, 'hunt') > 0 ? 0.3 : 0) + (roof ? 0.15 : 0);
  else if (P.by === 'air') g += (fire ? 0.5 : 0) + (K.richOn && K.richOn(W, 'moss') ? 0.3 : 0) + (roof ? 0.2 : 0);
  else g += (roof ? 0.65 : 0) + (K.warmEnough(a) ? 0.15 : 0) + (a.needs.health > 0.8 ? 0.1 : 0);
  return Math.min(1, g);
};
K.perilTick = function (W) {
  if (W.t % 20 === 10) W.animals.forEach(function (an) { if (!an.until) return; var a = W.agents.slice().sort(function (p, q) { return K.dist(p.x, p.y, an.x, an.y) - K.dist(q.x, q.y, an.x, an.y); })[0]; an.calm = W.t + 40; if (W.t > an.until - 200) { an.calm = 0; return; } if (K.dist(a.x, a.y, an.x, an.y) > 3) { an.tx = Math.round(a.x + (an.x > a.x ? 2 : -2)); an.ty = Math.round(a.y + (an.y > a.y ? 1 : -1)); } });
  if (W.t % 100 === 30 && W.animals.some(function (an) { return an.until && an.until < W.t; })) W.animals = W.animals.filter(function (an) { return !(an.until && an.until < W.t); });
  if (W.t % 100 !== 60) return; var a = W.agents.find(function (p) { return !p.down && !(p.act && p.act.k === 'sail') && K.perilOf(W, K.landAt(W, p.x, p.y)); }); if (!a) return;
  var id = K.landAt(W, a.x, a.y), P = K.perilOf(W, id), M = W.peril = W.peril || {}, m = M[id] = M[id] || { n: 0, at: 0 }, stay = (W.t - (a.landT || 0)) / K.DAY, h = K.hourOf(W.t), night = h > 21 || h < 4.5, here = W.agents.filter(function (p) { return !p.down && K.landAt(W, p.x, p.y) === id && !(p.act && p.act.k === 'sail'); });
  if (!m.sign && stay > 0.12 && !night) { m.sign = W.t; K.log(W, P.sign, 'warn', a.idn); here.forEach(function (p) { K.feel(p, 'fear', 0.3); p.thoughts.push({ t: W.t, text: P.sign + ' We should be careful here.', k: 'note' }); }); m.at = W.t + K.DAY * 0.35; return; }
  if (!m.sign || W.t < m.at || (P.w === 'n' && !night) || (P.w === 'd' && night) || !K.chance(P.w === 'n' ? 0.12 : 0.05)) return;
  m.at = W.t + K.DAY * K.rf(1.1, 2.4); m.n++; var hurt = false;
  if (P.by === 'beast') for (var i = 0; i < P.c; i++) { var sp = K.freeNear(W, Math.round(a.x), Math.round(a.y), 8, function (x, y) { return K.walkable(W, x, y) && K.dist(x, y, a.x, a.y) > 5; }), s = K.pick(sp); if (s) W.animals.push({ id: W.nid++, k: P.k, x: s[0], y: s[1], tx: Math.round(a.x), ty: Math.round(a.y), t: 5, calm: W.t + 400, until: W.t + 460 }); }
  if (P.by === 'sky') K.setWeather(W, 'storm', 420);
  here.forEach(function (p) {
    var g = Math.min(1, K.guard(W, p, P) + (m.n > 1 ? 0.1 : 0)), d = Math.max(0, 0.42 - g * 0.5) * K.rf(0.7, 1.2); if (p.asleep) { K.wake(W, p); p.act = null; p.plan = []; p.goal = null; }
    if (d > 0.05) { hurt = true; p.needs.health = Math.max(Math.min(p.needs.health, 0.12), p.needs.health - d); if (P.by === 'air') p.sick = Math.min(0.8, p.sick + d * 1.5); K.feel(p, 'fear', 0.8); p.emote = { k: '!', t: W.t }; } else { K.feel(p, 'fear', 0.35); K.feel(p, 'pride', 0.35); }
    p.known.kinds['a_' + P.k] = p.known.kinds['a_' + P.k] || (P.k ? 1 : undefined); if (!P.k) delete p.known.kinds.a_undefined;
    p.facts['peril' + id] = { text: K.landName(W, id) + ' is a dangerous place: ' + P.n + '.', str: 1 }; K.remember(W, p, 'danger', d > 0.05 ? P.hurt : P.held, d > 0.05 ? -0.7 : 0.3, 0.9, { core: 1, subj: P.n });
  });
  if (here.length === 2) K.closer(W, here[0], here[1], 0.05); K.log(W, hurt ? P.hurt : P.held, hurt ? 'bad' : 'wonder', a.idn);
  if (hurt && m.n === 1) K.log(W, 'They will not forget ' + P.n + ' of ' + K.landName(W, id) + '.', 'note'); if (K.yearMark) K.yearMark(W, P.n, 3);
  if (hurt) here.forEach(function (p) { K.want(p, 'hunt', 0.3); });
};
// a dangerous land they know: only with a spear and a way to make fire, and only for a good reason
var want0 = K.richWant; K.richWant = function (W, a) { var w = want0(W, a); if (w && W.peril && W.peril[w.land] && W.peril[w.land].n && !K.armed(W)) { K.want(a, 'hunt', 0.004); return null; } return w; };
var goals0 = K.goals; K.goals = function (W, a) { // on ground like this the fire comes before the view
  var G = goals0(W, a), id = K.landAt(W, a.x, a.y), m = W.peril && W.peril[id]; if (!m || !m.sign) return G; var h = K.hourOf(W.t);
  if (h > 15) for (var i = 0; i < G.length; i++) if (/^(camp|relight|fuel)$/.test(G[i].g)) G[i].u += 0.8; else if (/^(trek|explore)$/.test(G[i].g)) G[i].u *= 0.5;
  if (h > 16 && a.recipes.campfire && !W.structs.some(function (s) { return s.type === 'fire' && K.dist(s.x, s.y, a.x, a.y) < 12; }) && a.needs.food > 0.2 && !(a.cool.watchfire > W.t) && !K.isUrgent((a.goal || {}).g || '')) G.push({ g: 'watchfire', u: 2.2, why: 'something is out there' });
  G.sort(function (x, y) { return y.u - x.u; }); return G;
};
var plan0 = K.makePlan; K.makePlan = function (W, a, g) { return g.g === 'watchfire' ? K.planRecipe(W, a, K.RID.campfire, K.simOf(a), 0) : plan0(W, a, g); };
var tick0 = K.worldTick; K.worldTick = function (W) { var r = tick0(W); K.perilTick(W); return r; };
})();
