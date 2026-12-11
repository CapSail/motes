// watch evolution work: brain size, new bodies and kinds over a long stretch.  node scripts/evolve.mjs [minutes] [seed...]
const W = await import('../world.js'), B = await import('../brain.js');
const mins = +process.argv[2] || 40, seeds = process.argv.length > 3 ? process.argv.slice(3).map(Number) : [1, 2, 3];
let fails = 0;
for (const seed of seeds) {
  const w = W.createWorld(seed), t0 = Date.now();
  let low = 999, steps = 0;
  for (let min = 1; min <= mins; min++) {
    for (let k = 0; k < 1200; k++) { W.step(w, 0.05); steps++; }
    low = Math.min(low, w.people.length);
    if (min % Math.max(5, mins / 6 | 0) === 0) {
      const h = w.hist.at(-1), wet = w.people.filter(m => m.wet).length;
      console.log(`  ${min}m pop ${w.people.length} brain ${h.br} (max ${Math.max(...w.people.map(m => m.mind.g.n))}) speed ${h.sp} learn ${h.le} swimming ${wet} ${B.TRAITS.map((t, i) => h.tr[i] ? t.key + ':' + h.tr[i] : '').filter(Boolean).join(' ')}`);
    }
  }
  const bad = w.people.filter(m => ![...m.p, ...m.h, m.e, m.hp].every(Number.isFinite) || m.mind.out.some(v => !Number.isFinite(v))).length;
  const s = W.serialize(w), w2 = W.deserialize(s);
  for (let k = 0; k < 100; k++) { W.step(w, 0.05); }
  for (let k = 0; k < 100; k++) { W.step(w2, 0.05); }
  if (low < 20 || bad || w2.people.length < 20) { fails++; console.log('FAIL', seed, { low, bad }); }
  console.log(`seed ${seed}: low ${low} born ${w.born} gen ${w.deepest} save ${(s.length / 1024) | 0}KB fam ${Object.keys(w.fam).length} kinds ${Object.values(w.kinds).length} ms/step ${((Date.now() - t0) / steps).toFixed(2)}`);
  console.log('  ' + w.news.filter(n => ['evo', 'kind', 'season'].includes(n.kind)).slice(0, 14).map(n => `[${(n.t / 60).toFixed(0)}m] ${n.text}`).join('\n  '));
}
console.log(fails ? fails + ' FAILED' : 'ALL SURVIVED');
