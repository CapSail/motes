(function () {
'use strict';
// The modern age. Houses near the middle go up instead of out, the smoke stops, the wires go under the street, and people fly.
// Then somebody looks into everybody's blood and finds out what Adam and Eve could have told them.
var K = (typeof window !== 'undefined' ? window : globalThis).K, F = K.Folk, C = K.Crown, D = K.Trade, N = K.Road, S = K.Steam, E = K.Volt, L = K.Founders, DAY = K.DAY;
var Y = K.City = { LV: 11, V: 0.62, REST: 520, LAUNCH: 5, v: 0 }, has = E.has;
F.LV.push('computers'); F.NEED.push(152000); F.SPREAD.push(40);
F.LEARN.push('{t} teach sand to count. It is very quick, and it will do anything at all, exactly as badly as it was told to.');
var cap0 = F.cap; F.cap = function (W, q) { var T = F.tribe(W, q.tr), l = T.lv; if (l < Y.LV) return cap0(W, q); T.lv = 10; try { return Math.round(cap0(W, q) * 1.1); } finally { T.lv = l; } };
var era0 = N.era; N.era = function (lv) { return lv >= Y.LV ? 6 : era0(lv); };
var want0 = N.want; N.want = function (lv) { return lv >= Y.LV ? 6 : want0(lv); }; N.NAME.push('wide streets, with lines down the middle');
var level0 = N.level; N.level = function (W, i) { // a city lays the same black road everywhere. 6 is a street, 7 the road out of town, 8 the path to a front door
  var l = level0(W, i); if (l < 0) return l; var g = N._g, c = g.c[i], q = F.place(W, g.o[i]); if (!q || (q.rl || 0) < 6) return l; if (c === 4) return 7; if (Math.hypot(i % W.w - q.x, ((i / W.w) | 0) - q.y) > (W.t - (q.rt || 0)) / DAY * 3 + 1.5) return Math.min(5, l); return c > 1 ? 6 : 8;
};
Y.on = function (W, q) { return !!q && F.tribe(W, q.tr).lv >= Y.LV; };
Y.find = function (q, k) { return q.b.find(function (b) { return b[2] === k; }); };
Y.count = function (q, k) { return q.b.reduce(function (n, b) { return n + (b[2] === k); }, 0); };

// ---- a runway is eleven squares nobody else may use
Y.strips = function (W) { var O = W.folk, g = Y._g; if (!O) return null; if (g && g.W === W && g.v === Y.v && g.n === O.pl.length) return g; g = Y._g = { W: W, v: Y.v, n: O.pl.length, m: new Set() }; O.pl.forEach(function (q) { var b = Y.find(q, 'airport'); if (b) for (var i = -6; i <= 6; i++) g.m.add((b[1] + 1) * W.w + b[0] + i); }); return g; };
Y.strip = function (W, x, y) { if (!W.folk || !W.folk.fly) return false; var g = Y.strips(W); return g.m.size > 0 && g.m.has(y * W.w + x); };
var rail0 = N.rail; N.rail = function (W, x, y, d) { return Y.strip(W, x, y) ? 1 : rail0(W, x, y, d); };
var flat0 = F.flat; F.flat = function (W, x, y) { return flat0(W, x, y) && !Y.strip(W, x, y); };
var build0 = K.buildable; K.buildable = function (W, x, y, t) { return build0(W, x, y, t) && !Y.strip(W, x, y); };
Y.sweep = function (W) { if (!W.folk.fly) return; Y.strips(W).m.forEach(function (i) { var o = W.obj[i]; if (o && !/^(lm_|rich_|ruin)/.test(o.k)) W.obj[i] = null; }); };

// ---- planes, worked out from the clock like everything else that keeps a timetable
Y.span = function (W, r) { var a = F.place(W, r.a), b = F.place(W, r.b), A = a && Y.find(a, 'airport'), B = b && Y.find(b, 'airport'); if (!A || !B) return null; var dx = B[0] - A[0]; if (dx > W.w / 2) dx -= W.w; if (dx < -W.w / 2) dx += W.w; return { x: A[0], y: A[1] + 1, dx: dx, dy: B[1] - A[1], d: Math.hypot(dx, B[1] - A[1]) || 1 }; };
Y.plane = function (W, r, frac) {
  var s = Y.span(W, r); if (!s) return null; var run = s.d / Y.V, all = 2 * (run + Y.REST), u = (W.t + (frac || 0) + r.id * 911) % all, back = u >= run + Y.REST, v = (back ? u - run - Y.REST : u) - Y.REST, stop = v < 0, f = stop ? 0 : v / run, z = f; if (!stop) z = f * f * (3 - 2 * f) * 0.35 + f * 0.65;
  var g = back ? 1 - z : z, m = Math.min(z, 1 - z) * s.d, h = K.clamp((m - 3) / 20, 0, 1), k = back ? -1 : 1, L = Math.max(4, Math.min(16, s.d / 2 - 4)), sg = s.dx < 0 ? -1 : 1;
  var at = function (g) { var e = g > 0.5, t = (e ? 1 - g : g) * s.d, w = K.clamp((t - 4) / L, 0, 1), n = e ? -1 : 1, X = s.dx / s.d * t, V = s.dy / s.d * t; w = w * w * (3 - 2 * w); return [(e ? s.dx : 0) + n * (X * w + sg * t * (1 - w)), (e ? s.dy : 0) + n * V * w]; }; // along the runway first, and only then towards wherever it is going
  var p = at(g), e = 0.4 / s.d, c = at(Math.min(1, g + e)), o = at(Math.max(0, g - e)); return { r: r, x: ((s.x + p[0]) % W.w + W.w) % W.w, y: s.y + p[1], a: Math.atan2((c[1] - o[1]) * k, (c[0] - o[0]) * k), h: h * h * (3 - 2 * h), stop: stop, back: back };
};
Y.routes = function (W) { return W.folk && W.folk.fly || []; };
Y.link = function (W, q) { // the two nearest other airports, over the sea if possible
  var O = W.folk, R = O.fly, n = R.filter(function (r) { return r.a === q.id || r.b === q.id; }).length; if (n > 2 || R.length > 26) return null;
  var o = O.pl.filter(function (p) { return p !== q && has(p, 'airport') && !(O.war && O.war[C.key(p.tr, q.tr)]) && !R.some(function (r) { return r.a === q.id && r.b === p.id || r.b === q.id && r.a === p.id; }); }).map(function (p) { var dx = Math.abs(p.x - q.x); dx = Math.min(dx, W.w - dx); return [Math.hypot(dx, p.y - q.y) + (p.l === q.l ? 90 : 0), p, Math.hypot(dx, p.y - q.y)]; }).filter(function (z) { return z[2] > 46; }).sort(function (a, b) { return a[0] - b[0]; })[0];
  if (!o) return null; R.push({ id: O.nid++, a: q.id, b: o[1].id, t: W.t }); return o[1];
};

// ---- a rocket stands on its pad for days, and is gone in a minute
Y.launch = function (W, q) { var b = Y.find(q, 'pad'); if (!b) return null; var T = Y.LAUNCH * DAY, u = (W.t + q.id * 577 + DAY * 2.4) % T, up = u < 260 ? u / 260 : -1; return { b: b, up: up, gone: u >= 260 && u < DAY * 1.2, soon: T - u < 500 }; };

// ---- putting things up where there is no room left
Y.put = function (W, q, k) { if (F.raise(W, q, k)) return true; if (Y.count(q, 'house') < 6) return false; var b = q.b.filter(function (o) { return o[2] === 'house' && !(o[5] > 0) && !W.folk.pl.some(function (p) { var z = C.castle(p); return z && Math.abs(z[0] - o[0]) < 5 && Math.abs(z[1] - o[1]) < 4; }); }).sort(function (a, c) { return K.dist(c[0], c[1], q.x, q.y) - K.dist(a[0], a[1], q.x, q.y); })[0]; if (!b) return false; var i = q.b.indexOf(b); q.b[i] = [b[0], b[1], k, W.t]; if (L) L.gone(W, q, b); return true; };
Y.site = function (W, q) { // thirteen flat squares in a row with the terminal behind them. Fields move over for it, and up to three old houses come down
  var best = null, bs = 1e9, H = F.blocks(W), So = K.solids ? K.solids(W) : null, G = N.map(W), all = []; W.folk.pl.forEach(function (o) { if (Math.abs(o.x - q.x) < 60 && Math.abs(o.y - q.y) < 56) all = all.concat(o.b); }); var old = {}, mine = N.net(W, q), homes = q.b.filter(function (b) { return b[2] === 'house'; }); if (homes.length > 5) homes.forEach(function (b) { old[b[1] * W.w + b[0]] = 1; });
  for (var dy = -30; dy <= 30; dy++) for (var dx = -34; dx <= 34; dx++) { var x = q.x + dx, y = q.y + dy, d = Math.hypot(dx, dy * 1.1), s = d + K.hash2(x, y) * 2, i, u, ok = true, z, rd = 0, wet = 0; if (d < 7 || d > 36 || s >= bs || x < 9 || y < 5 || x > W.w - 10 || y > W.h - 5) continue;
    for (u = -1; u <= 1 && ok; u++) for (i = u > 0 ? -7 : -3; i <= (u > 0 ? 7 : 3) && ok; i++) { var j = (y + u) * W.w + x + i, o = W.obj[j]; ok = u > 0 && K.isWater(W, x + i, y + 1) && Math.abs(i) > 2 ? ++wet < 11 : F.flat(W, x + i, y + u) && W.land[j] === q.l && (old[j] || !H[j] && !(So && So[j] && So[j] < 9 && !o)) && (!G.c[j] || Object.prototype.hasOwnProperty.call(mine, (x + i - q.x) + ',' + (y + u - q.y)) && ++rd < 6) && !S.on(W, x + i, y + u) && !(o && /^(lm_|rich_|ruin)/.test(o.k)); }
    if (!ok || (s += rd * 3 + wet * 1.4) >= bs) continue; z = 0; if (all.some(function (b) { if (b[2] === 'field') return false; var w = b[2] === 'castle' ? 3 : b[2] === 'airport' ? 7 : 0, a = Math.abs(b[0] - x), v = b[1] - y; if (!(a <= 7 + w && v >= 0 && v <= 4 + (w > 6 ? 0 : w) || a <= 5 + w && v < 0 && v >= -3 - (w > 6 ? 0 : w))) return false; return !old[b[1] * W.w + b[0]] || ++z > 3; }) || s + z * 12 >= bs) continue; s += z * 12;
    if (W.structs.some(function (t) { return Math.abs(t.x - x) < 9 && Math.abs(t.y - y) < 4; }) || K.sparesWay && !K.sparesWay(W, x, y, H, 0, 1)) continue; if (wet && (q.hb && Math.abs(q.hb.x - x) < 15 && Math.abs(q.hb.y - y - 1) < 6 || K.Trade.routes(W).some(function (r) { var n = K.wayLen(r.w); for (var k = 0; k <= n; k += 1.5) { var p = K.wayAt(r.w, k / n), a = Math.abs(((p[0] - x) % W.w + W.w * 1.5) % W.w - W.w / 2); if (a < 12 && Math.abs(p[1] - y - 1) < 4) return true; } return false; }))) continue; bs = s; best = [x, y]; }
  if (best) W.folk.pl.forEach(function (o) { o.b = o.b.filter(function (b) { return !(b[2] === 'field' && Math.abs(b[0] - best[0]) <= 8 && b[1] - best[1] >= -2 && b[1] - best[1] <= 2) && !(o === q && old[b[1] * W.w + b[0]] && (function (a, v) { return a <= 7 && v >= 0 && v <= 4 || a <= 5 && v < 0 && v >= -3; })(Math.abs(b[0] - best[0]), b[1] - best[1])); }); }); return best;
};
Y.port = function (W, q) { var s = Y.site(W, q); if (!s) return false; q.b.push([s[0], s[1], 'airport', W.t]); for (var i = -6; i <= 6; i += 3) F.clear(W, s[0] + i, s[1] + 1, 2); F._fb = null; K.Trade._sW = null; W.folk.fly = W.folk.fly || []; Y.v++; N.v++; Y.sweep(W); return true; };
Y.tidy = function (W, q, dt, home) { // one old thing at a time is made over
  var T = F.tribe(W, q.tr), b = q.b.find(function (o) { return /^(works|power|mill|station)$/.test(o[2]) && !(o[4] >= Y.LV); }), O = W.folk; if (!b || !K.chance(dt * 0.16)) return; if (b[2] === 'power' && !q.b.some(function (o) { return o[2] === 'mill' && o[4] >= Y.LV; }) && q.b.some(function (o) { return o[2] === 'mill'; })) b = q.b.find(function (o) { return o[2] === 'mill'; });
  b[4] = Y.LV; b[3] = W.t; Y.v++; if (home || !O['re_' + b[2]]) { O['re_' + b[2]] = 1; F.hist(W, { works: 'The works at {q} closes its doors, and the big chimney comes down on a Sunday with everybody watching. They put glass in the holes and grow the towns\' vegetables in there.', power: 'The fires go out under the power house at {q}. It runs on the sun now, and the sparrows have the chimneys.', mill: 'A thin white windmill goes up at {q}, where the old one was. It grinds nothing at all. It makes the lights work.', station: '{q} gets a new station, all glass. The clock from the old one is kept, because it was right.' }[b[2]].replace('{q}', q.n)); }
};
Y.tick = function (W, dt) {
  var O = W.folk; if (!O || !O.tr.some(function (T) { return T.lv >= Y.LV; })) return; var away = !!(K.Skip && K.Skip.on), on = [], who;
  O.pl.forEach(function (q, i) {
    if (!Y.on(W, q)) return; var T = F.tribe(W, q.tr), pop = F.size(W, q), home = !i, h, s, b; if (pop < 90 && !home) return; on.push(q); T.k += dt * 2; q.food = Math.min(1, q.food + dt * 0.02); Y.tidy(W, q, dt, home); if (!q.pw) return;
    // up, not out
    if (K.chance(dt * 0.3)) { h = q.b.filter(function (o) { return o[2] === 'house' && o[4] >= Y.LV; }); s = Math.min(6, Math.floor(pop / 420)); if (h.filter(function (o) { return o[5] > 0; }).length < s) { b = h.filter(function (o) { return !(o[5] > 0); }).sort(function (a, c) { return K.dist(a[0], a[1], q.x, q.y) - K.dist(c[0], c[1], q.x, q.y); })[0]; if (b) { b[5] = 4 + Math.floor(K.hash2(b[0], b[1]) * 5); b[3] = W.t; } } }
    var n = Y.count(q, 'tower'), w = Math.min(home ? 4 : 5, Math.floor((pop - 700) / 900)); if (n < w && K.chance(dt * (home ? 0.12 : 0.05)) && Y.count(q, 'house') > 5) { // the skyline goes up behind the town, where it hides nobody
      b = q.b.filter(function (o) { return o[2] === 'house' && o[4] >= Y.LV; }).sort(function (a, c) { return a[1] - c[1] || a[0] - c[0]; })[0]; if (b && b[1] < q.y + 3) { q.b[q.b.indexOf(b)] = [b[0], b[1], 'tower', W.t, Y.LV]; if (L) L.gone(W, q, b); F._fb = null; if (!O.sky) { O.sky = 1; who = D.captain(W, q); F.tell(W, 'In ' + q.n + ' they build a house so tall that the top has its own weather. ' + (who ? who.n + ' goes up to look, and' : 'Somebody goes up to look, and') + ' telephones down to say it is raining. It is not raining.', 'wonder'); } else if (home && n === 0) F.tell(W, 'There is a tower at Home. From the top of it you can see the whole island, and every single thing on it has a story that starts with Adam.', 'wonder'); } }
    if (pop > 300 && !has(q, 'hospital') && K.chance(dt * 0.06) && Y.put(W, q, 'hospital') && !O.heal) { O.heal = 1; F.tell(W, q.n + ' builds a house with two hundred beds in it for people who are not tired. Hardly any of them die. Somebody works out that if you give people a very small sickness on purpose, they do not get the big one.', 'wonder'); }
    if (has(q, 'hospital') && q.sick > W.t + DAY) q.sick = W.t + DAY;
    if (pop > 600 && !has(q, 'park') && K.chance(dt * 0.05) && Y.put(W, q, 'park') && !O.park) { O.park = 1; F.hist(W, 'In the middle of ' + q.n + ' they leave one piece of ground alone on purpose, and put a fence round it, and pay somebody to keep it looking like nobody has touched it.'); }
    if (pop > 1100 && !has(q, 'airport') && !(W.t - (q.noair || -1e9) < DAY * 40) && K.chance(dt * (home ? 0.08 : 0.03))) { if (!Y.port(W, q)) q.noair = W.t; }
    if (has(q, 'airport') && O.fly && K.chance(dt * 0.12)) { var o = Y.link(W, q); if (o) { who = D.captain(W, q); if (!O.flown) { O.flown = 1; F.tell(W, (who ? who.n : 'Somebody') + ' climbs into a machine at ' + q.n + ' and it falls upward. It comes down at ' + o.n + ' before the tea is cold. For ' + ['', 'a', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][K.clamp(Math.floor(K.dayOf(W.t) / 1000), 1, 9)] + ' thousand years everybody looked at birds and thought, well, that is not for us.', 'wonder'); } else F.tell(W, 'You can fly from ' + q.n + ' to ' + o.n + ' now. ' + K.pick(['The suitcase goes somewhere else.', 'Everybody claps when it lands.', 'It used to take a ship a season. People complain about the queue.', 'Children wave at it. The people in it wave back and cannot be seen.']), C.big(W, 'folk')); } }
    if (C.castle(q) && !q.mus && K.chance(dt * 0.03)) { q.mus = W.t; if (home || !O.mus) { O.mus = 1; F.tell(W, 'The castle at ' + q.n + ' opens its gate to anybody with a ticket. The armour is behind a rope. The way out is through a shop.', C.big(W, 'folk')); } }
  });
  if (!on.length) return; Y.sweep(W); if (O.fly) { var fl = O.fly.length; O.fly = O.fly.filter(function (r) { return Y.span(W, r); }); }
  var M = O.tr.filter(function (T) { return T.lv >= Y.LV && T.n0 > 40; }), i, j; O.rel = O.rel || {};
  if (!O.bury && E.wires(W).some(function (r) { return Y.deep(W, r); })) { O.bury = W.t; F.hist(W, 'The wires go under the street, and the poles are taken away. For a week the birds stand about in the road like people whose bus has not come.'); }
  if (!O.web && M.length > 1 && K.chance(dt * 0.05)) { O.web = W.t; F.tell(W, 'Every computer in the world is joined to every other one. All the knowledge there is can now be read by anybody, in bed. They send each other pictures of their dinner.', 'wonder'); }
  if (O.web) for (i = 0; i < M.length; i++) for (j = 0; j < i; j++) { var k = C.key(M[i].id, M[j].id); O.rel[k] = Math.min(1, (O.rel[k] == null ? 0.1 : O.rel[k]) + dt * 0.012); }
  if (O.web && !O.pads && O.fly && O.fly.length > 1 && K.chance(dt * 0.05)) { var r = on.filter(function (q) { return has(q, 'airport'); }).sort(function (a, b) { return F.pop(W, b) - F.pop(W, a); })[0]; if (r && (Y.put(W, r, 'pad'))) { O.pads = W.t; F.tell(W, r.n + ' builds a chimney with nothing under it, and fills it with fire, and it goes up instead of down. It is still up there. At night you can see it go over, if you know when.', 'wonder'); } }
  if (O.pads && !on.some(function (q) { return has(q, 'pad'); })) { r = on.filter(function (q) { return has(q, 'airport'); })[0]; if (r && K.chance(dt * 0.05)) Y.put(W, r, 'pad'); }
  if (O.pads && !O.moon && W.t - O.pads > DAY * 14 && K.chance(dt * 0.07)) { r = on.find(function (q) { return has(q, 'pad'); }); if (r) { who = D.captain(W, r); O.moon = { t: W.t, n: who ? who.n : 'Somebody', q: r.n }; F.tell(W, O.moon.n + ' of ' + r.n + ' walks on the moon. The whole world stops to watch. ' + O.moon.n + ' looks up, and there is everybody.', 'wonder'); } }
  if (!O.blood && O.web && on.some(function (q) { return has(q, 'hospital'); }) && W.t - O.web > DAY * 9 && K.chance(dt * 0.05)) { r = on.find(function (q) { return has(q, 'hospital') && q !== O.pl[0]; }) || on[0]; who = D.captain(W, r); O.blood = W.t; F.tell(W, 'A doctor in ' + r.n + ' compares a drop of blood from every people in the world, to find out how different they are. ' + (who ? who.n + ' checks' : 'They check') + ' it four times. It all goes back to the same two people, on one small island. The island is called Home.', 'wonder'); for (k in O.rel) O.rel[k] = Math.min(1, O.rel[k] + 0.35); }
};
Y.deep = function (W, r) { return Y.on(W, F.place(W, r.a)) && Y.on(W, F.place(W, r.b)); }; // these wires are under the ground
var black0 = E.black; E.black = function (W, q, d, why) { if (!Y.on(W, q)) black0(W, q, d, why); }; // nothing left for a goose to fly into
var folk0 = K.folkTick; K.folkTick = function (W) { folk0(W); Y.tick(W, F.dt()); };
var load0 = K.deserialize; K.deserialize = function (s) { var W = load0(s); Y.v++; return W; };

// ---- what the first two make of it
var home = function (f) { return function (W, q) { return !!q && f(W, q); }; };
L.SEEN.push(
  ['house6', home(function (W, q) { return N.era(F.tribe(W, q.tr).lv) >= 6; }), 'the house that listens', 0.4, 'The house asks me if I am warm enough. I built our first one out of sticks, and it never asked me anything. I told it yes.', 'The window is the whole wall now. I can see the beach where we woke up, and I do not have to get my feet cold.'],
  ['tower', home(function (W, q) { return has(q, 'tower'); }), 'the top of the tower', 0.8, 'They took us up in a small room that moves. At the top I looked for the tree I fell out of. It is a car park. I could still find it.', 'From up there you can see all of it at once: the first fire, the first house, the hill. It is so small. How did it take us so long to walk?'],
  ['fly', function (W) { return !!W.folk.flown; }, 'the first flight', 0.9, 'I have been in the sky. I had the window. I thought about the raft the whole way, and how sick I was, and how proud.', 'We flew over the sea in one afternoon. All of ours who ever drowned in it were down there somewhere. I said their names. It took most of the way.'],
  ['web', function (W) { return !!W.folk.web; }, 'the thing that knows everything', 0.2, 'You can ask it anything. I asked it how to make a fire. It gave me eleven million answers. I went outside and made one.', 'I looked us up. It says nobody can be sure we existed. I showed Adam, and he laughed until he had to sit down.'],
  ['heal', function (W) { return !!W.folk.heal; }, 'the small sickness', 0.7, 'There is a needle now that stops it. All those winters. I asked the doctor how big it is, the thing that took them, and she said, too small to see.', 'They hardly lose any of the babies now. I went and stood in the room where the new ones sleep, and I counted all of them.'],
  ['bury', function (W) { return !!W.folk.bury; }, 'the quiet streets', 0.1, 'The poles are gone. I liked the humming.', 'The birds had just got used to the wires. I put some string up for them behind the house.'],
  ['moon', function (W) { return !!W.folk.moon; }, 'the one on the moon', 1, 'There is somebody on it. I have looked at it every night since the first one. I waved. I felt stupid, and then I saw that everybody in the street was doing it.', 'One of ours is standing on the moon. The first night, I asked him what it was, and he said, it is a hole. I have never let him forget it.'],
  ['blood', function (W) { return !!W.folk.blood; }, 'what the doctor found', 1, 'A doctor came all the way here to tell us, very gently, that everybody in the world is related. I said, yes. I know. I was there.', 'So now they know. People who fought for a thousand years rang each other up. A man from across the sea came to the door and could not speak. I put the kettle on. I said, come in, you look like your grandfather.'],
  ['million', function (W) { return F.total(W) >= 1e6; }, 'a million of them', 0.7, 'A million. I tried to think of a million of anything. Then I thought: I can remember when it was four, and one of them bit.', 'A million of them, and every one of them has his ears or my temper.'],
  ['y7000', function (W) { return W.t / DAY >= 7000; }, 'seven thousand years', 0.6, 'Seven thousand years. Somebody asked me what the secret is. I said, eat when there is food, and do not go out on the ice.', 'Seven thousand years, and he still leaves his spear where I will trip on it.']
);
})();
