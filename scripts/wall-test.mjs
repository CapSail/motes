// nothing is seen, smelled, bitten or walked through across a wall, including a single diagonal line of stone
import * as S from '../sim.js';
let fails = 0; const ok = (name, c, extra = '') => { console.log((c ? 'PASS ' : 'FAIL ') + name + ' ' + extra); if (!c) fails++; };
const proto = (w, want) => S.cloneMote(w, S.createWorld(3).motes.find(want));
const bare = () => { const w = S.createWorld(3); w.events = false; w.noLog = true; w.fert = 0; w.motes.length = 0; w.food.length = 0; for (let i = 0; i < w.st.length; i++) if (w.st[i] !== 255) w.st[i] = 0; return w; };
const gx = x => Math.floor((x + S.R) / S.CELL), mid = c => (c + 0.5) * S.CELL - S.R;
const put = (w, cx, cy) => { if (cx >= 0 && cy >= 0 && cx < S.GN && cy < S.GN && w.st[cy * S.GN + cx] !== 255) { w.st[cy * S.GN + cx] = 1; w.hp[cy * S.GN + cx] = 255; } };
// wall lines through the middle cell: straight, and both diagonals (stones touching only at the corners)
const LINES = [['straight', 1, 0, 0, 1], ['rising diagonal', 1, 1, 1, -1], ['falling diagonal', 1, -1, 1, 1]];
const c = gx(0);
for (const [name, nx, ny, ax, ay] of LINES) {
  // sight: food and a creature placed at many spots on the far side, near and far
  let seen = 0, tried = 0, control = 0;
  const J = S.CELL * Math.SQRT1_2;                            // on a diagonal, this far along is the joint where two stones touch
  for (const near of [14, 20, 28, 55]) for (const [slide, far] of [...Array.from({ length: 17 }, (_, i) => [-30 + i * 3.7, (-30 + i * 3.7) * 0.6]), [J, J], [-J, -J], [3 * J, 3 * J], [J + 1, J - 1]]) {
    for (const walls of [false, true]) {
      const w = bare(); const L = Math.hypot(nx, ny), ux = nx / L, uy = ny / L, px = -uy, py = ux;
      const x0 = mid(c) - ux * near + px * slide, y0 = mid(c) - uy * near + py * slide, x1 = mid(c) + ux * near + px * far, y1 = mid(c) + uy * near + py * far;
      if (walls) for (let k = -30; k <= 30; k++) put(w, c + ax * k, c + ay * k);
      if (walls && [[x0, y0], [x1, y1]].some(([x, y]) => w.st[S.cidx(x, y)] === 1)) continue;
      w.walls = walls ? 61 : 0;
      const m = proto(w, m => m.diet < 0.2), o = proto(w, m => m.diet < 0.2); w.motes.length = 0; w.motes.push(m, o);
      m.x = x0; m.y = y0; o.x = x1; o.y = y1; m.h = Math.atan2(y1 - y0, x1 - x0); m.e = m.cap * 0.3; m.senseR = 200; m.maxSp = 0; o.maxSp = 0; o.sp = m.sp + 1000;
      w.food.push({ x: x1, y: y1, k: 0, e: 18, dead: false, age: 0 });
      for (let i = 0; i < 2; i++) S.step(w, 0.001);
      const sees = m.inp[S.IN.PLANT_F] !== 0 || m.inp[S.IN.PLANT_S] !== 0 || m.inp[S.IN.MOTE_P] !== 0;
      if (walls) { tried++; if (sees) seen++; } else if (sees) control++;
    }
  }
  ok(`${name} wall: nothing sensed through it`, seen === 0 && control > 0, `${seen} leaks in ${tried} placements`);
  // smell: a strong scent on the far side is not felt
  {
    const w = bare(); for (let k = -30; k <= 30; k++) put(w, c + ax * k, c + ay * k); w.walls = 61;
    const L = Math.hypot(nx, ny), m = proto(w, () => true); w.motes.push(m); m.x = mid(c) - nx / L * 15; m.y = mid(c) - ny / L * 15; m.h = Math.atan2(ny, nx); m.maxSp = 0;
    for (let y = 0; y < S.GN; y++) for (let x = 0; x < S.GN; x++) if ((x - c) * nx + (y - c) * ny > 0) w.chem[1][y * S.GN + x] = 3;
    S.step(w, 0.001); S.step(w, 0.001);
    const v = [S.IN.CH_B, S.IN.GA_F + 2, S.IN.GA_S + 2].map(i => Math.abs(m.inp[i]));
    ok(`${name} wall: no scent felt across it`, Math.max(...v) < 0.01, v.map(x => x.toFixed(2)).join(' '));
  }
  // bodies: creatures of every size charging it from many angles stay on their own side
  let crossed = 0, runs = 0;
  for (const dt of [0.05, 0.2, 0.5]) for (const size of [0, 0.4, 1]) for (let a = -1.2; a <= 1.2; a += 0.2) for (const off of [0, 3.5, 7, S.CELL * Math.SQRT1_2, 10.5]) {
    const w = bare(); for (let k = -30; k <= 30; k++) put(w, c + ax * k, c + ay * k); w.walls = 61;
    const L = Math.hypot(nx, ny), ux = nx / L, uy = ny / L, m = proto(w, () => true); w.motes.push(m);
    m.g.b[S.B.SIZE] = size; S.derive(m); m.x = mid(c) - ux * 24 - uy * off; m.y = mid(c) - uy * 24 + ux * off; if (w.st[S.cidx(m.x, m.y)] === 1) continue;
    m.h = Math.atan2(uy, ux) + a; m.maxSp = 70; runs++;
    for (let t = 0; t < 4; t += dt) { m.e = m.cap; m.v = 70; m.h = Math.atan2(uy, ux) + a; S.step(w, dt); if (m.dead) break; const side = (m.x - mid(c)) * ux + (m.y - mid(c)) * uy; if (Math.abs((m.x - mid(c)) * ax + (m.y - mid(c)) * ay) > 26 * S.CELL * Math.hypot(ax, ay) * Math.hypot(ax, ay)) break; if (side > 3) { crossed++; break; } }
  }
  ok(`${name} wall: nobody squeezes through`, crossed === 0, `${crossed} of ${runs} charges got across`);
}
console.log(fails ? fails + ' FAILED' : 'ALL PASS');
