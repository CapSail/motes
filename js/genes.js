'use strict';
// Motes — what is handed down. Everybody carries two copies of each gene, one from the mother and one from the father, and passes
// on one of the two, picked by chance. Looks, build and a few abilities of the body come from them. Now and then a copy changes.
// Nobody picks winners: a trait spreads only when the people who carry it eat better, live longer and raise more children (living.js),
// and most of them cost something. It goes faster here than in life. Nothing about mind or character is in here, because nothing like
// that is known to differ between peoples: skill and knowledge are learned, from parents and from work.
(function () {
var K = (typeof window !== 'undefined' ? window : globalThis).K, F = K.Folk;
var G = K.Genes = { SKIN: 6, N: 29, MUT: 0.002 }; // genes 0-5 skin, 6-7 dark hair, 8 red hair, 9-12 height, then the ones in AT
G.AT = { strong: [13, 16], hardy: [16, 19], thrifty: [19, 22], eyes: [22, 24], stocky: [24, 27], hands: [27, 29] }; // where each one sits
G.SAY = { strong: ['Strong', 'carries and catches more, and needs more food'], hardy: ['Hardy', 'gets over sickness, and needs a little more food'], thrifty: ['Lives on little', 'gets through hungry years, and is not as strong'], eyes: ['Sharp eyes', 'finds food others walk past'], stocky: ['Broad and warm', 'made for cold places, and suffers in hot ones'], hands: ['Clever hands', 'good at making and fishing'] };
var ones = function (g, a, b) { var n = 0; for (var i = a; i < b; i++) n += (g[0] >> i & 1) + (g[1] >> i & 1); return n; };
var lum = function (h) { var c = K.hexs(h); return c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11; }, ramp = K.SKINS.slice().sort(function (p, q) { return lum(q) - lum(p); }); // palest first
G.trait = function (g, k) { var q = G.AT[k]; return ones(g, q[0], q[1]) / (q[1] - q[0]) / 2; }; // 0 none of it, 1 all of it
G.dark = function (g) { return ones(g, 0, G.SKIN) / (G.SKIN * 2); };
G.skin = function (g) { var v = G.dark(g) * (ramp.length - 1), i = Math.min(ramp.length - 2, Math.floor(v)); return '#' + K.hexs(ramp[i]).map(function (a, j) { return ('0' + Math.round(K.lerp(a, K.hexs(ramp[i + 1])[j], v - i)).toString(16)).slice(-2); }).join(''); };
G.darkOf = function (hex) { var l = lum(hex); for (var i = 0; i < ramp.length - 2 && lum(ramp[i + 1]) > l; i++); return K.clamp((i + K.clamp((lum(ramp[i]) - l) / (lum(ramp[i]) - lum(ramp[i + 1])), 0, 1)) / (ramp.length - 1), 0, 1); };
var HAIR = ['#e8c35a', '#a8763c', '#6b4024', '#4a2c1c', '#231b1b'];
G.hair = function (g) { var d = ones(g, 6, 8); return g[0] >> 8 & 1 && g[1] >> 8 & 1 && d < 3 ? '#c2582b' : HAIR[d]; }; // red only shows when both parents hand it on
G.height = function (g, fem, luck) { return 1 + (ones(g, 9, 13) - 4) * 0.0145 + (fem ? -0.035 : 0.035) + (luck || 0) * 0.02; };

// ---- people from before anybody wrote this down: genes that fit the face they already have
G.fromLook = function (L, seed) { // what cannot be seen in a face is anybody's guess, half and half
  var g = [0, 0], put = function (a, n, k) { var o = Math.floor(K.hash2(seed, a) * n), i; for (i = 0; i < k; i++) { var j = a + (o + i) % n, c = i < n ? (K.hash2(seed + 5, a + i) < 0.5 ? 0 : 1) : -1; if (c < 0) c = g[0] >> j & 1 ? 1 : 0; g[c] |= 1 << j; } };
  put(0, G.SKIN, Math.round(G.darkOf(L.skin || ramp[2]) * G.SKIN * 2)); var h = K.hexs(L.hair || HAIR[2]), red = h[0] > 150 && h[1] < 120, best = 0, bd = 1e9;
  HAIR.forEach(function (q, i) { var c = K.hexs(q), d = Math.abs(c[0] - h[0]) + Math.abs(c[1] - h[1]) + Math.abs(c[2] - h[2]); if (d < bd) { bd = d; best = i; } }); if (red) { g[0] |= 256; g[1] |= 256; best = Math.min(best, 2); } else if (K.hash2(seed, 88) < 0.3) g[0] |= 256; put(6, 2, best);
  put(9, 4, K.clamp(Math.round(4 + ((L.h || 1) - 1) / 0.0145), 1, 7)); for (var i = 13; i < G.N; i++) for (var c = 0; c < 2; c++) if (K.hash2(seed * 5 + i, c + 31) < 0.5) g[c] |= 1 << i; return g;
};
G.of = function (p) { if (!p.gn) { p.gn = G.fromLook(p.look || {}, p.id); if (p.ag != null) p.gn[1] = p.gn[1] & 8191 | ~p.gn[0] & (1 << G.N) - 8192; } return p.gn; }; // the first two carry one of everything between them

// ---- a child, and a stranger's face
G.half = function (g) { var o = 0; for (var i = 0; i < G.N; i++) { var b = g[K.rand() < 0.5 ? 1 : 0] >> i & 1; if (K.rand() < G.MUT) b ^= 1; o |= b << i; } return o; };
G.child = function (mo, fa) { return [G.half(G.of(mo)), G.half(G.of(fa))]; };
G.want = function (W, y) { return K.clamp(0.88 - 0.8 * Math.pow(Math.min(1, Math.abs(y - W.h / 2) / 96), 1.1), 0.08, 0.88); }; // how dark suits the sun at this place
G.build = function (W, y) { return K.clamp(0.2 + (9 - K.latTemp(W, y)) * 0.022, 0.12, 0.95); }; // and how broad suits the cold
G.count = function (L) { var P = [], i; for (i = 0; i < G.N; i++) { var n = 0; L.forEach(function (p) { var g = G.of(p); n += (g[0] >> i & 1) + (g[1] >> i & 1); }); P.push(L.length ? n / L.length / 2 : 0.5); } return P; }; // how common each gene is among these people
G.draw = function (P) { var g = [0, 0]; for (var i = 0; i < G.N; i++) for (var c = 0; c < 2; c++) if (K.rand() < P[i]) g[c] |= 1 << i; return g; };
G.look = function (g, fem, id) { // the same person always looks the same, so only the genes have to be kept
  var h = function (n) { return K.hash2(id * 3 + n, id + n * 7); };
  return { skin: G.skin(g), hair: G.hair(g), style: fem ? [1, 1, 4][Math.floor(h(1) * 2.999)] : [0, 0, 2, 3][Math.floor(h(1) * 3.999)], fem: !!fem, shirt: F.DYE[Math.floor(h(2) * (F.DYE.length - 0.01))], h: K.clamp(G.height(g, fem, h(3) * 2 - 1) * (0.99 + 0.02 * G.trait(g, 'strong')), 0.87, 1.13), wide: G.trait(g, 'stocky') };
};
})();
