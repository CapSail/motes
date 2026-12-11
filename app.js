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

const glCv = $('gl'), cv = $('c'), ctx = cv.getContext('2d');
let W_ = 0, H_ = 0, dpr = 1, w = null, planet = null;
const anchors = new Map();
let tool = 'look', selId = 0, follow = false, paused = false, speed = 1, lastWord = 0, villages = [], villageAt = 0;
let decor = null;
const cam = { c: [0, 0, 1], up: [0, 1, 0], R: 160, goalC: null, goalR: null, vx: 0, vy: 0 };
const R_MIN = () => Math.min(W_, H_) * 0.42, R_MAX = 5600, R_NEAR = () => clamp(Math.min(W_, H_) * 8, 2400, 4600);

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
  const k = 1 - Math.exp(-dt * 4);
  if (cam.goalC) { cam.c = norm([0, 1, 2].map(i => cam.c[i] + (cam.goalC[i] - cam.c[i]) * k)); levelUp(); if (!follow && W.dist(cam.c, cam.goalC) < 0.003) cam.goalC = null; }
  if (cam.goalR) { cam.R *= Math.pow(cam.goalR / cam.R, k * 0.9); if (Math.abs(cam.goalR - cam.R) < cam.goalR * 0.01) cam.goalR = null; }
  if (!ptrs.size && (cam.vx || cam.vy)) { pan(cam.vx * dt, cam.vy * dt); const f = Math.exp(-dt * 4); cam.vx *= f; cam.vy *= f; if (Math.hypot(cam.vx, cam.vy) < 8) cam.vx = cam.vy = 0; }
  if ($('intro').style.display === 'flex') pan(-dt * cam.R * 0.09, 0);
}

