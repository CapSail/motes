// Motes — how the world looks: finer scenery, grass that bends in the wind, moving water, real flames, weather, lightning, embers and a burning mountain.
(function () {
'use strict';
var K = window.K, R = K.R, sin = Math.sin, cos = Math.cos, clamp = K.clamp, lerp = K.lerp, TS = 16, TAU = 6.28319, h2 = K.hash2;

// ---- every old picture, redrawn at four times the detail: corners rounded by looking at the neighbours, then grain, light and an outline
var twice = function (s, w, h) { // each dot becomes four, and a corner takes the colour of its neighbours when they agree
  var o = new Uint32Array(w * h * 4), W2 = w * 2;
  for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
    var i = y * w + x, p = s[i], a = y ? s[i - w] : 0, d = y < h - 1 ? s[i + w] : 0, c = x ? s[i - 1] : 0, b = x < w - 1 ? s[i + 1] : 0, j = y * 2 * W2 + x * 2;
    o[j] = c === a && c !== d && a !== b ? a : p; o[j + 1] = a === b && a !== c && b !== d ? b : p; o[j + W2] = d === c && d !== b && c !== a ? c : p; o[j + W2 + 1] = b === d && b !== a && d !== c ? d : p;
  }
  return o;
};
R.fine = function (sp) {
  if (sp._hi) return sp._hi; var w = sp.width, h = sp.height, s = new Uint32Array(sp.getContext('2d').getImageData(0, 0, w, h).data.buffer), o = twice(twice(s, w, h), w * 2, h * 2), W4 = w * 4, H4 = h * 4, cv = document.createElement('canvas'); cv.width = W4; cv.height = H4;
  var x = cv.getContext('2d'), im = x.createImageData(W4, H4), d = im.data; new Uint32Array(d.buffer).set(o); var al = function (i) { return i < 0 || i >= W4 * H4 ? 0 : o[i] >>> 24; };
  for (var yy = 0; yy < H4; yy++) for (var xx = 0; xx < W4; xx++) {
    var i = yy * W4 + xx, j = i * 4, A = al(i);
    if (A < 130) { if (A === 0) { var q = xx && al(i - 1) > 200 ? i - 1 : xx < W4 - 1 && al(i + 1) > 200 ? i + 1 : yy && al(i - W4) > 200 ? i - W4 : al(i + W4) > 200 ? i + W4 : -1; if (q >= 0) { var v = o[q]; d[j] = (v & 255) * 0.3 + 8; d[j + 1] = (v >> 8 & 255) * 0.3 + 6; d[j + 2] = (v >> 16 & 255) * 0.3 + 16; d[j + 3] = 235; } } continue; }
    var r = d[j], g = d[j + 1], b = d[j + 2], up = al(i - W4) < 130, lf = !xx || al(i - 1) < 130, rt = xx === W4 - 1 || al(i + 1) < 130, dn = al(i + W4) < 130, k = 1;
    if (g > r * 1.08 && g > b * 1.08) k = 0.88 + h2(xx >> 1, (yy + (xx >> 1)) >> 1) * 0.24; // leaves laid at a slant
    else k = 0.95 + h2(xx >> 1, (yy >> 1) * 3) * 0.1; // wood, stone and thatch: a fine grain
    if (up || lf && !dn) k += 0.2; else if (dn || rt) k -= 0.2; d[j] = clamp(r * k, 0, 255); d[j + 1] = clamp(g * k, 0, 255); d[j + 2] = clamp(b * k, 0, 255);
  }
  x.putImageData(im, 0, 0); return (sp._hi = cv);
};
R.dw = function (c, sp, x, y, w, h) { c.drawImage(R.fine(sp), x, y, w || sp.width, h || sp.height); };

// ---- soft lights, kept ready in each colour
var GL = {};
R.halo = function (rgb) { return GL[rgb] || (GL[rgb] = R.mk(64, 64, function (x) { var g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(' + rgb + ',1)'); g.addColorStop(0.25, 'rgba(' + rgb + ',.55)'); g.addColorStop(0.6, 'rgba(' + rgb + ',.14)'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); })); };
var glow = function (c, x, y, r, rgb, a) { if (a <= 0.01) return; c.globalAlpha = Math.min(1, a); c.drawImage(R.halo(rgb), x - r, y - r, r * 2, r * 2); };
var PF = {}, puff = function (k) { return PF[k] || (PF[k] = R.mk(32, 32, function (x) { var col = k.split(','), im = x.createImageData(32, 32); for (var i = 0; i < 1024; i++) { var a = i % 32 - 15.5, b = (i >> 5) - 15.5, r = Math.hypot(a, b) / 15.5, n = K.fbm(a * 0.16 + 40 + (+col[0]), b * 0.16 + 70), v = clamp((1 - r) * 1.7 - (1 - n) * 0.8, 0, 1), t = clamp(0.72 - (a + b * 1.3) / 70, 0.5, 1.15); im.data[i * 4] = Math.min(255, col[0] * t); im.data[i * 4 + 1] = Math.min(255, col[1] * t); im.data[i * 4 + 2] = Math.min(255, col[2] * t); im.data[i * 4 + 3] = v * 255; } x.putImageData(im, 0, 0); })); };

// ---- water: threads of light sliding over each other, waves of colour, things on the bank mirrored in it
var CA = null, caust = function () {
  if (CA) return CA; var n = 128, f = function (o, s) { return R.mk(n, n, function (x) { var im = x.createImageData(n, n); for (var j = 0; j < n; j++) for (var i = 0; i < n; i++) { var u = i / n * TAU, v = j / n * TAU, a = sin(u * 2 + sin(v * 3 + o) * 1.3 + o) + sin(v * 4 + sin(u * 2 + o * 2) * 1.6) + sin(u * 3 + v * 2 + sin(u + o) * 1.2), q = 1 - Math.abs(a) / s; im.data[(j * n + i) * 4] = 236; im.data[(j * n + i) * 4 + 1] = 252; im.data[(j * n + i) * 4 + 2] = 255; im.data[(j * n + i) * 4 + 3] = clamp((q - 0.42) * 2.6, 0, 1) * 255; } x.putImageData(im, 0, 0); }); };
  return (CA = [f(0.4, 0.62), f(2.3, 0.9)]);
};
// molten rock: a dark skin that keeps cracking, with the light coming through
var LV = null, lavaTile = function (tms) {
  var n = 96; if (!LV) { LV = document.createElement('canvas'); LV.width = LV.height = n; LV.t = -999; } if (tms - LV.t < 90 && tms >= LV.t) return LV; LV.t = tms; var x = LV.getContext('2d'), im = LV.im || (LV.im = x.createImageData(n, n)), d = im.data, T = tms / 1000;
  for (var j = 0; j < n; j++) for (var i = 0; i < n; i++) { var u = i / n * TAU, v = j / n * TAU, w1 = sin(u * 2 + T * 0.25 + sin(v * 3 + T * 0.2) * 1.1), w2 = sin(v * 3 - T * 0.3 + sin(u * 2 - T * 0.15) * 1.4), w3 = sin(u * 3 + v * 2 + sin(u - T * 0.3) * 1.3), e = Math.min(Math.abs(w1 + w2 * 0.6), Math.abs(w2 - w3 * 0.7)), h = clamp(1 - e * 2.1, 0, 1), k = (j * n + i) * 4, g = h * h * (0.86 + 0.14 * sin(T * 2 + u * 3)); d[k] = 58 + g * 197 + (1 - h) * 22; d[k + 1] = 20 + g * g * 205; d[k + 2] = 24 + g * g * g * 96; d[k + 3] = 255; }
  x.putImageData(im, 0, 0); return LV;
};
var LC = null; R.lava = function (W, c, x0, y0, x1, y1, tms) {
  var CW = W.w >> 4, n = K.CH * TS; for (var cy = Math.max(0, y0 >> 4); cy <= Math.min((W.h >> 4) - 1, y1 >> 4); cy++) for (var cx = x0 >> 4; cx <= x1 >> 4; cx++) { var p = R.chunks[cy * CW + ((cx % CW) + CW) % CW]; if (!p || !p.lava) continue; if (!LC) { LC = document.createElement('canvas'); LC.width = LC.height = n; } var o = LC.getContext('2d'); o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, n, n); o.drawImage(p.lava, 0, 0); o.globalCompositeOperation = 'source-in'; o.fillStyle = o.createPattern(lavaTile(tms), 'repeat'); o.save(); o.translate(-(cx * n % 96), -(cy * n % 96)); o.fillRect(-96, -96, n + 288, n + 288); o.restore(); c.drawImage(LC, cx * n, cy * n); }
};
var WC = null, RC = null, WZ = 2, WK = { t: -1 };
R.water = function (W, c, x0, y0, x1, y1, tms, s, WX) {
  var CW = W.w >> 4, any = 0, tx, ty, n = K.CH * TS, X = x0 * TS, Y = y0 * TS, w = (x1 - x0 + 1) * TS, h = (y1 - y0 + 1) * TS, cz = R.cam.z, ch = [];
  R.lava(W, c, x0, y0, x1, y1, tms);
  for (var cy = Math.max(0, y0 >> 4); cy <= Math.min((W.h >> 4) - 1, y1 >> 4); cy++) for (var cx = x0 >> 4; cx <= x1 >> 4; cx++) { var p = R.chunks[cy * CW + ((cx % CW) + CW) % CW]; if (p && p.wet) { ch.push([p.wet, cx * n - X, cy * n - Y]); any = 1; } }
  if (!any || cz < 0.9) { WK.t = -1; return; }
  var key = x0 + ',' + y0 + ',' + x1 + ',' + y1, sunW = K.sunOf(W.t), al = 0.3 + sunW * 0.3; if (WK.k === key && WK.t >= 0 && tms - WK.t < (R.lite ? 60 : 30) && tms >= WK.t) { c.globalAlpha = al; c.drawImage(WC, X, Y, w, h); if (WK.r) { c.globalAlpha = 0.34; c.drawImage(RC, X, Y, w, h); } c.globalAlpha = 1; return; } WK.k = key; WK.t = tms; WK.r = 0; // the water itself moves thirty times a second
  WZ = cz > 5 ? 3 : 2; if (!WC) WC = document.createElement('canvas'); var ww = Math.ceil(w * WZ), hh = Math.ceil(h * WZ); if (WC.width !== ww || WC.height !== hh) { WC.width = ww; WC.height = hh; }
  var o = WC.getContext('2d'), P = caust(), lay = function (im, sx, sy, sc, op, a) { o.globalCompositeOperation = op; o.globalAlpha = a; var pt = o.createPattern(im, 'repeat'), m = 128 * sc; o.setTransform(WZ, 0, 0, WZ, 0, 0); var ox = (((sx - X) % m) + m) % m - m, oy = (((sy - Y) % m) + m) % m - m; o.translate(ox, oy); o.scale(sc, sc); o.fillStyle = pt; o.fillRect(-ox / sc, -oy / sc, w / sc, h / sc); o.setTransform(1, 0, 0, 1, 0, 0); };
  o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'source-over'; o.globalAlpha = 1; o.clearRect(0, 0, ww, hh); o.imageSmoothingEnabled = false;
  ch.forEach(function (q) { o.drawImage(q[0], q[1] * WZ, q[2] * WZ, n * WZ, n * WZ); }); // only where there is water
  lay(P[0], tms / 90 + sin(tms / 3100) * 6, tms / 170, 0.4, 'source-in', 1); lay(P[1], -tms / 130, tms / 110 + sin(tms / 2600) * 5, 0.72, 'destination-in', 1); o.globalAlpha = 1;
  c.globalAlpha = al; c.drawImage(WC, X, Y, w, h); c.globalAlpha = 1;
  if (R.lite) return;
  // mirrored in the water: trees, roofs and people standing at the edge of it
  var M = []; W.agents.forEach(function (a) { if (a._cv && !a.asleep && !(a.act && (a.act.lk === 'swim' || a.act.k === 'sail'))) { var fx = Math.round(a.x), fy = Math.round(a.y); if (K.inb(W, fx, fy + 1) && K.isWater(W, fx, fy + 1)) M.push([a._cv, R.wx(a.x) * TS + 8 - 22, a.y * TS + 15, 44, 38, 4]); } });
  for (ty = y0; ty < y1; ty++) for (tx = x0; tx <= x1; tx++) { var i = ty * W.w + WX(tx), ob = W.obj[i]; if (!ob || !/^tree|^rock|bush|bamboo|^lm_/.test(ob.k)) continue; var bt = W.ter[i + W.w]; if (bt !== 0 && bt !== 1 && bt !== 8 && bt !== 13) continue; var sp = R.objSprite(ob, K.seasonAt(W, ty), WX(tx), ty); if (sp) M.push([R.fine(sp), tx * TS + 8 - sp.width / 2, (ty + 1) * TS - 2, sp.width, sp.height, 1]); }
  if (!M.length || cz < 1.6) return; if (!RC) RC = document.createElement('canvas'); if (RC.width !== ww || RC.height !== hh) { RC.width = ww; RC.height = hh; } o = RC.getContext('2d'); o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, ww, hh); o.imageSmoothingEnabled = false; WK.r = 1; M.forEach(function (m) { o.save(); o.translate((m[1] - X) * WZ, (m[2] - Y) * WZ); o.scale(WZ, -WZ * 0.85); o.transform(1, 0, sin(tms / 700 + m[1]) * 0.05, 1, 0, 0); o.drawImage(m[0], 0, -m[4] + (m[5] === 4 ? 4 : 0), m[3], m[4]); o.restore(); });
  o.globalCompositeOperation = 'destination-in'; WM(ch, n); o.globalCompositeOperation = 'source-over'; c.globalAlpha = 0.34; c.drawImage(RC, X, Y, w, h); c.globalAlpha = 1;
};
var MK = null, WM = function (ch, n) { if (!MK) MK = document.createElement('canvas'); if (MK.width !== WC.width || MK.height !== WC.height) { MK.width = WC.width; MK.height = WC.height; } var m = MK.getContext('2d'); m.clearRect(0, 0, MK.width, MK.height); m.imageSmoothingEnabled = false; ch.forEach(function (q) { m.drawImage(q[0], q[1] * WZ, q[2] * WZ, n * WZ, n * WZ); }); RC.getContext('2d').drawImage(MK, 0, 0); };

// ---- what grows and lies on the ground, leaning as the wind goes over it
var GR = { 3: ['#4f8a38', '#7cbc52', '#a4d868'], 4: ['#5c9a3c', '#94cc58', '#c4e67c'], 5: ['#355f2c', '#4f8540', '#74a852'], 9: ['#4c7a48', '#739f66', '#9cc284'], 16: ['#1f6432', '#34904a', '#5cc468'], 17: ['#9a9244', '#cabe62', '#ece08c'] };
var tuft = function (t, v, l, s) { return R.sprite('tuft' + t + '_' + v + '_' + l + '_' + s, function (x) {
  x.setTransform(4, 0, 0, 4, 0, 0); x.lineCap = 'round'; var C = GR[t]; if (s === 2 && t !== 16) C = ['#8a6a30', '#c49444', '#e8c468']; var n = t === 17 ? 8 : t === 16 ? 7 : 5;
  for (var b = 0; b < 2 + v % 2; b++) { var bx = 2.5 + h2(v, b + 3) * 11, by = 5 + h2(v + 9, b) * 10; x.fillStyle = 'rgba(20,40,20,.16)'; x.beginPath(); x.ellipse(bx, by, 2.4, 0.8, 0, 0, 7); x.fill(); for (var i = 0; i < n; i++) { var u = (i - (n - 1) / 2) * 0.62, ht = (t === 17 ? 5 : t === 16 ? 4.6 : 3) * (0.7 + h2(i + v * 5, b) * 0.6), le = u * 0.75 + (l - 2) * 0.55 * ht / 3; x.lineWidth = 0.5; x.strokeStyle = C[i % 3]; x.beginPath(); x.moveTo(bx + u, by); x.quadraticCurveTo(bx + u + le * 0.2, by - ht * 0.6, bx + u + le, by - ht); x.stroke(); } }
}, 64, 64); };
var LIT = { 2: 1, 15: 1, 6: 1, 18: 1, 19: 1, 14: 1 }, litter = function (t, v) { return R.sprite('lit' + t + '_' + v, function (x) {
  x.setTransform(4, 0, 0, 4, 0, 0); for (var i = 0; i < 4; i++) { var a = 1.5 + h2(v, i) * 13, b = 1.5 + h2(v + 5, i + 2) * 13, r = 0.35 + h2(i, v + 3) * 0.75;
    if (t === 14) { x.strokeStyle = 'rgba(150,180,210,.4)'; x.lineWidth = 0.35; x.beginPath(); x.moveTo(a - 2.5, b); x.quadraticCurveTo(a, b - 1, a + 2.5, b); x.stroke(); continue; } if (t === 15) { x.strokeStyle = i % 2 ? 'rgba(255,240,190,.5)' : 'rgba(150,110,50,.35)'; x.lineWidth = 0.4; x.beginPath(); x.moveTo(a - 3.5, b); x.quadraticCurveTo(a, b - 1.4, a + 3.5, b + 0.2); x.stroke(); continue; }
    var C = t === 2 ? ['#b89a68', '#f6ead0', '#d8b888'] : t === 19 ? ['#2c282e', '#6a6068', '#4a4248'] : ['#6a675e', '#b4b0a2', '#8f8b7f']; x.fillStyle = 'rgba(20,14,10,.28)'; x.beginPath(); x.ellipse(a + 0.2, b + 0.3, r * 1.2, r * 0.7, 0, 0, 7); x.fill(); x.fillStyle = C[2]; x.beginPath(); x.ellipse(a, b, r * 1.1, r * 0.75, 0, 0, 7); x.fill(); x.fillStyle = C[1]; x.beginPath(); x.ellipse(a - r * 0.25, b - r * 0.25, r * 0.5, r * 0.3, 0, 0, 7); x.fill(); }
}, 64, 64); };
R.windOf = function (W) { return W.weather.k === 'storm' ? 2 : W.weather.k === 'rain' || W.weather.k === 'snow' ? 1.3 : 0.85; };
R.grass = function (W, c, x0, y0, x1, y1, tms, WX, sAt) {
  if (R.cam.z < 1.7) return; var wd = R.windOf(W), T = W.worn || {};
  for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) {
    var X = WX(x), i = y * W.w + X, t = W.ter[i], h = h2(X * 5 + 3, y * 7 + 1); if (LIT[t]) { if (h < 0.4) c.drawImage(litter(t, (h * 25 | 0) % 6), x * TS, y * TS, 16, 16); continue; }
    if (!GR[t] || h > (t === 5 ? 0.5 : R.lite ? 0.45 : 0.78) || T[i] >= 7) continue; var s = sAt(X, y); if (s === 3) { if (h < 0.3) c.drawImage(litter(14, (h * 30 | 0) % 6), x * TS, y * TS, 16, 16); continue; }
    var g = sin(tms / (900 / (0.6 + wd * 0.5)) - x * 0.55 - y * 0.32) * 0.75 + sin(tms / 370 + h * 20) * 0.25; c.drawImage(tuft(t, (h * 60 | 0) % 7, clamp(Math.round(2 + g * wd * 1.15 + (wd > 1.5 ? 0.6 : 0)), 0, 4), s === 2 ? 2 : 0), x * TS, y * TS, 16, 16);
  }
};

// ---- fire: tongues of heat climbing through moving noise, hottest at the heart
var FW = 30, FH = 46, FN = 3, FS = [], FT = 0, FC = [[92, 18, 16, 150], [196, 44, 16, 235], [244, 98, 22, 255], [255, 164, 44, 255], [255, 220, 104, 255], [255, 252, 224, 255]];
var burn = function (tms) {
  if (!FS.length) for (var n = 0; n < FN; n++) { var cv = document.createElement('canvas'); cv.width = FW; cv.height = FH; FS.push({ cv: cv, x: cv.getContext('2d') }); }
  if (tms - FT < 45 && tms >= FT && FT) return; FT = tms; var T = tms / 1000;
  FS.forEach(function (F, n) { var im = F.x.createImageData(FW, FH), d = im.data, t = T * 2.7 + n * 37, sw = sin(T * 1.9 + n * 2) * 0.12;
    for (var y = 0; y < FH; y++) for (var x = 0; x < FW; x++) { var v = 1 - y / (FH - 1), u = (x + 0.5) / FW * 2 - 1 - sw * v * v * 2, a = K.noise(x * 0.17 + n * 9, y * 0.12 + t * 2.1), b = K.noise(x * 0.34 + 40, y * 0.22 + t * 3.6 + n * 5), h = 1.32 - v * 1.32 - Math.abs(u) * (1.02 + v * 0.85) + ((a - 0.5) * 1.25 + (b - 0.5) * 0.62) * (0.35 + v * 0.95); if (v < 0.09) h -= (0.09 - v) * 3 * Math.abs(u); if (h < 0.1) continue; var c = FC[h < 0.18 ? 0 : h < 0.32 ? 1 : h < 0.5 ? 2 : h < 0.7 ? 3 : h < 0.95 ? 4 : 5], i = (y * FW + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = c[3]; }
    F.x.putImageData(im, 0, 0); });
};
R.flames = function (c, x, y, sc, tms) {
  burn(tms); var F = FS[Math.abs(Math.round(x * 0.37 + y * 0.11)) % FN], w = 12 * sc, h = 17.5 * sc, ln = K.W && K.W.weather.k === 'storm' ? 0.35 : 0.06; c.save(); c.translate(x, y + 1); c.transform(1, 0, -ln - sin(tms / 600 + x) * 0.05, 1, 0, 0); c.drawImage(F.cv, -w / 2, -h, w, h); c.restore();
  if (sc > 0.55 && Math.random() < 0.09 * sc) R.spark(x + (Math.random() - 0.5) * 5 * sc, y - 6 * sc, 'ember');
};

// ---- loose bits: chips, dust, drops, embers, ash, falling rocks
var PT = [], LT = 0, KIND = { ember: { l: 1.5, g: -13, gl: '255,150,50', c: '#ffd88a', s: 0.5, w: 9 }, chip: { l: 0.75, g: 95, s: 0.9 }, hot: { l: 0.4, g: 60, gl: '255,220,130', c: '#fff6d0', s: 0.45 }, dust: { l: 0.7, g: -3, p: '196,170,126', s: 2, a: 0.4 }, snow: { l: 0.6, g: 8, p: '244,250,255', s: 1.8, a: 0.55 }, drop: { l: 0.55, g: 90, c: '#e8f8ff', s: 0.55 }, ash: { l: 3.4, g: 5, c: '#8a8088', s: 0.6, w: 7 }, bomb: { l: 1.7, g: 62, gl: '255,110,30', c: '#ffcf70', s: 1.15, tr: 1 }, smoke: { l: 3.4, g: -7, p: '150,148,152', s: 2.2, a: 0.34, gr: 3.2 }, plume: { l: 5.2, g: -4, p: '92,80,84', s: 6, a: 0.75, gr: 4 }, star: { l: 1, g: -6, gl: '255,235,160', c: '#ffffff', s: 0.5 }, leaf: { l: 2.6, g: 12, c: '#c8862e', s: 0.9, w: 16 } };
R.spark = function (x, y, k, vx, vy, col) { if (PT.length > 340) PT.shift(); PT.push({ x: x, y: y, vx: vx || 0, vy: vy || 0, k: k, t: 0, l: KIND[k].l * (0.7 + Math.random() * 0.6), c: col, r: Math.random() * TAU }); };
R.spray = function (x, y, k, n, pw, col) { pw = pw || 1; for (var i = 0; i < n; i++) R.spark(x, y, k, (Math.random() - 0.5) * 46 * pw, -(14 + Math.random() * 34) * pw, col); };
R.chips = function (a, act, x, y, col, tool) { // bits fly when the blow lands, not before
  var hit = a._hit || !tool && Math.random() < 0.05; if (hit && !a._was) { var st = /rock|stone|flint|copper|crystal|obsidian|ruin/.test(act.st && act.st.k || ''); R.spray(x, y - 3, 'chip', tool ? 7 : 2, tool ? 1 : 0.6, col); if (tool) R.spray(x, y - 2, 'dust', 2, 0.35); if (st) R.spray(x, y - 4, 'hot', 7, 1.4); } a._was = hit;
};
var STEP = {};
R.bits = function (W, c, tms, v, lit) {
  var now = performance.now(), i, p, D, a; if (!lit) {
    var dt = clamp((now - LT) / 1000, 0, 0.05); LT = now; if (R.photo) dt = 0; var wind = R.windOf(W) * 5;
    W.structs.forEach(function (s) { var tw = s.type === 'work' && s.lit; if (!tw && !((s.type === 'fire' || s.type === 'kiln') && s.fuel > 0)) return; var x = R.wx(s.x); if (x < v.x0 || x > v.x1 || s.y < v.y0 || s.y > v.y1 + 3) return; if (Math.random() < dt * 5) R.spark(x * TS + 8 + (Math.random() - 0.5) * 3, s.y * TS + (tw ? -38 : 0), 'smoke', wind * 0.4, -7); });
    W.agents.forEach(function (q) { // feet and what they kick up
      if (!q.act || q.act.k !== 'move' && q.act.k !== 'hunt' || !q.path || !q.path.length) return; var f = Math.floor((q.walk || 0) / 3.14159); if (STEP[q.idn] === f) return; STEP[q.idn] = f; var t = K.ter(W, Math.round(q.x), Math.round(q.y)), x = R.wx(q.x) * TS + 8, y = q.y * TS + 15;
      if (K.seasonAt(W, q.y) === 3 || t === 14) R.spray(x, y, 'snow', 2, 0.25); else if (t === 2 || t === 15 || t === 7 || t === 19) R.spray(x, y, 'dust', 2, 0.25); else if (t === 13 || t === 8 || t === 1 || W.weather.k === 'rain' || W.weather.k === 'storm') R.spray(x, y, 'drop', 3, 0.5); });
    volcano(W, v, dt, tms);
    if (W.weather.k === 'storm' && Math.random() < dt * 5 && K.seasonAt(W, R.cam.y) < 3) R.spark(lerp(v.x0, v.x1, Math.random()) * TS, lerp(v.y0, v.y1, Math.random()) * TS, 'leaf', 60, -8, ['#6fa84a', '#8bbd52', '#c8862e'][Math.random() * 3 | 0]);
    for (i = PT.length - 1; i >= 0; i--) { p = PT[i]; D = KIND[p.k]; p.t += dt; if (p.t > p.l) { PT.splice(i, 1); continue; } p.vy += D.g * dt; p.x += (p.vx + (D.w ? sin(p.t * 4 + p.r) * D.w + wind * 0.5 : D.gr ? wind : 0)) * dt; p.y += p.vy * dt; p.vx *= 1 - dt * (D.g > 50 ? 0.4 : 1.4); if (D.tr && Math.random() < dt * 9) R.spark(p.x, p.y, 'ember', 0, 6); }
  }
  if (lit) c.globalCompositeOperation = 'lighter';
  for (i = 0; i < PT.length; i++) { p = PT[i]; D = KIND[p.k]; if (!!D.gl !== !!lit) continue; a = 1 - p.t / p.l; if (D.gl) { glow(c, p.x, p.y, D.s * 5, D.gl, a * 0.8); c.globalAlpha = a; c.fillStyle = D.c; c.fillRect(p.x - D.s / 2, p.y - D.s / 2, D.s, D.s); } else if (D.p) { var r = D.s * (1 + (D.gr || 0.8) * p.t / p.l); c.globalAlpha = D.a * Math.min(1, a * 1.6, p.t * 5); c.drawImage(puff(D.p), p.x - r, p.y - r, r * 2, r * 2); } else { c.globalAlpha = Math.min(1, a * 2); c.fillStyle = p.c || D.c; c.fillRect(p.x - D.s / 2, p.y - D.s / 2, D.s, D.s * (p.k === 'leaf' ? 0.4 + Math.abs(sin(p.t * 9)) : 1)); } }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
};

// ---- the burning mountain
R.erupting = function (W) { // while the danger lasts, and a little grumble now and then
  var id = K.landAt ? K.landAt(W, Math.round(W.agents[0].x), Math.round(W.agents[0].y)) : -1, l = W.lands && W.lands[id], m = W.peril && W.peril[id]; if (!l || l.kind !== 'fire') return R._erupt ? 1 : 0; return R._erupt || W.weather.k === 'storm' && m && m.n ? 1 : (Date.now() / 1000 % 48) < 7 ? 0.35 : 0;
};
var volcano = function (W, v, dt, tms) {
  var L = [], x, y, sx = 0, sy = 0; for (y = Math.max(0, v.y0); y <= v.y1; y++) for (x = v.x0; x <= v.x1; x++) if (W.ter[y * W.w + ((x % W.w) + W.w) % W.w] === 20) L.push([x, y]); R._lava = L.length; if (!L.length) return;
  if (Math.random() < dt * Math.min(9, L.length * 0.5)) { var q = L[Math.random() * L.length | 0]; R.spark(q[0] * TS + Math.random() * 16, q[1] * TS + Math.random() * 16, 'ember', 0, -6); }
  var e = R.erupting(W); if (!e) return; L.forEach(function (q) { sx += q[0]; sy += q[1]; }); var t = L.reduce(function (b, q) { return Math.hypot(q[0] - sx / L.length, q[1] - sy / L.length) < Math.hypot(b[0] - sx / L.length, b[1] - sy / L.length) ? q : b; }), px = t[0] * TS + 8, py = t[1] * TS + 6;
  if (Math.random() < dt * 22 * e) R.spark(px, py, 'bomb', (Math.random() - 0.5) * 95, -(62 + Math.random() * 84) * (0.5 + e * 0.5)); if (Math.random() < dt * 13 * e) R.spark(px + (Math.random() - 0.5) * 10, py - 4, 'plume', (Math.random() - 0.5) * 10, -30 - Math.random() * 14); if (e > 0.5 && Math.random() < dt * 24) R.spark(lerp(v.x0, v.x1, Math.random()) * TS, lerp(v.y0, v.y1, Math.random()) * TS - 20, 'ash', 6, 10);
};

// ---- firelight throws real shadows, away from the fire
R.castLight = function (W, c, list, tms, WX) {
  var sun = K.sunOf(W.t), nt = clamp((0.6 - sun) / 0.6, 0, 1); if (nt < 0.05 || R.cam.z < 1.5) return; var F = W.structs.filter(function (s) { return (s.type === 'fire' || s.type === 'kiln') && s.fuel > 0; }).map(function (s) { return [R.wx(s.x) * TS + 8, s.y * TS + 10]; }); if (!F.length) return;
  var put = function (im, x, y, w, h, lift) { F.forEach(function (f) { var dx = x - f[0], dy = y - f[1], d = Math.hypot(dx, dy); if (d < 7 || d > 92) return; var k = (1 - d / 92), fl = 1 + sin(tms / 70 + x) * 0.04 + sin(tms / 173) * 0.05; c.save(); c.globalAlpha = 0.5 * nt * k; c.translate(x, y - 1); c.rotate(Math.atan2(dy, dx) + Math.PI / 2); c.scale(1, (0.65 + d / 60) * fl); c.drawImage(im, -w / 2, -h + lift, w, h); c.restore(); }); };
  list.forEach(function (d) { if (d.k === 'p') { var a = d.p; if (a._cv && !a.asleep && !a.down) put(silh(a._cv, a.idn), R.wx(a.x) * TS + 8, a.y * TS + 15, 44, 38, 4); } else if (d.k === 'o' && !R.lite && /^tree|bush|rock|stump|bamboo|^lm_/.test(d.o.k)) { var sp = R.objSprite(d.o, 0, WX(d.x), d.ty); if (sp) put(R.shadowOf(sp), d.x * TS + 8 + d.jx, (d.ty + 1) * TS + d.jy - 1, sp.width, sp.height, 0); } else if (d.k === 'a' && R.CRITTER[d.a.k] && d.a.k !== 'fish') { put(blobS(), d.a.vx * TS + 8, d.a.y * TS + 13, 8, 10, 0); } }); c.globalAlpha = 1;
};
var SL = {}, silh = function (cv, id) { var s = SL[id] || (SL[id] = document.createElement('canvas')); if (s.width !== cv.width) { s.width = cv.width; s.height = cv.height; } var x = s.getContext('2d'); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, s.width, s.height); x.drawImage(cv, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#0c1020'; x.fillRect(0, 0, s.width, s.height); return s; };
var BS = null, blobS = function () { return BS || (BS = R.mk(16, 20, function (x) { x.fillStyle = '#0c1020'; x.beginPath(); x.ellipse(8, 11, 6, 9, 0, 0, 7); x.fill(); })); };

// ---- after dark: flames that bloom, eyes in the trees, light on the water, a sky of stars
R.nightSky = function (W, c, cv, dpr, tms, sun, wk) {
  var z = R.cam.z, S = R._S, nt = 1 - sun, P = function (x, y) { return [(x / TS - R.cam.x) * S * TS + cv.width / 2, (y / TS - R.cam.y) * S * TS + cv.height / 2]; }; c.save(); c.globalCompositeOperation = 'lighter';
  W.structs.forEach(function (s) { var tw = s.type === 'work' && s.lit; if (!K.isLit(s) && !tw) return; var p = P(R.wx(s.x) * TS + 8, s.y * TS + (tw ? -30 : 5)), f = 1 + sin(tms / 83 + s.id) * 0.07 + sin(tms / 211) * 0.06; glow(c, p[0], p[1], (tw ? 60 : 26) * S * f, '255,120,40', 0.2 * nt); glow(c, p[0], p[1], 9 * S * f, '255,200,120', 0.34 * nt); });
  var A = W.answer; if (R._lava && nt > 0.2) { var CW = W.w; for (var y = Math.max(0, Math.floor(R.cam.y - R.vh / z / 32) - 1); y <= Math.min(W.h - 1, R.cam.y + R.vh / z / 32 + 1); y++) for (var x = Math.floor(R.cam.x - R.vw / z / 32) - 1; x <= R.cam.x + R.vw / z / 32 + 1; x++) if ((x + y) % 2 === 0 && W.ter[y * CW + ((x % CW) + CW) % CW] === 20) { var lp = P(x * TS + 8, y * TS + 8); glow(c, lp[0], lp[1], 26 * S, '255,70,16', 0.075 * nt * (0.8 + 0.2 * sin(tms / 500 + x))); } }
  if (sun < 0.55 && R.eyes) R.eyes.forEach(function (e, i) { var p = P(e[0], e[1]), bl = (tms + i * 1300) % 4200 < 130 ? 0 : 1, n = parseInt(e[2].slice(1), 16), rgb = (n >> 16) + ',' + (n >> 8 & 255) + ',' + (n & 255); if (!bl) return; glow(c, p[0], p[1], 5 * S, rgb, 0.75 * nt); c.globalAlpha = nt; c.fillStyle = e[2]; c.fillRect(p[0] - 0.5 * S, p[1] - 0.35 * S, S, 0.7 * S); });
  c.restore(); c.globalAlpha = 1;
};

// ---- rain, snow, fog and thunder
var bolt = function (x, y, h, sd) { var L = [], a = x + (h2(sd, 1) - 0.5) * h * 0.5, b = y - h, n = 24, br = [], i; for (i = 0; i <= n; i++) { var u = i / n; L.push([lerp(a, x, u) + (i && i < n ? (h2(sd, i + 5) - 0.5) * h * 0.085 + sin(i * 0.7 + sd) * h * 0.025 : 0), lerp(b, y, u)]); if (i > 2 && i < n - 1 && h2(sd, i + 40) > 0.72) { var s = [L[i]], d = h2(sd, i + 60) > 0.5 ? 1 : -1; for (var j = 1; j < 7; j++) s.push([L[i][0] + d * j * h * (0.025 + h2(sd + j, i) * 0.03), L[i][1] + j * h * 0.04 + (h2(sd + j, i + 9) - 0.5) * h * 0.03]); br.push(s); } } return [L].concat(br); };
var drawBolt = function (c, B, al, dpr) { c.save(); c.globalCompositeOperation = 'lighter'; c.lineJoin = 'round'; c.lineCap = 'round'; [[22, '90,120,255', 0.16], [9, '150,180,255', 0.34], [3.4, '236,242,255', 1]].forEach(function (g) { B.forEach(function (L, i) { c.strokeStyle = 'rgba(' + g[1] + ',' + g[2] * al * (i ? 0.6 : 1) + ')'; c.lineWidth = g[0] * dpr * (i ? 0.5 : 1); c.beginPath(); L.forEach(function (p, j) { j ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.stroke(); }); }); c.restore(); };
R.sky = function (W, c, cv, wk, dpr, tms) {
  var w = cv.width, h = cv.height, i, u, st = wk === 'storm';
  if (wk === 'rain' || st) {
    c.fillStyle = st ? 'rgba(20,28,52,.2)' : 'rgba(40,56,84,.1)'; c.fillRect(0, 0, w, h); c.lineWidth = dpr * 0.9; var gu = st ? 0.55 + sin(tms / 1700) * 0.2 : 0.18;
    for (i = 0; i < (st ? 60 : 30); i++) { var f = tms / 380 + i * 0.37, ag = f % 1, cy = Math.floor(f), qx = h2(i, cy % 997) * w, qy = h2(i + 50, cy % 997) * h; c.strokeStyle = 'rgba(225,240,255,' + 0.55 * (1 - ag) + ')'; c.beginPath(); c.ellipse(qx, qy, (1 + ag * 6) * dpr, (0.5 + ag * 2.6) * dpr, 0, 0, 7); c.stroke(); if (ag < 0.35) { c.fillStyle = 'rgba(240,248,255,.7)'; c.fillRect(qx - 3 * dpr * ag * 3, qy - 9 * dpr * ag, dpr, dpr); c.fillRect(qx + 3 * dpr * ag * 3, qy - 8 * dpr * ag, dpr, dpr); } }
    [[0.26, 0.7, 8, 70], [0.42, 1.05, 13, 60], [0.6, 1.6, 22, 26]].forEach(function (L, n) { c.strokeStyle = 'rgba(206,226,255,' + L[0] + ')'; c.lineWidth = (0.7 + n * 0.45) * dpr; c.beginPath(); for (i = 0; i < L[3] * (st ? 1.5 : 1); i++) { var sp = L[1] * (0.85 + h2(i, n) * 0.3), y = (h2(i, n + 2) * h * 1.2 + tms * sp * dpr) % (h * 1.2) - h * 0.1, x = ((h2(i, n + 7) * w * 1.3 + tms * sp * gu * dpr) % (w * 1.3)) - w * 0.15, l = L[2] * (0.8 + h2(i, 9) * 0.5) * dpr; c.moveTo(x, y); c.lineTo(x - l * gu, y - l); } c.stroke(); });
    if (st) { u = tms % 11300; var sd = Math.floor(tms / 11300); if (u < 520 && !R.photo) { var fl = u < 90 ? 1 : u < 150 ? 0.25 : Math.max(0, 0.7 - (u - 150) / 520); c.fillStyle = 'rgba(190,205,255,' + 0.15 * fl + ')'; c.fillRect(0, 0, w, h); if (h2(sd, 3) > 0.35) drawBolt(c, bolt((0.12 + h2(sd, 4) * 0.76) * w, (0.2 + h2(sd, 5) * 0.16) * h, h * 0.36, sd), fl * 0.85, dpr * 0.75); } }
  }
  if (wk === 'snow') { c.fillStyle = 'rgba(214,228,244,.09)'; c.fillRect(0, 0, w, h); [[1.1, 0.02, 80, 0.55], [2, 0.038, 60, 0.8], [3.6, 0.07, 22, 0.9]].forEach(function (L, n) { var im = R.halo('255,255,255'); for (i = 0; i < L[2]; i++) { var x = ((h2(i, n + 4) * w * 1.2 + tms * L[1] * 0.45 * dpr + sin(tms / 900 + i) * 14 * dpr * (n + 1) * 0.6) % (w * 1.2)) - w * 0.1, y = (h2(i, n + 5) * h * 1.1 + tms * L[1] * dpr * (0.8 + h2(i, 6) * 0.5)) % (h * 1.1) - h * 0.05, r = L[0] * dpr; if (n) { c.globalAlpha = L[3]; c.drawImage(im, x - r * 1.6, y - r * 1.6, r * 3.2, r * 3.2); } else { c.globalAlpha = L[3]; c.fillStyle = '#fff'; c.fillRect(x, y, r * 1.3, r * 1.3); } } }); c.globalAlpha = 1; }
  if (wk === 'fog') { c.fillStyle = 'rgba(220,226,232,.2)'; c.fillRect(0, 0, w, h); for (i = 0; i < 9; i++) { var r2 = (0.3 + h2(i, 3) * 0.3) * Math.max(w, h), fx = ((h2(i, 1) * w * 1.6 + tms * (0.006 + h2(i, 4) * 0.01) * dpr) % (w * 1.6 + r2)) - r2 * 0.6; c.globalAlpha = 0.17; c.drawImage(R.halo('232,238,244'), fx - r2, h2(i, 2) * h - r2 * 0.5, r2 * 2, r2); } c.globalAlpha = 1; }
};

// ---- the marks that gifts, powers and big moments leave
R.fxDraw = function (c, cv, f, age, p, dpr, z, tms) {
  var x = p.x * dpr, y = p.y * dpr, S = z * dpr, i, a, n = 1 - age; c.save();
  if (f.k === 'flash') { var fl = age < 0.06 ? 1 : age < 0.1 ? 0.3 : Math.max(0, 0.85 - age * 2.2); c.fillStyle = 'rgba(214,224,255,' + 0.5 * fl + ')'; c.fillRect(0, 0, cv.width, cv.height); if (fl > 0) drawBolt(c, bolt(x, y, Math.max(y + 20, cv.height * 0.5), Math.round(f.x * 7 + f.y)), fl, dpr); if (!f.sp) { f.sp = 1; if (!R.photo) R.spray(R.wx(f.x) * TS + 8, f.y * TS + 6, 'hot', 26, 2.2); } c.globalCompositeOperation = 'lighter'; glow(c, x, y, 70 * S * (0.6 + fl * 0.6), '170,190,255', fl * 0.9); c.restore(); return; }
  c.globalCompositeOperation = 'lighter';
  if (f.k === 'discover' || f.k === 'build') { y -= 10 * dpr; glow(c, x, y, (14 + age * 26) * S * 0.5, '255,214,110', n * 0.7); c.lineWidth = 2.4 * dpr * n + 0.4; c.strokeStyle = 'rgba(255,232,150,' + n + ')'; c.beginPath(); c.arc(x, y, (8 + age * 44) * dpr, 0, 7); c.stroke(); for (i = 0; i < 12; i++) { a = i / 12 * TAU + age * 0.7; var r = (12 + age * (46 + h2(i, 3) * 30)) * dpr; glow(c, x + cos(a) * r, y + sin(a) * r * 0.8, 5 * dpr, i % 3 ? '255,220,120' : '255,255,255', n); } }
  else if (f.k === 'gift') { var top = Math.max(0, y - cv.height * 0.6), g = c.createLinearGradient(0, top, 0, y); g.addColorStop(0, 'rgba(255,244,200,0)'); g.addColorStop(1, 'rgba(255,236,170,' + 0.5 * n + ')'); c.fillStyle = g; c.globalAlpha = 0.24; for (i = 1; i < 7; i++) { var w5 = i / 6 * S * (1 - age * 0.4); c.beginPath(); c.moveTo(x - 5 * w5, top); c.lineTo(x + 5 * w5, top); c.lineTo(x + 11 * w5, y); c.ellipse(x, y, 11 * w5, 4 * w5, 0, 0, 3.1416); c.fill(); } c.globalAlpha = 1; glow(c, x, y, 18 * S * (0.6 + age * 0.6), '255,226,150', n * 0.8); for (i = 0; i < 16; i++) { var q = (age * 1.4 + h2(i, 7)) % 1; a = i * 2.4 + age * 5; glow(c, x + cos(a) * (3 + (1 - q) * 9) * S, y - (1 - q) * 46 * S * 0.6, 4 * dpr, i % 3 ? '255,240,180' : '180,230,255', n * sin(q * 3.14)); } }
  else if (f.k === 'grow') { glow(c, x, y, 5 * TS * S * (0.35 + age * 0.7), '130,240,110', n * 0.35); for (i = 0; i < 30; i++) { a = i * 2.4; var d = (6 + h2(i, 5) * 62) * S * Math.min(1, age * 3 + 0.2); glow(c, x + cos(a) * d, y + sin(a) * d * 0.62 - age * 30 * dpr, (3 + h2(i, 8) * 4) * dpr, i % 3 ? '150,245,110' : '255,240,150', n); } }
  else if (f.k === 'spark') { if (!f.sp) { f.sp = 1; if (!R.photo) for (i = 0; i < 12; i++) R.spark(R.wx(f.x) * TS + 8, f.y * TS + 6, 'ember', (Math.random() - 0.5) * 26, -12 - Math.random() * 22); } glow(c, x, y, 16 * S, '255,170,60', n * n * 0.7); }
  else if (f.k === 'poof') { if (!f.sp) { f.sp = 1; if (!R.photo) { R.spray(R.wx(f.x) * TS + 8, f.y * TS + 11, 'dust', 14, 0.9); R.spray(R.wx(f.x) * TS + 8, f.y * TS + 9, 'chip', 8, 1.1, '#b98a50'); } } }
  c.restore(); c.globalAlpha = 1;
};
// a phone that struggles gets a little less of everything, and gets it back when it keeps up
var dr0 = R.draw, avg = 6, hold = 0; R.draw = function () { var t = performance.now(), r = dr0.apply(this, arguments); if (!R.photo) { avg += (Math.min(60, performance.now() - t) - avg) * 0.03; if (hold > 0) hold--; else if (!R.lite && avg > 15) { R.lite = 1; hold = 600; } else if (R.lite && avg < 6) { R.lite = 0; hold = 600; } } return r; };
})();
