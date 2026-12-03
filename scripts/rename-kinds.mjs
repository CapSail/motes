// give every kind in a saved dish a human title (and fix up the diary to match): node scripts/rename-kinds.mjs starter/dish.json
import * as S from '../sim.js'; import { readFileSync, writeFileSync } from 'node:fs';
const file = process.argv[2], w = S.deserialize(readFileSync(file, 'utf8')); S.seedRng(4242);
const old = [...w.species.values()].map(s => [s, s.name]);
for (const [s] of old) s.name = S.kindName(s.rep, w);
let out = S.serialize(w);
for (const [s, was] of old.sort((a, b) => b[1].length - a[1].length)) out = out.split(was).join(s.name);
writeFileSync(file, out);
console.log(file, old.length, 'kinds retitled, e.g.', old.slice(0, 6).map(([s, was]) => was + ' -> ' + s.name).join('; '));
