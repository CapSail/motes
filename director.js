// 🎬 Director mode: the dish films itself. The camera finds the most interesting thing happening, flies to it,
// narrates it in plain words, and drops into slow motion for the big moments. Touch the dish to take the camera back.
import { NICK } from './eco.js';
import { tribe } from './names.js';
const first = m => String(m.name).split(' ')[0];
const pick = a => a[(Math.random() * a.length) | 0];
const near = (a, b, r) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 < r * r;

export function makeDirector({ world, cam, S, isMonarch, onChange }) {
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:10px;right:10px;bottom:calc(94px + env(safe-area-inset-bottom));max-width:560px;margin:0 auto;padding:12px 16px;background:linear-gradient(90deg,#05080cf2,#0b121be0);border-left:4px solid #e8c15a;border-radius:6px 14px 14px 6px;pointer-events:none;z-index:4;display:none;transition:opacity .45s,transform .45s';
  box.innerHTML = '<div style="font-size:11px;letter-spacing:1.6px;color:#e8c15a;font-weight:700"></div><div style="font-size:15.5px;line-height:1.4;margin-top:3px"></div>';
  document.body.appendChild(box);
  const [head, line] = box.children;
  let on = false, shot = null, held = 0, scan = 0, recent = [], seen = new Map(), counts = null;
  const dir = { get on() { return on; }, pace: 1 };

  const tribeOf = (w, m, cap) => { const s = w.species.get(m.sp); return s ? tribe(s.name, cap) : (cap ? 'An unknown tribe' : 'an unknown tribe'); };
  // every possible shot right now: how exciting it is, who it follows, how close, and what to say
  function shots(w) {
    const out = [], add = (score, type, key, at, zoom, title, text, extra) => out.push(Object.assign({ score: score + Math.random() * 14, type, key, at, zoom, title, text }, extra));
    const byId = new Map(w.motes.map(m => [m.id, m])), mote = id => () => { const m = byId.get(id) || world().byId.get(id); return m && !m.dead ? m : null; };
    let elder = null, hungry = null;
    for (const m of w.motes) {
      const n = first(m), age = w.t - m.actT, star = m.fav ? 12 : 0;
      if (!elder || m.age > elder.age) elder = m;
      if (!m.fav && m.e < m.cap * 0.13 && (!hungry || m.kids > hungry.kids)) hungry = m;
      if (m.actK === 3 && age < 1.2) add(96, 'kill', 'k' + m.id, mote(m.id), 2.6, 'THE CATCH', pick([`${n} makes the catch. For ${tribeOf(w, m)}, dinner is served.`, `It is over in an instant. ${n} will not go hungry today.`, `${n} strikes, and the dish is one smaller.`]), { slow: 2.2 });
      else if (m.temper === 'Pack hunter' && m.preyId && m.packN >= 2) { const v = byId.get(m.preyId); if (v) add(76 + star, 'pack', 'p' + m.preyId, mote(m.id), 2, 'THE PACK CLOSES IN', pick([`${n} and the pack fan out around ${first(v)}. There are not many ways out.`, `No single hunter could do this. Together, ${tribeOf(w, m)} is closing on ${first(v)}.`])); }
      else if (m.temper === 'Horde' && m.preyId && m.packN >= 3) add(66 + star, 'horde', 'h' + m.sp, mote(m.id), 1.7, 'THE HORDE', `${tribeOf(w, m, true)} has picked a target, and every one of them is coming.`);
      else if (m.lurk) add(58 + star, 'lurk', 'l' + m.id, mote(m.id), 2.4, 'PATIENCE', pick([`${n} has not moved a muscle. Something is about to wander far too close.`, `Watch carefully. ${n} is pretending not to be here.`]));
      else if (m.actK === 2 && age < 0.6 && m.diet > 0.5) add(62 + star, 'fight', 'f' + m.id, mote(m.id), 2.4, 'A STRUGGLE', `${n} has hold of something, and it is not going quietly.`);
      if (m.groomT !== undefined && w.t - m.groomT < 1.8) { const h = byId.get(m.groomH); if (h) add(70 + star, 'groom', 'q' + m.id, mote(h.id), 2.6, 'WHAT FRIENDS ARE FOR', m.groomAte ? `${n} picks a parasite off ${first(h)} and eats it. Membership in the ${NICK[m.temper] || 'club'} has its perks.` : `${n} yanks a parasite off ${first(h)}. It will be back, probably.`, { slow: 1.4 }); }
      if ((m.brood || (m.para && !m.latch)) && m.actK === 1 && age < 0.8) add(34 + star, 'scrap', 'p' + 's' + m.id, mote(m.id), 2.7, 'LIVING ON SCRAPS', m.brood ? pick([`${n} makes a meal of what others left behind. The eggs can wait.`, `Not every day is a heist. Today ${n} is on leftovers.`]) : `Between hosts, ${n} will take whatever is lying around.`);
      if (m.brood && w.eggs.length && m.e < m.cap * 0.7) { const e = w.eggs.find(e => e.m.sp !== m.sp && near(e, m, 70)); if (e) add(72 + star, 'thief', 't' + m.id, mote(m.id), 2.5, 'THE RAID', pick([`${n} has found an egg that belongs to someone else.`, `A Porch Pirate at work. ${n} got hungry enough to try it.`]), { slow: 1.6 }); }
      if (m.para && m.latch && w.t - m.latchT < 6) { const h = byId.get(m.latch); if (h) add(46, 'leech', 'r' + m.id, mote(h.id), 2.6, 'AN UNWELCOME GUEST', `${first(h)} has picked up a passenger. ${n} intends to stay.`); }
      if (m.courtT !== undefined && w.t - m.courtT < 0.5) { const p = w.motes.find(o => o !== m && o.courtT !== undefined && w.t - o.courtT < 0.8 && near(o, m, m.r + o.r + 28)); if (p) add(48 + star, 'court', 'c' + Math.min(m.id, p.id), mote(m.id), 2.5, m.sp === p.sp ? 'COURTSHIP' : 'AN UNLIKELY MATCH', m.sp === p.sp ? `${n} and ${first(p)} have found each other.` : `${n} and ${first(p)} are not even from the same tribe. Their young may take the best of both.`); }
      if (m.age < 2.5 && m.gen > 0) add(42 + star, 'hatch', 'b' + m.id, mote(m.id), 2.7, 'A NEW ARRIVAL', pick([`Meet ${m.name}, generation ${m.gen}. The first few minutes are the hardest.`, `${n} has just hatched, and already has opinions.`]));
      if (isMonarch(w, m)) add(36, 'crown', 'm' + m.id, mote(m.id), 2.1, 'LONG LIVE THE MONARCH', `${m.name} wears the crown. Subjects gather close.`);
      if (m.fav && !m.para) add(30, 'star', 's' + m.id, mote(m.id), 2.2, 'A FAMILIAR FACE', `${m.name}, one of your immortals, ${m.carry ? 'is carrying precious cargo' : m.kills > 3 ? 'has quite a record by now' : 'goes about the day'}.`);
    }
    for (const e of w.eggs) if (e.k === 3 && e.t < 3.5) { add(54, 'egg', 'e' + e.m.id, () => (world().eggs.includes(e) ? e : world().byId.get(e.m.id) || null), 3, 'IN THE NEST', `A shell starts to rock. ${first(e.m)} is on the way.`); break; }
    for (const t of w.towns || []) if (t.pop >= 8 && !t.k) { const sp = w.species.get(t.sp); if (sp) add(26 + Math.min(22, t.pop), 'town', 'w' + t.i, () => t, 1.45, 'HOME', `A town of ${tribe(sp.name)}: ${t.pop} call it home, with the nests packed tight in the middle.`); }
    if (w.feverT !== undefined && w.t - w.feverT < 25) { const s = byId.get(w.feverM); if (s) add(w.t - w.feverT < 10 ? 74 : 44, 'fever', 'v' + Math.floor(w.feverT), mote(s.id), 1.8, 'CROWD FEVER', `Too many under one roof. A fever is making the rounds in ${w.feverName}.`); }
    if (w.news && w.t - w.news.t < 16) { const n = w.news; add(118 - (w.t - n.t) * 2.5, 'news', 'n' + Math.floor(n.t), () => n, 1.5, n.title, n.text); }       // the big household moments (see houses.js)
    if (w.houses) for (const h of w.houses.values()) { if (h.war && h.id < h.war) { const o = w.houses.get(h.war), t = h.towns[0]; if (o && t) add(52, 'war', 'wr' + h.id, () => t, 1.35, 'STILL AT IT', `House ${h.name} and House ${o.name} have not made up. ${h.pop + o.pop} creatures have opinions.`); } else if (h.trek && h.pop) { const m = w.motes.find(m => m.hs === h.id); if (m) add(44, 'trek', 'tk' + h.id, mote(m.id), 1.8, 'ON THE ROAD', `House ${h.name} is looking for somewhere to call their own.`); } }
    if (w.realms) for (const s of w.realms.sides) if (s) add(24, 'realm', 'x' + s.ln, () => s, 0.75, s.name.toUpperCase(), `${s.name}: ${w.motes.filter(m => m.ln === s.ln).length} sworn to its banner.`);
    for (const f of w.features || []) {
      if (f.k === 'devil') add(34, 'devil', 'devil', () => f, 1.5, 'THE DUST DEVIL', 'Here it comes again, throwing everything about and leaving good soil behind.');
      else if (f.k === 'tree') add(24, 'tree', 'tree', () => f, 1.2, 'THE WORLD TREE', 'The golden fruit never stops falling, and everyone knows it.');
      else if (f.k === 'maze') add(w.t - (w.shifted || -99) < 4 ? 70 : 20, 'maze', 'maze', () => f, 0.75, 'THE MAZE', 'The gates turn. Yesterday’s way home may be today’s dead end.');
      else if (f.k === 'spring' && w.splash && w.t - w.splash[2] < 2) add(60, 'wash', 'wash', () => ({ x: w.splash[0], y: w.splash[1] }), 2.2, 'WASHED CLEAN', 'A quick dip in the salt, and one parasite is very unhappy.');
    }
    if (hungry) add(40, 'hungry', 'g' + hungry.id, mote(hungry.id), 2.4, 'RUNNING ON EMPTY', `${first(hungry)} needs to find food very soon${hungry.kids ? `, and has ${hungry.kids} young to show for the struggle` : ''}.`);
    if (elder) add(22, 'elder', 'o' + elder.id, mote(elder.id), 2.2, 'THE ELDER', `${elder.name} has outlived almost everyone: ${Math.floor(elder.age / S.DAY * 10) / 10} days and ${elder.kids} children.`);
    add(12, 'wide', 'wide', () => ({ x: 0, y: 0 }), Math.min(innerWidth, innerHeight) / (2 * S.R) * 1.05, 'THE WHOLE DISH', `Day ${Math.floor(w.t / S.DAY) + 1}. ${w.motes.length} creatures, ${w.stats.species} ${w.stats.species === 1 ? 'tribe' : 'tribes'}, and not one of them knows we are watching.`);
    return out;
  }
  function cut(s) {
    shot = s; held = 0; shot.gone = 0; dir.pace = s.slow ? 0.35 : 1;
    recent.unshift(s.type); recent.length = Math.min(recent.length, 4); seen.set(s.key, performance.now());
    box.style.opacity = 0; box.style.transform = 'translateY(8px)';
    setTimeout(() => { if (shot !== s || !on) return; head.textContent = s.title; line.textContent = s.text; box.style.opacity = 1; box.style.transform = ''; }, 260);
  }
  function choose(minScore) {
    const w = world(), now = performance.now();
    let best = null, bs = minScore;
    for (const s of shots(w)) { let v = s.score; const i = recent.indexOf(s.type); if (i >= 0) v -= 56 - i * 13; if (now - (seen.get(s.key) || -1e9) < 45000) v -= 35; if (v > bs) { bs = v; best = s; } }
    return best;
  }
  dir.start = () => { if (on) return; on = true; shot = null; held = 0; scan = 0; recent = []; box.style.display = 'block'; const s = choose(-1e9); if (s) cut(s); onChange(true); };
  dir.stop = () => { if (!on) return; on = false; shot = null; dir.pace = 1; box.style.display = 'none'; onChange(false); };
  dir.tick = (dt, paused) => {
    if (!on) return;
    held += dt; scan -= dt;
    let p = shot && shot.at();
    if (shot && !p) { shot.gone += dt; if (shot.gone > 2) held = 99; } else if (p) shot.last = { x: p.x, y: p.y };
    if (shot && shot.slow && held > shot.slow) dir.pace = 1;
    if (!paused && scan <= 0) {
      scan = 0.4;
      const long = shot && (shot.type === 'wide' || shot.type === 'town' || shot.type === 'realm') ? 6.5 : 8;
      if (!shot || held > long) { const s = choose(-1e9); if (s) cut(s); }
      else if (held > 3.2) { const s = choose(Math.max(72, shot.score + 22)); if (s && s.key !== shot.key) cut(s); }      // something big just happened elsewhere
      if (seen.size > 300) seen.clear();
    }
    p = shot && (shot.at() || shot.last); if (!p) return;
    const k = Math.min(1, dt * 3.2), z = Math.min(innerWidth, innerHeight) < 500 ? shot.zoom : shot.zoom * 1.25;
    cam.x += (p.x - cam.x) * k; cam.y += (p.y + (innerHeight * 0.06) / cam.z - cam.y) * k; cam.z += (z - cam.z) * Math.min(1, dt * 1.6);
  };
  return dir;
}
