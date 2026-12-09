// A fixed substep solver. The path planner chooses a cell; it does not move the body.
const SUBSTEP = 0.04;
const WORKER_RADIUS = 0.125;

function cutWall(w, ant, toX, toY, width, height) {
  const radius = ant.radius ?? WORKER_RADIUS;
  for (let gy = Math.floor(toY - radius); gy <= Math.floor(toY + radius); gy++) {
    for (let gx = Math.floor(toX - radius); gx <= Math.floor(toX + radius); gx++) {
      if (gx >= 0 && gx < width && gy >= 0 && gy < height && w.open[gy * width + gx]) continue;
      const closestX = Math.max(gx, Math.min(gx + 1, toX));
      const closestY = Math.max(gy, Math.min(gy + 1, toY));
      if ((toX - closestX) ** 2 + (toY - closestY) ** 2 < radius ** 2) return false;
    }
  }
  ant.x = toX; ant.y = toY;
  return true;
}

export function advanceBodies(w, dt, width, height) {
  const steps = Math.ceil(dt / SUBSTEP);
  const h = dt / steps;
  for (let s = 0; s < steps; s++) {
    const bins = new Map();
    for (const a of w.ants) {
      const tx = a.i % width + 0.5, ty = Math.floor(a.i / width) + 0.5;
      const dx = tx - a.x, dy = ty - a.y, distance = Math.hypot(dx, dy);
      const i = Math.floor(a.y) * width + Math.floor(a.x);
      const drag = 1 + a.cargo * 0.32 + (w.water[i] || 0) * 1.65;
      const maxSpeed = (3.6 + a.legPower * 3.5) / drag;
      const gain = Math.min(maxSpeed, distance * 12) / Math.max(0.001, distance);
      const response = 1 - Math.exp(-16 * h / drag);
      a.vx += (dx * gain - a.vx) * response;
      a.vy += (dy * gain - a.vy) * response;
      if (!cutWall(w, a, a.x + a.vx * h, a.y, width, height)) a.vx *= -0.2;
      if (!cutWall(w, a, a.x, a.y + a.vy * h, width, height)) a.vy *= -0.2;

      const cellX = Math.floor(a.x), cellY = Math.floor(a.y);
      for (let y = cellY - 1; y <= cellY + 1; y++) for (let x = cellX - 1; x <= cellX + 1; x++) {
        for (const b of bins.get(y * width + x) || []) {
          const ox = a.x - b.x, oy = a.y - b.y;
          const overlap = a.radius + b.radius;
          const squared = ox * ox + oy * oy;
          if (squared >= overlap * overlap) continue;
          const d = Math.sqrt(squared);
          const nx = d ? ox / d : a.id % 2 ? 1 : -1, ny = d ? oy / d : 0;
          const correction = (overlap - d) * 0.35;
          const aShare = b.mass / (a.mass + b.mass);
          const bShare = 1 - aShare;
          cutWall(w, a, a.x + nx * correction * aShare, a.y + ny * correction * aShare, width, height);
          cutWall(w, b, b.x - nx * correction * bShare, b.y - ny * correction * bShare, width, height);
          const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
          if (closing < 0) {
            a.vx -= closing * nx * aShare; a.vy -= closing * ny * aShare;
            b.vx += closing * nx * bShare; b.vy += closing * ny * bShare;
          }
        }
      }
      const cell = cellY * width + cellX;
      if (bins.has(cell)) bins.get(cell).push(a);
      else bins.set(cell, [a]);
    }
  }
}

export function flowWater(w, dt, width, surface) {
  const water = w.water;
  for (let i = surface * width; i < water.length; i++) {
    if (!w.open[i]) continue;
    if (i < (surface + 1) * width && w.open[i + width]) water[i] = Math.min(1.8, water[i] + w.rain * dt * 1.00);
    const absorption = Math.min(water[i], dt * (0.015 + (1 - w.damp[i]) * 0.034));
    water[i] -= absorption;
    w.damp[i] = Math.min(1, w.damp[i] + absorption * 0.46);
  }
  for (let i = water.length - width - 1; i >= surface * width; i--) {
    if (!w.open[i] || !w.open[i + width]) continue;
    const down = i + width;
    const flow = Math.min(water[i], dt * 1.65, Math.max(0, 1.05 - water[down]) * 0.83);
    water[i] -= flow; water[down] += flow;
  }
  for (let i = (surface + 1) * width; i < water.length - 1; i++) {
    if (i % width === width - 1 || !w.open[i] || !w.open[i + 1]) continue;
    const flow = (water[i] - water[i + 1]) * dt * 0.72;
    water[i] -= flow; water[i + 1] += flow;
  }
}
