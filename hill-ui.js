import { B } from './hill-brain.js';
import { WIDTH, HEIGHT, SURFACE, DAY, TASKS, changeMark, createHill, index, inside, lineColor, loadHill, moveNursery, saveHill, stepHill, xOf, yOf } from './hill.js';

const el = id => document.getElementById(id);
const board = el('hill');
const ctx = board.getContext('2d');
const book = el('book');
const SAVE = 'motes.antHill.v1';
const SPEEDS = [1, 3, 8];
const HELP = {
  inspect: 'Tap an ant to follow it and see what its brain is doing.',
  dig: 'Tap soil beside a tunnel. Workers choose when to excavate.',
  trail: 'Tap an open passage to leave a scent for foragers.',
};
let w;
try { const raw = localStorage.getItem(SAVE); if (raw) w = loadHill(raw); } catch (_) {}
w ??= createHill();
let tool = 'inspect', selected = 0, selectedCell = -1, paused = false, speed = 0;
let zoomed = false, center = [WIDTH / 2, 12], view = { x: 0, y: 0, scale: 1 };
let pickCursor = null, grain, backdrop, lastRevision = 0, cursorPointer, lastInspect = '';
let clock = performance.now(), spare = 0, nextHUD = 0, nextSave = clock + 12000, noticeTimer;
let drawWidth = 0, drawHeight = 0, density = 1;
const tick = 0.2;

function save() {
  try { localStorage.setItem(SAVE, saveHill(w)); }
  catch (_) { flash('This device could not save the hill.'); }
}
function flash(message) {
  el('flash').textContent = message;
  el('flash').hidden = false;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { el('flash').hidden = true; }, 3300);
}
function setTool(next) {
  tool = next;
  el('toolhelp').textContent = HELP[tool];
  for (const b of document.querySelectorAll('[data-tool]')) b.setAttribute('aria-pressed', b.dataset.tool === tool);
  selectedCell = -1;
  if (tool !== 'inspect') { selected = 0; el('selection').hidden = true; }
}
document.querySelector('.toolbelt').addEventListener('click', e => {
  const b = e.target.closest('[data-tool]');
  if (b) setTool(b.dataset.tool);
});
el('pause').onclick = () => {
  paused = !paused;
  el('pause').textContent = paused ? '▶' : 'Ⅱ';
  el('pause').setAttribute('aria-label', paused ? 'Resume' : 'Pause');
};
el('speed').onclick = () => { speed = (speed + 1) % SPEEDS.length; el('speed').textContent = SPEEDS[speed] + '×'; };
el('zoom').onclick = () => {
  zoomed = !zoomed;
  if (zoomed) {
    const a = w.ants.find(a => a.id === selected);
    center = a ? [xOf(a.i) + 0.5, yOf(a.i) + 0.5] : selectedCell >= 0 ? [xOf(selectedCell) + 0.5, yOf(selectedCell) + 0.5] : [WIDTH / 2, 11];
  }
  el('zoom').textContent = zoomed ? 'See whole hill' : 'Zoom in';
  el('zoom').setAttribute('aria-label', zoomed ? 'See whole hill' : 'Zoom in');
};

