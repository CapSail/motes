import { rim, weave, feather } from './nests.js';
import { swimOf, SWIMMER } from './water.js';
// Everything about houses that you can see: names over towns, war lines, parties on the road, the Families page,
// the line on a creature's panel and the dish's customs. The rules themselves are in houses.js.
import { houseOf, housesOn, houseName, bonds } from './houses.js';
import { customsName, customsText } from './customs.js';
import { townHouse } from './houses.js';
import { drawLining } from './hill-life.js';
import { CELL } from './sim.js';
import { floorUnder } from './hill.js';
import { JOBS, CITY, cityName, cityRank, mood, jobOf } from './city.js';
import { tribe } from './names.js';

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

const FEEL = { worried: 'worried', uneasy: 'a bit uneasy', content: 'content', proud: 'proud of it' };
const dot = c => `<span class="dot" style="background:${c}"></span>`;
// what this creature does for its town, and how that is going
function jobLine(w, m, esc) {
  const j = jobOf(w, m); if (!j) return '';
  const v = mood(j.rec.w);
  const tail = j.own ? `its crew is ${FEEL[v]}${v === 'worried' ? ': ' + j.job.worry : ''}` : 'pitching in';
  return `<div style="margin-top:4px">${dot(j.job.color)} ${esc(j.job.name)} in <b>${esc(cityName(w, j.t))}</b> <span class="dim">· ${esc(tail)}</span></div>`;
}
// one line for a creature's panel, plus its town job if it has one
function waterLine(w, m) {
  if (!w.nWater && m.gills < 0.55) return '';
  const swimmer = swimOf(m) >= SWIMMER;
  const movement = m.wet ? (swimmer ? 'Swimming' : 'Wading') : (swimmer ? 'Strong swimmer' : 'Land dweller');
  const breath = m.gills >= 0.8 ? 'Deep-water gills' : m.gills >= 0.55 ? 'Small gills' : 'Limited underwater breathing';
  return `<div class="dim" style="margin-top:4px">💧 ${movement} · ${breath}</div>`;
}
export function houseLine(w, m, esc) {
  const h = houseOf(w, m);
  if (h) return `<div style="margin-top:6px"><b>${esc(houseName(h))}</b> <span class="dim">· ${h.pop} members · ${esc(houseStatus(w, h))}</span></div>` + jobLine(w, m, esc) + waterLine(w, m);
  if (!housesOn(w)) return waterLine(w, m);
  return `<div class="dim" style="margin-top:6px">${bonds(m) ? 'No family yet.' : 'Not the family sort.'}</div>` + jobLine(w, m, esc) + waterLine(w, m);
}

// the big towns, who does what in each and who is losing sleep over it
function townsHTML(w, esc) {
  const list = (w.towns || []).filter(t => t.city || (t.jobs && t.jobs.size)).sort((a, b) => !!b.city - !!a.city || b.pop - a.pop);
  if (!list.length) return '<div class="dim" style="margin-top:10px">No big towns right now. Once a town has about two dozen residents its crews take on jobs, and now and then one decides to build a city.</div>';
  return '<h4 class="msec">Big towns</h4>' + list.map(t => {
    const all = [...(t.jobs || [])].sort((a, b) => b[1].w - a[1].w), more = all.length - 8;      // the most worried first
    const jobs = all.slice(0, 8).map(([sp, r]) => {
      const s = w.species.get(sp), v = mood(r.w), name = s ? tribe(s.name).replace(/^the /i, '') : 'a crew';
      return `<br>${dot(JOBS[r.j].color)} ${esc(JOBS[r.j].name)}: ${esc(name)} <span class="dim">· ${FEEL[v]}${v === 'worried' ? ', ' + esc(JOBS[r.j].worry) : ''}</span>`;
    }).join('') + (more > 0 ? `<br><span class="dim">and ${more} more ${more === 1 ? 'crew' : 'crews'} getting on with it</span>` : '');
    return `<button class="jrow" data-at="${Math.round(t.x)},${Math.round(t.y)}"><b>${esc(cityName(w, t))}</b> <span class="dim">· ${cityRank(t) || 'Big town'} · ${t.pop} residents</span>${jobs}</button>`;
  }).join('');
}

const count = (v, one, many) => (v || 0) + ' ' + (v === 1 ? one : many);
const tally = c => `${c.takenIn || 0} taken in · ${count(c.mergers || 0, 'move in', 'move ins')} · ${count(c.wars || 0, 'war', 'wars')} · ${count(c.splits || 0, 'parting', 'partings')}`;

// the house line on the Stats page
const townTally = c => `${count(c.dreams || 0, 'big plan', 'big plans')} · ${count(c.cities || 0, 'city', 'cities')} · ${count(c.metros || 0, 'metropolis', 'metropolises')} · ${count(c.swaps || 0, 'job swap', 'job swaps')} · ${count(c.walkouts || 0, 'walkout', 'walkouts')}`;
export const housesStatsHTML = w => housesOn(w) ? `<div class="row">Houses: ${tally(w.counters)} · energy shared at the family table ${Math.round(w.counters.supper || 0)}</div><div class="row">Big towns: ${townTally(w.counters)} · groceries delivered ${w.counters.delivered || 0} · little ones minded ${w.counters.minded || 0}</div>` : '';

