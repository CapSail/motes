// The Mote Workshop: design a creature with a live portrait, save breeds on this device, and drop a family into the dish.
import { ask } from './dialog.js';
import { NICK, TEMPERS } from './eco.js';
const KEY = 'motes.breeds';
const START = { name: 'My Breed', brain: 'grazer', role: 'normal', temper: 'auto', habit: 'auto',
  size: 0.5, speed: 0.5, sense: 0.5, diet: 0.1, armor: 0.16, photo: 0, energy: 0.5, life: 0.5, breed: 0.5, bond: 0.6,
  style: 0, eyes: 2, crest: -1, pattern: 1, hue: 0.3, accent: 0.72, segs: 0.5, len: 0.5, wiggle: 0.5, fin: 0.4, gills: 0.2, spikes: 0, antennae: 1, limbs: 0, frill: false, glow: false,
  arms: 1, armLen: 0.5, tool: 3, sting: false, camo: false, jet: false, count: 3, superOn: false,
  super: { size: 1.5, speed: 1.3, sense: 1.3, energy: 2, upkeep: 0.7, bite: 1, armor: 0.2, life: 2, regen: false, breaker: false, aura: false, cloud: false, twins: false, proof: false } };
const fresh = x => { const o = Object.assign(JSON.parse(JSON.stringify(START)), x ? JSON.parse(JSON.stringify(x)) : {}); o.super = Object.assign({}, START.super, x && x.super); return o; };
let d = fresh(), tab = 'start', anim = 0;
const load = () => { try { const a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (_) { return []; } };
const store = a => { try { localStorage.setItem(KEY, JSON.stringify(a.slice(0, 40))); return true; } catch (_) { return false; } };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// what the engine is handed: the design without the editing state
export function toDesign(x) { const o = Object.assign({}, x); if (o.superOn) o.super = Object.assign({}, x.super); else delete o.super; delete o.superOn; delete o.count; return o; }

const TABS = [['start', 'Start'], ['mind', 'Mind'], ['body', 'Body'], ['look', 'Looks'], ['gear', 'Gear'], ['super', 'Super'], ['saved', 'Saved']];
const READY = [
  ['Granola Family', 'Herd that nests together', { brain: 'grazer', diet: 0.05, size: 0.45, speed: 0.45, bond: 0.7, temper: 'Herd', habit: 'nest', style: 1, crest: 6 }],
  ['The Syndicate', 'Tiny, quick, one mind', { brain: 'grazer', diet: 0.08, size: 0.18, speed: 0.68, bond: 0.95, breed: 0.85, temper: 'Hivemind', habit: 'nest', style: 9, crest: 5, hue: 0.11, count: 12 }],
  ['Saturday Night Hit', 'Surrounds prey together', { brain: 'hunter', diet: 0.76, size: 0.56, speed: 0.74, sense: 0.72, bond: 0.86, temper: 'Pack hunter', habit: 'carry', style: 4, crest: 3, tool: 0, hue: 0.03, count: 6 }],
  ['Quiet Neighbor', 'Lies still, then pounces', { brain: 'hunter', diet: 0.82, size: 0.66, speed: 0.62, bond: 0.15, temper: 'Ambusher', habit: 'carry', style: 5, crest: 1, tool: 1, camo: true, hue: 0.72 }],
  ['HOA President', 'Slow, shelled, builds walls', { brain: 'weaver', diet: 0.1, size: 0.86, speed: 0.24, armor: 0.92, energy: 0.8, bond: 0.8, temper: 'Herd', habit: 'nest', style: 8, arms: 2, tool: 2, hue: 0.45 }],
  ['Egg Snatcher', 'Breaks walls for eggs', { brain: 'scavenger', role: 'brood', diet: 0.5, size: 0.42, speed: 0.66, arms: 0, hue: 0.13 }],
  ['Bloodsucker', 'Drinks from bigger bodies', { brain: 'scavenger', role: 'parasite', diet: 0.35, size: 0.35, speed: 0.7, bond: 0.2, hue: 0.93, count: 6 }],
  ['Beach Bum', 'Drifts and drinks light', { brain: 'drifter', diet: 0, photo: 0.92, speed: 0.16, size: 0.55, bond: 0.5, temper: 'Loner', style: 10, glow: true, arms: 0, hue: 0.7, accent: 0.5 }],
  ['Frequent Flyer', 'Wide wings, drifts down the shafts', { brain: 'grazer', diet: 0.15, size: 0.62, speed: 0.78, bond: 0.6, temper: 'Herd', style: 11, arms: 0, hue: 0.6, fin: 0.8 }],
  ['The Landlord', 'Super powers switched on', { brain: 'hunter', diet: 0.95, size: 0.95, speed: 0.65, sense: 0.8, armor: 0.8, energy: 0.9, temper: 'Loner', habit: 'carry', style: 2, crest: 2, arms: 2, tool: 2, spikes: 3, hue: 0.99, count: 1, superOn: true, super: { size: 2, energy: 3, upkeep: 0.5, bite: 2, life: 4, breaker: true, regen: true } }],
];
// sliders: [key, name, five words from low to high, what it costs or gives]
const BODY = [
  ['size', 'Size', ['tiny', 'small', 'medium', 'big', 'huge'], 'Big bodies are tough and store more, but eat more.'],
  ['speed', 'Speed', ['sluggish', 'slow', 'steady', 'quick', 'darting'], 'Fast swimming burns energy.'],
  ['sense', 'Senses', ['short-sighted', 'dim', 'fair', 'sharp', 'eagle-eyed'], 'Far sight finds food and danger early, at a small cost.'],
  ['diet', 'Appetite', ['plants only', 'mostly plants', 'eats anything', 'mostly meat', 'pure hunter'], 'Decides its looks too. From mostly meat up it hunts, and carries its eggs.'],
  ['armor', 'Armour', ['soft', 'leathery', 'tough', 'plated', 'fortress'], 'Harder to bite, heavier to feed.'],
  ['photo', 'Sunlight eating', ['none', 'a little', 'half and half', 'mostly', 'living leaf'], 'Free food from light, but slower.'],
  ['energy', 'Energy store', ['lean', 'light', 'average', 'deep', 'bottomless'], 'How long it can go between meals.'],
  ['life', 'Lifespan', ['brief', 'short', 'average', 'long', 'ancient'], 'Matters for their children; your drop-ins never age.'],
  ['breed', 'Breeding', ['very rare', 'rare', 'steady', 'eager', 'non-stop'], 'Eager breeders mate sooner on less food. It takes two.'],
  ['bond', 'Sociability', ['hermit', 'loner', 'friendly', 'clannish', 'inseparable'], 'Social ones stick together and build towns.'],
];
const SHAPE_SL = [['segs', 'Body segments', ['stubby', 'short', 'medium', 'long', 'very long']], ['len', 'Stretch', ['compact', 'snug', 'even', 'stretched', 'eel-like']], ['wiggle', 'Wiggle', ['stiff', 'gentle', 'swimmy', 'wavy', 'whipping']], ['fin', 'Tail', ['none', 'nub', 'small', 'full', 'grand']], ['gills', 'Gills', ['none', 'rudimentary', 'shallow water', 'developed', 'deep water'], 'Heritable underwater breathing. Tail and body shape determine swim speed.']];
const SUPER = [['size', 'Size', 1, 2.5, 0.1, v => '×' + v], ['speed', 'Speed', 1, 2.5, 0.1, v => '×' + v], ['sense', 'Senses', 1, 2.5, 0.1, v => '×' + v], ['energy', 'Energy store', 1, 4, 0.1, v => '×' + v], ['upkeep', 'Hunger (lower is easier)', 0.15, 1, 0.05, v => Math.round(v * 100) + '%'], ['bite', 'Bite strength', 0, 3, 0.1, v => '+' + v], ['armor', 'Extra armour', 0, 1, 0.1, v => '+' + v], ['life', 'Lifespan', 1, 6, 0.5, v => '×' + v]];
const POWERS = [['regen', 'Regeneration', 'Slowly refills its own energy and shrugs off venom.'], ['breaker', 'Wall breaker', 'Smashes through other families’ walls in a few knocks.'], ['aura', 'Healing aura', 'Family nearby is slowly fed.'], ['cloud', 'Venom cloud', 'Strangers who come close are poisoned.'], ['twins', 'Twin eggs', 'Every mating makes two eggs.'], ['proof', 'Weatherproof', 'Poison, heat and cold barely touch it.']];
const BRAINS = [['grazer', 'Leaf Runner', 'seeks plants, flees danger'], ['hunter', 'Enforcer', 'stalks and bites'], ['scavenger', 'Grifter', 'eats what it finds'], ['weaver', 'Contractor', 'nests, farms, walls'], ['drifter', 'Stoop Sitter', 'drifts and tans'], ['evolved', 'Old Pro', 'a random proven brain']];
const ROLES = [['normal', 'Working Stiff', 'finds food, mates, raises young'], ['parasite', 'Leech', 'a parasite: drinks from bigger bodies, eggs ride on hosts'], ['brood', 'Egg Snatcher', 'an egg thief: lives on scraps, raids when hungry']];
const PACKS = [['auto', 'Let nature decide', 'comes from appetite and sociability'], ...['Hivemind', 'Herd', 'Horde', 'Pack hunter', 'Ambusher', 'Loner'].map(k => [k, NICK[k], TEMPERS[k]])];
const EGGS = [['auto', 'Let nature decide', 'plant eaters nest, hunters carry'], ['nest', 'Nest keeper', 'lays in a nest, builds a walled town'], ['carry', 'Carrier', 'keeps the egg on its back until it hatches']];
const PLANS = [[0, 'Grub'], [1, 'Silverfish'], [2, 'Woodlouse'], [3, 'Glass springtail'], [4, 'Centipede'], [5, 'Roach'], [9, 'Beetle'], [10, 'Cave spider'], [11, 'Cave moth'], [8, 'Cave snail']];
const EYES = [[0, 'None'], [1, 'One big'], [2, 'Two beads'], [3, 'Spider'], [4, 'Stalks']];
const CRESTS = [[-1, 'Family’s own'], [0, 'None'], [1, 'Back sail'], [2, 'Horns'], [3, 'Plumes'], [4, 'Collar'], [5, 'Stripes'], [6, 'Brow gem'], [7, 'Tail tuft']];
const MARKS = [[0, 'Plain'], [1, 'Freckles'], [2, 'Bands'], [3, 'Blotches']];
const HANDS = [[0, 'Claws', 'bites land more often'], [1, 'Bone spear', 'longer reach'], [2, 'Knobbed fist', 'smashes through armour'], [3, 'Pincers', 'richer pickings'], [4, 'Webbed scoop', 'grabs from wider'], [5, 'Rake fingers', 'widest grab']];
const PARTS = [['sting', 'Stinger', 'Poisons whatever bites it, or gets bitten.'], ['camo', 'Camouflage', 'Hard to spot while moving slowly.'], ['jet', 'Speed boost', 'Short bursts of speed.']];

const chips = (key, list, cls = '') => `<div class="chips ${cls}">${list.map(([v, t, s]) => `<button type="button" data-set="${key}" data-val="${v}" class="${String(d[key]) === String(v) ? 'on' : ''}"><b>${t}</b>${s ? `<small>${s}</small>` : ''}</button>`).join('')}</div>`;
const word = (words, v) => words[Math.min(words.length - 1, Math.floor(v * words.length))];
const slider = ([k, name, words, hint]) => `<div class="wsl"><div class="wsh"><span>${name}</span><b data-w="${k}">${word(words, d[k])}</b></div><div class="wsr"><button type="button" data-step="${k}" data-dir="-1" aria-label="Less ${name}">−</button><input type="range" data-k="${k}" min="0" max="1" step="0.02" value="${d[k]}" aria-label="${name}"><button type="button" data-step="${k}" data-dir="1" aria-label="More ${name}">+</button></div>${hint ? `<small>${hint}</small>` : ''}</div>`;
const colour = (k, name, pal) => `<h4>${name}</h4><div class="wsw">${Array.from({ length: 12 }, (_, i) => { const v = Math.round(i / 12 * 1000) / 1000; return `<button type="button" data-set="${k}" data-val="${v}" style="background:${pal(v, 4)}" class="${Math.abs(d[k] - v) < 0.02 ? 'on' : ''}" aria-label="${name} ${i + 1}"></button>`; }).join('')}</div><input type="range" data-k="${k}" min="0" max="1" step="0.01" value="${d[k]}" aria-label="${name}, fine tune" class="wsfine">`;
const switches = (list, from, attr) => `<div class="tiles">${list.map(([k, n, s]) => `<button type="button" class="tile ${from[k] ? 'on' : ''}" ${attr}="${k}" aria-pressed="${!!from[k]}"><span><b>${n}${from[k] ? ' ✓' : ''}</b><small>${s}</small></span></button>`).join('')}</div>`;

function page(api) {
  const own = d.role !== 'normal';
  if (tab === 'start') return `<p class="dim">Grab a ready made creature or start from nothing. The one up top is exactly what you get.</p><div class="tiles">${READY.map(([n, s, x], i) => `<button type="button" class="tile" data-pre="${i}"><span class="dot" style="background:${api.pal(x.hue === undefined ? 0.3 : x.hue, 4)};margin-top:5px;flex:none"></span><span><b>${n}</b><small>${s}</small></span></button>`).join('')}</div><button type="button" data-do="reset" style="width:100%;margin-top:10px">Start from a blank creature</button>`;
  if (tab === 'mind') return `<h4>Way of life</h4>${chips('role', ROLES, 'big')}<h4>Pack style</h4>${chips('temper', PACKS, 'big')}<h4>What it does with eggs</h4>${own ? '<p class="dim">Parasites ride their eggs on hosts, and egg thieves carry theirs.</p>' : chips('habit', EGGS, 'big')}<h4>Starting brain</h4>${chips('brain', BRAINS, 'big')}<p class="dim">The brain is only where it starts. Its children rewire it as they evolve.</p>`;
  if (tab === 'body') return BODY.map(slider).join('');
  if (tab === 'look') return `${own ? '' : '<p class="dim">Appetite, under Body, sets the temperament: plant eaters come out cute with bobbled feelers, the eat anything crowd looks shifty, and meat eaters come out dark, barbed and fanged. Everything here goes on top of that.</p>'}<h4>Body plan</h4>${own ? '<p class="dim">Parasites and egg thieves grow their own body shapes.</p>' : chips('style', PLANS)}<h4>Family crest</h4>${chips('crest', CRESTS)}<h4>Eyes</h4>${chips('eyes', EYES)}<h4>Markings</h4>${chips('pattern', MARKS)}${colour('hue', 'Colour', api.pal)}${colour('accent', 'Second colour', api.pal)}<h4>Shape</h4>${SHAPE_SL.map(slider).join('')}<h4>Spines</h4>${chips('spikes', [[0, 'None'], [1, 'Tail'], [2, 'Some'], [3, 'All over']])}<h4>Feelers</h4>${chips('antennae', [[0, 'None'], [1, 'One'], [2, 'Two'], [3, 'Three']])}<h4>Side legs (pairs)</h4>${chips('limbs', [[0, '0'], [1, '1'], [2, '2'], [3, '3'], [4, '4']])}<h4>Extras</h4>${switches([['frill', 'Frilled edge', 'A ruffled hem along both sides.'], ['glow', 'See-through', 'Insides on display.']], d, 'data-sw')}`;
  if (tab === 'gear') return `<h4>Arms</h4>${chips('arms', [[0, 'None'], [1, 'One pair'], [2, 'Two pairs']])}${d.arms ? `<h4>Hands</h4>${chips('tool', HANDS, 'big')}${slider(['armLen', 'Arm length', ['stubby', 'short', 'medium', 'long', 'gangly'], 'Longer arms reach further and cost more.'])}` : '<p class="dim">No arms: cheap to run, and food goes straight to the mouth.</p>'}<h4>Special parts (tap to add)</h4>${switches(PARTS, d, 'data-sw')}`;
  if (tab === 'super') return `<button type="button" class="wsbig ${d.superOn ? 'on' : ''}" data-sw="superOn" aria-pressed="${d.superOn}">${d.superOn ? 'Super powers are ON' : 'Switch super powers on'}</button><p class="dim">Rules are optional here. The children inherit all of it, but they are mortal, and a big appetite can still starve.</p><h4>Powers</h4>${switches(POWERS, d.super, 'data-pw')}<h4>Boosts</h4>${SUPER.map(([k, n, lo, hi, st, f]) => `<div class="wsl"><div class="wsh"><span>${n}</span><b data-sv="${k}">${f(d.super[k])}</b></div><div class="wsr"><button type="button" data-sstep="${k}" data-dir="-1">−</button><input type="range" data-s="${k}" min="${lo}" max="${hi}" step="${st}" value="${d.super[k]}" aria-label="${n}"><button type="button" data-sstep="${k}" data-dir="1">+</button></div></div>`).join('')}`;
  const saved = load();
  return saved.length ? saved.map((b, i) => `<div class="wkrow"><span class="dot" style="background:${api.pal(b.hue, 4)}"></span><b>${esc(b.name)}</b>${b.superOn ? ' · super' : ''}<span style="flex:1"></span><button type="button" data-use="${i}">Drop</button><button type="button" data-edit="${i}">Edit</button><button type="button" data-del="${i}">Delete</button></div>`).join('') : '<p class="dim">Nothing saved yet. Hit Save below and your creature stays on this device.</p>';
}

export function renderWorkshop(el, api) {
  el.innerHTML = `<div class="wsTop"><div class="wsStage"><canvas id="wkView" aria-label="Portrait of your creature"></canvas><div id="wkSum"></div></div><div id="wkStats"></div>
    <input id="wkName" maxlength="24" value="${esc(d.name)}" aria-label="Breed name">
    <div class="wsTabs">${TABS.map(([k, n]) => `<button type="button" data-tab="${k}" class="${tab === k ? 'on' : ''}">${n}</button>`).join('')}</div></div>
    <div id="wkBody"></div>
    <div class="wsBar"><div class="wsCount"><button type="button" data-n="-1" aria-label="Fewer">−</button><b id="wkN"></b><button type="button" data-n="1" aria-label="More">+</button></div><button type="button" data-do="drop" class="go" id="wkDrop">Drop in</button><button type="button" data-do="save">Save</button></div>`;
  const $ = s => el.querySelector(s), view = $('#wkView');
  let me = null;
  const refresh = () => {
    me = api.look(toDesign(d));
    const home = me.para ? 'eggs ride on hosts' : me.homer ? 'keeps nests' : 'carries its eggs';
    $('#wkSum').textContent = [NICK[me.para ? 'Parasite' : me.brood ? 'Egg thief' : me.temper], home].join(' · ');
    const bar = (n, v) => `<span>${n}<i><b style="width:${Math.round(Math.max(0.04, Math.min(1, v)) * 100)}%"></b></i></span>`;
    $('#wkStats').innerHTML = bar('Speed', me.maxSp / 90) + bar('Sight', me.senseR / 330) + bar('Toughness', (me.cap / 330 + me.armor) / 2.2) + bar('Hunger', me.basal / 2.6);
    $('#wkN').textContent = '×' + d.count;
  };
  const show = () => { $('#wkBody').innerHTML = page(api); for (const b of el.querySelectorAll('[data-tab]')) b.classList.toggle('on', b.dataset.tab === tab); refresh(); };
  show();
  // the portrait swims for as long as the page is open
  cancelAnimationFrame(anim); let last = performance.now();
  const swim = now => { if (!view.isConnected) return; if (me && view.offsetParent) api.portrait(view, me, Math.min(0.05, (now - last) / 1000)); last = now; anim = requestAnimationFrame(swim); };
  anim = requestAnimationFrame(swim);

  const setSlider = (k, v) => { d[k] = Math.round(Math.max(0, Math.min(1, v)) * 100) / 100; const lab = el.querySelector(`[data-w="${k}"]`), s = [...BODY, ...SHAPE_SL, ['armLen', '', ['stubby', 'short', 'medium', 'long', 'gangly']]].find(x => x[0] === k); if (lab && s) lab.textContent = word(s[2], d[k]); const inp = el.querySelector(`input[data-k="${k}"]`); if (inp && +inp.value !== d[k]) inp.value = d[k]; refresh(); };
  const setSuper = (k, v) => { const s = SUPER.find(x => x[0] === k); d.super[k] = Math.round(Math.max(s[2], Math.min(s[3], v)) * 100) / 100; d.superOn = true; el.querySelector(`[data-sv="${k}"]`).textContent = s[5](d.super[k]); const inp = el.querySelector(`input[data-s="${k}"]`); if (+inp.value !== d.super[k]) inp.value = d.super[k]; const big = el.querySelector('.wsbig'); if (big) { big.classList.add('on'); big.textContent = 'Super powers are ON'; } refresh(); };
  // some choices only make sense with others, so the sliders follow along (and say so)
  const fit = () => {
    const t = d.temper, hunt = t === 'Pack hunter' || t === 'Ambusher'; let note = '';
    if (hunt && d.diet < 0.6) { d.diet = 0.76; note = 'Hunting styles need meat, so its appetite was raised.'; }
    if (t === 'Horde' && d.diet < 0.3) { d.diet = 0.42; note = 'A Riot Mob needs a taste for meat, so its appetite was raised a little.'; }
    if ((t === 'Hivemind' && d.bond < 0.85) || ((t === 'Herd' || t === 'Horde' || t === 'Pack hunter') && d.bond < 0.65)) d.bond = t === 'Hivemind' ? 0.95 : 0.8;
    if ((t === 'Loner' || t === 'Ambusher') && d.bond > 0.35) d.bond = 0.2;
    if (note) api.say(note);
  };
  el.oninput = e => {
    const t = e.target;
    if (t.id === 'wkName') d.name = t.value;
    else if (t.dataset.k) setSlider(t.dataset.k, +t.value);
    else if (t.dataset.s) setSuper(t.dataset.s, +t.value);
  };
  el.onchange = null;
  el.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const q = b.dataset;
    const keep = el.scrollTop, again = () => { show(); el.scrollTop = keep; };
    if (q.tab) { tab = q.tab; show(); if (el.scrollTop > 40) el.scrollTop = 0; }
    else if (q.pre !== undefined) { const r = READY[+q.pre]; d = fresh(Object.assign({ name: r[0] }, r[2])); $('#wkName').value = d.name; api.say(r[0] + ' is ready. Drop it in, or keep tinkering.'); refresh(); el.scrollTop = 0; }
    else if (q.set) { d[q.set] = isNaN(+q.val) ? q.val : +q.val; if (q.set === 'temper') fit(); again(); }
    else if (q.sw) { d[q.sw] = !d[q.sw]; again(); }
    else if (q.pw) { d.super[q.pw] = !d.super[q.pw]; if (d.super[q.pw]) d.superOn = true; again(); }
    else if (q.step) setSlider(q.step, d[q.step] + 0.1 * +q.dir);
    else if (q.sstep) { const s = SUPER.find(x => x[0] === q.sstep); setSuper(q.sstep, d.super[q.sstep] + s[4] * +q.dir); }
    else if (q.n) { const steps = [1, 3, 6, 9, 12]; let i = steps.indexOf(d.count); if (i < 0) i = 1; d.count = steps[Math.max(0, Math.min(steps.length - 1, i + +q.n))]; refresh(); }
    else if (q.do === 'drop') api.drop(toDesign(d), d.count);
    else if (q.do === 'save') { const list = load(), i = list.findIndex(x => x.name === d.name), copy = JSON.parse(JSON.stringify(d)); if (i >= 0) list[i] = copy; else list.unshift(copy); const ok = store(list); api.say(ok ? 'Saved ' + d.name + '.' : 'This device has no room to save it.'); again(); }
    else if (q.do === 'reset') { d = fresh(); $('#wkName').value = d.name; api.say('Back to a blank creature.'); refresh(); }
    else if (q.use !== undefined) { const x = load()[+q.use]; api.drop(toDesign(x), x.count || 3); }
    else if (q.edit !== undefined) { d = fresh(load()[+q.edit]); $('#wkName').value = d.name; tab = 'mind'; show(); el.scrollTop = 0; }
    else if (q.del !== undefined) { const list = load(); ask('Delete the breed ' + list[+q.del].name + '?', 'Delete').then(yes => { if (yes) { list.splice(+q.del, 1); store(list); again(); } }); }
  };
}
