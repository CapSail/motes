// grow a candidate evolved world with no rescue, saving it at 45, 60, 75 and 90 sim-minutes: node scripts/grow-world.mjs <seed> <folder>
// starter/dish.json is seed 531 (a melting pot) at 75 minutes, starter/world2.json is seed 448 (restless country) at 75 minutes
import * as S from '../sim.js'; import { writeFileSync } from 'node:fs';
const [seed, out] = [process.argv[2] || '115', process.argv[3] || '.'];
const w = S.createWorld(+seed); w.maxPop = 500;
for (let min = 15; min <= 90; min += 15) {
  for (let i = 0; i < 4500; i++) S.step(w, 0.2);
  if (min < 45) continue;
  let nests = 0, walls = 0, farms = 0; for (let i = 0; i < w.st.length; i++) { const t = w.st[i]; if (t === 1) walls++; else if (t === 2) farms++; else if (t === 3) nests++; }
  const m = w.motes, big = Math.max(0, ...[...new Set(m.map(x => x.sp))].map(id => m.filter(x => x.sp === id).length));
  console.log(JSON.stringify({ seed: +seed, min, pop: m.length, kinds: new Set(m.map(x => x.sp)).size, towns: (w.towns || []).length, nests, walls, farms, struct: w.stCount, top: +(big / m.length).toFixed(2), hunt: m.filter(x => !x.para && !x.brood && x.diet > 0.62).length, para: m.filter(x => x.para).length, thief: m.filter(x => x.brood).length, groomed: w.counters.groomed || 0, gen: Math.max(...m.map(x => x.gen)) }));
  writeFileSync(`${out}/c${seed}_${min}.json`, S.serialize(w));
}
