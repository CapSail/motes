// Motes — the people themselves. Each one is a small jointed figure, posed for whatever they are doing, painted fresh every
// frame on a fine pixel grid (R.FINE dots to one of the old ones), then given an outline and light from the side the light is on.
(function () {
'use strict';
var K = window.K, R = K.R;
R.FINE = 4;
var TAU = 6.28319, sin = Math.sin, cos = Math.cos, abs = Math.abs, lerp = K.lerp, clamp = K.clamp;
var rgb = {}, hx = function (h) { return rgb[h] || (rgb[h] = R.hex(h)); };
var shC = {}, sh = function (h, k, w) { // darker (cool) or lighter (warm), the way paint does it
  var key = h + k; if (shC[key]) return shC[key]; var c = hx(h), t = k < 1 ? [28, 20, 58] : [255, 236, 200], m = k < 1 ? (1 - k) : (k - 1);
  return (shC[key] = '#' + c.map(function (v, i) { return ('0' + Math.round(clamp(v * (k < 1 ? 1 - m * 0.55 : 1) + (t[i] - v) * m * 0.55, 0, 255)).toString(16)).slice(-2); }).join(''));
};
R.shadeOf = sh;
var warm = function (h) { return shC['w' + h] || (shC['w' + h] = '#' + hx(h).map(function (v, i) { return ('0' + Math.round(v * [0.8, 0.66, 0.64][i]).toString(16)).slice(-2); }).join('')); }; // skin goes redder in shade, never grey

// ---- the finishing pass: hard pixels, an outline in a darker shade of whatever it goes round, light on one side and shade on the other
R.own = function (o) { // what the pictures remember about somebody: hidden, so it never goes into a save
  if ('_cv' in o) return; ['_cv', '_hit', '_bw', '_was', '_f', '_sp'].forEach(function (k) { Object.defineProperty(o, k, { value: 0, writable: true, configurable: true, enumerable: false }); });
};
R.finish = function (x, w, h, o) {
  var im = x.getImageData(0, 0, w, h), d = im.data, n = w * h, A = R._fa && R._fa.length >= n ? R._fa : (R._fa = new Uint8Array(n)), i, j, X0 = w, X1 = 0, Y0 = h, Y1 = 0; o = o || {};
  for (var qy = 0; qy < h; qy++) for (var qx = 0; qx < w; qx++) { i = qy * w + qx; j = i * 4 + 3; if (d[j] === 0) { A[i] = 0; continue; } if (d[j] > 118) { A[i] = 1; d[j] = 255; if (qx < X0) X0 = qx; if (qx > X1) X1 = qx; if (qy < Y0) Y0 = qy; if (qy > Y1) Y1 = qy; } else { A[i] = 0; d[j] = 0; } }
  if (X1 < X0) { x.putImageData(im, 0, 0); return; } X0 = Math.max(1, X0 - 1); X1 = Math.min(w - 2, X1 + 1); Y0 = Math.max(1, Y0 - 1); Y1 = Math.min(h - 2, Y1 + 1); // only the part that is painted
  var lx = o.lx == null ? -1 : o.lx, L = o.light || [255, 244, 214], la = o.la == null ? 0.3 : o.la, sa = o.sa == null ? 0.2 : o.sa, ow = o.ol == null ? 0.26 : o.ol;
  for (var yy = Y0; yy <= Y1; yy++) for (var xx = X0; xx <= X1; xx++) {
    i = yy * w + xx; j = i * 4;
    if (A[i]) {
      var up = !A[i - w] || yy > 1 && !A[i - 2 * w], ls = !A[i + lx] || !A[i + lx * 2], ds = !A[i - lx] || !A[i - lx * 2], dn = !A[i + w];
      if (ls && (up || o.side)) { d[j] += (L[0] - d[j]) * la * 1.25; d[j + 1] += (L[1] - d[j + 1]) * la * 1.25; d[j + 2] += (L[2] - d[j + 2]) * la * 1.25; }
      else if (up || ls) { d[j] += (L[0] - d[j]) * la * 0.7; d[j + 1] += (L[1] - d[j + 1]) * la * 0.7; d[j + 2] += (L[2] - d[j + 2]) * la * 0.7; }
      else if (ds || dn) { d[j] *= 1 - sa; d[j + 1] *= 1 - sa; d[j + 2] *= 1 - sa * 0.8; }
    } else if (ow) {
      var q = A[i - 1] ? i - 1 : A[i + 1] ? i + 1 : A[i - w] ? i - w : A[i + w] ? i + w : -1; if (q < 0) continue; q *= 4;
      d[j] = d[q] * ow + 8; d[j + 1] = d[q + 1] * ow + 5; d[j + 2] = d[q + 2] * ow + 16; d[j + 3] = 255; // drawn after its neighbours are read: outline cells stay 0 in A
    }
  }
  x.putImageData(im, 0, 0);
};

// ---- brushes
var limb = function (x, pts, w, col, edge) {
  var go = function (ww, cc, ox, oy) { x.lineWidth = ww; x.strokeStyle = cc; x.beginPath(); x.moveTo(pts[0][0] + ox, pts[0][1] + oy); for (var i = 1; i < pts.length; i++) x.lineTo(pts[i][0] + ox, pts[i][1] + oy); x.stroke(); };
  x.lineCap = x.lineJoin = 'round'; if (edge) go(w + 0.62, edge, 0, 0); go(w, col, 0, 0);
};
var oval = function (x, cx, cy, rx, ry, col, rot) { x.fillStyle = col; x.beginPath(); x.ellipse(cx, cy, Math.max(0.05, rx), Math.max(0.05, ry), rot || 0, 0, 7); x.fill(); };
var poly = function (x, P, col) { x.fillStyle = col; x.beginPath(); x.moveTo(P[0][0], P[0][1]); for (var i = 1; i < P.length; i++) P[i].length > 2 ? x.quadraticCurveTo(P[i][0], P[i][1], P[i][2], P[i][3]) : x.lineTo(P[i][0], P[i][1]); x.closePath(); x.fill(); };
var line = function (x, a, b, c, d, w, col) { x.lineWidth = w; x.strokeStyle = col; x.lineCap = 'round'; x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); };
var knee = function (ax, ay, bx, by, l, bend) { // where the joint goes between two ends
  var dx = bx - ax, dy = by - ay, d = Math.min(l * 2 - 0.01, Math.sqrt(dx * dx + dy * dy)) || 0.01, h = Math.sqrt(Math.max(0, l * l - d * d / 4)); return [(ax + bx) / 2 + dy / d * h * bend, (ay + by) / 2 - dx / d * h * bend];
};
R.brush = { limb: limb, oval: oval, poly: poly, line: line, knee: knee };

// ---- what they are wearing, worked out from what they have made
R.outfit = function (a) {
  if (a.fit) return a.fit;
  var W = K.W, on = W && W.richOn && W.t ? function (k) { return W.richOn[k] > W.t; } : function () { return false; }, wears = function (id) { return !!(a.worn && a.worn.some(function (w) { return w.id === id; })); }, knows = function (r) { return !!(a.recipes && a.recipes[r]); }, holds = function (id) { return !!(a.inv && a.inv.some(function (i) { return i.id === id; })); };
  var cloth = W && K.has && a.recipes && W.agents && (K.has(W, 'cloth') || K.has(W, 'quilt')), T = W && a.y != null && W.temp != null ? K.tempAt(W, a.y) : 15;
  return { tier: cloth ? 2 : knows('leather') || knows('basket') && knows('hut') ? 1 : 0, cloak: wears('cloak'), crown: wears('crown'), neck: wears('necklace'), sandals: wears('sandals'), wool: on('wool'), down: on('feather'), staff: on('black'), frame: on('float'), paint: on('paint') || knows('paint'), pack: holds('basket') || holds('cart'), cold: T < 5 || !!(W && a.y != null && K.seasonAt(W, a.y) === 3), day: W && W.t ? W.t / K.DAY : 0 };
};

// ---- what the body is doing
var TWO = { chop: 1, mine: 1, dig: 1 };
R.pose = function (a, tms) {
  var act = a.act, k = act && act.k, lk = k === 'lact' ? act.lk : null, id = a.idn || 0, t = tms + id * 777, br = sin(t / 850), P = { hip: -7.12, x: 0, lean: 0, tilt: 0, br: br, view: 0, near: null, far: null, hn: null, hf: null, sit: 0, sw: sin(t / 1300) * 0.25, mouth: 0, tool: null, eyes: 1, look: 0 }, q, u;
  var mv = (k === 'move' || k === 'hunt') && a.path && a.path.length;
  P.near = [-0.95, 0]; P.far = [1.05, -0.15]; P.hn = [-0.7, 1.6 + br * 0.1]; P.hf = [1.1, 1.4]; // hands are measured from the shoulder line, feet from the ground
  if (a.asleep || a.down) { P.eyes = 0; P.hn = [0.5, 4.6]; P.hf = [0.8, 4.3]; P.near = [-0.2, 0]; P.far = [0.5, -0.4]; return P; }
  if (mv) {
    var ph = a.walk || 0, run = k === 'hunt', A = run ? 3.5 : 2.7, c0 = cos(ph), s0 = sin(ph), n0 = a.path[0], vx = n0[0] - a.x, vy = n0[1] - a.y;
    P.view = abs(vy) > abs(vx) * 1.7 ? (vy < 0 ? 2 : 1) : 0; if (P.view) A *= 0.45; // going away or coming closer: the steps are seen end on
    P.near = [c0 * A * (P.view ? 0.25 : 1) + (P.view ? -1.1 : 0), -Math.max(0, -s0) * (run ? 2.4 : 1.7)]; P.far = [-c0 * A * (P.view ? 0.25 : 1) + (P.view ? 1.1 : 0), -Math.max(0, s0) * (run ? 2.4 : 1.7)];
    P.hip += -0.1 + (1 - abs(c0)) * 0.1 + abs(c0) * 0.55; P.lean = run ? 0.3 : 0.1; if (P.view) P.lean = 0; P.bob = abs(c0);
    // the arms swing from the shoulder, opposite the legs; end on, the one coming forward only looks shorter
    var aw = c0 * (run ? 0.85 : 0.52), hang = function (th, up) { var r = 5.45 - (th > 0 ? th * 0.9 : 0); return [sin(th) * r + (up ? 0.25 : 0.1), cos(th) * r]; };
    if (P.view) { P.hn = [-0.55, 5.1 - Math.max(0, -c0) * 0.9]; P.hf = [0.55, 5.1 - Math.max(0, c0) * 0.9]; } else { P.hn = hang(-aw + 0.06, 0); P.hf = hang(aw + 0.06, 1); }
    P.sw = -0.9 - s0 * 0.3; P.go = 1;
    if (run && !act.fetch && act.pk !== 'crab') { if (P.view) { P.hn = [-2.3, 3.1]; P.tool = { spec: 'hunt', ang: -1.35, hand: 0 }; } else { P.hn = [0.5 - c0 * 0.5, 3.9]; P.tool = { spec: 'hunt', ang: -0.12, hand: 0 }; } P.brow = -1; } // the spear hangs low in a long arm
    return P;
  }
  P.hn = [0.05, 5.2 + br * 0.1]; P.hf = [0.75, 5.1 + br * 0.1];
  var crouch = function (d, l) { P.hip = -7.1 + d; P.lean = l; P.near = [-1.7, 0]; P.far = [1.9, 0]; }, seat = function () { P.sit = 1; P.hip = -1.9; P.near = [3.9, -0.1]; P.far = [4.6, -0.3]; P.lean = -0.05; }, kneel = function (l) { P.kneel = 1; P.hip = -3.6; P.near = [-3.1, 0]; P.far = [1.9, 0]; P.lean = l == null ? 0.22 : l; };
  var swing = function (spec, per, low) { // up slowly, down fast, and a jolt when it lands
    q = (t / per) % 1; u = q < 0.55 ? 1 - Math.pow(1 - q / 0.55, 2) : q < 0.68 ? 1 - Math.pow((q - 0.55) / 0.13, 2) : 0; var an = lerp(low ? 1.15 : 0.55, -1.95, u), rr = 4.5; P.lean = lerp(0.3, -0.12, u); P.hip = -7.1 + (1 - u) * (low ? 1.3 : 0.7); P.near = [-1.9, 0]; P.far = [2, 0];
    P.hf = [cos(an) * rr, sin(an) * rr + 0.5]; P.hn = [cos(an - 0.22) * (rr - 1), sin(an - 0.22) * (rr - 1) + 0.7]; P.tool = { spec: spec, ang: an - 0.25, hand: 1 }; P.hit = q > 0.66 && q < 0.8 ? 1 : 0; P.brow = -0.6; P.look = 0.4;
  };
  var hands = function (f, y, sp) { P.hn = [2.5 + sin(t / sp) * 0.55, y + cos(t / sp) * 0.45]; P.hf = [f - sin(t / sp) * 0.5, y - cos(t / sp) * 0.55]; P.look = 0.6; };
  if (k === 'hunt' && !act.fetch && act.pk !== 'crab') { // aim, then the whole body goes after it
    if (act.aim != null && act.aim <= 6) { P.hn = [4.3, 0.4]; P.hf = [-2.2, 3.6]; P.lean = 0.32; P.hip = -6.6; P.near = [-2.6, 0]; P.far = [2.6, 0]; }
    else { q = act.aim != null ? clamp((16 - act.aim) / 6, 0, 1) : 0.55 + br * 0.1; P.hn = [lerp(0.4, -2.9, q), lerp(3.6, 0.5, q)]; P.hf = [lerp(2, 3.8, q), lerp(3.4, 0.4, q)]; P.lean = lerp(0.12, -0.14, q); P.hip = -6.8; P.near = [-2.2, 0]; P.far = [2.1, 0]; P.tool = { spec: 'hunt', ang: lerp(-0.12, 0.06, q), hand: 0 }; }
    P.brow = -1; P.look = 0.5; return P;
  }
  if (k === 'bow') { u = sin(clamp((act.q || 0), 0, 1) * 3.14); P.lean = 0.12 + u * 0.72; P.hip = -7.1 + u * 0.5; P.hn = [1.7, 2.6 + u * 0.8]; P.hf = [1.5, 2.9 + u * 0.8]; P.near = [-0.9, 0]; P.far = [0.9, 0]; P.tilt = u * 0.25; return P; } // a slow bow, hands together
  if (k === 'guard') { P.hn = [2.5, 2.2 + br * 0.06]; P.hf = [0.6, 5.1]; P.tool = { spec: 'hunt', ang: -1.53, hand: 0 }; P.near = [-1.3, 0]; P.far = [1.3, 0]; return P; } // spear upright, going nowhere
  if (k === 'hunt' && act.fetch && !act.kneel) return P;
  if (k === 'gather' || k === 'hunt') {
    var src = act.src || {}, sk = act.st && act.st.k || '', tall = /^tree|bamboo|banana|vines|beehive/.test(sk);
    if (src.tool && K.hasTool && a.inv && K.hasTool(a, src.tool)) swing(src.tool, 760, !tall);
    else if (tall) { q = sin(t / 260); P.hf = [3.9, -3.3 + q * 0.6]; P.hn = [4.3, -1.5 - q * 0.7]; P.lean = 0.06; P.look = -0.8; P.near = [-1.2, 0]; }
    else { kneel(0.38); hands(3.6, 4.3, 190); }
  } else if (k === 'till' || k === 'plant') { if (a.inv && K.hasTool && K.hasTool(a, 'dig')) swing('dig', 820, 1); else { kneel(0.42); hands(3.6, 4.4, 210); } }
  else if (k === 'craft' || k === 'try' || k === 'store' || k === 'retrieve') { kneel(0.24); q = (t / 420) % 1; hands(3.5, 3.4, 150); if (k === 'craft') { P.hf = [3.4, q < 0.6 ? lerp(3.6, 0.8, q / 0.6) : lerp(0.8, 3.7, (q - 0.6) / 0.4)]; P.hn = [3, 4.1]; P.hold = act.rid || (act.st && act.st.rid); P.hit = q > 0.94; } if (k === 'try') P.brow = 0.7; }
  else if (k === 'repair' || lk === 'raise' || lk === 'pitch' || lk === 'clear') { q = sin(t / 150); P.hf = [3.9, -2.4 + q * 0.9]; P.hn = [4.3, -1.3 - q * 0.5]; P.look = -0.6; P.near = [-1.6, 0]; P.far = [1.6, 0]; P.lean = 0.1; if (lk === 'raise') { P.hip += 0.8 + q * 0.6; P.lean = 0.18; } }
  else if (k === 'eat') { q = 0.5 + 0.5 * sin(t / 330); P.hf = [lerp(2.9, 2.5, q), lerp(2.6, -2.5, q)]; P.hn = [1.6, 3.2]; P.eat = act.i || act.st && act.st.i; P.mouth = q > 0.72 ? 2 : sin(t / 90) > 0 ? 3 : 0; }
  else if (k === 'drink' || k === 'fill') { kneel(0.5); q = 0.5 + 0.5 * sin(t / 520); P.hf = [3, lerp(4.8, -1, q)]; P.hn = [2.6, lerp(4.8, -0.8, q)]; P.lean = lerp(0.5, 0.12, q); P.mouth = q > 0.8 ? 2 : 0; }
  else if (k === 'fish') { P.hf = [3.2, 1.2 + br * 0.2]; P.hn = [1.8, 2.2 + br * 0.2]; P.tool = { spec: 'fish', ang: -0.75 + br * 0.03, hand: 1 }; P.near = [-1.7, 0]; P.far = [1.6, 0]; P.lean = -0.04; P.look = 0.4; }
  else if (k === 'warm' || k === 'relight' || k === 'fuel') { if (k === 'warm') { seat(); P.hf = [3.7, 1 + br * 0.3]; P.hn = [3.2, 1.6 - br * 0.3]; } else { kneel(0.35); hands(3.5, 3.6, 110); } }
  else if (k === 'play') { if (/drum/.test(act.i || act.st && act.st.i || '')) { seat(); hands(3.2, 2.6, 95); } else { P.hf = [2.9, -1.1]; P.hn = [2.2, -0.9]; P.mouth = 2; P.flute = 1; } P.tilt = sin(t / 420) * 0.14; P.sw = sin(t / 420) * 0.7; }
  else if (k === 'phone') { P.hf = [2.7, 0.5 + br * 0.15]; P.hn = [0.05, 5.15]; P.look = 0.75; P.tilt = 0.1; P.phone = 1; }
  else if (k === 'watch') { P.hf = [1.9, -1]; P.hn = [1.4, 2.9]; P.brow = 0.7; P.tilt = 0.1; P.look = 0.2; }
  else if (k === 'offer') { kneel(-0.05); P.hf = [3.6, -3.5 + br * 0.3]; P.hn = [4.2, -2.5 + br * 0.3]; P.look = -1; }
  else if (k === 'tend' || k === 'snare') { kneel(0.36); hands(3.6, 3.6, 300); }
  else if (lk === 'dance') { q = t / 250; P.hf = [2.8 + sin(q) * 0.8, -3 + cos(q * 2) * 1.3]; P.hn = [-2.6 + sin(q) * 0.8, -2.6 - cos(q * 2) * 1.3]; P.near = [-1.2 + sin(q) * 0.9, -Math.max(0, sin(q)) * 1.6]; P.far = [1.4 + sin(q) * 0.6, -Math.max(0, -sin(q)) * 1.6]; P.hip = -7.1 + abs(cos(q)) * 0.8; P.lean = sin(q) * 0.16; P.tilt = -sin(q) * 0.14; P.sw = -sin(q) * 1.6; P.mouth = 2; P.view = 1; }
  else if (/^(sit|pet|feed|feast|story|read)$/.test(lk || '')) { seat(); P.hn = [2.6, 3.4 + br * 0.15]; P.hf = [3, 3 + br * 0.15]; if (lk === 'feed') P.hf = [4.6, 3.2]; if (lk === 'feast') { q = 0.5 + 0.5 * sin(t / 380); P.hf = [2.6, lerp(3, -2.4, q)]; P.mouth = q > 0.7 ? 2 : 1; } if (lk === 'read') { P.hf = [4, 0.6 + sin(t / 400)]; P.look = 0.2; } if (lk === 'pet') hands(3.2, 3.2, 420); }
  else if (lk === 'stars') { P.hn = [1.5, 3.7 + br * 0.1]; P.hf = [1.5, 3.2 + br * 0.1]; }
  else if (/^(snowman|sandcastle|fold|reap|mail)$/.test(lk || '')) { kneel(0.36); hands(3.6, 3.8, 200); }
  else if (lk === 'skim') { q = (t / 900) % 1; u = q < 0.5 ? q * 2 : q < 0.62 ? 1 - (q - 0.5) / 0.12 : 0; P.hf = [lerp(4.4, -3.2, u), lerp(1.4, 2.2, u)]; P.lean = lerp(0.24, -0.2, u); P.near = [-2.2, 0]; P.far = [2.2, 0]; }
  else if (lk === 'hug' || lk === 'vow') { P.hf = [3.8, 0.6 + br * 0.1]; P.hn = [3.4, 1.3]; P.eyes = lk === 'hug' ? 0 : 1; P.mouth = 1; P.lean = 0.07; }
  else if (lk === 'kite') { P.hf = [3.8, -2.7 + br * 0.5]; P.hn = [4, -0.7]; P.look = -1; P.mouth = 1; }
  else if (a.say && K.W && K.W.t - (a.say.t || 0) < 80 || k === 'talk') { q = t / 260; P.hf = [2.9 + sin(q) * 0.5, 1 + sin(q * 1.4) * 1.1]; P.hn = [0.05, 5.15]; P.mouth = sin(t / 75) > 0 ? 2 : 0; P.tilt = sin(q * 0.6) * 0.06; }
  else if (K.W && K.W.t && a.needs && a.needs.warmth < 0.25) { P.hf = [-0.6, 1.4 + sin(t / 28) * 0.12]; P.hn = [1.9, 1.7 + sin(t / 28) * 0.12]; P.x = sin(t / 28) * 0.12; P.brow = 0.8; }
  else if (a.needs && a.needs.energy < 0.18) { P.lean = 0.16; P.look = 0.8; P.tired = 1; }
  else { q = (t / 5200) % 1; if (q > 0.72 && q < 0.86) { P.hf = [2.9, -2.5 + sin(t / 120) * 0.2]; P.tilt = 0.08; } else if (q < 0.2) P.look = 0; P.x = sin(t / 2100) * 0.25; if (q > 0.4 && q < 0.7) { P.view = 1; P.hn = [-0.5, 5.1 + br * 0.1]; P.hf = [0.5, 5.1 + br * 0.1]; } }
  return P;
};

// ---- the years: hair goes grey, backs bend. 0 is new, 1 is the end of a life
R.ageOf = function (a) { if (a.ageF != null) return a.ageF; var W = K.W, p = a.pid && W && W.folk && K.Folk.by(W, a.pid); return p ? clamp((W.t - p.b) / K.DAY / 106, 0, 0.94) : 0; }; // the first two grow old like anybody, and at a hundred they stop there
var blend = function (h, t, k) { var A = hx(h), B = hx(t); return '#' + A.map(function (v, i) { return ('0' + Math.round(lerp(v, B[i], k)).toString(16)).slice(-2); }).join(''); }, grey = function (h, ag) { var k = Math.round(clamp((ag - 0.62) / 0.28, 0, 1) * 8) / 8; return k ? blend(h, '#bdb8b0', k * 0.92) : h; }, wc = {}, worn = function (h) { return wc[h] || (wc[h] = blend(h, '#6e5c48', 0.42)); };
var hat = function (x, F, back) {
  if (F.hat > 3) { var q; // the age of crowns: veil, felt cap, helmet, crown, circlet
    if (F.hat === 4) { var vc = F.band; if (back) poly(x, [[-3.6, -1], [-3.8, -4.4, 0, -4.7], [3.8, -4.4, 3.6, -1], [4, 3, 3.4, 5], [-3.4, 5], [-4, 3, -3.6, -1]], vc); else { poly(x, [[-1.2, -3.2], [-4.6, -3.8, -4.2, 0.6], [-4.4, 3.4, -3.9, 4.8], [-1.9, 4.2], [-2.4, 1, -1.7, -1.2], [0.6, -2.6, 3.3, -1.5], [3, -4.7, -1.2, -4.5]], vc); line(x, -3.4, -0.6, -3.2, 4, 0.35, sh(vc, 0.7)); } line(x, -3.4, -2.2, 3.2, -2.1, 0.7, F.trim); return; }
    if (F.hat === 5) { poly(x, [[-3.5, -1.5], [-4.4, -4.6, -0.6, -5.2], [3.4, -5, 3.4, -1.7]], F.band); poly(x, [[-3.4, -2.6], [-6, -3.4, -5.4, -0.6], [-4.4, -1.2, -3.4, -1.2]], sh(F.band, 0.7)); line(x, -3.6, -1.6, 3.6, -1.8, 1.05, sh(F.band, 0.55)); line(x, 1.6, -2.2, -0.6, -6.4, 0.45, F.trim); return; }
    if (F.hat === 6) { poly(x, [[-3.6, 0.2], [-3.9, -4, 0, -5.2], [3.9, -4, 3.6, 0.2], [2.6, -0.9], [-2.4, -0.9]], '#9aa0a8'); line(x, -2, -3.4, 0.4, -4.4, 0.7, '#d5dae0'); line(x, -3.7, -1.2, 3.7, -1.2, 0.9, '#6a7078'); if (!back) line(x, 1.7, -1.1, 1.8, 1.1, 0.7, '#7d838b'); return; }
    if (F.hat === 9) { poly(x, [[-2.9, -1.6], [-2.8, -4.7, 0, -4.9], [2.8, -4.7, 2.9, -1.6]], F.band); poly(x, [[-5.2, -2.7], [-2, -0.7, 0, -1.2], [2.4, -0.6, 5.4, -2.6], [3, -4, 0.4, -2.6], [-2.6, -4.2, -5.2, -2.7]], sh(F.band, 0.6)); line(x, -4.8, -2.7, 0, -1.5, 0.4, F.trim); line(x, 0, -1.5, 5, -2.6, 0.4, F.trim); return; }
    if (F.hat === 10) { if (back) poly(x, [[-3.6, 0.4], [-4.2, -4.6, 0, -4.8], [4.2, -4.6, 3.6, 0.4], [0, 2.4, -3.6, 0.4]], F.band); else { poly(x, [[-1.6, 0.8], [-4.8, 1.2, -4.3, -2.2], [-3.4, -5.2, 0.4, -4.8], [3.2, -4.4, 3.5, -1.9], [0.6, -2.8, -1.4, -1.8], [-2, -0.6, -1.6, 0.8]], F.band); line(x, -2.4, 1, -0.6, -2.4, 0.5, sh(F.band, 0.72)); line(x, -0.6, -2.4, 3.4, -1.9, 0.6, F.trim); } return; }
    if (F.hat === 11) { poly(x, [[-2.5, -1.9], [-2.9, -7.2], [2.9, -7.2], [2.5, -1.9]], F.band); line(x, -2.8, -7.1, 2.8, -7.1, 0.5, sh(F.band, 1.5)); line(x, -2.5, -2.7, 2.5, -2.7, 0.9, F.trim); line(x, -4.4, -1.8, 4.4, -1.8, 0.85, sh(F.band, 0.7)); line(x, -1.6, -6.5, -1.4, -3.4, 0.4, sh(F.band, 1.8)); return; } // the tall hat
    if (F.hat === 12) { if (back) poly(x, [[-3.5, 1.4], [-4.3, -4.4, 0, -4.9], [4.3, -4.4, 3.5, 1.4], [0, 2.8, -3.5, 1.4]], F.band); else { poly(x, [[-0.6, 1.6], [-4.6, 2, -4.4, -1.6], [-3.8, -5.2, 0.4, -5], [3.6, -4.8, 4.4, -2.6], [2.6, -3, 0.2, -2.2], [-1.2, -1, -0.6, 1.6]], F.band); line(x, -0.6, 1.5, 0.1, -2.1, 0.7, sh(F.band, 0.7)); line(x, 0.1, -2.1, 4.3, -2.7, 0.7, sh(F.band, 0.7)); line(x, -0.8, 1.6, 0.6, 3.4, 0.5, F.trim); oval(x, -3, -3.4, 0.9, 0.9, F.trim); } return; } // a bonnet
    if (F.hat === 13) { poly(x, [[-3.7, -1.7], [-4.6, -4.2, -0.8, -4.6], [3.4, -4.6, 3.8, -2.2], [0, -2.5, -3.7, -1.7]], F.band); if (!back) line(x, 1.2, -2, 5, -1.7, 0.95, sh(F.band, 0.6)); line(x, -2.6, -3.5, 1.6, -4, 0.35, sh(F.band, 1.35)); return; } // a flat cap
    if (F.hat === 14) { poly(x, [[-2.9, -2], [-3, -5.2, -1.4, -5.4], [0.2, -4.6, 1.6, -5.5], [3, -5, 2.9, -2]], F.band); line(x, -2.9, -2.5, 2.9, -2.6, 0.9, sh(F.band, 0.5)); poly(x, [[-4.6, -1.5], [-2.6, -2.5], [2.8, -2.6], [4.9, -1.3], [2.6, -1.6], [-2.6, -1.4]], sh(F.band, 0.8)); return; } // a soft hat with a dent in it
    if (F.hat === 15) { if (back) poly(x, [[-3.5, 1.6], [-4.2, -4.2, 0, -4.8], [4.2, -4.2, 3.5, 1.6], [0, 2.4, -3.5, 1.6]], F.band); else { poly(x, [[-3.6, 1.2], [-4.4, -4.2, 0, -4.9], [3.8, -4.6, 3.9, -1.1], [1.4, -1.9, -0.8, -1.3], [-1.9, -0.4, -2, 1.4]], F.band); line(x, -3.7, -1.6, 3.7, -2.2, 0.9, F.trim); oval(x, -2.6, -1.9, 1, 1, F.trim); } return; } // a bell of felt, down to the ears
    if (F.hat === 16) { poly(x, [[-3.4, -1.7], [-3.5, -4.9, 0, -5], [3.2, -4.8, 3.3, -1.9]], F.band); if (!back) poly(x, [[1.6, -2.7], [6, -2], [5.8, -1.2], [1.4, -1.6]], sh(F.band, 0.7)); else line(x, -1, -2, 1, -2, 0.5, sh(F.band, 0.6)); line(x, -3.3, -1.8, 3.2, -2, 0.4, sh(F.band, 0.7)); oval(x, 0, -4.9, 0.4, 0.3, sh(F.band, 1.4)); return; } // a cap with a peak
    if (F.hat === 17) { poly(x, [[-3.5, -1], [-4, -5.2, 0, -5.5], [3.8, -5.2, 3.5, -1.5]], F.band); line(x, -3.5, -1.3, 3.5, -1.8, 1.4, sh(F.band, 0.75)); oval(x, 0, -5.7, 1.1, 1, sh(F.band, 1.4)); return; } // knitted, by somebody who loves them
    if (F.hat === 18) { x.strokeStyle = '#2c3038'; x.lineWidth = 0.7; x.beginPath(); x.arc(-0.3, -0.4, 3.9, 3.5, 6); x.stroke(); oval(x, back ? -3.4 : -1.3, 0.6, 1.1, 1.4, '#2c3038'); oval(x, back ? 3.4 : -1.2, 0.6, 0.6, 0.8, F.band); return; } // music, for one
    var big = F.hat === 7, y1 = -1.9; poly(x, [[-3.4, y1 + 0.5], [-3.7, y1 - (big ? 3.6 : 1)], [-1.9, y1 - (big ? 1.6 : 0.8)], [0, y1 - (big ? 4.5 : 2)], [1.9, y1 - (big ? 1.6 : 0.8)], [3.7, y1 - (big ? 3.6 : 1)], [3.4, y1 + 0.5]], '#e8b93c'); line(x, -3.3, y1 + 0.2, 3.3, y1 + 0.2, 0.9, '#b07f1e'); line(x, -3.2, y1 - 0.4, 3.2, y1 - 0.4, 0.35, '#ffe9a0'); if (big) for (q = -1; q < 2; q++) oval(x, q * 2, y1 + 0.1, 0.5, 0.5, q ? '#3f8fc8' : '#c8384a'); return; } // what a people puts on its head tells you who they are from a long way off
  var c = F.band, d = sh(c, 0.6); if (F.hat === 1) { line(x, -3.1, -1.35, 3, -1.7, 1, d); line(x, -3.1, -1.5, 3, -1.85, 0.6, c); line(x, -3.1, -1.2, -4.2, 0.9, 0.6, c); }
  else if (F.hat === 2) { poly(x, [[-3.6, 1.8], [-4.2, -3.6, 0, -4.4], [3.9, -4, 3.4, -1.2], [1.6, -2.6, -0.8, -2.1], [-2.2, -1, -2.2, 2.4]], d); poly(x, [[-3.2, 1.4], [-3.8, -3.3, 0, -4], [3.4, -3.7, 3, -1.6], [1.4, -2.9, -1, -2.4], [-2.5, -1.2, -2.6, 1.8]], c); }
  else { poly(x, [[-2.6, -1.9], [-2.2, -4.9, 0, -5.1], [2.2, -4.9, 2.6, -1.9]], c); line(x, -4.6, -1.7, 4.6, -1.9, 0.95, d); line(x, -2.4, -2.4, 2.4, -2.5, 0.5, F.trim || '#c9ac74'); }
};
var apc = {}, apart = function (h, skin) { // cloth never passes for skin, whatever the dye fades to
  var k = h + skin; if (apc[k]) return apc[k]; var A = hx(h), B = hx(skin), d = abs(A[0] - B[0]) + abs(A[1] - B[1]) + abs(A[2] - B[2]); return (apc[k] = d > 150 ? h : A[0] + A[1] + A[2] > 270 ? blend(h, '#2f4a48', 0.6) : blend(h, '#c9b48c', 0.6)); };
var kid0 = function (a) { return a.kid > 0; };
// ---- painting one of them, facing right, feet at nought
R.figure = function (x, a, P, F, tms) {
  var L = a.look, H = L.h || 1, fem = L.fem, id = a.idn || 0, dn = a.down, ag = R.ageOf(a),  g = function (h) { return dn ? sh(greyH(h), 1) : h; };
  var gst = a.gh || {}, pale = gst.fly || gst.eyes > performance.now() || gst.spin > tms, skin = pale ? blend(g(L.skin), '#b9c6b4', 0.62) : g(L.skin), skD = warm(skin), skL = sh(skin, 1.3), hair = g(grey(L.hair, ag)), hrD = sh(hair, 0.55), hrL = sh(hair, 1.55), s0 = L.shirt, d0 = hx(s0), d1 = hx(L.skin);
  if (abs(d0[0] - d1[0]) + abs(d0[1] - d1[1]) + abs(d0[2] - d1[2]) < 90) s0 = sh(s0, 0.45);
  var bareM = !fem && F.tier < 1 && !kid0(a) && !F.cold, top0 = bareM ? blend(worn(s0), '#6b4a2e', 0.7) : worn(s0), top = g(apart(top0, L.skin)), tpD = sh(top, 0.58), tpL = sh(top, 1.35), trim = g(F.trim || (F.tier > 1 ? '#c9ac74' : '#a98a5a')), hide = g(F.tier ? '#6d4a30' : '#7d5a3c'), hdD = sh(hide, 0.6), ink = '#241a2c', back = P.view === 2, front = P.view === 1;
  var hipX = P.x || 0, hipY = P.hip < -5 ? P.hip - 1.1 : P.hip, kid = a.kid || 0, hs = lerp(0.85, 1.14, kid), ls = P.lean, tl = fem ? 5.3 : 5.7, shX = hipX + sin(ls) * tl, shY = hipY - cos(ls) * tl, br = P.br * 0.12, wS = front || back ? (fem ? 2.05 : 2.65) : (fem ? 1.5 : 1.95); if (kid) wS *= 1 - kid * 0.16; if (ag > 0.72) ls += (ag - 0.72) * 0.7;
  var HX = shX + sin(ls * 0.7) * 3.4 + (P.look > 0 ? P.look * 0.4 : 0), HY = shY - 0.45 - 3.2 * hs - br * 0.6 + (P.look > 0 ? P.look * 0.5 : 0), tilt = ls * 0.35 + P.tilt + P.look * 0.16, drag = P.sw || 0;
  x.save(); x.scale(H, H);
  // --- behind everything: cape, hair down the back, pack
  var cape = F.cloak || F.down || F.wool && P.go, cc = g(F.down ? '#e9e6dc' : F.cape && F.cloak ? F.cape : F.cloak ? '#8a5a33' : '#d8cdb8'), cd = sh(cc, 0.6);
  var drawCape = function () {
    var fl = drag * 1.5 + sin(tms / 260 + id) * (P.go ? 0.7 : 0.25), bot = Math.min(-0.9, hipY + (P.sit || P.kneel ? 1.6 : 4.6)), bx = back ? 0 : -1.4;
    poly(x, [[shX - wS - 0.5, shY + 0.1], [shX + (back ? wS + 0.5 : 0.8), shY + 0.1], [shX + (back ? 3.1 : 0.9), hipY, hipX + (back ? 3.2 : 0.7), bot], [hipX + bx + fl * 0.6, bot + 0.9, hipX - 3 + fl, bot - 0.1], [shX - 2.9 + fl * 0.3, hipY - 1, shX - wS - 0.5, shY + 0.1]], cc);
    for (var i = 0; i < 3; i++) line(x, shX - 1.2 + i * (back ? 1.2 : 0.55), shY + 1.8, hipX - 1.9 + fl * 0.8 + i * (back ? 1.7 : 0.9), bot - 0.6, 0.28, cd);
    if (F.down) for (i = 0; i < 7; i++) oval(x, shX - 2.2 + fl * (i % 3) * 0.2 + (i % 2) * 1.6, shY + 1.4 + i * 0.9, 0.75, 0.4, sh(cc, i % 2 ? 0.8 : 1.2), 0.5);
  };
  var longHair = function () {
    if (!(fem || L.style === 1) || L.style === 4) return; var fl = drag * 1.25 + sin(tms / 420 + id * 2) * 0.3, ln = 5 * hs, bx = back ? 0 : -0.8;
    poly(x, [[HX - 3.4, HY - 1.6], [HX - 4 + fl * 0.3, HY + 2.6, HX - 3.5 + fl, HY + ln], [HX - 2 + fl + bx, HY + ln + 1.3, HX + (back ? 2.8 : 0.2) + fl * 0.8, HY + ln - 0.5], [HX + (back ? 3.9 : 1), HY + 2, HX + (back ? 3.4 : 1.6), HY - 1.6]], back ? hair : hrD);
    line(x, HX - 2.9, HY + 0.6, HX - 2.7 + fl * 0.8, HY + ln - 0.7, 0.7, hair); line(x, HX - 1.6, HY + 1.4, HX - 1.5 + fl * 0.9, HY + ln - 0.2, 0.55, hair); if (back) { line(x, HX + 0.6, HY + 1.5, HX + 0.4 + fl * 0.9, HY + ln, 0.35, hrD); line(x, HX + 2.2, HY + 1, HX + 1.8 + fl * 0.8, HY + ln - 0.8, 0.35, hrD); line(x, HX - 2.1, HY + 1, HX - 2.2 + fl * 0.8, HY + ln - 0.4, 0.35, hrD); line(x, HX - 0.8, HY - 1.6, HX - 0.8 + fl * 0.7, HY + ln - 1.6, 0.45, hrL); }
  };
  if (!back) { if (cape) drawCape(); longHair(); }
  var pack = function () { if (!F.pack && !F.frame || a.asleep || dn) return; var px = back ? shX : shX - wS - 1.5; if (F.frame) { line(x, px - 1.1, shY - 1.2, px - 1.1, hipY + 0.4, 0.55, g('#d8c8a0')); line(x, px + (back ? 1.6 : 0.6), shY - 1.2, px + (back ? 1.6 : 0.6), hipY + 0.4, 0.55, g('#c0ac80')); } oval(x, px, shY + 2.8, back ? 2.4 : 1.65, 2.6, g('#a87c44')); oval(x, px, shY + 1, back ? 2.4 : 1.65, 0.75, g('#6d4a26')); for (var i = 0; i < 3; i++) line(x, px - 1.4, shY + 2 + i, px + (back ? 1.9 : 1.2), shY + 2.2 + i, 0.24, g('#d8b070')); oval(x, px - 0.3, shY + 0.7, 0.8, 0.6, g('#7fae52')); };
  if (!back) pack();
  // --- legs
  var leg = function (f, far) {
    var hx0 = hipX + (front || back ? (far ? 0.95 : -0.95) : (far ? 0.5 : -0.3)), hy0 = hipY + 0.2, fy = Math.min(-0.55, f[1] - 0.55), kn = P.kneel && !far ? [hipX + 0.7, -0.9] : knee(hx0, hy0, f[0], fy, P.sit ? 3 : 3.85, P.sit ? 1 : front || back ? 0.12 : 1);
    var hs1 = F.hose && g(F.hose), bare = (fem || F.tier < 1) && !hs1, c1 = bare ? (far ? skD : skin) : hs1 ? (far ? sh(hs1, 0.62) : hs1) : far ? hdD : hide, w = fem ? 1.6 : 1.95;
    limb(x, [[hx0, hy0], kn, [f[0], fy]], w, c1, sh(c1, 0.4)); if (bare) line(x, hx0 + 0.2, hy0 + 1, kn[0] + 0.3, kn[1], 0.4, far ? skin : skL);
    var ax = f[0], boot = F.sandals || F.tier > 0; if (F.cold && F.tier && !F.mod) limb(x, [[lerp(kn[0], ax, 0.45), lerp(kn[1], fy, 0.45)], [ax, fy]], w + 0.5, g('#b79a72'), hdD);
    var toe = P.kneel && !far ? -0.9 : front || back ? 0 : 0.75; oval(x, ax + toe * 0.7, fy + 0.05, front || back ? 1 : 1.45, 0.72, boot ? g(F.shoe ? sh(F.shoe, far ? 0.75 : 1) : far ? '#4a3020' : '#5e3d28') : far ? skD : skin); if (F.sandals) line(x, ax - 0.4, fy - 1.1, ax + 0.7, fy - 0.3, 0.35, g('#c9a66b')); if (boot && !F.sandals && !F.mod) line(x, ax - 0.7, fy - 1, ax + 0.7, fy - 1, 0.5, trim);
  };
  // --- arms: the hand target is measured from the shoulder
  var TL = P.tool && a.inv && (K.hasTool && K.hasTool(a, P.tool.spec) || P.tool.spec === 'hunt' && a.inv.find(function (i) { return K.ITEMS[i.id].tool && K.ITEMS[i.id].tool.hunt; }));
  var drawTool = function (hX, hY) { if (!TL) return; x.save(); x.translate(hX, hY); x.rotate(P.tool.ang); R.toolArt(x, TL.id, P.tool.spec); x.restore(); };
  var end = front || back, ARM = 2.85, aW = (fem ? 1.25 : 1.5) * (1 - kid * 0.12);
  var arm = function (h, far) {
    var sx = shX + (end ? (far ? 1 : -1) * (wS - (fem ? 0 : 0.2)) : far ? 0.75 : -0.45), sy = shY + (end ? 1.15 : 1), dd = Math.sqrt(h[0] * h[0] + h[1] * h[1]) || 0.01, rc = Math.min(1, ARM * 2 / dd), hX = sx + h[0] * rc + (end && h[1] > 2 ? (far ? 1 : -1) * (fem ? 0.75 : 0.35) : 0), hY = sy + h[1] * rc; dd *= rc;
    var jut = Math.min(end ? 0.5 + Math.max(0, 2 - h[1]) * 0.4 : 1.6, Math.sqrt(Math.max(0, ARM * ARM - dd * dd / 4))), el = knee(sx, sy, hX, hY, Math.sqrt(dd * dd / 4 + jut * jut), end && far ? 1 : -1); // a bent arm points partly at us, so the elbow never sticks out like a wing
    if (end && h[1] < 0) el = [(sx + hX) / 2 + (far ? 1 : -1) * 0.5, Math.max(sy, hY) + 0.35];
    var c1 = far ? skD : skin, ed = sh(skin, 0.36), w = aW, wf = w * 0.84, at = function (u) { return u < 1 ? [lerp(sx, el[0], u), lerp(sy, el[1], u)] : [lerp(el[0], hX, u - 1), lerp(el[1], hY, u - 1)]; }, an = Math.atan2(hY - el[1], hX - el[0]);
    if (TL && P.tool.hand === (far ? 1 : 0)) drawTool(hX, hY);
    // the outline first, then the upper arm, the slimmer forearm and the hand, so that it reads as one arm
    oval(x, hX + cos(an) * 0.2, hY + sin(an) * 0.2, 1.17, 1, ed, an); limb(x, [[sx, sy], el], w + 0.62, ed); limb(x, [el, [hX, hY]], wf + 0.62, ed);
    limb(x, [[sx, sy], el], w, c1); limb(x, [el, [hX, hY]], wf, c1); oval(x, hX + cos(an) * 0.2, hY + sin(an) * 0.2, 0.88, 0.72, far ? sh(skD, 1.18) : skin, an);
    if (!far) line(x, sx + 0.2, sy + 0.3, el[0] + 0.2, el[1], 0.35, skL);
    var long = F.wool || F.tier > 1 && !F.short, sc = F.wool ? g('#e4dac4') : top, sf = far ? sh(sc, 0.62) : sc, se = sh(sc, 0.42), cu;
    if (long) { cu = at(1.62); limb(x, [[sx, sy], el, cu], w + 0.85, se); limb(x, [[sx, sy], el], w + 0.3, sf); limb(x, [el, cu], wf + 0.35, sf); if (!F.mod) limb(x, [at(1.6), at(1.64)], wf + 0.3, far ? sh(trim, 0.75) : trim); }
    else if (!bareM) { cu = at(0.62); limb(x, [[sx, sy], cu], w + 0.85, se); limb(x, [[sx, sy], cu], w + 0.3, sf); }
    if (!long && F.tier > 0 && !F.mod) limb(x, [at(1.38), at(1.6)], wf + 0.15, far ? sh(hide, 0.78) : hide);
    if (!far && !end && (long || !bareM)) oval(x, sx + 0.05, sy - 0.3, w / 2 + 0.3, w / 2 + 0.25, sf); // no seam where the sleeve joins the shoulder
    return [hX, hY];
  };
  leg(P.far, 1); var hF = arm(P.hf, 1), armF = !end && P.hf[1] < 0.6; if (end) var hN = arm(P.hn, 0); leg(P.near, 0); // seen end on, both arms hang at the sides of the body, not on top of it
  // --- body
  var hb = P.sit || P.kneel ? 1.2 : F.mod && !F.dress ? (F.coat ? 2.4 : 1.3) : fem ? (F.tier > 2 && !kid ? 5.6 : 3.7) : F.coat ? 3.5 : 2.2, wH = fem ? wS + (F.tier > 2 ? 1 : 0.7) : wS + 0.05, sway = drag * (fem ? 0.55 : 0.25), hem = hipY + hb;
  poly(x, [[shX - wS, shY + 0.35], [shX, shY - 0.35, shX + wS, shY + 0.35], [shX + wS + (fem ? 0.15 : 0.35), shY + 2, hipX + (fem ? wS - 0.45 : wS - 0.1), hipY - 1.7], [hipX + wH, hipY, hipX + wH + sway + 0.2, hem], [hipX, hem + 0.7, hipX - wH + sway - 0.2, hem], [hipX - wH, hipY, hipX - (fem ? wS - 0.45 : wS - 0.1), hipY - 1.7], [shX - wS - (fem ? 0.15 : 0.35), shY + 2, shX - wS, shY + 0.35]], sh(top, 0.42));
  poly(x, [[shX - wS + 0.25, shY + 0.5], [shX, shY - 0.1, shX + wS - 0.25, shY + 0.5], [shX + wS, shY + 2, hipX + (fem ? wS - 0.7 : wS - 0.35), hipY - 1.7], [hipX + wH - 0.25, hipY, hipX + wH + sway - 0.05, hem - 0.25], [hipX, hem + 0.4, hipX - wH + sway + 0.05, hem - 0.25], [hipX - wH + 0.25, hipY, hipX - (fem ? wS - 0.7 : wS - 0.35), hipY - 1.7], [shX - wS, shY + 2, shX - wS + 0.25, shY + 0.5]], top);
  x.save(); x.beginPath(); x.moveTo(shX - wS + 0.2, shY + 0.4); x.lineTo(shX + wS - 0.2, shY + 0.4); x.lineTo(hipX + wH + sway, hem); x.lineTo(hipX - wH + sway, hem); x.clip();
  poly(x, [[shX - wS - 0.4, shY], [shX - wS + 0.8, shY], [hipX - wH * 0.35 + sway, hem + 1], [hipX - wH - 1 + sway, hem + 1]], tpD); line(x, shX + wS * 0.55, shY + 1, hipX + wS * 0.5, hipY - 2, 0.5, tpL);
  if (fem && !(F.mod && !F.dress)) for (var fo = 0; fo < 3; fo++) line(x, hipX - 0.9 + fo * 1.1, hipY - 0.6, hipX - 1.4 + fo * 1.5 + sway, hem + 0.4, 0.3, tpD);
  if (F.tier < 1) for (var fo = 0; fo < 5; fo++) poly(x, [[hipX - wH + fo * 1.2 + sway, hem + 0.9], [hipX - wH + 0.5 + fo * 1.2 + sway, hem - 0.5], [hipX - wH + 1 + fo * 1.2 + sway, hem + 0.9]], sh(top, 0.42)); // a hem that was never finished
  if (F.tier > 0 && !F.mod) line(x, hipX - wH + sway - 0.4, hem - 0.55, hipX + wH + sway + 0.4, hem - 0.55, 0.5, trim);
  if (F.mod && id % 3 === 0 && !back) { poly(x, [[shX - 0.2, shY + 2.2], [shX + 1.3, shY + 2.2], [shX + 1.2, shY + 3.5], [shX - 0.2, shY + 3.5]], g('#f2efe8')); } else if (F.mod && id % 3 === 1) { line(x, shX - 3, shY + 2.4, shX + 3, shY + 2.4, 0.6, g('#f2efe8')); line(x, shX - 3, shY + 3.8, shX + 3, shY + 3.8, 0.6, g('#f2efe8')); }
  if (F.tier > 1 && !F.mod) for (fo = 0; fo < 4; fo++) oval(x, hipX - wH + 0.8 + fo * 1.25 + sway, hem - 1.5, 0.32, 0.32, fo % 2 ? trim : sh(trim, 0.6));
  if (bareM) { // one hide over one shoulder, hair side out
    poly(x, back ? [[shX - wS - 0.6, shY - 0.6], [shX + 0.3, shY - 0.6], [shX - wS - 0.6, shY + 3.4]] : [[shX + (front ? -0.5 : 0.5), shY - 0.6], [shX + wS + 0.6, shY - 0.6], [shX + wS + 0.6, shY + (front ? 3.4 : 2.3)]], skin); line(x, back ? shX + 0.3 : shX + (front ? -0.4 : 0.6), shY + 0.1, back ? shX - wS : shX + wS, shY + (front || back ? 3.2 : 2.1), 0.6, trim);
    if (front) line(x, shX + 0.9, shY + 1.9, shX + wS - 0.2, shY + 1.8, 0.3, skD);
    for (fo = 0; fo < 6; fo++) line(x, hipX - wH + 0.5 + fo * 0.85, hipY - 0.2 + fo % 2 * 0.8, hipX - wH + 0.3 + fo * 0.85 + sway, hipY + 0.6 + fo % 2 * 0.8, 0.28, fo % 3 ? tpD : tpL);
  }
  x.restore();
  if (!F.mod) line(x, hipX - wS + 0.1, hipY - 1.5, hipX + wS - 0.1, hipY - 1.5, 0.95, F.tier ? hide : g('#b08a50')); if (!back && !F.mod) { oval(x, hipX + 0.7, hipY - 1.5, 0.45, 0.5, trim); if (F.tier) oval(x, hipX - wS + 0.5, hipY - 0.6, 0.85, 1, g('#8a5c38')); }
  if (F.tier > 2 && fem && !kid && !F.royal && !back && !P.sit) { poly(x, [[hipX - 0.9, hipY - 1.1], [hipX + wS - 0.2, hipY - 1.1], [hipX + wH - 0.3 + sway, hem - 1.6], [hipX - 0.9 + sway, hem - 1.6]], g('#ded3ba')); line(x, hipX - 0.8 + sway * 0.6, hipY + 0.4, hipX - 0.7 + sway, hem - 1.8, 0.28, g('#b5a98c')); } // an apron
  if (F.coat && !back) { poly(x, [[shX - 0.3, shY + 0.4], [shX + 1.2, shY + 0.4], [hipX + 1.1, hem - 0.2], [hipX + 0.3, hem - 0.2]], g(F.coat)); for (fo = 0; fo < 4; fo++) oval(x, shX - 0.75, shY + 1.6 + fo * 1.35, 0.26, 0.26, trim); oval(x, shX + 0.35, shY + 0.75, 0.8, 0.75, g('#f1ece0')); } // a long coat, brass buttons, a clean neckcloth
  if (F.tab) { var tb = F.tab, tw = front || back ? 1.7 : 1.35, tx = shX + (front || back ? 0 : 0.35); poly(x, [[tx - tw, shY + 0.6], [tx + tw, shY + 0.6], [hipX + tw + 0.2, hem - 0.2], [hipX - tw + 0.2, hem - 0.2]], g(tb[0])); line(x, hipX - tw, hipY - 1.5, hipX + tw + 0.2, hipY - 1.5, 0.8, hide); oval(x, tx + 0.1, shY + 2.4, 0.85, 0.95, g(tb[1])); }
  if (F.royal && !back) for (fo = 0; fo < 5; fo++) { oval(x, shX - wS - 0.1 + fo * (wS * 0.52), shY + 0.55 + (fo === 2 ? 0.5 : fo % 2 ? 0.3 : 0), 0.95, 0.8, g('#f4efe4')); if (fo % 2) oval(x, shX - wS + fo * (wS * 0.52), shY + 0.75, 0.2, 0.3, '#2a2230'); }
  if (F.wool && !back) { x.lineWidth = 1.1; for (fo = 0; fo < 5; fo++) oval(x, shX - wS + 0.3 + fo * wS * 0.42, shY + 0.35 + (fo % 2) * 0.25, 0.85, 0.75, g(fo % 2 ? '#f4eee0' : '#e0d6c2')); }
  if (!back) { // neck and collar
    limb(x, [[shX + 0.1, shY + 0.5], [HX * 0.6 + shX * 0.4, shY - 0.9]], fem ? 1.25 : 1.6, skD); if (!F.wool) poly(x, [[shX - 0.75, shY + 0.1], [shX + 1, shY + 0.1], [shX + 0.35, shY + (fem ? 1.25 : 1.8)]], skin);
    if (F.neck) for (fo = 0; fo < 4; fo++) oval(x, shX - 0.75 + fo * 0.55, shY + 0.75 + (fo === 1 || fo === 2 ? 0.45 : 0), 0.32, 0.32, g(fo % 2 ? '#8fe0d8' : '#fff4e0'));
    if (F.cloak || F.down) { line(x, shX - wS, shY + 0.5, shX + wS * 0.8, shY + 0.6, 0.95, cc); oval(x, shX + wS * 0.55, shY + 0.75, 0.5, 0.5, trim); }
    if (F.cold && (F.tier > 0) && !F.wool) { line(x, shX - 1.4, shY - 0.35, shX + 1.4, shY - 0.35, 1.3, g(F.band || (fem ? '#8c5a4a' : '#8a7a4a'))); line(x, shX - 1.3, shY, shX - 2 + drag * 1.6, shY + 2.4 + sin(tms / 200) * 0.3, 0.9, g(F.band ? sh(F.band, 0.7) : fem ? '#6f4438' : '#6d5f38')); }
  } else { if (cape) drawCape(); pack(); }
  // --- head
  var fb = [front, back], turn = gst.spin > tms ? Math.floor((tms - gst.spin0) / 95) % 4 : 0; if (turn) { front = turn === 3; back = turn === 1; }
  x.save(); x.translate(HX, HY); x.rotate(tilt); x.scale(turn === 2 ? -hs : hs, hs); var bl = P.eyes && !((tms + id * 1711) % 3900 < 120 || (tms + id * 1711) % 9100 < 260 && (tms + id * 1711) % 9100 > 160), fx = front ? 0 : 1.05, em = a.em || {}, te = a.em && K.topEmotion ? K.topEmotion(a) : null, md = a.needs && a.em ? K.mood(a) : 0.3;
  if (back) { oval(x, 0, 0, 3.3, 3.5, hrD); oval(x, 0.1, -0.5, 3.1, 3.1, hair); if (!fem) { line(x, -1.6, 2.9, 1.6, 2.9, 0.8, skD); } R.hairTop(x, L, hair, hrD, hrL, 1, drag, tms, id); if (F.hat && F.hat !== 4) hat(x, F, 1); x.restore(); longHair(); if (F.hat === 4) { x.save(); x.translate(HX, HY); x.scale(hs, hs); hat(x, F, 1); x.restore(); } }
  else {
    oval(x, 0, 0.1, 3.25, 3.35, sh(skin, 0.4)); oval(x, 0.05, 0.05, 3.05, 3.2, skin); poly(x, [[fx * 0.6 - 2.1, 1.4], [fx * 0.6, 4.6, fx * 0.6 + 2.1, 1.4]], skin); // jaw
    x.save(); x.beginPath(); x.ellipse(0, 0.1, 3.05, 3.3, 0, 0, 7); x.clip(); oval(x, -2.9, 1.2, 1.8, 3.2, skD); x.globalAlpha = 0.55; oval(x, fx + 1.3, -0.5, 1.2, 1.1, skL); x.globalAlpha = 1;
    var age = F.day, brd = !fem && !kid && (id === 0 && L.style !== 2 || a.vil || a.fit); if (brd && age > 2) { var bd = clamp((age - 2) / 10, 0.25, 1); x.globalAlpha = bd < 0.6 ? 0.55 : 1; poly(x, [[-2.6, 0.9], [-1.6, 1.8, fx - 0.9, 1.55], [fx + 0.4, 1.2, fx + 1.5, 1.6], [2.9, 1.3, 2.9, 0.9], [2.8, 4.6, 0.2, 4.6], [-2.8, 4, -2.6, 0.9]], hrD); x.globalAlpha = 1; }
    x.restore();
    if (brd && age > 7) { poly(x, [[fx * 0.6 - 1.9, 2.2], [fx * 0.6 + 0.1, 5.2, fx * 0.6 + 2, 2.2]], hrD); line(x, fx * 0.6 - 0.8, 3, fx * 0.6 + 0.2, 3.7, 0.35, hair); }
    if (!front) { oval(x, -1.35, 0.55, 0.7, 0.95, skD); oval(x, -1.25, 0.6, 0.38, 0.6, skin); } else if (!fem) { oval(x, -3.1, 0.6, 0.5, 0.8, skD); oval(x, 3.1, 0.6, 0.5, 0.8, skD); }
    // eyes
    var iris = ['#5a3a20', '#2f6a4a', '#2f5f9a', '#7a5a24', '#4a4a6a'][Math.floor(K.hash2(hx(L.hair)[0] + id * 7, hx(L.shirt)[1]) * 5)], ey = 0.45 + (P.look > 0 ? P.look * 0.25 : P.look * 0.35), e1 = fx - 1.25, e2 = fx + 1.15, wide = (te === 'wonder' || te === 'fear' ? 0.14 : 0) + kid * 0.2, lkx = front ? sin(tms / 1700) * 0.12 : 0.14, brow = P.brow != null ? P.brow * 0.8 + 0.2 : te === 'anger' ? -1 : te === 'fear' || te === 'sad' ? 0.9 : fem ? 0.1 : -0.15;
    [[e1, 1], [e2, front ? 1 : 0.86]].forEach(function (e, n) {
      if (!bl || dn) { line(x, e[0] - 0.55, ey + 0.2, e[0] + 0.55, ey + 0.2, 0.36, ink); if (fem) line(x, e[0] + 0.5, ey + 0.2, e[0] + 0.8, ey + 0.45, 0.24, ink); return; }
      var hh = (P.tired || ag > 0.8 ? 0.45 : 0.62) + wide + (fem ? 0.06 : 0); oval(x, e[0], ey, 0.72 * e[1], hh, '#efe6d8'); oval(x, e[0] + lkx, ey, 0.46 * e[1], hh * 0.94, gst.eyes > performance.now() ? '#f6f8f2' : iris); if (!(gst.eyes > performance.now())) oval(x, e[0] + lkx, ey + 0.02, 0.28 * e[1], hh * 0.62, ink);
      line(x, e[0] - 0.72 * e[1], ey - hh * 0.8, e[0] + 0.72 * e[1], ey - hh * 0.8, fem ? 0.34 : 0.24, ink); 
      var bi = brow * 0.34, by = ey - 1.36 - wide; line(x, e[0] - 0.62, by + (n ? -bi : bi * 0.6), e[0] + 0.62, by + (n ? bi * 0.6 : -bi), fem ? 0.34 : 0.56, hrD);
    });
    line(x, fx + 0.25, 1.35, fx + 0.5, 1.6, 0.34, skD); line(x, fx + 0.42, 0.55, fx + 0.5, 1.4, 0.26, skD); if (ag > 0.5) { x.globalAlpha = clamp((ag - 0.5) * 2.4, 0, 0.9); line(x, e1 - 0.9, 1.35, e1 + 0.1, 1.5, 0.26, skD); line(x, e2 - 0.3, 1.45, e2 + 0.6, 1.3, 0.26, skD); line(x, fx - 1.2, 1.9, fx - 1.45, 2.8, 0.28, skD); line(x, fx - 1.1, -1.75, fx + 1.2, -1.8, 0.22, skD); x.globalAlpha = 1; }
    var mx = fx * 0.75, my = 2.45, mo = P.mouth, lip = fem ? '#93504a' : '#7d463c'; if (dn) line(x, mx - 0.5, my, mx + 0.5, my, 0.3, lip);
    else if (gst.jaw > performance.now()) { oval(x, mx, my + 0.9, 1.15, 1.7 + sin(tms / 60) * 0.25, '#14060a'); }
    else if (mo === 2 || te === 'wonder' && !mo) { oval(x, mx, my, 0.62, 0.62, '#5a1c28'); oval(x, mx, my + 0.28, 0.4, 0.25, '#e8707a'); }
    else { var sm = te === 'joy' && md > 0.3 ? 0.42 : md < -0.15 || te === 'sad' || te === 'fear' || te === 'anger' ? -0.45 : 0.04; x.lineWidth = 0.36; x.strokeStyle = lip; x.beginPath(); x.moveTo(mx - 0.85, my - sm * 0.35); x.quadraticCurveTo(mx, my + sm, mx + 0.85, my - sm * 0.35); x.stroke(); if (mo === 3) oval(x, mx + 1.1, my - 0.2, 0.5, 0.45, skin); }
    if (F.paint && F.tier > 1) { line(x, e1 - 0.7, 1.95, e1 + 0.5, 1.8, 0.3, '#e8503a'); line(x, e1 - 0.6, 2.45, e1 + 0.4, 2.3, 0.3, '#f0c040'); }
    R.hairTop(x, L, hair, hrD, hrL, 0, drag, tms, id, front);
    if (F.hat) hat(x, F);
    if (F.crown) for (var cr = 0; cr < 6; cr++) { var cxr = -2.9 + cr * 1.15, cyr = -1.9 - sin(cr / 5 * 3.14) * 0.9; oval(x, cxr, cyr + 0.35, 0.7, 0.45, '#4f8a3a'); oval(x, cxr, cyr, 0.62, 0.62, ['#8a9a5a', '#c9b070', '#6f8448'][cr % 3]); }
    x.restore();
  }
  front = fb[0]; back = fb[1];
  // --- the near arm last, over everything
  if (P.phone && !back) { x.fillStyle = '#1c2028'; x.fillRect(hF[0] + 0.1, hF[1] - 2.3, 1.1, 2.3); x.fillStyle = '#bfe8ff'; x.fillRect(hF[0] + 0.1, hF[1] - 2.1, 0.4, 1.8); }
  if (armF) hF = arm(P.hf, 1); if (!end) hN = arm(P.hn, 0);
  if (P.eat && K.ITEMS[P.eat]) { x.imageSmoothingEnabled = true; x.drawImage(R.icon(P.eat, 32), hF[0] - 1.6, hF[1] - 2.2, 3.4, 3.4); }
  if (P.hold != null) { var rc = K.RID && K.RID[P.hold], out = rc && typeof rc.out === 'string' ? rc.out : null; if (out && K.ITEMS[out]) x.drawImage(R.icon(out, 32), hN[0] - 1.2, hN[1] - 1.9, 4.2, 4.2); }
  if (P.flute) { line(x, HX + 2.2, HY + 2.6, HX + 6, HY + 4.6, 0.9, '#4a5a2a'); line(x, HX + 2.2, HY + 2.4, HX + 6, HY + 4.4, 0.55, '#b8c87a'); }
  if (F.staff && P.go && !TL) { line(x, hF[0], hF[1] - 4.5, hF[0] + 0.5, -0.3, 0.75, '#2a2230'); line(x, hF[0] - 0.12, hF[1] - 4.4, hF[0] + 0.3, -0.8, 0.25, '#6a5a78'); }
  x.restore(); P.hX = hF[0] * H; P.hY = hF[1] * H;
};
var greyC = {}, greyH = function (h) { if (greyC[h]) return greyC[h]; var c = hx(h), m = (c[0] + c[1] + c[2]) / 3; return (greyC[h] = '#' + c.map(function (v) { return ('0' + Math.round(lerp(v, m, 0.6)).toString(16)).slice(-2); }).join('')); };

R.hairTop = function (x, L, c, d, l, back, drag, tms, id, front) {
  var s = L.style, w = drag * 0.4 + sin(tms / 500 + id) * 0.08, i;
  if (L.fem || s === 1) {
    if (!back) { poly(x, [[-3.5, 1.8], [-4.1, -2.4, -1.6, -3.9], [1.2, -4.9, 3.1, -2.4], [3.7, -1.2, 3.35, 0.7], [2.9, -1.1, 1.5, -1.9], [0.2, -1.3, -1.3, -1.7], [-2.3, -0.6, -2.3, 2.6]], d); poly(x, [[-3.2, 1], [-3.7, -2.3, -1.5, -3.6], [1.1, -4.5, 2.8, -2.4], [2.2, -2.3, 1.3, -2.2], [0, -1.7, -1.4, -2], [-2.4, -1.3, -2.6, 1.4]], c); if (front) poly(x, [[3.4, 1.8], [3.9, -1.6, 2, -2.6], [2.4, 0, 2.6, 2.8]], c); }
    else { poly(x, [[-3.4, 2], [-4, -3.4, 0, -4.2], [4, -3.4, 3.4, 2]], c); }
    line(x, -1.9, -2.9, 0.6, -3.5, 0.45, l); line(x, -2.7, -1.6, -2.2, -2.5, 0.38, l);
    if (s === 4) { oval(x, -3.5 + w * 0.4, -0.9, 1.55, 1.5, d); oval(x, -3.45 + w * 0.4, -1, 1.2, 1.15, c); }
  } else if (s === 2) { // shaved at the sides, tied up on top
    if (!back) poly(x, [[-3.2, 0.9], [-3.8, -2.4, -1.2, -3.6], [1.4, -4.2, 3, -1.9], [1.6, -2.5, -0.4, -2.1], [-2.3, -1.6, -2.3, 0.9]], d); poly(x, [[-2.9, -1.6], [-2.8, -3.7, 0, -4], [2.4, -3.9, 2.9, -2], [0.6, -3, -2.9, -1.6]], c);
    oval(x, -1.4 + w, -4.7, 1.5, 1.35, d); oval(x, -1.35 + w, -4.8, 1.2, 1.1, c); line(x, -2 + w, -5.2, -1 + w, -5.6, 0.38, l); line(x, -2, -3.8, -0.5, -4.1, 0.5, '#c9a66b'); line(x, -0.6, -3.3, 1.4, -3.3, 0.36, l);
  } else if (s === 3) { // thick curls
    for (i = 0; i < 9; i++) { var an = 2.75 + i * 0.47, rx = cos(an) * 3.1, ry = sin(an) * 3.1 - 0.5; if (!back && i > 7 && ry > -1) continue; oval(x, rx + w * 0.3, ry, 1.35, 1.3, d); }
    for (i = 0; i < 8; i++) { an = 3 + i * 0.44; oval(x, cos(an) * 2.8 + w * 0.3, sin(an) * 2.9 - 0.7, 1.05, 1, c); } oval(x, -0.2, -2.8, 2, 1.1, c); if (!back) oval(x, 1.5, -2.2, 1.1, 0.85, c); for (i = 0; i < 4; i++) oval(x, -1.9 + i * 1.15 + w * 0.3, -3.5 - (i % 3 ? 0.3 : 0), 0.38, 0.3, l);
  } else { // swept short hair
    if (!back) poly(x, [[-3.3, 1.3], [-4, -2.3, -1.6, -3.7], [1.2, -5.2, 3.7 + w, -3], [3.4, -2.4, 3.2, -0.9], [2.4, -2, 0.9, -1.9], [-1.4, -1.8, -1.9, 0.2], [-2, 0.9, -2.4, 1.7]], d); else poly(x, [[-3.3, 1.4], [-3.9, -3.6, 0, -4.2], [3.9, -3.6, 3.3, 1.4], [0, 2.6, -3.3, 1.4]], c);
    poly(x, [[-3, 0.3], [-3.6, -2.4, -1.4, -3.5], [1.2, -4.7, 3.3 + w, -3], [1.4, -2.9, 0.4, -2.3], [-1.5, -2.2, -2.2, -0.3]], c); line(x, -1.7, -2.9, 1.5, -3.7, 0.45, l); line(x, -0.4, -2.6, 2.1, -3.1, 0.3, l);
  }
};

// ---- the things they work with, drawn along their length from the hand
R.toolArt = function (x, id, spec) {
  var wood = '#8a5c34', wl = '#b98a50', st = /copper|metal/.test(id) ? ['#c8703a', '#ffc08a'] : /iron/.test(id) ? ['#8a94a4', '#e4ecf4'] : ['#8d939c', '#d4dae0'];
  if (spec === 'fish') { limb(x, [[-2, 0], [6, 0], [11, 1.2]], 0.55, wood); line(x, 11, 1.2, 12.4, 8.5, 0.16, '#f4f4f4'); return; }
  if (spec === 'hunt') { limb(x, [[-5.5, 0], [7, 0]], 0.7, wood, '#3a2414'); line(x, -5, -0.15, 6.5, -0.15, 0.25, wl); poly(x, [[7, -0.95], [10.4, 0], [7, 0.95]], st[0]); poly(x, [[7.2, -0.6], [10, 0], [7.2, 0]], st[1]); line(x, 6.2, -0.5, 6.8, 0.5, 0.45, '#e0c890'); return; }
  limb(x, [[-1.6, 0], [5.8, 0]], 0.95, wood, '#3a2414'); line(x, -1.2, -0.2, 5, -0.2, 0.3, wl);
  if (spec === 'dig') { poly(x, [[4.8, -1.2], [8.6, -0.7], [9.2, 0], [8.6, 0.7], [4.8, 1.2]], st[0]); line(x, 5.2, -0.6, 8.6, -0.2, 0.4, st[1]); return; }
  if (/hammer|mallet/.test(id)) { poly(x, [[4.2, -2], [7.2, -2], [7.2, 2], [4.2, 2]], st[0]); line(x, 4.6, -1.6, 6.8, -1.6, 0.5, st[1]); return; }
  poly(x, [[4, -0.6], [3.3, 2.9], [5.4, 3.7, 7.5, 2.9], [6.8, -0.6]], st[0]); line(x, 3.7, 2.9, 7.1, 2.9, 0.6, st[1]); line(x, 4, -0.5, 6.7, 0.6, 0.42, '#e0c890'); line(x, 6.7, -0.5, 4.1, 0.6, 0.42, '#e0c890');
};

// ---- the frame it all goes on
var BW = 44, BH = 38, buf = {};
R.lightOn = function (a) { // which side the light is on, and its colour: a fire close by beats the sun
  var W = K.W; if (!W || a.x == null || !W.structs || R._still) return { lx: 1 }; var sun = K.sunOf(W.t), best = null, bd = 6; W.structs.forEach(function (s) { if (!K.isLit(s)) return; var d = K.dist(s.x, s.y, a.x, a.y); if (d < bd && d > 0.2) { bd = d; best = s; } });
  if (best && sun < 0.75) return { lx: best.x < a.x ? -1 : 1, light: [255, 170, 80], la: 0.62 * (1 - bd / 6) * (1 - sun * 0.8) + 0.12, side: 1, sa: 0.3 };
  var h = K.hourOf(W.t); return sun > 0.12 ? { lx: h < 12.5 ? 1 : -1, light: h < 8 || h > 17 ? [255, 206, 140] : [255, 246, 220], la: 0.18 + 0.16 * sun, side: h < 8 || h > 17 ? 1 : 0 } : { lx: 1, light: [150, 180, 255], la: 0.3, side: 1, sa: 0.24 };
};
R.dropBuf = function (id) { delete buf[id]; };
var P0 = function (a) { return a.act && a.act.k === 'move'; };
R.drawPerson = function (c, a, wx, wy, tms) {
  var id = a.idn || 0, lk = a.act && a.act.k === 'lact' ? a.act.lk : null, D = R.FINE, b = buf[id]; if (!b) { b = buf[id] = document.createElement('canvas'); b.width = BW * D; b.height = BH * D; b.x = b.getContext('2d', { willReadFrequently: true }); }
  var x = b.x, lying = a.asleep || a.down || lk === 'stars', swim = lk === 'swim', P = R.pose(a, tms), F = R.outfit(a), flip = lk === 'dance' ? sin(tms / 900) < 0 : a.dir < 0, L = R.lightOn(a), gs = R._S || D;
  var st = (a.act ? a.act.k + (lk || '') : '') + flip + lying, again = !R._still && b.st === st && tms - b.t < (a.gh && a.gh.spin > tms ? 60 : a.vil ? (R.cam.z < 1.9 ? 170 : P0(a) ? 62 : 190) : R.lite ? 48 : 31) && tms >= b.t; if (again) P = b.P; else { b.st = st; b.t = tms; b.P = P;
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, b.width, b.height); x.setTransform(D * (flip ? -1 : 1), 0, 0, D, b.width / 2, (BH - 4) * D);
  if (lying) { x.translate(8.5, -1.7); x.rotate(-Math.PI / 2); }
  if (swim) { x.translate(0, 9.6 * (a.look.h || 1) + sin(tms / 350) * 0.6); P.hn = [-3.4 + sin(tms / 300), 0.8]; P.hf = [3.6 + sin(tms / 300), 0.7]; }
  R.figure(x, a, P, F, tms);
  x.setTransform(1, 0, 0, 1, 0, 0); if (swim) x.clearRect(0, (BH - 4) * D - 2 * D, b.width, 6 * D);
  if (lying && a.asleep) { x.setTransform(D * (flip ? -1 : 1), 0, 0, D, b.width / 2, (BH - 4) * D); var bc = F.tier > 1 ? '#d97a8a' : F.tier ? '#8a5a33' : '#7f9a4e'; poly(x, [[-1.6, 0.4], [-1.4, -4.6 - P.br * 0.2, 3, -4.4 - P.br * 0.25], [8.6, -4, 9.6, 0.4]], sh(bc, 0.45)); poly(x, [[-1.2, 0], [-1, -4.2 - P.br * 0.2, 3, -4 - P.br * 0.25], [8.2, -3.6, 9.2, 0]], bc); for (var i = 0; i < 4; i++) line(x, 0.6 + i * 2.2, -3.4, 0.9 + i * 2.2, -0.4, 0.35, sh(bc, i % 2 ? 1.5 : 0.6)); line(x, -1.1, -0.6, -0.4, -3.6, 0.7, sh(bc, 1.5)); x.setTransform(1, 0, 0, 1, 0, 0); }
  R.finish(x, b.width, b.height, L); }
  if (!R._still) { c.fillStyle = 'rgba(8,14,30,.26)'; c.beginPath(); c.ellipse(wx, wy - 0.2, lying ? 9 : P.sit ? 5.4 : 4.6, lying ? 2.4 : 1.7, 0, 0, 7); c.fill(); }
  if (swim) { var rp = (tms / 1100) % 1; c.lineWidth = 0.6; [rp, (rp + 0.5) % 1].forEach(function (r) { c.strokeStyle = 'rgba(255,255,255,' + 0.6 * (1 - r) + ')'; c.beginPath(); c.ellipse(wx, wy - 1.6, 4 + r * 7, 1.6 + r * 2.8, 0, 0, 7); c.stroke(); }); }
  var sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = gs < D * 1.05; c.drawImage(b, Math.round((wx - BW / 2) * gs) / gs, Math.round((wy - BH + 4) * gs) / gs, BW, BH); c.imageSmoothingEnabled = sm;
  if (a.act && a.act.k === 'hunt' && a.act.px != null && !a.act.kneel && a.act.pk !== 'crab' && (a.act.fetch || a.act.aim <= 6)) { // the spear in the air, and then standing in the grass
    var ac = a.act, sp = a.inv && a.inv.filter(function (i) { return K.toolPower(i.id, 'hunt') > 0; }).sort(function (p, q) { return K.toolPower(q.id, 'hunt') - K.toolPower(p.id, 'hunt'); })[0]; if (!ac.thr) ac.thr = tms;
    if (sp) { var f = ac.fetch ? 1 : clamp((tms - ac.thr) / 380, 0, 1), x1 = (R.wx(ac.px) - R.wx(a.x)) * 16, y1 = (ac.py - a.y) * 16, d = x1 < 0 ? -1 : 1; if (ac.sx == null) { ac.sx = a.x; ac.sy = a.y; } var ox = (R.wx(ac.sx) - R.wx(a.x)) * 16, oy = (ac.sy - a.y) * 16; c.save(); c.translate(wx + lerp(ox + 5 * d, x1, f), wy + lerp(oy - 13, y1 - 4, f) - Math.sin(f * Math.PI) * 5); var up = Math.atan2(y1 - oy + 9, x1 - ox - 5 * d); c.rotate(f >= 1 ? (d > 0 ? 1.05 : Math.PI - 1.05) : up + lerp(-0.2, 0.2, f) * d); R.toolArt(c, sp.id, 'hunt'); c.restore(); }
  }
  R.own(a); a._hit = P.hit; a._bw = BW; a._cv = b;
};
// a face for the cards: close up, looking a little to the side
R.portrait = function (a, cv) {
  var px = Math.max(cv.width, 104); if (cv.width !== px) { cv.width = px; cv.height = px; }
  var c = cv.getContext('2d', { willReadFrequently: true }), now = Date.now() - R.t0, tmp = { look: Object.assign({}, a.look, { h: 1 }), idn: a.idn, walk: 0, act: a.act && a.act.k === 'eat' ? a.act : null, dir: 1, asleep: a.asleep, down: a.down, worn: a.worn, em: a.em, needs: a.needs, sick: a.sick, recipes: a.recipes, inv: a.inv, y: a.y, traits: a.traits, om: a.om, pid: a.pid, kid: a.kid, ageF: a.ageF, fit: a.fit };
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, px, px); var P = R.pose(tmp, now); P.view = 0; P.hip = -7.12; P.sw = sin(now / 1300) * 0.3; if (a.asleep) P.eyes = 0; var kd = a.kid || 0, s = px / (11.6 + kd * 2.4); c.setTransform(s, 0, 0, s, px * 0.47, px * (1.79 - kd * 0.2)); R.figure(c, tmp, P, R.outfit(a), now); c.setTransform(1, 0, 0, 1, 0, 0);
  R.finish(c, px, px, { lx: 1, la: 0.26, sa: 0.14 });
};
})();
