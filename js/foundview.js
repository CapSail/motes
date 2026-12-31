(function () {
'use strict';
// The founders, seen: a statue in the square, and people who stop, bow, and say the old words for them.
var K = window.K, R = K.R, F = K.Folk, V = K.FolkView, L = K.Founders, B = R.brush, oval = B.oval, poly = B.poly, line = B.line, limb = B.limb, h2 = K.hash2, sh = R.shadeOf;
L.stone = function (st) { var a = st === 'mud' || st === 'hide' ? '#cfae7e' : st === 'thatch' || st === 'long' ? '#a7a39a' : '#98a09c'; return V.paint('fv_statue' + st, 34, 52, function (x) { // the two of them, hand in hand, on a block
  var d = sh(a, 0.72), l = sh(a, 1.2), k = sh(a, 0.48), i; poly(x, [[4, 51], [5, 45], [29, 45], [30, 51]], d); poly(x, [[6.6, 45.6], [7.2, 33], [26.8, 33], [27.4, 45.6]], a); line(x, 5.6, 33, 28.4, 33, 1.7, l); line(x, 5, 45.6, 29, 45.6, 1.3, l); poly(x, [[11, 36.6], [23, 36.6], [23, 42], [11, 42]], d); for (i = 0; i < 3; i++) line(x, 12.4, 37.8 + i * 1.5, 21.4 - (i % 2) * 2, 37.8 + i * 1.5, 0.45, k);
  var body = function (c, w, fem) { // plain robes, plain faces
    if (fem) poly(x, [[c - 2.2, 17], [c - 4, 26, c - 4.2, 32.4], [c + 4.2, 32.4], [c + 4, 26, c + 2.2, 17]], a); else { poly(x, [[c - 3, 16], [c - 3.2, 26.6], [c + 3.2, 26.6], [c + 3, 16]], a); line(x, c - 1.6, 26, c - 1.7, 32, 2.3, a); line(x, c + 1.6, 26, c + 1.7, 32, 2.3, d); line(x, c - 3, 22.4, c + 3, 22.4, 0.8, d); }
    for (var j = -1; j < 2; j++) line(x, c + j * 1.5, 19, c + j * (fem ? 2.3 : 1.7), fem ? 31.6 : 26, 0.35, d); oval(x, c, 11.4, 2.6, 3, a); if (fem) { poly(x, [[c - 2.6, 11.6], [c - 3.4, 7.4, c, 7.6], [c + 3.4, 7.4, c + 2.6, 11.6], [c + 3.4, 16, c + 2.4, 18.4], [c + 1.8, 13, c + 1.5, 10], [c, 9.4, c - 1.5, 10], [c - 1.8, 13, c - 2.4, 18.4], [c - 3.4, 16, c - 2.6, 11.6]], d); } else { poly(x, [[c - 2.7, 11], [c - 2.8, 7.6, c, 7.8], [c + 2.8, 7.6, c + 2.7, 11], [c, 9.4, c - 2.7, 11]], d); poly(x, [[c - 2.1, 12.4], [c, 13.2, c + 2.1, 12.4], [c + 1.4, 15.8, c, 16], [c - 1.4, 15.8, c - 2.1, 12.4]], d); }
    line(x, c - 1.45, 10.6, c - 0.55, 10.5, 0.35, d); line(x, c + 0.55, 10.5, c + 1.45, 10.6, 0.35, d); line(x, c - 1.3, 11.4, c - 0.6, 11.45, 0.3, d); line(x, c + 0.6, 11.45, c + 1.3, 11.4, 0.3, d); line(x, c, 11, c + 0.2, 12.2, 0.4, l); if (fem) line(x, c - 0.6, 13, c + 0.6, 13, 0.3, d); };
  body(12, 6); body(22, 6, 1); limb(x, [[14.8, 17.6], [15.8, 21], [17, 23.8]], 1.7, l); limb(x, [[19.6, 17.8], [18.6, 21], [17.2, 23.8]], 1.6, a); oval(x, 17.1, 24, 1.15, 1.05, l); limb(x, [[9.2, 17.6], [7.6, 21], [7.4, 24.6]], 1.7, a); line(x, 7.2, 8, 7.5, 32.4, 0.8, d); poly(x, [[6.3, 8.6], [7.2, 4.8], [8.1, 8.6]], l); limb(x, [[24.8, 17.8], [26.6, 21], [25.6, 23.6]], 1.6, d); poly(x, [[23.2, 23.4], [29, 23.4], [28, 26.8], [24.2, 26.8]], d); [24.4, 26, 27.6].forEach(function (p) { oval(x, p, 23, 1, 0.9, l); });
  for (i = 0; i < 5; i++) oval(x, 7 + i * 5, 50.4 - (i % 2) * 0.6, 1.1, 1, ['#d9607a', '#e8c14f', '#efe6d2'][i % 3]); }); }; // somebody always leaves flowers
var sprite0 = V.sprite; V.sprite = function (W, pl, b) { return b[2] === 'statue' ? L.stone(F.styleOf(W, pl)) : sprite0(W, pl, b); };

// ---- stop, bow, say it, walk on
var tick0 = V.tick; V.tick = function (W, tms) {
  tick0(W, tms); if (!L.known(W) || !(K.Main && K.Main.speed) || V.photo) return; var id, m; for (id in V.act) { m = V.act[id]; if (m.act && m.act.k === 'bow') m.act.q = Math.min(1, m.act.q + Math.min(0.06, 0.012 * Math.min(4, K.Main.speed))); }
  if (tms - (V.bowT || 0) < 300 && tms >= (V.bowT || 0)) return; V.bowT = tms; W.agents.forEach(function (a) { if (a.asleep || a.down || a.act && (a.act.k === 'sail' || a.act.lk === 'swim')) return; var n = 0; for (id in V.act) { m = V.act[id]; if (n > 1) return; if (m.inside || m.asleep || m.age < 4 || m.act && (m.act.k === 'bow' || m.act.k === 'guard') || W.t - (m.bowed || -1e9) < K.DAY * 0.7) continue; var dx = a.x - m.x, d = Math.hypot(dx, a.y - m.y); if (d > 3.4 || d < 0.7) continue;
    n++; m.bowed = W.t; m.path = null; m.then = null; m.wait = 26; m.act = { k: 'bow', q: 0 }; m.dir = dx < 0 ? -1 : 1; if (h2(m.p.id, Math.floor(W.t / K.DAY)) < 0.6 && !(a._hailT > tms)) { a._hailT = tms + 9000; var T = F.tribe(W, m.p.tr); m.say = { text: L.word(W, T, a) + '.', gloss: a.idn === 1 ? 'First Mother' : 'First Father', rt: Date.now() }; } } });
};
var rank0 = V.rank; V.rank = function (W, p) { return p.ag != null && L.known(W) ? K.cap(L.title(W.agents[p.ag])) : rank0(W, p); };

// ---- the memory page: how far this mind has come, and what it has watched change
L.page = function (W, a, mem) {
  var E = a.eps.filter(function (e) { return e.era; }).slice().reverse(), s = L.stage(a, W), y = Math.floor(L.years(W, a)), h = '<div class="mem core"><b>' + s[1] + '</b><br>' + s[2] + '<small>' + y.toLocaleString('en') + ' years old · ' + (E.length === 1 ? '1 change noticed' : E.length + ' changes noticed') + ' · holds up to ' + K.memCap(W, a) + ' memories</small></div>'; if (K.Deathless && W.folk && W.folk.pl.length) { var D = K.Deathless, kn = D.KNOW[Math.min(D.KNOW.length - 1, W.folk.wise || 0)]; h += '<div class="mem core"><b>What they know</b><br>Everything anybody alive has worked out' + (kn ? ', down to ' + kn[0] : '') + '.<small>' + D.line(W) + '</small></div>'; }
  if (E.length) h += '<h3>How the world has changed</h3>' + E.map(function (e) { return '<div class="mem core"><b>' + K.esc(K.cap(e.subj)) + '</b><br>' + K.esc(e.txt) + '<small>' + ago(W, e.t) + '</small></div>'; }).join(''); return h;
};
var ago = function (W, t) { var y = Math.floor((W.t - t) / K.DAY); return 'Day ' + K.dayOf(t).toLocaleString('en') + (y > 0 ? ' · ' + y.toLocaleString('en') + (y === 1 ? ' year ago' : ' years ago') : ' · this year'); };
})();
