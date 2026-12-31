'use strict';
// Motes — what goes on in the head of everybody you can see. They get hungry, tired and lonely, they look around them, they remember
// what went well and where, and from all of that they choose. Then the thing they chose works out or it does not, and that counts:
// for the bush, the animal, the stores, their hands, and the next choice. Everybody out of sight decides once a year, in living.js.
(function () {
var K = window.K, F = K.Folk, V = K.FolkView, L = K.Living, G = K.Genes, R = K.R, DAY = K.DAY, h2 = K.hash2, pick = K.pick;
var Q = K.Minds = {}, JK = { gather: 0, hunt: 1, fish: 2, till: 3, craft: 4, care: 5 }, OF = ['gather', 'hunt', 'fish', 'till', 'craft', 'care'];
var fill = function (t, v) { return t.replace(/\{(\w)\}/g, function (_, k) { return v && v[k] || ''; }); };
Q.of = function (W, p) { // a mind stays with its owner for as long as the game is open; what it learned is in their hands, and that is saved
  if (p._m) return p._m; var m = { f: K.clamp((p.e || 0.8) - 0.15 + h2(p.id, 61) * 0.3, 0.2, 1), r: 0.6 + h2(p.id, 62) * 0.4, c: 0.3 + h2(p.id, 63) * 0.6, j: 0.3 + h2(p.id, 64) * 0.6, op: {}, bad: {}, good: {}, log: [], t: W.t };
  Object.defineProperty(p, '_m', { value: m, enumerable: false, configurable: true, writable: true }); return m;
};
Q.note = function (W, p, x) { var m = Q.of(W, p); if (m.log[0] && m.log[0].x === x) { m.log[0].n = (m.log[0].n || 1) + 1; return; } m.log.unshift({ t: W.t, x: x }); if (m.log.length > 6) m.log.pop(); };
Q.think = function (W, m, x, v) { m.th = K.cap(fill(Array.isArray(x) ? pick(x) : x, v)); m.thT = Date.now(); };
var called = function (W, p, o) { return o.id === p.sp ? (o.f ? 'my wife' : 'my husband') : o.id === p.mo ? 'my mother' : o.id === p.fa ? 'my father' : o.mo === p.id || o.fa === p.id ? (F.age(W, o) < 14 ? 'little ' + o.n : o.n) : p.mo && o.mo === p.mo ? (o.f ? 'my sister' : 'my brother') : o.n; };

// ---- looking around
Q.near = function (W, x, y, r, want) { // the nearest thing that will do, as far as these eyes see
  var b = null, bd = r + 1; x = Math.round(x); y = Math.round(y); for (var j = -r; j <= r; j++) for (var i = -r; i <= r; i++) { var d = Math.abs(i) + Math.abs(j) * 1.01; if (d >= bd || !K.inb(W, x + i, y + j)) continue; if (want(x + i, y + j)) { b = { x: x + i, y: y + j }; bd = d; } } return b;
};
var FRUIT = { bush_red: 'berries', bush_blue: 'berries', bush_gold: 'berries', snowberry: 'snowberries', tree_fruit: 'apples', tree_palm: 'coconuts', tree_oak: 'nuts', banana: 'bananas', melon: 'melons', grain: 'wild grain', mushroom: 'mushrooms', cactus: 'cactus fruit', oysters: 'oysters' };
Q.see = function (W, m, pl) { // what is really there: bushes with something on them, animals, danger, people
  var p = m.p, far = 9 + Math.round(5 * L.body(p).eyes), mm = Q.of(W, p), s = { an: null, risk: null, ppl: [], first: null }, ad = 1e9;
  s.bush = Q.near(W, m.x, m.y, far, function (x, y) { var o = W.obj[y * W.w + x]; return !!o && FRUIT[o.k] && o.f >= 1 && !(mm.bad[x + ',' + y] > W.t) && W.land[y * W.w + x] === pl.l && Math.abs(x - pl.x) < 18 && Math.abs(y - pl.y) < 15; });
  W.animals.forEach(function (a) { var d = Math.hypot(a.x - m.x, a.y - m.y); if (d > far + 3 || a.tame != null) return; if ((a.k === 'wolf' || a.k === 'bear') && d < 8) s.risk = a; else if (/rabbit|deer|goat/.test(a.k) && d < ad) { ad = d; s.an = a; } });
  for (var i in V.act) { var z = V.act[i]; if (z !== m && z.p.pl === p.pl && !z.inside && !z.asleep && Math.abs(z.x - m.x) < 13 && Math.abs(z.y - m.y) < 11) s.ppl.push(z); }
  W.agents.forEach(function (a) { if (!a.asleep && !a.down && !(a.act && a.act.k === 'sail') && Math.hypot(a.x - m.x, a.y - m.y) < 11) s.first = a; }); return s;
};
var bank = function (W, m, pl, x, y) { for (var r = 0; r < 9; r++) { var X = x + [0, 1, -1, 0, 0, 1, -1, 1, -1][r], Y = y + [1, 0, 0, -1, 0, 1, 1, -1, -1][r]; if (K.walkable(W, X, Y) && !K.isWater(W, X, Y) && !V.taken(W, X, Y)) return { x: X, y: Y }; } return null; };

// ---- weighing it up. Every wish has a strength and a reason; the strongest wins, and the reason is what they are thinking
Q.wishes = function (W, m, pl) {
  var p = m.p, q = Q.of(W, p), s = Q.see(W, m, pl), T = F.tribe(W, p.tr), sk = L.skill(p), kid = m.age < 12, O = [], add = function (k, u, x, v, o) { O.push({ k: k, u: u * (0.9 + 0.2 * Math.random()) - (q.bad[k] > W.t ? 0.35 : 0), x: x, v: v, o: o || {} }); }, wants = {}, low = pl.food < 0.3, win = K.seasonAt(W, pl.y) === 3, city = K.City && K.City.on(W, pl);
  if (m.age < 1.5) return O; V.wants(W, m).forEach(function (d) { wants[d[0]] = Math.max(wants[d[0]] || 0, d[1]); });
  if (q.f < 0.6) { if (q.bag > 0) add('eat', 1.5 - q.f, ['I have {w} here. That will do.', 'First I eat. Then I think.'], { w: q.bagN || 'something' }); else if (pl.food > 0.04) add('eat', 1.35 - q.f, ['I am hungry. There is still food in the store.', 'My belly is talking. Home, and something hot.']); }
  if (q.r < 0.35) add('sit', 1.1 - q.r, ['My legs have had enough. A little rest.', 'I will sit until my back forgives me.']);
  if (pl.sick > W.t && !p.im) add('sit', 0.75, ['There is sickness here. I am keeping away from people.', 'I do not feel right. I will stay by the fire.']);
  if (p.wid && W.t - p.wid < DAY * 1.2) add('sit', 0.95, ['I keep turning round to say something, and nobody is there.', 'I put out two bowls again.']);
  if (win && K.tempAt(W, pl.y) < 2) add('sit', 0.55 + (L.body(p).stocky < 0.4 ? 0.15 : 0), ['My fingers have gone stiff. Back to the fire.', 'Too cold to be clever out here.']);
  if (s.first && !(q.met > W.t)) add('first', kid ? 0.95 : 0.7, ['That is {n}. The {n}. I want a closer look.', 'There goes {n}. {h} knew the first of all of us.', 'If I stand near {n}, maybe I will hear something old.'], { n: K.nameOf(W, s.first), h: s.first.look.fem ? 'She' : 'He' }, { a: s.first });
  if (kid) { // children play, and follow somebody who knows how
    var par = s.ppl.filter(function (z) { return z.p.id === p.mo || z.p.id === p.fa; })[0], busy = par && par.doing && JK[par.doing.k] != null, pals = s.ppl.filter(function (z) { return z.age < 13; });
    if (par && m.age > 4) add('follow', busy ? 0.75 : 0.45, busy ? ['I am going to watch how {n} does it.', '{n} never looks at the hands. I want to do it like that.'] : ['Where is {n} going? I am coming too.'], { n: called(W, p, par.p) }, { z: par });
    if (pals.length) { var pal = pick(pals); add('play', 1.05 - q.j, ['{n} is over there! Wait for me!', 'I bet I can catch {n}.'], { n: pal.p.n }, { z: pal }); } add('walk', 0.5, ['What is behind that tree?', 'I found a stick. It is the best stick.', 'If I walk like this, I am a bear.']); if (m.age > 6 && s.bush) add('gather', 0.45, ['{w}! I saw them first.'], { w: FRUIT[W.obj[s.bush.y * W.w + s.bush.x].k] }, { at: s.bush }); return O;
  }
  // work: what they are good at, what the place is short of, and what they can see from here
  OF.forEach(function (k, j) {
    if (k === 'care' || !wants[k] && p.jb !== j || city && j < 4 && !(j === 3 && p.jb === 3)) return; if (k === 'fish' && !L.water(W, pl) || k === 'till' && (win || !pl.b.some(function (b) { return b[2] === 'field'; }))) return;
    var mine = p.jb === j, u = (mine ? 0.62 : 0.22) + 0.22 * sk[j] + (j < 4 && low ? 0.25 : 0) + (q.good[k] > W.t ? 0.12 : 0) + (k === 'gather' && s.bush ? 0.1 : 0) + (k === 'hunt' && s.an ? 0.14 : 0), up = p.f ? F.by(W, p.mo) : F.by(W, p.fa), taught = up && up.jb === j && h2(p.id, W.t / 900 | 0) < 0.35;
    var X = low && j < 4 ? ['The store is nearly empty. Somebody has to bring something in.', 'There are children here, and not enough in the pot.'] : taught ? ['{p} showed me how. I still hear the voice when I do it.', 'I do it the way {p} did.'] : q.good[k] > W.t && Math.random() < 0.25 ? ['It went well last time. Again.', 'My luck is in. I am not stopping now.'] : null, v = { p: up ? up.n : '' };
    if (k === 'gather') add(k, u, X || (s.bush ? ['I can see {w} from here.', 'Those {w} will not wait for me.'] : ['Nothing left close by. I will look further out.']), Object.assign(v, { w: s.bush ? FRUIT[W.obj[s.bush.y * W.w + s.bush.x].k] : '' }), { at: s.bush });
    else if (k === 'hunt') add(k, u, X || (s.an ? ['A {a}. Quiet now. Wind in my face.', 'It has not seen me. Slowly.'] : ['There were tracks by the trees this morning.', 'They come down to drink about now.']), Object.assign(v, { a: s.an ? K.BEASTS[s.an.k] || s.an.k : '' }), { an: s.an });
    else if (k === 'fish') add(k, u, X || ['The water is still. They will be biting.', 'Same place as last time. Do not tell the others.'], v);
    else if (k === 'till') add(k, u, X || ['The weeds never take a day off, so neither do I.', 'If I water now, the leaves will not burn.', 'That row is thirsty.'], v);
    else if (k === 'craft') add(k, u, X || (sk[4] > 0.6 ? ['I know how to make this one better.', 'What if the handle were longer?'] : ['This edge has gone dull. I can mend that.', 'I will get it right this time.']), v);
  });
  if (p.jb === 5 || !s.ppl.length) { var little = q.good.care > W.t ? null : s.ppl.filter(function (z) { return z.age < 6 || Q.of(W, z.p).f < 0.3; })[0]; if (little) add('care', 0.6 + 0.2 * sk[5], ['{n} needs somebody. I am somebody.', 'Has {n} eaten today? I do not think so.'], { n: called(W, p, little.p) }, { z: little }); }
  if (wants.chop) add('chop', 0.3 + 0.03 * wants.chop + (win ? 0.2 : 0), win ? ['The fire eats more than we do. More wood.'] : ['We will want this wood when the cold comes.', 'A dry one. That will burn well.']);
  if (s.ppl.length) { // who to talk to: family, then friends, then anybody
    var best = null, bu = -9; s.ppl.forEach(function (z) { var o = z.p, u = (q.op[o.id] || 0) + (o.id === p.sp ? 0.5 : F.kin(W, p, o) ? 0.3 : 0) + (z.age < 12 ? -0.2 : 0) + Math.random() * 0.5; if (u > bu) { bu = u; best = z; } }); var one = !p.sp && !best.p.sp && m.age > 16 && best.age > 16 && Math.abs(best.age - m.age) < 11 && best.p.f !== p.f && !F.kin(W, p, best.p) && !p.q;
    add('talk', 1.12 - q.c + bu * 0.1, one ? ['I would like {n} to notice me. How do people start?', 'I will just walk past {n}. Slowly.'] : ['I have not talked to {n} in a while.', 'I wonder what {n} makes of all this.', '{n} will know.'], { n: called(W, p, best.p) }, { z: best, one: one });
  }
  var extra = { guard: ['Somebody has to stay awake. Today it is me.', 'All quiet. I do not trust it.'], court: ['Everybody wants something, and nobody says what.', 'Sit straight. They are all looking.'], market: ['I have something to trade, and I will not be cheated this time.', 'What do they want for that?'], dock: ['That ship is late. Or I am early.', 'Up and down, up and down. It all has to come off by tonight.'], train: ['It said it was coming. I can hear it.', 'If I go to the station, I can see who gets off.'], film: ['They say the picture moves. I will believe it when I see it.'], park: ['I just want to look at something green.'], phone: ['Who wrote to me?', 'I only wanted to look at one thing.'], walk: ['I want to see what is new.', 'A walk. No reason. That is the reason.', 'I think better when my feet are moving.'], sit: ['I will sit a while and watch the others.'] };
  for (var k in extra) if (wants[k]) add(k, 0.22 + 0.035 * wants[k] + (/film|park|phone|walk|train/.test(k) ? 0.35 * (1 - q.j) : 0), extra[k]); if (!wants.walk) add('walk', 0.25 + 0.3 * (1 - q.j), extra.walk); return O;
};

// ---- how it turned out
Q.done = function (W, m, pl) {
  var d = m.doing; if (!d) return; m.doing = null; var p = m.p, q = Q.of(W, p), j = JK[d.k], sk = L.skill(p), b = L.body(p), z = d.z, ok = true;
  if (d.k === 'eat') { q.f = Math.min(1, q.f + 0.65); if (q.bag > 0) q.bag--; else pl.food = Math.max(0, pl.food - 0.002); return; }
  if (d.k === 'sit') { q.r = Math.min(1, q.r + 0.4); return; } if (d.k === 'walk' || d.k === 'park' || d.k === 'film' || d.k === 'train') { q.j = Math.min(1, q.j + 0.35); return; } if (d.k === 'phone') { q.j = Math.min(1, q.j + 0.15); return; }
  if (d.k === 'first') { q.met = W.t + DAY * 2; q.j = Math.min(1, q.j + 0.5); Q.note(W, p, 'Stood close enough to ' + K.nameOf(W, d.a) + ' to see the scars on ' + (d.a.look.fem ? 'her' : 'his') + ' hands.'); return; }
  if (d.k === 'play') { q.j = Math.min(1, q.j + 0.5); q.c = Math.min(1, q.c + 0.4); if (z) Q.like(W, m, z, 0.12); Q.note(W, p, 'Played with ' + (z ? z.p.n : 'the others') + '.'); return; }
  if (d.k === 'follow') { q.c = Math.min(1, q.c + 0.3); var o = z && z.p, oj = o && o.jb != null ? o.jb : 0; if (o && L.skill(o)[oj] > sk[oj]) { sk[oj] += (L.skill(o)[oj] - sk[oj]) * 0.02; Q.note(W, p, 'Watched ' + called(W, p, o) + ' ' + ['find food', 'follow tracks', 'read the water', 'work the field', 'make things', 'look after people'][oj] + ', and learned a little.'); } return; }
  if (d.k === 'talk') { q.c = Math.min(1, q.c + 0.5); if (z) Q.chat(W, m, z, d.one); return; }
  if (d.k === 'care') { q.c = Math.min(1, q.c + 0.3); sk[5] = Math.min(1, sk[5] + 0.004); q.good.care = W.t + DAY * 0.3; if (z) { var zq = Q.of(W, z.p); zq.f = Math.min(1, zq.f + 0.4); zq.c = 1; Q.like(W, z, m, 0.2); Q.note(W, p, 'Sat with ' + called(W, p, z.p) + ' until things looked better.'); } return; }
  q.f -= 0.05; q.r -= 0.12; if (d.k === 'chop') { Q.note(W, p, 'Brought in wood for the fire.'); return; } if (j == null) return;
  // the work itself: a real bush, a real animal, and hands that are good at it or not
  var ch = 0.25 + 0.55 * sk[j] + 0.2 * (b.ab[j] - 0.8), w = null, at = d.at;
  if (d.k === 'gather') { var o2 = at && W.obj[at.y * W.w + at.x]; if (at) { ok = !!o2 && FRUIT[o2.k] && o2.f >= 1; if (ok) { o2.f -= 1; w = FRUIT[o2.k]; } else q.bad[at.x + ',' + at.y] = W.t + DAY; } else { ok = Math.random() < ch * 0.8; w = 'roots and greens'; } }
  else if (d.k === 'hunt') { var i = d.an ? W.animals.indexOf(d.an) : -1; ok = d.an && i < 0 ? false : Math.random() < ch * 0.75; if (ok) { w = d.an ? K.BEASTS[d.an.k] || d.an.k : 'a hare'; if (i >= 0 && Math.hypot(d.an.x - m.x, d.an.y - m.y) < 6) W.animals.splice(i, 1); } }
  else if (d.k === 'fish') { ok = Math.random() < ch; w = 'fish'; } else if (d.k === 'craft') ok = Math.random() < ch + 0.15;
  sk[j] = Math.min(1, sk[j] + (ok ? 0.004 : 0.006) * (1 - sk[j])); p.yd = K.clamp((p.yd || 1) + (ok ? 0.05 : -0.04), 0.8, 1.3); // a good week or a bad one shows in what the family eats this year
  if (ok) { if (j < 4) { pl.food = Math.min(1.4, pl.food + 0.003); if (j < 3) { q.bag = Math.min(3, (q.bag || 0) + 1); q.bagN = w; } } q.good[d.k] = W.t + DAY * 0.6; q.j = Math.min(1, q.j + 0.15); m.em = { joy: 0.5 }; Q.note(W, p, d.k === 'gather' ? 'Came back with ' + w + '.' : d.k === 'hunt' ? 'Brought home ' + (d.an ? 'a ' + w : w) + '.' : d.k === 'fish' ? 'Caught fish.' : d.k === 'till' ? 'Did a good stretch of the field.' : 'Made something that works.'); }
  else { q.fail = (q.fail || 0) + 1; if (Math.random() < 0.6) q.bad[d.k] = W.t + DAY * 0.35; Q.note(W, p, d.k === 'gather' ? (at ? 'Somebody had been at that bush already.' : 'Looked everywhere and found nothing worth eating.') : d.k === 'hunt' ? 'It heard me, and it was gone.' : d.k === 'fish' ? 'Not one bite.' : 'It broke. I know why, I think.'); }
};
Q.like = function (W, a, b, n) { var o = Q.of(W, a.p).op; o[b.p.id] = K.clamp((o[b.p.id] || 0) + n, -1, 1); };
Q.chat = function (W, m, z, one) { // people tell each other what they know, and it is used
  var p = m.p, o = z.p, a = Q.of(W, p), b = Q.of(W, o), nice = 0.06 + (h2(Math.min(p.id, o.id), Math.max(p.id, o.id)) - 0.3) * 0.3, n = called(W, p, o); Q.like(W, m, z, nice); Q.like(W, z, m, nice); b.c = Math.min(1, b.c + 0.3);
  var tip = OF.filter(function (k) { return k !== 'care' && b.good[k] > W.t && !(a.good[k] > W.t); })[0]; if (tip) { a.good[tip] = b.good[tip]; delete a.bad[tip]; Q.note(W, p, K.cap(n) + ' told me where the ' + { gather: 'berries are', hunt: 'tracks are', fish: 'fish are', till: 'soil is best', craft: 'good stone is', care: 'herbs grow' }[tip] + '.'); return; }
  var warn = Object.keys(b.bad).filter(function (k) { return /,/.test(k) && b.bad[k] > W.t; })[0]; if (warn) { a.bad[warn] = b.bad[warn]; Q.note(W, p, K.cap(n) + ' says that bush is empty. That saves me the walk.'); return; }
  var j = o.jb, s = L.skill(p); if (j != null && L.skill(o)[j] > s[j] + 0.25) { s[j] += 0.006; Q.note(W, p, K.cap(n) + ' explained how it is done. I nodded. I understood half.'); return; }
  if (one && a.op[o.id] > 0.25) { p.fav = o.id; Q.note(W, p, 'I think about ' + n + ' more than I meant to.'); return; } Q.note(W, p, nice < 0 ? 'Talked to ' + n + '. We do not see things the same way.' : 'Talked to ' + n + '. I feel lighter.');
};

// ---- putting it into the day
var plan0 = V.plan; V.plan = function (W, m) {
  var pl = F.place(W, m.p.pl); if (!pl) return plan0(W, m); var q = Q.of(W, m.p), hr = K.hourOf(W.t), dt = Math.max(0, Math.min(DAY / 2, W.t - q.t)), late = hr > 20.4 || hr < 6 || hr < 7.4 && h2(m.p.id, 11) > 0.5, wet = /rain|storm/.test(W.weather.k) && h2(m.p.id, W.t / 900 | 0) > 0.4;
  q.t = W.t; q.f = K.clamp(q.f - dt * 0.0005, 0, 1); q.r = K.clamp(q.r - dt * (m.asleep || m.inside ? -0.002 : 0.00025), 0, 1); q.c = K.clamp(q.c - dt * 0.0004, 0, 1); q.j = K.clamp(q.j - dt * 0.0003, 0, 1); Q.done(W, m, pl);
  if (late || wet) { if (V.gaze(W, pl) && late) Q.think(W, m, ['So that is what was behind the lamps.', 'I had forgotten how many there are.']); else Q.think(W, m, late ? hr > 21 || hr < 5 ? ['Asleep. Something about water.', 'Asleep, and dreaming of nothing much.', 'Asleep. Somebody long gone is in this one, and well again.', 'Asleep, and running from something with too many legs.', 'Not asleep. Going over it all again.'] : ['It is getting dark. Home.', 'Enough for one day.', 'My feet know the way back.', 'Whatever is not done will still be there.'] : ['I am not getting wet for that.', 'It can wait until the rain stops.', 'The roof is holding. So far.', 'Good for the plants. Less good for me.', 'You can hear who is snoring from here.', 'Somebody left something outside. It was me.', 'If this keeps up, the path will be a stream again.']); return plan0(W, m); }
  if (m.inside) { var h = V.homeOf(pl, m.p); if (h) { m.x = h[0]; m.y = h[1] + 1; } } m.inside = 0; m.asleep = false; m.act = null; m.path = null;
  if (m.age < 1.5) { m.wait = 80; m.act = { k: 'lact', lk: 'sit', st: {} }; Q.think(W, m, ['Everything is very big.', 'Warm. Then not warm. Now I will shout.']); return; }
  var O = Q.wishes(W, m, pl).sort(function (a, b) { return b.u - a.u; }), i; for (i = 0; i < Math.min(5, O.length); i++) if (Q.start(W, m, pl, O[i])) { m.doing = Object.assign({ k: O[i].k }, O[i].o); m.why = O[i]; m.next = O[i + 1]; Q.think(W, m, O[i].x, O[i].v); return; } m.wait = 60;
};
Q.start = function (W, m, pl, w) { // from the wish to somewhere to walk to
  var k = w.k, o = w.o, c = null; if (o.z && (!V.act[o.z.p.id] || o.z.inside)) return false;
  if (k === 'gather' && o.at) { c = bank(W, m, pl, o.at.x, o.at.y); if (c) m.wx = o.at.x; } else if (k === 'gather') c = V.spot(W, pl, pl.x, pl.y, 12); else if (k === 'hunt') { c = o.an ? V.spot(W, pl, o.an.x, o.an.y, 3) : V.spot(W, pl, pl.x, pl.y, 14); if (o.an && !c) return false; }
  else if (k === 'fish') { c = V.shore(W, pl); if (c) m.wx = c.wx; } else if (k === 'chop') { c = V.tree(W, pl); if (c) m.wx = c.wx; } else if (o.z) { c = V.spot(W, pl, o.z.x, o.z.y, 1.6); m.withP = o.z; } else if (o.a) { c = V.spot(W, pl, o.a.x, o.a.y, 2.4); m.withP = o.a; } else if (k === 'eat' || k === 'sit' || k === 'craft') c = V.spot(W, pl, pl.x, pl.y + 1, 3);
  else { m.k0 = k; m.path = null; m.wait = 0; try { plan0(W, m); } finally { m.k0 = null; } return true; }
  if (!c) return false; V.go(W, m, c.x, c.y, k); return !!m.path || m.wait === 3;
};
var arrive0 = V.arrive; V.arrive = function (W, m) {
  var k = m.then, z = m.withP; if (k === 'eat' || k === 'first' || k === 'follow' || k === 'play' || k === 'care') { m.then = k === 'first' || k === 'follow' || k === 'care' ? 'talk' : 'sit'; arrive0(W, m); if (k === 'eat') { m.act = { k: 'eat', st: {}, i: Q.of(W, m.p).bagN === 'fish' ? 'fish' : 'berry_red' }; m.wait = 60; } else if (k === 'play') m.act = { k: 'lact', lk: 'dance', st: {} }; else if (k === 'follow' || k === 'care') m.act = { k: 'lact', lk: 'sit', st: {} }; m.say = null; if (z) m.dir = z.x < m.x ? -1 : 1; return; }
  arrive0(W, m); if (k === 'gather' && m.wx != null) m.dir = m.wx < m.x ? -1 : 1;
};
Q.fright = function (W) { // a wolf among the houses: everybody has an opinion about that at once
  for (var i in V.act) { var m = V.act[i], pl = F.place(W, m.p.pl); if (!pl || m.inside || m.asleep || m.run > W.t) continue; var a = W.animals.filter(function (z) { return (z.k === 'wolf' || z.k === 'bear') && Math.hypot(z.x - m.x, z.y - m.y) < 6; })[0]; if (!a) continue; m.run = W.t + 300; m.doing = null; m.act = null; m.path = null; m.hur = performance.now() + 5000; m.em = { fear: 0.8 }; Q.think(W, m, ['{a}! Inside, inside!', 'Do not run. Do not run. Run.'], { a: K.cap(K.aOrAn(K.BEASTS[a.k])) }); Q.note(W, m.p, 'Got away from ' + K.aOrAn(K.BEASTS[a.k]) + '.'); var h = V.homeOf(pl, m.p); V.paths = 0; if (h) V.go(W, m, h[0], h[1] + 1, 'in'); }
};
var tick0 = V.tick; V.tick = function (W, tms) { tick0(W, tms); if (W.folk && K.Main && K.Main.speed && !(tms - (Q.fT || -1e9) < 400 && tms >= Q.fT)) { Q.fT = tms; Q.fright(W); } };

// ---- seeing it: a small cloud over the one you picked, and now and then over somebody else
Q.cloud = function (c, text, x, y, dpr) {
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.font = 'italic 600 13px Nunito, system-ui, sans-serif'; var L1 = [''], max = Math.min(210, R.vw - 40); text.split(' ').forEach(function (w) { var l = L1[L1.length - 1], n = l ? l + ' ' + w : w; if (l && c.measureText(n).width > max) L1.push(w); else L1[L1.length - 1] = n; });
  var w = Math.max.apply(null, L1.map(function (l) { return c.measureText(l).width; })) + 20, h = L1.length * 17 + 11, bx = K.clamp(x - w / 2, 6, R.vw - w - 6), by = y - h - 12; if (by < 60) by = 60; c.fillStyle = 'rgba(244,248,252,.95)'; c.strokeStyle = 'rgba(40,50,70,.22)'; c.lineWidth = 1; c.beginPath(); if (c.roundRect) c.roundRect(bx, by, w, h, 13); else c.rect(bx, by, w, h); c.fill(); c.stroke();
  [[3.2, by + h + 3], [1.9, by + h + 9]].forEach(function (d) { c.beginPath(); c.arc(x, d[1], d[0], 0, 7); c.fill(); c.stroke(); }); c.fillStyle = '#2a3040'; c.textAlign = 'left'; c.textBaseline = 'top'; L1.forEach(function (l, i) { c.fillText(l, bx + 10, by + 6 + i * 17); }); c.setTransform(1, 0, 0, 1, 0, 0);
};
var labels0 = V.labels; V.labels = function (W, c, dpr, z) {
  labels0(W, c, dpr, z); if (!W.folk || z < 1.7 || V.photo) return; var now = Date.now(), a = V.sel && V.act[V.sel];
  if (!a && z >= 2.2 && now > (Q.nextT || 0)) { var L2 = []; for (var i in V.act) { var b = V.act[i], s = R.toScreen(b.x + 0.5, b.y); if (!b.inside && !b.asleep && b.th && b.age > 3 && s.x > 40 && s.x < R.vw - 110 && s.y > 170 && s.y < R.vh - 150 && !W.agents.some(function (g) { return Math.hypot(g.x - b.x, g.y - b.y) < 3; })) L2.push(i); } Q.who = L2.length ? pick(L2) : 0; Q.t0 = now; Q.nextT = now + 9000; }
  if (!a && Q.who && now - Q.t0 < 3800) a = V.act[Q.who]; if (!a || a.inside || !a.th || a.say && now - a.say.rt < 2600) return; var q = R.toScreen(a.x + 0.5, a.y); if (q.x < 0 || q.x > R.vw || q.y < 70 || q.y > R.vh) return; Q.cloud(c, a.th, q.x, q.y - 4 * z * a.look.h - 6, dpr);
};

// ---- the page about one person: what they have from their parents, what they can do, and what is on their mind
var SK = ['finding food', 'hunting', 'fishing', 'farming', 'making things', 'looking after people'], JOB = ['Finds food', 'Hunts', 'Fishes', 'Farms', 'Makes things', 'Looks after people'], BE = { gather: 'looking for food', hunt: 'hunting', fish: 'fishing', till: 'in the field', craft: 'making something', care: 'looking after somebody', talk: 'talking', sit: 'resting', eat: 'eating', walk: 'walking about', chop: 'cutting wood', play: 'playing', follow: 'learning', first: 'watching the first two' };
var word = function (v) { return v < 0.25 ? 'new to it' : v < 0.45 ? 'fair' : v < 0.65 ? 'good' : v < 0.82 ? 'very good' : 'the best for miles'; }, bar = function (n, v) { return K.UI.bar(n, v, { Fed: '#e8a24c', Rested: '#6fa8dc', Company: '#ff8fb0', Joy: '#ffd25c' }[n]); };
Q.page = function (W, p) {
  if (p.d || p.ag != null) return ''; var m = V.act[p.id], q = p._m, a = F.age(W, p), esc = K.esc, h = '', g = G.of(p), sk = L.skill(p), mo = F.by(W, p.mo), fa = F.by(W, p.fa), has = Object.keys(G.AT).filter(function (k) { return G.trait(g, k) > 0.6; });
  if (m && q) { h += '<h3>On their mind</h3><p class="big">' + esc(m.th || 'Nothing much.') + '</p>'; if (m.doing && BE[m.doing.k]) h += '<p class="muted">Now: ' + BE[m.doing.k] + (m.next && BE[m.next.k] && BE[m.next.k] !== BE[m.doing.k] ? '. Next best idea: ' + BE[m.next.k] : '') + '.</p>'; h += '<div class="needs">' + bar('Fed', q.f) + bar('Rested', q.r) + bar('Company', q.c) + bar('Joy', q.j) + '</div>'; if (q.log.length) h += '<h3>What happened</h3>' + q.log.slice(0, 5).map(function (l) { return '<div class="log">' + esc(l.x) + (l.n > 1 ? '<small>' + (l.n > 2 ? l.n + ' times' : 'Twice') + '</small>' : '') + '</div>'; }).join(''); }
  if (a > 12) { var b = 0; sk.forEach(function (v, i) { if (v > sk[b]) b = i; }); h += '<h3>Work</h3><p>' + (p.jb != null ? JOB[p.jb] + ' (' + word(sk[p.jb]) + ').' : '') + (b !== p.jb ? ' Best at ' + SK[b] + '.' : '') + (p.e < 0.55 ? ' Has not had enough to eat this year.' : '') + '</p>'; }
  var from = function (k) { var x = [mo, fa].filter(function (o) { return o && o.gn && G.trait(o.gn, k) > 0.5; }); return x.length > 1 ? 'from both parents' : x.length ? 'from ' + x[0].n : mo || fa ? 'from further back in the family' : ''; };
  h += '<h3>Born with</h3>' + (has.length ? has.map(function (k) { var f = from(k); return '<div class="log"><b>' + G.SAY[k][0] + '</b>' + (f ? ', ' + esc(f) : '') + '<small>' + K.cap(G.SAY[k][1]) + '.</small></div>'; }).join('') : '<p class="muted">Nothing that stands out. Most people are like that.</p>'); return h;
};
var person0 = V.person; V.person = function (id) { person0(id); var W = K.W, p = F.by(W, id), b = document.getElementById('ovBody'); if (!p || !b) return; var h = Q.page(W, p); if (!h) return; var d = document.createElement('div'); d.innerHTML = h; var at = b.querySelector('.pface'); if (at && at.parentNode === b) b.insertBefore(d, at.nextSibling); else b.appendChild(d); };
})();