function rng(seed) {
  return () => { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; return (seed >>> 0) / 4294967296; };
}
function makeGrain() {
  const c = document.createElement('canvas'), p = 22;
  c.width = WIDTH * p; c.height = HEIGHT * p;
  const g = c.getContext('2d');
  const random = rng(w.seed ^ 0x817373);
  g.scale(p, p);
  const sky = g.createLinearGradient(0, 0, 0, SURFACE);
  sky.addColorStop(0, '#242a22'); sky.addColorStop(1, '#566044');
  g.fillStyle = sky; g.fillRect(0, 0, WIDTH, HEIGHT);
  const earth = g.createLinearGradient(0, SURFACE, 0, HEIGHT);
  earth.addColorStop(0, '#96603d'); earth.addColorStop(0.23, '#75472d');
  earth.addColorStop(0.59, '#533528'); earth.addColorStop(1, '#34251f');
  g.fillStyle = earth; g.fillRect(0, SURFACE + 0.24, WIDTH, HEIGHT);
  for (let i = 0; i < 15; i++) {
    const y = 6 + i * 2.43, wave = random() * 0.7, tilt = random() - 0.5;
    g.beginPath(); g.moveTo(-1, y); g.bezierCurveTo(8, y + wave, 17, y - 1.9 + wave, WIDTH + 1, y + tilt);
    g.strokeStyle = i % 3 === 0 ? '#edac6b30' : '#281a193b';
    g.lineWidth = i % 3 === 0 ? 0.13 : 0.29; g.stroke();
  }
  for (let n = 0; n < 3200; n++) {
    const x = random() * WIDTH, y = SURFACE + random() * (HEIGHT - SURFACE), r = random() * random() * 0.14;
    g.fillStyle = n % 3 ? '#f5c47a3a' : '#291a18a4';
    g.beginPath(); g.ellipse(x, y, r * 1.4, r, random() * 4, 0, 7); g.fill();
  }
  for (const x of [3, 7, 11, 18, 22, 25]) {
    g.strokeStyle = '#dcb6795a'; g.lineWidth = 0.055;
    for (let n = 0; n < 5; n++) {
      const fall = 1.4 + random() * 5, drift = random() * 3 - 1.5;
      g.beginPath(); g.moveTo(x + 0.5, SURFACE + 0.4);
      g.quadraticCurveTo(x + drift * 0.4, SURFACE + fall * 0.65, x + drift, SURFACE + fall); g.stroke();
    }
  }
  g.beginPath(); g.moveTo(0, SURFACE + 0.4);
  for (let x = 0; x <= WIDTH; x += 0.25) g.lineTo(x, SURFACE + 0.34 + Math.sin(x * 1.15) * 0.11 - Math.exp(-((x - 14.5) ** 2) / 2.4) * 0.38);
  g.lineTo(WIDTH, SURFACE + 0.55); g.lineTo(0, SURFACE + 0.55); g.closePath();
  g.fillStyle = '#c2a26a'; g.fill();
  return c;
}
function tunnelLayer() {
  const c = document.createElement('canvas'), px = 22;
  c.width = WIDTH * px; c.height = HEIGHT * px;
  const g = c.getContext('2d');
  g.drawImage(grain, 0, 0);
  g.scale(px, px);
  function channels(color, size) {
    g.strokeStyle = color; g.lineCap = 'round'; g.lineWidth = size;
    g.beginPath();
    for (let i = WIDTH * (SURFACE + 1); i < w.open.length; i++) {
      if (!w.open[i]) continue;
      const x = xOf(i) + 0.5, y = yOf(i) + 0.5;
      g.moveTo(x, y); g.lineTo(x + 0.001, y);
      if (w.open[i + 1]) { g.moveTo(x, y); g.lineTo(x + 1, y); }
      if (w.open[i - WIDTH]) { g.moveTo(x, y); g.lineTo(x, y - 1); }
    }
    g.stroke();
  }
  channels('#dda772', 1.27); channels('#aa6943', 1.08); channels('#2a2119', 0.94);
  channels('#38291e', 0.73);
  return c;
}
function shape(c, x, y, rx, ry, fill, rotation = 0) {
  c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2); c.fill();
}
function plant(p) {
  const x = xOf(p.i) + 0.5, y = SURFACE + 0.31, growth = 0.65 + p.stock / p.max;
  ctx.strokeStyle = '#c1bb7f'; ctx.lineWidth = 0.052;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - .24, y - .64, x + .07, y - 1.5 * growth); ctx.stroke();
  for (let j = 0; j < 4; j++) {
    const side = j % 2 ? 1 : -1, dy = (0.37 + j * .24) * growth;
    shape(ctx, x + side * .22, y - dy, .3 * growth, .11 * growth, j < 2 ? '#b6cb83' : '#d1d995', side * -.48);
  }
}
function antPosition(a) {
  return [a.x + a.vx * Math.min(spare, 0.032), a.y + a.vy * Math.min(spare, 0.032)];
}
function paintAnt(a) {
  const [x, y] = antPosition(a);
  const moving = Math.abs(a.vx) + Math.abs(a.vy) > 0.1;
  const dx = moving ? a.vx : xOf(a.i) - xOf(a.from), dy = moving ? a.vy : yOf(a.i) - yOf(a.from);
  const wave = Math.sin((w.time + spare) * 20 + a.id) * .09;
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(dy, dx));
  const s = .70 + a.genome.b[B.SIZE] * .46;
  ctx.scale(s, s);
  if (a.id === selected) {
    ctx.strokeStyle = '#f8eab1'; ctx.lineWidth = .06;
    ctx.beginPath(); ctx.arc(0, 0, .55, 0, 7); ctx.stroke();
  }
  ctx.strokeStyle = '#bb7b53'; ctx.lineWidth = .044; ctx.lineCap = 'round';
  ctx.beginPath();
  for (const side of [-1, 1]) {
    for (let k = -1; k <= 1; k++) {
      ctx.moveTo(k * .09, 0); ctx.lineTo(k * .24 - wave * side, side * .24); ctx.lineTo(k * .31 + wave, side * .37);
    }
    ctx.moveTo(.29, side * .05); ctx.lineTo(.48, side * .17); ctx.lineTo(.56, side * .14);
  }
  ctx.stroke();
  const color = lineColor(a);
  shape(ctx, -.21, 0, .21, .137, color);
  shape(ctx, .04, 0, .13, .104, '#9f573d');
  shape(ctx, .21, 0, .133, .104, color);
  shape(ctx, .26, -.046, .024, .025, '#331f14');
  shape(ctx, .26, .046, .024, .025, '#331f14');
  if (a.cargo) shape(ctx, .40, -.10, .22, .105, '#c9db86', -.5);
  ctx.restore();
}
function chamberDetail() {
  const nursery = w.nursery, gx = 19.5, gy = 11.5;
  for (let i = 0; i < Math.min(37, 4 + w.fungus); i++) {
    const a = i * 2.4, r = .21 * Math.sqrt(i);
    shape(ctx, gx + Math.cos(a) * r, gy + Math.sin(a) * r * .63, .19, .095, i % 3 ? '#a8bf79' : '#d0dca8');
  }
  for (let i = 0; i < Math.min(24, w.brood.length); i++) {
    const a = i * 2.4, r = .20 * Math.sqrt(i);
    shape(ctx, xOf(nursery) + .5 + Math.cos(a) * r, yOf(nursery) + .5 + Math.sin(a) * r * .65, .17, .09, '#f3e3b4', a);
  }
  shape(ctx, 14.25, 13.52, .5, .23, '#b68b69');
  shape(ctx, 14.64, 13.48, .21, .16, '#d1a978');
  shape(ctx, 14.9, 13.46, .16, .12, '#e2bc83');
}
function label(x, y, text) {
  ctx.font = '600 .57px system-ui'; ctx.textAlign = 'center'; ctx.fillStyle = '#f6dbad';
  ctx.fillText(text, x, y);
}
function draw() {
  if (!grain) grain = makeGrain();
  if (w.revision !== lastRevision) { backdrop = tunnelLayer(); lastRevision = w.revision; }
  const scale = Math.min(drawWidth / WIDTH, drawHeight / HEIGHT) * (zoomed ? 1.8 : 1);
  const tracked = zoomed && w.ants.find(a => a.id === selected);
  if (tracked && !cursorPointer) {
    const [x, y] = antPosition(tracked);
    center[0] += (x - center[0]) * .09; center[1] += (y - center[1]) * .09;
  }
  const left = zoomed ? drawWidth / 2 - center[0] * scale : (drawWidth - WIDTH * scale) / 2;
  const top = zoomed ? drawHeight * .44 - center[1] * scale : (drawHeight - HEIGHT * scale) / 2;
  view = { x: left, y: top, scale };
  ctx.setTransform(density, 0, 0, density, 0, 0);
  ctx.fillStyle = '#251c16'; ctx.fillRect(0, 0, drawWidth, drawHeight);
  ctx.translate(left, top); ctx.scale(scale, scale);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, WIDTH, HEIGHT); ctx.clip();
  ctx.drawImage(backdrop, 0, 0, WIDTH, HEIGHT);
  for (const p of w.plants) plant(p);
  for (let i = 0; i < w.open.length; i++) {
    if (!w.mark[i] && w.water[i] < .025 && w.damp[i] < .11 && w.scent[i] < .09) continue;
    const x = xOf(i) + .5, y = yOf(i) + .5;
    if (w.water[i] >= .025) shape(ctx, x, y + .27 - w.water[i] * .16, .43, .09 + w.water[i] * .28, '#609faaaa');
    if (w.damp[i] >= .11) shape(ctx, x, y + .08, .42, .29, `rgba(116,185,192,${w.damp[i] * .55})`);
    if (w.scent[i] >= .09) shape(ctx, x, y, .12, .12, `rgba(209,225,130,${w.scent[i] * .54})`);
    if (!w.mark[i]) continue;
    ctx.strokeStyle = w.mark[i] === 1 ? '#f7bf78' : '#c9e291'; ctx.lineWidth = .07;
    ctx.strokeRect(x - .32, y - .32, .64, .64);
    shape(ctx, x, y, .10, .10, ctx.strokeStyle);
  }
  if (w.rain > .05) {
    ctx.strokeStyle = `rgba(177,224,222,${w.rain * .55})`; ctx.lineWidth = .048;
    ctx.beginPath();
    for (let j = 0; j < 53; j++) {
      const x = ((j * 17.317) % WIDTH), y = (j * 3.57 + w.time * 14) % 5.2;
      ctx.moveTo(x, y); ctx.lineTo(x - .16, y + .55);
    }
    ctx.stroke();
  }
  chamberDetail();
  for (const a of w.ants) paintAnt(a);
  label(14.5, 16.8, 'Queen chamber'); label(19.5, 9.2, 'Fungus garden');
  label(xOf(w.nursery) + .5, yOf(w.nursery) + 2.4, 'Brood');
  if (pickCursor || selectedCell >= 0) {
    const [x, y] = pickCursor || [xOf(selectedCell), yOf(selectedCell)];
    ctx.strokeStyle = '#f4dfaa'; ctx.lineWidth = .09; ctx.strokeRect(x + .07, y + .07, .86, .86);
  }
  ctx.restore();
}

