// Motes — seeing the families: their houses and fields, the people walking between them, who is whose child, and the
// villages on the globe. Only what is near the camera is alive here; everything that matters is decided in folk.js.
(function () {
'use strict';
var K = window.K, R = K.R, U = K.UI, F = K.Folk, B = R.brush, limb = B.limb, oval = B.oval, poly = B.poly, line = B.line, sh = R.shadeOf, h2 = K.hash2, TS = 16, $ = function (id) { return document.getElementById(id); };
var V = K.FolkView = { act: {}, sel: 0 };

// ---- houses. Each land has its own way of building, and each people hangs its own colour over the door
var HW = 36, HH = 34, rows = function (x, a, b, y0, y1, step, col, w) { for (var y = y0; y < y1; y += step) line(x, a, y, b, y, w || 0.35, col); };
var door = function (x, cx, y, w, h, T) { poly(x, [[cx - w / 2 - 0.6, y], [cx - w / 2 - 0.6, y - h], [cx, y - h - 1.4, cx + w / 2 + 0.6, y - h], [cx + w / 2 + 0.6, y]], '#4a3322'); poly(x, [[cx - w / 2, y], [cx - w / 2, y - h + 0.3], [cx, y - h - 0.7, cx + w / 2, y - h + 0.3], [cx + w / 2, y]], '#1d140d'); poly(x, [[cx - w / 2 - 0.4, y - h + 0.2], [cx + w / 2 + 0.4, y - h + 0.2], [cx + w / 2, y - h + 2.3], [cx + 0.3, y - h + 1.6], [cx - w / 2 + 0.2, y - h + 2.6]], T.c[0]); line(x, cx - w / 2, y - h + 0.6, cx + w / 2, y - h + 0.6, 0.5, T.c[1]); };
var win = function (x, a, b) { oval(x, a, b, 1.25, 1.25, '#4a3322'); oval(x, a, b, 0.85, 0.85, '#1d140d'); };
var chim = function (x, a, b) { poly(x, [[a - 1.2, b + 5], [a - 1, b], [a + 1, b], [a + 1.2, b + 5]], '#77716a'); line(x, a - 1.1, b + 0.2, a + 1.1, b + 0.2, 0.7, '#4e4a45'); };
var straw = function (x, P, a, d, l) { // a roof of straw or leaves: combed downward, darker at the edge
  poly(x, P, a); x.save(); x.beginPath(); x.moveTo(P[0][0], P[0][1]); P.slice(1).forEach(function (p) { p.length > 2 ? x.quadraticCurveTo(p[0], p[1], p[2], p[3]) : x.lineTo(p[0], p[1]); }); x.closePath(); x.clip();
  for (var i = 0; i < 90; i++) { var u = h2(i, 3) * HW, v = h2(i, 9) * 22, s = (u - HW / 2) * 0.05; line(x, u, v, u + s, v + 2.6, 0.42, i % 3 ? d : l); } x.restore();
};
var HOUSE = {
  thatch: function (x, T, n) { poly(x, [[6, 31], [6.4, 18], [29.6, 18], [30, 31]], n ? '#c9b48c' : '#a98a5e'); rows(x, 7, 29.4, 22, 31, 3.1, 'rgba(70,46,22,.35)'); [6.6, 12, 24, 29.4].forEach(function (a) { line(x, a, 18.6, a, 30.8, 0.9, '#6b4a2e'); }); door(x, 18, 31, 4.6, 7.4, T); win(x, 26.4, 24.4); straw(x, [[2, 21], [7, 8, 14, 4.6], [22, 4.6], [29, 8, 34, 21], [18, 17.4, 2, 21]], '#b89a58', '#8b6d36', '#d9c07e'); line(x, 13.6, 4.8, 22.4, 4.8, 1.4, '#7a5a30'); },
  long: function (x, T, n) { poly(x, [[4, 31], [4, 19.6], [32, 19.6], [32, 31]], '#7d5a3a'); for (var a = 6.4; a < 32; a += 2.6) line(x, a, 20, a, 31, 0.36, '#53381f'); door(x, 12, 31, 4.4, 7.4, T); win(x, 20.4, 25); win(x, 27, 25); poly(x, [[1.6, 21.4], [6.4, 7], [29.6, 7], [34.4, 21.4]], n ? '#7b4a38' : '#5f4a37'); rows(x, 3, 33, 10, 21, 2.7, '#3f2f22', 0.42); for (a = 0; a < 26; a++) line(x, 5 + h2(a, 2) * 26, 8 + Math.floor(h2(a, 5) * 5) * 2.7, 5 + h2(a, 2) * 26, 10.4 + Math.floor(h2(a, 5) * 5) * 2.7, 0.3, '#3f2f22'); line(x, 6, 7, 30, 7, 1.1, '#8b6a48'); line(x, 6.4, 7.4, 4.6, 3.4, 0.9, '#8b6a48'); line(x, 29.6, 7.4, 31.4, 3.4, 0.9, '#8b6a48'); },
  mud: function (x, T, n) { poly(x, [[5, 31], [6, 13.4], [30, 13.4], [31, 31]], '#c39a68'); poly(x, [[12, 14], [12.4, 6.6], [24, 6.6], [24.4, 14]], '#b48a58'); line(x, 5.6, 13.4, 30.4, 13.4, 1.4, '#dcb986'); line(x, 12, 6.8, 24.4, 6.8, 1.1, '#dcb986'); for (var a = 8; a < 30; a += 4.2) oval(x, a, 16.4, 0.75, 0.75, '#5e4027'); door(x, 18, 31, 4.6, 7.8, T); win(x, 10.4, 23); win(x, 26, 23); win(x, 18, 10.6); if (n) line(x, 6.6, 27.4, 13, 27.4, 0.9, T.c[0]), line(x, 23, 27.4, 29.8, 27.4, 0.9, T.c[0]); },
  stilt: function (x, T) { [7, 14, 22, 29].forEach(function (a) { line(x, a, 25, a, 32, 1.2, '#5e4229'); }); poly(x, [[5, 26.4], [6, 15], [30, 15], [31, 26.4]], '#9a7a4c'); for (var a = 7.4; a < 30; a += 1.9) line(x, a, 15.4, a, 26, 0.3, '#6c5130'); line(x, 4, 26.4, 32, 26.4, 1.2, '#6f5032'); door(x, 18, 26.4, 4.4, 6.8, T); line(x, 16.6, 26, 15.4, 32.6, 0.6, '#6f5032'); line(x, 19.4, 26, 18.2, 32.6, 0.6, '#6f5032'); rows(x, 16, 19, 28, 32.6, 1.6, '#6f5032', 0.45); straw(x, [[1.6, 19], [9, 12, 18, 1.4], [27, 12, 34.4, 19], [18, 15.6, 1.6, 19]], '#7e8a4c', '#58632f', '#a3ab68'); },
  hide: function (x, T, n) { poly(x, [[4.4, 31], [15.6, 6.6], [20.4, 6.6], [31.6, 31], [18, 33.4, 4.4, 31]], '#b59a72'); line(x, 9.6, 19.6, 26.6, 19.6, 1.3, T.c[0]); line(x, 8.8, 21.4, 27.4, 21.4, 0.5, T.c[1]); line(x, 12, 14.6, 8.4, 29.4, 0.3, '#7d6442'); line(x, 23.6, 14, 28, 29.6, 0.3, '#7d6442'); [[15, 2.4, 19, 9], [21.4, 2, 16.6, 9], [18, 1.6, 18, 9]].forEach(function (q) { line(x, q[0], q[1], q[2], q[3], 0.65, '#5e4229'); }); poly(x, [[15, 31.6], [18, 19.6], [21.4, 31.6]], '#1d140d'); poly(x, [[21.4, 31.6], [18, 19.6], [24.4, 30.4]], '#d0b68c'); },
  turf: function (x, T, n) { poly(x, [[2, 31.4], [3, 16, 11, 10.4], [18, 7.4, 25, 10.4], [33, 16, 34, 31.4]], '#66704c'); for (var i = 0; i < 80; i++) { var a = 4 + h2(i, 1) * 28, b = 11 + h2(i, 6) * 18; line(x, a, b, a + 0.3, b - 1.3, 0.4, i % 2 ? '#848f62' : '#4b5438'); } poly(x, [[11.6, 31.4], [11.6, 19], [18, 14.4], [24.4, 19], [24.4, 31.4]], '#775539'); for (a = 13; a < 24; a += 1.8) line(x, a, 19, a, 31, 0.3, '#4c3421'); line(x, 10.8, 19.8, 18, 14.2, 1, '#98724c'); line(x, 25.2, 19.8, 18, 14.2, 1, '#98724c'); door(x, 18, 31.4, 4.4, 7.4, T); },
  stone: function (x, T, n) { poly(x, [[5, 31], [5, 17.6], [31, 17.6], [31, 31]], '#8b867c'); for (var i = 0; i < 44; i++) oval(x, 6.2 + (i % 11) * 2.3 + (Math.floor(i / 11) % 2) * 1.1, 19.4 + Math.floor(i / 11) * 3.3, 0.95, 1.2, i % 3 ? '#a19c91' : '#726d64'); door(x, 18, 31, 4.6, 7.6, T); win(x, 9.6, 24); win(x, 26.6, 24); poly(x, [[2.4, 19.6], [8, 7], [28, 7], [33.6, 19.6]], n ? '#8a4c3a' : '#565a62'); rows(x, 4, 32, 10, 19.4, 2.6, 'rgba(20,16,20,.45)', 0.42); line(x, 7.6, 7, 28.4, 7, 1, '#a8a297'); }
};
V.paint = function (key, w, h, fn) { // painted once, then kept
  var c = R.cache[key]; if (c) return c; c = R.cache[key] = document.createElement('canvas'); c.width = w; c.height = h; var z = R.FINE, cv = document.createElement('canvas'); cv.width = w * z; cv.height = h * z;
  var x = cv.getContext('2d', { willReadFrequently: true }); x.setTransform(z, 0, 0, z, 0, 0); x.lineJoin = 'round'; fn(x); x.setTransform(1, 0, 0, 1, 0, 0); R.finish(x, w * z, h * z, { lx: -1, la: 0.14, sa: 0.18, ol: 0.3 }); c._hi = cv; return c;
};
V.sprite = function (W, pl, b) {
  var T = F.tribe(W, pl.tr), st = F.styleOf(W, pl), k = b[2], n = T.lv > 3 ? 1 : 0, key = 'fv_' + k + st + n + T.id;
  if (k === 'house') return V.paint(key, HW, HH, function (x) { HOUSE[st](x, T, n); if (T.lv > 2 && /thatch|long|stone/.test(st)) chim(x, 27, 3.6); });
  if (k === 'hall') return V.paint(key, 58, 50, function (x) { x.save(); x.scale(1.6, 1.45); HOUSE[st === 'hide' ? 'long' : st](x, T, 1); x.restore(); [8, 49].forEach(function (a) { line(x, a, 48, a, 20, 1, '#5e4229'); poly(x, [[a + 0.6, 20.6], [a + 6, 22], [a + 0.6, 27]], T.c[0]); }); });
  if (k === 'store') return V.paint(key, 22, 26, function (x) { [6, 16].forEach(function (a) { line(x, a, 19, a, 25, 1.2, '#5e4229'); }); poly(x, [[4, 20.4], [4.6, 10], [17.4, 10], [18, 20.4]], '#a98a5e'); rows(x, 5, 17.4, 12.4, 20, 2.2, '#765a36'); straw(x, [[1.4, 12.4], [6, 7, 11, 1.6], [16, 7, 20.6, 12.4], [11, 10.4, 1.4, 12.4]], '#b89a58', '#8b6d36', '#d9c07e'); });
  if (k === 'kiln') return R.structSprite({ type: 'kiln' });
  return null;
};
V.field = function (T, s, v) { // rows of something, as far as two people can hoe
  return V.paint('fv_field' + s + v, 42, 26, function (x) { poly(x, [[2, 4], [20, 2.4, 40, 3.6], [40.6, 23], [22, 25, 1.4, 23.4]], s === 3 ? '#8c8478' : '#6d5136'); for (var r = 0; r < 5; r++) { var y = 6.4 + r * 4; line(x, 3.4, y + 0.8, 39, y + 0.6, 1.2, s === 3 ? '#a8a29a' : '#59402a'); if (s === 3) continue; for (var i = 0; i < 15; i++) { var a = 4.4 + i * 2.4 + h2(i, r) * 0.8, hg = s === 0 ? 1.4 : s === 1 ? 2.8 : 3.4, c = s === 2 ? (i % 2 ? '#c9a04a' : '#e0bd68') : (i % 2 ? '#5f8a42' : '#82a85a'); line(x, a, y, a + (h2(r, i) - 0.5), y - hg, 0.62, c); if (s === 2) oval(x, a, y - hg, 0.55, 0.9, '#efd080'); } } });
};

// ---- the people you can see. A body appears when the camera is near, and picks up its day where it would be
var HATS = [0, 1, 2, 3, 1, 2];
V.look = function (W, p) { // small when small, grey when old, dressed the way their people dress
  var a = F.age(W, p), T = F.tribe(W, p.tr), ad = K.clamp((a - 2) / 15, 0, 1), L = Object.assign({}, p.look); L.h = (p.look.h || 1) * (0.5 + 0.5 * ad);
  if (T.id && a > 5) L.shirt = h2(p.id, 8) < 0.62 ? T.c[0] : p.look.shirt; return { L: L, kid: 1 - ad, age: a };
};
V.fit = function (W, p, T, a) { var pl = F.place(W, p.pl), cold = pl && K.tempAt(W, pl.y) < 5; return { tier: T.lv >= 2 ? 2 : T.lv ? 1 : 0, cold: cold, day: h2(p.id, 5) > 0.45 ? (a - 22) : 0, trim: T.c[1], hat: a > 14 ? (h2(p.id, 6) < 0.7 ? HATS[T.id % 6] : 0) : 0, band: T.c[0], cloak: cold && h2(p.id, 7) > 0.6 }; };
V.homeOf = function (pl, p) { var H = pl.b.filter(function (b) { return b[2] === 'house'; }); return H.length ? H[(p.fa || p.id) % H.length] : null; };
V.spot = function (W, pl, x, y, r) { for (var i = 0; i < 14; i++) { var X = Math.round(x + (Math.random() - 0.5) * 2 * r), Y = Math.round(y + (Math.random() - 0.5) * 2 * r); if (K.walkable(W, X, Y) && !K.isWater(W, X, Y) && W.land[Y * W.w + X] === pl.l && !pl.b.some(function (b) { return Math.abs(b[0] - X) < 2 && b[1] - Y >= 0 && b[1] - Y < 2 && b[2] !== 'field'; }) && !V.taken(W, X, Y)) return { x: X, y: Y }; } return null; };
V.taken = function (W, X, Y) { for (var i in V.act) { var a = V.act[i], e = a.path && a.path.length ? a.path[a.path.length - 1] : null; if (!a.inside && (Math.round(a.x) === X && Math.round(a.y) === Y || e && e[0] === X && e[1] === Y)) return true; } return W.structs.some(function (s) { var hut = s.type === 'hut' || s.type === 'leanto' || s.type === 'tent'; return Math.abs(s.x - X) < (hut ? 2 : 1) && s.y - Y >= 0 && s.y - Y < (hut ? 2 : 1); }); };
V.DO = [['gather', 6], ['till', 6], ['talk', 4], ['sit', 3], ['craft', 4], ['walk', 4]];
V.plan = function (W, m) { // what next
  var pl = F.place(W, m.p.pl), hr = K.hourOf(W.t), h = V.homeOf(pl, m.p), kid = m.age < 12, late = hr > 20.4 || hr < 6 || hr < 7.4 && h2(m.p.id, 11) > 0.5, wet = /rain|storm/.test(W.weather.k) && h2(m.p.id, W.t / 900 | 0) > 0.4; m.act = null; m.path = null; m.asleep = false;
  if (late || wet) { if (h) { if (m.inside) { m.wait = 40; return; } V.go(W, m, h[0], h[1] + 1, 'in'); } else if (late) { var fr = Math.hypot(m.x - pl.x, m.y - pl.y) > 4.5 && V.spot(W, pl, pl.x, pl.y + 1, 3); if (fr) V.go(W, m, fr.x, fr.y, 'bed'); else { m.asleep = true; m.wait = 200; } } return; } // no roof: down by the fire with the others
  m.inside = 0; var k = kid ? K.pick(['walk', 'walk', 'talk', 'sit']) : K.wpick(V.DO, function (d) { return d[1]; })[0], q = null;
  if (k === 'till') { var f = pl.b.filter(function (b) { return b[2] === 'field'; }); if (f.length && K.seasonAt(W, pl.y) < 3) { f = K.pick(f); q = V.spot(W, pl, f[0], f[1], 1.2); } else k = 'gather'; }
  if (k === 'talk') { var o = Object.keys(V.act).map(function (i) { return V.act[i]; }).filter(function (z) { return z !== m && z.p.pl === m.p.pl && !z.inside && !z.asleep && Math.abs(z.x - m.x) < 12; }); if (o.length) { o = K.pick(o); q = V.spot(W, pl, o.x, o.y, 1.4); m.withP = o; } else k = 'walk'; }
  if (k === 'sit' || k === 'craft') q = V.spot(W, pl, pl.x, pl.y + 1, 2.6); if (!q) q = V.spot(W, pl, pl.x, pl.y, k === 'gather' ? 11 : 7); if (!q) { m.wait = 60; return; } V.go(W, m, q.x, q.y, k);
};
V.go = function (W, m, x, y, then) { m.then = then; m.wait = 0; if (V.paths > 2) { m.wait = 3; return; } V.paths++; var p = null; try { p = K.findPath(W, Math.round(m.x), Math.round(m.y), Math.round(x), Math.round(y)); } catch (e) { } if (p && p.length) { m.path = p.slice(); m.act = { k: 'move' }; } else { m.path = null; m.wait = 30; if (then === 'in') { m.inside = 1; } } };
V.arrive = function (W, m) {
  m.path = null; m.act = null; var k = m.then; m.wait = 50 + Math.random() * 110; m.then = null;
  if (k === 'bed') { m.asleep = true; m.wait = 200; } else if (k === 'in') { m.inside = 1; m.wait = 40; } else if (k === 'gather') m.act = { k: 'gather', src: {}, st: { k: 'bush_red' } }; else if (k === 'till') m.act = { k: 'till', st: {} }; else if (k === 'sit') m.act = { k: 'lact', lk: 'sit', st: {} }; else if (k === 'craft') m.act = { k: 'craft', st: {} };
  else if (k === 'talk') { m.act = { k: 'talk' }; if (m.withP) m.dir = m.withP.x < m.x ? -1 : 1; if (m.age > 3 && Math.random() < 0.3) { var T = F.tribe(W, m.p.tr), w = K.pick(F.WORDS); m.say = { text: K.cap(T.w[w]) + (Math.random() < 0.3 ? '?' : '.'), gloss: K.cap(w), rt: Date.now() }; } }
};
V.make = function (W, p, pl) {
  var l = V.look(W, p), h = V.homeOf(pl, p), hr = K.hourOf(W.t), m = { idn: 1000 + p.id, p: p, vil: 1, dir: h2(p.id, 1) > 0.5 ? 1 : -1, walk: 0, worn: [], em: {}, look: l.L, kid: l.kid, age: l.age, wait: Math.random() * 60, inv: null };
  var q = h && (hr > 20.8 || hr < 6.4) ? { x: h[0], y: h[1] + 1 } : V.spot(W, pl, pl.x, pl.y, 7) || { x: pl.x, y: pl.y + 1 }; m.x = q.x; m.y = q.y; if (h && (hr > 20.8 || hr < 6.4)) m.inside = 1; m.fit = V.fit(W, p, F.tribe(W, p.tr), l.age); return m;
};
V.tick = function (W, tms) {
  if (!W.folk) return; if (V.W !== W) { V.W = W; V.act = {}; V.t = tms; } var dt = Math.min(0.1, (tms - (V.t || tms)) / 1000), sp = K.Main && K.Main.speed || 0, run = dt * 10 * Math.min(6, sp); V.t = tms; V.paths = 0; if (V.photo) run = 0;
  if (tms - (V.scan || -1e9) > 500 || tms < V.scan) { // who is near enough to be somebody
    V.scan = tms; var see = {}, n = 0, max = R.lite ? 22 : 44; W.folk.pl.forEach(function (pl) { if (Math.abs(R.wx(pl.x) - R.cam.x) > 14 + R.vw / R.cam.z / 32 || Math.abs(pl.y - R.cam.y) > 14 + R.vh / R.cam.z / 32) return; F.at(W, pl).forEach(function (p) { if (p.ag != null || n >= max || W.t - p.b < K.DAY * 2) return; n++; see[p.id] = 1; if (!V.act[p.id]) V.act[p.id] = V.make(W, p, pl); }); });
    for (var i in V.act) { var m = V.act[i]; if (!see[i]) { if (R.dropBuf) R.dropBuf(m.idn); delete V.act[i]; continue; } var l = V.look(W, m.p); m.look = l.L; m.kid = l.kid; m.age = l.age; m.ageF = l.age / m.p.life; m.fit = V.fit(W, m.p, F.tribe(W, m.p.tr), l.age); var pl2 = F.place(W, m.p.pl), hq = K.hourOf(W.t); if ((hq > 22 || hq < 5.4) && !m.inside && pl2 && V.homeOf(pl2, m.p)) { m.inside = 1; m.path = null; m.act = null; m.wait = 40; } m.em = pl2 && (pl2.fam > W.t || pl2.sick > W.t) ? { sad: 0.6 } : {}; }
  }
  if (!run) return;
  for (var j in V.act) {
    var a = V.act[j]; if (!F.place(W, a.p.pl)) continue; if (a.path && a.path.length) {
      var q = a.path[0], dx = q[0] - a.x, dy = q[1] - a.y, d = Math.hypot(dx, dy), st = run * (a.age > 60 ? 0.045 : a.kid > 0.5 ? 0.08 : 0.066); if (Math.abs(dx) > 40) { a.path = null; a.wait = 5; continue; } if (Math.abs(dx) > 0.05) a.dir = dx > 0 ? 1 : -1; a.walk = (a.walk + st * 3.4) % 6.28319;
      if (d <= st) { a.x = q[0]; a.y = q[1]; a.path.shift(); if (!a.path.length) V.arrive(W, a); } else { a.x += dx / d * st; a.y += dy / d * st; }
    } else { a.wait -= run; if (a.wait <= 0) V.plan(W, a); }
  }
};
V.collect = function (W, list, b, tms) {
  V.tick(W, tms); if (!W.folk) return;
  W.folk.pl.forEach(function (pl) {
    var px = R.wx(pl.x); if (px < b.x0 - 14 || px > b.x1 + 14 || pl.y < b.y0 - 14 || pl.y > b.y1 + 14) return; var T = F.tribe(W, pl.tr), s = K.seasonAt(W, pl.y);
    if (pl !== W.folk.pl[0] || pl.l !== W.homeLand) list.push({ y: pl.y + 0.85, k: 'v', f: function (c) { R.dw(c, R.structSprite({ type: 'fire' }), px * TS, pl.y * TS); if (K.hourOf(W.t) > 17 || K.hourOf(W.t) < 8 || s === 3) R.flames(c, px * TS + 8, pl.y * TS + 10, 0.9, tms); } });
    pl.b.forEach(function (h) {
      var x = R.wx(h[0]); if (h[2] === 'field') { list.push({ y: h[1] - 1.2, k: 'v', f: function (c) { var q = V.field(T, s, h[0] % 2); c.drawImage(q._hi, x * TS + 8 - 21, h[1] * TS - 6, 42, 26); } }); return; }
      var sp = V.sprite(W, pl, h); if (!sp) return; x += K.isWater(W, h[0] + 1, h[1]) ? -0.4 : K.isWater(W, h[0] - 1, h[1]) ? 0.4 : (h2(h[0], h[1]) - 0.5) * 0.75; var jy = (h2(h[1], h[0] + 3) - 0.5) * 0.5; var use = s === 3 && W.ter[h[1] * W.w + h[0]] !== 2 ? R.snowy(sp) : sp; list.push({ y: h[1] + 0.86, k: 'v', sp: sp, x: x, ty: h[1] + jy, f: function (c) { R.dw(c, use, x * TS + 8 - sp.width / 2, (h[1] + 1 + jy) * TS - sp.height + 1); } });
    });
  });
  for (var i in V.act) (function (a) { if (a.inside) return; var x = R.wx(a.x); if (x < b.x0 || x > b.x1 || a.y < b.y0 || a.y > b.y1 + 1) return; list.push({ y: a.y + 0.94, k: 'v', f: function (c) { if (V.sel === a.p.id) { c.strokeStyle = 'rgba(255,240,200,.9)'; c.lineWidth = 0.6; c.beginPath(); c.ellipse(x * TS + 8, a.y * TS + 15, 6, 2.4, 0, 0, 7); c.stroke(); } if (R.cam.z < 1.1) V.mini(c, a, x * TS + 8, a.y * TS + 15); else R.drawPerson(c, a, x * TS + 8, a.y * TS + 15, tms); } }); })(V.act[i]);
};
V.mini = function (c, a, x, y) { var h = 12 * a.look.h; if (a.asleep) { R.p(c, x - 5, y - 3, 9, 2, a.look.shirt); R.p(c, x + 4, y - 4, 3, 3, a.look.skin); return; } R.p(c, x - 1.6, y - h * 0.45, 3.2, h * 0.45, sh(a.look.skin, 0.7)); R.p(c, x - 2.2, y - h, 4.4, h * 0.62, a.look.shirt); R.p(c, x - 1.6, y - h - 3.4, 3.2, 3.6, a.look.skin); R.p(c, x - 1.8, y - h - 4, 3.6, 1.7, a.look.hair); };
V.lights = function (W, lights) { if (!W.folk) return; var h = K.hourOf(W.t); W.folk.pl.forEach(function (pl) { if (Math.abs(R.wx(pl.x) - R.cam.x) > 40 || Math.abs(pl.y - R.cam.y) > 40) return; if (pl !== W.folk.pl[0] || pl.l !== W.homeLand) lights.push([pl.x + 0.5, pl.y + 0.5, 4.2]); pl.b.forEach(function (b, i) { if (b[2] === 'house' && (h > 18 && h < 21.5 + (i % 4) * 0.5 || h < 0.4 && i % 5 === 0)) lights.push([b[0] + 0.5, b[1] + 0.5, 1.6]); }); }); };
V.labels = function (W, c, dpr, z) { // a village has its name over it; a voice now and then
  if (!W.folk) return; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.textAlign = 'center'; c.textBaseline = 'middle';
  if (z < 2.3) W.folk.pl.forEach(function (pl, i) { var p = R.toScreen(pl.x + 0.5, pl.y - 4.6); if (p.x < -80 || p.x > R.vw + 80 || p.y < 50 || p.y > R.vh) return; c.font = '700 14px Nunito, system-ui, sans-serif'; c.lineWidth = 3; c.strokeStyle = 'rgba(8,18,24,.55)'; c.strokeText(pl.n, p.x, p.y); c.fillStyle = '#f3ead6'; c.fillText(pl.n, p.x, p.y); });
  c.textAlign = 'left'; c.setTransform(1, 0, 0, 1, 0, 0); if (z < 2.2) return; var now = Date.now(), n = 0;
  for (var i in V.act) { var a = V.act[i]; if (!a.say || a.inside || now - a.say.rt > 2600 || n > 1) continue; var q = R.toScreen(a.x + 0.5, a.y); if (q.x < 0 || q.x > R.vw || q.y < 90 || q.y > R.vh) continue; n++; R.bubble(c, a.say, q.x, q.y - 4 * z * a.look.h - 9, dpr, null); }
};
V.at = function (sx, sy) { var p = R.toWorld(sx, sy), b = null, bd = 0.9; for (var i in V.act) { var a = V.act[i]; if (a.inside) continue; var d = Math.hypot(R.wx(a.x) + 0.5 - R.wx(p.x), a.y + 0.2 - p.y); if (d < bd) { bd = d; b = a.p; } } V.atD = bd; return b; };
V.houseAt = function (sx, sy) { var W = K.W, p = R.toWorld(sx, sy); if (!W.folk) return null; return W.folk.pl.find(function (pl) { return pl.b.some(function (b) { var d = R.wx(p.x) - R.wx(b[0]) - 0.5; return b[2] === 'field' ? Math.abs(d) < 1.2 && Math.abs(p.y - b[1] - 0.4) < 0.8 : Math.abs(d) < 1.05 && p.y > b[1] - 0.9 && p.y < b[1] + 1; }) || pl !== W.folk.pl[0] && Math.hypot(R.wx(p.x) - R.wx(pl.x) - 0.5, p.y - pl.y - 0.5) < 0.8; }) || null; };

// ---- reading about them
var esc = function (s) { return K.esc(String(s)); }, tag = function (W, p) { return p ? '<button class="who" data-w="' + p.id + '">' + esc(p.n) + (p.d ? ' <i>†</i>' : '') + '</button>' : ''; };
V.wire = function () {
  var b = $('ovBody'), W = K.W; b.querySelectorAll('[data-w]').forEach(function (e) { e.onclick = function () { V.person(+e.dataset.w); }; }); b.querySelectorAll('[data-t]').forEach(function (e) { e.onclick = function () { V.people(+e.dataset.t); }; }); b.querySelectorAll('[data-v]').forEach(function (e) { e.onclick = function () { V.village(+e.dataset.v); }; });
  b.querySelectorAll('[data-g]').forEach(function (e) { e.onclick = function () { var q = F.place(W, +e.dataset.g); if (!q) return; V.sel = +(e.dataset.s || 0); V.fly(q); }; }); b.querySelectorAll('[data-tab]').forEach(function (e) { e.onclick = function () { V.tab = e.dataset.tab; V.open(); }; }); b.scrollTop = 0;
};
V.fly = function (q) { U.closeOverlay(); if (K.Atlas.on) { K.Atlas.dive({ x: q.x, y: q.y }); return; } R.follow = null; var M = K.Main, far = Math.hypot(R.wx(q.x) - R.cam.x, q.y - R.cam.y); M.cam.vx = M.cam.vy = 0; if (far > 30) { K.Atlas.open(); setTimeout(function () { if (K.Atlas.on) K.Atlas.dive({ x: q.x, y: q.y }); }, 900); } else { M.cam.to = { x: q.x + 0.5, y: q.y }; if (R.cam.z < 2) { M.cam.tz = 2.6; M.cam.ax = R.vw / 2; M.cam.ay = R.vh / 2; } } };
V.face = function (W, p) { var c = document.createElement('canvas'); c.width = c.height = 104; var l = p.ag != null ? null : V.look(W, p), a = p.ag != null ? W.agents[p.ag] : { look: l.L, idn: 1000 + p.id, em: {}, worn: [], kid: l.kid, ageF: l.age / p.life, fit: V.fit(W, p, F.tribe(W, p.tr), l.age) }; try { R.portrait(a, c); } catch (e) { } return c.toDataURL(); };
V.open = function () {
  var W = K.W, O = K.folkInit(W), tab = V.tab || 'fam', h = '<div class="seg">' + [['fam', 'Family'], ['peo', 'Peoples'], ['his', 'History']].map(function (t) { return '<button data-tab="' + t[0] + '"' + (tab === t[0] ? ' class="on"' : '') + '>' + t[1] + '</button>'; }).join('') + '</div>', al = O.p.filter(function (p) { return !p.d; });
  if (tab === 'fam') {
    var A = F.by(W, W.agents[0].pid), E = F.by(W, W.agents[1].pid), kids = O.p.filter(function (p) { return p.mo === E.id || p.fa === A.id && !p.wash; });
    h += '<p class="big"><b>' + F.total(W).toLocaleString('en') + '</b> alive, <b>' + O.born.toLocaleString('en') + '</b> born that you could name, <b>' + O.died.toLocaleString('en') + '</b> buried.</p>';
    if (O.elders) { var e0 = O.elders[0]; h += '<h3>The first two</h3><p>' + tag(W, F.by(W, e0[0])) + tag(W, F.by(W, e0[1])) + '</p>'; }
    h += '<h3>Keeping the first fire</h3><p>' + tag(W, A) + tag(W, E) + '</p><h3>Their children</h3><p>' + (kids.map(function (p) { return tag(W, p); }).join('') || 'None yet. They have to know each other well, have a real roof, and be sure of the next meal.') + '</p>';
    var pl = O.pl[0], live = pl ? F.at(W, pl).filter(function (p) { return p.ag == null && kids.indexOf(p) < 0; }) : []; if (live.length) h += '<h3>Others in ' + esc(pl.n) + '</h3><p>' + live.map(function (p) { return tag(W, p); }).join('') + '</p>';
  } else if (tab === 'peo') {
    var L = O.tr.map(function (T) { return [T, F.tribePop(W, T)]; }).filter(function (t) { return t[1]; }).sort(function (a, b) { return b[1] - a[1]; }), gone = O.tr.filter(function (T) { return !F.tribePop(W, T) && T.id; });
    h += (L.length ? '' : '<p>There are only the two of them. Give it time.</p>') + '<div class="menuList">' + L.map(function (t) { var T = t[0], v = O.pl.filter(function (q) { return q.tr === T.id; }); return '<button data-t="' + T.id + '"><i class="flag" style="background:' + T.c[0] + ';border-color:' + T.c[1] + '"></i>' + esc(K.cap(T.n)) + '<small>' + t[1].toLocaleString('en') + ' people in ' + v.length + (v.length > 1 ? ' places' : ' place') + ' · ' + F.LV[T.lv] + '</small></button>'; }).join('') + '</div>';
    if (gone.length) h += '<h3>Gone</h3><p class="muted">' + esc(K.cap(K.listText(gone.map(function (T) { return T.n; })))) + '. Nobody calls themselves that any more.</p>';
  } else { var day = -1; h += O.hist.slice().reverse().map(function (e) { var d = K.dayOf(e.t), hd = d !== day ? '<div class="wordL num">Day ' + d + '</div>' : ''; day = d; return hd + '<div class="log ' + e.k + '">' + esc(e.x) + '</div>'; }).join('') || '<p>Nothing yet. The two of them are all there is.</p>'; }
  U.overlay('The families', h); V.wire();
};
V.person = function (id) {
  var W = K.W, p = F.by(W, id); if (!p) { U.toast('Nobody remembers any more.', 'sky'); return; } var T = F.tribe(W, p.tr), pl = F.place(W, p.pl), a = F.age(W, p), mo = F.by(W, p.mo), fa = F.by(W, p.fa), s = p.sp && F.by(W, p.sp), kids = W.folk.p.filter(function (q) { return q.mo === p.id || q.fa === p.id; }), g = p.dg || p.g;
  var rel = p.wash ? 'Washed ashore, from nobody knows where' : !g ? 'One of the first two' : g > 3 ? 'About ' + g + ' generations after the first two' : ['', 'A child', 'A grandchild', 'A great-grandchild'][g] + ' of the first two';
  var h = '<div class="pface"><img alt="" src="' + V.face(W, p) + '"><div><b>' + (p.d ? 'Died ' + esc(p.why || '') + ', at ' + a : a < 1 ? 'Not yet one' : a + (a === 1 ? ' year' : ' years') + ' old') + '</b><small>' + esc(K.cap(T.n)) + (pl ? ', ' + esc(pl.n) : '') + '</small><small>' + rel + '</small></div></div>';
  if (mo || fa) h += '<h3>Parents</h3><p>' + tag(W, mo) + tag(W, fa === mo ? null : fa) + '</p>'; if (s) h += '<h3>Lives with</h3><p>' + tag(W, s) + '</p>'; if (kids.length) h += '<h3>Children</h3><p>' + kids.map(function (q) { return tag(W, q); }).join('') + '</p>';
  if (!p.d && p.sea) h += '<p>Somewhere on the way to a new place.</p>'; else if (!p.d && pl) h += '<p><button class="btn main" ' + (p.ag != null ? 'id="goMind"' : 'data-g="' + pl.id + '" data-s="' + p.id + '"') + '>' + (p.ag != null ? 'Open ' + esc(p.n) + '\'s mind' : 'Go to ' + esc(pl.n)) + '</button></p>';
  h += '<p><button class="btn" data-tab="fam">All the families</button></p>'; U.overlay(p.n, h); V.wire(); if ($('goMind')) $('goMind').onclick = function () { U.closeOverlay(); K.Main.snap(p.ag); U.openSheet(p.ag); };
};
V.VAL = { patient: 'They do not hurry, and they do not forgive quickly either.', proud: 'They would rather go hungry than be laughed at.', restless: 'Nobody here dies in the house they were born in.', devout: 'They leave food out for the sky.', curious: 'They take things apart to see why they worked.', hard: 'They have had bad winters, and it shows.' };
V.people = function (id) {
  var W = K.W, T = F.tribe(W, id), v = W.folk.pl.filter(function (q) { return q.tr === id; }), par = T.par >= 0 ? F.tribe(W, T.par) : null, first = F.tribe(W, 0), al = F.alike(T, first), rel = W.folk.rel || {};
  var h = '<p class="big"><i class="flag" style="background:' + T.c[0] + ';border-color:' + T.c[1] + '"></i><b>' + F.tribePop(W, T).toLocaleString('en') + '</b> people. ' + (F.tribePop(W, T) ? 'They have ' : 'They are gone now. They had ') + F.LV[T.lv] + '.</p><p>' + V.VAL[T.val] + (par ? ' They came out of ' + esc(par.n) + ' on day ' + K.dayOf(T.t) + '.' : '') + '</p>';
  h += '<h3>What they say about the first two</h3><p>' + esc(F.tale(W, T)) + '</p><h3>How they talk</h3>' + (id ? '<p class="muted">' + (al > 0.75 ? 'You could still follow most of it.' : al > 0.45 ? 'Somebody from the first village would catch one word in three.' : 'Somebody from the first village would not understand a word.') + '</p>' : '') + F.WORDS.map(function (k) { return '<div class="word"><b>' + esc(T.w[k]) + '</b><span>' + k + '</span><span class="s">' + (id && T.w[k] !== first.w[k] ? 'was ' + esc(first.w[k]) : '') + '</span></div>'; }).join('');
  var nb = W.folk.tr.filter(function (q) { return q !== T && F.tribePop(W, q) && rel[Math.min(q.id, id) + '_' + Math.max(q.id, id)] != null; }); if (nb.length) h += '<h3>Other peoples</h3>' + nb.map(function (q) { var k = Math.min(q.id, id) + '_' + Math.max(q.id, id), r = rel[k]; return '<div class="log">' + esc(K.cap(q.n)) + '<small>' + (W.folk.war && W.folk.war[k] ? 'At war' : r > 0.5 ? 'Old friends' : r > 0.1 ? 'They trade' : r > -0.3 ? 'They watch each other' : 'They have fought') + '</small></div>'; }).join('');
  h += '<h3>Where they live</h3><div class="menuList">' + v.map(function (q) { return '<button data-v="' + q.id + '">' + esc(q.n) + '<small>' + F.pop(W, q).toLocaleString('en') + ' people, since day ' + K.dayOf(q.t) + '</small></button>'; }).join('') + '</div>'; U.overlay(K.cap(T.n), h); V.wire();
};
V.village = function (id) {
  var W = K.W, q = F.place(W, id); if (!q) return; var T = F.tribe(W, q.tr), P = F.at(W, q), by = F.by(W, q.by);
  var h = '<p class="big"><b>' + F.pop(W, q).toLocaleString('en') + '</b> people, <b>' + (q.dead || 0) + '</b> graves you could name.</p><p>' + (q.food < 0.1 ? 'The stores are empty.' : q.food < 0.35 ? 'Food is short.' : q.food > 1 ? 'The stores are full.' : 'There is enough to eat.') + (q.sick > W.t ? ' There is sickness here.' : '') + (by ? ' ' + esc(by.n) + ' started it, on day ' + K.dayOf(q.t) + '.' : '') + '</p><p><button class="btn main" data-g="' + q.id + '">Go there</button> <button class="btn" data-t="' + T.id + '">' + esc(K.cap(T.n)) + '</button></p><h3>People here</h3><p>' + P.map(function (p) { return tag(W, p); }).join('') + (q.more >= 1 ? '<span class="muted"> and ' + Math.floor(q.more).toLocaleString('en') + ' more</span>' : '') + '</p>'; U.overlay(q.n, h); V.wire();
};
setTimeout(function () { var sp = K.DO && K.DO.spring; if (sp) K.DO.spring = function (W, x, y) { var no = sp(W, x, y); if (!no) for (var i in V.act) { var a = V.act[i]; if (K.isWater(W, Math.round(a.x), Math.round(a.y))) { var q = K.bankOf(W, a.x, a.y); a.x = q.x; a.y = q.y; } a.path = null; a.act = null; } return no; }; }, 0); // nobody is left standing in a new spring
K.onPassing = function (W, a, b, n, yrs, first) {
  if (!K.Main.started) return; R.seen = {}; U.closeSheet(); U.init(W); K.Main.save && K.Main.save(); if (K.Main.speed > 1) K.Main.setSpeed(1); var A = W.agents;
  U.overlay(first ? 'The first two' : 'The fire passes on', '<div class="pface"><img alt="" src="' + V.face(W, a) + '"><img alt="" src="' + V.face(W, b) + '"></div><p class="big">' + esc(a.n) + ' and ' + esc(b.n) + ' died in the same night, after <b>' + yrs + '</b> years.</p><p>' + (first ? n.toLocaleString('en') + ' people are alive because of them. Most have never heard their names, or say them wrong.' : 'They were buried by the people who knew them.') + '</p><p>' + esc(K.nameOf(W, A[0])) + ' and ' + esc(K.nameOf(W, A[1])) + ' keep the fire now. You can open their minds, as you could the others\'.</p><p><button class="btn main" data-tab="fam">The families</button></p>'); V.wire();
};
// ---- on the globe: a dot for every village, in the colour of its people
V.globe = function (W, mark, c, label, u) { if (!W.folk) return; var near = K.Atlas.zoom > 1.6; W.folk.pl.map(function (q) { return [q, F.pop(W, q)]; }).sort(function (a, b) { return b[1] - a[1]; }).forEach(function (o, i) { var q = o[0], T = F.tribe(W, q.tr), r = 2.4 + Math.min(4.6, Math.log(1 + o[1]) * 0.62); if (!i && q === W.folk.pl[0] && W.folk.pl.length < 2) return; mark(q.x, q.y, function (x, y) { c.fillStyle = T.c[1]; c.beginPath(); c.arc(x, y, r + 1.3, 0, 7); c.fill(); c.fillStyle = T.c[0]; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); if (near || i < 9) label(q.n, x, y + r + 10, '#f3ead6', 12); K.Atlas.hits.push({ v: q.id, x: x, y: y, w: 12 }); }); }); W.folk.sail.forEach(function (s) { if (!s.sea) return; var f = K.clamp((W.t - s.t) / s.dur, 0, 1), dx = s.x - s.x0; if (dx > W.w / 2) dx -= W.w; if (dx < -W.w / 2) dx += W.w; mark((s.x0 + dx * f + W.w) % W.w, K.lerp(s.y0, s.y, f), function (x, y) { c.fillStyle = '#f3ead6'; c.beginPath(); c.moveTo(x, y - 6); c.lineTo(x + 5, y + 1); c.lineTo(x, y + 1); c.fill(); c.fillRect(x - 5, y + 2, 10, 2); }); }); };
})();
