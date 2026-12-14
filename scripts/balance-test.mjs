import assert from 'node:assert/strict';
import * as W from '../world.js';
import { ACTS, NIN } from '../brain.js';

function group(action) {
  const w = W.createWorld(17);
  w.people = w.people.slice(0, 3);
  w.hunters = [];
  const [helper, neighbor, target] = w.people;
  for (const m of w.people) {
    m.p = helper.p.slice();
    m.hp = m.e = 1;
    m.held = w.t + 1;
  }
  const offset = helper.p.map((v, i) => v + helper.h[i] * 0.019);
  target.p = offset.map(v => v / Math.hypot(...offset));
  helper.held = 0;
  helper.asleep = false;
  helper.actT = w.t - 10;
  helper.mind.w.fill(0);
  helper.mind.wo.fill(0);
  helper.mind.noise.fill(0);
  helper.mind.w[ACTS.indexOf('walk') * NIN] = -3;
  helper.mind.w[ACTS.indexOf(action) * NIN] = 3;
  return { w, helper, neighbor, target };
}

{
  const { w, helper, neighbor, target } = group('share');
  target.e = 0.1;
  W.step(w, 0.05);
  assert.equal(helper.act, 'share');
  assert.equal(neighbor.e, 1);
  assert.equal(target.e, 0.22);
}
{
  const { w, helper, target } = group('use');
  helper.skills.add('medicine');
  target.hp = 0.2;
  target.sick = w.t + 30;
  W.step(w, 0.05);
  assert.equal(target.sick, 0);
  assert.ok(target.hp > 0.5);
}
{
  const w = W.createWorld(42);
  W.youStorm(w, w.camps[0]);
  W.youDrought(w, w.camps[1]);
  W.youFeed(w, w.camps[0]);
  W.youComet(w, w.camps[2]);
  w.bushes[0].t = 8;
  w.rocks[0].t = 25;
  const copy = W.deserialize(W.serialize(w));
  for (const key of ['wet', 'dry', 'storm', 'pending', 'drops']) assert.deepEqual(copy[key], w[key]);
  assert.equal(copy.bushes[0].t, 8);
  assert.equal(copy.rocks[0].t, 25);
}
for (const dt of [0.05, 0.1]) {
  const w = W.createWorld(17);
  w.t = 0.25;
  w.rocks[0].n = 0;
  w.rocks[0].t = 0;
  for (let i = 0; i < 10/dt; i++) W.step(w, dt);
  assert.equal(w.rocks[0].t, 10);
}
console.log('Sharing, medicine, power persistence and catch-up timing passed.');
