'use strict';
// Motes — solid things. Buildings have walls: a roof is entered by its doorway, everything else is walked around. The two
// of them take up room as well: they step round each other, wait, or shuffle aside. Nothing here may ever shut anyone in,
// so a thing that would close off the only way through stays open.

K.SOLID = { fire: 1, kiln: 1, rack: 1, quern: 1, cache: 1, cistern: 1, chime: 1, shrine: 1, decor: 1, snowman: 1, sandcastle: 1, work: 1 };
K.isSolid = function (s) { return K.SOLID[s.type] && !(s.type === 'work' && s.w === 'ring'); };
K.DOORS = [null, null, [0, 1], [1, 0], [-1, 0], [0, -1]]; // which side the way in is on: the front, if there is room
K.ROUND8 = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
K.BODY = 0.66; // how close their two middles may come

var openGround = K.walkable;
// ---- tree trunks. A trunk is thin: nobody walks through one, but two people can slip between two of them corner to corner.
// Each tree is settled the first time anyone looks at it: 1 solid, 2 left open because it stands in the only way through.
K.isTrunk = function (o) { return !!o && (o.k.indexOf('tree_') === 0 || o.k === 'burning'); };
var trunks = function (W) { var c = K._tr; if (!c || c.W !== W || c.T.length !== W.w * W.h) c = K._tr = { W: W, T: new Uint8Array(W.w * W.h), day: 0 }; var d = Math.floor(W.t / K.DAY); if (c.day !== d) { c.day = d; c.T.fill(0); } return c.T; };
K.trunk = function (W, x, y) {
  if (!W.structs || !K.inb(W, x, y)) return false; var i = y * W.w + x, T = trunks(W); if (!K.isTrunk(W.obj[i])) { T[i] = 0; return false; } if (T[i]) return T[i] === 1;
  if (!openGround(W, x, y)) return false; var S = K.solids(W); if (S[i] || W.agents.some(function (a) { return Math.round(a.x) === x && Math.round(a.y) === y; })) return false; // someone is standing there: not yet
  T[i] = !K._sol.keep[i] && K.sparesWay(W, x, y, S, 1) ? 1 : 2; return T[i] === 1;
};
var shut = function (W, x, y) { return K.isTrunk(W.obj[y * W.w + x]) && trunks(W)[y * W.w + x] === 1; }; // already settled as solid
// taking this square away must leave its neighbours joined up without it. asTree: they can still slip past its corners
K.sparesWay = function (W, x, y, S, asTree, look) { // look: a short way round will do
  var f = K.ROUND8.map(function (d) { var X = x + d[0], Y = y + d[1]; return !openGround(W, X, Y) || S[Y * W.w + X] ? 0 : shut(W, X, Y) ? 1 : 2; }), g = [0, 1, 2, 3, 4, 5, 6, 7], n = {}, i, j; // 0 no, 1 a trunk, 2 open
  var join = function (p, q) { var u = g[p], v = g[q]; if (u !== v) for (var k = 0; k < 8; k++) if (g[k] === v) g[k] = u; };
  for (i = 0; i < 8; i++) { j = (i + 1) % 8; if (f[i] === 2 && f[j] === 2) join(i, j); if (asTree && i % 2 === 0 && f[i] === 2 && f[j] && f[(i + 2) % 8] === 2) join(i, (i + 2) % 8); }
  for (i = 0; i < 8; i++) if (f[i] === 2 && (i % 2 === 0 || f[i - 1] && f[(i + 1) % 8])) n[g[i]] = 1;
  n = Object.keys(n); if (n.length <= 1) return true; if (!asTree && !look) return false;
  return n.slice(1).every(function (k) { return K.wayRound(W, x, y, S, K.ROUND8[n[0]], K.ROUND8[k], asTree); }); // is there a short way round instead?
};
K.wayRound = function (W, x, y, S, p, q, asTree) {
  var R = 7, D = 15, seen = new Uint8Array(D * D), st = [(p[1] + R) * D + p[0] + R], goal = (q[1] + R) * D + q[0] + R, free = function (X, Y) { return (X !== x || Y !== y) && openGround(W, X, Y) && !S[Y * W.w + X] && !shut(W, X, Y); }, soft = function (X, Y) { return (asTree || X !== x || Y !== y) && openGround(W, X, Y) && !S[Y * W.w + X]; };
  seen[st[0]] = 1; while (st.length) {
    var c = st.pop(), u = c % D, v = (c / D) | 0; if (c === goal) return true;
    for (var k = 0; k < 8; k++) { var d = K.ROUND8[k], U = u + d[0], V = v + d[1], m = V * D + U; if (U < 0 || V < 0 || U >= D || V >= D || seen[m]) continue; var X = x + U - R, Y = y + V - R; if (!free(X, Y) || d[0] && d[1] && !(soft(X - d[0], Y) && soft(X, Y - d[1]))) continue; seen[m] = 1; st.push(m); }
  }
  return false;
};
K.solids = function (W) { // 1 solid, 2 to 5 a roof and where its door is, 9 a roof with no walls
  var c = K._sol;
  if (c && c.W === W && c.n === W.structs.length && c.nid === W.nid && W.t < c.until && W.t >= c.t) return c.S;
  if (!c || c.S.length !== W.w * W.h) c = K._sol = { S: new Uint8Array(W.w * W.h), on: [] };
  var S = c.S, keep = {}; c.on.forEach(function (i) { S[i] = 0; }); c.on = []; c.W = W; c.n = W.structs.length; c.nid = W.nid; c.t = W.t; c.until = W.t + 30;
  var put = function (s, v) { var i = s.y * W.w + s.x; S[i] = v; c.on.push(i); };
  W.structs.forEach(function (s) {
    if (!K.STRUCTS[s.type].roof || !openGround(W, s.x, s.y)) return; var v = 9;
    if (K.sparesWay(W, s.x, s.y, S, 0, 1)) for (var k = 2; k < 6 && v === 9; k++) { var X = s.x + K.DOORS[k][0], Y = s.y + K.DOORS[k][1], q = Y * W.w + X; if (!openGround(W, X, Y) || S[q] || shut(W, X, Y) || k < 5 && W.structs.some(function (z) { return z.x === X && z.y === Y && K.isSolid(z); })) continue; v = k; keep[q] = 1; }
    put(s, v);
  });
  W.structs.forEach(function (s) { var i = s.y * W.w + s.x; if (K.isSolid(s) && openGround(W, s.x, s.y) && !S[i] && !keep[i] && K.sparesWay(W, s.x, s.y, S, 0, 1)) put(s, 1); });
  c.keep = keep; return S;
};
K.walkable = function (W, x, y) { return openGround(W, x, y) && (!W.structs || K.solids(W)[y * W.w + x] !== 1 && !K.trunk(W, x, y)); };
K.roomy = function (W, x, y) { return openGround(W, x, y) && (!W.structs || K.solids(W)[y * W.w + x] !== 1); };
// one step between neighbouring squares: no walking through a wall, and no cutting a corner
K.canStep = function (W, x, y, X, Y) {
  if (!K.walkable(W, X, Y)) return false; var S = K.solids(W), w = W.w, p = S[y * w + x], q = S[Y * w + X], d;
  if (x !== X && y !== Y) return !(p > 1 && p < 9) && !(q > 1 && q < 9) && openGround(W, X, y) && openGround(W, x, Y) && S[y * w + X] !== 1 && S[Y * w + x] !== 1 && !(S[y * w + X] > 1 && S[y * w + X] < 9) && !(S[Y * w + x] > 1 && S[Y * w + x] < 9);
  if (q > 1 && q < 9) { d = K.DOORS[q]; if (x !== X + d[0] || y !== Y + d[1]) return false; }
  if (p > 1 && p < 9) { d = K.DOORS[p]; if (X !== x + d[0] || Y !== y + d[1]) return false; }
  return true;
};
var room0 = K.buildable;
K.buildable = function (W, x, y, type) { // keep doorways and narrow ways clear
  if (!room0(W, x, y, type)) return false; if (type === 'raft') return true; var S = K.solids(W); return !K._sol.keep[y * W.w + x] && K.sparesWay(W, x, y, S, 0, 1);
};
var beast0 = K.beastOk;
K.beastOk = function (W, k, x, y, from) { return beast0(W, k, x, y, from) && !(K.inb(W, x, y) && K.solids(W)[y * W.w + x]); };

