import * as S from './sim.js';
import { tribe } from './names.js';
import { JKINDS, jStamp, jText } from './journal.js';
import { roleOf, NICK } from './eco.js';
import { PRESETS, CHALLENGES, presetWorld, challengeState, challengeTick } from './presets.js';
import { renderWorkshop } from './workshop.js';
import { FEATURE_TEXT, isMonarch } from './features.js';
import { makeDirector } from './director.js';
import { drawBodyPlan, drawFarPlan, bodyShadow, hasOwnTail, dietRole, LEAF, HUNTER } from './bodies.js';
import { drawSide } from './side.js';
import { drawShells, drawPellet } from './spoil.js';
import { LEFT, RIGHT, TOP, BOTTOM } from './hill-shape.js';
import { ask, askText, tell } from './dialog.js';
import { drawFace } from './faces.js';
import { ALGAE, drawWater } from './water.js';
import { hillPath, fitHill, drawBackdrop, drawEarth, drawSurface, drawBusy, drawWeather, staleEarth } from './hill-art.js';
import { LAYOUTS } from './hill.js';
import { drawGrowth, drawMarkings, drawPlaces, drawPlacesOver, drawLining } from './hill-life.js';
import { rim, wallKnot, mossBed } from './nests.js';
import { houseLine, housesHTML, housesStatsHTML, customsSettingsHTML, bindCustoms, drawHouses, drawCities, drawLandmarks, townHue } from './houses-ui.js';
import { JOBS, CITY, jobOf } from './city.js';
import { guideHTML, aboutHTML, VERSION, installHTML, senseText, actionText, hasSign, IN_LABEL, OUT_LABEL } from './guide.js';
// Install help: which device is this, are we already installed, and can the browser offer a one-tap install?
const UA = navigator.userAgent;
const device = /SamsungBrowser/i.test(UA) ? 'samsung' : /iPhone|iPad|iPod/i.test(UA) || (/Macintosh/i.test(UA) && navigator.maxTouchPoints > 1) ? 'ios' : /Android/i.test(UA) ? (/Firefox/i.test(UA) ? 'firefox' : 'android') : 'desktop';
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
let deferredInstall = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; if (menuTab === 'install') renderMenu(); });
addEventListener('appinstalled', () => { deferredInstall = null; if (menuTab === 'install') renderMenu(); });
const { R, CELL, GN, DAY } = S;

const $ = id => document.getElementById(id);
const cv = $('c'); let ctx = cv.getContext('2d');      // (let: the Workshop borrows the artist for its preview)
const SAVE = 'motes.save.v1', SAVED_AT = 'motes.savedAt';
let w, selId = 0, follow = false, tool = 'look', brush = 40, speed = 1, paused = false, menuTab = 'species';
const cam = { x: 0, y: 0, z: 0.6 };
const director = makeDirector({ world: () => w, cam, S, isMonarch, onChange: on => $('bFilm').classList.toggle('on', on), ghost: m => drawSquiggle(m, 0) });
let W = 0, H = 0, dpr = 1;
let catching = null;

// ---------- boot ----------
let firstRun = false, restarted = false;
// Bump this when a new version should start every dish over. Each device drops its saved dish once; Workshop creatures stay.
const WORLD_VER = '2.2.0', VERKEY = 'motes.worldVer';
// the old save goes once, and any immortals in it move into the new world first
function dropOldBackup(into) {
  try {
    const r = indexedDB.open('motes', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => { try { const kv = r.result.transaction('kv', 'readwrite').objectStore('kv'), get = kv.get('save'); get.onsuccess = () => { if (into && get.result) S.carryOver(into, get.result); kv.delete('save'); }; } catch (_) {} };
  } catch (_) {}
}
function load() {
  let old = null, changed = false;
  try {
    if (localStorage.getItem(VERKEY) !== WORLD_VER) {
      old = localStorage.getItem(SAVE); changed = true;
      restarted = !!old || !!localStorage.getItem(VERKEY);        // a big dish may live only in backup storage
      localStorage.removeItem(SAVE); localStorage.removeItem(SAVED_AT); localStorage.setItem(VERKEY, WORLD_VER);
    } else { const s = localStorage.getItem(SAVE); if (s) return S.deserialize(s); }
  } catch (e) { console.warn('load failed', e); }
  firstRun = true;
  const fresh = S.freshCustoms(S.createWorld(S.BEST_SEED));   // a new game always starts at Day 1, generation 0, from the best founding seed, with customs of its own
  if (changed) { if (old) S.carryOver(fresh, old); dropOldBackup(old ? null : fresh); }
  return fresh;
}
w = load();
// an evolved world: a dish grown on the dev machine before shipping (see scripts/grow-world.mjs)
async function loadStarter(name) {
  try {
    const r = await fetch('starter/' + name + '.json'); if (!r.ok) throw new Error('no starter');
    const starter = S.deserialize(await r.text());
    starter.habitat = name === 'city' ? 'city' : name === 'world2' ? 'barrens' : 'garden';
    setWorld(starter); localStorage.setItem(SAVED_AT, String(Date.now())); save();
    const big = name === 'city' && (w.towns || []).filter(t => t.city).sort((a, b) => b.pop - a.pop)[0];
    if (big) { cam.x = big.x; cam.y = big.y; cam.z = Math.min(W, H) / (2 * big.r + 130); }        // open looking at the city
    return true;
  } catch (e) { return false; }
}
// backup storage: if the browser's small localStorage is full (a big evolved dish), the save goes to IndexedDB instead
const idb = (mode, fn) => new Promise((res, rej) => { const r = indexedDB.open('motes', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onerror = () => rej(r.error); r.onsuccess = () => { const tx = r.result.transaction('kv', mode), st = tx.objectStore('kv'), q = fn(st); tx.oncomplete = () => res(q && q.result); tx.onerror = () => rej(tx.error); }; });
const idbPut = (s) => idb('readwrite', st => st.put({ s, at: Date.now() }, 'save'));
const idbGet = () => idb('readonly', st => st.get('save'));
if (firstRun && !restarted) {
  idbGet().then(rec => {
    if (rec && rec.s) { w = S.deserialize(rec.s); firstRun = false; selId = 0; if (matchMedia('(pointer:coarse)').matches && w.maxPop > 450) w.maxPop = 450; maybeCatchUp((Date.now() - rec.at) / 1000); }
    else welcome3();
  }).catch(() => welcome3());
}
if (matchMedia('(pointer:coarse)').matches) { if (w.maxPop > 450) w.maxPop = 450; }
let fitted = false;
var wasUpright = false;
function resize() {
  W = innerWidth; H = innerHeight;
  const phone = matchMedia('(pointer:coarse)').matches;
  dpr = Math.min(devicePixelRatio || 1, phone ? 1.25 : 2);
  cv.width = Math.max(1, W * dpr); cv.height = Math.max(1, H * dpr);
  const upright = H > W;
  if (W > 50 && H > 50 && (!fitted || (upright !== wasUpright && !follow))) { cam.z = fitHill(W, H); fitted = true; wasUpright = upright; }      // turning the phone frames the hill again
}
addEventListener('resize', resize); resize();

function save() {
  let str = ''; try { str = S.serialize(w); } catch (e) { console.warn('serialize failed', e); return; }
  try { localStorage.setItem(SAVE, str); localStorage.setItem(SAVED_AT, String(Date.now())); }
  catch (e) {
    console.warn('save failed, using backup storage', e);
    try { localStorage.removeItem(SAVE); localStorage.setItem(SAVED_AT, String(Date.now())); } catch (_) {}
    idbPut(str).then(() => { if (!save.told) { save.told = true; showHint('x', 'Your hill is big, so it is saving to backup storage. That is fine.'); } }).catch(e2 => console.warn('backup save failed', e2));
  }
}
setInterval(save, 45000);
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = Date.now(); save(); }
  else if (hiddenAt) { const away = (Date.now() - hiddenAt) / 1000; hiddenAt = 0; maybeCatchUp(away); }
});
addEventListener('pagehide', save);
const bootAway = (() => { const sa = +localStorage.getItem(SAVED_AT); return sa ? (Date.now() - sa) / 1000 : 0; })();

function fmtDur(s) { s = Math.round(s); const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60); return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : m ? `${m}m ${s % 60}s` : `${s}s`; }
// Coming back: the dish jumps straight to now (a couple of seconds at most, nothing to tap through), then says how long you were gone and what happened.
const AWAY_MIN = 60, CATCH_MS = 2600, CATCH_WALL = 4000;      // computing time, and the longest anyone waits
let reportOpen = false;
function maybeCatchUp(awaySec) {
  if (!(awaySec >= AWAY_MIN) || catching || !w.motes.length) return;
  const cu = S.beginCatchUp(w, awaySec); cu.away = awaySec; cu.limit = CATCH_MS; cu.each = challengeTick;
  director.stop(); catching = cu; reportOpen = true; cu.start = performance.now();
  const o = $('over'); o.style.display = 'flex';
  o.innerHTML = `<div style="font-size:18px">Welcome back</div><div class="dim">You were gone ${fmtDur(awaySec)}.<br>Bringing your hill up to now…</div>`;
  setTimeout(catchStep, 40);                      // its own loop, so slow drawing never makes the wait longer
}
function catchStep() {
  const cu = catching; if (!cu) return;
  if (performance.now() - cu.start > CATCH_WALL && cu.done) cu.ticks = cu.done;
  if (!S.runCatchUp(cu, 120)) { setTimeout(catchStep, 0); return; }
  catching = null; showAway(cu.away, S.catchUpReport(cu)); save();
}
function showAway(away, r) {
  const o = $('over'); o.style.display = 'flex'; reportOpen = true;
  const row = (a, b) => `<div class="arow"><span>${a}</span><b>${b}</b></div>`, days = r.simSec / DAY;
  let rows = row('Creatures', `${r.popBefore} → ${r.popAfter}`) + row('Born', r.births) + row('Died', r.deaths + (r.kills ? ` <small>(${r.kills} caught)</small>` : ''))
    + row('Eggs laid · hatched · eaten', `${r.laid} · ${r.hatched} · ${r.eaten}`) + row('New crews · died out', `${r.newSp} · ${r.extinct}`)
    + row('Nests standing', `${r.nests[0]} → ${r.nests[1]}`) + row('Walls standing', `${r.walls[0]} → ${r.walls[1]}`) + row('Things built', r.built);
  const ch = challengeState(w); if (ch) rows += row(ch.done ? 'Challenge' : 'Challenge: days left', ch.done ? (ch.done === 'won' ? 'won' : 'lost') : ch.left.toFixed(1)) + row('Challenge count (need ' + ch.need + ')', ch.have);
  const favs = r.favs.slice(0, 6).map(f => `<li>★ ${esc(f.name)}: ${f.gone ? 'no longer in the hill' : `${f.kids} new ${f.kids === 1 ? 'child' : 'children'}, ${f.kills} ${f.kills === 1 ? 'catch' : 'catches'}`}</li>`).join('');
  const news = r.news.map(e => `<li>${esc(e.text)}</li>`).join('');
  o.innerHTML = `<div class="away"><div class="dim">Welcome back. You were gone</div><div class="abig">${fmtDur(away)}</div>
    <div class="dim">Your hill is up to now: day ${dayOf(r.from)} → day ${dayOf(r.to)}, ${days >= 0.95 ? days.toFixed(1) + ' hill-days' : fmtDur(r.simSec) + ' of hill time'} of life.</div>
    <div class="abox">${rows}</div>${favs ? `<h4>Your immortals</h4><ul>${favs}</ul>` : ''}${news ? `<h4>What happened</h4><ul>${news}</ul>` : ''}
    ${w.motes.length || w.eggs.length ? '' : '<p>The hill is empty. Open Powers and use New life.</p>'}</div><button id="ok">Look at the hill</button>`;
  $('ok').onclick = () => { o.style.display = 'none'; reportOpen = false; save(); };
}

// ---------- tools: a dock of big buttons, a sheet of tiles that explain themselves, and a strip for the active tool ----------
const TOOLINFO = {
  dig: ['⛏️', 'Dig', 'Tunnel through the earth with your finger.'],
  mark: ['🚩', 'Dig marks', 'Paint work orders. The workers dig out what you mark.'],
  soil: ['🟫', 'Pack earth', 'Fill tunnels back in. It never buries anyone.'],
  water: ['💧', 'Water', 'Pour ponds and rivers. Algae grows here, and gills help motes in deep water.'],
  food: ['🍃', 'Food', 'Scatter plants. The hungry will find them.'],
  wall: ['🧱', 'Wall', 'Forever stone. Nothing walks, sees or smells through it.'],
  farm: ['🌱', 'Farm', 'Ground that keeps growing food, even in a crowded hill.'],
  nest: ['🪺', 'Nest', 'Heals whoever rests here and gives newborns a head start.'],
  granary: ['🏺', 'Granary', 'A pantry. The smart ones learn to save.'],
  erase: ['🧹', 'Erase', 'Clears structures, water, food, smells, heat and poison. World landmarks stay.'],
  heat: ['🔥', 'Heat', 'Warm ground. Some love it. Too much drains them.'],
  cold: ['❄️', 'Cold', 'Chilly ground. Same deal, other direction.'],
  toxin: ['☠️', 'Poison', 'A purple cloud everything runs from. It fades slowly.'],
  chemA: ['🔴', 'Red smell', 'Blood and alarm. Hunters come running, packs rally, the rest leave.'],
  chemB: ['🟢', 'Green smell', 'Food this way. Handy for leading a herd.'],
  chemC: ['🔵', 'Blue smell', 'This ground is taken. Draw your borders with it.'],
  plague: ['🦠', 'Plague', 'Touch to infect. It spreads by contact and changes as it goes.'],
  smite: ['⚡', 'Smite', 'Whoever is under your finger is finished. Immortals excepted.'],
  meteor: ['☄️', 'Meteor', 'One tap. A crater, then new growth around the rim.'],
  spark: ['✨', 'New life', 'Tap to add a new family. One time in seven, three absolute killers.'],
  breed: ['🧪', 'Your creature', 'Tap to drop in your Workshop design. It arrives immortal.'],
};
const EVTILES = [['rain', '🌧️', 'Downpour', 'It runs down the shafts.'], ['bloom', '🌸', 'Food bloom', 'Good times, briefly.'], ['cold', '🥶', 'Cold snap', 'Bundle up.'], ['heat', '🥵', 'Heatwave', 'Everyone sweats.'], ['iceage', '🧊', 'Ice age', 'Long, deep and lean.'], ['drought', '🏜️', 'Drought', 'Slim pickings for a while.']];
const EVMSG = { rain: 'Here comes the rain.', bloom: 'A food bloom has begun.', cold: 'A cold snap is coming.', heat: 'A heatwave is coming.', iceage: 'An ice age has begun. Good luck to them.', drought: 'A drought has begun.' };
const GROUPS = [
  ['look', '👆', 'Look', null, ''],
  ['build', '🌱', 'Build', ['dig', 'mark', 'soil', 'food', 'water', 'wall', 'farm', 'nest', 'granary', 'erase'], 'Build'],
  ['climate', '🌡️', 'Climate', ['heat', 'cold', 'toxin', 'chemA', 'chemB', 'chemC'], 'Weather and smells'],
  ['powers', '⚡', 'Powers', ['plague', 'smite', 'meteor', 'spark'], 'Powers'],
];
const dock = $('dock'), sheet = $('sheet'), strip = $('strip');
let sheetFor = '';
const fx = [];            // short-lived rings that show where a power just hit
const UNDOABLE = new Set(['dig', 'mark', 'soil', 'food', 'water', 'wall', 'farm', 'nest', 'granary', 'erase', 'heat', 'cold', 'toxin', 'chemA', 'chemB', 'chemC']);
const undoStack = []; let lastUndoAt = 0;
let camGoal = null;
const undoPill = document.createElement('button');
undoPill.textContent = '↶ Undo'; undoPill.style.cssText = 'position:fixed;left:10px;bottom:calc(92px + env(safe-area-inset-bottom));display:none;z-index:6;min-height:52px;padding:0 18px;border-radius:26px;background:#111a26f2;font-size:16px';
document.body.appendChild(undoPill);
function undo() {
  const sn = undoStack.pop(); if (!sn) return;
  if (sn.w !== w) { undoStack.length = 0; updUndo(); return; }
  S.restoreFields(w, sn.f); showHint('', 'Last brush stroke undone.'); renderStrip(); updUndo();
}
undoPill.onclick = undo;
function updUndo() {
  const show = !director.on && tool === 'look' && undoStack.length &&sheet.style.display !== 'block' && insp.style.display !== 'block' && menu.style.display !== 'flex' && Date.now() - lastUndoAt < 90000;
  undoPill.style.display = show ? 'block' : 'none';
}
setInterval(updUndo, 800);
dock.innerHTML = GROUPS.map(g => `<button data-g="${g[0]}"><span class="ic">${g[1]}</span>${g[2]}</button>`).join('');
function syncDock() {
  for (const b of dock.children) {
    const g = GROUPS.find(x => x[0] === b.dataset.g);
    b.classList.toggle('on', g[0] === 'look' ? tool === 'look' && !sheetFor : (sheetFor === g[0] || (!sheetFor && g[3].includes(tool))));
  }
}
function closeSheet() { sheet.style.display = 'none'; sheetFor = ''; renderStrip(); syncDock(); }
function openSheet(html, id) { sheet.innerHTML = html; sheet.style.display = 'block'; sheetFor = id; strip.style.display = 'none'; insp.style.display = 'none'; syncDock(); }
const PALETTE = [['dig', 'Dig'], ['mark', 'Mark'], ['soil', 'Soil'], ['wall', 'Wall'], ['erase', 'Erase'], ['food', 'Food'], ['water', 'Water'], ['farm', 'Farm'], ['nest', 'Nest'], ['granary', 'Store']];
const BUILDS = new Set(PALETTE.map(p => p[0]));
let lastBuild = 'dig';
function setTool(t) {
  if (BUILDS.has(t)) lastBuild = t;
  tool = t; setTimeout(updUndo, 0);
  sheet.style.display = 'none'; sheetFor = '';
  if (t !== 'look' && !follow && selId) { selId = 0; insp.style.display = 'none'; }
  renderStrip(); syncDock();
}
function renderStrip() {
  if (tool === 'look') { strip.style.display = 'none'; return; }
  const [ic, name, desc] = TOOLINFO[tool], isPaint = tool !== 'spark' && tool !== 'meteor' && tool !== 'breed';
  strip.style.display = 'flex';
  const palette = BUILDS.has(tool) ? `<div class="palette">${PALETTE.map(([k, label]) => `<button data-tool="${k}" class="${tool === k ? 'on' : ''}"><span>${TOOLINFO[k][0]}</span>${label}</button>`).join('')}</div>` : '';
  strip.innerHTML = palette + `<span class="ic">${ic}</span><div class="txt"><b>${name}</b><small>${desc}</small><small style="color:#6f8199">${isPaint ? 'Drag on the hill.' : 'Tap the hill.'} Two fingers move the map.</small></div>` +
    (isPaint ? `<div class="brush">${[[20, 'S'], [40, 'M'], [80, 'L']].map(([b, l]) => `<button data-b="${b}" class="${brush === b ? 'on' : ''}" aria-label="Brush size ${l}">${l}</button>`).join('')}</div>` : '') +
    (UNDOABLE.has(tool) && undoStack.length ? '<button id="undoBtn">↶ Undo</button>' : '') + '<button id="stripDone" class="go">Done</button>';
}
strip.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.tool) setTool(b.dataset.tool); else if (b.dataset.b) { brush = +b.dataset.b; renderStrip(); } else if (b.id === 'undoBtn') undo(); else if (b.id === 'stripDone') setTool('look'); };
dock.onclick = e => {
  director.stop(); if (w.steer) stopSteer();
  const b = e.target.closest('button'); if (!b) return;
  const id = b.dataset.g, g = GROUPS.find(x => x[0] === id);
  if (id === 'look') { setTool('look'); return; }
  if (id === 'build') { closeSheet(); setTool(BUILDS.has(tool) ? 'look' : lastBuild); return; }
  if (sheetFor === id) { closeSheet(); return; }
  const evBlock = id === 'powers' ? `<h4 style="margin-top:12px">Weather, on demand</h4><div class="tiles">${EVTILES.map(([k, ic, nm, ds]) => `<button class="tile" data-ev="${k}"><span class="ic">${ic}</span><span><b>${nm}</b><small>${ds}</small></span></button>`).join('')}</div>` : '';
  openSheet(`<h4>${g[4]}</h4><div class="tiles">${g[3].map(t => `<button class="tile ${tool === t ? 'on' : ''}" data-t="${t}"><span class="ic">${TOOLINFO[t][0]}</span><span><b>${TOOLINFO[t][1]}</b><small>${TOOLINFO[t][2]}</small></span></button>`).join('')}</div>${evBlock}`, id);
};
sheet.onclick = e => {
  const t = e.target.closest('[data-t]'); if (t) { setTool(t.dataset.t); return; }
  const lb = e.target.closest('[data-l]'); if (lb) { layers[lb.dataset.l] = !layers[lb.dataset.l]; saveLayers(); viewSheet(); return; }
  const la = e.target.closest('[data-lall]'); if (la) { const k = la.dataset.lall; layers = k === 'normal' ? Object.assign({}, LAYER0) : Object.fromEntries(LAYERS.map(l => [l[0], k === 'on'])); saveLayers(); viewSheet(); return; }
  if (e.target.closest('[data-fit]')) {
    closeSheet(); director.stop(); follow = false; camGoal = null; selId = 0;
    renderInsp(true); updChip();
    cam.x = cam.y = 0; cam.z = fitHill(W, H);
    return;
  }
  if (e.target.closest('[data-vdone]')) { closeSheet(); return; }
  const ev = e.target.closest('[data-ev]'); if (ev) { const k = ev.dataset.ev; S.triggerEvent(w, k); closeSheet(); showHint('', EVMSG[k]); sfx(k === 'heat' ? 'spark' : 'sick'); return; }
};
const HINTS = {};
const hintEl = document.createElement('div');
hintEl.style.cssText = 'position:fixed;left:50%;top:calc(max(8px,env(safe-area-inset-top)) + 146px);transform:translateX(-50%);width:max-content;max-width:92vw;background:#000d;color:#fff;border:1px solid #fff4;border-radius:14px;padding:9px 14px;font-size:14.5px;line-height:1.35;z-index:20;pointer-events:none;transition:opacity .4s;opacity:0;text-align:center';
document.body.appendChild(hintEl);
let hintT = 0;
function showHint(t, text) { hintEl.textContent = text || HINTS[t] || ''; hintEl.style.opacity = 1; clearTimeout(hintT); hintT = setTimeout(() => { hintEl.style.opacity = 0; }, 5000); }
// What the dish shows: every layer switches on and off by itself, and the choice is remembered on this device.
const dotI = c => `<span style="display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:7px;background:${c}"></span>`;
const LAYERS = [['a', dotI('#e0524a') + 'Red smell'], ['b', dotI('#58c46a') + 'Green smell'], ['c', dotI('#4d8be0') + 'Blue smell'], ['heat', 'Heat and cold'], ['tox', 'Poison'], ['ground', 'Ground tint'], ['bold', 'Strong smells'], ['soil', 'Soil map'], ['land', 'Town borders'], ['icons', 'Mood icons'], ['ripple', 'Smell ripples']];
const LAYER0 = { a: true, b: true, c: true, heat: true, tox: true, ground: true, bold: false, soil: false, land: true, icons: true, ripple: false };
let layers = Object.assign({}, LAYER0);
try { Object.assign(layers, JSON.parse(localStorage.getItem('motes.layers') || '{}')); } catch (_) {}
function saveLayers() { try { localStorage.setItem('motes.layers', JSON.stringify(layers)); } catch (_) {} ovT = 0; }
function viewSheet() {
  openSheet('<h4>What the hill shows. Stack as many as you like.</h4><div class="chips">' + LAYERS.map(([k, n]) => `<button data-l="${k}" class="${layers[k] ? 'on' : ''}" aria-pressed="${!!layers[k]}">${layers[k] ? '✓ ' : ''}${n}</button>`).join('') + '</div><div class="chips" style="margin-top:12px"><button data-lall="on">All on</button><button data-lall="off">All off</button><button data-lall="normal">Back to normal</button><button data-fit="1">Zoom all the way out</button><button data-vdone="1" class="go">Done</button></div><p class="dim" style="margin:10px 4px 0;font-size:13px">Town borders color each home ground, one color per house. Smells sit as a faint haze until you switch on Strong smells or pick up a smell brush. The soil map shows rich ground green and poor ground brown. Ripples pulse as creatures talk in smell.</p>', 'view');
}
$('bView').onclick = () => { if (sheetFor === 'view') closeSheet(); else viewSheet(); };
syncDock();
$('bPause').onclick = () => { paused = !paused; $('bPause').textContent = paused ? '▶' : '⏸'; };
// director mode is a 1× thing: the clapperboard only shows at normal speed, and changing speed hands the camera back
function setSpeed(v) { speed = v; $('bSpeed').textContent = v + '×'; $('bFilm').style.visibility = v === 1 ? '' : 'hidden'; if (v !== 1) director.stop(); }
$('bSpeed').onclick = () => { const filming = director.on; setSpeed(speed === 1 ? 3 : speed === 3 ? 8 : speed === 8 ? 0.4 : 1); showHint('', (speed === 0.4 ? 'Slow motion (0.4×)' : speed === 1 ? 'Normal speed' : 'Fast forward ' + speed + '×') + (filming ? '. Director mode runs at 1×.' : '')); };
$('bMenu').onclick = () => { director.stop(); menuTab = 'home'; openMenu(); };
$('bFilm').onclick = () => {
  if (director.on) { director.stop(); showHint('', 'The camera is yours again.'); return; }
  if (w.steer) stopSteer(); setTool('look'); selId = 0; follow = false; camGoal = null; spot = 0; insp.style.display = 'none'; updChip();
  paused = false; $('bPause').textContent = '⏸'; showHint('', 'Director mode. Touch the hill to stop.'); director.start();
};
// ---------- first-time tour: dims the screen, circles one control at a time and says what it is ----------
const TOUR = [
  { sel: '#dock [data-g="look"]', title: 'Look', text: 'Drag to move, pinch to zoom, tap anyone to meet them.' },
  { sel: '#dock', title: 'Your hands', text: 'Build, Climate and Powers. Every tool says what it does.' },
  { sel: '#top', title: 'Time and view', text: 'Pause, speed, and the eye, which picks what the hill shows.' },
  { sel: '#bFilm', title: 'Director mode', text: 'At 1× speed, the camera finds the drama and narrates it. All you do is watch.' },
  { sel: '#bMenu', title: 'Menu', text: 'Worlds, the Workshop, your creatures, their story and the guide.' },
];
const tourEl = document.createElement('div');
tourEl.style.cssText = 'position:fixed;inset:0;z-index:60;display:none';
document.body.appendChild(tourEl);
function startTour(i = 0) {
  if ($('over').style.display === 'flex' || menu.style.display === 'flex') { setTimeout(() => startTour(i), 1200); return; }
  if (i === 0 && speed !== 1) setSpeed(1);                                       // so the clapperboard is there to be shown
  if (i >= TOUR.length) { tourEl.style.display = 'none'; try { localStorage.setItem('motes.tour', '1'); } catch (_) {} return; }
  const st = TOUR[i], el = document.querySelector(st.sel); if (!el) { startTour(i + 1); return; }
  const r = el.getBoundingClientRect(), pad = 6, low = r.top > innerHeight / 2;
  tourEl.style.display = 'block';
  tourEl.innerHTML = '<div style="position:absolute;left:' + (r.left - pad) + 'px;top:' + (r.top - pad) + 'px;width:' + (r.width + 2 * pad) + 'px;height:' + (r.height + 2 * pad) + 'px;border-radius:18px;box-shadow:0 0 0 9999px #000b;border:2px solid #58c08a;pointer-events:none"></div>' +
    '<div style="position:absolute;left:12px;right:12px;' + (low ? 'bottom:' + (innerHeight - r.top + 16) + 'px' : 'top:' + (r.bottom + 16) + 'px') + ';max-width:460px;margin:0 auto;background:#101a28;border:1px solid #58c08a;border-radius:18px;padding:16px;box-shadow:0 8px 30px #000a">' +
    '<div style="font-size:17px;font-weight:700;margin-bottom:6px">' + st.title + '</div><div style="font-size:15px;line-height:1.45;color:#cfdbe8">' + st.text + '</div>' +
    '<div style="display:flex;gap:10px;margin-top:14px;align-items:center"><span class="dim" style="flex:1">' + (i + 1) + ' of ' + TOUR.length + '</span><button id="tourSkip">Skip</button><button id="tourNext" class="go" style="min-width:110px">' + (i === TOUR.length - 1 ? 'Got it' : 'Next ›') + '</button></div></div>';
  $('tourNext').onclick = () => startTour(i + 1);
  $('tourSkip').onclick = () => startTour(TOUR.length);
}
function maybeTour() { try { if (localStorage.getItem('motes.tour')) return; } catch (_) {} setTimeout(() => startTour(0), 500); }
if (!firstRun || restarted) setTimeout(welcome3, 300);
// shown once on every device: the welcome for this version.
function welcome3() {
  let seen = ''; try { seen = localStorage.getItem('motes.v') || ''; } catch (_) {}
  if (seen === VERSION) { maybeTour(); return; }
  const o = $('over'); if (catching || o.style.display === 'flex' || menu.style.display === 'flex') { setTimeout(welcome3, 900); return; }
  const fresh = firstRun || restarted;
  if (!fresh) { try { localStorage.setItem('motes.v', VERSION); } catch (_) {} return; }
  const wasPaused = paused; paused = true; o.style.display = 'flex'; clearTimeout(hintT); hintEl.style.opacity = 0;
  o.innerHTML = `<div class="abname">Motes</div><div class="abver">Version ${VERSION}</div>
    <p class="welcome-copy">${restarted ? 'Motes is an ant hill now. Your hill starts fresh, and your immortals and Workshop creatures come with you.' : 'Follow a creature, change its hill, and see what its descendants become.'}</p>
    <button id="v2Lagoon" class="on">Explore The Lagoon</button>
    <button id="v2Go">Start with a wild hill</button>
    <button id="v2Guide">How it works</button>`;
  const done = () => { try { localStorage.setItem('motes.v', VERSION); } catch (_) {} o.style.display = 'none'; paused = wasPaused; };
  $('v2Lagoon').onclick = () => {
    done(); startWorld('lagoon');
    showHint('', 'Tap a swimmer and follow it. Look for gills in its creature panel.');
  };
  $('v2Go').onclick = () => { done(); maybeTour(); };
  $('v2Guide').onclick = () => { done(); menuTab = 'guide'; openMenu(); };
}
addEventListener('keydown', e => { if (e.code === 'Space' && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) { $('bPause').click(); e.preventDefault(); } });

