// Drawing the hill: the sky and its weather up top, the earth below, and whatever has been dug out of it.
import { R, CELL, GN } from './sim.js';
import { SOIL, LEFT, RIGHT, TOP, BOTTOM, GROUND, GX0, GY0, COLS, ROWS, GROUND_ROW } from './hill.js';

const W = RIGHT - LEFT, SKY_H = GROUND - TOP, PX = 9;
const hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const mix = (a, b, t) => `rgb(${a.map((v, k) => Math.round(v + (b[k] - v) * t)).join(',')})`;
const NIGHT = [14, 20, 44], DAY = [112, 176, 222], DUSK = [214, 124, 92], GREY = [92, 104, 118];
// each kind of world has its own earth
const EARTH = {
  wild: [[96, 66, 42], [112, 74, 46], [88, 62, 46], [70, 52, 44], [58, 46, 44]],
  garden: [[88, 62, 36], [104, 74, 40], [82, 62, 38], [66, 52, 38], [52, 44, 38]],
  barrens: [[174, 128, 80], [158, 112, 70], [140, 96, 64], [116, 82, 62], [94, 70, 60]],
  maze: [[92, 78, 66], [104, 86, 70], [84, 72, 66], [68, 60, 60], [54, 50, 56]],
  kingdoms: [[94, 68, 48], [108, 78, 52], [86, 66, 52], [72, 56, 50], [60, 48, 48]],
  hunting: [[100, 72, 40], [116, 82, 44], [94, 70, 42], [76, 58, 42], [62, 50, 40]],
  swarm: [[80, 62, 52], [92, 66, 60], [74, 56, 60], [62, 48, 56], [52, 42, 52]],
  lagoon: [[130, 108, 78], [116, 98, 74], [96, 86, 72], [74, 72, 68], [60, 62, 66]],
};
const earthOf = w => EARTH[w.habitat] || EARTH.wild;

export function hillPath() { const p = new Path2D(); p.roundRect(LEFT, TOP, W, BOTTOM - TOP, 22); return p; }
// The whole hill if that is big enough to enjoy; otherwise closer in, with the rest a drag away. Upright phones fill the
// height between the buttons, sideways ones fill the width.
export const fitHill = (vw, vh) => {
  const wide = W + 40, tall = BOTTOM - TOP + 40, all = Math.min(vw / wide, vh / tall);
  return Math.max(all, vh > vw ? Math.min(vw / (wide * 0.62), (vh - 190) / tall) : Math.min(vw / wide, vh / (tall * 0.6)));
};

