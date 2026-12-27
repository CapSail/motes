(function () {
'use strict';
// Skipping centuries. The families, villages and peoples live on in big strides; Adam and Eve are kept as they are,
// fed and well, and the clock lands on the same hour it left. The globe is shown the whole time.
var K = window.K, F = K.Folk, U = K.UI, $ = function (i) { return document.getElementById(i); };
var S = K.Skip = { on: false, STRIDE: 600, RATE: 28 }; // ticks per stride, and at most this many years a second, so it can be watched
S.nf = function (n) { return Math.round(n).toLocaleString('en'); };
S.year = function (W) { return K.dayOf(W.t); };
S.top = function (W) { var O = W.folk; return O ? O.tr.reduce(function (m, T) { return Math.max(m, T.n0 || T.id === 0 && !T.lv ? T.lv : 0); }, 0) : 0; };
S.why = function (W) { // a reason not to, or nothing
  if (!W.folk || F.total(W) < 4 || !W.folk.pl.length) return 'Adam and Eve need a family first. Once two children are born, somebody can carry on while the years go by.';
  if (W.agents.some(function (a) { return a.act && a.act.k === 'sail'; })) return 'They are out on the water. Wait until they are ashore.';
  if (F.total(W) < 30 && W.agents.some(function (a) { return !K.isHome(W, a); })) return 'The family is still small and somebody is far from home. Wait until they are back.';
  return '';
};
S.open = function () {
  var W = K.W, no = S.why(W), top = S.top(W), h = '<p>One of their days is one year of a life. It is year <b>' + S.nf(S.year(W)) + '</b>, and the best anybody knows is <b>' + F.LV[top] + '</b>.</p>';
  if (no) { U.overlay('Skip ahead', h + '<p>' + no + '</p>'); return; }
  h += '<div class="menuList">' + [[100, '100 years', 'About four generations'], [500, '500 years', 'New villages, and peoples who no longer understand each other'], [1000, '1,000 years', 'A different world']].concat(top < F.LV.length - 1 ? [[0, 'Until the next age', 'Stops the moment somebody works out ' + F.LV[top + 1]]] : []).map(function (o) { return '<button class="btn hold" data-y="' + o[0] + '"><i></i><b>' + o[1] + '</b><small style="display:block;opacity:.75">' + o[2] + '</small></button>'; }).join('') + '</div><p class="muted" id="skipHint">Press and hold one to begin. A quick tap does nothing.</p><p class="muted">Adam and Eve live through all of it. You can stop at any moment.</p>';
  U.overlay('Skip ahead', h); $('ovBody').querySelectorAll('[data-y]').forEach(function (b) { S.hold(b, function () { S.start(+b.dataset.y); }); });
};
S.HOLD = 1200; S.hold = function (b, go) { // centuries are not to be lost to a stray thumb
  var tm = 0, x = 0, y = 0, off = function () { if (!tm) return; clearTimeout(tm); tm = 0; b.classList.remove('on'); var h = $('skipHint'); if (h) h.innerHTML = '<b>Keep holding until it fills up.</b>'; };
  var on = function () { clearTimeout(tm); b.classList.add('on'); tm = setTimeout(function () { tm = 0; b.classList.remove('on'); if (b.isConnected && (b.id === 'powFlood' ? K.Power.on : !$('overlay').hidden) && !document.hidden) go(); }, S.HOLD); };
  b.onpointerdown = function (e) { if (e.button || e.isPrimary === false) return; x = e.clientX; y = e.clientY; on(); }; b.onpointermove = function (e) { if (Math.hypot(e.clientX - x, e.clientY - y) > 14) off(); };
  b.onpointerup = b.onpointercancel = b.onpointerleave = b.onblur = off; b.oncontextmenu = function (e) { e.preventDefault(); };
  b.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!e.repeat) on(); } }; b.onkeyup = off;
};
S.start = function (years) {
  var W = K.W, M = K.Main; if (S.on || S.why(W)) return;
  U.closeOverlay(); if (U.open != null) U.closeSheet(); U.mode = null; $('banner').hidden = true; $('peek').hidden = true;
  W.agents.forEach(function (a) { if (!a.asleep) { K.endAct(W, a); a.goal = null; a.plan = []; } }); W.convo = null;
  K.Power.fresh(); S.on = true; S.t0 = W.t; S.age = years ? 0 : S.top(W) + 1; S.end = W.t + (years || 4000) * K.DAY; S.acc = 0; S.ui = 0; S.ending = 0; S.shown = ''; S.newsT = 0;
  if (K.Founders) K.Founders.learned = 0; S.was = { n: F.total(W), v: W.folk.pl.length, p: S.peoples(W), lv: S.top(W) }; S.hist0 = W.t;
  M.catching = true; M.acc = 0; M.rush = 0; F.coarse(S.STRIDE); document.body.classList.add('skipping'); $('skip').hidden = false; K.Atlas.open(); S.paint(W);
};
S.peoples = function (W) { return W.folk.tr.filter(function (T) { return T.n0 || !T.id; }).length; };
S.keep = function (W, n) { // what they carry and store is as fresh as when you left, and they are well
  var sh = function (L) { if (L) for (var i = 0; i < L.length; i++) if (L[i].b != null) L[i].b += n; };
  W.agents.forEach(function (a) { for (var k in a.needs) if (a.needs[k] < 0.75) a.needs[k] = 0.75; a.down = false; a.sick = 0; sh(a.inv); sh(a.worn);
    if (a.amb) { a.amb.t += n; if (a.amb.t2) a.amb.t2 += n; } if (a.dream) a.dream.t += n; if (a.lastArt) a.lastArt += n; if (a.ambRest) a.ambRest += n; }); // nor have they been dreaming of one thing for a thousand years
  for (var k in W.gi) sh(W.gi[k]); W.structs.forEach(function (s) { sh(s.inv); });
};
S.stride = function (W) { W.t += S.STRIDE; S.keep(W, S.STRIDE); K.folkTick(W); };
S.whole = function (W) { return (W.t - S.t0) % K.DAY === 0; };
S.settle = function (W) { try { while (!S.whole(W)) S.stride(W); } catch (e) { console.warn('settle', e && e.message); while (!S.whole(W)) W.t += S.STRIDE; } if (W.t >= S.end) S.ending = 1; }; // on to the same hour of day, so a save made on the way out keeps the clock right
S.frame = function (W, dt) {
  if (document.hidden) return; var t0 = performance.now(), day = K.DAY / S.STRIDE; S.acc = Math.min(S.acc + dt * S.RATE * day, day * 6); K.Atlas.vs = 0.16; K.Atlas.touchT = t0;
  try {
    if (S.ending && S.whole(W)) { S.finish(W); return; }
    while (S.acc >= 1 && performance.now() - t0 < 20) {
      S.acc--; S.stride(W); if (W.t >= S.end || S.age && S.top(W) >= S.age) S.ending = 1;
      if (S.ending && S.whole(W)) { S.finish(W); return; } // always a whole number of days, so it is the same time of day
    }
  } catch (e) { K.Main.trips = (K.Main.trips || 0) + 1; console.warn('skip', e && e.stack); while (!S.whole(W)) W.t += S.STRIDE; S.finish(W); return; }
  K.Main.dirty = true; S.ui += dt; if (S.ui > 0.12) { S.ui = 0; S.paint(W); }
};
S.news = function (W) { return W.folk.hist.filter(function (h) { return h.t > S.hist0 && h.k !== 'folk'; }); };
S.paint = function (W) {
  $('skipYear').textContent = 'Year ' + S.nf(S.year(W)); $('skipStat').textContent = S.nf(F.total(W)) + ' people · ' + W.folk.pl.length + ' villages · ' + F.LV[S.top(W)];
  var p = (W.t - S.t0) / (S.end - S.t0); if (S.age) { var k0 = F.NEED[S.age - 1], best = Math.max.apply(null, W.folk.tr.map(function (T) { return T.n0 ? T.k : 0; })); p = (best - k0) / (F.NEED[S.age] - k0); }
  $('skipFill').style.width = Math.round(K.clamp(p, 0, 1) * 100) + '%';
  if (performance.now() - S.newsT > 2200) { var H = W.folk.hist, e = S.news(W).pop() || H[H.length - 1]; if (e && e.t > S.t0 && e.x !== S.shown) { S.shown = e.x; S.newsT = performance.now(); $('skipNews').textContent = e.x; } }
  if (S.shown === '') $('skipNews').textContent = '';
};
S.stop = function () { if (S.on) S.ending = 1, S.acc = Math.max(S.acc, 1); };
S.finish = function (W) {
  var M = K.Main, y = Math.round((W.t - S.t0) / K.DAY), w = S.was, n = F.total(W), v = W.folk.pl.length, p = S.peoples(W), lv = S.top(W), N = S.news(W);
  S.on = false; F.coarse(0); M.catching = false; M.acc = 0; document.body.classList.remove('skipping'); $('skip').hidden = true; K.Atlas.vs = 0; K.Atlas.fly(W.spawn.x, W.spawn.y, 1); K.Atlas.list(); K.Atlas.say(); M.dirty = true; M.save();
  if (!y) return; if (N.length > 12) { var big = N.filter(function (h) { return !/ is born\.|has died|washes in|left in the stores/.test(h.x); }); if (big.length > 5) N = big; }
  if (N.length > 12) { var step = (N.length - 1) / 11; N = Array.from({ length: 12 }, function (_, i) { return N[Math.round(i * step)]; }); }
  var row = function (a, b, c) { return '<p><b>' + S.nf(b) + '</b> ' + c + (a !== b ? ' <span class="muted">(it was ' + S.nf(a) + ')</span>' : '') + '</p>'; };
  U.overlay(S.nf(y) + (y === 1 ? ' year' : ' years') + ' went by', '<p>It is year <b>' + S.nf(S.year(W)) + '</b>. ' + (lv > w.lv ? 'They had ' + F.LV[w.lv] + '. Now they have <b>' + F.LV[lv] + '</b>.' : 'The best anybody knows is still <b>' + F.LV[lv] + '</b>.') + '</p>' + row(w.n, n, n === 1 ? 'person' : 'people') + row(w.v, v, v === 1 ? 'village' : 'villages') + (p > 1 ? row(w.p, p, 'peoples, each with its own language') : '') +
    (K.Founders && K.Founders.learned ? '<p>Their children taught Adam and Eve <b>' + S.nf(K.Founders.learned) + '</b> ' + (K.Founders.learned === 1 ? 'thing' : 'things') + ' while you were away.</p>' : '') + (N.length ? '<h3>What happened</h3>' + N.map(function (h) { return '<div class="log ' + h.k + '">' + K.esc(h.x) + '<small>Year ' + S.nf(K.dayOf(h.t)) + '</small></div>'; }).join('') : '') + '<p class="muted">Close this and tap any village on the globe to go and see it.</p>');
};
$('skipStop').onclick = function () { S.stop(); };
})();
