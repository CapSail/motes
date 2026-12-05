// Everything about houses that you can see: names over towns, war lines, parties on the road, the Houses page,
// the line on a creature's panel and the dish's customs. The rules themselves are in houses.js.
import { houseOf, housesOn, houseName, bonds } from './houses.js';
import { customsName, customsText } from './customs.js';

const mainTown = h => h.towns.slice().sort((a, b) => (b.pop || 0) - (a.pop || 0))[0] || null;
const hueOf = h => Math.round((h.id * 137.508) % 360);
// the colour of the house a town belongs to (null where no house holds it)
export function townHue(w, t) {
  if (!w.houses || !housesOn(w)) return null;
  for (const h of w.houses.values()) if (h.towns.includes(t)) return hueOf(h);
  return null;
}
function plate(ctx, text, x, y, size, edge, ink) {      // a name on its own little sign, readable over anything
  const wd = ctx.measureText(text).width + size * 1.1, ht = size * 1.6, r = ht / 2, l = x - wd / 2, t = y - ht / 2;
  ctx.beginPath(); ctx.moveTo(l + r, t); ctx.arcTo(l + wd, t, l + wd, t + ht, r); ctx.arcTo(l + wd, t + ht, l, t + ht, r); ctx.arcTo(l, t + ht, l, t, r); ctx.arcTo(l, t, l + wd, t, r); ctx.closePath();
  ctx.fillStyle = 'rgba(8,13,15,0.86)'; ctx.fill(); ctx.strokeStyle = edge; ctx.lineWidth = size / 8; ctx.stroke();
  ctx.fillStyle = ink; ctx.fillText(text, x, y + size * 0.04);
}
export function houseStatus(w, h) {
  if (h.war) { const o = w.houses.get(h.war); return o ? 'at war with ' + houseName(o) : 'at war'; }
  if (h.trek) return 'on the road, looking for new ground';
  let worst = 0, who = null;
  for (const [k, v] of w.press) { const [a, b] = k.split(':').map(Number); if ((a === h.id || b === h.id) && v > worst) { worst = v; who = w.houses.get(a === h.id ? b : a); } }
  if (who && worst > 0.3) return (worst > 0.7 ? 'about to have it out with ' : 'getting crowded by ') + houseName(who);
  return 'at peace';
}

// one line for a creature's panel
export function houseLine(w, m, esc) {
  const h = houseOf(w, m);
  if (h) return `<div style="margin-top:6px"><b>${esc(houseName(h))}</b> <span class="dim">· ${h.pop} members · ${esc(houseStatus(w, h))}</span></div>`;
  if (!housesOn(w)) return '';
  return `<div class="dim" style="margin-top:6px">${bonds(m) ? 'No house yet.' : 'Not the house sort.'}</div>`;
}

const count = (v, one, many) => (v || 0) + ' ' + (v === 1 ? one : many);
const tally = c => `${c.takenIn || 0} taken in · ${count(c.mergers || 0, 'move in', 'move ins')} · ${count(c.wars || 0, 'war', 'wars')} · ${count(c.splits || 0, 'parting', 'partings')}`;

// the house line on the Stats page
export const housesStatsHTML = w => housesOn(w) ? `<div class="row">Houses: ${tally(w.counters)} · energy shared at the house table ${Math.round(w.counters.supper || 0)}</div>` : '';

// the Houses page. Tapping a house flies the camera to its biggest town (or to where it is headed)
export function housesHTML(w, esc, pal) {
  if (!housesOn(w)) return '<div class="dim">This world has its own quarrel to get on with, so houses sit it out. Try a Day 1 dish, an evolved world or any other preset.</div>';
  const c = w.customs, list = w.houses ? [...w.houses.values()].filter(h => h.pop).sort((a, b) => b.pop - a.pop) : [];
  const rows = list.map(h => {
    const members = w.motes.filter(m => m.hs === h.id), kinds = new Map();
    for (const m of members) kinds.set(m.sp, (kinds.get(m.sp) || 0) + 1);
    const top = [...kinds].sort((a, b) => b[1] - a[1])[0], sp = top && w.species.get(top[0]), t = mainTown(h);
    const where = h.trek ? [h.trek.x, h.trek.y] : t ? [t.x, t.y] : null;
    return `<button class="jrow" ${where ? `data-at="${Math.round(where[0])},${Math.round(where[1])}"` : ''}><span class="dot" style="background:hsl(${hueOf(h)},46%,58%)"></span><b>${esc(houseName(h))}</b>${h.war ? ' ⚔️' : h.trek ? ' 🧳' : ''}<br><span class="dim">${h.pop} ${h.pop === 1 ? 'member' : 'members'} · ${h.towns.length} ${h.towns.length === 1 ? 'town' : 'towns'} · ${kinds.size} ${kinds.size === 1 ? 'tribe' : 'tribes'} under the roof${sp ? ' · mostly ' + esc(sp.name) : ''}<br>${esc(houseStatus(w, h))}${h.joined ? ' · taken in ' + h.joined + ' other ' + (h.joined === 1 ? 'house' : 'houses') : ''}${h.wins ? ' · wars won ' + h.wins : ''}</span></button>`;
  }).join('');
  return `<div class="row"><b>${esc(customsName(c))}.</b> <span class="dim">${esc(customsText(c))}</span></div>
    <div class="dim">So far: ${tally(w.counters)}.</div>
    ${rows || '<div class="dim" style="margin-top:10px">No houses yet. One forms when sociable creatures keep a town.</div>'}`;
}

