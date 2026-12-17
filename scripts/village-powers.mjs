import assert from 'node:assert/strict';
import * as W from '../world.js';

for (const seed of [17, 42]) {
  let w = W.createWorld(seed);
  const village = W.dialects(w)[0];
  const others = w.people.filter(m => !village.members.includes(m.id));
  const before = others.map(m => [...m.skills]);
  assert.ok(W.villagePower(w, village.key, 'advanced').changed);
  assert.deepEqual(others.map(m => [...m.skills]), before);
  assert.ok(W.villagePower(w, village.key, 'advanced').error);
  const elder = w.byId.get(village.key);
  elder.sick = w.t + 21;
  elder.hp = 0.1;
  elder.e = 0.2;
  W.villagePower(w, village.key, 'restore');
  assert.equal(elder.sick, 0);
  assert.equal(elder.hp, 1);
  assert.equal(elder.e, 1);
  assert.ok(W.villagePower(w, village.key, 'pump').p);
  W.villagePower(w, village.key, 'pump');
  assert.equal(w.works.length, 1);
  w = W.deserialize(W.serialize(w));
  assert.ok(w.byId.get(village.key).skills.has('medicine'));
  const pump = w.works[0];
  for (let i = 0; i < 9000 && !pump.done; i++) W.step(w, 0.05);
  assert.ok(pump.done);
  assert.deepEqual(pump.have, { wood: 3, stone: 2 });
  w = W.deserialize(W.serialize(w));
  assert.equal(w.pumps.length, 1);
  const p = w.pumps[0].p;
  w.stones = []; for (const m of w.people) m.skills.delete('stones'); // Isolate irrigation from the standing stone bonus.
  const crop = { p, c: 0, t: 0, n: 2 };
  const sea = { ...crop, sea: true };
  w.bushes.push(crop, sea);
  W.youDrought(w, p);
  assert.equal(crop.n, 2);
  assert.equal(sea.n, 0);
  W.step(w, 0.05);
  assert.equal(crop.t, 0.1);
  assert.equal(sea.t, 0);
  w.pumps[0].damaged = true;
  W.rebuildSolids(w);
  W.youDrought(w, p);
  assert.equal(crop.n, 0);
  console.log('Village powers passed for seed', seed, 'with', pump.by.length, 'builders');
}
