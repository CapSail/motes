(function () {
'use strict';
// Adam and Eve, the long view. They notice what changes and keep it. Their minds hold more the longer they watch, the small
// things fade slower, and they remember what used to stand where. They grow old, and stay old. After a hundred years
// everybody else knows whose children they are.
var K = (typeof window !== 'undefined' ? window : globalThis).K, F = K.Folk, C = K.Crown, N = K.Road;
var L = K.Founders = { AFTER: 100, OLD: 100, REST: 75 };
L.years = function (W, a) { var p = W.folk && a.pid && F.by(W, a.pid); return p ? (W.t - p.b) / K.DAY : 20; };
L.known = function (W) { return !!W.folk && W.folk.pl.length > 0 && W.t / K.DAY >= L.AFTER; };
L.title = function (a) { return a.idn === 1 ? 'the First Mother' : 'the First Father'; };
var has = function (q, k, e) { return !!q && q.b.some(function (b) { return b[2] === k && (e == null || b[4] != null && N.era(b[4]) >= e); }); }, rl = function (n) { return function (W, q) { return q && (q.rl || 0) >= n; }; }, bld = function (k, e) { return function (W, q) { return has(q, k, e); }; }, pop = function (n) { return function (W) { return F.total(W) >= n; }; }, yrs = function (n) { return function (W) { return W.t / K.DAY >= n; }; }, any = function (W, f) { return W.folk.tr.some(f); };

// what there is to notice: a name for it, how to tell, what they call it afterwards, how it felt, and how each of them puts it
L.SEEN = [
  ['field', bld('field'), 'the first field', 0.6, 'They cut the ground open and put food in it. I said it would never work.', 'The seeds stand in rows now. I used to have to go and find them.'],
  ['path', rl(1), 'the first path', 0.4, 'So many feet have gone to the water that the grass gave up.', 'There is a path now. I think most of it was me.'],
  ['kiln', bld('kiln'), 'the smoke from the kiln', 0.5, 'They cook mud until it is stone. I burned my hand finding out.', 'A pot that does not leak. I carried water in leaves for years.'],
  ['ten', pop(12), 'the crowded fire', 0.7, 'There are more of us than I have fingers. I had to start again on the other hand.', 'I looked round the fire tonight and could not see the end of it.'],
  ['grand', function (W) { return W.folk.p.some(function (p) { return p.dg === 2; }); }, 'the first grandchild', 0.9, 'My child has a child. I held it as if I knew what I was doing.', 'My child has a child. It has my mother\'s frown, and I never had a mother.'],
  ['hall', bld('hall'), 'the great house', 0.6, 'They built a house bigger than anybody needs. Then they all went in, and it was not big enough.', 'A house for everyone at once. The singing stays inside it.'],
  ['hundred', pop(100), 'the day there were a hundred', 0.6, 'A hundred people. I know all their names. I would not swear to it.', 'A hundred people, and every one of them started with a cold night and the two of us.'],
  ['great', function (W) { return W.folk.p.some(function (p) { return p.dg === 3; }); }, 'the great-grandchildren', 0.7, 'There is a boy who walks like me. He has no idea.', 'I see my hands on the end of a stranger\'s arms, and it turns out she is ours.'],
  ['away', function (W) { return W.folk.pl.length > 2; }, 'the ones who left', -0.2, 'They keep leaving in boats. I taught them boats.', 'Some of them have gone to live where I cannot see the smoke.'],
  ['lane', rl(2), 'the first cart lane', 0.4, 'They widened the path. Two of us can walk side by side and not end up in the ditch.', 'The path is a lane. It used to go round a tree I liked.'],
  ['cart', function (W, q) { return q && (q.rl || 0) >= 2 && F.tribe(W, q.tr).lv >= 3; }, 'the first cart', 0.8, 'They made a thing that carries. I have been the thing that carries for longer than anybody alive.', 'It rolls. All that weight, and it just rolls. I walked behind it the whole way, to see.'],
  ['tongue', function (W) { return any(W, function (T) { return T.id && T.n0; }); }, 'the people who speak differently', -0.1, 'A man from over the water talked at me all morning. He is my great-grandson, and I did not get one word.', 'They have other words now. I heard one that used to be ours, worn down like a step.'],
  ['y100', yrs(100), 'a hundred years', 0.5, 'A hundred years. My knees knew before I did.', 'A hundred years. I still wake up first.'],
  ['old', function (W) { return L.years(W, W.agents[1]) >= L.OLD; }, 'growing old', 0.1, 'I saw an old man in the pond this morning and moved over to let him drink.', 'My hair has gone white. The little ones think it was always like that.'],
  ['walk', rl(3), 'the stone walk', 0.5, 'There is stone under my feet all the way to the water. It is colder than mud, and I miss nothing about mud.', 'They laid stones where I used to lose my shoes.'],
  ['house1', function (W, q) { return q && N.era(F.tribe(W, q.tr).lv) >= 1; }, 'our second house', 0.6, 'They pulled our hut down and built us another. I kept one post. I am not saying where.', 'A new house, with a hole in the roof on purpose. The old one had them by accident.'],
  ['iron', function (W, q) { return q && F.tribe(W, q.tr).lv >= 4; }, 'the gray metal', 0.4, 'The new axe goes through a tree while I am still getting ready to hit it.', 'The new knives are gray and ugly and do not need me to be patient.'],
  ['thousand', pop(1000), 'losing count', 0.3, 'I have stopped counting. Somebody else counts now. It is his whole job.', 'There are more people alive than I have ever met. I keep thinking about that.'],
  ['king', function (W) { return any(W, function (T) { return T.king; }); }, 'the first king', -0.1, 'Somebody across the water put on a gold hat, and now everybody has to do what he says. I should have thought of that.', 'They have a king over there. I remember when his family could not keep a goat.'],
  ['war', function (W) { for (var k in W.folk.war || {}) if (W.folk.war[k]) return true; return false; }, 'the first war', -0.9, 'They are killing each other over a line on the ground. All of them are my children. All of them.', 'There is a war. I asked which side was ours, and nobody could look at me.'],
  ['castle', function (W) { return W.folk.pl.some(C.castle); }, 'the news of the castle', 0.2, 'They say there is a house of stone over the sea that takes all day to walk around. Who sweeps it?', 'A castle, they call it. All that wall. What are they afraid of? Then I remembered it is each other.'],
  ['cobble', rl(4), 'the cobbles', 0.3, 'The street is all round stones now. You can hear everybody coming, which I like, and so can they.', 'The street makes a noise when it rains. It never used to say anything.'],
  ['house2', function (W, q) { return q && N.era(F.tribe(W, q.tr).lv) >= 2; }, 'the tall new house', 0.5, 'Our house has another house on top of it. I have been up there. It is the same, but higher.', 'There is an upstairs. I go up at night to look at where everything was.'],
  ['forge', bld('kiln', 2), 'the forge', 0.4, 'There is a man who hits iron from dawn to dark. I asked him if he was angry. He said no.', 'The forge glows all evening. It is the same red as the first fire. I checked.'],
  ['barn', bld('store', 2), 'the big barn', 0.6, 'There is enough grain in that barn for ten winters. I still hide some under the bed.', 'The barn is full. I stood in it for a while. We used to be so hungry.'],
  ['harbour', bld('harbour'), 'the harbor', 0.5, 'They built a road out into the sea, and it just stops. Then a ship came and it made sense.', 'I sat at the end of the new pier with my feet over. I used to be scared of that water.'],
  ['ship', function (W, q) { return q && K.Trade.of(W, q.id).length > 0; }, 'the first tall ship', 0.9, 'A ship came in as tall as trees, because it is trees. I crossed that sea on four logs.', 'It had three masts and cloth like clouds. A boy on it waved at me. I waved until I could not see him.'],
  ['light', bld('light'), 'the light on the rocks', 0.6, 'They keep a fire burning so that people they have never met do not drown. That is the best thing they have made.', 'A light on the rocks, all night, for strangers. I cried a bit. It was windy.'],
  ['mill', bld('mill'), 'the windmill', 0.6, 'It has arms and it eats grain. The wind does the work. I spent years being annoyed at the wind.', 'The mill turns all day. I ground flour on my knees for longer than their kingdom has had a name.'],
  ['street', rl(5), 'the paved street', 0.4, 'The carts have the middle and we have the edges. A boy told me I was standing in the road. I was here before the road.', 'There is a separate place for walking. We used to call that everywhere.'],
  ['house3', function (W, q) { return q && N.era(F.tribe(W, q.tr).lv) >= 3; }, 'the glass windows', 0.6, 'You can see out of our house without the weather coming in. I have been at it all morning.', 'Glass. The light comes in and the cold stays out. I put my hand flat on it and left a hand there.'],
  ['tenk', function (W) { return W.folk.born >= 10000; }, 'the ten thousandth child', 0.4, 'Ten thousand children have been born since the first one. I tried to picture it and saw the same small red face.', 'Ten thousand births. I was there for the first five, and I was busy.'],
  ['statue', bld('statue'), 'the stone us', 0.5, 'They made us out of stone and put us in the square. Mine is taller than me. I have not said anything.', 'There is a stone me in the square. The nose is wrong. The hand in his hand is right.'],
  ['round', function (W) { return !!W.folk.round; }, 'the world being round', 0.7, 'A sailor says the world is a ball. I walked on it all this time and it never mentioned it.', 'The world is round. So everybody who ever left was also on the way back.'],
  ['y250', yrs(250), 'two hundred and fifty years', 0.3, 'I told a story by the fire, and a woman told me I had it wrong. I was there.', 'Nobody alive remembers the first hut but us. We say it to each other sometimes, the way it smelled.'],
  ['y500', yrs(500), 'five hundred years', 0.4, 'Five hundred winters. I still do not trust them.', 'Five hundred years. He still leaves his spear where I will trip on it.'],
  ['y1000', yrs(1000), 'a thousand years', 0.6, 'A thousand years. The hills are in the same place. I find that decent of them.', 'A thousand years. I remember the first morning better than last week.'],
  ['fifty', function (W) { return W.folk.pl.length >= 30; }, 'the lights all over the world', 0.7, 'They say there are fires on every shore now. There was one fire. I was blowing on it.', 'At night the sailors see lights on every coast. Once it was all dark, and we were the only light in it.'],
  ['y2000', yrs(2000), 'two thousand years', 0.5, 'Two thousand years, and they still ask me where the good fishing is.', 'Two thousand years. I have forgotten more names than there were stars to begin with. Not the first ones, though.'],
  ['y3000', yrs(3000), 'three thousand years', 0.6, 'Three thousand years. I am beginning to think we are staying.', 'Three thousand years, and I still like the bit where it gets light.'],
  ['steam', function (W) { return any(W, function (T) { return T.lv >= 9; }); }, 'the first steam', 0.6, 'They boil water and it pushes. I have been boiling water since before there were pots, and it never pushed me.', 'A kettle can do the work of forty horses now. I have started being polite to the kettle.'],
  ['works', bld('works'), 'the works', 0.1, 'Forty looms in one room, and they all go at once. I had to come outside. I could still hear it outside.', 'They weave in a day what I wove in a life. The girls who mind the looms talk with their hands, because of the noise. We did that too, before there were words.'],
  ['rail', function (W, q) { return q && K.Steam && !!K.Steam.of(W, q.id); }, 'the first train', 1, 'It came round the corner breathing. I had my spear up before I knew. The driver waved, so I waved the spear.', 'I put my hand on the side of it while it was standing still. It was warm, and it was shaking a little, like something that had run a long way to see me.'],
  ['gas', function (W, q) { return q && F.tribe(W, q.tr).lv >= 9 && (q.rl || 0) >= 5; }, 'the lamps in the street', 0.4, 'A man goes round at dusk and lights the whole street with a stick. I kept one fire going for years and thought I was doing well.', 'It does not get properly dark in town any more. I walked out past the last lamp to check the stars were still there. They were.'],
  ['house4', function (W, q) { return q && N.era(F.tribe(W, q.tr).lv) >= 4; }, 'the brick house', 0.5, 'Our house is the same as the one beside it, and the one beside that. I went into the wrong one and sat down. They gave me soup.', 'There is a window now that sticks out, only for sitting in. I sit in it. People go by all day and every one of them is ours.'],
  ['clock', function (W, q) { return !!q && q.b.some(function (b) { return b[2] === 'hall' && b[4] >= 9; }); }, 'the town clock', -0.1, 'There is a clock on the town hall, and it says I am late. For what? I was here first.', 'They have cut the day into pieces and put it up on a tower. I liked it better in one piece.'],
  ['boat', function (W) { return !!W.folk.boat; }, 'the ship with no sails', 0.5, 'A ship went out this morning straight into the wind, as if nobody had told it.', 'The new ships go when they like. I miss waiting for the wind. It gave you time to say goodbye.'],
  ['fair', function (W) { return !!W.folk.fair; }, 'the great fair', 0.6, 'They put everything anybody ever made under one glass roof. At the back, in a box, was a stone axe. I said nothing. It was one of mine.', 'They asked me what I thought of the engines. I said they were very fine. I had found a clay pot with my thumb in it, and I was not really listening.'],
  ['lakh', function (W) { return W.folk.born >= 100000; }, 'the hundred thousandth child', 0.4, 'A hundred thousand people have come and gone. I shook hands with some of them. It was a long day.', 'A hundred thousand. If each of them had told me one thing, I would have liked that. I have the time.'],
  ['y4000', yrs(4000), 'four thousand years', 0.6, 'Four thousand years. I have worn out the same doorstep nine times.', 'Four thousand years. Everything we ever made is gone, except everybody.'],
  ['y5000', yrs(5000), 'five thousand years', 0.7, 'Five thousand years. I asked it what it was all for. It said, supper. I think that was Eve.', 'Five thousand years. He asked me if I would do it again. I said, do what? We have not finished.']
];
L.notice = function (W) { // one new thing at a time, so each gets its due
  var O = W.folk, S = O.saw = O.saw || {}, q = O.pl[0], i, d; if (W.t - (O.sawT || -1e9) < K.DAY * 0.4) return; for (i = 0; i < L.SEEN.length; i++) { d = L.SEEN[i]; if (S[d[0]]) continue; var ok = false; try { ok = d[1](W, q); } catch (e) { ok = false; } if (!ok) continue;
    S[d[0]] = W.t; O.sawT = W.t; W.agents.forEach(function (a) { var x = d[a.idn === 1 ? 5 : 4]; K.remember(W, a, 'change', x, d[3], 1, { core: 1, era: 1, subj: d[2] }); a.watched = (a.watched || 0) + 1; a.thoughts.push({ t: W.t, text: x, k: 'change' }); K.feel(a, d[3] < 0 ? 'sad' : 'wonder', 0.35); a.needs.novelty = Math.min(1, (a.needs.novelty || 0) + 0.2); }); return; }
};
L.STAGE = [[0, 'New to all of it', 'Everything is happening for the first time.'], [5, 'Starting to notice', 'They have begun to compare today with yesterday.'], [12, 'Knows how things go', 'They can see a change coming, and mostly keep quiet about it.'], [20, 'A long memory', 'They remember what used to stand where, and who built it.'], [30, 'Older than the hills will admit', 'Whole kingdoms fit between two of their memories.']];
L.stage = function (a, W) { var s = L.STAGE[0], n = Math.max(a.watched || 0, Math.min(20, (W || K.W).t / K.DAY / 6)); L.STAGE.forEach(function (q) { if (n >= q[0]) s = q; }); return s; };

// a mind that has watched for longer holds more, and lets go of it more slowly
var cap0 = K.memCap; K.memCap = function (W, a) { return cap0(W, a) + Math.min(240, (a.watched || 0) * 6); };
L.fade = function (a) { var w = Math.min(1, (a.watched || 0) / 24), k = 0.8 + 0.14 * w; a.eps.forEach(function (e) { e.s = e.era ? Math.max(0.65, e.s * 0.985) : e.core ? Math.max(0.32, e.s * 0.97) : e.s * k; }); a.eps = a.eps.filter(function (e) { return e.core || e.s > 0.05; }); };

// ---- what used to be here
L.gone = function (W, q, b) { if (q !== W.folk.pl[0]) return; var G = W.folk.lost = W.folk.lost || []; G.push([b[0], b[1], b[2], W.t, 0]); if (G.length > 24) G.shift(); };
var WAS = { house: ['a house', 'where the door was'], field: ['a field', 'the rows'], store: ['the old store', 'the ladder'], kiln: ['the old kiln', 'the warm side of it'], hall: ['the old great house', 'where everybody sat'] };
L.recall = function (W, a) {
  var G = W.folk.lost; if (!G || a.asleep || a.down || (a.watched || 0) < 5 || W.t - (a.recT || -1e9) < K.DAY * 1.5) return; for (var i = G.length - 1; i >= 0; i--) { var g = G[i], bit = a.idn === 1 ? 2 : 1, y = Math.round((W.t - g[3]) / K.DAY), w = WAS[g[2]]; if (!w || g[4] & bit || y < 8 || Math.abs(g[0] - a.x) > 3 || Math.abs(g[1] - a.y) > 3) continue; g[4] |= bit; a.recT = W.t;
    var x = K.pick(['There was ' + w[0] + ' here, ' + y + ' years ago. I still walk round ' + w[1] + '.', 'This is where ' + w[0] + ' stood. Nobody else here has ever seen it.', 'They built over ' + w[0] + '. It is better now. I know it is better.']); a.thoughts.push({ t: W.t, text: x, k: 'change' }); K.remember(W, a, 'place', x, 0.2, 0.75, { subj: w[0] + ' that used to be here' }); return; }
};

// ---- the respect of everybody who came after
K.VOICE.honoured = ['They bring me food before I ask. I still know how to get my own.', '{x} brought bread and would not sit down until I did.', 'They give me the warm seat now. I used to be the one who made it warm.', 'A child asked if I was really the first. I said somebody had to be.', '{x} left food at the door and went away backwards. Very odd. Good bread.'];
L.honour = function (W, dt) {
  var O = W.folk, q = O.pl[0]; if (!L.known(W)) return; if (!O.known) { O.known = W.t; F.tell(W, 'A hundred years. Everybody alive is somebody\'s grandchild, and it all goes back to the same two. In Home, nobody sits down until Adam and Eve have.', 'wonder'); }
  if (q && F.pop(W, q) > 9) W.agents.forEach(function (a) { if (a.asleep || a.down || a.act && a.act.k === 'sail' || a.needs.food > 0.45 || q.food < 0.3 || Math.hypot(a.x - q.x, a.y - q.y) > 16 || W.t - (a.fedT || -1e9) < K.DAY * 0.8) return; var by = K.pick(C.adults(W, q).filter(function (p) { return p.ag == null; })); if (!by) return; a.fedT = W.t; a.needs.food = Math.min(1, a.needs.food + 0.4); K.feel(a, 'love', 0.2); K.think(a, 'honoured', { x: by.n }); });
  O.pl.forEach(function (p, i) { var T = F.tribe(W, p.tr); if (p.b.length < 6 || i && (T.lv < 4 || T.cap !== p.id) || F.size(W, p) < 40 || has(p, 'statue') || !K.chance(dt * (i ? 0.03 : 0.15))) return; if (F.raise(W, p, 'statue')) F.tell(W, i ? p.n + ' puts up a stone Adam and a stone Eve. Nobody there has met them, and it shows.' : 'Home puts up a statue of Adam and Eve, hand in hand. Eve says the nose is wrong.', i ? 'folk' : 'hope'); });
};
L.word = function (W, T, a) { var k = a.idn === 1 ? 'mo1' : 'fa1'; if (!T[k]) T[k] = K.cap(F.syl(T, 2)); return T[k]; };
// ---- what the children know, the first two learn from them, so nobody invents the stone axe next to a railway
L.cap = function (W) { var q = W.folk && W.folk.pl[0]; return !q || W.t < K.DAY * 60 || F.pop(W, q) < 6 ? -1 : Math.min(8, 2 + Math.floor(Math.max(F.tribe(W, q.tr).lv, W.folk.wise || 0) * 0.8)); }; // how clever a thing has to be before it is news in Home
L.stale = function (W, r) { return !r.needSky && !r.rich && r.tier <= L.cap(W); };
L.catchUp = function (W) { // an old world whose first two never learned what the town has known for centuries
  var q = W.folk && W.folk.pl[0]; if (!q || L.cap(W) < 0 || F.tribe(W, q.tr).lv < 2) return; var n0 = L.learned, i, lv = F.tribe(W, q.tr).lv;
  L.rush = 1; try { for (i = 0; i < 400 && W.agents.some(function (a) { return K.RECIPES.some(function (r) { return !a.recipes[r.id] && r.tier <= Math.min(lv, L.cap(W)) && L.stale(W, r) && r.id !== 'needle' && r.id !== 'sky_boat'; }); }); i++) L.learn(W, 99); } finally { L.rush = 0; }
  if (L.learned - n0 > 3) K.log(W, 'Their children sit Adam and Eve down and show them everything they have missed.', 'learn');
};
L.learned = 0; L.learn = function (W, dt) {
  var q = W.folk.pl[0]; if (!q || W.t < K.DAY * 60) return; var lv = Math.max(F.tribe(W, q.tr).lv, W.folk.wise || 0), cap = L.cap(W), away = L.rush || !!(K.Skip && K.Skip.on); if (F.pop(W, q) < 6) return;
  W.agents.forEach(function (a) {
    if (!away && (a.asleep || a.down || !K.isHome(W, a))) return;
    var c = K.RECIPES.filter(function (r) { return !a.recipes[r.id] && !r.needSky && !r.rich && r.tier <= cap && r.id !== 'needle' && r.id !== 'sky_boat'; }); if (!c.length) return;
    var low = c.reduce(function (m, r) { return Math.min(m, r.tier); }, 99); if (!K.chance(dt * (low <= 2 ? 0.45 : low <= lv ? 0.22 : 0.08))) return;
    c = c.filter(function (r) { return r.tier === low; }); var r = K.pick(c), ids = K.exampleIds(a, r) || r.in.map(function (x) { return Object.keys(K.ITEMS).find(function (id) { return K.matches(id, x.t); }); });
    a.recipes[r.id] = { conf: 0.85, gen: true, ex: ids, by: 'taught', t: W.t, uses: 0 }; ids.concat(typeof r.out === 'string' ? [r.out] : []).forEach(function (id) { if (id && K.ITEMS[id] && !a.known.items[id]) a.known.items[id] = { n: 0, tox: K.isFood(id) ? 0.05 : 0, ate: 0, like: 0, first: W.t }; });
    if (a.amb && a.amb.rid === r.id) a.amb = null; L.learned++; L.words(W, ids.concat(typeof r.out === 'string' ? [r.out] : []));
    if (away) return; var who = F.at(W, q).filter(function (p) { return p.ag == null && !p.d && F.age(W, p) > 14 && !!p.f === !!a.look.fem; }), p = who.length && K.pick(who); K.log(W, (p ? p.n + ' shows ' : 'The family show ') + K.nameOf(W, a) + ' ' + K.howTo(r) + '.', 'learn', a.idn); K.remember(W, a, 'learn', (p ? p.n : 'One of the children') + ' showed me ' + K.howTo(r) + '. I used to do the showing.', 0.5, 0.5, { about: r.id });
  });
};
L.words = function (W, ids) { var A = W.agents[0], B = W.agents[1], G = Object.keys(K.GLOSS).filter(function (c) { return !A.lex[c]; }).slice(0, 3); G.concat(ids).forEach(function (c) { if (!c || A.lex[c] && B.lex[c]) return; var w = K.wordFor(W, A.lex[c] ? A : B.lex[c] ? B : A, c); A.lex[c] = [[w, 0.9]]; B.lex[c] = [[w, 0.9]]; }); var n = K.sharedWords(W).length; if (n >= 5) W.lang5 = W.lang5 || 1; if (n >= 20) W.lang20 = W.lang20 || 1; if (n >= 50) W.lang50 = W.lang50 || 1; }; // a thing they were both shown gets one name
L.mills = function (W) { // windmills put up against the houses, before mills knew better
  W.folk.pl.forEach(function (q) { q.b.slice().forEach(function (b) {
    if (b[2] !== 'mill' || !(Math.hypot(b[0] - q.x, (b[1] - q.y) * 1.15) < 6 || F.around(W, q, 34).some(function (o) { return o !== b && o[2] !== 'field' && Math.abs(o[0] - b[0]) < 4 && Math.abs(o[1] - b[1]) < 5; }))) return;
    var i = q.b.indexOf(b), n = q.b.length; q.b.splice(i, 1); F._fb = null; if (F.raise(W, q, 'mill')) { q.b[q.b.length - 1][3] = b[3]; if (K.Road) K.Road.v++; } else q.b.splice(i, 0, b); F._fb = null; }); });
};
var folk0 = K.folkTick; K.folkTick = function (W) { folk0(W); if (!W.up48 && W.folk) { W.up48 = 1; if (W.folk.pl.length) { L.mills(W); L.catchUp(W); } } var dt = F.dt(); L.learn(W, dt); L.notice(W); L.honour(W, dt); W.agents.forEach(function (a) { L.recall(W, a); }); };
})();
