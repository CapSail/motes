// Runs director mode with no browser, on many dishes, and reports what it filmed:
// that the one named is on screen, how stories end, how long the captions are and how often they repeat.
//   node scripts/director-test.mjs [minutes per dish] [seeds...]     add -v to print every caption
import * as S from '../sim.js';
import { makeDirector } from '../director.js';
import { SAY } from '../director-lines.js';
import { readFileSync } from 'node:fs';

const el = () => ({ style: {}, children: [el2(), el2()], set innerHTML(v) {}, offsetHeight: 84 });
const el2 = () => ({ style: {}, innerHTML: '', textContent: '' });
globalThis.document = { createElement: el, body: { appendChild() {} } };
globalThis.innerWidth = 375; globalThis.innerHeight = 812;
const grad = { addColorStop() {} };
const ctx = new Proxy({}, { get: (t, k) => (k === 'createRadialGradient' ? () => grad : k === 'measureText' ? s => ({ width: String(s).length * 7 }) : k in t ? t[k] : () => {}), set: (t, k, v) => { if (typeof v === 'number' && !Number.isFinite(v)) throw new Error('bad ' + String(k)); t[k] = v; return true; } });

const args = process.argv.slice(2), verbose = args.includes('-v'), nums = args.filter(a => a !== '-v');
const minutes = +(nums[0] || 6), seeds = nums.length > 1 ? nums.slice(1) : ['130', '1', '2', '3', '531w', '448w', 'cityw', 'lagoon', 'winter', 'kingdoms'];
const kinds = new Map(), lines = new Map(), ends = new Map(), problems = [];
let scenes = 0, frames = 0, seenFrames = 0, bFrames = 0, bSeen = 0, longest = '', total = 0, said = 0;
const strip = s => s.replace(/<[^>]+>/g, '');

for (const seed of seeds) {
  let w;
  const kept = { '531w': 'dish', '448w': 'world2', cityw: 'city' }[seed];
  if (kept) w = S.deserialize(readFileSync(new URL(`../starter/${kept}.json`, import.meta.url), 'utf8'));
  else if (/^\d+$/.test(seed)) w = S.freshCustoms(S.createWorld(+seed));
  else w = S.freshCustoms((await import('../presets.js')).presetWorld(seed));
  const cam = { x: 0, y: 0, z: 0.5 };
  const dir = makeDirector({ world: () => w, cam, S, isMonarch: () => false, onChange() {}, ghost: () => {} });
  dir.start();
  let acc = 0, scene = null, last = null, real = 0;
  const dt = 1 / 30;
  while (real < minutes * 60) {
    real += dt; acc += dt * dir.pace; while (acc >= 0.05) { S.step(w, 0.05); acc -= 0.05; }
    try { dir.tick(dt, false); dir.draw(ctx); } catch (e) { problems.push(`${seed} ${scene && scene.kind}: ${e.stack.split('\n').slice(0, 3).join(' | ')}`); break; }
    const s = dir.scene; if (!s) continue;
    if (s !== scene) { scene = s; scenes++; s.age = 0; kinds.set(s.kind, (kinds.get(s.kind) || 0) + 1); }
    s.age += dt;
    if (dir.caption && dir.caption !== last) {
      last = dir.caption; said++;
      const text = strip(last.line), title = strip(last.title);
      if (/\{|undefined|NaN|\[object|null/.test(text + title) || !text.trim()) problems.push(`${seed} ${last.key}: "${title}" "${text}"`);
      if (text.length > longest.length) longest = text; total += text.length;
      const shape = last.key + '|' + title; lines.set(shape, (lines.get(shape) || 0) + 1);
      if (verbose) console.log(`${seed} ${real.toFixed(0).padStart(4)}s [${last.key}] ${title}: ${text}`);
      if (s.done) ends.set(last.key, (ends.get(last.key) || 0) + 1);
    }
    // once the camera has arrived, is the one being talked about actually on screen, above the caption?
    if (s.age > 1.4 && !s.wide) {
      const on = o => { const x = 187.5 + (o.x - cam.x) * cam.z, y = 406 + (o.y - cam.y) * cam.z; return x > 0 && x < 375 && y > 95 && y < 812 - 180; };
      frames++; if (on(s.a)) seenFrames++;
      if (s.b && Math.hypot(s.a.x - s.b.x, s.a.y - s.b.y) < 300) { bFrames++; if (on(s.b)) bSeen++; }
    }
  }
  dir.stop();
}
const sorted = m => [...m].sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v).join(', ');
console.log(`dishes ${seeds.length}, ${minutes} min each: ${scenes} scenes (${(seeds.length * minutes * 60 / Math.max(1, scenes)).toFixed(1)} s each), ${said} captions`);
console.log('kinds filmed:', kinds.size, '-', sorted(kinds));
console.log('endings and turns:', sorted(ends));
console.log(`on screen after arrival: subject ${(100 * seenFrames / Math.max(1, frames)).toFixed(1)}%, second one ${(100 * bSeen / Math.max(1, bFrames)).toFixed(1)}%`);
console.log(`captions: average ${(total / Math.max(1, said)).toFixed(0)} letters, longest ${longest.length}: ${longest}`);
console.log('written lines:', Object.values(SAY).reduce((n, [, l]) => n + l.length, 0), 'for', Object.keys(SAY).length, 'moments');
console.log(problems.length ? 'PROBLEMS:\n' + [...new Set(problems)].slice(0, 25).join('\n') : 'no problems');
