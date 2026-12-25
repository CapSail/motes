'use strict';
// Motes — shared helpers. Everything hangs off the global K so plain <script> files can share it.
var K = (typeof window !== 'undefined' ? window : globalThis).K = {};

K.DAY = 3600;          // ticks per game day (10 ticks = 1 real second at 1x)
K.SEASON_DAYS = 6;
K.SEASONS = ['spring', 'summer', 'autumn', 'winter'];

// ---- seeded random (mulberry32); state lives in K.rs so saves can resume it
K.rs = 12345;
K.rand = function () {
  var t = (K.rs = (K.rs + 0x6D2B79F5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
K.ri = function (a, b) { return a + Math.floor(K.rand() * (b - a + 1)); };
K.rf = function (a, b) { return a + K.rand() * (b - a); };
K.chance = function (p) { return K.rand() < p; };
K.pick = function (arr) { return arr[Math.floor(K.rand() * arr.length)]; };
K.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
K.lerp = function (a, b, t) { return a + (b - a) * t; };
K.dist = function (ax, ay, bx, by) { var dx = ax - bx, dy = ay - by; return Math.sqrt(dx * dx + dy * dy); };
K.shuffle = function (arr) {
  for (var i = arr.length - 1; i > 0; i--) { var j = Math.floor(K.rand() * (i + 1)); var t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
  return arr;
};
// weighted pick: items, weight fn
K.wpick = function (items, wf) {
  var tot = 0, ws = [];
  for (var i = 0; i < items.length; i++) { var w = Math.max(0, wf(items[i], i)); ws.push(w); tot += w; }
  if (tot <= 0) return null;
  var r = K.rand() * tot;
  for (i = 0; i < items.length; i++) { r -= ws[i]; if (r <= 0) return items[i]; }
  return items[items.length - 1];
};
K.softmaxPick = function (items, sf, temp) {
  temp = temp || 1;
  var mx = -1e9, s = items.map(function (x) { var v = sf(x); if (v > mx) mx = v; return v; });
  return K.wpick(items, function (x, i) { return Math.exp((s[i] - mx) / temp); });
};
K.sigmoid = function (x) { return 1 / (1 + Math.exp(-x)); };

// ---- value noise
K.noiseSeed = 1;
K.hash2 = function (x, y) {
  var h = (x * 374761393 + y * 668265263 + K.noiseSeed * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
K.noise = function (x, y) {
  var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  var a = K.hash2(xi, yi), b = K.hash2(xi + 1, yi), c = K.hash2(xi, yi + 1), d = K.hash2(xi + 1, yi + 1);
  var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), p = a + (b - a) * u, q = c + (d - c) * u;
  return p + (q - p) * v;
};
K.fbm = function (x, y) { return K.noise(x, y) * 0.55 + K.noise(x * 2.1, y * 2.1) * 0.3 + K.noise(x * 4.3, y * 4.3) * 0.15; };

K.cap = function (s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; };
K.esc = function (s) {
  return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
};
K.fmtTime = function (t) {
  var d = (t % K.DAY) / K.DAY * 24, h = Math.floor(d), m = Math.floor((d - h) * 60 / 10) * 10;
  var ap = h < 12 ? 'am' : 'pm', hh = h % 12 || 12;
  return hh + ':' + (m < 10 ? '0' : '') + m + ' ' + ap;
};
K.dayOf = function (t) { return Math.floor(t / K.DAY) + 1; };
K.seasonOf = function (t) { return Math.floor((K.dayOf(t) - 1) / K.SEASON_DAYS) % 4; };
K.yearOf = function (t) { return Math.floor((K.dayOf(t) - 1) / (K.SEASON_DAYS * 4)) + 1; };
K.hourOf = function (t) { return (t % K.DAY) / K.DAY * 24; };
// 0 at night, 1 at noon
K.sunOf = function (t) {
  var h = K.hourOf(t);
  if (h < 5 || h > 21) return 0;
  if (h < 7) return (h - 5) / 2;
  if (h > 19) return (21 - h) / 2;
  return 1;
};
K.isNight = function (t) { var h = K.hourOf(t); return h < 6 || h >= 20.5; };
K.agoText = function (dt) {
  var days = dt / K.DAY;
  if (days < 0.04) return 'just now';
  if (days < 0.5) return 'earlier today';
  if (days < 1.5) return 'yesterday';
  return Math.round(days) + ' days ago';
};
K.listText = function (arr) {
  if (arr.length < 2) return arr.join('');
  return arr.slice(0, -1).join(', ') + ' and ' + arr[arr.length - 1];
};
K.he = function (a, cap) { var w = a.look && a.look.fem ? 'she' : 'he'; return cap ? w.charAt(0).toUpperCase() + w.slice(1) : w; };
K.his = function (a) { return a.look && a.look.fem ? 'her' : 'his'; };
K.aOrAn = function (w) { return /^[aeiou]/i.test(w) ? 'an ' + w : 'a ' + w; };
// a made-up name must not turn out to be a real word (a rabbit called No, a man called The)
K.REAL = /^(the|ten|no|not|none|nine|non|one|men|man|mane|she|he|her|hers|his|him|me|my|mine|mini|we|us|a|an|as|at|is|it|in|on|or|to|do|go|so|of|be|by|hi|ha|lame|line|lines|lane|lose|loser|rise|rose|same|sale|sane|sin|son|sun|sir|sale|male|mole|mice|nice|rice|race|rape|nose|noise|ran|run|ruin|rain|real|rail|roman|rot|rat|tan|tin|toe|tie|take|tone|tune|dog|god|good|gag|drug|drag|dork|dick|dik|cock|coc|kok|cok|kak|kaka|poo|poop|pee|pus|pan|pin|pen|pink|kill|kilo|hell|hole|home|hand|hate|hot|hat|hen|hero|horn|horror|hor|fat|fan|far|fear|fire|fish|fin|fine|find|fag|fart|for|food|van|vein|vile|evil|vine|over|never|nor|star|stare|stone|steal|stand|stern|sheet|shit|shine|shin|shell|shin|thin|then|than|this|thing|thesis|these|zen|sez|sexes|sex|tit|tits|tic|ton|tote|titan|china|chin|chic|chichi|chocha|nil|nun|nazi|nail|lie|liar|lies|less|lesson|loan|lion|lean|mean|main|moan|moron|moral|mama|papa|mom|dad|son|sis|yes|year|yell|you|yo|use|user|anal|anus|semen|penis|pene|puta|puto|gay|homo|negro|nigro|nigra|nig|niger|tard|slut|slave)$|negr|nigg|nazi|fagg|shit|cunt|fuck/i;
K.unreal = function (f) { var w = f(), i = 0; while (K.REAL.test(w) && i++ < 12) w = f(); return w; };
