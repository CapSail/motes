(function () {
'use strict';
// Roads. Feet wear a line from the fire to every door. As a people learn, the same line becomes a lane, then laid stone,
// then cobbles, then a paved street with a pavement each side. Highways join towns on the same land. And what a town has
// outgrown comes down: old houses, old stores, fields left in the middle of the streets.
var K = (typeof window !== 'undefined' ? window : globalThis).K, F = K.Folk, C = K.Crown;
var N = K.Road = { v: 0, NAME: ['a trodden line', 'footpaths', 'cart lanes', 'stone walkways', 'cobbled streets', 'paved streets'] }, D4 = N.D4 = [[0, 1], [1, 0], [0, -1], [-1, 0]], BIT = [1, 2, 4, 8], HALF = 24;
N.want = function (lv) { return lv >= 8 ? 5 : lv >= 7 ? 4 : lv >= 5 ? 3 : lv >= 3 ? 2 : lv >= 1 ? 1 : 0; };
N.era = function (lv) { return lv >= 8 ? 3 : lv >= 7 ? 2 : lv >= 4 ? 1 : 0; };
var hide = function (o, k, v) { Object.defineProperty(o, k, { value: v, enumerable: false, configurable: true, writable: true }); };

// ---- the net of one town, kept as a tree that leads home to the fire. Three letters a step: across, down, which way on
N.read = function (q) { var m = {}, s = q.rd || ''; for (var i = 0; i + 2 < s.length; i += 3) { var x = s.charCodeAt(i) - 48 - HALF, y = s.charCodeAt(i + 1) - 48 - HALF; m[x + ',' + y] = { x: x, y: y, d: s.charCodeAt(i + 2) - 48, u: 0, m: 0 }; } return m; };
N.root = function (W, q) { // where all the roads of a town meet: the fire, or the first clear step in front of whatever stands there
  var S = K.solids ? K.solids(W) : null, H = F.blocks(W), L = [[0, 1], [0, 2], [1, 1], [-1, 1], [1, 2], [-1, 2], [2, 0], [-2, 0], [0, -2]]; for (var i = 0; i < L.length; i++) { var x = q.x + L[i][0], y = q.y + L[i][1], g = y * W.w + x; if (!F.flat(W, x, y) || S && S[g] || H[g]) continue; return L[i]; } return L[0]; };
N.write = function (q, m) { var s = ''; for (var k in m) { var t = m[k]; s += String.fromCharCode(t.x + 48 + HALF, t.y + 48 + HALF, 48 + t.d); } q.rd = s; };
N.doors = function (W, q, b) { // where the road should end for this building
  var x = b[0] - q.x, y = b[1] - q.y, L; if (b[2] === 'field' || b[2] === 'halt') return []; if (b[2] === 'station' || b[2] === 'airport') L = [[x + 2, y], [x - 2, y], [x + 2, y - 1], [x - 2, y - 1], [x + 3, y], [x - 3, y], [x, y - 2]]; else if (b[2] === 'harbour') { var v = K.Trade.DIR[b[4]]; L = v[1] > 0 ? [[x + 2, y], [x - 2, y], [x, y - 1]] : v[1] < 0 ? [[x, y + 1]] : [[x, y + 1], [x - v[0] * 2, y], [x, y - 1]]; } else L = [[x, y + 1], [x - 1, y + 1], [x + 1, y + 1]];
  return L.filter(function (p) { return Math.abs(p[0]) < HALF && Math.abs(p[1]) < HALF && F.flat(W, q.x + p[0], q.y + p[1]); });
};
N.cost = function (W, q) { // what it costs to lay a road over each square near here
  var n = HALF * 2 + 1, c = new Float32Array(n * n), H = F.blocks(W), S = K.solids ? K.solids(W) : null, x, y, i, j; for (y = -HALF; y <= HALF; y++) for (x = -HALF; x <= HALF; x++) {
    var X = q.x + x, Y = q.y + y, k = (y + HALF) * n + x + HALF; if (!K.inb(W, X, Y) || X < 1 || Y < 1 || X > W.w - 2 || Y > W.h - 2) { c[k] = 1e6; continue; } var g = Y * W.w + X, t = W.ter[g], o = W.obj[g]; c[k] = t < 2 || t === 18 || t === 20 ? 1e6 : t === 8 || t === 13 ? 7 : t === 9 ? 3 : t === 6 ? 1.6 : 1;
    if (o) c[k] += /^(lm_|rich_|ruin)/.test(o.k) ? 1e6 : /^(bush_|tree_fruit|grain)/.test(o.k) ? 5 : /^tree/.test(o.k) ? 0.8 : 0; if (S && S[g] && S[g] < 9 || H[g]) c[k] += 1e6; }
  var put = function (x, y, v) { if (Math.abs(x) <= HALF && Math.abs(y) <= HALF) c[(y + HALF) * n + x + HALF] += v; };
  put(0, 0, 1e6); // never through the fire
  q.b.forEach(function (b) { var bx = b[0] - q.x, by = b[1] - q.y, big = b[2] === 'castle'; for (j = big ? -3 : b[2] === 'field' ? 0 : -2; j <= 0; j++) for (i = big ? -3 : -1; i <= (big ? 3 : 1); i++) put(bx + i, by + j, b[2] === 'field' ? 5 : j === 0 || big && j > -2 ? 1e6 : 3.5); });
  c.W = W; c.q = q; return c;
};
N.rail = function () { return 0; };
N.route = function (c, m, from) { // cheapest way from a door to the road that is already there
  var n = HALF * 2 + 1, dist = new Float32Array(n * n).fill(1e9), way = new Int8Array(n * n).fill(-1), B = [], s = (from[1] + HALF) * n + from[0] + HALF, i, d; if (c[s] > 1e5) return null; for (i = 0; i < 128; i++) B.push([]); dist[s] = 0; B[0].push(s); var left = 1;
  for (d = 0; left > 0 && d < 4000; d++) { var L = B[d & 127]; while (L.length) { var k = L.pop(); left--; if (Math.round(dist[k]) !== d) continue; var x = k % n - HALF, y = ((k / n) | 0) - HALF; if (m[x + ',' + y]) { // found it: walk back to the door, pointing each step this way
    var out = []; while (k !== s) { var e = way[k], pk = k - D4[e][0] - D4[e][1] * n; out.push([pk % n - HALF, ((pk / n) | 0) - HALF, e]); k = pk; } return out; }
    for (var a = 0; a < 4; a++) { var X = x + D4[a][0], Y = y + D4[a][1]; if (Math.abs(X) > HALF || Math.abs(Y) > HALF) continue; var j = (Y + HALF) * n + X + HALF, w = c[j]; if (w > 1e5 || N.rail(c.W, c.q.x + X, c.q.y + Y, a) || N.rail(c.W, c.q.x + x, c.q.y + y, a)) continue; var nd = d + Math.max(1, Math.round(w * 10 + (way[k] >= 0 && way[k] !== a ? 6 : 0))); if (nd - d > 126) nd = d + 126; if (nd < dist[j]) { dist[j] = nd; way[j] = a; B[nd & 127].push(j); left++; } } } }
  return null;
};
N.key = function (q) { var s = q.b.length; for (var i = 0; i < q.b.length; i++) { var b = q.b[i]; if (b[2] !== 'field') s = (s * 31 + b[0] * 7 + b[1] * 13 + b[2].length) | 0; } return s; };
N.net = function (W, q) {
  if (N._ct !== W.t || N._cw !== W) { N._ct = W.t; N._cw = W; N._cn = W.folk.pl.reduce(function (n, p) { var c = C.castle(p); return c ? (n * 31 + c[0] * 7 + c[1]) | 0 : n; }, 7); } var key = N.key(q) ^ N._cn, H = F.blocks(W); if (q._net && q._nk === key) return q._net; hide(q, '_nk', key); var m = N.read(q), rt = N.root(W, q), ro = rt[0] + ',' + rt[1], c = null, near = {}, i, k, t, B = q.b.filter(function (b) { return b[2] !== 'field'; }), hit = {};
  hide(q, '_root', rt); if (m[ro] && m[ro].d < 4 || !m[ro]) { m = {}; m[ro] = { x: rt[0], y: rt[1], d: 4, u: 0, m: 0 }; } for (k in m) if (k !== ro && m[k].d > 3) m[k].bad = 1;
  B.forEach(function (b) { var big = b[2] === 'castle' ? 2 : 0; for (i = -big; i <= big; i++) for (k = big ? -1 : 0; k <= 0; k++) hit[(b[0] - q.x + i) + ',' + (b[1] - q.y + k)] = 1; });
  hit['0,0'] = 1; for (k in m) if ((hit[k] || H[(q.y + m[k].y) * W.w + q.x + m[k].x]) && k !== ro) m[k].bad = 1; // something has been put up across the road
  for (k in m) { t = m[k]; if (t.d < 4 && (N.rail(W, q.x + t.x, q.y + t.y, t.d) || N.rail(W, q.x + t.x + D4[t.d][0], q.y + t.y + D4[t.d][1], t.d))) t.bad = 1; }
  for (k in m) { t = m[k]; for (i = 0; i < 400 && t && t.d < 4 && !t.bad; i++) t = m[(t.x + D4[t.d][0]) + ',' + (t.y + D4[t.d][1])]; if (!t || t.bad || t.d < 4) m[k].cut = 1; } for (k in m) if (m[k].cut || m[k].bad) delete m[k];
  B.forEach(function (b) {
    var L = N.doors(W, q, b), at = L.filter(function (p) { return m[p[0] + ',' + p[1]]; })[0]; if (!at) for (i = 0; i < L.length && !at; i++) { c = c || N.cost(W, q); var r = N.route(c, m, L[i]); if (!r) continue; r.forEach(function (p) { m[p[0] + ',' + p[1]] = { x: p[0], y: p[1], d: p[2], u: 0, m: 0 }; var g = (q.y + p[1]) * W.w + q.x + p[0], o = W.obj[g]; if (o && !/^(lm_|rich_|ruin|bush_|tree_fruit|grain)/.test(o.k)) W.obj[g] = null; }); at = L[i]; }
    if (!at) return; near[b[0] + ',' + b[1]] = at; t = m[at[0] + ',' + at[1]]; for (i = 0; i < 400 && t; i++) { t.u++; if (t.d > 3) break; t = m[(t.x + D4[t.d][0]) + ',' + (t.y + D4[t.d][1])]; } });
  for (k in m) if (!m[k].u && k !== ro) delete m[k]; // a road nobody uses goes back to grass
  for (k in m) { t = m[k]; if (t.d > 3) continue; var u = m[(t.x + D4[t.d][0]) + ',' + (t.y + D4[t.d][1])]; if (u) { t.m |= BIT[t.d]; u.m |= BIT[(t.d + 2) % 4]; } }
  N.write(q, m); hide(q, '_net', m); hide(q, '_door', near); N.v++; return m;
};

// ---- highways: one road between neighbours on the same land
N.way = function (W, a, b) {
  var x0 = Math.max(1, Math.min(a.x, b.x) - 12), x1 = Math.min(W.w - 2, Math.max(a.x, b.x) + 12), y0 = Math.max(1, Math.min(a.y, b.y) - 12), y1 = Math.min(W.h - 2, Math.max(a.y, b.y) + 12), n = x1 - x0 + 1, h = y1 - y0 + 1, dist = new Float32Array(n * h).fill(1e9), way = new Int8Array(n * h).fill(-1), B = [], S = K.solids ? K.solids(W) : null, G = N.map(W).c, hard = F.blocks(W), i; for (i = 0; i < 128; i++) B.push([]);
  N.net(W, a); N.net(W, b); var s = (b.y + b._root[1] - y0) * n + b.x + b._root[0] - x0, e = (a.y + a._root[1] - y0) * n + a.x + a._root[0] - x0, left = 1; dist[s] = 0; B[0].push(s);
  for (var d = 0; left > 0 && d < 9000; d++) { var L = B[d & 127]; while (L.length) { var k = L.pop(); left--; if (dist[k] !== d) continue; if (k === e) { var out = '', c = e; while (c !== s) { var w = way[c]; out += (w + 2) % 4; c -= D4[w][0] + D4[w][1] * n; } return out; }
    var x = k % n, y = (k / n) | 0; for (var q = 0; q < 4; q++) { var X = x + D4[q][0], Y = y + D4[q][1]; if (X < 0 || Y < 0 || X >= n || Y >= h) continue; var g = (Y + y0) * W.w + X + x0, t = W.ter[g], j = Y * n + X, o = W.obj[g]; if (N.rail(W, X + x0, Y + y0, q) || N.rail(W, x + x0, y + y0, q)) continue; if (j !== e && (X + x0 === a.x && Y + y0 === a.y || X + x0 === b.x && Y + y0 === b.y || t < 2 || t === 18 || t === 20 || W.land[g] && W.land[g] !== a.l || hard[g] || S && S[g] && S[g] < 9 || o && /^(lm_|rich_|ruin)/.test(o.k))) continue;
      var v = Math.round((G[g] ? 5 : t === 8 || t === 13 ? 70 : t === 9 ? 28 : t === 6 ? 16 : 10) + (o && /^tree/.test(o.k) ? 5 : 0) + (way[k] >= 0 && way[k] !== q ? 4 : 0)), nd = d + v; if (nd < dist[j]) { dist[j] = nd; way[j] = q; B[nd & 127].push(j); left++; } } } }
  return null;
};
N.link = function (W, q) {
  var O = W.folk, R = O.ways = O.ways || [], near = O.pl.filter(function (o) { return o !== q && o.l === q.l && (o.rl || 0) > 1 && K.dist(o.x, o.y, q.x, q.y) < 64 && !R.some(function (r) { return r.a === q.id && r.b === o.id || r.b === q.id && r.a === o.id; }) && (o.tr === q.tr || !(O.war && O.war[C.key(o.tr, q.tr)])); }).sort(function (a, b) { return K.dist(a.x, a.y, q.x, q.y) - K.dist(b.x, b.y, q.x, q.y); })[0];
  if (!near || R.filter(function (r) { return r.a === q.id || r.b === q.id; }).length > 2 || R.length > 60) return false; var p = N.way(W, q, near); if (!p || p.length > 130) { q.nw = W.t; return false; }
  var x = q.x + q._root[0], y = q.y + q._root[1]; R.push({ id: O.nid++, a: q.id, b: near.id, p: p, t: W.t, x: x, y: y }); N.v++; for (var i = 0; i < p.length; i++) { var v = D4[+p[i]]; x += v[0]; y += v[1]; var g = y * W.w + x, o = W.obj[g]; if (o && !/^(lm_|rich_|ruin|bush_|tree_fruit|grain)/.test(o.k)) W.obj[g] = null; } q.nw = 0; F.hist(W, 'A road is finished between ' + q.n + ' and ' + near.n + '. It used to be a rumour and a bog.'); return true;
};

// ---- the whole world's roads, square by square: which ways it joins (m), how busy it is (c: 1 door path, 2 side street, 3 main street, 4 highway), whose it is (o)
N.map = function (W) {
  var g = N._g; if (!g || g.W !== W) g = N._g = { W: W, m: new Uint8Array(W.w * W.h), c: new Uint8Array(W.w * W.h), o: new Uint16Array(W.w * W.h), v: -1, t: -1e9 }; if (!W.folk) return g; if (Math.abs(W.t - g.t) > 300 || g.v !== N.v) { g.t = W.t; W.folk.pl.forEach(function (q) { N.net(W, q); }); } if (g.v === N.v) return g; g.v = N.v; g.m.fill(0); g.c.fill(0);
  W.folk.pl.forEach(function (q) { var m = N.net(W, q); for (var k in m) { var t = m[k], i = (q.y + t.y) * W.w + q.x + t.x; g.m[i] |= t.m; g.c[i] = Math.max(g.c[i], t.u > 3 ? 3 : t.u > 1 ? 2 : 1); g.o[i] = q.id; } });
  (W.folk.ways || []).forEach(function (r) { var a = F.place(W, r.a); if (!a || !F.place(W, r.b)) return; var x = r.x, y = r.y; for (var i = 0; i < r.p.length; i++) { var k = +r.p[i], j = y * W.w + x; g.m[j] |= BIT[k]; if (!g.c[j]) { g.c[j] = 4; g.o[j] = q2(i, r); } x += D4[k][0]; y += D4[k][1]; j = y * W.w + x; g.m[j] |= BIT[(k + 2) % 4]; if (!g.c[j]) { g.c[j] = 4; g.o[j] = q2(i, r); } } });
  g.v = N.v; return g;
};
var q2 = function (i, r) { return i < r.p.length / 2 ? r.a : r.b; };
N.at = function (W, x, y) { return N.map(W).c[y * W.w + x]; };
N.level = function (W, i) { // how good the road is on this square, from 0 to 5; new paving spreads outward from the fire
  var g = N._g, c = g.c[i], q = c && F.place(W, g.o[i]); if (!q) return -1; var l = q.rl || 0; if (c === 4) return l >= 5 ? 4 : l >= 4 ? 3 : l >= 3 ? 2 : 1; if (l && Math.hypot(i % W.w - q.x, ((i / W.w) | 0) - q.y) > (W.t - (q.rt || 0)) / K.DAY * 3 + 1.5) l--; return c === 3 ? l : c === 2 ? Math.min(l, Math.max(1, l - 1)) : Math.min(3, l, Math.max(1, l - 1));
};
N.bridge = function (W, x, y) { var t = W.ter[y * W.w + x]; return (t === 8 || t === 13) && N.at(W, x, y) > 0; };

// ---- what this does to everything else: nobody builds on the road, and everybody would rather walk on it
var lot0 = F.lot, NOLOT = null; F.lot = function (W, pl, k) { NOLOT = pl.b.length > 2 ? N.map(W) : null; try { return lot0(W, pl, k); } finally { NOLOT = null; } };
var flat0 = F.flat; F.flat = function (W, x, y) { return flat0(W, x, y) && !(NOLOT && NOLOT.c[y * W.w + x] > 0 && NOLOT.c[(y - 1) * W.w + x] > 0); };
N.busy = function (W, x, y, fld) { var g = NOLOT; if (!g) return 0; var i = y * W.w + x; if (g.c[i] || g.c[i - 1] > 1 || g.c[i + 1] > 1) return 1e6; if (fld) return 0; var s = 0; for (var d = -1; d <= 1; d++) for (var u = 1; u < 3; u++) if (g.c[i - u * W.w + d] > 1) s += 1.6; for (u = 1; u < 4; u++) if (g.c[i + u * W.w]) { s -= 2.4 / u; break; } return s; };
var build0 = K.buildable; K.buildable = function (W, x, y, t) { return build0(W, x, y, t) && !(W.folk && W.folk.pl.length && N.at(W, x, y) > 1); };

// ---- pulling down and building again
N.OLD = { thatch: 'The last thatched hut in {p} comes down. An old woman takes the door home.', any: 'The last of the old houses in {p} comes down. Nobody can remember who built it.' };
N.stamp = function (W, q, T) { if (q.er != null) return; q.er = 1; q.b.forEach(function (b) { if (/^(house|store|kiln|hall)$/.test(b[2]) && b[4] == null) b[4] = T.lv >= 7 && (b[2] !== 'house' || K.hash2(b[1], b[0]) < 0.22) ? 6 : T.lv; }); };
N.renew = function (W, q, dt) {
  var T = F.tribe(W, q.tr), now = N.era(T.lv), i, b; N.stamp(W, q, T); q.b.forEach(function (o) { if (o[4] == null && /^(house|store|kiln|hall)$/.test(o[2])) o[4] = T.lv; });
  var to = N.want(T.lv); if ((q.rl || 0) < to && W.t - (q.rt || 0) > K.DAY * 12 / (to - (q.rl || 0)) && K.chance(dt * 0.08 * (to - (q.rl || 0)))) { q.rl = (q.rl || 0) + 1; q.rt = W.t; var lead = (T.king ? C.title(T) : 'The elders'); F.hist(W, ['', q.n + ' has walked the same way to the water so often that it is a path now.', q.n + ' widens its paths into lanes, because a sledge will not turn round in a ditch.', q.n + ' lays flat stones where the mud was. People go out just to walk on them.', lead + ' has the streets of ' + q.n + ' cobbled. Every cart can be heard coming for a mile.', q.n + ' paves its main street and puts a raised walk down each side. The carts have the middle, and the people keep their shoes clean.', q.n + ' covers its cobbles with one smooth black skin and paints lines on it. The cobbles are still under there.'][q.rl]); }
  if ((q.rl || 0) > 1 && T.lv >= 3 && !(W.t - (q.nw || -1e9) < K.DAY * 40) && K.chance(dt * 0.05)) N.link(W, q);
  if (T.lv >= 5 && F.size(W, q) > 110 && K.chance(dt * 0.12)) { i = q.b.findIndex(function (o) { return o[2] === 'field' && Math.hypot(o[0] - q.x, o[1] - q.y) < 7.5; }); if (i >= 0) { b = q.b.splice(i, 1)[0]; q.out = 1; if (!F.raise(W, q, 'field')) q.b.push(b); else if (K.Founders && K.Founders.gone(W, q, b)) ; else if (!q.oh && (q.oh = 1)) F.hist(W, 'The old field in the middle of ' + q.n + ' is moved out past the last houses. There are streets there now.'); } }
  if (!now || !K.chance(dt * 0.35)) return; var L = q.b.filter(function (o) { return /^(house|store|kiln|hall)$/.test(o[2]) && N.era(o[4]) < now; }); if (!L.length) return; L.sort(function (u, v) { return N.era(u[4]) - N.era(v[4]) || u[3] - v[3]; }); b = L[0]; i = q.b.indexOf(b);
  q.b.splice(i, 1); F.blocks(W)[b[1] * W.w + b[0]] = 0; var s = b[2] === 'hall' ? null : F.lot(W, q, b[2]), P = s ? s : [b[0], b[1]], nb = [P[0], P[1], b[2], W.t, T.lv]; q.b.push(nb); if (s) F.clear(W, s[0], s[1], 1); F.blocks(W)[P[1] * W.w + P[0]] = 1; q.re = (q.re || 0) + 1; if (K.Founders) K.Founders.gone(W, q, b);
  if (L.length === 1) F.hist(W, (F.styleOf(W, q) === 'thatch' ? N.OLD.thatch : N.OLD.any).replace('{p}', q.n)); else if (q.er !== now + 1) { q.er = now + 1; F.hist(W, 'In ' + q.n + ' they start pulling down the old houses and building better ones. Nothing is thrown away that can be burned, eaten or sat on.'); }
};
N.tick = function (W, dt) { var O = W.folk; if (!O) return; O.pl.forEach(function (q) { if (q.b.length > 1) N.renew(W, q, dt); }); if (O.ways) { var n = O.ways.length; O.ways = O.ways.filter(function (r) { return F.place(W, r.a) && F.place(W, r.b); }); if (O.ways.length !== n) N.v++; } };
var folk0 = K.folkTick; K.folkTick = function (W) { folk0(W); N.tick(W, F.dt()); };
var load0 = K.deserialize; K.deserialize = function (s) { var W = load0(s); N.v++; return W; };

// ---- carts: worked out from the clock, like the ships. From somewhere useful to somewhere useful, a stop at each end
N.path = function (q, b) { var at = q._door && q._door[b[0] + ',' + b[1]], m = q._net, L = [], t = at && m[at[0] + ',' + at[1]]; for (var i = 0; i < 400 && t; i++) { L.push([q.x + t.x, q.y + t.y]); if (t.d > 3) return L; t = m[(t.x + D4[t.d][0]) + ',' + (t.y + D4[t.d][1])]; } return null; };
N.join = function (A, B) { var on = {}, i; A.forEach(function (p, j) { on[p[0] + ',' + p[1]] = j + 1; }); for (i = 0; i < B.length; i++) { var j = on[B[i][0] + ',' + B[i][1]]; if (j) return A.slice(0, j).concat(B.slice(0, i).reverse()); } return A.concat(B.slice().reverse()); };
N.trips = function (W, q) { // the runs carts make in this town
  N.net(W, q); var key = q._nk + ':' + (q.rl || 0) + ':' + (W.folk.ways || []).length; if (q._tk === key) return q._tr; var T = F.tribe(W, q.tr), out = [], want = { market: 5, harbour: 6, mill: 4, store: 4, castle: 3, hall: 3, kiln: 2, house: 1 }; if ((q.rl || 0) >= 2 && T.lv >= 4) {
    var P = q.b.filter(function (b) { return want[b[2]]; }).map(function (b) { return [N.path(q, b), want[b[2]] + K.hash2(b[0], b[1]) * 2, b]; }).filter(function (p) { return p[0] && p[0].length > 2; }).sort(function (a, b) { return b[1] - a[1]; }); for (var i = 0; i + 1 < P.length && out.length < (T.lv >= 11 ? 5 : T.lv >= 7 ? 3 : 2); i += 2) { var p = N.join(P[i][0], P[i + 1][0]); if (p.length > 9) out.push({ p: p.slice(2, -2), id: q.id * 10 + i, q: q }); } }
  hide(q, '_tk', key); hide(q, '_tr', out); return out;
};
N.TILE = 15; N.REST = 260;
N.cart = function (W, r, frac) { var n = r.p.length - 1, go = n * N.TILE, round = 2 * (go + N.REST), u = (W.t + (frac || 0) + r.id * 733) % round, back = u >= go + N.REST, v = back ? u - go - N.REST : u, stop = v < N.REST, f = stop ? 0 : (v - N.REST) / N.TILE; if (back) f = n - f; var i = Math.min(n - 1, Math.floor(f)), a = r.p[i], b = r.p[i + 1], z = f - i, s = back ? -1 : 1, dx = (b[0] - a[0]) * s, dy = (b[1] - a[1]) * s; return { x: K.lerp(a[0], b[0], z) - dy * 0.17, y: K.lerp(a[1], b[1], z) + dx * 0.13, dx: dx, dy: dy, stop: stop, r: r }; };
N.long = function (W) { return (W.folk.ways || []).map(function (r) { if (r._l) return r._l; var a = F.place(W, r.a), x = r.x, y = r.y, L = [[x, y]]; for (var i = 0; i < r.p.length; i++) { x += D4[+r.p[i]][0]; y += D4[+r.p[i]][1]; L.push([x, y]); } hide(r, '_l', { p: L, id: r.id, q: a, far: r }); return r._l; }); };
})();