function selectAt(x, y) {
  if (!inside(x, y)) return;
  const i = index(x, y);
  if (tool !== 'inspect') { const message = changeMark(w, i, tool); if (message) flash(message); return; }
  let nearest = null, best = .79 ** 2;
  for (const a of w.ants) {
    const [ax, ay] = antPosition(a);
    const d = (ax - x - .5) ** 2 + (ay - y - .5) ** 2;
    if (d < best) { nearest = a; best = d; }
  }
  selected = nearest?.id ?? 0;
  selectedCell = nearest ? -1 : i;
  updateInspector();
}
board.addEventListener('pointerdown', e => {
  pickCursor = null;
  cursorPointer = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, from: center.slice() };
  if (board.setPointerCapture) board.setPointerCapture(e.pointerId);
});
board.addEventListener('pointermove', e => {
  if (cursorPointer?.id !== e.pointerId) return;
  const dx = e.clientX - cursorPointer.x, dy = e.clientY - cursorPointer.y;
  if (Math.hypot(dx, dy) > 8) cursorPointer.moved = true;
  if (!zoomed || !cursorPointer.moved) return;
  selected = 0;
  center = [Math.max(3, Math.min(WIDTH - 3, cursorPointer.from[0] - dx / view.scale)),
    Math.max(4, Math.min(HEIGHT - 4, cursorPointer.from[1] - dy / view.scale))];
});
board.addEventListener('pointercancel', () => { cursorPointer = null; });
board.addEventListener('pointerup', e => {
  if (cursorPointer?.id !== e.pointerId) return;
  if (!cursorPointer.moved) {
    const box = board.getBoundingClientRect();
    selectAt(Math.floor((e.clientX - box.left - view.x) / view.scale), Math.floor((e.clientY - box.top - view.y) / view.scale));
  }
  cursorPointer = null;
});
board.addEventListener('keydown', e => {
  const directions = { ArrowRight:[1,0], ArrowLeft:[-1,0], ArrowUp:[0,-1], ArrowDown:[0,1] };
  if (directions[e.key]) {
    const [x, y] = pickCursor ?? [14, 12], [dx, dy] = directions[e.key];
    if (inside(x + dx, y + dy)) pickCursor = [x + dx, y + dy];
    e.preventDefault();
  }
  if (e.key === 'Enter' && pickCursor) { selectAt(...pickCursor); e.preventDefault(); }
});
board.addEventListener('blur', () => { pickCursor = null; });

