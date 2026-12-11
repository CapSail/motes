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
console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
