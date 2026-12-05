// grow a candidate big-city world with no rescue, in a dish with the ambition custom turned all the way up. Saves the
// moments where a huge city is standing: node scripts/grow-city.mjs <seed|best> <folder> [minutes]
// starter/city.json is seed 256 at 72 sim-minutes
import * as S from '../sim.js'; import { writeFileSync } from 'node:fs';
const [seed, out, mins] = [process.argv[2] || 'best', process.argv[3] || '.', +process.argv[4] || 90];
const w = S.freshCustoms(S.createWorld(seed === 'best' ? S.BEST_SEED : +seed)); w.maxPop = 450; S.setCustoms(w, { dream: 1 });
let best = 0;
for (let k = 1; k <= mins * 600; k++) {
  S.step(w, 0.1);
  if (k % 300 || k < 12000) continue;                        // look twice a minute, from minute twenty
  const c = (w.towns || []).filter(t => t.city).sort((a, b) => b.pop - a.pop)[0];
  const sick = w.motes.filter(m => m.sick > 0).length / w.motes.length;
  if (!c || c.pop < 70 || c.pop > 130 || c.r < 190 || sick > 0.04 || w.motes.length > 390 || w.light < 0.6) continue;      // a big healthy city by daylight, not a crush
  const score = c.pop + (c.jobs ? c.jobs.size * 6 : 0) + k / 600 * 1.2;                                                   // later is better: more evolved
  const info = { seed, min: k / 600, pop: w.motes.length, city: c.city.name, cityPop: c.pop, r: c.r, tribes: c.jobs ? c.jobs.size : 0, sick: Math.round(sick * 100), kinds: new Set(w.motes.map(m => m.sp)).size, score: Math.round(score) };
  console.log(JSON.stringify(info));
  if (score > best) { best = score; writeFileSync(`${out}/city_${seed}.json`, S.serialize(w)); writeFileSync(`${out}/city_${seed}.info`, JSON.stringify(info)); }
}
console.log('done', seed);
