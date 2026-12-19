// The screen: the camera over the globe, your hands, and every page. The world itself lives in world.js.
import * as W from './world.js';
import * as B from './brain.js';
import { makePlanet } from './planet.js';
import * as D from './draw.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = v => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const store = { get: k => { try { return localStorage.getItem(k); } catch (_) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} } };
const TRAIT_COLOR = { swim: '#37d6e6', night: '#d8ff4a', far: '#8fb4ff', wings: '#f2f6ff', fur: '#ffc48a', sun: '#5fe39a', spikes: '#ff6b81', glow: '#ffd34d' };
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

const glCv = $('gl'), cv = $('c'), ctx = cv.getContext('2d');
let W_ = 0, H_ = 0, dpr = 1, w = null, planet = null, decor = null, wild = null;
const anchors = new Map();
let tool = 'look', selId = 0, lifting = 0, follow = false, paused = false, speed = 1, lastWord = 0, villages = [], villageAt = 0, mindOpen = false;
const cam = { c: [0, 0, 1], up: [0, 1, 0], R: 160, goalC: null, goalR: null, vx: 0, vy: 0 };
const R_MIN = () => Math.min(W_, H_) * 0.42, R_MAX = 5600, R_NEAR = () => clamp(Math.min(W_, H_) * 6, 2100, 3800);

function resize() {
  W_ = innerWidth; H_ = innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = W_ * dpr; cv.height = H_ * dpr;
  glCv.width = Math.round(W_ * Math.min(1.6, dpr)); glCv.height = Math.round(H_ * Math.min(1.6, dpr));
}
addEventListener('resize', resize); resize();

// ---------- gliding ----------
// The world moves 20 times a second and a phone draws up to 120, so every walker is drawn between its last two places.
const ghost = new WeakMap();
const gh = o => { let g = ghost.get(o); if (!g) ghost.set(o, g = { was: o.p, wk: o.walk, at: o.p, walk: o.walk, face: 1 }); return g; };
const at = o => gh(o).at;
function remember() { for (const list of [w.people, w.hunters]) for (const o of list) { const g = gh(o); g.was = o.p; g.wk = o.walk; } }
function glide(k) {
  for (const list of [w.people, w.hunters]) for (const o of list) {
    const g = gh(o);
    g.at = g.was === o.p ? o.p : norm([g.was[0] + (o.p[0] - g.was[0]) * k, g.was[1] + (o.p[1] - g.was[1]) * k, g.was[2] + (o.p[2] - g.was[2]) * k]);
    g.walk = g.wk + (o.walk - g.wk) * k;
  }
}
// they only turn round once they are really heading the other way, never flickering when walking up or down
function facing(o) { const g = gh(o), d = dot(o.h, R3); if (d > 0.3) g.face = 1; else if (d < -0.3) g.face = -1; return g.face; }

// ---------- camera ----------
const right = () => norm(cross(cam.up, cam.c));
function levelUp() {
  let u = cam.up, k = dot(u, cam.c); u = norm([u[0] - cam.c[0] * k, u[1] - cam.c[1] * k, u[2] - cam.c[2] * k]);
  if (Math.abs(cam.c[1]) < 0.9) { const n = norm([-cam.c[0] * cam.c[1], 1 - cam.c[1] * cam.c[1], -cam.c[2] * cam.c[1]]); u = norm([u[0] * 0.96 + n[0] * 0.04, u[1] * 0.96 + n[1] * 0.04, u[2] * 0.96 + n[2] * 0.04]); }
  cam.up = u;
}
function pan(dx, dy) {
  const r = right();
  cam.c = norm([0, 1, 2].map(i => cam.c[i] - r[i] * dx / cam.R + cam.up[i] * dy / cam.R)); levelUp();
}
let R3 = right(), cx = 0, cy = 0, liftX = 0, liftY = 0;
const sideways = () => H_ < 520 && W_ > H_;
const proj = p => { const z = dot(p, cam.c); return [cx + cam.R * dot(p, R3), cy - cam.R * dot(p, cam.up), z]; };
function unproj(sx, sy) {
  const x = (sx - cx) / cam.R, y = -(sy - cy) / cam.R, q = x * x + y * y; if (q > 0.98) return null;
  const z = Math.sqrt(1 - q);
  return norm([0, 1, 2].map(i => R3[i] * x + cam.up[i] * y + cam.c[i] * z));
}
function goTo(p, R) { cam.goalC = p.slice(); if (R) cam.goalR = R; cam.vx = cam.vy = 0; }
function camTick(dt) {
  const m = selId && w.byId.get(selId);
  if (follow && m) cam.goalC = at(m);
  else if (follow) follow = false;
  const k = 1 - Math.exp(-dt * (w.drive ? 9 : 4));
  if (cam.goalC) { cam.c = norm([0, 1, 2].map(i => cam.c[i] + (cam.goalC[i] - cam.c[i]) * k)); levelUp(); if (!follow && W.dist(cam.c, cam.goalC) < 0.003) cam.goalC = null; }
  if (cam.goalR) { cam.R *= Math.pow(cam.goalR / cam.R, k * 0.9); if (Math.abs(cam.goalR - cam.R) < cam.goalR * 0.01) cam.goalR = null; }
  if (!ptrs.size && (cam.vx || cam.vy)) { pan(cam.vx * dt, cam.vy * dt); const f = Math.exp(-dt * 4); cam.vx *= f; cam.vy *= f; if (Math.hypot(cam.vx, cam.vy) < 8) cam.vx = cam.vy = 0; }
  if ($('intro').style.display === 'flex') pan(-dt * cam.R * 0.09, 0);
}

// ---------- drawing the living things ----------
const dayAt = (p, sun) => clamp((W.lightAt(p, sun) + 0.05) / 0.35, 0, 1);
// Terrain light and water change slowly. Keep moving cameras and actors at display rate.
let lastTerrain = null;
function drawTerrain(t, sun) {
  const matrix = [...R3, ...cam.up, ...cam.c];
  const previous = lastTerrain;
  if (previous && previous.seed === w.seed && previous.width === glCv.width &&
      previous.height === glCv.height && previous.radius === cam.R &&
      previous.x === cx && previous.y === cy && t - previous.time < 1 / 12 &&
      Math.abs(w.t - previous.worldTime) < 0.25 &&
      matrix.every((value, i) => value === previous.matrix[i])) return;
  planet.draw(cx, cy, cam.R, matrix, sun, t, glCv.width / W_);
  lastTerrain = { x: cx, y: cy, radius: cam.R, matrix, seed: w.seed, width: glCv.width,
    height: glCv.height, time: t, worldTime: w.t };
}
// ---------- the ground a town stands on: streets and fields, and the roads between towns ----------
const roads = new Map();
function roadPath(a, b) {
  const key = `${w.seed}:${a.id}-${b.id}`; let r = roads.get(key); if (r) return r;
  const n = Math.max(2, Math.ceil(W.dist(a.p, b.p) / 0.022)), side = norm(cross(a.p, b.p)); r = [];
  for (let i = 0; i <= n; i++) {
    const k = i / n, bend = Math.sin(k * Math.PI * 3 + b.id) * 0.012 * Math.sin(k * Math.PI), q = norm([0, 1, 2].map(j => a.p[j] + (b.p[j] - a.p[j]) * k + side[j] * bend));
    r.push({ p: q, dry: W.firm(w, q) });
  }
  roads.set(key, r); return r;
}
function stroke(pts, color, width, dash) {
  ctx.beginPath(); let on = false;
  for (const p of pts) { const q = proj(p); if (q[2] < 0.15) { on = false; continue; } if (on) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); on = true; }
  ctx.strokeStyle = color; ctx.lineWidth = width; if (dash) ctx.setLineDash(dash); ctx.stroke(); if (dash) ctx.setLineDash([]);
}
function drawRoads(S, sun, near) {
  for (const b of w.towns) {
    const a = b.from && w.towns.find(t => t.id === b.from); if (!a) continue;
    const path = roadPath(a, b), lit = 0.55 + 0.45 * dayAt(b.p, sun);
    for (let i = 1; i < path.length; i++) {
      const seg = [path[i - 1].p, path[i].p];
      if (path[i - 1].dry && path[i].dry) stroke(seg, near ? `hsl(32 34% ${44 * lit}%)` : `rgba(255,214,150,0.8)`, near ? Math.max(1.5, S * 1.05) : 1.6);
    }
  }
}
// how far the buildings reach from the fire, in lots
function reach(t) {
  const r = { x: 1.3, up: 0.9, down: 0.9 };
  const add = o => { const l = W.LOTS[o.kind || 'home'][o.lot]; if (!l || o.kind === 'wall') return; r.x = Math.max(r.x, Math.abs(l[0])); r.up = Math.max(r.up, l[1]); r.down = Math.max(r.down, -l[1]); };
  for (const h of w.huts) if (h.town === t.id) add(h);
  for (const o of w.works) if (o.town === t.id) add(o);
  return r;
}
function townGround(t, S, sun, fields) {
  const mid = proj(t.p), R = cam.R; if (mid[2] < 0.3 || mid[0] < -R * 0.16 || mid[0] > W_ + R * 0.16 || mid[1] < -R * 0.16 || mid[1] > H_ + R * 0.16) return;
  const c = ctx, lit = 0.6 + 0.4 * dayAt(t.p, sun), L = W.STEP, at_ = (x, y) => W.place(t.p, x, y), tier = t.tier;
  const surface = [`hsl(32 36% ${40 * lit}%)`, `hsl(33 34% ${47 * lit}%)`, `hsl(36 18% ${60 * lit}%)`, `hsl(40 24% ${72 * lit}%)`][tier];
  const rim = [`hsl(30 36% ${32 * lit}%)`, `hsl(30 34% ${36 * lit}%)`, `hsl(34 14% ${46 * lit}%)`, `hsl(36 20% ${56 * lit}%)`][tier];
  const plaza = R * L * (0.62 + tier * 0.13);
  if (tier >= 1) {
    const e = reach(t), streets = [[at_(-e.x - 0.5, 0), at_(e.x + 0.5, 0)], [at_(0, -e.down - 0.3), at_(0, e.up + 0.2)]];
    if (e.up > 1.9) streets.push([at_(-Math.min(e.x, 2.7) - 0.3, 1.45), at_(Math.min(e.x, 2.7) + 0.3, 1.45)]);
    if (e.down > 1.9) streets.push([at_(-Math.min(e.x, 3.7) - 0.3, -1.5), at_(Math.min(e.x, 3.7) + 0.3, -1.5)]);
    c.lineCap = 'round';
    // streets stop where the land does
    const dry = streets.flatMap(([a, b]) => { const n = Math.ceil(W.dist(a, b) / 0.012), pts = []; for (let i = 0; i <= n; i++) pts.push(norm([0, 1, 2].map(j => a[j] + (b[j] - a[j]) * i / n))); const runs = [[]]; for (const q of pts) { if ([[0, 0], [.007, 0], [-.007, 0], [0, .007], [0, -.007]].every(([x, y]) => W.firm(w, W.place(q, x, y, 1)))) runs[runs.length - 1].push(q); else if (runs[runs.length - 1].length) runs.push([]); } return runs.filter(r => r.length > 1); });
    streets.length = 0; streets.push(...dry);
    for (const st of streets) stroke(st, rim, S * (tier >= 2 ? 1.75 : 1.25));
    for (const st of streets) stroke(st, surface, S * (tier >= 2 ? 1.35 : 0.9));
    if (tier >= 2) for (const st of streets) stroke(st, `hsla(36 20% ${80 * lit}% / .55)`, Math.max(1, S * 0.16), [S * 0.45, S * 0.55]);
  }
  c.fillStyle = surface; c.strokeStyle = rim; c.lineWidth = Math.max(1, S * 0.22);
  c.beginPath();                                                            // the square, pulled in wherever the water comes close
  for (let i = 0; i < 28; i++) {
    const a = i / 28 * 6.2832, r = plaza / (R * L), x = Math.cos(a) * r, y = Math.sin(a) * r * 0.78; let k = 1;
    while (k > 0.15 && !W.firm(w, at_(x * k, y * k))) k -= 0.1;
    const q = proj(at_(x * k, y * k)); if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]);
  }
  c.closePath(); c.fill(); c.stroke();
  for (const o of fields) {                                                  // ploughed, in rows
    const [fx, fy] = W.LOTS.farm[o.lot] || [0, 0], corner = (dx, dy) => proj(at_(fx + dx, fy + dy));
    const box = [corner(-1.02, -0.56), corner(1.02, -0.56), corner(1.02, 0.56), corner(-1.02, 0.56)];
    c.beginPath(); box.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath();
    c.fillStyle = `hsl(34 46% ${46 * lit}%)`; c.fill(); c.strokeStyle = `hsl(36 50% ${64 * lit}%)`; c.lineWidth = Math.max(1.5, S * 0.3); c.stroke();
    for (const y of [-0.27, 0, 0.27]) stroke([at_(fx - 0.9, fy + y), at_(fx + 0.9, fy + y)], y ? `hsl(95 45% ${38 * lit}%)` : `hsl(30 42% ${34 * lit}%)`, Math.max(1, S * 0.36));
    for (const q of box) D.post(c, q[0], q[1], R * 0.0045, true, dayAt(t.p, sun));
  }
}
const SITE = { home: [1, 1.3], hall: [1.9, 1.8], store: [1.2, 1.5], well: [0.75, 1.2], market: [1.6, 1.1], tower: [0.7, 2.4], monument: [0.8, 2], pump: [0.8, 2.6], hearth: [0.7, 0.45], farm: [2.2, 0.9], lamp: [0.3, 1.2], dock: [1.5, 0.9] };