// ---------- drawing the living things ----------
const dayAt = (p, sun) => clamp((dot(p, sun) + 0.16) / 0.46, 0, 1);
function draw(t) {
  const panel = $('words').style.display === 'block' ? $('words') : $('card').style.display === 'block' ? $('card') : null;
  const wantX = panel && sideways() ? panel.offsetWidth / 2 : 0, wantY = panel && !sideways() ? Math.max(0, H_ / 2 - (panel.offsetTop + 70) / 2) : 0;
  liftX += (wantX - liftX) * 0.12; liftY += (wantY - liftY) * 0.12;
  R3 = right(); cx = W_ / 2 - liftX; cy = H_ / 2 - liftY;
  const sun = W.sunDir(w);
  planet.draw(cx, cy, cam.R, [...R3, ...cam.up, ...cam.c], sun, t, glCv.width / W_);
  const c = ctx, R = cam.R;
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W_, H_);
  const S = R * 0.0068, near = S > 3.4;
  const items = [], lights = [];
  if (near && decor) decor.draw(c, proj, cam, Math.hypot(W_, H_) / 2 / R, R, p => dayAt(p, sun), t, W_, H_);
  const see = (p, margin) => { const q = proj(p); if (q[2] < 0.12 || q[0] < -margin || q[0] > W_ + margin || q[1] < -margin || q[1] > H_ + margin * 2) return null; return q; };
  const add = (list, fn) => { for (const o of list) { const q = see(o.p, S * 6); if (q) items.push([q[1], q, o, fn]); } };
  const addWalkers = (list, fn) => { for (const o of list) { const p = at(o), q = see(p, S * 6); if (q) items.push([q[1], q, o, (o, x, y, k) => { const g = gh(o), real = o.walk; o.walk = g.walk; fn(o, x, y, k, dayAt(p, sun), facing(o)); o.walk = real; }, p]); } };
  if (near) {
    add(w.bushes, (o, x, y, k, day) => D.bush(c, o, x, y, R * 0.0078 * k, day, t));
    add(w.huts, (o, x, y, k, day) => { D.hut(c, o, x, y, R * 0.0092 * k, day); if (day < 0.55) lights.push([x, y - R * 0.004, R * 0.022, '255,180,90', (0.55 - day) * 0.8]); });
  } else if (S > 1.2) for (const b of w.bushes) { if (!b.tree) continue; const q = see(b.p, 10); if (q) D.ball(c, q[0], q[1], S * 0.9, `hsl(140 40% ${12 + 16 * dayAt(b.p, sun)}%)`); }
  for (const f of w.fires) { const q = see(f.p, S * 8); if (!q) continue; const day = dayAt(f.p, sun); if (near) items.push([q[1], q, f, (o, x, y, k) => D.fire(c, x, y, R * 0.006 * k, t, o.p[0] * 100)]); lights.push([q[0], q[1], Math.max(5, R * 0.034), '255,150,50', 0.25 + (1 - day) * 0.4]); }
  for (const d of w.drops) { const q = see(d.p, 20); if (q) items.push([q[1], q, d, (o, x, y) => { D.ball(c, x, y - S * 0.2, Math.max(1.2, S * 0.22), D.BERRY[o.c]); }]); }
  if (near) {
    addWalkers(w.people, (m, x, y, k, day, f) => D.person(c, m, x, y, R * 0.0066 * m.mind.g.size * k, f, t, day, w.t));
    addWalkers(w.hunters, (h, x, y, k, day, f) => D.hunter(c, h, x, y, R * 0.0072 * k, f, t, day));
  }
  items.sort((a, b) => a[0] - b[0]);
  const sel = selId && w.byId.get(selId);
  if (sel) { const q = see(at(sel), 50); if (q) { c.strokeStyle = '#ffd34d'; c.lineWidth = 2.5; c.setLineDash([7, 5]); c.lineDashOffset = -t * 14; c.beginPath(); c.ellipse(q[0], q[1], Math.max(9, S * 1.5), Math.max(5, S * 0.7), 0, 0, 6.2832); c.stroke(); c.setLineDash([]); } }
  for (const [, q, o, fn] of items) fn(o, q[0], q[1], 0.45 + 0.55 * q[2], dayAt(o.p, sun));
  if (!near) {                                             // from far up, a person is a mote of their family's colour
    for (const m of w.people) { const q = see(at(m), 6); if (q) D.ball(c, q[0], q[1], Math.max(1.4, S * 0.8), D.skin(m.mind.g.hue, 68, 85)); }
    for (const h of w.hunters) { const q = see(at(h), 6); if (q) D.ball(c, q[0], q[1], Math.max(1.6, S * 0.9), '#ff4fd0'); }
    for (const o of w.huts) { const q = see(o.p, 6); if (q && dayAt(o.p, sun) < 0.5) lights.push([q[0], q[1], Math.max(4, R * 0.018), '255,190,100', 0.55]); }
  }
  c.save(); c.globalCompositeOperation = 'lighter';
  for (const [x, y, r, rgb, a] of lights) D.glow(c, x, y, r, rgb, a);
  for (const f of w.fx) {
    const q = see(f.p, 60); if (!q) continue; const age = w.t - f.t;
    if (f.k === 'soul') { D.glow(c, q[0], q[1] - age * 34, Math.max(6, S * 1.6), '190,200,255', Math.max(0, 0.8 - age * 0.32)); }
    else if (age < 0.5) { D.glow(c, q[0], q[1], Math.max(30, R * 0.05), '255,240,190', 1 - age * 2); c.strokeStyle = '#fff6cc'; c.lineWidth = 3; c.beginPath(); let x = q[0], y = q[1]; c.moveTo(x, y); while (y > -20) { y -= 28; x += Math.sin(y * 3.7 + f.t) * 14; c.lineTo(x, y); } c.stroke(); }
  }
  if (w.you && w.t - w.you.t < 1.2) { const q = see(w.you.p, 80); if (q) { const a = w.t - w.you.t; c.strokeStyle = `rgba(190,175,255,${1 - a / 1.2})`; c.lineWidth = 3; for (const k of [0, 0.25]) { c.beginPath(); c.arc(q[0], q[1], 12 + (a + k) * R * 0.06, 0, 6.2832); c.stroke(); } } }
  c.restore();
  c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const v of w.voices) {
    const m = v.id ? w.byId.get(v.id) : null; if (v.id && (!m || !near)) continue;
    const q = see(m ? at(m) : v.p, 40); if (q) D.bubble(c, q[0], q[1] - (m ? S * 2.9 : 20), v.word, m ? m.mind.g.hue : null, w.t - v.t);
  }
  if (sel && near) label(sel, S);
  if (R > R_MIN() * 1.5 && R < 1500) for (const v of villages) {
    let a = anchors.get(v.key); anchors.set(v.key, a = a ? norm([0, 1, 2].map(i => a[i] + (v.p[i] - a[i]) * 0.03)) : v.p.slice());
    const q = see(a, 80); if (!q || q[2] < 0.5) continue;
    const text = `${v.name}'s people`, sub = v.words.map((x, i) => (x < 0 ? '' : `${B.WORDS[x]} = ${B.MEANINGS[i]}`)).filter(Boolean).slice(0, 2).join('   ');
    c.font = '700 14px system-ui'; c.lineWidth = 4; c.strokeStyle = '#060818cc'; c.strokeText(text, q[0], q[1] - 26); c.fillStyle = '#fff'; c.fillText(text, q[0], q[1] - 26);
    c.font = '12px system-ui'; c.strokeText(sub, q[0], q[1] - 11); c.fillStyle = '#ffd98a'; c.fillText(sub, q[0], q[1] - 11);
  }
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
function chatter() {
  if (!sndOn || !AC || cam.R < 900) return;
  for (const v of w.voices) {
    if (v.t <= heardUpTo || !v.id) continue; heardUpTo = v.t;
    const q = proj(v.p), d = Math.hypot(q[0] - cx, q[1] - cy); if (q[2] < 0.5 || d > Math.max(W_, H_) * 0.5) continue;
    const m = w.byId.get(v.id); say(v.word, 0.045 * (1 - d / Math.max(W_, H_)), 1.7 - (m ? m.mind.g.size * 0.6 : 0.6)); break;
  }
}
const buzz = p => { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(p); } catch (_) {} };

