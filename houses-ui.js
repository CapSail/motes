import { swimOf, SWIMMER } from './water.js';
// Everything about houses that you can see: names over towns, war lines, parties on the road, the Houses page,
// the line on a creature's panel and the dish's customs. The rules themselves are in houses.js.
import { houseOf, housesOn, houseName, bonds } from './houses.js';
import { customsName, customsText } from './customs.js';
import { townHouse } from './houses.js';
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
  const tail = j.own ? `its tribe is ${FEEL[v]}${v === 'worried' ? ': ' + j.job.worry : ''}` : 'pitching in';
  return `<div style="margin-top:4px">${dot(j.job.color)} ${esc(j.job.name)} in <b>${esc(cityName(w, j.t))}</b> <span class="dim">· ${esc(tail)}</span></div>`;
}
// one line for a creature's panel, plus its town job if it has one
const waterLine = (w, m) => (w.nWater ? `<div class="dim" style="margin-top:4px">${swimOf(m) >= SWIMMER ? (m.wet ? '💧 Swimming, and good at it.' : '💧 A born swimmer.') : m.wet ? '💧 Wading: slow and tiring.' : '💧 Not much of a swimmer.'}</div>` : '');
export function houseLine(w, m, esc) {
  const h = houseOf(w, m);
  if (h) return `<div style="margin-top:6px"><b>${esc(houseName(h))}</b> <span class="dim">· ${h.pop} members · ${esc(houseStatus(w, h))}</span></div>` + jobLine(w, m, esc) + waterLine(w, m);
  if (!housesOn(w)) return waterLine(w, m);
  return `<div class="dim" style="margin-top:6px">${bonds(m) ? 'No house yet.' : 'Not the house sort.'}</div>` + jobLine(w, m, esc) + waterLine(w, m);
}

// the big towns, who does what in each and who is losing sleep over it
function townsHTML(w, esc) {
  const list = (w.towns || []).filter(t => t.city || (t.jobs && t.jobs.size)).sort((a, b) => !!b.city - !!a.city || b.pop - a.pop);
  if (!list.length) return '<div class="dim" style="margin-top:10px">No big towns right now. Once a town has about two dozen residents its tribes take on jobs, and now and then one decides to build a city.</div>';
  return '<h4 class="msec">Big towns</h4>' + list.map(t => {
    const all = [...(t.jobs || [])].sort((a, b) => b[1].w - a[1].w), more = all.length - 8;      // the most worried first
    const jobs = all.slice(0, 8).map(([sp, r]) => {
      const s = w.species.get(sp), v = mood(r.w), name = s ? tribe(s.name).replace(/^the /i, '') : 'a tribe';
      return `<br>${dot(JOBS[r.j].color)} ${esc(JOBS[r.j].name)}: ${esc(name)} <span class="dim">· ${FEEL[v]}${v === 'worried' ? ', ' + esc(JOBS[r.j].worry) : ''}</span>`;
    }).join('') + (more > 0 ? `<br><span class="dim">and ${more} more ${more === 1 ? 'tribe' : 'tribes'} getting on with it</span>` : '');
    return `<button class="jrow" data-at="${Math.round(t.x)},${Math.round(t.y)}"><b>${esc(cityName(w, t))}</b> <span class="dim">· ${cityRank(t) || 'Big town'} · ${t.pop} residents</span>${jobs}</button>`;
  }).join('');
}

const count = (v, one, many) => (v || 0) + ' ' + (v === 1 ? one : many);
const tally = c => `${c.takenIn || 0} taken in · ${count(c.mergers || 0, 'move in', 'move ins')} · ${count(c.wars || 0, 'war', 'wars')} · ${count(c.splits || 0, 'parting', 'partings')}`;

