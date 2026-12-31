'use strict';
// Motes — boot, the loop, touch, saving, and the voice from the sky.

var M = K.Main = { speed: 1, acc: 0, last: 0, hot: null, db: null, uid: null, lastSave: 0, dirty: false };
var LS_KEY = 'kith.save.v2', EPOCH = 2; // Dec 24, 2026: everybody starts on a fresh world. Worlds from before (v1) are never read again, and never touched

// ---------- saving
M.saveLocal = function () { // M.saved says whether it really went in
  if (!K.W || !M.started) return; // the island behind the title screen is never saved over a real one
  if (K.Skip.on) K.Skip.settle(K.W);
  var s = K.serialize(K.W), prev = M.prevSave(); M.saved = false;
  if (M.keepOld(K.W.seed)) try { try { localStorage.setItem(LS_KEY, s); } catch (e0) { localStorage.removeItem(LS_KEY + '.v57'); localStorage.setItem(LS_KEY, s); } M.saved = true; } catch (e) { // no room. What was there before is still there
    if (prev && M.prevSave() !== prev) try { localStorage.setItem(LS_KEY + '.prev', prev); } catch (e2) { }
  }
  if (!M.saved && Date.now() - (M.warned || 0) > 6e5) { M.warned = Date.now(); K.UI.toast('This phone is out of room, so this world can\'t be saved right now. Free up some space, and it will try again.', 'danger'); }
  return s;
};
// ---- the world before this one. A saved world is only ever written over once it has been kept, or once the player has said to let it go
M.YOUNG = 3; // days. A world this new never pushes out an older one that was kept
M.dayIn = function (s) { try { return K.dayOf(JSON.parse(s).t) || 0; } catch (e) { return 0; } };
M.isSeed = function (s, seed) { return s.indexOf('"seed":' + (seed || 0) + ',') >= 0; };
M.barely = function (old, prev) { var d = M.dayIn(old); return d <= M.YOUNG && M.dayIn(prev) > d; };
M.keepOld = function (seed) { // true when it is safe to write world number `seed` over the main save
  try {
    var old = localStorage.getItem(LS_KEY); if (!old || old.length < 2000 || M.isSeed(old, seed) || M.letGo === seed) return true;
    var prev = M.prevSave(); if (prev && !M.isSeed(prev, seed) && M.barely(old, prev)) return true;
    if (prev !== old) localStorage.setItem(LS_KEY + '.prev', old); return true;
  } catch (e) { return false; }
};
M.bestSave = function () { var b = M.localSave(); return M.cloud && (!b || M.cloud.at > b.at + 5000) ? M.cloud : b; };
M.fate = function () { // what a new world would do to the ones already here, in words
  var now = K.W && M.started, b = now ? null : M.bestSave(), cur = now ? K.serialize(K.W) : b && b.s, prev = M.prevSave(); if (!cur) return '';
  var d = M.dayIn(cur), same = prev && M.isSeed(cur, (/"seed":(-?\d+),/.exec(prev) || [])[1]);
  if (prev && !same && M.barely(cur, prev)) return 'Your world has only reached day ' + d + ', so it will not be kept. The older one you kept, from day ' + M.dayIn(prev) + ', stays safe in Settings.';
  return 'Your world, on day ' + d + ', will be kept, and you can bring it back from Settings.' + (prev && !same ? ' Only one can be kept, so the one kept before it, from day ' + M.dayIn(prev) + ', will be <b>gone for good</b>.' : '');
};
M.askNew = function (box, no) { // the same question on the first screen and in Settings
  var ask = function (h, yes, go) {
    box.innerHTML = '<div class="now">' + h + '<p style="display:flex;gap:8px;margin:10px 0 0;flex-wrap:wrap"><button class="btn main" id="noNew">' + no + '</button><button class="btn" id="yesNew">' + yes + '</button></p></div>';
    $('noNew').onclick = function () { box.innerHTML = ''; };
    $('yesNew').onclick = go;
  };
  ask('A new world begins with two new people. ' + M.fate(), 'Start a new world', function () {
    if (M.newIsland()) { box.innerHTML = ''; return; }
    ask('<b>This phone is out of room, so your world can\'t be kept beside a new one.</b> Nothing has changed. You can free up some space and try again. If you start anyway, your world is gone for good.', 'Start anyway and lose it', function () { box.innerHTML = ''; M.newIsland(true); });
  });
};
M.packStr = async function (s) {
  if (typeof CompressionStream === 'undefined') return { z: 0, d: s };
  var cs = new Blob([s]).stream().pipeThrough(new CompressionStream('gzip'));
  var buf = new Uint8Array(await new Response(cs).arrayBuffer());
  var bin = ''; for (var i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
  return { z: 1, d: btoa(bin) };
};
M.unpackStr = async function (o) {
  if (!o) return null;
  if (!o.z) return o.d;
  var bin = atob(o.d), u = new Uint8Array(bin.length);
  for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  var ds = new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'));
  return await new Response(ds).text();
};
M.saving = false;
M.save = async function () {
  var s = M.saveLocal();
  M.lastSave = Date.now();
  if (!s || !M.db || !M.uid || M.saving) return;
  M.saving = true;
  try {
    var p = await M.packStr(s);
    await M.db.doc('data/users/' + M.uid + '/kith').set({ v: 1, savedAt: Date.now(), z: p.z, d: p.d, seed: K.W.seed || 0, ep: EPOCH });
  } catch (e) { console.warn('cloud save failed', e && e.message); }
  M.saving = false;
};
M.loadCloud = async function () {
  if (!M.db || !M.uid) return null;
  try {
    var snap = await Promise.race([M.db.doc('data/users/' + M.uid + '/kith').get(), new Promise(function (_, rej) { setTimeout(function () { rej(new Error('timeout')); }, 10000); })]);
    if (!snap.exists) return null;
    var d = snap.data(); if (d.ep !== EPOCH) return null;
    var s = await M.unpackStr(d);
    return s ? { s: s, at: d.savedAt || 0 } : null;
  } catch (e) { return null; }
};
M.localSave = function () {
  try { var s = localStorage.getItem(LS_KEY); if (!s) return null; var at = 0; try { at = JSON.parse(s).savedAt || 0; } catch (e) { } return { s: s, at: at }; } catch (e) { return null; }
};

// ---------- start
M.start = function (W, away) {
  if (K.Atlas.on) K.Atlas.close();
  K.W = W;
  K.UI.mode = null; $('banner').hidden = true; R.seen = {}; K.Power.close();
  $('intro').hidden = true;
  R.cam.x = W.agents[0].x + 0.5; R.cam.y = W.agents[0].y; R.cam.z = Math.max(2.5, Math.min(4, window.innerWidth / 130));
  M.started = true;
  M.claim();
  R.follow = 0;
  R.chunks = {}; R.cache = {};
  K.Power.fresh();
  W.agents.forEach(function (a) { if (!W.folk || !W.folk.elders) a.tempName = a.idn === 1 ? 'Eve' : 'Adam'; if (a.look.fem == null) { a.look.fem = a.idn === 1; if (a.look.fem) a.look.style = 1; else if (a.look.style === 1) a.look.style = 0; } });
  K.UI.init(W);
  M.setSpeed(M.speed || 1);
  if (away) M.awayReport(away);
  M.lastDay = K.dayOf(W.t);
  if (W.told58) { var t58 = W.told58; delete W.told58; K.UI.overlay('Everybody is real now', '<p>Your world used to say it had <b>' + t58[0].toLocaleString('en') + '</b> people. Nearly all of them were only a number.</p><p>Now there are <b>' + t58[1].toLocaleString('en') + '</b>, and every one is a real person. They have parents, a body that takes after them, work they are good or bad at, and enough to eat or not.</p><p>Nobody died. Every village, every name and all of your history are still here. Tap anybody to see what they are thinking.</p>'); }
  if (K.Snd.on) K.Snd.init();
  K.Snd.set(K.Snd.on);
  K.Hints.show();
  M.ready();
};
// Only one window plays the island at a time, so two windows never save over each other.
M.tabId = Math.random().toString(36).slice(2);
M.claim = function () {
  try {
    if (!M.bc && typeof BroadcastChannel !== 'undefined') {
      M.bc = new BroadcastChannel('kith');
      M.bc.onmessage = function (e) {
        if (!e.data || e.data.k !== 'here' || e.data.id === M.tabId || !M.started) return;
        M.saveLocal(); M.started = false; M.setSpeed(0);
        var d = document.createElement('div'); d.id = 'elsewhere';
        d.innerHTML = '<div><b>Motes is open in another window.</b><br>It is paused here so the two don\'t mix up your island.<br><br><button class="btn">Play here instead</button></div>';
        d.onclick = function () { location.reload(); };
        document.body.appendChild(d);
      };
    }
    if (M.bc) M.bc.postMessage({ k: 'here', id: M.tabId });
  } catch (e) { }
};
M.newIsland = function (letGo) { // false when the world being left behind could not be kept, and then nothing has changed
  var seed = (Math.random() * 1e9) | 0, b = M.bestSave();
  if (!letGo) {
    if (M.started) { M.saveLocal(); if (!M.saved) return false; } // so the island being left behind is backed up as it is right now
    else if (b && b === M.cloud) { if (!M.keepOld((/"seed":(-?\d+),/.exec(b.s) || [])[1])) return false; try { localStorage.setItem(LS_KEY, b.s); } catch (e) { return false; } }
    if (!M.keepOld(seed)) return false;
  } else M.letGo = seed;
  $('overlay').hidden = true;
  var W = K.newGame(seed); W.seed = seed;
  K.UI.closeSheet && K.UI.open != null && K.UI.closeSheet();
  M.start(W, null);
  M.save(); return true;
};
M.resume = function (str) {
  var W = K.deserialize(str);
  K.W = W; if (W.told58) try { localStorage.setItem(LS_KEY + '.v57', str); } catch (e) { } // how it was before everybody became real, in case anything about that was wrong
  // The island only lives while the game is open: no catching up on time spent away.
  M.start(W, null); K.Show.welcome(W);
};
// the island before this one, if there was one: swaps the two, so nothing is lost either way
M.prevSave = function () { try { return localStorage.getItem(LS_KEY + '.prev'); } catch (e) { return null; } };
M.swapBack = function () {
  var s = M.prevSave(), was = { W: K.W, n: K.noiseSeed }; if (!s) return;
  M.saveLocal(); if (!M.saved) { K.UI.toast('This phone is out of room, so the two can\'t be swapped safely. Nothing has changed.', 'danger'); return; }
  was.rs = K.rs;
  try { var W = K.deserialize(s); M.start(W, null); } catch (e) { // a damaged backup: put everything back as it was
    console.warn('swap', e && e.message); K.W = was.W; K.noiseSeed = was.n; K.rs = was.rs; K.Folk._ix = K.Folk._fb = null; M.start(was.W, null);
    K.UI.toast('That world is damaged and can\'t be opened. You are back in the one you were playing.', 'danger'); return;
  }
  M.save();
};
// one bad moment in the simulation must never freeze the screen: let go of what they were doing and carry on
M.stepSafe = function (W) {
  try { K.step(W); } catch (e) {
    M.trips = (M.trips || 0) + 1; if (M.trips < 4) console.warn('step', e && e.stack);
    W.agents.forEach(function (a) { a.act = null; a.goal = null; a.path = null; a.plan = []; });
  }
};
M.awayReport = function (a) {
  var hrs = a.secs / 3600;
  var span = hrs >= 1 ? Math.round(hrs) + ' hour' + (Math.round(hrs) === 1 ? '' : 's') : Math.round(a.secs / 60) + ' minutes';
  var big = a.logs.filter(function (e) { return e.kind !== 'note'; }).slice(-14);
  var gameDays = (a.ran / K.DAY);
  var h = '<p class="muted">You were gone ' + span + '. ' + (gameDays >= 0.1 ? 'About ' + (gameDays < 1 ? 'part of a day' : Math.round(gameDays * 10) / 10 + ' days') + ' passed for them.' : '') + '</p>';
  h += big.length ? big.map(function (e) { return '<div class="log ' + e.kind + '">' + K.esc(e.text) + '<small>Day ' + K.dayOf(e.t) + ', ' + K.fmtTime(e.t) + '</small></div>'; }).join('') : '<p>Nothing big happened. They carried on with their lives.</p>';
  K.UI.overlay('While you were away', h);
};

// ---------- loop
M.setSpeed = function (s) {
  M.speed = s; if (K.Show) K.Show.hushT = 0;
  document.querySelectorAll('#speed button').forEach(function (b) { b.classList.toggle('on', +b.dataset.s === s); if (s) b.classList.toggle('cur', +b.dataset.s === s); });
};
// The night goes by quickly while nobody is watching closely: fast when both sleep, a little less so when one is only up
// for a drink or on the way to bed. Any touch, or anything worth seeing, brings back the chosen speed.
M.NIGHT = 30; M.touchT = 0; M.rush = 0; M.nights = true;
try { M.nights = localStorage.getItem('kith.nights') !== '0'; } catch (e) { }
['pointerdown', 'pointermove', 'wheel', 'keydown'].forEach(function (k) { window.addEventListener(k, function (e) { if (k !== 'pointermove' || e.buttons) M.touchT = performance.now(); }, { capture: true, passive: true }); });
M.WORTH = /^(l_|pray|rescue|reunite|comfort|heal|makeup|music|down)/; // things to see even at night
M.nightSpeed = function (W) { // 0 when time should be left alone
  if (!M.nights || !M.started || !(M.speed > 0) || K.UI.mode || !$('overlay').hidden || W.agents.some(function (a) { return a.down; })) return 0;
  if (performance.now() - M.touchT < (K.UI.open == null ? K.Power.on ? 20000 : 2500 : 8000)) return 0; // an open panel gets longer, for reading
  var up = W.agents.filter(function (a) { return !a.asleep; }), h = K.hourOf(W.t); if (!up.length) return M.NIGHT;
  if (h < 20.5 && h >= 6 || up.some(function (a) { return a.act && a.act.k === 'sail' || a.goal && M.WORTH.test(a.goal.g); })) return 0;
  return up.length === 1 || up.every(function (a) { return a.goal && a.goal.g === 'sleep'; }) ? 10 : 0;
};
// the world moves ten times a second; the picture glides between those moments
M.mark = function (W) { W.agents.forEach(function (a) { a._px = a.x; a._py = a.y; }); W.animals.forEach(function (a) { a._px = a.x; a._py = a.y; }); W.structs.forEach(function (s) { if (s.sx != null) { s._px = s.sx; s._py = s.sy; } }); };
M.camTick2 = function (W, dt) {
  var f = K.clamp(M.acc, 0, 1), back = [], g = function (o, kx, ky) {
    var x = o[kx], y = o[ky], px = o._px, py = o._py; if (px == null || x === px && y === py || Math.abs(x - px) > 1.5 || Math.abs(y - py) > 1.5) return;
    back.push([o, kx, ky, x, y]); o[kx] = px + (x - px) * f; o[ky] = py + (y - py) * f;
  };
  W.agents.forEach(function (a) { g(a, 'x', 'y'); }); W.animals.forEach(function (a) { g(a, 'x', 'y'); }); W.structs.forEach(function (s) { if (s.sx != null) g(s, 'sx', 'sy'); });
  var d0 = performance.now(); try { if (K.Atlas.on) K.Atlas.frame(); if (!K.Atlas.on) M.camTick(W, dt); M.odd = !M.odd; var skip = M.speed >= 10 && M.drew > 14 && M.odd; if (K.Atlas.mix < 1 && !skip) R.draw(W, $('map')); if (!skip) M.drew = (M.drew || 0) * 0.8 + (performance.now() - d0) * 0.2; M.early(W); } finally { back.forEach(function (b) { b[0][b[1]] = b[3]; b[0][b[2]] = b[4]; }); }
};
// A phone that can't keep up gets a slightly softer picture, one step at a time, and never sharper again until the game is opened next
M.pace = function (gap) {
  if (document.hidden || K.Atlas.on || K.Skip.on || M.speed >= 10 || M.rush || gap > 0.24) { M.pn = M.pt = 0; return; }
  M.pn = (M.pn || 0) + 1; M.pt = (M.pt || 0) + gap; if (M.pt < 5) return; var ms = M.pt / M.pn * 1000; M.pn = M.pt = 0; if (ms < 36) return;
  var now = R.sharp || Math.min(window.devicePixelRatio || 1, 2.5); if (now > 1.25) R.sharp = Math.max(1.25, now - 0.5);
};
// Writing the whole world down takes a moment, so it waits for one when nothing else is going on
M.saveSoon = function () { if (M.svq) return; if (!window.requestIdleCallback) { M.save(); return; } M.svq = 1; requestIdleCallback(function () { M.svq = 0; if (M.started && K.W) M.save(); }, { timeout: 4000 }); };
M.frame = function (ts) {
  requestAnimationFrame(M.frame);
  var W = K.W; if (!W) return;
  var dt = Math.min(0.25, (ts - (M.last || ts)) / 1000); M.last = ts; M.pace(dt);
  if (K.Skip.on) K.Skip.frame(W, dt); else if (M.speed > 0 && !document.hidden) {
    var goal = M.nightSpeed(W), fast = goal > M.speed; M.rush = fast ? Math.min(goal, Math.max(M.rush, M.speed) + dt * 40) : 0;
    var hush = K.Show.hush() && !fast; M.acc += dt * 10 * (hush ? Math.min(1, M.speed) : fast ? M.rush : M.speed);
    var n = Math.floor(M.acc); M.acc -= n;
    var t0 = performance.now(), most = M.speed < 10 || M.cam.down ? 24 : K.clamp(M.drew || 0, 24, 60); // at 10 and 30 times, a slow phone gives as long to living as to drawing
    for (var i = 0; i < n; i++) { if (i === n - 1) M.mark(W); M.stepSafe(W); if (!hush && !fast && K.Show.hush()) { M.acc = 0; break; } if (M.rush && M.nightSpeed(W) !== goal) { M.acc = 0; break; } if (performance.now() - t0 > most) { M.acc = 0; break; } }
    if (n) M.dirty = true;
    if (fast) M.slept = 1; else if (M.slept && K.hourOf(W.t) >= 5 && K.hourOf(W.t) < 11) { M.slept = 0; K.Show.morning(W); }
  }
  M.viewT = (M.viewT || 0) + dt;
  if (M.viewT > 0.2) {
    M.viewT = 0;
    var V = { l: 0, t: $('top').getBoundingClientRect().bottom - 10, r: window.innerWidth, b: window.innerHeight };
    var sh = $('sheet');
    if (!sh.hidden) { var sr = sh.getBoundingClientRect(); if (sr.left > window.innerWidth * 0.4) V.r = sr.left; else V.b = sr.top; }
    else { var cr = $('cards').getBoundingClientRect(); V.b = cr.top + 10; }
    V.t += 40; // room for their speech above the head
    R.view = V;
  }
  var np = $('nightPill'), slowed = M.speed > 1 && K.Show.hush(), busy = (M.rush > 0 || slowed) && M.speed > 0, show = busy || M.lost && !K.Atlas.on; if (np && show) { var nt = !busy ? '☁️ Nobody has been here yet' : slowed && !M.rush ? '✨ A big moment. Time has slowed' : '💤 The night is passing'; if (np.textContent !== nt) np.textContent = nt; } if (np && np.hidden === show) np.hidden = !show;
  M.camTick2(W, dt);
  M.uiT = (M.uiT || 0) + dt;
  if (M.uiT > 0.35) {
    M.uiT = 0;
    $('day').textContent = 'Day ' + K.dayOf(W.t);
    var wx = W.weather.k === 'clear' ? '' : ' · ' + W.weather.k;
    var narrow = window.innerWidth < 520, wy = R.follow == null ? R.cam.y : W.agents[R.follow].y, tmp = Math.round(K.tempAt(W, wy)), sea = K.cap(K.SEASONS[K.seasonAt(W, wy)]);
    $('tinfo').textContent = narrow ? K.fmtTime(W.t).replace(/:\d+ ?/, '') + ' · ' + tmp + '°' : sea + ' · ' + K.fmtTime(W.t) + wx + ' · ' + tmp + '°';
    $('day').textContent = narrow ? { Spring: '🌱', Summer: '☀️', Autumn: '🍂', Winter: '❄️' }[sea] + ' Day ' + K.dayOf(W.t) : 'Day ' + K.dayOf(W.t);
    var pp = W.folk ? K.Folk.total(W) : 2; if (pp > 2) { if (narrow) $('tinfo').textContent = K.fmtTime(W.t).replace(/:\d+ ?/, '') + ' · ' + (pp > 999499 ? (pp / 1e6).toFixed(1) + 'm' : pp > 9999 ? Math.round(pp / 1000) + 'k' : pp) + (pp > 99499 ? '' : ' alive'); else $('day').textContent += ' · ' + pp.toLocaleString('en') + ' people'; }
    K.Show.watch(W); K.UI.renderCards(); K.Show.glow(W);
    if (K.UI.open != null) K.UI.renderSheet();
  }
  if (M.dirty && Date.now() - M.lastSave > (M.cam.down || K.Atlas.fingers || M.cam.tz != null ? 90000 : 40000)) { M.dirty = false; M.lastSave = Date.now(); M.saveSoon(); }
  M.sndT = (M.sndT || 0) + dt;
  if (M.sndT > 0.25) { M.sndT = 0; try { K.Snd.ambient(W); } catch (e) { } }
  $('findBtn').hidden = R.follow != null; M.lost = !K.Atlas.on && !!R.allMist; $('findBtn').classList.toggle('glow', M.lost);
  // a new morning: a little recap of yesterday
  var dnow = K.dayOf(W.t);
  if (M.lastDay && dnow !== M.lastDay) {
    var y0 = (M.lastDay - 1) * K.DAY, big = W.log.filter(function (e) { return e.t >= y0 && (e.kind === 'discovery' || e.kind === 'make' || e.kind === 'love' || e.kind === 'name' || e.kind === 'word'); });
    M.lastDay = dnow;
    if (0) K.UI.toast('Day ' + dnow + ' begins.' + (big.length ? ' Yesterday: ' + big.length + ' big moment' + (big.length > 1 ? 's' : '') + '. Tap Motes, top left, for the story.' : ''), 'sky');
  }
};

// ---------- the camera: it moves with the finger, coasts a little when let go, and zooms toward where the fingers are
M.Z0 = 1.2; M.Z1 = 8;
M.cam = { vx: 0, vy: 0, tz: null, ax: 0, ay: 0, down: 0 };
// slow painting is done ahead of time, in the quiet moments, so nothing has to stop and wait in the middle of a zoom
M.early = function (W) {
  var now = performance.now(); if (!M.started || document.hidden || M.cam.down || K.Atlas.fingers || K.Atlas.on || M.cam.tz != null || now - M.touchT < 500 || now - (M.earlyT || 0) < 140) return; M.earlyT = now;
  if (R.ahead(W)) return; if (K.Atlas.bakedW !== W || Date.now() - K.Atlas.painted > 240000) K.Atlas.warm();
};
// one pinch for the whole way, from their faces out to the globe and back
M.canRise = function () { return M.started && !K.UI.mode; };
M.pinchBy = function (k, x, y, dx, dy, t) {
  var c = M.cam, dt = Math.max(4, t - (c.pt || t)); c.zv = dt > 120 ? 0 : (c.zv || 0) * 0.7 + Math.log(k) / dt * 1000 * 0.3; c.pt = t; c.px = x; c.py = y;
  if (K.Atlas.on) { K.Atlas.pinch(k, x, y, dx, dy); return; }
  var nz = R.cam.z * k; if (nz < M.Z0 && M.canRise()) { var was = R.cam.z; M.zoomAt(x, y, M.Z0); K.Atlas.enter(); K.Atlas.pinch(Math.min(1, nz / Math.min(was, M.Z0)), x, y, dx, dy); return; }
  M.zoomAt(x, y, nz); if (R.follow == null) M.pan(dx, dy);
};
M.letGo = function (t) { // the zoom coasts a little too
  var c = M.cam, v = t - (c.pt || 0) < 70 ? K.clamp(c.zv || 0, -5, 5) : 0; c.zv = 0;
  if (K.Atlas.on) { K.Atlas.release(v); return; } if ($('globe') && !$('globe').hidden) K.Atlas.hide();
  if (Math.abs(v) > 0.4) { c.tz = K.clamp(R.cam.z * Math.exp(v * 0.1), M.Z0, M.Z1); c.ax = c.px; c.ay = c.py; c.slow = 0; }
};
M.pan = function (dx, dy) { if (K.Atlas.on) { K.Atlas.turn(dx, dy); return; } var k = 1 / (R.TS * R.cam.z); R.cam.x -= dx * k; R.cam.y -= dy * k; };
M.zoomAt = function (sx, sy, nz) { // the ground under (sx, sy) stays under it; while following someone, they stay in the middle
  nz = K.clamp(nz, M.Z0, M.Z1); var z = R.cam.z; if (nz === z) return;
  if (R.follow == null) { var k = (1 / z - 1 / nz) / R.TS; R.cam.x += (sx - R.vw / 2) * k; R.cam.y += (sy - R.vh / 2) * k; }
  R.cam.z = nz;
};
M.camTick = function (W, dt) {
  var c = M.cam;
  if (!c.down && (c.vx || c.vy) && R.follow == null) {
    R.cam.x += c.vx * dt; R.cam.y += c.vy * dt; var f = Math.exp(-dt * 4.2); c.vx *= f; c.vy *= f;
    if (Math.hypot(c.vx, c.vy) * R.TS * R.cam.z < 8) c.vx = c.vy = 0;
  }
  if (c.to) { if (c.down || R.follow != null || c.vx || c.vy) c.to = null; else { var gk = 1 - Math.exp(-dt * 8), gx = R.wx(c.to.x) - R.cam.x, gy = c.to.y - R.cam.y; R.cam.x += gx * gk; R.cam.y += gy * gk; if (Math.hypot(gx, gy) < 0.03) c.to = null; } }
  if (c.tz != null) { var z = R.cam.z, nz = z * Math.pow(c.tz / z, 1 - Math.exp(-dt * (c.slow ? 4.6 : 13))); if (Math.abs(c.tz - nz) < 0.004) { nz = c.tz; c.tz = null; c.slow = 0; } M.zoomAt(c.ax, c.ay, nz); }
  R.followTick(W, dt);
};
// go straight to someone and stay with them
M.snap = function (i) {
  var W = K.W; if (!W || !W.agents[i]) return;
  M.cam.vx = M.cam.vy = 0; R.follow = i; R.snapT = 0.45; M.aim(i); M.viewT = 1;
  M.cam.to = null; if (R.cam.z < 2) { M.cam.tz = 2.6; M.cam.slow = 0; }
};
document.addEventListener('click', function (e) { // a name anywhere in the writing takes you to that person
  var n = e.target.closest && e.target.closest('.pn'); if (!n || !K.W || !M.started) return;
  e.stopPropagation(); e.preventDefault(); var i = +n.dataset.p; K.UI.closeOverlay(); if (K.UI.open != null && K.UI.open !== i) K.UI.openSheet(i); M.snap(i);
}, true);

// ---------- input: pan, pinch, wheel, tap
M.input = function () {
  var cv = $('map'), ptrs = {}, start = null, pinch = null, moved = false, trail = [];
  var two = function () { var i = Object.keys(ptrs), a = ptrs[i[0]], b = ptrs[i[1]]; return { d: Math.max(24, Math.hypot(a.x - b.x, a.y - b.y)), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
  var still = function () { clearTimeout(M.holdT); clearInterval(M.holdT); M.ring(); };
  var pan = M.pan;
  cv.addEventListener('pointerdown', function (e) {
    if (e.button > 0) return;
    try { cv.setPointerCapture(e.pointerId); } catch (e2) { }
    ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
    var ids = Object.keys(ptrs), c = M.cam, fly = Math.hypot(c.vx || 0, c.vy || 0) * R.TS * R.cam.z > 90; c.down = ids.length; c.vx = c.vy = 0; c.tz = c.to = null; c.slow = 0; trail = [];
    if (ids.length === 1) {
      start = { x: e.clientX, y: e.clientY, t: Date.now(), fly: fly }; moved = false;
      still(); M.held = false;
      var who = M.personAt(e.clientX, e.clientY);
      if (K.UI.mode) { if (K.UI.mode.hold) M.holdT = setTimeout(function () { // breaking something takes a full ring, and says so in red
        if (moved || !start) return; M.ring(start.x, start.y, 1); K.Snd.cue('tap');
        M.holdT = setTimeout(function () { M.ring(); if (!moved && K.UI.mode && K.UI.mode.hold && start) { M.held = true; K.Power.fire(start.x, start.y); } }, 900);
      }, 180); }
      else if (who) M.holdT = setTimeout(function () {
        if (moved) return; M.held = true; M.aim(who.idn); K.Sky.pat(K.W, who);
        M.holdT = setInterval(function () { if (!moved && M.held) K.Sky.pat(K.W, who); }, 550);
      }, 420);
      else if (!K.UI.mode) M.holdT = setTimeout(function () { // a touch does nothing; a ring starts to fill, and only a full ring sends them
        if (moved || !start) return; M.ring(start.x, start.y);
        M.holdT = setTimeout(function () { M.ring(); if (!moved && !K.UI.mode && start) { M.held = true; M.guide(start.x, start.y); } }, 900);
      }, 300);
    }
    else if (ids.length === 2) { pinch = two(); pinch.far = 0; moved = true; M.held = false; still(); }
  });
  cv.addEventListener('pointermove', function (e) {
    var p = ptrs[e.pointerId]; if (!p) return;
    var dx = e.clientX - p.x, dy = e.clientY - p.y; if (!dx && !dy) return;
    p.x = e.clientX; p.y = e.clientY;
    if (pinch) {
      var q = two(); M.pinchBy(q.d / pinch.d, pinch.x, pinch.y, q.x - pinch.x, q.y - pinch.y, e.timeStamp);
      if (R.follow != null && !K.Atlas.on) { pinch.far += Math.hypot(q.x - pinch.x, q.y - pinch.y); if (pinch.far > 90) R.follow = null; } // zooming keeps following them; dragging with two fingers lets go
      pinch.d = q.d; pinch.x = q.x; pinch.y = q.y; return;
    }
    if (!start) return;
    if (!moved) {
      var sx = e.clientX - start.x, sy = e.clientY - start.y; if (Math.hypot(sx, sy) <= 8) return;
      moved = true; still(); if (M.held) return; R.follow = null; $('peek').hidden = true; trail = [{ t: e.timeStamp, x: e.clientX, y: e.clientY }]; return; // the drag starts from here, so nothing jumps
    }
    if (M.held) return;
    pan(dx, dy);
    trail.push({ t: e.timeStamp, x: e.clientX, y: e.clientY }); while (trail.length > 2 && e.timeStamp - trail[0].t > 90) trail.shift();
  });
  var up = function (e) {
    if (!ptrs[e.pointerId]) return;
    delete ptrs[e.pointerId];
    var ids = Object.keys(ptrs); M.cam.down = ids.length; still();
    if (ids.length >= 2) { pinch = two(); pinch.far = 0; return; }
    if (ids.length === 1) { pinch = null; trail = []; return; } // the finger that stays carries on from where it is
    var was = pinch || K.Atlas.on; pinch = null; if (was || M.cam.pt > e.timeStamp - 70) M.letGo(e.timeStamp);
    if (M.held) { M.held = false; start = null; return; }
    if (e.type === 'pointercancel') { start = null; return; }
    if (start && start.fly && !moved) { } // a touch that catches a gliding map only stops it
    else if (start && !was && Date.now() - start.t < (moved ? 260 : 600) && (!moved || Math.hypot(e.clientX - start.x, e.clientY - start.y) < 16)) M.tap(start.x, start.y); // a quick tap with a wobble in it is still a tap
    else if (moved && !was && trail.length > 1 && e.timeStamp - trail[trail.length - 1].t < 60) { // let go while moving: it coasts
      var a = trail[0], b = trail[trail.length - 1], s = Math.max(8, b.t - a.t) / 1000, k = -1 / (R.TS * R.cam.z), v = [(b.x - a.x) / s, (b.y - a.y) / s], m = Math.hypot(v[0], v[1]), cap = Math.min(1, 2600 / (m || 1));
      if (m > 60) { M.cam.vx = v[0] * k * cap; M.cam.vy = v[1] * k * cap; }
    }
    start = null;
  };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  cv.addEventListener('lostpointercapture', up);
  window.addEventListener('blur', function () { ptrs = {}; start = pinch = null; M.cam.down = 0; still(); });
  cv.addEventListener('wheel', function (e) {
    e.preventDefault(); var c = M.cam, d = e.deltaY * (e.deltaMode === 1 ? 30 : 1);
    c.vx = c.vy = 0; if (d > 0 && R.cam.z <= M.Z0 * 1.01 && M.canRise()) { K.Atlas.enter(); K.Atlas.wheel(Math.exp(-Math.min(d, 160) * (e.ctrlKey ? 0.008 : 0.0022)), e.clientX, e.clientY); return; }
    c.ax = e.clientX; c.ay = e.clientY; c.slow = 0; c.to = null; c.tz = K.clamp((c.tz || R.cam.z) * Math.exp(-K.clamp(d, -160, 160) * (e.ctrlKey ? 0.008 : 0.0016)), M.Z0, M.Z1);
  }, { passive: false });
  document.querySelectorAll('#speed button').forEach(function (b) { b.onclick = function () { // on a phone only pause and the speed in use are shown. Touching the one in use brings out the rest
    var s = +b.dataset.s, box = $('speed'), open = box.classList.contains('open'), small = window.innerWidth <= 520; clearTimeout(M.spT); box.classList.remove('open');
    if (!s && !M.speed) { M.setSpeed(M.was || 1); return; } if (small && !open && s && M.speed === s) { box.classList.add('open'); M.spT = setTimeout(function () { box.classList.remove('open'); }, 5000); return; }
    if (M.speed) M.was = M.speed; M.setSpeed(s); if (s) M.was = s;
  }; });
  $('bannerX').onclick = function () { K.UI.mode = null; $('banner').hidden = true; };
  $('skyBtn').onclick = function () { $('skyBtn').classList.remove('glow'); K.Sky.open(); }; K.Power.init();
  $('clock').onclick = function () { K.FolkView.open(); };
  $('worldBtn').onclick = function () { K.Atlas.open(); };
  $('findBtn').onclick = function () {
    var W = K.W, best = 0, bd = 1e9;
    W.agents.forEach(function (a) { var d = Math.hypot(R.wx(a.x) - R.cam.x, a.y - R.cam.y); if (d < bd) { bd = d; best = a.idn; } });
    if (bd < 1.5) best = 1 - best;
    M.snap(best);
  };
  $('sndBtn').onclick = function () { K.Snd.set(!K.Snd.on); };
  document.addEventListener('keydown', function (e) {
    if (!K.W || !M.started || /textarea|input/i.test(document.activeElement.tagName)) { if (e.key === 'Escape' && M.started) K.UI.closeOverlay(); return; }
    if (K.Skip.on) { if (e.key === 'Escape') { e.preventDefault(); K.Skip.stop(); } return; }
    var onBtn = /button|^a$/i.test(document.activeElement.tagName);
    if (e.key === ' ' && !onBtn) { e.preventDefault(); M.setSpeed(M.speed ? 0 : 1); }
    var sp = { '1': 1, '2': 3, '3': 10, '4': 30 }[e.key]; if (sp) M.setSpeed(sp);
    if (e.key === 'Escape') { if (K.Atlas.on) K.Atlas.back(); else if (!$('overlay').hidden) K.UI.closeOverlay(); else if (K.UI.mode && K.Power.on) K.Power.pick(K.UI.mode.id); else if (K.Power.on) K.Power.close(); else K.UI.closeSheet(); }
    if (e.key === 'Tab' && !onBtn && !e.shiftKey && $('overlay').hidden) { e.preventDefault(); var n = K.UI.open == null ? 0 : (K.UI.open + 1) % 2; K.UI.openSheet(n); M.snap(n); }
    var pk = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (pk && !K.Atlas.on && $('overlay').hidden && K.UI.open == null) { e.preventDefault(); R.follow = null; M.cam.vx = K.clamp(M.cam.vx + pk[0] * 9, -16, 16); M.cam.vy = K.clamp(M.cam.vy + pk[1] * 9, -16, 16); }
  });
};
// a tap that began on the land must not also press whatever page it has just opened under the finger
(function () { var land = false, isLand = function (e) { return e && (e.id === 'map' || e.id === 'globeCv'); };
  document.addEventListener('pointerdown', function (e) { land = isLand(e.target); }, true);
  document.addEventListener('click', function (e) { if (land && e.detail && !isLand(e.target)) { e.stopPropagation(); e.preventDefault(); } land = false; }, true);
})();
M.personAt = function (sx, sy) {
  var W = K.W; if (!W) return null;
  var p = R.toWorld(sx, sy), best = null, bd = 1.1;
  W.agents.forEach(function (a) { var d = Math.hypot(K.gdx(W, p.x, a.x + 0.5), a.y + 0.2 - p.y); if (d < bd) { bd = d; best = a; } });
  M.personD = bd; return best;
};
// whoever was tapped, opened or patted last is the one a hold on the ground will guide
M.target = 0; try { M.target = +localStorage.getItem('kith.target') === 1 ? 1 : 0; } catch (e) { }
M.aim = function (i) { M.target = i; try { localStorage.setItem('kith.target', i); } catch (e) { } };
M.ring = function (x, y, red) { var e = $('holdRing'); e.classList.remove('go'); e.classList.toggle('red', !!red); if (x == null) return; e.style.left = x + 'px'; e.style.top = y + 'px'; void e.offsetWidth; e.classList.add('go'); };
M.guide = function (sx, sy) {
  var W = K.W, a = W.agents[M.target] || W.agents[0], p = R.toWorld(sx, sy), n = K.nameOf(W, a);
  (R.ripples = R.ripples || []).push({ x: sx, y: sy, rt: Date.now() }); K.Snd.cue('tap');
  var r = K.guide(W, a, ((Math.floor(p.x) % W.w) + W.w) % W.w, Math.floor(p.y)); if (r === 'ok' || r === 'asleep') M.dirty = true;
  K.UI.toast({ ok: n + ' is heading over there.', asleep: n + ' is asleep, and will go there after waking.', down: n + ' is too weak to walk right now.', sea: n + ' is out at sea.', far: n + ' can\'t walk there from here.' }[r], 'sky');
};
M.tap = function (sx, sy) {
  var ts = $('toasts').children; // messages let drags and pinches through to the land under them; a clean tap still counts
  for (var ti = K.UI.mode ? -1 : ts.length - 1; ti >= 0; ti--) { var tr = ts[ti].getBoundingClientRect(); if (sx >= tr.left && sx <= tr.right && sy >= tr.top && sy <= tr.bottom) { ts[ti].click(); return; } }
  var W = K.W, p = R.toWorld(sx, sy);
  var tx = Math.floor(p.x), ty = Math.floor(p.y);
  (R.ripples = R.ripples || []).push({ x: sx, y: sy, rt: Date.now() });
  K.Snd.cue('tap');
  if (K.UI.mode) { // choosing a spot for something: a gift may land right on somebody, beside their feet
    K.Power.tap(((tx % W.w) + W.w) % W.w, ty, M.personAt(sx, sy), K.FolkView.at(sx, sy), sx, sy);
    return;
  }
  // double tap to zoom in
  var nowT = Date.now();
  if (M.lastTap && nowT - M.lastTap.t < 320 && Math.hypot(sx - M.lastTap.x, sy - M.lastTap.y) < 30) {
    M.lastTap = null; R.follow = null;
    M.cam.ax = sx; M.cam.ay = sy; M.cam.tz = R.cam.z < 5 ? Math.min(M.Z1, R.cam.z * 1.7) : 2.5;
    $('peek').hidden = true;
    return;
  }
  M.lastTap = { t: nowT, x: sx, y: sy };
  // people first, generous hit area
  var best = M.personAt(sx, sy);
  var fv = K.FolkView, fp = fv.at(sx, sy); if (best && fp && fv.atD + 0.15 < M.personD) best = null; // in a crowd, whoever is nearest the finger
  if (best) { K.UI.openSheet(best.idn); M.snap(best.idn); return; }
  if (!fp && fv.shipAt && fv.shipAt(sx, sy)) return; var hv = !fp && fv.houseAt(sx, sy); if (fp) { fv.sel = fp.id; fv.person(fp.id); return; } if (hv) { fv.village(hv.id); return; } fv.sel = 0;
  tx = ((tx % W.w) + W.w) % W.w; if (K.inb(W, tx, ty)) K.UI.peek(W, tx, ty, sx, sy);
};

// ---------- toasts from the story
K.onLog = function (e) {
  if (!M.catching) K.Show.log(e);
  if (!K.UI.toast || M.catching || K.Power.mute) return;
  var show = { discovery: 1, name: 1, danger: 1, wonder: 1, hope: 1 };
  if (show[e.kind]) K.UI.toast(e.text, e.kind === 'make' ? 'discovery' : e.kind, e.who);
};
R.autoCam = true;
try { R.autoCam = localStorage.getItem('kith.autocam') !== '0'; } catch (e) { }
K.onBig = function (k, a, label) {
  M.dirty = true;
  if (k === 'name' || k === 'discovery' || k === 'voyage') setTimeout(M.save, 50);
  if (M.catching) return;
  K.Show.big(k, K.W, label);
  K.Snd.cue(k === 'offer' ? 'sky' : k);
  if (navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive && (k === 'discovery' || k === 'name' || k === 'love')) try { navigator.vibrate(25); } catch (e) { }
  // the camera drifts to where something just happened, unless you are looking around yourself
  if (R.autoCam && a && a.idn != null && R.follow != null && K.UI.open == null && !K.Power.on && !M.cam.down && performance.now() - M.touchT > 6000) R.follow = a.idn;
};

// ---------- the voice from the sky (Claude)
K.Talk = { ok: false, busy: false };
// Without Claude (the home-screen app), they still hear the sky: they read its tone and any
// word for something they know, and answer from their own state, words and memories.
K.Talk.local = function (W, a, text) {
  var t = ' ' + text.toLowerCase().replace(/[^a-z' ]/g, ' ') + ' ', has = function (re) { return re.test(t); };
  var she = a.look.fem ? 'she' : 'he', her = a.look.fem ? 'her' : 'his', nm = K.nameOf(W, a), o = K.findOther(W, a), on = K.nameOf(W, o);
  var loud = text.length > 3 && text === text.toUpperCase() && /[A-Z]/.test(text) || /!!/.test(text);
  var feel = 'wonder';
  if (has(/ (hate|stupid|bad|stop|no+) /) || loud) feel = 'fear';
  else if (has(/ (love|heart|hug|kiss|care|dear|sweet|beautiful|cute) /)) feel = 'love';
  else if (has(/ (afraid|scared|safe|okay|ok|alright|worry|calm|shh) /)) feel = 'joy';
  else if (has(/ (good|well|great|proud|amazing|clever|smart|yes|brave) /)) feel = 'pride';
  else if (has(/ (sorry|miss|sad|cry|alone|lonely) /)) feel = a.om.aff > 0.3 ? 'love' : 'sad';
  else if (has(/ (who|what|why|where|how) /) || /\?/.test(text)) feel = 'wonder';
  else if (has(/ (hi|hello|hey|morning|night) /)) feel = 'joy';
  // things they know that the sky named, and things the sky asked them to make
  var ideas = [], known = Object.keys(a.known.items);
  known.forEach(function (id) { var w = K.ITEMS[id].name.toLowerCase().split(' ').pop(); if (w.length > 2 && (' ' + t + ' ').match(new RegExp(' ' + w + 's? ')) && ideas.indexOf(id) < 0) ideas.push(id); });
  var tw = t.trim().split(/ +/).filter(function (w) { return w.length > 2; });
  var hit = function (w) { return tw.some(function (x) { return w === x || w === x + 's' || (x.length > 3 && w.length > x.length && w.slice(-x.length) === x && !/^un/.test(w)); }); };
  var made = 0;
  K.RECIPES.forEach(function (r) {
    if (made) return;
    var rn = (r.id + ' ' + (typeof r.out === 'string' && K.ITEMS[r.out] ? K.ITEMS[r.out].name : '')).toLowerCase().replace(/_/g, ' ');
    if (!rn.split(' ').some(function (w) { return w.length > 2 && !/^(raw|cooked|small|big)$/.test(w) && hit(w); })) return;
    made = 1;
    r.in.forEach(function (x) { var id = known.filter(function (k) { return K.matches(k, x.t); })[0]; if (id && ideas.indexOf(id) < 0) ideas.push(id); });
  });
  ideas = ideas.slice(0, 3);
  var talksOther = has(/ (each other|together|him|her|friend|love you both) /) || t.indexOf(' ' + on.toLowerCase() + ' ') >= 0;
  // what they say aloud, in their own words
  var concepts = ideas.slice(0, 2); if (talksOther) concepts.unshift(o.id);
  if (!concepts.length) concepts = Object.keys(a.lex).filter(function (c) { return K.lexTop(a, c) && K.lexTop(a, c)[1] > 0.4; }).sort(function () { return Math.random() - 0.5; }).slice(0, 2);
  var said = concepts.map(function (c) { var w = K.lexTop(a, c); return w ? w[0] : null; }).filter(Boolean).slice(0, 3);
  var sound = { fear: 'eh?!', love: 'mmh.', joy: 'ah!', pride: 'ha!', sad: 'oh...', wonder: 'oh?' }[feel];
  var words = said.length ? K.cap(said.join(' ')) + (feel === 'wonder' ? '?' : feel === 'fear' ? '!' : '.') : sound;
  // asleep, too weak or out at sea: the voice still reaches them, but they do not get up and answer it
  var st = a.asleep ? 'z' : a.down ? 'd' : a.act && a.act.k === 'sail' ? 's' : '';
  if (st) {
    var tint = { fear: 'It frightens ' + (a.look.fem ? 'her' : 'him') + '.', love: 'Something in it is kind.', joy: 'It helps, a little.', pride: 'It sounds pleased.', sad: 'It sounds sad.', wonder: 'It sounds like a question.' }[feel];
    if (st === 'z') a.skyDream = feel;
    return Promise.resolve(K.Talk.apply(W, a, st === 'z' ? { reply: nm + ' does not wake. ' + K.cap(her) + ' eyes move under their lids, and ' + she + ' turns over. Whatever the sky said has gone into ' + her + ' sleep.', words: '', feeling: feel, idea: ideas, memory: '' } :
      st === 'd' ? { reply: nm + ' is too weak to stand. ' + K.cap(her) + ' eyes open and find the sky for a moment. ' + tint, words: '', feeling: feel, idea: [], memory: 'I could not get up, and the sky spoke to me.' } :
      { reply: nm + ' holds on to the raft and looks up from the water. There is nothing out here but the voice. ' + tint, words: words, feeling: feel, idea: ideas, memory: 'The sky spoke to me out at sea, with no land anywhere.' }));
  }
  // what they do
  var b = a.sky.b, first = b < 0.05;
  var open = first ? nm + ' freezes and looks up. Nothing up there has ever made a sound before.' :
    b > 0.6 ? nm + ' turns ' + her + ' face up at once, as if ' + she + ' was waiting for this.' :
    nm + ' stops what ' + she + ' is doing and searches the sky.';
  var tone = {
    fear: K.cap(she) + ' shrinks down, shoulders up, and edges toward ' + (o.down ? 'cover' : on) + '. The sky sounds angry.',
    love: 'Something about the sound makes ' + K.cap(nm) + ' go soft. ' + K.cap(she) + ' presses a hand to ' + her + ' chest and smiles up at nothing.',
    joy: K.cap(she) + ' lets out a long breath. Whatever the sky said, it felt like warm sun.',
    pride: K.cap(she) + ' stands a little taller and glances around, hoping ' + on + ' saw.',
    sad: K.cap(she) + ' goes quiet. The sky sounds the way ' + she + ' feels on long nights.',
    wonder: K.cap(she) + ' tilts ' + her + ' head. The sky is asking something, ' + she + ' is sure of it.'
  }[feel];
  var idea = ideas.length ? ' Then ' + her + ' eyes drop to ' + K.listText(ideas.map(K.iname)) + ', and ' + she + ' frowns in thought, as if the sky pointed at ' + (ideas.length > 1 ? 'them' : 'it') + '.' : '';
  var other = talksOther && !idea ? ' ' + K.cap(she) + ' looks over at ' + on + ' for a long moment.' : '';
  var need = !idea && !other && a.needs.food < 0.3 ? ' ' + K.cap(her) + ' stomach growls; ' + she + ' wonders if the sky could send food.' : !idea && !other && a.needs.warmth < 0.3 ? ' ' + K.cap(she) + ' rubs ' + her + ' arms. Maybe the sky could make it warmer.' : '';
  var mem = first ? 'The sky made a sound, and it was speaking to me.' : feel === 'love' ? 'The sky said something kind to me.' : feel === 'fear' ? 'The sky shouted at me.' : ideas.length ? 'The sky spoke when I was thinking of ' + K.iname(ideas[0]) + '.' : 'The sky spoke to me again.';
  return Promise.resolve(K.Talk.apply(W, a, { words: words, reply: open + ' ' + tone + idea + other + need, feeling: feel, idea: ideas, memory: mem }));
};
K.Talk.ask = async function (W, a, text) {
  if (!K.Talk.fn || a.asleep || a.down || a.act && a.act.k === 'sail') return K.Talk.local(W, a, text);
  var o = K.findOther(W, a);
  var core = a.eps.filter(function (e) { return e.core; }).slice(-8).map(function (e) { return '- ' + e.txt; });
  var recent = a.eps.slice(-8).map(function (e) { return '- ' + e.txt; });
  var words = Object.keys(a.lex).map(function (c) { var t = K.lexTop(a, c); return t ? t[0] + ' = ' + K.glossOf(W, c) : null; }).filter(Boolean).slice(0, 60);
  var knows = Object.keys(a.known.items).slice(0, 60);
  var emos = K.EMOS.filter(function (e) { return a.em[e] > 0.12; });
  var prompt = [
    'You are voicing a small person in a life simulation called Motes. ' + (W.folk && K.Folk.total(W) > 2 ? 'They and ' + (K.Folk.total(W) - 2) + ' others, all family or descended from it, live in a world with nobody else in it.' : 'Two people live alone on a tiny island.') + ' They were born with no language; they made up their own words. Life there is hard at times and they are plain-spoken about it. They do not know English.',
    'A voice from the sky (the player) just spoke to this person in English. They cannot understand the words, but they can sense tone and feeling, and they react from their own state, memories and personality.',
    '',
    'PERSON: ' + K.nameOf(W, a) + '. Traits: ' + U.TRAIT(a.traits).join(', ') + '. Loves ' + a.hobby + '. Afraid of ' + a.fear + '.',
    'Belief in the sky: ' + (a.sky.b > 0.6 ? 'strong, they talk to it' : a.sky.b > 0.25 ? 'growing' : a.sky.b > 0.05 ? 'faint' : 'none; this is the first time') + '.',
    'Doing now: ' + a.doing + '. Feeling: ' + (emos.join(', ') || 'calm') + '. Needs (0-1): food ' + a.needs.food.toFixed(2) + ', water ' + a.needs.water.toFixed(2) + ', energy ' + a.needs.energy.toFixed(2) + ', warmth ' + a.needs.warmth.toFixed(2) + '.',
    'The other person: ' + K.nameOf(W, o) + ', they are ' + U.bond(a.om.aff) + '.',
    'What they dream of making: ' + (K.ambText(W, a) || 'nothing yet') + '.' + (K.petOf(W, a) ? ' They have a tame rabbit called ' + K.petOf(W, a).nm + '.' : '') + ((a.om.grudge || 0) > 0.1 ? ' They have just quarrelled and are still sore.' : ''),
    'Day ' + K.dayOf(W.t) + ', ' + K.SEASONS[K.seasonOf(W.t)] + ', ' + K.fmtTime(W.t) + ', ' + W.weather.k + '.',
    'Where: ' + K.landName(W, K.landAt(W, a.x, a.y)) + ' (' + (K.landAt(W, a.x, a.y) === W.homeLand ? 'the island where they woke' : 'far from the island where they woke') + ').',
    'Lasting memories:', core.join('\n') || '- none',
    'Recent:', recent.join('\n') || '- none',
    'Their words (made up, word = meaning):', words.join(', ') || 'none yet',
    'Things they know (item ids): ' + knows.join(', '),
    '',
    'THE SKY SAID: "' + text.replace(/"/g, "'").slice(0, 400) + '"',
    '',
    'Reply ONLY with JSON: {"words": "what they say aloud, 1-6 words using ONLY their own made-up words above (or a sound like \\"ah!\\" if they have none)", "reply": "2-3 short sentences in English, present tense, referring to them by name or as ' + (a.look.fem ? 'she/her' : 'he/him') + ', describing what they do and feel, and what they seem to think the sky means. Gentle, specific, grounded in their memories. Never let them understand English.", "feeling": one of joy|fear|wonder|love|sad|pride|lonely, "idea": [up to 3 item ids from the known list if the sky\'s words make them want to try combining those, else []], "memory": "one short first-person sentence they will remember, or empty"}'
  ].join('\n');
  K.Talk.busy = true;
  var r;
  try { r = await K.Talk.fn.json(prompt, { modelTier: 'default' }); }
  catch (e) {
    K.Talk.busy = false;
    if (e && e.code === 'not_granted') { K.Talk.fn = null; K.Talk.ok = false; }
    return K.Talk.local(W, a, text); // Claude can't answer right now: they still hear the sky, in their own way
  }
  K.Talk.busy = false;
  return K.Talk.apply(W, a, r || {});
};
K.Talk.apply = function (W, a, r) {
  var reply = String(r.reply || 'They look up, puzzled.').slice(0, 600);
  var said = String(r.words || '').slice(0, 60);
  var feel = K.EMOS.indexOf(r.feeling) >= 0 ? r.feeling : 'wonder';
  K.feel(a, feel, 0.35);
  a.sky.b = Math.min(1, a.sky.b + 0.08);
  if (said) a.say = { text: said, gloss: 'to the sky', t: W.t, to: -1, long: true };
  if (!a.asleep) a.emote = { k: feel === 'love' ? 'heart' : feel === 'fear' ? '!' : 'spark', t: W.t };
  if (Array.isArray(r.idea)) {
    var ids = r.idea.filter(function (id) { return typeof id === 'string' && K.ITEMS[id] && a.known.items[id]; }).slice(0, 3);
    if (ids.length) a.ideas.push({ ids: ids, why: 'the sky\'s voice', str: 1.2, t: W.t });
  }
  var mem = String(r.memory || '').slice(0, 160);
  if (mem) K.remember(W, a, 'sky', mem, 0.5, 0.8, { core: a.sky.b > 0.4 ? 1 : 0, subj: 'the voice from the sky' });
  if (!a.asleep) a.thoughts.push({ t: W.t, text: 'The sky spoke to me.', k: 'sky' });
  K.log(W, 'The sky spoke to ' + K.nameOf(W, a) + (a.asleep ? ' in ' + (a.look.fem ? 'her' : 'his') + ' sleep.' : '.'), 'sky', a.idn);
  M.dirty = true;
  return { reply: reply, words: said };
};

// ---------- platform bits, all optional
M.platform = async function () {
  if (!window.claude || !window.claude.use) return;
  try {
    var db = await window.claude.use('db'), user = await window.claude.use('user');
    if (db && user) { M.db = db; M.uid = await user.id(); }
  } catch (e) { }
  try {
    var s = await window.claude.use('sample');
    if (s) { K.Talk.fn = s; K.Talk.ok = true; if (K.UI.open != null) K.UI.renderSheet(); }
  } catch (e) { }
};
M.ready = function () { };

// ---------- boot
M.boot = async function () {
  try { R.subs = localStorage.getItem('kith.subs') !== '0'; } catch (e) { }
  M.input();
  // the intro picture: two little people
  var demo = K.newGame(7); K.W = null;
  var ic = $('introPic'), c = ic.getContext('2d'); c.imageSmoothingEnabled = false;
  K.Atlas.title(demo);
  demo.agents[1].dir = -1;
  R.outfit = (function (f) { return function (a) { return a === demo.agents[0] || a === demo.agents[1] ? { tier: 0, day: a === demo.agents[0] ? 9 : 0 } : f(a); }; })(R.outfit);
  var wake = function () { // the two of them, standing on the top of the world, breathing
    if ($('intro').hidden || !ic.isConnected || K.W) return; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, ic.width, ic.height); var g = Math.max(1, ic.width / 45), S0 = R._S; c.setTransform(g, 0, 0, g, 0, 0); R._S = g; R._still = 1; var tm = Date.now() - R.t0;
    R.drawPerson(c, demo.agents[0], 17, 28, tm); R.drawPerson(c, demo.agents[1], 28, 28, tm); R._still = 0; R._S = S0; setTimeout(wake, 40);
  };
  demo.agents.forEach(function (a) { for (var k in a.em) a.em[k] = 0; a.em.joy = 1; }); Object.assign(demo.agents[0].look, { hair: '#6b4024', style: 0, shirt: '#3d8eb9' }); demo.agents[1].look.shirt = '#d9705a';
  ic.width = 360; ic.height = 240; wake();
  window.addEventListener('pagehide', function () { M.saveLocal(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) M.save(); });

  var local = M.localSave();
  if (local) $('continueBtn').hidden = false;
  $('getAppBtn').onclick = function () { K.GetApp.go(); };
  $('getAppX').onclick = function () { try { localStorage.setItem('kith.getapp.snooze', Date.now() + 3 * 864e5); } catch (e) { } K.GetApp.hide(); };
  K.GetApp.boot();
  $('beginBtn').onclick = function () { K.Snd.init(); if (M.bestSave()) M.askNew($('askNew'), 'Keep my world'); else M.newIsland(true); };
  $('continueBtn').onclick = function () {
    K.Snd.init();
    var best = M.bestSave();
    var tries = [best && best.s, M.cloud && M.cloud.s, M.prevSave()].filter(Boolean), ok = false;
    for (var i = 0; i < tries.length && !ok; i++) try { M.resume(tries[i]); ok = true; } catch (e) { console.warn('save', e && e.message); K.W = null; M.started = false; }
    if (!ok) { $('intro').hidden = false; $('continueBtn').textContent = 'That island could not be opened'; $('continueBtn').disabled = true; }
    else if (i > 1) K.UI.toast('Your newest save was damaged, so this is the last good one.', 'danger');
  };
  if (local) { $('beginBtn').textContent = 'New world'; $('beginBtn').classList.remove('main'); $('continueBtn').classList.add('main'); }
  requestAnimationFrame(M.frame);
  M.platform().then(async function () {
    M.cloud = await M.loadCloud();
    if (M.cloud && $('continueBtn').hidden) {
      $('continueBtn').hidden = false; $('continueBtn').classList.add('main');
      $('beginBtn').textContent = 'New world'; $('beginBtn').classList.remove('main');
    }
  });
};
M.boot();
// installable app with offline play when hosted on its own site (not inside Claude)
if ('serviceWorker' in navigator && location.protocol === 'https:' && !/claude|anthropic|claudeusercontent/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(function () { });
