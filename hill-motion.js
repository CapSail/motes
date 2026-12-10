// Weight and grip: bodies cling to walls and ceilings, walk along them, and fall when there is nothing to hold.
import { plug } from './hooks.js';
import { cidx, blockedLine } from './sim.js';
import { SOIL, GROUND, BOTTOM } from './hill.js';

const DIRS = Array.from({ length: 8 }, (_, k) => [Math.round(Math.cos(k * 0.7854) * 1000) / 1000, Math.round(Math.sin(k * 0.7854) * 1000) / 1000]);

export const hard = (w, x, y) => { const i = cidx(x, y); if (i < 0) return false; const s = w.st[i]; return s === SOIL || s === 1 || (s === 255 && y > GROUND); };

// ---------- weight and grip ----------
// Anything solid within reach can be walked on: floor, wall or roof. With nothing to hold, a body falls. In water it swims.
function cling(w, dt) {
  for (const m of w.motes) {
    if (m.dead) continue;
    m.walk = (m.walk || 0) + (m.v * dt) / Math.max(4, m.r * 0.9);
    if (m.wet) { m.fall = 0; m.gx = 0; m.gy = 0; continue; }
    let reach = m.r + 9, sx = 0, sy = 0, hits = 0;
    for (const [dx, dy] of DIRS) if (hard(w, m.x + dx * reach, m.y + dy * reach)) { sx += dx; sy += dy; hits++; }
    let adrift = false;
    if (!hits && !(m.fall > 60)) {                      // stepped a little off: feet still find it
      reach = m.r + 24; adrift = true;
      for (const [dx, dy] of DIRS) if (hard(w, m.x + dx * reach, m.y + dy * reach)) { sx += dx; sy += dy; hits++; }
    }
    if (hits) {
      const L = Math.hypot(sx, sy);
      const gx = L > 0.3 ? sx / L : 0, gy = L > 0.3 ? sy / L : 1;
      m.gx = (m.gx || 0) + (gx - (m.gx || 0)) * Math.min(1, dt * 7); m.gy = (m.gy === undefined ? 1 : m.gy) + (gy - (m.gy === undefined ? 1 : m.gy)) * Math.min(1, dt * 7);
      m.fall = 0;
      // whatever part of a step would carry it off the surface is taken back
      const hx = Math.cos(m.h), hy = Math.sin(m.h), into = hx * gx + hy * gy;
      const driven = w.steer && w.steer.on && w.steer.id === m.id;              // push away from a wall while driving and it lets go
      const back = driven && into < -0.2 ? 0 : (adrift ? 45 : 12) + Math.max(0, -into) * m.v * (adrift ? 1.2 : 0.9);
      const ax = m.x + gx * back * dt, ay = m.y + gy * back * dt;
      if (!hard(w, ax + gx * (m.r * 0.85), ay + gy * (m.r * 0.85)) && !blockedLine(w, m.x, m.y, ax, ay)) { m.x = ax; m.y = ay; }
      // one pushing straight into the surface, or straight off it, turns to walk along it instead
      if ((into < -0.55 || (into > 0.8 && !m.hunting && m.e > m.cap * 0.7)) && !(w.steer && w.steer.id === m.id)) {
        const turn = hx * -gy + hy * gx >= 0 ? 1 : -1, a = Math.atan2(gx * turn, -gy * turn);
        m.h += Math.atan2(Math.sin(a - m.h), Math.cos(a - m.h)) * Math.min(1, dt * 2.4);
      }
    } else {                                            // nothing at all to hold: down it goes
      const ease = Math.min(1, dt * 7); m.gx = (m.gx || 0) * (1 - ease); m.gy = (m.gy === undefined ? 1 : m.gy) + (1 - (m.gy === undefined ? 1 : m.gy)) * ease;
      if (m.jet > 0 && m.jetOn) { m.fall = 0; continue; }                          // a jet holds you up
      m.fall = Math.min(m.fin > 0.7 ? 70 : 210, (m.fall || 0) + 420 * dt);          // wide fins glide
      const climb = Math.max(0, -Math.sin(m.h)) * (m.v || 0);                      // legs pedalling at thin air lift nothing
      const ny = m.y + (m.fall + climb) * dt;
      if (!hard(w, m.x, ny + m.r * 0.85) && !blockedLine(w, m.x, m.y, m.x, ny) && ny < BOTTOM - m.r) m.y = ny; else m.fall = 0;   // however fast, never through a floor
    }
  }
}

function stepMotion(w, dt) { if (!w.hill) return; if (!globalThis.__NOCLING) cling(w, dt); }

plug({ step: stepMotion });
