// The living skin on damp walls: where it grows, thickens and withers.
import { plug } from './hooks.js';
import { R, CELL, GN, rand } from './sim.js';
import { SOIL, GX0, GY0, COLS, ROWS, GROUND_ROW } from './hill.js';

const N = 10000;

// ---------- growth on the walls ----------
// Damp earth that faces open air grows a living skin. It thickens while the ground stays moist and withers when it dries.
export function initGrowth(w, full) {
  w.grow = new Float32Array(N); w.tGrow = 0; w.growRev = (w.growRev || 0) + 1;
  if (full) for (let i = 0; i < N; i++) if (faces(w, i)) w.grow[i] = target(w, i) * (0.3 + rand() * 0.7);
}

const faces = (w, i) => w.st[i] === SOIL && (w.st[i - GN] === 0 || w.st[i + GN] === 0 || w.st[i - 1] === 0 || w.st[i + 1] === 0);

const target = (w, i) => {
  const moist = w.damp ? w.damp[i] : 0, row = (i / GN) | 0;
  const cold = (w.tempG || 0) < -0.45 && row < GROUND_ROW + 6;
  return cold ? 0 : Math.max(0, Math.min(255, (moist - 0.16) * 640 * (w.fert || 1) + ((Math.imul(i, 2654435761) >>> 0) % 90) - 40));
};

function growth(w, dt) {
  if (!w.grow) initGrowth(w, true);
  w.tGrow += dt; if (w.tGrow < 1.5) return;
  const step = w.tGrow; w.tGrow = 0;
  for (let gy = GROUND_ROW; gy < GY0 + ROWS; gy++) for (let gx = GX0; gx < GX0 + COLS; gx++) {
    const i = gy * GN + gx;
    if (!faces(w, i)) { w.grow[i] = 0; continue; }
    const t = target(w, i), g = w.grow[i];
    w.grow[i] = t > g ? Math.min(t, g + (1 + rand() * 3) * step) : Math.max(t, g - 5 * step);
  }
  w.growRev++;
}

// a mature patch beside open air: where the golden fruit and the best fungus come from
export function ripeSpot(w, min = 180) {
  if (!w.grow) return null;
  for (let k = 0; k < 40; k++) {
    const i = GROUND_ROW * GN + GX0 + ((rand() * COLS) | 0) + (((rand() * (ROWS - 12)) | 0) * GN);
    if (w.grow[i] < min) continue;
    const j = w.st[i - GN] === 0 ? i - GN : w.st[i - 1] === 0 ? i - 1 : w.st[i + 1] === 0 ? i + 1 : w.st[i + GN] === 0 ? i + GN : -1;
    if (j >= 0) return [(j % GN + 0.5) * CELL - R, (Math.floor(j / GN) + 0.5) * CELL - R];
  }
  return null;
}

function stepGrowth(w, dt) { if (w.hill) growth(w, dt); }
function loadGrowth(w) { w.grow = null; }

plug({ step: stepGrowth, load: loadGrowth });
