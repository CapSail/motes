// 🎬 Director mode: the dish films itself. This file is the camera and the pacing: it picks a scene, flies there,
// holds the sim nearly still on the way so the moment is still happening on arrival, says what you are looking at,
// stays to see how it ends, and moves on. Touch the dish to take the camera back.
//   director-scenes.js   what can be filmed, and how each story is followed
//   director-lines.js    everything it says
//   director-draw.js     the rings, names and arrows that show who is who
import { findScenes, observer, deathOf, TONE } from './director-scenes.js';
import { wording, fill } from './director-lines.js';
import { drawScene } from './director-draw.js';

export const SHOT = {
  payoff: 3.4,        // seconds to stay on an ending
  settle: 3.5,        // seconds before bigger news may pull the camera away
  beat: 1.7,          // the least time between two captions in one scene
  fly: [0.45, 1.15],  // shortest and longest flight
  still: 0.1,         // world speed while flying to something that will not wait
  slow: 0.35,         // slow motion for the big moments
  top: 112,           // screen pixels taken by the buttons and the day line
  close: 0.84,        // how tight the camera sits, against the zoom each scene asks for
};
// news that keeps coming: no sooner than this many seconds apart (unless nothing else is going on)
const RARE = { worker: 45, skyline: 55, fretting: 60, jobswap: 70, newtribe: 80, founded: 80, elder: 90, giant: 120, deep: 120, parent: 100, hunter: 90, wide: 50, sun: 90, realm: 60, town: 40 };
const CALM = new Set(['town', 'portrait', 'sky', 'place', 'love', 'friend', 'job']);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function makeDirector({ world, cam, S, isMonarch, onChange, ghost }) {
  const box = document.createElement('div');
  box.id = 'dircap';
  box.style.cssText = 'position:fixed;left:10px;right:10px;bottom:calc(94px + env(safe-area-inset-bottom));max-width:560px;margin:0 auto;padding:10px 15px 11px;background:linear-gradient(90deg,#05080cf4,#0b121be6);border-left:4px solid #e8c15a;border-radius:6px 14px 14px 6px;pointer-events:none;z-index:4;display:none;transition:opacity .3s,transform .3s';
  box.innerHTML = '<div style="font-size:11.5px;letter-spacing:1.6px;font-weight:800"></div><div style="font-size:17px;line-height:1.35;margin-top:2px"></div>';
  document.body.appendChild(box);
  const [head, line] = box.children;
  let on = false, scene = null, held = 0, scan = 0, after = 0, clock = 0, lastBeat = 0, flight = null, card = null, recent = [], seen = new Map(), shown = new Map();
  const mem = observer();
  let frame = 1 / 60, lean = false;                        // a phone that is struggling gets the rings and names without the dimming
  const dir = { get on() { return on; }, get scene() { return scene; }, pace: 1 };

  function say(s, key, vars, wait) {
    const [title, words] = wording(key), who = { a: TONE.gold, b: TONE[s.tone], g: TONE.calm };
    if (s.townB) Object.assign(who, { h: TONE.gold, i: TONE[s.tone] });                     // two towns: the house names wear the ring colours
    card = { at: clock + wait * 1000, s, key, color: TONE[s.tone] || TONE.gold, title: fill(title, vars, null, esc), line: fill(words, vars, who, esc) };
    lastBeat = clock;
    if (wait) { box.style.opacity = 0; box.style.transform = 'translateY(8px)'; } else show();
  }
  function show() {
    if (!card || card.s !== scene) { card = null; return; }
    head.style.color = box.style.borderLeftColor = card.color; head.innerHTML = card.title; line.innerHTML = card.line;
    box.style.opacity = 1; box.style.transform = ''; dir.caption = { key: card.key, title: card.title, line: card.line }; card = null;
  }
  const found = () => findScenes({ w: world(), S, isMonarch, mem, now: clock, screen: { w: innerWidth, h: innerHeight } });
  // the most exciting thing going, marked down if we have just shown its like
  function choose(min) {
    let best = null, bs = min;
    const breather = recent.length >= 4 && recent.slice(0, 4).every(r => !CALM.has(r.group));
    for (const s of found()) {
      let v = s.score;
      const k = recent.findIndex(r => r.kind === s.kind), g = recent.findIndex(r => r.group === s.group);
      if (k >= 0) v -= 52 - k * 9;
      if (g >= 0 && g < 3) v -= 22 - g * 7;
      if (clock - (seen.get(s.key) || -1e9) < 45000) v -= 40;
      if (RARE[s.kind] && clock - (shown.get(s.kind) || -1e9) < RARE[s.kind] * 1000) v -= 36;
      if (breather && CALM.has(s.group)) v += 26;                          // after a run of action, look around
      if (v > bs) { bs = v; best = s; }
    }
    return best;
  }
  function cut(s) {
    scene = s; held = 0; after = 0; s.t0 = world().t; s.done = false;
    if (s.burst) s.boom = { at: s.burst, age: 0 };
    flight = { x: cam.x, y: cam.y, z: cam.z, t: 0, T: 0, dip: 0 };
    recent.unshift({ kind: s.kind, group: s.group }); recent.length = Math.min(recent.length, 5); seen.set(s.key, clock); shown.set(s.kind, clock);
    if (seen.size > 300) seen.clear();
    say(s, s.say, s.vars, 0.18);
  }
  // what a watcher reports: a new development, or how it ended
  function turn(r) {
    const s = scene;
    if (r.over) { s.done = true; after = SHOT.payoff - 0.6; return; }
    if (r.beat && clock - lastBeat < SHOT.beat * 1000) return;
    if (r.g) s.g = r.g;
    if (r.burst) s.boom = { at: r.burst, age: 0 };
    if (!r.beat) {
      s.done = true; after = 0; s.arrow = false;
      if (r.a) s.a = r.a;
      if (r.b !== undefined) s.b = r.b;
      for (const k of ['ghost', 'tone', 'gone', 'town']) if (r[k] !== undefined) s[k] = r[k];
      s.extra = r.extra || (r.ghost ? [] : s.extra);
    }
    if (r.say) say(s, r.say, r.vars || {}, 0);
  }
  // where the camera ought to be: everyone in the scene, between the buttons above and the caption below
  function framing(s) {
    const W = innerWidth, H = innerHeight, floor = H - 94 - (box.offsetHeight || 84) - 12, mid = (SHOT.top + floor) / 2;
    const A = s.a;
    let x0, x1, y0, y1;
    const take = (x, y, r) => { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r); };
    const most = s.zoom * (s.wide ? 1 : Math.min(W, H) < 500 ? SHOT.close : SHOT.close * 1.25);
    if (s.wide) return { x: A.x, y: A.y + (H / 2 - mid) / most, z: most };
    const r0 = s.town ? (A.r || 60) + 8 : s.area || (A.r || 6) * 1.6;
    x0 = A.x - r0; x1 = A.x + r0; y0 = A.y - r0; y1 = A.y + r0;
    if (s.b && gap(A, s.b) < (s.townB ? s.reach : 330)) take(s.b.x, s.b.y, s.townB ? (s.b.r || 60) + 8 : (s.b.r || 6) * 1.6);
    if (s.g && !s.g.dead && gap(A, s.g) < 200) take(s.g.x, s.g.y, 8);
    for (const e of s.extra || []) if (gap(A, e) < 100) take(e.x, e.y, 6);
    const z = Math.max(s.townB ? 0.4 : 0.7, Math.min(most, (W - 40) / (x1 - x0 + 54), (floor - SHOT.top) / (y1 - y0 + (s.town ? 30 : 84))));
    return { x: (x0 + x1) / 2, y: (y0 + y1) / 2 + (H / 2 - mid) / z, z };
  }
  function move(dt) {
    const to = framing(scene);
    if (flight) {
      if (!flight.T) {
        const far = Math.hypot(to.x - flight.x, to.y - flight.y) * Math.min(flight.z, to.z);
        flight.T = clamp(SHOT.fly[0] + far / 1500, SHOT.fly[0], SHOT.fly[1]); flight.dip = clamp((far - 220) / 1500, 0, 0.55);
      }
      flight.t += dt;
      const u = Math.min(1, flight.t / flight.T), e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(2 - 2 * u, 3) / 2;
      cam.x = flight.x + (to.x - flight.x) * e; cam.y = flight.y + (to.y - flight.y) * e;
      cam.z = Math.exp(Math.log(flight.z) + (Math.log(to.z) - Math.log(flight.z)) * e) * (1 - flight.dip * Math.sin(Math.PI * u));
      if (u >= 1) flight = null;
    } else {
      const k = 1 - Math.exp(-dt * 7);
      cam.x += (to.x - cam.x) * k; cam.y += (to.y - cam.y) * k; cam.z += (to.z - cam.z) * (1 - Math.exp(-dt * 2.4));
    }
  }
  // how fast the world runs, as a share of normal: director mode is only offered at 1×, and action never goes faster
  function pace() {
    const s = scene;
    let rate = 1;
    if (s.rate && !s.done) rate = Math.min(rate, s.rate);
    if (s.live && !s.done && s.arrow && s.b && gap(s.a, s.b) - (s.a.r || 0) - (s.b.r || 0) < 42) rate = Math.min(rate, 0.5);
    if (s.slow && held < s.slow + 0.8) rate = Math.min(rate, SHOT.slow);
    if (s.done && s.boom && after < 1.8) rate = Math.min(rate, SHOT.slow);
    if (flight && s.urgent) rate = Math.min(rate, SHOT.still);
    return rate;
  }

  dir.start = () => { if (on) return; on = true; scene = null; held = 0; scan = 0; recent = []; shown.clear(); dir.caption = null; box.style.display = 'block'; mem.reset(world()); const s = choose(-1e9); if (s) cut(s); onChange(true); };
  dir.stop = () => { if (!on) return; on = false; scene = null; card = null; flight = null; dir.pace = 1; box.style.display = 'none'; onChange(false); };
  dir.tick = (dt, paused) => {
    if (!on) return;
    const w = world();
    clock += dt * 1000; held += dt; scan -= dt;
    frame += (dt - frame) * 0.03; if (frame > 1 / 34) lean = true; else if (frame < 1 / 48) lean = false;
    mem.tick(w, clock);
    if (card && clock >= card.at) show();
    if (scene) {
      if (scene.done) after += dt;
      if (scene.boom && !flight) scene.boom.age += dt;
      if (!paused && !scene.done) {
        let r = scene.watch ? scene.watch(w, scene) : null;
        if (!r && !scene.watch && scene.a.dead && scene.a.name) r = deathOf(w, scene.a);
        if (r) turn(r);
      }
    }
    if (!paused && scan <= 0) {
      scan = 0.5;                                                                          // looking for the next story twice a second is plenty
      let next = null;
      if (!scene || (scene.done ? after > SHOT.payoff : held > scene.end)) next = choose(-1e9);
      else if (!scene.done && held > SHOT.settle) { const s = choose(scene.live ? 112 : Math.max(90, scene.score + 24)); if (s && s.key !== scene.key) next = s; }      // something big just happened elsewhere
      if (next) cut(next);
    }
    if (!scene) { dir.pace = 1; return; }
    move(dt);
    dir.pace = pace();
  };
  dir.draw = ctx => { if (on && scene) drawScene(ctx, cam, scene, { held, clock, flying: !!flight, ghost, lean }); };
  return dir;
}
