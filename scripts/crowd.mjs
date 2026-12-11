// how crowded does it get? Prints the typical and worst number of close neighbours over twenty minutes
const W = await import('../world.js');
for (const seed of [1, 2, 3]) {
  const w = W.createWorld(seed), out = [];
  for (let min = 1; min <= 20; min++) {
    for (let k = 0; k < 1200; k++) W.step(w, 0.05);
    if (min % 5) continue;
    const near = w.people.map(m => w.people.filter(o => o !== m && W.dist(o.p, m.p) < 0.03).length).sort((a, b) => a - b);
    out.push(`${min}m pop ${w.people.length} median ${near[near.length >> 1]} worst ${near[near.length - 1]}`);
  }
  console.log(seed, out.join(' | '));
}
