// Motes — how the late game and the far lands look, and what the menus say about them.
(function () {
'use strict';
var K = window.K, R = K.R || window.R, p = R.p, blob = R.blob;

// ---- the rare things, one shape per kind of thing, in their own colours
var shade = function (h, k) { var n = parseInt(h.slice(1), 16), f = function (v) { return Math.max(0, Math.min(255, Math.round(v * k))); }; return 'rgb(' + f(n >> 16) + ',' + f(n >> 8 & 255) + ',' + f(n & 255) + ')'; };
var SH = {
  rocks: [34, 28, function (c, a, b) { [[8, 18, 7], [24, 19, 7], [16, 13, 9]].forEach(function (q) { blob(c, q[0], q[1] + 1, q[2], shade(a, 0.55)); blob(c, q[0], q[1], q[2] - 1, a); blob(c, q[0] - 2, q[1] - 2, Math.max(1, q[2] - 4), shade(a, 1.18)); }); for (var i = 0; i < 5; i++) p(c, 6 + i * 5, 9 + (i * 7) % 11, 5, 2, b); p(c, 10, 6, 7, 1, shade(b, 1.1)); }],
  tree: [34, 44, function (c, a, b) { p(c, 15, 24, 5, 19, '#4a3420'); p(c, 15, 24, 2, 19, '#6e5032'); p(c, 12, 41, 11, 2, '#3a2818'); [[10, 19, 8], [24, 19, 8], [17, 11, 10]].forEach(function (q) { blob(c, q[0], q[1] + 1, q[2], shade(a, 0.6)); blob(c, q[0], q[1] - 1, q[2] - 1, a); blob(c, q[0] - 2, q[1] - 4, q[2] - 5, shade(a, 1.2)); }); for (var i = 0; i < 9; i++) { var u = [[7, 17], [11, 12], [15, 6], [20, 9], [25, 16], [21, 20], [14, 18], [9, 22], [18, 14]][i]; p(c, u[0], u[1], 2, 3, b); }; }],
  bush: [26, 20, function (c, a, b) { [[7, 13, 6], [18, 13, 6], [13, 9, 7]].forEach(function (q) { blob(c, q[0], q[1], q[2], shade(a, 0.6)); blob(c, q[0], q[1] - 1, q[2] - 1, a); blob(c, q[0] - 1, q[1] - 3, Math.max(1, q[2] - 4), shade(a, 1.22)); }); for (var i = 0; i < 9; i++) { var u = [[4, 12], [8, 8], [12, 5], [17, 7], [21, 12], [15, 12], [9, 14], [19, 15], [13, 9]][i]; p(c, u[0], u[1], 2, 2, b); }; }],
  flowers: [32, 22, function (c, a, b) { for (var i = 0; i < 15; i++) { var x = 2 + i * 2, h = 8 + (i * 7) % 7, y = 20 - (i * 3) % 4; p(c, x, y - h + 4, 1, h - 3, b); p(c, x - (i % 2), y - h - 2, 2, 6, i % 3 ? a : shade(a, 1.25)); } }],
  reeds: [28, 34, function (c, a, b) { for (var i = 0; i < 10; i++) { var x = 2 + i * 2.5 | 0, h = 22 + (i * 5) % 9; p(c, x, 33 - h, 2, h, i % 2 ? a : shade(a, 0.75)); for (var y = 0; y < h; y += 6) p(c, x, 33 - h + y, 2, 1, b); p(c, x + (i % 2 ? 2 : -3), 35 - h, 3, 1, shade(a, 1.2)); } }],
  shell: [34, 20, function (c, a, b) { [[2, 7, 14], [17, 3, 16]].forEach(function (q) { var x = q[0], y = q[1], L = q[2]; for (var i = 0; i < L; i++) { var h = Math.round(1 + Math.sin(Math.min(1, i / L * 1.15) * 2.2) * 5); p(c, x + i, y + 6 - h, 1, h * 2, i % 4 === 3 ? shade(a, 0.72) : a); p(c, x + i, y + 6 - h, 1, 1, shade(a, 1.15)); p(c, x + i, y + 5 + h, 1, 1, shade(a, 0.55)); } p(c, x + (L >> 1), y + 6, (L >> 1) - 1, 3, b); p(c, x + (L >> 1) + 1, y + 7, (L >> 1) - 3, 1, shade(b, 0.7)); }); }],
  pine: [30, 48, function (c, a, b) { p(c, 13, 38, 4, 9, '#4a3420'); p(c, 13, 38, 1, 9, '#6e5032'); for (var y = 0; y < 38; y++) { var w = 1 + Math.round((y % 10) * 0.55 + y * 0.24); p(c, 15 - w, 2 + y, w * 2, 1, y % 10 > 7 ? shade(a, 0.6) : a); p(c, 15 - w, 2 + y, Math.max(1, w >> 1), 1, y % 10 > 7 ? shade(a, 0.8) : shade(a, 1.25)); } [[17, 38], [20, 28], [10, 24], [16, 16]].forEach(function (q) { p(c, q[0], q[1] - 4, 1, 3, b); }); }],
  nest: [30, 18, function (c, a, b) { blob(c, 9, 12, 5, shade(a, 0.7)); blob(c, 21, 11, 6, shade(a, 0.7)); blob(c, 9, 11, 4, a); blob(c, 21, 10, 5, a); blob(c, 9, 10, 3, b); blob(c, 21, 9, 3, b); p(c, 8, 8, 2, 2, '#cfe0d0'); p(c, 20, 7, 2, 2, '#cfe0d0'); p(c, 23, 8, 2, 2, '#cfe0d0'); }],
  wool: [44, 30, function (c, a, b) { [[14, 9, 6, -1], [29, 18, 7, 1]].forEach(function (q) { var x = q[0], y = q[1], r = q[2], f = q[3]; [-4, -1, 2, 4].forEach(function (d) { p(c, x + d, y + r - 2, 1, 5, b); }); blob(c, x, y, r, shade(a, 0.74)); blob(c, x, y - 1, r - 1, a); [[-3, -3], [1, -4], [3, 0], [-1, 1]].forEach(function (d) { p(c, x + d[0], y + d[1], 2, 1, '#ffffff'); p(c, x + d[0], y + d[1] + 1, 2, 1, shade(a, 0.86)); }); var hx = f > 0 ? x + r : x - r - 4; p(c, hx, y - 3, 5, 6, b); p(c, f > 0 ? hx - 1 : hx + 4, y - 4, 2, 2, shade(b, 0.7)); p(c, f > 0 ? hx + 3 : hx + 1, y - 1, 1, 1, '#ffffff'); }); }]
};
var obj0 = R.objSprite; R.objSprite = function (o, s, x, y) {
  if (o.k.indexOf('rich_') !== 0) return obj0.apply(this, arguments); var d = K.RICH[o.k.slice(5)]; if (!d) return null; var sh = SH[d.look[0]] || SH.rocks;
  return R.sprite(o.k, function (c) { sh[2](c, d.look[1], d.look[2]); }, sh[0], sh[1]);
};
var str0 = R.structSprite; R.structSprite = function (s) {
  if (s.type !== 'tent') return str0.apply(this, arguments);
  return R.sprite('tent', function (c) { for (var y = 0; y < 16; y++) { var w = 1 + Math.round(y * 0.72); p(c, 13 - w, 3 + y, w * 2 + 1, 1, y % 5 === 4 ? '#9a6232' : '#c98a4a'); p(c, 13 - w, 3 + y, Math.max(1, w - 3), 1, y % 5 === 4 ? '#b4783e' : '#e0a864'); } for (y = 0; y < 10; y++) { w = Math.round(y * 0.42); p(c, 13 - w, 9 + y, w * 2 + 1, 1, '#2a1a10'); } p(c, 12, 0, 1, 4, '#6b4426'); p(c, 14, 0, 1, 4, '#8a5f38'); p(c, 0, 18, 3, 1, '#6b4426'); p(c, 24, 18, 3, 1, '#6b4426'); }, 27, 20);
};
R.ROOFS.tent = 1;
var work0 = R.workSprite; R.workSprite = function (s) {
  var f = s.done ? 1 : K.workFrac(s), q = Math.floor(f * 12);
  if (s.w === 'hall') return R.sprite('whall' + q, function (c) {
    var h = Math.round(3 + 13 * Math.min(1, f * 1.6)), top = 38 - h; c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(2, 37, 54, 3);
    for (var y = 0; y < h; y++) p(c, 5, 37 - y, 48, 1, y % 4 === 3 ? '#5e3a1e' : y % 4 ? '#a0683c' : '#8a5630'); for (var x = 5; x < 54; x += 8) p(c, x, top, 2, h, '#6b4426');
    if (h > 11) { p(c, 25, 27, 9, 11, '#5e3a1e'); p(c, 26, 28, 7, 10, '#1c120a'); [12, 41].forEach(function (wx) { p(c, wx, 27, 6, 5, '#5e3a1e'); p(c, wx + 1, 28, 4, 3, '#ffd98a'); }); }
    if (f > 0.62) { var rf = Math.round((f - 0.62) / 0.38 * 15); for (y = 0; y < rf; y++) { var hw = 28 - Math.round(y * 0.9); p(c, 29 - hw, 24 - y, hw * 2, 1, y % 4 === 1 ? '#96702e' : y % 2 ? '#c49a4c' : '#b68a3e'); } if (f >= 1) { p(c, 14, 8, 30, 2, '#8a6428'); p(c, 12, 5, 2, 5, '#6b4426'); p(c, 44, 5, 2, 5, '#6b4426'); } }
  }, 58, 41);
  if (s.w === 'dial') return R.sprite('wdial' + q, function (c) {
    c.fillStyle = 'rgba(0,0,0,.14)'; c.beginPath(); c.ellipse(24, 26, 22, 11, 0, 0, 7); c.fill(); for (var i = 0; i < 12; i++) { var an = i / 12 * 6.283, x = 24 + Math.cos(an) * 20, y = 26 + Math.sin(an) * 9; if (i < q) { p(c, Math.round(x) - 2, Math.round(y) - 3, 4, 5, '#4a4844'); p(c, Math.round(x) - 1, Math.round(y) - 3, 3, 4, i % 3 ? '#a09c90' : '#e0b85a'); } else p(c, Math.round(x), Math.round(y), 1, 1, '#7a6a4a'); }
    var h = Math.round(4 + f * 18); p(c, 22, 28 - h, 5, h, '#6f6b62'); p(c, 22, 28 - h, 2, h, '#b8b4a8'); if (f >= 1) { p(c, 21, 5, 7, 2, '#e0b85a'); c.fillStyle = 'rgba(20,20,40,.3)'; c.beginPath(); c.moveTo(26, 28); c.lineTo(41, 30); c.lineTo(26, 31); c.fill(); }
  }, 48, 40);
  if (s.w === 'stair') { var turns = (s.lvl || 0) + (s.done && s.paid !== s.done ? 1 : s.done ? 0 : f), n = Math.min(12, turns), H = Math.round(10 + n * 9); return R.sprite('wstair' + Math.round(n * 6), function (c) { // a tower with a stair winding round it, taller every time
    var base = H + 9; c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(20, base, 18, 5, 0, 0, 7); c.fill();
    for (var y = 0; y < H; y++) { var w = Math.round(13 - y / H * 6 - (n < 1 ? 1 : 0)), yy = base - y; p(c, 20 - w, yy, w * 2, 1, y % 5 === 0 ? '#5f5b52' : '#9a968a'); p(c, 20 - w, yy, 3, 1, '#c4c0b2'); p(c, 20 + w - 4, yy, 4, 1, '#75716a'); var u = (y % 9) / 9, front = ((y / 9) | 0) % 2 === 0; p(c, Math.round(20 - w - 1 + (front ? u : 1 - u) * w * 2), yy - 1, 5, 2, front ? '#e8d8a8' : '#b8a878'); }
    if (n >= 1) { p(c, 15, base - H - 3, 10, 3, '#c4c0b2'); p(c, 19, base - H - 8, 2, 5, '#6b4426'); p(c, 21, base - H - 8, 5, 3, '#e8607e'); }
  }, 40, H + 15); }
  return work0.apply(this, arguments);
};
Object.keys(SH).length; R.GLOW.rich_window = 0.6;

// ---- the ones with teeth
var beast = function (body, dark, L, Ht, ear) { return function (c, x, y, a, t, mv) { var f = a.tx < a.x ? -1 : 1, l = mv ? Math.round(Math.sin(t / 80 + a.id)) : 0; c.fillStyle = 'rgba(0,0,0,.24)'; c.fillRect(x - L, y, L * 2, 1); c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(f, 1); [[-L + 1, l], [-L + 3, -l], [L - 4, l], [L - 2, -l]].forEach(function (q) { p(c, q[0] + q[1], -4, 2, 4, dark); }); p(c, -L, -4 - Ht, L * 2 - 1, Ht, body); p(c, -L, -4 - Ht, L * 2 - 1, 1, shade(body, 1.3)); p(c, L - 3, -7 - Ht, 5, 5, body); p(c, L + 1, -5 - Ht, 3, 2, dark); p(c, L - 3, -8 - Ht, 1, 1 + ear, dark); p(c, L, -8 - Ht, 1, 1 + ear, dark); p(c, L, -6 - Ht, 1, 1, '#ffe14a'); if (ear !== 0) p(c, -L - 3, -3 - Ht, 4, 2, body); c.restore(); }; };
R.BEAST.wolf = beast('#6f7480', '#3c4048', 6, 4, 1); R.BEAST.bear = beast('#5a3a24', '#34200f', 8, 7, 0); R.BEAST.cat = beast('#c9892e', '#4a2c10', 7, 4, 1);

// ---- up in the air
R.balloon = function (c, x, y, t) {
  var s = Math.sin(t / 900) * 1.5; c.strokeStyle = '#6b4426'; c.lineWidth = 0.8; [-6, 6].forEach(function (d) { c.beginPath(); c.moveTo(x + d, y + 6); c.lineTo(x + d * 1.4 + s, y - 14); c.stroke(); });
  for (var i = -13; i <= 13; i++) { var h = Math.sqrt(1 - i * i / 182) * 16; c.fillStyle = ['#e8b04a', '#f4e8cc', '#d8604a'][Math.floor((i + 13) / 4) % 3]; c.fillRect(x + i + s, y - 26 - h, 1.1, h * (Math.abs(i) > 9 ? 1.6 : 1.85)); } c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(x - 8 + s, y - 36, 4, 12); c.fillStyle = '#ffb84a'; c.fillRect(x - 1, y - 7 - (t / 90 % 2), 3, 4);
};
R.farSky = function (W, c, cv, dpr, t) {
  if (R.photoPlain) return; var sun = K.sunOf(W.t);
  if (W.comet && W.t - W.comet < K.DAY * 2.5 && sun < 0.3) { var al = (0.3 - sun) / 0.3 * 0.9, x = cv.width * 0.72, y = cv.height * 0.2, L = Math.min(cv.width * 0.5, 260 * dpr), g = c.createLinearGradient(x, y, x - L, y - L * 0.42); g.addColorStop(0, 'rgba(225,240,255,' + al * 0.85 + ')'); g.addColorStop(1, 'rgba(160,200,255,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(x + 4 * dpr, y + 3 * dpr); c.lineTo(x - L, y - L * 0.5); c.lineTo(x - L * 0.92, y - L * 0.3); c.closePath(); c.fill(); c.fillStyle = 'rgba(255,255,255,' + al + ')'; c.beginPath(); c.arc(x, y, 5 * dpr, 0, 7); c.fill(); }
  if (W.eclipse && W.t - W.eclipse < 420) { var q = (W.t - W.eclipse) / 420, k = Math.sin(q * Math.PI); c.fillStyle = 'rgba(8,10,34,' + 0.78 * Math.min(1, k * 1.4) + ')'; c.fillRect(0, 0, cv.width, cv.height); var ex = cv.width * 0.5, ey = cv.height * 0.2, r = 26 * dpr; c.fillStyle = 'rgba(255,240,200,' + k + ')'; c.beginPath(); c.arc(ex, ey, r * 1.12, 0, 7); c.fill(); c.fillStyle = 'rgba(8,10,30,' + Math.min(1, k * 2) + ')'; c.beginPath(); c.arc(ex + (q - 0.5) * r * 0.9, ey, r, 0, 7); c.fill(); }
};
var over0 = K.Show.over; K.Show.over = function (W, c, t) {
  over0.apply(this, arguments); W.agents.forEach(function (a) { if (!a.act || a.act.lk !== 'kite') return; var x = R.wx(a.x) * 16 + 8, y = a.y * 16 + 6, kx = x + 22 + Math.sin(t / 700) * 6, ky = y - 44 + Math.cos(t / 520) * 5; c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(x + 3, y); c.quadraticCurveTo(x + 16, y - 12, kx, ky); c.stroke(); c.fillStyle = '#e8607e'; c.beginPath(); c.moveTo(kx, ky - 7); c.lineTo(kx + 5, ky); c.lineTo(kx, ky + 7); c.lineTo(kx - 5, ky); c.fill(); c.fillStyle = '#fff0a0'; c.fillRect(kx - 0.5, ky - 7, 1, 14); for (var i = 1; i < 5; i++) { c.fillStyle = i % 2 ? '#fff0a0' : '#7ad0e0'; c.fillRect(kx + Math.sin(t / 200 + i) * 2 - 1, ky + 6 + i * 3, 2, 1.5); } });
};

// ---- what the menus say
var days = function (n) { n = Math.max(1, Math.round(n)); return n + (n === 1 ? ' day' : ' days'); };
K.farGuide = function (W, sec) {
  var rich = W.rich || {}, on = W.richOn || {}, h = sec('Riches of the far lands', K.RICHES.map(function (d) {
    var id = Object.keys(rich).find(function (q) { return rich[q].k === d.id && rich[q].seen; }); return { img: id ? R.iconURL(d.it) : null, name: K.cap(d.itn), ok: !!id, note: on[d.id] ? K.cap(d.out) + (d.days ? ', about ' + days((on[d.id] - W.t) / K.DAY) + ' left' : ' at home') : id ? 'From ' + K.landName(W, +id) : '' };
  }), true);
  return h + sec('Dangers met', Object.keys(K.PERILS).map(function (k) { var P = K.PERILS[k], m = Object.keys(W.peril || {}).filter(function (id) { return K.perilOf(W, +id) === P && W.peril[id].n; }); return { em: { wolves: '🐺', bear: '🐻', cat: '🐆', fever: '🦟', fire: '🌋', sand: '🏜️', white: '🌨️' }[k], name: K.cap(P.n), ok: m.length > 0, note: m.length ? 'On ' + K.landName(W, +m[0]) : '' }; }), true);
};
K.farIsland = function (W) {
  var h = '', on = Object.keys(W.richOn || {}).filter(function (k) { return W.richOn[k] > W.t; }).map(function (k) { return K.RICH[k]; });
  if (on.length) h += '<h3>From across the sea</h3><p>' + K.esc(K.cap(K.listText(on.map(function (d) { return d.out; })))) + '.</p>';
  if ((W.shelf || []).length) { var c = {}; W.shelf.forEach(function (it) { var n = K.ITEMS[it.id].name; c[n] = (c[n] || 0) + 1; }); h += '<h3>On the shelf</h3><p>' + K.esc(K.cap(K.listText(Object.keys(c).map(function (n) { return n + (c[n] > 1 ? ' ×' + c[n] : ''); })))) + '.</p>'; }
  if ((W.annals || []).length) h += '<h3>The years, as they call them</h3>' + W.annals.slice(-30).map(function (y) { return '<div class="log"><b>Year ' + y.y + '</b> · the year of ' + K.esc(y.n) + '</div>'; }).join('');
  return h;
};
K.farCard = function (W, id) {
  var r = (W.rich || {})[id], m = (W.peril || {})[id], P = m && (m.sign || m.n) && K.perilOf(W, id);
  return (r && r.seen ? ' · known for <b>' + K.esc(K.RICH[r.k].itn) + '</b>' : '') + (P ? ' · ⚠️ ' + K.esc(P.n) : '');
};
})();
