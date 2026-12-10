// eggs, parasites, egg thieves, packs, homes and walls, soil, saves, preset worlds, challenges, super-motes
import * as S from '../sim.js'; import { presetWorld, PRESETS, CHALLENGES, challengeTick, challengeState } from '../presets.js'; import { roleOf } from '../eco.js';
let fails = 0; const ok = (n, c, x = '') => { console.log((c ? 'PASS ' : 'FAIL ') + n + ' ' + x); if (!c) fails++; };
const run = (w, mins) => { for (let i = 0; i < mins * 300; i++) { S.step(w, 0.2); if (i % 50 === 0) challengeTick(w); } };
const w = S.createWorld(182); w.noLog = true; w.maxPop = 450;
ok('a fresh dish has parasites and egg thieves', w.motes.some(m => m.para) && w.motes.some(m => m.brood), w.motes.filter(m => m.para).length + '/' + w.motes.filter(m => m.brood).length);
let maxEgg = 0; for (let k = 0; k < 20; k++) { run(w, 1); maxEgg = Math.max(maxEgg, w.eggs.length); }
const c = w.counters;
ok('eggs are laid and hatch', c.eggsLaid > 20 && c.hatched > 10, `laid ${c.eggsLaid} hatched ${c.hatched} eaten ${c.eggsEaten || 0} most waiting ${maxEgg}`);
ok('some eggs get eaten, most survive', (c.eggsEaten || 0) > 0 && (c.eggsEaten || 0) < c.eggsLaid * 0.6);
ok('parasites drink from hosts', (c.leeched || 0) > 20, Math.round(c.leeched || 0) + ' energy');
const walls = w.st.filter(v => v === 1).length, nests = w.st.filter(v => v === 3).length, homed = w.motes.filter(m => m.home).length;
ok('packs found homes and build', nests > 0, `nests ${nests} walls ${walls} creatures with a home ${homed}`);
const inside = w.motes.filter(m => w.st[S.cidx(m.x, m.y)] === 1).length; ok('nobody stuck inside walls', inside === 0, String(inside));
const roles = {}; for (const m of w.motes) roles[roleOf(m)] = (roles[roleOf(m)] || 0) + 1; console.log('roles at 20m', JSON.stringify(roles), 'pop', w.motes.length);
ok('soil varies', Math.max(...w.base) - Math.min(...w.base) > 0.6);
const s = S.serialize(w), w2 = S.deserialize(s);
ok('save and load keeps eggs, homes and soil', w2.eggs.length === w.eggs.length && w2.motes.filter(m => m.home).length === homed && Math.abs(w2.base[3000] - w.base[3000]) < 0.01, `${w2.eggs.length}/${w.eggs.length}, ${(s.length / 1024) | 0}KB`);
run(w2, 2); ok('a loaded dish keeps running', w2.motes.length > 0);
for (const [id] of PRESETS) { const p = presetWorld(id, 182); p.noLog = true; run(p, 10); ok('preset ' + id + ' lives 10 minutes', p.motes.length > 8, 'pop ' + p.motes.length + ' nests ' + p.st.filter(v => v === 3).length); }
for (const [id] of CHALLENGES) { let won = 0, lost = 0, have = []; for (const seed of [182, 7, 28, 124]) { const p = presetWorld(id, seed); p.noLog = true; run(p, 21); const st = challengeState(p); if (p.challenge.done === 'won') won++; else if (p.challenge.done === 'lost') lost++; have.push(st.have); } ok('challenge ' + id + ' ends with a verdict', won + lost === 4, `won ${won} lost ${lost} untouched, survivors ${have.join('/')}`); }
const sup = S.createWorld(7); const big = S.spawnDesign(sup, sup.rooms[4][0], sup.rooms[4][1], { brain: 'hunter', size: 1, super: { size: 2, speed: 1.5, energy: 3, bite: 2 }, name: 'Titan' }, 2);
ok('a super-mote beats the normal limits', big && big.r > 15 && big.cap > 600, big ? `radius ${big.r.toFixed(0)} energy ${big.cap.toFixed(0)}` : 'no room');
ok('super-motes survive a save', S.deserialize(S.serialize(sup)).motes.some(m => m.r > 15));
console.log(fails ? fails + ' FAILED' : 'ALL PASS');
