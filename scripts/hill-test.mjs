import assert from 'node:assert/strict';
import { advanceBodies, flowWater } from '../hill-physics.js';
import { WIDTH, createHill, stepHill, index, loadHill, saveHill, changeMark, moveNursery } from '../hill.js';

const width = 7, height = 7;
const world = { open: new Uint8Array(width * height), damp: new Float32Array(width * height), water: new Float32Array(width * height), rain: 0, ants: [] };
world.open.set([1, 1, 1], 8);
for (const i of [17, 24, 31]) world.open[i] = 1;
const body = (id, cargo) => ({ id, i: 10, x: 1.5, y: 1.5, vx: 0, vy: 0, radius: .14, mass: 1, legPower: .6, cargo });
const bare = body(1, 0), loaded = body(2, 2);
world.ants = [bare]; advanceBodies(world, .2, width, height);
world.ants = [loaded]; advanceBodies(world, .2, width, height);
assert.ok(bare.x > loaded.x, 'cargo slows workers');
bare.i = 15; world.ants = [bare];
for (let i = 0; i < 20; i++) advanceBodies(world, .1, width, height);
assert.ok(bare.y <= 2 - bare.radius + 1e-6, 'closed soil blocks the worker body');
world.water[10] = 1;
for (let i = 0; i < 10; i++) flowWater(world, .1, width, 1);
assert.ok(world.water[24] + world.water[31] > .2, 'gravity carries water through connected cells');
assert.ok(world.water.reduce((a, b) => a + b, 0) <= 1, 'absorption does not create water');

for (const seed of [1, 4, 7]) {
  let hill = createHill(seed);
  const dig = index(14, 17);
  assert.equal(changeMark(hill, dig, 'dig'), 'Excavation marked');
  assert.equal(moveNursery(hill, index(14, 9)), true);
  let pooled = false, moved = false;
  for (let i = 0; i < 4800; i++) {
    stepHill(hill);
    if (hill.water.some((n, j) => j > WIDTH * 7 && n > .3)) pooled = true;
    moved ||= hill.nursery !== index(14, 9);
    if (i % 40 === 0) for (const a of hill.ants) assert.equal(hill.open[index(Math.floor(a.x), Math.floor(a.y))], 1);
    if (i === 1500) {
      const restored = loadHill(saveHill(hill));
      assert.deepEqual(restored.ants.map(a => a.genome), hill.ants.map(a => a.genome));
      assert.equal(restored.rng, hill.rng);
      hill = restored;
    }
  }
  assert.ok(hill.maxGen >= 5 && hill.totalHatched > 30 && !hill.defeated);
  assert.ok(hill.ants.some(a => a.genome.c.length !== 16), 'neural topology is able to change');
  assert.ok(pooled && moved && hill.open[dig]);
  console.log('Seed', seed, Math.floor(hill.time), 'sim seconds,', hill.ants.length, 'workers, generation', hill.maxGen + 1);
}
console.log('Ant hill physics, inheritance, work orders and save tests passed.');
