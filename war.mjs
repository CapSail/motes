const W = await import('file:///C:/Users/jrsjo/Desktop/Projects%20%26%20Code/motes/world.js');
let fails = 0; const ok = (n, c, x = '') => { if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + n + ' ' + x); };
for (const seed of [1, 2, 3, 17]) {
  const w = W.createWorld(seed); for (let k = 0; k < 20 * 60 * 25; k++) W.step(w, 0.05);
  // the two nearest well-peopled towns with a dry road between them become cities
  let best = null;
  for (const a of w.towns) for (const b of w.towns) if (a.id < b.id && a.n >= 12 && b.n >= 12) { const d = W.dist(a.p, b.p); if (d < W.WAR_NEAR && (!best || d < best[2])) best = [a, b, d]; }
  if (!best) { console.log('seed', seed, 'no close pair', w.towns.map(t => t.n)); continue; }
  const [a, b, d] = best; a.tier = b.tier = 3;
  let k = 0; for (; k < 20 * 60 && !w.war; k++) W.step(w, 0.05);
  if (!w.war) { console.log('seed', seed, 'no war declared, distance', d.toFixed(2)); continue; }
  const army = Object.keys(w.war.army).length, field = w.war.field; let reached = 0, mid = null;
  for (k = 0; k < 20 * 60 * 10 && w.war && !w.war.over; k++) {
    W.step(w, 0.05);
    if (k % 100 === 0) reached = Math.max(reached, Object.keys(w.war.army).filter(id => w.byId.get(+id) && W.dist(w.byId.get(+id).p, field) < 0.08).length);
    if (k === 600) mid = W.deserialize(W.serialize(w));
  }
  const lost = w.war ? Object.values(w.war.lost) : [], secs = k / 20, over = !w.war || w.war.over;
  for (k = 0; k < 20 * 200 && w.war; k++) W.step(w, 0.05);
  const say = w.news.filter(n => /won the war|Nobody won/.test(n.text)).pop();
  console.log(`seed ${seed} apart ${d.toFixed(2)} army ${army} at field ${reached} fought ${secs}s lost ${lost} | ${say?.text}`);
  ok('war ends, peace follows', over && !w.war && w.peaceUntil > w.t);
  if (mid) ok('a war is saved', mid.war && Object.keys(mid.war.army).length === army);
  ok('a fair few reach the field and some fall', reached >= army * 0.5 && lost.reduce((x, y) => x + y, 0) > 0, `${reached}/${army}`);
}
console.log(fails ? fails + ' FAILED' : 'ALL PASS');
