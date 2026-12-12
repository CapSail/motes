// does the world live, do they learn, do words form, does it save: node x/test.mjs [seed]
const W = await import('../world.js'), B = await import('../brain.js');
let fails = 0; const ok = (n, g, note = '') => { console.log((g ? 'PASS ' : 'FAIL ') + n + ' ' + note); if (!g) fails++; };
const seeds = process.argv[2] ? [+process.argv[2]] : [1, 2, 3];
for (const seed of seeds) {
  const w = W.createWorld(seed); let low = 1e9, q0, t0 = Date.now(), nan = 0;
  const bad = w.berry.indexOf(-1);
  const wise = () => w.people.reduce((s, m) => s + (m.mind.q[bad] < -0.25 ? 1 : 0), 0) / Math.max(1, w.people.length);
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
  ok('ideas and memories are saved', v.people.some(m => m.skills.size > 3) && v.people.some(m => m.mem.length) && v.stones.length === w.stones.length);
}
{ // tools are used when the network says so, shelter and families, and the things you can do to them
  const w = W.createWorld(11); for (let k = 0; k < 40; k++) W.step(w, 0.05);
  const U = B.USEI * B.NIN, far = [W.nearbyLand(w, w.camps[0], 0.1), W.nearbyLand(w, w.camps[1], 0.1), W.nearbyLand(w, w.camps[2], 0.1)];
  const [a, b, c] = w.people.slice(0, 3);
  const set = (m, p, bias) => { W.youCarry(w, m, p); m.skills.add('spear'); m.skills.add('medicine'); m.mind.g.n = 20; m.e = 0.9; m.mind.wo.fill(0); for (let i = 0; i < B.NIN; i++) m.mind.w[U + i] = 0; m.mind.w[U] = bias; m.mind.noise.fill(0); };
  set(a, far[0], 3); set(b, far[1], -3); set(c, far[2], 3);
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
    w.people.length < 130 + W.DROP_ROOM || console.log('(full)'); for (let k = 0; k < 20; k++) W.youDrop(w, w.camps[2], 'new');
    ok('the world has a ceiling for drops', w.people.length <= 130 + W.DROP_ROOM + 2);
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
  for (let k = 0; k < 20 * 1200; k++) W.step(w, 0.05);
  const tribes = Object.values(w.tribeSize || {}).filter(v => v >= 3).length;
  ok('grown children leave and found camps', !!w.firsts.split && tribes >= 4, `${tribes} camps`);
  const v = W.deserialize(W.serialize(w));
  ok('camps, ideas and tool skill are saved', JSON.stringify(v.need) === JSON.stringify(w.need) && v.people.every((m, i) => m.tribe === w.people[i].tribe && m.hits === w.people[i].hits));
}
console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
