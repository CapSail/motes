// Motes — seeing the long story: goats behind a fence, fields that get heavier, broken walls where a town was, and who leads whom.
(function () {
'use strict';
var K = window.K, R = K.R, F = K.Folk, C = K.Crown, H = K.History, V = K.FolkView, B = R.brush, line = B.line, oval = B.oval, poly = B.poly, h2 = K.hash2, esc = function (s) { return K.esc(String(s)); };
var fence = function (x, y, a, b) { for (var i = a; i <= b + 0.1; i += (b - a) / 5) { line(x, i, y + 0.8, i, y - 4.6, 1.1, '#5a3f28'); line(x, i - 0.2, y - 4.4, i - 0.2, y - 0.6, 0.35, '#a07a50'); } [-1.4, -3.4].forEach(function (d) { line(x, a - 0.8, y + d, b + 0.8, y + d + 0.2, 0.8, '#7d5a3a'); line(x, a - 0.8, y + d - 0.3, b + 0.8, y + d - 0.1, 0.25, '#b08c5e'); }); };
var sprite0 = V.sprite; V.sprite = function (W, pl, b) {
  if (b[2] !== 'pen') return sprite0(W, pl, b); var T = F.tribe(W, pl.tr), hs = Math.floor(K.clamp(T.herd || 0, 0, 0.99) * 3), v = h2(b[0], b[1]) > 0.5 ? 1 : 0;
  return V.paint('fv_pen' + hs + v, 40, 30, function (x) { // each generation of goats is a little rounder and a little less wild
    poly(x, [[3, 12], [20, 10, 37, 12], [38, 28], [20, 29.6, 2, 28]], '#7d6a48'); for (var i = 0; i < 26; i++) line(x, 4 + h2(i, 2) * 31, 13 + h2(i, 7) * 14, 5 + h2(i, 2) * 31, 12.4 + h2(i, 7) * 14, 0.4, i % 3 ? '#94804f' : '#66553a'); fence(x, 13, 3.4, 36.6);
    var z = 0.62 + hs * 0.09; [[11, 20.5, 1], [28, 19, -1], [20, 26, v ? 1 : -1]].forEach(function (g, i) { var im = R.critter('goat', 0.15 + i * 0.3, false, 0, 0, 0, g[2]), w = im.width / R.FINE * z, h = im.height / R.FINE * z; oval(x, g[0], g[1], w * 0.26, 1.1, 'rgba(20,14,8,.28)'); x.save(); x.translate(g[0], g[1] + 1); x.scale(g[2], 1); x.drawImage(im, -w / 2, -h + 1.4, w, h); x.restore(); }); fence(x, 28.4, 2.4, 37.6); });
};
V.ruin = function (c, X, Y, s, age) { // stubs of wall, going back into the grass
  c.save(); c.globalAlpha = K.clamp((260 - age) / 60, 0, 1); for (var i = 0; i < 9; i++) { var u = (h2(s.x + i, s.y) - 0.5) * 24, v = (h2(s.y + i, s.x + 3) - 0.5) * 9, w = 3 + Math.floor(h2(i, s.x + s.y) * 4), hh = 2 + Math.floor(h2(i + 9, s.x) * 6 * K.clamp(1.2 - age / 260, 0.3, 1)); c.fillStyle = ['#8d877b', '#77715f', '#9b9587'][i % 3]; c.fillRect(Math.round(X + u), Math.round(Y + v - hh), w, hh); c.fillStyle = 'rgba(255,250,230,.3)'; c.fillRect(Math.round(X + u), Math.round(Y + v - hh), w, 1); c.fillStyle = '#5f7a3e'; c.fillRect(Math.round(X + u) - 1, Math.round(Y + v) - 1, w + 2, 2); } c.restore();
};

// ---- in words
var line0 = V.crownLine; V.crownLine = function (W, T) { if (T.king) return line0(W, T); if (T.rep) return ' · ' + (T.rep.n ? esc(T.rep.n) + ', chosen' : 'a republic'); var p = T.ch && F.by(W, T.ch); return p && !p.d && !(T.lv >= C.LV) ? ' · Chief ' + esc(p.n) : ''; };
var royal0 = V.royal; V.royal = function (W, T) {
  var h = '', p, tag = function (o) { return '<p><button class="who" data-w="' + o.id + '">' + esc(o.n) + '</button></p>'; };
  if (T.rep) { p = T.rep.id && F.by(W, T.rep.id); var y = Math.floor((W.t - T.rep.t) / K.DAY); h += '<h3>They choose for themselves</h3><p>' + esc(K.cap(T.n)) + ' have had no king ' + (y < 1 ? 'since this year' : 'for ' + y + (y === 1 ? ' year' : ' years')) + '.' + (p && !p.d ? ' ' + esc(p.n) + ' leads them now, until they choose again.' : '') + '</p>' + (p && !p.d ? tag(p) : ''); }
  else if (!T.king && T.ch && T.lv < C.LV) { p = F.by(W, T.ch); if (p && !p.d) h += '<h3>Their chief</h3><p>Nobody has to do what ' + esc(p.n) + ' says. Mostly they do.</p>' + tag(p); }
  var kn = []; if (T.wr) kn.push('they write'); if (T.pr) kn.push('they print books'); if (T.coin) kn.push('they pay with coins'); if (T.herd > 0) kn.push(T.herd > 0.5 ? 'their goats have never been wild' : 'they keep goats'); if (T.crop > 0.35) kn.push(T.crop > 0.75 ? 'their grain is three times the size of the wild kind' : 'their grain is bigger than the wild kind'); if (T.fell && W.t - T.fell < K.DAY * 600) kn.push('they lost nearly everything once, ' + Math.max(1, Math.round((W.t - T.fell) / K.DAY)) + ' years ago');
  if (kn.length) h += '<h3>What they have</h3><p>' + K.cap(esc(K.listText(kn))) + '.</p>'; return h + royal0(W, T);
};
var rank0 = V.rank; V.rank = function (W, p) { var r = rank0(W, p); if (r || p.d) return r; var T = F.tribe(W, p.tr); return T.rep && T.rep.id === p.id ? 'Chosen to lead ' + esc(T.n) : !T.king && T.lv < C.LV && T.ch === p.id ? 'Chief of ' + esc(T.n) : ''; };
})();