// the Families page. Tapping a house flies the camera to its biggest town (or to where it is headed)
export function housesHTML(w, esc, pal) {
  if (!housesOn(w)) return '<div class="dim">This world has its own quarrel to get on with, so families sit it out. Try a Day 1 dish, an evolved world or any other preset.</div>';
  const c = w.customs, list = w.houses ? [...w.houses.values()].filter(h => h.pop).sort((a, b) => b.pop - a.pop) : [];
  const rows = list.map(h => {
    const members = w.motes.filter(m => m.hs === h.id), kinds = new Map();
    for (const m of members) kinds.set(m.sp, (kinds.get(m.sp) || 0) + 1);
    const top = [...kinds].sort((a, b) => b[1] - a[1])[0], sp = top && w.species.get(top[0]), t = mainTown(h);
    const where = h.trek ? [h.trek.x, h.trek.y] : t ? [t.x, t.y] : null;
    return `<button class="jrow" ${where ? `data-at="${Math.round(where[0])},${Math.round(where[1])}"` : ''}><span class="dot" style="background:hsl(${hueOf(h)},46%,58%)"></span><b>${esc(houseName(h))}</b>${h.war ? ' ⚔️' : h.trek ? ' 🧳' : ''}<br><span class="dim">${h.pop} ${h.pop === 1 ? 'member' : 'members'} · ${h.towns.length} ${h.towns.length === 1 ? 'town' : 'towns'} · ${kinds.size} ${kinds.size === 1 ? 'crew' : 'crews'} under the roof${sp ? ' · mostly ' + esc(sp.name) : ''}<br>${esc(houseStatus(w, h))}${h.joined ? ' · taken in ' + h.joined + ' other ' + (h.joined === 1 ? 'family' : 'families') : ''}${h.wins ? ' · wars won ' + h.wins : ''}</span></button>`;
  }).join('');
  return `<div class="row"><b>${esc(customsName(c))}.</b> <span class="dim">${esc(customsText(c))}</span></div>
    <div class="dim">So far: ${tally(w.counters)}.</div>
    ${townsHTML(w, esc)}
    <h4 class="msec">Families</h4>
    ${rows || '<div class="dim" style="margin-top:10px">No families yet. One forms when sociable creatures keep a town.</div>'}`;
}

// the two customs you can change, for Dish and saving
export function customsSettingsHTML(w) {
  if (!housesOn(w)) return '';
  const c = w.customs;
  return `<h4 class="msec">Family customs: <span id="cuName">${customsName(c)}</span></h4>
    <label class="wk">When families crowd: <b>fight</b> to <b>move in together</b><input id="sWarm" type="range" min="0" max="1" step="0.02" value="${c.warm}"></label>
    <label class="wk">Wanderlust: <b>stay put</b> to <b>found colonies</b><input id="sWander" type="range" min="0" max="1" step="0.02" value="${c.wander}"></label>
    <label class="wk">Ambition: <b>small towns</b> to <b>giant cities</b><input id="sDream" type="range" min="0" max="1" step="0.02" value="${c.dream === undefined ? 0.5 : c.dream}"></label>
    <p class="dim" id="cuText">${customsText(c)}</p>`;
}
export function bindCustoms(w, S) {
  const a = document.getElementById('sWarm'), b = document.getElementById('sWander'); if (!a || !b) return;
  const show = () => { document.getElementById('cuName').textContent = customsName(w.customs); document.getElementById('cuText').textContent = customsText(w.customs); };
  a.oninput = () => { S.setCustoms(w, { warm: +a.value }); show(); };
  b.oninput = () => { S.setCustoms(w, { wander: +b.value }); show(); };
  const d = document.getElementById('sDream'); if (d) d.oninput = () => { S.setCustoms(w, { dream: +d.value }); show(); };
}

