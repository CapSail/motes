// food should lie in meadows across the dish, never in heaps: node scripts/food-spread.mjs
import * as S from '../sim.js'; import { presetWorld } from '../presets.js';
let fails = 0; const ok = (n, c, x = '') => { console.log((c ? 'PASS ' : 'FAIL ') + n + ' ' + x); if (!c) fails++; };
for (const id of ['dish', 'garden', 'maze', 'swarm']) {
  const w = id === 'dish' ? S.createWorld(S.BEST_SEED) : presetWorld(id); w.noLog = true; w.maxPop = 450;
  let worst = 0, top = 0, most = 0, n = 0;
  for (let i = 1; i <= 30 * 300; i++) {
    S.step(w, 0.2); if (i % 600) continue;
    const tile = new Map(), bin = new Map();
    for (const f of w.food) { const t = S.cidx(f.x, f.y); tile.set(t, (tile.get(t) || 0) + 1); const k = Math.floor(f.x / 70) + ',' + Math.floor(f.y / 70); bin.set(k, (bin.get(k) || 0) + 1); }
    worst = Math.max(worst, ...tile.values()); const v = [...bin.values()].sort((a, b) => b - a); top += v.slice(0, 31).reduce((a, b) => a + b, 0) / (w.food.length || 1); n++; most = Math.max(most, w.food.length);
  }
  ok(id + ': no heaps', worst <= 16, 'most on one square ' + worst);
  ok(id + ': spread out', top / n < 0.55, 'a tenth of the dish holds ' + Math.round(100 * top / n) + '% of the food');
  ok(id + ': never swamped', most < 1300, 'most food at once ' + most);
}
const w = S.createWorld(5); const d = JSON.parse(S.serialize(w)); d.food = []; for (let i = 0; i < 900; i++) d.food.push([40 + (i % 5), 40 + (i % 7), 0, 18]);
const h = S.deserialize(JSON.stringify(d)); ok('an old saved heap is thinned on load', h.food.length < 40, h.food.length + ' left of 900');
console.log(fails ? fails + ' FAILED' : 'ALL PASS');