// ---------- the back wall of the tunnels, painted once for each kind of earth ----------
const BACKS = new Map();
function backWall(w) {
  const key = w.habitat || 'wild'; let c = BACKS.get(key); if (c) return c;
  c = document.createElement('canvas'); c.width = 658; c.height = 476;
  const g = c.getContext('2d'), E = earthOf(w);
  for (let k = 0; k < 5; k++) { g.fillStyle = mix(E[k], [0, 0, 0], 0.62); g.fillRect(0, k * c.height / 5 - 6, c.width, c.height / 5 + 12); }
  for (let k = 0; k < 1450; k++) { g.fillStyle = hash(k) > 0.5 ? 'rgba(255,230,190,0.05)' : 'rgba(0,0,0,0.14)'; g.beginPath(); g.ellipse(hash(k + 1) * c.width, hash(k + 2) * c.height, 1 + hash(k + 3) * 5, 1 + hash(k + 4) * 3, hash(k + 5) * 3, 0, 7); g.fill(); }
  BACKS.set(key, c); return c;
}
export function drawBackdrop(c, w) {
  const light = Math.max(0, Math.min(1, (w.light - 0.2) / 0.9)), q = w.rain || { str: 0, wind: 0 };
  const dusk = Math.max(0, 1 - Math.abs(light - 0.42) * 4);
  const grey = Math.min(0.85, q.str);
  const top = mix(NIGHT, DAY, light), low = mix(NIGHT.map((v, k) => v + 18), DAY.map(v => Math.min(255, v + 50)), light);
  const g = c.createLinearGradient(0, TOP, 0, GROUND);
  g.addColorStop(0, top); g.addColorStop(1, dusk > 0.1 ? mix([170, 190, 210], DUSK, dusk) : low);
  c.fillStyle = g; c.fillRect(LEFT, TOP, W, SKY_H);
  if (grey > 0.03) { c.globalAlpha = grey * 0.8; c.fillStyle = mix(GREY.map(v => v * 0.35), GREY, light); c.fillRect(LEFT, TOP, W, SKY_H); c.globalAlpha = 1; }
  const day = (w.t / 200 + 0.06) % 1, sx = LEFT + 40 + day * (W - 80), sy = TOP + 118 - Math.sin(day * Math.PI) * 78;
  if (light < 0.35) {
    c.fillStyle = '#fff'; for (let k = 0; k < 46; k++) { c.globalAlpha = (0.35 - light) * 2.2 * (0.4 + 0.6 * hash(k + 9)); c.fillRect(LEFT + hash(k) * W, TOP + hash(k + 40) * (SKY_H - 50), 1.6, 1.6); }
    c.globalAlpha = 1; c.fillStyle = '#e8ecf4'; c.beginPath(); c.arc(RIGHT - 120, TOP + 44, 15, 0, 7); c.fill(); c.fillStyle = top; c.beginPath(); c.arc(RIGHT - 113, TOP + 39, 13, 0, 7); c.fill();
  } else if (grey < 0.5) {
    c.fillStyle = 'rgba(255,236,160,0.22)'; c.beginPath(); c.arc(sx, sy, 30, 0, 7); c.fill();
    c.fillStyle = w.drought > 0 ? '#ffb14d' : '#ffe89a'; c.beginPath(); c.arc(sx, sy, 15, 0, 7); c.fill();
  }
  for (let k = 0; k < 4 + Math.round(grey * 7); k++) {
    const x = LEFT + ((hash(k + 3) * W + w.t * (5 + q.wind * 9) * (0.5 + hash(k))) % (W + 200) + W + 200) % (W + 200) - 100, y = TOP + 20 + hash(k + 7) * 70, s = 18 + hash(k + 11) * 22;
    c.fillStyle = grey > 0.3 ? mix([46, 52, 64], [126, 136, 150], light) : mix([60, 66, 92], [244, 248, 252], light); c.globalAlpha = 0.55 + grey * 0.35;
    c.beginPath(); for (const [dx, dy, r] of [[0, 0, 1], [0.9, 0.12, 0.72], [-0.9, 0.15, 0.68], [0.3, -0.45, 0.7]]) { c.moveTo(x + dx * s + r * s, y + dy * s); c.arc(x + dx * s, y + dy * s, r * s, 0, 7); } c.fill();
  }
  c.globalAlpha = 1;
  for (let layer = 0; layer < 2; layer++) {
    c.fillStyle = mix(layer ? [12, 26, 24] : [16, 28, 40], layer ? [86, 138, 78] : [116, 160, 146], light);
    c.beginPath(); c.moveTo(LEFT, GROUND);
    for (let x = 0; x <= W; x += 29) c.lineTo(LEFT + x, GROUND - 34 + layer * 16 - Math.sin(x * (0.011 + layer * 0.006) + layer * 2.4) * (20 - layer * 7));
    c.lineTo(RIGHT, GROUND); c.fill();
  }
  c.drawImage(backWall(w), LEFT, GROUND, W, BOTTOM - GROUND);
}