// the house line on the Stats page
const townTally = c => `${count(c.dreams || 0, 'big plan', 'big plans')} · ${count(c.cities || 0, 'city', 'cities')} · ${count(c.metros || 0, 'metropolis', 'metropolises')} · ${count(c.swaps || 0, 'job swap', 'job swaps')} · ${count(c.walkouts || 0, 'walkout', 'walkouts')}`;
export const housesStatsHTML = w => housesOn(w) ? `<div class="row">Houses: ${tally(w.counters)} · energy shared at the house table ${Math.round(w.counters.supper || 0)}</div><div class="row">Big towns: ${townTally(w.counters)} · groceries delivered ${w.counters.delivered || 0} · little ones minded ${w.counters.minded || 0}</div>` : '';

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
    ${townsHTML(w, esc)}
    <h4 class="msec">Houses</h4>
    ${rows || '<div class="dim" style="margin-top:10px">No houses yet. One forms when sociable creatures keep a town.</div>'}`;
}

// the two customs you can change, for Dish and saving
export function customsSettingsHTML(w) {
  if (!housesOn(w)) return '';
  const c = w.customs;
  return `<h4 class="msec">House customs: <span id="cuName">${customsName(c)}</span></h4>
    <label class="wk">When houses crowd: <b>fight</b> to <b>move in together</b><input id="sWarm" type="range" min="0" max="1" step="0.02" value="${c.warm}"></label>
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
    ctx.save(); ctx.translate(t.x, t.y);
    disc(ctx, 0, 0, t.r + 14, `hsla(${hue},26%,46%,0.1)`);
    ctx.lineCap = 'round'; ctx.beginPath();
    for (let k = 0; k < spokes; k++) { const a = turn + k / spokes * 6.283; ctx.moveTo(Math.cos(a) * 26, Math.sin(a) * 26); ctx.lineTo(Math.cos(a) * (t.r + 12), Math.sin(a) * (t.r + 12)); }
    for (const q of metro ? [0.42, 0.72] : big ? [0.55] : [0.5]) { ctx.moveTo(t.r * q, 0); ctx.arc(0, 0, t.r * q, 0, 6.283); }
    ctx.strokeStyle = 'rgba(186,170,132,0.26)'; ctx.lineWidth = metro ? 11 : 9; ctx.stroke();
    ctx.setLineDash([5, 9]); ctx.strokeStyle = 'rgba(244,232,196,0.3)'; ctx.lineWidth = 1.2; ctx.stroke(); ctx.setLineDash([]);
    disc(ctx, 0, 0, sq, 'rgba(158,150,128,0.5)'); ctx.strokeStyle = 'rgba(236,224,188,0.55)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, 0, sq, 0, 6.283); ctx.moveTo(sq * 0.68, 0); ctx.arc(0, 0, sq * 0.68, 0, 6.283);
    for (let k = 0; k < 16; k++) { const a = k * 0.3927; ctx.moveTo(Math.cos(a) * sq * 0.68, Math.sin(a) * sq * 0.68); ctx.lineTo(Math.cos(a) * sq, Math.sin(a) * sq); } ctx.stroke();
    ctx.restore();
  }
}
// what stands up out of a city: the monument on the square and a flag at the end of every avenue
export function drawLandmarks(ctx, w) {
  if (!w.towns || !housesOn(w)) return;
  for (const t of w.towns) {
    if (!t.city) continue;
    const { hue, big, metro, spokes, turn, sq } = plan(w, t);
    ctx.save(); ctx.translate(t.x, t.y);
    disc(ctx, 4, 5, sq * 0.42, 'rgba(0,0,0,0.36)'); disc(ctx, 0, 0, sq * 0.42, '#8c8a7e'); disc(ctx, 0, 0, sq * 0.31, big ? '#6f9ca4' : '#4c4a40');
    if (metro) {                                           // a tall stone column, seen from above and a little to one side
      ctx.fillStyle = '#c4bfac'; ctx.beginPath(); ctx.moveTo(-7, 3); ctx.lineTo(-3.5, -40); ctx.lineTo(3.5, -40); ctx.lineTo(7, 3); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8f8a7a'; ctx.beginPath(); ctx.moveTo(0, 3); ctx.lineTo(0, -40); ctx.lineTo(3.5, -40); ctx.lineTo(7, 3); ctx.closePath(); ctx.fill();
      disc(ctx, 0, -45, 6.5, `hsl(${hue},58%,62%)`); disc(ctx, -2, -47, 2.2, '#fff4d8');
    } else if (big) { disc(ctx, 0, 0, 5.5, '#cfc9b4'); disc(ctx, 0, -2, 2.8, '#e8f4f4'); } else { disc(ctx, 0, 0, 4.5, `hsl(${hue},46%,52%)`); }
    const wave = Math.sin(performance.now() / 280 + t.i) * 2.2;
    for (let k = 0; k < spokes; k++) {
      const a = turn + k / spokes * 6.283 + 0.07, x = Math.cos(a) * (t.r + 14), y = Math.sin(a) * (t.r + 14);
      ctx.strokeStyle = '#cfc7ae'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 20); ctx.stroke();
      ctx.fillStyle = `hsl(${hue},54%,56%)`; ctx.beginPath(); ctx.moveTo(x, y - 20); ctx.lineTo(x + 13, y - 16.5 + wave); ctx.lineTo(x, y - 12); ctx.closePath(); ctx.fill();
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