// ---------- messages ----------
let toastT = 0, newsSeen = 0, toastAt = 0;
function toast(text, ms = 4200) { const el = $('toast'); el.innerHTML = text; el.classList.add('show'); clearTimeout(toastT); toastAt = performance.now(); toastT = setTimeout(() => el.classList.remove('show'), ms); }
function news() {
  if ($('intro').style.display === 'flex' || performance.now() - toastAt < 9000) return;
  const fresh = w.news.find(n => n.t > newsSeen && n.kind !== 'life'); if (!fresh) return;
  newsSeen = fresh.t; toast(esc(fresh.text), 5200);
}

// ---------- the card: who is this, and what are they up to ----------
let saidAt = 0, wordsShown = '';
const O = (m, n) => m.mind.out[B.ACTS.indexOf(n)];
function doing(m) {
  const act = w.t - m.actT < 2 ? m.act : null;
  if (m.asleep) return 'Asleep.';
  if (act) return { eat: 'Eating.', sick: 'Feeling sick from those berries.', share: 'Sharing a meal.', hit: 'Fighting a prowler.', build: 'Building.', love: 'In love.', happy: 'Happy about you.', hurt: 'Hurting.' }[act] || 'Busy.';
  const top = B.why(m.mind, Math.abs(O(m, 'turn')) > 0.35 ? B.ACTS.indexOf('turn') : B.ACTS.indexOf('walk'), 4);
  const names = [...new Set(top.map(x => x.name))];
  const has = k => names.some(n => n.startsWith(k));
  if (has('hunter')) return 'Getting away from a prowler.';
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
function renderCard() {
  const el = $('card'), m = selId && w.byId.get(selId);
  if (!m || tool === 'speak' || $('page').style.display === 'flex') { el.style.display = 'none'; return; }
  const age = (m.age / W.DAY).toFixed(1);
  el.style.display = 'block';
  if (el.dataset.id !== String(selId)) {
    el.dataset.id = selId;
    el.innerHTML = `<h3><span style="background:${D.skin(m.mind.g.hue)}"></span><b></b><button class="x" data-a="x">✕</button></h3><div class="dim" data-s="sub"></div><div class="bar"><i data-s="e"></i></div><div class="now" data-s="now"></div>
      <div class="btns"><button data-a="brain" class="on">🧠 Mind</button><button data-a="follow"></button><button data-a="pet">Pet</button><button data-a="scold">Scold</button><button data-a="fav"></button></div>`;
  }
  el.querySelector('h3 b').textContent = m.name;
  const s = k => el.querySelector(`[data-s="${k}"]`);
  s('sub').textContent = `Generation ${m.gen} · ${age} days old · ${m.kids} ${m.kids === 1 ? 'child' : 'children'}${m.skills.size ? ' · can ' + [...m.skills].map(k => W.SKILLS[k]).join(', ') : ''}`;
  s('e').style.width = Math.round(m.e * 100) + '%';
  if (el.dataset.said !== String(selId) || performance.now() - saidAt > 1300) { el.dataset.said = selId; saidAt = performance.now(); s('now').textContent = doing(m); }
  el.querySelector('[data-a="follow"]').textContent = follow ? 'Stop' : 'Follow';
  el.querySelector('[data-a="fav"]').textContent = m.fav ? '★' : '☆';
}
$('card').onclick = e => {
  const a = e.target.closest('[data-a]')?.dataset.a, m = w.byId.get(selId); if (!a) return;
  if (a === 'x' || !m) { selId = 0; follow = false; }
  else if (a === 'brain') openPage('mind');
  else if (a === 'follow') { follow = !follow; if (follow) goTo(m.p, Math.max(cam.R, R_NEAR())); else cam.goalC = null; }
  else if (a === 'fav') m.fav = !m.fav;
  else if (a === 'pet') { W.youPet(w, m); tone(620, 990, 0.18, 'sine', 0.08); buzz(14); toast(`${esc(m.name)} liked that. Whatever they were just doing, they will do more of.`); }
  else if (a === 'scold') { W.youScold(w, m); tone(240, 120, 0.18, 'sawtooth', 0.05); buzz([20, 40, 20]); toast(`${esc(m.name)} flinches. Whatever they were just doing, they will do less of.`); }
  renderCard();
};

// if the one you were with dies, say so
let kept = null;
function farewell() {
  const m = selId && w.byId.get(selId);
  if (m) { kept = m; return; }
  if (selId && kept && kept.id === selId) { toast(`${esc(kept.name)} died${kept.cause ? ' of ' + esc(kept.cause) : ''}. ${kept.kids ? `${kept.kids} ${kept.kids === 1 ? 'child carries' : 'children carry'} on.` : ''}`, 6000); selId = 0; follow = false; if (page === 'mind') closePage(); }
}

// ---------- speaking their language ----------
function renderWords() {
  const el = $('words'); if (tool !== 'speak') { el.style.display = 'none'; wordsShown = ''; return; }
  const here = nearestVillage(), mean = k => { const i = here ? here.words.indexOf(k) : -1; return i < 0 ? '' : B.MEANINGS[i]; };
  el.style.display = 'block';
  const html = `<p class="dim">${here ? `What ${esc(here.name)}'s people mean by each word.` : 'Go near some people to hear what words mean to them.'} Say one, then Feed or Zap to teach it.</p><div class="row">${B.WORDS.map((s, k) => `<button data-w="${k}" class="${k === lastWord ? 'on' : ''}">${s}<span>${mean(k)}</span></button>`).join('')}</div>`;
  if (html !== wordsShown) el.innerHTML = wordsShown = html;
}
const nearestVillage = () => villages.filter(v => W.dist(v.p, cam.c) < 0.45).sort((a, b) => W.dist(a.p, cam.c) - W.dist(b.p, cam.c))[0];
function speakAt(k, p) {
  lastWord = k; audio(); say(k, 0.13, 0.75); buzz(12);
  const r = W.youSay(w, k, p);
  toast(!r.heard ? 'Nobody is close enough to hear you.' : `${r.heard} heard “${B.WORDS[k]}”. ${r.understood ? `${r.understood} of them have a meaning for it.` : 'It means nothing to them yet. Feed them now and it will mean food.'}`);
  renderWords();
}
$('words').onclick = e => { const b = e.target.closest('[data-w]'); if (!b) return; const m = selId && w.byId.get(selId); speakAt(+b.dataset.w, m ? m.p : cam.c); };

// ---------- tools and touch ----------
const TIPS = { feed: 'Tap the ground to drop good berries. They remember who fed them.', zap: 'Lightning. Prowlers fear it and so does everyone else.', look: 'Tap anyone to meet them.' };
function setTool(t) {
  if (t === 'globe') { follow = false; selId = 0; cam.goalC = null; goTo(cam.c, R_MIN()); t = 'look'; }
  tool = t;
  for (const b of $('dock').children) b.classList.toggle('on', b.dataset.t === t);
  if (t !== 'look' && cam.R < 900) goTo(cam.c, R_NEAR());
  if (TIPS[t] && t !== 'look') toast(TIPS[t]);
  renderWords(); renderCard();
}
$('dock').onclick = e => { const b = e.target.closest('[data-t]'); if (b) { audio(); setTool(b.dataset.t); } };

function tap(sx, sy) {
  const p = unproj(sx, sy); if (!p) return;
  if (cam.R < 900 && tool === 'look') { follow = false; goTo(p, R_NEAR()); return; }
  if (tool === 'feed') { const n = W.youFeed(w, p); tone(420, 700, 0.12, 'sine', 0.07); buzz(10); if (n) toast(`${n} heard you say “${B.WORDS[lastWord]}” and then saw food. They are learning that it means food.`); return; }
  if (tool === 'zap') { W.youStrike(w, p); tone(900, 60, 0.4, 'sawtooth', 0.1); buzz([40, 20, 60]); return; }
  if (tool === 'speak') { speakAt(lastWord, p); return; }
  let best = null, bd = Math.max(30, cam.R * 0.011);
  for (const m of w.people) { const q = proj(at(m)); if (q[2] < 0.2) continue; const d = Math.hypot(q[0] - sx, q[1] - cam.R * 0.006 - sy); if (d < bd) { bd = d; best = m; } }
  if (best) { selId = best.id; tone(500, 760, 0.08, 'triangle', 0.05); if (follow) cam.goalC = best.p; if (!store.get('motesx.mind')) toast('Tap <b>Mind</b> to see inside their head.'); }
  else {
    const h = w.hunters.find(h => { const q = proj(at(h)); return Math.hypot(q[0] - sx, q[1] - sy) < 34; });
    if (h) toast('A prowler. It hunts the people, and fears fire.');
    selId = 0; follow = false;
  }
  renderCard();
}
const ptrs = new Map(); let down = null, pinch = null;
cv.addEventListener('pointerdown', e => {
  try { cv.setPointerCapture(e.pointerId); } catch (_) {}
  ptrs.set(e.pointerId, [e.clientX, e.clientY]); cam.vx = cam.vy = 0; cam.goalR = null;
  if (ptrs.size === 1) down = { x: e.clientX, y: e.clientY, moved: false, at: performance.now(), lx: e.clientX, ly: e.clientY, lt: performance.now() };
  else { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), R: cam.R, mx: (a[0] + b[0]) / 2, my: (a[1] + b[1]) / 2 }; if (down) down.moved = true; }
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
  if (!down) return;
  if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 9) down.moved = true;
  if (!down.moved) return;
  const now = performance.now(), dx = e.clientX - down.lx, dy = e.clientY - down.ly, dt = Math.max(8, now - down.lt) / 1000;
  follow = false; cam.goalC = null; pan(dx, dy);
  cam.vx = cam.vx * 0.5 + dx / dt * 0.5; cam.vy = cam.vy * 0.5 + dy / dt * 0.5; down.lx = e.clientX; down.ly = e.clientY; down.lt = now;
});
function up(e) {
  if (!ptrs.delete(e.pointerId)) return;
  if (ptrs.size) { pinch = null; const [a] = [...ptrs.values()]; if (down) { down.lx = a[0]; down.ly = a[1]; down.moved = true; down.lt = performance.now(); } cam.vx = cam.vy = 0; return; }
  if (down && !down.moved && e.type === 'pointerup') { audio(); tap(e.clientX, e.clientY); }
  else if (down && performance.now() - down.lt > 90) cam.vx = cam.vy = 0;
  down = pinch = null;
}
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('wheel', e => { e.preventDefault(); cam.goalR = null; cam.R = clamp(cam.R * Math.exp(-e.deltaY * 0.0016), R_MIN(), R_MAX); }, { passive: false });