// ---------- the earth ----------
let ART = null;
function paintEarth(w) {
  const cv = (ART && ART.cv) || document.createElement('canvas');
  if (!ART) { cv.width = COLS * PX; cv.height = (ROWS - (GROUND_ROW - GY0)) * PX; }
  const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height);
  const E = earthOf(w), soil = [];
  for (let gy = GROUND_ROW; gy < GY0 + ROWS; gy++) for (let gx = GX0; gx < GX0 + COLS; gx++) if (w.st[gy * GN + gx] === SOIL || w.st[gy * GN + gx] === 1) soil.push(gx, gy);
  const spot = n => [(soil[n] - GX0 + 0.5) * PX, (soil[n + 1] - GROUND_ROW + 0.5) * PX];
  // a dark lip round every cavity, then the body of the earth inside it
  g.fillStyle = mix(E[4], [0, 0, 0], 0.5); g.beginPath();
  for (let n = 0; n < soil.length; n += 2) { const [x, y] = spot(n); g.moveTo(x + PX * 0.98, y); g.arc(x, y, PX * 0.98, 0, 7); }
  g.fill();
  const bands = new Map();
  for (let n = 0; n < soil.length; n += 2) {
    const gx = soil[n], gy = soil[n + 1], i = gy * GN + gx;
    const band = Math.max(0, Math.min(4, Math.floor((gy - GROUND_ROW + Math.sin(gx * 0.33) * 2.4 + Math.sin(gx * 0.11 + 2) * 3) / (ROWS - (GROUND_ROW - GY0)) * 5)));
    const wet = Math.min(3, Math.floor((w.damp ? w.damp[i] : 0) * 4)), shade = hash(i) > 0.62 ? 1 : hash(i) < 0.18 ? -1 : 0;
    const key = band * 100 + wet * 10 + shade + 1; let L = bands.get(key); if (!L) bands.set(key, L = []); L.push(n);
  }
  for (const [key, L] of bands) {
    const band = Math.floor(key / 100), wet = Math.floor(key / 10) % 10, shade = key % 10 - 1;
    g.fillStyle = mix(E[band].map(v => v * (1 + shade * 0.07)), [18, 22, 40], wet * 0.13); g.beginPath();
    for (const n of L) { const [x, y] = spot(n); g.moveTo(x + PX * 0.76, y); g.arc(x, y, PX * 0.76, 0, 7); }
    g.fill();
  }
  const stone = w.habitat === 'maze' ? [[92, 84, 124], [138, 128, 176]] : w.habitat === 'barrens' ? [[132, 110, 90], [178, 154, 128]] : [[102, 98, 94], [150, 144, 134]];
  const rocks = [];
  for (let n = 0; n < soil.length; n += 2) { const i = soil[n + 1] * GN + soil[n]; if (w.st[i] === 1 && !w.own[i]) rocks.push([i, ...spot(n)]); }
  const lump = (grow, dy, fill) => { g.fillStyle = fill; g.beginPath(); for (const [i, x, y] of rocks) { const r = PX * (grow + hash(i + 17) * 0.22); g.moveTo(x + r, y + dy); g.arc(x, y + dy, r, 0, 7); } g.fill(); };
  lump(0.7, 1.6, mix(stone[0], [10, 9, 14], 0.55)); lump(0.62, 0, mix(stone[0], [20, 18, 24], 0.18)); lump(0.3, -1.4, mix(stone[0], stone[1], 0.35));
  for (const [i, x, y] of rocks) {                                // buried rock: lit where nothing sits on it, cracked here and there
    const h = hash(i + 23);
    if (w.st[i - GN] !== 1) { g.fillStyle = mix(stone[1], [255, 255, 255], 0.1); g.globalAlpha = 0.5; g.beginPath(); g.ellipse(x - 0.6, y - PX * 0.3, PX * 0.52, PX * 0.2, (h - 0.5) * 0.5, 0, 7); g.fill(); g.globalAlpha = 1; }
    if (h < 0.22) { g.strokeStyle = mix(stone[0], [0, 0, 0], 0.55); g.lineWidth = 1; g.beginPath(); g.moveTo(x - PX * 0.5, y - PX * 0.3 * h * 8); g.lineTo(x + (h - 0.11) * 20, y + 1); g.lineTo(x + PX * 0.45, y + PX * 0.4); g.stroke(); }
  }
  for (let n = 0; n < soil.length; n += 2) {                    // grit and pebbles
    const i = soil[n + 1] * GN + soil[n], h = hash(i + 5); if (h > 0.2) continue;
    const [x, y] = spot(n);
    g.fillStyle = h < 0.05 ? 'rgba(206,190,160,0.5)' : h < 0.1 ? 'rgba(0,0,0,0.25)' : 'rgba(255,224,180,0.18)';
    g.beginPath(); g.ellipse(x + hash(i + 6) * 5 - 2, y + hash(i + 7) * 5 - 2, 1.2 + h * 9, 0.8 + h * 6, h * 20, 0, 7); g.fill();
  }
  g.strokeStyle = 'rgba(210,184,140,0.4)'; g.lineCap = 'round';             // roots feeling their way down
  for (let k = 0; k < 16; k++) {
    let x = hash(k + 71) * COLS * PX, y = 0; const len = 3 + hash(k + 72) * 8;
    for (let s = 0; s < len; s++) {
      const nx = x + (hash(k * 31 + s) - 0.5) * PX * 2, ny = y + PX * 1.3, i = (GROUND_ROW + Math.floor(ny / PX)) * GN + GX0 + Math.floor(nx / PX);
      if (w.st[i] !== SOIL) break;
      g.lineWidth = Math.max(0.6, 2.4 * (1 - s / len)); g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); x = nx; y = ny;
    }
  }
  return cv;
}
export function drawEarth(c, w) {
  const now = performance.now(), age = ART ? now - ART.at : 1e9;
  if (!ART || ART.w !== w || (ART.rev !== w.hillRev && age > 160) || age > 2500) { const cv = paintEarth(w); ART = { cv, w, rev: w.hillRev, at: now }; }
  c.drawImage(ART.cv, LEFT, GROUND, W, BOTTOM - GROUND);
}
export const staleEarth = () => { if (ART) ART.at = -1e9; };

