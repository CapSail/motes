'use strict';
// Motes — living and dying. Everybody in the world is a real person here: there is no crowd that is only a number. Each one works
// at what they are good at, eats what that brings in, falls ill or does not, marries, and raises children who take after both of them.
// Nothing decides who wins. A strong arm or a sharp eye spreads because the family that has it eats in a bad year. No drawing here.
(function () {
var K = (typeof window !== 'undefined' ? window : globalThis).K, F = K.Folk, G = K.Genes, DAY = K.DAY;
var L = K.Living = {};
F.WORLD = 800; // room for about 1,200 people in all: as many as a phone can really live out, every one of them at once

// ---- how much there is to go round
F.world = function (W) { // when every place together would hold more than the world can, all of them hold a little less
  var O = W.folk, y = Math.floor(W.t / DAY); if (O.sqY === y) return; O.sqY = y; O.sq = 1; var n = 0; O.pl.forEach(function (q) { n += F.cap(W, q); }); O.sq = Math.min(1, F.WORLD / Math.max(1, n));
};
L.JOBS = ['gather', 'hunt', 'fish', 'farm', 'make', 'care'];
L.FIT = [[1, 0.95, 0.85, 0.75, 0.65, 0.6, 0.5, 0.45, 0.4, 0.35, 0.3, 0.3], [1.05, 1, 0.9, 0.8, 0.7, 0.6, 0.5, 0.45, 0.4, 0.35, 0.3, 0.25], [1, 1, 1, 0.95, 0.95, 0.9, 0.9, 0.9, 0.9, 0.9, 0.8, 0.8], [0.7, 0.95, 1.1, 1.15, 1.2, 1.2, 1.2, 1.2, 1.2, 1.2, 1.2, 1.2]];
L.spot = {}; L.water = function (W, pl) { // is there anything to fish in, near enough to walk to
  if (L.sW !== W) { L.sW = W; L.spot = {}; } var c = L.spot[pl.id]; if (c != null) return c; c = 0; for (var y = -13; y <= 13 && !c; y += 2) for (var x = -14; x <= 14; x += 2) if (K.inb(W, pl.x + x, pl.y + y) && K.isWater(W, pl.x + x, pl.y + y)) { c = 1; break; } return L.spot[pl.id] = c;
};
L.fit = function (W, pl, lv, j) { return j === 2 && !L.water(W, pl) ? 0 : j === 3 && !pl.b.some(function (b) { return b[2] === 'field'; }) ? 0 : L.FIT[j][Math.min(11, lv)] * (j === 1 && K.Wild ? K.Wild.game(W, pl.l) : j === 2 && K.Wild ? K.Wild.fish(W, pl.l) : 1); };
// what a body can do. Worked out once from the genes and kept beside the person, never saved
L.body = function (p) {
  var f = p._f; if (f) return f; var g = G.of(p), t = {}; for (var k in G.AT) t[k] = G.trait(g, k); t.dark = G.dark(g); t.tall = ((p.look && p.look.h || 1) - 1) / 0.13;
  t.ab = [0.86 + 0.28 * t.eyes, 0.74 + 0.36 * t.strong + 0.16 * t.eyes - 0.06 * t.thrifty, 0.82 + 0.18 * t.eyes + 0.18 * t.hands, 0.76 + 0.46 * t.strong - 0.08 * t.thrifty, 0.8 + 0.4 * t.hands, 1];
  t.eats = 1 + 0.15 * (t.strong - 0.5) + 0.22 * (t.hardy - 0.5) - 0.24 * (t.thrifty - 0.5) + 0.06 * t.tall + (p.f ? -0.06 : 0.06);
  Object.defineProperty(p, '_f', { value: t, enumerable: false, configurable: true, writable: true }); return t;
};
L.skill = function (p) { return p.sk || (p.sk = [0.5, 0.5, 0.5, 0.45, 0.4, 0.4]); };
L.arm = function (ag, old) { return ag < 6 ? 0 : ag < 18 ? (ag - 6) / 14 : old > 0.75 ? Math.max(0.35, 1 - (old - 0.75) * 2.6) : 1; }; // how much of a grown person's work, by age
L.pickJob = function (W, pl, p, lv, cnt, n) { // what somebody does with the year: what they are good at, where a hand is short. Everybody has their own mind about it too
  var b = L.body(p), s = L.skill(p), best = 0, bu = -1; for (var j = 0; j < 6; j++) {
    var u = j < 4 ? L.fit(W, pl, lv, j) * b.ab[j] * (0.6 + 0.8 * s[j]) / (1 + 3 * cnt[j] / n) * (pl.food < 0.3 ? 1.35 : 1) : j === 4 ? (0.5 + 0.02 * lv) * b.ab[4] * (0.6 + 0.8 * s[4]) / (1 + 8 * cnt[4] / n) : 0.5 * (0.6 + 0.8 * s[5]) * (p.f ? 1.15 : 1) * (pl.sick > W.t ? 1.5 : 1) / (1 + 10 * cnt[5] / n);
    u *= (p.jb === j ? 1.18 : 1) * (0.86 + 0.28 * K.rand()); if (u > bu) { bu = u; best = j; }
  } return best;
};

// ---- dying. The shape is the one measured among people who live by hunting and gathering (Gurven and Kaplan 2007): most dangerous
// in the first year, safest at about twelve, and doubling every eight years or so later on
L.MED = [1, 1, 0.98, 0.96, 0.93, 0.9, 0.86, 0.82, 0.74, 0.48, 0.2, 0.06]; // what each age knows about keeping a child alive
L.risk = function (W, pl, p, ag, lv, care, C, dt) { // chance of dying in one year, and why
  var k = p.life > 110 ? 75 / p.life : 1, a = ag < 18 || k === 1 ? ag : 18 + (ag - 18) * k, b = L.body(p), m = L.MED[Math.min(11, lv)] * (1.12 - 0.3 * care);
  var hun = p.e < 0.8 ? Math.exp(3.4 * (0.8 - p.e)) : 1, ill = 1.3 - 0.6 * b.hardy, dd = b.dark - C.sun, dw = b.stocky - C.wide;
  var a0 = Math.max(0, a - dt), small = (a < 14 ? 0.373 * (Math.exp(-1.131 * a0) - Math.exp(-1.131 * a)) / dt : 0) * m * hun * ill * (1 + 5 * dd * dd) * (p.ib ? 1.5 : 1), day = 0.0105 * m * hun * (0.5 + 0.5 * ill) * (1 + 1.6 * dw * dw) * (1 + 0.8 * dd * dd), old = 0.000147 * Math.exp(0.086 * a) * (lv > 9 ? 0.55 : lv > 8 ? 0.8 : 1) * (0.88 + 0.24 * b.thrifty);
  var job = ag > 14 && (p.jb === 1 || p.jb === 2) ? 0.0025 : 0, sick = 0; if (pl.sick > W.t && !(p.im && p.im !== 2)) sick = 0.045 * ill * (0.4 + 0.6 * L.MED[Math.min(11, lv)]) * (a < 6 ? 2 : 1);
  return { h: (small + day + job + old + sick) * (ag < 18 && (k < 1 || p.g === 1) ? (p.g === 1 ? 0.35 : 0.45) : k), small: small, day: day, job: job, old: old, sick: sick, hun: hun };
};
L.why = function (p, ag, r) {
  var x = K.rand() * (r.small + r.day + r.job + r.old + r.sick); if ((x -= r.sick) < 0) return 'of the sickness'; if ((x -= r.old) < 0) return 'of old age'; if ((x -= r.job) < 0) return p.jb === 1 ? 'hunting' : 'while fishing';
  if (r.hun > 1.6 && K.chance(0.6)) return 'in the hungry season'; return ag < 1 ? K.pick(['before a first winter', 'of a fever']) : K.pick(['of a fever', 'of a fever', 'after a fall', 'in the cold', 'of bad water']);
};

// ---- one place, one little stretch of time
F.live = function (W, pl, dt) {
  var O = W.folk, T = F.tribe(W, pl.tr), P = F.at(W, pl), t = W.t, lv = T.lv, i, j, p, home = pl.l === W.homeLand && O.pl[0] === pl, pop = pl.nn = P.length; pl.more = 0;
  if (!pop) { pl.gone = 1; F.tell(W, 'Nobody lives in ' + pl.n + ' any more. The roofs will last a few winters.', home || O.pl.length < 6 ? 'danger' : 'folk'); return; }
  if (!home && pop < 5 && t - pl.t > DAY * 30 && K.chance(dt * 0.25)) { // too few to keep a place going: they walk or row to their kin
    var kin = O.pl.filter(function (q) { return q !== pl && !q.gone && F.pop(W, q) > 4; }).sort(function (a, b) { return (a.tr === pl.tr ? 0 : 60) + K.gdist(W, pl.x, pl.y, a.x, a.y) - (b.tr === pl.tr ? 0 : 60) - K.gdist(W, pl.x, pl.y, b.x, b.y); })[0];
    if (kin) { P.forEach(function (q) { if (q.ag == null) F.go(q, kin); }); pl.gone = 1; F.hist(W, 'The last few in ' + pl.n + ' bank their fire and go to live in ' + kin.n + '.'); return; }
  }
  var cap = F.cap(W, pl); if (pl.sy !== Math.floor(t / DAY)) { pl.sy = Math.floor(t / DAY); pl.yr = K.clamp(1 + ((pl.yr || 1) - 1) * 0.45 + K.rf(-0.2, 0.2), 0.55, 1.35); } // one harvest for every year of a life, and good and bad years come in runs
  pl.b.forEach(function (b) { var bi = b[1] * W.w + b[0]; if (W.obj[bi] && b[2] !== 'field') W.obj[bi] = null; }); if (pop > 5 && (dt < 0.1 || K.chance(dt))) F.weed(W, pl, Math.max(pop, 14));

  // the work of the place, and who eats what of it
  var cnt = [0, 0, 0, 0, 0, 0], ages = [], N = 0, all = 0, hands = 0, hh = {}, claim = [], need = [], C = { sun: G.want(W, pl.y), wide: G.build(W, pl.y) }, mk = 0;
  for (i = 0; i < pop; i++) { p = P[i]; ages[i] = (t - p.b) / DAY; if (p.ag == null && p.jb != null && ages[i] > 6) { cnt[p.jb]++; hands++; } }
  hands = Math.max(hands, 1); for (i = 0; i < pop; i++) {
    p = P[i]; claim[i] = need[i] = 0; if (p.ag != null) { var eve = F.by(W, W.agents[1].pid), hk = 'm' + (eve ? eve.id : p.id), hx = hh[hk] || (hh[hk] = [0, 0]); claim[i] = 1.5; hx[0] += 1.5; all += 1.5; continue; } /* the first two feed whoever eats at their fire */ var ag = ages[i], b = L.body(p), arm = L.arm(ag, ag / p.life), s = L.skill(p), turn = Math.floor(ag) !== Math.floor(ag - dt);
    if (ag > 6 && (p.jb == null || turn && !F.held(W, p))) { if (p.jb != null) cnt[p.jb]--; p.jb = L.pickJob(W, pl, p, lv, cnt, hands); cnt[p.jb]++; }
    j = p.jb; var w = arm ? (j < 4 ? L.fit(W, pl, lv, j) / (1 + 2.2 * cnt[j] / hands) : 0.5) * b.ab[j] * (0.6 + 0.8 * s[j]) * arm * (0.55 + 0.45 * Math.min(1, p.e)) * (p.yd || 1) : 0; if (p.yd && turn) p.yd = 1 + (p.yd - 1) * 0.3;
    claim[i] = w; if (j < 4) all += w; else if (j === 4 && p.e > 0.65) mk += s[4] * arm * b.ab[4];
    need[i] = b.eats * (ag < 16 ? 0.35 + 0.65 * ag / 16 : 1) + (p.pg ? 0.2 : 0); N += need[i];
    var key = ag < 15 && p.mo ? 'm' + p.mo : p.f ? 'm' + p.id : p.sp ? 'm' + p.sp : 's' + p.id, h = hh[key] || (hh[key] = [0, 0]); h[0] += w; h[1] += need[i]; p._k = key; // the ones who eat at one fire
    if (turn) L.learn(W, pl, p, ag, P);
  }
  var care = Math.min(1, cnt[5] / hands * 6), tot = 0; for (i = 0; i < pop; i++) tot += claim[i]; pl.mk = mk;
  var R = cap * pl.yr * (1 + 0.12 * Math.min(1, mk / Math.max(1, pop) * 8)), F0 = 1.1 * R * (lv > 8 ? 1 + 0.2 * (lv - 8) : 1) * (1 - Math.exp(-2.9 * all / Math.max(1, R))), rv = N ? F0 / N : 1, more = 0; // more hands bring in more, but each one a little less: the land is only so big
  if (rv > 1) { pl.food += (rv - 1) * 0.6 * dt; more = -(Math.min(rv, 1.5) - 1) * 0.6; } else { more = Math.min(1 - rv, pl.food / dt); pl.food -= more * dt; } pl.food = K.clamp(pl.food * (1 - 0.1 * dt), 0, 1.4);
  var each = tot ? F0 / tot : 0; for (i = 0; i < pop; i++) { p = P[i]; if (p.ag != null) continue; var q0 = hh[p._k]; var got = 0.6 * Math.min(1.8, q0[0] * each / Math.max(0.2, q0[1])) + 0.4 * rv + more; p.e = K.clamp(p.e + (K.clamp(got, 0.1, 1.2) - p.e) * Math.min(1, dt * 1.5), 0, 1.2); delete p._k; }

  var hungry = pl.food < 0.03 && rv < 0.72; if (hungry && !(pl.fam > t)) { pl.fam = t + DAY * 9; if ((home || O.pl.length < 5) && !(pl.famT > t - DAY * 40)) { pl.famT = t; var nl = 'There is nothing left in the stores at ' + pl.n + '.'; F.hist(W, nl); K.log(W, nl, 'danger'); } else F.hist(W, 'A hungry season in ' + pl.n + '.'); }
  if (!(pl.sick > t)) { if (pl.ill) { pl.ill = 0; P.forEach(function (z) { if (z.ag == null) z.im = 1; }); } else L.fever(W, pl, P, pop, home, dt); } // whoever lives through it does not catch it twice, so it waits for the children
  if (O.plague) L.plague(W, pl, P, lv, dt);

  for (i = 0; i < pop; i++) { // who dies, and who is looking for somebody
    p = P[i]; if (p.d || p.ag != null) continue; ag = ages[i]; var r = L.risk(W, pl, p, ag, lv, care, C, dt); if (K.rand() < 1 - Math.exp(-r.h * dt)) { F.die(W, p, L.why(p, ag, r)); if (ag < 2) { var mum = F.by(W, p.mo); if (mum) mum.nx = Math.min(mum.nx || 0, t + DAY * 0.6); } continue; }
    if (p.sp || F.held(W, p) || ag < F.ADULT || ag > p.life * 0.7 || !K.chance(dt * 0.4)) continue;
    var c = P.filter(function (q) { var a2 = (t - q.b) / DAY; return q !== p && !q.d && !q.sp && !F.held(W, q) && q.ag == null && a2 >= F.ADULT && Math.abs(a2 - ag) < Math.max(10, ag * 0.4) && (p.q ? q.f === p.f && q.q : q.f !== p.f && !q.q) && !F.kin(W, p, q); }).map(function (q) { return [q, F.close(W, p, q)]; }), far = c.filter(function (q) { return !q[1]; }); c = (far.length ? far : ag > 25 ? c.filter(function (q) { return q[1] === 1; }) : []).map(function (q) { return q[0]; }); // the least related there is; cousins only when there is nobody else
    if (c.length) { c = c.filter(function (q) { return q.id === p.fav || q.fav === p.id; })[0] || K.pick(c); p.sp = c.id; c.sp = p.id; if (F.ours(W, p) || F.ours(W, c)) F.tell(W, p.n + ' and ' + c.n + ' put up a roof together.', O.born < 30 ? 'hope' : 'folk'); }
    else if (!p.q && ag > 19 && O.pl.length > 1 && F.court(W, p, pl, ag)) continue;
    else if (!p.q && (O.wash < 7 || O.live < 40) && home && t - (O.washT || 0) > DAY * 9 && ag > 19) F.strangers(W, pl, p);
  }
  for (i = 0; i < pop; i++) { // children
    p = P[i]; if (!p.f || p.d || p.ag != null) continue; if (p.pg) { if (t > p.pg) { p.pg = 0; var fa = F.by(W, p.pf); if (!fa || fa.f) continue; var kid = F.child(W, p, fa, pl); if (kid) { p.kn = (p.kn || 0) + 1; if (kid.g > 3 && F.close(W, p, fa)) kid.ib = 1; } if (p.life < 110 && K.chance(0.011 * L.MED[Math.min(11, lv)])) F.die(W, p, 'giving birth'); } continue; }
    var a3 = ages[i], prime = p.life < 110 ? 35 : p.life * 0.5, late = p.life < 110 ? 45 : p.life * 0.62; if (!p.sp || a3 < F.ADULT || a3 > late || p.nx > t || (F.held(W, p) || F.held(W, { id: p.sp })) && !(p.tryT > t) || !K.chance(dt * (p.tryT > t ? 5 : 1.7) * Math.pow(K.clamp((p.e - 0.58) / 0.36, 0, 1), 1.6))) continue; var hb = F.by(W, p.sp); if (!hb || hb.d || hb.pl !== pl.id || hb.f || (p.kn || 0) >= (lv > 9 ? (pop < cap * 1.35 ? 3 : 2) + (p.id % 3 ? 0 : lv > 10 ? -1 : 1) : 99)) continue; // once few children die, people have fewer of them
    p.pg = t + DAY * 0.75; p.pf = hb.id; p.nx = t + DAY * 0.75 + DAY * K.rf(1.6, 2.9) * (lv ? 1 : 1.12) / K.clamp(p.e * 1.1, 0.6, 1.1) * (a3 > prime ? 1 + 2.5 * (a3 - prime) / (late - prime) : 1); // about three years between, less for farmers, more when food is short
  }
  if (pop < 12 && (pl.from || home) && K.chance(dt * 0.15)) { var old1 = home ? O.pl.filter(function (q) { return q !== pl && F.pop(W, q) > 14; })[0] : F.place(W, pl.from), mv = old1 && F.pop(W, old1) > 14 && F.at(W, old1).filter(function (q) { var a4 = (t - q.b) / DAY; return q.ag == null && !q.sp && !F.held(W, q) && a4 >= F.ADULT && a4 < 40; }).slice(0, 2); if (mv && mv.length) { mv.forEach(function (q) { F.go(q, pl); }); var who = K.listText(mv.map(function (q) { return q.n; })), one = mv.length < 2; F.hist(W, home ? who + (one ? ' comes' : ' come') + ' back to ' + pl.n + ' to see if the stories are true, and ' + (one ? 'stays.' : 'stay.') : who + (one ? ' follows' : ' follow') + ' the others to ' + pl.n + '.'); } }
  // building, a piece at a time
  if (K.chance(dt * 0.9)) {
    var n = {}, B = pl.b, sz = F.size(W, pl); B.forEach(function (o) { n[o[2]] = (n[o[2]] || 0) + 1; }); var want = Math.min(home ? 8 : 15, Math.ceil((pop - (home ? 2 : 0)) / (lv > 7 ? 3 : 3.6)));
    if ((n.house || 0) > want + 2 && !O.old57) { var ei = B.findIndex(function (o) { return o[2] === 'house'; }), eb = B.splice(ei, 1)[0]; F.blocks(W)[eb[1] * W.w + eb[0]] = 0; F.hist(W, 'An empty house in ' + pl.n + ' is taken down, and the good timber kept.'); }
    else if ((n.house || 0) < want) F.raise(W, pl, 'house'); else if (pop > 7 && (lv > 0 || !home && pop > 14) && (n.field || 0) < Math.min(home ? 3 : 7, Math.ceil(pop / 6))) F.raise(W, pl, 'field'); else if (pop > 9 && !n.store) F.raise(W, pl, 'store'); else if (lv > 0 && pop > 9 && !n.kiln) F.raise(W, pl, 'kiln');
    else if (lv > 2 && sz > 45 && !n.hall) { if (F.raise(W, pl, 'hall')) F.tell(W, pl.n + ' has finished its great house. You can see it from the sea.', 'folk'); }
  }
  if (pl.b.length > 3 && K.chance(dt * 0.0022)) { var hi = pl.b.findIndex(function (o) { return o[2] === 'house'; }); if (hi >= 0) { var fb = pl.b.splice(hi, 1)[0]; F.blocks(W)[fb[1] * W.w + fb[0]] = 0; F.tell(W, 'A house burns down in ' + pl.n + '.', home ? 'danger' : 'folk'); } }
  // too many mouths: somebody goes
  if (pop > cap * 0.72 && O.pl.length + O.sail.length < F.SPREAD[O.top || 0] && pop > 10 && t - (pl.lv || pl.t) > DAY * 12 && K.chance(dt * (rv < 0.95 ? 0.4 : 0.2))) { pl.lv = t; F.leave(W, pl); }
  // apart for long enough
  if (pl.sea && !pl.own && t - pl.t > DAY * 90 && pop > 6 && K.chance(dt * 0.07 / (1 + Math.pow(O.tr.filter(function (q) { return q.n0; }).length / 7, 3)))) { pl.own = 1; if (O.pl.some(function (q) { return q.tr === pl.tr && q !== pl && q.l !== pl.l; })) F.split(W, pl); }
};
L.learn = function (W, pl, p, ag, P) { // once a year. Children pick up what their parents can do; everybody gets better at what they do all day
  var s = L.skill(p), j, m, f, best; if (ag < 5) { p.sk = [0, 0, 0, 0, 0, 0]; return; }
  if (ag < 19) { m = F.by(W, p.mo); f = F.by(W, p.fa); best = K.pick(P); best = best.ag == null && (W.t - best.b) / DAY > 20 ? L.skill(best) : null; for (j = 0; j < 6; j++) { var a = Math.max(m && !m.d ? L.skill(m)[j] : 0, f && !f.d ? L.skill(f)[j] : 0, best ? best[j] : 0, 0.2) * K.rf(0.85, 1.05); if (a > s[j]) s[j] += (a - s[j]) * 0.15; } }
  for (j = 0; j < 6; j++) s[j] = K.clamp(s[j] + (j === p.jb ? 0.055 * (1 - s[j]) : -0.004), 0, 1);
};

// ---- what a people works out, and what it hears from others
F.minds = function (W, T, n) { var m = 0; W.folk.pl.forEach(function (q) { if (q.tr === T.id) m += q.mk || 0; }); return Math.sqrt(n) * (0.5 + Math.min(1.2, 5 * m / n)); }; // ideas come from people who make things and have enough to eat
F.spread = function (W) { var O = W.folk, R = O.rel; if (!R || !K.chance(F.dt())) return; for (var k in R) { if (R[k] < 0.1 || O.war && O.war[k]) continue; var i = k.split('_'), A = O.tr[i[0]], B = O.tr[i[1]]; if (!A || !B || !A.n0 || !B.n0) continue; if (A.k < B.k) { var z = A; A = B; B = z; } B.k += (A.k - B.k) * (A.lv > 8 ? 0.03 : A.lv > 5 ? 0.008 : 0.003); } }; // whoever trades with cleverer neighbors catches up

// ---- the common sickness. It needs a crowd: in a small place everybody has soon had it, and it dies out. So it can only start where
// enough people live within reach of each other, and then it walks to the places they visit, small ones too
L.CROWD = 120; L.TOWN = 25; // out of a world of 1,200
L.touch = function (W, a, b) { return K.gdist(W, a.x, a.y, b.x, b.y) < (a.l === b.l ? 60 : 32) || (W.folk.trade || []).some(function (r) { return r.a === a.id && r.b === b.id || r.b === a.id && r.a === b.id; }); };
L.crowd = function (W, pl) { var n = F.pop(W, pl); W.folk.pl.forEach(function (q) { if (q !== pl && !q.gone && L.touch(W, q, pl)) n += F.pop(W, q); }); return n; };
L.fever = function (W, pl, P, pop, home, dt) {
  var O = W.folk, from = null, near = function () { return O.pl.filter(function (q) { return q !== pl && q.ill && q.sick > W.t && L.touch(W, q, pl); })[0]; }; if (K.chance(dt * 0.6)) from = near(); var start = !from && pop >= L.TOWN && K.chance(dt * 0.04); if (!from && !start) return;
  var open = 0; P.forEach(function (z) { if (!z.im) open++; }); if (!K.chance(Math.pow(open / pop, 2)) || start && L.crowd(W, pl) < L.CROWD) return; pl.sick = W.t + DAY * 2; pl.ill = 1;
  if (from) { var x = 'The sickness in ' + from.n + ' reaches ' + pl.n + '.'; if (home) F.tell(W, x, 'danger'); else F.hist(W, x); } else F.tell(W, 'A sickness goes from house to house in ' + pl.n + '.', home ? 'danger' : 'folk');
};

// ---- once in a very long while, a sickness nobody has met before. It goes where the roads and the ships go
L.plague = function (W, pl, P, lv, dt) {
  var g = W.folk.plague, t = W.t; if (pl.pq === g.id && pl.pqT > t) { P.forEach(function (p) { if (p.d || p.ag != null || p.pi === g.id) return; if (K.chance(dt * 1.1)) { p.pi = g.id; if (K.chance(0.42 * (1.3 - 0.6 * L.body(p).hardy) * L.MED[Math.min(11, lv)])) { g.n++; F.die(W, p, 'of ' + g.n0); } } }); return; }
  if (pl.pq === g.id) return; var O = W.folk; if (O.pl.some(function (q) { return q !== pl && q.pq === g.id && q.pqT > t && L.touch(W, q, pl); }) && K.chance(dt * 0.8)) L.catch(W, pl, g);
};
L.catch = function (W, pl, g) { pl.pq = g.id; pl.pqT = W.t + DAY * 2.2; g.q++; g.t = W.t; };
L.outbreak = function (W) {
  var O = W.folk, g = O.plague; if (g) { if (W.t - g.t > DAY * 4) { F.tell(W, g.q < 3 ? K.cap(g.n0) + ' burns itself out. ' + (g.n || 'Nobody') + (g.n === 1 ? ' person is' : g.n ? ' people are' : ' is') + ' dead.' : K.cap(g.n0) + ' is over. It took ' + g.n + ' people in ' + g.q + ' places. The ones it left alone are not afraid of it any more.', 'danger'); O.plague = null; } return; }
  if ((O.top || 0) < 3 || !O.live || O.live < 250 || !K.chance(F.dt() / 650)) return; var q = O.pl.filter(function (z) { return z !== O.pl[0]; }).sort(function (a, b) { return F.pop(W, b) - F.pop(W, a); })[Math.floor(K.rand() * 3)]; if (!q) return;
  O.plN = (O.plN || 0) + 1; g = O.plague = { id: O.plN, n0: K.pick(['the gray cough', 'the spotted fever', 'the sweating sickness', 'the black swelling', 'the long fever', 'the red eyes']), n: 0, q: 0, t: W.t }; L.catch(W, q, g); F.tell(W, 'People in ' + q.n + ' are falling ill with something nobody has seen before. They call it ' + g.n0 + '.', 'danger');
};
var tick0 = K.folkTick; K.folkTick = function (W) { tick0(W); L.outbreak(W); };

// ---- putting everybody away small, and getting them out again
var KEY = ['id', 'n', 'f', 'b', 'mo', 'fa', 'g', 'sp', 'pl', 'tr', 'g0', 'g1', 'e', 'jb', 'sk', 'nx', 'kn', 'd'], IN = {}; KEY.concat(['gn', 'look', 'life']).forEach(function (k) { IN[k] = 1; });
F.pack = function (O) {
  return O.p.map(function (p) {
    var g = p.gn || [0, 0], a = [p.id, p.n, p.f, Math.round(p.b), p.mo, p.fa, p.g, p.sp || 0, p.pl, p.tr, g[0], g[1], Math.round((p.e || 0) * 100), p.jb == null ? -1 : p.jb, !p.d && p.sk ? p.sk.map(function (v) { return String.fromCharCode(48 + Math.round(v * 60)); }).join('') : '', Math.round(p.nx || 0), p.kn || 0, p.d ? Math.round(p.d) : 0], x = null, k;
    for (k in p) if (!IN[k] && k[0] !== '_' && (p[k] !== 0 || k === 'ag') && p[k] != null && KEY.indexOf(k) < 0) (x = x || {})[k] = p[k]; if (p.life !== F.lifeOf(p.g)) (x = x || {}).life = p.life; if (p.lk || p.ag != null) (x = x || {}).look = p.look; if (!p.gn) (x = x || {}).ng = 1; if (x) a.push(x); return a;
  });
};
F.unpack = function (W) {
  var O = W.folk; if (!O || !O.pp) return; O.p = O.pp.map(function (a) {
    var p = {}; KEY.forEach(function (k, i) { p[k] = a[i]; }); p.gn = [p.g0, p.g1]; delete p.g0; delete p.g1; p.e /= 100; if (p.jb < 0) delete p.jb; if (p.sk) p.sk = p.sk.split('').map(function (c) { return (c.charCodeAt(0) - 48) / 60; }); else delete p.sk; if (!p.d) delete p.d; if (!p.kn) delete p.kn; p.life = F.lifeOf(p.g); p.q = 0;
    if (a[18]) for (var k in a[18]) p[k] = a[18][k]; if (p.ng) { delete p.gn; delete p.ng; } if (!p.look) p.look = G.look(p.gn, p.f, p.id); return p;
  }); delete O.pp; if (!O.elders) (W.agents || []).forEach(function (a, i) { var p = O.p.filter(function (q) { return q.id === a.pid; })[0]; if (p) { p.ag = i; delete p.d; delete p.why; if (a.look) p.look = a.look; } }); // whatever a save says, the first two are alive
};
var ser0 = K.serialize; K.serialize = function (W) { var O = W.folk; if (!O) return ser0(W); W.folk = Object.assign({}, O, { pp: F.pack(O) }); delete W.folk.p; try { return ser0(W); } finally { W.folk = O; } };

// ---- worlds from before everybody was real. Every village, every name and all of the past stay. The crowds that were only a number
// become people: as many as the place can feed. Nobody has died of it, and nobody is counted as dead
F.NEED0 = [0, 530, 5000, 14500, 31000, 52000, 84000, 122000, 172000, 230000, 380000, 640000];
F.convert = function (W) {
  var O = W.folk, was; if (!O || O.v >= 58) return; was = F.total(W); O.v = 58; if (!O.pl.length) return; K.withSeed((W.seed || 1) + 58, function () {
    O.tr.forEach(function (T) { var a = F.NEED0[T.lv], b = F.NEED0[T.lv + 1], x = F.NEED[T.lv], y = F.NEED[T.lv + 1]; T.k = b ? x + (y - x) * K.clamp((T.k - a) / (b - a), 0, 0.98) : Math.max(x, T.k * x / a); });
    O.p.forEach(function (p) { p.lk = 1; p.e = 0.9; if (p.d) return; if (p.ag == null && p.g > 6) p.life = F.lifeOf(p.g); G.of(p); if (p.ag == null && F.age(W, p) > 12) p.sk = [0, 1, 2, 3, 4, 5].map(function () { return K.rf(0.4, 0.75); }); });
    O.sqY = -1; F.world(W); O.pl.forEach(function (q) {
      var P = F.at(W, q), T0 = F.tribe(W, q.tr), young = 0, n = Math.min(Math.floor(q.more || 0), Math.max(0, Math.round(F.cap(W, q) * (T0.lv < 9 ? 0.8 : 0.9)) - P.length)), pool = G.count(P.length > 3 ? P : O.p.filter(function (p) { return !p.d && p.tr === q.tr; }).concat(P)), T = F.tribe(W, q.tr), g = Math.max(7, Math.round(W.t / DAY / 27)), wait = null; q.more = 0;
      young = (T0.lv < 9 ? 0.4 : 0.28) * (P.length + n) - P.filter(function (p) { return F.age(W, p) < 15; }).length; // about as many children as such a village really has, or it would dwindle
      for (var i = 0; i < n; i++) { var ag = i < young ? 15 * K.rand() : 15 + 47 * Math.pow(K.rand(), 1.35), f = i % 2, p = F.person(W, { n: F.nameFor(W, T, f), f: f, b: W.t - DAY * ag, g: g, pl: q.id, tr: q.tr, gn: G.draw(pool) }); if (ag > 12) p.sk = [0, 1, 2, 3, 4, 5].map(function () { return K.rf(0.4, 0.75); }); if (ag > 20 && ag < 50) { if (wait && wait.f !== p.f && Math.abs(wait.b - p.b) < DAY * 14) { p.sp = wait.id; wait.sp = p.id; p.kn = wait.kn = 2; wait = null; } else wait = p; } }
      q.nn = F.at(W, q).length;
    }); O.p.forEach(function (p) { // they have had the usual illnesses already, and some of them are expecting
      if (p.d || p.ag != null) return; var ag = F.age(W, p); if (!p.im && ag > 4 && K.chance(0.9)) p.im = 1; if (!p.f || !p.sp || p.pg || ag < F.ADULT || ag > (p.life < 110 ? 40 : p.life * 0.5)) return; var hb = F.by(W, p.sp); if (hb && !hb.d && !hb.f && hb.pl === p.pl && K.chance(0.25)) { p.pg = W.t + DAY * K.rf(0.05, 0.75); p.pf = hb.id; p.nx = p.pg + DAY * 1.8; } else p.nx = Math.max(p.nx || 0, W.t + DAY * K.rf(0, 2.2));
    }); O.sail.forEach(function (s) { s.more = 0; });
  });
  F._ix = F._mx = null; var now = F.total(W); O.peak = now; O.born = Math.max(O.born, now + O.died - 2); O.m = [10, 50, 100, 500, 1000].filter(function (m) { return now >= m; }).pop() || 0; O.old57 = 1; if (was > now * 1.2) { W.told58 = [was, now]; }
};
})();