$('bPause').onclick = () => { paused = !paused; $('bPause').textContent = paused ? '▶' : '⏸'; };
$('bSpeed').onclick = () => { speed = speed === 1 ? 3 : speed === 3 ? 8 : 1; $('bSpeed').textContent = speed + '×'; };
$('bMenu').onclick = () => openPage('menu');

// ---------- pages ----------
let page = '', trail = [], mindAt = 0;
const TITLES = { menu: 'Motes X', mind: 'Mind', people: 'People', words: 'Villages and words', story: 'The story', how: 'How it works', settings: 'Settings', about: 'About' };
function openPage(name, back) {
  if (!back && page && page !== name) trail.push(page);
  page = name; $('page').style.display = 'flex'; $('pTitle').textContent = TITLES[name]; $('pBack').style.visibility = trail.length ? 'visible' : 'hidden';
  const b = $('body'); b.scrollTop = 0; b.innerHTML = PAGE[name](); renderCard();
  if (name === 'mind') { store.set('motesx.mind', '1'); mindAt = 0; }
}
function closePage() { page = ''; trail = []; $('page').style.display = 'none'; renderCard(); }
$('pClose').onclick = closePage;
$('pBack').onclick = () => openPage(trail.pop() || 'menu', true);

const when = t => `day ${1 + Math.floor(t / W.DAY)}`;
const PAGE = {
  menu: () => `<button class="big" data-p="people">👥 People<small>${w.people.length} alive. Find anyone.</small></button>
    <button class="big" data-p="words">💬 Villages and words<small>What they have taught each other to say</small></button>
    <button class="big" data-p="story">📖 The story<small>Firsts, finds and farewells</small></button>
    <button class="big" data-p="how">✨ How it works<small>What is really going on in their heads</small></button>
    <button class="big" data-p="settings">⚙️ Settings<small>Sound, backups, a new world</small></button>
    <button class="big" data-p="about">About</button>`,
  people: () => {
    const list = w.people.slice().sort((a, b) => (b.fav ? 1 : 0) - (a.fav ? 1 : 0) || b.kids - a.kids || b.age - a.age);
    return list.slice(0, 80).map(m => `<div class="item"><span style="width:16px;height:16px;border-radius:50%;background:${D.skin(m.mind.g.hue)}"></span><div><b>${m.fav ? '★ ' : ''}${esc(m.name)}</b><br><span class="dim">Generation ${m.gen} · ${m.kids} children${m.parents ? ' · child of ' + esc(m.parents.join(' and ')) : ''}</span></div><button data-go="${m.id}">Find</button></div>`).join('');
  },
  words: () => {
    villages = W.dialects(w);
    if (!villages.length) return '<p class="dim">No village is big enough to have words of its own yet.</p>';
    return `<p class="dim">Nobody gave them these. Each village settled on its own by saying things and being understood. Villages that grow apart end up with different words.</p>` +
      villages.map((v, i) => `<div class="item"><div><b>${esc(v.name)}'s people</b> <span class="dim">${v.n}</span><br>${v.words.map((x, k) => `<span class="chip">${x < 0 ? '<span class="dim">no word yet</span>' : `<b>${B.WORDS[x]}</b>`} ${B.MEANINGS[k]}</span>`).join('')}</div><button data-village="${i}">Visit</button></div>`).join('');
  },
  story: () => w.news.length ? w.news.slice().reverse().map((n, i) => `<div class="item"><div>${esc(n.text)}<br><span class="dim">${when(n.t)}</span></div>${n.p ? `<button data-news="${w.news.length - 1 - i}">Go</button>` : ''}</div>`).join('') : '<p class="dim">Nothing yet.</p>',
  how: () => `<p>Every person here has their own <b>neural network</b>. It takes in what they see, hear and feel, and decides what to do. Nothing they do is scripted. Tap someone, then <b>Mind</b>, to watch it work.</p>
    <h4>THEY LEARN WHILE THEY LIVE</h4><p>Good things strengthen whatever led to them. Pain weakens it. You can do both yourself with <b>Pet</b> and <b>Scold</b>.</p>
    <h4>THEY LEARN FROM EACH OTHER</h4><p>One berry colour on this world is poisonous, and nobody is born knowing which. Whoever sees somebody get sick remembers.</p>
    <h4>THEY MAKE UP WORDS</h4><p>There are eight sounds and no meanings. Meanings grow when one says something and another can see what they meant.</p>
    <h4>YOU CAN TEACH THEM</h4><p>Choose <b>Speak</b> and say a word near them. Then <b>Feed</b> them, and the word starts to mean food. Zap nearby and it starts to mean danger. Say it again later and watch.</p>
    <h4>THEY CHANGE OVER GENERATIONS</h4><p>Children get a mix of both parents’ networks, with small mistakes. What works gets passed on.</p>
    <h4>THEY INVENT</h4><p>Fire, homes and planting are worked out by somebody trying, then copied by whoever watches.</p>`,
  settings: () => `<label class="chk"><input type="checkbox" id="sSound" ${sndOn ? 'checked' : ''}> Sound</label>
    <label class="chk"><input id="cCount" type="checkbox" ${countEnabled() ? 'checked' : ''}> Share anonymous daily opens</label>
    <h4>YOUR WORLD</h4><p class="dim">It saves itself on this device.</p>
    <button class="big" id="sBackup">Save a backup file</button>
    <button class="big" id="sLoad">Load a backup file</button><input type="file" id="sFile" accept=".json,application/json" hidden>
    <button class="big bad" id="sNew">Make a new world<small>This one will be gone</small></button>
    <h4>ON YOUR PHONE</h4><p class="dim">In your browser’s menu choose “Add to Home screen” or “Install app”. It then opens full screen and works without a connection.</p>`,
  about: () => `<p><b>Motes X</b></p><p>A small world of small minds. Each one learns, talks and dies, and passes something on.</p><p class="dim">It runs entirely on your device.</p>`,
  mind: () => {
    const m = w.byId.get(selId); if (!m) return '<p class="dim">They are gone.</p>';
    return `<p style="margin:0 0 8px"><b style="font-size:19px">${esc(m.name)}</b> <span class="dim">is thinking, right now</span></p><canvas id="brainCv"></canvas><div id="mindText"></div>`;
  },
};
$('body').onclick = e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.p) return openPage(t.dataset.p);
  if (t.dataset.go) { const m = w.byId.get(+t.dataset.go); if (!m) return; closePage(); selId = m.id; follow = true; goTo(m.p, R_NEAR()); renderCard(); }
  else if (t.dataset.village) { const v = villages[+t.dataset.village]; closePage(); follow = false; selId = 0; goTo(v.p, R_NEAR()); }
  else if (t.dataset.news) { const n = w.news[+t.dataset.news]; closePage(); follow = false; selId = 0; goTo(n.p, R_NEAR()); }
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