const percent = n => Math.round(n * 100) + '%';
function updateInspector() {
  const panel = el('selection'), a = w.ants.find(a => a.id === selected);
  let html = '';
  if (a) {
    html = `<div class="picked"><strong style="color:${lineColor(a)}">Worker ${a.id} · Gen. ${a.gen + 1}</strong><button type="button" data-clear>Close</button></div>
      <p>${a.action} · energy ${percent(a.energy)} · ${a.genome.c.length} brain links</p>
      <p>Speed ${percent(a.genome.b[B.SPEED])} · jaw ${percent(a.genome.b[B.SIZE])} · damp tolerance ${percent(a.genome.b[B.TTOL])}</p>
      ${a.parents.length ? '<p>Inherited from workers ' + a.parents.join(' and ') + '</p>' : ''}
      <div class="brain">${a.weights.map((v, i) => `<span>${TASKS[i]}<br>${v.toFixed(2)}</span>`).join('')}</div>`;
  } else if (selectedCell >= 0) {
    const i = selectedCell, place = w.open[i] ? (yOf(i) <= SURFACE ? 'Surface' : 'Open passage') : 'Packed soil';
    const nursery = w.open[i] && yOf(i) >= 8 && w.nursery !== i;
    html = `<div class="picked"><strong>${w.nursery === i ? 'Nursery' : place}</strong><button type="button" data-clear>Close</button></div>
      <p>${w.open[i] ? 'Dampness ' + percent(w.damp[i]) + ' · water ' + percent(w.water[i]) : 'Hardness ' + w.hardness[i].toFixed(1)}</p>
      ${nursery ? '<button type="button" data-nursery>Move brood here</button>' : ''}`;
  }
  panel.hidden = !html;
  if (html === lastInspect) return;
  const focused = panel.contains(document.activeElement) ? document.activeElement?.dataset : null;
  panel.innerHTML = html; lastInspect = html;
  if (focused?.clear !== undefined) panel.querySelector('[data-clear]')?.focus();
  if (focused?.nursery !== undefined) panel.querySelector('[data-nursery]')?.focus();
}
el('selection').onclick = e => {
  if (e.target.closest('[data-clear]')) { selected = 0; selectedCell = -1; updateInspector(); }
  if (e.target.closest('[data-nursery]')) { flash(moveNursery(w, selectedCell) ? 'Brood moved' : 'Choose a connected chamber.'); updateInspector(); }
};

