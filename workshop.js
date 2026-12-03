// The Mote Workshop: design a creature with sliders, save breeds on this device, and drop a family into the dish.
const KEY = 'motes.breeds';
const START = { name: 'My Breed', brain: 'grazer', role: 'normal', style: 0, eyes: 2, size: 0.5, speed: 0.5, sense: 0.5, diet: 0.1, armor: 0.15, photo: 0, energy: 0.5, life: 0.5, breed: 0.5, bond: 0.6, arms: 1, armLen: 0.5, tool: 3, hue: 0.3, accent: 0.7, sting: false, camo: false, jet: false, superOn: false,
  super: { size: 1.5, speed: 1.3, sense: 1.3, energy: 2, upkeep: 0.7, bite: 1, armor: 0.2, life: 2 } };
let d = JSON.parse(JSON.stringify(START)), open = { body: true };
const load = () => { try { const a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (_) { return []; } };
const store = a => { try { localStorage.setItem(KEY, JSON.stringify(a.slice(0, 40))); return true; } catch (_) { return false; } };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// what the engine is handed: the design without the editing state
export function toDesign(x) { const o = Object.assign({}, x); if (o.superOn) o.super = Object.assign({}, x.super); else delete o.super; delete o.superOn; return o; }

const SL = (k, label, lo, hi, sup) => ({ k, label, lo, hi, sup });
const BODY = [SL('size', 'Size', 'tiny', 'huge'), SL('speed', 'Speed', 'slow', 'fast'), SL('sense', 'Senses', 'short sight', 'far sight'), SL('diet', 'Appetite', 'plants', 'meat'), SL('armor', 'Armour', 'soft', 'plated'), SL('photo', 'Sunlight eating', 'none', 'mostly'), SL('energy', 'Energy store', 'lean', 'deep'), SL('life', 'Lifespan', 'short', 'long'), SL('breed', 'Breeding', 'rare', 'eager'), SL('bond', 'Sociability', 'loner', 'pack animal')];
const SUPER = [['size', 'Size ×', 1, 2.5], ['speed', 'Speed ×', 1, 2.5], ['sense', 'Senses ×', 1, 2.5], ['energy', 'Energy store ×', 1, 4], ['upkeep', 'Hunger × (lower is easier)', 0.15, 1], ['bite', 'Bite strength +', 0, 3], ['armor', 'Extra armour +', 0, 1], ['life', 'Lifespan ×', 1, 6]];
const SEL = (id, label, opts, val) => `<label class="wk">${label}<select data-sel="${id}">${opts.map(([v, t]) => `<option value="${v}"${String(v) === String(val) ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`;

export function renderWorkshop(el, api) {
  const saved = load(), { pal, drop } = api;
  const slider = s => `<label class="wk">${s.label} <span class="dim">${s.lo} ↔ ${s.hi}</span><input type="range" data-k="${s.k}" min="0" max="1" step="0.02" value="${d[s.k]}"></label>`;
  const section = (id, title, body) => `<details data-sec="${id}" ${open[id] ? 'open' : ''}><summary>${title}</summary>${body}</details>`;
  el.innerHTML = `<div style="display:flex;gap:10px;align-items:center;margin-bottom:8px"><span id="wkDot" class="dot" style="width:34px;height:34px;background:${pal(d.hue, 4)}"></span><input id="wkName" maxlength="24" value="${esc(d.name)}" aria-label="Breed name" style="flex:1;min-height:46px;font-size:17px"></div>
  <div style="display:flex;gap:8px;margin:6px 0 10px"><button id="wkDrop" class="on" style="flex:1;min-height:54px;font-size:16px">🐣 Drop into the dish</button><button id="wkSave" style="min-height:54px">💾 Save breed</button></div>
  ${section('mind', '🧠 Mind and role', SEL('brain', 'Starting brain', [['grazer', 'Grazer: seeks plants, flees danger'], ['hunter', 'Hunter: stalks and bites'], ['scavenger', 'Scavenger: eats what it finds'], ['weaver', 'Builder: nests, farms, walls'], ['drifter', 'Drifter: lazy sun-bather'], ['evolved', 'Evolved: a random proven brain']], d.brain) + SEL('role', 'Way of life', [['normal', 'Ordinary'], ['parasite', 'Parasite: drinks from bigger bodies'], ['brood', 'Egg thief: raids eggs']], d.role))}
  ${section('body', '📏 Body and habits', BODY.map(slider).join(''))}
  ${section('look', '🎨 Looks', SEL('style', 'Body plan', ['Ringed worm', 'Smooth slug', 'Plated crawler', 'See-through microbe', 'Bristle worm', 'Flatworm'].map((t, i) => [i, t]), d.style) + SEL('eyes', 'Eyes', ['None', 'One big eye', 'Two beads', 'Spider cluster', 'Stalks'].map((t, i) => [i, t]), d.eyes) + slider(SL('hue', 'Colour', '', '')) + slider(SL('accent', 'Second colour', '', '')) + '<div class="dim">Parasites, egg thieves and heavy social builders grow their own body shapes.</div>')}
  ${section('gear', '🦾 Arms and parts', SEL('arms', 'Arms', [[0, 'None'], [1, 'One pair'], [2, 'Two pairs']], d.arms) + SEL('tool', 'Hands', ['Claws', 'Bone spear', 'Knobbed fist', 'Pincers', 'Webbed scoop', 'Long rake fingers'].map((t, i) => [i, t]), d.tool) + slider(SL('armLen', 'Arm length', 'short', 'long')) + [['sting', 'Stinger'], ['camo', 'Camouflage'], ['jet', 'Speed boost']].map(([k, t]) => `<label class="wk wkc"><input type="checkbox" data-c="${k}" ${d[k] ? 'checked' : ''}> ${t}</label>`).join(''))}
  ${section('super', '⚡ Super mote (breaks the limits)', `<label class="wk wkc"><input type="checkbox" data-c="superOn" ${d.superOn ? 'checked' : ''}> Switch super powers on</label>` + SUPER.map(([k, t, lo, hi]) => `<label class="wk">${t} <b data-sv="${k}">${d.super[k]}</b><input type="range" data-s="${k}" min="${lo}" max="${hi}" step="${k === 'upkeep' ? 0.05 : 0.1}" value="${d.super[k]}"></label>`).join('') + '<div class="dim">Their children inherit these, but are mortal: a big hungry child can still starve.</div>')}
  <div class="dim">★ The three you drop in arrive <b>immortal</b>. Their children are ordinary mortals. Tap one, then its star, to make it mortal.</div>
  <h4 style="margin:14px 0 6px">Saved breeds</h4>${saved.length ? saved.map((b, i) => `<div class="wkrow"><span class="dot" style="background:${pal(b.hue, 4)}"></span><b>${esc(b.name)}</b>${b.superOn ? ' ⚡' : ''}<span style="flex:1"></span><button data-use="${i}">🐣 Drop</button><button data-edit="${i}">✏️</button><button data-del="${i}" aria-label="Delete">🗑️</button></div>`).join('') : '<div class="dim">None yet. Save one and it stays on this device.</div>'}
  <button id="wkReset" style="margin-top:12px">↺ Start over</button>`;
  el.oninput = e => {
    const t = e.target;
    if (t.id === 'wkName') d.name = t.value;
    else if (t.dataset.k) { d[t.dataset.k] = +t.value; if (t.dataset.k === 'hue') el.querySelector('#wkDot').style.background = pal(d.hue, 4); }
    else if (t.dataset.s) { d.super[t.dataset.s] = +t.value; el.querySelector(`[data-sv="${t.dataset.s}"]`).textContent = t.value; if (!d.superOn) { d.superOn = true; el.querySelector('[data-c="superOn"]').checked = true; } }
    else if (t.dataset.c) d[t.dataset.c] = t.checked;
    else if (t.dataset.sel) d[t.dataset.sel] = isNaN(+t.value) ? t.value : +t.value;
  };
  el.onchange = el.oninput;
  el.onclick = e => {
    const sm = e.target.closest('summary'); if (sm) { const sec = sm.parentElement.dataset.sec; open[sec] = !sm.parentElement.open; return; }
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'wkDrop') drop(toDesign(d));
    else if (b.id === 'wkSave') { const list = load(), i = list.findIndex(x => x.name === d.name), copy = JSON.parse(JSON.stringify(d)); if (i >= 0) list[i] = copy; else list.unshift(copy); const okk = store(list); renderWorkshop(el, api); api.say(okk ? '💾 Saved ' + d.name : 'This device has no room to save it.'); }
    else if (b.id === 'wkReset') { d = JSON.parse(JSON.stringify(START)); renderWorkshop(el, api); }
    else if (b.dataset.use) drop(toDesign(load()[+b.dataset.use]));
    else if (b.dataset.edit) { d = Object.assign(JSON.parse(JSON.stringify(START)), load()[+b.dataset.edit]); el.scrollTop = 0; renderWorkshop(el, api); }
    else if (b.dataset.del) { const list = load(); if (confirm('Delete the breed ' + list[+b.dataset.del].name + '?')) { list.splice(+b.dataset.del, 1); store(list); renderWorkshop(el, api); } }
  };
}
