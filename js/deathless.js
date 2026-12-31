'use strict';
// Adam and Eve are the one thing here that is not simulated like the rest. Whatever anybody alive has worked out, they know it too.
// And they do not die. Nobody told them that. They find it out the slow way, from who gets old around them and who does not.
(function () {
var K = (typeof window !== 'undefined' ? window : globalThis).K, F = K.Folk, L = K.Founders, G = K.Genes, DAY = K.DAY;
var D = K.Deathless = {};

// ---- the newest thing anybody knows
D.KNOW = [null,
  ['how clay turns to stone in a fire', 'I woke up knowing how to fire a pot. I have never fired a pot.', 'My hands know clay this morning. They did not know it last night.'],
  ['how copper runs out of green stone', 'There is metal inside the green stone. I knew before they broke one open.', 'I told them the fire has to be hotter. They asked how I knew. I said, I just do.'],
  ['how tin makes copper hard, and how a wheel turns', 'Nine parts copper, one part tin. And it goes round a stick, that is all a wheel is. I could have wept.', 'Somebody far away has mixed two metals, and I can taste it.'],
  ['how to get iron out of red earth', 'The red ground is full of iron. I have been walking on knives my whole life.', 'Iron wants a longer fire and more patience. I have both.'],
  ['how to lay a wall that stays up', 'Break the joints, bind the corners, fill the middle. My back knew it before I did.', 'I can see where a wall will crack. I put my hand on the place, and they moved the stone.'],
  ['how to sail across the wind', 'You do not go where the wind goes. You lean on it. I know that now.', 'I looked up and could have told you where every star would be at midnight.'],
  ['how an arch holds itself up', 'The stones hold each other up. All of them are falling, and so none of them do.', 'They will build higher than trees. I know where the weight goes.'],
  ['how to find your way over open sea', 'I could take a ship around the world from here. I would be back for supper in three years.', 'I know the shape of the coasts I have never been to.'],
  ['how steam pushes a wheel', 'Boil it, shut it in, and let it out where you want the work done. Why did that take us so long?', 'I can hear when a boiler is wrong. I told the man. He went white, and then he fixed it.'],
  ['how lightning runs along a wire', 'It goes round and round or it does not go at all. I explained it to a man with a degree.', 'Something runs along the wire, and I know its name, and I have no idea who told me.'],
  ['how a machine can be taught to count', 'Yes and no. That is all it says, very fast. I have had arguments like that.', 'I understand the glowing boxes better than the children do. They do not like that.']
];
D.wise = function (W, dt) { // it reaches them within a year or two of being true anywhere
  var O = W.folk, top = Math.min(D.KNOW.length - 1, O.top || 0), q = O.pl[0], T = q && F.tribe(W, q.tr); if (!q) return;
  if (O.wise == null) O.wise = W.t > DAY * 60 ? top : 0; // a world from before this: they simply know
  if (O.wise < top && K.chance(dt * 0.7)) {
    O.wise++; var k = D.KNOW[O.wise]; W.agents.forEach(function (a) { var x = k[a.idn === 1 ? 2 : 1]; a.thoughts.push({ t: W.t, text: x, k: 'change' }); K.remember(W, a, 'learn', x, 0.6, 0.95, { core: 1, era: 1, subj: k[0] }); K.feel(a, 'wonder', 0.4); });
    F.tell(W, 'Adam and Eve know ' + k[0] + '. ' + (T.lv >= O.wise ? 'So does everybody at home, but nobody showed those two.' : 'Nobody in ' + q.n + ' does yet, and nobody told them.'), 'wonder');
  }
  var best = 0; O.tr.forEach(function (t) { if (t.n0 && t.k > best) best = t.k; }); if (T.k < best) T.k += (best - T.k) * 0.004 * dt; // and what they know, they show whoever sits down with them
};

// ---- why are we still here? Each step waits for something that really happened to them
D.ASK = [
  [function (o) { return o.old >= 1; }, 'the first one to die old', -0.4, 'We buried {n} today. {A} years old, and bent like a branch. I carried {n} on my shoulders once. My shoulders are fine.', '{n} died old. Old! I remember the day {n} was born. I keep doing the sum, and it keeps coming out wrong.'],
  [function (o, y) { return o.kids >= 1 && y > 90; }, 'outliving our own child', -0.8, 'A child should put stones on the father. I was holding the stones, and it was the wrong way round.', 'I had more gray hair than {n} when it started. Then {n} caught up. Then {n} went past me.'],
  [function (o, y) { return o.old >= 12 && y > 130; }, 'the thumb that healed', 0, 'I cut my thumb to the bone on a flint. It was closed by supper. It is always closed by supper. Has it always been like that?', 'I had the fever that took nine of them. I had it on Tuesday. On Wednesday I was hungry.'],
  [function (o, y) { return o.old >= 30 && y > 200; }, 'counting on the wall', -0.2, 'I have started marking the winters on a wall. I ran out of wall. She says I counted wrong. I did not count wrong.', 'He counts winters now. I asked him what he will do when he gets to the end. He said, that is what I am trying to find out.'],
  [function (o, y) { return y > 320; }, 'whose turn it is', -0.3, 'Every night I think, this is the one. I say something nice to her, in case. Then it is morning, and I feel silly.', 'I said goodbye to him properly, the winter I was sure. That was sixty winters ago. It is getting awkward.'],
  [function (o, y) { return y > 520; }, 'the empty place in the ground', -0.4, 'I dug two graves a long time ago, beside the others, so nobody would have to. Trees have grown in them. Big ones.', 'All my friends are under that hill. I go and tell them the news. I think they would be cross with me by now.'],
  [function (o, y) { return y > 900; }, 'asking the sky', 0, 'You up there. Is it you? Are you doing this? I am not angry. I would only like to know.', 'I asked the sky straight out: did you forget us? Or are we the only ones you remembered?'],
  [function (o, y) { return y > 1600; }, 'what we are', -0.1, 'Trees die. Rivers move. I have seen a mountain get shorter. What are we made of, that it does not wear?', 'They tell the children that we are a story. I was sitting right there. I began to wonder if they were right.'],
  [function (o, y, W) { return (W.folk.top || 0) >= 7; }, 'the wise man', 0.1, 'A wise man looked in my eyes and at my teeth, and wrote for a long time. Then he asked who my father was. I said, that is a good question.', 'The scholar has read every book there is. He came to ask me why I do not die. I had been hoping he would tell me.'],
  [function (o, y, W) { return (W.folk.top || 0) >= 10; }, 'the doctor', 0, 'The doctor listened to my heart. He said it was the heart of a man of forty. He wrote it down, crossed it out, and wrote it down again.', 'They took a picture of my bones with a light. The doctor asked when I broke that arm. I said, before there were doctors.'],
  [function (o, y, W) { return (W.folk.top || 0) >= 11; }, 'the test in the glass', 0.2, 'They put a drop of my blood in a machine. It says I am related to everybody. It has nothing at all to say about the other thing.', 'The machine read me like a book, and the young woman said: it should have run out. I said, I know. Have some tea.']
];
D.of = function (W) { var O = W.folk; if (!O.und) { var y = W.t / DAY; O.und = { i: 0, old: y > 120 ? Math.min(40, Math.floor((y - 60) / 6)) : 0, kids: y > 160 ? 3 : 0, t: 0, n: '', A: 0 }; } return O.und; };
var die0 = F.die; F.die = function (W, p, why) {
  var near = p.ag == null && W.folk.pl[0] && p.pl === W.folk.pl[0].id, age = F.age(W, p); die0(W, p, why); if (!near || age < 45) return; var u = D.of(W); if (why === 'of old age' || age > 70) { u.old++; u.n = p.n; u.A = age; } if (p.g === 1) { u.kids++; u.n = p.n; u.A = age; }
};
var fill = function (x, u) { return x.replace(/\{(\w)\}/g, function (_, k) { return u[k] || (k === 'A' ? 'Seventy' : 'Our oldest'); }); };
D.wonder = function (W) { // never two in a row: this is a thing you come back to, not a thing you find out
  var u = D.of(W), y = L.years(W, W.agents[1]), s = D.ASK[u.i]; if (!s || W.t - u.t < DAY * (u.i > 7 ? 8 : 25) || W.agents.some(function (a) { return a.asleep || a.down; }) && !(K.Skip && K.Skip.on) || !s[0](u, y, W)) return; u.i++; u.t = W.t;
  W.agents.forEach(function (a) { var x = fill(s[a.idn === 1 ? 4 : 3], u); a.thoughts.push({ t: W.t, text: x, k: 'change' }); K.remember(W, a, 'wonder', x, s[2], 1, { core: 1, era: 1, subj: s[1] }); K.feel(a, 'wonder', 0.4); if (s[2] < 0) K.feel(a, 'sad', -s[2] * 0.6); });
  if (u.i === 3 || u.i === 7 || u.i > 8) F.tell(W, u.i === 3 ? 'Adam has noticed that nothing he does to himself stays done to him. He has not told Eve. Eve noticed years ago.' : u.i === 7 ? 'Adam and Eve stand outside for a long time tonight, looking up. They want to know why they are still here.' : ['A scholar goes home from Adam and Eve without an answer, and burns his notes.', 'The doctor has asked to see Adam and Eve again. And again.', 'The machine says Adam and Eve are impossible. They are asked to wait outside while it is checked.'][u.i - 9] || 'Nobody can say why those two are still here.', 'wonder');
};
K.VOICE.deathless = [[], ['Everybody I taught to walk is slower than me now.', '{n} asked how old I am. I said, older than you. It is what I always say.', 'My knees hurt. They have hurt exactly this much for a very long time.'], ['When does it come? It came for everybody else.', 'I looked for a new gray hair. It is the same ones.', '{n} said, see you when I am older. I said yes. I always say yes.', 'Maybe we missed a turn somewhere, and it walked right past us.'], ['Why us? We were not even careful.', 'I know how to do everything anybody knows, and I do not know this.', 'If there is a reason, I would like it to be a good one.', 'I would not mind so much if somebody would explain it.', 'What if it is only that nobody told us we could stop?', '{n} will be gone in a blink. I am going to sit here and look properly.']];
D.mull = function (W, dt) { // it comes back to them on ordinary days, more often the longer it goes on
  var u = D.of(W), g = u.i < 1 ? 0 : u.i < 3 ? 1 : u.i < 6 ? 2 : 3; if (!g || K.Skip && K.Skip.on) return; W.agents.forEach(function (a) {
    if (a.asleep || a.down || !K.chance(dt * 0.35 * g)) return; var who = W.folk.pl[0] ? F.at(W, W.folk.pl[0]).filter(function (p) { return p.ag == null && F.age(W, p) > 5; }) : [], x = K.VOICE.deathless[g].filter(function (t) { return who.length || t.indexOf('{n}') < 0; }), l = a.lastD, t = K.pick(x.filter(function (z) { return z !== l; })); if (!t) return; a.lastD = t; a.thoughts.push({ t: W.t, text: t.replace('{n}', who.length ? K.pick(who).n : ''), k: 'wonder' }); });
};
D.LINE = ['It has not crossed their minds that they might not die.', 'They have begun to notice that they do not get any older.', 'They are confused. Everybody else dies, and they do not.', 'They have asked everybody, and the sky, why they are still here. Nobody knows.'];
D.line = function (W) { var i = D.of(W).i; return D.LINE[i < 1 ? 0 : i < 3 ? 1 : i < 6 ? 2 : 3]; };
var tick0 = K.folkTick; K.folkTick = function (W) { tick0(W); if (!W.folk || !W.folk.pl.length) return; var dt = F.dt(); D.wise(W, dt); D.wonder(W); D.mull(W, dt); };
})();
