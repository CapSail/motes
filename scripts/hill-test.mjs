// the laws of the hill, checked over long runs: nothing born or buried inside earth, numbers stay sane,
// water never packs itself into pockets, and a hill survives a save and reload
const S = await import('../sim.js'); const W = await import('../water.js');
let fails = 0;
const ok = (name, good, note = '') => { console.log((good ? 'PASS ' : 'FAIL ') + name + ' ' + note); if (!good) fails++; };
const solid = (w, x, y) => { const i = S.cidx(x, y); if (i < 0) return true; const s = w.st[i]; return s === 5 || s === 1; };
for (const [seed, layout] of [[1, 'classic'], [3, 'caverns'], [9, 'deep'], [5, 'maze']]) {
  const w = S.createWorld(seed, { layout }); w.noLog = true;
  let samples = 0, buried = 0, nan = 0, drowned = 0, over = 0, packed = 0;
  for (let k = 1; k <= 3000; k++) {
    S.step(w, 0.1);
    if (k % 100) continue;
    for (const m of w.motes) { samples++; if (!isFinite(m.x + m.y + m.e + m.h + m.v)) nan++; if (solid(w, m.x, m.y)) buried++; }
    for (const o of [...w.eggs, ...w.food.filter(f => !f.dead)]) { samples++; if (solid(w, o.x, o.y)) buried++; }
    for (const f of w.food) if (!f.dead && f.k === 0 && W.wetAt(w, f.x, f.y) && (f.soak || 0) >= 2) drowned++;
    if (w.motes.length > w.maxPop || w.food.length > w.foodMax + 600) over++;
    if (w.mass) for (const m of w.mass) if (m > 2.5) packed++;
  }
  ok(`${layout}: nothing stays buried`, buried <= samples * 0.001, `${buried} of ${samples}`);
  ok(`${layout}: numbers stay sane`, nan === 0 && over === 0 && drowned === 0, `nan ${nan} over ${over} drowned ${drowned}`);
  ok(`${layout}: water does not pack into pockets`, packed === 0, String(packed));
  const v = S.deserialize(S.serialize(w)); S.step(v, 0.1);
  ok(`${layout}: survives a save`, Math.abs(v.motes.length - w.motes.length) <= 3 && v.nWater === v.water?.reduce((a, b) => a + b, 0) || (!v.water && !w.nWater), `${w.motes.length} -> ${v.motes.length}`);
}
console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
