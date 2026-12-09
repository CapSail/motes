import assert from 'node:assert/strict';
import * as S from '../sim.js';
import { presetWorld } from '../presets.js';
import { ALGAE, setWater, wetAt } from '../water.js';

const w = S.createWorld(3);
w.motes.length = 0;
w.food.length = 0;
for (let y = -80; y <= 80; y += S.CELL)
  for (let x = -80; x <= 80; x += S.CELL) setWater(w, S.cidx(x, y), true);
assert.equal(S.spawnFood(w, 0, 0, 0, 18), null);
assert.equal(S.spawnFood(w, 130, 0, ALGAE, 18), null);
for (let i = 0; i < 120; i++) S.step(w, 0.05);
assert.ok(w.food.some(f => f.k === ALGAE));
assert.ok(w.food.filter(f => f.k === 0 && !f.dead && wetAt(w, f.x, f.y)).every(f => (f.soak || 0) < 2));   // water flows: a plant just flooded takes a moment to drown
const loaded = S.deserialize(S.serialize(w));
assert.equal(loaded.nWater, w.nWater);
assert.equal(loaded.food.filter(f => f.k === ALGAE).length, w.food.filter(f => f.k === ALGAE).length);
for (let i = 0; i < loaded.water.length; i++) setWater(loaded, i, false);
S.step(loaded, 0.05);
assert.ok(loaded.food.every(f => f.k !== ALGAE));

for (const seed of (process.argv.length > 2 ? process.argv.slice(2).map(Number) : [1, 3, 7])) {
  const lagoon = presetWorld('lagoon', seed);
  const swimmers = lagoon.motes.filter(m => m.gills >= 0.55);
  assert.ok(swimmers.length >= 20);
  const restored = S.deserialize(S.serialize(lagoon));
  assert.ok(Math.abs(restored.motes.find(m => m.id === swimmers[0].id).gills - swimmers[0].gills) < 0.005);
  for (let i = 0; i < 18000; i++) S.step(lagoon, 0.2);
  const aquatic = lagoon.motes.filter(m => m.wet && m.gills >= 0.55);
  console.log({ seed, population: lagoon.motes.length, aquatic: aquatic.length, algae: lagoon.food.filter(f => f.k === ALGAE).length });
  assert.ok(aquatic.some(m => m.gen > 0), 'aquatic descendants survive');
}