// the network, drawn as it fires: senses on the left, memory in the middle, what it does on the right
function drawMind(t) {
  const m = w.byId.get(selId), el = $('brainCv'); if (!m || !el) return;
  const wd = el.clientWidth, ht = 640; if (el.width !== Math.round(wd * dpr)) { el.width = wd * dpr; el.height = ht * dpr; el.style.height = ht + 'px'; }
  const c = el.getContext('2d'), mind = m.mind, NI = B.NIN;
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, wd, ht);
  const ix = 104, ox = wd - 62, mx = (ix + ox) / 2, iy = i => 22 + i * (ht - 36) / (NI - 1), hy = k => 120 + k * (ht - 240) / (B.NH - 1), oy = a => 60 + a * (ht - 120) / (B.NOUT - 1);
  const wire = (x0, y0, x1, y1, v, gold) => {
    const s = Math.min(1, Math.abs(v) / 2); if (s < 0.08) return;
    c.beginPath(); c.moveTo(x0, y0); c.bezierCurveTo((x0 + x1) / 2, y0, (x0 + x1) / 2, y1, x1, y1);
    c.strokeStyle = gold ? `rgba(255,211,77,${0.35 + s * 0.6})` : v > 0 ? `rgba(95,227,154,${0.15 + s * 0.65})` : `rgba(255,107,129,${0.15 + s * 0.65})`; c.lineWidth = 0.6 + s * 3.4; c.stroke();
    c.beginPath(); c.setLineDash([2, 14]); c.lineDashOffset = -t * 34; c.moveTo(x0, y0); c.bezierCurveTo((x0 + x1) / 2, y0, (x0 + x1) / 2, y1, x1, y1); c.strokeStyle = `rgba(255,255,255,${s * 0.7})`; c.lineWidth = 1.6; c.stroke(); c.setLineDash([]);
  };
  for (let a = 0; a < B.NOUT; a++) {
    for (let i = 1; i < NI; i++) if (mind.in[i]) { const k = a * NI + i, v = mind.w[k] * mind.in[i]; if (Math.abs(v) > 0.22) wire(ix, iy(i), ox, oy(a), v, Math.abs(mind.w[k] - mind.g.w[k]) > 0.25); }
    for (let k = 0; k < B.NH; k++) { const v = mind.g.w[B.NIN * B.NOUT + B.NH * B.NIN + B.NH * B.NH + a * B.NH + k] * mind.h[k]; if (Math.abs(v) > 0.35) wire(mx, hy(k), ox, oy(a), v); }
  }
  const node = (x, y, r, v, rgb) => { const s = Math.min(1, Math.abs(v)); if (s > 0.05) D.glow(c, x, y, r * 3, rgb, s * 0.55); D.ball(c, x, y, r, s > 0.05 ? `rgb(${rgb})` : '#2a3158'); };
  c.textBaseline = 'middle';
  for (let i = 0; i < NI; i++) { const v = mind.in[i]; node(ix, iy(i), 4.5, v, v < 0 ? '255,150,110' : '140,190,255'); c.textAlign = 'right'; c.font = `${Math.abs(v) > 0.05 ? 700 : 400} 11.5px system-ui`; c.fillStyle = Math.abs(v) > 0.05 ? '#fff' : '#666f96'; c.fillText(B.SENSES[i], ix - 10, iy(i)); }
  for (let k = 0; k < B.NH; k++) node(mx, hy(k), 5.5, mind.h[k], mind.h[k] > 0 ? '190,160,255' : '255,120,170');
  for (let a = 0; a < B.NOUT; a++) {
    const v = mind.out[a], on = a === 0 ? Math.abs(v) > 0.3 : v > 0.2; node(ox, oy(a), 8, on ? v : 0, '255,211,77');
    c.textAlign = 'left'; c.font = `${on ? 800 : 400} 13px system-ui`; c.fillStyle = on ? '#ffd34d' : '#7c85ad'; c.fillText(a === 0 && on ? (v > 0 ? 'turn left' : 'turn right') : B.ACTS[a], ox + 12, oy(a));
  }
  c.textAlign = 'center'; c.font = '11px system-ui'; c.fillStyle = '#8d97c4'; c.fillText('memory', mx, 100);
  if (performance.now() - mindAt > 800) { mindAt = performance.now(); mindText(m); }
}
function mindText(m) {
  const el = $('mindText'); if (!el) return;
  const mind = m.mind, taste = mind.q;
  const berries = B.COLORS.map((n, i) => `<span class="chip"><b style="color:${D.BERRY[i]}">●</b> ${n}: ${taste[i] > 0.25 ? 'good' : taste[i] < -0.25 ? 'poison' : 'not sure'}</span>`).join('');
  const words = B.MEANINGS.map((n, i) => { const k = B.knownWord(mind, i); return `<span class="chip">${k < 0 ? '<span class="dim">no word</span>' : `<b>${B.WORDS[k]}</b>`} ${n}</span>`; }).join('');
  const changed = B.learned(mind, 4).map(l => `<div class="chip">${l.d > 0 ? 'more' : 'less'} “${l.to}” when “${esc(l.from)}”</div>`).join('') || '<span class="dim">Nothing much yet. They are young.</span>';
  const friends = [...m.friends].filter(([id, v]) => v > 0.3 && w.byId.has(id)).map(([id]) => `<span class="chip">${esc(w.byId.get(id).name)}</span>`).slice(-8).join('') || '<span class="dim">Nobody close yet.</span>';
  el.innerHTML = `<p class="dim" style="font-size:13px">${esc(doing(m))} Green wires push, red wires hold back, gold wires changed during this life.</p>
    <h4>BERRIES</h4>${berries}<h4>WORDS</h4>${words}<h4>REWIRED BY LIFE</h4>${changed}<h4>CLOSE TO</h4>${friends}<h4>ABOUT YOU</h4><p>${m.yours > 0.3 ? 'Trusts you.' : m.yours < -0.2 ? 'Is wary of you.' : 'Has not made up their mind about you.'}</p>`;
}

