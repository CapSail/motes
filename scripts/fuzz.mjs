// throws every power at the world at random and checks nothing breaks: node scripts/fuzz.mjs [seed] [minutes]
const W = await import('../world.js'), B = await import('../brain.js');
const seed = +process.argv[2] || 1, mins = +process.argv[3] || 30;
const w = W.createWorld(seed); let seedr = seed * 7919 + 1;
const R = () => { seedr = (Math.imul(seedr, 1664525) + 1013904223) >>> 0; return seedr / 4294967296; };
const pick = a => a[(R() * a.length) | 0], spot = () => { const z = R() * 2 - 1, a = R() * 6.28, s = Math.sqrt(1 - z * z); return [Math.cos(a) * s, z, Math.sin(a) * s]; };
const GIFTS = ['heal', 'life', 'brain', ...B.TRAITS.map(t => t.key)];
const POWERS = ['drop', 'rain', 'dry', 'gift', 'drag', 'carry', 'strike', 'prey', 'grove', 'land', 'show', 'save', 'youStorm', 'youComet', 'youPlague', 'youSendAlpha', 'undo', 'fav', 'youPlan', 'youScatter', 'drive', 'drive', 'village'];
const errs = []; let calls = {}, lastUndo = null;
const where = () => (R() < 0.6 && w.people.length ? pick(w.people).p : spot());
function power(name) {
  const m = w.people.length ? pick(w.people) : null; calls[name] = (calls[name] || 0) + 1;
  switch (name) {
    case 'drive': { if (!m) return; if (R() < 0.15) return W.driveStop(w); if (!w.drive || R() < 0.3) W.driveStart(w, m);
      const d = w.byId.get(w.drive.id); w.drive.dir = R() < 0.7 ? d.h.slice() : null; w.drive.power = 1; w.drive.to = R() < 0.3 ? where() : null;
      if (w.drive.can.length) W.driveAct(w, pick(w.drive.can).k); return; }
    case 'village': { const v = W.dialects(w)[0]; return v && W.villagePower(w, v.key, pick(['advanced', 'pump', 'restore', 'coast', 'care', 'harvest'])); }
    case 'drop': { const d = W.youDrop(w, where(), pick(['new', 'wild', 'super'])); if (d.undo) lastUndo = d.undo; return d; }
    case 'undo': return lastUndo && (W.youUndoDrop(w, lastUndo), lastUndo = null);
    case 'fav': return m && (m.fav = !m.fav);
    case 'rain': return W.youRain(w, where());
    case 'dry': return W.youDrought(w, where());
    case 'gift': return m && W.youGift(w, m, pick(GIFTS));
    case 'drag': return m && (W.youDrag(w, m, where()), m.held = 0);
    case 'carry': return m && W.youCarry(w, m, where());
    case 'strike': return W.youStrike(w, where());
    case 'prey': return W.youSendPrey(w, where());
    case 'grove': return W.youGrove(w, where());
    case 'land': return W.youTurnLand(w);
    case 'show': return m && W.youShow(w, m, pick(W.IDEAS).key);
    case 'save': { const v = W.deserialize(W.serialize(w)); if (Math.abs(v.people.length - w.people.length) > 0) throw new Error('save lost people'); return; }
    default: if (W[name]) return W[name](w, where()); throw new Error('no power ' + name);
  }
}
function check(k) {
  const ids = new Set();
  for (const m of w.people) {
    if (ids.has(m.id)) errs.push(`${k}: duplicate id ${m.id}`); ids.add(m.id);
    if (!m.p.every(isFinite) || Math.abs(Math.hypot(...m.p) - 1) > 1e-3) errs.push(`${k}: bad position ${m.name}`);
    if (!isFinite(m.e) || m.e < -1e-9 || m.e > 1 + 1e-9) errs.push(`${k}: bad energy ${m.name} ${m.e}`);
    if (!isFinite(m.hp) || m.hp > 1 + 1e-9) errs.push(`${k}: bad hp ${m.name} ${m.hp}`);
    if (!m.h.every(isFinite)) errs.push(`${k}: bad heading ${m.name}`);
    if (!w.byId.has(m.id)) errs.push(`${k}: ${m.name} missing from byId`);
  }
  if (w.byId.size !== w.people.length) errs.push(`${k}: byId ${w.byId.size} vs people ${w.people.length}`);
  for (const h of w.hunters) if (!h.p.every(isFinite) || !isFinite(h.e)) errs.push(`${k}: bad hunter`);
  if (w.bushes.length > 900) errs.push(`${k}: too many bushes ${w.bushes.length}`);
  if (w.people.length > W.MAXP + 30 + W.DROP_ROOM + 3) errs.push(`${k}: too many people ${w.people.length}`);
}
const t0 = Date.now();
for (let k = 1; k <= mins * 1200; k++) {
  try {
    if (k % 100 === 0 && R() < 0.5) power(pick(POWERS));
    W.step(w, 0.05);
  } catch (e) { errs.push(`step ${k}: ${e.stack.split('\n').slice(0, 3).join(' | ')}`); break; }
  if (k % 200 === 0) check(k);
  if (errs.length > 8) break;
}
console.log(`seed ${seed}: ${mins} min, pop ${w.people.length}, hunters ${w.hunters.length}, ${((Date.now() - t0) / 1000).toFixed(0)}s`, JSON.stringify(calls));
console.log(errs.length ? 'FAIL\n' + errs.join('\n') : 'PASS');
process.exit(errs.length ? 1 : 0);
