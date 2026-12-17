// does the world live, do they learn, do words form, does it save: node x/test.mjs [seed]
const W = await import('../world.js'), B = await import('../brain.js');
let fails = 0; const ok = (n, g, note = '') => { console.log((g ? 'PASS ' : 'FAIL ') + n + ' ' + note); if (!g) fails++; };
const seeds = process.argv[2] ? [+process.argv[2]] : [1, 2, 3];
for (const seed of seeds) {
  const w = W.createWorld(seed); let low = 1e9, q0, t0 = Date.now(), nan = 0;
  const wise = () => {
    const bad = w.berry.indexOf(-1);
    return w.people.filter(m => m.mind.q[bad] < -0.25).length / Math.max(1, w.people.length);
  };
  const mins = 40;
  for (let k = 1; k <= mins * 60 * 20; k++) {
    W.step(w, 0.05);
    if (k % 600 === 0) { low = Math.min(low, w.people.length); if (!w.people.every(m => isFinite(m.p[0] + m.e + m.hp + m.mind.out[0]))) nan++; }
    if (k % (5 * 60 * 20) === 0) { const d = W.dialects(w); console.log(`  ${k / 1200}m pop ${w.people.length} hunters ${w.hunters.length} gen ${w.deepest || 1} huts ${w.huts.length} fires ${w.fires.length} knowsBad ${(wise() * 100) | 0}% words ${d.map(v => v.words.map(x => (x < 0 ? '-' : B.WORDS[x])).join('/') + ':' + v.n).join(' ')}`); }
  }
  ok(`${seed}: the people live`, w.people.length >= 25 && low >= 12, `now ${w.people.length}, low ${low}, born ${w.born}`);
  ok(`${seed}: numbers sane`, nan === 0);
  ok(`${seed}: words form`, W.dialects(w).some(v => v.words.filter(x => x >= 0).length >= 2));
  const v = W.deserialize(W.serialize(w)); W.step(v, 0.05); ok(`${seed}: survives a save`, Math.abs(v.people.length - w.people.length) <= 1, `${(W.serialize(w).length / 1024) | 0} KB`);
  console.log('  ms per step', ((Date.now() - t0) / (mins * 1200)).toFixed(2), 'skills', JSON.stringify(Object.keys(w.firsts).filter(k => !k.startsWith('w'))));
}
{ // can you teach them?
  const w = W.createWorld(5), c = w.camps[0];
  for (let k = 0; k < 40; k++) W.step(w, 0.05);
  const near = () => w.people.filter(m => W.dist(m.p, c) < 0.16);
  const knows = word => near().filter(m => B.meaningOf(m.mind, word) === 0).length / Math.max(1, near().length);
  const word = 6, before = knows(word);
  for (let i = 0; i < 4; i++) { W.youSay(w, word, c); W.youFeed(w, c); for (let k = 0; k < 40; k++) W.step(w, 0.05); }
  ok('your word comes to mean food', knows(word) > 0.6 && knows(word) > before, `${(before * 100) | 0}% -> ${(knows(word) * 100) | 0}%`);
  const m = near()[0], was = B.why(m.mind, 1, 40).length; for (let i = 0; i < 6; i++) { for (let k = 0; k < 10; k++) W.step(w, 0.05); W.youScold(w, m); }
  ok('scolding rewires', B.learned(m.mind, 40).length > 0, `${B.learned(m.mind, 40).length} wires changed`);
}
{ // memory, big ideas, and being carried somewhere new
  const w = W.createWorld(7); let recalled = 0;
  for (let k = 0; k < 6 * 1200; k++) { W.step(w, 0.05); if (k % 20 === 0) recalled += w.people.filter(m => m.recall).length; }
  ok('big heads remember where food was', recalled > 0 && w.people.some(m => m.mem.length), `${recalled} moments of going back`);
  const few = w.people.filter(m => !m.asleep).slice(0, 12); for (const m of few) { W.youGift(w, m, 'brain'); W.youGift(w, m, 'brain'); W.youGift(w, m, 'brain'); }
  for (let k = 0; k < 3 * 1200; k++) W.step(w, 0.05);
  const got = W.IDEAS.filter(i => w.firsts[i.key]).map(i => i.key);
  ok('a gift of brains brings new ideas', got.length >= 2, got.join(' '));
  const m = w.people[0], to = W.nearbyLand(w, w.camps[2], 0.1);
  ok('you can carry someone', W.youCarry(w, m, to) && W.dist(m.p, to) < 1e-9);
  const v = W.deserialize(W.serialize(w));
  ok('ideas and memories are saved', v.people.reduce((a, m) => a + m.skills.size, 0) === w.people.reduce((a, m) => a + m.skills.size, 0) && w.people.some(m => m.skills.size >= 2) && v.people.some(m => m.mem.length) && v.stones.length === w.stones.length);
}
{ // tools are used when the network says so, shelter and families, and the things you can do to them
  const w = W.createWorld(11); for (let k = 0; k < 40; k++) W.step(w, 0.05);
  const U = B.USEI * B.NIN, far = [W.nearbyLand(w, w.camps[0], 0.1), W.nearbyLand(w, w.camps[1], 0.1), W.nearbyLand(w, w.camps[2], 0.1)];
  const [a, b, c] = w.people.slice(0, 3);
  const set = (m, p, bias) => { W.youCarry(w, m, p); m.skills.add('spear'); m.skills.add('medicine'); m.mind.g.n = 20; m.e = 0.9; m.mind.wo.fill(0); for (let i = 0; i < B.NIN; i++) m.mind.w[U + i] = 0; m.mind.w[U] = bias; m.mind.noise.fill(0); m.mind.w[B.ACTS.indexOf('sleep') * B.NIN + B.SENSES.indexOf('sleepy')] = 0; m.mind.w[B.ACTS.indexOf('sleep') * B.NIN + B.SENSES.indexOf('night')] = 0; };
  set(a, far[0], 3); set(b, far[1], -3); set(c, far[2], 3);
  for (const o of w.people) if (o !== a && o !== b && o !== c && W.dist(o.p, c.p) < 0.2) W.youCarry(w, o, w.camps[0]);
  w.hunters = w.hunters.filter(h => W.dist(h.p, c.p) > 0.3);
  for (const [m, d] of [[a, 0.02], [b, 0.02]]) { const q = m.p.map((v, i) => v + m.h[i] * d), l = Math.hypot(...q); w.hunters.push({ id: w.nextId++, p: q.map(v => v / l), h: m.h.slice(), v: 0, e: 0.75, age: 0, life: 600, walk: 0, bred: -99, sp: 1, sight: 1, bold: 0.4 }); }
  const e0 = [a.e, b.e, c.e];
  for (let k = 0; k < 40; k++) { W.step(w, 0.05); }
  ok('the network that says "use" fights with the spear', a.hits > 0, `${a.hits} good uses`);
  ok('the one whose network says no does not', b.hits === 0 && b.misses === 0, `${b.hits}/${b.misses}`);
  ok('reaching for a tool with nothing to use it on is wasted', c.misses > 0 && c.hits === 0, `${c.misses} wasted`);
  const roofed = w.people.find(m => m !== a && m !== b && m !== c); w.huts.push({ p: roofed.p.slice(), hue: 10, t: 0 }); W.step(w, 0.05);
  ok('a hut puts a roof over whoever stands by it', roofed.roof === true);
  const n0 = w.hunters.length; W.youSendPrey(w, w.camps[0]); ok('you can send prowlers', w.hunters.length === n0 + 2);
  const b0 = w.bushes.length; ok('you can grow a grove', W.youGrove(w, w.camps[0]) > 0 && w.bushes.length > b0);
  const small = w.people.find(m => m !== a && m !== b && m !== c); small.mind.g.n = 3;
  ok('a small head cannot be shown a big idea', !W.youShow(w, small, 'stones') && !small.skills.has('stones'));
  small.mind.g.n = 20; ok('a big head can', W.youShow(w, small, 'stones') && small.skills.has('stones'));
  {
    const n0 = w.people.length, d1 = W.youDrop(w, w.camps[2], 'new'), d2 = W.youDrop(w, w.camps[2], 'wild'), d3 = W.youDrop(w, w.camps[2], 'super');
    ok('drop in new life: three strangers', d1.made.length === 3 && new Set(d1.made.map(m => m.tribe)).size === 1 && w.people.length === n0 + 5);
    const wd = d2.made[0], sp = d3.made[0], g = sp.mind.g;
    ok('a wild one has a big odd brain and odd bodies', wd.mind.g.n >= 6 && B.traitList(wd.mind.g.traits).length >= 2);
    ok('a super mote has a huge head, every gift, every idea', g.n >= 20 && g.traits === (1 << B.TRAITS.length) - 1 && g.star === 1 && ['spear', 'basket', 'raft', 'medicine', 'drum', 'lantern', 'stones'].every(k => sp.skills.has(k)) && sp.skills.has('fire'));
    const before = JSON.stringify(Object.keys(sp)); const back = W.deserialize(W.serialize(w)); const sp2 = back.people.find(m => m.name === sp.name && m.id === sp.id);
    ok('super mote survives saving', !!sp2 && sp2.mind.g.star === 1 && sp2.mind.g.n === g.n && sp2.skills.has('stones'));
    w.people.length < W.MAXP + W.DROP_ROOM || console.log('(full)'); for (let k = 0; k < 90; k++) W.youDrop(w, w.camps[2], 'new');
    ok('the world has a ceiling for drops', w.people.length <= W.MAXP + W.DROP_ROOM + 2);
  }
  {
    const c = w.camps[w.camps.length - 1], near = w.bushes.filter(b => !b.tree && W.dist(b.p, c) < 0.3);
    W.youDrought(w, c); ok('drought strips the bushes', near.length > 0 && near.every(b => b.n === 0));
    for (let k = 0; k < 20 * 30; k++) W.step(w, 0.05); ok('and they stay bare for a while', near.every(b => b.n === 0));
    W.youRain(w, c); ok('rain fills them again', near.every(b => b.n === 3));
    const v = w.people[5], hp0 = v.life; v.hp = 0.2; v.e = 0.1; W.youGift(w, v, 'heal'); W.youGift(w, v, 'life');
    ok('blessings heal, feed and lengthen life', v.hp === 1 && v.e === 1 && v.life > hp0 + W.DAY * 2.9);
    const far = w.camps[0], ok1 = W.youDrag(w, v, far); const at = v.p.slice(); for (let k = 0; k < 10; k++) W.step(w, 0.05);
    ok('held people stay in your hand', ok1 && v.p.every((x, i) => Math.abs(x - at[i]) < 1e-9));
    for (let k = 0; k < 20 * 3; k++) W.step(w, 0.05); ok('and walk off again once let go', v.p.some((x, i) => Math.abs(x - at[i]) > 1e-6));
  }
  const pop = w.people.length, p0 = w.camps[1]; W.youSay(w, 3, p0); const hearers = W.youWarn(w, p0), called = W.youCall(w, p0);
  ok('a warning bolt lands near them, never on them', w.people.length >= pop - 0 && hearers >= 0 && called >= 0);
  for (let k = 0; k < 20 * 2400; k++) W.step(w, 0.05);      // settlers only leave a place that has become a village
  const tribes = Object.values(w.tribeSize || {}).filter(v => v >= 3).length;
  ok('grown children leave and found camps', tribes >= 4, `${tribes} camps`);
  const v = W.deserialize(W.serialize(w));
  ok('camps, ideas and tool skill are saved', JSON.stringify(v.need) === JSON.stringify(w.need) && v.people.every((m, i) => m.tribe === w.people[i].tribe && m.hits === w.people[i].hits));
}
{ // round 2: alpha prowler, rival camps, heroes, storm, comet, plague, alerts, undo
  const w = W.createWorld(13); for (let k = 0; k < 40; k++) W.step(w, 0.05);
  const still = (m, bias = {}) => { m.mind.w.fill(0); m.mind.wo.fill(0); m.mind.noise.fill(0); m.mind.w[B.ACTS.indexOf('walk') * B.NIN] = -3; for (const [a, v] of Object.entries(bias)) m.mind.w[B.ACTS.indexOf(a) * B.NIN] = v; m.asleep = false; };
  const spot = i => W.nearbyLand(w, w.camps[i], 0.1);
  { // the alpha
    const p = spot(0); ok('you can send an alpha, but only one', W.youSendAlpha(w, p) && !W.youSendAlpha(w, p));
    const al = w.hunters.find(h => h.alpha), m = w.people.find(o => W.dist(o.p, al.p) > 0.5);
    ok('the alpha is bigger and bolder', al.cap > 1 && al.e > 1.5 && al.bold === 1 && al.life > W.DAY * 5);
    W.youStrike(w, al.p); ok('one bolt does not kill the alpha', !al.dead && al.e < 1.5 && al.e > 0.5);
    for (const o of w.people) if (W.dist(o.p, al.p) < 0.4) W.youCarry(w, o, W.nearbyLand(w, w.camps[1], 0.2));
    const prey = w.people.find(o => W.dist(o.p, spot(0)) < 1.5 && !o.held); W.youCarry(w, prey, W.nearbyLand(w, al.p, 0.1)); still(prey); prey.hp = 1; prey.e = 1; prey.mind.g.n = 3;
    al.grudge = { id: prey.id, t: w.t }; al.e = 2;
    const d0 = W.dist(prey.p, al.p); for (let k = 0; k < 20 * 12 && w.byId.has(prey.id); k++) W.step(w, 0.05);
    ok('the alpha goes after whoever hurt it, even full', !w.byId.has(prey.id) || prey.hp < 1, `was ${d0.toFixed(2)} away, hp ${prey.hp.toFixed(2)}, kills ${al.kills}`);
    ok('and every kill is remembered', al.kills >= 1 ? al.sp > 1.15 && w.news.some(n => /alpha prowler took/.test(n.text)) : true);
    const v = W.deserialize(W.serialize(w)); ok('the alpha survives a save', v.hunters.some(h => h.alpha && h.cap === al.cap));
    w.hunters.length = 0;                                                  // the rest of this block is about people, not prowlers
  }
  { // two camps at a bare grove
    const P = spot(2), [a, b] = [w.people.find(o => o.tribe !== w.people[0].tribe), w.people[0]];
    ok('two different camps to fight with', a.tribe !== b.tribe);
    W.youCarry(w, a, P); const q = P.map((x, i) => x + a.h[i] * 0.015), l = Math.hypot(...q); W.youCarry(w, b, q.map(x => x / l));
    W.youDrought(w, P); for (const o of [a, b]) { still(o, { hit: 3 }); o.e = 0.3; o.hp = 1; }
    let low = 1; for (let k = 0; k < 20 * 14; k++) { W.step(w, 0.05); low = Math.min(low, a.hp, b.hp); if (k % 20 === 0) for (const o of [a, b]) { o.e = Math.min(o.e, 0.3); o.asleep = false; } }
    const f = w.feuds[[a.tribe, b.tribe].sort().join('|')];
    ok('hungry rivals at a bare grove brawl', !!f && f.n >= 3 && w.news.some(n => /⚔️/.test(n.text)), `${f ? f.n : 0} brawls`);
    ok('it hurts but never kills', w.byId.has(a.id) && w.byId.has(b.id) && low >= 0.2 && low < 0.95 && a.foe === b.id, `lowest hp ${low.toFixed(2)}`);
    const Q = spot(1); W.youCarry(w, a, Q); const q2 = Q.map((x, i) => x + a.h[i] * 0.015), l2 = Math.hypot(...q2); W.youCarry(w, b, q2.map(x => x / l2)); for (let i = 0; i < 3; i++) w.bushes.push({ p: Q.slice(), c: i, n: 3, t: 0, size: 1 }); W.youRain(w, Q);
    const t0 = w.t; for (const o of [a, b]) { still(o, { hit: 3 }); o.e = 0.3; } for (let k = 0; k < 20 * 6; k++) { for (const o of [a, b]) o.e = Math.min(o.e, 0.3); W.step(w, 0.05); }
    ok('with plenty of berries nobody fights', !(a.foeAt > t0 && a.foe === b.id) && !(b.foeAt > t0 && b.foe === a.id));
  }
  { // heroes
    const nurse = w.people.find(o => !o.held && o.tribe === w.people[3].tribe), pat = w.people.find(o => o !== nurse && o.tribe === nurse.tribe), P = spot(0);
    W.youCarry(w, nurse, P); const q = P.map((x, i) => x + nurse.h[i] * 0.012), l = Math.hypot(...q); W.youCarry(w, pat, q.map(x => x / l));
    still(nurse, { use: 3 }); nurse.skills.add('medicine'); nurse.mind.g.n = 20; nurse.e = 0.9; pat.hp = 0.2; pat.held = w.t + 60;
    for (let k = 0; k < 20 * 6; k++) W.step(w, 0.05);
    ok('saving a friend on the edge makes a hero', nurse.heroic >= 1 && pat.hp > 0.5 && w.news.some(n => n.kind === 'drama' && /nursed/.test(n.text)), `hp ${pat.hp.toFixed(2)}, heroic ${nurse.heroic}`);
    pat.held = 0;
  }
  { // storm, comet
    const P = spot(1), seen = new Set(); const near = w.people.filter(o => W.dist(o.p, P) < 0.3);
    W.youStorm(w, P); for (let k = 0; k < 20 * 12; k++) { W.step(w, 0.05); for (const f of w.fx) if (f.k === 'bolt') seen.add(f); }
    ok('a storm throws bolts, none on anyone', seen.size >= 6 && w.people.every(o => o.cause !== 'lightning'), `${seen.size} bolts`);
    const C = spot(0), vic = w.people.find(o => !o.held && W.dist(o.p, C) < 0.5), far = w.people.find(o => W.dist(o.p, C) > 0.6);
    W.youCarry(w, vic, C); vic.hp = 1; vic.mind.g.n = 12; const bush = w.bushes.filter(b => W.dist(b.p, C) < 0.04).length;
    W.youComet(w, C); for (let k = 0; k < 20; k++) W.step(w, 0.05); ok('a comet takes a moment to land', vic.hp > 0.99 && w.fx.some(f => f.k === 'comet'));
    for (let k = 0; k < 20 * 2; k++) W.step(w, 0.05);
    ok('then it hurts whoever is under it, and clears the bushes', (vic.hp < 0.2 || !w.byId.has(vic.id)) && w.bushes.every(b => W.dist(b.p, C) > 0.05) && w.news.some(n => /comet/.test(n.text)), `${bush} bushes were there`);
    const thinking = w.people.filter(o => W.dist(o.p, C) < 0.25 && o.spark > w.t); ok('and anyone nearby is struck with ideas', thinking.length > 0 || w.people.every(o => W.dist(o.p, C) > 0.25), `${thinking.length} sparked`);
  }
  { // plague, in a world of its own so nothing else is going on
    const x = W.createWorld(13); for (let k = 0; k < 20 * 60 * 3; k++) W.step(x, 0.05); x.hunters.length = 0;
    const P = x.camps[2], n0 = x.people.length;
    ok('a plague starts with a few', W.youPlague(x, P) === 3 && x.plague.ill === 3);
    const mid = W.deserialize(W.serialize(x)); ok('a plague in progress is saved', mid.plague && mid.people.filter(o => o.sick > mid.t).length === x.people.filter(o => o.sick > x.t).length);
    let peak = 0; for (let k = 0; k < 20 * 400; k++) { x.hunters.length = 0; W.step(x, 0.05); if (k % 40 === 0) peak = Math.max(peak, x.people.filter(o => o.sick > x.t).length); }
    ok('it spreads, then passes', peak >= 6 && !x.people.some(o => o.sick > x.t) && !x.plague, `peak ${peak} sick of ${n0}`);
    const say = x.news.find(n => /sickness has passed/.test(n.text)); ok('and ends with a word about it', !!say, say && say.text);
    ok('those who get better are immune', x.people.some(o => o.immune > x.t));
  }
  { // alerts and undo
    const m = w.people.find(o => !o.held && !o.asleep); m.fav = true; m.hp = 0.2; const n0 = w.news.length;
    for (let k = 0; k < 25; k++) W.step(w, 0.05);
    ok('a starred person in trouble is announced', w.news.slice(n0).some(n => n.kind === 'fav' && n.id === m.id), w.news.slice(-1)[0].text);
    const pop = w.people.length, firsts = Object.keys(w.firsts).length, news = w.news.length, d = W.youDrop(w, spot(1), 'super');
    ok('a drop can be taken back', d.undo && W.youUndoDrop(w, d.undo) === 1 && w.people.length === pop && w.byId.size === w.people.length && Object.keys(w.firsts).length === firsts && w.news.length === news && !w.evo.some(n => /super mote/.test(n.text)));
    const d3 = W.youDrop(w, spot(1), 'new'); ok('three strangers go back too', W.youUndoDrop(w, d3.undo) === 3 && w.people.length === pop);
  }
}
{ // round 3: they want to build, make and find things
  const w = W.createWorld(17), mkTribe = () => w.people[0].tribe; for (let k = 0; k < 40; k++) W.step(w, 0.05);
  ok('there is stone to fetch and strange things to find', w.rocks.length >= 100 && w.finds.length >= 20);
  const c = w.camps[0], who = w.people.find(m => W.dist(m.p, c) < 0.3), tribe = who.tribe;
  const mine = () => w.people.filter(m => m.tribe === tribe);
  const home = W.townOf(w, tribe); home.tier = 1;                       // a village, so the job needs both wood and stone
  w.works = w.works.filter(o => o.town !== home.id || o.done);          // nothing already on the go
  const o = W.youPlan(w, home.p); ok('you can start a camp on a project', o && !o.already && o.work.tribe === tribe && !o.work.done, o && o.work.kind);
  const work = o.work, dep0 = mine().reduce((a, m) => a + (m.built || 0), 0), need = work.need.wood + work.need.stone;
  let carried = 0, jobs = 0; for (let k = 0; k < 20 * 60 * 6 && !(work.done && !work.damaged); k++) { W.step(w, 0.05); if (k % 20 === 0) { carried += mine().filter(m => m.carry && (m.carry.wood || m.carry.stone)).length; jobs += mine().filter(m => m.job && w.t - m.job.t < 1.2).length; } }
  ok('they go and fetch wood and stone, and bring it back', work.have.wood > 0 && work.have.stone > 0 && carried > 0 && jobs > 0, `${work.have.wood}/${work.need.wood} wood, ${work.have.stone}/${work.need.stone} stone, ${jobs} job-moments`);
  ok('and the thing gets built, by several of them', work.built && mine().filter(m => m.built).length >= 2, `${mine().filter(m => m.built).length} builders`);
  { // every building can go up, on its own lot, one after another
    const town = W.townOf(w, tribe); town.tier = 3; W.driveStart(w, who); const kinds = new Set();
    for (let round = 0; round < 45; round++) {
      w.works.forEach(x => { x.damaged = false; });
      const r = W.youPlan(w, who.p); if (!r) break;
      const x = r.work, mat = x.need.wood ? 'wood' : 'stone'; x.have = { wood: x.need.wood, stone: x.need.stone }; x.have[mat]--;
      who.p = x.p.slice(); who.carry = { [mat]: true }; who.skills.delete('hut'); W.step(w, 0.05); who.p = x.p.slice(); W.driveAct(w, 'give'); W.step(w, 0.05);
      if (x.done) kinds.add(x.kind); else break;
    }
    W.driveStop(w);
    ok('a town can build every kind of thing', ['home', 'hall', 'farm', 'store', 'well', 'market', 'tower', 'wall', 'monument'].every(k => kinds.has(k)), [...kinds].join(', '));
    const lots = w.huts.filter(h => h.town === town.id);
    ok('houses stand on their own lots along the streets', lots.length > 4 && lots.every(h => W.dist(h.p, W.place(town.p, ...W.LOTS.home[h.lot])) < 1e-6) && new Set(lots.map(h => h.lot)).size === lots.length, `${lots.length} houses`);
    ok('fields are planted in rows', w.bushes.filter(b => b.garden).length >= 8);
    const hall = w.works.find(x => x.kind === 'hall' && x.done); W.rebuildSolids(w);
    const inside = W.place(hall.p, 0, 0.2), from = W.place(hall.p, 0, -1), end = W.stopAt(w, from, inside);
    ok('a building is solid', W.dist(end, inside) > 0.001, W.dist(end, inside).toFixed(4));
  }
  // a find: put one right in front of someone curious and they take it
  const alone = m => !w.people.some(o => o !== m && W.dist(o.p, m.p) < 0.04);      // or a neighbour grabs it first
  const pick = w.people.find(m => !m.asleep && m.e > 0.7 && alone(m)) || w.people.find(m => !m.asleep && m.e > 0.7), f = { p: pick.p.map((x, i) => x + pick.h[i] * 0.01), kind: 1 }; const l = Math.hypot(...f.p); f.p = f.p.map(x => x / l); w.finds.push(f);
  pick.mind.g.n = 8; pick.mind.w.fill(0); for (let i = 0; i < 4; i++) W.step(w, 0.05);
  ok('walking into a strange thing finds it', f.gone && pick.finds >= 1 && (pick.keep || []).includes(1), `${pick.finds || 0} finds`);
  const near = w.people.filter(m => m.finds).length; for (let k = 0; k < 20 * 60 * 8; k++) W.step(w, 0.05);
  ok('and over time they go looking for more', w.people.reduce((a, m) => a + (m.finds || 0), 0) >= 3, `${w.people.reduce((a, m) => a + (m.finds || 0), 0)} finds so far`);
}
{ // walls and statues are solid
  const w = W.createWorld(5); const c = w.camps[0], o = { kind: 'wall', p: c.slice(), tribe: 'T', hue: 100, need: { wood: 6, stone: 2 }, have: { wood: 6, stone: 2 }, by: [], done: true, t0: 0 };
  w.works.push(o); W.rebuildSolids(w);
  const posts = W.fencePosts(o), F = W.FENCE.wall, d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  ok('a wall has posts all round with four gates', posts.length > 15 && posts.length < F.n, `${posts.length} posts`);
  let blocked = 0, through = 0, tries = 0;
  for (let i = 0; i < 360; i++) {
    const a = i / 360 * 6.2832, e1 = W.fencePosts({ ...o, kind: 'wall' })[0].p; // any direction round the wall
    const ex = W.fencePosts(o); const dirTo = (r) => { const base = ex[0].p, v = [base[0] - c[0], base[1] - c[1], base[2] - c[2]], l = Math.hypot(...v), u = v.map(x => x / l); const w2 = [c[1] * u[2] - c[2] * u[1], c[2] * u[0] - c[0] * u[2], c[0] * u[1] - c[1] * u[0]]; const q = [c[0] + (u[0] * Math.cos(a) + w2[0] * Math.sin(a)) * r, c[1] + (u[1] * Math.cos(a) + w2[1] * Math.sin(a)) * r, c[2] + (u[2] * Math.cos(a) + w2[2] * Math.sin(a)) * r]; const n = Math.hypot(...q); return q.map(x => x / n); };
    const out = dirTo(F.r + 0.012), inn = dirTo(F.r - 0.012), end = W.stopAt(w, out, inn); tries++;
    if (d(end, c) > F.r) blocked++; else through++;
  }
  ok('people are stopped by the wall everywhere except the gate', blocked > tries * 0.6 && through > 0 && through < tries * 0.4, `${blocked} stopped, ${through} came through the gate`);
  const t = { kind: 'monument', p: c.slice(), tribe: 'T', need: { wood: 1, stone: 1 }, have: { wood: 1, stone: 1 }, by: [], done: true, t0: 0 }; w.works = [t]; w.huts = []; w.fires = []; w.bushes = []; w.rocks = []; W.rebuildSolids(w);
  const tg = (() => { const u = [c[1] * 0 - c[2] * 1, c[2] * 0 - c[0] * 0, c[0] * 1 - c[1] * 0], l = Math.hypot(...u); return u.map(x => x / l); })(), at = r => { const q = c.map((x, i) => x + tg[i] * r), l = Math.hypot(...q); return q.map(x => x / l); }; const near = W.stopAt(w, at(0.02), at(0.001)); ok('a statue is solid', d(near, c) >= 0.0055, d(near, c).toFixed(4));
}
{ // they see fences and gates, and feel tired in the dark: all as inputs
  const w = W.createWorld(5); for (let k = 0; k < 40; k++) W.step(w, 0.05); w.hunters.length = 0;
  const c = w.camps[0], o = { kind: 'wall', p: c.slice(), tribe: 'T', hue: 100, need: { wood: 6, stone: 2 }, have: { wood: 6, stone: 2 }, by: [], done: true, t0: 0 };
  w.works.push(o); W.rebuildSolids(w); const F = W.FENCE.wall, ps = W.fencePosts(o), post = ps[Math.floor(ps.length / 2)].p, u = post.map((x, j) => x - c[j]), l = Math.hypot(...u);
  const m = w.people[0], q = c.map((x, j) => x + u[j] / l * (F.r + 0.012)), n = Math.hypot(...q); m.p = q.map(x => x / n);
  const toC = c.map((x, j) => x - m.p[j]), kk = toC[0] * m.p[0] + toC[1] * m.p[1] + toC[2] * m.p[2], hh = toC.map((x, j) => x - kk * m.p[j]), hl = Math.hypot(...hh); m.h = hh.map(x => x / hl); m.asleep = false; W.step(w, 0.05);
  const x = m.mind.in, i0 = B.SENSES.indexOf('fence left'), g0 = B.SENSES.indexOf('gate left');
  ok('facing a wall, they see the fence ahead', x[i0 + 1] > 0.3, x[i0 + 1].toFixed(2));
  ok('and they see where the gate is', x[g0] + x[g0 + 1] + x[g0 + 2] > 0.3, [x[g0], x[g0 + 1], x[g0 + 2]].map(v => v.toFixed(2)).join(' '));
  ok('tired is a sense that is high in the dark and zero by day', (() => { let hi = 0, lo = 1; const sl = B.SENSES.indexOf('sleepy'); for (let k = 0; k < 150; k++) { w.t += 1; W.step(w, 0.05); const v = m.mind.in[sl]; hi = Math.max(hi, v); lo = Math.min(lo, v); } return hi > 0.8 && lo < 0.05; })());
}
{ // you can drive someone: walk them, use their hands, and hand them back
  const w = W.createWorld(3); for (let k = 0; k < 2400; k++) W.step(w, 0.05); w.hunters.length = 0;
  const run = n => { for (let k = 0; k < n; k++) W.step(w, 0.05); };
  const m = w.people.find(o => !o.wet); W.driveStart(w, m); m.e = 0.9;
  const p0 = m.p.slice(); w.drive.dir = m.h.slice(); w.drive.power = 1; run(30); w.drive.dir = null;
  ok('a driven mote walks where you push, and stays awake', W.dist(p0, m.p) > 0.02 && !m.asleep, W.dist(p0, m.p).toFixed(3));
  const p1 = m.p.slice(); run(20); ok('and stops when you let go', W.dist(p1, m.p) < 0.012);
  const near = f => w.bushes.filter(f).sort((a, b) => W.dist(a.p, m.p) - W.dist(b.p, m.p))[0];
  const go = t => { w.drive.to = t.p; for (let k = 0; k < 600 && w.drive.to; k++) W.step(w, 0.05); run(2); };
  const act = k => { W.driveAct(w, k); run(1); };
  go(near(b => b.tree)); act('wood'); ok('you can walk to a tree and pick up wood', !!m.carry?.wood, w.drive.can.map(c => c.k).join(' '));
  act('drop'); ok('and put it down', !m.carry);
  m.e = 0.4; const fruit = near(b => !b.tree && !b.sea && b.n > 0 && w.berry[b.c] > 0); go(fruit); fruit.n = Math.max(fruit.n, 2); run(1); const e0 = m.e;      // (the town may have eaten it on the way) act('eat'); ok('and eat what is in reach', m.e > e0, `${e0.toFixed(2)} -> ${m.e.toFixed(2)}`);
  ok('calling is always to hand', w.drive.can.some(c => c.k === 'call'));
  ok('a save does not keep you at the wheel', !W.deserialize(W.serialize(w)).drive);
  W.driveStop(w); run(20); ok('handed back, their own head takes over', !w.drive);
  W.driveStart(w, m); m.hp = 0; run(2); ok('driving ends if they die', !w.drive);
}
{ // towns: a tidy start, a slow climb, and room between people
  const w = W.createWorld(2), t0 = w.towns[0];
  ok('the first camps have a fire and roofs', w.towns.length === 3 && w.towns.every(t => W.count(w, t, 'hearth') === 1 && W.count(w, t, 'home') === 2));
  for (let k = 0; k < 2400; k++) W.step(w, 0.05);
  ok('nothing is built over water', [1, 2, 3, 4, 5].every(seed => { const v = W.createWorld(seed); return v.huts.every(h => W.plotFits(v, h.p, 'home')) && v.works.every(o => o.kind === 'wall' || W.plotFits(v, o.p, o.kind)); }) && w.works.every(o => o.kind === 'wall' || W.plotFits(w, o.p, o.kind)) && w.huts.every(h => W.plotFits(w, h.p, 'home')));
  ok('a young camp stays a camp, however many it has', w.towns.every(t => t.tier === 0) && W.nextStep(w, t0).missing.some(x => /days? of growing/.test(x)), W.nextStep(w, t0).missing.join(', '));
  t0.tierAt -= W.DAY * 5; for (let i = 0; i < 2; i++) if (W.count(w, t0, 'home') < 3) w.huts.push({ p: W.place(t0.p, ...W.LOTS.home[7 + i]), town: t0.id, lot: 7 + i, tribe: t0.tribe, hue: 1, t: 0 });
  for (let k = 0; k < 120; k++) W.step(w, 0.05);
  ok('and grows into a village once it has stood long enough', t0.tier === 1, `tier ${t0.tier}`);
  let dark = 0, n = 0; const p = w.towns[0].p; for (let k = 0; k < 300; k++) { const sun = [Math.cos(k / 300 * 6.2832), 0.25, Math.sin(k / 300 * 6.2832)]; n++; if (-W.lightAt(p, sun) * 6 + 0.2 > 0.5) dark++; }
  ok('nights are short', dark / n > 0.1 && dark / n < 0.24, `${Math.round(dark / n * 100)}% of a day`);
  const [a, b] = w.people; a.asleep = b.asleep = false; b.p = a.p.slice(); for (let k = 0; k < 20; k++) W.step(w, 0.05);
  ok('people do not stand inside one another', W.dist(a.p, b.p) > 0.006, W.dist(a.p, b.p).toFixed(4));
  const old = JSON.parse(W.serialize(w)); delete old.towns; old.huts.forEach(h => delete h.town); old.works = [{ kind: 'garden', p: old.towns, done: true }].filter(() => false);
  const m = W.deserialize(JSON.stringify(old));
  ok('a world from before towns is set out as towns', m.towns.length >= 2 && m.huts.every(h => h.town), m.towns.map(t => `${W.TIERS[t.tier]} ${W.count(m, t, 'home')}`).join(', '));
}
{ // two great cities side by side go to war
  let w = null, a, b;
  for (let i = 0; i < 24 && !w?.war; i++) {                               // find a dry road for the second city
    w = W.createWorld(2); [a, b] = w.towns; for (let k = 0; k < 100; k++) W.step(w, 0.05);
    const to = W.place(a.p, Math.cos(i / 24 * 6.2832) * 14, Math.sin(i / 24 * 6.2832) * 14);
    for (const m of w.people) if (m.tribe === b.tribe) { m.p = to.slice(); m.home = to.slice(); }
    b.p = to; a.tier = b.tier = 3; for (let k = 0; k < 20 * 260 && !w.war; k++) W.step(w, 0.05);
  }
  ok('two cities close together go to war', !!w.war && w.war.kind === 'war' && Object.keys(w.war.army).length >= 8 && W.atWar(w, a) === b);
  const war = w.war, v = W.deserialize(W.serialize(w));
  ok('a war is saved', v.war && Object.keys(v.war.army).length === Object.keys(war.army).length);
  for (let k = 0; k < 20 * 700 && w.war; k++) W.step(w, 0.05);
  ok('somebody falls, it ends, and peace follows', !w.war && w.peaceUntil > w.t && Object.values(war.lost).reduce((x, y) => x + y, 0) > 0 && w.news.some(n => /won the war|Nobody won/.test(n.text)), Object.values(war.lost).join(' and '));
  const before = w.peaceUntil; a.tier = b.tier = 3; for (let k = 0; k < 400; k++) W.step(w, 0.05);
  ok('and they do not start again at once', !w.war && w.peaceUntil === before);
}
{ // two big towns with claims that touch fight over the border, not a full war
  let w = null, a, b;
  for (let i = 0; i < 24 && !w?.war; i++) {
    w = W.createWorld(2); [a, b] = w.towns; for (let k = 0; k < 100; k++) W.step(w, 0.05);
    const to = W.place(a.p, Math.cos(i / 24 * 6.2832) * 14, Math.sin(i / 24 * 6.2832) * 14);
    for (const m of w.people) if (m.tribe === b.tribe) { m.p = to.slice(); m.home = to.slice(); }
    b.p = to; a.tier = b.tier = 2; for (let k = 0; k < 20 * 260 && !w.war; k++) W.step(w, 0.05);
  }
  ok('two big towns with touching claims fight over the border', !!w.war && w.war.kind === 'clash' && Object.keys(w.war.army).length >= 6, w.war ? Object.keys(w.war.army).length + ' fighters' : '');
  for (let k = 0; k < 20 * 400 && w.war; k++) W.step(w, 0.05);
  ok('a clash ends, nobody is sacked, and there is a truce', !w.war && a.tier === 2 && b.tier === 2 && Object.values(w.truce).some(t => t > w.t));
  ok('small places never fight', (() => { const v = W.createWorld(3); for (const t of v.towns) t.tier = 1; for (let k = 0; k < 20 * 300; k++) W.step(v, 0.05); return !v.war; })());
}
{ // people stay with what they are doing
  const w = W.createWorld(4); for (let k = 0; k < 400; k++) W.step(w, 0.05);
  w.hunters.length = 0;
  const m = w.people.find(o => o.age > W.DAY && !o.asleep && !o.onBoat);
  const color = w.berry.indexOf(Math.max(...w.berry));
  w.bushes.push({ p: m.p.slice(), c: color, n: 9, t: 0, size: 1, tree: false, sea: false, garden: false });
  m.e = 0.3; m.mind.q[color] = 0.6; m.asleep = false; m.carry = null; m.goal = null; const at = m.p.slice();
  let away = 0, full = -1;
  for (let k = 0; k < 20 * 14; k++) { w.hunters.length = 0; W.step(w, 0.05); if (full < 0) { away = Math.max(away, W.dist(m.p, at)); if (m.e >= 0.75) full = k; } }
  ok('hungry in front of food, they stay and eat until they are full', full >= 0 && away < 0.03, `full after ${full / 20}s, strayed ${away.toFixed(3)}`);
}
{ // seafaring: a coastal town builds a dock, a crew rows out, and the catch goes in the store
  const w = W.createWorld(1);
  for (let k = 0; k < 20 * 60 * 30; k++) W.step(w, 0.05);
  const docks = w.works.filter(o => o.kind === 'dock' && o.done);
  ok('coastal towns build docks', docks.length >= 1 && w.boats.length === docks.length, `${docks.length} docks`);
  ok('boats float on water, crews are aboard or ashore, never lost', w.boats.every(b => W.height(w.seed, b.p) < W.SEA) && w.people.every(m => !m.onBoat || (m.wet && w.boats.some(b => b.id === m.onBoat))));
  ok('crews bring food home', w.boats.reduce((a, b) => a + b.trips, 0) >= 1 && !!w.firsts.catch, w.boats.map(b => b.trips).join(','));
  const v = W.deserialize(W.serialize(w));
  ok('boats are saved and everybody lands', v.boats.length === w.boats.length && v.people.every(m => !m.onBoat && !m.boat && !(m.wet && !m.raft && W.isLand(v, m.p))) && v.boats.every(b => b.state === 'moored'));
}
{ // fast-forward takes steps of 0.1 s: the world must live the same way
  const w = W.createWorld(2); let bad = 0;
  for (let k = 0; k < 10 * 60 * 25; k++) { W.step(w, 0.1); if (k % 100 === 0) for (const m of w.people) if (!m.p.every(Number.isFinite) || !Number.isFinite(m.e) || (W.height(w.seed, m.p) < W.SEA - 0.02 && !m.raft && !m.boat && !m.onBoat && !B.has(m.mind.g, 'swim'))) bad++; }
  ok('long steps: nobody is lost or broken', bad === 0, `${bad} bad`);
  ok('long steps: the world still lives and grows', w.people.length >= 60 && w.people.length <= W.MAXP + 30 + W.DROP_ROOM && w.towns.length >= 3 && w.born > 100, `pop ${w.people.length}, towns ${w.towns.length}, born ${w.born}`);
  const v = W.deserialize(W.serialize(w)); ok('long steps: it still saves', v.people.length === w.people.length);
}
{ // wildlife is scenery: herds on land, shoals in the sea, the same everywhere for the same seed
  const D = await import('../draw.js'), a = D.makeWildlife(5), b = D.makeWildlife(5), w = W.createWorld(5);
  const proj = p => [400 + 900 * p[0], 300 - 900 * p[1], p[2]], none = () => false, day = () => 1;
  const seen = a.near(3, p => proj(p), 800, 600, 900, none, day), twin = b.near(3, p => proj(p), 800, 600, 900, none, day);
  ok('there is wildlife to see', seen.length > 10, `${seen.length} creatures`);
  ok('herds stand on land, fish swim in the sea', seen.every(o => o.k === 'flock' || (o.k === 'herd' ? W.height(w.seed, o.p) > 0.01 : W.height(w.seed, o.p) < -0.03)));
  ok('the same seed gives the same animals', twin.length === seen.length && twin.every((o, i) => o.p[0] === seen[i].p[0]));
  const walled = a.near(3, p => proj(p), 800, 600, 900, () => true, day);
  ok('herds keep out of towns', walled.every(o => o.k !== 'herd'));
}
console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