// ---------- first sight ----------
function intro() {
  const el = $('intro'); cam.R = R_MIN(); cam.goalR = cam.goalC = null; selId = 0; follow = false; cam.c = w.camps[0].slice(); cam.up = [0, 1, 0]; levelUp();
  el.style.display = 'flex'; $('top').style.visibility = $('dock').style.visibility = 'hidden';
  el.innerHTML = `<div><h1>MOTES X</h1><p>A small world. Real minds.<br>Nobody has told them anything.</p></div><div><button class="warm" id="down">Come down</button></div>`;
  $('down').onclick = () => {
    el.style.display = 'none'; $('top').style.visibility = $('dock').style.visibility = 'visible'; store.set('motesx.seen', '1'); audio(); say(2, 0.1); setTimeout(() => say(5, 0.1), 220);
    goTo(w.camps[0], R_NEAR()); setTimeout(() => toast('These are the first people. Tap anyone.', 6000), 1400);
  };
}

// ---------- keeping the world ----------
const idb = (mode, fn) => new Promise((res, rej) => { const r = indexedDB.open('motesx', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onerror = () => rej(r.error); r.onsuccess = () => { const db = r.result, q = fn(db.transaction('kv', mode).objectStore('kv')); q.onsuccess = () => { res(q.result); db.close(); }; q.onerror = () => { rej(q.error); db.close(); }; }; });
let savedAt = 0;
function save() { if (!w || catching) return; savedAt = performance.now(); idb('readwrite', s => s.put({ world: W.serialize(w), at: Date.now(), cam: { c: cam.c, R: cam.R } }, 'world')).catch(() => {}); }
function newWorld(nw) { w = nw; selId = 0; follow = false; villages = []; villageAt = 0; newsSeen = w.news.length ? w.news[w.news.length - 1].t : 0; heardUpTo = w.t; planet.reseed(w.seed); decor = D.makeDecor(w.seed); save(); }
let catching = null;
function catchUp(away) {
  if (away < 90 || catching) return;
  const secs = Math.min(away * 0.25, 360), total = Math.floor(secs / 0.1), before = { born: w.born, died: w.died, t: w.t };
  catching = { done: 0, total };
  const run = () => {
    const t0 = performance.now();
    while (catching.done < total && performance.now() - t0 < 60) { W.step(w, 0.1); catching.done++; }
    if (catching.done < total) { toast(`Bringing your world up to now… ${Math.round(catching.done / total * 100)}%`, 2000); return setTimeout(run, 0); }
    catching = null; newsSeen = w.t; heardUpTo = w.t; save();
    const firsts = w.news.filter(n => n.t > before.t && n.kind !== 'life').slice(-2).map(n => esc(n.text)).join('<br>');
    toast(`While you were away: ${w.born - before.born} born, ${w.died - before.died} died.${firsts ? '<br>' + firsts : ''}`, 9000);
  };
  run();
}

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
  if (!paused && page !== 'menu' && page !== 'settings') {
    acc = Math.min(acc + dt * speed, 0.5);
    const t0 = performance.now();
    while (acc >= 0.05 && performance.now() - t0 < 24) { remember(); W.step(w, 0.05); acc -= 0.05; }
  }
  glide(Math.min(1, acc / 0.05));
  if (page === 'mind') { drawMind(now / 1000); return; }
  if (page) return;
  camTick(dt); draw(now / 1000); chatter();
  if (now - uiAt > 450) {
    uiAt = now;
    if (now - villageAt > 4000) { villageAt = now; villages = W.dialects(w); if (tool === 'speak') renderWords(); }
    farewell(); renderCard(); news();
    pill();
    if (now - savedAt > 20000) save();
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
  if (document.hidden) { hiddenAt = Date.now(); ptrs.clear(); down = pinch = null; save(); }
  else { countOpen(); last = performance.now(); if (hiddenAt && w) catchUp((Date.now() - hiddenAt) / 1000); hiddenAt = 0; }
});
async function boot() {
  let rec = null; try { rec = await idb('readonly', s => s.get('world')); } catch (_) {}
  if (rec) try { w = W.deserialize(rec.world); } catch (_) { w = null; }
  const fresh = !w; if (fresh) w = W.createWorld();
  planet = makePlanet(glCv, w.seed); decor = D.makeDecor(w.seed);
  if (!planet) { toast('This browser cannot draw the planet. It needs WebGL.', 60000); return; }
  newsSeen = w.news.length ? w.news[w.news.length - 1].t : 0; heardUpTo = w.t; villages = W.dialects(w);
  if (fresh) newsSeen = 0;
  if (fresh || !store.get('motesx.seen')) intro();
  else { cam.c = rec?.cam?.c || w.camps[0].slice(); cam.R = clamp(rec?.cam?.R || R_NEAR(), R_MIN(), R_MAX); levelUp(); catchUp((Date.now() - (rec?.at || Date.now())) / 1000); }
  requestAnimationFrame(frame); countOpen();
  if (location.hostname === 'localhost') window.__x = { draw: () => { glide(1); draw(performance.now() / 1000); }, get w() { return w; }, cam, W, B, goTo, setTool, openPage, save, sel: id => { selId = id; renderCard(); } };
}
boot();
if ('serviceWorker' in navigator && location.protocol.startsWith('http') && location.hostname !== 'localhost') navigator.serviceWorker.register('sw.js').catch(() => {});
