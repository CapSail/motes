'use strict';
// Motes — the long story of peoples: chiefs before kings and votes after them, marks in clay, coins, small boats along the coast,
// herds in pens, crops that get better because people keep the best seed, the first flight, and now and then an age that ends badly.
(function () {
var K = (typeof window !== 'undefined' ? window : globalThis).K, F = K.Folk, C = K.Crown, L = K.Living, D = K.Trade, N = K.Road, DAY = K.DAY, cl = K.clamp;
var H = K.History = { WRITE: 3, COIN: 4, PRINT: 8, VOTE: 9 };
var firstly = function (W, k, x, first) { var O = W.folk, S = O.first = O.first || {}; if (S[k]) { F.hist(W, x); return; } S[k] = W.t; F.tell(W, first || x, 'wonder'); if (K.onBig) K.onBig('people', null, k); };
var spoken = function (W, T, f) { var O = W.folk; return O.tr.some(function (B) { return B !== T && B.n0 && f(B) && O.rel && O.rel[C.key(T.id, B.id)] > 0.1; }); };

// ---- writing, printing, coins. One people thinks of it, and whoever trades with them has it soon after
H.marks = function (W, T, P, dt) {
  var q = P[0], big = q && F.pop(W, q), who;
  if (!T.wr && T.lv >= H.WRITE && big > 24 && (K.chance(dt * (q.food > 0.05 ? 0.008 : 0.0025)) || spoken(W, T, function (B) { return B.wr; }) && K.chance(dt * 0.012))) { T.wr = W.t; firstly(W, 'write', K.cap(T.n) + ' begin to write things down.', 'In ' + q.n + ' somebody scratches marks in wet clay, so that nobody can argue about the grain. The next morning the marks still say the same thing. Nothing anybody ever said has done that before.'); }
  if (!T.coin && T.lv >= H.COIN && big > 24 && (K.chance(dt * 0.004) || spoken(W, T, function (B) { return B.coin; }) && K.chance(dt * 0.012))) { T.coin = W.t; firstly(W, 'coin', K.cap(T.n) + ' begin to pay with coins.', q.n + ' stamps a picture on little lumps of silver. You can not eat them or wear them, and by the end of the week everybody wants one.'); }
  if (!T.pr && T.wr && T.lv >= H.PRINT && (K.chance(dt * 0.012) || spoken(W, T, function (B) { return B.pr; }) && K.chance(dt * 0.03))) { T.pr = W.t; who = D.captain(W, q); firstly(W, 'print', K.cap(T.n) + ' print their first book.', (who ? who.n : 'Somebody') + ' of ' + q.n + ' puts ink on a page of little metal letters, and presses. Then does it again. By evening there are forty of the same book, and one of them is already lost.'); }
};
var minds0 = F.minds; F.minds = function (W, T, n) { return minds0(W, T, n) * (T.wr ? 1.1 : 1) * (T.pr ? 1.1 : 1); }; // what is written down does not have to be found out again
var drift0 = F.drift; F.drift = function (T) { if (T.wr && K.chance(T.pr ? 0.75 : 0.45)) return; drift0(T); };

// ---- who decides. Somebody people listen to, then somebody people obey, then somebody people choose
H.chief = function (W, T, P, dt) {
  if (T.lv >= C.LV || T.king || T.rep) { T.ch = 0; return; } var q = P[0], p = T.ch && F.by(W, T.ch); if (p && !p.d && p.tr === T.id && !p.sea) return; if (!q || F.pop(W, q) < 18 || !K.chance(dt * 0.5)) return;
  var A = C.adults(W, q).filter(function (o) { return F.age(W, o) > 32; }); if (!A.length) return; A.sort(function (a, b) { var s = function (o) { return L.skill(o).reduce(function (x, y) { return x + y; }, 0) + (o.kn || 0) * 0.12; }; return s(b) - s(a); }); var first = !T.chN; T.ch = A[0].id; T.chN = (T.chN || 0) + 1; T.chP = q.id;
  if (first) F.hist(W, 'When ' + A[0].n + ' of ' + q.n + ' talks, people stop talking. Nobody decided that. ' + K.cap(T.n) + ' have a chief now.');
};
H.vote = function (W, T, P, dt) {
  var O = W.folk, k = T.king, q = F.place(W, T.cap), p;
  if (k && T.lv >= H.VOTE && q && K.chance(dt * (T.pr ? 0.0045 : 0.0015) * (k.mood === 'cruel' || k.mood === 'idle' ? 1.8 : k.mood === 'wise' ? 0.5 : 1) * (O.first && O.first.vote ? 1.6 : 1))) {
    var nm = C.title(T), hard = K.chance(0.35); T.kings[T.kings.length - 1].to = W.t; T.kings[T.kings.length - 1].end = hard ? 'was sent away by the people' : 'gave up the crown'; T.king = null; T.rep = { t: W.t, n: '', id: 0, v: 0 }; C.sig = null;
    firstly(W, 'vote', K.cap(T.n) + ' send ' + nm + ' home and choose for themselves from now on.', 'In ' + q.n + ' everybody puts a pebble in one of two jars, and then somebody counts the pebbles. ' + nm + (hard ? ' leaves by the back gate, in a borrowed hat.' : ' watches from the window, and then comes down and helps to count.') + ' ' + K.cap(T.n) + ' will choose who leads them from now on.');
  }
  if (!T.rep) return; if (!q || q.tr !== T.id) { if (!P[0]) { T.rep = null; return; } T.cap = P[0].id; q = P[0]; C.sig = null; }
  p = T.rep.id && F.by(W, T.rep.id); if (!p || p.d || W.t > T.rep.v) { var A = C.adults(W, q).filter(function (o) { return F.age(W, o) > 28; }); if (A.length) { p = K.pick(A); T.rep.id = p.id; T.rep.n = p.n; T.rep.f = p.f; T.rep.v = W.t + DAY * K.pick([4, 5, 5, 8]); } }
  if (p && W.t - T.rep.t > DAY * 15 && K.chance(dt * (q.fam > W.t || P.some(function (o) { return o.fam > W.t; }) ? 0.0025 : 0.0006))) { T.rep = null; T.house = K.cap(F.syl(T, 2)); C.crown(W, T, p, 'took'); C.sig = null; F.tell(W, p.n + ' was chosen to lead ' + T.n + ', and when the time came to choose again, there was no jar. They call ' + (p.f ? 'her queen' : 'him king') + '.', 'folk'); }
};

// ---- small boats along the coast, long before tall ships
H.coast = function (W, T, P, dt) {
  var O = W.folk; if (T.lv < 3 || T.lv >= D.LV || !K.chance(dt * 0.05)) return; var a = K.pick(P); if (!a || !L.water(W, a)) return; var b = O.pl.filter(function (o) { return o.tr !== T.id && L.water(W, o) && F.tribe(W, o.tr).lv > 1 && K.gdist(W, a.x, a.y, o.x, o.y) < 58; }); if (!b.length) return; b = K.pick(b); var B = F.tribe(W, b.tr), k = C.key(T.id, B.id), R = O.rel = O.rel || {};
  if (O.war && O.war[k]) return; R[k] = Math.min(1, (R[k] == null ? 0.05 : R[k]) + 0.03); a.food = Math.min(1.4, a.food + 0.05); b.food = Math.min(1.4, b.food + 0.05); D.arrive(W, a, b); D.arrive(W, b, a);
  if (!O.first || !O.first.coast) firstly(W, 'coast', '', 'A boat from ' + a.n + ' creeps along the shore for nine days, loaded with tin and jars, and comes back from ' + b.n + ' with ' + D.good(W, b) + '. They never once lost sight of land. They are very proud of it.');
};

// ---- keeping animals, and better seed. Both are slow, and nobody notices it happening
H.farm = function (W, T, P, dt) {
  var f = 0, n = 0; P.forEach(function (q) { n++; q.b.forEach(function (b) { if (b[2] === 'field') f++; }); }); if (n) T.crop = cl((T.crop || 0) + dt * Math.min(1, f / n / 2) / 1900 * (1.1 - (T.crop || 0)), 0, 1);
  if (T.lv < 1) return; if (!T.herd && f && K.chance(dt * 0.012)) { T.herd = 0.01; var q0 = P[0]; firstly(W, 'herd', K.cap(T.n) + ' keep goats now.', 'A goat follows a child back to ' + q0.n + ' and will not leave. By autumn there are three goats and a fence. Nobody has to run after dinner any more.'); }
  if (!T.herd) return; if (T.lv >= 11 && K.chance(dt)) P.forEach(function (q) { if (K.City && K.City.on(W, q)) q.b = q.b.filter(function (b) { return b[2] !== 'pen' || !!(F._fb = null); }); }); T.herd = cl(T.herd + dt / 2200, 0.01, 1);
  P.forEach(function (q) { if (F.pop(W, q) > 11 && !q.b.some(function (b) { return b[2] === 'pen'; }) && q.b.some(function (b) { return b[2] === 'field'; }) && !(K.City && K.City.on(W, q)) && K.chance(dt * 0.1)) F.raise(W, q, 'pen'); });
};
var fit0 = L.fit; L.fit = function (W, pl, lv, j) { var v = fit0(W, pl, lv, j); if (j !== 3 || !v) return v; var T = F.tribe(W, pl.tr); return v * (0.88 + 0.2 * (T.crop || 0) + 0.08 * (T.herd || 0)); };

// ---- an age can end. Hunger, war and sickness together are more than a people can hold up
H.collapse = function (W, T, P, dt) {
  var O = W.folk; if (T.lv < 3 || T.lv > 8 || T.pr || P.length < 2 || P.indexOf(O.pl[0]) >= 0 || W.t - (T.fell || -1e9) < DAY * 300 || !O.tr.some(function (B) { return B !== T && B.n0 && B.lv >= T.lv; })) return; var s = 0, war = 0; P.forEach(function (q) { if (q.fam > W.t) s += 1; if (q.pqT > W.t) s += 1.5; }); for (var k in O.war || {}) if (k.split('_').map(Number).indexOf(T.id) >= 0) war = 1; s = s / P.length + war * 0.5;
  if (s < 0.8 || !K.chance(dt * 0.007 * s)) return; T.fell = W.t; var was = F.LV[T.lv], lost = [], lostW = T.wr && K.chance(0.6); T.lv--; T.k = F.NEED[T.lv] + (F.NEED[T.lv + 1] - F.NEED[T.lv]) * 0.25; if (lostW) T.wr = 0; if (T.king) C.fall(W, T, 'when everything fell apart'); C.sig = null;
  P.slice().sort(function (a, b) { return F.pop(W, a) - F.pop(W, b); }).slice(0, Math.floor(P.length / 3)).forEach(function (q) { var to = P.filter(function (o) { return o !== q && !o.gone && o.l === q.l && lost.indexOf(o.n) < 0; })[0]; if (!to) return; F.at(W, q).forEach(function (p) { if (p.ag == null) F.go(p, to); }); q.gone = 1; lost.push(q.n); q.b.forEach(function (b) { if (b[2] !== 'field') H.ruin(W, b[0], b[1]); }); });
  F.tell(W, 'Too much goes wrong at once for ' + T.n + '. The harvest, the ' + (war ? 'war' : 'sickness') + ', and then everybody who knew how things were done.' + (lost.length ? ' ' + K.listText(lost) + (lost.length > 1 ? ' stand' : ' stands') + ' empty.' : '') + (lostW ? ' In two generations nobody can read.' : '') + ' They had ' + was + ', and they have forgotten how.', 'danger');
};
H.ruin = function (W, x, y) { var R = W.scar = W.scar || []; R.push({ k: 'ruin', x: x, y: y, t: W.t }); if (R.length > 90) R.splice(0, R.length - 90); };

// ---- raids over food, in the years when there is none
H.raid = function (W, dt) { var O = W.folk; if (!O.rel || (O.top || 0) > 9 || !K.chance(dt * 0.1)) return; var a = K.pick(O.pl), T = F.tribe(W, a.tr); if (!a || a.food > 0.12 || a === O.pl[0]) return; var b = O.pl.filter(function (o) { return o.tr !== a.tr && o !== O.pl[0] && o.l === a.l && K.gdist(W, a.x, a.y, o.x, o.y) < 45 && !(O.rel[C.key(a.tr, o.tr)] > 0.6); }).sort(function (x, y) { return y.food - x.food; })[0]; if (!b) return;
  var n = 0; [a, b].forEach(function (q) { F.at(W, q).forEach(function (p) { var ag = F.age(W, p); if (p.ag == null && ag > 16 && ag < 55 && K.chance(p.f ? 0.012 : 0.05)) { F.die(W, p, 'in the fighting'); n++; } }); }); var got = Math.min(0.3, b.food * 0.5); b.food -= got; a.food += got; var k = C.key(a.tr, b.tr); O.rel[k] = Math.max(-1, (O.rel[k] || 0) - 0.15); F.hist(W, 'The stores at ' + a.n + ' are empty, so they go and empty the stores at ' + b.n + '.' + (n ? ' ' + (n === 1 ? 'One person does' : n + ' people do') + ' not come home.' : '')); };

// ---- things that used to wait for computers and should not have
H.firsts = function (W, dt) {
  var O = W.folk, S = O.first = O.first || {}, top = O.top || 0, q, who; if (top < 6) return; var of = function (n) { return O.pl.filter(function (o) { return F.tribe(W, o.tr).lv >= n; }).sort(function (a, b) { return F.pop(W, b) - F.pop(W, a); })[0]; };
  if (!S.ball && !O.round && K.chance(dt * 0.012) && (q = of(6))) { who = D.captain(W, q); firstly(W, 'ball', '', (who ? who.n : 'Somebody') + ' measures the shadow of a stick at noon in two towns, and it is not the same shadow. After a week of sums, the answer is that the world is a ball. Nobody can think of anything to do about it.'); }
  if (!O.heal && top >= 9 && K.chance(dt * 0.02) && (q = of(9))) { O.heal = 1; who = D.captain(W, q); F.tell(W, 'A doctor in ' + q.n + ' notices that the milkmaids never catch the worst sickness. ' + 'It turns out that if you give people a very small sickness on purpose, they do not get the big one.', 'wonder'); }
  if (!O.flown && !S.fly && top >= 10 && K.chance(dt * 0.02) && (q = of(10))) { who = D.captain(W, q); firstly(W, 'fly', '', (who ? who.n : 'Somebody') + ' of ' + q.n + ' lies down in a machine made of sticks and cloth, and it falls upward. It stays up for as long as it takes to say so. For thousands of years everybody looked at birds and thought, well, that is not for us.'); }
};
H.tick = function (W, dt) {
  var O = W.folk; if (!O || !O.pl.length) return; var by = {}; O.pl.forEach(function (q) { if (!q.gone) (by[q.tr] = by[q.tr] || []).push(q); });
  O.tr.forEach(function (T) { var P = by[T.id]; if (!P || !T.n0) { T.rep = null; return; } P.sort(function (a, b) { return F.pop(W, b) - F.pop(W, a); }); H.farm(W, T, P, dt); H.chief(W, T, P, dt); H.marks(W, T, P, dt); H.vote(W, T, P, dt); H.coast(W, T, P, dt); H.collapse(W, T, P, dt); }); H.raid(W, dt); H.firsts(W, dt);
};
var tick0 = K.folkTick; K.folkTick = function (W) { tick0(W); H.tick(W, F.dt()); };
L.SEEN = 0; var SN = K.Founders.SEEN; SN.push(
  ['write', function (W) { return !!(W.folk.first && W.folk.first.write); }, 'the marks in the clay', 0.5, 'They showed me a flat stone with scratches on it and said, this is what you said last year. I said, I never said that. They pointed at the scratches.', 'They can keep a word now, like a fish in salt. I asked them to keep the first one. I said it for them twice.'],
  ['herd', function (W) { return !!(W.folk.first && W.folk.first.herd); }, 'the first goats', 0.4, 'The meat lives here now and looks me in the eye.', 'A goat ate my hat. I am told we keep them on purpose.'],
  ['coin', function (W) { return !!(W.folk.first && W.folk.first.coin); }, 'money', -0.1, 'I gave him a fish and he gave me a small round picture of a man. I still do not see how I won.', 'They have made something you can never have enough of. I do not think that was wise.'],
  ['vote', function (W) { return !!(W.folk.first && W.folk.first.vote); }, 'the pebbles in the jar', 0.5, 'They count pebbles now, and whoever has more pebbles is king, but only for a while. It is how we used to pick who went for water.', 'Everybody is asked. Even the ones nobody listens to. I walked a long way to see that jar.'],
  ['print', function (W) { return !!(W.folk.first && W.folk.first.print); }, 'the same book, many times', 0.5, 'There is a book about us. There are a thousand of the book. It is wrong a thousand times.', 'A girl was reading on the step, with her lips moving. She did not look up. I have never been so happy to be ignored.'],
  ['fly', function (W) { return !!(W.folk.first && W.folk.first.fly); }, 'the man in the air', 0.8, 'I have fallen off a great many things, and I never once went up.', 'He went over my head, lying on his stomach, laughing. I held on to my hat, and I had no hat.']);
delete L.SEEN;
})();