// ---- two people, two places
K.afloat = function (W) { return W.agents.some(function (a) { return a.act && (a.act.k === 'sail' || a.act.lk === 'swim'); }); };
K.moving = function (a) { return !!(a.act && (a.act.k === 'move' || a.act.k === 'hunt') && a.path && a.path.length); };
K.settled = function (a) { return a.asleep || a.down || a.act && a.act.k === 'lact'; }; // not to be shuffled along
K.doorway = function (W, x, y) { var v = K.solids(W)[Math.round(y) * W.w + Math.round(x)]; return v > 1 && v < 9; }; // a roof with walls and a door
K.shareRoof = function (W, x, y) { return K.solids(W)[Math.round(y) * W.w + Math.round(x)] > 1; };
// ask someone standing still to make room: a free square beside them, still within reach of what they are doing
K.sideOf = function (W, o, a) {
  var x = Math.round(o.x), y = Math.round(o.y), S = K.solids(W), stuck = S[y * W.w + x] === 1 || K.trunk(W, x, y), way = (a && a.path || []).slice(0, 6), st = o.act && o.act.st, best = null, bs = 1e9;
  K.ROUND8.forEach(function (d) {
    var X = x + d[0], Y = y + d[1]; if (!K.walkable(W, X, Y) || S[Y * W.w + X] > 1 || !(stuck || K.canStep(W, x, y, X, Y)) || K.landAt(W, X, Y) !== K.landAt(W, x, y)) return;
    var v = (d[0] && d[1] ? 0.4 : 0) + (W.ter[Y * W.w + X] === K.T.MARSH || W.ter[Y * W.w + X] === K.T.STREAM ? 1 : 0);
    if (a) { if (K.dist(X, Y, a.x, a.y) < 0.95) return; if (way.some(function (q) { return q[0] === X && q[1] === Y; })) v += 3; }
    if (st && st.x != null && K.dist(st.x, st.y, o.x, o.y) < 2 && K.dist(st.x, st.y, X, Y) > 1.5) v += 4;
    if (v < bs) { bs = v; best = { x: X, y: Y }; }
  });
  return best;
};
K.nudge = function (W, o, a, force) {
  if (o.aside || K.settled(o) && !force) return !!o.aside; var b = K.sideOf(W, o, a); if (!b) return false; o.aside = { x: b.x, y: b.y, t: W.t }; return true;
};
// about to take a step: true when the other one is in the way and this moment has been dealt with
K.givesWay = function (W, a, nx, ny, sp) {
  var o = K.findOther(W, a); if (!o || a.squeeze > W.t || Math.abs(o.x - a.x) > 2.5 || Math.abs(o.y - a.y) > 2.5) return false;
  if (K.shareRoof(W, nx, ny) && Math.round(o.x) === nx && Math.round(o.y) === ny) return false; // room for two under one roof
  if (K.shareRoof(W, o.x, o.y) && !K.moving(o) || K.shareRoof(W, a.x, a.y) && !K.shareRoof(W, nx, ny) && Math.round(o.x) === Math.round(a.x) && Math.round(o.y) === Math.round(a.y)) return false; // a wall between them, or just getting up
  var d = K.dist(nx, ny, a.x, a.y) || 1, k = Math.min(1, sp / d), X = a.x + (nx - a.x) * k, Y = a.y + (ny - a.y) * k, now = K.dist(a.x, a.y, o.x, o.y), then = K.dist(X, Y, o.x, o.y);
  var there = Math.round(o.x) === nx && Math.round(o.y) === ny && !K.moving(o);
  if (!(there && then < 1) && (then >= K.BODY || then >= now) || now < K.BODY && then >= now) { if (then > 1.1) a.blk = 0; return false; }
  a.blk = (a.blk || 0) + 1; if (!a.jam || W.t - a.jam.t > 40 || K.dist(a.jam.x, a.jam.y, a.x, a.y) > 1.6) a.jam = { x: a.x, y: a.y, n: 0, t: W.t }; a.jam.t = W.t; a.jam.n++; var end = a.path[a.path.length - 1], still = !K.moving(o);
  if (still && there && a.path.length === 1 && (K.settled(o) || a.blk > 14)) { a.path = []; a.act = a.act && a.act.k === 'move' ? null : a.act; a.blk = 0; return true; } // near enough
  if ((still || a.idn === 1 || a.blk > 8) && a.blk % 8 === 1 && a.path.length > 1) {
    var on = K.moving(o) ? o.path[0] : null; K.avoid = [Math.round(o.y) * W.w + Math.round(o.x), on ? on[1] * W.w + on[0] : -1]; var p; try { p = K.findPath(W, a.x, a.y, end[0], end[1]); } finally { K.avoid = null; }
    if (p && p.length && p.length < a.path.length + 14 && !(p[0][0] === nx && p[0][1] === ny)) { a.path = p; return true; }
  }
  if (still) K.nudge(W, o, a);
  else if (o.blk > 1 && a.blk > (a.idn ? 3 : 12)) { // face to face: one of them steps off the path and lets the other by
    var sd = K.sideOf(W, a, o); if (sd && K.dist(sd.x, sd.y, o.x, o.y) > 0.95) { a.path.unshift([sd.x, sd.y], [Math.round(a.x), Math.round(a.y)]); a.blk = 0; a.letBy = W.t + 14; return true; }
  }
  if (a.blk > 28 || a.jam.n > 45) { a.squeeze = W.t + 24; a.jam = null; a.blk = 0; if (K.dbgS) K.dbgS(a, o); K.squeezed = (K.squeezed || 0) + 1; } // a narrow place and nobody can move: they edge past
  return true;
};
K.crowdTick = function (W) {
  var A = W.agents, S = K.solids(W); if (K.afloat(W)) { A.forEach(function (a) { a.aside = null; }); return; }
  A.forEach(function (a) {
    var i = Math.round(a.y) * W.w + Math.round(a.x), o = K.findOther(W, a);
    if (K.moving(a)) { a.aside = null; return; }
    if (S[i] === 1 && !a.aside) K.nudge(W, a, null, 1); // something was just built right here: step back from it
    else if (S[i] > 1 && o && !K.moving(o) && Math.round(o.x) === Math.round(a.x) && Math.round(o.y) === Math.round(a.y)) { // side by side under one roof
      var tx = Math.round(a.x) + (a.idn ? 0.3 : -0.3); a.x += K.clamp(tx - a.x, -0.05, 0.05); a.y += K.clamp(Math.round(a.y) - a.y, -0.05, 0.05); a.aside = null; return;
    }
    var g = a.aside; if (!g) return; var dx = g.x - a.x, dy = g.y - a.y, d = Math.sqrt(dx * dx + dy * dy);
    if (W.t - g.t > 90) { a.aside = null; return; } if (d < 0.09) { a.x = g.x; a.y = g.y; a.aside = null; return; }
    var X = a.x + dx / d * 0.09, Y = a.y + dy / d * 0.09; if (o && K.dist(X, Y, o.x, o.y) < K.BODY && K.dist(X, Y, o.x, o.y) < K.dist(a.x, a.y, o.x, o.y)) return;
    a.x = X; a.y = Y; if (Math.abs(dx) > 0.05 && !a.asleep) a.dir = dx > 0 ? 1 : -1; a.walk = ((a.walk || 0) + 0.8) % 6.28319;
  });
  var a = A[0], b = A[1]; if (!b || K.moving(a) || K.moving(b) || a.aside || b.aside || K.dist(a.x, a.y, b.x, b.y) >= K.BODY || K.shareRoof(W, a.x, a.y) && K.shareRoof(W, b.x, b.y)) return;
  if (!K.nudge(W, K.settled(b) ? a : b, K.settled(b) ? b : a)) K.nudge(W, b, a, 1) || K.nudge(W, a, b, 1);
};
var step0 = K.step;
K.step = function (W) {
  step0(W); K.crowdTick(W);
  if (W.t % 30 === 7) { var S = K.solids(W); W.animals.forEach(function (an) { // nothing alive stays inside a wall
    var x = Math.round(an.x), y = Math.round(an.y); if (!K.inb(W, x, y) || !S[y * W.w + x] || an.k === 'fish' || an.k === 'parrot') return;
    var q = K.nearTile(W, x, y, 5, function (i, X, Y) { return K.beastOk(W, an.k, X, Y, an); }); if (q) { an.x = an.tx = q.x; an.y = an.ty = q.y; }
  }); }
};