// the dish tells you what is happening: new species, disasters, firsts and records pop up as a short message
let lastToastT = -1, lastToastAt = 0;
function toastFeed() { if (director.on || w.steer || $('over').style.display === 'flex') return;      // no pop-ups over the controls or a full-screen card
  if (lastToastT < 0 || w.t < lastToastT) { lastToastT = w.t; return; }
  if (menu.style.display === 'flex' || performance.now() - lastToastAt < 6000 || hintEl.style.opacity === '1') return;
  const fresh = w.log.slice(-6).concat(w.keep.slice(-6)).filter(e => e.t > lastToastT && ['species', 'event', 'first', 'fav', 'year', 'life'].includes(e.kind)).sort((a, b) => a.t - b.t);
  if (!fresh.length) return;
  lastToastT = fresh[0].t; lastToastAt = performance.now(); showHint('', fresh[0].text);
}
// what a power just did: counts, a ring on the dish, a message
// the brush is at least its S/M/L size in screen pixels, so it stays thumb-sized when the map is zoomed out
function BR() { return brush * Math.max(1, 1 / cam.z); }
function feedback(t, wx, wy) {
  const R0 = BR(), near = () => w.motes.filter(m => !m.dead && Math.hypot(m.x - wx, m.y - wy) < R0);
  const n0 = near();
  if (!n0.length) { showHint('', 'Nobody under your finger. Touch right on one.'); return; }
  if (t === 'plague') {
    const was = n0.filter(m => m.sick > 0).length;
    S.paint(w, 'plague', wx, wy, R0, 0.05);
    const n = near().filter(m => m.sick > 0).length - was;
    fx.push({ x: wx, y: wy, r: R0, c: '120,255,90', t: 0 });
    showHint('', n > 0 ? `Infected ${n}. It spreads from here.` : 'Already sick, or just over it.');
    sfx('sick'); buzz(25);
  } else {
    S.paint(w, 'smite', wx, wy, R0, 0.05);
    fx.push({ x: wx, y: wy, r: R0, c: '255,230,90', t: 0 });
    const gone = n0.filter(m => m.dead).length, kept = n0.length - gone;
    showHint('', `Smote ${gone}.${kept ? ` Your immortal${kept > 1 ? 's' : ''} shrugged it off.` : ''}`);
    sfx('zap'); buzz(25);
  }
}

// ---------- camera / input ----------
const s2w = (sx, sy) => [(sx - W / 2) / cam.z + cam.x, (sy - H / 2) / cam.z + cam.y];
const ptrs = new Map();
let pinch = null, downAt = null, painting = null, panning = null, gesturePushed = false;
// A tool never fires the instant a finger lands: the first finger of a two-finger pan or zoom would set it off.
let pending = null, multi = false, committedAt = 0;
// Brushes answer at once (the ring shows under the finger) and begin laying paint after a blink too short to feel; a second finger inside that blink leaves no trace.
// Powers that cannot be undone fire as the finger lifts, like pressing a button.
const TAP_ONLY = new Set(['spark', 'meteor', 'breed']);              // these fire only when a single finger lifts without having dragged
const HOLD_MS = 120;                                        // smite and plague can also be held down or dragged
const GRACE_MS = 70;
function dropPending() { if (pending) { clearTimeout(pending.timer); pending = null; } }
function useTool(cx, cy) {                                  // the finger at screen point (cx, cy) really does mean the tool
  const [wx, wy] = s2w(cx, cy);
  painting = { x: wx, y: wy };
  if (UNDOABLE.has(tool)) { undoStack.push({ w, f: S.snapshotFields(w) }); gesturePushed = true; committedAt = performance.now(); if (undoStack.length > 10) undoStack.shift(); lastUndoAt = Date.now(); renderStrip(); }
  if (tool === 'smite' || tool === 'plague') feedback(tool, wx, wy);
  if (tool === 'smite') fx.push({ x: wx, y: wy, r: 40, c: '255,244,190', t: 0, bolt: true });
  if (tool === 'breed') {
    const before = w.motes.length, m = dropDesign && S.spawnDesign(w, wx, wy, dropDesign, dropCount); painting = null;
    if (m) { for (const x of w.motes.slice(before)) S.toggleFav(w, x); if (w.challenge) w.challenge.guests = (w.challenge.guests || []).concat(m.ln); save(); }   // your own creations arrive immortal; they do not count toward a challenge
    if (!m) showHint('', S.inDish(wx, wy) ? 'No room there. Tap open ground.' : 'Tap inside the hill.');
    else { fx.push({ x: wx, y: wy, r: 40, c: '200,225,190', t: 0 }); showHint('', `${dropDesign.name || 'Your creature'}: ${dropCount} dropped in, immortal. Tap ${dropCount > 1 ? 'one' : 'it'} to watch or steer.`); sfx('spark'); buzz(15); }
  }
  if ((tool === 'spark' || tool === 'breed') && w.hill && S.inDish(wx, wy)) { const i = S.cidx(wx, wy); if (i >= 0 && w.st[i] === 5) S.paint(w, 'dig', wx, wy, 26, 1); }
  if (tool === 'spark') {
    const nm = S.spark(w, wx, wy); painting = null;
    if (!nm) showHint('', S.inDish(wx, wy) ? 'That is a wall. Tap open ground.' : 'Tap inside the hill.');
    else { const kind = (w.species.get(nm.sp) || {}).name || 'unknown'; fx.push({ x: wx, y: wy, r: 40, c: nm.apex ? '220,90,70' : '225,215,150', t: 0 }); showHint('', nm.apex ? `Killers. Three of ${tribe(kind)}, armed with ${armsLabel(nm)}.` : `A new crew: ${tribe(kind)}. Switch to Look and meet one.`); sfx('spark'); buzz(nm.apex ? [30, 30, 60] : 15); }
  }
  if (tool === 'meteor' && !S.inDish(wx, wy)) { painting = null; showHint('', 'Tap inside the hill.'); }
  else if (tool === 'meteor') { const dead = S.meteor(w, wx, wy, 135); painting = null; shake = 1; fx.push({ x: wx, y: wy, r: 135, c: '255,150,60', t: 0 }, { x: wx, y: wy, r: 135, c: '255,170,80', t: 0, rock: true }); showHint('', `Meteor. ${dead} lost. Something will grow back.`); sfx('boom'); buzz([60, 40, 60]); }
}
function commitPending() { if (!pending) return; const p = pending; dropPending(); useTool(p.x, p.y); }
cv.addEventListener('pointerdown', e => {
  if (director.on) { director.stop(); showHint('', 'The camera is yours again.'); }
  if (sheet.style.display === 'block') { closeSheet(); return; }
  try { cv.setPointerCapture(e.pointerId); } catch (_) { /* synthetic or already-released pointer */ }
  if (e.isPrimary) { ptrs.clear(); multi = false; pinch = null; }           // a fresh first finger: forget anything a lost touch left behind
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (ptrs.size >= 2) {
    multi = true; dropPending(); steerAt = null;
    if (gesturePushed) {                                       // a stroke that had only just begun was really the start of this gesture
      const age = performance.now() - committedAt;
      if (age < 400) { const sn = undoStack.pop(); if (sn && sn.w === w && age >= GRACE_MS) S.restoreFields(w, sn.f); renderStrip(); updUndo(); }
    }
    gesturePushed = false;
    const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: cam.z, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, cx: cam.x, cy: cam.y }; painting = null; downAt = null; panning = null; return;
  }
  if (w.steer) { steerAt = { x: e.clientX, y: e.clientY, id: e.pointerId }; downAt = null; panning = null; return; }
  downAt = { x: e.clientX, y: e.clientY, moved: false }; camGoal = null;
  if (e.button === 1 || e.button === 2 || tool === 'look') { panning = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y }; return; }
  dropPending();
  if (UNDOABLE.has(tool)) { useTool(e.clientX, e.clientY); return; }
  pending = { x: e.clientX, y: e.clientY, at: performance.now(), timer: TAP_ONLY.has(tool) ? 0 : setTimeout(commitPending, HOLD_MS) };
});
cv.addEventListener('pointermove', e => {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (steerAt && steerAt.id === e.pointerId) { steerAt.x = e.clientX; steerAt.y = e.clientY; return; }
  if (pinch && ptrs.size >= 2) {
    const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
    cam.z = Math.max(0.15, Math.min(w.hill ? 4.2 : 8, pinch.z * d / pinch.d));
    if (!follow) { cam.x = pinch.cx - ((a.x + b.x) / 2 - pinch.mx) / cam.z; cam.y = pinch.cy - ((a.y + b.y) / 2 - pinch.my) / cam.z; }
    return;
  }
  if (downAt && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 6) downAt.moved = true;
  if (pending && downAt && downAt.moved && !TAP_ONLY.has(tool) && performance.now() - pending.at > 40 && Math.hypot(e.clientX - pending.x, e.clientY - pending.y) > 10) commitPending();   // a real drag
  if (panning) { if (downAt && downAt.moved) { cam.x = panning.cx - (e.clientX - panning.x) / cam.z; cam.y = panning.cy - (e.clientY - panning.y) / cam.z; follow = false; } }
  else if (painting) { const [wx, wy] = s2w(e.clientX, e.clientY); painting.x = wx; painting.y = wy; }
});
function up(e) {
  ptrs.delete(e.pointerId);
  if (steerAt && steerAt.id === e.pointerId) steerAt = null;
  if (ptrs.size < 2) pinch = null;
  if (pending) {                                               // a deliberate single tap on a power (never after two fingers)
    if (e.type === 'pointerup' && !multi && !(TAP_ONLY.has(tool) && downAt && Math.hypot(e.clientX - pending.x, e.clientY - pending.y) > 18)) commitPending(); else dropPending();
  } else if (painting && !multi && e.type === 'pointerup' && UNDOABLE.has(tool) && performance.now() - committedAt < GRACE_MS) {
    S.paint(w, tool, painting.x, painting.y, BR(), 0.15); if (tool === 'erase' || tool === 'food') S.cleanFood(w);          // a quick tap still leaves one dab
  }
  if (multi && ptrs.size === 1) {                              // one finger left after a pinch: let it keep dragging the map, never the tool
    const [p] = [...ptrs.values()]; panning = { x: p.x, y: p.y, cx: cam.x, cy: cam.y }; downAt = { x: p.x, y: p.y, moved: false }; painting = null;
  } else if (multi && ptrs.size >= 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: cam.z, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, cx: cam.x, cy: cam.y }; }
  if (ptrs.size === 0) {
    if (!multi && downAt && !downAt.moved && tool === 'look' && e.type === 'pointerup') { const [wx, wy] = s2w(e.clientX, e.clientY); pick(wx, wy); }
    painting = null; panning = null; downAt = null; gesturePushed = false; multi = false;
  }
}
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => { e.preventDefault(); const [bx, by] = s2w(e.clientX, e.clientY); cam.z = Math.max(0.15, Math.min(w.hill ? 4.2 : 8, cam.z * Math.exp(-e.deltaY * 0.0015))); const [ax, ay] = s2w(e.clientX, e.clientY); cam.x += bx - ax; cam.y += by - ay; }, { passive: false });