// ---------- the surface, work orders, loads and dust ----------
// the heap the diggers have built, grain by grain
function drawMound(c, w) {
  const h = w.mound, earth = earthOf(w)[1], X = k => LEFT + (k + 0.5) * CELL;
  for (let a = 0; a < COLS; a++) {
    if (h[a] < 1) continue;
    let b = a; while (b + 1 < COLS && h[b + 1] >= 1) b++;
    const top = () => { c.moveTo(X(a) - CELL, GROUND + 2); c.lineTo(X(a) - CELL * 0.4, GROUND - h[a] * 0.55);
      for (let k = a; k < b; k++) c.quadraticCurveTo(X(k), GROUND - h[k], X(k) + CELL / 2, GROUND - (h[k] + h[k + 1]) / 2);
      c.quadraticCurveTo(X(b), GROUND - h[b], X(b) + CELL * 0.4, GROUND - h[b] * 0.55); c.lineTo(X(b) + CELL, GROUND + 2); };
    c.fillStyle = mix(earth, [255, 214, 160], 0.1); c.beginPath(); top(); c.closePath(); c.fill();
    c.strokeStyle = mix(earth, [255, 226, 180], 0.38); c.lineWidth = 2; c.beginPath(); top(); c.stroke();
    for (let k = a; k <= b; k++) for (let j = 0; j < h[k] / 7; j++) {
      c.fillStyle = (k + j) % 3 ? 'rgba(40,22,10,0.35)' : 'rgba(255,232,196,0.3)';
      c.beginPath(); c.arc(X(k) + (hash(k * 13 + j) - 0.5) * CELL, GROUND - hash(k * 7 + j * 31) * h[k] * 0.82, 1.4 + hash(k + j * 5) * 1.5, 0, 6.2832); c.fill();
    }
    a = b;
  }
}