// how a city is laid out, from how big it has grown
function plan(w, t) {
  const h = townHouse(w, t), big = t.r >= 140, metro = t.r >= 190;
  return { hue: h ? hueOf(h) : 45, big, metro, spokes: metro ? 8 : big ? 6 : 4, turn: (t.i % 7) * 0.22, sq: metro ? 40 : 30 };
}
const disc = (ctx, x, y, r, fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };
// a city's own ground: avenues and ring roads around a paved square. Drawn under the walls and everything on them
export function drawCities(ctx, w) {
  if (!w.towns || !housesOn(w)) return;
  for (const t of w.towns) {
    if (!t.city) continue;
    const { hue, big, metro, spokes, turn, sq } = plan(w, t);
    if (w.hill) { drawLining(ctx, w, t.x, t.y, t.r + 20, `hsla(${hue},60%,62%,0.9)`, t.i + 5, true); continue; }
    ctx.save(); ctx.translate(t.x, t.y);
    disc(ctx, 0, 0, t.r + 14, `hsla(${hue},26%,40%,0.1)`);
    ctx.lineCap = 'round'; ctx.beginPath();                       // trails worn from the middle out, none of them straight
    for (let k = 0; k < spokes; k++) { const a = turn + k / spokes * 6.283, b = a + (k % 2 ? 0.34 : -0.3); ctx.moveTo(Math.cos(a) * 26, Math.sin(a) * 26); ctx.quadraticCurveTo(Math.cos(b) * t.r * 0.62, Math.sin(b) * t.r * 0.62, Math.cos(a + 0.08) * (t.r + 12), Math.sin(a + 0.08) * (t.r + 12)); }
    ctx.strokeStyle = 'rgba(158,132,92,0.24)'; ctx.lineWidth = metro ? 12 : 9; ctx.stroke();
    (metro ? [0.4, 0.7] : [0.52]).forEach((q, n) => rim(ctx, 0, 0, t.r * q, t.i + 40 + n, `hsla(${hue},46%,60%,0.7)`, true, false));   // nests within the nest
    disc(ctx, 0, 0, sq, 'rgba(46,32,20,0.55)'); rim(ctx, 0, 0, sq, t.i + 70, `hsla(${hue},52%,62%,0.9)`, true, true);
    ctx.restore();
  }
}
// what stands up out of a city: the monument on the square and a flag at the end of every avenue
export function drawLandmarks(ctx, w) {
  if (!w.towns || !housesOn(w)) return;
  for (const t of w.towns) {
    if (!t.city) continue;
    const { hue, big, metro, spokes, turn, sq } = plan(w, t);
    const core = metro ? 22 : big ? 18 : 14;                      // the great clutch in the middle
    const [lx, ly] = w.hill ? floorUnder(w, t.x, t.y) : [t.x, t.y];
    ctx.save(); ctx.translate(lx, w.hill ? ly + CELL / 2 - core * 0.55 : ly);
    disc(ctx, 4, 5, core, 'rgba(0,0,0,0.34)'); disc(ctx, 0, 0, core, '#5a4228'); weave(ctx, 0, 0, core, t.i + 5, 34, 14, 2.4, '#a07c4e', 3); weave(ctx, 0, 0, core - 2, t.i + 6, 22, 10, 1.2, '#dcc190', 3);
    const eggs = metro ? 5 : big ? 4 : 3;
    for (let k = 0; k < eggs; k++) {
      const a = turn + k / eggs * 6.283, x = Math.cos(a) * core * 0.36, y = Math.sin(a) * core * 0.36;
      ctx.fillStyle = `hsl(${hue},38%,78%)`; ctx.beginPath(); ctx.ellipse(x, y, core * 0.3, core * 0.22, a, 0, 7); ctx.fill();
      ctx.strokeStyle = `hsl(${hue},34%,44%)`; ctx.lineWidth = 1; ctx.stroke(); disc(ctx, x - 1.5, y - 1.5, 1.4, 'rgba(255,255,255,0.7)');
    }
    const wave = Math.sin(performance.now() / 420 + t.i) * 0.12;
    for (let k = 0; k < spokes; k++) {                            // feathers stuck round the rim
      const a = turn + k / spokes * 6.283 + 0.07, x = w.hill ? (k - (spokes - 1) / 2) * core * 0.55 : Math.cos(a) * (t.r + 15), y = w.hill ? core * 0.2 : Math.sin(a) * (t.r + 15);
      feather(ctx, x, y, -1.72 + wave + (k % 3 - 1) * 0.22, metro ? 30 : 24, `hsl(${hue},54%,56%)`);
    }
    ctx.restore();
  }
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
        if (t.k || !t.pop || t.city) continue;
        const text = (h.war ? '⚔ ' : '') + (t === main ? houseName(h) : h.name + ' colony'), y = t.y - t.r - 16 - size * 0.9;
        plate(ctx, text, t.x, y, size, h.war ? '#ff8672' : `hsl(${hueOf(h)},46%,62%)`, h.war ? '#ffb4a6' : '#f0ead4');
      }
    }
  }
  if (cam.z >= 0.24) {      // cities wear bigger signs that can be read from further off
    const size = Math.min(34, 13.5 * px), small = size * 0.72; ctx.lineJoin = 'round';
    for (const t of w.towns || []) {
      if (!t.city) continue;
      const h = townHouse(w, t), worried = t.jobs ? [...t.jobs.values()].filter(r => r.w >= CITY.worried).length : 0, y = t.y - t.r - 18 - small * 2.4;
      ctx.font = '700 ' + size + 'px system-ui, sans-serif';
      plate(ctx, (h && h.war ? '⚔ ' : '') + t.city.name, t.x, y, size, h ? (h.war ? '#ff8672' : `hsl(${hueOf(h)},52%,66%)`) : '#e0c878', '#fff6da');
      ctx.font = '600 ' + small + 'px system-ui, sans-serif';
      plate(ctx, cityRank(t) + ' · ' + t.pop + (worried ? ' · ' + worried + ' worried' : ''), t.x, y + size * 0.8 + small * 0.85, small, 'rgba(224,200,120,0.5)', worried ? '#ffd79a' : '#cfc9b0');
    }
  }
  ctx.restore();
}
