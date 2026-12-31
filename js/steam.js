(function () {
'use strict';
// The age of steam. Works with tall chimneys, stations, and iron rails from town to town. A line threads up to five towns on
// the same land and one train runs up and down it, worked out from the clock alone, so two trains can never meet.
var K = (typeof window !== 'undefined' ? window : globalThis).K, F = K.Folk, C = K.Crown, D = K.Trade, N = K.Road, D4 = N.D4, BIT = [1, 2, 4, 8];
var S = K.Steam = { LV: 9, MAX: 22, STOPS: 5, V: 0.3, A: 0.006, REST: 150, TURN: 320, v: 0, OFF: [2.75, 0.92, -0.92, -2.75] };
var hide = function (o, k, v) { Object.defineProperty(o, k, { value: v, enumerable: false, configurable: true, writable: true }); };
S.lines = function (W) { return W.folk && W.folk.rails || []; };
S.of = function (W, id) { return S.lines(W).find(function (L) { return L.st.indexOf(id) >= 0; }); };
S.station = function (q) { return q && q.b.find(function (b) { return b[2] === 'station'; }); };
S.q = function (W, id) { return F.place(W, Math.abs(id)); }; // a stop with a minus sign is a town's own halt, out at the other end of its island
S.stop = function (W, id) { var q = S.q(W, id); return q && (id < 0 ? q.b.find(function (b) { return b[2] === 'halt'; }) : S.station(q)); };
S.nm = function (W, id) { var q = S.q(W, id); return q ? id < 0 ? q.n + ' Sands' : q.n : 'nowhere'; };
S.sum = function (W) { if (S._sw === W && S._sv === S.v) return S._sn; S._sw = W; S._sv = S.v; return S._sn = S.lines(W).reduce(function (n, L) { return n + L.id * 3 + L.leg.join('').length * 7 + L.st.length; }, 0); };

// ---- every square with rails on it: which ways they run (m), and what is a platform (f 2)
S.map = function (W) {
  var g = S._g, key = S.v; if (g && g.W === W && g.key === key) return g; if (!g || g.W !== W) g = S._g = { W: W, m: new Uint8Array(W.w * W.h), f: new Uint8Array(W.w * W.h), L: [] }; g.m.fill(0); g.f.fill(0); g.L = []; g.key = key;
  S.lines(W).forEach(function (L) { var P = S.track(W, L).P, i, j; for (i = 0; i < P.length; i++) { j = P[i][1] * W.w + P[i][0]; if (!g.f[j]) g.L.push(j); g.f[j] = Math.max(1, g.f[j]); [P[i - 1], P[i + 1]].forEach(function (p) { if (!p) return; for (var k = 0; k < 4; k++) if (P[i][0] + D4[k][0] === p[0] && P[i][1] + D4[k][1] === p[1]) g.m[j] |= BIT[k]; }); } S.track(W, L).at.forEach(function (n) { for (i = n - 4; i <= n + 4; i++) if (P[i]) g.f[P[i][1] * W.w + P[i][0]] = 2; }); });
  return g;
};
S.on = function (W, x, y) { var g = S._g; if (!W.folk || !W.folk.rails || !W.folk.rails.length || !K.inb(W, x, y)) return 0; g = S.map(W); return g.f[y * W.w + x]; };
S.close = function (W, x, y) { for (var v = -2; v <= 1; v++) for (var u = -2; u <= 2; u++) if (S.on(W, x + u, y + v)) return true; return false; };
S.track = function (W, L) { // the whole line as squares, with a bit of spare rail past each end so the train fits at the platform
  if (L._c && L._k === L.leg.length + ':' + L.x + ',' + L.y + ':' + L.leg.join('').length) return L._c; var s = L.leg.join(''), x = L.x, y = L.y, P = [], at = [4], i, v0 = D4[+s[0]], v1 = D4[+s[s.length - 1]]; for (i = 4; i > 0; i--) P.push([x - v0[0] * i, y - v0[1] * i]); P.push([x, y]); for (i = 0; i < s.length; i++) { x += D4[+s[i]][0]; y += D4[+s[i]][1]; P.push([x, y]); } for (i = 1; i < 5; i++) P.push([x + v1[0] * i, y + v1[1] * i]);
  L.leg.forEach(function (g) { at.push(at[at.length - 1] + g.length); }); var c = { P: P, at: at, go: [], all: 0 }, n = at.length, seq = []; for (i = 0; i < n; i++) seq.push(i); for (i = n - 2; i > 0; i--) seq.push(i);
  seq.forEach(function (a, j) { var b = seq[(j + 1) % seq.length], d = Math.abs(at[b] - at[a]), rest = a === 0 || a === n - 1 ? S.TURN : S.REST, ramp = S.V * S.V / S.A, run = d > ramp ? d / S.V + S.V / S.A : 2 * Math.sqrt(d / S.A); c.go.push({ a: a, b: b, d: d, rest: rest, run: run, t: c.all }); c.all += rest + run; });
  hide(L, '_c', c); hide(L, '_k', L.leg.length + ':' + L.x + ',' + L.y + ':' + s.length); return c;
};

// ---- where to put a station: nine clear squares in a row, with the building behind them
S.site = function (W, q, far) {
  var ry = far ? 34 : 17, rx = far ? 40 : 19, best = null, bs = 1e9, H = F.blocks(W), So = K.solids ? K.solids(W) : null, G = N.map(W), M = S.map(W), all = []; W.folk.pl.forEach(function (o) { if (Math.abs(o.x - q.x) < rx + 26 && Math.abs(o.y - q.y) < ry + 26) all = all.concat(o.b); }); for (var dy = -ry; dy <= ry; dy++) for (var dx = -rx; dx <= rx; dx++) {
    var d = Math.hypot(dx, dy * 1.1), x = q.x + dx, y = q.y + dy, s = (far ? -d : d) + K.hash2(x, y) * 2, i; if (d < (far ? 13 : 6) || !far && d > 20 || s >= bs) continue; if (x < 8 || y < 5 || x > W.w - 9 || y > W.h - 5) continue; var ok = true;
    for (i = -5; i <= 5 && ok; i++) { var j = (y + 1) * W.w + x + i; ok = F.flat(W, x + i, y + 1) && W.land[j] === q.l && !H[j] && !G.c[j] && !M.f[j] && !(So && So[j] && So[j] < 9) && !M.f[j + W.w] && !M.f[j - W.w]; } for (i = -2; i <= 2 && ok; i++) for (var u = -1; u <= 0 && ok; u++) { j = (y + u) * W.w + x + i; ok = F.flat(W, x + i, y + u) && !H[j] && !G.c[j] && !M.f[j] && !(So && So[j]); }
    if (!ok || F.near(W, x, y) || F.near(W, x - 4, y + 1) || F.near(W, x + 4, y + 1)) continue;
    if (all.some(function (b) { var big = b[2] === 'castle' ? 3 : 0; return Math.abs(b[0] - x) <= 6 + big && b[1] >= y - 1 && b[1] <= y + 4 + big || Math.abs(b[0] - x) <= 3 + big && Math.abs(b[1] - y) <= 3 + big; })) continue;
    if (W.structs.some(function (t) { return Math.abs(t.x - x) < 7 && Math.abs(t.y - y) < 4; }) || W.agents.some(function (a) { return Math.abs(a.x - x) < 3 && Math.abs(a.y - y) < 3; }) || K.sparesWay && !K.sparesWay(W, x, y, H, 0, 1)) continue; bs = s; best = [x, y]; }
  return best;
};
S.way = function (W, A, B, dir) { // the cheapest way for rails: straight if it can be, square across roads and rivers, never through a house
  var x0 = Math.max(1, Math.min(A[0], B[0]) - 16), x1 = Math.min(W.w - 2, Math.max(A[0], B[0]) + 16), y0 = Math.max(1, Math.min(A[1], B[1]) - 16), y1 = Math.min(W.h - 2, Math.max(A[1], B[1]) + 16), n = x1 - x0 + 1, h = y1 - y0 + 1, dist = new Float32Array(n * h).fill(1e9), way = new Int8Array(n * h).fill(-1), Q = [], So = K.solids ? K.solids(W) : null, G = N.map(W), M = S.map(W), H = F.blocks(W), l = W.land[A[1] * W.w + A[0]], i, shut = new Uint8Array(n * h);
  W.folk.pl.forEach(function (q) { if (q.x < x0 - 20 || q.x > x1 + 20 || q.y < y0 - 20 || q.y > y1 + 20) return; for (var u = -1; u <= 1; u++) for (var v = -1; v <= 1; v++) mark(q.x + u, q.y + v); q.b.forEach(function (b) { var c = b[2] === 'castle', f = b[2] === 'field', st = b[2] === 'station', ap = b[2] === 'airport' ? 7 : 0; for (var v = c ? -4 : f ? 0 : -2; v <= (f || st ? 0 : 1); v++) for (var u = c ? -4 : ap ? -ap : st ? -2 : -1; u <= (c ? 4 : ap || (st ? 2 : 1)); u++) mark(b[0] + u, b[1] + v); }); });
  function mark(x, y) { if (x >= x0 && x <= x1 && y >= y0 && y <= y1) shut[(y - y0) * n + x - x0] = 1; }
  var plat = function (x, y) { return y === A[1] && Math.abs(x - A[0]) <= 4 ? 1 : y === B[1] && Math.abs(x - B[0]) <= 4 ? 2 : 0; }, s = (A[1] - y0) * n + A[0] - x0, e = (B[1] - y0) * n + B[0] - x0, left = 1; for (i = 0; i < 256; i++) Q.push([]); dist[s] = 0; Q[0].push(s);
  for (var d = 0; left > 0 && d < 9000; d++) { var L = Q[d & 255]; while (L.length) { var k = L.pop(); left--; if (dist[k] !== d) continue; if (k === e) { var out = '', c = e; while (c !== s) { var w = way[c]; out = w + out; c -= D4[w][0] + D4[w][1] * n; } return out; }
    var x = k % n + x0, y = ((k / n) | 0) + y0, kg = y * W.w + x, kt = W.ter[kg], fix = k !== s && (G.c[kg] || kt === 8 || kt === 13), bent = false; for (var z = k, zi = 0; zi < 3 && z !== s; zi++) { var zw = way[z]; z -= D4[zw][0] + D4[zw][1] * n; if (z !== s && way[z] !== zw) bent = true; } // three straight between bends, or the coaches fall over
    for (var q = 0; q < 4; q++) {
      if (k === s ? !(q & 1) || dir != null && q !== dir : (q + 2) % 4 === way[k] || (fix || bent) && q !== way[k]) continue; var X = x + D4[q][0], Y = y + D4[q][1]; if (X < x0 || Y < y0 || X > x1 || Y > y1) continue; if (!(q & 1) && (plat(x, y) || plat(X, Y))) continue; var g = Y * W.w + X, t = W.ter[g], j = (Y - y0) * n + X - x0, o = W.obj[g], pf = plat(X, Y);
      if (t < 2 || t === 18 || t === 20 || W.land[g] && W.land[g] !== l || H[g] || So && So[g] && So[g] < 9 || o && /^(lm_|rich_|ruin)/.test(o.k) || M.f[g] && !pf || shut[j]) continue; if (G.c[g] && !(G.m[g] === 5 && q & 1 || G.m[g] === 10 && !(q & 1))) continue;
      var v = Math.round((t === 8 || t === 13 ? 34 : t === 9 ? 22 : 10) + (G.c[g] ? 9 : 0) + (way[k] >= 0 && way[k] !== q ? 26 : 0)), nd = d + v; if (nd < dist[j]) { dist[j] = nd; way[j] = q; Q[nd & 255].push(j); left++; } } } }
  return null;
};
S.build = function (W, q) { var b = S.station(q); if (b) return b; var s = S.site(W, q); if (!s) return null; b = [s[0], s[1], 'station', W.t]; q.b.push(b); F.clear(W, s[0], s[1], 2); F.blocks(W)[s[1] * W.w + s[0]] = 1; return b; };
S.lay = function (W, q) { // a new line, or one town more on an old one
  var O = W.folk, R = O.rails = O.rails || [], own = S.of(W, q.id), i; if (own && (own.st.length >= S.STOPS || own.st[0] !== q.id && own.st[own.st.length - 1] !== q.id)) return null; if (!own && R.length >= S.MAX && q !== O.pl[0]) return null; if (q.nst && W.t - q.nst < K.DAY * 25) return null;
  var near = O.pl.filter(function (o) { return o !== q && o.l === q.l && F.tribe(W, o.tr).lv >= C.LV && F.size(W, o) > 60 && K.dist(o.x, o.y, q.x, q.y) < 78 && !S.of(W, o.id) && (o.tr === q.tr || !(O.war && O.war[C.key(o.tr, q.tr)])); }).sort(function (a, b) { return K.dist(a.x, a.y, q.x, q.y) - K.dist(b.x, b.y, q.x, q.y); }).slice(0, 3);
  if (!own && !O.pl.some(function (o) { return o !== q && o.l === q.l; })) return S.branch(W, q);
  for (i = 0; i < near.length; i++) { var o = near[i], h1 = !!S.station(q), h2 = !!S.station(o), a = S.build(W, q), b = a && S.build(W, o), p = null, dir = null, front = own && own.st[0] === q.id; if (b) { if (own) { var s = own.leg.join(''); dir = front ? (+s[0] + 2) % 4 : +s[s.length - 1]; } p = S.way(W, [a[0], a[1] + 1], [b[0], b[1] + 1], dir); if (p && (p.length > 150 || p.length < 13)) p = null; }
    if (!p) { if (a && !h1) drop(W, q, a); if (b && !h2) drop(W, o, b); continue; }
    if (!own) { own = { id: O.nid++, st: [q.id, o.id], leg: [p], x: a[0], y: a[1] + 1, t: W.t }; R.push(own); } else if (front) { own.st.unshift(o.id); own.leg.unshift(p.split('').reverse().map(function (k) { return (+k + 2) % 4; }).join('')); own.x = b[0]; own.y = b[1] + 1; } else { own.st.push(o.id); own.leg.push(p); }
    S.v++; N.v++; S.sweep(W); return { o: o, n: p.length, L: own }; }
  q.nst = W.t; return null;
};
S.branch = function (W, q) { // a town with an island to itself runs a line to the far shore
  var had = S.station(q), a = S.build(W, q), s = a && S.site(W, q, 1), p; if (s) p = S.way(W, [a[0], a[1] + 1], [s[0], s[1] + 1], null); if (!p || p.length < 12) { if (a && !had) drop(W, q, a); q.nst = W.t; return null; }
  q.b.push([s[0], s[1], 'halt', W.t]); F.clear(W, s[0], s[1], 2); F._fb = null; var L = { id: W.folk.nid++, st: [q.id, -q.id], leg: [p], x: a[0], y: a[1] + 1, t: W.t }; W.folk.rails.push(L); S.v++; N.v++; S.sweep(W); return { o: { n: S.nm(W, -q.id) }, n: p.length, L: L, sea: 1 };
};
var drop = function (W, q, b) { q.b.splice(q.b.indexOf(b), 1); F._fb = null; };
S.sweep = function (W) { S.map(W).L.forEach(function (i) { var o = W.obj[i]; if (o && !/^(lm_|rich_|ruin)/.test(o.k)) W.obj[i] = null; }); }; // nothing grows on the line
S.shut = function (W, L) { var w = W.folk.war; if (!w) return false; for (var i = 1; i < L.st.length; i++) { var a = S.q(W, L.st[i - 1]), b = S.q(W, L.st[i]); if (!a || !b || w[C.key(a.tr, b.tr)]) return true; } return false; };
S.mend = function (W) { // a town that is gone is no longer a stop
  var R = W.folk.rails, ch = false; if (!R) return; R.forEach(function (L) { for (var i = L.st.length - 1; i >= 0; i--) { if (S.stop(W, L.st[i])) continue; ch = true; if (i === 0) { var g = L.leg.shift() || ''; for (var k = 0; k < g.length; k++) { L.x += D4[+g[k]][0]; L.y += D4[+g[k]][1]; } } else if (i === L.st.length - 1) L.leg.pop(); else L.leg.splice(i - 1, 2, L.leg[i - 1] + L.leg[i]); L.st.splice(i, 1); } });
  if (ch) { W.folk.rails = R.filter(function (L) { return L.st.length > 1; }); S.v++; N.v++; W.folk.pl.forEach(function (q) { if (S.of(W, q.id)) return; q.b = q.b.filter(function (b) { return b[2] !== 'station' && b[2] !== 'halt'; }); }); F._fb = null; } // a station with no line comes down
};

// ---- where every train is
S.now = function (W, L, t) { // how far along, and which way
  var c = S.track(W, L), u = (((t + L.id * 733) % c.all) + c.all) % c.all, i = c.go.length - 1; while (c.go[i].t > u) i--; var g = c.go[i], v = u - g.t - g.rest, k = g.b > g.a ? 1 : -1, s0 = c.at[g.a]; if (v <= 0) return { s: s0, k: k, v: 0, stop: g.a, to: g.b, wait: -v, rest: g.rest };
  var ra = Math.min(S.V / S.A, g.run / 2), top = S.A * ra, z = v < ra ? S.A * v * v / 2 : v > g.run - ra ? g.d - S.A * (g.run - v) * (g.run - v) / 2 : S.A * ra * ra / 2 + top * (v - ra); return { s: s0 + k * z, k: k, v: v < ra ? S.A * v : v > g.run - ra ? S.A * (g.run - v) : top, stop: -1, from: g.a, to: g.b };
};
S.point = function (P, s) { // smooth round the corners
  var n = P.length - 1, i = K.clamp(Math.round(s), 0, n), t = K.clamp(s - i + 0.5, -1, 2), c = P[i], a = P[i - 1] || [2 * c[0] - P[i + 1][0], 2 * c[1] - P[i + 1][1]], b = P[i + 1] || [2 * c[0] - a[0], 2 * c[1] - a[1]], ax = (a[0] + c[0]) / 2, ay = (a[1] + c[1]) / 2, bx = (b[0] + c[0]) / 2, by = (b[1] + c[1]) / 2, u = 1 - t;
  return [u * u * ax + 2 * u * t * c[0] + t * t * bx, u * u * ay + 2 * u * t * c[1] + t * t * by, 2 * u * (c[0] - ax) + 2 * t * (bx - c[0]), 2 * u * (c[1] - ay) + 2 * t * (by - c[1])];
};
S.trains = function (W, frac) {
  var t = W.t + (frac || 0); if (S._tt === t && S._tw === W && S._tv === S.v) return S._tl; S._tt = t; S._tw = W; S._tv = S.v; return S._tl = S.lines(W).filter(function (L) { return !S.shut(W, L); }).map(function (L) { var c = S.track(W, L), n = S.now(W, L, t); n.L = L; n.car = S.OFF.map(function (o) { return S.point(c.P, n.s + o); }); return n; });
};
S.hold = function (W, x, y, nx, ny) { // somebody about to step onto the rails looks both ways first
  if (!S.on(W, nx, ny) || S.on(W, Math.round(x), Math.round(y))) return false; var T = S.trains(W, 0); for (var i = 0; i < T.length; i++) { var t = T[i]; for (var j = 0; j < 4; j++) { var c = t.car[j]; if (Math.hypot(c[0] - nx, c[1] - ny) < (t.v > 0.02 ? 7 : 1.7)) return true; } } return false;
};

// ---- roads and rails share the ground
var net0 = N.key; N.key = function (q) { var W = S._cw; return net0(q) ^ (W ? (S.sum(W) * 2654435 | 0) : 0); };
var nn0 = N.net; N.net = function (W, q) { S._cw = W; return nn0(W, q); };
N.rail = function (W, x, y, d) { var f = S.on(W, x, y); if (!f) return 0; if (f === 2) return 1; var m = S._g.m[y * W.w + x]; return m === 10 && !(d & 1) || m === 5 && d & 1 ? 0 : 1; }; // 1 if a road cannot go this way over these rails
var trips0 = N.trips; N.trips = function (W, q) { var L = trips0(W, q); if (!S.lines(W).length) return L; return L.map(function (r) { return S.clip(W, r); }).filter(Boolean); };
S.clip = function (W, r) { // carts keep to one side of the line, so nothing is ever hit
  if (r._cv === S.v && r._cs) return r._cs === 1 ? null : r._cs; var best = [], cur = []; r.p.forEach(function (p) { if (S.on(W, p[0], p[1])) { if (cur.length > best.length) best = cur; cur = []; } else cur.push(p); }); if (cur.length > best.length) best = cur; var o = best.length === r.p.length ? r : best.length > 12 ? Object.assign({}, r, { p: best.slice(best[0] === r.p[0] ? 0 : 2, best[best.length - 1] === r.p[r.p.length - 1] ? undefined : -2) }) : null; hide(r, '_cv', S.v); hide(r, '_cs', o || 1); return o;
};
var long0 = N.long; N.long = function (W) { var L = long0(W); return S.lines(W).length ? L.map(function (r) { return S.clip(W, r); }).filter(Boolean) : L; };
N.allLong = long0;
var lot0 = F.lot, ON = null; F.lot = function (W, pl, k) { ON = S.lines(W).length ? S.map(W) : null; try { return lot0(W, pl, k); } finally { ON = null; } };
var flat0 = F.flat; F.flat = function (W, x, y) { if (!flat0(W, x, y)) return false; if (S.on(W, x, y)) return false; if (ON) { var i = y * W.w + x, f = ON.f; if (f[i - 1] || f[i + 1] || f[i - W.w] || f[i - 2 * W.w] || f[i - 1 - W.w] || f[i + 1 - W.w]) return false; } return true; };
var build0 = K.buildable; K.buildable = function (W, x, y, t) { return build0(W, x, y, t) && !(W.folk && S.on(W, x, y)); };

var ok0 = K.beastOk; if (ok0) K.beastOk = function (W, k, x, y, an) { return ok0(W, k, x, y, an) && !(k !== 'fish' && S.on(W, x, y)); }; // the line is fenced, for the good of the deer

// anybody still on the line when a train is coming gets off it, sideways
S.off = function (W, o, sp) { var x = Math.round(o.x), y = Math.round(o.y), b = null, bd = 9, k, r; for (k = 0; k < 4; k++) for (r = 1; r < 3; r++) { var X = x + D4[k][0] * r, Y = y + D4[k][1] * r; if (S.on(W, X, Y)) continue; if (!K.walkable(W, X, Y)) break; var d = Math.hypot(X - o.x, Y - o.y); if (d < bd) { bd = d; b = [X, Y]; } break; } if (!b) return false; var m = Math.min(sp, bd) / (bd || 1); o.x += (b[0] - o.x) * m; o.y += (b[1] - o.y) * m; return true; };
var step0 = K.step; K.step = function (W) {
  step0(W); if (!W.folk || !W.folk.rails || !W.folk.rails.length || K.Skip && K.Skip.on) return; W.agents.forEach(function (a) { if (a.act && (a.act.k === 'sail' || a.act.lk === 'swim') || !S.on(W, Math.round(a.x), Math.round(a.y))) return; var T = S.trains(W, 0), near = T.some(function (t) { return t.car.some(function (c) { return Math.hypot(c[0] - a.x, c[1] - a.y) < (t.v > 0.01 ? 6 : 1.6); }); }); if (near || !(a.path && a.path.length)) { if (S.off(W, a, 0.2) && near && a.path && a.path.length) a.path = null; } });
  W.animals.forEach(function (n) { if (n.k !== 'fish' && S.on(W, Math.round(n.x), Math.round(n.y)) && S.off(W, n, 0.12)) { n.tx = Math.round(n.x); n.ty = Math.round(n.y); } });
};

// ---- what steam does to the world
var cap0 = F.cap; F.cap = function (W, q) { var c = cap0(W, q); return S.station(q) ? Math.round(c * 1.1) : c; };
var era0 = N.era; N.era = function (lv) { return lv >= S.LV ? 4 : era0(lv); };
S.boat = function (r) { return !!r.st; };
S.ENG = ['Patience', 'Goliath', 'Little Thunder', 'Old Reliable', 'the Kettle', 'Perseverance', 'Hot Potato', 'Duchess', 'Black Bess', 'Lightning', 'Sunday Best', 'the Grumbler'];
S.name = function (W, L, k) { return W.folk.pl[0] && L.st.indexOf(W.folk.pl[0].id) >= 0 ? (k ? 'Old Eve' : 'Old Adam') : S.ENG[Math.floor(K.hash2(L.id, k ? 5 : 2) * S.ENG.length)]; };
S.tick = function (W, dt) {
  var O = W.folk; if (!O || !O.tr.some(function (T) { return T.lv >= S.LV; })) return; var R = O.rails = O.rails || []; S.mend(W); R = O.rails; if (R.length) S.sweep(W);
  O.pl.slice().forEach(function (q) {
    var T = F.tribe(W, q.tr); if (T.lv < S.LV) return; var pop = F.size(W, q); if (pop < 90) return; var L = S.of(W, q.id), r, who;
    if (!q.b.some(function (b) { return b[2] === 'works'; }) && K.chance(dt * 0.05) && F.raise(W, q, 'works') && !O.works) { O.works = 1; who = D.captain(W, q); F.tell(W, q.n + ' builds a works with a chimney taller than any castle. ' + (who ? who.n + ' pulls' : 'Somebody pulls') + ' a lever, and forty looms start at once.', 'wonder'); }
    if (K.chance(dt * (R.length && q !== O.pl[0] ? L ? 0.03 : 0.06 : 0.2)) && (r = S.lay(W, q))) { var first = !O.train; O.train = 1; who = D.captain(W, q); if (first) F.tell(W, (who ? who.n + ' of ' + q.n : q.n) + ' lays iron rails all the way to ' + (r.sea ? 'the far shore' : r.o.n) + ' and sends a fire down them on wheels. Everybody runs away, and then everybody wants a go.', 'wonder'); else if (r.sea) F.tell(W, q.n + ' lays rails right across the island to the far shore. On washing day the whole town goes to look at the sea, which they have had all along.', 'hope'); else F.tell(W, 'The railway reaches ' + r.o.n + ' from ' + q.n + '. ' + K.pick(['The cows will not look at it.', 'It used to be four days. It is now one sandwich.', 'The whole town stands on the platform to see nothing happen, and then it happens.', 'An old man asks where the horse is.']), C.big(W, 'folk')); }
    if (!T.sun && q.b.some(function (b) { return b[2] === 'works'; }) && K.chance(dt * 0.02)) { T.sun = W.t; F.tell(W, 'The mill hands of ' + q.n + ' put down their tools and stand outside in the rain until they are given one day a week off. They call it washing day.', C.big(W, 'folk')); }
  });
  R.forEach(function (L) { if (S.shut(W, L)) return; var P = L.st.filter(function (id) { return id > 0; }).map(function (id) { return F.place(W, id); }), f = P.reduce(function (n, q) { return n + q.food; }, 0) / P.length; P.forEach(function (q, i) { q.food += (f - q.food) * Math.min(1, dt * 0.5); q.gold = Math.min(90, (q.gold || 0) + dt * 0.8); F.tribe(W, q.tr).k += dt * 5; var o = P[i - 1]; if (o && o.tr !== q.tr && O.rel) { var key = C.key(o.tr, q.tr); O.rel[key] = Math.min(1, (O.rel[key] == null ? 0.1 : O.rel[key]) + dt * 0.02); } });
    if (F.tribe(W, P[0].tr).lv < 11 && K.chance(dt * 0.002)) { var q0 = K.pick(P), dr = D.captain(W, q0); if (dr) { F.die(W, dr, 'when a boiler burst'); F.tell(W, 'The boiler of ' + S.name(W, L, 0) + ' bursts outside ' + q0.n + '. ' + dr.n + ' was driving. After that they fit a valve.', 'folk'); } } });
  D.routes(W).forEach(function (r) { if (r.st) return; var a = F.place(W, r.a), b = F.place(W, r.b); if (!a || !b || F.tribe(W, a.tr).lv < S.LV && F.tribe(W, b.tr).lv < S.LV || !K.chance(dt * 0.05)) return; r.st = W.t; if (!O.boat) { O.boat = 1; F.tell(W, 'A ship leaves ' + a.n + ' for ' + b.n + ' with no wind at all, and gets there first. The sailmakers go very quiet.', 'wonder'); } });
  if (!O.fair && R.length > 4 && K.chance(dt * 0.03)) { var h = K.pick(O.pl.filter(function (q) { return S.of(W, q.id) && F.tribe(W, q.tr).lv >= S.LV; })); if (h) { O.fair = { q: h.n, t: W.t }; F.tell(W, h.n + ' builds a hall of glass and asks the whole world to bring its best thing. There are engines in it, and spices, and a chair made of fish bones, and people come by train to stare at each other.', 'wonder'); } }
};
var folk0 = K.folkTick; K.folkTick = function (W) { folk0(W); S.tick(W, F.dt()); };
var load0 = K.deserialize; K.deserialize = function (s) { var W = load0(s); S.v++; return W; };
})();
