'use strict';
// Motes — the animals. Every land has its own grass, its own hares and deer that eat the grass, its own foxes and wolves that eat those,
// and people who hunt all of them and fish the shore. Each lives off the one below it. What the parents were like is what the young are
// like, a little changed, so where they are hunted hard they grow shy and small, and where it snows they turn white in winter.
(function () {
var K = (typeof window !== 'undefined' ? window : globalThis).K, F = K.Folk, DAY = K.DAY, cl = K.clamp;
var D = K.Wild = {};
D.of = function (W, l) { // [grass, hares, deer, hunters of both, fish, how shy, how big, how white, how fast the hunters are, flags]
  var A = W.wild || (W.wild = {}), w = A[l], L; if (w) return w; L = W.lands && W.lands[l]; if (!L) return null; var y = ((L.y0 || 0) + (L.y1 || 0)) / 2 || W.h / 2, t = K.latTemp(W, y); w = A[l] = { g: 0.6, h: 0.7, d: (L.n || 600) > 160 ? 0.6 : 0, f: (L.n || 600) > 260 ? 0.3 : 0, s: 1, sh: 0.3, sz: 1, wh: cl(0.5 - t / 20, 0.05, 0.9), v: 0.3, t: t }; return w;
};
D.game = function (W, l) { var w = D.of(W, l); return w ? cl(0.3 + 0.75 * (w.h * 0.35 + w.d * w.sz), 0.3, 1.2) : 1; }; // how good the hunting is
D.fish = function (W, l) { var w = D.of(W, l); return w ? cl(0.35 + 0.65 * w.s, 0.35, 1) : 1; };
D.year = function (W, l, hunt, net, full, herd) { // one year for one land. hunt and net are how many people out of a full village's worth, for the size of the land
  var w = D.of(W, l); if (!w) return; full = full || 0; var i, q = 0.25, L = W.lands[l], bad = K.rf(0.8, 1.15), kh = 0, kd = 0;
  for (i = 0; i < 4; i++) {
    var all = 0.4 + w.h + w.d, eh = w.f * (0.9 + 0.5 * w.v) / all, ed = 0.4 * w.f * (0.9 + 0.5 * w.v) / all * (1.25 - 0.5 * w.sh), hh = hunt * 0.22 / (0.3 + w.h + w.d), hd = hunt * 0.42 * (1.2 - 0.6 * w.sh) / (0.3 + w.h * 0.4 + w.d); kh += eh + hh; kd += ed + hd;
    var g = w.g + q * (0.9 * bad * w.g * (1 - w.g) - 0.32 * w.g * (w.h * 0.45 + w.d * w.sz * 0.6)), h = w.h + q * w.h * (1.9 * w.g - 0.35 - 0.7 * w.h - eh - hh), d = w.d + q * w.d * (0.75 * w.g * (1 - 0.3 * Math.min(1, full)) - 0.12 * w.sz - 0.03 * w.sh - 0.25 * w.d - ed - hd), f = w.f + q * w.f * (0.8 * (w.h * 0.5 + w.d) / all - 0.26 - 0.03 * w.v - 0.25 * w.f - hunt * 0.05 - full * (herd ? 0.28 : 0.06));
    w.g = cl(g, 0.05, 1); w.h = cl(h, 0.02, 2); w.d = d > 0.02 ? Math.min(2, d) : 0; w.f = f > 0.012 ? Math.min(2, f) : 0; /* fields take the woods, and a herder has no patience with a wolf */ w.s = cl(w.s + q * (0.6 * w.s * (1 - w.s) - 0.28 * net * w.s), 0.05, 1);
  }
  // the ones that were not caught are the ones who have young
  kh /= 4; kd /= 4; w.sh = cl(w.sh + 0.025 * (cl(kd * 1.5 - 0.12, 0.06, 0.95) - w.sh) + K.rf(-0.004, 0.004), 0.05, 0.95); w.v = cl(w.v + 0.02 * (cl(w.sh * 1.1, 0.1, 0.95) - w.v) + K.rf(-0.004, 0.004), 0.05, 0.95); // shyness costs an animal meals, so it only pays where there is something to be shy of
  var best = cl(1.02 - w.t * 0.007, 0.88, 1.16) * ((L.n || 600) < 420 ? 0.82 : 1) - Math.min(0.2, hunt * 0.14); w.sz = cl(w.sz + 0.012 * (best - w.sz) + K.rf(-0.002, 0.002), 0.65, 1.25); w.wh = cl(w.wh + 0.05 * w.wh * (1 - w.wh) * (w.t < -4 ? 1 : w.t < 2 ? 0.1 : -0.8), 0.02, 0.98);
var near = W.folk && W.folk.pl.filter(function (p) { return p.l === +l; })[0], say = !!near, isle = say && (near.l === W.homeLand ? 'the home island' : 'the land around ' + near.n);
  if (!w.d && !w.xd && (L.n || 600) > 160) { w.xd = W.t; if (say) F.tell(W, 'Nobody has seen a deer on ' + isle + ' for years. The last one was somebody\'s supper.', 'folk'); } if (!w.f && !w.xf && (L.n || 600) > 260) { w.xf = W.t; if (say) F.tell(W, 'The last wolf on ' + isle + ' is gone. The hares have a very good summer.', 'folk'); }
  if (w.xd && W.t - w.xd > DAY * 120 && hunt < 0.5 && K.chance(0.004)) { w.d = 0.06; w.xd = 0; } if (w.xf && W.t - w.xf > DAY * 120 && hunt < 0.5 && w.h + w.d > 0.7 && K.chance(0.004)) { w.f = 0.05; w.xf = 0; } // a few swim over, or walk across the ice
};
D.tick = function (W) {
  var O = W.folk, y = Math.floor(W.t / DAY); if (!W.lands || W.wildY === y) return; var n = W.wildY == null ? 0 : Math.min(3, y - W.wildY); W.wildY = y; if (!n) return; var H = {}, N = {}, P = {}, G = {}; if (O) { var at = {}; O.pl.forEach(function (q) { at[q.id] = q.l; var T = F.tribe(W, q.t); if (T && T.herd) G[q.l] = 1; }); O.p.forEach(function (p) { if (p.d || p.sea) return; var l = at[p.pl]; if (l == null) return; P[l] = (P[l] || 0) + 1; if (p.jb === 1) H[l] = (H[l] || 0) + 1; else if (p.jb === 2) N[l] = (N[l] || 0) + 1; }); }
  W.lands.forEach(function (L, l) { if (!L || !(L.n > 40)) return; if (!H[l] && !N[l] && !P[l] && (y + l) % 4) return; var big = Math.max(0.35, L.n / 900) * 10; for (var i = 0; i < n; i++) D.year(W, l, (H[l] || 0) / big, (N[l] || 0) / big, Math.min(1.5, (P[l] || 0) / (L.n * 0.06)), G[l]); });
};
var tick0 = K.folkTick; K.folkTick = function (W) { tick0(W); D.tick(W); };

// ---- the ones you can see. Each is somebody's young: it has its own shyness and size, close to what is common on its land
D.gene = function (W, a) { if (a.sh != null || a.k === 'fish') return a; var w = D.of(W, K.landAt(W, Math.round(a.x), Math.round(a.y))), h = function (n) { return (K.hash2(a.id, n) - 0.5) * 2; }; a.sh = w ? cl(w.sh + h(3) * 0.2, 0, 1) : 0.4; a.sz = w && a.k !== 'crab' ? cl((a.k === 'deer' || a.k === 'goat' ? w.sz : 1) + h(5) * 0.07, 0.6, 1.3) : 1; a.wh = w ? w.wh : 0.5; a.hu = 0.3 + K.hash2(a.id, 9) * 0.4; return a; };
D.FOOD = { rabbit: /^(tallgrass|flowers|bush|grain|herb)/, deer: /^(tallgrass|flowers|bush|grain|tree_fruit|herb)/, goat: /^(tallgrass|flowers|bush|herb|stones)/, parrot: /^(tree|banana|bush)/ }; D.PREY = { fox: /^(rabbit|crab)$/, wolf: /^(deer|rabbit|goat)$/, cat: /^(deer|rabbit)$/ };
var go = function (a, X, Y, m) { a.tx = Math.round(X); a.ty = Math.round(Y); a.m = m; a.t = K.ri(4, 14); return true; };
D.scare = function (W, a, folk) {
  D.gene(W, a); var i, b = null, d, bd = (a.k === 'rabbit' ? 3 : 4) * (0.55 + 0.9 * a.sh), x = a.x, y = a.y;
  if (!D.PREY[a.k] && a.k !== 'bear' && a.k !== 'turtle' && a.k !== 'penguin') { W.animals.forEach(function (o) { if (!D.PREY[o.k] || !D.PREY[o.k].test(a.k)) return; d = Math.hypot(o.x - x, o.y - y); if (d < bd + 1.5) { bd = d; b = o; } }); if (b) a.why = K.BEASTS[b.k]; else { bd = Math.min(bd, 4.5); for (i in folk) { var m = folk[i]; if (m.inside || m.asleep) continue; d = Math.hypot(m.x - x, m.y - y); if (d < bd) { bd = d; b = m; } } if (b) a.why = 'person'; } if (b) { d = Math.hypot(x - b.x, y - b.y) || 1; return go(a, x + (x - b.x) / d * 4, y + (y - b.y) / d * 4, 'run'); } }
  return false;
};
D.want = function (W, a) { // what an animal is after, in the order that keeps it alive
  D.gene(W, a); a.hu = Math.min(1, a.hu + 0.035); var i, b, d, bd, x = a.x, y = a.y, set = function (X, Y, m) { return go(a, X, Y, m); };
  if (D.PREY[a.k] && a.hu > 0.55) { b = null; bd = 12; W.animals.forEach(function (o) { if (o === a || o.tame != null || !D.PREY[a.k].test(o.k)) return; d = Math.hypot(o.x - x, o.y - y); if (d < bd) { bd = d; b = o; } }); if (b) { if (bd < 0.9) { if (K.chance(0.5 - 0.3 * (b.sh || 0.4))) { W.animals.splice(W.animals.indexOf(b), 1); a.hu = 0; a.t = 25; a.m = 'full'; return true; } a.hu -= 0.12; a.m = 'missed'; a.t = 12; return true; } a.why = K.BEASTS[b.k]; return set(b.x, b.y, 'hunt'); } }
  if (D.FOOD[a.k] && a.hu > 0.5) { b = null; bd = 99; for (var j = -5; j <= 5; j++) for (i = -5; i <= 5; i++) { var X = Math.round(x) + i, Y = Math.round(y) + j; if (!K.inb(W, X, Y)) continue; var o = W.obj[Y * W.w + X]; if (!o || !D.FOOD[a.k].test(o.k)) continue; d = Math.hypot(i, j) + K.rand(); if (d < bd) { bd = d; b = [X, Y]; } } if (b) { if (bd < 2) { a.hu = 0; a.m = 'eat'; a.t = K.ri(12, 24); return true; } return set(b[0], b[1], 'food'); } }
  if (/deer|goat|penguin|parrot/.test(a.k)) { var n = 0, sx = 0, sy = 0; W.animals.forEach(function (o) { if (o === a || o.k !== a.k) return; if (Math.abs(o.x - x) < 9 && Math.abs(o.y - y) < 9) { n++; sx += o.x; sy += o.y; } }); if (n && Math.hypot(sx / n - x, sy / n - y) > 2.6) return set(sx / n, sy / n, 'herd'); } a.m = K.chance(0.4) ? 'rest' : 'wander'; return false;
};
D.SAY = { run: 'Running. {W}, too close.', hunt: 'Following a {w}, low to the ground.', full: 'Full, and not sorry.', missed: 'It got away. Catching its breath.', food: 'Hungry. It can smell something green.', eat: 'Eating, with one ear up.', herd: 'Going back to the others.', rest: 'Standing still, listening.', wander: 'Looking for the next good place.' };
D.say = function (W, a) { if (a.k === 'fish') return ''; D.gene(W, a); var s = [D.SAY[a.m] || 'Watching you, probably.']; if (a.sh > 0.62) s.push('A shy one: the bold ones here were caught.'); else if (a.sh < 0.25) s.push('Not shy at all. Nothing has taught its family to be.'); if (a.sz > 1.09) s.push('Big, like its parents.'); else if (a.sz < 0.9) s.push('Small. Small ones do better here.'); return s.join(' ').replace('{W}', K.cap(K.aOrAn(a.why || 'person'))).replace('{w}', a.why || 'hare'); };
// how many there ought to be in sight, so that a hunted land looks like one
D.keep = function (W, c) { var a = W.agents[0], w = D.of(W, K.landAt(W, Math.round(a.x), Math.round(a.y))); return w ? { rabbit: Math.round(8 * w.h), deer: Math.round(5 * w.d), fox: Math.round(2 * w.f), fish: Math.round(15 * w.s) } : null; };
})();
