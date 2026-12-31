(function () {
'use strict';
// The electric age. A town builds a power house, or a neighbour's wire reaches it, and from that night on it does not get dark.
// Then motorcars, picture houses and the wireless. Wires come down in storms, and a town goes black until somebody climbs up.
var K = (typeof window !== 'undefined' ? window : globalThis).K, F = K.Folk, C = K.Crown, D = K.Trade, N = K.Road, S = K.Steam;
var E = K.Volt = { LV: 10, REACH: 80, STEP: 5, v: 0 };
var hide = function (o, k, v) { Object.defineProperty(o, k, { value: v, enumerable: false, configurable: true, writable: true }); };
var has = function (q, k) { return !!q && q.b.some(function (b) { return b[2] === k; }); };

F.LV.push('electric light'); F.NEED.push(380000); F.SPREAD.push(38);
F.LEARN.push('{t} catch the thing in the lightning and send it down a wire. It makes no smoke, and nobody can say what it is.');
var cap0 = F.cap; F.cap = function (W, q) { var T = F.tribe(W, q.tr), l = T.lv; if (l < E.LV) return cap0(W, q); T.lv = 9; try { return Math.round(cap0(W, q) * (q.pw ? 1.15 : 1.08)); } finally { T.lv = l; } };
var era0 = N.era; N.era = function (lv) { return lv >= E.LV ? 5 : era0(lv); };

E.wires = function (W) { return W.folk && W.folk.wires || []; };
E.has = has;
E.dark = function (W, q) { return !!q && q.dk > W.t; }; // the wires are down
E.on = function (W, q) { return !!q && !!q.pw && !E.dark(W, q); };
E.motor = function (W, T, id) { return !!T.mc && K.hash2(id, 77) < 0.15 + (W.t - T.mc) / K.DAY / 45; }; // a few at first, then everybody's uncle has one
E.sea = function (W, A, B) { // a wire only goes as far as it can hang: no more than nine squares of water at once
  var n = Math.ceil(K.dist(A.x, A.y, B.x, B.y)), run = 0; for (var i = 0; i <= n; i++) { var x = Math.round(K.lerp(A.x, B.x, i / n)), y = Math.round(K.lerp(A.y, B.y, i / n)); if (!K.inb(W, x, y) || K.isWater(W, x, y)) { if (++run > 9) return true; } else run = 0; } return false;
};
E.link = function (W, q) { // the nearest town that already has it, along the same shore
  var L = W.folk.pl.filter(function (o) { return o !== q && o.pw && o.l === q.l && K.dist(o.x, o.y, q.x, q.y) < E.REACH && !(W.folk.war && W.folk.war[C.key(o.tr, q.tr)]) && !E.sea(W, o, q); }).sort(function (a, b) { return K.dist(a.x, a.y, q.x, q.y) - K.dist(b.x, b.y, q.x, q.y); }); return L[0] || null;
};
E.poles = function (W, w) { // where the poles stand: every few squares, on dry ground, out of the way of doors, carts and trains
  var A = F.place(W, w.a), B = F.place(W, w.b); if (!A || !B) return []; var key = N.v + ':' + S.v + ':' + A.b.length + ':' + B.b.length; if (w._p && w._k === key) return w._p;
  var d = K.dist(A.x, A.y, B.x, B.y), e0 = Math.min(0.3, 5 / d), n = Math.max(2, Math.round((d - 10) / E.STEP)), P = [], G = N.map(W), H = F.blocks(W), So = K.solids ? K.solids(W) : null;
  for (var i = 0; i <= n; i++) { var z = e0 + (1 - 2 * e0) * i / n, x0 = K.lerp(A.x, B.x, z), y0 = K.lerp(A.y, B.y, z), b = null, bs = 9; for (var v = -2; v <= 2; v++) for (var u = -2; u <= 2; u++) { var x = Math.round(x0) + u, y = Math.round(y0) + v, j = y * W.w + x, s = Math.hypot(x - x0, y - y0); if (s >= bs || !K.inb(W, x, y) || K.isWater(W, x, y) || G.c[j] || H[j] || H[j + W.w] || H[j - W.w] || H[j + 1] || H[j - 1] || So && So[j] || S.on(W, x, y) || W.obj[j] && /^(lm_|rich_|ruin|tree)/.test(W.obj[j].k)) continue; bs = s; b = [x, y]; } if (b && !(P.length && P[P.length - 1][0] === b[0] && P[P.length - 1][1] === b[1])) P.push(b); }
  hide(w, '_p', P); hide(w, '_k', key); return P;
};
E.mend = function (W) { // a town that is gone takes its wires with it, and whoever hung on the end of them is in the dark again
  var O = W.folk, w = O.wires; if (!w) return; var k = w.filter(function (r) { return F.place(W, r.a) && F.place(W, r.b); }); if (k.length !== w.length) O.wires = w = k;
  var live = {}, todo = O.pl.filter(function (q) { return has(q, 'power'); }).map(function (q) { return q.id; }); while (todo.length) { var id = todo.pop(); if (live[id]) continue; live[id] = 1; w.forEach(function (r) { if (r.a === id) todo.push(r.b); else if (r.b === id) todo.push(r.a); }); }
  O.pl.forEach(function (q) { if (q.pw && !live[q.id]) { q.pw = 0; } });
};
E.raise = function (W, q, k) { // a big building in a crowded town: if there is no room, the windmill has had its day
  if (F.raise(W, q, k)) return true; var i = q.b.findIndex(function (b) { return b[2] === 'mill'; }); if (i < 0) return false; var b = q.b[i]; q.b[i] = [b[0], b[1], k, W.t]; if (K.Founders) K.Founders.gone(W, q, b); N.v++; F.hist(W, 'The windmill at ' + q.n + ' comes down. It worked for nothing for hundreds of years, and nobody thought to thank it.'); return true;
};
E.light = function (W, q, from) {
  var O = W.folk, home = q === O.pl[0]; q.pw = W.t; if (!O.volt) { O.volt = 1; var who = D.captain(W, q); F.tell(W, (who ? who.n + ' of ' + q.n : q.n) + ' turns a wheel in a brick house, and every lamp in the town comes on at once. Nobody lit them. Half the people cheer, and the other half go and get their children.', 'wonder'); return; }
  if (home) F.tell(W, from ? 'The wires reach Home from ' + from.n + '. Adam and Eve are asked to press the switch, and they press it together.' : 'Home builds a power house. Adam and Eve are asked to press the switch, and they press it together.', 'wonder');
  else F.tell(W, from ? K.pick(['The wires reach {q} from {f}. The lamplighter is given a chair and a pension.', 'The wires reach {q} from {f}. A dog barks at the street all night.', 'The wires reach {q} from {f}. People see how dusty their houses are.', 'The wires reach {q} from {f}. Nobody sleeps, because it does not seem to be night.']).replace('{q}', q.n).replace('{f}', from.n) : q.n + ' builds a power house of its own and is lit from end to end.', C.big(W, 'folk'));
};
E.black = function (W, q, days, why) { // the lights go out
  q.dk = W.t + K.DAY * days; var O = W.folk; if (q !== O.pl[0] && O.blk) return; if (q === O.pl[0]) { if (W.t - (O.blkT || -1e9) < K.DAY * 60) return; O.blkT = W.t; } O.blk = 1; F.tell(W, why.replace('{q}', q.n) + ' Everybody comes outside, and somebody\'s child asks what all those lights in the sky are.', 'wonder');
};
E.tick = function (W, dt) {
  var O = W.folk; if (!O || !O.tr.some(function (T) { return T.lv >= E.LV; })) return; var w = O.wires = O.wires || []; E.mend(W); w = O.wires; var away = !!(K.Skip && K.Skip.on);
  O.pl.forEach(function (q, i) {
    var T = F.tribe(W, q.tr), pop = F.size(W, q), home = !i, who; if (q.pw) { q.food = Math.min(1, q.food + dt * 0.002); T.k += dt * 3; }
    if (T.lv < E.LV) return; if (pop < 90 && !home) return;
    if (!q.pw && K.chance(dt * (home ? 0.3 : 0.1))) { var o = E.link(W, q); if (o) { w.push({ a: o.id, b: q.id, t: W.t }); N.v++; E.light(W, q, o); } else if (E.raise(W, q, 'power')) E.light(W, q, null); }
    if (!q.pw) return;
    if (pop > 240 && !has(q, 'cinema') && W.t - q.pw > K.DAY * 8 && K.chance(dt * (home ? 0.1 : 0.03)) && F.raise(W, q, 'cinema') && !O.film) { O.film = 1; F.tell(W, 'In ' + q.n + ' they hang up a sheet in the dark and show a train coming on it. The front row leaves by the window.', 'wonder'); }
    if (!T.mast && W.t - q.pw > K.DAY * 15 && K.chance(dt * (home ? 0.06 : 0.015)) && F.raise(W, q, 'mast')) { T.mast = W.t; if (!O.air) { O.air = W.t; who = D.captain(W, q); F.tell(W, (who ? who.n : 'Somebody') + ' of ' + q.n + ' says good evening into a box, and they hear it on the other side of the sea. There is a long silence while everybody thinks of something to say.', 'wonder'); } }
    if (!T.mc && W.t - q.pw > K.DAY * 6 && K.chance(dt * 0.05)) { T.mc = W.t; if (!O.motor) { O.motor = W.t; who = D.captain(W, q); F.tell(W, (who ? who.n : 'Somebody') + ' drives through ' + q.n + ' in a cart with nothing pulling it. The horses watch it go by and say nothing.', 'wonder'); } else F.tell(W, 'The first motorcar comes to ' + q.n + '. It gets as far as the pond.', C.big(W, 'folk')); }
    if (!O.phone && W.t - q.pw > K.DAY * 12 && w.length && K.chance(dt * 0.06)) { O.phone = W.t; var r = w[0], a = F.place(W, r.a), b = F.place(W, r.b); F.tell(W, 'Somebody in ' + a.n + ' picks up a cup on a string of wire and talks to somebody in ' + b.n + '. They talk about the weather. It is the same weather.', 'wonder'); }
    if (home && W.weather && W.weather.k === 'storm' && !away && !E.dark(W, q) && K.chance(dt * 0.35)) E.black(W, q, K.rf(0.5, 0.9), 'The storm brings the wires down, and {q} goes dark.');
  });
  w.forEach(function (r) { if (!K.chance(dt * 0.0025)) return; var q = F.place(W, r.b); if (q && q.pw && !E.dark(W, q)) E.black(W, q, K.rf(0.4, 1), K.pick(['A goose flies into the wires, and {q} goes dark.', 'A tree falls on the wires, and {q} goes dark.', 'The wind takes the wires down outside {q}, and the whole town goes dark.'])); });
  if (O.air) { var M = O.tr.filter(function (T) { return T.mast && T.n0; }), i, j; O.rel = O.rel || {}; for (i = 0; i < M.length; i++) for (j = 0; j < i; j++) { var key = C.key(M[i].id, M[j].id); O.rel[key] = Math.min(1, (O.rel[key] == null ? 0.1 : O.rel[key]) + dt * 0.004); } } // it is harder to hate somebody whose songs you know
};
var folk0 = K.folkTick; K.folkTick = function (W) { folk0(W); E.tick(W, F.dt()); };
var load0 = K.deserialize; K.deserialize = function (s) { var W = load0(s); E.v++; return W; };

// ---- what the first two make of it
var L = K.Founders, home = function (f) { return function (W, q) { return !!q && f(W, q); }; };
L.SEEN.push(
  ['volt', function (W) { return !!W.folk.volt; }, 'the news of the lamps', 0.4, 'They say there is a town where the lamps light themselves. I said, who carries the ember? They said, nobody. I did not like the sound of that.', 'There is a light that is not a fire. I asked if it was a star, and the man said, sort of, and then he could not explain either one.'],
  ['bulb', home(function (W, q) { return !!q.pw; }), 'the light with no fire', 1, 'I pressed it and the whole town came on. The first time, it took me four days and most of the skin on my hands. I pressed it again, to be sure. Then I had to press it again, because it went off.', 'We pressed the switch together. Everybody looked up at the lamps, and I looked at him, lit up like the first night, with his mouth open.'],
  ['wire', home(function (W, q) { return !!q.pw && W.t - q.pw > K.DAY * 5; }), 'the birds on the wires', 0.2, 'I put my ear to the pole. It hums. It is the same note as bees, and I left it alone for the same reason.', 'The birds sit on the wires in the evening, all in a row, as if somebody had written them down.'],
  ['house5', home(function (W, q) { return N.era(F.tribe(W, q.tr).lv) >= 5; }), 'the house with a switch', 0.5, 'There is a cupboard in our house that keeps the winter in. I put my head inside it. I spent my whole life trying to get winter out.', 'Hot water comes out of the wall. I have carried water every day since there was water. I sat on the edge of the bath and let it run.'],
  ['motor', home(function (W, q) { return !!F.tribe(W, q.tr).mc; }), 'the first motorcar', 0.6, 'It has no horse. I walked all the way round it, looking for the horse. The man said there were twelve in there. I have not slept well since.', 'He let me ride in it. My hat went into the river. We got there so fast that I had not thought of anything to say yet.'],
  ['film', home(function (W, q) { return has(q, 'cinema'); }), 'the picture house', 0.8, 'They made a picture of us, and it moves. The man who is me is taller than me and never once looks for his spear. Eve cried. I had something in my eye.', 'They showed us the first morning, on a sheet, with music. It was all wrong. There was no music, and we were so cold. I went again the next night.'],
  ['air', function (W) { return !!W.folk.air; }, 'the voice in the box', 0.7, 'There is a man in a box who tells me what the weather is. I am standing in it.', 'I can hear people on the other side of the world, singing. I do not know one word. I know the tune, though. I used to hum it to Cain.'],
  ['phone', function (W) { return !!W.folk.phone; }, 'the talking wire', 0.5, 'The wall rang. I picked it up, and it was somebody\'s daughter, asking if I was eating enough. I shouted, because she was a long way off.', 'I can talk to them now, the ones who went away in boats. For all those years I only had the smoke to go by.'],
  ['black', home(function (W, q) { return q.dk > 0; }), 'the night the lights went out', 0.6, 'All the lamps went out, and nobody knew what to do. I did. I had a fire going before the first child cried. They all came and sat round it.', 'It went dark, and there they all were, every star, just where we left them. He took my hand. Nobody else could see that it was the first night again.'],
  ['y6000', function (W) { return W.t / K.DAY >= 6000; }, 'six thousand years', 0.6, 'Six thousand years. They have written down everything I ever said, and most of it is about fish.', 'Six thousand years. A child asked me what was here before. I said, it was very quiet, and then there was him.']
);
})();