// the two customs you can change, for Dish and saving
export function customsSettingsHTML(w) {
  if (!housesOn(w)) return '';
  const c = w.customs;
  return `<h4 class="msec">House customs: <span id="cuName">${customsName(c)}</span></h4>
    <label class="wk">When houses crowd: <b>fight</b> to <b>move in together</b><input id="sWarm" type="range" min="0" max="1" step="0.02" value="${c.warm}"></label>
    <label class="wk">Wanderlust: <b>stay put</b> to <b>found colonies</b><input id="sWander" type="range" min="0" max="1" step="0.02" value="${c.wander}"></label>
    <p class="dim" id="cuText">${customsText(c)}</p>`;
}
export function bindCustoms(w, S) {
  const a = document.getElementById('sWarm'), b = document.getElementById('sWander'); if (!a || !b) return;
  const show = () => { document.getElementById('cuName').textContent = customsName(w.customs); document.getElementById('cuText').textContent = customsText(w.customs); };
  a.oninput = () => { S.setCustoms(w, { warm: +a.value }); show(); };
  b.oninput = () => { S.setCustoms(w, { wander: +b.value }); show(); };
}

// on the dish, over the town borders
export function drawHouses(ctx, w, cam) {
  if (!w.houses || !housesOn(w)) return;
  const px = 1 / cam.z;
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const h of w.houses.values()) {
    if (h.war && h.id < h.war) {
      const o = w.houses.get(h.war); if (!o) continue;
      const a = mainTown(h), b = mainTown(o); if (!a || !b) continue;
      ctx.strokeStyle = 'rgba(255,96,72,0.75)'; ctx.lineWidth = Math.max(2, 2.2 * px); ctx.setLineDash([10, 8]); ctx.lineDashOffset = -(performance.now() / 60) % 18;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.setLineDash([]); ctx.lineDashOffset = 0;
      ctx.font = Math.max(16, 20 * px) + 'px serif'; ctx.fillText('⚔️', (a.x + b.x) / 2, (a.y + b.y) / 2);
    }
    if (h.trek) {
      const k = h.trek;
      if (k.fr) { ctx.strokeStyle = 'rgba(232,216,160,0.4)'; ctx.lineWidth = Math.max(1, 1.4 * px); ctx.setLineDash([3, 9]); ctx.beginPath(); ctx.moveTo(k.fx, k.fy); ctx.lineTo(k.x, k.y); ctx.stroke(); ctx.setLineDash([]); }
      ctx.font = Math.max(14, 17 * px) + 'px serif'; ctx.fillText('🚩', k.x, k.y);
    }
  }
  if (cam.z >= 0.55) {
    const size = Math.min(22, 11.5 * px); ctx.font = '600 ' + size + 'px system-ui, sans-serif'; ctx.lineJoin = 'round';
    for (const h of w.houses.values()) {
      const main = mainTown(h);
      for (const t of h.towns) {
        if (t.k || !t.pop) continue;
        const text = (h.war ? '⚔ ' : '') + (t === main ? houseName(h) : h.name + ' colony'), y = t.y - t.r - 16 - size * 0.9;
        plate(ctx, text, t.x, y, size, h.war ? '#ff8672' : `hsl(${hueOf(h)},46%,62%)`, h.war ? '#ffb4a6' : '#f0ead4');
      }
    }
  }
  ctx.restore();
}