export function drawSurface(c, w) {
  const q = w.rain || { str: 0, wind: 0, snow: 0 }, t = performance.now() / 1000, cold = (w.tempG || 0) < -0.4;
  const open = gx => w.st[GROUND_ROW * GN + gx] === 0;
  const dry = w.drought > 0;
  c.lineCap = 'round';
  for (let pass = 0; pass < 2; pass++) {
    c.strokeStyle = q.snow > 0.2 ? (pass ? '#dfeaf2' : '#b9ccda') : dry ? (pass ? '#c9a95a' : '#9a8040') : (pass ? '#79bd56' : '#4c8a41'); c.lineWidth = 2; c.beginPath();
    for (let k = pass; k < COLS * 3; k += 2) {
      const x = LEFT + (k + hash(k) * 0.8) * CELL / 3, gx = Math.floor((x + R) / CELL); if (open(gx)) continue;
      const h = 5 + hash(k + 2) * 9, sway = Math.sin(t * 1.6 + k * 0.7) * (1 + Math.abs(q.wind) * 2.5) + q.wind * 3;
      c.moveTo(x, GROUND + 2); c.quadraticCurveTo(x, GROUND - h * 0.6, x + sway, GROUND - h);
    }
    c.stroke();
  }
  if (q.snow > 0.01) { c.fillStyle = '#f2f7fb'; for (let gx = GX0; gx < GX0 + COLS; gx++) if (!open(gx)) { const x = gx * CELL - R; c.beginPath(); c.ellipse(x + CELL / 2, GROUND, CELL * 0.8, 1 + q.snow * 7 * (0.7 + 0.3 * hash(gx)), 0, Math.PI, 0); c.fill(); } }
  if (w.mound) drawMound(c, w);
  for (const [x, width] of w.shafts || []) {                          // a ring of crumbs round every entrance
    for (const side of [-1, 1]) { const ex = x + side * (width / 2 + 12); c.fillStyle = mix(earthOf(w)[1], [255, 220, 170], 0.14); c.beginPath(); c.moveTo(ex - 16, GROUND + 1); c.quadraticCurveTo(ex - side * 3, GROUND - 15, ex + 16, GROUND + 1); c.fill(); }
  }
  if (w.nMark) {
    c.strokeStyle = 'rgba(255,205,80,0.85)'; c.lineWidth = 1.6; c.setLineDash([3, 3]); c.beginPath();
    for (let i = 0; i < w.mark.length; i++) if (w.mark[i]) { const x = (i % GN) * CELL - R, y = Math.floor(i / GN) * CELL - R; c.rect(x + 1.5, y + 1.5, CELL - 3, CELL - 3); }
    c.stroke(); c.setLineDash([]);
  }
}
export function drawBusy(c, w) {
  for (const m of w.motes) if (m.load) {                              // a leaf held overhead
    const x = m.x, y = m.y - m.r - 6, a = Math.sin(w.t * 5 + m.id) * 0.2;
    c.fillStyle = '#6fbf4a'; c.beginPath(); c.ellipse(x, y, 7, 3.6, a - 0.3, 0, 7); c.fill();
    c.strokeStyle = '#2f6a26'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(x - 6, y + 2); c.lineTo(x + 6, y - 2); c.stroke();
  }
  for (const [x, y, born] of w.dust || []) {
    const k = (w.t - born) / 1.1; if (k < 0 || k > 1) continue;
    c.fillStyle = `rgba(206,170,120,${0.7 * (1 - k)})`;
    for (let j = 0; j < 6; j++) { c.beginPath(); c.arc(x + Math.cos(j * 1.05) * k * 17, y + Math.sin(j * 1.05) * k * 12 + k * k * 14, 2.6 * (1 - k) + 0.8, 0, 7); c.fill(); }
  }
}
// ---------- what comes out of the sky, and the dark ----------
export function drawWeather(c, w) {
  const q = w.rain; if (!q) return;
  const t = performance.now() / 1000, cold = (w.tempG || 0) < -0.4, light = Math.max(0, Math.min(1, (w.light - 0.2) / 0.9));
  if (light < 0.6) { c.fillStyle = `rgba(6,10,34,${(0.6 - light) * 0.55})`; c.fillRect(LEFT, TOP, W, SKY_H + 2); }
  if (q.str > 0.03) {
    const n = Math.round(q.str * (cold ? 120 : 170)), lean = q.wind * (cold ? 30 : 16);
    if (cold) { c.fillStyle = 'rgba(244,250,255,0.9)'; for (let k = 0; k < n; k++) { const y = (hash(k) * SKY_H + t * (34 + hash(k + 1) * 30)) % SKY_H, x = LEFT + ((hash(k + 2) * W + Math.sin(t + k) * 10 + lean * y / SKY_H) % W + W) % W; c.beginPath(); c.arc(x, TOP + y, 1 + hash(k + 3) * 1.6, 0, 7); c.fill(); } }
    else { c.strokeStyle = 'rgba(186,216,245,0.65)'; c.lineWidth = 1.2; c.beginPath(); for (let k = 0; k < n; k++) { const y = (hash(k) * SKY_H + t * (330 + hash(k + 1) * 160)) % SKY_H, x = LEFT + ((hash(k + 2) * W + lean * y / SKY_H) % W + W) % W; c.moveTo(x, TOP + y); c.lineTo(x + lean * 0.12, TOP + y + 9); } c.stroke(); }
  }
  if (q.flash && w.t - q.flash < 0.4 && w.t >= q.flash) {
    const a = 1 - (w.t - q.flash) / 0.4; c.fillStyle = `rgba(235,240,255,${a * 0.35})`; c.fillRect(LEFT, TOP, W, SKY_H);
    c.strokeStyle = `rgba(255,255,255,${a})`; c.lineWidth = 3; c.beginPath(); let x = q.fx; c.moveTo(x, TOP); for (let k = 1; k <= 7; k++) { x += (hash(k + Math.floor(q.flash * 10)) - 0.5) * 34; c.lineTo(x, TOP + SKY_H * k / 7); } c.stroke();
  }
  const dark = Math.max(0, 0.9 - w.light) * 0.2;
  if (dark > 0.01) { c.fillStyle = `rgba(4,6,20,${dark})`; c.fillRect(LEFT, GROUND, W, BOTTOM - GROUND); }
}
