(function () {
'use strict';
// The sky's tray: four short shelves along the bottom, with the world still in view above them. Pick one, touch the land.
// Anything that breaks needs a full press and hold, and can be taken back for a little while afterwards.
var K = window.K, U = K.UI, R = K.R, M, V = K.FolkView, F = K.Folk, X = K.Wrath, S = K.Steam, P = K.Power = { tab: 'help', on: false, back: [], live: null }, $ = function (i) { return document.getElementById(i); }, TS = 16;
var h2 = K.hash2, sin = Math.sin, cos = Math.cos, now = function () { return performance.now(); };
P.TABS = [['help', 'Help'], ['make', 'Create'], ['air', 'Weather'], ['end', 'Destroy']];
P.LIST = [
  { id: 'food', t: 'help', n: 'Feed', i: '🍞', s: 'Tap a person, a village or the ground.' },
  { id: 'heal', t: 'help', n: 'Heal', i: '💗', s: 'Tap a person, or a village that is sick.' },
  { id: 'calm', t: 'help', n: 'Calm', i: '🕊️', now: 'lullaby', s: 'Softens fear, sadness and quarrels.', ok: 'A lullaby drifts down to Adam and Eve.' },
  { id: 'meet', t: 'help', n: 'Bring together', i: '🤝', now: 'meet', s: 'Adam and Eve go and find each other.', ok: 'They set off to find each other.' },
  { id: 'hands', t: 'help', n: 'Finish work', i: '🔨', now: 'hands', s: 'Whatever Adam and Eve are making is done at once.', ok: 'Their work is finished.' },
  { id: 'house', t: 'help', n: 'Fix home', i: '🏡', now: 'house', s: 'Roof mended, fire lit, store filled.', ok: 'Home is put right.' },
  { id: 'teach', t: 'help', n: 'Teach', i: '💡', s: 'Tap Adam or Eve. They learn one new thing.' },
  { id: 'speak', t: 'help', n: 'Speak', i: '💬', s: 'Tap Adam or Eve to talk to them.' },
  { id: 'grow', t: 'make', n: 'Grow', i: '🌱', s: 'Tap a place. Plants there ripen and come back.' },
  { id: 'tree', t: 'make', n: 'Fruit tree', i: '🍎', gift: 'tree', s: 'Tap open ground.' },
  { id: 'meadow', t: 'make', n: 'Flowers', i: '🌼', gift: 'meadow', s: 'Tap open ground.' },
  { id: 'spring', t: 'make', n: 'Water', i: '💧', s: 'Tap open grass for a spring.' },
  { id: 'rabbit', t: 'make', n: 'Rabbit', i: '🐇', gift: 'rabbit', s: 'Tap open ground.' },
  { id: 'wood', t: 'make', n: 'Wood', i: '🪵', gift: 'wood', s: 'Tap where the logs should land.' },
  { id: 'stone', t: 'make', n: 'Stone', i: '🪨', gift: 'stone', s: 'Tap where the stones should land.' },
  { id: 'more', t: 'make', n: 'More gifts', i: '🎁', open: 1, s: 'Tools, clothes, food and more.' },
  { id: 'sun', t: 'air', n: 'Sunshine', i: '☀️', now: 'sun', s: 'Clears the sky.', ok: 'The clouds part.' },
  { id: 'rain', t: 'air', n: 'Rain', i: '🌧️', now: 'rain', s: 'Waters the plants and puts out fires.', ok: 'Here comes the rain.' },
  { id: 'storm', t: 'air', n: 'Storm', i: '⛈️', now: 'storm', s: 'Wind, thunder and heavy rain.', ok: 'The sky goes dark.' },
  { id: 'warm', t: 'air', n: 'Warm air', i: '🍃', now: 'warm', s: 'Warms them now, and softens a cold season.', ok: 'A warm wind goes round them.' },
  { id: 'wind', t: 'air', n: 'Fair wind', i: '⛵', now: 'wind', s: 'Adam and Eve cross the sea in half the time for 3 days.', ok: 'The wind is behind them.' },
  { id: 'rainbow', t: 'air', n: 'Rainbow', i: '🌈', now: 'rainbow', when: 'day', s: 'Only shows by day.', ok: 'Every color at once.' },
  { id: 'star', t: 'air', n: 'Falling star', i: '🌠', now: 'star', when: 'night', s: 'Only shows at night.', ok: 'There it goes.' },
  { id: 'aurora', t: 'air', n: 'Sky lights', i: '🌌', now: 'aurora', when: 'night', s: 'Only shows at night.', ok: 'The whole sky dances.' },
  { id: 'bolt', t: 'end', n: 'Lightning', i: '⚡', s: 'Strikes one spot and may start a fire.' },
  { id: 'fire', t: 'end', n: 'Fire', i: '🔥', s: 'Spreads from thing to thing. Rain puts it out.' },
  { id: 'wind2', t: 'end', n: 'Tornado', i: '🌪️', s: 'Wanders off where it likes.' },
  { id: 'quake', t: 'end', n: 'Earthquake', i: '🫨', s: 'Shakes a whole town.' },
  { id: 'wave', t: 'end', n: 'Great wave', i: '🌊', s: 'The sea comes in. Choose a place near the shore.' },
  { id: 'meteor', t: 'end', n: 'Meteor', i: '☄️', s: 'Leaves a hole where it lands.' },
  { id: 'sick', t: 'end', n: 'Sickness', i: '🦠', s: 'Goes through one village.' },
  { id: 'erase', t: 'end', n: 'Erase', i: '🧽', s: 'Removes one building, tree or thing. Nobody is hurt.' }
];
P.by = {}; P.LIST.forEach(function (p) { P.by[p.id] = p; });
var HINT = { warm: 'warm', mend: 'heal', gift: 'food', lullaby: 'calm', hands: 'hands', rainbow: 'rainbow', sun: 'sun', star: 'star', idea: 'teach' };
var hold = 'Press and hold on the map until the ring fills.';
P.blocked = function (W, p) { var nt = K.sunOf(W.t) < 0.25; if (p.when === 'day' && nt || p.when === 'night' && !nt) return p.when === 'day' ? 'By day' : 'At night'; if (p.id === 'teach' && !K.Sky.ready(W, { id: 'idea', cd: 2 })) return 'In ' + K.Sky.left(W, { id: 'idea' }); return ''; };
P.say = function (t, k) { var e = $('powSay'); e.textContent = t; e.className = k || ''; if (k) { void e.offsetWidth; e.classList.add('go'); } P.sayT = now(); };
P.rest = function () { // what the line says when nothing has just happened
  var md = U.mode, p = md && P.by[md.id]; if (md) return P.say(md.gift && !p.gift ? K.GIFT[md.gift].name + ': tap where it should land.' : p.t === 'end' ? p.n + ': ' + hold : p.n + ': ' + p.s.charAt(0).toLowerCase() + p.s.slice(1));
  var t = K.Show.hint(K.W); P.tip = t && HINT[t.id]; if (P.tip && (P.by[P.tip].t === P.tab || P.first)) { P.say(t.text, 'hintl'); return; } P.say({ help: 'Look after them. Pick one.', make: 'Put something on the land. Pick one.', air: 'Change the sky. These happen at once.', end: 'Adam and Eve always survive. Everybody else may not.' }[P.tab]); };
P.draw = function () {
  var W = K.W, md = U.mode; $('powTabs').innerHTML = P.TABS.map(function (t) { return '<button role="tab" data-t="' + t[0] + '" aria-selected="' + (t[0] === P.tab) + '" class="' + t[0] + (t[0] === P.tab ? ' on' : '') + '">' + t[1] + '</button>'; }).join('');
  $('powGrid').innerHTML = P.LIST.filter(function (p) { return p.t === P.tab; }).map(function (p) { var b = P.blocked(W, p); return '<button data-p="' + p.id + '" class="' + (md && md.id === p.id ? 'on' : '') + (P.tip === p.id ? ' tipd' : '') + (b ? ' no' : '') + '" aria-pressed="' + !!(md && md.id === p.id) + '"><i aria-hidden="true">' + p.i + '</i><span>' + (b || p.n) + '</span></button>'; }).join('');
  $('pow').className = P.tab; $('powFlood').hidden = P.tab !== 'end' || !W.folk || !W.folk.pl.length;
  $('powTabs').querySelectorAll('button').forEach(function (b) { b.onclick = function () { P.tab = b.dataset.t; U.mode = null; P.rest(); P.draw(); K.Snd.cue('tap'); }; });
  $('powGrid').querySelectorAll('button').forEach(function (b) { b.onclick = function () { P.pick(b.dataset.p); }; }); P.size();
};
P.size = function () { document.body.classList.toggle('pow', P.on); document.body.style.setProperty('--pow', P.on ? $('pow').offsetHeight + 'px' : '0px'); };
P.open = function (tab) {
  M = K.Main; if (!K.W || !M.started) return; if (K.Atlas.on) K.Atlas.back(); U.closeOverlay(); if (U.open != null) U.closeSheet(); $('peek').hidden = true; K.Show.sawSky = now(); P.on = true; U.mode = null; if (tab) P.tab = tab; $('pow').hidden = false;
  P.first = !tab; P.rest(); P.first = 0; if (P.tip && !tab) P.tab = P.by[P.tip].t; P.draw(); clearInterval(P.iv); P.iv = setInterval(function () { if (P.on && !document.hidden && now() - P.sayT > 4500) { var s0 = P.tip, l = $('powSay').textContent; P.rest(); P.blk(); if (s0 !== P.tip) P.draw(); } }, 1500);
};
P.blk = function () { $('powGrid').querySelectorAll('button').forEach(function (b) { var p = P.by[b.dataset.p], k = P.blocked(K.W, p), t = k || p.n, s = b.lastChild; if (s.textContent !== t) { s.textContent = t; b.classList.toggle('no', !!k); } }); };
P.close = function () { if (!P.on) return; P.on = false; U.mode = null; $('pow').hidden = true; clearInterval(P.iv); P.size(); };
P.pick = function (id) {
  var W = K.W, p = P.by[id], b = P.blocked(W, p); K.Snd.cue('tap'); if (b) { P.say(p.when ? p.n + ': ' + p.s.charAt(0).toLowerCase() + p.s.slice(1) : 'They are still thinking about the last thing. ' + b + '.', 'bad'); return; }
  if (U.mode && U.mode.id === id) { U.mode = null; P.rest(); P.draw(); return; }
  if (p.open) { P.close(); U.giftPicker(); return; }
  if (p.now) { U.mode = null; if (P.wait && P.wait[id] > now()) return; var no = K.Sky.use(p.now); P.draw(); if (no) P.say(no, 'bad'); else { P.wait = P.wait || {}; P.wait[id] = now() + 2500; P.say(p.ok, 'good'); K.Main.dirty = true; } return; }
  U.mode = { k: 'power', id: id, gift: p.gift, hold: p.t === 'end' }; P.rest(); P.draw();
};
P.gift = function (g) { P.open('make'); U.mode = { k: 'power', id: 'more', gift: g }; P.rest(); P.draw(); };
var town = function (W, x, y, r, fp) { if (!W.folk) return null; if (fp && F.place(W, fp.pl)) return F.place(W, fp.pl); var q = W.folk.pl.map(function (o) { return [Math.min.apply(null, [X.far(W, x, y, o.x, o.y)].concat(o.b.map(function (b) { return X.far(W, x, y, b[0], b[1]) + 2; }))), o]; }).sort(function (a, b) { return a[0] - b[0]; })[0]; return q && q[0] < r ? q[1] : null; };
P.near = function () { var L = []; for (var i in V.act) { var a = V.act[i]; if (!a.inside) L.push({ p: a.p, x: Math.round(a.x), y: Math.round(a.y) }); } return L; };
// a touch on the land with something picked
P.tap = function (x, y, a, fp, sx, sy) {
  var W = K.W, md = U.mode, id = md.id, no = '', q; if (md.hold) { P.say(hold, 'bad'); return; } if (a) { x = Math.round(a.x); y = Math.round(a.y); }
  if (id === 'speak') { if (!a) return fp ? (P.close(), V.person(fp.id)) : P.say('Tap Adam or Eve.', 'bad'); P.close(); U.talkBox(a); return; }
  if (id === 'teach') { if (!a) no = 'Only Adam and Eve can hear you that clearly. Tap one of them.'; else no = K.DO.idea(W, a); if (!no) { K.Sky.spent('idea'); U.mode = null; P.draw(); } }
  else if (id === 'heal') { q = !a && town(W, x, y, 9, fp); if (a) no = K.DO.mend(W, a); else if (!q) no = 'Tap a person or a village.'; else if (!(q.sick > W.t)) no = 'Nobody in ' + q.n + ' is sick.'; else { q.sick = q.plg = 0; K.fx(W, 'grow', q.x, q.y); F.tell(W, 'The sickness goes out of ' + q.n + ' overnight, as if somebody had called it.', 'hope'); } }
  else if (id === 'food') { q = !a && town(W, x, y, 9, fp); if (q && F.pop(W, q) > 0 && q !== W.folk.pl[0]) { if (q.food > 1.2) no = 'The stores in ' + q.n + ' are full.'; else { q.food = Math.min(1.4, q.food + 0.5); K.fx(W, 'gift', x, y); F.hist(W, 'Food falls out of a clear sky on ' + q.n + '. Nobody goes hungry this year.'); } } else no = K.giveGift(W, 'feast', x, y); }
  else no = md.gift ? K.giveGift(W, md.gift, x, y) : id === 'spring' ? P.dig(W, x, y) : K.DO[id](W, x, y);
  if (no) { P.say(no, 'bad'); return; } K.Snd.cue(id === 'grow' || id === 'spring' ? id : 'gift'); K.Main.dirty = true; P.say(id === 'teach' ? K.nameOf(W, a) + ' has it. Watch their face.' : id === 'heal' ? (a ? K.nameOf(W, a) + ' feels better.' : q.n + ' is well again.') : id === 'food' ? (q && q !== W.folk.pl[0] ? 'The stores in ' + q.n + ' fill up.' : 'Down it comes.') : 'Done. Tap again for more.', 'good');
};
P.dig = function (W, x, y) { var no = '', L = K.freeNear(W, x, y, 5, function (X2, Y2) { return K.buildable(W, X2, Y2); }); for (var i = 0; i < L.length; i++) { no = K.DO.spring(W, ((L[i][0] % W.w) + W.w) % W.w, L[i][1]); if (!no) return ''; } return no || 'Water needs open ground. Try a little further out.'; }; // the nearest place it can rise
// ---- breaking things. A full ring got us here
P.keep = function (k) { try { P.back.push({ s: K.serialize(K.W), t: now(), k: k, w: K.W.t }); if (P.back.length > 4) P.back.shift(); } catch (e) { } P.undoBar(); };
P.undoBar = function () { P.back = P.back.filter(function (b) { return now() - b.t < b.ms || now() - b.t < 12000 || now() - b.t < 45000 && K.W.t - b.w < K.DAY; }); var last = P.back[P.back.length - 1], gone = last ? K.W.t - last.w : 0; // however fast time goes, no more than about a day is ever taken back
  if (last) $('undoB').textContent = '↶ Take it back' + (gone < K.DAY / 24 ? '' : ', to ' + (K.dayOf(last.w) !== K.dayOf(K.W.t) ? 'day ' + K.dayOf(last.w).toLocaleString('en') : K.fmtTime(last.w)));
  $('undo').hidden = !P.back.length || now() < (P.hush || 0); clearTimeout(P.ut); if (P.back.length) P.ut = setTimeout(P.undoBar, 1000); };
P.undo = function () { var b = P.back.pop(), rest = P.back; if (!b) return; P.stop(); var c = R.cam, k = [c.x, c.y, c.z], sp = K.Main.speed, on = P.on, tab = P.tab, md = U.mode; K.Main.start(K.deserialize(b.s)); P.back = rest; c.x = k[0]; c.y = k[1]; c.z = k[2]; R.follow = null; K.Main.setSpeed(sp); V.act = {}; if (K.Main.dirty != null) K.Main.dirty = true; if (on) { P.open(tab); U.mode = md; P.rest(); P.draw(); P.say('Taken back. It never happened.', 'good'); } else U.toast('Taken back. It never happened.', 'sky'); P.undoBar(); };
P.fresh = function () { P.back = []; P.stop(); P.undoBar(); }; // another world, or another century: there is nothing here to take back
P.stop = function () { P.live = null; P.fx = []; (P.tm || []).forEach(clearTimeout); P.tm = []; $('deluge').className = ''; P.hush = 0; };
var later = function (f, ms) { var W = K.W; (P.tm = P.tm || []).push(setTimeout(function () { if (K.W === W) f(W); }, ms)); };
P.fx = []; P.shakeT = 0; P.shake = function (ms, m) { P.shakeT = now() + ms; P.shakeM = m; P.shakeL = ms; };
var buzz = function (a) { if (navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) try { navigator.vibrate(a); } catch (e) { } };
P.panic = function (x, y, r) { var W = K.W, n = 0; for (var i in V.act) { var m = V.act[i], d = X.far(W, x, y, m.x, m.y); if (d > r) continue; m.al = now() + 4500 + (i % 9) * 200; if (m.inside || n > 14) continue; n++; m.asleep = false; m.hur = now() + 7000; var dx = R.wx(m.x) - R.wx(x), dy = m.y - y, l = Math.hypot(dx, dy) || 1, p = null; for (var t = 0; t < 4 && !p; t++) { var X2 = Math.round(m.x + dx / l * (9 - t) + (Math.random() - 0.5) * 6), Y2 = Math.round(m.y + dy / l * (9 - t) + (Math.random() - 0.5) * 6); if (K.inb(W, X2, Y2) && K.walkable(W, X2, Y2) && !K.isWater(W, X2, Y2)) try { p = K.findPath(W, Math.round(m.x), Math.round(m.y), X2, Y2); } catch (e) { } if (p && !p.length) p = null; } if (p) { m.path = p.slice(); m.act = { k: 'move' }; m.then = null; m.wait = 0; } } };
P.end = function (k, x, y, out) { P.mute = 1; var s; try { s = X.done(K.W, k, x, y, out); } finally { P.mute = 0; } K.Main.dirty = true; if (P.on) P.say(s, 'bad'); else U.toast(s, 'danger'); };
P.fire = function (sx, sy) {
  var W = K.W, md = U.mode, p = R.toWorld(sx, sy), x = ((Math.floor(p.x) % W.w) + W.w) % W.w, y = Math.floor(p.y), id = md.id, out; if (!K.inb(W, x, y)) return; if (P.live) { P.say('One at a time. Wait for it to finish.', 'bad'); return; }
  if (id === 'wave' && !X.shore(W, x, y, 14)) { P.say('The sea cannot reach that far. Try nearer the shore.', 'bad'); return; }
  P.keep(id); var no = function (r) { P.back.pop(); P.undoBar(); P.say(r, 'bad'); }; R.follow = null;
  if (id === 'erase') { out = X.erase(W, x, y); if (typeof out === 'string') return no(out); K.Snd.cue('tap'); K.Main.dirty = true; P.say('Gone. Hold again for another.', 'good'); return; }
  if (id === 'fire') { out = X.fire(W, x, y); if (typeof out === 'string') return no(out); K.Snd.cue('crackle'); P.panic(x, y, 12); X.felt(W, 'fire', x, y, out); P.say(out.q.length ? 'Fire in ' + K.listText(out.q.map(function (q) { return q.n; })) + '. Rain would stop it.' : 'It has caught. Rain would stop it.', 'bad'); K.Main.dirty = true; return; }
  if (id === 'sick') { out = X.sick(W, x, y); if (typeof out === 'string') return no(out); K.Snd.cue('dread'); P.fx.push({ k: 'sick', x: out.q[0].x, y: out.q[0].y, t: now(), ms: 6000 }); P.end('sick', out.q[0].x, out.q[0].y, out); return; }
  if (id === 'bolt') { out = X.bolt(W, x, y, P.near()); K.Snd.cue('bolt'); buzz([40, 30, 80]); P.shake(350, 2); P.panic(x, y, 9); P.end('bolt', x, y, out); return; }
  if (id === 'quake') { K.Snd.cue('rumble'); buzz([80, 40, 80, 40, 200]); P.live = 1; P.shake(2600, 5); P.fx.push({ k: 'dust', x: x, y: y, t: now(), ms: 3600 }); P.panic(x, y, 18); later(function (W) { P.live = null; P.end('quake', x, y, X.quake(W, x, y, P.near())); }, 1100); P.say('The ground begins to shake.', 'bad'); return; }
  if (id === 'meteor') { P.live = 1; K.Snd.cue('fall'); P.fx.push({ k: 'rock', x: x, y: y, t: now(), ms: 1150 }); P.panic(x, y, 14); P.say('Look up.', 'bad'); later(function (W) { P.live = null; out = X.meteor(W, x, y, P.near()); P.fx.push({ k: 'blast', x: x, y: y, t: now(), ms: 2600 }); P.shake(1400, 9); K.Snd.cue('boom'); buzz([200, 60, 120]); P.end('meteor', x, y, out); }, 1150); return; }
  if (id === 'wave') { P.live = 1; K.Snd.cue('surge'); P.fx.push({ k: 'sea', x: x, y: y, t: now(), ms: 5200, m: X.reach(W, x, y) }); P.panic(x, y, 18); P.say('Here it comes.', 'bad'); later(function (W) { P.live = null; out = X.wave(W, x, y, P.near()); P.shake(500, 3); P.end('wave', x, y, out); }, 2300); return; }
  if (id === 'wind2') { var a = Math.random() * 6.28, T = P.live = { k: 'tw', x: x + 0.5, y: y + 0.5, a: a, t: now(), ms: 9000, out: null, x0: x, y0: y }; P.fx.push(T); K.Snd.cue('gale'); P.say('It has touched the ground.', 'bad'); P.panic(x, y, 12); var step = function (W) { if (P.live !== T) return; var u = (now() - T.t) / T.ms; if (u >= 1) { P.live = null; P.end('wind', T.x0, T.y0, T.out); return; } T.out = X.gust(W, Math.round(T.x), Math.round(T.y), P.near(), T.out || undefined); if (Math.random() < 0.3) P.panic(T.x, T.y, 8); later(step, 450); }; later(step, 500); return; }
};
P.flood = function () { var W = K.W; if (P.live || !W.folk || !W.folk.pl.length) return; P.keep('flood'); P.hush = now() + 7000; P.undoBar(); P.close(); P.live = 1; R.follow = null; K.setWeather(W, 'storm', 900); K.Snd.cue('surge'); K.Snd.cue('rumble'); $('deluge').className = 'up'; later(function (W) { P.live = null; var h = W.folk.pl[0]; X.flood(W); V.act = {}; R.chunks = {}; R.cam.x = h.x; R.cam.y = h.y; R.cam.z = Math.max(2.2, Math.min(3.4, innerWidth / 150)); K.Main.dirty = true; $('deluge').className = 'down'; K.setWeather(W, 'clear', 900); W.rainbow = W.t; later(function () { $('deluge').className = ''; P.back.forEach(function (b) { if (b.k === 'flood') b.t = now(); }); }, 3200); }, 4300); };

// ---- what it looks like
var under0 = K.Show.under; K.Show.under = function (W, c, tms, b) {
  under0.apply(this, arguments); (W.scar || []).forEach(function (s) { var x = R.wx(s.x), y = s.y, i, a; if (x < b.x0 - 5 || x > b.x1 + 5 || y < b.y0 - 5 || y > b.y1 + 5) return; var X0 = x * TS + 8, Y0 = y * TS + 9;
    if (s.k === 'crater') { var fade = K.clamp((15 * K.DAY - (W.t - s.t)) / (5 * K.DAY), 0, 1); c.save(); c.globalAlpha = fade; [[44, 29, '#5b4a3a'], [41, 26, '#7a624a'], [35, 22, '#4a3b30'], [29, 17, '#392d27'], [20, 11, '#2b2220']].forEach(function (r, n) { c.fillStyle = r[2]; c.beginPath(); for (i = 0; i <= 40; i++) { a = i / 40 * 6.2832; var k = 1 + (h2(s.x + i % 40, s.y + n) - 0.5) * 0.13; c.lineTo(Math.round(X0 + cos(a) * r[0] * k), Math.round(Y0 + n * 1.4 + sin(a) * r[1] * k)); } c.fill(); }); for (i = 0; i < 26; i++) { a = i * 2.4; var d = 0.75 + h2(i, s.x) * 0.55; c.fillStyle = ['#8a7460', '#5d4c3f', '#6e5b4a'][i % 3]; var q = 2 + Math.floor(h2(i, s.y) * 4); c.fillRect(Math.round(X0 + cos(a) * 46 * d), Math.round(Y0 + sin(a) * 31 * d), q, q - 1); } c.restore(); }
    else if (s.k === 'ruin') V.ruin(c, X0, Y0, s, (W.t - s.t) / K.DAY);
    else { c.save(); c.globalAlpha = 0.95 * K.clamp((6 * K.DAY - (W.t - s.t)) / (2 * K.DAY), 0, 1); c.fillStyle = 'rgba(40,30,24,.45)'; c.beginPath(); c.ellipse(X0, Y0 + 3, 13, 6, 0, 0, 7); c.fill(); for (i = 0; i < 15; i++) { var u = (h2(s.x + i, s.y) - 0.5) * 24, v = (h2(s.y + i, s.x + 3) - 0.5) * 11, w = 2 + Math.floor(h2(i, s.x + s.y) * 5), hh = 2 + Math.floor(h2(i + 9, s.x) * 2), col = ['#6b5a4a', '#8c7a67', '#4b3c31', '#a08f7d', '#3a2f28'][i % 5]; c.fillStyle = col; c.fillRect(Math.round(X0 + u), Math.round(Y0 + v), w, hh); c.fillStyle = 'rgba(255,240,215,.22)'; c.fillRect(Math.round(X0 + u), Math.round(Y0 + v), w, 1); } c.restore(); } });
};
var smoke = function (c, x, y, tms, s, col, n) { for (var i = 0; i < n; i++) { var u = (tms / 2600 + i / n) % 1; c.globalAlpha = 0.42 * (1 - u) * Math.min(1, u * 6); c.fillStyle = col[i % col.length]; c.beginPath(); c.arc(x + sin(u * 5 + i * 2) * 4 * s + u * 12 * s, y - u * 42 * s, (2.5 + u * 8) * s, 0, 7); c.fill(); } c.globalAlpha = 1; };
var col0 = V.collect; V.collect = function (W, list, b, tms) {
  col0.apply(this, arguments); (W.burn || []).forEach(function (e) { var x = R.wx(e.x); if (e.k === 't' || x < b.x0 - 2 || x > b.x1 + 2 || e.y < b.y0 - 2 || e.y > b.y1 + 6) return; list.push({ y: e.y + 0.95, k: 'v', f: function (c) { var X0 = x * TS + 8, Y0 = e.y * TS + 14, w = X.wood(W, e.x, e.y), sp = w && w.q && V.sprite(W, w.q, w.b), H = sp ? Math.min(90, sp.height) : 16; for (var i = 0; i < 3 + (H > 40 ? 3 : 0); i++) R.flames(c, X0 + (i % 3 - 1) * 8 + (h2(i, e.x) - 0.5) * 4, Y0 - (i < 3 ? H * 0.12 * (i % 2) : H * 0.4 + (i - 3) * 6), i < 3 ? 1.05 : 0.8, tms + i * 170); smoke(c, X0, Y0 - H * 0.6, tms + e.x * 300, 1.2, ['#3b3638', '#57504f', '#2c292c'], 7); } }); });
  P.fx = P.fx.filter(function (f) { return now() - f.t < f.ms; }); P.fx.forEach(function (f) { var u = (now() - f.t) / f.ms; if (DRAW[f.k]) list.push({ y: f.k === 'tw' ? f.y + 0.8 : 1e6, k: 'v', f: function (c) { c.save(); DRAW[f.k](c, f, u, tms, W); c.restore(); } }); });
  if (P.fx.length || P.anyAl) { P.anyAl = false; for (var i in V.act) (function (a) { if (!(a.al > now())) return; P.anyAl = true; if (a.inside) return; list.push({ y: 1e6 + 1, k: 'v', f: function (c) { var x = R.wx(a.x) * TS + 8, y = a.y * TS - 14 * a.look.h - Math.abs(sin(tms / 130)) * 2; c.fillStyle = 'rgba(20,16,14,.75)'; c.fillRect(x - 2, y - 8, 4, 10); c.fillStyle = '#ffd25c'; c.fillRect(x - 1, y - 7, 2, 5); c.fillRect(x - 1, y - 1, 2, 2); } }); })(V.act[i]); }
};
var lg0 = V.lights; V.lights = function (W, L) { lg0.apply(this, arguments); (W.burn || []).forEach(function (e) { if (Math.abs(R.wx(e.x) - R.cam.x) < 40) L.push([e.x + 0.5, e.y + 0.2, 4]); }); P.fx.forEach(function (f) { if (f.k === 'blast') L.push([f.x, f.y, 14]); if (f.k === 'rock') L.push([f.x, f.y, 6]); }); };
var DRAW = {
  tw: function (c, f, u, tms, W) { var dt = Math.min(0.1, (now() - (f.l || now())) / 1000); f.l = now(); f.a += (sin(tms / 700) + cos(tms / 1130)) * dt * 1.3; f.x += cos(f.a) * dt * 1.7; f.y = K.clamp(f.y + sin(f.a) * dt * 1.2, 3, W.h - 4); var g = Math.min(1, u * 7) * Math.min(1, (1 - u) * 6), X0 = R.wx(((f.x % W.w) + W.w) % W.w) * TS, Y0 = f.y * TS, i, H = 118; c.fillStyle = 'rgba(30,26,30,' + 0.28 * g + ')'; c.beginPath(); c.ellipse(X0, Y0, 18, 7, 0, 0, 7); c.fill();
    for (i = 0; i < 34; i++) { var v = i / 33, r = 4 + Math.pow(v, 1.5) * 34, ox = sin(tms / 260 + v * 4.4) * (3 + v * 9), y = Y0 - v * H; c.fillStyle = 'rgba(' + (v > 0.6 ? '104,106,120' : v > 0.3 ? '122,116,116' : '139,122,104') + ',' + 0.46 * g + ')'; c.beginPath(); c.ellipse(X0 + ox, y, r, r * 0.3 + 1.5, 0, 0, 7); c.fill(); var s = tms / 120 + i * 0.9; c.strokeStyle = 'rgba(236,232,226,' + 0.34 * g + ')'; c.lineWidth = 0.9; c.beginPath(); c.ellipse(X0 + ox, y, r * 0.94, r * 0.27 + 1, 0, s, s + 1.5); c.stroke(); }
    for (i = 0; i < 26; i++) { var a = tms / (150 + i * 9) + i * 1.7, e = h2(i, 4), R2 = 10 + e * 26, hy = (tms / 26 + i * 31) % 86; c.globalAlpha = g; c.fillStyle = ['#6d5338', '#4f6b34', '#8a7a68', '#3d3029'][i % 4]; c.fillRect(X0 + cos(a) * R2, Y0 - hy + sin(a) * R2 * 0.3, 2 + (i % 3), 2); } },
  rock: function (c, f, u) { var X0 = R.wx(f.x) * TS + 8, Y0 = f.y * TS + 8, d = (1 - u) * 330, x = X0 + d * 0.62, y = Y0 - d, i; c.fillStyle = 'rgba(0,0,0,' + 0.35 * u + ')'; c.beginPath(); c.ellipse(X0, Y0, 6 + 22 * u, 3 + 11 * u, 0, 0, 7); c.fill(); c.globalCompositeOperation = 'lighter'; for (i = 22; i >= 0; i--) { var k = i / 22; c.fillStyle = 'rgba(255,' + Math.round(210 - k * 150) + ',' + Math.round(110 - k * 100) + ',' + 0.3 * (1 - k) + ')'; c.beginPath(); c.arc(x + k * 62 + sin(i * 3 + u * 40) * 2, y - k * 100, 11 * (1 - k * 0.75), 0, 7); c.fill(); } c.globalCompositeOperation = 'source-over'; c.fillStyle = '#3a2a24'; c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill(); c.fillStyle = '#ffb14a'; c.fillRect(x - 4, y + 1, 5, 4); c.fillStyle = '#fff1c0'; c.fillRect(x - 3, y + 3, 3, 2); },
  blast: function (c, f, u) { var X0 = R.wx(f.x) * TS + 8, Y0 = f.y * TS + 8, i, a, n = 1 - u; c.globalCompositeOperation = 'lighter'; if (u < 0.14) { c.fillStyle = 'rgba(255,240,200,' + 0.8 * (1 - u / 0.14) + ')'; c.fillRect(X0 - 900, Y0 - 900, 1800, 1800); } var g = c.createRadialGradient(X0, Y0, 0, X0, Y0, 40 + 90 * u); g.addColorStop(0, 'rgba(255,220,140,' + 0.8 * n * n + ')'); g.addColorStop(0.5, 'rgba(255,120,40,' + 0.5 * n * n + ')'); g.addColorStop(1, 'rgba(255,60,10,0)'); c.fillStyle = g; c.fillRect(X0 - 140, Y0 - 140, 280, 280); c.strokeStyle = 'rgba(255,236,200,' + 0.55 * n * n + ')'; c.lineWidth = 5 * n; c.beginPath(); c.ellipse(X0, Y0, 20 + u * 190, 12 + u * 118, 0, 0, 7); c.stroke(); c.globalCompositeOperation = 'source-over'; for (i = 0; i < 34; i++) { a = i * 2.4; var d = (30 + h2(i, 2) * 90) * Math.sqrt(u), hh = sin(Math.min(1, u * 1.5) * 3.14) * (20 + h2(i, 8) * 60); c.globalAlpha = Math.min(1, n * 2); c.fillStyle = ['#4a3b30', '#6e5b4a', '#2b2220'][i % 3]; c.fillRect(X0 + cos(a) * d, Y0 + sin(a) * d * 0.62 - hh, 3 + i % 3, 3); } for (i = 0; i < 16; i++) { a = i * 0.9; c.globalAlpha = 0.5 * n; c.fillStyle = i % 2 ? '#5b5250' : '#3f393a'; c.beginPath(); c.arc(X0 + cos(a) * (16 + 46 * u), Y0 + sin(a) * (9 + 24 * u) - u * (50 + 6 * i), 10 + 18 * u, 0, 7); c.fill(); } },
  dust: function (c, f, u) { for (var i = 0; i < 46; i++) { var a = i * 2.4, d = Math.sqrt(h2(i, 3)) * 13 * TS, k = (u * 2.2 + h2(i, 7)) % 1; c.globalAlpha = 0.4 * (1 - k) * (1 - u) * 1.6; c.fillStyle = ['#c3ad8c', '#a89274', '#d8c7a8'][i % 3]; c.beginPath(); c.arc(R.wx(f.x) * TS + cos(a) * d, f.y * TS + sin(a) * d - k * 14, 3 + k * 8, 0, 7); c.fill(); } },
  sick: function (c, f, u, tms) { for (var i = 0; i < 40; i++) { var a = i * 2.4 + tms / 4200, d = Math.sqrt(h2(i, 3)) * 9 * TS; c.globalAlpha = 0.3 * Math.sin(u * 3.14); c.fillStyle = i % 2 ? '#9fbf6a' : '#6f8f55'; c.beginPath(); c.arc(R.wx(f.x) * TS + cos(a) * d, f.y * TS + sin(a) * d * 0.7 + sin(tms / 600 + i) * 4, 5 + h2(i, 5) * 8, 0, 7); c.fill(); } },
  sea: function (c, f, u, tms, W) { // one smooth sheet of water that runs up the land and drains off again
    var m = f.m.m, D = f.m.D, Rr = (D - 1) / 2, Q = 8, N = D * Q, tl = 2300 / f.ms, front = u < 0.16 ? 8 : u < tl ? 8 - (u - 0.16) / (tl - 0.16) * 8.6 : u < 0.6 ? -0.6 : -0.6 + (u - 0.6) / 0.4 * 9.6, i, j;
    if (!f.cv) { f.cv = document.createElement('canvas'); f.cv.width = f.cv.height = N; f.g = f.cv.getContext('2d'); f.im = f.g.createImageData(N, N); var B = new Float32Array(D * D), x, y, dx, dy; for (y = 0; y < D; y++) for (x = 0; x < D; x++) { var sm = 0, n = 0; for (dy = -1; dy <= 1; dy++) for (dx = -1; dx <= 1; dx++) if (x + dx >= 0 && y + dy >= 0 && x + dx < D && y + dy < D) { sm += m[(y + dy) * D + x + dx]; n++; } B[y * D + x] = sm / n; } f.v = new Float32Array(N * N); for (j = 0; j < N; j++) for (i = 0; i < N; i++) { var a = K.clamp((i + 0.5) / Q - 0.5, 0, D - 1.001), b = K.clamp((j + 0.5) / Q - 0.5, 0, D - 1.001), a0 = a | 0, b0 = b | 0, fa = a - a0, fb = b - b0, k = b0 * D + a0; f.v[j * N + i] = (B[k] * (1 - fa) + B[k + 1] * fa) * (1 - fb) + (B[k + D] * (1 - fa) + B[k + D + 1] * fa) * fb + sin(i * 0.21 + sin(j * 0.13) * 2) * 0.22 + (h2(i >> 1, j >> 1) - 0.5) * 0.26; } }
    var d = f.im.data, v = f.v, t = tms / 260, e = Math.min(1, (1 - u) * 7); for (j = 0; j < N; j++) for (i = 0; i < N; i++) { var o = (j * N + i) * 4, z = v[j * N + i], q = z - front; if (q <= 0 || z > 7.7) { d[o + 3] = 0; continue; } var w = sin(i * 0.16 + t + sin(j * 0.2 - t * 0.7) * 1.6), fx = (i + tms / 90) | 0, fl = h2(fx >> 3, j >> 1), foam = q < 0.32 ? 1 : q < 0.9 ? (h2(fx >> 2, j) > 0.7 ? 0.8 : 0) : fl > 0.955 && w > -0.2 ? 0.5 : 0, shore = Math.min(1, (7.7 - z) / 0.9), rim = Math.min(1, Math.hypot(i - N / 2, j - N / 2) > N / 2 - 14 ? Math.max(0, (N / 2 - Math.hypot(i - N / 2, j - N / 2)) / 14) : 1); d[o] = 44 + foam * 196; d[o + 1] = 124 + foam * 122 + w * 5; d[o + 2] = 154 + foam * 96 + w * 5; d[o + 3] = (foam > 0.7 ? 240 : 150 + Math.min(70, q * 26)) * e * rim * shore; }
    f.g.putImageData(f.im, 0, 0); c.imageSmoothingEnabled = false; c.drawImage(f.cv, (R.wx(f.x) - Rr) * TS, (f.y - Rr) * TS, D * TS, D * TS); }
};
var dr = R.draw; R.draw = function () { var l = P.shakeT - now(); if (l <= 0 || R.photo) return dr.apply(this, arguments); var c = R.cam, x = c.x, y = c.y, m = P.shakeM * Math.min(1, l / P.shakeL * 1.6) / (TS * c.z), r; if (window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches) m *= 0.15; c.x += sin(l / 17) * m; c.y += cos(l / 13) * m * 0.7; r = dr.apply(this, arguments); c.x = x; c.y = y; return r; };

// ---- what it sounds like
var cue0 = K.Snd.cue; K.Snd.cue = function (k) {
  var N = { boom: [0.95, 0.01, 3.2, 180], rumble: [0.75, 0.5, 3.4, 120], surge: [0.6, 1.8, 5, 700], gale: [0.4, 1.2, 9, 900], fall: [0.22, 1, 1.2, 1600], crackle: [0.2, 0.05, 1.6, 2400], dread: [0.3, 1, 3.5, 160] }[k]; if (!N) return cue0.apply(this, arguments); var SN = K.Snd; if (!SN.ok()) return;
  var c = SN.ctx, t = c.currentTime + 0.01, s = c.createBufferSource(), g = c.createGain(), l = c.createBiquadFilter(); s.buffer = k === 'boom' || k === 'rumble' || k === 'dread' ? SN.brown : SN.pink; s.loop = true; l.type = 'lowpass'; l.frequency.value = N[3]; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(N[0], t + N[1]); g.gain.linearRampToValueAtTime(0.0001, t + N[2]); s.connect(l); l.connect(g); g.connect(SN.master); s.start(t); s.stop(t + N[2] + 0.1);
};
// ---- everything that takes the screen puts the tray away
['openSheet', 'overlay'].forEach(function (k) { var f = U[k]; U[k] = function () { P.close(); return f.apply(this, arguments); }; });
var ent = K.Atlas.enter; K.Atlas.enter = function () { P.close(); return ent.apply(this, arguments); };
P.init = function () { $('powX').onclick = P.close; $('undoB').onclick = P.undo; K.Skip.hold($('powFlood'), P.flood); window.addEventListener('resize', P.size); };
K.Sky.open = function (tab) { if (P.on && !tab) P.close(); else P.open(tab); };
})();
