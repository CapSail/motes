// how hard are the challenges when nobody touches them? node scripts/challenge-test.mjs id seed...   (env WAVE adds hunters to every wave)
import * as S from '../sim.js'; import { presetWorld, challengeTick, challengeState } from '../presets.js';
const id = process.argv[2];
for (const seed of process.argv.slice(3).map(Number)) {
  const w = presetWorld(id, seed); w.noLog = true; w.maxPop = 450;
  if (process.env.WAVE) for (const v of w.challenge.waves || []) v[2] += +process.env.WAVE;
  for (let i = 0; i < 80000 && !w.challenge.done; i++) { S.step(w, 0.05); challengeTick(w); }   // the app's own step
  console.log(seed, w.challenge.done, challengeState(w).have);
}