function drawChart() {
  const chart = el('chart'), c = chart.getContext('2d');
  const width = Math.round(chart.clientWidth) || 290, height = 130;
  chart.width = width * 2; chart.height = height * 2; c.scale(2, 2);
  c.strokeStyle = '#735a46'; c.lineWidth = 1;
  for (const y of [6, height / 2, height - 6]) { c.beginPath(); c.moveTo(0, y); c.lineTo(width, y); c.stroke(); }
  for (const [key, color] of [['speed','#f0c57b'],['jaw','#e99475'],['wet','#84d1cb']]) {
    c.strokeStyle = color; c.lineWidth = 2; c.beginPath();
    w.history.forEach((p, i) => {
      const x = 3 + i / Math.max(1, w.history.length - 1) * (width - 6), y = 7 + (1 - p[key]) * (height - 14);
      if (i) c.lineTo(x, y); else { c.moveTo(x, y); c.lineTo(x + 1, y); }
    });
    c.stroke();
  }
}
el('journal').onclick = () => {
  el('bookbody').innerHTML = `<h3>Inherited traits over time</h3>
    <div class="legend"><span>Speed</span><span>Jaw size</span><span>Damp tolerance</span></div>
    <canvas id="chart" class="chart" aria-label="Average speed, jaw size and damp tolerance over recent days"></canvas>
    <p id="traitSummary"></p>
    <p>${w.totalHatched} hatched · ${w.excavated} new passages · generation ${w.maxGen + 1}</p>
    <h3>Field notes</h3>${w.notes.map(n => `<article class="note"><strong>${n.title}</strong><small>Day ${1 + Math.floor(n.at / DAY)}</small><p>${n.detail}</p></article>`).join('')}`;
  const first = w.history[0], current = w.history.at(-1);
  el('traitSummary').textContent = first && current ? `Speed ${percent(first.speed)} → ${percent(current.speed)} · jaws ${percent(first.jaw)} → ${percent(current.jaw)} · damp tolerance ${percent(first.wet)} → ${percent(current.wet)}` : 'Trait measurements begin when the colony starts moving.';
  book.showModal(); drawChart();
};
el('closebook').onclick = () => book.close();
el('newhill').onclick = () => {
  if (!confirm('Replace this hill and its field notes with a new colony?')) return;
  w = createHill(); grain = null; lastRevision = 0; selected = 0; selectedCell = -1; zoomed = false;
  el('zoom').textContent = 'Zoom in'; el('zoom').setAttribute('aria-label', 'Zoom in');
  if (paused) el('pause').click();
  setTool('inspect'); book.close(); save();
};
function resize() {
  drawWidth = board.clientWidth; drawHeight = board.clientHeight;
  density = Math.min(devicePixelRatio || 1, 1.8);
  board.width = Math.max(1, Math.round(drawWidth * density));
  board.height = Math.max(1, Math.round(drawHeight * density));
}
new ResizeObserver(resize).observe(board);
resize();
function frame(now) {
  const elapsed = Math.min(.16, (now - clock) / 1000);
  clock = now;
  if (!paused && !book.open && !document.hidden && !w.defeated) {
    spare += elapsed * SPEEDS[speed];
    while (spare >= tick) { stepHill(w, tick); spare -= tick; }
  }
  if (now >= nextHUD) {
    nextHUD = now + 430;
    el('workers').textContent = w.ants.length;
    el('brood').textContent = w.brood.length;
    el('food').textContent = Math.floor(w.stores);
    el('generation').textContent = w.maxGen + 1;
    el('day').textContent = w.defeated ? 'Colony lost · See journal' : `Day ${1 + Math.floor(w.time / DAY)} · ${w.phase}`;
    updateInspector();
  }
  if (now >= nextSave && !document.hidden) { nextSave = now + 12000; save(); }
  if (drawWidth && drawHeight) draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('./sw.js').catch(() => {});
