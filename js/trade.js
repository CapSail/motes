(function () {
'use strict';
// Ships and trade. Towns near the sea build harbours, ships go back and forth between them along real sea lanes, and what
// they carry changes both ends: food, money, ideas, new things to wear, and now and then a sickness or a black flag.
var K = (typeof window !== 'undefined' ? window : globalThis).K, F = K.Folk, C = K.Crown;
var D = K.Trade = { LV: 8, MAX: 26, TILE: 8, STAY: 600 }; // ticks for a ship to go one step, and ticks in harbour
D.GOODS = { thatch: ['wool', 'It itches, and nobody will take it off.'], long: ['timber', 'Every plank is argued over.'], mud: ['salt', 'The soup is worth eating at last.'], stilt: ['spice', 'Nobody there can stop sneezing.'], hide: ['fine leather', 'Everybody\'s boots creak now.'], turf: ['furs', 'The rich are far too warm, and very proud of it.'], stone: ['glass', 'Three windows are broken by evening.'] };
D.good = function (W, q) { return D.GOODS[F.styleOf(W, q)][0]; };
D.routes = function (W) { return W.folk && W.folk.trade || []; };
D.of = function (W, id) { return D.routes(W).filter(function (r) { return r.a === id || r.b === id; }); };
D.shut = function (W, r) { var a = F.place(W, r.a), b = F.place(W, r.b); return !a || !b || !!(W.folk.war && W.folk.war[C.key(a.tr, b.tr)]); };
var DIR = D.DIR = [[0, 1], [1, 0], [-1, 0], [0, -1]];

// ---- harbours: a bit of shore with deep, clear water in front of it
D.site = function (W, pl) {
  var best = null, bs = 1e9, S = F.blocks(W), sea = function (x, y) { return y > 0 && y < W.h - 1 && K.isSea(W, (x + W.w) % W.w, y); };
  for (var dy = -17; dy <= 17; dy++) for (var dx = -18; dx <= 18; dx++) {
    var d = Math.hypot(dx, dy), x = pl.x + dx, y = pl.y + dy; if (d < 4 || d > 18 || !F.flat(W, x, y) || W.land[y * W.w + x] !== pl.l) continue;
    for (var k = 0; k < 4; k++) {
      var v = DIR[k], ok = true, s = d + [0, 0.5, 0.5, 5][k] + K.hash2(x, y); if (s >= bs) continue;
      for (var i = 1; i < 8 && ok; i++) ok = sea(x + v[0] * i, y + v[1] * i) && (i < 3 || sea(x + v[0] * i + v[1], y + v[1] * i + v[0]) && sea(x + v[0] * i - v[1], y + v[1] * i - v[0]));
      if (!ok || F.near(W, x, y) || K.Steam && K.Steam.close(W, x, y) || W.structs.some(function (q) { return Math.abs(q.x - x) < 4 && Math.abs(q.y - y) < 4; }) || pl.b.some(function (b) { return Math.abs(b[0] - x) < (b[2] === 'castle' ? 6 : 3) && Math.abs(b[1] - y) < (b[2] === 'castle' ? 5 : 3); })) continue;
      if (W.agents.some(function (a) { return Math.abs(a.x - x) < 2 && Math.abs(a.y - y) < 2; }) || K.sparesWay && !K.sparesWay(W, x, y, S, 0, 1)) continue; bs = s; best = [x, y, k];
    }
  }
  return best;
};
D.harbour = function (W, pl) {
  if (pl.hb) return pl.hb; if (pl.nohb && W.t - pl.nohb < K.DAY * 60) return null; var s = D.site(W, pl); if (!s) { pl.nohb = W.t; return null; } var v = DIR[s[2]];
  pl.b.push([s[0], s[1], 'harbour', W.t, s[2]]); F.clear(W, s[0], s[1], 1); F._fb = null; pl.hb = { x: (s[0] + v[0] * 5 + v[1] * 1.5 + W.w) % W.w | 0, y: Math.round(s[1] + v[1] * 5 + Math.abs(v[0]) * 1.5) }; for (var i = 5; i > 1 && !K.isSea(W, pl.hb.x, pl.hb.y); i--) pl.hb = { x: (s[0] + v[0] * i + W.w) % W.w, y: s[1] + v[1] * i }; return pl.hb;
};
D.shoal = function (W) { // how badly a tall ship would sit here: 3 is touching the shore, 0 is open water
  if (D._sW === W) return D._s; var w = W.w, h = W.h, S = new Uint8Array(w * h); for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) { if (K.isSea(W, x, y) && !(K.City && K.City.strip(W, x, y))) continue; for (var b = -3; b <= 4; b++) for (var a = -5; a <= 5; a++) { var Y = y + b; if (Y < 0 || Y >= h) continue; var j = Y * w + (x + a + w) % w, d = Math.max(Math.abs(a) / 5, Math.abs(b) / (b < 0 ? 3 : 4)), v = d < 0.4 ? 3 : d < 0.7 ? 2 : 1; if (v > S[j]) S[j] = v; } }
  D._sW = W; return D._s = S;
};
D.berths = function (W, q) { // one at the quay, the rest at anchor with room to swing
  if (q._bt) return q._bt; var S = D.shoal(W), L = [[q.hb.x, q.hb.y]], c = []; for (var y = -11; y <= 11; y++) for (var x = -16; x <= 16; x++) { var X = (q.hb.x + x + W.w) % W.w, Y = q.hb.y + y; if (Y < 2 || Y > W.h - 3 || S[Y * W.w + X] > 1 || !K.isSea(W, X, Y)) continue; c.push([q.hb.x + x, Y, Math.hypot(x, y * 1.4)]); }
  c.sort(function (a, b) { return a[2] - b[2]; }); for (var i = 0; i < c.length && L.length < 6; i++) if (L.every(function (o) { return Math.abs(o[0] - c[i][0]) >= 6 || Math.abs(o[1] - c[i][1]) >= 5; }) && D.clearWay(W, [q.hb.x, q.hb.y, c[i][0], c[i][1]], 1)) L.push([c[i][0], c[i][1]]);
  Object.defineProperty(q, '_bt', { value: L, enumerable: false, configurable: true, writable: true }); return L;
};
D.side = function (W, r, S) { // how far to the right of the middle a ship can keep, smoothed so it never hops
  if (r._sd) return r._sd; var n = Math.max(4, Math.ceil(r.len / 2)), out = [1, -1].map(function (k) {
    var ox = [], oy = [], ok = [], i, j; for (i = 0; i <= n; i++) { var p = K.wayAt(r.w, i / n), a = K.wayAt(r.w, Math.max(0, (i - 1) / n)), b = K.wayAt(r.w, Math.min(1, (i + 1) / n)), dx = (b[0] - a[0]) * k, dy = (b[1] - a[1]) * k, l = Math.hypot(dx, dy) || 1, x = -dy / l * 1.9, y = dx / l * 1.9, q = K.clamp(Math.round(p[1] + y), 0, W.h - 1) * W.w + ((Math.round(p[0] + x) % W.w) + W.w) % W.w; ox.push(x); oy.push(y); ok.push(S[q] < 3 ? Math.min(1, i / 5, (n - i) / 5) : 0); }
    var o = []; for (i = 0; i <= n; i++) { var m = 1, sx = 0, sy = 0, c = 0; for (j = Math.max(0, i - 4); j <= Math.min(n, i + 4); j++) { m = Math.min(m, ok[j] + Math.abs(i - j) * 0.25); sx += ox[j]; sy += oy[j]; c++; } o.push(sx / c * m, sy / c * m); } return o; });
  Object.defineProperty(r, '_sd', { value: out, enumerable: false, configurable: true, writable: true }); return out;
};
D.load = function (W, id) { return D.of(W, id).reduce(function (n, r) { return n + r.s; }, 0); };
D.clearWay = function (W, w, strict) { // a lane that would cross dry land is no lane
  if (!w || w.length < 4) return false; var n = K.wayLen(w), bad = 0; for (var i = 0; i <= n; i += 1.5) { var p = K.wayAt(w, i / n), x = ((Math.round(p[0]) % W.w) + W.w) % W.w, y = Math.round(p[1]); if (i > 2 && i < n - 2 && !K.isSea(W, x, y)) bad++; } return bad < (strict ? 1 : 2);
};
D.open = function (W, q) { // a captain looks for somewhere worth going
  var O = W.folk, L = O.trade = O.trade || [], me = D.good(W, q), mine = D.of(W, q.id), c = O.pl.filter(function (o) { return o !== q && !o.gone && F.size(W, o) > 40 && F.tribe(W, o.tr).lv >= C.LV - 1 && K.gdist(W, q.x, q.y, o.x, o.y) > 24 && !mine.some(function (r) { return r.a === o.id || r.b === o.id; }) && D.of(W, o.id).length < 3 && D.load(W, o.id) < 4 && !(O.war && O.war[C.key(q.tr, o.tr)]) && !(q.no && q.no.indexOf(o.id) >= 0); })
    .map(function (o) { return [o, K.gdist(W, q.x, q.y, o.x, o.y) * (D.good(W, o) === me ? 1.6 : 1) * (o.l === q.l ? 1.5 : 1) * K.rf(0.7, 1.3)]; }).sort(function (a, b) { return a[1] - b[1]; })[0]; if (!c) return null;
  var o = c[0], h = D.harbour(W, q), g = h && D.harbour(W, o); if (!h) return null; if (!g) { (q.no = q.no || []).push(o.id); return null; }
  var w = K.seaWay(W, h.x, h.y, g.x, g.y, D.shoal(W)); if (!D.clearWay(W, w)) { (q.no = q.no || []).push(o.id); return null; }
  var r = { id: O.nid++, a: q.id, b: o.id, w: w, len: Math.round(K.wayLen(w)), t: W.t, s: 1 }; L.push(r); for (var i = 0; i <= r.len; i += 5) { var p = K.wayAt(w, i / r.len); F.see(W, ((Math.round(p[0]) % W.w) + W.w) % W.w, K.clamp(Math.round(p[1]), 0, W.h - 1), 5); } return r;
};
D.captain = function (W, q) { var A = C.adults(W, q); return A.length ? K.pick(A) : null; };

// ---- where every ship is, worked out from the clock alone, so nothing has to be moved or saved
D.ships = function (W, frac) {
  var out = [], t = W.t + (frac || 0), n = {}, S = D.shoal(W); D.routes(W).forEach(function (r) {
    var a = F.place(W, r.a), b = F.place(W, r.b); if (!a || !b || !a.hb || !b.hb) return; var i, slot = []; for (i = 0; i < r.s; i++) slot.push([n[r.a] = (n[r.a] || 0) + 1, n[r.b] = (n[r.b] || 0) + 1]);
    if (D.shut(W, r)) return; var go = r.len * (r.st ? 5 : D.TILE), round = 2 * (go + D.STAY); for (i = 0; i < r.s; i++) {
      var u = (t + round * (i / r.s) + r.id * 977) % round, back = u >= go + D.STAY, v = back ? u - go - D.STAY : u, moor = v < D.STAY, f = moor ? 0 : (v - D.STAY) / go, F1 = back ? 1 - f : f, p = K.wayAt(r.w, F1), nx = K.wayAt(r.w, K.clamp(F1 + (back ? -1 : 1) * 1.5 / r.len, 0, 1)), dx = nx[0] - p[0], dy = nx[1] - p[1], x = p[0], y = p[1], m = moor;
      if (moor) { // coming in to its own berth, a while there, then out again
        var q = back ? b : a, B = D.berths(W, q), k = B[(slot[i][back ? 1 : 0] - 1) % B.length], ox = K.gdx(W, q.hb.x, k[0]), oy = k[1] - q.hb.y, g = Math.min(1, v / 110, (D.STAY - v) / 110); g = g * g * (3 - 2 * g); x = q.hb.x + ox * g; y = q.hb.y + oy * g; if (g < 1 && (ox || oy)) { m = false; dx = v < D.STAY / 2 ? ox : -ox; }
      } else { // keep to the right, so ships meeting on a lane pass each other
        var O = D.side(W, r, S)[back ? 1 : 0], z = F1 * (O.length / 2 - 1), z0 = Math.min(O.length / 2 - 2, Math.floor(z)), zf = z - z0; x += K.lerp(O[z0 * 2], O[z0 * 2 + 2], zf); y += K.lerp(O[z0 * 2 + 1], O[z0 * 2 + 3], zf);
      }
      out.push({ r: r, i: i, x: ((x % W.w) + W.w) % W.w, y: y, dx: dx, back: back, moor: m, from: back ? r.b : r.a, to: back ? r.a : r.b });
    } }); return out;
};
var N1 = ['Grey', 'Patient', 'Lucky', 'Salt', 'Proud', 'Second', 'Merry', 'Crooked', 'Early', 'Northern', 'Quiet', 'Golden'], N2 = ['Heron', 'Widow', 'Lantern', 'Promise', 'Gull', 'Daughter', 'Turnip', 'Anchor', 'Whale', 'Kettle', 'Star', 'Goat'];
D.name = function (r, i) { return 'the ' + N1[Math.floor(K.hash2(r.id, i + 3) * 12)] + ' ' + N2[Math.floor(K.hash2(i + 7, r.id) * 12)]; };

// ---- money comes in, and towns grow on it
var cap0 = F.cap; F.cap = function (W, pl) { var c = cap0(W, pl); return pl.gold ? Math.round(c * (1 + 0.2 * Math.min(1, pl.gold / 60))) : c; };
D.wealth = function (q) { var g = q.gold || 0; return g > 50 ? 'rich' : g > 20 ? 'well off' : g > 5 ? 'getting by nicely' : ''; };
D.tick = function (W, dt) {
  var O = W.folk; if (!O || !O.tr.some(function (T) { return T.lv >= D.LV; })) return; var L = O.trade = O.trade || [], i;
  O.trade = L = L.filter(function (r) { var a = F.place(W, r.a), b = F.place(W, r.b); return a && b && a.hb && b.hb; });
  O.pl.forEach(function (q) {
    var T = F.tribe(W, q.tr); if (T.lv < D.LV) return; var pop = F.size(W, q); if (pop < 60) return; var mine = D.of(W, q.id);
    if (L.length < D.MAX && mine.length < 2 + (q.gold > 30 ? 1 : 0) && K.chance(dt * (mine.length ? 0.012 : 0.05))) {
      var r = D.open(W, q); if (r) { var o = F.place(W, r.b), cp = D.captain(W, q), first = !O.sailed; O.sailed = 1; F.tell(W, (cp ? cp.n : 'A captain') + ' of ' + q.n + ' takes a tall ship to ' + o.n + ', ' + (r.len * 9).toLocaleString('en') + ' miles by sea, and comes back with ' + D.good(W, o) + '.' + (first ? ' By spring everybody wants a ship.' : ''), first ? 'wonder' : C.big(W, 'folk')); D.arrive(W, q, o); D.arrive(W, o, q); }
    }
    if (q.hb && !q.b.some(function (b) { return b[2] === 'light'; }) && mine.length && K.chance(dt * 0.04)) D.light(W, q);
    if (pop > 120 && !q.b.some(function (b) { return b[2] === 'mill'; }) && K.chance(dt * 0.03)) F.raise(W, q, 'mill');
    if (q.gold > 0) q.gold = Math.max(0, q.gold * (1 - dt * 0.02));
  });
  for (i = 0; i < L.length; i++) {
    var r1 = L[i], a = F.place(W, r1.a), b = F.place(W, r1.b), A = F.tribe(W, a.tr), B = F.tribe(W, b.tr), key = C.key(a.tr, b.tr); if (D.shut(W, r1)) continue; var far = Math.min(2, r1.len / 90) * r1.s * (D.good(W, a) === D.good(W, b) ? 0.6 : 1), robbed = O.pir && O.pir.r === r1.id;
    if (!robbed) { a.gold = Math.min(90, (a.gold || 0) + dt * far); b.gold = Math.min(90, (b.gold || 0) + dt * far); a.food = Math.min(1.4, a.food + dt * 0.02); b.food = Math.min(1.4, b.food + dt * 0.02); A.k += dt * 4 * far; if (A !== B) { B.k += dt * 4 * far; if (O.rel) O.rel[key] = Math.min(1, (O.rel[key] == null ? 0.1 : O.rel[key]) + dt * 0.012); } }
    if (r1.s < 3 && D.load(W, a.id) < 4 && D.load(W, b.id) < 4 && K.chance(dt * 0.008 * far)) r1.s++;
    if (r1.s > 0 && K.chance(dt * (r1.st ? 0.0025 : 0.005))) { var nm = D.name(r1, r1.s - 1); if (r1.s > 1) r1.s--; var c2 = D.captain(W, a); if (c2 && K.chance(0.5)) F.die(W, c2, 'lost at sea'); else c2 = null; F.tell(W, 'A storm takes ' + nm + ', between ' + a.n + ' and ' + b.n + '.' + (c2 ? ' ' + c2.n + ' was aboard.' : ' The crew walk home from a beach, very slowly.'), 'folk'); }
    if ((a.sick > W.t) !== (b.sick > W.t) && K.chance(dt * 0.03)) { var ill = a.sick > W.t ? b : a, ot = ill === a ? b : a; if (W.t - (ill.illT || -1e9) < K.DAY * 45 || W.t - (ot.illT || -1e9) < K.DAY * 12) continue; ill.illT = W.t; ill.sick = W.t + K.DAY * 5; F.tell(W, 'The sickness comes ashore at ' + ill.n + ' with a cargo of ' + D.good(W, ot) + '.', 'folk'); }
  }
  D.pirates(W, dt, L);
  if (!O.round && L.length > 6 && K.chance(dt * 0.012)) { var q0 = K.pick(O.pl.filter(function (q) { return q.hb && F.tribe(W, q.tr).lv >= D.LV; })), cp0 = q0 && D.captain(W, q0); if (cp0) { O.round = { n: cp0.n, q: q0.n, t: W.t }; F.tell(W, cp0.n + ' of ' + q0.n + ' sails east for three years and comes home from the west. The scholars had said for ages that the world is round. Now somebody has been to look. ' + (cp0.f ? 'She' : 'He') + ' is insufferable about it.', 'wonder'); if (K.onBig) K.onBig('people', null, 'round'); } }
};
D.arrive = function (W, q, from) { // the first time a thing nobody has seen comes off a ship
  var T = F.tribe(W, q.tr), g = D.GOODS[F.styleOf(W, from)]; T.got = T.got || {}; if (T.got[g[0]] || g[0] === D.good(W, q)) return; T.got[g[0]] = W.t; F.hist(W, 'The first ' + g[0] + (g[0] === 'furs' ? ' reach ' : ' reaches ') + q.n + '. ' + g[1]);
};
D.light = function (W, q) { // on the shore, a little way along from the harbour
  var h = q.b.find(function (b) { return b[2] === 'harbour'; }), best = null, bs = 1e9, S = F.blocks(W); if (!h) return; for (var dy = -9; dy <= 9; dy++) for (var dx = -9; dx <= 9; dx++) { var x = h[0] + dx, y = h[1] + dy, d = Math.hypot(dx, dy); if (d < 3.5 || d > 9 || d >= bs || !F.flat(W, x, y) || W.land[y * W.w + x] !== q.l || !K.coastal(W, x, y) || F.near(W, x, y) || K.Steam && K.Steam.close(W, x, y)) continue; if (q.b.some(function (b) { return Math.abs(b[0] - x) < (b[2] === 'castle' ? 5 : 3) && Math.abs(b[1] - y) < (b[2] === 'castle' ? 4 : 3); }) || W.structs.some(function (s) { return Math.abs(s.x - x) < 3 && Math.abs(s.y - y) < 3; }) || W.agents.some(function (a) { return Math.abs(a.x - x) < 2 && Math.abs(a.y - y) < 2; }) || K.sparesWay && !K.sparesWay(W, x, y, S, 0, 1)) continue; bs = d; best = [x, y]; }
  if (best) { q.b.push([best[0], best[1], 'light', W.t]); F.clear(W, best[0], best[1], 1); F._fb = null; F.hist(W, 'There is a light on the rocks at ' + q.n + ' now, and somebody whose whole job is keeping it lit.'); }
};
D.pirates = function (W, dt, L) {
  var O = W.folk, P = O.pir, r; if (!P) { if (L.length > 5 && K.chance(dt * 0.014)) { r = K.pick(L.filter(function (o) { return o.len > 45 && !D.shut(W, o); })); if (!r) return; var T = F.tribe(W, F.place(W, r.a).tr), n = F.syl(T, 2); O.pir = { r: r.id, f: K.rf(0.35, 0.65), t: W.t, n: K.cap(n) + ' ' + K.pick(['Blacktooth', 'the Eel', 'Halfhand', 'No-Nose', 'the Tax Collector', 'Longspoon']) }; F.tell(W, 'A black flag is seen between ' + F.place(W, r.a).n + ' and ' + F.place(W, r.b).n + '. They say the captain is called ' + O.pir.n + '.', C.big(W, 'danger')); } return; }
  r = L.find(function (o) { return o.id === P.r; }); if (!r) { O.pir = null; return; } var a = F.place(W, r.a), b = F.place(W, r.b); a.gold = Math.max(0, (a.gold || 0) - dt * 1.5); b.gold = Math.max(0, (b.gold || 0) - dt * 1.5);
  if (W.t - P.t > K.DAY * 3 && K.chance(dt * 0.09)) { var T2 = F.tribe(W, a.tr), who = T2.king ? C.title(T2) : 'The sailors of ' + a.n; O.pir = null; F.tell(W, K.chance(0.25) ? P.n + ' grows old, buys a farm near ' + b.n + ', and is never asked where the money came from.' : who + ' sends six ships after ' + P.n + '. Five come back, and the lane is open again.', 'folk'); }
};
var folk0 = K.folkTick; K.folkTick = function (W) { folk0(W); D.tick(W, F.dt()); };
})();