// the little life of a town: where there is room to stand, who stands there
const folkCache = new Map();
function townFolk(town, t, S) {
  const mid = proj(town.p), R = cam.R; if (mid[2] < 0.3 || mid[0] < -R * 0.2 || mid[0] > W_ + R * 0.2 || mid[1] < -R * 0.2 || mid[1] > H_ + R * 0.2) return [];
  const sig = `${w.works.length}.${w.huts.length}.${w.solids.length}.${town.tier}.${Math.floor(town.n / 4)}`;
  let f = folkCache.get(town.id);
  if (!f || f.sig !== sig || f.w !== w) {
    const free = p => W.isLand(w, p) && W.dist(W.stopAt(w, p, p), p) < 1e-6, spots = [];
    let s = (town.id * 7919 + 17) | 0; const rnd = () => { s = (Math.imul(s ^ (s >>> 15), 2246822519) + 374761393) | 0; return ((s ^ (s >>> 13)) >>> 0) / 4294967296; };
    for (let k = 0; k < 90 && spots.length < 24; k++) {
      const a = rnd() * 6.2832, d = (0.012 + rnd() * (0.05 + 0.02 * town.tier)), p = W.place(town.p, Math.cos(a) * d / W.STEP, Math.sin(a) * d / W.STEP);
      if (!free(p) || ![[1, 0], [-1, 0], [0, 1], [0, -1]].every(([x, y]) => free(W.place(p, x * 0.006 / W.STEP, y * 0.006 / W.STEP)))) continue;
      const e1 = norm(cross(p, Math.abs(p[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])); spots.push({ p, e1, e2: cross(p, e1) });
    }
    const list = [], want = Math.min(22, Math.round(town.n * 0.4) + (town.tier >= 1 ? 3 + town.tier * 2 : 1));
    for (let i = 0; spots.length && i < want; i++) {
      const kind = i % 5 === 4 ? 'dog' : i % 5 === 3 ? 'hen' : 'kid', white = rnd() < 0.6;
      list.push({ kind, spot: spots[(rnd() * spots.length) | 0], r: 0.002 + rnd() * 0.004, a1: 0.25 + rnd() * 0.5, a2: 0.25 + rnd() * 0.5, ph1: rnd() * 6.28, ph2: rnd() * 6.28, ph: rnd() * 6.28, hue: kind === 'kid' ? town.hue : kind === 'dog' ? 20 + rnd() * 25 : white ? 40 : 18, skin: 20 + rnd() * 25, sat: white ? 8 : 60, l: white ? 88 : 40 });
    }
    folkCache.set(town.id, f = { sig, w, list });
  }
  const out = [];
  if (dayAt(town.p, W.sunDir(w)) < 0.3) return out;                // everyone is indoors at night
  for (const o of f.list) {
    const p = D.folkAt(o, t), q = proj(p); if (q[2] < 0.12 || q[0] < -30 || q[0] > W_ + 30 || q[1] < -40 || q[1] > H_ + 60) continue;
    const q2 = proj(D.folkAt(o, t + 0.5)), dx = q2[0] - q[0], dy = q2[1] - q[1];
    out.push({ ...o, p, q, f: dx >= 0 ? 1 : -1, sp: Math.hypot(dx, dy) * 2 });
  }
  return out;
}
function draw(t) {
  const panel = sheetOpen ? $('sheet') : mindOpen ? $('mind') : $('words').style.display === 'block' ? $('words') : $('card').style.display === 'block' ? $('card') : null;
  const wantX = panel && sideways() ? panel.offsetWidth / 2 : 0, wantY = panel && !sideways() ? Math.max(0, H_ / 2 - (panel.offsetTop + 70) / 2) : 0;
  liftX = Math.abs(wantX - liftX) < 0.05 ? wantX : liftX + (wantX - liftX) * 0.12;
  liftY = Math.abs(wantY - liftY) < 0.05 ? wantY : liftY + (wantY - liftY) * 0.12;
  R3 = right(); cx = W_ / 2 - liftX; cy = H_ / 2 - liftY;
  if (sheetOpen) { const r = $('reticle').style; r.left = cx + 'px'; r.top = cy + 'px'; }
  const sun = W.sunDir(w);
  drawTerrain(t, sun);
  const c = ctx, R = cam.R;
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W_, H_);
  const S = R * 0.0068, near = S > 3.4;
  const items = [], lights = [];
  if (near && decor) decor.draw(c, proj, cam, Math.hypot(W_, H_) / 2 / R, R, p => dayAt(p, sun), t, W_, H_);
  const towns = new Map(w.towns.map(o => [o.id, o]));
  if (near) {
    drawRoads(S, sun, true);
    for (const town of w.towns) townGround(town, S, sun, w.works.filter(o => o.town === town.id && o.kind === 'farm' && o.done));
  } else {                                                    // from space: whose land is whose, and the roads that join it
    for (const town of w.towns) {
      const q = proj(town.p); if (q[2] < 0.25 || !town.n) continue;
      const rr = R * W.CLAIM[town.tier] * 0.92; c.beginPath(); c.ellipse(q[0], q[1], rr, rr * Math.max(0.3, q[2]), 0, 0, 6.2832);
      c.fillStyle = `hsla(${town.hue} 85% 62% / .2)`; c.fill(); c.strokeStyle = `hsla(${town.hue} 90% 72% / .65)`; c.lineWidth = 1.5; c.stroke();
    }
    drawRoads(S, sun, false);
    const foes = w.war && !w.war.over && [towns.get(w.war.a), towns.get(w.war.b)];
    if (foes && foes[0] && foes[1]) stroke([foes[0].p, w.war.field, foes[1].p], 'rgba(255,80,70,.95)', 2.5, [6, 5]);
  }
  const see = (p, margin) => { const q = proj(p); if (q[2] < 0.12 || q[0] < -margin || q[0] > W_ + margin || q[1] < -margin || q[1] > H_ + margin * 2) return null; return q; };
  const add = (list, fn) => { for (const o of list) { const q = see(o.p, S * 6); if (q) items.push([q[1], q, o, fn, o.p]); } };
  const addWalkers = (list, fn) => { for (const o of list) { const p = at(o), q = see(p, S * 6); if (q) items.push([q[1], q, o, (o, x, y, k, day) => { const g = gh(o), real = o.walk; o.walk = g.walk; fn(o, x, y, k, day, facing(o)); o.walk = real; }, p]); } };
  if (near) {
    for (const o of w.stones) for (let k = 0; k < o.n; k++) {          // a ring of stones, each sorted with whoever walks among them
      const a = k / 8 * 6.2832 + 0.4, q = see(o.p, R * 0.05); if (!q) continue;
      const x = q[0] + Math.cos(a) * R * 0.019, y = q[1] + Math.sin(a) * R * 0.011;
      items.push([y, [x, y, q[2]], k, (i, X, Y, s, day) => { if (day < 0.5) D.glow(c, X, Y - R * 0.006, R * 0.012, '130,180,255', (0.5 - day) * 0.7); D.stone(c, X, Y, R * 0.0056 * s, i, day); }, o.p]);
    }
    add(w.rocks, (o, x, y, k, day) => { if (o.n > 0) D.rock(c, o, x, y, R * 0.0062 * k, day); });
    const U = R * 0.0085;
    for (const o of w.works) {
      if (o.kind === 'wall') {                                    // every stretch of wall is its own thing, sorted with whoever walks past
        if (see(o.p, R * 0.2) === null) continue;
        const ps = W.fencePosts(o, w), have = o.have.wood + o.have.stone, need = o.need.wood + o.need.stone, upN = o.done ? ps.length : Math.floor(ps.length * have / need), stonework = (towns.get(o.town)?.tier || 0) >= 3;
        ps.forEach((a, i) => {
          const b = ps[(i + 1) % ps.length], qa = see(a.p, S * 8), qb = qa && see(b.p, S * 12); if (!qb) return;
          const gate = ((b.a - a.a + 6.2832) % 6.2832) > 0.1;                  // a gate, or the wall meets the sea
          if (gate) { for (const q of [qa, qb]) items.push([q[1], q, 0, (_, x, y, k, day) => D.post(c, x, y, U * 1.5 * k, i < upN, day), a.p]); return; }
          items.push([(qa[1] + qb[1]) / 2, qa, qb, (to, x, y, k, day) => D.wallPiece(c, x, y, to[0], to[1], U * k, stonework, i < upN, day), a.p]);
        });
        continue;
      }
      const q = see(o.p, S * 12); if (!q) continue;
      if (!o.done) { const [wide, tall] = SITE[o.kind]; items.push([q[1], q, o, (o, x, y, k, day) => D.site(c, o, x, y + (o.kind === 'farm' ? U * 0.5 : 0), U * k, wide, tall, day), o.p]); continue; }
      if (o.kind === 'farm') continue;                              // (drawn on the ground)
      const town = towns.get(o.town), tier = town ? town.tier : 1, hue = o.hue, age = w.t + Math.min(acc, 0.05);
      if (o.kind === 'dock') { const e = proj(o.sea); items.push([q[1], q, o, (o, x, y, k, day) => D.dock(c, x, y, (e[0] - q[0]) * 0.9, (e[1] - q[1]) * 0.9, U * k * 0.9, day, hue), o.p]); continue; }
      items.push([q[1], q, o, (o, x, y, k, day) => {
        if (o.kind === 'hall') D.hall(c, x, y, U * k, tier, hue, day, t);
        else if (o.kind === 'store') D.store(c, x, y, U * k, tier, hue, day, town?.food);
        else if (o.kind === 'well') D.well(c, x, y, U * k, tier, hue, day);
        else if (o.kind === 'market') D.market(c, x, y, U * k, tier, hue, day);
        else if (o.kind === 'tower') D.tower(c, x, y, U * k, tier, hue, day, t);
        else if (o.kind === 'monument') D.monument(c, x, y, U * k, tier, hue, day);
        else if (o.kind === 'lamp') D.streetLamp(c, x, y, U * k, day, t);
        else D.pump(c, o, x, y, U * k, day, age);
        if (day < 0.55 && o.kind !== 'pump' && o.kind !== 'monument') lights.push([x, y - U, R * 0.022, '255,190,110', (0.55 - day) * 0.6]);
      }, o.p]);
    }
    for (const b of w.boats) {
      const q = see(b.p, S * 8); if (!q) continue; const a2 = proj(b.p.map((v, i) => v + b.h[i] * 0.01)), hx = a2[0] - q[0], hy = a2[1] - q[1], hl = Math.hypot(hx, hy) || 1;
      items.push([q[1] - S * 1.5, q, b, (o, x, y, k, day) => D.boat(c, x, y, U * k * 0.95, hx / hl, hy / hl, day, t, o.state === 'out' || o.state === 'back' || o.state === 'fish', o.hue, o.id), b.p]);
    }
    add(w.finds, (o, x, y, k, day) => { if (!o.gone) D.curio(c, o, x, y, R * 0.0058 * k, day, t); });
    add(w.bushes, (o, x, y, k, day) => D.bush(c, o, x, y, R * 0.0078 * k, day, t));
    add(w.huts, (o, x, y, k, day) => { const town = towns.get(o.town); D.house(c, x, y, U * 0.92 * k, town ? town.tier : 1, o.hue, town && !town.n ? day * 0.35 : day, t); if (day < 0.55 && town?.n) lights.push([x, y - R * 0.004, R * 0.022, '255,180,90', (0.55 - day) * 0.8]); });
  } else if (S > 1.2) for (const b of w.bushes) { if (!b.tree) continue; const q = see(b.p, 10); if (q) D.ball(c, q[0], q[1], S * 0.9, `hsl(140 40% ${12 + 16 * dayAt(b.p, sun)}%)`); }
  for (const f of w.fires) { const q = see(f.p, S * 8); if (!q) continue; const day = dayAt(f.p, sun); if (near) items.push([q[1], q, f, (o, x, y, k) => D.fire(c, x, y, R * (o.town && towns.get(o.town)?.tier ? 0.0085 : 0.006) * k, t, o.p[0] * 100), f.p]); lights.push([q[0], q[1], Math.max(5, R * 0.034), '255,150,50', 0.25 + (1 - day) * 0.4]); }
  for (const d of w.drops) { const q = see(d.p, 20); if (q) items.push([q[1], q, d, (o, x, y) => { D.ball(c, x, y - S * 0.2, Math.max(1.2, S * 0.22), D.BERRY[o.c]); }, d.p]); }
  if (near) {
    const dress = new Map(w.towns.map(o => [o.tribe, o]));
    for (const m of w.people) { const town = dress.get(m.tribe); m.wear = town ? town.tier : 0; m.cloth = town ? town.hue : 0; }
    addWalkers(w.people, (m, x, y, k, day, f) => {
      const size = R * 0.0066 * m.mind.g.size * k, side = w.war && w.war.army[m.id];
      D.person(c, m, x, y, size, f, t, day, w.t);
      if (side) D.arms(c, x, y, size, towns.get(side)?.hue ?? 0, day, w.t - (m.blowT ?? -9) < 0.35);
    });
    addWalkers(w.hunters, (h, x, y, k, day, f) => D.hunter(c, h, x, y, R * 0.0072 * k, f, t, day));
    if (wild) {                                                // herds, birds and fish, and the children, dogs and hens of the towns
      const settled = w.towns.filter(o => o.n);
      const blocked = p => settled.some(o => W.dist(o.p, p) < 0.06 + 0.03 * o.tier);
      for (const o of wild.near(t, proj, W_, H_, R, blocked, p => dayAt(p, sun))) items.push([o.k === 'flock' ? 1e6 + o.q[1] : o.q[1], o.q, o, (o, x, y, k, day) => D.critter(c, o, x, y, R * 0.0058 * k, day, t), o.p]);
      for (const town of settled) for (const o of townFolk(town, t, S)) items.push([o.q[1], o.q, o, (o, x, y, k, day) => D.townsfolk(c, o, x, y, R * 0.0066 * k, day, t), o.p]);
    }
  }
  items.sort((a, b) => a[0] - b[0]);
  const sel = selId && w.byId.get(selId);
  if (sel && near && sel.mem.length) {                    // the places they remember
    const a = proj(at(sel));
    for (const spot of sel.mem) {
      const q = proj(spot.p); if (q[2] < 0.3) continue;
      c.strokeStyle = D.BERRY[spot.c]; c.globalAlpha = spot === sel.recall ? 0.95 : 0.55; c.lineWidth = spot === sel.recall ? 3 : 2;
      c.setLineDash([3, 8]); c.lineDashOffset = -t * 18; c.beginPath(); c.moveTo(a[0], a[1] - S * 0.6); c.lineTo(q[0], q[1] - S * 0.4); c.stroke(); c.setLineDash([]);
      c.beginPath(); c.arc(q[0], q[1] - S * 0.4, Math.max(6, S * 0.9), 0, 6.2832); c.stroke(); c.globalAlpha = 1;
    }
  }
  if (sel) { const q = see(at(sel), 50); if (q) { c.strokeStyle = '#ffd34d'; c.lineWidth = 2.5; c.setLineDash([7, 5]); c.lineDashOffset = -t * 14; c.beginPath(); c.ellipse(q[0], q[1], Math.max(9, S * 1.5), Math.max(5, S * 0.7), 0, 0, 6.2832); c.stroke(); c.setLineDash([]); } }
  for (const [, q, o, fn, p] of items) fn(o, q[0], q[1], 0.45 + 0.55 * q[2], dayAt(p, sun));
  if (!near) {                                             // from far up, a person is a mote of their family's colour
    for (const m of w.people) {
      const q = see(at(m), 6); if (!q) continue;
      D.ball(c, q[0], q[1], Math.max(1.4, S * 0.8), D.skin(m.mind.g.hue, 68, 85));
      if (B.has(m.mind.g, 'glow') && dayAt(m.p, sun) < 0.6) lights.push([q[0], q[1], Math.max(6, R * 0.022), '150,255,200', 0.55]);   // the glowing ones light up the night side
    }
    for (const h of w.hunters) { const q = see(at(h), 6); if (q) { if (h.alpha) D.glow(c, q[0], q[1], Math.max(10, S * 3), '255,40,40', 0.6); D.ball(c, q[0], q[1], Math.max(1.6, S * (h.alpha ? 1.5 : 0.9)), h.alpha ? '#ff2a2a' : '#ff4fd0'); } }
    for (const town of w.towns) {
      const q = see(town.p, 20); if (!q) continue; const r = Math.max(2.4, S * (1.1 + town.tier * 0.6));
      D.ball(c, q[0], q[1], r + 1.3, '#fff'); D.ball(c, q[0], q[1], r, `hsl(${town.hue} 75% ${town.n ? 55 : 30}%)`);
      if (town.n && dayAt(town.p, sun) < 0.6) lights.push([q[0], q[1], Math.max(8, R * 0.035 * (1 + town.tier)), '255,200,110', 0.75]);
    }
    for (const o of w.stones) { const q = see(o.p, 10); if (q && o.n >= 3) { D.ball(c, q[0], q[1], Math.max(1.6, S * 1.2), '#c7d2ee'); if (dayAt(o.p, sun) < 0.6) lights.push([q[0], q[1], Math.max(8, R * 0.035), '130,180,255', 0.6]); } }
  }
  if (w.war && !w.war.over) {                                  // where the fighting is
    const q = see(w.war.field, 30);
    if (q) { c.font = `${near ? 26 : 18}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('⚔️', q[0], q[1] - (near ? S * 6 + Math.sin(t * 4) * 3 : 10)); c.textBaseline = 'alphabetic'; }
  }
  // lanterns climb into the night, and can be seen from space
  for (const f of w.lanterns) {
    const q = see(f.p, S * 30); if (!q) continue; const age = w.t - f.t, rise = age * Math.max(2.2, S * 1.1), x = q[0] + Math.sin(age * 0.8 + f.hue) * Math.max(2, S * 0.9), y = q[1] - rise - S * 2;
    c.globalAlpha = clamp(age * 2, 0, 1) * clamp((22 - age) / 4, 0, 1); D.lantern(c, x, y, Math.max(2, S * 0.55), f.hue); c.globalAlpha = 1;
  }
  if (pin) {                                                   // "Show me": rings and an arrow on the spot, so you can find it
    const age = (performance.now() - pin.at) / 1000, q = age < 9 ? see(pin.p, 300) : null;
    if (!q) { if (age >= 9) pin = null; } else {
      const fade = clamp((9 - age) / 2, 0, 1), R0 = Math.max(26, S * 6);
      c.save(); c.strokeStyle = `rgba(255,230,120,${0.9 * fade})`; c.lineWidth = 3;
      for (let k = 0; k < 3; k++) { const ph = ((age * 0.9 + k / 3) % 1); c.globalAlpha = (1 - ph) * fade; c.beginPath(); c.ellipse(q[0], q[1], R0 * (0.4 + ph * 1.6), R0 * (0.4 + ph * 1.6) * 0.45, 0, 0, 6.2832); c.stroke(); }
      const bob = Math.sin(age * 5) * 6, ay = q[1] - R0 * 1.5 + bob; c.globalAlpha = fade; c.fillStyle = '#ffe27a'; c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(q[0], ay + 30); c.lineTo(q[0] - 18, ay); c.lineTo(q[0] + 18, ay); c.closePath(); c.fill(); c.stroke(); c.restore();
    }
  }
  c.save(); c.globalCompositeOperation = 'lighter';
  for (const [x, y, r, rgb, a] of lights) D.glow(c, x, y, r, rgb, a);
  for (const f of w.fx) {
    const q = see(f.p, 60); if (!q) continue; const age = w.t - f.t;
    if (f.k === 'idea' || f.k === 'lift') {                    // a new thought: it rings out
      if (age < 1.6) { const gold = f.k === 'idea'; D.glow(c, q[0], q[1] - S, Math.max(20, S * 5), gold ? '255,220,100' : '170,190,255', 0.9 * (1 - age / 1.6)); c.strokeStyle = gold ? `rgba(255,220,100,${1 - age / 1.6})` : `rgba(190,200,255,${1 - age / 1.6})`; c.lineWidth = 3; c.beginPath(); c.arc(q[0], q[1] - S, 8 + age * Math.max(40, S * 7), 0, 6.2832); c.stroke(); }
    }
    else if (f.k === 'rain' || f.k === 'dry') { if (age < 2.5) { const wet = f.k === 'rain'; D.glow(c, q[0], q[1], Math.max(60, R * 0.4), wet ? '110,170,255' : '255,170,80', 0.5 * (1 - age / 2.5)); if (wet) { c.strokeStyle = `rgba(170,210,255,${0.7 * (1 - age / 2.5)})`; c.lineWidth = 2; c.beginPath(); for (let k = 0; k < 40; k++) { const a = k * 2.4 + f.t, rr = (k % 9) / 9 * Math.max(50, R * 0.32), x = q[0] + Math.cos(a) * rr, y = q[1] + Math.sin(a * 1.7) * rr * 0.6 + ((age * 260 + k * 31) % 90) - 60; c.moveTo(x, y); c.lineTo(x - 3, y + 14); } c.stroke(); } } }
    else if (f.k === 'hero') {                                  // a hero moment: a flash and rays
      if (age < 1.5) { const k = 1 - age / 1.5; D.glow(c, q[0], q[1] - S, Math.max(34, S * 7), '255,246,200', 0.95 * k); c.strokeStyle = `rgba(255,236,150,${k})`; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * 0.628 + age * 0.6, r0 = S * 1.2 + age * S * 2, r1 = r0 + S * (2.2 + 1.2 * (i & 1)); c.moveTo(q[0] + Math.cos(a) * r0, q[1] - S + Math.sin(a) * r0); c.lineTo(q[0] + Math.cos(a) * r1, q[1] - S + Math.sin(a) * r1); } c.stroke(); }
    }
    else if (f.k === 'clash') { if (age < 0.6) { const k = 1 - age / 0.6; D.glow(c, q[0], q[1] - S * 0.6, Math.max(14, S * 3), '255,90,70', 0.8 * k); c.strokeStyle = `rgba(255,200,140,${k})`; c.lineWidth = 2.5; c.beginPath(); for (let i = 0; i < 6; i++) { const a = i * 1.05 + f.t * 9, r0 = S * 0.7 + age * S * 3; c.moveTo(q[0] + Math.cos(a) * r0, q[1] - S * 0.6 + Math.sin(a) * r0); c.lineTo(q[0] + Math.cos(a) * (r0 + S * 1.1), q[1] - S * 0.6 + Math.sin(a) * (r0 + S * 1.1)); } c.stroke(); } }
    else if (f.k === 'comet') { if (age < 2.4) { const k = age / 2.4, e = k * k, hx = q[0] + (1 - e) * W_ * 0.45, hy = q[1] - (1 - e) * H_ * 0.75; c.strokeStyle = 'rgba(255,214,150,0.8)'; c.lineWidth = Math.max(4, S * 0.9); c.lineCap = 'round'; c.beginPath(); c.moveTo(hx + W_ * 0.08 * (1 + e), hy - H_ * 0.14 * (1 + e)); c.lineTo(hx, hy); c.stroke(); D.glow(c, hx, hy, 34, '255,235,180', 0.95); D.glow(c, q[0], q[1], Math.max(20, S * 4) * k, '255,160,80', 0.3 * k); } }
    else if (f.k === 'boom') { if (age < 1.6) { const k = 1 - age / 1.6; D.glow(c, q[0], q[1], Math.max(60, R * 0.34) * (0.4 + age), '255,190,110', 0.85 * k); c.strokeStyle = `rgba(255,230,190,${k})`; c.lineWidth = 4; c.beginPath(); c.arc(q[0], q[1], age * R * 0.16, 0, 6.2832); c.stroke(); } }
    else if (f.k === 'plague') { if (age < 2.5) { const k = 1 - age / 2.5; D.glow(c, q[0], q[1], Math.max(50, R * 0.26), '120,235,90', 0.45 * k); } }
    else if (f.k === 'soul') { D.glow(c, q[0], q[1] - age * 34, Math.max(6, S * 1.6), '190,200,255', Math.max(0, 0.8 - age * 0.32)); }
    else if (age < 0.5) { D.glow(c, q[0], q[1], Math.max(30, R * 0.05), '255,240,190', 1 - age * 2); c.strokeStyle = '#fff6cc'; c.lineWidth = 3; c.beginPath(); let x = q[0], y = q[1]; c.moveTo(x, y); while (y > -20) { y -= 28; x += Math.sin(y * 3.7 + f.t) * 14; c.lineTo(x, y); } c.stroke(); }
  }
  if (w.you && w.t - w.you.t < 1.2) { const q = see(w.you.p, 80); if (q) { const a = w.t - w.you.t; c.strokeStyle = `rgba(190,175,255,${1 - a / 1.2})`; c.lineWidth = 3; for (const k of [0, 0.25]) { c.beginPath(); c.arc(q[0], q[1], 12 + (a + k) * R * 0.06, 0, 6.2832); c.stroke(); } } }
  c.restore();
  c.textAlign = 'center'; c.textBaseline = 'middle';
  const bubbled = [];
  if (S > 5.5) for (const m of w.people) {                 // close enough to see what they are thinking
    if (m.asleep) continue; const th = onMind(m); if (!th) continue;
    const q = see(at(m), 40); if (!q || (m.said && w.t - m.said.t < 1.6)) continue;
    const x = q[0] + S * 1.25, y = q[1] - S * 3.5, r = clamp(S * 0.68, 7, 20);
    if (bubbled.length >= 7 || (th[0] !== '💡' && bubbled.some(b => Math.hypot(b[0] - x, b[1] - y) < r * 3))) continue;       // a few at a time, never in a heap
    bubbled.push([x, y]); D.thought(c, x, y, r, th[0], th[1], t, m.id);
  }
  for (const v of w.voices) {
    const m = v.id ? w.byId.get(v.id) : null; if (v.id && (!m || !near)) continue;
    const q = see(m ? at(m) : v.p, 40); if (q) D.bubble(c, q[0], q[1] - (m ? S * 2.9 : 20), v.word, m ? m.mind.g.hue : null, w.t - v.t);
  }
  if (sel && near) label(sel, S);
  if (R > R_MIN() * 1.15 && R < 4200) {
    const placed = [];
    for (const town of w.towns.slice().sort((a, b) => b.tier - a.tier || b.n - a.n)) {
      const close = R >= 1500, q = see(close ? W.place(town.p, 0, town.tier ? 3.15 : 1.9) : town.p, 80); if (!q || q[2] < 0.5) continue;
      const y = q[1] - (close ? S * 2.4 : 24); if (placed.some(o => Math.abs(o[0] - q[0]) < 110 && Math.abs(o[1] - y) < 30)) continue; placed.push([q[0], y]);
      const title = `${town.tribe}’s ${W.TIERS[town.tier]}`, sub = town.n ? `${town.n} people` : 'empty';
      c.font = '700 14px system-ui'; c.lineWidth = 4; c.strokeStyle = '#060818cc'; c.strokeText(title, q[0], y); c.fillStyle = `hsl(${town.hue} 90% 84%)`; c.fillText(title, q[0], y);
      if (!close) { c.font = '12px system-ui'; c.strokeText(sub, q[0], y + 15); c.fillStyle = '#fff'; c.fillText(sub, q[0], y + 15); }
    }
  }
}
// the one thing most on their mind, if anything stands out
function onMind(m) {
  const x = m.mind.in, act = w.t - m.actT < 2.5 ? m.act : null;
  if (act === 'idea') return ['💡'];
  if (m.foundAt && w.t - m.foundAt < 3) return ['🔮'];
  if (m.job && w.t - m.job.t < 1.2 && (m.carry || act === 'build')) return ['🔨'];
  if (act === 'wave') return ['🤷'];
  if (act === 'heal') return ['🌿'];
  if (act === 'love') return ['❤️'];
  if (act === 'sick' || m.sick > w.t) return ['🤢'];
  if (x[7] > 0.3 || x[8] > 0.3 || x[9] > 0.3) return ['❗'];
  if (m.recall) return ['', D.BERRY[m.recall.c]];
  if (x[25] > 0.35) return ['👀'];
  if (m.e < 0.2) return ['🤤'];
  return null;
}
function label(m, S) {
  const q = proj(at(m)); ctx.font = '700 14px system-ui'; ctx.lineWidth = 4; ctx.strokeStyle = '#060818cc'; ctx.strokeText(m.name, q[0], q[1] + S * 0.9 + 12); ctx.fillStyle = '#fff'; ctx.fillText(m.name, q[0], q[1] + S * 0.9 + 12);
}

// ---------- sound: every word has its own little call ----------
let AC = null, sndOn = store.get('motes.snd') !== '0', heardUpTo = 0;
const NOTE = [330, 392, 440, 494, 523, 587, 659, 784];
function audio() { if (!sndOn) return null; try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (_) {} return AC; }
function tone(f, to, len, type, vol, when = 0) {
  const a = audio(); if (!a) return; const o = a.createOscillator(), g = a.createGain(), at = a.currentTime + when;
  o.type = type; o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(to, at + len);
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  o.connect(g).connect(a.destination); o.start(at); o.stop(at + len + 0.02);
}
const say = (word, vol, pitch = 1) => { const f = NOTE[word] * pitch; tone(f, f * (word & 1 ? 1.25 : 0.82), 0.09, 'triangle', vol); tone(f * (word & 2 ? 1.5 : 1.12), f * 1.1, 0.11, 'sine', vol * 0.8, 0.095); };
const fanfare = () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f * 1.01, 0.22, 'triangle', 0.05, i * 0.09));
let beatAt = 0, beats = 0;
function chatter() {
  if (!sndOn || !AC || cam.R < 900) return;
  if (performance.now() - beatAt > 330) {
    beatAt = performance.now(); beats++;
    if (!paused && w.people.some(m => { if (!(m.drum > w.t)) return false; const q = proj(m.p); return q[2] > 0.5 && Math.hypot(q[0] - cx, q[1] - cy) < Math.max(W_, H_) * 0.5; })) tone(beats % 4 ? 150 : 105, 60, 0.13, 'sine', beats % 4 ? 0.05 : 0.09);
  }
  for (const v of w.voices) {
    if (v.t <= heardUpTo || !v.id) continue; heardUpTo = v.t;
    const q = proj(v.p), d = Math.hypot(q[0] - cx, q[1] - cy); if (q[2] < 0.5 || d > Math.max(W_, H_) * 0.5) continue;
    const m = w.byId.get(v.id); say(v.word, 0.045 * (1 - d / Math.max(W_, H_)), 1.7 - (m ? m.mind.g.size * 0.6 : 0.6)); break;
  }
}
const buzz = p => { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(p); } catch (_) {} };

// ---------- get the app: a small card in a browser tab, never inside the installed app ----------
const GET = (() => {
  const ua = navigator.userAgent, SKIP = 14 * 864e5, YEAR = 365 * 864e5;
  const standalone = () => matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true;
  const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const inApp = /FBAN|FBAV|Instagram|Line\/|MicroMessenger|; wv\)/.test(ua);
  const SHARE = '<svg viewBox="0 0 24 24" fill="none" stroke="#6ab4ff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M8 7l4-4 4 4M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>';
  let ev = null, shown = false;
  const hidden = () => +store.get('motesx.install') > Date.now() - SKIP;
  const steps = `<ol><li>Tap ${SHARE} <b>Share</b> at the bottom of Safari</li><li>Scroll and tap <b>Add to Home Screen</b></li><li>Tap <b>Add</b></li></ol>`;
  const close = remember => {
    const e = $('install'); e.classList.remove('show'); shown = false;
    setTimeout(() => { if (!e.classList.contains('show')) e.style.display = 'none'; }, 400);
    if (remember) store.set('motesx.install', String(Date.now()));
  };
  async function install() {
    if (!ev) return;
    const e = ev; ev = null; e.prompt();
    try {
      const r = await e.userChoice;
      if (r.outcome === 'accepted') { store.set('motesx.install', String(Date.now() + YEAR)); close(false); toast('Installed. Look for Motes X on your home screen.', 5000); } else close(true);
    } catch (_) { close(true); }
  }
  function show() {
    if (shown || standalone() || inApp || hidden() || !(ev || ios)) return false;
    shown = true; const e = $('install');
    e.innerHTML = `<img src="icon-192.png" alt=""><div class="t"><b>Get the app</b>${ev ? 'Opens full screen, like a real app, and keeps going without a connection.<div class="row2"><button class="warm" id="iGet">Install</button><button id="iNo">Not now</button></div>' : 'Add it to your home screen: full screen, like a real app.' + steps}</div><button class="x" id="iX" aria-label="Close">✕</button>`;
    e.style.display = 'flex'; requestAnimationFrame(() => requestAnimationFrame(() => e.classList.add('show')));
    $('iX').onclick = () => close(true);
    if (ev) { $('iGet').onclick = install; $('iNo').onclick = () => close(true); }
    return true;
  }
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ev = e; });
  addEventListener('appinstalled', () => { ev = null; store.set('motesx.install', String(Date.now() + YEAR)); close(false); });
  // wait until they have had a little time with the world and nothing else is on screen
  let tries = 0;
  const timer = setInterval(() => {
    if (standalone() || ++tries > 120 || (tries > 1 && hidden())) return clearInterval(timer);
    if (tries < 2 || $('intro').style.display === 'flex' || page || mindOpen || selId || performance.now() - toastAt < 6000 || $('toast').classList.contains('show')) return;
    if (show()) clearInterval(timer);
  }, 5000);
  const edge = /Edg\//.test(ua), firefox = /Firefox|FxiOS/.test(ua), android = /Android/.test(ua), safariMac = /Safari/.test(ua) && !/Chrome|Chromium|CriOS|FxiOS|Edg/.test(ua) && !ios;
  // what to tell this particular browser, in the fewest words
  const how = () => standalone() ? '<p class="dim">This is the installed app.</p>'
    : ev ? '<p class="dim">Opens full screen, like a real app, and keeps going without a connection.</p><button class="big warm" id="sInstall">📲 Install Motes X</button>'
    : ios ? `<p class="dim">Add it to your home screen: full screen, like a real app. (In Chrome or Firefox the Share button is at the top right. Any other browser: open this link in Safari.)</p>${steps}`
    : firefox && !android ? '<p class="dim">Firefox on a computer cannot install web apps. Open this same link in Chrome or Edge and click the install button in the address bar (or the ⋮ menu, then Install Motes X).</p>'
    : safariMac ? '<p class="dim">In Safari choose <b>File</b>, then <b>Add to Dock</b>. It opens as its own app.</p>'
    : android || firefox ? '<p class="dim">Open your browser’s menu (⋮) and tap <b>Install app</b> or <b>Add to Home screen</b>.</p>'
    : `<p class="dim">Click the install button at the right end of the address bar, or open the ⋮ menu and choose <b>${edge ? 'Apps, then Install Motes X' : 'Cast, save and share, then Install Motes X'}</b>. It opens in its own window and works offline.</p>`;
  return {
    install,
    show: () => show(),
    ready: () => !!ev,
    app: standalone,
    how,
    settings: how,
  };
})();

// ---------- messages ----------
let toastT = 0, newsSeen = 0, toastAt = 0, toastItem = null;
function toast(html, ms = 4200, item = null) {
  const el = $('toast'); toastItem = item;
  el.innerHTML = item ? `<span>${html}</span><button class="go">Show</button>` : `<span>${html}</span>`;
  el.classList.add('show'); el.classList.toggle('tap', !!item); clearTimeout(toastT); toastAt = performance.now(); toastT = setTimeout(() => el.classList.remove('show', 'tap'), ms);
}
$('toast').onclick = () => { if (!toastItem) return; const n = toastItem; $('toast').classList.remove('show', 'tap'); toastItem = null; visit(n.p, n.id); };
let pin = null;
function visit(p, id) {
  const m = id && w.byId.get(id); pin = { p: p.slice(), at: performance.now() };
  closePage(); closeMind();
  selId = m ? m.id : 0; follow = !!m; goTo(m ? m.p : p, R_NEAR()); renderCard(); if (m) hold();
}
const BIG = new Set(['evo', 'kind', 'season', 'first', 'drama', 'fav']);
function news() {
  if ($('intro').style.display === 'flex' || page || w.drive || performance.now() - toastAt < 14000) return;
  // only the things worth interrupting you for; the rest is in The story
  const waiting = w.news.filter(n => n.t > newsSeen && BIG.has(n.kind)); if (!waiting.length) return;
  const n = waiting.find(n => n.kind === 'evo' || n.kind === 'first') || waiting[waiting.length - 1];
  newsSeen = n.t;
  if (n.kind === 'evo' || n.kind === 'kind') { fanfare(); buzz([12, 40, 12]); }
  else if (n.kind === 'drama' || n.kind === 'fav') buzz(n.kind === 'fav' ? [30, 50, 30] : [20, 40, 20]);
  toast(esc(n.text), 6000, n.p ? n : null);
}

// ---------- the card: who is this, and what are they up to ----------
let saidAt = 0, wordsShown = '', cardMin = store.get('motesx.more') !== '1';
const O = (m, n) => m.mind.out[B.ACTS.indexOf(n)];
function doing(m) {
  const act = w.t - m.actT < 2 ? m.act : null;
  if (m.asleep) return m.sick > w.t ? 'Asleep, sick with a fever.' : m.roof ? 'Asleep in a hut.' : 'Asleep.';
  if (m.drum > w.t) return 'Drumming by the fire.';
  const used = m.using && w.t - m.using.t < 1.6 ? m.using.k : null;
  if (used) return { spear: 'Fighting a prowler with a spear.', medicine: 'Tending a hurt friend.', basket: 'Using a basket.', raft: 'Pushing a raft out to sea.', lantern: 'Sending up a lantern.', stones: 'Raising a standing stone.', drum: 'Drumming by the fire.', wave: 'Swinging a tool at nothing.' }[used];
  if (m.dance > w.t) return 'Dancing.';
  const job = m.job && w.t - m.job.t < 1.2 ? m.job : null, wn = job ? W.WORKS[job.k].name : '';
  if (m.foundAt && w.t - m.foundAt < 3) return 'Found something strange!';
  if (act === 'build' && m.litAt === m.actT) return 'Just lit a fire.';
  if (act === 'pick' && m.carry?.wood) return 'Gathering wood.';
  if (act === 'pick' && m.carry?.stone) return 'Collecting stone.';
  if (m.seekingWood && !m.carry && !act) return 'Looking for firewood.';
  if (act === 'build' && job) return `Working on the ${wn}.`;
  if (job && m.carry && (m.carry.wood || m.carry.stone)) return `Carrying ${job.mat} to the ${wn}.`;
  if (job && !m.carry && !act) return `Off to get ${job.mat} for the ${wn}.`;
  if (act === 'hit' && m.foeAt && w.t - m.foeAt < 2) return 'Fighting a rival over berries.';
  if (m.sick > w.t && !act) return 'Sick with a fever.';
  if (act) return { idea: 'Has just had an idea!', pick: 'Putting a berry by for later.', eat: 'Eating.', sick: 'Feeling sick from those berries.', share: 'Sharing a meal.', hit: 'Fighting a prowler.', build: 'Building.', love: 'In love.', happy: 'Happy about you.', hurt: 'Hurting.', heal: 'Tending a hurt friend.' }[act] || 'Busy.';
  if (m.refuge === 'escape') return 'Looking for cover from a prowler.';
  if (m.refuge === 'warm') return 'Looking for warmth.';
  if (m.byFire && !m.wet && m.v < 0.01) return 'Resting by the fire.';
  const top = B.why(m.mind, Math.abs(O(m, 'turn')) > 0.35 ? B.ACTS.indexOf('turn') : B.ACTS.indexOf('walk'), 4);
  const names = [...new Set(top.map(x => x.name))];
  const has = k => names.some(n => n.startsWith(k));
  if (m.wet) return m.raft ? 'Out on a raft.' : B.has(m.mind.g, 'swim') ? 'Swimming.' : 'Struggling in the water.';
  if (has('hunter')) return 'Getting away from a prowler.';
  if (m.recall) return `Going back to where they remember ${B.COLORS[m.recall.c]} berries.`;
  if (m.carry?.stone) return 'Carrying a stone.';
  if (m.carry) return m.carry.wood ? 'Carrying a stick.' : 'Carrying a berry home to plant.';
  if (has('"danger"')) return 'Heard a warning, and is leaving.';
  if (has('"food"')) return 'Heard that there is food, and is going to see.';
  if (has('your')) return 'Looking for you.';
  if (has('berry')) return 'Heading for berries.';
  if (has('water')) return 'Steering clear of the water.';
  if (has('home')) return 'Heading home.';
  if (has('friend')) return 'Going to see a friend.';
  return m.e < 0.4 ? 'Hungry, and searching.' : 'Wandering.';
}
const SKILL_ICON = { fire: '🔥', hut: '🛖', farm: '🌱', ...Object.fromEntries(W.IDEAS.map(i => [i.key, i.icon])) };
const SKILL_WORD = { fire: 'fire', hut: 'homes', farm: 'planting', spear: 'spears', basket: 'baskets', raft: 'rafts', drum: 'drumming', lantern: 'lanterns', stones: 'stones', medicine: 'medicine' };
// on the card, someone who knows a lot is shown with just the pictures so they do not fill the screen
const skillChips = (m, short) => [...m.skills].map(k => `<span class="chip" title="${W.SKILLS[k]}">${SKILL_ICON[k]}${short && m.skills.size > 3 ? '' : ' ' + SKILL_WORD[k]}</span>`).join('');
const handy = m => m.hits >= 4 && m.hits >= m.misses;
const bondChips = m => {
  const pr = m.pair && w.byId.get(m.pair), foe = m.foe && w.t - (m.foeAt || -1e9) < W.DAY * 2 && w.byId.get(m.foe);
  return (pr ? `<span class="chip" style="border-color:#ff8fb8">💞 ${esc(pr.name)}</span>` : '') + (foe ? `<span class="chip" style="border-color:#ff6b5a">⚔️ rival: ${esc(foe.name)}</span>` : '')
    + (m.heroic ? `<span class="chip" style="border-color:#ffd34d">🦸 ${m.heroic === 1 ? 'a hero' : m.heroic + ' heroic moments'}</span>` : '') + (m.sick > w.t ? '<span class="chip" style="border-color:#8bea5a">🤒 fever</span>' : '');
};
const workChips = m => (m.built >= 2 ? `<span class="chip" style="border-color:#e0a050">🔨 built ${m.built}</span>` : '') + (m.keep && m.keep.length ? `<span class="chip" style="border-color:#b78cff" title="things they found">${m.keep.map(k => W.FINDS[k].icon).join('')}</span>` : '');
const starChip = m => m.mind.g.star ? '<span class="chip" style="border-color:#ffd34d">⭐ super mote</span>' : '';
const handyChip = m => handy(m) ? '<span class="chip" style="border-color:#ffd34d">🛠️ handy</span>' : '';
const traitChips = g => B.traitList(g.traits).map(t => `<span class="chip" style="border-color:${TRAIT_COLOR[t.key]}">${t.name}</span>`).join('');
function renderCard() {
  const el = $('card'), m = selId && w.byId.get(selId);
  const carried = lifting && w.byId.get(lifting), bar = $('carry');
  bar.style.display = carried && !DIR.on && !w.drive && !mindOpen && !sheetOpen && $('page').style.display !== 'flex' ? 'flex' : 'none';
  if (carried) $('carryText').innerHTML = `✋ You are holding <b>${esc(carried.name)}</b>. Move the world, then tap where to put them down.`;
  if (!m || tool !== 'look' || DIR.on || w.drive || mindOpen || lifting || $('page').style.display === 'flex') { el.style.display = 'none'; return; }
  el.style.display = 'block';
  if (el.dataset.id !== String(selId)) {
    el.dataset.id = selId; el.dataset.chips = '';
    el.innerHTML = `<h3><span style="background:${D.skin(m.mind.g.hue)}"></span><b></b><button class="x" data-a="fav" aria-label="Favourite"></button><button class="x" data-a="x" aria-label="Close">✕</button></h3><div class="dim sub" data-s="sub"></div><div class="now" data-s="now"></div><div class="bar"><i data-s="e"></i></div>
      <div class="btns"><button data-a="drive" class="drivebtn">🎮 Drive</button><button data-a="mind">🧠 Mind</button><button data-a="follow"></button><button data-a="min" class="narrow" aria-label="More">⋯</button></div>
      <div data-s="more"><div class="btns"><button data-a="pet">🤗 Pet</button><button data-a="scold">😠 Scold</button><button data-a="lift">✋ Move</button></div><div class="btns"><button data-a="family">🌳 Family</button><button data-a="gift">🎁 Gift</button></div><div class="dim sub" data-s="facts"></div><div data-s="traits"></div></div>`;
  }
  el.querySelector('h3 b').textContent = m.name;
  const s = k => el.querySelector(`[data-s="${k}"]`);
  el.classList.toggle('min', cardMin); el.querySelector('[data-a="min"]').classList.toggle('on', !cardMin);
  s('sub').textContent = `${m.tribe ? m.tribe + '’s tribe · ' : ''}${(m.age / W.DAY).toFixed(1)} days old`;
  s('facts').textContent = `Generation ${m.gen} · ${plural(m.mind.g.n, 'neuron', 'neurons')} · ${plural(m.kids, 'child', 'children')}`;
  const chips = starChip(m) + bondChips(m) + workChips(m) + skillChips(m, true) + handyChip(m) + traitChips(m.mind.g); if (el.dataset.chips !== selId + chips) { el.dataset.chips = selId + chips; s('traits').innerHTML = chips; }
  s('e').style.width = Math.round(m.e * 100) + '%';
  if (el.dataset.said !== String(selId) || performance.now() - saidAt > 1300) { el.dataset.said = selId; saidAt = performance.now(); s('now').textContent = doing(m); }
  const fb = el.querySelector('[data-a="follow"]'); fb.textContent = follow ? '📍 Following' : '📍 Follow'; fb.classList.toggle('on', follow);
  el.querySelector('[data-a="fav"]').textContent = m.fav ? '★' : '☆';
}
$('carryNo').onclick = () => { if (lifting) { lifting = 0; toast('Never mind. They stay where they are.', 2000); renderCard(); } };
$('card').onclick = e => {
  const a = e.target.closest('[data-a]')?.dataset.a, m = w.byId.get(selId); if (!a) return;
  if (a === 'x' || !m) { selId = 0; follow = false; }
  else if (a === 'mind') return openMind();
  else if (a === 'family' || a === 'gift') return openPage(a);
  else if (a === 'min') { cardMin = !cardMin; store.set('motesx.more', cardMin ? '0' : '1'); }
  else if (a === 'drive') return startDrive(m);
  else if (a === 'follow') { follow = !follow; if (follow) goTo(m.p, Math.max(cam.R, R_NEAR())); else cam.goalC = null; }
  else if (a === 'fav') m.fav = !m.fav;
  else if (a === 'lift') startLift(m);
  else if (a === 'pet') { W.youPet(w, m); tone(620, 990, 0.18, 'sine', 0.08); buzz(14); toast(`${esc(m.name)} liked that. Whatever they were just doing, they will do more of.`); }
  else if (a === 'scold') { W.youScold(w, m); tone(240, 120, 0.18, 'sawtooth', 0.05); buzz([20, 40, 20]); toast(`${esc(m.name)} flinches. Whatever they were just doing, they will do less of.`); }
  renderCard();
};

function startLift(m) { lifting = m.id; follow = false; cam.goalC = null; hold(); }
// if the one you were with dies, say so
let kept = null;
function farewell() {
  const m = selId && w.byId.get(selId);
  if (m) { kept = m; return; }
  if (selId && kept && kept.id === selId) { toast(`${esc(kept.name)} died${kept.cause ? ' of ' + esc(kept.cause) : ''}. ${kept.kids ? `${kept.kids} ${kept.kids === 1 ? 'child carries' : 'children carry'} on.` : ''}`, 6000); selId = 0; follow = false; closeMind(); }
}

// ---------- speaking their language ----------
const TOUCH = [['feed', '🫐', 'Feed'], ['speak', '💬', 'Speak'], ['zap', '⚡', 'Zap'], ['drop', '🐣', 'Drop']];
const quickRow = () => `<div class="quick">${TOUCH.map(t => `<button data-q="${t[0]}" class="${tool === t[0] ? 'on' : ''}"><i>${t[1]}</i>${t[2]}</button>`).join('')}</div>`;
function renderWords() {
  const el = $('words');
  if (sheetOpen) { el.style.display = 'none'; wordsShown = ''; return; }
  if (tool === 'grab') {
    el.style.display = 'block';
    const html = `<p class="dim" style="margin:0">✋ <b>Grab</b>: touch someone and drag to carry them. Let go to put them down. Drag the ground to look around.</p>`;
    if (html !== wordsShown) el.innerHTML = wordsShown = html; return;
  }
  if (tool === 'feed' || tool === 'zap') {
    el.style.display = 'block';
    const html = `${quickRow()}<p class="dim">${tool === 'feed' ? 'Tap the ground to drop good berries.' : 'Tap the ground to strike. Prowlers fear it, and so does everyone.'}</p>`;
    if (html !== wordsShown) el.innerHTML = wordsShown = html; return;
  }
  if (tool === 'drop') {
    el.style.display = 'block';
    const html = `${quickRow()}<p class="dim">Pick one, then tap the ground.</p><div class="row three">${DROPS.map(d => `<button data-d="${d[0]}" class="${d[0] === dropKind ? 'on' : ''}">${d[1]} ${d[2]}</button>`).join('')}</div><p class="dim" style="margin:8px 0 0">${DROPS.find(d => d[0] === dropKind)[3]}.</p>${canUndo() ? '<button data-undo="1" style="margin-top:8px;width:100%;min-height:44px;font-size:15px">↶ Undo that drop</button>' : ''}`;
    if (html !== wordsShown) el.innerHTML = wordsShown = html; return;
  }
  if (tool !== 'speak') { el.style.display = 'none'; wordsShown = ''; return; }
  const here = nearestVillage(), mean = k => { const i = here ? here.words.indexOf(k) : -1; return i < 0 ? '' : B.MEANINGS[i]; };
  el.style.display = 'block';
  const html = `${quickRow()}<p class="dim">${here ? `What ${esc(here.name)}'s people mean by each word.` : 'Go near some people to hear what words mean to them.'} Say a word, then tell them what it means.</p><div class="row">${B.WORDS.map((s, k) => `<button data-w="${k}" class="${k === lastWord ? 'on' : ''}">${s}<span>${mean(k)}</span></button>`).join('')}</div>
    <p class="dim" style="margin:10px 0 6px">What did you mean?</p><div class="row three"><button data-m="0">🫐 Food</button><button data-m="1">⚡ Danger</button><button data-m="2">🤗 Come</button></div>`;
  if (html !== wordsShown) el.innerHTML = wordsShown = html;
}
const nearestVillage = () => villages.filter(v => W.dist(v.p, cam.c) < 0.45).sort((a, b) => W.dist(a.p, cam.c) - W.dist(b.p, cam.c))[0];
let lastSpoke = null;
function speakAt(k, p) {
  lastWord = k; audio(); say(k, 0.13, 0.75); buzz(12);
  const r = W.youSay(w, k, p); lastSpoke = r.heard ? { k, p: p.slice(), t: w.t } : null;
  toast(!r.heard ? 'Nobody is close enough to hear you.' : `${r.heard} heard “${B.WORDS[k]}”. ${r.understood ? `${r.understood} of them have a meaning for it. Tell them what you meant.` : 'It means nothing to them yet. Tell them what you meant: Food, Danger or Come.'}`);
  renderWords();
}
// the meaning goes right after the word, with no need to change tools
function meant(k) {
  if (!lastSpoke || w.t - lastSpoke.t > 8) return toast('Say a word near them first. Then tell them what it meant.');
  const word = B.WORDS[lastSpoke.k], p = lastSpoke.p; audio(); buzz(12);
  if (k === 0) { const n = W.youFeed(w, p); tone(420, 700, 0.12, 'sine', 0.07); toast(n ? `${n} heard “${word}” and then saw food. They are learning that it means food.` : `Nobody close enough saw the food. Say “${word}” nearer to them.`); }
  else if (k === 1) { const n = W.youWarn(w, p); tone(900, 60, 0.4, 'sawtooth', 0.08); toast(n ? `${n} heard “${word}” and then saw lightning. They are learning that it means danger.` : `Nobody close enough saw it. Say “${word}” nearer to them.`); }
  else { const n = W.youCall(w, p); tone(520, 780, 0.18, 'triangle', 0.07); toast(n ? `${n} heard “${word}” and are coming to you. Pet them when they arrive and it means come.` : `Nobody close enough heard it. Say “${word}” nearer to them.`); }
}
$('words').onclick = e => { const q = e.target.closest('[data-q]'); if (q) { audio(); return setTool(q.dataset.q); } if (e.target.closest('[data-undo]')) { if (canUndo()) { const n = W.youUndoDrop(w, lastDrop.undo); selId = 0; tone(700, 300, 0.2, 'sine', 0.06); buzz(14); toast(n === 1 ? 'Taken back. It never happened.' : `Taken back. ${n} gone, as if they never came.`); } lastDrop = null; wordsShown = ''; renderWords(); renderCard(); return; } const db = e.target.closest('[data-d]'); if (db) { dropKind = db.dataset.d; audio(); return renderWords(); } const mb = e.target.closest('[data-m]'); if (mb) return meant(+mb.dataset.m); const b = e.target.closest('[data-w]'); if (!b) return; const m = selId && w.byId.get(selId); speakAt(+b.dataset.w, m ? m.p : cam.c); };

// ---------- tools and touch ----------
// ---------- powers: one sheet, four tabs. Everything in it either acts where the cross is, or on the village named at the top ----------
let sheetOpen = false, sheetTab = 'help', sheetMsg = '', sheetShown = '';
const POWER_TABS = [['help', '🫐', 'Help'], ['land', '🌦️', 'World'], ['town', '🏘️', 'Villages'], ['bad', '⚡', 'Trouble']];
const ptile = (attr, icon, title, note) => `<button class="big" ${attr}><span class="pi">${icon}</span><b>${title}</b><small>${note}</small></button>`;
function openSheet(tab) {
  if (w.drive) stopDrive(); closePage(); closeMind(); sheetOpen = true; if (tab) sheetTab = tab; sheetMsg = '';
  if (isTouch(tool)) tool = 'look';
  hold(); paintDock(); renderWords(); renderCard(); renderSheet(true);
}
function closeSheet(quiet) { if (!sheetOpen) return; sheetOpen = false; $('sheet').style.display = 'none'; $('reticle').style.display = 'none'; sheetShown = ''; if (!quiet) { paintDock(); renderWords(); } }
function renderSheet(force) {
  const el = $('sheet'); if (!sheetOpen) return;
  const place = sheetTab === 'land' || sheetTab === 'bad';
  $('reticle').style.display = place ? 'block' : 'none';
  if (sheetTab === 'town' && !force && document.activeElement?.tagName === 'SELECT') return;
  let body = '';
  if (sheetTab === 'help') {
    body = `<p class="where dim">Pick one. Then tap the ground where you want it.</p><div class="tiles">
      ${ptile('data-tool="feed"', '🫐', 'Feed', 'Drop good berries')}${ptile('data-tool="speak"', '💬', 'Speak', 'Say a word, then tell them what it means')}
      ${ptile('data-tool="drop"', '🐣', 'New life', 'Strangers, wild ones, a super mote')}${ptile('data-tool="grab"', '✋', 'Grab', 'Pick someone up and carry them')}</div>`;
  } else if (sheetTab === 'land') {
    body = `<p class="where dim">These act at the <b>cross</b> in the middle of the screen. Move the world to aim.</p><div class="tiles">
      ${ptile('data-shake="rain"', '🌧️', 'Rain', 'Bushes fill up')}${ptile('data-shake="dry"', '☀️', 'Drought', 'Bushes wither')}
      ${ptile('data-shake="grove"', '🌳', 'Grove', 'New berry bushes')}${ptile('data-shake="scatter"', '🔮', 'Strange finds', 'Who goes looking?')}
      ${ptile('data-shake="land"', '🍂', 'Turn the land', 'A new poison berry')}</div>`;
  } else if (sheetTab === 'town') {
    const groups = W.dialects(w).sort((a, b) => W.dist(a.p, cam.c) - W.dist(b.p, cam.c));
    body = groups.length ? `<p class="where dim">Choose a village, then what to do for it.</p>
      <select id="sheetVillage" aria-label="Choose a village">${groups.map(v => `<option value="${v.key}">${esc(v.name)}’s village · ${v.n} people</option>`).join('')}</select>
      <div class="tiles">${ptile('data-power="restore"', '💛', 'Restore', 'Heal, cure and feed')}${ptile('data-shake="plan"', '🏗️', 'Start a project', 'Their next build, now')}
      ${ptile('data-power="pump"', '💧', 'Wind pump', 'They build it. Beats drought')}${ptile('data-power="harvest"', '🌱', 'Farming', 'Plant and store food')}
      ${ptile('data-power="care"', '🌿', 'Medicine', 'Treat the sick')}${ptile('data-power="coast"', '🛶', 'Seafaring', 'Rafts and baskets')}
      ${ptile('data-power="advanced"', '✦', 'Teach it all', 'Every idea at once')}</div>`
      : '<p class="where dim">Village powers need five people living near one another.</p>';
  } else {
    body = `<p class="where dim">These act at the <b>cross</b> in the middle of the screen.</p><div class="tiles">
      ${ptile('data-shake="prey"', '🐺', 'Prowlers', 'Two hungry ones')}${ptile('data-shake="alpha"', '👹', 'The alpha', 'One huge one')}
      ${ptile('data-shake="storm"', '⛈️', 'Storm', 'Lightning all round')}${ptile('data-tool="zap"', '⚡', 'Lightning', 'Tap the ground to strike')}
      ${ptile('data-shake="comet"', '☄️', 'Comet', 'A crater, and ideas')}${ptile('data-shake="plague"', '☠️', 'Plague', 'A fever goes round')}</div>`;
  }
  const html = `<div class="tabs">${POWER_TABS.map(([k, i, n]) => `<button data-tab="${k}" class="${k === sheetTab ? 'on' : ''}"><i>${i}</i>${n}</button>`).join('')}</div><div class="scroll">${body}<p class="res" role="status">${esc(sheetMsg)}</p></div>`;
  el.style.display = 'flex';
  if (html !== sheetShown || force) { const keep = el.querySelector('.scroll')?.scrollTop || 0, sel = el.querySelector('select')?.value; el.innerHTML = sheetShown = html; const s = el.querySelector('select'); if (s && sel) s.value = sel; const sc = el.querySelector('.scroll'); if (sc && !force) sc.scrollTop = keep; }
}
function doShake(k, at) {
  const here = (at || cam.c).slice(); closeSheet(); fanfare(); buzz([20, 40, 20]);
  if (k === 'prey') { W.youSendPrey(w, here); toast('Two prowlers have come. Watch what they do.'); }
  else if (k === 'land') { W.youTurnLand(w); toast('The land has turned. A different berry is poison now.'); }
  else if (k === 'plan') { const r = W.youPlan(w, here); toast(!r ? 'No town close enough. Go near one.' : r.already ? `They are already busy with a ${W.WORKS[r.work.kind].name}.` : `${esc(r.work.tribe)}’s camp starts on a ${W.WORKS[r.work.kind].name}.`); }
  else if (k === 'scatter') { W.youScatter(w, here); toast('Strange things have turned up all round here.'); }
  else if (k === 'alpha') toast(W.youSendAlpha(w, here) ? 'The alpha prowler has come. Watch what it does.' : 'There is already an alpha prowler out there.');
  else if (k === 'storm') { W.youStorm(w, here); tone(120, 50, 1.4, 'sawtooth', 0.07); toast('A storm. Lightning, and the bushes fill up.'); }
  else if (k === 'comet') { W.youComet(w, here); tone(900, 90, 2.3, 'sine', 0.05); toast('A comet is coming. Step back.'); }
  else if (k === 'plague') { const n = W.youPlague(w, here); toast(n ? `A fever starts in ${plural(n, 'person', 'people')}. Watch it go round.` : 'Nobody is close enough to catch it. Go near some people.'); }
  else if (k === 'rain') { const n = W.youRain(w, here); toast(n ? `It rains. ${plural(n, 'bush', 'bushes')} fill up.` : 'It rains, but there are no bushes here.'); }
  else if (k === 'dry') { const n = W.youDrought(w, here); toast(n ? `Drought. ${plural(n, 'bush', 'bushes')} wither.` : 'No unprotected bushes here.'); }
  else { const n = W.youGrove(w, here); toast(n ? 'A new grove has sprouted.' : 'There is no room for more here.'); }
  newsSeen = w.t; save();
}
$('sheet').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; audio();
  if (b.dataset.tab) { sheetTab = b.dataset.tab; sheetMsg = ''; return renderSheet(true); }
  if (b.dataset.tool) { const t = b.dataset.tool; closeSheet(true); return setTool(t); }
  if (b.dataset.power) {
    const sel = $('sheet').querySelector('select'), result = W.villagePower(w, Number(sel?.value), b.dataset.power);
    if (result.error) { sheetMsg = result.error; return renderSheet(true); }
    fanfare(); buzz([18, 35, 18]); newsSeen = w.t; closeSheet(); setTool('look'); visit(result.p, 0); toast(esc(result.text), 5000); save(); return;
  }
  if (b.dataset.shake) {
    const sel = $('sheet').querySelector('select'), v = b.dataset.shake === 'plan' && sel && W.dialects(w).find(o => String(o.key) === sel.value);
    doShake(b.dataset.shake, v ? v.p : null);
  }
};

const DROPS = [['new', '👶', 'New life', 'Three strangers with fresh minds'], ['wild', '🌀', 'Wild one', 'A strange body and a big, odd brain'], ['super', '⭐', 'Super', 'A super mote: a giant brain, every gift, every idea']];
let dropKind = 'new', lastDrop = null;
const canUndo = () => lastDrop && performance.now() - lastDrop.at < 90000 && lastDrop.undo.ids.some(id => w.byId.has(id));
let lastTouch = 'feed';
const isTouch = t => TOUCH.some(q => q[0] === t);
function setTool(t) {
  lifting = 0; closeMind();
  if (t === 'powers') { if (sheetOpen) closeSheet(); else openSheet(); return; }
  closeSheet(true);
  if (t === 'drive') return startDrive();
  if (t === 'globe') { follow = false; selId = 0; cam.goalC = null; goTo(cam.c, cam.R < 900 ? R_NEAR() : R_MIN()); t = 'look'; }
  tool = t; if (isTouch(t)) lastTouch = t;
  paintDock();
  if (t !== 'look' && cam.R < 900) goTo(cam.c, R_NEAR());
  wordsShown = ''; renderWords(); renderCard();
}
function paintDock() { for (const b of $('dock').children) b.classList.toggle('on', b.dataset.t === (sheetOpen || isTouch(tool) ? 'powers' : tool === 'globe' ? 'look' : tool)); }
$('dock').onclick = e => { const b = e.target.closest('[data-t]'); if (b) { audio(); setTool(b.dataset.t); } };

function personAt(sx, sy) {
  let best = null, bd = Math.max(30, cam.R * 0.011);
  for (const m of w.people) { const q = proj(at(m)); if (q[2] < 0.2) continue; const d = Math.hypot(q[0] - sx, q[1] - cam.R * 0.006 - sy); if (d < bd) { bd = d; best = m; } }
  return best;
}
// whatever building is under the finger, and what it is for
function buildingAt(sx, sy) {
  if (cam.R < 900) return null;
  const U = cam.R * 0.0085; let best = null, bd = 1e9;
  const test = (o, kind) => {
    const q = proj(o.p); if (q[2] < 0.3) return; const [wide, tall] = kind === 'wall' ? [1, 1] : SITE[kind], dx = Math.abs(sx - q[0]) / (U * wide), dy = (q[1] - sy) / U;
    if (dx > 1.15 || dy < -0.7 || dy > tall + 0.4) return; const d = Math.hypot(sx - q[0], sy - (q[1] - U * tall / 2)); if (d < bd) { bd = d; best = { o, kind }; }
  };
  for (const h of w.huts) test(h, 'home');
  for (const f of w.fires) if (f.town) test(f, 'hearth');
  for (const o of w.works) if (o.kind !== 'wall') test(o, o.kind);
  return best;
}
function aboutBuilding({ o, kind }) {
  const def = W.WORKS[kind], town = w.towns.find(t => t.id === o.town), where = town ? `${esc(town.tribe)}’s ${W.TIERS[town.tier]}` : '';
  if (o.done === false) return `<b>${def.icon} ${def.name}, going up</b> in ${where}. Wood ${o.have.wood}/${o.need.wood}, stone ${o.have.stone}/${o.need.stone}.`;
  let more = '';
  if (town && (kind === 'hearth' || kind === 'hall')) { const next = W.nextStep(w, town); if (next) more = `<br>To become a ${next.name}: ${next.missing.join(', ')}.`; }
  return `<b>${def.icon} ${def.name}</b> · ${where}. ${def.does}${more}`;
}
function tap(sx, sy) {
  const p = unproj(sx, sy); if (!p) return;
  if (w.drive) { w.drive.to = p; pin = { p: p.slice(), at: performance.now() - 7600 }; return; }
  if (lifting) {
    const m = w.byId.get(lifting); if (!m) { lifting = 0; return renderCard(); }
    if (cam.R < 900) { goTo(p, R_NEAR()); return; }
    if (!W.youCarry(w, m, p)) return toast(`${esc(m.name)} cannot swim. Pick dry land.`);
    const g = gh(m); g.was = g.at = m.p; lifting = 0; selId = m.id; tone(300, 900, 0.25, 'sine', 0.07); buzz(18); toast(`${esc(m.name)} looks around.`); return renderCard();
  }
  if (cam.R < 900 && (tool === 'look' || tool === 'grab')) { follow = false; goTo(p, R_NEAR()); if (tool === 'grab') toast('Zoomed in. Now drag someone to carry them.', 2500); return; }
  if (tool === 'feed') { const n = W.youFeed(w, p); tone(420, 700, 0.12, 'sine', 0.07); buzz(10); if (n) toast(`${n} heard you say “${B.WORDS[lastWord]}” and then saw food. They are learning that it means food.`); return; }
  if (tool === 'zap') { W.youStrike(w, p); tone(900, 60, 0.4, 'sawtooth', 0.1); buzz([40, 20, 60]); return; }
  if (tool === 'speak') { speakAt(lastWord, p); return; }
  if (tool === 'drop') {
    const r = W.youDrop(w, p, dropKind), m = r.made[0]; if (r.full) return toast('The world is full. Wait for some to pass on.');
    lastDrop = { undo: r.undo, at: performance.now() }; wordsShown = ''; renderWords();
    tone(520, 1040, 0.3, 'sine', 0.08); buzz([20, 30, 20]); if (dropKind === 'super') fanfare();
    if (dropKind === 'new') toast(`${r.made.length} strangers arrived: ${r.made.map(m => esc(m.name)).join(', ')}. Nobody has told them anything yet.`);
    else { const tr = B.traitList(m.mind.g.traits).map(t => t.name); toast(dropKind === 'super' ? `⭐ ${esc(m.name)} is here. ${m.mind.g.n} neurons, ${tr.length} body gifts, every idea.` : `${esc(m.name)} is here: ${m.mind.g.n} neurons${tr.length ? ', ' + tr.join(', ') : ''}.`, 6000); }
    selId = m.id; renderCard(); return;
  }
  const best = personAt(sx, sy);
  if (best) {
    selId = best.id; hold(); tone(500, 760, 0.08, 'triangle', 0.05); if (follow || mindOpen) { follow = true; cam.goalC = best.p; }
    if (mindOpen) showMind(); else if (!store.get('motesx.mind')) toast('Tap <b>Mind</b> to see inside their head.');
    else if (!store.get('motesx.hold')) { store.set('motesx.hold', '1'); toast('Tip: tap ✋ <b>Grab</b>, then drag someone to carry them.', 5000); }
  } else {
    const h = w.hunters.find(h => { const q = proj(at(h)); return Math.hypot(q[0] - sx, q[1] - sy) < 34; });
    if (h) toast(h.alpha ? `The alpha prowler. ${h.kills ? 'It has killed ' + h.kills + '. ' : ''}It does not fear fire, and it remembers who hurt it.` : 'A prowler. It hunts the people, and fears fire.');
    const b = !h && buildingAt(sx, sy);
    if (b) { toast(aboutBuilding(b), 6500); tone(360, 520, 0.08, 'triangle', 0.04); }
    closeMind(); selId = 0; follow = false;
  }
  renderCard();
  if (best && !follow) keepInView(best);
}
// if the card would sit on top of whoever was just tapped, bring them out into the open
function keepInView(m) {
  const el = $('card'); if (el.style.display !== 'block') return;
  const q = proj(at(m));
  const hidden = sideways() ? q[0] + liftX - el.offsetWidth / 2 > el.offsetLeft - 30 : q[1] + liftY - Math.max(0, H_ / 2 - (el.offsetTop + 70) / 2) > el.offsetTop - 30;
  if (hidden) goTo(m.p);
}
const ptrs = new Map(); let down = null, pinch = null, holdT = 0, drag = null;
cv.addEventListener('contextmenu', e => e.preventDefault());
// hold a person, then drag them: they ride a little above your finger and stay where you let go
function startDrag() {
  if (!down || down.moved || ptrs.size !== 1 || (tool !== 'look' && tool !== 'grab') || w.drive || lifting || DIR.on || cam.R < 900 || page || mindOpen) return;
  const m = personAt(down.x, down.y); if (!m) return;
  drag = { m, last: m.p.slice() }; down.moved = true; selId = m.id; follow = false; cam.goalC = null; hold(); buzz(30); tone(380, 560, 0.1, 'sine', 0.06);
  W.youDrag(w, m, m.p); renderCard(); toast(`Holding ${esc(m.name)}. Let go to put them down.`, 2500);
}
function dragTo(x, y) {
  const p = unproj(x, y - 46); if (!p) return;
  const m = drag.m; if (!w.byId.has(m.id)) { drag = null; return; }
  if (W.youDrag(w, m, p)) { const g = gh(m); g.was = g.at = m.p; drag.last = m.p.slice(); }
}
function endDrag() {
  const m = drag.m; drag = null; if (!w.byId.has(m.id)) return;
  m.held = 0; w.fx.push({ k: 'lift', p: m.p.slice(), t: w.t }); tone(300, 900, 0.2, 'sine', 0.06); buzz(14); toast(`${esc(m.name)} looks around.`, 2200);
  const g = gh(m); g.was = g.at = m.p; m.home = m.p.slice(); renderCard();
}
cv.addEventListener('pointerdown', e => {
  try { cv.setPointerCapture(e.pointerId); } catch (_) {}
  ptrs.set(e.pointerId, [e.clientX, e.clientY]); cam.vx = cam.vy = 0; cam.goalR = null;
  if (DIR.on) DIR.pauseUntil = performance.now() + 9000;
  if (ptrs.size === 1) { down = { x: e.clientX, y: e.clientY, moved: false, at: performance.now(), lx: e.clientX, ly: e.clientY, lt: performance.now() }; clearTimeout(holdT); if (tool === 'grab') startDrag(); else holdT = setTimeout(startDrag, 300); }
  else { clearTimeout(holdT); const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), R: cam.R, mx: (a[0] + b[0]) / 2, my: (a[1] + b[1]) / 2 }; if (down) down.moved = true; }
});
cv.addEventListener('pointermove', e => {
  const was = ptrs.get(e.pointerId); if (!was) return;
  ptrs.set(e.pointerId, [e.clientX, e.clientY]);
  if (ptrs.size >= 2 && pinch) {
    const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    cam.R = clamp(pinch.R * d / Math.max(20, pinch.d), R_MIN(), R_MAX);
    if (!follow) { cam.goalC = null; pan(mx - pinch.mx, my - pinch.my); }
    pinch.mx = mx; pinch.my = my; return;
  }
  if (drag) { dragTo(e.clientX, e.clientY); return; }
  if (!down) return;
  if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 9) { down.moved = true; clearTimeout(holdT); }
  if (!down.moved) return;
  const now = performance.now(), dx = e.clientX - down.lx, dy = e.clientY - down.ly, dt = Math.max(8, now - down.lt) / 1000;
  if (w.drive) return;
  follow = false; cam.goalC = null; pan(dx, dy);
  cam.vx = cam.vx * 0.5 + dx / dt * 0.5; cam.vy = cam.vy * 0.5 + dy / dt * 0.5; down.lx = e.clientX; down.ly = e.clientY; down.lt = now;
});
function up(e) {
  clearTimeout(holdT);
  if (!ptrs.delete(e.pointerId)) return;
  if (drag) { endDrag(); down = pinch = null; return; }
  if (ptrs.size) { pinch = null; const [a] = [...ptrs.values()]; if (down) { down.lx = a[0]; down.ly = a[1]; down.moved = true; down.lt = performance.now(); } cam.vx = cam.vy = 0; return; }
  if (down && !down.moved && e.type === 'pointerup') { audio(); tap(e.clientX, e.clientY); }
  else if (down && performance.now() - down.lt > 90) cam.vx = cam.vy = 0;
  down = pinch = null;
}
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('wheel', e => { e.preventDefault(); cam.goalR = null; cam.R = clamp(cam.R * Math.exp(-e.deltaY * 0.0016), R_MIN(), R_MAX); }, { passive: false });


// ---------- driving: a thumb to walk with, and buttons for whatever is in reach ----------
const stick = { id: null, x: 0, y: 0 }, keys = new Set();
let actsShown = '', msgShown = -99, speedBefore = 1, stepH = 0.05;
function driveTarget() {
  const m = selId && w.byId.get(selId); if (m) return m;
  let best = null, bs = 1e9; for (const o of w.people) { const d = W.dist(o.p, cam.c) - (o.fav ? 0.05 : 0); if (d < bs) { bs = d; best = o; } }
  return best;
}
function startDrive(m = driveTarget()) {
  if (!m || catching) return toast(catching ? 'One moment. Your world is still catching up.' : 'Nobody to drive.');
  if (DIR.on) dirStop();
  closePage(); closeMind(); lifting = 0; setTool('look');
  W.driveStart(w, m); selId = m.id; follow = true; paused = false; $('bPause').textContent = '⏸';
  speedBefore = speed; speed = 1; $('bSpeed').textContent = '1×';
  document.body.classList.add('drive'); actsShown = ''; msgShown = -99; releaseStick(); goTo(m.p, R_NEAR()); renderCard(); driveUI(); hold(); audio(); buzz(20);
  if (!store.get('motesx.drive')) { store.set('motesx.drive', '1'); w.drive.msg = 'Thumb to walk, or tap the ground.'; w.drive.msgAt = w.t; }
}
function stopDrive() {
  if (w.drive) W.driveStop(w);
  if (!document.body.classList.contains('drive')) return;
  document.body.classList.remove('drive'); releaseStick(); keys.clear(); speed = speedBefore; $('bSpeed').textContent = speed + '×'; follow = false; renderCard();
}
function releaseStick() { stick.id = null; stick.x = stick.y = 0; $('stick').firstElementChild.style.transform = ''; }
function stickTo(e) {
  const box = $('stick').getBoundingClientRect(), r = box.width / 2;
  let x = (e.clientX - box.left - r) / (r * 0.75), y = (e.clientY - box.top - r) / (r * 0.75); const l = Math.hypot(x, y);
  if (l > 1) { x /= l; y /= l; }
  stick.x = x; stick.y = y; $('stick').firstElementChild.style.transform = `translate(${x * r * 0.55}px, ${y * r * 0.55}px)`;
}
$('stick').addEventListener('pointerdown', e => { stick.id = e.pointerId; try { $('stick').setPointerCapture(e.pointerId); } catch (_) {} stickTo(e); e.preventDefault(); });
$('stick').addEventListener('pointermove', e => { if (e.pointerId === stick.id) stickTo(e); });
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) $('stick').addEventListener(n, e => { if (e.pointerId === stick.id) releaseStick(); });
// pointerdown, not click: a second thumb has to work while the first is steering
$('dActs').addEventListener('pointerdown', e => { const b = e.target.closest('[data-k]'); if (!b) return; e.preventDefault(); audio(); buzz(12); W.driveAct(w, b.dataset.k); });
$('dStop').onclick = stopDrive;
const KEYS = { w: [0, -1], a: [-1, 0], s: [0, 1], d: [1, 0], arrowup: [0, -1], arrowleft: [-1, 0], arrowdown: [0, 1], arrowright: [1, 0] };
addEventListener('keydown', e => {
  if (!w || !w.drive) return; const k = e.key.toLowerCase();
  if (KEYS[k]) { keys.add(k); e.preventDefault(); }
  else if (k === 'escape') stopDrive();
  else if (!e.repeat && (k === ' ' || k === 'e' || /^[1-4]$/.test(k))) { const c = w.drive.can[k === ' ' || k === 'e' ? 0 : +k - 1]; if (c) W.driveAct(w, c.k); e.preventDefault(); }
});
// Escape always steps back one layer: whatever is open on top goes first
addEventListener('keydown', e => {
  if (e.key !== 'Escape' || e.repeat || !w || w.drive || catching) return;
  if (mindOpen) closeMind(); else if (page) closePage(); else if (sheetOpen) closeSheet();
  else if (lifting) { lifting = 0; toast('Never mind. They stay where they are.', 2000); renderCard(); }
  else if (DIR.on) dirStop(); else if (tool !== 'look') setTool('look');
  else if (selId) { selId = 0; follow = false; renderCard(); }
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => { keys.clear(); releaseStick(); });
// each frame: turn the thumb (or the keys) into a heading on the globe
function driveSteer() {
  const d = w.drive; if (!d) return;
  let x = stick.x, y = stick.y; for (const k of keys) { x += KEYS[k][0]; y += KEYS[k][1]; }
  const l = Math.hypot(x, y);
  if (l < 0.18) { d.dir = null; d.power = 0; return; }
  d.dir = norm([0, 1, 2].map(i => R3[i] * x - cam.up[i] * y)); d.power = Math.min(1, l);
}
function driveUI() {
  if (!document.body.classList.contains('drive')) return;
  const d = w.drive, m = d && w.byId.get(d.id);
  if (!m) { const gone = $('dName').textContent; stopDrive(); toast(`${esc(gone)} died.`, 5000); selId = 0; return; }
  follow = true; selId = m.id;
  $('dName').textContent = m.name; $('dBar').style.width = Math.round(Math.min(m.e, m.hp) * 100) + '%';
  $('dNow').textContent = m.wet ? 'Swimming' : m.carry ? (m.carry.wood ? 'Carrying wood' : m.carry.stone ? 'Carrying a stone' : 'Carrying a berry') : m.e < 0.25 ? 'Very hungry' : m.hp < 0.5 ? 'Hurt' : '';
  const list = d.can.filter(c => c.k !== 'drop').slice(0, 3), drop = d.can.find(c => c.k === 'drop'); if (drop && list.length < 4) list.push(drop);
  const html = list.map((c, i) => `<button data-k="${c.k}" class="${i === 0 ? 'main' : ''}"><i>${c.icon}</i>${esc(c.label)}</button>`).reverse().join('');
  if (html !== actsShown) $('dActs').innerHTML = actsShown = html;
  if (d.msgAt !== msgShown) { msgShown = d.msgAt; $('dMsg').textContent = d.msg; }
  $('dMsg').classList.toggle('show', w.t - d.msgAt < 2.5);
}

// ---------- director mode: the camera follows whatever is going on, and says what it is ----------
const DIR = { on: false, id: 0, spot: null, until: 0, pauseUntil: 0, capAt: 0, newsAt: 0, seen: new Map(), msg: '', msgUntil: 0 };
function dirScore(m) {
  let s = Math.random() * 1.2; const ago = w.t - m.actT;
  if (ago < 3) s += { idea: 6, hit: 5, love: 4, build: 2.5, happy: 1.5, hurt: 3, sick: 2, share: 2.5 }[m.act] || 0;
  if (m.using && w.t - m.using.t < 3) s += 5;
  if (m.hp < 0.45) s += 3; if (m.e < 0.12) s += 2;
  if (m.mind.g.star) s += 3; if (m.fav) s += 2.5;
  if (m.drum > w.t || m.dance > w.t) s += 2;
  if (m.age < W.DAY * 0.3) s += 1.5; if (m.asleep) s -= 3;
  s += m.mind.g.n * 0.05;
  for (const h of w.hunters) if (W.dist(h.p, m.p) < 0.06) { s += h.alpha ? 8 : 4; break; }
  if (m.sick > w.t) s += 2; if (m.foeAt && w.t - m.foeAt < 4) s += 4; if (w.t - (m.heroAt ?? -99) < 8) s += 5;
  if (m.onBoat) s += 3.5; if (w.war && w.war.army[m.id] && !w.war.over) s += 4; if (m.job && w.t - m.job.t < 4) s += 1.2;
  const seen = DIR.seen.get(m.id); if (seen && w.t - seen < 45) s -= 8;
  return s;
}
function dirCut() {
  const now = performance.now(); let pick = null, why = '';
  const item = w.news.find(n => n.t > DIR.newsAt && w.t - n.t < 14 && n.id && w.byId.has(n.id) && (n.kind === 'evo' || n.kind === 'kind' || n.kind === 'event' || n.kind === 'drama' || n.kind === 'fav'));
  DIR.spot = null;
  if (w.war && !w.war.over && now - (DIR.warAt || 0) > 25000 && Math.random() < 0.7) {                      // two armies meet: stand back and show both
    const a = w.towns.find(t => t.id === w.war.a), b = w.towns.find(t => t.id === w.war.b);
    DIR.warAt = now; DIR.spot = w.war.field.slice(); DIR.until = now + 11000; DIR.msg = `⚔️ ${a ? a.tribe : '?'}’s ${w.war.kind === 'war' ? 'city' : 'people'} and ${b ? b.tribe : '?'}’s are fighting over the land between them.`; DIR.msgUntil = now + 9000;
    selId = 0; follow = false; closeMind(); goTo(DIR.spot, Math.min(3800, R_NEAR() * 0.7)); return;
  }
  if (item) { DIR.newsAt = item.t; pick = w.byId.get(item.id); why = item.text; }
  else { let bs = -1e9; for (const m of w.people) { const s = dirScore(m); if (s > bs) { bs = s; pick = m; } } }
  if (!pick) return;
  DIR.id = pick.id; DIR.seen.set(pick.id, w.t); if (DIR.seen.size > 60) DIR.seen.delete(DIR.seen.keys().next().value);
  DIR.until = now + 7000 + Math.random() * 4000; DIR.msg = why; DIR.msgUntil = why ? now + 6000 : 0;
  selId = pick.id; follow = true; closeMind(); goTo(pick.p, Math.min(5400, R_NEAR() * (0.85 + Math.random() * 0.45)));
}
function dirTick(now) {
  if (!DIR.on) return;
  const cap = $('cap'), text = $('capText');
  if (now < DIR.pauseUntil) { text.textContent = 'Paused while you look. Back in a moment.'; return; }
  if (DIR.spot) { if (now > DIR.until) dirCut(); text.textContent = DIR.msg; return; }
  const m = w.byId.get(DIR.id);
  if (!m || now > DIR.until || !follow) dirCut();
  if (DIR.spot) { text.textContent = DIR.msg; return; }
  const t = w.byId.get(DIR.id); if (!t) return;
  text.textContent = DIR.msg && now < DIR.msgUntil ? DIR.msg : `${t.name}: ${doing(t)}`;
}
function dirStart() {
  closePage(); closeMind(); stopDrive(); setTool('look');
  closeSheet(true); DIR.on = true; DIR.spot = null; DIR.warAt = 0; DIR.until = 0; DIR.pauseUntil = 0; DIR.newsAt = w.t; document.body.classList.add('dir'); $('cap').style.display = 'flex';
  renderWords(); renderCard(); dirTick(performance.now()); toast('Director mode. Touch the screen any time to look around.', 4500);
}
function dirStop() { DIR.on = false; DIR.spot = null; document.body.classList.remove('dir'); $('cap').style.display = 'none'; selId = 0; follow = false; renderCard(); }
$('capStop').onclick = dirStop;
$('capNext').onclick = () => { DIR.pauseUntil = 0; DIR.until = 0; dirTick(performance.now()); };

$('bPause').onclick = () => { paused = !paused; $('bPause').textContent = paused ? '▶' : '⏸'; };
$('bSpeed').onclick = () => { speed = speed === 1 ? 3 : speed === 3 ? 8 : 1; $('bSpeed').textContent = speed + '×'; };
$('bMenu').onclick = () => { closeMind(); openPage('menu'); };
$('pill').onclick = () => { closeMind(); openPage('evo'); };

// ---------- inside a head: the world stays in view while their mind runs ----------
const TRICKS = [['Berry left', [1]], ['Berry right', [3]], ['Prowler ahead', [8]], ['Starving', [13]], ['Night', [15]], ['Hears “food”', [18, 19]], ['Hears “danger”', [20, 21]], ['Water ahead', [11]], ['Remembers a meal', [26]], ['Fire nearby', [28]], ['Hurt friend', [29]]];
const tricks = new Set();
let tricked = null, mindAt = 0;
function playTricks() {
  const m = w.byId.get(selId);
  if (tricked && tricked !== m) tricked.pretend = undefined;
  tricked = m; if (!m) return;
  if (!tricks.size) { m.pretend = undefined; return; }
  m.pretend = {}; for (const k of tricks) for (const i of TRICKS[k][1]) m.pretend[i] = 1;
}
function renderTricks() { $('pretend').innerHTML = `<h4>PLAY A TRICK ON THEIR SENSES</h4>${TRICKS.map(([n], k) => `<button data-k="${k}" class="${tricks.has(k) ? 'on' : ''}">${n}</button>`).join('')}`; }
function showMind() { tricks.clear(); playTricks(); renderTricks(); mindAt = 0; $('mScroll').scrollTop = 0; }
function openMind() {
  const m = w.byId.get(selId); if (!m) return;
  closePage(); mindOpen = true; store.set('motesx.mind', '1');
  $('mind').style.display = 'flex'; $('dock').style.visibility = 'hidden'; follow = true; goTo(m.p, Math.max(cam.R, R_NEAR() * 0.85));
  showMind(); renderCard(); hold();
}
function closeMind() {
  if (!mindOpen) return;
  mindOpen = false; tricks.clear(); if (tricked) tricked.pretend = undefined; tricked = null;
  $('mind').style.display = 'none'; $('dock').style.visibility = 'visible'; renderCard();
}
$('mClose').onclick = closeMind;
$('pretend').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; const k = +b.dataset.k; if (!tricks.delete(k)) tricks.add(k); playTricks(); renderTricks(); buzz(8); if (paused) toast('The world is paused. Press ▶ to see what they do.'); };
$('mindText').onclick = e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; const m = w.byId.get(selId); closeMind(); if (a === 'lift') { if (m) startLift(m); } else openPage(a); };

// what they sense on the left, their neurons in the middle (more of them in bigger brains), what they do on the right
function drawBrain(t) {
  const m = w.byId.get(selId), el = $('brainCv'); if (!m) return closeMind();
  const wd = el.clientWidth, ht = 300; if (!wd) return;
  if (el.width !== Math.round(wd * dpr)) { el.width = wd * dpr; el.height = ht * dpr; el.style.height = ht + 'px'; }
  const c = el.getContext('2d'), mind = m.mind, g = mind.g, n = g.n;
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, wd, ht);
  const sensed = []; for (let i = 1; i < B.NIN; i++) if (Math.abs(mind.in[i]) > 0.04) sensed.push(i);
  sensed.sort((a, b) => Math.abs(mind.in[b]) - Math.abs(mind.in[a])); sensed.length = Math.min(sensed.length, 9); sensed.sort((a, b) => a - b);
  const ix = 98, ox = wd - 86, mx = (ix + ox) / 2, my = ht / 2 - 6;
  const sy = j => my + (j - (sensed.length - 1) / 2) * 30, oy = a => 24 + a * (ht - 48) / (B.NOUT - 1);
  const spread = Math.min(17, 66 / Math.sqrt(n));
  const hp = k => { const r = spread * Math.sqrt(k + (n === 1 ? 0 : 0.6)), a = k * 2.39996; return [mx + Math.cos(a) * r, my + Math.sin(a) * r * 1.15]; };
  const wires = [], push = (x0, y0, x1, y1, v, min, gold) => { if (Math.abs(v) > min) wires.push([x0, y0, x1, y1, v, gold]); };
  sensed.forEach((i, j) => {
    for (let a = 0; a < B.NOUT; a++) { const k = a * B.NIN + i; push(ix, sy(j), ox, oy(a), mind.w[k] * mind.in[i], 0.28, Math.abs(mind.w[k] - g.w[k]) > 0.25); }
    for (let h = 0; h < n; h++) { const p = hp(h); push(ix, sy(j), p[0], p[1], g.w[B.IH + h * B.NIN + i] * mind.in[i], 0.4); }
  });
  for (let a = 0; a < B.NOUT; a++) for (let h = 0; h < n; h++) { const k = a * B.NHMAX + h, p = hp(h); push(p[0], p[1], ox, oy(a), mind.wo[k] * mind.h[h], 0.22, Math.abs(mind.wo[k] - g.w[B.HO + k]) > 0.25); }
  wires.sort((a, b) => Math.abs(b[4]) - Math.abs(a[4])); if (wires.length > 44) wires.length = 44;
  for (const [x0, y0, x1, y1, v, gold] of wires) {
    const s = Math.min(1, Math.abs(v) / 2);
    c.beginPath(); c.moveTo(x0, y0); c.bezierCurveTo((x0 + x1) / 2, y0, (x0 + x1) / 2, y1, x1, y1);
    c.strokeStyle = gold ? `rgba(255,211,77,${0.3 + s * 0.6})` : v > 0 ? `rgba(95,227,154,${0.18 + s * 0.65})` : `rgba(255,107,129,${0.18 + s * 0.65})`; c.lineWidth = 0.7 + s * 3.2; c.stroke();
    c.setLineDash([2, 15]); c.lineDashOffset = -t * 40; c.strokeStyle = `rgba(255,255,255,${0.15 + s * 0.6})`; c.lineWidth = 1.6; c.stroke(); c.setLineDash([]);
  }
  const node = (x, y, r, v, rgb) => { const s = Math.min(1, Math.abs(v)); if (s > 0.05) D.glow(c, x, y, r * 3, rgb, s * 0.55); D.ball(c, x, y, r, s > 0.05 ? `rgb(${rgb})` : '#333a66'); };
  c.textBaseline = 'middle';
  sensed.forEach((i, j) => { node(ix, sy(j), 5.5, mind.in[i], m.pretend && m.pretend[i] !== undefined ? '255,159,69' : '140,190,255'); c.textAlign = 'right'; c.font = '700 12px system-ui'; c.fillStyle = m.pretend && m.pretend[i] !== undefined ? '#ffb878' : '#fff'; c.fillText(B.SENSES[i], ix - 11, sy(j)); });
  if (!sensed.length) { c.textAlign = 'right'; c.font = '12px system-ui'; c.fillStyle = '#7c85ad'; c.fillText('all quiet', ix - 4, my); }
  for (let h = 0; h < n; h++) { const p = hp(h); node(p[0], p[1], Math.min(7, 3 + spread * 0.26), mind.h[h], mind.h[h] > 0 ? '190,160,255' : '255,120,170'); }
  for (let a = 0; a < B.NOUT; a++) {
    const v = mind.out[a], on = a === 0 ? Math.abs(v) > 0.3 : v > 0.2; node(ox, oy(a), 8, on ? v : 0, '255,211,77');
    c.textAlign = 'left'; c.font = `${on ? 800 : 400} 13px system-ui`; c.fillStyle = on ? '#ffd34d' : '#7c85ad'; c.fillText(a === 0 && on ? (v > 0 ? 'turn left' : 'turn right') : B.ACT_WORD[B.ACTS[a]], ox + 13, oy(a));
  }
  c.textAlign = 'center'; c.font = '12px system-ui'; c.fillStyle = '#aab3de'; c.fillText(plural(n, 'neuron', 'neurons'), mx, ht - 10);
  if (performance.now() - mindAt > 900) { mindAt = performance.now(); mindText(m); }
}
function mindText(m) {
  const mind = m.mind, g = mind.g, taste = mind.q;
  $('mName').textContent = m.name; $('mSay').textContent = doing(m);
  const berries = B.COLORS.map((n, i) => `<span class="chip"><b style="color:${D.BERRY[i]}">●</b> ${n}: ${taste[i] > 0.25 ? 'good' : taste[i] < -0.25 ? 'poison' : 'not sure'}</span>`).join('');
  const words = B.MEANINGS.map((n, i) => { const k = B.knownWord(mind, i); return `<span class="chip">${k < 0 ? '<span class="dim">no word</span>' : `<b>${B.WORDS[k]}</b>`} ${n}</span>`; }).join('');
  const changed = B.learned(mind, 4).map(l => `<span class="chip">${l.d > 0 ? 'more' : 'less'} “${B.ACT_WORD[l.to]}” when “${esc(l.from)}”</span>`).join('') || '<span class="dim">Nothing much yet.</span>';
  const friends = [...m.friends].filter(([id, v]) => v > 0.3 && w.byId.has(id)).map(([id]) => `<span class="chip">${esc(w.byId.get(id).name)}</span>`).slice(-8).join('') || '<span class="dim">Nobody close yet.</span>';
  const places = m.mem.map(q => `<span class="chip"><b style="color:${D.BERRY[q.c]}">●</b> ${((w.t - q.t) / W.DAY).toFixed(1)} days ago</span>`).join('') || `<span class="dim">${W.memoryOf(g) ? 'No good meal worth remembering yet.' : 'Their head is too small to hold on to a place.'}</span>`;
  const knows = skillChips(m) || '<span class="dim">Nothing yet.</span>';
  const tooly = W.IDEAS.some(i => m.skills.has(i.key));
  const whens = []; for (let i = 1; i < B.NIN; i++) { const v = mind.w[B.USEI * B.NIN + i]; if (v > 0.5) whens.push([v, i]); }
  const useChips = whens.sort((a, b) => b[0] - a[0]).slice(0, 4).map(([, i]) => `<span class="chip">“${esc(B.SENSES[i])}”</span>`).join('') || '<span class="dim">Hardly ever.</span>';
  const tools = tooly ? `<h4>HOW THEY USE THEIR TOOLS</h4><p>${plural(m.hits, 'good use', 'good uses')}, ${m.misses} wasted. ${handy(m) ? '🛠️ Handy.' : ''}</p><p class="dim" style="margin:0 0 4px">They reach for a tool when they sense:</p>${useChips}` : '';
  const html = `<p class="dim">Green wires push, red hold back, gold changed during this life. Tap someone else to read them.</p>
    <h4>REMEMBERS ${m.mem.length} OF ${W.memoryOf(g)} PLACES</h4>${places}<h4>KNOWS HOW TO</h4>${knows}${tools}
    <h4>BERRIES</h4>${berries}<h4>WORDS</h4>${words}<h4>REWIRED BY LIFE</h4>${changed}
    ${g.traits ? `<h4>BORN DIFFERENT</h4>${traitChips(g)}` : ''}<h4>CLOSE TO</h4>${friends}<h4>ABOUT YOU</h4><p>${m.yours > 0.3 ? 'Trusts you.' : m.yours < -0.2 ? 'Is wary of you.' : 'Has not made up their mind about you.'}</p>
    <div class="btns"><button data-a="lift">✋ Pick up</button><button data-a="family">🌳 Family</button><button data-a="gift">🎁 Gift</button></div>`;
  if ($('mindText').dataset.html !== html) { $('mindText').innerHTML = html; $('mindText').dataset.html = html; }
}

// ---------- pages ----------
let page = '', trail = [];
const TITLES = { install: 'Install', menu: 'Menu', evo: 'Evolve', family: 'Family', gift: 'Gift', people: 'People', words: 'Towns', story: 'The story', how: 'How it works', settings: 'Settings', about: 'About' };
const STILL = new Set(['menu', 'settings', 'family', 'gift', 'evo', 'people']);          // the world waits while you are on these
function openPage(name, back) {
  if (name === 'mind') return openMind();
  if (w.drive) stopDrive();
  if (sheetOpen) closeSheet();
  if (!back && page && page !== name) trail.push(page);
  page = name; $('page').style.display = 'flex'; $('pTitle').textContent = TITLES[name]; $('pBack').style.visibility = trail.length ? 'visible' : 'hidden';
  const b = $('body'); b.scrollTop = 0; b.innerHTML = PAGE[name](); paintPage(); renderCard(); hold();
}
function closePage() { if (!page) return; page = ''; trail = []; $('page').style.display = 'none'; $('body').innerHTML = ''; renderCard(); }
$('pClose').onclick = closePage;
$('pBack').onclick = () => openPage(trail.pop() || 'menu', true);

const when = t => `day ${1 + Math.floor(t / W.DAY)}`;
const lookOf = m => ({ ...m.mind.g, w: undefined });
const lookRec = r => ({ traits: r[4], n: r[5], hue: r[6], crest: r[7], ears: r[8], tail: r[9], size: r[10] });
const holder = (id, look, size) => `<canvas data-look="${esc(JSON.stringify([look.n, look.traits, Math.round(look.hue), look.crest, look.ears, look.tail, look.size]))}" data-size="${size}"></canvas>`;
function paintPage() {
  for (const el of $('body').querySelectorAll('canvas[data-look]')) { const [n, traits, hue, crest, ears, tail, size] = JSON.parse(el.dataset.look); D.portrait(el, { n, traits, hue, crest, ears, tail, size }, +el.dataset.size); }
  if (page === 'evo') charts();
}
function chart(el, lines, label) {
  const wd = el.clientWidth, ht = 120; el.width = wd * dpr; el.height = ht * dpr; el.style.height = ht + 'px';
  const c = el.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const hist = w.hist, top = Math.max(1, ...lines.flatMap(l => l.v)) * 1.15, X = i => 8 + i / Math.max(1, hist.length - 1) * (wd - 16), Y = v => ht - 18 - v / top * (ht - 34);
  c.strokeStyle = '#ffffff14'; c.lineWidth = 1; for (const f of [0, 0.5, 1]) { c.beginPath(); c.moveTo(8, Y(top * f)); c.lineTo(wd - 8, Y(top * f)); c.stroke(); }
  for (const l of lines) { c.beginPath(); l.v.forEach((v, i) => (i ? c.lineTo(X(i), Y(v)) : c.moveTo(X(i), Y(v)))); c.strokeStyle = l.color; c.lineWidth = 2.5; c.lineJoin = 'round'; c.stroke(); D.ball(c, X(l.v.length - 1), Y(l.v[l.v.length - 1]), 3.5, l.color); }
  c.font = '11px system-ui'; c.fillStyle = '#9aa6c8'; c.textAlign = 'left'; c.fillText(label, 10, 12); c.textAlign = 'right'; c.fillText(`${when(hist[0].t)} to ${when(hist[hist.length - 1].t)}`, wd - 8, ht - 4);
}
function charts() {
  if (w.hist.length < 2) return;
  const now = w.hist[w.hist.length - 1];
  chart($('chBrain'), [{ v: w.hist.map(h => h.mx || h.br), color: '#ffd34d' }, { v: w.hist.map(h => h.br), color: '#bda4ff' }], `neurons: biggest ${now.mx || '?'} (gold), average ${now.br.toFixed(1)}`);
  const lines = B.TRAITS.map((t, i) => ({ v: w.hist.map(h => h.tr[i]), color: TRAIT_COLOR[t.key] })).filter(l => l.v.some(v => v > 1));
  const el = $('chBody'); if (lines.length) chart(el, lines, 'how many have each new body'); else el.style.display = 'none';
}
const tile = (attr, icon, title, note = '') => `<button class="big" ${attr}>${icon} ${title}${note ? `<small>${note}</small>` : ''}</button>`;
const PAGE = {
  menu: () => `<p class="dim brand">Motes X · made by <b>Mind Cappy</b></p><div class="tiles">${tile('data-dir="1"', '🎬', 'Director', 'The camera follows the action')}${tile('data-p="evo"', '🧬', 'Evolve', 'Brains, ideas, bodies')}
    ${tile('data-p="people"', '👥', 'People', `${w.people.length} alive`)}${tile('data-p="words"', '🏘️', 'Towns', `${w.towns.filter(t => t.n).length} and growing`)}
    ${tile('data-p="story"', '📖', 'Story', 'Firsts and farewells')}${tile('data-p="how"', '✨', 'How it works')}
    ${tile('data-p="settings"', '⚙️', 'Settings', 'Sound, backups')}${tile('data-p="about"', 'ℹ️', 'About')}
    ${GET.app() ? '' : tile('data-p="install"', '📲', 'Install app', 'Full screen, works offline')}</div>`,
  install: () => `<div class="aboutHead"><div class="aboutName">MOTES X</div><div class="dim">made by <b>Mind Cappy</b></div></div><p>Get it as an app: it opens full screen with no browser around it, keeps your world, and works with no signal.</p>${GET.how()}`,
  evo: () => {
    const clever = w.people.reduce((a, b) => (b.mind.g.n > a.mind.g.n ? b : a), w.people[0]);
    const tooly = w.people.reduce((a, b) => (b.hits > a.hits ? b : a), w.people[0]);
    const avg = w.people.reduce((a, m) => a + m.mind.g.n, 0) / (w.people.length || 1);
    const have = B.TRAITS.map((t, i) => ({ t, list: w.people.filter(m => m.mind.g.traits & (1 << i)) }));
    const kinds = new Map(); for (const m of w.people) { let k = kinds.get(m.mind.g.traits); if (!k) kinds.set(m.mind.g.traits, k = []); k.push(m); }
    const named = [...kinds].filter(([mask, l]) => mask && l.length >= 3).sort((a, b) => b[1].length - a[1].length).slice(0, 8);
    const none = have.filter(h => !h.list.length).map(h => h.t.name);
    return `<div class="stats"><div><b>${w.deepest || 1}</b>generations</div><div><b>${avg.toFixed(1)}</b>neurons on average</div><div><b>${clever ? clever.mind.g.n : 0}</b>biggest brain alive</div></div>
      ${clever ? `<div class="item">${holder(clever.id, lookOf(clever), 64)}<div><b>${esc(clever.name)}</b><br><span class="dim">The biggest brain alive</span></div><button data-go="${clever.id}">Find</button></div>` : ''}
      ${tooly && tooly.hits >= 3 ? `<div class="item">${holder(tooly.id, lookOf(tooly), 64)}<div><b>${esc(tooly.name)}</b><br><span class="dim">Best with tools: ${plural(tooly.hits, 'good use', 'good uses')}, ${tooly.misses} wasted</span></div><button data-go="${tooly.id}">Find</button></div>` : ''}
      <h4>IDEAS THAT NEED A BIG HEAD</h4><p class="dim">Give someone a bigger brain and see what they come up with.</p>
      ${W.IDEAS.slice().sort((a, b) => W.needOf(w, a.key) - W.needOf(w, b.key)).map(i => { const list = w.people.filter(m => m.skills.has(i.key)), seen = w.firsts[i.key]; return `<div class="item${seen ? '' : ' locked'}"><span class="ico">${seen ? i.icon : '❔'}</span><div><b>${seen ? i.can[0].toUpperCase() + i.can.slice(1) : 'Not thought of yet'}</b> <span class="dim">${W.needOf(w, i.key)}+ neurons</span><br><span class="dim">${!seen ? 'Somebody has to be clever enough.' : list.length ? `${list.length} ${list.length === 1 ? 'knows' : 'know'} how. ${i.does}` : 'Forgotten. Nobody alive knows how.'}</span></div>${list.length ? `<button data-go="${list[0].id}">Find</button>` : ''}</div>`; }).join('')}
      <h4>BRAINS</h4><canvas id="chBrain" class="chart"></canvas>
      <h4>NEW BODIES</h4><canvas id="chBody" class="chart"></canvas>
      ${have.filter(h => h.list.length).sort((a, b) => b.list.length - a.list.length).map(h => `<div class="item">${holder(h.list[0].id, lookOf(h.list[0]), 56)}<div><b style="color:${TRAIT_COLOR[h.t.key]}">${h.t.name}</b><br><span class="dim">${h.list.length} alive. Whoever has it ${h.t.can}.</span></div><button data-go="${h.list[0].id}">Find</button></div>`).join('') || '<p class="dim">Everyone is still born the same. Give it a few generations.</p>'}
      ${none.length && none.length < 8 ? `<p class="dim">Not alive right now: ${none.join(', ')}.</p>` : ''}
      ${named.length ? `<h4>KINDS OF PEOPLE</h4>${named.map(([mask, list]) => `<div class="item">${holder(list[0].id, lookOf(list[0]), 56)}<div><b>${w.kinds[mask] ? esc(w.kinds[mask].name) + '’s kind' : 'A new mix'}</b> <span class="dim">${list.length}</span><br><span class="dim">${B.traitList(mask).map(t => t.name).join(', ')}</span></div><button data-go="${list[0].id}">Find</button></div>`).join('')}` : ''}
      ${w.evo.length ? `<h4>FIRSTS</h4>${w.evo.map((n, i) => `<div class="item"><div>${esc(n.text)}<br><span class="dim">${when(n.t)}</span></div>${n.p ? `<button data-evo="${i}">Go</button>` : ''}</div>`).reverse().join('')}` : ''}`;
  },
  family: () => {
    const rec = w.fam[selId]; if (!rec) return '<p class="dim">Nobody picked.</p>';
    const card = (id, size) => {
      const r = w.fam[id]; if (!r) return '';
      const born = r[1] ? r[4] & ~((w.fam[r[1]]?.[4] || 0) | (w.fam[r[2]]?.[4] || 0)) : 0, alive = w.byId.has(id);
      return `<button class="kin" ${alive ? `data-go="${id}"` : ''}>${holder(id, lookRec(r), size)}<b>${esc(r[0])}</b><small>${plural(r[5], 'neuron', 'neurons')}${alive ? '' : ' · gone'}</small>${born ? `<small class="new">first with ${B.traitList(born).map(t => t.name).join(', ')}</small>` : ''}</button>`;
    };
    let level = [selId], html = '';
    const names = ['', 'PARENTS', 'GRANDPARENTS', 'GREAT-GRANDPARENTS', 'GREAT-GREAT-GRANDPARENTS'], sizes = [104, 80, 62, 52, 48];
    for (let depth = 0; depth < 5 && level.length; depth++) {
      const cards = level.map(id => card(id, sizes[depth])).join('');
      if (!cards) break;
      html += `${names[depth] ? `<h4>${names[depth]}</h4>` : ''}<div class="gen">${cards}</div>`;
      level = [...new Set(level.flatMap(id => (w.fam[id]?.[1] ? [w.fam[id][1], w.fam[id][2]] : [])))].slice(0, 8);
    }
    const kids = w.people.filter(m => { const r = w.fam[m.id]; return r && (r[1] === selId || r[2] === selId); });
    return html + (rec[1] ? '' : '<p class="dim">One of the first people. Nobody came before them.</p>') + (kids.length ? `<h4>CHILDREN</h4><div class="gen">${kids.slice(0, 12).map(m => card(m.id, 56)).join('')}</div>` : '');
  },
  gift: () => {
    const m = w.byId.get(selId); if (!m) return '<p class="dim">They are gone.</p>';
    return `<div class="gen">${holder(m.id, lookOf(m), 104)}</div><p style="text-align:center"><b>${esc(m.name)}</b>, ${plural(m.mind.g.n, 'neuron', 'neurons')}</p><p class="dim">What you give, their children may be born with. Then it is up to the world whether it spreads. Tap one they already have to take it back.</p>
      <h4>BLESS THEM</h4>
      <button class="big" data-gift="heal">💚 Heal and feed<small>Full health, full belly, right now.</small></button>
      <button class="big" data-gift="life">⏳ A longer life<small>Three more days.</small></button>
      <h4>GROW THEM</h4>
      <button class="big" data-gift="brain">🧠 A bigger brain<small>Four more neurons. Remembers more, may think of something new. Eats more.</small></button>
      <h4>SHOW THEM AN IDEA</h4>${W.IDEAS.slice().sort((a, b) => W.needOf(w, a.key) - W.needOf(w, b.key)).map(i => m.skills.has(i.key) ? `<div class="item"><span class="ico">${i.icon}</span><div><b>${i.can[0].toUpperCase() + i.can.slice(1)}</b><br><span class="dim">Already knows how.</span></div></div>` : W.fits(w, m.mind.g, i.key) ? `<button class="big" data-show="${i.key}">${i.icon} ${i.can[0].toUpperCase() + i.can.slice(1)}<small>${i.does}</small></button>` : `<div class="item locked"><span class="ico">${i.icon}</span><div><b>${i.can[0].toUpperCase() + i.can.slice(1)}</b><br><span class="dim">Needs a head of ${W.needOf(w, i.key) - 1}+ neurons to be shown.</span></div></div>`).join('')}
      <h4>NEW BODIES</h4>
      ${B.TRAITS.map(t => `<button class="big${B.has(m.mind.g, t.key) ? ' on' : ''}" data-gift="${t.key}">${t.name[0].toUpperCase() + t.name.slice(1)}${B.has(m.mind.g, t.key) ? ' ✓' : ''}<small>Whoever has it ${t.can}.</small></button>`).join('')}`;
  },
  people: () => {
    const list = w.people.slice().sort((a, b) => (b.fav ? 1 : 0) - (a.fav ? 1 : 0) || b.kids - a.kids || b.age - a.age);
    return list.slice(0, 80).map(m => `<div class="item"><span style="width:16px;height:16px;border-radius:50%;background:${D.skin(m.mind.g.hue)}"></span><div><b>${m.fav ? '★ ' : ''}${esc(m.name)}</b><br><span class="dim">Generation ${m.gen} · ${plural(m.mind.g.n, 'neuron', 'neurons')} · ${plural(m.kids, 'child', 'children')}${m.mind.g.traits ? ' · ' + B.traitList(m.mind.g.traits).map(t => t.name).join(', ') : ''}</span></div><button data-go="${m.id}">Find</button></div>`).join('');
  },
  words: () => {
    villages = W.dialects(w);
    const towns = w.towns.slice().sort((a, b) => b.tier - a.tier || b.n - a.n);
    const list = towns.map(town => {
      const next = town.n && W.nextStep(w, town), v = villages.slice().sort((a, b) => W.dist(a.p, town.p) - W.dist(b.p, town.p))[0], near = v && W.dist(v.p, town.p) < 0.2;
      const said = near ? v.words.map((x, k) => (x < 0 ? '' : `<span class="chip"><b>${B.WORDS[x]}</b> ${B.MEANINGS[k]}</span>`)).join('') : '';
      const rival = !W.atWar(w, town) && town.n && town.tier >= 1 && w.towns.find(o => o !== town && o.n && o.tier >= 1 && W.dist(o.p, town.p) < W.CLAIM[o.tier] + W.CLAIM[town.tier]), foe = W.atWar(w, town), war = foe ? `<b>⚔️ ${w.war.kind === 'war' ? 'At war with' : 'Fighting over the border with'} ${esc(foe.tribe)}’s ${W.TIERS[foe.tier]}.</b><br>` : '';
      return `<div class="item"><span style="width:14px;height:14px;flex:none;border-radius:50%;background:hsl(${town.hue} 75% 60%)"></span><div><b>${esc(town.tribe)}’s ${W.TIERS[town.tier]}</b> <span class="dim">${town.n ? plural(town.n, 'person', 'people') : 'empty'}</span><br>
        ${war}${rival ? `<span class="dim">🚩 Its land touches ${esc(rival.tribe)}’s ${W.TIERS[rival.tier].toLowerCase()}.</span><br>` : ''}<span class="dim">${next ? `To become a ${next.name}: ${next.missing.join(', ')}.` : town.n ? 'As grand as a place gets.' : 'Waiting for someone to move back in.'}</span><br>${said}</div><button data-town="${town.id}">Go</button></div>`;
    }).join('');
    return `<p class="dim">Camps grow into villages, towns and cities, and send people out to found new ones. It takes a long time. Words are their own: places that grow apart end up saying different things.</p>${list || '<p class="dim">Nobody has settled anywhere yet.</p>'}`;
  },
  story: () => w.news.length ? w.news.slice().reverse().map((n, i) => `<div class="item"><div>${esc(n.text)}<br><span class="dim">${when(n.t)}</span></div>${n.p ? `<button data-news="${w.news.length - 1 - i}">Go</button>` : ''}</div>`).join('') : '<p class="dim">Nothing yet.</p>',
  how: () => `<p class="dim">Your world only moves while you are looking at it. Close the app or lock the phone and everyone freezes, then carries on from exactly there. If you want to see a city grow, you have to watch it grow.</p><p>Every person here has their own <b>neural network</b>. It takes in what they see, hear and feel, and decides what to do. Nothing they do is scripted. Tap someone, then <b>Mind</b>, to watch it work and to play tricks on their senses.</p>
    <h4>THEY LEARN WHILE THEY LIVE</h4><p>Good things strengthen whatever led to them. Pain weakens it. You can do both yourself with <b>Pet</b> and <b>Scold</b>.</p>
    <h4>THEY LEARN FROM EACH OTHER</h4><p>One berry colour is poisonous, and nobody is born knowing which. Every so often the land turns and it is a different one.</p>
    <h4>THEY MAKE UP WORDS</h4><p>There are eight sounds and no meanings. Meanings grow when one says something and another can see what they meant.</p>
    <h4>YOU CAN TEACH THEM</h4><p>Tap <b>Powers</b>, then <b>Speak</b>, and say a word near them. Then, right there, tap <b>Food</b>, <b>Danger</b> or <b>Come</b> to show what you meant. Say it again later and watch.</p>
    <h4>BORN KNOWING</h4><p>Nobody has to learn to run from a prowler, eat what is in front of them, sleep when worn out, answer a cry for help, go home at night, carry wood to a building site or look at something strange. Those are <b>instincts</b>, fixed from birth, and nothing they live through can unlearn them. Their network sits on top of that. It adds its own choices, learns what works here and can overrule the instincts. And if someone starts spinning in circles, the instincts take the wheel back.</p>
    <h4>BRAINS EVOLVE</h4><p>Everyone is born with 8 to 12 neurons. Children get a mix of both parents’ networks, with mistakes, and sometimes a child has more neurons than either parent, up to 32. A bigger brain picks things up faster, remembers more and thinks of bigger ideas, but needs more food.</p>
    <h4>SO DO BODIES</h4><p>Once in a while someone is born with something new: webbed feet, night eyes, big eyes, little wings, thick fur, leaf skin, spines or a glow. Each helps somewhere and costs something. The world decides what spreads.</p>
    <h4>THEY REMEMBER</h4><p>A bigger head holds more of the places where a meal was good, and for longer. Tap someone to see the dotted lines.</p>
    <h4>THEY INVENT</h4><p>Fire, homes and planting are worked out by somebody trying, then copied by whoever watches. Twelve bigger ideas only fit in a big enough head: <b>spears, baskets, rafts, medicine, drums, lanterns, standing stones, traps, shields, plowing, schools and writing</b>. They arrive one at a time over many days, and every world hands out the sizes of head, and so the order, in its own way. Traps wear prowlers down, shields blunt every blow, plowing fills the granary faster, schools spread what one person knows, and writing brings back anything somebody has already thought of. If the last one who knows dies, an idea is forgotten.</p>
    <h4>THEY DECIDE HOW</h4><p>Knowing how to make something is not using it well. Each person’s own network decides when to reach for a tool. Some use a spear at just the right moment. Some wave it at nothing and tire themselves out. Children are born with their parents’ guesses, so the handy ones spread. In <b>Mind</b> you can see what makes each one reach for theirs.</p>
    <h4>FAMILIES AND CAMPS</h4><p>Children stay by their parents until they are grown. Then some go off with their brothers and sisters and start a camp of their own, or join a smaller one. A roof keeps off the cold and the teeth, and helps you sleep.</p>
    <h4>THE CLEVER ARE COURTED</h4><p>When the world is crowded there is little room for children, and those who know more tend to have them first. So big brains spread, if their ideas survive.</p>
    <h4>DROP IN NEW LIFE</h4><p>Tap <b>Powers</b>, then <b>New life</b>, pick one and tap the ground. <b>New life</b> is three strangers with fresh minds. A <b>Wild one</b> has odd bodies and a big random brain. A <b>Super</b> mote has a giant brain copied from the cleverest person alive, every body gift, a long life and every idea it can hold. It glows gold, and its children may carry some of it on.</p>
    <h4>DRIVE THEM</h4><p>Tap someone, then <b>Drive</b>. Walk with your thumb (or tap the ground), and use the buttons for whatever is in reach: eat, fetch, build, fight, share, call. On a keyboard: arrows or WASD, space, Esc. Their brain keeps thinking, and takes over again when you press <b>Done</b>.</p>
    <h4>YOU CAN MOVE THEM</h4><p><b>Hold</b> someone and drag them where you want. Let go and they stay. Set them down among strangers and their words and ideas may catch on.</p>
    <h4>SIT BACK</h4><p>In the menu, <b>Director mode</b> hands the camera over. It follows whatever is happening, a hunt, a first idea, a super mote, and says what it is. Touch the screen to look around, then it carries on.</p>
    <h4>THE WILD</h4><p>Deer and sheep graze in herds, gulls and crows wheel overhead, and shoals of fish glide under the waves. Children play, dogs trot about and hens peck in the towns. They are only scenery: they cannot be picked up, they eat nothing and nothing eats them. The motes are the only ones who really live here.</p>
    <h4>TOWNS</h4><p>Every community has a fire at its heart, streets, and a lot for each building. They fetch wood and stone and put up houses, fields, a granary, a well, a meeting hall, a market, towers and walls. A <b>camp</b> becomes a <b>village</b>, a <b>town</b> and at last a <b>city</b>, and that takes a long time. A city keeps growing outward in districts well past its old wall, with a hundred people or more, more fields, wells, markets and lamps along its roads, and a long walk from one end to the other. Only very crowded places send a party out to settle somewhere new. Every place <b>claims the land</b> round it (the coloured ring from space), and bigger places claim more. When two big towns’ claims touch they fight over the border, and two great cities go to <b>war</b>: fighters meet between them, some do not come home, and a beaten city falls back to a town. Towns on the coast build a <b>dock</b> and row out for sea berries. Tap any building to hear what it is for.</p>
    <h4>HANDS</h4><p>Tap ✋ <b>Grab</b> and drag someone to carry them. Let go to put them down. <b>Powers</b> is one sheet: Help (feed, speak, new life), World (weather and groves, at the cross in the middle of the screen), Villages (what to do for one village) and Trouble.</p>
    <h4>DRAMA</h4><p>Once enough prowlers have been brought down, an <b>alpha</b> may come: huge, unafraid of fire, and it goes after whoever hurt it. Hungry people from two camps at one bare grove shove each other off it, and feuds are remembered. Pairs stay together, and whoever is left feels it. Save a friend from dying and you are a hero. In <b>Powers → Trouble</b> you can send storms, comets and a plague. Tap the ☆ on anyone to follow them: you get told when they are in trouble.</p>
    <h4>WEATHER AND BLESSINGS</h4><p>In <b>Powers</b>, rain fills the bushes where you are and drought strips them. On someone’s <b>Gift</b> page you can heal them or give them a longer life.</p>`,
  settings: () => `<label class="chk"><input type="checkbox" id="sSound" ${sndOn ? 'checked' : ''}> Sound</label>
    <label class="chk"><input id="cCount" type="checkbox" ${countEnabled() ? 'checked' : ''}> Share anonymous daily opens</label>
    <h4>YOUR WORLD</h4><p class="dim">It saves itself on this device. It only grows while you watch: close the app and everything waits for you.</p>
    <button class="big" id="sBackup">Save a backup file</button>
    <button class="big" id="sLoad">Load a backup file</button><input type="file" id="sFile" accept=".json,application/json" hidden>
    <button class="big bad" id="sNew">Make a new world<small>This one will be gone</small></button>
    <h4>ON YOUR PHONE</h4>${GET.settings()}`,
  about: () => `<div class="aboutHead"><div class="aboutName">MOTES X</div><div class="dim">made by <b>Mind Cappy</b></div></div>
    <p>A little planet of little people, each with a mind of its own. They learn, talk, build towns, fight wars, grow cleverer over the generations, and none of what they do is scripted.</p>
    <h4>WHAT IT IS MADE WITH</h4><p>Plain JavaScript, written by hand: no game engine, no libraries, no accounts, no servers. The planet is drawn with WebGL, the people, towns and wildlife on a 2D canvas on top, and the sounds are made on the spot. Every mind is a small recurrent neural network, written from scratch. Worlds are saved on this device and the app installs to a home screen and works with no signal. Time only passes while you are watching: close the app and the whole world holds its breath.</p>
    <h4>THE WORLD</h4><p>A round planet with a day and a night, weather, seas, shores and groves of berries in four colours. One colour is poison, and the land sometimes turns so that another one is. Prowlers hunt at the edges, and alpha prowlers hunt back. Deer, gulls and fish are only scenery. The people are the only ones who live here, and everyone you see has a name, a family and a story you can read.</p>
    <h4>WHAT THEY CAN SENSE</h4><p>Berries, friends, prowlers, water, fences and gates, odd finds and jobs to do, each on their left, ahead or right. Hunger, tiredness, night, how far home is, a friend who is hurt, a fire close by, a cry of food or danger, and what they remember.</p>
    <h4>WHAT THEY CAN DO</h4><p>Turn, walk, eat, share, fight, speak, pick things up, sleep and use a tool. They are born with instincts for staying alive and getting on, and their network decides the rest.</p>
    <h4>WHAT THEY CAN BECOME</h4><p><b>Learn</b> from what happens to them. <b>Copy</b> each other. <b>Speak</b>, with eight sounds whose meanings they invent. <b>Remember</b> good places. <b>Pair up</b> and raise children. <b>Evolve</b> bigger brains, from 8 up to 32 neurons, and eight new bodies: webbed feet, night eyes, big eyes, wings, fur, leaf skin, spines and a glow. <b>Invent</b> fire, homes and farming, and twelve bigger ideas that need a big enough head. <b>Build</b> camps that grow into villages, towns and great cities with streets, fields, halls, markets, walls and docks. <b>Row</b> out to sea for food. <b>Claim land</b>, quarrel over borders and go to war.</p>
    <h4>WHAT YOU CAN DO</h4><p>Look around, grab and carry people, drive one yourself, feed them, teach them words, drop in new life, change the weather, help a village, and bring storms, comets and plagues. Or sit back and let the Director film it.</p>
    <p class="dim">© 2026 Mind Cappy. All made up, all alive.</p>`,
};
$('body').onclick = e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.p === 'install' && GET.ready()) return GET.install();
  if (t.dataset.p) return openPage(t.dataset.p);
  if (t.dataset.go) { const m = w.byId.get(+t.dataset.go); if (m) visit(m.p, m.id); }
  else if (t.dataset.dir) dirStart();
  else if (t.dataset.town) { const town = w.towns.find(o => o.id === +t.dataset.town); if (town) { closePage(); setTool('look'); selId = 0; follow = false; goTo(town.p, clamp(Math.min(W_, H_) * 5, 1500, 3200)); renderCard(); } }
  else if (t.dataset.news) { const n = w.news[+t.dataset.news]; if (n) visit(n.p, n.id); }
  else if (t.dataset.evo) { const n = w.evo[+t.dataset.evo]; if (n) visit(n.p, n.id); }
  else if (t.dataset.show) {
    const m = w.byId.get(selId); if (!m) return;
    if (W.youShow(w, m, t.dataset.show)) { fanfare(); buzz([12, 40, 20]); newsSeen = w.t; save(); }
    const top = $('body').scrollTop; $('body').innerHTML = PAGE.gift(); paintPage(); $('body').scrollTop = top;
  }
  else if (t.dataset.gift) {
    const m = w.byId.get(selId); if (!m) return;
    const k = t.dataset.gift; W.youGift(w, m, k); fanfare(); buzz([12, 40, 20]); newsSeen = w.t; save();
    if (k === 'heal' || k === 'life') { closePage(); toast(k === 'heal' ? `${esc(m.name)} is well again and full.` : `${esc(m.name)} has three more days.`); return; }
    const top = $('body').scrollTop; $('body').innerHTML = PAGE.gift(); paintPage(); $('body').scrollTop = top;
  } else if (t.id === 'sInstall') GET.install();
  else if (t.id === 'sBackup') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([W.serialize(w)], { type: 'application/json' })); a.download = 'motes-x-world.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
  else if (t.id === 'sLoad') $('sFile').click();
  else if (t.id === 'sNew') { if (t.dataset.sure) { closePage(); newWorld(W.createWorld()); intro(); } else { t.dataset.sure = 1; t.firstChild.textContent = 'Tap again to make a new world'; } }
};
$('body').onchange = async e => {
  const t = e.target;
  if (t.id === 'sSound') { sndOn = t.checked; store.set('motes.snd', sndOn ? '1' : '0'); if (sndOn) say(0, 0.1); }
  else if (t.id === 'cCount') { try { localStorage.setItem('motes.countOpens', t.checked ? 'yes' : 'no'); } catch (_) { t.checked = false; toast('This browser could not save your privacy choice.'); return; } if (t.checked) countOpen(); }
  else if (t.id === 'sFile' && t.files[0]) { try { const nw = W.deserialize(await t.files[0].text()); closePage(); newWorld(nw); goTo(nw.people[0]?.p || nw.camps[0], R_NEAR()); toast('World loaded.'); } catch (_) { toast('That file is not a Motes X world.'); } }
};

// ---------- the phone's back gesture steps out of whatever is open, instead of leaving the app ----------
let held = false;
function hold() { if (!held) { held = true; history.pushState({ motes: 1 }, ''); } }
addEventListener('popstate', () => {
  held = false;
  if (mindOpen) closeMind();
  else if (page) { if (trail.length) openPage(trail.pop(), true); else closePage(); }
  else if (sheetOpen) closeSheet();
  else if (lifting) { lifting = 0; toast('Never mind. They stay where they are.', 2000); renderCard(); }
  else if (w.drive) stopDrive();
  else if (isTouch(tool)) setTool('look');
  else if (selId) { selId = 0; follow = false; renderCard(); }
  else return history.back();
  if (page || mindOpen || selId || sheetOpen || (w && w.drive)) hold();
});

// ---------- first sight ----------
function intro() {
  const el = $('intro'); closeMind(); cam.R = R_MIN(); cam.goalR = cam.goalC = null; selId = 0; follow = false; cam.c = w.camps[0].slice(); cam.up = [0, 1, 0]; levelUp(); renderCard();
  el.style.display = 'flex'; $('top').style.visibility = $('dock').style.visibility = 'hidden';
  el.innerHTML = `<div><h1>MOTES X</h1><p>A small world. Real minds.<br>Nobody has told them anything.</p></div><div><button class="warm" id="down">Come down</button>${GET.app() ? '' : '<button id="introGet">📲 Install app</button><div id="introHow" class="dim"></div>'}</div>`;
  if ($('introGet')) $('introGet').onclick = () => { if (GET.ready()) GET.install(); else { const h = $('introHow'); h.innerHTML = h.innerHTML ? '' : GET.how(); } };
  $('down').onclick = () => {
    el.style.display = 'none'; $('top').style.visibility = $('dock').style.visibility = 'visible'; store.set('motesx.seen', '1'); audio(); say(2, 0.1); setTimeout(() => say(5, 0.1), 220);
    goTo(w.camps[0], R_NEAR()); setTimeout(() => toast('These are the first people. Tap anyone.', 6000), 1400);
  };
}

// ---------- keeping the world ----------
const idb = (mode, fn) => new Promise((res, rej) => { const r = indexedDB.open('motesx', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onerror = () => rej(r.error); r.onsuccess = () => { const db = r.result, q = fn(db.transaction('kv', mode).objectStore('kv')); q.onsuccess = () => { res(q.result); db.close(); }; q.onerror = () => { rej(q.error); db.close(); }; }; });
let savedAt = 0;
function save() { if (!w || catching) return; savedAt = performance.now(); idb('readwrite', s => s.put({ world: W.serialize(w), at: Date.now(), cam: { c: cam.c, R: cam.R } }, 'world')).catch(() => {}); }
function newWorld(nw) { stopDrive(); closeMind(); w = nw; lifting = 0; selId = 0; follow = false; villages = []; villageAt = 0; anchors.clear(); newsSeen = w.news.length ? w.news[w.news.length - 1].t : 0; heardUpTo = w.t; planet.reseed(w.seed); decor = D.makeDecor(w.seed); wild = D.makeWildlife(w.seed); renderCard(); save(); }
let catching = null;
// The world only moves while you are watching it. Close the app, switch away, lock the phone: everything waits, exactly as it was.

// ---------- the loop ----------
let pillShown = '';
function pill() {
  const html = `<b>MOTES X</b><span class="dim">${W.light(w, cam.c) > 0 ? '☀️' : '🌙'} Day ${1 + Math.floor(w.t / W.DAY)} · ${w.people.length} people</span>`;
  if (html !== pillShown) $('pill').innerHTML = pillShown = html;
}
let last = performance.now(), acc = 0, uiAt = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  requestAnimationFrame(frame);
  if (!w || document.hidden) return;
  if (catching) { glide(1); camTick(dt); draw(now / 1000); pill(); return; }      // you can look around while the world catches up
  if (drag && w.byId.has(drag.m.id)) drag.m.held = w.t + 0.6;
  driveSteer();
  if (!paused && !STILL.has(page)) {
    acc = Math.min(acc + dt * speed, 0.5);
    const t0 = performance.now(), h = speed > 3 ? 0.1 : 0.05, budget = speed > 3 ? 12 : 9;   // fast-forward takes longer steps, and a little more of each frame
    while (acc >= h && performance.now() - t0 < budget) { remember(); W.step(w, h); acc -= h; }
    stepH = h;
  }
  glide(Math.min(1, acc / stepH));
  if (page) return;                                                  // pages cover the whole screen
  camTick(dt); draw(now / 1000); chatter(); driveUI();
  if (mindOpen) drawBrain(now / 1000);
  if (now - uiAt > 450) {
    uiAt = now;
    if (now - villageAt > 4000) { villageAt = now; villages = W.dialects(w); if (tool === 'speak') renderWords(); }
    farewell(); renderCard(); news(); dirTick(now);
    pill();
    if (now - savedAt > 20000) { savedAt = now; (window.requestIdleCallback || (f => setTimeout(f, 50)))(save, { timeout: 3000 }); }   // between frames, not in the middle of one
  }
}

// ---------- optional play counter: never sends world contents, a device identifier, or gameplay events ----------
function countEnabled() {
  try { return localStorage.getItem('motes.countOpens') === 'yes'; }
  catch (_) { return false; }
}
let countPending = false;
async function countOpen() {
  if (countPending || !countEnabled() || location.origin !== 'https://capsail.github.io' || document.hidden) return;
  const day = new Date().toISOString().slice(0, 10), key = 'p.motes';
  try {
    if (localStorage.getItem(key) === day) return;
    countPending = true;
    const database = 'projects/app-plays-qimpw/databases/(default)';
    const response = await fetch('https://firestore.googleapis.com/v1/' + database + '/documents:commit', {
      method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ writes: [{ transform: {
        document: database + '/documents/d/motes_' + day,
        fieldTransforms: [{ fieldPath: 'n', increment: { integerValue: '1' } }],
      } }] }),
    });
    if (response.ok) localStorage.setItem(key, day);
  } catch (_) {
    // Retry on a later open if the request could not be delivered.
  } finally {
    countPending = false;
  }
}

// ---------- start ----------
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = Date.now(); ptrs.clear(); down = pinch = null; keys.clear(); releaseStick(); if (w?.drive) w.drive.dir = w.drive.to = null; save(); }
  else { countOpen(); last = performance.now(); acc = 0; hiddenAt = 0; }
});
async function boot() {
  let rec = null; try { rec = await idb('readonly', s => s.get('world')); } catch (_) {}
  if (rec) try { w = W.deserialize(rec.world); } catch (_) { w = null; }
  const fresh = !w; if (fresh) w = W.createWorld();
  planet = makePlanet(glCv, w.seed); decor = D.makeDecor(w.seed); wild = D.makeWildlife(w.seed);
  if (!planet) { toast('This browser cannot draw the planet. It needs WebGL.', 60000); return; }
  newsSeen = w.news.length ? w.news[w.news.length - 1].t : 0; heardUpTo = w.t; villages = W.dialects(w);
  if (fresh) newsSeen = 0;
  if (fresh || !store.get('motesx.seen')) intro();
  else { cam.c = rec?.cam?.c || w.camps[0].slice(); cam.R = clamp(rec?.cam?.R || R_NEAR(), R_MIN(), R_MAX); levelUp(); }
  requestAnimationFrame(frame); countOpen();
  if (location.hostname === 'localhost') window.__x = { screenOf: m => { const q = proj(at(m)); return q[2] > 0.2 && q[0] > 0 && q[0] < W_ && q[1] > 60 && q[1] < H_ - 120 ? [q[0], q[1] - cam.R * 0.006] : null; }, state: () => ({ tool, sheetOpen, sheetTab, page, mindOpen, lifting, drag: !!drag, down: !!down, ptrs: ptrs.size, drive: !!w.drive, dir: DIR.on, paused, speed, selId, follow, catching: !!catching, touch: isTouch(tool) }), get wild() { return wild; }, set wild(v) { wild = v; }, personAt, get drag() { return drag; }, draw: () => { glide(1); draw(performance.now() / 1000); }, get w() { return w; }, cam, W, B, goTo, setTool, openPage, openMind, save, newWorld, sel: id => { selId = id; renderCard(); } };
}
boot();
if ('serviceWorker' in navigator && location.protocol.startsWith('http') && location.hostname !== 'localhost') navigator.serviceWorker.register('sw.js').catch(() => {});