function pick(wx, wy) {
  let best = null, bd = Math.pow(Math.max(26, 44 / cam.z), 2);
  for (const m of w.motes) { const d = (m.x - wx) ** 2 + (m.y - wy) ** 2; if (d < bd) { bd = d; best = m; } }
  if (!best && follow && selected()) return;                 // while following, tapping empty water keeps following
  selId = best ? best.id : 0; follow = false; inspHidden = false; renderInsp(true); updChip();
  if (best) camGoal = { x: best.x, y: best.y + (H * 0.2) / cam.z };
}
// Follow mode: the info panel can be hidden while the camera keeps tracking; a small chip stays on screen.
let inspHidden = false;
const fchip = document.createElement('div');
fchip.style.cssText = 'position:fixed;top:calc(max(8px,env(safe-area-inset-top)) + 96px);left:50%;transform:translateX(-50%);background:#101722f2;border:1px solid #58c08a;border-radius:20px;padding:0 6px 0 16px;display:none;z-index:5;white-space:nowrap;font-size:15px';
document.body.appendChild(fchip);
fchip.onclick = e => { if (e.target.dataset.x) { follow = false; inspHidden = false; renderInsp(true); } else { inspHidden = false; renderInsp(true); } updChip(); };
function updChip() { if (w && w.steer) { fchip.style.display = 'none'; return; }
  const m = selected();
  const show = follow && inspHidden && m && menu.style.display !== 'flex';
  fchip.style.display = show ? 'block' : 'none';
  if (show) fchip.innerHTML = `Following <b>${esc(m.name)}</b><span data-i="1" style="display:inline-block;padding:10px 12px;margin-left:4px;text-decoration:underline">info</span><span data-x="1" style="display:inline-block;padding:10px 12px;font-weight:700">✕ Stop</span>`;
}
// ---------- taking control of a favourite: a thumb stick on the left, a bite button on the right ----------
let pad = null, steerAt = null, stick = { id: null, x: 0, y: 0 };
const STICK_R = 68;                                          // how far the knob travels, in pixels
function buildPad() {
  pad = document.createElement('div');
  pad.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:6;user-select:none;-webkit-user-select:none';
  const base = 'position:absolute;pointer-events:auto;touch-action:none;';
  pad.innerHTML =
    // touch anywhere on the left side and the stick comes to your thumb
    '<div id="pZone" style="' + base + 'left:0;width:52%;top:190px;bottom:0"></div>' +
    '<div id="pBar" style="' + base + 'left:10px;right:10px;top:calc(96px + env(safe-area-inset-top));max-width:520px;margin:0 auto;display:flex;gap:10px;align-items:center;background:#0f1722e6;border:1px solid #33455c;border-radius:16px;padding:8px 8px 8px 14px">' +
      '<div style="flex:1;min-width:0"><div id="pName" style="font-size:15px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis"></div>' +
      '<div style="height:9px;background:#1b2736;border-radius:5px;overflow:hidden;margin-top:5px"><i id="pEnergy" style="display:block;height:100%;width:50%;background:#7fa860"></i></div>' +
      '<div id="pDoing" style="font-size:12px;color:#8ea0b6;margin-top:3px"></div></div>' +
      '<button id="pDone" style="min-width:88px;min-height:52px;font-size:15px">Release</button></div>' +
    '<div id="pStick" style="' + base + 'left:calc(14px + env(safe-area-inset-left));bottom:calc(24px + env(safe-area-inset-bottom));width:190px;height:190px;border-radius:50%;background:radial-gradient(circle,#1a2534cc 0,#0f1722b0 70%);border:2px solid #4a5f78">' +
      '<div style="position:absolute;inset:0;color:#8ea0b6aa;font-size:15px;pointer-events:none"><span style="position:absolute;left:87px;top:6px">▲</span><span style="position:absolute;left:87px;bottom:6px">▼</span><span style="position:absolute;left:9px;top:83px">◀</span><span style="position:absolute;right:9px;top:83px">▶</span></div>' +
      '<div id="pKnob" style="position:absolute;left:54px;top:54px;width:78px;height:78px;border-radius:50%;background:#cfd8e3;border:3px solid #7d8fa6;box-shadow:0 4px 14px #0009;pointer-events:none"></div></div>' +
    '<button id="pBite" style="' + base + 'right:calc(24px + env(safe-area-inset-right));bottom:calc(52px + env(safe-area-inset-bottom));width:104px;height:104px;border-radius:50%;font-size:34px;line-height:1;background:#4a2320e6;border:3px solid #a8574c">🦷<div style="font-size:14px;margin-top:4px">Bite</div></button>';
  // a small tools button above Bite; its choices fly out only when asked for
  const round = 'width:58px;height:58px;border-radius:50%;padding:0;font-size:23px;line-height:1;background:#16202ee8;border:2px solid #4a5f78;';
  const choice = (k, icon, label) => '<button data-act="' + k + '" style="' + round + 'pointer-events:auto;width:62px;height:62px">' + icon + '<div style="font-size:11px;margin-top:3px">' + label + '</div></button>';
  const head = t => '<div style="grid-column:1/-1;color:#cfd8e3;font-size:12px;text-align:center;text-shadow:0 1px 3px #000">' + t + '</div>';
  pad.insertAdjacentHTML('beforeend',
    '<button id="pDash" aria-label="Dash" style="' + base + round + 'width:76px;height:76px;font-size:27px;right:calc(38px + env(safe-area-inset-right));bottom:calc(168px + env(safe-area-inset-bottom))">⚡<div style="font-size:12px;margin-top:3px">Dash</div></button>' +
    '<button id="pTools" aria-label="Build and smell" style="' + base + round + 'width:68px;height:68px;right:calc(42px + env(safe-area-inset-right));bottom:calc(256px + env(safe-area-inset-bottom))">🧱<div style="font-size:11px;margin-top:3px">Build</div></button>' +
    '<div id="pFly" style="position:absolute;display:none;grid-template-columns:repeat(4,62px);gap:8px;background:#0f1722ee;border:1px solid #33455c;border-radius:18px;padding:10px;pointer-events:auto;right:calc(14px + env(safe-area-inset-right));bottom:calc(336px + env(safe-area-inset-bottom))">' +
    head('Build right in front') + choice('b1', '🧱', 'Wall') + choice('b2', '🌱', 'Farm') + choice('b3', '🪺', 'Nest') + choice('b4', '🏺', 'Store') +
    head('Leave a smell') + choice('s0', '🔴', 'Red') + choice('s1', '🟢', 'Green') + choice('s2', '🔵', 'Blue') + '</div>');
  document.body.appendChild(pad);
  const tools = pad.querySelector('#pTools'), fly = pad.querySelector('#pFly');
  tools.addEventListener('pointerdown', e => { e.preventDefault(); showFly(fly.style.display === 'none'); });
  fly.addEventListener('pointerdown', e => {
    const b = e.target.closest('[data-act]'); if (!b || !w.steer) return; e.preventDefault();
    const k = b.dataset.act;
    if (k[0] === 's') { const n = +k[1]; w.steer.smell = w.steer.smell === n ? -1 : n; showHint('', w.steer.smell === n ? 'Releasing the ' + ['red', 'green', 'blue'][n] + ' smell. Tap it again to stop.' : 'Smell off.'); }
    else { w.steer.build = +k[1]; w.steer.did = ''; asked = performance.now(); }
    showFly(false); paintTools();
  });
  const q = id => pad.querySelector('#' + id), st = q('pStick'), knob = q('pKnob'), bite = q('pBite');
  const move = e => {
    const r = st.getBoundingClientRect(); let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy); if (d > STICK_R) { dx *= STICK_R / d; dy *= STICK_R / d; }
    stick.x = dx / STICK_R; stick.y = dy / STICK_R; knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
  };
  const drop = e => { if (e.pointerId !== stick.id) return; stick.id = null; stick.x = stick.y = 0; knob.style.transform = ''; };
  const zone = q('pZone'), home = () => { st.style.left = ''; st.style.top = ''; st.style.bottom = 'calc(24px + env(safe-area-inset-bottom))'; };
  const grab = e => {
    e.preventDefault(); stick.id = e.pointerId; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {}
    if (e.currentTarget === zone) { st.style.left = Math.max(4, e.clientX - 95) + 'px'; st.style.top = Math.max(150, Math.min(innerHeight - 196, e.clientY - 95)) + 'px'; st.style.bottom = 'auto'; }
    move(e);
  };
  for (const el of [st, zone]) {
    el.addEventListener('pointerdown', grab);
    el.addEventListener('pointermove', e => { if (e.pointerId === stick.id) move(e); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, e => { drop(e); if (stick.id === null) home(); });
  }
  q('pDash').addEventListener('pointerdown', e => { e.preventDefault(); dash(); });
  const press = v => e => { e.preventDefault(); if (v) { try { bite.setPointerCapture(e.pointerId); } catch (_) {} if (sndOn) buzz(12); } if (w.steer) w.steer.bite = v; bite.style.background = v ? '#a8453a' : '#4a2320e6'; bite.style.transform = v ? 'scale(0.93)' : ''; };
  bite.addEventListener('pointerdown', press(true)); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) bite.addEventListener(t, press(false));
  pad.addEventListener('contextmenu', e => e.preventDefault());
  q('pDone').addEventListener('click', () => stopSteer());
}
let asked = 0, dashAt = -9e9, crumbAt = 0;
const DASH_WAIT = 1800;                       // milliseconds between dashes
function dash() {
  const m = w.steer && w.motes.find(x => x.id === w.steer.id); if (!m || performance.now() - dashAt < DASH_WAIT) return;
  if (m.e < m.cap * 0.12) { showHint('', 'Too hungry to dash. Eat something first.'); return; }
  dashAt = performance.now(); m.e -= m.cap * 0.04; w.steer.dash = w.t + 0.55; if (sndOn) buzz(18);
  fx.push({ x: m.x, y: m.y, r: m.r * 3, c: '240,230,170', t: 0 });
}
// the keyboard drives too: WASD or arrows to move, Space to bite, Shift to dash, B to build, Esc to let go
const keys = new Set();
const KEYDIR = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
addEventListener('keydown', e => {
  if (!w || !w.steer || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  if (KEYDIR[e.code]) keys.add(e.code);
  else if (e.code === 'Space') w.steer.bite = true;
  else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') dash();
  else if (e.code === 'KeyB') showFly(pad.querySelector('#pFly').style.display === 'none');
  else if (e.code === 'Escape') stopSteer();
  else return;
  e.preventDefault(); e.stopImmediatePropagation();
}, true);
addEventListener('keyup', e => { keys.delete(e.code); if (e.code === 'Space' && w && w.steer) w.steer.bite = false; });
addEventListener('blur', () => keys.clear());
function showFly(open) { if (!pad) return; pad.querySelector('#pFly').style.display = open ? 'grid' : 'none'; pad.querySelector('#pTools').textContent = open ? '✕' : '🛠️'; if (open) paintTools(); else paintTools(); }
function paintTools() {
  if (!pad) return;
  const sm = w.steer ? w.steer.smell : -1;
  for (const b of pad.querySelectorAll('[data-act]')) b.style.borderColor = b.dataset.act === 's' + sm ? '#e8e2c8' : '#4a5f78';
  pad.querySelector('#pTools').style.borderColor = sm >= 0 ? ['#d06a5c', '#6fae6a', '#6a8fd0'][sm] : '#4a5f78';
}
function startSteer(m) {
  if (!m.fav) return;
  if (sheetFor) closeSheet(); tool = 'look'; renderStrip();
  w.steer = { id: m.id, x: m.x, y: m.y, on: false, bite: false, build: 0, dig: false, smell: -1, did: '' };
  asked = 0;
  selId = m.id; follow = true; inspHidden = true; camGoal = null; insp.style.display = 'none'; cam.z = Math.max(cam.z, 2.4); paused = false; $('bPause').textContent = '⏸'; renderInsp(true); updChip();
  if (!pad) buildPad();
  stick = { id: null, x: 0, y: 0 }; pad.querySelector('#pKnob').style.transform = '';
  pad.querySelector('#pName').textContent = m.name;
  showFly(false); pad.style.display = 'block'; dock.style.display = 'none';                 // the tool bar steps aside so your thumbs have room
}
function stopSteer() { const was = w && w.steer; if (w) w.steer = null; keys.clear(); steerAt = null; stick.id = null; stick.x = stick.y = 0; if (pad) pad.style.display = 'none'; dock.style.display = ''; if (was) updChip(); }
// every frame: turn the stick (or a finger held on the dish) into a spot for the creature to swim toward
let padT = 0;
function steerTick() {
  if (!w.steer) { if (pad && pad.style.display !== 'none') stopSteer(); return; }
  const m = w.motes.find(x => x.id === w.steer.id);
  if (!m || !m.fav) { stopSteer(); return; }
  selId = m.id; follow = true;
  let ax = stick.x, ay = stick.y;
  if (keys.size) { ax = 0; ay = 0; for (const k of keys) { ax += KEYDIR[k][0]; ay += KEYDIR[k][1]; } }
  const push = Math.min(1, Math.hypot(ax, ay));
  if (push > 0.12) { const L = Math.hypot(ax, ay), far = 5 + push * 30; w.steer.x = m.x + ax / L * far; w.steer.y = m.y + ay / L * far; w.steer.on = true; w.steer.stick = true; }
  else if (steerAt) { const [x, y] = s2w(steerAt.x, steerAt.y); w.steer.x = x; w.steer.y = y; w.steer.on = true; w.steer.stick = false; }
  else w.steer.on = false;
  const digging = w.t - (w.steer.digging ?? -9) < 0.15;
  if (digging && performance.now() - crumbAt > 110) { crumbAt = performance.now(); fx.push({ x: m.x + Math.cos(m.h) * (m.r + 5) + (Math.random() - 0.5) * 8, y: m.y + Math.sin(m.h) * (m.r + 5) + (Math.random() - 0.5) * 8, r: 9, c: '170,125,80', t: 0.15 }); if (sndOn) buzz(5); }
  if (pad) pad.querySelector('#pDash').style.opacity = performance.now() - dashAt < DASH_WAIT ? 0.4 : 1;
  if (w.steer.did) {
    const d = w.steer.did; w.steer.did = '';
    if (d === 'cracked') { showHint('', 'It cracked. Hit it again.'); sfx('kill'); buzz(20); }
    else if (d === 'broke') { showHint('', 'Straight through the wall.'); sfx('boom'); buzz([30, 40, 60]); }
    else if (d === 'forever') { showHint('', 'That one is a forever wall. It will not budge.'); buzz(10); }
    else { asked = 0; showHint('', d === 'dug' ? 'Dug out.' : 'Built a ' + d + '.'); sfx('spark'); }
  }
  else if (asked && performance.now() - asked > 3800) { asked = 0; w.steer.build = 0; showHint('', 'Could not build: the spot is taken, or it is too hungry.'); }
  if (pad && performance.now() - padT > 200) {
    padT = performance.now(); const f = Math.max(0, Math.min(1, m.e / m.cap)), bar = pad.querySelector('#pEnergy');
    bar.style.width = (f * 100).toFixed(0) + '%'; bar.style.background = f < 0.25 ? '#c0573f' : f < 0.55 ? '#c49a48' : '#7fa860';
    const t = w.t - m.actT; pad.querySelector('#pDoing').textContent = t < 1 && m.actK === 3 ? 'Got one!' : t < 1 && m.actK === 2 ? 'Biting' : t < 1 && m.actK === 1 ? 'Eating' : digging ? 'Digging' : w.steer.on ? (m.wet ? 'Swimming' : 'On the move') : matchMedia('(pointer: fine)').matches ? 'Hold the mouse where to go, or WASD. Space bites, Shift dashes' : 'Waiting for you';
  }
}
function startFollow(m) { selId = m.id; follow = true; inspHidden = true; cam.z = Math.max(cam.z, 2.2); renderInsp(true); updChip(); }
const selected = () => { if (!selId) return null; const m = w.motes.find(m => m.id === selId); return m || null; };

// ---------- inspector ----------
const insp = $('insp');
insp.innerHTML = '<div id="ibody"></div><canvas id="brain"></canvas>';
const ib = $('ibody'), bc = $('brain'), bctx = bc.getContext('2d');
let lastInsp = 0, showBrain = false, showMore = false, inspDown = false, showWire = false;
insp.addEventListener('pointerdown', () => { inspDown = true; });
addEventListener('pointerup', () => setTimeout(() => { inspDown = false; }, 80));
addEventListener('pointercancel', () => { inspDown = false; });
const dietLabel = d => d < 0.2 ? 'Leaf Runner' : d < 0.45 ? 'Part-Time Muscle' : d < 0.7 ? 'Hustler' : 'Enforcer';
function bar(label, v, max = 1) { return `<span>${label}</span><i><b style="width:${Math.max(0, Math.min(100, v / max * 100))}%"></b></i>`; }
function renderInsp(force) {
  if (!force && inspDown) return;
  if (sheet.style.display === 'block') { insp.style.display = 'none'; return; }
  const m = selected();
  if (!selId) { insp.style.display = 'none'; return; }
  if (inspHidden && m) { insp.style.display = 'none'; return; }
  if (!m) { inspHidden = false; // died
    if (force || insp.dataset.dead !== String(selId)) { insp.dataset.dead = String(selId); ib.innerHTML = `<h3>That one has died.</h3><button data-a="close" style="width:100%">✕ Close</button>`; bc.style.display = 'none'; }
    insp.style.display = 'block'; return;
  }
  insp.dataset.dead = ''; bc.style.display = showBrain && showMore && showWire ? 'block' : 'none'; insp.style.display = 'block';
  const sp = w.species.get(m.sp), b = m.g.b;
  const kinds = [];
  if (m.sick > 0) kinds.push('sick'); if (m.imm > 0) kinds.push('immune');
  const cap = captionFor(m);
  const more = showMore ? `${m.anc.length ? `<div class="dim" style="margin-top:6px">Ancestors: ${m.anc.map(esc).join(' ← ')}</div>` : ''}
  ${socialText(m)}
  ${['sting', 'camo', 'jet'].filter(k => m[k]).map(k => `<div class="dim" style="margin-top:4px"><b>${S.PARTS[k][0]}.</b> ${esc(S.PARTS[k][1])}</div>`).join('')}
  <div class="bars">${bar('size', b[S.B.SIZE])}${bar('speed', b[S.B.SPEED])}${bar('senses', b[S.B.SENSE])}${bar('diet', b[S.B.DIET])}${bar('armor', b[S.B.ARMOR])}${bar('sunlight', b[S.B.PHOTO])}${bar('segments', m.segs - 2, 7)}${bar('length', b[S.B.LEN])}${bar('curl', Math.abs(m.curl))}${bar('wiggle', b[S.B.WAMP])}${bar('limbs', m.limbs, 4)}${bar('arms', m.arms, 2)}</div>
  ${m.arms ? `<div class="dim" style="margin-top:4px">${esc(S.TOOL_INFO[m.tool])}</div>` : ''}
  <div class="dim">Generation ${m.gen} · ${m.kills} kills. Brain: ${m.net.nc} connections, ${m.net.nh} hidden neurons. </div>
  <div class="btns" style="grid-template-columns:1fr 1fr"><button data-a="rename">Rename</button><button data-a="brain" class="${showBrain ? 'on' : ''}">Show brain</button></div>${showBrain ? mindHTML(m) : ''}` : '';
  ib.innerHTML = `<div style="display:flex;align-items:center;gap:8px"><h3 style="flex:1;margin:0"><span class="dot" style="background:${pal(m.hue, 4)}"></span>${esc(m.name)} ${m.fav ? '★' : ''}</h3><button data-a="close" style="width:50px;padding:0;font-size:20px" aria-label="Close">${follow ? '▾' : '✕'}</button></div>
  <div class="btns"><button data-a="follow" class="${follow ? 'on' : ''}">Follow</button><button data-a="fav">${m.fav ? '★ Immortal' : '☆ Star'}</button><button data-a="feed">Feed</button><button data-a="clone">Clone</button></div>${m.fav ? '<button data-a="steer" style="width:100%;margin-top:8px;min-height:50px">Take control</button><button data-a="journal" style="width:100%;margin-top:8px;min-height:46px">Read the journal</button>' : ''}
  <div class="dim" style="margin-top:8px">${sp ? esc(sp.name) : '?'} · ${isMonarch(w, m) ? 'Monarch of ' + w.realms.sides.find(s => s && s.king === m.id).name + ' · ' : ''}${roleOf(m)}${m.temper && NICK[m.temper] !== roleOf(m) ? ' · ' + (NICK[m.temper] || m.temper) : ''}${m.home ? ' · has a home' : ''} · ${m.arms && (m.tool === 4 || m.tool === 5) ? 'Digger · ' : ''}${m.arms ? armsLabel(m) + ' · ' : ''}${['sting', 'camo', 'jet'].filter(k => m[k]).map(k => S.PARTS[k][0].toLowerCase() + ' · ').join('')}${kinds.length ? '<b style="color:#9f4">' + kinds.join(', ') + '</b> · ' : ''}${m.fav ? `age ${Math.round(m.age)}s · <b style="color:#d9c36a">★ immortal, never grows old</b>` : `age ${Math.round(m.age)} of ${Math.round(m.life)}s`} · ${m.kids} ${m.kids === 1 ? 'kid' : 'kids'}</div>
  ${houseLine(w, m, esc)}
  <div style="margin-top:8px;line-height:1.5"><b>Doing:</b> ${esc(cap[0])}<br><b>Feeling:</b> ${esc(cap[1])}</div>
  <div class="bars" style="margin-top:6px">${bar('energy', m.e, m.cap)}</div>
  <button data-a="more" style="width:100%;margin-top:8px;min-height:44px">${showMore ? '▴ Fewer details' : '▾ More details'}</button>${more}`;
}
function armsLabel(m) { const two = m.arms === 2; return (two ? 'two pairs of ' : '') + S.TOOLS[m.tool] + (two ? 's' : '') + (m.tool <= 2 ? (two ? ' (weapons)' : ' (weapon)') : (two ? ' (gathering tools)' : ' (gathering tool)')); }
function socialText(m) {
  const fam = [], fr = [], gr = [];
  for (const o of w.motes) { if (o === m) continue; const r = S.relOf(m, o); if (r > 0) fam.push(`${esc(o.name)} (${r === 1 ? (o.id === m.pa || o.id === m.pb ? 'parent' : 'child') : 'sibling'})`); }
  for (const [id, s] of m.fr) { const o = w.byId.get(id); if (!o) continue; (s < 0 ? gr : fr).push(`${esc(o.name)}${s < 0 ? '' : ' ' + Math.round(s * 100) + '%'}`); }
  const parts = [];
  if (fam.length) parts.push('Family nearby/alive: ' + fam.slice(0, 6).join(', '));
  if (fr.length) parts.push('Friends: ' + fr.join(', '));
  if (gr.length) parts.push('Grudges: ' + gr.join(', '));
  if (m.mem[2] > 0.05) parts.push('Remembers food (' + Math.round(m.mem[2] * 15) + 's left)');
  if (m.mem[5] > 0.05) parts.push('Remembers who hurt it');
  if (m.pod) { const o = w.byId.get(m.pod); if (o) parts.push('In a pod with ' + esc(o.name)); }
  return parts.length ? `<div class="dim">${parts.join(' · ')}</div>` : '';
}
function topOut(m) { const o = m.o, names = S.OUT_NAMES, arr = []; for (let k = 2; k < S.NO; k++) if (Math.abs(o[k]) > 0.35 && !(k === 11 || k === 12 && false)) arr.push(names[k] + (o[k] < 0 ? '−' : '')); if (o[0] > 0.5) arr.unshift('moving'); return arr.join(', ') || 'quiet'; }
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
insp.addEventListener('click', e => {
  const a = e.target.dataset && e.target.dataset.a; if (!a) return;
  const m = selected();
  if (a === 'close') { if (follow && m) { inspHidden = true; insp.style.display = 'none'; updChip(); } else { selId = 0; follow = false; insp.style.display = 'none'; } }
  else if (m) {
    if (a === 'brain') { showBrain = !showBrain; renderInsp(true); return; }
    if (a === 'steer') { startSteer(m); return; }
    if (a === 'journal') { jid = m.id; jfilter = 'all'; jall = false; menuTab = 'journal'; mbody.scrollTop = 0; openMenu(); paused = true; return; }
    if (a === 'wire') { showWire = !showWire; renderInsp(true); return; }
    if (a === 'more') { showMore = !showMore; renderInsp(true); return; }
    if (a === 'follow') { if (!follow) { startFollow(m); return; } follow = false; }
    if (a === 'fav') { S.toggleFav(w, m); showHint('', m.fav ? `${m.name} is immortal now. Nothing touches them until you lift the star.` : `${m.name} is mortal again. The journal goes when they do.`); }
    if (a === 'feed') S.feedMote(m);
    if (a === 'clone') { const c = S.cloneMote(w, m); selId = c.id; }
    if (a === 'rename') askText('Name', m.name).then(n => { if (n) { m.name = n.slice(0, 28); const f = w.favs.find(f => f.id === m.id); if (f) f.name = m.name; renderInsp(true); } });
    renderInsp(true);
  }
});
function mindHTML(m) {
  const v = S.brainView(m), act = v.act, N = S.IN_NAMES, O = S.OUT_NAMES;
  const bar = (label, a, col) => `<div class="mrow"><span class="ml">${esc(label)}</span><span class="mb"><i style="width:${Math.min(100, Math.abs(a) * 100).toFixed(0)}%;background:${col}"></i></span><span class="mv">${a.toFixed(1)}</span></div>`;
  const ins = v.nodes.filter(n => n.kind === 'in').map(n => ({ n, a: act[n.slot] })).filter(x => Math.abs(x.a) > 0.08 && x.n.label !== 'bias' && (x.a > 0 || hasSign(IN_LABEL, x.n.label))).sort((x, y) => Math.abs(y.a) - Math.abs(x.a)).slice(0, 9);
  const outs = v.nodes.filter(n => n.kind === 'out').map(n => ({ n, o: n.id - 500, a: m.o[n.id - 500] })).filter(x => Math.abs(x.a) > 0.12 && (x.a > 0 || hasSign(OUT_LABEL, O[x.o]))).sort((x, y) => Math.abs(y.a) - Math.abs(x.a)).slice(0, 6);
  const why = outs.slice(0, 3).map(x => {
    const cs = v.edges.filter(e => e.b.id === x.n.id && e.a.kind === 'in' && e.a.label !== 'bias').map(e => ({ l: senseText(e.a.label, act[e.a.slot]), c: e.w * act[e.a.slot] })).filter(c => Math.abs(c.c) > 0.15).sort((p, q) => Math.abs(q.c) - Math.abs(p.c)).slice(0, 2);
    return cs.length ? `<div class="dim" style="margin:2px 0">${esc(actionText(O[x.o], x.a))} because: ${cs.map(c => esc(c.l) + ' (' + (c.c > 0 ? 'pushes' : 'holds back') + ')').join(', ')}</div>` : '';
  }).join('');
  const hid = v.nodes.filter(n => n.kind === 'hid').length;
  return `<div style="margin-top:10px"><b>What it senses right now</b>${ins.length ? ins.map(x => bar(senseText(x.n.label, x.a), x.a, '#5c9bff')).join('') : '<div class="dim">Nothing stands out.</div>'}
  <div style="margin-top:8px"><b>What it decides</b>${outs.length ? outs.map(x => bar(actionText(O[x.o], x.a), x.a, x.a > 0 ? '#5cc88a' : '#e56b6b')).join('') : '<div class="dim">Idle.</div>'}</div>
  ${why ? '<div style="margin-top:6px">' + why + '</div>' : ''}
  <div class="dim" style="margin-top:6px">${v.nodes.filter(n => n.kind === 'in').length} senses wired in, ${hid} thinking neurons in between. Bars show how strongly each is firing.</div>
  <button data-a="wire" class="${showWire ? 'on' : ''}" style="width:100%;margin-top:6px">${showWire ? 'Hide' : 'Show'} wiring map</button></div>`;
}
function drawBrain() {
  const m = selected(); if (!m || insp.style.display === 'none' || !showBrain || !showMore || !showWire) return;
  const cw = bc.clientWidth, ch = bc.clientHeight;
  if (bc.width !== cw * dpr) { bc.width = cw * dpr; bc.height = ch * dpr; }
  bctx.setTransform(dpr, 0, 0, dpr, 0, 0); bctx.clearRect(0, 0, cw, ch);
  const v = S.brainView(m), cols = { in: [], hid: [], out: [] };
  for (const n of v.nodes) cols[n.kind].push(n);
  const pos = new Map();
  const place = (arr, x) => arr.forEach((n, i) => pos.set(n, [x, 10 + (ch - 20) * (arr.length === 1 ? 0.5 : i / (arr.length - 1))]));
  place(cols.in, 120); place(cols.hid, cw / 2 + 10); place(cols.out, cw - 100);
  for (const e of v.edges) {
    const a = pos.get(e.a), b = pos.get(e.b); if (!a || !b) continue;
    const act = Math.abs(v.act[e.a.slot]);
    bctx.strokeStyle = e.w > 0 ? `rgba(90,200,140,${0.15 + 0.6 * act})` : `rgba(230,100,100,${0.15 + 0.6 * act})`;
    bctx.lineWidth = Math.min(3, 0.4 + Math.abs(e.w) * 0.5);
    bctx.beginPath(); bctx.moveTo(a[0], a[1]); bctx.lineTo(b[0], b[1]); bctx.stroke();
  }
  bctx.font = '11px system-ui'; bctx.textBaseline = 'middle';
  for (const n of v.nodes) {
    const p = pos.get(n), a = v.act[n.slot], l = Math.round(60 + 40 * Math.abs(a));
    bctx.fillStyle = n.kind === 'in' ? `hsl(210,60%,${l}%)` : n.kind === 'out' ? `hsl(40,80%,${l}%)` : `hsl(280,60%,${l}%)`;
    bctx.beginPath(); bctx.arc(p[0], p[1], 3.5, 0, 7); bctx.fill();
    bctx.fillStyle = '#9fb0c4';
    if (n.kind === 'in') { if (Math.abs(a) > 0.15) { bctx.textAlign = 'right'; bctx.fillText(senseText(n.label, a), p[0] - 6, p[1]); } }
    else if (n.kind === 'out') { bctx.textAlign = 'left'; bctx.fillText(actionText(n.label, a), p[0] + 6, p[1]); }
  }
}

// ---------- menu ----------
const menu = $('menu'), mbody = $('mbody');
const PAGES = [
  ['worlds', 'Worlds', 'The Lagoon, The Big City and more'],
  ['workshop', 'Workshop', 'Build a creature of your own'],
  ['species', 'The creatures', 'Who is winning, and who is gone'],
  ['houses', 'Families', 'Big towns, jobs and feuds'],
  ['diary', 'The story', 'Firsts, feuds and farewells'],
  ['journals', 'Immortal journals', 'Your favorites, in full'],
  ['guide', 'How it works', 'The rules of the hill'],
  ['tour', 'Show me around', 'Thirty seconds, tops'],
  ['about', 'About', 'Version ' + VERSION + ' and credits'],
  ['dish', 'Hill and saving', 'Shape, sound and backups'],
  ['install', 'Put it on your phone', 'Make it a real app'],
];
const HOME = [['Play', ['worlds', 'workshop']], ['Watch', ['species', 'houses', 'diary', 'journals']], ['Learn', ['guide', 'tour', 'about']], ['This device', ['dish', 'install']]];
const GROUPPAGES = { life: ['species', 'tree', 'stats'], story: ['diary', 'stars'] };
const SUBNAMES = { species: 'Crews', tree: 'Family tree', stats: 'Stats', diary: 'Diary', stars: 'Starred' };
// ---------- one immortal's journal ----------
let jid = 0, jfilter = 'all', jall = false;
function renderJournal() {
  const j = w.journals && w.journals[jid];
  if (!j) { mbody.innerHTML = '<div class="dim">That journal is gone.</div>'; mbody.onclick = null; return; }
  const m = w.motes.find(m => m.id === j.id), s = j.stats, cheats = Object.values(s.cheats).reduce((a, b) => a + b, 0);
  const cell = (n, label) => `<div class="jstat"><b>${n}</b><span>${label}</span></div>`;
  const built = Object.entries(s.built).map(([k, v]) => `${v} ${v > 1 ? (k === 'granary' ? 'granaries' : k + 's') : k}`).join(', ');
  const how = Object.entries(s.cheats).map(([k, v]) => `${k === 'starved' ? 'starving' : k === 'smitten' ? 'your Smite' : k} ×${v}`).join(', ');
  const friends = [], foes = []; if (m) for (const [id, v] of m.fr) { const o = w.byId.get(id) || w.motes.find(x => x.id === id); if (o) (v > 0.35 ? friends : v < -0.35 ? foes : []).push(o.name); }
  const rows = j.entries.filter(e => jfilter === 'all' || e[1] === jfilter || (jfilter === 'deed' && e[1] === 'life')).slice().reverse(), shown = jall ? rows : rows.slice(0, 150);
  let day = '', body = '';
  for (const [t, kind, text] of shown) { const d = jStamp(t); if (d !== day) { day = d; body += `<div class="jday">${d}</div>`; } body += `<div class="jline k-j${kind}">${esc(text)}</div>`; }
  mbody.innerHTML = `<h3 style="margin:0 0 2px"><span class="dot" style="background:${pal(j.hue, 4)}"></span>${esc(j.name)} ${j.mortal ? '' : '<span style="color:#d9c36a">★</span>'}</h3>
  <div class="dim">${j.mortal ? 'Mortal now.' : 'Immortal'} since ${jStamp(j.since)}${m ? ` · now aged ${Math.round(m.age)}s · energy ${Math.round(m.e / m.cap * 100)}% · ${esc(captionFor(m)[0])}` : ' · no longer in the hill'}</div>
  <div class="jstats">${cell(s.plants + s.meat, 'meals')}${cell(s.children, 'children')}${cell(j.grand, 'grandchildren')}${cell(cheats, 'deaths cheated')}${cell(s.kills, 'caught')}${cell(s.attacked, 'times attacked')}${cell(s.friends, 'friends made')}${cell(s.lost, 'loved ones lost')}${cell(Math.round(s.dist / Math.max(4, (m ? m.r : 5) * 2)), 'body-lengths travelled')}</div>
  <div class="dim">Ate ${s.plants} plants and ${s.meat} meat. Fed others ${s.gifts} times, stole ${s.stolen} times, sick ${s.sick} times, stung ${s.stung} times.${built ? ' Built ' + built + '.' : ''}${how ? ' Cheated: ' + esc(how) + '.' : ''}${m ? ' Friends now: ' + (friends.length ? esc(friends.join(', ')) : 'none') + '.' + (foes.length ? ' Grudges: ' + esc(foes.join(', ')) + '.' : '') : ''}</div>
  <details style="margin:8px 0"><summary>Who they were when starred</summary>${j.portrait.map(l => `<div class="jline">${esc(l)}</div>`).join('')}</details>
  <div style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0">${m ? '<button data-jb="find">Find on the hill</button>' : ''}<button data-jb="copy">Copy journal</button><button data-jb="save">Save as a file</button><button data-jb="list">All journals</button></div>
  <div style="display:flex;gap:6px;flex-wrap:wrap;margin:8px 0">${JKINDS.map(([k, l]) => `<button data-jf="${k}" class="${jfilter === k ? 'on' : ''}">${l}</button>`).join('')}</div>
  ${body || '<div class="dim">Nothing of this kind yet. Let the hill run.</div>'}${rows.length > shown.length ? `<button data-jb="all" style="width:100%;margin-top:10px">Show all ${rows.length} entries</button>` : ''}`;
  mbody.onclick = async e => {
    const f = e.target.closest('[data-jf]'); if (f) { jfilter = f.dataset.jf; jall = false; renderJournal(); return; }
    const b = e.target.closest('[data-jb]'); if (!b) return;
    const k = b.dataset.jb;
    if (k === 'find' && m) { menu.style.display = 'none'; paused = false; $('bPause').textContent = '⏸'; startFollow(m); }
    else if (k === 'list') { menuTab = 'journals'; mbody.scrollTop = 0; renderMenu(); }
    else if (k === 'all') { jall = true; renderJournal(); }
    else if (k === 'copy') { try { await navigator.clipboard.writeText(jText(j)); b.textContent = 'Copied'; } catch (_) { b.textContent = 'Copy did not work: use Save'; } }
    else if (k === 'save') { const u = URL.createObjectURL(new Blob([jText(j)], { type: 'text/plain' })), a = document.createElement('a'); a.href = u; a.download = j.name.replace(/[^\w]+/g, '-') + '-journal.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
  };
}
function groupOf(t) { return t === 'species' || t === 'tree' || t === 'stats' ? 'life' : t === 'diary' || t === 'stars' ? 'story' : ''; }
function subnav() {
  const g = groupOf(menuTab); if (!g) return '';
  return '<div style="display:flex;gap:8px;margin-bottom:10px;flex-wrap:wrap">' + GROUPPAGES[g].map(t => '<button data-sub="' + t + '" class="' + (menuTab === t ? 'on' : '') + '">' + SUBNAMES[t] + '</button>').join('') + '</div>';
}
$('mClose').onclick = () => { menu.style.display = 'none'; };
$('mBack').onclick = () => { menuTab = menuTab === 'journal' ? 'journals' : 'home'; mbody.scrollTop = 0; renderMenu(); };
function openMenu() { menu.style.display = 'flex'; updChip(); if (sheetFor) closeSheet(); clearTimeout(hintT); hintEl.style.opacity = 0; renderMenu(); }
const dayOf = t => Math.floor(t / DAY) + 1;
const stamp = t => `Year ${Math.floor(t / S.YEAR) + 1}, day ${Math.floor((t % S.YEAR) / DAY) + 1}`;
let diaryFilter = 'all', spot = 0, shake = 0;
let dropDesign = null, dropCount = 3;
// the Workshop's live portrait: the same artist as the dish, borrowed for a moment
function portrait(canvas, m, dt) {
  const cw = canvas.clientWidth, ch = canvas.clientHeight; if (!cw) return;
  if (canvas.width !== Math.round(cw * dpr)) { canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr); }
  const main = ctx, z = cam.z; ctx = canvas.getContext('2d'); cam.z = 3;
  const len = m.r * (0.8 * m.lenF * (m.segs - 1) + 4.2), k = Math.min(cw * 0.86 / len, ch / (m.r * 6.2));
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, cw, ch); ctx.translate(cw / 2, ch / 2); ctx.scale(k, k);
  m.x = len / 2 - m.r * 2.2; m.y = 0; m.h = 0; m.v = m.maxSp * 0.55; m.tr = null;
  try { drawSquiggle(m, dt); } finally { ctx = main; cam.z = z; }
}
function startWorld(id) {
  setWorld(S.freshCustoms(presetWorld(id))); save(); menu.style.display = 'none'; paused = false; $('bPause').textContent = '⏸'; cam.x = cam.y = 0; cam.z = id === 'keepers' ? Math.min(W, H) / 260 : fitHill(W, H);
  const c = CHALLENGES.find(x => x[0] === id), p = PRESETS.find(x => x[0] === id), ft = FEATURE_TEXT[id]; showHint('', ft ? 'Only here: ' + ft[1] + '. ' + ft[2] : (c || p)[3] + (c ? ' Watch the count up top.' : ''));
}
function renderMenu() {
  mbody.oninput = mbody.onchange = null;
  const home = menuTab === 'home', pg = PAGES.find(p => p[0] === menuTab && !groupOf(p[0]));
  $('mBack').style.visibility = home ? 'hidden' : 'visible';
  $('mTitle').textContent = home ? 'Menu · v' + VERSION : menuTab === 'journal' ? 'Journal' : pg ? pg[1] : groupOf(menuTab) === 'life' ? 'The creatures' : groupOf(menuTab) === 'story' ? 'The story' : '';
  if (home) {
    mbody.dataset.tab = '';
    const card = id => { const p = PAGES.find(x => x[0] === id); return `<button class="card" data-pg="${p[0]}"><b>${p[1]}</b><small>${p[2]}</small></button>`; };
    mbody.innerHTML = `<div class="vhead"><span class="abname">Motes</span><span class="vbadge">v${VERSION}</span></div>` + HOME.map(([t, ids]) => `<h4 class="msec">${t}</h4><div class="cards">${ids.map(card).join('')}</div>`).join('');
    mbody.onclick = e => { const c = e.target.closest('[data-pg]'); if (!c) return; if (c.dataset.pg === 'tour') { menu.style.display = 'none'; startTour(0); return; } menuTab = c.dataset.pg; mbody.scrollTop = 0; renderMenu(); };
    return;
  }
  if (menuTab === 'guide') {
    mbody.onclick = null;
    if (mbody.dataset.tab !== 'guide') { mbody.innerHTML = guideHTML(); mbody.dataset.tab = 'guide'; mbody.scrollTop = 0; }
    return;
  }
  mbody.dataset.tab = '';
  if (menuTab === 'about') {
    mbody.innerHTML = aboutHTML() + '<div class="mrowb"><button data-go="guide">How it works</button><button data-go="tour">Show me around</button></div>';
    mbody.onclick = e => { const b = e.target.closest('[data-go]'); if (!b) return; if (b.dataset.go === 'tour') { menu.style.display = 'none'; startTour(0); return; } menuTab = 'guide'; renderMenu(); };
    return;
  }
  if (menuTab === 'install') {
    mbody.onclick = null;
    mbody.innerHTML = installHTML(device, isStandalone());
    if (deferredInstall && !isStandalone()) {
      const n = $('installNative'); n.innerHTML = '<button id="doInstall" class="on" style="font-size:15px;padding:10px 16px">Install Motes now</button><p class="dim">One tap and it is done.</p>';
      $('doInstall').onclick = async () => { deferredInstall.prompt(); try { await deferredInstall.userChoice; } catch (_) {} deferredInstall = null; renderMenu(); };
    }
    return;
  }
  if (menuTab === 'houses') {
    mbody.innerHTML = housesHTML(w, esc, pal);
    mbody.onclick = e => { const b = e.target.closest('[data-at]'); if (!b) return; const [x, y] = b.dataset.at.split(',').map(Number); menu.style.display = 'none'; paused = false; $('bPause').textContent = '⏸'; follow = false; camGoal = null; updChip(); cam.x = x; cam.y = y; cam.z = Math.max(cam.z, 1.2); };
  } else if (menuTab === 'species') {
    const list = [...w.species.values()].sort((a, b) => (b.count - a.count) || (a.ext - b.ext));
    mbody.innerHTML = `<div class="dim">Nobody designed these. A new crew appears when a family drifts far enough from its cousins. Tap one to meet a member.</div>` + list.slice(0, 80).map(s => `<div class="row" data-sp="${s.id}"><span class="dot" style="background:${pal(s.hue, s.ext ? -24 : 4)}"></span><b>${esc(s.name)}</b> ${s.ext ? '<span class="dim">extinct day ' + dayOf(s.ext) + '</span>' : (s.count ? `<button data-spot="${s.id}" class="${spot === s.id ? 'on' : ''}" style="padding:1px 9px;margin-left:4px;min-height:36px">Spotlight</button>${s.count <= 3 && s.peak >= 8 ? `<button data-help="${s.id}" style="padding:1px 9px;margin-left:4px;min-height:36px">Help</button>` : ''}` : '') + `<button data-ren="${s.id}" style="padding:1px 9px;margin-left:4px;min-height:36px" aria-label="Rename">Rename</button>`}<br><span class="dim">alive ${s.count} · peak ${s.peak} · born day ${dayOf(s.born)}${s.par && w.species.get(s.par) ? ' · from ' + esc(tribe(w.species.get(s.par).name)) : ''}</span></div>`).join('');
    mbody.onclick = e => {
      const rn = e.target.closest('[data-ren]'); if (rn) { const sp = w.species.get(+rn.dataset.ren); if (sp) askText('Name this crew (one creature, such as Gym Bro)', sp.name).then(nn => { if (nn) { sp.name = nn.slice(0, 28); renderMenu(); } }); return; }
      const hp = e.target.closest('[data-help]'); if (hp) { const n = S.helpSpecies(w, +hp.dataset.help); menu.style.display = 'none'; showHint('', n ? 'You gave the last ' + n + ' a hand: food, a nest and some energy.' : 'There is nobody left to help.'); return; }
      const sb = e.target.closest('[data-spot]'); if (sb) { const id = +sb.dataset.spot; spot = spot === id ? 0 : id; menu.style.display = 'none'; if (spot) { const sp = w.species.get(spot); showHint('spot', `Spotlight on ${tribe(sp.name)}: every one of them is circled. Tap Spotlight again to clear it.`); } return; } const r = e.target.closest('[data-sp]'); if (!r) return; const id = +r.dataset.sp; const ms = w.motes.filter(m => m.sp === id); if (ms.length) { menu.style.display = 'none'; startFollow(ms[(Math.random() * ms.length) | 0]); } };
  } else if (menuTab === 'tree') {
    renderTree();
  } else if (menuTab === 'diary') {
    const FILT = [['all', 'Everything'], ['year', 'Years'], ['first', 'Firsts'], ['species', 'Crews'], ['house', 'Families'], ['event', 'Events'], ['rival', 'Rivals'], ['life', 'Lives'], ['fav', 'Stars']];
    const rows = S.allLog(w).filter(l => diaryFilter === 'all' || l.kind === diaryFilter).reverse().slice(0, 300);
    mbody.innerHTML = `<div style="display:flex;gap:4px;flex-wrap:wrap;margin-bottom:6px">${FILT.map(([k, l]) => `<button data-df="${k}" class="${diaryFilter === k ? 'on' : ''}">${l}</button>`).join('')}</div>` +
      (rows.map(l => `<div class="row k-${String(l.kind).replace(/\W/g, '')}"><span class="dim">${stamp(l.t)}</span> ${esc(l.text)}</div>`).join('') || '<div class="dim">Nothing here yet.</div>');
    mbody.onclick = e => { const k = e.target.dataset && e.target.dataset.df; if (k) { diaryFilter = k; renderMenu(); } };
  } else if (menuTab === 'stats') {
    mbody.onclick = null;
    const c = w.counters, f = w.fame, st = w.stats;
    const fr = (k, label, unit = '') => f[k] ? `<div class="row">${label}: <b>${esc(f[k].name)}</b> ${Math.round(f[k].val)}${unit} <span class="dim">(${esc((w.species.get(f[k].sp) || { name: '?' }).name)})</span></div>` : '';
    mbody.innerHTML = `<canvas id="graph" style="width:100%;height:150px;background:#0a0f16;border-radius:6px"></canvas><div class="dim">white: population · blue: crews ×10 · green: avg brain size ×5</div>
    <div class="row">Day ${dayOf(w.t)} · population ${st.pop} · crews alive ${st.species} · food ${st.food} · structures ${st.struct}</div>
    <div class="row">Average brain: ${(st.conns || 0).toFixed(1)} connections, ${(st.hid || 0).toFixed(2)} hidden neurons · average diet ${(st.diet || 0).toFixed(2)}</div>
    <div class="row">Births ${c.births} · eggs laid ${c.eggsLaid || 0} · crosses between crews ${c.hybrids || 0} · deaths ${c.deaths} · kills ${c.kills} · built ${c.built} · torn down ${c.dug}</div>
    <div class="row">Friendships formed ${c.friends} · grudges ${c.grudges} · energy fed to relatives ${Math.round(c.famGifts)} · devoted-pair children ${c.devoted} · inbred births ${c.inbred}</div>
    ${housesStatsHTML(w)}
    <div class="row">Energy shared ${Math.round(c.shared)} · stolen ${Math.round(c.stolen)} · hoarded ${Math.round(c.stored)} · crews born ${c.newSpecies} · extinct ${c.extinct} · plagues ${c.plagues}</div>
    <h4>Records</h4>${fr('dynasty', 'Largest family', ' creatures')}${fr('oldest', 'Oldest', 's')}${fr('kids', 'Most children')}${fr('kills', 'Most kills')}${fr('brain', 'Biggest brain')}${fr('gen', 'Deepest generation')}`;
    drawGraph();
  } else if (menuTab === 'worlds') {
    const card = ([id, icon, name, desc]) => {
      const [stone, , , edge] = FLOORS[id] || FLOORS.wild;
      return `<button class="jrow" data-world="${id}" style="background:linear-gradient(105deg,${stone},#151b1d 85%);border-inline-start:3px solid ${edge}"><b><span aria-hidden="true">${icon}</span> ${name}</b><br><span class="dim">${desc}</span></button>`;
    };
    const row = (attr, name, desc) => `<button class="jrow" ${attr}><b>${name}</b><br><span class="dim">${desc}</span></button>`;
    mbody.innerHTML = '<div class="dim">Starting a world replaces this hill, immortals and journals included.</div><h4 class="msec">Challenges</h4>' + CHALLENGES.map(card).join('') + '<h4 class="msec">Preset worlds</h4>' + PRESETS.map(card).join('') +
      '<h4 class="msec">Giant town</h4>' + row('data-evo="city"', 'The Big City', 'A crowded colony about a week in. Watch it spread, split or contract as food and families change.') +
      '<h4 class="msec">Evolved worlds</h4>' + row('data-evo="dish"', 'Evolved world A', 'About a week in. A melting pot: families moved in together and the biggest towns are a mix of crews.') + row('data-evo="world2"', 'Evolved world B', 'About a week in. Restless country: small families and colonies all over the hill, and not all of them get along.') +
      '<h4 class="msec">Day 1</h4>' + row('data-day1="best"', 'Fresh Day 1', 'The strongest founders. Start here.') + row('data-day1="random"', 'Random Day 1', 'A hill nobody has seen before, me included.');
    mbody.onclick = async e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.world) { if (await ask('Erase this hill and start this world?', 'Start it')) startWorld(b.dataset.world); }
      else if (b.dataset.evo) { if (await ask('Replace this hill with this grown world?', 'Replace it')) { if (await loadStarter(b.dataset.evo)) menu.style.display = 'none'; else tell('Could not load it (are you offline?)'); } }
      else if (b.dataset.day1) { if (await ask('Erase this hill and start a Day 1 hill?', 'Start over')) { setWorld(S.freshCustoms(S.createWorld(b.dataset.day1 === 'best' ? S.BEST_SEED : (Date.now() & 0x7fffffff) || 9))); save(); menu.style.display = 'none'; paused = false; $('bPause').textContent = '⏸'; } }
    };
  } else if (menuTab === 'workshop') {
    renderWorkshop(mbody, { pal, portrait, look: S.previewMote, say: t => showHint('', t), drop: (design, count) => { dropCount = count || 3; dropDesign = design; menu.style.display = 'none'; paused = false; $('bPause').textContent = '⏸'; setTool('breed'); showHint('', `Tap the hill to drop in ${design.name || 'your creature'}.`); } });
  } else if (menuTab === 'journals') {
    const list = Object.values(w.journals || {}).sort((a, b) => (a.mortal - b.mortal) || b.since - a.since);
    mbody.innerHTML = list.length ? list.map(j => `<button class="jrow" data-j="${j.id}"><span class="dot" style="background:${pal(j.hue, 4)}"></span><b>${esc(j.name)}</b> ${j.mortal ? '<span class="dim">mortal now</span>' : '<span style="color:#d9c36a">★ immortal</span>'}<br><span class="dim">since ${jStamp(j.since)} · ${j.entries.length} entries · ${j.stats.children} children · cheated death ${Object.values(j.stats.cheats).reduce((a, b) => a + b, 0)} times</span></button>`).join('') : '<div class="dim">No journals yet. Star a creature and it becomes immortal. Its journal starts that second.</div>';
    mbody.onclick = e => { const r = e.target.closest('[data-j]'); if (!r) return; jid = +r.dataset.j; jfilter = 'all'; jall = false; menuTab = 'journal'; mbody.scrollTop = 0; renderMenu(); };
  } else if (menuTab === 'journal') {
    renderJournal();
  } else if (menuTab === 'stars') {
    mbody.innerHTML = (w.favs.length ? w.favs.map(f => `<div class="row" data-fid="${f.id}"><span class="dot" style="background:${pal(f.hue, f.alive ? 4 : -24)}"></span><b>${esc(f.name)}</b> <span class="dim">${f.alive ? 'alive' : 'died (' + f.why + ')'} · age ${Math.round(f.age)}s · gen ${f.gen} · kids ${f.kids}</span></div>`).join('') : '<div class="dim">Nobody starred yet. Tap a creature and give it a star. Its story is kept here.</div>');
    mbody.onclick = e => { const r = e.target.closest('[data-fid]'); if (!r) return; const m = w.motes.find(m => m.id === +r.dataset.fid); if (m) { menu.style.display = 'none'; startFollow(m); } };
  } else if (menuTab === 'dish') {
    mbody.onclick = null;
    mbody.innerHTML = `<h4 class="msec">Hill settings</h4>
    <label class="wk">Most creatures at once <b id="vMax">${w.maxPop}</b><input id="sMax" type="range" min="100" max="1200" step="50" value="${w.maxPop}"></label>
    ${matchMedia('(pointer:coarse)').matches ? '<p class="dim">A phone goes back to 450 at most the next time the app opens.</p>' : ''}
    <label class="wk">Food supply <b id="vFert">${w.fert}</b><input id="sFert" type="range" min="0.3" max="3" step="0.1" value="${w.fert}"></label>
    <label class="wk wkc"><input id="cEv" type="checkbox" ${w.events ? 'checked' : ''}> Random events and weather</label>
    <p class="dim">Surprise weather, plague and meteors. Nothing steps in to save a kind that is losing.</p>
    ${customsSettingsHTML(w)}
    <h4 class="msec">Floor plan</h4>
    <div class="chips" id="shapes">${S.SHAPES.map(([k, n]) => `<button type="button" data-shape="${k}" class="${w.shape === k ? 'on' : ''}"><svg viewBox="-420 -480 840 1060" width="27" height="34" style="vertical-align:middle;margin-right:8px">${LAYOUTS[k].rooms.map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#d9a86488"/>`).join('')}</svg>${n}</button>`).join('')}</div>
    <p class="dim">Digs these tunnels into the hill you have. Earth only opens up, so nobody gets buried.</p>
    <h4 class="msec">Sound and pictures</h4>
    <div class="mrowb"><button id="bSound">${sndOn ? 'Sound: on' : 'Sound: off'}</button><button id="bPhoto">Save a picture</button></div>
    <h4 class="msec">Privacy</h4>
    <label class="wk wkc"><input id="cCount" type="checkbox" ${countEnabled() ? 'checked' : ''}> Share anonymous daily opens</label>
    <p class="dim">Off by default. When on, Motes sends a tally to Google Firebase at most once per UTC day in this browser. Your hill, names and play actions stay on this device.</p>
    <h4 class="msec">Back up or move this hill</h4>
    <div class="mrowb"><button id="xDown">Download hill file</button><button id="xCopy">Copy hill code</button><input id="xFile" type="file" accept=".json,.motes" hidden><button id="xUp" type="button">Load hill file</button></div>
    <textarea id="xText" placeholder="Paste a hill code here"></textarea><div class="mrowb"><button id="xPaste">Load pasted code</button></div>
    <h4 class="msec">Start over</h4><div class="mrowb"><button id="nWorlds">Choose a world</button></div>
    <p class="dim">The hill saves itself on this device.</p>`;
    const g = id => $(id);
    bindCustoms(w, S);
    g('shapes').onclick = e => { const b = e.target.closest('[data-shape]'); if (!b) return; S.setShape(w, b.dataset.shape); undoStack.length = 0; ovT = 0; save(); for (const x of g('shapes').children) x.classList.toggle('on', x === b); staleEarth(); showHint('', 'Dug out: ' + S.SHAPES.find(s => s[0] === w.shape)[1] + '.'); };
    g('sMax').oninput = e => { w.maxPop = +e.target.value; g('vMax').textContent = w.maxPop; };
    g('sFert').oninput = e => { w.fert = +e.target.value; g('vFert').textContent = w.fert; };
    g('cCount').onchange = e => {
      try { localStorage.setItem('motes.countOpens', e.target.checked ? 'yes' : 'no'); }
      catch (_) { e.target.checked = false; showHint('', 'This browser could not save your privacy choice.'); return; }
      if (e.target.checked) countOpen();
    };
    g('cEv').onchange = e => { w.events = e.target.checked; };
    g('bSound').onclick = () => { setSound(!sndOn); g('bSound').textContent = sndOn ? 'Sound: on' : 'Sound: off'; };
    g('bPhoto').onclick = () => { draw(); cv.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'motes-hill-day' + dayOf(w.t) + '.png'; a.click(); }); };
    g('xDown').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([S.serialize(w)], { type: 'application/json' })); a.download = 'motes-hill-day' + dayOf(w.t) + '.motes'; a.click(); };
    g('xCopy').onclick = async () => { try { await navigator.clipboard.writeText(S.serialize(w)); g('xCopy').textContent = 'Copied'; } catch { g('xText').value = S.serialize(w); g('xText').select(); } };
    g('xUp').onclick = () => g('xFile').click();
    g('xFile').onchange = async e => { const f = e.target.files[0]; if (f) importStr(await f.text()); };
    g('xPaste').onclick = () => importStr(g('xText').value.trim());
    g('nWorlds').onclick = () => { menuTab = 'worlds'; mbody.scrollTop = 0; renderMenu(); };
  }
  if (groupOf(menuTab)) {
    mbody.insertAdjacentHTML('afterbegin', subnav());
    const prev = mbody.onclick;
    mbody.onclick = e => { const b = e.target.closest('[data-sub]'); if (b) { menuTab = b.dataset.sub; mbody.scrollTop = 0; renderMenu(); return; } if (prev) prev(e); };
  }
}
// ---------- family tree of species ----------
function renderTree() {
  mbody.onclick = null;
  const sp = [...w.species.values()].filter(s => s.shown !== false && (s.count > 0 || s.peak >= 8));
  const ids = new Set(sp.map(s => s.id)), kids = new Map();
  for (const s of sp) { let p = s.par; while (p && !ids.has(p)) { const ps = w.species.get(p); p = ps ? ps.par : 0; } s._p = p || 0; if (!kids.has(s._p)) kids.set(s._p, []); kids.get(s._p).push(s); }
  const order = [];
  const walk = s => { order.push(s); for (const c of (kids.get(s.id) || []).sort((a, b) => a.born - b.born)) walk(c); };
  for (const r of (kids.get(0) || []).sort((a, b) => a.born - b.born)) walk(r);
  const rowH = 20, W2 = Math.max(300, mbody.clientWidth - 24), H2 = order.length * rowH + 30;
  mbody.innerHTML = '<div class="dim">Every crew and where it came from, oldest on the left. Solid dots are still alive, and bigger means more of them. Tap a row to meet one.</div><canvas id="tree" style="width:100%;height:' + H2 + 'px;background:#0a0f16;border-radius:6px;margin-top:6px"></canvas>';
  const cvT = $('tree'); cvT.width = W2 * dpr; cvT.height = H2 * dpr; const c = cvT.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const t0 = Math.min(0, ...order.map(s => s.born)), t1 = Math.max(w.t, t0 + 1), X = t => 12 + (t - t0) / (t1 - t0) * (W2 - 150), pos = new Map();
  order.forEach((s, i) => pos.set(s.id, [X(s.born), 18 + i * rowH]));
  c.font = '11px sans-serif';
  for (const s of order) { const p = pos.get(s._p); if (!p) continue; const q = pos.get(s.id); c.strokeStyle = '#ffffff40'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[0], q[1]); c.lineTo(q[0], q[1]); c.stroke(); }
  for (const s of order) {
    const [x, y] = pos.get(s.id), r = 3 + Math.min(9, Math.sqrt(s.count || 1) * 1.1), col = pal(s.hue, 4) + '';
    const xe = s.count > 0 ? W2 - 140 : X(s.ext || w.t);
    c.strokeStyle = s.count ? col : '#ffffff30'; c.globalAlpha = s.count ? 0.55 : 1; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y); c.lineTo(xe, y); c.stroke(); c.globalAlpha = 1;
    c.fillStyle = s.count ? col : '#0a0f16'; c.strokeStyle = col; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke();
    c.fillStyle = s.count ? '#fff' : '#889'; c.fillText(s.name + (s.count ? ' · ' + s.count : ''), Math.min(xe + 6, W2 - 138), y + 4);
  }
  cvT.onclick = e => { const b = cvT.getBoundingClientRect(), y = (e.clientY - b.top) / b.height * H2, i = Math.round((y - 18) / rowH), s = order[i]; if (s) { const ms = w.motes.filter(m => m.sp === s.id); if (ms.length) { menu.style.display = 'none'; startFollow(ms[0]); } } };
}

// ---------- sound and haptics (off until you turn it on in Menu → Hill and saving) ----------
let sndOn = localStorage.getItem('motes.snd') === '1', AC = null; const lastSfx = {};
function setSound(on) { sndOn = on; try { localStorage.setItem('motes.snd', on ? '1' : '0'); } catch (_) {} if (on) { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume(); sfx('spark'); } catch (_) { sndOn = false; } } }
function tone(f0, f1, dur, type, vol) { const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur + 0.02); }
addEventListener('pointerdown', () => { if (sndOn && !AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) {} } if (AC && AC.state === 'suspended') AC.resume(); }, { passive: true });
function sfx(k) {
  if (!sndOn || !AC || AC.state !== 'running') return;
  const now = performance.now(); if (now - (lastSfx[k] || 0) < (k === 'birth' ? 120 : 60)) return; lastSfx[k] = now;
  try {
    if (k === 'birth') tone(520 + Math.random() * 380, 900 + Math.random() * 300, 0.12, 'sine', 0.04);
    else if (k === 'kill') tone(140, 55, 0.18, 'triangle', 0.09);
    else if (k === 'spark') tone(600, 1500, 0.25, 'sine', 0.07);
    else if (k === 'zap') tone(900, 80, 0.2, 'sawtooth', 0.05);
    else if (k === 'sick') tone(200, 150, 0.5, 'sawtooth', 0.04);
    else if (k === 'boom') { tone(90, 25, 0.9, 'sine', 0.3); tone(300, 40, 0.5, 'sawtooth', 0.08); }
    else if (k === 'species') { tone(440, 660, 0.18, 'sine', 0.06); setTimeout(() => sndOn && tone(660, 880, 0.3, 'sine', 0.06), 150); }
  } catch (_) {}
}
function buzz(p) { try { navigator.vibrate && navigator.vibrate(p); } catch (_) {} }
let lastC = null;
function soundTick() {
  const c = w.counters; const cur = { b: c.births, k: c.kills, s: c.newSpecies, p: c.plagues };
  if (lastC && sndOn) { if (cur.b > lastC.b) sfx('birth'); if (cur.k > lastC.k) sfx('kill'); if (cur.s > lastC.s) sfx('species'); if (cur.p > lastC.p) sfx('sick'); }
  lastC = cur;
}
function setWorld(nw) {
  director.stop(); stopSteer();
  w = nw; selId = 0; follow = false; inspHidden = false; spot = 0; camGoal = null; undoStack.length = 0; lastC = null; lastToastT = -1;
  if (matchMedia('(pointer:coarse)').matches && w.maxPop > 450) w.maxPop = 450;
  insp.style.display = 'none'; updChip();
}
function importStr(s) { try { const nw = S.deserialize(s); setWorld(nw); save(); menu.style.display = 'none'; } catch (e) { tell('That does not look like a hill.'); } }
function drawGraph() {
  const g = $('graph'); if (!g) return;
  const cw = g.clientWidth, ch = g.clientHeight; g.width = cw * dpr; g.height = ch * dpr;
  const c = g.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const h = w.hist; if (h.length < 2) return;
  const series = [[1, 1, '#fff'], [2, 10, '#5aa8ff'], [3, 5, '#58c08a']];
  const max = Math.max(50, ...h.map(r => Math.max(r[1], r[2] * 10, r[3] * 5)));
  for (const [i, k, col] of series) { c.strokeStyle = col; c.beginPath(); h.forEach((r, j) => { const x = j / (h.length - 1) * cw, y = ch - 4 - (r[i] * k / max) * (ch - 8); j ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke(); }
}

// ---------- drawing ----------
const ov = document.createElement('canvas'); ov.width = GN; ov.height = GN; const octx = ov.getContext('2d'); const oimg = octx.createImageData(GN, GN);
let ovT = 0;
function updOverlay() {
  const d = oimg.data;
  // each switched-on layer is mixed into one picture, so any combination reads together
  const CC = [[255, 70, 70], [70, 255, 110], [90, 140, 255]], on = [layers.a, layers.b, layers.c];
  // smells are a faint haze so the creatures stay in front; full strength on request, or while a smell brush is in hand
  const loud = layers.bold || tool.startsWith('chem'), haze = v => { const x = Math.min(1, v * 1.1); return loud ? x * 210 : x * x * 82; };
  for (let i = 0; i < GN * GN; i++) {
    let r = 0, g = 0, b = 0, a = 0;
    const add = (c, al) => { if (al < 4) return; const t = a + al; r = (r * a + c[0] * al) / t; g = (g * a + c[1] * al) / t; b = (b * a + c[2] * al) / t; a = Math.min(235, t); };
    for (let k = 0; k < 3; k++) if (on[k]) add(CC[k], haze(w.chem[k][i]));
    if (layers.heat) { const h = w.heat[i]; if (h > 0.03) add([255, 130, 30], Math.min(1, h) * 190); else if (h < -0.03) add([80, 170, 255], Math.min(1, -h) * 190); }
    if (layers.tox) add([180, 60, 255], Math.min(1, w.tox[i] * 1.3) * 230);
    if (w.st[i] !== 255) {
      if (layers.soil) { const n = Math.max(0, Math.min(1, w.nut[i])); add([Math.round(170 * (1 - n) + 40 * n), Math.round(95 * (1 - n) + 200 * n), 40], 130); }
      else if (layers.ground) { const n = w.nut[i]; if (n > 0.98) add([46, 104, 44], Math.min(42, (n - 0.98) * 100)); else if (n < 0.45) add([122, 90, 54], Math.min(48, (0.45 - n) * 130)); }
    }
    d[i * 4] = r; d[i * 4 + 1] = g; d[i * 4 + 2] = b; d[i * 4 + 3] = a;
  }
  octx.putImageData(oimg, 0, 0);
}
// one icon over a creature's head says what it is doing right now (highest priority wins; it stays at least 0.7 s so it does not flicker)
function glyphFor(m, now) {
  const o = m.o; let g = '';
  if (m.hurt > 0.3) g = m.why2 === 'toxin' ? '☠️' : '💢';
  else if (m.sick > 0) g = '🤢';
  else if (o[S.OUT.BITE] > 0.3 && m.diet > 0.3) g = '😈';
  else if (o[S.OUT.XFER] < -0.25) g = '😠';
  else if (o[S.OUT.XFER] > 0.25) g = '💛';
  else if (w.t - (m.courtT === undefined ? -9 : m.courtT) < 0.6) g = '❤️';
  else if (m.cdB > 1.5) g = '🔨';
  else if (m.e < m.cap * 0.22) g = '🍽️';
  else if (m.pod && m.id < m.pod) g = '🤝';
  else if (m.job && (m.id + (now / 5000 | 0)) % 4 === 0) { const j = jobOf(w, m); if (j && j.own && j.rec.w >= CITY.worried) g = '💭'; }
  if (g !== m._gl && now - (m._glT || 0) > 700) { m._gl = g; m._glT = now; }
  return m._gl || '';
}
// plain-words caption for the selected creature: what it is DOING and how it is FEELING
function captionFor(m) {
  const sn = n => String(n).split(' ')[0]; const o = m.o, OUT = S.OUT; let near = null, nd = 1e9;
  for (const q of w.motes) { if (q === m) continue; const d = Math.hypot(q.x - m.x, q.y - m.y) - m.r - q.r; if (d < nd) { nd = d; near = q; } }
  const contact = near && nd < 4;
  let bk = -1, bv = 0.5; for (let k = 0; k < 4; k++) if (o[OUT.B_WALL + k] > bv) { bv = o[OUT.B_WALL + k]; bk = k; }
  let doing;
  if (m.hurt > 0.3) doing = m.why2 === 'toxin' ? 'Hurting: standing in poison' : m.why2 === 'heat' ? 'Hurting: too hot' : m.why2 === 'cold' ? 'Hurting: too cold' : m.why2 === 'plague' ? 'Weak from sickness' : 'Being attacked!';
  else if (m.e < m.cap * 0.1) doing = 'Starving';
  else if (o[OUT.BITE] > 0.3 && contact) doing = 'Attacking ' + sn(near.name);
  else if (o[OUT.BITE] > 0.3) doing = 'Hunting';
  else if (o[OUT.XFER] > 0.25 && contact) doing = 'Giving energy to ' + sn(near.name) + (S.relOf(m, near) > 0 ? ' (family)' : '');
  else if (o[OUT.XFER] < -0.25 && contact) doing = 'Stealing energy from ' + sn(near.name);
  else if (bk >= 0 && m.cdB > 1) doing = 'Building a ' + ['wall', 'farm', 'nest', 'granary'][bk];
  else if (o[OUT.DIG] > 0.5) doing = 'Tearing down a structure';
  else if (m.carry && !m.para) doing = m.seek ? 'Carrying an egg home to the nests' : 'Carrying an egg until it hatches';
  else if (m.lurk) doing = 'Lying in wait';
  else if (w.t - (m.courtT === undefined ? -9 : m.courtT) < 0.6) doing = 'Courting a mate';
  else if (m.sick > 0) doing = 'Fighting off a sickness';
  else if (m.job && w.t - (m.jobT === undefined ? -9 : m.jobT) < 2) doing = JOBS[m.job].doing;
  else if (m.v < m.maxSp * 0.1) doing = 'Resting';
  else doing = 'Wandering';
  let feeling, bf = null, bs = 0.3;
  for (const [id, sc] of m.fr) { const f = w.byId.get(id); if (f && sc > bs && Math.hypot(f.x - m.x, f.y - m.y) < 200) { bs = sc; bf = f; } }
  if (m.e < m.cap * 0.25) feeling = m.mem[2] > 0.05 ? 'Hungry, heading for food it remembers' : 'Hungry, searching for food';
  else if (m.mem[5] > 0.05) feeling = 'Wary: avoiding where it got hurt';
  else if (jobOf(w, m) && jobOf(w, m).own && jobOf(w, m).rec.w >= CITY.worried) feeling = 'Worried: ' + JOBS[m.job].worry;
  else if (m.pod && w.byId.get(m.pod)) feeling = 'Sticking close to ' + sn(w.byId.get(m.pod).name);
  else if (bf) feeling = 'Happy near its friend ' + sn(bf.name);
  else if (m.crowd > 8) feeling = 'Feels crowded';
  else if (m.mood > 0.5) feeling = 'Content and well fed';
  else if (m.mood < -0.4) feeling = 'Gloomy';
  else feeling = 'Calm';
  return [doing, feeling];
}
const STC = [null, '#585b55', '#4d4029', '#715a3e', '#77633f'];
// A mote's body is generated from its shape genes: a spine of segments that curls and wiggles, tapering, with limbs.
const PX = new Float32Array(12), PY = new Float32Array(12), PA = new Float32Array(12), PR = new Float32Array(12);
// Arms are grown out of the body: tapered flesh in the creature's own colour, knobby joints, and little grabby hands.
// Every tool is a body part: hooked talons, a bone lance, a knuckled fist, fleshy pincers, a webbed hand, long spindly fingers.
const BONE = '#efe7d3', NAIL = '#2a1418', PAD = '#ffe0a8';
let FLESH = '#888', SKIN = '#333', SHINE = '#bbb', FINE = true;
// a tapered, filled shape through a chain of points (thick where w is big)
function taper(pts, ws, fill, edge) {
  const n = pts.length, L = [], R2 = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, nx = -dy / d * ws[i] / 2, ny = dx / d * ws[i] / 2;
    L.push([pts[i][0] + nx, pts[i][1] + ny]); R2.push([pts[i][0] - nx, pts[i][1] - ny]);
  }
  ctx.beginPath(); ctx.moveTo(L[0][0], L[0][1]);
  for (let i = 1; i < n; i++) ctx.lineTo(L[i][0], L[i][1]);
  for (let i = n - 1; i >= 0; i--) ctx.lineTo(R2[i][0], R2[i][1]);
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  if (edge && FINE) { ctx.strokeStyle = edge; ctx.lineWidth = Math.max(0.35, ws[0] * 0.14); ctx.lineJoin = 'round'; ctx.stroke(); }
}
const at = (x, y, a, d) => [x + Math.cos(a) * d, y + Math.sin(a) * d];
// one skinny jointed finger that curls toward 'turn', ending in a dark hooked nail (or a pale gripping pad)
function finger(x, y, a, len, turn, w, tip) {
  const k = at(x, y, a, len * 0.58), e = at(k[0], k[1], a + turn, len * 0.5);
  if (!FINE) { ctx.strokeStyle = FLESH; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(k[0], k[1]); ctx.lineTo(e[0], e[1]); ctx.stroke(); return e; }
  taper([[x, y], at(x, y, a, len * 0.3), k, e], [w, w * 0.62, w * 0.86, w * 0.4], FLESH, SKIN);
  if (tip === 'pad') { ctx.fillStyle = PAD; ctx.beginPath(); ctx.arc(e[0], e[1], w * 0.34, 0, 7); ctx.fill(); }
  else { const h = at(e[0], e[1], a + turn * 1.9, w * 1.25), s1 = at(e[0], e[1], a + turn + 1.57, w * 0.24), s2 = at(e[0], e[1], a + turn - 1.57, w * 0.24); ctx.fillStyle = NAIL; ctx.beginPath(); ctx.moveTo(s1[0], s1[1]); ctx.quadraticCurveTo(...at(e[0], e[1], a + turn, w * 0.9), h[0], h[1]); ctx.lineTo(s2[0], s2[1]); ctx.closePath(); ctx.fill(); }
  return e;
}
// a curved horn or blade of bone growing out of the flesh, dark at the point
function horn(x, y, a, len, bend, w) {
  const mid = at(x, y, a, len * 0.55), tip = at(mid[0], mid[1], a + bend, len * 0.5);
  const pre = [mid[0] + (tip[0] - mid[0]) * 0.55, mid[1] + (tip[1] - mid[1]) * 0.55];
  taper([[x, y], mid, pre, tip], [w, w * 0.7, w * 0.36, 0.05], BONE, SKIN);
  if (FINE) taper([pre, tip], [w * 0.36, 0.05], NAIL);
}
// the hand at the end of an arm. side: which arm; curl: 0 open .. 1 clenched
function drawHand(kind, x, y, a, s, side, curl, wig) {
  const inward = -side, w = s * 0.3;
  if (kind === 0) {                                       // talons: three hooked claws
    for (let q = -1; q <= 1; q++) { const aa = a + q * (0.62 - 0.3 * curl) + wig * (q || 0.5) * 0.12, base = at(x, y, aa, s * 0.42); taper([[x, y], base], [w * 1.15, w * 0.8], FLESH, SKIN); horn(base[0], base[1], aa, s * 1.05, (q === 0 ? inward : -q) * (0.55 + 0.85 * curl), w * 0.72); }
  } else if (kind === 1) {                                // lance: one long barbed bone spike, two stunted fingers beside it
    for (const q of [-1, 1]) finger(x, y, a + q * (1.0 - 0.4 * curl) + wig * 0.15, s * 0.7, -q * (0.5 + curl), w * 0.7);
    horn(x, y, a, s * 2.5, inward * 0.08, w * 1.3);
    if (FINE) for (const q of [-1, 1]) { const b = at(x, y, a, s * (1.25 + q * 0.22)); horn(b[0], b[1], a + q * 2.45, s * 0.5, -q * 0.3, w * 0.45); }
  } else if (kind === 2) {                                // fist: a swollen knuckled lump with bony knobs
    const c = at(x, y, a, s * 0.55), r = s * (0.58 - 0.06 * curl);
    ctx.fillStyle = FLESH; ctx.beginPath(); ctx.ellipse(c[0], c[1], r * 1.08, r * 0.92, a, 0, 7); ctx.fill(); if (FINE) { ctx.strokeStyle = SKIN; ctx.lineWidth = w * 0.32; ctx.stroke(); }
    for (let q = -2; q <= 2; q++) { const k = at(c[0], c[1], a + q * 0.55, r * 0.92); horn(k[0], k[1], a + q * 0.62, s * 0.38, 0, w * 0.82); }
  } else if (kind === 3) {                                // pincers: two thick curved jaws of flesh that snap shut
    const open = 0.78 * (1 - 0.9 * curl) + wig * 0.08;
    for (const q of [-1, 1]) {
      const m1 = at(x, y, a + q * (open + 0.25), s * 0.85), tip = at(m1[0], m1[1], a - q * (0.55 - open * 0.35), s * 0.85), pre = [m1[0] + (tip[0] - m1[0]) * 0.6, m1[1] + (tip[1] - m1[1]) * 0.6];
      taper([[x, y], m1, pre, tip], [w * 1.25, w * 1.2, w * 0.7, 0.1], FLESH, SKIN); if (FINE) taper([pre, tip], [w * 0.7, 0.05], NAIL);
      if (FINE) { const t1 = [(m1[0] + pre[0]) / 2, (m1[1] + pre[1]) / 2]; horn(t1[0], t1[1], a - q * 1.5, s * 0.26, 0, w * 0.34); }
    }
  } else if (kind === 4) {                                // webbed hand: four fingers with skin stretched between them
    const tips = [];
    for (let q = 0; q < 4; q++) { const spread = (q - 1.5) * (0.58 - 0.22 * curl), len = s * (q === 1 || q === 2 ? 1.25 : 1.05); const k = at(x, y, a + spread, len * 0.62), e = at(k[0], k[1], a + spread - Math.sign(q - 1.5) * (0.25 + curl * 1.0) + wig * 0.1, len * 0.46); tips.push([a + spread, len, -Math.sign(q - 1.5) * (0.25 + curl * 1.0) + wig * 0.1, e, k]); }
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(tips[0][3][0], tips[0][3][1]);
    for (let q = 1; q < 4; q++) ctx.quadraticCurveTo((tips[q - 1][4][0] + tips[q][4][0]) / 2, (tips[q - 1][4][1] + tips[q][4][1]) / 2, tips[q][3][0], tips[q][3][1]);
    ctx.closePath(); ctx.globalAlpha *= 0.5; ctx.fillStyle = FLESH; ctx.fill(); ctx.globalAlpha /= 0.5;
    for (const t of tips) finger(x, y, t[0], t[1], t[2], w * 0.66, 'pad');
  } else {                                                // rake: long spindly fingers
    for (let q = 0; q < 4; q++) finger(x, y, a + (q - 1.5) * (0.4 - 0.16 * curl) + Math.sin(wig * 3 + q * 1.9) * 0.07, s * (q === 1 || q === 2 ? 1.85 : 1.55), -Math.sign(q - 1.5) * 0.18 + inward * (0.15 + curl * 1.15), w * 0.56);
  }
}
function angLerp(a, b, t) { const d = ((b - a + Math.PI) % 6.2832 + 6.2832) % 6.2832 - Math.PI; return a + d * t; }
function ease(x) { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }
// two-bone arm: from the shoulder to a target the hand can reach; returns [elbowX, elbowY, handX, handY]
function ik(sx, sy, tx, ty, L1, L2, bend) {
  let dx = tx - sx, dy = ty - sy, d = Math.hypot(dx, dy) || 0.001;
  const mx = (L1 + L2) * 0.995, mn = Math.abs(L1 - L2) + 0.5;
  if (d > mx) { tx = sx + dx / d * mx; ty = sy + dy / d * mx; d = mx; dx = tx - sx; dy = ty - sy; }
  else if (d < mn) { tx = sx + dx / d * mn; ty = sy + dy / d * mn; d = mn; dx = tx - sx; dy = ty - sy; }
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a)), ux = dx / d, uy = dy / d;
  return [sx + ux * a - uy * h * bend, sy + uy * a + ux * h * bend, tx, ty];
}
// a bite of food on its way to the mouth, shaped like the food it came from
function morsel(x, y, isMeat, seed) {
  const a = (seed % 63) / 10;
  ctx.beginPath();
  if (isMeat) { ctx.fillStyle = '#8c443b'; ctx.ellipse(x, y, 2.8, 2.1, a, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(214,168,150,0.7)'; ctx.lineWidth = 0.55; ctx.beginPath(); ctx.moveTo(x - 1.5, y + 0.3); ctx.quadraticCurveTo(x, y - 1.2, x + 1.5, y + 0.2); ctx.stroke(); return; }
  ctx.fillStyle = '#6f8c50';
  for (let k = 0; k < 3; k++) { const b = a + k * 2.094, c = Math.cos(b), s = Math.sin(b), tx = x + c * 3.2, ty = y + s * 3.2, mx = x + c * 1.6, my = y + s * 1.6; ctx.moveTo(x, y); ctx.quadraticCurveTo(mx - s * 1.3, my + c * 1.3, tx, ty); ctx.quadraticCurveTo(mx + s * 1.3, my - c * 1.3, x, y); }
  ctx.fill();
}
// arms do their job, and they do it where the creature is headed. Swimming: held out front, paddling in time with its
// speed and leaning into its turns. Going for something ahead: both reach for it. Biting: they jab in turn.
// Eating: one snatches the food and stuffs it in the mouth. Nothing behind or off to the side is reached for.
const wrapA = a => ((a % 6.2832) + 9.4248) % 6.2832 - 3.1416, clampN = (v, lo, hi) => v < lo ? lo : v > hi ? hi : v;
function drawArms(m, n, dtv) {
  FLESH = pal(m.hue, shade(m) - 3); SKIN = pal(m.hue, shade(m) - 26); SHINE = pal(m.hue, shade(m) + 17); FINE = cam.z >= 0.85;
  const L1 = m.r * (0.72 + 0.48 * m.armLen), L2 = m.r * (0.68 + 0.56 * m.armLen);
  const hs = m.r * (0.64 + 0.34 * m.armLen);
  const base = m.h, ch = Math.cos(base), sh = Math.sin(base), mouthX = m.x + ch * m.r * 1.02, mouthY = m.y + sh * m.r * 1.02;
  const speed = Math.min(1, (m.v || 0) / (m.maxSp || 1));
  // how hard it is turning right now: the arms swing that way
  if (dtv > 0) { const turn = m.h0 === undefined ? 0 : clampN(wrapA(m.h - m.h0) / dtv / 2.5, -1, 1); m.lean = (m.lean || 0) + (turn - (m.lean || 0)) * Math.min(1, dtv * 5); m.h0 = m.h; }
  // what its mind is on: food it is closing in on, or a victim it means to bite. Only what lies ahead counts.
  const fresh = m.aimK > 0 && w.t - m.aimT < 1.2;
  let goal = 0, rel = 0, far = 0;
  if (fresh) {
    const dx = m.aimX - m.x, dy = m.aimY - m.y; far = Math.hypot(dx, dy); rel = wrapA(Math.atan2(dy, dx) - base);
    if (far < m.r + (L1 + L2) * 2.2) goal = clampN((1.15 - Math.abs(rel)) / 0.5, 0, 1);
  }
  const step = Math.min(1, dtv * (goal > (m.ak || 0) ? 5 : 3.2));
  m.ak = (m.ak || 0) + (goal - (m.ak || 0)) * step;
  m.ar = (m.ar || 0) + ((goal ? clampN(rel, -0.85, 0.85) : 0) - (m.ar || 0)) * Math.min(1, dtv * 6);        // kept relative to the body, so a turn carries the reach with it
  if (goal) m.ad = far;
  const k = m.ak, striking = fresh && m.aimK === 2, t = w.t - m.actT, eating = m.actK === 1 && t < 0.9;
  if (eating && m.eT !== m.actT) {                                          // note where the food lay, as seen from the body, and take it with the nearer arm
    const dx = m.actX - m.x, dy = m.actY - m.y, d = Math.hypot(dx, dy) || 1, ang = clampN(wrapA(Math.atan2(dy, dx) - base), -1.25, 1.25);
    m.eT = m.actT; m.eF = Math.cos(ang) * d; m.eS = Math.sin(ang) * d; m.es = ang < 0 ? -1 : 1;
  }
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let pr = m.arms - 1; pr >= 0; pr--) {
    const si = Math.min(n - 1, pr), sc = pr ? 0.8 : 1, full = (L1 + L2) * sc;
    for (const side of [-1, 1]) {
      // the shoulder sits inside the flank, so the arm swells out of the body
      const sa = base + side * 1.35, sx = PX[si] + Math.cos(sa) * PR[si] * 0.52, sy = PY[si] + Math.sin(sa) * PR[si] * 0.52;
      const stroke = Math.sin(m.ph * 0.55 + (side > 0 ? 0 : 3.1416) + pr * 1.6), idle = Math.sin(w.t * 1.5 + m.id + side * 1.9 + pr * 2.6);
      const ra = base + side * (0.52 + pr * 0.34 + 0.2 * speed * stroke + 0.07 * idle) + m.lean * 0.4, rd = full * (0.66 + 0.13 * speed * stroke);
      let tx = sx + Math.cos(ra) * rd, ty = sy + Math.sin(ra) * rd, curl = 0.4 + 0.16 * idle, pel = false;
      if (k > 0.01) {                                                                    // reach ahead for it, one hand either side
        const aim = base + m.ar, jab = striking ? Math.max(0, Math.sin(w.t * 11 + m.id + (side > 0 ? 3.1416 : 0) + pr * 1.7)) : 0;
        const d = clampN(m.ad || 0, m.r * 1.6, m.r + full + hs * 0.6) * (striking ? 0.72 + 0.28 * jab : 1);
        const ax = m.x + Math.cos(aim) * d - Math.sin(aim) * side * hs * 0.6, ay = m.y + Math.sin(aim) * d + Math.cos(aim) * side * hs * 0.6;
        tx += (ax - tx) * k; ty += (ay - ty) * k;
        curl += ((striking ? (jab > 0.5 ? 0.9 : 0.08) : 0.12) - curl) * k;
      }
      if (eating && pr === 0 && side === m.es) {                                         // snatch the food and stuff it in the mouth
        const fx = m.x + ch * m.eF - sh * m.eS, fy = m.y + sh * m.eF + ch * m.eS;
        let gx, gy;
        if (t < 0.3) { gx = fx; gy = fy; }
        else if (t < 0.7) { const e = ease((t - 0.3) / 0.4); gx = fx + (mouthX - fx) * e; gy = fy + (mouthY - fy) * e; }
        else { const e = ease((t - 0.7) / 0.2); gx = mouthX + (tx - mouthX) * e; gy = mouthY + (ty - mouthY) * e; }
        const bl = ease(t / 0.14); tx += (gx - tx) * bl; ty += (gy - ty) * bl;
        curl = t < 0.22 ? 0 : t < 0.72 ? 1 : 0.2; pel = t < 0.72;
      }
      const [ex, ey, hx, hy] = ik(sx, sy, tx, ty, L1 * sc, L2 * sc, side);
      const a2 = pel ? Math.atan2(hy - ey, hx - ex) : angLerp(Math.atan2(hy - ey, hx - ex), base + m.ar * k, 0.55);          // hands face the way it is going
      const th = m.r * 0.57 * sc, fa = Math.atan2(hy - ey, hx - ex);
      if (FINE) {
        const a1 = Math.atan2(ey - sy, ex - sx), bulge = [(sx + ex) / 2 - Math.sin(a1) * side * th * 0.16, (sy + ey) / 2 + Math.cos(a1) * side * th * 0.16];
        taper([[sx, sy], bulge, [ex, ey], [(ex + hx) / 2, (ey + hy) / 2], [hx, hy]], [th * 1.15, th * 0.74, th * 0.66, th * 0.34, th * 0.42], FLESH, SKIN);
        ctx.strokeStyle = SHINE; ctx.lineWidth = th * 0.12; ctx.globalAlpha *= 0.55; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(bulge[0], bulge[1], ex, ey); ctx.lineTo(hx, hy); ctx.stroke(); ctx.globalAlpha /= 0.55;
        ctx.strokeStyle = SKIN; ctx.lineWidth = Math.max(0.35, th * 0.1); ctx.beginPath();                       // creases at the wrist and forearm
        for (const f of [0.42, 0.72, 0.9]) { const cx2 = ex + (hx - ex) * f, cy2 = ey + (hy - ey) * f, hw = th * 0.2; ctx.moveTo(cx2 - Math.sin(fa) * hw, cy2 + Math.cos(fa) * hw); ctx.lineTo(cx2 + Math.sin(fa) * hw, cy2 - Math.cos(fa) * hw); }
        ctx.stroke();
        horn(ex, ey, Math.atan2(ey - (sy + hy) / 2, ex - (sx + hx) / 2), th * 0.62, side * 0.5, th * 0.34);       // a little spur on the elbow
      } else { ctx.strokeStyle = FLESH; ctx.lineWidth = th * 0.6; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.lineTo(hx, hy); ctx.stroke(); }
      drawHand(m.tool, hx, hy, a2, hs * sc, side, curl, idle * 0.6);
      if (pel) {                                                                          // the pellet: dragged in from where it lay, then carried in the fingers
        const off = hs * sc * 0.75, px = hx + Math.cos(a2) * off, py = hy + Math.sin(a2) * off, e = ease(t / 0.3);
        const qx = t < 0.3 ? m.actX + (px - m.actX) * e : px, qy = t < 0.3 ? m.actY + (py - m.actY) * e : py;
        morsel(qx, qy, m.actF, m.id);
      }
    }
  }
}
// the stinger grows out of the tail like a scorpion's: shrinking jointed segments, a swollen venom sac, and a hooked bone barb
function drawStinger(m, n, fine) {
  const t = n - 1, r = m.r, tr = Math.max(PR[t], r * 0.36), back = PA[t], s = m.id & 1 ? 1 : -1;
  const sway = Math.sin(m.ph * 0.8 + m.id) * 0.14, big = 0.85 + 0.35 * m.sting;
  const root = [PX[t], PY[t]];
  const p1 = at(root[0], root[1], back + s * 0.1 + sway * 0.5, r * 0.95 * big);
  const p2 = at(p1[0], p1[1], back + s * 0.5 + sway, r * 0.78 * big);
  const a3 = back + s * 1.05 + sway * 1.3, sac = at(p2[0], p2[1], a3, r * 0.4 * big);
  const flesh = pal(m.hue, shade(m) - 4), skin = pal(m.hue, shade(m) - 26);
  FLESH = flesh; SKIN = skin; FINE = fine;
  if (!fine) { ctx.strokeStyle = skin; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1, r * 0.34); ctx.beginPath(); ctx.moveTo(root[0], root[1]); ctx.quadraticCurveTo(p1[0], p1[1], sac[0], sac[1]); ctx.stroke(); const q = at(sac[0], sac[1], a3 + s * 0.9, r * 0.7 * big); ctx.lineWidth = Math.max(0.7, r * 0.16); ctx.beginPath(); ctx.moveTo(sac[0], sac[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); return; }
  // two joints, each pinched where it meets the next
  const seg = (a, b, wa, wb) => { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; taper([a, [mx, my], b], [wa * 0.82, (wa + wb) * 0.6, wb * 0.72], flesh, skin); };
  seg(root, p1, tr * 1.25, tr * 0.95);
  seg(p1, p2, tr * 0.98, tr * 0.72);
  // the venom sac: the one part with a bruised violet cast
  const rx = r * 0.4 * big, ry = r * 0.29 * big;
  ctx.fillStyle = flesh; ctx.beginPath(); ctx.ellipse(sac[0], sac[1], rx, ry, a3, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(86,38,78,0.55)'; ctx.fill(); ctx.strokeStyle = skin; ctx.lineWidth = Math.max(0.4, r * 0.08); ctx.stroke();
  ctx.fillStyle = 'rgba(236,222,214,0.4)'; ctx.beginPath(); ctx.ellipse(sac[0] + LX * ry * 0.4, sac[1] + LY * ry * 0.4, rx * 0.3, ry * 0.18, a3, 0, 7); ctx.fill();
  // the barb: curved bone with a dark point, and a small spur on the joint behind it
  const tipRoot = at(sac[0], sac[1], a3, rx * 0.75);
  horn(tipRoot[0], tipRoot[1], a3 + s * 0.2, r * (0.85 + 0.45 * m.sting), s * 1.05, r * 0.27 * big);
  horn(p2[0], p2[1], a3 - s * 1.5, r * 0.42 * big, s * 0.45, r * 0.15);
  horn(p1[0], p1[1], back - s * 1.35, r * 0.34 * big, s * 0.4, r * 0.13);
}
// optional parts: camouflage mottling, jet nozzles that flare when firing
function drawParts(m, n) {
  const t = n - 1, bx = PX[t], by = PY[t], back = PA[t], r = m.r;
  if (m.camo) {                                       // mottled blotches in murky greens over the whole body
    for (let i = 0; i < n; i++) for (let q = 0; q < 3; q++) {
      const a = PA[i] + q * 2.3 + i * 1.7 + m.id, d = PR[i] * (0.25 + 0.45 * ((q * 37 + i * 11 + m.id) % 10) / 10);
      ctx.fillStyle = q & 1 ? `rgba(60,82,40,${0.35 + 0.4 * m.camo})` : `rgba(28,40,34,${0.3 + 0.45 * m.camo})`;
      ctx.beginPath(); ctx.arc(PX[i] + Math.cos(a) * d, PY[i] + Math.sin(a) * d, PR[i] * 0.38, 0, 7); ctx.fill();
    }
  }
  if (m.jet) {
    ctx.fillStyle = '#9fb4c8';
    for (const sd of [-1, 1]) { const a = back + sd * 0.9; ctx.beginPath(); ctx.arc(bx + Math.cos(a) * PR[t] * 0.9, by + Math.sin(a) * PR[t] * 0.9, r * 0.22, 0, 7); ctx.fill(); }
    if (m.jetOn) {                                     // the burst: two flickering streams behind
      for (const sd of [-1, 1]) {
        const a = back + sd * 0.9, ox = bx + Math.cos(a) * PR[t] * 0.9, oy = by + Math.sin(a) * PR[t] * 0.9, L = r * (1.6 + 1.2 * m.jet) * (0.75 + 0.25 * Math.sin(w.t * 40 + sd + m.id)), w2 = r * 0.2;
        ctx.fillStyle = 'rgba(160,190,200,0.55)'; ctx.beginPath(); ctx.moveTo(ox + Math.cos(back + 1.57) * w2, oy + Math.sin(back + 1.57) * w2); ctx.lineTo(ox + Math.cos(back) * L, oy + Math.sin(back) * L); ctx.lineTo(ox - Math.cos(back + 1.57) * w2, oy - Math.sin(back + 1.57) * w2); ctx.closePath(); ctx.fill();
      }
    }
  }
}
// what a bite looks like on the victim: a flash, tooth marks that face the biter, and a red burst when it is killed
function drawBiteFx() {
  ctx.lineCap = 'round';
  for (const m of w.motes) {
    if (m.actK < 2) continue; const t = w.t - m.actT; if (t > 0.5) continue;
    const kill = m.actK === 3, k = kill ? t / 0.5 : (w.t * 3 + m.id * 0.37) % 1, X = m.actX, Y = m.actY, a = Math.atan2(Y - m.y, X - m.x);
    ctx.strokeStyle = `rgba(255,${kill ? 70 : 150},60,${1 - k})`; ctx.lineWidth = kill ? 2.6 : 1.8;
    ctx.beginPath(); ctx.arc(X, Y, 3 + k * (kill ? 16 : 10), 0, 7); ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${0.9 * (1 - k)})`; ctx.lineWidth = 1.3; ctx.beginPath();
    for (let q = -2; q <= 2; q++) { const aa = a + Math.PI + q * 0.38, r0 = 4 + k * 3, r1 = r0 + 3.5; ctx.moveTo(X + Math.cos(aa) * r0, Y + Math.sin(aa) * r0); ctx.lineTo(X + Math.cos(aa) * r1, Y + Math.sin(aa) * r1); }
    ctx.stroke();
    if (kill) {
      ctx.strokeStyle = `rgba(220,40,40,${1 - k})`; ctx.lineWidth = 1.6; ctx.beginPath();
      for (let q = 0; q < 8; q++) { const aa = q * 0.785 + 0.3, r0 = 4 + k * 6, r1 = 8 + k * 20; ctx.moveTo(X + Math.cos(aa) * r0, Y + Math.sin(aa) * r0); ctx.lineTo(X + Math.cos(aa) * r1, Y + Math.sin(aa) * r1); }
      ctx.stroke();
    }
  }
}
// ---------- looks ----------
// Colours of things that live in the earth: chitin, amber, moss, slate, plum, grub pink and bone. The hue gene slides along them, so relatives look related.
const PAL = [[10, 52, 52], [28, 60, 52], [42, 52, 57], [56, 34, 48], [92, 24, 49], [160, 24, 47], [192, 24, 50], [216, 22, 57], [256, 22, 58], [300, 20, 52], [346, 36, 63], [36, 28, 74]];
function toneOf(h01) {
  const x = ((h01 % 1) + 1) % 1 * PAL.length, i = Math.floor(x), f = x - i, a = PAL[i % PAL.length], b = PAL[(i + 1) % PAL.length];
  const dh = ((b[0] - a[0] + 540) % 360) - 180;
  return [(a[0] + dh * f + 360) % 360, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}
function pal(h01, dl = 0, al = 1) { const t = toneOf(h01), l = Math.max(8, Math.min(86, t[2] + dl)); return al < 1 ? `hsla(${t[0] | 0},${t[1] | 0}%,${l | 0}%,${al})` : `hsl(${t[0] | 0},${t[1] | 0}%,${l | 0}%)`; }
const shade = m => { const r = dietRole(m); return (r === HUNTER ? -18 : r === LEAF ? 8 : -3) + (m.id ? ((Math.imul(m.id, 2654435761) >>> 5) % 13) - 6 : 0); };      // each a little darker or paler than its kin       // hunters run dark, leaf eaters soft and bright
// the outline of the whole body as one smooth shape; wid(i) widens or narrows it segment by segment
function hull(n, wid, ruffle, ph) {
  const L = [], R2 = [];
  for (let i = 0; i < n; i++) {
    const w2 = PR[i] * wid * (ruffle ? 1 + ruffle * Math.sin(i * 2.4 + ph) : 1), nx = -Math.sin(PA[i]) * w2, ny = Math.cos(PA[i]) * w2;
    L.push([PX[i] + nx, PY[i] + ny]); R2.push([PX[i] - nx, PY[i] - ny]);
  }
  const t = n - 1;
  ctx.beginPath(); ctx.moveTo(L[0][0], L[0][1]);
  const run = S0 => { for (let i = 1; i < S0.length; i++) { const p = S0[i - 1], q = S0[i]; ctx.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); } ctx.lineTo(S0[S0.length - 1][0], S0[S0.length - 1][1]); };
  run(L);
  ctx.quadraticCurveTo(PX[t] + Math.cos(PA[t]) * PR[t] * wid * 1.5, PY[t] + Math.sin(PA[t]) * PR[t] * wid * 1.5, R2[t][0], R2[t][1]);
  run(R2.slice().reverse());
  const f = PA[0] + Math.PI;
  ctx.bezierCurveTo(R2[0][0] + Math.cos(f) * PR[0] * wid * 1.3, R2[0][1] + Math.sin(f) * PR[0] * wid * 1.3, L[0][0] + Math.cos(f) * PR[0] * wid * 1.3, L[0][1] + Math.sin(f) * PR[0] * wid * 1.3, L[0][0], L[0][1]);
  ctx.closePath();
}
const side = (i, s, k) => [PX[i] - Math.sin(PA[i]) * PR[i] * k * s, PY[i] + Math.cos(PA[i]) * PR[i] * k * s];
function dot(x, y, r) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, 7); }
// one light, from the upper left, for everything in the dish
const LX = -0.58, LY = -0.81;
const HAIRY = 2, STONEWORK = 1.35;     // creature fuzz is drawn from HAIRY in, pebbled walls and detailed tiles from STONEWORK in
const URGENT = new Set(['💢', '☠️', '🤢', '🍽️', '❤️']), ALL_ICONS = 2.2;   // further out than this, only the icons that matter
const KIT = { c: null, m: null, n: 0, PX, PY, PA, PR, pal, sh: 0, t: 0, detail: false, fine: false, hairy: false, film: false };      // what bodies.js is handed
function kit(m, n) { KIT.c = ctx; KIT.m = m; KIT.n = n; KIT.sh = shade(m); KIT.t = w.t; KIT.detail = cam.z >= 0.6; KIT.fine = cam.z >= 0.95; KIT.hairy = cam.z >= HAIRY; KIT.film = director.on; return KIT; }
function drawShadow(m, n) {                              // a dark cushion under each creature, so it stands clear of the floor and of its neighbours
  const dx = m.r * 0.22, dy = m.r * 0.36;
  ctx.translate(dx, dy); bodyShadow(kit(m, n)); ctx.fillStyle = 'rgba(0,0,0,0.44)'; ctx.fill(); ctx.translate(-dx, -dy);
}
// every family wears its own crest, so relatives can be picked out of a crowd at a glance
const crestOf = m => (m.g.look && m.g.look.crest !== undefined ? m.g.look.crest : m.sp ? (m.sp * 5 + 2) % 8 : 0);
function drawCrest(m, n) {
  const c = crestOf(m); if (!c || m.style === 6) return;
  const r = m.r, ch = Math.cos(m.h), sh = Math.sin(m.h), P = (f, l) => [m.x + ch * f * r - sh * l * r, m.y + sh * f * r + ch * l * r];
  const tone = pal(m.accent, 14), line = pal(m.accent, -24);
  ctx.fillStyle = tone; ctx.strokeStyle = line; ctx.lineWidth = Math.max(0.35, r * 0.07); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (c === 1) { ctx.beginPath(); for (let i = 1; i < n; i++) { const a = PA[i], L = PR[i] * 0.55, W2 = PR[i] * 0.22, x = PX[i], y = PY[i]; ctx.moveTo(x - Math.cos(a) * L, y - Math.sin(a) * L); ctx.lineTo(x - Math.sin(a) * W2, y + Math.cos(a) * W2); ctx.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); ctx.lineTo(x + Math.sin(a) * W2, y - Math.cos(a) * W2); ctx.closePath(); } ctx.fill(); ctx.stroke(); }
  else if (c === 2) { FINE = true; for (const s of [1, -1]) taper([P(0.28, s * 0.62), P(0.86, s * 1.2), P(1.62, s * 0.86)], [r * 0.34, r * 0.2, 0.1], '#e6dbbf', '#4a3a24'); }
  else if (c === 3) { for (const k of [-1, 0, 1]) { const p = P(-0.78 - (k ? 0 : 0.28), k * 0.6); ctx.beginPath(); ctx.ellipse(p[0], p[1], r * 0.66, r * 0.17, m.h + k * 0.42 + Math.sin(m.ph + k) * 0.08, 0, 7); ctx.fill(); ctx.stroke(); } }
  else if (c === 4 && n > 1) { const a = side(1, 1, 1.12), b = side(1, -1, 1.12); ctx.strokeStyle = tone; ctx.lineWidth = Math.max(0.8, r * 0.32); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(PX[1] - Math.cos(PA[1]) * r * 0.35, PY[1] - Math.sin(PA[1]) * r * 0.35, b[0], b[1]); ctx.stroke(); }
  else if (c === 5) { ctx.strokeStyle = tone; ctx.lineWidth = Math.max(0.5, r * 0.14); ctx.beginPath(); for (const s of [1, -1]) for (let i = 0; i < n; i++) { const p = side(i, s, 0.52); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); } ctx.stroke(); }
  else if (c === 6) { const a = P(0.74, 0), b = P(0.36, 0.3), d = P(-0.08, 0), e = P(0.36, -0.3); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(d[0], d[1]); ctx.lineTo(e[0], e[1]); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  else if (c === 7) { const t = n - 1, x = PX[t], y = PY[t], a = PA[t]; ctx.beginPath(); for (const k of [-1, 0, 1]) { const L = PR[t] * (k ? 1.1 : 1.55); dot(x + Math.cos(a + k * 0.7) * L, y + Math.sin(a + k * 0.7) * L, Math.max(0.6, r * 0.24)); } ctx.fill(); }
}
// what a fast body trails: pincer cerci, a blade for laying eggs, or three long filaments. All fringed, for rowing through water
function drawTail(m, n) {
  const t = n - 1, sh0 = shade(m), len = m.r * (0.7 + m.fin * 1.5), sw = Math.sin(m.ph * 1.2) * 0.14, a = PA[t] + sw, x = PX[t], y = PY[t], kind = (m.style + m.pat + (m.accent > 0.5 ? 1 : 0)) % 3;
  const dark = pal(m.hue, sh0 - 24), body = pal(m.hue, sh0 - 7);
  FINE = cam.z >= 0.85;
  if (kind === 0) {
    for (const s of [1, -1]) taper([at(x, y, a + s * 0.9, PR[t] * 0.5), at(x, y, a + s * 0.52, len * 0.75), at(x, y, a + s * 0.12, len * 1.2)], [PR[t] * 0.52, PR[t] * 0.34, 0.1], body, dark);
  } else if (kind === 1) {
    taper([[x, y], at(x, y, a, len * 0.7), at(x, y, a + 0.24, len * 1.3), at(x, y, a + 0.5, len * 1.6)], [PR[t] * 0.62, PR[t] * 0.4, PR[t] * 0.22, 0.1], body, dark);
  } else {
    ctx.strokeStyle = dark; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(0.6, m.r * 0.13); ctx.beginPath();
    for (const q of [-1, 0, 1]) { const k = at(x, y, a + q * 0.24, len * 0.8), e = at(k[0], k[1], a + q * 0.55, len * (q ? 0.6 : 0.85)); ctx.moveTo(x, y); ctx.quadraticCurveTo(k[0], k[1], e[0], e[1]); }
    ctx.stroke();
  }
  if (cam.z >= 0.95 && m.fin > 0.4) {                      // swimming hairs
    ctx.strokeStyle = pal(m.accent, 6, 0.8); ctx.lineWidth = Math.max(0.35, m.r * 0.06); ctx.beginPath();
    for (let q = -4; q <= 4; q++) { const p = at(x, y, a + q * 0.13, len * 0.55), e = at(x, y, a + q * 0.17, len * 1.05); ctx.moveTo(p[0], p[1]); ctx.lineTo(e[0], e[1]); }
    ctx.stroke();
  }
}
// the face on top of it all, and what the jaws are doing (faces.js draws it)
const FACE = { c: null, m: null, t: 0, z: 1, skin: '#000', open: 0 };
function face(m) {
  const t = w.t - m.actT; let open = 0;
  if (m.o && m.o[S.OUT.BITE] > 0.3) open = 0.55 + 0.45 * Math.sin(w.t * 16 + m.id * 1.3);
  if (m.actK === 1 && t < 0.9) open = Math.max(open, Math.max(0, 1 - Math.abs(t - (m.arms ? 0.72 : 0.3)) / 0.2));
  if (m.actK >= 2 && t < 0.25) open = Math.max(open, 1 - t * 2);
  if (m.arms === 0 && m.actK === 1 && t < 0.32) {                                         // no arms: the pellet slurps straight in
    const e = ease(t / 0.3); morsel(m.actX + (m.x + Math.cos(m.h) * m.r * 0.95 - m.actX) * e, m.actY + (m.y + Math.sin(m.h) * m.r * 0.95 - m.actY) * e, m.actF, m.id);
  }
  FACE.c = ctx; FACE.m = m; FACE.t = w.t; FACE.z = cam.z; FACE.skin = pal(m.hue, shade(m) - 6); FACE.open = open;
  if (m.gills >= 0.55 && cam.z >= 0.7) {                   // a skin of trapped air along the flanks, the way a water beetle breathes
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.rotate(m.h);
    const pulse = m.wet ? Math.sin(w.t * 6 + m.id) * m.r * 0.08 : 0;
    ctx.fillStyle = m.wet ? 'rgba(214,248,255,0.85)' : 'rgba(196,214,220,0.5)';
    ctx.beginPath();
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) dot((-0.35 - i * 0.36) * m.r, s * (m.r * 0.72 + pulse), m.r * (0.17 - i * 0.025));
    ctx.fill();
    ctx.restore();
  }
  drawFace(FACE);
}
function drawSquiggle(m, dtv) {
  if (cam.z < 0.32) {                                     // far away: a small flat silhouette of its body plan
    drawFarPlan(ctx, m, pal(m.hue, shade(m) + 6)); return;
  }
  m.ph += dtv * (1.5 + m.wfreq * 9) * (0.25 + m.v / m.maxSp);
  const n = m.segs, segLen = m.r * 0.8 * m.lenF;
  // the body follows the trail the head leaves, like a snake, so it never looks like it is sliding sideways
  let tr = m.tr;
  if (tr && Math.hypot(m.x - tr.x[0], m.y - tr.y[0]) > 60) tr = m.tr = null;
  if (!tr) { tr = m.tr = { x: [], y: [] }; for (let k = 1; k <= 48; k++) { tr.x.push(m.x - Math.cos(m.h) * k * 2.5); tr.y.push(m.y - Math.sin(m.h) * k * 2.5); } }
  else if (Math.hypot(m.x - tr.x[0], m.y - tr.y[0]) >= 2.5) { tr.x.unshift(m.x); tr.y.unshift(m.y); if (tr.x.length > 48) { tr.x.pop(); tr.y.pop(); } }
  {
    let cx = m.x, cy = m.y, k = 0; PX[0] = cx; PY[0] = cy;
    for (let i = 1; i < n; i++) {
      let remain = segLen;
      while (remain > 0 && k < tr.x.length) {
        const tx = tr.x[k], ty = tr.y[k], d = Math.hypot(tx - cx, ty - cy);
        if (d <= remain) { remain -= d; cx = tx; cy = ty; k++; } else { cx += (tx - cx) / d * remain; cy += (ty - cy) / d * remain; remain = 0; }
      }
      PX[i] = cx; PY[i] = cy;
    }
    for (let i = 0; i < n - 1; i++) PA[i] = Math.atan2(PY[i + 1] - PY[i], PX[i + 1] - PX[i]);
    PA[n - 1] = n > 1 ? PA[n - 2] : m.h + Math.PI;
    const mv = Math.min(1, m.v / (m.maxSp || 1)), role = dietRole(m), thin = role === HUNTER ? 0.9 : role === LEAF ? 0.34 : 0.7, plump = role === LEAF ? 1.07 : 1;       // hunters come to a point, leaf eaters stay chubby
    for (let i = 0; i < n; i++) {
      const t = n > 1 ? i / (n - 1) : 0;
      PR[i] = m.r * build(i, n) * (1 - m.taper * thin * 0.75 * t) * plump * (1 + 0.04 * Math.sin(w.t * 2.1 + m.id - i * 0.75));       // a slow breath running down the body
      const off = Math.sin(m.ph - i * 0.9) * m.wamp * (m.wet ? 0.55 : 0.02) * PR[i] * (0.25 + 0.75 * mv) * t;   // a swimmer ripples; a crawler mostly holds its line
      PX[i] -= Math.sin(PA[i]) * off; PY[i] += Math.cos(PA[i]) * off;
    }
  }
  const fine = cam.z >= 0.95;                           // the fine detail only once you are close enough to see it
  const hairy = cam.z >= HAIRY;                         // and the fuzz (hairs, thorns, little legs) only close up
  if (ctx.canvas === cv) {                   // legs step by ground actually covered on screen, so feet never skate
    const moved = m.lx === undefined ? 0 : Math.hypot(m.x - m.lx, m.y - m.ly); m.lx = m.x; m.ly = m.y;
    if (moved < 25) m.stride = (m.stride || 0) + Math.min(moved, m.r * 0.55);        // fast-forward must not turn legs into a blur
    if (dtv > 0) m.amp = (m.amp || 0) + (Math.min(1, moved / dtv / 14) - (m.amp || 0)) * Math.min(1, dtv * 9);       // standing still, all feet come down
  }
  if (!w.hill) drawShadow(m, n);
  // up on its legs: the whole body rides clear of whatever it walks on, and the feet reach down to it
  const standing = !m.wet && !(m.fall > 40) && (m.gx || m.gy);
  m.lift = (m.lift || 0) + ((standing ? m.r * 0.6 : 0) - (m.lift || 0)) * Math.min(1, dtv * 8);
  ctx.save(); ctx.translate(-(m.gx || 0) * m.lift, -(m.gy || 0) * m.lift);
  if (w.hill) {                                          // in the hill we see them from the side
    drawSide(kit(m, n)); if (m.job && cam.z >= 0.7) drawSash(m, n); ctx.restore(); return;
  }
  if (m.arms > 0) drawArms(m, n, dtv);
  if (m.limbs > 0) {
    const len = m.r * (0.65 + m.limbLen * 1.35), thick = Math.max(0.9, m.r * 0.3);
    FLESH = pal(m.hue, shade(m) - 9); SKIN = pal(m.hue, shade(m) - 27); FINE = cam.z >= 0.85;
    for (let k = 0; k < m.limbs && (hairy || len * cam.z >= 18); k++) {
      const i = Math.min(n - 1, 1 + Math.floor(k * (n - 1) / m.limbs));
      for (const s of [-1, 1]) {
        const sw2 = Math.sin(m.ph * 1.3 + i * 1.4 + (s > 0 ? 1.6 : 0)), ang = PA[i] + s * (1.5 + sw2 * 0.35);
        const kn = at(PX[i], PY[i], ang, len * 0.62), tip = at(kn[0], kn[1], ang - s * (0.85 + sw2 * 0.3), len * 0.55);
        taper([[PX[i], PY[i]], kn, tip], [thick * 1.15, thick * 0.62, 0.15], FLESH, SKIN);
      }
    }
  }
  if (m.sting) drawStinger(m, n, cam.z >= 0.95);
  else if (m.fin > 0.15 && !hasOwnTail(m.style)) drawTail(m, n);
  if (hairy && m.frill > 0.35) {                           // stiff feeling-hairs along both flanks
    ctx.strokeStyle = pal(m.accent, 12, 0.75); ctx.lineWidth = Math.max(0.35, m.r * 0.06); ctx.beginPath();
    for (const s of [1, -1]) for (let i = 0; i < n; i++) for (let q = -1; q <= 1; q++) { const a = side(i, s, 0.98), out = PR[i] * (0.4 + m.frill * 0.5), g = PA[i] + s * 1.5708 - s * (0.5 - q * 0.35) + Math.sin(m.ph + i + q) * 0.08; ctx.moveTo(a[0], a[1]); ctx.lineTo(a[0] + Math.cos(g) * out, a[1] + Math.sin(g) * out); }
    ctx.stroke();
  }
  if (hairy && m.spikes > 0) {                            // thorns (1: tail only, 2: every other segment, 3: all)
    ctx.fillStyle = pal(m.hue, shade(m) - 28); ctx.beginPath();
    for (let i = m.spikes === 1 ? n - 1 : 1; i < n; i += m.spikes === 2 ? 2 : 1) {
      for (const s of [-1, 1]) { const an = PA[i] + s * 1.5708, bx = PX[i] + Math.cos(an) * PR[i] * 0.75, by = PY[i] + Math.sin(an) * PR[i] * 0.75, L = PR[i] * (0.55 + m.spikes * 0.2), w2 = PR[i] * 0.26;
        ctx.moveTo(bx + Math.cos(PA[i]) * w2, by + Math.sin(PA[i]) * w2); ctx.lineTo(bx + Math.cos(an) * L + Math.cos(PA[i]) * L * 0.45, by + Math.sin(an) * L + Math.sin(PA[i]) * L * 0.45); ctx.lineTo(bx - Math.cos(PA[i]) * w2, by - Math.sin(PA[i]) * w2); }
    }
    ctx.fill();
  }
  drawBodyPlan(kit(m, n));
  if (m.job && cam.z >= 0.7) drawSash(m, n);
  if (m.sting || m.camo || m.jet) drawParts(m, n);
  if (hairy && m.ant > 0) {                                // thin curved feelers; some are forked
    ctx.strokeStyle = pal(m.hue, shade(m) + 14); ctx.lineWidth = Math.max(0.45, m.r * 0.09); ctx.lineCap = 'round'; ctx.beginPath();
    for (let k = 0; k < m.ant; k++) {
      const s = m.ant === 1 ? (m.id & 1 ? 1 : -1) : (k / (m.ant - 1) - 0.5) * 2, ang = m.h + s * 0.62 + Math.sin(m.ph * 0.8 + k) * 0.2, L = m.r * 2;
      const sx = m.x + Math.cos(m.h + s * 0.3) * m.r * 0.8, sy = m.y + Math.sin(m.h + s * 0.3) * m.r * 0.8, ex = m.x + Math.cos(ang) * L, ey = m.y + Math.sin(ang) * L, bx = ex + Math.cos(ang + s * 0.9) * m.r * 0.55, by = ey + Math.sin(ang + s * 0.9) * m.r * 0.55;
      ctx.moveTo(sx, sy); ctx.quadraticCurveTo(ex, ey, bx, by);
      if (m.id % 3 === 0) { ctx.moveTo(ex, ey); ctx.lineTo(ex + Math.cos(ang - s * 0.5) * m.r * 0.6, ey + Math.sin(ang - s * 0.5) * m.r * 0.6); }
    }
    ctx.stroke();
  }
  if (fine) drawCrest(m, n);
  face(m);
  ctx.restore();
}
// a town worker wears its job's colour as a sash just behind the head
function drawSash(m, n) {
  if (n < 2) return;
  const a = PA[0], x = PX[0] * 0.3 + PX[1] * 0.7, y = PY[0] * 0.3 + PY[1] * 0.7, r = PR[1], sx = -Math.sin(a) * r * 0.86, sy = Math.cos(a) * r * 0.86, bx = Math.cos(a) * r * 0.34, by = Math.sin(a) * r * 0.34;
  ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + sx, y + sy); ctx.quadraticCurveTo(x + bx, y + by, x - sx, y - sy);
  ctx.strokeStyle = 'rgba(10,10,8,0.75)'; ctx.lineWidth = Math.max(1.4, r * 0.46); ctx.stroke(); ctx.strokeStyle = JOBS[m.job].color; ctx.lineWidth = Math.max(0.9, r * 0.28); ctx.stroke(); ctx.lineCap = 'butt';
}
// an animal's build, laid over every body plan: a head, a pinched neck, a deep chest, then hips running out into a tail
const BUILD = new Map();
function build(i, n) {
  let b = BUILD.get(n);
  if (!b) { b = n < 3 ? [1.02, 0.86] : n === 3 ? [0.98, 1.2, 0.66] : Array.from({ length: n }, (_, k) => { if (k === 0) return 0.98; if (k === 1) return 0.76; const t = (k - 2) / (n - 3); return 1.26 - 0.7 * Math.pow(t, 1.25) + (k === n - 2 && n > 5 ? 0.08 : 0); }); BUILD.set(n, b); }
  return b[i];
}
// walls are pebbles, farms are tilled soil with sprouts, nests are woven rings, granaries are clay pots
function drawTile(t, x, y, h, stored, woven) {
  const c = CELL;
  if (t === 2 && w.hill && !woven) {                      // a fungus bed: dark compost on the floor with caps standing up out of it
    ctx.fillStyle = '#3d2a1b'; ctx.beginPath(); ctx.ellipse(x + c / 2, y + c, c * 0.62, 3.6, 0, Math.PI, 0); ctx.fill();
    for (let k = 0; k < 3; k++) {
      const px = x + 2.5 + k * 4.2 + (h * (k + 2)) % 3, tall = 3.5 + (h * (k + 5)) % 5, sway = ((h + k) % 3 - 1) * 0.8, py = y + c - 2 - tall;
      ctx.strokeStyle = '#d9cbaa'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(px, y + c - 1); ctx.lineTo(px + sway, py); ctx.stroke();
      ctx.fillStyle = (h + k) % 4 === 0 ? '#c96f52' : '#c2a15c'; ctx.beginPath(); ctx.ellipse(px + sway, py, 2.7, 2.1, 0, Math.PI, 0); ctx.fill();
    }
    return;
  }
  if (woven && t === 1) { wallKnot(ctx, x, y, c, h, cam.z >= STONEWORK); return; }
  if (woven && t === 2) { mossBed(ctx, x, y, c, h, cam.z >= STONEWORK); return; }
  if (cam.z < STONEWORK) {                               // from further off: walls join into clean lines, the rest sits quietly inside
    if (t === 1) { ctx.fillStyle = '#6c6e66'; ctx.fillRect(x - 0.2, y - 0.2, c + 0.4, c + 0.4); if (cam.z >= 0.5) { ctx.fillStyle = 'rgba(220,220,200,0.2)'; ctx.fillRect(x, y, c, 2.2); } return; }
    if (t === 2) { ctx.fillStyle = 'rgba(92,74,48,0.6)'; ctx.fillRect(x + 0.8, y + 0.8, c - 1.6, c - 1.6); if (cam.z >= 0.75) { ctx.fillStyle = 'rgba(138,164,96,0.8)'; ctx.fillRect(x + 4, y + 4, 2.4, 2.4); ctx.fillRect(x + c - 6.4, y + c - 6.4, 2.4, 2.4); } return; }
    if (t === 3) { ctx.strokeStyle = 'rgba(176,142,96,0.9)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x + c / 2, y + c / 2, c * 0.32, 0, 7); ctx.stroke(); return; }
    ctx.fillStyle = STC[t]; ctx.beginPath(); ctx.arc(x + c / 2, y + c / 2, c * 0.42, 0, 7); ctx.fill(); return;
  }
  if (t === 1) {
    const j = k => ((h * (k + 3)) % 7) / 7 * 2.6;
    ctx.fillStyle = h % 3 === 0 ? '#575a55' : h % 3 === 1 ? '#63625a' : '#4f5453';
    ctx.beginPath(); ctx.moveTo(x + j(1), y + 3 + j(2)); ctx.lineTo(x + 4 + j(3), y + j(4) * 0.4); ctx.lineTo(x + c - 3 - j(5), y + j(6) * 0.4); ctx.lineTo(x + c, y + 4 + j(7)); ctx.lineTo(x + c - j(8) * 0.6, y + c - 3); ctx.lineTo(x + c - 5, y + c); ctx.lineTo(x + 3 + j(9), y + c); ctx.lineTo(x, y + c - 4 - j(10)); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#2b2d2a'; ctx.lineWidth = 0.9; ctx.stroke();
    ctx.strokeStyle = 'rgba(190,188,170,0.28)'; ctx.beginPath(); ctx.moveTo(x + 3, y + 5 + j(2)); ctx.quadraticCurveTo(x + 4, y + 3, x + 8 + j(5), y + 2.5); ctx.stroke();
  } else if (t === 2) {
    ctx.fillStyle = 'rgba(74,58,40,0.72)'; ctx.fillRect(x, y, c, c);
    ctx.strokeStyle = 'rgba(44,33,22,0.9)'; ctx.lineWidth = 1.2; ctx.beginPath(); for (let k = 3; k < c; k += 5) { ctx.moveTo(x, y + k); ctx.lineTo(x + c, y + k); } ctx.stroke();
    ctx.strokeStyle = '#7e9558'; ctx.lineWidth = 0.9; ctx.beginPath(); for (let k = 0; k < 2; k++) { const px = x + 3 + (h * (k + 2)) % 9, py = y + 4 + k * 6; ctx.moveTo(px, py + 2); ctx.lineTo(px, py - 1); ctx.lineTo(px - 2, py - 3); ctx.moveTo(px, py - 1); ctx.lineTo(px + 2, py - 3); } ctx.stroke();
  } else if (t === 3) {
    ctx.strokeStyle = '#7b6143'; ctx.lineWidth = 1.1; ctx.beginPath(); for (let k = 0; k < 5; k++) { const a = (h + k * 13) % 63 / 10; ctx.moveTo(x + c / 2 + Math.cos(a) * (c * 0.46 - k % 2 * 1.5), y + c / 2 + Math.sin(a) * (c * 0.46 - k % 2 * 1.5)); ctx.arc(x + c / 2, y + c / 2, c * 0.46 - k % 2 * 1.5, a, a + 2.2); } ctx.stroke();
    ctx.fillStyle = 'rgba(120,96,66,0.35)'; ctx.beginPath(); ctx.arc(x + c / 2, y + c / 2, c * 0.26, 0, 7); ctx.fill();
  } else {
    ctx.fillStyle = '#6d5a3c'; ctx.beginPath(); ctx.arc(x + c / 2, y + c / 2, c * 0.46, 0, 7); ctx.fill(); ctx.strokeStyle = '#33291b'; ctx.lineWidth = 1.2; ctx.stroke();
    const f = Math.min(1, stored / 150); ctx.fillStyle = '#221b12'; ctx.beginPath(); ctx.arc(x + c / 2, y + c / 2, c * 0.3, 0, 7); ctx.fill();
    if (f > 0.03) { ctx.fillStyle = '#b79c5e'; ctx.beginPath(); ctx.arc(x + c / 2, y + c / 2, c * 0.28 * Math.sqrt(f), 0, 7); ctx.fill(); }
  }
}
// plant food is little leaf sprigs, meat is soft chunks. Only what is on screen is drawn.
function drawFood() {
  const x0 = cam.x - W / 2 / cam.z - 6, x1 = cam.x + W / 2 / cam.z + 6, y0 = cam.y - H / 2 / cam.z - 6, y1 = cam.y + H / 2 / cam.z + 6, near = cam.z >= 0.75;
  const seen = [];
  for (const f of w.food) if (!f.dead && f.x > x0 && f.x < x1 && f.y > y0 && f.y < y1) seen.push(f);
  ctx.fillStyle = '#73e7bb';
  ctx.beginPath();
  for (const f of seen) if (f.k === ALGAE) {
    ctx.moveTo(f.x + 2.4, f.y);
    ctx.arc(f.x, f.y, 2.4, 0, Math.PI * 2);
    if (near) {
      ctx.moveTo(f.x - 1, f.y - 2);
      ctx.arc(f.x - 2.7, f.y - 2, 1.7, 0, Math.PI * 2);
      ctx.moveTo(f.x + 3.8, f.y + 1.8);
      ctx.arc(f.x + 2.5, f.y + 1.8, 1.3, 0, Math.PI * 2);
    }
  }
  ctx.fill();
  if (!near) { for (const k of [0, 1]) { ctx.fillStyle = k ? '#9c5a4c' : '#7f9962'; for (const f of seen) if (f.k === k) ctx.fillRect(f.x - 1.7, f.y - 1.7, 3.4, 3.4); } ctx.fillStyle = '#f0c24a'; for (const f of seen) if (f.k === 0 && f.e > 30) ctx.fillRect(f.x - 3, f.y - 3, 6, 6); return; }
  const hs = f => ((f.x * 7.3 + f.y * 13.1) & 1023);
  // plants are leaf sprigs: pointed leaves and a stem, and nothing round-with-a-dot that could pass for a little animal
  const leaf = (x, y, a, len, wid) => { const c = Math.cos(a), s = Math.sin(a), tx = x + c * len, ty = y + s * len, mx = x + c * len * 0.5, my = y + s * len * 0.5; ctx.moveTo(x, y); ctx.quadraticCurveTo(mx - s * wid, my + c * wid, tx, ty); ctx.quadraticCurveTo(mx + s * wid, my - c * wid, x, y); };
  const leaves = (f, each) => { const q = hs(f) % 3, a = hs(f) / 160, n = q === 0 ? 2 : 3; for (let k = 0; k < n; k++) each(f.x, f.y, a + k * (q === 0 ? 2.5 : q === 1 ? 2.094 : 0.95), q === 2 && k !== 1 ? 2.8 : 3.4, 1.35); };
  ctx.fillStyle = '#6f8c50'; ctx.beginPath(); for (const f of seen) if (f.k === 0) leaves(f, leaf); ctx.fill();
  if (cam.z >= 1.3) { ctx.strokeStyle = 'rgba(184,204,140,0.65)'; ctx.lineWidth = 0.34; ctx.beginPath(); for (const f of seen) if (f.k === 0) leaves(f, (x, y, a, len) => { ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * len * 0.78, y + Math.sin(a) * len * 0.78); }); ctx.stroke(); }
  for (const f of seen) if (f.k === 0 && f.e > 30) { disc(f.x, f.y, 6.4, 'rgba(244,200,80,0.22)'); disc(f.x, f.y, 3.7, '#e8b63c'); disc(f.x - 1.1, f.y - 1.2, 1.2, '#fff2c0'); }
  // meat is a soft lumpy chunk with a streak of fat through it
  ctx.fillStyle = '#8c443b'; ctx.beginPath();
  for (const f of seen) if (f.k === 1) {
    const a = hs(f) / 160, pt = k => { const d = 2.1 + ((hs(f) >> k) & 3) * 0.42; return [f.x + Math.cos(a + k * 1.047) * d * 1.15, f.y + Math.sin(a + k * 1.047) * d * 0.9]; };
    let p = pt(5), q = pt(0); ctx.moveTo((p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
    for (let k = 0; k < 6; k++) { p = pt(k); q = pt((k + 1) % 6); ctx.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); }
  }
  ctx.fill();
  ctx.strokeStyle = 'rgba(214,168,150,0.7)'; ctx.lineWidth = 0.55; ctx.beginPath();
  for (const f of seen) if (f.k === 1) { const a = hs(f) / 160, c = Math.cos(a), s = Math.sin(a); ctx.moveTo(f.x - c * 1.7 - s * 0.4, f.y - s * 1.7 + c * 0.4); ctx.quadraticCurveTo(f.x + s * 1.3, f.y - c * 1.3, f.x + c * 1.8, f.y + s * 1.8); }
  ctx.stroke();
}
let floorArt = null, floorWorld = null;
const FLOORS = {
  lagoon: ['#213f32', '#486e4f', '#84906a', '#bfae78'],
  garden: ['#343429', '#405236', '#52673e', '#8b8150'],
  barrens: ['#47312a', '#704832', '#8a6445', '#b89658'],
  maze: ['#292536', '#3c3548', '#59506a', '#9c88a7'],
  kingdoms: ['#302e37', '#42424b', '#5c575f', '#a69d9c'],
  hunting: ['#2b332b', '#414834', '#5a5939', '#9a8d58'],
  swarm: ['#302139', '#483047', '#5b475a', '#9c6d82'],
  winter: ['#263744', '#3d5365', '#526d7e', '#99b5bf'],
  keepers: ['#3d302a', '#544133', '#6c533b', '#aa8960'],
  city: ['#282c2b', '#3e4240', '#575750', '#89867a'],
  wild: ['#293530', '#36463b', '#526453', '#86907a'],
};
function dishFloor(world) {                                     // painted one time into a spare canvas, then just stamped each frame
  const SZ = 900, c = document.createElement('canvas'); c.width = c.height = SZ;
  const g = c.getContext('2d'), h = SZ / 2;
  let s = 91; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  g.save(); g.beginPath(); g.arc(h, h, h, 0, 7); g.clip();
  const [stone, shade, rise, edge] = FLOORS[world.habitat] || FLOORS.wild;
  g.fillStyle = stone; g.fillRect(0, 0, SZ, SZ);
  for (let i = 0; i < 12; i++) {
    const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * h;
    const x = h + Math.cos(a) * d, y = h + Math.sin(a) * d;
    const scale = 50 + rnd() * 120, phase = rnd() * 7;
    for (let j = 3; j > 0; j--) {
      g.beginPath();
      for (let k = 0; k <= 80; k++) {
        const theta = k / 80 * Math.PI * 2;
        const r = scale * j * 0.48 * (1 + 0.16 * Math.sin(theta * 3 + phase) + 0.09 * Math.cos(theta * 5 - phase));
        const px = x + Math.cos(theta) * r, py = y + Math.sin(theta) * r * 0.64;
        if (k === 0) g.moveTo(px, py); else g.lineTo(px, py);
      }
      g.closePath();
      g.globalAlpha = 0.23; g.fillStyle = j === 3 ? shade : rise; g.fill();
      g.globalAlpha = 0.20; g.strokeStyle = edge; g.lineWidth = 0.9; g.stroke();
    }
  }
  g.globalAlpha = 1;
  for (let i = 0; i < 2200; i++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * h; g.fillStyle = rnd() < 0.72 ? `rgba(170,176,150,${0.03 + rnd() * 0.09})` : `rgba(0,0,0,${0.1 + rnd() * 0.18})`; g.beginPath(); g.arc(h + Math.cos(a) * d, h + Math.sin(a) * d, 0.4 + rnd() * rnd() * 2.2, 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(150,162,128,0.07)'; g.lineWidth = 1;
  for (let i = 0; i < 60; i++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * (h - 20), x = h + Math.cos(a) * d, y = h + Math.sin(a) * d; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + rnd() * 30 - 15, y + rnd() * 30 - 15, x + rnd() * 40 - 20, y + rnd() * 40 - 20, x + rnd() * 50 - 25, y + rnd() * 50 - 25); g.stroke(); }
  const v = g.createRadialGradient(h, h, h * 0.55, h, h, h); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.42)'); g.fillStyle = v; g.fillRect(0, 0, SZ, SZ);
  g.restore(); return c;
}
// eggs lie where they were laid; they wobble when close to hatching, and nest eggs sit on straw
function drawEggs(carried) {
  const x0 = cam.x - W / 2 / cam.z - 10, x1 = cam.x + W / 2 / cam.z + 10, y0 = cam.y - H / 2 / cam.z - 10, y1 = cam.y + H / 2 / cam.z + 10, near = cam.z >= 0.75;
  for (const e of w.eggs) {
    const b = e.c ? w.byId.get(e.c) : null; if (!!b !== carried) continue;
    let ex = e.x, ey = e.y;
    if (b) { const off = ((e.m.id % 3) - 1) * b.r * 0.5; ex = b.x - Math.cos(b.h) * b.r * 1.05 - Math.sin(b.h) * off; ey = b.y - Math.sin(b.h) * b.r * 1.05 + Math.cos(b.h) * off; }
    if (ex < x0 || ex > x1 || ey < y0 || ey > y1) continue;
    const m = e.m, r = 2.1 + m.r * 0.3, soon = e.t < 2.5 ? Math.sin(w.t * 18 + m.id) * 0.28 : 0, a = (m.id % 31) / 5 + soon;
    if (near && e.nest) { ctx.strokeStyle = 'rgba(150,120,80,0.8)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(ex, ey, r * 1.5, 0, 7); ctx.stroke(); }
    ctx.fillStyle = pal(m.hue, 20); ctx.beginPath(); ctx.ellipse(ex, ey, r * 1.18, r * 0.88, a, 0, 7); ctx.fill();
    if (near) { ctx.strokeStyle = pal(m.hue, -22); ctx.lineWidth = 0.55; ctx.stroke(); ctx.fillStyle = pal(m.hue, -14, 0.8); ctx.beginPath(); for (let q = 0; q < 3; q++) dot(ex + Math.cos(a + q * 2.3) * r * 0.45, ey + Math.sin(a + q * 2.3) * r * 0.4, r * 0.15); ctx.fill(); ctx.fillStyle = 'rgba(244,240,225,0.7)'; ctx.beginPath(); ctx.arc(ex - r * 0.35, ey - r * 0.35, r * 0.18, 0, 7); ctx.fill(); }
  }
}
// a parasite at its drink: a thin pulsing vein to its host
function drawLeech() {
  for (const m of w.motes) {
    if (!m.para || w.t - m.leechT > 0.4) continue; const h = w.byId.get(m.leechId); if (!h) continue;
    const mx = (m.x + h.x) / 2 + Math.sin(w.t * 9 + m.id) * 2.2, my = (m.y + h.y) / 2 + Math.cos(w.t * 7 + m.id) * 2.2;
    ctx.strokeStyle = 'rgba(170,56,62,0.85)'; ctx.lineWidth = 1.1 + 0.5 * Math.sin(w.t * 11 + m.id); ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.quadraticCurveTo(mx, my, h.x, h.y); ctx.stroke();
  }
}
// the two sides are told apart by the colour of what they build, and by name
function drawKeeps(rm) {
  if (cam.z < 1.1) { ctx.font = 'bold 30px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,0.65)'; for (const s of rm.sides) if (s) { ctx.strokeText(s.name, s.x, s.y - 118); ctx.fillStyle = s.color; ctx.fillText(s.name, s.x, s.y - 118); } }
}
// the glass, as a path for whatever shape the dish is
const glassCache = {};
function glassPath(id) {
  if (glassCache[id]) return glassCache[id];
  const p = new Path2D();
  if (id === 'circle') p.arc(0, 0, R, 0, Math.PI * 2);
  else for (const ring of S.shapeRings(id)) { ring.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); p.closePath(); }
  return (glassCache[id] = p);
}
// each town's home ground, ringed in its family's colour (grey and dashed once nobody lives there)
function drawBorders() {
  if (!w.towns) return;
  const hw = W / 2 / cam.z, hh = H / 2 / cam.z, near = cam.z >= 0.5;
  for (const t of w.towns) {
    if (t.k || Math.abs(t.x - cam.x) > hw + t.r + 40 || Math.abs(t.y - cam.y) > hh + t.r + 40) continue;
    const sp = w.species.get(t.sp), live = t.pop > 0 && sp, hue = live ? townHue(w, t) : null, R0 = t.r + 16;
    if (w.hill) { drawLining(ctx, w, t.x, t.y, R0, !live ? '' : hue === null ? pal(sp.hue, 12, 0.8) : `hsla(${hue},56%,60%,0.8)`, t.i, live); continue; }
    if (live) {                                            // the hollow of the nest: bedding, tinted by whose it is
      disc(t.x, t.y, R0, 'rgba(112,88,54,0.2)');
      disc(t.x, t.y, R0 * 0.82, hue === null ? pal(sp.hue, 4, 0.12) : `hsla(${hue},34%,34%,0.2)`);
      disc(t.x, t.y, R0 * 0.55, 'rgba(30,20,12,0.18)');
    }
    rim(ctx, t.x, t.y, R0, t.i, !live ? '' : hue === null ? pal(sp.hue, 12, 0.85) : `hsla(${hue},50%,62%,0.85)`, live, near);
  }
}
function drawCrack(x, y, i, hp, hit) {
  const n = hp < 60 ? 3 : hp < 130 ? 2 : 1, j = hit ? Math.sin(performance.now() / 22) * 1.2 : 0;
  ctx.strokeStyle = hit ? 'rgba(255,236,190,0.95)' : 'rgba(12,10,8,0.85)'; ctx.lineWidth = hit ? 1.5 : 1;
  ctx.beginPath();
  for (let k = 0; k < n; k++) { const a = (i * 7 + k * 23) % 10, b = (i * 3 + k * 11) % 9; ctx.moveTo(x + 2 + a + j, y + 1); ctx.lineTo(x + 3 + b, y + 5 + k); ctx.lineTo(x + 9 - b * 0.4 + j, y + 8); ctx.lineTo(x + 4 + a * 0.7, y + CELL - 1); }
  ctx.stroke();
}
// ---------- the things only one world has (see features.js) ----------
const spread = (n, r, seed) => Array.from({ length: n }, (_, k) => { const a = k * 2.39996 + seed, d = Math.sqrt((k + 0.5) / n) * r; return [Math.cos(a) * d, Math.sin(a) * d, ((k * 37 + seed * 11) % 17) / 17]; });
function disc(x, y, r, fill) { ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
// a queen carries a soft light about her
function drawQueens() {
  if (!w.realms) return;
  const t = performance.now() / 1000;
  for (const s of w.realms.sides) {
    const k = s && s.king ? w.byId.get(s.king) : null; if (!k || k.dead) continue;
    const r = k.r * (2.5 + 0.25 * Math.sin(t * 2)); const g = ctx.createRadialGradient(k.x, k.y, k.r * 0.8, k.x, k.y, r); g.addColorStop(0, s.color + 'aa'); g.addColorStop(1, s.color + '00');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(k.x, k.y, r, 0, 7); ctx.fill();
  }
}
let dtv = 0.016;
// Smoothness. The scenery and each creature are drawn onto pictures of their own and stamped onto the screen.
// Only a share of them is redrawn each frame, so a full hill costs a phone little more than a quiet one.
const scene = document.createElement('canvas'), sceneCtx = scene.getContext('2d');
let frameNo = 0, sceneKey = '', seenNow = 0, share = 1, holding = false, crowd = 0, spent = 0;
const SPRITES = new WeakMap();
// Every creature is the same fully drawn animal at every zoom. In a crowd each one is painted once per walking pose,
// then slid and turned into place every frame, so it moves smoothly and costs a phone very little.
function stampCreature(m, dtv) {
  seenNow++;
  let p = SPRITES.get(m);
  if (!p) SPRITES.set(m, p = { x: m.x, y: m.y, h: m.h, side: 0, walk: 0, f: [] });
  // the hill moves in small steps; the picture glides between them
  const dx = m.x - p.x, dy = m.y - p.y, ease = dx * dx + dy * dy > 1600 ? 1 : Math.min(1, dtv * 14);
  p.x += dx * ease; p.y += dy * ease; p.walk += Math.min(Math.hypot(dx, dy) * ease, m.r * 0.3);
  p.h += Math.atan2(Math.sin(m.h - p.h), Math.cos(m.h - p.h)) * Math.min(1, dtv * 10);
  const ch = Math.cos(p.h), sw = Math.sin(p.h), lean = (m.gx || 0) * sw - (m.gx || m.gy ? m.gy || 0 : 1) * ch;
  if (!w.hill) p.side = -1; else if (!p.side || Math.abs(lean) > 0.45) p.side = lean > 0 ? 1 : -1;      // it only turns over when it means it
  const live = () => { ctx.save(); ctx.translate(p.x - m.x, p.y - m.y); drawSquiggle(m, dtv); ctx.restore(); };
  const own = m.id === selId || (w.steer && w.steer.id === m.id);
  if (own || crowd <= 22 || cam.z * dpr > 3.2 || cam.z < 0.32) { live(); return; }      // only a few on screen: draw each one fresh
  const s = Math.pow(1.35, Math.ceil(Math.log(cam.z * dpr) / Math.log(1.35))), i = Math.floor(p.walk / (m.r * 0.55)) & 3;
  let f = p.f[i];
  if (spent < 4 && (!f || f.s !== s || Math.abs(f.r - m.r) > m.r * 0.08 || f.job !== m.job || frameNo - f.born > 300)) { const t0 = performance.now(); f = p.f[i] = paintPose(m, i, s, f); spent += performance.now() - t0; }
  f = f || p.f.find(Boolean);
  if (!f) { live(); return; }
  ctx.save(); ctx.transform(ch, sw, sw * p.side, -ch * p.side, p.x, p.y); ctx.drawImage(f.c, -f.back, -f.up, f.w, f.h); ctx.restore();
}
// one walking pose, painted facing right and standing level
function paintPose(m, i, s, old) {
  const r = m.r, back = r * (0.8 * m.lenF * (m.segs - 1) + 3.5) + 3, front = r * 4.6 + 3, up = r * 4.8 + 3, down = r * 2.6 + 3;
  const c = old ? old.c : document.createElement('canvas'); c.width = Math.ceil((back + front) * s); c.height = Math.ceil((up + down) * s);
  const g = c.getContext('2d'); g.setTransform(s, 0, 0, s, back * s, up * s); g.textAlign = 'center'; g.textBaseline = 'middle';
  const was = { x: m.x, y: m.y, h: m.h, gx: m.gx, gy: m.gy, wet: m.wet, fall: m.fall, tr: m.tr, stride: m.stride, amp: m.amp, lift: m.lift, fside: m.fside, aimK: m.aimK };
  const tr = { x: [], y: [] }; for (let k = 1; k <= 48; k++) { tr.x.push(-k * 2.5); tr.y.push(0); }
  Object.assign(m, { x: 0, y: 0, h: 0, gx: 0, gy: w.hill ? 1 : 0, wet: false, fall: 0, tr, stride: i * r * 0.55, amp: 1, lift: w.hill && !was.wet ? r * 0.6 : 0, fside: -1, aimK: 0 });
  const main = ctx; ctx = g;
  try { drawSquiggle(m, 0); } finally { ctx = main; Object.assign(m, was); }
  return { c, s, r, job: m.job, born: frameNo + (m.id % 90), back, up, w: c.width / s, h: c.height / s };
}
function draw() {
  frameNo++; spent = 0;
  const shaking = shake > 0.02, key = `${cam.x.toFixed(1)} ${cam.y.toFixed(1)} ${cam.z.toFixed(4)} ${W} ${H} ${dpr}`;
  if (shaking || key !== sceneKey || (frameNo % 8 === 0 && !holding) || painting) {
    sceneKey = key;
    if (scene.width !== cv.width || scene.height !== cv.height) { scene.width = cv.width; scene.height = cv.height; }
    const main = ctx; ctx = sceneCtx; try { drawScene(); } finally { ctx = main; }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(scene, 0, 0);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(cam.z, cam.z); ctx.translate(-cam.x, -cam.y);
  drawLife();
}
function drawScene() {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#080b0a'; ctx.fillRect(0, 0, W, H);
  if (shake > 0.02) { ctx.translate((Math.random() - 0.5) * 14 * shake, (Math.random() - 0.5) * 14 * shake); shake *= 0.9; }
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(cam.z, cam.z); ctx.translate(-cam.x, -cam.y);
  // the hill: sky, then the tunnels, the water in them, and the earth around them
  const glass = hillPath();
  ctx.save(); ctx.clip(glass);
  drawBackdrop(ctx, w);
  if (performance.now() - ovT > 200) { updOverlay(); ovT = performance.now(); }
  ctx.imageSmoothingEnabled = true; ctx.drawImage(ov, -R, -R, GN * CELL, GN * CELL);
  drawWater(ctx, w); drawEarth(ctx, w); drawGrowth(ctx, w); drawSurface(ctx, w); drawPlaces(ctx, w);
  if (layers.land) { drawBorders(); drawCities(ctx, w); }
  ctx.restore();
  ctx.strokeStyle = '#2a1c12'; ctx.lineWidth = 7; ctx.lineJoin = 'round'; ctx.stroke(glass); ctx.strokeStyle = 'rgba(220,190,140,0.28)'; ctx.lineWidth = 1.5; ctx.stroke(glass);
  // structures
  const x0 = Math.max(0, Math.floor((cam.x - W / 2 / cam.z + R) / CELL)), x1 = Math.min(GN - 1, Math.floor((cam.x + W / 2 / cam.z + R) / CELL));
  const y0 = Math.max(0, Math.floor((cam.y - H / 2 / cam.z + R) / CELL)), y1 = Math.min(GN - 1, Math.floor((cam.y + H / 2 / cam.z + R) / CELL));
  for (let gy = y0; gy <= y1; gy++) for (let gx = x0; gx <= x1; gx++) {
    const t = w.st[gy * GN + gx]; if (t === 0 || t === 255 || t === 5) continue;
    const own = w.realms && t === 1 ? w.own[gy * GN + gx] : 0, s = own && w.realms.sides.find(s => s && s.ln === own);
    if (t === 1 && !w.own[gy * GN + gx] && gy >= 22) continue;          // bare rock is painted with the earth
    drawTile(t, gx * CELL - R, gy * CELL - R, gx * 31 + gy * 17, w.store[gy * GN + gx], !w.realms && w.own[gy * GN + gx] > 0);
    if (s) { ctx.globalAlpha = 0.45; ctx.fillStyle = s.color; ctx.beginPath(); ctx.arc(gx * CELL - R + CELL / 2, gy * CELL - R + CELL / 2, CELL * 0.55, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
    if (t === 1 && cam.z >= 0.8) { const i = gy * GN + gx, hp = w.hp[i], hit = w.crack && w.crack[0] === i && w.t - w.crack[1] < 0.5;
      if ((hp < 130 && cam.z >= STONEWORK) || (hit && hp < 255)) drawCrack(gx * CELL - R, gy * CELL - R, i, hp, hit);
      else if (hp < 130) { ctx.fillStyle = 'rgba(6,8,6,0.4)'; ctx.fillRect(gx * CELL - R, gy * CELL - R, CELL, CELL); } }      // from further off a weak stone just looks darker
  }
  ctx.globalAlpha = 1;
  if (w.realms) drawKeeps(w.realms);
  if (layers.land) drawLandmarks(ctx, w);
  drawFood();
  drawEggs(false);
  ctx.restore();
}
function drawLife() {
  // motes
  const nowMs = performance.now(), showG = layers.icons && cam.z >= 1.25;
  const vx0 = cam.x - W / 2 / cam.z - 40, vx1 = cam.x + W / 2 / cam.z + 40, vy0 = cam.y - H / 2 / cam.z - 40, vy1 = cam.y + H / 2 / cam.z + 40;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  drawShells(ctx, w, false, cam.z);
  for (const m of w.motes) {
    if (m.x < vx0 - 80 || m.x > vx1 + 80 || m.y < vy0 - 80 || m.y > vy1 + 80) continue;     // off screen: nothing to draw (keeps phones smooth)
    if (spot) ctx.globalAlpha = m.sp === spot ? 1 : 0.28; else if (m.lurk && m.id !== selId) ctx.globalAlpha = 0.5;      // lying in wait
        stampCreature(m, dtv);
    drawPellet(ctx, m, cam.z);
    if (cam.z >= 0.8) drawMarkings(ctx, m);
    if (spot && m.sp === spot) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6 / cam.z + 0.5; ctx.beginPath(); ctx.arc(m.x, m.y, m.r * 2.2 + 4 + Math.sin(nowMs / 250) * 1.5, 0, 7); ctx.stroke(); }
    ctx.globalAlpha = 1;
    if (m.x < vx0 || m.x > vx1 || m.y < vy0 || m.y > vy1) continue;
    if (layers.ripple) {      // optional: coloured ripples when a mote releases a smell, and a thread between pod-mates
      if (m.pod && m.id < m.pod) { const po = w.byId.get(m.pod); if (po) { ctx.strokeStyle = '#ffe14d70'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(po.x, po.y); ctx.stroke(); } }
      for (let k = 0; k < 3; k++) { const e = m.o[S.OUT.EMIT_A + k]; if (e > 0.05) { const ph = ((nowMs / 700 + m.id * 0.37 + k * 0.33) % 1); ctx.strokeStyle = ['#ff4646', '#46ff6e', '#5a8cff'][k]; ctx.globalAlpha = (1 - ph) * 0.8; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(m.x, m.y, m.r + 3 + ph * 22, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; } }
    }
    if (m.sick > 0) { ctx.fillStyle = 'rgba(176,196,74,0.85)'; ctx.beginPath(); for (let q = 0; q < 6; q++) { const a = q * 1.05 + m.id + nowMs / 900, d = m.r * (0.5 + (q % 3) * 0.45); dot(m.x + Math.cos(a) * d, m.y + Math.sin(a) * d, m.r * 0.17); } ctx.fill(); }
    if (cam.z >= 0.45) {
      let gl = showG ? glyphFor(m, nowMs) : '';
      if (m.id !== selId && cam.z < ALL_ICONS && !URGENT.has(gl)) gl = '';
      const sz = Math.max(8, m.r * 1.1);
      if (m.fav) { ctx.font = sz + 'px sans-serif'; ctx.fillStyle = '#ffe14d'; ctx.fillText('★', m.x - (gl ? sz * 0.7 : 0), m.y - m.r * 2.3 - 2); }
      if (gl) { const ga = ctx.globalAlpha; ctx.globalAlpha = ga * 0.72; ctx.font = sz + 'px sans-serif'; ctx.fillText(gl, m.x + (m.fav ? sz * 0.5 : 0), m.y - m.r * 2.1 - 2); ctx.globalAlpha = ga; }
    }
  }
  drawShells(ctx, w, true, cam.z);
  drawBusy(ctx, w);
  drawEggs(true);
  if (cam.z >= 0.45) { drawBiteFx(); drawLeech(); }
  drawPlacesOver(ctx, w); drawQueens(); drawWeather(ctx, w);
  for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; f.t += dtv; if (f.t > 0.7) { fx.splice(i, 1); continue; } const k = f.t / 0.7; ctx.strokeStyle = `rgba(${f.c},${1 - k})`; ctx.lineWidth = 3 / cam.z + 1;
    if (f.bolt || f.rock) {                                // a bolt, or a burning rock, from the top of the sky to the spot
      const top = f.y - 760; ctx.beginPath(); ctx.moveTo(f.x + (f.rock ? 180 : 0), top);
      if (f.bolt) for (let s = 1; s <= 8; s++) ctx.lineTo(f.x + (s < 8 ? Math.sin(s * 91.7 + f.y) * 22 : 0), top + (f.y - top) * s / 8); else ctx.lineTo(f.x, f.y);
      ctx.lineWidth = (f.rock ? 14 : 4) * (1 - k) + 1; ctx.stroke(); continue;
    }
    ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (0.3 + 0.9 * k), 0, 7); ctx.stroke(); ctx.fillStyle = `rgba(${f.c},${0.25 * (1 - k)})`; ctx.fill(); }
  const sel = selId && w.hill ? w.byId.get(selId) : null;           // who you are watching knows the way home: show it
  if (sel && !sel.dead && sel.home) {
    const [hx, hy] = sel.home; ctx.strokeStyle = sel.homing ? 'rgba(255,200,90,0.95)' : 'rgba(255,200,90,0.45)'; ctx.lineWidth = 2 / cam.z + 0.3;
    ctx.setLineDash([4 / cam.z, 7 / cam.z]); ctx.beginPath(); ctx.moveTo(sel.x, sel.y); ctx.lineTo(hx, hy); ctx.stroke(); ctx.setLineDash([]);
    const s = 9 / cam.z + 2; ctx.beginPath(); ctx.moveTo(hx - s, hy); ctx.lineTo(hx, hy - s); ctx.lineTo(hx + s, hy); ctx.moveTo(hx - s * 0.65, hy - s * 0.35); ctx.lineTo(hx - s * 0.65, hy + s * 0.75); ctx.lineTo(hx + s * 0.65, hy + s * 0.75); ctx.lineTo(hx + s * 0.65, hy - s * 0.35); ctx.stroke();
  }
  if (w.hill && painting && (tool === 'farm' || tool === 'nest' || tool === 'granary')) {      // before you let go: this is where they will stand
    ctx.fillStyle = 'rgba(255,225,130,0.45)'; for (const i of S.landing(w, painting.x, painting.y, BR())) ctx.fillRect((i % S.GN) * S.CELL - S.R, Math.floor(i / S.GN) * S.CELL - S.R + S.CELL - 5, S.CELL, 5);
  }
  if (w.hill && pending && (tool === 'spark' || tool === 'breed')) {          // and where a new arrival will come down
    const [px, py] = s2w(pending.x, pending.y), k = S.cidx(px, py); let y = py;
    if (k >= 0 && w.st[k] === 0) for (let n = 0; n < 60; n++) { const j = S.cidx(px, y + S.CELL); if (j < 0 || w.st[j] !== 0) break; y += S.CELL; }
    ctx.strokeStyle = 'rgba(255,235,170,0.9)'; ctx.lineWidth = 2 / cam.z + 0.5; ctx.setLineDash([5 / cam.z, 5 / cam.z]); ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, y); ctx.stroke(); ctx.setLineDash([]); ctx.beginPath(); ctx.ellipse(px, y + 5, 16, 6, 0, 0, 6.2832); ctx.stroke();
  }
  if (painting && tool !== 'look' && !TAP_ONLY.has(tool)) { ctx.strokeStyle = 'rgba(255,245,215,0.85)'; ctx.lineWidth = 2 / cam.z; ctx.setLineDash([7 / cam.z, 5 / cam.z]); ctx.beginPath(); ctx.arc(painting.x, painting.y, BR(), 0, 6.2832); ctx.stroke(); ctx.setLineDash([]); }      // where the brush is
  if (w.steer && w.steer.on && !w.steer.stick) { ctx.strokeStyle = 'rgba(236,228,200,0.8)'; ctx.lineWidth = 1.6 / cam.z + 0.4; ctx.beginPath(); ctx.arc(w.steer.x, w.steer.y, 7 + Math.sin(performance.now() / 130) * 1.5, 0, 7); ctx.stroke(); }
  if (layers.land) drawHouses(ctx, w, cam);      // names over towns, war lines, parties on the road
  director.draw(ctx);                            // who the camera is talking about
  const sm = selected();
  if (sm) {
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5 / cam.z + 0.5; ctx.beginPath(); ctx.arc(sm.x, sm.y, sm.r + 5, 0, 7); ctx.stroke();
    ctx.lineWidth = 1.4 / cam.z + 0.5;
    const rel = [];                                             // best friend, worst rival, two nearest relatives: nothing else
    let bf = null, bfs = 0, rv = null, rvs = 0;
    for (const [id, sc] of sm.fr) { const o = w.byId.get(id); if (!o) continue; if (sc > bfs) { bfs = sc; bf = o; } if (sc < rvs) { rvs = sc; rv = o; } }
    if (bf) rel.push([bf, '#5adc8c', [], '💚']);
    if (rv) rel.push([rv, '#ff5a5a', [4, 4], '💢']);
    const fam = []; for (const o of w.motes) if (o !== sm && S.relOf(sm, o) > 0 && o !== bf && o !== rv) fam.push([Math.hypot(o.x - sm.x, o.y - sm.y), o]);
    fam.sort((a, b) => a[0] - b[0]); for (const [, o] of fam.slice(0, 2)) rel.push([o, '#ffd24a', [1, 4], '🏠']);
    ctx.font = Math.max(11, 13 / cam.z) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const [o, col, dash, ic] of rel) {
      const d = Math.hypot(o.x - sm.x, o.y - sm.y), fade = Math.max(0.25, 1 - d / 900);
      ctx.strokeStyle = col; ctx.globalAlpha = fade; ctx.setLineDash(dash); ctx.beginPath(); ctx.moveTo(sm.x, sm.y); ctx.lineTo(o.x, o.y); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
      ctx.fillStyle = '#fff'; ctx.fillText(ic + ' ' + o.name.split(' ')[0], o.x, o.y - o.r * 2.6 - 3);
    }
    if (showMore) { ctx.strokeStyle = '#ffffff30'; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(sm.x, sm.y, sm.senseR, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
    if (sm.mem[2] > 0.05) { ctx.strokeStyle = '#7fe08acc'; ctx.setLineDash([2, 4]); ctx.beginPath(); ctx.moveTo(sm.x, sm.y); ctx.lineTo(sm.mem[0], sm.mem[1]); ctx.stroke(); ctx.setLineDash([]); ctx.beginPath(); ctx.arc(sm.mem[0], sm.mem[1], 4, 0, 7); ctx.stroke(); }
    if (sm.mem[5] > 0.05) { ctx.strokeStyle = '#ff6a6acc'; ctx.beginPath(); ctx.arc(sm.mem[3], sm.mem[4], 5, 0, 7); ctx.stroke(); }
    if (sm.pod) { const po = w.byId.get(sm.pod); if (po) { ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 2.2 / cam.z + 0.6; ctx.beginPath(); ctx.moveTo(sm.x, sm.y); ctx.lineTo(po.x, po.y); ctx.stroke(); } }
  }
  if (painting && tool !== 'look') {
    const tc = { water: '#4bd', toxin: '#c6f', heat: '#fa4', cold: '#8cf', chemA: '#f55', chemB: '#5f7', chemC: '#58f' }[tool];
    if (tc) { ctx.fillStyle = tc; ctx.globalAlpha = 0.18; ctx.beginPath(); ctx.arc(painting.x, painting.y, BR(), 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
    ctx.strokeStyle = tc || '#fff8'; ctx.lineWidth = 1.5 / cam.z; ctx.beginPath(); ctx.arc(painting.x, painting.y, BR(), 0, 7); ctx.stroke();
  }
  ctx.restore();
}

// ---------- loop ----------
let last = performance.now(), acc = 0, hudT = 0, menuT = 0, refusedSeen = 0, refusedAt = 0;
function challengeBanner() {
  const c = w.challenge; if (!c || !c.done || c.shown || catching || (reportOpen && $('over').style.display === 'flex')) return;
  c.shown = true; paused = true; $('bPause').textContent = '▶';
  const o = $('over'), s = challengeState(w); o.style.display = 'flex';
  o.innerHTML = `<div style="font-size:21px">${c.done === 'won' ? 'Challenge won' : 'Challenge lost'}</div><div class="dim" style="max-width:320px">${s.name}<br>${s.have} alive, ${s.need} needed.</div><button id="chAgain" class="on">Try again</button><button id="chOn">Keep watching</button>`;
  $('chAgain').onclick = () => { o.style.display = 'none'; startWorld(c.id); };
  $('chOn').onclick = () => { o.style.display = 'none'; paused = false; $('bPause').textContent = '⏸'; };
}
// The hill moves in steps, 20 a second and far fewer in the director's slow motion. What is on screen glides between the last two.
let stepFrom = 0;
const gliding = [];
function remember() {
  stepFrom = w.t;
  for (const L of [w.motes, w.eggs, w.food]) for (const o of L) { o.gpx = o.x; o.gpy = o.y; o.gph = o.h; }
}
function glide(a) {
  gliding.length = 0; if (a >= 1) return;
  gliding.push(w, w.t, 0, undefined);
  for (const L of [w.motes, w.eggs, w.food]) for (const o of L) {
    if (o.gpx === undefined) continue;
    const dx = o.x - o.gpx, dy = o.y - o.gpy; if (dx * dx + dy * dy > 1600) continue;      // a jump is a jump
    gliding.push(o, o.x, o.y, o.h); o.x = o.gpx + dx * a; o.y = o.gpy + dy * a;
    if (o.h !== undefined && o.gph !== undefined) o.h = o.gph + Math.atan2(Math.sin(o.h - o.gph), Math.cos(o.h - o.gph)) * a;
  }
  w.t = stepFrom + (w.t - stepFrom) * a;
}
function unglide() {
  for (let i = 0; i < gliding.length; i += 4) {
    const o = gliding[i];
    if (!i) { o.t = gliding[1]; continue; }
    o.x = gliding[i + 1]; o.y = gliding[i + 2]; if (gliding[i + 3] !== undefined) o.h = gliding[i + 3];
  }
  gliding.length = 0;
}
let strain = 0;
// the view stops at the edges of the hill: no zooming or sliding out into empty black
function keepInHill() {
  if (!w.hill) return;
  cam.z = Math.max(cam.z, W / (RIGHT - LEFT), H / (BOTTOM - TOP));
  const hw = W / 2 / cam.z, hh = H / 2 / cam.z, top = 70 / cam.z, foot = 90 / cam.z;      // a little give, so the buttons never hide the sky or the deepest rooms
  const fit = (v, lo, hi) => (lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v)));
  cam.x = fit(cam.x, LEFT + hw, RIGHT - hw); cam.y = fit(cam.y, TOP + hh - top, BOTTOM - hh + foot);
}
function frame(now) {
  if (now - last < 14) { requestAnimationFrame(frame); return; }      // 120 Hz screens: draw every other refresh, stay cool and even
  strain += (Math.min(100, now - last) - strain) * 0.05;
  share = Math.max(1, Math.min(16, Math.ceil(seenNow / 18))); crowd = seenNow; seenNow = 0;
  const rdt = Math.min(0.1, (now - last) / 1000); last = now;
  if (!fitted || W !== innerWidth || H !== innerHeight) resize();
  if (catching) { requestAnimationFrame(frame); return; }      // the welcome-back card covers the dish; catchStep runs on its own
  if (!paused && menu.style.display !== 'flex') {
    acc += rdt * speed * director.pace;
    const t0 = performance.now(); let n = 0;
    w.thinkMask = speed > 3 || strain > 24 ? 3 : 1;
    while (acc >= 0.05 && n < 60 && performance.now() - t0 < 7) { remember(); S.step(w, 0.05); acc -= 0.05; n++; }
    holding = n > 0 && !holding && share > 2;      // a frame that just ran the hill leaves the redrawing to the next one
    if (acc > 0.5) acc = 0;
  }
  if (painting && tool !== 'look' && tool !== 'spark' && !catching && performance.now() - committedAt >= GRACE_MS) { S.paint(w, tool, painting.x, painting.y, BR(), Math.max(0.02, rdt)); if (tool === 'erase' || tool === 'food') S.cleanFood(w); }
  if ((w.refused || 0) !== refusedSeen) { refusedSeen = w.refused || 0; if (painting && now - refusedAt > 4000) { refusedAt = now; showHint('', 'That belongs to this world. It stays.'); buzz(15); } }
  const world = w; glide(paused || menu.style.display === 'flex' ? 1 : Math.min(1, acc / 0.05));
  if (camGoal) { const sm0 = selected(); if (sm0) { camGoal.x = sm0.x; camGoal.y = sm0.y + (H * 0.2) / cam.z; } cam.x += (camGoal.x - cam.x) * 0.18; cam.y += (camGoal.y - cam.y) * 0.18; if (Math.abs(camGoal.x - cam.x) + Math.abs(camGoal.y - cam.y) < 1 || !sm0) camGoal = null; }
  const sm = selected();
  if (follow && sm) { cam.x += (sm.x - cam.x) * 0.15; cam.y += (sm.y - cam.y) * 0.15; }
  if (menu.style.display !== 'flex') director.tick(rdt, paused);
  if (!catching) soundTick();
  challengeTick(w);
  challengeBanner();
  steerTick();
  keepInHill();
  dtv = rdt; try { draw(); } finally { if (w === world) unglide(); else gliding.length = 0; }
  if (now - hudT > 400) {
    hudT = now;
    const s = w.stats, tod = ((w.t % DAY) / DAY), moon = w.light < 0.5 ? '🌙' : '☀️';
    const dy = Math.floor(w.t / S.YEAR) + 1, dd = Math.floor((w.t % S.YEAR) / DAY) + 1;
    $('hud').textContent = `${moon} ${dy > 1 ? 'Year ' + dy + ', day ' + dd : 'Day ' + dd} · ${w.motes.length} creatures · ${s.species} ${s.species === 1 ? 'crew' : 'crews'}` + (w.sick > 0 ? ` · ${w.sick} sick` : '');
    toastFeed();
    if (selId) renderInsp(false);
    if (follow && !selected()) { follow = false; inspHidden = false; renderInsp(true); }
    updChip();
    { const cs = challengeState(w); if (cs && !cs.done) $('hud').textContent = `${moon} Day ${dd} · Challenge ${cs.have}/${cs.need} · ${cs.left.toFixed(1)} days left`; }
    if (!w.motes.length && !w.eggs.length && !catching && $('over').style.display !== 'flex') { const o = $('over'); o.style.display = 'flex'; o.innerHTML = '<div style="font-size:18px">The hill is empty.</div><div class="dim">Everyone is gone. Seed new founders, or wipe the slate and start at Day 1.</div><button id="seed" class="go">Seed new founders</button><button id="fresh">Fresh Day 1</button>'; $('seed').onclick = () => { S.reseed(w); o.style.display = 'none'; }; $('fresh').onclick = () => { setWorld(S.createWorld(S.BEST_SEED)); o.style.display = 'none'; }; }
  }
  drawBrain();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
maybeCatchUp(bootAway);
window.__motes = { get w() { return w; }, S, cam, director, catchUp: maybeCatchUp, setTool: t => setTool(t) };

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});

// Optional aggregate tally. Never send dish contents, a device identifier, or gameplay events.
function countEnabled() {
  try { return localStorage.getItem('motes.countOpens') === 'yes'; }
  catch (_) { return false; }
}
let countPending = false;
async function countOpen() {
  if (countPending || !countEnabled() || location.origin !== 'https://capsail.github.io' || document.hidden) return;
  const day = new Date().toISOString().slice(0, 10), key = 'p.motes';
  try {
    if (localStorage.getItem(key) === day) return;
    countPending = true;
    const database = 'projects/app-plays-qimpw/databases/(default)';
    const response = await fetch('https://firestore.googleapis.com/v1/' + database + '/documents:commit', {
      method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ writes: [{ transform: {
        document: database + '/documents/d/motes_' + day,
        fieldTransforms: [{ fieldPath: 'n', increment: { integerValue: '1' } }],
      } }] }),
    });
    if (response.ok) localStorage.setItem(key, day);
  } catch (_) {
    // Retry on a later open if the request could not be delivered.
  } finally {
    countPending = false;
  }
}
countOpen();
document.addEventListener('visibilitychange', () => { if (!document.hidden) countOpen(); });
