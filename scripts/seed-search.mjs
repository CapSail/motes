// Which founding seed makes the best day-1 dish? node scripts/seed-search.mjs <from> <to>
import * as S from '../sim.js'; import { roleOf } from '../eco.js';
const [a, b] = [+process.argv[2] || 1, +process.argv[3] || 20];
for (let seed = a; seed <= b; seed++) {
  const w = S.createWorld(seed); w.noLog = true; w.maxPop = 450;
  const styles0 = new Set(w.motes.map(m => m.style)).size;
  const snap = [];
  for (let min = 1; min <= 60; min++) {
    for (let i = 0; i < 60 / 0.2; i++) S.step(w, 0.2);
    if ([5, 10, 20, 30, 45, 60].includes(min)) {
      const ms = w.motes, n = ms.length, k = r => ms.filter(x => roleOf(x) === r).length;
      snap.push({ n, sp: new Set(ms.map(x => x.sp)).size, H: k('Grill Master'), A: k('Hostile CEO'), P: k('Freeloader'), E: k('Porch Pirate'), O: k('Buffet Regular'), tiles: new Set(ms.map(x => Math.floor(x.x / 100) + ',' + Math.floor(x.y / 100))).size, styles: new Set(ms.map(m => m.style)).size });
    }
    if (!w.motes.length && !w.eggs.length) { snap.push({ n: 0 }); break; }
  }
  const last = snap[snap.length - 1];
  const alive = snap.length === 6 && last.n >= 60;
  const sc = !alive ? 0 : snap.reduce((t, s) => t + Math.min(7, s.sp) * 3 + Math.min(20, s.H + s.A) * 1.2 + (s.H + s.A ? 8 : 0) + (s.A ? 4 : 0) + (s.P ? 6 : 0) + Math.min(10, s.P) * 0.8 + (s.E ? 3 : 0) + Math.min(12, s.O) * 0.5 + s.styles * 2 + Math.min(80, s.tiles) * 0.15 - (s.n < 70 ? 10 : 0), styles0 * 2);
  console.log(JSON.stringify({ seed, alive, score: +sc.toFixed(1), snap: snap.map(s => `${s.n}/${s.sp}sp H${s.H} A${s.A} P${s.P} E${s.E} O${s.O}`) }));
}
