'use strict';
// Motes — the ground they all stand on. It warms and cools over the centuries, and burning coal pushes it one way. Harvests in the
// cold lands follow. And once in a while somebody counts: how strong, how tall, how many deer, so that slow change can be seen at all.
(function () {
var K = (typeof window !== 'undefined' ? window : globalThis).K, F = K.Folk, G = K.Genes, DAY = K.DAY, cl = K.clamp;
var E = K.Earth = {};
E.wave = function (W, y) { var s = (W.seed || 1) % 997; return 1.5 * Math.sin((y + s * 7) / 210) + 0.8 * Math.sin((y + s * 3) / 67); }; // a long slow swing and a shorter one on top, in degrees
E.off = function (W) { return W.clim ? W.clim.now : 0; };
E.year = function (W) {
  var O = W.folk, y = Math.floor(W.t / DAY), c = W.clim || (W.clim = { y: y, co: 0, now: 0, say: 0 }), n = cl(y - c.y, 0, 20); if (!n) return; c.y = y; var burn = 0; if (O) O.tr.forEach(function (T) { if (T.n0 && T.lv >= 9) burn += T.n0 * (T.lv === 9 ? 1 : T.lv === 10 ? 1.4 : 0.15); }); // smoke stays up for a very long time
  c.co = Math.max(0, c.co + n * (burn / 1400 * 0.014 - c.co * 0.0025)); var goal = E.wave(W, y) * cl(y / 300, 0, 1) + c.co; c.now += (goal - c.now) * Math.min(1, n * 0.08); if (!O || !O.pl.length || y < 150) return;
  var at = c.co > 1.6 ? 9 : c.now < -1.5 ? -1 : c.now > 1.5 ? 1 : c.now > -0.5 && c.now < 0.5 ? 0 : c.say; if (at === c.say) return; var was = c.say; c.say = at;
  if (at === 9 && !c.hot) { c.hot = 1; F.tell(W, 'The summers are hotter than anybody remembers. Adam and Eve are asked, because they remember all of them. They say, this is new.', 'danger'); } else if (at === -1) F.tell(W, 'The winters are getting longer. Old people say it was warmer once, and for the first time in a long time they are right.', 'folk'); else if (at === 1) F.tell(W, 'There has not been a hard winter for a generation. They are growing things in places where nothing used to grow.', 'folk'); else if (at === 0 && was === -1) F.hist(W, 'The ice pulls back. Somebody finds an old field wall under it.');
};
var cap0 = F.cap; F.cap = function (W, pl) { var v = cap0(W, pl), c = E.off(W); if (!c) return v; var l = K.latTemp(W, pl.y); return Math.max(4, Math.round(v * cl(1 + c * (l < -2 ? 0.055 : l < 6 ? 0.015 : -0.025), 0.75, 1.2))); }; // a cold century is felt most where it was cold already, a hot one where it was hot
var temp0 = K.tempAt; K.tempAt = function (W, y) { return temp0(W, y) + E.off(W); };

// ---- a vein is not a bush. When it is empty it is empty, and somebody has to go and find another
['copper_vein', 'flint_node', 'obsidian'].forEach(function (k) { var r = K.REGROW[k]; if (r) K.REGROW[k] = [r[0] * 3, 0, 0, null]; });
E.MINE = { copper_vein: 1, flint_node: 1, obsidian: 1 };
E.spent = function (W, i) { // called when somebody has taken from one of them
  var o = W.obj[i]; if (!o || !E.MINE[o.k] || o.n >= 1) return; var x = i % W.w, y = (i / W.w) | 0, k = o.k, l = W.land[i], best = null; W.obj[i] = k === 'flint_node' ? null : { k: 'stones', n: 1, f: 0, age: 0 }; K.terChanged(W, i);
  for (var t = 0; t < 900; t++) { var X = x + K.ri(-46, 46), Y = y + K.ri(-34, 34), j = Y * W.w + X; if (!K.inb(W, X, Y) || W.land[j] !== l || W.obj[j] || Math.hypot(X - x, Y - y) < 9 || !K.walkable(W, X, Y) || K.structAt(W, X, Y)) continue; if (W.ter[j] === K.T.ROCK) { best = j; break; } if (best == null && t > 500 && !K.isWater(W, X, Y)) best = j; }
  if (best != null) { K.setObj(W, best % W.w, (best / W.w) | 0, k); K.terChanged(W, best); }
};
var fin0 = K.finishGather; K.finishGather = function (W, a, act) { var st = act.st, i = st ? K.idx(W, st.x, st.y) : -1, r = fin0(W, a, act); if (i >= 0) E.spent(W, i); return r; };

// ---- trees have young, and get old
E.TREE = /^tree_(oak|pine|cherry|jungle|palm|thorn)$/;
E.wood = function (W, i, o, dt) {
  if (!E.TREE.test(o.k)) return; var x = i % W.w, y = (i / W.w) | 0; if (o.age > 70 + K.hash2(x, y) * 90 && K.chance(dt * 0.03)) { W.obj[i] = { k: 'stump', n: 1, f: 0, v: o.k, age: 0 }; K.terChanged(W, i); return; }
  if (!(o.age > 9) || !K.chance(dt * 0.016) || W.seedlings.length > 60) return; var X = x + K.ri(-3, 3), Y = y + K.ri(-3, 3), n = 0; for (var b = -1; b <= 1; b++) for (var a = -1; a <= 1; a++) { var q = K.inb(W, X + a, Y + b) && W.obj[(Y + b) * W.w + X + a]; if (q && /^(tree|sapling|stump)/.test(q.k)) n++; } if (n < 2 && K.plantable(W, X, Y, o.k)) W.seedlings.push({ x: X, y: Y, v: o.k, t: W.t, wait: DAY });
};

// ---- the count, every twenty-five years
E.KEYS = ['strong', 'hardy', 'thrifty', 'eyes', 'stocky', 'hands'];
E.count = function (W) {
  var O = W.folk, y = Math.floor(W.t / DAY), S = O.trk || (O.trk = []), l = S[S.length - 1]; if (l && y - l[0] < 25) return; var L = O.p.filter(function (p) { return !p.d && p.ag == null; }), n = L.length; if (n < 12) return; var row = [y, n], m = function (f) { return Math.round(L.reduce(function (s, p) { return s + f(p); }, 0) / n * 1000) / 1000; };
  E.KEYS.forEach(function (k) { row.push(m(function (p) { return G.trait(G.of(p), k); })); }); row.push(m(function (p) { return G.dark(G.of(p)); })); var w = K.Wild && K.Wild.of(W, W.homeLand); ['h', 'd', 'f', 'sz', 'sh'].forEach(function (k) { row.push(w ? Math.round(w[k] * 1000) / 1000 : 0); }); row.push(Math.round(E.off(W) * 100) / 100); S.push(row);
  if (S.length > 150) O.trk = S.filter(function (r, i) { return i > 100 || i % 2 === 0; });
};
var tick0 = K.folkTick; K.folkTick = function (W) { tick0(W); E.year(W); if (W.folk && W.folk.pl.length) E.count(W); };
})();
