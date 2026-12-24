(function () {
'use strict';
// Kingdoms. When a people know enough, their biggest town becomes a capital and somebody in it is crowned. From then on
// there are heirs, castles, borders, wars that move them, towns that rise up again, and marriages that stop the fighting.
var K = (typeof window !== 'undefined' ? window : globalThis).K, F = K.Folk;
var C = K.Crown = { LV: 7 };
C.MOOD = { bold: 'the Bold', wise: 'the Wise', cruel: 'the Cruel', gentle: 'the Gentle', builder: 'the Builder', devout: 'the Devout', idle: 'the Idle' };
var ROM = ['', '', ' II', ' III', ' IV', ' V', ' VI', ' VII', ' VIII', ' IX', ' X'];
C.places = function (W, T) { return W.folk.pl.filter(function (q) { return q.tr === T.id && !q.gone; }); };
C.home = function (W) { var q = W.folk.pl[0]; return q && q.l === W.homeLand && q.n === 'Home' ? q : null; }; // the first fire is nobody's to rule, and nobody's to take
C.capital = function (W, T) { return T.king && F.place(W, T.cap); };
C.ruler = function (W, T) { return T.king && F.by(W, T.king.id); };
C.realm = function (W, T) { var q = C.capital(W, T); return q ? 'the Kingdom of ' + q.n : T.n; };
C.title = function (T, k, full) { k = k || T.king; return (k.f ? 'Queen ' : 'King ') + k.n + (ROM[k.no] || '') + (full && k.mood ? ' ' + C.MOOD[k.mood] : ''); };
C.kingdoms = function (W) { return W.folk.tr.filter(function (T) { return T.king; }); };
C.key = function (a, b) { return Math.min(a, b) + '_' + Math.max(a, b); };
C.alive = function (W) { return W.folk.tr.filter(function (T) { return T.n0; }).length; };
C.castle = function (q) { return q.b.find(function (b) { return b[2] === 'castle'; }) || null; };
C.big = function (W, k) { var O = W.folk; O.news = (O.news || 0) + 1; return O.news < 40 ? k : 'folk'; }; // the early ones are news; later they are history

// ---- a castle is five steps wide. It gets a clear way round it on every side, and whatever stood there is moved
C.site = function (W, pl) {
  var best = null, bs = 1e9, x, y, dx, dy, i, j;
  for (dy = -12; dy <= 12; dy++) next: for (dx = -13; dx <= 13; dx++) {
    var d = Math.hypot(dx, dy * 1.1); x = pl.x + dx; y = pl.y + dy; if (d < 5.5 || d > 13 || dy > -1 && dy < 5 && Math.abs(dx) < 5) continue;
    for (j = -3; j <= 2; j++) for (i = -4; i <= 4; i++) { if (!F.flat(W, x + i, y + j) || W.land[(y + j) * W.w + x + i] !== pl.l || K.isWater(W, x + i, y + j)) continue next; }
    if (F.near(W, x - 2, y) || F.near(W, x + 2, y) || W.structs.some(function (s) { return Math.abs(s.x - x) < 6 && Math.abs(s.y - y) < 5; }) || W.agents.some(function (a) { return Math.abs(a.x - x) < 5 && Math.abs(a.y - y) < 4; })) continue;
    if (W.folk.pl.some(function (q) { var o = q !== pl && Math.abs(q.x - x) < 40 && C.castle(q); return q !== pl && Math.abs(q.x - x) < 7 && Math.abs(q.y - y) < 6 || o && Math.abs(o[0] - x) < 17 && Math.abs(o[1] - y) < 13; })) continue;
    var hit = pl.b.filter(function (b) { return Math.abs(b[0] - x) < 5 && Math.abs(b[1] - y) < 4; }).length, s = d * 0.6 + hit * 2.4 + (dy > 0 ? 3 : 0) + K.hash2(x, y) * 2; if (s < bs) { bs = s; best = [x, y]; }
  }
  return best;
};
C.solid = function (S, w, b, v) { for (var j = -1; j <= 0; j++) for (var i = -2; i <= 2; i++) S[(b[1] + j) * w + b[0] + i] = v; };
C.build = function (W, pl) {
  var s = C.site(W, pl); if (!s) return false; pl.b = pl.b.filter(function (b) { return !(Math.abs(b[0] - s[0]) < 5 && Math.abs(b[1] - s[1]) < 4); });
  pl.b.push([s[0], s[1], 'castle', W.t]); for (var j = -3; j <= 2; j++) for (var i = -4; i <= 4; i++) { var o = W.obj[(s[1] + j) * W.w + s[0] + i]; if (o && !/^(lm_|rich_)/.test(o.k)) W.obj[(s[1] + j) * W.w + s[0] + i] = null; }
  F._fb = null; var V = K.FolkView; if (V) for (var id in V.act) { var a = V.act[id]; if (Math.abs(a.x - s[0]) < 4 && Math.abs(a.y - s[1]) < 3) delete V.act[id]; } return true;
};
var blocks0 = F.blocks; F.blocks = function (W) { var c = F._fb, S = blocks0(W); if (c !== F._fb && W.folk) W.folk.pl.forEach(function (q) { q.b.forEach(function (b) { if (b[2] === 'castle') C.solid(S, W.w, b, 1); }); }); return S; };

// ---- crowns
C.adults = function (W, q) { return F.at(W, q).filter(function (p) { var a = F.age(W, p); return p.ag == null && a >= 20 && a < p.life * 0.7; }); };
C.crown = function (W, T, p, how) {
  var L = T.kings = T.kings || [], no = L.filter(function (k) { return k.n === p.n; }).length + 1, m = Object.keys(C.MOOD);
  T.king = { id: p.id, n: p.n, f: p.f ? 1 : 0, no: no, since: W.t, mood: T.val === 'hard' && K.chance(0.35) ? 'cruel' : T.val === 'devout' && K.chance(0.4) ? 'devout' : K.pick(m), house: T.house }; L.push({ n: p.n, f: p.f ? 1 : 0, no: no, from: W.t, mood: T.king.mood, house: T.house, how: how }); if (L.length > 24) L.splice(1, 1);
  var q = F.place(W, T.cap); if (q) { p.pl = q.id; p.tr = T.id; }
};
C.start = function (W, T, q) {
  var A = C.adults(W, q); if (!A.length) return; var men = A.filter(function (p) { return !p.f; }), p = K.pick(men.length ? men : A), O = W.folk; T.cap = q.id; T.house = K.cap(F.syl(T, 2)); C.crown(W, T, p, 'first'); O.crowns = (O.crowns || 0) + 1;
  F.tell(W, 'In ' + q.n + ' they put a gold ring on the head of ' + p.n + ' and call ' + (p.f ? 'her queen' : 'him king') + '. ' + K.cap(T.n) + ' are a kingdom now.' + (O.crowns === 1 ? ' Nobody has ever done that before.' : ''), O.crowns === 1 ? 'wonder' : C.big(W, 'hope'));
  if (O.crowns === 1 && K.onBig) K.onBig('people', null, 'crown');
};
C.heir = function (W, T, k) { // the eldest son, then the eldest daughter, then a brother or a sister
  var O = W.folk, me = F.by(W, k.id), ok = function (p) { return !p.d && p.ag == null && p.tr === T.id && p.id !== k.id && !p.sea; }, by = function (a, b) { return a.f - b.f || a.b - b.b; };
  var kids = O.p.filter(function (p) { return ok(p) && (p.fa === k.id || p.mo === k.id); }).sort(by); if (kids[0]) return kids[0];
  return me && me.fa ? O.p.filter(function (p) { return ok(p) && (p.fa === me.fa || p.mo === me.mo); }).sort(by)[0] || null : null;
};
C.fall = function (W, T, why) { var L = T.kings, k = L && L[L.length - 1]; if (k && !k.to) { k.to = W.t; k.end = why; } T.king = null; T.cap = 0; };
C.next = function (W, T) { // the crown passes on
  var k = T.king, was = F.by(W, k.id), L = T.kings, last = L[L.length - 1], q = F.place(W, T.cap), P, p; last.to = W.t; last.end = was && was.why || 'of old age'; p = C.heir(W, T, k); if (!q) { T.king = null; return; }
  var y = Math.round((W.t - k.since) / K.DAY), old = C.title(T, k, y > 4);
  if (p) { var a = F.age(W, p); C.crown(W, T, p, 'heir'); F.tell(W, old + ' of ' + q.n + ' has died, ' + last.end + ', after ' + y + (y === 1 ? ' year' : ' years') + '. ' + p.n + (a < 14 ? ' is crowned at ' + a + '. Other people do the talking.' : ' is crowned.'), 'folk'); return; }
  P = C.adults(W, q); if (!P.length) { T.king = null; return; } p = K.pick(P.filter(function (o) { return !o.f; }).length ? P.filter(function (o) { return !o.f; }) : P); T.house = K.cap(F.syl(T, 2)); C.crown(W, T, p, 'new');
  var far = C.places(W, T).filter(function (o) { return o !== q && o !== C.home(W) && F.pop(W, o) > 20; }).sort(function (a, b) { return K.gdist(W, q.x, q.y, b.x, b.y) - K.gdist(W, q.x, q.y, a.x, a.y); })[0];
  F.tell(W, old + ' of ' + q.n + ' leaves no child behind. ' + p.n + ' of the house of ' + T.house + ' takes the crown' + (far ? ', and not everybody bows.' : '.'), C.big(W, 'folk'));
  if (far && C.places(W, T).length > 3 && C.alive(W) < 22 && K.chance(0.4)) { var N = F.split(W, far); N.rel = {}; W.folk.rel = W.folk.rel || {}; W.folk.rel[C.key(T.id, N.id)] = -0.8; (W.folk.war = W.folk.war || {})[C.key(T.id, N.id)] = W.t; }
};
C.family = function (W, T, dt) { // a crowned head is found a husband or a wife, and there are children
  var p = C.ruler(W, T), q = C.capital(W, T); if (!p || !q) return; if (p.pl !== q.id && !p.sea) p.pl = q.id; p.tr = T.id; var a = F.age(W, p), s = p.sp && F.by(W, p.sp); if (s && s.d) { p.sp = 0; s = null; }
  if (!s && a >= 18 && a < 60 && K.chance(dt * 0.25)) {
    var c = F.at(W, q).filter(function (o) { var b = F.age(W, o); return o.ag == null && !o.sp && o.f !== p.f && b >= 18 && b < 40 && !F.kin(W, p, o) && F.close(W, p, o) < 2; })[0];
    if (!c) { var like = p.look, fm = !p.f; c = F.person(W, { n: F.nameFor(W, T, fm), f: fm ? 1 : 0, b: W.t - K.DAY * K.rf(19, 30), g: Math.max(4, p.g), life: K.ri(58, 92), pl: q.id, tr: T.id, look: F.lookOf({ skin: K.chance(0.7) ? like.skin : K.pick(K.SKINS), hair: K.pick(K.HAIRS).c }, like, fm) }); if (q.more >= 1) q.more--; }
    p.sp = c.id; c.sp = p.id; c.pl = q.id;
  } else if (s && s.pl === q.id && s.f !== p.f) {
    var mo = p.f ? p : s, fa = p.f ? s : p, am = F.age(W, mo), n = W.folk.p.filter(function (o) { return !o.d && o.mo === mo.id; }).length; if (am >= 18 && am < 44 && !mo.pg && n < 4 && F.age(W, fa) >= 18 && K.chance(dt * 0.24)) F.child(W, mo, fa, q);
  }
};

// ---- what a crown does with its days
C.take = function (W, q, T, how) { var old = q.tr; q.was = how === 'back' ? null : old; q.wasT = W.t; q.tr = T.id; q.more *= how === 'war' ? 0.92 : 1; if (how === 'war') q.food = Math.max(0.08, q.food - 0.3); F.at(W, q).forEach(function (p) { if (p.ag == null) p.tr = T.id; }); C.sig = null; return W.folk.tr[old]; };
C.ends = function (W, A, B) { // has B anywhere left to be?
  var L = C.places(W, B), O = W.folk; if (L.length && B.cap && !L.some(function (q) { return q.id === B.cap; }) && B.king) { var q = L.filter(function (o) { return o !== C.home(W); }).sort(function (a, b) { return F.pop(W, b) - F.pop(W, a); })[0]; if (q) { B.cap = q.id; var r = C.ruler(W, B); if (r && !r.d) r.pl = q.id; F.tell(W, C.title(B) + ' flees to ' + q.n + ', and calls it the capital.', 'folk'); return; } }
  if (L.length && !(B.king && !F.place(W, B.cap))) return; if (B.king) { C.fall(W, B, 'when the kingdom fell'); }
  B.n0 = F.tribePop(W, B); if (!B.n0) { F.tell(W, 'The kingdom of ' + B.n + ' is no more. Their children speak the way ' + A.n + ' speak.', C.big(W, 'danger')); for (var k in O.war || {}) if (k.split('_').map(Number).indexOf(B.id) >= 0) delete O.war[k]; }
};
C.power = function (W, T) { var m = T.king && T.king.mood; return F.tribePop(W, T) * (m === 'bold' ? 1.35 : m === 'cruel' ? 1.15 : m === 'idle' ? 0.75 : 1) * (1 + (T.lv - 6) * 0.25) * K.rf(0.55, 1.45); };
C.battle = function (W, key) {
  var O = W.folk, i = key.split('_').map(Number), A = O.tr[i[0]], B = O.tr[i[1]]; if (!A || !B || !A.n0 || !B.n0) { delete O.war[key]; return; } if (!A.king && !B.king) return; if (C.power(W, A) < C.power(W, B)) { var s = A; A = B; B = s; } if (!A.king) return;
  var mine = C.places(W, A), hm = C.home(W), L = C.places(W, B).filter(function (q) { return q !== hm; }).map(function (q) { return [q, Math.min.apply(null, mine.map(function (m) { return K.gdist(W, q.x, q.y, m.x, m.y); })) + (q.id === B.cap ? 25 : 0)]; }).sort(function (a, b) { return a[1] - b[1]; }), q = L[0] && L[0][0], from = C.capital(W, A); if (!q || !from) return;
  F.at(W, q).concat(F.at(W, from)).forEach(function (p) { if (p.ag == null && !p.f && F.age(W, p) > 17 && F.age(W, p) < 55 && K.chance(0.05)) F.die(W, p, 'in the war'); }); O.rel[key] = Math.max(-1, (O.rel[key] || 0) - 0.05);
  var strong = C.castle(q) ? 0.6 : q.b.some(function (b) { return b[2] === 'keep'; }) ? 0.45 : 0.2;
  if (K.chance(strong) || L.length < 2 && C.alive(W) < 7) { F.tell(W, C.title(A) + ' camps outside ' + q.n + ' for a whole summer, and goes home with nothing.', 'folk'); q.food = Math.max(0.05, q.food - 0.25); }
  else { C.take(W, q, A, 'war'); F.tell(W, C.title(A) + ' takes ' + q.n + ' from ' + B.n + (q.b.some(function (b) { return b[2] === 'castle'; }) ? ', castle and all' : '') + '.', C.big(W, 'danger')); C.ends(W, A, B); }
  if (O.war[key] && K.chance(0.35)) C.peace(W, key, A, B);
};
C.peace = function (W, key, A, B) {
  var O = W.folk; delete O.war[key]; O.rel[key] = 0.05; var kid = function (T, f) { return T.king && O.p.filter(function (p) { var a = F.age(W, p); return !p.d && !p.sp && p.tr === T.id && (p.fa === T.king.id || p.mo === T.king.id) && a > 17 && a < 40 && (f == null || p.f === f); })[0]; }, a = kid(A), b = a && kid(B, a.f ? 0 : 1);
  if (a && b && !F.kin(W, a, b)) { a.sp = b.id; b.sp = a.id; var w = a.f ? a : b, h = a.f ? b : a; w.pl = h.pl; w.tr = h.tr; O.rel[key] = 0.5; F.tell(W, 'The war between ' + A.n + ' and ' + B.n + ' ends in a wedding. ' + w.n + ' goes to live with ' + h.n + ', whom she has met once.', C.big(W, 'hope')); return; }
  F.tell(W, K.cap(A.n) + ' and ' + B.n + ' set stones along a new border and go home.', 'folk');
};
C.neighbour = function (W, T, ok, far) { // the nearest people that will do
  var mine = C.places(W, T), best = null, bd = far; W.folk.pl.forEach(function (q) { if (q.tr === T.id || q === C.home(W)) return; var B = W.folk.tr[q.tr]; if (!ok(B, q)) return; mine.forEach(function (m) { var d = K.gdist(W, m.x, m.y, q.x, q.y); if (d < bd) { bd = d; best = q; } }); }); return best;
};
C.tick = function (W, dt) {
  var O = W.folk; if (!O || !O.pl.length || !O.tr.some(function (T) { return T.lv >= C.LV; })) return; var hm = C.home(W), rel = O.rel = O.rel || {}, war = O.war = O.war || {};
  O.tr.forEach(function (T) {
    if (T.king && !T.n0) { C.fall(W, T, 'when the kingdom fell'); return; } if (T.lv < C.LV || !T.n0) return; var L = C.places(W, T).filter(function (q) { return q !== hm; }).sort(function (a, b) { return F.pop(W, b) - F.pop(W, a); }), q = L[0]; if (!q) { if (T.king) C.fall(W, T, 'when the kingdom fell'); return; }
    if (!T.king) { if (F.pop(W, q) > 40 && K.chance(dt * 0.12)) C.start(W, T, q); return; }
    var cap = F.place(W, T.cap); if (!cap || cap.tr !== T.id) { T.cap = q.id; cap = q; }
    var p = C.ruler(W, T); if (!p || p.d) { C.next(W, T); return; } C.family(W, T, dt); var m = T.king.mood; if (m === 'wise') T.k += dt * Math.sqrt(T.n0) * 0.3;
    if (!C.castle(cap) && F.pop(W, cap) > 60 && K.chance(dt * (m === 'builder' ? 0.3 : 0.08)) && C.build(W, cap)) { O.castles = (O.castles || 0) + 1; F.tell(W, C.title(T) + ' has finished a castle at ' + cap.n + '. It took ' + K.ri(6, 19) + ' years and most of a hill.', C.big(W, O.castles === 1 ? 'wonder' : 'hope')); }
    if (K.chance(dt * (m === 'builder' ? 0.12 : 0.04))) { var t = K.pick(L), has = {}; t.b.forEach(function (b) { has[b[2]] = 1; }); if (F.pop(W, t) > 55 && !has.market) F.raise(W, t, 'market'); else if (t !== cap && F.pop(W, t) > 90 && !has.keep && !has.castle) F.raise(W, t, 'keep'); }
    if (K.chance(dt * (m === 'bold' ? 0.022 : m === 'cruel' ? 0.016 : m === 'gentle' ? 0.001 : 0.005))) { // somebody else's land looks better
      var v = C.neighbour(W, T, function (B) { var r = rel[C.key(T.id, B.id)]; return B.n0 && !war[C.key(T.id, B.id)] && (r == null || r < 0.35); }, 110), B = v && O.tr[v.tr];
      if (B) { var key = C.key(T.id, B.id); if (!B.king && B.lv < C.LV - 1 && B.id && C.alive(W) > 7 && B.n0 < T.n0 * 0.5) { C.take(W, v, T, 'kneel'); F.tell(W, v.n + ' kneels to ' + C.title(T) + ' without a fight. Riders had been seen on the hill.', 'folk'); C.ends(W, T, B); } else { rel[key] = -0.75; war[key] = W.t; F.tell(W, C.title(T) + ' declares war on ' + B.n + ', over ' + K.pick(['a crown', 'a bridge', 'a marriage that did not happen', 'a map', 'the price of salt', 'one good harbour']) + '.', C.big(W, 'danger')); } }
    }
    L.forEach(function (o) { if (o.was == null) return; var y = (W.t - o.wasT) / K.DAY; if (y > 160) { o.was = null; return; } if (o.id === T.cap || y < 6 || !K.chance(dt * (m === 'cruel' ? 0.012 : m === 'gentle' ? 0.001 : 0.0035))) return; var N = O.tr[o.was]; if (!N || N === T) { o.was = null; return; } N.k = Math.max(N.k, T.k * 0.92); N.lv = Math.max(N.lv, T.lv); C.take(W, o, N, 'back'); N.n0 = F.tribePop(W, N); rel[C.key(T.id, N.id)] = -0.5; F.tell(W, o.n + ' throws out the garrison and puts the old flag of ' + N.n + ' back up.', C.big(W, 'hope')); });
  });
  for (var k in war) { if (K.chance(dt * 0.16)) C.battle(W, k); else if (W.t - war[k] > K.DAY * 12 && K.chance(dt * 0.05)) { var i = k.split('_').map(Number); if (O.tr[i[0]].n0 && O.tr[i[1]].n0) C.peace(W, k, O.tr[i[0]], O.tr[i[1]]); else delete war[k]; } }
};
var folk0 = K.folkTick; K.folkTick = function (W) { folk0(W); C.tick(W, F.dt()); };

// ---- whose land is it. One number for every step of the world: the people who hold it, or 255
C.owners = function (W) {
  var O = W.folk, s = O ? O.pl.filter(function (q) { return O.tr[q.tr].king; }).map(function (q) { return q.id + ':' + q.tr; }).join() : ''; if (C.sig === s && C.own && C.W === W) return C.own; C.sig = s; C.W = W; C.ver = (C.ver || 0) + 1; if (!s) return (C.own = null);
  var N = W.w * W.h, own = C.own = new Uint8Array(N).fill(255), far = new Float32Array(N).fill(1e9), hm = C.home(W);
  O.pl.forEach(function (q) { var T = O.tr[q.tr]; if (q === hm) return; var r = T.king ? 24 : 9; for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) { var y = q.y + dy, d = Math.hypot(dx, dy) + (K.hash2(q.x + dx >> 1, y >> 1) - 0.5) * 2.4; if (y < 0 || y >= W.h || d > r) continue; var i = y * W.w + (q.x + dx + W.w) % W.w; if (W.land[i] !== q.l || d >= far[i]) continue; far[i] = d; own[i] = T.king ? T.id % 255 : 254; } });
  return own;
};
C.vivid = function (h) { var c = K.hexs(h), m = (c[0] + c[1] + c[2]) / 3, a = c.map(function (v) { return m + (v - m) * 1.7; }), k = 165 / Math.max(90, Math.max.apply(null, a)); return a.map(function (v) { return K.clamp(v * k, 0, 255); }); };
C.tint = function (W, t, st) { st = st || 3; // the globe is coloured like an old map: a wash over each kingdom, and a line where it stops
  var own = C.owners(W); if (!own) return; var w = W.w, col = {}; W.folk.tr.forEach(function (T) { if (T.king) col[T.id % 255] = C.vivid(T.c[0]); });
  for (var i = w; i < own.length - w; i++) { var o = own[i]; if (o > 253 || W.ter[i] < 2) continue; var c = col[o]; if (!c) continue; var x = i % w, r = own[i - x + (x + 1) % w], l = own[i - x + (x + w - 1) % w], e = r !== o || l !== o || own[i + w] !== o || own[i - w] !== o, sea = W.ter[i - x + (x + 1) % w] < 2 || W.ter[i - x + (x + w - 1) % w] < 2 || W.ter[i + w] < 2 || W.ter[i - w] < 2, k = e && !sea ? 0.9 : 0.42; for (var j = 0; j < 3; j++) t[i * st + j] = t[i * st + j] * (1 - k) + (e && !sea ? Math.min(255, c[j] * 1.1 + 70) : c[j]) * k; }
};
})();
